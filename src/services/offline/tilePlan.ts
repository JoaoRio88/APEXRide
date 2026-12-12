import type { LngLat } from '../../domain/types';
import { densify } from '../../utils/geo';

/** [oeste, sul, este, norte] */
export type Bounds = [number, number, number, number];

/**
 * Regras de uso do OpenFreeMap para descargas offline: cada descarga até 3000 tiles
 * e 50 MB, iniciada pelo utilizador. Ficamos bem abaixo para ter margem em zonas
 * urbanas (tiles mais pesadas).
 */
export const OFFLINE_RULES = {
  maxTilesPerPack: 3000,
  maxMbPerPack: 50,
} as const;

export type PackPlanOptions = {
  minZoom: number;
  maxZoom: number;
  /** Margem de cada lado da rota, em km. */
  padKm: number;
  /** Orçamento de tiles por parte (≤ OFFLINE_RULES.maxTilesPerPack). */
  maxTiles: number;
  /** Peso médio estimado de uma tile vetorial, em KB (só para mostrar ao utilizador). */
  avgTileKb: number;
};

export const DEFAULT_PACK_OPTIONS: PackPlanOptions = {
  minZoom: 8,
  maxZoom: 14,
  padKm: 3,
  maxTiles: 1500,
  avgTileKb: 25,
};

export type RoutePack = {
  /** 1..N */
  part: number;
  bounds: Bounds;
  tileCount: number;
  estimatedMb: number;
  /** Índices (na geometria densificada) que esta parte cobre. */
  fromIdx: number;
  toIdx: number;
};

/** Converte longitude/latitude para coordenadas de tile (Web Mercator, XYZ). */
export function lngLatToTile(lng: number, lat: number, z: number): { x: number; y: number } {
  const n = 2 ** z;
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const latRad = (clampedLat * Math.PI) / 180;
  const x = Math.floor(((lng + 180) / 360) * n);
  const y = Math.floor(((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n);
  return { x: Math.min(n - 1, Math.max(0, x)), y: Math.min(n - 1, Math.max(0, y)) };
}

/** Número de tiles de uma caixa entre minZoom e maxZoom (inclusive), como o MapLibre as pede. */
export function tileCount(bounds: Bounds, minZoom: number, maxZoom: number): number {
  const [w, s, e, n] = bounds;
  let total = 0;
  for (let z = minZoom; z <= maxZoom; z++) {
    const a = lngLatToTile(w, n, z);
    const b = lngLatToTile(e, s, z);
    total += (b.x - a.x + 1) * (b.y - a.y + 1);
  }
  return total;
}

/** Caixa envolvente com margem em km. */
export function paddedBounds(points: LngLat[], padKm: number): Bounds {
  let w = Infinity;
  let s = Infinity;
  let e = -Infinity;
  let n = -Infinity;
  for (const [lng, lat] of points) {
    if (lng < w) w = lng;
    if (lng > e) e = lng;
    if (lat < s) s = lat;
    if (lat > n) n = lat;
  }
  const dLat = padKm / 111.32;
  const midLat = ((s + n) / 2) * (Math.PI / 180);
  const dLng = padKm / (111.32 * Math.max(0.2, Math.cos(midLat)));
  return [w - dLng, s - dLat, e + dLng, n + dLat];
}

/** Garante pontos a cada ~stepKm para que nenhum troço salte por cima de uma parte. */
function densifyLine(line: LngLat[], stepKm: number): LngLat[] {
  if (line.length < 2) return line.slice();
  const out: LngLat[] = [line[0]];
  for (let i = 1; i < line.length; i++) {
    const seg = densify(line[i - 1], line[i], stepKm);
    for (let j = 1; j < seg.length; j++) out.push(seg[j]);
  }
  return out;
}

/**
 * Divide o corredor de uma rota em partes que cumprem o limite de tiles de cada
 * descarga. Cada parte é uma caixa à volta de um troço contínuo; partes seguidas
 * partilham um ponto para não deixar buracos.
 */
export function planRoutePacks(geometry: LngLat[], options: Partial<PackPlanOptions> = {}): RoutePack[] {
  const opt = { ...DEFAULT_PACK_OPTIONS, ...options };
  const maxTiles = Math.min(opt.maxTiles, OFFLINE_RULES.maxTilesPerPack);
  const line = densifyLine(geometry, 1);
  if (line.length === 0) return [];

  const count = (pts: LngLat[]) => tileCount(paddedBounds(pts, opt.padKm), opt.minZoom, opt.maxZoom);
  const packs: RoutePack[] = [];
  let start = 0;

  while (start < line.length) {
    // A caixa só cresce com o troço, por isso a contagem é monótona: pesquisa binária.
    let lo = start;
    let hi = line.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (count(line.slice(start, mid + 1)) <= maxTiles) lo = mid;
      else hi = mid - 1;
    }
    const end = lo;
    const pts = line.slice(start, end + 1);
    const bounds = paddedBounds(pts, opt.padKm);
    const tiles = tileCount(bounds, opt.minZoom, opt.maxZoom);
    packs.push({
      part: packs.length + 1,
      bounds,
      tileCount: tiles,
      estimatedMb: Math.round(((tiles * opt.avgTileKb) / 1024) * 10) / 10,
      fromIdx: start,
      toIdx: end,
    });
    if (end >= line.length - 1) break;
    // Um único ponto que já excede o orçamento: avança na mesma para não ficar preso.
    start = end > start ? end : end + 1;
  }
  return packs;
}

export function totalEstimatedMb(packs: RoutePack[]): number {
  return Math.round(packs.reduce((acc, p) => acc + p.estimatedMb, 0) * 10) / 10;
}
