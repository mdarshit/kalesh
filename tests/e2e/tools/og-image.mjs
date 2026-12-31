// Draws the link preview picture and the icons: public/og.png (1200x630, from /dev/og) and
// public/apple-touch-icon.png (180x180, from public/icon.svg without its rounded corners). Run: node tests/e2e/tools/og-image.mjs
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, launch, serve } from '../lib.mjs';

const PUBLIC = fileURLToPath(new URL('../../../public/', import.meta.url));
if (!process.argv.includes('--no-build')) await build();
const server = await serve();
const browser = await launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(`${server.url}/dev/og`);
  await page.waitForSelector('body[data-ready="1"]');
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(PUBLIC, 'og.png') });
  const icon = await browser.newPage({ viewport: { width: 180, height: 180 } });
  const svg = readFileSync(join(PUBLIC, 'icon.svg'), 'utf8').replace(/ rx="\d+"/, '');
  await icon.setContent(`<body style="margin:0">${svg.replace('<svg ', '<svg width="180" height="180" ')}</body>`);
  await icon.screenshot({ path: join(PUBLIC, 'apple-touch-icon.png') });
  console.log('wrote public/og.png and public/apple-touch-icon.png');
} finally {
  await browser.close();
  await server.stop();
}
