import { isLight } from '@/theme';

/**
 * Estilo do mapa. Por defeito: OpenFreeMap (tiles vetoriais OSM, gratuito, sem
 * chave, uso comercial permitido; atribuição © OpenMapTiles / © OpenStreetMap
 * mostrada pelo MapLibre): "dark" no tema escuro e "positron" (cinzas suaves) no
 * claro. Pode ser trocado com EXPO_PUBLIC_MAP_STYLE_URL (ex.: tiles próprias em PMTiles).
 */
export const MAP_STYLE_URL =
  process.env.EXPO_PUBLIC_MAP_STYLE_URL || `https://tiles.openfreemap.org/styles/${isLight ? 'positron' : 'dark'}`;

/** O OpenFreeMap pede um User-Agent único por app. */
export const MAP_USER_AGENT = 'APEXRide/1.0 (app de planeamento de viagens de mota)';
