/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeById } from '../../data/mock/places';
import { buildMockRoute } from '../routing/mockRouter';
import { OFFLINE_RULES, lngLatToTile, planRoutePacks, tileCount } from '../offline/tilePlan';

const prefs = { avoidMotorways: true, avoidTolls: true, preferCurvy: true };

test('lngLatToTile: Porto no zoom 14', () => {
  // Porto (-8.611, 41.149) → tile 14/7800/6133 (Web Mercator)
  assert.deepEqual(lngLatToTile(-8.611, 41.149, 14), { x: 7800, y: 6133 });
  assert.deepEqual(lngLatToTile(0, 0, 1), { x: 1, y: 1 });
});

test('tileCount soma todos os zooms', () => {
  const b: [number, number, number, number] = [-8.62, 41.14, -8.60, 41.16];
  const z14 = tileCount(b, 14, 14);
  assert.ok(z14 >= 1 && z14 <= 4);
  assert.equal(tileCount(b, 13, 14), tileCount(b, 13, 13) + z14);
});

test('rota longa (Chaves → Faro) parte-se em descargas dentro das regras do OpenFreeMap', () => {
  const r = buildMockRoute([placeById('chaves'), placeById('faro')], prefs);
  const packs = planRoutePacks(r.geometry);
  assert.ok(packs.length > 1, 'deve haver várias partes');
  for (const p of packs) {
    assert.ok(p.tileCount <= 1500, `parte ${p.part}: ${p.tileCount} tiles`);
    assert.ok(p.tileCount <= OFFLINE_RULES.maxTilesPerPack);
    assert.ok(p.estimatedMb < OFFLINE_RULES.maxMbPerPack);
  }
  // Sem buracos: cada parte começa onde a anterior acabou.
  for (let i = 1; i < packs.length; i++) assert.equal(packs[i].fromIdx, packs[i - 1].toIdx);
  assert.equal(packs.map((p) => p.part).join(','), packs.map((_, i) => i + 1).join(','));
});

test('rota curta (Régua → Pinhão) cabe numa só descarga', () => {
  const r = buildMockRoute([placeById('regua'), placeById('pinhao')], prefs);
  const packs = planRoutePacks(r.geometry);
  assert.equal(packs.length, 1);
});
