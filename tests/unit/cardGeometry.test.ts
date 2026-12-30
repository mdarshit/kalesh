import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { cardGeometry } from '../../src/web/cards/geometry.ts';
import type { CardFace, CardProps } from '../../src/web/cards/geometry.ts';
import { FONT_METRICS } from '../../src/web/cards/metrics.ts';
import type { FontKey } from '../../src/web/cards/metrics.ts';
import { STYLE_IDS } from '../../src/shared/protocol.ts';
import type { StyleId } from '../../src/shared/protocol.ts';
import type { Colour } from '../../src/game/types.ts';

const FACES: CardFace[] = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'reverse', 'draw2', 'wild', 'wild4', 'back'];
const COLOURS: Colour[] = ['red', 'yellow', 'green', 'blue'];
const INDIAN: StyleId[] = ['truck', 'block', 'kolam', 'jaali', 'warli'];
const TRIM: Record<StyleId, string> = { neon: 'neon', flat: 'flat', bauhaus: 'geo', paper: 'paper', comic: 'comic', clay: 'clay', truck: 'truck', block: 'block', kolam: 'kolam', jaali: 'jaali', warli: 'warli' };

function* everyCard(width = 120): Generator<CardProps> {
  for (const style of STYLE_IDS) for (const faces of ['colour', 'mono'] as const) for (const theme of ['dark', 'light'] as const) {
    for (const [i, face] of FACES.entries()) {
      const wildish = face === 'wild' || face === 'wild4' || face === 'back';
      yield { style, faces, theme, face, colour: wildish ? null : COLOURS[i % 4], width };
    }
  }
}

// The design's own renderVals(), run as written in design/canvas/Card.dc.html.
const html = readFileSync(new URL('../../design/canvas/Card.dc.html', import.meta.url), 'utf8');
const script = /<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/.exec(html)![1];
const Component = new Function('DCLogic', `${script}; return Component;`)(class { props: Record<string, unknown> = {}; });
function design(p: CardProps): Record<string, unknown> {
  const c = new Component();
  c.props = { theme: p.theme, trim: TRIM[p.style], faces: p.faces, color: p.colour ?? 'red', face: p.face, w: p.width };
  return c.renderVals();
}
const KINDS = ['Text', 'Bar', 'Skip', 'Rev', 'Wild', 'Fan2', 'Fan4'];
const KIND_NAMES: Record<string, string> = { Text: 'text', Bar: 'bar', Skip: 'skip', Rev: 'reverse', Wild: 'wild', Fan2: 'fan2', Fan4: 'fan4' };
const MOTIFS: Record<string, string> = { Flower: 'flower', Kolam: 'kolam', Paisley: 'paisley', Warli: 'warli', Lattice: 'lattice' };
function normalise(v: Record<string, unknown>): Record<string, unknown> {
  const glyphs = (v.glyphs as Record<string, unknown>[]).map((g) => {
    const out: Record<string, unknown> = { ...g, kind: KIND_NAMES[KINDS.find((k) => g['is' + k])!] };
    for (const k of KINDS) delete out['is' + k];
    return out;
  });
  const motifs = (v.motifs as Record<string, unknown>[]).map((m) => {
    const out: Record<string, unknown> = { ...m, kind: MOTIFS[Object.keys(MOTIFS).find((k) => m['is' + k])!] };
    for (const k of Object.keys(MOTIFS)) delete out['is' + k];
    return out;
  });
  return { ...v, glyphs, motifs };
}

test('the card geometry is the design renderVals, for every card at three widths', () => {
  let n = 0;
  for (const width of [46, 120, 200]) for (const p of everyCard(width)) {
    const mine = JSON.parse(JSON.stringify(cardGeometry(p)));
    delete mine.iw; delete mine.ih;
    for (const g of mine.glyphs) delete g.fk;
    const theirs = normalise(JSON.parse(JSON.stringify(design(p))));
    // One change from the design (2026-12-11): Truck Art backs write कलेश, so the disc and word differ (own test below).
    if (p.style === 'truck' && p.face === 'back') { mine.glyphs = []; theirs.glyphs = []; }
    assert.deepEqual(mine, theirs, `${p.style} ${p.faces} ${p.theme} ${p.face} w${width}`);
    n++;
  }
  assert.equal(n, 704 * 3);
});

test('index bottom-right is the top-left turned about the centre', () => {
  for (const p of everyCard()) {
    const g = cardGeometry(p);
    if (p.face === 'back') continue;
    const turned = g.glyphs.filter((x) => x.rot === 180);
    assert.ok(turned.length >= 1, `${p.style} ${p.face} has a turned index`);
    for (const t of turned) {
      const o = g.glyphs[g.glyphs.indexOf(t) - 1];
      assert.equal(o.rot, 0.01);
      assert.ok(Math.abs(t.x - (g.iw - o.x - o.bw)) < 0.051, `${p.style} ${p.face} x`);
      assert.ok(Math.abs(t.y - (g.ih - o.y - o.bh)) < 0.051, `${p.style} ${p.face} y`);
      assert.deepEqual([t.kind, t.text, t.fs, t.bw, t.bh], [o.kind, o.text, o.fs, o.bw, o.bh]);
    }
  }
});

