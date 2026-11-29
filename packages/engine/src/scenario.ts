// First duel [[Scenario]]: field, Star Slots and [[StartDraw]].
// Values the docs don't set yet are marked ASSUMPTION, change them here.
import type { CardDef, CardType, StarDef } from './types';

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

/** First duel Spaces have length 1, see [[Scenario]] 3.4. ASSUMPTION: Explore Cost = length */
export const SPACE = { length: 1, cost: 1 };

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
 * puts the Faction's Academy into the World slot instead, see [[StartDraw]] 3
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
 * [[StartDraw]] by RulesReview P27, Guidance G1.
 * ASSUMPTION: no Hyperstructures and Level 6-8 cards yet.
 */
export const START = {
  /** all Ships and Tools up to Level 2 and two Heroes 2/1 */
  reserve: [...STARTING_CARDS, 'Ship 2M', 'Ship 2C', 'Ship 2P', 'Ship 2S', 'Tool 1M', 'Tool 1C', 'Tool 1P', 'Tool 1S', 'Tool 2M', 'Tool 2C', 'Tool 2P', 'Tool 2S', 'Hero 2M', 'Hero 2P'],
  /** the Academy in the World slot of the home Star, its Homeworld, see [[StartDraw]] 3 */
  homeWorld: 'Colony 2C',
  /** the Shipyard in the last Structure Slot */
  homeStar: ['Base 2P'],
  /** Energy in Hand at the start, see [[StartDraw]] 6 */
  energy: 5,
  /** one pile per Type, top card last */
  factory: {
    Ship: [],
    Hero: ['Hero 2C', 'Hero 2S'],
    Base: ['Base 2S', 'Base 2C', 'Base 2M'],
    Colony: ['Colony 2S', 'Colony 2P', 'Colony 2M'],
  } as Partial<Record<CardType, string[]>>,
  /** all Level 4 cards */
  laboratory: {
    Ship: ['Ship 4S', 'Ship 4P', 'Ship 4M'],
    Hero: ['Hero 4C', 'Hero 4M', 'Hero 4S'],
    Base: ['Base 4S', 'Base 4P', 'Base 4C'],
    Colony: ['Colony 4P', 'Colony 4C', 'Colony 4M'],
  } as Partial<Record<CardType, string[]>>,
  handSize: 5,
  firstHand: 3,
};

/** Every card a faction is dealt by [[StartDraw]] */
export const dealtCards = (): string[] => [
  ...START.reserve,
  START.homeWorld,
  ...START.homeStar,
  ...Object.values(START.factory).flat(),
  ...Object.values(START.laboratory).flat(),
];
