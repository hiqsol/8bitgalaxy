// The [[Galaxy]] of the rules: its Home, the Worlds opened, the wakes of a [[GalaxyDuel|Galaxy Duel]], Events and Objectives, see [[GalaxyDeck]].
import { describe, expect, it } from 'vitest';
import { apply, combatChoice, controller, defenseOf, galaxyPlaces, isWild, locate, moveCard, viewFor, type ActionDecl, type ScenarioId, type State } from '../src';

import { destroy } from '../src/combat';
import { fulfills } from '../src/events';
import { victoryPoints } from '../src/goal';
import { action, clearHands, energy, err, galaxyTop, game, ok, placeGalaxy, revealBetween, toHand, toSlot } from './helpers';

function duel(scenario: ScenarioId = 'galaxy'): State {
  const s = game(1, scenario);
  clearHands(s);
  return s;
}

const defsOf = (s: State, uids: string[]) => uids.map((u) => s.cards[u].def);

/** Ship 2M at home, a Space revealed toward the Wild S12, the Galaxy Reserve stacked, the first drawn first */
function wild(top: string[], scenario?: ScenarioId) {
  const s = duel(scenario);
  revealBetween(s, '21', [1]);
  galaxyTop(s, top);
  const ship = toSlot(s, 'p1', 'Ship 2M', '21');
  const starter = toHand(s, 'p1', 'Ship 1M');
  const hero = toHand(s, 'p1', 'Hero 2M');
  const attack = (a: Partial<ActionDecl> = {}) =>
    action({ kind: 'attack', starter, source: '21', destination: '12', participants: [{ card: ship }, { card: hero, use: 'primary', end: 'strong' }], ...a });
  const explore = (a: Partial<ActionDecl> = {}) =>
    action({ kind: 'explore', starter: hero, starterUse: 'secondary', source: '21', destination: '12', target: { kind: 'star', star: '12' }, participants: [{ card: ship, boost: energy(1) }, { card: starter, use: 'primary', end: 'strong' }], ...a });
  return { s, ship, starter, hero, attack, explore };
}

describe('the Galaxy Home, see [[Galaxy]] 3', () => {
  it('holds the Worlds in a Duel, every Galaxy card in a Galaxy Duel, face down to all', () => {
    const worlds = game();
    expect(worlds.scenario).toBe('duel');
    expect(defsOf(worlds, worlds.homes.galaxy.reserve).every((d) => d.startsWith('World'))).toBe(true);
    expect(worlds.homes.galaxy.reserve).toHaveLength(24);
    const s = game(1, 'galaxy');
    expect(s.homes.galaxy.reserve).toHaveLength(80);
    expect(s.homes.galaxy.factory).toEqual([{ cards: [] }]);
    const v = viewFor(s, 'p1');
    expect(v.homes.galaxy.reserve).toHaveLength(80);
    expect(v.cards[v.homes.galaxy.reserve[0]].def).toBe('?Unit');
  });
});

