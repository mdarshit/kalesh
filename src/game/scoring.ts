// End-of-round scoring: E2 (standard and lowest), E3 (Two Sides: the side up) and E5 (single round).
import { cardPoints } from './cards.ts';
import type { GameState, Seat } from './types.ts';

export const TARGET_SCORE = 500;

export function scoreRound(s: GameState, winners: Seat[]): { points: number[]; scores: number[]; gameOver: boolean; winners: Seat[] } {
  const totals = s.hands.map((h) => h.reduce((k, c) => k + cardPoints(c, s.config.deck), 0));
  const points = Array(s.players).fill(0);
  if (s.config.scoring === 'lowest') {
    totals.forEach((t, i) => (points[i] = t));
  } else {
    const pot = totals.reduce((k, t, i) => (winners.includes(i) ? k : k + t), 0);
    for (const w of winners) points[w] = pot;
  }
  const scores = s.scores.map((v, i) => v + points[i]);
  if (s.config.scoring === 'single_round') return { points, scores, gameOver: true, winners: winners.slice() };
  if (!scores.some((v) => v >= TARGET_SCORE)) return { points, scores, gameOver: false, winners: [] };
  if (s.config.scoring === 'lowest') {
    const min = Math.min(...scores);
    return { points, scores, gameOver: true, winners: scores.flatMap((v, i) => (v === min ? [i] : [])) };
  }
  return { points, scores, gameOver: true, winners: winners.filter((w) => scores[w] >= TARGET_SCORE) };
}
