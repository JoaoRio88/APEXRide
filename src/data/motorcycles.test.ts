import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bikeBrands, bikeCatalog, bikeModels, searchOptions } from './motorcycles';

test('catálogo sem marcas nem modelos repetidos', () => {
  assert.equal(new Set(bikeBrands).size, bikeBrands.length);
  for (const b of bikeCatalog) assert.equal(new Set(b.models).size, b.models.length, b.name);
  assert.ok(bikeCatalog.length >= 30);
});

test('marcas por ordem alfabética', () => {
  const sorted = [...bikeBrands].sort((a, b) => a.localeCompare(b, 'pt'));
  assert.deepEqual(bikeBrands, sorted);
});

test('modelos por marca e pesquisa sem acentos', () => {
  assert.ok(bikeModels('Honda').includes('CRF1100L Africa Twin'));
  assert.deepEqual(bikeModels('Inexistente'), []);
  assert.ok(searchOptions(bikeModels('Yamaha'), 'tenere').includes('Ténéré 700'));
  assert.deepEqual(searchOptions(['A', 'B'], '  '), ['A', 'B']);
});
