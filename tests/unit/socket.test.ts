import assert from 'node:assert/strict';
import test from 'node:test';
import { BACKOFF_MS, connect, seatKey } from '../../src/web/net/socket.ts';
import type { ServerMsg } from '../../src/shared/protocol.ts';

class FakeSocket {
  static all: FakeSocket[] = [];
  readyState = 0;
  sent: string[] = [];
  onopen: (() => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  onmessage: ((e: { data: string }) => void) | null = null;
  url: string;
  constructor(url: string) { this.url = url; FakeSocket.all.push(this); }
  send(s: string) { if (this.readyState !== 1) throw new Error('not open'); this.sent.push(s); }
  close() { if (this.readyState === 3) return; this.readyState = 3; this.onclose?.(); }
  // test helpers
  open() { this.readyState = 1; this.onopen?.(); }
  receive(m: ServerMsg) { this.onmessage?.({ data: JSON.stringify(m) }); }
  drop() { this.readyState = 3; this.onclose?.(); }
  msgs() { return this.sent.map((s) => JSON.parse(s)); }
}

class Timers {
  now = 0;
  list: { at: number; fn: () => void; id: number }[] = [];
  seq = 0;
  set = (fn: () => void, ms: number) => { const id = ++this.seq; this.list.push({ at: this.now + ms, fn, id }); return id; };
  clear = (id: unknown) => { this.list = this.list.filter((t) => t.id !== id); };
  advance(ms: number) {
    const end = this.now + ms;
    for (;;) {
      const t = this.list.filter((x) => x.at <= end).sort((a, b) => a.at - b.at || a.id - b.id)[0];
      if (!t) break;
      this.list = this.list.filter((x) => x.id !== t.id);
      this.now = t.at;
      t.fn();
    }
    this.now = end;
  }
}

function setup() {
  FakeSocket.all = [];
  const store = new Map<string, string>();
  const storage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } };
  const timers = new Timers();
  const conn = connect('ws://x/ws', { WebSocket: FakeSocket as unknown as typeof WebSocket, storage, setTimeout: timers.set, clearTimeout: timers.clear });
  return { conn, store, timers, last: () => FakeSocket.all[FakeSocket.all.length - 1] };
}

const ROOM = (token: string | null): ServerMsg => ({
  m: 'room', room: { code: 'ABCD', you: 1, token, host: 0, seats: [], watchers: [], settings: { config: {} as never, style: 'neon', faces: 'colour' }, locked: false, stage: 'lobby' },
});

test('reconnects and rejoins with the saved token', () => {
  const { conn, store, timers, last } = setup();
  assert.equal(conn.status, 'connecting');
  conn.send({ m: 'join', code: 'ABCD', name: 'Asha' });   // queued until open
  last().open();
  assert.equal(conn.status, 'open');
  assert.deepEqual(last().msgs(), [{ m: 'join', code: 'ABCD', name: 'Asha' }]);
  const got: ServerMsg[] = [];
  conn.on((m) => got.push(m));
  last().receive(ROOM('tok-1'));
  assert.equal(got.length, 1);
  assert.equal(store.get(seatKey('ABCD')), 'tok-1');
  last().receive(ROOM(null));   // a reattach does not repeat the token; the saved one stays
  assert.equal(store.get(seatKey('ABCD')), 'tok-1');
  const first = last();
  first.drop();
  assert.equal(conn.status, 'reconnecting');
  timers.advance(BACKOFF_MS[0] - 1);
  assert.equal(FakeSocket.all.length, 1);
  timers.advance(1);
  assert.equal(FakeSocket.all.length, 2);
  last().open();
  assert.deepEqual(last().msgs(), [{ m: 'join', code: 'ABCD', name: 'Asha', token: 'tok-1' }]);
  assert.equal(conn.status, 'open');
  // A room that is gone forgets the seat and stops rejoining.
  last().receive({ m: 'closed', reason: 'ended' });
  assert.equal(store.get(seatKey('ABCD')), undefined);
  last().drop();
  timers.advance(BACKOFF_MS[0]);
  last().open();
  assert.deepEqual(last().msgs(), []);
  conn.close();
});

test('backoff caps at 8 s', () => {
  const { conn, timers, last } = setup();
  assert.deepEqual(BACKOFF_MS, [500, 1000, 2000, 4000, 8000]);
  last().open();
  const waits: number[] = [];
  for (let i = 0; i < 7; i++) {
    const n = FakeSocket.all.length;
    last().drop();
    const t0 = timers.now;
    while (FakeSocket.all.length === n) timers.advance(100);
    waits.push(timers.now - t0);
  }
  assert.deepEqual(waits, [500, 1000, 2000, 4000, 8000, 8000, 8000]);
  // A good connection resets the backoff.
  last().open();
  const n = FakeSocket.all.length;
  last().drop();
  timers.advance(500);
  assert.equal(FakeSocket.all.length, n + 1);
  conn.close();
});

test('a silent connection is dropped and reopened', () => {
  const { conn, timers, last } = setup();
  last().open();
  timers.advance(25_000);
  assert.deepEqual(last().msgs().at(-1), { m: 'ping' });
  timers.advance(10_000);
  assert.equal(conn.status, 'reconnecting');
  conn.close();
  const n = FakeSocket.all.length;
  timers.advance(60_000);
  assert.equal(FakeSocket.all.length, n);
});

test('create tapped before the socket opens goes out once, with no empty join in front of it', () => {
  const { conn, last } = setup();
  conn.send({ m: 'create', name: 'Asha' });
  last().open();
  assert.deepEqual(last().msgs().map((m) => m.m), ['create']);
});
