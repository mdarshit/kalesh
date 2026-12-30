import { test } from 'node:test';
import assert from 'node:assert/strict';
import { botAction, newMemory } from '../../src/game/bots.ts';
import { makeRng } from '../../src/game/rng.ts';
import { viewFor } from '../../src/game/view.ts';
import { apply } from '../../src/game/apply.ts';
import type { BotLevel, Card, CardFaceUp } from '../../src/game/types.ts';
import { COLOURS } from '../../src/game/types.ts';
import { autoplay, randomConfig } from '../../tools/autoplay.ts';
import { bcard, build, card, filler, must, tcard } from './helpers.ts';

const LEVELS: BotLevel[] = ['easy', 'normal', 'hard'];
const rng = () => makeRng([1, 2, 3, 4]);
const red5 = card('red', '5'), red3 = card('red', '3'), wild = card(null, 'wild'), wild4 = card(null, 'wild4');
const blue1 = card('blue', '1'), blue2 = card('blue', '2'), green3 = card('green', '3'), green1 = card('green', '1');
const yellow5 = card('yellow', '5'), yellow8 = card('yellow', '8');

test('every bot move is legal', () => {
  for (const level of LEVELS) {
    for (let g = 0; g < 40; g++) {
      const players = 2 + (g % 9);
      const r = autoplay({ seed: g * 7 + LEVELS.indexOf(level), players, config: randomConfig(makeRng([g, 9, 9, 9])), levels: Array(players).fill(level) });
      assert.deepEqual(r.problems, [], `${level} game ${g}`);
    }
  }
});

test('bots see only their view', () => {
  const s = build({ hands: [[blue1, blue2], [red3, green3]], discard: [red5] });
  const v = viewFor(s, 1, 0);
  for (const hidden of ['hands', 'deck', 'discard', 'rng']) assert.equal(hidden in v, false);
  const a = botAction(JSON.parse(JSON.stringify(v)), 'hard', newMemory(2), rng());
  assert.equal(a, null);
  const mine = botAction(viewFor(s, 0, 0), 'hard', newMemory(2), rng());
  assert.ok(mine && apply(s, mine, 0).ok);
});

test('normal keeps wilds for last', () => {
  const s = build({ hands: [[wild, red3, blue1], [green3]], discard: [red5] });
  assert.deepEqual(botAction(viewFor(s, 0, 0), 'normal', newMemory(2), rng()), { t: 'play', seat: 0, cardId: red3.id });
});

test('normal picks the colour it holds most', () => {
  const s = build({ hands: [[wild, blue1, blue2, green3], [red3]], discard: [yellow5] });
  const a = botAction(viewFor(s, 0, 0), 'normal', newMemory(2), rng());
  assert.deepEqual(a, { t: 'play', seat: 0, cardId: wild.id, colour: 'blue' });
});

test('hard picks a colour the next player lacks', () => {
  const s = build({ hands: [[wild, blue1, green1], [red3, yellow8]], discard: [card('red', '9')] });
  const m = newMemory(2);
  m.lacks[1][3] = true;
  assert.equal((botAction(viewFor(s, 0, 0), 'normal', newMemory(2), rng()) as { colour?: string }).colour, 'green');
  assert.equal((botAction(viewFor(s, 0, 0), 'hard', m, rng()) as { colour?: string }).colour, 'blue');
});

test('no bot bluffs a wild4', () => {
  const s = build({ hands: [[wild4, red3, blue1], [green3]], discard: [card('blue', '5')], colour: 'red' });
  for (const level of LEVELS) for (let i = 0; i < 20; i++) {
    const a = botAction(viewFor(s, 0, 0), level, newMemory(2), makeRng([i, 1, 1, 1]));
    assert.ok(a && !(a.t === 'play' && a.cardId === wild4.id), level);
  }
});

test('normal stacks when it can', () => {
  const redD2 = card('red', 'draw2'), blueD2 = card('blue', 'draw2');
  let s = build({ hands: [[redD2, blue1, blue2], [blueD2, green3, red3], [yellow8, green1]], discard: [red5], config: { stacking: 'same_card' } });
  s = must(s, { t: 'play', seat: 0, cardId: redD2.id }).state;
  assert.deepEqual(botAction(viewFor(s, 1, 0), 'normal', newMemory(3), rng()), { t: 'play', seat: 1, cardId: blueD2.id });
});

test('normal aims a 7 at the player with the fewest cards', () => {
  const red7 = card('red', '7');
  const s = build({ hands: [[red7, blue1, blue2], [green3, green1, yellow8], [yellow5]], discard: [red5], config: { sevenZero: true } });
  assert.deepEqual(botAction(viewFor(s, 0, 0), 'normal', newMemory(3), rng()), { t: 'play', seat: 0, cardId: red7.id, target: 2 });
});

