import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildPhotonUrl, parsePhoton } from './photon';

const sample = {
  features: [
    {
      geometry: { type: 'Point', coordinates: [-8.6062, 41.1468] },
      properties: { osm_id: 1, osm_type: 'W', osm_key: 'highway', osm_value: 'pedestrian', type: 'street', name: 'Rua de Santa Catarina', postcode: '4000-447', city: 'Porto', state: 'Porto', countrycode: 'PT' },
    },
    {
      geometry: { type: 'Point', coordinates: [-8.6065, 41.1473] },
      properties: { osm_id: 2, osm_type: 'N', osm_key: 'amenity', osm_value: 'cafe', type: 'house', name: 'Café Majestic', street: 'Rua de Santa Catarina', housenumber: '112', postcode: '4000-442', city: 'Porto', state: 'Porto', countrycode: 'PT' },
    },
    {
      geometry: { type: 'Point', coordinates: [-8.5783, 41.1456] },
      properties: { osm_id: 3, osm_type: 'N', type: 'house', street: 'Rua do Freixo', housenumber: '1', city: 'Porto', countrycode: 'PT' },
    },
    {
      geometry: { type: 'Point', coordinates: [12.49, 41.89] },
      properties: { osm_id: 4, osm_type: 'R', type: 'city', name: 'Roma', countrycode: 'IT' },
    },
    {
      geometry: { type: 'Point', coordinates: [-3.70, 40.41] },
      properties: { osm_id: 5, osm_type: 'R', osm_key: 'place', osm_value: 'city', type: 'city', name: 'Madrid', state: 'Comunidad de Madrid', countrycode: 'ES' },
    },
  ],
};

test('converte ruas, locais, moradas e cidades', () => {
  const r = parsePhoton(sample);
  assert.deepEqual(
    r.map((p) => [p.name, p.kind, p.country]),
    [
      ['Rua de Santa Catarina', 'rua', 'PT'],
      ['Café Majestic', 'local', 'PT'],
      ['Rua do Freixo 1', 'morada', 'PT'],
      ['Madrid', 'localidade', 'ES'],
    ],
  );
  assert.equal(r[1].region, 'Rua de Santa Catarina 112, 4000-442 Porto');
  assert.deepEqual(r[0].coord, [-8.6062, 41.1468]);
});

test('ignora países fora do mapa da app e respostas vazias', () => {
  assert.equal(parsePhoton(sample).some((p) => p.name === 'Roma'), false);
  assert.deepEqual(parsePhoton(null), []);
  assert.deepEqual(parsePhoton({ features: [{ properties: { name: 'x', countrycode: 'PT' } }] }), []);
});

test('o pedido limita a zona e dá prioridade ao que está perto', () => {
  const u = new URL(buildPhotonUrl(' rua do freixo ', [-8.61, 41.15]));
  assert.equal(u.searchParams.get('q'), 'rua do freixo');
  assert.equal(u.searchParams.get('bbox'), '-10.0,35.9,8.3,51.2');
  assert.equal(u.searchParams.get('lat'), '41.1500');
});
