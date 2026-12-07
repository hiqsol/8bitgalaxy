// Parses the decks of the rules into definitions: the Deck, the World deck, the Ancient deck, the Space bag,
// the Galaxy cards given by example, and the Technology catalog. Self-contained: run by plain node in scripts/cards.ts.
import type { Ability, BagRow, CardDef, CardType, EndDef, GalaxyCardDef, Klass, OpeningDef, PlusKind, Prerequisite, SpaceType, TechScope } from '../types.ts';

/** [[Type]] letters of the card notation, see [[Notation]] */
const TYPES: Record<string, CardType> = {
  S: 'Ship',
  H: 'Hero',
  B: 'Base',
  C: 'Colony',
  HS: 'Hyperstructure',
  T: 'Tool',
  // a World is a Colony of no Faction, see [[WorldDeck]]
  W: 'Colony',
};
/** [[Plus]] letters besides a Class letter: power of that Class */
const PLUS_KINDS: Record<string, PlusKind> = { d: 'defense', r: 'range', l: 'capacity', e: 'energy', g: 'goods', Draw: 'draw' };
/** [[Plus]] words as a card prints them whole, see [[WorldDeck]]: `+3defence`, `+1power` is a Power of any Class */
const PLUS_WORDS: Record<string, PlusKind> = {
  defence: 'defense',
  defense: 'defense',
  range: 'range',
  capacity: 'capacity',
  energy: 'energy',
  goods: 'goods',
  draw: 'draw',
  power: 'anypower',
};
const SCOPES: TechScope[] = ['core', 'duel', 'advanced', 'events', 'objectives', 'politics'];
/** a value still to design, prints nothing yet */
const TBD = 'TBD';

const klassOf = (letter: string): Klass => {
  if (!/^[mcps]$/.test(letter)) throw new Error(`bad class ${letter}`);
  return letter.toUpperCase() as Klass;
};

/** Lines of the first ```text block after the heading-less rules: the Deck listing */
export function deckLines(md: string): string[] {
  const m = md.match(/```text\n([\s\S]*?)```/);
  if (!m) throw new Error('no text block with the Deck');
  return m[1].split('\n').filter((l) => l.trim() !== '');
}

/** One printed item: `2m` Power, `+1m` Plus, `+1d` Defense, a Technology; `A+B` combines them */
export function parseAbility(token: string, klass: Klass, aliases: Aliases = {}): Ability[] {
  // `-` gives nothing, see [[WorldDeck]] 3
  if (token === TBD || token === '-') return [];
  // a spent Ability, in brackets, printed grey: `(PlusHero)`, `(+1Draw)`, see [[Deck]] 2.2
  const spent = token.match(/^\((.+)\)$/);
  if (spent) {
    return parseAbility(spent[1], klass, aliases).map((of) => {
      if (of.kind === 'spent') throw new Error(`spent twice ${token}`);
      return { kind: 'spent', of } satisfies Ability;
    });
  }
  const power = token.match(/^(\d+)([mcps])$/);
  if (power) {
    if (klassOf(power[2]) !== klass) throw new Error(`power ${token} of another class than ${klass}`);
    return [{ kind: 'power', base: Number(power[1]), field: 0 }];
  }
  const word = token.match(/^\+(\d+)([A-Za-z]{2,})$/);
  if (word && PLUS_WORDS[word[2].toLowerCase()]) return [{ kind: 'plus', what: PLUS_WORDS[word[2].toLowerCase()], n: Number(word[1]) }];
  const plus = token.match(/^\+(\d+)([a-z])$/);
  if (plus) {
    const n = Number(plus[1]);
    if (PLUS_KINDS[plus[2]]) return [{ kind: 'plus', what: PLUS_KINDS[plus[2]], n }];
    if (klassOf(plus[2]) !== klass) throw new Error(`plus ${token} of another class than ${klass}`);
    return [{ kind: 'plus', what: 'power', n }];
  }
  // a combined print is one Ability: `Recover+Upgrade`, `Hijack+1d`
  const parts = token.split(/\+(?=[A-Z\d])/);
  if (parts.length > 1) return parts.flatMap((p, i) => parseAbility(i ? (/^\d/.test(p) ? `+${p}` : p) : p, klass, aliases));
  if (/^[A-Z][A-Za-z]+$/.test(token)) return [{ kind: 'tech', tech: aliases[token] ?? token }];
  throw new Error(`can't parse ability ${token}`);
}

