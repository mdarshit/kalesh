// The home page's menu cards: how many columns and how big, from the screen size. Pure.
export interface MenuLayout { cols: number; gap: number; width: number }

/** Room left for the cards after the title, the name field and the page padding. */
const ABOVE = 230;

export function menuLayout(view: { w: number; h: number }, count: number): MenuLayout {
  const phone = view.w < 640;
  const cols = phone ? Math.min(2, count) : count;
  const gap = phone ? 14 : 22;
  const rows = Math.ceil(count / cols);
  const byWidth = (view.w - 32 - gap * (cols - 1)) / cols;
  const byHeight = (view.h - ABOVE - gap * (rows - 1)) / rows / 1.5;
  const cap = view.w >= 1600 ? 220 : 200;
  return { cols, gap, width: Math.max(96, Math.floor(Math.min(cap, byWidth, byHeight))) };
}

/** Tilt and drop of each card, like a hand of cards held up: outer cards turn out and sit lower. */
export function pose(i: number, n: number, cols: number): { rot: number; lift: number } {
  const row = cols >= n;
  const k = row ? i - (n - 1) / 2 : (i % cols) - (cols - 1) / 2;
  return { rot: Math.round(k * (row ? 4.5 : 6) * 10) / 10 + (row ? 0 : (i % 2 ? 1 : -1)), lift: row ? Math.round(k * k * 6) : 0 };
}

/** The box a card turned by rot degrees and dropped by lift (CSS translateY then rotate about 50% 85%) covers, scaled about the same point. */
function posed(b: { x: number; y: number; w: number; h: number }, rot: number, lift: number, scale = 1): [number, number, number, number] {
  const a = (rot * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
  const ox = b.x + b.w / 2, oy = b.y + b.h * 0.85;
  const pts = [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]].map(([x, y]) => {
    const dx = (x - ox) * scale, dy = (y - oy) * scale;
    return [ox + dx * cos - dy * sin, oy + dx * sin + dy * cos + lift];
  });
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

/** Everything a menu card can cover: at rest (turned and dropped) and on hover (straight, 16 px up, 4% bigger). */
export function menuCardBox(b: { x: number; y: number; w: number; h: number }, rot: number, lift: number): { x: number; y: number; w: number; h: number } {
  const r = posed(b, rot, lift), h = posed(b, 0, lift - 16, 1.04);
  const x = Math.floor(Math.min(r[0], h[0])), y = Math.floor(Math.min(r[1], h[1]));
  return { x, y, w: Math.ceil(Math.max(r[2], h[2])) - x, h: Math.ceil(Math.max(r[3], h[3])) - y };
}
