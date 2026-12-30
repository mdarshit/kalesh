// What one seat may see (F2, A7). Spectators pass seat null.
import { canCallNow, canPlay, catchableSeats, top } from './rules.ts';
import type { Card, CardFaceUp, GameEvent, GameState, Seat, SeatView } from './types.ts';

/** A card as its holder sees it: the face up only (nobody sees the face down of their own cards or the pile). */
const upOnly = (c: Card): Card => ({ id: c.id, colour: c.colour, face: c.face });
const faceOnly = (f: CardFaceUp): CardFaceUp => ({ colour: f.colour, face: f.face });

/** Events as players get them: cards show their face up only (F2). */
export function eventsFor(events: GameEvent[]): GameEvent[] {
  return events.map((e) => {
    switch (e.e) {
      case 'start_card':
      case 'played': return { ...e, card: upOnly(e.card) };
      case 'discarded':
      case 'roulette': return { ...e, cards: e.cards.map(upOnly) };
      default: return e;
    }
  });
}

export function viewFor(s: GameState, seat: Seat | null, now: number): SeatView {
  const hand = seat === null ? [] : s.hands[seat].map(upOnly);
  const two = s.config.deck === 'twosides';
  const deckTop = s.deck[s.deck.length - 1];
  const p = s.pending;
  const myMove = seat !== null && s.phase === 'playing' && (p ? p.seat === seat : s.turn === seat);
  const mayJump = seat !== null && s.phase === 'playing' && s.turn !== seat && s.config.jumpIn;
  const legal = myMove || mayJump ? hand.filter((c) => canPlay(s, seat!, c)).map((c) => c.id) : [];
  const catchable = catchableSeats(s, now);
  const canCall = seat !== null && canCallNow(s, seat, now);
  return {
    you: seat, hand, counts: s.hands.map((h, i) => (s.config.hideCounts && i !== seat ? null : h.length)), top: upOnly(top(s)), colour: s.colour, direction: s.direction,
    out: s.out.slice(), turn: s.turn, dealer: s.dealer, deckCount: s.deck.length, stack: s.stack,
    pending: !p ? null : p.kind === 'drawn' ? { kind: 'drawn', seat: p.seat, cardId: p.seat === seat ? p.cardId : null } : p.kind === 'colour' ? { kind: 'colour', seat: p.seat } : { kind: p.kind, seat: p.seat, by: p.by },
    called: s.called.slice(), catchable, deadline: s.deadline, away: s.away.slice(), scores: s.scores.slice(),
    round: s.round, phase: s.phase, winners: s.winners.slice(),
    side: s.side,
    backs: s.hands.map((h, i) => (!two || i === seat || s.out[i] || s.config.hideCounts ? null : h.map((c) => faceOnly(c.other!)))),
    deckBack: two && deckTop?.other ? faceOnly(deckTop.other) : null,
    legal, canCall, config: s.config,
  };
}
