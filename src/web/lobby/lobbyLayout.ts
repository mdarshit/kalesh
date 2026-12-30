// The Create room screen as a room: the table with every seat around it, the code in the middle of the table,
// settings in a panel at the side (laptop, sideways phone) or below (phone). Pure: sizes in, boxes out.
import type { Box } from '../table/layout.ts';

export interface LobbySeatSpot { cx: number; cy: number }
export interface LobbyLayout {
  /** Panel at the side (true) or below the table (false). */
  side: boolean;
  /** The room, in page pixels, starting at the page's top left. */
  stage: Box;
  panel: Box;
  /** Height of the top bar inside the room. */
  top: number;
  /** In stage pixels. */
  table: Box;
  radius: number;
  avatar: number;
  nameMax: number;
  /** Name pill plus the small tag line under it. */
  nameH: number;
  /** Position 0 is the bottom centre (you), then clockwise: left, top, right. */
  seats: LobbySeatSpot[];
}

/** The players plus one empty seat, at least four, never more than the room holds. */
export function seatsShown(filled: number, max: number): number {
  return Math.min(max, Math.max(4, filled + 1));
}

/** Where a seat sits around the table: you at the bottom, the seat after you on your left. */
export function positionOf(seat: number, you: number | null, shown: number): number {
  return you === null ? seat : (seat - you + shown) % shown;
}

/** Names sit outside the table: above seats on the top half, below the others; seats at the ends lean their names outwards. */
export function nameBox(L: LobbyLayout, s: LobbySeatSpot): Box {
  const above = s.cy < L.table.y + L.table.h / 2 - 1;
  const mid = L.table.x + L.table.w / 2;
  const end = Math.abs(s.cx - mid) > L.table.w * 0.3;
  const x = !end ? s.cx - L.nameMax / 2 : s.cx < mid ? s.cx + L.avatar / 2 - L.nameMax : s.cx - L.avatar / 2;
  return { x: clamp(x, 4, L.stage.w - L.nameMax - 4), y: above ? s.cy - L.avatar / 2 - 4 - L.nameH : s.cy + L.avatar / 2 + 4, w: L.nameMax, h: L.nameH };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** n points spaced evenly along a rounded rectangle's edge, starting at the bottom centre and going left (clockwise on screen). */
function aroundTable(t: Box, r: number, n: number): LobbySeatSpot[] {
  const pts: LobbySeatSpot[] = [];
  const x0 = t.x, y0 = t.y, x1 = t.x + t.w, y1 = t.y + t.h, cx = t.x + t.w / 2;
  const arc = (ax: number, ay: number, from: number, to: number) => {
    for (let i = 1; i <= 24; i++) { const a = from + ((to - from) * i) / 24; pts.push({ cx: ax + r * Math.cos(a), cy: ay + r * Math.sin(a) }); }
  };
  pts.push({ cx, cy: y1 }, { cx: x0 + r, cy: y1 });
  arc(x0 + r, y1 - r, Math.PI / 2, Math.PI);
  pts.push({ cx: x0, cy: y0 + r });
  arc(x0 + r, y0 + r, Math.PI, 1.5 * Math.PI);
  pts.push({ cx: x1 - r, cy: y0 });
  arc(x1 - r, y0 + r, 1.5 * Math.PI, 2 * Math.PI);
  pts.push({ cx: x1, cy: y1 - r });
  arc(x1 - r, y1 - r, 0, Math.PI / 2);
  pts.push({ cx, cy: y1 });
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i].cx - pts[i - 1].cx, pts[i].cy - pts[i - 1].cy));
  const total = len[len.length - 1];
  const out: LobbySeatSpot[] = [];
  let j = 1;
  for (let k = 0; k < n; k++) {
    const want = (k / n) * total;
    while (j < pts.length - 1 && len[j] < want) j++;
    const f = len[j] === len[j - 1] ? 0 : (want - len[j - 1]) / (len[j] - len[j - 1]);
    out.push({ cx: pts[j - 1].cx + (pts[j].cx - pts[j - 1].cx) * f, cy: pts[j - 1].cy + (pts[j].cy - pts[j - 1].cy) * f });
  }
  out[0] = { cx, cy: y1 };
  return out;
}

/** corners: the style's table corner radius on a laptop and on a phone (the seats follow the table's edge). */
export function lobbyLayout(vw: number, vh: number, count: number, corners = { side: 210, phone: 116 }): LobbyLayout {
  const side = vw >= 900 || (vw > vh && vh < 560);
  const panelW = side ? clamp(Math.round(vw * 0.34), 320, 440) : vw;
  const stage: Box = side ? { x: 0, y: 0, w: vw - panelW, h: vh } : { x: 0, y: 0, w: vw, h: clamp(Math.round(vh * 0.47), 300, 440) };
  const panel: Box = side ? { x: stage.w, y: 0, w: panelW, h: vh } : { x: 0, y: stage.h, w: vw, h: Math.max(0, vh - stage.h) };
  const roomy = side && stage.h >= 600 && stage.w >= 700;
  const avatar = roomy ? 64 : side && stage.h < 420 ? 40 : 46;
  const top = roomy ? 64 : side && stage.h < 420 ? 48 : 54;
  const nameH = roomy ? 44 : 36;
  const wantName = roomy ? 140 : 96;
  // Room for the seats and their names around the table, then the biggest table with a sensible shape.
  const padX = Math.max(avatar / 2, wantName / 2) + 8;
  const padY = avatar / 2 + 4 + nameH + 6;
  const avail: Box = { x: padX, y: top + padY, w: stage.w - 2 * padX, h: stage.h - top - 2 * padY };
  let w = Math.min(avail.w, roomy ? 1000 : 9999), h = Math.min(avail.h, roomy ? 520 : 9999);
  if (w / h > 2.3) w = h * 2.3;
  if (w / h < 1.25) h = w / 1.25;
  w = Math.round(w); h = Math.round(h);
  const table: Box = { x: Math.round(avail.x + (avail.w - w) / 2), y: Math.round(avail.y + (avail.h - h) / 2), w, h };
  const radius = Math.min(h / 2, w / 2, side ? corners.side : corners.phone);
  const seats = aroundTable(table, radius, count);
  // Names never wider than the gap to the next seat.
  let gap = Infinity;
  for (let i = 0; i < seats.length; i++) {
    const a = seats[i], b = seats[(i + 1) % seats.length];
    if (seats.length > 1) gap = Math.min(gap, Math.hypot(a.cx - b.cx, a.cy - b.cy));
  }
  const nameMax = Math.round(Math.min(wantName, gap - 8));
  return { side, stage, panel, top, table, radius, avatar, nameMax, nameH, seats };
}
