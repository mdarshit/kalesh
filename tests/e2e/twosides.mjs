// Two Sides deck: pick it in the Rules tab (Older start hides, the 7-0 row says there are no 0s), then play a solo game
// at a phone and a laptop size until a Flip turns everything over. Checks the side, the colour names on each side,
// the faces down on the seats and the deck, and that nothing errors. Screenshots the light and the dark side.
import assert from 'node:assert/strict';
import { shotPath } from './lib.mjs';

const SIZES = [[390, 844, 'dark', 2], [1270, 670, 'light', 1.5]];
const LIGHT = ['Red', 'Yellow', 'Green', 'Blue'], DARK = ['Pink', 'Teal', 'Orange', 'Purple'];

async function visible(loc) {
  try { return await loc.first().isVisible(); } catch { return false; }
}
/** The side up and the colour in play, read together (a bot may flip between two separate reads). */
const now = (page) => page.evaluate(() => ({
  side: document.querySelector('[data-side]')?.getAttribute('data-side'),
  colour: document.querySelector('[aria-label^="Colour in play: "]')?.getAttribute('aria-label')?.replace('Colour in play: ', '') ?? null,
  tiles: [...document.querySelectorAll('[role="dialog"] button')].map((b) => b.textContent),
  deck: document.querySelector('[aria-label^="Draw pile"]')?.getAttribute('aria-label') ?? '',
  fans: document.querySelectorAll('[data-fan="faces"]').length,
}));

async function tap(loc) {
  try { await loc.first().click({ timeout: 2500 }); return true; } catch { return false; }
}

export default async function twosides({ url, browser }) {
  for (const [w, h, colorScheme, dpr] of SIZES) {
    const tag = `twosides-${w}x${h}`;
    const phone = w < 600;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: phone, hasTouch: phone, colorScheme });
    const page = await ctx.newPage();
    // Count the Flip animation's card turns (transform only, about 400 ms in all).
    await page.addInitScript(() => {
      const animate = Element.prototype.animate;
      window.__turns = [];
      Element.prototype.animate = function (frames, opts) {
        if (JSON.stringify(frames).includes('rotateY')) window.__turns.push({ end: (opts?.duration ?? 0) + (opts?.delay ?? 0), props: Object.keys(frames[0]) });
        return animate.call(this, frames, opts);
      };
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    try {
      await page.goto(`${url}/solo?speed=0.3`);
      const deck = page.getByRole('radiogroup', { name: 'Deck' });
      await deck.getByRole('radio', { name: 'Two Sides' }).click();
      assert.equal(await deck.getByRole('radio', { name: 'Two Sides' }).getAttribute('aria-checked'), 'true');
      await page.getByRole('button', { name: /^House rules/ }).click();
      assert.equal(await page.getByRole('radiogroup', { name: 'Older start rules' }).count(), 0, `${tag}: Two Sides hides Older start`);
      assert.ok(await visible(page.getByText(/no 0s/)), `${tag}: the 7-0 row says Two Sides has no 0s`);
      await page.screenshot({ path: shotPath(`${tag}-setup`), fullPage: true });
      await page.getByRole('button', { name: 'Start game' }).click();

      const hand = page.getByRole('group', { name: /^Your hand, \d+ cards?$/ });
      await hand.waitFor({ timeout: 10_000 });
      const seen = { light: false, dark: false, darkPicker: false };
      const until = Date.now() + 240_000;
      let after = 0;   // moves made on the dark side
      for (;;) {
        if (Date.now() >= until) {
          await page.screenshot({ path: shotPath(`${tag}-stuck`) });
          assert.fail(`${tag}: no Flip in time`);
        }
        if (seen.dark && after >= 3) break;
        const { side, colour } = await now(page);
        const names = side === 'dark' ? DARK : LIGHT;
        if (colour) assert.ok(names.includes(colour), `${tag}: ${colour} named on the ${side} side`);
        if (side === 'light' && !seen.light && await visible(page.getByRole('button', { name: /^Draw( \d+)?$/ }))) {
          const at = await now(page);
          if (at.side === 'light') {
            seen.light = true;
            assert.ok(at.fans > 0, `${tag}: the seats show their faces down`);
            assert.match(at.deck, new RegExp(`, (${DARK.join('|')}|Wild).* showing$`), `${tag}: the deck shows a dark face`);
            await page.screenshot({ path: shotPath(`${tag}-light`) });
          }
        }
        if (side === 'dark' && !seen.dark) {
          await page.waitForTimeout(700);
          const turns = await page.evaluate(() => window.__turns);
          assert.ok(turns.length >= 8, `${tag}: the Flip turned ${turns.length} cards`);
          assert.ok(turns.every((x) => x.end <= 420 && x.props.join() === 'transform'), `${tag}: Flip turns are transform only and end by 420 ms`);
          // A bot may flip back, or a new round deal light side up, during the wait: check only while still dark.
          const at = await now(page);
          if (at.side === 'dark') {
            seen.dark = true;
            assert.match(at.deck, new RegExp(`, (${LIGHT.join('|')}|Wild).* showing$`), `${tag}: the deck shows a light face (${at.deck})`);
            await page.screenshot({ path: shotPath(`${tag}-dark`) });
          }
        }
        if (await visible(page.getByRole('dialog', { name: /^Round over|^Game over/ }))) {
          if (!await tap(page.getByRole('button', { name: /^Next round|^Rematch|^Play again/ }))) await page.waitForTimeout(300);
          continue;
        }
        const picker = page.getByRole('dialog', { name: /^Pick a colour|^Name a colour/ });
        if (await visible(picker)) {
          const at = await now(page);
          const want = at.side === 'dark' ? DARK : LIGHT;
          assert.ok(want.every((c) => at.tiles.includes(c)), `${tag}: picker on the ${at.side} side offers ${at.tiles.join(', ')}`);
          if (at.side === 'dark' && !seen.darkPicker) { seen.darkPicker = true; await page.screenshot({ path: shotPath(`${tag}-dark-picker`) }); }
          await tap(picker.getByRole('button', { name: want[0], exact: true }));
          if (seen.dark) after++;
          continue;
        }
        const target = page.getByRole('dialog', { name: 'Swap hands with' });
        if (await visible(target)) { await tap(target.getByRole('button')); continue; }
        if (await visible(page.getByRole('button', { name: 'Kalesh!' }))) { await tap(page.getByRole('button', { name: 'Kalesh!' })); continue; }
        const flip = hand.getByRole('button', { name: /Flip, playable$/ });
        const playable = hand.getByRole('button', { name: /, playable$/ });
        if (await flip.count()) { if (await tap(flip) && seen.dark) after++; continue; }
        if (await playable.count()) { if (await tap(playable) && seen.dark) after++; continue; }
        const keep = page.getByRole('button', { name: 'Keep' });
        if (await visible(keep)) { await tap(keep); continue; }
        const draw = page.getByRole('button', { name: /^Draw( \d+)?$/ });
        if (await visible(draw)) { if (await tap(draw) && seen.dark) after++; continue; }
        await page.waitForTimeout(120);
      }
      assert.deepEqual(errors, [], `${tag}: page errors`);
    } finally {
      await ctx.close();
    }
  }
}
