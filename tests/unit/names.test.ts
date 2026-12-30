import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanName, uniqueName } from '../../src/shared/names.ts';
import { newCode, isCode } from '../../src/server/codes.ts';

test('cleanName trims, strips control characters and cuts to 16', () => {
  assert.equal(cleanName('  Golu\u0007  Bhai  '), 'Golu Bhai');
  assert.equal(cleanName('   '), null);
  assert.equal(cleanName('​‎'), null);
  assert.equal([...cleanName('W'.repeat(40))!].length, 16);
  assert.equal(cleanName('Pinky\n\tRani'), 'Pinky Rani');
  assert.equal(cleanName('चिंटू'), 'चिंटू');
  assert.equal(cleanName('😀'.repeat(20))!.length, 32);
});

test('uniqueName numbers duplicates and stays within 16', () => {
  assert.equal(uniqueName('Golu', ['Golu']), 'Golu 2');
  assert.equal(uniqueName('golu', ['Golu', 'Golu 2']), 'golu 3');
  assert.equal(uniqueName('Pinky', ['Golu']), 'Pinky');
  const long = 'W'.repeat(16);
  const u = uniqueName(long, [long]);
  assert.equal([...u].length, 16);
  assert.ok(u.endsWith(' 2'));
});

test('codes avoid look-alike characters', () => {
  const taken = new Set<string>();
  for (let i = 0; i < 1000; i++) {
    const c = newCode(taken, Math.random);
    assert.match(c, /^[A-HJ-NP-Z2-9]{4}$/);
    assert.ok(!/[IO01]/.test(c));
    assert.ok(!taken.has(c));
    taken.add(c);
  }
  assert.equal(isCode('kx4d'), true);
  assert.equal(isCode('KX4'), false);
  assert.equal(isCode('KX0D'), false);
});
