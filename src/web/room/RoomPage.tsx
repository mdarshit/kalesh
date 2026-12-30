// /r/CODE: asks for a name only when none is saved, joins (or takes back your seat), then shows the lobby or the table.
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { cleanName, NAME_MAX } from '../../shared/names.ts';
import type { HostOp } from '../../shared/protocol.ts';
import { Field, ERROR_TEXT, saveName, savedName } from '../home/Home.tsx';
import { navigate } from '../hooks.ts';
import { savedToken } from '../net/socket.ts';
import { useRoom } from '../net/store.ts';
import { STYLES } from '../styles/tokens.ts';
import { savedStyle } from '../styles/lastStyle.ts';
import { useTheme } from '../styles/theme.ts';
import { TableScreen } from '../table/TableScreen.tsx';
import { panelStyle, pill, primary, Wordmark } from '../ui.tsx';
import { Lobby } from '../lobby/Lobby.tsx';

/** The page around the name prompt and room messages, dressed like the home in the last room's style. */
function Shell({ children }: { children: ReactNode }) {
  const [style] = useState(savedStyle);
  const t = STYLES[style][useTheme()];
  return (
    <main style={{ minHeight: '100%', background: t.rootBg, color: t.nameFg, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 16px', gap: 24 }}>
      <Wordmark t={t} style={style} size={44} />
      <div style={{ ...panelStyle(t), width: '100%', maxWidth: 400, display: 'flex', flexDirection: 'column', gap: 18, padding: 22 }}>{children}</div>
    </main>
  );
}

const CLOSED_TEXT = { ended: 'The room was ended', removed: 'You were removed from the room', expired: 'The room closed' } as const;

export function RoomPage({ code }: { code: string }) {
  const [style] = useState(savedStyle);
  const t = STYLES[style][useTheme()];
  const r = useRoom();
  const { room, view, store, error, closed } = r;
  const [name, setName] = useState(savedName);
  const [ready, setReady] = useState(() => !!cleanName(savedName()) || !!savedToken(code));
  const sent = useRef<string | null>(null);
  const here = room?.code === code;

  useEffect(() => {
    if (!ready || here || sent.current === code) return;
    sent.current = code;
    const nm = cleanName(name) ?? savedName();
    const token = savedToken(code);
    store.clearError();
    store.send(token ? { m: 'join', code, name: nm, token } : { m: 'join', code, name: nm });
  }, [ready, here, code, name, store]);

  const leave = () => { store.leave(); navigate('/'); };

  if (closed) {
    return <Shell><div style={{ font: '700 18px Inter, system-ui, sans-serif' }}>{CLOSED_TEXT[closed]}</div>
      <button type="button" onClick={() => { store.reset(); navigate('/'); }} style={primary(t, 48, 16)}>Home</button></Shell>;
  }
  if (!here && error && error !== 'slow_down') {
    return <Shell><div role="alert" style={{ font: '700 18px Inter, system-ui, sans-serif' }}>{ERROR_TEXT[error] ?? 'Could not join'}</div>
      <button type="button" onClick={() => { store.clearError(); navigate('/'); }} style={primary(t, 48, 16)}>Home</button></Shell>;
  }
  if (!ready) {
    const clean = cleanName(name);
    return (
      <Shell>
        <form onSubmit={(e) => { e.preventDefault(); if (clean) { saveName(clean); setReady(true); } }} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ font: '800 22px Inter, system-ui, sans-serif' }}>Room {code}</div>
          <Field id="name" label="Your name" value={name} onChange={setName} t={t} max={NAME_MAX * 2} />
          <button type="submit" disabled={!clean} style={{ ...primary(t, 50, 17), width: '100%', opacity: clean ? 1 : 0.5 }}>Join</button>
        </form>
      </Shell>
    );
  }
  if (!here || !room) return <Shell><div role="status" style={{ font: '600 16px Inter, system-ui, sans-serif' }}>Joining {code}…</div>
    <button type="button" onClick={() => navigate('/')} style={pill(t, 44, 15)}>Home</button></Shell>;
  const host = room.you !== null && room.you === room.host;
  const op = (o: HostOp) => store.send({ m: 'host', op: o });
  if (room.stage === 'lobby' || !view) {
    return (
      <Lobby code={room.code} seats={room.seats} you={room.you} host={room.host} watchers={room.watchers} settings={room.settings} locked={room.locked} canEdit={host}
        onSettings={(settings) => op({ op: 'settings', settings })} onAddBot={(level) => op({ op: 'add_bot', level })} onRemove={(seat) => op({ op: 'remove', seat })}
        onMakeHost={(seat) => op({ op: 'make_host', seat })} onLock={(locked) => op({ op: 'lock', locked })} onStart={host ? () => op({ op: 'start' }) : undefined}
        onEnd={host ? () => op({ op: 'end' }) : undefined} onBack={leave} shareUrl={`${location.origin}/r/${room.code}`} />
    );
  }
  return (
    <TableScreen view={view} seats={room.seats} settings={room.settings} log={r.log} events={r.events} lastRound={r.lastRound}
      onAction={(action) => store.send({ m: 'act', action })} onLeave={leave}
      onNextRound={host ? () => store.send({ m: 'host', op: { op: 'next_round' } }) : undefined}
      onRematch={host ? () => store.send({ m: 'host', op: { op: 'rematch' } }) : undefined}
      onReact={(r) => store.send({ m: 'react', ...r })} reactions={r.reactions} onEnd={host ? () => op({ op: 'end' }) : undefined} />
  );
}
