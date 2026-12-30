// The draw pile, the discard pile with the last few cards, the direction arcs and the colour in play.
import { memo, useLayoutEffect, useRef } from 'react';
import { reducedMotion } from '../fx/Fx.tsx';
import type { Card, CardFaceUp, Colour, Side } from '../../game/types.ts';
import { Card as CardArt } from '../cards/Card.tsx';
import type { Faces, StyleId } from '../../shared/protocol.ts';
import type { StyleTokens, Theme } from '../styles/tokens.ts';
import type { Layout } from './layout.ts';
import { cardName, colourName } from './words.ts';
import { faceColour, inkOnSolid, otherSide, solidOf } from './sides.ts';
import { arcPoints, solidColour } from './arrows.ts';
import type { Arc } from './arrows.ts';

const PULSE_MS = 2200, TRAVEL = 0.62, TRAIL = [1, 0.72, 0.5, 0.32], TRAIL_GAP = 55, SAMPLES = 28;

/** A short run of bright dots that travels each arrow from its tail to its head, then rests. Transform and opacity only. */
const DirectionPulse = memo(function DirectionPulse({ arcs, colour, size }: { arcs: Arc[]; colour: string; size: number }) {
  const box = useRef<HTMLDivElement>(null);
  const key = JSON.stringify(arcs);
  useLayoutEffect(() => {
    const root = box.current;
    if (!root || typeof root.animate !== 'function' || reducedMotion()) return;
    const anims: Animation[] = [];
    root.querySelectorAll<HTMLElement>('[data-pulse]').forEach((el) => {
      const [a, j] = el.dataset.pulse!.split(':').map(Number);
      const pts = arcPoints(arcs[a], SAMPLES);
      const fade = TRAIL[j];
      const frames: Keyframe[] = pts.map((p, i) => {
        const u = i / (SAMPLES - 1);
        const o = u < 0.1 ? u / 0.1 : u > 0.88 ? (1 - u) / 0.12 : 1;
        return { offset: u * TRAVEL, transform: `translate(${p.x}px, ${p.y}px) scale(${(0.7 + 0.5 * Math.sin(Math.PI * u)) * (0.55 + 0.45 * fade)})`, opacity: o * fade };
      });
      const end = pts[pts.length - 1];
      frames.push({ offset: 1, transform: `translate(${end.x}px, ${end.y}px) scale(0.5)`, opacity: 0 });
      anims.push(el.animate(frames, { duration: PULSE_MS, delay: j * TRAIL_GAP, iterations: Infinity, easing: 'linear', fill: 'backwards' }));
    });
    return () => anims.forEach((x) => x.cancel());
  }, [key]);
  return (
    <div ref={box} aria-hidden="true" data-fx="pulse" style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, pointerEvents: 'none' }}>
      {arcs.flatMap((_, a) => TRAIL.map((__, j) => (
        <span key={`${a}:${j}`} data-pulse={`${a}:${j}`} style={{
          position: 'absolute', left: -size / 2, top: -size / 2, width: size, height: size, borderRadius: '50%', background: colour, opacity: 0,
          boxShadow: `0 0 ${Math.round(size * 1.4)}px ${colour}`, willChange: 'transform, opacity',
        }} />
      )))}
    </div>
  );
});

const TILTS = [-10, 8, -2];

/** A discard card; the newest one flies in from whoever played it. */
function PileCard({ c, tilt, from, centre, width, style, theme, faces, side }: {
  c: Card; tilt: number; from: { x: number; y: number } | null; centre: { x: number; y: number }; width: number; style: StyleId; theme: Theme; faces: Faces; side: Side;
}) {
  const el = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!from || reducedMotion()) return;
    const dx = from.x - centre.x, dy = from.y - centre.y;
    el.current?.animate([
      { transform: `translate(${dx}px, ${dy}px) rotate(${tilt - 24}deg) scale(0.8)` },
      { transform: `translate(0px, 0px) rotate(${tilt + 4}deg) scale(1.07)`, offset: 0.78 },
      { transform: `translate(0px, 0px) rotate(${tilt}deg) scale(1)` },
    ], { duration: 400, easing: 'cubic-bezier(.3,.7,.4,1)' });
  }, []);   // on arrival only
  return (
    <div ref={el} style={{ position: 'absolute', left: 0, top: 0, transform: `rotate(${tilt}deg)` }}>
      <CardArt style={style} theme={theme} faces={faces} colour={faceColour(c.colour, side)} face={c.face} width={width} side={side} />
    </div>
  );
}

