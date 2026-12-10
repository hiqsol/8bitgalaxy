// Card locations, [[Control]], [[ControlledBy]] and [[ActiveFor]].
import { actsAsActor, defOf, endOf, printedOf, isActor, isStructure, isUnit, isWorld, techsOf, typeOf } from './cards';
import { check } from './errors';
import { GALAXY } from './scenario';
import type { Card, Klass, Location, LogEntry, PlayerId, Row, Star, State } from './types';

export function card(state: State, uid: string): Card {
  const c = state.cards[uid];
  if (!c) throw new Error(`unknown card ${uid}`);
  return c;
}

export function locate(state: State, uid: string): Location {
  for (const [player, home] of Object.entries(state.homes)) {
    for (const zone of ['hand', 'reserve', 'discard', 'history'] as const) {
      if (home[zone]?.includes(uid)) return { zone, player };
    }
    for (const zone of ['factory', 'laboratory'] as const) {
      // a Plus Pile card lies below its pile, see [[PlusPile]] 3
      const pile = home[zone].findIndex((p) => p.cards.includes(uid) || p.marker === uid);
      if (pile >= 0) return { zone, player, pile };
    }
  }
  for (const star of Object.values(state.stars)) {
    for (const row of ['units', 'structures'] as const) {
      const index = star[row].indexOf(uid);
      if (index >= 0) return { zone: 'slot', star: star.id, row, index };
    }
    if (star.world === uid) return { zone: 'world', star: star.id };
  }
  throw new Error(`card ${uid} is nowhere`);
}

/** On the [[Field]]: in a Slot of a Star or in its [[World slot]], see [[Star]] 4 */
export const onField = (loc: Location): loc is Extract<Location, { zone: 'slot' | 'world' }> => loc.zone === 'slot' || loc.zone === 'world';

/** Star the card is in, its World too, or null when it is not on the [[Field]] */
export function starOf(state: State, uid: string): string | null {
  const loc = locate(state, uid);
  return onField(loc) ? loc.star : null;
}

export function remove(state: State, uid: string): Location {
  const loc = locate(state, uid);
  if (loc.zone === 'world') {
    state.stars[loc.star].world = null;
  } else if (loc.zone === 'slot') {
    state.stars[loc.star][loc.row][loc.index] = null;
  } else if (loc.zone === 'factory' || loc.zone === 'laboratory') {
    const cards = state.homes[loc.player][loc.zone][loc.pile].cards;
    cards.splice(cards.indexOf(uid), 1);
  } else {
    const cards = state.homes[loc.player][loc.zone];
    cards.splice(cards.indexOf(uid), 1);
  }
  return loc;
}

/** Put a card on top of a pile or into a free slot */
export function place(state: State, uid: string, to: Location): void {
  if (to.zone === 'world') {
    check(typeOf(card(state, uid)) === 'Colony', 'the World slot takes only a Colony, see [[Star]] 4');
    check(state.stars[to.star].world === null, `the World slot at ${to.star} is taken`);
    state.stars[to.star].world = uid;
  } else if (to.zone === 'slot') {
    const slots = state.stars[to.star][to.row];
    if (slots[to.index] === undefined) throw new Error(`no slot ${to.index} at ${to.star}`);
    if (slots[to.index] !== null) throw new Error(`slot ${to.index} at ${to.star} is taken`);
    slots[to.index] = uid;
  } else if (to.zone === 'factory' || to.zone === 'laboratory') {
    state.homes[to.player][to.zone][to.pile].cards.push(uid);
  } else {
    state.homes[to.player][to.zone].push(uid);
  }
}

export function moveCard(state: State, uid: string, to: Location): void {
  remove(state, uid);
  place(state, uid, to);
}

export const rowFor = (c: Card): Row => (isUnit(c) ? 'units' : 'structures');

export function freeSlot(star: Star, row: Row, preferred?: number): number {
  if (preferred !== undefined) return star[row][preferred] === null ? preferred : -1;
  return star[row].indexOf(null);
}

