// Brutal deck: pick it in the Rules tab (house rules hide, "Out at" shows), then play a solo game to the end
// at a phone and a laptop size, naming roulette colours and swapping on 7s, with no page errors.
import assert from 'node:assert/strict';
import { shotPath } from './lib.mjs';

const SIZES = [[390, 844, 'dark'], [1440, 900, 'light']];

async function visible(loc) {
  try { return await loc.first().isVisible(); } catch { return false; }
}
async function tap(loc) {
  try { await loc.first().click({ timeout: 2500 }); return true; } catch { return false; }
}

export default async function brutal({ url, browser }) {
  for (const [w, h, colorScheme] of SIZES) {
    const tag = `brutal-${w}x${h}`;
    const phone = w < 600;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: phone ? 2 : 1, isMobile: phone, hasTouch: phone, colorScheme });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    try {
      await page.goto(`${url}/solo?speed=0.3`);
      const deck = page.getByRole('radiogroup', { name: 'Deck' });
      assert.equal(await deck.getByRole('radio', { name: 'Classic' }).getAttribute('aria-checked'), 'true');
      assert.ok(await visible(page.getByRole('button', { name: /^House rules/ })), `${tag}: Classic shows house rules`);
      await deck.getByRole('radio', { name: 'Brutal' }).click();
      assert.equal(await deck.getByRole('radio', { name: 'Brutal' }).getAttribute('aria-checked'), 'true');
      assert.equal(await page.getByRole('button', { name: /^House rules/ }).count(), 0, `${tag}: Brutal hides house rules`);
      const scoring = page.getByRole('radiogroup', { name: 'Scoring' });
      assert.equal(await scoring.getByRole('radio', { name: 'One round' }).getAttribute('aria-checked'), 'true');
      assert.equal(await scoring.getByRole('radio', { name: 'Lowest at 500' }).count(), 0);
      const outAt = page.getByRole('radiogroup', { name: 'Out at' });
      assert.equal(await outAt.getByRole('radio', { name: '25' }).getAttribute('aria-checked'), 'true');
      await outAt.getByRole('radio', { name: '20' }).click();
      await page.screenshot({ path: shotPath(`${tag}-setup`), fullPage: true });
      await page.getByRole('button', { name: 'Start game' }).click();

      const hand = page.getByRole('group', { name: /^Your hand, \d+ cards?$/ });
      await hand.waitFor({ timeout: 10_000 });
      assert.equal(await hand.getAttribute('aria-label'), 'Your hand, 7 cards');
      const over = page.getByRole('dialog', { name: 'Round over' });
      const seen = { named: false, out: false, shot: false };
      const until = Date.now() + 300_000;
      for (;;) {
        if (Date.now() >= until) {
          await page.screenshot({ path: shotPath(`${tag}-stuck`) });
          assert.fail(`${tag}: the game did not end in time`);
        }
        if (await visible(over)) break;
        const name = page.getByRole('dialog', { name: 'Name a colour' });
        if (await visible(name)) {
          if (!seen.named) { seen.named = true; await page.screenshot({ path: shotPath(`${tag}-name-colour`) }); }
          await tap(name.getByRole('button', { name: 'Red', exact: true }));
          continue;
        }
        if (await visible(page.getByRole('dialog', { name: 'Pick a colour' }))) { await tap(page.getByRole('button', { name: 'Red', exact: true })); continue; }
        const target = page.getByRole('dialog', { name: 'Swap hands with' });
        if (await visible(target)) { await tap(target.getByRole('button')); continue; }
        if (await visible(page.getByRole('button', { name: 'Kalesh!' }))) { await tap(page.getByRole('button', { name: 'Kalesh!' })); continue; }
        if (!seen.out && await visible(page.getByRole('group', { name: /out this round/ }))) {
          seen.out = true;
          await page.screenshot({ path: shotPath(`${tag}-knocked-out`) });
        }
        const playable = hand.getByRole('button', { name: /, playable$/ });
        if (await playable.count()) { await tap(playable); continue; }
        const draw = page.getByRole('button', { name: /^Draw( \d+)?$/ });
        if (await visible(draw)) {
          if (!seen.shot) { seen.shot = true; await page.screenshot({ path: shotPath(`${tag}-mid`) }); }
          await tap(draw);
          continue;
        }
        assert.equal(await page.getByRole('button', { name: 'Keep' }).count(), 0, `${tag}: Brutal never offers Keep`);
        await page.waitForTimeout(120);
      }
      const text = await over.innerText();
      assert.match(text, /won the (round|game)/);
      assert.match(text, /Points/);
      await page.waitForTimeout(500);
      await page.screenshot({ path: shotPath(`${tag}-end`) });
      assert.deepEqual(errors, [], `${tag}: page errors`);
    } finally {
      await ctx.close();
    }
  }
}