export const Piles = memo(function Piles({ layout, t, style, theme, faces, tops, colour, direction, deckCount, stack, canDraw, onDraw, arrival, moving = false, side = 'light', deckBack = null }: {
  layout: Layout; t: StyleTokens; style: StyleId; theme: Theme; faces: Faces; tops: Card[]; colour: Colour; direction: 1 | -1; deckCount: number; stack: number;
  /** Two Sides: the side up, and the face down of the deck's top card, which faces the table (A7). */
  side?: Side; deckBack?: CardFaceUp | null;
  canDraw: boolean; onDraw(): void;
  /** Where the newest discard came from (stage point), when it was just played. */
  arrival?: { id: number; x: number; y: number } | null;
  /** While a round is being played the arrows pulse from tail to head. */
  moving?: boolean;
}) {
  const { draw, discard, pileW } = layout;
  const k = pileW / 118;
  const ph = Math.round(pileW * 1.5);
  const top = tops[tops.length - 1];
  const under = otherSide(side);
  const ring = solidOf(colour, side);
  // Direction arcs around both piles (desktop: centre 720, 323..489, half 200, ry 150), scaled with the piles.
  const cx = (draw.x + discard.x + discard.w) / 2;
  const half = (discard.x + discard.w - draw.x) / 2 + 64 * k;
  const y1 = draw.y + 5 * k, y2 = draw.y + 171 * k, ry = 150 * k;
  const sw = Math.max(2, 3 * k);
  const head = 16 * k;
  const arcs = [
    `M${cx - half} ${y1} A${half + 40 * k} ${ry} 0 0 1 ${cx + half} ${y1}`,
    `M${cx + half - head / 4} ${y1 - head} L${cx + half} ${y1} L${cx + half - head} ${y1 - head / 5}`,
    `M${cx + half} ${y2} A${half + 40 * k} ${ry} 0 0 1 ${cx - half} ${y2}`,
    `M${cx - half + head / 4} ${y2 + head} L${cx - half} ${y2} L${cx - half + head} ${y2 + head / 5}`,
  ];
  return (
    <>
      <svg aria-hidden="true" data-fx="arrows" width={layout.stage.w} height={layout.stage.h} style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', overflow: 'visible', transformOrigin: `${cx}px ${(y1 + y2) / 2}px` }}>
        <g className="k-dir" style={{ transform: direction === 1 ? 'none' : 'scaleX(-1)', transformOrigin: `${cx}px 0px` }}>
          {arcs.map((d, i) => (
            <path key={i} d={d} fill="none" stroke={t.ring} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={i % 2 === 0 ? t.dash : undefined} />
          ))}
        </g>
      </svg>
      {moving && (
        <div style={{ position: 'absolute', left: 0, top: 0, transform: direction === 1 ? 'none' : 'scaleX(-1)', transformOrigin: `${cx}px 0px`, pointerEvents: 'none' }}>
          <DirectionPulse colour={solidColour(t.ring)} size={Math.max(5, Math.round(sw * 2.4))}
            arcs={[{ cx, y: y1, half, rx: half + 40 * k, ry, top: true }, { cx, y: y2, half, rx: half + 40 * k, ry, top: false }]} />
        </div>
      )}
      <div role="img" aria-label={`Draw pile, ${deckCount} cards${deckBack ? `, ${cardName(deckBack, undefined, under)} showing` : ''}`} onClick={canDraw ? onDraw : undefined}
        style={{ position: 'absolute', left: draw.x, top: draw.y, width: draw.w, height: draw.h, cursor: canDraw ? 'pointer' : 'default' }}>
        {[[6, 8], [3, 4], [0, 0]].map(([dx, dy], i) => (
          <div key={i} style={{ position: 'absolute', left: dx * k, top: dy * k }}>
            {deckBack
              ? <CardArt style={style} theme={theme} faces={faces} colour={faceColour(deckBack.colour, under)} face={deckBack.face} width={pileW} side={under} />
              : <CardArt style={style} theme={theme} faces={faces} colour={null} face="back" width={pileW} />}
          </div>
        ))}
        <span style={{
          position: 'absolute', left: '50%', top: ph - 5 * k, transform: 'translateX(-50%)', minWidth: Math.round(52 * k), padding: `${Math.round(3 * k)}px 6px`, boxSizing: 'border-box', textAlign: 'center',
          borderRadius: 999, background: t.nameBg, color: t.nameFg, font: `600 ${Math.max(11, Math.round(13 * k))}px Inter, system-ui, sans-serif`, border: `1px solid ${t.pillBorder === 'transparent' || t.pillBorder === 'none' ? 'rgba(128,128,128,0.35)' : t.pillBorder}`,
        }}>{deckCount}</span>
      </div>
      <div role="img" aria-label={top ? `Top card: ${cardName(top, top.colour ? undefined : colour, side)}` : 'Discard pile'}
        style={{ position: 'absolute', left: discard.x, top: discard.y, width: discard.w, height: discard.h }}>
        <div aria-hidden="true" data-fx="colour-ring" style={{
          position: 'absolute', left: -6 * k, top: -6 * k, width: pileW + 12 * k, height: ph + 12 * k, borderRadius: Math.round(pileW * 0.16),
          boxShadow: `0 0 0 ${Math.max(2, Math.round(3 * k))}px ${ring}, 0 0 ${Math.round(26 * k)}px ${Math.round(5 * k)}px ${ring}99`,
          transition: 'box-shadow 250ms ease-out',
        }} />
        {tops.map((c, i) => (
          <PileCard key={c.id} c={c} tilt={TILTS[i + 3 - tops.length]} from={arrival && arrival.id === c.id && i === tops.length - 1 ? arrival : null}
            centre={{ x: discard.x + pileW / 2, y: discard.y + ph / 2 }} width={pileW} style={style} theme={theme} faces={faces} side={side} />
        ))}
        {stack > 0 && (
          <span style={{
            position: 'absolute', right: -Math.round(18 * k), top: -Math.round(16 * k), zIndex: 2, padding: `0 ${Math.round(10 * k)}px`, borderRadius: 999,
            background: t.leaveBg, color: t.leaveFg, font: `800 ${Math.max(14, Math.round(22 * k))}px Inter, system-ui, sans-serif`, boxShadow: '0 2px 8px rgba(0,0,0,0.35)',
          }}>+{stack}</span>
        )}
        <span role="img" aria-label={`Colour in play: ${colourName(colour, side)}`} data-colour={colour} style={{
          position: 'absolute', left: '50%', top: ph - 5 * k, zIndex: 2, transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: Math.round(6 * k),
          height: Math.round(Math.max(22, 26 * k)), padding: `0 ${Math.round(Math.max(8, 11 * k))}px`, boxSizing: 'border-box', borderRadius: 999,
          background: ring, color: inkOnSolid(colour, side), border: `2px solid ${theme === 'dark' ? 'rgba(255,255,255,0.9)' : 'rgba(17,17,20,0.85)'}`,
          font: `700 ${Math.max(11, Math.round(13 * k))}px Inter, system-ui, sans-serif`, whiteSpace: 'nowrap', boxShadow: '0 2px 8px rgba(0,0,0,0.35)',
        }}>{colourName(colour, side)}</span>
      </div>
    </>
  );
});
