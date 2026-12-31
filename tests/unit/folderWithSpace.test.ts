import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repo = fileURLToPath(new URL('../..', import.meta.url));

/** Copies one file of the repo into a project folder with a space in its name. */
function copyOf(file: string) {
  const tmp = mkdtempSync(join(tmpdir(), 'kalesh-space-'));
  const root = join(tmp, 'my games');
  mkdirSync(dirname(join(root, file)), { recursive: true });
  copyFileSync(join(repo, file), join(root, file));
  return { tmp, root, path: join(root, file) };
}

test('the browser tests find the project in a folder with a space', async () => {
  const { tmp, root, path } = copyOf('tests/e2e/lib.mjs');
  try {
    const lib = await import(pathToFileURL(path).href);
    assert.equal(join(lib.ROOT, 'x'), join(root, 'x'));
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

test('the test browser is installed into a folder with a space', () => {
  const { tmp, root, path } = copyOf('tools/setup-e2e.mjs');
  try {
    // A stand-in for npm: it writes down the folder after --prefix and stops the script there.
    const seen = join(tmp, 'prefix');
    writeFileSync(join(tmp, 'npm'), '#!/bin/sh\nprintf %s "$3" > "$SEEN"\nexit 1\n', { mode: 0o755 });
    spawnSync(process.execPath, [path], { env: { ...process.env, SEEN: seen, PATH: tmp + delimiter + process.env.PATH } });
    assert.equal(readFileSync(seen, 'utf8'), join(root, '.e2e'));
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
