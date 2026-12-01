// The rules the engine plays beyond the first duel's core: Hyperstructures, the Hero limit and the `advanced`
// Technologies printed on the Deck, see [[Duel]] 10.
import { describe, expect, it } from 'vitest';
import { locate, type State } from '../src';
import { activeHeroes, heroLimit } from '../src/actions';
import { hyperstructures } from '../src/goal';
import { action, clearHands, energy, err, game, ok, put, toHand, uid } from './helpers';

function duel(): State {
  const s = game();
  clearHands(s);
  for (const h of Object.values(s.homes)) h.energy = 0;
  return s;
}

describe('Hyperstructure, see [[Hyperstructure]] 4', () => {
  it('two Creates in one Star in the same Turn: the Social half at the Academy, the Industrial one at the Shipyard', () => {
    let s = duel();
    const hs = put(s, 'p1', 'Hyperstructure 6C', { zone: 'factory', player: 'p1', pile: 0 });
    const academy = uid(s, 'p1', 'Colony 2C');
    const shipyard = uid(s, 'p1', 'Base 2P');
    s.homes.p1.energy = 1;
    // Price 6 in Culture: Hero 4C 3c, the Academy 2c and a boost of 1
    const social = action({ kind: 'create', starter: toHand(s, 'p1', 'Hero 4C'), source: '21', destination: '21', participants: [{ card: academy }], create: { piles: [0] }, starterBoost: energy(1) });
    s = ok(s, 'p1', social);
    expect(locate(s, hs)).toMatchObject({ zone: 'factory', pile: 0 });
    expect(s.turn.halves).toEqual([{ card: hs, star: '21' }]);
    expect(s.log.at(-1)!.text).toBe('Create at Academy: HS6c@Fac1 -> S21 << 6c');
    // the Industrial half: the Weak End 5 + 0 in Production
    const industrial = action({
      kind: 'create',
      starter: toHand(s, 'p1', 'Hero 2P'),
      source: '21',
      destination: '21',
      participants: [{ card: shipyard }, { card: toHand(s, 'p1', 'Ship 4P'), use: 'primary', end: 'strong' }],
      create: { piles: [0] },
    });
    s = ok(s, 'p1', industrial);
    expect(locate(s, hs)).toMatchObject({ zone: 'slot', star: '21', row: 'structures' });
    expect(s.log.at(-1)!.text).toMatch(/^Create at Shipyard: HS6c@Fac1 -> S21s\d << 5p$/);
    expect(hyperstructures(s, 'p1')).toEqual([hs]);
    // Triumvirate raises the Hero limit to 3, see [[Hero]] 4
    expect(heroLimit(s, 'p1')).toBe(3);
  });

  it('the Industrial half alone is no Create: it goes first at the Academy', () => {
    const s = duel();
    put(s, 'p1', 'Hyperstructure 6C', { zone: 'factory', player: 'p1', pile: 0 });
    const shipyard = uid(s, 'p1', 'Base 2P');
    const industrial = action({ kind: 'create', starter: toHand(s, 'p1', 'Hero 2P'), source: '21', destination: '21', participants: [{ card: shipyard }], create: { piles: [0] } });
    expect(err(s, 'p1', industrial)).toMatch(/Social Create of a Hyperstructure needs Academy/);
  });
});

describe('Hero limit, see [[Hero]] 5', () => {
  it('a Hero is created only below the limit: the two Heroes of the Reserve fill it', () => {
    const s = duel();
    expect(activeHeroes(s, 'p1')).toBe(2);
    put(s, 'p1', 'Hero 2C', { zone: 'factory', player: 'p1', pile: 0 });
    const academy = uid(s, 'p1', 'Colony 2C');
    s.homes.p1.energy = 2;
    const create = action({ kind: 'create', starter: toHand(s, 'p1', 'Ship 2C'), source: '21', destination: '21', participants: [{ card: academy }], create: { piles: [0] }, starterBoost: energy(1) });
    expect(err(s, 'p1', create)).toMatch(/the Hero limit is 2: 2 active Heroes/);
    // a Hero in History is not active
    put(s, 'p1', 'Hero 2M', { zone: 'history', player: 'p1' });
    expect(activeHeroes(s, 'p1')).toBe(1);
  });
});
