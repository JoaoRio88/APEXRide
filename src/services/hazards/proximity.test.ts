import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Hazard } from '../../data/hazards';
import { ageLabel, hazardsToAlert } from './proximity';

const now = Date.parse('2026-12-14T10:00:00Z');
const H = (id: string, coord: [number, number], expires = '2026-12-14T12:00:00Z'): Hazard => ({
  id, kind: 'gravilha', coord, note: null, createdAt: '2026-12-14T09:00:00Z', expiresAt: expires, confirmations: 0, mine: false,
});

test('avisa os perigos perto, por ordem de distância', () => {
  const list = [H('longe', [-8.6, 41.2]), H('perto', [-8.6012, 41.1502]), H('pertissimo', [-8.6002, 41.1501])];
  const r = hazardsToAlert([-8.6, 41.15], list, new Set(), now);
  assert.deepEqual(r.map((x) => x.hazard.id), ['pertissimo', 'perto']);
  assert.ok(r[1].distanceM < 200);
});

test('não repete nem avisa caducados', () => {
  const list = [H('a', [-8.6001, 41.15]), H('velho', [-8.6001, 41.1501], '2026-12-14T09:30:00Z')];
  assert.deepEqual(hazardsToAlert([-8.6, 41.15], list, new Set(['a']), now), []);
});

test('idade legível', () => {
  assert.equal(ageLabel('2026-12-14T09:35:00Z', now), 'há 25 min');
  assert.equal(ageLabel('2026-12-14T07:00:00Z', now), 'há 3 h');
});
