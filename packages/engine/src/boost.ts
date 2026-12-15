// [[Boost]]: a participant adds to the Ability it gives, by up to its amount, paid by Energy from Hand or the Goods of a Star; see ADR 0003.
import { card, controller, fieldCardsIn, publicName } from './board';
import { capacityOf, createHubTech, HANDLES, hubTech, isStructure, typeOf } from './cards';
import { check } from './errors';
import type { ActionDecl, Boost, BoostTo, CardType, Klass, PlayerId, State, Tokens } from './types';

/** [[Star Capacity]]: the Capacities of the Structures in the Star, its World too, see [[World]] 6; ASSUMPTION: a Damaged one gives none */
export function starCapacity(state: State, star: string): number {
  return fieldCardsIn(state, star)
    .filter((c) => isStructure(c) && c.face !== 'damaged')
    .reduce((n, c) => n + capacityOf(c), 0);
}

export const goodsAt = (state: State, star: string): number => state.stars[star]?.goods ?? 0;

/** When the Star Capacity drops below its Goods, the excess is lost, see [[Goods]] 6.2 */
export function dropExcessGoods(state: State): void {
  for (const star of Object.values(state.stars)) {
    if (!star.goods) continue;
    star.goods = Math.min(star.goods, starCapacity(state, star.id));
    if (!star.goods) delete star.goods;
  }
}

/** The tokens a play spends: Energy from Hand, Goods by Star */
export interface Spend {
  energy: number;
  goods: Record<string, number>;
}

export const noSpend = (): Spend => ({ energy: 0, goods: {} });

export const tokensOf = (tokens: Tokens[] | undefined): number => (tokens ?? []).reduce((n, t) => n + t.n, 0);

export function addTokens(spend: Spend, tokens: Tokens[]): void {
  for (const t of tokens) {
    check(Number.isInteger(t.n) && t.n > 0, 'a boost is a whole number of tokens');
    if (t.goods === undefined) spend.energy += t.n;
    else spend.goods[t.goods] = (spend.goods[t.goods] ?? 0) + t.n;
  }
}

/**
 * The tokens are there: Energy in Hand, Goods only at the Stars the play takes them from,
 * of a Star the player controls, never a [[Disputed]] one, see [[Goods]] 5
 */
export function checkTokens(state: State, player: PlayerId, spend: Spend, stars: string[], energy = state.homes[player].energy): void {
  check(spend.energy <= energy, `not enough Energy to boost: ${spend.energy} of ${energy}`);
  for (const [star, n] of Object.entries(spend.goods)) {
    check(stars.includes(star), `the Goods of S${star} don't pay this play: only Goods at ${stars.map((s) => `S${s}`).join(' or ')}`);
    check(controller(state, star) === player, `S${star} is not yours: its Goods don't pay`);
    check(n <= goodsAt(state, star), `not enough Goods at S${star}: ${n} of ${goodsAt(state, star)}`);
  }
}

export function spendTokens(state: State, player: PlayerId, spend: Spend): void {
  state.homes[player].energy -= spend.energy;
  for (const [star, n] of Object.entries(spend.goods)) {
    const s = state.stars[star];
    s.goods = goodsAt(state, star) - n;
    if (!s.goods) delete s.goods;
  }
}

/** The Classes that can pay a build on a card: those that handle it, never Military, see [[Class]] 6 */
export const builds = (k: Klass, type: CardType | undefined) => k !== 'M' && (!type || HANDLES[type].includes(k));

/** The top card of a Factory pile */
const topOf = (state: State, player: PlayerId, pile: number | undefined) => {
  const cards = pile === undefined ? undefined : state.homes[player].factory[pile]?.cards;
  return cards?.length ? cards[cards.length - 1] : undefined;
};

/** The card type an Action builds, when it builds one */
function buildType(state: State, player: PlayerId, decl: ActionDecl): CardType | undefined {
  const top = (pile: number | undefined) => {
    const cards = pile === undefined ? undefined : state.homes[player].factory[pile]?.cards;
    return cards?.length ? typeOf(card(state, cards[cards.length - 1])) : undefined;
  };
  if (decl.kind === 'create') return top(decl.create?.piles[0]);
  if (decl.kind === 'upgrade') return decl.upgrade && state.cards[decl.upgrade.old] ? typeOf(card(state, decl.upgrade.old)) : undefined;
  if (decl.kind === 'recover') return decl.recover && state.cards[decl.recover.card] ? typeOf(card(state, decl.recover.card)) : undefined;
  return undefined;
}

/** What the participants give for the Action's Class: a starter's End, the Ends that give a Technology, the power of each Class */
export interface ClassInput {
  starter: Klass;
  settler?: Klass;
  techs: Map<string, Klass[]>;
  power: Record<Klass, number>;
}

/**
 * The [[Action]]'s one [[Class]], see [[PerformAction]] 1.2: at a [[Hub]] the Hub's, else of the End
 * that gives its Technology, else the one its page names; a [[Move]] has none.
 * Of several Ends that could give it, the one that gives the most power.
 */
