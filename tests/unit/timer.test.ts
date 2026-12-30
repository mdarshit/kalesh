import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apply } from '../../src/game/apply.ts';
import { build, card, must } from './helpers.ts';

const red5 = card('red', '5'), red7 = card('red', '7'), blue3 = card('blue', '3'), blue9 = card('blue', '9'), green2 = card('green', '2');
const yellow4 = card('yellow', '4'), wild = card(null, 'wild');

test('timeout before the deadline is refused', () => {
  const s = build({ hands: [[blue9], [blue3]], discard: [red5] });
  assert.deepEqual(apply(s, { t: 'timeout', seat: 0 }, 29999), { ok: false, error: 'not_allowed' });
  assert.deepEqual(apply(s, { t: 'timeout', seat: 1 }, 30000), { ok: false, error: 'not_your_turn' });
});

test('timeout with nothing pending draws and passes, keeping a playable card (H8)', () => {
  const s = build({ hands: [[blue9], [blue3]], discard: [red5], deckTop: [red7] });
  const r = must(s, { t: 'timeout', seat: 0 }, 30000);
  assert.deepEqual([r.state.hands[0].length, r.state.turn, r.state.pending], [2, 1, null]);
});

test('timeout with force play plays the drawn card; a wild gets the colour held most (H8)', () => {
  const s = build({ hands: [[blue9, blue3, green2], [yellow4]], discard: [red5], deckTop: [wild], config: { forcePlay: true } });
  const r = must(s, { t: 'timeout', seat: 0 }, 30000);
  assert.equal(r.state.discard.at(-1)!.id, wild.id);
  assert.equal(r.state.colour, 'blue');
  assert.equal(r.state.turn, 1);
});

test('timeout during a stack draws the stack (H8)', () => {
  const redD2 = card('red', 'draw2');
  let s = build({ hands: [[redD2, blue3], [yellow4, green2]], discard: [red5], config: { stacking: 'same_card' } });
  s = must(s, { t: 'play', seat: 0, cardId: redD2.id }, 1000).state;
  const r = must(s, { t: 'timeout', seat: 1 }, s.deadline!);
  assert.equal(r.state.hands[1].length, 4);
});

test('two timeouts in a row make the seat away; back clears it (H8)', () => {
  let s = build({ hands: [[blue9, yellow4], [blue3, green2]], discard: [card('blue', '5')], deck: [] });
  s = must(s, { t: 'timeout', seat: 0 }, 30000).state;
  s = must(s, { t: 'play', seat: 1, cardId: blue3.id }, 31000).state;
  const r = must(s, { t: 'timeout', seat: 0 }, s.deadline!);
  assert.equal(r.state.away[0], true);
  assert.ok(r.events.some((e) => e.e === 'away' && e.seat === 0 && e.away));
  const back = must(r.state, { t: 'back', seat: 0 }, r.state.deadline! - 5000);
  assert.deepEqual([back.state.away[0], back.state.missed[0]], [false, 0]);
  assert.ok(back.events.some((e) => e.e === 'away' && !e.away));
});

test('a move made for an away seat by a bot does not bring it back', () => {
  const s = { ...build({ hands: [[blue9, yellow4], [blue3, green2]], discard: [card('blue', '5')] }), away: [true, false], missed: [2, 0] };
  const r = apply(s, { t: 'play', seat: 0, cardId: blue9.id }, 1000, { proxy: true });
  assert.ok(r.ok && r.state.away[0] && r.state.missed[0] === 2);
});

test('a fresh deadline starts when the turn moves on', () => {
  const s = build({ hands: [[blue9, yellow4], [blue3, green2]], discard: [card('blue', '5')] });
  assert.equal(must(s, { t: 'play', seat: 0, cardId: blue9.id }, 5000).state.deadline, 35000);
});
