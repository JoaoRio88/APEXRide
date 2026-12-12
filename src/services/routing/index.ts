import type { Place, PlannedRoute, RoadPreferences } from '../../domain/types';
import { mockRouter } from './mockRouter';
import { createValhallaRouter } from './valhalla';

const valhallaUrl = process.env.EXPO_PUBLIC_VALHALLA_URL;
const valhalla = valhallaUrl ? createValhallaRouter(valhallaUrl) : null;

/**
 * Usa o Valhalla quando EXPO_PUBLIC_VALHALLA_URL está definido; se falhar
 * (sem rede, servidor em baixo), cai para a estimativa local para não deixar o motard sem rota.
 */
export async function planRoute(points: Place[], prefs: RoadPreferences): Promise<PlannedRoute> {
  if (valhalla) {
    try {
      return await valhalla.route(points, prefs);
    } catch (e) {
      console.warn('[routing] Valhalla indisponível, a usar estimativa local', e);
    }
  }
  return mockRouter.route(points, prefs);
}

export { buildMockRoute } from './mockRouter';
export { buildValhallaRequest } from './valhalla';
