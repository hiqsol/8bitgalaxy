// Short texts for cards and moves.
import {
  type Ability,
  type Card,
  cardDef,
  cardName as noteName,
  fullName,
  givesFor,
  locate,
  onField,
  type EndDef,
  type EndName,
  isPlayable,
  isUnknown,
  type Klass,
  type PlusKind,
  type State,
  type SupportUse,
} from '@8bitgalaxy/engine';
import type { IconName } from './skin/symbols';

export const KLASS_NAMES: Record<Klass, string> = { M: 'Military', C: 'Culture', P: 'Production', S: 'Science' };

const TECH_SHORT: Record<string, string> = {
  Academy: 'Acad',
  Shipyard: 'Yard',
  Upgrade: 'Upgr',
  Recover: 'Recv',
  Explore: 'Expl',
  Retreat: 'Retr',
  Stealth: 'Stlh',
  Navigation: 'Navi',
  Hijack: 'Hijk',
  Trade: 'Trad',
  Extract: 'Extr',
  Recycle: 'Recy',
  Exhaust: 'Exht',
  Smuggle: 'Smgl',
  allacad: 'alac',
};

export function abilityText(a: Ability, short = false): string {
  if (a.kind === 'spent') return `(${abilityText(a.of, short)})`;
  // a Plus by its letter when short, by its word capitalized else: `+1d`, `+1Defense`, see [[Deck]] 2.2
  if (a.kind === 'plus') return a.what === 'power' ? `+${a.n}${a.klass?.toLowerCase() ?? ''}` : `+${a.n}${(short && PLUS_LETTERS[a.what]) || PLUS_WORDS[a.what]}`;
  const name = short ? (TECH_SHORT[a.tech] ?? a.tech.slice(0, 4)) : a.tech;
  return isPlayable(a) ? name : `(${name})`;
}

export const abilitiesText = (list: Ability[], short = false) => list.map((a) => abilityText(a, short)).join(', ') || '-';

/** `2+1` as printed: Level and ExtraCost */
export function levelText(e: EndDef): string {
  if (!e.extraCost) return `${e.level}`;
  return e.extraCost > 0 ? `${e.level}+${e.extraCost}` : `${e.level}${e.extraCost}`;
}

export const ENDS: EndName[] = ['strong', 'weak'];
export const USES: SupportUse[] = ['primary', 'secondary', 'tertiary', 'range', 'capacity'];

/** An End as a select shows it: the card in [[Notation]] with that End up, `S2m`, `S1s/2m` */
export function endText(card: Card | undefined, end: EndName): string {
  if (!card || isUnknown(card.def)) return end;
  return noteName(card.def, end);
}

/** What a supporter gives with a use, in [[Notation]] as a select shows it: `1s`, `Explore`, `2r`, `2l` */
export function useText(state: State, uid: string, end: EndName | undefined, use: SupportUse): string {
  try {
    const loc = locate(state, uid);
    const from = onField(loc) ? loc.star : 'hand';
    return givesFor(state, uid, end ?? state.cards[uid].end, use, from) || `no ${use}`;
  } catch {
    return use;
  }
}

/** A card in [[Notation]] as the player sees it: `S2m`, `S1s/2m Damaged`, `Hidden Unit` */
export function cardName(card: Card | undefined): string {
  if (!card) return '?';
  if (isUnknown(card.def)) return card.def === '?Unit' ? 'Hidden Unit' : 'Hidden Structure';
  return `${noteName(card.def, card.end)}${card.face === 'damaged' ? ' Damaged' : card.face === 'hidden' ? ' Hidden' : ''}`;
}

/** The full name of a card for a tooltip: `Ship-2m/1s` */
export const cardTitle = (card: Card | undefined): string => (card ? fullName(card.def) : '');

export const defOf = (card: Card) => cardDef(card.def);

/** Card face words of a Technology are whole and lowercase but a few kept short, a Plus or a Minus Technology prints its sign */
const TECH_WORDS: Record<string, string> = {
  Navigation: 'navi',
  Megacademy: 'megacad',
  DysonCollector: 'dyson',
  PlusFactory: '+factory',
  PlusLaboratory: '+laboratory',
  MinusRequirement: '-requirement',
  PlusHero: '+hero',
};

/** A Technology by the name its End prints: Explore on a Military End is Recon, see [[Deck]] Notes 9 */
export const printedTech = (tech: string, klass?: Klass) => (tech === 'Explore' && klass === 'M' ? 'Recon' : tech);

