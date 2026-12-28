// First duel [[Scenario]]: field, Star Slots and [[Setup]].
// Values the docs don't set yet are marked ASSUMPTION, change them here.
import deck from './data/deck.json';
import type { BagRow, CardDef, OpeningDef, ScenarioId, StarDef } from './types';

export type { BagRow };

/** Field rows of Star ids, see [[Scenario]] 3.2 */
export const FIELD_ROWS = [
  ['00', '01'],
  ['10', '11', '12'],
  ['20', '21'],
];

/** Home Stars in seat order, see [[Scenario]] 3.3 */
export const HOME_STARS = ['21', '00'];

/** [[Void]]s keep the home Stars apart: Star and bearings, as in game.png, the Weak faces of [[SpaceBag]] 7 */
export const START_SPACES: Record<string, number[]> = {
  '11': [1, 4, 5, 6, 7, 10, 11, 12],
};

/** The [[Duel]]'s Tiles, one for each Hidden Space and the start's: the list of [[SpaceBag]], as deck.json has it */
export const SPACE_BAG = deck.spaceBag as BagRow[];

/** The Tile the [[Duel]] lays at the start on the Spaces of START_SPACES, on its Weak face, a Void: `Nebula1r+1e`, see
 * [[Duel]] 6.1, [[SpaceBag]] 7 */
export const SPACE_START = 'Nebula1r+1e';

/** ASSUMPTION: the Cost of a [[PlusPile|Plus Pile]], the rules don't set it yet, Backlog I:94c: the card itself pays */
export const PLUS_PILE_COST = 0;

/** Slots of each Star, Unit+Structure, see [[Duel]] 4: Stars are open tiles, see [[Wild]] */
export const STAR_SLOTS: Record<string, StarDef> = {
  '00': { units: 5, structures: 5 },
  '01': { units: 3, structures: 5 },
  '10': { units: 5, structures: 3 },
  '11': { units: 5, structures: 5 },
  '12': { units: 5, structures: 3 },
  '20': { units: 3, structures: 5 },
  '21': { units: 5, structures: 5 },
};

/** The [[Scenario]]s the engine plays, by the names of their pages: the first one is the default */
export const SCENARIOS: { id: ScenarioId; name: string; about: string }[] = [
  { id: 'duel', name: 'Duel', about: 'Worlds to open, a Galaxy that sleeps' },
  { id: 'galaxy', name: 'Galaxy Duel', about: 'the whole Galaxy deck: its cards wake as you explore' },
];

/** The non-player [[Faction]], see [[Galaxy]] 1 */
export const GALAXY = 'galaxy';

/**
 * The Homeworld of the games recorded before 2026-11-29: a World of the Galaxy, HW2s/1s: +1e / -. A game
 * puts the Faction's Academy into the World slot instead, see [[Setup]] 3
 */
export const HOME_WORLD: CardDef = {
  id: 'Homeworld 2S',
  type: 'Colony',
  strong: { level: 2, extraCost: 0, klass: 'S', primary: [{ kind: 'plus', what: 'energy', n: 1 }], secondary: [] },
  weak: { level: 1, extraCost: 0, klass: 'S', primary: [], secondary: [] },
  prerequisites: [],
  culturePoints: 0,
};

/** **Starting cards** of [[Deck]]: Ships 1/0, one per Class */
export const STARTING_CARDS = ['Ship 1M', 'Ship 1C', 'Ship 1P', 'Ship 1S'];

/**
 * [[Setup]] by RulesReview P27, Guidance G1: the whole Faction deck is dealt.
 */
export const START = {
  /** all Ships and Tools up to Level 2 and two Heroes 2/1, the default ones: an [[Opening]] chooses its own */
  reserve: [...STARTING_CARDS, 'Ship 2M', 'Ship 2C', 'Ship 2P', 'Ship 2S', 'Tool 1M', 'Tool 1C', 'Tool 1P', 'Tool 1S', 'Tool 2M', 'Tool 2C', 'Tool 2P', 'Tool 2S', 'Hero 2M', 'Hero 2P'],
  /** the Heroes of the Reserve when the [[Opening]] chooses none, the random deal's, see [[Opening]] 3 */
  heroes: ['Hero 2M', 'Hero 2P'],
  /** the Academy in the World slot of the home Star, its Homeworld, see [[Setup]] 3 */
  homeWorld: 'Colony 2C',
  /** the Shipyard in the last Structure Slot */
  homeStar: ['Base 2P'],
  /** Energy in Hand at the start, see [[Setup]] 6 */
  energy: 5,
  /** see [[Factory]] 1 */
  factoryPiles: 4,
  /** see [[Laboratory]] 1 */
  laboratoryPiles: 5,
  handSize: 5,
  firstHand: 3,
};

/** The named [[Opening]]s of rules/Opening.md, as deck.json has them: Warp Wake first */
export const OPENINGS = deck.openings as OpeningDef[];
