// node tests/e2e/tools/page-shot.mjs <file.html> <out.png> <width> <height>: screenshots a local HTML file.
import { launch } from '../lib.mjs';
const [file, out, w, h] = process.argv.slice(2);
const browser = await launch();
const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) }, deviceScaleFactor: 2 });
await page.goto(`file://${file}`);
await page.waitForTimeout(300);
await page.screenshot({ path: out });
await browser.close();
