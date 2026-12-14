import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classicRoutes } from './classicRoutes';
import { bikePhoto, communityPhotos, commonsCredits, mythicPhoto } from './mock/media';
import { mythicRoutes } from './mock/mythicRoutes';

const FREE = /^(CC0|Domínio público|CC BY(-SA)? \d\.\d( [A-Z]{2})?)$/;

test('todas as rotas míticas e voltas clássicas têm foto', () => {
  for (const r of mythicRoutes) assert.ok(mythicPhoto(r.name), r.name);
  for (const r of classicRoutes) assert.ok(r.photoFile, r.title);
});

test('cada foto do Commons tem autor e licença livre no crédito', () => {
  const photos = [
    ...mythicRoutes.map((r) => mythicPhoto(r.name)!),
    ...Object.values(communityPhotos),
    bikePhoto,
  ];
  for (const p of photos) assert.match(p.credit, /^Foto: .+, (CC|Domínio)/, p.page);
  for (const r of classicRoutes) assert.ok(commonsCredits[r.photoFile!], r.photoFile);
  for (const [file, c] of Object.entries(commonsCredits)) {
    assert.ok(c.author.trim(), file);
    assert.match(c.license, FREE, file);
  }
});
