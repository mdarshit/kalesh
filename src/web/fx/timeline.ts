// Turns engine events into animation steps (design section 7). Pure: the director plays the steps.
import type { Card, Colour, GameEvent, Seat } from '../../game/types.ts';

export type StepKind = 'deal' | 'fly_to_pile' | 'fly_to_seat' | 'stamp' | 'spin_arrows' | 'shake' | 'ripple' | 'bubble' | 'spotlight' | 'confetti' | 'jump' | 'reveal';
export interface Step {
  kind: StepKind;
  seat?: Seat;
  card?: Card;
  text?: 'Skipped' | 'Caught!' | 'Kalesh!' | 'Out!' | 'Again!' | string;
  colour?: Colour;
  count?: number;
  /** How long until the next step starts. Effects may outlive their slot (confetti runs about 2 s). */
  ms: number;
}

const MS: Record<StepKind, number> = {
  deal: 700, fly_to_pile: 280, fly_to_seat: 140, stamp: 650, spin_arrows: 450, shake: 260, ripple: 200, bubble: 800, spotlight: 600, confetti: 400, jump: 500,
  reveal: 250,
};
/** B4: the first 8 roulette cards turn over one by one (2 s); the rest go at once. */
const REVEAL_ONE_BY_ONE = 8;
/** Draws that hit you: each card flies on its own. */
const HITS = new Set(['penalty', 'stack', 'caught', 'missed_call']);

/** backlog: steps or batches still waiting. Over 3 everything runs at 30%; over 8 only the final state is shown. */
export function planTimeline(events: GameEvent[], backlog: number, reduced: boolean): Step[] {
  if (backlog > 8) return [];
  const out: Step[] = [];
  const add = (s: Omit<Step, 'ms'> & { ms?: number }) => out.push({ ...s, ms: s.ms ?? MS[s.kind] });
  for (const e of events) {
    switch (e.e) {
      case 'dealt': add({ kind: 'deal', count: e.counts.reduce((a, b) => a + b, 0) }); break;
      case 'played':
        add({ kind: 'fly_to_pile', seat: e.seat, card: e.card });
        if (!e.card.colour) add({ kind: 'ripple', colour: e.colour });
        break;
      case 'drew':
        if (HITS.has(e.reason)) {
          for (let i = 0; i < e.count; i++) add({ kind: 'fly_to_seat', seat: e.seat, count: 1 });
          if (e.count >= 4 && !reduced) add({ kind: 'shake', seat: e.seat });
        } else {
          add({ kind: 'fly_to_seat', seat: e.seat, count: e.count, ms: MS.fly_to_seat + 60 * Math.min(6, e.count - 1) });
        }
        break;
      case 'skipped': add({ kind: 'stamp', seat: e.seat, text: 'Skipped' }); break;
      case 'skipped_all': add({ kind: 'stamp', seat: e.seat, text: 'Again!' }); break;
      case 'knocked_out': add({ kind: 'stamp', seat: e.seat, text: 'Out!' }); break;
      case 'discarded': for (const card of e.cards) add({ kind: 'fly_to_pile', seat: e.seat, card, ms: 120 }); break;
      case 'roulette': {
        for (const card of e.cards.slice(0, REVEAL_ONE_BY_ONE)) add({ kind: 'reveal', seat: e.seat, card });
        const rest = e.cards.length - REVEAL_ONE_BY_ONE;
        if (rest > 0) add({ kind: 'fly_to_seat', seat: e.seat, count: rest, ms: MS.fly_to_seat + 60 * Math.min(6, rest - 1) });
        add({ kind: 'ripple', colour: e.colour });
        break;
      }
      case 'reversed': add({ kind: 'spin_arrows' }); break;
      case 'kalesh': add({ kind: 'bubble', seat: e.seat, text: 'Kalesh!' }); break;
      case 'caught': add({ kind: 'stamp', seat: e.seat, text: 'Caught!' }); break;
      case 'round_over':
      case 'game_over':
        for (const w of e.winners) add({ kind: 'jump', seat: w });
        if (!reduced && e.e === 'round_over') add({ kind: 'confetti' });
        break;
      default: break;
    }
  }
  if (backlog > 3) for (const s of out) s.ms = Math.round(s.ms * 0.3);
  return out;
}

export function totalMs(steps: Step[]): number {
  return steps.reduce((a, s) => a + s.ms, 0);
}
