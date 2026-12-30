import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arcPoints, solidColour } from '../../src/web/table/arrows.ts';

const A = { cx: 720, half: 260, rx: 300, ry: 150 };
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

test('the top arrow runs left to right over the top, tail first', () => {
  const p = arcPoints({ ...A, y: 323, top: true }, 25);
  assert.equal(p.length, 25);
  assert.ok(dist(p[0], { x: 460, y: 323 }) < 0.5, `tail ${JSON.stringify(p[0])}`);
  assert.ok(dist(p[24], { x: 980, y: 323 }) < 0.5, `head ${JSON.stringify(p[24])}`);
  assert.ok(p[12].y < 323 - 40, 'bulges upwards');
  assert.ok(Math.abs(p[12].x - 720) < 1);
});

test('the bottom arrow runs right to left under the bottom, tail first', () => {
  const p = arcPoints({ ...A, y: 489, top: false }, 25);
  assert.ok(dist(p[0], { x: 980, y: 489 }) < 0.5);
  assert.ok(dist(p[24], { x: 460, y: 489 }) < 0.5);
  assert.ok(p[12].y > 489 + 40, 'bulges downwards');
});

test('points are evenly spaced along the arc', () => {
  const p = arcPoints({ ...A, y: 323, top: true }, 30);
  const steps = p.slice(1).map((q, i) => dist(q, p[i]));
  const mean = steps.reduce((a, b) => a + b, 0) / steps.length;
  for (const s of steps) assert.ok(Math.abs(s - mean) / mean < 0.05, `step ${s} vs ${mean}`);
});

test('a ring colour loses its transparency for the pulse', () => {
  assert.equal(solidColour('rgba(255,255,255,0.6)'), 'rgb(255,255,255)');
  assert.equal(solidColour('rgba(31, 52, 110, 0.45)'), 'rgb(31, 52, 110)');
  assert.equal(solidColour('#FFC21A'), '#FFC21A');
});
