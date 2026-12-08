// Table moves: anything a player could do by hand, for what the engine doesn't cover yet.
// Every one is logged, so both players see it.
import { card, moveCard } from './board';
import { starCapacity } from './boost';
import { check } from './errors';
import { bareNote, markOf, noteAt, placeNote, tileNote, tileSpec } from './notation';
import { lit, record } from './record';
import type { ManualOp, PlayerId, State } from './types';

export function manual(state: State, player: PlayerId, op: ManualOp): void {
  const table = (text: string) => record(state, player, lit(`Table: ${text}`));
  switch (op.op) {
    case 'moveCard': {
      const from = noteAt(state, op.card, player, null);
      moveCard(state, op.card, op.to);
      table(`${from} -> ${placeNote(state, op.to, player)}`);
      return;
    }
    case 'setFace': {
      const before = noteAt(state, op.card, player, null);
      card(state, op.card).face = op.face;
      table(`${before} => ${bareNote(state, op.card, player, null)}`);
      return;
    }
    case 'setEnd': {
      const before = noteAt(state, op.card, player, null);
      card(state, op.card).end = op.end;
      table(`${before} => ${bareNote(state, op.card, player, null)}`);
      return;
    }
    case 'revealTile': {
      const tile = state.spaces[op.id];
      check(tile, 'only a Sector is revealed: a Star is an open tile');
      tile.revealed = true;
      table(`${tileNote(op.id)} => ${tileSpec(state, op.id)}`);
      return;
    }
    case 'energy': {
      const home = state.homes[op.player];
      check(home && home.energy + op.delta >= 0, 'Energy can not be negative');
      home.energy += op.delta;
      const whose = op.player === player ? '' : `${markOf(state, op.player)} `;
      table(`${whose}${op.delta > 0 ? '+' : '-'}${Math.abs(op.delta)}e`);
      return;
    }
    case 'goods': {
      // by hand, as the Energy, within the Star Capacity: more would be lost, see [[Goods]] 6.2
      const star = state.stars[op.star];
      check(star, 'Goods lie in a Star');
      const n = (star.goods ?? 0) + op.delta;
      check(n >= 0, 'Goods can not be negative');
      check(op.delta < 0 || n <= starCapacity(state, op.star), `S${op.star} holds ${starCapacity(state, op.star)} Goods: its Star Capacity`);
      star.goods = (star.goods ?? 0) + op.delta;
      table(`${tileNote(op.star)} ${op.delta > 0 ? '+' : '-'}${Math.abs(op.delta)}g`);
      return;
    }
  }
}
