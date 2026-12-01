// A record of a play as the player and as everybody else sees it, see [[Notation]] Lines.
import { log, type LogOptions } from './board';
import type { LogEntry, PlayerId, State } from './types';

/** A text as the player sees it and as the others do */
export interface Two {
  own: string;
  pub: string;
}

export const two = (player: PlayerId, f: (sees: PlayerId | null) => string): Two => ({ own: f(player), pub: f(null) });

export const lit = (s: string): Two => ({ own: s, pub: s });

/** Texts one after the other */
export function cat(...parts: (Two | string)[]): Two {
  const side = (k: keyof Two) => parts.map((p) => (typeof p === 'string' ? p : p[k])).join('');
  return { own: side('own'), pub: side('pub') };
}

export function joinTwo(parts: Two[], sep: string): Two {
  return { own: parts.map((p) => p.own).join(sep), pub: parts.map((p) => p.pub).join(sep) };
}

/** Log a record: its first line and the others, the others' view only where it differs */
export function record(state: State, player: PlayerId, first: Two, lines: Two[] = [], o: Omit<LogOptions, 'player' | 'lines' | 'seen'> = {}): LogEntry {
  const own = lines.map((l) => l.own);
  const pub = lines.map((l) => l.pub);
  const differs = first.own !== first.pub || own.some((l, i) => l !== pub[i]);
  return log(state, first.own, { ...o, player, lines: own, seen: differs ? { text: first.pub, ...(pub.length ? { lines: pub } : {}) } : undefined });
}

/** The lines of a play after the first: the Participants, the cards Shown, then the Depletes, on one line when short */
export function playLines(parts: Two | null, deplete: Two | null, ...extra: (Two | undefined)[]): Two[] {
  const more = extra.filter((l): l is Two => !!l);
  if (more.length) return [parts, ...more, deplete?.own ? deplete : null].filter((l): l is Two => !!l);
  if (!parts) return deplete ? [deplete] : [];
  if (!deplete || !deplete.own) return [parts];
  return parts.own.length + deplete.own.length < 68 ? [cat(parts, '; ', deplete)] : [parts, deplete];
}
