import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apply } from '../../src/game/apply.ts';
import { viewFor } from '../../src/game/view.ts';
import { build, card, must } from './helpers.ts';

const red5 = card('red', '5'), red9 = card('red', '9'), red7 = card('red', '7'), blue3 = card('blue', '3'), blue9 = card('blue', '9');
const green2 = card('green', '2'), yellow4 = card('yellow', '4'), yellow8 = card('yellow', '8');

const three = (config = {}) => build({ hands: [[red9, blue3], [blue9, green2], [yellow4, yellow8]], discard: [red5], config, deckTop: [card('green', '1')] });

test('call with 2 cards counts only when the turn ends with 1 (K1)', () => {
  let s = must(three(), { t: 'kalesh', seat: 0 }).state;
  assert.equal(s.called[0], true);
  s = must(s, { t: 'play', seat: 0, cardId: red9.id }).state;
  assert.deepEqual(s.catchable, []);
  assert.deepEqual(apply(s, { t: 'catch', seat: 2, target: 0 }, 1000), { ok: false, error: 'not_allowed' });
  const drew = must(must(three(), { t: 'kalesh', seat: 0 }).state, { t: 'draw', seat: 0 }).state;
  assert.equal(drew.called[0], false);
});

test('calling is refused without 2 cards on your turn', () => {
  assert.deepEqual(apply(three(), { t: 'kalesh', seat: 1 }, 1000), { ok: false, error: 'not_allowed' });
});

test('uncalled last card: any other player can catch until the next player acts (K2)', () => {
  const s = must(three(), { t: 'play', seat: 0, cardId: red9.id }).state;
  assert.deepEqual(viewFor(s, 2, 1000).catchable, [0]);
  const r = must(s, { t: 'catch', seat: 2, target: 0 });
  assert.equal(r.state.hands[0].length, 3);
  assert.equal(r.state.turn, 1);
  assert.ok(r.events.some((e) => e.e === 'caught' && e.seat === 0 && e.by === 2));
  assert.ok(r.events.some((e) => e.e === 'drew' && e.reason === 'caught' && e.count === 2));
  assert.deepEqual(apply(s, { t: 'catch', seat: 0, target: 0 }, 1000), { ok: false, error: 'not_allowed' });
});

test('catch after the next player acts is refused (K2)', () => {
  let s = must(three(), { t: 'play', seat: 0, cardId: red9.id }).state;
  s = must(s, { t: 'draw', seat: 1 }).state;
  assert.deepEqual(apply(s, { t: 'catch', seat: 2, target: 0 }, 1000), { ok: false, error: 'not_allowed' });
});

test('right after dropping to 1 the player may still call (K1)', () => {
  let s = must(three(), { t: 'play', seat: 0, cardId: red9.id }).state;
  s = must(s, { t: 'kalesh', seat: 0 }).state;
  assert.deepEqual(s.catchable, []);
});

test('catch grace allows 3 more seconds (K3)', () => {
  let s = must(three({ catchGrace: true }), { t: 'play', seat: 0, cardId: red9.id }, 1000).state;
  s = must(s, { t: 'draw', seat: 1 }, 2000).state;
  assert.equal(apply(s, { t: 'catch', seat: 2, target: 0 }, 4999).ok, true);
  assert.deepEqual(apply(s, { t: 'catch', seat: 2, target: 0 }, 5001), { ok: false, error: 'not_allowed' });
});

test('auto_draw2: ending a turn on one uncalled card draws 2 at once', () => {
  const r = must(three({ missedCall: 'auto_draw2' }), { t: 'play', seat: 0, cardId: red9.id });
  assert.equal(r.state.hands[0].length, 3);
  assert.ok(r.events.some((e) => e.e === 'drew' && e.reason === 'missed_call'));
  const called = must(must(three({ missedCall: 'auto_draw2' }), { t: 'kalesh', seat: 0 }).state, { t: 'play', seat: 0, cardId: red9.id });
  assert.equal(called.state.hands[0].length, 1);
});

test('a 7 swap that leaves one card needs a call too (K4)', () => {
  const s = build({ hands: [[red7, blue3], [blue9, green2], [yellow4, yellow8, green2]].map((h, i) => (i === 2 ? [yellow4, yellow8, card('green', '2', 1)] : h)), discard: [red5], config: { sevenZero: true } });
  const r = must(s, { t: 'play', seat: 0, cardId: red7.id, target: 2 });
  assert.deepEqual(r.state.hands[2], [blue3]);
  assert.deepEqual(viewFor(r.state, 1, 1000).catchable, [2]);
});
