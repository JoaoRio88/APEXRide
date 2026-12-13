import assert from 'node:assert/strict';
import { test } from 'node:test';
import { riderLevel } from './riderLevel';

test('começa em Novato, nível 1', () => {
  const l = riderLevel(0);
  assert.equal(l.level, 1);
  assert.equal(l.title, 'Novato');
  assert.equal(l.nextTitle, 'Aprendiz');
  assert.equal(l.nextTitleAtPoints, 250);
  assert.equal(l.progress, 0);
});

test('os km e os selos somam pontos', () => {
  assert.equal(riderLevel(100, 1).points, 250);
  assert.equal(riderLevel(100, 1).title, 'Aprendiz');
  assert.equal(riderLevel(499).level, 1);
  assert.equal(riderLevel(500).level, 2);
});

test('muda de título nos patamares e acaba em Lenda', () => {
  assert.equal(riderLevel(2000).title, 'Estradista');
  assert.equal(riderLevel(6000, 10).title, 'Road Captain');
  const top = riderLevel(30000, 20);
  assert.equal(top.title, 'Lenda da Estrada');
  assert.equal(top.nextTitle, null);
  assert.equal(top.progress, 1);
});

test('ignora valores negativos', () => {
  assert.equal(riderLevel(-50, -2).points, 0);
});
