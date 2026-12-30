// Rules: every Config field; the house rules sit behind one row.
import { useState } from 'react';
import type { Config } from '../../game/types.ts';
import type { StyleTokens } from '../styles/tokens.ts';
import { Icon } from '../ui.tsx';
import { scoringOptions, switchDeck } from './decks.ts';
import { Group, rowStyle, Seg } from './parts.tsx';

const ONOFF = [{ value: 'off', text: 'Off' }, { value: 'on', text: 'On' }] as const;
const onoff = (b: boolean) => (b ? 'on' : 'off');

export function RulesTab({ t, config, canEdit, onChange }: { t: StyleTokens; config: Config; canEdit: boolean; onChange(c: Config): void }) {
  const [open, setOpen] = useState(false);
  const set = <K extends keyof Config>(k: K, v: Config[K]) => onChange({ ...config, [k]: v });
  const house = [config.stacking !== 'off' && 'Stacking', config.sevenZero && '7-0', config.jumpIn && 'Jump-in', config.drawRule !== 'one' && 'Draw until playable',
    config.forcePlay && 'Force play', config.olderStart && config.deck !== 'twosides' && 'Older start'].filter(Boolean) as string[];
  const d = !canEdit;
  const brutal = config.deck === 'brutal';
  const two = config.deck === 'twosides';
  return (
    <div>
      <Group t={t} title="Deck">
        <Seg t={t} label="Deck" disabled={d} value={config.deck} onChange={(v) => onChange(switchDeck(config, v))}
          options={[{ value: 'classic', text: 'Classic' }, { value: 'twosides', text: 'Two Sides' }, { value: 'brutal', text: 'Brutal' }]} />
      </Group>
      <Group t={t} title="Scoring">
        <Seg t={t} label="Scoring" disabled={d} value={config.scoring} onChange={(v) => set('scoring', v)} options={scoringOptions(config.deck)} />
      </Group>
      {brutal && (
        <Group t={t} title="Out at (cards in hand)">
          <Seg t={t} label="Out at" disabled={d} value={String(config.mercy)} onChange={(v) => set('mercy', Number(v) as Config['mercy'])}
            options={[{ value: '20', text: '20' }, { value: '25', text: '25' }, { value: '30', text: '30' }]} />
        </Group>
      )}
      <Group t={t} title="Turn timer">
        <Seg t={t} label="Turn timer" disabled={d} value={String(config.turnSeconds)} onChange={(v) => set('turnSeconds', Number(v) as Config['turnSeconds'])}
          options={[{ value: '0', text: 'Off' }, { value: '15', text: '15 s' }, { value: '30', text: '30 s' }, { value: '60', text: '60 s' }]} />
      </Group>
      <Group t={t} title="Forgot to call Kalesh!">
        <Seg t={t} label="Forgot to call Kalesh!" disabled={d} value={config.missedCall} onChange={(v) => set('missedCall', v)}
          options={[{ value: 'auto_draw2', text: 'Draw 2 at once' }, { value: 'others_catch', text: 'Others catch' }]} />
      </Group>
      <Group t={t} title="Catch grace (3 extra seconds)">
        <Seg t={t} label="Catch grace" disabled={d} value={onoff(config.catchGrace)} onChange={(v) => set('catchGrace', v === 'on')} options={[...ONOFF]} />
      </Group>
      <Group t={t} title="Privacy mode (hide card counts)">
        <Seg t={t} label="Privacy mode" disabled={d} value={onoff(!!config.hideCounts)} onChange={(v) => set('hideCounts', v === 'on')} options={[...ONOFF]} />
      </Group>
      {/* Brutal plays by its own fixed rules (B1, B5, T4): no house rules. */}
      {!brutal && <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} style={{
        ...rowStyle(t), width: '100%', height: 54, padding: '0 12px 0 16px', color: t.pillFg, font: '600 15px Inter, system-ui, sans-serif', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer',
      }}>
        <span style={{ flex: 1, textAlign: 'left' }}>House rules</span>
        <span style={{ font: '600 13px Inter, system-ui, sans-serif', opacity: 0.72, maxWidth: 170, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{house.length ? house.join(', ') : 'Off'}</span>
        <span style={{ display: 'flex', transform: open ? 'rotate(90deg)' : 'none' }}><Icon name="chev" colour={t.pillFg} size={18} /></span>
      </button>}
      {open && !brutal && (
        <div style={{ marginTop: 16 }}>
          <Group t={t} title="Stacking">
            <Seg t={t} label="Stacking" disabled={d} value={config.stacking} onChange={(v) => set('stacking', v)}
              options={[{ value: 'off', text: 'Off' }, { value: 'same_card', text: 'Same card' }, { value: 'higher', text: 'Same or higher' }]} />
          </Group>
          <Group t={t} title={two ? '7-0 (7 swaps; Two Sides has no 0s)' : '7-0 (7 swaps, 0 passes hands)'}>
            <Seg t={t} label="7-0" disabled={d} value={onoff(config.sevenZero)} onChange={(v) => set('sevenZero', v === 'on')} options={[...ONOFF]} />
          </Group>
          <Group t={t} title="Jump-in">
            <Seg t={t} label="Jump-in" disabled={d} value={onoff(config.jumpIn)} onChange={(v) => set('jumpIn', v === 'on')} options={[...ONOFF]} />
          </Group>
          <Group t={t} title="Draw">
            <Seg t={t} label="Draw" disabled={d} value={config.drawRule} onChange={(v) => set('drawRule', v)}
              options={[{ value: 'one', text: 'Draw 1' }, { value: 'until_playable', text: 'Until playable' }]} />
          </Group>
          <Group t={t} title="Force play">
            <Seg t={t} label="Force play" disabled={d} value={onoff(config.forcePlay)} onChange={(v) => set('forcePlay', v === 'on')} options={[...ONOFF]} />
          </Group>
          {/* Two Sides always starts on a number card (S6). */}
          {!two && <Group t={t} title="Older start rules">
            <Seg t={t} label="Older start rules" disabled={d} value={onoff(config.olderStart)} onChange={(v) => set('olderStart', v === 'on')} options={[...ONOFF]} />
          </Group>}
        </div>
      )}
    </div>
  );
}
