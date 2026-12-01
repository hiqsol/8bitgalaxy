// Parses the Deck and the Technology catalog of the rules into card definitions.
// Self-contained: run by plain node in scripts/cards.ts.
import type { Ability, CardDef, CardType, EndDef, Klass, PlusKind, Prerequisite, TechScope } from '../types.ts';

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

/** What an End gives: the first item is the Primary, the rest the Secondary */
function parseGives(text: string, head: { level: number; extraCost: number; klass: Klass }, aliases: Aliases): EndDef {
  const [primary = '', ...secondary] = text.trim().split(/\s+/).filter(Boolean);
  return {
    ...head,
    primary: primary ? parseAbility(primary, head.klass, aliases) : [],
    secondary: secondary.flatMap((t) => parseAbility(t, head.klass, aliases)),
  };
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
  const letter = a.what === 'power' ? k : PLUS_LETTERS[a.what];
  if (!letter) throw new Error(`no print for a Plus of ${a.what}`);
  return `+${a.n}${letter}`;
}

/** What an End gives as printed, the inverse of parseGives: the Primary combined by `+`, then the Secondary */
function printGives(e: EndDef): string {
  const k = e.klass;
  const primary = e.primary.map((a, i) => (i ? `+${printAbility(a, k).replace(/^\+/, '')}` : printAbility(a, k))).join('');
  return [primary || '-', ...e.secondary.map((a) => printAbility(a, k))].join(' ');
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
