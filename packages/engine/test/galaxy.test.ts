// The [[Galaxy]] of the rules: its Home, the conquest, the wakes, Events and Objectives, see [[GalaxyDeck]].
import { describe, expect, it } from 'vitest';
import { combatChoice, controller, defenseOf, galaxyPlaces, isWild, locate, moveCard, viewFor, type ActionDecl, type State } from '../src';

const combatChoiceOf = (s: State) => combatChoice(s)!.cards;
import { destroy } from '../src/combat';
import { fulfills } from '../src/events';
import { victoryPoints } from '../src/goal';
import { action, clearHands, err, galaxyTop, game, ok, placeGalaxy, revealBetween, toHand, toSlot } from './helpers';

function duel(): State {
  const s = game();
  clearHands(s);
  return s;
}

const defsOf = (s: State, uids: string[]) => uids.map((u) => s.cards[u].def);

/** Ship 2M at home, a Space revealed toward the Wild S12, the Galaxy Reserve stacked, the first drawn first */
function wild(top: string[]) {
  const s = duel();
  revealBetween(s, '21', [1]);
  galaxyTop(s, top);
  const ship = toSlot(s, 'p1', 'Ship 2M', '21');
  const starter = toHand(s, 'p1', 'Ship 1M');
  const hero = toHand(s, 'p1', 'Hero 2M');
  const attack = (a: Partial<ActionDecl> = {}) =>
    action({ kind: 'attack', starter, source: '21', destination: '12', participants: [{ card: ship }, { card: hero, use: 'primary', end: 'strong' }], ...a });
  return { s, ship, hero, attack };
}

describe('the Galaxy Home, see [[Galaxy]] 3', () => {
  it('holds every Galaxy card in the Galaxy Reserve, face down to all', () => {
    const s = game();
    expect(s.homes.galaxy.reserve).toHaveLength(80);
    expect(s.homes.galaxy.factory).toEqual([{ cards: [] }]);
    const v = viewFor(s, 'p1');
    expect(v.homes.galaxy.reserve).toHaveLength(80);
    expect(v.cards[v.homes.galaxy.reserve[0]].def).toBe('?Unit');
  });
});

