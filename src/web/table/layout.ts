// Where everything sits on the table screen, in stage coordinates. Numbers come from the canvas mockups:
// desktop 1440x900 (design/tools/gen_styles.py), phone 390x844 and sideways 844x390 (design/tools/gen_phone.py).
export type Mode = 'desktop' | 'portrait' | 'landscape';
export interface Box { x: number; y: number; w: number; h: number }
export interface SeatSpot {
  avatar: Box;
  name: { x: number; y: number; anchor: 'center' | 'right' };
  nameMax: number;   // widest the name pill may grow; longer names end in an ellipsis
  nameH: number;
  fan: { x: number; y: number; rot: number; cardW: number };
  size: number;
  compact: boolean;
}
export interface Hand { cardW: number; xs: number[]; y: number; step: number; scroll: boolean; box: Box; contentW: number }
export interface Layout {
  mode: Mode; scale: number; stage: { w: number; h: number };
  topBar: Box; table: Box; seats: SeatSpot[]; draw: Box; discard: Box; pileW: number; prompt: Box; lastMove: Box; hand: Hand;
}

const MIN_STRIP = 28;   // narrowest visible strip of a hand card before the hand scrolls instead

export function seatBox(s: SeatSpot): Box {
  const n = s.name.anchor === 'center'
    ? { x: s.name.x - s.nameMax / 2, y: s.name.y, w: s.nameMax, h: s.nameH }
    : { x: s.name.x - s.nameMax, y: s.name.y, w: s.nameMax, h: s.nameH };
  const x = Math.min(n.x, s.avatar.x), y = Math.min(n.y, s.avatar.y);
  return { x, y, w: Math.max(n.x + n.w, s.avatar.x + s.avatar.w) - x, h: Math.max(n.y + n.h, s.avatar.y + s.avatar.h) - y };
}

export function modeFor(vw: number, vh: number): Mode {
  if (vw < 600 && vh >= vw) return 'portrait';
  if (vh < 500 && vw > vh) return 'landscape';
  return 'desktop';
}

function hand(count: number, cardW: number, maxStep: number, box: Box, centre: number): Hand {
  const fit = count > 1 ? (box.w - cardW) / (count - 1) : maxStep;
  if (fit < MIN_STRIP) {
    const xs = Array.from({ length: count }, (_, i) => box.x + i * MIN_STRIP);
    return { cardW, xs, y: box.y, step: MIN_STRIP, scroll: true, box, contentW: (count - 1) * MIN_STRIP + cardW };
  }
  const step = Math.min(maxStep, fit);
  const total = (count - 1) * step + cardW;
  const x0 = centre - total / 2;
  return { cardW, xs: Array.from({ length: count }, (_, i) => x0 + i * step), y: box.y, step, scroll: false, box, contentW: total };
}

