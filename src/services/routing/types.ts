import type { Place, PlannedRoute, RoadPreferences } from '../../domain/types';

export interface RoutingEngine {
  /** Calcula a rota passando por todos os pontos, por ordem. Cada par consecutivo é uma etapa. */
  route(points: Place[], prefs: RoadPreferences): Promise<PlannedRoute>;
}
