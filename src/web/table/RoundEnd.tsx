// End of a round (or of the game): who won and the points.
import type { StyleTokens } from '../styles/tokens.ts';
import { pill, primary, Panel } from '../ui.tsx';
import type { Layout } from './layout.ts';

export interface RoundResult { winners: number[]; points: number[] }

export function RoundEnd({ t, layout, title, players, out, result, gameOver, onNextRound, onRematch, onLeave }: {
  t: StyleTokens; layout: Layout; title: string; players: { name: string; hue: string; score: number }[]; result: RoundResult | null; gameOver: boolean;
  /** Brutal (B6): players knocked out this round show "Out" for their points. */
  out?: boolean[];
  onNextRound?: () => void; onRematch?: () => void; onLeave(): void;
}) {
  const { table, mode, stage } = layout;
  const w = Math.min(mode === 'desktop' ? 460 : 340, stage.w - 24);
  const font = mode === 'desktop' ? 15 : 14;
  const rowH = players.length > 6 || mode === 'landscape' ? 24 : 30;
  const h = mode === 'desktop' ? 44 : 40;
  const top = mode === 'landscape' ? 8 : Math.max(8, table.y + table.h / 2 - (110 + players.length * rowH) / 2);
  return (
    <Panel t={t} label="Round over" modal style={{ left: stage.w / 2 - w / 2, top, width: w, maxHeight: stage.h - top - 8, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 12, zIndex: 25 }}>
      <div style={{ font: `800 ${mode === 'desktop' ? 22 : 18}px Inter, system-ui, sans-serif`, textAlign: 'center' }}>{title}</div>
      <table style={{ borderCollapse: 'collapse', font: `500 ${font}px Inter, system-ui, sans-serif` }}>
        <thead>
          <tr style={{ opacity: 0.7, fontSize: font - 2 }}>
            <th style={{ textAlign: 'left', fontWeight: 600 }} colSpan={2}><span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>Player</span></th>
            <th style={{ textAlign: 'right', fontWeight: 600 }}>Points</th>
            <th style={{ textAlign: 'right', fontWeight: 600, width: 64 }}>Total</th>
          </tr>
        </thead>
        <tbody>
          {players.map((p, i) => {
            const pts = result?.points[i] ?? 0;
            const won = result?.winners.includes(i) ?? false;
            return (
              <tr key={i} style={{ height: rowH, fontWeight: won ? 800 : 500 }}>
                <td style={{ width: 18 }}><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: p.hue }} /></td>
                <td style={{ maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{p.name}</td>
                <td style={{ textAlign: 'right', opacity: out?.[i] ? 0.7 : 1 }}>{out?.[i] ? 'Out' : pts > 0 ? `+${pts}` : '0'}</td>
                <td style={{ textAlign: 'right', fontWeight: 700 }}>{p.score}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
        <button type="button" onClick={onLeave} style={pill(t, h, font)}>Leave</button>
        {gameOver ? onRematch && <button type="button" onClick={onRematch} style={primary(t, h, font)} autoFocus>Rematch</button>
          : onNextRound && <button type="button" onClick={onNextRound} style={primary(t, h, font)} autoFocus>Next round</button>}
      </div>
    </Panel>
  );
}
