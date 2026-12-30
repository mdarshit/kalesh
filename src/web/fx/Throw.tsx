// Something thrown across the table: it arcs from the thrower to the target, then lands (a chappal thwacks
// and slides off, a paper ball bounces, a flower bursts). Only transform and opacity animate.
import { useLayoutEffect, useRef } from 'react';
import { THROWABLES } from '../../shared/protocol.ts';

export type Throwable = (typeof THROWABLES)[number];
/** The whole flight and landing; the item reaches the target at LAND_AT of it. */
export const THROW_MS = 1900;
export const LAND_AT = 0.42;
const SPIN: Record<Throwable, number> = { chappal: 540, paper: 720, flower: 360 };

export function ThrowArt({ item, size }: { item: Throwable; size: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden="true" style={{ display: 'block', overflow: 'visible' }}>
      {item === 'chappal' && <>
        <path d="M20 2 C29 2 32 11 30 19 C29 24 26 26 27 31 C28 36 25 39 20 39 C15 39 12 36 13 31 C14 26 11 24 10 19 C8 11 11 2 20 2 Z" fill="#F2A541" stroke="#6B3E12" strokeWidth="1.5" />
        <path d="M11 20 Q20 9 29 20" fill="none" stroke="#D6336C" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="20" cy="11" r="1.9" fill="#D6336C" />
      </>}
      {item === 'paper' && <>
        <path d="M8 14 L14 6 L24 7 L33 12 L34 23 L29 33 L18 35 L8 29 L6 21 Z" fill="#F7F4EA" stroke="#8C877A" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M14 6 L18 18 L33 12 M18 18 L18 35 M18 18 L6 21 M18 18 L29 33" fill="none" stroke="#B9B3A3" strokeWidth="1" />
      </>}
      {item === 'flower' && <>
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return <circle key={`o${i}`} cx={20 + Math.cos(a) * 12} cy={20 + Math.sin(a) * 12} r="6" fill="#F59F00" stroke="#D9480F" strokeWidth="0.8" />;
        })}
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2 + 0.3;
          return <circle key={`i${i}`} cx={20 + Math.cos(a) * 6.5} cy={20 + Math.sin(a) * 6.5} r="4.6" fill="#FFB703" />;
        })}
        <circle cx="20" cy="20" r="5" fill="#D9480F" />
      </>}
    </svg>
  );
}

export function Throw({ from, to, item, size, reduced }: { from: { x: number; y: number }; to: { x: number; y: number }; item: Throwable; size: number; reduced: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const spin = SPIN[item];
    const at = (x: number, y: number, r: number, s: string | number) => `translate(${x}px, ${y}px) rotate(${r}deg) scale(${s})`;
    let frames: Keyframe[];
    if (reduced) {
      frames = [{ transform: at(0, 0, 0, 1), opacity: 0 }, { transform: at(0, 0, 0, 1), opacity: 1, offset: LAND_AT }, { transform: at(0, 0, 0, 1), opacity: 1, offset: 0.85 }, { transform: at(0, 0, 0, 1), opacity: 0 }];
    } else {
      const dx = from.x - to.x, dy = from.y - to.y;
      const lift = Math.min(260, 60 + Math.hypot(dx, dy) * 0.35);
      frames = [];
      for (let k = 0; k <= 10; k++) {
        const u = k / 10;
        frames.push({ transform: at(dx * (1 - u), dy * (1 - u) - 4 * lift * u * (1 - u), spin * u, 0.7 + 0.3 * u), opacity: 1, offset: LAND_AT * u });
      }
      if (item === 'chappal') {
        frames.push({ transform: at(0, 0, spin, '1.25, 0.8'), opacity: 1, offset: LAND_AT + 0.04 }, { transform: at(0, 0, spin + 12, 1), opacity: 1, offset: LAND_AT + 0.1 },
          { transform: at(0, 0, spin + 12, 1), opacity: 1, offset: 0.84 }, { transform: at(26, 46, spin + 50, 1), opacity: 0, offset: 1 });
      } else if (item === 'paper') {
        frames.push({ transform: at(0, 0, spin, '1.15, 0.85'), opacity: 1, offset: LAND_AT + 0.03 }, { transform: at(14, -34, spin + 60, 1), opacity: 1, offset: LAND_AT + 0.12 },
          { transform: at(24, 0, spin + 120, 1), opacity: 1, offset: LAND_AT + 0.22 }, { transform: at(24, 0, spin + 120, 1), opacity: 1, offset: 0.84 }, { transform: at(24, 0, spin + 120, 1), opacity: 0, offset: 1 });
      } else {
        frames.push({ transform: at(0, 0, spin, 1.6), opacity: 1, offset: LAND_AT + 0.06 }, { transform: at(0, 0, spin + 20, 1.35), opacity: 1, offset: 0.8 }, { transform: at(0, 0, spin + 30, 1.9), opacity: 0, offset: 1 });
      }
    }
    el.current?.animate(frames, { duration: THROW_MS, easing: 'linear', fill: 'both' });
  }, []);   // once, on arrival
  return (
    <div ref={el} data-throw={item} aria-hidden="true" style={{ position: 'absolute', left: to.x - size / 2, top: to.y - size / 2, width: size, height: size, zIndex: 18, pointerEvents: 'none', opacity: 0 }}>
      <ThrowArt item={item} size={size} />
    </div>
  );
}