/** What an End gives, an item a row: the Primary, the Secondary, the Tertiary, see [[TertiaryAbility]] */
function parseGives(text: string, head: { level: number; extraCost: number; klass: Klass }, aliases: Aliases): EndDef {
  const [primary = '', secondary = '', tertiary = '', ...more] = text.trim().split(/\s+/).filter(Boolean);
  if (more.length) throw new Error(`more than three Abilities: ${text}`);
  const end: EndDef = {
    ...head,
    primary: primary ? parseAbility(primary, head.klass, aliases) : [],
    secondary: secondary ? parseAbility(secondary, head.klass, aliases) : [],
  };
  if (tertiary) end.tertiary = parseAbility(tertiary, head.klass, aliases);
  return end;
}

/** A printed alias to its Technology: `Fix` to Recover */
export type Aliases = Record<string, string>;

/** [[Technology]] folders of rules/, their pages name the aliases a card may print */
export const TECH_FOLDERS = ['TechnologyActions', 'TechnologyModifiers', 'Immediates', 'Hubs'];

/** Aliases from the frontmatter of Technology pages, given as page name to Markdown */
export function parseAliases(pages: Record<string, string>): Aliases {
  const aliases: Aliases = {};
  for (const [name, md] of Object.entries(pages)) {
    const m = md.match(/^---\n[\s\S]*?^aliases: \[(.*)\]$/m);
    for (const alias of m ? m[1].split(',').map((a) => a.trim()) : []) aliases[alias] = name;
  }
  return aliases;
}

/** Card definitions from rules/Cards/Deck.md or rules/Galaxy/WorldDeck.md, a line per card in [[Notation]] */
export function parseDeck(md: string, aliases: Aliases = {}): CardDef[] {
  return deckLines(md).map((line) => {
    const m = line.match(/^(?:(\d+)× )?([A-Z]+)(\d+)([+-]\d+)([mcps])\/(\d+)([+-]\d+)([mcps]):\s+(.*?)\s*\/\s*(.*?)\s*(?:<<\s*(.*))?$/);
    if (!m) throw new Error(`can't parse card ${line}`);
    const [, copies, letter, sLevel, sExtra, sKlass, wLevel, wExtra, wKlass, sGives, wGives, prereqs] = m;
    const type = TYPES[letter];
    if (!type) throw new Error(`bad type ${letter} in ${line}`);
    const strong = { level: Number(sLevel), extraCost: Number(sExtra), klass: klassOf(sKlass) };
    const weak = { level: Number(wLevel), extraCost: Number(wExtra), klass: klassOf(wKlass) };
    const def: CardDef = {
      id: `${letter === 'W' ? 'World' : type} ${strong.level}${strong.klass}`,
      type,
      strong: parseGives(sGives, strong, aliases),
      weak: parseGives(wGives, weak, aliases),
      prerequisites: parsePrerequisites(prereqs ?? ''),
      culturePoints: 0,
    };
    if (copies) def.copies = Number(copies);
    return def;
  });
}

/** [[Plus]] letters of a non-Class Plus, the inverse of PLUS_KINDS and PLUS_WORDS: `+1d`, `+1power` */
const PLUS_LETTERS: Partial<Record<PlusKind, string>> = { defense: 'd', range: 'r', capacity: 'l', energy: 'e', goods: 'g', draw: 'Draw', anypower: 'power' };

/** One printed item, the inverse of parseAbility: `2m`, `+1m`, `+1d`, a Technology by its name */
export function printAbility(a: Ability, klass: Klass): string {
  const k = klass.toLowerCase();
  if (a.kind === 'power') return `${a.base}${k}`;
  if (a.kind === 'tech') return a.tech;
  if (a.kind === 'spent') return `(${printAbility(a.of, klass)})`;
  const letter = a.what === 'power' ? k : PLUS_LETTERS[a.what];
  if (!letter) throw new Error(`no print for a Plus of ${a.what}`);
  return `+${a.n}${letter}`;
}

/** What an End gives as printed, the inverse of parseGives: each row combined by `+`, the Primary, the Secondary, the Tertiary */
function printGives(e: EndDef): string {
  const k = e.klass;
  const row = (list: Ability[]) => list.map((a, i) => (i ? `+${printAbility(a, k).replace(/^\+/, '')}` : printAbility(a, k))).join('');
  return [row(e.primary) || '-', row(e.secondary), row(e.tertiary ?? [])].filter(Boolean).join(' ');
}

