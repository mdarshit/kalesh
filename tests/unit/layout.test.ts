import assert from 'node:assert/strict';
import test from 'node:test';
import { seatBox, tableLayout } from '../../src/web/table/layout.ts';
import type { Box } from '../../src/web/table/layout.ts';

const near = (a: number, b: number, tol: number, what: string) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} not within ${tol} of ${b}`);
const inside = (b: Box, w: number, h: number, what: string) =>
  assert.ok(b.x >= -0.01 && b.y >= -0.01 && b.x + b.w <= w + 0.01 && b.y + b.h <= h + 0.01, `${what} ${JSON.stringify(b)} leaves the ${w}x${h} stage`);
const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test('portrait 390x844 with 3 opponents matches the mockup', () => {
  const L = tableLayout(390, 844, 3, 8);
  assert.equal(L.mode, 'portrait');
  assert.deepEqual(L.stage, { w: 390, h: 844 });
  assert.deepEqual(L.seats.map((s) => s.avatar.x + s.avatar.w / 2), [66, 195, 324]);
  assert.deepEqual(L.seats.map((s) => s.avatar.y), [132, 118, 132]);
  assert.deepEqual(L.table, { x: 12, y: 238, w: 366, h: 316 });
  assert.deepEqual([L.draw.x, L.draw.y, L.discard.x, L.discard.y, L.pileW], [91, 330, 211, 330, 88]);
  assert.equal(L.hand.cardW, 84);
  near(L.hand.xs[0], 24, 0.5, 'xs[0]');
  near(L.hand.xs[1] - L.hand.xs[0], 36.9, 0.1, 'step');
  assert.equal(L.hand.y, 656);
  assert.equal(L.prompt.y, 568);
  assert.equal(L.hand.scroll, false);
});

test('landscape 844x390 matches the mockup', () => {
  const L = tableLayout(844, 390, 3, 8);
  assert.equal(L.mode, 'landscape');
  assert.deepEqual(L.stage, { w: 844, h: 390 });
  assert.deepEqual(L.table, { x: 150, y: 66, w: 544, h: 186 });
  assert.deepEqual(L.seats.map((s) => [s.avatar.x, s.avatar.y]), [[68, 132], [398, 8], [728, 132]]);
  assert.equal(L.seats[1].name.anchor, 'right');
  assert.equal(L.hand.cardW, 66);
  near(L.hand.xs[0], 206, 1, 'xs[0]');
  near(L.hand.xs[1] - L.hand.xs[0], 52, 0.01, 'step');
  assert.deepEqual([L.draw.x, L.draw.y, L.discard.x, L.discard.y], [344, 110, 436, 110]);
});

test('desktop 1440x900 matches the mockup', () => {
  const L = tableLayout(1440, 900, 3, 8);
  assert.equal(L.mode, 'desktop');
  assert.equal(L.scale, 1);
  assert.deepEqual(L.table, { x: 210, y: 196, w: 1020, h: 420 });
  assert.deepEqual([L.draw.x, L.draw.y, L.discard.x, L.discard.y], [584, 318, 738, 318]);
  // The top seat sits 12 lower than in the mockup (94), so its name pill clears the top bar (2026-12-11).
  assert.deepEqual(L.seats.map((s) => [s.avatar.x, s.avatar.y]), [[92, 366], [682, 106], [1272, 366]]);
  assert.deepEqual(L.seats.map((s) => [s.fan.x, s.fan.y, s.fan.rot]), [[156, 404, 90], [720, 162, 180], [1284, 404, -90]]);
  assert.equal(L.hand.cardW, 118);
  assert.equal(L.hand.xs[0], 339);
  assert.equal(L.hand.xs[1] - L.hand.xs[0], 92);
  assert.equal(L.prompt.y, 622);
  assert.equal(tableLayout(1920, 1080, 3, 8).scale, 1.2);
});

test('modes follow the screen shape', () => {
  assert.equal(tableLayout(375, 667, 3, 7).mode, 'portrait');
  assert.equal(tableLayout(750, 340, 3, 7).mode, 'landscape');
  assert.equal(tableLayout(1270, 670, 3, 7).mode, 'desktop');
  assert.equal(tableLayout(768, 1024, 3, 7).mode, 'desktop');
  const small = tableLayout(360, 560, 3, 7);
  assert.deepEqual([small.mode, small.stage.h, small.scale], ['portrait', 640, 560 / 640]);
});

test('nothing overlaps or leaves the stage', () => {
  const sizes = [[1920, 1080], [1440, 900], [1270, 670], [1896, 1010], [2560, 1080], [1280, 1024], [768, 1024], [390, 844], [375, 667], [430, 932], [844, 390], [750, 340]];
  for (const [vw, vh] of sizes) for (let opp = 1; opp <= 9; opp++) for (let hand = 1; hand <= 30; hand++) {
    const L = tableLayout(vw, vh, opp, hand);
    const { w, h } = L.stage;
    const at = `${vw}x${vh} opp ${opp} hand ${hand}`;
    assert.equal(L.seats.length, opp, at);
    inside(L.table, w, h, `${at} table`);
    inside(L.prompt, w, h, `${at} prompt`);
    inside(L.hand.box, w, h, `${at} hand`);
    inside(L.draw, w, h, `${at} draw`);
    assert.equal(L.hand.xs.length, hand, at);
    if (!L.hand.scroll) for (const x of L.hand.xs) assert.ok(x >= L.hand.box.x - 0.01 && x + L.hand.cardW <= L.hand.box.x + L.hand.box.w + 0.01, `${at} card at ${x}`);
    for (const pile of [L.draw, L.discard]) {
      assert.ok(pile.x >= L.table.x && pile.y >= L.table.y && pile.x + pile.w <= L.table.x + L.table.w && pile.y + pile.h <= L.table.y + L.table.h, `${at} pile on the table`);
    }
    assert.ok(!overlap(L.draw, L.discard), `${at} piles overlap`);
    const boxes = L.seats.map((s) => seatBox(s));
    boxes.forEach((b, i) => inside(b, w, h, `${at} seat ${i}`));
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      assert.ok(!overlap(boxes[i], boxes[j]), `${at} seats ${i} and ${j} overlap: ${JSON.stringify(boxes[i])} ${JSON.stringify(boxes[j])}`);
    }
    for (const b of boxes) assert.ok(!overlap(b, L.hand.box) && !overlap(b, L.prompt), `${at} seat over the hand or prompt`);
    assert.ok(!overlap(L.prompt, L.hand.box), `${at} prompt over hand`);
  }
});

test('30 cards on a phone scroll', () => {
  for (const [vw, vh] of [[390, 844], [844, 390], [375, 667]]) {
    const L = tableLayout(vw, vh, 3, 30);
    assert.equal(L.hand.scroll, true, `${vw}x${vh}`);
    assert.ok(L.hand.xs[1] - L.hand.xs[0] >= 28);
  }
  assert.equal(tableLayout(1440, 900, 3, 30).hand.scroll, false);
  assert.equal(tableLayout(390, 844, 3, 10).hand.scroll, false);
});

test('portrait: the 40 px top-bar buttons clear every opponent name pill', () => {
  for (let opp = 1; opp <= 9; opp++) {
    const L = tableLayout(390, 844, opp, 7);
    const bottom = L.topBar.y + L.topBar.h / 2 + 20;
    for (const s of L.seats) assert.ok(bottom < s.name.y, `${opp} opponents: buttons end at ${bottom}, a name starts at ${s.name.y}`);
  }
});

test('desktop windows of any shape are filled edge to edge: no empty strips at the sides or top', () => {
  for (const [vw, vh] of [[1896, 1010], [1920, 1080], [2560, 1080], [1440, 900], [1280, 1024], [768, 1024]]) {
    const L = tableLayout(vw, vh, 2, 7);
    const at = `${vw}x${vh}`;
    near(L.stage.w * L.scale, vw, 0.5, `${at} stage width`);
    near(L.stage.h * L.scale, vh, 0.5, `${at} stage height`);
    near(L.table.x + L.table.w / 2, L.stage.w / 2, 0.5, `${at} table centred across`);
    near(L.table.y + L.table.h / 2 - L.stage.h / 2, 406 - 450, 0.5, `${at} table centred down, as in the mockup`);
    assert.deepEqual([L.topBar.x, L.topBar.x + L.topBar.w], [28, L.stage.w - 28], `${at} top bar spans the screen`);
    near(L.lastMove.y + L.lastMove.h, L.stage.h - 28, 0.5, `${at} last move sits at the bottom`);
  }
});

test('desktop: the top-bar buttons clear every opponent name pill', () => {
  for (const [vw, vh] of [[1440, 900], [1896, 1010], [1280, 1024]]) for (let opp = 1; opp <= 9; opp++) {
    const L = tableLayout(vw, vh, opp, 7);
    const bottom = L.topBar.y + L.topBar.h;
    for (const s of L.seats) assert.ok(s.name.y >= bottom + 4, `${vw}x${vh}, ${opp} opponents: buttons end at ${bottom}, a name starts at ${s.name.y}`);
  }
});
