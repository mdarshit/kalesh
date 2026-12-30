import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apply } from '../../src/game/apply.ts';
import { viewFor } from '../../src/game/view.ts';
import { build, card, must, total } from './helpers.ts';

const red5 = card('red', '5'), red5b = card('red', '5', 1), red7 = card('red', '7'), red9 = card('red', '9');
const blue9 = card('blue', '9'), blue3 = card('blue', '3'), green2 = card('green', '2'), blue1 = card('blue', '1'), green1 = card('green', '1');
const redSkip = card('red', 'skip'), redRev = card('red', 'reverse'), redD2 = card('red', 'draw2'), redD2b = card('red', 'draw2', 1);
const blueD2 = card('blue', 'draw2'), red0 = card('red', '0'), wild = card(null, 'wild'), wild4 = card(null, 'wild4');
const yellow4 = card('yellow', '4'), yellow8 = card('yellow', '8');

test('skip: next player loses the turn (A1)', () => {
  const s = build({ hands: [[redSkip, blue9], [blue3], [green2]], discard: [red5] });
  const { state, events } = must(s, { t: 'play', seat: 0, cardId: redSkip.id });
  assert.equal(state.turn, 2);
  assert.deepEqual(events.find((e) => e.e === 'skipped'), { e: 'skipped', seat: 1 });
});

test('reverse flips direction (A1)', () => {
  const s = build({ hands: [[redRev, blue9], [blue3], [green2]], discard: [red5] });
  const { state } = must(s, { t: 'play', seat: 0, cardId: redRev.id });
  assert.equal(state.direction, -1);
  assert.equal(state.turn, 2);
});

test('with two players reverse acts like skip (T7)', () => {
  const s = build({ hands: [[redRev, blue9], [blue3]], discard: [red5] });
  const { state } = must(s, { t: 'play', seat: 0, cardId: redRev.id });
  assert.equal(state.turn, 0);
});

test('draw2 without stacking: next draws 2 and is skipped (A1)', () => {
  const s = build({ hands: [[redD2, blue9], [blue3], [green2]], discard: [red5] });
  const { state, events } = must(s, { t: 'play', seat: 0, cardId: redD2.id });
  assert.equal(state.hands[1].length, 3);
  assert.equal(state.turn, 2);
  assert.ok(events.some((e) => e.e === 'drew' && e.seat === 1 && e.count === 2));
  assert.equal(total(state), 108);
});

test('stacking same_card: draw2 on draw2 adds up; drawing takes the whole stack (H1)', () => {
  let s = build({ hands: [[redD2, blue9], [blueD2, blue3], [green2]], discard: [red5], config: { stacking: 'same_card' } });
  s = must(s, { t: 'play', seat: 0, cardId: redD2.id }).state;
  assert.deepEqual([s.stack, s.turn], [2, 1]);
  s = must(s, { t: 'play', seat: 1, cardId: blueD2.id }).state;
  assert.deepEqual([s.stack, s.turn], [4, 2]);
  assert.equal(apply(s, { t: 'play', seat: 2, cardId: green2.id }, 1000).ok, false);
  const r = must(s, { t: 'draw', seat: 2 });
  assert.equal(r.state.hands[2].length, 5);
  assert.deepEqual([r.state.stack, r.state.turn], [0, 0]);
  assert.ok(r.events.some((e) => e.e === 'drew' && e.reason === 'stack' && e.count === 4));
});

test('stacking higher: wild4 on draw2 allowed, draw2 on wild4 refused (H1)', () => {
  let s = build({ hands: [[redD2, blue9], [wild4, blue3], [blueD2, green2]], discard: [red5], config: { stacking: 'higher' } });
  s = must(s, { t: 'play', seat: 0, cardId: redD2.id }).state;
  s = must(s, { t: 'play', seat: 1, cardId: wild4.id, colour: 'blue' }).state;
  assert.equal(s.stack, 6);
  const r = apply(s, { t: 'play', seat: 2, cardId: blueD2.id }, 1000);
  assert.deepEqual(r, { ok: false, error: 'illegal_card' });
  const same = build({ hands: [[redD2, blue9], [wild4, blue3], [green2]], discard: [red5], config: { stacking: 'same_card' } });
  const t = must(same, { t: 'play', seat: 0, cardId: redD2.id }).state;
  assert.equal(apply(t, { t: 'play', seat: 1, cardId: wild4.id, colour: 'blue' }, 1000).ok, false);
});

