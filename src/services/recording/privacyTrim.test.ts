import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { LngLat } from '../../domain/types';
import { haversineKm, lineLengthKm } from '../../utils/geo';
import { trimEnds } from './privacyTrim';

// Reta para leste, 1 ponto a cada ~100 m (0,0012° de longitude a 41°N ≈ 100 m).
const line: LngLat[] = Array.from({ length: 51 }, (_, i) => [-8.6 + i * 0.0012, 41.15]);

test('esconde 500 m em cada ponta', () => {
  const t = trimEnds(line);
  const startGap = haversineKm(line[0], t[0]) * 1000;
  const endGap = haversineKm(line[line.length - 1], t[t.length - 1]) * 1000;
  assert.ok(Math.abs(startGap - 500) < 5, `início a ${startGap} m`);
  assert.ok(Math.abs(endGap - 500) < 5, `fim a ${endGap} m`);
  assert.ok(Math.abs(lineLengthKm(t) - (lineLengthKm(line) - 1)) < 0.01);
});

test('volta curta fica só com o terço do meio', () => {
  const short = line.slice(0, 10); // ~900 m
  const t = trimEnds(short);
  const total = lineLengthKm(short) * 1000;
  assert.ok(Math.abs(haversineKm(short[0], t[0]) * 1000 - total / 3) < 5);
  assert.ok(t.length >= 2);
});

test('traçados vazios ou de um ponto não deixam nada', () => {
  assert.deepEqual(trimEnds([]), []);
  assert.deepEqual(trimEnds([[-8.6, 41.1]]), []);
});
