// What the page knows about the room it is in, built from server messages.
import { useSyncExternalStore } from 'react';
import type { GameEvent, Seat, SeatView } from '../../game/types.ts';
import type { ClientMsg, ErrorCode, RoomInfo, ServerMsg } from '../../shared/protocol.ts';
import { describe, sideAfter } from '../table/words.ts';
import { connect } from './socket.ts';
import type { Connection, Status } from './socket.ts';

const LOG_MAX = 200;
export interface Reaction { id: number; from: Seat; kind: 'sticker' | 'throw'; item: number; target?: Seat }
export interface RoomState {
  status: Status;
  room: RoomInfo | null;
  view: SeatView | null;
  events: GameEvent[];
  error: ErrorCode | null;
  closed: 'ended' | 'removed' | 'expired' | null;
  log: string[];
  lastRound: { winners: Seat[]; points: number[] } | null;
  reactions: Reaction[];
}
export interface RoomStore {
  get(): RoomState;
  subscribe(fn: () => void): () => void;
  send(m: ClientMsg): void;
  clearError(): void;
  /** Make a new room: forgets the room held now, so the next room message is the new one. */
  create(name: string): void;
  /** Leave the room for good: tell the server and forget the seat. */
  leave(): void;
  reset(): void;
}

const EMPTY = (status: Status): RoomState => ({ status, room: null, view: null, events: [], error: null, closed: null, log: [], lastRound: null, reactions: [] });

export function createRoomStore(conn: Connection): RoomStore {
  let state = EMPTY(conn.status);
  let seq = 0;
  const subs = new Set<() => void>();
  const set = (next: Partial<RoomState>) => { state = { ...state, ...next }; for (const f of subs) f(); };
  const names = () => (state.room ? state.room.seats.map((s, i) => (i === state.room!.you ? 'You' : s.name)) : []);

  conn.onStatus((status) => set({ status }));
  conn.on((m: ServerMsg) => {
    switch (m.m) {
      case 'room': {
        const changed = state.room !== null && state.room.code !== m.room.code;
        set(changed ? { ...EMPTY(state.status), room: m.room } : { room: m.room, closed: null });
        return;
      }
      case 'state': {
        const nm = names();
        const log = [...state.log];
        let lastRound = state.lastRound;
        let side = state.view?.side ?? 'light';
        for (const e of m.events) {
          side = sideAfter(e, side);
          const line = describe(e, nm, side);
          if (line) log.push(line);
          if (e.e === 'round_over') lastRound = { winners: e.winners, points: e.points };
          if (e.e === 'dealt') lastRound = null;
        }
        set({ view: m.view, events: m.events, log: log.length > LOG_MAX ? log.slice(-LOG_MAX) : log, lastRound });
        return;
      }
      case 'react':
        set({ reactions: [...state.reactions.slice(-9), { id: ++seq, from: m.from, kind: m.kind, item: m.item, target: m.target }] });
        return;
      case 'error':
        // The room went away while we were gone (ended, or pruned after a restart): say so instead of freezing.
        if (m.code === 'no_room' && state.room) { set({ ...EMPTY(state.status), closed: 'expired' }); return; }
        set({ error: m.code });
        return;
      case 'closed': set({ ...EMPTY(state.status), closed: m.reason }); return;
      case 'pong': return;
    }
  });
  return {
    get: () => state,
    subscribe(fn) { subs.add(fn); return () => { subs.delete(fn); }; },
    send: (m) => conn.send(m),
    clearError: () => set({ error: null }),
    create(name) { set(EMPTY(state.status)); conn.send({ m: 'create', name }); },
    leave() { conn.send({ m: 'leave' }); conn.forget(); set(EMPTY(state.status)); },
    reset() { set(EMPTY(state.status)); },
  };
}

let shared: RoomStore | null = null;
/** The page's one connection, opened on first use. */
export function roomStore(): RoomStore {
  if (!shared) {
    const url = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
    shared = createRoomStore(connect(url));
  }
  return shared;
}

export function useRoom(): RoomState & { store: RoomStore } {
  const store = roomStore();
  const s = useSyncExternalStore(store.subscribe, store.get, store.get);
  return { ...s, store };
}