describe('a conquest, see [[Galaxy]] 6', () => {
  it('draws until a World that is met, the Attacker chooses its End, the rival plays as many guards, then the Combat', () => {
    const f = wild(['Ancient 6M Decapitation', 'World 2C', 'Ancient 2M Ambush', 'Event 2C Settlers']);
    let s = ok(f.s, 'p1', f.attack());
    // the Ancient 6M asks *4m *3c, unmet: it goes to the Galaxy Discard; the World waits beside the Star
    expect(s.pending).toMatchObject({ kind: 'conquest', player: 'p1', unmet: ['A6m'] });
    expect(defsOf(s, s.homes.galaxy.discard)).toEqual(['Ancient 6M Decapitation']);
    expect(defsOf(s, s.homes.galaxy.hand)).toEqual(['World 2C']);
    expect(s.combat).toBeNull();
    expect(err(s, 'p1', { type: 'endTurn' })).toMatch(/choose the End of the World/);
    // the Weak End: one guard, the World 1/0 defends with 1
    s = ok(s, 'p1', { type: 'conquest', end: 'weak' });
    // the rival, Bob, places the guard: the game waits for Bob, a World can't take the conquest's World slot
    expect(s.pending).toMatchObject({ kind: 'galaxy', player: 'p2', by: 'p1', near: ['12'] });
    expect(s.combat).toBeNull();
    expect(err(s, 'p1', { type: 'combatPass' })).toMatch(/waiting for Bob to place the Galaxy cards/);
    const guard = s.homes.galaxy.hand.find((u) => s.cards[u].def === 'Ancient 2M Ambush')!;
    expect(err(s, 'p2', { type: 'galaxy', card: guard, end: 'strong', star: '21' })).toMatch(/S21 is no Galaxy Star/);
    s = ok(s, 'p2', { type: 'galaxy', card: guard, end: 'strong', star: '12' });
    expect(s.log.at(-2)).toMatchObject({ player: 'p2', text: 'Galaxy: A2m -> S12u1' });
    expect(s.pending).toBeNull();
    expect(s.combat).toMatchObject({ defender: 'galaxy', toAct: 'p1' });
    const attack = s.log.at(-1)!;
    expect(attack.text).toMatch(/^Attack: .* -> S12\[W1c@w \+ G.A2m@u1\]/);
    expect(attack.lines).toContain('World: A6m->GalaxyDiscard, W1c');
    expect(s.cards[s.stars['12'].world!]).toMatchObject({ def: 'World 2C', end: 'weak', owner: 'galaxy' });
    expect(controller(s, '12')).toBe('galaxy');
    s = ok(s, 'p1', { type: 'combatPass' });
    expect(s.combat).toMatchObject({ phase: 'damage' });
    s = ok(s, 'p1', { type: 'combatDamage', cards: [f.hero] });
    expect(s.log.at(-1)!.text).toBe('Total: 4m against 3d, A wins, Advantage 1');
    expect(s.log.at(-1)!.lines!.join('\n')).toContain('W1c,G.A2m Damaged');
    expect(controller(s, '12')).toBe('p1');
    expect(isWild(s, '12')).toBe(false);
  });

  it('the Strong End draws more guards; a lost conquest leaves its World', () => {
    const f = wild(['World 2C', 'Ancient 2M Ambush', 'Event 2C Settlers']);
    let s = ok(f.s, 'p1', f.attack());
    s = placeGalaxy(ok(s, 'p1', { type: 'conquest', end: 'strong' }));
    expect(s.log.slice(-3, -1).map((e) => e.text)).toEqual(['Galaxy: A2m -> S12u1', 'Galaxy: E2c -> S12u2']);
    s = ok(s, 'p1', { type: 'combatPass' });
    // a tie goes to the Defender: the Galaxy chooses nothing, the engine Damages for it
    expect(s.combat).toBeNull();
    expect(s.log.at(-1)!.text).toMatch(/^Total: 4m against 4d, G wins/);
    expect(s.cards[s.stars['12'].world!].def).toBe('World 2C');
    expect(isWild(s, '12')).toBe(false);
    expect(s.cards[f.ship].face).toBe('damaged');
  });

  it('an Attack on a Stronghold wakes the Galaxy: one card for the rival to play there', () => {
    const f = wild(['Ancient 2M Ambush', 'World 2C', 'Ancient 2M Siege']);
    const [ancient, world] = f.s.homes.galaxy.reserve.splice(-2).reverse();
    f.s.stars['12'].units[0] = ancient;
    f.s.stars['12'].world = world;
    expect(controller(f.s, '12')).toBe('galaxy');
    let s = ok(f.s, 'p1', f.attack());
    expect(s.pending).toMatchObject({ kind: 'galaxy', player: 'p2', cards: [expect.any(String)] });
    s = placeGalaxy(s);
    expect(s.pending).toBeNull();
    expect(s.log.at(-2)!.text).toBe('Galaxy: A2m -> S12u2');
    expect(s.combat).toMatchObject({ defender: 'galaxy', toAct: 'p1' });
    expect(s.combat!.entries.filter((e) => e.side === 'galaxy')).toHaveLength(3);
  });
});

describe('a wake at a revealed Sector, see [[Galaxy]] 5.2', () => {
  it('the rival plays one card into a Galaxy Star the Sector borders', () => {
    let s = duel();
    galaxyTop(s, ['Ancient 2M Ambush']);
    const space = Object.values(s.spaces).find((sp) => !sp.revealed && sp.sides.some((sd) => sd.star === '21') && sp.sides.some((sd) => sd.star === '12'))!.id;
    const explore = action({ kind: 'explore', starter: toHand(s, 'p1', 'Hero 2M'), starterUse: 'secondary', source: '21', destination: space, target: { kind: 'tile', id: space }, participants: [{ card: toHand(s, 'p1', 'Ship 2M'), use: 'primary', end: 'strong' }] });
    s = ok(s, 'p1', explore);
    s = ok(s, 'p1', { type: 'pickTile', lay: 'Space1r' });
    expect(s.log.at(-1)!.lines).toContain('Galaxy: draws 1');
    expect(s.pending).toMatchObject({ kind: 'galaxy', player: 'p2' });
    s = placeGalaxy(s);
    expect(s.log.at(-1)!.text).toMatch(/^Galaxy: A2m -> S\d\du1$/);
  });
});

