import { pois as mockPois } from '../../data/mock/pois';
import type { LngLat, Poi } from '../../domain/types';
import { haversineKm } from '../../utils/geo';
import type { Fix, Recording } from './recorder';

/**
 * Filtro automático das voltas gravadas, para a comunidade não se encher de
 * idas ao supermercado ou de gravações cortadas a meio.
 *
 *  1. Regras mínimas: distância, tempo, densidade de pontos GPS e falhas de sinal.
 *     Quem não cumpre pode guardar a volta, mas só no próprio perfil.
 *  2. Pontuação de interesse (0–100): curvas, subidas, tipo de estrada e destino.
 *     Nota alta → comunidade ("por validar"); intermédia → revisão do admin; baixa → só no perfil.
 *
 * O servidor (trigger `routes_quality_gate`) volta a aplicar os mesmos limites.
 */

/** Limites das regras mínimas (iguais aos do SQL). */
export const QUALITY_RULES = {
  minKm: 15,
  minMovingMin: 15,
  /** Pontos GPS por km, em média (a gravação normal dá 8 a 40). */
  minPointsPerKm: 3,
  /** Um salto maior do que isto entre dois pontos é uma falha de sinal. */
  gapKm: 1,
  /** Parte máxima da distância feita "às cegas". */
  maxGapShare: 0.2,
  /** Maior falha de sinal aceite. */
  maxSingleGapKm: 5,
} as const;

/** Nota a partir da qual a volta fica logo pública (por validar). Igual ao SQL. */
export const SCORE_PUBLIC = 50;
/** Entre esta nota e SCORE_PUBLIC vai para a fila de revisão do admin. Igual ao SQL. */
export const SCORE_REVIEW = 30;

const WEIGHTS = { curvas: 40, altitude: 20, estrada: 25, destino: 15 } as const;

/** Espaçamento usado para medir as curvas (abafa o "tremer" do GPS). */
const CURVE_STEP_M = 80;
/** Mudanças de direção abaixo disto são ruído. */
const CURVE_NOISE_DEG = 4;
/** Só conta curvas feitas a rodar (os cruzamentos na cidade fazem-se devagar). */
const CURVE_MIN_KMH = 35;
const MOTORWAY_KMH = 105;
const SLOW_KMH = 30;
/** Sobe/desce menos do que isto não conta (ruído da altitude do GPS). */
const ALT_HYSTERESIS_M = 6;

export type QualityVerdict = 'publica' | 'revisao' | 'so-perfil';

export type QualityMetrics = {
  distanceKm: number;
  movingMin: number;
  pointsPerKm: number;
  gapKm: number;
  longestGapKm: number;
  /** Graus de mudança de direção por km, feitos a rodar. */
  curveDegPerKm: number;
  /** Metros a subir por km (null se o GPS não deu altitude). */
  ascentMPerKm: number | null;
  /** Parte da distância a mais de 105 km/h (autoestrada). */
  motorwayShare: number;
  /** Parte da distância a menos de 30 km/h (localidades, trânsito). */
  slowShare: number;
  loop: boolean;
  /** Nome do ponto de interesse onde acaba (ou por onde passa), se houver. */
  poi: string | null;
};

export type RideQuality = {
  minimumsOk: boolean;
  /** O que falhou nas regras mínimas (texto para o ecrã). */
  problems: string[];
  metrics: QualityMetrics;
  /** Notas parciais, 0–100 (altitude null sem dados). */
  parts: { curvas: number; altitude: number | null; estrada: number; destino: number };
  score: number;
  verdict: QualityVerdict;
  /** Resumo do que pesou na nota (texto para o ecrã). */
  notes: string[];
};

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const pct = (x: number) => `${Math.round(x * 100)}%`;

function bearingDeg(a: LngLat, b: LngLat): number {
  const toRad = Math.PI / 180;
  const y = Math.sin((b[0] - a[0]) * toRad) * Math.cos(b[1] * toRad);
  const x = Math.cos(a[1] * toRad) * Math.sin(b[1] * toRad) - Math.sin(a[1] * toRad) * Math.cos(b[1] * toRad) * Math.cos((b[0] - a[0]) * toRad);
  return (Math.atan2(y, x) * 180) / Math.PI;
}

function turnDeg(h1: number, h2: number): number {
  const d = Math.abs(h2 - h1) % 360;
  return d > 180 ? 360 - d : d;
}

