import type { LngLat, Maneuver, Place, PlannedRoute, RoadPreferences } from '../../domain/types';
import { haversineKm } from '../../utils/geo';
import { ARRIVAL_RADIUS_KM, ArrivalState, updateArrival } from '../safety/stageArrival';
import { navigationInfo, OFF_ROUTE_KM, snapToLine } from './navigation';

export type NoticeStatus = 'enviado' | 'pendente' | 'falhou' | 'desligado';

export type TripStage = {
  index: number;
  from: Place;
  to: Place;
  distanceKm: number;
  durationMin: number;
  geometry: LngLat[];
  maneuvers?: Maneuver[];
};

export type ActiveTrip = {
  id: string;
  /** id da viagem no Supabase (se houver sessão). */
  remoteId?: string;
  startedAt: number;
  finishedAt?: number;
  status: 'ativa' | 'concluida' | 'cancelada';
  stages: TripStage[];
  current: number;
  arrival: ArrivalState;
  travelledKm: number;
  lastPosition?: LngLat;
  lastFixAt?: number;
  notify: boolean;
  /** Preferências de estrada (para recalcular a rota se o motard sair dela). */
  prefs?: RoadPreferences;
  /** Último segmento do traçado onde a posição encaixou (navegação). */
  navSeg?: number;
  /** Quando a etapa atual foi recalculada pela última vez. */
  reroutedAt?: number;
  notices: { stageIndex: number; status: NoticeStatus; at: number; message: string }[];
};

export type TripEvent =
  | { type: 'stageArrived'; stageIndex: number; place: Place }
  | { type: 'tripFinished' };

/** Saltos maiores do que isto entre duas leituras são tratados como erro de GPS. */
const MAX_JUMP_KM = 5;

export function createTrip(route: PlannedRoute, notify: boolean, now: number, id = `trip-${now}`): ActiveTrip {
  return {
    id,
    startedAt: now,
    status: 'ativa',
    stages: route.stages.map((s) => ({ ...s })),
    current: 0,
    arrival: { enteredAt: null, notified: false },
    travelledKm: 0,
    notify,
    prefs: route.preferences,
    navSeg: 0,
    notices: [],
  };
}

/**
 * Alimenta a viagem com uma leitura de GPS. Função pura: devolve o novo estado
 * e os eventos a tratar (avisar o contacto, fechar a viagem).
 */
export function onPosition(trip: ActiveTrip, p: LngLat, now: number): { trip: ActiveTrip; events: TripEvent[] } {
  if (trip.status !== 'ativa') return { trip, events: [] };

  let travelledKm = trip.travelledKm;
  if (trip.lastPosition) {
    const d = haversineKm(trip.lastPosition, p);
    if (d < MAX_JUMP_KM) travelledKm += d;
  }
  let next: ActiveTrip = { ...trip, travelledKm, lastPosition: p, lastFixAt: now };
  const events: TripEvent[] = [];

  const stage = next.stages[next.current];
  // Avança o ponto de navegação só quando a posição está em cima do traçado.
  const snap = snapToLine(p, stage.geometry, next.navSeg ?? 0);
  if (snap.distKm <= OFF_ROUTE_KM * 2) next.navSeg = snap.segIndex;

  // Numa volta circular a chegada é no ponto de partida: só conta depois de meio caminho.
  const loop = haversineKm(stage.from.coord, stage.to.coord) <= ARRIVAL_RADIUS_KM * 2;
  const halfway = (next.navSeg ?? 0) >= (stage.geometry.length - 1) / 2;
  const { state, fire } = loop && !halfway ? { state: next.arrival, fire: false } : updateArrival(next.arrival, p, stage.to, now);
  next.arrival = state;

  if (fire) {
    events.push({ type: 'stageArrived', stageIndex: stage.index, place: stage.to });
    if (next.current + 1 >= next.stages.length) {
      next = { ...next, status: 'concluida', finishedAt: now };
      events.push({ type: 'tripFinished' });
    } else {
      next = { ...next, current: next.current + 1, navSeg: 0, arrival: { enteredAt: null, notified: false } };
    }
  }
  return { trip: next, events };
}

/** Avança manualmente para a etapa seguinte (ex.: o motard mudou de planos). */
export function skipStage(trip: ActiveTrip, now: number): ActiveTrip {
  if (trip.status !== 'ativa') return trip;
  if (trip.current + 1 >= trip.stages.length) return { ...trip, status: 'concluida', finishedAt: now };
  return { ...trip, current: trip.current + 1, navSeg: 0, arrival: { enteredAt: null, notified: false } };
}

/** Troca o traçado da etapa atual por um novo, calculado a partir da posição (fora de rota). */
export function replaceCurrentStage(
  trip: ActiveTrip,
  route: { geometry: LngLat[]; maneuvers?: Maneuver[]; distanceKm: number; durationMin: number },
  from: Place,
  now: number,
): ActiveTrip {
  if (trip.status !== 'ativa') return trip;
  const stages = trip.stages.map((s, i) =>
    i === trip.current
      ? { ...s, from, geometry: route.geometry, maneuvers: route.maneuvers, distanceKm: route.distanceKm, durationMin: route.durationMin }
      : s,
  );
  return { ...trip, stages, navSeg: 0, reroutedAt: now };
}

export function finishTrip(trip: ActiveTrip, now: number, cancelled = false): ActiveTrip {
  return { ...trip, status: cancelled ? 'cancelada' : 'concluida', finishedAt: now };
}

/** Indicadores para o ecrã de viagem. */
export function tripProgress(trip: ActiveTrip) {
  const stage = trip.stages[Math.min(trip.current, trip.stages.length - 1)];
  const pos = trip.lastPosition;
  const nav = pos ? navigationInfo(stage, pos, trip.navSeg ?? 0) : null;
  // Distância pela estrada: ao longo do traçado a partir do ponto onde estamos.
  const remainingKm = nav ? Math.min(stage.distanceKm, nav.remainingKm) : stage.distanceKm;
  const avgKmh = stage.durationMin > 0 ? (stage.distanceKm / stage.durationMin) * 60 : 60;
  const remainingStagesKm = trip.stages.slice(trip.current + 1).reduce((a, s) => a + s.distanceKm, 0);
  return {
    stage,
    remainingKm,
    remainingMin: (remainingKm / avgKmh) * 60,
    totalRemainingKm: remainingKm + remainingStagesKm,
    offRoute: nav ? nav.offRoute : false,
    inArrivalZone: trip.arrival.enteredAt !== null,
    nav,
  };
}