describe('the rival places, see [[Galaxy]] 7.1', () => {
  it('a card with an End into a Galaxy Star, a World into an empty World slot, an unmet one only to the Galaxy Discard', () => {
    let s = duel();
    const [, ...more] = galaxyTop(s, ['World 2C', 'Ancient 6M Decapitation', 'Ancient 2M Siege']);
    const space = Object.values(s.spaces).find((sp) => !sp.revealed && sp.sides.some((sd) => sd.star === '21') && sp.sides.some((sd) => sd.star === '12'))!.id;
    const explore = action({ kind: 'explore', starter: toHand(s, 'p1', 'Hero 2M'), starterUse: 'secondary', source: '21', destination: space, target: { kind: 'tile', id: space }, participants: [{ card: toHand(s, 'p1', 'Ship 2M'), use: 'primary', end: 'strong' }] });
    s = ok(ok(s, 'p1', explore), 'p1', { type: 'pickTile', lay: 'Space1r' });
    const p = s.pending as Extract<State['pending'], { kind: 'galaxy' }>;
    const world = p.cards[0];
    expect(s.cards[world].def).toBe('World 2C');
    // a World goes into a Wild Star's World slot with the End chosen: the Star is no longer Wild
    s.homes.galaxy.reserve = s.homes.galaxy.reserve.filter((u) => !more.includes(u));
    s.homes.galaxy.hand.push(...more);
    s.pending = { ...p, cards: [world, ...more] };
    s = ok(s, 'p2', { type: 'galaxy', card: world, end: 'weak', star: '12' });
    expect(s.log.at(-1)!.text).toBe('Galaxy: W1c -> S12w');
    expect(isWild(s, '12')).toBe(false);
    const [six, siege] = (s.pending as { cards: string[] }).cards.map((u) => u);
    expect(s.cards[six].def).toBe('Ancient 6M Decapitation');
    expect(err(s, 'p2', { type: 'galaxy', card: six, end: 'strong', star: '12' })).toMatch(/A6m is unmet/);
    s = ok(s, 'p2', { type: 'galaxy', card: six, end: 'strong' });
    expect(s.log.at(-1)!.text).toBe('Galaxy: A6m -> GalaxyDiscard');
    // S12 with its World and no Galaxy Unit is no Galaxy Star now: another Wild Star
    expect(galaxyPlaces(s, siege)).not.toContain('12');
    s = ok(s, 'p2', { type: 'galaxy', card: siege, end: 'weak', star: galaxyPlaces(s, siege)[0] });
    expect(s.pending).toBeNull();
    expect(s.cards[siege]).toMatchObject({ end: 'weak', face: 'front' });
  });
});

describe('Events and Objectives, see [[Event]] 8, [[GalaxyDeck]] 4', () => {
  it('a recovered Event is shown from Hand: it happens, then goes to the Galaxy Scrap', () => {
    let s = duel();
    const [flare] = galaxyTop(s, ['Event 2S Flare']);
    s.homes.galaxy.reserve.pop();
    s.homes.p1.hand.push(flare);
    s.cards[flare] = { ...s.cards[flare], owner: 'p1', color: 'galaxy' };
    const hidden = toSlot(s, 'p2', 'Ship 2S', '12');
    s.cards[hidden].face = 'hidden';
    s = ok(s, 'p1', { type: 'immediate', tech: 'Flare', card: flare, end: 'strong' });
    expect(s.log.at(-1)!.text).toBe('Flare: E2s@Hand -> GalaxyScrap');
    expect(s.cards[hidden].face).toBe('front');
    expect(locate(s, flare)).toEqual({ zone: 'factory', player: 'galaxy', pile: 0 });
    expect(s.cards[flare].owner).toBe('galaxy');
  });

  it('a Level 8 Event triggers Twilight: the most Victory points win', () => {
    let s = duel();
    const [council] = galaxyTop(s, ['Event 8C Council']);
    s.homes.galaxy.reserve.pop();
    s.homes.p1.hand.push(council);
    s.cards[council].owner = 'p1';
    s = ok(s, 'p1', { type: 'immediate', tech: 'Council', card: council, end: 'strong' });
    expect(s.twilight).toMatchObject({ by: 'p1', last: ['p2'], event: true });
    s = ok(s, 'p1', { type: 'endTurn' });
    s = ok(s, 'p2', { type: 'endTurn' });
    expect(s.winner?.path).toBe('victoryPoints');
  });

  it('an Objective whose task the Faction fulfills is claimed at Check, its Level adds to the Victory points', () => {
    let s = duel();
    const [industry] = galaxyTop(s, ['Objective 2P Industry']);
    s.homes.galaxy.reserve.pop();
    s.stars['12'].structures[0] = industry;
    toSlot(s, 'p1', 'Base 2C', '21');
    const before = victoryPoints(s, 'p1');
    s = ok(s, 'p1', { type: 'endTurn' });
    expect(s.log.some((e) => e.text === 'Objective: G.O2p@S12s1 -> History, +2 VP')).toBe(true);
    expect(locate(s, industry)).toEqual({ zone: 'history', player: 'p1' });
    expect(victoryPoints(s, 'p1')).toBe(before + 2);
  });

  it('an Objective is claimed only Strong End up: a Manage Rotates it as any Card, a rival one with Hijack', () => {
    let s = duel();
    revealBetween(s, '21', [1]);
    const [industry] = galaxyTop(s, ['Objective 2P Industry']);
    s.homes.galaxy.reserve.pop();
    s.stars['12'].structures[0] = industry;
    s.cards[industry].end = 'weak';
    toSlot(s, 'p1', 'Base 2C', '21');
    toSlot(s, 'p1', 'Base 2P', '21');
    toSlot(s, 'p1', 'Base 2S', '21');
    expect(fulfills(s, 'p1', industry)).toBe(true);
    const rotate = { kind: 'manage' as const, starter: toHand(s, 'p1', 'Ship 1P'), source: '21', destination: '12', manage: [{ op: 'rotate' as const, card: industry }] };
    expect(err(s, 'p1', action(rotate))).toMatch(/manage a card you control, a rival one with Hijack/);
    toSlot(s, 'p1', 'Ship 4M', '12');
    expect(controller(s, '12')).toBe('p1');
    s = ok(s, 'p1', action(rotate));
    expect(s.cards[industry].end).toBe('strong');
    s = ok(s, 'p1', { type: 'endTurn' });
    expect(locate(s, industry)).toEqual({ zone: 'history', player: 'p1' });
  });

  it('an Objective Weak End up is not claimed', () => {
    let s = duel();
    const [industry] = galaxyTop(s, ['Objective 2P Industry']);
    s.homes.galaxy.reserve.pop();
    s.stars['12'].structures[0] = industry;
    s.cards[industry].end = 'weak';
    toSlot(s, 'p1', 'Base 2C', '21');
    s = ok(s, 'p1', { type: 'endTurn' });
    expect(locate(s, industry)).toMatchObject({ zone: 'slot', star: '12' });
  });

  it('Beachhead: a Star it controls holds a World, its own Homeworld not one', () => {
    const s = duel();
    const [beachhead, world] = galaxyTop(s, ['Objective 2M Beachhead', 'World 2C']);
    s.homes.galaxy.reserve.splice(-2);
    s.stars['12'].structures[0] = beachhead;
    toSlot(s, 'p1', 'Base 2C', '21');
    expect(fulfills(s, 'p1', beachhead)).toBe(false);
    s.stars['21'].world = world;
    expect(fulfills(s, 'p1', beachhead)).toBe(true);
    expect(fulfills(s, 'p2', beachhead)).toBe(false);
  });
});

