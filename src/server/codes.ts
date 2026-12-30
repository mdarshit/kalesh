// Four-character room codes without look-alike characters (no I, L, O, 0, 1).
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export function isCode(s: string): boolean {
  return /^[A-HJKMNP-Z2-9]{4}$/.test(s.toUpperCase());
}

export function newCode(taken: Set<string>, rng: () => number): string {
  for (;;) {
    let code = '';
    for (let i = 0; i < 4; i++) code += CODE_ALPHABET[Math.floor(rng() * CODE_ALPHABET.length)];
    if (!taken.has(code)) return code;
  }
}
