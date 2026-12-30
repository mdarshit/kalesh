// The table screen, shared by solo and online games: opponents, piles, prompt, your hand, log and round end.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { saveStyle } from '../styles/lastStyle.ts';
import type { Card, Colour, GameEvent, PlayerAction, SeatView, Side } from '../../game/types.ts';
import type { PublicSeat, RoomSettings } from '../../shared/protocol.ts';
import type { Reaction } from '../net/store.ts';
import { faceAt, markFaces } from '../fx/faces.ts';
import type { FaceMarks } from '../fx/faces.ts';
import { reducedMotion, useFx } from '../fx/Fx.tsx';
import { buzz, haptics } from '../fx/haptics.ts';
import { Reactions } from '../fx/Reactions.tsx';
import type { ReactSend } from '../fx/Reactions.tsx';
import { sound as audio } from '../fx/sound.ts';
import { useNow, useStored, useViewport } from '../hooks.ts';
import { Scene } from '../styles/scenes.tsx';
import { TableFrame } from '../styles/Table.tsx';
import { seatColours, STYLES } from '../styles/tokens.ts';
import { useTheme } from '../styles/theme.ts';
import { Icon, pill, primary, Panel, Wordmark } from '../ui.tsx';
import { ColourPicker } from './ColourPicker.tsx';
import { Hand, sortHand } from './Hand.tsx';
import { tableLayout } from './layout.ts';
import { LogSheet } from './LogSheet.tsx';
import { Piles } from './Piles.tsx';
import { Prompt } from './Prompt.tsx';
import type { PromptButton } from './Prompt.tsx';
import { RoundEnd } from './RoundEnd.tsx';
import type { RoundResult } from './RoundEnd.tsx';
import { Seat } from './Seat.tsx';
import { TargetPicker } from './TargetPicker.tsx';
import { describe } from './words.ts';

export interface TableProps {
  view: SeatView; seats: PublicSeat[]; settings: RoomSettings; log: string[];
  /** The events that led to this view (a new array per move); they drive the animations. */
  events?: GameEvent[];
  onAction(a: PlayerAction): void; onLeave(): void;
  /** Points of the round just finished, when known. */
  lastRound?: RoundResult | null;
  /** Shown on the round-end panel when this player may start the next round or a rematch. */
  onNextRound?: () => void; onRematch?: () => void;
  /** Send a sticker or throw something, and the reactions received so far. */
  onReact?: (r: ReactSend) => void; reactions?: Reaction[];
  /** Host only: end the room for everyone. */
  onEnd?: () => void;
}

const CSS = `
.k-card{all:unset;display:block;box-sizing:border-box;cursor:default;transition:transform 140ms ease-out;-webkit-tap-highlight-color:transparent}
.k-card[data-ok="1"]{cursor:pointer}
@media (hover:hover){.k-card[data-ok="1"]:hover{transform:translateY(-10px) rotate(-1.5deg)}}
.k-card:active{transform:scale(0.97,0.95)}
.k-card:focus-visible{outline:3px solid #4C9DFF;outline-offset:3px}
.k-pulse{animation:k-pulse 1s ease-in-out infinite}
@keyframes k-pulse{50%{transform:scale(1.08)}}
.k-scroll{scrollbar-width:thin}
.k-pop{animation:k-pop 260ms cubic-bezier(.2,1.4,.4,1)}
@keyframes k-pop{from{opacity:0;transform:translateX(-50%) scale(.6)}}
@media (prefers-reduced-motion:reduce){.k-pulse,.k-pop{animation:none}.k-card{transition:none}}
`;

/** The last three cards on the discard pile, newest last; starts again each round and after a Flip (the cards under it turned too). */
function useTops(top: Card, round: number, side: Side): Card[] {
  const ref = useRef<{ round: number; side: Side; list: Card[] }>({ round, side, list: [top] });
  if (ref.current.round !== round || ref.current.side !== side) ref.current = { round, side, list: [top] };
  else if (ref.current.list[ref.current.list.length - 1].id !== top.id) ref.current.list = [...ref.current.list.filter((c) => c.id !== top.id), top].slice(-3);
  return ref.current.list;
}

