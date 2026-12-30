// The room's art on the home page, laid around the page's own content (title, name field, menu cards).
// Laptops: the room's art pieces that would sit under the content are left out. Phones carry only a few small
// pieces, so a piece that would sit under the content moves to the nearest free spot instead. Pure.
import type { StyleId } from '../../shared/protocol.ts';
import { clearOf, sceneArt } from '../styles/sceneArt.ts';
import type { ArtPiece } from '../styles/sceneArt.ts';
import type { Theme } from '../styles/tokens.ts';
import type { Box } from './scatter.ts';

/** Room kept between art and the page's text and controls. */
const CLEAR = 8;
const STEP = 8;

const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

export function homeArt(style: StyleId, theme: Theme, size: { w: number; h: number }, content: Box[]): ArtPiece[] {
  const blocked = content.map((b) => ({ x: b.x - CLEAR, y: b.y - CLEAR, w: b.w + 2 * CLEAR, h: b.h + 2 * CLEAR }));
  if (size.w >= 900) return clearOf(sceneArt(style, theme, 'desktop', size.w, size.h), blocked, size);
  const kept: ArtPiece[] = [];
  const free = (q: Box) => q.x >= 0 && q.y >= 0 && q.x + q.w <= size.w && q.y + q.h <= size.h
    && !blocked.some((b) => overlaps(q, b)) && !kept.some((k) => k.layer === 'art' && overlaps(q, k));
  for (const p of sceneArt(style, theme, 'portrait', size.w, size.h)) {
    if (p.layer !== 'art') {
      if (!blocked.some((b) => overlaps(p, b))) kept.push(p);
      continue;
    }
    if (free(p)) { kept.push(p); continue; }
    let best: ArtPiece | null = null, bestD = Infinity;
    for (let y = STEP; y + p.h <= size.h - STEP; y += STEP) {
      for (let x = STEP; x + p.w <= size.w - STEP; x += STEP) {
        const d = Math.hypot(x - p.x, y - p.y);
        if (d < bestD && free({ x, y, w: p.w, h: p.h })) { best = { ...p, x, y }; bestD = d; }
      }
    }
    if (best) kept.push(best);
  }
  return kept;
}
