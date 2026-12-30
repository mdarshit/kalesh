// The direction arrows around the piles: points along each arc, for the pulse that runs from tail to head.
// The arcs match the SVG paths in Piles.tsx: elliptical, small arc, sweep 1, between (cx - half, y) and (cx + half, y).
export interface Pt { x: number; y: number }
export interface Arc { cx: number; y: number; half: number; rx: number; ry: number; top: boolean }

/** n points along the arc, tail first and head last, evenly spaced by length. Top arcs run left to right, bottom arcs right to left. */
export function arcPoints(a: Arc, n: number): Pt[] {
  const al = Math.acos(Math.min(1, a.half / a.rx));
  const lift = a.ry * Math.sin(al);
  const cy = a.top ? a.y + lift : a.y - lift;
  const at = (u: number): Pt => {
    const t = a.top ? Math.PI - al - u * (Math.PI - 2 * al) : al + u * (Math.PI - 2 * al);
    return { x: a.cx + a.rx * Math.cos(t), y: a.top ? cy - a.ry * Math.sin(t) : cy + a.ry * Math.sin(t) };
  };
  const STEPS = 400;
  const fine = Array.from({ length: STEPS + 1 }, (_, i) => at(i / STEPS));
  const len = [0];
  for (let i = 1; i <= STEPS; i++) len.push(len[i - 1] + Math.hypot(fine[i].x - fine[i - 1].x, fine[i].y - fine[i - 1].y));
  const total = len[STEPS];
  const out: Pt[] = [];
  let j = 1;
  for (let k = 0; k < n; k++) {
    const want = n === 1 ? 0 : (k / (n - 1)) * total;
    while (j < STEPS && len[j] < want) j++;
    const f = len[j] === len[j - 1] ? 0 : (want - len[j - 1]) / (len[j] - len[j - 1]);
    out.push({ x: fine[j - 1].x + (fine[j].x - fine[j - 1].x) * f, y: fine[j - 1].y + (fine[j].y - fine[j - 1].y) * f });
  }
  out[0] = at(0);
  out[n - 1] = at(1);
  return out;
}

/** The arrow's own colour without its transparency, so the pulse reads brighter than the dots. */
export function solidColour(c: string): string {
  return c.replace(/^rgba\((.*),\s*[\d.]+\s*\)$/, 'rgb($1)');
}