export const freeSlots = (star: Star, row: Row) => star[row].filter((s) => s === null).length;

export const cardsIn = (state: State, star: string): Card[] =>
  [...state.stars[star].units, ...state.stars[star].structures]
    .filter((uid): uid is string => uid !== null)
    .map((uid) => state.cards[uid]);

/** A card is overlapped when the next lower slot of its row holds a card, see [[Slot]] */
export function isOverlapped(state: State, uid: string): boolean {
  const loc = locate(state, uid);
  if (loc.zone !== 'slot') return false;
  return state.stars[loc.star][loc.row][loc.index + 1] != null;
}

/** The [[Control]] level a card gives: 0 none, 1 Structure, 2 Actor; Enabled or Hidden cards count, a face-up Tool gives none */
export function controlOf(c: Card): number {
  if (c.face === 'damaged') return 0;
  // a World gives no Control, the one exception of the Galaxy's cards, see [[World]] 5
  if (isWorld(defOf(c))) return 0;
  // a face-up card with [[Envoy]] comes in peace: no Control
  if (c.face === 'front' && techsOf(printedOf(endOf(c))).includes('Envoy')) return 0;
  return actsAsActor(c) ? 2 : isStructure(c) ? 1 : 0;
}

/** [[Control]] level of a player in a Star, an own Colony in the World slot counts too */
export function controlLevel(state: State, star: string, player: PlayerId): number {
  let level = 0;
  for (const c of fieldCardsIn(state, star)) if (c.owner === player) level = Math.max(level, controlOf(c));
  return level;
}

/** The [[Faction]]s that hold Control: the players and the [[Galaxy]], a Faction by every rule, see [[Galaxy]] 1 */
export const factions = (state: State): PlayerId[] => [...state.players.map((p) => p.id), GALAXY];

/** A card coming into a [[Disputed]] Star would take it: its Control beats the tie, see [[Takeoff]] 2 */
export function wouldTake(state: State, star: string, c: Card): boolean {
  if (!isDisputed(state, star)) return false;
  const top = Math.max(...factions(state).map((p) => controlLevel(state, star, p)));
  return controlOf(c) > top;
}

/** Star [[ControlledBy]]: strictly the highest Control, null when nobody or [[Disputed]] */
export function controller(state: State, star: string): PlayerId | null {
  let best: PlayerId | null = null;
  let bestLevel = 0;
  let tie = false;
  for (const p of factions(state)) {
    const level = controlLevel(state, star, p);
    if (level > bestLevel) {
      best = p;
      bestLevel = level;
      tie = false;
    } else if (level === bestLevel && level > 0) tie = true;
  }
  return tie ? null : best;
}

export function isDisputed(state: State, star: string): boolean {
  const levels = factions(state).map((p) => controlLevel(state, star, p));
  const top = Math.max(...levels);
  return top > 0 && levels.filter((l) => l === top).length > 1;
}

/** Star [[ActiveFor]]: [[ControlledBy]] the player or [[Disputed]] with the player among the tied */
export function isStarActiveFor(state: State, star: string, player: PlayerId): boolean {
  if (controller(state, star) === player) return true;
  if (!isDisputed(state, star)) return false;
  const top = Math.max(...factions(state).map((p) => controlLevel(state, star, p)));
  return controlLevel(state, star, player) === top;
}

/** Card [[ControlledBy]]: a Galaxy card is its Star's controller's, nobody's in a [[Disputed]] Star, see [[World]] 6 */
export function cardController(state: State, uid: string): PlayerId | null {
  const c = card(state, uid);
  if (c.face === 'damaged') return null;
  const star = starOf(state, uid);
  // an Actor stays its owner's, a face-up Tool is captured as a Structure, see [[ControlledBy]] 4
  if (!star || actsAsActor(c)) return c.owner;
  if (isDisputed(state, star)) {
    const levels = factions(state).map((p) => controlLevel(state, star, p));
    const top = Math.max(...levels);
    return controlLevel(state, star, c.owner) === top ? c.owner : null;
  }
  return controller(state, star);
}

