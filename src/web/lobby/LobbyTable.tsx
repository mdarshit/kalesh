// The room before the game: the style's room and table, every seat around it (empty seats dashed), and whatever the
// lobby puts in the middle of the table (the code, Copy link, Start). Players pop onto their seats as they join.
import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { BotLevel } from '../../game/types.ts';
import type { Faces, StyleId } from '../../shared/protocol.ts';
import { reducedMotion } from '../fx/Fx.tsx';
import { Avatar } from '../styles/Avatar.tsx';
import { Scene } from '../styles/scenes.tsx';
import { TableFrame } from '../styles/Table.tsx';
import type { StyleTokens, Theme } from '../styles/tokens.ts';
import type { Box } from '../table/layout.ts';
import { Panel, pill } from '../ui.tsx';
import { nameBox, positionOf } from './lobbyLayout.ts';
import type { LobbyLayout } from './lobbyLayout.ts';

export interface LobbySeat { name: string; kind: 'human' | 'bot'; level: BotLevel | null; connected: boolean }
export const LEVEL_NAME: Record<BotLevel, string> = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };

const CROWN = 'M3 9 L7.5 13 L12 5 L16.5 13 L21 9 L19 19 H5 Z';

export function seatTag(s: LobbySeat, i: number, host: number): string {
  return s.kind === 'bot' ? `Bot, ${LEVEL_NAME[s.level ?? 'normal']}` : !s.connected ? 'Offline' : i === host ? 'Host' : '';
}

/** The laptop room art is drawn for a 1440x900 room: scale it to fill the lobby's room, as the game scales its stage. */
function CoverScene({ style, theme, w, h, avoid }: { style: StyleId; theme: Theme; w: number; h: number; avoid: Box[] }) {
  const k = Math.max(w / 1440, h / 900);
  const ox = (w - 1440 * k) / 2, oy = (h - 900 * k) / 2;
  const ref = avoid.map((b) => ({ x: (b.x - ox) / k, y: (b.y - oy) / k, w: b.w / k, h: b.h / k }));
  return (
    <div aria-hidden="true" style={{ position: 'absolute', left: ox, top: oy, width: 1440, height: 900, transform: `scale(${k})`, transformOrigin: '0 0', pointerEvents: 'none' }}>
      <Scene style={style} theme={theme} mode="desktop" w={1440} h={900} avoid={ref} />
    </div>
  );
}

