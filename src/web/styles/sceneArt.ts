// Room art placed on a stage of any size: pieces keep their place relative to the edge they belong to.
import type { StyleId } from '../../shared/protocol.ts';
import type { Mode } from '../table/layout.ts';
import { SCENES } from './scenes.data.ts';
import type { ArtNode } from './scenes.data.ts';
import type { Theme } from './tokens.ts';

export interface ArtPiece {
  x: number; y: number; w: number; h: number; node: ArtNode; layer: 'art' | 'backdrop';
  props: { vb?: string; svg?: string; css?: string; opacity?: number };
}
const REF: Record<Mode, readonly [number, number]> = { desktop: [1440, 900], portrait: [390, 844], landscape: [844, 390] };

/**
 * Laptop art is drawn for a 1440x900 room. On a wider or taller table each piece keeps to the edge it is
 * nearest; a piece across the middle (the glow behind the table) moves with the centred table, and a piece as
 * wide or tall as the room (a border band, a full backdrop) stretches to fit.
 */
function fit(pos: number, size: number, ref: number, real: number): [number, number] {
  if (size >= ref) return [0, real];
  if (pos < ref / 2 && pos + size > ref / 2) return [pos + (real - ref) / 2, size];
  return [pos + size / 2 < ref / 2 ? pos : pos + (real - ref), size];
}

export function sceneArt(style: StyleId, theme: Theme, mode: Mode, w: number, h: number): ArtPiece[] {
  const [rw, rh] = REF[mode];
  return SCENES[style][theme][mode].map((p) => {
    const [x, pw] = mode === 'desktop' ? fit(p.x, p.w, rw, w) : [p.ax === 'r' ? p.x + (w - rw) : p.ax === 'full' ? 0 : p.x, p.ax === 'full' ? w : p.w];
    const [y, ph] = mode === 'desktop' ? fit(p.y, p.h, rh, h) : [p.ay === 'b' ? h + p.y : p.y, p.h];
    return { x, y, w: pw, h: ph,
      node: p.node, layer: p.layer,
      props: { vb: p.vb, svg: p.svg, css: p.css, opacity: p.opacity },
    };
  });
}

/** Drops pieces that would sit under any of the boxes (seats, names, the table). Only a backdrop covering most of the stage stays regardless. */
export function clearOf(pieces: ArtPiece[], boxes: { x: number; y: number; w: number; h: number }[], stage: { w: number; h: number }): ArtPiece[] {
  return pieces.filter((p) => (p.layer === 'backdrop' && p.w * p.h >= 0.9 * stage.w * stage.h)
    || !boxes.some((b) => p.x < b.x + b.w && b.x < p.x + p.w && p.y < b.y + b.h && b.y < p.y + p.h));
}
