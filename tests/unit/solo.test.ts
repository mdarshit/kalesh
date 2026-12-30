import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_SETTINGS } from '../../src/shared/protocol.ts';
import { createSoloGame, resumeSoloGame, SOLO_KEY } from '../../src/web/solo/solo.ts';
import { FakeClock } from './fakes.ts';
import { flipAll } from '../../src/game/effects.ts';

function memoryStorage() {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); }, m };
}

test('bots play on their own until it is your turn, at server speed', () => {
  const clock = new FakeClock();
  clock.now = 1_000_000;
  const storage = memoryStorage();
  const settings = { ...DEFAULT_SETTINGS, config: { ...DEFAULT_SETTINGS.config, turnSeconds: 0 as const } };
  const g = createSoloGame({ name: 'Asha', bots: ['normal', 'normal', 'normal'], settings }, { now: () => clock.now, schedule: clock, storage });
  assert.deepEqual(g.seats.map((s) => s.name), ['Asha', 'Pinky', 'Golu', 'Chintu']);
  assert.equal(g.view().you, 0);
  assert.equal(g.view().hand.length, 7);
  let turns = 0;
  for (let i = 0; i < 200 && g.view().phase === 'playing'; i++) {
    const v = g.view();
    if (v.turn === 0 && !v.pending) {
      const before = clock.now;
      const card = v.hand.find((c) => v.legal.includes(c.id));
      const r = card ? g.act({ t: 'play', seat: 0, cardId: card.id, colour: card.colour ? undefined : 'red', target: card.face === '7' ? 1 : undefined }) : g.act({ t: 'draw', seat: 0 });
      assert.ok(r.ok, JSON.stringify(r));
      turns++;
      assert.equal(clock.now, before);
      const after = g.view();
      if (after.phase === 'playing' && after.turn !== 0 && !after.pending) {
        // The next bot moves 700 to 1400 ms after the last thing that happened, as on the server.
        const actor = after.turn;
        let last = clock.now, moved: number | null = null;
        const off = g.subscribe((events) => {
          if (moved !== null) return;
          if (events.some((e) => (e.e === 'played' || e.e === 'drew') && e.seat === actor && (e.e !== 'drew' || e.reason === 'draw'))) moved = clock.now - last;
          else last = clock.now;
        });
        for (let k = 0; k < 40 && moved === null; k++) clock.advance(100);
        off();
        assert.ok(moved !== null && moved >= 700 && moved <= 1400, `bot moved after ${moved} ms`);
      }
    } else if (v.pending?.kind === 'drawn' && v.pending.seat === 0) {
      assert.ok(g.act({ t: 'keep', seat: 0 }).ok);
    } else {
      clock.advance(1500);
    }
  }
  assert.ok(turns > 0);
  assert.ok(g.log().length > 5);
  g.close();
});

test('the game is saved after every change and resumes with the same hand', () => {
  const clock = new FakeClock();
  clock.now = 2_000_000;
  const storage = memoryStorage();
  const g = createSoloGame({ name: 'Asha', bots: ['easy', 'hard'], settings: DEFAULT_SETTINGS }, { now: () => clock.now, schedule: clock, storage });
  assert.ok(storage.m.get(SOLO_KEY));
  const hand = g.view().hand.map((c) => c.id);
  g.close();
  const again = resumeSoloGame({ now: () => clock.now, schedule: clock, storage })!;
  assert.ok(again);
  assert.deepEqual(again.view().hand.map((c) => c.id), hand);
  assert.deepEqual(again.seats.map((s) => s.level), [null, 'easy', 'hard']);
  again.close();
  storage.setItem(SOLO_KEY, '{"v":1,"broken":true}');
  assert.equal(resumeSoloGame({ now: () => clock.now, schedule: clock, storage }), null);
});

test('a resumed game whose turn clock ran out gets a fresh one', () => {
  const clock = new FakeClock();
  clock.now = 3_000_000;
  const storage = memoryStorage();
  const settings = { ...DEFAULT_SETTINGS, config: { ...DEFAULT_SETTINGS.config, turnSeconds: 15 as const } };
  const g = createSoloGame({ name: 'Asha', bots: ['normal'], settings }, { now: () => clock.now, schedule: clock, storage });
  g.close();
  clock.now += 3_600_000;
  const again = resumeSoloGame({ now: () => clock.now, schedule: clock, storage })!;
  const d = again.view().deadline;
  assert.ok(d === null || d > clock.now);
  again.close();
});

test('round over: next round deals again and keeps the scores', () => {
  const clock = new FakeClock();
  clock.now = 4_000_000;
  const storage = memoryStorage();
  const settings = { ...DEFAULT_SETTINGS, config: { ...DEFAULT_SETTINGS.config, turnSeconds: 0 as const } };
  const g = createSoloGame({ name: 'Asha', bots: ['easy'], settings }, { now: () => clock.now, schedule: clock, storage, delayScale: 0.01 });
  for (let i = 0; i < 2000 && g.view().phase === 'playing'; i++) {
    const v = g.view();
    if (v.turn === 0 && !v.pending) {
      const card = v.hand.find((c) => v.legal.includes(c.id));
      if (v.canCall) g.act({ t: 'kalesh', seat: 0 });
      g.act(card ? { t: 'play', seat: 0, cardId: card.id, colour: card.colour ? undefined : 'red', target: 1 } : { t: 'draw', seat: 0 });
    } else if (v.pending?.seat === 0) g.act(v.pending.kind === 'drawn' ? { t: 'keep', seat: 0 } : { t: 'name', seat: 0, colour: 'red' });
    else clock.advance(50);
  }
  assert.notEqual(g.view().phase, 'playing');
  const last = g.lastRound();
  assert.ok(last && last.winners.length >= 1 && last.points.some((x) => x > 0));
  const scores = g.view().scores;
  if (g.view().phase === 'round_over') {
    g.nextRound();
    assert.equal(g.view().phase, 'playing');
    assert.equal(g.view().round, 2);
    assert.deepEqual(g.view().scores, scores);
    assert.equal(g.lastRound(), null);
  }
  g.close();
});

