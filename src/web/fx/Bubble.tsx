// A speech bubble that bursts out of a seat ("Kalesh!"). x, y is the tip of its tail; side says where the bubble sits.
import { useLayoutEffect, useRef } from 'react';

export type BubbleSide = 'up' | 'left' | 'right';
const SHIFT: Record<BubbleSide, string> = { up: '-50%', left: '-100%', right: '0%' };
const ORIGIN: Record<BubbleSide, string> = { up: '50% 100%', left: '100% 100%', right: '0% 100%' };
const TAIL: Record<BubbleSide, string> = { up: 'M0 0 H20 L10 12 Z', left: 'M0 0 H20 L20 12 Z', right: 'M0 0 H20 L0 12 Z' };

export function Bubble({ x, y, text, bg, fg, size, reduced, side = 'up' }: { x: number; y: number; text: string; bg: string; fg: string; size: number; reduced: boolean; side?: BubbleSide }) {
  const el = useRef<HTMLDivElement>(null);
  const base = `translate(${SHIFT[side]}, -100%)`;
  useLayoutEffect(() => {
    el.current?.animate(reduced
      ? [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
      : [{ transform: `${base} scale(0.3)`, opacity: 0 }, { transform: `${base} scale(1.15)`, opacity: 1, offset: 0.16 }, { transform: `${base} scale(1)`, opacity: 1, offset: 0.26 },
        { transform: `${base} scale(1)`, opacity: 1, offset: 0.82 }, { transform: `${base} translateY(-12px)`, opacity: 0 }],
    { duration: 1300, easing: 'ease-out', fill: 'forwards' });
  }, [reduced, base]);
  const tailW = size, tailMargin = side === 'up' ? '-1px auto 0' : side === 'left' ? `-1px ${Math.round(size * 0.5)}px 0 auto` : `-1px 0 0 ${Math.round(size * 0.5)}px`;
  return (
    <div ref={el} aria-hidden="true" style={{
      position: 'absolute', left: x, top: y, transform: base, transformOrigin: ORIGIN[side], opacity: 0, zIndex: 17, pointerEvents: 'none',
    }}>
      <div style={{ padding: `${Math.round(size * 0.3)}px ${Math.round(size * 0.6)}px`, borderRadius: size, background: bg, color: fg, font: `900 ${size}px Inter, system-ui, sans-serif`, whiteSpace: 'nowrap', boxShadow: '0 8px 22px rgba(0,0,0,0.35)' }}>{text}</div>
      <svg width={tailW} height={size * 0.6} viewBox="0 0 20 12" style={{ display: 'block', margin: tailMargin }}><path d={TAIL[side]} fill={bg} /></svg>
    </div>
  );
}
