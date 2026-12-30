// Runs browser tests: `npm run e2e` (all) or `npm run e2e -- cards solo`.
// `node tests/e2e/run.mjs --list` prints the names as JSON (the pull request checks run one job per name).
// E2E_URL=https://... runs them against a running server instead (no dev pages there: use home and online).
import { readdirSync } from 'node:fs';
import { build, launch, serve } from './lib.mjs';

const all = readdirSync(new URL('.', import.meta.url)).filter((f) => f.endsWith('.mjs') && !['lib.mjs', 'run.mjs'].includes(f)).map((f) => f.replace('.mjs', '')).sort();
if (process.argv[2] === '--list') { console.log(JSON.stringify(all)); process.exit(0); }
const names = process.argv.slice(2).length ? process.argv.slice(2) : all;
for (const n of names) if (!all.includes(n)) { console.error(`no e2e test named ${n} (have: ${all.join(', ')})`); process.exit(2); }

const remote = process.env.E2E_URL;
if (!remote) await build();
const server = remote ? { url: remote.replace(/\/$/, ''), stop: async () => {} } : await serve();
const browser = await launch();
let failed = 0;
try {
  for (const n of names) {
    const t0 = Date.now();
    try {
      const mod = await import(`./${n}.mjs`);
      await mod.default({ url: server.url, browser });
      console.log(`ok ${n} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
    } catch (e) {
      failed++;
      console.log(`not ok ${n}: ${e.stack ?? e}`);
    }
  }
} finally {
  await browser.close();
  await server.stop();
}
console.log(failed ? `${failed} of ${names.length} e2e tests failed` : `${names.length} e2e tests passed`);
process.exit(failed ? 1 : 0);
