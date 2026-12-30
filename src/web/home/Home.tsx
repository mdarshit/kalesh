// Home: your name, then the menu as big playing cards (Create room, Join with a code, Solo vs bots), with cards dealt around the page.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { Colour } from '../../game/types.ts';
import { cleanName, NAME_MAX } from '../../shared/names.ts';
import { navigate, readStored, useViewport } from '../hooks.ts';
import { useRoom } from '../net/store.ts';
import { cardGeometry } from '../cards/geometry.ts';
import { reducedMotion } from '../fx/Fx.tsx';
import { Scatter } from './Scatter.tsx';
import { scatterCards } from './scatter.ts';
import { menuCardBox, menuLayout, pose } from './menu.ts';
import type { Box, Placed } from './scatter.ts';
import { CARD_COLOURS, STYLES } from '../styles/tokens.ts';
import type { StyleTokens, Theme } from '../styles/tokens.ts';
import { useTheme } from '../styles/theme.ts';
import { Wordmark } from '../ui.tsx';
import type { StyleId } from '../../shared/protocol.ts';
import { MotifArt } from '../cards/art.tsx';
import { savedStyle } from '../styles/lastStyle.ts';
import { ScenePieces } from '../styles/scenes.tsx';
import type { ArtPiece } from '../styles/sceneArt.ts';
import { homeArt } from './homeArt.ts';

export const NAME_KEY = 'kalesh.name';
const CODE_RE = /^[A-HJKMNP-Z2-9]{4}$/;

export function saveName(name: string): void {
  try { localStorage.setItem(NAME_KEY, JSON.stringify(name)); } catch { /* not saved */ }
}
export function savedName(): string {
  const v = readStored<unknown>(NAME_KEY, '');
  return typeof v === 'string' ? v : '';
}

export const ERROR_TEXT: Partial<Record<string, string>> = {
  no_room: 'No room with that code', room_full: 'That room is full', locked: 'That room is not taking new players',
  too_many_rooms: 'Too many rooms right now, try again later', bad_name: 'Pick another name', slow_down: 'Slow down a little',
};

export function Field({ label, value, onChange, t, max, upper, id }: { label: string; value: string; onChange(v: string): void; t: ReturnType<typeof tokens>; max: number; upper?: boolean; id: string }) {
  return (
    <label htmlFor={id} style={{ display: 'flex', flexDirection: 'column', gap: 8, font: '600 15px Inter, system-ui, sans-serif' }}>
      {label}
      <input id={id} value={value} maxLength={max} autoComplete={upper ? 'off' : 'nickname'} autoCapitalize={upper ? 'characters' : 'words'} spellCheck={false}
        onChange={(e) => onChange(upper ? e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') : e.target.value)} style={{
          height: 48, borderRadius: 12, border: `1.5px solid ${t.pillBorder === 'transparent' || t.pillBorder === 'none' ? 'rgba(128,128,128,0.4)' : t.pillBorder}`, background: 'transparent', color: t.nameFg,
          padding: '0 14px', font: `${upper ? 700 : 500} ${upper ? 20 : 16}px Inter, system-ui, sans-serif`, letterSpacing: upper ? 4 : 0, width: '100%',
        }} />
    </label>
  );
}
const tokens = (theme: Theme, style: StyleId = 'neon'): StyleTokens => STYLES[style][theme];

const CREATE_ERRORS = new Set<string>(['too_many_rooms', 'bad_name', 'slow_down']);