describe('an Explore of a Wild Star, see [[World]] 4', () => {
  it('draws until a World that is met, its End chosen is the Cost, as many guests as its Level come', () => {
    const f = wild(['Ancient 6M Decapitation', 'World 2C', 'Ancient 2M Ambush', 'Event 2C Settlers']);
    let s = ok(f.s, 'p1', f.explore());
    // the Ancient 6M asks *4m *3c, unmet: it goes to the Galaxy Discard; the World waits beside the Star
    expect(s.pending).toMatchObject({ kind: 'world', player: 'p1', unmet: ['A6m'] });
    expect(defsOf(s, s.homes.galaxy.discard)).toEqual(['Ancient 6M Decapitation']);
    expect(defsOf(s, s.homes.galaxy.hand)).toEqual(['World 2C']);
    expect(err(s, 'p1', { type: 'endTurn' })).toMatch(/choose the End of the World or stop/);
    s = ok(s, 'p1', { type: 'openWorld', end: 'strong' });
    const entry = s.log.at(-1)!;
    expect(entry.text).toBe('Explore: S12 => W2c@S12w << 2r3m');
    expect(entry.lines).toContain('World: A6m->GalaxyDiscard, W2c');
    expect(entry.lines).toContain('Galaxy: draws 2');
    expect(isWild(s, '12')).toBe(false);
    // the rival, Bob, places the guests: the Star just opened takes them, a home Star doesn't
    expect(s.pending).toMatchObject({ kind: 'galaxy', player: 'p2', by: 'p1', near: ['12'], open: '12' });
    expect(err(s, 'p1', { type: 'endTurn' })).toMatch(/waiting for Bob to place the Galaxy cards/);
    const guest = s.homes.galaxy.hand.find((u) => s.cards[u].def === 'Ancient 2M Ambush')!;
    expect(err(s, 'p2', { type: 'galaxy', card: guest, end: 'strong', star: '21' })).toMatch(/S21 is no Galaxy Star/);
    s = ok(s, 'p2', { type: 'galaxy', card: guest, end: 'strong', star: '12' });
    expect(s.log.at(-1)).toMatchObject({ player: 'p2', text: 'Galaxy: A2m -> S12u1' });
    s = placeGalaxy(s);
    expect(s.pending).toBeNull();
    expect(s.combat).toBeNull();
    expect(controller(s, '12')).toBe('galaxy');
    expect(s.turn.player).toBe('p1');
  });

  it('the Weak End costs less and draws fewer guests', () => {
    const f = wild(['World 2C', 'Ancient 2M Ambush']);
    let s = ok(f.s, 'p1', f.explore());
    s = ok(s, 'p1', { type: 'openWorld', end: 'weak' });
    expect(s.log.at(-1)!.text).toBe('Explore: S12 => W1c@S12w << 2r2m');
    expect(s.pending).toMatchObject({ kind: 'galaxy', cards: [expect.any(String)] });
    expect(s.cards[s.stars['12'].world!]).toMatchObject({ def: 'World 2C', end: 'weak', owner: 'galaxy' });
  });

  it('wakes nobody in a Duel', () => {
    const f = wild(['World 2C'], 'duel');
    let s = ok(f.s, 'p1', f.explore());
    s = ok(s, 'p1', { type: 'openWorld', end: 'strong' });
    expect(s.pending).toBeNull();
    expect(s.log.at(-1)!.lines!.join('\n')).not.toContain('Galaxy:');
    expect(controller(s, '12')).toBeNull();
    expect(s.stars['12'].units.every((u) => u === null)).toBe(true);
  });

  it('short of Power the player commits more or stops: the World goes to the Galaxy Discard', () => {
    const f = wild(['World 4C']);
    // the first draw may be unmet with nothing on the Field: a Level 4 in the Discard shows for it
    const waiting = ok(f.s, 'p1', f.explore());
    const { world } = waiting.pending as { world: string };
    expect(err(waiting, 'p1', { type: 'openWorld', end: 'strong', action: undefined })).toMatch(/Explore costs \d+ M power/);
    const s = ok(waiting, 'p1', { type: 'openWorld' });
    expect(s.pending).toBeNull();
    expect(isWild(s, '12')).toBe(true);
    expect(locate(s, world)).toEqual({ zone: 'discard', player: 'galaxy' });
    expect(s.log.at(-1)!.text).toMatch(/^Explore: S12 => none, W4c->GalaxyDiscard/);
    expect(locate(s, f.hero)).toEqual({ zone: 'discard', player: 'p1' });
  });

  it('none met fails the Explore, its participants Deplete', () => {
    const f = wild([], 'duel');
    const home = f.s.homes.galaxy;
    home.reserve = home.reserve.filter((u) => f.s.cards[u].def === 'World 6S');
    const s = ok(f.s, 'p1', f.explore());
    expect(s.pending).toBeNull();
    expect(s.log.at(-1)!.text).toBe('Explore: S12 => none');
    expect(s.log.at(-1)!.lines!.join('\n')).toContain('none met');
    expect(locate(s, f.hero)).toEqual({ zone: 'discard', player: 'p1' });
  });

  it('needs a Wild Star, Range and Explore', () => {
    const f = wild(['World 2C']);
    expect(err(f.s, 'p1', f.explore({ destination: '21', target: { kind: 'star', star: '21' } }))).toMatch(/in a Wild Star/);
    expect(err(f.s, 'p1', f.explore({ participants: [] }))).toMatch(/nobody reaches 12/);
    expect(err(f.s, 'p1', f.explore({ starterUse: 'primary' }))).toMatch(/no Class yet|Explore needs/);
    // the World comes from the draw, never with the declaration
    const world = f.s.homes.galaxy.reserve.at(-1)!;
    expect(err(f.s, 'p1', f.explore({ open: { world, end: 'strong' } }))).toMatch(/the World is drawn first/);
  });
});

