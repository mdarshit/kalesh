import assert from 'node:assert/strict';
import test from 'node:test';
import { createRoomStore } from '../../src/web/net/store.ts';
import type { Connection, Status } from '../../src/web/net/socket.ts';
import type { ClientMsg, ServerMsg } from '../../src/shared/protocol.ts';
import { DEFAULT_SETTINGS } from '../../src/shared/protocol.ts';

function fakeConn() {
  const subs = new Set<(m: ServerMsg) => void>();
  const sent: ClientMsg[] = [];
  const conn: Connection = {
    status: 'open' as Status, send: (m) => { sent.push(m); }, on: (f) => { subs.add(f); return () => subs.delete(f); }, onStatus: () => () => {}, forget: () => {}, close: () => {},
  };
  return { conn, sent, push: (m: ServerMsg) => { for (const f of subs) f(m); } };
}
const seat = (name: string) => ({ name, kind: 'human' as const, level: null, connected: true, away: false });

test('log lines name you as You and keep the last round points', () => {
  const f = fakeConn();
  const store = createRoomStore(f.conn);
  f.push({ m: 'room', room: { code: 'ABCD', you: 1, token: null, host: 0, seats: [seat('Asha'), seat('Ravi')], watchers: [], settings: DEFAULT_SETTINGS, locked: false, stage: 'playing' } });
  const view = {} as never;
  f.push({ m: 'state', view, events: [{ e: 'played', seat: 0, card: { id: 3, colour: 'red', face: '5' }, colour: 'red', jumpIn: false }, { e: 'drew', seat: 1, count: 1, reason: 'draw' }] });
  assert.deepEqual(store.get().log, ['Asha played Red 5', 'You drew a card']);
  f.push({ m: 'state', view, events: [{ e: 'round_over', winners: [1], points: [0, 33], scores: [0, 33] }] });
  assert.deepEqual(store.get().lastRound, { winners: [1], points: [0, 33] });
  f.push({ m: 'state', view, events: [{ e: 'dealt', dealer: 1, counts: [7, 7] }] });
  assert.equal(store.get().lastRound, null);
  f.push({ m: 'error', code: 'not_your_turn' });
  assert.equal(store.get().error, 'not_your_turn');
  store.clearError();
  assert.equal(store.get().error, null);
  f.push({ m: 'closed', reason: 'ended' });
  assert.equal(store.get().room, null);
  assert.equal(store.get().closed, 'ended');
});

test('a room that is gone when you come back shows as closed, not a frozen table', () => {
  const f = fakeConn();
  const store = createRoomStore(f.conn);
  f.push({ m: 'room', room: { code: 'ABCD', you: 1, token: null, host: 0, seats: [seat('Asha'), seat('Ravi')], watchers: [], settings: DEFAULT_SETTINGS, locked: false, stage: 'playing' } });
  f.push({ m: 'error', code: 'no_room' });
  assert.equal(store.get().room, null);
  assert.equal(store.get().closed, 'expired');
});

test('creating a room forgets the old one first, so Create never jumps back to it', () => {
  const f = fakeConn();
  const store = createRoomStore(f.conn);
  f.push({ m: 'room', room: { code: 'ABCD', you: 0, token: null, host: 0, seats: [seat('Asha')], watchers: [], settings: DEFAULT_SETTINGS, locked: false, stage: 'lobby' } });
  store.create('Asha');
  assert.equal(store.get().room, null);
  assert.deepEqual(f.sent[f.sent.length - 1], { m: 'create', name: 'Asha' });
});
