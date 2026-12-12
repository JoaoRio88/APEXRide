import { pois } from '../data/mock/pois';
import { places } from '../data/mock/places';
import type { LngLat, Place, Poi, PoiCategory } from '../domain/types';
import { distanceToLineKm, haversineKm } from '../utils/geo';

/** POIs a menos de `bufferKm` do traçado. Em produção: ST_DWithin no PostGIS ou índice local. */
export function poisAlongRoute(line: LngLat[], bufferKm = 12, categories?: PoiCategory[]): Poi[] {
  return pois.filter(
    (p) => (!categories || categories.includes(p.category)) && distanceToLineKm(p.coord, line) <= bufferKm,
  );
}

/** Toque no mapa → localidade mais próxima (até maxKm). Em produção: reverse geocoding OSM. */
export function nearestPlace(coord: LngLat, maxKm = 25): Place | null {
  let best: Place | null = null;
  let bestD = Infinity;
  for (const p of places) {
    const d = haversineKm(coord, p.coord);
    if (d < bestD) {
      best = p;
      bestD = d;
    }
  }
  return bestD <= maxKm ? best : null;
}
