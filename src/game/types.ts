// Shared types for the Kalesh rules engine (Classic, Brutal and Two Sides decks). Rule ids refer to docs/rules.md.

export type Colour = 'red' | 'yellow' | 'green' | 'blue';
export const COLOURS: readonly Colour[] = ['red', 'yellow', 'green', 'blue'];

export type NumberFace = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9';
export type Face = NumberFace | 'skip' | 'reverse' | 'draw2' | 'wild' | 'wild4'
  // Brutal (D3)
  | 'draw4' | 'skipAll' | 'discardAll' | 'wildRev4' | 'wild6' | 'wild10' | 'roulette'
  // Two Sides (D2): light Draw One, Flip, Wild Draw Two; dark Draw Five, Wild Draw Colour (and Skip Everyone, Flip)
  | 'draw1' | 'flip' | 'wild2' | 'draw5' | 'wildColour';
export type Deck = 'classic' | 'brutal' | 'twosides';
/** Two Sides: which side of the cards is up (S6: light first). Classic and Brutal stay light. */
export type Side = 'light' | 'dark';

/** Colours of the Two Sides dark faces (D2). */
export type DarkColour = 'pink' | 'teal' | 'orange' | 'purple';
export const DARK_COLOURS: readonly DarkColour[] = ['pink', 'teal', 'orange', 'purple'];
export type CardColour = Colour | DarkColour;
/**
 * The dark faces use the same four colour slots as the light ones: the engine only compares slots, and the screens
 * name and draw a slot by the side up (red is pink on the dark side, yellow teal, green orange, blue purple).
 */
export const DARK_OF: Readonly<Record<Colour, DarkColour>> = { red: 'pink', yellow: 'teal', green: 'orange', blue: 'purple' };

/** One face of a card. Wilds have colour null. */
export interface CardFaceUp {
  readonly colour: Colour | null;
  readonly face: Face;
}

/**
 * Every card has its own id (Classic 0..107, Brutal 0..167, Two Sides 0..111). colour and face are the face up.
 * Two Sides cards also carry the face down (`other`); a Flip swaps the two on every card (A5).
 */
export interface Card extends CardFaceUp {
  readonly id: number;
  readonly other?: CardFaceUp;
}

export type Seat = number;
export type BotLevel = 'easy' | 'normal' | 'hard';
export type RngState = [number, number, number, number];

export interface Config {
  deck: Deck;
  /**
   * Brutal mercy rule (B6): this many cards puts a player out for the round. There is no "off": without
   * knock-outs, bot test games ran past 40,000 moves without ending (2026-12-11).
   */
  mercy: 20 | 25 | 30;
  stacking: 'off' | 'same_card' | 'higher';
  sevenZero: boolean;
  jumpIn: boolean;
  drawRule: 'one' | 'until_playable';
  forcePlay: boolean;
  catchGrace: boolean;
  turnSeconds: 0 | 15 | 30 | 60;
  scoring: 'standard' | 'lowest' | 'single_round';
  olderStart: boolean;
  missedCall: 'others_catch' | 'auto_draw2';
  /** Privacy mode: nobody sees how many cards the others hold. */
  hideCounts: boolean;
}

export const DEFAULT_CONFIG: Config = {
  deck: 'classic',
  mercy: 25,
  stacking: 'off',
  sevenZero: false,
  jumpIn: false,
  drawRule: 'one',
  forcePlay: false,
  catchGrace: false,
  turnSeconds: 30,
  scoring: 'standard',
  olderStart: false,
  missedCall: 'others_catch',
  hideCounts: false,
};

export interface GameState {
  config: Config;
  rng: RngState;
  players: number;
  /** Last element of deck and discard is the top. */
  hands: Card[][];
  deck: Card[];
  discard: Card[];
  colour: Colour;
  direction: 1 | -1;
  turn: Seat;
  dealer: Seat;
  /** Pending draw total while stacking is on, else 0. */
  stack: number;
  pending: Pending | null;
  /** A valid Kalesh call for the seat's current one-card hand. */
  called: boolean[];
  /** Open catch windows (K2). until null: open until the next player acts; a number: a deadline in ms (K3). */
  catchable: { seat: Seat; until: number | null }[];
  deadline: number | null;
  missed: number[];
  away: boolean[];
  /** Consecutive passes with nothing left to draw (T6). */
  passes: number;
  /** Turns in a row in which nobody played a card from their hand (T6, stalled round). */
  stall: number;
  scores: number[];
  round: number;
  phase: 'playing' | 'round_over' | 'game_over';
  winners: Seat[];
  /** Two Sides: the side up (S6, A5). Always light in Classic and Brutal. */
  side: Side;
  /** Brutal mercy rule (B6): seats knocked out for this round. */
  out: boolean[];
  /** Cards of knocked-out seats, shuffled back in at the next reshuffle (T5). */
  setAside: Card[];
}

