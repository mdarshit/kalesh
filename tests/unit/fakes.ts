// A fake clock and a message recorder for room and server tests.
import type { ServerMsg } from '../../src/shared/protocol.ts';
import type { Conn, Scheduler } from '../../src/server/room.ts';

export class FakeClock implements Scheduler {
  now = 0;
  private timers: { when: number; fn: (now: number) => void; id: number }[] = [];
  private seq = 0;
  at(when: number, fn: (now: number) => void): () => void {
    const id = ++this.seq;
    this.timers.push({ when, fn, id });
    return () => { this.timers = this.timers.filter((t) => t.id !== id); };
  }
  /** Run every timer due within ms, in time order. */
  advance(ms: number): void {
    const end = this.now + ms;
    for (;;) {
      const due = this.timers.filter((t) => t.when <= end).sort((a, b) => a.when - b.when || a.id - b.id)[0];
      if (!due) break;
      this.timers = this.timers.filter((t) => t.id !== due.id);
      this.now = Math.max(this.now, due.when);
      due.fn(this.now);
    }
    this.now = end;
  }
  get pending(): number { return this.timers.length; }
}

export class Inbox {
  msgs = new Map<string, ServerMsg[]>();
  send = (to: Conn, msg: ServerMsg): void => {
    if (!this.msgs.has(to.id)) this.msgs.set(to.id, []);
    this.msgs.get(to.id)!.push(structuredClone(msg));
  };
  all(id: string): ServerMsg[] { return this.msgs.get(id) ?? []; }
  last<K extends ServerMsg['m']>(id: string, m: K): Extract<ServerMsg, { m: K }> | undefined {
    return this.all(id).filter((x) => x.m === m).at(-1) as Extract<ServerMsg, { m: K }> | undefined;
  }
  count(id: string, m: ServerMsg['m']): number { return this.all(id).filter((x) => x.m === m).length; }
}
