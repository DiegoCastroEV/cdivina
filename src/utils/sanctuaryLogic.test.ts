import test from 'node:test';
import assert from 'node:assert/strict';
import type { LetterItem } from '../types/sanctuary';
import {
  buildEnvelopeUrl,
  buildWhatsAppShareUrl,
  computeRecentFeelingsSummary,
  filterMuralLetters,
  formatRelativeTimePtBr,
  generateSecureToken,
  parseEnvelopeTokenFromLocation,
  pickHeartToComfort,
} from './sanctuaryLogic';

const now = 1_760_000_000_000;

function makeLetter(overrides: Partial<LetterItem>): LetterItem {
  return {
    id: 'l-1',
    feeling: 'grato',
    message: 'Mensagem',
    authorName: 'Um coração por aqui',
    allowExternalShare: false,
    status: 'approved',
    repliesOpen: true,
    comfortCount: 0,
    authorUid: '',
    lastComfortId: '',
    createdAtMs: now - 1000 * 60 * 30,
    updatedAtMs: now - 1000 * 60 * 30,
    ...overrides,
  };
}

test('pickHeartToComfort prioritizes open unanswered real letters', () => {
  const letters: LetterItem[] = [
    makeLetter({ id: 'answered', comfortCount: 3 }),
    makeLetter({ id: 'closed', comfortCount: 0, repliesOpen: false }),
    makeLetter({ id: 'example-unanswered', comfortCount: 0, isExample: true }),
    makeLetter({ id: 'real-unanswered', comfortCount: 0, isExample: false }),
  ];

  const picked = pickHeartToComfort(letters);
  assert.equal(picked?.id, 'real-unanswered');

  const secondPick = pickHeartToComfort(letters, ['real-unanswered']);
  assert.equal(secondPick?.id, 'example-unanswered');
});

test('computeRecentFeelingsSummary excludes example letters and respects 24h window', () => {
  const onlyExamples = [makeLetter({ id: 'ex-1', isExample: true })];
  assert.equal(computeRecentFeelingsSummary(onlyExamples, now, 24), null);

  const mixed = [
    makeLetter({ id: 'real-1', feeling: 'grato', createdAtMs: now - 1000 * 60 * 60 * 2 }),
    makeLetter({ id: 'real-2', feeling: 'saudade', createdAtMs: now - 1000 * 60 * 60 * 5 }),
    makeLetter({ id: 'old', feeling: 'ansioso', createdAtMs: now - 1000 * 60 * 60 * 30 }),
    makeLetter({ id: 'ex', feeling: 'coragem', isExample: true }),
  ];

  const summary = computeRecentFeelingsSummary(mixed, now, 24);
  assert.ok(summary);
  assert.equal(summary.windowLabel, 'Nas últimas 24 horas');
  assert.equal(summary.totalLetters, 2);
  assert.equal(summary.counts.grato, 1);
  assert.equal(summary.counts.saudade, 1);
  assert.equal(summary.counts.ansioso, 0);
  assert.equal(summary.counts.coragem, 0);
});

test('filterMuralLetters filters by feeling and unanswered state', () => {
  const letters = [
    makeLetter({ id: '1', feeling: 'grato', comfortCount: 0 }),
    makeLetter({ id: '2', feeling: 'saudade', comfortCount: 2 }),
    makeLetter({ id: '3', feeling: 'saudade', comfortCount: 0, repliesOpen: false }),
  ];

  assert.equal(filterMuralLetters(letters, 'todos').length, 3);
  assert.equal(filterMuralLetters(letters, 'saudade').length, 2);
  assert.equal(filterMuralLetters(letters, 'sem-acolhimento').map((l) => l.id).join(','), '1');
});

test('generateSecureToken produces URL-safe unpredictable IDs and URL helpers encode properly', () => {
  const token = generateSecureToken(28);
  assert.equal(token.length, 28);
  assert.match(token, /^[a-zA-Z0-9_-]{28}$/);

  const url = buildEnvelopeUrl(token, 'https://conversadivina.com/');
  assert.equal(url, `https://conversadivina.com/carinho/${token}`);

  const waUrl = buildWhatsAppShareUrl('Paz para seu coração & alegria!', url, 'Ana');
  assert.ok(waUrl.startsWith('https://wa.me/?text='));
  assert.ok(waUrl.includes(encodeURIComponent(url)));
  assert.ok(waUrl.includes(encodeURIComponent('Ana, deixei um carinho')));

  assert.equal(parseEnvelopeTokenFromLocation(`/carinho/${token}`, ''), token);
  assert.equal(parseEnvelopeTokenFromLocation('/', `#/carinho/${token}`), token);
  assert.equal(parseEnvelopeTokenFromLocation('/carinho/curto', ''), null);
});

test('formatRelativeTimePtBr formats natural Portuguese relative timestamps', () => {
  assert.equal(formatRelativeTimePtBr(now - 10_000, now), 'Agora há pouco');
  assert.equal(formatRelativeTimePtBr(now - 1000 * 60 * 12, now), 'Há 12 min');
  assert.equal(formatRelativeTimePtBr(now - 1000 * 60 * 60 * 3, now), 'Há 3 horas');
  assert.equal(formatRelativeTimePtBr(now - 1000 * 60 * 60 * 28, now), 'Ontem');
});
