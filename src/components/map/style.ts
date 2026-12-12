/**
 * Estilo do mapa. Por defeito usa as demotiles do MapLibre (só para desenvolvimento).
 * Produção: tiles vetoriais OSM próprias (ex.: Protomaps/PMTiles numa CDN) com um estilo
 * escuro APEXRide, descarregáveis por região com o OfflineManager (ver offline.ts).
 */
export const MAP_STYLE_URL = process.env.EXPO_PUBLIC_MAP_STYLE_URL ?? 'https://demotiles.maplibre.org/style.json';
