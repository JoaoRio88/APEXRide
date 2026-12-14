/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { LngLat, Maneuver } from '../../domain/types';
import { placeById } from '../../data/mock/places';
import { buildMockRoute } from '../routing/mockRouter';
import { maneuverKind, parseManeuvers } from '../routing/valhalla';
import { formatNavDistance, navigationInfo, snapToLine } from '../trip/navigation';
import { createTrip, onPosition, replaceCurrentStage, tripProgress } from '../trip/tripEngine';
import { ARRIVAL_DWELL_MS } from '../safety/stageArrival';

const prefs = { avoidMotorways: true, avoidTolls: true, preferCurvy: true };

// Um "L": 1 km para norte, depois 1 km para este (perto de Chaves).
const lat0 = 41.74;
const dLat = 1 / 110.574;
const dLon = 1 / (111.32 * Math.cos((lat0 * Math.PI) / 180));
const L: LngLat[] = [
  [-7.47, lat0],
  [-7.47, lat0 + dLat / 2],
  [-7.47, lat0 + dLat],
  [-7.47 + dLon / 2, lat0 + dLat],
  [-7.47 + dLon, lat0 + dLat],
];
const maneuvers: Maneuver[] = [
  { kind: 'partida', instruction: 'Siga para norte na N2.', beginIndex: 0, lengthKm: 1, street: 'N2' },
  { kind: 'direita', instruction: 'Vire à direita para a N103.', beginIndex: 2, lengthKm: 1, street: 'N103' },
  { kind: 'chegada', instruction: 'Chegou ao destino.', beginIndex: 4, lengthKm: 0 },
];
const stage = { geometry: L, maneuvers, to: { name: 'Destino' } };

test('navegação: próxima manobra e distância até ela', () => {
  const nav = navigationInfo(stage, [-7.47, lat0 + dLat * 0.25]);
  assert.equal(nav.next?.kind, 'direita');
  assert.ok(Math.abs(nav.distanceToNextKm - 0.75) < 0.02, String(nav.distanceToNextKm));
  assert.equal(nav.then?.kind, 'chegada');
  assert.ok(Math.abs(nav.remainingKm - 1.75) < 0.03);
  assert.equal(nav.offRoute, false);
  assert.equal(nav.currentStreet, 'N2');
  assert.ok(nav.bearing < 1 || nav.bearing > 359, 'segue para norte');
});

test('navegação: depois da curva aponta para a chegada', () => {
  const nav = navigationInfo(stage, [-7.47 + dLon * 0.4, lat0 + dLat], 2);
  assert.equal(nav.next?.kind, 'chegada');
  assert.ok(Math.abs(nav.distanceToNextKm - 0.6) < 0.02);
  assert.equal(nav.then, null);
  assert.equal(nav.currentStreet, 'N103');
  assert.ok(Math.abs(nav.bearing - 90) < 2, 'segue para este');
});

test('navegação: deteta saída da rota', () => {
  const nav = navigationInfo(stage, [-7.47 - dLon * 0.3, lat0 + dLat * 0.5]);
  assert.equal(nav.offRoute, true);
});

test('navegação: numa volta circular, à partida não salta para o fim', () => {
  const loop: LngLat[] = [...L, [-7.47 + dLon, lat0], [-7.47 + 0.0001, lat0]];
  const s = snapToLine([-7.47, lat0], loop, 0);
  assert.equal(s.segIndex, 0);
  // Perto do fim, com o ponto anterior a meio, encaixa no último segmento.
  const end = snapToLine([-7.47 + 0.0002, lat0], loop, 5);
  assert.equal(end.segIndex, loop.length - 2);
});

test('navegação: distâncias faladas', () => {
  assert.equal(formatNavDistance(0.01), 'Agora');
  assert.equal(formatNavDistance(0.143), '140 m');
  assert.equal(formatNavDistance(0.36), '350 m');
  assert.equal(formatNavDistance(2.44), '2,4 km');
  assert.equal(formatNavDistance(24.4), '24 km');
});

test('Valhalla: manobras convertidas para o ecrã de navegação', () => {
  assert.equal(maneuverKind(10), 'direita');
  assert.equal(maneuverKind(26), 'rotunda');
  assert.equal(maneuverKind(4), 'chegada');
  const m = parseManeuvers([
    { type: 1, instruction: 'Siga para norte.', length: 1.2, begin_shape_index: 0, street_names: ['N2'] },
    { type: 26, instruction: 'Entre na rotunda e saia na 2.ª saída.', length: 0.3, begin_shape_index: 12, roundabout_exit_count: 2 },
  ]);
  assert.equal(m?.[1].kind, 'rotunda');
  assert.equal(m?.[1].exit, 2);
  assert.equal(m?.[0].street, 'N2');
});

test('estimativa local também tem partida e chegada', () => {
  const r = buildMockRoute([placeById('chaves'), placeById('braganca')], prefs);
  assert.deepEqual(r.stages[0].maneuvers?.map((m) => m.kind), ['partida', 'chegada']);
});

