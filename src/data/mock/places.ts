import type { Place } from '../../domain/types';

/** Localidades de Portugal, Espanha, França e Andorra usadas pelos dados mock. */
const P = (id: string, name: string, region: string, country: Place['country'], lon: number, lat: number): Place => ({
  id,
  name,
  region,
  country,
  coord: [lon, lat],
});

export const places: Place[] = [
  // Portugal
  P('porto', 'Porto', 'Porto', 'PT', -8.6291, 41.1579),
  P('lisboa', 'Lisboa', 'Lisboa', 'PT', -9.1393, 38.7223),
  P('braga', 'Braga', 'Braga', 'PT', -8.4265, 41.5454),
  P('guimaraes', 'Guimarães', 'Braga', 'PT', -8.2918, 41.4425),
  P('viana', 'Viana do Castelo', 'Viana do Castelo', 'PT', -8.8345, 41.6932),
  P('ponte-lima', 'Ponte de Lima', 'Viana do Castelo', 'PT', -8.5836, 41.7672),
  P('arcos-valdevez', 'Arcos de Valdevez', 'Viana do Castelo', 'PT', -8.4189, 41.8466),
  P('geres', 'Gerês', 'Braga', 'PT', -8.1636, 41.7277),
  P('montalegre', 'Montalegre', 'Vila Real', 'PT', -7.7907, 41.8236),
  P('chaves', 'Chaves', 'Vila Real', 'PT', -7.4716, 41.74),
  P('braganca', 'Bragança', 'Bragança', 'PT', -6.7567, 41.8061),
  P('miranda-douro', 'Miranda do Douro', 'Bragança', 'PT', -6.2737, 41.495),
  P('vila-real', 'Vila Real', 'Vila Real', 'PT', -7.7464, 41.3006),
  P('mondim', 'Mondim de Basto', 'Vila Real', 'PT', -7.9536, 41.4116),
  P('amarante', 'Amarante', 'Porto', 'PT', -8.0786, 41.2706),
  P('penafiel', 'Penafiel', 'Porto', 'PT', -8.2833, 41.2083),
  P('regua', 'Peso da Régua', 'Vila Real', 'PT', -7.7894, 41.1631),
  P('pinhao', 'Pinhão', 'Vila Real', 'PT', -7.5458, 41.1906),
  P('lamego', 'Lamego', 'Viseu', 'PT', -7.8076, 41.0972),
  P('arouca', 'Arouca', 'Aveiro', 'PT', -8.2475, 40.9289),
  P('castelo-paiva', 'Castelo de Paiva', 'Aveiro', 'PT', -8.2711, 41.0411),
  P('espinho', 'Espinho', 'Aveiro', 'PT', -8.6411, 41.0072),
  P('vila-conde', 'Vila do Conde', 'Porto', 'PT', -8.7459, 41.3517),
  P('foz-douro', 'Foz do Douro', 'Porto', 'PT', -8.6748, 41.1497),
  P('matosinhos', 'Matosinhos', 'Porto', 'PT', -8.69, 41.18),
  P('gondomar', 'Gondomar', 'Porto', 'PT', -8.5326, 41.1443),
  P('valongo', 'Serra de Santa Justa (Valongo)', 'Porto', 'PT', -8.4986, 41.1907),
  P('maia', 'Maia', 'Porto', 'PT', -8.6216, 41.2357),
  P('santo-tirso', 'Santo Tirso', 'Porto', 'PT', -8.4777, 41.3428),
  P('povoa-varzim', 'Póvoa de Varzim', 'Porto', 'PT', -8.7613, 41.383),
  P('esposende', 'Esposende', 'Braga', 'PT', -8.7811, 41.5328),
  P('barcelos', 'Barcelos', 'Braga', 'PT', -8.6151, 41.5388),
  P('famalicao', 'Vila Nova de Famalicão', 'Braga', 'PT', -8.5197, 41.4078),
  P('felgueiras', 'Felgueiras', 'Porto', 'PT', -8.1972, 41.3642),
  P('marco-canaveses', 'Marco de Canaveses', 'Porto', 'PT', -8.1495, 41.1839),
  P('baiao', 'Baião', 'Porto', 'PT', -8.0347, 41.1628),
  P('cinfaes', 'Cinfães', 'Viseu', 'PT', -8.0897, 41.0717),
  P('feira', 'Santa Maria da Feira', 'Aveiro', 'PT', -8.5437, 40.9269),
  P('vale-cambra', 'Vale de Cambra', 'Aveiro', 'PT', -8.3953, 40.8484),
  P('fafe', 'Fafe', 'Braga', 'PT', -8.175, 41.45),
  P('cabeceiras', 'Cabeceiras de Basto', 'Braga', 'PT', -7.9881, 41.5139),
  P('vieira-minho', 'Vieira do Minho', 'Braga', 'PT', -8.1428, 41.6339),
  P('viseu', 'Viseu', 'Viseu', 'PT', -7.9131, 40.6566),
  P('gois', 'Góis', 'Coimbra', 'PT', -8.1106, 40.1567),
  P('coimbra', 'Coimbra', 'Coimbra', 'PT', -8.4292, 40.2033),
  P('seia', 'Seia', 'Guarda', 'PT', -7.7044, 40.4213),
  P('torre', 'Torre (Serra da Estrela)', 'Guarda', 'PT', -7.6127, 40.3217),
  P('covilha', 'Covilhã', 'Castelo Branco', 'PT', -7.5045, 40.2806),
  P('guarda', 'Guarda', 'Guarda', 'PT', -7.2683, 40.5373),
  P('monsanto', 'Monsanto', 'Castelo Branco', 'PT', -7.1149, 40.0389),
  P('abrantes', 'Abrantes', 'Santarém', 'PT', -8.1977, 39.4636),
  P('montemor', 'Montemor-o-Novo', 'Évora', 'PT', -8.2131, 38.6487),
  P('evora', 'Évora', 'Évora', 'PT', -7.9097, 38.5714),
  P('almodovar', 'Almodôvar', 'Beja', 'PT', -8.0597, 37.5114),
  P('sao-bras', 'São Brás de Alportel', 'Faro', 'PT', -7.8883, 37.1519),
  P('faro', 'Faro', 'Faro', 'PT', -7.9304, 37.0194),
  P('sagres', 'Sagres', 'Faro', 'PT', -8.9396, 37.0086),
  // Espanha
  P('ourense', 'Ourense', 'Galicia', 'ES', -7.8641, 42.3358),
  P('santiago', 'Santiago de Compostela', 'Galicia', 'ES', -8.5448, 42.8782),
  P('puebla-sanabria', 'Puebla de Sanabria', 'Castilla y León', 'ES', -6.6347, 42.0539),
  P('zamora', 'Zamora', 'Castilla y León', 'ES', -5.7449, 41.5034),
  P('salamanca', 'Salamanca', 'Castilla y León', 'ES', -5.6635, 40.9701),
  P('ciudad-rodrigo', 'Ciudad Rodrigo', 'Castilla y León', 'ES', -6.5281, 40.6),
  P('leon', 'León', 'Castilla y León', 'ES', -5.5671, 42.5987),
  P('riano', 'Riaño', 'Castilla y León', 'ES', -5.0063, 42.9706),
  P('potes', 'Potes', 'Cantabria', 'ES', -4.6236, 43.1542),
  P('cangas-onis', 'Cangas de Onís', 'Asturias', 'ES', -5.1295, 43.3507),
  P('oviedo', 'Oviedo', 'Asturias', 'ES', -5.8448, 43.3614),
  P('jaca', 'Jaca', 'Aragón', 'ES', -0.5498, 42.57),
  P('ronda', 'Ronda', 'Andalucía', 'ES', -5.1672, 36.7462),
  P('granada', 'Granada', 'Andalucía', 'ES', -3.5986, 37.1773),
  // França
  P('pau', 'Pau', 'Nouvelle-Aquitaine', 'FR', -0.3707, 43.2951),
  P('sjpp', 'Saint-Jean-Pied-de-Port', 'Nouvelle-Aquitaine', 'FR', -1.2364, 43.1631),
  P('biarritz', 'Biarritz', 'Nouvelle-Aquitaine', 'FR', -1.5586, 43.4832),
  // Andorra
  P('andorra', 'Andorra la Vella', 'Andorra', 'AD', 1.5218, 42.5063),
];

export const placeById = (id: string): Place => {
  const p = places.find((x) => x.id === id);
  if (!p) throw new Error(`Local mock desconhecido: ${id}`);
  return p;
};

/** Localização mock por defeito (quando não há GPS): Porto. */
export const DEFAULT_LOCATION = placeById('porto');
