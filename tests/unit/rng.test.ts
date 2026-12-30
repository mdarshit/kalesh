import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeRng, seedFrom, shuffle } from '../../src/game/rng.ts';

test('same seed, same numbers', () => {
  const a = makeRng([1, 2, 3, 4]), b = makeRng([1, 2, 3, 4]);
  assert.deepEqual([a.next(), a.next(), a.int(10)], [b.next(), b.next(), b.int(10)]);
});

test('numbers stay in range', () => {
  const r = makeRng([11, 22, 33, 44]);
  for (let i = 0; i < 1000; i++) {
    const x = r.next(), k = r.int(7);
    assert.ok(x >= 0 && x < 1);
    assert.ok(Number.isInteger(k) && k >= 0 && k < 7);
  }
});

test('state round-trips', () => {
  const a = makeRng([9, 8, 7, 6]);
  a.next();
  const b = makeRng(a.state());
  assert.equal(a.next(), b.next());
});

test('shuffle keeps every item', () => {
  const out = shuffle(makeRng([5, 6, 7, 8]), [...Array(108).keys()]);
  assert.deepEqual([...out].sort((x, y) => x - y), [...Array(108).keys()]);
  assert.notDeepEqual(out, [...Array(108).keys()]);
});

test('seedFrom spreads small numbers into very different seeds', () => {
  const firsts = new Set<number>();
  for (let i = 0; i < 50; i++) firsts.add(makeRng(seedFrom(i)).int(5));
  assert.equal(firsts.size, 5);
  assert.deepEqual(seedFrom(3), seedFrom(3));
});
