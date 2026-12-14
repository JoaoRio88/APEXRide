import type { LngLat, Place, PlannedRoute, RoadPreferences, Stage } from '../../domain/types';
import { haversineKm, wigglyLine } from '../../utils/geo';
import { detectBorderCrossings } from '../borders';
import type { RoutingEngine } from './types';

/**
 * Parâmetros da estimativa local. Servem também de fallback offline quando o
 * motor Valhalla não está disponível (sem rede e sem tiles de routing no dispositivo).
 */
export function estimateFactors(prefs: RoadPreferences) {
  let roadFactor = prefs.avoidMotorways ? 1.25 : 1.12; // km de estrada por km em linha reta
  let speedKmh = prefs.avoidMotorways ? 68 : 92;
  if (prefs.preferCurvy) {
    roadFactor = 1.42;
    speedKmh = 56;
  }
  if (prefs.avoidTolls && !prefs.avoidMotorways) {
    roadFactor *= 1.04;
    speedKmh -= 8;
  }
  const amplitude = prefs.preferCurvy ? 0.035 : prefs.avoidMotorways ? 0.015 : 0.006;
  return { roadFactor, speedKmh, amplitude };
}

export function buildMockRoute(points: Place[], prefs: RoadPreferences): PlannedRoute {
  if (points.length < 2) throw new Error('São precisos pelo menos origem e destino.');
  const { roadFactor, speedKmh, amplitude } = estimateFactors(prefs);

  const stages: Stage[] = [];
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1];
    const to = points[i];
    const straight = haversineKm(from.coord, to.coord);
    const distanceKm = straight * roadFactor;
    const waves = Math.max(1, Math.round(straight / 25));
    const geometry = wigglyLine(from.coord, to.coord, amplitude, waves);
    stages.push({
      index: i - 1,
      from,
      to,
      distanceKm,
      durationMin: (distanceKm / speedKmh) * 60,
      geometry,
      // Sem motor de rotas não há curvas reais: só a direção geral e a chegada.
      maneuvers: [
        { kind: 'partida', instruction: `Siga em direção a ${to.name}.`, beginIndex: 0, lengthKm: distanceKm },
        { kind: 'chegada', instruction: `Chegou a ${to.name}.`, beginIndex: geometry.length - 1, lengthKm: 0 },
      ],
    });
  }

  const geometry: LngLat[] = stages.flatMap((s, i) => (i === 0 ? s.geometry : s.geometry.slice(1)));
  const { countries, crossings } = detectBorderCrossings(stages);

  return {
    id: `mock-${points.map((p) => p.id).join('-')}`,
    geometry,
    stages,
    distanceKm: stages.reduce((a, s) => a + s.distanceKm, 0),
    durationMin: stages.reduce((a, s) => a + s.durationMin, 0),
    countries,
    crossings,
    preferences: prefs,
    engine: 'mock',
  };
}

export const mockRouter: RoutingEngine = {
  async route(points, prefs) {
    return buildMockRoute(points, prefs);
  },
};
