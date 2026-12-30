// Renders every card (11 trims x 2 faces x 2 themes x 16 faces) and measures, from pixels:
//  centre: ink box of the middle artwork vs the card centre; corners: top-left vs bottom-right and top-right vs bottom-left
//  after turning the card 180 degrees; heights of the big digits per trim.
const fs = require('fs');
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_CORE);
const { pageRender } = require('./dcrender.js');
const DIR = 'scratch/kalesh-canvas/project';
const files = { 'Card.dc.html': fs.readFileSync(path.join(DIR, 'Card.dc.html'), 'utf8') };
const TRIMS = ['neon', 'flat', 'geo', 'paper', 'comic', 'clay', 'truck', 'block', 'kolam', 'jaali', 'warli'];
const FACES = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'skip', 'reverse', 'draw2', 'wild', 'wild4', 'back'];
const COLORS = ['red', 'yellow', 'green', 'blue'];
const W = 120, H = 180, PX = 150, PY = 210, PAD = 20;
const INDIAN = new Set(['truck', 'block', 'kolam', 'jaali', 'warli']);

function board(theme) {
  const cards = [];
  let row = 0;
  for (const trim of TRIMS) for (const faces of ['colour', 'mono']) {
    FACES.forEach((face, i) => cards.push({ trim, faces, face, color: COLORS[i % 4], x: PAD + i * PX, y: PAD + row * PY }));
    row++;
  }
  const body = cards.map((c) => `<div style="position: absolute; left: ${c.x}px; top: ${c.y}px"><dc-import name="Card" theme="${theme}" trim="${c.trim}" faces="${c.faces}" color="${c.color}" face="${c.face}" w="${W}"></dc-import></div>`).join('\n');
  const html = `<!doctype html><html><body><x-dc><div style="position: relative; width: ${PAD * 2 + FACES.length * PX}px; height: ${PAD * 2 + row * PY}px; background: #7F7F7F">${body}</div></x-dc>
<script type="text/x-dc" data-dc-script data-props='{}'>class Component extends DCLogic { renderVals() { return {}; } }</script></body></html>`;
  return { html, cards, width: PAD * 2 + FACES.length * PX, height: PAD * 2 + row * PY };
}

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
        out.push({ trim: c.trim, faces: c.faces, face: c.face, color: c.color,
          off: centre ? [(centre[0] + centre[2]) / 2 - (W - 1) / 2, (centre[1] + centre[3]) / 2 - (H - 1) / 2] : null,
          ch: centre ? centre[3] - centre[1] + 1 : 0, cw: centre ? centre[2] - centre[0] + 1 : 0,
          idx: diff(tl, mirror(br)), art: diff(tr, mirror(bl)), tl, tr, blm: mirror(bl), brm: mirror(br) });
      }
      resolve(out);
    };
    img.src = url;
  });
}

(async () => {
  const br = await chromium.launch({ executablePath: process.env.CHROME });
  const all = [];
  for (const theme of ['dark', 'light']) {
    const b = board(theme);
    const page = await br.newPage({ viewport: { width: b.width, height: b.height } });
    page.on('pageerror', (e) => console.log('pageerror', e.message));
    await page.setContent('<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>');
    const problems = await page.evaluate(pageRender, { files: { ...files, 'Check.dc.html': b.html }, board: 'Check.dc.html', props: {} });
    if (problems.length) console.log('problems', problems);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(600);
    const shot = await page.screenshot({ fullPage: true });
    fs.writeFileSync(`preview/symcheck-${theme}.png`, shot);
    const res = await page.evaluate(analyse, { url: 'data:image/png;base64,' + shot.toString('base64'), cards: b.cards, W, H });
    res.forEach((r) => (r.theme = theme));
    all.push(...res);
    await page.close();
  }
  await br.close();
  fs.writeFileSync('symcheck.json', JSON.stringify(all));
  // Report.
  const bad = all.filter((r) => !r.off || Math.abs(r.off[0]) > 1.5 || Math.abs(r.off[1]) > 1.5 || r.idx > 1.5 || (INDIAN.has(r.trim) && r.art > 1.5));
  console.log(`${all.length} cards checked, ${bad.length} outside 1.5px`);
  const byTrim = {};
  for (const r of all) {
    const t = (byTrim[r.trim] ||= { off: 0, idx: 0, art: 0, heights: [] });
    if (r.off) t.off = Math.max(t.off, Math.abs(r.off[0]), Math.abs(r.off[1]));
    t.idx = Math.max(t.idx, r.idx);
    if (INDIAN.has(r.trim)) t.art = Math.max(t.art, r.art);
    if (/^[0-58]$/.test(r.face) && r.faces === 'colour') t.heights.push(r.ch);
  }
  for (const [t, v] of Object.entries(byTrim)) {
    const hs = v.heights.sort((a, b) => a - b);
    console.log(t.padEnd(6), `centre off max ${v.off.toFixed(1)}px  index sym max ${v.idx}px  art sym max ${v.art}px  digit height ${hs[0]}-${hs[hs.length - 1]}px (target ${Math.round(0.46 * W)})`);
  }
  for (const r of bad.slice(0, 40)) console.log('  BAD', r.theme, r.trim, r.faces, r.face, r.color, 'off', r.off && r.off.map((v) => v.toFixed(1)).join(','), 'idx', r.idx, 'art', r.art);
})().catch((e) => { console.error(e); process.exit(1); });
