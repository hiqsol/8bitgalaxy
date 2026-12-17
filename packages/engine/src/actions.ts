// [[PerformAction]]: declare, validate, resolve, [[Deplete]], see RulesReview P34.
import {
  card,
  cardController,
  controller,
  freeSlot,
  fieldCardsIn,
  freeSlots,
  isActiveFor,
  isStarActiveFor,
  wouldTake,
  isWild,
  jammedFor,
  locate,
  moveCard,
  onField,
  pinsFor,
  place,
  publicName,
  remove,
  rowFor,
  starOf,
  starTechs,
} from './board';
import { boostLetter, boostNote, builds, checkTokens, goodsAt, spendTokens, starCapacity, tokensOf } from './boost';
import { actsAsActor, capacityOf, cardDef, carries, costOf, createHubTech, defOf, endOf, printedOf, HANDLES, hubTech, isActor, isHero, isPlayable, isSocialType, isStructure, isTool, isUnit, sizeOf, techsOf, typeOf } from './cards';
import { damage, destroy, startCombat } from './combat';
import { discardWorld, drawWorld, placeWorld, toDiscard } from './conquest';
import { drawWorld as galaxyDrawWorld, hasGalaxy, layWorld, wake } from './galaxy';

/** Where a World that goes away goes: the Galaxy Discard, a game without the Galaxy the World discard, see [[EngineGaps]] 10 */
const discardPile = (state: State) => (hasGalaxy(state) ? 'GalaxyDiscard' : 'WorldDiscard');
import { before, offerIntercept } from './intercept';
import { check, PowerError } from './errors';
import { canWeaken, restoreFace, setFace, strongTile, weaken } from './face';
import { distance, distances, isRevealed, neighbours, routeError, routeLength, type RouteRules, routeVia } from './field';
import { amounts, bareNote, cardName, cardNote, groupNote, noteAt, placeNote, slotNote, spaceSpec, tileFrom, tileSpec } from './notation';
import { randomInt, shuffle } from './rng';
import { buildPool, type Contribution, contribution, hasTech, plusOf, type Pool } from './pool';
import { cat, joinTwo, lit, playLines, record, two, type Two } from './record';
import { GALAXY, PLUS_PILE_COST, START } from './scenario';
import { show, showFor, type Shown } from './tech';
import type { ActionDecl, ActionKind, CardType, EndName, ExploreTarget, Klass, ManageOp, PlayerId, Resource, Space, State, SupportUse, Tile } from './types';

export const ACTIONS = {
  move: 'Move',
  attack: 'Attack',
  explore: 'Explore',
  research: 'Research',
  manage: 'Manage',
  create: 'Create',
  upgrade: 'Upgrade',
  recover: 'Recover',
  extract: 'Extract',
  recycle: 'Recycle',
  landing: 'Landing',
  barrier: 'Barrier',
  defection: 'Defection',
  contact: 'Contact',
  plusPile: 'PlusPile',
} as const;

export { HANDLES };

/**
 * Actions the picked cards could take part in together, for a menu: what they
 * provide with all their abilities against what each action needs at least.
 * Field Tools alone are offered only a Move, as its Cargo, and a Landing; a Landing needs an own Field Unit picked.
 * Targets, Range, costs and the starter are checked when the action is declared.
 */
export function offeredActions(state: State, player: PlayerId, picks: { card: string; end?: EndName }[]): ActionKind[] {
  const power: Record<Klass, number> = { M: 0, C: 0, P: 0, S: 0 };
  const techs = new Set<string>();
  let actor = false;
  let military = false;
  let settle = false;
  let landable = false;
  let tools = 0;
  let others = 0;
  for (const p of picks) {
    if (!state.cards[p.card] || !isActiveFor(state, p.card, player)) continue;
    const c = card(state, p.card);
    if (c.face === 'damaged') continue;
    const star = starOf(state, p.card);
    if (star && !landingRefusal(state, player, p.card)) landable = true;
    if (isTool(c) && c.face !== 'hidden') {
      // a Tool takes part, it starts nothing and doesn't move on its own: alone it is only Cargo, see [[Tool]]
      if (star) tools++;
    } else others++;
    const con = contribution(state, p.card, 'direct', star ?? 'hand', { end: p.end });
    power[con.klass] += con.power;
    for (const [k, n] of Object.entries(con.otherPower)) power[k as Klass] += n;
    for (const t of con.techs) techs.add(t);
    if (actsAsActor(c)) {
      actor = true;
      if (con.klass === 'M') military = true;
    }
    // no Settle is offered in a Wild Star, see [[Wild]] 4
    if (canSettle(state, player, p.card) && !isWild(state, star!)) settle = true;
  }
  const hub = techs.has('Shipyard') || techs.has('Academy');
  const needs: Record<ActionKind, boolean> = {
    move: actor,
    attack: military,
    explore: techs.has('Explore'),
    research: power.S > 0,
    // a Hero only at a PlusHero, see [[PlusHero]] 2
    create: hub || settle || techs.has('PlusHero'),
    upgrade: hub && techs.has('Upgrade'),
    recover: hub && techs.has('Recover'),
    extract: techs.has('Extract'),
    recycle: techs.has('Recycle'),
    manage: Object.values(power).some((n) => n > 0),
    // Range only: any starter lands the own Units picked, see [[Landing]] 4
    landing: landable,
    barrier: techs.has('Barrier'),
    defection: techs.has('Defection'),
    contact: techs.has('Contact'),
    plusPile: techs.has('PlusPile'),
  };
  if (!others) return tools ? ['move', 'landing'] : [];
  return (Object.keys(ACTIONS) as ActionKind[]).filter((k) => needs[k]);
}

/** Common checks and the pool, without resolving: for validation and previews */
export function prepareAction(state: State, player: PlayerId, decl: ActionDecl): Pool {
  check(!state.winner, 'the game is over');
  check(!state.combat, 'finish the Combat first');
  check(state.turn.player === player, 'not your Turn');
  check(ACTIONS[decl.kind], `unknown action ${decl.kind}`);
  const source = state.stars[decl.source];
  check(source, 'the source must be a Star');
  check(controller(state, decl.source) === player, 'the source must be a Star you control');
  check(state.stars[decl.destination] || state.spaces[decl.destination], 'unknown destination');
  const pool = buildPool(state, player, decl);
  checkTokens(state, player, pool.spend, payingStars(decl));
  return pool;
}

/** Goods pay at the Source or the Destination, the Attacker's at its Source, see [[Goods]] 5 */
export const payingStars = (decl: ActionDecl): string[] => (decl.kind === 'attack' ? [decl.source] : [...new Set([decl.source, decl.destination, ...(decl.to ? [decl.to] : [])])]);

/**
 * The Power the drafted Action costs, for the action panel: its resolver runs on a copy with no
 * Power and unlimited Range, the first Power it asks for; null before the draft tells the cost
 */
export function actionNeed(state: State, player: PlayerId, decl: ActionDecl): { klass: Klass; cost: number } | null {
  // the Cost of an Explore of a Hidden Space comes with the Tile picked, see [[Explore]] 7
  if (decl.kind === 'attack' || (decl.target?.kind === 'tile' && !decl.target.lay)) return null;
  const copy = structuredClone(state);
  try {
    const pool = prepareAction(copy, player, decl);
    const probe: Pool = { ...pool, power: { M: 0, C: 0, P: 0, S: 0 }, groups: pool.groups.map((g) => ({ ...g, range: Infinity })) };
    RESOLVERS[decl.kind](copy, player, decl, probe);
  } catch (e) {
    if (e instanceof PowerError) return { klass: e.klass, cost: e.cost };
  }
  return null;
}

/** What a resolver did: the cards that don't Deplete, the outcome and the requirements of the first line */
export interface Resolved {
  keep: Set<string>;
  outcome: Two;
  req?: string;
  /** `with Settle`, `at Shipyard` */
  label?: string;
  /** the cards shown for the [[Prerequisites]]: `C2s@S21s1:*2s` */
  shown?: string;
  /** [[Energy]] taken from a [[Deposit]]: it comes after the Action, see [[Energy]] 3 */
  energy?: number;
  /** the Worlds a [[Contact]] drew: `World: W2m->WorldDiscard, W4c` */
  worldLine?: string;
  /** the Galaxy woke and the rival played: `Galaxy: A2m -> S12u1`, see [[Galaxy]] 5 */
  galaxyLine?: string;
  /** the Spaces whose Strong face the Action used: they flip to the Weak one, see [[Sector]] */
  used?: string[];
}

export function performAction(state: State, player: PlayerId, decl: ActionDecl): void {
  const pool = prepareAction(state, player, decl);
  // the Participants as they are before the play changes them
  const parts = participantsNote(state, player, decl, pool);
  if (decl.kind === 'attack') {
    // a conquest with no World met starts no Combat: the Attack fails, its participants Deplete
    const none = startCombat(state, player, decl, pool, parts);
    if (none) record(state, player, none.first, playLines(parts, finishAction(state, player, decl, pool, new Set()), none.world), { klass: pool.klass });
    return;
  }
  // a Contact draws the World, its Cost comes with it, the game waits for the player, see [[Contact]] 5
  if (decl.kind === 'contact' && !decl.contact) return declareContact(state, player, decl, pool, parts);
  // an Explore of a Hidden Space draws 2 Tiles, the game waits for the pick, see [[SpaceBag]] 3
  if (decl.target?.kind === 'tile' && decl.kind === 'explore' && !decl.target.lay) {
    exploreRange(state, player, decl, pool);
    state.pending = { kind: 'tile', player, decl, offer: drawTiles(state, decl.target.id) };
    return;
  }
  state.turn.played++;
  const was = before(state, player);
  const res = RESOLVERS[decl.kind](state, player, decl, pool);
  const deplete = finishAction(state, player, decl, pool, res.keep);
  const lost = gainEnergy(state, player, res.energy ?? 0);
  const flipped = weakenUsed(state, decl.source, [...(res.used ?? []), ...(pool.bonus ?? []).map((b) => b.space)]);
  const outcome = cat(res.outcome, lost ? `, ${lost}e lost` : '', flipped);
  const first = cat(`${ACTIONS[decl.kind]}${navigation(state, decl, pool)}${res.label ?? ''}: `, outcome, res.req ? ` << ${res.req}` : '');
  const world = [...(res.worldLine ? [lit(`World: ${res.worldLine}`)] : []), ...(res.galaxyLine ? [lit(res.galaxyLine)] : [])];
  record(state, player, first, playLines(parts, deplete, ...world, ...(res.shown ? [lit(`Shown: ${res.shown}`)] : [])), { klass: pool.klass });
  // the rival that controlled a Star the cards came into may intercept them, see [[Intercept]]
  offerIntercept(state, player, was, hasTech(pool, 'Envoy'));
}

/**
 * The Spaces an Action used flip to their Weak face as its Participants Deplete, once each, a Weak face stays:
 * `, S21o1 Belt2r+2g => Space1r(+2g)`, named from the Source, see [[Sector]]
 */
function weakenUsed(state: State, source: string, ids: string[]): string {
  let out = '';
  for (const id of new Set(ids)) {
    const sp = state.spaces[id];
    if (!sp || !canWeaken(sp)) continue;
    const was = spaceSpec(sp);
    weaken(sp);
    out += `, ${tileFrom(state, id, source)} ${was} => ${spaceSpec(sp)}`;
  }
  return out;
}

/** The Energy an Action brings comes to Hand when it ends, Tokens over the Hand size are lost: how many, see [[Energy]] 7 */
export function gainEnergy(state: State, player: PlayerId, n: number): number {
  const home = state.homes[player];
  home.energy += n;
  const lost = Math.max(0, home.energy - START.handSize);
  home.energy -= lost;
  return lost;
}

const navigation = (state: State, decl: ActionDecl, pool: Pool) =>
  hasTech(pool, 'Navigation') && decl.source !== decl.destination && state.stars[decl.destination] ? ' with Navigation' : '';

