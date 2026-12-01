// First duel setup, see [[Scenario]] and [[Setup]].
import { allCardDefs, cardDef } from './cards';
import { check } from './errors';
import { playerMarks } from './notation';
import { lit, record } from './record';
import { buildSpaces } from './field';
import { randomInt, shuffle } from './rng';
import { FIELD_ROWS, HOME_STARS, SPACE, SPACE_BAG, STAR_SLOTS, START, VOIDS } from './scenario';
import { drawCards } from './turn';
import { type Card, type Home, type PlayerId, type State } from './types';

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
  FIELD_ROWS.forEach((ids, row) =>
    ids.forEach((id, col) => {
      const home = HOME_STARS.indexOf(id);
      const def = STAR_SLOTS[id];
      state.stars[id] = {
        id,
        row,
        col,
        home: home >= 0 ? `p${home + 1}` : undefined,
        def,
        units: Array(def.units).fill(null),
        structures: Array(def.structures).fill(null),
        world: null,
      };
    }),
  );
  // the Space bag is shuffled on a stream of its own: the Decks deal as before, see [[SpaceBag]]
  const bag = shuffle(
    { rng: (state.rng ^ 0x2545f491) | 0 } as State,
    SPACE_BAG.flatMap(({ n, ...tile }) => Array.from({ length: n }, () => tile)),
  );
  for (const seed of buildSpaces(FIELD_ROWS)) {
    const isVoid = seed.sides.some((s) => VOIDS[s.star]?.includes(s.bearing));
    if (isVoid) {
      state.spaces[seed.id] = { ...seed, revealed: true, type: 'void', length: SPACE.length, cost: SPACE.cost };
      continue;
    }
    // the bag lies on the Hidden Spaces: an Explore draws a Space's own Tile and another, see [[SpaceBag]] 3
    const tile = bag.pop();
    check(tile, 'the Space bag holds a Tile for every Hidden Space');
    state.spaces[seed.id] = { ...seed, revealed: false, type: tile!.type, length: tile!.length, cost: tile!.price, ...(tile!.deposit ? { deposit: { ...tile!.deposit } } : {}) };
  }
}

function setupHome(state: State, player: PlayerId, homeStar: string): void {
  // opaque card ids, so ids of hidden cards don't tell what they are
  // the whole Faction deck: the Reserve and the Home Star are set, the rest goes by Prerequisites, see [[Setup]] 4, 5
  const set = new Set([...START.reserve, START.homeWorld, ...START.homeStar]);
  const rest = allCardDefs().filter((d) => !set.has(d.id));
  const factory = rest.filter((d) => d.prerequisites.length === 0).map((d) => d.id);
  const laboratory = rest.filter((d) => d.prerequisites.length > 0).map((d) => d.id);
  const defs = [...set, ...factory, ...laboratory];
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
    factory: deal(shuffle(state, factory.map(id)), START.factoryPiles).map((cards) => ({ cards })),
    laboratory: deal(shuffle(state, laboratory.map(id)), START.laboratoryPiles).map((cards) => ({ cards })),
    energy: START.energy,
  };
  state.homes[player] = home;
  // the Academy is the Homeworld in the World slot, the Shipyard in the last Slot, overlapped by none, see [[Slot]] 5
  const star = state.stars[homeStar];
  star.world = id(START.homeWorld);
  START.homeStar.forEach((def, i) => (star.structures[star.structures.length - 1 - i] = id(def)));
}

/** shuffled cards dealt one by one into n piles, see [[Setup]] 4, 5 */
function deal(cards: string[], n: number): string[][] {
  const piles: string[][] = Array.from({ length: n }, () => []);
  cards.forEach((c, i) => piles[i % n].push(c));
  return piles;
}
