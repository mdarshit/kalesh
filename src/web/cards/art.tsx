// Card artwork, copied from design/canvas/Card.dc.html: corner motifs of the Indian trims and the action icons.
// The icons of the Two Sides and Brutal faces (flip and below) are our own; each is point-symmetric about (50, 50),
// with its ink height recorded in ICON_INK (geometry.ts).
import { DISCARD_HAND, FANS } from './fans.ts';
import type { FanCard, FanPaint } from './fans.ts';
import type { Glyph, Motif } from './geometry.ts';

const PETALS = [0, 45, 90, 135, 180, 225, 270, 315];
const KOLAM_DOTS: readonly (readonly [number, number])[] = [[10.3, -24.9], [24.9, -10.3], [24.9, 10.3], [10.3, 24.9], [-10.3, 24.9], [-24.9, 10.3], [-24.9, -10.3], [-10.3, -24.9]];
const PAISLEY = 'M50 96 C26 96 10 80 10 60 C10 40 26 28 40 22 C52 16 56 8 50 2 C64 4 76 14 80 28 C88 46 90 70 78 84 C70 93 60 96 50 96 Z';
const KOLAM_PETAL = 'M0 -6 C 12 -16, 10 -36, 0 -44 C -10 -36, -12 -16, 0 -6 Z';

export function MotifArt({ m }: { m: Motif }) {
  const svg = { width: m.s, height: m.s, 'aria-hidden': true, style: { display: 'block' } } as const;
  switch (m.kind) {
    case 'flower':
      return (
        <svg viewBox="-50 -50 100 100" {...svg}>
          {PETALS.map((a, i) => <ellipse key={a} cx="0" cy="-27" rx="11" ry="21" fill={i % 2 ? m.m2 : m.m1} transform={`rotate(${a})`} />)}
          <circle r="13" fill={m.m2} /><circle r="6" fill={m.c} />
        </svg>
      );
    case 'kolam':
      return (
        <svg viewBox="-50 -50 100 100" {...svg}>
          {PETALS.map((a) => <path key={a} d={KOLAM_PETAL} fill="none" stroke={m.m1} strokeWidth="3.2" strokeLinejoin="round" transform={`rotate(${a})`} />)}
          {KOLAM_DOTS.map(([x, y]) => <circle key={`${x},${y}`} cx={x} cy={y} r="3.4" fill={m.m1} />)}
          <circle r="4.5" fill={m.m1} />
          <circle r="47" fill="none" stroke={m.m1} strokeWidth="5" strokeDasharray="0.1 9.128" strokeLinecap="round" />
        </svg>
      );
    case 'paisley':
      return (
        <svg viewBox="0 0 100 100" {...svg}>
          <g transform="translate(0 1)">
            <path d={PAISLEY} fill="none" stroke={m.m1} strokeWidth="5" strokeLinejoin="round" />
            <path d={PAISLEY} fill="none" stroke={m.m1} strokeWidth="7" strokeLinejoin="round" transform="translate(24 30) scale(0.52)" />
            <circle cx="50" cy="70" r="6" fill={m.m1} />
          </g>
        </svg>
      );
    case 'warli':
      return (
        <svg viewBox="0 0 100 100" {...svg}>
          <g transform="translate(0 2.5)">
            <circle cx="28" cy="17" r="7" fill={m.m1} /><polygon points="17,29 39,29 28,49" fill={m.m1} /><polygon points="28,49 17,69 39,69" fill={m.m1} />
            <path d="M22 69 L16 90 M34 69 L40 90 M18 30 L6 15 M38 30 L50 44" fill="none" stroke={m.m1} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="72" cy="17" r="7" fill={m.m1} /><polygon points="61,29 83,29 72,49" fill={m.m1} /><polygon points="72,49 61,69 83,69" fill={m.m1} />
            <path d="M66 69 L60 90 M78 69 L84 90 M82 30 L94 15 M62 30 L50 44" fill="none" stroke={m.m1} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      );
    case 'lattice':
      return (
        <div style={{
          width: '100%', height: '100%', boxSizing: 'border-box', borderBottomLeftRadius: '100%',
          borderBottom: `${m.lw}px solid ${m.m1}`, borderLeft: `${m.lw}px solid ${m.m1}`,
          background: `repeating-linear-gradient(45deg, ${m.m1} 0 ${m.lw}px, transparent ${m.lw}px ${m.st}px), repeating-linear-gradient(-45deg, ${m.m1} 0 ${m.lw}px, transparent ${m.lw}px ${m.st}px)`,
        }} />
      );
  }
}

