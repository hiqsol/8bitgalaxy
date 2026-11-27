import type { Klass } from './types';

/** A move that breaks a rule: the move is rejected, nothing changes */
export class RuleError extends Error {}

/** A play short of the Power of a Class: what it costs, for the action panel to show */
export class PowerError extends RuleError {
  constructor(
    message: string,
    readonly klass: Klass,
    readonly cost: number,
  ) {
    super(message);
  }
}

export function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new RuleError(message);
}
