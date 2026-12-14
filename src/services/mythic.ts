import type { MythicRoute, PlannedRoute } from '../domain/types';
import { buildMockRoute } from './routing/mockRouter';

const cache = new Map<string, PlannedRoute>();

/** Paragens a desenhar: nas voltas circulares, fecha com o regresso ao início. */
export function mythicStops(route: MythicRoute) {
  const { stops } = route;
  return route.circular && stops.length > 2 && stops[stops.length - 1].id !== stops[0].id ? [...stops, stops[0]] : stops;
}

/** Traçado (mock) de uma rota mítica, calculado uma vez a partir das paragens. */
export function mythicPlanned(route: MythicRoute): PlannedRoute {
  let r = cache.get(route.id);
  if (!r) {
    r = buildMockRoute(mythicStops(route), { avoidMotorways: true, avoidTolls: true, preferCurvy: true });
    cache.set(route.id, r);
  }
  return r;
}
