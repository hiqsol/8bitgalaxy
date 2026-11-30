// [[ImmediateAction]]: show a card, get the effect at once; [[Disrupt]] makes the rival discard from Hand,
// the [[DeckBuilding|Draw]] [[Plus]] draws from Reserve to Hand.
import { deplete } from './actions';
import { card, isActiveFor, locate, moveCard, opponentOf } from './board';
import { endOf, isStructure, techsOf } from './cards';
import { plusOf } from './pool';
import { GALAXY } from './scenario';
import { combatLog } from './combat';
import { check } from './errors';
import { bareNote, cardName, cardNote, markOf, noteAt } from './notation';
import { lit, record, type Two } from './record';
import { drawCards } from './turn';
import type { Ability, EndName, Klass, PlayerId, State } from './types';

/** Immediate actions the engine plays: `+1Draw` is the Draw Plus, see [[WorldDeck]] Note 4 */
export const IMMEDIATE = ['Disrupt', 'Draw'];

/** The Immediate actions an End gives: its technologies, `Draw` for a Draw Plus */
function immediatesOf(abilities: Ability[]): string[] {
  const out = techsOf(abilities).filter((t) => IMMEDIATE.includes(t));
  return plusOf(abilities, 'draw') ? [...out, 'Draw'] : out;
}

/** The player whose move the game waits for: a pending choice, the one to act in Combat, the Turn player */
export function actingPlayer(state: State): PlayerId {
  return state.pending?.player ?? (state.combat ? state.combat.toAct : state.turn.player);
}

/** Own Turn at rest, or own move in a Combat the player takes part in */
function activeNow(state: State, player: PlayerId): boolean {
  if (state.winner || state.pending) return false;
  if (state.combat) return state.combat.phase === 'commit' && state.combat.toAct === player;
  return state.turn.player === player;
}

/** Immediate actions a card can be shown for now, with the End for a Hand card */
export function immediateTechs(state: State, player: PlayerId, uid: string, end?: EndName): string[] {
  if (!state.cards[uid] || !activeNow(state, player) || !isActiveFor(state, uid, player)) return [];
  const c = card(state, uid);
  // an own card or the World of a Star the player controls, see [[World]] 6
  if ((c.owner !== player && c.owner !== GALAXY) || c.face === 'damaged') return [];
  if (state.combat?.entries.some((e) => e.card === uid)) return [];
  const hand = locate(state, uid).zone === 'hand';
  // a Depleted Structure can't Deplete again
  if (!hand && isStructure(c) && c.end !== 'strong') return [];
  const e = endOf(c, hand ? (end ?? c.end) : c.end);
  return immediatesOf([...e.primary, ...e.secondary]);
}

/** Hand cards a player may discard: not those committed to a Combat */
export function discardable(state: State, player: PlayerId): string[] {
  const busy = new Set(state.combat?.entries.map((e) => e.card));
  return state.homes[player].hand.filter((uid) => !busy.has(uid));
}

export function immediate(state: State, player: PlayerId, move: { tech: string; card: string; end?: EndName }): void {
  check(!state.winner, 'the game is over');
  check(IMMEDIATE.includes(move.tech), `${move.tech} is not an Immediate action`);
  check(activeNow(state, player), 'an Immediate action is used at your Turn or at your move in a Combat');
  check(state.cards[move.card] && isActiveFor(state, move.card, player), 'show a card from your Hand or one you control on the Field');
  const hand = locate(state, move.card).zone === 'hand';
  check(!hand || move.end, 'name the End the Hand card is shown with');
  check(immediateTechs(state, player, move.card, move.end).includes(move.tech), `the card can't be shown for ${move.tech}`);
  const c = card(state, move.card);
  const shown = hand ? cardNote(state, c, player, null, { place: 'Hand', end: move.end }) : noteAt(state, move.card, player, null);
  const e = endOf(c, hand ? move.end! : c.end);
  const draws = plusOf([...e.primary, ...e.secondary], 'draw');
  if (state.turn.player === player) state.turn.played++;
  // the shown card Depletes at once, see [[ImmediateAction]] 4
  if (hand) moveCard(state, move.card, { zone: 'discard', player });
  else deplete(state, move.card);
  c.face = 'front';
  const where = locate(state, move.card).zone === 'discard' ? 'Discard' : bareNote(state, move.card, player, null);
  const first = lit(`${move.tech}: ${shown} ${where === 'Discard' ? '->' : '=>'} ${where}`);
  if (move.tech === 'Draw') return drawNow(state, player, first, draws, e.klass);
  const rival = state.combat ? (state.combat.attacker === player ? state.combat.defender : state.combat.attacker) : opponentOf(state, player);
  const empty = !discardable(state, rival).length;
  const lines = empty ? [lit(`${markOf(state, rival)} has no card in Hand`)] : [];
  // in a Combat it answers the line before, see [[Notation]] Lines 2.5
  if (state.combat) combatLog(state, player, first, lines, false, e.klass);
  else record(state, player, first, lines, { klass: e.klass });
  // the rival may answer in the Combat
  if (state.combat) state.combat.passes = 0;
  if (!empty) {
    const e = state.log[state.log.length - 1];
    state.pending = { kind: 'discard', player: rival, by: player, play: e.play, round: e.round };
  }
}

/** The Draw Plus: as many cards from Reserve to Hand, Discard shuffled in when it runs out, see [[DeckBuilding]] */
function drawNow(state: State, player: PlayerId, first: Two, n: number, klass: Klass): void {
  const drawn = drawCards(state, player, n);
  const label = drawn.shuffled ? 'Drawn with Shuffle' : 'Drawn';
  const count = drawn.cards.length;
  const lines: Two[] = count
    ? [{ own: `${label}: ${drawn.cards.map((uid) => cardName(card(state, uid).def)).join(',')}`, pub: `${label}: ${count} Unit${count === 1 ? '' : 's'}` }]
    : [lit(`${markOf(state, player)} has no card to draw`)];
  if (state.combat) combatLog(state, player, first, lines, false, klass);
  else record(state, player, first, lines, { klass });
}

/** The rival of a [[Disrupt]] moves a card of own choice from Hand to Discard */
export function discard(state: State, player: PlayerId, uid: string): void {
  const p = state.pending;
  check(p?.kind === 'discard' && p.player === player, 'nothing to discard');
  check(discardable(state, player).includes(uid), 'discard a card from your Hand');
  // the answer shares the number of the Disrupt
  record(state, player, lit(`Discard: ${noteAt(state, uid, player, null)} -> Discard`), [], { play: p.play ?? state.turn.line ?? state.turn.played, round: p.round });
  moveCard(state, uid, { zone: 'discard', player });
  state.pending = null;
}
