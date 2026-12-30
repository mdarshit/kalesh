// Solo games against bots, run in the browser with the same engine, bots and timings as the server.
// Saved to localStorage after every change and resumed on load.
import { apply, upgradeGame } from '../../game/apply.ts';
import { botAction, newMemory, remember } from '../../game/bots.ts';
import type { BotMemory } from '../../game/bots.ts';
import { makeRng, seedRng } from '../../game/rng.ts';
import { deadlineFrom, newGame, nextRound, upgradeConfig } from '../../game/setup.ts';
import type { ApplyResult, BotLevel, GameEvent, GameState, PlayerAction, SeatView } from '../../game/types.ts';
import { eventsFor, viewFor } from '../../game/view.ts';
import { BOT_NAMES } from '../../shared/names.ts';
import type { PublicSeat, RoomSettings } from '../../shared/protocol.ts';
import { describe, describeAll, sideAfter } from '../table/words.ts';

export const SOLO_KEY = 'kalesh.solo';
const ROUND_BREAK_MS = 12_000;
const LOG_MAX = 200;
const ME = 0;

export interface SoloDeps {
  now(): number;
  schedule: { at(when: number, fn: (now: number) => void): () => void };
  storage: { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void } | null;
  /** Bot thinking time multiplier (1 = server speed). */
  delayScale?: number;
}
export interface SoloGame {
  readonly seats: PublicSeat[];
  readonly settings: RoomSettings;
  view(): SeatView;
  log(): string[];
  /** Points of the round just finished, while the round is over. */
  lastRound(): { winners: number[]; points: number[] } | null;
  act(a: PlayerAction): ApplyResult;
  nextRound(): void;
  rematch(): void;
  subscribe(fn: (events: GameEvent[]) => void): () => void;
  close(): void;
}
interface Saved { v: 1; name: string; levels: BotLevel[]; settings: RoomSettings; state: GameState; memories: BotMemory[]; log: string[]; last: { winners: number[]; points: number[] } | null }

const browserDeps = (): SoloDeps => ({
  now: () => Date.now(),
  schedule: { at: (when, fn) => { const t = setTimeout(() => fn(Date.now()), Math.max(0, when - Date.now())); return () => clearTimeout(t); } },
  storage: typeof localStorage === 'undefined' ? null : localStorage,
});

