import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Static & structural security rule verification for the "Dirty Dozen" invariants
 * documented in security_spec.md against the hardened Firestore ruleset.
 */
const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const draftPath = path.resolve(process.cwd(), 'DRAFT_firestore.rules');
const activeRulesFile = fs.existsSync(rulesPath) ? rulesPath : draftPath;
const rulesContent = fs.readFileSync(activeRulesFile, 'utf-8');

test('Dirty Dozen #1 & Global Safety Net: default deny and strict hasOnly validation exist', () => {
  assert.match(rulesContent, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
  assert.match(rulesContent, /function isValidLetter\(data\)/);
  assert.match(rulesContent, /data\.keys\(\)\.hasOnly\(\[/);
});

test('Dirty Dozen #2 & #3: size bounds and isValidId path hardening enforced', () => {
  assert.match(rulesContent, /data\.message\.size\(\) <= 500/);
  assert.match(rulesContent, /data\.message\.size\(\) <= 400/);
  assert.match(rulesContent, /function isValidId\(id\)/);
  assert.match(rulesContent, /id\.matches\('\^\[a-zA-Z0-9_\\\\-\]\+\$'\)/);
});

test('Dirty Dozen #4 & #5: identity integrity and email_verified admin check enforced', () => {
  assert.match(rulesContent, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesContent, /incoming\(\)\.authorUid == request\.auth\.uid/);
  assert.match(rulesContent, /diegotfcastro88@gmail\.com/);
});

test('Dirty Dozen #6 & #7: envelopes disallow public list and require high-entropy token >= 18', () => {
  assert.match(rulesContent, /match \/envelopes\/\{token\}[\s\S]*?allow list: if isAdmin\(\);/);
  assert.match(rulesContent, /token\.size\(\) >= 18/);
});

test('Dirty Dozen #8 & #9: Master Gate on comforts and atomic existsAfter counter increment', () => {
  assert.match(rulesContent, /get\(\/databases\/\$\(database\)\/documents\/letters\/\$\(letterId\)\)\.data\.repliesOpen == true/);
  assert.match(rulesContent, /incoming\(\)\.comfortCount == existing\(\)\.comfortCount \+ 1/);
  assert.match(rulesContent, /existsAfter\(\/databases\/\$\(database\)\/documents\/letters\/\$\(letterId\)\/comforts\/\$\(incoming\(\)\.lastComfortId\)\)/);
});

test('Dirty Dozen #10: write-only letterKeys and atomic letterProofs guard guest deletion', () => {
  assert.match(rulesContent, /match \/letterKeys\/\{letterId\}[\s\S]*?allow read: if false;/);
  assert.match(rulesContent, /match \/letterProofs\/\{proofId\}[\s\S]*?allow read: if false;/);
  assert.match(rulesContent, /function hasGuestLetterProof\(letterId, expectedAction\)/);
});

test('Dirty Dozen #11 & #12: strict private journal isolation, server timestamps, and non-writable admins', () => {
  assert.match(rulesContent, /match \/journal\/\{entryId\}[\s\S]*?request\.auth\.uid == userId/);
  assert.match(rulesContent, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesContent, /match \/admins\/\{uid\}[\s\S]*?allow list, create, update, delete: if false;/);
});