type Resolver = (state: State, player: PlayerId, decl: ActionDecl, pool: Pool) => Resolved;

const RESOLVERS: Record<Exclude<ActionDecl['kind'], 'attack'>, Resolver> = {
  move: resolveMove,
  explore: resolveExplore,
  research: resolveResearch,
  create: resolveCreate,
  upgrade: resolveUpgrade,
  recover: resolveRecover,
  extract: resolveExtract,
  recycle: resolveRecycle,
  manage: resolveManage,
  landing: resolveLanding,
  barrier: resolveBarrier,
  defection: resolveDefection,
  contact: resolveContact,
  plusPile: resolvePlusPile,
};

/** Spend the boosts, reveal Hidden participants, deplete all but `keep`: the Deplete line */
function finishAction(state: State, player: PlayerId, decl: ActionDecl, pool: Pool, keep: Set<string>): Two | null {
  spendTokens(state, player, pool.spend);
  const gone: Gone[] = [];
  const turned: Two[] = [];
  for (const c of [...placesOf(decl, pool).values()].flat()) {
    // an overloaded Supporter: Destroyed from Hand, Damaged in a Star, see [[Exhaust]] 3
    if (c.exhausted && state.cards[c.card]) {
      const loc = locate(state, c.card);
      const before = two(player, (sees) => bareNote(state, c.card, player, sees, { end: loc.zone === 'hand' ? c.end : undefined }));
      if (loc.zone === 'hand') turned.push(cat(before, ` -> ${destroy(state, c.card, player)}`));
      else if (onField(loc)) {
        const to = damage(state, c.card);
        turned.push(cat(before, to ? ` -> ${to}` : ' Damaged'));
      }
      continue;
    }
    // a Field starter depletes even when it moved, see [[Starter]]
    if (keep.has(c.card) && !c.starter) continue;
    if (decl.kind !== 'move') revealOnField(state, c.card);
    const loc = locate(state, c.card);
    if (loc.zone !== 'hand' && !onField(loc)) continue;
    const structure = isStructure(card(state, c.card));
    if (!structure && card(state, c.card).face === 'damaged') continue;
    const before = two(player, (sees) => bareNote(state, c.card, player, sees, { end: loc.zone === 'hand' ? c.end : undefined, mark: structure }));
    deplete(state, c.card);
    if (structure) turned.push(cat(before, '=>', two(player, (sees) => bareNote(state, c.card, player, sees))));
    else gone.push({ owner: card(state, c.card).owner, note: before });
  }
  return depleteNote(state, player, gone, turned);
}

/** A Unit that went to its owner's Discard, as it was before */
export interface Gone {
  owner: PlayerId;
  note: Two;
}

/** `S2s,S3m->Discard, C2s=>C1s`: Units to their owners' Discard, Structures turned */
export function depleteNote(state: State, player: PlayerId, units: Gone[], turned: Two[]): Two | null {
  const parts: Two[] = [];
  for (const owner of [...new Set(units.map((u) => u.owner))]) {
    const to = placeNote(state, { zone: 'discard', player: owner }, player);
    parts.push(cat(joinTwo(units.filter((u) => u.owner === owner).map((u) => u.note), ','), `->${to}`));
  }
  parts.push(...turned);
  return parts.length ? joinTwo(parts, ', ') : null;
}

/** The use of a supporter; a direct participant gives all, its use is not read */
const useOf = (decl: ActionDecl, c: Contribution): SupportUse | undefined =>
  c.mode !== 'support' ? undefined : c.starter ? decl.starterUse : decl.participants.find((p) => p.card === c.card)?.use;

/** What a participant gives: its technologies, its amounts, then its [[Boost]]: `Academy`, `1r1m`, `2s+e2s` */
function givesOf(decl: ActionDecl, c: Contribution, klass: Klass | null): { text?: string; n: Record<string, number> } {
  const use = useOf(decl, c);
  const n: Record<string, number> = {};
  if (c.power) n[c.klass.toLowerCase()] = c.power;
  for (const [k, p] of Object.entries(c.otherPower)) n[k.toLowerCase()] = p;
  const far = decl.source !== decl.destination;
  if (c.range && (use === 'range' || (c.mode === 'direct' && far && c.from === decl.source))) n.r = c.range;
  if (c.capacity && (use === 'capacity' || (c.mode === 'direct' && decl.kind === 'move' && decl.cargo?.length))) n.l = c.capacity;
  const d = plusOf(c.abilities, 'defense');
  if (d) n.d = d;
  const techs = c.abilities.filter((a) => a.kind === 'tech' && isPlayable(a)).map((a) => (a as { tech: string }).tech);
  // `+1Power` gives to the Action's Class: `1Power`, it counts in the total of that Class
  const any = plusOf(c.abilities, 'anypower');
  const text = [...techs, amounts(n), any ? `${any}Power` : ''].filter(Boolean).join('+') + (c.boost ? boostNote(c.boost.tokens, boostLetter(c.boost.to, klass ?? c.klass)) : '');
  if (any && klass) n[klass.toLowerCase()] = (n[klass.toLowerCase()] ?? 0) + any;
  if (c.boost) {
    const k = boostLetter(c.boost.to, klass ?? c.klass);
    n[k] = (n[k] ?? 0) + tokensOf(c.boost.tokens);
  }
  return { text: text || undefined, n };
}

/**
 * The [[Participants]] line: the starter's place first, a place in brackets when it has
 * several cards, a Hand card that gives Range to a Group in that Group, the total
 */
export function participantsNote(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): Two {
  const byKey = placesOf(decl, pool);
  const keys = [...byKey.keys()];
  return two(player, (sees) => {
    const total: Record<string, number> = {};
    const give = (c: Contribution) => {
      const g = givesOf(decl, c, pool.klass);
      for (const [k, n] of Object.entries(g.n)) total[k] = (total[k] ?? 0) + n;
      return g.text;
    };
    const note = (c: Contribution, place: string | undefined) => cardNote(state, card(state, c.card), player, sees, { place, gives: give(c), end: c.end });
    const addends = keys.map((key) => {
      const cs = byKey.get(key)!;
      if (key === 'hand') return cs.length === 1 ? note(cs[0], 'Hand') : `Hand[${cs.map((c) => note(c, undefined)).join(' + ')}]`;
      if (cs.length === 1 && cs[0].from !== 'hand') return note(cs[0], placeNote(state, locate(state, cs[0].card), player));
      return `S${key}[${cs.map((c) => note(c, c.from === 'hand' ? 'Hand' : slotNote(locate(state, c.card)))).join(' + ')}]`;
    });
    // the Spaces beside the Source give the Action Power of its Class, see [[Sector]] 8: `1s@S21o3`
    for (const { space, n } of pool.bonus ?? []) {
      const k = pool.klass!.toLowerCase();
      addends.push(`${n}${k}@${tileFrom(state, space, decl.source)}`);
      total[k] = (total[k] ?? 0) + n;
    }
    return `${addends.join(' + ')} = ${amounts(total) || '0'}`;
  });
}

/** The participants by place in the order they are written: `hand`, a Star; a Hand card giving Range to a Group with it */
function placesOf(decl: ActionDecl, pool: Pool): Map<string, Contribution[]> {
  const byKey = new Map<string, Contribution[]>();
  for (const c of pool.contributions) {
    const key = c.from === 'hand' ? (c.group && c.group !== decl.source ? c.group : 'hand') : c.from;
    byKey.set(key, [...(byKey.get(key) ?? []), c]);
  }
  return byKey;
}

function revealOnField(state: State, uid: string): void {
  const c = card(state, uid);
  if (c.face === 'hidden' && locate(state, uid).zone === 'slot') c.face = 'front';
}

/** [[Deplete]]: a Unit goes to Discard, a Structure turns to its weak End, a World too, see [[World]] 6 */
export function deplete(state: State, uid: string): void {
  const c = card(state, uid);
  const loc = locate(state, uid);
  if (loc.zone !== 'hand' && !onField(loc)) return;
  if (isStructure(c)) {
    c.end = 'weak';
    return;
  }
  if (c.face === 'damaged') return;
  moveCard(state, uid, { zone: 'discard', player: c.owner });
  c.face = 'front';
  c.end = 'strong';
  delete c.known;
}

/** The rules of the Action's routes: Navigation, Pinning; a route of moving Cards can't pass a [[Black hole]] */
export function routeRules(state: State, player: PlayerId, pool: Pool, pinning: boolean, moving = pinning): RouteRules {
  const rules: RouteRules = { navigation: hasTech(pool, 'Navigation'), moving };
  // every Range check obeys a rival's Jamming, see [[Jamming]] 3
  const jammed = jammedFor(state, player);
  if (jammed.size) rules.jammed = jammed;
  // Hidden cards neither pin nor get pinned, see [[Pinning]] 3
  const movers = pool.contributions.filter((c) => c.from !== 'hand' && c.mode === 'direct');
  if (pinning && movers.some((c) => !c.hidden)) rules.pins = pinsFor(state, player);
  return rules;
}

/** Every group must reach the destination, see [[PerformAction]] 4 */
export function checkGroups(state: State, pool: Pool, destination: string, rules: RouteRules): void {
  for (const g of pool.groups) {
    const d = distance(state, g.star, destination, rules);
    check(d <= g.range, `the group at ${g.star} can't reach ${destination}: distance ${fmt(d)}, Range ${g.range}`);
  }
}

/** The Range a play needs: the farthest of its Groups */
export function rangeNeeded(state: State, pool: Pool, destination: string, rules: RouteRules): number {
  return Math.max(0, ...pool.groups.map((g) => distance(state, g.star, destination, rules)).filter((d) => d < Infinity));
}

const fmt = (d: number) => (d === Infinity ? 'no route' : String(d));

/** The route of an Action's moving Group: its tiles, both ends in, its [[Distance]], the Range of the Group, what is wrong with it */
export interface Route {
  tiles: string[];
  length: number;
  range: number;
  error?: string;
}

/**
 * The route through the tiles picked: the first that is in Range of the rules tried in turn, else the shortest
 * of them. The harmless tries first: off the [[Pulsar]]s, then off the wormhole of the [[HyperPass|Hyper passes]];
 * with [[Jump]] the ones passing a [[Hidden]] Space last
 */
function pickRoute(state: State, from: string, via: string[], to: string, rules: RouteRules, range: number, opts: { harmless: boolean; jump: boolean }): string[] | null {
  const plain: RouteRules[] = opts.harmless ? [{ ...rules, pulsar: true, noLinks: true }, { ...rules, pulsar: true }, { ...rules, noLinks: true }, rules] : [rules];
  const tries = opts.jump ? [...plain, ...plain.map((r) => ({ ...r, jump: true }))] : plain;
  let best: string[] | null = null;
  for (const r of tries) {
    const tiles = routeVia(state, from, via, to, r);
    if (!tiles || routeError(state, tiles, { ...rules, jump: opts.jump })) continue;
    const length = routeLength(state, tiles);
    if (length <= range) return tiles;
    if (!best || length < routeLength(state, best)) best = tiles;
  }
  return best;
}

/**
 * The route of the moving Group of a [[Move]] or of an [[Extract]] from a [[Sector]], from the Source: through the
 * tiles the player picked, the harmless route in Range by default, see [[Distance]]; a Move to a Quasar to sell
 * at goes by it, an Extract goes by its Space on to the Star it ends at. None for other Actions, nor in one Star
 */
