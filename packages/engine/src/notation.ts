// Writing [[Notation]]: cards, places, tiles and players as text, see meta/Notation.md; read.ts reads it back.
import { card, locate } from './board';
import { allCardDefs, cardDef, galaxyCardDefs, galaxyKind, isUnit, isUnknown, isWorld, UNKNOWN_UNIT, worldDefs } from './cards';
import { GALAXY, HOME_WORLD } from './scenario';
import type { Card, CardDef, EndName, Location, LogEntry, PlayerId, Space, SpaceType, State } from './types';

/** Card [[Type]] letters, a World is `W` */
export const LETTER: Record<string, string> = { Ship: 'S', Hero: 'H', Base: 'B', Colony: 'C', Hyperstructure: 'HS', Tool: 'T' };

/** The mark of the [[Galaxy]], no player takes it */
export const GALAXY_MARK = 'G';

const letterOf = (d: CardDef) => (d.id === HOME_WORLD.id ? 'HW' : isWorld(d) ? 'W' : (galaxyKind(d.id) ?? LETTER[d.type]));
const endText = (d: CardDef, end: EndName) => `${d[end].level}${d[end].klass.toLowerCase()}`;
const shortOf = (d: CardDef, end: EndName) => `${letterOf(d)}${endText(d, end)}`;

/** How many Ends of the Deck write each short form */
const SHORTS = new Map<string, number>();
for (const d of [...allCardDefs(), ...worldDefs(), ...galaxyCardDefs()]) for (const end of ['strong', 'weak'] as const) SHORTS.set(shortOf(d, end), (SHORTS.get(shortOf(d, end)) ?? 0) + 1);

/**
 * A card by the End that is up: short `S2m`, the normal form `S1s/2m` only when the
 * short one names another card; a card 1/0 owns its short form, as any Strong End
 */
export function cardName(def: string, end: EndName = 'strong'): string {
  if (isUnknown(def)) return def === UNKNOWN_UNIT ? 'Hidden Unit' : 'Hidden Structure';
  const d = cardDef(def);
  const short = shortOf(d, end);
  if (end === 'strong' || (SHORTS.get(short) ?? 0) <= 1) return short;
  return `${short}/${endText(d, 'strong')}`;
}

/** The full name of a card for a tooltip: `Ship-2m/1s`, `Hidden Unit` */
export function fullName(def: string): string {
  if (isUnknown(def)) return cardName(def);
  const d = cardDef(def);
  const galaxy = galaxyKind(d.id) ? d.id.split(' ')[0] : undefined;
  const name = d.id.split(' ')[2];
  return `${d.id === HOME_WORLD.id ? 'Homeworld' : (galaxy ?? d.type)}-${endText(d, 'strong')}/${endText(d, 'weak')}${name ? ` ${name}` : ''}`;
}

/** Distinct player marks, chosen before the start: the first letter of the name, more letters when it is taken or `G` */
export function playerMarks(names: string[]): string[] {
  const taken = new Set([GALAXY_MARK]);
  return names.map((name, i) => {
    const letters = name.replace(/[^A-Za-z]/g, '') || `P${i + 1}`;
    const first = letters[0].toUpperCase();
    const tries = [first, ...[...letters.slice(1)].map((l) => first + l.toLowerCase()), `P${i + 1}`];
    const mark = tries.find((m) => !taken.has(m)) ?? `P${i + 1}`;
    taken.add(mark);
    return mark;
  });
}

/** The mark of a player in [[Notation]], `G` for the Galaxy */
export function markOf(state: State, player: PlayerId): string {
  if (player === GALAXY) return GALAXY_MARK;
  const p = state.players.find((x) => x.id === player);
  if (p?.mark) return p.mark;
  // a save of an older version has no marks
  const i = state.players.findIndex((x) => x.id === player);
  return i < 0 ? player : playerMarks(state.players.map((x) => x.name))[i];
}

export const playerOfMark = (state: State, mark: string): PlayerId | undefined =>
  mark === GALAXY_MARK ? GALAXY : state.players.find((p) => markOf(state, p.id) === mark)?.id;

const PILE = { hand: 'Hand', reserve: 'Reserve', discard: 'Discard', history: 'History' } as const;

