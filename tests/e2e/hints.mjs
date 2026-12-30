// The table shows the colour in play, and Hints (lifted playable cards) can be switched off and on.
import assert from 'node:assert/strict';
import { shotPath } from './lib.mjs';

async function handSize(page) {
  const l = await page.getByRole('group', { name: /^Your hand/ }).getAttribute('aria-label');
  return Number(/(\d+)/.exec(l)[1]);
}
async function tap(loc) {
  try { await loc.first().click({ timeout: 2500 }); return true; } catch { return false; }
}

export default async function hints({ url, browser }) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.goto(`${url}/solo?speed=0.3`);
    await page.getByRole('button', { name: 'Start game' }).click();
    await page.getByRole('group', { name: /^Your hand, 7 cards$/ }).waitFor({ timeout: 10_000 });
    await page.getByRole('img', { name: /^Colour in play: (Red|Yellow|Green|Blue)$/ }).waitFor({ timeout: 5_000 });
    const toggle = page.getByRole('button', { name: 'Hints' });
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true', 'hints start on');

    // Wait for a turn of ours with something to play; draw on the others.
    const playable = page.getByRole('group', { name: /^Your hand/ }).getByRole('button', { name: /, playable$/ });
    let found = false, draws = 0;
    for (let i = 0; i < 100 && !found; i++) {
      if (await page.getByText('Your turn', { exact: true }).isVisible().catch(() => false)) {
        if ((await playable.count()) > 0) { found = true; break; }
        // House rule Draw 1 (the default): one tap on Draw takes exactly one card.
        const before = await handSize(page);
        if (await tap(page.getByRole('button', { name: 'Draw', exact: true }))) {
          await page.waitForFunction((n) => /Your hand, (\d+)/.exec(document.querySelector('[aria-label^="Your hand"]')?.getAttribute('aria-label') ?? '')?.[1] !== String(n), before, { timeout: 5_000 });
          assert.equal(await handSize(page), before + 1, 'Draw took more than one card');
          draws++;
        } else await tap(page.getByRole('button', { name: /^Draw \d+$/ }));
        await tap(page.getByRole('button', { name: 'Keep' }));
      }
      await page.waitForTimeout(300);
    }
    assert.ok(found, 'never had a playable card on our turn');
    console.log(`  drew ${draws} time(s) before a playable turn`);
    await page.screenshot({ path: shotPath('hints-on-1440x900') });
    const lifted = await page.locator('.k-card[data-ok="1"]').count();
    assert.ok(lifted > 0);

    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-pressed'), 'false');
    assert.equal(await playable.count(), 0, 'cards still marked playable with hints off');
    assert.equal(await page.locator('.k-card[data-ok="1"]').count(), 0, 'cards still lifted with hints off');
    await page.screenshot({ path: shotPath('hints-off-1440x900') });

    await page.reload();
    await page.getByRole('group', { name: /^Your hand/ }).waitFor({ timeout: 10_000 });
    assert.equal(await page.getByRole('button', { name: 'Hints' }).getAttribute('aria-pressed'), 'false', 'the choice is kept');
    await page.getByRole('button', { name: 'Hints' }).click();
    assert.equal(await page.getByRole('button', { name: 'Hints' }).getAttribute('aria-pressed'), 'true');

    // Draw 1 (the default house rule): on our turn one tap on Draw takes exactly one card, even when we could play.
    let checked = false;
    for (let i = 0; i < 100 && !checked; i++) {
      const draw = page.getByRole('button', { name: 'Draw', exact: true });
      if (await draw.isVisible().catch(() => false)) {
        const before = await handSize(page);
        if (await tap(draw)) {
          await page.waitForFunction((n) => /Your hand, (\d+)/.exec(document.querySelector('[aria-label^="Your hand"]')?.getAttribute('aria-label') ?? '')?.[1] !== String(n), before, { timeout: 5_000 });
          assert.equal(await handSize(page), before + 1, 'Draw took more than one card');
          checked = true;
        }
      } else await tap(page.getByRole('button', { name: /^Draw \d+$/ }));
      await page.waitForTimeout(300);
    }
    assert.ok(checked, 'never got a turn to draw on');
    assert.deepEqual(errors, []);
  } finally {
    await ctx.close();
  }
}
