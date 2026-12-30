// Card layout: a direct port of renderVals() in design/canvas/Card.dc.html. Pure: props in, numbers and colours out.
// The design's trim "geo" is the style "bauhaus". Keep this in step with the design file; tests compare the two.
import type { CardColour, Face, Side } from '../../game/types.ts';
import type { Faces, StyleId } from '../../shared/protocol.ts';
import { CARD_COLOURS, SIDE_B } from '../styles/tokens.ts';
import { FANS, fanBox } from './fans.ts';
import type { FanKind } from './fans.ts';
import type { Theme } from '../styles/tokens.ts';
import { FAN_BOXES, FONT_METRICS } from './metrics.ts';
import { wordmarkText } from '../styles/lastStyle.ts';
import type { FontKey } from './metrics.ts';

export type CardFace = Face | 'back';
/** Two Sides: which face of the card this is. The dark side draws its wild art in pink, teal, orange and purple. */
export type { Side };
export interface CardProps { style: StyleId; theme: Theme; faces: Faces; colour: CardColour | null; face: CardFace; width: number; side?: Side }
export type IconKind = 'skip' | 'reverse' | 'wild' | 'flip' | 'flipMini' | 'skipAll' | 'discard' | 'roulette' | 'revWild';
export type GlyphKind = 'text' | 'bar' | 'fan2' | 'fan4' | 'fan' | IconKind;
export interface Glyph {
  kind: GlyphKind; x: number; y: number; bw: number; bh: number; rot: number;
  fs: number; text: string; tx: number; ty: number; br: number; bsh: string; ff: string; fw: number; fk: FontKey;
  ink: string; bgc: string; pr: string; py: string; pg: string; pb: string; tsh: string; stroke: string; fx: string;
  /** Which fan a 'fan' glyph draws (new faces only). */
  fan?: FanKind;
}
export type MotifKind = 'flower' | 'kolam' | 'paisley' | 'warli' | 'lattice';
export interface Motif { kind: MotifKind; x: number; y: number; s: number; rot: number; m1: string; m2: string; c: string; lw: number; st: number }
export interface Frame { i: number; b: string; r: number }
export interface Corner { x: number; y: number; s: number; rot: number; fill: string }
export interface Dots { x: number; y: number; w: number; h: number; rot: number; col: string; ds: number }
export interface CardGeometry {
  w: number; h: number; r: number; ri: number; bw: number; iw: number; ih: number;
  edge: string; shadow: string; bgc: string; faceShadow: string;
  glyphs: Glyph[]; frames: Frame[]; motifs: Motif[]; geos: Corner[]; dots: Dots[];
  showPaper: boolean; pi: number; pir: number; pshadow: string;
  showPanel: boolean; bi: number; bir: number; bline: string;
}

