import assert from 'node:assert/strict';
import { test } from 'node:test';
import { riderLevel } from './riderLevel';

test('começa em Novato, nível 1', () => {
  assert.deepEqual(riderLevel(0), { level: 1, title: 'Novato', nextTitleAtKm: 500 });
});

test('sobe de nível a cada 500 km e muda de título nos patamares', () => {
  assert.equal(riderLevel(499).level, 1);
  assert.equal(riderLevel(500).title, 'Motard');
  assert.equal(riderLevel(5200).title, 'Road Captain');
  assert.equal(riderLevel(5200).level, 11);
  assert.equal(riderLevel(20000).nextTitleAtKm, null);
});
