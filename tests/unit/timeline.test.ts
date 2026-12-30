import assert from 'node:assert/strict';
import test from 'node:test';
import type { GameEvent } from '../../src/game/types.ts';
import { planTimeline, totalMs } from '../../src/web/fx/timeline.ts';

const played = (seat: number, face: '5' | 'wild4' | 'skip' | 'wild' = '5', colour: 'red' | 'blue' = 'red'): GameEvent =>
  ({ e: 'played', seat, card: { id: seat * 10 + 1, colour: face === 'wild4' || face === 'wild' ? null : colour, face }, colour, jumpIn: false });

test('skip makes a Skipped stamp on the skipped seat', () => {
  const steps = planTimeline([played(0, 'skip'), { e: 'skipped', seat: 1 }], 0, false);
  assert.deepEqual(steps.map((s) => s.kind), ['fly_to_pile', 'stamp']);
  assert.equal(steps[1].seat, 1);
  assert.equal(steps[1].text, 'Skipped');
});

test('+4 flies four cards then shakes', () => {
  const steps = planTimeline([played(0, 'wild4', 'blue'), { e: 'drew', seat: 1, count: 4, reason: 'penalty' }], 0, false);
  assert.deepEqual(steps.map((s) => s.kind), ['fly_to_pile', 'ripple', 'fly_to_seat', 'fly_to_seat', 'fly_to_seat', 'fly_to_seat', 'shake']);
  assert.equal(steps[1].colour, 'blue');
  assert.ok(steps.slice(2, 6).every((s) => s.seat === 1 && s.count === 1));
  assert.equal(steps[6].seat, 1);
});

test('other moves map as in the design', () => {
  const kinds = (evs: GameEvent[]) => planTimeline(evs, 0, false).map((s) => s.kind + (s.text ? `:${s.text}` : ''));
  assert.deepEqual(kinds([{ e: 'reversed', direction: -1 }]), ['spin_arrows']);
  assert.deepEqual(kinds([{ e: 'kalesh', seat: 2 }]), ['bubble:Kalesh!']);
  assert.deepEqual(kinds([{ e: 'caught', seat: 2, by: 0 }, { e: 'drew', seat: 2, count: 2, reason: 'caught' }]), ['stamp:Caught!', 'fly_to_seat', 'fly_to_seat']);
  assert.deepEqual(kinds([{ e: 'drew', seat: 1, count: 1, reason: 'draw' }]), ['fly_to_seat']);
  assert.deepEqual(kinds([{ e: 'dealt', dealer: 0, counts: [7, 7] }]), ['deal']);
  assert.deepEqual(kinds([{ e: 'round_over', winners: [1], points: [20, 0], scores: [20, 0] }]), ['jump', 'confetti']);
});

test('a backlog speeds up: ten queued events finish within 1500 ms', () => {
  const ten: GameEvent[] = [];
  for (let i = 0; i < 5; i++) ten.push(played(i % 3, 'skip'), { e: 'skipped', seat: (i + 1) % 3 });
  assert.ok(totalMs(planTimeline(ten, 0, false)) > 1500);
  assert.ok(totalMs(planTimeline(ten, 4, false)) <= 1500);
  assert.deepEqual(planTimeline(ten, 9, false), []);
});

test('reduced motion: no shake, no confetti', () => {
  const steps = planTimeline([played(0, 'wild4'), { e: 'drew', seat: 1, count: 4, reason: 'penalty' }, { e: 'round_over', winners: [0], points: [9, 0], scores: [9, 0] }], 0, true);
  assert.ok(!steps.some((s) => s.kind === 'shake' || s.kind === 'confetti'));
  assert.ok(steps.some((s) => s.kind === 'jump'));
});

test('Brutal: roulette cards turn over one by one, the rest at once after 2 s; knock-outs, Skip Everyone and Discard All', () => {
  const card = (id: number, colour: 'red' | 'blue') => ({ id, colour, face: '5' as const });
  const cards = [...Array.from({ length: 11 }, (_, i) => card(i, 'red')), card(20, 'blue')];
  const steps = planTimeline([{ e: 'roulette', seat: 2, colour: 'blue', cards }], 0, false);
  const reveal = steps.filter((s) => s.kind === 'reveal');
  assert.equal(reveal.length, 8);
  assert.ok(reveal.every((s, i) => s.seat === 2 && s.card?.id === cards[i].id && s.ms === 250));
  assert.deepEqual(steps.slice(8).map((s) => [s.kind, s.count ?? s.colour]), [['fly_to_seat', 4], ['ripple', 'blue']]);
  const kinds = (evs: GameEvent[]) => planTimeline(evs, 0, false).map((s) => s.kind + (s.text ? `:${s.text}` : ''));
  assert.deepEqual(kinds([{ e: 'knocked_out', seat: 1 }]), ['stamp:Out!']);
  assert.deepEqual(kinds([{ e: 'skipped_all', seat: 0 }]), ['stamp:Again!']);
  assert.deepEqual(kinds([{ e: 'discarded', seat: 0, cards: [card(1, 'red'), card(2, 'red')] }]), ['fly_to_pile', 'fly_to_pile']);
});
