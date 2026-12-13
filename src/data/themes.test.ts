import assert from 'node:assert/strict';
import { test } from 'node:test';
import { regionOf, ROUTE_THEMES } from './themes';

test('agrupa os distritos de Portugal em zonas', () => {
  assert.equal(regionOf([-8.5783, 41.1456], 'PT'), 'Norte');
  assert.equal(regionOf([-7.93, 37.02], 'PT'), 'Algarve');
  assert.equal(regionOf([-8.42, 40.2], 'PT'), 'Centro');
});

test('em Espanha usa a região e longe de tudo usa o país', () => {
  assert.equal(regionOf([-5.6, 42.6], 'ES'), 'Castilla y León');
  assert.equal(regionOf([2.5, 39.5], 'ES'), 'Espanha');
});

test('temas únicos', () => {
  assert.equal(new Set(ROUTE_THEMES.map((t) => t.id)).size, ROUTE_THEMES.length);
});
