// Renders /dev/cards in both themes and measures from pixels, as design/tools/symcheck.js does:
// the middle artwork must sit on the card centre, the corner index (and Indian corner art) must match after a half turn.
import { writeFileSync } from 'node:fs';
import { shotPath } from './lib.mjs';

const STYLES = ['neon', 'flat', 'bauhaus', 'paper', 'comic', 'clay', 'truck', 'block', 'kolam', 'jaali', 'warli'];
const FACES = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'reverse', 'draw2', 'wild', 'wild4', 'back'];
// The Two Sides and Brutal faces, in the order of NEW_SHEET (src/web/cards/sheet.ts), shown by /dev/cards?set=new.
const NEW_FACES = ['draw1', 'flip', 'wild2', '5', '9', 'draw5', 'skipAll', 'reverse', 'flip', 'wild', 'wildColour', 'draw4', 'discardAll', 'skipAll', 'wildRev4', 'wild6', 'wild10', 'roulette'];
const W = 120, H = 180, PX = 150, PY = 210, PAD = 20;
const INDIAN = new Set(['truck', 'block', 'kolam', 'jaali', 'warli']);

function cards(list = FACES) {
  const out = [];
  let row = 0;
  for (const style of STYLES) for (const faces of ['colour', 'mono']) {
    list.forEach((face, i) => out.push({ style, faces, face, x: PAD + i * PX, y: PAD + row * PY }));
    row++;
  }
  return { list: out, width: PAD * 2 + list.length * PX, height: PAD * 2 + row * PY };
}

// Runs in the page: decodes the screenshot and measures ink boxes against the card's own background.
function analyse({ url, cards, W, H }) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
      const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0);
      const data = cx.getImageData(0, 0, img.width, img.height).data;
      const px = (x, y) => { const i = (y * img.width + x) * 4; return [data[i], data[i + 1], data[i + 2]]; };
      const out = [];
      for (const c of cards) {
        const bg = px(Math.round(c.x + 0.4 * W), Math.round(c.y + 0.2 * W));
        const isInk = (x, y) => { const p = px(x, y); return Math.hypot(p[0] - bg[0], p[1] - bg[1], p[2] - bg[2]) > 110; };
        const bbox = (x0, y0, x1, y1) => {
          let a = 1e9, b = 1e9, cc = -1, d = -1;
          for (let y = Math.round(y0); y < Math.round(y1); y++) for (let x = Math.round(x0); x < Math.round(x1); x++) {
            if (isInk(c.x + x, c.y + y)) { if (x < a) a = x; if (y < b) b = y; if (x > cc) cc = x; if (y > d) d = y; }
          }
          return cc < 0 ? null : [a, b, cc, d];
        };
        const lo = 0.085 * W, hi = 0.3 * W;
        const centre = bbox(0.12 * W, 0.3 * W, 0.88 * W, H - 0.3 * W);
        const tl = bbox(lo, lo, hi, hi), br = bbox(W - hi, H - hi, W - lo, H - lo);
        const tr = bbox(W - hi, lo, W - lo, hi), bl = bbox(lo, H - hi, hi, H - lo);
        const mirror = (b) => b && [W - 1 - b[2], H - 1 - b[3], W - 1 - b[0], H - 1 - b[1]];
        const diff = (a, b) => (a && b ? Math.max(...a.map((v, i) => Math.abs(v - b[i]))) : a || b ? 99 : 0);
        out.push({ style: c.style, faces: c.faces, face: c.face,
          off: centre ? [(centre[0] + centre[2]) / 2 - (W - 1) / 2, (centre[1] + centre[3]) / 2 - (H - 1) / 2] : null,
          ch: centre ? centre[3] - centre[1] + 1 : 0, idx: diff(tl, mirror(br)), art: diff(tr, mirror(bl)) });
      }
      resolve(out);
    };
    img.src = url;
  });
}

export default async function ({ url, browser }) {
  await checkSet(url, browser, '', FACES, 704);
  await checkSet(url, browser, 'new', NEW_FACES, 792);
}

async function checkSet(url, browser, set, faceList, expected) {
  const b = cards(faceList);
  const all = [];
  for (const theme of ['dark', 'light']) {
    const page = await browser.newPage({ viewport: { width: b.width, height: b.height } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${url}/dev/cards?theme=${theme}${set ? `&set=${set}` : ''}`);
    await page.waitForSelector('body[data-ready="1"]');
    await page.waitForTimeout(600);
    const shot = await page.screenshot({ fullPage: true });
    writeFileSync(shotPath(`cards-${set ? set + '-' : ''}${theme}`), shot);
    const res = await page.evaluate(analyse, { url: 'data:image/png;base64,' + shot.toString('base64'), cards: b.list, W, H });
    if (errors.length) throw new Error(`page errors: ${errors.join('; ')}`);
    for (const r of res) r.theme = theme;
    all.push(...res);
    await page.close();
  }
  const bad = all.filter((r) => !r.off || Math.abs(r.off[0]) > 1.5 || Math.abs(r.off[1]) > 1.5 || r.idx > 1.5 || (INDIAN.has(r.style) && r.art > 1.5));
  console.log(`${set || 'classic'}: ${all.length} cards checked, ${bad.length} outside 1.5px`);
  const by = {};
  for (const r of all) {
    const t = (by[r.style] ||= { off: 0, idx: 0, art: 0, hs: [] });
    if (r.off) t.off = Math.max(t.off, Math.abs(r.off[0]), Math.abs(r.off[1]));
    t.idx = Math.max(t.idx, r.idx);
    if (INDIAN.has(r.style)) t.art = Math.max(t.art, r.art);
    if (/^[0-58]$/.test(r.face) && r.faces === 'colour') t.hs.push(r.ch);
  }
  for (const [s, v] of Object.entries(by)) {
    const hs = v.hs.sort((a, c) => a - c);
    console.log(`  ${s.padEnd(8)} centre off max ${v.off.toFixed(1)}px  index ${v.idx}px  art ${v.art}px  digit height ${hs[0]}-${hs[hs.length - 1]}px (target ${Math.round(0.46 * W)})`);
  }
  for (const r of bad.slice(0, 30)) console.log('  BAD', r.theme, r.style, r.faces, r.face, 'off', r.off && r.off.map((v) => v.toFixed(1)).join(','), 'idx', r.idx, 'art', r.art);
  if (all.length !== expected) throw new Error(`expected ${expected} cards, measured ${all.length}`);
  if (bad.length) throw new Error(`${bad.length} cards outside 1.5px`);
}
