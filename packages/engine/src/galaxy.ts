// The [[Galaxy]]: its Home of piles, its draws, the rival's placing, the gate of [[Galaxy]] 7.2, the wakes.
import { card, controller, freeSlot, isGalaxyStar, locate, moveCard, opponentOf, rowFor } from './board';
import { cardDef, endOf, galaxyKind, galaxyReserveDefs, isWorld } from './cards';
import { cardName } from './notation';
import { shuffle } from './rng';
import { GALAXY } from './scenario';
import { together } from './tech';
import type { EndName, Home, PlayerId, State } from './types';

/** A game with the Galaxy's Home plays the Galaxy of the rules; an older save plays the old conquest, see [[EngineGaps]] 10 */
export const hasGalaxy = (state: State): boolean => !!state.homes[GALAXY];

export const galaxyHome = (state: State): Home => state.homes[GALAXY];

/**
 * The Galaxy's Home, see [[Galaxy]] 3: every Galaxy card in the Galaxy Reserve, shuffled on a stream of its own so the
 * Faction decks deal as before; its Hand is the place beside a Star, its one Factory pile the [[GalaxyScrap]]
 */
export function setupGalaxy(state: State): void {
  const defs = galaxyReserveDefs();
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

/** Up to n cards of the Galaxy Reserve, see [[Galaxy]] 5 */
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

/** A Galaxy card first shown meets the gate: all Factions together meet its [[Prerequisites]], see [[Galaxy]] 7.2 */
export const gateMet = (state: State, uid: string): boolean => together(state, cardDef(card(state, uid).def).prerequisites);

const toDiscard = (state: State, uid: string) => moveCard(state, uid, { zone: 'discard', player: GALAXY });

/**
 * A conquest draws until a [[World]] that is met, see [[Galaxy]] 6.1: the others lie aside and go to the Galaxy Discard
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
 * The rival plays the drawn cards, see [[Galaxy]] 7.1. ASSUMPTION: the engine plays the rival's choices, the client asks
 * none: each card face up on its Strong End, into the first free Slot of its Role in the first Galaxy Star of `near`, else
 * of any Galaxy Star in Field order; a [[World]] is never placed; an unmet card or one with no place goes to the Galaxy
 * Discard. The notes: `A2m -> S12u1`, `O4c,W2m->GalaxyDiscard`
 */
export function rivalPlays(state: State, uids: string[], near: string[]): string[] {
  const placed: string[] = [];
  const gone: string[] = [];
  const order = [...near, ...Object.keys(state.stars).filter((s) => !near.includes(s))];
  for (const uid of uids) {
    const c = card(state, uid);
    const name = cardName(c.def);
    const row = rowFor(c);
    const star = isWorld(cardDef(c.def)) || !gateMet(state, uid) ? undefined : order.find((s) => isGalaxyStar(state, s) && freeSlot(state.stars[s], row) >= 0);
    if (!star) {
      if (locate(state, uid).zone !== 'discard') toDiscard(state, uid);
      gone.push(name);
      continue;
    }
    c.end = 'strong';
    c.face = 'front';
    moveCard(state, uid, { zone: 'slot', star, row, index: freeSlot(state.stars[star], row) });
    placed.push(`${name} -> S${star}${row === 'units' ? 'u' : 's'}${state.stars[star][row].indexOf(uid) + 1}`);
  }
  return [...placed, ...(gone.length ? [`${gone.join(',')}->GalaxyDiscard`] : [])];
}

/** The Galaxy **wakes**: the rival draws n cards and plays them near the Stars given, see [[Galaxy]] 5; the line: `Galaxy: A2m -> S12u1` */
export function wake(state: State, n: number, near: string[]): string | null {
  if (!hasGalaxy(state)) return null;
  const drawn = drawGalaxy(state, n);
  if (!drawn.length) return 'Galaxy: none to draw';
  return `Galaxy: ${rivalPlays(state, drawn, near).join(', ')}`;
}

/** The World of a conquest with the End chosen goes into the World slot, see [[Galaxy]] 6.4 */
export function layWorld(state: State, uid: string, star: string, end: EndName): void {
  const c = card(state, uid);
  c.end = end;
  c.face = 'front';
  moveCard(state, uid, { zone: 'world', star });
}

/** The guards of a conquest: as many as the Level of the World's End, see [[Galaxy]] 6.3 */
export const guardsOf = (state: State, uid: string, end: EndName): number => endOf(card(state, uid), end).level;

/** The Galaxy cards that defend a Star it controls, the World too, see [[World]] 6; none when it doesn't */
export function galaxyDefenders(state: State, star: string): string[] {
  if (controller(state, star) !== GALAXY) return [];
  const s = state.stars[star];
  return [s.world, ...s.units, ...s.structures].filter((uid): uid is string => !!uid && card(state, uid).owner === GALAXY && card(state, uid).face !== 'damaged');
}

/** An [[Event]] card: a Galaxy Ship that names what happens */
export const isEvent = (def: string) => galaxyKind(def) === 'E';

/** An [[Objective]] card: a Galaxy Base that names a task */
export const isObjective = (def: string) => galaxyKind(def) === 'O';
