// The Brutal deck: D3, T4, A6, B1 to B7, E4 in docs/rules.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apply } from '../../src/game/apply.ts';
import { gameConfig, nextRound } from '../../src/game/setup.ts';
import { DEFAULT_CONFIG } from '../../src/game/types.ts';
import type { GameState } from '../../src/game/types.ts';
import { bcard, build, filler, must, total } from './helpers.ts';

const B = { deck: 'brutal' as const };
const r5 = bcard('red', '5'), r6 = bcard('red', '6'), r7 = bcard('red', '7'), r0 = bcard('red', '0');
const b5 = bcard('blue', '5'), g8 = bcard('green', '8'), y9 = bcard('yellow', '9');
const rSkip = bcard('red', 'skip'), rRev = bcard('red', 'reverse'), rD2 = bcard('red', 'draw2'), rD4 = bcard('red', 'draw4');
const rAll = bcard('red', 'skipAll'), rDis = bcard('red', 'discardAll'), b7 = bcard('blue', '7'), g9 = bcard('green', '9');
const rou = bcard(null, 'roulette'), b6 = bcard('blue', '6'), g7 = bcard('green', '7');
const bD2 = bcard('blue', 'draw2'), gD4 = bcard('green', 'draw4'), rev4 = bcard(null, 'wildRev4'), w6 = bcard(null, 'wild6');
const w10 = bcard(null, 'wild10');

// ---- Task 2: knock-outs and seats (B6, B7, T5) ----

test('25 cards puts a player out; their cards come back at the next reshuffle (B6, T5)', () => {
  const s = build({ config: B, hands: [[rD2, r6], filler(23), [g8, y9]], discard: [r5], turn: 0 });
  const a = must(s, { t: 'play', seat: 0, cardId: rD2.id }).state;
  assert.deepEqual([a.stack, a.turn], [2, 1]);
  const { state: b, events } = must(a, { t: 'draw', seat: 1 });
  assert.deepEqual(b.out, [false, true, false]);
  assert.equal(b.hands[1].length, 0);
  assert.equal(b.setAside.length, 25);
  assert.ok(events.some((e) => e.e === 'knocked_out' && e.seat === 1));
  assert.equal(b.turn, 2);
  assert.equal(total(b), 168);
  // Empty the deck: the next draw shuffles the set-aside cards in with the discard pile.
  const dry: GameState = { ...b, deck: [], discard: [...b.deck, ...b.discard], turn: 2 };
  const c = must(dry, { t: 'draw', seat: 2 }).state;
  assert.equal(c.setAside.length, 0);
  assert.equal(total(c), 168);
});

test("the host's limit is used: 20 knocks out at 20, 30 at 30 (B6)", () => {
  const at = (mercy: 20 | 25 | 30, held: number) => {
    const s = build({ config: { ...B, mercy }, hands: [[rD2, r6], filler(held), [g8, y9]], discard: [r5], turn: 0 });
    return must(must(s, { t: 'play', seat: 0, cardId: rD2.id }).state, { t: 'draw', seat: 1 }).state.out[1];
  };
  assert.equal(at(20, 17), false);   // 19 cards
  assert.equal(at(20, 18), true);    // 20 cards
  assert.equal(at(30, 26), false);   // 28 cards
  assert.equal(at(30, 28), true);    // 30 cards
});

test('out seats never get the turn: numbers, skip, reverse and draw cards step over them', () => {
  const four = (out: boolean[], hand0: typeof r5[]) => build({ config: B, hands: [hand0, [g8], [y9], [b5]], discard: [r5], turn: 0, out, setAside: [] });
  assert.equal(must(four([false, true, false, false], [r6, g8]), { t: 'play', seat: 0, cardId: r6.id }).state.turn, 2);
  assert.equal(must(four([false, false, true, false], [rSkip, r6]), { t: 'play', seat: 0, cardId: rSkip.id }).state.turn, 3);
  const rev = must(four([false, false, false, true], [rRev, r6]), { t: 'play', seat: 0, cardId: rRev.id }).state;
  assert.deepEqual([rev.direction, rev.turn], [-1, 2]);
  assert.equal(must(four([false, true, false, false], [rD2, r6]), { t: 'play', seat: 0, cardId: rD2.id }).state.turn, 2);
  // Out seats cannot act at all.
  assert.deepEqual(apply(four([false, true, false, false], [r6, g8]), { t: 'kalesh', seat: 1 }, 1000), { ok: false, error: 'not_allowed' });
});

