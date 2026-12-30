// The rules reducer: apply(state, action, now) -> new state and public events. Pure; never mutates its input.
import { drawValue, isWild } from './cards.ts';
import { drawCards, drawOne, drawUntil, endRound, endRoundLowest, flipAll, mercy, nextSeat, seatsIn, takePenalty } from './effects.ts';
import type { Ctx } from './effects.ts';
import { makeRng } from './rng.ts';
import { canCallNow, canPlay, catchableSeats, top } from './rules.ts';
import { deadlineFrom, mostHeldColour, upgradeState } from './setup.ts';
import type { Action, ApplyResult, Card, Colour, GameState, RefusalCode, Seat } from './types.ts';

type Step = RefusalCode | null;

export const GRACE_MS = 3000;

export function apply(input: GameState, a: Action, now: number, o: { proxy?: boolean } = {}): ApplyResult {
  if (input.phase !== 'playing') return { ok: false, error: 'game_over' };
  if (!Number.isInteger(a.seat) || a.seat < 0 || a.seat >= input.players) return { ok: false, error: 'not_allowed' };
  const s = structuredClone(input);
  const c: Ctx = { s, ev: [], rng: makeRng(s.rng), now };
  const before = s.hands.map(handKey);
  const err = run(c, a);
  if (err) return { ok: false, error: err };
  if (s.phase === 'playing' && takesTurn(a) && s.pending?.kind !== 'drawn') checkStall(c);
  if (s.phase === 'playing') settleCalls(c, a, before);
  if (s.phase === 'playing') mercy(c);
  if (a.t !== 'timeout' && !o.proxy) {
    s.missed[a.seat] = 0;
    if (s.away[a.seat]) {
      s.away[a.seat] = false;
      c.ev.push({ e: 'away', seat: a.seat, away: false });
    }
  }
  s.rng = c.rng.state();
  if (s.phase === 'playing' && takesTurn(a) && !(s.pending?.kind === 'drawn' && a.t === 'draw')) s.deadline = deadlineFrom(s.config, now);
  return { ok: true, state: s, events: c.ev };
}

/** Actions that count as "the next player acts" (K2) and restart the turn timer. */
function takesTurn(a: Action): boolean {
  return a.t === 'play' || a.t === 'draw' || a.t === 'keep' || a.t === 'name' || a.t === 'timeout';
}

function run(c: Ctx, a: Action): Step {
  const err = precheck(c.s, a);
  if (err) return err;
  if (takesTurn(a)) closeWindows(c, a.seat);
  switch (a.t) {
    case 'play': return play(c, a.seat, a.cardId, a.colour, a.target);
    case 'draw': return draw(c, a.seat);
    case 'keep': return keep(c, a.seat);
    case 'kalesh': return call(c, a.seat);
    case 'catch': return catchSeat(c, a.seat, a.target);
    case 'timeout': return timeout(c, a.seat);
    case 'back': return null;
    case 'name': return name(c, a.seat, a.colour);
  }
}

/** Refusals that must be decided before anything changes (closing windows is a change). */
function precheck(s: GameState, a: Action): Step {
  const p = s.pending;
  if (s.out[a.seat] && a.t !== 'back') return 'not_allowed';
  switch (a.t) {
    case 'draw': return a.seat !== s.turn ? 'not_your_turn' : p ? 'not_allowed' : null;
    case 'keep': return p?.kind !== 'drawn' || p.seat !== a.seat || s.config.forcePlay ? 'not_allowed' : null;
    case 'name': return p?.kind !== 'roulette' && p?.kind !== 'colour' ? 'not_allowed' : p.seat !== a.seat ? 'not_your_turn' : null;
    case 'timeout': return a.seat !== s.turn ? 'not_your_turn' : null;
    case 'play': {
      const card = s.hands[a.seat].find((x) => x.id === a.cardId);
      if (!card) return 'no_such_card';
      if (!canPlay(s, a.seat, card)) return a.seat !== s.turn ? 'not_your_turn' : 'illegal_card';
      const last = s.hands[a.seat].length === 1;
      if (isWild(card) && card.face !== 'roulette' && !a.colour && !last) return 'need_colour';
      if (card.face === '7' && s.config.sevenZero && !last) {
        const t = a.target;
        if (t === undefined || !Number.isInteger(t) || t < 0 || t >= s.players || t === a.seat || s.out[t]) return 'bad_target';
      }
      return null;
    }
    default: return null;
  }
}

