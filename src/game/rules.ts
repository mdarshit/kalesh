// Which card a seat may play right now: T1, T3, A3, A4, H1, H3.
import { drawValue, isWild } from './cards.ts';
import type { Card, Colour, Face, GameState, Seat } from './types.ts';

/** Wilds legal only without a card of the colour in play (A3, A4). */
export const STRICT_WILDS: ReadonlySet<Face> = new Set(['wild4', 'wild2', 'wildColour']);

export function holdsColour(hand: Card[], colour: Colour): boolean {
  return hand.some((c) => c.colour === colour);
}

export function top(s: GameState): Card {
  return s.discard[s.discard.length - 1];
}

/** Can a draw card go on the pending stack (H1)? */
export function canStack(s: GameState, card: Card): boolean {
  const t = top(s);
  if (!drawValue(card)) return false;
  if (s.config.stacking === 'same_card') return card.face === t.face;
  if (s.config.stacking === 'higher') return drawValue(card) >= drawValue(t);
  return false;
}

export function canPlay(s: GameState, seat: Seat, card: Card): boolean {
  if (s.phase !== 'playing') return false;
  if (!s.hands[seat]?.some((c) => c.id === card.id)) return false;
  const t = top(s);
  if (seat !== s.turn) {
    // H3 jump-in: an identical card, never a wild, never during a stack or a pending choice.
    return s.config.jumpIn && !isWild(card) && s.stack === 0 && s.pending === null && card.colour === t.colour && card.face === t.face;
  }
  const p = s.pending;
  if (p?.kind === 'drawn') return p.seat === seat && card.id === p.cardId;
  if (p?.kind === 'roulette' || p?.kind === 'colour') return false;
  if (s.stack > 0) return canStack(s, card);
  if (STRICT_WILDS.has(card.face)) return !holdsColour(s.hands[seat], s.colour);
  if (isWild(card)) return true;
  return card.colour === s.colour || card.face === t.face;
}

/** Seats whose catch window is open at `now` (K2, K3). */
export function catchableSeats(s: GameState, now: number): Seat[] {
  return s.catchable.filter((w) => w.until === null || now < w.until).map((w) => w.seat);
}

/** K1: with 2 cards on your turn, or right after dropping to 1 while your window is open. */
export function canCallNow(s: GameState, seat: Seat, now: number): boolean {
  if (s.phase !== 'playing' || s.called[seat]) return false;
  const n = s.hands[seat].length;
  return (s.turn === seat && n === 2) || (n === 1 && catchableSeats(s, now).includes(seat));
}
