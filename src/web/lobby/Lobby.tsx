// The Create room screen is the room itself: the table in the chosen style with every seat around it and the code in
// the middle; settings sit in a panel at the side (laptop, sideways phone) or below the table (phone).
// Only the host can change things; others see the same screen read-only. Solo games use it too (code null).
import { useEffect, useMemo, useState } from 'react';
import type { BotLevel } from '../../game/types.ts';
import { BOT_LEVELS, MAX_SEATS } from '../../shared/protocol.ts';
import type { RoomSettings } from '../../shared/protocol.ts';
import { useViewport } from '../hooks.ts';
import { phoneRadii } from '../styles/css.ts';
import { saveStyle } from '../styles/lastStyle.ts';
import { seatColours, STYLES } from '../styles/tokens.ts';
import { useTheme } from '../styles/theme.ts';
import { Icon, pill } from '../ui.tsx';
import { lobbyLayout, seatsShown } from './lobbyLayout.ts';
import { LEVEL_NAME, LobbyTable } from './LobbyTable.tsx';
import type { LobbySeat } from './LobbyTable.tsx';
import { Group, Seg } from './parts.tsx';
import { RulesTab } from './RulesTab.tsx';
import { StyleTab } from './StyleTab.tsx';

export type { LobbySeat } from './LobbyTable.tsx';

export interface LobbyProps {
  /** The room code, or null for a solo game. */
  code: string | null;
  seats: LobbySeat[]; you: number | null; host: number; watchers: string[];
  settings: RoomSettings; locked: boolean | null; canEdit: boolean;
  onSettings(s: RoomSettings): void; onAddBot(l: BotLevel): void; onRemove(seat: number): void;
  onMakeHost?: (seat: number) => void; onLock?: (locked: boolean) => void;
  /** Present for whoever may start. */
  onStart?: () => void;
  /** Host only: end the room for everyone. */
  onEnd?: () => void;
  onBack(): void;
  shareUrl?: string;
}
type Tab = 'rules' | 'style';
const TAB_NAME: Record<Tab, string> = { rules: 'Rules', style: 'Style' };

const CSS = `
.k-panel{scrollbar-width:thin;scrollbar-gutter:stable}
.k-panel::-webkit-scrollbar{width:8px}
.k-panel::-webkit-scrollbar-thumb{border-radius:8px;background:rgba(128,128,128,0.45)}
.k-panel::-webkit-scrollbar-track{background:transparent}
@media (hover:hover){.k-seat-btn:hover{box-shadow:0 0 0 3px rgba(128,128,128,0.5)}}
.k-seat-btn:focus-visible{outline:3px solid #4C9DFF;outline-offset:2px}
`;

/** Shares the link where the phone can, else copies it; true when it was copied. */
async function share(url: string): Promise<boolean> {
  try {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { await navigator.share({ title: 'Kalesh', url }); return false; }
    await navigator.clipboard.writeText(url);
    return true;
  } catch {
    return false;
  }
}

const radiusOf = (css: string, fallback: number) => Number(/border-radius: (\d+)px/.exec(css)?.[1] ?? fallback);

