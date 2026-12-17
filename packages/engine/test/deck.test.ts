import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { galaxyLetter, parseAliases, parseCardTexts, parseDeck, parseEvents, parseGalaxyCards, parseSpaceBag, TECH_FOLDERS, textKey } from '../src/deck/parse.ts';

const rules = (path: string) => readFileSync(new URL(`../../../rules/${path}`, import.meta.url), 'utf8');

describe('parseDeck of the Worlds of the Galaxy deck', () => {
  const worlds = parseDeck(rules('Galaxy/GalaxyDeck.md')).filter((c) => galaxyLetter(c.id) === 'W');
  it('reads the Worlds as Colonies, GalaxyDeck Worlds', () => {
    expect(worlds.reduce((n, c) => n + (c.copies ?? 1), 0)).toBe(24);
    expect(worlds.every((c) => c.type === 'Colony' && c.id.startsWith('World '))).toBe(true);
  });
  it('reads a spent Plus in brackets, the whole Plus words, `+1Power` of any Class', () => {
    const byId = Object.fromEntries(worlds.map((c) => [c.id, c]));
    expect(byId['World 4C'].strong.primary).toEqual([{ kind: 'plus', what: 'goods', n: 1 }]);
    expect(byId['World 4C'].weak.primary).toEqual([{ kind: 'plus', what: 'anypower', n: 1 }]);
    expect(byId['World 4M'].strong.primary).toEqual([{ kind: 'plus', what: 'defense', n: 4 }]);
    expect(byId['World 4S'].weak.primary).toEqual([{ kind: 'plus', what: 'range', n: 1 }]);
    expect(byId['World 6M'].weak.primary).toEqual([{ kind: 'spent', of: { kind: 'tech', tech: 'Disrupt' } }]);
    expect(byId['World 6C'].weak.primary).toEqual([{ kind: 'spent', of: { kind: 'plus', what: 'draw', n: 1 } }]);
    expect(byId['World 6C'].strong.primary).toEqual([{ kind: 'plus', what: 'draw', n: 1 }]);
  });
});

describe('the other decks of the rules', () => {
  it('reads the Space bag list: 60 Tiles, 8 of them laid at the start, each with a Weak face of its own, a Black hole of no Length', () => {
    const bag = parseSpaceBag(rules('Field/SpaceBag.md'));
    expect(bag.reduce((n, r) => n + r.n, 0)).toBe(60);
    expect(bag).toContainEqual({ type: 'nebula', length: 1, price: 3, n: 8, deposit: { resource: 'energy', n: 1 }, weak: { type: 'void', length: 1 } });
    expect(bag).toContainEqual({ type: 'belt', length: 2, price: 4, n: 3, deposit: { resource: 'goods', n: 2 }, weak: { type: 'normal', length: 1 } });
    expect(bag).toContainEqual({ type: 'nebula', length: 4, price: 3, n: 1, deposit: { resource: 'energy', n: 2 }, weak: { type: 'void', length: 3 } });
    expect(bag).toContainEqual({ type: 'normal', length: 1, price: 3, n: 2, power: { klass: 'P', n: 1 }, weak: { type: 'normal', length: 1 } });
    expect(bag).toContainEqual({ type: 'quasar', length: 1, price: 4, n: 2, weak: { type: 'blackhole', length: 0 } });
    expect(bag).toContainEqual({ type: 'quasar', length: 4, price: 2, n: 1, weak: { type: 'blackhole', length: 0 } });
    // no Tile prints the same on both faces
    for (const r of bag) expect(r.weak!.type !== r.type || r.weak!.length !== r.length || r.deposit || r.power, JSON.stringify(r)).toBeTruthy();
  });
  it('refuses a Tile line that is no Tile: the same faces, a Plus on the Weak face, a Plus not spent', () => {
    const list = (line: string) => '```text\n' + line + '\n```\n';
    expect(() => parseSpaceBag(list('2× Space1r / Space1r << 3xExplore'))).toThrow(/the same/);
    expect(() => parseSpaceBag(list('2× Space1r+1p / Space1r+1p << 3xExplore'))).toThrow(/gives nothing/);
    expect(() => parseSpaceBag(list('2× Belt2r+2g / Space1r << 4xExplore'))).toThrow(/spends/);
    expect(() => parseSpaceBag(list('2× Space1r+g->e / BlackHole(g->e) << 4×Explore'))).toThrow(/Quasar/);
    // a Quasar gone dark spends what it did
    expect(() => parseSpaceBag(list('2× Quasar1r+g->e / BlackHole << 4×Explore'))).toThrow(/spends/);
    expect(parseSpaceBag(list('2× Quasar1r+g->e / BlackHole(g->e) << 4xExplore'))).toHaveLength(1);
    expect(() => parseSpaceBag(list('2× Space1r+1p / Space1r(+1p) << 3'))).toThrow(/not a Tile/);
  });
  it('reads the Event examples, each with a Class and a Level, and the Monoliths of the Galaxy deck', () => {
    expect(parseEvents(rules('Galaxy/Event.md'))[0]).toMatchObject({ name: 'Supernova', type: 'Event', klass: 'S', level: 6 });
    // a Monolith is a Galaxy Hyperstructure, one per Class, see [[Galaxy]] 2
    const monoliths = parseDeck(rules('Galaxy/GalaxyDeck.md')).filter((c) => c.id.startsWith('Monolith '));
    expect(monoliths.map((c) => `${c.id} ${c.type}`)).toEqual(['Monolith 6M', 'Monolith 6C', 'Monolith 6P', 'Monolith 6S'].map((id) => `${id} Hyperstructure`));
  });
});

