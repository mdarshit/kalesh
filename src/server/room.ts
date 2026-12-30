// One game room: seats, the host, the running game, bots, timers and reactions. The server owns the sockets;
// a Room only sees connection ids and sends messages through `send`.
import { createHash, randomBytes } from 'node:crypto';
import { apply, upgradeGame } from '../game/apply.ts';
import { botAction, newMemory, remember } from '../game/bots.ts';
import type { BotMemory } from '../game/bots.ts';
import { makeRng, seedRng } from '../game/rng.ts';
import type { Rng } from '../game/rng.ts';
import { deadlineFrom, newGame, upgradeConfig } from '../game/setup.ts';
import { eventsFor, viewFor } from '../game/view.ts';
import type { Action, BotLevel, GameEvent, GameState, PlayerAction, RngState, Seat } from '../game/types.ts';
import { BOT_NAMES, cleanName, uniqueName } from '../shared/names.ts';
import { DEFAULT_SETTINGS, MAX_SEATS, THROWABLES } from '../shared/protocol.ts';
import type { ClientMsg, ErrorCode, HostOp, RoomInfo, RoomSettings, ServerMsg } from '../shared/protocol.ts';

export type Conn = { id: string };
/** Absolute-time timers. Returns a cancel function. */
export interface Scheduler { at(when: number, fn: (now: number) => void): () => void }

export { BOT_NAMES };
export const IDLE_MS = 2 * 60 * 60 * 1000;
export const HOST_GRACE_MS = 20_000;
export const ROUND_BREAK_MS = 12_000;
/** With the turn timer off, a disconnected player's turn is played by a bot after this long. */
export const DISCONNECTED_TURN_MS = 30_000;
const REACT_LIMIT = 6;
const REACT_WINDOW_MS = 60_000;

interface Rec { name: string; tokenHash: string | null; joinedAt: number; conn: string | null }
interface SeatRec extends Rec { kind: 'human' | 'bot'; level: BotLevel | null }
type Stored<T> = Omit<T, 'conn'>;

export interface RoomSnapshot {
  v: 1; code: string; createdAt: number; lastSeen: number; host: number;
  seats: Stored<SeatRec>[]; watchers: Stored<Rec>[]; settings: RoomSettings; locked: boolean;
  game: GameState | null; memories: BotMemory[]; botRng: RngState;
}

export interface RoomDeps {
  send(to: Conn, msg: ServerMsg): void;
  schedule: Scheduler;
  /** Called after every change worth saving. */
  onChange?(): void;
  /** Called once when the room closes for good. */
  onClose?(reason: 'ended' | 'expired'): void;
}

const hash = (token: string) => createHash('sha256').update(token).digest('base64url');

export class Room {
  readonly code: string;
  private deps: RoomDeps;
  private seats: SeatRec[] = [];
  private watchers: Rec[] = [];
  private hostRec: SeatRec | null = null;
  private settings: RoomSettings = structuredClone(DEFAULT_SETTINGS);
  private locked = false;
  private game: GameState | null = null;
  private memories: BotMemory[] = [];
  private rng: Rng;
  private createdAt: number;
  private lastSeen: number;
  private conns = new Map<string, { conn: Conn; rec: Rec }>();
  private reacts = new Map<Rec, number[]>();
  private cancels: (() => void)[] = [];
  private hostTimer: (() => void) | null = null;
  closed = false;

  constructor(o: { code: string; now: number } & RoomDeps) {
    this.code = o.code;
    this.deps = o;
    this.createdAt = o.now;
    this.lastSeen = o.now;
    this.rng = makeRng(seedRng());
  }

  /** A copy of the running game, for tests and the server's logs. */
  snapshotGame(): GameState | null {
    return this.game ? structuredClone(this.game) : null;
  }

  get stage(): 'lobby' | 'playing' {
    return this.game ? 'playing' : 'lobby';
  }

  // ---- joining and leaving ----

