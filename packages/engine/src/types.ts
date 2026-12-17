// Domain model, names follow the rules (rules/), see ADR 0001.

/** [[Class]]: Military, Culture, Production, Science */
export type Klass = 'M' | 'C' | 'P' | 'S';
export const KLASSES: Klass[] = ['M', 'C', 'P', 'S'];

export type CardType = 'Ship' | 'Hero' | 'Base' | 'Colony' | 'Hyperstructure' | 'Tool';
/** Types of the first duel, a [[Factory]] and a [[Laboratory]] pile each */
export const CARD_TYPES: CardType[] = ['Ship', 'Hero', 'Base', 'Colony'];

/** A [[Resource]] a [[Deposit]] gives */
export type Resource = 'energy' | 'goods';

/** `power` adds to its End's Class, `anypower` to the Action's Class whatever it is: `+1Power` */
export type PlusKind = 'power' | 'anypower' | 'defense' | 'capacity' | 'range' | 'energy' | 'goods' | 'draw' | 'restore';

/** An [[Ability]] that gives: a [[Plus]], a printed [[Power]] too, or a [[Technology]] */
export type GivenAbility =
  /** `klass` a Power of another Class than its End's: `+1m` on a Production End, see [[Plus]] 3.1 */
  | { kind: 'plus'; what: PlusKind; n: number; klass?: Klass }
  | { kind: 'tech'; tech: string };

/** [[Ability]]: a given one, or a spent one, `of` what it prints, grey, giving nothing: `(PlusHero)`, `(+1Draw)`, see [[PlusHero]] 4 */
export type Ability = GivenAbility | { kind: 'spent'; of: GivenAbility };

/** `scope` of a [[Technology]] page */
export type TechScope = 'core' | 'duel' | 'advanced' | 'events' | 'objectives' | 'politics';

/** One [[End]] of a card as printed */
export interface EndDef {
  level: number;
  extraCost: number;
  klass: Klass;
  primary: Ability[];
  secondary: Ability[];
  /** the third row, under the Secondary: a Hero of a higher Level keeps a lower one's Technology and adds one, see [[TertiaryAbility]] */
  tertiary?: Ability[];
}

export interface Prerequisite {
  level: number;
  klass: Klass;
}

/** A card as printed, see rules/Cards/Deck.md */
export interface CardDef {
  id: string;
  type: CardType;
  strong: EndDef;
  weak: EndDef;
  prerequisites: Prerequisite[];
  culturePoints: number;
  /** copies in the Deck, 1 when absent */
  copies?: number;
}

export type EndName = 'strong' | 'weak';
/** [[Side]] and back [[End]]: front is [[Enabled]], else [[Damaged]] or [[Hidden]] */
export type Face = 'front' | 'damaged' | 'hidden';

export type PlayerId = string;

/** A physical card in play */
export interface Card {
  uid: string;
  def: string;
  owner: PlayerId;
  /** front end that is up, or would be up when the card is revealed */
  end: EndName;
  face: Face;
  /** players who know a hidden card besides its owner */
  known?: PlayerId[];
  /**
   * the [[Faction]] of its color when another holds it: a mercenary, a [[Galaxy]] Actor [[Recover]]ed into a player's
   * Discard; it goes home to that color when Destroyed or taken off, see [[Destroy]] Notes 2, [[Recover]] Notes 4
   */
  color?: PlayerId;
}

/** a Factory or Laboratory pile: the piles are equal, known by their number */
export interface Pile {
  /** bottom first, top is the last */
  cards: string[];
  /** the card that made it by [[PlusPile|Plus Pile]], below the others, never available itself */
  marker?: string;
}

/** Player's [[Home]] */
export interface Home {
  hand: string[];
  /** face down, top is the last */
  reserve: string[];
  discard: string[];
  /** [[History]]: out of play, an Actor stolen by [[Recover]] too */
  history: string[];
  factory: Pile[];
  laboratory: Pile[];
  energy: number;
}

/** A [[Star]] tile: its Slot split; the [[World]] in its World slot gives the Abilities */
export interface StarDef {
  units: number;
  structures: number;
}

export type Row = 'units' | 'structures';

