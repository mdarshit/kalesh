import assert from 'node:assert/strict';
import test from 'node:test';
import { CLASSIC_FANS, FANS, fanBox } from '../../src/web/cards/fans.ts';
import { FAN_BOXES } from '../../src/web/cards/metrics.ts';

// The measured boxes are pixel boxes with anti-aliased edges (up to about 1.5 units at the size they were measured);
// fan2 was measured by what shows, fan4 with its black outlines counted. A wrong turn, pivot or rounding is off by 5 to 20.
test('the worked-out box of the Classic fans matches the measured one', () => {
  for (const [k, rule] of [['fan2', 'seen'], ['fan4', 'painted']] as const) {
    const got = fanBox(CLASSIC_FANS[k], rule);
    got.forEach((v, i) => assert.ok(Math.abs(v - FAN_BOXES[k][i]) <= 1.5, `${k}[${i}]: ${v.toFixed(2)} vs ${FAN_BOXES[k][i]}`));
  }
});

test('every new fan stays inside its 100 x 80 drawing, centred-ish and wide enough to read', () => {
  for (const [k, spec] of Object.entries(FANS)) {
    const [x0, y0, x1, y1] = fanBox(spec, 'painted');
    assert.ok(x0 >= 1 && y0 >= 1 && x1 <= 99 && y1 <= 79, `${k}: ${[x0, y0, x1, y1].map((v) => v.toFixed(1))}`);
    assert.ok(x1 - x0 >= 30, `${k} too narrow`);
  }
});

test('the fans show how many cards they stand for', () => {
  const n = (k: keyof typeof FANS) => FANS[k].cards.length;
  assert.deepEqual([n('fan1'), n('fan4c'), n('fan5'), n('fan2w'), n('fan5w'), n('fan6'), n('fan10')], [1, 4, 5, 2, 5, 6, 10]);
});

test('a fan turned the wrong way is caught', () => {
  const wrong = { cards: CLASSIC_FANS.fan2.cards.map((c) => ({ ...c, rot: -c.rot })) };
  assert.ok(Math.abs(fanBox(wrong)[0] - FAN_BOXES.fan2[0]) > 5);
});

test('every card font has the new labels measured', async () => {
  const { FONT_METRICS } = await import('../../src/web/cards/metrics.ts');
  for (const [k, m] of Object.entries(FONT_METRICS)) for (const s of ['+1', '+5', '+6', '+10', '+?']) {
    assert.equal(m.s[s]?.length, 4, `${k} ${s}`);
    assert.ok(m.s[s][2] > m.s['+2'][2] * 0.7 && m.s[s][3] > 0.5, `${k} ${s} looks wrong`);
  }
});

test('the Discard All hand sits over the arrow, centred left to right, with its top where the drawing says', async () => {
  const { DISCARD_HAND } = await import('../../src/web/cards/fans.ts');
  const [x0, y0, x1, y1] = fanBox(DISCARD_HAND);
  assert.ok(Math.abs((x0 + x1) / 2 - 50) < 0.01);
  assert.ok(Math.abs(y0 - 11.5) < 0.05, `top ${y0}`);   // arrow tip ink ends at 100 - 11.5 = 88.5
  assert.ok(y1 < 57 - 4.5 - 3, 'a clear gap above the arrow');
});
