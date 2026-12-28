// A move written in [[Notation]] to an engine Move: `Takeoff: S2m -> S21u1`, see meta/Notation.md Reading.
// A card is named by what it is and where it lies; where a play leaves a Star open, the first that works is taken.
import { ACTIONS } from './actions';
import { boostTo, readBoostItem } from './boost';
import { card, controller, locate, onField, starTechs } from './board';
import { createHubTech, hubTech, isActor, isUnknown, typeOf } from './cards';
import { apply } from './engine';
import { EVENT_NAMES } from './events';
import { amounts, cardName, GALAXY_MARK, knows, playerOfMark } from './notation';
import { contribution, plusOf } from './pool';
import { NotationError, parseLine, type Term, type Tok } from './read';
import { GALAXY } from './scenario';
import type { ActionDecl, ActionKind, Boost, EndName, ManageOp, Move, Participant, PlayerId, ResearchMove, State, SupportUse, Tokens } from './types';

/** Plays a move starts with, the move words without a play */
const KINDS = Object.fromEntries(Object.entries(ACTIONS).map(([k, v]) => [v, k])) as Record<string, ActionKind>;
const WORDS = new Set(['End', 'Undo', 'Redo', 'Concede', 'passes', 'retreats']);
const LABELS = new Set([...Object.keys(KINDS), 'Takeoff', 'adds', 'damages', 'destroys', 'Discard', 'Reveal', 'Restore', 'Disrupt', 'Draw', 'Intercept', 'Counterintelligence', ...EVENT_NAMES]);

/** Does a line start a move, else it goes on the one before: the Participants */
export function startsMove(line: string): boolean {
  const text = line.trim().replace(/^\d+(\.\d+)+ [A-Z][a-z]{0,2} /, '');
  const label = /^([A-Za-z]+)/.exec(text)?.[1] ?? '';
  return WORDS.has(text) || (LABELS.has(label) && /^[A-Za-z ]+:/.test(text));
}

/** Moves of a text, one after the other: each its first line and the lines that go on it */
export function readMoves(state: State, player: PlayerId, text: string): Move[] {
  const groups: string[][] = [];
  for (const raw of text.split('\n')) {
    if (!raw.trim()) continue;
    if (startsMove(raw) || !groups.length) groups.push([raw.trim()]);
    else groups[groups.length - 1].push(raw.trim());
  }
  const moves: Move[] = [];
  let s = state;
  for (const g of groups) {
    const move = readMove(s, player, g.join('\n'));
    moves.push(move);
    const res = apply(s, player, move);
    if (!res.ok) break;
    s = res.state;
  }
  return moves;
}

interface Clause {
  lists: Term[][];
  arrows: string[];
}

/** The outcome of a line in clauses apart by `,`, up to `<<` */
function clauses(toks: Tok[]): Clause[] {
  const out: Clause[] = [{ lists: [], arrows: [] }];
  for (const tok of toks) {
    const c = out[out.length - 1];
    if (tok.k === 'sep') out.push({ lists: [], arrows: [] });
    else if (tok.k === 'op') {
      if (tok.op === '<<') break;
      if (tok.op === '->' || tok.op === '=>') c.arrows.push(tok.op);
    } else {
      // an arrow between pieces without blanks joins them as well
      tok.lists.forEach((l, i) => {
        if (i > 0) c.arrows.push(tok.arrows[i - 1]);
        if (c.lists.length > c.arrows.length) c.lists[c.lists.length - 1].push(...l);
        else c.lists.push([...l]);
      });
    }
  }
  return out.filter((c) => c.lists.length);
}

/**
 * The tiles a route passes, `via S21o3,S13`, taken out of the clause: a Move's, an Extract's from a Space, see
 * [[Notation]]; undefined when the line names none
 */
function takeVia(c: Clause | undefined): string[] | undefined {
  for (const list of c?.lists ?? []) {
    const at = list.findIndex((t) => t.t === 'word' && t.text === 'via');
    if (at < 0) continue;
    const tiles = list.splice(at).slice(1);
    if (!tiles.length || tiles.some((t) => t.t !== 'place')) throw new NotationError('via: the tiles the route passes, `via S21o3,S13`');
    return tiles.map((t) => (t as { place: string }).place);
  }
  return undefined;
}

const bodyOf = (text: string): { labels: string[]; toks: Tok[] } => {
  const line = parseLine(text);
  if (typeof line.body === 'string') throw new NotationError(`"${text}" is no move`);
  return { labels: line.labels, toks: line.body };
};

const starId = (place: string) => /^S((?:[+-]?\d){2})/.exec(place)?.[1];

/** A place to an engine location: `S21u1`, `u1` in the Star of its brackets, `Hand`, `B.Discard`, `Fac2` */
function locOf(state: State, player: PlayerId, place: string, star?: string) {
  const pile = /^(?:([A-Z][a-z]{0,2})\.)?(Hand|Reserve|Discard|History|Fac(\d+)|Lab(\d+))$/.exec(place);
  if (pile) {
    const owner = pile[1] ? playerOfMark(state, pile[1]) : player;
    if (!owner) throw new NotationError(`no player ${pile[1]}`);
    if (pile[3]) return { zone: 'factory' as const, player: owner, pile: Number(pile[3]) - 1 };
    if (pile[4]) return { zone: 'laboratory' as const, player: owner, pile: Number(pile[4]) - 1 };
    return { zone: pile[2].toLowerCase() as 'hand', player: owner };
  }
  const m = /^(?:S((?:[+-]?\d){2}))?(u|s|w|o)(\d*)$/.exec(place);
  const at = m?.[1] ?? star;
  if (!m || !at) return null;
  if (m[2] === 'w') return { zone: 'world' as const, star: at };
  if (m[2] === 'o') return null;
  return { zone: 'slot' as const, star: at, row: m[2] === 'u' ? ('units' as const) : ('structures' as const), index: Number(m[3]) - 1 };
}

/** Cards a place holds: a pile, a Slot */
function cardsAt(state: State, loc: NonNullable<ReturnType<typeof locOf>>): string[] {
  if (loc.zone === 'slot') return [state.stars[loc.star]?.[loc.row][loc.index]].filter((u): u is string => !!u);
  if (loc.zone === 'world') return [state.stars[loc.star]?.world].filter((u): u is string => !!u);
  const home = state.homes[loc.player];
  if (loc.zone === 'factory' || loc.zone === 'laboratory') return [...(home[loc.zone][loc.pile]?.cards ?? [])].reverse();
  return [...home[loc.zone]];
}

