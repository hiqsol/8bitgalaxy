// Card definitions and derived [[Property]]s.
import deck from './data/deck.json';
import { galaxyLetter, textKey } from './deck/parse';
import { HOME_WORLD } from './scenario';
import type { Ability, Card, CardDef, CardText, CardType, EndDef, EndName, GalaxyCardDef, Klass, ScenarioId, TechScope } from './types';

/** Placeholders for cards a viewer doesn't know: only the Role is seen, see view.ts */
export const UNKNOWN_UNIT = '?Unit';
export const UNKNOWN_STRUCTURE = '?Structure';
const unknown = (id: string, type: CardType): CardDef => {
  const end: EndDef = { level: 1, extraCost: 0, klass: 'M', primary: [], secondary: [] };
  return { id, type, strong: end, weak: end, prerequisites: [], culturePoints: 0 };
};

/** The first Technology an End prints, a Galaxy card's name: `AncientOutbreak`, the Ancient's Secondary `Ambush` */
const techName = (d: CardDef): string | undefined => {
  for (const a of [...d.strong.primary, ...d.strong.secondary]) if (a.kind === 'tech') return a.tech;
  return undefined;
};

/**
 * The Galaxy cards but the Worlds with ids of their own: the Galaxy deck lists several `Ancient 2M`, the
 * engine names each by its first Technology, `Ancient 2M Ambush`, `Event 2S Flare`, see [[GalaxyDeck]] 5
 */
const GALAXY_CARDS: CardDef[] = (deck.galaxyDeck as CardDef[]).map((d) => {
  const name = techName(d);
  return name ? { ...d, id: `${d.id} ${name}` } : d;
});

const DEFS: Record<string, CardDef> = {};
for (const def of [...(deck.cards as CardDef[]), ...(deck.worlds as CardDef[]), ...GALAXY_CARDS, HOME_WORLD, unknown(UNKNOWN_UNIT, 'Ship'), unknown(UNKNOWN_STRUCTURE, 'Base')]) {
  DEFS[def.id] = def;
}
export const isUnknown = (id: string) => id.startsWith('?');

export const TECH_SCOPES = deck.techScopes as Record<string, TechScope>;

export function cardDef(id: string): CardDef {
  const def = DEFS[id];
  if (!def) throw new Error(`unknown card ${id}`);
  return def;
}

/** A [[World]]: of the [[GalaxyDeck]] or the home one, a Colony */
export const isWorld = (def: CardDef) => def.id.startsWith('World') || def.id === HOME_WORLD.id;

/** A card of the [[Galaxy]]: a [[World]] of the [[GalaxyDeck]] or the home one, an Ancient, an Event, an Objective, a Derelict, a Monolith */
export const isGalaxyDef = (def: CardDef) => isWorld(def) || !!galaxyLetter(def.id);

/** The Galaxy letter of a card: `A` [[Ancient]], `E` [[Event]], `O` [[Objective]], `D` [[Derelict]], `M` [[Monolith]], `W` [[World]] */
export const galaxyKind = (def: string) => galaxyLetter(def);

/** The name of a Galaxy card that prints one, an Event's, an Objective's, a Monolith's: `Flare`, `Settlement` */
export const galaxyName = (def: string): string | undefined => {
  const l = galaxyLetter(def);
  return l === 'E' || l === 'O' || l === 'M' ? techName(cardDef(def)) : undefined;
};

/** the [[Deck]] cards */
export const allCardDefs = (): CardDef[] => Object.values(DEFS).filter((d) => !isUnknown(d.id) && !isGalaxyDef(d));

/**
 * The cards of the [[Galaxy Reserve]] at the start, one per copy: the Worlds of the [[GalaxyDeck]] in a [[Duel]], all 80
 * in a [[GalaxyDuel|Galaxy Duel]], see [[Duel]], [[GalaxyDuel]] 2.1
 */
export const galaxyReserveDefs = (scenario: ScenarioId): CardDef[] => (scenario === 'galaxy' ? [...worldDeckDefs(), ...GALAXY_CARDS] : worldDeckDefs());