export function IconArt({ g }: { g: Glyph }) {
  const props = { width: g.bw, height: g.bh, style: { filter: g.fx }, 'aria-hidden': true } as const;
  switch (g.kind) {
    case 'skip':
      return (
        <svg viewBox="0 0 100 100" {...props}>
          <circle cx="50" cy="50" r="32" fill="none" stroke={g.ink} strokeWidth="10" />
          <line x1="28" y1="72" x2="72" y2="28" stroke={g.ink} strokeWidth="10" strokeLinecap="round" />
        </svg>
      );
    case 'reverse':
      return (
        <svg viewBox="0 0 100 100" {...props}>
          <path d="M20 36 H76 M60 20 L78 36 L60 52" fill="none" stroke={g.ink} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M80 64 H24 M40 48 L22 64 L40 80" fill="none" stroke={g.ink} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'wild':
      return (
        <svg viewBox="0 0 100 100" {...props}>
          <path d="M50 50 L50 8 A42 42 0 0 0 8 50 Z" fill={g.pr} />
          <path d="M50 50 L92 50 A42 42 0 0 0 50 8 Z" fill={g.py} />
          <path d="M50 50 L50 92 A42 42 0 0 0 92 50 Z" fill={g.pg} />
          <path d="M50 50 L8 50 A42 42 0 0 0 50 92 Z" fill={g.pb} />
          <path d="M50 4 V96 M4 50 H96" stroke={g.bgc} strokeWidth="7" />
        </svg>
      );
    case 'fan2':
      return (
        <svg viewBox="0 0 100 80" {...props}>
          <rect x="33" y="10" width="30" height="42" rx="5" transform="rotate(-13 48 70)" fill={g.bgc} stroke={g.ink} strokeWidth="4" />
          <rect x="37" y="10" width="30" height="42" rx="5" transform="rotate(11 52 70)" fill={g.ink} stroke={g.bgc} strokeWidth="3" />
        </svg>
      );
    case 'fan4':
      return (
        <svg viewBox="0 0 100 80" {...props}>
          {([[-27, g.pr], [-9, g.py], [9, g.pg], [27, g.pb]] as const).map(([a, fill]) => (
            <rect key={a} x="36" y="10" width="28" height="40" rx="5" transform={`rotate(${a} 50 72)`} fill={fill} stroke={g.bgc} strokeWidth="3" />
          ))}
        </svg>
      );
    case 'flip':
      // A card half turned over (its other side showing), with two arrows going round it.
      return (
        <svg viewBox="0 0 100 100" {...props}>
          <rect x="34" y="26" width="32" height="48" rx="6" fill="none" stroke={g.ink} strokeWidth="7" />
          <path d="M64.24 27.76 A6 6 0 0 1 66 32 V68 A6 6 0 0 1 60 74 H40 A6 6 0 0 1 35.76 72.24 Z" fill={g.ink} />
          {[0, 180].map((a) => (
            <g key={a} transform={`rotate(${a} 50 50)`}>
              <path d="M15.36 30 A40 40 0 0 1 80.64 24.29" fill="none" stroke={g.ink} strokeWidth="7" strokeLinecap="round" />
              <path d="M85.78 30.42 L84.84 16.85 L72.58 27.13 Z" fill={g.ink} stroke={g.ink} strokeWidth="2" strokeLinejoin="round" />
            </g>
          ))}
        </svg>
      );
    case 'flipMini':
      return (
        <svg viewBox="0 0 100 100" {...props}>
          <rect x="29" y="18" width="42" height="64" rx="8" fill="none" stroke={g.ink} strokeWidth="9" />
          <path d="M68.66 20.34 A8 8 0 0 1 71 26 V74 A8 8 0 0 1 63 82 H37 A8 8 0 0 1 31.34 79.66 Z" fill={g.ink} />
        </svg>
      );
    case 'skipAll':
      // Skip, inside a ring: everyone is skipped. The gap between ring and sign stays open so it reads when small.
      return (
        <svg viewBox="0 0 100 100" {...props}>
          <circle cx="50" cy="50" r="40" fill="none" stroke={g.ink} strokeWidth="8" />
          <circle cx="50" cy="50" r="21" fill="none" stroke={g.ink} strokeWidth="9" />
          <line x1="36.56" y1="63.44" x2="63.44" y2="36.56" stroke={g.ink} strokeWidth="9" strokeLinecap="round" />
        </svg>
      );
    case 'discard':
      // A hand of cards going down onto the pile: all cards of this colour are played. Ink 11.5 to 88.5, centred.
      return (
        <svg viewBox="0 0 100 100" {...props}>
          {DISCARD_HAND.cards.map((c, i) => <FanCardArt key={i} c={c} g={g} />)}
          <path d="M50 57 V84 M37 71 L50 84 L63 71" fill="none" stroke={g.ink} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'roulette':
      // A wheel of eight colours (each colour twice, opposite each other) in a rim.
      return (
        <svg viewBox="0 0 100 100" {...props}>
          {[g.pr, g.py, g.pg, g.pb, g.pr, g.py, g.pg, g.pb].map((fill, i) => {
            const a0 = ((-112.5 + i * 45) * Math.PI) / 180, a1 = a0 + Math.PI / 4;
            const pt = (a: number) => `${(50 + 36 * Math.cos(a)).toFixed(2)} ${(50 + 36 * Math.sin(a)).toFixed(2)}`;
            return <path key={i} d={`M50 50 L${pt(a0)} A36 36 0 0 1 ${pt(a1)} Z`} fill={fill} stroke={g.bgc} strokeWidth="2.5" strokeLinejoin="round" />;
          })}
          <circle cx="50" cy="50" r="43" fill="none" stroke={g.ink} strokeWidth="5" />
          <circle cx="50" cy="50" r="9" fill={g.bgc} />
          <circle cx="50" cy="50" r="4.5" fill={g.ink} />
        </svg>
      );
    case 'revWild':
      // The reverse arrows in the four wild colours.
      return (
        <svg viewBox="0 0 100 100" {...props}>
          <g fill="none" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 36 H50" stroke={g.pr} />
            <path d="M48 36 H76 M60 20 L78 36 L60 52" stroke={g.py} />
            <path d="M80 64 H50" stroke={g.pg} />
            <path d="M52 64 H24 M40 48 L22 64 L40 80" stroke={g.pb} />
          </g>
        </svg>
      );
    case 'fan':
      return (
        <svg viewBox="0 0 100 80" {...props}>
          {FANS[g.fan!].cards.map((c, i) => <FanCardArt key={i} c={c} g={g} />)}
        </svg>
      );
    default:
      return null;
  }
}

/** One card of a fan: filled, or split corner to corner in two colours, then outlined. */
function FanCardArt({ c, g }: { c: FanCard; g: Glyph }) {
  const paint = (p: FanPaint) => ({ ink: g.ink, bg: g.bgc, pr: g.pr, py: g.py, pg: g.pg, pb: g.pb })[p];
  const outline = c.sw ? { stroke: paint(c.stroke), strokeWidth: c.sw } : {};
  if (typeof c.fill === 'string') {
    return <rect x={c.x} y={c.y} width={c.w} height={c.h} rx={c.r} transform={`rotate(${c.rot} ${c.px} ${c.py})`} fill={paint(c.fill)} {...outline} />;
  }
  // The lower-right half runs from the middle of the top-right corner's curve to the middle of the bottom-left one.
  const { x, y, w, h, r } = c, k = r / Math.SQRT2;
  const half = `M${x + w - r + k} ${y + r - k} A${r} ${r} 0 0 1 ${x + w} ${y + r} V${y + h - r} A${r} ${r} 0 0 1 ${x + w - r} ${y + h} H${x + r} A${r} ${r} 0 0 1 ${x + r - k} ${y + h - r + k} Z`;
  return (
    <g transform={`rotate(${c.rot} ${c.px} ${c.py})`}>
      <rect x={x} y={y} width={w} height={h} rx={r} fill={paint(c.fill[0])} />
      <path d={half} fill={paint(c.fill[1])} />
      <rect x={x} y={y} width={w} height={h} rx={r} fill="none" {...outline} />
    </g>
  );
}