describe('an Attack on the Galaxy, see [[Combat]] 2.2', () => {
  it('conquers nothing: a Wild Star or a lone World has nobody to fight', () => {
    const f = wild(['World 2C']);
    expect(err(f.s, 'p1', f.attack())).toMatch(/12 has no cards to attack/);
    const world = f.s.homes.galaxy.reserve.pop()!;
    f.s.stars['12'].world = world;
    expect(err(f.s, 'p1', f.attack())).toMatch(/12 has no cards to attack/);
  });

  it('where the rival has cards too the Attacker chooses the Defender, the rival by default', () => {
    const f = wild(['Ancient 2M Ambush', 'World 2C']);
    const [ancient, world] = f.s.homes.galaxy.reserve.splice(-2).reverse();
    f.s.stars['12'].units[0] = ancient;
    f.s.stars['12'].world = world;
    toSlot(f.s, 'p2', 'Ship 2S', '12');
    expect(ok(f.s, 'p1', f.attack()).combat).toMatchObject({ defender: 'p2', toAct: 'p2' });
    let s = ok(f.s, 'p1', f.attack({ defender: 'galaxy' }));
    // a Disputed Star is no Stronghold: nobody wakes
    expect(s.pending).toBeNull();
    expect(s.combat).toMatchObject({ defender: 'galaxy', toAct: 'p1' });
    expect(s.combat!.entries.filter((e) => e.side === 'galaxy').map((e) => e.card).sort()).toEqual([ancient, world].sort());
    expect(err(f.s, 'p1', f.attack({ defender: 'galaxy', variant: 'Siege' }))).toMatch(/Siege/);
    s = ok(s, 'p1', { type: 'combatPass' });
    expect(s.combat?.result ?? s.log.at(-1)).toBeTruthy();
    expect(s.combat?.phase ?? 'done').not.toBe('commit');
  });

  it('goes on whatever the rival placed, the Source of the Attack Disputed too', () => {
    // the Source is a Wild Star the Attacker holds: a Galaxy Star, the rival may place there
    const f = wild(['Ancient 2M Ambush', 'Ancient 2M Siege']);
    f.s.stars['12'].units[0] = f.s.homes.galaxy.reserve.pop()!;
    f.s.stars['21'].home = undefined;
    f.s.stars['21'].world = null;
    let s = ok(f.s, 'p1', f.attack());
    const card = (s.pending as { cards: string[] }).cards[0];
    s = ok(s, 'p2', { type: 'galaxy', card, end: 'strong', star: '21' });
    expect(s.pending).toBeNull();
    expect(s.combat).toMatchObject({ defender: 'galaxy', source: '21', target: '12' });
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

describe('a wake at a revealed Sector, see [[GalaxyDuel]] 3.2', () => {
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

describe('the rival places, see [[GalaxyDuel]] 4', () => {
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
  it('shows the World beside the Star to all while the player chooses its End', () => {
    const f = wild(['World 2C']);
    const s = ok(f.s, 'p1', f.explore());
    const world = (s.pending as { world: string }).world;
    expect(viewFor(s, 'p2').cards[world].def).toBe('World 2C');
  });
});

describe('the Galaxy never breaks the engine', () => {
  it('every Event happens shown from Hand', () => {
    const events = Object.values(game(1, 'galaxy').cards).filter((c) => c.def.startsWith('Event '));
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

  it('any World opened on any End, its guests placed and fought, plays to the end', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const s0 = game(seed, 'galaxy');
      clearHands(s0);
      revealBetween(s0, '21', [1]);
      const ship = toSlot(s0, 'p1', 'Ship 2M', '21');
      const hero = toHand(s0, 'p1', 'Hero 2M');
      const starter = toHand(s0, 'p1', 'Ship 1M');
      const more = toHand(s0, 'p1', 'Ship 2S');
      let s = ok(s0, 'p1', action({ kind: 'explore', starter: hero, starterUse: 'secondary', source: '21', destination: '12', target: { kind: 'star', star: '12' }, participants: [{ card: ship }, { card: starter, use: 'primary', end: 'strong' }] }));
      if (!s.pending) continue;
      const paid = apply(s, 'p1', { type: 'openWorld', end: seed % 2 ? 'strong' : 'weak' });
      s = placeGalaxy(paid.ok ? paid.state : ok(s, 'p1', { type: 'openWorld' }));
      if (!paid.ok || controller(s, '12') !== 'galaxy') continue;
      const fighter = toSlot(s, 'p1', 'Ship 4M', '21');
      s = placeGalaxy(ok(s, 'p1', action({ kind: 'attack', starter: more, source: '21', destination: '12', participants: [{ card: fighter }] })));
      expect(s.combat, `seed ${seed}`).toBeTruthy();
      for (let i = 0; i < 10 && s.combat; i++) {
        const c = s.combat;
        if (c.phase === 'commit') s = ok(s, c.toAct, { type: 'combatPass' });
        else s = ok(s, c.toAct, { type: c.phase === 'damage' ? 'combatDamage' : 'combatDestroy', cards: combatChoice(s)!.cards });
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

describe('a mercenary Weak End, see [[Plus]] 3.1', () => {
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

  it('a Military Structure defends with its `+Nm`, its Weak End with its Plus Defense, 1 less; overlapped with 1', () => {
    const s = duel();
    const defends = (card: string, end: 'strong' | 'weak') => defenseOf(s, { card, side: 'p2', mode: 'direct', end, secret: false, boost: 0 }, null);
    const [w2, w6] = galaxyTop(s, ['World 2M', 'World 6M']);
    const base = toSlot(s, 'p2', 'Base 6M', '12', 0);
    moveCard(s, w2, { zone: 'slot', star: '21', row: 'structures', index: 0 });
    moveCard(s, w6, { zone: 'slot', star: '01', row: 'structures', index: 0 });
    expect([defends(base, 'strong'), defends(base, 'weak')]).toEqual([5, 4]);
    expect([defends(w6, 'strong'), defends(w6, 'weak')]).toEqual([5, 4]);
    // a World 2M's `+1d` is no more than the 1 in a Star
    expect([defends(w2, 'strong'), defends(w2, 'weak')]).toEqual([1, 1]);
    // overlapped, a Structure loses its Secondary, the `+5m` and the `+4d`, see [[Slot]] 5
    toSlot(s, 'p2', 'Colony 4M', '12', 1);
    expect([defends(base, 'strong'), defends(base, 'weak')]).toEqual([1, 1]);
    // a Military Ship in Hand defends with its `+Nm`
    expect(defends(toHand(s, 'p2', 'Ship 4M'), 'strong')).toBe(2);
  });
});