/* The prose of the rules states no value a card prints: what it says of the lists, these tests check, see AGENTS 8 */
describe('the rules about the lists hold for the lists', () => {
  const deck = parseDeck(rules('Cards/Deck.md'));
  const galaxy = parseDeck(rules('Galaxy/GalaxyDeck.md'));
  it('a Weak End is one Level below its Strong End, Deck 4', () => {
    for (const c of [...deck, ...galaxy]) expect(c.weak.level, c.id).toBe(c.strong.level - 1);
  });
  it('every Class has as many Ends at each Level as any other, and one Level 8 card, its crown, Deck 5 and 6', () => {
    const ends: Record<string, number> = {};
    for (const c of deck) for (const e of [c.strong, c.weak]) ends[`${e.level}${e.klass}`] = (ends[`${e.level}${e.klass}`] ?? 0) + (c.copies ?? 1);
    for (let level = 0; level <= 8; level++) {
      const counts = ['M', 'C', 'P', 'S'].map((k) => ends[`${level}${k}`] ?? 0);
      expect(new Set(counts).size, `Level ${level}: ${counts}`).toBe(1);
    }
    expect(deck.filter((c) => c.strong.level === 8).map((c) => c.strong.klass).sort()).toEqual(['C', 'M', 'P', 'S']);
  });
  it('each Strong Level from 2 holds fewer cards than the one below, Tools out of the count, Deck Notes 2', () => {
    const n = (level: number) => deck.filter((c) => c.type !== 'Tool' && c.strong.level === level).reduce((s, c) => s + (c.copies ?? 1), 0);
    for (const level of [4, 6, 8]) expect(n(level), `Level ${level}`).toBeLessThan(n(level - 2));
  });
  it('no World and no Monolith reaches Level 8, GalaxyDeck Notes 7', () => {
    expect(galaxy.filter((c) => ['W', 'M'].includes(galaxyLetter(c.id) ?? '') && c.strong.level >= 8).map((c) => c.id)).toEqual([]);
  });
  it('the text of an Event, an Objective and a Monolith names the Class and Level of its card', () => {
    const md = rules('Galaxy/GalaxyDeck.md');
    // a list of the Galaxy deck, typed by the card it names
    const list = (type: string, start: RegExp) => parseGalaxyCards(md, 'Galaxy/GalaxyDeck.md', 'Event', start, /^#/).map((x) => ({ ...x, type }));
    const texts = [...parseEvents(rules('Galaxy/Event.md')), ...list('Event', /^### Events/), ...list('Objective', /^### Objectives/), ...list('Monolith', /^### Monoliths/)];
    for (const x of texts) {
      const card = galaxy.find((c) => c.strong.primary.some((a) => a.kind === 'tech' && textKey(a.tech ?? '') === textKey(x.name)));
      expect(card?.id, x.name).toBe(`${x.type} ${x.level}${x.klass}`);
    }
  });
});

describe('a Card prints only names the rules give', () => {
  // a Technology is a page of TECH_FOLDERS, a print its name or an alias of it; a Galaxy card may print its text's name
  const pages = Object.fromEntries(
    TECH_FOLDERS.flatMap((dir) =>
      readdirSync(new URL(`../../../rules/${dir}/`, import.meta.url))
        .filter((f) => f.endsWith('.md'))
        .map((f) => [f.slice(0, -3), rules(`${dir}/${f}`)]),
    ),
  );
  const aliases = parseAliases(pages);
  const texts = parseCardTexts(rules('Galaxy/GalaxyDeck.md'), rules('Galaxy/Event.md'));
  const known = (t: string) => t in pages || textKey(t) in texts;
  const techs = (x: unknown): string[] =>
    !x || typeof x !== 'object' ? [] : Object.values(x).flatMap(techs).concat('kind' in x && x.kind === 'tech' && 'tech' in x ? [String(x.tech)] : []);
  it.each(['Cards/Deck.md', 'Galaxy/GalaxyDeck.md'])('%s prints no name without a Technology page or a text', (path) => {
    const unknown = parseDeck(rules(path), aliases).flatMap((c) => techs(c).filter((t) => !known(t)).map((t) => `${c.id}: ${t}`));
    expect(unknown).toEqual([]);
  });
});
