import type { LngLat } from '../../domain/types';
import { haversineKm } from '../../utils/geo';

/** Uma leitura de GPS. */
export type Fix = {
  coord: LngLat;
  at: number;
  accuracyM?: number;
  /** Altitude do GPS (m), para medir subidas. */
  altitudeM?: number;
  /** Primeiro ponto depois de uma pausa: o troço até ele não conta (nem distância, nem tempo, nem falha de sinal). */
  afterPause?: boolean;
};

export type Recording = {
  id: string;
  startedAt: number;
  finishedAt?: number;
  status: 'a-gravar' | 'pausada' | 'parada';
  /** Retomou de uma pausa e ainda não chegou o primeiro ponto novo. */
  resumePending?: boolean;
  /** Tempo total em pausa, em minutos. */
  pausedMin?: number;
  /** Quando começou a pausa atual. */
  pausedAt?: number;
  points: Fix[];
  distanceKm: number;
  /** Tempo em andamento (exclui paragens longas), em minutos. */
  movingMin: number;
};

/** Leituras piores do que isto são ignoradas. */
export const MAX_ACCURACY_M = 50;
/** Distância mínima entre pontos guardados (evita "ruído" parado num semáforo). */
export const MIN_STEP_M = 15;
/** Um salto maior do que isto entre duas leituras é um erro do GPS (túnel, arranque a frio). */
export const MAX_SPEED_KMH = 260;
/** Intervalos sem andar acima disto não contam como tempo em andamento. */
const STOP_GAP_MS = 2 * 60 * 1000;

export function createRecording(now: number, id = `volta-${now}`): Recording {
  return { id, startedAt: now, status: 'a-gravar', points: [], distanceKm: 0, movingMin: 0 };
}

/** Junta leituras novas, filtrando imprecisas, repetidas e saltos impossíveis. */
export function addFixes(rec: Recording, fixes: Fix[]): Recording {
  if (rec.status !== 'a-gravar' || !fixes.length) return rec;
  const points = rec.points.slice();
  let { distanceKm, movingMin } = rec;
  let resumePending = !!rec.resumePending;
  for (const f of [...fixes].sort((a, b) => a.at - b.at)) {
    if (f.accuracyM != null && f.accuracyM > MAX_ACCURACY_M) continue;
    const last = points[points.length - 1];
    if (!last) {
      points.push(f);
      resumePending = false;
      continue;
    }
    if (f.at <= last.at) continue;
    if (resumePending) {
      // Primeiro ponto depois da pausa: começa um troço novo, sem ligar ao anterior.
      points.push({ ...f, afterPause: true });
      resumePending = false;
      continue;
    }
    const km = haversineKm(last.coord, f.coord);
    if (km * 1000 < MIN_STEP_M) continue;
    const dtMs = f.at - last.at;
    if (km / (dtMs / 3_600_000) > MAX_SPEED_KMH) continue;
    points.push(f);
    distanceKm += km;
    if (dtMs <= STOP_GAP_MS) movingMin += dtMs / 60_000;
  }
  return { ...rec, points, distanceKm, movingMin, resumePending };
}

/** Pausa (ex.: almoço): deixa de aceitar pontos até retomar. */
export function pauseRecording(rec: Recording, now: number): Recording {
  return rec.status === 'a-gravar' ? { ...rec, status: 'pausada', pausedAt: now } : rec;
}

/** Retoma depois de uma pausa; o próximo ponto começa um troço novo. */
export function resumeRecording(rec: Recording, now: number): Recording {
  if (rec.status !== 'pausada') return rec;
  const paused = rec.pausedAt ? (now - rec.pausedAt) / 60_000 : 0;
  return { ...rec, status: 'a-gravar', pausedAt: undefined, pausedMin: (rec.pausedMin ?? 0) + paused, resumePending: rec.points.length > 0 };
}

export function stopRecording(rec: Recording, now: number): Recording {
  if (rec.status === 'parada') return rec;
  const paused = rec.status === 'pausada' && rec.pausedAt ? (now - rec.pausedAt) / 60_000 : 0;
  return { ...rec, status: 'parada', finishedAt: now, pausedAt: undefined, pausedMin: (rec.pausedMin ?? 0) + paused, resumePending: false };
}

/** Pode ser guardada/partilhada? */
export function isShareable(rec: Recording): boolean {
  return rec.points.length >= 2 && rec.distanceKm >= 1;
}

/** Simplificação Douglas–Peucker (tolerância em metros), para enviar e desenhar. */
export function simplify(line: LngLat[], toleranceM = 15): LngLat[] {
  if (line.length <= 2) return line.slice();
  const lat0 = (line[0][1] * Math.PI) / 180;
  const kx = 111_320 * Math.cos(lat0);
  const ky = 110_540;
  const xy = line.map(([lng, lat]) => [lng * kx, lat * ky] as const);
  const keep = new Uint8Array(line.length);
  keep[0] = 1;
  keep[line.length - 1] = 1;
  const stack: [number, number][] = [[0, line.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop()!;
    const [ax, ay] = xy[a];
    const [bx, by] = xy[b];
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy;
    let maxD = -1;
    let idx = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = xy[i];
      let t = len2 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0;
      t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
      if (d > maxD) {
        maxD = d;
        idx = i;
      }
    }
    if (maxD > toleranceM && idx > 0) {
      keep[idx] = 1;
      stack.push([a, idx], [idx, b]);
    }
  }
  return line.filter((_, i) => keep[i]);
}

/** Traçado em EWKT, como o PostgREST aceita para colunas geography. */
export function toEwktLineString(line: LngLat[]): string {
  if (line.length < 2) throw new Error('Uma linha precisa de pelo menos 2 pontos.');
  return `SRID=4326;LINESTRING(${line.map(([lng, lat]) => `${lng.toFixed(6)} ${lat.toFixed(6)}`).join(',')})`;
}
