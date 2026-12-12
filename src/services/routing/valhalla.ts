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
    directions_type: 'maneuvers' as const,
  };
}

type ValhallaLeg = { shape: string; summary: { length: number; time: number } };
type ValhallaResponse = { trip: { legs: ValhallaLeg[]; summary: { length: number; time: number } } };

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
  };
}

export function createValhallaRouter(baseUrl: string, timeoutMs = 15000): RoutingEngine {
  return {
    async route(points, prefs) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(`${baseUrl.replace(/\/$/, '')}/route`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(buildValhallaRequest(points, prefs)),
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`Valhalla respondeu ${res.status}`);
        return parseValhallaResponse((await res.json()) as ValhallaResponse, points, prefs);
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
