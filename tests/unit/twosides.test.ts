// The Two Sides deck: A1, A3 to A7, H1, H2, E1 in docs/rules.md (deck, setup and points: cards, setup, scoring).
// Dark faces use the colour slots: on the dark side 'red' is pink, 'yellow' teal, 'green' orange, 'blue' purple.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apply } from '../../src/game/apply.ts';
import { canPlay } from '../../src/game/rules.ts';
import { flipAll } from '../../src/game/effects.ts';
import type { Card, GameEvent, GameState } from '../../src/game/types.ts';
import { build, must, tcard, turned } from './helpers.ts';

const T = { deck: 'twosides' as const };
const drew = (ev: GameEvent[], seat: number) => ev.filter((e) => e.e === 'drew' && e.seat === seat).reduce((k, e) => k + (e.e === 'drew' ? e.count : 0), 0);
// Light faces
const r5 = tcard('red', '5'), r3 = tcard('red', '3'), b3 = tcard('blue', '3'), g4 = tcard('green', '4'), y6 = tcard('yellow', '6');
const rD1 = tcard('red', 'draw1'), w2 = tcard(null, 'wild2'), w2b = tcard(null, 'wild2', 1), r7 = tcard('red', '7');
// Dark faces (dark side up)
const D = 'dark' as const;
const p5 = tcard('red', '5', 0, D), p3 = tcard('red', '3', 0, D), pu3 = tcard('blue', '3', 0, D), o4 = tcard('green', '4', 0, D);
const t6 = tcard('yellow', '6', 0, D), pD5 = tcard('red', 'draw5', 0, D), pAll = tcard('red', 'skipAll', 0, D);
const wc = tcard(null, 'wildColour', 0, D), o8 = tcard('green', '8', 0, D);

// ---- Task 2: plays ----

test('Draw One and Draw Five: the next player draws that many and loses the turn (A1)', () => {
  const light = build({ config: T, hands: [[rD1, b3], [g4]], discard: [r5] });
  const a = must(light, { t: 'play', seat: 0, cardId: rD1.id });
  assert.equal(a.state.hands[1].length, 2);
  assert.equal(drew(a.events, 1), 1);
  assert.equal(a.state.turn, 0);
  const dark = build({ config: T, side: D, hands: [[pD5, pu3], [o4], [t6]], discard: [p5] });
  const b = must(dark, { t: 'play', seat: 0, cardId: pD5.id });
  assert.equal(b.state.hands[1].length, 6);
  assert.equal(b.state.turn, 2);
});

test('Wild Draw Two is legal only without the colour in play (A3)', () => {
  assert.equal(canPlay(build({ config: T, hands: [[w2, r3], [g4]], discard: [r5] }), 0, w2), false);
  assert.equal(canPlay(build({ config: T, hands: [[w2, b3], [g4]], discard: [r5] }), 0, w2), true);
  const a = must(build({ config: T, hands: [[w2, b3], [g4]], discard: [r5] }), { t: 'play', seat: 0, cardId: w2.id, colour: 'blue' });
  assert.equal(a.state.hands[1].length, 3);
  assert.equal(a.state.turn, 0);
});

test('Wild Draw Colour: draw until the colour, keep them all, lose the turn; stops when nothing is left (A4)', () => {
  const s = build({ config: T, side: D, hands: [[wc, pu3], [o4]], discard: [p5], deckTop: [t6, p3, o8] });
  assert.equal(apply(s, { t: 'play', seat: 0, cardId: wc.id }, 1000).ok, false, 'needs a colour');
  const a = must(s, { t: 'play', seat: 0, cardId: wc.id, colour: 'yellow' });
  assert.deepEqual(a.state.hands[1].map((c) => c.id), [o4.id, o8.id, p3.id, t6.id]);
  assert.equal(drew(a.events, 1), 3);
  assert.equal(a.state.colour, 'yellow');
  assert.equal(a.state.turn, 0);
  // Nothing of the colour anywhere: draws the deck, then the reshuffled pile under the Wild Draw Colour (T5), and stops.
  const dry = build({ config: T, side: D, hands: [[wc, pu3], [o4]], discard: [p5], deck: [p3, o8] });
  const b = must(dry, { t: 'play', seat: 0, cardId: wc.id, colour: 'yellow' });
  assert.deepEqual(b.state.hands[1].map((c) => c.id).sort(), [o4.id, o8.id, p3.id, p5.id].sort());
  assert.deepEqual(b.state.discard.map((c) => c.id), [wc.id]);
  assert.equal(b.state.deck.length, 0);
  assert.equal(b.state.turn, 0);
});

