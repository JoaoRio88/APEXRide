import AsyncStorage from '@react-native-async-storage/async-storage';
import type { LngLat, PlannedRoute } from '@/domain/types';
import { arrivalMessage, TrustedContact } from '@/services/safety/stageArrival';
import { ActiveTrip, createTrip, finishTrip, NoticeStatus, onPosition, replaceCurrentStage, skipStage, TripEvent } from '@/services/trip/tripEngine';
import { planRoute } from '@/services/routing';
import { notifyStageArrival } from '@/platform/notifications';
import { closeRemoteTrip, createRemoteTrip, recordStageArrival } from './trips';

/**
 * Dono do estado da viagem ativa. Persiste em AsyncStorage para sobreviver ao
 * fecho da app: a tarefa de localização em segundo plano lê e escreve aqui.
 */
const TRIP_KEY = 'apex.activeTrip.v1';
const CONTACT_KEY = 'apex.tripContact.v1';

type Listener = (trip: ActiveTrip | null) => void;
const listeners = new Set<Listener>();
let current: ActiveTrip | null = null;
let loaded = false;
let queue: Promise<unknown> = Promise.resolve();

/** Serializa as atualizações (GPS em primeiro e segundo plano podem chegar em simultâneo). */
function serial<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

async function save(trip: ActiveTrip | null) {
  current = trip;
  if (trip) await AsyncStorage.setItem(TRIP_KEY, JSON.stringify(trip));
  else await AsyncStorage.removeItem(TRIP_KEY);
  listeners.forEach((l) => l(trip));
}

export async function loadTrip(): Promise<ActiveTrip | null> {
  if (!loaded) {
    const raw = await AsyncStorage.getItem(TRIP_KEY);
    current = raw ? (JSON.parse(raw) as ActiveTrip) : null;
    loaded = true;
  }
  return current;
}

export function subscribeTrip(l: Listener): () => void {
  listeners.add(l);
  return () => listeners.delete(l);
}

async function loadContact(): Promise<TrustedContact | null> {
  const raw = await AsyncStorage.getItem(CONTACT_KEY);
  return raw ? (JSON.parse(raw) as TrustedContact) : null;
}

export async function startTrip(route: PlannedRoute, contact: TrustedContact | null, notify: boolean): Promise<ActiveTrip> {
  return serial(async () => {
    const canNotify = notify && !!contact?.consentGiven && !!contact.phone;
    let trip = createTrip(route, canNotify, Date.now());
    if (contact) await AsyncStorage.setItem(CONTACT_KEY, JSON.stringify(contact));
    try {
      trip = { ...trip, remoteId: (await createRemoteTrip(route, canNotify)) ?? undefined };
    } catch (e) {
      console.warn('[viagem] não foi possível registar no servidor; continua só no telemóvel', e);
    }
    await save(trip);
    return trip;
  });
}

async function handleEvents(trip: ActiveTrip, events: TripEvent[]): Promise<ActiveTrip> {
  let next = trip;
  for (const ev of events) {
    if (ev.type === 'stageArrived') {
      const contact = await loadContact();
      let status: NoticeStatus = 'desligado';
      let message = '';
      if (next.notify && contact) {
        // Grátis: se o contacto tem a APEXRide ligada, o registo da chegada dispara
        // um push para ele (feito pela base de dados). Caso contrário, a mensagem fica
        // pronta para o motard a enviar pelo WhatsApp com um toque.
        message = arrivalMessage(contact, ev.place);
        status = 'pendente';
        if (next.remoteId) {
          try {
            if ((await recordStageArrival(next.remoteId, ev.stageIndex, message)) === 'enviado') status = 'enviado';
          } catch (e) {
            console.warn('[viagem] registo da chegada falhou', e);
          }
        }
        if (status === 'pendente') await notifyStageArrival(ev.place.name, contact.name);
      }
      next = { ...next, notices: [...next.notices, { stageIndex: ev.stageIndex, status, at: Date.now(), message }] };
    }
    if (ev.type === 'tripFinished' && next.remoteId) {
      await closeRemoteTrip(next.remoteId, 'concluida', next.travelledKm, next.stages.map((s) => s.to)).catch((e) =>
        console.warn('[viagem] fecho remoto falhou', e),
      );
    }
  }
  return next;
}

/** Ponto de entrada das leituras de GPS (primeiro e segundo plano). */
export function ingestPositions(points: { coord: LngLat; at: number }[]): Promise<void> {
  return serial(async () => {
    let trip = await loadTrip();
    if (!trip || trip.status !== 'ativa') return;
    for (const p of points) {
      const out = onPosition(trip, p.coord, p.at);
      trip = out.events.length ? await handleEvents(out.trip, out.events) : out.trip;
    }
    await save(trip);
  });
}

export function markNoticeSentManually(stageIndex: number): Promise<void> {
  return serial(async () => {
    const trip = await loadTrip();
    if (!trip) return;
    await save({
      ...trip,
      notices: trip.notices.map((n) => (n.stageIndex === stageIndex ? { ...n, status: 'enviado' } : n)),
    });
  });
}

export function nextStage(): Promise<void> {
  return serial(async () => {
    const trip = await loadTrip();
    if (trip) await save(skipStage(trip, Date.now()));
  });
}

/** Intervalo mínimo entre dois recálculos (o servidor público aceita 1 pedido/segundo). */
export const REROUTE_EVERY_MS = 30_000;

/**
 * Fora da rota: recalcula a etapa atual a partir da posição até ao destino da
 * etapa, com as mesmas preferências. Sem rede, fica o traçado antigo.
 */
export async function rerouteFrom(position: LngLat): Promise<boolean> {
  const trip = await loadTrip();
  if (!trip || trip.status !== 'ativa') return false;
  if (trip.reroutedAt && Date.now() - trip.reroutedAt < REROUTE_EVERY_MS) return false;
  const stage = trip.stages[trip.current];
  const here = { id: 'aqui', name: 'A minha localização', region: stage.from.region, country: stage.from.country, coord: position };
  // Marca já a tentativa, para não repetir enquanto o pedido está a correr.
  await serial(async () => {
    const t = await loadTrip();
    if (t) await save({ ...t, reroutedAt: Date.now() });
  });
  const prefs = trip.prefs ?? { avoidMotorways: true, avoidTolls: true, preferCurvy: true };
  let fresh;
  try {
    fresh = await planRoute([here, stage.to], prefs);
  } catch (e) {
    console.warn('[viagem] recálculo falhou', e);
    return false;
  }
  // A estimativa local é uma linha aproximada: só vale a pena trocar por uma rota real.
  if (fresh.engine !== 'valhalla' || !fresh.stages[0]) return false;
  return serial(async () => {
    const t = await loadTrip();
    if (!t || t.status !== 'ativa' || t.current !== trip.current) return false;
    await save(replaceCurrentStage(t, fresh.stages[0], here, Date.now()));
    return true;
  });
}

export function endTrip(cancelled: boolean): Promise<void> {
  return serial(async () => {
    const trip = await loadTrip();
    if (!trip) return;
    const done = trip.status === 'ativa' ? finishTrip(trip, Date.now(), cancelled) : trip;
    if (done.remoteId && trip.status === 'ativa') {
      const reached = done.stages.slice(0, done.current).map((s) => s.to);
      await closeRemoteTrip(done.remoteId, cancelled ? 'cancelada' : 'concluida', done.travelledKm, reached).catch((e) =>
        console.warn('[viagem] fecho remoto falhou', e),
      );
    }
    await save(null);
  });
}

export async function storedContact(): Promise<TrustedContact | null> {
  return loadContact();
}