test('big digit ink height is 0.46 of the width', () => {
  for (const p of everyCard()) {
    if (!/^[0-9]$/.test(p.face)) continue;
    const big = cardGeometry(p).glyphs.find((x) => x.kind === 'text' && x.rot === 0)!;
    const ink = big.fs * FONT_METRICS[big.fk as FontKey].dh;
    assert.ok(Math.abs(ink - 0.46 * p.width) <= 0.01 * p.width, `${p.style} ${p.face}: ${ink.toFixed(1)}`);
  }
});

test('corner art sits in mirrored cells', () => {
  for (const p of everyCard()) {
    const g = cardGeometry(p);
    if (!INDIAN.includes(p.style)) { assert.equal(g.motifs.length, 0); continue; }
    const [a, b] = g.motifs;
    assert.equal(g.motifs.length, 2);
    const M = 0.08 * p.width;
    assert.ok(Math.abs(a.x + a.s - (g.iw - (M - g.bw))) <= 1, `${p.style} top-right cell x`);
    assert.ok(Math.abs(a.y - (M - g.bw)) <= 1, `${p.style} top-right cell y`);
    assert.deepEqual([b.x, b.y, b.rot], [g.iw - a.x - a.s, g.ih - a.y - a.s, 180]);
  }
});

// ---- New faces (Two Sides and Brutal) ----
import { NEW_SHEET } from '../../src/web/cards/sheet.ts';
import { FANS, fanBox } from '../../src/web/cards/fans.ts';
import { ICON_INK } from '../../src/web/cards/geometry.ts';
import { CARD_COLOURS, SIDE_B } from '../../src/web/styles/tokens.ts';

function* everyNewCard(width = 120): Generator<CardProps> {
  for (const style of STYLE_IDS) for (const faces of ['colour', 'mono'] as const) for (const theme of ['dark', 'light'] as const) {
    for (const c of NEW_SHEET) yield { style, faces, theme, width, ...c };
  }
}
/** Ink box of a glyph: text by its measured ink, everything else by its drawing box. */
function inkBox(g: ReturnType<typeof cardGeometry>['glyphs'][number]): [number, number, number, number] {
  if (g.kind !== 'text') return [g.x, g.y, g.x + g.bw, g.y + g.bh];
  const v = FONT_METRICS[g.fk].s[g.text], cx = g.x + g.bw / 2, cy = g.y + g.bh / 2;
  return [cx - (v[2] * g.fs) / 2, cy - (v[3] * g.fs) / 2, cx + (v[2] * g.fs) / 2, cy + (v[3] * g.fs) / 2];
}

test('new faces: every mark lies inside the card face', () => {
  let n = 0;
  for (const width of [46, 120]) for (const p of everyNewCard(width)) {
    const g = cardGeometry(p);
    for (const gl of g.glyphs) {
      const [x0, y0, x1, y1] = inkBox(gl);
      assert.ok(x0 >= -0.5 && y0 >= -0.5 && x1 <= g.iw + 0.5 && y1 <= g.ih + 0.5, `${p.style} ${p.faces} ${p.face} w${width}: ${gl.kind} ${gl.text} at ${[x0, y0, x1, y1].map((v) => v.toFixed(1))}`);
    }
    n++;
  }
  assert.equal(n, 2 * 44 * NEW_SHEET.length);
});

test('new faces: the bottom-right corner is the top-left turned about the centre', () => {
  for (const p of everyNewCard()) {
    const g = cardGeometry(p);
    const turned = g.glyphs.filter((x) => x.rot === 180);
    assert.ok(turned.length >= 1, `${p.style} ${p.face} has a turned corner`);
    for (const t of turned) {
      const o = g.glyphs[g.glyphs.indexOf(t) - 1];
      assert.ok(Math.abs(t.x - (g.iw - o.x - o.bw)) < 0.051 && Math.abs(t.y - (g.ih - o.y - o.bh)) < 0.051, `${p.style} ${p.face}`);
      assert.deepEqual([t.kind, t.text, t.fs, t.bw, t.bh], [o.kind, o.text, o.fs, o.bw, o.bh]);
    }
  }
});

