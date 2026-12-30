// Card names and log lines. Colour names are Red, Yellow, Green, Blue; on the dark side of Two Sides the same colour
// slots are Pink, Teal, Orange, Purple (D2).
import type { Card, CardFaceUp, Colour, GameEvent, Seat, Side } from '../../game/types.ts';

export const COLOUR_NAME: Record<Colour, string> = { red: 'Red', yellow: 'Yellow', green: 'Green', blue: 'Blue' };
export const DARK_NAME: Record<Colour, string> = { red: 'Pink', yellow: 'Teal', green: 'Orange', blue: 'Purple' };
/** A colour slot's name on a side. */
export const colourName = (c: Colour, side: Side = 'light') => (side === 'dark' ? DARK_NAME : COLOUR_NAME)[c];
const FACE_NAME: Record<string, string> = {
  skip: 'Skip', reverse: 'Reverse', draw2: '+2', wild: 'Wild', wild4: 'Wild +4',
  draw4: '+4', skipAll: 'Skip Everyone', discardAll: 'Discard All', wildRev4: 'Wild Reverse +4', wild6: 'Wild +6', wild10: 'Wild +10', roulette: 'Colour Roulette',
  draw1: 'Draw One', flip: 'Flip', wild2: 'Wild Draw Two', draw5: 'Draw Five', wildColour: 'Wild Draw Colour',
};

export function cardName(c: Card | CardFaceUp, chosen?: Colour, side: Side = 'light'): string {
  if (!c.colour) return chosen ? `${FACE_NAME[c.face]}, ${colourName(chosen, side)}` : FACE_NAME[c.face];
  return `${colourName(c.colour, side)} ${FACE_NAME[c.face] ?? c.face}`;
}

export function cardLabel(c: Card | CardFaceUp, playable: boolean, side: Side = 'light'): string {
  return playable ? `${cardName(c, undefined, side)}, playable` : cardName(c, undefined, side);
}

/** The side up after an event: a new round deals light side up (D2); a Flip turns it (A5). */
export function sideAfter(ev: GameEvent, side: Side): Side {
  return ev.e === 'dealt' ? 'light' : ev.e === 'flipped' ? ev.side : side;
}

/** Log lines for a run of events, `side` being the side up before the first. */
export function describeAll(events: GameEvent[], names: string[], side: Side): string[] {
  const out: string[] = [];
  for (const e of events) {
    side = sideAfter(e, side);
    const line = describe(e, names, side);
    if (line) out.push(line);
  }
  return out;
}

const join = (names: string[]) => (names.length <= 1 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

/** One line for the log, or null for events not worth a line. names[seat] is "You" for the viewer; `side` is the side up after the event. */
export function describe(ev: GameEvent, names: string[], side: Side = 'light'): string | null {
  const n = (s: Seat) => names[s] ?? `Seat ${s + 1}`;
  const you = (s: Seat) => names[s] === 'You';
  switch (ev.e) {
    case 'dealt': return `${n(ev.dealer)} dealt`;
    case 'start_card': return `First card: ${cardName(ev.card, undefined, side)}`;
    case 'played': return ev.jumpIn ? `${n(ev.seat)} jumped in with ${cardName(ev.card, ev.colour, side)}` : `${n(ev.seat)} played ${cardName(ev.card, ev.card.colour || ev.card.face === 'roulette' ? undefined : ev.colour, side)}`;
    case 'drew':
      if (ev.reason === 'stack') return `${n(ev.seat)} picked up ${ev.count}`;
      return ev.count === 1 ? `${n(ev.seat)} drew a card` : `${n(ev.seat)} drew ${ev.count}`;
    case 'skipped': return you(ev.seat) ? 'You were skipped' : `${n(ev.seat)} was skipped`;
    case 'reversed': return 'Direction reversed';
    case 'swapped': return `${n(ev.a)} swapped hands with ${n(ev.b)}`;
    case 'passed_hands': return 'Hands passed along';
    case 'kalesh': return `${n(ev.seat)}: Kalesh!`;
    case 'caught': return `${n(ev.by)} caught ${n(ev.seat)}`;
    case 'kept': return `${n(ev.seat)} kept the card`;
    case 'passed': return `${n(ev.seat)} passed`;
    case 'reshuffled': return 'Deck reshuffled';
    case 'timeout': return `${n(ev.seat)} ran out of time`;
    case 'away': return you(ev.seat) ? (ev.away ? 'You are away' : 'You are back') : `${n(ev.seat)} ${ev.away ? 'is away' : 'is back'}`;
    case 'knocked_out': return you(ev.seat) ? 'You are out of this round' : `${n(ev.seat)} is out of this round`;
    case 'roulette': return `${n(ev.seat)} named ${colourName(ev.colour, side)} and turned over ${ev.cards.length} ${ev.cards.length === 1 ? 'card' : 'cards'}`;
    case 'skipped_all': return you(ev.seat) ? 'Everyone skipped: you play again' : `Everyone skipped: ${n(ev.seat)} plays again`;
    case 'discarded': return `${n(ev.seat)} put down ${ev.cards.length} more ${ev.cards[0]?.colour ?? ''} ${ev.cards.length === 1 ? 'card' : 'cards'}`;
    case 'flipped': return `${n(ev.seat)} flipped to the ${ev.side} side`;
    case 'named': return `${n(ev.seat)} named ${colourName(ev.colour, side)}`;
    case 'round_over': return `${join(ev.winners.map(n))} won the round`;
    case 'game_over': return `${join(ev.winners.map(n))} won the game`;
  }
}
