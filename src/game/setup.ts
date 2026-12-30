// Dealing a round: S1 to S6 in docs/rules.md, for the Classic, Brutal and Two Sides decks.
import { newDeck, isNumber } from './cards.ts';
import { makeRng, shuffle } from './rng.ts';
import type { Rng } from './rng.ts';
import type { Card, Colour, Config, GameEvent, GameState, RngState, Seat } from './types.ts';
import { COLOURS, DEFAULT_CONFIG } from './types.ts';

export const HAND_SIZE = 7;

export function deadlineFrom(config: Config, now: number): number | null {
  return config.turnSeconds ? now + config.turnSeconds * 1000 : null;
}

/** The colour a hand holds most of (ties: COLOURS order); red for a hand of wilds. */
export function mostHeldColour(hand: Card[]): Colour {
  let best: Colour = 'red', n = -1;
  for (const c of COLOURS) {
    const k = hand.filter((x) => x.colour === c).length;
    if (k > n) { best = c; n = k; }
  }
  return best;
}

/** Rules saved before decks existed are Classic, with the default knock-out limit; the old challenge setting is dropped. */
export function upgradeConfig(c: Config): Config {
  const { challenges: _gone, ...rest } = c as Config & { challenges?: boolean };
  return { ...rest, deck: c.deck ?? 'classic', mercy: c.mercy ?? DEFAULT_CONFIG.mercy };
}

/** A game saved before Brutal or Two Sides existed: Classic rules, nobody out, nothing set aside, light side up. No challenge reveal. */
export function upgradeState(s: GameState): GameState {
  const { reveal: _gone, ...rest } = s as GameState & { reveal?: unknown };
  return { ...rest, config: upgradeConfig(s.config), out: s.out ?? Array(s.players).fill(false), setAside: s.setAside ?? [], side: s.side ?? 'light' };
}

/** The rules a game really plays by: Brutal fixes its own (B1, B5, T4; no jump-in or older start). */
export function gameConfig(c: Config): Config {
  if (c.deck === 'twosides') return { ...c, olderStart: false };   // S5 is a Classic option
  if (c.deck !== 'brutal') return c;
  // E4: one round or first to 500; out players hold no cards, so a lowest-total game would reward them.
  const scoring = c.scoring === 'lowest' ? 'standard' : c.scoring;
  return { ...c, scoring, stacking: 'higher', sevenZero: true, jumpIn: false, drawRule: 'until_playable', forcePlay: true, olderStart: false };
}

export function newGame(o: { players: number; config: Config; rng: RngState; now: number; dealer?: Seat; scores?: number[]; round?: number }): { state: GameState; events: GameEvent[] } {
  const { players, now } = o;
  const config = gameConfig(o.config);
  if (!Number.isInteger(players) || players < 2 || players > 10) throw new Error('players must be 2 to 10');
  const rng: Rng = makeRng(o.rng);
  const dealer = o.dealer ?? rng.int(players);
  const deck = shuffle(rng, newDeck(config.deck, rng));
  const hands: Card[][] = Array.from({ length: players }, () => []);
  for (let k = 0; k < HAND_SIZE; k++) for (let i = 1; i <= players; i++) hands[(dealer + i) % players].push(deck.pop()!);
  // S4: a start card that is not a number goes back at a random place (S5 keeps most of them).
  let start = deck.pop()!;
  while (!isNumber(start) && !(config.olderStart && start.face !== 'wild4')) {
    deck.splice(rng.int(deck.length + 1), 0, start);
    start = deck.pop()!;
  }
  const first = (dealer + 1) % players;
  const state: GameState = {
    config, rng: rng.state(), players, hands, deck, discard: [start],
    colour: start.colour ?? 'red', direction: 1, turn: first, dealer, stack: 0, pending: null,
    called: Array(players).fill(false), catchable: [], deadline: deadlineFrom(config, now),
    missed: Array(players).fill(0), away: Array(players).fill(false), passes: 0, stall: 0,
    scores: o.scores ? o.scores.slice() : Array(players).fill(0), round: o.round ?? 1, phase: 'playing', winners: [],
    out: Array(players).fill(false), setAside: [], side: 'light',
  };
  const events: GameEvent[] = [{ e: 'dealt', dealer, counts: hands.map((h) => h.length) }, { e: 'start_card', card: start }];
  if (config.olderStart) applyOlderStart(state, start, events);
  return { state, events };
}

// S5: the older start-card rules. Ruling: a Wild start card takes the colour the first player holds most.
function applyOlderStart(s: GameState, start: Card, events: GameEvent[]): void {
  const first = s.turn;
  if (start.face === 'draw2') {
    s.hands[first].push(...s.deck.splice(-2).reverse());
    events.push({ e: 'drew', seat: first, count: 2, reason: 'penalty' }, { e: 'skipped', seat: first });
    s.turn = (first + 1) % s.players;
  } else if (start.face === 'skip') {
    events.push({ e: 'skipped', seat: first });
    s.turn = (first + 1) % s.players;
  } else if (start.face === 'reverse') {
    s.direction = -1;
    s.turn = s.dealer;
    events.push({ e: 'reversed', direction: -1 });
  } else if (start.face === 'wild') {
    s.colour = mostHeldColour(s.hands[first]);
  }
}

export function nextRound(s: GameState, now: number): { state: GameState; events: GameEvent[] } {
  return newGame({ players: s.players, config: s.config, rng: s.rng, now, dealer: (s.dealer + 1) % s.players, scores: s.scores, round: s.round + 1 });
}
