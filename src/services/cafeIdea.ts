import { places } from '../data/mock/places';
import { pois } from '../data/mock/pois';
import type { CafeSuggestion, LngLat, Place, Poi, RideHistoryEntry, RoadType, TimeWindow } from '../domain/types';
import { haversineKm } from '../utils/geo';

/** Janela de tempo (minutos) para a volta completa, ida e regresso. */
export const timeWindowRange: Record<TimeWindow, { min: number; max: number; label: string }> = {
  '30m': { min: 15, max: 30, label: '30 min' },
  '1h': { min: 35, max: 60, label: '1 h' },
  '1h30': { min: 60, max: 90, label: '1h30' },
  '2h': { min: 85, max: 120, label: '2 h' },
  '3h+': { min: 130, max: 300, label: '3 h+' },
};

export const roadTypeProfile: Record<RoadType, { label: string; factor: number; speedKmh: number }> = {
  curvas: { label: 'Curvas', factor: 1.45, speedKmh: 52 },
  nacionais: { label: 'Nacionais', factor: 1.3, speedKmh: 65 },
  rapido: { label: 'Rápido', factor: 1.15, speedKmh: 88 },
};

export const ANTI_REPEAT_DAYS = 60;

type Candidate = Place | Poi;

function recentlyVisited(history: RideHistoryEntry[], today: Date, days = ANTI_REPEAT_DAYS): Set<string> {
  const cutoff = today.getTime() - days * 24 * 3600 * 1000;
  return new Set(history.filter((h) => new Date(h.rodeOn).getTime() >= cutoff).map((h) => h.placeId));
}

/** PRNG determinístico (mulberry32) para sorteios reprodutíveis em testes. */
export function seededRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pitchFor(c: Candidate, roadType: RoadType): string {
  if ('category' in c) {
    if (c.category === 'miradouro') return 'Café com vista: estaciona, tira a foto e regressa.';
    if (c.category === 'cafe_motard') return 'Ponto de encontro motard: há sempre conversa à porta.';
    return c.description ?? 'Paragem com história para a pausa do café.';
  }
  return roadType === 'curvas'
    ? `Ida e volta por secundárias até ${c.name}.`
    : `Volta tranquila até ${c.name} e regresso a tempo.`;
}

/**
 * Gera sugestões de ida e volta que cabem na janela de tempo, a partir da posição atual,
 * excluindo destinos visitados nos últimos 60 dias. Devolve a lista já baralhada:
 * o botão "Sortear outra" percorre-a por ordem.
 */
export function suggestCafeRides(opts: {
  origin: LngLat;
  window: TimeWindow;
  roadType: RoadType;
  history: RideHistoryEntry[];
  today?: Date;
  seed?: number;
  candidates?: Candidate[];
}): CafeSuggestion[] {
  const { origin, window, roadType, history } = opts;
  const today = opts.today ?? new Date();
  const range = timeWindowRange[window];
  const profile = roadTypeProfile[roadType];
  const visited = recentlyVisited(history, today);
  const pool: Candidate[] =
    opts.candidates ?? [...places, ...pois.filter((p) => p.category !== 'combustivel' && p.category !== 'oficina')];

  const evaluate = (c: Candidate): CafeSuggestion => {
    const roundTripKm = 2 * haversineKm(origin, c.coord) * profile.factor;
    return {
      destination: c,
      roundTripKm,
      roundTripMin: (roundTripKm / profile.speedKmh) * 60,
      roadType,
      pitch: pitchFor(c, roadType),
    };
  };

  const evaluated = pool
    .filter((c) => !visited.has(c.id))
    .map(evaluate)
    .filter((s) => s.roundTripKm > 3 && s.roundTripMin <= range.max);
  let fits = evaluated.filter((s) => s.roundTripMin >= range.min);
  // Zona com poucos destinos: aceita voltas mais curtas, as mais longas primeiro.
  if (!fits.length) fits = evaluated.sort((a, b) => b.roundTripMin - a.roundTripMin).slice(0, 5);

  const rand = seededRandom(opts.seed ?? Date.now());
  for (let i = fits.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [fits[i], fits[j]] = [fits[j], fits[i]];
  }
  return fits;
}
