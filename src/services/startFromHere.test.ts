import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mythicRoutes } from '../data/mock/mythicRoutes';
import type { Place } from '../domain/types';
import { roundTripFromHere, routeFromHere, startFromHere, trackFromHere, trackToStops } from './startFromHere';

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

test('Volta da comunidade: segue o traçado e junta a ligação até ao início', () => {
  const geometry: [number, number][] = Array.from({ length: 50 }, (_, i) => [-7.5 + i * 0.01, 41.2]);
  const stops = trackToStops(geometry, 'Volta', 'PT');
  assert.ok(stops.length >= 3 && stops.length <= 8);
  assert.deepEqual(stops[0].coord, geometry[0]);
  assert.deepEqual(stops[stops.length - 1].coord, geometry[49]);
  const a = startFromHere(here(-8.61, 41.15), stops);
  assert.equal(a.added, true);
  assert.equal(a.stops[0].id, 'aqui');
  assert.deepEqual(a.stops[1].coord, geometry[0]);
});

test('N2: a partir do Porto, a 1.ª etapa leva até Chaves', () => {
  const n2 = mythicRoutes.find((r) => r.id === 'n2')!;
  const a = startFromHere(here(-8.61, 41.15), n2.stops);
  assert.equal(a.added, true);
  assert.deepEqual(a.stops.slice(0, 2).map((s) => s.id), ['aqui', 'chaves']);
});

test('Rota Norte (circular): entra no ponto mais perto, faz a volta toda e termina aí', () => {
  const norte = mythicRoutes.find((r) => r.id === 'rota-norte')!;
  assert.equal(norte.circular, true);
  // A norte de Montalegre (uns 10 km).
  const a = routeFromHere(here(-7.75, 41.92), norte.stops, true);
  const ids = a.stops.map((s) => s.id);
  assert.equal(ids[1], 'montalegre');
  assert.equal(ids[ids.length - 1], 'montalegre');
  for (const s of norte.stops) assert.ok(ids.includes(s.id), `passa por ${s.id}`);
  assert.equal(ids.length, norte.stops.length + 2);
});

test('Volta gravada fechada: entra no ponto do traçado mais perto e termina nele', () => {
  const ring: [number, number][] = Array.from({ length: 40 }, (_, i) => [-8 + 0.1 * Math.cos((i / 40) * 2 * Math.PI), 41 + 0.1 * Math.sin((i / 40) * 2 * Math.PI)]);
  ring.push(ring[0]);
  const a = trackFromHere(here(-7.85, 41), ring, 'Anel', 'PT');
  assert.deepEqual(a.stops[1].coord, ring[0]);
  assert.deepEqual(a.stops[a.stops.length - 1].coord, ring[0]);
  const b = trackFromHere(here(-8.15, 41), ring, 'Anel', 'PT');
  assert.deepEqual(b.stops[1].coord, ring[20]);
  assert.deepEqual(b.stops[b.stops.length - 1].coord, ring[20]);
});
