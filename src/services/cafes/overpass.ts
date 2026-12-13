import type { LngLat } from '../../domain/types';
import { haversineKm } from '../../utils/geo';

/**
 * Cafés reais do OpenStreetMap à volta de um ponto (Overpass API, gratuito e sem chave).
 * Ref.: https://wiki.openstreetmap.org/wiki/Overpass_API
 */
export const OVERPASS_URL = 'https://overpass-api.de/api/interpreter';

export type RealCafe = { id: string; name: string; coord: LngLat; distanceKm: number };

export function cafeQuery(at: LngLat, radiusM = 2500): string {
  const [lon, lat] = at;
  return `[out:json][timeout:8];node(around:${radiusM},${lat.toFixed(5)},${lon.toFixed(5)})[amenity=cafe][name];out 20;`;
}

export function parseCafes(json: unknown, at: LngLat): RealCafe[] {
  const els = ((json as { elements?: { id?: number; lat?: number; lon?: number; tags?: { name?: string } }[] })?.elements ?? []);
  return els
    .filter((e) => typeof e.lat === 'number' && typeof e.lon === 'number' && e.tags?.name)
    .map((e) => {
      const coord: LngLat = [e.lon!, e.lat!];
      return { id: `osm:n${e.id}`, name: e.tags!.name!, coord, distanceKm: haversineKm(at, coord) };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

/** O café com nome mais perto do ponto, ou null (sem rede ou sem cafés no OSM). */
export async function nearestCafe(at: LngLat, signal?: AbortSignal): Promise<RealCafe | null> {
  const res = await fetch(OVERPASS_URL, {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'APEXRide/1.0 (app de rotas de mota)' },
    body: `data=${encodeURIComponent(cafeQuery(at))}`,
  });
  if (!res.ok) throw new Error(`Overpass ${res.status}`);
  return parseCafes(await res.json(), at)[0] ?? null;
}
