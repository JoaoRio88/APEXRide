import type { LngLat, Place } from '../domain/types';
import { haversineKm } from '../utils/geo';

/**
 * Abaixo desta distância (linha reta) considera-se que o motard já está no
 * início do trajeto e não é preciso juntar uma ligação.
 */
export const AT_START_KM = 1.5;

/** Quanto a estrada é mais longa do que a linha reta, numa ligação típica. */
const APPROACH_ROAD_FACTOR = 1.3;
/** Velocidade média de uma ligação (mistura de nacionais e vias rápidas). */
const APPROACH_SPEED_KMH = 60;

export type Approach = {
  /** Paragens finais: posição atual, início do trajeto e o resto do trajeto. */
  stops: Place[];
  /** Ligação desde a posição atual até ao início (0 se já lá está). */
  approachKm: number;
  approachMin: number;
  /** true quando foi preciso juntar a ligação. */
  added: boolean;
};

/**
 * Trajeto pré-definido (ex.: N222 Régua–Pinhão) a partir de onde o motard está:
 * se estiver longe do início, a primeira etapa passa a ser a ligação desde a
 * posição atual até ao início, e daí segue o trajeto. Se já estiver no início,
 * a partida passa a ser a posição exata (para a navegação começar ali).
 */
export function startFromHere(here: Place, route: Place[]): Approach {
  if (!route.length) return { stops: [here], approachKm: 0, approachMin: 0, added: false };
  const lineKm = haversineKm(here.coord, route[0].coord);
  if (lineKm <= AT_START_KM) {
    return { stops: [here, ...route.slice(1)], approachKm: 0, approachMin: 0, added: false };
  }
  const approachKm = lineKm * APPROACH_ROAD_FACTOR;
  return {
    stops: [here, ...route],
    approachKm,
    approachMin: (approachKm / APPROACH_SPEED_KMH) * 60,
    added: true,
  };
}

/**
 * Volta de ida e volta que começa e acaba exatamente na posição atual
 * (sem "encostar" à vila mais próxima, que podia ficar a 30 min).
 */
export function roundTripFromHere(here: Place, destination: Place): Place[] {
  return [here, destination, here];
}

/** true quando a posição mudou o suficiente para valer a pena recalcular. */
export function movedFar(a: LngLat, b: LngLat, km = AT_START_KM): boolean {
  return haversineKm(a, b) > km;
}

/**
 * Volta gravada (comunidade): transforma o traçado em paragens para o motor de
 * rotas seguir o mesmo caminho. Escolhe pontos igualmente espaçados ao longo do
 * traçado (partida, `inner` pontos de passagem e chegada).
 */
export function trackToStops(geometry: LngLat[], title: string, country: Place['country'], inner = 6): Place[] {
  if (!geometry.length) return [];
  const cum = [0];
  for (let i = 1; i < geometry.length; i++) cum.push(cum[i - 1] + haversineKm(geometry[i - 1], geometry[i]));
  const total = cum[cum.length - 1];
  const picks: number[] = [0];
  for (let k = 1; k <= inner; k++) {
    const target = (total * k) / (inner + 1);
    const idx = cum.findIndex((d) => d >= target);
    if (idx > picks[picks.length - 1]) picks.push(idx);
  }
  if (geometry.length > 1 && picks[picks.length - 1] !== geometry.length - 1) picks.push(geometry.length - 1);
  return picks.map((idx, n) => ({
    id: `trk-${n}`,
    name: n === 0 ? `Início: ${title}` : n === picks.length - 1 ? `Fim: ${title}` : `${title} (${n})`,
    region: '',
    country,
    coord: geometry[idx],
  }));
}

/** Distância entre o fim e o início abaixo da qual um traçado gravado é uma volta fechada. */
export const CLOSED_TRACK_KM = 3;

function nearestIndex(here: LngLat, points: LngLat[]): number {
  let best = 0;
  let bestD = Infinity;
  points.forEach((p, i) => {
    const d = haversineKm(here, p);
    if (d < bestD) {
      best = i;
      bestD = d;
    }
  });
  return best;
}

/**
 * Rota circular (ex.: Rota Norte): em vez de ir até ao "início" oficial, entra
 * no ponto da volta mais próximo de onde o motard está, faz a volta completa e
 * termina nesse mesmo ponto de entrada. Se a lista de paragens não fechar
 * (última ≠ primeira), fecha-a com o regresso à primeira.
 */
export function loopFromHere(here: Place, stops: Place[]): Approach {
  const closed = stops.length > 2 && haversineKm(stops[0].coord, stops[stops.length - 1].coord) <= AT_START_KM;
  const cycle = closed ? stops.slice(0, -1) : stops;
  if (cycle.length < 2) return startFromHere(here, stops);
  const k = nearestIndex(here.coord, cycle.map((s) => s.coord));
  const rotated = [...cycle.slice(k), ...cycle.slice(0, k), cycle[k]];
  return startFromHere(here, rotated);
}

/** Paragens de uma rota pré-definida a partir de onde o motard está (circular ou não). */
export function routeFromHere(here: Place, stops: Place[], circular = false): Approach {
  return circular ? loopFromHere(here, stops) : startFromHere(here, stops);
}

/**
 * Volta gravada a partir de onde o motard está. Se o traçado for fechado
 * (acaba perto de onde começou), entra no ponto mais próximo e dá a volta
 * completa até lá; senão vai até à partida e segue o traçado.
 */
export function trackFromHere(here: Place, geometry: LngLat[], title: string, country: Place['country']): Approach {
  const closed = geometry.length > 3 && haversineKm(geometry[0], geometry[geometry.length - 1]) <= CLOSED_TRACK_KM;
  let track = geometry;
  if (closed) {
    const ring = geometry.slice(0, -1);
    const k = nearestIndex(here.coord, ring);
    track = [...ring.slice(k), ...ring.slice(0, k), ring[k]];
  }
  return startFromHere(here, trackToStops(track, title, country));
}
