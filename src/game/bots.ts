// Bots (Z1-Z4). They see only their seat's view plus what they remember from public events.
import { cardPoints, isWild } from './cards.ts';
import type { Rng } from './rng.ts';
import { COLOURS } from './types.ts';
import type { BotLevel, Card, Colour, GameEvent, PlayerAction, Seat, SeatView } from './types.ts';

export interface BotMemory {
  /** Cards seen played since the last reshuffle, by "colour:face". */
  played: Record<string, number>;
  /** lacks[seat][colour index]: the seat drew instead of following that colour. */
  lacks: boolean[][];
}

export function newMemory(players: number): BotMemory {
  return { played: {}, lacks: Array.from({ length: players }, () => [false, false, false, false]) };
}

const key = (c: Card) => `${c.colour ?? 'wild'}:${c.face}`;

/** Update memory from one public event. colourBefore: the colour in play before the action. */
export function remember(m: BotMemory, ev: GameEvent, colourBefore: Colour): void {
  switch (ev.e) {
    case 'dealt':
      Object.assign(m, newMemory(m.lacks.length));
      return;
    case 'start_card':
      m.played[key(ev.card)] = (m.played[key(ev.card)] ?? 0) + 1;
      return;
    case 'played':
      m.played[key(ev.card)] = (m.played[key(ev.card)] ?? 0) + 1;
      if (ev.card.colour) m.lacks[ev.seat][COLOURS.indexOf(ev.card.colour)] = false;
      return;
    case 'flipped':
      // A5: every hand and the pile turned over; what was seen and lacked no longer holds.
      Object.assign(m, newMemory(m.lacks.length));
      return;
    case 'drew':
      if (ev.reason === 'draw') m.lacks[ev.seat][COLOURS.indexOf(colourBefore)] = true;
      return;
    case 'discarded':
      for (const c of ev.cards) m.played[key(c)] = (m.played[key(c)] ?? 0) + 1;
      return;
    case 'reshuffled':
      m.played = {};
      return;
    case 'swapped':
      [m.lacks[ev.a], m.lacks[ev.b]] = [m.lacks[ev.b], m.lacks[ev.a]];
      return;
    case 'passed_hands': {
      const n = m.lacks.length, old = m.lacks;
      m.lacks = old.map((_, i) => old[(((i - ev.direction) % n) + n) % n]);
      return;
    }
    default:
  }
}

/** The bot's move when it has one: a catch, a call, or its turn. Null when it has nothing to do. */
export function botAction(v: SeatView, level: BotLevel, m: BotMemory, rng: Rng): PlayerAction | null {
  const me = v.you;
  if (me === null || v.phase !== 'playing' || v.out[me]) return null;
  if (v.config.missedCall !== 'auto_draw2') {
    const target = v.catchable.find((s) => s !== me);
    if (target !== undefined && (level !== 'easy' || (v.deckCount + me) % 2 === 0)) return { t: 'catch', seat: me, target };
  }
  if (v.canCall && !(level === 'easy' && forgets(v, me))) return { t: 'kalesh', seat: me };
  if (v.turn !== me) return null;
  const p = v.pending;
  if (p?.kind === 'roulette') return { t: 'name', seat: me, colour: rouletteColour(v, level, m, rng) };
  // A5: a Flip turned up a wild; name a colour as for a wild played from the hand.
  if (p?.kind === 'colour') return { t: 'name', seat: me, colour: chooseColour(v, level, m, rng, null) };
  const byId = (id: number) => v.hand.find((c) => c.id === id)!;
  if (p?.kind === 'drawn') {
    return p.cardId !== null && v.legal.includes(p.cardId) ? playAction(v, level, m, rng, byId(p.cardId)) : { t: 'keep', seat: me };
  }
  const options = v.legal;
  if (!options.length) return { t: 'draw', seat: me };
  const id = level === 'easy' ? options[rng.int(options.length)] : best(v, level, m, options);
  return playAction(v, level, m, rng, byId(id));
}

/** Z1: easy forgets the call about 3 times in 10, the same way for the whole turn. */
function forgets(v: SeatView, me: Seat): boolean {
  return (v.deckCount * 31 + v.round * 17 + me * 7 + v.counts.reduce<number>((a, b) => a + (b ?? 0), 0)) % 10 < 3;
}

/** Cards a seat holds as far as this bot can tell: in privacy mode only a Kalesh! call gives it away. */
function known(v: SeatView, seat: Seat): number {
  return v.counts[seat] ?? (v.called[seat] ? 1 : Infinity);
}