/** A card's line of the Deck listing in [[Notation]], the inverse of parseDeck: `2× S2+1m/1+2s: 1m Retreat / 1s +1s << *2m` */
export function deckLine(def: CardDef): string {
  const letter = def.id.startsWith('World') ? 'W' : Object.keys(TYPES).find((l) => l !== 'W' && TYPES[l] === def.type)!;
  const head = (e: EndDef) => `${e.level}${e.extraCost < 0 ? '-' : '+'}${Math.abs(e.extraCost)}${e.klass.toLowerCase()}`;
  const prereqs = def.prerequisites.map((p) => `*${p.level}${p.klass.toLowerCase()}`).join(' ');
  return `${def.copies ? `${def.copies}× ` : ''}${letter}${head(def.strong)}/${head(def.weak)}: ${printGives(def.strong)} / ${printGives(def.weak)}${prereqs ? ` << ${prereqs}` : ''}`;
}

function parsePrerequisites(text: string): Prerequisite[] {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((p) => {
      const m = p.match(/^\*(\d+)([mcps])$/);
      if (!m) throw new Error(`bad prerequisite ${p}`);
      return { level: Number(m[1]), klass: klassOf(m[2]) };
    });
}

/** Technology scopes from the catalog list of rules/Concepts/Technology.md */
export function parseTechScopes(md: string): Record<string, TechScope> {
  const list = md.split(/^#### List\n/m)[1];
  if (!list) throw new Error('no #### List of technologies');
  // an item and its indented continuation lines
  const items = list.split(/\n(?=\d+\. )/).map((item) => item.replace(/\n\s+/g, ' '));
  const scopes: Record<string, TechScope> = {};
  for (const item of items) {
    const m = item.match(/^\d+\. \[\[([^\]|]+)\]\]: .+? - .+? - .+? - .+? - (\w+)/);
    if (!m) continue;
    const scope = m[2] as TechScope;
    if (!SCOPES.includes(scope)) throw new Error(`bad scope ${scope} of ${m[1]}`);
    scopes[m[1]] = scope;
  }
  if (!Object.keys(scopes).length) throw new Error('no technologies in the list');
  return scopes;
}

/** The numbered items after the line matching `start` up to a line matching `stop`, each joined to one line */
function items(md: string, start: RegExp, stop = /^\S/): string[] {
  const out: string[] = [];
  let inside = false;
  for (const line of md.split('\n')) {
    if (!inside) {
      inside = start.test(line);
      continue;
    }
    if (/^\s*\d+\. /.test(line)) out.push(line.trim());
    else if (out.length && line.trim() && /^[ \t]/.test(line)) out[out.length - 1] += ' ' + line.trim();
    else if (stop.test(line)) break;
  }
  return out;
}

const NUMBER_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };

/** The [[Ancient]] deck of rules/Duel.md 8, its Levels: `12 [[Ancient]]s, [[Level]] 1, 2 and 3, four of each` */
export function parseAncients(md: string): number[] {
  const m = md.match(/^\d+\. \[\[Ancient\]\] deck: (\d+) \[\[Ancient\]\]s, \[\[Level\]\] ([\d, and]+), (\w+) of\s+each/m);
  if (!m) throw new Error('rules/Duel.md: no Ancient deck as `12 [[Ancient]]s, [[Level]] 1, 2 and 3, four of each`');
  const levels = m[2].split(/,\s*|\s+and\s+/).map(Number);
  const each = NUMBER_WORDS[m[3]] ?? Number(m[3]);
  const deck = levels.flatMap((l) => Array<number>(each).fill(l));
  if (deck.length !== Number(m[1])) throw new Error(`rules/Duel.md: ${m[1]} Ancients, the Levels give ${deck.length}`);
  return deck;
}

/** A Space Type by the page its cell links: `[[HyperPass\|Hyper pass]]` is hyperpass, Plain the plain Space */
const SPACE_TYPES: Record<string, SpaceType> = {
  Plain: 'normal',
  Belt: 'belt',
  Nebula: 'nebula',
  Quasar: 'quasar',
  Pulsar: 'pulsar',
  HyperPass: 'hyperpass',
  Cache: 'cache',
  Void: 'void',
  BlackHole: 'blackhole',
};

/**
 * The Space bag of rules/Field/SpaceBag.md: its table, a row per Type and Deposit, a cell `n/price` per Length,
 * the Deposit of its example: `Belt2r+2g`; a Black hole has no Length; the last column counts the row's Tiles
 */
