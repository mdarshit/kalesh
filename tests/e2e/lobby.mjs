// The Create room screen is the room: the code sits in the middle of the table, players appear on seats around it,
// the host can remove a bot from its seat, and nothing in the settings panel sits under the scroll bar.
import assert from 'node:assert/strict';
import { shotPath } from './lib.mjs';

const SIZES = [[1440, 900], [1920, 1080], [1270, 670], [390, 844], [844, 390], [750, 340]];

async function checkPanel(page, tag) {
  // Every control's right edge stays left of the scroll bar (clientWidth leaves the bar out).
  const bad = await page.evaluate(() => {
    const sc = document.querySelector('aside .k-panel');
    if (!sc) return ['no panel'];
    const r = sc.getBoundingClientRect();
    const right = r.left + sc.clientLeft + sc.clientWidth;
    return [...sc.querySelectorAll('[role=radiogroup], button, [role=tablist]')].map((e) => [e.getAttribute('aria-label') ?? e.textContent?.slice(0, 20), e.getBoundingClientRect().right])
      .filter(([, x]) => x > right + 0.5).map(([n, x]) => `${n} ends at ${x}, panel content ends at ${right}`);
  });
  assert.deepEqual(bad, [], `${tag}: under the scroll bar`);
}

export default async function lobby({ url, browser }) {
  for (const [w, h] of SIZES) {
    const tag = `lobby-${w}x${h}`;
    const phone = w < 600 || h < 500;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone, colorScheme: 'dark' });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    try {
      await page.goto(url);
      await page.getByLabel('Your name').fill('Asha');
      await page.getByRole('button', { name: 'Create room' }).click();
      await page.waitForURL(/\/r\/[A-HJKMNP-Z2-9]{4}$/);
      // The code is in the middle of the table.
      const code = await page.getByRole('heading', { name: /^Room code/ }).boundingBox();
      const table = await page.getByRole('region', { name: 'Table' }).boundingBox();
      assert.ok(code && table);
      const cx = code.x + code.width / 2;
      assert.ok(Math.abs(cx - (table.x + table.width / 2)) < table.width * 0.08, `${tag}: code not centred (${cx} in ${JSON.stringify(table)})`);
      // Seats: you plus three empty ones; bots take seats as they are added.
      assert.equal(await page.locator('[data-lobby-seat]').count(), 4);
      assert.equal(await page.getByRole('group', { name: 'Empty seat' }).count(), 3);
      await page.getByRole('button', { name: 'Add Normal bot' }).click();
      await page.getByRole('button', { name: 'Add Hard bot' }).click();
      await page.getByText('Bot, Hard').waitFor();
      assert.equal(await page.getByRole('group', { name: 'Empty seat' }).count(), 1);
      await page.waitForTimeout(500);
      await checkPanel(page, tag);
      await page.screenshot({ path: shotPath(`${tag}-rules`) });
      // The host removes a bot from its seat.
      const bots = await page.getByRole('button', { name: / options$/ }).count();
      assert.equal(bots, 2);
      await page.getByRole('button', { name: / options$/ }).last().click();
      await page.getByRole('button', { name: /^Remove / }).click();
      await page.waitForFunction(() => document.querySelectorAll('[aria-label$=" options"]').length === 1);
      // Style: the tiles fit, and the table takes the new style.
      await page.getByRole('tab', { name: 'Style' }).click();
      assert.equal(await page.getByRole('radio', { name: 'Truck Art' }).getAttribute('aria-checked'), 'true', 'new rooms start in Truck Art');
      await page.getByRole('radio', { name: 'Warli' }).click();
      await page.waitForFunction(() => document.querySelector('[role=radio][aria-label="Warli"]')?.getAttribute('aria-checked') === 'true', null, { timeout: 5_000 });
      await page.waitForTimeout(400);
      await checkPanel(page, `${tag} style`);
      await page.screenshot({ path: shotPath(`${tag}-style`) });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(overflow <= 0, `${tag}: page scrolls sideways by ${overflow}`);
      assert.deepEqual(errors, []);
    } finally {
      await ctx.close();
    }
  }
}
