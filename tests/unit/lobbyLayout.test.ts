import assert from 'node:assert/strict';
import test from 'node:test';
import { lobbyLayout, nameBox, positionOf, seatsShown } from '../../src/web/lobby/lobbyLayout.ts';
import type { Box } from '../../src/web/table/layout.ts';

const overlap = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (a: Box, o: Box) => a.x >= o.x - 0.5 && a.y >= o.y - 0.5 && a.x + a.w <= o.x + o.w + 0.5 && a.y + a.h <= o.y + o.h + 0.5;

test('the table shows the players plus one empty seat, at least four, at most ten', () => {
  assert.equal(seatsShown(1, 10), 4);
  assert.equal(seatsShown(3, 10), 4);
  assert.equal(seatsShown(4, 10), 5);
  assert.equal(seatsShown(9, 10), 10);
  assert.equal(seatsShown(10, 10), 10);
});

test('you sit at the bottom; the next seat is on your left', () => {
  assert.equal(positionOf(2, 2, 5), 0);
  assert.equal(positionOf(3, 2, 5), 1);
  assert.equal(positionOf(1, 2, 5), 4);
  assert.equal(positionOf(3, null, 5), 3);
});

for (const [w, h, side] of [[390, 844, false], [360, 640, false], [1440, 900, true], [1270, 670, true], [1920, 1080, true], [844, 390, true], [750, 340, true]] as const) {
  for (const n of [4, 7, 10]) {
    test(`${w}x${h}, ${n} seats: seats around the table, none overlapping, all on screen`, () => {
      const L = lobbyLayout(w, h, n);
      assert.equal(L.side, side);
      assert.equal(L.seats.length, n);
      const stageBox = { x: 0, y: 0, w: L.stage.w, h: L.stage.h };
      assert.ok(inside(L.table, stageBox), 'table inside the room');
      assert.ok(L.table.y >= L.top, 'table below the top bar');
      const boxes = L.seats.map((s) => ({ x: s.cx - L.avatar / 2, y: s.cy - L.avatar / 2, w: L.avatar, h: L.avatar }));
      const names = L.seats.map((s) => nameBox(L, s));
      boxes.forEach((b, i) => {
        assert.ok(inside(b, stageBox), `seat ${i} on screen ${JSON.stringify(b)}`);
        assert.ok(inside(names[i], stageBox), `name ${i} on screen ${JSON.stringify(names[i])}`);
        for (let j = i + 1; j < n; j++) {
          assert.ok(!overlap(b, boxes[j]), `seats ${i} and ${j} overlap`);
          assert.ok(!overlap(names[i], names[j]), `names ${i} and ${j} overlap`);
          assert.ok(!overlap(names[i], boxes[j]) && !overlap(names[j], boxes[i]), `a name covers a seat (${i}, ${j})`);
        }
      });
      // You: bottom centre of the table.
      assert.ok(Math.abs(L.seats[0].cx - (L.table.x + L.table.w / 2)) < 1);
      assert.ok(Math.abs(L.seats[0].cy - (L.table.y + L.table.h)) < 1);
      if (side) {
        assert.equal(L.panel.x, L.stage.w);
        assert.ok(L.panel.w >= 300 && L.panel.w <= 440, `panel ${L.panel.w}`);
      } else {
        assert.equal(L.panel.y, L.stage.h);
        assert.equal(L.panel.w, w);
      }
    });
  }
}

test('four seats on a laptop: bottom, left, top, right', () => {
  const L = lobbyLayout(1440, 900, 4);
  const cx = L.table.x + L.table.w / 2, cy = L.table.y + L.table.h / 2;
  assert.ok(L.seats[1].cx < L.table.x + 1 && Math.abs(L.seats[1].cy - cy) < 1);
  assert.ok(Math.abs(L.seats[2].cx - cx) < 1 && Math.abs(L.seats[2].cy - L.table.y) < 1);
  assert.ok(L.seats[3].cx > L.table.x + L.table.w - 1 && Math.abs(L.seats[3].cy - cy) < 1);
});
