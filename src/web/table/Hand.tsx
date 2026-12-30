// Your hand: fanned along the bottom, playable cards lifted with the style's glow (Hints on).
// With Hints off nothing is lifted or marked; tapping a card you cannot play shakes it on your turn.
import { memo, useRef } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import type { Card, Side } from '../../game/types.ts';
import { Card as CardArt } from '../cards/Card.tsx';
import type { Faces, StyleId } from '../../shared/protocol.ts';
import type { Theme } from '../styles/tokens.ts';
import type { Layout, Mode } from './layout.ts';
import { DRAG_PLAY, dragProgress } from './drag.ts';
import { cardLabel } from './words.ts';
import { faceColour } from './sides.ts';
import { reducedMotion } from '../fx/Fx.tsx';

const LIFT: Record<Mode, number> = { desktop: 20, portrait: 14, landscape: 10 };
const ROT: Record<Mode, number> = { desktop: 3.2, portrait: 1.8, landscape: 2.2 };
const ARC: Record<Mode, number> = { desktop: 2.2, portrait: 1.1, landscape: 0.9 };
const COLOUR_ORDER = { red: 0, yellow: 1, green: 2, blue: 3 } as const;
const FACE_ORDER = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'skipAll', 'reverse', 'flip', 'draw1', 'draw2', 'draw5', 'wild', 'wild2', 'wild4', 'wildColour'];

/** Colour by colour (wilds last), then by face. */
export function sortHand(hand: Card[]): Card[] {
  const rank = (c: Card) => (c.colour ? COLOUR_ORDER[c.colour] : 4) * 100 + FACE_ORDER.indexOf(c.face);
  return [...hand].sort((a, b) => rank(a) - rank(b) || a.id - b.id);
}

interface Drag { id: number; el: HTMLDivElement; x0: number; y0: number; dx: number; dy: number; rot: number; moved: boolean; centre: { x: number; y: number } }

export const Hand = memo(function Hand({ cards, legal, layout, style, theme, faces, glow, hints, myTurn, onPlay, side = 'light' }: {
  cards: Card[]; legal: number[]; layout: Layout; style: StyleId; theme: Theme; faces: Faces; glow: string; hints: boolean; myTurn: boolean;
  /** Two Sides: the side up (D2). */
  side?: Side;
  /** from: where the card was let go, in stage points, when it was dragged. */
  onPlay(c: Card, from?: { x: number; y: number }): void;
}) {
  const { hand: h, mode, stage } = layout;
  const drag = useRef<Drag | null>(null);
  const noClick = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const pile = { x: layout.discard.x + layout.discard.w / 2, y: layout.discard.y + layout.discard.h / 2 };
  const rest = (rot: number) => `rotate(${rot}deg)`;

  function down(e: ReactPointerEvent<HTMLDivElement>, c: Card, i: number, rot: number, y: number) {
    if (e.button !== 0 || drag.current) return;
    const scrollX = box.current?.scrollLeft ?? 0;
    drag.current = { id: c.id, el: e.currentTarget, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, rot, moved: false,
      centre: { x: h.xs[i] - scrollX + cw / 2, y: top + y + ch / 2 } };
  }
  function move(e: ReactPointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    d.dx = (e.clientX - d.x0) / layout.scale;
    d.dy = (e.clientY - d.y0) / layout.scale;
    if (!d.moved && Math.hypot(d.dx, d.dy) < 8) return;
    if (!d.moved) { d.moved = true; try { d.el.setPointerCapture(e.pointerId); } catch { /* the pointer may already be gone */ } }
    d.el.style.zIndex = '5';
    d.el.style.transform = `translate(${d.dx}px, ${d.dy}px) rotate(${d.rot * 0.3}deg) scale(1.06)`;
  }
  function up(c: Card, cancelled: boolean) {
    const d = drag.current;
    drag.current = null;
    if (!d || !d.moved) return;
    noClick.current = true;
    window.setTimeout(() => { noClick.current = false; }, 0);
    const ok = legal.includes(c.id);
    if (!cancelled && ok && dragProgress(d.dx, d.dy, d.centre, pile) >= DRAG_PLAY) {
      onPlay(c, { x: d.centre.x + d.dx, y: d.centre.y + d.dy });
      // The card leaves the hand when the move lands; if it does not (a colour to pick, a slow line), it goes back.
      window.setTimeout(() => back(d, false), 1500);
      return;
    }
    back(d, !cancelled && !ok);
  }
  function back(d: Drag, shake: boolean) {
    if (!d.el.isConnected) return;
    const from = d.el.style.transform;
    d.el.style.transform = rest(d.rot);
    d.el.style.zIndex = '';
    d.el.animate([{ transform: from }, { transform: rest(d.rot) }], { duration: 160, easing: 'ease-out' });
    if (shake) wobble(d.el, d.rot, 160);
  }
  function wobble(el: HTMLElement, rot: number, delay = 0) {
    el.animate([0, -6, 6, -3, 0].map((x) => ({ transform: `translateX(${x}px) ${rest(rot)}` })), { duration: 160, delay });
  }

  const n = cards.length;
  const lift = LIFT[mode];
  const pad = lift + 14;
  const cw = h.cardW, ch = Math.round(cw * 1.5);
  const spread = n > 1 ? Math.min(1, 3.5 / ((n - 1) / 2)) : 1;
  const top = h.box.y - pad;
  return (
    <div ref={box} data-fx="hand" role="group" aria-label={`Your hand, ${n} card${n === 1 ? '' : 's'}`} className={h.scroll ? 'k-hand k-scroll' : 'k-hand'} style={{
      position: 'absolute', left: h.box.x, top, width: h.box.w, height: stage.h - top, overflowX: h.scroll ? 'auto' : 'visible', overflowY: h.scroll ? 'hidden' : 'visible',
    }}>
      <div style={{ position: 'relative', width: h.scroll ? h.contentW : h.box.w, height: '100%' }}>
        {cards.map((c, i) => {
          const k = (i - (n - 1) / 2) * spread;
          const ok = legal.includes(c.id);
          const shown = hints && ok;
          const y = pad + (h.scroll ? 0 : k * k * ARC[mode]) - (shown ? lift : 0);
          const rot = h.scroll ? 0 : Math.round(k * ROT[mode] * 10) / 10;
          return (
            <div key={c.id} onPointerDown={(e) => down(e, c, i, rot, y)} onPointerMove={move} onPointerUp={() => up(c, false)} onPointerCancel={() => up(c, true)}
              style={{ position: 'absolute', left: h.xs[i] - h.box.x, top: y, width: cw, height: ch, transform: rest(rot), transformOrigin: '50% 150%', touchAction: h.scroll ? 'pan-x' : 'none' }}>
              <button type="button" className="k-card" data-ok={shown ? '1' : '0'} aria-label={cardLabel(c, shown, side)} aria-disabled={hints && !ok ? true : undefined}
                onClick={(e) => {
                  if (noClick.current) return;
                  if (!ok) { if (myTurn && !reducedMotion()) wobble(e.currentTarget.parentElement as HTMLElement, rot); return; }
                  onPlay(c);
                }} style={{ width: cw, height: ch, borderRadius: Math.round(cw * 0.11), boxShadow: shown ? glow : 'none' }}>
                <CardArt style={style} theme={theme} faces={faces} colour={faceColour(c.colour, side)} face={c.face} width={cw} side={side} />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
});
