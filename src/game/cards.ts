// The Classic (D1), Brutal (D3) and Two Sides (D2) decks and card values (E2, E3, E4, B1, H1).
import { shuffle } from './rng.ts';
import type { Rng } from './rng.ts';
import { COLOURS } from './types.ts';
import type { Card, CardFaceUp, Deck, Face } from './types.ts';

const PER_COLOUR: Face[] = ['0', '1', '1', '2', '2', '3', '3', '4', '4', '5', '5', '6', '6', '7', '7', '8', '8', '9', '9', 'skip', 'skip', 'reverse', 'reverse', 'draw2', 'draw2'];

const BRUTAL_PER_COLOUR: Face[] = [
  ...(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'] as const).flatMap((n) => [n, n]),
  'draw2', 'draw2', 'draw2', 'draw4', 'draw4', 'skip', 'skip', 'skip', 'skipAll', 'skipAll', 'reverse', 'reverse', 'reverse', 'discardAll', 'discardAll', 'discardAll',
];
const NUMBERS_1_9 = (['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const).flatMap((n) => [n, n]);
const LIGHT_PER_COLOUR: Face[] = [...NUMBERS_1_9, 'draw1', 'draw1', 'reverse', 'reverse', 'skip', 'skip', 'flip', 'flip'];
const DARK_PER_COLOUR: Face[] = [...NUMBERS_1_9, 'draw5', 'draw5', 'reverse', 'reverse', 'skipAll', 'skipAll', 'flip', 'flip'];
const WILDS: Record<'classic' | 'brutal' | 'light' | 'dark', readonly (readonly [Face, number])[]> = {
  classic: [['wild', 4], ['wild4', 4]],
  brutal: [['wildRev4', 8], ['wild6', 4], ['wild10', 4], ['roulette', 8]],
  light: [['wild', 4], ['wild2', 4]],
  dark: [['wild', 4], ['wildColour', 4]],
};

function faces(perColour: Face[], wilds: (typeof WILDS)[keyof typeof WILDS]): CardFaceUp[] {
  const out: CardFaceUp[] = [];
  for (const colour of COLOURS) for (const face of perColour) out.push({ colour, face });
  for (const [face, n] of wilds) for (let i = 0; i < n; i++) out.push({ colour: null, face });
  return out;
}

/**
 * A fresh deck in order. Two Sides (D2) pairs its dark faces with the light ones by a shuffle from `rng`, and shuffles
 * the light faces before numbering them too, so a card's id tells nothing about either face (F2).
 */
export function newDeck(deck: Deck = 'classic', rng?: Rng): Card[] {
  if (deck === 'twosides') {
    if (!rng) throw new Error('the Two Sides deck needs a seeded generator to pair its faces');
    const light = shuffle(rng, faces(LIGHT_PER_COLOUR, WILDS.light));
    const dark = shuffle(rng, faces(DARK_PER_COLOUR, WILDS.dark));
    return light.map((f, id) => ({ id, ...f, other: dark[id] }));
  }
  return faces(deck === 'brutal' ? BRUTAL_PER_COLOUR : PER_COLOUR, WILDS[deck]).map((f, id) => ({ id, ...f }));
}

export function isNumber(c: CardFaceUp): boolean {
  return c.face.length === 1;
}

/** Every colourless card is a wild. */
export function isWild(c: CardFaceUp): boolean {
  return c.colour === null;
}

const DRAW_VALUES: Partial<Record<Face, number>> = { draw2: 2, draw4: 4, wild4: 4, wildRev4: 4, wild6: 6, wild10: 10, draw1: 1, wild2: 2, draw5: 5 };
/** Cards a draw card makes the next player take (B1 and H1 values). Wild Draw Colour draws until a colour: 0 here. */
export function drawValue(c: CardFaceUp): number {
  return DRAW_VALUES[c.face] ?? 0;
}

// E3: Two Sides points of the face up. Faces not listed score 20 (coloured actions).
const TWO_SIDES_POINTS: Partial<Record<Face, number>> = { draw1: 10, skipAll: 30, wild: 40, wild2: 50, wildColour: 60 };

/** Points of a card left in a hand (E2, E3, E4): numbers face value; Two Sides by its own table. */
export function cardPoints(c: CardFaceUp, deck: Deck = 'classic'): number {
  if (isNumber(c)) return Number(c.face);
  if (deck === 'twosides') return TWO_SIDES_POINTS[c.face] ?? 20;
  return isWild(c) ? 50 : 20;
}
