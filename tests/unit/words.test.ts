import assert from 'node:assert/strict';
import test from 'node:test';
import { cardLabel, cardName, describe } from '../../src/web/table/words.ts';

const names = ['You', 'Pinky', 'Golu'];

test('card names use Red, Yellow, Green, Blue', () => {
  assert.equal(cardName({ id: 1, colour: 'green', face: '7' }), 'Green 7');
  assert.equal(cardName({ id: 2, colour: 'red', face: 'skip' }), 'Red Skip');
  assert.equal(cardName({ id: 3, colour: 'blue', face: 'reverse' }), 'Blue Reverse');
  assert.equal(cardName({ id: 4, colour: 'yellow', face: 'draw2' }), 'Yellow +2');
  assert.equal(cardName({ id: 5, colour: null, face: 'wild' }), 'Wild');
  assert.equal(cardName({ id: 6, colour: null, face: 'wild4' }, 'red'), 'Wild +4, Red');
  assert.equal(cardLabel({ id: 1, colour: 'green', face: '7' }, true), 'Green 7, playable');
  assert.equal(cardLabel({ id: 1, colour: 'green', face: '7' }, false), 'Green 7');
});

test('events read as short log lines', () => {
  const g = (e: Parameters<typeof describe>[0]) => describe(e, names);
  assert.equal(g({ e: 'played', seat: 1, card: { id: 1, colour: 'green', face: '7' }, colour: 'green', jumpIn: false }), 'Pinky played Green 7');
  assert.equal(g({ e: 'played', seat: 0, card: { id: 9, colour: null, face: 'wild' }, colour: 'blue', jumpIn: false }), 'You played Wild, Blue');
  assert.equal(g({ e: 'played', seat: 2, card: { id: 1, colour: 'green', face: '7' }, colour: 'green', jumpIn: true }), 'Golu jumped in with Green 7');
  assert.equal(g({ e: 'drew', seat: 2, count: 1, reason: 'draw' }), 'Golu drew a card');
  assert.equal(g({ e: 'drew', seat: 0, count: 4, reason: 'stack' }), 'You picked up 4');
  assert.equal(g({ e: 'drew', seat: 1, count: 2, reason: 'caught' }), 'Pinky drew 2');
  assert.equal(g({ e: 'skipped', seat: 0 }), 'You were skipped');
  assert.equal(g({ e: 'skipped', seat: 1 }), 'Pinky was skipped');
  assert.equal(g({ e: 'kalesh', seat: 2 }), 'Golu: Kalesh!');
  assert.equal(g({ e: 'caught', seat: 1, by: 0 }), 'You caught Pinky');
  assert.equal(g({ e: 'swapped', a: 1, b: 2 }), 'Pinky swapped hands with Golu');
  assert.equal(g({ e: 'away', seat: 0, away: true }), 'You are away');
  assert.equal(g({ e: 'away', seat: 1, away: false }), 'Pinky is back');
  assert.equal(g({ e: 'round_over', winners: [1], points: [0, 40, 0], scores: [0, 40, 0] }), 'Pinky won the round');
  assert.equal(g({ e: 'round_over', winners: [0, 2], points: [10, 0, 10], scores: [10, 0, 10] }), 'You and Golu won the round');
  assert.equal(g({ e: 'game_over', winners: [0] }), 'You won the game');
  assert.equal(g({ e: 'reshuffled' }), 'Deck reshuffled');
  assert.equal(g({ e: 'dealt', dealer: 1, counts: [7, 7, 7] }), 'Pinky dealt');
});

test('Brutal cards and events read as plain words', () => {
  const faces = ['draw4', 'skipAll', 'discardAll'] as const;
  assert.deepEqual(faces.map((face) => cardName({ id: 1, colour: 'red', face })), ['Red +4', 'Red Skip Everyone', 'Red Discard All']);
  const wilds = ['wildRev4', 'wild6', 'wild10', 'roulette'] as const;
  assert.deepEqual(wilds.map((face) => cardName({ id: 1, colour: null, face })), ['Wild Reverse +4', 'Wild +6', 'Wild +10', 'Colour Roulette']);
  const g = (e: Parameters<typeof describe>[0]) => describe(e, names);
  assert.equal(g({ e: 'knocked_out', seat: 1 }), 'Pinky is out of this round');
  assert.equal(g({ e: 'knocked_out', seat: 0 }), 'You are out of this round');
  assert.equal(g({ e: 'skipped_all', seat: 2 }), 'Everyone skipped: Golu plays again');
  assert.equal(g({ e: 'skipped_all', seat: 0 }), 'Everyone skipped: you play again');
  const red = (id: number) => ({ id, colour: 'red' as const, face: '5' as const });
  assert.equal(g({ e: 'discarded', seat: 1, cards: [red(1), red(2), red(3)] }), 'Pinky put down 3 more red cards');
  assert.equal(g({ e: 'discarded', seat: 0, cards: [red(1)] }), 'You put down 1 more red card');
  assert.equal(g({ e: 'played', seat: 1, card: { id: 9, colour: null, face: 'roulette' }, colour: 'red', jumpIn: false }), 'Pinky played Colour Roulette');
  assert.equal(g({ e: 'roulette', seat: 2, colour: 'blue', cards: [red(1), { id: 4, colour: 'blue', face: '5' }] }), 'Golu named Blue and turned over 2 cards');
  assert.equal(g({ e: 'roulette', seat: 0, colour: 'green', cards: [{ id: 4, colour: 'green', face: '5' }] }), 'You named Green and turned over 1 card');
});
