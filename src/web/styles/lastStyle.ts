// The style of the last room you were in, kept on this device: the home page and the join page dress in it.
// Truck Art until a room has been seen, and whenever the saved value is missing, junk or unreadable.
import { STYLE_IDS } from '../../shared/protocol.ts';
import type { StyleId } from '../../shared/protocol.ts';

export const STYLE_KEY = 'kalesh.style';
const FIRST: StyleId = 'truck';

function store(): Storage | null {
  try { return globalThis.localStorage ?? null; } catch { return null; }
}

export function savedStyle(storage: Pick<Storage, 'getItem'> | null = store()): StyleId {
  try {
    const v: unknown = JSON.parse(storage?.getItem(STYLE_KEY) ?? 'null');
    return typeof v === 'string' && (STYLE_IDS as readonly string[]).includes(v) ? (v as StyleId) : FIRST;
  } catch {
    return FIRST;
  }
}

export function saveStyle(style: StyleId, storage: Pick<Storage, 'setItem'> | null = store()): void {
  try { storage?.setItem(STYLE_KEY, JSON.stringify(style)); } catch { /* not saved */ }
}

/** The title as drawn: Truck Art paints it in Devanagari, a little larger; the others write Kalesh. */
export function wordmarkText(style: StyleId): { text: string; lang?: 'hi'; scale: number } {
  return style === 'truck' ? { text: 'कलेश', lang: 'hi', scale: 1.1 } : { text: 'Kalesh', scale: 1 };
}
