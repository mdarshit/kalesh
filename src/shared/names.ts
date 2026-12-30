// Player names: cleaned, at most 16 characters, numbered when taken.
export const NAME_MAX = 16;
export const BOT_NAMES = ['Pinky', 'Golu', 'Chintu', 'Bunty', 'Guddu', 'Babloo', 'Munna', 'Tinku', 'Sonu'];

export function cleanName(raw: string): string | null {
  const s = raw.normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/gu, ' ').trim();
  const cut = [...s].slice(0, NAME_MAX).join('').trim();
  return cut ? cut : null;
}

export function uniqueName(name: string, taken: string[]): string {
  const lower = new Set(taken.map((t) => t.toLocaleLowerCase()));
  if (!lower.has(name.toLocaleLowerCase())) return name;
  for (let k = 2; ; k++) {
    const tail = ` ${k}`;
    const base = [...name].slice(0, NAME_MAX - tail.length).join('').trimEnd();
    const candidate = base + tail;
    if (!lower.has(candidate.toLocaleLowerCase())) return candidate;
  }
}
