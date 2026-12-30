import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Room, IDLE_MS, HOST_GRACE_MS } from '../../src/server/room.ts';
import { DEFAULT_SETTINGS } from '../../src/shared/protocol.ts';
import { FakeClock, Inbox } from './fakes.ts';
import { botAction, newMemory } from '../../src/game/bots.ts';
import { flipAll } from '../../src/game/effects.ts';
import { makeRng } from '../../src/game/rng.ts';
import type { Card } from '../../src/game/types.ts';

const A = { id: 'a' }, B = { id: 'b' }, C = { id: 'c' }, D = { id: 'd' };

function setup(names: string[] = ['Asha', 'Bunty']) {
  const clock = new FakeClock();
  const inbox = new Inbox();
  const closed: string[] = [];
  const room = new Room({ code: 'KX4D', now: 0, send: inbox.send, schedule: clock, onClose: (r) => closed.push(r) });
  const conns = [A, B, C, D];
  names.forEach((n, i) => assert.equal(room.join(conns[i], n, undefined, clock.now), null));
  return { clock, inbox, room, closed };
}
const tokenOf = (inbox: Inbox, id: string) => inbox.all(id).find((m) => m.m === 'room' && m.room.token)!;
const tokenFor = (inbox: Inbox, id: string) => { const m = tokenOf(inbox, id); return m.m === 'room' ? m.room.token! : ''; };

test('create, join, start: everyone gets a view and only their own hand', () => {
  const { room, inbox, clock } = setup();
  assert.equal(room.host(A, { op: 'start' }, clock.now), null);
  const va = inbox.last('a', 'state')!.view, vb = inbox.last('b', 'state')!.view;
  assert.deepEqual([va.you, vb.you, va.hand.length, vb.hand.length], [0, 1, 7, 7]);
  const ids = new Set(va.hand.map((c) => c.id));
  assert.ok(vb.hand.every((c) => !ids.has(c.id)));
  assert.equal(JSON.stringify(inbox.all('b')).includes(JSON.stringify(va.hand[0])), false);
});

test('only the host can start; a lone player cannot start', () => {
  const { room, clock } = setup(['Asha']);
  assert.equal(room.host(A, { op: 'start' }, clock.now), 'not_now');
  room.join(B, 'Bunty', undefined, 0);
  assert.equal(room.host(B, { op: 'start' }, clock.now), 'not_host');
});

test('a message cannot act for another seat', () => {
  const { room, clock } = setup(['Asha', 'Bunty', 'Chintu']);
  room.host(A, { op: 'start' }, clock.now);
  const g = room.snapshotGame()!;
  const conn = [A, B, C][g.turn];
  const other = (g.turn + 1) % 3;
  assert.equal(room.act(conn, { t: 'draw', seat: other }, clock.now), null);
  const after = room.snapshotGame()!;
  assert.ok(after.hands[g.turn].length > g.hands[g.turn].length);
  assert.equal(after.hands[other].length, g.hands[other].length);
});

test('host leaves in the lobby: host passes to the earliest connected human', () => {
  const { room, inbox, clock } = setup(['Asha', 'Bunty', 'Chintu']);
  room.leave(A, clock.now);
  const info = inbox.last('b', 'room')!.room;
  assert.deepEqual([info.host, info.seats.map((s) => s.name)], [0, ['Bunty', 'Chintu']]);
  assert.equal(room.host(B, { op: 'add_bot', level: 'easy' }, clock.now), null);
});

test('host leaves mid-game: the seat becomes a bot and host passes on', () => {
  const { room, inbox, clock } = setup(['Asha', 'Bunty']);
  room.host(A, { op: 'start' }, clock.now);
  room.leave(A, clock.now);
  const info = inbox.last('b', 'room')!.room;
  assert.equal(info.host, 1);
  assert.equal(info.seats[0].kind, 'bot');
});