export function actionRoute(state: State, player: PlayerId, decl: ActionDecl, pool: Pool | null): Route | null {
  const space = decl.kind === 'extract' && state.spaces[decl.destination] ? decl.destination : null;
  if (decl.kind !== 'move' && !space) return null;
  const to = space ? routeEnd(decl) : decl.destination;
  if (!space && decl.source === to) return null;
  // no participants yet, a preview: the route of no Technology, no Range to keep within
  const range = pool ? (pool.groups.find((g) => g.star === decl.source)?.range ?? 0) : Infinity;
  // a Move's route moves the Cards and is pinned, an Extract's moves them past no Black hole
  const rules = !pool ? { moving: true } : space ? routeRules(state, player, pool, false, true) : routeRules(state, player, pool, true);
  const jump = !!pool && !space && hasTech(pool, 'Jump');
  const via = decl.via ?? (space ? [space] : decl.quasar ? [decl.quasar] : []);
  const tiles = pickRoute(state, decl.source, via, to, rules, range, { harmless: !space, jump });
  // out of Range: by the tiles picked, else as any Group that can't reach
  const far = (d: number, by: string[]) =>
    `the group at ${decl.source} ${decl.via ? `can't go by ${by.map((id) => tileFrom(state, id, decl.source)).join(' -> ')}` : space ? `can't go to ${tileFrom(state, space, decl.source)} and on to ${to}` : `can't reach ${to}`}: distance ${fmt(d)}, Range ${range}`;
  if (!tiles) {
    // the tiles picked break a rule: why, else there is no route at all
    const raw = decl.via ? routeVia(state, decl.source, via, to, { ...rules, jump }) : null;
    const why = raw ? routeError(state, raw, { ...rules, jump }) : undefined;
    return { tiles: raw ?? [], length: raw ? routeLength(state, raw) : Infinity, range, error: why ?? far(Infinity, [decl.source, ...via, to]) };
  }
  const length = routeLength(state, tiles);
  const error = space && !tiles.slice(1, -1).includes(space) ? `the route of an Extract passes ${tileFrom(state, space, decl.source)}` : length > range ? far(length, tiles) : undefined;
  return { tiles, length, range, ...(error ? { error } : {}) };
}

/** The tiles a route passes, in [[Notation]], named from its start: ` via S21o3,S12o9` */
const viaNote = (state: State, route: Route | null) =>
  route && route.tiles.length > 2 ? lit(` via ${route.tiles.slice(1, -1).map((id) => tileFrom(state, id, route.tiles[0])).join(',')}`) : '';

function requireHub(state: State, star: string, player: PlayerId, tech: string): void {
  check(state.stars[star] && starTechs(state, star, player).includes(tech), `${star} has no ${tech} of yours`);
}

function requirePower(pool: Pool, klass: Klass, cost: number, what: string): void {
  if (pool.power[klass] < cost) throw new PowerError(`${what} costs ${cost} ${klass} power, the participants give ${pool.power[klass]}`, klass, cost);
}

/** A build pays in the Action's Class, one that handles the card, never Military, see [[Class]] 6 */
function requireBuildPower(pool: Pool, type: CardType, cost: number, what: string): void {
  const k = pool.klass;
  check(k && builds(k, type), `${what} of a ${type} needs a Hub or a Technology of a Class that handles it, not Military`);
  requirePower(pool, k, cost, what);
}

/** A cost in the Action's Class: `5p` */
const buildReq = (pool: Pool, cost: number) => `${cost}${pool.klass!.toLowerCase()}`;

const withRange = (state: State, pool: Pool, decl: ActionDecl, rules: RouteRules, rest = '') => {
  const r = decl.source === decl.destination ? 0 : rangeNeeded(state, pool, decl.destination, rules);
  return `${r ? `${r}r` : ''}${rest}` || undefined;
};

// --- Move

function resolveMove(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): Resolved {
  const dest = state.stars[decl.destination];
  check(dest, "a Move can't finish in a Sector");
  // a Hidden Tool moves as any Hidden Unit, with Range 1, see [[Hidden]] 3.2
  const moving = pool.contributions.filter((c) => c.mode === 'direct' && c.from === decl.source && actsAsActor(card(state, c.card)));
  const cargo = decl.cargo ?? [];
  check(moving.length > 0, cargo.length ? 'select a Ship in the source to carry the Cargo' : 'select the cards that move: Actors in the source');
  // the moving Group goes by its route, see [[Distance]]
  const route = actionRoute(state, player, decl, pool);
  // a Pulsar the route passes Depletes one moving card: it stays behind, see [[Pulsar]] 2
  const beam = pulsarBeam(state, decl, route, moving);
  const beamed = beam?.card;
  const movers = moving.filter((m) => m.card !== beamed);
  check(movers.length > 0, `a Pulsar on the route Depletes ${beamed && publicName(state, beamed)}: no card left to move`);
  // a Hidden card carries as a Hero: only a face-up Ship carries, see [[Hidden]] 3.2
  const ships = movers.filter((m) => typeOf(card(state, m.card)) === 'Ship' && !m.hidden);
  let size = 0;
  for (const uid of cargo) {
    const c = card(state, uid);
    check(starOf(state, uid) === decl.source, 'cargo is taken from the source');
    // anybody's wreck is cargo, see [[Damaged]] 8: the movers make the source active for the player
    check(c.face === 'damaged' || isActiveFor(state, uid, player), `cargo ${publicName(state, uid)} is not active for you`);
    // a Hidden Unit is cargo of any Ship with Size 9, a Hidden Structure doesn't move, see [[Hidden]] 3.3, 3.4
    check(c.face !== 'hidden' || !isStructure(c), `a Hidden Structure doesn't move: reveal ${publicName(state, uid)} first`);
    check(!pool.contributions.some((p) => p.card === uid), 'cargo is a target, not a participant');
    size += sizeOf(c);
    check(ships.some((s) => carries(card(state, s.card), s.klass, c)), `no Ship in the group carries ${publicName(state, uid)}`);
  }
  // any Ship carries Goods of an own Star to another, a token weighs 1, see [[Goods]] 3
  const goods = decl.goods ?? 0;
  if (goods) {
    check(Number.isInteger(goods) && goods > 0, 'carry a whole number of Goods');
    check(decl.source !== decl.destination, 'Goods are carried to another Star');
    check(ships.length > 0, 'only a face-up Ship carries Goods: select one in the source');
    check(controller(state, decl.source) === player, `S${decl.source} is not yours: its Goods don't go`);
    const left = goodsAt(state, decl.source) - (pool.spend.goods[decl.source] ?? 0);
    check(goods <= left, `not enough Goods at S${decl.source} to carry: ${goods} of ${left}`);
    size += goods;
  }
  // the movers and the supporters carry, a Capacity boost adds to their own, see [[Boost]] 2.3
  const carriers = [...movers, ...pool.contributions.filter((c) => c.mode === 'support')];
  const loose = pool.contributions.find((c) => c.boost?.to === 'capacity' && !carriers.includes(c));
  check(!loose, `only a moving card or a supporter adds Capacity: ${loose && publicName(state, loose.card)} doesn't`);
  check(cargo.length || goods || !pool.contributions.some((c) => c.boost?.to === 'capacity'), 'a Capacity boost needs Cargo');
  const capacity = carriers.reduce((n, c) => n + c.capacity + (c.boost?.to === 'capacity' ? tokensOf(c.boost.tokens) : 0), 0);
  check(size <= capacity, `cargo Size ${size} is over the group Capacity ${capacity}`);
  // a Colony enters or leaves the World slot as Cargo of a Move with Range 1, in its own Star too, see [[Move]]
  const worldMove = !!decl.world || cargo.some((uid) => locate(state, uid).zone === 'world');
  if (decl.world) {
    check(cargo.includes(decl.world) && typeOf(card(state, decl.world)) === 'Colony', 'only a Colony carried as Cargo goes into the World slot');
    check(dest.world === null || cargo.includes(dest.world), `the World slot at ${dest.id} is taken`);
  }
  const rules = routeRules(state, player, pool, true);
  check(!route?.error, route?.error ?? '');
  // the other Groups reach the Destination without moving, by the shortest route
  if (decl.source !== decl.destination) checkGroups(state, { ...pool, groups: pool.groups.filter((g) => g.star !== decl.source) }, decl.destination, rules);
  else if (worldMove) {
    const range = pool.contributions.filter((c) => (c.from === 'hand' ? c.group : c.from) === decl.source).reduce((n, c) => n + c.range + (c.boost?.to === 'range' ? tokensOf(c.boost.tokens) : 0), 0);
    check(range >= 1, `the World slot is entered or left with Range 1, the movers give ${range}`);
  }
  // [[Jump]]: the route passes one Hidden Space, it gets revealed
  const jumped = route?.tiles.find((id) => state.spaces[id] && !state.spaces[id].revealed) ?? null;
  // the moving Group's route passes a Quasar, the Goods carried turn into Energy there, see [[Quasar]]
  if (decl.quasar) {
    const q = state.spaces[decl.quasar];
    check(q?.revealed && q.type === 'quasar', `${tileFrom(state, decl.quasar, decl.source)} is no revealed Quasar`);
    check(goods > 0, 'a Quasar turns the Goods carried into Energy: carry some');
    check(route?.tiles.includes(q.id), `the route doesn't pass ${tileFrom(state, q.id, decl.source)}: route the Move by it`);
  }
  // the Range the Move needs: its route, the farthest of the other Groups
  const others = pool.groups.filter((g) => g.star !== decl.source).map((g) => distance(state, g.star, decl.destination, rules));
  const need = Math.max(route?.length ?? 0, ...others.filter((d) => d < Infinity));
  // the Spaces the Move used flip to their Weak face: the beam that fired, the wormhole jumped, the Quasar fed
  const used = [...(beam?.pulsar ? [beam.pulsar] : []), ...wormhole(state, route), ...(decl.quasar ? [decl.quasar] : [])];
  const req = worldMove && decl.source === decl.destination ? `1r${size ? `${size}l` : ''}` : `${need ? `${need}r` : ''}${size ? `${size}l` : ''}` || undefined;

  const travellers = [...movers.map((m) => m.card), ...cargo];
  const from = two(player, (sees) => groupNote(state, decl.source, travellers, player, sees));
  // the move works on a copy of the state: a failed check leaves nothing half done
  for (const uid of travellers) remove(state, uid);
  // picked Slots first, then the Cargo, then the movers: a Cargo after a mover would overlap it, see [[Slot]] 5
  const picked = (uid: string) => decl.slots?.[uid] !== undefined;
  const placing = [...travellers.filter(picked), ...cargo.filter((u) => !picked(u)), ...movers.map((m) => m.card).filter((u) => !picked(u))];
  const isMover = (uid: string | null) => uid !== null && movers.some((m) => m.card === uid);
  for (const uid of placing) {
    if (uid === decl.world) {
      place(state, uid, { zone: 'world', star: dest.id });
      continue;
    }
    const row = rowFor(card(state, uid));
    const free = dest[row].findIndex((u, i) => u === null && !isMover(dest[row][i - 1] ?? null));
    const index = picked(uid) ? freeSlot(dest, row, decl.slots![uid]) : cargo.includes(uid) && free >= 0 ? free : freeSlot(dest, row);
    check(index >= 0, `no free ${row === 'units' ? 'Unit' : 'Structure'} Slot at ${dest.id} for ${publicName(state, uid)}`);
    place(state, uid, { zone: 'slot', star: dest.id, row, index });
  }
  const to = two(player, (sees) => groupNote(state, dest.id, travellers, player, sees));
  const jump = jumped ? lit(`, ${tileFrom(state, jumped, decl.source)} => ${revealJumped(state, jumped)}`) : '';
  const by = viaNote(state, route);
  if (decl.quasar) {
    // `, 2g@S21 -> S21o3 => 2e`: the Goods leave the Source and come to Hand as Energy
    state.stars[decl.source].goods = goodsAt(state, decl.source) - goods;
    if (!state.stars[decl.source].goods) delete state.stars[decl.source].goods;
    const sold = lit(`, ${goods}g@S${decl.source} -> ${tileFrom(state, decl.quasar, decl.source)} => ${goods}e`);
    return { keep: new Set(travellers), outcome: cat(from, ' -> ', to, by, jump, sold), req, energy: goods, label: jumped ? ' with Jump' : '', used };
  }
  // the Goods arrive once the Cargo is in, its Structures add to the Star Capacity: `, 2g@S00 -> S01`
  if (goods) {
    const room = starCapacity(state, dest.id) - goodsAt(state, dest.id) + (pool.spend.goods[dest.id] ?? 0);
    check(goods <= room, `S${dest.id} has room for ${Math.max(0, room)} Goods, not ${goods}: its Star Capacity`);
    state.stars[decl.source].goods = goodsAt(state, decl.source) - goods;
    if (!state.stars[decl.source].goods) delete state.stars[decl.source].goods;
    dest.goods = goodsAt(state, dest.id) + goods;
  }
  const carried = goods ? lit(`, ${goods}g@S${decl.source} -> S${dest.id}`) : '';
  return { keep: new Set(travellers), outcome: cat(from, ' -> ', to, by, jump, carried), req, label: jumped ? ' with Jump' : '', used };
}