export interface Star {
  id: string;
  row: number;
  col: number;
  home?: PlayerId;
  def: StarDef;
  /** [[IPS]] slots from the highest, null is free */
  units: (string | null)[];
  structures: (string | null)[];
  /** the Colony in the [[World slot]], see [[Star]] 4; null when it is empty, the Star is [[Wild]] only with no Structure at all */
  world: string | null;
  /** [[Goods]] in the Star, within its [[Star Capacity]]; absent in older saves */
  goods?: number;
}

/** [[Sector]] types, see [[SpaceBag]]: `normal` is the plain Space */
export type SpaceType = 'normal' | 'belt' | 'nebula' | 'quasar' | 'pulsar' | 'hyperpass' | 'void' | 'blackhole';

/** A line of the [[SpaceBag]] list: how many Tiles of a Strong face, their Price, the Weak face they flip to */
export interface BagRow {
  type: SpaceType;
  length: number;
  price: number;
  n: number;
  deposit?: { resource: Resource; n: number };
  /** a Space's [[Plus]] of Power, `Space1r+1p`: an Action of its Class started beside it gets it, see [[Sector]] */
  power?: SpacePower;
  weak?: SpaceFace;
}

/** The Weak face a Strong one flips to, as its back prints it: its Type and Length, the Plus spent, see [[SpaceBag]] 4 */
export interface SpaceFace {
  type: SpaceType;
  length: number;
}

/** A Space's Plus of Power: `+1p` */
export interface SpacePower {
  klass: Klass;
  n: number;
}

/**
 * An [[Opening]]: the Heroes that start in the Reserve and the stacked piles, card ids, each pile
 * bottom first as Pile.cards. A name of rules/Opening.md alone takes that Opening, no piles deal them
 * at random, no Heroes are the Duel's 2M and 2P
 */
export interface Opening {
  /** a named Opening of rules/Opening.md, else a label of a custom one */
  name?: string;
  heroes?: string[];
  factory?: string[][];
  laboratory?: string[][];
}

/** A named [[Opening]] of the rules, piles and all */
export type OpeningDef = Required<Opening>;

/** A card of the [[Galaxy]] the rules give by example, not played yet: an [[Event]], a Galaxy [[Hyperstructure]] */
export interface GalaxyCardDef {
  name: string;
  type: 'Event';
  klass: Klass;
  level: number;
  /** what it does, in the Markdown of its rules page */
  text: string;
  /** the rules page that gives it */
  source: string;
}

/** What a Galaxy card prints under its Strong End: an [[Event]]'s effect, an [[Objective]]'s task, a [[Monolith]]'s [[Ability]] */
export interface CardText {
  type: 'Event' | 'Objective' | 'Monolith';
  /** as the card prints it: plain text, capitalized */
  text: string;
}

/** [[Sector]] tile, shared by the Stars it borders */
export interface Space {
  id: string;
  /** the Stars it borders with the o'clock bearing at each */
  sides: { star: string; bearing: number }[];
  revealed: boolean;
  type: SpaceType;
  /** a [[Black hole]] has none: 0 */
  length: number;
  /** the printed [[Price]], the Cost of its [[Explore]] */
  cost: number;
  /** a Deposit of no Faction: `Belt2r+2g`, `Nebula3r+1e`, see [[Belt]], [[Nebula]] */
  deposit?: { resource: Resource; n: number };
  /** a Space's Plus of Power, `Space1r+1p`, `Void1r+1m`, see [[Sector]] */
  power?: SpacePower;
  /** on the Strong face, the Weak face it flips to, see [[SpaceBag]] 4; none in older games: by its Type */
  weak?: SpaceFace;
  /**
   * the Weak face is up, the fields above are its own: this is the Strong face the Tile was laid with and a
   * [[Manage]] restores, see [[Sector]]
   */
  strong?: Tile;
}

/** The two basic [[Faction]]s of a [[Duel]]: the first player is the Human, the other the Alien */
export type Faction = 'Human' | 'Alien';

export interface PlayerState {
  id: PlayerId;
  name: string;
  /** the mark in [[Notation]], chosen before the start, absent in older saves */
  mark?: string;
  faction: Faction;
  over: boolean;
}

/** Which [[Ability]] a supporter gives, see [[Support]] */
export type SupportUse = 'primary' | 'secondary' | 'tertiary' | 'range' | 'capacity';

export type ActionKind =
  | 'move'
  | 'attack'
  | 'explore'
  | 'research'
  | 'manage'
  | 'create'
  | 'upgrade'
  | 'recover'
  | 'extract'
  | 'recycle'
  | 'landing'
  | 'barrier'
  | 'defection'
  | 'contact'
  | 'plusPile';

