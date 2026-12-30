// Small pieces of the Create room screen, dressed in the room style (design/tools/gen_phone.py seg, label).
import type { CSSProperties, ReactNode } from 'react';
import type { StyleTokens } from '../styles/tokens.ts';

export function rowRadius(t: StyleTokens): string {
  return ['0', '10px', '12px', '14px'].includes(t.btnR) ? t.btnR : '18px';
}
export function rowStyle(t: StyleTokens): CSSProperties {
  return { borderRadius: rowRadius(t), background: t.pillBg, border: `${t.pillBw} solid ${t.pillBorder}`, boxShadow: t.pillShadow, boxSizing: 'border-box' };
}

export function Label({ t, children, id, style }: { t: StyleTokens; children: ReactNode; id?: string; style?: CSSProperties }) {
  return <div id={id} style={{ font: '600 13px Inter, system-ui, sans-serif', color: t.pillFg, opacity: 0.72, margin: '0 0 6px 4px', ...style }}>{children}</div>;
}

export function Seg<T extends string>({ t, label, options, value, onChange, disabled, h = 40, font = 14 }: {
  t: StyleTokens; label: string; options: { value: T; text: string }[]; value: T; onChange(v: T): void; disabled?: boolean; h?: number; font?: number;
}) {
  const r = t.btnR;
  const inner = r === '0' || r === '999px' ? r : `${Math.max(0, parseInt(r, 10) - 4)}px`;
  return (
    <div role="radiogroup" aria-label={label} aria-disabled={disabled || undefined} style={{
      display: 'flex', gap: 2, padding: 4, boxSizing: 'border-box', height: h, borderRadius: r, background: t.pillBg, border: `${t.pillBw} solid ${t.pillBorder}`, boxShadow: t.pillShadow,
    }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} disabled={disabled && !on} onClick={() => { if (!disabled && !on) onChange(o.value); }} style={{
            flex: 1, minWidth: 0, height: h - 8, border: 0, borderRadius: inner, background: on ? t.promptBg : 'transparent', color: on ? t.promptFg : t.pillFg,
            font: `600 ${font}px Inter, system-ui, sans-serif`, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', cursor: disabled ? 'default' : 'pointer', opacity: disabled && !on ? 0.55 : 1,
          }}>{o.text}</button>
        );
      })}
    </div>
  );
}

export function Group({ t, title, children }: { t: StyleTokens; title: string; children: ReactNode }) {
  return <div style={{ marginBottom: 16 }}><Label t={t}>{title}</Label>{children}</div>;
}
