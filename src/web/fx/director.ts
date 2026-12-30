// Plays animation steps one after another without ever holding up input: the table already shows the new state,
// the steps only decorate it. A backlog speeds the queue up (timeline.ts); a long one is dropped.
import type { GameEvent } from '../../game/types.ts';
import { planTimeline } from './timeline.ts';
import type { Step } from './timeline.ts';

export interface Clock { set(fn: () => void, ms: number): unknown; clear(id: unknown): void }
const browserClock: Clock = { set: (fn, ms) => window.setTimeout(fn, ms), clear: (id) => window.clearTimeout(id as number) };

export class Director {
  private queue: Step[] = [];
  private timer: unknown = null;
  private stopped = false;
  private readonly play: (s: Step) => void;
  private readonly reduced: () => boolean;
  private readonly clock: Clock;

  constructor(play: (s: Step) => void, reduced: () => boolean, clock: Clock = browserClock) {
    this.play = play;
    this.reduced = reduced;
    this.clock = clock;
  }

  /** Steps still waiting to play. */
  get backlog(): number { return this.queue.length; }

  push(events: GameEvent[]): void {
    if (this.stopped || !events.length) return;
    const backlog = this.queue.length;
    const steps = planTimeline(events, backlog, this.reduced());
    if (backlog > 8) { this.queue = []; return; }
    if (backlog > 3) for (const s of this.queue) s.ms = Math.min(s.ms, Math.round(s.ms * 0.3));
    this.queue.push(...steps);
    if (this.timer === null) this.next();
  }

  private next(): void {
    this.timer = null;
    const s = this.queue.shift();
    if (!s || this.stopped) return;
    try { this.play(s); } catch { /* an effect that fails must not stop the queue */ }
    this.timer = this.clock.set(() => this.next(), s.ms);
  }

  stop(): void {
    this.stopped = true;
    this.queue = [];
    if (this.timer !== null) this.clock.clear(this.timer);
    this.timer = null;
  }
}
