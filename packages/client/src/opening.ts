// A player's choice of [[Opening]] in the lobby: a named one, the random deal or a custom stack,
// kept in this browser per seat. Piles are bottom first, as the engine holds them.
import { namedOpening, openingCards, type Opening, resolveOpening, scenario } from '@8bitgalaxy/engine';

/** A plain copy: structuredClone refuses the reactive proxies of the lobby */
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

export const RANDOM = 'Random deal';
export const CUSTOM = 'custom';

export interface OpeningChoice {
  /** a named Opening, RANDOM or CUSTOM */
  kind: string;
  heroes: string[];
  /** CUSTOM only: the stacked piles, bottom first */
  factory: string[][];
  laboratory: string[][];
}

export const NAMES = scenario.OPENINGS.map((o) => o.name);

/** The default: the first named Opening, Quick start */
export function namedChoice(name = NAMES[0]): OpeningChoice {
  const o = namedOpening(name)!;
  return { kind: name, heroes: [...o.heroes], factory: clone(o.factory), laboratory: clone(o.laboratory) };
}

export const randomChoice = (heroes = [...scenario.START.heroes]): OpeningChoice => ({ kind: RANDOM, heroes, factory: [], laboratory: [] });

/** Shuffled and dealt one by one, as the random deal does, to start a custom stack from */
function dealt(cards: string[], n: number): string[][] {
  const a = [...cards];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  const piles: string[][] = Array.from({ length: n }, () => []);
  a.forEach((c, i) => piles[i % n].push(c));
  return piles;
}

/** A custom stack to edit: the piles of the choice, a random deal stacked for real */
export function toCustom(c: OpeningChoice): OpeningChoice {
  if (c.kind === CUSTOM) return c;
  if (c.kind !== RANDOM) return { ...clone(c), kind: CUSTOM };
  const cards = openingCards(c.heroes);
  return { kind: CUSTOM, heroes: [...c.heroes], factory: dealt(cards.factory, scenario.START.factoryPiles), laboratory: dealt(cards.laboratory, scenario.START.laboratoryPiles) };
}

/**
 * Other Heroes: a newly chosen Hero leaves the Factory, the one it replaces takes its place there;
 * a named Opening changed so becomes custom
 */
export function withHeroes(c: OpeningChoice, heroes: string[]): OpeningChoice {
  if (c.kind === RANDOM) return { ...c, heroes };
  const out = toCustom(clone(c));
  const gone = c.heroes.filter((h) => !heroes.includes(h));
  const come = heroes.filter((h) => !c.heroes.includes(h));
  come.forEach((h, i) => {
    for (const p of out.factory) {
      const at = p.indexOf(h);
      if (at >= 0) p[at] = gone[i];
    }
  });
  out.heroes = heroes;
  return out;
}

/** Put a card of a row above another card of the same row, or on top of a pile when `before` is null */
export function moveCard(c: OpeningChoice, row: 'factory' | 'laboratory', card: string, pile: number, before: string | null): OpeningChoice {
  const out = clone(c);
  const piles = out[row];
  const from = piles.find((p) => p.includes(card));
  if (!from || card === before) return c;
  from.splice(from.indexOf(card), 1);
  const to = piles[pile];
  // bottom first: above a card is right after it
  if (before === null) to.push(card);
  else to.splice(to.indexOf(before) + 1, 0, card);
  return out;
}

/** The Opening the engine takes */
export function toOpening(c: OpeningChoice): Opening {
  if (c.kind === RANDOM) return { heroes: [...c.heroes] };
  if (c.kind === CUSTOM) return { heroes: [...c.heroes], factory: clone(c.factory), laboratory: clone(c.laboratory) };
  return { name: c.kind };
}

/** The rule a choice breaks, or '' */
export function openingError(c: OpeningChoice): string {
  try {
    resolveOpening(toOpening(c));
    return '';
  } catch (e) {
    return (e as Error).message;
  }
}

const KEY = (seat: string) => `8bitgalaxy.opening.${seat}`;

/** The choice kept for a seat of this browser, else Quick start */
export function loadChoice(seat: string): OpeningChoice {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY(seat)) ?? 'null') as OpeningChoice | null;
    if (saved && (saved.kind === RANDOM || saved.kind === CUSTOM || NAMES.includes(saved.kind)) && !openingError(saved)) return saved;
  } catch {
    // storage blocked or the save unreadable: the default
  }
  return namedChoice();
}

export function saveChoice(seat: string, c: OpeningChoice): void {
  try {
    localStorage.setItem(KEY(seat), JSON.stringify(c));
  } catch {
    // storage may be blocked
  }
}
