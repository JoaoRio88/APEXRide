import type { CommunityRoute, CountryCode, LngLat, RideHistoryEntry, RoadSurface } from '../../domain/types';
import { wigglyLine } from '../../utils/geo';

type Seed = { id: string; title: string; author: string; distanceKm: number; surface: RoadSurface; avgStars: number; ratings: number; photos: number; coord: LngLat; country: CountryCode; bearingDeg: number };

/** Volta ilustrativa: sai do ponto de partida e regressa por outro lado. */
function loopFrom(start: LngLat, distanceKm: number, bearingDeg: number): LngLat[] {
  const reachKm = distanceKm / 2.6;
  const b = (bearingDeg * Math.PI) / 180;
  const far: LngLat = [
    start[0] + (reachKm * Math.sin(b)) / (111.32 * Math.cos((start[1] * Math.PI) / 180)),
    start[1] + (reachKm * Math.cos(b)) / 111.32,
  ];
  return [...wigglyLine(start, far, 0.06, 1.5), ...wigglyLine(far, start, 0.05, 2).slice(1)];
}

const seeds: Seed[] = [
  { id: 'c1', title: 'Serra da Freita ao pôr do sol', author: 'rui.gs1200', distanceKm: 86, surface: 'bom', avgStars: 4.8, ratings: 214, photos: 12, coord: [-8.27, 40.87], country: 'PT', bearingDeg: 120 },
  { id: 'c2', title: 'Barragens do Cávado', author: 'ana_mt07', distanceKm: 132, surface: 'excelente', avgStars: 4.7, ratings: 187, photos: 9, coord: [-8.0, 41.7], country: 'PT', bearingDeg: 60 },
  { id: 'c3', title: 'Sanabria e Lago de Sanabria', author: 'motero_zamora', distanceKm: 95, surface: 'bom', avgStars: 4.5, ratings: 98, photos: 7, coord: [-6.71, 42.12], country: 'ES', bearingDeg: 300 },
  { id: 'c4', title: 'M-501 e Puerto de Navacerrada', author: 'lucia.r', distanceKm: 160, surface: 'irregular', avgStars: 4.1, ratings: 76, photos: 5, coord: [-4.01, 40.79], country: 'ES', bearingDeg: 20 },
  { id: 'c5', title: 'Arouca, Paiva e Castelo de Paiva', author: 'tiago.africa', distanceKm: 104, surface: 'bom', avgStars: 4.6, ratings: 143, photos: 15, coord: [-8.25, 40.93], country: 'PT', bearingDeg: 340 },
];

/** Rotas partilhadas pela comunidade (utilizadores fictícios, dados de demonstração). */
export const communityRoutes: CommunityRoute[] = seeds.map(({ bearingDeg, ...s }) => ({
  ...s,
  geometry: loopFrom(s.coord, s.distanceKm, bearingDeg),
  visibility: 'publica',
  mine: false,
  theme: 'rotas',
}));

/** Histórico mock do utilizador (para o filtro anti-repetição de 60 dias). */
export const rideHistory: RideHistoryEntry[] = [
  { placeId: 'pinhao', rodeOn: '2026-11-29' },
  { placeId: 'geres', rodeOn: '2026-11-08' },
  { placeId: 'amarante', rodeOn: '2026-12-06' },
  { placeId: 'arouca', rodeOn: '2026-08-15' }, // há mais de 60 dias: pode voltar a ser sugerido
];
