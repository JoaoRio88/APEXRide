/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeById } from '../../data/mock/places';
import { buildMockRoute } from '../routing/mockRouter';
import { gearAdvice, hourAt, type HourForecast, type PointWeather, weatherPoints } from '../weather/gearAdvice';

const dep = Date.UTC(2026, 11, 13, 9, 0, 0);
const h = (iso: string, temp: number, wind: number, rain: number, symbol: string): HourForecast => ({ t: iso, temp, wind, rain, symbol });

test('pontos de tempo: partida, meio das etapas longas e fim de cada etapa, com hora prevista', () => {
  const r = buildMockRoute([placeById('chaves'), placeById('braganca'), placeById('potes')], { avoidMotorways: true, avoidTolls: true, preferCurvy: true });
  const pts = weatherPoints(r, dep);
  assert.equal(pts[0].name, 'Chaves');
  assert.equal(pts[0].eta, dep);
  assert.equal(pts[pts.length - 1].name, 'Potes');
  const total = r.stages.reduce((a, s) => a + s.durationMin, 0);
  assert.equal(pts[pts.length - 1].eta, dep + total * 60_000);
  // Bragança → Potes tem mais de 120 km: há um ponto a meio.
  assert.ok(pts.some((p) => p.name.startsWith('A meio')));
  for (let i = 1; i < pts.length; i++) assert.ok(pts[i].eta > pts[i - 1].eta);
});

test('hourAt escolhe a hora mais próxima, até 3 h', () => {
  const hours = [h('2026-12-13T09:00:00Z', 5, 2, 0, 'cloudy'), h('2026-12-13T10:00:00Z', 6, 2, 0, 'cloudy')];
  assert.equal(hourAt(hours, Date.UTC(2026, 11, 13, 9, 40))?.t, '2026-12-13T10:00:00Z');
  assert.equal(hourAt(hours, Date.UTC(2026, 11, 13, 20, 0)), null);
});

test('conselhos: chuva, frio, gelo e vento', () => {
  const pts: PointWeather[] = [
    { name: 'Chaves', coord: [0, 0], eta: dep, hour: h('x', 2, 4, 0, 'clearsky_day') },
    { name: 'Bragança', coord: [0, 0], eta: dep, hour: h('x', 6, 12, 0.8, 'lightrain') },
  ];
  const ids = gearAdvice(pts).map((a) => a.id);
  assert.deepEqual(ids, ['gelo', 'chuva', 'frio', 'vento']);
  assert.match(gearAdvice(pts).find((a) => a.id === 'chuva')!.detail, /Bragança/);
  assert.match(gearAdvice(pts).find((a) => a.id === 'vento')!.title, /43 km\/h/);
});

test('conselhos: calor sem chuva; sem previsão não há conselhos', () => {
  const hot: PointWeather[] = [{ name: 'Faro', coord: [0, 0], eta: dep, hour: h('x', 31, 3, 0, 'clearsky_day') }];
  assert.deepEqual(gearAdvice(hot).map((a) => a.id), ['calor']);
  assert.deepEqual(gearAdvice([{ name: 'X', coord: [0, 0], eta: dep, hour: null }]), []);
});