function segmentKmh(a: Fix, b: Fix, km: number): number {
  const h = (b.at - a.at) / 3_600_000;
  return h > 0 ? km / h : 0;
}

/** Falhas de sinal: saltos grandes entre duas leituras seguidas. */
function signalGaps(points: Fix[]) {
  let gapKm = 0;
  let longest = 0;
  for (let i = 1; i < points.length; i++) {
    if (points[i].afterPause) continue;
    const km = haversineKm(points[i - 1].coord, points[i].coord);
    if (km > QUALITY_RULES.gapKm) {
      gapKm += km;
      longest = Math.max(longest, km);
    }
  }
  return { gapKm, longest };
}

/** Curvas: pontos a cada ~80 m e soma das mudanças de direção feitas a rodar. */
function curvature(points: Fix[]): number {
  const sampled: Fix[] = [];
  let acc = 0;
  for (let i = 0; i < points.length; i++) {
    if (i === 0) {
      sampled.push(points[0]);
      continue;
    }
    if (points[i].afterPause) {
      sampled.push(points[i]);
      acc = 0;
      continue;
    }
    acc += haversineKm(points[i - 1].coord, points[i].coord) * 1000;
    if (acc >= CURVE_STEP_M) {
      sampled.push(points[i]);
      acc = 0;
    }
  }
  let total = 0;
  let km = 0;
  for (let i = 2; i < sampled.length; i++) {
    const [a, b, c] = [sampled[i - 2], sampled[i - 1], sampled[i]];
    const kmAb = haversineKm(a.coord, b.coord);
    const kmBc = haversineKm(b.coord, c.coord);
    if (c.afterPause) continue;
    km += kmBc;
    if (b.afterPause) continue;
    // Falha de sinal no meio: não se sabe por onde foi.
    if (kmAb > QUALITY_RULES.gapKm || kmBc > QUALITY_RULES.gapKm) continue;
    const kmh = segmentKmh(a, c, kmAb + kmBc);
    if (kmh < CURVE_MIN_KMH) continue;
    const t = turnDeg(bearingDeg(a.coord, b.coord), bearingDeg(b.coord, c.coord));
    if (t >= CURVE_NOISE_DEG) total += Math.min(t, 120);
  }
  return km > 0 ? total / km : 0;
}

/** Subida acumulada por km, com histerese para não somar o ruído da altitude. */
function ascentPerKm(points: Fix[], distanceKm: number): number | null {
  const alts = points.map((p) => p.altitudeM).filter((a): a is number => typeof a === 'number' && Number.isFinite(a));
  if (alts.length < Math.max(10, points.length * 0.5) || distanceKm <= 0) return null;
  let ref = alts[0];
  let up = 0;
  for (const a of alts) {
    if (a - ref >= ALT_HYSTERESIS_M) {
      up += a - ref;
      ref = a;
    } else if (ref - a >= ALT_HYSTERESIS_M) {
      ref = a;
    }
  }
  return up / distanceKm;
}

/** Parte da distância em autoestrada (muito rápido) e em localidade/trânsito (muito lento). */
function speedShares(points: Fix[]) {
  let total = 0;
  let fast = 0;
  let slow = 0;
  for (let i = 1; i < points.length; i++) {
    if (points[i].afterPause) continue;
    const km = haversineKm(points[i - 1].coord, points[i].coord);
    if (km > QUALITY_RULES.gapKm) continue;
    const kmh = segmentKmh(points[i - 1], points[i], km);
    total += km;
    if (kmh >= MOTORWAY_KMH) fast += km;
    else if (kmh < SLOW_KMH) slow += km;
  }
  return total > 0 ? { motorway: fast / total, slow: slow / total } : { motorway: 0, slow: 1 };
}

/** Volta circular, ou acaba (ou passa) num ponto de interesse conhecido. */
function destination(points: Fix[], distanceKm: number, pois: Poi[]): { loop: boolean; poi: string | null; value: number } {
  const start = points[0].coord;
  const end = points[points.length - 1].coord;
  const loop = distanceKm >= QUALITY_RULES.minKm && haversineKm(start, end) <= Math.max(2, distanceKm * 0.05);
  const interesting = pois.filter((p) => p.category === 'miradouro' || p.category === 'turistico' || p.category === 'cafe_motard');
  const atEnd = interesting.find((p) => haversineKm(p.coord, end) <= 1.5);
  if (loop) return { loop, poi: atEnd?.name ?? null, value: 1 };
  if (atEnd) return { loop, poi: atEnd.name, value: 1 };
  // Passa perto de algum? Vê a cada ~10 pontos para não ficar pesado.
  const step = Math.max(1, Math.floor(points.length / 300));
  for (let i = 0; i < points.length; i += step) {
    const near = interesting.find((p) => haversineKm(p.coord, points[i].coord) <= 0.5);
    if (near) return { loop, poi: near.name, value: 0.6 };
  }
  return { loop, poi: null, value: 0 };
}