/** The Hidden Space a [[Jump]] passed is revealed with its own Tile, the bag reshuffled: its spec */
function revealJumped(state: State, id: string): string {
  state.spaces[id].revealed = true;
  backToBag(state, id, []);
  return tileSpec(state, id);
}

/**
 * The moving card a [[Pulsar]] Depletes when the route passes a revealed one: the player's choice, the lowest
 * Level by default. ASSUMPTION: only a Move's moving Group passes, the other Groups reach without moving and
 * Deplete after the Action anyway; a route by several Pulsars Depletes one card, the first Pulsar that can flips
 */
function pulsarBeam(state: State, decl: ActionDecl, route: Route | null, movers: Contribution[]): { card: string; pulsar?: string } | undefined {
  const pulsars = (route?.tiles ?? []).map((id) => state.spaces[id]).filter((sp) => sp?.revealed && sp.type === 'pulsar');
  if (!pulsars.length) {
    check(!decl.beam, 'no Pulsar on the route: nothing Depletes');
    return undefined;
  }
  const pick = decl.beam ?? [...movers].sort((a, b) => a.level - b.level)[0].card;
  check(movers.some((m) => m.card === pick), 'a Pulsar Depletes one of the moving cards');
  // the beam that fired is used: a Strong Pulsar flips quiet, see [[Pulsar]]
  const pulsar = pulsars.find((sp) => canWeaken(sp))?.id;
  return { card: pick, ...(pulsar ? { pulsar } : {}) };
}

/** The Hyper passes a moving Group goes through: all laid ones when its route goes from one to another by the wormhole, see [[HyperPass]] */
function wormhole(state: State, route: Route | null): string[] {
  const tiles = route?.tiles ?? [];
  const pass = (id: string) => state.spaces[id]?.revealed && state.spaces[id].type === 'hyperpass';
  const through = tiles.some((id, i) => i > 0 && pass(id) && pass(tiles[i - 1]) && !neighbours(state, tiles[i - 1], false).includes(id));
  return through ? Object.values(state.spaces).filter((sp) => sp.type === 'hyperpass' && sp.revealed).map((sp) => sp.id) : [];
}

// --- Explore

export function exploreCost(state: State, decl: ActionDecl): number {
  const t = decl.target!;
  if (t.kind === 'card') return costOf(defOf(card(state, t.card)));
  return state.spaces[t.id].cost;
}

function resolveExplore(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): Resolved {
  check(hasTech(pool, 'Explore'), 'Explore needs a participant with Explore');
  const t = decl.target;
  check(t, 'select what to explore');
  const rules = routeRules(state, player, pool, false);
  let range = 0;
  if (t.kind === 'tile') {
    range = exploreRange(state, player, decl, pool);
    check(t.lay, 'pick the Tile to lay');
    // a failed Explore lays none, both Tiles go back, see [[SpaceBag]] 3
    if (t.lay === 'none') {
      backToBag(state, t.id, []);
      return { keep: new Set(), outcome: lit(`${tileFrom(state, t.id, decl.source)} => none`), req: range ? `${range}r` : undefined };
    }
    layTile(state, t.id, t.lay);
  } else {
    const c = card(state, t.card);
    const star = starOf(state, t.card);
    check(star && ((c.face === 'hidden' && c.owner !== player) || reconOf(state, player, pool, t.card)), 'the target must be a rival Hidden card on the Field, or with Recon a rival Academy');
    checkGroups(state, pool, star!, rules);
    range = rangeNeeded(state, pool, star!, rules);
  }
  const cost = exploreCost(state, decl);
  // the Class of the End that gives Explore, see [[PerformAction]] 1.2
  const k = pool.klass!;
  requirePower(pool, k, cost, 'Explore');
  const req = `${range ? `${range}r` : ''}${cost}${k.toLowerCase()}`;

  if (t.kind === 'tile') {
    const space = state.spaces[t.id];
    space.revealed = true;
    backToBag(state, t.id, []);
    // a revealed Sector wakes the Galaxy: one card, near the Sector, see [[Galaxy]] 5.2
    const galaxyLine = wake(state, 1, space.sides.map((sd) => sd.star), player) ?? undefined;
    return { keep: new Set(), outcome: lit(`${tileFrom(state, t.id, decl.source)} => ${tileSpec(state, t.id)}`), req, galaxyLine };
  }
  const c = card(state, t.card);
  if (c.face !== 'hidden') {
    // Recon of a rival Academy looks at that rival's Hand, see [[Explore]] 9
    const rival = cardController(state, t.card)!;
    const hand = state.homes[rival].hand.map((uid) => bareNote(state, uid, player, player)).join(',');
    const academy = noteAt(state, t.card, player);
    return { keep: new Set(), outcome: { own: `${academy} => Hand[${hand}]`, pub: `${academy} => Hand` }, req, label: ' with Recon' };
  }
  const hidden = two(player, (sees) => noteAt(state, t.card, player, sees));
  if (t.reveal) c.face = 'front';
  else c.known = [...new Set([...(c.known ?? []), player])];
  // the explorer learns the card, the others see only that it was explored
  const after = two(player, (sees) => bareNote(state, t.card, player, sees));
  const outcome = t.reveal ? cat(hidden, ' => ', after) : { own: `${hidden.own} => ${after.own}`, pub: hidden.pub };
  return { keep: new Set(), outcome, req };
}

/** Is the target a face-up Academy a rival controls, explored by a Military Explore, a Recon, see [[Explore]] 9 */
function reconOf(state: State, player: PlayerId, pool: Pool, uid: string): boolean {
  const c = card(state, uid);
  const owner = cardController(state, uid);
  if (c.face !== 'front' || !owner || owner === player || pool.klass !== 'M') return false;
  return techsOf(printedOf(endOf(c))).includes('Academy');
}

/** The Range an Explore of a Hidden Space needs: to the revealed Tile it borders, none for itself, see [[Explore]] 5.1 */
function exploreRange(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): number {
  check(hasTech(pool, 'Explore'), 'Explore needs a participant with Explore');
  const t = decl.target as Extract<ExploreTarget, { kind: 'tile' }>;
  check(state.spaces[t.id], 'Explore reveals a Sector: a Star is an open tile');
  check(!isRevealed(state, t.id), 'the tile is revealed already');
  const groups = pool.groups.length ? pool.groups : [{ star: decl.source, range: 0, cards: [] }];
  const rules = routeRules(state, player, pool, false);
  const bordering = neighbours(state, t.id).filter((n) => isRevealed(state, n));
  let range = 0;
  for (const g of groups) {
    const dist = distances(state, g.star, rules);
    const near = Math.min(...bordering.map((n) => dist.get(n) ?? Infinity));
    check(near <= g.range, `the target must border ${g.star} or a revealed tile within Range ${g.range}`);
    range = Math.max(range, near);
  }
  return range;
}

const hiddenSpaces = (state: State, but: string) => Object.values(state.spaces).filter((s) => !s.revealed && s.id !== but);

/** The 2 Tiles drawn for a Hidden Space: its own, then another of the bag, the last one alone, see [[SpaceBag]] 3 */
export function drawTiles(state: State, id: string): Tile[] {
  const rest = hiddenSpaces(state, id);
  const own = strongTile(state.spaces[id]);
  return rest.length ? [own, strongTile(rest[randomInt(state, rest.length)])] : [own];
}

/** Lay the picked Tile of the 2 drawn, by its spec: the other goes back into the bag */
function layTile(state: State, id: string, spec: string): void {
  const offer = state.pending?.kind === 'tile' && state.pending.player ? state.pending.offer : drawTiles(state, id);
  const pick = offer.findIndex((x) => spaceSpec(x) === spec);
  check(pick >= 0, `lay one of the Tiles drawn: ${offer.map(spaceSpec).join(' or ')}`);
  const own = strongTile(state.spaces[id]);
  // the Space takes the picked Tile, its own too: a player's view sees it masked, see view.ts
  setFace(state.spaces[id], offer[pick]);
  if (pick === 0) return;
  // the bag gives the picked Tile up and takes the Space's own back
  const rest = hiddenSpaces(state, id);
  const from = rest.find((s) => spaceSpec(s) === spec && s.cost === offer[pick].cost);
  // a player's view doesn't know the bag: the Tile is laid, the bag stays as it is seen
  if (!from) return;
  setFace(from, own);
}

/** The bag is shuffled after a draw: the Tiles not laid lie on the Hidden Spaces anew, but those kept apart */
export function backToBag(state: State, id: string, apart: string[]): void {
  const spaces = hiddenSpaces(state, id).filter((s) => !apart.includes(s.id));
  if (!state.spaces[id].revealed) spaces.push(state.spaces[id]);
  const tiles = shuffle(state, spaces.map(strongTile));
  spaces.forEach((s, i) => setFace(s, tiles[i]));
}

/**
 * The explorer picks the Tile to lay of the 2 drawn, `none` fails the Explore: the Action goes on, see
 * [[SpaceBag]] 3; knowing the Cost, the explorer commits more cards and boosts first, see [[Explore]] 7
 */
export function pickTile(state: State, player: PlayerId, lay: string, more?: ActionDecl): void {
  const p = state.pending;
  check(p?.kind === 'tile' && p.player === player, 'no Tile to pick');
  if (more) checkCommitted(p.decl, more);
  const decl = { ...(more ?? p.decl), target: { ...(p.decl.target as Extract<ExploreTarget, { kind: 'tile' }>), lay } };
  check(lay === 'none' || p.offer.some((x) => spaceSpec(x) === lay), `lay one of the Tiles drawn: ${p.offer.map(spaceSpec).join(' or ')}, or none`);
  performAction(state, player, decl);
  // a wake of the Galaxy may wait now, see [[Galaxy]] 5.2
  if (state.pending === p) state.pending = null;
}

const boostSize = (b?: { tokens: { n: number }[] }) => (b?.tokens ?? []).reduce((n, t) => n + t.n, 0);

/** Commit goes on, see [[PerformAction]] 5.2: the declared Action, its cards and their Abilities stay, a boost only grows */
function checkCommitted(was: ActionDecl, now: ActionDecl): void {
  const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
  const fixed = ['kind', 'starter', 'starterEnd', 'starterUse', 'source', 'destination'] as const;
  const target = (d: ActionDecl) => (d.target?.kind === 'tile' ? d.target.id : d.target);
  check(fixed.every((k) => same(was[k], now[k])) && same(target(was), target(now)), `the declared ${ACTIONS[was.kind]} stays: commit more cards to it`);
  check(boostSize(now.starterBoost) >= boostSize(was.starterBoost), 'a committed boost stays');
  for (const w of was.participants) {
    const n = now.participants.find((x) => x.card === w.card);
    check(n && same(n.use, w.use) && same(n.end, w.end) && same(n.group, w.group), `a committed card stays as it is: ${w.card}`);
    check(boostSize(n.boost) >= boostSize(w.boost), 'a committed boost stays');
  }
}

// --- Research

