// Two browsers play online. A (phone) creates a room with a 16-character name, picks Truck Art and Neon faces
// and adds a Hard bot; B (laptop) opens the invite link, sees Truck Art on read-only tabs; A starts; both play
// until it is B's turn; B reloads and keeps the seat; A sends a sticker and B sees it.
import assert from 'node:assert/strict';
import { shotPath } from './lib.mjs';

async function visible(loc) { try { return await loc.first().isVisible(); } catch { return false; } }
async function tap(loc) { try { await loc.first().click({ timeout: 2500 }); return true; } catch { return false; } }

/** One move for this page if it is its turn; returns true when it did something. */
async function step(page) {
  if (await visible(page.getByRole('dialog', { name: 'Pick a colour' }))) return tap(page.getByRole('button', { name: 'Red', exact: true }));
  if (await visible(page.getByRole('button', { name: 'Kalesh!' }))) return tap(page.getByRole('button', { name: 'Kalesh!' }));
  if (await visible(page.getByRole('button', { name: /^Take \d+$/ }))) return tap(page.getByRole('button', { name: /^Take \d+$/ }));
  const hand = page.getByRole('group', { name: /^Your hand/ });
  const draw = page.getByRole('button', { name: /^Draw( \d+)?$/ });
  const playable = hand.getByRole('button', { name: /, playable$/ });
  if (await playable.count()) return tap(playable);
  if (await visible(page.getByRole('button', { name: 'Keep' }))) return tap(page.getByRole('button', { name: 'Keep' }));
  if (await visible(draw)) return tap(draw);
  return false;
}