test('host closes the tab: host passes on after a grace period, unless they come back', () => {
  const { room, inbox, clock } = setup(['Asha', 'Bunty']);
  const token = tokenOf(inbox, 'a');
  room.disconnect(A, clock.now);
  clock.advance(HOST_GRACE_MS - 1000);
  assert.equal(room.join({ id: 'a2' }, 'Asha', token.m === 'room' ? token.room.token! : '', clock.now), null);
  clock.advance(5000);
  assert.equal(inbox.last('b', 'room')!.room.host, 0);
  room.disconnect({ id: 'a2' }, clock.now);
  clock.advance(HOST_GRACE_MS + 1);
  assert.equal(inbox.last('b', 'room')!.room.host, 1);
});

test('reconnect with the token keeps the seat', () => {
  const { room, inbox, clock } = setup(['Asha', 'Bunty']);
  room.host(A, { op: 'start' }, clock.now);
  const t = tokenOf(inbox, 'b');
  room.disconnect(B, clock.now);
  assert.equal(room.join({ id: 'b2' }, 'Someone', t.m === 'room' ? t.room.token! : '', clock.now), null);
  assert.equal(inbox.last('b2', 'state')!.view.you, 1);
  assert.equal(inbox.last('b2', 'room')!.room.seats.length, 2);
});

test('last human leaves: the room closes; a room nobody is connected to idles out after 2 hours', () => {
  const s1 = setup(['Asha']);
  s1.room.leave(A, 0);
  assert.deepEqual(s1.closed, ['ended']);
  const s2 = setup(['Asha', 'Bunty']);
  s2.room.disconnect(A, 1000);
  s2.room.disconnect(B, 2000);
  assert.equal(s2.room.isIdle(2000 + IDLE_MS - 1), false);
  assert.equal(s2.room.isIdle(2000 + IDLE_MS), true);
});

test('bots play their turns after a delay', () => {
  const { room, inbox, clock } = setup(['Asha']);
  room.host(A, { op: 'add_bot', level: 'normal' }, clock.now);
  room.host(A, { op: 'add_bot', level: 'hard' }, clock.now);
  assert.deepEqual(inbox.last('a', 'room')!.room.seats.map((s) => s.kind), ['human', 'bot', 'bot']);
  room.host(A, { op: 'start' }, clock.now);
  let guard = 0;
  while (room.snapshotGame()!.turn !== 0 && guard++ < 20) {
    const before = inbox.count('a', 'state');
    clock.advance(1500);
    assert.ok(inbox.count('a', 'state') > before, 'a bot moved within 1.5 s');
  }
  assert.equal(room.snapshotGame()!.turn, 0);
});

test('joining mid-game: watcher until the next round, then seated with 0 points', () => {
  const { room, inbox, clock } = setup(['Asha', 'Bunty']);
  room.host(A, { op: 'start' }, clock.now);
  assert.equal(room.join(C, 'Chintu', undefined, clock.now), null);
  assert.deepEqual([inbox.last('c', 'room')!.room.you, inbox.last('c', 'room')!.room.watchers], [null, ['Chintu']]);
  assert.equal(inbox.last('c', 'state')!.view.hand.length, 0);
  const snap = room.toJSON();
  snap.game = { ...snap.game!, phase: 'round_over', scores: [40, 0] };
  const sends: string[] = [];
  const r2 = Room.fromJSON(snap, { send: (c) => { sends.push(c.id); }, schedule: clock }, clock.now);
  const t = tokenOf(inbox, 'a');
  r2.join(A, 'Asha', t.m === 'room' ? t.room.token! : '', clock.now);
  assert.equal(r2.host(A, { op: 'next_round' }, clock.now), null);
  const g = r2.snapshotGame()!;
  assert.deepEqual([g.players, g.scores, g.round], [3, [40, 0, 0], 2]);
});

test('two missed turns: a bot plays the seat until back', () => {
  const { room, clock } = setup(['Asha', 'Bunty']);
  room.host(A, { op: 'settings', settings: { ...DEFAULT_SETTINGS, config: { ...DEFAULT_SETTINGS.config, turnSeconds: 15 } } }, clock.now);
  room.host(A, { op: 'start' }, clock.now);
  for (let i = 0; i < 4; i++) clock.advance(15000);
  const g = room.snapshotGame()!;
  assert.deepEqual(g.away, [true, true]);
  const before = JSON.stringify(g.hands.map((h) => h.length));
  clock.advance(1500);
  assert.notEqual(JSON.stringify(room.snapshotGame()!.hands.map((h) => h.length)) + room.snapshotGame()!.turn, before + g.turn);
  assert.equal(room.act(A, { t: 'back', seat: 0 }, clock.now), null);
  assert.equal(room.snapshotGame()!.away[0], false);
});

