// Card animations: a +4 at 390x844 with the CPU slowed 4x stays smooth (95th percentile frame under 20 ms) and
// animates only transform and opacity. Also screenshots of the flying cards, a Skipped stamp and the confetti.
import assert from 'node:assert/strict';
import { shotPath } from './lib.mjs';

const BAD = ['left', 'top', 'right', 'bottom', 'width', 'height', 'filter', 'margin', 'padding'];

async function open(browser, url, w, h, scheme) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: w < 900, hasTouch: w < 900, colorScheme: scheme });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${url}/dev/fx`);
  await page.getByRole('group', { name: /^Your hand/ }).waitFor();
  await page.waitForFunction(() => typeof window.kaleshFx === 'function');
  // Measure the animation, not a font arriving: Truck Art's title loads its Devanagari face on first paint.
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  return { ctx, page, errors };
}

/** Runs one scripted moment and records frame gaps and every animated property for ms milliseconds. */
function record(page, name, ms) {
  return page.evaluate(async ({ name, ms }) => {
    const gaps = [];
    const props = new Set();
    let last = 0;
    const end = performance.now() + ms;
    await new Promise((done) => {
      const tick = (t) => {
        if (last) gaps.push(t - last);
        last = t;
        for (const a of document.getAnimations()) {
          if (a.transitionProperty) props.add(a.transitionProperty);
          for (const k of a.effect?.getKeyframes?.() ?? []) for (const p of Object.keys(k)) if (!['offset', 'easing', 'composite', 'computedOffset'].includes(p)) props.add(p);
        }
        if (t < end) requestAnimationFrame(tick); else done();
      };
      requestAnimationFrame(tick);
      window.kaleshFx(name);
    });
    return { gaps, props: [...props] };
  }, { name, ms });
}

export default async function fx({ url, browser }) {
  {
    const { ctx, page, errors } = await open(browser, url, 390, 844, 'dark');
    try {
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      const { gaps, props } = await record(page, 'wild4', 2200);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      const sorted = [...gaps].sort((a, b) => a - b);
      const p95 = sorted[Math.floor(sorted.length * 0.95)];
      console.log(`fx: ${gaps.length} frames, p95 ${p95.toFixed(1)} ms, animated: ${props.join(', ')}`);
      assert.ok(p95 < 20, `95th percentile frame ${p95.toFixed(1)} ms`);
      assert.ok(props.includes('transform'), 'something should animate');
      for (const p of props) assert.ok(!BAD.includes(p), `animates ${p}`);
      // The same moment again, for pictures.
      await page.evaluate(() => window.kaleshFx('reset'));
      await page.evaluate(() => window.kaleshFx('wild4'));
      await page.waitForTimeout(720);
      await page.screenshot({ path: shotPath('fx-wild4-390x844') });
      await page.waitForTimeout(1500);
      await page.evaluate(() => window.kaleshFx('skip'));
      await page.waitForTimeout(450);
      await page.screenshot({ path: shotPath('fx-skip-390x844') });
      // Marked away after missed turns: an I'm back button brings you back.
      await page.evaluate(() => window.kaleshFx('away'));
      await page.getByRole('button', { name: "I'm back" }).click({ force: true });   // it pulses, so it is never still
      await page.getByRole('button', { name: "I'm back" }).waitFor({ state: 'detached', timeout: 3000 });
      assert.deepEqual(errors, []);
    } finally {
      await ctx.close();
    }
  }
  {
    const { ctx, page, errors } = await open(browser, url, 1440, 900, 'light');
    try {
      await page.evaluate(() => window.kaleshFx('kalesh'));
      await page.waitForTimeout(450);
      await page.screenshot({ path: shotPath('fx-kalesh-1440x900') });
      await page.waitForTimeout(1200);
      const { props } = await record(page, 'win', 900);
      for (const p of props) assert.ok(!BAD.includes(p), `animates ${p}`);
      await page.screenshot({ path: shotPath('fx-win-1440x900') });
      assert.deepEqual(errors, []);
    } finally {
      await ctx.close();
    }
  }
}