export default async function online({ url, browser }) {
  const a = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: 'dark' });
  const b = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' });
  const pa = await a.newPage(), pb = await b.newPage();
  const errors = [];
  for (const p of [pa, pb]) p.on('pageerror', (e) => errors.push(e.message));
  try {
    await pa.goto(url);
    await pa.getByLabel('Your name').fill('Wwwwwwwwwwwwwwww');
    await pa.getByRole('button', { name: 'Create room' }).click();
    await pa.waitForURL(/\/r\/[A-HJKMNP-Z2-9]{4}$/);
    const link = pa.url();
    await pa.getByRole('tab', { name: 'Style' }).click();
    await pa.getByRole('radio', { name: 'Kolam' }).click();
    await pa.getByRole('radiogroup', { name: 'Cards' }).getByRole('radio', { name: 'Neon' }).click();
    await pa.waitForTimeout(300);
    await pa.screenshot({ path: shotPath('online-a-style') });
    await pa.getByRole('button', { name: 'Add Hard bot' }).click();
    await pa.getByText('Bot, Hard').waitFor();
    await pa.screenshot({ path: shotPath('online-a-players') });
    await pa.getByRole('tab', { name: 'Rules' }).click();
    await pa.screenshot({ path: shotPath('online-a-rules') });

    await pb.goto(link);
    await pb.getByLabel('Your name').fill('Ravi');
    await pb.getByRole('button', { name: 'Join' }).click();
    await pb.getByRole('tab', { name: 'Style' }).click();
    const kolam = pb.getByRole('radio', { name: 'Kolam' });
    assert.equal(await kolam.getAttribute('aria-checked'), 'true');
    assert.ok(await pb.getByRole('radio', { name: 'Jaali' }).isDisabled(), 'B can change the style');
    assert.ok(await pb.getByRole('radiogroup', { name: 'Cards' }).getByRole('radio', { name: 'Colourful' }).isDisabled());
    assert.equal(await pb.getByRole('button', { name: 'Add Hard bot' }).count(), 0);
    await pb.screenshot({ path: shotPath('online-b-lobby') });
    await pa.getByRole('group', { name: 'Ravi' }).waitFor();
    await pa.getByRole('button', { name: 'Start game' }).click();
    const handB = pb.getByRole('group', { name: /^Your hand, \d+ cards?$/ });
    await handB.waitFor({ timeout: 10_000 });
    await pa.getByRole('group', { name: /^Your hand/ }).waitFor();
    await pa.screenshot({ path: shotPath('online-a-table') });

    const drawB = pb.getByRole('button', { name: /^Draw( \d+)?$/ });
    const until = Date.now() + 120_000;
    while (!(await visible(drawB))) {
      assert.ok(Date.now() < until, 'never reached B\'s turn');
      if (!(await step(pa))) await pa.waitForTimeout(150);
    }
    await pb.screenshot({ path: shotPath('online-b-turn') });
    const before = await handB.getAttribute('aria-label');
    await pb.reload();
    await handB.waitFor({ timeout: 10_000 });
    await drawB.waitFor({ timeout: 10_000 });
    assert.equal(await handB.getAttribute('aria-label'), before);
    await pb.screenshot({ path: shotPath('online-b-reloaded') });

    await pa.getByRole('button', { name: 'React', exact: true }).click();
    await pa.getByRole('button', { name: 'Arre!' }).click();
    await pb.getByText('Arre!').first().waitFor({ timeout: 5_000 });
    await pb.screenshot({ path: shotPath('online-b-sticker') });

    // A taps Ravi's avatar and throws a chappal: it lands on Ravi's avatar on A's screen, and at Ravi's own seat
    // (above the hand) on Ravi's screen.
    await pa.getByRole('button', { name: 'Throw at Ravi' }).click();
    await pa.getByRole('dialog', { name: 'Throw at Ravi' }).getByRole('button', { name: 'Chappal' }).click();
    await pa.waitForTimeout(1050);
    const centre = async (loc) => { const r = await loc.boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
    const inside = (pt, r) => pt.x >= r.x && pt.x <= r.x + r.width && pt.y >= r.y && pt.y <= r.y + r.height;
    const flewA = await centre(pa.locator('[data-throw="chappal"]').first());
    const ravi = await pa.getByRole('group', { name: /^Ravi,/ }).locator('[data-avatar]').boundingBox();
    assert.ok(inside(flewA, { x: ravi.x - 10, y: ravi.y - 10, width: ravi.width + 20, height: ravi.height + 20 }), `chappal at ${JSON.stringify(flewA)}, Ravi at ${JSON.stringify(ravi)}`);
    await pa.screenshot({ path: shotPath('online-a-throw') });
    const flewB = await centre(pb.locator('[data-throw="chappal"]').first());
    const handBox = await pb.getByRole('group', { name: /^Your hand/ }).boundingBox();
    assert.ok(flewB.y > handBox.y - 140 && flewB.y < handBox.y + 140, `chappal at ${JSON.stringify(flewB)}, hand at ${JSON.stringify(handBox)}`);
    assert.match(await pb.locator('[aria-live]').filter({ hasText: 'threw' }).first().innerText(), /threw a chappal at you/);
    await pb.screenshot({ path: shotPath('online-b-throw') });

    // Ravi mutes reactions: A's next sticker shows on A's screen only.
    await pb.getByRole('button', { name: 'React', exact: true }).click();
    await pb.getByRole('button', { name: 'Mute reactions' }).click();
    assert.equal(await pb.getByRole('button', { name: 'Mute reactions' }).getAttribute('aria-pressed'), 'true');
    await pb.getByRole('button', { name: 'React', exact: true }).click();
    await pa.waitForTimeout(800);
    await pa.getByRole('button', { name: 'React', exact: true }).click();
    await pa.getByRole('button', { name: 'Wah!' }).click();
    await pa.getByText('Wah!').first().waitFor({ timeout: 5_000 });
    await pb.waitForTimeout(1200);
    assert.equal(await pb.getByText('Wah!').count(), 0, 'a muted player still saw the sticker');
    assert.deepEqual(errors, []);
  } finally {
    await a.close();
    await b.close();
  }
}
