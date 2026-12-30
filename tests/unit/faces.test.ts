import assert from 'node:assert/strict';
import test from 'node:test';
import { expressionFor, FACE_MS, faceAt } from '../../src/web/fx/faces.ts';

test('+4 victim looks shocked, catcher looks smug, away seat sleeps', () => {
  assert.equal(expressionFor({ e: 'drew', seat: 1, count: 4, reason: 'penalty' }, 1), 'shock');
  assert.equal(expressionFor({ e: 'drew', seat: 1, count: 6, reason: 'stack' }, 1), 'shock');
  assert.equal(expressionFor({ e: 'caught', seat: 2, by: 0 }, 0), 'smug');
  assert.equal(expressionFor({ e: 'away', seat: 3, away: true }, 3), 'sleepy');
});

test('other faces', () => {
  assert.equal(expressionFor({ e: 'played', seat: 1, card: { id: 1, colour: 'red', face: '5' }, colour: 'red', jumpIn: false }, 1), 'grin');
  assert.equal(FACE_MS.grin, 1500);
  assert.equal(expressionFor({ e: 'drew', seat: 1, count: 4, reason: 'draw' }, 1), 'sulk');
  assert.equal(expressionFor({ e: 'drew', seat: 1, count: 1, reason: 'draw' }, 1), null);
  assert.equal(expressionFor({ e: 'drew', seat: 1, count: 2, reason: 'penalty' }, 1), null);
  assert.equal(expressionFor({ e: 'away', seat: 3, away: false }, 3), 'calm');
  // Events about someone else leave this seat alone; the caught player is not smug.
  assert.equal(expressionFor({ e: 'caught', seat: 2, by: 0 }, 2), null);
  assert.equal(expressionFor({ e: 'drew', seat: 1, count: 4, reason: 'penalty' }, 2), null);
});

test('a face lasts its time, then the resting face returns; away always sleeps', () => {
  const marks = { 1: { face: 'grin' as const, until: 1500 } };
  assert.equal(faceAt(1, marks, 1000, { away: false, count: 5 }), 'grin');
  assert.equal(faceAt(1, marks, 1600, { away: false, count: 5 }), 'calm');
  assert.equal(faceAt(1, marks, 1600, { away: false, count: 1 }), 'smug');
  // Privacy mode: a hidden count never shows on the face.
  assert.equal(faceAt(1, marks, 1600, { away: false, count: null }), 'calm');
  assert.equal(faceAt(1, marks, 1000, { away: true, count: 5 }), 'sleepy');
});
