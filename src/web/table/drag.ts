// Drag to play: how far a card has travelled towards the discard pile.

/** Drag past this share of the way to the discard pile and let go to play. */
export const DRAG_PLAY = 0.4;

/** How far along the way from the card to the pile a drag has gone (0 at rest, 1 on the pile). */
export function dragProgress(dx: number, dy: number, card: { x: number; y: number }, pile: { x: number; y: number }): number {
  const vx = pile.x - card.x, vy = pile.y - card.y;
  const len2 = vx * vx + vy * vy;
  return len2 ? (dx * vx + dy * vy) / len2 : 0;
}
