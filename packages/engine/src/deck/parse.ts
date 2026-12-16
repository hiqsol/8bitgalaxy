// Parses the decks of the rules into definitions: the Deck, the Galaxy deck with its Worlds, the Space bag,
// the Galaxy cards given by example, and the Technology catalog. Self-contained: run by plain node in scripts/cards.ts.
import type { Ability, BagRow, CardDef, CardText, CardType, EndDef, GalaxyCardDef, Klass, OpeningDef, PlusKind, Prerequisite, SpaceType, TechScope } from '../types.ts';

/** [[Type]] letters of the card notation, see [[Notation]] */
const TYPES: Record<string, CardType> = {
  S: 'Ship',
  H: 'Hero',
  B: 'Base',
  C: 'Colony',
  HS: 'Hyperstructure',
  T: 'Tool',
  // a World is a Colony of no Faction, see [[GalaxyDeck]]
  W: 'Colony',
  // the Galaxy's Types are the Deck's under Galaxy names, see [[Galaxy]] 2
  A: 'Hero',
  E: 'Ship',
  O: 'Base',
  D: 'Tool',
  M: 'Hyperstructure',
};
/** The Galaxy's own names of its Types by letter, a card's id starts with one, see [[GalaxyDeck]] 2 */
export const GALAXY_NAMES: Record<string, string> = { W: 'World', A: 'Ancient', E: 'Event', O: 'Objective', D: 'Derelict', M: 'Monolith' };
/** The letter of a Galaxy card by its id, none for a Deck card */
export const galaxyLetter = (id: string) => Object.keys(GALAXY_NAMES).find((l) => id.startsWith(`${GALAXY_NAMES[l]} `));
/** [[Plus]] letters besides a Class letter: power of that Class */
const PLUS_KINDS: Record<string, PlusKind> = { d: 'defense', r: 'range', l: 'capacity', e: 'energy', g: 'goods', Draw: 'draw' };
/** [[Plus]] words as a card prints them whole, see [[GalaxyDeck]] Worlds 3: `+3defence`, `+1power` is a Power of any Class */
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