/** What a [[Boost]] adds to: Power of the Action's Class, Range to its Group, Capacity to the Cargo total */
export type BoostTo = 'power' | 'range' | 'capacity';

/** Tokens that pay a [[Boost]]: Energy from Hand, or the Goods of a Star */
export interface Tokens {
  n: number;
  /** the Star whose Goods pay, Energy from Hand when absent */
  goods?: string;
}

/** A participant's [[Boost]]: the Ability it adds to and the tokens that pay it, see [[Boost]] 2 */
export interface Boost {
  to: BoostTo;
  tokens: Tokens[];
}

export interface Participant {
  card: string;
  boost?: Boost;
  /** for a supporter: the one ability it gives */
  use?: SupportUse;
  /** for a supporter from Hand: the End it is used with */
  end?: EndName;
  /** for a Hand supporter giving Range: the Star of the group it joins */
  group?: string;
}

export type ManageOp =
  | { op: 'rotate'; card: string }
  | { op: 'shift'; card: string; slot: number }
  | { op: 'labShift'; from: number; to: number }
  | { op: 'factoryShift'; from: number; to: number }
  /** a revealed Space on its Weak face flips back to its Strong one, see [[Sector]] */
  | { op: 'restore'; space: string };

/** Where [[Teleport]] sends a landed Unit: Hand, the top of the Reserve, Discard or a free Unit Slot of a Star active for the player */
export type TeleportTo = { zone: 'hand' | 'reserve' | 'discard' } | { zone: 'slot'; star: string; index?: number };

/** A Hidden Space, `lay` the Tile picked of the 2 drawn by its spec, `none` for a failed Explore; without it the game waits for the pick, see [[SpaceBag]] 3 */
export type ExploreTarget = { kind: 'tile'; id: string; lay?: string } | { kind: 'card'; card: string; reveal: boolean };

/** An [[Attack]] a [[TechnologyAction]] gives */
export type AttackVariant = 'Siege' | 'Raid' | 'Decapitation';

/** A [[Tile]] of the [[Space bag]] */
export type Tile = Pick<Space, 'type' | 'length' | 'cost' | 'deposit' | 'power' | 'weak'>;

/** Declaration of an [[Action]], see [[PerformAction]] */
/** One card a [[Research]] moves: the top of a Laboratory pile to a Factory pile or another Laboratory pile */
export interface ResearchMove {
  pile: number;
  /** with [[Invent]] any card of the pile, not only its top one */
  card?: string;
  toLab?: number;
  toFactory?: number;
}

