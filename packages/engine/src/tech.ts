// [[TechLevel|Tech level]]: the cards a player shows for [[Prerequisites]] and [[Singularity]].
import { card, cardController } from './board';
import { endOf, printedOf, techsOf } from './cards';
import { noteAt } from './notation';
import { shuffle } from './rng';
import type { EndName, Klass, PlayerId, State } from './types';

/** A Class at a Level or higher: a [[Prerequisites]] pair, a [[Crown]] of [[Singularity]] */
export interface Need {
  klass: Klass;
  level: number;
}

/** A card a player can show, the Ends it may show, known when the rivals see it already */
interface Showable {
  uid: string;
  ends: EndName[];
  known: boolean;
}

/** A card shown for one Need, on one End */
export interface Shown {
  uid: string;
  end: EndName;
  need: Need;
}

/**
 * The cards a player can show, see [[TechLevel]] 2: Active on the Field, the [[World]] of a
 * controlled Star too, and own Hand, Discard, Reserve and History; not Laboratory or Factory
 */
function showable(state: State, player: PlayerId): Showable[] {
  const out: Showable[] = [];
  const home = state.homes[player];
  // a card in Home has no End in use: it shows one of the two, see [[Level]] 4
  for (const zone of ['discard', 'history', 'hand', 'reserve'] as const) {
    for (const uid of home[zone]) out.push({ uid, ends: ['strong', 'weak'], known: zone === 'discard' || zone === 'history' });
  }
  for (const star of Object.values(state.stars)) {
    // cardController leaves out a Damaged card, takes a captured rival Structure, see [[ControlledBy]] 4
    // the Colony in the World slot too, a World of the Galaxy by the Star's controller, see [[World]] 6
    for (const uid of [star.world, ...star.units, ...star.structures]) {
      if (uid && cardController(state, uid) === player) out.push({ uid, ends: [card(state, uid).end], known: card(state, uid).face === 'front' });
    }
  }
  return out;
}

/** An End with [[UnifiedTheory]] provides its Level in any Class for [[Prerequisites]], see [[UnifiedTheory]] 2-3 */
const unifies = (e: ReturnType<typeof endOf>) => techsOf(printedOf(e)).includes('UnifiedTheory');

/** A separate card for each Need, one End each, see [[TechLevel]] 6 */
function match(needs: Need[], cards: Showable[], state: State, prerequisites: boolean): Shown[] | null {
  const used = new Set<string>();
  const picks: Shown[] = [];
  const assign = (i: number): boolean => {
    if (i === needs.length) return true;
    for (const c of cards) {
      if (used.has(c.uid)) continue;
      for (const end of c.ends) {
        const e = endOf(card(state, c.uid), end);
        if ((e.klass !== needs[i].klass && !(prerequisites && unifies(e))) || e.level < needs[i].level) continue;
        used.add(c.uid);
        picks.push({ uid: c.uid, end, need: needs[i] });
        if (assign(i + 1)) return true;
        picks.pop();
        used.delete(c.uid);
      }
    }
    return false;
  };
  return assign(0) ? picks : null;
}

/**
 * The cards a player shows to meet the Needs, null when the Tech level doesn't: the ones the rivals know first;
 * `prerequisites` lets [[UnifiedTheory]] count, never for [[Singularity]]
 */
export function showFor(state: State, player: PlayerId, needs: Need[], prerequisites = false): Shown[] | null {
  const cards = showable(state, player);
  const known = cards.filter((c) => c.known);
  return match(needs, known, state, prerequisites) ?? match(needs, [...known, ...cards.filter((c) => !c.known)], state, prerequisites);
}

/**
 * Show the cards to all, see [[TechLevel]] 2-3: a Hidden one is revealed, the Reserve is
 * shuffled after a card is shown from it. The cards as written before: `C2s@S21s1:*2s`
 */
export function show(state: State, player: PlayerId, shown: Shown[]): string {
  const notes = shown.map((s) => {
    const c = card(state, s.uid);
    if (c.face === 'hidden') c.face = 'front';
    return noteAt(state, s.uid, player, player, { end: s.end, gives: `*${s.need.level}${s.need.klass.toLowerCase()}` });
  });
  const reserve = state.homes[player].reserve;
  if (shown.some((s) => reserve.includes(s.uid))) shuffle(state, reserve);
  return notes.join(',');
}

/**
 * All [[Faction]]s together meet the Needs, the gate of a Galaxy card, see [[Galaxy]] 7.2: every face-up card on the
 * Field by its End up and the cards the players show. ASSUMPTION: the players show what all see already, their Discard
 * and History, never Hand or Reserve, so the gate asks nobody
 */
export function together(state: State, needs: Need[]): boolean {
  if (!needs.length) return true;
  const cards: Showable[] = [];
  for (const star of Object.values(state.stars)) {
    for (const uid of [star.world, ...star.units, ...star.structures]) {
      if (uid && card(state, uid).face === 'front') cards.push({ uid, ends: [card(state, uid).end], known: true });
    }
  }
  for (const p of state.players) {
    for (const uid of [...state.homes[p.id].discard, ...state.homes[p.id].history]) cards.push({ uid, ends: ['strong', 'weak'], known: true });
  }
  return !!match(needs, cards, state, true);
}
