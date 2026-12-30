// Reactions at the table: the sticker tray (words drawn in the room's style), the throw menu that opens from an
// opponent's avatar, the bubbles and thrown things that arrive, and a mute switch kept in localStorage.
import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, RefObject } from 'react';
import type { Seat } from '../../game/types.ts';
import { STICKERS, THROWABLES } from '../../shared/protocol.ts';
import { useStored } from '../hooks.ts';
import type { Reaction } from '../net/store.ts';
import type { StyleTokens } from '../styles/tokens.ts';
import type { Layout } from '../table/layout.ts';
import { Icon, Panel, pill, wordStyle } from '../ui.tsx';
import { reducedMotion, seatPoint, seatSelector } from './Fx.tsx';
import { buzz } from './haptics.ts';
import { sound } from './sound.ts';
import { LAND_AT, Throw, THROW_MS, ThrowArt } from './Throw.tsx';

export type ReactSend = { kind: 'sticker'; item: number } | { kind: 'throw'; item: number; target: Seat };
export const MUTE_KEY = 'kalesh.reactions.muted';
const THROW_NAMES = ['Chappal', 'Paper', 'Flower'];
const THROW_WORDS = ['a chappal', 'a paper ball', 'a flower'];
const STICKER_MS = 2600;

/** Reactions that arrived since this table opened, each kept while it shows. Muted: only your own. */
function useShown(reactions: Reaction[] | undefined, muted: boolean, me: Seat | null): Reaction[] {
  const [shown, setShown] = useState<Reaction[]>([]);
  const seen = useRef<number>(Math.max(0, ...(reactions ?? []).map((r) => r.id)));
  const timers = useRef<number[]>([]);
  useEffect(() => {
    const fresh = (reactions ?? []).filter((r) => r.id > seen.current);
    if (!fresh.length) return;
    seen.current = Math.max(...fresh.map((r) => r.id));
    const keep = fresh.filter((r) => !muted || r.from === me);
    if (!keep.length) return;
    setShown((s) => [...s, ...keep].slice(-8));
    for (const r of keep) timers.current.push(window.setTimeout(() => setShown((s) => s.filter((x) => x.id !== r.id)), r.kind === 'throw' ? THROW_MS + 100 : STICKER_MS));
  }, [reactions, muted, me]);
  useEffect(() => () => { for (const t of timers.current) clearTimeout(t); }, []);
  return shown;
}

