import { test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { WebSocket } from 'ws';
import { startServer } from '../../src/server/app.ts';
import { openStore } from '../../src/server/store.ts';
import { Room } from '../../src/server/room.ts';
import type { ClientMsg, ServerMsg } from '../../src/shared/protocol.ts';
import { DEFAULT_SETTINGS } from '../../src/shared/protocol.ts';
import { FakeClock, Inbox } from './fakes.ts';
import { build, card } from './helpers.ts';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface Client { ws: WebSocket; msgs: ServerMsg[]; send(m: ClientMsg | Record<string, unknown>): void; wait<M extends ServerMsg>(pred: (m: ServerMsg) => m is M, from?: number, ms?: number): Promise<M>; waitAny(pred: (m: ServerMsg) => boolean, from?: number, ms?: number): Promise<ServerMsg> }

async function client(port: number, origin?: string): Promise<Client> {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws`, origin ? { origin } : {});
  const msgs: ServerMsg[] = [];
  ws.on('message', (d) => msgs.push(JSON.parse(d.toString())));
  await once(ws, 'open');
  const waitAny = async (pred: (m: ServerMsg) => boolean, from = 0, ms = 3000) => {
    const end = Date.now() + ms;
    for (;;) {
      const hit = msgs.slice(from).find(pred);
      if (hit) return hit;
      if (Date.now() > end) throw new Error('timed out waiting; last: ' + JSON.stringify(msgs.slice(-3)));
      await sleep(5);
    }
  };
  return { ws, msgs, send: (m) => ws.send(JSON.stringify(m)), waitAny, wait: waitAny as Client['wait'] };
}
const isRoom = (m: ServerMsg): m is Extract<ServerMsg, { m: 'room' }> => m.m === 'room';
const isState = (m: ServerMsg): m is Extract<ServerMsg, { m: 'state' }> => m.m === 'state';
const isError = (m: ServerMsg): m is Extract<ServerMsg, { m: 'error' }> => m.m === 'error';

function tmpDb() {
  const dir = mkdtempSync(join(tmpdir(), 'kalesh-test-'));
  return { path: join(dir, 'k.db'), done: () => rmSync(dir, { recursive: true, force: true }) };
}

async function pair(port: number) {
  const a = await client(port), b = await client(port);
  a.send({ m: 'create', name: 'Asha' });
  const ra = await a.wait(isRoom);
  b.send({ m: 'join', code: ra.room.code, name: 'Bunty' });
  const rb = await b.wait(isRoom);
  return { a, b, code: ra.room.code, ta: ra.room.token!, tb: rb.room.token! };
}

test('static files: hashed assets cached for good, fonts for an hour, page paths get index.html, nothing outside the web folder', async (t) => {
  const db = tmpDb();
  t.after(db.done);
  const web = join(db.path, '..', 'web');
  mkdirSync(join(web, 'assets'), { recursive: true });
  mkdirSync(join(web, 'fonts'));
  writeFileSync(join(web, 'index.html'), '<!doctype html><title>k</title>');
  writeFileSync(join(web, 'assets', 'index-abc.js'), 'console.log(1)');
  writeFileSync(join(web, 'fonts', 'inter-var.woff2'), 'woff');
  writeFileSync(join(db.path, '..', 'secret.txt'), 'no');
  const srv = await startServer({ port: 0, dbPath: db.path, webDir: web, origins: [] });
  t.after(() => srv.close());
  const at = (p: string) => fetch(`http://127.0.0.1:${srv.port}${p}`);
  const js = await at('/assets/index-abc.js');
  assert.equal(js.status, 200);
  assert.match(js.headers.get('cache-control')!, /immutable/);
  assert.match(js.headers.get('content-type')!, /javascript/);
  const font = await at('/fonts/inter-var.woff2');
  assert.equal(font.status, 200);
  assert.doesNotMatch(font.headers.get('cache-control')!, /immutable/);
  for (const p of ['/', '/r/ABCD', '/index.html']) {
    const r = await at(p);
    assert.equal(r.status, 200, p);
    assert.equal(r.headers.get('cache-control'), 'no-cache', p);
    assert.match(await r.text(), /<title>k<\/title>/, p);
    assert.match(r.headers.get('content-security-policy')!, /default-src 'self'/);
  }
  assert.equal((await at('/missing.js')).status, 404);
  for (const p of ['/../secret.txt', '/%2e%2e/secret.txt', '/assets/..%2f..%2fsecret.txt']) {
    const r = await at(p);
    assert.doesNotMatch(await r.text(), /^no$/, p);
  }
});

