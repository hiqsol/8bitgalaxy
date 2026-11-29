// The card skin, see adr/0005-card-skin.md: `data-skin` on <html> picks the CSS layer over the PPFace DOM.
// Read from ?skin=, then localStorage, then VITE_SKIN, else legacy; a toggle sets and stores it, no reload.
import { ref } from 'vue';

export const SKINS = ['legacy', 'badge'] as const;
export type Skin = (typeof SKINS)[number];

const KEY = 'skin';
const valid = (s: unknown): s is Skin => SKINS.includes(s as Skin);

function stored(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function initial(): Skin {
  const q = new URLSearchParams(location.search).get('skin');
  for (const s of [q, stored(), import.meta.env.VITE_SKIN]) if (valid(s)) return s;
  return 'legacy';
}

/** the skin in use, reactive for the toggles */
export const skin = ref<Skin>('legacy');

/** the font of the badge skin, fetched the first time the skin is on */
const FONT = 'https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@600;700;800&display=swap';
function apply(s: Skin) {
  skin.value = s;
  document.documentElement.dataset.skin = s;
  if (s === 'badge' && !document.querySelector(`link[href="${FONT}"]`)) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = FONT;
    document.head.append(link);
  }
}

export function setSkin(s: Skin) {
  apply(s);
  // the Deck gallery lays its Anatomy callouts out again
  window.dispatchEvent(new Event('skin'));
  try {
    localStorage.setItem(KEY, s);
  } catch {
    // a private window: the skin lasts the page
  }
}

export const toggleSkin = () => setSkin(skin.value === 'legacy' ? 'badge' : 'legacy');

/** at start: the attribute is set before the first card is drawn */
export const initSkin = () => apply(initial());
