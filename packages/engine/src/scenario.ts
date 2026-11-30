// First duel [[Scenario]]: field, Star Slots and [[Setup]].
// Values the docs don't set yet are marked ASSUMPTION, change them here.
import type { CardDef, Resource, SpaceType, StarDef } from './types';

/** Field rows of Star ids, see [[Scenario]] 3.2 */
export const FIELD_ROWS = [
  ['00', '01'],
  ['10', '11', '12'],
  ['20', '21'],
];

/** Home Stars in seat order, see [[Scenario]] 3.3 */
export const HOME_STARS = ['21', '00'];

/** [[Void]]s keep the home Stars apart: Star and bearings, as in game.png */
export const VOIDS: Record<string, number[]> = {
  '11': [1, 4, 5, 6, 7, 10, 11, 12],
};

/** First duel Spaces had length 1 and Explore Cost 1, as the old games and the tests lay them */
export const SPACE = { length: 1, cost: 1 };

/** A row of the [[SpaceBag]] table: how many Tiles of a Type and Length, their Price, the Deposit */
export interface BagRow {
  type: SpaceType;
  length: number;
  price: number;
  n: number;
  deposit?: { resource: Resource; n: number };
}

const goods = (n: number) => ({ resource: 'goods' as const, n });
const energy = (n: number) => ({ resource: 'energy' as const, n });

/** The [[Duel]]'s 52 Tiles, one for each Hidden Space, see [[SpaceBag]] */
export const SPACE_BAG: BagRow[] = [
  { type: 'normal', length: 1, price: 3, n: 9 },
  { type: 'normal', length: 2, price: 2, n: 5 },
  { type: 'normal', length: 3, price: 1, n: 3 },
  { type: 'normal', length: 4, price: 1, n: 2 },
  { type: 'belt', length: 1, price: 4, n: 3, deposit: goods(1) },
  { type: 'belt', length: 2, price: 4, n: 3, deposit: goods(2) },
  { type: 'belt', length: 3, price: 3, n: 3, deposit: goods(2) },
  { type: 'nebula', length: 2, price: 4, n: 1, deposit: energy(1) },
  { type: 'nebula', length: 3, price: 3, n: 1, deposit: energy(1) },
  { type: 'nebula', length: 4, price: 4, n: 1, deposit: energy(2) },
  { type: 'quasar', length: 1, price: 4, n: 1 },
  { type: 'quasar', length: 2, price: 3, n: 1 },
  { type: 'quasar', length: 3, price: 2, n: 1 },
  { type: 'pulsar', length: 1, price: 3, n: 2 },
  { type: 'pulsar', length: 2, price: 2, n: 1 },
  { type: 'hyperpass', length: 1, price: 5, n: 2 },
  { type: 'cache', length: 1, price: 4, n: 2 },
  { type: 'void', length: 1, price: 1, n: 4 },
  { type: 'void', length: 2, price: 1, n: 2 },
  { type: 'void', length: 3, price: 1, n: 1 },
  { type: 'void', length: 4, price: 1, n: 1 },
  { type: 'blackhole', length: 0, price: 2, n: 3 },
];

/** The Goods a [[Cache]] gives its explorer */
export const CACHE_GOODS = 2;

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

/** Owner of the cards of no [[Faction]]: the [[World]]s */
export const GALAXY = 'galaxy';

/**
 * The Homeworld of saves from before 2026-11-29: a World of the Galaxy, HW2s/1s: +1e / -. A new game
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

/** [[Ancient]] deck of [[Duel]] 8: the Levels, four of each */
export const ANCIENTS = [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3];

/** **Starting cards** of [[Deck]]: Ships 1/0, one per Class */
export const STARTING_CARDS = ['Ship 1M', 'Ship 1C', 'Ship 1P', 'Ship 1S'];

/**
 * [[Setup]] by RulesReview P27, Guidance G1: the whole Faction deck is dealt.
 */
export const START = {
  /** all Ships and Tools up to Level 2 and two Heroes 2/1 */
  reserve: [...STARTING_CARDS, 'Ship 2M', 'Ship 2C', 'Ship 2P', 'Ship 2S', 'Tool 1M', 'Tool 1C', 'Tool 1P', 'Tool 1S', 'Tool 2M', 'Tool 2C', 'Tool 2P', 'Tool 2S', 'Hero 2M', 'Hero 2P'],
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