/** The next player still in (B6). */
function nextOf(v: SeatView, me: Seat): Seat {
  const n = v.counts.length;
  let at = me;
  do at = (((at + v.direction) % n) + n) % n; while (v.out[at] && at !== me);
  return at;
}

/** Cards of one colour in a Brutal deck (D3). */
const BRUTAL_PER_COLOUR = 36;

/**
 * B4: you keep every card turned over until the colour comes, so name one with many cards left in the deck.
 * Normal: the colour it holds fewest of. Hard: the colour with the most cards it has not seen (held or played).
 */
function rouletteColour(v: SeatView, level: BotLevel, m: BotMemory, rng: Rng): Colour {
  if (level === 'easy') return COLOURS[rng.int(4)];
  const held = (c: Colour) => v.hand.filter((x) => x.colour === c).length;
  const played = (c: Colour) => Object.entries(m.played).reduce((k, [id, n]) => (id.startsWith(`${c}:`) ? k + n : k), 0);
  const left = (c: Colour) => (level === 'hard' ? BRUTAL_PER_COLOUR - held(c) - played(c) : -held(c));
  return COLOURS.reduce((best, c) => (left(c) > left(best) ? c : best), COLOURS[0]);
}

/** Z2, Z3: wilds last, follow the colour held most, dump points; hard also hits the next player's gaps. */
function best(v: SeatView, level: BotLevel, m: BotMemory, options: number[]): number {
  const me = v.you!;
  const next = nextOf(v, me);
  const held = (c: Colour) => v.hand.filter((x) => x.colour === c).length;
  let bestId = options[0], bestScore = -Infinity;
  for (const id of options) {
    const c = v.hand.find((x) => x.id === id)!;
    // Wilds last (a plain wild before a roulette before a draw wild); coloured cards by colour held and points.
    let score = isWild(c) ? (c.face === 'wild' ? -10 : c.face === 'roulette' ? -15 : -20) : held(c.colour!) + cardPoints(c, v.config.deck) / 10;
    // B3: a Discard All is worth keeping until it sheds at least 2 other cards.
    if (c.face === 'discardAll') score += held(c.colour!) >= 3 ? 10 : -5;
    if (level === 'hard' && c.colour) {
      if (m.lacks[next]?.[COLOURS.indexOf(c.colour)]) score += 4;
      if (HITS.has(c.face) && known(v, next) <= 2) score += 5;
      const seen = COLOURS.reduce((k, col) => k + (m.played[`${col}:${c.face}`] ?? 0), 0);
      score += (2 * seen) / (c.face === '0' ? 4 : 8);
      // A7: after a Flip the next player holds the faces now down; flip when those are weak, keep it when strong.
      const after = v.backs[next];
      if (c.face === 'flip' && after) score += after.filter((f) => f.colour === null || STRONG.has(f.face)).length >= 1 ? -4 : 4;
    }
    if (score > bestScore) { bestScore = score; bestId = id; }
  }
  return bestId;
}

/** Cards that hurt the next player. */
const HITS = new Set(['skip', 'draw2', 'reverse', 'skipAll', 'draw4', 'draw1', 'draw5']);
/** Faces that make a hand strong after a Flip, besides wilds. */
const STRONG = new Set(['draw2', 'draw4', 'draw1', 'draw5', 'skipAll', 'skip']);

function chooseColour(v: SeatView, level: BotLevel, m: BotMemory, rng: Rng, played: Card | null): Colour {
  if (level === 'easy') return COLOURS[rng.int(4)];
  const rest = v.hand.filter((x) => x.id !== played?.id);
  const next = nextOf(v, v.you!);
  let pick: Colour = 'red', top = -1;
  for (const c of COLOURS) {
    let score = rest.filter((x) => x.colour === c).length;
    if (level === 'hard' && m.lacks[next]?.[COLOURS.indexOf(c)]) score += 2;
    if (score > top) { top = score; pick = c; }
  }
  return pick;
}

function playAction(v: SeatView, level: BotLevel, m: BotMemory, rng: Rng, c: Card): PlayerAction {
  const me = v.you!;
  const a: PlayerAction = { t: 'play', seat: me, cardId: c.id };
  if (c.colour === null && c.face !== 'roulette') a.colour = chooseColour(v, level, m, rng, c);
  if (c.face === '7' && v.config.sevenZero && v.hand.length > 1) {
    // The fewest cards wins; when nothing is known, the next player.
    const n = v.counts.length;
    let target = nextOf(v, me);
    for (let k = 1; k < n; k++) {
      const i = (me + k) % n;
      if (!v.out[i] && known(v, i) < known(v, target)) target = i;
    }
    a.target = target;
  }
  return a;
}
