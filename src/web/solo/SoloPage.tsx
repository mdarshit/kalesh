// Solo vs bots: the Create room screen (you and your bots, rules, style), then the table. A saved game resumes straight away.
import { useEffect, useReducer, useRef, useState } from 'react';
import type { BotLevel, GameEvent } from '../../game/types.ts';
import { BOT_NAMES } from '../../shared/names.ts';
import { BOT_LEVELS, DEFAULT_SETTINGS, MAX_SEATS, STYLE_IDS } from '../../shared/protocol.ts';
import type { RoomSettings, StyleId } from '../../shared/protocol.ts';
import { DEFAULT_CONFIG } from '../../game/types.ts';
import { navigate, useStored } from '../hooks.ts';
import { savedName } from '../home/Home.tsx';
import { Lobby } from '../lobby/Lobby.tsx';
import { TableScreen } from '../table/TableScreen.tsx';
import { clearSoloGame, createSoloGame, resumeSoloGame } from './solo.ts';
import type { SoloDeps, SoloGame } from './solo.ts';
import type { Reaction } from '../net/store.ts';

const DEV_PAGES = import.meta.env.DEV || import.meta.env.VITE_DEV_PAGES === '1';

function deps(): SoloDeps {
  // Test builds may speed the bots up with ?speed=0.3; real builds always play at server speed.
  const speed = DEV_PAGES ? Number(new URLSearchParams(location.search).get('speed')) || 1 : 1;
  return {
    now: () => Date.now(),
    schedule: { at: (when, fn) => { const t = setTimeout(() => fn(Date.now()), Math.max(0, when - Date.now())); return () => clearTimeout(t); } },
    storage: localStorage,
    delayScale: speed,
  };
}

function SoloTable({ game, onLeave }: { game: SoloGame; onLeave(): void }) {
  const [, bump] = useReducer((x: number) => x + 1, 0);
  const [events, setEvents] = useState<GameEvent[]>([]);
  useEffect(() => game.subscribe((evs) => { setEvents(evs); bump(); }), [game]);
  // Stickers and throws stay on this screen: the bots do not mind.
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const nextId = useRef(1);
  return (
    <TableScreen view={game.view()} seats={game.seats} settings={game.settings} log={game.log()} events={events} lastRound={game.lastRound()}
      onAction={(a) => { game.act(a); }} onLeave={onLeave} onNextRound={() => game.nextRound()} onRematch={() => game.rematch()}
      reactions={reactions} onReact={(r) => setReactions((l) => [...l.slice(-20), { id: nextId.current++, from: 0, ...r }])} />
  );
}

interface SoloSetup { bots: BotLevel[]; settings: RoomSettings }
const SETUP_KEY = 'kalesh.solo.setup';
const DEFAULT_SETUP: SoloSetup = { bots: ['normal', 'normal', 'normal'], settings: DEFAULT_SETTINGS };

function cleanSetup(v: unknown): SoloSetup {
  const o = (v ?? {}) as Partial<SoloSetup>;
  const bots = Array.isArray(o.bots) ? o.bots.filter((b): b is BotLevel => BOT_LEVELS.includes(b)).slice(0, MAX_SEATS - 1) : DEFAULT_SETUP.bots;
  const st = (o.settings ?? {}) as Partial<RoomSettings>;
  const settings: RoomSettings = {
    style: STYLE_IDS.includes(st.style as StyleId) ? (st.style as StyleId) : DEFAULT_SETTINGS.style,
    faces: st.faces === 'mono' ? 'mono' : 'colour',
    config: { ...DEFAULT_CONFIG, ...(st.config ?? {}) },
  };
  return { bots, settings };
}

/** Solo uses the same Create room screen: you and your bots, the rules and the style. */
function Setup({ onStart }: { onStart(s: SoloSetup): void }) {
  const [raw, setRaw] = useStored<SoloSetup>(SETUP_KEY, DEFAULT_SETUP);
  const setup = cleanSetup(raw);
  const set = (next: SoloSetup) => setRaw(next);
  const seats = [
    { name: 'You', kind: 'human' as const, level: null, connected: true },
    ...setup.bots.map((level, i) => ({ name: BOT_NAMES[i] ?? `Bot ${i + 1}`, kind: 'bot' as const, level, connected: true })),
  ];
  return (
    <Lobby code={null} seats={seats} you={0} host={0} watchers={[]} settings={setup.settings} locked={null} canEdit
      onSettings={(settings) => set({ ...setup, settings })}
      onAddBot={(level) => { if (setup.bots.length < MAX_SEATS - 1) set({ ...setup, bots: [...setup.bots, level] }); }}
      onRemove={(seat) => set({ ...setup, bots: setup.bots.filter((_, j) => j !== seat - 1) })}
      onStart={() => onStart(setup)} onBack={() => navigate('/')} />
  );
}

export default function SoloPage() {
  const [game, setGame] = useState<SoloGame | null | undefined>(undefined);
  const once = useRef(false);
  useEffect(() => {
    if (once.current) return;
    once.current = true;
    setGame(resumeSoloGame(deps()));
  }, []);
  useEffect(() => (game ? () => game.close() : undefined), [game]);
  if (game === undefined) return null;
  if (game === null) return <Setup onStart={(o) => setGame(createSoloGame({ name: savedName() || 'You', bots: o.bots, settings: o.settings }, deps()))} />;
  return <SoloTable game={game} onLeave={() => { clearSoloGame(); setGame(null); navigate('/'); }} />;
}