export function parseSpaceBag(md: string): BagRow[] {
  const rows = md
    .split('\n')
    .filter((l) => l.startsWith('|'))
    .map((l) => l.trim().split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim()));
  const bag: BagRow[] = [];
  for (const cells of rows.slice(2)) {
    const [head, example, ...rest] = cells;
    if (head === 'All') continue;
    const page = /^\[\[([A-Za-z]+)/.exec(head)?.[1] ?? head;
    const type = SPACE_TYPES[page];
    if (!type) throw new Error(`rules/Field/SpaceBag.md: unknown Space Type ${head}`);
    const dep = /\+(\d+)([ge])`?$/.exec(example);
    const deposit = dep ? { resource: dep[2] === 'g' ? ('goods' as const) : ('energy' as const), n: Number(dep[1]) } : undefined;
    const total = Number(rest.at(-1));
    let count = 0;
    rest.slice(0, -1).forEach((cell, i) => {
      const m = /(\d+)\/(\d+)$/.exec(cell);
      if (!m) return;
      // a Black hole has no Length: 0, see [[BlackHole]]
      const length = /no \[\[Length\]\]/.test(cell) ? 0 : i + 1;
      bag.push({ type, length, price: Number(m[2]), n: Number(m[1]), ...(deposit ? { deposit } : {}) });
      count += Number(m[1]);
    });
    if (count !== total) throw new Error(`rules/Field/SpaceBag.md: ${head} counts ${total} Tiles, its cells ${count}`);
  }
  if (!bag.length) throw new Error('rules/Field/SpaceBag.md: no table of the Space bag');
  return bag;
}

const CLASS_NAMES: Record<string, Klass> = { Military: 'M', Culture: 'C', Production: 'P', Science: 'S' };
// a Galaxy card item: `1. **Citadel** - [[Military]] 7: +3 [[Defense]] ...`, every Card has a Class and a Level, see [[Card]] 4
const GALAXY_ITEM = /^\d+\. \*\*(?<name>[^*]+)\*\* - \[\[(?<cls>Military|Culture|Production|Science)\]\] (?<level>\d+): (?<text>.*)/;

/** The Galaxy cards a rules page gives by example: the items after the line matching `start` */
export function parseGalaxyCards(md: string, source: string, type: GalaxyCardDef['type'], start: RegExp, stop?: RegExp): GalaxyCardDef[] {
  const cards = items(md, start, stop).map((item) => {
    const m = item.match(GALAXY_ITEM)?.groups;
    if (!m) throw new Error(`rules/${source}: not a Galaxy card with a Class and a Level: ${item}`);
    return { name: m.name, type, klass: CLASS_NAMES[m.cls], level: Number(m.level), text: m.text, source };
  });
  if (!cards.length) throw new Error(`rules/${source}: no ${type} examples`);
  return cards;
}

/** The Event examples of rules/Galaxy/Event.md */
export const parseEvents = (md: string) => parseGalaxyCards(md, 'Galaxy/Event.md', 'Event', /^### Event Examples/, /^#/);

/** The Hyperstructure examples of rules/Galaxy/Galaxy.md 6, one per Class */
export const parseGalaxyHyperstructures = (md: string) => parseGalaxyCards(md, 'Galaxy/Galaxy.md', 'Hyperstructure', /\[\[Hyperstructure\]\] examples/);

/** A card id by its Strong End in the notation: `HS4c` is `Hyperstructure 4C`, see [[Notation]] */
function cardOfShort(short: string): string {
  const m = /^(HS|[SHBCT])(\d)([mcps])$/.exec(short);
  if (!m) throw new Error(`rules/Opening.md: ${short} is no card of the Deck`);
  return `${TYPES[m[1]]} ${m[2]}${m[3].toUpperCase()}`;
}

/** The named Openings of rules/Opening.md: a column each, the rows Reserve, Fac1-4, Lab1-5, a pile top first */
export function parseOpenings(md: string): OpeningDef[] {
  const rows = md
    .split('\n')
    .filter((l) => l.startsWith('|'))
    .map((l) => l.trim().split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim()));
  if (rows.length < 3) throw new Error('rules/Opening.md: no table of the Openings');
  const [head, , ...body] = rows;
  const pile = (cell: string) => (cell ? cell.split(/\s+/).map(cardOfShort).reverse() : []);
  return head.slice(1).map((cell, i) => {
    // the name may be bold or linked, as `uwiki link` marks a page's alias
    const name = cell.replace(/\*\*|\[\[|\]\]/g, '').replace(/^.*\|/, '');
    const o: OpeningDef = { name, heroes: [], factory: [], laboratory: [] };
    for (const cells of body) {
      const row = cells[0].replace(/\[\[|\]\]/g, '');
      const cards = pile(cells[i + 1] ?? '');
      if (row === 'Reserve') o.heroes = cards.reverse();
      else if (/^Fac\d$/.test(row)) o.factory.push(cards);
      else if (/^Lab\d$/.test(row)) o.laboratory.push(cards);
      else throw new Error(`rules/Opening.md: unknown row ${row}`);
    }
    return o;
  });
}