interface Found {
  uid: string;
  /** the End its name shows up */
  end: EndName;
}

/** The card a term names, by what it is and where it lies; `used` keeps two `S2m` apart */
function findCard(state: State, player: PlayerId, term: Term, used: Set<string>, star?: string, place = term.t === 'card' ? term.at : undefined): Found {
  if (term.t !== 'card') throw new NotationError(`"${termText(term)}" is no card`);
  const owner = term.owner ? playerOfMark(state, term.owner) : undefined;
  if (term.owner && !owner) throw new NotationError(`no player ${term.owner}`);
  let uids: string[];
  if (place) {
    const loc = locOf(state, player, place, star);
    if (!loc) throw new NotationError(`"${place}" is no place of a card`);
    uids = cardsAt(state, loc);
  } else {
    // the Hand first, then the cards of a Combat, then the rest: two Galaxy cards may share a name, see [[GalaxyDeck]] 5
    const first = [...state.homes[player].hand, ...(state.combat?.entries.map((e) => e.card) ?? [])];
    uids = [...new Set([...first, ...Object.keys(state.cards)])];
  }
  for (const uid of uids) {
    if (used.has(uid) || !state.cards[uid]) continue;
    const c = card(state, uid);
    if (owner && c.owner !== owner) continue;
    const hand = locate(state, uid).zone === 'hand';
    const ends: EndName[] = hand ? ['strong', 'weak'] : [c.end];
    for (const end of ends) {
      const name = knows(c, player) ? cardName(c.def, end) : c.face === 'hidden' || isUnknown(c.def) ? (typeOf(c) === 'Base' || typeOf(c) === 'Colony' || typeOf(c) === 'Hyperstructure' ? 'Hidden Structure' : 'Hidden Unit') : '';
      if (name === term.name) {
        used.add(uid);
        return { uid, end };
      }
    }
  }
  throw new NotationError(`no ${termText(term)}${place && !term.at ? `@${place}` : ''} to play`);
}

const termText = (t: Term) => (t.t === 'card' ? `${t.owner ? `${t.owner}.` : ''}${t.name}${t.at ? `@${t.at}` : ''}` : t.t === 'group' ? t.at : 'text' in t ? t.text : t.t === 'place' ? t.place : t.tile);

/** Cards of the terms of a list, a group by its Star */
function cardsOf(state: State, player: PlayerId, list: Term[], used: Set<string>): { found: Found; term: Term; star?: string }[] {
  const out: { found: Found; term: Term; star?: string }[] = [];
  for (const t of list) {
    if (t.t === 'group') {
      const star = starId(t.at);
      const pile = star ? undefined : t.at;
      for (const item of t.items) out.push({ found: findCard(state, player, item, used, star, item.t === 'card' && item.at ? undefined : pile), term: item, star });
    } else if (t.t === 'card') out.push({ found: findCard(state, player, t, used), term: t });
  }
  return out;
}

/** The Star a list goes to: `S01`, `S01u2`, `S01[S2m@u1]` */
function starOfList(list: Term[]): string | undefined {
  for (const t of list) {
    if (t.t === 'place') return starId(t.place);
    if (t.t === 'group') return starId(t.at);
    if (t.t === 'card' && t.at) return starId(t.at);
  }
  return undefined;
}

/** Slots a list names for each card, in the order of the cards: an index, `w` the World slot */
function slotsOf(state: State, list: Term[]): (number | 'w' | undefined)[] {
  const out: (number | 'w' | undefined)[] = [];
  for (const t of list) {
    const items = t.t === 'group' ? t.items : [t];
    for (const item of items) {
      const place = item.t === 'card' ? item.at : item.t === 'place' ? item.place : undefined;
      const m = place ? /(?:(?:u|s)(\d+)|(w))$/.exec(place) : null;
      if (item.t === 'card' || item.t === 'place') out.push(m?.[2] ? 'w' : m ? Number(m[1]) - 1 : undefined);
    }
  }
  return out;
}

/** What a supporter gives with a use, as the log writes it: `1m`, `Explore`, `2r` */
export function givesFor(state: State, uid: string, end: EndName, use: SupportUse, from: string): string {
  const c = contribution(state, uid, 'support', from, { end, use });
  const n: Record<string, number> = {};
  if (c.power) n[c.klass.toLowerCase()] = c.power;
  for (const [k, p] of Object.entries(c.otherPower)) n[k.toLowerCase()] = p;
  if (use === 'range' && c.range) n.r = c.range;
  if (use === 'capacity' && c.capacity) n.l = c.capacity;
  const d = plusOf(c.abilities, 'defense');
  if (d) n.d = d;
  const techs = c.abilities.filter((a) => a.kind === 'tech').map((a) => (a as { tech: string }).tech);
  // `+1Power` gives to any Class: `1Power`
  const any = plusOf(c.abilities, 'anypower');
  return [...techs, amounts(n), any ? `${any}Power` : ''].filter(Boolean).join('+');
}

/** The boost items of a `:gives` text apart from the rest: `1s+e1s` gives `1s` and a Power boost */
function splitBoost(gives: string | undefined): { rest: string[]; boost?: Boost } {
  const items = (gives ?? '').split('+').filter(Boolean);
  const tokens: Tokens[] = [];
  let letter = '';
  const rest: string[] = [];
  for (const i of items) {
    const b = readBoostItem(i);
    if (!b) rest.push(i);
    else {
      if (letter && b.letter !== letter) throw new NotationError(`a card boosts one Ability: ${gives}`);
      letter = b.letter;
      tokens.push(b.tokens);
    }
  }
  return { rest, boost: tokens.length ? { to: boostTo(letter), tokens } : undefined };
}

/** The old boost of the played games: `+2e` after what a card gives, Energy to its Power, see [[Notation]] Reading 4 */
const OLD_BOOST = /^\d+e$/;
const oldBoost = (items: string[]): Boost | undefined => {
  const n = items.filter((i) => OLD_BOOST.test(i)).reduce((a, i) => a + Number(i.slice(0, -1)), 0);
  return n ? { to: 'power', tokens: [{ n }] } : undefined;
};

