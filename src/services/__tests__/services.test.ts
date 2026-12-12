/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeById, places } from '../../data/mock/places';
import { rideHistory } from '../../data/mock/community';
import { countryAt } from '../borders';
import { suggestCafeRides } from '../cafeIdea';
import { parseGpx, routeToGpx } from '../gpx';
import { buildMockRoute } from '../routing/mockRouter';
import { buildValhallaRequest } from '../routing/valhalla';
import { ARRIVAL_DWELL_MS, arrivalMessage, updateArrival } from '../safety/stageArrival';
import { decodePolyline6 } from '../../utils/geo';

const prefs = { avoidMotorways: true, avoidTolls: true, preferCurvy: true };

test('todas as localidades mock caem no país certo', () => {
  for (const p of places) assert.equal(countryAt(p.coord), p.country, p.name);
});

test('Chaves → Bragança → Picos deteta a passagem PT → ES', () => {
  const r = buildMockRoute([placeById('chaves'), placeById('braganca'), placeById('potes')], prefs);
  assert.deepEqual(r.countries, ['PT', 'ES']);
  assert.equal(r.crossings.length, 1);
  assert.equal(r.crossings[0].stageIndex, 1);
  assert.equal(r.stages.length, 2);
});

test('Porto → Jaca → Pau atravessa PT, ES e FR', () => {
  const r = buildMockRoute([placeById('porto'), placeById('jaca'), placeById('pau')], prefs);
  assert.deepEqual(r.countries, ['PT', 'ES', 'FR']);
});

test('rota só em Portugal não tem fronteiras', () => {
  const r = buildMockRoute([placeById('regua'), placeById('pinhao')], prefs);
  assert.deepEqual(r.countries, ['PT']);
  assert.equal(r.crossings.length, 0);
});

test('Ideia de Café respeita a janela e o filtro de 60 dias', () => {
  const s = suggestCafeRides({
    origin: placeById('porto').coord,
    window: '2h',
    roadType: 'curvas',
    history: rideHistory,
    today: new Date('2026-12-12'),
    seed: 42,
  });
  assert.ok(s.length > 0);
  for (const x of s) {
    assert.ok(x.roundTripMin <= 120 && x.roundTripMin >= 85);
    assert.notEqual(x.destination.id, 'amarante'); // visitado há 6 dias
  }
});

test('Valhalla: pedido com perfil motorcycle e filtros', () => {
  const body = buildValhallaRequest([placeById('porto'), placeById('braga')], prefs);
  assert.equal(body.costing, 'motorcycle');
  assert.equal(body.costing_options.motorcycle.use_highways, 0);
  assert.equal(body.costing_options.motorcycle.use_tolls, 0);
});

test('polyline6 descodifica', () => {
  // "_izlhA~rlgdF_{geC~ywl@_kwzCn`{nI" = [[-120.2,38.5],[-120.95,40.7],[-126.453,43.252]] (exemplo oficial com precisão 6)
  const pts = decodePolyline6('_izlhA~rlgdF_{geC~ywl@_kwzCn`{nI');
  assert.equal(pts.length, 3);
  assert.ok(Math.abs(pts[0][0] - -120.2) < 1e-6 && Math.abs(pts[0][1] - 38.5) < 1e-6);
});

test('GPX exporta e volta a importar', () => {
  const r = buildMockRoute([placeById('regua'), placeById('pinhao')], prefs);
  const { points } = parseGpx(routeToGpx(r, 'N222 & teste'));
  assert.equal(points.length, r.geometry.length);
});

test('aviso de etapa só dispara depois de 3 min parado no destino', () => {
  const dest = placeById('braganca');
  let st = { enteredAt: null as number | null, notified: false };
  let out = updateArrival(st, dest.coord, dest, 0);
  assert.equal(out.fire, false);
  out = updateArrival(out.state, dest.coord, dest, ARRIVAL_DWELL_MS);
  assert.equal(out.fire, true);
  out = updateArrival(out.state, dest.coord, dest, ARRIVAL_DWELL_MS * 2);
  assert.equal(out.fire, false);
  const msg = arrivalMessage(
    { name: 'Rita', phone: '+351900000000', template: '', consentGiven: true },
    dest,
  );
  assert.equal(msg, 'Chegou a Bragança, está tudo bem, daqui a pouco liga.');
});

