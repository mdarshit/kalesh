// Turns director steps into effects on the table: flying cards, stamps, bubbles, ripples, confetti, and
// shakes, spins and jumps on elements already there. Only transform and opacity animate.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import type { Card, GameEvent, Seat, Side } from '../../game/types.ts';
import type { Faces, StyleId } from '../../shared/protocol.ts';
import { Card as CardArt } from '../cards/Card.tsx';
import { CARD_COLOURS } from '../styles/tokens.ts';
import type { StyleTokens, Theme } from '../styles/tokens.ts';
import type { Layout } from '../table/layout.ts';
import { solidOf } from '../table/sides.ts';
import { Bubble } from './Bubble.tsx';
import { buzz } from './haptics.ts';
import { sound } from './sound.ts';
import type { BubbleSide } from './Bubble.tsx';
import { Confetti } from './Confetti.tsx';
import { Director } from './director.ts';
import type { Step } from './timeline.ts';
import { Stamp } from './Stamp.tsx';

interface Pt { x: number; y: number }
type NoId<T> = T extends unknown ? Omit<T, 'id'> : never;
type Fx =
  | { id: number; kind: 'stamp'; at: Pt; text: string; colour: string }
  | { id: number; kind: 'bubble'; at: Pt; text: string; side: BubbleSide }
  | { id: number; kind: 'fly'; from: Pt; to: Pt; w: number; scale: number; delay: number; card: Card | null }
  | { id: number; kind: 'ripple'; at: Pt; colour: string; size: number }
  | { id: number; kind: 'confetti' };

export const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

function Fly({ fx, style, theme, faces }: { fx: Extract<Fx, { kind: 'fly' }>; style: StyleId; theme: Theme; faces: Faces }) {
  const el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const dx = fx.from.x - fx.to.x, dy = fx.from.y - fx.to.y;
    el.current?.animate([
      { transform: `translate(${dx}px, ${dy}px) rotate(-8deg) scale(1)`, opacity: 1 },
      { transform: `translate(0px, 0px) rotate(0deg) scale(${fx.scale})`, opacity: 1, offset: 0.85 },
      { transform: `translate(0px, 0px) rotate(0deg) scale(${fx.scale})`, opacity: 0 },
    ], { duration: 420, delay: fx.delay, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'both' });
  }, [fx]);
  const h = fx.w * 1.5;
  return (
    <div ref={el} aria-hidden="true" style={{ position: 'absolute', left: fx.to.x - fx.w / 2, top: fx.to.y - h / 2, width: fx.w, height: h, opacity: 0, zIndex: 14, pointerEvents: 'none' }}>
      <CardArt style={style} theme={theme} faces={faces} colour={fx.card?.colour ?? null} face={fx.card?.face ?? 'back'} width={fx.w} />
    </div>
  );
}

function Ripple({ fx }: { fx: Extract<Fx, { kind: 'ripple' }> }) {
  const el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    el.current?.animate([{ transform: 'translate(-50%, -50%) scale(0.4)', opacity: 0.9 }, { transform: 'translate(-50%, -50%) scale(7)', opacity: 0 }],
      { duration: 750, easing: 'ease-out', fill: 'forwards' });
  }, []);
  return <div ref={el} aria-hidden="true" style={{ position: 'absolute', left: fx.at.x, top: fx.at.y, width: fx.size, height: fx.size, borderRadius: '50%', border: `6px solid ${fx.colour}`, transform: 'translate(-50%, -50%)', opacity: 0, zIndex: 5, pointerEvents: 'none' }} />;
}

export interface FxContext { layout: Layout; me: Seat | null; others: Seat[]; t: StyleTokens; side?: Side }

/** A seat's spot on the stage: the avatar's centre, or just above your hand for you. */
export function seatPoint(L: Layout, me: Seat | null, others: Seat[], seat: Seat | undefined): { x: number; y: number } {
  if (seat === undefined || seat === me) return { x: L.hand.box.x + L.hand.box.w / 2, y: L.hand.box.y + 30 };
  const spot = L.seats[others.indexOf(seat)];
  return spot ? { x: spot.avatar.x + spot.avatar.w / 2, y: spot.avatar.y + spot.avatar.h / 2 } : { x: L.table.x + L.table.w / 2, y: L.table.y + L.table.h / 2 };
}

/** The element to shake or bounce for a seat: its avatar, or your hand. */
export const seatSelector = (me: Seat | null, seat: Seat | undefined) => (seat === undefined || seat === me ? '[data-fx="hand"]' : `[data-avatar="${seat}"]`);

