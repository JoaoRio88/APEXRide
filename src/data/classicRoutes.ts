import type { LngLat, Place, RouteTheme } from '../domain/types';

/**
 * Voltas clássicas que não são rotas míticas. As paragens são locais reais; o
 * traçado exato é calculado pelo motor de rotas a partir da posição do motard.
 */
const stop = (id: string, name: string, region: string, coord: LngLat): Place => ({ id, name, region, country: 'PT', coord });

export type ClassicRoute = {
  id: string;
  title: string;
  roads: string;
  theme: RouteTheme;
  pitch: string;
  /** Paragens em ordem (a última é o destino). */
  stops: Place[];
  /** Ficheiro do Wikimedia Commons para a foto do cartão (opcional). */
  photoFile?: string;
};

export const classicRoutes: ClassicRoute[] = [
  {
    id: 'classica-freita',
    theme: 'miradouros',
    title: 'Serra da Freita e Frecha da Mizarela',
    roads: 'N326 · N224 · serra',
    pitch: 'Subida pela serra a partir de Arouca, planalto aberto e a maior cascata de Portugal continental.',
    stops: [
      stop('arouca', 'Arouca', 'Aveiro', [-8.247, 40.929]),
      stop('mizarela', 'Frecha da Mizarela', 'Arouca', [-8.214, 40.869]),
      stop('vale-de-cambra', 'Vale de Cambra', 'Aveiro', [-8.396, 40.85]),
    ],
    photoFile: 'Serra da Freita, Arouca 1.jpg',
  },
  {
    id: 'classica-marao',
    theme: 'curvas',
    title: 'Serra do Marão pela N15',
    roads: 'N15 · serra do Marão',
    pitch: 'A velha estrada do Marão, sem camiões desde o túnel: curvas de montanha até Vila Real.',
    stops: [
      stop('amarante', 'Amarante', 'Porto', [-8.077, 41.271]),
      stop('alto-marao', 'Alto do Marão', 'Amarante', [-7.94, 41.262]),
      stop('vila-real', 'Vila Real', 'Vila Real', [-7.744, 41.301]),
    ],
    photoFile: 'Serra do Marão, Portugal (Unsplash).jpg',
  },
  {
    id: 'classica-costa',
    theme: 'marginais',
    title: 'Costa verde até Viana',
    roads: 'N13 · costa atlântica',
    pitch: 'Volta tranquila junto ao mar, com subida final a Santa Luzia e a vista sobre o Lima.',
    stops: [
      stop('vila-do-conde', 'Vila do Conde', 'Porto', [-8.745, 41.353]),
      stop('esposende', 'Esposende', 'Braga', [-8.781, 41.533]),
      stop('viana', 'Viana do Castelo', 'Viana do Castelo', [-8.83, 41.693]),
      stop('santa-luzia', 'Santa Luzia', 'Viana do Castelo', [-8.835, 41.702]),
    ],
    photoFile: 'Vista do Santuário de Santa Luzia em Viana do Castelo (36469067843).jpg',
  },
];