export type Pending =
  | { kind: 'drawn'; seat: Seat; cardId: number }
  /** B4: `seat` must name a colour for the Colour Roulette `by` played. */
  | { kind: 'roulette'; seat: Seat; by: Seat }
  /** A5: a Flip turned up a wild; the player who flipped names its colour. */
  | { kind: 'colour'; seat: Seat };

export type PlayerAction =
  | { t: 'play'; seat: Seat; cardId: number; colour?: Colour; target?: Seat }
  | { t: 'draw'; seat: Seat }
  | { t: 'keep'; seat: Seat }
  | { t: 'kalesh'; seat: Seat }
  | { t: 'catch'; seat: Seat; target: Seat }
  /** B4: the player hit by a Colour Roulette names a colour; A5: the flipper names the colour of a wild turned up. */
  | { t: 'name'; seat: Seat; colour: Colour }
  | { t: 'back'; seat: Seat };

export type Action = PlayerAction | { t: 'timeout'; seat: Seat };

export type GameEvent =
  | { e: 'dealt'; dealer: Seat; counts: number[] }
  | { e: 'start_card'; card: Card }
  | { e: 'played'; seat: Seat; card: Card; colour: Colour; jumpIn: boolean }
  | { e: 'drew'; seat: Seat; count: number; reason: 'draw' | 'penalty' | 'stack' | 'caught' | 'missed_call' }
  | { e: 'skipped'; seat: Seat }
  | { e: 'reversed'; direction: 1 | -1 }
  | { e: 'swapped'; a: Seat; b: Seat }
  | { e: 'passed_hands'; direction: 1 | -1 }
  | { e: 'kalesh'; seat: Seat }
  | { e: 'caught'; seat: Seat; by: Seat }
  | { e: 'kept'; seat: Seat }
  | { e: 'passed'; seat: Seat }
  | { e: 'reshuffled' }
  | { e: 'timeout'; seat: Seat }
  | { e: 'away'; seat: Seat; away: boolean }
  | { e: 'knocked_out'; seat: Seat }
  /** A6: everyone else is skipped; the same player plays again. */
  | { e: 'skipped_all'; seat: Seat }
  /** B3: the other cards of the Discard All's colour, put down under it. */
  | { e: 'discarded'; seat: Seat; cards: Card[] }
  /** B4: the colour named and the cards turned over, face up, in order. */
  | { e: 'roulette'; seat: Seat; colour: Colour; cards: Card[] }
  /** A5: `seat` played a Flip: every card turned over and `side` is now up. */
  | { e: 'flipped'; seat: Seat; side: Side }
  /** A5: the flipper named the colour of the wild a Flip turned up. */
  | { e: 'named'; seat: Seat; colour: Colour }
  | { e: 'round_over'; winners: Seat[]; points: number[]; scores: number[] }
  | { e: 'game_over'; winners: Seat[] };

export type RefusalCode = 'not_your_turn' | 'no_such_card' | 'illegal_card' | 'need_colour' | 'bad_target' | 'not_allowed' | 'game_over';

export type ApplyResult = { ok: true; state: GameState; events: GameEvent[] } | { ok: false; error: RefusalCode };

export interface SeatView {
  you: Seat | null;
  hand: Card[];
  /** Cards in each hand; null where privacy mode hides it. */
  counts: (number | null)[];
  /** Brutal (B6): seats knocked out for this round. */
  out: boolean[];
  top: Card;
  colour: Colour;
  direction: 1 | -1;
  turn: Seat;
  dealer: Seat;
  deckCount: number;
  stack: number;
  pending: { kind: 'drawn'; seat: Seat; cardId: number | null } | { kind: 'roulette'; seat: Seat; by: Seat } | { kind: 'colour'; seat: Seat } | null;
  called: boolean[];
  catchable: Seat[];
  deadline: number | null;
  away: boolean[];
  scores: number[];
  round: number;
  phase: GameState['phase'];
  winners: Seat[];
  /** Two Sides: the side up. */
  side: Side;
  /**
   * Two Sides (A7): per seat, the faces down of its cards in the order held. Null for yourself, for seats that are out,
   * for everyone when privacy mode is on, and in the other decks.
   */
  backs: (CardFaceUp[] | null)[];
  /** Two Sides (A7): the face down of the deck's top card, or null. */
  deckBack: CardFaceUp | null;
  legal: number[];
  canCall: boolean;
  config: Config;
}
