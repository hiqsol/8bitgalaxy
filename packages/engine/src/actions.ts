// [[PerformAction]]: declare, validate, resolve, [[Deplete]], see RulesReview P34.
import {
  card,
  cardController,
  controller,
  freeSlot,
  freeSlots,
  isActiveFor,
  locate,
  moveCard,
  pinsFor,
  place,
  publicName,
  remove,
  rowFor,
  starOf,
  starPower,
  starTechs,
} from './board';
import { carries, costOf, defOf, endOf, HANDLES, hubTech, isActor, isPlayable, isSocialType, isStructure, isTool, sizeOf, typeOf } from './cards';
import { startCombat } from './combat';
import { check } from './errors';
import { distance, distances, isRevealed, neighbours, type RouteRules } from './field';
import { amounts, bareNote, cardNote, groupNote, noteAt, placeNote, slotNote, tileNote, tileSpec } from './notation';
import { buildPool, type Contribution, contribution, hasTech, plusOf, type Pool } from './pool';
import { cat, joinTwo, lit, playLines, record, two, type Two } from './record';
import type { ActionDecl, ActionKind, CardType, EndName, Klass, ManageOp, PlayerId, Prerequisite, State, SupportUse } from './types';

export const ACTIONS = {
  move: 'Move',
  attack: 'Attack',
  explore: 'Explore',
  research: 'Research',
  manage: 'Manage',
  create: 'Create',
  upgrade: 'Upgrade',
  recover: 'Recover',
} as const;

export { HANDLES };

/**
 * Actions the picked cards could take part in together, for a menu: what they
 * provide with all their abilities against what each action needs at least.
 * Field Tools alone are offered only a Move, as its Cargo.
 * Targets, Range, costs and the starter are checked when the action is declared.
 */
export function offeredActions(state: State, player: PlayerId, picks: { card: string; end?: EndName }[]): ActionKind[] {
  const power: Record<Klass, number> = { M: 0, C: 0, P: 0, S: 0 };
  const techs = new Set<string>();
  let actor = false;
  let military = false;
  let settle = false;
  let tools = 0;
  let others = 0;
  for (const p of picks) {
    if (!state.cards[p.card] || !isActiveFor(state, p.card, player)) continue;
    const c = card(state, p.card);
    if (c.face === 'damaged') continue;
    const star = starOf(state, p.card);
    if (isTool(c)) {
      // a Tool takes part, it starts nothing and doesn't move on its own: alone it is only Cargo, see [[Tool]]
      if (star) tools++;
    } else others++;
    const con = contribution(state, p.card, 'direct', star ?? 'hand', { end: p.end });
    power[con.klass] += con.power;
    for (const t of con.techs) techs.add(t);
    if (isActor(c)) {
      actor = true;
      if (con.klass === 'M') military = true;
    }
    if (canSettle(state, player, p.card)) settle = true;
    const s = star ? state.stars[star] : undefined;
    if (s?.revealed && controller(state, s.id) === player) {
      if (s.def.ability?.kind === 'tech') techs.add(s.def.ability.tech);
      if (s.def.ability?.kind === 'power') power[s.def.klass] += s.def.ability.n;
    }
  }
  const hub = techs.has('Shipyard') || techs.has('Academy');
  const needs: Record<ActionKind, boolean> = {
    move: actor,
    attack: military,
    explore: techs.has('Explore'),
    research: power.S > 0,
    create: hub || settle,
    upgrade: hub && techs.has('Upgrade'),
    recover: hub && techs.has('Recover'),
    manage: Object.values(power).some((n) => n > 0),
  };
  if (!others) return tools ? ['move'] : [];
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
  check(pool.boost <= state.homes[player].energy, 'not enough Energy to boost');
  check(pool.boost <= pool.capacity, 'a boost is limited by the Capacity of the participants');
  return pool;
}

/** What a resolver did: the cards that don't Deplete, the outcome and the requirements of the first line */
export interface Resolved {
  keep: Set<string>;
  outcome: Two;
  req?: string;
  /** `with Settle`, `at Shipyard` */
  label?: string;
}