export interface ActionDecl {
  kind: ActionKind;
  starter: string;
  starterEnd: EndName;
  starterUse: SupportUse;
  source: string;
  destination: string;
  /** the starter's [[Boost]] */
  starterBoost?: Boost;
  participants: Participant[];
  /** move: cards carried as cargo */
  cargo?: string[];
  /** move: Goods carried from the Source to the Destination, see [[Goods]] 3 */
  goods?: number;
  /** move: the [[Quasar]] the route passes, the Goods carried turn into Energy there */
  quasar?: string;
  /**
   * move, extract from a Space: the tiles the moving Group's route passes, in order, the shortest route between
   * them; none, the route the engine picks: the harmless one in Range, see [[Distance]]
   */
  via?: string[];
  /**
   * the revealed Spaces beside the Source whose [[Plus]] of Power the Action takes, the player's pick, each flips;
   * none by default, see [[Sector]] 8
   */
  spaces?: string[];
  /** extract: the Star the route through a Space Deposit ends at, the Source by default, see [[Extract]] 3 */
  to?: string;
  /** move, create: destination slot per card, else the first free */
  slots?: Record<string, number>;
  /** move: the Cargo Colony that goes into the destination's empty [[World slot]], see [[Move]] */
  world?: string;
  /** move: the moving card a [[Pulsar]] on the route Depletes, the lowest Level by default */
  beam?: string;
  /** explore */
  target?: ExploreTarget;
  /** research: the top card of a Laboratory pile to a Factory pile, the first by default, or to another Laboratory pile; then more such moves, in order, see [[Research]] 2 */
  research?: ResearchMove & { then?: ResearchMove[] };
  /** create: Factory piles to take the top card from, in order; with Settle the Factory pile the Ship goes to, the first by default */
  create?: { piles: number[]; settler?: string; settlerTo?: number };
  /** attack: a conquest of a [[Wild]] Star the Defender has cards in, not an Attack on them, see [[Wild]] 3 */
  conquest?: boolean;
  /** attack: an Attack by a [[TechnologyAction]], [[Siege]], [[Raid]] or [[Decapitation]], a participant gives it */
  variant?: AttackVariant;
  /** attack with Decapitation: the rival face-up Hero, the only defending direct participant */
  decapitate?: string;
  /** attack with Raid: what a won Raid takes, the Goods of the target or its rival Structures Depleted; Goods when there are some */
  raid?: 'goods' | 'structures';
  /** upgrade: old card, Factory pile of the new one, Factory pile for the old one, the first by default */
  upgrade?: { old: string; pile: number; oldTo?: number };
  /** recover: the Damaged card */
  recover?: { card: string };
  /** extract: the [[Resource]] taken, by default Energy when the Destination has its Deposit, else Goods */
  resource?: Resource;
  /** recycle: the card that turns into Goods, the Factory pile an own card goes to */
  recycle?: { card: string; to?: number };
  manage?: ManageOp[];
  /** plusPile: the own card that goes Home as a new pile of the row, see [[PlusPile]] */
  plusPile?: { card: string; zone: 'factory' | 'laboratory' };
  /** attack, a conquest: the End the drawn World is laid with, chosen once it is drawn, see [[Galaxy]] 6.2 */
  worldEnd?: EndName;
  /** contact: the World drawn and whether the player pays for it, set when the Cost is known, see [[Contact]] 5 */
  contact?: { world: string; go: boolean };
  /** defection: the rival Damaged Hero the own copy replaces, see [[Defection]] */
  defection?: { card: string };
  /** landing: own Units of the Destination that go to Discard, see [[Landing]] */
  land?: string[];
  /** landing with [[Teleport]]: one of the landed Units goes elsewhere */
  teleport?: { card: string; to: TeleportTo };
}

export interface CombatEntry {
  card: string;
  side: PlayerId;
  /** direct participant or supporter */
  mode: 'direct' | 'support';
  use?: SupportUse;
  end?: EndName;
  /** a Hidden Field card, its use is revealed at resolution, see [[Stealth]] */
  secret: boolean;
  /** the [[Boost]] to its Combat power, all the tokens */
  boost: number;
  /** the part of the boost the Goods of the side's Star pay: the Defender's at the target, the Attacker's at its Source */
  goods?: number;
}

/** [[Combat]] in progress, see RulesReview P28 */
export interface Combat {
  attacker: PlayerId;
  defender: PlayerId;
  source: string;
  target: string;
  starter: string;
  entries: CombatEntry[];
  toAct: PlayerId;
  passes: number;
  /** the parties add or pass, then the winner chooses own cards to Damage, then the loser's to Destroy, see [[Combat]] 9-12 */
  phase: 'commit' | 'damage' | 'destroy';
  /** lines of the rounds so far, two to a round */
  lines?: number;
  /** the number of the Attack play */
  play?: number;
  /** the `Reveal` line of the resolution, for the result */
  reveal?: string[];
  /** set at resolution */
  result?: { winner: PlayerId; attack: number; defense: number; advantage: number; rout: boolean; loss: number };
  /** the winner's own cards it Damages, chosen or all its loss takes */
  damage?: string[];
  /** a conquest of a [[Wild]] Star: the drawn World's card definition, the Levels of the [[Ancient]]s that defend it; the Defender is the Galaxy */
  conquest?: { world: string; ancients: number[] };
  /** the Attack a Technology gives, see [[Siege]], [[Raid]], [[Decapitation]] */
  variant?: AttackVariant;
  /** what a won [[Raid]] takes */
  raid?: 'goods' | 'structures';
}

export type Location =
  | { zone: 'hand' | 'reserve' | 'discard' | 'history'; player: PlayerId }
  | { zone: 'factory' | 'laboratory'; player: PlayerId; pile: number }
  | { zone: 'slot'; star: string; row: Row; index: number }
  | { zone: 'world'; star: string };

/** Free table moves for what the engine doesn't handle yet, logged as manual */
export type ManualOp =
  | { op: 'moveCard'; card: string; to: Location }
  | { op: 'setFace'; card: string; face: Face }
  | { op: 'setEnd'; card: string; end: EndName }
  | { op: 'revealTile'; id: string }
  | { op: 'energy'; player: PlayerId; delta: number }
  | { op: 'goods'; star: string; delta: number };

