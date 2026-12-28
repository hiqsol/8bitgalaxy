// The [[Galaxy]]: its Home of piles, its draws, the rival's placing, the gate of [[Galaxy]] 5, the wakes of the [[GalaxyDuel|Galaxy Duel]].
import { performAction } from './actions';
import { card, freeSlot, isGalaxyStar, moveCard, opponentOf, rowFor } from './board';
import { cardDef, endOf, galaxyKind, galaxyReserveDefs, isWorld } from './cards';
import { check } from './errors';
import { cardName } from './notation';
import { lit, record } from './record';
import { shuffle } from './rng';
import { GALAXY } from './scenario';
import { together } from './tech';
import type { EndName, Home, PlayerId, State } from './types';

export const galaxyHome = (state: State): Home => state.homes[GALAXY];

/**
 * The Galaxy's Home, see [[Galaxy]] 3: the cards of the Scenario in the Galaxy Reserve, shuffled on a stream of its own so the
 * Faction decks deal as before; its Hand is the place beside a Star, its one Factory pile the [[GalaxyScrap]]
 */
export function setupGalaxy(state: State): void {
  const defs = galaxyReserveDefs(state.scenario);
  const stream = { rng: (state.rng ^ 0x6a09e667) | 0 } as State;
  const numbers = shuffle(
    stream,
    defs.map((_, i) => i + 1),
  );
  const uids = defs.map((d, i) => {
    const uid = `g${String(numbers[i]).padStart(2, '0')}`;
    state.cards[uid] = { uid, def: d.id, owner: GALAXY, end: 'strong', face: 'front' };
    return uid;
  });
  state.homes[GALAXY] = { hand: [], reserve: shuffle(stream, uids), discard: [], history: [], factory: [{ cards: [] }], laboratory: [], energy: 0 };
  state.galaxy = {};
}

/** The rival, who plays the Galaxy: the next player in Turn order after the Turn player, see [[Galaxy]] 4 */
export const rivalOf = (state: State): PlayerId => opponentOf(state, state.turn.player);

/** The top card of the Galaxy Reserve, the Galaxy Discard shuffled in when it runs out; null when both are empty */
function drawOne(state: State): string | null {
  const home = galaxyHome(state);
  if (!home.reserve.length) {
    if (!home.discard.length) return null;
    home.reserve = shuffle(state, home.discard.splice(0));
  }
  return home.reserve.pop()!;
}

/** Up to n cards of the Galaxy Reserve, see [[GalaxyDuel]] 3 */
export function drawGalaxy(state: State, n: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const uid = drawOne(state);
    if (!uid) break;
    // a drawn card lies beside the Star, in the Galaxy's Hand, until the rival plays it
    galaxyHome(state).hand.push(uid);
    out.push(uid);
  }
  return out;
}

/** A Galaxy card first shown meets the gate: all Factions together meet its [[Prerequisites]], see [[Galaxy]] 5 */
export const gateMet = (state: State, uid: string): boolean => together(state, cardDef(card(state, uid).def).prerequisites);

const toDiscard = (state: State, uid: string) => moveCard(state, uid, { zone: 'discard', player: GALAXY });

/**
 * An Action that opens a [[World]] draws until one that is met, see [[World]] 4.1: the others lie aside and go to the Galaxy Discard
 * when the draw ends, so a draw sees each card once; none met when the Reserve and the Discard run out
 */
export function drawWorld(state: State): { world: string | null; unmet: string[] } {
  const home = galaxyHome(state);
  const aside: string[] = [];
  let world: string | null = null;
  for (let left = home.reserve.length + home.discard.length; left > 0; left--) {
    const uid = drawOne(state);
    if (!uid) break;
    if (isWorld(cardDef(card(state, uid).def)) && gateMet(state, uid)) {
      world = uid;
      break;
    }
    aside.push(uid);
    home.hand.push(uid);
  }
  // the aside ones lay beside the Star, in the Galaxy's Hand, while the draw went on
  for (const uid of aside) toDiscard(state, uid);
  if (world) home.hand.push(world);
  return { world, unmet: aside.map((uid) => cardName(card(state, uid).def)) };
}

/**
 * The rival plays the drawn cards, see [[GalaxyDuel]] 4: the game waits for it, a move a card, see `place`. `by` is the
 * player whose play woke the Galaxy, `open` the Star it just opened; `near` the Stars named first.
 * No card drawn, nothing waits
 */
export function askRival(state: State, cards: string[], near: string[], by: PlayerId, open?: string): void {
  if (!cards.length) return;
  state.pending = { kind: 'galaxy', player: rivalOf(state), by, cards, near, ...(open ? { open } : {}) };
}

/** The line of a draw for the rival to play: `Galaxy: draws 2` */
export const drawsLine = (n: number): string => (n ? `Galaxy: draws ${n}` : 'Galaxy: none to draw');

