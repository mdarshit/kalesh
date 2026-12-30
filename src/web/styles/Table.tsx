// The table: the style's surface and its inner trim, as in the room mockups.
import { memo } from 'react';
import type { StyleId } from '../../shared/protocol.ts';
import type { Box, Mode } from '../table/layout.ts';
import { cssToStyle, phoneRadii } from './css.ts';
import { STYLES } from './tokens.ts';
import type { Theme } from './tokens.ts';

// Warli's trim of small triangles is drawn for the table's real size (design/tools/gen_phone.py warli_inner_sized).
function warliInner(col: string, W: number, H: number): string {
  const tri: string[] = [];
  for (let x = 40; x < W - 58; x += 18) {
    tri.push(`<polygon points="${x},12 ${x + 9},23 ${x + 18},12" fill="${col}"></polygon>`, `<polygon points="${x},${H - 12} ${x + 9},${H - 23} ${x + 18},${H - 12}" fill="${col}"></polygon>`);
  }
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="position: absolute; left: 0; top: 0; opacity: 0.7">${tri.join('')}</svg>`
    + `<div style="position: absolute; inset: 32px 16px; border-radius: 18px; border: 2px dashed ${col}; opacity: 0.55"></div>`;
}

export const TableFrame = memo(function TableFrame({ style, theme, mode, box }: { style: StyleId; theme: Theme; mode: Mode; box: Box }) {
  const t = STYLES[style][theme];
  const phone = mode !== 'desktop';
  const surface = phone ? phoneRadii(t.tableStyle) : t.tableStyle;
  let inner = phone ? phoneRadii(t.tableInner) : t.tableInner;
  if (style === 'warli' && phone) inner = warliInner(theme === 'dark' ? '#F5EADB' : '#9C4A2E', Math.round(box.w - 6), Math.round(box.h - 6));
  return (
    <div aria-hidden="true" style={{ position: 'absolute', left: box.x, top: box.y, width: box.w, height: box.h, boxSizing: 'border-box', ...cssToStyle(surface) }}>
      <div dangerouslySetInnerHTML={{ __html: inner }} />
    </div>
  );
});
