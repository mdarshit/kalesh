// An opponent: name pill, robot face with a card count, and a fan of card backs pointing at the table.
// In privacy mode the count is null: a small fixed fan and a question mark instead of the number.
// Two Sides (A7): the fan shows the faces down of that player's cards, in the other side's colours.
import { memo } from 'react';
import type { CSSProperties } from 'react';
import { Card as CardArt } from '../cards/Card.tsx';
import type { CardFaceUp, Side } from '../../game/types.ts';
import { faceColour, inkOn, otherSide } from './sides.ts';
import type { Faces, StyleId } from '../../shared/protocol.ts';
import { Avatar } from '../styles/Avatar.tsx';
import type { Expression } from '../styles/Avatar.tsx';
import type { StyleTokens, Theme } from '../styles/tokens.ts';
import type { Mode, SeatSpot } from './layout.ts';

export interface SeatInfo {
  seat: number; name: string; hue: string; count: number | null; turn: boolean; away: boolean; connected: boolean; called: boolean; catchable: boolean;
  expression: Expression;
  /** Knocked out for this round (B6): dimmed, no cards, an "Out" tag. */
  out?: boolean;
  /** Two Sides: the faces down of this player's cards, or null (privacy mode, other decks). */
  backs?: CardFaceUp[] | null;
  /** Two Sides: the side up. */
  side?: Side;
}

const HIDDEN_FAN = 3;

export const Seat = memo(function Seat({ spot, info, t, look, style, theme, faces, mode, onCatch, onThrow }: {
  spot: SeatSpot; info: SeatInfo; t: StyleTokens; look: ReturnType<StyleTokens['avatar']>; style: StyleId; theme: Theme; faces: Faces; mode: Mode;
  onCatch?: () => void;
  /** Tapping the avatar opens the throw menu. */
  onThrow?: () => void;
}) {
  const { avatar: a, name, fan, size, compact } = spot;
  const hidden = info.count === null && !info.out;
  const m = info.out ? 0 : hidden ? HIDDEN_FAN : Math.min(info.count ?? 0, compact ? 4 : mode === 'desktop' ? 6 : 5);
  const step = mode === 'desktop' ? 11 : compact ? 9 : 10;
  const fw = fan.cardW, fh = Math.round(fw * 1.5);
  const k = size / 76;
  const badge = Math.max(18, Math.round(28 * k));
  const font = spot.nameH >= 30 ? 14 : spot.nameH >= 26 ? 13 : 11;
  const nameStyle: CSSProperties = {
    position: 'absolute', top: name.y, height: spot.nameH, maxWidth: spot.nameMax, boxSizing: 'border-box', padding: `0 ${spot.nameH >= 26 ? 12 : 8}px`,
    borderRadius: 999, background: t.nameBg, color: t.nameFg, border: t.nameBorder, font: `600 ${font}px Inter, system-ui, sans-serif`,
    lineHeight: `${spot.nameH - 4}px`, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
    ...(name.anchor === 'center' ? { left: name.x, transform: 'translateX(-50%)' } : { right: `calc(100% - ${name.x}px)` }),
  };
  const under = otherSide(info.side ?? 'light');
  const shown = !hidden && !info.out && info.backs ? info.backs.slice(0, m) : null;
  const cards = info.out ? 'out this round' : hidden ? 'cards hidden' : `${info.count} card${info.count === 1 ? '' : 's'}`;
  const label = `${info.name}, ${cards}${info.turn ? ', playing' : ''}${info.away ? ', away' : ''}${info.connected ? '' : ', offline'}`;
  return (
    <div role="group" aria-label={label} data-seat={info.seat} style={{ '--seat': info.hue, position: 'absolute', inset: 0, pointerEvents: 'none' } as CSSProperties}>
      <div aria-hidden="true" data-fan={shown ? 'faces' : 'backs'} style={{ position: 'absolute', left: fan.x, top: fan.y, width: 0, height: 0, transform: `rotate(${fan.rot}deg)` }}>
        {Array.from({ length: m }, (_, i) => (
          <div key={i} style={{ position: 'absolute', left: -fw / 2, top: -fh, width: fw, height: fh, transform: `rotate(${Math.round((i - (m - 1) / 2) * step)}deg)`, transformOrigin: '50% 100%' }}>
            {shown?.[i]
              ? <CardArt style={style} theme={theme} faces={faces} colour={faceColour(shown[i].colour, under)} face={shown[i].face} width={fw} side={under} />
              : <CardArt style={style} theme={theme} faces={faces} colour={null} face="back" width={fw} />}
          </div>
        ))}
      </div>
      <span aria-hidden="true" style={nameStyle}>{info.name}</span>
      <div data-avatar={info.seat} style={{ position: 'absolute', left: a.x, top: a.y, width: a.w, height: a.h, opacity: info.out ? 0.4 : info.connected ? 1 : 0.45 }}>
        {info.turn && <div aria-hidden="true" className="k-turn" style={{ position: 'absolute', inset: -7, borderRadius: '50%', border: `3px solid ${info.hue}`, boxShadow: `0 0 18px ${info.hue}` }} />}
        <Avatar look={look} size={size} expression={info.expression} />
        {onThrow && (
          <button type="button" onClick={onThrow} aria-label={`Throw at ${info.name}`} style={{
            position: 'absolute', inset: 0, padding: 0, border: 0, borderRadius: '50%', background: 'transparent', cursor: 'pointer', pointerEvents: 'auto', WebkitTapHighlightColor: 'transparent',
          }} />
        )}
        <span aria-hidden="true" style={{
          position: 'absolute', right: -Math.round(6 * k), bottom: -Math.round(4 * k), minWidth: badge, height: badge, padding: '0 4px', boxSizing: 'border-box', borderRadius: badge / 2,
          background: info.count === 1 ? info.hue : t.badgeBg, color: info.count === 1 ? inkOn(info.hue) : t.badgeFg, font: `700 ${Math.round(badge * 0.5)}px Inter, system-ui, sans-serif`,
          display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
        }}>{info.out ? 0 : hidden ? '?' : info.count}</span>
        {(info.away || info.out) && (
          <span aria-hidden="true" style={{ position: 'absolute', left: '50%', top: a.h + 4, transform: 'translateX(-50%)', padding: '1px 8px', borderRadius: 999, background: t.nameBg, color: t.nameFg, font: `600 ${Math.max(10, font - 2)}px Inter, system-ui, sans-serif`, whiteSpace: 'nowrap' }}>{info.out ? 'Out' : 'Away'}</span>
        )}
        {onCatch && (
          <button type="button" onClick={onCatch} aria-label={`Catch ${info.name}`} className="k-pop" style={{
            position: 'absolute', left: '50%', top: a.h + 6, transform: 'translateX(-50%)', pointerEvents: 'auto', height: Math.max(32, Math.round(36 * k)), padding: '0 14px',
            borderRadius: t.btnR, border: 0, background: t.leaveBg, color: t.leaveFg, font: `700 ${mode === 'desktop' ? 15 : 13}px Inter, system-ui, sans-serif`, cursor: 'pointer', whiteSpace: 'nowrap', zIndex: 5,
          }}>Catch!</button>
        )}
      </div>
    </div>
  );
});