test('normal calls Kalesh with 2 cards and catches a player who forgot', () => {
  const s = build({ hands: [[red3, blue1], [green3, green1], [yellow8, yellow5]], discard: [red5] });
  assert.deepEqual(botAction(viewFor(s, 0, 0), 'normal', newMemory(3), rng()), { t: 'kalesh', seat: 0 });
  const forgot = must(s, { t: 'play', seat: 0, cardId: red3.id }).state;
  assert.deepEqual(botAction(viewFor(forgot, 2, 1000), 'normal', newMemory(3), rng()), { t: 'catch', seat: 2, target: 0 });
});

test('hard prefers a face that is nearly all played (Z3)', () => {
  const blue8 = card('blue', '8'), blue3 = card('blue', '3');
  const s = build({ hands: [[blue8, blue3, green1], [red3, yellow8]], discard: [card('blue', '5')] });
  const m = newMemory(2);
  Object.assign(m.played, { 'red:3': 2, 'yellow:3': 2, 'green:3': 2 });
  assert.equal((botAction(viewFor(s, 0, 0), 'normal', newMemory(2), rng()) as { cardId: number }).cardId, blue8.id);
  assert.equal((botAction(viewFor(s, 0, 0), 'hard', m, rng()) as { cardId: number }).cardId, blue3.id);
});

test('in privacy mode a 7 goes to a player known to be on one card, else the next player', () => {
  const red7 = card('red', '7');
  const s = build({ hands: [[red7, blue1, blue2], [green3, green1, yellow8], [yellow5]], discard: [red5], config: { sevenZero: true, hideCounts: true } });
  assert.deepEqual(botAction(viewFor(s, 0, 0), 'normal', newMemory(3), rng()), { t: 'play', seat: 0, cardId: red7.id, target: 1 });
  const called = { ...s, called: [false, false, true] };
  assert.deepEqual(botAction(viewFor(called, 0, 0), 'normal', newMemory(3), rng()), { t: 'play', seat: 0, cardId: red7.id, target: 2 });
});

// ---- Brutal (Z1 to Z4) ----

test('every bot move is legal in Brutal games', () => {
  for (const level of LEVELS) {
    for (let g = 0; g < 30; g++) {
      const players = 2 + (g % 9);
      const r = autoplay({ seed: 900 + g * 7 + LEVELS.indexOf(level), players, config: randomConfig(makeRng([g, 5, 5, 5]), 'brutal'), levels: Array(players).fill(level), maxRounds: 400 });
      assert.deepEqual(r.problems, [], `${level} game ${g}`);
    }
  }
});

const B = { deck: 'brutal' as const };

test('out players never act and are never a 7 target', () => {
  const r7 = bcard('red', '7');
  const s = build({ config: B, hands: [[r7, bcard('blue', '8'), bcard('blue', '9')], [], [bcard('green', '8'), bcard('green', '9'), bcard('yellow', '9')], [bcard('yellow', '8'), bcard('green', '7')]],
    discard: [bcard('red', '5')], turn: 0, out: [false, true, false, false] });
  for (const level of LEVELS) {
    assert.equal(botAction(viewFor(s, 1, 0), level, newMemory(4), rng()), null);
    const a = botAction(viewFor(s, 0, 0), level, newMemory(4), rng());
    if (a?.t === 'play' && a.cardId === r7.id) assert.notEqual(a.target, 1, level);
  }
  assert.deepEqual(botAction(viewFor(s, 0, 0), 'normal', newMemory(4), rng()), { t: 'play', seat: 0, cardId: r7.id, target: 3 });
});

test('roulette: easy names any colour, normal the colour it holds fewest of, hard the colour with most cards unseen (B4)', () => {
  const rou = bcard(null, 'roulette');
  const hand1 = [bcard('red', '8'), bcard('red', '9'), bcard('green', '8'), bcard('blue', '8'), bcard('blue', '9'), bcard('yellow', '7'), bcard('yellow', '6')];
  const s = build({ config: B, hands: [[bcard('red', '6'), bcard('green', '6')], hand1, [bcard('yellow', '8'), bcard('green', '9')]], discard: [bcard('red', '5'), rou],
    colour: 'red', turn: 1, pending: { kind: 'roulette', seat: 1, by: 0 } });
  const easy = botAction(viewFor(s, 1, 0), 'easy', newMemory(3), rng());
  assert.ok(easy && easy.t === 'name' && apply(s, easy, 0).ok);
  assert.deepEqual(botAction(viewFor(s, 1, 0), 'normal', newMemory(3), rng()), { t: 'name', seat: 1, colour: 'green' });
  const m = newMemory(3);
  // Not seen yet: red 36 - 2 held - 2 played = 32, yellow 34, green 28, blue 33.
  Object.assign(m.played, { 'green:5': 2, 'green:6': 2, 'green:skip': 3, 'red:4': 2, 'blue:4': 1 });
  assert.deepEqual(botAction(viewFor(s, 1, 0), 'hard', m, rng()), { t: 'name', seat: 1, colour: 'yellow' });
});