/** A [[Plus]] by its word, capitalized as a whole word is, a letter stays lowercase: `+2Defense`, `+1d`, see [[Deck]] 2.2 */
const PLUS_WORDS: Record<Exclude<PlusKind, 'power'>, string> = {
  anypower: 'Power',
  defense: 'Defense',
  capacity: 'Capacity',
  range: 'Range',
  energy: 'Energy',
  goods: 'Goods',
  draw: 'Draw',
  restore: 'Restore',
};
/** A [[Plus]] by its letter, as the Deck prints it: `+1d` */
const PLUS_LETTERS: Partial<Record<PlusKind, string>> = { defense: 'd', capacity: 'l', range: 'r', energy: 'e', goods: 'g' };
/** a Plus of no Class prints in black, the Powers keep their Class color: `+2Defense` is Military, `+1Power` of any Class black */
const CLASSLESS = new Set<PlusKind>(['energy', 'goods', 'range', 'capacity', 'anypower']);
export const isClassless = (a: Ability) => a.kind === 'plus' && CLASSLESS.has(a.what);
/** The Class a Power names when not its End's, see [[Plus]] 3.1 */
export const powerClass = (a: Ability): Klass | undefined => (a.kind === 'spent' ? powerClass(a.of) : a.kind === 'plus' ? a.klass : undefined);

/** One Ability as printed on an End of `klass`: `2+1`, `+1`, `+1Range`, `academy` */
export function cardWord(a: Ability, klass?: Klass): string {
  // a spent one prints what it would give, grey, see isSpent
  if (a.kind === 'spent') return cardWord(a.of, klass);
  if (a.kind === 'plus') return a.what === 'power' ? `+${a.n}` : `+${a.n}${PLUS_WORDS[a.what]}`;
  const tech = printedTech(a.tech, klass);
  return TECH_WORDS[tech] ?? tech.toLowerCase();
}

/** a name longer than this prints in two lines if it is two words, see splitWord */
const SPLIT_FROM = 9;
/**
 * A long Technology name of two words in two lines, `ancient` over `outbreak`: the words of its CamelCase,
 * lowercase as cardWord prints them; undefined for a short or a one-word name, a Plus and a kept-short word
 */
export function splitWord(a: Ability, klass?: Klass): [string, string] | undefined {
  if (a.kind === 'spent') return splitWord(a.of, klass);
  if (a.kind !== 'tech') return undefined;
  const tech = printedTech(a.tech, klass);
  if (TECH_WORDS[tech] || tech.length < SPLIT_FROM) return undefined;
  const words = tech.split(/(?<=[a-z])(?=[A-Z])/);
  return words.length === 2 ? [words[0].toLowerCase(), words[1].toLowerCase()] : undefined;
}

/** The icon the badge skin prints after the number of a Plus in place of its word: `+2` and a crate is `+2Goods` */
const PLUS_ICONS: Partial<Record<PlusKind, IconName>> = {
  energy: 'energy',
  goods: 'goods',
  anypower: 'power',
  range: 'range',
  capacity: 'capacity',
  defense: 'defense',
  draw: 'draw',
  restore: 'restore',
};
/** A Technology printed as a plus and an icon, spent too: `+` and the Hero is PlusHero, see [[PlusHero]] 1 */
const TECH_ICONS: Record<string, { number: string; word: string; icon: IconName }> = {
  PlusHero: { number: '+', word: 'hero', icon: 'hero' },
};
/** A spent Ability, printed grey: it gives nothing, see [[PlusHero]] 4 */
export const isSpent = (a: Ability) => a.kind === 'spent';
/** A Plus as the badge skin prints it: its number, and the icon that stands for its word, see [[Notation]] */
export function plusIcon(a: Ability): { number: string; word: string; icon: IconName } | undefined {
  if (a.kind === 'spent') return plusIcon(a.of);
  if (a.kind === 'tech') return TECH_ICONS[a.tech];
  if (a.kind !== 'plus') return undefined;
  const icon = PLUS_ICONS[a.what];
  return icon && { number: `+${a.n}`, word: PLUS_WORDS[a.what as Exclude<PlusKind, 'power'>], icon };
}

/** A word longer than 6 letters prints smaller, 6 letters wide: `+1Energy` at 3/4 of the font */
export const wordScale = (word: string) => Math.min(1, 6 / Math.max(word.length, 1));
