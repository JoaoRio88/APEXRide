import type { Poi } from '../../domain/types';

/**
 * POIs de demonstração. Miradouros e pontos turísticos são reais;
 * cafés, postos e oficinas são fictícios (marcados "demo") até haver dados OSM/comunidade.
 */
export const pois: Poi[] = [
  { id: 'mir-galafura', name: 'Miradouro de São Leonardo de Galafura', category: 'miradouro', coord: [-7.7187, 41.1946], country: 'PT', description: 'Vista sobre o Douro vinhateiro.' },
  { id: 'mir-loivos', name: 'Miradouro de Casal de Loivos', category: 'miradouro', coord: [-7.5285, 41.2087], country: 'PT', description: 'Os socalcos do Pinhão vistos de cima.' },
  { id: 'mir-pedra-bela', name: 'Miradouro da Pedra Bela', category: 'miradouro', coord: [-8.1196, 41.7287], country: 'PT', description: 'Albufeira da Caniçada e serra do Gerês.' },
  { id: 'mir-sao-simao', name: 'Casal de São Simão e Fragas de São Simão', category: 'miradouro', coord: [-8.3317, 39.9083], country: 'PT', description: 'Aldeia do xisto com vista sobre as fragas e a ribeira de Alge.' },
  { id: 'mir-senhora-graca', name: 'Senhora da Graça (Monte Farinha)', category: 'miradouro', coord: [-7.9137, 41.416], country: 'PT', description: 'Subida mítica sobre Mondim de Basto, com o vale do Tâmega aos pés.' },
  { id: 'mir-fisgas-ermelo', name: 'Miradouro das Fisgas de Ermelo', category: 'miradouro', coord: [-7.8556, 41.3728], country: 'PT', description: 'Cascatas do Olo na serra do Alvão.' },
  { id: 'mir-santa-luzia', name: 'Miradouro de Santa Luzia', category: 'miradouro', coord: [-8.8343, 41.702], country: 'PT', description: 'Viana do Castelo, a foz do Lima e o mar.' },
  { id: 'mir-cabo-roca', name: 'Cabo da Roca', category: 'miradouro', coord: [-9.4989, 38.7804], country: 'PT', description: 'O ponto mais ocidental da Europa continental.' },
  { id: 'mir-covao-ametade', name: "Covão d'Ametade", category: 'miradouro', coord: [-7.5869, 40.3297], country: 'PT', description: 'Início do vale glaciar do Zêzere, na N338.' },
  { id: 'mir-trevim', name: 'Alto do Trevim', category: 'miradouro', coord: [-8.1922, 40.0586], country: 'PT', description: 'O ponto mais alto da serra da Lousã.' },
  { id: 'mir-caramulinho', name: 'Caramulinho', category: 'miradouro', coord: [-8.1789, 40.5747], country: 'PT', description: 'Topo da serra do Caramulo, vista até ao mar em dias limpos.' },
  { id: 'mir-torre', name: 'Torre — ponto mais alto de Portugal continental', category: 'turistico', coord: [-7.6127, 40.3217], country: 'PT' },
  { id: 'tur-monsanto', name: 'Aldeia histórica de Monsanto', category: 'turistico', coord: [-7.1149, 40.0389], country: 'PT' },
  { id: 'tur-n2-km0', name: 'Marco do Km 0 da N2', category: 'turistico', coord: [-7.4703, 41.7412], country: 'PT', description: 'Início oficial da Estrada Nacional 2.' },
  { id: 'tur-n2-km738', name: 'Marco do Km 738 da N2', category: 'turistico', coord: [-7.9332, 37.0215], country: 'PT' },
  { id: 'mir-fito', name: 'Mirador del Fito', category: 'miradouro', coord: [-5.2158, 43.4553], country: 'ES', description: 'Picos da Europa e o Cantábrico no mesmo olhar.' },
  { id: 'tur-fuente-de', name: 'Teleférico de Fuente Dé', category: 'turistico', coord: [-4.8126, 43.1458], country: 'ES' },
  { id: 'tur-covadonga', name: 'Lagos de Covadonga', category: 'turistico', coord: [-4.9853, 43.2706], country: 'ES' },
  { id: 'mir-pourtalet', name: 'Col du Pourtalet', category: 'miradouro', coord: [-0.4167, 42.8058], country: 'FR' },
  { id: 'cafe-demo-regua', name: 'Café Motard do Douro (demo)', category: 'cafe_motard', coord: [-7.786, 41.165], country: 'PT' },
  { id: 'cafe-demo-viseu', name: 'Paragem N2 Viseu (demo)', category: 'cafe_motard', coord: [-7.91, 40.66], country: 'PT' },
  { id: 'cafe-demo-geres', name: 'Tasca da Serra (demo)', category: 'cafe_motard', coord: [-8.16, 41.73], country: 'PT' },
  { id: 'cafe-demo-potes', name: 'Bar Moteros Liébana (demo)', category: 'cafe_motard', coord: [-4.625, 43.155], country: 'ES' },
  { id: 'fuel-demo-chaves', name: 'Posto de combustível — Chaves (demo)', category: 'combustivel', coord: [-7.48, 41.735], country: 'PT' },
  { id: 'fuel-demo-gois', name: 'Posto de combustível — Góis (demo)', category: 'combustivel', coord: [-8.105, 40.16], country: 'PT' },
  { id: 'fuel-demo-almodovar', name: 'Posto de combustível — Almodôvar (demo)', category: 'combustivel', coord: [-8.06, 37.515], country: 'PT' },
  { id: 'fuel-demo-sanabria', name: 'Gasolinera Sanabria (demo)', category: 'combustivel', coord: [-6.63, 42.055], country: 'ES' },
  { id: 'fuel-demo-riano', name: 'Gasolinera Riaño (demo)', category: 'combustivel', coord: [-5.005, 42.972], country: 'ES' },
  { id: 'shop-demo-viseu', name: 'Oficina Moto Viseu (demo)', category: 'oficina', coord: [-7.92, 40.65], country: 'PT', brands: ['BMW', 'Honda', 'Yamaha'] },
  { id: 'shop-demo-leon', name: 'Taller Moto León (demo)', category: 'oficina', coord: [-5.57, 42.6], country: 'ES', brands: ['BMW', 'KTM', 'Triumph'] },
];

export const poiCategoryLabel: Record<Poi['category'], string> = {
  miradouro: 'Miradouro',
  cafe_motard: 'Café motard',
  combustivel: 'Combustível',
  turistico: 'Turístico',
  oficina: 'Oficina',
};