export function TableScreen(p: TableProps) {
  const { view: v, seats, settings, log } = p;
  const side: Side = v.side ?? 'light';
  const theme = useTheme();
  const t = STYLES[settings.style][theme];
  useEffect(() => saveStyle(settings.style), [settings.style]);
  const { w: vw, h: vh } = useViewport();
  const n = seats.length;
  const me = v.you;
  const others = useMemo(() => (me === null ? seats.map((_, i) => i) : Array.from({ length: n - 1 }, (_, i) => (me + 1 + i) % n)).slice(0, 9), [me, n, seats]);
  const hand = useMemo(() => sortHand(v.hand), [v.hand]);
  const L = useMemo(() => tableLayout(vw, vh, others.length, hand.length), [vw, vh, others.length, hand.length]);
  const [sound, setSound] = useStored('kalesh.sound', true);
  const [hints, setHints] = useStored('kalesh.hints', true);
  useEffect(() => { audio.on = sound; haptics.on = sound; }, [sound]);
  const [logOpen, setLogOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [pick, setPick] = useState<{ card: Card; step: 'colour' | 'target'; colour?: Colour } | null>(null);
  const now = useNow(v.deadline !== null);
  const tops = useTops(v.top, v.round, side);
  const [stickers, setStickers] = useState(false);
  const [aim, setAim] = useState<number | null>(null);
  const [marks, setMarks] = useState<FaceMarks>({});
  const [, tick] = useState(0);
  useEffect(() => { if (p.events?.length) setMarks((m) => markFaces(m, p.events!, n, Date.now())); }, [p.events, n]);
  useEffect(() => {
    // Redraw when the soonest face runs out.
    const left = Math.min(...Object.values(marks).map((m) => m!.until)) - Date.now();
    if (!Number.isFinite(left) || left <= 0) return;
    const id = window.setTimeout(() => tick((x) => x + 1), left + 30);
    return () => clearTimeout(id);
  }, [marks]);
  const stage = useRef<HTMLDivElement>(null);
  const dropped = useRef<{ id: number; x: number; y: number } | null>(null);
  const fx = useFx(p.events, { layout: L, me, others, t, side }, stage, { style: settings.style, theme, faces: settings.faces });
  // A5: after a Flip every card on the table opens with its other face, in a quick wave from the pile outwards.
  useLayoutEffect(() => {
    const root = stage.current;
    if (!root || !p.events?.some((e) => e.e === 'flipped') || reducedMotion() || typeof root.animate !== 'function') return;
    const ring = root.querySelector('[data-fx="colour-ring"]')?.getBoundingClientRect();
    if (!ring) return;
    const cx = ring.x + ring.width / 2, cy = ring.y + ring.height / 2;
    const cards = [...root.querySelectorAll<HTMLElement>('[data-card]')].map((el) => {
      const r = el.getBoundingClientRect();
      return { el, d: Math.hypot(r.x + r.width / 2 - cx, r.y + r.height / 2 - cy) };
    });
    const far = Math.max(1, ...cards.map((c) => c.d));
    for (const { el, d } of cards) {
      el.animate([{ transform: 'perspective(700px) rotateY(90deg)' }, { transform: 'perspective(700px) rotateY(0deg)' }],
        { duration: 260, delay: Math.round((140 * d) / far), easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'backwards' });
    }
  }, [p.events]);
  // Where the newest discard flew in from: the spot it was dropped, the hand, or the player's avatar.
  const arrival = useMemo(() => {
    const ev = p.events?.find((e) => e.e === 'played' && e.card.id === v.top.id);
    if (!ev || ev.e !== 'played') return null;
    if (ev.seat === me) return dropped.current?.id === v.top.id ? dropped.current : { id: v.top.id, x: L.hand.box.x + L.hand.box.w / 2, y: L.hand.box.y + L.hand.cardW * 0.75 };
    const spot = L.seats[others.indexOf(ev.seat)];
    return spot ? { id: v.top.id, x: spot.avatar.x + spot.avatar.w / 2, y: spot.avatar.y + spot.avatar.h / 2 } : null;
  }, [p.events, v.top.id, me, L, others]);

  const names = seats.map((s, i) => (i === me ? 'You' : s.name));
  // Two Sides seats use calm colours, so no seat looks like a card colour of either side.
  const seatHues = seatColours(t, theme, settings.config.deck);
  const hue = (i: number) => seatHues[i % seatHues.length];
  const playing = v.phase === 'playing';
  const myTurn = me !== null && playing && v.turn === me;
  const wasMyTurn = useRef(myTurn);
  useEffect(() => {
    if (myTurn && !wasMyTurn.current) { audio.play('turn'); buzz('turn'); }
    wasMyTurn.current = myTurn;
  }, [myTurn]);
  const pend = v.pending;
  const canDraw = myTurn && !pend;
  const act = (a: Record<string, unknown>) => p.onAction({ ...a, seat: me ?? 0 } as PlayerAction);
  // Players a 7 can swap with: everyone else still in (B6).
  const opponentsOf = (seat: number) => seats.map((_, i) => i).filter((i) => i !== seat && !v.out[i]);

  function send(card: Card, colour?: Colour, target?: number) {
    setPick(null);
    act({ t: 'play', cardId: card.id, colour, target });
  }
  function play(card: Card, from?: { x: number; y: number }) {
    if (!v.legal.includes(card.id) || me === null) return;
    dropped.current = from ? { id: card.id, ...from } : null;
    const last = v.hand.length === 1;
    const needTarget = card.face === '7' && v.config.sevenZero && !last;
    const targets = opponentsOf(me);
    const autoTarget = needTarget && targets.length === 1 ? targets[0] : undefined;
    // B4: a Colour Roulette needs no colour; the next player names one. A last wild needs none either, except a
    // Wild Draw Colour: the next player still draws until its colour (E1).
    if (!card.colour && (!last || card.face === 'wildColour') && card.face !== 'roulette') setPick({ card, step: 'colour' });
    else if (needTarget && autoTarget === undefined) setPick({ card, step: 'target' });
    else send(card, undefined, autoTarget);
  }

  // Prompt row
  let text: string | null = null;
  let dot: string | undefined;
  const buttons: PromptButton[] = [];
  const nameMe = myTurn && (pend?.kind === 'roulette' || pend?.kind === 'colour') && pend.seat === me;
  const iAmOut = me !== null && !!v.out[me];
  if (playing) {
    if (iAmOut) {
      text = "You're out this round";
    } else if (myTurn) {
      text = nameMe ? (pend?.kind === 'colour' ? 'Pick a colour' : 'Name a colour') : 'Your turn';
      if (canDraw) buttons.push({ label: v.stack > 0 ? `Draw ${v.stack}` : 'Draw', onClick: () => act({ t: 'draw' }) });
      if (pend?.kind === 'drawn' && pend.seat === me && !v.config.forcePlay) buttons.push({ label: 'Keep', onClick: () => act({ t: 'keep' }) });
    } else {
      text = pend?.kind === 'roulette' ? `${names[pend.seat]} is naming a colour` : pend?.kind === 'colour' ? `${names[pend.seat]} is picking a colour` : `${names[v.turn]}'s turn`;
      dot = hue(v.turn);
    }
    if (v.canCall) buttons.unshift({ label: 'Kalesh!', primary: true, pulse: true, onClick: () => act({ t: 'kalesh' }) });
    // Missed turns mark you away and a bot plays for you; one tap takes the seat back.
    if (me !== null && v.away[me]) {
      text = "You're away";
      dot = undefined;
      buttons.unshift({ label: "I'm back", primary: true, pulse: true, onClick: () => act({ t: 'back' }) });
    }
  }
  const left = playing && v.deadline !== null ? Math.max(0, v.deadline - now) : null;

  const lastLine = log[log.length - 1] ?? '';
  const actor = names.reduce((best, nm, i) => ((lastLine.startsWith(`${nm} `) || lastLine.startsWith(`${nm}:`)) && (best < 0 || nm.length > names[best].length) ? i : best), -1);
  const players = seats.map((_, i) => ({ name: names[i], hue: hue(i), score: v.scores[i] ?? 0 }));
  const mode = L.mode;
  const tb = L.topBar;
  const phone = mode !== 'desktop';
  const bh = mode === 'portrait' ? 40 : tb.h;
  const lm = L.lastMove;
  const lmFont = mode === 'desktop' ? 14 : 12;
  const over = v.phase === 'round_over' || v.phase === 'game_over';
  const result = p.lastRound ?? null;
  const title = describe(v.phase === 'game_over' ? { e: 'game_over', winners: v.winners } : { e: 'round_over', winners: result?.winners ?? v.winners, points: [], scores: [] }, names) ?? '';

  return (
    <div data-side={side} style={{ position: 'fixed', inset: 0, overflow: 'clip', background: t.rootBg, fontFamily: 'Inter, system-ui, sans-serif' }}>
      <style>{CSS}</style>
      <div ref={stage} style={{ position: 'absolute', left: (vw - L.stage.w * L.scale) / 2, top: (vh - L.stage.h * L.scale) / 2, width: L.stage.w, height: L.stage.h, transform: `scale(${L.scale})`, transformOrigin: '0 0' }}>
        <Scene style={settings.style} theme={theme} mode={mode} w={L.stage.w} h={L.stage.h} />
        <div data-fx="shaker" style={{ position: 'absolute', inset: 0 }}>
          <TableFrame style={settings.style} theme={theme} mode={mode} box={L.table} />
          <Piles layout={L} t={t} style={settings.style} theme={theme} faces={settings.faces} tops={tops} colour={v.colour} direction={v.direction}
            deckCount={v.deckCount} stack={v.stack} canDraw={canDraw} onDraw={() => act({ t: 'draw' })} arrival={arrival} moving={playing} side={side} deckBack={v.deckBack ?? null} />
        </div>
        {others.map((seat, i) => {
          const s = seats[seat];
          const catchable = playing && v.config.missedCall !== 'auto_draw2' && me !== null && v.catchable.includes(seat);
          return (
            <Seat key={seat} spot={L.seats[i]} t={t} look={t.avatar(hue(seat), seat)} style={settings.style} theme={theme} faces={settings.faces} mode={mode}
              info={{ seat, name: s.name, hue: hue(seat), count: v.counts[seat] ?? null, turn: playing && v.turn === seat, away: v.away[seat] ?? s.away, connected: s.connected, out: !!v.out[seat], backs: v.backs?.[seat] ?? null, side,
                called: v.called[seat] ?? false, catchable, expression: faceAt(seat, marks, Date.now(), { away: v.away[seat] ?? s.away, count: v.counts[seat] ?? null }) }}
              onCatch={catchable ? () => act({ t: 'catch', target: seat }) : undefined} onThrow={p.onReact ? () => setAim(seat) : undefined} />
          );
        })}
        {lastLine && (
          <div style={{ position: 'absolute', top: lm.y, height: lm.h, ...(mode === 'portrait' ? { left: lm.x + lm.w / 2, transform: 'translateX(-50%)', maxWidth: lm.w + 40 } : { left: lm.x, maxWidth: mode === 'desktop' ? 420 : 260 }),
            display: 'flex', alignItems: 'center', gap: 8, padding: `0 ${mode === 'desktop' ? 16 : 12}px`, boxSizing: 'border-box', borderRadius: t.btnR, background: t.pillBg, boxShadow: t.pillShadow,
            color: t.pillFg, border: `${t.pillBw} solid ${t.pillBorder}`, font: `500 ${lmFont}px Inter, system-ui, sans-serif`, whiteSpace: 'nowrap' }}>
            <span aria-hidden="true" style={{ width: mode === 'desktop' ? 10 : 8, height: mode === 'desktop' ? 10 : 8, borderRadius: '50%', background: actor >= 0 ? hue(actor) : t.ring, flex: 'none' }} />
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{lastLine}</span>
          </div>
        )}
        {playing && <Prompt t={t} box={L.prompt} mode={mode} text={text} dot={dot} left={left} total={v.config.turnSeconds * 1000} buttons={buttons} />}
        {me !== null && <Hand cards={hand} legal={v.legal} layout={L} style={settings.style} theme={theme} faces={settings.faces} glow={t.glow} hints={hints} myTurn={myTurn} onPlay={play} side={side} />}
        {fx}
        <div style={{ position: 'absolute', left: tb.x, top: tb.y, width: tb.w, height: tb.h, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Wordmark t={t} style={settings.style} size={mode === 'desktop' ? 34 : mode === 'portrait' ? 30 : 26} />
          <div style={{ display: 'flex', gap: 8 }}>
            {p.onReact && (
              <button type="button" aria-label="React" aria-expanded={stickers} onClick={() => setStickers(!stickers)} style={phone ? { ...pill(t, bh), width: bh, padding: 0 } : pill(t, bh)}>
                {phone ? <Icon name="chat" colour={t.pillFg} /> : <><Icon name="chat" colour={t.pillFg} size={18} />React</>}
              </button>
            )}
            <button type="button" aria-label={phone ? 'Log' : undefined} onClick={() => setLogOpen(true)} style={phone ? { ...pill(t, bh), width: bh, padding: 0 } : pill(t, bh)}>
              {phone ? <Icon name="log" colour={t.pillFg} /> : 'Log'}
            </button>
            <button type="button" aria-label="Hints" aria-pressed={hints} onClick={() => setHints(!hints)} style={phone ? { ...pill(t, bh), width: bh, padding: 0 } : pill(t, bh)}>
              {phone ? <Icon name={hints ? 'hint' : 'nohint'} colour={t.pillFg} /> : <><Icon name={hints ? 'hint' : 'nohint'} colour={t.pillFg} size={18} />Hints</>}
            </button>
            <button type="button" aria-label="Sound" aria-pressed={sound} onClick={() => setSound(!sound)} style={phone ? { ...pill(t, bh), width: bh, padding: 0 } : pill(t, bh)}>
              {phone ? <Icon name={sound ? 'sound' : 'mute'} colour={t.pillFg} /> : <><Icon name={sound ? 'sound' : 'mute'} colour={t.pillFg} size={18} />Sound</>}
            </button>
            <button type="button" onClick={() => setLeaving(true)} style={primary(t, bh, phone ? 14 : 15)}>Leave</button>
          </div>
        </div>
        {nameMe && !over && <ColourPicker t={t} table={L.table} wide={mode !== 'portrait'} side={side} label={pend?.kind === 'colour' ? 'Pick a colour' : 'Name a colour'} onPick={(c) => act({ t: 'name', colour: c })} />}
        {pick?.step === 'colour' && <ColourPicker t={t} table={L.table} wide={mode !== 'portrait'} side={side} onCancel={() => setPick(null)}
          onPick={(c) => { if (pick.card.face === '7') setPick({ ...pick, step: 'target', colour: c }); else send(pick.card, c); }} />}
        {pick?.step === 'target' && me !== null && <TargetPicker t={t} table={L.table} onCancel={() => setPick(null)} onPick={(s) => send(pick.card, pick.colour, s)}
          options={opponentsOf(me).map((s) => ({ seat: s, name: seats[s].name, count: v.counts[s] ?? null, hue: hue(s) }))} />}
        {over && <RoundEnd t={t} layout={L} title={title} players={players} out={v.out} result={result} gameOver={v.phase === 'game_over'} onLeave={p.onLeave} onNextRound={p.onNextRound} onRematch={p.onRematch} />}
        {logOpen && <LogSheet t={t} layout={L} lines={log} players={players} onClose={() => setLogOpen(false)} />}
        {p.onReact && (
          <Reactions t={t} layout={L} me={me} others={others} names={names} phone={phone} stage={stage} reactions={p.reactions} onSend={p.onReact}
            tray={stickers} trayStyle={{ right: L.stage.w - tb.x - tb.w, top: tb.y + bh + 10 }} onTrayClose={() => setStickers(false)} aim={aim} onAim={setAim}
            onHit={(seat, item) => setMarks((m) => ({ ...m, [seat]: { face: item === 2 ? 'grin' : 'shock', until: Date.now() + 1800 } }))} />
        )}
        {leaving && (
          <Panel t={t} label="Leave game?" modal style={{ left: L.stage.w / 2 - 150, top: L.table.y + L.table.h / 2 - 70, width: 300, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, zIndex: 40 }}>
            <div style={{ font: '700 17px Inter, system-ui, sans-serif' }}>Leave game?</div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" autoFocus onClick={() => setLeaving(false)} style={pill(t, 42, 15)}>Stay</button>
              <button type="button" onClick={p.onLeave} style={primary(t, 42, 15)}>Leave</button>
            </div>
            {p.onEnd && <button type="button" onClick={p.onEnd} style={{ ...pill(t, 38, 14), border: 0, background: 'transparent', textDecoration: 'underline' }}>End room for everyone</button>}
          </Panel>
        )}
      </div>
    </div>
  );
}
