// Style: card faces and the room style. Each tile is the whole room in miniature (its art, its table and two of its
// cards); the big table next to the panel shows the chosen style at full size.
import { memo, useLayoutEffect, useRef, useState } from 'react';
import type { Faces, StyleId } from '../../shared/protocol.ts';
import { STYLE_IDS } from '../../shared/protocol.ts';
import { Card as CardArt } from '../cards/Card.tsx';
import { Scene } from '../styles/scenes.tsx';
import { TableFrame } from '../styles/Table.tsx';
import { STYLE_NAMES } from '../styles/tokens.ts';
import type { StyleTokens, Theme } from '../styles/tokens.ts';
import { Icon } from '../ui.tsx';
import { Group, Label, Seg } from './parts.tsx';

const GAP = 12;
const TABLE = { x: 210, y: 196, w: 1020, h: 420 };

const Tile = memo(function Tile({ style, theme, faces, w, chosen, ring, check, checkFg, disabled, onPick }: {
  style: StyleId; theme: Theme; faces: Faces; w: number; chosen: boolean; ring: string; check: string; checkFg: string; disabled: boolean; onPick(): void;
}) {
  const s = w / 1440, h = Math.round(900 * s);
  const cw = Math.max(14, Math.round(w * 0.15));
  const cy = (TABLE.y + TABLE.h / 2) * s - cw * 0.75;
  return (
    <button type="button" role="radio" aria-checked={chosen} aria-label={STYLE_NAMES[style]} disabled={disabled && !chosen} onClick={() => { if (!disabled) onPick(); }}
      style={{ all: 'unset', width: w, cursor: disabled ? 'default' : 'pointer', opacity: disabled && !chosen ? 0.7 : 1, display: 'block' }}>
      <div style={{ position: 'relative', width: w, height: h, borderRadius: 12, boxShadow: chosen ? `0 0 0 3px ${ring}` : 'none' }}>
        <div style={{ position: 'absolute', inset: 0, borderRadius: 12, overflow: 'hidden', boxShadow: 'inset 0 0 0 1px rgba(128,128,128,0.35)' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: 1440, height: 900, transform: `scale(${s})`, transformOrigin: '0 0' }}>
            <Scene style={style} theme={theme} mode="desktop" w={1440} h={900} />
            <TableFrame style={style} theme={theme} mode="desktop" box={TABLE} />
          </div>
          <div style={{ position: 'absolute', left: w / 2 - cw * 1.05, top: cy, transform: 'rotate(-8deg)' }}><CardArt style={style} theme={theme} faces={faces} colour={null} face="back" width={cw} /></div>
          <div style={{ position: 'absolute', left: w / 2 + cw * 0.05, top: cy, transform: 'rotate(7deg)' }}><CardArt style={style} theme={theme} faces={faces} colour="red" face="7" width={cw} /></div>
        </div>
        {chosen && (
          <span style={{ position: 'absolute', right: -7, top: -7, width: 24, height: 24, borderRadius: '50%', background: check, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 6px rgba(0,0,0,0.3)' }}>
            <Icon name="check" colour={checkFg} size={16} />
          </span>
        )}
      </div>
      <div style={{ marginTop: 6, textAlign: 'center', font: `${chosen ? 700 : 500} 13px Inter, system-ui, sans-serif`, whiteSpace: 'nowrap', opacity: chosen ? 1 : 0.85 }}>{STYLE_NAMES[style]}</div>
    </button>
  );
});

export function StyleTab({ t, theme, style, faces, canEdit, cols = 3, onChange }: {
  t: StyleTokens; theme: Theme; style: StyleId; faces: Faces; canEdit: boolean; cols?: number; onChange(style: StyleId, faces: Faces): void;
}) {
  const grid = useRef<HTMLDivElement>(null);
  const [gw, setGw] = useState(0);
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    const measure = () => setGw(el.clientWidth);
    measure();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, []);
  const w = gw ? Math.floor((gw - 8 - GAP * (cols - 1)) / cols) : 0;
  return (
    <div>
      <Group t={t} title="Cards">
        <Seg t={t} label="Cards" disabled={!canEdit} value={faces} onChange={(f) => onChange(style, f)} options={[{ value: 'colour', text: 'Colourful' }, { value: 'mono', text: 'Neon' }]} />
      </Group>
      <Label t={t} id="room-style">Room</Label>
      <div ref={grid} role="radiogroup" aria-labelledby="room-style" style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: `14px ${GAP}px`, padding: '6px 4px 4px' }}>
        {w > 0 && STYLE_IDS.map((id) => (
          <Tile key={id} style={id} theme={theme} faces={faces} w={w} chosen={id === style} ring={t.promptBg} check={t.promptBg} checkFg={t.promptFg} disabled={!canEdit} onPick={() => onChange(id, faces)} />
        ))}
      </div>
    </div>
  );
}
