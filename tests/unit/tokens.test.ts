import assert from 'node:assert/strict';
import test from 'node:test';
import { STYLE_IDS } from '../../src/shared/protocol.ts';
import { CARD_COLOURS, SIDE_B, STYLE_NAMES, STYLES } from '../../src/web/styles/tokens.ts';

const KEYS = ['rootBg', 'tableStyle', 'tableInner', 'word', 'wordFont', 'wordGlow', 'btnR', 'pillBw', 'pillBg', 'pillFg', 'pillBorder',
  'pillShadow', 'leaveBg', 'leaveFg', 'promptBg', 'promptFg', 'promptBorder', 'nameBg', 'nameFg', 'nameBorder', 'badgeBg', 'badgeFg',
  'ring', 'dash', 'glow', 'trim'] as const;
const AVATAR_KEYS = ['avR', 'avBg', 'avBw', 'avBc', 'avShadow', 'avClip', 'facePad', 'eye', 'pupil', 'mouthC'] as const;

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const dist = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));

test('every style has every token in both themes', () => {
  assert.equal(Object.keys(STYLES).length, 11);
  for (const id of STYLE_IDS) {
    assert.ok(STYLE_NAMES[id], id);
    for (const theme of ['dark', 'light'] as const) {
      const t = STYLES[id][theme];
      for (const k of KEYS) assert.equal(typeof t[k], 'string', `${id} ${theme} ${k}`);
      for (const k of KEYS) if (k !== 'tableInner' && k !== 'wordGlow') assert.ok(t[k].length > 0, `${id} ${theme} ${k} empty`);
      assert.equal(t.seats.length, 10, `${id} ${theme} seats`);
      for (const s of t.seats) assert.match(s, /^#[0-9A-F]{6}$/);
      for (let i = 0; i < 3; i++) {
        const look = t.avatar(t.seats[i], i);
        for (const k of AVATAR_KEYS) assert.notEqual(look[k], undefined, `${id} ${theme} avatar ${k}`);
        assert.ok(!JSON.stringify(look).includes('${'), `${id} ${theme} avatar has an unfilled template`);
      }
    }
  }
  assert.deepEqual(STYLE_NAMES, { neon: 'Neon Line', flat: 'Flat Mono', bauhaus: 'Bauhaus', paper: 'Paper Cut', comic: 'Comic', clay: 'Soft Clay',
    truck: 'Truck Art', block: 'Block Print', kolam: 'Kolam', jaali: 'Jaali', warli: 'Warli' });
  assert.equal(STYLES.neon.dark.word, '#FFFFFF');
  assert.equal(STYLES.warli.light.badgeBg, '#9C4A2E');
  assert.deepEqual(STYLES.neon.dark.seats.slice(0, 4), ['#FF5FA2', '#A47BFF', '#FF9142', '#3DD6D0']);
  assert.deepEqual(STYLES.neon.light.seats.slice(0, 4), ['#E23D8B', '#7C4DFF', '#EE7417', '#0E9F9A']);
});

test('seat colours never look like card colours', () => {
  for (const id of STYLE_IDS) {
    for (const theme of ['dark', 'light'] as const) {
      const seats = STYLES[id][theme].seats;
      const cards = [...Object.values(CARD_COLOURS[theme]), ...Object.values(CARD_COLOURS.solid)];
      for (const s of seats) for (const c of cards) assert.ok(dist(s, c) >= 60, `${id} ${theme}: seat ${s} too close to card ${c} (${dist(s, c).toFixed(0)})`);
      for (let i = 0; i < seats.length; i++) for (let j = i + 1; j < seats.length; j++) {
        assert.ok(dist(seats[i], seats[j]) >= 60, `${id} ${theme}: seats ${seats[i]} and ${seats[j]} too close`);
      }
    }
  }
});

test('the dark side has pink, teal, orange and purple, far apart in every palette', () => {
  for (const pal of ['dark', 'light', 'solid', 'edge'] as const) {
    const cols = SIDE_B[pal];
    assert.deepEqual(Object.keys(cols), ['pink', 'teal', 'orange', 'purple']);
    const v = Object.values(cols);
    for (const c of v) assert.match(c, /^#[0-9A-F]{6}$/);
    for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) assert.ok(dist(v[i], v[j]) > 90, `${pal}: ${v[i]} and ${v[j]} too close`);
  }
  // Each outline is a darker shade of its face colour.
  for (const c of ['pink', 'teal', 'orange', 'purple'] as const) assert.ok(rgb(SIDE_B.edge[c]).reduce((a, b) => a + b) < rgb(SIDE_B.solid[c]).reduce((a, b) => a + b));
});
