import { expect } from 'vitest';
import { apply, createGame, entryLines, galaxyPlaces, moveCard, readMove, type ActionDecl, type Boost, type Location, type Move, type PlayerId, type ScenarioId, type State } from '../src';
import { setFace } from '../src/face';
import { spaceAt } from '../src/field';
import { GALAXY } from '../src/scenario';

/** A [[Duel]], or a [[GalaxyDuel|Galaxy Duel]] with the whole Galaxy deck */
export function game(seed = 1, scenario?: ScenarioId): State {
  const s = createGame({ seed, scenario, players: [{ name: 'Ann' }, { name: 'Bob' }] });
  s.turn.player = 'p1';
  plainSpaces(s);
  return s;
}

/** Every Hidden Space a plain Space1r of Price 1, as the first duel laid them: the tests count on it, see [[SpaceBag]] */
export function plainSpaces(s: State): void {
  for (const sp of Object.values(s.spaces)) {
    if (sp.revealed) continue;
    setFace(sp, { type: 'normal', length: 1, cost: 1 });
  }
}

export function uid(state: State, player: PlayerId, def: string): string {
  const c = Object.values(state.cards).find((c) => c.owner === player && c.def === def);
  if (!c) throw new Error(`no ${def} of ${player}`);
  return c.uid;
}

/** Put a card somewhere, as a test setup */
export function put(state: State, player: PlayerId, def: string, to: Location): string {
  const id = uid(state, player, def);
  moveCard(state, id, to);
  return id;
}

export const toHand = (state: State, player: PlayerId, def: string) => put(state, player, def, { zone: 'hand', player });

export function toSlot(state: State, player: PlayerId, def: string, star: string, index?: number): string {
  const id = uid(state, player, def);
  const row = ['Ship', 'Hero', 'Tool'].includes(def.split(' ')[0]) ? 'units' : 'structures';
  const slots = state.stars[star][row];
  moveCard(state, id, { zone: 'slot', star, row, index: index ?? slots.indexOf(null) });
  return id;
}

/** Give a [[Wild]] Star a World of the Galaxy, as a test setup without an Action that opens it */
export function giveWorld(state: State, star: string, def = 'World 2P'): string {
  const id = `w${star}`;
  state.cards[id] = { uid: id, def, owner: GALAXY, end: 'strong', face: 'front' };
  state.stars[star].world = id;
  return id;
}

/** Put Galaxy cards on top of the Galaxy Reserve, the first drawn first, as a test setup */
export function galaxyTop(state: State, defs: string[]): string[] {
  const reserve = state.homes[GALAXY].reserve;
  const uids = defs.map((def) => {
    const uid = reserve.find((u) => state.cards[u].def === def);
    if (!uid) throw new Error(`no ${def} in the Galaxy Reserve`);
    reserve.splice(reserve.indexOf(uid), 1);
    return uid;
  });
  reserve.push(...[...uids].reverse());
  return uids;
}

/** The rival places the Galaxy cards drawn: each on its Strong End into the first Galaxy Star with room, near first, else to the Galaxy Discard */
export function placeGalaxy(state: State): State {
  let s = state;
  while (s.pending?.kind === 'galaxy') {
    const p = s.pending;
    const uid = p.cards[0];
    const places = galaxyPlaces(s, uid);
    const star = [...p.near, ...places].find((x) => places.includes(x));
    s = ok(s, p.player, { type: 'galaxy', card: uid, end: 'strong', ...(star ? { star } : {}) });
  }
  return s;
}

/** Empty both Hands into Reserve, so a test controls what is in Hand */
export function clearHands(state: State): void {
  for (const [p, home] of Object.entries(state.homes)) if (p !== GALAXY) home.reserve.push(...home.hand.splice(0));
}

export function revealBetween(state: State, star: string, bearings: number[]): string[] {
  return bearings.map((b) => {
    const id = spaceAt(state, star, b)!;
    state.spaces[id].revealed = true;
    return id;
  });
}

export function ok(state: State, player: PlayerId, move: Move): State {
  const res = apply(state, player, move);
  if (!res.ok) throw new Error(res.error);
  readsAsWritten(state, player, move, res.state);
  return res.state;
}

/** Moves a player writes in [[Notation]]: the first line of the record, an Action with its Participants line */
const WRITTEN = new Set<Move['type']>(['takeoff', 'action', 'openWorld', 'galaxy', 'combatAdd', 'combatPass', 'combatRetreat', 'immediate', 'discard', 'reveal', 'pickTile', 'intercept', 'counter', 'combatDamage', 'combatDestroy']);

/** The record of a move, read back as a move, plays the same record, see [[Notation]] Reading */
export function readsAsWritten(before: State, player: PlayerId, move: Move, after: State): void {
  if (!WRITTEN.has(move.type)) return;
  const fresh = after.log.slice(before.log.length);
  const own = fresh.find((e) => e.player === player);
  if (!own) return;
  const text = [own.text, ...((move.type === 'action' || ((move.type === 'pickTile' || move.type === 'openWorld') && move.action)) && own.lines ? [own.lines[0]] : [])].join('\n');
  let read: Move;
  try {
    read = readMove(before, player, text);
  } catch (e) {
    throw new Error(`${(e as Error).message}, reading:\n${text}`);
  }
  const again = apply(before, player, read);
  expect(again.ok ? null : again.error, text).toBeNull();
  if (!again.ok) return;
  const lines = (s: State) => s.log.slice(before.log.length).flatMap((e) => entryLines(s, e));
  expect(lines(again.state), text).toEqual(lines(after));
}

export function err(state: State, player: PlayerId, move: Move): string {
  const res = apply(state, player, move);
  expect(res.ok, 'the move should fail').toBe(false);
  return (res as { error: string }).error;
}

export const action = (a: Partial<ActionDecl> & Pick<ActionDecl, 'kind' | 'starter' | 'source' | 'destination'>): Move => ({
  type: 'action',
  action: { starterEnd: 'strong', starterUse: 'primary', participants: [], ...a },
});

/** A [[Boost]] paid by Energy from Hand, to the Power of the Action's Class unless named */
export const energy = (n: number, to: Boost['to'] = 'power'): Boost => ({ to, tokens: [{ n }] });

/** A [[Boost]] paid by the Goods of a Star */
export const goods = (n: number, star: string, to: Boost['to'] = 'power'): Boost => ({ to, tokens: [{ n, goods: star }] });