function play(c: Ctx, seat: Seat, cardId: number, colour: Colour | undefined, target: Seat | undefined): Step {
  const { s } = c;
  const hand = s.hands[seat];
  const idx = hand.findIndex((x) => x.id === cardId);
  const card = hand[idx];
  const jumpIn = seat !== s.turn;
  c.fromHand = s.pending?.kind !== 'drawn';
  hand.splice(idx, 1);
  s.discard.push(card);
  // B4: a Colour Roulette leaves the colour for the next player to name.
  s.colour = card.colour ?? (card.face === 'roulette' ? s.colour : colour ?? s.colour);
  s.pending = null;
  s.passes = 0;
  s.turn = seat;
  c.ev.push({ e: 'played', seat, card, colour: s.colour, jumpIn });
  if (card.face === 'discardAll') discardAll(c, seat, card);
  if (s.hands[seat].length === 0) return finishRound(c, seat, card);
  effect(c, seat, card, target);
  return null;
}

/** B3: every other card of its colour goes down under the Discard All; their actions do not act. */
function discardAll(c: Ctx, seat: Seat, card: Card): void {
  const { s } = c;
  const mine = s.hands[seat].filter((x) => x.colour === card.colour);
  if (!mine.length) return;
  s.hands[seat] = s.hands[seat].filter((x) => x.colour !== card.colour);
  s.discard.splice(s.discard.length - 1, 0, ...mine);
  c.ev.push({ e: 'discarded', seat, cards: mine });
}

/** E1: a last-card draw card (Wild Draw Colour too) still makes the next player draw (no stacking), then score. */
function finishRound(c: Ctx, seat: Seat, card: Card): Step {
  const { s } = c;
  if (card.face === 'wildRev4') s.direction = s.direction === 1 ? -1 : 1;   // B2: reverse first
  const n = drawValue(card) ? drawValue(card) + s.stack : 0;
  if (n) drawCards(c, nextSeat(s, seat), n, 'penalty');
  if (card.face === 'wildColour') takePenalty(c, nextSeat(s, seat), 'colour', 'penalty');
  endRound(c, [seat]);
  return null;
}

function effect(c: Ctx, seat: Seat, card: Card, target: Seat | undefined): void {
  const { s } = c;
  const next = nextSeat(s, seat);
  switch (card.face) {
    case 'skip':
      c.ev.push({ e: 'skipped', seat: next });
      s.turn = nextSeat(s, seat, 2);
      return;
    case 'reverse':
      s.direction = s.direction === 1 ? -1 : 1;
      c.ev.push({ e: 'reversed', direction: s.direction });
      // T7: with two players (in Brutal: two still in), Reverse acts like Skip.
      if (seatsIn(s).length === 2) {
        c.ev.push({ e: 'skipped', seat: next });
        s.turn = seat;
      } else s.turn = nextSeat(s, seat);
      return;
    case 'roulette':
      s.pending = { kind: 'roulette', seat: next, by: seat };
      s.turn = next;
      return;
    case 'skipAll':
      c.ev.push({ e: 'skipped_all', seat });
      s.turn = seat;
      return;
    case 'wildRev4':
      // B2: reverse first, so the next player in the new direction faces the stack (two players: the other one).
      s.direction = s.direction === 1 ? -1 : 1;
      c.ev.push({ e: 'reversed', direction: s.direction });
      s.stack += drawValue(card);
      s.turn = nextSeat(s, seat);
      return;
    case 'flip': {
      // A5: everything turns over; the card now on top does not act. A wild turned up: the flipper names the colour.
      flipAll(s);
      c.ev.push({ e: 'flipped', seat, side: s.side });
      const up = top(s);
      if (up.colour === null) {
        s.pending = { kind: 'colour', seat };
        s.turn = seat;
        return;
      }
      s.colour = up.colour;
      s.turn = next;
      return;
    }
    case 'wildColour':
      // A4: never stacks; the next player draws until the colour and loses the turn.
      takePenalty(c, next, 'colour', 'penalty');
      c.ev.push({ e: 'skipped', seat: next });
      s.turn = nextSeat(s, seat, 2);
      return;
    case 'draw1':
    case 'draw5':
    case 'wild2':
    case 'draw2':
    case 'draw4':
    case 'wild6':
    case 'wild10':
    case 'wild4': {
      if (s.config.stacking !== 'off') {
        s.stack += drawValue(card);
        s.turn = next;
        return;
      }
      drawCards(c, next, drawValue(card), 'penalty');
      c.ev.push({ e: 'skipped', seat: next });
      s.turn = nextSeat(s, seat, 2);
      return;
    }
    case '7':
      if (s.config.sevenZero && target !== undefined) {
        [s.hands[seat], s.hands[target]] = [s.hands[target], s.hands[seat]];
        s.called[target] = false;
        c.ev.push({ e: 'swapped', a: seat, b: target });
      }
      s.turn = next;
      return;
    case '0':
      if (s.config.sevenZero) {
        const old = s.hands;
        s.hands = old.map((h, i) => (s.out[i] ? h : old[nextSeat(s, i, -1)]));
        s.called = s.called.map((v, i) => i === seat && v);
        c.ev.push({ e: 'passed_hands', direction: s.direction });
      }
      s.turn = next;
      return;
    default:
      s.turn = next;
  }
}

