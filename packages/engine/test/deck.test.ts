import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseAncients, parseDeck, parseEvents, parseGalaxyHyperstructures, parseSpaceBag } from '../src/deck/parse.ts';

const rules = (path: string) => readFileSync(new URL(`../../../rules/${path}`, import.meta.url), 'utf8');

describe('parseDeck of the World deck', () => {
  const worlds = parseDeck(rules('Galaxy/WorldDeck.md'));
  it('reads the Worlds as Colonies, WorldDeck 1', () => {
    expect(worlds.reduce((n, c) => n + (c.copies ?? 1), 0)).toBe(24);
    expect(worlds.every((c) => c.type === 'Colony' && c.id.startsWith('World '))).toBe(true);
  });
  it('reads a spent Plus in brackets, the whole Plus words, `+1power` of any Class', () => {
    const byId = Object.fromEntries(worlds.map((c) => [c.id, c]));
    expect(byId['World 4C'].strong.primary).toEqual([{ kind: 'plus', what: 'goods', n: 1 }]);
    expect(byId['World 4C'].weak.primary).toEqual([{ kind: 'plus', what: 'anypower', n: 1 }]);
    expect(byId['World 4M'].strong.primary).toEqual([{ kind: 'plus', what: 'defense', n: 3 }]);
    expect(byId['World 4S'].weak.primary).toEqual([{ kind: 'plus', what: 'range', n: 1 }]);
    expect(byId['World 6M'].weak.primary).toEqual([{ kind: 'spent', of: { kind: 'tech', tech: 'Disrupt' } }]);
    expect(byId['World 6C'].weak.primary).toEqual([{ kind: 'spent', of: { kind: 'plus', what: 'draw', n: 1 } }]);
    expect(byId['World 6C'].strong.primary).toEqual([{ kind: 'plus', what: 'draw', n: 1 }]);
  });
});

describe('the other decks of the rules', () => {
  it('reads the Ancient deck of Duel 8: four of each Level 1, 2 and 3', () => {
    expect(parseAncients(rules('Duel.md'))).toEqual([1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3]);
  });
  it('reads the Space bag table: 52 Tiles, a Deposit by the example, a Black hole of no Length', () => {
    const bag = parseSpaceBag(rules('Field/SpaceBag.md'));
    expect(bag.reduce((n, r) => n + r.n, 0)).toBe(52);
    expect(bag).toContainEqual({ type: 'belt', length: 2, price: 4, n: 3, deposit: { resource: 'goods', n: 2 } });
    expect(bag).toContainEqual({ type: 'nebula', length: 4, price: 4, n: 1, deposit: { resource: 'energy', n: 2 } });
    expect(bag.at(-1)).toEqual({ type: 'blackhole', length: 0, price: 2, n: 3 });
  });
  it('reads the Galaxy cards given by example, each with a Class and a Level', () => {
    expect(parseEvents(rules('Galaxy/Event.md'))[0]).toMatchObject({ name: 'Supernova', type: 'Event', klass: 'S', level: 6 });
    const hs = parseGalaxyHyperstructures(rules('Galaxy/Galaxy.md'));
    expect(hs.map((h) => `${h.name} ${h.klass}${h.level}`)).toEqual(['Citadel M7', 'Senate C7', 'Dyson Sphere P7', 'Warp Gate S7']);
  });
});
