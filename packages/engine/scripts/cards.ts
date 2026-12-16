// Generates src/data/deck.json from the rules docs: npm run cards
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { galaxyLetter, parseAliases, parseCardTexts, parseDeck, parseEvents, parseOpenings, parseSpaceBag, parseTechScopes, TECH_FOLDERS } from '../src/deck/parse.ts';

const docs = new URL('../../../rules/', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, docs), 'utf8');
const techPages = Object.fromEntries(
  TECH_FOLDERS.flatMap((dir) =>
    readdirSync(new URL(`${dir}/`, docs))
      .filter((f) => f.endsWith('.md'))
      .map((f) => [f.slice(0, -3), read(`${dir}/${f}`)]),
  ),
);

// the Galaxy deck lists its Worlds with its other cards, one shuffle, see [[GalaxyDeck]] 1
const galaxy = parseDeck(read('Galaxy/GalaxyDeck.md'), parseAliases(techPages));
const isWorld = (d: { id: string }) => galaxyLetter(d.id) === 'W';
const data = {
  source: 'rules/Cards/Deck.md, rules/Galaxy/GalaxyDeck.md, rules/Field/SpaceBag.md, rules/Galaxy/Event.md, rules/Concepts/Technology.md, rules/Opening.md, aliases of Technology pages',
  cards: parseDeck(read('Cards/Deck.md'), parseAliases(techPages)),
  worlds: galaxy.filter(isWorld),
  galaxyDeck: galaxy.filter((d) => !isWorld(d)),
  spaceBag: parseSpaceBag(read('Field/SpaceBag.md')),
  events: parseEvents(read('Galaxy/Event.md')),
  texts: parseCardTexts(read('Galaxy/GalaxyDeck.md'), read('Galaxy/Event.md')),
  techScopes: parseTechScopes(read('Concepts/Technology.md')),
  openings: parseOpenings(read('Opening.md')),
};
// One card or Tile per line, for readable diffs
const lines = (defs: unknown[]) => defs.map((c) => JSON.stringify(c)).join(',\n  ');
const LISTS = ['cards', 'worlds', 'galaxyDeck', 'spaceBag', 'events', 'openings'] as const;
let json = JSON.stringify({ ...data, ...Object.fromEntries(LISTS.map((k) => [k, [`@${k}`]])) }, null, 1);
for (const k of LISTS) json = json.replace(`"@${k}"`, lines(data[k]));
writeFileSync(new URL('../src/data/deck.json', import.meta.url), json + '\n');
const tiles = data.spaceBag.reduce((n, r) => n + r.n, 0);
console.log(`${data.cards.length} cards, ${data.worlds.length} Worlds, ${data.galaxyDeck.length} Galaxy cards, ${tiles} Tiles, ${data.events.length} Events, ${Object.keys(data.techScopes).length} technologies`);
