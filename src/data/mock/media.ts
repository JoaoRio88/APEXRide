/**
 * Fotografias de exemplo (Wikimedia Commons, licenças livres) e números de
 * demonstração para as rotas míticas, até haver fotos e classificações reais
 * da comunidade. As imagens carregam no telemóvel a partir do Commons.
 */

export type Photo = {
  /** URL da imagem (miniatura com 800 px de largura). */
  uri: string;
  /** Página do ficheiro no Commons (autor e licença). */
  page: string;
  credit: string;
};

export const commons = (file: string): Photo => ({
  uri: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=800`,
  page: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}`,
  credit: 'Wikimedia Commons',
});

/** Por nome da rota mítica (o id muda entre os dados locais e o Supabase). */
const mythicPhotos: Record<string, Photo> = {
  'Estrada Nacional 2': commons('River Douro Valley Portugal - Vallée de la rivière Douro Portugal - Wine Vin Porto - Picture Image Photography (14962280582).jpg'),
  'N222 — Régua ao Pinhão': commons('Estrada Nacional 222.jpg'),
  'Rota Norte — Minho e Gerês': commons('Parque nacional de Peneda-Gerês (25406921253).jpg'),
  'Serra da Estrela (N339)': commons('Driving up the N339 to the high regions of Serra da Estrela NP (48853080738).jpg'),
  'Picos da Europa': commons('Picos de Europa - Fuente Dé - 01.jpg'),
  'Travessia dos Pirenéus': commons('Col tourmalet 01.jpg'),
};

export function mythicPhoto(name: string): Photo | null {
  return mythicPhotos[name] ?? null;
}

/** Classificação de demonstração das rotas míticas (até haver votos reais). */
const mythicRating: Record<string, { stars: number; count: number; tags: string[] }> = {
  'Estrada Nacional 2': { stars: 4.9, count: 1240, tags: ['Curvas', 'Cénica'] },
  'N222 — Régua ao Pinhão': { stars: 4.9, count: 1180, tags: ['Curvas', 'Vinhas'] },
  'Rota Norte — Minho e Gerês': { stars: 4.7, count: 640, tags: ['Serra', 'Barragens'] },
  'Serra da Estrela (N339)': { stars: 4.8, count: 910, tags: ['Montanha', 'Altitude'] },
  'Picos da Europa': { stars: 4.8, count: 850, tags: ['Passos', 'Miradouros'] },
  'Travessia dos Pirenéus': { stars: 4.9, count: 720, tags: ['Colos', 'Épica'] },
};

export function mythicStats(name: string) {
  return mythicRating[name] ?? { stars: 4.6, count: 120, tags: ['Cénica'] };
}

/** Fotos das voltas de exemplo da comunidade (por id). */
export const communityPhotos: Record<string, Photo> = {
  c1: commons('Serra da Freita, Arouca 1.jpg'),
  c2: commons('Barragem da Caniçada (Gerês, Portugal).JPG'),
  c3: commons('Sanabria Lake - Lago de Sanabria.JPG'),
  c4: commons('Puerto de Navacerrada lado sur.JPG'),
  c5: commons('Castelo de Paiva.jpg'),
};

/** Foto da mota da garagem de exemplo. */
export const bikePhoto: Photo = commons('2024 BMW R1300GS Option 719 Tramuntana (1).jpg');
