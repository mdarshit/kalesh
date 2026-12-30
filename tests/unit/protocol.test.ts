import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseClientMsg, parseSettings, DEFAULT_SETTINGS } from '../../src/shared/protocol.ts';

const ok = (m: unknown) => parseClientMsg(JSON.stringify(m));

test('parseClientMsg refuses junk', () => {
  assert.equal(parseClientMsg('{'), null);
  assert.equal(parseClientMsg('"hi"'), null);
  assert.equal(parseClientMsg('null'), null);
  assert.equal(parseClientMsg(JSON.stringify({ m: 'ping', pad: 'x'.repeat(5000) })), null);
  assert.equal(ok({ m: 'act', action: { t: 'play', seat: 99, cardId: 1 } }), null);
  assert.equal(ok({ m: 'act', action: { t: 'play', seat: 0, cardId: 168 } }), null);
  assert.equal(ok({ m: 'act', action: { t: 'name', seat: 0, colour: 'pink' } }), null);
  assert.equal(ok({ m: 'act', action: { t: 'play', seat: 0, cardId: 3, colour: 'pink' } }), null);
  assert.equal(ok({ m: 'act', action: { t: 'timeout', seat: 0 } }), null);
  assert.equal(ok({ m: 'nope' }), null);
  assert.equal(ok({ m: 'join', code: 'KX4D' }), null);
  assert.equal(ok({ m: 'react', kind: 'sticker', item: 6 }), null);
  assert.equal(ok({ m: 'host', op: { op: 'add_bot', level: 'god' } }), null);
  assert.equal(ok({ m: 'host', op: { op: 'settings', settings: { ...DEFAULT_SETTINGS, style: 'pink' } } }), null);
  assert.equal(ok({ m: 'host', op: { op: 'settings', settings: { ...DEFAULT_SETTINGS, config: { ...DEFAULT_SETTINGS.config, turnSeconds: 45 } } } }), null);
});

test('parseClientMsg accepts good messages and keeps only known fields', () => {
  assert.deepEqual(ok({ m: 'ping' }), { m: 'ping' });
  assert.deepEqual(ok({ m: 'create', name: 'Golu', extra: 1 }), { m: 'create', name: 'Golu' });
  assert.deepEqual(ok({ m: 'join', code: 'kx4d', name: 'Golu', token: 'abc' }), { m: 'join', code: 'KX4D', name: 'Golu', token: 'abc' });
  assert.deepEqual(ok({ m: 'act', action: { t: 'play', seat: 2, cardId: 104, colour: 'blue', junk: true } }), { m: 'act', action: { t: 'play', seat: 2, cardId: 104, colour: 'blue' } });
  assert.deepEqual(ok({ m: 'act', action: { t: 'catch', seat: 0, target: 3 } }), { m: 'act', action: { t: 'catch', seat: 0, target: 3 } });
  assert.deepEqual(ok({ m: 'host', op: { op: 'settings', settings: DEFAULT_SETTINGS } }), { m: 'host', op: { op: 'settings', settings: DEFAULT_SETTINGS } });
  assert.deepEqual(ok({ m: 'react', kind: 'throw', item: 0, target: 1 }), { m: 'react', kind: 'throw', item: 0, target: 1 });
  assert.deepEqual(ok({ m: 'host', op: { op: 'lock', locked: true } }), { m: 'host', op: { op: 'lock', locked: true } });
});

test('settings carry privacy mode, and settings saved before it existed have it off', () => {
  const withIt = (v: unknown) => ({ ...DEFAULT_SETTINGS, config: { ...DEFAULT_SETTINGS.config, hideCounts: v } });
  assert.equal(parseSettings(withIt(true))?.config.hideCounts, true);
  const { hideCounts: _gone, ...older } = DEFAULT_SETTINGS.config;
  assert.equal(parseSettings({ ...DEFAULT_SETTINGS, config: older })?.config.hideCounts, false);
  assert.equal(parseSettings(withIt('yes')), null);
  assert.equal(DEFAULT_SETTINGS.config.hideCounts, false);
});

test('new rooms and solo games start in Truck Art with colourful cards', () => {
  assert.equal(DEFAULT_SETTINGS.style, 'truck');
  assert.equal(DEFAULT_SETTINGS.faces, 'colour');
});

test('settings carry the deck and the knock-out limit; older saved settings get Classic and 25', () => {
  const cfg = (o: Record<string, unknown>) => ({ ...DEFAULT_SETTINGS, config: { ...DEFAULT_SETTINGS.config, ...o } });
  assert.deepEqual(parseSettings(cfg({ deck: 'brutal', mercy: 30 }))?.config.deck, 'brutal');
  assert.equal(parseSettings(cfg({ deck: 'brutal', mercy: 20 }))?.config.mercy, 20);
  assert.equal(parseSettings(cfg({ deck: 'brutal', mercy: 0 })), null);   // no "off": rounds could go on for ever
  assert.equal(parseSettings(cfg({ deck: 'pink' })), null);
  assert.equal(parseSettings(cfg({ deck: 'twosides' }))?.config.deck, 'twosides');
  assert.equal(parseSettings(cfg({ mercy: 26 })), null);
  const { deck: _d, mercy: _m, ...older } = DEFAULT_SETTINGS.config;
  const parsed = parseSettings({ ...DEFAULT_SETTINGS, config: older })!.config;
  assert.deepEqual([parsed.deck, parsed.mercy], ['classic', 25]);
});

test('Brutal moves parse: card ids up to 167 and naming a roulette colour', () => {
  assert.deepEqual(ok({ m: 'act', action: { t: 'play', seat: 1, cardId: 167 } }), { m: 'act', action: { t: 'play', seat: 1, cardId: 167 } });
  assert.deepEqual(ok({ m: 'act', action: { t: 'name', seat: 1, colour: 'green', x: 1 } }), { m: 'act', action: { t: 'name', seat: 1, colour: 'green' } });
  assert.equal(ok({ m: 'act', action: { t: 'name', seat: 1 } }), null);
});

test('challenges are gone: an old setting is dropped, and challenge or accept is not a move', () => {
  const old = parseSettings({ ...DEFAULT_SETTINGS, config: { ...DEFAULT_SETTINGS.config, challenges: true } });
  assert.ok(old);
  assert.equal('challenges' in old.config, false);
  assert.equal(ok({ m: 'act', action: { t: 'challenge', seat: 0 } }), null);
  assert.equal(ok({ m: 'act', action: { t: 'accept', seat: 0 } }), null);
});