  join(conn: Conn, rawName: string, token: string | undefined, now: number): ErrorCode | null {
    if (this.closed) return 'no_room';
    this.lastSeen = now;
    if (token) {
      const h = hash(token);
      const rec = this.seats.find((s) => s.tokenHash === h) ?? this.watchers.find((w) => w.tokenHash === h);
      if (rec) {
        this.attach(conn, rec);
        this.watchHost(now);
        if (this.game?.phase === 'playing' && this.game.deadline !== null && this.game.deadline < now) {
          this.game = { ...this.game, deadline: deadlineFrom(this.game.config, now) };
        }
        this.deps.send(conn, { m: 'room', room: this.info(rec, null) });
        this.broadcastRoom(conn);
        if (this.game) this.sendState(conn, rec, [], now);
        this.plan(now);
        this.changed();
        return null;
      }
    }
    const name = cleanName(rawName);
    if (!name) return 'bad_name';
    if (this.locked) return 'locked';
    const taken = [...this.seats, ...this.watchers].map((r) => r.name);
    const plain = randomBytes(24).toString('base64url');
    const base: Rec = { name: uniqueName(name, taken), tokenHash: hash(plain), joinedAt: now, conn: null };
    let rec: Rec;
    if (!this.game) {
      if (this.seats.length >= MAX_SEATS) return 'room_full';
      const seat: SeatRec = { ...base, kind: 'human', level: null };
      this.seats.push(seat);
      this.hostRec ??= seat;
      rec = seat;
    } else {
      if (this.seats.length + this.watchers.length >= MAX_SEATS) return 'room_full';
      this.watchers.push(base);
      rec = base;
    }
    this.attach(conn, rec);
    this.watchHost(now);
    this.deps.send(conn, { m: 'room', room: this.info(rec, plain) });
    this.broadcastRoom(conn);
    if (this.game) this.sendState(conn, rec, [], now);
    this.plan(now);
    this.changed();
    return null;
  }

  /** The socket closed. The seat stays; the player can come back with the token. */
  disconnect(conn: Conn, now: number): void {
    const entry = this.conns.get(conn.id);
    if (!entry) return;
    this.conns.delete(conn.id);
    if (entry.rec.conn === conn.id) entry.rec.conn = null;
    this.lastSeen = now;
    this.watchHost(now);
    this.broadcastRoom();
    this.plan(now);
    this.changed();
  }

  /** The player chose to leave. In the lobby the seat goes; in a game a bot takes it at once (H8). */
  leave(conn: Conn, now: number): void {
    const entry = this.conns.get(conn.id);
    if (!entry) return;
    this.conns.delete(conn.id);
    const rec = entry.rec;
    rec.conn = null;
    this.lastSeen = now;
    const w = this.watchers.indexOf(rec);
    if (w >= 0) this.watchers.splice(w, 1);
    else if (!this.game) this.seats.splice(this.seats.indexOf(rec as SeatRec), 1);
    else Object.assign(rec, { kind: 'bot', level: 'normal', tokenHash: null } satisfies Partial<SeatRec>);
    if (rec === this.hostRec) this.passHost();
    this.watchHost(now);
    if (!this.seats.some((s) => s.kind === 'human') && !this.watchers.length) {
      this.close('ended');
      return;
    }
    this.broadcastRoom();
    this.plan(now);
    this.changed();
  }

  isIdle(now: number): boolean {
    return this.conns.size === 0 && now - this.lastSeen >= IDLE_MS;
  }

  /** The server is stopping: cancel timers, send nothing. The saved copy resumes on the next start. */
  shutdown(): void {
    for (const c of this.cancels) c();
    this.cancels = [];
    this.hostTimer?.();
    this.hostTimer = null;
    this.closed = true;
  }

  close(reason: 'ended' | 'expired'): void {
    if (this.closed) return;
    this.closed = true;
    for (const c of this.cancels) c();
    this.cancels = [];
    this.hostTimer?.();
    for (const { conn } of this.conns.values()) this.deps.send(conn, { m: 'closed', reason });
    this.conns.clear();
    this.deps.onClose?.(reason);
  }

