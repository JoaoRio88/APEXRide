import type { LngLat } from '../domain/types';

const R = 6371; // raio médio da Terra em km
const toRad = (d: number) => (d * Math.PI) / 180;

/** Distância em linha reta (haversine), em km. */
export function haversineKm(a: LngLat, b: LngLat): number {
  const dLat = toRad(b[1] - a[1]);
  const dLon = toRad(b[0] - a[0]);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function lineLengthKm(line: LngLat[]): number {
  let total = 0;
  for (let i = 1; i < line.length; i++) total += haversineKm(line[i - 1], line[i]);
  return total;
}

/** Interpola pontos ao longo de um segmento a cada ~stepKm. */
export function densify(a: LngLat, b: LngLat, stepKm = 2): LngLat[] {
  const n = Math.max(1, Math.ceil(haversineKm(a, b) / stepKm));
  const out: LngLat[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
  }
  return out;
}

/**
 * Traçado "sinuoso" de demonstração entre dois pontos: adiciona uma ondulação
 * perpendicular para simular estradas nacionais. Só para dados mock.
 */
export function wigglyLine(a: LngLat, b: LngLat, amplitudeDeg: number, waves = 3, stepKm = 2): LngLat[] {
  const base = densify(a, b, stepKm);
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  return base.map((p, i) => {
    const t = i / (base.length - 1);
    const off = Math.sin(t * Math.PI * 2 * waves) * amplitudeDeg * Math.sin(t * Math.PI);
    return [p[0] + nx * off, p[1] + ny * off] as LngLat;
  });
}

/** Ray casting: ponto dentro de polígono (anel exterior, sem buracos). */
export function pointInPolygon(p: LngLat, ring: LngLat[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersect = yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/** Distância mínima (km) de um ponto a uma polilinha (aproximação pelos vértices densificados). */
export function distanceToLineKm(p: LngLat, line: LngLat[]): number {
  let min = Infinity;
  for (const q of line) {
    const d = haversineKm(p, q);
    if (d < min) min = d;
  }
  return min;
}

export function boundsOf(points: LngLat[]): [number, number, number, number] {
  let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity;
  for (const [x, y] of points) {
    if (x < w) w = x;
    if (x > e) e = x;
    if (y < s) s = y;
    if (y > n) n = y;
  }
  return [w, s, e, n];
}

/** Descodifica polyline com precisão 6 (formato usado pelo Valhalla). */
export function decodePolyline6(str: string): LngLat[] {
  const coords: LngLat[] = [];
  let index = 0, lat = 0, lng = 0;
  const factor = 1e6;
  while (index < str.length) {
    for (const which of [0, 1]) {
      let result = 0, shift = 0, byte: number;
      do {
        byte = str.charCodeAt(index++) - 63;
        result |= (byte & 0x1f) << shift;
        shift += 5;
      } while (byte >= 0x20);
      const delta = result & 1 ? ~(result >> 1) : result >> 1;
      if (which === 0) lat += delta;
      else lng += delta;
    }
    coords.push([lng / factor, lat / factor]);
  }
  return coords;
}
