// First duel setup, see [[Scenario]] and [[Setup]].
import { allCardDefs, cardDef } from './cards';
import { check } from './errors';
import { lit, record } from './record';
import { buildSpaces } from './field';
import { randomInt, shuffle } from './rng';
import { FIELD_ROWS, HOME_STARS, OPENINGS, SCENARIOS, SPACE_BAG, SPACE_START, STAR_SLOTS, START, START_SPACES } from './scenario';
import { cardName, playerMarks, spaceSpec } from './notation';
import { drawCards } from './turn';
import { setupGalaxy } from './galaxy';
import { bagTile, setFace, weakFace } from './face';
import { type Card, type Home, type Opening, type OpeningDef, type PlayerId, type ScenarioId, type Space, type State } from './types';

export interface GameOptions {
  seed?: number;
  /**
   * a mark chosen before the start, else the first letter of the name, see [[Notation]];
   * the [[Opening]], else the random deal
   */
  players: { name: string; mark?: string; opening?: Opening }[];
  /** the [[Scenario]], the [[Duel]] by default */
  scenario?: ScenarioId;
  /** the player who moves first, else a random one */
  first?: PlayerId;
}

export function createGame(options: GameOptions): State {
  if (options.players.length !== 2) throw new Error('the first duel is for 2 players');
  check(!options.scenario || SCENARIOS.some((x) => x.id === options.scenario), `no Scenario ${options.scenario}`);
  const state: State = {
    version: 2,
    scenario: options.scenario ?? 'duel',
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
  // the Openings are prepared in secret and revealed together, see [[Opening]] 2
  const openings = options.players.map((p) => resolveOpening(p.opening));
  for (const [i, p] of state.players.entries()) setupHome(state, p.id, HOME_STARS[i], openings[i]);
  for (const [i, p] of state.players.entries()) recordOpening(state, p.id, openings[i]);
  // the Galaxy's Home: the Galaxy Reserve of the Scenario, see [[Galaxy]] 3, 6
  setupGalaxy(state);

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
  const tiles = shuffle({ rng: (state.rng ^ 0x2545f491) | 0 } as State, SPACE_BAG.flatMap((r) => Array.from({ length: r.n }, () => bagTile(r))));
  // the Tiles laid at the start lie on their Weak face: the Voids around 11, taken out of the bag, see [[Duel]] 6.1
  const start = tiles.filter((t) => spaceSpec(t) === SPACE_START);
  const bag = tiles.filter((t) => spaceSpec(t) !== SPACE_START);
  for (const seed of buildSpaces(FIELD_ROWS)) {
    const placed = seed.sides.some((s) => START_SPACES[s.star]?.includes(s.bearing));
    const tile = placed ? start.pop() : bag.pop();
    check(tile, placed ? 'the Duel lays a Tile on every Sector it places' : 'the Space bag holds a Tile for every Hidden Sector');
    // the bag lies on the Hidden Spaces: an Explore draws a Space's own Tile and another, see [[SpaceBag]] 3
    const space = { ...seed, revealed: placed } as Space;
    setFace(space, placed ? weakFace(tile!)! : tile!, placed ? tile! : undefined);
    state.spaces[seed.id] = space;
  }
  check(!start.length, 'the Duel places every Tile it lays at the start');
  check(!bag.length, 'the Space bag holds a Tile for every Hidden Sector, no more');
}

function setupHome(state: State, player: PlayerId, homeStar: string, opening: Opening): void {
  // opaque card ids, so ids of hidden cards don't tell what they are
  // the whole Faction deck: the Reserve and the Home Star are set, the rest goes by Prerequisites, see [[Setup]] 4, 5
  const { reserve, factory, laboratory } = openingCards(opening.heroes);
  const defs = [...new Set([...reserve, START.homeWorld, ...START.homeStar]), ...factory, ...laboratory];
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
  // the piles as the Opening stacks them, else shuffled and dealt, see [[Opening]] 3
  const piles = (defs: string[], stacked: string[][] | undefined, n: number) => (stacked ?? deal(shuffle(state, defs), n)).map((cards) => ({ cards: cards.map(id) }));
  const home: Home = {
    hand: [],
    reserve: shuffle(state, reserve.map(id)),
    discard: [],
    history: [],
    factory: piles(factory, opening.factory, START.factoryPiles),
    laboratory: piles(laboratory, opening.laboratory, START.laboratoryPiles),
    energy: START.energy,
  };
  state.homes[player] = home;
  // the Academy is the Homeworld in the World slot, the Shipyard in the last Slot, overlapped by none, see [[Slot]] 5
  const star = state.stars[homeStar];
  star.world = id(START.homeWorld);
  START.homeStar.forEach((def, i) => (star.structures[star.structures.length - 1 - i] = id(def)));
}

/** The Heroes 2/1 an [[Opening]] may choose: no Prerequisites, see [[Setup]] 1.1 */
export const openingHeroes = (): string[] => allCardDefs().filter((d) => d.type === 'Hero' && d.prerequisites.length === 0).map((d) => d.id);

/**
 * The Faction deck for a choice of Heroes: the Reserve, then the cards of the Factory, without
 * [[Prerequisites]], and of the Laboratory, with them, see [[Setup]] 4, 5
 */
export function openingCards(heroes: string[] = START.heroes): { reserve: string[]; factory: string[]; laboratory: string[] } {
  const reserve = [...START.reserve.filter((d) => !START.heroes.includes(d)), ...heroes];
  const set = new Set([...reserve, START.homeWorld, ...START.homeStar]);
  const rest = allCardDefs().filter((d) => !set.has(d.id));
  return {
    reserve,
    factory: rest.filter((d) => d.prerequisites.length === 0).map((d) => d.id),
    laboratory: rest.filter((d) => d.prerequisites.length > 0).map((d) => d.id),
  };
}

/** A named Opening of rules/Opening.md */
export const namedOpening = (name: string): OpeningDef | undefined => OPENINGS.find((o) => o.name === name);

/**
 * The Opening to play: a name alone takes the named one, see [[Opening]] 3; checks the Heroes are 2
 * Heroes 2/1 and the piles stack every card of their row, the Factory and the Laboratory both or neither
 */
export function resolveOpening(opening: Opening = {}): Opening {
  const named = opening.name && !opening.factory && !opening.laboratory && !opening.heroes ? namedOpening(opening.name) : undefined;
  const o: Opening = named ? structuredClone(named) : { ...opening };
  const heroes = o.heroes ?? START.heroes;
  check(heroes.length === START.heroes.length && new Set(heroes).size === heroes.length, `an Opening chooses ${START.heroes.length} distinct Heroes`);
  for (const h of heroes) check(openingHeroes().includes(h), `${h} is no Hero 2/1 to start with`);
  check(!o.factory === !o.laboratory, 'an Opening stacks both the Factory and the Laboratory, or neither');
  if (o.factory && o.laboratory) {
    const cards = openingCards(heroes);
    const same = (piles: string[][], want: string[]) => JSON.stringify(piles.flat().sort()) === JSON.stringify([...want].sort());
    check(o.factory.length === START.factoryPiles, `the Factory has ${START.factoryPiles} piles`);
    check(o.laboratory.length === START.laboratoryPiles, `the Laboratory has ${START.laboratoryPiles} piles`);
    check(same(o.factory, cards.factory), 'the Factory holds every card without Prerequisites, and only those');
    check(same(o.laboratory, cards.laboratory), 'the Laboratory holds every card with Prerequisites, and only those');
  }
  return o;
}

/** The record of an Opening, revealed at the start: its name, the cards each pile takes bottom first, see [[Notation]] Game 2.1 */
function recordOpening(state: State, player: PlayerId, opening: Opening): void {
  const home = state.homes[player];
  const names = (uids: string[]) => uids.map((u) => cardName(state.cards[u].def)).join(',');
  const heroes = (opening.heroes ?? START.heroes).map((d) => cardName(d)).join(',');
  const pile = (row: string) => (p: { cards: string[] }, i: number) => (p.cards.length ? lit(`${names(p.cards)} -> ${row}${i + 1}`) : null);
  const lines = [lit(`${heroes} -> Reserve`), ...home.factory.map(pile('Fac')), ...home.laboratory.map(pile('Lab'))].filter((l) => !!l);
  const name = opening.name ?? (opening.factory ? 'custom' : 'Random deal');
  record(state, player, lit(`Opening: ${name}`), lines, { play: 0 });
}

/** shuffled cards dealt one by one into n piles, see [[Setup]] 4, 5 */
function deal(cards: string[], n: number): string[][] {
  const piles: string[][] = Array.from({ length: n }, () => []);
  cards.forEach((c, i) => piles[i % n].push(c));
  return piles;
}