test('new faces: draw labels match the Classic +2 sizes; +10 is fitted to the corner cell', () => {
  for (const p of everyNewCard()) {
    const labels = cardGeometry(p).glyphs.filter((x) => x.kind === 'text' && x.text.startsWith('+'));
    if (!labels.length) continue;
    const m = FONT_METRICS[labels[0].fk];
    const [big, corner] = labels;
    // Font sizes are rounded to 0.1 px, so ink heights land within 0.05 px.
    assert.ok(Math.abs(big.fs * m.dh - 0.2 * p.width) <= 0.05, `${p.style} ${p.face} centre label`);
    const cw = corner.fs * m.s[corner.text][2], ch = corner.fs * m.dh;
    if (corner.text === "+10") assert.ok(cw <= 0.19 * p.width + 0.1, `${p.style} +10 corner ${cw.toFixed(1)} wide`);
    else assert.ok(Math.abs(ch - 0.13 * 0.8 * p.width) <= 0.05, `${p.style} ${p.face} corner label`);
  }
});

test('new faces: the fan and its label sit on the card centre', () => {
  for (const p of everyNewCard()) {
    const g = cardGeometry(p);
    const fan = g.glyphs.find((x) => x.kind === 'fan' || x.kind === 'revWild');
    if (!/^(draw[145]|wild(2|Colour|Rev4|6|10))$/.test(p.face)) continue;
    assert.ok(fan, `${p.style} ${p.face} has a fan`);
    const label = g.glyphs.find((x) => x.kind === 'text' && x.rot === 0)!;
    const [lx0, , lx1, ly1] = inkBox(label);
    assert.ok(Math.abs((lx0 + lx1) / 2 - g.iw / 2) < 0.6, `${p.style} ${p.face} label x`);
    let fx0: number, fy0: number, fx1: number;
    if (fan.kind === 'fan') {
      const b = fanBox(FANS[fan.fan!]), k = fan.bw / 100;
      [fx0, fy0, fx1] = [fan.x + b[0] * k, fan.y + b[1] * k, fan.x + b[2] * k];
    } else {
      const half = (ICON_INK.revWild * fan.bh) / 2, cx = fan.x + fan.bw / 2, cy = fan.y + fan.bh / 2;
      [fx0, fy0, fx1] = [cx - half, cy - half, cx + half];
    }
    assert.ok(Math.abs((fx0 + fx1) / 2 - g.iw / 2) < 0.6, `${p.style} ${p.face} fan x`);
    assert.ok(Math.abs((fy0 + ly1) / 2 - g.ih / 2) < 0.6, `${p.style} ${p.face} group y`);
  }
});

test('new faces: wild faces get the wild background; dark-side faces use pink, teal, orange and purple', () => {
  for (const style of STYLE_IDS) for (const faces of ['colour', 'mono'] as const) for (const theme of ['dark', 'light'] as const) {
    const at = (face: CardProps['face'], colour: CardProps['colour'], side: 'light' | 'dark' = 'light') => cardGeometry({ style, faces, theme, width: 120, face, colour, side });
    const wild = at('wild', null);
    for (const f of ['wild2', 'wildColour', 'wildRev4', 'wild6', 'wild10', 'roulette'] as const) assert.equal(at(f, null).bgc, wild.bgc, `${style} ${faces} ${theme} ${f}`);
    const pal = faces === 'colour' ? 'solid' : theme;
    const darkWild = at('wild', null, 'dark').glyphs[0];
    assert.deepEqual([darkWild.pr, darkWild.py, darkWild.pg, darkWild.pb], Object.values(SIDE_B[pal]), `${style} ${faces} ${theme} dark wild`);
    assert.deepEqual([wild.glyphs[0].pr, wild.glyphs[0].py, wild.glyphs[0].pg, wild.glyphs[0].pb], Object.values(CARD_COLOURS[pal]));
    if (faces === 'colour' && !['truck', 'block', 'kolam', 'jaali', 'warli'].includes(style)) assert.equal(at('5', 'teal', 'dark').bgc, SIDE_B.solid.teal);
  }
});

test('Truck Art card backs carry the Devanagari name, about the size of the Latin word; other styles keep Kalesh', () => {
  for (const style of STYLE_IDS) for (const theme of ['dark', 'light'] as const) for (const faces of ['colour', 'mono'] as const) {
    const g = cardGeometry({ style, faces, theme, face: 'back', colour: null, width: 120 });
    const words = g.glyphs.filter((x) => x.kind === 'text').map((x) => x.text);
    assert.deepEqual(words, [style === 'truck' ? 'कलेश' : 'Kalesh'], `${style} ${theme} ${faces}`);
  }
  const word = cardGeometry({ style: 'truck', faces: 'colour', theme: 'dark', face: 'back', colour: null, width: 120 }).glyphs.find((x) => x.kind === 'text')!;
  const ink = FONT_METRICS.rozha.s['कलेश'];
  const latinH = ((120 * 0.56) / FONT_METRICS.rozha.s.Kalesh[2]) * FONT_METRICS.rozha.s.Kalesh[3];
  assert.ok(word.fs * ink[2] <= 120 * 0.56, 'no wider than the Latin word');
  assert.ok(word.fs * ink[3] <= latinH * 1.3 && word.fs * ink[3] >= latinH, `ink height ${word.fs * ink[3]} against ${latinH}`);
});
