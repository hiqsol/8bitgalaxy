// The rules the engine plays beyond the first duel's core: Hyperstructures, the PlusHero and the `advanced`
// Technologies printed on the Deck, see [[Duel]] 10.
import { describe, expect, it } from 'vitest';
import { combatTotals, controller, deposits, distance, jammedFor, locate, offeredActions, restorable, spaceSpec, tileFrom, viewFor, type ActionDecl, type ScenarioId, type State } from '../src';
import { hyperstructures } from '../src/goal';
import { action, clearHands, giveWorld, energy, err, galaxyTop, game, ok, put, revealBetween, toHand, toSlot, uid } from './helpers';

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
    // a Damaged one doesn't count, see [[Hyperstructure]] 5
    const wreck = structuredClone(s);
    wreck.cards[hs].face = 'damaged';
    expect(hyperstructures(wreck, 'p1')).toEqual([]);
  });

  it('the Industrial half alone is no Create: it goes first at the Academy', () => {
    const s = duel();
    put(s, 'p1', 'Hyperstructure 6C', { zone: 'factory', player: 'p1', pile: 0 });
    const shipyard = uid(s, 'p1', 'Base 2P');
    const industrial = action({ kind: 'create', starter: toHand(s, 'p1', 'Hero 2P'), source: '21', destination: '21', participants: [{ card: shipyard }], create: { piles: [0] } });
    expect(err(s, 'p1', industrial)).toMatch(/Social Create of a Hyperstructure needs Academy/);
  });
});

describe('PlusHero, see [[PlusHero]]', () => {
  it('a Hero is created only at a Ready PlusHero, one at a time, with no count of Heroes', () => {
    let s = duel();
    put(s, 'p1', 'Hero 2C', { zone: 'factory', player: 'p1', pile: 0 });
    put(s, 'p1', 'Hero 2S', { zone: 'factory', player: 'p1', pile: 1 });
    const academy = uid(s, 'p1', 'Colony 2C');
    // Hero 4C gives 3c, the Price of a Hero 2/1
    const create = (participants: string[], piles = [0]) =>
      action({ kind: 'create', starter: toHand(s, 'p1', 'Hero 4C'), source: '21', destination: '21', participants: participants.map((card) => ({ card })), create: { piles } });
    // no Social hub creates a Hero, see [[PlusHero]] 2
    expect(err(s, 'p1', create([academy]))).toMatch(/Create of Hero needs PlusHero as a participant/);
    const plus = toSlot(s, 'p1', 'Hyperstructure 6C', '21');
    expect(offeredActions(s, 'p1', [{ card: plus }])).toContain('create');
    expect(err(s, 'p1', create([plus], [0, 1]))).toMatch(/a PlusHero creates one Hero/);
    // the two Heroes of the Reserve count for nothing
    s = ok(s, 'p1', create([plus]));
    expect(locate(s, uid(s, 'p1', 'Hero 2C'))).toEqual({ zone: 'discard', player: 'p1' });
    expect(s.log.at(-1)!.text).toBe('Create at PlusHero: H2c@Fac1 -> Discard << 3c');
    // Depleted, its Weak End up: the spent PlusHero gives nothing until a Restore, see [[PlusHero]] 4
    expect(s.cards[plus].end).toBe('weak');
    expect(err(s, 'p1', create([plus], [1]))).toMatch(/Create of Hero needs PlusHero as a participant/);
    s.cards[plus].end = 'strong';
    s = ok(s, 'p1', create([plus], [1]));
    expect(locate(s, uid(s, 'p1', 'Hero 2S'))).toEqual({ zone: 'discard', player: 'p1' });
  });
});