test('viagem: a posição avança a navegação e a distância vem pelo traçado', () => {
  const r = buildMockRoute([placeById('chaves'), placeById('braganca')], prefs);
  let trip = createTrip(r, false, 0);
  const g = r.stages[0].geometry;
  trip = onPosition(trip, g[Math.floor(g.length / 2)], 1000).trip;
  assert.ok((trip.navSeg ?? 0) >= Math.floor(g.length / 2) - 1);
  const p = tripProgress(trip);
  assert.ok(p.nav);
  assert.ok(p.remainingKm < r.stages[0].distanceKm * 0.7);
  assert.equal(p.nav?.next?.kind, 'chegada');
});

test('viagem: volta circular não termina logo à partida', () => {
  const chaves = placeById('chaves');
  const route = buildMockRoute([chaves, placeById('braganca'), chaves], prefs);
  // Uma só etapa que começa e acaba em Chaves.
  const loopStage = { ...route.stages[0], to: chaves, geometry: [...route.stages[0].geometry, ...route.stages[1].geometry.slice(1)] };
  let trip = createTrip({ ...route, stages: [loopStage] }, false, 0);
  trip = onPosition(trip, chaves.coord, 0).trip;
  trip = onPosition(trip, chaves.coord, ARRIVAL_DWELL_MS + 1).trip;
  assert.equal(trip.status, 'ativa');
});

test('viagem: recálculo troca o traçado da etapa atual', () => {
  const r = buildMockRoute([placeById('chaves'), placeById('braganca')], prefs);
  const trip = createTrip(r, false, 0);
  const here = { ...placeById('chaves'), id: 'aqui', name: 'A minha localização' };
  const next = replaceCurrentStage(trip, { geometry: L, maneuvers, distanceKm: 2, durationMin: 3 }, here, 5000);
  assert.equal(next.stages[0].geometry.length, L.length);
  assert.equal(next.stages[0].maneuvers?.[1].kind, 'direita');
  assert.equal(next.navSeg, 0);
  assert.equal(next.reroutedAt, 5000);
});

test('voz: aviso ao longe, perto e no momento, sem repetir', async () => {
  const { voiceCue, speakDistance } = await import('../trip/voice');
  const m: Maneuver = { kind: 'direita', instruction: 'Vire à direita para a N103.', verbal: 'Vire à direita para a N103.', verbalAlert: 'Vire à direita.', beginIndex: 7, lengthKm: 1 };
  const nav = (d: number) => ({ ...navigationInfo(stage, L[0]), next: m, distanceToNextKm: d, offRoute: false });
  const spoken = new Set<string>();
  assert.equal(voiceCue(nav(5), '0.0', 'Bragança', spoken), null);
  const longe = voiceCue(nav(2), '0.0', 'Bragança', spoken);
  assert.equal(longe?.text, 'Daqui a 2 quilómetros, vire à direita.');
  spoken.add(longe!.key);
  assert.equal(voiceCue(nav(1.9), '0.0', 'Bragança', spoken), null);
  const perto = voiceCue(nav(0.4), '0.0', 'Bragança', spoken);
  assert.equal(perto?.text, 'Daqui a 400 metros, vire à direita.');
  spoken.add(perto!.key);
  const agora = voiceCue(nav(0.05), '0.0', 'Bragança', spoken);
  assert.equal(agora?.text, 'Vire à direita para a N103.');
  spoken.add(agora!.key);
  assert.equal(voiceCue(nav(0.03), '0.0', 'Bragança', spoken), null);
  // Rota recalculada: novo traçado, volta a falar.
  assert.ok(voiceCue(nav(0.05), '0.1', 'Bragança', spoken));
  assert.equal(speakDistance(0.36), '400 metros');
  assert.equal(speakDistance(1.2), '1 quilómetro');
});

test('voz: chegada', async () => {
  const { voiceCue } = await import('../trip/voice');
  const m: Maneuver = { kind: 'chegada', instruction: 'Chegou.', beginIndex: 4, lengthKm: 0 };
  const nav = (d: number) => ({ ...navigationInfo(stage, L[0]), next: m, distanceToNextKm: d, offRoute: false });
  assert.equal(voiceCue(nav(0.3), 's', 'Bragança', new Set())?.text, 'Daqui a 300 metros, chega a Bragança.');
  assert.equal(voiceCue(nav(0.02), 's', 'Bragança', new Set())?.text, 'Chegou a Bragança.');
});

test('Photon: ponto no mapa sem morada fica com coordenadas', async () => {
  const { pointPlace, buildPhotonReverseUrl } = await import('../geocoding/photon');
  const p = pointPlace([-7.47123, 41.74001], 'PT');
  assert.equal(p.name, 'Ponto no mapa');
  assert.equal(p.coord[0], -7.47123);
  assert.ok(buildPhotonReverseUrl([-7.47, 41.74]).includes('/reverse?lon=-7.47000&lat=41.74000'));
});
