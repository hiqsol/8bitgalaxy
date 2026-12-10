// A [[Wild]] Star's conquest as the engine plays it, the old one: a World deck and an Ancient deck beside the Field, see [[EngineGaps]] 10.
import { moveCard, remove } from './board';
import { cardDef, costOf, worldDeckDefs } from './cards';
import { shuffle } from './rng';
import { ANCIENTS, GALAXY } from './scenario';
import { showFor, type Shown } from './tech';
import type { State } from './types';

/**
 * The World deck, top last, see [[EngineGaps]] 10. It is shuffled when a conquest first draws, which plays
 * the same as a shuffle at setup and keeps older saves and seeded games as they were
 */
export function worldDeck(state: State): string[] {
  return (state.worldDeck ??= shuffle(state, worldDeckDefs().map((d) => d.id)));
}

/**
 * A won conquest puts the World into the World slot: it becomes a card of the Galaxy there, see
 * [[World]] 4; its id stays free of a World that moved out of the Star
 */
export function placeWorld(state: State, star: string, def: string): void {
  let uid = `w${star}`;
  for (let n = 2; state.cards[uid]; n++) uid = `w${star}-${n}`;
  state.cards[uid] = { uid, def, owner: GALAXY, end: 'strong', face: 'front' };
  state.stars[star].world = uid;
}

/**
 * A Destroyed or upgraded Galaxy card leaves the Field for the Galaxy Scrap, face up, see [[GalaxyScrap]] 3; a game
 * without the Galaxy's Home puts a World to the World discard
 */
export function discardWorld(state: State, uid: string): void {
  if (state.homes[GALAXY]) {
    const c = state.cards[uid];
    c.face = 'front';
    c.end = 'strong';
    delete c.known;
    moveCard(state, uid, { zone: 'factory', player: GALAXY, pile: 0 });
    return;
  }
  const def = state.cards[uid].def;
  remove(state, uid);
  delete state.cards[uid];
  toDiscard(state, [def]);
}

function ancients(state: State): { deck: number[]; discard: number[] } {
  if (!state.ancients) state.ancients = { deck: shuffle(state, [...ANCIENTS]), discard: [] };
  return state.ancients;
}

/** A drawn World, the ones drawn before it that the Tech level doesn't meet, the cards shown for it: card definitions */
export interface WorldDraw {
  world: string | null;
  unmet: string[];
  shown: Shown[];
}

/**
 * Draw Worlds until the Attacker's Tech level meets the [[Prerequisites]] of one; the others lie aside
 * and go to the World discard when the draw ends. When the deck runs out the discard is shuffled into
 * a new one, once in a draw: none met when that one runs out too, see [[EngineGaps]] 10.
 * The engine shows what meets the first one it can, the rivals' known cards first
 */
export function drawWorld(state: State, player: string): WorldDraw {
  let deck = worldDeck(state);
  const unmet: string[] = [];
  let world: string | null = null;
  let shown: Shown[] = [];
  let shuffled = false;
  for (;;) {
    if (!deck.length) {
      if (shuffled || !state.worldDiscard?.length) break;
      deck = state.worldDeck = shuffle(state, state.worldDiscard.splice(0));
      shuffled = true;
    }
    const def = deck.pop()!;
    const met = showFor(state, player, cardDef(def).prerequisites, true);
    if (met) {
      world = def;
      shown = met;
      break;
    }
    unmet.push(def);
  }
  toDiscard(state, unmet);
  return { world, unmet, shown };
}

/** Worlds that go away go to the World discard, face up, in the order drawn, see [[EngineGaps]] 10 */
export function toDiscard(state: State, worlds: string[]): void {
  (state.worldDiscard ??= []).push(...worlds);
}

/** As many [[Ancient]]s as the [[Price]] of the World, the discard shuffled in when the deck runs out, see [[EngineGaps]] 10 */
export function drawAncients(state: State, world: string): number[] {
  const a = ancients(state);
  const out: number[] = [];
  for (let n = costOf(cardDef(world)); n > 0; n--) {
    if (!a.deck.length) {
      if (!a.discard.length) break;
      a.deck = shuffle(state, a.discard.splice(0));
    }
    out.push(a.deck.pop()!);
  }
  return out;
}

/** After the Combat, won or lost, see [[EngineGaps]] 10 */
export const discardAncients = (state: State, levels: number[]) => ancients(state).discard.push(...levels);

/** `A1,A3` */
export const ancientsNote = (levels: number[]) => levels.map((l) => `A${l}`).join(',');
