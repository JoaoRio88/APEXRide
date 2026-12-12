import type { CountryCode, LngLat } from '../../domain/types';

/**
 * Contornos MUITO simplificados de PT, ES (resto da Península), FR (sudoeste) e AD,
 * suficientes para demonstrar a deteção de fronteiras no MVP.
 *
 * Em produção: polígonos Natural Earth 1:10m / OSM admin_level=2, com ST_Intersects
 * no PostGIS (online) e um pacote GeoJSON simplificado embutido na app (offline).
 */
export const countryRings: { country: CountryCode; ring: LngLat[] }[] = [
  {
    country: 'AD',
    ring: [[1.41, 42.43], [1.79, 42.43], [1.79, 42.66], [1.41, 42.66], [1.41, 42.43]],
  },
  {
    country: 'PT',
    ring: [
      [-10.5, 41.87], [-8.87, 41.87], [-8.2, 42.15], [-8.08, 41.82], [-7.9, 41.87], [-7.2, 41.88],
      [-6.9, 41.94], [-6.55, 41.97], [-6.15, 41.55], [-6.45, 41.25], [-6.93, 41.02], [-6.8, 40.86],
      [-6.85, 40.25], [-7.02, 39.67], [-7.53, 39.66], [-7.0, 39.05], [-7.32, 38.44], [-7.1, 38.18],
      [-7.25, 37.98], [-7.5, 37.55], [-7.42, 37.17], [-7.42, 36.8], [-10.5, 36.8], [-10.5, 41.87],
    ],
  },
  {
    country: 'FR',
    ring: [
      [-1.79, 43.37], [-1.6, 43.25], [-1.38, 43.03], [-0.75, 42.95], [-0.3, 42.8], [0.66, 42.84],
      [1.41, 42.66], [1.79, 42.57], [2.0, 42.4], [3.2, 42.43], [8.0, 43.5], [8.0, 51.5],
      [-5.0, 48.5], [-2.2, 46.0], [-2.2, 43.45], [-1.79, 43.37],
    ],
  },
  {
    // Resto da Península Ibérica (avaliado depois de PT, AD e FR).
    country: 'ES',
    ring: [[-9.6, 35.9], [3.4, 35.9], [3.4, 43.9], [-9.6, 43.9], [-9.6, 35.9]],
  },
];

export const countryNames: Record<CountryCode, string> = {
  PT: 'Portugal',
  ES: 'Espanha',
  FR: 'França',
  AD: 'Andorra',
};

export const countryFlags: Record<CountryCode, string> = {
  PT: '🇵🇹',
  ES: '🇪🇸',
  FR: '🇫🇷',
  AD: '🇦🇩',
};