test('the 0 passes among players still in; a 7 cannot target an out player (B5, B6)', () => {
  const s = build({ config: B, hands: [[r0, r6], [], [g8, y9], [b5, bcard('blue', '6')]], discard: [r5], turn: 0, out: [false, true, false, false] });
  const z = must(s, { t: 'play', seat: 0, cardId: r0.id }).state;
  assert.deepEqual(z.hands.map((h) => h.map((c) => c.id)), [[b5.id, bcard('blue', '6').id], [], [r6.id], [g8.id, y9.id]]);
  const seven = build({ config: B, hands: [[r7, r6], [], [g8, y9]], discard: [r5], turn: 0, out: [false, true, false] });
  assert.deepEqual(apply(seven, { t: 'play', seat: 0, cardId: r7.id, target: 1 }, 1000), { ok: false, error: 'bad_target' });
  assert.deepEqual(must(seven, { t: 'play', seat: 0, cardId: r7.id, target: 2 }).state.hands[0].map((c) => c.id), [g8.id, y9.id]);
});

test('a 30-card stack is drawn in full before the knock-out (R5)', () => {
  const s = build({ config: B, hands: [[r6, g8], filler(10), [y9, b5]], discard: [w10], colour: 'red', turn: 1, stack: 30 });
  const { state, events } = must(s, { t: 'draw', seat: 1 });
  const drew = events.find((e) => e.e === 'drew');
  assert.ok(drew && drew.e === 'drew' && drew.count === 30);
  assert.ok(events.findIndex((e) => e.e === 'drew') < events.findIndex((e) => e.e === 'knocked_out'));
  assert.deepEqual([state.out[1], state.setAside.length, state.stack], [true, 40, 0]);
});

test('the last player left wins the round (B7)', () => {
  const s = build({ config: B, hands: [[rD2, r6], filler(23), []], discard: [r5], turn: 0, out: [false, false, true] });
  const a = must(s, { t: 'play', seat: 0, cardId: rD2.id }).state;
  const b = must(a, { t: 'draw', seat: 1 }).state;
  assert.notEqual(b.phase, 'playing');
  assert.deepEqual(b.winners, [0]);
});

test('two players: a knock-out ends the round', () => {
  const s = build({ config: B, hands: [[r6, g8], filler(20)], discard: [w10], colour: 'red', turn: 1, stack: 10 });
  const b = must(s, { t: 'draw', seat: 1 }).state;
  assert.notEqual(b.phase, 'playing');
  assert.deepEqual(b.winners, [0]);
});

// ---- Task 3: Brutal plays (T4, A6, B1, B2, B3, B5, E1) ----

test('draw until a playable card, then it must be played (T4)', () => {
  const s = build({ config: B, hands: [[g8, y9], [b5, bcard('blue', '6')]], discard: [r5], turn: 0, deckTop: [r6, b7, g9] });
  const { state, events } = must(s, { t: 'draw', seat: 0 });
  assert.deepEqual(events.find((e) => e.e === 'drew'), { e: 'drew', seat: 0, count: 3, reason: 'draw' });
  assert.deepEqual(state.pending, { kind: 'drawn', seat: 0, cardId: r6.id });
  assert.deepEqual(apply(state, { t: 'keep', seat: 0 }, 1000), { ok: false, error: 'not_allowed' });
  assert.deepEqual(apply(state, { t: 'play', seat: 0, cardId: g8.id }, 1000), { ok: false, error: 'illegal_card' });
  assert.equal(must(state, { t: 'play', seat: 0, cardId: r6.id }).state.turn, 1);
});

test('timeout plays the drawn card; a drawn 7 swaps with the fewest cards among players still in (H8)', () => {
  const s = build({ config: B, hands: [[g8, y9], [b5, bcard('blue', '6')]], discard: [r5], turn: 0, deckTop: [r6, b7] });
  const t = must(s, { t: 'timeout', seat: 0 }, s.deadline!).state;
  assert.equal(t.discard[t.discard.length - 1].id, r6.id);
  assert.equal(t.turn, 1);
  const four = build({ config: B, hands: [[g8, y9], [], [b5, bcard('blue', '6'), bcard('blue', '8')], [g9, bcard('green', '7')]], discard: [r5], turn: 0, deckTop: [r7], out: [false, true, false, false] });
  const u = must(four, { t: 'timeout', seat: 0 }, four.deadline!).state;
  assert.deepEqual(u.hands[0].map((c) => c.id), [g9.id, bcard('green', '7').id]);
  assert.deepEqual(u.hands[1], []);
});

