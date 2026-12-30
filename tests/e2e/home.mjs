// Home: create a room, add a bot, start, and see your hand; a second visit to /r/CODE takes the seat back.
import assert from 'node:assert/strict';
import { shotPath } from './lib.mjs';

export default async function home({ url, browser }) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: 'dark' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.goto(url);
    await page.getByLabel('Your name').fill('Asha');
    // On a phone the menu cards fill most of the page: a couple of cards fit around them.
    await checkScatter(page, 2);
    await page.screenshot({ path: shotPath('home-390x844') });
    await page.getByRole('button', { name: 'Create room' }).click();
    await page.waitForURL(/\/r\/[A-HJKMNP-Z2-9]{4}$/);
    const code = page.url().slice(-4);
    await page.getByRole('button', { name: 'Add Normal bot' }).click();
    await page.getByRole('button', { name: 'Start game' }).click();
    const hand = page.getByRole('group', { name: /^Your hand, \d+ cards?$/ });
    await hand.waitFor({ timeout: 10_000 });
    const before = await hand.getAttribute('aria-label');
    await page.reload();
    await hand.waitFor({ timeout: 10_000 });
    assert.equal(await hand.getAttribute('aria-label'), before);
    assert.match(page.url(), new RegExp(`/r/${code}$`));
    await page.screenshot({ path: shotPath('home-room-390x844') });
    // A code that does not exist says so.
    await page.goto(`${url}/r/ZZZZ`);
    await page.getByRole('alert').filter({ hasText: 'No room with that code' }).waitFor({ timeout: 10_000 });
    assert.deepEqual(errors, []);
  } finally {
    await ctx.close();
  }
  // Laptop: cards on both sides (fewer since 2026-12-11: wider spacing and room art); a tapped card hops and comes back.
  const wide = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
  const p2 = await wide.newPage();
  try {
    await p2.goto(url);
    await checkScatter(p2, 5);
    const first = p2.locator('[data-scatter]').first();
    await first.click();
    await p2.waitForTimeout(900);
    await p2.screenshot({ path: shotPath('home-1440x900') });
    await checkScatter(p2, 5);
  } finally {
    await wide.close();
  }
  await followsRoomStyle(url, browser);
}

/** A first visit is Truck Art with the Devanagari title; after a room in Kolam, the home is Kolam with the English title. */
async function followsRoomStyle(url, browser) {
  const ctx = await browser.newContext({ viewport: { width: 1270, height: 670 }, deviceScaleFactor: 1.5, colorScheme: 'light' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  try {
    await page.goto(url);
    const title = page.getByRole('heading', { name: 'Kalesh' });
    await page.locator('main[data-home-style="truck"]').waitFor();
    assert.equal((await title.textContent()).trim(), 'कलेश');
    await checkScatter(page, 4);
    await checkArt(page);
    await page.screenshot({ path: shotPath('home-truck-1270x670') });
    await page.goto(`${url}/solo`);
    await page.getByRole('tab', { name: 'Style' }).click();
    await page.getByRole('radio', { name: 'Kolam' }).first().click();
    await page.goto(url);
    await page.locator('main[data-home-style="kolam"]').waitFor();
    assert.equal((await title.textContent()).trim(), 'Kalesh');
    await checkScatter(page, 4);
    await checkArt(page);
    assert.deepEqual(errors, []);
  } finally {
    await ctx.close();
  }
}

/** The room art on the home never sits under the title, the name field or a menu card. */
async function checkArt(page) {
  const res = await page.evaluate(() => {
    const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
    const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const keep = [...document.querySelectorAll('main h1, [data-home-name], [data-menu-card]')].map(box);
    const art = [...document.querySelectorAll('[data-home-art] svg')].map(box);
    return { art: art.length, under: art.filter((a) => keep.some((k) => hit(a, k))).length };
  });
  assert.ok(res.art > 0, 'the room art is drawn');
  assert.equal(res.under, 0, 'no art under the page');
}

/** The background cards are dealt, hidden from screen readers, and never cover the title, the name field or the menu cards. */
async function checkScatter(page, least) {
  await page.waitForFunction((n) => document.querySelectorAll('[data-scatter]').length >= n && !document.getAnimations().length, least, { timeout: 5_000 })
    .catch(async (e) => { throw new Error(`wanted ${least} lying cards at ${page.viewportSize().width}x${page.viewportSize().height}, found ${await page.locator('[data-scatter]').count()}: ${e.message}`); });
  const res = await page.evaluate(() => {
    const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; };
    const hit = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    const keep = [...document.querySelectorAll('main h1, [data-home-name], [data-menu-card]')].map(box);
    const cards = [...document.querySelectorAll('[data-scatter]')];
    return {
      keep: keep.length,
      hidden: cards.every((c) => c.closest('[aria-hidden="true"]')),
      covering: cards.map(box).filter((c) => keep.some((k) => hit(c, k))).length,
    };
  });
  assert.equal(res.keep, 5, 'title, name field and three menu cards found');
  assert.ok(res.hidden, 'background cards are hidden from screen readers');
  assert.equal(res.covering, 0, 'no background card covers the page');
}
