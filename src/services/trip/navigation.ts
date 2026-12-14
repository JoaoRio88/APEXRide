import type { LngLat, Maneuver } from '../../domain/types';

/**
 * Navegação curva a curva: encaixa a posição do GPS no traçado da etapa e diz
 * qual é a próxima manobra e a que distância está. Funções puras (testadas em Node).
 */

const KM_PER_DEG_LAT = 110.574;
const toRad = (d: number) => (d * Math.PI) / 180;

/** A partir desta distância ao traçado consideramos que o motard saiu da rota. */
export const OFF_ROUTE_KM = 0.08;

/**
 * Margem para desempatar segmentos quase à mesma distância (ex.: numa volta
 * circular a partida e a chegada estão no mesmo sítio): fica o mais cedo.
 */
const TIE_KM = 0.03;

/** Quantos segmentos para trás ainda aceitamos (o GPS pode recuar um pouco). */
const BACKTRACK = 3;

export type Snap = {
  /** Segmento [i, i+1] onde a posição encaixa. */
  segIndex: number;
  /** Fração ao longo do segmento (0–1). */
  t: number;
  /** Distância da posição ao traçado, em km. */
  distKm: number;
};

/** Distâncias acumuladas ao longo da linha, em km (cum[0] = 0). */
export function cumulativeKm(line: LngLat[]): number[] {
  const out = [0];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1];
    const b = line[i];
    const kx = 111.32 * Math.cos(toRad((a[1] + b[1]) / 2));
    out.push(out[i - 1] + Math.hypot((b[0] - a[0]) * kx, (b[1] - a[1]) * KM_PER_DEG_LAT));
  }
  return out;
}

/**
 * Encaixa um ponto na linha. `fromSeg` é o último segmento conhecido: não se
 * volta muito para trás, para não saltar para o fim de uma volta circular.
 */
export function snapToLine(p: LngLat, line: LngLat[], fromSeg = 0): Snap {
  if (line.length < 2) return { segIndex: 0, t: 0, distKm: line.length ? planarKm(p, line[0]) : Infinity };
  const kx = 111.32 * Math.cos(toRad(p[1]));
  const start = Math.max(0, Math.min(fromSeg - BACKTRACK, line.length - 2));
  const cands: Snap[] = [];
  let min = Infinity;
  for (let i = start; i < line.length - 1; i++) {
    const ax = (line[i][0] - p[0]) * kx;
    const ay = (line[i][1] - p[1]) * KM_PER_DEG_LAT;
    const bx = (line[i + 1][0] - p[0]) * kx;
    const by = (line[i + 1][1] - p[1]) * KM_PER_DEG_LAT;
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    const t = len2 > 0 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / len2)) : 0;
    const d = Math.hypot(ax + t * dx, ay + t * dy);
    cands.push({ segIndex: i, t, distKm: d });
    if (d < min) min = d;
  }
  return cands.find((c) => c.distKm <= min + TIE_KM) ?? cands[0];
}

function planarKm(a: LngLat, b: LngLat): number {
  const kx = 111.32 * Math.cos(toRad((a[1] + b[1]) / 2));
  return Math.hypot((b[0] - a[0]) * kx, (b[1] - a[1]) * KM_PER_DEG_LAT);
}

/** Rumo (0 = norte, 90 = este) do segmento, para rodar o mapa no sentido da marcha. */
export function bearingDeg(a: LngLat, b: LngLat): number {
  const y = Math.sin(toRad(b[0] - a[0])) * Math.cos(toRad(b[1]));
  const x = Math.cos(toRad(a[1])) * Math.sin(toRad(b[1])) - Math.sin(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.cos(toRad(b[0] - a[0]));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export type NavInfo = {
  snap: Snap;
  /** Próxima manobra a fazer (null se a etapa não tem instruções). */
  next: Maneuver | null;
  distanceToNextKm: number;
  /** A manobra a seguir à próxima ("Depois, …"). */
  then: Maneuver | null;
  /** Quilómetros que faltam pela estrada até ao fim da etapa. */
  remainingKm: number;
  offRoute: boolean;
  /** Sentido do traçado neste ponto. */
  bearing: number;
  /** Estrada onde vamos agora (se o motor a indicou). */
  currentStreet?: string;
};

type StageLike = { geometry: LngLat[]; maneuvers?: Maneuver[]; to: { name: string } };

/** Estado da navegação para uma posição. */
export function navigationInfo(stage: StageLike, p: LngLat, fromSeg = 0): NavInfo {
  const line = stage.geometry;
  const cum = cumulativeKm(line);
  const total = cum[cum.length - 1] ?? 0;
  const snap = snapToLine(p, line, fromSeg);
  const i = Math.min(snap.segIndex, Math.max(0, line.length - 2));
  const segLen = (cum[i + 1] ?? cum[i]) - cum[i];
  const along = cum[i] + snap.t * segLen;

  const maneuvers: Maneuver[] = stage.maneuvers?.length
    ? stage.maneuvers
    : [{ kind: 'chegada', instruction: `Chegou a ${stage.to.name}.`, beginIndex: line.length - 1, lengthKm: 0 }];

  // A próxima manobra é a primeira que começa depois do ponto onde estamos.
  const idx = maneuvers.findIndex((m) => m.kind !== 'partida' && cum[Math.min(m.beginIndex, cum.length - 1)] > along + 0.005);
  const nextIdx = idx === -1 ? maneuvers.length - 1 : idx;
  const next = maneuvers[nextIdx] ?? null;
  const nextAt = next ? cum[Math.min(next.beginIndex, cum.length - 1)] : total;
  const current = maneuvers[Math.max(0, nextIdx - 1)];

  return {
    snap,
    next,
    distanceToNextKm: Math.max(0, nextAt - along),
    then: maneuvers[nextIdx + 1] ?? null,
    remainingKm: Math.max(0, total - along),
    offRoute: snap.distKm > OFF_ROUTE_KM,
    bearing: line.length > 1 ? bearingDeg(line[i], line[i + 1]) : 0,
    currentStreet: current?.street,
  };
}

/** Distância para a instrução: "350 m", "1,2 km", "24 km". */
export function formatNavDistance(km: number): string {
  if (km < 0.02) return 'Agora';
  if (km < 1) {
    const step = km < 0.2 ? 10 : 50;
    return `${Math.max(step, Math.round((km * 1000) / step) * step)} m`;
  }
  if (km < 10) return `${km.toFixed(1).replace('.', ',')} km`;
  return `${Math.round(km)} km`;
}
