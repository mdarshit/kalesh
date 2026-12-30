import assert from 'node:assert/strict';
import test from 'node:test';
import { savedStyle, saveStyle, STYLE_KEY, wordmarkText } from '../../src/web/styles/lastStyle.ts';

function memory(init: Record<string, string> = {}) {
  const m = new Map(Object.entries(init));
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
}

test('the home starts in Truck Art until a room has been seen', () => {
  assert.equal(savedStyle(null), 'truck');
  assert.equal(savedStyle(memory()), 'truck');
});

test('the last room style is read back; junk or a blocked storage means Truck Art', () => {
  assert.equal(savedStyle(memory({ [STYLE_KEY]: '"kolam"' })), 'kolam');
  for (const junk of ['"nope"', '{', '42', 'null', '"__proto__"']) assert.equal(savedStyle(memory({ [STYLE_KEY]: junk })), 'truck', junk);
  assert.equal(savedStyle({ getItem: () => { throw new Error('blocked'); } }), 'truck');
});

test('a saved style survives to the next visit', () => {
  const s = memory();
  saveStyle('warli', s);
  assert.equal(STYLE_KEY, 'kalesh.style');
  assert.equal(savedStyle(s), 'warli');
  assert.doesNotThrow(() => saveStyle('neon', { setItem: () => { throw new Error('full'); } }));
  assert.doesNotThrow(() => saveStyle('neon', null));
});

test('Truck Art writes the title in Devanagari only; every other style in English', () => {
  assert.deepEqual(wordmarkText('truck'), { text: 'कलेश', lang: 'hi', scale: 1.1 });
  for (const s of ['neon', 'kolam', 'block', 'jaali', 'warli', 'comic'] as const) assert.deepEqual(wordmarkText(s), { text: 'Kalesh', scale: 1 }, s);
});