function resolveResearch(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): Resolved {
  check(decl.research, 'select a Laboratory pile');
  const { then = [], ...first } = decl.research;
  const home = state.homes[player];
  const hubs = new Set<string>();
  const moved: Two[] = [];
  const shown: Shown[] = [];
  let cost = 0;
  let pre = '';
  let invented = false;
  // each move takes the top card of its pile as the moves before left it, see [[Laboratory]] 3
  for (const r of [first, ...then]) {
    const pile = home.laboratory[r.pile];
    check(pile && pile.cards.length, `Laboratory ${r.pile + 1} is empty`);
    const top = pile.cards[pile.cards.length - 1];
    // [[Invent]] takes any card of any own Laboratory pile, the Cost stays
    const uid = r.card ?? top;
    if (uid !== top) {
      check(pile.cards.includes(uid), `${publicName(state, uid)} is not in Laboratory ${r.pile + 1}`);
      check(hasTech(pool, 'Invent'), 'only the top card of a Laboratory pile is available, any one with Invent');
      invented = true;
    }
    const def = defOf(card(state, uid));
    const hub = hubTech(def.type);
    // the Hub is only the Destination, it needn't take part, see [[Research]] 4
    requireHub(state, decl.destination, player, hub);
    hubs.add(hub);
    const from = lit(noteAt(state, uid, player));
    if (r.toLab !== undefined) {
      check(home.laboratory[r.toLab] && r.toLab !== r.pile, 'select another Laboratory pile');
      // 1 per card, see [[Laboratory]] 4
      cost += 1;
      moveCard(state, uid, { zone: 'laboratory', player, pile: r.toLab });
      moved.push(cat(from, ` -> Lab${r.toLab + 1}`));
      continue;
    }
    // the player shows the Tech level, the Participants give the power only, see [[Research]] 5
    const need = showFor(state, player, def.prerequisites, true);
    check(need, `${def.id} needs ${def.prerequisites.map((p) => `*${p.level}${p.klass.toLowerCase()}`).join(' ')}: a separate card for each to show, on the Field, in Hand, Discard, Reserve or History`);
    for (const s of need) if (!shown.some((x) => x.uid === s.uid && x.need.level === s.need.level && x.need.klass === s.need.klass)) shown.push(s);
    cost += costOf(def);
    pre += def.prerequisites.map((p) => ` *${p.level}${p.klass.toLowerCase()}`).join('');
    // on a Factory pile of the player's choice, see [[Research]] 2.1
    const to = r.toFactory ?? 0;
    check(home.factory[to], 'select a Factory pile');
    moveCard(state, uid, { zone: 'factory', player, pile: to });
    moved.push(cat(from, ` -> Fac${to + 1}`));
  }
  const rules = routeRules(state, player, pool, false);
  checkGroups(state, pool, decl.destination, rules);
  // the Cost is the sum of the moves, see [[Research]] 6
  requirePower(pool, 'S', cost, 'Research');
  const note = shown.length ? show(state, player, shown) : undefined;
  return { keep: new Set(), outcome: joinTwo(moved, ', '), req: withRange(state, pool, decl, rules, `${cost}s${pre}`), label: `${invented ? ' with Invent' : ''} at ${[...hubs].join(', ')}`, shown: note };
}

// --- Create

/** A Structure is created only into a Star that is not Wild, see [[Wild]] 4, [[ActiveFor]] own Faction, see [[Create]] 6.2 */
function requireStructureStar(state: State, player: PlayerId, star: string): void {
  check(state.stars[star], 'a Structure is created in a Star');
  check(!isWild(state, star), `${star} is Wild: conquer it before creating a Structure there`);
  check(isStarActiveFor(state, star, player), `${star} is not active for you: control or dispute it to create a Structure there`);
}

/** Can the card [[Settle]]: an own Ship on the Field with Settle on its End that is up */
export function canSettle(state: State, player: PlayerId, uid: string): boolean {
  const c = state.cards[uid];
  if (!c || c.owner !== player || c.face !== 'front' || typeOf(c) !== 'Ship' || !starOf(state, uid)) return false;
  return contribution(state, uid, 'direct', starOf(state, uid)!).techs.includes('Settle');
}

/** [[Settle]]: the Ship turns into a Colony or a Base its Class handles, paid in its Class, from the Factory in its Star, no Hub, the Ship goes to the Factory */
function resolveSettle(state: State, player: PlayerId, decl: ActionDecl, pool: Pool, settler: string): Resolved {
  check(canSettle(state, player, settler), 'Settle needs your enabled Ship with Settle on the Field');
  check(pool.contributions.some((c) => c.card === settler && c.mode === 'direct'), 'the settling Ship is a direct participant');
  const star = starOf(state, settler)!;
  check(decl.destination === star, "direct Settle to the Ship's Star");
  const piles = decl.create?.piles ?? [];
  check(piles.length === 1, 'Settle creates one Colony or Base');
  const pile = state.homes[player].factory[piles[0]];
  check(pile?.cards.length, 'the Factory pile is empty');
  const colony = card(state, pile.cards[pile.cards.length - 1]);
  const type = typeOf(colony);
  check(type === 'Colony' || type === 'Base', 'Settle creates a Colony or a Base');
  if (type === 'Colony') check(defOf(colony).weak.level === 1, `${colony.def} comes only by Upgrade`);
  requireStructureStar(state, player, star);
  const dest = state.stars[star];
  check(freeSlots(dest, 'structures') > 0, `no free Structure Slot at ${star}`);
  requireBuildPower(pool, type, costOf(defOf(colony)), 'Settle');
  const rules = routeRules(state, player, pool, false);
  checkGroups(state, pool, star, rules);

  const index = freeSlot(dest, 'structures', decl.slots?.[colony.uid]);
  check(index >= 0, `the Slot at ${star} is taken`);
  const from = noteAt(state, colony.uid, player);
  const settlerFrom = noteAt(state, settler, player);
  remove(state, colony.uid);
  colony.face = 'front';
  colony.end = 'strong';
  place(state, colony.uid, { zone: 'slot', star, row: 'structures', index });
  const ship = card(state, settler);
  // on a Factory pile of the player's choice, see [[Settle]] 3
  const to = decl.create?.settlerTo ?? 0;
  moveCard(state, settler, { zone: 'factory', player, pile: to });
  ship.end = 'strong';
  const outcome = lit(`${from} -> ${placeNote(state, locate(state, colony.uid), player)}, ${settlerFrom} -> Fac${to + 1}`);
  return { keep: new Set([settler]), outcome, req: withRange(state, pool, decl, rules, buildReq(pool, costOf(defOf(colony)))), label: ' with Settle' };
}

function resolveCreate(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): Resolved {
  if (decl.create?.settler) return resolveSettle(state, player, decl, pool, decl.create.settler);
  const piles = decl.create?.piles ?? [];
  check(piles.length, 'select Factory piles to create from');
  const factory = state.homes[player].factory.map((p) => [...p.cards]);
  const uids = piles.map((i) => {
    check(factory[i]?.length, 'the Factory pile is empty');
    return factory[i].pop()!;
  });
  const cards = uids.map((uid) => card(state, uid));
  if (cards.some((c) => typeOf(c) === 'Hyperstructure')) {
    check(cards.length === 1, 'a Hyperstructure is created alone, one Create for each half');
    return resolveHyperstructure(state, player, decl, pool, piles[0], cards[0].uid);
  }
  const types = new Set(cards.map(typeOf));
  const hub = createHubTech(typeOf(cards[0]));
  check(cards.every((c) => createHubTech(typeOf(c)) === hub), hub === 'PlusHero' ? 'a Hero is created alone, at a PlusHero, see [[PlusHero]] 2' : 'create cards of one Origin in an action');
  const structures = cards.every(isStructure);
  check(structures || cards.every(isActor), 'create either Actors or Structures in an action');
  check(hasTech(pool, hub), `Create of ${[...types].join(', ')} needs ${hub} as a participant`);
  for (const c of cards) {
    // a Social card is created only when its lower Level is 1, see [[Create]] 4
    check(!isSocialType(typeOf(c)) || defOf(c).weak.level === 1, `${c.def} comes only by Upgrade`);
  }
  // a PlusHero creates one Hero, see [[PlusHero]] 3
  check(cards.filter(isHero).length <= 1, 'a PlusHero creates one Hero');
  const cost = cards.reduce((n, c) => n + costOf(defOf(c)), 0);
  requireBuildPower(pool, typeOf(cards[0]), cost, 'Create');

  if (structures) {
    requireHub(state, decl.source, player, hub);
    requireStructureStar(state, player, decl.destination);
    const dest = state.stars[decl.destination];
    check(freeSlots(dest, 'structures') >= cards.length, `no free Structure Slot at ${dest.id}`);
  } else {
    requireHub(state, decl.destination, player, hub);
  }
  const rules = routeRules(state, player, pool, false);
  checkGroups(state, pool, decl.destination, rules);

  const created: string[] = [];
  for (const [i, c] of cards.entries()) {
    const from = cardNote(state, c, player, player, { place: `Fac${piles[i] + 1}` });
    remove(state, c.uid);
    c.face = 'front';
    c.end = 'strong';
    if (structures) {
      const dest = state.stars[decl.destination];
      const index = freeSlot(dest, 'structures', decl.slots?.[c.uid]);
      check(index >= 0, `the Slot at ${dest.id} is taken`);
      place(state, c.uid, { zone: 'slot', star: dest.id, row: 'structures', index });
    } else {
      place(state, c.uid, { zone: 'discard', player });
    }
    created.push(`${from} -> ${placeNote(state, locate(state, c.uid), player)}`);
  }
  return { keep: new Set(), outcome: lit(created.join(', ')), req: withRange(state, pool, decl, rules, buildReq(pool, cost)), label: ` at ${hub}` };
}

/** The Hub of a Hyperstructure's next Create: the Social half at an Academy, with [[StellarForge]] at a Shipyard too, the Industrial half at a Shipyard */
export function hyperHalf(state: State, uid: string): 'social' | 'industrial' {
  return state.turn.halves?.some((h) => h.card === uid) ? 'industrial' : 'social';
}

/**
 * A [[Hyperstructure]] is built by two Creates in one Star in the same Turn, see [[Hyperstructure]] 4: first the
 * Social one for its Price, at a Social Hub, or with [[StellarForge]] at an Industrial one paid in Production; then
 * the Industrial one for its Weak End's Level + ExtraPrice at an Industrial Hub, it comes into the Star
 */
function resolveHyperstructure(state: State, player: PlayerId, decl: ActionDecl, pool: Pool, pile: number, uid: string): Resolved {
  const c = card(state, uid);
  const def = defOf(c);
  const half = hyperHalf(state, uid);
  const forge = half === 'social' && !hasTech(pool, 'Academy') && (hasTech(pool, 'StellarForge') || hasTechOnField(state, player, 'StellarForge'));
  const hub = half === 'industrial' || forge ? 'Shipyard' : 'Academy';
  check(hasTech(pool, hub), `the ${half === 'social' ? 'Social' : 'Industrial'} Create of a Hyperstructure needs ${hub} as a participant${half === 'social' ? ', or Shipyard with Stellar Forge' : ''}`);
  if (forge) check(pool.klass === 'P', 'Stellar Forge pays the Social half in Production power');
  requireHub(state, decl.source, player, hub);
  requireStructureStar(state, player, decl.destination);
  const dest = state.stars[decl.destination];
  check(freeSlots(dest, 'structures') > 0, `no free Structure Slot at ${dest.id}`);
  const cost = half === 'social' ? costOf(def) : Math.max(1, def.weak.level + def.weak.extraCost);
  requireBuildPower(pool, 'Hyperstructure', cost, 'Create');
  const rules = routeRules(state, player, pool, false);
  checkGroups(state, pool, decl.destination, rules);
  const req = withRange(state, pool, decl, rules, buildReq(pool, cost));
  const from = cardNote(state, c, player, player, { place: `Fac${pile + 1}` });
  const label = ` at ${hub}${forge ? ' with Stellar Forge' : ''}`;
  if (half === 'social') {
    // it stays in the Factory until the Industrial Create in the same Star, this Turn
    state.turn.halves = [...(state.turn.halves ?? []), { card: uid, star: decl.destination }];
    return { keep: new Set(), outcome: lit(`${from} -> S${decl.destination}`), req, label };
  }
  const was = state.turn.halves!.find((h) => h.card === uid)!;
  check(was.star === decl.destination, `the Social half of ${cardName(def.id)} was created for S${was.star}: complete it there`);
  state.turn.halves = state.turn.halves!.filter((h) => h.card !== uid);
  const index = freeSlot(dest, 'structures', decl.slots?.[uid]);
  check(index >= 0, `the Slot at ${dest.id} is taken`);
  remove(state, uid);
  c.face = 'front';
  c.end = 'strong';
  place(state, uid, { zone: 'slot', star: dest.id, row: 'structures', index });
  return { keep: new Set(), outcome: lit(`${from} -> ${placeNote(state, locate(state, uid), player)}`), req, label };
}

