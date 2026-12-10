// What a player may see: rival Hand, Reserve order, hidden tiles and cards, the World and Ancient decks are redacted.
import { isUnit } from './cards';
import { UNKNOWN_STRUCTURE, UNKNOWN_UNIT } from './cards';
import { setFace } from './face';
import { GALAXY } from './scenario';
import type { Card, PlayerId, State } from './types';

/** A State as one player sees it; engine helpers work on it with placeholder cards */
export type View = State & { viewer: PlayerId | null; undoable: number; redoable: number };

export function viewFor(state: State, viewer: PlayerId | null): View {
  const own = viewer === state.turn.player;
  const v: View = {
    ...structuredClone(state),
    viewer,
    undoable: own ? state.undo.length : 0,
    redoable: own ? (state.redo?.length ?? 0) : 0,
    rng: 0,
    undo: [],
    redo: [],
  };
  let n = 0;
  const placeholder = (owner: PlayerId, unit: boolean, face: Card['face'] = 'hidden'): string => {
    const uid = `?${owner}-${n++}`;
    v.cards[uid] = { uid, def: unit ? UNKNOWN_UNIT : UNKNOWN_STRUCTURE, owner, end: 'strong', face };
    return uid;
  };
  const drop = (uid: string) => delete v.cards[uid];

  for (const [player, home] of Object.entries(v.homes)) {
    home.reserve = home.reserve.map((uid) => (drop(uid), placeholder(player, true)));
    // Hand cards in a Combat stay in Hand until it resolves, they joined face up
    const open = new Set(v.combat?.entries.map((e) => e.card));
    // the Galaxy's Hand lies face up beside a Star: the World of a conquest, see [[Galaxy]] 6.2
    if (player !== viewer && player !== GALAXY) home.hand = home.hand.map((uid) => (open.has(uid) ? uid : (drop(uid), placeholder(player, true))));
  }
  for (const star of Object.values(v.stars)) {
    for (const row of ['units', 'structures'] as const) {
      star[row] = star[row].map((uid) => {
        if (!uid) return uid;
        const c = v.cards[uid];
        if (c.face !== 'hidden' || c.owner === viewer || (viewer && c.known?.includes(viewer))) return uid;
        // a Hidden card keeps its id: it can be targeted, see [[Hidden]]
        v.cards[uid] = { uid, def: isUnit(c) ? UNKNOWN_UNIT : UNKNOWN_STRUCTURE, owner: c.owner, end: 'strong', face: 'hidden' };
        return uid;
      });
    }
  }
  // a Hidden Space is unknown, its Length, Type and Price come together when its Tile is laid, see [[Sector]]
  for (const space of Object.values(v.spaces)) {
    if (space.revealed) continue;
    setFace(space, { type: 'normal', length: 1, cost: 1 });
  }
  // only the explorer sees the Tiles drawn, see [[SpaceBag]] 3
  if (v.pending?.kind === 'tile' && v.pending.player !== viewer) v.pending.offer = [];
  // the World and Ancient decks lie face down: only how many are left is seen, see [[EngineGaps]] 10
  if (v.worldDeck) v.worldDeck = v.worldDeck.map(() => '?World');
  if (v.ancients) v.ancients.deck = v.ancients.deck.map(() => 0);
  // a record shows the others what they see of it: `Draw: 5 Units`
  for (const e of v.log) {
    if (!e.seen) continue;
    if (e.player !== viewer) {
      e.text = e.seen.text;
      if (e.seen.lines) e.lines = e.seen.lines;
    }
    delete e.seen;
  }
  if (v.combat) {
    for (const e of v.combat.entries) {
      if (!e.secret || e.side === viewer) continue;
      // the Hidden card is seen by its Back in its Slot, what it gives is not
      e.use = undefined;
      e.end = undefined;
    }
  }
  return v;
}
