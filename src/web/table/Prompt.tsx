// The prompt row under the table: whose turn it is with the turn clock, and your buttons (Draw, Keep, Kalesh!).
import type { CSSProperties } from 'react';
import type { StyleTokens } from '../styles/tokens.ts';
import { pill, primary } from '../ui.tsx';
import type { Box, Mode } from './layout.ts';

export interface PromptButton { label: string; onClick(): void; primary?: boolean; pulse?: boolean }

export function Prompt({ t, box, mode, text, dot, left, total, buttons }: {
  t: StyleTokens; box: Box; mode: Mode; text: string | null; dot?: string; left: number | null; total: number; buttons: PromptButton[];
}) {
  const h = box.h;
  const font = mode === 'desktop' ? 16 : mode === 'portrait' ? 15 : 14;
  const ring = Math.round(h * 0.68), inner = ring - 8;
  const frac = left === null || total <= 0 ? 0 : Math.max(0, Math.min(1, left / total));
  const warn = left !== null && left <= 5000;
  const ringCol = warn ? '#FF4B4B' : t.promptFg;
  const row: CSSProperties = { position: 'absolute', left: box.x + box.w / 2, top: box.y, height: h, transform: 'translateX(-50%)', display: 'flex', alignItems: 'center', gap: mode === 'desktop' ? 12 : 8, whiteSpace: 'nowrap' };
  return (
    <div style={row}>
      {text !== null && (
        <div role="status" style={{
          display: 'flex', alignItems: 'center', gap: 8, height: h, boxSizing: 'border-box', padding: left !== null ? '0 18px 0 7px' : dot ? '0 18px 0 14px' : '0 18px',
          borderRadius: t.btnR, background: t.promptBg, color: t.promptFg, border: t.promptBorder, font: `600 ${font}px Inter, system-ui, sans-serif`,
        }}>
          {left !== null ? (
            <span aria-hidden="true" style={{ width: ring, height: ring, borderRadius: '50%', background: `conic-gradient(${ringCol} 0 ${Math.round(frac * 100)}%, rgba(128,128,128,0.25) 0)`, display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
              <span style={{ width: inner, height: inner, borderRadius: '50%', background: t.promptBg, display: 'flex', alignItems: 'center', justifyContent: 'center', font: `700 ${inner > 20 ? 11 : 10}px Inter, system-ui, sans-serif`, color: warn ? ringCol : t.promptFg }}>{Math.ceil(left / 1000)}</span>
            </span>
          ) : dot ? <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: '50%', background: dot, flex: 'none' }} /> : null}
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: mode === 'desktop' ? 260 : 150 }}>{text}</span>
        </div>
      )}
      {buttons.map((b) => (
        <button key={b.label} type="button" onClick={b.onClick} className={b.pulse ? 'k-pulse' : undefined} style={b.primary ? primary(t, h, font) : pill(t, h, font)}>{b.label}</button>
      ))}
    </div>
  );
}