test('Wild Draw Colour follows the Wild Draw Four legality (A4)', () => {
  assert.equal(canPlay(build({ config: T, side: D, hands: [[wc, p3], [o4]], discard: [p5] }), 0, wc), false);
  assert.equal(canPlay(build({ config: T, side: D, hands: [[wc, pu3], [o4]], discard: [p5] }), 0, wc), true);
});

test('stacking values Draw One 1, Wild Draw Two 2, Draw Five 5; Wild Draw Colour never stacks (H1, A4)', () => {
  const higher = { ...T, stacking: 'higher' as const };
  const s = must(build({ config: higher, hands: [[rD1, b3], [w2, g4]], discard: [r5] }), { t: 'play', seat: 0, cardId: rD1.id }).state;
  assert.equal(s.stack, 1);
  assert.equal(canPlay(s, 1, w2), true);
  const s2 = must(s, { t: 'play', seat: 1, cardId: w2.id, colour: 'green' }).state;
  assert.equal(s2.stack, 3);
  const dark = build({ config: higher, side: D, hands: [[pD5, pu3], [wc, o4]], discard: [p5] });
  const d = must(dark, { t: 'play', seat: 0, cardId: pD5.id }).state;
  assert.equal(d.stack, 5);
  assert.equal(canPlay(d, 1, wc), false, 'Wild Draw Colour cannot go on a stack');
  const direct = must(build({ config: higher, side: D, hands: [[wc, pu3], [o4]], discard: [p5], deckTop: [t6, o8] }), { t: 'play', seat: 0, cardId: wc.id, colour: 'yellow' });
  assert.equal(direct.state.stack, 0, 'and never starts one');
  assert.equal(drew(direct.events, 1), 2);
});

test('a Wild Draw Two stacks on a Wild Draw Two, whatever the next player holds (H1)', () => {
  const cfg = { ...T, stacking: 'same_card' as const };
  const a = must(build({ config: cfg, hands: [[w2, b3], [w2b, g4]], discard: [r5] }), { t: 'play', seat: 0, cardId: w2.id, colour: 'blue' }).state;
  assert.deepEqual([a.stack, a.turn, a.pending], [2, 1, null]);
  const b = must(a, { t: 'play', seat: 1, cardId: w2b.id, colour: 'green' }).state;
  assert.equal(b.pending, null);
  assert.equal(b.stack, 4);
});

test('Skip Everyone on the dark side: everyone else is skipped, the same player plays again (A6)', () => {
  const a = must(build({ config: T, side: D, hands: [[pAll, pu3], [o4], [t6]], discard: [p5] }), { t: 'play', seat: 0, cardId: pAll.id });
  assert.equal(a.state.turn, 0);
});

test('7-0 in Two Sides: a 7 swaps hands; there are no 0 cards (H2)', () => {
  const s = build({ config: { ...T, sevenZero: true }, hands: [[r7, b3], [g4, y6]], discard: [r5] });
  const a = must(s, { t: 'play', seat: 0, cardId: r7.id, target: 1 });
  assert.deepEqual(a.state.hands[0].map((c) => c.id), [g4.id, y6.id]);
  const all: GameState = build({ config: T, hands: [[b3], [g4]], discard: [r5] });
  assert.ok(![...all.deck, ...all.deck.map((c) => c.other!)].some((f) => f.face === '0'));
});

test('a last-card Draw Five or Wild Draw Colour still makes the next player draw before scoring (E1)', () => {
  const a = must(build({ config: T, side: D, hands: [[pD5], [o4]], discard: [p5] }), { t: 'play', seat: 0, cardId: pD5.id });
  assert.equal(a.state.phase, 'round_over');
  assert.equal(a.state.hands[1].length, 6);
  const b = must(build({ config: T, side: D, hands: [[wc], [o4]], discard: [p5], deckTop: [t6, o8] }), { t: 'play', seat: 0, cardId: wc.id, colour: 'yellow' });
  assert.equal(b.state.phase, 'round_over');
  assert.equal(drew(b.events, 1), 2);
});

// ---- Task 3: Flip (A5) ----

const rFlip = tcard('red', 'flip'), rFlip2 = tcard('red', 'flip', 1);
/** A red Flip whose dark face is fixed for the test. */
const flipOver = (other: { colour: 'red' | 'yellow' | 'green' | 'blue' | null; face: Card['face'] }, base = rFlip): Card => ({ ...base, other });