/** A technology of a face-up card on the Field active for the player: a possessed Hyperstructure's one */
function hasTechOnField(state: State, player: PlayerId, tech: string): boolean {
  return Object.keys(state.stars).some((star) => starTechs(state, star, player).includes(tech));
}

// --- Upgrade

function resolveUpgrade(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): Resolved {
  const u = decl.upgrade;
  check(u, 'select the card to upgrade');
  check(hasTech(pool, 'Upgrade'), 'Upgrade needs a participant with Upgrade');
  const old = card(state, u.old);
  // a World of the Galaxy serves the controller of its Star, it upgrades it too, see [[World]] 6
  const world = old.owner === GALAXY;
  check(old.owner === player || world, 'upgrade your own card');
  check(typeOf(old) !== 'Hyperstructure', 'a Hyperstructure is never upgraded, see [[Hyperstructure]] 7');
  const pile = state.homes[player].factory[u.pile];
  check(pile?.cards.length, 'the Factory pile is empty');
  const fresh = card(state, pile.cards[pile.cards.length - 1]);
  check(typeOf(fresh) === typeOf(old), 'the new card must be of the same Type');
  const diff = costOf(defOf(fresh)) - costOf(defOf(old));
  check(diff > 0, "the new card's Cost must be greater");
  const hub = hubTech(typeOf(old));
  check(hasTech(pool, hub), `Upgrade of a ${typeOf(old)} needs ${hub} as a participant`);
  // a face up card in a Slot of the Field, from the Hub to its Star, see [[Upgrade]] 3, 4, 5.1
  const oldLoc = locate(state, u.old);
  check(onField(oldLoc), 'Upgrade replaces a card on the Field, see [[Upgrade]] 3');
  check(old.face === 'front', 'a Damaged or Hidden card is not upgraded, see [[Upgrade]] 5.1');
  check(cardController(state, u.old) === player, 'upgrade a card you control, see [[Upgrade]] 5.1');
  check(onField(oldLoc) && decl.destination === oldLoc.star, "direct the Upgrade to the old card's Star");
  requireHub(state, decl.source, player, hub);
  requireBuildPower(pool, typeOf(old), diff, 'Upgrade');
  const rules = routeRules(state, player, pool, false);
  checkGroups(state, pool, decl.destination, rules);
  const oldTo = u.oldTo ?? 0;
  check(world || state.homes[player].factory[oldTo], 'select a Factory pile for the old card');

  const before = noteAt(state, old.uid, player);
  remove(state, fresh.uid);
  if (world) {
    // an upgraded World goes to the Galaxy Scrap by its color, see [[Destroy]] Notes 2; without the Galaxy to the World discard
    const bare = bareNote(state, old.uid, player);
    discardWorld(state, old.uid);
    place(state, fresh.uid, oldLoc);
    fresh.face = 'front';
    fresh.end = 'strong';
    const outcome = lit(`${before} => ${bareNote(state, fresh.uid, player)}, ${bare}->${hasGalaxy(state) ? 'GalaxyScrap' : 'WorldDiscard'}`);
    return { keep: new Set(), outcome, req: withRange(state, pool, decl, rules, buildReq(pool, diff)), label: ` at ${hub}` };
  }
  remove(state, old.uid);
  place(state, fresh.uid, oldLoc);
  fresh.face = 'front';
  fresh.end = 'strong';
  place(state, old.uid, { zone: 'factory', player, pile: oldTo });
  old.face = 'front';
  old.end = 'strong';
  const outcome = lit(`${before} => ${bareNote(state, fresh.uid, player)}, ${bareNote(state, old.uid, player)} -> Fac${oldTo + 1}`);
  return { keep: new Set(), outcome, req: withRange(state, pool, decl, rules, buildReq(pool, diff)), label: ` at ${hub}` };
}

// --- Recover

function resolveRecover(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): Resolved {
  const uid = decl.recover?.card;
  check(uid, 'select the Damaged card');
  const target = card(state, uid);
  check(target.face === 'damaged', 'recover a Damaged card');
  const star = starOf(state, uid);
  check(star === decl.destination, "direct Recover to the card's Star");
  check(hasTech(pool, 'Recover'), 'Recover needs a participant with Recover');
  const hub = hubTech(typeOf(target));
  check(hasTech(pool, hub), `Recover of a ${typeOf(target)} needs ${hub} as a participant`);
  requireHub(state, decl.source, player, hub);
  requireBuildPower(pool, typeOf(target), endOf(target).level, 'Recover');
  const rules = routeRules(state, player, pool, false);
  checkGroups(state, pool, decl.destination, rules);
  const req = withRange(state, pool, decl, rules, buildReq(pool, endOf(target).level));
  const before = noteAt(state, uid, player);
  target.face = 'front';
  // with the Galaxy a rival or Galaxy Actor goes into the player's Discard, a mercenary of its color, see [[Recover]] 2.1, 5
  if (hasGalaxy(state) && target.owner !== player && isActor(target)) {
    target.color = target.color ?? target.owner;
    target.owner = player;
    moveCard(state, uid, { zone: 'discard', player });
    return { keep: new Set(), outcome: lit(`${before} -> Discard`), req, label: ` at ${hub}` };
  }
  // a rival wreck becomes the player's: a Structure serves in its Slot, an Actor goes to History, see [[EngineGaps]] 10;
  // a Galaxy card stays the Galaxy's, it serves the Star's controller, see [[World]] 6
  if (target.owner !== player && target.owner !== GALAXY) {
    target.owner = player;
    if (isActor(target)) {
      moveCard(state, uid, { zone: 'history', player });
      return { keep: new Set(), outcome: lit(`${before} -> History`), req, label: ` at ${hub}` };
    }
  }
  return { keep: new Set(), outcome: lit(`${before} => ${bareNote(state, uid, player)}`), req, label: ` at ${hub}` };
}

// --- Extract

/**
 * The [[Deposit]]s of a [[Resource]] of the player in a Star: its face up Field cards and the World of
 * a Star it controls, see [[World]] 6, by the Resource Plus of their End up, see [[Deposit]] 2-3
 */
export function deposits(state: State, player: PlayerId, starId: string, resource: Resource): { uid: string; n: number }[] {
  const star = state.stars[starId];
  if (!star) return [];
  const out: { uid: string; n: number }[] = [];
  // [[DysonCollector|Dyson Collector]]: 1 more Energy while Ready among 3 Ready own Structures of its Star
  const ready = fieldCardsIn(state, starId).filter((c) => isStructure(c) && c.face === 'front' && c.end === 'strong' && cardController(state, c.uid) === player);
  for (const c of fieldCardsIn(state, starId)) {
    if (c.face !== 'front' || cardController(state, c.uid) !== player) continue;
    const e = endOf(c);
    const dyson = resource === 'energy' && ready.length >= 3 && ready.includes(c) && techsOf(printedOf(e)).includes('DysonCollector') ? 1 : 0;
    out.push({ uid: c.uid, n: plusOf(printedOf(e), resource) + dyson });
  }
  return out.filter((d) => d.n > 0);
}

export const energyDeposits = (state: State, player: PlayerId, starId: string) => deposits(state, player, starId, 'energy');

/** A revealed Space Deposit of no Faction: a [[Belt]] or a [[Nebula]] */
export function spaceDeposit(state: State, id: string): Space['deposit'] {
  const space = state.spaces[id];
  return space?.revealed ? space.deposit : undefined;
}

/** The Star the route of an Extract from a Space ends at: the one picked, the Source by default, see [[Extract]] 3 */
export const routeEnd = (decl: ActionDecl): string => decl.to ?? decl.source;

/** The Resource an Extract takes: the one it names, else Energy when the Destination has its Deposit, else Goods */
export function extractResource(state: State, player: PlayerId, decl: ActionDecl): Resource {
  const space = spaceDeposit(state, decl.destination);
  if (space) return space.resource;
  if (decl.resource) return decl.resource;
  return deposits(state, player, decl.destination, 'energy').length || !deposits(state, player, decl.destination, 'goods').length ? 'energy' : 'goods';
}

/** The room for Goods in a Star: its Star Capacity less its Goods, see [[Goods]] 6 */
export const goodsRoom = (state: State, star: string): number => (state.stars[star] ? Math.max(0, starCapacity(state, star) - goodsAt(state, star)) : 0);

/**
 * What an Extract takes: Power of its Class one to one, up to the Deposits at the Destination,
 * Goods up to the room at the Source too, see [[Extract]] 4
 */
export function extractGain(state: State, player: PlayerId, decl: ActionDecl, power: number) {
  const resource = extractResource(state, player, decl);
  const space = spaceDeposit(state, decl.destination);
  const from = space ? [{ uid: decl.destination, n: space.n }] : deposits(state, player, decl.destination, resource);
  const total = from.reduce((n, d) => n + d.n, 0);
  // the Goods of a Space Deposit go to the Star the route ends at, see [[Extract]] 4.3
  const room = resource === 'goods' ? goodsRoom(state, space ? routeEnd(decl) : decl.source) : Infinity;
  return { resource, deposits: from, total, room, gain: Math.min(power, total, room) };
}

/** [[Extract]]: Power converts into Energy to Hand or Goods to the Source one to one, up to the Deposits at the Destination */
function resolveExtract(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): Resolved {
  check(hasTech(pool, 'Extract'), 'Extract needs a participant with Extract');
  if (state.spaces[decl.destination]) return resolveSpaceExtract(state, player, decl, pool);
  check(!decl.to, 'only an Extract from a Sector goes on to a Star');
  const klass = pool.klass!;
  requirePower(pool, klass, 1, 'Extract');
  const x = extractGain(state, player, decl, pool.power[klass]);
  const name = x.resource === 'energy' ? 'Energy' : 'Goods';
  check(x.total > 0, `no ${name} Deposit of yours at ${decl.destination}`);
  check(x.room > 0, `no room for Goods at ${decl.source}: its Star Capacity is ${starCapacity(state, decl.source)}`);
  const rules = routeRules(state, player, pool, false);
  checkGroups(state, pool, decl.destination, rules);
  const from = x.deposits.map((d) => noteAt(state, d.uid, player)).join(',');
  const req = withRange(state, pool, decl, rules, `${x.gain}${klass.toLowerCase()}`);
  if (x.resource === 'energy') return { keep: new Set(), outcome: lit(`+${x.gain}e from ${from}`), req, energy: x.gain };
  // Goods go to the Source, see [[Extract]] 4.3
  state.stars[decl.source].goods = goodsAt(state, decl.source) + x.gain;
  return { keep: new Set(), outcome: lit(`+${x.gain}g@S${decl.source} from ${from}`), req };
}

/**
 * [[Extract]] from a [[Belt]] or a [[Nebula]]: each Group moves by a route from its Star through the Space on
 * to a Star, any one, the Source by default, its Range the Distance of the route; Goods go to that Star, Energy
 * to Hand, see [[Extract]] 3-4
 */
