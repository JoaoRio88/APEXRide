import type { LngLat, Place, RouteTheme } from '../domain/types';

/**
 * Voltas clássicas do Norte com partida na Galp do Freixo (Porto), ponto de
 * encontro habitual de motards. As paragens são vilas reais; o traçado exato
 * é calculado pelo motor de rotas quando a volta é aberta no Planear.
 */
export const GALP_FREIXO: Place = {
  id: 'galp-freixo',
  name: 'Galp do Freixo',
  region: 'Porto',
  country: 'PT',
  coord: [-8.57826, 41.1456],
};

const stop = (id: string, name: string, region: string, coord: LngLat): Place => ({ id, name, region, country: 'PT', coord });

export type FreixoRoute = {
  id: string;
  title: string;
  roads: string;
  theme: RouteTheme;
  pitch: string;
  /** Paragens depois da partida (a última é o destino). */
  stops: Place[];
  /** Ficheiro do Wikimedia Commons para a foto do cartão (opcional). */
  photoFile?: string;
};

export const freixoRoutes: FreixoRoute[] = [
  {
    id: 'freixo-n222',
    theme: 'marginais',
    title: 'N222 até ao Pinhão',
    roads: 'N222 · margem sul do Douro',
    pitch: 'A estrada mais famosa do Douro vinhateiro: curvas sem fim sobre o rio até ao Pinhão.',
    stops: [
      stop('castelo-de-paiva', 'Castelo de Paiva', 'Aveiro', [-8.27, 41.041]),
      stop('cinfaes', 'Cinfães', 'Viseu', [-8.09, 41.072]),
      stop('resende', 'Resende', 'Viseu', [-7.965, 41.105]),
      stop('regua', 'Peso da Régua', 'Vila Real', [-7.787, 41.163]),
      stop('pinhao-freixo', 'Pinhão', 'Vila Real', [-7.546, 41.19]),
    ],
    photoFile: 'Estrada Nacional 222.jpg',
  },
  {
    id: 'freixo-freita',
    theme: 'miradouros',
    title: 'Serra da Freita e Frecha da Mizarela',
    roads: 'N326 · N224 · serra',
    pitch: 'Subida pela serra a partir de Arouca, planalto aberto e a maior cascata de Portugal continental.',
    stops: [
      stop('arouca-freixo', 'Arouca', 'Aveiro', [-8.247, 40.929]),
      stop('mizarela', 'Frecha da Mizarela', 'Arouca', [-8.214, 40.869]),
      stop('vale-de-cambra', 'Vale de Cambra', 'Aveiro', [-8.396, 40.85]),
    ],
    photoFile: 'Serra da Freita, Arouca 1.jpg',
  },
  {
    id: 'freixo-geres',
    theme: 'montanha',
    title: 'Gerês pela Caniçada',
    roads: 'N103 · N304 · N308',
    pitch: 'Barragens, curvas à beira da água e a mata do Gerês até à Portela do Homem.',
    stops: [
      stop('braga-freixo', 'Braga', 'Braga', [-8.426, 41.545]),
      stop('canicada', 'Barragem da Caniçada', 'Vieira do Minho', [-8.214, 41.655]),
      stop('geres-vila', 'Gerês', 'Terras de Bouro', [-8.159, 41.729]),
      stop('portela-homem', 'Portela do Homem', 'Terras de Bouro', [-8.13, 41.806]),
    ],
    photoFile: 'Barragem da Caniçada (Gerês, Portugal).JPG',
  },
  {
    id: 'freixo-marao',
    theme: 'curvas',
    title: 'Serra do Marão pela N15',
    roads: 'N15 · serra do Marão',
    pitch: 'A velha estrada do Marão, sem camiões desde o túnel: curvas de montanha até Vila Real.',
    stops: [
      stop('amarante-freixo', 'Amarante', 'Porto', [-8.077, 41.271]),
      stop('alto-marao', 'Alto do Marão', 'Amarante', [-7.94, 41.262]),
      stop('vila-real-freixo', 'Vila Real', 'Vila Real', [-7.744, 41.301]),
    ],
  },
  {
    id: 'freixo-costa',
    theme: 'marginais',
    title: 'Costa verde até Viana',
    roads: 'N13 · costa atlântica',
    pitch: 'Volta tranquila junto ao mar, com subida final a Santa Luzia e a vista sobre o Lima.',
    stops: [
      stop('vila-do-conde', 'Vila do Conde', 'Porto', [-8.745, 41.353]),
      stop('esposende', 'Esposende', 'Braga', [-8.781, 41.533]),
      stop('viana-freixo', 'Viana do Castelo', 'Viana do Castelo', [-8.83, 41.693]),
      stop('santa-luzia', 'Santa Luzia', 'Viana do Castelo', [-8.835, 41.702]),
    ],
  },
];