/** [[ActiveFor]]: not Damaged, controlled by the player, on the Field or in Hand */
export function isActiveFor(state: State, uid: string, player: PlayerId): boolean {
  const loc = locate(state, uid);
  if (loc.zone === 'hand') return loc.player === player;
  if (!onField(loc)) return false;
  return cardController(state, uid) === player;
}

/** Stars with rival Enabled Military Actors, see [[Pinning]] */
export function pinsFor(state: State, player: PlayerId): Set<string> {
  const pins = new Set<string>();
  for (const star of Object.keys(state.stars)) {
    for (const c of cardsIn(state, star)) {
      if (c.owner !== player && c.face === 'front' && isActor(c) && endOf(c).klass === 'M') pins.add(star);
    }
  }
  return pins;
}

/** The Colony in the [[World slot]] of a Star, which serves like its Structures, see [[Star]] 4, and the cards in its rows */
export const fieldCardsIn = (state: State, star: string): Card[] =>
  [...(state.stars[star].world ? [state.cards[state.stars[star].world!]] : []), ...cardsIn(state, star)];

/** Technologies the cards up in a Star give to the Star's controller */
export function starTechs(state: State, star: string, player: PlayerId): string[] {
  const techs: string[] = [];
  for (const c of fieldCardsIn(state, star)) {
    if (c.face !== 'front' || cardController(state, c.uid) !== player) continue;
    const e = endOf(c);
    techs.push(...techsOf(e.primary));
    // an overlapped card loses its Secondary and Tertiary, see [[Slot]] 5
    if (!isOverlapped(state, c.uid)) techs.push(...techsOf([...e.secondary, ...(e.tertiary ?? [])]));
  }
  return techs;
}

/** The Stars a face-up card with [[Jamming]] holds against the player: its controller is a rival, see [[Jamming]] 2 */
export function jammedFor(state: State, player: PlayerId): Set<string> {
  const out = new Set<string>();
  for (const star of Object.keys(state.stars)) {
    if (state.players.some((p) => p.id !== player && starTechs(state, star, p.id).includes('Jamming'))) out.add(star);
  }
  return out;
}

/**
 * [[Wild]]: no card in the World slot, see [[Wild]] 2; a game without the [[Galaxy]]'s Home plays the old reading,
 * no Structure in the Star either, see [[EngineGaps]] 10
 */
export const isWild = (state: State, star: string): boolean =>
  !state.stars[star].world && (!!state.homes[GALAXY] || state.stars[star].structures.every((u) => u === null));

/** A **Galaxy Star**: a [[Wild]] Star or a **Stronghold**, a Star the Galaxy controls, see [[Galaxy]] 8 */
export const isGalaxyStar = (state: State, star: string): boolean => isWild(state, star) || controller(state, star) === GALAXY;

export const opponentOf = (state: State, player: PlayerId): PlayerId =>
  state.players.find((p) => p.id !== player)!.id;

export interface LogOptions {
  player?: PlayerId;
  /** the number of the play, else the next one of the Turn; 0 starts the Turn */
  play?: number;
  round?: number;
  lines?: string[];
  seen?: LogEntry['seen'];
  klass?: Klass | null;
}

/** A record in [[Notation]], under the next play number of the Turn unless `play` is given */
export function log(state: State, text: string, o: LogOptions = {}): LogEntry {
  const play = o.play ?? (state.turn.line = (state.turn.line ?? state.turn.played) + 1);
  const e: LogEntry = { turn: state.turn.number, play, player: o.player ?? state.turn.player, text };
  if (o.round) e.round = o.round;
  if (o.lines?.length) e.lines = o.lines;
  if (o.seen) e.seen = o.seen;
  if (o.klass) e.klass = o.klass;
  state.log.push(e);
  return e;
}

/** Name of a card for the public log: Hidden and unknown cards are not named */
export function publicName(state: State, uid: string): string {
  const c = card(state, uid);
  return c.face === 'hidden' ? 'a hidden card' : c.def;
}
