// Seeded random numbers (sfc32). All game randomness goes through here (F1).
import type { RngState } from './types.ts';

export interface Rng {
  /** A number in [0, 1). */
  next(): number;
  /** An integer in [0, n). */
  int(n: number): number;
  state(): RngState;
}

/** A fresh, unpredictable seed. The only place global crypto is used. */
export function seedRng(): RngState {
  const a = new Uint32Array(4);
  globalThis.crypto.getRandomValues(a);
  return [a[0], a[1], a[2], a[3] | 1];
}

export function makeRng(s: RngState): Rng {
  let [a, b, c, d] = s.map((x) => x >>> 0);
  const step = (): number => {
    const t = (((a + b) >>> 0) + d) >>> 0;
    d = (d + 1) >>> 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) >>> 0;
    c = ((c << 21) | (c >>> 11)) >>> 0;
    c = (c + t) >>> 0;
    return t;
  };
  return {
    next: () => step() / 4294967296,
    int: (n: number) => Math.floor((step() / 4294967296) * n),
    state: () => [a, b, c, d],
  };
}

/** Fisher-Yates into a new array. */
export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = rng.int(i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** A well-mixed seed from a small number (tests, simulations). splitmix32, then 12 warm-up steps. */
export function seedFrom(n: number): RngState {
  let x = n >>> 0;
  const mix = (): number => {
    x = (x + 0x9e3779b9) >>> 0;
    let z = x;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
    return (z ^ (z >>> 16)) >>> 0;
  };
  const r = makeRng([mix(), mix(), mix(), mix()]);
  for (let i = 0; i < 12; i++) r.next();
  return r.state();
}
