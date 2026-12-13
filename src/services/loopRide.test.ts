import assert from 'node:assert/strict';
import { test } from 'node:test';
import { places } from '../data/mock/places';
import { headingName, planLoops } from './loopRide';
import { haversineKm } from '../utils/geo';

const porto = places.find((p) => p.id === 'porto')!;

test('propõe voltas circulares em direções diferentes', () => {
  const r = planLoops({ origin: porto, hours: 3, road: 'curvas', candidates: places });
  assert.ok(r.length >= 2, `só ${r.length}`);
  for (const o of r) {
    assert.equal(o.stops[0].id, 'porto');
    assert.equal(o.stops[3].id, 'porto');
    assert.ok(o.stops.slice(1, 3).some((s) => s.id === o.cafeAt.id));
    // cabe mais ou menos no tempo pedido (com a paragem)
    assert.ok(o.estMin >= 3 * 60 * 0.65 && o.estMin <= 3 * 60 * 1.35, `${o.estMin} min`);
  }
  assert.equal(new Set(r.map((o) => o.heading)).size, r.length);
});

test('mais horas, voltas maiores', () => {
  const short = planLoops({ origin: porto, hours: 2, road: 'nacionais', candidates: places });
  const long = planLoops({ origin: porto, hours: 5, road: 'nacionais', candidates: places });
  assert.ok(short.length && long.length);
  const far = (o: (typeof short)[0]) => Math.max(...o.stops.map((s) => haversineKm(porto.coord, s.coord)));
  assert.ok(far(long[0]) > far(short[0]));
});

test('sem candidatos à distância certa devolve vazio', () => {
  assert.deepEqual(planLoops({ origin: porto, hours: 1, road: 'curvas', candidates: [porto] }), []);
});

test('rumos', () => {
  assert.equal(headingName(0), 'Norte');
  assert.equal(headingName(135), 'Sudeste');
  assert.equal(headingName(350), 'Norte');
});