function draw(c: Ctx, seat: Seat): Step {
  const { s } = c;
  if (s.stack > 0) {
    const k = s.stack;
    s.stack = 0;
    drawCards(c, seat, k, 'stack');
    s.turn = nextSeat(s, seat);
    return null;
  }
  let got = 0;
  let last: Card | null = null;
  do {
    last = drawOne(c, seat);
    if (last) got++;
  } while (last && s.config.drawRule === 'until_playable' && !canPlay(s, seat, last));
  if (got) {
    c.ev.push({ e: 'drew', seat, count: got, reason: 'draw' });
    s.passes = 0;
    if (last && canPlay(s, seat, last)) {
      s.pending = { kind: 'drawn', seat, cardId: last.id };
      return null;
    }
  } else s.passes++;
  c.ev.push({ e: 'passed', seat });
  s.turn = nextSeat(s, seat);
  if (s.passes >= seatsIn(s).length) endRoundLowest(c);
  return null;
}

/** B4: turn cards over until the named colour comes, keep them all, lose the turn. Stops when nothing is left. */
function name(c: Ctx, seat: Seat, colour: Colour): Step {
  const { s } = c;
  if (s.pending?.kind === 'colour') {
    // A5: the colour of the wild a Flip turned up; then the next player plays.
    s.pending = null;
    s.colour = colour;
    c.ev.push({ e: 'named', seat, colour });
    s.turn = nextSeat(s, seat);
    return null;
  }
  const cards = drawUntil(c, seat, colour);
  s.pending = null;
  s.colour = colour;
  s.passes = 0;
  c.ev.push({ e: 'roulette', seat, colour, cards });
  s.turn = nextSeat(s, seat);
  return null;
}

function keep(c: Ctx, seat: Seat): Step {
  c.s.pending = null;
  c.ev.push({ e: 'kept', seat });
  c.s.turn = nextSeat(c.s, seat);
  return null;
}

function call(c: Ctx, seat: Seat): Step {
  const { s } = c;
  if (!canCallNow(s, seat, c.now)) return 'not_allowed';
  s.called[seat] = true;
  s.catchable = s.catchable.filter((w) => w.seat !== seat);
  c.ev.push({ e: 'kalesh', seat });
  return null;
}

function catchSeat(c: Ctx, seat: Seat, target: Seat): Step {
  const { s } = c;
  if (s.config.missedCall === 'auto_draw2' || target === seat || !catchableSeats(s, c.now).includes(target)) return 'not_allowed';
  s.catchable = s.catchable.filter((w) => w.seat !== target);
  c.ev.push({ e: 'caught', seat: target, by: seat });
  drawCards(c, target, 2, 'caught');
  return null;
}

