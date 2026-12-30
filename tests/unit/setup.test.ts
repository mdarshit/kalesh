import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, nextRound } from '../../src/game/setup.ts';
import { canPlay } from '../../src/game/rules.ts';
import { isNumber } from '../../src/game/cards.ts';
import { DEFAULT_CONFIG } from '../../src/game/types.ts';
import { seedFrom } from '../../src/game/rng.ts';
import { stateWith, red5, red9, red3, blue5, blue9, wild, wild4 } from './helpers.ts';

test('deals 7 each and the left of the dealer starts (S1, S2)', () => {
  const { state, events } = newGame({ players: 4, config: DEFAULT_CONFIG, rng: [1, 2, 3, 4], now: 0, dealer: 2 });
  assert.deepEqual(state.hands.map((h) => h.length), [7, 7, 7, 7]);
  assert.equal(state.turn, 3);
  assert.equal(state.direction, 1);
  assert.equal(state.deck.length + state.discard.length + 28, 108);
  assert.equal(events[0].e, 'dealt');
  assert.equal(state.deadline, 30000);
});

test('the first dealer comes from the seed (S3)', () => {
  const dealers = new Set<number>();
  for (let i = 0; i < 60; i++) dealers.add(newGame({ players: 5, config: DEFAULT_CONFIG, rng: seedFrom(i), now: 0 }).state.dealer);
  assert.ok(dealers.size > 2);
  const a = newGame({ players: 5, config: DEFAULT_CONFIG, rng: seedFrom(7), now: 0 }).state;
  const b = newGame({ players: 5, config: DEFAULT_CONFIG, rng: seedFrom(7), now: 0 }).state;
  assert.deepEqual(a.hands, b.hands);
});

test('start card is always a number card by default (S4)', () => {
  for (let i = 0; i < 300; i++) {
    const { state } = newGame({ players: 2, config: DEFAULT_CONFIG, rng: seedFrom(i), now: 0 });
    assert.ok(isNumber(state.discard.at(-1)!));
    assert.equal(state.colour, state.discard.at(-1)!.colour);
  }
});

test('older start rules: a draw2 start card makes the first player draw 2 and miss the turn (S5)', () => {
  const config = { ...DEFAULT_CONFIG, olderStart: true };
  let found = false;
  for (let i = 0; i < 2000 && !found; i++) {
    const { state } = newGame({ players: 3, config, rng: seedFrom(i), now: 0, dealer: 0 });
    if (state.discard.length === 1 && state.discard[0].face === 'draw2') {
      found = true;
      assert.equal(state.hands[1].length, 9);
      assert.equal(state.turn, 2);
    }
  }
  assert.ok(found);
});

test('next round moves the dealer and keeps scores (S3)', () => {
  const { state } = newGame({ players: 3, config: DEFAULT_CONFIG, rng: [1, 2, 3, 4], now: 0, dealer: 1 });
  const next = nextRound({ ...state, scores: [10, 0, 5], phase: 'round_over' }, 0).state;
  assert.equal(next.dealer, 2);
  assert.deepEqual(next.scores, [10, 0, 5]);
  assert.equal(next.round, 2);
  assert.equal(next.phase, 'playing');
});

test('match by colour, by face, or wild (T1)', () => {
  const s = stateWith({ discard: [red5], colour: 'red', hands: [[red9, blue5, blue9, wild], []], turn: 0 });
  assert.deepEqual([red9, blue5, blue9, wild].map((c) => canPlay(s, 0, c)), [true, true, false, true]);
});

test('wild4 is refused while holding the colour, allowed without it (A3)', () => {
  assert.equal(canPlay(stateWith({ discard: [red5], colour: 'red', hands: [[red9, wild4], []], turn: 0 }), 0, wild4), false);
  assert.equal(canPlay(stateWith({ discard: [red5], colour: 'red', hands: [[blue9, wild4], []], turn: 0 }), 0, wild4), true);
});

test('only the drawn card may be played while a drawn card is pending (T3)', () => {
  const s = stateWith({ discard: [red5], colour: 'red', hands: [[red9, red3], []], turn: 0, pending: { kind: 'drawn', seat: 0, cardId: red3.id } });
  assert.deepEqual([canPlay(s, 0, red9), canPlay(s, 0, red3)], [false, true]);
});

test('not your turn: nothing is playable unless jump-in allows an identical card (H3)', () => {
  const s = stateWith({ discard: [red5], colour: 'red', hands: [[red9], [card5red(), red9]], turn: 0 });
  assert.equal(canPlay(s, 1, red9), false);
  const j = { ...s, config: { ...s.config, jumpIn: true } };
  assert.equal(canPlay(j, 1, card5red()), true);
  assert.equal(canPlay(j, 1, red9), false);
});

function card5red() {
  return { id: 1000, colour: 'red' as const, face: '5' as const };
}

test('a Brutal game plays by its fixed rules whatever the house rules say (B1, B5, T4)', () => {
  const config = { ...DEFAULT_CONFIG, deck: 'brutal' as const, stacking: 'off' as const, sevenZero: false, jumpIn: true, drawRule: 'one' as const, forcePlay: false, olderStart: true };
  const { state } = newGame({ players: 4, config, rng: seedFrom(7), now: 0 });
  const { deck, stacking, sevenZero, jumpIn, drawRule, forcePlay, olderStart } = state.config;
  assert.deepEqual({ deck, stacking, sevenZero, jumpIn, drawRule, forcePlay, olderStart },
    { deck: 'brutal', stacking: 'higher', sevenZero: true, jumpIn: false, drawRule: 'until_playable', forcePlay: true, olderStart: false });
  assert.equal(state.hands.flat().length + state.deck.length + state.discard.length, 168);
  assert.ok(isNumber(state.discard[0]));
});

test('a Classic game keeps the house rules as set; new games default to Classic with knock-outs at 25', () => {
  assert.equal(DEFAULT_CONFIG.deck, 'classic');
  assert.equal(DEFAULT_CONFIG.mercy, 25);
  const config = { ...DEFAULT_CONFIG, stacking: 'same_card' as const, jumpIn: true };
  assert.deepEqual(newGame({ players: 3, config, rng: seedFrom(2), now: 0 }).state.config, config);
});

test('Two Sides starts light side up on a light number card; every card has two faces (S4, S6, D2)', () => {
  for (let i = 0; i < 200; i++) {
    const { state } = newGame({ players: 3, config: { ...DEFAULT_CONFIG, deck: 'twosides' }, rng: seedFrom(i), now: 0 });
    assert.equal(state.side, 'light');
    const top = state.discard.at(-1)!;
    assert.ok(isNumber(top));
    assert.equal(state.colour, top.colour);
    const all = [...state.hands.flat(), ...state.deck, ...state.discard];
    assert.equal(all.length, 112);
    assert.ok(all.every((c) => c.other), 'every card has a down face');
  }
  const classic = newGame({ players: 2, config: DEFAULT_CONFIG, rng: seedFrom(1), now: 0 }).state;
  assert.equal(classic.side, 'light');
  assert.ok(classic.deck.every((c) => !c.other));
});

test('Two Sides has no older start rules (S5 is Classic only)', () => {
  const { state } = newGame({ players: 2, config: { ...DEFAULT_CONFIG, deck: 'twosides', olderStart: true }, rng: seedFrom(3), now: 0 });
  assert.equal(state.config.olderStart, false);
});