type MenuId = 'create' | 'join' | 'solo';
const MENU: { id: MenuId; colour: Colour; label: string }[] = [
  { id: 'create', colour: 'red', label: 'Create room' },
  { id: 'join', colour: 'blue', label: 'Join' },
  { id: 'solo', colour: 'green', label: 'Solo vs bots' },
];
/** Narrower menu cards (sideways phones) leave the corner labels out: they would run into the corner art. */
const CORNER_MIN = 140;
/** Extra room around the title: its letters and their hard shadow can reach past the heading's box. */
const TITLE_CLEAR = 10;
const LINE = { fill: 'none', stroke: '#FFFFFF', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
function MenuIcon({ id, size }: { id: MenuId; size: number }) {
  // Create room: three friends, the people you play with (Solo shows a robot).
  if (id === 'create') return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" data-icon="friends" {...LINE}>
      <circle cx={24} cy={17} r={5.6} /><path d="M14 40 V37 A10 10 0 0 1 34 37 V40" />
      <circle cx={10.5} cy={21.5} r={4.2} /><path d="M3.5 40 V38.5 A7 7 0 0 1 12.5 32" />
      <circle cx={37.5} cy={21.5} r={4.2} /><path d="M44.5 40 V38.5 A7 7 0 0 0 35.5 32" />
    </svg>
  );
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" {...LINE}>
      <rect x={9} y={14} width={30} height={24} rx={7} /><path d="M24 6v8M18 24v3M30 24v3M18.5 32h11" /><circle cx={24} cy={5} r={2} />
    </svg>
  );
}

/**
 * A big playing card that is a menu button (or, for Join, holds the code form), drawn like the room style's
 * colourful cards: their frame and corner art, the label top-left and turned in the bottom-right corner,
 * the picture and the label in the middle (Join: the form).
 */
function MenuCard({ id, colour, label, width, rot, lift, theme, style, onClick, busy, children }: {
  id: MenuId; colour: Colour; label: string; width: number; rot: number; lift: number; theme: Theme; style: StyleId; onClick?: () => void; busy?: boolean; children?: ReactNode;
}) {
  const g = cardGeometry({ style, theme, faces: 'colour', colour, face: '5', width });
  // The style's card font (Neon and the plain styles keep the rounded Baloo of the menu).
  const [ff, fw] = g.glyphs[0]?.fk && g.glyphs[0].fk !== 'sg' ? [g.glyphs[0].ff, g.glyphs[0].fw] : ["'Baloo 2', Inter, system-ui, sans-serif", 800];
  const pad = (g.motifs[0]?.y ?? Math.round(width * 0.06)) + 2;
  const h = Math.round(width * 1.5);
  const small = Math.max(11, Math.round(width * 0.075));
  const big = Math.max(14, Math.round(width * 0.105));
  const ink = colour === 'yellow' ? '#2A1C00' : '#FFFFFF';
  const shadow = colour === 'yellow' ? 'none' : `0 2px 0 ${CARD_COLOURS.edge[colour]}`;
  const corner = { position: 'absolute' as const, font: `${fw} ${small}px ${ff}`, lineHeight: 1, whiteSpace: 'nowrap' as const };
  const face = (
    <span style={{
      position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: Math.round(width * 0.06), boxSizing: 'border-box',
      width: '100%', height: '100%', borderRadius: g.ri, background: g.bgc, color: ink, padding: `${Math.round(width * 0.16)}px ${Math.round(width * 0.09)}px`, textShadow: shadow, overflow: 'hidden',
    }}>
      {g.frames.map((f, i) => <span key={i} aria-hidden="true" style={{ position: 'absolute', inset: f.i, border: f.b, borderRadius: f.r, pointerEvents: 'none' }} />)}
      {g.motifs.map((m) => (
        <span key={m.rot} aria-hidden="true" style={{ position: 'absolute', left: m.x, top: m.y, width: m.s, height: m.s, transform: `rotate(${m.rot}deg)`, pointerEvents: 'none' }}><MotifArt m={m} /></span>
      ))}
      {width >= CORNER_MIN && <span aria-hidden="true" style={{ ...corner, left: pad, top: pad }}>{label}</span>}
      {width >= CORNER_MIN && <span aria-hidden="true" style={{ ...corner, right: pad, bottom: pad, transform: 'rotate(180deg)' }}>{label}</span>}
      {children ?? <MenuIcon id={id} size={Math.round(width * 0.42)} />}
      {!children && <span style={{ font: `${fw} ${big}px ${ff}`, lineHeight: 1.05, textAlign: 'center' }}>{busy ? 'Creating…' : label}</span>}
    </span>
  );
  const frame = { width, height: h, boxSizing: 'border-box' as const, borderRadius: g.r, background: g.edge, padding: g.bw, boxShadow: g.shadow, display: 'block' };
  return (
    <div data-menu-card={id} data-rot={rot} data-lift={lift} style={{ width, height: h, '--rot': `${rot}deg`, '--lift': `${lift}px` } as CSSProperties}>
      {onClick
        ? <button type="button" className="k-menu" aria-label={label} onClick={onClick} disabled={busy} style={{ ...frame, border: 0, cursor: 'pointer', font: 'inherit', color: 'inherit' }}>{face}</button>
        : <div className="k-menu k-menu-form" style={frame}>{face}</div>}
    </div>
  );
}

