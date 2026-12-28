// A saved game played again: its start and its moves give every position, the engine of today replays them.
import { apply } from './engine';
import type { LogEntry, Move, PlayerId, State } from './types';

/** A move as it was played: whose and what */
export interface RecordedMove {
  player: PlayerId;
  move: Move;
}

/** A saved game: the state now, and the state it started from with the moves since, for a replay */
export interface GameRecord {
  game: '8bitgalaxy';
  version: 2;
  state: State;
  start: State;
  moves: RecordedMove[];
}

/** The version of a State and its record the engine plays; games of another one are not supported */
export const VERSION = 2;

/** Is it a State of this version */
export const isCurrent = (x: unknown): x is State => !!x && typeof x === 'object' && (x as State).version === VERSION;

export const isGameRecord = (x: unknown): x is GameRecord =>
  !!x && typeof x === 'object' && (x as GameRecord).game === '8bitgalaxy' && isCurrent((x as GameRecord).start) && isCurrent((x as GameRecord).state);

/** A step of a replay: the position after a move, the first one the start */
export interface Step {
  /** the move that led here, none for the start and for the saved position */
  move?: RecordedMove;
  /** the records the move added to the log */
  added: LogEntry[];
  /** the records an Undo took off the log */
  removed: number;
  /** the Turn of the position */
  turn: number;
  /** the saved state itself, where the replay of today does not reach it */
  saved?: boolean;
}

export interface Replay {
  steps: Step[];
  /** the move the engine of today refuses: the replay stops before it */
  error?: { at: number; message: string };
  /** the position of a step, replayed from the nearest kept one */
  stateAt(step: number): State;
}

/** a position is kept every so many steps, the others are replayed from it */
const EVERY = 16;

/**
 * Plays the moves from the start; a move the engine refuses stops the replay, a replay that ends elsewhere than
 * `saved` gets the saved state as its last step
 */
export function replay(start: State, moves: RecordedMove[], saved?: State): Replay {
  const kept = new Map<number, State>([[0, start]]);
  const steps: Step[] = [{ added: [], removed: 0, turn: start.turn.number }];
  let error: Replay['error'];
  let s = start;
  for (const [i, m] of moves.entries()) {
    const res = apply(s, m.player, m.move);
    if (!res.ok) {
      error = { at: i + 1, message: res.error };
      break;
    }
    const before = s.log.length;
    s = res.state;
    // an Undo shortens the log, a play lengthens it
    const shared = sharedPrefix(s.log, before);
    steps.push({ move: m, added: s.log.slice(shared), removed: before - shared, turn: s.turn.number });
    if (steps.length % EVERY === 1) kept.set(steps.length - 1, s);
  }
  const last = steps.length - 1;
  kept.set(last, s);
  if (saved && !sameLog(s, saved)) {
    steps.push({ added: [], removed: 0, turn: saved.turn.number, saved: true });
    kept.set(steps.length - 1, saved);
  }
  let cache: { step: number; state: State } | null = null;
  function stateAt(step: number): State {
    step = Math.max(0, Math.min(steps.length - 1, step));
    const exact = kept.get(step);
    if (exact) return exact;
    let from = step - (step % EVERY);
    let st = kept.get(from)!;
    if (cache && cache.step < step && cache.step > from) ({ step: from, state: st } = cache);
    for (let i = from + 1; i <= step; i++) {
      const res = apply(st, steps[i].move!.player, steps[i].move!.move);
      if (!res.ok) throw new Error(`replay step ${i}: ${res.error}`);
      st = res.state;
    }
    cache = { step, state: st };
    return st;
  }
  return { steps, error, stateAt };
}

/** how many records of the log stay as they were: all of a play's `before`, fewer after an Undo */
function sharedPrefix(log: LogEntry[], before: number): number {
  return Math.min(log.length, before);
}

const sameLog = (a: State, b: State) => a.log.length === b.log.length && JSON.stringify(a.log) === JSON.stringify(b.log);
