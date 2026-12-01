// The rules the engine plays beyond the first duel's core: Hyperstructures, the Hero limit and the `advanced`
// Technologies printed on the Deck, see [[Duel]] 10.
import { describe, expect, it } from 'vitest';
import { controller, deposits, locate, restorable, type State } from '../src';
import { activeHeroes, heroLimit } from '../src/actions';
import { hyperstructures } from '../src/goal';
import { action, clearHands, conquer, energy, err, game, ok, put, toHand, toSlot, uid } from './helpers';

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

describe('advanced Technologies of the Deck, see [[Duel]] 10', () => {
  it('Unified Theory: a card gives its Level in any Class for Prerequisites', () => {
    let s = duel();
    const hs = put(s, 'p1', 'Hyperstructure 6M', { zone: 'laboratory', player: 'p1', pile: 0 });
    s.homes.p1.energy = 2;
    // Hero 6S gives 4s, nobody shows *4m
    const research = (starter: string, boost: number) =>
      action({ kind: 'research', starter, source: '21', destination: '21', research: { pile: 0, toFactory: 0 }, starterBoost: energy(boost) });
    expect(err(s, 'p1', research(toHand(s, 'p1', 'Hero 6S'), 2))).toMatch(/needs \*4m/);
    // Hero 8S at its Strong End, 5s and Unified Theory, shows *4m as Science 8
    s = ok(s, 'p1', research(toHand(s, 'p1', 'Hero 8S'), 1));
    expect(locate(s, hs)).toMatchObject({ zone: 'factory', pile: 0 });
    expect(s.log.at(-1)!.lines!.some((l) => /^Shown: H8s@Hand:\*4m$/.test(l))).toBe(true);
  });

  it('Invent: Research takes any card of a Laboratory pile, for the same Cost', () => {
    let s = duel();
    const deep = put(s, 'p1', 'Ship 4M', { zone: 'laboratory', player: 'p1', pile: 0 });
    put(s, 'p1', 'Ship 4P', { zone: 'laboratory', player: 'p1', pile: 0 });
    s.homes.p1.energy = 1;
    // Hero 6S gives Invent as its Secondary, Hero 4S 3s, Ship 2S 1s and a boost of 1: the Price 5 of Ship 4M
    const research = (invent: boolean) =>
      action({
        kind: 'research',
        starter: toHand(s, 'p1', 'Hero 6S'),
        starterUse: invent ? 'secondary' : 'primary',
        source: '21',
        destination: '21',
        participants: [
          { card: toHand(s, 'p1', 'Hero 4S'), use: 'primary', end: 'strong', boost: energy(1) },
          { card: toHand(s, 'p1', 'Ship 2S'), use: 'primary', end: 'strong' },
        ],
        research: { pile: 0, card: deep, toFactory: 0 },
      });
    expect(err(s, 'p1', research(false))).toMatch(/only the top card of a Laboratory pile is available/);
    s = ok(s, 'p1', research(true));
    expect(locate(s, deep)).toMatchObject({ zone: 'factory', pile: 0 });
    expect(s.log.at(-1)!.text).toMatch(/^Research with Invent at Shipyard: S4m@Lab1 -> Fac1/);
  });

  it('Field Repair: the Restore flips an own Damaged Industrial card in its Star face up', () => {
    let s = duel();
    // the Ship in the first Slot: a card in the next one would overlap the Hero's Secondary, see [[Slot]] 5
    const ship = toSlot(s, 'p1', 'Ship 2M', '21', 0);
    const hero = toSlot(s, 'p1', 'Hero 6S', '21', 1);
    s.cards[hero].end = 'weak'; // 4p, Field Repair
    s.cards[ship].face = 'damaged';
    expect(restorable(s, 'p1')).toContain(ship);
    s = ok(s, 'p1', { type: 'endTurn', restore: ship });
    expect(s.cards[ship].face).toBe('front');
  });

  it('Dyson Collector: 1 more Energy among 3 Ready own Structures of its Star', () => {
    const s = duel();
    const dyson = toSlot(s, 'p1', 'Hyperstructure 6P', '21', 0);
    // the Academy, the Shipyard and the Hyperstructure: +1e and 1 more
    expect(deposits(s, 'p1', '21', 'energy').find((d) => d.uid === dyson)?.n).toBe(2);
    s.cards[uid(s, 'p1', 'Base 2P')].end = 'weak';
    expect(deposits(s, 'p1', '21', 'energy').find((d) => d.uid === dyson)?.n).toBe(1);
    s.cards[dyson].end = 'weak';
    expect(deposits(s, 'p1', '21', 'energy').find((d) => d.uid === dyson)).toBeUndefined();
  });

  it('Envoy: a face-up card with Envoy gives no Control', () => {
    const s = duel();
    conquer(s, '12');
    const envoy = toSlot(s, 'p1', 'Hero 6C', '12');
    expect(controller(s, '12')).toBeNull();
    s.cards[envoy].end = 'weak'; // Defection, no Envoy
    expect(controller(s, '12')).toBe('p1');
  });
});