describe('advanced Technologies of the Deck, see [[Duel]] 10', () => {
  it('Unified Theory: a card gives its Level in any Class for Prerequisites', () => {
    let s = duel();
    const base = put(s, 'p1', 'Base 6M', { zone: 'laboratory', player: 'p1', pile: 0 });
    s.homes.p1.energy = 3;
    // Hero 6S gives 4s, nobody shows *4m
    const research = (starter: string, boost: number) =>
      action({ kind: 'research', starter, source: '21', destination: '21', research: { pile: 0, toFactory: 0 }, starterBoost: energy(boost) });
    expect(err(s, 'p1', research(toHand(s, 'p1', 'Hero 6S'), 3))).toMatch(/needs \*4m/);
    // Hero 8S at its Strong End, 5s and Unified Theory, shows *4m as Science 8, the Price 7
    s = ok(s, 'p1', research(toHand(s, 'p1', 'Hero 8S'), 2));
    expect(locate(s, base)).toMatchObject({ zone: 'factory', pile: 0 });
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
    giveWorld(s, '12');
    const envoy = toSlot(s, 'p1', 'Hero 6C', '12');
    expect(controller(s, '12')).toBeNull();
    s.cards[envoy].end = 'weak'; // Defection, no Envoy
    expect(controller(s, '12')).toBe('p1');
  });
});

describe('Attacks of Technologies and Boarding, see [[Siege]], [[Raid]], [[Decapitation]], [[Boarding]]', () => {
  const front = () => {
    const s = duel();
    revealBetween(s, '21', [1]);
    return s;
  };
  const attack = (s: State, a: Partial<ActionDecl>) =>
    action({ kind: 'attack', starter: toHand(s, 'p1', 'Ship 1M'), source: '21', destination: '12', participants: [], ...a });

  it('Siege: the Defender loses its Plus Defense, a Depleted Military Colony its Weak End one', () => {
    const s = front();
    const world = giveWorld(s, '12', 'World 4M');
    toSlot(s, 'p2', 'Ship 2S', '12');
    const colony = toSlot(s, 'p2', 'Colony 4M', '12');
    s.cards[colony].end = 'weak';
    const ship = toSlot(s, 'p1', 'Ship 6M', '21');
    const plain = ok(s, 'p1', attack(s, { participants: [{ card: ship }] }));
    const sieged = ok(s, 'p1', attack(s, { participants: [{ card: ship }], variant: 'Siege' }));
    expect(sieged.log.at(-1)!.text).toMatch(/^Attack with Siege: /);
    const total = (x: State) => combatTotals(x, x.combat!).defense;
    // the World loses its +3, the Depleted Colony its +2: each defends with 1
    expect(total(plain) - total(sieged)).toBe(5);
    expect(err(s, 'p1', attack(s, { participants: [{ card: toSlot(s, 'p1', 'Ship 2M', '21') }], variant: 'Siege' }))).toMatch(/Siege needs a participant with Siege/);
    expect(world).toBeTruthy();
  });

  it('Raid: the winners stay home and take the Goods of the target', () => {
    let s = front();
    toSlot(s, 'p2', 'Ship 2S', '12');
    // a Structure holds the Goods, see [[Goods]] 6
    toSlot(s, 'p2', 'Base 2C', '12');
    s.stars['12'].goods = 2;
    const colony = toSlot(s, 'p1', 'Colony 4M', '21');
    const ship = toSlot(s, 'p1', 'Ship 2M', '21');
    s = ok(s, 'p1', attack(s, { participants: [{ card: colony }, { card: ship }], variant: 'Raid' }));
    expect(s.log.at(-1)!.text).toMatch(/^Attack with Raid: /);
    s = ok(s, 'p2', { type: 'combatPass' });
    s = ok(s, 'p1', { type: 'combatPass' });
    if (s.combat) s = ok(s, 'p1', { type: 'combatDestroy', cards: [] });
    expect(locate(s, ship)).toMatchObject({ zone: 'slot', star: '21' });
    expect(s.stars['21'].goods).toBe(2);
    expect(s.stars['12'].goods ?? 0).toBe(0);
    expect(s.log.at(-1)!.lines!.some((l) => l.includes('Raid: 2g@S12 -> S21'))).toBe(true);
  });

  it('Decapitation: one rival Hero defends alone, its side adds only Supporters', () => {
    let s = front();
    const hero = toSlot(s, 'p2', 'Hero 2M', '12');
    const guard = toSlot(s, 'p2', 'Ship 2M', '12');
    const ship = toSlot(s, 'p1', 'Ship 8M', '21');
    s = ok(s, 'p1', attack(s, { participants: [{ card: ship }], variant: 'Decapitation', decapitate: hero }));
    expect(s.combat!.entries.filter((e) => e.side === 'p2').map((e) => e.card)).toEqual([hero]);
    expect(err(s, 'p2', { type: 'combatAdd', card: guard })).toMatch(/adds no Direct participant/);
  });

  it('Boarding: a rival Ship the winner Damages is Destroyed, the winner takes its own copy into Discard', () => {
    let s = front();
    const prey = toSlot(s, 'p2', 'Ship 4P', '12');
    const copy = put(s, 'p1', 'Ship 4P', { zone: 'laboratory', player: 'p1', pile: 2 });
    // the boarder above: a card in its next Slot would overlap its Secondary, see [[Slot]] 5
    const ship = toSlot(s, 'p1', 'Ship 4M', '21', 0);
    const boarder = toSlot(s, 'p1', 'Ship 6P', '21', 1);
    s = ok(s, 'p1', attack(s, { participants: [{ card: ship }, { card: boarder }] }));
    s = ok(s, 'p2', { type: 'combatPass' });
    s = ok(s, 'p1', { type: 'combatPass' });
    if (s.combat) s = ok(s, 'p1', { type: 'combatDestroy', cards: [] });
    expect(locate(s, prey)).toMatchObject({ zone: 'factory', player: 'p2' });
    expect(locate(s, copy)).toEqual({ zone: 'discard', player: 'p1' });
  });
});

