// The Deck viewer's data, read from the rules pages at build time. The cards come from the engine's own
// parser, as the game has them; the rest of what the viewer shows is read here.
import { type Ability, type CardDef, deckLines, type Klass, parseAliases, parseDeck, TECH_FOLDERS } from '@8bitgalaxy/engine';
import { printedTech } from '../format';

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
  Deck: 'rules/Cards/Deck.md',
  World: 'rules/Galaxy/WorldDeck.md',
  Galaxy: 'rules/Duel.md, rules/Galaxy/Event.md, rules/Galaxy/Galaxy.md',
  Space: 'rules/Duel.md',
  Anatomy: 'rules/Cards/Card.md, rules/Properties, rules/States',
};

export type Cls = 'm' | 'c' | 'p' | 's';
export const CLASSES: Cls[] = ['m', 'c', 'p', 's'];
export const CLASS_NAMES: Record<Cls, string> = { m: 'Military', c: 'Culture', p: 'Production', s: 'Science' };
const CLASS_LETTERS: Record<string, Cls> = { Military: 'm', Culture: 'c', Production: 'p', Science: 's' };
export const KLASS: Record<Cls, Klass> = { m: 'M', c: 'C', p: 'P', s: 'S' };
export const TYPE_NAMES: Record<string, string> = { S: 'Ship', H: 'Hero', B: 'Base', C: 'Colony', HS: 'Hyperstructure', T: 'Tool', W: 'World' };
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
  /** the Abilities in Notation: `2m Smuggle` */
  text: string;
}
export interface DeckCard {
  def: CardDef;
  /** `S4M`, a duplicate `S4M.2` */
  key: string;
  id: string;
  /** the Type letter of Notation, W a World */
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
/** One Ability in Notation: `2m`, `+1m`, `+1d`, `Recon` */
export function notation(a: Ability, cls: Cls): string {
  if (a.kind === 'power') return `${a.base}${cls}`;
  if (a.kind === 'plus') return `+${a.n}${a.what === 'power' ? cls : UNIT_LETTERS[a.what]}`;
  return printedTech(a.tech, KLASS[cls]);
}
/** The unit of an Ability in Notation: a Class letter, `d`, `r`, `Draw` */
export const unitOf = (a: Ability, cls: Cls) => (a.kind === 'plus' && a.what !== 'power' ? UNIT_LETTERS[a.what] : cls);

function end(e: CardDef['strong']): End {
  const cls = e.klass.toLowerCase() as Cls;
  const text = [...e.primary, ...e.secondary].map((a) => notation(a, cls)).join(' ');
  return { level: e.level, extra: e.extraCost, cls, primary: e.primary, secondary: e.secondary, text };
}

const ALIASES = parseAliases(Object.assign({}, ...TECH_FOLDERS.map(folder)));

function deck(path: string): DeckCard[] {
  const md = page(path);
  const lines = deckLines(md);
  const seen: Record<string, number> = {};
  return parseDeck(md, ALIASES).map((def, i) => {
    const line = lines[i].split(/\s+/).join(' ');
    const type = line.match(/^(?:\d+× )?(HS|[A-Z])/)![1];
    const strong = end(def.strong);
    const weak = end(def.weak);
    const id = `${type}${strong.level}${def.strong.klass}`;
    const n = (seen[id] = (seen[id] ?? 0) + 1);
    const techs = (['Strong', 'Weak'] as const).flatMap((side) =>
      [...def[side === 'Strong' ? 'strong' : 'weak'].primary, ...def[side === 'Strong' ? 'strong' : 'weak'].secondary]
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
// a Galaxy card item: 1. **Citadel** - [[Military]] 7: +3 Defense ..., see Galaxy#6, Event#Examples;
// every Card has a Class and a Level, see Card#4
const GALAXY_ITEM = /^\d+\. \*\*(?<name>[^*]+)\*\* - \[\[(?<cls>Military|Culture|Production|Science)\]\] (?<level>\d): (?<text>.*)/;
const NUMBERS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };

function galaxyCards(path: string, start: RegExp, type: string, stop?: RegExp): Omit<GalaxyCard, 'key'>[] {
  return items(page(path), start, stop).map((item) => {
    const m = item.match(GALAXY_ITEM)?.groups;
    if (!m) throw new Error(`rules/${path}: not a Galaxy card with a Class and a Level: ${item}`);
    return { name: m.name, type, cls: CLASS_LETTERS[m.cls], level: Number(m.level), text: plain(m.text), copies: 1, source: path.split('/').pop()!.slice(0, -3) };
  });
}

/** The Galaxy's cards the rules name: the Ancient deck of Duel#8, the Event examples, the Hyperstructures of Galaxy#6 */
function galaxy(): GalaxyCard[] {
  const duel = page('Duel.md').split(/\s+/).join(' ');
  const m = duel.match(/\[\[Ancient\]\] deck: (\d+) \[\[Ancient\]\]s, \[\[Level\]\] ([\d, ]+) and (\d+), (\w+) of each/);
  if (!m) throw new Error('rules/Duel.md: no Ancient deck in item 8');
  const levels = [...m[2].split(', ').map(Number), Number(m[3])];
  const each = NUMBERS[m[4]] ?? 0;
  if (each * levels.length !== Number(m[1])) throw new Error(`rules/Duel.md: ${m[1]} Ancients are not ${m[4]} of each Level ${levels}`);
  // an Ancient is a Military Card, it defends with its Level, see Ancient#1, Ancient#2, Defense#3.1
  const ancients = levels.map((level) => ({
    name: 'Ancient', type: 'Ancient', cls: 'm' as Cls, level, defense: level, copies: each, source: 'Duel',
    text: `Defends a Wild Star with Defense ${level}, its Level`,
  }));
  return [
    ...ancients,
    ...galaxyCards('Galaxy/Event.md', /^### Event Examples/, 'Event', /^#/),
    ...galaxyCards('Galaxy/Galaxy.md', /\[\[Hyperstructure\]\] examples/, 'Hyperstructure'),
  ].map((c, i) => ({ ...c, key: `g${i}` }));
}

export interface Tile {
  key: string;
  type: string;
  length: number;
  extra: string;
  copies: number;
  placed?: boolean;
}
/** The Space tiles of the Duel: the Voids placed at the start and the Space bag table, see Duel#6 */
function space(): { tiles: Tile[]; rules: Record<string, string[]> } {
  const text = page('Duel.md');
  const m = text.split(/\s+/).join(' ').match(/The (\d+) \[\[Void\]\]s of \[\[Length\]\] (\d+)/);
  if (!m) throw new Error('rules/Duel.md: no placed Voids in item 6.1');
  const placed = [{ type: 'Void', length: Number(m[2]), extra: '0', copies: Number(m[1]), placed: true }];
  const bag: Omit<Tile, 'key'>[] = [];
  for (const line of text.split('\n')) {
    // a table row: Type | ExtraPrice | Tiles | the Tiles of Length 1, 2, ...; a link's \| is no cell border
    const cells = line.trim().split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim());
    if (cells.length < 4 || !/^\d+$/.test(cells[2]) || plain(cells[0]) === 'All') continue;
    const type = plain(cells[0]);
    const tiles = cells.slice(3).flatMap((c, i) => (/^\d+$/.test(c) && Number(c) ? [{ type, length: i + 1, extra: cells[1], copies: Number(c) }] : []));
    if (tiles.reduce((n, t) => n + t.copies, 0) !== Number(cells[2])) throw new Error(`rules/Duel.md: the ${type} row does not add up to ${cells[2]}`);
    bag.push(...tiles);
  }
  if (!bag.length) throw new Error('rules/Duel.md: no Space bag table');
  const tiles = [...placed, ...bag].map((t, i) => ({ ...t, key: `s${i}` }));
  // what a Type does: the rules of its page after "is a Space type"
  const rules: Record<string, string[]> = {};
  for (const type of new Set(tiles.map((t) => t.type))) {
    const md = PAGES[`${RULES}Field/${type.split(' ').map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('')}.md`];
    if (md) rules[type] = items(md, /^---$/, /^#/).slice(1).map((i) => plain(i.replace(/^\d+\. /, '')));
  }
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
  cards: indexed(deck('Cards/Deck.md')),
  world: indexed(deck('Galaxy/WorldDeck.md')),
  galaxy: galaxy(),
  space: space(),
  techs,
  images: images(),
  anatomy: anatomy(),
};
export type Anatomy = typeof D.anatomy;