test('normal prefers a Discard All that sheds 2 or more cards', () => {
  const rDis = bcard('red', 'discardAll'), r9 = bcard('red', '9');
  const shed = build({ config: B, hands: [[r9, rDis, bcard('red', '8'), bcard('red', '6'), bcard('blue', '8')], [bcard('green', '8'), bcard('green', '9')]], discard: [bcard('red', '5')], turn: 0 });
  assert.deepEqual(botAction(viewFor(shed, 0, 0), 'normal', newMemory(2), rng()), { t: 'play', seat: 0, cardId: rDis.id });
  const one = build({ config: B, hands: [[r9, rDis, bcard('blue', '8'), bcard('blue', '9'), bcard('blue', '6')], [bcard('green', '8'), bcard('green', '9')]], discard: [bcard('red', '5')], turn: 0 });
  assert.notDeepEqual(botAction(viewFor(one, 0, 0), 'normal', newMemory(2), rng()), { t: 'play', seat: 0, cardId: rDis.id });
});

test('a bot knocked out mid-turn leaves no move behind', () => {
  const s = build({ config: B, hands: [[bcard('red', '6'), bcard('green', '8')], filler(23), [bcard('yellow', '8'), bcard('green', '9')]], discard: [bcard('red', 'draw2')], colour: 'red', turn: 1, stack: 2 });
  const a = botAction(viewFor(s, 1, 0), 'normal', newMemory(3), rng())!;
  const t = must(s, a).state;
  assert.equal(t.out[1], true);
  assert.equal(botAction(viewFor(t, 1, 0), 'normal', newMemory(3), rng()), null);
});

// ---- Two Sides (Z1 to Z4 with A1 to A7) ----

const T = { deck: 'twosides' as const };
/** A Two Sides card with its face down fixed for the test. */
const under = (c: Card, other: CardFaceUp): Card => ({ ...c, other });

test('bots finish Two Sides games at every level (Z1 to Z4)', () => {
  for (const level of LEVELS) {
    for (let g = 0; g < 25; g++) {
      const players = 2 + (g % 9);
      const r = autoplay({ seed: g * 11 + LEVELS.indexOf(level), players, config: randomConfig(makeRng([g, 5, 5, 5]), 'twosides'), levels: Array(players).fill(level) });
      assert.deepEqual(r.problems, [], `${level} game ${g}`);
    }
  }
});

test('a bot names a colour after flipping onto a wild', () => {
  const s = build({ config: T, hands: [[tcard('blue', '3'), tcard('blue', '4'), tcard('green', '4')], [tcard('yellow', '6')]], discard: [tcard(null, 'wild')], pending: { kind: 'colour', seat: 0 } });
  for (const level of LEVELS) {
    const a = botAction(viewFor(s, 0, 0), level, newMemory(2), rng());
    assert.ok(a && a.t === 'name' && COLOURS.includes(a.colour), level);
    assert.ok(apply(s, a, 0).ok, level);
  }
  assert.deepEqual(botAction(viewFor(s, 0, 0), 'normal', newMemory(2), rng()), { t: 'name', seat: 0, colour: 'blue' });
});

test('no bot bluffs a Wild Draw Two or a Wild Draw Colour (Z4)', () => {
  const light = build({ config: T, hands: [[tcard(null, 'wild2'), tcard('red', '3'), tcard('blue', '3')], [tcard('green', '4')]], discard: [tcard('red', '5')] });
  const dark = build({ config: T, side: 'dark', hands: [[tcard(null, 'wildColour', 0, 'dark'), tcard('red', '3', 0, 'dark'), tcard('blue', '3', 0, 'dark')], [tcard('green', '4', 0, 'dark')]], discard: [tcard('red', '5', 0, 'dark')] });
  for (const s of [light, dark]) for (const level of LEVELS) for (let i = 0; i < 20; i++) {
    const a = botAction(viewFor(s, 0, 0), level, newMemory(2), makeRng([i, 1, 1, 1]));
    assert.ok(a && !(a.t === 'play' && a.cardId === s.hands[0][0].id), level);
  }
});

test('hard plays a Flip when the next player\'s faces down are a weak hand (A7)', () => {
  const flip = tcard('red', 'flip'), r3 = tcard('red', '3');
  const weak = [under(tcard('green', '4'), { colour: 'red', face: '2' }), under(tcard('yellow', '6'), { colour: 'blue', face: '5' })];
  const strong = [under(tcard('green', '4'), { colour: null, face: 'wildColour' }), under(tcard('yellow', '6'), { colour: 'blue', face: 'draw5' })];
  const play = (next: Card[]) => botAction(viewFor(build({ config: T, hands: [[r3, flip, tcard('blue', '9')], next], discard: [tcard('red', '5')] }), 0, 0), 'hard', newMemory(2), rng());
  assert.deepEqual(play(weak), { t: 'play', seat: 0, cardId: flip.id });
  assert.deepEqual(play(strong), { t: 'play', seat: 0, cardId: r3.id });
});
