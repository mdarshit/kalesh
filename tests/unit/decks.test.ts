import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_CONFIG } from '../../src/game/types.ts';
import { scoringOptions, switchDeck } from '../../src/web/lobby/decks.ts';

test('picking Brutal starts it at one round; going back to Classic plays to 500 (E4)', () => {
  const b = switchDeck(DEFAULT_CONFIG, 'brutal');
  assert.deepEqual([b.deck, b.scoring, b.mercy], ['brutal', 'single_round', 25]);
  assert.equal(switchDeck({ ...b, scoring: 'standard' }, 'brutal').scoring, 'standard');   // same deck: no change
  const c = switchDeck(b, 'classic');
  assert.deepEqual([c.deck, c.scoring], ['classic', 'standard']);
});

test('Brutal offers One round and To 500 only; Classic keeps Lowest at 500', () => {
  assert.deepEqual(scoringOptions('brutal').map((o) => o.value), ['single_round', 'standard']);
  assert.deepEqual(scoringOptions('classic').map((o) => o.value), ['standard', 'lowest', 'single_round']);
});

test('Two Sides starts at 500 and turns Older start off (S6)', () => {
  const t = switchDeck({ ...DEFAULT_CONFIG, olderStart: true }, 'twosides');
  assert.deepEqual([t.deck, t.scoring, t.olderStart], ['twosides', 'standard', false]);
});
