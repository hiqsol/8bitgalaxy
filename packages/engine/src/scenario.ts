// First duel [[Scenario]]: field, Star deck and [[StartDraw]].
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

/** Home Star: 10 Slots, 5+5, its [[World]] gives the [[Energy]] */
export const HOME_STAR: StarDef = {
  name: 'Home',
  klass: 'C',
  units: 5,
  structures: 5,
  extraCost: 0,
};

/** Owner of the cards of no [[Faction]]: the [[World]]s */
export const GALAXY = 'galaxy';

/**
 * [[World]] of a home Star, the only World at the start: W2s/1s: +1e / -.
 * ASSUMPTION: instead of the [[Homeworld]] of [[Duel]] 7.
 */
export const HOME_WORLD: CardDef = {
  id: 'World 2S',
  type: 'Colony',
  strong: { level: 2, extraCost: 0, klass: 'S', primary: [{ kind: 'plus', what: 'energy', n: 1 }], secondary: [] },
  weak: { level: 1, extraCost: 0, klass: 'S', primary: [], secondary: [] },
  prerequisites: [],
  culturePoints: 0,
};

/**
 * Star deck, see RulesReview P36 i, Guidance G3.
 * ASSUMPTION: every Star has Size 4, 2+2; Class of Energy, Defense and Shipyard Stars.
 */
export const STAR_DECK: StarDef[] = [
  { name: 'Energy', klass: 'P', units: 2, structures: 2, extraCost: 1, ability: { kind: 'energy', n: 1 } },
  { name: 'Military', klass: 'M', units: 2, structures: 2, extraCost: 2, ability: { kind: 'power', n: 1 } },
  { name: 'Science', klass: 'S', units: 2, structures: 2, extraCost: 2, ability: { kind: 'power', n: 1 } },
  { name: 'Defense', klass: 'C', units: 2, structures: 2, extraCost: 2, ability: { kind: 'defense', n: 1 } },
  { name: 'Shipyard', klass: 'P', units: 2, structures: 2, extraCost: 3, ability: { kind: 'tech', tech: 'Shipyard' } },
];

/** **Starting cards** of [[Deck]]: Ships 1/0, one per Class */
export const STARTING_CARDS = ['Ship 1M', 'Ship 1C', 'Ship 1P', 'Ship 1S'];

/**
 * [[StartDraw]] by RulesReview P27, Guidance G1.
 * ASSUMPTION: no Hyperstructures and Level 6-8 cards yet.
 */
export const START = {
  /** all Ships and Tools up to Level 2 and two Heroes 2/1 */
  reserve: [...STARTING_CARDS, 'Ship 2M', 'Ship 2C', 'Ship 2P', 'Ship 2S', 'Tool 1M', 'Tool 1C', 'Tool 1P', 'Tool 1S', 'Tool 2M', 'Tool 2C', 'Tool 2P', 'Tool 2S', 'Hero 2M', 'Hero 2P'],
  homeStar: ['Colony 2C', 'Base 2P'],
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
  ...START.homeStar,
  ...Object.values(START.factory).flat(),
  ...Object.values(START.laboratory).flat(),
];
