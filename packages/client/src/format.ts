// Short texts for cards and moves.
import {
  type Ability,
  type Card,
  cardDef,
  contribution,
  type EndDef,
  type EndName,
  isPlayable,
  isUnknown,
  type Klass,
  type State,
  type SupportUse,
} from '@8bitgalaxy/engine';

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
  Militarization: 'Milz',
  Trade: 'Trad',
  Export: 'Expt',
  Extract: 'Extr',
  Recycle: 'Recy',
  Exhaust: 'Exht',
  Smuggle: 'Smgl',
  allacad: 'alac',
};

export function abilityText(a: Ability, short = false): string {
  if (a.kind === 'power') return a.field ? `${a.base}+${a.field}` : `${a.base}`;
  if (a.kind === 'plus') return a.what === 'power' ? `+${a.n}` : `+${a.n} ${short ? a.what.slice(0, 3) : a.what}`;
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
export const USES: SupportUse[] = ['primary', 'secondary', 'range', 'capacity'];

/** An End as a select shows it: its Level and Class, `2S` */
export function endText(card: Card | undefined, end: EndName): string {
  if (!card || isUnknown(card.def)) return end;
  const e = cardDef(card.def)[end];
  return `${e.level}${e.klass}`;
}

/** What a supporter gives with a use, as a select shows it: `1S`, `Explore`, `+1S`, `range 2`, `capacity 2` */
export function useText(state: State, uid: string, end: EndName | undefined, use: SupportUse): string {
  try {
    const c = contribution(state, uid, 'support', 'hand', { end, use });
    if (use === 'range') return `range ${c.range}`;
    if (use === 'capacity') return `capacity ${c.capacity}`;
    const power = (a: Ability) => a.kind === 'power' || (a.kind === 'plus' && a.what === 'power');
    return c.abilities.map((a) => `${abilityText(a)}${power(a) ? c.klass : ''}`).join(' ') || `no ${use}`;
  } catch {
    return use;
  }
}

export function cardName(card: Card | undefined): string {
  if (!card) return '?';
  if (isUnknown(card.def)) return card.def === '?Unit' ? 'hidden Unit' : 'hidden Structure';
  return card.def;
}

export const defOf = (card: Card) => cardDef(card.def);

/** Card face words of the legacy version: lowercase, at most 7 letters */
const TECH_WORDS: Record<string, string> = {
  Shipyard: 'shpyrd',
  Militarization: 'mobilz',
  Navigation: 'navi',
  DoNotDeplete: 'nodeplt',
  PlusFactory: '+fctry',
  PlusLaboratory: '+lab',
  EfficientUpgrade: 'effupgr',
  MinusRequirement: '-req',
  PlusHero: '+hero',
};

/** One Ability as printed on the card: `2+1`, `+1`, `+1rng`, `academy` */
export function cardWord(a: Ability): string {
  if (a.kind === 'power') return a.field ? `${a.base}+${a.field}` : `${a.base}`;
  if (a.kind === 'plus') return a.what === 'power' ? `+${a.n}` : `+${a.n}${a.what === 'range' ? 'rng' : a.what.slice(0, 3)}`;
  return TECH_WORDS[a.tech] ?? a.tech.toLowerCase().slice(0, 7);
}