test('stack with any draw card of equal or higher value, any colour; nothing else while a stack waits (B1)', () => {
  const hand1 = [w10, bD2, gD4, g8, rev4];
  const s = build({ config: B, hands: [[b5, y9], hand1, [g9, b7]], discard: [rD2], colour: 'red', turn: 1, stack: 2 });
  for (const [c, ok] of [[w10, true], [bD2, true], [gD4, true], [rev4, true], [g8, false]] as const) {
    assert.equal(apply(s, { t: 'play', seat: 1, cardId: c.id, colour: 'blue' }, 1000).ok, ok, c.face);
  }
  const t = must(s, { t: 'play', seat: 1, cardId: w10.id, colour: 'blue' }).state;
  assert.deepEqual([t.stack, t.turn, t.colour], [12, 2, 'blue']);
  const six = build({ config: B, hands: [[b5, y9], hand1, [g9, b7]], discard: [w6], colour: 'red', turn: 1, stack: 6 });
  for (const [c, ok] of [[w10, true], [bD2, false], [gD4, false], [rev4, false]] as const) {
    assert.equal(apply(six, { t: 'play', seat: 1, cardId: c.id, colour: 'blue' }, 1000).ok, ok, c.face);
  }
});

test('drawing a stack takes the whole total and loses the turn (B1)', () => {
  const s = build({ config: B, hands: [[b5, y9], [g8, b7], [g9, r6]], discard: [w6], colour: 'red', turn: 1, stack: 6 });
  const { state, events } = must(s, { t: 'draw', seat: 1 });
  assert.deepEqual(events.find((e) => e.e === 'drew'), { e: 'drew', seat: 1, count: 6, reason: 'stack' });
  assert.deepEqual([state.hands[1].length, state.stack, state.turn, state.pending], [8, 0, 2, null]);
});

test('Wild Reverse Draw 4 reverses first; the next player in the new direction faces the stack (B2)', () => {
  const four = build({ config: B, hands: [[rev4, r6], [g8], [y9], [b5]], discard: [r5], turn: 0 });
  const a = must(four, { t: 'play', seat: 0, cardId: rev4.id, colour: 'green' }).state;
  assert.deepEqual([a.direction, a.turn, a.stack, a.colour], [-1, 3, 4, 'green']);
  const two = build({ config: B, hands: [[rev4, r6], [g8, y9]], discard: [r5], turn: 0 });
  const b = must(two, { t: 'play', seat: 0, cardId: rev4.id, colour: 'green' }).state;
  assert.deepEqual([b.turn, b.stack], [1, 4]);
  // Stacked on a Draw 2: the total goes back the way it came.
  const back = build({ config: B, hands: [[b5, y9], [rev4, r6], [g8, g9]], discard: [rD2], colour: 'red', turn: 1, stack: 2 });
  const c = must(back, { t: 'play', seat: 1, cardId: rev4.id, colour: 'blue' }).state;
  assert.deepEqual([c.direction, c.turn, c.stack], [-1, 0, 6]);
});

test('Skip Everyone: the same player plays again (A6)', () => {
  const s = build({ config: B, hands: [[rAll, r6, g8], [b5], [y9]], discard: [r5], turn: 0 });
  const { state, events } = must(s, { t: 'play', seat: 0, cardId: rAll.id });
  assert.equal(state.turn, 0);
  assert.ok(events.some((e) => e.e === 'skipped_all' && e.seat === 0));
  const two = build({ config: B, hands: [[rAll, r6], [b5, y9]], discard: [r5], turn: 0 });
  assert.equal(must(two, { t: 'play', seat: 0, cardId: rAll.id }).state.turn, 0);
});

test('Discard All puts every card of its colour under it; their actions do not act (B3)', () => {
  const s = build({ config: B, hands: [[rDis, r6, r0, rD2, g8, b5], [y9, b7], [g9, bcard('blue', '6')]], discard: [bcard('red', '1')], turn: 0 });
  const { state, events } = must(s, { t: 'play', seat: 0, cardId: rDis.id });
  assert.deepEqual(state.hands[0].map((c) => c.id), [g8.id, b5.id]);
  assert.equal(state.discard[state.discard.length - 1].id, rDis.id);
  assert.deepEqual(state.discard.slice(-4, -1).map((c) => c.id).sort(), [r6.id, r0.id, rD2.id].sort());
  assert.deepEqual([state.colour, state.stack, state.turn], ['red', 0, 1]);
  const ev = events.find((e) => e.e === 'discarded');
  assert.ok(ev && ev.e === 'discarded' && ev.seat === 0 && ev.cards.length === 3);
});

