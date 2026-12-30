import assert from 'node:assert/strict';
import test from 'node:test';
import { DRAG_PLAY, dragProgress } from '../../src/web/table/drag.ts';

test('a drag plays once it is 40% of the way to the pile', () => {
  const card = { x: 100, y: 500 }, pile = { x: 100, y: 100 };
  assert.equal(DRAG_PLAY, 0.4);
  assert.equal(dragProgress(0, -200, card, pile), 0.5);
  assert.ok(dragProgress(0, -150, card, pile) < DRAG_PLAY);
  assert.ok(dragProgress(0, -170, card, pile) >= DRAG_PLAY);
  // Sideways or away from the pile does not count.
  assert.equal(dragProgress(300, 0, card, pile), 0);
  assert.ok(dragProgress(0, 100, card, pile) < 0);
});
