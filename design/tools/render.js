// Local preview of the design canvas boards: expands the x-dc templates in a headless browser and screenshots each board.
// Usage: node render.js [BoardName ...]   (no names = every board in canvas.json)
const fs = require('fs');
const path = require('path');
const { chromium } = require(process.env.PLAYWRIGHT_CORE);
const DIR = 'scratch/kalesh-canvas/project';
const OUT = 'scratch/kalesh/preview';
fs.mkdirSync(OUT, { recursive: true });

const canvas = JSON.parse(fs.readFileSync(path.join(DIR, 'canvas.json'), 'utf8'));
const files = {};
for (const f of fs.readdirSync(DIR)) if (f.endsWith('.dc.html')) files[f] = fs.readFileSync(path.join(DIR, f), 'utf8');
const want = process.argv.slice(2);
const boards = Object.entries(canvas.boards).filter(([f]) => !want.length || want.includes(f.replace('.dc.html', '')));

const { pageRender } = require('./dcrender.js');

(async () => {
  const br = await chromium.launch({ executablePath: process.env.CHROME });
  for (const [f, b] of boards) {
    const variants = [{}];
    const spec = JSON.parse((files[f].match(/data-props='([^']*)'/) || [, '{}'])[1]);
    if (spec.cards) variants.push({ cards: spec.cards.default === 'colourful' ? 'neon' : 'colourful' });
    for (const props of variants) {
      const page = await br.newPage({ viewport: { width: b.w, height: b.h } });
      page.on('pageerror', (e) => console.log(f, 'pageerror', e.message));
      await page.setContent('<!doctype html><html><head><meta charset="utf-8"></head><body></body></html>');
      const problems = await page.evaluate(pageRender, { files, board: f, props });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(400);
      const suffix = props.cards ? '-' + props.cards : '';
      const clip = process.env.CLIP ? (([x, y, width, height]) => ({ x, y, width, height }))(process.env.CLIP.split(',').map(Number)) : undefined;
      await page.screenshot({ path: `${OUT}/${f.replace('.dc.html', '')}${suffix}${clip ? '-clip' : ''}.png`, clip });
      if (problems.length) console.log(f, suffix, 'problems:', problems.join('; '));
      await page.close();
    }
    console.log('shot', f);
  }
  await br.close();
})().catch((e) => { console.error(e); process.exit(1); });