function run(saved: Saved, deps: SoloDeps): SoloGame {
  const rng = makeRng(seedRng());
  const scale = deps.delayScale ?? 1;
  const listeners = new Set<(events: GameEvent[]) => void>();
  let cancels: (() => void)[] = [];
  let closed = false;
  const s = saved;
  const seats = (): PublicSeat[] => [
    { name: s.name, kind: 'human', level: null, connected: true, away: s.state.away[ME] ?? false },
    ...s.levels.map((level, i): PublicSeat => ({ name: BOT_NAMES[i] ?? `Bot ${i + 1}`, kind: 'bot', level, connected: true, away: false })),
  ];
  const names = () => ['You', ...s.levels.map((_, i) => BOT_NAMES[i] ?? `Bot ${i + 1}`)];
  const save = () => { try { deps.storage?.setItem(SOLO_KEY, JSON.stringify(s)); } catch { /* storage full or blocked: play on unsaved */ } };
  const delay = (lo: number, hi: number) => Math.round((lo + rng.int(hi - lo + 1)) * scale);
  const later = (when: number, fn: (now: number) => void) => { cancels.push(deps.schedule.at(when, fn)); };

  function commit(state: GameState, events: GameEvent[], colourBefore: GameState['colour'], now: number): void {
    let side = s.state.side;
    s.state = state;
    for (const m of s.memories) for (const e of events) remember(m, e, colourBefore);
    const nm = names();
    for (const e of events) {
      side = sideAfter(e, side);
      const line = describe(e, nm, side);
      if (line) s.log.push(line);
      if (e.e === 'round_over') s.last = { winners: e.winners, points: e.points };
      if (e.e === 'dealt') s.last = null;
    }
    if (s.log.length > LOG_MAX) s.log.splice(0, s.log.length - LOG_MAX);
    save();
    plan(now);
    const shown = eventsFor(events);
    for (const fn of listeners) fn(shown);
  }

  function tryApply(a: Parameters<typeof apply>[1], now: number, proxy: boolean): ApplyResult {
    const colourBefore = s.state.colour;
    const r = apply(s.state, a, now, { proxy });
    if (r.ok) commit(r.state, r.events, colourBefore, now);
    else plan(now);
    return r;
  }

  function botStep(seat: number, now: number): void {
    if (s.state.phase !== 'playing') return;
    const level = seat === ME ? 'normal' : s.levels[seat - 1];
    const a = botAction(viewFor(s.state, seat, now), level, s.memories[seat], rng);
    if (!a) { plan(now); return; }
    tryApply(a, now, seat === ME);
  }

  function deal(next: { state: GameState; events: GameEvent[] }, now: number): void {
    s.memories = s.memories.map(() => newMemory(next.state.players));
    commit(next.state, next.events, next.state.colour, now);
  }

  function plan(now: number): void {
    for (const c of cancels) c();
    cancels = [];
    const g = s.state;
    if (closed) return;
    if (g.phase === 'round_over') {
      later(now + ROUND_BREAK_MS * Math.min(1, scale * 4), (t) => { if (s.state.phase === 'round_over') deal(nextRound(s.state, t), t); });
      return;
    }
    if (g.phase !== 'playing') return;
    const actor = g.turn;
    if (actor !== ME || g.away[ME]) later(now + delay(700, 1400), (t) => botStep(actor, t));
    else if (g.deadline !== null) later(g.deadline, (t) => tryApply({ t: 'timeout', seat: actor }, t, false));
    for (let i = 1; i < g.players; i++) {
      if (i === actor) continue;
      const v = viewFor(g, i, now);
      const othersCatchable = v.catchable.some((x) => x !== i) && g.config.missedCall !== 'auto_draw2';
      if (othersCatchable || v.canCall) later(now + delay(600, 2000), (t) => botStep(i, t));
    }
  }

  plan(deps.now());
  return {
    get seats() { return seats(); },
    settings: s.settings,
    view: () => viewFor(s.state, ME, deps.now()),
    log: () => s.log,
    lastRound: () => (s.state.phase === 'playing' ? null : s.last ?? null),
    act: (a) => tryApply({ ...a, seat: ME } as PlayerAction, deps.now(), false),
    nextRound() {
      if (s.state.phase === 'round_over') { const now = deps.now(); deal(nextRound(s.state, now), now); }
    },
    rematch() {
      const now = deps.now();
      s.log = [];
      deal(newGame({ players: s.state.players, config: s.settings.config, rng: seedRng(), now }), now);
    },
    subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn); }; },
    close() { closed = true; for (const c of cancels) c(); cancels = []; listeners.clear(); },
  };
}

export function createSoloGame(o: { name: string; bots: BotLevel[]; settings: RoomSettings }, deps: SoloDeps = browserDeps()): SoloGame {
  const now = deps.now();
  const players = o.bots.length + 1;
  const { state, events } = newGame({ players, config: o.settings.config, rng: seedRng(), now });
  const saved: Saved = { v: 1, name: o.name, levels: [...o.bots], settings: o.settings, state, memories: [], log: [], last: null };
  saved.memories = Array.from({ length: players }, () => newMemory(players));
  const nm = ['You', ...o.bots.map((_, i) => BOT_NAMES[i])];
  saved.log.push(...describeAll(events, nm, 'light'));
  try { deps.storage?.setItem(SOLO_KEY, JSON.stringify(saved)); } catch { /* play on unsaved */ }
  return run(saved, deps);
}

export function resumeSoloGame(deps: SoloDeps = browserDeps()): SoloGame | null {
  let saved: Saved;
  try {
    saved = JSON.parse(deps.storage?.getItem(SOLO_KEY) ?? 'null') as Saved;
  } catch {
    return null;
  }
  if (!saved || saved.v !== 1 || !saved.state || !Array.isArray(saved.levels) || saved.state.players !== saved.levels.length + 1
    || !Array.isArray(saved.memories) || saved.memories.length !== saved.state.players || !Array.isArray(saved.log) || !saved.settings) return null;
  const now = deps.now();
  saved.settings = { ...saved.settings, config: upgradeConfig(saved.settings.config) };
  saved.state = upgradeGame(saved.state, now);
  // A turn clock that ran out while the page was closed starts again.
  if (saved.state.deadline !== null && saved.state.deadline < now) saved.state.deadline = deadlineFrom(saved.state.config, now);
  return run(saved, deps);
}

export function clearSoloGame(storage: SoloDeps['storage'] = typeof localStorage === 'undefined' ? null : localStorage): void {
  storage?.removeItem(SOLO_KEY);
}