describe('the view of the Galaxy', () => {
  it('shows the World beside the Star to all while the Attacker chooses its End', () => {
    const f = wild(['World 2C']);
    const s = ok(f.s, 'p1', f.attack());
    const world = (s.pending as { world: string }).world;
    expect(viewFor(s, 'p2').cards[world].def).toBe('World 2C');
  });
});

describe('the Galaxy never breaks the engine', () => {
  it('every Event happens shown from Hand', () => {
    const events = Object.values(game().cards).filter((c) => c.def.startsWith('Event '));
    for (const ev of events) {
      const s = duel();
      // a Stronghold and an Ancient to act on, a hidden card to reveal, a damaged one to repair
      const [ancient] = galaxyTop(s, ['Ancient 2M Ambush']);
      s.homes.galaxy.reserve.pop();
      s.stars['12'].units[0] = ancient;
      const hidden = toSlot(s, 'p2', 'Ship 2S', '00');
      s.cards[hidden].face = 'hidden';
      s.cards[toSlot(s, 'p1', 'Ship 2M', '21')].face = 'damaged';
      const reserve = s.homes.galaxy.reserve;
      if (reserve.includes(ev.uid)) reserve.splice(reserve.indexOf(ev.uid), 1);
      s.homes.p1.hand.push(ev.uid);
      s.cards[ev.uid].owner = 'p1';
      const name = ev.def.split(' ')[2];
      const res = ok(s, 'p1', { type: 'immediate', tech: name, card: ev.uid, end: 'strong' });
      expect(res.log.at(-1)!.text, name).toMatch(new RegExp(`^${name}: E\\d[mcps]@Hand -> GalaxyScrap`));
    }
  });

  it('conquests of any World and End play to the end', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const s0 = game(seed);
      clearHands(s0);
      revealBetween(s0, '21', [1]);
      const ship = toSlot(s0, 'p1', 'Ship 2M', '21');
      const attack = action({ kind: 'attack', starter: toHand(s0, 'p1', 'Ship 1M'), source: '21', destination: '12', participants: [{ card: ship }, { card: toHand(s0, 'p1', 'Hero 2M'), use: 'primary', end: 'strong' }] });
      let s = ok(s0, 'p1', attack);
      if (!s.pending) continue;
      s = placeGalaxy(ok(s, 'p1', { type: 'conquest', end: seed % 2 ? 'strong' : 'weak' }));
      for (let i = 0; i < 10 && s.combat; i++) {
        const c = s.combat;
        if (c.phase === 'commit') s = ok(s, c.toAct, { type: 'combatPass' });
        else {
          const choice = combatChoiceOf(s);
          s = ok(s, c.toAct, { type: c.phase === 'damage' ? 'combatDamage' : 'combatDestroy', cards: choice });
        }
      }
      expect(s.combat, `seed ${seed}`).toBeNull();
      expect(s.stars['12'].world, `seed ${seed}`).toBeTruthy();
    }
  });
});

