// Short vibrations on phones that have them: hit by a draw card, caught, your turn.
export const BUZZ = { hit: [60, 40, 60], caught: [140], turn: [25] } as const;
export type BuzzKind = keyof typeof BUZZ;

/** Switched with the table's Sound button. */
export const haptics = { on: true };

export function buzz(kind: BuzzKind, nav: { vibrate?: (p: number[]) => boolean } | undefined = typeof navigator === 'undefined' ? undefined : navigator): boolean {
  if (!haptics.on || !nav || typeof nav.vibrate !== 'function') return false;
  try { return nav.vibrate([...BUZZ[kind]]); } catch { return false; }
}