export function Reactions(p: {
  t: StyleTokens; layout: Layout; me: Seat | null; others: Seat[]; names: string[]; phone: boolean; stage: RefObject<HTMLDivElement | null>;
  tray: boolean; trayStyle: CSSProperties; onTrayClose(): void; aim: Seat | null; onAim(seat: Seat | null): void;
  onSend(r: ReactSend): void; reactions?: Reaction[];
  /** A throw landed on a seat (item index), for its face. */
  onHit?(seat: Seat, item: number): void;
}) {
  const { t, layout: L, me, others, names, phone } = p;
  const [muted, setMuted] = useStored(MUTE_KEY, false);
  const shown = useShown(p.reactions, muted, me);
  const landed = useRef(new Set<number>());
  const hit = useRef(p.onHit);
  hit.current = p.onHit;

  // Sound on launch; on landing a thud, a shake on the target, and a buzz if it is you.
  useEffect(() => {
    const timers: number[] = [];
    for (const r of shown) {
      if (r.kind !== 'throw' || r.target === undefined || landed.current.has(r.id)) continue;
      landed.current.add(r.id);
      const target = r.target;
      sound.play('throw');
      timers.push(window.setTimeout(() => {
        const soft = THROWABLES[r.item] === 'flower';
        if (!soft) sound.play('hit');
        if (target === me && !soft) buzz('hit');
        hit.current?.(target, r.item);
        if (!reducedMotion() && !soft) p.stage.current?.querySelector<HTMLElement>(seatSelector(me, target))?.animate([0, -8, 7, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 280 });
      }, THROW_MS * LAND_AT));
    }
    return () => { for (const id of timers) clearTimeout(id); };
  }, [shown, me, p.stage]);

  const last = shown[shown.length - 1];
  const said = !last ? '' : last.kind === 'sticker' ? `${names[last.from]}: ${STICKERS[last.item] ?? ''}`
    : `${names[last.from]} threw ${THROW_WORDS[last.item] ?? 'something'} at ${last.target === me ? 'you' : names[last.target ?? 0]}`;
  const wordSize = phone ? 18 : 22;
  const throwSize = phone ? 40 : 54;
  const aimSpot = p.aim !== null ? L.seats[others.indexOf(p.aim)] : undefined;
  const menuW = phone ? 228 : 270;

  return (
    <>
      {shown.map((r) => {
        if (r.kind === 'throw' && r.target !== undefined && THROWABLES[r.item]) {
          return <Throw key={r.id} from={seatPoint(L, me, others, r.from)} to={seatPoint(L, me, others, r.target)} item={THROWABLES[r.item]} size={throwSize} reduced={reducedMotion()} />;
        }
        const idx = others.indexOf(r.from);
        const spot = r.from !== me && idx >= 0 ? L.seats[idx]?.avatar : null;
        // Yours sits on the top edge of your hand, clear of the last-move line and the prompt.
        const x = spot ? spot.x + spot.w / 2 : L.hand.box.x + L.hand.box.w / 2;
        const y = spot ? spot.y + spot.h + 6 : L.hand.box.y - 6;
        return (
          <div key={r.id} aria-hidden="true" className="k-pop" style={{
            position: 'absolute', left: x, top: y, transform: 'translateX(-50%)', zIndex: 15, padding: phone ? '6px 14px' : '8px 18px', borderRadius: 999,
            background: t.pillBg, border: `${t.pillBw} solid ${t.pillBorder}`, boxShadow: '0 6px 18px rgba(0,0,0,0.35)', whiteSpace: 'nowrap', pointerEvents: 'none',
          }}><span style={wordStyle(t, wordSize)}>{STICKERS[r.item] ?? ''}</span></div>
        );
      })}
      <div aria-live="polite" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>{said}</div>
      {p.tray && (
        <Panel t={t} label="Stickers" style={{ ...p.trayStyle, width: phone ? 248 : 312, display: 'flex', flexWrap: 'wrap', gap: 8, padding: 12, zIndex: 35 }}>
          {STICKERS.map((st, i) => (
            <button key={st} type="button" aria-label={st} onClick={() => { p.onSend({ kind: 'sticker', item: i }); p.onTrayClose(); }} style={{ ...pill(t, 44, 15), flex: '1 0 40%' }}>
              <span style={wordStyle(t, phone ? 17 : 19)}>{st}</span>
            </button>
          ))}
          <button type="button" aria-pressed={muted} onClick={() => setMuted(!muted)} style={{ ...pill(t, 38, 14), flex: '1 0 100%', gap: 8 }}>
            <Icon name={muted ? 'mute' : 'sound'} colour={t.pillFg} size={18} />Mute reactions
          </button>
        </Panel>
      )}
      {p.aim !== null && aimSpot && (
        <Panel t={t} label={`Throw at ${names[p.aim]}`} style={{
          left: Math.max(8, Math.min(L.stage.w - menuW - 8, aimSpot.avatar.x + aimSpot.avatar.w / 2 - menuW / 2)),
          top: Math.min(aimSpot.avatar.y + aimSpot.avatar.h + 10, L.stage.h - 150), width: menuW, display: 'flex', gap: 8, padding: 10, zIndex: 35, alignItems: 'stretch',
        }}>
          {THROWABLES.map((item, i) => (
            <button key={item} type="button" onClick={() => { p.onSend({ kind: 'throw', item: i, target: p.aim! }); p.onAim(null); }}
              style={{ ...pill(t, phone ? 70 : 80, 13), flex: 1, flexDirection: 'column', gap: 4, padding: '6px 0', borderRadius: 16 }}>
              <ThrowArt item={item} size={phone ? 30 : 36} />{THROW_NAMES[i]}
            </button>
          ))}
          <button type="button" aria-label="Close" onClick={() => p.onAim(null)} style={{ ...pill(t, 30), width: 30, padding: 0, position: 'absolute', right: -10, top: -10 }}>
            <Icon name="x" colour={t.pillFg} size={16} />
          </button>
        </Panel>
      )}
    </>
  );
}
