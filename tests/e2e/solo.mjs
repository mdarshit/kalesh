// Solo play at four screen sizes: start against 3 Normal bots, play legal cards (Red for wilds) or draw
// until the round ends, check the round-end points, and check a reload mid-game keeps the same hand.
import assert from 'node:assert/strict';
import { shotPath } from './lib.mjs';

// Light and dark alternate; 390x664 is an upright phone with the browser's own bars showing.
const SIZES = [[1920, 1080, 'dark'], [1440, 900, 'light'], [390, 844, 'light'], [844, 390, 'dark'], [390, 664, 'dark']];

async function visible(loc) {
  try { return await loc.first().isVisible(); } catch { return false; }
}
async function tap(loc) {
  try { await loc.first().click({ timeout: 2500 }); return true; } catch { return false; }
}
async function handLabels(hand) {
  return (await hand.getByRole('button').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')))).map((l) => l.replace(/, playable$/, '')).sort();
}

export default async function solo({ url, browser }) {
  // SOLO_ONLY=390x844 runs one size, for a quick check.
  for (const [w, h, colorScheme] of SIZES.filter(([w, h]) => !process.env.SOLO_ONLY || process.env.SOLO_ONLY === `${w}x${h}`)) {
    const tag = `solo-${w}x${h}`;
    const phone = w < 600 || h < 500;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone, colorScheme });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    try {
      await page.goto(`${url}/solo?speed=0.3`);
      // The solo screen is the Create room screen: 3 Normal bots by default.
      assert.equal(await page.getByText('Bot, Normal').count(), 3);
      await page.screenshot({ path: shotPath(`${tag}-setup`) });
      await page.getByRole('button', { name: 'Start game' }).click();
      const hand = page.getByRole('group', { name: /^Your hand, \d+ cards?$/ });
      await hand.waitFor({ timeout: 10_000 });
      assert.equal(await hand.getAttribute('aria-label'), 'Your hand, 7 cards');
      await page.waitForTimeout(400);
      await page.screenshot({ path: shotPath(`${tag}-start`) });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(overflow <= 0, `${tag}: page scrolls sideways by ${overflow}px`);

      let myTurns = 0, reloaded = false, logShot = false;
      const roundOver = page.getByRole('dialog', { name: 'Round over' });
      const until = Date.now() + 240_000;
      for (;;) {
        if (Date.now() >= until) {
          await page.screenshot({ path: shotPath(`${tag}-stuck`) });
          assert.fail(`${tag}: round did not end in time`);
        }
        if (await visible(roundOver)) break;
        if (await visible(page.getByRole('dialog', { name: 'Pick a colour' }))) { await tap(page.getByRole('button', { name: 'Red', exact: true })); continue; }
        const target = page.getByRole('dialog', { name: 'Swap hands with' });
        if (await visible(target)) { await tap(target.getByRole('button')); continue; }
        if (await visible(page.getByRole('button', { name: 'Kalesh!' }))) { await tap(page.getByRole('button', { name: 'Kalesh!' })); continue; }
        if (await visible(page.getByRole('button', { name: /^Take \d+$/ }))) { await tap(page.getByRole('button', { name: /^Take \d+$/ })); continue; }
        const draw = page.getByRole('button', { name: /^Draw( \d+)?$/ });
        const mine = await visible(draw);
        if (mine) {
          myTurns++;
          if (myTurns === 3) await page.screenshot({ path: shotPath(`${tag}-mid`) });
          if (myTurns === 4 && !logShot) {
            logShot = true;
            await tap(page.getByRole('button', { name: 'Log' }));
            await page.getByRole('dialog', { name: 'Log' }).waitFor();
            await page.screenshot({ path: shotPath(`${tag}-log`) });
            await tap(page.getByRole('dialog', { name: 'Log' }).getByRole('button', { name: 'Close' }));
            continue;
          }
          if (myTurns === 5 && !reloaded) {
            reloaded = true;
            const before = await handLabels(hand);
            await page.reload();
            await hand.waitFor({ timeout: 10_000 });
            assert.deepEqual(await handLabels(hand), before, `${tag}: reload changed the hand`);
            continue;
          }
        }
        const playable = hand.getByRole('button', { name: /, playable$/ });
        if (await playable.count()) { await tap(playable); continue; }
        if (await visible(page.getByRole('button', { name: 'Keep' }))) { await tap(page.getByRole('button', { name: 'Keep' })); continue; }
        if (mine) { await tap(draw); continue; }
        await page.waitForTimeout(120);
      }
      assert.ok(reloaded, `${tag}: never reached a fifth turn to test the reload`);
      const text = await roundOver.innerText();
      assert.match(text, /Points/);
      assert.match(text, /\+\d+/);
      await page.waitForTimeout(500);
      await page.screenshot({ path: shotPath(`${tag}-round-end`) });
      // Tapping cards must never scroll the table out of place.
      const shift = await page.evaluate(() => [...document.querySelectorAll('div')].filter((d) => d.scrollTop > 0 && getComputedStyle(d).overflowX !== 'auto').length);
      assert.equal(shift, 0, `${tag}: the table scrolled`);
      assert.deepEqual(errors, [], `${tag}: page errors`);
    } finally {
      await ctx.close();
    }
  }
}