test('a Brutal solo game deals from 168 cards', () => {
  const clock = new FakeClock();
  clock.now = 5_000_000;
  const storage = memoryStorage();
  const settings = { ...DEFAULT_SETTINGS, config: { ...DEFAULT_SETTINGS.config, deck: 'brutal' as const, scoring: 'single_round' as const } };
  const g = createSoloGame({ name: 'Asha', bots: ['normal', 'hard'], settings }, { now: () => clock.now, schedule: clock, storage });
  const v = g.view();
  assert.deepEqual([v.config.deck, v.hand.length, v.out], ['brutal', 7, [false, false, false]]);
  assert.equal(v.deckCount + 1 + 21, 168);
  g.close();
});

test('a solo game saved before decks existed resumes as Classic', () => {
  const clock = new FakeClock();
  clock.now = 6_000_000;
  const storage = memoryStorage();
  const g = createSoloGame({ name: 'Asha', bots: ['easy'], settings: DEFAULT_SETTINGS }, { now: () => clock.now, schedule: clock, storage });
  g.close();
  const saved = JSON.parse(storage.getItem(SOLO_KEY)!);
  for (const c of [saved.settings.config, saved.state.config]) { delete c.deck; delete c.mercy; }
  delete saved.state.out;
  delete saved.state.setAside;
  storage.setItem(SOLO_KEY, JSON.stringify(saved));
  const again = resumeSoloGame({ now: () => clock.now, schedule: clock, storage })!;
  const v = again.view();
  assert.deepEqual([v.out, v.config.deck, again.settings.config.deck], [[false, false], 'classic', 'classic']);
  if (v.turn === 0 && !v.pending) assert.ok(again.act({ t: 'draw', seat: 0 }).ok);
  again.close();
});

test('bots play a Brutal solo game to the end', () => {
  const clock = new FakeClock();
  clock.now = 7_000_000;
  const storage = memoryStorage();
  const settings = { ...DEFAULT_SETTINGS, config: { ...DEFAULT_SETTINGS.config, deck: 'brutal' as const, scoring: 'single_round' as const, turnSeconds: 0 as const } };
  const g = createSoloGame({ name: 'Asha', bots: ['easy', 'normal', 'hard'], settings }, { now: () => clock.now, schedule: clock, storage, delayScale: 0.01 });
  for (let i = 0; i < 4000 && g.view().phase === 'playing'; i++) {
    const v = g.view();
    if (v.out[0] || v.turn !== 0) { clock.advance(50); continue; }
    if (v.canCall) g.act({ t: 'kalesh', seat: 0 });
    const card = v.hand.find((c) => v.legal.includes(c.id));
    const r = v.pending?.kind === 'roulette' ? g.act({ t: 'name', seat: 0, colour: 'red' })
      : card ? g.act({ t: 'play', seat: 0, cardId: card.id, colour: card.colour ? undefined : 'red', target: card.face === '7' ? v.out.findIndex((o, k) => k !== 0 && !o) : undefined })
      : g.act({ t: 'draw', seat: 0 });
    assert.ok(r.ok, JSON.stringify(r));
  }
  assert.equal(g.view().phase, 'game_over');
  g.close();
});

test('a saved Two Sides solo game resumes on the dark side and bots play it to the end', () => {
  const clock = new FakeClock();
  clock.now = 8_000_000;
  const storage = memoryStorage();
  const deps = { now: () => clock.now, schedule: clock, storage, delayScale: 0.01 };
  const settings = { ...DEFAULT_SETTINGS, config: { ...DEFAULT_SETTINGS.config, deck: 'twosides' as const, scoring: 'single_round' as const, turnSeconds: 0 as const } };
  createSoloGame({ name: 'Asha', bots: ['easy', 'normal', 'hard'], settings }, deps).close();
  const saved = JSON.parse(storage.getItem(SOLO_KEY)!);
  flipAll(saved.state);
  storage.setItem(SOLO_KEY, JSON.stringify(saved));
  const g = resumeSoloGame(deps)!;
  assert.equal(g.view().side, 'dark');
  assert.deepEqual(g.view().hand.map((c) => c.face), saved.state.hands[0].map((c: { face: string }) => c.face));
  for (let i = 0; i < 4000 && g.view().phase === 'playing'; i++) {
    const v = g.view();
    if (v.turn !== 0) { clock.advance(50); continue; }
    if (v.canCall) g.act({ t: 'kalesh', seat: 0 });
    const card = v.hand.find((c) => v.legal.includes(c.id) && !['wild2', 'wildColour'].includes(c.face));
    const r = v.pending?.kind === 'colour' ? g.act({ t: 'name', seat: 0, colour: 'red' })
      : card ? g.act({ t: 'play', seat: 0, cardId: card.id, colour: card.colour ? undefined : 'red', target: card.face === '7' ? 1 : undefined })
      : v.pending?.kind === 'drawn' ? g.act({ t: 'keep', seat: 0 })
      : g.act({ t: 'draw', seat: 0 });
    assert.ok(r.ok, JSON.stringify(r));
    assert.equal(JSON.parse(storage.getItem(SOLO_KEY)!).state.side, g.view().side, 'the save keeps the side up');
  }
  assert.notEqual(g.view().phase, 'playing');
  g.close();
});