type Trim = 'neon' | 'flat' | 'geo' | 'paper' | 'comic' | 'clay' | 'truck' | 'block' | 'kolam' | 'jaali' | 'warli';
const TRIMS: Record<StyleId, Trim> = { neon: 'neon', flat: 'flat', bauhaus: 'geo', paper: 'paper', comic: 'comic', clay: 'clay', truck: 'truck', block: 'block', kolam: 'kolam', jaali: 'jaali', warli: 'warli' };
const FONTS: Record<FontKey, readonly [string, number]> = {
  sg: ["'Space Grotesk', system-ui, sans-serif", 700], rozha: ["'Rozha One', Georgia, serif", 400], eczar: ['Eczar, Georgia, serif', 800],
  poppins: ['Poppins, system-ui, sans-serif', 700], laila: ['Laila, Georgia, serif', 700], kalam: ['Kalam, system-ui, sans-serif', 700], baloo: ["'Baloo 2', system-ui, sans-serif", 800],
};
// Indian trims: plain faces (dark, light), wild/back face in the colourful set, font, accent for wild/back (dark, light).
interface India { mono: readonly [string, string]; wild: string; font: FontKey; acc: readonly [string, string] }
const INDIA: Partial<Record<Trim, India>> = {
  truck: { mono: ['#0A0A0C', '#FFFFFF'], wild: '#141216', font: 'rozha', acc: ['#FFC21A', '#D99A00'] },
  block: { mono: ['#121A2E', '#F8F2E6'], wild: '#18223D', font: 'eczar', acc: ['#F4ECDD', '#1F3470'] },
  kolam: { mono: ['#131316', '#FFFFFF'], wild: '#19181D', font: 'poppins', acc: ['#F4F4F6', '#D6337A'] },
  jaali: { mono: ['#14110F', '#FBF8F1'], wild: '#18140F', font: 'laila', acc: ['#D4AF5A', '#A8822A'] },
  warli: { mono: ['#2A1911', '#F5EADB'], wild: '#2E1B12', font: 'kalam', acc: ['#F5EADB', '#9C4A2E'] },
};
/** Ink height of each icon as a fraction of its square drawing box (art.tsx). Every icon is point-symmetric about its centre. */
export const ICON_INK: Record<IconKind, number> = { skip: 0.74, reverse: 0.69, wild: 0.84, flip: 0.87, flipMini: 0.73, skipAll: 0.88, discard: 0.77, roulette: 0.91, revWild: 0.69 };
const WILD_FACES = new Set<CardFace>(['wild', 'wild4', 'wild2', 'wildColour', 'wildRev4', 'wild6', 'wild10', 'roulette']);
/** Draw cards of the new decks: a fan (or the wild reverse arrows) over a label. Classic draw2 and wild4 keep their own path. */
const NEW_DRAWS: Partial<Record<CardFace, { art: FanKind | 'revWild'; label: string }>> = {
  draw1: { art: 'fan1', label: '+1' }, draw4: { art: 'fan4c', label: '+4' }, draw5: { art: 'fan5', label: '+5' },
  wild2: { art: 'fan2w', label: '+2' }, wildColour: { art: 'fan5w', label: '+?' }, wild6: { art: 'fan6', label: '+6' }, wild10: { art: 'fan10', label: '+10' },
  wildRev4: { art: 'revWild', label: '+4' },
};
const NEW_ICONS: Partial<Record<CardFace, IconKind>> = { flip: 'flip', skipAll: 'skipAll', discardAll: 'discard', roulette: 'roulette' };
/** Corner icons: Flip's turning arrows vanish at hand size, so its corner shows the half-turned card alone. */
const NEW_CORNERS: Partial<Record<CardFace, IconKind>> = { ...NEW_ICONS, flip: 'flipMini' };
const SIDE_KEYS = { light: ['red', 'yellow', 'green', 'blue'], dark: ['pink', 'teal', 'orange', 'purple'] } as const;
const PALETTES = {
  solid: { ...CARD_COLOURS.solid, ...SIDE_B.solid }, dark: { ...CARD_COLOURS.dark, ...SIDE_B.dark },
  light: { ...CARD_COLOURS.light, ...SIDE_B.light }, edge: { ...CARD_COLOURS.edge, ...SIDE_B.edge },
};

const q = (n: number) => Math.round(n * 10) / 10;