export function actionClass(state: State, player: PlayerId, decl: ActionDecl, x: ClassInput): Klass | null {
  const type = buildType(state, player, decl);
  const best = (ks: Klass[]) => (ks.length ? ks.reduce((a, b) => (x.power[b] > x.power[a] ? b : a)) : null);
  const of = (tech: string, build = false) => best([...new Set(x.techs.get(tech) ?? [])].filter((k) => !build || builds(k, type)));
  switch (decl.kind) {
    case 'move':
      return null;
    case 'attack':
      return 'M';
    case 'research':
      return 'S';
    case 'manage':
    case 'landing':
      // a Basic action of any Class, see [[Manage]] 1, [[Landing]] 1
      return x.starter;
    case 'explore':
      return of('Explore');
    case 'recover':
      return of('Recover', true);
    case 'extract':
      return of('Extract');
    case 'barrier':
      return of('Barrier');
    case 'defection':
      return of('Defection');
    case 'contact':
      return of('Contact');
    case 'plusPile':
      return of('PlusPile');
    case 'recycle':
      // a Production and Science Technology, see [[Recycle]] 1
      return best([...new Set(x.techs.get('Recycle') ?? [])].filter((k) => k === 'P' || k === 'S'));
    case 'create':
      if (decl.create?.settler) return x.settler ?? null;
      if (type === 'Hyperstructure') {
        // the Industrial half at a Shipyard, the Social one at an Academy, with Stellar Forge at a Shipyard in Production, see [[StellarForge]]
        const top = topOf(state, player, decl.create?.piles[0]);
        if (top && state.turn.halves?.some((h) => h.card === top)) return of('Shipyard', true);
        return of('Academy', true) ?? (x.techs.has('Shipyard') ? 'P' : null);
      }
      return type ? of(createHubTech(type), true) : null;
    case 'upgrade':
      return type ? of(hubTech(type), true) : null;
  }
}

/** What a participant gives that a boost can add to, see [[Boost]] 2 */
export interface Gives {
  card: string;
  klass: Klass;
  /** the Power it provides, by Class: its End's, another a Plus names, `+1power` to any, see [[Plus]] 3.1 */
  power: Partial<Record<Klass, number>>;
  anypower: number;
  range: number;
  capacity: number;
  hidden: boolean;
  /** it is in a Group, its Range counts there */
  grouped: boolean;
}

/** The most a participant boosts, by up to what it gives, see [[Boost]] 2; the reason when it gives nothing */
export function boostLimit(state: State, decl: ActionDecl, klass: Klass | null, g: Gives, to: BoostTo): number | string {
  const name = publicName(state, g.card);
  if (to === 'power') {
    if (!klass && decl.kind === 'move') return `a Move needs no Power: ${name} boosts Range or Capacity`;
    if (!klass) return `the Action has no Class yet, its Hub or Technology sets it: ${name} can't boost Power`;
    // it boosts the Power it provides to the Action's Class, whatever its End's Class, see [[Boost]] 2.1
    const power = (g.power[klass] ?? 0) + g.anypower;
    if (!power) return `${name} gives no ${klass} power to this ${klass} Action`;
    // a Hidden card boosts a Combat up to 1, see [[Combat]] 6.2
    return decl.kind === 'attack' && g.hidden ? 1 : power;
  }
  if (to === 'range') return g.range && g.grouped ? g.range : `${name} gives no Range to a Group`;
  if (decl.kind !== 'move') return `only a Move carries Cargo: ${name} can't boost Capacity`;
  return g.capacity || `${name} gives no Capacity`;
}

/** Check a participant's boost: the Ability is one it gives, the amount within what it gives */
export function checkBoost(state: State, decl: ActionDecl, klass: Klass | null, g: Gives, b: Boost): number {
  const n = tokensOf(b.tokens);
  const limit = boostLimit(state, decl, klass, g, b.to);
  check(typeof limit === 'number', limit as string);
  check(n <= (limit as number), `${publicName(state, g.card)} boosts ${b.to === 'power' ? `${klass} power` : b.to === 'range' ? 'Range' : 'Capacity'} by up to ${limit}, not ${n}`);
  return n;
}

const LETTER: Record<BoostTo, string> = { power: '', range: 'r', capacity: 'l' };

/** The letter of what a boost adds to: the Class letter for Power, `r` Range, `l` Capacity, see [[Notation]] */
export const boostLetter = (to: BoostTo, klass: Klass | string) => LETTER[to] || klass.toLowerCase();

/** A boost written after what its card gives: `+e1s`, `+g2l@S21`, see [[Notation]] */
export function boostNote(tokens: Tokens[], letter: string): string {
  return tokens.map((t) => `+${t.goods === undefined ? 'e' : 'g'}${t.n}${letter}${t.goods === undefined ? '' : `@S${t.goods}`}`).join('');
}

const ITEM_RE = /^([eg])(\d+)([a-z])(?:@S((?:[+-]?\d){2}))?$/;

/** A boost item of a `:gives` text read back: `e1s`, `g2l@S21`; null for another item */
export function readBoostItem(item: string): { letter: string; tokens: Tokens } | null {
  const m = ITEM_RE.exec(item);
  if (!m || (m[1] === 'g') !== !!m[4]) return null;
  return { letter: m[3], tokens: m[1] === 'g' ? { n: Number(m[2]), goods: m[4] } : { n: Number(m[2]) } };
}

export const boostTo = (letter: string): BoostTo => (letter === 'r' ? 'range' : letter === 'l' ? 'capacity' : 'power');
