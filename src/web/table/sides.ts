// Two Sides on screen (D2, A5, A7): the engine plays in four colour slots; the dark side shows them as
// pink, teal, orange and purple. Everything that draws or names a colour goes through here.
import { DARK_OF } from '../../game/types.ts';
import type { CardColour, Colour, Side } from '../../game/types.ts';
import { CARD_COLOURS, SIDE_B } from '../styles/tokens.ts';

/** The colour a card face is drawn in on `side`. */
export const faceColour = (c: Colour | null, side: Side): CardColour | null => (c && side === 'dark' ? DARK_OF[c] : c);

/** The solid fill for a colour slot on `side` (rings, pills, picker tiles). */
export const solidOf = (c: Colour, side: Side): string => (side === 'dark' ? SIDE_B.solid[DARK_OF[c]] : CARD_COLOURS.solid[c]);

/** The darker edge for a colour slot on `side`. */
export const edgeOf = (c: Colour, side: Side): string => (side === 'dark' ? SIDE_B.edge[DARK_OF[c]] : CARD_COLOURS.edge[c]);

/** Text on a solid colour: dark on the light fills (yellow, teal is dark enough for white). */
export const inkOnSolid = (c: Colour, side: Side): string => (side === 'light' && c === 'yellow' ? '#1B1400' : '#FFFFFF');

export const otherSide = (s: Side): Side => (s === 'light' ? 'dark' : 'light');

/** Black or white text, whichever reads better on a #RRGGBB fill (calm seat colours run from white to near black). */
export function inkOn(hex: string): string {
  const v = parseInt(hex.slice(1, 7), 16);
  const lin = (c: number) => { const x = c / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
  const L = 0.2126 * lin(v >> 16) + 0.7152 * lin((v >> 8) & 255) + 0.0722 * lin(v & 255);
  return L > 0.35 ? '#141416' : '#FFFFFF';
}
