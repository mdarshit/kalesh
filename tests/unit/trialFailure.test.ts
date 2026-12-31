import { test } from 'node:test';
import assert from 'node:assert/strict';

test('trial: this fails on purpose, so the merge must be blocked', () => {
  assert.equal('broken', 'working');
});
