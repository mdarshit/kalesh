// The cards lying around the home page: dealt out from the fan when the page opens, a tapped card
// hops and spins, and on a laptop they drift a little with the mouse. One-shot animations only.
import { memo, useEffect, useLayoutEffect, useRef } from 'react';
import { Card as CardArt } from '../cards/Card.tsx';
import { reducedMotion } from '../fx/Fx.tsx';
import { sound } from '../fx/sound.ts';
import type { Theme } from '../styles/tokens.ts';
import type { StyleId } from '../../shared/protocol.ts';
import type { Placed } from './scatter.ts';

export const DEAL_START_MS = 380;
const DEAL_MS = 620;
const DEAL_GAP_MS = 80;

export const Scatter = memo(function Scatter({ cards, from, theme, style }: { cards: Placed[]; from: { x: number; y: number } | null; theme: Theme; style: StyleId }) {
  const layer = useRef<HTMLDivElement>(null);
  const dealt = useRef(false);

  // Deal once, the first time there are cards to place.
  useLayoutEffect(() => {
    const el = layer.current;
    if (dealt.current || !el || !cards.length || !from) return;
    dealt.current = true;
    const reduced = reducedMotion();
    el.querySelectorAll<HTMLElement>('[data-scatter]').forEach((c, i) => {
      const p = cards[i];
      if (!p || typeof c.animate !== 'function') return;
      const delay = DEAL_START_MS + i * DEAL_GAP_MS;
      if (reduced) {
        c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay: DEAL_START_MS, fill: 'backwards' });
        return;
      }
      const dx = from.x - (p.x + p.w / 2), dy = from.y - (p.y + p.h / 2);
      c.animate([
        { transform: `translate(${dx}px, ${dy}px) rotate(${p.rot - 160}deg) scale(0.5)`, opacity: 0 },
        { transform: `translate(${dx * 0.85}px, ${dy * 0.85}px) rotate(${p.rot - 130}deg) scale(0.6)`, opacity: 1, offset: 0.12 },
        { transform: `translate(${-dx * 0.03}px, ${-dy * 0.03}px) rotate(${p.rot + 5}deg) scale(1.05)`, opacity: 1, offset: 0.78 },
        { transform: `rotate(${p.rot}deg)`, opacity: 1 },
      ], { duration: DEAL_MS, delay, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' });
    });
  }, [cards, from]);

  // A laptop mouse moves the cards a few pixels, nearer ones more; nothing runs while it is still.
  useEffect(() => {
    if (typeof matchMedia === 'undefined' || !matchMedia('(hover: hover) and (pointer: fine)').matches || reducedMotion()) return;
    let frame = 0, mx = 0, my = 0;
    const apply = () => {
      frame = 0;
      layer.current?.querySelectorAll<HTMLElement>('[data-depth]').forEach((el) => {
        const d = Number(el.dataset.depth);
        el.style.transform = `translate(${(mx * d).toFixed(1)}px, ${(my * d).toFixed(1)}px)`;
      });
    };
    const move = (e: PointerEvent) => {
      mx = e.clientX / window.innerWidth - 0.5;
      my = e.clientY / window.innerHeight - 0.5;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => { window.removeEventListener('pointermove', move); if (frame) cancelAnimationFrame(frame); };
  }, []);

  const hop = (el: HTMLElement, rot: number) => {
    if (reducedMotion() || typeof el.animate !== 'function' || el.getAnimations().length) return;
    sound.play('draw');
    el.animate([
      { transform: `rotate(${rot}deg)` },
      { transform: `translateY(-30px) rotate(${rot + 180}deg) scale(1.15)`, offset: 0.45 },
      { transform: `translateY(4px) rotate(${rot + 350}deg) scale(0.98)`, offset: 0.85 },
      { transform: `rotate(${rot + 360}deg)` },
    ], { duration: 560, easing: 'cubic-bezier(.3,.6,.3,1)' });
  };

  return (
    <div ref={layer} aria-hidden="true" style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
      {cards.map((p) => (
        <div key={`${p.colour}-${p.face}`} data-depth={p.depth} style={{ position: 'absolute', left: p.x, top: p.y, transition: 'transform 0.5s cubic-bezier(.2,.7,.3,1)' }}>
          <div data-scatter="" onClick={(e) => hop(e.currentTarget, p.rot)} style={{ transform: `rotate(${p.rot}deg)`, pointerEvents: 'auto', cursor: 'pointer' }}>
            <CardArt style={style} theme={theme} faces="colour" colour={p.colour} face={p.face} width={p.w} />
          </div>
        </div>
      ))}
    </div>
  );
});
