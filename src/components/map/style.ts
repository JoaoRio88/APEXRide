import { isLight } from '@/theme';

/**
 * Estilo do mapa. Por defeito: OpenFreeMap (tiles vetoriais OSM, gratuito, sem
 * chave, uso comercial permitido; atribuição © OpenMapTiles / © OpenStreetMap
 * mostrada pelo MapLibre): "dark" no tema escuro e "positron" (cinzas suaves) no
 * claro. EXPO_PUBLIC_MAP_STYLE_URL só substitui quando aponta para outro servidor
 * (ex.: tiles próprias em PMTiles); se for o OpenFreeMap, segue o tema da app.
 */
const themed = `https://tiles.openfreemap.org/styles/${isLight ? 'positron' : 'dark'}`;
const custom = process.env.EXPO_PUBLIC_MAP_STYLE_URL;
export const MAP_STYLE_URL = custom && !custom.includes('tiles.openfreemap.org/styles/') ? custom : themed;

/** O OpenFreeMap pede um User-Agent único por app. */
export const MAP_USER_AGENT = 'APEXRide/1.0 (app de planeamento de viagens de mota)';
