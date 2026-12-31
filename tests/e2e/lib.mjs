// Browser test helpers: a headless Chromium, and the real app server on a free port serving an e2e build.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
export const ROOT = fileURLToPath(new URL('../..', import.meta.url));
export const SHOTS = join(ROOT, 'test-results', 'e2e');
export const WEB = join(ROOT, 'dist', 'e2e');

/**
 * Which Playwright and which browser: PLAYWRIGHT_CORE and CHROME when set, then what `npm run e2e:setup` fetched into
 * .e2e/ (Playwright finds the browser there itself), then a copy in the home folder.
 */
function browser() {
  const { HOME, PLAYWRIGHT_CORE, CHROME } = process.env;
  const own = join(ROOT, '.e2e');
  if (!PLAYWRIGHT_CORE && !CHROME && existsSync(own)) {
    process.env.PLAYWRIGHT_BROWSERS_PATH = join(own, 'browsers');
    return { core: join(own, 'node_modules', 'playwright-core') };
  }
  const core = PLAYWRIGHT_CORE ?? `${HOME}/.local/share/playwright/node_modules/playwright-core`;
  if (!existsSync(core)) throw new Error('No test browser yet. Run: npm run e2e:setup');
  return { core, executablePath: CHROME ?? `${HOME}/.cache/ms-playwright/chromium_headless_shell-1234/chrome-linux/headless_shell` };
}

export async function launch() {
  const { core, executablePath } = browser();
  const { chromium } = require(core);
  // E2E_RESOLVE=host=ip sends that host name to that address (for a name that is not in this machine's DNS).
  const [host, ip] = (process.env.E2E_RESOLVE ?? '').split('=');
  return chromium.launch({ executablePath, args: host && ip ? [`--host-resolver-rules=MAP ${host} ${ip}`] : [] });
}

export function freePort() {
  return new Promise((ok, fail) => {
    const s = createServer();
    s.listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); });
    s.on('error', fail);
  });
}

function run(cmd, args, env) {
  return new Promise((ok, fail) => {
    const p = spawn(cmd, args, { cwd: ROOT, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    p.stdout.on('data', (d) => { out += d; });
    p.stderr.on('data', (d) => { out += d; });
    p.on('exit', (code) => (code === 0 ? ok(out) : fail(new Error(`${cmd} ${args.join(' ')} failed:\n${out}`))));
  });
}

/** Builds the web app with the dev pages into dist/e2e. */
export async function build() {
  await run('npx', ['vite', 'build', '--outDir', WEB, '--emptyOutDir', '--logLevel', 'warn'], { VITE_DEV_PAGES: '1' });
}

/** Starts the app server (static files and sockets) on a free port with a scratch database. */
export async function serve(extraEnv = {}) {
  const port = await freePort();
  const dir = mkdtempSync(join(tmpdir(), 'kalesh-e2e-'));
  const p = spawn(process.execPath, ['--experimental-strip-types', '--disable-warning=ExperimentalWarning', 'src/server/main.ts'], {
    cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, PORT: String(port), DB_PATH: join(dir, 'k.db'), WEB_DIR: WEB, ...extraEnv },
  });
  let log = '';
  p.stdout.on('data', (d) => { log += d; });
  p.stderr.on('data', (d) => { log += d; });
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; ; i++) {
    try { if ((await fetch(`${url}/healthz`)).ok) break; } catch { /* not up yet */ }
    if (i > 100 || p.exitCode !== null) throw new Error(`server did not start:\n${log}`);
    await new Promise((r) => setTimeout(r, 100));
  }
  return {
    url,
    log: () => log,
    async stop() {
      p.kill('SIGTERM');
      await new Promise((r) => (p.exitCode !== null ? r() : p.on('exit', r)));
      rmSync(dir, { recursive: true, force: true });
    },
  };
}

export function shotPath(name) {
  mkdirSync(SHOTS, { recursive: true });
  return join(SHOTS, `${name}.png`);
}