const USES: SupportUse[] = ['primary', 'secondary', 'tertiary', 'range', 'capacity'];

/** Does the move write this line as its record */
function sameLine(state: State, player: PlayerId, move: Move, line: string): boolean {
  const res = apply(state, player, move);
  return res.ok && res.state.log.slice(state.log.length).some((e) => e.text === line);
}

/** The use a supporter's `:gives` names, its boost apart: `S1s@Hand:1s+e1s`, the old `S1s@Hand:1s+2e` */
function useOf(state: State, f: Found, gives: string | undefined, from: string): { use?: SupportUse; boost?: Boost } {
  const { rest: items, boost } = splitBoost(gives);
  const options = USES.map((use) => ({ use, text: givesFor(state, f.uid, f.end, use, from) }));
  // a card written without `:` gives nothing: the use that gives nothing, else its Primary
  if (!items.length) return { use: options.find((o) => !o.text)?.use ?? 'primary', boost };
  const hit = options.find((o) => o.text === items.join('+'));
  if (hit) return { use: hit.use, boost };
  // `+1e` the card doesn't give is the old boost
  const old = items.filter((i) => !OLD_BOOST.test(i)).join('+');
  const was = oldBoost(items);
  const again = was && !boost ? options.find((o) => o.text === old) : undefined;
  if (again) return { use: again.use, boost: was };
  if (was && !boost && !old) return { use: options.find((o) => !o.text)?.use ?? 'primary', boost: was };
  const list = [...new Set(options.map((o) => o.text).filter(Boolean))].join(', ');
  throw new NotationError(`${cardName(card(state, f.uid).def, f.end)} gives one of ${list || 'nothing'}, not ${items.join('+')}`);
}

/** The boost of a direct participant, it gives all: `S2m@u1:1r2m+e1r`; an old `+1e` it doesn't give is a boost */
function directBoost(state: State, f: Found, gives: string | undefined, from: string): Boost | undefined {
  const { rest, boost } = splitBoost(gives);
  if (boost) return boost;
  const own = plusOf(contribution(state, f.uid, 'direct', from).abilities, 'energy');
  return own ? undefined : oldBoost(rest);
}

/** The Participants line: the starter first, then the others with what they give; the Spaces giving Power go to `spaces` */
function participantsOf(state: State, player: PlayerId, text: string | undefined, used: Set<string>, spaces: string[] = []) {
  if (!text) throw new NotationError('an Action needs its Participants line, the starter first: `S1m@Hand:1m + S2m@S21u1`');
  const { toks } = bodyOf(`    ${text}`);
  const terms: Term[] = [];
  for (const tok of toks) {
    if (tok.k === 'sep' && tok.sep === ';') break;
    if (tok.k === 'op' && tok.op === '=') break;
    if (tok.k === 'chain') terms.push(...tok.lists.flat());
  }
  const out: { found: Found; term: Term; group?: string; hand: boolean; from: string }[] = [];
  for (const t of terms) {
    const items = t.t === 'group' ? t.items : [t];
    const star = t.t === 'group' ? starId(t.at) : undefined;
    for (const item of items) {
      // a Space the player takes the Power of, `1s@S21o3` of a Pulsar: what it gives follows from the Field, see [[Sector]] 8
      const space = item.t === 'amount' ? /@(S(?:[+-]?\d){2}o\d+)$/.exec(item.text) : null;
      if (space) {
        spaces.push(space[1]);
        continue;
      }
      if (item.t !== 'card') throw new NotationError(`"${termText(item)}" is no card`);
      const place = item.at ?? (t.t === 'group' && !star ? t.at : undefined);
      const found = findCard(state, player, item, used, star, place);
      const loc = locate(state, found.uid);
      const hand = loc.zone === 'hand';
      out.push({ found, term: item, group: hand && star ? star : undefined, hand, from: hand ? 'hand' : onField(loc) ? loc.star : '' });
    }
  }
  if (!out.length) throw new NotationError('no Participants');
  return out;
}

/** Fill the starter, the participants and the boost of an Action from its Participants line */
function declare(state: State, player: PlayerId, kind: ActionKind, parts: ReturnType<typeof participantsOf>): ActionDecl {
  const [first, ...rest] = parts;
  const decl: ActionDecl = { kind, starter: first.found.uid, starterEnd: first.found.end, starterUse: 'primary', source: '', destination: '', participants: [] };
  const firstGives = first.term.t === 'card' ? first.term.gives : undefined;
  if (first.hand) {
    const u = useOf(state, first.found, firstGives, 'hand');
    decl.starterUse = u.use ?? 'primary';
    if (u.boost) decl.starterBoost = u.boost;
  } else {
    const b = directBoost(state, first.found, firstGives, first.from);
    if (b) decl.starterBoost = b;
  }
  for (const p of rest) {
    const gives = p.term.t === 'card' ? p.term.gives : undefined;
    const part: Participant = { card: p.found.uid };
    if (p.hand) {
      const u = useOf(state, p.found, gives, 'hand');
      part.use = u.use;
      part.end = p.found.end;
      if (p.group) part.group = p.group;
      if (u.boost) part.boost = u.boost;
    } else {
      // a remote supporter names its use, a direct one gives all
      try {
        part.use = useOf(state, p.found, gives, p.from).use;
      } catch {
        part.use = undefined;
      }
      const b = directBoost(state, p.found, gives, p.from);
      if (b) part.boost = b;
    }
    decl.participants.push(part);
  }
  return decl;
}

/** Try the Stars a play leaves open, the first that works wins; else the first, applying it tells the rule it breaks */
function firstThatWorks(state: State, player: PlayerId, decls: ActionDecl[]): Move {
  if (!decls.length) throw new NotationError('no Star to play it from');
  const action = decls.find((d) => apply(state, player, { type: 'action', action: d }).ok) ?? decls[0];
  return { type: 'action', action };
}

const controlled = (state: State, player: PlayerId) => Object.keys(state.stars).filter((s) => controller(state, s) === player);
const hubStars = (state: State, player: PlayerId, tech: string) => controlled(state, player).filter((s) => starTechs(state, s, player).includes(tech));

/**
 * The Explore with the cards its Participants line commits after the Cost is known, see [[Explore]] 7:
 * the declared ones as declared, their boosts as read; undefined when it commits no more
 */