/** One printed item: `+2m` Power, `+1d` Defense, a Technology; `A+B` combines them */
export function parseAbility(token: string, klass: Klass, aliases: Aliases = {}): Ability[] {
  // `-` gives nothing, see [[GalaxyDeck]] 5
  if (token === TBD || token === '-') return [];
  // a spent Ability, in brackets, printed grey: `(PlusHero)`, `(+1Draw)`, see [[Deck]] 2.2
  const spent = token.match(/^\((.+)\)$/);
  if (spent) {
    return parseAbility(spent[1], klass, aliases).map((of) => {
      if (of.kind === 'spent') throw new Error(`spent twice ${token}`);
      return { kind: 'spent', of } satisfies Ability;
    });
  }
  // a Power is a Plus, see [[Deck]] 2.2
  if (/^\d+[mcps]$/.test(token)) throw new Error(`a Power is printed as a Plus: +${token}`);
  const word = token.match(/^\+(\d+)([A-Za-z]{2,})$/);
  if (word && PLUS_WORDS[word[2].toLowerCase()]) return [{ kind: 'plus', what: PLUS_WORDS[word[2].toLowerCase()], n: Number(word[1]) }];
  const plus = token.match(/^\+(\d+)([a-z])$/);
  if (plus) {
    const n = Number(plus[1]);
    if (PLUS_KINDS[plus[2]]) return [{ kind: 'plus', what: PLUS_KINDS[plus[2]], n }];
    // a Power of another Class names it, see [[Plus]] 3.1
    const of = klassOf(plus[2]);
    return [of === klass ? { kind: 'plus', what: 'power', n } : { kind: 'plus', what: 'power', n, klass: of }];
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

/** Card definitions from rules/Cards/Deck.md or rules/Galaxy/GalaxyDeck.md, a line per card in [[Notation]] */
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
      id: `${GALAXY_NAMES[letter] ?? type} ${strong.level}${strong.klass}`,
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

/** One printed item, the inverse of parseAbility: `+1m`, `+1d`, a Technology by its name */
export function printAbility(a: Ability, klass: Klass): string {
  const k = klass.toLowerCase();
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

/** A card's line of the Deck listing in [[Notation]], the inverse of parseDeck: `2× S2+1m/1+2s: +1m Retreat / +1s +1s << *2m` */
export function deckLine(def: CardDef): string {
  const letter = galaxyLetter(def.id) ?? Object.keys(TYPES).find((l) => !GALAXY_NAMES[l] && TYPES[l] === def.type)!;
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

/** A Space Type by its name in the Notation: the plain one is just Space, see [[Notation]] */
const SPACE_TYPES: Record<string, SpaceType> = {
  Space: 'normal',
  Belt: 'belt',
  Nebula: 'nebula',
  Quasar: 'quasar',
  Pulsar: 'pulsar',
  HyperPass: 'hyperpass',
  Void: 'void',
  BlackHole: 'blackhole',
};

/**
 * A face of a Tile: `Belt2r+2g`, `Space1r+1p`, `Quasar1r+g->e`, `Void2r+1m`; a Weak one with its Plus spent,
 * `Space1r(+2g)`, a Quasar's gone dark `BlackHole(g->e)`
 */
const FACE = /^(?<name>[A-Za-z]+?)(?:(?<length>\d)r)?(?<plus>\+\d[gepcms]|\+g->e)?(?:\((?<spent>\+\d[gepcms]|\+?g->e)\))?$/;
// a line of the list: `2× Space1r+1p / Space1r(+1p) << 3×Explore`
const BAG_LINE = /^(?<n>\d+)[×x] +(?<strong>\S+) +\/ +(?<weak>\S+) +<< +(?<price>\d+)[×x]Explore$/;

function readFace(spec: string, line: string) {
  const m = FACE.exec(spec)?.groups;
  const type = m && SPACE_TYPES[m.name];
  if (!m || !type) throw new Error(`rules/Field/SpaceBag.md: no Tile face ${spec}: ${line}`);
  // a Black hole has no Length: 0, see [[BlackHole]]
  if ((type === 'blackhole') !== !m.length) throw new Error(`rules/Field/SpaceBag.md: ${spec} ${type === 'blackhole' ? 'has no' : 'needs a'} Length: ${line}`);
  if ((m.plus === '+g->e') !== (type === 'quasar')) throw new Error(`rules/Field/SpaceBag.md: only a Quasar turns Goods into Energy, \`+g->e\`: ${line}`);
  // the Quasar's `+g->e` is no Plus of the Space: no Deposit, no Power, but spent all the same
  return { type, length: Number(m.length ?? 0), plus: m.plus, spent: m.spent?.replace(/^g/, '+g') };
}

/**
 * The Space bag of rules/Field/SpaceBag.md: a list of the Tiles, a line their copies, the Strong face, `/`, the Weak
 * face, `<<` the Price: `2× Belt2r+2g / Space1r(+2g) << 4×Explore`, the Tiles the Duel lays at the start among
 * them, see [[SpaceBag]] 2, 7
 */
export function parseSpaceBag(md: string): BagRow[] {
  const block = /^```text\n([\s\S]*?)^```/m.exec(md)?.[1];
  if (!block) throw new Error('rules/Field/SpaceBag.md: no list of the Space bag');
  return block
    .split('\n')
    .filter((l) => l.trim())
    .map((line) => {
      const m = BAG_LINE.exec(line.trim())?.groups;
      if (!m) throw new Error(`rules/Field/SpaceBag.md: not a Tile as \`2× Space1r+1p / Space1r(+1p) << 3×Explore\`: ${line}`);
      const strong = readFace(m.strong, line);
      const weak = readFace(m.weak, line);
      if (weak.plus) throw new Error(`rules/Field/SpaceBag.md: a Weak face gives nothing, its Plus is spent in brackets: ${line}`);
      if (weak.spent !== strong.plus) throw new Error(`rules/Field/SpaceBag.md: the Weak face spends the Strong face's Plus, ${strong.plus ?? 'none'}: ${line}`);
      if (weak.type === strong.type && weak.length === strong.length && !strong.plus) throw new Error(`rules/Field/SpaceBag.md: the two faces are the same: ${line}`);
      const plus = strong.plus && strong.plus !== '+g->e' ? /\+(\d)([gepcms])/.exec(strong.plus)! : undefined;
      const res = plus && (plus[2] === 'g' || plus[2] === 'e') ? { resource: plus[2] === 'g' ? ('goods' as const) : ('energy' as const), n: Number(plus[1]) } : undefined;
      const power = plus && !res ? { klass: plus[2].toUpperCase() as Klass, n: Number(plus[1]) } : undefined;
      return {
        type: strong.type,
        length: strong.length,
        price: Number(m.price),
        n: Number(m.n),
        ...(res ? { deposit: res } : {}),
        ...(power ? { power } : {}),
        weak: { type: weak.type, length: weak.length },
      };
    });
}

const CLASS_NAMES: Record<string, Klass> = { Military: 'M', Culture: 'C', Production: 'P', Science: 'S' };
// a Galaxy card item: `1. **Supernova** - [[Science]] 6: [[Destroy]] everything ...`, every Card has a Class and a Level, see [[Card]] 4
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

/** The key of a Galaxy card's name, as printed or as written: `AncientCrusade`, `Ancient Crusade` */
export const textKey = (name: string) => name.replace(/[^A-Za-z]/g, '').toLowerCase();
/** Markdown as printed: a link as its label or page, no bold */
const plainText = (md: string) =>
  md.replace(/\[\[([^\]|#]*)(?:#[^\]|]*)?(?:\\?\|([^\]]*))?\]\]/g, (_, p: string, label?: string) => label || p).replaceAll('\\|', '|').replaceAll('**', '');

/**
 * What a Galaxy card prints under its Strong End, by the textKey of its Technology: an Event's effect, an
 * Objective's task, a Monolith's Ability, capitalized, without the rules' `, see Galaxy#7`; the Event examples
 * of rules/Galaxy/Event.md first, the Galaxy deck's lists over them
 */
export function parseCardTexts(galaxyDeckMd: string, eventMd: string): Record<string, CardText> {
  const lists = [
    ['Event', eventMd, /^### Event Examples/],
    ['Event', galaxyDeckMd, /^### Events/],
    ['Objective', galaxyDeckMd, /^### Objectives/],
    ['Monolith', galaxyDeckMd, /^### Monoliths/],
  ] as const;
  const out: Record<string, CardText> = {};
  for (const [type, md, start] of lists)
    for (const item of items(md, start, /^#/)) {
      const m = item.match(GALAXY_ITEM)?.groups;
      if (!m) continue;
      const text = plainText(m.text).replace(/, see [^,]+$/, '');
      out[textKey(m.name)] = { type, text: text[0].toUpperCase() + text.slice(1) };
    }
  return out;
}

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
