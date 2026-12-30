import assert from 'node:assert/strict';
import test from 'node:test';
import type { GameEvent } from '../../src/game/types.ts';
import { Director } from '../../src/web/fx/director.ts';
import type { Step } from '../../src/web/fx/timeline.ts';

function clock() {
  let now = 0;
  let list: { at: number; fn: () => void; id: number }[] = [];
  let seq = 0;
  return {
    set: (fn: () => void, ms: number) => { const id = ++seq; list.push({ at: now + ms, fn, id }); return id; },
    clear: (id: unknown) => { list = list.filter((t) => t.id !== id); },
    advance(ms: number) {
      const end = now + ms;
      for (;;) {
        const t = list.filter((x) => x.at <= end).sort((a, b) => a.at - b.at)[0];
        if (!t) break;
        list = list.filter((x) => x !== t);
        now = t.at;
        t.fn();
      }
      now = end;
    },
    get now() { return now; },
  };
}
const skip = (seat: number): GameEvent[] => [{ e: 'played', seat, card: { id: seat, colour: 'red', face: 'skip' }, colour: 'red', jumpIn: false }, { e: 'skipped', seat: seat + 1 }];

test('steps play in order, one after another, and the first plays at once', () => {
  const c = clock();
  const seen: string[] = [];
  const d = new Director((s: Step) => seen.push(`${s.kind}@${c.now}`), () => false, c);
  d.push(skip(0));
  assert.deepEqual(seen, ['fly_to_pile@0']);
  c.advance(5000);
  assert.deepEqual(seen, ['fly_to_pile@0', 'stamp@280']);
  d.stop();
});

test('a long backlog is dropped so the table catches up', () => {
  const c = clock();
  const seen: string[] = [];
  const d = new Director((s: Step) => seen.push(s.kind), () => false, c);
  for (let i = 0; i < 12; i++) d.push(skip(i));
  c.advance(10_000);
  assert.ok(seen.length < 24, `played ${seen.length} steps`);
  d.stop();
});
