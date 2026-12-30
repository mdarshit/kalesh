// One burst of confetti in the four card colours: a fixed number of pieces for about 2 s, then removed.
import { useLayoutEffect, useMemo, useRef } from 'react';
import { CARD_COLOURS } from '../styles/tokens.ts';

const PIECES = 64;
const COLS = Object.values(CARD_COLOURS.solid);

export function Confetti({ w, h }: { w: number; h: number }) {
  const box = useRef<HTMLDivElement>(null);
  const pieces = useMemo(() => Array.from({ length: PIECES }, (_, i) => {
    const r = (k: number) => { const v = Math.sin((i + 1) * 9301 + k * 49297) * 233280; return v - Math.floor(v); };
    return { col: COLS[i % 4], x: w / 2 + (r(1) - 0.5) * 160, dx: (r(2) - 0.5) * w * 0.9, dy: h * (0.35 + r(3) * 0.55), rot: (r(4) - 0.5) * 1080, delay: r(5) * 180, dur: 1500 + r(6) * 600, sq: r(7) > 0.5 };
  }), [w, h]);
  useLayoutEffect(() => {
    const kids = box.current?.children;
    if (!kids) return;
    pieces.forEach((p, i) => {
      (kids[i] as HTMLElement).animate([
        { transform: 'translate(0px, 0px) rotate(0deg)', opacity: 1 },
        { transform: `translate(${p.dx * 0.6}px, ${-h * 0.18}px) rotate(${p.rot * 0.4}deg)`, opacity: 1, offset: 0.3 },
        { transform: `translate(${p.dx}px, ${p.dy}px) rotate(${p.rot}deg)`, opacity: 0 },
      ], { duration: p.dur, delay: p.delay, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'both' });
    });
  }, [pieces, h]);
  return (
    <div ref={box} aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 24, overflow: 'visible' }}>
      {pieces.map((p, i) => (
        <span key={i} style={{ position: 'absolute', left: p.x, top: h * 0.3, width: p.sq ? 10 : 7, height: p.sq ? 10 : 15, borderRadius: p.sq ? 2 : 1, background: p.col, opacity: 0 }} />
      ))}
    </div>
  );
}
