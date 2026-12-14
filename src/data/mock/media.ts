/**
 * Fotografias de exemplo (Wikimedia Commons, licenças livres) e números de
 * demonstração para as rotas míticas, até haver fotos e classificações reais
 * da comunidade. As imagens carregam no telemóvel a partir do Commons.
 */

export type Photo = {
  /** URL da imagem (miniatura com 800 px de largura). */
  uri: string;
  /** Página do ficheiro no Commons (autor, licença e link para a licença). */
  page: string;
  /** Crédito curto mostrado sobre a foto, ex.: "Foto: Autor, CC BY-SA 4.0". */
  credit: string;
};

/**
 * Autor e licença de cada ficheiro do Commons usado na app, tirados da página do
 * ficheiro. Só licenças livres: CC0, domínio público, CC BY ou CC BY-SA. As
 * licenças CC BY e CC BY-SA obrigam a indicar o autor e a licença, por isso
 * cada foto mostra o crédito com link para a página do ficheiro.
 */
export const commonsCredits: Record<string, { author: string; license: string }> = {
  'Estrada Nacional 222.jpg': { author: 'sanjorgepinho', license: 'CC BY-SA 4.0' },
  'River Douro Valley Portugal - Vallée de la rivière Douro Portugal - Wine Vin Porto - Picture Image Photography (14962280582).jpg': {
    author: 'Grand Parc - Bordeaux, France',
    license: 'CC BY 2.0',
  },
  'Parque nacional de Peneda-Gerês (25406921253).jpg': { author: 'Gabriel González', license: 'CC BY 2.0' },
  'Driving up the N339 to the high regions of Serra da Estrela NP (48853080738).jpg': { author: 'Jelger Groeneveld', license: 'CC BY 2.0' },
  'Picos de Europa - Fuente Dé - 01.jpg': { author: 'Carlos Delgado', license: 'CC BY-SA 4.0' },
  'Col tourmalet 01.jpg': { author: 'Itzuvit', license: 'CC BY-SA 2.5' },
  'Serra da Freita, Arouca 1.jpg': { author: 'VetK2O3', license: 'CC BY-SA 4.0' },
  'Barragem da Caniçada (Gerês, Portugal).JPG': { author: 'Tanja Freibott', license: 'CC BY-SA 3.0 ES' },
  'Sanabria Lake - Lago de Sanabria.JPG': { author: 'Vickybol', license: 'CC BY-SA 4.0' },
  'Puerto de Navacerrada lado sur.JPG': { author: 'Cruccone', license: 'CC BY 3.0' },
  'Castelo de Paiva.jpg': { author: 'Vitor Oliveira', license: 'CC BY 2.0' },
  '2024 BMW R1300GS Option 719 Tramuntana (1).jpg': { author: 'Cjp24', license: 'CC BY-SA 4.0' },
  'Near Entre-os-Rios (30310073055).jpg': { author: 'FF Mira', license: 'CC BY-SA 2.0' },
  'Pinhão-Vinhas em montanha abrupta-20140913.jpg': { author: 'Daniel Villafruela', license: 'CC BY-SA 4.0' },
  'Serra de Sintra - Portugal (2454117249).jpg': { author: 'Vitor Oliveira', license: 'CC BY-SA 2.0' },
  'Estrada do Guincho - Portugal (2262965254).jpg': { author: 'Vitor Oliveira', license: 'CC BY-SA 2.0' },
  'Vale Glaciar de Manteigas - Portugal (50395137868).jpg': { author: 'Vitor Oliveira', license: 'CC BY-SA 2.0' },
  'Cascata da Portela do Homem (Geres).jpg': { author: 'Otto Domes', license: 'CC BY-SA 4.0' },
  'Parque Natural da Arrábida, Setúbal, Portugal, 2012-05-11, DD 02.JPG': { author: 'Diego Delso', license: 'CC BY-SA 3.0' },
  'Serra do Caramulo - Portugal (6929735785).jpg': { author: 'Vitor Oliveira', license: 'CC BY-SA 2.0' },
  'Aldeia de Xisto - Talasnal - Lousã.jpg': { author: 'Cidonio Rinaldi', license: 'CC BY-SA 3.0' },
  'Serra do Marão, Portugal (Unsplash).jpg': { author: 'João Rocha', license: 'CC0' },
  'Vista do Santuário de Santa Luzia em Viana do Castelo (36469067843).jpg': { author: 'Sos Curiosidades', license: 'CC BY-SA 2.0' },
};

export const commons = (file: string): Photo => {
  const c = commonsCredits[file];
  return {
    uri: `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=800`,
    page: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(file)}`,
    credit: c ? `Foto: ${c.author}, ${c.license}` : 'Foto: Wikimedia Commons',
  };
};

/** Por nome da rota mítica (o id muda entre os dados locais e o Supabase). */
const mythicPhotos: Record<string, Photo> = {
  'Estrada Nacional 2': commons('River Douro Valley Portugal - Vallée de la rivière Douro Portugal - Wine Vin Porto - Picture Image Photography (14962280582).jpg'),
  'N222 — Régua ao Pinhão': commons('Estrada Nacional 222.jpg'),
  'Rota Norte — Minho e Gerês': commons('Parque nacional de Peneda-Gerês (25406921253).jpg'),
  'Serra da Estrela (N339)': commons('Driving up the N339 to the high regions of Serra da Estrela NP (48853080738).jpg'),
  'Picos da Europa': commons('Picos de Europa - Fuente Dé - 01.jpg'),
  'Travessia dos Pirenéus': commons('Col tourmalet 01.jpg'),
  'N108 — Marginal do Douro': commons('Near Entre-os-Rios (30310073055).jpg'),
  'N222 completa — Gaia a Foz Côa': commons('Pinhão-Vinhas em montanha abrupta-20140913.jpg'),
  'Serra de Sintra': commons('Serra de Sintra - Portugal (2454117249).jpg'),
  'N247 — Costa de Cascais à Ericeira': commons('Estrada do Guincho - Portugal (2262965254).jpg'),
  'Serra da Estrela — Vale Glaciar (N338)': commons('Vale Glaciar de Manteigas - Portugal (50395137868).jpg'),
  'Gerês — Caniçada à Portela do Homem': commons('Cascata da Portela do Homem (Geres).jpg'),
  'Serra da Arrábida': commons('Parque Natural da Arrábida, Setúbal, Portugal, 2012-05-11, DD 02.JPG'),
  'Serra do Caramulo (N230)': commons('Serra do Caramulo - Portugal (6929735785).jpg'),
  'Serra da Lousã': commons('Aldeia de Xisto - Talasnal - Lousã.jpg'),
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