// Fan origin: just off the avatar towards the table; cards point at the table.
function fanToward(cx: number, cy: number, dx: number, dy: number, size: number, ref: number, cardW: number) {
  const k = size / ref;
  const rot = Math.round((Math.atan2(dx, -dy) * 180) / Math.PI);
  return { x: Math.round(cx + dx * 26 * k), y: Math.round(cy + dy * 18 * k), rot, cardW };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function evenly(n: number, centre: number, spacing: number): number[] {
  return Array.from({ length: n }, (_, i) => centre + (i - (n - 1) / 2) * spacing);
}

// ---------------------------------------------------------------- desktop
function desktop(vw: number, vh: number, opp: number, handSize: number): Layout {
  // The mockup is 1440x900. A window of another shape gets a wider (or taller) stage, so the room fills it edge to
  // edge; the top bar spans the stage, the last move sits in the bottom corner, and the rest stays centred.
  const W = 1440, H = 900;
  const scale = Math.min(vw / W, vh / H);
  const SW = vw / scale, SH = vh / scale;
  const ox = (SW - W) / 2, oy = (SH - H) / 2;
  const at = (b: Box): Box => ({ x: b.x + ox, y: b.y + oy, w: b.w, h: b.h });
  const compact = opp >= 6;
  const size = compact ? 60 : 76;
  const nTop = compact ? opp - 4 : opp >= 3 ? opp - 2 : opp;
  const spacing = nTop === 2 ? 400 : nTop === 3 ? 300 : nTop > 3 ? 680 / (nTop - 1) : 0;
  const topXs = evenly(nTop, 720, spacing);
  type Slot = { cx: number; cy: number; dx: number; dy: number; nameMax: number };
  // 144: the name pills above these avatars start 6 below the top bar's buttons (they end at 64).
  const top: Slot[] = topXs.map((cx) => ({ cx, cy: 144, dx: 0, dy: 1, nameMax: nTop > 1 ? Math.min(160, spacing - 10) : 160 }));
  const side = (cx: number, cy: number, dx: number): Slot => ({ cx, cy, dx, dy: 0, nameMax: 160 });
  let slots: Slot[];
  if (compact) slots = [side(130, 450, 1), side(130, 250, 1), ...top, side(1310, 250, -1), side(1310, 450, -1)];
  else if (opp >= 3) slots = [side(130, 404, 1), ...top, side(1310, 404, -1)];
  else slots = top;
  const seats = slots.map(({ cx: x, cy: y, dx, dy, nameMax }): SeatSpot => {
    const cx = x + ox, cy = y + oy;
    return {
      avatar: { x: cx - size / 2, y: cy - size / 2, w: size, h: size },
      name: { x: cx, y: cy - size / 2 - 36, anchor: 'center' },
      nameMax, nameH: 30,
      fan: fanToward(cx, cy, dx, dy, size, 76, compact ? 38 : 46),
      size, compact,
    };
  });
  return {
    mode: 'desktop', scale, stage: { w: SW, h: SH },
    topBar: { x: 28, y: 20, w: SW - 56, h: 44 },
    table: at({ x: 210, y: 196, w: 1020, h: 420 }),
    seats,
    draw: at({ x: 584, y: 318, w: 124, h: 185 }), discard: at({ x: 738, y: 318, w: 118, h: 177 }), pileW: 118,
    prompt: at({ x: 520, y: 622, w: 400, h: 44 }),
    lastMove: { x: 28, y: SH - 68, w: 220, h: 40 },
    hand: hand(handSize, 118, 92, at({ x: 252, y: 694, w: 936, h: 177 }), 720 + ox),
  };
}

// ---------------------------------------------------------------- phone, upright
function portrait(vw: number, vh: number, opp: number, handSize: number): Layout {
  const W = 390;
  let scale = vw / W;
  let H = vh / scale;
  if (H < 640) { scale = vh / 640; H = 640; }
  const d = H - 844;   // the bottom part moves with the screen height; the table takes up the difference
  const seats: SeatSpot[] = [];
  if (opp <= 5) {
    const size = 56;
    const [a, b] = opp === 2 ? [100, 290] : opp === 5 ? [40, 350] : [66, 324];
    const xs = opp === 1 ? [195] : Array.from({ length: opp }, (_, i) => a + (i * (b - a)) / (opp - 1));
    const spacing = opp === 1 ? 999 : (b - a) / (opp - 1);
    const nameMax = Math.min(160, spacing - 8);
    for (const cx of xs) {
      const top = Math.round(118 + 14 * ((cx - 195) / 129) ** 2);
      seats.push({
        avatar: { x: cx - size / 2, y: top, w: size, h: size },
        name: { x: clamp(cx, nameMax / 2 + 4, W - nameMax / 2 - 4), y: top - 28, anchor: 'center' }, nameMax, nameH: 26,
        fan: { x: cx, y: top + size + 4, rot: 180, cardW: 30 }, size, compact: false,
      });
    }
  } else {
    // Two staggered rows: front row on even turns, back row on odd.
    const size = 36;
    const spacing = 330 / (opp - 1);
    const nameMax = Math.min(140, Math.max(40, 2 * spacing - 30));
    for (let i = 0; i < opp; i++) {
      const cx = 30 + i * spacing;
      const top = i % 2 === 0 ? 188 : 126;
      seats.push({
        avatar: { x: cx - size / 2, y: top, w: size, h: size },
        name: { x: clamp(cx, nameMax / 2 + 4, W - nameMax / 2 - 4), y: top - 22, anchor: 'center' }, nameMax, nameH: 20,
        fan: { x: cx, y: top + size + 4, rot: 180, cardW: 16 }, size, compact: true,
      });
    }
  }
  const table = { x: 12, y: 238, w: 366, h: 316 + d };
  const lastMove = { x: 65, y: 512 + d, w: 260, h: 30 };
  // Piles: centred on the table when they fit above the last-move pill, smaller when the table is short.
  const top = table.y + 6, bottom = lastMove.y - 6;
  const pw = Math.floor(Math.min(88, (bottom - top - 8) / 1.5));
  const ph = pw * 1.5 + 8;
  const drawY = Math.round(clamp(table.y + table.h / 2 - pw * 0.75, top, bottom - ph));
  const gap = Math.round((26 * pw) / 88);
  const drawX = Math.round(195 - (pw + 6 + gap + pw) / 2);
  return {
    mode: 'portrait', scale, stage: { w: W, h: H },
    topBar: { x: 16, y: 44, w: 358, h: 44 },
    table, seats,
    draw: { x: drawX, y: drawY, w: pw + 6, h: ph }, discard: { x: drawX + pw + 6 + gap, y: drawY, w: pw, h: pw * 1.5 }, pileW: pw,
    prompt: { x: 75, y: 568 + d, w: 240, h: 44 },   // leaves the corners beside it for room art
    lastMove,
    hand: hand(handSize, 84, 60, { x: 24, y: 656 + d, w: 342, h: 126 }, 195),
  };
}

// ---------------------------------------------------------------- phone, sideways
function landscape(vw: number, vh: number, opp: number, handSize: number): Layout {
  const H = 390;
  const scale = vh / H;
  const W = vw / scale;
  const mid = W / 2;
  const seats: SeatSpot[] = [];
  const compact = opp >= 6;
  const size = compact ? 36 : 48;
  const sideSeat = (left: boolean, cy: number): SeatSpot => {
    const cx = left ? 92 : W - 92;
    const nameH = compact ? 22 : 26;
    return {
      avatar: { x: cx - size / 2, y: cy - size / 2, w: size, h: size },
      name: { x: cx, y: cy - size / 2 - nameH - 6, anchor: 'center' }, nameMax: 96, nameH,
      fan: { x: Math.round(cx + (left ? 1 : -1) * (compact ? 24 : 32)), y: cy, rot: left ? 90 : -90, cardW: compact ? 18 : 28 },
      size, compact,
    };
  };
  const nTop = compact ? opp - 4 : opp === 2 ? 0 : opp >= 3 ? opp - 2 : 1;
  const spacing = compact ? Math.min(110, (W - 340) / Math.max(1, nTop - 1)) : nTop === 2 ? 220 : 170;
  const topSeats = evenly(nTop, mid, spacing).map((cx): SeatSpot => {
    const ax = cx - size / 2;
    const room = nTop > 1 ? spacing - size - 16 : 150;
    const nameMax = Math.max(40, Math.min(150, room, ax - 8 - 130));
    return {
      avatar: { x: ax, y: 8, w: size, h: size },
      name: { x: ax - 8, y: compact ? 15 : 20, anchor: 'right' }, nameMax, nameH: compact ? 22 : 26,
      fan: { x: cx, y: 8 + size + 2, rot: 180, cardW: compact ? 18 : 28 }, size, compact,
    };
  });
  if (compact) seats.push(sideSeat(true, 194), sideSeat(true, 114), ...topSeats, sideSeat(false, 114), sideSeat(false, 194));
  else if (opp === 2) seats.push(sideSeat(true, 156), sideSeat(false, 156));
  else if (opp >= 3) seats.push(sideSeat(true, 156), ...topSeats, sideSeat(false, 156));
  else seats.push(...topSeats);
  return {
    mode: 'landscape', scale, stage: { w: W, h: H },
    topBar: { x: 44, y: 12, w: W - 88, h: 40 },
    table: { x: 150, y: 66, w: W - 300, h: 186 },
    seats,
    draw: { x: Math.round(mid - 78), y: 110, w: 70, h: 104 }, discard: { x: Math.round(mid + 14), y: 110, w: 64, h: 96 }, pileW: 64,
    prompt: { x: mid - 130, y: 258, w: 260, h: 36 },
    lastMove: { x: 44, y: 262, w: 200, h: 30 },
    // The hand peeks up from the bottom edge, as in the mockup; its box is the visible strip.
    hand: hand(handSize, 66, 52, { x: 150, y: 304, w: W - 300, h: H - 304 }, mid),
  };
}

export function tableLayout(vw: number, vh: number, opponents: number, handSize: number): Layout {
  const mode = modeFor(vw, vh);
  if (mode === 'portrait') return portrait(vw, vh, opponents, handSize);
  if (mode === 'landscape') return landscape(vw, vh, opponents, handSize);
  return desktop(vw, vh, opponents, handSize);
}
