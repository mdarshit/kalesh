import assert from 'node:assert/strict';
import test from 'node:test';
import { menuCardBox, menuLayout, pose } from '../../src/web/home/menu.ts';

test('phones get two columns of big menu cards', () => {
  assert.deepEqual(menuLayout({ w: 390, h: 844 }, 3), { cols: 2, gap: 14, width: 172 });
  assert.deepEqual(menuLayout({ w: 390, h: 844 }, 4), { cols: 2, gap: 14, width: 172 });
  assert.deepEqual(menuLayout({ w: 360, h: 640 }, 3), { cols: 2, gap: 14, width: 132 });
});

test('laptops get one row', () => {
  assert.deepEqual(menuLayout({ w: 1440, h: 900 }, 3), { cols: 3, gap: 22, width: 200 });
  assert.deepEqual(menuLayout({ w: 1440, h: 900 }, 4), { cols: 4, gap: 22, width: 200 });
  assert.deepEqual(menuLayout({ w: 1920, h: 1080 }, 4), { cols: 4, gap: 22, width: 220 });
  assert.deepEqual(menuLayout({ w: 1270, h: 670 }, 4), { cols: 4, gap: 22, width: 200 });
});

test('short sideways screens shrink the cards, never below 96', () => {
  assert.deepEqual(menuLayout({ w: 844, h: 390 }, 3), { cols: 3, gap: 22, width: 106 });
  assert.deepEqual(menuLayout({ w: 750, h: 340 }, 3), { cols: 3, gap: 22, width: 96 });
});

test('cards held like a hand: outer cards turn out and sit lower; a second row alternates', () => {
  assert.deepEqual([0, 1, 2].map((i) => pose(i, 3, 3)), [{ rot: -4.5, lift: 6 }, { rot: 0, lift: 0 }, { rot: 4.5, lift: 6 }]);
  assert.deepEqual([0, 1, 2].map((i) => pose(i, 3, 2)), [{ rot: -4, lift: 0 }, { rot: 4, lift: 0 }, { rot: -4, lift: 0 }]);
});

test('a menu card keeps clear of its whole reach: turned at rest, and lifted and grown on hover', () => {
  const b = { x: 100, y: 200, w: 200, h: 300 };
  assert.deepEqual(menuCardBox(b, 0, 0), { x: 96, y: 173, w: 208, h: 327 }, 'hover: 16 up, 4% bigger about 85% down');
  const r = menuCardBox(b, 4.5, 6);
  // Turned 4.5 degrees clockwise about (200, 455) and 6 lower: the top right corner swings out to x 319.7 and the
  // bottom right corner down to y 513.7; the hover pose (6 - 16 px up, 4% bigger) reaches y 179.8 and x 96.
  assert.deepEqual(r, { x: 96, y: 179, w: 224, h: 335 });
});
