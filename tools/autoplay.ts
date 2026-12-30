// Plays whole games with bots through the real reducer and reports anything that breaks.
import { apply } from '../src/game/apply.ts';
import { botAction, newMemory, remember } from '../src/game/bots.ts';
import { makeRng, seedFrom } from '../src/game/rng.ts';
import type { Rng } from '../src/game/rng.ts';
import { newGame, nextRound } from '../src/game/setup.ts';
import { viewFor } from '../src/game/view.ts';
import type { Action, BotLevel, Config, Deck, GameEvent, GameState } from '../src/game/types.ts';

/** Faces found on one side only (D2). */
const LIGHT_ONLY = new Set(['draw1', 'wild2']);
const DARK_ONLY = new Set(['draw5', 'skipAll', 'wildColour']);

export function randomConfig(r: Rng, deck: Deck = 'classic'): Config {
  const pick = <T>(xs: readonly T[]): T => xs[r.int(xs.length)];
  return {
    stacking: pick(['off', 'same_card', 'higher'] as const), sevenZero: r.next() < 0.5, jumpIn: r.next() < 0.5,
    drawRule: pick(['one', 'until_playable'] as const), forcePlay: r.next() < 0.3,
    catchGrace: r.next() < 0.3, turnSeconds: pick([0, 15, 30, 60] as const), scoring: pick(['standard', 'lowest', 'single_round'] as const),
    olderStart: r.next() < 0.3, missedCall: pick(['others_catch', 'auto_draw2'] as const), hideCounts: r.next() < 0.3,
    deck, mercy: deck === 'brutal' ? pick([20, 25, 30] as const) : 25,
  };
}

function check(s: GameState): string | null {
  const all = [...s.hands.flat(), ...s.deck, ...s.discard, ...s.setAside];
  const size = s.config.deck === 'brutal' ? 168 : s.config.deck === 'twosides' ? 112 : 108;
  if (all.length !== size) return `card count ${all.length}`;
  if (new Set(all.map((c) => c.id)).size !== size) return 'duplicate card';
  if (s.config.deck === 'twosides') {
    // A5: every card keeps both faces, and the faces up all belong to the side up.
    if (all.some((c) => !c.other)) return 'a card lost its face down';
    const [up, down] = s.side === 'light' ? [LIGHT_ONLY, DARK_ONLY] : [DARK_ONLY, LIGHT_ONLY];
    if (all.some((c) => down.has(c.face) || up.has(c.other!.face))) return `a face of the other side is up on the ${s.side} side`;
  }
  if (s.turn < 0 || s.turn >= s.players) return `bad turn ${s.turn}`;
  if (s.out.some((o, i) => o && s.hands[i].length)) return 'an out player holds cards';
  if (s.phase === 'playing') {
    if (s.out[s.turn]) return 'the turn is with an out player';
    const limit = s.config.mercy;
    if (s.config.deck === 'brutal' && s.hands.some((h, i) => !s.out[i] && h.length >= limit)) return `a player still in holds ${limit} or more cards`;
  }
  if (s.phase === 'playing' && s.pending && s.pending.seat !== s.turn) return 'pending seat is not the turn';
  if (s.stack < 0) return 'negative stack';
  return null;
}

export function autoplay(o: { seed: number; players: number; config: Config; levels: BotLevel[]; maxActions?: number; maxRounds?: number }): { problems: string[]; actions: number; rounds: number } {
  const maxActions = o.maxActions ?? 3000, maxRounds = o.maxRounds ?? 60;
  const problems: string[] = [];
  const r = makeRng(seedFrom(o.seed));
  const mems = o.levels.map(() => newMemory(o.players));
  const feed = (events: GameEvent[], colourBefore: GameState['colour']) => {
    for (const m of mems) for (const e of events) remember(m, e, colourBefore);
  };
  let now = 0;
  let { state, events } = newGame({ players: o.players, config: o.config, rng: seedFrom(o.seed + 1_000_003), now });
  feed(events, state.colour);
  let actions = 0, rounds = 1, roundActions = 0;
  while (state.phase !== 'game_over') {
    if (state.phase === 'round_over') {
      if (rounds >= maxRounds) { problems.push(`more than ${maxRounds} rounds`); break; }
      ({ state, events } = nextRound(state, now));
      feed(events, state.colour);
      rounds++;
      roundActions = 0;
      continue;
    }
    if (roundActions >= maxActions) { problems.push(`stuck: ${maxActions} actions in round ${rounds}`); break; }
    now += 500;
    let act: Action | null = null;
    for (let k = 1; k < o.players && !act; k++) {
      const seat = (state.turn + k) % o.players;
      const a = botAction(viewFor(state, seat, now), o.levels[seat], mems[seat], r);
      if (a && r.next() < 0.5) act = a;
    }
    let proxy = false;
    if (!act) {
      const seat = state.turn;
      if (state.deadline !== null && r.next() < 0.03) {
        now = Math.max(now, state.deadline);
        act = { t: 'timeout', seat };
      } else {
        act = botAction(viewFor(state, seat, now), o.levels[seat], mems[seat], r);
        proxy = state.away[seat];
      }
      if (!act) { problems.push(`seat ${seat} has no move`); break; }
    }
    const colourBefore = state.colour;
    const res = apply(state, act, now, { proxy });
    if (!res.ok) { problems.push(`refused ${res.error}: ${JSON.stringify(act)}`); break; }
    state = res.state;
    actions++;
    roundActions++;
    feed(res.events, colourBefore);
    const bad = check(state);
    if (bad) { problems.push(bad); break; }
  }
  return { problems, actions, rounds };
}
