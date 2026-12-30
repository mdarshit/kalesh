// node tests/e2e/tools/home-batch.mjs <out-dir> name:scheme:WxH@dpr[:style] ...  Serves the built e2e bundle once and screenshots the home for each spec.
import { launch, serve } from '../lib.mjs';
const [dir, ...shots] = process.argv.slice(2);
const server = await serve();
const browser = await launch();
for (const spec of shots) {
  const [name, scheme, size, style] = spec.split(':');
  const [wh, dpr] = size.split('@');
  const [w, h] = wh.split('x').map(Number);
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: scheme, isMobile: w < 900, hasTouch: w < 900, deviceScaleFactor: Number(dpr) || 1 });
  if (style) await ctx.addInitScript((s) => localStorage.setItem('kalesh.style', JSON.stringify(s)), style);
  const page = await ctx.newPage();
  await page.goto(server.url);
  await page.getByRole('button', { name: 'Create room' }).waitFor();
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `${dir}/${name}.png`, fullPage: true });
  await ctx.close();
}
await browser.close();
await server.stop();