  // ---- host controls ----

  host(conn: Conn, op: HostOp, now: number): ErrorCode | null {
    const rec = this.conns.get(conn.id)?.rec;
    if (!rec || rec !== this.hostRec) return 'not_host';
    switch (op.op) {
      case 'settings':
        // Rules are fixed once a game runs; the look can change any time.
        this.settings = this.game ? { ...op.settings, config: this.settings.config } : structuredClone(op.settings);
        break;
      case 'lock':
        this.locked = op.locked;
        break;
      case 'add_bot': {
        if (this.game) return 'not_now';
        if (this.seats.length >= MAX_SEATS) return 'room_full';
        const taken = [...this.seats, ...this.watchers].map((r) => r.name);
        const name = BOT_NAMES.find((n) => !taken.some((t) => t.toLowerCase() === n.toLowerCase())) ?? uniqueName('Bot', taken);
        this.seats.push({ name, kind: 'bot', level: op.level, tokenHash: null, joinedAt: now, conn: null });
        break;
      }
      case 'remove': {
        if (this.game) return 'not_now';
        const target = this.seats[op.seat];
        if (!target || target === this.hostRec) return 'bad_target';
        this.seats.splice(op.seat, 1);
        if (target.conn) {
          const c = this.conns.get(target.conn);
          this.conns.delete(target.conn);
          if (c) this.deps.send(c.conn, { m: 'closed', reason: 'removed' });
        }
        break;
      }
      case 'make_host': {
        const target = this.seats[op.seat];
        if (!target || target.kind !== 'human') return 'bad_target';
        this.hostRec = target;
        this.watchHost(now);
        break;
      }
      case 'start':
        if (this.game || this.seats.length < 2) return 'not_now';
        this.startGame(now, null);
        return null;
      case 'next_round':
        if (this.game?.phase !== 'round_over') return 'not_now';
        this.startGame(now, this.game);
        return null;
      case 'rematch':
        if (this.game?.phase !== 'game_over') return 'not_now';
        this.startGame(now, null);
        return null;
      case 'end':
        this.close('ended');
        return null;
    }
    this.broadcastRoom();
    this.changed();
    return null;
  }

  // ---- play ----

  act(conn: Conn, action: PlayerAction, now: number): ErrorCode | null {
    const rec = this.conns.get(conn.id)?.rec;
    const seat = rec ? this.seats.indexOf(rec as SeatRec) : -1;
    if (seat < 0) return 'not_allowed';
    if (!this.game) return 'not_now';
    const r = this.tryApply({ ...action, seat } as Action, now, false);
    return r;
  }

  react(conn: Conn, msg: Extract<ClientMsg, { m: 'react' }>, now: number): ErrorCode | null {
    const rec = this.conns.get(conn.id)?.rec;
    const seat = rec ? this.seats.indexOf(rec as SeatRec) : -1;
    if (!rec || seat < 0) return 'not_allowed';
    if (msg.kind === 'throw' && (msg.target === seat || !this.seats[msg.target] || msg.item >= THROWABLES.length)) return 'bad_target';
    const recent = (this.reacts.get(rec) ?? []).filter((t) => now - t < REACT_WINDOW_MS);
    if (recent.length >= REACT_LIMIT) return 'slow_down';
    recent.push(now);
    this.reacts.set(rec, recent);
    const out: ServerMsg = msg.kind === 'throw'
      ? { m: 'react', from: seat, kind: 'throw', item: msg.item, target: msg.target }
      : { m: 'react', from: seat, kind: 'sticker', item: msg.item };
    for (const { conn: c } of this.conns.values()) this.deps.send(c, out);
    return null;
  }

  // ---- saving ----