function committedMore(state: State, player: PlayerId, text: string): ActionDecl | undefined {
  const was = (state.pending as Extract<State['pending'], { kind: 'tile' | 'world' }>).decl;
  const read = readMove({ ...state, pending: null }, player, text);
  if (read.type !== 'action') return undefined;
  const now = read.action;
  const added = now.participants.filter((p) => p.card !== was.starter && !was.participants.some((w) => w.card === p.card));
  const boosted = (b: Boost | undefined, r: Boost | undefined) => (r ? { boost: r } : b ? { boost: b } : {});
  const kept = was.participants.map(({ boost, ...w }) => ({ ...w, ...boosted(boost, now.participants.find((p) => p.card === w.card)?.boost) }));
  const starterBoost = now.starter === was.starter ? (now.starterBoost ?? was.starterBoost) : was.starterBoost;
  const grew = added.length || JSON.stringify(starterBoost) !== JSON.stringify(was.starterBoost) || JSON.stringify(kept) !== JSON.stringify(was.participants);
  if (!grew) return undefined;
  const { starterBoost: _, ...rest } = was;
  return { ...rest, ...(starterBoost ? { starterBoost } : {}), participants: [...kept, ...added] };
}

/** A tile by its name: a Star `S12`, a Space `S00o3`, a shared one by either of its names */
function tileOf(state: State, tile: string): string {
  const m = /^S((?:[+-]?\d){2})(?:o(\d+))?$/.exec(tile);
  if (!m) throw new NotationError(`a tile, \`S12\` or \`S00o3\`, not "${tile}"`);
  const id = m[2] ? `${m[1]}.${m[2]}` : m[1];
  const ids = m[2] ? [id, ...Object.keys(state.spaces).filter((sp) => state.spaces[sp].sides.some((x) => `${x.star}.${x.bearing}` === id))] : [id];
  const real = ids.find((x) => state.spaces[x] || state.stars[x]);
  if (!real) throw new NotationError(`no tile ${tile}`);
  return real;
}

/** The Star a Space is named from, `S21` of `S21o1`: a play names it from its Source, see [[Notation]] */
const namedFrom = (tile: string): string[] => /^S((?:[+-]?\d){2})o\d+$/.exec(tile)?.slice(1, 2) ?? [];

/** Sources to try: the Star of a Field starter, the Stars of the Field participants, then any controlled */
function sources(state: State, player: PlayerId, parts: ReturnType<typeof participantsOf>, prefer: string[] = []): string[] {
  const field = parts.filter((p) => !p.hand).map((p) => p.from);
  const first = parts[0].hand ? [] : [parts[0].from];
  return [...new Set([...first, ...prefer, ...field, ...controlled(state, player)])].filter((s) => controller(state, s) === player);
}