/** The piles of the [[Galaxy]]'s Home by their own names, its Hand the place beside a Star, see [[Galaxy]] 3 */
const GALAXY_PILE = { hand: 'GalaxyAside', reserve: 'GalaxyReserve', discard: 'GalaxyDiscard', history: 'GalaxyHistory', factory: 'GalaxyScrap', laboratory: 'GalaxyLab' } as const;

/** A place: `S00u1`, `S00s2`, `S00w`, `Hand`, `Fac2`; a pile of another player than the line's adds the mark: `B.Hand` */
export function placeNote(state: State, loc: Location, line: PlayerId): string {
  if (loc.zone === 'slot') return `S${loc.star}${loc.row === 'units' ? 'u' : 's'}${loc.index + 1}`;
  if (loc.zone === 'world') return `S${loc.star}w`;
  if (loc.player === GALAXY) return GALAXY_PILE[loc.zone];
  const pile = loc.zone === 'factory' ? `Fac${loc.pile + 1}` : loc.zone === 'laboratory' ? `Lab${loc.pile + 1}` : PILE[loc.zone];
  return loc.player === line ? pile : `${markOf(state, loc.player)}.${pile}`;
}

/** A place inside the brackets of its Star: `u1`, `s2`, `w` */
export function slotNote(loc: Location): string | undefined {
  if (loc.zone === 'slot') return `${loc.row === 'units' ? 'u' : 's'}${loc.index + 1}`;
  return loc.zone === 'world' ? 'w' : undefined;
}

export interface NoteOptions {
  /** what the card is written for: its place `@...`, none when absent */
  place?: string;
  /** the End that is up, else the card's */
  end?: EndName;
  /** what the card gives in a play: `:1s+2e` */
  gives?: string;
  /** the owner mark, none when the place names the owner already */
  mark?: boolean;
}

/** Does the viewer know the card: face up, own or known; null is everybody */
export function knows(c: Card, sees: PlayerId | null): boolean {
  if (isUnknown(c.def)) return false;
  return c.face !== 'hidden' || (sees !== null && (c.owner === sees || !!c.known?.includes(sees)));
}

/**
 * A card in a line of a player as one viewer sees it: `S2m@S21u1`,
 * `B.S1p@S01u2 Damaged`, `Hidden Unit@S01u3`, the own Hidden card `S2m@S21u1 Hidden`
 */
export function cardNote(state: State, c: Card, line: PlayerId, sees: PlayerId | null, o: NoteOptions = {}): string {
  const d = isUnknown(c.def) ? null : cardDef(c.def);
  // Worlds and the Galaxy's own cards on the board take no mark in a duel, see [[Notation]]
  const marked = o.mark !== false && c.owner !== line && !(d && isWorld(d));
  const owner = marked ? `${markOf(state, c.owner)}.` : '';
  const known = knows(c, sees);
  const name = known ? cardName(c.def, o.end ?? c.end) : isUnit(c) ? 'Hidden Unit' : 'Hidden Structure';
  let s = `${owner}${name}${o.place ? `@${o.place}` : ''}${o.gives ? `:${o.gives}` : ''}`;
  if (c.face === 'damaged') s += ' Damaged';
  if (c.face === 'hidden' && known) s += ' Hidden';
  return s;
}

/** A card where it lies now: `S2m@S00u1`, a card in its owner's pile takes the mark on the pile: `S2m@B.Hand` */
export function noteAt(state: State, uid: string, line: PlayerId, sees: PlayerId | null = line, o: Omit<NoteOptions, 'place'> = {}): string {
  const c = card(state, uid);
  const loc = locate(state, uid);
  const pile = loc.zone !== 'slot' && loc.zone !== 'world';
  return cardNote(state, c, line, sees, { ...o, place: placeNote(state, loc, line), mark: o.mark ?? !(pile && loc.player === c.owner) });
}

/** A card without its place, as it goes somewhere: `S2m` of `S2m -> Discard` */
export const bareNote = (state: State, uid: string, line: PlayerId, sees: PlayerId | null = line, o: Omit<NoteOptions, 'place'> = {}): string =>
  cardNote(state, card(state, uid), line, sees, o);

/** Cards of one Star, places in brackets when several: `S01[S1p@u2 + B2p@s1]`, one card names its place: `S1p@S01u2` */
export function groupNote(state: State, star: string, uids: string[], line: PlayerId, sees: PlayerId | null = line, gives?: (uid: string) => string | undefined): string {
  if (uids.length === 1) return noteAt(state, uids[0], line, sees, { gives: gives?.(uids[0]) });
  const items = uids.map((uid) => cardNote(state, card(state, uid), line, sees, { place: slotNote(locate(state, uid)), gives: gives?.(uid) }));
  return `S${star}[${items.join(' + ')}]`;
}

