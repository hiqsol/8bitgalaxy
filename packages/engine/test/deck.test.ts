import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseDeck } from '../src/deck/parse.ts';

const rules = (path: string) => readFileSync(new URL(`../../../rules/${path}`, import.meta.url), 'utf8');

describe('parseDeck of the World deck', () => {
  const worlds = parseDeck(rules('Galaxy/WorldDeck.md'));
  it('reads the Worlds as Colonies, WorldDeck 1', () => {
    expect(worlds.reduce((n, c) => n + (c.copies ?? 1), 0)).toBe(24);
    expect(worlds.every((c) => c.type === 'Colony' && c.id.startsWith('World '))).toBe(true);
  });
  it('reads `-` as nothing, the whole Plus words, `+1power` of any Class', () => {
    const byId = Object.fromEntries(worlds.map((c) => [c.id, c]));
    expect(byId['World 4C'].strong.primary).toEqual([{ kind: 'plus', what: 'goods', n: 1 }]);
    expect(byId['World 4C'].weak.primary).toEqual([{ kind: 'plus', what: 'anypower', n: 1 }]);
    expect(byId['World 4M'].strong.primary).toEqual([{ kind: 'plus', what: 'defense', n: 3 }]);
    expect(byId['World 4S'].weak.primary).toEqual([{ kind: 'plus', what: 'range', n: 2 }]);
    expect(byId['World 6M'].weak.primary).toEqual([]);
    expect(byId['World 6C'].strong.primary).toEqual([{ kind: 'plus', what: 'draw', n: 1 }]);
  });
});
