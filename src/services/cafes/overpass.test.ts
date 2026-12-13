import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cafeQuery, parseCafes } from './overpass';

test('pergunta por cafés com nome à volta do ponto', () => {
  assert.equal(cafeQuery([-8.27, 41.041], 2000), '[out:json][timeout:8];node(around:2000,41.04100,-8.27000)[amenity=cafe][name];out 20;');
});

test('devolve o café mais perto primeiro e ignora os sem nome', () => {
  const r = parseCafes(
    {
      elements: [
        { id: 1, lat: 41.06, lon: -8.27, tags: { name: 'Café Longe' } },
        { id: 2, lat: 41.0412, lon: -8.2702, tags: { name: 'Café da Ponte' } },
        { id: 3, lat: 41.041, lon: -8.27, tags: {} },
      ],
    },
    [-8.27, 41.041],
  );
  assert.deepEqual(r.map((c) => c.name), ['Café da Ponte', 'Café Longe']);
  assert.equal(r[0].id, 'osm:n2');
});
