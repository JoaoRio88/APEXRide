import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BADGES, BADGE_CATEGORIES, EMPTY_STATS, evaluateBadges, nextBadge } from './badges';

test('um motard novo não tem selos', () => {
  const s = evaluateBadges(EMPTY_STATS);
  assert.equal(s.length, BADGES.length);
  assert.ok(s.every((b) => !b.earned && b.progress === 0));
});

test('os ids são únicos e todas as categorias têm selos', () => {
  assert.equal(new Set(BADGES.map((b) => b.id)).size, BADGES.length);
  for (const c of BADGE_CATEGORIES) assert.ok(BADGES.some((b) => b.category === c.id), c.id);
});

test('conquista por colaboração e calcula o progresso', () => {
  const s = evaluateBadges({ ...EMPTY_STATS, rides: 3, km: 150, publicRides: 1, answersGiven: 4 });
  const byId = Object.fromEntries(s.map((b) => [b.id, b]));
  assert.ok(byId['primeira-volta'].earned);
  assert.ok(byId['rodagem'].earned);
  assert.ok(byId['partilha'].earned);
  assert.ok(byId['prestavel'].earned);
  assert.equal(byId['mentor'].earned, false);
  assert.equal(byId['mentor'].progress, 0.4);
  assert.equal(byId['habitue'].progress, 0.3);
});

test('o próximo selo é o mais perto de completar', () => {
  const s = evaluateBadges({ ...EMPTY_STATS, rides: 9 });
  assert.equal(nextBadge(s)?.id, 'habitue');
  assert.equal(nextBadge(evaluateBadges({ ...EMPTY_STATS, rides: 1 }))?.id === 'primeira-volta', false);
});
