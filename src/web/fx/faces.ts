// Avatar faces: what a seat's face does after a move, and for how long.
import type { GameEvent, Seat } from '../../game/types.ts';

export type Expression = 'calm' | 'grin' | 'shock' | 'smug' | 'sleepy' | 'sulk';

/** How long a face shows after the move that caused it. */
export const FACE_MS: Record<Expression, number> = { calm: 0, grin: 1500, shock: 2200, smug: 2200, sleepy: 0, sulk: 2200 };

const HIT = new Set(['penalty', 'stack']);

/** The face this event gives the seat, or null when it does not touch that seat. */
export function expressionFor(ev: GameEvent, seat: Seat): Expression | null {
  switch (ev.e) {
    case 'played': return ev.seat === seat ? 'grin' : null;
    case 'drew':
      if (ev.seat !== seat || ev.count < 4) return null;
      if (HIT.has(ev.reason)) return 'shock';
      return ev.reason === 'draw' ? 'sulk' : null;
    case 'caught': return ev.by === seat ? 'smug' : null;
    case 'away': return ev.seat === seat ? (ev.away ? 'sleepy' : 'calm') : null;
    default: return null;
  }
}

export type FaceMarks = Partial<Record<Seat, { face: Expression; until: number }>>;

/** The face to draw now: asleep while away, a recent move's face while it lasts, else smug on one card or calm. */
export function faceAt(seat: Seat, marks: FaceMarks, now: number, s: { away: boolean; count: number | null }): Expression {
  if (s.away) return 'sleepy';
  const m = marks[seat];
  if (m && now < m.until) return m.face;
  return s.count === 1 ? 'smug' : 'calm';
}

/** Adds the faces a batch of events causes (the last one for a seat wins). */
export function markFaces(marks: FaceMarks, events: GameEvent[], seats: number, now: number): FaceMarks {
  const next: FaceMarks = { ...marks };
  for (const ev of events) {
    for (let s = 0; s < seats; s++) {
      const f = expressionFor(ev, s);
      if (f && FACE_MS[f] > 0) next[s] = { face: f, until: now + FACE_MS[f] };
    }
  }
  return next;
}
