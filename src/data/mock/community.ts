import type { CommunityRoute, RideHistoryEntry } from '../../domain/types';

/** Rotas partilhadas pela comunidade (utilizadores fictícios). */
export const communityRoutes: CommunityRoute[] = [
  { id: 'c1', title: 'Serra da Freita ao pôr do sol', author: 'rui.gs1200', distanceKm: 86, surface: 'bom', likes: 214, photos: 12, coord: [-8.27, 40.87], country: 'PT' },
  { id: 'c2', title: 'Barragens do Cávado', author: 'ana_mt07', distanceKm: 132, surface: 'excelente', likes: 187, photos: 9, coord: [-8.0, 41.7], country: 'PT' },
  { id: 'c3', title: 'Sanabria e Lago de Sanabria', author: 'motero_zamora', distanceKm: 95, surface: 'bom', likes: 98, photos: 7, coord: [-6.71, 42.12], country: 'ES' },
  { id: 'c4', title: 'M-501 e Puerto de Navacerrada', author: 'lucia.r', distanceKm: 160, surface: 'irregular', likes: 76, photos: 5, coord: [-4.01, 40.79], country: 'ES' },
  { id: 'c5', title: 'Arouca, Paiva e Castelo de Paiva', author: 'tiago.africa', distanceKm: 104, surface: 'bom', likes: 143, photos: 15, coord: [-8.25, 40.93], country: 'PT' },
];

/** Histórico mock do utilizador (para o filtro anti-repetição de 60 dias). */
export const rideHistory: RideHistoryEntry[] = [
  { placeId: 'pinhao', rodeOn: '2026-11-29' },
  { placeId: 'geres', rodeOn: '2026-11-08' },
  { placeId: 'amarante', rodeOn: '2026-12-06' },
  { placeId: 'arouca', rodeOn: '2026-08-15' }, // há mais de 60 dias: pode voltar a ser sugerido
];
