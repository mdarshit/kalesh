import assert from 'node:assert/strict';
import test from 'node:test';
import { cardWidthFor, HOME_FAN, rotatedBox, scatterCards } from '../../src/web/home/scatter.ts';
import type { Box, Placed } from '../../src/web/home/scatter.ts';
import { homeBoxes } from './homeBoxes.ts';

const MARGIN = 8;
const area = (b: Box) => Math.max(0, b.w) * Math.max(0, b.h);
const cut = (a: Box, b: Box): Box => {
  const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y);
  return { x, y, w: Math.min(a.x + a.w, b.x + b.w) - x, h: Math.min(a.y + a.h, b.y + b.h) - y };
};
const grow = (b: Box, m: number): Box => ({ x: b.x - m, y: b.y - m, w: b.w + 2 * m, h: b.h + 2 * m });

/** The rules every layout keeps: clear of the page's text and controls, mostly on screen, not piled up. */
function checkRules(cards: Placed[], view: { w: number; h: number }, avoid: Box[]) {
  const screen = { x: 0, y: 0, w: view.w, h: view.h };
  cards.forEach((c, i) => {
    const b = rotatedBox(c);
    for (const a of avoid) assert.equal(area(cut(b, grow(a, MARGIN))), 0, `card ${i} ${JSON.stringify(b)} covers ${JSON.stringify(a)}`);
    assert.ok(area(cut(b, screen)) / area(b) >= 0.55, `card ${i} is mostly off screen`);
    assert.ok(Math.abs(c.rot) >= 8 && Math.abs(c.rot) <= 38, `card ${i} turned ${c.rot}`);
    cards.slice(0, i).forEach((d, j) => {
      assert.ok(area(cut(b, rotatedBox(d))) <= 0.15 * area(b), `cards ${j} and ${i} pile up`);
    });
  });
}

// The home page's boxes at 390x844: title, card fan, form, Solo button.
const PHONE = { w: 390, h: 844 };
const PHONE_AVOID: Box[] = [
  { x: 85, y: 133, w: 220, h: 66 }, { x: 85, y: 223, w: 220, h: 120 },
  { x: 16, y: 367, w: 358, h: 272 }, { x: 125, y: 663, w: 140, h: 48 },
];
const DESK = { w: 1440, h: 900 };
const DESK_AVOID: Box[] = [{ x: 520, y: 120, w: 400, h: 660 }];

test('card size follows the screen, between 64 and 150 px wide', () => {
  assert.equal(cardWidthFor(PHONE), 66);
  assert.equal(cardWidthFor(DESK), 150);
  assert.equal(cardWidthFor({ w: 750, h: 340 }), 64);
  assert.equal(cardWidthFor({ w: 1270, h: 670 }), 114);
});

test('a rotated card is measured by the box around it', () => {
  const b = rotatedBox({ x: 0, y: 0, w: 100, h: 150, rot: 90 });
  assert.ok(Math.abs(b.w - 150) < 0.01 && Math.abs(b.h - 100) < 0.01);
  assert.ok(Math.abs(b.x - -25) < 0.01 && Math.abs(b.y - 25) < 0.01);
});

test('on a phone the cards fill the free corners and never touch the form', () => {
  const cards = scatterCards(PHONE, PHONE_AVOID);
  assert.ok(cards.length >= 4, `only ${cards.length} cards`);
  checkRules(cards, PHONE, PHONE_AVOID);
  assert.ok(cards.every((c) => c.w === 66 && c.h === 99));
});

test('on a laptop the cards lie on both sides of the column', () => {
  const cards = scatterCards(DESK, DESK_AVOID);
  assert.ok(cards.length >= 7, `only ${cards.length} cards`);
  checkRules(cards, DESK, DESK_AVOID);
  const mid = (c: Placed) => c.x + c.w / 2;
  assert.ok(cards.some((c) => mid(c) < 520) && cards.some((c) => mid(c) > 920));
  const faces = new Set(cards.map((c) => `${c.colour}-${c.face}`));
  assert.ok(faces.size === cards.length, 'every card is different');
  assert.ok(cards.some((c) => c.colour === null), 'a wild card is among them');
});

test('a sideways phone with a tall page keeps the rules', () => {
  const view = { w: 750, h: 720 };
  const avoid = [{ x: 265, y: 40, w: 220, h: 66 }, { x: 265, y: 130, w: 220, h: 120 }, { x: 175, y: 274, w: 400, h: 272 }, { x: 305, y: 570, w: 140, h: 48 }];
  checkRules(scatterCards(view, avoid), view, avoid);
});

test('the same screen always gets the same cards', () => {
  assert.deepEqual(scatterCards(DESK, DESK_AVOID), scatterCards(DESK, DESK_AVOID));
});

test('no free space means no cards', () => {
  assert.deepEqual(scatterCards(PHONE, [{ x: -50, y: -50, w: 500, h: 950 }]), []);
});

test('no background card repeats a card in the home fan', () => {
  const fan = new Set(HOME_FAN.map(([c, f]) => `${c}-${f}`));
  for (const view of [PHONE, DESK]) {
    for (const c of scatterCards(view, view === PHONE ? PHONE_AVOID : DESK_AVOID)) assert.ok(!fan.has(`${c.colour}-${c.face}`), `${c.colour} ${c.face} is in the fan`);
  }
});

const BIG = { w: 1920, h: 1080 };
const BIG_AVOID: Box[] = [{ x: 760, y: 240, w: 400, h: 600 }];
const centre = (c: Placed) => ({ x: c.x + c.w / 2, y: c.y + c.h / 2 });

test('on a big screen the cards spread evenly over both sides', () => {
  const cards = scatterCards(BIG, BIG_AVOID);
  checkRules(cards, BIG, BIG_AVOID);
  const left = cards.filter((c) => centre(c).x < BIG.w / 2).length, right = cards.length - left;
  assert.ok(Math.abs(left - right) <= 2, `${left} on the left, ${right} on the right`);
  assert.ok(cards.length <= 10, `${cards.length} cards is too busy`);
});

test('cards next to each other have different colours', () => {
  for (const [view, avoid] of [[PHONE, PHONE_AVOID], [DESK, DESK_AVOID], [BIG, BIG_AVOID]] as const) {
    const cards = scatterCards(view, [...avoid]);
    cards.forEach((a, i) => cards.slice(0, i).forEach((b) => {
      const near = Math.hypot(centre(a).x - centre(b).x, centre(a).y - centre(b).y) < a.w * 2.2;
      if (near && a.colour) assert.notEqual(a.colour, b.colour, `${a.colour} ${a.face} next to ${b.colour} ${b.face} at ${view.w}x${view.h}`);
    }));
  }
});

test('no corner gets a pile of cards at common laptop sizes', () => {
  for (const w of [1240, 1270, 1280, 1300, 1366, 1440, 1536]) for (const h of [600, 620, 640, 660, 680, 700, 720]) {
    const { page, boxes } = homeBoxes({ w, h });
    const cards = scatterCards(page, boxes);
    checkRules(cards, page, boxes);
    for (const a of cards) {
      const d = cards.filter((b) => b !== a).map((b) => Math.hypot(centre(a).x - centre(b).x, centre(a).y - centre(b).y) / a.w);
      assert.ok(d.every((x) => x >= 1.45), `${w}x${h}: ${a.colour} ${a.face} is ${Math.min(...d).toFixed(2)} card widths from another`);
      assert.ok(d.filter((x) => x < 2.1).length < 2, `${w}x${h}: ${a.colour} ${a.face} has ${d.filter((x) => x < 2.1).length} cards close by`);
    }
  }
});
