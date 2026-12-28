import assert from 'node:assert/strict';
import { test } from 'node:test';
import { regulationFor, regulations } from '../../data/mock/regulations';
import { formatIsoDate } from '../../utils/format';

const mandatoryGear = (country: 'PT' | 'ES' | 'FR' | 'AD') =>
  regulationFor(country)!
    .items.filter((i) => i.kind === 'equipamento' && i.level === 'obrigatorio')
    .map((i) => i.id);

test('equipamento obrigatório por país', () => {
  assert.deepEqual(mandatoryGear('PT'), ['pt-helmet']);
  // Real Decreto 518/2026, em vigor desde 1 de outubro de 2026.
  assert.deepEqual(mandatoryGear('ES'), ['es-helmet', 'es-gloves', 'es-footwear', 'es-vest']);
  assert.deepEqual(mandatoryGear('FR'), ['fr-helmet', 'fr-helmet-stickers', 'fr-gloves', 'fr-vest']);
  assert.deepEqual(mandatoryGear('AD'), ['ad-helmet', 'ad-gloves']);
});

test('cada regra tem fonte https, data válida ou null, e id único', () => {
  const items = regulations.flatMap((r) => r.items);
  assert.equal(new Set(items.map((i) => i.id)).size, items.length);
  for (const i of items) {
    assert.match(i.sourceUrl, /^https:\/\//, i.id);
    if (i.lastVerified !== null) assert.match(i.lastVerified, /^\d{4}-\d{2}-\d{2}$/, i.id);
  }
});

test('data em formato português', () => {
  assert.equal(formatIsoDate('2026-12-28'), '28/12/2026');
});
