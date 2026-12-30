// node tests/e2e/tools/home-shot.mjs <url | local> <out-prefix> [dark|light] [WxH[@dpr],...] [style id saved first, e.g. kolam]
// Screenshots the home page at each size once the entrance animations have finished.
import { build, launch, serve } from '../lib.mjs';

const [where, out, scheme = 'dark', sizes = '1270x670@1.5,390x844', style = ''] = process.argv.slice(2);
let server = null;
if (where === 'local') { await build(); server = await serve(); }
const url = server ? server.url : where;
const browser = await launch();
for (const s of sizes.split(',')) {
  const [size, dpr] = s.split('@');
  const [w, h] = size.split('x').map(Number);
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, isMobile: w < 900, hasTouch: w < 900, deviceScaleFactor: Number(dpr) || (w < 900 ? 2 : 1) });
  if (style) await ctx.addInitScript((s) => localStorage.setItem('kalesh.style', JSON.stringify(s)), style);
  const page = await ctx.newPage();
  await page.goto(url);
  await page.getByRole('button', { name: 'Create room' }).waitFor();
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${out}-${scheme}-${w}x${h}.png` });
  await ctx.close();
}
await browser.close();
await server?.stop();
