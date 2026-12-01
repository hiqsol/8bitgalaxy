// Keys that work in any keyboard layout: a Latin layout (QWERTY, Dvorak, AZERTY) gives its own
// letter, any other (Ukrainian, Russian, Greek) the letter of the physical key, as on QWERTY.

/** The key of the event: a letter in lower case, the Latin one of its key in a non-Latin layout; '?' and '/' by their key too */
export function keyOf(e: KeyboardEvent): string {
  const k = e.key;
  if (k.length !== 1) return k;
  if (/^[a-z]$/i.test(k)) return k.toLowerCase();
  if (/^Key[A-Z]$/.test(e.code) && /\p{L}/u.test(k)) return e.code.slice(3).toLowerCase();
  if (e.code === 'Slash' && !/^[?/]$/.test(k)) return e.shiftKey ? '?' : '/';
  return k;
}
