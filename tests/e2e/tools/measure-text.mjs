// Measures the ink box of card labels in the 7 card fonts, with the app's own font files, as design/tools/measure.js
// does: [ink centre x offset, ink centre y offset, ink width, ink height] per 1px of font size, for a line-height 1 box.
// Also measures "+2" and "+4" to check the method against the stored FONT_METRICS. Run: node tests/e2e/tools/measure-text.mjs
// [--label TEXT ...] measures those labels instead of the default list (कलेश was measured this way for Truck Art backs).
import { build, launch, serve } from '../lib.mjs';
import { FONT_METRICS } from '../../../src/web/cards/metrics.ts';

const FONTS = {
  sg: ['700', "'Space Grotesk'"], rozha: ['400', "'Rozha One'"], eczar: ['800', 'Eczar'], poppins: ['700', 'Poppins'],
  laila: ['700', 'Laila'], kalam: ['700', 'Kalam'], baloo: ['800', "'Baloo 2'"],
};
const asked = process.argv.flatMap((a, i, all) => (a === '--label' && all[i + 1] ? [all[i + 1]] : []));
const NEW = asked.length ? asked : ['+1', '+5', '+6', '+10', '+?'];
const CHECK = ['+2', '+4', '5'];

if (!process.argv.includes('--no-build')) await build();
const server = await serve();
const browser = await launch();
try {
  const page = await browser.newPage();
  await page.goto(server.url);
  const out = await page.evaluate(async ({ FONTS, STR }) => {
    const res = {};
    const c = document.createElement('canvas').getContext('2d');
    for (const [k, [wt, fam]] of Object.entries(FONTS)) {
      const spec = `${wt} 1000px ${fam}`;
      await document.fonts.load(spec, STR.join(''));
      if (!document.fonts.check(spec, '0')) { res[k] = 'NOT LOADED'; continue; }
      c.font = spec;
      res[k] = {};
      for (const s of STR) {
        const m = c.measureText(s);
        const A = m.fontBoundingBoxAscent, D = m.fontBoundingBoxDescent;
        const base = (1000 - (A + D)) / 2 + A;
        const inkCy = base - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
        const inkCx = (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2;
        const r = (v) => Math.round(v) / 1000;
        res[k][s] = [r(inkCx - m.width / 2), r(inkCy - 500), r(m.actualBoundingBoxLeft + m.actualBoundingBoxRight), r(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent)];
      }
    }
    return res;
  }, { FONTS, STR: [...NEW, ...CHECK] });
  let worst = 0;
  for (const [k, v] of Object.entries(out)) {
    if (typeof v === 'string') throw new Error(`${k}: ${v}`);
    for (const s of CHECK) v[s].forEach((n, i) => { worst = Math.max(worst, Math.abs(n - FONT_METRICS[k].s[s][i])); });
  }
  console.log(`check against stored metrics: worst difference ${worst.toFixed(3)} per px of font size`);
  const add = Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Object.fromEntries(NEW.map((s) => [s, v[s]]))]));
  console.log(JSON.stringify(add));
} finally {
  await browser.close();
  await server.stop();
}
