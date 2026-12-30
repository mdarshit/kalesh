// Test helper: the home page's own boxes, as Home.tsx lays them out.
import { menuCardBox, menuLayout, pose } from '../../src/web/home/menu.ts';
import type { Box } from '../../src/web/home/scatter.ts';

/** The home page's own boxes (title, name field, menu cards) as Home.tsx lays them out, and the page size. */
export function homeBoxes(view: { w: number; h: number }): { page: { w: number; h: number }; boxes: Box[] } {
  const n = 3, M = menuLayout(view, n);
  const rows = Math.ceil(n / M.cols), ch = Math.round(M.width * 1.5);
  const menuH = rows * ch + (rows - 1) * M.gap + 12;
  const nameW = Math.min(360, view.w - 32), total = 72 + 22 + 52 + 22 + menuH;
  const top = Math.max(36, 36 + (view.h - 76 - total) / 2), c = view.w / 2;
  // Menu cards wrap in rows, each row centred; each card keeps clear of its turned and hover poses.
  const cards = Array.from({ length: n }, (_, i) => {
    const row = Math.floor(i / M.cols), inRow = Math.min(M.cols, n - row * M.cols), col = i % M.cols;
    const x = c - (inRow * M.width + (inRow - 1) * M.gap) / 2 + col * (M.width + M.gap);
    const { rot, lift } = pose(i, n, M.cols);
    return menuCardBox({ x, y: top + 168 + row * (ch + M.gap), w: M.width, h: ch }, rot, lift);
  });
  return {
    page: { w: view.w, h: Math.max(view.h, total + 76) },
    boxes: [{ x: c - 120, y: top, w: 240, h: 72 }, { x: c - nameW / 2, y: top + 94, w: nameW, h: 52 }, ...cards],
  };
}
