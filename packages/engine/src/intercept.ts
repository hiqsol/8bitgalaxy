// [[Intercept]]: the controller of a Star fights the rival cards that come into it, right after the Action.
import { card, cardsIn, controller } from './board';
import { endOf, printedOf, techsOf } from './cards';
import { check } from './errors';
import { groupNote } from './notation';
import { cat, lit, record, two } from './record';
import { GALAXY } from './scenario';
import type { PlayerId, State } from './types';

/** Who controls each Star and the player's cards in its Slots, `star:uid`, before an Action */
export interface Before {
  controllers: Record<string, PlayerId | null>;
  cards: Set<string>;
}

export function before(state: State, player: PlayerId): Before {
  const controllers: Record<string, PlayerId | null> = {};
  const cards = new Set<string>();
  for (const star of Object.keys(state.stars)) {
    controllers[star] = controller(state, star);
    for (const c of cardsIn(state, star)) if (c.owner === player) cards.add(`${star}:${c.uid}`);
  }
  return { controllers, cards };
}

/** A face-up card with [[Envoy]] comes in peace: it can't be selected in an Intercept */
const envoy = (state: State, uid: string) => {
  const c = card(state, uid);
  return c.face === 'front' && techsOf(printedOf(endOf(c))).includes('Envoy');
};

/**
 * After an Action: the player's cards that came into the Slots of a Star a rival controlled before, not by a Combat;
 * that rival may intercept them, see [[Intercept]] 2. With [[Envoy]] in the Action none can be selected, see [[Envoy]] 3
 */
export function offerIntercept(state: State, player: PlayerId, was: Before, peaceful: boolean): void {
  // a wake of the Galaxy waits first, see [[GalaxyDuel]] 3
  if (peaceful || state.winner || state.pending?.kind === 'galaxy') return;
  for (const star of Object.keys(state.stars)) {
    const rival = was.controllers[star];
    // the Galaxy starts no Action: it never intercepts, see [[GalaxyDuel]] Notes 1
    if (!rival || rival === player || rival === GALAXY) continue;
    const came = cardsIn(state, star)
      .filter((c) => c.owner === player && !was.cards.has(`${star}:${c.uid}`) && c.face !== 'damaged' && !envoy(state, c.uid))
      .map((c) => c.uid);
    if (!came.length) continue;
    state.pending = { kind: 'intercept', player: rival, by: player, star, cards: came };
    return;
  }
}

/**
 * The controller before intercepts the cards it selects of those that came in: a Combat in that Star, it is the
 * Attacker, they defend, no Starter; none selected lets them stay, see [[Intercept]] 2.1-2.3:
 * `Intercept: S12[S2m@u3]`, `Intercept: none`
 */
export function intercept(state: State, player: PlayerId, cards: string[]): void {
  const p = state.pending;
  check(p?.kind === 'intercept' && p.player === player, 'nothing to intercept');
  check(cards.every((uid) => p.cards.includes(uid)), `intercept only the cards that came into S${p.star}`);
  check(new Set(cards).size === cards.length, 'select a card once');
  state.pending = null;
  if (!cards.length) {
    record(state, player, lit('Intercept: none'));
    return;
  }
  const e = record(state, player, cat('Intercept: ', two(player, (sees) => groupNote(state, p.star, cards, player, sees))));
  state.combat = {
    attacker: player,
    defender: p.by,
    source: p.star,
    target: p.star,
    starter: '',
    entries: cards.map((uid) => ({ card: uid, side: p.by, mode: 'direct' as const, end: card(state, uid).end, secret: card(state, uid).face === 'hidden', boost: 0 })),
    // the Defender adds or passes first, see [[Combat]] 3
    toAct: p.by,
    passes: 0,
    phase: 'commit',
    lines: 0,
    play: e.play,
  };
}
