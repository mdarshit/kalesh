// Buttons and panels dressed in the room style's tokens.
import type { CSSProperties, ReactNode, Ref } from 'react';
import type { StyleId } from '../shared/protocol.ts';
import type { StyleTokens } from './styles/tokens.ts';
import { cssToStyle } from './styles/css.ts';
import { wordmarkText } from './styles/lastStyle.ts';

export function pill(t: StyleTokens, h = 44, font = 15): CSSProperties {
  return {
    height: h, padding: `0 ${Math.round(h * 0.4)}px`, borderRadius: t.btnR, border: `${t.pillBw} solid ${t.pillBorder}`, background: t.pillBg,
    boxShadow: t.pillShadow, color: t.pillFg, font: `600 ${font}px Inter, system-ui, sans-serif`, cursor: 'pointer', display: 'inline-flex',
    alignItems: 'center', justifyContent: 'center', gap: 6, whiteSpace: 'nowrap',
  };
}
export function primary(t: StyleTokens, h = 44, font = 15): CSSProperties {
  return { ...pill(t, h, font), border: 0, background: t.leaveBg, color: t.leaveFg, boxShadow: 'none' };
}
export function wordStyle(t: StyleTokens, size: number): CSSProperties {
  return { ...cssToStyle(t.wordFont), fontSize: size, lineHeight: 1, color: t.word, textShadow: t.wordGlow };
}

/** The game's title in the room style: Devanagari in Truck Art. Screen readers always hear "Kalesh". */
export function Wordmark({ t, style, size, titleRef, extra }: { t: StyleTokens; style: StyleId; size: number; titleRef?: Ref<HTMLHeadingElement>; extra?: CSSProperties }) {
  const w = wordmarkText(style);
  return (
    <h1 ref={titleRef} aria-label="Kalesh" style={{ margin: 0, ...wordStyle(t, size), ...extra }}>
      <span aria-hidden="true" lang={w.lang} style={w.scale === 1 ? undefined : { fontSize: `${w.scale}em` }}>{w.text}</span>
    </h1>
  );
}

const ICONS: Record<string, string> = {
  log: '<path d="M8 7 H20 M8 12 H20 M8 17 H16" stroke="C" stroke-width="2" stroke-linecap="round"></path><circle cx="4.5" cy="7" r="1.3" fill="C"></circle><circle cx="4.5" cy="12" r="1.3" fill="C"></circle><circle cx="4.5" cy="17" r="1.3" fill="C"></circle>',
  sound: '<path d="M4 9.5 H7.5 L12 6 V18 L7.5 14.5 H4 Z" fill="C"></path><path d="M15.5 9 A4 4 0 0 1 15.5 15 M18 6.5 A7.5 7.5 0 0 1 18 17.5" fill="none" stroke="C" stroke-width="2" stroke-linecap="round"></path>',
  mute: '<path d="M4 9.5 H7.5 L12 6 V18 L7.5 14.5 H4 Z" fill="C"></path><path d="M15.5 9.5 L20.5 14.5 M20.5 9.5 L15.5 14.5" stroke="C" stroke-width="2" stroke-linecap="round"></path>',
  x: '<path d="M7 7 L17 17 M17 7 L7 17" stroke="C" stroke-width="2.2" stroke-linecap="round"></path>',
  back: '<path d="M15 5 L8 12 L15 19" fill="none" stroke="C" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></path>',
  share: '<path d="M12 3.5 V14 M7.5 8 L12 3.5 L16.5 8" fill="none" stroke="C" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"></path><path d="M8 11 H6.5 A1.5 1.5 0 0 0 5 12.5 V19 A1.5 1.5 0 0 0 6.5 20.5 H17.5 A1.5 1.5 0 0 0 19 19 V12.5 A1.5 1.5 0 0 0 17.5 11 H16" fill="none" stroke="C" stroke-width="2" stroke-linecap="round"></path>',
  plus: '<path d="M12 6 V18 M6 12 H18" stroke="C" stroke-width="2.2" stroke-linecap="round"></path>',
  minus: '<path d="M6 12 H18" stroke="C" stroke-width="2.2" stroke-linecap="round"></path>',
  check: '<path d="M6 12.5 L10 16.5 L18 8" fill="none" stroke="C" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"></path>',
  chat: '<path d="M5 5.5 H19 A1.5 1.5 0 0 1 20.5 7 V15 A1.5 1.5 0 0 1 19 16.5 H11 L6.5 20 V16.5 H5 A1.5 1.5 0 0 1 3.5 15 V7 A1.5 1.5 0 0 1 5 5.5 Z" fill="none" stroke="C" stroke-width="2" stroke-linejoin="round"></path><circle cx="8.5" cy="11" r="1.3" fill="C"></circle><circle cx="12" cy="11" r="1.3" fill="C"></circle><circle cx="15.5" cy="11" r="1.3" fill="C"></circle>',
  hint: '<path d="M9 18 H15 M10 21 H14" stroke="C" stroke-width="2" stroke-linecap="round"></path><path d="M12 3 A6 6 0 0 0 8 13.5 L9.5 15.8 H14.5 L16 13.5 A6 6 0 0 0 12 3 Z" fill="none" stroke="C" stroke-width="2" stroke-linejoin="round"></path>',
  nohint: '<path d="M9 18 H15 M10 21 H14" stroke="C" stroke-width="2" stroke-linecap="round"></path><path d="M12 3 A6 6 0 0 0 8 13.5 L9.5 15.8 H14.5 L16 13.5 A6 6 0 0 0 12 3 Z" fill="none" stroke="C" stroke-width="2" stroke-linejoin="round" opacity="0.55"></path><path d="M4 4 L20 20" stroke="C" stroke-width="2.2" stroke-linecap="round"></path>',
  chev: '<path d="M9 5 L16 12 L9 19" fill="none" stroke="C" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"></path>',
};
export function Icon({ name, colour, size = 20 }: { name: keyof typeof ICONS | string; colour: string; size?: number }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" dangerouslySetInnerHTML={{ __html: (ICONS[name] ?? '').replaceAll('C', colour) }} />;
}

/** A floating panel: the name-pill colours (always solid) with the pill border. */
export function panelStyle(t: StyleTokens): CSSProperties {
  return {
    boxSizing: 'border-box', padding: 16, borderRadius: t.btnR === '999px' ? 24 : t.btnR, background: t.nameBg, color: t.nameFg,
    border: `${t.pillBw === '0px' ? '1px' : t.pillBw} solid ${t.pillBorder === 'transparent' || t.pillBorder === 'none' ? 'rgba(128,128,128,0.35)' : t.pillBorder}`,
    boxShadow: '0 18px 48px rgba(0,0,0,0.35)',
  };
}
export function Panel({ t, label, children, style, modal = false }: { t: StyleTokens; label: string; children: ReactNode; style?: CSSProperties; modal?: boolean }) {
  return (
    <div role="dialog" aria-label={label} aria-modal={modal || undefined} style={{ position: 'absolute', zIndex: 20, ...panelStyle(t), ...style }}>{children}</div>
  );
}