/** One move in [[Notation]] for the player: its first line, and the Participants line for an Action */
export function readMove(state: State, player: PlayerId, text: string): Move {
  const [head, ...more] = text.split('\n').map((l) => l.trim()).filter(Boolean);
  const plain = head.replace(/^\d+(\.\d+)+ [A-Z][a-z]{0,2} /, '');
  if (plain === 'End') return { type: 'endTurn' };
  if (plain === 'Undo') return { type: 'undo' };
  if (plain === 'Redo') return { type: 'redo' };
  if (plain === 'Concede') return { type: 'concede' };
  if (plain === 'passes') return { type: 'combatPass' };
  if (plain === 'retreats') return { type: 'combatRetreat' };
  // the rival places a drawn Galaxy card: `Galaxy: A2m -> S12u1`, `W2c -> S12w`, `A4m -> GalaxyDiscard`, see [[GalaxyDuel]] 4
  const pend = state.pending;
  if (pend?.kind === 'galaxy' && pend.player === player && plain.startsWith('Galaxy:')) {
    const m = /^Galaxy: (\S+) -> (?:S((?:[+-]?\d){2})(?:[us]\d+|w)|GalaxyDiscard)$/.exec(plain);
    if (!m) throw new NotationError('Galaxy: a card drawn -> a Galaxy Star\'s Slot or the Galaxy Discard, `Galaxy: A2m -> S12u1`');
    const ends = ['strong', 'weak'] as const;
    for (const end of ends)
      for (const uid of pend.cards) if (cardName(card(state, uid).def, end) === m[1]) return { type: 'galaxy', card: uid, end, ...(m[2] ? { star: m[2] } : {}) };
    throw new NotationError(`Galaxy: ${m[1]} is not drawn`);
  }
  const { labels, toks } = bodyOf(plain);
  const label = labels[0];
  if (!label) throw new NotationError(`"${head}" is no move: start with a play, as \`Takeoff: S2m -> S21u1\``);
  const words = label.split(' ');
  const name = words[0];
  const cs = clauses(toks);
  const via = takeVia(cs[0]);
  const used = new Set<string>();
  // an Explore waiting for its Tile: the line names the one laid, see [[SpaceBag]] 3
  if (state.pending?.kind === 'tile' && state.pending.player === player && name === 'Explore') {
    const laid = cs[0]?.lists[1]?.[0];
    if (laid?.t === 'spec' || (laid?.t === 'word' && laid.text === 'none')) {
      const committed = more.length ? committedMore(state, player, text) : undefined;
      return { type: 'pickTile', lay: laid.text, ...(committed ? { action: committed } : {}) };
    }
    throw new NotationError('Explore: the Tile laid of the 2 drawn, `Explore: S12o3 => Space2r`, or `=> none`');
  }

  // the World drawn is laid with the End it is named by, `Explore: S12 => W3c@S12w`, or the Action stops: `=> none`, see [[World]] 4.2
  if (state.pending?.kind === 'world' && state.pending.player === player && (name === 'Contact' || name === 'Explore')) {
    const out = cs[0]?.lists[1]?.[0];
    const committed = more.length ? committedMore(state, player, text) : undefined;
    const go = { ...(committed ? { action: committed } : {}) };
    if (out?.t === 'word' && out.text === 'none') return { type: 'openWorld', ...go };
    const { def } = card(state, state.pending.world);
    const end = (['strong', 'weak'] as const).find((e) => out?.t === 'card' && cardName(def, e) === out.name);
    if (!end) throw new NotationError(`${name}: the World drawn by the End chosen, \`${name}: S12 => ${cardName(def)}@S12w\`, or \`=> none\``);
    return { type: 'openWorld', end, ...go };
  }

  if (name === 'Takeoff') {
    const [main] = cs;
    if (!main || main.lists.length !== 2) throw new NotationError('Takeoff: a card from Hand -> a Star or its Slot, `S2m -> S21u1`');
    const [ship] = main.lists[0];
    const f = findCard(state, player, ship, used, undefined, 'Hand');
    const to = main.lists[1][0];
    const place = to.t === 'place' ? to.place : '';
    const star = starId(place);
    if (!star) throw new NotationError(`Takeoff goes to a Star, not "${termText(to)}"`);
    const slot = /u(\d+)$/.exec(place);
    const move: Extract<Move, { type: 'takeoff' }> = { type: 'takeoff', card: f.uid, star, end: f.end };
    if (slot) move.slot = Number(slot[1]) - 1;
    if (ship.t === 'card' && ship.state === 'Hidden') move.hidden = true;
    const boost = splitBoost(ship.t === 'card' ? ship.gives : undefined).boost;
    if (boost) move.boost = boost.tokens;
    // then a Tool and the Energy carried into Goods: `T1p -> S21u2, 2e -> S21`
    for (const c of cs.slice(1)) {
      const what = c.lists[0][0];
      if (what?.t === 'amount' && /^\d+e$/.test(what.text)) {
        move.energy = Number(what.text.slice(0, -1));
        continue;
      }
      const t = findCard(state, player, what, used, undefined, 'Hand');
      const p = c.lists[1]?.[0];
      const s = p?.t === 'place' ? /u(\d+)$/.exec(p.place) : null;
      move.cargo = { card: t.uid, end: t.end, ...(s ? { slot: Number(s[1]) - 1 } : {}) };
    }
    return move;
  }
  if (name === 'adds') {
    const [t] = cs[0]?.lists[0] ?? [];
    if (!t) throw new NotationError('adds: a card, `adds: H2c@Hand:1d`');
    const f = findCard(state, player, t, used);
    const { rest, boost } = splitBoost(t.t === 'card' ? t.gives : undefined);
    const tokens = boost?.tokens ?? oldBoost(rest)?.tokens ?? [];
    const energy = tokens.filter((x) => x.goods === undefined).reduce((n, x) => n + x.n, 0);
    const goods = tokens.filter((x) => x.goods !== undefined).reduce((n, x) => n + x.n, 0);
    const loc = locate(state, f.uid);
    const move: Extract<Move, { type: 'combatAdd' }> = { type: 'combatAdd', card: f.uid };
    if (energy) move.boost = energy;
    if (goods) move.goods = goods;
    const remote = state.combat && onField(loc) && loc.star !== state.combat.target;
    if (loc.zone !== 'hand' && !remote) return move;
    if (loc.zone === 'hand') move.end = f.end;
    // the use whose record writes the same line: `adds: H2c@Hand:1d`
    const tries = USES.map((use) => ({ ...move, use }));
    return tries.find((m) => sameLine(state, player, m, plain)) ?? tries.find((m) => apply(state, player, m).ok) ?? tries[0];
  }
  // the winner's choices after a Combat, `none` for no card, see [[Combat]] 9.2, 10, 12
  if (name === 'damages' || name === 'destroys') {
    const cards = plain.endsWith(': none') ? [] : cs.flatMap((c) => cardsOf(state, player, c.lists[0], used).map((x) => x.found.uid));
    return { type: name === 'damages' ? 'combatDamage' : 'combatDestroy', cards };
  }
  // the controller before intercepts the cards that came in, see [[Intercept]]: `Intercept: S12[S2m@u3]`, `Intercept: none`
  if (name === 'Intercept') {
    const cards = plain.endsWith(': none') ? [] : cs.flatMap((c) => cardsOf(state, player, c.lists[0], used).map((x) => x.found.uid));
    return { type: 'intercept', cards };
  }
  // the rival's answer to an Immediate: `Counterintelligence: H8s@Hand -> Discard`, `Counterintelligence: none`
  if (name === 'Counterintelligence') {
    if (plain.endsWith(': none')) return { type: 'counter' };
    const f = findCard(state, player, cs[0].lists[0][0], used);
    return { type: 'counter', card: f.uid, ...(locate(state, f.uid).zone === 'hand' ? { end: f.end } : {}) };
  }
  if (name === 'Discard') return { type: 'discard', card: findCard(state, player, cs[0].lists[0][0], used, undefined, 'Hand').uid };
  if (name === 'Reveal') return { type: 'reveal', card: findCard(state, player, cs[0].lists[0][0], used).uid };
  if (name === 'Restore') return { type: 'endTurn', restore: findCard(state, player, cs[0].lists[0][0], used).uid };
  if (name === 'Disrupt' || name === 'Draw' || EVENT_NAMES.has(name)) {
    // the Draw phase of a Turn is no move: `Draw: S1p,S2m`; the Draw Plus shows its card: `Draw: W6c@S12w`
    const t = cs[0]?.lists[0]?.[0];
    if (!t || (name === 'Draw' && !cs[0].arrows.length && !(t.t === 'card' && t.at))) throw new NotationError(`${name}: the card shown, \`${name}: W6c@S12w\``);
    const f = findCard(state, player, cs[0].lists[0][0], used);
    return { type: 'immediate', tech: name, card: f.uid, ...(locate(state, f.uid).zone === 'hand' ? { end: f.end } : {}) };
  }

  const kind = KINDS[name];
  if (!kind) throw new NotationError(`"${name}" is no play`);
  const main = cs[0];
  if (!main) throw new NotationError(`${name}: what it plays on`);
  // the Field cards of the first line are found before the Participants take them
  const firstCards = kind === 'move' || kind === 'attack' ? cardsOf(state, player, main.lists[0], new Set()) : [];
  const spaces: string[] = [];
  const parts = participantsOf(state, player, more.join(' '), used, spaces);
  const decl = declare(state, player, kind, parts);
  if (spaces.length) decl.spaces = spaces.map((t) => tileOf(state, t));
  if (via) {
    if (kind !== 'move' && kind !== 'extract') throw new NotationError(`${name} goes by no route of its own: only a Move or an Extract from a Sector has \`via\``);
    decl.via = via.map((t) => tileOf(state, t));
  }
  const settle = words.includes('Settle');
  const withStars = (srcs: string[], dests: string[], fill: (d: ActionDecl) => void = () => {}) =>
    firstThatWorks(
      state,
      player,
      srcs.flatMap((source) => dests.map((destination) => ({ ...structuredClone(decl), source, destination }))).map((d) => (fill(d), d)),
    );

  if (kind === 'move' || kind === 'attack') {
    const from = starOfList(main.lists[0]);
    const to = starOfList(main.lists[1] ?? []);
    if (!from || !to) throw new NotationError(`${name}: Star -> Star, as \`${name}: S2m@S21u1 -> S12\``);
    const inPlay = new Set([decl.starter, ...decl.participants.map((p) => p.card)]);
    if (kind === 'move') {
      // cards of the first line that give nothing are Cargo
      const cargo = firstCards.map((c) => c.found.uid).filter((u) => !inPlay.has(u));
      if (cargo.length) decl.cargo = cargo;
      // a moving card of the Source missing from the first line stayed: a Pulsar Depleted it, see [[Pulsar]] 2
      const written = new Set(firstCards.map((c) => c.found.uid));
      const beam = decl.participants.find((p) => {
        const loc = locate(state, p.card);
        return !written.has(p.card) && loc.zone === 'slot' && loc.star === from && isActor(card(state, p.card));
      });
      if (beam) decl.beam = beam.card;
      const slots = slotsOf(state, main.lists[1] ?? []);
      const order = firstCards.map((c) => c.found.uid);
      const map: Record<string, number> = {};
      order.forEach((u, i) => {
        const slot = slots[i];
        // `S12[C2m@w]`: the Cargo Colony goes into the World slot, see [[Move]]
        if (slot === 'w') decl.world = u;
        else if (slot !== undefined) map[u] = slot;
      });
      if (Object.keys(map).length) decl.slots = map;
      // then the Goods carried: `, 2g@S00 -> S01`, see [[Goods]] 3; sold at a Quasar: `, 2g@S00 -> S00o3 => 2e`
      for (const c of cs.slice(1)) {
        const what = c.lists[0][0];
        const m = what?.t === 'amount' ? /^(\d+)g(@|$)/.exec(what.text) : null;
        if (!m) continue;
        decl.goods = Number(m[1]);
        const at = c.lists[1]?.[0];
        if (at?.t === 'place' && /o\d+$/.test(at.place)) decl.quasar = tileOf(state, at.place);
      }
    }
    // `-> S12[G.A2m@u1]`: the Galaxy defends, where the rival has cards too, see [[Combat]] 2.2
    if (kind === 'attack') {
      const marks = (main.lists[1] ?? []).flatMap((t) => (t.t === 'group' ? t.items : [t])).flatMap((t) => (t.t === 'card' && t.owner ? [t.owner] : []));
      if (marks.length && marks.every((m) => m === GALAXY_MARK)) decl.defender = GALAXY;
    }
    // `Attack with Siege:`, `Attack with Raid on Structures:`, `Attack with Decapitation: ... -> S12[H4m@u1]`
    const variant = kind === 'attack' ? (['Siege', 'Raid', 'Decapitation'] as const).find((w) => words.includes(w)) : undefined;
    if (variant) {
      decl.variant = variant;
      if (variant === 'Raid' && words.includes('Structures')) decl.raid = 'structures';
      if (variant === 'Decapitation') decl.decapitate = cardsOf(state, player, main.lists[1] ?? [], new Set())[0]?.found.uid;
    }
    return withStars([from], [to]);
  }
  if (kind === 'explore') {
    const t = main.lists[0][0];
    if (t.t === 'place' || t.t === 'tile') {
      const real = tileOf(state, t.t === 'place' ? t.place : t.tile);
      // `Explore: S12 => W4c@S12w`: a Wild Star, its World, see [[World]] 4
      if (state.stars[real]) {
        decl.target = { kind: 'star', star: real };
        return withStars(sources(state, player, parts), [real]);
      }
      // the Tile laid of the 2 drawn, `none` for a failed Explore, see [[SpaceBag]] 3
      const laid = main.lists[1]?.[0];
      const lay = laid?.t === 'spec' ? laid.text : laid?.t === 'word' && laid.text === 'none' ? 'none' : undefined;
      decl.target = { kind: 'tile', id: real, ...(lay ? { lay } : {}) };
      return withStars(sources(state, player, parts, namedFrom(t.t === 'place' ? t.place : t.tile)), [real]);
    }
    const f = findCard(state, player, t, new Set());
    decl.target = { kind: 'card', card: f.uid, reveal: main.arrows[0] === '=>' };
    const star = locate(state, f.uid);
    return withStars(sources(state, player, parts), [onField(star) ? star.star : '']);
  }
  if (kind === 'extract') {
    // from a Space Deposit, the Star the route ends at, see [[Extract]] 3: the Goods tell it, `+2g@S12 from S21o3`,
    // or an arrow, `+1e from S21o3 -> S12`
    const tile = main.lists.flat().find((t) => t.t === 'place' && /o\d+$/.test(t.place));
    if (tile?.t === 'place') {
      const space = tileOf(state, tile.place);
      const gain = main.lists.flat().find((t) => t.t === 'amount' && /^\+?\d+g@/.test(t.text));
      const after = main.lists[1]?.[0];
      const end = gain?.t === 'amount' ? /@S((?:[+-]?\d){2})$/.exec(gain.text)?.[1] : after?.t === 'place' ? /^S((?:[+-]?\d){2})$/.exec(after.place)?.[1] : undefined;
      return withStars(sources(state, player, parts, namedFrom(tile.place)), [space], (d) => {
        if (end && end !== d.source) d.to = end;
      });
    }
    // `Extract: +1e from W6s@S12w`, `+2g@S00 from W4c@S12w`: the gain tells the Resource, the Deposits the Destination
    const dep = main.lists.flat().find((t) => t.t === 'card');
    if (!dep) throw new NotationError('Extract: the gain and its Deposits, `Extract: +1e from W6s@S12w`');
    const gain = main.lists.flat().find((t) => t.t === 'amount' && /^\+?\d+[eg](@|$)/.test(t.text));
    if (gain?.t === 'amount') decl.resource = /^\+?\d+g/.test(gain.text) ? 'goods' : 'energy';
    const loc = locate(state, findCard(state, player, dep, new Set()).uid);
    return withStars(sources(state, player, parts), [onField(loc) ? loc.star : '']);
  }
  if (kind === 'landing') {
    // `Landing: S2m@S21u1,T1m@S21u2 -> Discard`; with Teleport one goes elsewhere, see [[Teleport]] 2:
    // `Landing with Teleport: S2m@S21u1 -> S12u3, T1m@S21u2 -> Discard`, `-> Hand`, `-> Reserve`
    const landed = new Set<string>();
    for (const c of cs) {
      const found = cardsOf(state, player, c.lists[0], landed).map((x) => x.found.uid);
      const to = c.lists[1]?.[0];
      const place = to?.t === 'place' ? to.place : undefined;
      if (!place || place === 'Discard') continue;
      const star = /^S((?:[+-]?\d){2})(?:u(\d+))?$/.exec(place);
      if (found.length !== 1 || !words.includes('Teleport') || !(place === 'Hand' || place === 'Reserve' || star))
        throw new NotationError('Landing: Units -> Discard, with Teleport one -> Hand, Reserve or a Star, `Landing with Teleport: S2m@S21u1 -> S12u3`');
      const where = star ? { zone: 'slot' as const, star: star[1], ...(star[2] ? { index: Number(star[2]) - 1 } : {}) } : { zone: place === 'Hand' ? ('hand' as const) : ('reserve' as const) };
      decl.teleport = { card: found[0], to: where };
    }
    decl.land = [...landed];
    const at = decl.land.length ? locate(state, decl.land[0]) : null;
    return withStars(sources(state, player, parts), [at?.zone === 'slot' ? at.star : '']);
  }
  if (kind === 'contact') {
    // `Contact: S12 => W4c@S12w`: the Wild Star
    const t = main.lists[0][0];
    const star = t?.t === 'place' ? /^S((?:[+-]?\d){2})$/.exec(t.place)?.[1] : undefined;
    if (!star) throw new NotationError('Contact: the Wild Star, `Contact: S12 => W4c@S12w`');
    return withStars(sources(state, player, parts), [star]);
  }
  if (kind === 'manage' && main.lists[0][0]?.t === 'place' && /o\d+$/.test(main.lists[0][0].place)) {
    // `Manage: S21o1 Space1r(+2g) => Belt2r+2g`: a Space on its Weak face restored, see [[Sector]]
    const id = tileOf(state, main.lists[0][0].place);
    decl.manage = [{ op: 'restore', space: id }];
    return withStars(sources(state, player, parts, namedFrom(main.lists[0][0].place)), [id]);
  }
  if (kind === 'barrier') {
    // `Barrier: S21o1 Space1r => Hidden`
    const t = main.lists[0][0];
    if (t?.t !== 'place') throw new NotationError('Barrier: the Sector Hidden again, `Barrier: S21o1 Space1r => Hidden`');
    return withStars(sources(state, player, parts, namedFrom(t.place)), [tileOf(state, t.place)]);
  }
  const outcome = cardsOf(state, player, main.lists[0], new Set());
  const target = outcome[0]?.found.uid;
  if (!target) throw new NotationError(`${name}: the card it plays on first`);
  const targetLoc = locate(state, target);
  const right = main.lists[1]?.[0];
  const rightPlace = right?.t === 'place' ? right.place : right?.t === 'card' ? right.at : undefined;
  const stars = controlled(state, player);
  if (kind === 'research') {
    if (targetLoc.zone !== 'laboratory') throw new NotationError('Research: a card of a Laboratory pile, `S4m@Lab1 -> Fac1`');
    const step = (pile: number, place: string | undefined, uid?: string): ResearchMove => {
      const lab = place ? /^Lab(\d+)$/.exec(place) : null;
      const fac = place ? /^Fac(\d+)$/.exec(place) : null;
      // with Invent a card below the top, see [[Invent]]
      const deep = uid && words.includes('Invent') && state.homes[player].laboratory[pile]?.cards.at(-1) !== uid ? { card: uid } : {};
      return { pile, ...deep, ...(lab ? { toLab: Number(lab[1]) - 1 } : {}), ...(fac ? { toFactory: Number(fac[1]) - 1 } : {}) };
    };
    decl.research = step(targetLoc.pile, rightPlace, target);
    // more cards of one Research, in order: `S4m@Lab1 -> Lab2, S3p@Lab1 -> Fac1`, a pile by its top card then
    const then: ResearchMove[] = [];
    for (const c of cs.slice(1)) {
      const t = c.lists[0][0];
      const at = t?.t === 'card' ? /^Lab(\d+)$/.exec(t.at ?? '') : null;
      if (!at) continue;
      const r = c.lists[1]?.[0];
      const named = words.includes('Invent') ? findCard(state, player, t, used).uid : undefined;
      then.push(step(Number(at[1]) - 1, r?.t === 'place' ? r.place : r?.t === 'card' ? r.at : undefined, named));
    }
    if (then.length) decl.research.then = then;
    const hub = hubTech(typeOf(card(state, target)));
    return withStars(sources(state, player, parts), [...hubStars(state, player, hub), ...stars]);
  }
  if (kind === 'create') {
    if (targetLoc.zone !== 'factory') throw new NotationError('Create: a card of a Factory pile, `S4m@Fac1 -> Discard`');
    const piles = outcome.map((o) => locate(state, o.found.uid)).map((l) => (l.zone === 'factory' ? l.pile : -1));
    decl.create = { piles: [piles[0]] };
    // more cards of one Create: `C2m@Fac4 -> S21s2, C2s@Fac4 -> S21s3`
    const extra = cs.slice(1).filter((c) => c.lists[0][0]?.t === 'card' && /^Fac\d+$/.test((c.lists[0][0] as { at?: string }).at ?? ''));
    for (const c of extra) {
      const l = locate(state, findCard(state, player, c.lists[0][0], used).uid);
      if (l.zone === 'factory') decl.create.piles.push(l.pile);
    }
    const slot = rightPlace ? /^S((?:[+-]?\d){2})s(\d+)$/.exec(rightPlace) : null;
    if (slot) decl.slots = { [target]: Number(slot[2]) - 1 };
    if (settle) {
      const ship = parts.find((p) => !p.hand && typeOf(card(state, p.found.uid)) === 'Ship' && p.term.t === 'card' && (p.term.gives ?? '').includes('Settle'));
      const settler = ship?.found.uid ?? parts.find((p) => !p.hand)?.found.uid;
      if (!settler) throw new NotationError('Create with Settle: the Ship with Settle is a participant');
      decl.create.settler = settler;
      // `C2m@Fac4 -> S12s1, S2c@S12u1 -> Fac2`: the Ship's Factory pile
      const back = cs.slice(1).map((c) => c.lists[1]?.[0]).find((t) => t?.t === 'place' && /^Fac\d+$/.test(t.place));
      if (back?.t === 'place') decl.create.settlerTo = Number(back.place.slice(3)) - 1;
      const at = locate(state, settler);
      return withStars(sources(state, player, parts), [at.zone === 'slot' ? at.star : '']);
    }
    // a Hyperstructure's Social half names its Star, `HS6c@Fac2 -> S21`, the Industrial one at a Shipyard, see [[Hyperstructure]] 4
    const only = rightPlace ? /^S((?:[+-]?\d){2})$/.exec(rightPlace) : null;
    const hyper = typeOf(card(state, target)) === 'Hyperstructure';
    const hubs = hyper ? [...hubStars(state, player, 'Academy'), ...hubStars(state, player, 'Shipyard')] : hubStars(state, player, createHubTech(typeOf(card(state, target))));
    const dests = slot ? [slot[1]] : only ? [only[1]] : [...hubs, ...stars];
    return withStars([...hubs, ...sources(state, player, parts)], dests);
  }
  if (kind === 'upgrade') {
    const fresh = right?.t === 'card' ? right : undefined;
    if (!fresh) throw new NotationError('Upgrade: the old card => the new one of a Factory pile, `C2s@S21s2 => C3s`');
    const pile = state.homes[player].factory.findIndex((p) => p.cards.length && cardName(card(state, p.cards[p.cards.length - 1]).def) === fresh.name);
    if (pile < 0) throw new NotationError(`no ${fresh.name} on top of a Factory pile`);
    const back = cs[1]?.lists[1]?.[0];
    // `B.Fac2`: a captured card goes back to the rival's pile
    const oldTo = back?.t === 'place' ? /^(?:[A-Z][a-z]{0,2}\.)?Fac(\d+)$/.exec(back.place) : null;
    decl.upgrade = { old: target, pile, ...(oldTo ? { oldTo: Number(oldTo[1]) - 1 } : {}) };
    const hub = hubTech(typeOf(card(state, target)));
    if (!onField(targetLoc)) throw new NotationError('Upgrade: a card on the Field, `C2s@S21s2 => C4s`');
    return withStars([...hubStars(state, player, hub), ...stars], [targetLoc.star]);
  }
  if (kind === 'recycle') {
    // `Recycle: T1m@S21u1 => 1g@S21, T1m->Fac1`: the card tells the Destination
    if (targetLoc.zone !== 'slot') throw new NotationError('Recycle: a card on the Field, `T1m@S21u1 => 1g@S21, T1m->Fac1`');
    const back = cs[1]?.lists[1]?.[0];
    const to = back?.t === 'place' ? /^Fac(\d+)$/.exec(back.place) : null;
    decl.recycle = { card: target, ...(to ? { to: Number(to[1]) - 1 } : {}) };
    return withStars(sources(state, player, parts), [targetLoc.star]);
  }
  if (kind === 'plusPile') {
    // `PlusPile: B6s@S21s1 -> Fac5`: the new pile's row
    if (!onField(targetLoc)) throw new NotationError('PlusPile: an own card on the Field -> Fac or Lab');
    decl.plusPile = { card: target, zone: rightPlace?.startsWith('Lab') ? 'laboratory' : 'factory' };
    return withStars(sources(state, player, parts), [targetLoc.star]);
  }
  if (kind === 'defection') {
    // `Defection: B.H6c@S12u1 -> Fac1, H6c@Lab2 -> Discard`
    if (targetLoc.zone !== 'slot') throw new NotationError('Defection: a rival Damaged Hero on the Field');
    decl.defection = { card: target };
    return withStars(sources(state, player, parts), [targetLoc.star]);
  }
  if (kind === 'recover') {
    if (targetLoc.zone !== 'slot') throw new NotationError('Recover: a Damaged card on the Field');
    decl.recover = { card: target };
    const hub = hubTech(typeOf(card(state, target)));
    return withStars([...hubStars(state, player, hub), ...stars], [targetLoc.star]);
  }
  // Manage: each clause an operation on a card or a pile
  const ops: ManageOp[] = [];
  let dest: string | undefined;
  // a managed card may take part as well
  const targets = new Set<string>();
  for (const c of cs) {
    const f = findCard(state, player, c.lists[0][0], targets);
    const loc = locate(state, f.uid);
    const to = c.lists[1]?.[0];
    if (c.arrows[0] === '=>') ops.push({ op: 'rotate', card: f.uid });
    else if (to?.t === 'place' && loc.zone === 'slot') {
      const s = /([us])(\d+)$/.exec(to.place);
      if (!s || s[1] !== loc.row[0]) throw new NotationError('Manage: a card shifts to a Slot of its row, `C4m@S00s2 -> S00s4`, `S2m@S00u1 -> S00u3`');
      ops.push({ op: 'shift', card: f.uid, slot: Number(s[2]) - 1 });
    } else if (to?.t === 'place' && (loc.zone === 'laboratory' || loc.zone === 'factory')) {
      const p = /^(?:Lab|Fac)(\d+)$/.exec(to.place);
      if (!p) throw new NotationError('Manage: a pile goes to another pile, `H4s@Lab2 -> Lab1`');
      ops.push({ op: loc.zone === 'laboratory' ? 'labShift' : 'factoryShift', from: loc.pile, to: Number(p[1]) - 1 });
    } else throw new NotationError('Manage: `X@place => X turned`, `X@S00s2 -> S00s4` or `X@Lab2 -> Lab1`');
    if (loc.zone === 'slot') dest ??= loc.star;
  }
  decl.manage = ops;
  return withStars(sources(state, player, parts), dest ? [dest] : [...hubStars(state, player, 'Academy'), ...hubStars(state, player, 'Shipyard'), ...stars]);
}