const HOME_CSS = `
.k-menu{transform:translateY(var(--lift)) rotate(var(--rot));transform-origin:50% 85%;transition:transform 200ms cubic-bezier(.2,.8,.3,1.2);-webkit-tap-highlight-color:transparent}
@media (hover:hover){.k-menu:hover,.k-menu-form:focus-within{transform:translateY(calc(var(--lift) - 16px)) rotate(0deg) scale(1.04)}}
button.k-menu:active{transform:translateY(var(--lift)) rotate(var(--rot)) scale(0.97)}
button.k-menu:focus-visible{outline:3px solid #4C9DFF;outline-offset:4px}
@media (prefers-reduced-motion:reduce){.k-menu{transition:none}}
`;

export function Home() {
  const theme = useTheme();
  // Dressed in the last room's style (Truck Art the first time); read once per visit.
  const [style] = useState(savedStyle);
  const t = tokens(theme, style);
  const view = useViewport();
  const { room, error, status, store } = useRoom();
  const [name, setName] = useState(savedName);
  const [code, setCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const clean = cleanName(name);
  useEffect(() => {
    if (creating && room) navigate(`/r/${room.code}`);
  }, [creating, room]);
  // Only a refused create stops the wait; other errors belong to other screens.
  useEffect(() => { if (error && CREATE_ERRORS.has(error)) setCreating(false); }, [error]);
  useEffect(() => { if (clean) setProblem(null); }, [clean]);
  /** The name first: an empty one gets a nudge instead of a dead button. */
  const named = (): boolean => {
    if (clean) { saveName(clean); return true; }
    setProblem('Type your name first');
    nameInput.current?.focus();
    if (!reducedMotion()) nameInput.current?.animate([0, -8, 8, -5, 5, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 280 });
    return false;
  };
  const create = () => {
    if (!named()) return;
    store.clearError();
    setCreating(true);
    store.create(clean!);
  };
  const join = () => {
    if (!CODE_RE.test(code)) { setProblem('Room codes are 4 letters or numbers'); return; }
    if (!named()) return;
    store.clearError();
    navigate(`/r/${code}`);
  };
  const solo = () => { if (clean) saveName(clean); navigate('/solo'); };
  const M = menuLayout(view, MENU.length);
  const { main, title, nameBox, menu, cards, from, size, art } = useHomeArt(style, theme);
  const message = problem ?? (error && ERROR_TEXT[error]) ?? null;
  const W = M.width;
  return (
    <main ref={main} data-home-style={style} style={{ position: 'relative', minHeight: '100%', background: t.rootBg, color: t.nameFg, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '36px 16px 40px', gap: 22, overflowX: 'hidden' }}>
      <style>{HOME_CSS}</style>
      {size && <div data-home-art="" style={{ display: 'contents' }}><ScenePieces pieces={art} w={size.w} h={size.h} /></div>}
      <Scatter cards={cards} from={from} theme={theme} style={style} />
      <Wordmark titleRef={title} t={t} style={style} size={view.w < 640 ? 56 : 72} extra={{ position: 'relative' }} />
      <div ref={nameBox} data-home-name="" style={{ position: 'relative', width: '100%', maxWidth: 360, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
        <input ref={nameInput} aria-label="Your name" placeholder="Your name" value={name} maxLength={NAME_MAX * 2} autoComplete="nickname" autoCapitalize="words" spellCheck={false}
          aria-invalid={problem === 'Type your name first' || undefined} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') create(); }} style={{
            width: '100%', height: 52, boxSizing: 'border-box', borderRadius: 999,
            border: problem === 'Type your name first' ? '2px solid #FF4B4B' : style === 'neon' ? '2px solid rgba(128,128,128,0.45)' : t.nameBorder,
            background: style === 'neon' ? (theme === 'dark' ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.85)') : t.nameBg,
            color: t.nameFg, textAlign: 'center', font: '700 19px Inter, system-ui, sans-serif', outline: 'none',
          }} />
        {message && <div role="alert" style={{ font: '600 14px Inter, system-ui, sans-serif', color: '#FF4B4B', textAlign: 'center' }}>{message}</div>}
        {!message && status === 'reconnecting' && <div role="status" style={{ font: '500 14px Inter, system-ui, sans-serif', opacity: 0.7 }}>Connecting…</div>}
      </div>
      <div ref={menu} data-home-menu="" style={{ position: 'relative', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: M.gap, width: M.cols * W + (M.cols - 1) * M.gap, maxWidth: '100%', paddingBottom: 12 }}>
        {MENU.map((m, i) => {
          const { rot, lift } = pose(i, MENU.length, M.cols);
          if (m.id !== 'join') return <MenuCard key={m.id} {...m} width={W} rot={rot} lift={lift} theme={theme} style={style} busy={m.id === 'create' && creating} onClick={m.id === 'create' ? create : solo} />;
          const field = Math.round(W * 0.2);
          return (
            <MenuCard key={m.id} {...m} width={W} rot={rot} lift={lift} theme={theme} style={style}>
              <form onSubmit={(e) => { e.preventDefault(); join(); }} style={{ display: 'flex', flexDirection: 'column', gap: Math.round(W * 0.05), width: '100%' }}>
                <input aria-label="Room code" placeholder="ABCD" value={code} maxLength={4} autoComplete="off" autoCapitalize="characters" spellCheck={false} inputMode="text"
                  onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4))} style={{
                    width: '100%', minWidth: 0, height: Math.max(34, field + 10), boxSizing: 'border-box', borderRadius: Math.round(W * 0.06), border: '2px solid rgba(0,0,0,0.18)',
                    background: '#FFFFFF', color: '#111114', textAlign: 'center', font: `800 ${field}px 'Space Grotesk', system-ui, sans-serif`, letterSpacing: Math.round(field * 0.22), padding: 0, outline: 'none', textShadow: 'none',
                  }} />
                <button type="submit" disabled={!CODE_RE.test(code)} style={{
                  height: Math.max(32, Math.round(W * 0.17)), border: 0, borderRadius: Math.round(W * 0.06), background: 'rgba(10,20,60,0.55)', color: '#FFFFFF',
                  font: `800 ${Math.max(13, Math.round(W * 0.085))}px Inter, system-ui, sans-serif`, cursor: CODE_RE.test(code) ? 'pointer' : 'default', opacity: CODE_RE.test(code) ? 1 : 0.55, textShadow: 'none',
                }}>Join</button>
              </form>
            </MenuCard>
          );
        })}
      </div>
    </main>
  );
}