test('reactions: the 7th in a minute is refused with slow_down', () => {
  const { room, inbox, clock } = setup();
  for (let i = 0; i < 6; i++) assert.equal(room.react(A, { m: 'react', kind: 'sticker', item: 1 }, clock.now + i), null);
  assert.equal(room.react(A, { m: 'react', kind: 'sticker', item: 1 }, clock.now + 10), 'slow_down');
  assert.equal(room.react(A, { m: 'react', kind: 'throw', item: 0, target: 0 }, clock.now + 61000), 'bad_target');
  assert.equal(room.react(A, { m: 'react', kind: 'throw', item: 0, target: 1 }, clock.now + 61000), null);
  assert.deepEqual(inbox.last('b', 'react'), { m: 'react', from: 0, kind: 'throw', item: 0, target: 1 });
});

test('locked room refuses new players with locked; full room (10) refuses with room_full', () => {
  const { room, inbox, clock } = setup(['Asha']);
  room.host(A, { op: 'lock', locked: true }, clock.now);
  assert.equal(room.join(B, 'Bunty', undefined, clock.now), 'locked');
  room.host(A, { op: 'lock', locked: false }, clock.now);
  for (let i = 0; i < 9; i++) room.host(A, { op: 'add_bot', level: 'easy' }, clock.now);
  assert.equal(inbox.last('a', 'room')!.room.seats.length, 10);
  assert.equal(room.join(B, 'Bunty', undefined, clock.now), 'room_full');
  assert.equal(room.host(A, { op: 'add_bot', level: 'easy' }, clock.now), 'room_full');
});

test('duplicate and junk names are cleaned and numbered', () => {
  const { room, inbox, clock } = setup(['Golu']);
  assert.equal(room.join(B, '  golu ', undefined, clock.now), null);
  assert.equal(room.join(C, '\u0007​', undefined, clock.now), 'bad_name');
  assert.deepEqual(inbox.last('a', 'room')!.room.seats.map((s) => s.name), ['Golu', 'golu 2']);
});

test('rematch keeps the seats and resets scores', () => {
  const { room, inbox, clock } = setup(['Asha', 'Bunty']);
  room.host(A, { op: 'start' }, clock.now);
  assert.equal(room.host(A, { op: 'rematch' }, clock.now), 'not_now');
  const snap = room.toJSON();
  snap.game = { ...snap.game!, phase: 'game_over', scores: [510, 30] };
  const r2 = Room.fromJSON(snap, { send: () => {}, schedule: clock }, clock.now);
  assert.equal(r2.join({ id: 'x' }, 'Asha', undefined, clock.now), null);
  assert.equal(r2.host({ id: 'x' }, { op: 'rematch' }, clock.now), 'not_host');
  const t = tokenOf(inbox, 'a');
  r2.join(A, 'Asha', t.m === 'room' ? t.room.token! : '', clock.now);
  assert.equal(r2.host(A, { op: 'rematch' }, clock.now), null);
  const g = r2.snapshotGame()!;
  assert.deepEqual([g.players, g.scores, g.round, g.phase], [3, [0, 0, 0], 1, 'playing']);
});

test('end closes the room for everyone', () => {
  const { room, inbox, clock, closed } = setup(['Asha', 'Bunty']);
  assert.equal(room.host(B, { op: 'end' }, clock.now), 'not_host');
  assert.equal(room.host(A, { op: 'end' }, clock.now), null);
  assert.deepEqual(inbox.last('b', 'closed'), { m: 'closed', reason: 'ended' });
  assert.deepEqual(closed, ['ended']);
});

