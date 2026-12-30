// The log of moves with the scores at the top.
import { useEffect, useRef } from 'react';
import type { StyleTokens } from '../styles/tokens.ts';
import { Icon, Panel } from '../ui.tsx';
import type { Layout } from './layout.ts';

export function LogSheet({ t, layout, lines, players, onClose }: {
  t: StyleTokens; layout: Layout; lines: string[]; players: { name: string; hue: string; score: number }[]; onClose(): void;
}) {
  const end = useRef<HTMLLIElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [lines.length]);
  const { mode, stage } = layout;
  const box = mode === 'desktop' ? { left: stage.w - 28 - 380, top: 80, width: 380, height: stage.h - 108 }
    : mode === 'portrait' ? { left: 12, top: 104, width: stage.w - 24, height: stage.h - 124 }
    : { left: stage.w - 44 - 340, top: 58, width: 340, height: stage.h - 70 };
  return (
    <Panel t={t} label="Log" modal style={{ ...box, display: 'flex', flexDirection: 'column', gap: 12, padding: 0, overflow: 'hidden', zIndex: 30 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 14px 0 18px' }}>
        <span style={{ font: '700 18px Inter, system-ui, sans-serif' }}>Log</span>
        <button type="button" aria-label="Close" onClick={onClose} autoFocus style={{ width: 36, height: 36, borderRadius: '50%', border: 0, background: 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="x" colour={t.nameFg} size={20} />
        </button>
      </div>
      <table style={{ margin: '0 18px', borderCollapse: 'collapse', font: '500 14px Inter, system-ui, sans-serif' }}>
        <tbody>
          {players.map((p, i) => (
            <tr key={i}>
              <td style={{ padding: '3px 0', width: 18 }}><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: p.hue }} /></td>
              <td style={{ padding: '3px 0', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</td>
              <td style={{ padding: '3px 0', textAlign: 'right', fontWeight: 700 }}>{p.score}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <ol style={{ listStyle: 'none', margin: 0, padding: '10px 18px 16px', overflowY: 'auto', flex: 1, borderTop: '1px solid rgba(128,128,128,0.3)', font: '400 14px/1.5 Inter, system-ui, sans-serif' }}>
        {lines.map((l, i) => <li key={i} ref={i === lines.length - 1 ? end : undefined}>{l}</li>)}
      </ol>
    </Panel>
  );
}
