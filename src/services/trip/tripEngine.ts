import type { LngLat, Place, PlannedRoute } from '../../domain/types';
import { distanceToLineKm, haversineKm } from '../../utils/geo';
import { ArrivalState, updateArrival } from '../safety/stageArrival';

export type NoticeStatus = 'enviado' | 'pendente' | 'falhou' | 'desligado';

export type TripStage = {
  index: number;
  from: Place;
  to: Place;
  distanceKm: number;
  durationMin: number;
  geometry: LngLat[];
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
  const { state, fire } = updateArrival(next.arrival, p, stage.to, now);
  next.arrival = state;

  if (fire) {
    events.push({ type: 'stageArrived', stageIndex: stage.index, place: stage.to });
    if (next.current + 1 >= next.stages.length) {
      next = { ...next, status: 'concluida', finishedAt: now };
      events.push({ type: 'tripFinished' });
    } else {
      next = { ...next, current: next.current + 1, arrival: { enteredAt: null, notified: false } };
    }
  }
  return { trip: next, events };
}

/** Avança manualmente para a etapa seguinte (ex.: o motard mudou de planos). */
export function skipStage(trip: ActiveTrip, now: number): ActiveTrip {
  if (trip.status !== 'ativa') return trip;
  if (trip.current + 1 >= trip.stages.length) return { ...trip, status: 'concluida', finishedAt: now };
  return { ...trip, current: trip.current + 1, arrival: { enteredAt: null, notified: false } };
}

export function finishTrip(trip: ActiveTrip, now: number, cancelled = false): ActiveTrip {
  return { ...trip, status: cancelled ? 'cancelada' : 'concluida', finishedAt: now };
}

/** Indicadores para o ecrã de viagem. */
export function tripProgress(trip: ActiveTrip) {
  const stage = trip.stages[Math.min(trip.current, trip.stages.length - 1)];
  const pos = trip.lastPosition;
  const straightToEnd = pos ? haversineKm(pos, stage.to.coord) : stage.distanceKm;
  // Distância pela estrada estimada a partir da proporção da etapa.
  const ratio = stage.distanceKm / Math.max(0.1, haversineKm(stage.from.coord, stage.to.coord));
  const remainingKm = Math.min(stage.distanceKm, straightToEnd * Math.max(1, ratio));
  const avgKmh = stage.durationMin > 0 ? (stage.distanceKm / stage.durationMin) * 60 : 60;
  const offRouteKm = pos ? distanceToLineKm(pos, stage.geometry) : 0;
  const remainingStagesKm = trip.stages.slice(trip.current + 1).reduce((a, s) => a + s.distanceKm, 0);
  return {
    stage,
    remainingKm,
    remainingMin: (remainingKm / avgKmh) * 60,
    totalRemainingKm: remainingKm + remainingStagesKm,
    offRoute: offRouteKm > 2,
    inArrivalZone: trip.arrival.enteredAt !== null,
  };
}
