// A rubber-stamp word ("Skipped", "Caught!", "Kalesh!") that thumps down on a seat.
import { useLayoutEffect, useRef } from 'react';

export function Stamp({ x, y, text, colour, size, reduced }: { x: number; y: number; text: string; colour: string; size: number; reduced: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const base = 'translate(-50%, -50%) rotate(-12deg)';
    el.current?.animate(reduced
      ? [{ opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }]
      : [{ transform: `${base} scale(2.4)`, opacity: 0 }, { transform: `${base} scale(0.92)`, opacity: 1, offset: 0.18 }, { transform: `${base} scale(1)`, opacity: 1, offset: 0.26 },
        { transform: `${base} scale(1)`, opacity: 1, offset: 0.82 }, { transform: `${base} scale(1.06)`, opacity: 0 }],
    { duration: 1100, easing: 'ease-out', fill: 'forwards' });
  }, [reduced]);
  return (
    <div ref={el} aria-hidden="true" style={{
      position: 'absolute', left: x, top: y, transform: 'translate(-50%, -50%) rotate(-12deg)', opacity: 0, zIndex: 16, pointerEvents: 'none', whiteSpace: 'nowrap',
      padding: `${Math.round(size * 0.12)}px ${Math.round(size * 0.45)}px`, border: `${Math.max(3, Math.round(size * 0.13))}px solid ${colour}`, borderRadius: Math.round(size * 0.3),
      color: colour, background: 'rgba(255,255,255,0.88)', font: `900 ${size}px Inter, system-ui, sans-serif`, letterSpacing: 1, boxShadow: '0 4px 14px rgba(0,0,0,0.25)',
    }}>{text}</div>
  );
}
