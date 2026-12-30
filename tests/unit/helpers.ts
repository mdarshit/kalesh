// Test helpers: hand-built game states and named cards.
import { newDeck } from '../../src/game/cards.ts';
import { gameConfig, newGame } from '../../src/game/setup.ts';
import { apply } from '../../src/game/apply.ts';
import { makeRng, seedFrom } from '../../src/game/rng.ts';
import { DEFAULT_CONFIG } from '../../src/game/types.ts';
import type { Action, Card, Colour, Config, Face, GameEvent, GameState, Pending, Side } from '../../src/game/types.ts';

const deck = newDeck();
/** The n-th card of a colour and face from a fresh deck (wilds: colour null). */
export function card(colour: Colour | null, face: Face, n = 0): Card {
  const all = deck.filter((c) => c.colour === colour && c.face === face);
  return all[n];
}
export const red5 = card('red', '5'), red9 = card('red', '9'), red3 = card('red', '3'), red7 = card('red', '7');
export const blue5 = card('blue', '5'), blue9 = card('blue', '9'), green2 = card('green', '2');
export const wild = card(null, 'wild'), wild4 = card(null, 'wild4');

const brutalDeck = newDeck('brutal');
/** The n-th card of a colour and face from a fresh Brutal deck (wilds: colour null). */
export function bcard(colour: Colour | null, face: Face, n = 0): Card {
  return brutalDeck.filter((c) => c.colour === colour && c.face === face)[n];
}
/** Up to 32 Brutal cards numbered 1 to 4, filler for big hands: tests that use it name no 1 to 4 cards. */
export function filler(n: number, from = 0): Card[] {
  return brutalDeck.filter((c) => /^[1-4]$/.test(c.face)).slice(from, from + n);
}

const twoDeck = newDeck('twosides', makeRng(seedFrom(7)));
/** A card turned over: its face down comes up. */
export function turned(c: Card): Card {
  return { id: c.id, colour: c.other!.colour, face: c.other!.face, other: { colour: c.colour, face: c.face } };
}
/** The n-th card of the fixed Two Sides deck with this face, as it lies with `side` up (wilds: colour null). */
export function tcard(colour: Colour | null, face: Face, n = 0, side: Side = 'light'): Card {
  const all = side === 'light' ? twoDeck.filter((c) => c.colour === colour && c.face === face) : twoDeck.filter((c) => c.other!.colour === colour && c.other!.face === face).map(turned);
  return all[n];
}

/** A seeded 2-player game (seat 0 to play) with fields replaced. */
export function stateWith(partial: Partial<GameState>): GameState {
  const players = partial.hands?.length ?? 2;
  const { state } = newGame({ players, config: DEFAULT_CONFIG, rng: [1, 2, 3, 4], now: 0, dealer: players - 1 });
  return { ...state, ...partial };
}

/**
 * A consistent table: the deck holds every card not in a hand or the discard, so the total stays the deck size.
 * deckTop lists cards to put on top of the deck, last = top.
 */
export function build(o: {
  hands: Card[][]; discard: Card[]; colour?: Colour; turn?: number; direction?: 1 | -1;
  config?: Partial<Config>; deckTop?: Card[]; deck?: Card[]; stack?: number; pending?: Pending | null;
  out?: boolean[]; setAside?: Card[]; side?: Side;
}): GameState {
  const config = gameConfig({ ...DEFAULT_CONFIG, ...o.config });
  const used = new Set([...o.hands.flat(), ...o.discard, ...(o.deckTop ?? []), ...(o.setAside ?? [])].map((c) => c.id));
  const side = o.side ?? 'light';
  const fresh = config.deck === 'twosides' ? twoDeck.map((c) => (side === 'dark' ? turned(c) : c)) : newDeck(config.deck);
  const deck = o.deck ?? [...fresh.filter((c) => !used.has(c.id)), ...(o.deckTop ?? [])];
  const n = o.hands.length;
  return {
    config, rng: seedFrom(1), players: n, hands: o.hands.map((h) => h.slice()),
    deck, discard: o.discard.slice(), colour: o.colour ?? o.discard[o.discard.length - 1].colour ?? 'red',
    direction: o.direction ?? 1, turn: o.turn ?? 0, dealer: n - 1, stack: o.stack ?? 0, pending: o.pending ?? null,
    called: Array(n).fill(false), catchable: [], deadline: 30000, missed: Array(n).fill(0),
    away: Array(n).fill(false), passes: 0, stall: 0, scores: Array(n).fill(0), round: 1, phase: 'playing', winners: [],
    out: o.out ?? Array(n).fill(false), setAside: o.setAside?.slice() ?? [], side,
  };
}

export function total(s: GameState): number {
  return s.hands.reduce((k, h) => k + h.length, 0) + s.deck.length + s.discard.length + s.setAside.length;
}

/** Apply and insist it was accepted. */
export function must(s: GameState, a: Action, now = 1000): { state: GameState; events: GameEvent[] } {
  const r = apply(s, a, now);
  if (!r.ok) throw new Error(`refused: ${r.error} for ${JSON.stringify(a)}`);
  return r;
}