  toJSON(): RoomSnapshot {
    const strip = <T extends Rec>({ conn: _c, ...r }: T): Stored<T> => r;
    return {
      v: 1, code: this.code, createdAt: this.createdAt, lastSeen: this.lastSeen,
      host: this.hostRec ? this.seats.indexOf(this.hostRec) : -1,
      seats: this.seats.map(strip), watchers: this.watchers.map(strip), settings: this.settings, locked: this.locked,
      game: this.game, memories: this.memories, botRng: this.rng.state(),
    };
  }

  static fromJSON(s: RoomSnapshot, deps: RoomDeps, now: number): Room {
    const r = new Room({ code: s.code, now, ...deps });
    r.createdAt = s.createdAt;
    r.lastSeen = s.lastSeen;
    r.seats = s.seats.map((x) => ({ ...x, conn: null }));
    r.watchers = s.watchers.map((x) => ({ ...x, conn: null }));
    r.hostRec = r.seats[s.host] ?? r.seats.find((x) => x.kind === 'human') ?? null;
    r.settings = { ...s.settings, config: upgradeConfig(s.settings.config) };
    r.locked = s.locked;
    r.game = s.game && upgradeGame(s.game, now);
    r.memories = s.memories;
    r.rng = makeRng(s.botRng);
    r.watchHost(now);
    return r;
  }

  // ---- internals ----

  private changed(): void {
    if (!this.closed) this.deps.onChange?.();
  }

  private attach(conn: Conn, rec: Rec): void {
    const old = this.conns.get(conn.id);
    if (old && old.rec !== rec && old.rec.conn === conn.id) old.rec.conn = null;
    if (rec.conn && rec.conn !== conn.id) this.conns.delete(rec.conn);
    rec.conn = conn.id;
    this.conns.set(conn.id, { conn, rec });
  }

  /**
   * An offline host gets HOST_GRACE_MS to come back while another player is here; then host passes on. Runs after
   * anything that can change who is host or who is connected, so a room never waits forever on an absent host.
   */
  private watchHost(now: number): void {
    const away = this.hostRec !== null && this.hostRec.conn === null;
    const someoneHere = this.seats.some((s) => s.kind === 'human' && s !== this.hostRec && s.conn !== null);
    if (!away || !someoneHere) {
      this.hostTimer?.();
      this.hostTimer = null;
      return;
    }
    if (this.hostTimer) return;
    this.hostTimer = this.deps.schedule.at(now + HOST_GRACE_MS, (t) => {
      this.hostTimer = null;
      if (this.closed || this.hostRec?.conn !== null) return;
      this.passHost();
      this.watchHost(t);
      this.broadcastRoom();
      this.changed();
    });
  }

  private passHost(): void {
    const humans = this.seats.filter((s) => s.kind === 'human').sort((a, b) => a.joinedAt - b.joinedAt);
    this.hostRec = humans.find((s) => s.conn !== null) ?? humans[0] ?? null;
  }

  private info(rec: Rec | null, token: string | null): RoomInfo {
    const you = rec ? this.seats.indexOf(rec as SeatRec) : -1;
    return {
      code: this.code, you: you >= 0 ? you : null, token, host: this.hostRec ? this.seats.indexOf(this.hostRec) : -1,
      seats: this.seats.map((s, i) => ({ name: s.name, kind: s.kind, level: s.level, connected: s.kind === 'bot' || s.conn !== null, away: this.game?.away[i] ?? false })),
      watchers: this.watchers.map((w) => w.name), settings: this.settings, locked: this.locked, stage: this.stage,
    };
  }

  private broadcastRoom(except?: Conn): void {
    for (const { conn, rec } of this.conns.values()) if (conn.id !== except?.id) this.deps.send(conn, { m: 'room', room: this.info(rec, null) });
  }

  private sendState(conn: Conn, rec: Rec, events: GameEvent[], now: number): void {
    if (!this.game) return;
    const seat = this.seats.indexOf(rec as SeatRec);
    this.deps.send(conn, { m: 'state', view: viewFor(this.game, seat >= 0 ? seat : null, now), events });
  }

