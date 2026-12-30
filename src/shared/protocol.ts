// Messages between the browser and the server. Every client message is checked by parseClientMsg.
import { COLOURS, DEFAULT_CONFIG } from '../game/types.ts';
import type { BotLevel, Config, GameEvent, PlayerAction, RefusalCode, Seat, SeatView } from '../game/types.ts';

export type StyleId = 'neon' | 'flat' | 'bauhaus' | 'paper' | 'comic' | 'clay' | 'truck' | 'block' | 'kolam' | 'jaali' | 'warli';
export const STYLE_IDS: readonly StyleId[] = ['neon', 'flat', 'bauhaus', 'paper', 'comic', 'clay', 'truck', 'block', 'kolam', 'jaali', 'warli'];
export type Faces = 'colour' | 'mono';

export interface RoomSettings { config: Config; style: StyleId; faces: Faces }
/** New rooms start in Truck Art (an Indian style as the default) with colourful cards. */
export const DEFAULT_SETTINGS: RoomSettings = { config: DEFAULT_CONFIG, style: 'truck', faces: 'colour' };

export const MAX_SEATS = 10;
export const MAX_MESSAGE_BYTES = 4096;

export interface PublicSeat { name: string; kind: 'human' | 'bot'; level: BotLevel | null; connected: boolean; away: boolean }
export interface RoomInfo {
  code: string; you: Seat | null; token: string | null; host: Seat; seats: PublicSeat[]; watchers: string[];
  settings: RoomSettings; locked: boolean; stage: 'lobby' | 'playing';
}

export const STICKERS = ['Arre!', 'Wah!', 'Bas kar', 'Oye!', 'Kalesh!', 'GG'] as const;
export const THROWABLES = ['chappal', 'paper', 'flower'] as const;
export const BOT_LEVELS: readonly BotLevel[] = ['easy', 'normal', 'hard'];

export type HostOp =
  | { op: 'settings'; settings: RoomSettings } | { op: 'start' } | { op: 'add_bot'; level: BotLevel }
  | { op: 'remove'; seat: Seat } | { op: 'make_host'; seat: Seat } | { op: 'lock'; locked: boolean }
  | { op: 'next_round' } | { op: 'rematch' } | { op: 'end' };

export type ClientMsg =
  | { m: 'create'; name: string } | { m: 'join'; code: string; name: string; token?: string }
  | { m: 'act'; action: PlayerAction } | { m: 'host'; op: HostOp }
  | { m: 'react'; kind: 'sticker'; item: number } | { m: 'react'; kind: 'throw'; item: number; target: Seat }
  | { m: 'leave' } | { m: 'ping' };

export type ErrorCode = RefusalCode | 'bad_message' | 'no_room' | 'room_full' | 'locked' | 'not_host' | 'slow_down' | 'too_many_rooms' | 'bad_name' | 'not_now';

export type ServerMsg =
  | { m: 'room'; room: RoomInfo } | { m: 'state'; view: SeatView; events: GameEvent[] }
  | { m: 'react'; from: Seat; kind: 'sticker' | 'throw'; item: number; target?: Seat }
  | { m: 'error'; code: ErrorCode } | { m: 'closed'; reason: 'ended' | 'removed' | 'expired' } | { m: 'pong' };

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isInt = (v: unknown, lo: number, hi: number): v is number => typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;
const isStr = (v: unknown, max: number): v is string => typeof v === 'string' && v.length <= max;
const oneOf = <T>(v: unknown, xs: readonly T[]): v is T => xs.includes(v as T);
const seatOk = (v: unknown): v is number => isInt(v, 0, MAX_SEATS - 1);

