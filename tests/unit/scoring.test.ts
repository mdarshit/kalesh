import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build, card, must } from './helpers.ts';

const blue5 = card('blue', '5'), blue3 = card('blue', '3'), red7 = card('red', '7'), red9 = card('red', '9');
const wild = card(null, 'wild'), red0 = card('red', '0'), yellow4 = card('yellow', '4'), yellow8 = card('yellow', '8');

test('last card draw2 still makes the next player draw before scoring (E1)', () => {
  const blueD2 = card('blue', 'draw2');
  const s = build({ hands: [[blueD2], [blue3]], discard: [blue5], deckTop: [yellow8, yellow4] });
  const r = must(s, { t: 'play', seat: 0, cardId: blueD2.id });
  assert.equal(r.state.hands[1].length, 3);
  assert.equal(r.state.phase, 'round_over');
  assert.deepEqual(r.state.winners, [0]);
  const over = r.events.find((e) => e.e === 'round_over');
  assert.ok(over && over.e === 'round_over' && over.points[0] === 15);
});

test('standard scoring: winner scores the other hands (E2)', () => {
  const s = build({ hands: [[blue3], [red7, wild]], discard: [blue5] });
  const r = must(s, { t: 'play', seat: 0, cardId: blue3.id });
  assert.deepEqual(r.state.scores, [57, 0]);
  assert.equal(r.state.phase, 'round_over');
});

test('standard scoring: 500 ends the game (E2)', () => {
  const s = { ...build({ hands: [[blue3], [red7, wild]], discard: [blue5] }), scores: [450, 300] };
  const r = must(s, { t: 'play', seat: 0, cardId: blue3.id });
  assert.equal(r.state.phase, 'game_over');
  assert.deepEqual(r.state.winners, [0]);
  assert.ok(r.events.some((e) => e.e === 'game_over'));
});

test('lowest scoring: everyone adds their own hand; at 500 the lowest total wins, ties share (E2)', () => {
  const s = { ...build({ hands: [[blue3], [red9, card('blue', '3', 1)], [red0]], discard: [blue5], config: { scoring: 'lowest' as const } }), scores: [100, 495, 100] };
  const r = must(s, { t: 'play', seat: 0, cardId: blue3.id });
  assert.deepEqual(r.state.scores, [100, 507, 100]);
  assert.equal(r.state.phase, 'game_over');
  assert.deepEqual(r.state.winners, [0, 2]);
});

test('single round ends the game after one round (E5)', () => {
  const s = build({ hands: [[blue3], [red7]], discard: [blue5], config: { scoring: 'single_round' } });
  const r = must(s, { t: 'play', seat: 0, cardId: blue3.id });
  assert.equal(r.state.phase, 'game_over');
  assert.deepEqual(r.state.winners, [0]);
});

test('nothing is accepted after the round ends', async () => {
  const { apply } = await import('../../src/game/apply.ts');
  const s = build({ hands: [[blue3], [red7]], discard: [blue5] });
  const done = must(s, { t: 'play', seat: 0, cardId: blue3.id }).state;
  assert.deepEqual(apply(done, { t: 'draw', seat: 1 }, 1000), { ok: false, error: 'game_over' });
});

test('Two Sides scores the side up at the end (E3)', async () => {
  const { newGame } = await import('../../src/game/setup.ts');
  const { scoreRound } = await import('../../src/game/scoring.ts');
  const { DEFAULT_CONFIG } = await import('../../src/game/types.ts');
  const { state } = newGame({ players: 2, config: { ...DEFAULT_CONFIG, deck: 'twosides' }, rng: [5, 6, 7, 8], now: 0 });
  const f = (id: number, colour: 'red' | null, face: string) => ({ id, colour, face }) as never;
  const lightUp = { ...state, hands: [[], [f(1, 'red', 'skip'), f(2, null, 'wild2'), f(3, 'red', '4')]] };
  assert.equal(scoreRound(lightUp, [0]).points[0], 20 + 50 + 4);
  const darkUp = { ...state, side: 'dark' as const, hands: [[], [f(1, 'red', 'skipAll'), f(2, null, 'wildColour'), f(3, 'red', 'draw5')]] };
  assert.equal(scoreRound(darkUp, [0]).points[0], 30 + 60 + 20);
});
