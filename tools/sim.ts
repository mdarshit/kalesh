// npm run sim [games] [first seed]: thousands of seeded bot games per deck with random house rules. Exits 1 on any problem.
import { makeRng, seedFrom } from '../src/game/rng.ts';
import type { BotLevel, Deck } from '../src/game/types.ts';
import { autoplay, randomConfig } from './autoplay.ts';

const games = Number(process.argv[2] ?? 5000);
const first = Number(process.argv[3] ?? 0);
const LEVELS: BotLevel[] = ['easy', 'normal', 'hard'];
let failed = 0;
for (const deck of ['classic', 'brutal', 'twosides'] as Deck[]) {
  let problems = 0, actions = 0, rounds = 0;
  const t0 = Date.now();
  for (let i = first; i < first + games; i++) {
    const r = makeRng(seedFrom(i * 3 + 1));
    const players = 2 + (i % 9);
    const levels = Array.from({ length: players }, () => LEVELS[r.int(3)]);
    // Brutal to 500 with two players can take ~190 rounds: a win by knock-out scores nothing (E4, R6).
    const out = autoplay({ seed: i, players, config: randomConfig(r, deck), levels, maxRounds: deck === 'brutal' ? 400 : 60 });
    actions += out.actions;
    rounds += out.rounds;
    if (out.problems.length) {
      problems++;
      if (problems <= 5) console.log(`${deck} game ${i} (${players} players): ${out.problems.join('; ')}`);
    }
  }
  console.log(`${deck}: ${games} games, ${problems} problems (${rounds} rounds, ${actions} actions, ${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  failed += problems;
}
process.exit(failed ? 1 : 0);