test('snapshot round-trip gives the same views and stores tokens only as hashes', () => {
  const { room, inbox, clock } = setup(['Asha', 'Bunty']);
  room.host(A, { op: 'start' }, clock.now);
  const t = tokenOf(inbox, 'a');
  const token = t.m === 'room' ? t.room.token! : '';
  const json = JSON.stringify(room.toJSON());
  assert.equal(json.includes(token), false);
  const out = new Inbox();
  const r2 = Room.fromJSON(JSON.parse(json), { send: out.send, schedule: clock }, clock.now);
  assert.equal(r2.join({ id: 'a2' }, 'x', token, clock.now), null);
  assert.deepEqual(out.last('a2', 'state')!.view.hand, inbox.last('a', 'state')!.view.hand);
});

test('host never stays stuck offline: after a restart the host passes on once the grace runs out', () => {
  const { room, inbox, clock } = setup(['Asha', 'Bunty']);
  const snap = JSON.parse(JSON.stringify(room.toJSON()));
  const inbox2 = new Inbox();
  const r2 = Room.fromJSON(snap, { send: inbox2.send, schedule: clock }, clock.now);
  // Bunty comes back with the token; Asha (the host) never does.
  assert.equal(r2.join(B, 'Bunty', tokenFor(inbox, 'b'), clock.now), null);
  assert.equal(r2.host(B, { op: 'start' }, clock.now), 'not_host');
  clock.advance(HOST_GRACE_MS + 1);
  const info = inbox2.last('b', 'room')!.room;
  assert.equal(info.seats[info.host].name, 'Bunty');
  assert.equal(r2.host(B, { op: 'add_bot', level: 'easy' }, clock.now), null);
});

test('host never stays stuck offline: making an offline player host passes on after the grace', () => {
  const { room, inbox, clock } = setup(['Asha', 'Bunty', 'Chintu']);
  room.disconnect(C, clock.now);
  assert.equal(room.host(A, { op: 'make_host', seat: 2 }, clock.now), null);
  clock.advance(HOST_GRACE_MS + 1);
  const info = inbox.last('a', 'room')!.room;
  assert.notEqual(info.seats[info.host].name, 'Chintu');
});

test('host never stays stuck offline: host handed to someone offline is passed again when a player is here', () => {
  const { room, inbox, clock } = setup(['Asha', 'Bunty', 'Chintu']);
  room.disconnect(B, clock.now);
  room.disconnect(C, clock.now);
  room.leave(A, clock.now);            // host passes to Bunty, who is offline
  room.join(C, 'Chintu', tokenFor(inbox, 'c'), clock.now);
  clock.advance(HOST_GRACE_MS + 1);
  const info = inbox.last('c', 'room')!.room;
  assert.equal(info.seats[info.host].name, 'Chintu');
});

test('a Brutal room deals from 168 cards and passes the roulette move to the game', () => {
  const { room, clock } = setup(['Asha', 'Bunty', 'Chintu']);
  const settings = { ...DEFAULT_SETTINGS, config: { ...DEFAULT_SETTINGS.config, deck: 'brutal' as const, mercy: 30 as const } };
  assert.equal(room.host(A, { op: 'settings', settings }, clock.now), null);
  assert.equal(room.host(A, { op: 'start' }, clock.now), null);
  const g = room.snapshotGame()!;
  assert.equal(g.hands.flat().length + g.deck.length + g.discard.length + g.setAside.length, 168);
  assert.deepEqual([g.config.deck, g.config.mercy, g.config.stacking], ['brutal', 30, 'higher']);
  const conn = [A, B, C][g.turn];
  assert.equal(room.act(conn, { t: 'name', seat: g.turn, colour: 'red' }, clock.now), 'not_allowed');
});

