// Shared moves inside a reducer step: seats, drawing, reshuffling, ending a round.
import { cardPoints } from './cards.ts';
import { shuffle } from './rng.ts';
import type { Rng } from './rng.ts';
import { scoreRound } from './scoring.ts';
import { deadlineFrom } from './setup.ts';
import type { Card, Colour, GameEvent, GameState, Seat } from './types.ts';

/** One reducer step's working set. `s` is a private copy and may be changed. */
export interface Ctx {
  s: GameState;
  ev: GameEvent[];
  rng: Rng;
  now: number;
  /** Set when this step played a card that was in the hand before the turn (not the card just drawn). */
  fromHand?: boolean;
}

/** The seat `steps` places on in the direction of play (negative: backwards), stepping over seats that are out (B6). */
export function nextSeat(s: GameState, from: Seat, steps = 1): Seat {
  const n = s.players, dir = s.direction * Math.sign(steps);
  let at = from;
  for (let k = 0; k < Math.abs(steps); k++) {
    do at = (((at + dir) % n) + n) % n; while (s.out[at] && at !== from);
  }
  return at;
}

/** Seats still in the round. */
export function seatsIn(s: GameState): Seat[] {
  return s.out.flatMap((o, i) => (o ? [] : [i]));
}

export function handTotal(hand: Card[], deck: GameState['config']['deck'] = 'classic'): number {
  return hand.reduce((k, c) => k + cardPoints(c, deck), 0);
}

/** T5: refill the deck from the discard pile (all but its top) and any set-aside cards. False when there is nothing to refill. */
function refill(c: Ctx): boolean {
  const { s } = c;
  if (s.deck.length) return true;
  if (s.discard.length < 2 && !s.setAside.length) return false;
  const top = s.discard.pop()!;
  s.deck = shuffle(c.rng, [...s.discard, ...s.setAside]);
  s.discard = [top];
  s.setAside = [];
  c.ev.push({ e: 'reshuffled' });
  return true;
}

/** Take one card from the deck into a hand, or null when nothing is left to draw. */
export function drawOne(c: Ctx, seat: Seat): Card | null {
  if (!refill(c)) return null;
  const card = c.s.deck.pop()!;
  c.s.hands[seat].push(card);
  return card;
}

/** A5: every card turns over in place (hands, deck, discard, set-aside; order kept) and the other side is up. */
export function flipAll(s: GameState): void {
  const turn = (c: Card): Card => (c.other ? { id: c.id, colour: c.other.colour, face: c.other.face, other: { colour: c.colour, face: c.face } } : c);
  s.hands = s.hands.map((h) => h.map(turn));
  s.deck = s.deck.map(turn);
  s.discard = s.discard.map(turn);
  s.setAside = s.setAside.map(turn);
  s.side = s.side === 'dark' ? 'light' : 'dark';
}

/** B4, A4: take cards until one of `colour` comes (kept with the rest). Stops when nothing is left to draw. */
export function drawUntil(c: Ctx, seat: Seat, colour: Colour): Card[] {
  const cards: Card[] = [];
  let card: Card | null;
  do {
    card = drawOne(c, seat);
    if (card) cards.push(card);
  } while (card && card.colour !== colour);
  return cards;
}

/** A draw penalty: n cards, or until the colour in play (Wild Draw Colour), plus `extra` (C3). Emits one drew event. */
export function takePenalty(c: Ctx, seat: Seat, penalty: number | 'colour', reason: Extract<GameEvent, { e: 'drew' }>['reason'], extra = 0): void {
  if (penalty !== 'colour') { drawCards(c, seat, penalty + extra, reason); return; }
  let got = drawUntil(c, seat, c.s.colour).length;
  for (let k = 0; k < extra && drawOne(c, seat); k++) got++;
  if (got) c.ev.push({ e: 'drew', seat, count: got, reason });
}

/** Draw up to n cards (fewer when the deck and discard run dry). Emits one drew event. */
export function drawCards(c: Ctx, seat: Seat, n: number, reason: Extract<GameEvent, { e: 'drew' }>['reason']): number {
  let got = 0;
  while (got < n && drawOne(c, seat)) got++;
  if (got) c.ev.push({ e: 'drew', seat, count: got, reason });
  return got;
}

/** Score the round and move to round_over or game_over (E2, E5). */
export function endRound(c: Ctx, roundWinners: Seat[]): void {
  const { s } = c;
  const r = scoreRound(s, roundWinners);
  s.scores = r.scores;
  s.phase = r.gameOver ? 'game_over' : 'round_over';
  s.winners = r.gameOver ? r.winners : roundWinners.slice();
  s.pending = null;
  s.stack = 0;
  s.catchable = [];
  s.deadline = null;
  c.ev.push({ e: 'round_over', winners: roundWinners.slice(), points: r.points, scores: r.scores.slice() });
  if (r.gameOver) c.ev.push({ e: 'game_over', winners: r.winners.slice() });
}

/** T6: nobody can move; the lowest hand total among seats still in wins the round (ties share it). */
export function endRoundLowest(c: Ctx): void {
  const totals = c.s.hands.map((h, i) => (c.s.out[i] ? Infinity : handTotal(h, c.s.config.deck)));
  const min = Math.min(...totals);
  endRound(c, totals.flatMap((t, i) => (t === min ? [i] : [])));
}

/**
 * B6, B7, R5: after an action, a seat still in with the knock-out limit or more cards is out for the round. Its cards
 * are set aside, its pending choice and catch window go, and the turn moves on if it was theirs. One seat left wins.
 */
export function mercy(c: Ctx): void {
  const { s } = c;
  if (s.config.deck !== 'brutal' || s.phase !== 'playing') return;
  for (let seat = 0; seat < s.players; seat++) {
    if (s.out[seat] || s.hands[seat].length < s.config.mercy) continue;
    s.out[seat] = true;
    s.setAside.push(...s.hands[seat]);
    s.hands[seat] = [];
    s.called[seat] = false;
    s.catchable = s.catchable.filter((w) => w.seat !== seat);
    if (s.pending?.seat === seat) s.pending = null;
    c.ev.push({ e: 'knocked_out', seat });
  }
  const left = seatsIn(s);
  if (left.length === 1) return endRound(c, left);
  if (s.out[s.turn]) {
    s.turn = nextSeat(s, s.turn);
    s.deadline = deadlineFrom(s.config, c.now);
  }
}