export function Lobby(p: LobbyProps) {
  const theme = useTheme();
  const t = STYLES[p.settings.style][theme];
  const seatT = useMemo(() => ({ ...t, seats: [...seatColours(t, theme, p.settings.config.deck)] }), [t, theme, p.settings.config.deck]);
  // The home page dresses in the last room's style.
  useEffect(() => saveStyle(p.settings.style), [p.settings.style]);
  const { w: vw, h: vh } = useViewport();
  const shown = seatsShown(p.seats.length, MAX_SEATS);
  const L = lobbyLayout(vw, vh, shown, { side: radiusOf(t.tableStyle, 210), phone: radiusOf(phoneRadii(t.tableStyle), 116) });
  const [tab, setTab] = useState<Tab>('rules');
  const [copied, setCopied] = useState(false);
  const need = Math.max(0, 2 - p.seats.length);
  const hostName = p.seats[p.host]?.name ?? 'the host';
  const full = p.seats.length >= MAX_SEATS;
  const doShare = p.shareUrl ? () => { void share(p.shareUrl!).then((c) => { if (c) { setCopied(true); setTimeout(() => setCopied(false), 1800); } }); } : undefined;
  const th = L.table.h;
  const codeSize = Math.round(Math.min(64, Math.max(26, th * 0.17), L.table.w / 7));
  const startH = Math.round(Math.min(56, Math.max(38, th * 0.15)));
  const shareH = Math.round(Math.min(38, Math.max(30, th * 0.11)));
  // A short table has no room for three rows: Copy link and Start then share one.
  const tight = L.side && codeSize + shareH + startH + 30 > th - L.avatar * 1.1;

  const start = p.onStart ? (
    <button type="button" disabled={need > 0} onClick={p.onStart} style={{
      ...(L.side ? { minWidth: Math.min(320, L.table.w * (tight ? 0.36 : 0.5)), padding: '0 28px' } : { width: '100%' }), height: L.side ? startH : 54, borderRadius: t.btnR, border: t.promptBorder, background: t.promptBg, color: t.promptFg,
      font: `700 ${L.side ? Math.min(18, Math.round(startH * 0.34)) : 17}px Inter, system-ui, sans-serif`, cursor: need > 0 ? 'default' : 'pointer', opacity: need > 0 ? 0.6 : 1, pointerEvents: 'auto',
    }}>{need > 0 ? `Need ${need} more player` : 'Start game'}</button>
  ) : (
    <div role="status" style={{ height: L.side ? startH : 54, display: 'flex', alignItems: 'center', justifyContent: 'center', font: '600 16px Inter, system-ui, sans-serif', color: t.pillFg, opacity: 0.85 }}>Waiting for {hostName}</div>
  );
  const centre = (
    <>
      {p.code
        ? <h1 aria-label={`Room code ${p.code.split('').join(' ')}`} style={{ margin: `0 -${codeSize * 0.3}px 0 0`, font: `700 ${codeSize}px 'Space Grotesk', system-ui, sans-serif`, letterSpacing: `${codeSize * 0.3}px`, lineHeight: 1, color: t.word, textShadow: t.wordGlow }}>{p.code}</h1>
        : <h1 style={{ margin: 0, font: `800 ${codeSize}px 'Baloo 2', Inter, system-ui, sans-serif`, lineHeight: 1, color: t.word, textShadow: t.wordGlow }}>Solo</h1>}
      {p.watchers.length > 0 && <div style={{ font: '500 13px Inter, system-ui, sans-serif', color: t.pillFg, opacity: 0.8 }}>Next round: {p.watchers.join(', ')}</div>}
      <div style={{ display: 'flex', flexDirection: tight ? 'row' : 'column', alignItems: 'center', gap: 10 }}>
        {doShare && (
          <button type="button" onClick={doShare} style={{ ...pill(t, tight ? startH : shareH, 14), pointerEvents: 'auto' }}>
            <Icon name={copied ? 'check' : 'share'} colour={t.pillFg} size={16} />{copied ? 'Copied' : 'Copy link'}
          </button>
        )}
        {L.side && start}
      </div>
    </>
  );
  const top = (
    <>
      <button type="button" aria-label={p.code ? 'Leave room' : 'Back'} onClick={p.onBack} style={{ ...pill(t, 40), width: 40, padding: 0, flex: 'none' }}><Icon name="back" colour={t.pillFg} /></button>
      <span style={{ ...pill(t, 32, 14), cursor: 'default', gap: 6 }}><b style={{ fontWeight: 700 }}>Players</b><span style={{ opacity: 0.75 }}>{p.seats.length} of {MAX_SEATS}</span></span>
    </>
  );

  const panelBg = t.nameBg;
  const line = t.pillBorder === 'transparent' || t.pillBorder === 'none' ? 'rgba(128,128,128,0.3)' : t.pillBorder;
  return (
    <main style={{ position: 'fixed', inset: 0, overflow: 'hidden', background: t.rootBg, color: t.pillFg, fontFamily: 'Inter, system-ui, sans-serif' }}>
      <style>{CSS}</style>
      <LobbyTable L={L} t={seatT} theme={theme} style={p.settings.style} faces={p.settings.faces} seats={p.seats} shown={shown} you={p.you} host={p.host} canEdit={p.canEdit}
        top={top} centre={centre} onRemove={p.onRemove} onMakeHost={p.onMakeHost} />
      <aside aria-label="Room settings" style={{
        position: 'absolute', left: L.panel.x, top: L.panel.y, width: L.panel.w, height: L.panel.h, display: 'flex', flexDirection: 'column', boxSizing: 'border-box',
        background: panelBg, color: t.nameFg, ...(L.side ? { borderLeft: `1px solid ${line}` } : { borderTop: `1px solid ${line}`, borderRadius: '20px 20px 0 0' }),
      }}>
        <div className="k-panel" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: L.side ? '24px 14px 20px 24px' : '16px 8px 12px 16px' }}>
          {p.canEdit && !full && (
            <Group t={t} title="Add a bot">
              <div style={{ display: 'flex', gap: 8 }}>
                {BOT_LEVELS.map((l) => (
                  <button key={l} type="button" aria-label={`Add ${LEVEL_NAME[l]} bot`} onClick={() => p.onAddBot(l)} style={{ ...pill(t, 44, 15), flex: 1, minWidth: 0, padding: '0 6px' }}>
                    {L.panel.w >= 360 && <Icon name="plus" colour={t.pillFg} size={16} />}{LEVEL_NAME[l]}
                  </button>
                ))}
              </div>
            </Group>
          )}
          {p.locked !== null && p.onLock && (
            <Group t={t} title="New players">
              <Seg t={t} label="New players" disabled={!p.canEdit} value={p.locked ? 'locked' : 'open'} onChange={(v) => p.onLock!(v === 'locked')}
                options={[{ value: 'open', text: 'Allowed' }, { value: 'locked', text: 'Locked' }]} />
            </Group>
          )}
          <div role="tablist" aria-label="Room" style={{ display: 'flex', gap: 2, padding: 4, boxSizing: 'border-box', height: 46, borderRadius: t.btnR, background: t.pillBg, border: `${t.pillBw} solid ${t.pillBorder}`, boxShadow: t.pillShadow, margin: '6px 0 16px' }}>
            {(['rules', 'style'] as Tab[]).map((k) => {
              const on = k === tab;
              const inner = t.btnR === '0' || t.btnR === '999px' ? t.btnR : `${Math.max(0, parseInt(t.btnR, 10) - 4)}px`;
              return (
                <button key={k} type="button" role="tab" aria-selected={on} aria-controls={`tab-${k}`} id={`tabbtn-${k}`} onClick={() => setTab(k)} style={{
                  flex: 1, height: 36, border: 0, borderRadius: inner, background: on ? t.promptBg : 'transparent', color: on ? t.promptFg : t.pillFg, font: '600 15px Inter, system-ui, sans-serif', cursor: 'pointer',
                }}>{TAB_NAME[k]}</button>
              );
            })}
          </div>
          <div role="tabpanel" id={`tab-${tab}`} aria-labelledby={`tabbtn-${tab}`}>
            {tab === 'rules'
              ? <RulesTab t={t} config={p.settings.config} canEdit={p.canEdit} onChange={(config) => p.onSettings({ ...p.settings, config })} />
              : <StyleTab t={t} theme={theme} style={p.settings.style} faces={p.settings.faces} canEdit={p.canEdit} cols={L.panel.w >= 380 ? 3 : 2} onChange={(style, faces) => p.onSettings({ ...p.settings, style, faces })} />}
          </div>
          {p.canEdit && p.onEnd && (
            <button type="button" onClick={() => { if (window.confirm('End the room for everyone?')) p.onEnd!(); }} style={{ ...pill(t, 40, 14), border: 0, background: 'transparent', boxShadow: 'none', textDecoration: 'underline', width: '100%', marginTop: 8 }}>End room</button>
          )}
        </div>
        {!L.side && <div style={{ flex: 'none', padding: '10px 16px calc(14px + env(safe-area-inset-bottom))' }}>{start}</div>}
      </aside>
    </main>
  );
}


