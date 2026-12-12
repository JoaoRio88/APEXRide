import type { MythicRoute, PlannedRoute } from '../domain/types';
import { buildMockRoute } from './routing/mockRouter';

const cache = new Map<string, PlannedRoute>();

/** Traçado (mock) de uma rota mítica, calculado uma vez a partir das paragens. */
export function mythicPlanned(route: MythicRoute): PlannedRoute {
  let r = cache.get(route.id);
  if (!r) {
    r = buildMockRoute(route.stops, { avoidMotorways: true, avoidTolls: true, preferCurvy: true });
    cache.set(route.id, r);
  }
  return r;
}