export function performAction(state: State, player: PlayerId, decl: ActionDecl): void {
  const pool = prepareAction(state, player, decl);
  // the Participants as they are before the play changes them
  const parts = participantsNote(state, player, decl, pool);
  if (decl.kind === 'attack') {
    startCombat(state, player, decl, pool, parts);
    return;
  }
  state.turn.played++;
  const res = RESOLVERS[decl.kind](state, player, decl, pool);
  const deplete = finishAction(state, player, decl, pool, res.keep);
  const first = cat(`${ACTIONS[decl.kind]}${navigation(state, decl, pool)}${res.label ?? ''}: `, res.outcome, res.req ? ` << ${res.req}` : '');
  record(state, player, first, playLines(parts, deplete));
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
  manage: resolveManage,
};

/** Spend the boost, reveal Hidden participants, deplete all but `keep`: the Deplete line */
function finishAction(state: State, player: PlayerId, decl: ActionDecl, pool: Pool, keep: Set<string>): Two | null {
  state.homes[player].energy -= pool.boost;
  const gone: Gone[] = [];
  const turned: Two[] = [];
  for (const c of [...placesOf(decl, pool).values()].flat()) {
    // a Field starter depletes even when it moved, see [[Starter]]
    if (keep.has(c.card) && !c.starter) continue;
    if (decl.kind !== 'move') revealOnField(state, c.card);
    const loc = locate(state, c.card);
    if (loc.zone !== 'hand' && loc.zone !== 'slot') continue;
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

/** What a participant gives: its technologies, then its amounts, then its [[Boost]]: `Academy+2c`, `1r1m`, `1s+2e` */
function givesOf(decl: ActionDecl, c: Contribution, boost: number): { text?: string; n: Record<string, number> } {
  const use = useOf(decl, c);
  const n: Record<string, number> = {};
  if (c.power) n[c.klass.toLowerCase()] = c.power;
  const far = decl.source !== decl.destination;
  if (c.range && (use === 'range' || (c.mode === 'direct' && far && c.from === decl.source))) n.r = c.range;
  if (c.capacity && (use === 'capacity' || (c.mode === 'direct' && decl.kind === 'move' && decl.cargo?.length))) n.l = c.capacity;
  const d = plusOf(c.abilities, 'defense');
  if (d) n.d = d;
  const techs = c.abilities.filter((a) => a.kind === 'tech' && isPlayable(a)).map((a) => (a as { tech: string }).tech);
  const items = [...techs, amounts(n), boost ? `${boost}e` : ''].filter(Boolean);
  if (boost) n[c.klass.toLowerCase()] = (n[c.klass.toLowerCase()] ?? 0) + boost;
  return { text: items.length ? items.join('+') : undefined, n };
}

/** The [[Boost]] of each Class goes on its starter, else on the first card of the Class, else on the starter */
function boostCards(decl: ActionDecl, pool: Pool): Map<string, number> {
  const out = new Map<string, number>();
  for (const [k, n] of Object.entries(decl.boost ?? {})) {
    if (!n) continue;
    // in the order the Participants line writes them
    const cs = [...placesOf(decl, pool).values()].flat();
    const at = cs.find((c) => c.starter && c.klass === k) ?? cs.find((c) => c.klass === k) ?? cs.find((c) => c.starter)!;
    out.set(at.card, (out.get(at.card) ?? 0) + n);
  }
  return out;
}

/**
 * The [[Participants]] line: the starter's place first, a place in brackets when it has
 * several cards, a Hand card that gives Range to a Group in that Group, the total
 */
export function participantsNote(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): Two {
  const boosts = boostCards(decl, pool);
  const byKey = placesOf(decl, pool);
  const keys = [...byKey.keys()];
  return two(player, (sees) => {
    const total: Record<string, number> = {};
    const give = (c: Contribution) => {
      const g = givesOf(decl, c, boosts.get(c.card) ?? 0);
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
    // a Star Ability adds to the total, see SimplificationReview S21 b
    for (const star of new Set([decl.source, decl.destination])) {
      const sp = state.stars[star] ? starPower(state, star, player) : null;
      if (sp) total[sp.klass.toLowerCase()] = (total[sp.klass.toLowerCase()] ?? 0) + sp.n;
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

/** [[Deplete]]: a Unit goes to Discard, a Structure turns to its weak End */
export function deplete(state: State, uid: string): void {
  const c = card(state, uid);
  const loc = locate(state, uid);
  if (loc.zone !== 'hand' && loc.zone !== 'slot') return;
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

export function routeRules(state: State, player: PlayerId, pool: Pool, pinning: boolean): RouteRules {
  const rules: RouteRules = { navigation: hasTech(pool, 'Navigation') };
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

function requireHub(state: State, star: string, player: PlayerId, tech: string): void {
  check(state.stars[star] && starTechs(state, star, player).includes(tech), `${star} has no ${tech} of yours`);
}

function requirePower(pool: Pool, klass: Klass, cost: number, what: string): void {
  check(pool.power[klass] >= cost, `${what} costs ${cost} ${klass} power, the participants give ${pool.power[klass]}`);
}

/** The Classes that pay a build action on a card, Military never builds, see [[Class]] 6 */
const builders = (type: CardType) => HANDLES[type].filter((k) => k !== 'M');

function requireBuildPower(pool: Pool, type: CardType, cost: number, what: string): void {
  const klasses = builders(type);
  const given = klasses.reduce((n, k) => n + pool.power[k], 0);
  check(given >= cost, `${what} costs ${cost} ${klasses.join(' or ')} power, the participants give ${given}`);
}

/** A cost in the Class that pays the most of it: `5p` */
function buildReq(pool: Pool, type: CardType, cost: number): string {
  const k = builders(type).reduce((a, b) => (pool.power[b] > pool.power[a] ? b : a));
  return `${cost}${k.toLowerCase()}`;
}

const withRange = (state: State, pool: Pool, decl: ActionDecl, rules: RouteRules, rest = '') => {
  const r = decl.source === decl.destination ? 0 : rangeNeeded(state, pool, decl.destination, rules);
  return `${r ? `${r}r` : ''}${rest}` || undefined;
};

// --- Move

function resolveMove(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): Resolved {
  const dest = state.stars[decl.destination];
  check(dest, "a Move can't finish in Space");
  check(dest.revealed, "cards can't enter a hidden Star");
  const movers = pool.contributions.filter((c) => c.mode === 'direct' && c.from === decl.source && isActor(card(state, c.card)));
  const cargo = decl.cargo ?? [];
  check(movers.length > 0, cargo.length ? 'select a Ship in the source to carry the Cargo' : 'select the cards that move: Actors in the source');
  const ships = movers.filter((m) => typeOf(card(state, m.card)) === 'Ship' || m.hidden);
  let size = 0;
  for (const uid of cargo) {
    const c = card(state, uid);
    check(starOf(state, uid) === decl.source, 'cargo is taken from the source');
    // anybody's wreck is cargo, see [[Damaged]] 8: the movers make the source active for the player
    check(c.face === 'damaged' || isActiveFor(state, uid, player), `cargo ${publicName(state, uid)} is not active for you`);
    // a Hidden card has no known Size, see [[Hidden]] 3.4
    check(c.face !== 'hidden', `a Hidden card is never cargo: reveal ${publicName(state, uid)} first`);
    check(!pool.contributions.some((p) => p.card === uid), 'cargo is a target, not a participant');
    size += sizeOf(c);
    check(ships.some((s) => carries(card(state, s.card), s.klass, c)), `no Ship in the group carries ${publicName(state, uid)}`);
  }
  const capacity = movers.reduce((n, m) => n + m.capacity, 0) + pool.contributions.filter((c) => c.mode === 'support').reduce((n, c) => n + c.capacity, 0);
  check(size <= capacity, `cargo Size ${size} is over the group Capacity ${capacity}`);
  const rules = routeRules(state, player, pool, true);
  if (decl.source !== decl.destination) checkGroups(state, pool, decl.destination, rules);
  const req = withRange(state, pool, decl, rules, size ? `${size}l` : '');

  const travellers = [...movers.map((m) => m.card), ...cargo];
  const from = two(player, (sees) => groupNote(state, decl.source, travellers, player, sees));
  // the move works on a copy of the state: a failed check leaves nothing half done
  for (const uid of travellers) remove(state, uid);
  for (const uid of travellers) {
    const row = rowFor(card(state, uid));
    const index = freeSlot(dest, row, decl.slots?.[uid]);
    check(index >= 0, `no free ${row === 'units' ? 'Unit' : 'Structure'} Slot at ${dest.id} for ${publicName(state, uid)}`);
    place(state, uid, { zone: 'slot', star: dest.id, row, index });
  }
  const to = two(player, (sees) => groupNote(state, dest.id, travellers, player, sees));
  return { keep: new Set(travellers), outcome: cat(from, ' -> ', to), req };
}

// --- Explore

export function exploreCost(state: State, decl: ActionDecl): number {
  const t = decl.target!;
  if (t.kind === 'card') return costOf(defOf(card(state, t.card)));
  const star = state.stars[t.id];
  if (star) return star.def.units + star.def.structures + star.def.extraCost;
  return state.spaces[t.id].cost;
}

function resolveExplore(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): Resolved {
  check(hasTech(pool, 'Explore'), 'Explore needs a participant with Explore');
  const t = decl.target;
  check(t, 'select what to explore');
  const groups = pool.groups.length ? pool.groups : [{ star: decl.source, range: 0, cards: [] }];
  const rules = routeRules(state, player, pool, false);
  let range = 0;
  if (t.kind === 'tile') {
    check(state.stars[t.id] || state.spaces[t.id], 'unknown tile');
    check(!isRevealed(state, t.id), 'the tile is revealed already');
    const bordering = neighbours(state, t.id).filter((n) => isRevealed(state, n));
    for (const g of groups) {
      const dist = distances(state, g.star, rules);
      const near = Math.min(...bordering.map((n) => dist.get(n) ?? Infinity));
      check(near <= g.range, `the target must border ${g.star} or a revealed tile within Range ${g.range}`);
      range = Math.max(range, near);
    }
  } else {
    const c = card(state, t.card);
    const star = starOf(state, t.card);
    check(star && c.face === 'hidden' && c.owner !== player, 'the target must be a rival Hidden card on the Field');
    checkGroups(state, pool, star, rules);
    range = rangeNeeded(state, pool, star, rules);
  }
  const cost = exploreCost(state, decl);
  const classes = pool.techs.get('Explore')!;
  const k = classes.reduce((a, b) => (pool.power[b] > pool.power[a] ? b : a));
  check(pool.power[k] >= cost, `Explore costs ${cost} ${classes.join('/')} power, the participants give ${pool.power[k]}`);
  const req = `${range ? `${range}r` : ''}${cost}${k.toLowerCase()}`;

  if (t.kind === 'tile') {
    (state.stars[t.id] ?? state.spaces[t.id]).revealed = true;
    return { keep: new Set(), outcome: lit(`${tileNote(t.id)} => ${tileSpec(state, t.id)}`), req };
  }
  const c = card(state, t.card);
  const hidden = two(player, (sees) => noteAt(state, t.card, player, sees));
  if (t.reveal) c.face = 'front';
  else c.known = [...new Set([...(c.known ?? []), player])];
  // the explorer learns the card, the others see only that it was explored
  const after = two(player, (sees) => bareNote(state, t.card, player, sees));
  const outcome = t.reveal ? cat(hidden, ' => ', after) : { own: `${hidden.own} => ${after.own}`, pub: hidden.pub };
  return { keep: new Set(), outcome, req };
}

// --- Research

/** Each Prerequisite pair is provided by a separate participant, see [[Prerequisites]] */
export function matchPrerequisites(reqs: Prerequisite[], providers: Contribution[]): boolean {
  const used = new Set<number>();
  const assign = (i: number): boolean => {
    if (i === reqs.length) return true;
    for (let j = 0; j < providers.length; j++) {
      const p = providers[j];
      if (used.has(j) || p.klass !== reqs[i].klass || p.level < reqs[i].level) continue;
      used.add(j);
      if (assign(i + 1)) return true;
      used.delete(j);
    }
    return false;
  };
  return assign(0);
}

function resolveResearch(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): Resolved {
  const r = decl.research;
  check(r, 'select a Laboratory pile');
  const home = state.homes[player];
  const pile = home.laboratory[r.pile];
  check(pile && pile.cards.length, 'the Laboratory pile is empty');
  const uid = pile.cards[pile.cards.length - 1];
  const def = defOf(card(state, uid));
  const hub = hubTech(def.type);
  requireHub(state, decl.destination, player, hub);
  const rules = routeRules(state, player, pool, false);
  checkGroups(state, pool, decl.destination, rules);
  const from = lit(noteAt(state, uid, player));
  if (r.toLab !== undefined) {
    check(home.laboratory[r.toLab] && r.toLab !== r.pile, 'select another Laboratory pile');
    requirePower(pool, 'S', 1, 'Moving a card between Laboratory piles');
    moveCard(state, uid, { zone: 'laboratory', player, pile: r.toLab });
    return { keep: new Set(), outcome: cat(from, ` -> Lab${r.toLab + 1}`), req: withRange(state, pool, decl, rules, '1s'), label: ` at ${hub}` };
  }
  check(matchPrerequisites(def.prerequisites, pool.contributions), `${def.id} needs ${def.prerequisites.map((p) => p.level + p.klass).join(', ')} from separate participants`);
  requirePower(pool, 'S', costOf(def), `Research of ${def.id}`);
  const to = home.factory.findIndex((p) => p.type === def.type);
  moveCard(state, uid, { zone: 'factory', player, pile: to });
  const pre = def.prerequisites.map((p) => ` *${p.level}${p.klass.toLowerCase()}`).join('');
  return { keep: new Set(), outcome: cat(from, ` -> Fac${to + 1}`), req: withRange(state, pool, decl, rules, `${costOf(def)}s${pre}`), label: ` at ${hub}` };
}

// --- Create

/** Can the card [[Settle]]: an own Ship on the Field with Settle on its End that is up */
export function canSettle(state: State, player: PlayerId, uid: string): boolean {
  const c = state.cards[uid];
  if (!c || c.owner !== player || c.face !== 'front' || typeOf(c) !== 'Ship' || !starOf(state, uid)) return false;
  return contribution(state, uid, 'direct', starOf(state, uid)!).techs.includes('Settle');
}

/** [[Settle]]: the Ship turns into a Colony, paid in Culture, or a Base, paid in Production, from the Factory in its Star, no Hub, the Ship goes to the Factory */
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
  const to = state.homes[player].factory.findIndex((p) => p.type === 'Ship');
  moveCard(state, settler, { zone: 'factory', player, pile: to });
  ship.end = 'strong';
  const outcome = lit(`${from} -> ${placeNote(state, locate(state, colony.uid), player)}, ${settlerFrom} -> Fac${to + 1}`);
  return { keep: new Set([settler]), outcome, req: withRange(state, pool, decl, rules, buildReq(pool, type, costOf(defOf(colony)))), label: ' with Settle' };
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
  const types = new Set(cards.map(typeOf));
  const hub = hubTech(typeOf(cards[0]));
  check(cards.every((c) => hubTech(typeOf(c)) === hub), 'create cards of one Origin in an action');
  const structures = cards.every(isStructure);
  check(structures || cards.every(isActor), 'create either Actors or Structures in an action');
  check(hasTech(pool, hub), `Create of ${[...types].join(', ')} needs ${hub} as a participant`);
  for (const c of cards) {
    // a Social card is created only when its lower Level is 1, see [[Create]] 4
    check(!isSocialType(typeOf(c)) || defOf(c).weak.level === 1, `${c.def} comes only by Upgrade`);
  }
  const cost = cards.reduce((n, c) => n + costOf(defOf(c)), 0);
  requireBuildPower(pool, typeOf(cards[0]), cost, 'Create');

  if (structures) {
    requireHub(state, decl.source, player, hub);
    const dest = state.stars[decl.destination];
    check(dest && dest.revealed, 'a Structure is created in a revealed Star');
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
  return { keep: new Set(), outcome: lit(created.join(', ')), req: withRange(state, pool, decl, rules, buildReq(pool, typeOf(cards[0]), cost)), label: ` at ${hub}` };
}

// --- Upgrade

function resolveUpgrade(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): Resolved {
  const u = decl.upgrade;
  check(u, 'select the card to upgrade');
  check(hasTech(pool, 'Upgrade'), 'Upgrade needs a participant with Upgrade');
  const old = card(state, u.old);
  check(old.owner === player, 'upgrade your own card');
  const pile = state.homes[player].factory[u.pile];
  check(pile?.cards.length, 'the Factory pile is empty');
  const fresh = card(state, pile.cards[pile.cards.length - 1]);
  check(typeOf(fresh) === typeOf(old), 'the new card must be of the same Type');
  const diff = costOf(defOf(fresh)) - costOf(defOf(old));
  check(diff > 0, "the new card's Cost must be greater");
  const hub = hubTech(typeOf(old));
  check(hasTech(pool, hub), `Upgrade of a ${typeOf(old)} needs ${hub} as a participant`);
  const oldLoc = locate(state, u.old);
  if (isActor(old)) {
    check(oldLoc.zone === 'discard' && oldLoc.player === player, 'an Actor is upgraded in your Discard');
    requireHub(state, decl.destination, player, hub);
  } else {
    check(oldLoc.zone === 'slot' && cardController(state, u.old) === player, 'a Structure is upgraded on the Field');
    check(oldLoc.zone === 'slot' && decl.destination === oldLoc.star, "direct the Upgrade to the old card's Star");
    requireHub(state, decl.source, player, hub);
  }
  requireBuildPower(pool, typeOf(old), diff, 'Upgrade');
  const rules = routeRules(state, player, pool, false);
  checkGroups(state, pool, decl.destination, rules);
  const oldTo = u.oldTo ?? state.homes[player].factory.findIndex((p) => p.type === typeOf(old));
  check(state.homes[player].factory[oldTo], 'select a Factory pile for the old card');

  const before = noteAt(state, old.uid, player);
  remove(state, fresh.uid);
  remove(state, old.uid);
  place(state, fresh.uid, oldLoc);
  fresh.face = 'front';
  fresh.end = 'strong';
  place(state, old.uid, { zone: 'factory', player, pile: oldTo });
  old.face = 'front';
  old.end = 'strong';
  const outcome = lit(`${before} => ${bareNote(state, fresh.uid, player)}, ${bareNote(state, old.uid, player)} -> Fac${oldTo + 1}`);
  return { keep: new Set(), outcome, req: withRange(state, pool, decl, rules, buildReq(pool, typeOf(old), diff)), label: ` at ${hub}` };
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
  const req = withRange(state, pool, decl, rules, buildReq(pool, typeOf(target), endOf(target).level));
  const before = noteAt(state, uid, player);
  target.face = 'front';
  // a rival wreck becomes the player's: a Structure serves in its Slot, an Actor goes to History, see [[Recover]] 5
  if (target.owner !== player) {
    target.owner = player;
    if (isActor(target)) {
      moveCard(state, uid, { zone: 'history', player });
      return { keep: new Set(), outcome: lit(`${before} -> History`), req, label: ` at ${hub}` };
    }
  }
  return { keep: new Set(), outcome: lit(`${before} => ${bareNote(state, uid, player)}`), req, label: ` at ${hub}` };
}

// --- Manage

function resolveManage(state: State, player: PlayerId, decl: ActionDecl, pool: Pool): Resolved {
  const ops = decl.manage ?? [];
  check(ops.length, 'select what to manage');
  const klass = pool.contributions.find((c) => c.starter)!.klass;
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
    check(isStructure(c), 'only Structures shift between Slots, Actors Move');
    const star = state.stars[decl.destination];
    check(star.structures[op.slot] === null, 'the Slot is taken');
    moveCard(state, op.card, { zone: 'slot', star: star.id, row: 'structures', index: op.slot });
    return `${before} -> ${placeNote(state, locate(state, op.card), player)}`;
  }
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