function parseConfig(v: unknown): Config | null {
  if (!isObj(v)) return null;
  const c = {
    stacking: v.stacking, sevenZero: v.sevenZero, jumpIn: v.jumpIn, drawRule: v.drawRule, forcePlay: v.forcePlay,
    catchGrace: v.catchGrace, turnSeconds: v.turnSeconds, scoring: v.scoring,
    olderStart: v.olderStart, missedCall: v.missedCall, hideCounts: v.hideCounts ?? false,
    // Settings saved before decks existed are Classic, with the default knock-out limit.
    deck: v.deck ?? 'classic', mercy: v.mercy ?? 25,
  };
  const bools = [c.sevenZero, c.jumpIn, c.forcePlay, c.catchGrace, c.olderStart, c.hideCounts].every((b) => typeof b === 'boolean');
  if (!bools || !oneOf(c.stacking, ['off', 'same_card', 'higher']) || !oneOf(c.drawRule, ['one', 'until_playable']) ||
    !oneOf(c.turnSeconds, [0, 15, 30, 60]) || !oneOf(c.scoring, ['standard', 'lowest', 'single_round']) ||
    !oneOf(c.missedCall, ['others_catch', 'auto_draw2']) || !oneOf(c.deck, ['classic', 'brutal', 'twosides']) || !oneOf(c.mercy, [20, 25, 30])) return null;
  return c as Config;
}

export function parseSettings(v: unknown): RoomSettings | null {
  if (!isObj(v) || !oneOf(v.style, STYLE_IDS) || !oneOf(v.faces, ['colour', 'mono'] as const)) return null;
  const config = parseConfig(v.config);
  return config ? { config, style: v.style, faces: v.faces } : null;
}

function parseAction(v: unknown): PlayerAction | null {
  if (!isObj(v) || !seatOk(v.seat)) return null;
  const seat = v.seat;
  switch (v.t) {
    case 'play': {
      if (!isInt(v.cardId, 0, 167)) return null;
      const a: PlayerAction = { t: 'play', seat, cardId: v.cardId };
      if (v.colour !== undefined) { if (!oneOf(v.colour, COLOURS)) return null; a.colour = v.colour; }
      if (v.target !== undefined) { if (!seatOk(v.target)) return null; a.target = v.target; }
      return a;
    }
    case 'catch': return seatOk(v.target) ? { t: 'catch', seat, target: v.target } : null;
    case 'name': return oneOf(v.colour, COLOURS) ? { t: 'name', seat, colour: v.colour } : null;
    case 'draw': case 'keep': case 'kalesh': case 'back':
      return { t: v.t, seat };
    default: return null;
  }
}

function parseHostOp(v: unknown): HostOp | null {
  if (!isObj(v)) return null;
  switch (v.op) {
    case 'settings': { const settings = parseSettings(v.settings); return settings ? { op: 'settings', settings } : null; }
    case 'add_bot': return oneOf(v.level, BOT_LEVELS) ? { op: 'add_bot', level: v.level } : null;
    case 'remove': case 'make_host': return seatOk(v.seat) ? { op: v.op, seat: v.seat } : null;
    case 'lock': return typeof v.locked === 'boolean' ? { op: 'lock', locked: v.locked } : null;
    case 'start': case 'next_round': case 'rematch': case 'end': return { op: v.op };
    default: return null;
  }
}

export function parseClientMsg(raw: string): ClientMsg | null {
  if (raw.length > MAX_MESSAGE_BYTES || new TextEncoder().encode(raw).length > MAX_MESSAGE_BYTES) return null;
  let v: unknown;
  try { v = JSON.parse(raw); } catch { return null; }
  if (!isObj(v)) return null;
  switch (v.m) {
    case 'ping': case 'leave': return { m: v.m };
    case 'create': return isStr(v.name, 200) ? { m: 'create', name: v.name } : null;
    case 'join': {
      if (!isStr(v.code, 8) || !/^[A-Za-z0-9]{4}$/.test(v.code) || !isStr(v.name, 200)) return null;
      const msg: ClientMsg = { m: 'join', code: v.code.toUpperCase(), name: v.name };
      if (v.token !== undefined) { if (!isStr(v.token, 128)) return null; msg.token = v.token; }
      return msg;
    }
    case 'act': { const action = parseAction(v.action); return action ? { m: 'act', action } : null; }
    case 'host': { const op = parseHostOp(v.op); return op ? { m: 'host', op } : null; }
    case 'react':
      if (v.kind === 'sticker') return isInt(v.item, 0, STICKERS.length - 1) ? { m: 'react', kind: 'sticker', item: v.item } : null;
      if (v.kind === 'throw') return isInt(v.item, 0, THROWABLES.length - 1) && seatOk(v.target) ? { m: 'react', kind: 'throw', item: v.item, target: v.target } : null;
      return null;
    default: return null;
  }
}
