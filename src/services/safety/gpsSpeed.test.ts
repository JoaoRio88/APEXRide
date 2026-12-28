import assert from 'node:assert/strict';
import { test } from 'node:test';
import { speedKmh, type SpeedFix } from './gpsSpeed';

const fix = (at: number, lat: number, extra: Partial<SpeedFix> = {}): SpeedFix => ({ at, coord: [-8, lat], accuracyM: 5, speedMs: 0, ...extra });

test('usa a velocidade do GPS quando existe', () => {
  assert.equal(speedKmh(fix(0, 41, { speedMs: 10 }), null), 36);
});

test('um 0 sem leitura anterior é desconhecido, não é "parado"', () => {
  assert.equal(speedKmh(fix(0, 41), null), null);
});

test('um 0 com deslocação real dá a velocidade pela distância', () => {
  // 0,001 graus de latitude são cerca de 111 m em 5 s.
  const kmh = speedKmh(fix(5000, 41.001), fix(0, 41));
  assert.ok(kmh !== null && kmh > 70 && kmh < 80, String(kmh));
});

test('parado, com o erro normal do GPS, dá 0', () => {
  assert.equal(speedKmh(fix(5000, 41.00003), fix(0, 41)), 0);
});

test('leitura imprecisa não conta', () => {
  assert.equal(speedKmh(fix(5000, 41, { accuracyM: 200, speedMs: 20 }), fix(0, 41)), null);
});
