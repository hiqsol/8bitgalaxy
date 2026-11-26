// [[Notation]] of cards, places and tiles, for the log and for players who read the View.
import { card, locate } from './board';
import { cardDef, isUnit, isUnknown, UNKNOWN_UNIT } from './cards';
import type { Card, EndName, Location, LogEntry, PlayerId, State } from './types';

/** Card [[Type]] letters, a World is `W` */
export const LETTER: Record<string, string> = { Ship: 'S', Hero: 'H', Base: 'B', Colony: 'C', Hyperstructure: 'HS', Tool: 'T' };

/** A card as it lies, `@` the place: `S2m`, `C1c/2c@S00s2 Damaged`, `Hidden Unit` */
export function cardNote(c: Card, place?: string, end: EndName = c.end): string {
  const at = place ? `@${place}` : '';
  if (isUnknown(c.def)) return `${c.def === UNKNOWN_UNIT ? 'Hidden Unit' : 'Hidden Structure'}${at}`;
  const d = cardDef(c.def);
  const up = d[end];
  // a World is a Colony in the engine, see HOME_WORLD in scenario.ts
  let s = `${d.id.startsWith('World') ? 'W' : LETTER[d.type]}${up.level}${up.klass.toLowerCase()}`;
  if (end === 'weak') s += `/${d.strong.level}${d.strong.klass.toLowerCase()}`;
  s += at;
  if (c.face === 'damaged') s += ' Damaged';
  if (c.face === 'hidden') s += ' Hidden';
  return s;
}

/** A card as everybody sees it: a Hidden card by its Back */
export function publicNote(state: State, uid: string, place?: string, end?: EndName): string {
  const c = card(state, uid);
  if (c.face !== 'hidden') return cardNote(c, place, end);
  return `${isUnit(c) ? 'Hidden Unit' : 'Hidden Structure'}${place ? `@${place}` : ''}`;
}

/** A card where it lies now: `S2m@S00u1` */
export const noteAt = (state: State, uid: string, player: PlayerId): string =>
  publicNote(state, uid, placeNote(state, locate(state, uid), player));

const PILE = { hand: 'Hand', reserve: 'Reserve', discard: 'Discard', history: 'History' } as const;

/** A place: `S00u1`, `S00s2`, `S00w`, `Hand`, `Fac2`, a rival's pile adds the player: `Bob.Hand` */
export function placeNote(state: State, loc: Location, player: PlayerId): string {
  if (loc.zone === 'slot') return `S${loc.star}${loc.row === 'units' ? 'u' : 's'}${loc.index + 1}`;
  if (loc.zone === 'world') return `S${loc.star}w`;
  const pile = loc.zone === 'factory' ? `Fac${loc.pile + 1}` : loc.zone === 'laboratory' ? `Lab${loc.pile + 1}` : PILE[loc.zone];
  return loc.player === player ? pile : `${state.players.find((p) => p.id === loc.player)?.name ?? loc.player}.${pile}`;
}

/** A tile: Star `S00`, Space `S00o3` at 3 o'clock of S00 */
export function tileNote(id: string): string {
  const [star, bearing] = id.split('.');
  return bearing === undefined ? `S${star}` : `S${star}o${bearing}`;
}

/** What a revealed tile is: the Star name, `Space+2r`, `Void+1r` */
export function tileSpec(state: State, id: string): string {
  const star = state.stars[id];
  if (star) return star.def.name;
  const space = state.spaces[id];
  return `${space.type === 'void' ? 'Void' : 'Space'}+${space.length}r`;
}

/** Cards of one Star in brackets, places short: `S01[S1p@u2 + B2p@s1]` */
export function groupNote(state: State, star: string, uids: string[]): string {
  const at = (uid: string) => {
    const loc = locate(state, uid);
    return loc.zone === 'slot' ? `${loc.row === 'units' ? 'u' : 's'}${loc.index + 1}` : loc.zone === 'world' ? 'w' : undefined;
  };
  return `S${star}[${uids.map((uid) => publicNote(state, uid, at(uid))).join(' + ')}]`;
}

/** Number of a log entry: the Turn, a dot and the play inside it: `3.1`, `3` for the Turn itself */
export const entryNumber = (e: LogEntry): string => (e.play ? `${e.turn}.${e.play}` : `${e.turn}`);
