import assert from 'node:assert/strict';
import test from 'node:test';
import { BUZZ, buzz, haptics } from '../../src/web/fx/haptics.ts';
import { Sound, TONES } from '../../src/web/fx/sound.ts';

test('sound stays silent until the first tap opens audio, and when switched off', () => {
  const made: string[] = [];
  const fake = () => ({
    state: 'running', currentTime: 0, destination: {},
    resume: async () => {},
    createOscillator: () => { made.push('osc'); return { type: '', frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (n: unknown) => n, start() {}, stop() {} }; },
    createGain: () => ({ gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect: (n: unknown) => n }),
  });
  const s = new Sound(fake as never);
  s.play('play');
  assert.equal(made.length, 0, 'no audio before a tap');
  s.unlock();
  s.play('win');
  assert.equal(made.length, TONES.win.length);
  s.on = false;
  s.play('win');
  assert.equal(made.length, TONES.win.length);
});

test('every sound has notes', () => {
  for (const name of ['deal', 'play', 'draw', 'hit', 'catch', 'throw', 'win', 'turn'] as const) assert.ok(TONES[name].length > 0, name);
});

test('buzz vibrates with the pattern when the phone can, and does nothing otherwise', () => {
  const calls: unknown[] = [];
  assert.equal(buzz('hit', { vibrate: (p: number[]) => { calls.push(p); return true; } }), true);
  assert.deepEqual(calls, [BUZZ.hit]);
  assert.equal(buzz('turn', {}), false);
  haptics.on = false;
  assert.equal(buzz('hit', { vibrate: () => true }), false);
  haptics.on = true;
});

test('audio unlock keeps listening for taps until the audio is really running', async () => {
  const { armUnlock } = await import('../../src/web/fx/sound.ts');
  let state = 'suspended';
  const ctx = { get state() { return state; }, currentTime: 0, destination: {}, resume: async () => {}, createOscillator: () => { throw new Error('x'); }, createGain: () => { throw new Error('x'); } };
  const s = new Sound(() => ctx as never);
  const listeners = new Map<string, () => void>();
  const target = { addEventListener: (k: string, f: () => void) => { listeners.set(k, f); }, removeEventListener: (k: string) => { listeners.delete(k); } };
  armUnlock(target, s);
  for (const k of ['pointerup', 'touchend', 'click', 'keydown']) assert.ok(listeners.has(k), k);
  listeners.get('pointerup')!();          // a touch that the browser did not count: still suspended
  assert.ok(listeners.size > 0, 'still listening while suspended');
  state = 'running';
  listeners.get('click')!();
  assert.equal(listeners.size, 0, 'stops listening once audio runs');
});
