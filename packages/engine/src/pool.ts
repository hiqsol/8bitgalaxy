// What the participants of an action provide, see [[PerformAction]] and [[Support]].
import { card, isActiveFor, isOverlapped, locate, onField, starOf } from './board';
import { actionClass, addTokens, boostLimit, checkBoost, type Gives, noSpend, type Spend, tokensOf } from './boost';
import { capacityOf, endOf, isActor, isPlayable, isStructure, rangeOf, techsOf } from './cards';
import { spaceBonus } from './face';
import { neighbours } from './field';
import { RuleError } from './errors';
import type { Ability, ActionDecl, Boost, BoostTo, EndName, Klass, PlayerId, State, SupportUse } from './types';

export interface Contribution {
  card: string;
  mode: 'direct' | 'support';
  /** 'hand' or the Star the card is in */
  from: string;
  end: EndName;
  klass: Klass;
  level: number;
  /** abilities in use */
  abilities: Ability[];
  /** Power of its End's Class */
  power: number;
  /** Power of other Classes, see otherPowerOf */
  otherPower: Partial<Record<Klass, number>>;
  techs: string[];
  range: number;
  capacity: number;
  /** Hand supporter giving Range: the group it joins */
  group?: string;
  starter?: boolean;
  hidden: boolean;
  /** its [[Boost]], checked against what it gives */
  boost?: Boost;
  /** a Supporter overloaded by [[Exhaust]]: Destroyed from Hand, Damaged in a Star after the Action */
  exhausted?: boolean;
}

export interface Group {
  star: string;
  range: number;
  cards: string[];
}

export interface Pool {
  contributions: Contribution[];
  power: Record<Klass, number>;
  /** technology -> Classes of the Ends that provide it */
  techs: Map<string, Klass[]>;
  /** groups of participants outside the destination, see [[PerformAction]] 4 */
  groups: Group[];
  capacity: number;
  /** the [[Action]]'s one [[Class]], null for a Move, see [[PerformAction]] 1.2 */
  klass: Klass | null;
  /** the tokens the boosts spend */
  spend: Spend;
  /** the revealed Spaces beside the Source that give the Action Power of its Class, each its own: a [[Pulsar]] +1s,
   * `Space1r+1p` */
  bonus?: { space: string; n: number }[];
}

const zero = (): Record<Klass, number> => ({ M: 0, C: 0, P: 0, S: 0 });

/** Abilities a card gives with the chosen use, see [[Support]] 2, [[Ability]] 3 */
export function abilitiesInUse(state: State, uid: string, end: EndName, mode: 'direct' | 'support', use?: SupportUse): Ability[] {
  const c = card(state, uid);
  const e = endOf(c, end);
  const field = onField(locate(state, uid));
  // an overlapped card loses its Secondary and Tertiary, see [[Slot]] 5
  const overlapped = field && isOverlapped(state, uid);
  const secondary = overlapped ? [] : e.secondary;
  const tertiary = overlapped ? [] : (e.tertiary ?? []);
  const primary = e.primary;
  let list: Ability[];
  if (mode === 'direct') list = [...primary, ...secondary, ...tertiary];
  else if (use === 'primary') list = primary;
  else if (use === 'secondary') list = secondary;
  else if (use === 'tertiary') list = tertiary;
  else list = [];
  // [[Exhaust]] overloads a Supporter: it gives all its Abilities, then it is Destroyed or Damaged
  if (mode === 'support' && overloads(list)) list = [...primary, ...secondary, ...tertiary];
  return list.filter(isPlayable);
}

/** The Abilities in use give [[Exhaust]] */
export const overloads = (list: Ability[]) => techsOf(list).includes('Exhaust');

/** Power of the End's Class */
export function powerOf(abilities: Ability[]): number {
  let n = 0;
  for (const a of abilities) {
    if (a.kind === 'plus' && a.what === 'power' && !a.klass) n += a.n;
  }
  return n;
}

/** Power of other Classes than the End's, by Class: `+1m` on a Production End, see [[Plus]] 3.1 */
export function otherPowerOf(abilities: Ability[]): Partial<Record<Klass, number>> {
  const out: Partial<Record<Klass, number>> = {};
  for (const a of abilities) {
    if (a.kind === 'plus' && a.what === 'power' && a.klass) out[a.klass] = (out[a.klass] ?? 0) + a.n;
  }
  return out;
}

export const plusOf = (abilities: Ability[], what: string) =>
  abilities.reduce((n, a) => n + (a.kind === 'plus' && a.what === what ? a.n : 0), 0);