/** The Galaxy cards with ids of their own, one each, Worlds aside */
export const galaxyCardDefs = (): CardDef[] => GALAXY_CARDS;

/** The World definitions, one each */
export const worldDefs = (): CardDef[] => deck.worlds as CardDef[];

/** The Galaxy cards the rules give by example: the [[Event]]s */
export const galaxyDefs = (): GalaxyCardDef[] => deck.events as GalaxyCardDef[];

/**
 * What a card prints under its Strong End, by the name of its first Technology: an [[Event]]'s effect, an
 * [[Objective]]'s task, a [[Monolith]]'s [[Ability]]; none for any other card
 */
export function cardText(def: CardDef): CardText | undefined {
  const a = def.strong.primary[0];
  return a?.kind === 'tech' ? (deck.texts as Record<string, CardText>)[textKey(a.tech)] : undefined;
}

/** The [[GalaxyDeck|Galaxy deck]] but its [[World]]s, one each: Ancients, Events, Objectives, Derelicts, Monoliths; not played yet */
export const galaxyDeckDefs = (): CardDef[] => deck.galaxyDeck as CardDef[];

/** The Worlds of the [[GalaxyDeck]], one per copy */
export const worldDeckDefs = (): CardDef[] => (deck.worlds as CardDef[]).flatMap((d) => Array<CardDef>(d.copies ?? 1).fill(d));

export const isActorType = (type: CardType) => type === 'Ship' || type === 'Hero';
export const isStructureType = (type: CardType) => type === 'Base' || type === 'Colony' || type === 'Hyperstructure';
/** [[Social]] [[Origin]], a [[Hyperstructure]] is both Social and Industrial */
export const isSocialType = (type: CardType) => type === 'Hero' || type === 'Colony' || type === 'Hyperstructure';

/** [[Origin]] hub technology: [[Academy]] for Social, [[Shipyard]] for Industrial */
export const hubTech = (type: CardType) => (isSocialType(type) ? 'Academy' : 'Shipyard');
/** The Hub a Create of a card type is directed to: a Hero only at a [[PlusHero]], see [[PlusHero]] 2 */
export const createHubTech = (type: CardType) => (type === 'Hero' ? 'PlusHero' : hubTech(type));

export const defOf = (card: Card) => cardDef(card.def);
export const typeOf = (card: Card) => defOf(card).type;
export const isActor = (card: Card) => isActorType(typeOf(card));
export const isStructure = (card: Card) => isStructureType(typeOf(card));
export const isHero = (card: Card) => typeOf(card) === 'Hero';
/** a [[Unit]]: an [[Actor]] or a [[Tool]] */
export const isUnit = (card: Card) => !isStructure(card);
export const isTool = (card: Card) => typeOf(card) === 'Tool';
/** Plays as an [[Actor]]: an Actor, or a Hidden Unit by its Back, a Tool too, see [[Hidden]] 3 */
export const actsAsActor = (card: Card) => isActor(card) || (card.face === 'hidden' && isUnit(card));

/** [[Class]] 5: the Classes that handle each Type, for [[Manage]], [[Cargo]] and the build actions */
export const HANDLES: Record<CardType, Klass[]> = {
  Base: ['P', 'S'],
  Colony: ['C', 'S'],
  Ship: ['M', 'P', 'S'],
  Hero: ['M', 'C', 'S'],
  Hyperstructure: ['C', 'P', 'S'],
  Tool: ['P', 'S'],
};

/** [[Card]] 3: a face-up Ship carries a Unit, a Structure only by its Class, see [[Class]] 5; a Hidden card carries as a Hero, see [[Hidden]] 3.2 */
export function carries(ship: Card, klass: Klass, cargo: Card): boolean {
  if (ship.face === 'hidden') return false;
  if (!isStructure(cargo)) return true;
  return HANDLES[typeOf(cargo)].includes(klass);
}

export function endOf(card: Card, end: EndName = card.end): EndDef {
  return defOf(card)[end];
}