  /** Seat watchers (score 0) and deal. `prev` continues the scores and dealer; null starts a fresh game. */
  private startGame(now: number, prev: GameState | null): void {
    for (const w of this.watchers.splice(0)) {
      const seat: SeatRec = { ...w, kind: 'human', level: null };
      this.seats.push(seat);
      if (w.conn) this.conns.set(w.conn, { conn: this.conns.get(w.conn)!.conn, rec: seat });
    }
    const n = this.seats.length;
    const { state, events } = prev
      ? newGame({ players: n, config: prev.config, rng: prev.rng, now, dealer: (prev.dealer + 1) % n, scores: this.seats.map((_, i) => prev.scores[i] ?? 0), round: prev.round + 1 })
      : newGame({ players: n, config: this.settings.config, rng: seedRng(), now });
    this.memories = this.seats.map(() => newMemory(n));
    this.commit(state, events, state.colour, now);
    this.broadcastRoom();
  }

  private tryApply(a: Action, now: number, proxy: boolean): ErrorCode | null {
    if (!this.game) return 'not_now';
    const colourBefore = this.game.colour;
    const r = apply(this.game, a, now, { proxy });
    if (!r.ok) {
      this.plan(now);
      return r.error;
    }
    this.commit(r.state, r.events, colourBefore, now);
    return null;
  }

  private commit(state: GameState, events: GameEvent[], colourBefore: GameState['colour'], now: number): void {
    const awayBefore = this.game?.away.join();
    this.game = state;
    for (const m of this.memories) for (const e of events) remember(m, e, colourBefore);
    const shown = eventsFor(events);
    for (const { conn, rec } of this.conns.values()) this.sendState(conn, rec, shown, now);
    if (awayBefore !== state.away.join()) this.broadcastRoom();
    this.plan(now);
    this.changed();
  }

  private delay(lo: number, hi: number): number {
    return lo + this.rng.int(hi - lo + 1);
  }

  private later(when: number, fn: (now: number) => void): void {
    this.cancels.push(this.deps.schedule.at(when, fn));
  }

  /** Re-arm every timer from the current state. Nothing runs while no human is connected. */
  private plan(now: number): void {
    for (const c of this.cancels) c();
    this.cancels = [];
    const g = this.game;
    if (this.closed || !g || !this.seats.some((s) => s.kind === 'human' && s.conn !== null)) return;
    if (g.phase === 'round_over') {
      this.later(now + ROUND_BREAK_MS, (t) => { if (this.game?.phase === 'round_over') this.startGame(t, this.game); });
      return;
    }
    if (g.phase !== 'playing') return;
    const actor = g.turn;
    const rec = this.seats[actor];
    if (rec.kind === 'bot' || g.away[actor]) this.later(now + this.delay(700, 1400), (t) => this.botStep(actor, t));
    else if (g.deadline !== null) this.later(g.deadline, (t) => this.tryApply({ t: 'timeout', seat: actor }, t, false));
    else if (rec.conn === null) this.later(now + DISCONNECTED_TURN_MS, (t) => this.botStep(actor, t));
    // Bots (and away seats) catching a forgotten call or making their own call out of turn.
    for (let i = 0; i < this.seats.length; i++) {
      if (i === actor || !(this.seats[i].kind === 'bot' || g.away[i])) continue;
      const v = viewFor(g, i, now);
      const othersCatchable = v.catchable.some((s) => s !== i) && g.config.missedCall !== 'auto_draw2';
      if (othersCatchable || v.canCall) this.later(now + this.delay(600, 2000), (t) => this.botStep(i, t));
    }
  }

  private botStep(seat: Seat, now: number): void {
    const g = this.game;
    if (!g || g.phase !== 'playing') return;
    const rec = this.seats[seat];
    const a = botAction(viewFor(g, seat, now), rec.kind === 'bot' ? rec.level ?? 'normal' : 'normal', this.memories[seat], this.rng);
    if (!a) {
      this.plan(now);
      return;
    }
    this.tryApply(a, now, rec.kind === 'human');
  }
}
