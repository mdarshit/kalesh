// Wild Draw cards with no challenge (A3, A4, H1, H8), and settling a challenge left open in a game saved before challenges were removed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apply, upgradeGame } from '../../src/game/apply.ts';
import { canPlay } from '../../src/game/rules.ts';
import { upgradeConfig } from '../../src/game/setup.ts';
import { viewFor } from '../../src/game/view.ts';
import { DEFAULT_CONFIG } from '../../src/game/types.ts';
import type { Config, GameState } from '../../src/game/types.ts';
import { build, card, must, tcard, total } from './helpers.ts';

const red5 = card('red', '5'), red9 = card('red', '9'), blue3 = card('blue', '3'), green2 = card('green', '2');
const yellow4 = card('yellow', '4'), wild4 = card(null, 'wild4'), wild4b = card(null, 'wild4', 1);

test('the rules have no challenge setting, and an old saved one is dropped', () => {
  assert.equal('challenges' in DEFAULT_CONFIG, false);
  assert.equal('challenges' in upgradeConfig({ ...DEFAULT_CONFIG, challenges: true } as Config), false);
});

test('a Wild Draw Four is refused while you hold the colour in play (A3)', () => {
  const s = build({ hands: [[wild4, red9], [yellow4]], discard: [red5] });
  assert.equal(canPlay(s, 0, wild4), false);
  assert.deepEqual(apply(s, { t: 'play', seat: 0, cardId: wild4.id, colour: 'blue' }, 1000), { ok: false, error: 'illegal_card' });
});

test('a Wild Draw Four makes the next player draw 4 and lose the turn at once (A3)', () => {
  const s = build({ hands: [[wild4, blue3], [yellow4, green2], [card('green', '7')]], discard: [red5] });
  const r = must(s, { t: 'play', seat: 0, cardId: wild4.id, colour: 'blue' }, 1000);
  assert.deepEqual([r.state.hands[1].length, r.state.turn, r.state.pending, r.state.colour], [6, 2, null, 'blue']);
  assert.equal(total(r.state), 108);
});

test('with stacking on, the next player may stack on a Wild Draw Four (H1)', () => {
  const s = build({ hands: [[wild4, blue3], [wild4b, green2], [yellow4]], discard: [red5], config: { stacking: 'higher' } });
  const t = must(s, { t: 'play', seat: 0, cardId: wild4.id, colour: 'blue' }).state;
  assert.deepEqual([t.stack, t.turn, t.pending], [4, 1, null]);
  const r = must(t, { t: 'play', seat: 1, cardId: wild4b.id, colour: 'green' });
  assert.deepEqual([r.state.stack, r.state.turn], [8, 2]);
});

test('nobody\'s view shows another player\'s hand', () => {
  const s = must(build({ hands: [[wild4, blue3], [yellow4], [green2]], discard: [red5] }), { t: 'play', seat: 0, cardId: wild4.id, colour: 'blue' }).state;
  for (const seat of [0, 1, 2]) assert.equal('reveal' in viewFor(s, seat, 1000), false);
  assert.equal('reveal' in s, false);
});

/** A game saved while seat 1 was still deciding on a challenge. */
function openChallenge(s: GameState, penalty: number | 'colour'): GameState {
  return { ...s, pending: { kind: 'challenge', seat: 1, by: 0, handAtPlay: s.hands[0], colourBefore: 'red', penalty }, reveal: null } as unknown as GameState;
}

test('a challenge left open in an old save is settled as taken', () => {
  const s = build({ hands: [[blue3], [yellow4, green2], [red9]], discard: [red5, wild4], colour: 'blue', turn: 1 });
  const u = upgradeGame(openChallenge(s, 4), 5000);
  assert.deepEqual([u.hands[1].length, u.turn, u.pending, u.stack], [6, 2, null, 0]);
  assert.equal('reveal' in u, false);
  assert.equal(total(u), 108);
  // A stack under it: the whole stack.
  const stacked = upgradeGame(openChallenge({ ...s, stack: 8 }, 4), 5000);
  assert.deepEqual([stacked.hands[1].length, stacked.turn, stacked.stack], [10, 2, 0]);
  // Wild Draw Colour: draw until the colour in play.
  const T = { deck: 'twosides' as const }, D = 'dark' as const;
  const wc = tcard(null, 'wildColour', 0, D), pu3 = tcard('blue', '3', 0, D), o4 = tcard('green', '4', 0, D), p5 = tcard('red', '5', 0, D);
  const t6 = tcard('yellow', '6', 0, D), pu9 = tcard('blue', '9', 0, D), o8 = tcard('green', '8', 0, D), p9 = tcard('red', '9', 0, D);
  const two = build({ config: T, side: D, hands: [[pu3], [o4], [p9]], discard: [p5, wc], colour: 'yellow', turn: 1, deckTop: [o8, t6, pu9] });
  const w = upgradeGame(openChallenge(two, 'colour'), 5000);
  assert.deepEqual(w.hands[1].map((c) => c.id), [o4.id, pu9.id, t6.id]);
  assert.equal(w.turn, 2);
  // Nothing open: the game is only upgraded.
  assert.deepEqual(upgradeGame(s, 5000), s);
});