export function cardGeometry(p: CardProps): CardGeometry {
  const trim = TRIMS[p.style];
  const face = p.face;
  const keys = SIDE_KEYS[p.side ?? 'light'];
  const color: CardColour = p.colour ?? keys[0];
  const w = p.width;
  const h = Math.round(w * 1.5);
  const dark = p.theme !== 'light';
  const colourful = p.faces === 'colour';
  const pal = colourful ? PALETTES.solid : dark ? PALETTES.dark : PALETTES.light;
  const [pr, py, pg, pb] = keys.map((k) => pal[k]);
  const SOLID = PALETTES.solid, EDGE = PALETTES.edge;
  const T = INDIA[trim];
  const font: FontKey = T ? T.font : 'sg';
  const isBack = face === 'back';
  const isNum = /^[0-9]$/.test(face);
  const wildish = WILD_FACES.has(face);
  const coloured = !isBack && !wildish;
  const neon = trim === 'neon', flat = trim === 'flat', geo = trim === 'geo', paper = trim === 'paper', comic = trim === 'comic', clay = trim === 'clay', truck = trim === 'truck';
  let bgc: string;
  if (T) bgc = colourful ? (coloured ? SOLID[color] : T.wild) : T.mono[dark ? 0 : 1];
  else if (colourful) bgc = coloured ? SOLID[color] : dark ? '#0A0A0C' : '#17171B';
  else if (paper || clay) bgc = dark ? '#1C1D23' : '#FFFFFF';
  else bgc = dark ? '#0A0A0C' : '#FFFFFF';
  const ink = colourful ? '#FFFFFF' : dark ? '#F4F4F6' : '#111114';
  const lineInk = dark ? '#F4F4F6' : '#111114';
  const col = coloured ? (colourful ? '#FFFFFF' : pal[color]) : ink;
  const tint = coloured ? pal[color] : null;
  const conic = `conic-gradient(from -45deg, ${pr} 0 25%, ${py} 0 50%, ${pg} 0 75%, ${pb} 0)`;
  const neutral = dark ? '#34343C' : '#D9D9DE';
  const white = dark ? 'rgba(255,255,255,0.85)' : '#FFFFFF';
  const acc = !T ? null : colourful ? (coloured ? 'rgba(255,255,255,0.92)' : T.acc[0]) : (coloured ? pal[color] : T.acc[dark ? 0 : 1]);
  let bw = 0, edge = 'transparent', r = q(w * 0.11);
  if (neon) { bw = q(Math.max(1.5, w * 0.025)); edge = coloured ? (colourful ? white : col) : conic; }
  else if (flat) { bw = q(Math.max(2, w * 0.04)); edge = colourful ? (dark ? '#0A0A0C' : '#FFFFFF') : coloured ? col : neutral; }
  else if (geo) { bw = q(Math.max(1.5, w * 0.02)); edge = neutral; r = q(w * 0.05); }
  else if (paper) { r = q(w * 0.08); }
  else if (comic) { bw = q(Math.max(2, w * 0.035)); edge = colourful ? '#111114' : lineInk; r = q(w * 0.09); }
  else if (clay) { r = q(w * 0.16); }
  else if (truck) { bw = q(Math.max(2, w * 0.03)); edge = colourful ? '#111114' : coloured ? pal[color] : T!.acc[dark ? 0 : 1]; r = q(w * 0.09); }
  else if (trim === 'block') { r = q(w * 0.06); }
  else if (trim === 'kolam') { r = q(w * 0.1); }
  else if (trim === 'jaali') { bw = q(Math.max(1, w * 0.012)); edge = acc!; r = q(w * 0.07); }
  else if (trim === 'warli') { r = q(w * 0.08); }
  bw = bw ? Math.max(1, Math.round(bw)) : 0;
  const ri = Math.max(0, q(r - bw));
  const lift = dark ? `0 ${q(w * 0.04)}px ${q(w * 0.08)}px rgba(0,0,0,0.6)` : `0 ${q(w * 0.025)}px ${q(w * 0.06)}px rgba(0,0,0,0.14)`;
  let shadow = lift;
  if (neon && dark) shadow = `0 0 ${q(w * 0.1)}px ${tint ? tint + '66' : 'rgba(255,255,255,0.18)'}, ${lift}`;
  if (neon && !dark) shadow = `0 ${q(w * 0.03)}px ${q(w * 0.09)}px ${tint ? tint + '40' : 'rgba(0,0,0,0.16)'}, 0 1px 2px rgba(0,0,0,0.12)`;
  if (paper) shadow = `0 1px 0 rgba(0,0,0,0.06), 0 ${q(w * 0.03)}px ${q(w * 0.05)}px rgba(0,0,0,${dark ? 0.45 : 0.16}), 0 ${q(w * 0.08)}px ${q(w * 0.16)}px rgba(0,0,0,${dark ? 0.35 : 0.1})`;
  if (clay) shadow = `0 ${q(w * 0.05)}px ${q(w * 0.1)}px rgba(0,0,0,${dark ? 0.5 : 0.22})`;
  if (comic) shadow = 'none';
  const faceShadow = clay ? `inset 0 ${q(w * 0.03)}px ${q(w * 0.04)}px rgba(255,255,255,${colourful || !dark ? 0.45 : 0.08}), inset 0 -${q(w * 0.04)}px ${q(w * 0.06)}px rgba(0,0,0,${dark ? 0.35 : 0.16})` : 'none';
  const glowOn = neon && dark && !colourful;
  const truckShadow = colourful ? '#111114' : dark ? (color === 'yellow' && coloured ? '#FF4B4B' : '#FFC21A') : '#111114';
  const tshFor = (k: string, size: number) => glowOn ? `0 0 ${q(size * 0.078)}px ${k}AA` : truck ? `${q(Math.max(0.8, size * 0.05))}px ${q(Math.max(0.8, size * 0.05))}px 0 ${truckShadow}` : clay ? `0 ${q(w * 0.02)}px 0 rgba(0,0,0,0.18)` : paper ? '0 1px 0 rgba(0,0,0,0.08)' : 'none';
  // Outline width grows with the text size, so small and big numbers carry the same weight.
  const strokeW = (k: string, size: number) => {
    if (truck) return 0;
    if (comic) return q(Math.max(0.7, size * 0.039));
    if (colourful && coloured) return q(Math.max(0.6, size * 0.031));
    if (!colourful && !dark && coloured && k !== ink) return q(Math.max(0.5, size * 0.019));
    return 0;
  };
  const strokeC = comic ? (colourful ? '#111114' : lineInk) : EDGE[color];
  const iw = w - 2 * bw, ih = h - 2 * bw;
  const base = (kind: GlyphKind, cx: number, cy: number, bwid: number, bhgt: number, k: string, snap?: boolean): Glyph => ({
    kind,
    x: snap ? Math.round(cx) - Math.round(bwid / 2) : q(cx - bwid / 2), y: snap ? Math.round(cy) - Math.round(bhgt / 2) : q(cy - bhgt / 2),
    bw: snap ? 2 * Math.round(bwid / 2) : q(bwid), bh: snap ? 2 * Math.round(bhgt / 2) : q(bhgt), rot: 0, fs: 0, text: '', tx: 0, ty: 0, br: 0, bsh: 'none',
    ff: FONTS[font][0], fw: FONTS[font][1], fk: font, ink: k, bgc, pr, py, pg, pb, tsh: 'none', stroke: '0px transparent',
    fx: glowOn ? `drop-shadow(0 0 ${q(w * 0.035)}px ${k}99)` : 'none',
  });
  // Text centred on (cx, cy) by its measured ink box; size = digit ink height (or ink width for the wordmark).
  // shadowless: the Truck hard shadow is invisible here (black on a black wild card), so centre the digit alone.
  const text = (str: string, cx: number, cy: number, inkH: number, k: string, fkey?: FontKey | null, inkW?: number | null, snap?: boolean, shadowless?: boolean): Glyph => {
    const fk = fkey || font;
    const m = FONT_METRICS[fk], v = m.s[str];
    const fsz = inkW ? inkW / v[2] : inkH / m.dh;
    const o = base('text', cx, cy, fsz * 2.2, fsz * 2.2, k, snap);
    const sw = strokeW(k, fsz);
    const so = truck && !shadowless ? Math.max(0.8, fsz * 0.05) / 2 : 0;   // centre digit and hard shadow together
    return Object.assign(o, {
      fs: q(fsz), text: str, tx: q(-(v[0] + (m.c ? m.c[0] : 0)) * fsz - so), ty: q(-(v[1] + (m.c ? m.c[1] : 0)) * fsz - so), tsh: tshFor(k, fsz),
      stroke: sw ? `${sw}px ${strokeC}` : '0px transparent', ff: FONTS[fk][0], fw: FONTS[fk][1], fk,
    });
  };
  // A digit, with the bar under 6 and 9; the pair is centred as one group.
  const digit = (d: string, cx: number, cy: number, H: number, k: string, snap?: boolean): Glyph[] => {
    if (d !== '6' && d !== '9') return [text(d, cx, cy, H, k, null, null, snap)];
    const gap = H * 0.1, t = Math.max(1, H * 0.08), m = FONT_METRICS[font];
    const out = [text(d, cx, cy - (gap + t) / 2, H, k, null, null, snap)];
    const bwid = m.s[d][2] * (H / m.dh) * 0.62;
    const bar = base('bar', cx, cy - (gap + t) / 2 + H / 2 + gap + t / 2, bwid, t, k, snap);
    const sw = strokeW(k, H / m.dh);
    const parts: string[] = [];
    if (sw) parts.push(`0 0 0 ${q(sw / 2)}px ${strokeC}`);
    if (glowOn) parts.push(`0 0 ${q((H / m.dh) * 0.078)}px ${k}AA`);
    if (truck) parts.push(`${q(Math.max(0.8, H * 0.07))}px ${q(Math.max(0.8, H * 0.07))}px 0 ${truckShadow}`);
    out.push(Object.assign(bar, { br: q(t / 2), bsh: parts.length ? parts.join(', ') : 'none' }));
    return out;
  };
  // Icons drawn in a 100-unit box; ink spans a fraction of the box, so box = wanted ink / fraction.
  const icon = (kind: IconKind, cx: number, cy: number, inkH: number, k: string, snap?: boolean) => {
    const s = inkH / ICON_INK[kind];
    return base(kind, cx, cy, s, s, k, snap);
  };
  const glyphs: Glyph[] = [];
  // Shared grid (fractions of card width, measured from the outer edge): margin M, cell C.
  const M = w * 0.08, C = w * 0.2;
  const cell0 = M - bw + C / 2;                       // centre of the top-left cell, face coordinates
  const ccx = iw / 2, ccy = ih / 2;
  const H = w * 0.46, HI = w * 0.13;                  // big digit ink height, corner digit ink height
  if (!isBack) {
    if (isNum) glyphs.push(...digit(face, ccx, ccy, H, col));
    else if (face === 'skip' || face === 'reverse') glyphs.push(icon(face, ccx, ccy, face === 'skip' ? w * 0.5 : H, col));
    else if (face === 'wild') glyphs.push(icon('wild', ccx, ccy, w * 0.5, col));
    else if (NEW_ICONS[face]) glyphs.push(icon(NEW_ICONS[face]!, ccx, ccy, w * 0.5, col));
    else if (NEW_DRAWS[face]) {
      // Art over label, centred as one group by their ink boxes.
      const d = NEW_DRAWS[face]!, Ht = w * 0.2, gap = w * 0.06, lk = wildish ? ink : col, hidden = truck && colourful && wildish;
      const m = FONT_METRICS[font], labH = (Ht / m.dh) * m.s[d.label][3];
      if (d.art === 'revWild') {
        const artH = w * 0.3, top = ccy - (artH + gap + labH) / 2;
        glyphs.push(icon('revWild', ccx, top + artH / 2, artH, col), text(d.label, ccx, top + artH + gap + labH / 2, Ht, lk, null, null, false, hidden));
      } else {
        const fb = fanBox(FANS[d.art]), fw2 = w * 0.5, k = fw2 / 100, fanH = (fb[3] - fb[1]) * k;
        const top = ccy - (fanH + gap + labH) / 2;
        const fan = Object.assign(base('fan', 0, 0, fw2, fw2 * 0.8, col), { fan: d.art });
        fan.x = q(ccx - ((fb[0] + fb[2]) / 2) * k); fan.y = q(top - fb[1] * k);
        glyphs.push(fan, text(d.label, ccx, top + fanH + gap + labH / 2, Ht, lk, null, null, false, hidden));
      }
    }
    else {
      const fb = FAN_BOXES[face === 'draw2' ? 'fan2' : 'fan4'];
      const fw2 = w * 0.5, k = fw2 / 100, fanH = (fb[3] - fb[1]) * k, Ht = w * 0.2, gap = w * 0.06;
      const top = ccy - (fanH + gap + Ht) / 2;
      const fan = base(face === 'draw2' ? 'fan2' : 'fan4', 0, 0, fw2, fw2 * 0.8, col);
      fan.x = q(ccx - ((fb[0] + fb[2]) / 2) * k); fan.y = q(top - fb[1] * k);
      glyphs.push(fan, text(face === 'draw2' ? '+2' : '+4', ccx, top + fanH + gap + Ht / 2, Ht, face === 'draw2' ? col : ink));
    }
    const idx: Glyph[] = [];
    if (isNum) idx.push(...digit(face, cell0, cell0, HI, col, true));
    else if (face === 'draw2' || face === 'wild4') idx.push(text(face === 'draw2' ? '+2' : '+4', cell0, cell0, HI * 0.8, face === 'draw2' ? col : ink, null, null, true));
    else if (face === 'wild') idx.push(icon('wild', cell0, cell0, HI * 1.08, col, true));
    else if (NEW_DRAWS[face]) {
      // A label too wide for the corner cell (+10) is fitted to 0.19 of the width.
      const label = NEW_DRAWS[face]!.label, m = FONT_METRICS[font], wide = ((HI * 0.8) / m.dh) * m.s[label][2] > w * 0.19;
      idx.push(text(label, cell0, cell0, HI * 0.8, wildish ? ink : col, null, wide ? w * 0.19 : null, true));
    }
    else if (NEW_CORNERS[face]) idx.push(icon(NEW_CORNERS[face]!, cell0, cell0, HI * 1.12, col, true));
    else idx.push(icon(face as 'skip' | 'reverse', cell0, cell0, face === 'skip' ? HI * 1.08 : HI, col, true));
    // Top-left index, and the same turned 180 degrees about the card centre.
    for (const g of idx) {
      g.rot = 0.01;   // same rasterisation path as the turned copy
      glyphs.push(g);
      glyphs.push({ ...g, x: q(iw - g.x - g.bw), y: q(ih - g.y - g.bh), rot: 180 });
    }
  } else {
    // Back: disc and wordmark, centred as one group. Truck Art writes the name in Devanagari, a little narrower
    // because its letters stand taller (the same word as the home and table titles).
    const word = wordmarkText(p.style).text, deva = word !== 'Kalesh';
    const disc = w * 0.3, gap = w * 0.05, bkey: FontKey = T ? font : 'baloo', ww = w * (deva ? 0.44 : 0.56);
    const m = FONT_METRICS[bkey], wh = (ww / m.s[word][2]) * m.s[word][3];
    const top = ccy - (disc * 0.84 + gap + wh) / 2;
    const d = base('wild', ccx, top + disc * 0.42, disc, disc, ink);
    glyphs.push(d, text(word, ccx, top + disc * 0.84 + gap + wh / 2, 0, ink, bkey, ww));
  }
  // Frames of the Indian trims, all inside the margin.
  const lw = q(Math.max(1, w * 0.009));
  const fr = (i: number, b: string): Frame => ({ i: q(Math.max(0, w * i - bw)), b, r: q(Math.max(2, ri - (w * i - bw))) });
  let frames: Frame[] = [];
  if (trim === 'truck') frames = [fr(0.05, `${q(Math.max(1.5, w * 0.016))}px solid ${acc}`)];
  if (trim === 'block') frames = [fr(0.03, `${lw}px solid ${acc}`), fr(0.044, `${q(Math.max(2, w * 0.018))}px dotted ${acc}`), fr(0.066, `${lw}px solid ${acc}`)];
  if (trim === 'kolam') frames = [fr(0.04, `${q(Math.max(2, w * 0.022))}px dotted ${acc}`)];
  if (trim === 'jaali') frames = [fr(0.035, `${lw}px solid ${acc}`), fr(0.055, `${q(Math.max(0.8, w * 0.005))}px solid ${acc}`)];
  if (trim === 'warli') frames = [fr(0.04, `${lw}px solid ${acc}`), fr(0.06, `${lw}px dashed ${acc}`)];
  // Corner art: top-right cell, and the same turned 180 degrees in the bottom-left cell.
  const motifs: Motif[] = [];
  if (T) {
    const m2 = truck ? (colourful ? (coloured ? (color === 'yellow' ? '#E8383D' : '#FFD23F') : '#E8383D') : (dark ? '#F4F4F6' : '#111114')) : acc!;
    const kind: MotifKind = trim === 'truck' ? 'flower' : trim === 'kolam' ? 'kolam' : trim === 'block' ? 'paisley' : trim === 'warli' ? 'warli' : 'lattice';
    const cs = 2 * Math.round(C / 2), x = Math.round(iw - (M - bw) - C), y = Math.round(M - bw);
    const mo = { kind, s: cs, m1: acc!, m2, c: bgc, lw: q(Math.max(0.8, w * 0.007)), st: q(Math.max(4, w * 0.04)) };
    motifs.push({ ...mo, x, y, rot: 0 }, { ...mo, x: iw - x - cs, y: ih - y - cs, rot: 180 });
  }
  const geos: Corner[] = [];
  if (geo && !isBack) {
    const s = q(w * 0.3), fill = coloured ? (colourful ? '#FFFFFF' : col) : conic;
    geos.push({ x: q(iw - s), y: 0, s, rot: 0, fill }, { x: 0, y: q(ih - s), s, rot: 180, fill });
  }
  const dots: Dots[] = [];
  if (comic && !isBack) {
    const dw = q(w * 0.5), dh = q(w * 0.45), dcol = colourful ? 'rgba(0,0,0,0.35)' : coloured ? col : lineInk, ds = q(w * 0.07);
    dots.push({ x: q(iw - dw), y: 0, w: dw, h: dh, rot: 0, col: dcol, ds }, { x: 0, y: q(ih - dh), w: dw, h: dh, rot: 180, col: dcol, ds });
  }
  return {
    w, h, r, ri, bw, iw, ih, edge, shadow, bgc, faceShadow, glyphs, frames, motifs, geos, dots,
    showPaper: paper, pi: q(w * 0.05), pir: q(Math.max(2, r - w * 0.03)), pshadow: `0 ${q(w * 0.012)}px ${q(w * 0.03)}px rgba(0,0,0,${dark ? 0.5 : 0.18})`,
    showPanel: isBack && !T, bi: q(w * 0.06 - bw), bir: q(Math.max(2, r - w * 0.06)), bline: colourful || dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)',
  };
}