export function contribution(
  state: State,
  uid: string,
  mode: 'direct' | 'support',
  from: string,
  opts: { end?: EndName; use?: SupportUse; moving?: boolean } = {},
): Contribution {
  const c = card(state, uid);
  const end = opts.end ?? c.end;
  const e = endOf(c, end);
  // a Hidden card in a Move gives only Range 1 and Capacity 1, see [[Hidden]]
  const hiddenMove = c.face === 'hidden' && opts.moving;
  const abilities = hiddenMove ? [] : abilitiesInUse(state, uid, end, mode, opts.use);
  const virtual = hiddenMove ? c : { ...c, face: 'front' as const };
  const direct = mode === 'direct';
  return {
    ...(mode === 'support' && overloads(abilities) ? { exhausted: true } : {}),
    card: uid,
    mode,
    from,
    end,
    klass: e.klass,
    level: e.level,
    abilities,
    power: powerOf(abilities),
    otherPower: otherPowerOf(abilities),
    techs: techsOf(abilities),
    range: (direct || opts.use === 'range' ? rangeOf(virtual, end) : 0) + plusOf(abilities, 'range'),
    capacity: (direct || opts.use === 'capacity' ? capacityOf(virtual, end) : 0) + plusOf(abilities, 'capacity'),
    hidden: c.face === 'hidden',
  };
}

/**
 * Can the card start an action from the Field by [[Starter]]: an own enabled card with Starter
 * on its End that is up, a Structure only when [[Ready]], its strong End up
 */
export function isFieldStarter(state: State, player: PlayerId, uid: string): boolean {
  const c = state.cards[uid];
  if (!c || c.face !== 'front' || !isActiveFor(state, uid, player)) return false;
  const star = starOf(state, uid);
  if (!star || (isStructure(c) && c.end !== 'strong')) return false;
  return contribution(state, uid, 'direct', star).techs.includes('Starter');
}

/**
 * Collect the participants of an action: the starter and supporters from
 * Hand, direct participants in the source and destination, remote
 * supporters from other Stars.
 */
export function buildPool(state: State, player: PlayerId, decl: ActionDecl): Pool {
  const moving = decl.kind === 'move';
  const seen = new Set<string>();
  const contributions: Contribution[] = [];
  const destStar = state.stars[decl.destination] ? decl.destination : null;

  if (state.homes[player].hand.includes(decl.starter)) {
    if (!isActor(card(state, decl.starter))) throw new RuleError('the starter must be an Actor');
    contributions.push({
      ...contribution(state, decl.starter, 'support', 'hand', { end: decl.starterEnd, use: decl.starterUse }),
      starter: true,
      group: decl.starterUse === 'range' ? decl.source : undefined,
      boost: decl.starterBoost,
    });
  } else {
    // a Field starter is a direct participant in its own Star, the source, see [[Starter]]
    if (!isFieldStarter(state, player, decl.starter)) throw new RuleError('the starter must be an Actor from your Hand or a ready Field card with Starter');
    const star = starOf(state, decl.starter)!;
    if (star !== decl.source) throw new RuleError("a Field starter's source is its own Star");
    contributions.push({ ...contribution(state, decl.starter, 'direct', star, { moving }), starter: true, boost: decl.starterBoost });
  }
  seen.add(decl.starter);

  for (const p of decl.participants) {
    if (seen.has(p.card)) throw new RuleError('a card takes part only once');
    seen.add(p.card);
    if (!isActiveFor(state, p.card, player)) throw new RuleError(`${p.card} is not active for you`);
    const star = starOf(state, p.card);
    if (!star) {
      if (!p.use || !p.end) throw new RuleError('a Hand supporter needs an End and the ability it gives');
      contributions.push({
        ...contribution(state, p.card, 'support', 'hand', { end: p.end, use: p.use }),
        group: p.use === 'range' ? (p.group ?? decl.source) : undefined,
        boost: p.boost,
      });
    } else if (star === decl.source || star === destStar) {
      contributions.push({ ...contribution(state, p.card, 'direct', star, { moving }), boost: p.boost });
    } else {
      if (!p.use) throw new RuleError('a remote supporter needs the ability it gives');
      contributions.push({ ...contribution(state, p.card, 'support', star, { use: p.use, moving }), boost: p.boost });
    }
  }

  const power = zero();
  const techs = new Map<string, Klass[]>();
  for (const c of contributions) {
    power[c.klass] += c.power;
    for (const [k, n] of Object.entries(c.otherPower)) power[k as Klass] += n;
    for (const t of c.techs) techs.set(t, [...(techs.get(t) ?? []), c.klass]);
  }

  // the Action's one Class, then each boost by what its card gives, see [[Boost]] 2
  const settler = decl.create?.settler ? contributions.find((c) => c.card === decl.create!.settler)?.klass : undefined;
  const klass = actionClass(state, player, decl, { starter: contributions[0].klass, settler, techs, power: { ...power } });
  // `+1Power` adds to the Action's Class whatever it is, see [[GalaxyDeck]] Worlds 3
  if (klass) for (const c of contributions) power[klass] += plusOf(c.abilities, 'anypower');
  // the player picks the revealed Spaces beside the Source whose Plus of the Action's Power it takes, a Pulsar +1
  // Science, see [[Sector]] 8 and [[Pulsar]] 3
  const bonus = spaceBonuses(state, decl, klass);
  for (const b of bonus) power[klass!] += b.n;
  const spend = noSpend();
  for (const c of contributions) {
    if (!c.boost) continue;
    const n = checkBoost(state, decl, klass, givesOf(state, decl, c), c.boost);
    addTokens(spend, c.boost.tokens);
    if (c.boost.to === 'power') power[klass!] += n;
  }
  const boosted = (c: Contribution, to: Boost['to']) => (c.boost?.to === to ? tokensOf(c.boost.tokens) : 0);

  // groups: participants from one IPS other than the destination
  const groups = new Map<string, Group>();
  for (const c of contributions) {
    const star = groupOf(c);
    if (!star || star === destStar) continue;
    if (!groups.has(star)) groups.set(star, { star, range: 0, cards: [] });
    const g = groups.get(star)!;
    if (c.from !== 'hand') g.cards.push(c.card);
    g.range += c.from === 'hand' ? c.range : rangeOf(c.hidden && moving ? card(state, c.card) : { ...card(state, c.card), face: 'front' }, c.end) + plusOf(c.abilities, 'range') + boosted(c, 'range');
  }

  return {
    contributions,
    power,
    techs,
    groups: [...groups.values()],
    capacity: contributions.reduce((n, c) => n + c.capacity + boosted(c, 'capacity'), 0),
    klass,
    spend,
    ...(bonus.length ? { bonus } : {}),
  };
}

