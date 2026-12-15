// The Deck viewer's data. Every card and Tile comes from the engine, which reads the decks of the rules into
// deck.json: the cards, the Worlds, the Galaxy deck, the Space bag and the Voids a new Duel lays, the Event and
// Hyperstructure examples. The rules pages, read at build time, give only the text the engine doesn't hold: the
// Technology catalog, the rules of a Space Type and the Anatomy.
import { type Ability, allCardDefs, bagTile, type CardDef, createGame, deckLine, galaxyDeckDefs, galaxyDefs, galaxyLetter, type Klass, LETTER, printedOf, scenario, type SpaceType, spacePlus, spaceSpec, strongTile, type Tile as SpaceTile, weakFace, worldDefs } from '@8bitgalaxy/engine';
import { printedTech } from '../format';
import { SPACE_LOOK } from '../spaceLook';

const RULES = '../../../../rules/';
const PAGES = import.meta.glob('../../../../rules/**/*.md', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
const TYPE_IMAGES = import.meta.glob('../../../../public/images/types/*', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

/** A rules page by its path in rules/: `Cards/Deck.md` */
function page(path: string): string {
  const md = PAGES[RULES + path];
  if (md === undefined) throw new Error(`no page rules/${path}`);
  return md;
}
/** The pages of a folder of rules/ by name */
const folder = (dir: string): Record<string, string> =>
  Object.fromEntries(
    Object.entries(PAGES)
      .filter(([p]) => p.startsWith(`${RULES}${dir}/`))
      .map(([p, md]) => [p.slice(RULES.length + dir.length + 1, -3), md]),
  );

export const SOURCES = {
  Deck: 'engine deck.json, of rules/Cards/Deck.md',
  Galaxy: 'engine deck.json, of rules/Galaxy/GalaxyDeck.md',
  Examples: 'engine deck.json, of rules/Duel.md, rules/Galaxy/Event.md, rules/Galaxy/Galaxy.md',
  Space: 'engine deck.json, of rules/Field/SpaceBag.md, and setup',
  Anatomy: 'rules/Cards/Card.md, rules/Properties, rules/States',
};

export type Cls = 'm' | 'c' | 'p' | 's';
export const CLASSES: Cls[] = ['m', 'c', 'p', 's'];
export const CLASS_NAMES: Record<Cls, string> = { m: 'Military', c: 'Culture', p: 'Production', s: 'Science' };
const CLASS_LETTERS: Record<string, Cls> = { Military: 'm', Culture: 'c', Production: 'p', Science: 's' };
export const KLASS: Record<Cls, Klass> = { m: 'M', c: 'C', p: 'P', s: 'S' };
export const TYPE_NAMES: Record<string, string> = { S: 'Ship', H: 'Hero', B: 'Base', C: 'Colony', HS: 'Hyperstructure', T: 'Tool', W: 'World', A: 'Ancient', E: 'Event', O: 'Objective', D: 'Derelict', M: 'Monolith' };
/** Ends per Level of every Class, see Deck#6 */
export const EXPECTED_ENDS: Record<number, number> = { 0: 2, 1: 6, 2: 4, 3: 4, 4: 4, 5: 2, 6: 2, 7: 1, 8: 1 };

const WIKILINK = /\[\[([^\]|#]*)(?:#[^\]|]*)?(?:\\?\|([^\]]*))?\]\]/g;
/** Markdown to text: a link reads as its label */
export const plain = (text: string) =>
  text.replace(WIKILINK, (_, p: string, label?: string) => label || p).replaceAll('\\|', '|').replaceAll('**', '');

/* ---------- the cards: the engine's CardDefs and what the viewer shows of them ---------- */

export interface End {
  level: number;
  extra: number;
  cls: Cls;
  primary: Ability[];
  secondary: Ability[];
  /** the third row, see TertiaryAbility: empty for most cards */
  tertiary: Ability[];
  /** the Abilities in Notation: `2m Smuggle` */
  text: string;
}
export interface DeckCard {
  def: CardDef;
  /** `S4M`, a duplicate `S4M.2` */
  key: string;
  id: string;
  /** the Type letter of Notation, a Galaxy one by its own name: W a World, A an Ancient, see GalaxyDeck 2 */
  type: string;
  /** the Type the rules give it: a World is a Colony */
  typeName: string;
  name: string;
  copies: number;
  strong: End;
  weak: End;
  price: number;
  techs: { name: string; end: 'Strong' | 'Weak' }[];
  prereq: { level: number; cls: Cls }[];
  /** the line of the deck listing */
  line: string;
  search: string;
  kinds: Set<string>;
  scopes: Set<string>;
}

const UNIT_LETTERS: Record<string, string> = { anypower: 'power', defense: 'd', range: 'r', capacity: 'l', energy: 'e', goods: 'g', draw: 'Draw', restore: 'restore' };
/** One Ability in Notation: `+1m`, `+1d`, `Recon` */
export function notation(a: Ability, cls: Cls): string {
  if (a.kind === 'plus') return `+${a.n}${a.what === 'power' ? (a.klass?.toLowerCase() ?? cls) : UNIT_LETTERS[a.what]}`;
  // a spent Ability in brackets, see [[Deck]] 2.2
  if (a.kind === 'spent') return `(${notation(a.of, cls)})`;
  return printedTech(a.tech, KLASS[cls]);
}
/** The unit of an Ability in Notation: a Class letter, `d`, `r`, `Draw` */
export const unitOf = (a: Ability, cls: Cls) => (a.kind === 'plus' ? (a.what !== 'power' ? UNIT_LETTERS[a.what] : (a.klass?.toLowerCase() ?? cls)) : cls);

function end(e: CardDef['strong']): End {
  const cls = e.klass.toLowerCase() as Cls;
  const text = printedOf(e).map((a) => notation(a, cls)).join(' ');
  return { level: e.level, extra: e.extraCost, cls, primary: e.primary, secondary: e.secondary, tertiary: e.tertiary ?? [], text };
}

/** The engine's cards, the listing line each prints back, see Notation */
function deck(defs: CardDef[]): DeckCard[] {
  const seen: Record<string, number> = {};
  return defs.map((def) => {
    const line = deckLine(def);
    // a Galaxy card has its own letter, a World is a Colony of no Faction, see GalaxyDeck 2
    const type = galaxyLetter(def.id) ?? LETTER[def.type];
    const strong = end(def.strong);
    const weak = end(def.weak);
    const id = `${type}${strong.level}${def.strong.klass}`;
    const n = (seen[id] = (seen[id] ?? 0) + 1);
    const techs = (['Strong', 'Weak'] as const).flatMap((side) =>
      printedOf(def[side === 'Strong' ? 'strong' : 'weak'])
        .filter((a) => a.kind === 'tech')
        .map((a) => ({ name: (a as { tech: string }).tech, end: side })),
    );
    return {
      def,
      key: id + (n > 1 ? `.${n}` : ''),
      id,
      type,
      typeName: def.type,
      name: def.id,
      copies: def.copies ?? 1,
      strong,
      weak,
      price: strong.level + strong.extra,
      techs,
      prereq: def.prerequisites.map((p) => ({ level: p.level, cls: p.klass.toLowerCase() as Cls })),
      line,
      search: '',
      kinds: new Set(),
      scopes: new Set(),
    };
  });
}

/* ---------- the Technology catalog, Technology#3 ---------- */

export interface Tech {
  name: string;
  levels: string;
  kind: string;
  hub: string;
  types: string[];
  factions: string[];
  scope: string;
  desc: string;
  classes: Cls[];
  minLevel: number;
}
const TECH_ITEM = /^(?<name>[^:]+): (?<levels>.+?) - (?<kind>.+?) - (?<types>.+?) - (?<factions>.+?) - (?<scope>\S+)(?: (?<desc>.*))?$/;

function catalog(): Record<string, Tech> {
  const items: string[][] = [];
  let current: string[] | null = null;
  let inside = false;
  for (const line of page('Concepts/Technology.md').split('\n')) {
    if (line.startsWith('#')) {
      inside = line.trim() === '#### List';
      continue;
    }
    if (!inside) continue;
    const m = line.match(/^\d+\. (.*)/);
    if (m) items.push((current = [m[1]]));
    else if (current && /^[ \t]/.test(line) && line.trim()) current.push(line.trim());
  }
  const techs: Record<string, Tech> = {};
  for (const item of items) {
    const name = item[0].match(/^\[\[([^\]|#]*)/);
    const m = plain(item.join(' ')).match(TECH_ITEM)?.groups;
    if (!name || !m) continue;
    const levels = m.levels;
    techs[name[1]] = {
      name: name[1],
      levels,
      kind: m.kind.endsWith('Hub') ? 'Hub' : m.kind,
      hub: m.kind.endsWith('Hub') ? m.kind : '',
      types: m.types.split(', '),
      factions: m.factions.split(', '),
      scope: m.scope,
      desc: (m.desc ?? '').trim(),
      classes: CLASSES.filter((k) => [...levels.matchAll(/\d+([mcps]+)/g)].some((x) => x[1].includes(k))),
      minLevel: Math.min(99, ...[...levels.matchAll(/(\d+)[mcps]/g)].map((x) => Number(x[1]))),
    };
  }
  return techs;
}

/* ---------- the Galaxy's cards and the Space tiles ---------- */

/** The numbered items after the line matching `start` up to the line matching `stop`, each joined to one line */
function items(text: string, start: RegExp, stop = /^\S/): string[] {
  const out: string[] = [];
  let inside = false;
  for (const line of text.split('\n')) {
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

export interface GalaxyCard {
  key: string;
  name: string;
  type: string;
  cls: Cls;
  level: number;
  defense?: number;
  text: string;
  copies: number;
  source: string;
}
/** The Galaxy's cards the rules give by example, from the engine: the Event examples */
function galaxy(): GalaxyCard[] {
  const examples = galaxyDefs().map((g) => ({
    name: g.name, type: g.type, cls: g.klass.toLowerCase() as Cls, level: g.level, text: plain(g.text), copies: 1, source: g.source.split('/').pop()!.slice(0, -3),
  }));
  return examples.map((c, i) => ({ ...c, key: `g${i}` }));
}

/** The key of an Event's name, as printed or as written: `AncientProduction`, `Ancient production` */
export const eventKey = (name: string) => name.replace(/[^A-Za-z]/g, '').toLowerCase();
/**
 * The Events, Objectives and Monoliths of the Galaxy deck by the name a card prints, `AncientOutbreak`: their Type
 * and text, from GalaxyDeck and the Event examples
 */
function events(): Record<string, string> {
  return Object.fromEntries(Object.entries(galaxyTexts()).map(([k, t]) => [k, `${t.type} ${t.name}, ${t.klass}: ${t.rule}`]));
}
/**
 * What an Event, an Objective or a Monolith does, by the key of its name: its Type, name, Class and Level as
 * `Culture 2`, and its text as the card prints it, capitalized, without the rules' `, see Galaxy#7`
 */
export interface GalaxyText {
  type: string;
  name: string;
  klass: string;
  /** as the rules write it */
  rule: string;
  /** as the card prints it */
  text: string;
}
function galaxyTexts(): Record<string, GalaxyText> {
  const out: Record<string, GalaxyText> = {};
  const lists = [['Event', 'Galaxy/Event.md', /^### Event Examples/], ['Event', 'Galaxy/GalaxyDeck.md', /^### Events/], ['Objective', 'Galaxy/GalaxyDeck.md', /^### Objectives/], ['Monolith', 'Galaxy/GalaxyDeck.md', /^### Monoliths/]] as const;
  for (const [type, path, start] of lists)
    for (const item of items(page(path), start, /^#/)) {
      const m = plain(item.replace(/\s+/g, ' ')).match(/^\d+\. (.+?) - (.+?): (.+)$/);
      if (!m) continue;
      const text = m[3].replace(/, see [^,]+$/, '');
      out[eventKey(m[1])] = { type, name: m[1], klass: m[2], rule: m[3], text: text[0].toUpperCase() + text.slice(1) };
    }
  return out;
}

export interface Tile {
  key: string;
  type: SpaceType;
  /** a Black hole has none: 0 */
  length: number;
  price: number;
  copies: number;
  /** in Notation: `Belt2r+2g` */
  spec: string;
  /** its Plus in Notation: a Deposit `+2g`, a Plus of Power `+1p` */
  plus?: string;
  /** the Weak face it flips to once used, its Strong face's Plus spent, see [[Sector]] */
  weak?: { type: SpaceType; length: number; spent?: string; was: SpaceType; spec: string };
  /** how many of the copies are laid face up at the start, not drawn from the bag */
  placed?: number;
}
/** A Tile's two faces: the Strong one's Plus, the Weak one if it flips */
function faces(t: SpaceTile): Pick<Tile, 'plus' | 'weak'> {
  const w = weakFace(t);
  const plus = spacePlus(t);
  return {
    ...(plus ? { plus } : {}),
    ...(w ? { weak: { type: w.type, length: w.length, ...(plus ? { spent: plus } : {}), was: t.type, spec: spaceSpec({ ...w, strong: t }) } } : {}),
  };
}
/** The rules of a Space Type: the items of its page after the one that names it a Space type */
function typeRules(type: SpaceType): string[] {
  const md = PAGES[`${RULES}Field/${SPACE_LOOK[type].page}.md`];
  return type === 'normal' || !md ? [] : items(md, /^---$/, /^#/).slice(1).map((i) => plain(i.replace(/^\d+\. /, '')));
}
/**
 * The Space tiles of the Duel as the engine lays them: the list of SpaceBag, the Nebulae a new game lays face up
 * on their Weak face among them, see Duel#6.1, the rest one Tile on each Hidden Space
 */
function space(): { tiles: Tile[]; rules: Record<string, string[]> } {
  const game = createGame({ seed: 1, players: [{ name: 'A' }, { name: 'B' }] });
  const all: Omit<Tile, 'key'>[] = scenario.SPACE_BAG.map((r) => ({ type: r.type, length: r.length, price: r.price, copies: r.n, spec: spaceSpec(r), ...faces(bagTile(r)) }));
  // a Tile placed at the start, on its Weak face, is the Tile of its Strong face, one of the list's copies
  for (const sp of Object.values(game.spaces).filter((x) => x.revealed)) {
    const s = strongTile(sp);
    const t = all.find((x) => x.spec === spaceSpec(s) && x.price === s.cost);
    if (!t) throw new Error(`the engine lays ${spaceSpec(s)} at the start, the list has none`);
    t.placed = (t.placed ?? 0) + 1;
  }
  const laid = Object.values(game.spaces).length;
  const listed = all.reduce((n, t) => n + t.copies, 0);
  if (laid !== listed) throw new Error(`the engine lays ${laid} Tiles, the list holds ${listed}`);
  const tiles = all.map((t, i) => ({ ...t, key: `s${i}` }));
  const rules = Object.fromEntries([...new Set(tiles.map((t) => t.type))].map((type) => [type, typeRules(type)]));
  return { tiles, rules };
}

/* ---------- the Anatomy: every Card Property and State as the rules define them ---------- */

/** A page's numbered rules and notes, nested ones numbered 3.1, the text in markdown */
export interface Rules {
  rules: [string, string][];
  notes: [string, string][];
}
function rulesOf(md: string): Rules {
  const out: Rules = { rules: [], notes: [] };
  let section: keyof Rules | null = 'rules';
  let stack: string[] = [];
  let fence = false;
  for (const line of md.replace(/^---\n[\s\S]*?\n---\n/, '').split('\n')) {
    if (line.startsWith('```')) {
      fence = !fence;
      continue;
    }
    if (fence) continue;
    if (line.startsWith('#')) {
      section = line.trim() === '#### Notes' ? 'notes' : null;
      stack = [];
      continue;
    }
    if (!section) continue;
    const m = line.match(/^(\t*)(\d+)\. (.*)$/);
    if (m) {
      stack = [...stack.slice(0, m[1].length), m[2]];
      out[section].push([stack.join('.'), m[3].trim()]);
    } else if (out[section].length && /^[ \t]/.test(line) && line.trim()) out[section][out[section].length - 1][1] += ' ' + line.trim();
  }
  return out;
}

/** The first table of a page: its rows of cells in markdown, the header first */
function table(md: string): string[][] {
  const rows: string[][] = [];
  for (const line of md.split('\n')) {
    if (line.startsWith('|')) {
      const cells = line.trim().split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim());
      if (!cells.every((c) => /^[-: ]*$/.test(c))) rows.push(cells);
    } else if (rows.length) break;
  }
  return rows;
}

export interface Handle {
  role?: string;
  origin?: string;
  any?: boolean;
  text: string;
}
// Class#5: the Cards a Class handles, by Role, by Origin or any
const HANDLES: Record<string, Omit<Handle, 'text'>> = {
  '[[Actor]]s': { role: 'Actor' },
  '[[Social]] [[Card]]s': { origin: 'Social' },
  '[[Industrial]] [[Card]]s': { origin: 'Industrial' },
  'any [[Card]]': { any: true },
};

/** The Card Properties by kind, Property#1, each Property and State page's rules, the Type table of Card,
 * the State table of State and the Class handling of Class#5 */
function anatomy() {
  const property = rulesOf(page('Properties/Property.md'));
  const kinds: Record<string, string[]> = {};
  for (const [, text] of property.rules) {
    const m = text.match(/^\*\*(physical|explicit|implicit)\*\*[^:]*: (.*)/);
    if (m) kinds[m[1]] = [...m[2].matchAll(WIKILINK)].map((l) => l[1]);
  }
  if (Object.keys(kinds).sort().join() !== 'explicit,implicit,physical') throw new Error('rules/Properties/Property.md: no physical, explicit and implicit Properties in item 1');
  const properties = Object.fromEntries(Object.values(kinds).flat().map((name) => [name, rulesOf(page(`Properties/${name}.md`))]));
  const states = Object.fromEntries(Object.entries(folder('States')).sort(([a], [b]) => (a < b ? -1 : 1)).map(([name, md]) => [name, rulesOf(md)]));
  const handles = {} as Record<Cls, Handle>;
  for (const line of page('Properties/Class.md').split('\n')) {
    const m = line.match(/^\t+\d+\. \[\[(Military|Culture|Production|Science)\]\] - (.+)$/);
    if (!m) continue;
    const h = HANDLES[m[2].trim()];
    if (!h) throw new Error(`rules/Properties/Class.md: unknown Cards a Class handles: ${m[2]}`);
    handles[CLASS_LETTERS[m[1]]] = { ...h, text: m[2].trim() };
  }
  if (Object.keys(handles).length !== 4) throw new Error('rules/Properties/Class.md: no handling of each Class in item 5');
  const card = page('Cards/Card.md');
  return { kinds, properties, states, property, types: table(card), card: rulesOf(card), stateTable: table(page('States/State.md')), handles };
}

/* ---------- the Type images and their credits ---------- */

export interface TypeImage {
  svg: string;
  name: string;
  url: string;
  author: string;
}
function images(): Record<string, TypeImage> {
  const dir = '../../../../public/images/types/';
  const out: Record<string, TypeImage> = {};
  for (const m of TYPE_IMAGES[`${dir}README.md`].matchAll(/^\| (\w+) \| `([\w-]+\.svg)` \| \[[^\]]+\]\(([^)]+)\) \| ([^|]+?) \|$/gm))
    out[m[1]] = { svg: TYPE_IMAGES[dir + m[2]], name: m[2].slice(0, -4), url: m[3], author: m[4] };
  return out;
}

/* ---------- all of it ---------- */

const techs = catalog();
/** a card's search text, its Technology kinds and scopes */
function indexed(cards: DeckCard[]): DeckCard[] {
  for (const c of cards) {
    const techText = c.techs.map((t) => `${t.name} ${techs[t.name]?.desc ?? ''}`).join(' ');
    c.search = [c.name, c.id, c.line, techText].join(' ').toLowerCase();
    c.kinds = new Set(c.techs.map((t) => techs[t.name]?.kind).filter(Boolean));
    if (!c.kinds.size) c.kinds.add('None');
    c.scopes = new Set(c.techs.map((t) => techs[t.name]?.scope).filter(Boolean));
  }
  return cards;
}

export const D = {
  cards: indexed(deck(allCardDefs())),
  world: indexed(deck(worldDefs())),
  /** the Galaxy deck: its list and the Worlds, one shuffle, see GalaxyDeck */
  galaxyDeck: indexed(deck([...galaxyDeckDefs(), ...worldDefs()])),
  events: events(),
  /** an Event's effect, an Objective's task, a Monolith's Ability, by eventKey: printed on the card */
  texts: galaxyTexts(),
  galaxy: galaxy(),
  space: space(),
  techs,
  images: images(),
  anatomy: anatomy(),
};
export type Anatomy = typeof D.anatomy;
