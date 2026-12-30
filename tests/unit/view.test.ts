import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from '../../src/game/setup.ts';
import { viewFor } from '../../src/game/view.ts';
import { DEFAULT_CONFIG } from '../../src/game/types.ts';
import { stateWith, red5, red9, red3, blue9, bcard, build, filler } from './helpers.ts';

test('a view never shows another hand (F2)', () => {
  const { state } = newGame({ players: 3, config: DEFAULT_CONFIG, rng: [3, 3, 3, 3], now: 0 });
  const v = viewFor(state, 1, 0);
  for (const other of [0, 2]) for (const c of state.hands[other]) assert.equal(JSON.stringify(v).includes(`"id":${c.id},`), false);
  assert.deepEqual(v.counts, [7, 7, 7]);
  assert.equal(v.hand.length, 7);
  const w = viewFor(state, null, 0);
  assert.equal(w.hand.length, 0);
  assert.deepEqual(w.legal, []);
});

test('legal lists the playable cards only on your move', () => {
  const s = stateWith({ discard: [red5], colour: 'red', hands: [[red9, blue9], [red3]], turn: 0 });
  assert.deepEqual(viewFor(s, 0, 0).legal, [red9.id]);
  assert.deepEqual(viewFor(s, 1, 0).legal, []);
});

test('a drawn card id is shown only to its owner', () => {
  const s = stateWith({ discard: [red5], colour: 'red', hands: [[red9], [red3]], turn: 0, pending: { kind: 'drawn', seat: 0, cardId: red9.id } });
  assert.deepEqual(viewFor(s, 0, 0).pending, { kind: 'drawn', seat: 0, cardId: red9.id });
  assert.deepEqual(viewFor(s, 1, 0).pending, { kind: 'drawn', seat: 0, cardId: null });
});

test('Kalesh can be called on your turn with 2 cards (K1)', () => {
  const s = stateWith({ discard: [red5], colour: 'red', hands: [[red9, blue9], [red3, red5, red9]], turn: 0 });
  assert.equal(viewFor(s, 0, 0).canCall, true);
  assert.equal(viewFor(s, 1, 0).canCall, false);
});

test('privacy mode hides how many cards the others hold', () => {
  const { state } = newGame({ players: 3, config: { ...DEFAULT_CONFIG, hideCounts: true }, rng: [3, 3, 3, 3], now: 0 });
  assert.deepEqual(viewFor(state, 1, 0).counts, [null, 7, null]);
  assert.deepEqual(viewFor(state, null, 0).counts, [null, null, null]);
  assert.deepEqual(viewFor({ ...state, config: { ...state.config, hideCounts: false } }, 1, 0).counts, [7, 7, 7]);
});

test('Brutal: the view shows who is out and who names the roulette colour, never another hand (F2)', () => {
  const rou = bcard(null, 'roulette'), g8 = bcard('green', '8');
  const s = build({ config: { deck: 'brutal' }, hands: [[g8, bcard('red', '6')], [], filler(5)], discard: [bcard('red', '5'), rou], colour: 'red', turn: 2,
    out: [false, true, false], setAside: filler(25, 5), pending: { kind: 'roulette', seat: 2, by: 0 } });
  const v = viewFor(s, 0, 0);
  assert.deepEqual(v.out, [false, true, false]);
  assert.deepEqual(v.pending, { kind: 'roulette', seat: 2, by: 0 });
  assert.deepEqual(v.config.deck, 'brutal');
  const json = JSON.stringify(v);
  for (const c of [...s.hands[2], ...s.setAside]) assert.equal(json.includes(`"id":${c.id},`), false);
  assert.deepEqual(viewFor(s, null, 0).out, [false, true, false]);
});

// ---- Two Sides (A7, F2) ----

const twoSides = (o: { hideCounts?: boolean } = {}) => newGame({ players: 3, config: { ...DEFAULT_CONFIG, deck: 'twosides', ...o }, rng: [9, 8, 7, 6], now: 0 }).state;
const faceOf = (f: { colour: unknown; face: unknown }) => ({ colour: f.colour, face: f.face });

test('a seat sees the down faces of the others\' cards in order, never their up faces or ids (A7, F2)', () => {
  const s = twoSides();
  const v = viewFor(s, 1, 0);
  assert.equal(v.side, 'light');
  assert.equal(v.backs[1], null);
  for (const other of [0, 2]) {
    assert.deepEqual(v.backs[other], s.hands[other].map((c) => faceOf(c.other!)));
    for (const c of s.hands[other]) assert.equal(JSON.stringify(v).includes(`"id":${c.id},`), false);
  }
  const watcher = viewFor(s, null, 0);
  assert.deepEqual(watcher.backs.map((b) => b?.length), [7, 7, 7]);
});

test('own hand and discard show only the face up', () => {
  const v = viewFor(twoSides(), 0, 0);
  assert.ok(v.hand.every((c) => !('other' in c)));
  assert.equal('other' in v.top, false);
});

test('the deck\'s top card shows its down face (A7)', () => {
  const s = twoSides();
  assert.deepEqual(viewFor(s, 0, 0).deckBack, faceOf(s.deck.at(-1)!.other!));
  assert.equal(viewFor({ ...s, deck: [] }, 0, 0).deckBack, null);
});

test('privacy mode hides the others\' down faces, not the deck\'s (A7)', () => {
  const s = twoSides({ hideCounts: true });
  const v = viewFor(s, 0, 0);
  assert.deepEqual(v.backs, [null, null, null]);
  assert.ok(v.deckBack);
});

test('Classic and Brutal views carry no down faces', () => {
  const { state } = newGame({ players: 2, config: DEFAULT_CONFIG, rng: [3, 3, 3, 3], now: 0 });
  const v = viewFor(state, 0, 0);
  assert.deepEqual([v.side, v.backs, v.deckBack], ['light', [null, null], null]);
});
