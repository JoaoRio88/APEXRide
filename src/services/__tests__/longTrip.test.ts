/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeById } from '../../data/mock/places';
import { regulations } from '../../data/mock/regulations';
import { buildMockRoute } from '../routing/mockRouter';
import {
  bikeChecklist,
  countryLawsFor,
  dayStart,
  isLongTrip,
  splitIntoDays,
  summarizeDays,
  tripWeatherPoints,
} from '../trip/longTrip';
import type { HourForecast } from '../weather/gearAdvice';

const curvy = { avoidMotorways: true, avoidTolls: true, preferCurvy: true };
const picos = () => buildMockRoute([placeById('porto'), placeById('braganca'), placeById('leon'), placeById('potes')], curvy);
const h = (temp: number, wind: number, rain: number, symbol: string): HourForecast => ({ t: 'x', temp, wind, rain, symbol });

test('ida aos Picos é viagem grande; Porto → Braga não', () => {
  assert.ok(isLongTrip(picos()));
  assert.ok(!isLongTrip(buildMockRoute([placeById('porto'), placeById('braga')], curvy)));
});

test('divide em dias nas paragens, até ~6 h de condução por dia', () => {
  const r = picos();
  const days = splitIntoDays(r.stages);
  assert.ok(days.length >= 2);
  assert.equal(days.flatMap((d) => d.stages).length, r.stages.length);
  for (const d of days) assert.ok(d.stages.length === 1 || d.durationMin <= 360);
  // Uma etapa só, por longa que seja, é um dia.
  assert.equal(splitIntoDays([r.stages[0]], 10).length, 1);
});

test('pontos de tempo por dia: o 2.º dia começa às 9h do dia seguinte', () => {
  const days = splitIntoDays(picos().stages);
  const dep = new Date(2026, 11, 19, 9, 0, 0).getTime();
  const pts = tripWeatherPoints(days, dep);
  assert.equal(pts[0].eta, dep);
  const day2 = pts.filter((p) => p.day === 1);
  assert.ok(day2.length);
  assert.equal(day2[0].eta, dayStart(dep, 1));
  assert.equal(new Date(day2[0].eta).getHours(), 9);
  assert.equal(pts[pts.length - 1].name, 'Potes');
});

test('resumo por dia: temperaturas, chuva e conselhos; dia sem previsão fica desconhecido', () => {
  const s = summarizeDays(
    [
      { day: 0, name: 'Porto', coord: [0, 0], eta: 0, hour: h(9, 3, 0, 'cloudy') },
      { day: 0, name: 'Bragança', coord: [0, 0], eta: 0, hour: h(5, 4, 1.2, 'rain') },
      { day: 1, name: 'Potes', coord: [0, 0], eta: 0, hour: null },
    ],
    2,
  );
  assert.equal(s[0].minT, 5);
  assert.equal(s[0].maxT, 9);
  assert.ok(s[0].rain);
  assert.ok(s[0].advice.some((a) => a.id === 'chuva'));
  assert.ok(s[1].unknown);
});

test('verificação da mota fala dos km e dos documentos para o estrangeiro', () => {
  const r = picos();
  const items = bikeChecklist(r);
  assert.match(items.find((i) => i.id === 'revisao')!.detail, new RegExp(`${Math.round(r.distanceKm)} km`));
  assert.match(items.find((i) => i.id === 'documentos')!.detail, /carta verde/);
  assert.doesNotMatch(bikeChecklist({ distanceKm: 300, countries: ['PT'] }).find((i) => i.id === 'documentos')!.detail, /carta verde/);
});

test('leis só dos países fora de Portugal', () => {
  const laws = countryLawsFor({ countries: ['PT', 'ES', 'FR'] }, regulations);
  assert.deepEqual(laws.map((l) => l.country), ['ES', 'FR']);
  assert.ok(laws[1].mandatory.some((i) => i.id === 'fr-gloves'));
  assert.deepEqual(countryLawsFor({ countries: ['PT'] }, regulations), []);
});
