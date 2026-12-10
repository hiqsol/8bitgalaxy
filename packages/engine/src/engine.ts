// The only entry point that changes a game: apply(state, player, move).
import { conquer, contact, performAction, pickTile } from './actions';
import { place } from './galaxy';
import { dropExcessGoods } from './boost';
import { combatAdd, combatDamage, combatDestroy, combatPass, combatRetreat } from './combat';
import { check, RuleError } from './errors';
import { counter, discard, immediate } from './immediate';
import { intercept } from './intercept';
import { manual } from './manual';
import { concede, endTurn, reveal, takeoff } from './turn';
import type { Move, PlayerId, Snapshot, State } from './types';

export type Result = { ok: true; state: State } | { ok: false; error: string };

/** Moves that reveal nothing and draw nothing can be taken back in the same Turn */
function undoable(move: Move): boolean {
  if (move.type === 'takeoff' || move.type === 'manual') return true;
  return move.type === 'action' && move.action.kind !== 'explore' && move.action.kind !== 'attack' && move.action.kind !== 'contact';
}

function dispatch(state: State, player: PlayerId, move: Move): void {
  switch (move.type) {
    case 'takeoff':
      return takeoff(state, player, move);
    case 'action':
      return performAction(state, player, move.action);
    case 'combatAdd':
      return combatAdd(state, player, move);
    case 'combatPass':
      return combatPass(state, player);
    case 'combatRetreat':
      return combatRetreat(state, player);
    case 'combatDamage':
      return combatDamage(state, player, move.cards);
    case 'combatDestroy':
      return combatDestroy(state, player, move.cards);
    case 'immediate':
      return immediate(state, player, move);
    case 'discard':
      return discard(state, player, move.card);
    case 'pickTile':
      return pickTile(state, player, move.lay, move.action);
    case 'intercept':
      return intercept(state, player, move.cards);
    case 'contact':
      return contact(state, player, move.go, move.action);
    case 'conquest':
      return conquer(state, player, move.end);
    case 'galaxy':
      return place(state, player, move.card, move.end, move.star);
    case 'counter':
      return counter(state, player, move);
    case 'reveal':
      return reveal(state, player, move.card);
    case 'endTurn':
      return endTurn(state, player, move.restore);
    case 'manual':
      return manual(state, player, move.op);
    case 'concede':
      return concede(state, player);
    default:
      throw new RuleError(`unknown move ${(move as Move).type}`);
  }
}

const snapshot = ({ undo: _, redo: __, ...rest }: State): Snapshot => structuredClone(rest);

/** Apply a move of a player: a new state, or the rule it breaks; the given state is not changed */
export function apply(state: State, player: PlayerId, move: Move): Result {
  try {
    check(state.players.some((p) => p.id === player), 'not a player of this game');
    // a pending choice holds the game until it is made, see [[Disrupt]]
    const pending = state.pending;
    if (pending && move.type !== 'concede') {
      const who = state.players.find((p) => p.id === pending.player)!.name;
      const answer = { tile: 'pickTile', intercept: 'intercept', world: 'contact', conquest: 'conquest', galaxy: 'galaxy', discard: 'discard', counter: 'counter' }[pending.kind];
      const what = { tile: 'pick a Tile', intercept: 'intercept or let the cards stay', world: 'pay the Contact or stop', conquest: 'choose the End of the World', galaxy: 'place the Galaxy cards', discard: 'discard a card', counter: `answer the ${pending.kind === 'counter' ? pending.tech : ''}` }[pending.kind];
      check(move.type === answer && player === pending.player, `waiting for ${who} to ${what}`);
    }
    // a saved game of an older version has no redo stack
    const redo = state.redo ?? [];
    if (move.type === 'undo') {
      check(state.turn.player === player && state.undo.length > 0, 'nothing to undo');
      const prev = structuredClone(state.undo[state.undo.length - 1]);
      return { ok: true, state: { ...prev, undo: structuredClone(state.undo.slice(0, -1)), redo: [...structuredClone(redo), snapshot(state)] } };
    }
    if (move.type === 'redo') {
      check(state.turn.player === player && redo.length > 0, 'nothing to redo');
      const next = structuredClone(redo[redo.length - 1]);
      return { ok: true, state: { ...next, undo: [...structuredClone(state.undo), snapshot(state)], redo: structuredClone(redo.slice(0, -1)) } };
    }
    const next = structuredClone(state);
    dispatch(next, player, move);
    dropExcessGoods(next);
    if (undoable(move)) next.undo.push(snapshot(state));
    else next.undo = [];
    // a new move drops what was undone
    next.redo = [];
    return { ok: true, state: next };
  } catch (e) {
    if (e instanceof RuleError) return { ok: false, error: e.message };
    return { ok: false, error: `engine error: ${(e as Error).message}` };
  }
}

/** The rule a move would break, or null */
export function validate(state: State, player: PlayerId, move: Move): string | null {
  const res = apply(state, player, move);
  return res.ok ? null : res.error;
}