/** Every printed Ability of an End: Primary, Secondary and Tertiary, see [[Ability]] 3 */
export const printedOf = (e: EndDef): Ability[] => [...e.primary, ...e.secondary, ...(e.tertiary ?? [])];

/** [[Cost]] = strong End Level + its ExtraCost, at least 1 */
export const costOf = (def: CardDef) => Math.max(1, def.strong.level + def.strong.extraCost);

/** A Hidden card weighs as the heaviest card of the Deck, an 8/7 Ship, see [[Hidden]] 3.4 */
export const HIDDEN_SIZE = 9;

/** [[Size]] = the Price of the End in use, Level + ExtraCost, at least 1; a Hidden card weighs 9, see [[Hidden]] 3.4 */
export function sizeOf(card: Card, end: EndName = card.end): number {
  if (card.face === 'hidden') return HIDDEN_SIZE;
  // a wreck weighs as its Weak End, see [[Damaged]] 8
  const e = endOf(card, card.face === 'damaged' ? 'weak' : end);
  return Math.max(1, e.level + e.extraCost);
}

/** [[Range]]: current Level for moving cards, 0 for Structures, 1 for Hidden */
export function rangeOf(card: Card, end: EndName = card.end): number {
  if (card.face === 'hidden') return 1;
  return isActor(card) ? endOf(card, end).level : 0;
}

/** [[Capacity]]: current Level, 0 for a Tool, see [[Card]], 1 for Hidden */
export function capacityOf(card: Card, end: EndName = card.end): number {
  if (card.face === 'hidden') return 1;
  return isTool(card) ? 0 : endOf(card, end).level;
}

/**
 * The `advanced` Technologies printed on the [[Deck]] the engine plays by their pages, see [[Duel]] 10;
 * the others are blank until it does, see meta/EngineGaps.md
 */
export const PLAYED_ADVANCED = new Set<string>(['StellarForge', 'Heritage', 'UnifiedTheory', 'Invent', 'FieldRepair', 'DysonCollector', 'Envoy', 'Siege', 'Raid', 'Decapitation', 'Boarding', 'Jamming', 'Jump', 'Barrier', 'Defection', 'Contact', 'Exhaust', 'Counterintelligence', 'PlusPile']);

/** A printed technology the engine plays: of the `core` and `duel` scopes, or an `advanced` one it plays; a spent one never */
export function isPlayable(ability: Ability): boolean {
  if (ability.kind === 'spent') return false;
  if (ability.kind !== 'tech') return true;
  const scope = TECH_SCOPES[ability.tech];
  return scope === 'core' || scope === 'duel' || PLAYED_ADVANCED.has(ability.tech);
}

/** A full [[Hub]] that also provides other technologies: [[MegaYard]], [[Megacademy]] */
const PROVIDES: Record<string, string[]> = {
  MegaYard: ['Shipyard', 'Recover', 'Upgrade'],
  Megacademy: ['Academy', 'Recover', 'Upgrade'],
};

/** Playable technologies of the abilities, with what they provide */
export function techsOf(abilities: Ability[]): string[] {
  return abilities
    .filter((a) => a.kind === 'tech' && isPlayable(a))
    .flatMap((a) => {
      const tech = (a as { tech: string }).tech;
      return [tech, ...(PROVIDES[tech] ?? [])];
    });
}

/** Does any End of the card print the technology */
export function printsTech(def: CardDef, tech: string): boolean {
  return [def.strong, def.weak].some((e) => techsOf(printedOf(e)).includes(tech));
}

/** Short label of an ability for logs and UI */
export function abilityLabel(a: Ability, klass?: Klass): string {
  if (a.kind === 'spent') return `(${abilityLabel(a.of, klass)})`;
  // a whole word capitalized, see [[Deck]] 2.2: `+1Defense`, `+1Power` of any Class
  if (a.kind === 'plus') return a.what === 'power' ? `+${a.n}${a.klass ?? klass ?? ''}` : a.what === 'anypower' ? `+${a.n}Power` : `+${a.n}${a.what[0].toUpperCase()}${a.what.slice(1)}`;
  return isPlayable(a) ? a.tech : `(${a.tech})`;
}