function resolveSpaceExtract(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): Resolved {
  const space = state.spaces[decl.destination];
  const deposit = spaceDeposit(state, space.id);
  check(deposit, `${tileFrom(state, space.id, decl.source)} is no Deposit: only a revealed Belt or Nebula`);
  const end = routeEnd(decl);
  check(state.stars[end], `the route from ${tileFrom(state, space.id, decl.source)} goes on to a Star`);
  const klass = pool.klass!;
  requirePower(pool, klass, 1, 'Extract');
  const x = extractGain(state, player, decl, pool.power[klass]);
  check(x.room > 0, `no room for Goods at ${end}: its Star Capacity is ${starCapacity(state, end)}`);
  // the route moves the Groups: no Black hole on the way, a Nebula only with Navigation; the Source's Group
  // by its route through the Space, the others by the cheapest one, from the Group's Star to it and on from
  // it, the Space counted once, see [[Distance]] 1
  const route = actionRoute(state, player, decl, pool)!;
  check(!route.error, route.error ?? '');
  const rules = routeRules(state, player, pool, false, true);
  let range = route.length;
  for (const g of pool.groups.filter((x) => x.star !== decl.source)) {
    const d = distance(state, g.star, space.id, rules) + distance(state, space.id, end, rules);
    check(d <= g.range, `the group at ${g.star} can't go to ${tileFrom(state, space.id, decl.source)} and on to ${end}: distance ${fmt(d)}, Range ${g.range}`);
    range = Math.max(range, d);
  }
  const req = `${range ? `${range}r` : ''}${x.gain}${klass.toLowerCase()}`;
  const from = tileFrom(state, space.id, decl.source);
  // the Energy comes to Hand, the route's end tells where the Groups went: `+1e from S21o1 -> S12`
  // the Deposit taken from is used: the Tile flips to its Weak face, see [[Sector]]
  const used = x.gain ? [space.id] : [];
  if (x.resource === 'energy') return { keep: new Set(), outcome: cat(lit(`+${x.gain}e from ${from}${end === decl.source ? '' : ` -> S${end}`}`), viaNote(state, route)), req, energy: x.gain, used };
  state.stars[end].goods = goodsAt(state, end) + x.gain;
  return { keep: new Set(), outcome: cat(lit(`+${x.gain}g@S${end} from ${from}`), viaNote(state, route)), req, used };
}

// --- Recycle

/** The Level a card converts to Goods by [[Recycle]]: its current End, a wreck's Weak End, see [[Recycle]] 5 */
export function recycleLevel(state: State, uid: string): number {
  const c = card(state, uid);
  return endOf(c, c.face === 'damaged' ? 'weak' : c.end).level;
}

/**
 * Why the player can't [[Recycle]] the card, undefined when it can, see [[Recycle]] 2: a face up card
 * it controls on the Field, not in the World slot, its own wreck, a rival wreck in a Star it controls
 */
export function recycleRefusal(state: State, player: PlayerId, uid: string): string | undefined {
  if (!state.cards[uid]) return 'select the card to Recycle';
  const loc = locate(state, uid);
  if (loc.zone === 'world') return 'a Colony in the World slot is never Destroyed: Recycle it in a Structure Slot';
  if (loc.zone !== 'slot') return 'Recycle a card on the Field';
  const c = card(state, uid);
  if (typeOf(c) === 'Hyperstructure') return 'a Hyperstructure is never Destroyed: nothing to Recycle';
  const name = publicName(state, uid);
  if (c.face === 'damaged') return c.owner === player || controller(state, loc.star) === player ? undefined : `${name} is a rival wreck in ${loc.star}, a Star you don't control`;
  if (c.face !== 'front') return `${name} is Hidden: Recycle a face up card`;
  if (cardController(state, uid) !== player) return `${name} isn't yours to Recycle`;
  return undefined;
}

/** The Goods a [[Recycle]] of the card adds to its Star: its Level, up to the Star Capacity left once it is Destroyed, see [[Recycle]] 5.3 */
export function recycleGoods(state: State, uid: string): number {
  const c = card(state, uid);
  const star = starOf(state, uid);
  if (!star) return 0;
  const own = isStructure(c) && c.face !== 'damaged' ? capacityOf(c) : 0;
  return Math.max(0, Math.min(recycleLevel(state, uid), starCapacity(state, star) - own - goodsAt(state, star)));
}

/** [[Recycle]]: the card's Level in Power converts into as many Goods in its Star, the card is Destroyed */
function resolveRecycle(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): Resolved {
  const uid = decl.recycle?.card ?? '';
  check(hasTech(pool, 'Recycle'), 'Recycle needs a participant with Recycle');
  const refusal = recycleRefusal(state, player, uid);
  check(!refusal, refusal!);
  check(starOf(state, uid) === decl.destination, "direct Recycle to the card's Star");
  check(!pool.contributions.some((c) => c.card === uid), `${publicName(state, uid)} takes part in the Recycle, it can't be recycled`);
  const klass = pool.klass;
  check(klass === 'P' || klass === 'S', 'Recycle is a Production or Science Action');
  const level = recycleLevel(state, uid);
  requirePower(pool, klass, level, 'Recycle');
  const rules = routeRules(state, player, pool, false);
  checkGroups(state, pool, decl.destination, rules);
  const req = withRange(state, pool, decl, rules, buildReq(pool, level));
  const gain = recycleGoods(state, uid);
  const before = noteAt(state, uid, player);
  const bare = bareNote(state, uid, player);
  // an own card goes to the pile the player picks, a rival's to its own pile, see [[Destroy]] 1.1
  const to = destroy(state, uid, player, card(state, uid).owner === player ? decl.recycle?.to : undefined);
  if (gain) state.stars[decl.destination].goods = goodsAt(state, decl.destination) + gain;
  return { keep: new Set(), outcome: lit(`${before} => ${gain}g@S${decl.destination}, ${bare}->${to}`), req };
}

// --- Manage

function resolveManage(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): Resolved {
  const ops = decl.manage ?? [];
  check(ops.length, 'select what to manage');
  const klass = pool.klass!;
  // a rival card needs [[Hijack]] and costs its Level, see [[Manage]] 6
  const hijack = hasTech(pool, 'Hijack');
  let hijacked = false;
  const cost = ops.reduce((n, op) => {
    if (op.op !== 'rotate' && op.op !== 'shift') return n + 1;
    const type = typeOf(card(state, op.card));
    check(HANDLES[type].includes(klass), `${klass} power doesn't manage a ${type}`);
    if (cardController(state, op.card) === player) return n + 1;
    check(hijack, 'manage a card you control, a rival one with Hijack');
    hijacked = true;
    return n + endOf(card(state, op.card)).level;
  }, 0);
  // only the power of the starter's Class, see [[Manage]] 4
  check(pool.power[klass] >= cost, `Manage costs ${cost} ${klass} power, the participants give ${pool.power[klass]}`);
  const rules = routeRules(state, player, pool, false);
  // a Space bordering the Source is restored, Groups from other Stars reach it within their Range, see [[Manage]] 2.3
  const restore = ops.find((op) => op.op === 'restore');
  if (restore) {
    check(ops.length === 1, 'a Manage restores one Sector, nothing else');
    check(klass !== 'M', 'Military power never restores a Sector: Production, Culture or Science does');
    const space = state.spaces[restore.space];
    check(space?.revealed && space.strong, `${tileFrom(state, restore.space, decl.source)} is no Sector on its Weak face`);
    check(decl.destination === space.id, 'direct Manage to the Sector it restores');
    check(space.sides.some((s) => s.star === decl.source), `${tileFrom(state, space.id, decl.source)} doesn't border the Source S${decl.source}`);
    checkGroups(state, { ...pool, groups: pool.groups.filter((g) => g.star !== decl.source) }, space.id, rules);
    const before = spaceSpec(space);
    restoreFace(space);
    return { keep: new Set(), outcome: lit(`${tileFrom(state, space.id, decl.source)} ${before} => ${spaceSpec(space)}`), req: `${cost}${klass.toLowerCase()}` };
  }
  checkGroups(state, pool, decl.destination, rules);
  const req = withRange(state, pool, decl, rules, `${cost}${klass.toLowerCase()}`);
  const home = state.homes[player];
  const allowed = (type: CardType) => check(HANDLES[type].includes(klass), `${klass} power doesn't manage a ${type}`);
  const done = ops.map((op) => manageOne(state, player, decl, op, home, allowed));
  return { keep: new Set(), outcome: lit(done.join(', ')), req, label: hijacked ? ' with Hijack' : '' };
}

function manageOne(
  state: State,
  player: PlayerId,
  decl: ActionDecl,
  op: ManageOp,
  home: State['homes'][string],
  allowed: (type: CardType) => void,
): string {
  if (op.op === 'rotate' || op.op === 'shift') {
    const c = card(state, op.card);
    check(starOf(state, op.card) === decl.destination, 'direct Manage to the Star of the card');
    // a rival card is let in by the cost check above
    check(c.face === 'front' && cardController(state, op.card) !== null, 'manage a face up card');
    allowed(typeOf(c));
    const before = noteAt(state, op.card, player);
    if (op.op === 'rotate') {
      c.end = c.end === 'strong' ? 'weak' : 'strong';
      return `${before} => ${bareNote(state, op.card, player)}`;
    }
    // a Colony enters or leaves the World slot only by a Move, see [[Manage]] 2.2.1
    const loc = locate(state, op.card);
    check(loc.zone === 'slot', 'a Shift never leaves the World slot: a Move with Range 1 does');
    // any card shifts within its row, a Unit too, see [[Manage]] 2.2.1
    const star = state.stars[decl.destination];
    const row = rowFor(c);
    check(op.slot >= 0 && op.slot < star[row].length, `no ${row === 'units' ? 'Unit' : 'Structure'} Slot ${op.slot + 1} at ${star.id}`);
    check(star[row][op.slot] === null, 'the Slot is taken');
    moveCard(state, op.card, { zone: 'slot', star: star.id, row, index: op.slot });
    return `${before} -> ${placeNote(state, locate(state, op.card), player)}`;
  }
  check(op.op !== 'restore', 'a Manage restores one Sector, nothing else');
  const zone = op.op === 'labShift' ? 'laboratory' : 'factory';
  const from = home[zone][op.from];
  check(from?.cards.length && home[zone][op.to] && op.from !== op.to, 'select two piles');
  const uid = from.cards[from.cards.length - 1];
  const type = typeOf(card(state, uid));
  allowed(type);
  requireHub(state, decl.destination, player, hubTech(type));
  const before = noteAt(state, uid, player);
  moveCard(state, uid, { zone, player, pile: op.to });
  return `${before} -> ${placeNote(state, locate(state, uid), player)}`;
}

// --- Landing

/** Why the player can't land the card, undefined when it can: an own Unit on the Field, not Damaged nor captured, see [[Landing]] 2, 5 */
export function landingRefusal(state: State, player: PlayerId, uid: string): string | undefined {
  if (!state.cards[uid]) return 'select a Unit to land';
  const c = card(state, uid);
  if (locate(state, uid).zone !== 'slot' || !isUnit(c)) return 'Landing takes Units on the Field';
  const name = publicName(state, uid);
  if (c.owner !== player) return `${name} isn't yours to land`;
  if (c.face === 'damaged') return `${name} is Damaged: a wreck doesn't land`;
  // a captured Tool is the captor's, see [[ControlledBy]] 4
  if (cardController(state, uid) !== player) return `${name} is captured: the rival controls it`;
  return undefined;
}

/** A card taken off the Field into a pile of its owner, as a fresh card there: face up, its Strong End, see [[Deplete]] */
function intoPile(state: State, uid: string, zone: 'hand' | 'reserve' | 'discard'): void {
  const c = card(state, uid);
  // the top of the Reserve is its last card
  place(state, uid, { zone, player: c.owner });
  c.face = 'front';
  c.end = 'strong';
  delete c.known;
}

