// Small tones made with Web Audio: no sound files. Audio can only start after a tap, so play() is silent until then.
export type SoundName = 'deal' | 'play' | 'draw' | 'hit' | 'catch' | 'throw' | 'win' | 'turn';
interface Note { f: number; to?: number; at: number; dur: number; wave: OscillatorType; vol: number }

export const TONES: Record<SoundName, Note[]> = {
  deal: [0, 0.06, 0.12].map((at) => ({ f: 900, to: 500, at, dur: 0.05, wave: 'triangle' as const, vol: 0.12 })),
  play: [{ f: 520, to: 260, at: 0, dur: 0.12, wave: 'triangle', vol: 0.22 }],
  draw: [{ f: 300, to: 620, at: 0, dur: 0.1, wave: 'triangle', vol: 0.14 }],
  hit: [{ f: 140, to: 60, at: 0, dur: 0.25, wave: 'sine', vol: 0.4 }, { f: 90, to: 50, at: 0.05, dur: 0.2, wave: 'square', vol: 0.06 }],
  catch: [{ f: 660, at: 0, dur: 0.12, wave: 'square', vol: 0.1 }, { f: 990, at: 0.12, dur: 0.18, wave: 'square', vol: 0.1 }],
  throw: [{ f: 900, to: 220, at: 0, dur: 0.35, wave: 'sawtooth', vol: 0.05 }],
  win: [523, 659, 784, 1047].map((f, i) => ({ f, at: i * 0.11, dur: i === 3 ? 0.4 : 0.14, wave: 'triangle' as const, vol: 0.2 })),
  turn: [{ f: 784, at: 0, dur: 0.12, wave: 'sine', vol: 0.18 }, { f: 1175, at: 0.1, dur: 0.2, wave: 'sine', vol: 0.15 }],
};

type Ctx = Pick<AudioContext, 'state' | 'currentTime' | 'destination' | 'resume' | 'createOscillator' | 'createGain'>;

export class Sound {
  /** Switched with the table's Sound button. */
  on = true;
  private ctx: Ctx | null = null;
  private readonly make: () => Ctx | null;

  constructor(make?: () => Ctx | null) {
    this.make = make ?? (() => {
      const A = typeof window === 'undefined' ? undefined : (window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext);
      return A ? new A() : null;
    });
  }

  get running(): boolean { return this.ctx?.state === 'running'; }

  /** Call from a tap: browsers only allow audio to start inside one. */
  unlock(): void {
    try {
      if (!this.ctx) this.ctx = this.make();
      if (this.ctx && this.ctx.state !== 'running') void this.ctx.resume();
    } catch { this.ctx = null; }
  }

  play(name: SoundName): void {
    const c = this.ctx;
    if (!this.on || !c || c.state !== 'running') return;
    const t0 = c.currentTime + 0.01;
    for (const n of TONES[name]) {
      try {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = n.wave;
        o.frequency.setValueAtTime(n.f, t0 + n.at);
        if (n.to) o.frequency.exponentialRampToValueAtTime(n.to, t0 + n.at + n.dur);
        g.gain.setValueAtTime(0.0001, t0 + n.at);
        g.gain.linearRampToValueAtTime(n.vol, t0 + n.at + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + n.at + n.dur);
        o.connect(g).connect(c.destination);
        o.start(t0 + n.at);
        o.stop(t0 + n.at + n.dur + 0.02);
      } catch { return; }
    }
  }
}

export const sound = new Sound();

const UNLOCK_EVENTS = ['pointerup', 'touchend', 'click', 'keydown'] as const;

/**
 * Tries to start audio on taps and keys until it runs. Phones only count the end of a touch as a real tap, and a
 * context made too early stays suspended, so keep listening until it is running.
 */
export function armUnlock(target: Pick<EventTarget, 'addEventListener' | 'removeEventListener'>, s: Sound): void {
  const tryNow = () => {
    s.unlock();
    if (s.running) for (const k of UNLOCK_EVENTS) target.removeEventListener(k, tryNow);
  };
  for (const k of UNLOCK_EVENTS) target.addEventListener(k, tryNow, { passive: true });
}

if (typeof window !== 'undefined') armUnlock(window, sound);
