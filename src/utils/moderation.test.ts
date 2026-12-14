import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkRateLimit,
  detectBlockedContact,
  detectBlockedLink,
  detectCrisisRisk,
  isDuplicateSubmission,
  sanitizePlainText,
  validateComfortText,
  validatePublicLetterText,
} from './moderation';

test('blocks URLs and external links in public letters and comforts', () => {
  assert.equal(detectBlockedLink('Acesse https://exemplo.com/ajuda'), true);
  assert.equal(detectBlockedLink('Veja www.site.com.br agora'), true);
  assert.equal(detectBlockedLink('Me chama em wa.me/5511999999999'), true);
  assert.equal(detectBlockedLink('Hoje senti paz ao acordar cedo.'), false);

  const res = validatePublicLetterText('Veja meu blog exemplo.com.br');
  assert.equal(res.allowed, false);
  assert.equal(res.reason, 'link');
});

test('blocks personal phone numbers, emails, and social handles', () => {
  assert.equal(detectBlockedContact('Me ligue no (11) 98765-4321'), true);
  assert.equal(detectBlockedContact('Escreva para maria@email.com'), true);
  assert.equal(detectBlockedContact('Me siga @maria.silva'), true);
  assert.equal(detectBlockedContact('Meu whats é para conversar'), true);
  assert.equal(detectBlockedContact('Agradeço pela saúde da minha família hoje.'), false);

  const comfortRes = validateComfortText('Me chama no 21 99887-6655 para conversar');
  assert.equal(comfortRes.allowed, false);
  assert.equal(comfortRes.reason, 'contact');
});

test('detects immediate crisis risk expressions cleanly', () => {
  assert.equal(detectCrisisRisk('Não aguento mais viver e penso em me matar'), true);
  assert.equal(detectCrisisRisk('Estou com pensamentos de suicídio hoje'), true);
  assert.equal(detectCrisisRisk('Estou cansado desta semana difícil no trabalho'), false);
});

test('enforces character limits synchronized with firebase-blueprint.json', () => {
  const longLetter = 'a'.repeat(501);
  assert.equal(validatePublicLetterText(longLetter).allowed, false);
  assert.equal(validatePublicLetterText('a'.repeat(500)).allowed, true);
  assert.equal(validatePublicLetterText('').allowed, true); // letter message is optional

  assert.equal(validateComfortText('').allowed, false);
  assert.equal(validateComfortText('a'.repeat(401)).allowed, false);
  assert.equal(validateComfortText('Que o seu dia tenha paz.').allowed, true);
});

test('sanitizes control characters and enforces rate limiting & duplicate guard', () => {
  assert.equal(sanitizePlainText('  Olá\u0000\n\n\n\nPaz  ', 50), 'Olá\n\nPaz');

  assert.equal(checkRateLimit(null, 10_000, 50_000).allowed, true);
  const blocked = checkRateLimit(45_000, 10_000, 50_000);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.waitSeconds, 5);

  const map = new Map<string, number>([['fp-1', 100_000]]);
  assert.equal(isDuplicateSubmission('fp-1', map, 60_000, 120_000), true);
  assert.equal(isDuplicateSubmission('fp-1', map, 60_000, 170_000), false);
});
