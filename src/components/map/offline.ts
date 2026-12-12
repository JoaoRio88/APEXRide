import { MAP_STYLE_URL } from './style';

export type OfflineRegion = {
  id: string;
  name: string;
  /** [oeste, sul, este, norte] */
  bounds: [number, number, number, number];
  minZoom: number;
  maxZoom: number;
};

/** Regiões sugeridas para descarregar antes de partir. */
export const OFFLINE_REGIONS: OfflineRegion[] = [
  { id: 'pt-norte', name: 'Portugal — Norte', bounds: [-8.9, 40.8, -6.1, 42.2], minZoom: 6, maxZoom: 14 },
  { id: 'pt-centro', name: 'Portugal — Centro', bounds: [-9.0, 39.2, -6.8, 40.9], minZoom: 6, maxZoom: 14 },
  { id: 'pt-sul', name: 'Portugal — Sul', bounds: [-9.5, 36.9, -7.3, 39.3], minZoom: 6, maxZoom: 14 },
  { id: 'es-picos', name: 'Espanha — Picos da Europa', bounds: [-6.0, 42.6, -4.2, 43.6], minZoom: 6, maxZoom: 14 },
  { id: 'pirineus', name: 'Pirenéus (ES/FR/AD)', bounds: [-1.9, 42.2, 3.3, 43.6], minZoom: 6, maxZoom: 13 },
];

/**
 * Descarrega uma região para uso offline (tiles do mapa).
 * O routing offline precisa ainda dos tiles do Valhalla no dispositivo (ver docs/ARQUITETURA.md).
 */
export async function downloadRegion(region: OfflineRegion, onProgress: (pct: number) => void) {
  const { OfflineManager } = await import('@maplibre/maplibre-react-native');
  return OfflineManager.createPack(
    {
      mapStyle: MAP_STYLE_URL,
      bounds: region.bounds,
      minZoom: region.minZoom,
      maxZoom: region.maxZoom,
      metadata: { id: region.id, name: region.name },
    },
    (_pack, status) => onProgress(status.percentage),
    (_pack, err) => console.warn('[offline]', err.message),
  );
}