describe('routes: Jamming and Jump, see [[Jamming]], [[Jump]]', () => {
  const between = (s: State, a: string, b: string) => Object.values(s.spaces).find((sp) => sp.sides.some((x) => x.star === a) && sp.sides.some((x) => x.star === b))!.id;

  it('Jamming: a rival route ends at the jammed Star, it never passes it', () => {
    const s = duel();
    for (const [a, b] of [['21', '12'], ['12', '01']]) s.spaces[between(s, a, b)].revealed = true;
    expect(distance(s, '21', '01')).toBe(4);
    toSlot(s, 'p2', 'Base 6M', '12');
    expect(jammedFor(s, 'p1')).toEqual(new Set(['12']));
    expect(jammedFor(s, 'p2').size).toBe(0);
    const rules = { jammed: jammedFor(s, 'p1') };
    expect(distance(s, '21', '12', rules)).toBe(2);
    expect(distance(s, '21', '01', rules)).toBe(Infinity);
  });

  it('Jump: a Move out of Range passes one Hidden Space, which is revealed', () => {
    let s = duel();
    const space = between(s, '21', '12');
    const ship = toSlot(s, 'p1', 'Ship 6M', '21');
    s.cards[ship].end = 'weak'; // 3s, Jump
    const move = action({ kind: 'move', starter: toHand(s, 'p1', 'Ship 1S'), source: '21', destination: '12', participants: [{ card: ship }] });
    s = ok(s, 'p1', move);
    expect(locate(s, ship)).toMatchObject({ zone: 'slot', star: '12' });
    expect(s.spaces[space].revealed).toBe(true);
    expect(s.log.at(-1)!.text).toBe(`Move with Jump: S5s@S21u1 -> S5s@S12u1 via ${tileFrom(s, space, '21')}, ${tileFrom(s, space, '21')} => Space1r << 2r`);
  });
});