describe('a Galaxy wreck, see [[Galaxy]] Notes 2', () => {
  it('Recovered it joins the Discard as a mercenary; Destroyed it goes to the Galaxy Scrap by its color', () => {
    let s = duel();
    const [ancient] = galaxyTop(s, ['Ancient 2M Ambush']);
    s.homes.galaxy.reserve.pop();
    s.stars['21'].units[0] = ancient;
    s.cards[ancient].face = 'damaged';
    const academy = s.stars['21'].world!;
    s = ok(s, 'p1', action({ kind: 'recover', starter: toHand(s, 'p1', 'Hero 2C'), starterUse: 'secondary', source: '21', destination: '21', participants: [{ card: academy }, { card: toHand(s, 'p1', 'Ship 2C'), use: 'primary', end: 'strong' }], recover: { card: ancient } }));
    expect(locate(s, ancient)).toEqual({ zone: 'discard', player: 'p1' });
    expect(s.cards[ancient]).toMatchObject({ owner: 'p1', color: 'galaxy', face: 'front' });
    expect(destroy(s, ancient, 'p1')).toBe('GalaxyScrap');
    expect(locate(s, ancient)).toEqual({ zone: 'factory', player: 'galaxy', pile: 0 });
    expect(s.cards[ancient].owner).toBe('galaxy');
  });
});

describe('a mercenary Weak End, see [[GalaxyDeck]] 6', () => {
  it('defends with its printed `+Nm` as it attacks, see [[Defense]] 3', () => {
    const s = duel();
    const [comet, council, reckoning] = galaxyTop(s, ['Event 2P Comet', 'Event 8C Council', 'Event 8M Reckoning']);
    const defends = (card: string, end: 'strong' | 'weak') => defenseOf(s, { card, side: 'p2', mode: 'direct', end, secret: false, boost: 0 }, null);
    moveCard(s, comet, { zone: 'hand', player: 'p2' });
    expect(defends(comet, 'weak')).toBe(1);
    expect(defends(comet, 'strong')).toBe(0);
    moveCard(s, council, { zone: 'hand', player: 'p2' });
    expect(defends(council, 'weak')).toBe(4);
    moveCard(s, reckoning, { zone: 'hand', player: 'p2' });
    expect(defends(reckoning, 'weak')).toBe(4);
  });

  it('a Military Structure defends with its `+Nm`, its Weak End with 1 + its Plus Defense, 1 less; overlapped with 1', () => {
    const s = duel();
    const defends = (card: string, end: 'strong' | 'weak') => defenseOf(s, { card, side: 'p2', mode: 'direct', end, secret: false, boost: 0 }, null);
    const [w2, w6] = galaxyTop(s, ['World 2M', 'World 6M']);
    const base = toSlot(s, 'p2', 'Base 6M', '12', 0);
    moveCard(s, w2, { zone: 'slot', star: '21', row: 'structures', index: 0 });
    moveCard(s, w6, { zone: 'slot', star: '01', row: 'structures', index: 0 });
    expect([defends(base, 'strong'), defends(base, 'weak')]).toEqual([5, 4]);
    expect([defends(w6, 'strong'), defends(w6, 'weak')]).toEqual([5, 4]);
    // a World 2M's Weak End defends with 1 more, see [[GalaxyDeck]] Worlds 3
    expect([defends(w2, 'strong'), defends(w2, 'weak')]).toEqual([1, 2]);
    // overlapped, a Structure loses its Secondary, the `+5m` and the `+3d`, see [[Slot]] 5
    toSlot(s, 'p2', 'Colony 4M', '12', 1);
    expect([defends(base, 'strong'), defends(base, 'weak')]).toEqual([1, 1]);
    // a Military Ship in Hand defends with its `+Nm`
    expect(defends(toHand(s, 'p2', 'Ship 4M'), 'strong')).toBe(2);
  });
});
