// Fetches the headless browser the e2e tests use into .e2e/ (git-ignored): `npm run e2e:setup`.
// On a bare Linux machine add the system libraries too: `npm run e2e:setup -- --with-deps` (asks for sudo).
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const PLAYWRIGHT = 'playwright-core@1.62.1';
const dir = join(fileURLToPath(new URL('..', import.meta.url)), '.e2e');

function run(cmd, args, env = {}) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', env: { ...process.env, ...env } });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

mkdirSync(dir, { recursive: true });
run('npm', ['install', '--prefix', dir, '--no-save', '--no-package-lock', '--ignore-scripts', '--no-audit', '--no-fund', PLAYWRIGHT]);
run(process.execPath, [join(dir, 'node_modules', 'playwright-core', 'cli.js'), 'install', ...process.argv.slice(2), 'chromium-headless-shell'],
  { PLAYWRIGHT_BROWSERS_PATH: join(dir, 'browsers') });
console.log('The browser tests are ready: npm run e2e -- home');
