import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = new URL('../e2e/', import.meta.url);

// The pull request checks start one job per name printed here, so a new test file must show up by itself.
test('every browser test file is listed', () => {
  const files = readdirSync(dir).filter((f) => f.endsWith('.mjs')).map((f) => f.slice(0, -4));
  const expected = files.filter((n) => n !== 'lib' && n !== 'run').sort();
  const out = execFileSync(process.execPath, [fileURLToPath(new URL('run.mjs', dir)), '--list'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  assert.ok(expected.includes('home'));
  assert.deepEqual(JSON.parse(out), expected);
});
