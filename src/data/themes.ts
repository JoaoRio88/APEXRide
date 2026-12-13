import type { CountryCode, LngLat, RouteTheme } from '../domain/types';
import { places } from './mock/places';

export const ROUTE_THEMES: { id: RouteTheme; label: string; hint: string; icon: string }[] = [
  { id: 'curvas', label: 'Curvas', hint: 'Estradas sinuosas para desfrutar', icon: 'chart-bell-curve' },
  { id: 'montanha', label: 'Montanha', hint: 'Serras, passos e altitude', icon: 'image-filter-hdr' },
  { id: 'marginais', label: 'Marginais', hint: 'Junto ao mar ou ao rio', icon: 'waves' },
  { id: 'miradouros', label: 'Miradouros', hint: 'Voltas com vistas', icon: 'binoculars' },
  { id: 'rotas', label: 'Passeios', hint: 'Voltas variadas e viagens', icon: 'road-variant' },
];

export const themeLabel = (t: RouteTheme) => ROUTE_THEMES.find((x) => x.id === t)?.label ?? 'Passeios';

export const COUNTRY_NAMES: Record<CountryCode, string> = { PT: 'Portugal', ES: 'Espanha', FR: 'França', AD: 'Andorra' };

/** Distritos de Portugal agrupados em zonas (mais úteis para filtrar). */
const PT_ZONES: Record<string, string> = {
  'Viana do Castelo': 'Norte',
  Braga: 'Norte',
  Porto: 'Norte',
  'Vila Real': 'Norte',
  Bragança: 'Norte',
  Aveiro: 'Centro',
  Viseu: 'Centro',
  Guarda: 'Centro',
  Coimbra: 'Centro',
  'Castelo Branco': 'Centro',
  Leiria: 'Centro',
  Lisboa: 'Lisboa e Vale do Tejo',
  Santarém: 'Lisboa e Vale do Tejo',
  Setúbal: 'Lisboa e Vale do Tejo',
  Portalegre: 'Alentejo',
  Évora: 'Alentejo',
  Beja: 'Alentejo',
  Faro: 'Algarve',
};

const distKm = (a: LngLat, b: LngLat) => {
  const dx = (a[0] - b[0]) * 111 * Math.cos(((a[1] + b[1]) / 2) * (Math.PI / 180));
  const dy = (a[1] - b[1]) * 111;
  return Math.hypot(dx, dy);
};

/** Região do ponto de partida: zona em Portugal; região autónoma em Espanha e França. */
export function regionOf(coord: LngLat, country: CountryCode): string {
  let best: { region: string; d: number } | null = null;
  for (const p of places) {
    if (p.country !== country) continue;
    const d = distKm(coord, p.coord);
    if (!best || d < best.d) best = { region: p.region, d };
  }
  if (!best || best.d > 150) return COUNTRY_NAMES[country];
  return country === 'PT' ? PT_ZONES[best.region] ?? best.region : best.region;
}