test('Flip turns every card; the new top does not act; the next player plays (A5)', () => {
  const f = flipOver({ colour: 'green', face: 'skipAll' });
  const s = build({ config: T, hands: [[f, b3], [g4], [y6]], discard: [r5] });
  const { state: a, events } = must(s, { t: 'play', seat: 0, cardId: f.id });
  assert.equal(a.side, 'dark');
  assert.deepEqual(events.filter((e) => e.e === 'flipped'), [{ e: 'flipped', seat: 0, side: 'dark' }]);
  assert.deepEqual(a.hands[0][0], turned(b3));
  assert.deepEqual(a.hands[1][0], turned(g4));
  assert.deepEqual(a.discard.map((c) => c.face), [r5.other!.face, 'skipAll']);
  assert.ok(a.deck.every((c, i) => c.face === s.deck[i].other!.face && c.other!.face === s.deck[i].face), 'the deck turns in place');
  assert.deepEqual([a.colour, a.turn, a.pending], ['green', 1, null]);
});

test('Flip onto a wild: the flipper names the colour, then the next player plays (A5)', () => {
  const f = flipOver({ colour: null, face: 'wildColour' });
  const s = build({ config: T, hands: [[f, b3], [g4], [y6]], discard: [r5] });
  const a = must(s, { t: 'play', seat: 0, cardId: f.id }).state;
  assert.deepEqual([a.pending, a.turn], [{ kind: 'colour', seat: 0 }, 0]);
  assert.equal(apply(a, { t: 'draw', seat: 0 }, 1000).ok, false);
  assert.equal(apply(a, { t: 'name', seat: 1, colour: 'blue' }, 1000).ok, false);
  const { state: b, events } = must(a, { t: 'name', seat: 0, colour: 'blue' });
  assert.deepEqual([b.colour, b.pending, b.turn], ['blue', null, 1]);
  assert.equal(drew(events, 1), 0, 'the wild turned up does not act');
});

test('two Flips bring back the same light faces, in the same places (A5)', () => {
  const s = build({ config: T, hands: [[b3, g4], [y6]], discard: [r5] });
  const before = JSON.stringify([s.hands, s.deck, s.discard]);
  const once = structuredClone(s);
  flipAll(once);
  assert.equal(once.side, 'dark');
  flipAll(once);
  assert.equal(once.side, 'light');
  assert.equal(JSON.stringify([once.hands, once.deck, once.discard]), before);
});

test('a jump-in Flip flips (A5, H3)', () => {
  const f2 = flipOver({ colour: 'blue', face: '9' }, rFlip2);
  const s = build({ config: { ...T, jumpIn: true }, hands: [[b3], [f2, g4], [y6]], discard: [flipOver({ colour: 'green', face: '2' })], turn: 2 });
  const a = must(s, { t: 'play', seat: 1, cardId: f2.id }).state;
  assert.deepEqual([a.side, a.colour, a.turn], ['dark', 'blue', 2]);
});

test('going out on a Flip ends the round without flipping', () => {
  const f = flipOver({ colour: null, face: 'wildColour' });
  const a = must(build({ config: T, hands: [[f], [g4]], discard: [r5] }), { t: 'play', seat: 0, cardId: f.id });
  assert.equal(a.state.phase, 'round_over');
  assert.equal(a.state.side, 'light');
  assert.equal(a.events.some((e) => e.e === 'flipped'), false);
});

test('a reshuffle keeps the side up (T5)', () => {
  const s = build({ config: T, side: D, hands: [[pu3], [o4]], discard: [o8, t6, p5], deck: [] });
  const a = must(s, { t: 'draw', seat: 0 }).state;
  assert.equal(a.side, 'dark');
  assert.ok([...a.deck, ...a.hands[0]].every((c) => [o8, t6].some((x) => x.id === c.id && x.face === c.face) || c.id === pu3.id));
});

test('timeout while naming the colour after a Flip names the colour held most (H8)', () => {
  const f = flipOver({ colour: null, face: 'wild' });
  const a = must(build({ config: T, hands: [[f, b3, tcard('blue', '4'), g4], [y6]], discard: [r5] }), { t: 'play', seat: 0, cardId: f.id }).state;
  const held = new Map<string, number>();
  for (const c of a.hands[0]) if (c.colour) held.set(c.colour, (held.get(c.colour) ?? 0) + 1);
  const most = [...held.entries()].sort((x, y) => y[1] - x[1])[0][0];
  const b = must(a, { t: 'timeout', seat: 0 }, 40_000).state;
  assert.deepEqual([b.pending, b.turn], [null, 1]);
  if (held.get(most)! > 1 || held.size === 1) assert.equal(b.colour, most);
});