/** Plays events as effects. Returns the layer to render inside the stage. */
export function useFx(events: GameEvent[] | undefined, ctx: FxContext, stage: RefObject<HTMLDivElement | null>, art: { style: StyleId; theme: Theme; faces: Faces }) {
  const [list, setList] = useState<Fx[]>([]);
  const live = useRef(ctx);
  live.current = ctx;
  const seq = useRef(0);
  const timers = useRef<number[]>([]);
  const lastWin = useRef(0);

  const director = useMemo(() => new Director((s) => play(s), reducedMotion), []);
  useEffect(() => () => { director.stop(); for (const t of timers.current) clearTimeout(t); }, [director]);
  useEffect(() => { if (events?.length) director.push(events); }, [events, director]);

  function add(fx: NoId<Fx>, life: number) {
    const id = ++seq.current;
    setList((l) => [...l, { ...fx, id } as Fx]);
    timers.current.push(window.setTimeout(() => setList((l) => l.filter((f) => f.id !== id)), life));
  }
  function anim(selector: string, frames: Keyframe[], ms: number) {
    const el = stage.current?.querySelector<HTMLElement>(selector);
    el?.animate(frames, { duration: ms, easing: 'ease-out' });
  }

  function play(s: Step): void {
    const { layout: L, me, others } = live.current;
    const reduced = reducedMotion();
    const centre = (b: { x: number; y: number; w: number; h: number }): Pt => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
    const seatPt = (seat: Seat | undefined): Pt => seatPoint(L, me, others, seat);
    const seatSel = (seat: Seat | undefined) => seatSelector(me, seat);
    const deck = centre(L.draw), pile = centre(L.discard);
    const fanW = (seat: Seat | undefined) => (seat === undefined || seat === me ? L.hand.cardW : L.seats[others.indexOf(seat)]?.fan.cardW ?? 30);
    switch (s.kind) {
      case 'deal': {
        sound.play('deal');
        if (reduced) return;
        const seats = [me, ...others].filter((x): x is Seat => x !== null);
        const n = Math.min(seats.length * 3, 18);
        for (let i = 0; i < n; i++) {
          const seat = seats[i % seats.length];
          add({ kind: 'fly', from: deck, to: seatPt(seat), w: L.pileW, scale: fanW(seat) / L.pileW, delay: i * 35, card: null }, 520 + i * 35);
        }
        return;
      }
      case 'fly_to_seat': {
        sound.play('draw');
        if (reduced) return;
        const k = Math.min(s.count ?? 1, 4);
        for (let i = 0; i < k; i++) add({ kind: 'fly', from: deck, to: seatPt(s.seat), w: L.pileW, scale: fanW(s.seat) / L.pileW, delay: i * 60, card: null }, 520 + i * 60);
        return;
      }
      case 'reveal':
        // B4: a roulette card, face up, from the deck to the player who keeps it.
        sound.play('draw');
        if (!reduced) add({ kind: 'fly', from: deck, to: seatPt(s.seat), w: L.pileW, scale: fanW(s.seat) / L.pileW, delay: 0, card: s.card ?? null }, 520);
        return;
      case 'fly_to_pile': sound.play('play'); return;   // the pile animates its own new top card (Piles.tsx)
      case 'stamp': {
        add({ kind: 'stamp', at: seatPt(s.seat), text: s.text ?? '', colour: CARD_COLOURS.solid.red }, 1150);
        if (s.text !== 'Skipped') sound.play('catch');
        if (s.text === 'Caught!' && (s.seat === undefined || s.seat === me)) buzz('caught');
        if (!reduced && s.text === 'Skipped') anim(seatSel(s.seat), [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-9deg)' }, { transform: 'rotate(7deg)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(0deg)' }], 420);
        return;
      }
      case 'bubble': {
        // Yours sits above the prompt; an opponent's comes out of the side of the avatar, clear of the name.
        const spot = s.seat === undefined || s.seat === me ? null : L.seats[others.indexOf(s.seat)];
        if (!spot) {
          const p = seatPt(s.seat);
          add({ kind: 'bubble', at: { x: p.x, y: L.prompt.y - 8 }, text: s.text ?? '', side: 'up' }, 1350);
          return;
        }
        const a = spot.avatar;
        const side: BubbleSide = a.x + a.w / 2 > L.stage.w / 2 ? 'left' : 'right';
        add({ kind: 'bubble', at: { x: side === 'right' ? a.x + a.w + 2 : a.x - 2, y: a.y + a.h * 0.45 }, text: s.text ?? '', side }, 1350);
        return;
      }
      case 'ripple': if (s.colour) add({ kind: 'ripple', at: pile, colour: solidOf(s.colour, live.current.side ?? 'light'), size: L.pileW }, 800); return;
      case 'spin_arrows': if (!reduced) anim('[data-fx="arrows"]', [{ transform: 'rotate(0deg)' }, { transform: 'rotate(180deg)' }], 520); return;
      case 'shake': {
        sound.play('hit');
        if (s.seat === undefined || s.seat === me) buzz('hit');
        if (reduced) return;
        const frames = [0, -10, 9, -6, 4, -2, 0].map((x) => ({ transform: `translateX(${x}px)` }));
        anim(seatSel(s.seat), frames, 300);
        if (s.seat === undefined || s.seat === me) anim('[data-fx="shaker"]', frames, 300);
        return;
      }
      case 'jump':
        if (Date.now() - lastWin.current > 1500) { lastWin.current = Date.now(); sound.play('win'); }
        if (!reduced) anim(seatSel(s.seat), [0, -30, 0, -12, 0].map((y) => ({ transform: `translateY(${y}px)` })), 650);
        return;
      case 'confetti': if (!reduced) add({ kind: 'confetti' }, 2400); return;
      case 'spotlight': return;
    }
  }

  const { layout: L, t } = ctx;
  const size = L.mode === 'desktop' ? 30 : 22;
  return (
    <>
      {list.map((f) => {
        switch (f.kind) {
          case 'fly': return <Fly key={f.id} fx={f} {...art} />;
          case 'ripple': return <Ripple key={f.id} fx={f} />;
          case 'stamp': return <Stamp key={f.id} x={f.at.x} y={f.at.y} text={f.text} colour={f.colour} size={size} reduced={reducedMotion()} />;
          case 'bubble': return <Bubble key={f.id} x={f.at.x} y={f.at.y} text={f.text} side={f.side} bg={t.leaveBg} fg={t.leaveFg} size={size - 4} reduced={reducedMotion()} />;
          case 'confetti': return <Confetti key={f.id} w={L.stage.w} h={L.stage.h} />;
        }
      })}
    </>
  );
}
