// The design tables keep styles as CSS declaration strings; React wants objects.
import type { CSSProperties } from 'react';

const camel = (prop: string) => {
  const vendor = prop.startsWith('-');
  const c = (vendor ? prop.slice(1) : prop).replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());
  return vendor ? c[0].toUpperCase() + c.slice(1) : c;
};

export function cssToStyle(css: string): CSSProperties {
  const parts: string[] = [];
  let depth = 0, start = 0;
  for (let i = 0; i < css.length; i++) {
    const ch = css[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (ch === ';' && depth === 0) { parts.push(css.slice(start, i)); start = i + 1; }
  }
  parts.push(css.slice(start));
  const out: Record<string, string> = {};
  for (const part of parts) {
    const j = part.indexOf(':');
    const prop = j < 0 ? '' : part.slice(0, j).trim();
    if (prop) out[camel(prop)] = part.slice(j + 1).trim();
  }
  return out as CSSProperties;
}

/** Desktop tables use radii up to 210px; on a phone table that would make a circle, so big radii shrink to 0.55. */
export function phoneRadii(css: string): string {
  return css.replace(/border-radius: (\d+)px/g, (m, v: string) => (Number(v) >= 150 ? `border-radius: ${Math.round(Number(v) * 0.55)}px` : m));
}