/** A Tool from Hand a Ship takes off with, see [[Takeoff]] */
export interface TakeoffCargo {
  card: string;
  end: EndName;
  slot?: number;
}

/** A State without its undo and redo stacks */
export type Snapshot = Omit<State, 'undo' | 'redo'>;

export type Move =
  | {
      type: 'takeoff';
      card: string;
      star: string;
      slot?: number;
      end: EndName;
      hidden?: boolean;
      cargo?: TakeoffCargo;
      /** Energy from Hand carried into Goods of the Star, see [[Goods]] 7 */
      energy?: number;
      /** a [[Boost]] of the Capacity, see [[Takeoff]] 5 */
      boost?: Tokens[];
    }
  | { type: 'action'; action: ActionDecl }
  /** `boost` is Energy from Hand, `goods` the Goods of the side's Star */
  | { type: 'combatAdd'; card: string; end?: EndName; use?: SupportUse; boost?: number; goods?: number }
  | { type: 'combatPass' }
  | { type: 'combatRetreat' }
  /** the Tile laid of the 2 drawn; `action` the Explore with more committed, the declared cards and boosts stay, see [[Explore]] 7 */
  | { type: 'pickTile'; lay: string; action?: ActionDecl }
  /** a conquest that drew its [[World]]: the End it is laid with, see [[Galaxy]] 6.2 */
  | { type: 'conquest'; end: EndName }
  /** the rival places a drawn Galaxy card with an End into a Galaxy Star, none to the Galaxy Discard, see [[Galaxy]] 7.1 */
  | { type: 'galaxy'; card: string; end: EndName; star?: string }
  /** a [[Contact]] that learned its Cost: `go` pays it, else it fails; `action` the Contact with more committed */
  | { type: 'contact'; go: boolean; action?: ActionDecl }
  /** cancel the rival's [[Immediate]] with a card that gives [[Counterintelligence]], none lets it take effect */
  | { type: 'counter'; card?: string; end?: EndName }
  /** [[Intercept]] the cards selected of those that came in, none lets them stay */
  | { type: 'intercept'; cards: string[] }
  | { type: 'combatDamage'; cards: string[] }
  | { type: 'combatDestroy'; cards: string[] }
  /** [[Immediate]]: show a card from Hand with an End, or one on the Field */
  | { type: 'immediate'; tech: string; card: string; end?: EndName }
  /** answer a pending [[Disrupt]]: the card to discard from Hand */
  | { type: 'discard'; card: string }
  | { type: 'reveal'; card: string }
  | { type: 'endTurn'; restore?: string }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'manual'; op: ManualOp }
  | { type: 'concede' };

/** A record of a play in [[Notation]]: its first line, the others unfold, see meta/Notation.md */
export interface LogEntry {
  turn: number;
  /** the play inside the Turn, 0 starts the Turn; absent in older saves */
  play?: number;
  /** the [[Combat round]] of a line in a Combat */
  round?: number;
  player: PlayerId;
  /** the first line after the number and the mark: `Takeoff: S2m -> S21u1` */
  text: string;
  /** the other lines: [[Participants]], [[Deplete]], `Outcome` */
  lines?: string[];
  /** the [[Class]] of the play, see [[PerformAction]] 1.2: a Create at an Academy is C, at a Shipyard P; an Immediate action the shown End's */
  klass?: Klass;
  /** the record as the other players see it, when the player knows more: `Draw: 5 Units` */
  seen?: { text: string; lines?: string[] };
}

export interface Winner {
  players: PlayerId[];
  /** Pax Galactica, the most achievements at [[Twilight]] or the [[VictoryPoints]] of a tie; `culture` and `singularity` of older saves */
  path: 'military' | 'achievements' | 'victoryPoints' | 'culture' | 'singularity';
}