test('a room saved before decks existed restores as Classic and plays on', () => {
  const { room, inbox, clock } = setup(['Asha', 'Bunty']);
  room.host(A, { op: 'start' }, clock.now);
  const t = tokenOf(inbox, 'a');
  const token = t.m === 'room' ? t.room.token! : '';
  const old = JSON.parse(JSON.stringify(room.toJSON()));
  for (const c of [old.settings.config, old.game.config]) { delete c.deck; delete c.mercy; }
  delete old.game.out;
  delete old.game.setAside;
  const out = new Inbox();
  const r2 = Room.fromJSON(old, { send: out.send, schedule: clock }, clock.now);
  const g = r2.snapshotGame()!;
  assert.deepEqual([g.out, g.setAside, g.config.deck, g.config.mercy], [[false, false], [], 'classic', 25]);
  assert.equal(r2.join({ id: 'a2' }, 'x', token, clock.now), null);
  const v = out.last('a2', 'state')!.view;
  assert.deepEqual(v.out, [false, false]);
});

// ---- Two Sides (A5, A7, F2) ----

const twoSidesRoom = (names: string[]) => {
  const r = setup(names);
  const settings = { ...DEFAULT_SETTINGS, config: { ...DEFAULT_SETTINGS.config, deck: 'twosides' as const, scoring: 'single_round' as const, turnSeconds: 0 as const } };
  assert.equal(r.room.host(A, { op: 'settings', settings }, r.clock.now), null);
  return r;
};
const hasFaceDown = (x: unknown): boolean => JSON.stringify(x).includes('"other"');

test('a Two Sides room plays a round to the end', () => {
  const { room, inbox, clock } = twoSidesRoom(['Asha']);
  room.host(A, { op: 'add_bot', level: 'normal' }, clock.now);
  room.host(A, { op: 'add_bot', level: 'hard' }, clock.now);
  room.host(A, { op: 'start' }, clock.now);
  const g = room.snapshotGame()!;
  assert.equal(g.hands.flat().length + g.deck.length + g.discard.length, 112);
  const mem = newMemory(3);
  for (let i = 0; i < 3000 && room.snapshotGame()!.phase === 'playing'; i++) {
    const v = inbox.last('a', 'state')!.view;
    const a = v.turn === 0 || v.canCall ? botAction(v, 'normal', mem, makeRng([i, 2, 3, 4])) : null;
    if (a) assert.equal(room.act(A, a, clock.now), null, JSON.stringify(a));
    else clock.advance(1500);
  }
  assert.notEqual(room.snapshotGame()!.phase, 'playing');
  assert.equal(inbox.all('a').some((m) => m.m === 'state' && hasFaceDown(m)), false, 'nothing sent shows a face down outside backs and deckBack');
});

test('the view message carries side, backs and deckBack; events carry only the faces up (A7, F2)', () => {
  const { room, inbox, clock } = twoSidesRoom(['Asha', 'Bunty']);
  room.host(A, { op: 'start' }, clock.now);
  const g = room.snapshotGame()!;
  const msg = inbox.last('b', 'state')!;
  assert.equal(msg.view.side, 'light');
  assert.equal(msg.view.backs[1], null);
  assert.deepEqual(msg.view.backs[0], g.hands[0].map((c) => ({ colour: c.other!.colour, face: c.other!.face })));
  assert.deepEqual(msg.view.deckBack, { colour: g.deck.at(-1)!.other!.colour, face: g.deck.at(-1)!.other!.face });
  const start = msg.events.find((e) => e.e === 'start_card');
  assert.ok(start && !hasFaceDown(start));
});

test('a saved Two Sides game resumes on the dark side', () => {
  const { room, inbox, clock } = twoSidesRoom(['Asha', 'Bunty']);
  room.host(A, { op: 'start' }, clock.now);
  const token = tokenFor(inbox, 'a');
  const snap = JSON.parse(JSON.stringify(room.toJSON()));
  flipAll(snap.game);
  const out = new Inbox();
  const r2 = Room.fromJSON(JSON.parse(JSON.stringify(snap)), { send: out.send, schedule: clock }, clock.now);
  assert.equal(r2.join({ id: 'a2' }, 'x', token, clock.now), null);
  const v = out.last('a2', 'state')!.view;
  assert.equal(v.side, 'dark');
  assert.deepEqual(v.hand, snap.game.hands[0].map((c: Card) => ({ id: c.id, colour: c.colour, face: c.face })));
  assert.deepEqual(r2.snapshotGame()!.hands, snap.game.hands);
});