/** H8: what happens when the turn timer runs out. */
function timeout(c: Ctx, seat: Seat): Step {
  const { s } = c;
  if (s.deadline === null || c.now < s.deadline) return 'not_allowed';
  c.ev.push({ e: 'timeout', seat });
  s.missed[seat]++;
  if (s.missed[seat] >= 2 && !s.away[seat]) {
    s.away[seat] = true;
    c.ev.push({ e: 'away', seat, away: true });
  }
  const p = s.pending;
  if (p?.kind === 'roulette' || p?.kind === 'colour') return name(c, seat, mostHeldColour(s.hands[seat]));
  if (!p) {
    draw(c, seat);
    if (s.phase !== 'playing') return null;
  }
  const q = s.pending;
  if (q?.kind !== 'drawn') return null;
  if (!s.config.forcePlay) return keep(c, seat);
  const card = s.hands[seat].find((x) => x.id === q.cardId)!;
  const rest = s.hands[seat].filter((x) => x.id !== card.id);
  const others = s.hands.map((h, i) => ({ i, n: h.length })).filter((x) => x.i !== seat && !s.out[x.i]);
  const fewest = others.reduce((m, x) => (x.n < m.n ? x : m)).i;
  return play(c, seat, card.id, isWild(card) ? mostHeldColour(rest) : undefined, fewest);
}

/** Close catch windows when the next player acts; K3 grace keeps them 3 s more. Auto mode draws 2 instead. */
function closeWindows(c: Ctx, actor: Seat): void {
  const { s } = c;
  s.catchable = s.catchable.filter((w) => w.until === null || c.now < w.until);
  const auto = s.config.missedCall === 'auto_draw2';
  const keep: GameState['catchable'] = [];
  for (const w of s.catchable) {
    if (w.seat === actor) keep.push(w);
    else if (auto) drawCards(c, w.seat, 2, 'missed_call');
    else if (s.config.catchGrace) keep.push({ seat: w.seat, until: w.until ?? c.now + GRACE_MS });
  }
  s.catchable = keep;
}

/**
 * T6, stalled round: when nobody has played a card from their hand for two laps and fewer cards are free
 * (deck plus discard under the top) than there are players, players can only pass the same few cards
 * around for ever. The round ends and the lowest hand total wins.
 */
function checkStall(c: Ctx): void {
  const { s } = c;
  s.stall = c.fromHand ? 0 : s.stall + 1;
  const n = seatsIn(s).length;
  if (s.stall >= 2 * n && s.deck.length + s.discard.length + s.setAside.length - 1 < n) endRoundLowest(c);
}

function handKey(h: Card[]): string {
  return h.map((x) => x.id).join(',');
}

/** K1, K2, K4 bookkeeping once the action is done. Windows open only for hands this action changed. */
function settleCalls(c: Ctx, a: Action, before: string[]): void {
  const { s } = c;
  const auto = s.config.missedCall === 'auto_draw2';
  for (let seat = 0; seat < s.players; seat++) {
    const n = s.hands[seat].length;
    if (n !== 1) s.catchable = s.catchable.filter((w) => w.seat !== seat);
    if (n >= 2 && !(n === 2 && s.called[seat] && s.turn === seat)) s.called[seat] = false;
    if (n !== 1 || s.called[seat] || handKey(s.hands[seat]) === before[seat] || s.catchable.some((w) => w.seat === seat)) continue;
    const ownDrop = seat === a.seat && (a.t === 'play' || a.t === 'timeout');
    if (auto && ownDrop) drawCards(c, seat, 2, 'missed_call');
    else s.catchable.push({ seat, until: null });
  }
}

/**
 * Load a saved game. A game saved while a challenge was still open (challenges were removed on 2026-12-11)
 * settles it as taken: the player draws the penalty (a stack: all of it) and loses the turn.
 */
export function upgradeGame(input: GameState, now: number): GameState {
  const up = upgradeState(input);
  const p = up.pending as unknown as { kind: string; seat: Seat; penalty?: number | 'colour' } | null;
  if (p?.kind !== 'challenge') return up;
  const s = structuredClone(up);
  const c: Ctx = { s, ev: [], rng: makeRng(s.rng), now };
  const k = s.stack > 0 ? s.stack : p.penalty ?? 4;
  s.pending = null;
  s.stack = 0;
  takePenalty(c, p.seat, k, 'penalty');
  s.turn = nextSeat(s, p.seat);
  s.deadline = deadlineFrom(s.config, now);
  s.rng = c.rng.state();
  return s;
}