describe('Barrier and Defection, see [[Barrier]], [[Defection]]', () => {
  const between = (s: State, a: string, b: string) => Object.values(s.spaces).find((sp) => sp.sides.some((x) => x.star === a) && sp.sides.some((x) => x.star === b))!.id;

  it('Barrier: a revealed Space bordering the Source turns face down for its Price', () => {
    let s = duel();
    const space = between(s, '21', '12');
    s.spaces[space].revealed = true;
    const ship = toSlot(s, 'p1', 'Ship 8M', '21');
    s.cards[ship].end = 'weak'; // 4s, Barrier
    expect(offeredActions(s, 'p1', [{ card: ship }])).toContain('barrier');
    s = ok(s, 'p1', action({ kind: 'barrier', starter: toHand(s, 'p1', 'Ship 1S'), source: '21', destination: space, participants: [{ card: ship }] }));
    expect(s.spaces[space].revealed).toBe(false);
    expect(s.log.at(-1)!.text).toBe(`Barrier: ${tileFrom(s, space, '21')} Space1r => Hidden << 1s`);
  });

  it('Barrier: the Tile goes back into the bag Strong face up, an Explore draws 2 again', () => {
    let s = duel();
    const space = between(s, '21', '12');
    const bag = (st: State) => Object.values(st.spaces).filter((sp) => !sp.revealed).map((sp) => spaceSpec(sp)).sort();
    const before = bag(s);
    const own = spaceSpec(s.spaces[space]);
    // its Tile, a Belt on its Weak face, comes off the Field in place of the one the bag held there
    delete s.spaces[space].power;
    Object.assign(s.spaces[space], { revealed: true, type: 'normal', length: 1, cost: 3, strong: { type: 'belt', length: 1, cost: 3, deposit: { resource: 'goods', n: 1 } } });
    const ship = toSlot(s, 'p1', 'Ship 8M', '21');
    s.cards[ship].end = 'weak';
    s = ok(s, 'p1', action({ kind: 'barrier', starter: toHand(s, 'p1', 'Ship 1S'), source: '21', destination: space, participants: [{ card: ship }] }));
    expect(s.log.at(-1)!.text).toBe(`Barrier: ${tileFrom(s, space, '21')} Space1r(+1g) => Hidden << 3s`);
    const after = [...before];
    after.splice(after.indexOf(own), 1, 'Belt1r+1g');
    expect(bag(s)).toEqual(after.sort());
    expect(Object.values(s.spaces).some((sp) => sp.strong && !sp.revealed)).toBe(false);
  });

  it('Barrier: a Void of the setup is a Tile too, a Nebula on its Weak face: it goes back into the bag', () => {
    let s = duel();
    const space = Object.values(s.spaces).find((sp) => sp.revealed && sp.strong?.type === 'nebula')!.id;
    const ship = toSlot(s, 'p1', 'Ship 8M', '11');
    s.cards[ship].end = 'weak';
    s = ok(s, 'p1', action({ kind: 'barrier', starter: toHand(s, 'p1', 'Ship 1S'), source: '11', destination: space, participants: [{ card: ship }] }));
    expect(s.log.at(-1)!.text).toBe(`Barrier: ${tileFrom(s, space, '11')} Void1r(+1e) => Hidden << 3s`);
    expect(Object.values(s.spaces).filter((sp) => !sp.revealed).map((sp) => spaceSpec(sp))).toContain('Nebula1r+1e');
  });

  it('Defection: a rival Damaged Hero in a controlled Star goes home, the own copy joins the Discard', () => {
    let s = duel();
    revealBetween(s, '21', [1]);
    giveWorld(s, '12');
    const rival = toSlot(s, 'p2', 'Hero 4M', '12');
    s.cards[rival].face = 'damaged';
    toSlot(s, 'p1', 'Ship 2M', '12');
    const copy = put(s, 'p1', 'Hero 4M', { zone: 'laboratory', player: 'p1', pile: 1 });
    const hero = toSlot(s, 'p1', 'Hero 6C', '21');
    s.cards[hero].end = 'weak'; // 4m, Defection
    s = ok(s, 'p1', action({ kind: 'defection', starter: toHand(s, 'p1', 'Ship 1M'), source: '21', destination: '12', participants: [{ card: hero }], defection: { card: rival } }));
    expect(locate(s, rival)).toMatchObject({ zone: 'factory', player: 'p2' });
    expect(locate(s, copy)).toEqual({ zone: 'discard', player: 'p1' });
    expect(s.log.at(-1)!.text).toMatch(/^Defection: B.H4m@S12u1 Damaged -> B.Fac1, H4m@Lab2 -> Discard << /);
  });
});