/** A tile: Star `S00`, Space `S00o3` at 3 o'clock of S00 */
export function tileNote(id: string): string {
  const [star, bearing] = id.split('.');
  return bearing === undefined ? `S${star}` : `S${star}o${bearing}`;
}

/**
 * A tile named from the Star a play starts at: a Space bordering it by its bearing there, `S21o1` from S21 for the
 * Tile that is `S12o8` from S12; any other tile as {@link tileNote}, see [[Notation]]
 */
export function tileFrom(state: Pick<State, 'spaces'>, id: string, star: string): string {
  const side = state.spaces[id]?.sides.find((s) => s.star === star);
  return side ? `S${star}o${side.bearing}` : tileNote(id);
}

/** Space types in [[Notation]]: the plain one is just Space */
export const SPACE_NAMES: Record<SpaceType, string> = {
  normal: 'Space',
  belt: 'Belt',
  nebula: 'Nebula',
  quasar: 'Quasar',
  pulsar: 'Pulsar',
  hyperpass: 'HyperPass',
  void: 'Void',
  blackhole: 'BlackHole',
};

/** A Space's Plus: its Deposit `+2g`, its Power `+1p`, what a Quasar does `+g->e` */
export const spacePlus = (sp: Pick<Space, 'type' | 'deposit' | 'power'>): string =>
  sp.deposit ? `+${sp.deposit.n}${sp.deposit.resource === 'energy' ? 'e' : 'g'}` : sp.power ? `+${sp.power.n}${sp.power.klass.toLowerCase()}` : sp.type === 'quasar' ? '+g->e' : '';

/**
 * A Space Tile: its Type and the Range its Length takes, then its Plus: `Space2r`, `Belt2r+2g`, `Space1r+1p`,
 * `Quasar1r+g->e`, a Black hole has no Length; on its Weak face the Strong face's Plus spent, in brackets:
 * `Space1r(+2g)`, a dark Quasar's `BlackHole(g->e)`, see [[Sector]]
 */
export function spaceSpec(space: Pick<Space, 'type' | 'length' | 'deposit' | 'power' | 'strong'>): string {
  // a dark Quasar's spent `g->e`, what it did, no plus sign: see [[SpaceBag]] 4
  const spent = space.strong ? spacePlus(space.strong).replace(/^\+(?=g->e)/, '') : '';
  const face = space.type === 'blackhole' ? SPACE_NAMES.blackhole : `${SPACE_NAMES[space.type]}${space.length}r`;
  return `${face}${spacePlus(space)}${spent ? `(${spent})` : ''}`;
}

/** What a tile is: a Star by its World, `Wild` without one; a revealed Space `Space2r`, `Void1r`, `Belt2r+2g` */
export function tileSpec(state: State, id: string): string {
  const star = state.stars[id];
  if (star) return star.world ? cardName(card(state, star.world).def, card(state, star.world).end) : 'Wild';
  return spaceSpec(state.spaces[id]);
}

/** Number of a log entry: the Turn, the play, the Combat round: `3.1`, `1.0`, `7.2.1` */
export const entryNumber = (e: LogEntry): string => `${e.turn}.${e.play ?? 0}${e.round ? `.${e.round}` : ''}`;

/** The lines of a log entry as text: the number, the mark, the first line, the others indented under it */
export function entryLines(state: State, e: LogEntry, sees: PlayerId | null = e.player): string[] {
  const num = entryNumber(e);
  const open = sees === e.player || !e.seen;
  const text = open ? e.text : e.seen!.text;
  const lines = open ? (e.lines ?? []) : (e.seen!.lines ?? e.lines ?? []);
  const pad = ' '.repeat(num.length + 1);
  return [`${num} ${markOf(state, e.player)} ${text}`, ...lines.map((l) => pad + l)];
}

/** Amounts in one item, the letters in order: `3r2l`, `1r1m`, `2s` */
export function amounts(n: Partial<Record<string, number>>): string {
  return ['r', 'l', 'm', 'c', 'p', 's', 'd', 'e', 'g']
    .filter((k) => (n[k] ?? 0) > 0)
    .map((k) => `${n[k]}${k}`)
    .join('');
}
