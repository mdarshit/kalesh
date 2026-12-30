// Fan icons of the draw cards, as data: rounded cards turned about a pivot in a 100 x 80 drawing. Pure.
// fanBox() works out the ink box exactly (a rounded card is its inner rectangle grown by the corner radius),
// so new fans are centred without measuring pixels.

/** What paints a card: the face ink, the card background, one of the four wild colours, or two of them split corner to corner. */
export type FanPaint = 'ink' | 'bg' | 'pr' | 'py' | 'pg' | 'pb';
export interface FanCard {
  x: number; y: number; w: number; h: number; r: number;
  /** Turn in degrees (clockwise on screen) about (px, py). */
  rot: number; px: number; py: number;
  fill: FanPaint | readonly [FanPaint, FanPaint];
  stroke: 'ink' | 'bg'; sw: number;
}
export interface FanSpec { cards: readonly FanCard[] }
export type FanKind = 'fan1' | 'fan4c' | 'fan5' | 'fan2w' | 'fan5w' | 'fan6' | 'fan10';

/**
 * Box [x0, y0, x1, y1] of a fan. 'seen': what shows on the card (an ink outline grows a card by half its width, a
 * background outline hides half of it); used to centre the fan. 'painted': every outline grows its card; used to keep
 * the drawing inside its 100 x 80 box.
 */
export function fanBox(spec: FanSpec, rule: 'seen' | 'painted' = 'seen'): [number, number, number, number] {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const c of spec.cards) {
    const a = (c.rot * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
    const grow = c.r + (rule === 'painted' || c.stroke === 'ink' ? c.sw / 2 : -c.sw / 2);
    for (const [x, y] of [[c.x + c.r, c.y + c.r], [c.x + c.w - c.r, c.y + c.r], [c.x + c.r, c.y + c.h - c.r], [c.x + c.w - c.r, c.y + c.h - c.r]]) {
      const tx = c.px + (x - c.px) * cos - (y - c.py) * sin;
      const ty = c.py + (x - c.px) * sin + (y - c.py) * cos;
      x0 = Math.min(x0, tx - grow); x1 = Math.max(x1, tx + grow);
      y0 = Math.min(y0, ty - grow); y1 = Math.max(y1, ty + grow);
    }
  }
  return [x0, y0, x1, y1];
}

const card = (x: number, y: number, w: number, h: number, r: number, rot: number, px: number, py: number, fill: FanCard['fill'], stroke: FanCard['stroke'], sw: number): FanCard =>
  ({ x, y, w, h, r, rot, px, py, fill, stroke, sw });

/** The Classic fans as drawn in art.tsx (kept there unchanged); here only to check fanBox against FAN_BOXES. */
export const CLASSIC_FANS: Record<'fan2' | 'fan4', FanSpec> = {
  fan2: { cards: [card(33, 10, 30, 42, 5, -13, 48, 70, 'bg', 'ink', 4), card(37, 10, 30, 42, 5, 11, 52, 70, 'ink', 'bg', 3)] },
  fan4: { cards: ([[-27, 'pr'], [-9, 'py'], [9, 'pg'], [27, 'pb']] as const).map(([a, f]) => card(36, 10, 28, 40, 5, a, 50, 72, f, 'bg', 3)) },
};

/** Cards spread evenly from -spread to +spread about one pivot; paints are used in turn. */
function spreadFan(n: number, spread: number, x: number, y: number, w: number, h: number, r: number, px: number, py: number, paints: readonly (FanCard['fill'])[]): FanSpec {
  return {
    cards: Array.from({ length: n }, (_, i) => {
      const fill = paints[i % paints.length];
      const outlined = fill === 'bg';
      return card(x, y, w, h, r, n === 1 ? spread : -spread + (2 * spread * i) / (n - 1), px, py, fill, outlined ? 'ink' : 'bg', outlined ? 4 : 3);
    }),
  };
}

const WILD: readonly FanPaint[] = ['pr', 'py', 'pg', 'pb'];
/** Discard All: a hand of three cards (drawn above a down arrow in a 100 x 100 box; seen box 22.3 11.5 77.7 47.3). */
export const DISCARD_HAND: FanSpec = { cards: [-24, 0, 24].map((a) => card(38, 10, 24, 34, 4, a, 50, 58, 'ink', 'bg', 3)) };
export const FANS: Record<FanKind, FanSpec> = {
  fan1: { cards: [card(35, 9, 30, 44, 5, 8, 50, 70, 'ink', 'bg', 0)] },
  fan4c: spreadFan(4, 27, 36, 10, 28, 40, 5, 50, 72, ['bg', 'ink']),
  fan5: spreadFan(5, 32, 37, 11, 26, 39, 5, 50, 73, ['ink', 'bg']),
  fan2w: { cards: [card(33, 10, 30, 42, 5, -13, 48, 70, ['pr', 'py'], 'bg', 3), card(37, 10, 30, 42, 5, 11, 52, 70, ['pg', 'pb'], 'bg', 3)] },
  fan5w: spreadFan(5, 32, 37, 11, 26, 39, 5, 50, 73, WILD),
  fan6: spreadFan(6, 35, 39, 11, 22, 38, 4.5, 50, 73, WILD),
  fan10: spreadFan(10, 54, 41.5, 13, 17, 31, 4, 50, 66, WILD),
};