/**
 * [[Landing]]: own Units of the Destination go to Discard, they are Targets, not Participants: a Hidden one
 * stays Hidden. With [[Teleport]] one of them goes into Hand, on top of the Reserve or into a free Unit Slot
 * of a Star active for the player, with no route
 */
function resolveLanding(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): Resolved {
  const land = [...new Set(decl.land ?? [])];
  check(land.length, 'select the Units to land');
  for (const uid of land) {
    const refusal = landingRefusal(state, player, uid);
    check(!refusal, refusal!);
    check(starOf(state, uid) === decl.destination, 'direct Landing to the Star of its Units');
    check(!pool.contributions.some((c) => c.card === uid), `${publicName(state, uid)} takes part in the Landing, it can't land`);
  }
  const tp = decl.teleport;
  if (tp) {
    check(hasTech(pool, 'Teleport'), 'Teleport needs a participant with Teleport');
    check(land.includes(tp.card), 'Teleport sends one of the landed Units');
  }
  const rules = routeRules(state, player, pool, false);
  checkGroups(state, pool, decl.destination, rules);
  const req = withRange(state, pool, decl, rules);
  const notes = new Map(land.map((uid) => [uid, two(player, (sees) => noteAt(state, uid, player, sees))]));
  const away = tp && tp.to.zone !== 'discard' ? tp.card : undefined;
  const discarded = land.filter((uid) => uid !== away);
  // all of them leave first: the Star the teleported one goes to is active for the player without them
  for (const uid of land) remove(state, uid);
  for (const uid of discarded) intoPile(state, uid, 'discard');
  const parts: Two[] = [];
  if (away) {
    const to = tp!.to;
    if (to.zone === 'slot') {
      const star = state.stars[to.star];
      check(star && isStarActiveFor(state, to.star, player), 'Teleport goes to a Star active for you: one you control or dispute');
      // as by Takeoff: it can't break the tie of a Disputed Star, see [[Takeoff]] 2
      check(!wouldTake(state, to.star, card(state, away)), `Teleport never takes a Star: S${to.star} is Disputed, an Actor there would break the tie`);
      const index = freeSlot(star, 'units', to.index);
      check(index >= 0, `no free Unit Slot at ${to.star}`);
      place(state, away, { zone: 'slot', star: to.star, row: 'units', index });
    } else intoPile(state, away, to.zone);
    parts.push(cat(notes.get(away)!, ` -> ${placeNote(state, locate(state, away), player)}`));
  }
  if (discarded.length) {
    const to = placeNote(state, { zone: 'discard', player }, player);
    parts.push(cat(joinTwo(discarded.map((uid) => notes.get(uid)!), ','), ` -> ${to}`));
  }
  return { keep: new Set(), outcome: joinTwo(parts, ', '), req, label: tp ? ' with Teleport' : '' };
}

// --- Barrier

/**
 * [[Barrier]]: a revealed Space bordering the Source is Hidden again for its Price, its Tile back into the bag; an
 * [[Explore]] of it draws 2 as of any Hidden Space, see [[Barrier]] 2-5
 */
function resolveBarrier(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): Resolved {
  check(hasTech(pool, 'Barrier'), 'Barrier needs a participant with Barrier');
  const space = state.spaces[decl.destination];
  check(space, 'Barrier takes a Sector Tile off the Field');
  check(space.revealed, `${tileFrom(state, space.id, decl.source)} is Hidden already`);
  check(space.sides.some((s) => s.star === decl.source), `${tileFrom(state, space.id, decl.source)} doesn't border the Source S${decl.source}`);
  const k = pool.klass!;
  requirePower(pool, k, space.cost, 'Barrier');
  // the Space borders the Source: a Group from another Star reaches it within its Range
  const rules = routeRules(state, player, pool, false);
  checkGroups(state, { ...pool, groups: pool.groups.filter((g) => g.star !== decl.source) }, space.id, rules);
  const req = `${space.cost}${k.toLowerCase()}`;
  const before = tileSpec(state, space.id);
  space.revealed = false;
  backToBag(state, space.id, []);
  return { keep: new Set(), outcome: lit(`${tileFrom(state, space.id, decl.source)} ${before} => Hidden`), req };
}

// --- Defection

/**
 * [[Defection]]: a rival Damaged Hero in a Star the player controls is Destroyed, the player's own copy of it
 * from anywhere in its Factory or Laboratory piles goes to its Discard, for the rival
 * Hero's current Level, see [[Defection]] 3-6
 */
function resolveDefection(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): Resolved {
  check(hasTech(pool, 'Defection'), 'Defection needs a participant with Defection');
  const uid = decl.defection?.card ?? '';
  const hero = state.cards[uid];
  check(hero && isHero(hero) && hero.owner !== player && hero.owner !== GALAXY && hero.face === 'damaged', 'Defection replaces a rival Damaged Hero');
  const star = starOf(state, uid);
  check(star && star === decl.destination, "direct Defection to the rival Hero's Star");
  check(controller(state, star) === player, `S${star} is not controlled by you`);
  const home = state.homes[player];
  const copy = [...home.factory, ...home.laboratory].flatMap((p) => p.cards).find((x) => card(state, x).def === hero.def);
  check(copy, `your own ${cardName(hero.def)} is in none of your Factory or Laboratory piles`);
  const level = endOf(hero).level;
  const k = pool.klass!;
  requirePower(pool, k, level, 'Defection');
  const rules = routeRules(state, player, pool, false);
  checkGroups(state, pool, decl.destination, rules);
  const req = withRange(state, pool, decl, rules, `${level}${k.toLowerCase()}`);
  const before = noteAt(state, uid, player);
  const to = destroy(state, uid, player);
  const from = noteAt(state, copy!, player);
  moveCard(state, copy!, { zone: 'discard', player });
  return { keep: new Set(), outcome: lit(`${before} -> ${to}, ${from} -> ${placeNote(state, locate(state, copy!), player)}`), req };
}

// --- Contact

/**
 * [[Contact]] declared: a Wild Star in Range, no Ancients come; the World is drawn as for a conquest, see [[EngineGaps]] 10.
 * None met fails the Contact at once, else the game waits: the player learns the Cost, twice the World's Price
 */
function declareContact(state: State, player: PlayerId, decl: ActionDecl, pool: Pool, parts: Two): void {
  check(hasTech(pool, 'Contact'), 'Contact needs a participant with Contact');
  const star = state.stars[decl.destination];
  check(star && isWild(state, star.id), 'Contact goes to a Wild Star');
  const rules = routeRules(state, player, pool, false);
  checkGroups(state, pool, star.id, rules);
  // with the Galaxy the World is a card of the Galaxy Reserve, drawn as for a conquest, see [[Contact]] 4
  const draw = hasGalaxy(state) ? { ...galaxyDrawWorld(state), shown: [] } : drawWorld(state, player);
  const under = hasGalaxy(state) ? draw.unmet : draw.unmet.map((def) => cardName(def));
  if (draw.world) {
    const shown = draw.shown.length ? show(state, player, draw.shown) : '';
    state.pending = { kind: 'world', player, decl, world: draw.world, shown, unmet: under };
    return;
  }
  state.turn.played++;
  const deplete = finishAction(state, player, decl, pool, new Set());
  record(state, player, lit(`Contact: S${star.id} => none`), playLines(parts, deplete, lit(`World: ${[...under.map((n) => `${n}->${discardPile(state)}`), 'none met'].join(', ')}`)), { klass: pool.klass });
}

/** The player that learned the Cost of its [[Contact]] pays it, or stops: the World goes to the World discard */
export function contact(state: State, player: PlayerId, go: boolean, more?: ActionDecl): void {
  const p = state.pending;
  check(p?.kind === 'world' && p.player === player, 'no Contact waits');
  if (more) checkCommitted(p.decl, more);
  const decl = { ...(more ?? p.decl), contact: { world: p.world, go } };
  performAction(state, player, decl);
  if (state.pending === p) state.pending = null;
}

/** The Attacker of a conquest chooses the End of the World drawn: the guards come, the Combat starts, see [[Galaxy]] 6.2-6.4 */
export function conquer(state: State, player: PlayerId, end: EndName): void {
  const p = state.pending;
  check(p?.kind === 'conquest' && p.player === player, 'no conquest waits');
  check(end === 'strong' || end === 'weak', 'choose the Strong or the Weak End');
  performAction(state, player, { ...p.decl, worldEnd: end });
  // the guards drawn wait for the rival to place them, see [[Galaxy]] 6.3
  if (state.pending === p) state.pending = null;
}

/** [[Contact]] 5-6: twice the World's Price in Culture, the World goes into the Star; stopped, it goes to the World discard */
function resolveContact(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): Resolved {
  const { world, go } = decl.contact!;
  const galaxy = hasGalaxy(state);
  // with the Galaxy the World is a card beside the Star, else a card definition of the World deck
  const def = galaxy ? card(state, world).def : world;
  const p = state.pending?.kind === 'world' ? state.pending : null;
  const lines = [...(p?.unmet ?? []).map((n) => `${n}->${discardPile(state)}`), cardName(def)];
  const shown = p?.shown || undefined;
  if (!go) {
    if (galaxy) moveCard(state, world, { zone: 'discard', player: GALAXY });
    else toDiscard(state, [world]);
    return { keep: new Set(), outcome: lit(`S${decl.destination} => none, ${cardName(def)}->${discardPile(state)}`), shown, worldLine: lines.join(', ') };
  }
  const cost = 2 * costOf(cardDef(def));
  const k = pool.klass!;
  requirePower(pool, k, cost, 'Contact');
  const rules = routeRules(state, player, pool, false);
  const req = withRange(state, pool, decl, rules, `${cost}${k.toLowerCase()}`);
  if (galaxy) layWorld(state, world, decl.destination, 'strong');
  else placeWorld(state, decl.destination, world);
  return { keep: new Set(), outcome: lit(`S${decl.destination} => ${cardName(def)}@S${decl.destination}w`), req, shown, worldLine: lines.join(', ') };
}

// --- Plus Pile

/**
 * [[PlusPile|Plus Pile]]: an own face-up card that gives it goes Home, Back up, as the bottom of a new Factory or
 * Laboratory pile, never available itself; the Cost is an ASSUMPTION, see scenario.ts
 */
function resolvePlusPile(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): Resolved {
  const pp = decl.plusPile;
  check(pp, 'select the card that turns into a pile');
  const c = state.cards[pp.card];
  check(c && c.owner === player && c.face === 'front' && starOf(state, pp.card) && cardController(state, pp.card) === player, 'Plus Pile turns an own face-up card on the Field you control into a pile');
  const e = endOf(c);
  check(techsOf(printedOf(e)).includes('PlusPile'), `${cardName(c.def)} gives no Plus Pile`);
  check(hasTech(pool, 'PlusPile'), 'Plus Pile needs a participant with Plus Pile');
  check(starOf(state, pp.card) === decl.destination, "direct Plus Pile to the card's Star");
  check(pp.zone === 'factory' || pp.zone === 'laboratory', 'a new Factory or Laboratory pile');
  const k = pool.klass!;
  requirePower(pool, k, PLUS_PILE_COST, 'Plus Pile');
  const rules = routeRules(state, player, pool, false);
  checkGroups(state, pool, decl.destination, rules);
  const before = noteAt(state, pp.card, player);
  remove(state, pp.card);
  c.end = 'strong';
  const piles = state.homes[player][pp.zone];
  piles.push({ cards: [], marker: pp.card });
  const to = `${pp.zone === 'factory' ? 'Fac' : 'Lab'}${piles.length}`;
  return { keep: new Set([pp.card]), outcome: lit(`${before} -> ${to}`), req: withRange(state, pool, decl, rules, PLUS_PILE_COST ? `${PLUS_PILE_COST}${k.toLowerCase()}` : '') };
}
