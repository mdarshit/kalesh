import assert from 'node:assert/strict';
import test from 'node:test';
import { STYLE_IDS } from '../../src/shared/protocol.ts';
import { homeArt } from '../../src/web/home/homeArt.ts';
import type { Box } from '../../src/web/home/scatter.ts';
import { homeBoxes } from './homeBoxes.ts';

const overlap = (a: Box, b: Box, m = 0) => a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m;
const inside = (a: Box, page: { w: number; h: number }) =>
  (Math.max(0, Math.min(a.x + a.w, page.w) - Math.max(a.x, 0)) * Math.max(0, Math.min(a.y + a.h, page.h) - Math.max(a.y, 0))) / (a.w * a.h);
const SIZES = [[1270, 670], [1920, 1080], [1440, 900], [1270, 600], [390, 844], [375, 667], [430, 932], [844, 390]] as const;

test('room art on the home never sits under the title, name field or menu, and never piles up', () => {
  let pieces = 0;
  for (const style of STYLE_IDS) for (const theme of ['dark', 'light'] as const) for (const [w, h] of SIZES) {
    const { page, boxes } = homeBoxes({ w, h });
    const art = homeArt(style, theme, page, boxes).filter((a) => a.layer === 'art');
    const at = `${style} ${theme} ${w}x${h}`;
    art.forEach((a, i) => {
      pieces++;
      for (const b of boxes) assert.ok(!overlap(a, b, 8), `${at}: ${a.node} ${JSON.stringify([a.x, a.y, a.w, a.h])} is under ${JSON.stringify(b)}`);
      // Laptop art runs off the edges by design (as on the table); the phone pieces this code moves stay on the page.
      if (w < 900) assert.ok(inside(a, page) >= 0.6, `${at}: ${a.node} is mostly off the page`);
      // Laptop art may nest by design (Warli's two dance rings); moved phone pieces never land on each other.
      if (w < 900) art.slice(0, i).forEach((o) => assert.ok(!overlap(a, o), `${at}: ${a.node} lies on ${o.node}`));
    });
  }
  assert.ok(pieces > 100, `${pieces} pieces`);
});

test('phones keep their art by moving it beside the menu cards', () => {
  for (const theme of ['dark', 'light'] as const) for (const [style, node] of [['truck', 'flower'], ['kolam', 'rosette'], ['warli', 'sun']] as const) {
    for (const [w, h] of [[390, 844], [375, 667], [430, 932]] as const) {
      const { page, boxes } = homeBoxes({ w, h });
      const kept = homeArt(style, theme, page, boxes).filter((a) => a.node === node);
      assert.ok(kept.length >= 1, `${style} ${theme} ${w}x${h}: no ${node} left`);
    }
  }
});

test('border bands span the page; the same page always gets the same art', () => {
  for (const [w, h] of [[1270, 670], [390, 844]] as const) {
    const { page, boxes } = homeBoxes({ w, h });
    const bands = homeArt('truck', 'dark', page, boxes).filter((a) => a.node === 'stripes');
    assert.ok(bands.length === 2 && bands.every((b) => b.x === 0 && b.w === page.w), `${w}x${h} bands`);
    assert.deepEqual(homeArt('kolam', 'light', page, boxes), homeArt('kolam', 'light', page, boxes));
  }
});
