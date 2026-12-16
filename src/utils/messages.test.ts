import assert from 'node:assert/strict';
import { test } from 'node:test';
import { badgeText, cleanMessage, MESSAGE_MAX, messageErrorText, messageTime, normalizeUsername } from './messages';

test('cleanMessage tira espaços e linhas vazias a mais', () => {
  assert.equal(cleanMessage('   '), null);
  assert.equal(cleanMessage('  olá \r\n\r\n\r\n\r\ntudo bem?  '), 'olá \n\ntudo bem?');
  assert.equal(cleanMessage('x'.repeat(MESSAGE_MAX + 50))?.length, MESSAGE_MAX);
});

test('messageTime mostra hora, ontem, dia da semana ou data', () => {
  const now = new Date(2026, 11, 16, 20, 0);
  assert.equal(messageTime(new Date(2026, 11, 16, 9, 5).toISOString(), now), '09:05');
  assert.equal(messageTime(new Date(2026, 11, 15, 23, 0).toISOString(), now), 'ontem');
  assert.equal(messageTime(new Date(2026, 11, 14, 10, 0).toISOString(), now), 'seg.');
  assert.equal(messageTime(new Date(2026, 10, 3, 10, 0).toISOString(), now), '3/11');
  assert.equal(messageTime(new Date(2025, 10, 3, 10, 0).toISOString(), now), '3/11/2025');
  assert.equal(messageTime('não é data', now), '');
});

test('badgeText', () => {
  assert.equal(badgeText(0), null);
  assert.equal(badgeText(3), '3');
  assert.equal(badgeText(12), '9+');
});

test('messageErrorText traduz os erros do servidor', () => {
  assert.equal(messageErrorText('este motard não aceita mensagens'), 'Este motard não aceita mensagens privadas.');
  assert.match(messageErrorText('Could not find the function public.send_message'), /ainda não tem/);
  assert.equal(messageErrorText('outro erro'), 'outro erro');
});

test('normalizeUsername', () => {
  assert.equal(normalizeUsername(' @@Rui.GS1200 '), 'rui.gs1200');
});