/** One seat: a player's face with their name and tag, or a dashed empty chair. Pops in when it first appears. */
const SeatView = memo(function SeatView({ L, pos, seat, index, me, host, t, delay, onOpen }: {
  L: LobbyLayout; pos: number; seat: LobbySeat | null; index: number; me: boolean; host: boolean; t: StyleTokens; delay: number; onOpen?: () => void;
}) {
  const s = L.seats[pos];
  const A = L.avatar;
  const box = useRef<HTMLDivElement>(null);
  const nb = nameBox(L, s);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || typeof el.animate !== 'function') return;
    if (reducedMotion()) { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, delay, fill: 'backwards' }); return; }
    el.animate([
      { transform: 'scale(0.3)', opacity: 0 }, { transform: 'scale(1.14)', opacity: 1, offset: 0.65 }, { transform: 'scale(1)', opacity: 1 },
    ], { duration: 380, delay, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' });
  }, []);
  const hue = t.seats[index % t.seats.length];
  const name = seat ? (me ? 'You' : seat.name) : 'Empty seat';
  const tag = seat ? seatTag(seat, index, host ? index : -1) : '';
  const pillH = Math.round(L.nameH * 0.58);
  const font = L.avatar >= 60 ? 15 : 13;
  return (
    <div ref={box} role="group" aria-label={tag ? `${name}, ${tag}` : name} data-lobby-seat={pos} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', left: s.cx - A / 2, top: s.cy - A / 2, width: A, height: A, transformOrigin: '50% 50%' }}>
        {seat ? (
          <div style={{ opacity: seat.connected ? 1 : 0.5 }}><Avatar look={t.avatar(hue, index)} size={A} expression={me ? 'grin' : 'calm'} /></div>
        ) : (
          <div aria-hidden="true" style={{ width: A, height: A, boxSizing: 'border-box', borderRadius: '50%', border: `2px dashed ${t.ring}`, background: 'rgba(128,128,128,0.06)' }} />
        )}
        {host && (
          <svg aria-hidden="true" viewBox="0 0 24 24" width={Math.round(A * 0.42)} height={Math.round(A * 0.42)} style={{ position: 'absolute', left: '50%', top: -Math.round(A * 0.3), transform: 'translateX(-50%)' }}>
            <path d={CROWN} fill="#F5B800" stroke="#7A5200" strokeWidth={1.4} strokeLinejoin="round" />
          </svg>
        )}
        {onOpen && (
          <button type="button" aria-label={`${seat?.name ?? ''} options`} aria-haspopup="dialog" onClick={onOpen} className="k-seat-btn" style={{
            position: 'absolute', inset: -4, padding: 0, border: 0, borderRadius: '50%', background: 'transparent', cursor: 'pointer', pointerEvents: 'auto',
          }} />
        )}
      </div>
      <div style={{ position: 'absolute', left: nb.x, top: nb.y, width: nb.w, height: nb.h, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
        <span aria-hidden="true" style={{
          maxWidth: '100%', height: pillH, lineHeight: `${pillH - 2}px`, padding: `0 ${seat ? 10 : 8}px`, boxSizing: 'border-box', borderRadius: 999,
          background: seat ? t.nameBg : 'transparent', color: t.nameFg, border: seat ? `1.5px solid ${hue}` : 'none',
          font: `${seat ? 600 : 500} ${seat ? font : font - 1}px Inter, system-ui, sans-serif`, opacity: seat ? 1 : 0.7,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
        }}>{name}</span>
        {tag && <span style={{ font: `600 ${font - 3}px Inter, system-ui, sans-serif`, color: t.pillFg, opacity: 0.8, whiteSpace: 'nowrap', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis' }}>{tag}</span>}
      </div>
    </div>
  );
});

export function LobbyTable({ L, t, theme, style, seats, shown, you, host, canEdit, top, centre, onRemove, onMakeHost }: {
  L: LobbyLayout; t: StyleTokens; theme: Theme; style: StyleId; faces: Faces; seats: LobbySeat[]; shown: number; you: number | null; host: number; canEdit: boolean;
  /** The top bar (back, player count). */
  top: ReactNode;
  /** What sits in the middle of the table. */
  centre: ReactNode;
  onRemove(seat: number): void; onMakeHost?: (seat: number) => void;
}) {
  const [menu, setMenu] = useState<number | null>(null);
  const first = useRef(true);
  useEffect(() => { first.current = false; }, []);
  useEffect(() => { if (menu !== null && menu >= seats.length) setMenu(null); }, [menu, seats.length]);
  useEffect(() => {
    if (menu === null) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenu(null); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [menu]);
  const mode = L.side ? 'desktop' : 'portrait';
  const avoid: Box[] = [{ x: 0, y: 0, w: L.stage.w, h: L.top }, L.table, ...L.seats.flatMap((s) => [{ x: s.cx - L.avatar / 2 - 6, y: s.cy - L.avatar / 2 - 12, w: L.avatar + 12, h: L.avatar + 18 }, nameBox(L, s)])];
  const spots = Array.from({ length: shown }, (_, pos) => pos);
  const seatAt = (pos: number) => { for (let i = 0; i < seats.length; i++) if (positionOf(i, you, shown) === pos) return i; return -1; };
  const m = menu !== null ? seats[menu] : null;
  const ms = menu !== null ? L.seats[positionOf(menu, you, shown)] : null;
  const mw = 190;
  return (
    <section aria-label="Table" style={{ position: 'absolute', left: L.stage.x, top: L.stage.y, width: L.stage.w, height: L.stage.h, overflow: 'hidden' }}>
      {L.side ? <CoverScene style={style} theme={theme} w={L.stage.w} h={L.stage.h} avoid={avoid} /> : <Scene style={style} theme={theme} mode="portrait" w={L.stage.w} h={L.stage.h} avoid={avoid} />}
      <TableFrame style={style} theme={theme} mode={mode} box={L.table} />
      <div style={{ position: 'absolute', left: L.table.x, top: L.table.y + L.avatar * 0.55, width: L.table.w, height: L.table.h - L.avatar * 1.1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        {centre}
      </div>
      {spots.map((pos) => {
        const i = seatAt(pos);
        const seat = i >= 0 ? seats[i] : null;
        const me = i >= 0 && i === you;
        const key = seat ? `${i}:${seat.kind}:${seat.name}` : `empty:${pos}`;
        return (
          <SeatView key={key} L={L} pos={pos} seat={seat} index={i >= 0 ? i : pos} me={me} host={i >= 0 && i === host} t={t} delay={first.current ? 120 + pos * 70 : 0}
            onOpen={canEdit && seat && !me ? () => setMenu(i) : undefined} />
        );
      })}
      <div style={{ position: 'absolute', left: 0, top: 0, width: L.stage.w, height: L.top, display: 'flex', alignItems: 'center', gap: 10, padding: L.side ? '0 24px' : '0 14px', boxSizing: 'border-box' }}>{top}</div>
      {m && ms && menu !== null && (
        <>
          <div aria-hidden="true" onClick={() => setMenu(null)} style={{ position: 'absolute', inset: 0, zIndex: 19 }} />
          <Panel t={t} label={m.name} style={{
            left: Math.min(L.stage.w - mw - 8, Math.max(8, ms.cx - mw / 2)), width: mw, padding: 12, display: 'flex', flexDirection: 'column', gap: 8,
            ...(ms.cy > L.table.y + L.table.h / 2 ? { bottom: L.stage.h - ms.cy + L.avatar / 2 + 10 } : { top: ms.cy + L.avatar / 2 + 10 }),
          }}>
            <div style={{ font: '700 15px Inter, system-ui, sans-serif', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.name}</div>
            {m.kind === 'human' && onMakeHost && (
              <button type="button" aria-label={`Make ${m.name} host`} onClick={() => { onMakeHost(menu); setMenu(null); }} style={{ ...pill(t, 40, 14), width: '100%' }}>Make host</button>
            )}
            <button type="button" aria-label={`Remove ${m.name}`} autoFocus onClick={() => { onRemove(menu); setMenu(null); }} style={{ ...pill(t, 40, 14), width: '100%' }}>Remove</button>
          </Panel>
        </>
      )}
    </section>
  );
}