test('wild needs a colour (A2)', () => {
  const s = build({ hands: [[wild, blue9], [blue3]], discard: [red5] });
  assert.deepEqual(apply(s, { t: 'play', seat: 0, cardId: wild.id }, 1000), { ok: false, error: 'need_colour' });
  assert.equal(must(s, { t: 'play', seat: 0, cardId: wild.id, colour: 'blue' }).state.colour, 'blue');
});

test('playing out of turn is refused', () => {
  const s = build({ hands: [[blue9], [red9]], discard: [red5] });
  assert.deepEqual(apply(s, { t: 'play', seat: 1, cardId: red9.id }, 1000), { ok: false, error: 'not_your_turn' });
  assert.deepEqual(apply(s, { t: 'play', seat: 0, cardId: blue9.id }, 1000), { ok: false, error: 'illegal_card' });
  assert.deepEqual(apply(s, { t: 'play', seat: 0, cardId: red9.id }, 1000), { ok: false, error: 'no_such_card' });
});

test('draw 1, playable: pending drawn; keep passes the turn (T3)', () => {
  let s = build({ hands: [[blue9], [blue3]], discard: [red5], deckTop: [red7] });
  s = must(s, { t: 'draw', seat: 0 }).state;
  assert.deepEqual(s.pending, { kind: 'drawn', seat: 0, cardId: red7.id });
  assert.equal(s.turn, 0);
  assert.deepEqual(viewFor(s, 0, 1000).legal, [red7.id]);
  const r = must(s, { t: 'keep', seat: 0 });
  assert.equal(r.state.turn, 1);
  assert.equal(r.state.pending, null);
  assert.ok(r.events.some((e) => e.e === 'kept'));
});

test('draw 1, not playable: the turn passes (T3)', () => {
  const s = build({ hands: [[blue9], [blue3]], discard: [red5], deckTop: [yellow4] });
  const r = must(s, { t: 'draw', seat: 0 });
  assert.equal(r.state.turn, 1);
  assert.equal(r.state.hands[0].length, 2);
  assert.equal(r.state.pending, null);
});

test('force play refuses keep (H5)', () => {
  let s = build({ hands: [[blue9], [blue3]], discard: [red5], deckTop: [red7], config: { forcePlay: true } });
  s = must(s, { t: 'draw', seat: 0 }).state;
  assert.deepEqual(apply(s, { t: 'keep', seat: 0 }, 1000), { ok: false, error: 'not_allowed' });
  assert.equal(must(s, { t: 'play', seat: 0, cardId: red7.id }).state.turn, 1);
});

test('draw until playable stops at the first playable card (H4)', () => {
  const s = build({ hands: [[blue9], [blue3]], discard: [red5], deckTop: [red7, yellow4, yellow8], config: { drawRule: 'until_playable' } });
  const r = must(s, { t: 'draw', seat: 0 });
  assert.equal(r.state.hands[0].length, 4);
  assert.deepEqual(r.state.pending, { kind: 'drawn', seat: 0, cardId: red7.id });
  assert.ok(r.events.some((e) => e.e === 'drew' && e.count === 3));
});

test('empty deck reshuffles the discard except the top (T5)', () => {
  const s = build({ hands: [[yellow4], [blue3]], discard: [blue1, green1, red5], deck: [] });
  const r = must(s, { t: 'draw', seat: 0 });
  assert.ok(r.events.some((e) => e.e === 'reshuffled'));
  assert.deepEqual(r.state.discard, [red5]);
  assert.equal(r.state.hands[0].length + r.state.deck.length, 3);
});

test('everyone passing with nothing to draw ends the round, lowest hand wins (T6)', () => {
  let s = build({ hands: [[blue9], [green2]], discard: [red5], deck: [] });
  s = must(s, { t: 'draw', seat: 0 }).state;
  assert.equal(s.phase, 'playing');
  const r = must(s, { t: 'draw', seat: 1 });
  assert.equal(r.state.phase, 'round_over');
  assert.deepEqual(r.state.winners, [1]);
  assert.ok(r.events.some((e) => e.e === 'round_over'));
});