test('the worker that clears the old site\'s offline copy is always checked fresh', async (t) => {
  const db = tmpDb();
  t.after(db.done);
  const web = join(db.path, '..', 'web');
  mkdirSync(web, { recursive: true });
  writeFileSync(join(web, 'index.html'), '<!doctype html><title>k</title>');
  writeFileSync(join(web, 'sw.js'), 'self.registration.unregister()');
  const srv = await startServer({ port: 0, dbPath: db.path, webDir: web, origins: [] });
  t.after(() => srv.close());
  const r = await fetch(`http://127.0.0.1:${srv.port}/sw.js`);
  assert.equal(r.status, 200);
  assert.match(r.headers.get('content-type')!, /javascript/);
  assert.equal(r.headers.get('cache-control'), 'no-cache');
});

test('the shipped worker clears the old offline copy and steps aside', async () => {
  const sw = readFileSync(new URL('../../public/sw.js', import.meta.url), 'utf8');
  for (const call of ['skipWaiting()', 'caches.delete', 'registration.unregister()', '.navigate(']) assert.ok(sw.includes(call), call);
  assert.doesNotMatch(sw, /addEventListener\(['"]fetch/, 'it must never answer requests');
});

test('link previews: the home page shows the picture; a room link says join a room', async (t) => {
  const db = tmpDb();
  t.after(db.done);
  const web = join(db.path, '..', 'web');
  mkdirSync(web, { recursive: true });
  writeFileSync(join(web, 'index.html'), readFileSync(new URL('../../index.html', import.meta.url), 'utf8'));
  const srv = await startServer({ port: 0, dbPath: db.path, webDir: web, origins: [] });
  t.after(() => srv.close());
  const page = async (p: string) => (await fetch(`http://127.0.0.1:${srv.port}${p}`)).text();
  const tag = (html: string, key: string) => new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`).exec(html)?.[1];
  const home = await page('/');
  assert.equal(tag(home, 'og:title'), 'Kalesh');
  assert.equal(tag(home, 'og:image'), 'https://games.mdarshit.dev/og.png');
  assert.equal(tag(home, 'twitter:card'), 'summary_large_image');
  for (const p of ['/r/ABCD', '/r/abcd/']) {
    const room = await page(p);
    assert.equal(tag(room, 'og:title'), 'Join a Kalesh room', p);
    assert.equal(tag(room, 'og:description'), 'Tap to join. No install needed.', p);
    assert.equal(tag(room, 'description'), 'Tap to join. No install needed.', p);
    assert.equal(tag(room, 'og:image'), 'https://games.mdarshit.dev/og.png', p);
  }
  assert.equal(tag(await page('/solo'), 'og:title'), 'Kalesh');
});

test('healthz answers ok', async (t) => {
  const db = tmpDb();
  t.after(db.done);
  const srv = await startServer({ port: 0, dbPath: db.path, webDir: null, origins: [] });
  t.after(() => srv.close());
  const r = await fetch(`http://127.0.0.1:${srv.port}/healthz`);
  assert.deepEqual([r.status, await r.text()], [200, 'ok']);
});

test('version answers the running commit', async (t) => {
  for (const [version, expected] of [['abc123', 'abc123'], [undefined, 'dev']] as const) {
    const db = tmpDb();
    t.after(db.done);
    const srv = await startServer({ port: 0, dbPath: db.path, webDir: null, origins: [], version });
    t.after(() => srv.close());
    const r = await fetch(`http://127.0.0.1:${srv.port}/version`);
    assert.deepEqual([r.status, await r.text(), r.headers.get('cache-control')], [200, expected, 'no-store']);
  }
});

test('two clients create and join, then play a move', async (t) => {
  const db = tmpDb();
  t.after(db.done);
  const srv = await startServer({ port: 0, dbPath: db.path, webDir: null, origins: [] });
  t.after(() => srv.close());
  const { a, b } = await pair(srv.port);
  a.send({ m: 'host', op: { op: 'start' } });
  const sa = await a.wait(isState), sb = await b.wait(isState);
  assert.deepEqual([sa.view.you, sb.view.you], [0, 1]);
  const mover = sa.view.turn === 0 ? a : b;
  const marks = [a.msgs.length, b.msgs.length];
  mover.send({ m: 'act', action: { t: 'draw', seat: 0 } });
  for (const [c, from] of [[a, marks[0]], [b, marks[1]]] as const) {
    const s = await c.wait(isState, from);
    assert.ok(s.events.some((e) => e.e === 'drew'));
  }
});

test('reconnect keeps the seat', async (t) => {
  const db = tmpDb();
  t.after(db.done);
  const srv = await startServer({ port: 0, dbPath: db.path, webDir: null, origins: [] });
  t.after(() => srv.close());
  const { a, b, code, tb } = await pair(srv.port);
  a.send({ m: 'host', op: { op: 'start' } });
  const hand = (await b.wait(isState)).view.hand;
  b.ws.close();
  await sleep(50);
  const b2 = await client(srv.port);
  b2.send({ m: 'join', code, name: 'whatever', token: tb });
  const r = await b2.wait(isRoom);
  const s = await b2.wait(isState);
  assert.deepEqual([r.room.you, r.room.seats.length, s.view.you], [1, 2, 1]);
  assert.deepEqual(s.view.hand, hand);
});

/** A saved room with three humans whose plain tokens we know, and a game set up by hand. */
function savedRoom(dbPath: string, game: ReturnType<typeof build>, config = {}) {
  const clock = new FakeClock(), inbox = new Inbox();
  const room = new Room({ code: 'RACE', now: Date.now(), send: inbox.send, schedule: clock });
  ['Asha', 'Bunty', 'Chintu'].forEach((n, i) => room.join({ id: `c${i}` }, n, undefined, 0));
  const settings = { ...DEFAULT_SETTINGS, config: { ...DEFAULT_SETTINGS.config, ...config } };
  room.host({ id: 'c0' }, { op: 'settings', settings }, 0);
  room.host({ id: 'c0' }, { op: 'start' }, 0);
  const snap = room.toJSON();
  snap.game = { ...game, config: settings.config, deadline: null };
  snap.lastSeen = Date.now();
  const store = openStore(dbPath);
  store.save('RACE', snap, Date.now());
  store.close();
  return [0, 1, 2].map((i) => (inbox.all(`c${i}`).find((m) => m.m === 'room' && m.room.token) as Extract<ServerMsg, { m: 'room' }>).room.token!);
}

test('racing moves: a play and a jump-in in the same tick, or a double tap, apply exactly once', async (t) => {
  const db = tmpDb();
  t.after(db.done);
  const red5 = card('red', '5'), red5b = card('red', '5', 1), blue5 = card('blue', '5'), green2 = card('green', '2');
  const game = build({ hands: [[blue5, green2, card('yellow', '1')], [card('blue', '9'), card('green', '9')], [red5b, card('yellow', '7')]], discard: [red5], config: { jumpIn: true, turnSeconds: 0 } });
  const tokens = savedRoom(db.path, game, { jumpIn: true, turnSeconds: 0 });
  const srv = await startServer({ port: 0, dbPath: db.path, webDir: null, origins: [] });
  t.after(() => srv.close());
  const cs = await Promise.all([0, 1, 2].map(() => client(srv.port)));
  for (let i = 0; i < 3; i++) { cs[i].send({ m: 'join', code: 'RACE', name: 'x', token: tokens[i] }); await cs[i].wait(isState); }
  const mark = cs[1].msgs.length;
  cs[0].send({ m: 'act', action: { t: 'play', seat: 0, cardId: blue5.id } });
  cs[2].send({ m: 'act', action: { t: 'play', seat: 2, cardId: red5b.id } });
  cs[0].send({ m: 'act', action: { t: 'play', seat: 0, cardId: blue5.id } });
  await sleep(300);
  const played = cs[1].msgs.slice(mark).filter(isState).flatMap((s) => s.events).filter((e) => e.e === 'played');
  assert.equal(played.length, 1);
  const last = cs[1].msgs.filter(isState).at(-1)!.view;
  assert.equal(last.counts.reduce<number>((x, y) => x + (y ?? 0), 0) + last.deckCount + 1 <= 108, true);
});

test('restart resumes the game, and the turn timer still fires', async (t) => {
  const db = tmpDb();
  t.after(db.done);
  const clock = new FakeClock();
  clock.now = 1_000_000;
  const opts = { port: 0, dbPath: db.path, webDir: null, origins: [], clock: { now: () => clock.now, schedule: clock } };
  const srv = await startServer(opts);
  t.after(() => srv.close());
  const { a, b, code, ta, tb } = await pair(srv.port);
  a.send({ m: 'host', op: { op: 'settings', settings: { ...DEFAULT_SETTINGS, config: { ...DEFAULT_SETTINGS.config, turnSeconds: 15 } } } });
  a.send({ m: 'host', op: { op: 'start' } });
  const before = [(await a.wait(isState)).view, (await b.wait(isState)).view];
  await srv.close();
  const srv2 = await startServer(opts);
  t.after(() => srv2.close());
  const a2 = await client(srv2.port), b2 = await client(srv2.port);
  a2.send({ m: 'join', code, name: 'x', token: ta });
  b2.send({ m: 'join', code, name: 'x', token: tb });
  const after = [(await a2.wait(isState)).view, (await b2.wait(isState)).view];
  for (const i of [0, 1]) {
    assert.deepEqual(after[i].hand, before[i].hand);
    assert.deepEqual([after[i].turn, after[i].scores, after[i].you], [before[i].turn, before[i].scores, before[i].you]);
  }
  const mark = a2.msgs.length;
  clock.advance(15_000);
  const s = await a2.wait(isState, mark);
  assert.ok(s.events.some((e) => e.e === 'timeout'));
});

test('wrong origin is refused; the listed origin is allowed', async (t) => {
  const db = tmpDb();
  t.after(db.done);
  const srv = await startServer({ port: 0, dbPath: db.path, webDir: null, origins: ['https://kalesh.example:8450'] });
  t.after(() => srv.close());
  const bad = new WebSocket(`ws://127.0.0.1:${srv.port}/ws`, { origin: 'https://evil.example' });
  const [, res] = await once(bad, 'unexpected-response');
  assert.equal(res.statusCode, 403);
  const good = await client(srv.port, 'https://kalesh.example:8450');
  good.send({ m: 'ping' });
  assert.equal((await good.waitAny((m) => m.m === 'pong')).m, 'pong');
});

test('flooding gets slow_down, then the socket closes; junk gets bad_message', async (t) => {
  const db = tmpDb();
  t.after(db.done);
  const srv = await startServer({ port: 0, dbPath: db.path, webDir: null, origins: [] });
  t.after(() => srv.close());
  const c = await client(srv.port);
  c.send({ m: 'what' });
  assert.equal((await c.wait(isError)).code, 'bad_message');
  const closed = once(c.ws, 'close');
  for (let i = 0; i < 400; i++) c.send({ m: 'ping' });
  assert.ok(c.msgs.length >= 0);
  await closed;
  assert.ok(c.msgs.some((m) => m.m === 'error' && m.code === 'slow_down'));
});

test('20 busy bot rooms stay under 150 MB', async (t) => {
  const db = tmpDb();
  t.after(db.done);
  const clock = new FakeClock();
  clock.now = 5_000_000;
  const srv = await startServer({ port: 0, dbPath: db.path, webDir: null, origins: [], roomsPerIpPerHour: 100, clock: { now: () => clock.now, schedule: clock } });
  t.after(() => srv.close());
  const cs: Client[] = [];
  for (let i = 0; i < 20; i++) {
    const c = await client(srv.port);
    c.send({ m: 'create', name: `P${i}` });
    await c.wait(isRoom);
    c.send({ m: 'host', op: { op: 'settings', settings: { ...DEFAULT_SETTINGS, config: { ...DEFAULT_SETTINGS.config, turnSeconds: 15 } } } });
    for (let k = 0; k < 3; k++) c.send({ m: 'host', op: { op: 'add_bot', level: 'normal' } });
    c.send({ m: 'host', op: { op: 'start' } });
    await c.wait(isState);
    cs.push(c);
  }
  for (let t = 0; t < 120; t++) { clock.advance(500); await sleep(2); }
  const moves = cs.reduce((k, c) => k + c.msgs.filter(isState).length, 0);
  assert.ok(moves > 400, `only ${moves} updates`);
  const rss = process.memoryUsage().rss / 1024 / 1024;
  assert.ok(rss < 150, `rss ${rss.toFixed(0)} MB`);
});
