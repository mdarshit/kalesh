// Privacy mode: switched on in the Rules tab, no seat shows how many cards it holds.
import assert from 'node:assert/strict';
import { shotPath } from './lib.mjs';

export default async function privacy({ url, browser }) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: 'dark' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.goto(`${url}/solo?speed=0.3`);
    await page.getByRole('tab', { name: 'Rules' }).click();
    const mode = page.getByRole('radiogroup', { name: 'Privacy mode' });
    await mode.getByRole('radio', { name: 'On' }).click();
    assert.equal(await mode.getByRole('radio', { name: 'On' }).getAttribute('aria-checked'), 'true');
    await page.screenshot({ path: shotPath('privacy-rules-390x844') });
    await page.getByRole('button', { name: 'Start game' }).click();
    await page.getByRole('group', { name: /^Your hand, 7 cards$/ }).waitFor({ timeout: 10_000 });
    const seats = await page.locator('[data-seat]').evaluateAll((els) => els.map((e) => ({ label: e.getAttribute('aria-label'), text: e.textContent })));
    assert.equal(seats.length, 3);
    for (const s of seats) {
      assert.match(s.label, /^[^,]+, cards hidden/, `seat label ${s.label}`);
      assert.doesNotMatch(s.text, /\d/, `seat shows a number: ${s.text}`);
    }
    await page.waitForTimeout(600);
    await page.screenshot({ path: shotPath('privacy-table-390x844') });
    assert.deepEqual(errors, []);
  } finally {
    await ctx.close();
  }
}