/** A choice a player owes before the game goes on: the rival of a [[Disrupt]] discards from Hand */
export type Pending =
  | {
      kind: 'discard';
      player: PlayerId;
      by: PlayerId;
      /** the number of the Disrupt the discard answers */
      play?: number;
      round?: number;
    }
  | {
      /** an [[Explore]] of a Hidden Space waits for the explorer to pick one of the Tiles drawn, see [[SpaceBag]] 3 */
      kind: 'tile';
      player: PlayerId;
      decl: ActionDecl;
      /** the Tiles drawn, the Space's own first; the rivals see none */
      offer: Tile[];
    }
  | {
      /** a [[Contact]] waits: the World drawn tells its Cost, the player commits more or stops, see [[Contact]] 5 */
      kind: 'world';
      player: PlayerId;
      decl: ActionDecl;
      /** the World's card definition */
      world: string;
      /** the cards shown for its Prerequisites: `C2s@S21s1:*2s` */
      shown: string;
      /** the Worlds drawn before it that the Tech level doesn't meet */
      unmet: string[];
    }
  | {
      /** a conquest drew its [[World]], laid beside the Star: the Attacker chooses its End, see [[Galaxy]] 6.2 */
      kind: 'conquest';
      player: PlayerId;
      decl: ActionDecl;
      /** the World, a card of the Galaxy's Home beside the Star */
      world: string;
      /** the Galaxy cards drawn before it that went to the Galaxy Discard */
      unmet: string[];
    }
  | {
      /** the Galaxy woke: the rival places the cards drawn, one move a card, see [[Galaxy]] 7.1 */
      kind: 'galaxy';
      player: PlayerId;
      /** the player whose play woke it */
      by: PlayerId;
      /** the cards still to place, in the Galaxy's Hand */
      cards: string[];
      /** the Stars the wake is near, offered first */
      near: string[];
      /** an Attack that goes on once they are placed: a conquest with its World and the End chosen, or on a Stronghold */
      decl?: ActionDecl;
      world?: string;
      unmet?: string[];
    }
  | {
      /** the rival of an [[Immediate]] may cancel it with [[Counterintelligence]] before it takes effect */
      kind: 'counter';
      player: PlayerId;
      /** the player who showed the card */
      by: PlayerId;
      tech: 'Disrupt' | 'Draw';
      /** a Draw: how many cards */
      draws?: number;
      klass?: Klass;
      play?: number;
      round?: number;
    }
  | {
      /** the controller before may [[Intercept]] the rival cards that came into its Star */
      kind: 'intercept';
      player: PlayerId;
      /** the player whose Action brought them */
      by: PlayerId;
      star: string;
      cards: string[];
    };

export interface State {
  version: 1;
  /** seeded RNG state, see rng.ts */
  rng: number;
  players: PlayerState[];
  cards: Record<string, Card>;
  homes: Record<PlayerId, Home>;
  stars: Record<string, Star>;
  spaces: Record<string, Space>;
  /** `played` counts the plays a Turn asks for, `line` the numbered records, absent in older saves */
  turn: {
    player: PlayerId;
    number: number;
    played: number;
    line?: number;
    /** the [[Hyperstructure]]s whose Social Create is done this Turn, in the Star their Industrial one completes them, see [[Hyperstructure]] 4 */
    halves?: { card: string; star: string }[];
  };
  combat: Combat | null;
  /** the World deck of [[EngineGaps]] 10, the Worlds of [[GalaxyDeck]], face down, top last, card definitions: a World is a card only in its Star; absent in older saves and until the first conquest draws */
  worldDeck?: string[];
  /** the World discard, face up, top last: every World that goes away, shuffled into a new World deck when a draw runs it out, see [[EngineGaps]] 10 */
  worldDiscard?: string[];
  /** the Ancient deck and discard of [[EngineGaps]] 10: the Levels, top last; absent as the World deck is */
  ancients?: { deck: number[]; discard: number[] };
  /**
   * the state of the [[Galaxy]] beyond its Home, `homes.galaxy`: a game without that Home plays the old conquest of
   * [[EngineGaps]] 10; `monuments` once **Monuments** happened, `claimed` the Turn a Faction claimed an [[Objective]]
   */
  galaxy?: { monuments?: boolean; claimed?: Record<PlayerId, number> };
  /** the game waits for this choice, absent in older saves */
  pending?: Pending | null;
  /** [[Twilight]]: who triggered it by an achievement, the players who still make their last Turn */
  twilight: { by: PlayerId; last: PlayerId[]; /** a Level 8 [[Event]] triggered it: [[VictoryPoints]] decide, see [[Event]] 9 */ event?: boolean } | null;
  winner: Winner | null;
  log: LogEntry[];
  /** states before the undoable moves of the current Turn */
  undo: Snapshot[];
  /** states the undo moves of the current Turn took back, the last undone at the end */
  redo: Snapshot[];
}