describe('Recon of an Academy, see [[Explore]] 9', () => {
  it("a Military Explore of a rival Academy looks at the rival's Hand, for the Academy's Price", () => {
    let s = duel();
    const between = Object.values(s.spaces).find((sp) => sp.sides.some((x) => x.star === '01') && sp.sides.some((x) => x.star === '00'))!.id;
    s.spaces[between].revealed = true;
    const hero = toSlot(s, 'p1', 'Hero 2M', '01'); // 2m, Recon
    const academy = uid(s, 'p2', 'Colony 2C');
    toHand(s, 'p2', 'Ship 2C');
    s = ok(s, 'p1', action({ kind: 'explore', starter: toHand(s, 'p1', 'Ship 1M'), source: '01', destination: '00', participants: [{ card: hero }], target: { kind: 'card', card: academy, reveal: true } }));
    expect(s.log.at(-1)!.text).toBe('Explore with Recon: B.C2c@S00w => Hand[B.S2c] << 2r3m');
    expect(viewFor(s, 'p2').log.at(-1)!.text).toBe('Explore with Recon: B.C2c@S00w => Hand << 2r3m');
  });
});

describe('Intercept, see [[Intercept]]', () => {
  const into = () => {
    let s = duel();
    revealBetween(s, '21', [1]);
    toSlot(s, 'p2', 'Ship 2M', '12');
    const ship = toSlot(s, 'p1', 'Ship 4M', '21');
    s = ok(s, 'p1', action({ kind: 'move', starter: toHand(s, 'p1', 'Ship 1M'), source: '21', destination: '12', participants: [{ card: ship }] }));
    return { s, ship };
  };

  it('the controller before intercepts the rival cards that came in: a Combat there, it attacks', () => {
    const { s: moved, ship } = into();
    expect(moved.pending).toEqual({ kind: 'intercept', player: 'p2', by: 'p1', star: '12', cards: [ship] });
    expect(err(moved, 'p1', { type: 'endTurn' })).toMatch(/waiting for Bob to intercept/);
    const s = ok(moved, 'p2', { type: 'intercept', cards: [ship] });
    expect(s.pending).toBeNull();
    expect(s.combat).toMatchObject({ attacker: 'p2', defender: 'p1', source: '12', target: '12', toAct: 'p1' });
    expect(s.combat!.entries).toEqual([expect.objectContaining({ card: ship, side: 'p1', mode: 'direct' })]);
  });

  it('none intercepted lets them stay', () => {
    const { s: moved } = into();
    const s = ok(moved, 'p2', { type: 'intercept', cards: [] });
    expect(s.pending).toBeNull();
    expect(s.combat).toBeNull();
    expect(s.log.at(-1)!.text).toBe('Intercept: none');
  });
});

describe('Contact, see [[Contact]]', () => {
  function declared(scenario?: ScenarioId) {
    let s = game(1, scenario);
    clearHands(s);
    galaxyTop(s, ['World 2M']);
    revealBetween(s, '21', [1]);
    const colony = toSlot(s, 'p1', 'Colony 4C', '21'); // Contact, +4c
    // a Ship from Hand gives the Range 2 to S12
    const scout = { card: toHand(s, 'p1', 'Ship 2C'), use: 'range' as const, end: 'strong' as const };
    s = ok(s, 'p1', action({ kind: 'contact', starter: toHand(s, 'p1', 'Ship 1C'), source: '21', destination: '12', participants: [{ card: colony }, scout] }));
    return { s, colony };
  }

  it('draws the World, the Price of the End chosen is its Cost, and wakes no guest in a Galaxy Duel either', () => {
    for (const scenario of ['duel', 'galaxy'] as const) {
      const { s: waiting } = declared(scenario);
      expect(waiting.pending).toMatchObject({ kind: 'world', player: 'p1' });
      expect(waiting.cards[(waiting.pending as { world: string }).world].def).toBe('World 2M');
      expect(err(waiting, 'p1', { type: 'endTurn' })).toMatch(/choose the End of the World or stop/);
      const s = ok(waiting, 'p1', { type: 'openWorld', end: 'strong' });
      expect(s.cards[s.stars['12'].world!].def).toBe('World 2M');
      expect(s.log.at(-1)!.text).toBe('Contact: S12 => W2m@S12w << 2r3c');
      expect(s.combat).toBeNull();
      expect(s.pending).toBeNull();
    }
  });

  it('a stop sends the World to the Galaxy Discard, the participants Deplete', () => {
    const { s: waiting, colony } = declared();
    const s = ok(waiting, 'p1', { type: 'openWorld' });
    expect(s.stars['12'].world).toBeNull();
    expect(s.homes.galaxy.discard.map((u) => s.cards[u].def)).toEqual(['World 2M']);
    expect(s.cards[colony].end).toBe('weak');
  });
});

