import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newDeck, cardPoints, isNumber, isWild, drawValue } from '../../src/game/cards.ts';
import { COLOURS } from '../../src/game/types.ts';
import type { Card } from '../../src/game/types.ts';
import { makeRng, seedFrom } from '../../src/game/rng.ts';

test('classic deck has 108 cards (D1)', () => {
  const d = newDeck();
  assert.equal(d.length, 108);
  assert.deepEqual(d.map((c) => c.id), [...Array(108).keys()]);
  for (const col of COLOURS) {
    const mine = d.filter((c) => c.colour === col);
    assert.equal(mine.length, 25);
    assert.equal(mine.filter((c) => c.face === '0').length, 1);
    assert.equal(mine.filter((c) => c.face === '7').length, 2);
    assert.equal(mine.filter((c) => c.face === 'skip').length, 2);
    assert.equal(mine.filter((c) => c.face === 'reverse').length, 2);
    assert.equal(mine.filter((c) => c.face === 'draw2').length, 2);
  }
  assert.equal(d.filter((c) => c.face === 'wild' && c.colour === null).length, 4);
  assert.equal(d.filter((c) => c.face === 'wild4' && c.colour === null).length, 4);
});

test('card points (E2)', () => {
  const d = newDeck(), by = (f: string) => d.find((c) => c.face === f)!;
  assert.deepEqual(['7', 'skip', 'reverse', 'draw2', 'wild', 'wild4'].map((f) => cardPoints(by(f))), [7, 20, 20, 20, 50, 50]);
});

test('card kinds', () => {
  const d = newDeck(), by = (f: string) => d.find((c) => c.face === f)!;
  assert.deepEqual([isNumber(by('0')), isNumber(by('skip')), isWild(by('wild4')), isWild(by('draw2'))], [true, false, true, false]);
  assert.deepEqual([drawValue(by('draw2')), drawValue(by('wild4')), drawValue(by('9'))], [2, 4, 0]);
});

test('brutal deck has 168 cards (D3)', () => {
  const d = newDeck('brutal');
  assert.equal(d.length, 168);
  assert.deepEqual(d.map((c) => c.id), [...Array(168).keys()]);
  const per: Record<string, number> = { draw2: 3, draw4: 2, skip: 3, skipAll: 2, reverse: 3, discardAll: 3 };
  for (const n of '0123456789') per[n] = 2;
  for (const col of COLOURS) {
    const mine = d.filter((c) => c.colour === col);
    assert.equal(mine.length, 36);
    for (const [face, n] of Object.entries(per)) assert.equal(mine.filter((c) => c.face === face).length, n, `${col} ${face}`);
  }
  for (const [face, n] of [['wildRev4', 8], ['wild6', 4], ['wild10', 4], ['roulette', 8]] as const) {
    assert.equal(d.filter((c) => c.face === face && c.colour === null).length, n, face);
  }
});

test('Brutal card values: draw values (B1) and points (E4)', () => {
  const d = newDeck('brutal'), by = (f: string) => d.find((c) => c.face === f)!;
  const faces = ['7', 'draw2', 'draw4', 'skipAll', 'discardAll', 'wildRev4', 'wild6', 'wild10', 'roulette'];
  assert.deepEqual(faces.map((f) => drawValue(by(f))), [0, 2, 4, 0, 0, 4, 6, 10, 0]);
  assert.deepEqual(faces.map((f) => cardPoints(by(f))), [7, 20, 20, 20, 20, 50, 50, 50, 50]);
  assert.deepEqual(faces.map((f) => isWild(by(f))), [false, false, false, false, false, true, true, true, true]);
});

test('two sides deck: 112 cards, each face count per side (D2)', () => {
  const d = newDeck('twosides', makeRng(seedFrom(1)));
  assert.equal(d.length, 112);
  assert.deepEqual(d.map((c) => c.id), [...Array(112).keys()]);
  const light: Record<string, number> = { draw1: 2, reverse: 2, skip: 2, flip: 2 };
  const dark: Record<string, number> = { draw5: 2, reverse: 2, skipAll: 2, flip: 2 };
  for (const n of '123456789') { light[n] = 2; dark[n] = 2; }
  const sides = [
    ['light', d.map((c) => ({ colour: c.colour, face: c.face })), light, [['wild', 4], ['wild2', 4]]],
    ['dark', d.map((c) => c.other!), dark, [['wild', 4], ['wildColour', 4]]],
  ] as const;
  for (const [side, faces, per, wilds] of sides) {
    for (const col of COLOURS) {
      const mine = faces.filter((f) => f.colour === col);
      assert.equal(mine.length, 26, `${side} ${col}`);
      for (const [face, n] of Object.entries(per)) assert.equal(mine.filter((f) => f.face === face).length, n, `${side} ${col} ${face}`);
    }
    for (const [face, n] of wilds) assert.equal(faces.filter((f) => f.face === face && f.colour === null).length, n, `${side} ${face}`);
  }
});

test('light and dark faces are paired by the seed (D2)', () => {
  const pairs = (d: Card[]) => d.map((c) => `${c.colour}${c.face}/${c.other!.colour}${c.other!.face}`);
  const a = newDeck('twosides', makeRng(seedFrom(1))), b = newDeck('twosides', makeRng(seedFrom(1))), c = newDeck('twosides', makeRng(seedFrom(2)));
  assert.deepEqual(pairs(a), pairs(b));
  assert.notDeepEqual(pairs(a), pairs(c));
});

test('Two Sides card ids say nothing about either face (F2)', () => {
  // Ids reach the screens; with a fixed id order a player could look up the face down of their own cards.
  const light = (d: Card[]) => d.map((c) => `${c.colour}${c.face}`);
  assert.notDeepEqual(light(newDeck('twosides', makeRng(seedFrom(1)))), light(newDeck('twosides', makeRng(seedFrom(2)))));
});

test('Two Sides values: draw values (H1) and points by the face up (E3)', () => {
  const f = (face: string, colour: string | null = 'red') => ({ id: 0, colour, face }) as Card;
  assert.deepEqual(['draw1', 'wild2', 'draw5', 'wildColour', 'flip'].map((x) => drawValue(f(x))), [1, 2, 5, 0, 0]);
  const light = [f('7'), f('draw1'), f('reverse'), f('skip'), f('flip'), f('wild', null), f('wild2', null)];
  const dark = [f('7'), f('draw5'), f('reverse'), f('skipAll'), f('flip'), f('wild', null), f('wildColour', null)];
  assert.deepEqual(light.map((c) => cardPoints(c, 'twosides')), [7, 10, 20, 20, 20, 40, 50]);
  assert.deepEqual(dark.map((c) => cardPoints(c, 'twosides')), [7, 20, 20, 30, 20, 40, 60]);
  assert.equal(cardPoints(f('wild', null), 'classic'), 50);
  assert.equal(cardPoints(f('skipAll'), 'brutal'), 20);
  assert.ok(isWild(f('wildColour', null)) && isWild(f('wild2', null)) && !isWild(f('flip')));
});
