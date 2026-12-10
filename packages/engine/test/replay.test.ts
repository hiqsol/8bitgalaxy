import { describe, expect, it } from 'vitest';
import { apply, createGame, replay, type Move, type RecordedMove, type State } from '../src';

/** a game of takeoffs, undos and turn ends: the moves the engine took and the states after each */
function play(seed: number, tries = 400): { start: State; moves: RecordedMove[]; states: State[] } {
  let r = seed;
  const rand = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff), r / 0x7fffffff);
  const pick = <T>(xs: T[]): T => xs[Math.floor(rand() * xs.length)];
  const start = createGame({ seed, players: [{ name: 'Ann' }, { name: 'Bob' }] });
  const moves: RecordedMove[] = [];
  const states = [start];
  let s = start;
  for (let i = 0; i < tries && !s.winner; i++) {
    const player = s.pending?.player ?? s.combat?.toAct ?? s.turn.player;
    const hand = s.homes[player].hand;
    const roll = rand();
    const move: Move =
      roll < 0.2 || !hand.length
        ? { type: 'endTurn' }
        : roll < 0.3
          ? { type: 'undo' }
          : { type: 'takeoff', card: pick(hand), star: pick(Object.keys(s.stars)), end: pick(['strong', 'weak']) };
    const res = apply(s, player, move);
    if (!res.ok) continue;
    s = res.state;
    moves.push({ player, move });
    states.push(s);
  }
  return { start, moves, states };
}

describe('replay', () => {
  const { start, moves, states } = play(7);

  it('plays enough moves to step through', () => expect(moves.length).toBeGreaterThan(40));

  it('gives every position as it was played, in any order', () => {
    const rp = replay(start, moves, states.at(-1));
    expect(rp.error).toBeUndefined();
    expect(rp.steps).toHaveLength(states.length);
    const order = [...states.keys()].reverse().concat([3, 17, 16, 33, 2]);
    for (const i of order) expect(rp.stateAt(i)).toEqual(states[i]);
  });

  it('tells the records each move adds and an Undo takes off', () => {
    const rp = replay(start, moves);
    for (const [i, step] of rp.steps.entries()) {
      if (!i) continue;
      const before = states[i - 1].log;
      const after = states[i].log;
      expect(before.length - step.removed + step.added.length).toBe(after.length);
      expect(after.slice(after.length - step.added.length)).toEqual(step.added);
      if (step.move?.move.type !== 'undo') expect(step.removed).toBe(0);
    }
  });

  it('stops at a move the engine refuses, the saved state comes last', () => {
    const broken = [...moves.slice(0, 5), { player: start.turn.player, move: { type: 'redo' } as Move }, ...moves.slice(5)];
    const rp = replay(start, broken, states.at(-1));
    expect(rp.error?.at).toBe(6);
    expect(rp.steps).toHaveLength(7);
    expect(rp.steps.at(-1)!.saved).toBe(true);
    expect(rp.stateAt(6)).toEqual(states.at(-1));
  });
});
