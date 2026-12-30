import assert from 'node:assert/strict';
import test from 'node:test';
import { STYLE_IDS } from '../../src/shared/protocol.ts';
import { cssToStyle, phoneRadii } from '../../src/web/styles/css.ts';
import { sceneArt } from '../../src/web/styles/sceneArt.ts';
import { SCENES } from '../../src/web/styles/scenes.data.ts';
import { seatBox, tableLayout } from '../../src/web/table/layout.ts';
import type { Box } from '../../src/web/table/layout.ts';

const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test('art never overlaps the UI', () => {
  const sizes = [[1440, 900], [1920, 1080], [1896, 1010], [2560, 1080], [1280, 1024], [768, 1024], [390, 844], [375, 667], [430, 932], [844, 390], [750, 340]];
  let pieces = 0;
  for (const style of STYLE_IDS) for (const theme of ['dark', 'light'] as const) for (const [vw, vh] of sizes) {
    for (let opp = 1; opp <= 9; opp++) for (const handSize of [7, 30]) {
      const L = tableLayout(vw, vh, opp, handSize);
      const ui: [string, Box][] = [['top bar', L.topBar], ['table', L.table], ['prompt', L.prompt], ['hand', L.hand.box], ['last move', L.lastMove],
        ...L.seats.map((s, i): [string, Box] => [`seat ${i}`, seatBox(s)])];
      for (const a of sceneArt(style, theme, L.mode, L.stage.w, L.stage.h)) {
        if (a.layer !== 'art') continue;
        pieces++;
        for (const [name, b] of ui) {
          assert.ok(!overlap(a, b), `${style} ${theme} ${vw}x${vh} opp ${opp}: ${a.node} ${JSON.stringify([a.x, a.y, a.w, a.h])} is over the ${name} ${JSON.stringify(b)}`);
        }
      }
    }
  }
  assert.ok(pieces > 1000);
});

test('every style has art or a backdrop on desktop, and phones only carry the light pieces', () => {
  for (const style of STYLE_IDS) {
    if (style !== 'flat') assert.ok(sceneArt(style, 'dark', 'desktop', 1440, 900).length > 0, style);
  }
  for (const style of ['neon', 'flat', 'bauhaus', 'paper', 'comic', 'clay', 'block', 'jaali'] as const) {
    assert.equal(sceneArt(style, 'dark', 'portrait', 390, 844).length, 0, style);
  }
  assert.ok(sceneArt('truck', 'light', 'portrait', 390, 844).some((a) => a.node === 'flower'));
  const wide = sceneArt('kolam', 'dark', 'landscape', 900, 390).filter((a) => a.layer === 'art');
  assert.ok(wide.some((a) => a.x > 700), 'right-hand art follows the right edge');
});

test('css declarations become style objects', () => {
  assert.deepEqual(cssToStyle('border-radius: 210px; border: 2px solid rgba(255,255,255,0.88); -webkit-mask-image: url(a;b); box-shadow: 0 0 22px rgba(255,255,255,0.16), inset 0 0 22px rgba(255,255,255,0.07)'), {
    borderRadius: '210px', border: '2px solid rgba(255,255,255,0.88)', WebkitMaskImage: 'url(a;b)',
    boxShadow: '0 0 22px rgba(255,255,255,0.16), inset 0 0 22px rgba(255,255,255,0.07)',
  });
  assert.equal(phoneRadii('border-radius: 210px; x: 1; border-radius: 44px'), 'border-radius: 116px; x: 1; border-radius: 44px');
});

test('art that would sit under a seat or the table is left out; a full backdrop stays', async () => {
  const { clearOf } = await import('../../src/web/styles/sceneArt.ts');
  const piece = (x: number, y: number, layer: 'art' | 'backdrop', w = 100, h = 100) => ({ x, y, w, h, layer, node: {} as never, props: {} });
  const kept = clearOf([piece(0, 0, 'art'), piece(500, 500, 'art'), piece(0, 520, 'backdrop', 1000, 10), piece(0, 0, 'backdrop', 1000, 1000), piece(900, 0, 'art')],
    [{ x: 450, y: 450, w: 120, h: 120 }], { w: 1000, h: 1000 });
  assert.deepEqual(kept.map((p) => [p.x, p.y, p.layer]), [[0, 0, 'art'], [0, 0, 'backdrop'], [900, 0, 'art']]);
});

test('desktop art on a wider or taller table: bands span it, corner art keeps its corner, the glow stays under the table', () => {
  const [w, h] = [1690, 1000];
  const at = (style: 'truck' | 'neon' | 'paper' | 'comic', theme: 'dark' | 'light' = 'dark') => sceneArt(style, theme, 'desktop', w, h);
  const bands = at('truck').filter((a) => a.node === 'stripes' || a.node === 'scallop');
  assert.ok(bands.length === 3 && bands.every((b) => b.x === 0 && b.w === w), 'truck bands span the width');
  assert.deepEqual(bands.map((b) => b.y).sort((p, q) => p - q), [0, 10, h - 10]);
  const ref = sceneArt('neon', 'dark', 'desktop', 1440, 900).find((a) => a.node === 'glow')!;
  const glow = at('neon').find((a) => a.node === 'glow')!;
  assert.deepEqual([glow.x - ref.x, glow.y - ref.y], [(w - 1440) / 2, (h - 900) / 2], 'the glow moves with the table');
  const corner = at('paper').filter((a) => a.node === 'paper_stack');
  assert.ok(corner.some((a) => a.x < 0 && a.y + a.h > h - 10), 'a stack still sits in the bottom-left corner');
  assert.ok(corner.some((a) => a.x + a.w > w - 10 && a.y < 0), 'a stack still sits in the top-right corner');
  const tone = at('comic').find((a) => a.node === 'halftone')!;
  assert.deepEqual([tone.x, tone.y, tone.w, tone.h], [0, 0, w, h], 'a full backdrop covers the table');
  for (const style of STYLE_IDS) for (const theme of ['dark', 'light'] as const) {
    assert.deepEqual(sceneArt(style, theme, 'desktop', 1440, 900).map((a) => [a.x, a.y, a.w, a.h]),
      SCENES[style][theme].desktop.map((p) => [p.x, p.y, p.w, p.h]), `${style} ${theme}: nothing moves at 1440x900`);
  }
});
