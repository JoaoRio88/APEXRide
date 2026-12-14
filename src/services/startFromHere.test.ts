import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mythicRoutes } from '../data/mock/mythicRoutes';
import type { Place } from '../domain/types';
import { roundTripFromHere, startFromHere } from './startFromHere';

const here = (lng: number, lat: number): Place => ({ id: 'aqui', name: 'A minha localização', region: '', country: 'PT', coord: [lng, lat] });
const n222 = mythicRoutes.find((r) => r.id === 'n222')!;

test('N222: longe do início, junta a ligação desde a posição atual até à Régua', () => {
  const porto = here(-8.61, 41.15);
  const a = startFromHere(porto, n222.stops);
  assert.equal(a.added, true);
  assert.deepEqual(a.stops.map((s) => s.id), ['aqui', 'regua', 'pinhao']);
  assert.deepEqual(a.stops[0].coord, porto.coord);
  assert.ok(a.approachKm > 80 && a.approachKm < 130, `ligação de ${a.approachKm} km`);
  assert.ok(a.approachMin > 60, 'a ligação conta tempo');
});

test('N222: já na Régua, começa exatamente na posição atual sem ligação extra', () => {
  const regua = here(-7.79, 41.1635);
  const a = startFromHere(regua, n222.stops);
  assert.equal(a.added, false);
  assert.equal(a.approachKm, 0);
  assert.deepEqual(a.stops.map((s) => s.id), ['aqui', 'pinhao']);
});

test('Café: a volta começa e acaba na posição atual, não na vila mais próxima', () => {
  const p = here(-8.3, 41.3);
  const dest: Place = { id: 'x', name: 'Destino', region: '', country: 'PT', coord: [-8.1, 41.4] };
  const stops = roundTripFromHere(p, dest);
  assert.deepEqual(stops[0].coord, p.coord);
  assert.deepEqual(stops[2].coord, p.coord);
  assert.equal(stops[1].id, 'x');
});