test('emptying the hand with Discard All wins (B3, B7)', () => {
  const s = build({ config: B, hands: [[rDis, r6, rD2], [y9, b7], [g9, b5]], discard: [r5], turn: 0 });
  const t = must(s, { t: 'play', seat: 0, cardId: rDis.id }).state;
  assert.notEqual(t.phase, 'playing');
  assert.deepEqual(t.winners, [0]);
  assert.deepEqual([t.hands[1].length, t.hands[2].length], [2, 2]);   // the Draw 2 under it did not act
});

test('down to one card by Discard All needs a call (K4)', () => {
  const s = build({ config: B, hands: [[rDis, r6, r0, g8], [y9, b7], [g9, b5]], discard: [r5], turn: 0 });
  const t = must(s, { t: 'play', seat: 0, cardId: rDis.id }).state;
  assert.deepEqual(t.catchable, [{ seat: 0, until: null }]);
  assert.equal(must(t, { t: 'kalesh', seat: 0 }).state.called[0], true);
});

test('7 swaps, 0 passes, a last 7 or 0 wins and swaps nothing (B5)', () => {
  const s = build({ config: B, hands: [[r7, g8], [y9, b7], [g9, b5, r6]], discard: [r5], turn: 0 });
  assert.deepEqual(must(s, { t: 'play', seat: 0, cardId: r7.id, target: 2 }).state.hands.map((h) => h.length), [3, 2, 1]);
  for (const last of [r7, r0]) {
    const end = build({ config: B, hands: [[last], [y9, b7], [g9, b5, r6]], discard: [r5], turn: 0 });
    const t = must(end, { t: 'play', seat: 0, cardId: last.id }).state;
    assert.deepEqual(t.winners, [0]);
    assert.deepEqual(t.hands.map((h) => h.length), [0, 2, 3]);
  }
});

test('a last draw card still makes the next player draw, stack included (E1)', () => {
  const s = build({ config: B, hands: [[w10], [y9, b7], [g9, b5]], discard: [rD4], colour: 'red', turn: 0, stack: 4 });
  const t = must(s, { t: 'play', seat: 0, cardId: w10.id }).state;
  assert.deepEqual(t.hands.map((h) => h.length), [0, 16, 2]);
  // Wild Reverse Draw 4 as the last card reverses first: the player before draws.
  const r = build({ config: B, hands: [[rev4], [y9, b7], [g9, b5]], discard: [r5], turn: 0 });
  assert.deepEqual(must(r, { t: 'play', seat: 0, cardId: rev4.id }).state.hands.map((h) => h.length), [0, 2, 6]);
});

// ---- Task 4: Colour Roulette (B4) ----

test('roulette: the next player names a colour, reveals until it comes, keeps them, loses the turn (B4)', () => {
  const s = build({ config: B, hands: [[rou, r6], [g8, r7], [b5, b6]], discard: [r5], turn: 0, deckTop: [b7, y9, g9] });
  const a = must(s, { t: 'play', seat: 0, cardId: rou.id }).state;   // no colour needed
  assert.deepEqual([a.pending, a.turn, a.colour], [{ kind: 'roulette', seat: 1, by: 0 }, 1, 'red']);
  assert.deepEqual(apply(a, { t: 'play', seat: 1, cardId: r7.id }, 1000), { ok: false, error: 'illegal_card' });
  assert.deepEqual(apply(a, { t: 'draw', seat: 1 }, 1000), { ok: false, error: 'not_allowed' });
  assert.deepEqual(apply(a, { t: 'name', seat: 2, colour: 'blue' }, 1000), { ok: false, error: 'not_your_turn' });
  const { state: b, events } = must(a, { t: 'name', seat: 1, colour: 'blue' });
  assert.deepEqual(events.find((e) => e.e === 'roulette'), { e: 'roulette', seat: 1, colour: 'blue', cards: [g9, y9, b7] });
  assert.deepEqual(b.hands[1].map((c) => c.id), [g8.id, r7.id, g9.id, y9.id, b7.id]);
  assert.deepEqual([b.colour, b.turn, b.pending], ['blue', 2, null]);
  assert.deepEqual(apply(b, { t: 'name', seat: 2, colour: 'red' }, 1000), { ok: false, error: 'not_allowed' });
});

