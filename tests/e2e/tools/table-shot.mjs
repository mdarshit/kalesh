// Screenshot the solo table at one window size with a chosen number of bots, and report where the top-bar
// buttons and the opponents' name pills sit, plus how wide the stage is against the window.
// node tests/e2e/tools/table-shot.mjs <url | local> <width> <height> <bots> <out-prefix> [dark|light] [style name, e.g. "Neon Line"]
// Several sizes: pass <width> and <height> as comma lists of the same length; each shot is <out-prefix>-<w>x<h>.png.
// "local" builds the e2e bundle and serves it here; a URL tests a running server (E2E_RESOLVE for a private name).
import { build, launch, serve } from '../lib.mjs';

const [where, ws, hs, bots, out, scheme = 'light', styleName] = process.argv.slice(2);
let server = null;
if (where === 'local') { await build(); server = await serve(); }
const url = server ? server.url : where;
const browser = await launch();
const hl = hs.split(',');
for (const [i, w] of ws.split(',').entries()) {
const h = hl[i];
const ctx = await browser.newContext({ viewport: { width: Number(w), height: Number(h) }, colorScheme: scheme });
const page = await ctx.newPage();
await page.goto(`${url}/solo?speed=0.3`);
if (styleName) {
  await page.getByRole('tab', { name: 'Style' }).click();
  await page.getByRole('radio', { name: styleName }).first().click();
}
for (const name of ['Chintu', 'Golu', 'Pinky'].slice(0, 3 - Number(bots))) {
  await page.getByRole('button', { name: `${name} options` }).click();
  await page.getByRole('button', { name: `Remove ${name}` }).click();
}
await page.getByRole('button', { name: 'Start game' }).click();
await page.getByRole('group', { name: /^Your hand/ }).waitFor();
await page.waitForTimeout(1500);
const info = await page.evaluate(() => {
  const r = (el) => { const b = el.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.right), Math.round(b.bottom)]; };
  const buttons = [...document.querySelectorAll('button')].filter((b) => ['React', 'Log', 'Hints', 'Sound', 'Leave'].some((n) => b.textContent.trim() === n || b.getAttribute('aria-label') === n)).map((b) => [b.textContent.trim() || b.getAttribute('aria-label'), r(b)]);
  const names = [...document.querySelectorAll('[data-seat] > span[aria-hidden="true"]')].map((s) => [s.textContent, r(s)]);
  const scene = document.querySelector('[data-fx="shaker"]')?.parentElement;
  return { window: [innerWidth, innerHeight], stage: scene ? r(scene) : null, buttons, names };
});
console.log(JSON.stringify(info));
await page.screenshot({ path: `${out}-${w}x${h}.png` });
await ctx.close();
}
await browser.close();
await server?.stop();
