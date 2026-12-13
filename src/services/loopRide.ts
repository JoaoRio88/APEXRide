import type { LngLat, Place } from '../domain/types';
import { haversineKm } from '../utils/geo';

/**
 * "Volta de X horas": volta circular a partir de um ponto, que passa por duas
 * localidades (ou miradouros) e regressa, com uma paragem para café pelo meio.
 * Aqui só se escolhem os pontos; o traçado real vem do motor de rotas.
 */
export type LoopRoad = 'curvas' | 'nacionais';
export const LOOP_HOURS = [1, 2, 3, 4, 5] as const;

/** Velocidade média realista em estrada nacional, já com travessias de vilas. */
const SPEED_KMH: Record<LoopRoad, number> = { curvas: 50, nacionais: 62 };
/** Quanto a estrada é mais longa do que a linha reta. */
const ROAD_FACTOR: Record<LoopRoad, number> = { curvas: 1.45, nacionais: 1.3 };

export type LoopOption = {
  id: string;
  /** Partida, dois pontos de passagem e regresso à partida. */
  stops: [Place, Place, Place, Place];
  /** Onde fica a paragem para café (um dos dois pontos de passagem). */
  cafeAt: Place;
  estKm: number;
  /** Tempo total estimado, já com a paragem. */
  estMin: number;
  /** "Norte", "Sudeste"… para distinguir as propostas. */
  heading: string;
};

export const stopMinutes = (hours: number) => (hours <= 1 ? 15 : 30);

const bearing = (a: LngLat, b: LngLat) => {
  const toRad = Math.PI / 180;
  const y = Math.sin((b[0] - a[0]) * toRad) * Math.cos(b[1] * toRad);
  const x = Math.cos(a[1] * toRad) * Math.sin(b[1] * toRad) - Math.sin(a[1] * toRad) * Math.cos(b[1] * toRad) * Math.cos((b[0] - a[0]) * toRad);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
};
const angleDiff = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};
const HEADINGS = ['Norte', 'Nordeste', 'Este', 'Sudeste', 'Sul', 'Sudoeste', 'Oeste', 'Noroeste'];
export const headingName = (deg: number) => HEADINGS[Math.round(deg / 45) % 8];

/**
 * Até `count` propostas em direções diferentes. Os candidatos são localidades
 * e miradouros; prefere quem é miradouro para a paragem do café.
 */
export function planLoops(opts: {
  origin: Place;
  hours: number;
  road: LoopRoad;
  candidates: (Place & { scenic?: boolean })[];
  count?: number;
}): LoopOption[] {
  const { origin, hours, road } = opts;
  const count = opts.count ?? 3;
  const rideMin = hours * 60 - stopMinutes(hours);
  const targetRoadKm = (rideMin / 60) * SPEED_KMH[road];
  const targetLineKm = targetRoadKm / ROAD_FACTOR[road];

  const near = opts.candidates
    .filter((c) => c.id !== origin.id)
    .map((c) => ({ c, d: haversineKm(origin.coord, c.coord), b: bearing(origin.coord, c.coord) }))
    .filter((x) => x.d >= targetLineKm * 0.18 && x.d <= targetLineKm * 0.5);

  const options: (LoopOption & { score: number; mid: number })[] = [];
  for (let i = 0; i < near.length; i++) {
    for (let j = 0; j < near.length; j++) {
      if (i === j) continue;
      const a = near[i];
      const b = near[j];
      // A primeira paragem à "esquerda" da segunda: evita a mesma volta ao contrário.
      const sep = (b.b - a.b + 360) % 360;
      if (sep < 35 || sep > 120) continue;
      const lineKm = a.d + haversineKm(a.c.coord, b.c.coord) + b.d;
      const err = Math.abs(lineKm - targetLineKm) / targetLineKm;
      if (err > 0.3) continue;
      const cafeAt = b.c.scenic && !a.c.scenic ? b.c : a.c.scenic ? a.c : a.d >= b.d ? a.c : b.c;
      const estKm = Math.round(lineKm * ROAD_FACTOR[road]);
      const mid = (a.b + sep / 2) % 360;
      options.push({
        id: `${a.c.id}+${b.c.id}`,
        stops: [origin, a.c, b.c, origin],
        cafeAt,
        estKm,
        estMin: Math.round((estKm / SPEED_KMH[road]) * 60 + stopMinutes(hours)),
        heading: headingName(mid),
        score: err - (a.c.scenic || b.c.scenic ? 0.08 : 0),
        mid,
      });
    }
  }
  options.sort((x, y) => x.score - y.score);
  const picked: typeof options = [];
  for (const o of options) {
    if (picked.every((p) => angleDiff(p.mid, o.mid) >= 60)) picked.push(o);
    if (picked.length === count) break;
  }
  return picked.map(({ score: _s, mid: _m, ...o }) => o);
}