test('roulette stops when nothing is left to reveal (B4)', () => {
  const s = build({ config: B, hands: [[rou, r6], [g8, r7], [b5, b6]], discard: [r5], turn: 0, deck: [g9] });
  const a = must(s, { t: 'play', seat: 0, cardId: rou.id }).state;
  const b = must(a, { t: 'name', seat: 1, colour: 'yellow' }).state;
  assert.deepEqual(b.hands[1].map((c) => c.id).sort(), [g8.id, r7.id, g9.id, r5.id].sort());
  assert.deepEqual([b.colour, b.turn, b.deck.length], ['yellow', 2, 0]);
});

test('a last-card roulette does nothing (E1)', () => {
  const s = build({ config: B, hands: [[rou], [g8, r7], [b5, b6]], discard: [r5], turn: 0 });
  const t = must(s, { t: 'play', seat: 0, cardId: rou.id }).state;
  assert.deepEqual(t.winners, [0]);
  assert.deepEqual(t.hands.map((h) => h.length), [0, 2, 2]);
});

test('timeout on a roulette names the colour held most (H8)', () => {
  const s = build({ config: B, hands: [[rou, r6], [g8, g9, r7], [b5, b6]], discard: [r5], turn: 0, deckTop: [g7, y9] });
  const a = must(s, { t: 'play', seat: 0, cardId: rou.id }, 1000).state;
  const b = must(a, { t: 'timeout', seat: 1 }, a.deadline!).state;
  assert.deepEqual([b.colour, b.hands[1].length, b.turn], ['green', 5, 2]);
});

test('the reveal finishes before the mercy check (R5)', () => {
  const s = build({ config: B, hands: [[rou, r6], filler(22), [b5, b6]], discard: [r5], turn: 0, deckTop: [b7, y9, g9] });
  const a = must(s, { t: 'play', seat: 0, cardId: rou.id }).state;
  const { state: b, events } = must(a, { t: 'name', seat: 1, colour: 'blue' });
  assert.ok(events.findIndex((e) => e.e === 'roulette') < events.findIndex((e) => e.e === 'knocked_out'));
  assert.deepEqual([b.out[1], b.setAside.length, b.turn, b.colour], [true, 25, 2, 'blue']);
});

// ---- Task 5: scoring (E4) ----

test('Brutal: one round, or first to 500 with points; out players score nothing (E4)', () => {
  const end = (scoring: 'single_round' | 'standard') => build({ config: { ...B, scoring }, hands: [[r6], [], [r7, rD2, w10]], discard: [r5], turn: 0, out: [false, true, false], setAside: filler(25) });
  const one = must(end('single_round'), { t: 'play', seat: 0, cardId: r6.id }).state;
  assert.deepEqual([one.phase, one.winners], ['game_over', [0]]);
  const { state: pts, events } = must(end('standard'), { t: 'play', seat: 0, cardId: r6.id });
  assert.equal(pts.phase, 'round_over');
  const over = events.find((e) => e.e === 'round_over');
  assert.ok(over && over.e === 'round_over');
  assert.deepEqual(over.points, [77, 0, 0]);   // 7 + 20 + 50; the 25 set-aside cards do not count
  const next = nextRound(pts, 2000).state;
  assert.deepEqual([next.out, next.setAside.length, next.scores], [[false, false, false], 0, [77, 0, 0]]);
  assert.equal(next.hands.flat().length + next.deck.length + next.discard.length, 168);
});

test('Brutal has no lowest-total scoring: it plays to 500 instead (E4)', () => {
  assert.equal(gameConfig({ ...DEFAULT_CONFIG, deck: 'brutal', scoring: 'lowest' }).scoring, 'standard');
  assert.equal(gameConfig({ ...DEFAULT_CONFIG, deck: 'brutal', scoring: 'single_round' }).scoring, 'single_round');
  assert.equal(gameConfig({ ...DEFAULT_CONFIG, scoring: 'lowest' }).scoring, 'lowest');
});

// ---- Final review ----

test('two players left: Reverse acts like Skip, as with two players (T7, B6)', () => {
  const s = build({ config: B, hands: [[rRev, r6], [], [g8, y9]], discard: [r5], turn: 0, out: [false, true, false] });
  const { state, events } = must(s, { t: 'play', seat: 0, cardId: rRev.id });
  assert.equal(state.turn, 0);
  assert.ok(events.some((e) => e.e === 'skipped' && e.seat === 2));
});