test('telefone normalizado para E.164', async () => {
  const { toE164 } = await import('../../utils/phone');
  assert.equal(toE164('912 345 678'), '+351912345678');
  assert.equal(toE164('+34 600 11 22 33'), '+34600112233');
  assert.equal(toE164('0033 6 12 34 56 78'), '+33612345678');
  assert.equal(toE164('123'), null);
});

test('magic link: lê tokens do fragmento e erros da query', async () => {
  const { authParamsFromUrl } = await import('../../utils/authUrl');
  const p = authParamsFromUrl('apexride://auth/callback#access_token=abc&refresh_token=def&type=magiclink');
  assert.equal(p.access_token, 'abc');
  assert.equal(p.refresh_token, 'def');
  const e = authParamsFromUrl('apexride://auth/callback?error=access_denied&error_description=Email+link+is+invalid');
  assert.equal(e.error_description, 'Email link is invalid');
});

test('viagem: chegada a cada etapa avança e fecha no fim', async () => {
  const { createTrip, onPosition } = await import('../trip/tripEngine');
  const { ARRIVAL_DWELL_MS } = await import('../safety/stageArrival');
  const route = buildMockRoute([placeById('chaves'), placeById('braganca'), placeById('potes')], prefs);
  let trip = createTrip(route, true, 0);
  const ev: string[] = [];
  const feed = (p: [number, number], t: number) => {
    const out = onPosition(trip, p, t);
    trip = out.trip;
    ev.push(...out.events.map((e) => e.type + (e.type === 'stageArrived' ? `:${e.place.name}` : '')));
  };
  // a meio do caminho não dispara
  feed(route.stages[0].geometry[10], 1000);
  feed(route.stages[0].geometry[11], 1500);
  assert.equal(trip.current, 0);
  // chega a Bragança e fica parado 3 min
  feed(placeById('braganca').coord, 2000);
  feed(placeById('braganca').coord, 2000 + ARRIVAL_DWELL_MS);
  assert.equal(trip.current, 1);
  // passa por Potes sem parar: não dispara
  feed(placeById('potes').coord, 10_000_000);
  feed(placeById('riano').coord, 10_000_000 + 60_000);
  assert.equal(trip.status, 'ativa');
  // volta a Potes e para
  feed(placeById('potes').coord, 20_000_000);
  feed(placeById('potes').coord, 20_000_000 + ARRIVAL_DWELL_MS);
  assert.deepEqual(ev, ['stageArrived:Bragança', 'stageArrived:Potes', 'tripFinished']);
  assert.equal(trip.status, 'concluida');
  assert.ok(trip.travelledKm > 0);
});

test('Valhalla: resposta real é convertida em etapas e avisos', async () => {
  const { parseValhallaResponse } = await import('../routing/valhalla');
  // Forma da resposta do servidor público (Régua → Pinhão, perfil motorcycle), encurtada.
  const json = {
    trip: {
      legs: [{ shape: '_izlhA~rlgdF_{geC~ywl@', summary: { length: 27.393, time: 2260.505, has_toll: false, has_highway: false } }],
      summary: { length: 27.393, time: 2260.505, has_toll: false, has_highway: false },
    },
  };
  const r = parseValhallaResponse(json, [placeById('regua'), placeById('pinhao')], prefs);
  assert.equal(r.engine, 'valhalla');
  assert.equal(r.stages.length, 1);
  assert.equal(Math.round(r.distanceKm), 27);
  assert.equal(Math.round(r.durationMin), 38);
  assert.equal(r.hasTolls, false);
});

test('Valhalla: no máximo 1 pedido por segundo', async () => {
  const { createThrottle } = await import('../routing/valhalla');
  let clock = 0;
  const waits: number[] = [];
  const throttle = createThrottle(1100, () => clock, async (ms) => { waits.push(ms); clock += ms; });
  await throttle();
  await throttle();
  await throttle();
  assert.deepEqual(waits, [1100, 1100]);
});