/** The Galaxy Stars a drawn card may go into with an End: a free Slot of its Role, a World an empty World slot; none unmet, see [[GalaxyDuel]] 4, 5 */
export function galaxyPlaces(state: State, uid: string): string[] {
  if (!gateMet(state, uid)) return [];
  const c = card(state, uid);
  const world = isWorld(cardDef(c.def));
  // the Star just opened takes the cards its World woke
  const open = state.pending?.kind === 'galaxy' ? state.pending.open : undefined;
  const fits = (s: string) => (world ? !state.stars[s].world && !state.stars[s].home : freeSlot(state.stars[s], rowFor(c)) >= 0);
  return Object.keys(state.stars).filter((s) => (s === open || isGalaxyStar(state, s)) && fits(s));
}

/** The note of a placing: `A2m -> S12u1`, `W2c -> S12w`, `A4m -> GalaxyDiscard` */
export function galaxyNote(state: State, uid: string, end: EndName, star?: string): string {
  const name = cardName(card(state, uid).def, end);
  if (!star) return `${name} -> GalaxyDiscard`;
  const c = card(state, uid);
  if (state.stars[star].world === uid) return `${name} -> S${star}w`;
  const row = rowFor(c);
  return `${name} -> S${star}${row === 'units' ? 'u' : 's'}${state.stars[star][row].indexOf(uid) + 1}`;
}

/**
 * The rival places one drawn card face up on the End it chooses into a Galaxy Star, or, none given, to the Galaxy
 * Discard, see [[GalaxyDuel]] 4. ASSUMPTION: face up, the engine plays no Hidden Galaxy card yet, see [[EngineGaps]] 10.
 * When the last one is placed an Attack that waits goes on: `Galaxy: A2m -> S12u1`
 */
export function place(state: State, player: PlayerId, uid: string, end: EndName, star?: string): void {
  const p = state.pending;
  check(p?.kind === 'galaxy' && p.player === player, 'no Galaxy card waits to be placed');
  check(p.cards.includes(uid) && galaxyHome(state).hand.includes(uid), 'place a Galaxy card drawn');
  check(end === 'strong' || end === 'weak', 'choose the Strong or the Weak End');
  const c = card(state, uid);
  if (star) {
    check(!!state.stars[star], `no Star ${star}`);
    check(gateMet(state, uid), `${cardName(c.def, end)} is unmet, see Galaxy#5: it goes to the Galaxy Discard`);
    check(galaxyPlaces(state, uid).includes(star), `S${star} is no Galaxy Star with room for ${cardName(c.def, end)}`);
    c.end = end;
    c.face = 'front';
    if (isWorld(cardDef(c.def))) moveCard(state, uid, { zone: 'world', star });
    else moveCard(state, uid, { zone: 'slot', star, row: rowFor(c), index: freeSlot(state.stars[star], rowFor(c)) });
  } else toDiscard(state, uid);
  record(state, player, lit(`Galaxy: ${galaxyNote(state, uid, end, star)}`));
  p.cards = p.cards.filter((u) => u !== uid);
  if (p.cards.length) return;
  // the last one placed: the Attack on the Stronghold goes on, it reads this pending
  if (p.decl) {
    performAction(state, p.by, p.decl);
    if (state.pending === p) state.pending = null;
  } else state.pending = null;
}

/**
 * The Galaxy **wakes**: the rival draws n cards to play near the Stars given, `open` the one just opened, see
 * [[GalaxyDuel]] 3; the line `Galaxy: draws 1`, none in a [[Duel]], where it sleeps
 */
export function wake(state: State, n: number, near: string[], by: PlayerId, open?: string): string | null {
  if (state.scenario !== 'galaxy') return null;
  const drawn = drawGalaxy(state, n);
  askRival(state, drawn, near, by, open);
  return drawsLine(drawn.length);
}

/** An opened World goes into the World slot with the End chosen up, see [[World]] 4.3 */
export function layWorld(state: State, uid: string, star: string, end: EndName): void {
  const c = card(state, uid);
  c.end = end;
  c.face = 'front';
  moveCard(state, uid, { zone: 'world', star });
}

/** A Destroyed or upgraded Galaxy card leaves the Field for the [[GalaxyScrap]], face up: the pile as written */
export function toScrap(state: State, uid: string): string {
  const c = card(state, uid);
  c.face = 'front';
  c.end = 'strong';
  delete c.known;
  moveCard(state, uid, { zone: 'factory', player: GALAXY, pile: 0 });
  return 'GalaxyScrap';
}

/** The cards an opened World wakes: as many as the Level of its End, see [[GalaxyDuel]] 3.1 */
export const guestsOf = (state: State, uid: string, end: EndName): number => endOf(card(state, uid), end).level;

/** An [[Event]] card: a Galaxy Ship that names what happens */
export const isEvent = (def: string) => galaxyKind(def) === 'E';

/** An [[Objective]] card: a Galaxy Base that names a task */
export const isObjective = (def: string) => galaxyKind(def) === 'O';
