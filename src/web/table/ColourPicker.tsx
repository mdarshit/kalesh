// Four big colour tiles: a wild card's colour, the colour named for a Colour Roulette (B4, no cancel), or the colour
// of a wild a Flip turned up (A5, no cancel). On the dark side of Two Sides the tiles are pink, teal, orange, purple.
import type { Colour, Side } from '../../game/types.ts';
import { COLOURS } from '../../game/types.ts';
import type { StyleTokens } from '../styles/tokens.ts';
import { edgeOf, solidOf } from './sides.ts';
import { Icon, Panel } from '../ui.tsx';
import type { Box } from './layout.ts';
import { colourName } from './words.ts';

export function ColourPicker({ t, table, wide, label = 'Pick a colour', onPick, onCancel, side = 'light' }: {
  t: StyleTokens; table: Box; wide: boolean; label?: string; onPick(c: Colour): void; onCancel?: () => void; side?: Side;
}) {
  const tile = wide ? 112 : 92;
  const cols = wide ? 4 : 2;
  const w = cols * tile + (cols - 1) * 12 + 32;
  const h = (4 / cols) * tile + (4 / cols - 1) * 12 + 32;
  return (
    <Panel t={t} label={label} modal style={{ left: table.x + table.w / 2 - w / 2, top: table.y + table.h / 2 - h / 2, width: w, display: 'grid', gridTemplateColumns: `repeat(${cols}, ${tile}px)`, gap: 12 }}>
      {COLOURS.map((c) => (
        <button key={c} type="button" onClick={() => onPick(c)} autoFocus={c === 'red'} style={{
          width: tile, height: tile, borderRadius: 18, border: `3px solid ${edgeOf(c, side)}`, background: solidOf(c, side), color: '#FFFFFF',
          font: '700 17px Inter, system-ui, sans-serif', textShadow: '0 1px 2px rgba(0,0,0,0.45)', cursor: 'pointer', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: 12,
        }}>{colourName(c, side)}</button>
      ))}
      {onCancel && <button type="button" aria-label="Cancel" onClick={onCancel} style={{
        position: 'absolute', right: -14, top: -14, width: 36, height: 36, borderRadius: '50%', border: 0, background: t.leaveBg, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}><Icon name="x" colour={t.leaveFg} size={18} /></button>}
    </Panel>
  );
}