/** Avalia uma volta gravada: regras mínimas + pontuação de interesse. */
export function assessRecording(rec: Recording, pois: Poi[] = mockPois): RideQuality {
  const points = rec.points;
  const distanceKm = rec.distanceKm;
  const pointsPerKm = distanceKm > 0 ? points.length / distanceKm : 0;
  const { gapKm, longest } = signalGaps(points);

  const problems: string[] = [];
  if (distanceKm < QUALITY_RULES.minKm) problems.push(`Tem ${distanceKm.toFixed(1).replace('.', ',')} km; para a comunidade são precisos pelo menos ${QUALITY_RULES.minKm} km.`);
  if (rec.movingMin < QUALITY_RULES.minMovingMin) problems.push(`Tem ${Math.round(rec.movingMin)} min a rodar; são precisos pelo menos ${QUALITY_RULES.minMovingMin} min.`);
  if (distanceKm > 0 && pointsPerKm < QUALITY_RULES.minPointsPerKm) problems.push('O GPS deu poucos pontos: o traçado não é fiável.');
  if (distanceKm > 0 && gapKm / distanceKm > QUALITY_RULES.maxGapShare) problems.push(`Faltam ${pct(gapKm / distanceKm)} do traçado por falhas de sinal.`);
  else if (longest > QUALITY_RULES.maxSingleGapKm) problems.push(`Há uma falha de sinal de ${longest.toFixed(1).replace('.', ',')} km a meio.`);

  const curveDegPerKm = points.length > 2 ? curvature(points) : 0;
  const ascent = ascentPerKm(points, distanceKm);
  const shares = speedShares(points);
  const dest = points.length ? destination(points, distanceKm, pois) : { loop: false, poi: null, value: 0 };

  const parts = {
    // 20°/km é quase reta; 150°/km ou mais é estrada de serra.
    curvas: Math.round(clamp01((curveDegPerKm - 20) / 130) * 100),
    // 25 m a subir por km (2500 m em 100 km) já é muito.
    altitude: ascent == null ? null : Math.round(clamp01(ascent / 25) * 100),
    estrada: Math.round(clamp01(1 - shares.motorway - shares.slow) * 100),
    destino: Math.round(dest.value * 100),
  };
  let sum = WEIGHTS.curvas * parts.curvas + WEIGHTS.estrada * parts.estrada + WEIGHTS.destino * parts.destino;
  let weights = WEIGHTS.curvas + WEIGHTS.estrada + WEIGHTS.destino;
  if (parts.altitude != null) {
    sum += WEIGHTS.altitude * parts.altitude;
    weights += WEIGHTS.altitude;
  }
  const score = Math.round(sum / weights);

  const notes: string[] = [];
  if (parts.curvas >= 60) notes.push('Muitas curvas');
  else if (parts.curvas < 20) notes.push('Poucas curvas');
  if (ascent != null && parts.altitude! >= 50) notes.push('Boas subidas e descidas');
  if (shares.motorway >= 0.3) notes.push(`${pct(shares.motorway)} em autoestrada`);
  if (shares.slow >= 0.3) notes.push(`${pct(shares.slow)} devagar (localidades ou trânsito)`);
  if (dest.loop) notes.push('Volta circular');
  if (dest.poi) notes.push(`Passa por ${dest.poi}`);

  const minimumsOk = problems.length === 0;
  const verdict: QualityVerdict = !minimumsOk || score < SCORE_REVIEW ? 'so-perfil' : score < SCORE_PUBLIC ? 'revisao' : 'publica';

  return {
    minimumsOk,
    problems,
    metrics: {
      distanceKm,
      movingMin: rec.movingMin,
      pointsPerKm,
      gapKm,
      longestGapKm: longest,
      curveDegPerKm,
      ascentMPerKm: ascent,
      motorwayShare: shares.motorway,
      slowShare: shares.slow,
      loop: dest.loop,
      poi: dest.poi,
    },
    parts,
    score,
    verdict,
    notes,
  };
}
