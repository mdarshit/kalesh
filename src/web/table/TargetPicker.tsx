// Seven-zero rule: pick whose hand to swap with.
import { Avatar } from '../styles/Avatar.tsx';
import type { StyleTokens } from '../styles/tokens.ts';
import { Icon, Panel } from '../ui.tsx';
import type { Box } from './layout.ts';

export function TargetPicker({ t, table, options, onPick, onCancel }: {
  t: StyleTokens; table: Box; options: { seat: number; name: string; count: number | null; hue: string }[]; onPick(seat: number): void; onCancel(): void;
}) {
  const w = Math.min(table.w - 16, 360);
  return (
    <Panel t={t} label="Swap hands with" modal style={{ left: table.x + table.w / 2 - w / 2, top: table.y + 8, width: w, maxHeight: table.h - 16, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ font: '700 16px Inter, system-ui, sans-serif', padding: '0 4px 4px' }}>Swap hands with</div>
      {options.map((o) => (
        <button key={o.seat} type="button" onClick={() => onPick(o.seat)} style={{
          display: 'flex', alignItems: 'center', gap: 10, height: 48, padding: '0 12px', borderRadius: 14, border: `2px solid ${o.hue}`, background: 'transparent', color: t.nameFg,
          font: '600 15px Inter, system-ui, sans-serif', cursor: 'pointer', textAlign: 'left',
        }}>
          <Avatar look={t.avatar(o.hue, o.seat)} size={32} />
          <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.name}</span>
          {o.count !== null && <span>{o.count}</span>}
        </button>
      ))}
      <button type="button" aria-label="Cancel" onClick={onCancel} style={{
        position: 'absolute', right: 10, top: 10, width: 32, height: 32, borderRadius: '50%', border: 0, background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}><Icon name="x" colour={t.nameFg} size={18} /></button>
    </Panel>
  );
}
