// Table moves: anything a player could do by hand, for what the engine doesn't cover yet.
// Every one is logged, so both players see it.
import { card, log, moveCard } from './board';
import { check } from './errors';
import { noteAt, placeNote, publicNote, tileNote, tileSpec } from './notation';
import type { ManualOp, PlayerId, State } from './types';

export function manual(state: State, player: PlayerId, op: ManualOp): void {
  switch (op.op) {
    case 'moveCard': {
      const from = noteAt(state, op.card, player);
      moveCard(state, op.card, op.to);
      log(state, `Table ${from} -> ${placeNote(state, op.to, player)}`, player);
      return;
    }
    case 'setFace': {
      const before = noteAt(state, op.card, player);
      card(state, op.card).face = op.face;
      log(state, `Table ${before} => ${publicNote(state, op.card)}`, player);
      return;
    }
    case 'setEnd': {
      const before = noteAt(state, op.card, player);
      card(state, op.card).end = op.end;
      log(state, `Table ${before} => ${publicNote(state, op.card)}`, player);
      return;
    }
    case 'revealTile': {
      const tile = state.stars[op.id] ?? state.spaces[op.id];
      check(tile, 'unknown tile');
      tile.revealed = true;
      log(state, `Table ${tileNote(op.id)} => ${tileSpec(state, op.id)}`, player);
      return;
    }
    case 'pass':
      check(state.turn.player === player, 'pass at your own Turn');
      state.turn.played++;
      log(state, 'Pass: no legal play', player);
      return;
    case 'energy': {
      const home = state.homes[op.player];
      check(home && home.energy + op.delta >= 0, 'Energy can not be negative');
      home.energy += op.delta;
      const whose = op.player === player ? '' : ` ${state.players.find((p) => p.id === op.player)?.name ?? op.player}`;
      log(state, `Table ${op.delta > 0 ? '+' : '-'}${Math.abs(op.delta)}e${whose}`, player);
      return;
    }
  }
}
