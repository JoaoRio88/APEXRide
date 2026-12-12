import type { LngLat, Place, PlannedRoute, RoadPreferences, Stage } from '../../domain/types';
import { decodePolyline6 } from '../../utils/geo';
import { detectBorderCrossings } from '../borders';
import type { RoutingEngine } from './types';

/**
 * Pedido ao Valhalla com o perfil nativo `motorcycle`.
 * Ref.: https://github.com/valhalla/valhalla/blob/master/docs/docs/api/route/api-reference.md
 *
 * - use_highways: 0 evita autoestradas, 1 prefere-as.
 * - use_tolls: < 0.5 evita portagens.
 * - use_trails: valores acima de 0 evitam estradas principais e puxam para secundárias
 *   (o "modo curvas"); mantemos baixo para não meter a mota em terra.
 */
export function buildValhallaRequest(points: Place[], prefs: RoadPreferences) {
  return {
    locations: points.map((p) => ({ lat: p.coord[1], lon: p.coord[0], type: 'break' as const, name: p.name })),
    costing: 'motorcycle' as const,
    costing_options: {
      motorcycle: {
        use_highways: prefs.avoidMotorways ? 0 : prefs.preferCurvy ? 0.2 : 0.6,
        use_tolls: prefs.avoidTolls ? 0 : 0.5,
        use_trails: prefs.preferCurvy ? 0.35 : 0,
        use_tracks: 0,
        use_ferry: 0.3,
      },
    },
    units: 'kilometers' as const,
    language: 'pt-PT',
    // Sem instruções de manobra por agora: resposta mais leve (a navegação curva-a-curva vem depois).
    directions_type: 'none' as const,
  };
}

type Summary = { length: number; time: number; has_toll?: boolean; has_highway?: boolean };
type ValhallaLeg = { shape: string; summary: Summary };
export type ValhallaResponse = { trip: { legs: ValhallaLeg[]; summary: Summary } };

export function parseValhallaResponse(
  json: ValhallaResponse,
  points: Place[],
  prefs: RoadPreferences,
): PlannedRoute {
  const stages: Stage[] = json.trip.legs.map((leg, i) => ({
    index: i,
    from: points[i],
    to: points[i + 1],
    distanceKm: leg.summary.length,
    durationMin: leg.summary.time / 60,
    geometry: decodePolyline6(leg.shape),
  }));
  const geometry: LngLat[] = stages.flatMap((s, i) => (i === 0 ? s.geometry : s.geometry.slice(1)));
  const { countries, crossings } = detectBorderCrossings(stages);
  return {
    id: `valhalla-${Date.now()}`,
    geometry,
    stages,
    distanceKm: json.trip.summary.length,
    durationMin: json.trip.summary.time / 60,
    countries,
    crossings,
    preferences: prefs,
    engine: 'valhalla',
    hasTolls: !!json.trip.summary.has_toll,
    hasHighways: !!json.trip.summary.has_highway,
  };
}

/**
 * Regras do servidor público do FOSSGIS (valhalla1.openstreetmap.de): no máximo 1 pedido
 * por segundo, User-Agent que identifique a app e atribuição ao OpenStreetMap.
 * Ref.: https://www.fossgis.de/arbeitsgruppen/osm-server/nutzungsbedingungen/
 */
export const MIN_INTERVAL_MS = 1100;
export const USER_AGENT = 'APEXRide/1.0 (app de planeamento de viagens de mota)';

/** Garante um intervalo mínimo entre pedidos (fila simples). */
export function createThrottle(minIntervalMs: number, now: () => number = Date.now, sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))) {
  let next = 0;
  return async () => {
    const t = now();
    const wait = Math.max(0, next - t);
    next = Math.max(t, next) + minIntervalMs;
    if (wait > 0) await sleep(wait);
  };
}

export function createValhallaRouter(baseUrl: string, timeoutMs = 20000): RoutingEngine {
  const throttle = createThrottle(MIN_INTERVAL_MS);
  const cache = new Map<string, PlannedRoute>();
  return {
    async route(points, prefs) {
      const body = JSON.stringify(buildValhallaRequest(points, prefs));
      const hit = cache.get(body);
      if (hit) return hit;
      await throttle();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(`${baseUrl.replace(/\/$/, '')}/route`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'User-Agent': USER_AGENT },
          body,
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`Valhalla respondeu ${res.status}: ${(await res.text()).slice(0, 200)}`);
        const route = parseValhallaResponse((await res.json()) as ValhallaResponse, points, prefs);
        if (cache.size > 30) cache.delete(cache.keys().next().value as string);
        cache.set(body, route);
        return route;
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
