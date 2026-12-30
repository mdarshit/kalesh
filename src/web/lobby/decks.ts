// Deck choice in the Rules tab (D3, E4): each deck starts at its own scoring.
import type { Config, Deck } from '../../game/types.ts';

/** Brutal starts at one round (E4); Classic and Two Sides at 500. Two Sides has no Older start (S6). Picking the deck already chosen changes nothing. */
export function switchDeck(c: Config, deck: Deck): Config {
  if (c.deck === deck) return c;
  return { ...c, deck, scoring: deck === 'brutal' ? 'single_round' : 'standard', ...(deck === 'twosides' ? { olderStart: false } : {}) };
}

/** Brutal has no lowest-total game: knocked-out players hold no cards (E4). */
export function scoringOptions(deck: Deck): { value: Config['scoring']; text: string }[] {
  return deck === 'brutal'
    ? [{ value: 'single_round', text: 'One round' }, { value: 'standard', text: 'To 500' }]
    : [{ value: 'standard', text: 'To 500' }, { value: 'lowest', text: 'Lowest at 500' }, { value: 'single_round', text: 'One round' }];
}