describe('Exhaust, see [[Exhaust]]', () => {
  it('an overloaded Supporter gives all its Abilities, then a Hand card is Destroyed', () => {
    let s = duel();
    put(s, 'p1', 'Ship 4M', { zone: 'laboratory', player: 'p1', pile: 0 });
    const ship = toHand(s, 'p1', 'Ship 4S'); // 2s, Exhaust
    // as its Secondary, Exhaust, it gives its Primary 2s too: Hero 4S 3s and 2s, the Price 5
    s = ok(s, 'p1', action({ kind: 'research', starter: toHand(s, 'p1', 'Hero 4S'), source: '21', destination: '21', participants: [{ card: ship, use: 'secondary', end: 'strong' }], research: { pile: 0, toFactory: 0 } }));
    expect(locate(s, ship)).toMatchObject({ zone: 'factory', player: 'p1' });
  });
});

describe('Counterintelligence, see [[Counterintelligence]]', () => {
  const disrupted = () => {
    let s = duel();
    const ship = toSlot(s, 'p1', 'Ship 4M', '21'); // Disrupt
    const spy = toHand(s, 'p2', 'Hero 8S'); // Counterintelligence at its Weak End
    toHand(s, 'p2', 'Ship 1M');
    s = ok(s, 'p1', { type: 'immediate', tech: 'Disrupt', card: ship });
    return { s, spy };
  };

  it("the rival cancels a Disrupt: the shown card Depletes anyway, nobody discards", () => {
    const { s: waiting, spy } = disrupted();
    expect(waiting.pending).toMatchObject({ kind: 'counter', player: 'p2', by: 'p1', tech: 'Disrupt' });
    const s = ok(waiting, 'p2', { type: 'counter', card: spy, end: 'weak' });
    expect(s.pending).toBeNull();
    expect(locate(s, spy)).toEqual({ zone: 'discard', player: 'p2' });
    expect(s.homes.p2.hand.length).toBe(1);
  });

  it('none lets the Disrupt take effect', () => {
    const { s: waiting } = disrupted();
    const s = ok(waiting, 'p2', { type: 'counter' });
    expect(s.pending).toMatchObject({ kind: 'discard', player: 'p2', by: 'p1' });
  });
});

describe('Plus Pile, see [[PlusPile]]', () => {
  it('the card goes Home as the bottom of a new pile, never available itself', () => {
    let s = duel();
    const hs = toSlot(s, 'p1', 'Base 6S', '21');
    const piles = s.homes.p1.laboratory.length;
    s = ok(s, 'p1', action({ kind: 'plusPile', starter: toHand(s, 'p1', 'Ship 1S'), source: '21', destination: '21', participants: [{ card: hs }], plusPile: { card: hs, zone: 'laboratory' } }));
    expect(s.homes.p1.laboratory.length).toBe(piles + 1);
    expect(s.homes.p1.laboratory.at(-1)).toEqual({ cards: [], marker: hs });
    expect(locate(s, hs)).toEqual({ zone: 'laboratory', player: 'p1', pile: piles });
    expect(s.log.at(-1)!.text).toBe(`PlusPile: B6s@S21s1 -> Lab${piles + 1}`);
  });
});

describe('Exhaust in a Combat', () => {
  it('an overloaded Hand Supporter of the winner is Destroyed after the Combat', () => {
    let s = duel();
    revealBetween(s, '21', [1]);
    toSlot(s, 'p2', 'Ship 2S', '12');
    const ship = toSlot(s, 'p1', 'Ship 4M', '21');
    const starter = toHand(s, 'p1', 'Ship 4S');
    s = ok(s, 'p1', action({ kind: 'attack', starter, starterUse: 'secondary', source: '21', destination: '12', participants: [{ card: ship }] }));
    s = ok(s, 'p2', { type: 'combatPass' });
    s = ok(s, 'p1', { type: 'combatPass' });
    if (s.combat) s = ok(s, 'p1', { type: 'combatDestroy', cards: [] });
    expect(locate(s, starter)).toMatchObject({ zone: 'factory', player: 'p1' });
  });
});
