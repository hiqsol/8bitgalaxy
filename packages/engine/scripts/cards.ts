// Generates src/data/deck.json from the rules docs: npm run cards
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { parseAliases, parseAncients, parseDeck, parseEvents, parseGalaxyHyperstructures, parseOpenings, parseSpaceBag, parseTechScopes, TECH_FOLDERS } from '../src/deck/parse.ts';

const docs = new URL('../../../rules/', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, docs), 'utf8');
const techPages = Object.fromEntries(
  TECH_FOLDERS.flatMap((dir) =>
    readdirSync(new URL(`${dir}/`, docs))
      .filter((f) => f.endsWith('.md'))
      .map((f) => [f.slice(0, -3), read(`${dir}/${f}`)]),
  ),
);

const data = {
  source: 'rules/Cards/Deck.md, rules/Galaxy/WorldDeck.md, rules/Galaxy/GalaxyDeck.md, rules/Duel.md, rules/Field/SpaceBag.md, rules/Galaxy/Event.md, rules/Galaxy/Galaxy.md, rules/Concepts/Technology.md, rules/Opening.md, aliases of Technology pages',
  cards: parseDeck(read('Cards/Deck.md'), parseAliases(techPages)),
  worlds: parseDeck(read('Galaxy/WorldDeck.md'), parseAliases(techPages)),
  galaxyDeck: parseDeck(read('Galaxy/GalaxyDeck.md'), parseAliases(techPages)),
  ancients: parseAncients(read('Duel.md')),
  spaceBag: parseSpaceBag(read('Field/SpaceBag.md')),
  events: parseEvents(read('Galaxy/Event.md')),
  hyperstructures: parseGalaxyHyperstructures(read('Galaxy/Galaxy.md')),
  techScopes: parseTechScopes(read('Concepts/Technology.md')),
  openings: parseOpenings(read('Opening.md')),
};
// One card or Tile per line, the Ancients on one, for readable diffs
const lines = (defs: unknown[]) => defs.map((c) => JSON.stringify(c)).join(',\n  ');
const LISTS = ['cards', 'worlds', 'galaxyDeck', 'spaceBag', 'events', 'hyperstructures', 'openings'] as const;
let json = JSON.stringify({ ...data, ...Object.fromEntries(LISTS.map((k) => [k, [`@${k}`]])), ancients: '@ancients' }, null, 1);
for (const k of LISTS) json = json.replace(`"@${k}"`, lines(data[k]));
json = json.replace('"@ancients"', JSON.stringify(data.ancients));
writeFileSync(new URL('../src/data/deck.json', import.meta.url), json + '\n');
const tiles = data.spaceBag.reduce((n, r) => n + r.n, 0);
console.log(`${data.cards.length} cards, ${data.worlds.length} Worlds, ${data.galaxyDeck.length} Galaxy cards, ${data.ancients.length} Ancients, ${tiles} Tiles, ${data.events.length} Events, ${data.hyperstructures.length} Hyperstructures, ${Object.keys(data.techScopes).length} technologies`);
