// First duel setup, see [[Scenario]] and [[StartDraw]].
import { cardDef } from './cards';
import { check } from './errors';
import { playerMarks } from './notation';
import { lit, record } from './record';
import { buildSpaces } from './field';
import { randomInt, shuffle } from './rng';
import { FIELD_ROWS, GALAXY, HOME_STAR, HOME_STARS, HOME_WORLD, SPACE, STAR_DECK, START, VOIDS } from './scenario';
import { drawCards } from './turn';
import { CARD_TYPES, type Card, type Home, type PlayerId, type State } from './types';

export interface GameOptions {
  seed?: number;
  /** a mark chosen before the start, else the first letter of the name, see [[Notation]] */
  players: { name: string; mark?: string }[];
  /** the player who moves first, else a random one */
  first?: PlayerId;
}

export function createGame(options: GameOptions): State {
  if (options.players.length !== 2) throw new Error('the first duel is for 2 players');
  const state: State = {
    version: 1,
    rng: (options.seed ?? Date.now()) | 0,
    players: options.players.map((p, i) => ({ id: `p${i + 1}`, name: p.name, mark: p.mark ?? playerMarks(options.players.map((x) => x.name))[i], faction: i === 0 ? 'Human' : 'Alien', over: false })),
    cards: {},
    homes: {},
    stars: {},
    spaces: {},
    turn: { player: 'p1', number: 1, played: 0, line: 0 },
    combat: null,
    pending: null,
    twilight: null,
    winner: null,
    log: [],
    undo: [],
    redo: [],
  };
  setupField(state);
  for (const [i, p] of state.players.entries()) setupHome(state, p.id, HOME_STARS[i]);

  // P27 f: the first player is random and draws a smaller Hand
  const marks = state.players.map((p) => p.mark);
  check(new Set(marks).size === marks.length && !marks.includes('G'), 'the players choose distinct marks, G is the Galaxy');
  if (options.first) check(state.players.some((p) => p.id === options.first), `no player ${options.first}`);
  const first = options.first ?? state.players[randomInt(state, state.players.length)].id;
  state.turn.player = first;
  for (const p of state.players) drawCards(state, p.id, p.id === first ? START.firstHand : START.handSize);
  record(state, first, lit('starts'), [], { play: 0 });
  return state;
}

function setupField(state: State): void {
  const deck = shuffle(state, [...STAR_DECK]);
  FIELD_ROWS.forEach((ids, row) =>
    ids.forEach((id, col) => {
      const home = HOME_STARS.indexOf(id);
      const def = home >= 0 ? HOME_STAR : deck.pop()!;
      state.stars[id] = {
        id,
        row,
        col,
        home: home >= 0 ? `p${home + 1}` : undefined,
        revealed: home >= 0,
        def,
        units: Array(def.units).fill(null),
        structures: Array(def.structures).fill(null),
        world: null,
      };
      // only the home Stars start with a World, the others are Wild
      if (home >= 0) {
        const uid = `w${id}`;
        state.cards[uid] = { uid, def: HOME_WORLD.id, owner: GALAXY, end: 'strong', face: 'front' };
        state.stars[id].world = uid;
      }
    }),
  );
  for (const seed of buildSpaces(FIELD_ROWS)) {
    const isVoid = seed.sides.some((s) => VOIDS[s.star]?.includes(s.bearing));
    state.spaces[seed.id] = {
      ...seed,
      revealed: isVoid,
      type: isVoid ? 'void' : 'normal',
      length: SPACE.length,
      cost: SPACE.cost,
    };
  }
}

function setupHome(state: State, player: PlayerId, homeStar: string): void {
  // opaque card ids, so ids of hidden cards don't tell what they are
  const defs = [
    ...START.reserve,
    ...START.homeStar,
    ...CARD_TYPES.flatMap((t) => START.factory[t] ?? []),
    ...CARD_TYPES.flatMap((t) => START.laboratory[t] ?? []),
  ];
  const numbers = shuffle(
    state,
    defs.map((_, i) => i + 1),
  );
  const uids = new Map<string, string>();
  defs.forEach((def, i) => {
    cardDef(def);
    const uid = `${player}-${String(numbers[i]).padStart(2, '0')}`;
    state.cards[uid] = { uid, def, owner: player, end: 'strong', face: 'front' } satisfies Card;
    uids.set(def, uid);
  });
  const id = (def: string) => uids.get(def)!;
  const home: Home = {
    hand: [],
    reserve: shuffle(state, START.reserve.map(id)),
    discard: [],
    history: [],
    factory: CARD_TYPES.map((type) => ({ type, cards: (START.factory[type] ?? []).map(id) })),
    laboratory: CARD_TYPES.map((type) => ({ type, cards: (START.laboratory[type] ?? []).map(id) })),
    energy: 0,
  };
  state.homes[player] = home;
  // spread over the Slots, so neither is overlapped, see [[Slot]] 5
  const slots = state.stars[homeStar].structures;
  START.homeStar.forEach((def, i) => (slots[Math.round((i * (slots.length - 1)) / Math.max(1, START.homeStar.length - 1))] = id(def)));
}
