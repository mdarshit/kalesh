// Cards lying around the home page: placed in the free space around the title, fan, form and Solo
// button, partly off the edges like cards on a table, never under text or controls.
import type { Colour, Face } from '../../game/types.ts';

export interface Box { x: number; y: number; w: number; h: number }
/** A card's own box (before turning) and its turn in degrees about its centre. */
export interface Placed extends Box { rot: number; colour: Colour | null; face: Face; depth: number }

/** The four cards fanned under the title: colour, face, turn. */
export const HOME_FAN = [['red', '7', -14], ['yellow', 'skip', -5], ['green', '2', 5], [null, 'wild', 14]] as const;
// None of these repeat the cards in the home fan.
const FACES: readonly [Colour | null, Face][] = [
  ['blue', 'reverse'], [null, 'wild4'], ['green', '5'], ['red', 'draw2'], ['yellow', '9'], ['blue', '3'],
  ['green', 'skip'], ['red', '4'], ['yellow', 'reverse'], ['blue', 'draw2'], ['green', '8'], ['red', '1'],
];
const MARGIN = 10;
const MIN_VISIBLE = 0.6;
const MAX_PILE = 0.12;
const MAX_CARDS = 10;
/** Cards closer than this many card widths count as neighbours. */
const NEAR = 2.3;
/** No two cards closer than this (card widths), and no card where two others already lie within CROWD: no piles in a corner. */
const APART = 1.45;
const CROWD = 2.1;

export function cardWidthFor(view: { w: number; h: number }): number {
  return Math.max(64, Math.min(150, Math.round(Math.min(view.w, view.h) * 0.17)));
}

export function rotatedBox(c: { x: number; y: number; w: number; h: number; rot: number }): Box {
  const a = (c.rot * Math.PI) / 180, cos = Math.abs(Math.cos(a)), sin = Math.abs(Math.sin(a));
  const w = c.w * cos + c.h * sin, h = c.w * sin + c.h * cos;
  return { x: c.x + c.w / 2 - w / 2, y: c.y + c.h / 2 - h / 2, w, h };
}

/** A fixed pseudo-random number in [0, 1) for n, so the same screen always looks the same. */
function rnd(n: number): number {
  let t = (n * 2654435761 + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const overlapArea = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

export function scatterCards(view: { w: number; h: number }, avoid: Box[]): Placed[] {
  const cw = cardWidthFor(view), ch = Math.round(cw * 1.5);
  const { w, h } = view;
  // Candidate centres: a ring along the edges (partly off screen) and a grid over the open space.
  const ring: [number, number][] = [];
  const inner: [number, number][] = [];
  let k = 0;
  for (let x = cw * 0.4; x <= w - cw * 0.4; x += cw * 1.25, k++) {
    ring.push([x, ch * (0.3 + 0.25 * rnd(k * 3 + 1))], [x, h - ch * (0.3 + 0.25 * rnd(k * 3 + 2))]);
  }
  for (let y = ch * 0.9; y <= h - ch * 0.9; y += ch * 0.9, k++) {
    ring.push([cw * (0.2 + 0.35 * rnd(k * 3 + 1)), y], [w - cw * (0.2 + 0.35 * rnd(k * 3 + 2)), y]);
  }
  for (let y = ch * 0.6; y < h; y += ch * 0.55) {
    for (let x = cw * 0.6; x < w; x += cw * 0.7, k++) inner.push([x + cw * 0.3 * (rnd(k * 5) - 0.5), y + ch * 0.3 * (rnd(k * 5 + 1) - 0.5)]);
  }
  const screen = { x: 0, y: 0, w, h };
  const blocked = avoid.map((a) => ({ x: a.x - MARGIN, y: a.y - MARGIN, w: a.w + 2 * MARGIN, h: a.h + 2 * MARGIN }));
  // Every spot a card could lie: mostly on screen and clear of the page.
  const spots = [...ring, ...inner].flatMap(([cx, cy], i) => {
    const turn = 10 + 26 * rnd(i * 13 + 3);
    const rot = Math.round(rnd(i * 13 + 4) < 0.5 ? -turn : turn);
    const card = { x: Math.round(cx - cw / 2), y: Math.round(cy - ch / 2), w: cw, h: ch, rot };
    const b = rotatedBox(card);
    const all = b.w * b.h;
    if (overlapArea(b, screen) / all < MIN_VISIBLE || blocked.some((a) => overlapArea(b, a) > 0)) return [];
    return [{ card, b, all, cx: card.x + cw / 2, cy: card.y + ch / 2, depth: Math.round(6 + 10 * rnd(i * 13 + 5)) }];
  });
  // Spread them out: each new card goes where it is farthest from the cards already down,
  // starting from the spot farthest from the middle of the screen.
  const most = Math.min(MAX_CARDS, Math.max(4, Math.round((w * h) / (cw * ch * 4.5))));
  const chosen: typeof spots = [];
  while (chosen.length < most) {
    let best: (typeof spots)[number] | null = null, bestScore = -1;
    for (const s of spots) {
      if (chosen.some((o) => overlapArea(s.b, o.b) > MAX_PILE * s.all || Math.hypot(o.cx - s.cx, o.cy - s.cy) < cw * APART)) continue;
      // Every card keeps at most one neighbour within CROWD, the new one and those already down.
      const close = (p: { cx: number; cy: number }, q: { cx: number; cy: number }) => p !== q && Math.hypot(p.cx - q.cx, p.cy - q.cy) < cw * CROWD;
      const near = chosen.filter((o) => close(o, s));
      if (near.length >= 2 || near.some((o) => chosen.some((q) => close(o, q)))) continue;
      const score = chosen.length ? Math.min(...chosen.map((o) => Math.hypot(o.cx - s.cx, o.cy - s.cy))) : Math.hypot(s.cx - w / 2, s.cy - h / 2);
      if (score > bestScore) { best = s; bestScore = score; }
    }
    if (!best) break;
    chosen.push(best);
  }
  // Faces: no card shares a colour with a card lying close to it.
  const used = new Set<number>();
  const placed: Placed[] = [];
  for (const s of chosen) {
    const near = new Set(placed.filter((o) => Math.hypot(o.x + cw / 2 - s.cx, o.y + ch / 2 - s.cy) < cw * NEAR).map((o) => o.colour));
    let pick = FACES.findIndex(([c], i) => !used.has(i) && !near.has(c));
    if (pick < 0) pick = FACES.findIndex((_, i) => !used.has(i));
    used.add(pick);
    const [colour, face] = FACES[pick]!;
    placed.push({ ...s.card, colour, face, depth: s.depth });
  }
  return placed;
}