/**
 * Measures the page's own boxes (layout boxes, so entrance animations do not move them; each menu card with its
 * full reach), lays the room art around them, then the lying cards around both.
 */
function useHomeArt(style: StyleId, theme: Theme) {
  const main = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const nameBox = useRef<HTMLDivElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [cards, setCards] = useState<Placed[]>([]);
  const [from, setFrom] = useState<{ x: number; y: number } | null>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const [art, setArt] = useState<ArtPiece[]>([]);

  useLayoutEffect(() => {
    const m = main.current;
    if (!m) return;
    let dead = false;
    const box = (el: HTMLElement | null): Box | null => (el ? { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight } : null);
    const measure = () => {
      if (dead) return;
      const fan = box(menu.current);
      const cardsBoxes = fan ? [...menu.current!.querySelectorAll<HTMLElement>('[data-menu-card]')].map((c) => menuCardBox(
        { x: fan.x + c.offsetLeft, y: fan.y + c.offsetTop, w: c.offsetWidth, h: c.offsetHeight }, Number(c.dataset.rot) || 0, Number(c.dataset.lift) || 0)) : [];
      const tb = box(title.current);
      const titleBox = tb && { x: tb.x - TITLE_CLEAR, y: tb.y - TITLE_CLEAR, w: tb.w + 2 * TITLE_CLEAR, h: tb.h + 2 * TITLE_CLEAR };
      const content = [...[titleBox, box(nameBox.current)].filter((b): b is Box => !!b), ...cardsBoxes];
      if (fan) { const x = fan.x + fan.w / 2, y = fan.y + fan.h / 2; setFrom((f) => (f && f.x === x && f.y === y ? f : { x, y })); }
      const S = { w: m.clientWidth, h: m.clientHeight };
      const pieces = homeArt(style, theme, S, content);
      setSize((p) => (p && p.w === S.w && p.h === S.h ? p : S));
      setArt((p) => (JSON.stringify(p) === JSON.stringify(pieces) ? p : pieces));
      const avoid = [...content, ...pieces.filter((a) => a.layer === 'art').map((a) => ({ x: a.x, y: a.y, w: a.w, h: a.h }))];
      const next = scatterCards(S, avoid);
      setCards((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
    };
    // Lay out once the fonts are in, so the title has its real width; then follow size changes.
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => measure()) : null;
    const start = () => {
      if (dead) return;
      measure();
      if (ro) { ro.observe(m); if (menu.current) ro.observe(menu.current); if (nameBox.current) ro.observe(nameBox.current); }
    };
    if (document.fonts?.status === 'loaded' || !document.fonts) start();
    else void document.fonts.ready.then(start);
    return () => { dead = true; ro?.disconnect(); };
  }, [style, theme]);

  // Entrance: the title pops, the name field rises, the menu cards are dealt up from below.
  useLayoutEffect(() => {
    const t = title.current;
    if (!t || typeof t.animate !== 'function') return;
    const cards = [...(menu.current?.querySelectorAll<HTMLElement>('[data-menu-card]') ?? [])];
    if (reducedMotion()) {
      for (const el of [t, nameBox.current, ...cards]) el?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: 'backwards' });
      return;
    }
    t.animate([
      { transform: 'scale(0.6)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)', opacity: 1 },
    ], { duration: 480, easing: 'ease-out', fill: 'backwards' });
    nameBox.current?.animate([{ transform: 'translateY(24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 400, delay: 120, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' });
    const drop = Math.round(window.innerHeight * 0.55);
    cards.forEach((c, i) => c.animate([
      { transform: `translateY(${drop}px) rotate(${(i % 2 ? 1 : -1) * 18}deg)`, opacity: 0 },
      { transform: `translateY(${drop * 0.6}px) rotate(${(i % 2 ? 1 : -1) * 12}deg)`, opacity: 1, offset: 0.2 },
      { transform: 'translateY(-14px) rotate(0deg)', offset: 0.75 },
      { transform: 'none' },
    ], { duration: 620, delay: 200 + i * 90, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' }));
  }, []);

  return { main, title, nameBox, menu, cards, from, size, art };
}