/** The Spaces the player picked to give the Action Power of its Class, each once, beside the Source, see [[Sector]] 8 */
function spaceBonuses(state: State, decl: ActionDecl, klass: Klass | null): { space: string; n: number }[] {
  const picked = decl.spaces ?? [];
  if (new Set(picked).size !== picked.length) throw new RuleError('a Sector gives its Power once');
  const offers = spaceOffers(state, decl.source, klass);
  return picked.map((space) => {
    const o = offers.find((x) => x.space === space);
    if (!o) throw new RuleError(`Sector ${space} gives no Power to this Action: a revealed Sector beside the Source with a Plus of its Class gives it`);
    return o;
  });
}

/** The Spaces beside the Source that can give the Action Power of its Class, the player's to pick, see [[Sector]] 8 */
export function spaceOffers(state: State, source: string, klass: Klass | null): { space: string; n: number }[] {
  if (!klass || !state.stars[source]) return [];
  return neighbours(state, source)
    .map((space) => ({ space, n: spaceBonus(state.spaces[space], klass) }))
    .filter((b) => b.n > 0);
}

/** The Star of a participant's Group: a Hand supporter's group, a Field card's Star */
const groupOf = (c: Contribution) => (c.from === 'hand' ? c.group : c.from);

/** What a participant gives that a boost can add to, see [[Boost]] 2 */
function givesOf(state: State, decl: ActionDecl, c: Contribution): Gives {
  const star = groupOf(c);
  const destStar = state.stars[decl.destination] ? decl.destination : null;
  const power: Partial<Record<Klass, number>> = { ...c.otherPower };
  if (c.power) power[c.klass] = (power[c.klass] ?? 0) + c.power;
  return { card: c.card, klass: c.klass, power, anypower: plusOf(c.abilities, 'anypower'), range: c.range, capacity: c.capacity, hidden: c.hidden, grouped: !!star && star !== destStar };
}

/**
 * How much more the card boosts each Ability in the drafted Action, for the action panel: the
 * amount it gives less its boost there, or why it can't; a RuleError when the draft has no such participant yet
 */
export function boostRoom(state: State, player: PlayerId, decl: ActionDecl, uid: string): Record<BoostTo, number | string> {
  const pool = buildPool(state, player, decl);
  const c = pool.contributions.find((x) => x.card === uid);
  if (!c) throw new RuleError(`${uid} doesn't take part in the Action`);
  const g = givesOf(state, decl, c);
  const room = (to: BoostTo) => {
    const limit = boostLimit(state, decl, pool.klass, g, to);
    return typeof limit === 'number' ? limit - (c.boost?.to === to ? tokensOf(c.boost.tokens) : 0) : limit;
  };
  return { power: room('power'), range: room('range'), capacity: room('capacity') };
}

export const hasTech = (pool: Pool, tech: string) => pool.techs.has(tech);
