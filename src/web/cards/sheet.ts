// The new faces of the Two Sides and Brutal decks, as shown on the card sheet (/dev/cards?set=new) and checked by the tests.
import type { CardColour } from '../../game/types.ts';
import type { CardFace, Side } from './geometry.ts';

export interface SheetCard { face: CardFace; colour: CardColour | null; side: Side; name?: string; group?: string }
const L = 'Two Sides, light side', D = 'Two Sides, dark side', B = 'Brutal';
export const NEW_SHEET: readonly SheetCard[] = [
  { face: 'draw1', colour: 'red', side: 'light', name: 'Draw One', group: L }, { face: 'flip', colour: 'yellow', side: 'light', name: 'Flip', group: L },
  { face: 'wild2', colour: null, side: 'light', name: 'Wild Draw Two', group: L },
  { face: '5', colour: 'pink', side: 'dark', name: '5', group: D }, { face: '9', colour: 'teal', side: 'dark', name: '9', group: D },
  { face: 'draw5', colour: 'orange', side: 'dark', name: 'Draw Five', group: D }, { face: 'skipAll', colour: 'purple', side: 'dark', name: 'Skip Everyone', group: D },
  { face: 'reverse', colour: 'pink', side: 'dark', name: 'Reverse', group: D }, { face: 'flip', colour: 'teal', side: 'dark', name: 'Flip', group: D },
  { face: 'wild', colour: null, side: 'dark', name: 'Wild', group: D }, { face: 'wildColour', colour: null, side: 'dark', name: 'Wild Draw Colour', group: D },
  { face: 'draw4', colour: 'green', side: 'light', name: 'Draw Four', group: B }, { face: 'discardAll', colour: 'blue', side: 'light', name: 'Discard All', group: B },
  { face: 'skipAll', colour: 'red', side: 'light', name: 'Skip Everyone', group: B }, { face: 'wildRev4', colour: null, side: 'light', name: 'Wild Reverse Draw Four', group: B },
  { face: 'wild6', colour: null, side: 'light', name: 'Wild Draw Six', group: B }, { face: 'wild10', colour: null, side: 'light', name: 'Wild Draw Ten', group: B },
  { face: 'roulette', colour: null, side: 'light', name: 'Colour Roulette', group: B },
];