test('7 swaps with the target (H2)', () => {
  const s = build({ hands: [[red7, blue9, green2], [blue3], [yellow4, yellow8]], discard: [red5], config: { sevenZero: true } });
  assert.deepEqual(apply(s, { t: 'play', seat: 0, cardId: red7.id }, 1000), { ok: false, error: 'bad_target' });
  assert.deepEqual(apply(s, { t: 'play', seat: 0, cardId: red7.id, target: 0 }, 1000), { ok: false, error: 'bad_target' });
  const r = must(s, { t: 'play', seat: 0, cardId: red7.id, target: 2 });
  assert.deepEqual(r.state.hands[0], [yellow4, yellow8]);
  assert.deepEqual(r.state.hands[2], [blue9, green2]);
  assert.ok(r.events.some((e) => e.e === 'swapped' && e.a === 0 && e.b === 2));
  assert.equal(r.state.turn, 1);
});

test('0 passes every hand one seat along (H2)', () => {
  const s = build({ hands: [[red0, blue9], [blue3], [yellow4, yellow8]], discard: [red5], config: { sevenZero: true } });
  const r = must(s, { t: 'play', seat: 0, cardId: red0.id });
  assert.deepEqual(r.state.hands, [[yellow4, yellow8], [blue9], [blue3]]);
  assert.ok(r.events.some((e) => e.e === 'passed_hands'));
});

test('jump-in with an identical card takes the turn (H3)', () => {
  const s = build({ hands: [[blue9, blue3], [green2, yellow4], [red5b, yellow8]], discard: [red5], config: { jumpIn: true } });
  const r = must(s, { t: 'play', seat: 2, cardId: red5b.id });
  assert.equal(r.state.turn, 0);
  assert.ok(r.events.some((e) => e.e === 'played' && e.jumpIn));
});

test('jump-in refused while a stack is pending (H3)', () => {
  let s = build({ hands: [[redD2, blue9], [green2, yellow4], [redD2b, yellow8]], discard: [red5], config: { jumpIn: true, stacking: 'same_card' } });
  s = must(s, { t: 'play', seat: 0, cardId: redD2.id }).state;
  assert.deepEqual(apply(s, { t: 'play', seat: 2, cardId: redD2b.id }, 1000), { ok: false, error: 'not_your_turn' });
});

test('same play twice: the second is refused and no card is duplicated', () => {
  const s = build({ hands: [[red9, blue9], [blue3, yellow4]], discard: [red5] });
  const first = must(s, { t: 'play', seat: 0, cardId: red9.id }).state;
  assert.equal(apply(first, { t: 'play', seat: 0, cardId: red9.id }, 1000).ok, false);
  assert.equal(total(first), 108);
});

test('apply never mutates its input', () => {
  const s = build({ hands: [[redD2, blue9], [blue3], [green2]], discard: [red5] });
  const copy = structuredClone(s);
  must(s, { t: 'play', seat: 0, cardId: redD2.id });
  must(s, { t: 'draw', seat: 0 });
  assert.deepEqual(s, copy);
});

test('a round where nobody plays from their hand for two laps with almost no free cards ends; lowest hand wins (T6)', () => {
  const blue5 = card('blue', '5'), green1 = card('green', '1'), green2 = card('green', '2'), yellow3 = card('yellow', '3');
  let s = build({ hands: [[green1, green2], [yellow3, yellow4]], discard: [blue5, red5], deck: [], config: { forcePlay: true } });
  let steps = 0;
  while (s.phase === 'playing' && steps < 40) {
    s = must(s, { t: 'draw', seat: s.turn }).state;
    if (s.pending?.kind === 'drawn') s = must(s, { t: 'play', seat: s.turn, cardId: s.pending.cardId }).state;
    steps++;
  }
  assert.equal(s.phase, 'round_over');
  assert.deepEqual(s.winners, [0]);
  assert.ok(steps <= 5, `took ${steps} turns`);
});

test('a long run of draws with a full deck does not end the round', () => {
  const unplayable = [card('blue', '1'), card('blue', '2'), card('green', '3'), card('yellow', '6'), card('blue', '7'), card('green', '8'), card('yellow', '9'), card('blue', '4')];
  let s = build({ hands: [[card('green', '1'), card('green', '2')], [card('yellow', '3'), yellow4]], discard: [red5], deckTop: unplayable });
  for (let i = 0; i < 8; i++) s = must(s, { t: 'draw', seat: s.turn }).state;
  assert.equal(s.phase, 'playing');
});
