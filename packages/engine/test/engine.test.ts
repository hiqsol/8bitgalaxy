import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  actingPlayer,
  allCardDefs,
  cardDef,
  actionNeed,
  boostRoom,
  apply,
  discardable,
  capacityOf,
  cardController,
  createGame,
  deposits,
  openingCards,
  resolveOpening,
  scenario,
  controller,
  distance,
  isOverlapped,
  contribution,
  isWild,
  entryLines,
  entryNumber,
  immediateTechs,
  locate,
  moveCard,
  offeredActions,
  place,
  parseLine,
  printLine,
  printsTech,
  readMove,
  readsBack,
  restorable,
  spaceSpec,
  tileFrom,
  viewFor,
  type ActionDecl,
  type Boost,
  type CardDef,
  type Move,
  type Opening,
  type Space,
  type Tile,
  type State,
  type SupportUse,
  type Tokens,
  landingRefusal,
} from '../src';
import deck from '../src/data/deck.json';
import { deckLine, galaxyLetter, parseAliases, parseCardTexts, parseDeck as parseDeckMd, parseEvents, parseSpaceBag, parseTechScopes, TECH_FOLDERS } from '../src/deck/parse';
import { restoreFace, setFace, weaken } from '../src/face';
import { spaceAt } from '../src/field';
import { isActiveFor, isDisputed } from '../src/board';
import { drawWorld, placeWorld } from '../src/conquest';
import { damage } from '../src/combat';
import { GALAXY, SPACE_BAG } from '../src/scenario';
import { action, clearHands, conquer, energy, err, game, goods, ok, put, revealBetween, toHand, toSlot, uid } from './helpers';

const docs = (path: string) => readFileSync(new URL(`../../../rules/${path}`, import.meta.url), 'utf8');
const aliases = parseAliases(
  Object.fromEntries(
    TECH_FOLDERS.flatMap((dir) =>
      readdirSync(new URL(`../../../rules/${dir}/`, import.meta.url))
        .filter((f) => f.endsWith('.md'))
        .map((f) => [f.slice(0, -3), docs(`${dir}/${f}`)]),
    ),
  ),
);
const parseDeck = (md: string) => parseDeckMd(md, aliases);

describe('cards', () => {
  it('deck.json is in sync with docs, run `npm run cards` after editing them', () => {
    expect(deck.cards).toEqual(parseDeck(docs('Cards/Deck.md')));
    const galaxy = parseDeck(docs('Galaxy/GalaxyDeck.md'));
    expect(deck.worlds).toEqual(galaxy.filter((d) => galaxyLetter(d.id) === 'W'));
    // a card prints back its listing line, as the Deck viewer shows it
    for (const def of [...deck.cards, ...deck.worlds] as CardDef[]) expect(parseDeck(`\`\`\`text\n${deckLine(def)}\n\`\`\``), deckLine(def)).toEqual([def]);
    expect(deck.techScopes).toEqual(parseTechScopes(docs('Concepts/Technology.md')));
    expect(deck.galaxyDeck).toEqual(galaxy.filter((d) => galaxyLetter(d.id) !== 'W'));
    expect(deck.spaceBag).toEqual(parseSpaceBag(docs('Field/SpaceBag.md')));
    expect(deck.events).toEqual(parseEvents(docs('Galaxy/Event.md')));
    expect(deck.texts).toEqual(parseCardTexts(docs('Galaxy/GalaxyDeck.md'), docs('Galaxy/Event.md')));
  });

  it('parses both ends of a card', () => {
    const hero = parseDeck(docs('Cards/Deck.md')).find((c) => c.id === 'Hero 4M')!;
    expect(hero.strong).toMatchObject({ level: 4, extraCost: 1, klass: 'M', secondary: [{ kind: 'tech', tech: 'Disrupt' }], tertiary: [{ kind: 'tech', tech: 'Stealth' }] });
    expect(hero.weak).toMatchObject({ secondary: [{ kind: 'tech', tech: 'Recover' }], tertiary: [{ kind: 'tech', tech: 'Upgrade' }] });
    expect(hero.prerequisites).toEqual([
      { level: 2, klass: 'M' },
      { level: 1, klass: 'P' },
    ]);
  });

  it('a Tertiary is an Ability of its own: a Supporter gives it alone, an overlapped card loses it with the Secondary, see [[TertiaryAbility]]', () => {
    const s = duel();
    const hero = toSlot(s, 'p1', 'Hero 4S', '21', 0); // strong: 3s Navigation Extract
    const techs = (mode: 'direct' | 'support', use?: SupportUse) => contribution(s, hero, mode, '21', { end: 'strong', use }).techs;
    expect(techs('support', 'secondary')).toEqual(['Navigation']);
    expect(techs('support', 'tertiary')).toEqual(['Extract']);
    expect(techs('direct')).toEqual(expect.arrayContaining(['Navigation', 'Extract']));
    toSlot(s, 'p1', 'Ship 2M', '21', 1);
    expect(isOverlapped(s, hero)).toBe(true);
    expect(techs('direct')).not.toContain('Navigation');
    expect(techs('direct')).not.toContain('Extract');
    expect(techs('support', 'tertiary')).toEqual([]);
  });

  it('parses Plus letters, combined prints and aliases', () => {
    const cards = parseDeck(docs('Cards/Deck.md'));
    const card = (id: string) => cards.find((c) => c.id === id)!;
    expect(card('Base 2M').strong.primary).toEqual([{ kind: 'tech', tech: 'Hijack' }]);
    expect(card('Base 2M').strong.secondary).toEqual([{ kind: 'plus', what: 'power', n: 1 }]);
    expect(card('Hero 2C').strong.secondary).toEqual([{ kind: 'tech', tech: 'Recover' }]);
    expect(card('Hyperstructure 4C').strong.secondary).toEqual([{ kind: 'plus', what: 'energy', n: 1 }]);
    expect(card('Base 4P').strong.primary).toEqual([{ kind: 'plus', what: 'capacity', n: 3 }]);
    expect(card('Base 4P').strong.secondary).toEqual([{ kind: 'plus', what: 'power', n: 3 }]);
    expect(card('Ship 1M').weak).toMatchObject({ level: 0, extraCost: 1, klass: 'C' });
    expect(card('Hyperstructure 8P').strong.primary).toEqual([{ kind: 'tech', tech: 'StellarForge' }]);
    expect(card('Hyperstructure 8P').strong.secondary).toEqual([{ kind: 'plus', what: 'energy', n: 2 }]);
    expect(card('Base 8C').strong.primary).toEqual([{ kind: 'tech', tech: 'Heritage' }]);
    expect(card('Base 8C').strong.secondary).toEqual([]);
    expect(card('Base 2C').weak.primary).toEqual([{ kind: 'spent', of: { kind: 'tech', tech: 'Starter' } }]);
    expect(cards.reduce((n, c) => n + (c.copies ?? 1), 0)).toBe(52);
  });

  it('a MegaYard Recovers and Upgrades as a Megacademy does, see [[MegaYard]] 2', () => {
    for (const id of ['Hyperstructure 4P', 'Hyperstructure 4C']) for (const tech of ['Recover', 'Upgrade']) expect(printsTech(cardDef(id), tech), `${id} ${tech}`).toBe(true);
  });
});

describe('setup', () => {
  it('deals the first duel', () => {
    const s = game(7);
    for (const p of ['p1', 'p2']) {
      const home = s.homes[p];
      expect(home.hand.length + home.reserve.length).toBe(18);
      // the other cards without Prerequisites in 4 Factory piles, the ones with in 5 Laboratory piles, see [[Setup]] 4, 5
      expect(home.factory.map((f) => f.cards.length)).toEqual([2, 2, 2, 2]);
      expect(home.laboratory.map((f) => f.cards.length)).toEqual([5, 5, 5, 5, 4]);
      const defs = (piles: { cards: string[] }[]) => piles.flatMap((f) => f.cards).map((u) => cardDef(s.cards[u].def));
      expect(defs(home.factory).every((d) => d.prerequisites.length === 0 && d.strong.level <= 2)).toBe(true);
      expect(defs(home.laboratory).every((d) => d.prerequisites.length > 0 && d.strong.level >= 4)).toBe(true);
    }
    // the whole Faction deck is dealt, each card once
    const deck = allCardDefs().map((d) => d.id).sort();
    expect(Object.values(s.cards).filter((c) => c.owner === 'p1').map((c) => c.def).sort()).toEqual(deck);
    // the Shipyard in the last Slot, the Academy in the World slot: the Homeworld, see [[Setup]] 3
    expect(s.stars['21'].structures.map((u) => u && s.cards[u].def)).toEqual([null, null, null, null, 'Base 2P']);
    expect(s.stars['21'].units).toHaveLength(5);
    expect(s.cards[s.stars['21'].world!]).toMatchObject({ def: 'Colony 2C', owner: 'p1' });
    expect(s.homes.p1.energy).toBe(5);
    expect(Object.values(s.stars).filter((x) => x.world)).toHaveLength(2);
    expect(controller(s, '21')).toBe('p1');
    expect(controller(s, '00')).toBe('p2');
    // Stars are open tiles with the Slots of [[Duel]] 4
    expect(s.stars['01'].def).toEqual({ units: 3, structures: 5 });
    expect(s.stars['12'].def).toEqual({ units: 5, structures: 3 });
    expect(s.stars['00'].def).toEqual({ units: 5, structures: 5 });
  });

  it('an Opening stacks the piles and chooses the Heroes, see [[Opening]]', () => {
    const defsOf = (s: State, piles: { cards: string[] }[]) => piles.map((p) => p.cards.map((u) => s.cards[u].def));
    const wake = scenario.OPENINGS[0];
    expect(wake.name).toBe('Warp Wake');
    // a name alone takes the named Opening, the piles bottom first as the table lists them top first
    let s = createGame({ seed: 3, players: [{ name: 'A', opening: { name: 'Warp Wake' } }, { name: 'B' }] });
    expect(defsOf(s, s.homes.p1.factory)).toEqual(wake.factory);
    expect(defsOf(s, s.homes.p1.laboratory)).toEqual(wake.laboratory);
    expect(s.homes.p1.laboratory.map((p) => s.cards[p.cards.at(-1)!].def)).toEqual(['Ship 4M', 'Hyperstructure 4C', 'Hyperstructure 4P', 'Hyperstructure 4S', 'Hero 4M']);
    // the Warp Wake tops are researchable from the start: every Level 4 Prerequisite is in the Reserve, see [[Opening#Notes#3]]
    const reserve = s.homes.p1.reserve.map((u) => cardDef(s.cards[u].def));
    for (const pile of wake.laboratory)
      for (const pre of cardDef(pile.at(-1)!).prerequisites) expect(reserve.some((d) => d.strong.klass === pre.klass && d.strong.level >= pre.level), pile.at(-1)).toBe(true);
    // the record reveals both Openings before the start
    expect(entryLines(s, s.log[0])).toEqual([
      '1.0 A Opening: Warp Wake',
      '    H2m,H2p -> Reserve',
      '    H2s,C2s -> Fac1',
      '    H2c,C2p -> Fac2',
      '    B2c,B2s -> Fac3',
      '    B2m,C2m -> Fac4',
      '    B6m,C4m,S8m,S6m,S4m -> Lab1',
      '    H6c,C4c,B8c,HS6c,HS4c -> Lab2',
      '    S6p,B4p,HS8p,HS6p,HS4p -> Lab3',
      '    H4s,S4p,B6s,S4s,HS4s -> Lab4',
      '    H4c,H8s,H6s,H4m -> Lab5',
    ]);
    expect(s.log[1].text).toBe('Opening: Random deal');
    expect(s.log[2].text).toBe('starts');
    // other Heroes: the two left go to the Factory
    s = createGame({ seed: 3, players: [{ name: 'A', opening: { heroes: ['Hero 2C', 'Hero 2S'] } }, { name: 'B' }] });
    const inReserve = (p: string) => [...s.homes[p].reserve, ...s.homes[p].hand].map((u) => s.cards[u].def).filter((d) => d.startsWith('Hero')).sort();
    expect(inReserve('p1')).toEqual(['Hero 2C', 'Hero 2S']);
    expect(defsOf(s, s.homes.p1.factory).flat().filter((d) => d.startsWith('Hero')).sort()).toEqual(['Hero 2M', 'Hero 2P']);
    expect(inReserve('p2')).toEqual(['Hero 2M', 'Hero 2P']);
    // a custom one, empty piles and all
    const { factory, laboratory } = openingCards();
    s = createGame({ seed: 3, players: [{ name: 'A' }, { name: 'B', opening: { factory: [factory, [], [], []], laboratory: [laboratory, [], [], [], []] } }] });
    expect(defsOf(s, s.homes.p2.laboratory)).toEqual([laboratory, [], [], [], []]);
    expect(s.log[1].text).toBe('Opening: custom');
    expect(entryLines(s, s.log[1])).toHaveLength(4);
  });

  it('an Opening keeps the cards in their rows', () => {
    const { factory, laboratory } = openingCards();
    const bad = (opening: Opening) => () => createGame({ seed: 1, players: [{ name: 'A', opening }, { name: 'B' }] });
    expect(bad({ heroes: ['Hero 2M'] })).toThrow(/2 distinct Heroes/);
    expect(bad({ heroes: ['Hero 2M', 'Hero 4M'] })).toThrow(/no Hero 2\/1/);
    expect(bad({ factory: [factory, [], [], []] })).toThrow(/both/);
    expect(bad({ factory: [factory, [], []], laboratory: [laboratory, [], [], [], []] })).toThrow(/4 piles/);
    // a card with Prerequisites can't wait in the Factory
    const [first, ...rest] = laboratory;
    expect(bad({ factory: [[...factory, first], [], [], []], laboratory: [rest, [], [], [], []] })).toThrow(/Factory holds/);
    // the Heroes choice moves the spare Heroes: the default piles miss them
    expect(bad({ heroes: ['Hero 2C', 'Hero 2S'], factory: [factory, [], [], []], laboratory: [laboratory, [], [], [], []] })).toThrow(/Factory holds/);
  });

  it('every named Opening is whole', () => {
    for (const o of scenario.OPENINGS) expect(resolveOpening(o)).toEqual(o);
  });

  it('the first player draws 3 cards, the other a full Hand', () => {
    const s = game(3);
    const first = s.log.find((l) => l.text === 'starts')!.player;
    expect(s.homes[first].hand).toHaveLength(3);
    expect(s.homes[first === 'p1' ? 'p2' : 'p1'].hand).toHaveLength(5);
  });

  it('a chosen first player moves first', () => {
    for (const seed of [1, 2, 3, 4]) {
      const s = createGame({ seed, players: [{ name: 'A' }, { name: 'B' }], first: 'p2' });
      expect(s.turn.player).toBe('p2');
      expect(s.homes.p2.hand).toHaveLength(3);
    }
  });

  it('is deterministic by seed', () => {
    expect(game(5)).toEqual(game(5));
    expect(game(5)).not.toEqual(game(6));
  });
});

describe('field', () => {
  it('a side shared by two Stars holds two tiles of both', () => {
    const s = game();
    expect(spaceAt(s, '00', 3)).toBe(spaceAt(s, '01', 10));
    expect(spaceAt(s, '11', 12)).toBe(spaceAt(s, '00', 5));
    expect(spaceAt(s, '21', 1)).toBe(spaceAt(s, '12', 8));
  });

  it('Distance counts tiles but the first, hidden Spaces and Voids stop routes', () => {
    const s = game();
    expect(distance(s, '21', '12')).toBe(Infinity);
    revealBetween(s, '21', [1]);
    expect(distance(s, '21', '12')).toBe(2); // a Star is an open tile
    expect(distance(s, '21', '21')).toBe(0);
    // home Stars are kept apart by Voids around 11
    for (const sp of Object.values(s.spaces)) sp.revealed = true;
    expect(distance(s, '21', '00')).toBe(6);
    expect(distance(s, '21', '00', { navigation: true })).toBe(4);
  });
});

describe('turn', () => {
  it('Takeoff puts a Unit from Hand to a Star active for its player: controlled or Disputed', () => {
    let s = game();
    clearHands(s);
    const ship = toHand(s, 'p1', 'Ship 2M');
    expect(err(s, 'p1', { type: 'takeoff', card: ship, star: '00', end: 'strong' })).toMatch(/Star active for you/);
    // a Disputed Star is active for both, see [[ActiveFor]]
    const disputed = structuredClone(s);
    toSlot(disputed, 'p1', 'Ship 1C', '12');
    toSlot(disputed, 'p2', 'Ship 1C', '12');
    expect(isDisputed(disputed, '12')).toBe(true);
    expect(locate(ok(disputed, 'p1', { type: 'takeoff', card: ship, star: '12', end: 'strong' }), ship)).toMatchObject({ zone: 'slot', star: '12' });
    // a Takeoff never takes a Star: into a tie of Structures a Unit would break it, see [[Takeoff]] 2
    const structures = structuredClone(s);
    toSlot(structures, 'p1', 'Base 2M', '12');
    toSlot(structures, 'p2', 'Base 2M', '12');
    expect(isDisputed(structures, '12')).toBe(true);
    expect(err(structures, 'p1', { type: 'takeoff', card: ship, star: '12', end: 'strong' })).toMatch(/never takes a Star/);
    expect(err(s, 'p1', { type: 'takeoff', card: ship, star: '21', end: 'strong', hidden: true })).toMatch(/Stealth/);
    s = ok(s, 'p1', { type: 'takeoff', card: ship, star: '21', end: 'weak' });
    expect(locate(s, ship)).toEqual({ zone: 'slot', star: '21', row: 'units', index: 0 });
    expect(s.cards[ship].end).toBe('weak');
    expect(s.log.at(-1)).toEqual({ turn: 1, play: 1, player: 'p1', text: 'Takeoff: S1s/2m -> S21u1' });
  });

  it('a Tool gives no Control: a Star is held by an Actor, see [[ControlledBy]] 2', () => {
    const s = game();
    const tool = toSlot(s, 'p1', 'Tool 1M', '12');
    s.cards[tool].face = 'front';
    expect(controller(s, '12')).toBe(null);
    expect(isDisputed(s, '12')).toBe(false);
    // a rival Structure holds the Star against a Tool, an Actor takes it
    toSlot(s, 'p2', 'Base 2M', '12');
    expect(controller(s, '12')).toBe('p2');
    toSlot(s, 'p1', 'Ship 1C', '12');
    expect(controller(s, '12')).toBe('p1');
  });

  it('a face-up Tool in a rival Star is captured as a Structure, see [[ControlledBy]] 4', () => {
    const s = game();
    const tool = toSlot(s, 'p1', 'Tool 1M', '12');
    s.cards[tool].face = 'front';
    const ship = toSlot(s, 'p1', 'Ship 1C', '12');
    expect(cardController(s, tool)).toBe('p1');
    toSlot(s, 'p2', 'Ship 2M', '12');
    s.cards[ship].face = 'damaged';
    expect(controller(s, '12')).toBe('p2');
    expect(cardController(s, tool)).toBe('p2');
    expect(landingRefusal(s, 'p1', tool)).toMatch(/captured/);
  });

  it('a Tool takes off only as Cargo of a Ship, of any Class', () => {
    let s = game();
    clearHands(s);
    const tool = toHand(s, 'p1', 'Tool 1M');
    const warship = toHand(s, 'p1', 'Ship 2M');
    const freighter = toHand(s, 'p1', 'Ship 2P');
    const hero = toHand(s, 'p1', 'Hero 2P');
    expect(err(s, 'p1', { type: 'takeoff', card: tool, star: '21', end: 'strong' })).toMatch(/only as Cargo of a Ship/);
    const cargo = { card: tool, end: 'strong' as const };
    expect(err(s, 'p1', { type: 'takeoff', card: hero, star: '21', end: 'strong', cargo })).toMatch(/only a Ship/);
    // a warship carries a Tool as well as a freighter, see [[Tool]] 4
    expect(apply(s, 'p1', { type: 'takeoff', card: warship, star: '21', end: 'strong', cargo }).ok).toBe(true);
    s = ok(s, 'p1', { type: 'takeoff', card: freighter, star: '21', end: 'strong', cargo });
    // the Tool goes first: after the Ship it would overlap it
    expect(locate(s, freighter)).toMatchObject({ zone: 'slot', star: '21', row: 'units', index: 1 });
    expect(locate(s, tool)).toMatchObject({ zone: 'slot', star: '21', row: 'units', index: 0 });
    expect(s.turn.played).toBe(1);
  });

  it('the log numbers each play of the Turn, .0 starts it, the phases are plays', () => {
    let s = game();
    clearHands(s);
    const a = toHand(s, 'p1', 'Ship 2M');
    const b = toHand(s, 'p1', 'Ship 2C');
    s.cards[uid(s, 'p1', 'Base 2P')].end = 'weak';
    s = ok(s, 'p1', { type: 'takeoff', card: a, star: '21', end: 'strong' });
    s = ok(s, 'p1', { type: 'takeoff', card: b, star: '21', end: 'strong' });
    s = ok(s, 'p1', { type: 'endTurn' });
    // each player's Opening comes first, see [[Notation]] Game 2.1
    expect(s.log.slice(0, 2).map((l) => `${entryNumber(l)} ${l.text}`)).toEqual(['1.0 Opening: Random deal', '1.0 Opening: Random deal']);
    const entries = s.log.filter((l) => l.turn === 1 && !l.text.startsWith('Opening')).map((l) => `${entryNumber(l)} ${l.text}`);
    expect(entries.slice(0, 3)).toEqual(['1.0 starts', '1.1 Takeoff: S2m -> S21u1', '1.2 Takeoff: S2c -> S21u2']);
    expect(entries[3]).toMatch(/^1\.3 Draw: (S|H|T)/);
    expect(entries[4]).toBe('1.4 Restore: B1p@S21s5 => B2p');
    // the rival sees the count of the Draw only
    expect(viewFor(s, 'p2').log.find((l) => l.text.startsWith('Draw'))!.text).toBe('Draw: 5 Units');
    // Bob's Hand is empty, nothing to play is no fall: his Turn starts with .0, he passes, see [[Turn]] 3
    expect(entryLines(s, s.log[s.log.length - 1])[0]).toBe('2.0 B Energy: 5');
    expect(s.winner).toBeNull();
    expect(entryLines(s, s.log[3])).toEqual(['1.1 A Takeoff: S2m -> S21u1']);
  });

  it('a player with no Star is over at the start of own Turn, a Disputed Star still counts', () => {
    const fall = (dispute: boolean) => {
      let s = game();
      for (const c of Object.values(s.cards)) if (c.owner === 'p2' && ['slot', 'world'].includes(locate(s, c.uid).zone)) c.face = 'damaged';
      if (dispute) {
        toSlot(s, 'p1', 'Ship 1C', '21', 2);
        toSlot(s, 'p2', 'Ship 1M', '21', 3);
        expect(isDisputed(s, '21')).toBe(true);
      }
      s = ok(s, 'p1', { type: 'endTurn' });
      return s;
    };
    const s = fall(false);
    expect(s.log.slice(-2).map((l) => entryLines(s, l)[0])).toEqual(['2.0 B has no Star', '2.1 B Result: A wins by Military']);
    expect(fall(true).winner).toBeNull();
  });

  it('a player may pass, the end of Turn restores, discards and draws, it pays no income', () => {
    let s = game();
    const base = uid(s, 'p1', 'Base 2P');
    s.cards[base].end = 'weak';
    expect(restorable(s, 'p1')).toEqual([base]);
    const hand = [...s.homes.p1.hand];
    // no Takeoff and no Action: the Turn goes on with Check, Draw and Restore, see [[Turn]] 3
    s = ok(s, 'p1', { type: 'endTurn' });
    expect(s.homes.p1.discard).toEqual(hand);
    // a pass has no play of its own: the phases follow `.0`, see [[Notation]] Game 5
    expect(entryNumber(s.log.find((l) => l.text.startsWith('Discard'))!)).toBe('1.1');
    expect(s.cards[base].end).toBe('strong');
    // the 5 Energy of the start stay, nothing comes by itself, see [[Deposit]] 4
    expect(s.homes.p1.energy).toBe(5);
    expect(s.homes.p1.hand).toHaveLength(5);
    expect(s.turn).toMatchObject({ player: 'p2', number: 2, played: 0 });
  });

  it('a Shuffle gives cards new ids, so a rival cannot follow them', () => {
    let s = game();
    const home = s.homes.p1;
    home.discard.push(...home.reserve.splice(0), ...home.hand.splice(1));
    const before = new Set(home.discard);
    s = ok(s, 'p1', { type: 'takeoff', card: home.hand[0], star: '21', end: 'strong' });
    s = ok(s, 'p1', { type: 'endTurn' });
    expect(s.homes.p1.hand).toHaveLength(5);
    expect(s.homes.p1.hand.some((u) => before.has(u))).toBe(false);
  });

  it('undo takes back a move of the Turn', () => {
    const s0 = game();
    const s1 = ok(s0, 'p1', { type: 'takeoff', card: s0.homes.p1.hand[0], star: '21', end: 'strong' });
    expect(s1.undo).toHaveLength(1);
    const s2 = ok(s1, 'p1', { type: 'undo' });
    expect({ ...s2, redo: [] }).toEqual(s0);
    expect(err(s2, 'p1', { type: 'undo' })).toMatch(/nothing to undo/);
  });

  it('redo takes again an undone move, a new move drops it', () => {
    const s0 = game();
    const s1 = ok(s0, 'p1', { type: 'takeoff', card: s0.homes.p1.hand[0], star: '21', end: 'strong' });
    const s2 = ok(s1, 'p1', { type: 'undo' });
    expect(s2.redo).toHaveLength(1);
    expect(err(s2, 'p2', { type: 'redo' })).toMatch(/nothing to redo/);
    expect(ok(s2, 'p1', { type: 'redo' })).toEqual(s1);
    const ship = s0.homes.p1.hand.slice(1).find((u) => !s0.cards[u].def.startsWith('Tool'))!;
    const s3 = ok(s2, 'p1', { type: 'takeoff', card: ship, star: '21', end: 'strong' });
    expect(s3.redo).toHaveLength(0);
    expect(err(s3, 'p1', { type: 'redo' })).toMatch(/nothing to redo/);
  });
});

/** Ann (p1, home 21) with an empty Hand, cards to be put by the test */
/** A game with empty Hands and no Energy, so a test counts what it puts there */
function duel(): State {
  const s = game();
  clearHands(s);
  for (const h of Object.values(s.homes)) h.energy = 0;
  return s;
}

describe('Explore', () => {
  it('draws 2 Tiles for a Hidden Space, the explorer picks one to lay, its Price is the Cost', () => {
    let s = duel();
    const hero = toHand(s, 'p1', 'Hero 2M');
    const ship = toHand(s, 'p1', 'Ship 2M');
    const more = toHand(s, 'p1', 'Ship 4M');
    const space = spaceAt(s, '21', 1)!;
    // a dear Tile on the Space, cheap ones on all the others
    for (const sp of Object.values(s.spaces)) if (!sp.revealed) Object.assign(sp, { type: 'normal', length: 3, cost: 1 });
    Object.assign(s.spaces[space], { length: 1, cost: 3 });
    const explore = action({
      kind: 'explore',
      starter: hero,
      starterUse: 'secondary',
      source: '21',
      destination: space,
      target: { kind: 'tile', id: space },
      participants: [{ card: ship, use: 'primary', end: 'strong' }],
    });
    s = ok(s, 'p1', explore);
    expect(s.pending).toMatchObject({ kind: 'tile', player: 'p1', offer: [{ length: 1, cost: 3 }, { length: 3, cost: 1 }] });
    // only the explorer sees them, the game waits for the pick
    expect(viewFor(s, 'p2').pending).toMatchObject({ kind: 'tile', offer: [] });
    expect(err(s, 'p1', { type: 'endTurn' })).toMatch(/pick a Tile/);
    expect(err(s, 'p1', { type: 'pickTile', lay: 'Space1r' })).toMatch(/costs 3 M power/);
    expect(err(s, 'p1', { type: 'pickTile', lay: 'Space2r' })).toMatch(/lay one of the Tiles drawn: Space1r or Space3r/);
    // knowing the Cost, the explorer commits more cards, the declared ones stay, see [[Explore]] 7
    const decl = (explore as { action: ActionDecl }).action;
    // the explorer's view sees the Hidden Space masked: the Space's own Tile picked still costs its Price
    const lay = (l: string): ActionDecl => ({ ...decl, target: { kind: 'tile', id: space, lay: l } });
    expect(actionNeed(viewFor(s, 'p1'), 'p1', lay('Space1r'))).toEqual({ klass: 'M', cost: 3 });
    expect(actionNeed(viewFor(s, 'p1'), 'p1', lay('Space3r'))).toEqual({ klass: 'M', cost: 1 });
    const added = { ...decl, participants: [...decl.participants, { card: more, use: 'primary' as const, end: 'strong' as const }] };
    const dear = ok(s, 'p1', { type: 'pickTile', lay: 'Space1r', action: added });
    expect(dear.spaces[space]).toMatchObject({ revealed: true, length: 1, cost: 3 });
    expect(dear.homes.p1.discard).toEqual(expect.arrayContaining([hero, ship, more]));
    expect(err(s, 'p1', { type: 'pickTile', lay: 'Space1r', action: { ...added, participants: [added.participants[1]] } })).toMatch(/committed card stays/);
    expect(err(s, 'p1', { type: 'pickTile', lay: 'Space1r', action: { ...added, source: '12' } })).toMatch(/declared Explore stays/);
    // a failed Explore lays none, its participants Deplete, see [[SpaceBag]] 3
    const failed = ok(s, 'p1', { type: 'pickTile', lay: 'none' });
    expect(failed.spaces[space].revealed).toBe(false);
    expect(failed.homes.p1.discard).toEqual(expect.arrayContaining([hero, ship]));
    s = ok(s, 'p1', { type: 'pickTile', lay: 'Space3r' });
    // the revealed Sector wakes the Galaxy: the rival places the card drawn, see [[Galaxy]] 5.2
    expect(s.pending).toMatchObject({ kind: 'galaxy', player: 'p2' });
    expect(s.spaces[space]).toMatchObject({ revealed: true, length: 3, cost: 1 });
    expect(s.log.at(-1)!.text).toBe(`Explore: ${tileFrom(s, space, '21')} => Space3r << 1m`);
    // the other went back into the bag
    expect(Object.values(s.spaces).filter((sp) => !sp.revealed && sp.cost === 3)).toHaveLength(1);
    expect(s.homes.p1.discard).toEqual(expect.arrayContaining([hero, ship]));
    expect(s.turn.played).toBe(1);
  });

  it('Explore reveals a Sector, never a Star: Stars are open tiles', () => {
    const s = duel();
    revealBetween(s, '21', [1]);
    const scout = toSlot(s, 'p1', 'Ship 2S', '21');
    const starter = toHand(s, 'p1', 'Ship 1S');
    const explore = action({ kind: 'explore', starter, source: '21', destination: '12', target: { kind: 'tile', id: '12' }, participants: [{ card: scout }] });
    expect(err(s, 'p1', explore)).toMatch(/Explore reveals a Sector: a Star is an open tile/);
  });
});

describe('Move', () => {
  function open(s: State) {
    revealBetween(s, '21', [1]);
  }

  it('a Tool alone offers only a Move, as its Cargo, and a Landing, and a Ship must carry it', () => {
    let s = duel();
    open(s);
    const tool = toSlot(s, 'p1', 'Tool 1S', '21');
    const inHand = toHand(s, 'p1', 'Tool 1P');
    expect(offeredActions(s, 'p1', [{ card: tool }])).toEqual(['move', 'landing']);
    expect(offeredActions(s, 'p1', [{ card: inHand, end: 'strong' }])).toEqual([]);
    expect(offeredActions(s, 'p1', [{ card: tool, end: 'strong' }, { card: inHand, end: 'strong' }])).toEqual(['move', 'landing']);
    // a Tool carries nothing: Capacity 0, see [[Card]]
    expect(capacityOf(s.cards[tool])).toBe(0);
    expect(capacityOf(s.cards[inHand])).toBe(0);
    const starter = toHand(s, 'p1', 'Ship 1C');
    const alone = action({ kind: 'move', starter, source: '21', destination: '12', cargo: [tool] });
    expect(err(s, 'p1', alone)).toMatch(/select a Ship in the source to carry the Cargo/);
    const freighter = toSlot(s, 'p1', 'Ship 2P', '21');
    s = ok(s, 'p1', action({ kind: 'move', starter, source: '21', destination: '12', participants: [{ card: freighter }], cargo: [tool] }));
    // the Cargo goes first: after the Ship it would overlap it
    const at = (uid: string) => (locate(s, uid) as { index: number }).index;
    expect(locate(s, tool)).toMatchObject({ zone: 'slot', star: '12', row: 'units' });
    expect(at(tool)).toBeLessThan(at(freighter));
    expect(isOverlapped(s, freighter)).toBe(false);
  });

  it('a Hidden Ship takes off with no Tool, it carries as a Hero', () => {
    const s = game();
    clearHands(s);
    toSlot(s, 'p1', 'Hero 4M', '21'); // strong: Stealth for the Hidden End
    const tool = toHand(s, 'p1', 'Tool 1M');
    const ship = toHand(s, 'p1', 'Ship 2M');
    const cargo = { card: tool, end: 'strong' as const };
    expect(err(s, 'p1', { type: 'takeoff', card: ship, star: '21', end: 'strong', hidden: true, cargo })).toMatch(/carries as a Hero: no Tool/);
    expect(apply(s, 'p1', { type: 'takeoff', card: ship, star: '21', end: 'strong', hidden: true }).ok).toBe(true);
  });

  it('any face-up Ship carries a Tool in a Move, a Hidden card carries as a Hero', () => {
    const s = duel();
    open(s);
    const tool = toSlot(s, 'p1', 'Tool 1S', '21');
    const warship = toSlot(s, 'p1', 'Ship 2M', '21');
    const starter = toHand(s, 'p1', 'Ship 1C');
    ok(s, 'p1', action({ kind: 'move', starter, source: '21', destination: '12', participants: [{ card: warship }], cargo: [tool] }));
    // a Hidden Ship moves with Range 1, a Hand card adds the rest, but it carries nothing, see [[Hidden]] 3.2
    s.cards[warship].face = 'hidden';
    const tug = toHand(s, 'p1', 'Ship 1M');
    const tugged = [{ card: warship }, { card: tug, end: 'strong' as const, use: 'range' as const }];
    expect(err(s, 'p1', action({ kind: 'move', starter, source: '21', destination: '12', participants: tugged, cargo: [tool] }))).toMatch(/no Ship in the group carries Tool 1S/);
    s.stars['21'].goods = 1;
    toSlot(s, 'p1', 'Base 2P', '12');
    expect(err(s, 'p1', action({ kind: 'move', starter, source: '21', destination: '12', participants: tugged, goods: 1 }))).toMatch(/only a face-up Ship carries Goods/);
    // its Capacity 1 adds to a Group a face-up Ship carries in
    const freighter = toSlot(s, 'p1', 'Ship 1P', '21');
    ok(s, 'p1', action({ kind: 'move', starter, source: '21', destination: '12', participants: [{ card: freighter }, ...tugged], cargo: [tool], goods: 1 }));
  });

  it('any Ship carries the Goods of an own Star to another, within the Capacity and the Star Capacity', () => {
    let s = duel();
    open(s);
    const warship = toSlot(s, 'p1', 'Ship 2M', '21');
    const starter = toHand(s, 'p1', 'Ship 1C');
    const move = (goods: number, more: Partial<ActionDecl> = {}) => action({ kind: 'move', starter, source: '21', destination: '12', participants: [{ card: warship }], goods, ...more });
    s.stars['21'].goods = 3;
    expect(err(s, 'p1', move(1))).toMatch(/S12 has room for 0 Goods, not 1/);
    toSlot(s, 'p1', 'Base 2P', '12');
    expect(err(s, 'p1', move(3))).toMatch(/cargo Size 3 is over the group Capacity 2/);
    expect(err(s, 'p1', move(2, { destination: '21' }))).toMatch(/Goods are carried to another Star/);
    expect(err(s, 'p1', action({ kind: 'move', starter, source: '21', destination: '12', goods: 1 }))).toMatch(/select the cards that move/);
    s.stars['21'].goods = 1;
    expect(err(s, 'p1', move(2))).toMatch(/not enough Goods at S21 to carry: 2 of 1/);
    s.stars['21'].goods = 3;
    // a Capacity boost by a Goods of the Source carries one more, the rest arrive
    const boosted = move(2, { participants: [{ card: warship, boost: goods(1, '21', 'capacity') }] });
    expect(err(s, 'p1', move(3, { participants: [{ card: warship, boost: goods(1, '21', 'capacity') }] }))).toMatch(/not enough Goods at S21 to carry: 3 of 2/);
    const plain = ok(s, 'p1', move(2));
    expect([plain.stars['21'].goods, plain.stars['12'].goods]).toEqual([1, 2]);
    expect(plain.log.at(-1)!.text).toBe('Move: S2m@S21u1 -> S2m@S12u1 via S21o1, 2g@S21 -> S12 << 2r2l');
    s = ok(s, 'p1', boosted);
    expect(s.stars['21'].goods).toBeUndefined();
    expect(s.stars['12'].goods).toBe(2);
    expect(s.log.at(-1)!.text).toMatch(/, 2g@S21 -> S12 << /);
  });

  it('moves a group within Range with cargo carried by the right Ship', () => {
    let s = duel();
    open(s);
    const ship = toSlot(s, 'p1', 'Ship 2M', '21');
    const starter = toHand(s, 'p1', 'Ship 1C');
    const base = uid(s, 'p1', 'Base 2P');
    const move = action({ kind: 'move', starter, source: '21', destination: '12', participants: [{ card: ship }], cargo: [base] });
    expect(err(s, 'p1', move)).toMatch(/no Ship in the group carries Base 2P/);

    s.cards[ship].end = 'strong';
    const freighter = toSlot(s, 'p1', 'Ship 2P', '21');
    const move2 = action({ kind: 'move', starter, source: '21', destination: '12', participants: [{ card: freighter }], cargo: [base] });
    expect(err(s, 'p1', move2)).toMatch(/cargo Size 3 is over the group Capacity 2/);
    const hero = toSlot(s, 'p1', 'Hero 2M', '21');
    if (move2.type === 'action') move2.action.participants.push({ card: hero });
    s = ok(s, 'p1', move2);
    expect(s.stars['12'].units.filter(Boolean)).toEqual([freighter, hero]);
    expect(s.stars['12'].structures[0]).toBe(base);
    expect(controller(s, '12')).toBe('p1');
    // movers and cargo don't deplete, the starter does
    expect(s.cards[freighter].face).toBe('front');
    expect(locate(s, starter)).toEqual({ zone: 'discard', player: 'p1' });
  });

  it('a rival Military Actor pins: the route can end there, not pass', () => {
    let s = duel();
    for (const sp of Object.values(s.spaces)) sp.revealed = true;
    toSlot(s, 'p2', 'Ship 2M', '12');
    const ship = toSlot(s, 'p1', 'Hero 2S', '21');
    s.homes.p1.factory[1].cards = s.homes.p1.factory[1].cards.filter((u) => u !== ship);
    const starter = toHand(s, 'p1', 'Ship 1C');
    s.cards[ship].end = 'strong';
    // 21 -> 12 -> 01: 4 by 12, Range 2 + Ship 1C... the only route passes 12
    const far = action({ kind: 'move', starter, starterUse: 'range', source: '21', destination: '01', participants: [{ card: ship }] });
    expect(err(s, 'p1', far)).toMatch(/can't reach 01/);
    s = ok(s, 'p1', action({ kind: 'move', starter, source: '21', destination: '12', participants: [{ card: ship }] }));
    expect(locate(s, ship)).toMatchObject({ star: '12' });
  });
});

describe('Research, Create, Upgrade', () => {
  it('researches a Laboratory card to the Factory, the player shows its Prerequisites', () => {
    let s = duel();
    const starter = toHand(s, 'p1', 'Ship 1S');
    const sci = toHand(s, 'p1', 'Ship 2S');
    const cul = toHand(s, 'p1', 'Ship 2C');
    const base = uid(s, 'p1', 'Base 2P');
    const colony = uid(s, 'p1', 'Colony 2C');
    const sage = toSlot(s, 'p1', 'Hero 2S', '21');
    // the Reserve shows as well: out of the way into a Laboratory pile
    s.homes.p1.laboratory[3].cards.unshift(...s.homes.p1.reserve.splice(0));
    put(s, 'p1', 'Ship 4M', { zone: 'laboratory', player: 'p1', pile: 0 });
    s.homes.p1.energy = 3;
    const decl = action({
      kind: 'research',
      starter,
      source: '21',
      destination: '21',
      research: { pile: 0, toFactory: 2 },
      starterBoost: energy(1),
      participants: [
        { card: sci, use: 'primary', end: 'strong', boost: energy(1) },
        { card: cul, use: 'primary', end: 'strong' },
        { card: base },
        { card: colony },
        { card: sage },
      ],
    });
    expect(err(s, 'p1', decl)).toMatch(/Ship 4M needs \*2m \*1c: a separate card for each to show/);
    // a card in Hand shows without taking part: it stays in Hand
    const mil = toHand(s, 'p1', 'Ship 2M');
    s = ok(s, 'p1', decl);
    expect(s.homes.p1.hand).toContain(mil);
    // the known card first: the Colony on the Field, then the Hand card
    expect(s.log.at(-1)!.lines).toContain('Shown: S2m@Hand:*2m,C2c@S21w:*1c');
    const ship4m = uid(s, 'p1', 'Ship 4M');
    // on the Factory pile of the player's choice, see [[Research]] 2.1
    expect(locate(s, ship4m)).toEqual({ zone: 'factory', player: 'p1', pile: 2 });
    // direct Structures deplete to the weak End
    expect(s.cards[base].end).toBe('weak');
    expect(s.cards[colony].end).toBe('weak');
  });

  it('one Research moves several cards in order, each paid: a pile move brings a card to the top for the Factory', () => {
    let s = duel();
    const lab = s.homes.p1.laboratory;
    lab[0].cards = [];
    const base = put(s, 'p1', 'Base 2M', { zone: 'laboratory', player: 'p1', pile: 0 });
    const ship = put(s, 'p1', 'Ship 2M', { zone: 'laboratory', player: 'p1', pile: 0 });
    const sage = toSlot(s, 'p1', 'Hero 2S', '21');
    const decl = (research: ActionDecl['research'], more: { card: string }[] = []) =>
      action({
        kind: 'research',
        starter: toHand(s, 'p1', 'Ship 1S'),
        source: '21',
        destination: '21',
        research,
        participants: [{ card: toHand(s, 'p1', 'Ship 2S'), use: 'primary', end: 'strong' }, ...more],
      });
    // 1 for the pile move, 3 for the Base to the Factory
    const both = { pile: 0, toLab: 1, then: [{ pile: 0, toFactory: 1 }] };
    expect(err(s, 'p1', decl(both))).toMatch(/Research costs 4 S power, the participants give 2/);
    // the Notation reads it: each card at its pile as the moves before left it
    const text = 'Research at Shipyard: S2m@Lab1 -> Lab2, B2m@Lab1 -> Fac2 << 4s\n    Hand[S1s:1s + S2s:1s] + H2s@S21u1:2s = 4s';
    expect(readMove(s, 'p1', text)).toMatchObject({ type: 'action', action: { research: both } });
    s = ok(s, 'p1', decl(both, [{ card: sage }]));
    expect(locate(s, ship)).toEqual({ zone: 'laboratory', player: 'p1', pile: 1 });
    expect(locate(s, base)).toEqual({ zone: 'factory', player: 'p1', pile: 1 });
    expect(s.log.at(-1)!.text).toBe('Research at Shipyard: S2m@Lab1 -> Lab2, B2m@Lab1 -> Fac2 << 4s');
  });

  it('settles a Ship into a Colony from the Factory in its Star, no Hub, the Ship goes to the Factory', () => {
    let s = duel();
    const ship = toSlot(s, 'p1', 'Ship 2C', '12');
    const starter = toHand(s, 'p1', 'Ship 1C');
    s.homes.p1.energy = 1;
    expect(offeredActions(s, 'p1', [{ card: ship }])).not.toContain('create');
    const settle = (piles: number[]) =>
      action({ kind: 'create', starter, source: '12', destination: '12', participants: [{ card: ship }], create: { piles, settler: ship, settlerTo: 2 }, starterBoost: energy(1) });
    // no Structure goes into a Wild Star, see [[Wild]] 4
    put(s, 'p1', 'Colony 2M', { zone: 'factory', player: 'p1', pile: 3 });
    expect(err(s, 'p1', settle([3]))).toMatch(/12 is Wild: conquer it/);
    conquer(s, '12');
    expect(offeredActions(s, 'p1', [{ card: ship }])).toContain('create');
    put(s, 'p1', 'Ship 4M', { zone: 'factory', player: 'p1', pile: 0 });
    expect(err(s, 'p1', settle([0]))).toMatch(/Settle creates a Colony or a Base/);
    s = ok(s, 'p1', settle([3]));
    const colony = uid(s, 'p1', 'Colony 2M');
    expect(locate(s, colony)).toMatchObject({ zone: 'slot', star: '12', row: 'structures' });
    // on the Factory pile of the player's choice, see [[Settle]] 3
    expect(s.homes.p1.factory[2].cards.at(-1)).toBe(ship);
    expect(s.homes.p1.discard).toContain(starter);
  });

  it('settles a Ship into a Base in its own Class: Production pays, Culture and Science do not', () => {
    let s = duel();
    conquer(s, '12');
    const ship = toSlot(s, 'p1', 'Ship 4P', '12');
    put(s, 'p1', 'Base 2M', { zone: 'factory', player: 'p1', pile: 0 });
    const settle = (starter: string) =>
      action({ kind: 'create', starter, source: '12', destination: '12', participants: [{ card: ship }], create: { piles: [0], settler: ship } });
    expect(err(s, 'p1', settle(toHand(s, 'p1', 'Ship 1C')))).toMatch(/Settle costs 3 P power, the participants give 2/);
    // Science pays only through a Science Hub or Technology, see [[Class]] 6
    expect(err(s, 'p1', settle(toHand(s, 'p1', 'Ship 1S')))).toMatch(/Settle costs 3 P power, the participants give 2/);
    s = ok(s, 'p1', settle(toHand(s, 'p1', 'Ship 1P')));
    expect(locate(s, uid(s, 'p1', 'Base 2M'))).toMatchObject({ zone: 'slot', star: '12', row: 'structures' });
    expect(s.homes.p1.factory[0].cards.at(-1)).toBe(ship);
  });

  it('creates a Colony at the Academy, a Social card only from Level 1', () => {
    let s = duel();
    const starter = toHand(s, 'p1', 'Ship 1C');
    const academy = uid(s, 'p1', 'Colony 2C');
    const create = (pile: number) =>
      action({ kind: 'create', starter, source: '21', destination: '21', participants: [{ card: academy }], create: { piles: [pile] } });
    put(s, 'p1', 'Colony 4M', { zone: 'factory', player: 'p1', pile: 1 });
    put(s, 'p1', 'Colony 2M', { zone: 'factory', player: 'p1', pile: 3 });
    expect(err(s, 'p1', create(1))).toMatch(/Colony 4M comes only by Upgrade/);
    const into = (destination: string) =>
      action({ kind: 'create', starter, source: '21', destination, participants: [{ card: academy }], create: { piles: [3] } });
    // a Structure goes only into a Star with a World, active for the player, see [[Wild]] 4, [[Create]] 6.2
    expect(err(s, 'p1', into('12'))).toMatch(/12 is Wild: conquer it/);
    conquer(s, '12');
    expect(err(s, 'p1', into('12'))).toMatch(/12 is not active for you/);
    s = ok(s, 'p1', create(3));
    const colony = uid(s, 'p1', 'Colony 2M');
    expect(locate(s, colony)).toEqual({ zone: 'slot', star: '21', row: 'structures', index: 0 });
    expect(s.cards[colony]).toMatchObject({ face: 'front', end: 'strong' });
  });

  it('upgrades a Hero on the Field with Upgrade and the Academy, never in Discard', () => {
    let s = duel();
    const old = put(s, 'p1', 'Hero 2P', { zone: 'discard', player: 'p1' });
    const starter = toHand(s, 'p1', 'Hero 2M');
    const academy = uid(s, 'p1', 'Colony 2C');
    put(s, 'p1', 'Hero 4S', { zone: 'factory', player: 'p1', pile: 1 });
    const upgrade = action({
      kind: 'upgrade',
      starter,
      starterEnd: 'weak',
      starterUse: 'secondary',
      source: '21',
      destination: '21',
      participants: [{ card: academy }],
      upgrade: { old, pile: 1, oldTo: 1 },
    });
    // only a card on the Field, see [[Upgrade]] 3
    expect(err(s, 'p1', upgrade)).toMatch(/Upgrade replaces a card on the Field/);
    toSlot(s, 'p1', 'Hero 2P', '21', 0);
    s.cards[old].face = 'damaged';
    expect(err(s, 'p1', upgrade)).toMatch(/a Damaged or Hidden card is not upgraded/);
    s.cards[old].face = 'front';
    s = ok(s, 'p1', upgrade);
    const hero4s = uid(s, 'p1', 'Hero 4S');
    // the record: outcome and requirements, the Participants with what they give, the Depletes as they were
    expect(entryLines(s, s.log.at(-1)!)).toEqual([
      '1.1 A Upgrade at Academy: H2p@S21u1 => H4s, H2p -> Fac2 << 2c',
      '    H1c@Hand:Upgrade + C2c@S21w:Academy+2c = 2c; H1c->Discard, C2c=>C1c',
    ]);
    expect(locate(s, hero4s)).toEqual({ zone: 'slot', star: '21', row: 'units', index: 0 });
    expect(s.homes.p1.discard).toContain(starter);
    expect(locate(s, old)).toEqual({ zone: 'factory', player: 'p1', pile: 1 });
  });
});

describe('Starter', () => {
  it('a ready Field card with Starter starts an action from its Star and depletes', () => {
    let s = duel();
    const base = toSlot(s, 'p1', 'Base 2C', '21');
    const colony = uid(s, 'p1', 'Colony 2C');
    const manage = (source: string) =>
      action({ kind: 'manage', starter: base, source, destination: '21', manage: [{ op: 'rotate', card: colony }] });
    toSlot(s, 'p1', 'Ship 1M', '12');
    expect(err(s, 'p1', manage('12'))).toMatch(/source is its own Star/);
    s = ok(s, 'p1', manage('21'));
    expect(s.cards[colony].end).toBe('weak');
    expect(s.cards[base].end).toBe('weak');
    expect(err(s, 'p1', manage('21'))).toMatch(/ready Field card with Starter/);
  });
});

describe('Disrupt', () => {
  it('a shown Ship makes the rival discard a card of own choice, the Turn waits for it', () => {
    let s = duel();
    const ship = toHand(s, 'p1', 'Ship 4M'); // strong: Disrupt
    const keep = toHand(s, 'p2', 'Ship 1M');
    const lose = toHand(s, 'p2', 'Hero 2M');
    expect(err(s, 'p1', { type: 'immediate', tech: 'Disrupt', card: ship, end: 'weak' })).toMatch(/can't be shown for Disrupt/);
    s = ok(s, 'p1', { type: 'immediate', tech: 'Disrupt', card: ship, end: 'strong' });
    expect(locate(s, ship)).toEqual({ zone: 'discard', player: 'p1' });
    expect(s.turn.played).toBe(1);
    expect(s.pending).toEqual({ kind: 'discard', player: 'p2', by: 'p1', play: 1 });
    expect(s.log.at(-1)!.text).toBe('Disrupt: S4m@Hand -> Discard');
    expect(actingPlayer(s)).toBe('p2');
    expect(err(s, 'p1', { type: 'endTurn' })).toMatch(/waiting for Bob to discard/);
    expect(err(s, 'p1', { type: 'undo' })).toMatch(/waiting for Bob/);
    expect(err(s, 'p2', { type: 'discard', card: ship })).toMatch(/from your Hand/);
    s = ok(s, 'p2', { type: 'discard', card: lose });
    // the answer takes the number of the Disrupt
    expect(entryLines(s, s.log.at(-1)!)).toEqual(['1.1 B Discard: H2m@Hand -> Discard']);
    expect(s.pending).toBeNull();
    expect(s.homes.p2.hand).toEqual([keep]);
    expect(locate(s, lose)).toEqual({ zone: 'discard', player: 'p2' });
    expect(err(s, 'p2', { type: 'discard', card: keep })).toMatch(/nothing to discard/);
    ok(s, 'p1', { type: 'endTurn' });
  });

  it('a Field card Depletes when shown, an empty rival Hand loses nothing', () => {
    let s = duel();
    const ship = toSlot(s, 'p1', 'Ship 4M', '21');
    s = ok(s, 'p1', { type: 'immediate', tech: 'Disrupt', card: ship });
    expect(locate(s, ship)).toEqual({ zone: 'discard', player: 'p1' });
    expect(s.pending).toBeNull();
    expect(s.log.at(-1)).toMatchObject({ text: 'Disrupt: S4m@S21u1 -> Discard', lines: ['B has no card in Hand'] });
  });

  it('works at own move in a Combat, the cards committed to it are not discarded', () => {
    let s = duel();
    revealBetween(s, '21', [1]);
    const ship = toSlot(s, 'p1', 'Ship 2M', '21');
    toSlot(s, 'p2', 'Ship 2S', '12');
    const starter = toHand(s, 'p1', 'Ship 1M');
    const disrupter = toHand(s, 'p1', 'Ship 4M');
    const committed = toHand(s, 'p2', 'Hero 2M');
    const other = toHand(s, 'p2', 'Ship 1M');
    s = ok(s, 'p1', action({ kind: 'attack', starter, source: '21', destination: '12', participants: [{ card: ship }] }));
    expect(err(s, 'p1', { type: 'immediate', tech: 'Disrupt', card: disrupter, end: 'strong' })).toMatch(/at your move in a Combat/);
    s = ok(s, 'p2', { type: 'combatAdd', card: committed, end: 'strong', use: 'primary' });
    s = ok(s, 'p1', { type: 'immediate', tech: 'Disrupt', card: disrupter, end: 'strong' });
    expect(discardable(s, 'p2')).toEqual([other]);
    expect(err(s, 'p2', { type: 'discard', card: committed })).toMatch(/from your Hand/);
    s = ok(s, 'p2', { type: 'discard', card: other });
    expect(s.combat!.toAct).toBe('p1');
  });
});

describe('offered actions', () => {
  it('offers the actions the picked cards provide for together', () => {
    const s = duel();
    const ship = toHand(s, 'p1', 'Ship 1S');
    expect(offeredActions(s, 'p1', [{ card: ship }])).toEqual(['move', 'research', 'manage']);
    expect(offeredActions(s, 'p1', [{ card: ship, end: 'weak' }])).toEqual(['move']);
    const yard = uid(s, 'p1', 'Base 2P');
    expect(offeredActions(s, 'p1', [{ card: yard }])).toEqual(['manage', 'create']);
    const hero = toHand(s, 'p1', 'Hero 2C');
    expect(offeredActions(s, 'p1', [{ card: hero }, { card: yard }])).toEqual(['move', 'manage', 'create', 'recover']);
    expect(offeredActions(s, 'p2', [{ card: hero }])).toEqual([]);
  });
});

describe('Combat', () => {
  function front(): { s: State; ship: string; defender: string; starter: string; hero: string } {
    const s = duel();
    revealBetween(s, '21', [1]);
    const ship = toSlot(s, 'p1', 'Ship 2M', '21');
    const defender = toSlot(s, 'p2', 'Ship 2S', '12');
    const starter = toHand(s, 'p1', 'Ship 1M');
    const hero = toHand(s, 'p1', 'Hero 2M');
    return { s, ship, defender, starter, hero };
  }

  it('alternates add or pass, reveals at resolution, a Rout: the winner loses nothing, keeps the loser Damaged, moves in', () => {
    const f = front();
    let s = ok(
      f.s,
      'p1',
      action({
        kind: 'attack',
        starter: f.starter,
        source: '21',
        destination: '12',
        participants: [{ card: f.ship }, { card: f.hero, use: 'primary', end: 'strong' }],
      }),
    );
    expect(s.combat).toMatchObject({ toAct: 'p2', phase: 'commit' });
    // a Hand card joins face up, see [[Stealth]] Note 2
    const bobSees = viewFor(s, 'p2');
    expect(s.combat!.entries.some((e) => e.secret)).toBe(false);
    expect(bobSees.cards[f.hero].def).toBe('Hero 2M');
    // the starter is played openly
    expect(bobSees.cards[f.starter].def).toBe('Ship 1M');
    expect(err(s, 'p1', { type: 'combatPass' })).toMatch(/not your move/);
    s = ok(s, 'p2', { type: 'combatPass' });
    s = ok(s, 'p1', { type: 'combatPass' });
    // a Science Ship defends with 1, see [[Defense]] 3; 4 is twice 1 and more: a Rout, see [[Combat]] 10
    expect(s.combat!.result).toEqual({ winner: 'p1', attack: 4, defense: 1, advantage: 3, rout: true, loss: 0 });
    expect(s.combat!.phase).toBe('destroy');
    expect(err(s, 'p1', { type: 'combatDestroy', cards: [f.ship] })).toMatch(/Destroy only the loser's cards/);
    s = ok(s, 'p1', { type: 'combatDestroy', cards: [] });
    expect(s.combat).toBeNull();
    // the loser's card stays Damaged in its place, see [[Combat]] 11
    expect(locate(s, f.defender)).toMatchObject({ zone: 'slot', star: '12' });
    expect(s.cards[f.defender].face).toBe('damaged');
    expect(locate(s, f.ship)).toMatchObject({ zone: 'slot', star: '12' });
    expect(controller(s, '12')).toBe('p1');
    expect(locate(s, f.hero)).toEqual({ zone: 'discard', player: 'p1' });
  });

  it('in a Rout the winner Destroys the loser\'s cards of its choice, the notation reads the choice', () => {
    const f = front();
    let s = ok(f.s, 'p1', action({ kind: 'attack', starter: f.starter, source: '21', destination: '12', participants: [{ card: f.ship }, { card: f.hero, use: 'primary', end: 'strong' }] }));
    s = ok(s, 'p2', { type: 'combatPass' });
    s = ok(s, 'p1', { type: 'combatPass' });
    expect(readMove(s, 'p1', 'destroys: B.S2s@S12u1')).toEqual({ type: 'combatDestroy', cards: [f.defender] });
    expect(readMove(s, 'p1', 'destroys: none')).toEqual({ type: 'combatDestroy', cards: [] });
    s = ok(s, 'p1', { type: 'combatDestroy', cards: [f.defender] });
    expect(locate(s, f.defender)).toEqual({ zone: 'factory', player: 'p2', pile: 0 });
    expect(locate(s, f.ship)).toMatchObject({ zone: 'slot', star: '12' });
    expect(s.log.at(-2)!.text).toBe('destroys: B.S2s');
    expect(s.log.at(-1)!.lines).toContain('Outcome: B.S2s -> B.Fac1');
  });

  it('a tie goes to the defender, it Damages own cards of Combat power at least its loss', () => {
    const f = front();
    let s = ok(f.s, 'p1', action({ kind: 'attack', starter: f.starter, starterUse: 'range', source: '21', destination: '12', participants: [{ card: f.ship }] }));
    s = ok(s, 'p2', { type: 'combatPass' });
    s = ok(s, 'p1', { type: 'combatPass' });
    expect(s.combat).toBeNull();
    // a wreck stays, see [[Combat]] 11
    const total = s.log.at(-1)!;
    // the loser's Supporters too: the starter from Hand goes Damaged into the target, see [[Combat]] 9.1, 11.3
    expect(entryLines(s, total)).toEqual(['1.1.2 A Total: 1m against 1d, B wins, Advantage 0', '      Outcome: S2m,B.S2s Damaged, S1m Damaged -> S12u2']);
    expect(s.cards[f.ship].face).toBe('damaged');
    expect(cardController(s, f.ship)).toBe('p1');
    expect(isActiveFor(s, f.ship, 'p1')).toBe(false);
  });
});

describe('Conquest, see [[Wild]] 3', () => {
  /** Ship 2M at home, a Space revealed toward the Wild S12, the World and Ancient decks set, top last */
  function wild(worlds: string[], ancients: number[]) {
    const s = duel();
    // the old conquest of a game without the Galaxy's Home, see [[EngineGaps]] 10
    delete s.homes.galaxy;
    revealBetween(s, '21', [1]);
    s.worldDeck = worlds;
    s.ancients = { deck: ancients, discard: [] };
    const ship = toSlot(s, 'p1', 'Ship 2M', '21');
    const starter = toHand(s, 'p1', 'Ship 1M');
    const hero = toHand(s, 'p1', 'Hero 2M');
    const attack = (a: Partial<ActionDecl> = {}) =>
      action({ kind: 'attack', starter, source: '21', destination: '12', participants: [{ card: ship }, { card: hero, use: 'primary', end: 'strong' }], ...a });
    return { s, ship, hero, attack };
  }

  it('draws a World the Tech level meets, as many Ancients as its Price defend, a win puts the World into the Star', () => {
    const f = wild(['World 2C', 'World 6S'], [3, 1, 1, 1]);
    let s = ok(f.s, 'p1', f.attack());
    // World 6S asks *4s, a Laboratory card shows nothing: it goes to the World discard, see [[TechLevel]] 4
    expect(s.worldDeck).toEqual([]);
    expect(s.worldDiscard).toEqual(['World 6S']);
    expect(s.combat).toMatchObject({ defender: 'galaxy', toAct: 'p1', conquest: { world: 'World 2C', ancients: [1, 1, 1] } });
    expect(s.combat!.entries.every((e) => e.side === 'p1')).toBe(true);
    const attack = s.log.at(-1)!;
    expect(attack.text).toMatch(/^Attack: .* -> S12\[A1,A1,A1\]/);
    expect(attack.lines).toContain('World: W6s->WorldDiscard, W2c');
    // the decks lie face down, the World discard face up, see [[EngineGaps]] 10
    expect(viewFor(s, 'p2').worldDeck).toEqual([]);
    expect(viewFor(s, 'p2').worldDiscard).toEqual(['World 6S']);
    expect(viewFor(s, 'p2').ancients!.deck).toEqual([0]);
    // the Ancients always pass: the Attacker's pass resolves
    s = ok(s, 'p1', { type: 'combatPass' });
    // the winner loses 3 − 1: it Damages own cards of Combat power 2 at least, see [[Combat]] 9.2
    expect(s.combat).toMatchObject({ phase: 'damage', toAct: 'p1', result: { loss: 2 } });
    expect(err(s, 'p1', { type: 'combatDamage', cards: [f.ship] })).toMatch(/Combat power 2 at least, not 1/);
    s = ok(s, 'p1', { type: 'combatDamage', cards: [f.hero] });
    expect(s.combat).toBeNull();
    const total = s.log.at(-1)!;
    expect(total.text).toBe('Total: 4m against 3d, A wins, Advantage 1');
    expect(total.lines!.join('\n')).toContain('H2m Damaged -> S12u');
    expect(entryNumber(total)).toBe('1.1.2');
    expect(total.lines!.join('\n')).toContain('W2c -> S12w, A1,A1,A1->AncientDiscard');
    expect(s.cards[s.stars['12'].world!]).toMatchObject({ def: 'World 2C', owner: 'galaxy' });
    expect(s.ancients).toEqual({ deck: [3], discard: [1, 1, 1] });
  });

  it('a lost conquest puts the World to the World discard, the Star stays Wild', () => {
    const f = wild(['World 6S', 'World 2C'], [3, 3, 3]);
    let s = ok(f.s, 'p1', f.attack());
    s = ok(s, 'p1', { type: 'combatPass' });
    expect(s.log.at(-1)!.text).toBe('Total: 4m against 9d, G wins, Advantage 5, Rout');
    expect(s.stars['12'].world).toBeNull();
    expect(s.worldDeck).toEqual(['World 6S']);
    expect(s.worldDiscard).toEqual(['World 2C']);
    expect(s.cards[f.ship].face).toBe('damaged');
    expect(s.log.at(-1)!.lines!.join('\n')).toContain('W2c->WorldDiscard, A3,A3,A3->AncientDiscard');
  });

  it('no World met: the Attack fails, its participants Deplete, no Combat', () => {
    const f = wild(['World 6S', 'World 6M'], [1, 1, 1]);
    const s = ok(f.s, 'p1', f.attack());
    expect(s.combat).toBeNull();
    // all go to the discard: the deck ran out with an empty discard, nothing to shuffle in
    expect(s.worldDeck).toEqual([]);
    expect(s.worldDiscard).toEqual(['World 6M', 'World 6S']);
    expect(s.log.at(-1)!.lines).toContain('World: W6m,W6s->WorldDiscard, none met');
    expect(locate(s, f.ship)).toEqual({ zone: 'discard', player: 'p1' });
  });

  it('the World deck runs out in a draw: the discard is shuffled into a new one once, the unmet ones of the draw lie aside', () => {
    const f = wild(['World 6S'], [1, 1, 1]);
    f.s.worldDiscard = ['World 2C'];
    const s = ok(f.s, 'p1', f.attack());
    expect(s.combat!.conquest!.world).toBe('World 2C');
    expect(s.worldDeck).toEqual([]);
    expect(s.worldDiscard).toEqual(['World 6S']);
    expect(s.log.at(-1)!.lines).toContain('World: W6s->WorldDiscard, W2c');
    // none met in the new deck either: no second shuffle, each World drawn once
    const g = wild(['World 6S'], [1, 1, 1]);
    g.s.worldDiscard = ['World 6M'];
    const t = ok(g.s, 'p1', g.attack());
    expect(t.combat).toBeNull();
    expect(t.worldDeck).toEqual([]);
    expect(t.worldDiscard).toEqual(['World 6S', 'World 6M']);
    expect(t.log.at(-1)!.lines).toContain('World: W6s,W6m->WorldDiscard, none met');
  });

  it('with rival cards in a Wild Star the Attacker chooses the rival or a conquest, the Ancients never join the rival', () => {
    const f = wild(['World 2C'], [1, 1, 1]);
    toSlot(f.s, 'p2', 'Ship 2S', '12');
    const rival = ok(f.s, 'p1', f.attack());
    expect(rival.combat).toMatchObject({ defender: 'p2', toAct: 'p2' });
    expect(rival.combat!.conquest).toBeUndefined();
    const conquest = ok(f.s, 'p1', f.attack({ conquest: true }));
    expect(conquest.combat).toMatchObject({ defender: 'galaxy', conquest: { world: 'World 2C' } });
    expect(conquest.combat!.entries.every((e) => e.side === 'p1')).toBe(true);
    expect(err(f.s, 'p1', f.attack({ destination: '21', conquest: true }))).toMatch(/21 is not Wild/);
  });
});

describe('Boost, see ADR 0003', () => {
  /** A Ship 2M on top of the Ship pile, a Create at the Shipyard of 21 costs 3 P */
  function yard() {
    const s = duel();
    put(s, 'p1', 'Ship 2M', { zone: 'factory', player: 'p1', pile: 0 });
    const starter = toHand(s, 'p1', 'Ship 1P');
    const base = uid(s, 'p1', 'Base 2P'); // Shipyard+1p
    const create = (a: Partial<ActionDecl> = {}) =>
      action({ kind: 'create', starter, source: '21', destination: '21', participants: [{ card: base }], create: { piles: [0] }, ...a });
    return { s, starter, base, create };
  }

  it('a participant boosts the Power it gives, of the Action Class, by up to its amount', () => {
    const { s, base, create } = yard();
    s.homes.p1.energy = 3;
    expect(err(s, 'p1', create())).toMatch(/Create costs 3 P power, the participants give 2/);
    expect(err(s, 'p1', create({ starterBoost: energy(2) }))).toMatch(/Ship 1P boosts P power by up to 1, not 2/);
    // Science doesn't pay a build at a Production Hub, nor boosts it, see [[Class]] 6
    const sci = toHand(s, 'p1', 'Ship 1S');
    const withSci = (boost?: Boost) => create({ participants: [{ card: base }, { card: sci, use: 'primary', end: 'strong', boost }] });
    expect(err(s, 'p1', withSci())).toMatch(/Create costs 3 P power, the participants give 2/);
    expect(err(s, 'p1', withSci(energy(1)))).toMatch(/Ship 1S gives no P power to this P Action/);
    expect(err(s, 'p1', create({ starterBoost: energy(1, 'capacity') }))).toMatch(/only a Move carries Cargo/);
    const after = ok(s, 'p1', create({ starterBoost: energy(1) }));
    expect(after.homes.p1.energy).toBe(2);
    expect(after.log.at(-1)!.lines![0]).toBe('S1p@Hand:1p+e1p + B2p@S21s5:Shipyard+1p = 3p; S1p->Discard, B2p=>B1p');
  });

  it('the action panel reads what a card can still boost and what the Action costs', () => {
    const { s, starter, base, create } = yard();
    const decl = (a: Partial<ActionDecl> = {}) => (create(a) as { action: ActionDecl }).action;
    const room = boostRoom(s, 'p1', decl({ starterBoost: energy(1) }), starter);
    expect(room.power).toBe(0);
    expect(room.capacity).toMatch(/only a Move carries Cargo/);
    expect(boostRoom(s, 'p1', decl(), base).power).toBe(1);
    expect(actionNeed(s, 'p1', decl())).toEqual({ klass: 'P', cost: 3 });
    // enough Power: the cost still shows
    s.homes.p1.energy = 1;
    expect(actionNeed(s, 'p1', decl({ starterBoost: energy(1) }))).toEqual({ klass: 'P', cost: 3 });
  });

  it('Goods pay at the Source or the Destination of a Star the player controls, the excess over the Star Capacity is lost', () => {
    const { s, create } = yard();
    s.stars['21'].goods = 6;
    s.stars['12'].goods = 1;
    expect(err(s, 'p1', create({ starterBoost: goods(1, '12') }))).toMatch(/the Goods of S12 don't pay this play: only Goods at S21/);
    expect(err(s, 'p1', create({ starterBoost: goods(2, '21') }))).toMatch(/by up to 1, not 2/);
    let after = ok(s, 'p1', create({ starterBoost: goods(1, '21') }));
    expect(after.log.at(-1)!.lines![0]).toBe('S1p@Hand:1p+g1p@S21 + B2p@S21s5:Shipyard+1p = 3p');
    // 3 left; the Base turned to its Weak End: Capacity 1 + 2 of the Academy
    expect(after.stars['21'].goods).toBe(3);
    // with Energy the Goods stay, the Depleted Base drops the Star Capacity to 3: three are lost, see [[Goods]] 6.2
    s.homes.p1.energy = 1;
    after = ok(s, 'p1', create({ starterBoost: energy(1) }));
    expect(after.stars['21'].goods).toBe(3);
  });

  it('a Range boost adds to the Group, a Capacity boost to the Cargo total of a Move', () => {
    let s = duel();
    revealBetween(s, '21', [1]);
    s.homes.p1.energy = 2;
    const scout = toSlot(s, 'p1', 'Ship 1M', '21'); // Range 1, the distance to 12 is 2
    const starter = toHand(s, 'p1', 'Ship 1C');
    const move = (boost?: Boost) => action({ kind: 'move', starter, source: '21', destination: '12', participants: [{ card: scout, boost }] });
    expect(err(s, 'p1', move())).toMatch(/can't reach 12/);
    expect(err(s, 'p1', move(energy(1)))).toMatch(/a Move needs no Power/);
    expect(err(s, 'p1', move(energy(2, 'range')))).toMatch(/boosts Range by up to 1, not 2/);
    s.stars['12'].goods = 1;
    expect(err(s, 'p1', move({ to: 'range', tokens: [{ n: 1, goods: '12' }] }))).toMatch(/S12 is not yours/);
    let after = ok(s, 'p1', move(energy(1, 'range')));
    expect(locate(after, scout)).toMatchObject({ star: '12' });
    expect(after.log.at(-1)!.lines![0]).toBe('S1c@Hand:1c + S1m@S21u1:1r1m+e1r = 2r1m1c; S1c->Discard');
    // the Base weighs 3, the freighter carries 2 and 1 more by a boost
    const freighter = toSlot(s, 'p1', 'Ship 2P', '21');
    const base = uid(s, 'p1', 'Base 2P');
    const carry = (boost?: Boost) =>
      action({ kind: 'move', starter, starterUse: 'range', source: '21', destination: '12', participants: [{ card: freighter, boost }], cargo: [base] });
    expect(err(s, 'p1', carry())).toMatch(/cargo Size 3 is over the group Capacity 2/);
    after = ok(s, 'p1', carry(energy(1, 'capacity')));
    expect(after.stars['12'].structures[0]).toBe(base);
    expect(after.homes.p1.energy).toBe(1);
  });

  it('a Plus pays nothing for taking part, see ADR 0004', () => {
    const s = duel();
    s.cards.hs = { uid: 'hs', def: 'Hyperstructure 6C', owner: 'p1', end: 'strong', face: 'front' };
    place(s, 'hs', { zone: 'slot', star: '21', row: 'structures', index: 1 });
    const colony = uid(s, 'p1', 'Colony 2C');
    const manage = (starter: string, a: Partial<ActionDecl> = {}) =>
      action({ kind: 'manage', starter, source: '21', destination: '21', participants: [{ card: 'hs' }], manage: [{ op: 'rotate', card: colony }], ...a });
    const cul = toHand(s, 'p1', 'Ship 1C');
    const after = ok(s, 'p1', manage(cul));
    expect(after.homes.p1.energy).toBe(0);
    expect(after.log.at(-1)!.lines![0]).toBe('S1c@Hand:1c + HS6c@S21s2:PlusHero = 1c; S1c->Discard, HS6c=>HS5c');
  });

  it('Takeoff carries Energy into Goods within the Star Capacity, a Capacity boost carries more', () => {
    let s = duel();
    const ship = toHand(s, 'p1', 'Ship 2P');
    s.homes.p1.energy = 4;
    const takeoff = (energy: number, boost?: Tokens[]): Move => ({ type: 'takeoff', card: ship, star: '21', end: 'strong', energy, ...(boost ? { boost } : {}) });
    expect(err(s, 'p1', takeoff(3))).toMatch(/Cargo 3 is over the Capacity 2: 3 Energy/);
    expect(err(s, 'p1', takeoff(2, [{ n: 3 }]))).toMatch(/boosts its Capacity by up to 2, not 3/);
    expect(err(s, 'p1', takeoff(4, [{ n: 1 }]))).toMatch(/not enough Energy to boost: 1 of 0/);
    s.stars['21'].goods = 2;
    // the Academy and the Base hold 4
    expect(err(s, 'p1', takeoff(3, [{ n: 1 }]))).toMatch(/S21 holds 4 Goods, not 5/);
    s.stars['21'].goods = 1;
    s = ok(s, 'p1', takeoff(3, [{ n: 1, goods: '21' }]));
    expect(s.stars['21'].goods).toBe(3);
    expect(s.homes.p1.energy).toBe(1);
    expect(s.log.at(-1)!.text).toBe('Takeoff: S2p:2l+g1l@S21 -> S21u1, 3e -> S21');
  });

  it('a Combat boost is up to the Combat power, a Hidden card up to 1, the Defender pays with Goods at the target', () => {
    let s = duel();
    revealBetween(s, '21', [1]);
    const ship = toSlot(s, 'p1', 'Ship 2M', '21');
    const spy = toSlot(s, 'p1', 'Hero 2M', '21');
    s.cards[spy].face = 'hidden';
    toSlot(s, 'p2', 'Ship 2S', '12');
    toSlot(s, 'p2', 'Base 2C', '12');
    s.stars['12'].goods = 1;
    s.homes.p1.energy = 2;
    const starter = toHand(s, 'p1', 'Ship 1M');
    const attack = (boost: Boost) => action({ kind: 'attack', starter, source: '21', destination: '12', participants: [{ card: ship }, { card: spy, boost }] });
    expect(err(s, 'p1', attack(energy(2)))).toMatch(/a hidden card boosts M power by up to 1, not 2/);
    s = ok(s, 'p1', attack(energy(1)));
    expect(s.combat!.entries.find((e) => e.card === spy)!.boost).toBe(1);
    // a non-Military card defends with 0 from Hand: it can't boost, see [[Defense]] 3
    const clerk = toHand(s, 'p2', 'Hero 2C');
    expect(err(s, 'p2', { type: 'combatAdd', card: clerk, end: 'strong', use: 'primary', goods: 1 })).toMatch(/boosts by up to its Combat power 0, not 1/);
    const guard = toHand(s, 'p2', 'Hero 2M');
    expect(err(s, 'p2', { type: 'combatAdd', card: guard, end: 'strong', use: 'primary', goods: 2 })).toMatch(/not enough Goods at S12: 2 of 1/);
    s = ok(s, 'p2', { type: 'combatAdd', card: guard, end: 'strong', use: 'primary', goods: 1 });
    expect(s.stars['12'].goods).toBeUndefined();
    expect(s.log.at(-1)!.text).toBe('adds: H2m@Hand:2d+g1d@S12');
    // a non-Military card attacks with 0: it can't boost
    const freighter = toHand(s, 'p1', 'Ship 1C');
    expect(err(s, 'p1', { type: 'combatAdd', card: freighter, end: 'strong', use: 'primary', boost: 1 })).toMatch(/boosts by up to its Combat power 0, not 1/);
  });

  it('a won Attack pays no Energy of its participants', () => {
    let s = duel();
    revealBetween(s, '21', [1]);
    s.cards.hs = { uid: 'hs', def: 'Hyperstructure 6C', owner: 'p1', end: 'strong', face: 'front' };
    place(s, 'hs', { zone: 'slot', star: '21', row: 'structures', index: 1 });
    const ship = toSlot(s, 'p1', 'Ship 2M', '21');
    toSlot(s, 'p2', 'Ship 2S', '12');
    const starter = toHand(s, 'p1', 'Ship 1M');
    s = ok(s, 'p1', action({ kind: 'attack', starter, source: '21', destination: '12', participants: [{ card: ship }, { card: 'hs' }] }));
    s = ok(s, 'p2', { type: 'combatPass' });
    s = ok(s, 'p1', { type: 'combatPass' });
    if (s.combat) s = ok(s, 'p1', { type: 'combatDestroy', cards: [] });
    expect(s.log.at(-1)!.text).toMatch(/A wins/);
    expect(s.homes.p1.energy).toBe(0);
  });

  it('reads the old boost of the played games: `+1e` after what a card gives', () => {
    const { s, starter } = yard();
    s.homes.p1.energy = 1;
    const move = readMove(s, 'p1', 'Create at Shipyard: S2m@Fac1 -> Discard << 3p\n    S1p@Hand:1p+1e + B2p@S21s5:Shipyard+1p = 3p');
    expect(move).toMatchObject({ type: 'action', action: { starter, starterBoost: energy(1) } });
  });
});

describe('view', () => {
  it('hides the rival Hand and every Reserve', () => {
    const s = game();
    const v = viewFor(s, 'p1');
    expect(v.homes.p1.hand).toEqual(s.homes.p1.hand);
    expect(v.homes.p2.hand.every((u) => v.cards[u].def === '?Unit')).toBe(true);
    expect(v.homes.p1.reserve.every((u) => u.startsWith('?'))).toBe(true);
    expect(s.homes.p2.hand.some((u) => v.cards[u])).toBe(false);
    expect(v.rng).toBe(0);
  });

  it('a Hidden card on the Field shows only its owner and Role', () => {
    const s = duel();
    const hero = toSlot(s, 'p2', 'Hero 4C', '00');
    s.cards[hero].face = 'hidden';
    expect(viewFor(s, 'p1').cards[hero]).toMatchObject({ def: '?Unit', owner: 'p2' });
    expect(viewFor(s, 'p2').cards[hero].def).toBe('Hero 4C');
  });
});

describe('goals', () => {
  it('a player who has no leader at the end of own Turn is over', () => {
    let s = duel();
    for (const c of Object.values(s.cards)) if (c.owner === 'p1' && c.def.startsWith('Hero')) s.homes.p1.factory[1].cards.includes(c.uid) || put(s, 'p1', c.def, { zone: 'factory', player: 'p1', pile: 1 });
    const card = toHand(s, 'p1', 'Ship 1M');
    s = ok(s, 'p1', { type: 'takeoff', card, star: '21', end: 'strong' });
    s = ok(s, 'p1', { type: 'endTurn' });
    expect(s.winner).toEqual({ players: ['p2'], path: 'military' });
  });

  it('every move is checked against the current state, nothing changes on a failure', () => {
    const s = game();
    const copy = structuredClone(s);
    expect(apply(s, 'p2', { type: 'endTurn' }).ok).toBe(false);
    expect(s).toEqual(copy);
  });
});

describe('more rules', () => {
  it('Recover flips an own Damaged card with Recover and the hub', () => {
    let s = duel();
    const ship = toSlot(s, 'p1', 'Ship 2M', '21');
    s.cards[ship].face = 'damaged';
    const starter = toHand(s, 'p1', 'Hero 2P'); // strong: Recover
    const yard = uid(s, 'p1', 'Base 2P'); // Shipyard, +1 P
    const decl = action({ kind: 'recover', starter, starterUse: 'secondary', source: '21', destination: '21', participants: [{ card: yard }], recover: { card: ship } });
    expect(err(s, 'p1', decl)).toMatch(/Recover costs 2 P power, the participants give 1/);
    const p = toHand(s, 'p1', 'Ship 1P');
    if (decl.type === 'action') decl.action.participants.push({ card: p, use: 'primary', end: 'strong' });
    s = ok(s, 'p1', decl);
    expect(s.cards[ship].face).toBe('front');
  });

  it('Recover of a rival wreck steals it: a Structure serves in place, an Actor goes to the Discard, a mercenary', () => {
    let s = duel();
    const ship = toSlot(s, 'p2', 'Ship 2M', '21');
    const base = toSlot(s, 'p2', 'Base 2C', '21');
    s.cards[ship].face = 'damaged';
    s.cards[base].face = 'damaged';
    const yard = uid(s, 'p1', 'Base 2P'); // Shipyard, +1 P
    const recover = (target: string, hub: string) =>
      action({
        kind: 'recover', starter: toHand(s, 'p1', 'Hero 2P'), starterUse: 'secondary', source: '21', destination: '21',
        participants: [{ card: hub }, { card: toHand(s, 'p1', 'Ship 1P'), use: 'primary', end: 'strong' }], recover: { card: target },
      });
    s = ok(s, 'p1', recover(ship, yard));
    expect(locate(s, ship)).toEqual({ zone: 'discard', player: 'p1' });
    expect(s.cards[ship]).toMatchObject({ owner: 'p1', face: 'front', color: 'p2' });
    s.cards[yard].end = 'strong'; // the first Recover depleted the Shipyard
    s = ok(s, 'p1', recover(base, yard));
    expect(locate(s, base)).toMatchObject({ zone: 'slot', star: '21', row: 'structures' });
    expect(s.cards[base]).toMatchObject({ owner: 'p1', face: 'front' });
  });

  it("Manage pays 1 power of the starter's Class per operation, within the table", () => {
    let s = duel();
    const base = uid(s, 'p1', 'Base 2P');
    s.cards[base].end = 'weak';
    const mil = toHand(s, 'p1', 'Ship 1M');
    const rotate = (starter: string) => action({ kind: 'manage', starter, source: '21', destination: '21', manage: [{ op: 'rotate', card: base }] });
    expect(err(s, 'p1', rotate(mil))).toMatch(/M power doesn't manage a Base/);
    const pro = toHand(s, 'p1', 'Ship 1P');
    s = ok(s, 'p1', rotate(pro));
    expect(s.cards[base].end).toBe('strong');
    const sci = toHand(s, 'p1', 'Ship 1S');
    s = ok(s, 'p1', action({ kind: 'manage', starter: sci, source: '21', destination: '21', manage: [{ op: 'labShift', from: 1, to: 0 }] }));
    expect(s.homes.p1.laboratory[0].cards).toHaveLength(6);
  });

  it('Hijack lets Manage reach a rival card by Class handling for its Level', () => {
    let s = duel();
    revealBetween(s, '21', [1]);
    const rival = toSlot(s, 'p2', 'Ship 2P', '12');
    const hijacker = toSlot(s, 'p1', 'Base 2M', '21'); // strong: Hijack
    const rotate = (starter: string, participants: { card: string }[]) =>
      action({ kind: 'manage', starter, source: '21', destination: '12', participants, manage: [{ op: 'rotate', card: rival }] });
    expect(err(s, 'p1', rotate(toHand(s, 'p1', 'Ship 1P'), []))).toMatch(/a rival one with Hijack/);
    expect(err(s, 'p1', rotate(toHand(s, 'p1', 'Ship 1C'), [{ card: hijacker }]))).toMatch(/C power doesn't manage a Ship/);
    expect(err(s, 'p1', rotate(toHand(s, 'p1', 'Ship 1P'), [{ card: hijacker }]))).toMatch(/Manage costs 2 P power, the participants give 1/);
    const helper = toSlot(s, 'p1', 'Ship 2P', '21');
    s = ok(s, 'p1', rotate(toHand(s, 'p1', 'Ship 1P'), [{ card: hijacker }, { card: helper }]));
    expect(s.cards[rival].end).toBe('weak');
  });

  it('Shift moves any card within its row, a Unit too, for 1 power: a rival one with Hijack, to overlap it', () => {
    let s = duel();
    const ship = toSlot(s, 'p1', 'Ship 2M', '21', 0);
    toHand(s, 'p1', 'Ship 1M');
    expect(() => readMove(s, 'p1', 'Manage: S2m@S21u1 -> S21s3\n    S1m@Hand:1m')).toThrow(/a card shifts to a Slot of its row/);
    s = ok(s, 'p1', readMove(s, 'p1', 'Manage: S2m@S21u1 -> S21u3\n    S1m@Hand:1m'));
    expect(locate(s, ship)).toEqual({ zone: 'slot', star: '21', row: 'units', index: 2 });
    expect(s.log.at(-1)!.text).toBe('Manage: S2m@S21u1 -> S21u3 << 1m');

    revealBetween(s, '21', [1]);
    const rival = toSlot(s, 'p2', 'Ship 2P', '12', 0);
    toSlot(s, 'p2', 'Hero 2M', '12', 2);
    const hijacker = toSlot(s, 'p1', 'Base 2M', '21'); // strong: Hijack
    const helper = toSlot(s, 'p1', 'Ship 2P', '21');
    const shift = (slot: number) =>
      action({ kind: 'manage', starter: toHand(s, 'p1', 'Ship 1P'), source: '21', destination: '12', participants: [{ card: hijacker }, { card: helper }], manage: [{ op: 'shift', card: rival, slot }] });
    expect(err(s, 'p1', shift(2))).toMatch(/the Slot is taken/);
    expect(isOverlapped(s, rival)).toBe(false);
    s = ok(s, 'p1', shift(1));
    expect(locate(s, rival)).toMatchObject({ star: '12', row: 'units', index: 1 });
    expect(isOverlapped(s, rival)).toBe(true);
  });

  it('Any face-up Ship carries a Hero, a Structure only by Class handling, with its Size L + X', () => {
    let s = duel();
    revealBetween(s, '21', [1]);
    const freighter = toSlot(s, 'p1', 'Ship 4P', '21'); // Capacity 4
    const hero = toSlot(s, 'p1', 'Hero 2M', '21'); // Size 2 + 1
    const colony = toSlot(s, 'p1', 'Colony 2C', '21');
    const starter = toHand(s, 'p1', 'Ship 1C');
    const move = (cargo: string[]) => action({ kind: 'move', starter, source: '21', destination: '12', participants: [{ card: freighter }], cargo });
    expect(err(s, 'p1', move([colony]))).toMatch(/no Ship in the group carries Colony 2C/);
    s.cards[freighter].face = 'hidden';
    expect(err(s, 'p1', move([hero]))).toMatch(/no Ship in the group carries Hero 2M/);
    s.cards[freighter].face = 'front';
    const liner = toSlot(s, 'p1', 'Ship 2C', '21');
    expect(err(s, 'p1', action({ kind: 'move', starter, source: '21', destination: '12', participants: [{ card: liner }], cargo: [hero] }))).toMatch(
      /cargo Size 3 is over the group Capacity 2/,
    );
    s = ok(s, 'p1', move([hero]));
    expect(s.stars['12'].units.filter(Boolean)).toEqual([hero, freighter]);
  });

  it('A Hidden Unit is cargo of any Ship with Size 9, a Hidden Structure never, see [[Hidden]] 3.4', () => {
    let s = duel();
    revealBetween(s, '21', [1]);
    const tool = toSlot(s, 'p1', 'Tool 1M', '21');
    const warship = toSlot(s, 'p1', 'Ship 4M', '21');
    const base = toSlot(s, 'p1', 'Base 2M', '21');
    const starter = toHand(s, 'p1', 'Ship 1C');
    const move = (participants: string[], cargo: string[]) =>
      action({ kind: 'move', starter, source: '21', destination: '12', participants: participants.map((card) => ({ card })), cargo });
    s.cards[tool].face = 'hidden';
    s.cards[base].face = 'hidden';
    expect(err(s, 'p1', move([warship], [base]))).toMatch(/a Hidden Structure doesn't move/);
    // a Hidden Tool weighs as an 8/7 Ship
    expect(err(s, 'p1', move([warship], [tool]))).toMatch(/cargo Size 9 is over the group Capacity 4/);
    const liner = toSlot(s, 'p1', 'Ship 6M', '21');
    s = ok(s, 'p1', move([warship, liner], [tool]));
    expect(locate(s, tool)).toMatchObject({ zone: 'slot', star: '12' });
    expect(s.cards[tool].face).toBe('hidden');
    // a Hidden Tool moves on its own as any Hidden Unit, with Range 1, see [[Hidden]] 3.2
    const within = (card: string) => action({ kind: 'move', starter: toHand(s, 'p1', 'Ship 1M'), source: '12', destination: '12', participants: [{ card }] });
    s = ok(s, 'p1', within(tool));
    expect(s.cards[tool].face).toBe('hidden');
  });

  it('A Hidden Tool holds a Star as an Actor until revealed, see [[Hidden]] 3.1', () => {
    const s = game();
    const tool = toSlot(s, 'p1', 'Tool 1M', '12');
    s.cards[tool].face = 'hidden';
    toSlot(s, 'p2', 'Base 2M', '12');
    expect(controller(s, '12')).toBe('p1');
    s.cards[tool].face = 'front';
    expect(controller(s, '12')).toBe('p2');
    expect(cardController(s, tool)).toBe('p2');
  });

  it("Anybody's wreck is cargo, with the Size of its Weak End", () => {
    let s = duel();
    revealBetween(s, '21', [1]);
    const wreck = toSlot(s, 'p2', 'Ship 2P', '21');
    s.cards[wreck].face = 'damaged'; // Weak End: Level 1 + 2 extra, Size 3
    const starter = toHand(s, 'p1', 'Ship 1C');
    const liner = toSlot(s, 'p1', 'Ship 2C', '21');
    const move = (participants: { card: string }[]) =>
      action({ kind: 'move', starter, source: '21', destination: '12', participants, cargo: [wreck] });
    expect(err(s, 'p1', move([{ card: liner }]))).toMatch(/cargo Size 3 is over the group Capacity 2/);
    const freighter = toSlot(s, 'p1', 'Ship 4P', '21'); // Capacity 4
    s = ok(s, 'p1', move([{ card: freighter }]));
    expect(locate(s, wreck)).toMatchObject({ zone: 'slot', star: '12' });
    expect(s.cards[wreck]).toMatchObject({ face: 'damaged', owner: 'p2' });
  });

  it('Retreat ends the Combat: own participants deplete instead of damage', () => {
    let s = duel();
    revealBetween(s, '21', [1]);
    const ship = toSlot(s, 'p1', 'Ship 2M', '21'); // strong: Retreat
    const rival = toSlot(s, 'p2', 'Hero 2S', '12');
    const starter = toHand(s, 'p1', 'Ship 1M');
    s = ok(s, 'p1', action({ kind: 'attack', starter, source: '21', destination: '12', participants: [{ card: ship }] }));
    s = ok(s, 'p2', { type: 'combatPass' });
    s = ok(s, 'p1', { type: 'combatRetreat' });
    expect(s.combat).toBeNull();
    expect(locate(s, ship)).toEqual({ zone: 'discard', player: 'p1' });
    expect(s.cards[rival].face).toBe('front');
  });

  it('a Hidden takeoff needs Stealth, the rival sees a hidden Unit, Explore reveals it', () => {
    let s = duel();
    const hero = toHand(s, 'p2', 'Hero 4M'); // strong: Stealth
    s.turn.player = 'p2';
    s = ok(s, 'p2', { type: 'takeoff', card: hero, star: '00', end: 'strong', hidden: true });
    expect(s.log.at(-1)!.text).toBe('Takeoff: H4m Hidden -> S00u1');
    expect(viewFor(s, 'p1').log.at(-1)!.text).toBe('Takeoff: Hidden Unit -> S00u1');
    expect(viewFor(s, 'p1').cards[hero].def).toBe('?Unit');
    // Ann explores it from 01 next to 00
    s.turn.player = 'p1';
    revealBetween(s, '00', [3]);
    const sage = toSlot(s, 'p1', 'Hero 2S', '01'); // S power 2, the Hero's Price is 5
    toSlot(s, 'p1', 'Ship 2S', '01'); // Explore, S power 1, Range 2
    const scout = uid(s, 'p1', 'Ship 2S');
    const starter = toHand(s, 'p1', 'Ship 1S');
    s.homes.p1.energy = 1;
    s = ok(s, 'p1', action({ kind: 'explore', starter, source: '01', destination: '00', participants: [{ card: scout }, { card: sage }], target: { kind: 'card', card: hero, reveal: true }, starterBoost: energy(1) }));
    expect(s.cards[hero].face).toBe('front');
    // the Science Ship gives the Explore: a Survey, see [[Explore]] 2
    expect(s.log.at(-1)!.klass).toBe('S');
  });

  it('Singularity: active cards with the top Level of every Class trigger Twilight, the rival makes a last Turn, the achievement wins', () => {
    let s = duel();
    for (const [i, def] of ['Ship 8M', 'Hero 8S'].entries()) toSlot(s, 'p1', def, '21', i);
    toSlot(s, 'p1', 'Base 8C', '21', 0);
    toHand(s, 'p1', 'Hyperstructure 8P');
    const card = toHand(s, 'p1', 'Ship 1M');
    s.stars['21'].units.push(null);
    s = ok(s, 'p1', { type: 'takeoff', card, star: '21', slot: 3, end: 'strong' });
    s = ok(s, 'p1', { type: 'endTurn' });
    expect(s.twilight).toEqual({ by: 'p1', last: ['p2'] });
    expect(s.winner).toBeNull();
    s = ok(s, 'p2', { type: 'endTurn' });
    expect(s.winner).toEqual({ players: ['p1'], path: 'achievements' });
  });

  it('Singularity counts a History card, a stolen rival one too, by one End', () => {
    let s = duel();
    toSlot(s, 'p1', 'Ship 8M', '21', 0);
    for (const [i, def] of ['Base 8C', 'Hyperstructure 8P'].entries()) toSlot(s, 'p1', def, '21', i);
    const stolen = put(s, 'p2', 'Hero 8S', { zone: 'history', player: 'p1' });
    s.cards[stolen].owner = 'p1'; // taken by Recover, see [[Recover]] 5
    s = ok(s, 'p1', { type: 'endTurn' });
    expect(s.twilight).toEqual({ by: 'p1', last: ['p2'] });
    expect(s.winner).toBeNull();
    s = ok(s, 'p2', { type: 'endTurn' });
    expect(s.winner).toEqual({ players: ['p1'], path: 'achievements' });
  });

  it('Singularity counts a rival Structure captured in a controlled Star', () => {
    let s = duel();
    for (const [i, def] of ['Ship 8M', 'Hero 8S'].entries()) toSlot(s, 'p1', def, '21', i);
    toSlot(s, 'p1', 'Base 8C', '21', 0);
    const captured = toSlot(s, 'p2', 'Hyperstructure 8P', '21'); // p1 controls 21: the Hyperstructure serves p1
    expect(cardController(s, captured)).toBe('p1');
    s = ok(s, 'p1', { type: 'endTurn' });
    expect(s.twilight).toEqual({ by: 'p1', last: ['p2'] });
    expect(s.winner).toBeNull();
    s = ok(s, 'p2', { type: 'endTurn' });
    expect(s.winner).toEqual({ players: ['p1'], path: 'achievements' });
  });

  it('Singularity is achieved, not held: a used Actor in Discard and a Reserve card count, a Hidden one is revealed', () => {
    let s = duel();
    toSlot(s, 'p1', 'Ship 8M', '21', 0);
    put(s, 'p1', 'Hero 8S', { zone: 'discard', player: 'p1' });
    put(s, 'p1', 'Hyperstructure 8P', { zone: 'reserve', player: 'p1' });
    const hidden = toSlot(s, 'p1', 'Base 8C', '21');
    s.cards[hidden].face = 'hidden';
    s = ok(s, 'p1', { type: 'endTurn' });
    expect(s.twilight).toEqual({ by: 'p1', last: ['p2'] });
    expect(s.winner).toBeNull();
    s = ok(s, 'p2', { type: 'endTurn' });
    expect(s.winner).toEqual({ players: ['p1'], path: 'achievements' });
    expect(s.cards[hidden].face).toBe('front');
    expect(s.log.some((e) => /^Check: Singularity: .*H8s@Discard:\*8s/.test(e.text))).toBe(true);
  });

  it('an empty Laboratory triggers no Twilight any more, see [[Goal]] 5', () => {
    let s = duel();
    s.homes.p1.laboratory.forEach((pile) => s.homes.p1.factory[0].cards.push(...pile.cards.splice(0)));
    s = ok(s, 'p1', { type: 'endTurn' });
    expect(s.twilight).toBeNull();
  });

  it('Galactic Diaspora: a card of the Faction in every Star triggers Twilight; a tie of achievements goes to Victory points', () => {
    let s = duel();
    const stars = Object.keys(s.stars).filter((id) => id !== '21' && id !== '00');
    // p1 has a Ship in every Star but the rival home, a Damaged one there does not count
    for (const id of stars) toSlot(s, 'p1', ['Ship 1M', 'Ship 1C', 'Ship 1P', 'Ship 1S', 'Ship 2M'][stars.indexOf(id)], id);
    // a Hero of p2 keeps its home Disputed, not lost, see [[PaxGalactica]] 3.1
    toSlot(s, 'p2', 'Hero 2M', '00');
    const wreck = toSlot(s, 'p1', 'Ship 2C', '00');
    s.cards[wreck].face = 'damaged';
    s = ok(s, 'p1', { type: 'endTurn' });
    expect(s.twilight).toBeNull();
    s = ok(s, 'p2', { type: 'endTurn' });
    s.cards[wreck].face = 'front';
    s = ok(s, 'p1', { type: 'endTurn' });
    expect(s.log.some((e) => e.text === 'Check: Galactic Diaspora')).toBe(true);
    expect(s.twilight).toEqual({ by: 'p1', last: ['p2'] });
    // the rival breaks it in its last Turn: none has an achievement, Victory points decide
    s.cards[wreck].face = 'damaged';
    s = ok(s, 'p2', { type: 'endTurn' });
    expect(s.log.some((e) => e.text === 'Achievements: A none; B none')).toBe(true);
    // p1 Colony 2C at home and Hero 2M of p2: 2 against 4
    expect(s.log.some((e) => e.text === 'Victory points: A 2, B 4')).toBe(true);
    expect(s.winner).toEqual({ players: ['p2'], path: 'victoryPoints' });
  });
});

describe('Space bag, see [[SpaceBag]]', () => {
  // a Tile laid as given, nothing left of the bag's: a Strong face without `weak` flips by its Type
  const lay = (s: State, star: string, bearing: number, tile: Partial<Space>) => {
    const id = spaceAt(s, star, bearing)!;
    const { strong, ...face } = tile;
    s.spaces[id].revealed = true;
    const sp = s.spaces[id];
    setFace(sp, { type: sp.type, length: sp.length, cost: sp.cost, ...face } as Tile, strong);
    return id;
  };

  it('lays the 52 Tiles of the bag on the Hidden Spaces, the 8 Nebulae of the list on the Voids, a view sees none of them', () => {
    const s = createGame({ seed: 7, players: [{ name: 'A' }, { name: 'B' }] });
    const hidden = Object.values(s.spaces).filter((sp) => !sp.revealed);
    expect(hidden.length).toBe(52);
    const count = (type: string) => hidden.filter((sp) => sp.type === type).length;
    expect(SPACE_BAG.reduce((n, r) => n + r.n, 0)).toBe(60);
    const start = (r: (typeof SPACE_BAG)[number]) => (r.type === 'nebula' && r.length === 1 ? r.n : 0);
    for (const type of ['normal', 'belt', 'nebula', 'quasar', 'pulsar', 'hyperpass', 'void', 'blackhole'])
      expect(count(type), type).toBe(SPACE_BAG.filter((r) => r.type === type).reduce((n, r) => n + r.n - start(r), 0));
    expect(Math.min(...hidden.map((sp) => sp.cost))).toBeGreaterThanOrEqual(1);
    // the same seed lays the same Tiles
    expect(createGame({ seed: 7, players: [{ name: 'A' }, { name: 'B' }] }).spaces).toEqual(s.spaces);
    const v = viewFor(s, 'p1');
    for (const sp of Object.values(v.spaces).filter((x) => !x.revealed)) expect([sp.type, sp.length, sp.cost, sp.deposit]).toEqual(['normal', 1, 1, undefined]);
  });

  it('names a Tile by its Type, the Range its Length takes and its Deposit', () => {
    expect(spaceSpec({ type: 'normal', length: 2 })).toBe('Space2r');
    expect(spaceSpec({ type: 'belt', length: 3, deposit: { resource: 'goods', n: 2 } })).toBe('Belt3r+2g');
    expect(spaceSpec({ type: 'nebula', length: 3, deposit: { resource: 'energy', n: 1 } })).toBe('Nebula3r+1e');
    expect(spaceSpec({ type: 'blackhole', length: 0 })).toBe('BlackHole');
    for (const text of ['3.1 A Explore: S00o3 => Belt2r+2g << 2r4s', '3.2 A Explore: S00o3 => BlackHole << 2s', '3.3 A Explore: S00o3 => Space+2r << 2r2s'])
      expect(printLine(parseLine(text))).toBe(text);
  });

  it('a Void or a Nebula stops a route without Navigation, a Black hole a route of moving cards only', () => {
    const s = game();
    for (const id of Object.keys(s.spaces)) s.spaces[id].revealed = true;
    const base = distance(s, '21', '12');
    const both = [spaceAt(s, '21', 1)!, spaceAt(s, '21', 2)!];
    for (const id of both) Object.assign(s.spaces[id], { type: 'nebula', length: 2, deposit: { resource: 'energy', n: 1 } });
    expect(distance(s, '21', both[0])).toBe(Infinity);
    expect(distance(s, '21', both[0], { navigation: true })).toBe(2);
    for (const id of both) Object.assign(s.spaces[id], { type: 'blackhole', length: 0 });
    // a Black hole counts 0 for a route that moves nothing, see [[BlackHole]] 4
    expect(distance(s, '21', '12')).toBe(1);
    expect(distance(s, '21', '12', { moving: true })).toBeGreaterThan(base);
  });

  it('all laid Hyper passes connect to each other', () => {
    const s = game();
    lay(s, '21', 3, { type: 'hyperpass', length: 1 });
    lay(s, '00', 9, { type: 'hyperpass', length: 1 });
    expect(distance(s, '21', '00')).toBe(3);
  });

  it('a Tile flips to the Weak face its back prints, a mined Belt 1 shorter; the Duel lays Nebulae around 11 Weak face up', () => {
    const s = createGame({ seed: 7, players: [{ name: 'A' }, { name: 'B' }] });
    const start = Object.values(s.spaces).filter((sp) => sp.revealed);
    expect(start.map((sp) => spaceSpec(sp))).toEqual(Array(8).fill('Void1r(+1e)'));
    const v = start[0];
    restoreFace(v);
    expect(spaceSpec(v)).toBe('Nebula1r+1e');
    weaken(v);
    expect(spaceSpec(v)).toBe('Void1r(+1e)');
    const belt = lay(s, '21', 1, { type: 'belt', length: 2, cost: 4, deposit: { resource: 'goods', n: 2 }, weak: { type: 'normal', length: 1 } });
    weaken(s.spaces[belt]);
    expect(spaceSpec(s.spaces[belt])).toBe('Space1r(+2g)');
    restoreFace(s.spaces[belt]);
    expect(s.spaces[belt]).toMatchObject({ type: 'belt', length: 2, deposit: { n: 2 }, weak: { type: 'normal', length: 1 } });
    // a view sees nothing of a Hidden Space's faces
    expect(Object.values(viewFor(s, 'p1').spaces).filter((sp) => !sp.revealed).every((sp) => !sp.weak)).toBe(true);
  });

  it('an Extract from a Belt moves by a route through it to any Star, the Goods go where it ends', () => {
    const s = duel();
    const belt = lay(s, '21', 1, { type: 'belt', length: 1, cost: 4, deposit: { resource: 'goods', n: 1 } });
    const extract = (more: Partial<ActionDecl> = {}, range = true) =>
      action({
        kind: 'extract',
        starter: toHand(s, 'p1', 'Ship 2P'),
        starterUse: 'secondary',
        source: '21',
        destination: belt,
        participants: [{ card: toHand(s, 'p1', 'Ship 1P'), use: 'primary', end: 'strong' }, ...(range ? [{ card: toHand(s, 'p1', 'Ship 2M'), use: 'range' as const, end: 'strong' as const }] : [])],
        ...more,
      });
    expect(err(s, 'p1', extract({}, false))).toMatch(`can't go to ${tileFrom(s, belt, '21')} and on to 21: distance 2, Range 0`);
    const back = ok(s, 'p1', extract());
    expect(back.stars['21'].goods).toBe(1);
    // the Belt taken from flips to its Weak face, a plain Space with its Goods spent, see [[Sector]]
    expect(back.log.at(-1)!.text).toBe(`Extract: +1g@S21 from ${tileFrom(s, belt, '21')} via ${tileFrom(s, belt, '21')}, ${tileFrom(s, belt, '21')} Belt1r+1g => Space1r(+1g) << 2r1p`);
    expect(spaceSpec(back.spaces[belt])).toBe('Space1r(+1g)');
    expect(back.spaces[belt].deposit).toBeUndefined();
    // a Star of no room takes no Goods, whoever controls it, see [[Goods]] 6
    expect(err(s, 'p1', extract({ to: '12' }))).toMatch(/no room for Goods at 12/);
    toSlot(s, 'p1', 'Base 2P', '12');
    const on = ok(s, 'p1', extract({ to: '12' }));
    expect([on.stars['21'].goods, on.stars['12'].goods]).toEqual([undefined, 1]);
    expect(on.log.at(-1)!.text).toBe(`Extract: +1g@S12 from ${tileFrom(s, belt, '21')} via ${tileFrom(s, belt, '21')}, ${tileFrom(s, belt, '21')} Belt1r+1g => Space1r(+1g) << 2r1p`);
  });

  it('an Extract from a Nebula needs Navigation, its route ends at any Star, the Energy comes to Hand', () => {
    const s = duel();
    const nebula = lay(s, '21', 1, { type: 'nebula', length: 2, cost: 4, deposit: { resource: 'energy', n: 1 } });
    const extract = (navigation: boolean, more: Partial<ActionDecl> = {}) =>
      action({
        kind: 'extract',
        starter: toHand(s, 'p1', 'Ship 2P'),
        starterUse: 'secondary',
        source: '21',
        destination: nebula,
        participants: [
          { card: toHand(s, 'p1', 'Ship 1P'), use: 'primary', end: 'strong' },
          { card: toHand(s, 'p1', 'Ship 2M'), use: 'range', end: 'strong' },
          { card: toHand(s, 'p1', 'Ship 1M'), use: 'range', end: 'strong' },
          ...(navigation ? [{ card: toHand(s, 'p1', 'Hero 4S'), use: 'secondary' as const, end: 'strong' as const }] : []),
        ],
        ...more,
      });
    expect(err(s, 'p1', extract(false))).toMatch(/distance no route/);
    const after = ok(s, 'p1', extract(true));
    expect(after.homes.p1.energy).toBe(1);
    expect(after.log.at(-1)!.text).toBe(`Extract: +1e from ${tileFrom(s, nebula, '21')} via ${tileFrom(s, nebula, '21')}, ${tileFrom(s, nebula, '21')} Nebula2r+1e => Void2r(+1e) << 3r1p`);
    const on = ok(s, 'p1', extract(true, { to: '12' }));
    expect(on.homes.p1.energy).toBe(1);
    expect(on.log.at(-1)!.text).toMatch(new RegExp(`^Extract: \\+1e from ${tileFrom(s, nebula, '21')} -> S12 via ${tileFrom(s, nebula, '21')}, ${tileFrom(s, nebula, '21')} Nebula2r\\+1e => Void2r\\(\\+1e\\) << \\dr1p$`));
  });

  it('Energy over the Hand size is lost when the Action ends, see [[Energy]] 7', () => {
    const s = duel();
    const nebula = lay(s, '21', 1, { type: 'nebula', length: 1, cost: 4, deposit: { resource: 'energy', n: 1 } });
    s.homes.p1.energy = 5;
    const after = ok(
      s,
      'p1',
      action({
        kind: 'extract',
        starter: toHand(s, 'p1', 'Ship 2P'),
        starterUse: 'secondary',
        source: '21',
        destination: nebula,
        participants: [
          { card: toHand(s, 'p1', 'Ship 1P'), use: 'primary', end: 'strong' },
          { card: toHand(s, 'p1', 'Ship 2M'), use: 'range', end: 'strong' },
          { card: toHand(s, 'p1', 'Hero 4S'), use: 'secondary', end: 'strong' },
        ],
      }),
    );
    expect(after.homes.p1.energy).toBe(5);
    expect(after.log.at(-1)!.text).toMatch(/^Extract: \+1e from .*, 1e lost, .* => Void1r\(\+1e\) << /);
  });

  it('a Pulsar Depletes a card of a Group that must pass it, gives a Science Action beside it 1s', () => {
    let s = duel();
    const pulsar = lay(s, '21', 1, { type: 'pulsar', length: 1, cost: 3 });
    const ship = toSlot(s, 'p1', 'Ship 2M', '21');
    const hero = toSlot(s, 'p1', 'Hero 2C', '21');
    const move = (beam?: string) => action({ kind: 'move', starter: toHand(s, 'p1', 'Ship 1C'), source: '21', destination: '12', participants: [{ card: ship }, { card: hero }], ...(beam ? { beam } : {}) });
    // the lowest Level by default, or the player's choice, see [[Pulsar]] 2
    const lowest = ok(s, 'p1', move());
    expect(locate(lowest, ship)).toEqual({ zone: 'discard', player: 'p1' });
    expect(locate(lowest, hero)).toMatchObject({ zone: 'slot', star: '12' });
    const chosen = ok(s, 'p1', move(hero));
    expect(locate(chosen, hero)).toEqual({ zone: 'discard', player: 'p1' });
    expect(locate(chosen, ship)).toMatchObject({ zone: 'slot', star: '12' });
    // a Science Action from 21 gets 1s when the player picks the Pulsar: a Research of a pile move for 1 with
    // nothing else, see [[Pulsar]] 3
    s.homes.p1.laboratory[0].cards.push(s.homes.p1.laboratory[1].cards.pop()!);
    const research = (spaces?: string[]) => action({ kind: 'research', starter: toHand(s, 'p1', 'Ship 1S'), starterUse: 'range', source: '21', destination: '21', research: { pile: 0, toLab: 2 }, ...(spaces ? { spaces } : {}) });
    expect(err(s, 'p1', research())).toMatch(/power/);
    s = ok(s, 'p1', research([pulsar]));
    expect(s.log.at(-1)!.lines![0]).toBe(`S1s@Hand:1r + 1s@${tileFrom(s, pulsar, '21')} = 1r1s; S1s->Discard`);
  });

  it('a Move goes by the harmless route in Range, or by the tiles the player picks; the line writes it, see [[Distance]]', () => {
    const s = duel();
    const pulsar = lay(s, '21', 1, { type: 'pulsar', length: 1, cost: 3 });
    const plain = lay(s, '21', 2, { type: 'normal', length: 1, cost: 2 });
    const ship = toSlot(s, 'p1', 'Ship 2M', '21');
    const hero = toSlot(s, 'p1', 'Hero 2C', '21');
    const move = (via?: string[]) => action({ kind: 'move', starter: toHand(s, 'p1', 'Ship 1C'), source: '21', destination: '12', participants: [{ card: ship }, { card: hero }], ...(via ? { via } : {}) });
    // the engine keeps off the Pulsar: nothing Depletes
    const off = ok(s, 'p1', move());
    expect(locate(off, ship)).toMatchObject({ zone: 'slot', star: '12' });
    expect(off.log.at(-1)!.text).toMatch(` via ${tileFrom(s, plain, '21')} <<`);
    // routed by the Pulsar: its beam Depletes the lowest Level, it flips quiet
    const by = ok(s, 'p1', move([pulsar]));
    expect(locate(by, ship)).toEqual({ zone: 'discard', player: 'p1' });
    expect(spaceSpec(by.spaces[pulsar])).toBe('Space1r');
    const entry = by.log.at(-1)!;
    expect(entry.text).toMatch(` via ${tileFrom(s, pulsar, '21')}, ${tileFrom(s, pulsar, '21')} Pulsar1r => Space1r <<`);
    // the line reads back with its route
    const back = readMove(s, 'p1', `${entry.text}\n    ${entry.lines![0]}`);
    expect(back).toMatchObject({ type: 'action', action: { via: [pulsar] } });
    // a route by a Hidden Space needs Jump
    expect(err(s, 'p1', move([spaceAt(s, '21', 3)!]))).toMatch(/no route|Hidden/);
  });

  it('a Move passing a Quasar turns the Goods it carries into Energy', () => {
    let s = duel();
    const quasar = lay(s, '21', 1, { type: 'quasar', length: 1, cost: 4 });
    const warship = toSlot(s, 'p1', 'Ship 2M', '21');
    s.stars['21'].goods = 2;
    const move = (dest: string) => action({ kind: 'move', starter: toHand(s, 'p1', 'Ship 1C'), source: '21', destination: dest, participants: [{ card: warship }], goods: 2, quasar });
    expect(err(s, 'p1', action({ kind: 'move', starter: toHand(s, 'p1', 'Ship 1C'), source: '21', destination: '12', participants: [{ card: warship }], quasar }))).toMatch(/carry some/);
    s = ok(s, 'p1', move('12'));
    expect(s.stars['21'].goods).toBeUndefined();
    expect(s.stars['12'].goods).toBeUndefined();
    expect(s.homes.p1.energy).toBe(2);
    // the fed Quasar goes dark: a Black hole, a wall for the fleets, see [[Sector]]
    expect(s.log.at(-1)!.text).toBe(`Move: S2m@S21u1 -> S2m@S12u1 via ${tileFrom(s, quasar, '21')}, 2g@S21 -> ${tileFrom(s, quasar, '21')} => 2e, ${tileFrom(s, quasar, '21')} Quasar1r+g->e => BlackHole(g->e) << 2r2l`);
    expect(s.spaces[quasar]).toMatchObject({ type: 'blackhole', length: 0, strong: { type: 'quasar', length: 1 } });
    // `Quasar1r+g->e` is one Tile, its arrow no separator: the line reads back as written
    expect(readsBack(`1.1 A ${s.log.at(-1)!.text}`)).toBeNull();
  });

  it('a Pulsar that fired its beam or gave its 1s is quiet: a plain Space', () => {
    const s = duel();
    const pulsar = lay(s, '21', 1, { type: 'pulsar', length: 1, cost: 3 });
    const ship = toSlot(s, 'p1', 'Ship 2M', '21');
    const hero = toSlot(s, 'p1', 'Hero 2C', '21');
    const moved = ok(s, 'p1', action({ kind: 'move', starter: toHand(s, 'p1', 'Ship 1C'), source: '21', destination: '12', participants: [{ card: ship }, { card: hero }] }));
    expect(moved.log.at(-1)!.text).toMatch(`, ${tileFrom(s, pulsar, '21')} Pulsar1r => Space1r <<`);
    expect(spaceSpec(moved.spaces[pulsar])).toBe('Space1r');
    // the quiet Pulsar gives a Science Action beside it nothing
    moved.homes.p1.laboratory[0].cards.push(moved.homes.p1.laboratory[1].cards.pop()!);
    expect(err(moved, 'p1', action({ kind: 'research', starter: toHand(moved, 'p1', 'Ship 1S'), starterUse: 'range', source: '21', destination: '21', research: { pile: 0, toLab: 2 }, spaces: [pulsar] }))).toMatch(/gives no Power/);
  });

  it('a Space with a Plus of Power gives it to an Action of its Class beside it, then is plain', () => {
    let s = duel();
    const plus = lay(s, '21', 1, { type: 'normal', length: 1, cost: 4, power: { klass: 'S', n: 1 } });
    s.homes.p1.laboratory[0].cards.push(s.homes.p1.laboratory[1].cards.pop()!);
    s = ok(s, 'p1', action({ kind: 'research', starter: toHand(s, 'p1', 'Ship 1S'), starterUse: 'range', source: '21', destination: '21', research: { pile: 0, toLab: 2 }, spaces: [plus] }));
    expect(s.log.at(-1)!.lines![0]).toBe(`S1s@Hand:1r + 1s@${tileFrom(s, plus, '21')} = 1r1s; S1s->Discard`);
    expect(s.log.at(-1)!.text).toMatch(`, ${tileFrom(s, plus, '21')} Space1r+1s => Space1r(+1s)`);
    expect(s.spaces[plus]).toMatchObject({ type: 'normal', strong: { power: { klass: 'S', n: 1 } } });
    expect(s.spaces[plus].power).toBeUndefined();
  });

  it('the player picks the Spaces beside the Source that give their Power, each picked flips: a Pulsar and a Space1r+1s give 2s', () => {
    const s = duel();
    const pulsar = lay(s, '21', 1, { type: 'pulsar', length: 1, cost: 3 });
    const plus = lay(s, '21', 2, { type: 'normal', length: 1, cost: 4, power: { klass: 'S', n: 1 } });
    const far = lay(s, '00', 9, { type: 'normal', length: 1, cost: 4, power: { klass: 'S', n: 1 } });
    s.homes.p1.laboratory[0].cards.push(s.homes.p1.laboratory[1].cards.pop()!);
    const research = (spaces: string[]) => action({ kind: 'research', starter: toHand(s, 'p1', 'Ship 1S'), starterUse: 'range', source: '21', destination: '21', research: { pile: 0, toLab: 2 }, spaces });
    // one picked: the other stays Strong
    const one = ok(s, 'p1', research([plus]));
    expect([spaceSpec(one.spaces[pulsar]), spaceSpec(one.spaces[plus])]).toEqual(['Pulsar1r', 'Space1r(+1s)']);
    // both picked
    const both = ok(s, 'p1', research([pulsar, plus]));
    expect(both.log.at(-1)!.lines![0]).toMatch(/^S1s@Hand:1r \+ 1s@\S+ \+ 1s@\S+ = 1r2s;/);
    expect([spaceSpec(both.spaces[pulsar]), spaceSpec(both.spaces[plus])]).toEqual(['Space1r', 'Space1r(+1s)']);
    // the line reads back with the Spaces picked
    const entry = both.log.at(-1)!;
    expect(readMove(s, 'p1', `${entry.text}\n    ${entry.lines![0]}`)).toMatchObject({ type: 'action', action: { spaces: [pulsar, plus] } });
    // a Space not beside the Source, one picked twice, give nothing
    expect(err(s, 'p1', research([far]))).toMatch(/gives no Power/);
    expect(err(s, 'p1', research([plus, plus]))).toMatch(/once/);
  });

  it('a jump through the Hyper passes collapses them into Pulsars', () => {
    let s = duel();
    const a = lay(s, '21', 3, { type: 'hyperpass', length: 1, cost: 5 });
    const b = lay(s, '00', 9, { type: 'hyperpass', length: 1, cost: 5 });
    const ship = toSlot(s, 'p1', 'Ship 2M', '21');
    s = ok(s, 'p1', action({ kind: 'move', starter: toHand(s, 'p1', 'Ship 1C'), source: '21', destination: '00', participants: [{ card: ship }, { card: toHand(s, 'p1', 'Ship 1M'), use: 'range', end: 'strong' }] }));
    expect([s.spaces[a].type, s.spaces[b].type]).toEqual(['pulsar', 'pulsar']);
    expect(spaceSpec(s.spaces[a])).toBe('Pulsar1r');
    expect(distance(s, '21', '00')).toBeGreaterThan(3);
  });

  it('a Manage of Production, Culture or Science restores a Space beside the Source, never Military', () => {
    let s = duel();
    const belt = lay(s, '21', 1, { type: 'normal', length: 1, cost: 4, strong: { type: 'belt', length: 1, cost: 4, deposit: { resource: 'goods', n: 1 } } });
    const far = lay(s, '00', 9, { type: 'normal', length: 1, cost: 4, strong: { type: 'belt', length: 1, cost: 4, deposit: { resource: 'goods', n: 1 } } });
    const restore = (starter: string, id = belt) => action({ kind: 'manage', starter, source: '21', destination: id, manage: [{ op: 'restore', space: id }] });
    expect(err(s, 'p1', restore(toHand(s, 'p1', 'Ship 1M')))).toMatch(/Military power never restores/);
    expect(err(s, 'p1', restore(toHand(s, 'p1', 'Ship 1P'), far))).toMatch(/doesn't border the Source/);
    s = ok(s, 'p1', restore(toHand(s, 'p1', 'Ship 1P')));
    expect(s.log.at(-1)!.text).toBe(`Manage: ${tileFrom(s, belt, '21')} Space1r(+1g) => Belt1r+1g << 1p`);
    expect(s.spaces[belt]).toMatchObject({ type: 'belt', deposit: { resource: 'goods', n: 1 } });
    expect(s.spaces[belt].strong).toBeUndefined();
  });
});

describe('Extract, see ADR 0004', () => {
  /** a Hand card gives one Ability: the Extract card gives Extract, a `S1p` the Power */
  const extract = (s: State, a: Partial<ActionDecl> = {}, power = ['Ship 1P']) =>
    action({
      kind: 'extract',
      starter: toHand(s, 'p1', 'Ship 2P'),
      starterUse: 'secondary',
      source: '21',
      destination: '21',
      participants: power.map((def) => ({ card: toHand(s, 'p1', def), use: 'primary' as const, end: 'strong' as const })),
      ...a,
    });

  /** World 6S moved into the home Star: see [[ControlledBy]] 4 */
  const world6s = (s: State) => {
    s.cards.w6 = { uid: 'w6', def: 'World 6S', owner: GALAXY, end: 'strong', face: 'front' };
    place(s, 'w6', { zone: 'slot', star: '21', row: 'structures', index: 0 });
  };

  it('takes Energy from the Deposits of a controlled Star, up to the Power', () => {
    let s = duel();
    expect(err(s, 'p1', extract(s))).toMatch(/no Energy Deposit of yours at 21/);
    world6s(s);
    const ship = toHand(s, 'p1', 'Ship 2P');
    expect(offeredActions(s, 'p1', [{ card: ship, end: 'strong' }])).toContain('extract');
    s = ok(s, 'p1', extract(s));
    expect(s.homes.p1.energy).toBe(1);
    expect(s.log.at(-1)!.text).toBe('Extract: +1e from W6s@S21s1 << 1p');
    expect(s.log.at(-1)!.lines![0]).toBe('Hand[S2p:Extract + S1p:1p] = 1p; S2p,S1p->Discard');
    // the World isn't used up: a second Extract takes again, see [[Deposit]] 5
    s = ok(s, 'p1', extract(s));
    expect(s.homes.p1.energy).toBe(2);
  });

  it('a Deposit caps the gain, own Field cards with an Energy Plus add to it', () => {
    const s = duel();
    world6s(s);
    // 2 Power, the World gives up to 1
    expect(ok(s, 'p1', extract(s, {}, ['Ship 4P'])).homes.p1.energy).toBe(1);
    s.cards.hs = { uid: 'hs', def: 'Hyperstructure 6C', owner: 'p1', end: 'strong', face: 'front' };
    place(s, 'hs', { zone: 'slot', star: '21', row: 'structures', index: 1 });
    const after = ok(s, 'p1', extract(s, {}, ['Ship 4P']));
    expect(after.homes.p1.energy).toBe(2);
    expect(after.log.at(-1)!.text).toBe('Extract: +2e from W6s@S21s1,HS6c@S21s2 << 2p');
  });

  it('needs Extract, Power, a Deposit of the player and a Star', () => {
    const s = duel();
    expect(err(s, 'p1', extract(s, { starterUse: 'primary' }))).toMatch(/Extract needs a participant with Extract/);
    expect(err(s, 'p1', extract(s, {}, []))).toMatch(/Extract costs 1 P power, the participants give 0/);
    expect(err(s, 'p1', extract(s, { destination: '00' }))).toMatch(/no Energy Deposit of yours at 00/);
    expect(err(s, 'p1', extract(s, { destination: spaceAt(s, '21', 1)! }))).toMatch(/is no Deposit: only a revealed Belt or Nebula/);
  });

  it('reads the notation it writes', () => {
    const s = duel();
    world6s(s);
    toHand(s, 'p1', 'Ship 2P');
    toHand(s, 'p1', 'Ship 1P');
    const after = ok(s, 'p1', readMove(s, 'p1', 'Extract: +1e from W6s@S21s1\n    S2p@Hand:Extract + S1p@Hand:1p'));
    expect(after.homes.p1.energy).toBe(1);
  });
});

describe('Recycle, see ADR 0004', () => {
  /** a Hand card gives one Ability: `H2s` gives Recycle, a `S1s` the Power */
  const recycle = (s: State, card: string, a: Partial<ActionDecl> = {}, power = ['Ship 1S']) =>
    action({
      kind: 'recycle',
      starter: toHand(s, 'p1', 'Hero 2S'),
      starterUse: 'secondary',
      source: '21',
      destination: '21',
      participants: power.map((def) => ({ card: toHand(s, 'p1', def), use: 'primary' as const, end: 'strong' as const })),
      recycle: { card },
      ...a,
    });

  it('turns a Field card into Goods for its Level in Power, the card is Destroyed', () => {
    let s = duel();
    const tool = toSlot(s, 'p1', 'Tool 1M', '21');
    expect(offeredActions(s, 'p1', [{ card: toHand(s, 'p1', 'Hero 2S'), end: 'strong' }])).toContain('recycle');
    s = ok(s, 'p1', recycle(s, tool));
    expect(s.stars['21'].goods).toBe(1);
    // a Tool has no Factory pile of its own: the first, see [[Destroy]] 1.1
    expect(locate(s, tool)).toMatchObject({ zone: 'factory', player: 'p1', pile: 0 });
    expect(s.log.at(-1)!.text).toBe('Recycle: T1m@S21u1 => 1g@S21, T1m->Fac1 << 1s');
    expect(s.log.at(-1)!.klass).toBe('S');
    expect(s.log.at(-1)!.lines![0]).toBe('Hand[H2s:Recycle + S1s:1s] = 1s; H2s,S1s->Discard');
  });

  it('costs the Level, the Goods stay within the Star Capacity', () => {
    const s = duel();
    const base = uid(s, 'p1', 'Base 2P');
    expect(err(s, 'p1', recycle(s, base))).toMatch(/Recycle costs 2 S power, the participants give 1/);
    expect(actionNeed(s, 'p1', (recycle(s, base) as { action: ActionDecl }).action)).toEqual({ klass: 'S', cost: 2 });
    // the Star Capacity is 4 with the Base, 2 of the Academy once it is gone: 2 Goods fit
    s.stars['21'].goods = 1;
    const after = ok(s, 'p1', recycle(s, base, {}, ['Ship 4S']));
    expect(after.stars['21'].goods).toBe(2);
    expect(after.log.at(-1)!.text).toBe('Recycle: B2p@S21s5 => 1g@S21, B2p->Fac1 << 2s');
  });

  it('takes a wreck for its Weak End, a rival wreck only in a Star the player controls', () => {
    const s = duel();
    const own = toSlot(s, 'p1', 'Ship 2M', '21');
    s.cards[own].face = 'damaged';
    expect(ok(s, 'p1', recycle(s, own)).stars['21'].goods).toBe(1);
    const rival = toSlot(s, 'p2', 'Ship 2M', '21');
    s.cards[rival].face = 'damaged';
    const after = ok(s, 'p1', recycle(s, rival));
    expect(locate(after, rival)).toMatchObject({ zone: 'factory', player: 'p2' });
    const far = toSlot(s, 'p2', 'Ship 1M', '00');
    s.cards[far].face = 'damaged';
    expect(err(s, 'p1', recycle(s, far, { destination: '00' }))).toMatch(/a rival wreck in 00, a Star you don't control/);
  });

  it('refuses the World slot, a participant, a Hidden or rival card and an Action of no Recycle', () => {
    const s = duel();
    expect(err(s, 'p1', recycle(s, s.stars['21'].world!))).toMatch(/a Colony in the World slot is never Destroyed/);
    const hand = toHand(s, 'p1', 'Tool 1S');
    expect(err(s, 'p1', recycle(s, hand))).toMatch(/Recycle a card on the Field/);
    const ship = toSlot(s, 'p1', 'Ship 1S', '21');
    const starter = toHand(s, 'p1', 'Hero 2S');
    const self = action({ kind: 'recycle', starter, starterUse: 'secondary', source: '21', destination: '21', participants: [{ card: ship }], recycle: { card: ship } });
    expect(err(s, 'p1', self)).toMatch(/takes part in the Recycle, it can't be recycled/);
    s.cards[ship].face = 'hidden';
    expect(err(s, 'p1', recycle(s, ship, {}, ['Ship 4S']))).toMatch(/Hidden: Recycle a face up card/);
    expect(err(s, 'p1', recycle(s, uid(s, 'p2', 'Base 2P'), { destination: '00' }))).toMatch(/isn't yours to Recycle/);
    const tool = toSlot(s, 'p1', 'Tool 1M', '21');
    expect(err(s, 'p1', recycle(s, tool, { starterUse: 'primary' }))).toMatch(/Recycle needs a participant with Recycle/);
    expect(err(s, 'p1', recycle(s, tool, { destination: '00' }))).toMatch(/direct Recycle to the card's Star/);
  });

  it('reads the notation it writes, the Factory pile too', () => {
    const s = duel();
    const tool = toSlot(s, 'p1', 'Tool 1M', '21');
    toHand(s, 'p1', 'Hero 2S');
    toHand(s, 'p1', 'Ship 1S');
    const after = ok(s, 'p1', readMove(s, 'p1', 'Recycle: T1m@S21u1 => 1g@S21, T1m->Fac2\n    H2s@Hand:Recycle + S1s@Hand:1s'));
    expect(after.stars['21'].goods).toBe(1);
    expect(locate(after, tool)).toMatchObject({ zone: 'factory', pile: 1 });
  });
});

describe('World Abilities, see [[ControlledBy]] 4', () => {
  /** A World of the Galaxy in the World slot of a Star, a home Academy moved out to the Factory */
  function world(s: State, star: string, def: string): string {
    const academy = s.stars[star].world;
    if (academy) moveCard(s, academy, { zone: 'factory', player: s.cards[academy].owner, pile: 3 });
    placeWorld(s, star, def);
    return s.stars[star].world!;
  }

  it('a Colony and a Base revert to their own Factions when the Star becomes Disputed', () => {
    const s = duel();
    const colony = world(s, '12', 'World 2P');
    expect(controller(s, '12')).toBeNull();
    expect(cardController(s, colony)).toBe(GALAXY);

    const base = toSlot(s, 'p2', 'Base 2M', '12');
    expect(cardController(s, colony)).toBe('p2');
    toSlot(s, 'p1', 'Ship 2M', '12');
    expect(cardController(s, colony)).toBe('p1');
    expect(cardController(s, base)).toBe('p1');

    toSlot(s, 'p2', 'Ship 2S', '12');
    expect(isDisputed(s, '12')).toBe(true);
    expect(cardController(s, colony)).toBe(GALAXY);
    expect(cardController(s, base)).toBe('p2');
  });

  it('takes part like a Structure: gives its Plus, Depletes, Restores', () => {
    const s = duel();
    const w = world(s, '21', 'World 2P');
    put(s, 'p1', 'Ship 2M', { zone: 'factory', player: 'p1', pile: 0 });
    const starter = toHand(s, 'p1', 'Ship 1P');
    const base = uid(s, 'p1', 'Base 2P');
    const create = (participants: ActionDecl['participants']) =>
      action({ kind: 'create', starter, source: '21', destination: '21', participants, create: { piles: [0] } });
    expect(err(s, 'p1', create([{ card: base }]))).toMatch(/Create costs 3 P power, the participants give 2/);
    let after = ok(s, 'p1', create([{ card: base }, { card: w }]));
    expect(after.log.at(-1)!.lines!.join('\n')).toContain('S21[B2p@s5:Shipyard+1p + W2p@w:1p] = 3p');
    expect(after.log.at(-1)!.lines!.join('\n')).toContain('B2p=>B1p, W2p=>W1p');
    expect(after.cards[w].end).toBe('weak');
    expect(restorable(after, 'p1')).toContain(w);
    after = ok(after, 'p1', { type: 'endTurn', restore: w });
    expect(after.cards[w].end).toBe('strong');
  });

  it("defends its controller's Star with its Defense", () => {
    const s = duel();
    revealBetween(s, '21', [1]);
    toSlot(s, 'p2', 'Ship 2S', '12');
    const w = world(s, '12', 'World 4M');
    const ship = toSlot(s, 'p1', 'Ship 2M', '21');
    const starter = toHand(s, 'p1', 'Ship 1M');
    let after = ok(s, 'p1', action({ kind: 'attack', starter, source: '21', destination: '12', participants: [{ card: ship }] }));
    expect(after.combat!.entries.some((e) => e.card === w && e.side === 'p2')).toBe(true);
    expect(after.log.at(-1)!.text).toMatch(/-> S12\[B.S2s@u1 \+ W4m@w\]/);
    after = ok(after, 'p2', { type: 'combatPass' });
    after = ok(after, 'p1', { type: 'combatPass' });
    // the Science Ship 1 and the Military World 1 + 3 Defense, see [[Defense]] 3; twice the 2m and more: a Rout
    expect(after.combat!.result).toMatchObject({ winner: 'p2', attack: 2, defense: 5, rout: true, loss: 0 });
    after = ok(after, 'p2', { type: 'combatDestroy', cards: [] });
    expect(after.log.at(-1)!.text).toBe('Total: 2m against 5d, B wins, Advantage 3, Rout');
    // a Rout costs the winner nothing: the World stays face up in its Star
    expect(after.cards[w].face).toBe('front');
    expect(after.cards[ship].face).toBe('damaged');
  });

  it('a Colony in the World slot gets Damaged, never Destroyed; elsewhere a World is Destroyed to the World discard', () => {
    const s = duel();
    // the World discard of a game without the Galaxy's Home, see [[EngineGaps]] 10
    delete s.homes.galaxy;
    const w = world(s, '12', 'World 2P');
    expect(damage(s, w)).toBeNull();
    expect(s.cards[w].face).toBe('damaged');
    // Damaged again it stays, the Star keeps it, see [[Star]] 4
    expect(damage(s, w)).toBeNull();
    expect(s.stars['12'].world).toBe(w);
    // moved out of the World slot it is like any Colony
    moveCard(s, w, { zone: 'slot', star: '12', row: 'structures', index: 0 });
    expect(damage(s, w)).toBe('WorldDiscard');
    expect(s.cards[w]).toBeUndefined();
    expect(s.worldDiscard).toEqual(['World 2P']);
    // the World deck run out, the discard is shuffled into a new one, see [[EngineGaps]] 10
    s.worldDeck = [];
    expect(drawWorld(s, 'p1').world).toBe('World 2P');
    expect(s.worldDiscard).toEqual([]);
  });

  it('the Attacker wins: the World is Damaged and stays, the Star is not Wild', () => {
    const s = duel();
    revealBetween(s, '21', [1]);
    toSlot(s, 'p2', 'Ship 1S', '12');
    const w = world(s, '12', 'World 2P');
    const ship = toSlot(s, 'p1', 'Ship 2M', '21');
    const fighter = toSlot(s, 'p1', 'Hero 2M', '21');
    let after = ok(s, 'p1', action({ kind: 'attack', starter: toHand(s, 'p1', 'Ship 1M'), source: '21', destination: '12', participants: [{ card: ship }, { card: fighter }] }));
    after = ok(after, 'p2', { type: 'combatPass' });
    after = ok(after, 'p1', { type: 'combatPass' });
    if (after.combat) after = ok(after, 'p1', { type: 'combatDestroy', cards: [] });
    expect(after.log.find((l) => l.text.startsWith('Total'))!.text).toMatch(/A wins/);
    expect(after.cards[w].face).toBe('damaged');
    expect(isWild(after, '12')).toBe(false);
    // a Recover mends it, it stays the Galaxy's, see [[World]] 1
    expect(after.cards[w].owner).toBe(GALAXY);
  });
  it('shows for Disrupt and for its Draw Plus, Immediate actions, see [[ImmediateAction]]', () => {
    let s = duel();
    toSlot(s, 'p1', 'Ship 2M', '12');
    const w = world(s, '12', 'World 6M');
    toHand(s, 'p2', 'Ship 2S');
    expect(immediateTechs(s, 'p1', w)).toEqual(['Disrupt']);
    s = ok(s, 'p1', { type: 'immediate', tech: 'Disrupt', card: w });
    expect(s.log.at(-1)!.text).toBe('Disrupt: W6m@S12w => W5m');
    expect(s.pending).toMatchObject({ kind: 'discard', player: 'p2' });

    s = duel();
    toSlot(s, 'p1', 'Ship 2M', '12');
    const c = world(s, '12', 'World 6C');
    expect(immediateTechs(s, 'p1', c)).toEqual(['Draw']);
    const hand = s.homes.p1.hand.length;
    s = ok(s, 'p1', { type: 'immediate', tech: 'Draw', card: c });
    expect(s.homes.p1.hand.length).toBe(hand + 1);
    expect(s.log.at(-1)!.text).toBe('Draw: W6c@S12w => W5c');
    expect(s.log.at(-1)!.lines![0]).toMatch(/^Drawn: \w+$/);
    const seen = viewFor(s, 'p2');
    expect(entryLines(seen, seen.log.at(-1)!).join('\n')).toContain('Drawn: 1 Unit');
    // the Weak End gives nothing, see [[GalaxyDeck]] Worlds 2
    expect(immediateTechs(s, 'p1', c)).toEqual([]);
  });

  it('a Goods Plus is a Goods Deposit: Extract takes Goods to the Source, nobody takes them in a Disputed Star', () => {
    const s = duel();
    toSlot(s, 'p1', 'Ship 2M', '12');
    world(s, '12', 'World 4C');
    const extract = action({
      kind: 'extract',
      starter: toHand(s, 'p1', 'Ship 2P'),
      starterUse: 'secondary',
      source: '12',
      destination: '12',
      participants: [{ card: toHand(s, 'p1', 'Ship 1P'), use: 'primary', end: 'strong' }],
    });
    const after = ok(s, 'p1', extract);
    expect(after.stars['12'].goods).toBe(1);
    expect(after.homes.p1.energy).toBe(0);
    expect(after.log.at(-1)!.text).toBe('Extract: +1g@S12 from W4c@S12w << 1p');
    expect(deposits(s, 'p1', '12', 'goods')).toEqual([{ uid: s.stars['12'].world, n: 1 }]);
    // Neither player controls the Star or captures its Colony.
    toSlot(s, 'p2', 'Ship 2S', '12');
    expect(deposits(s, 'p1', '12', 'goods')).toEqual([]);
    expect(deposits(s, 'p2', '12', 'goods')).toEqual([]);
    expect(deposits(s, GALAXY, '12', 'goods')).toEqual([{ uid: s.stars['12'].world, n: 1 }]);
  });
});

describe('Worlds are Colonies, see [[World]]', () => {
  it('a Star is Wild with no card in its World slot, see [[Wild]] 2; a game without the Galaxy also with no Structure', () => {
    const s = duel();
    expect(isWild(s, '12')).toBe(true);
    expect(isWild(s, '21')).toBe(false);
    toSlot(s, 'p1', 'Base 2M', '12');
    expect(isWild(s, '12')).toBe(true);
    delete s.homes.galaxy;
    expect(isWild(s, '12')).toBe(false);
  });

  it('a World enters and leaves the World slot as Cargo of a Move with Range 1, in its own Star too, never by a Shift', () => {
    let s = duel();
    const ship = toSlot(s, 'p1', 'Ship 4S', '12');
    const w = conquer(s, '12');
    const shift = action({ kind: 'manage', starter: toHand(s, 'p1', 'Ship 1S'), source: '12', destination: '12', manage: [{ op: 'shift', card: w, slot: 1 }] });
    expect(err(s, 'p1', shift)).toMatch(/a Shift never leaves the World slot/);
    const out = action({ kind: 'move', starter: toHand(s, 'p1', 'Ship 1C'), source: '12', destination: '12', participants: [{ card: ship }], cargo: [w] });
    s = ok(s, 'p1', out);
    expect(locate(s, w)).toMatchObject({ zone: 'slot', star: '12', row: 'structures' });
    expect(s.stars['12'].world).toBeNull();
    expect(s.log.at(-1)!.text).toBe('Move: S12[S4s@u1 + W2p@w] -> S12[S4s@u1 + W2p@s1] << 1r3l');
    // the World slot is empty: the Star is Wild again, its Structures still there, see [[Wild]] Notes 4
    expect(isWild(s, '12')).toBe(true);
    // back into the World slot: `@w` names it
    s.cards[ship].end = 'strong';
    moveCard(s, ship, { zone: 'slot', star: '12', row: 'units', index: 0 });
    toHand(s, 'p1', 'Ship 1C');
    const back = readMove(s, 'p1', 'Move: S12[S4s@u1 + W2p@s1] -> S12[S4s@u1 + W2p@w]\n    S1c@Hand:1c + S12[S4s@u1]');
    expect(back).toMatchObject({ action: { world: w, cargo: [w] } });
    s = ok(s, 'p1', back);
    expect(s.stars['12'].world).toBe(w);
  });

  it('upgrades a World into an own Colony, the World goes to the World discard', () => {
    let s = duel();
    // the World discard of a game without the Galaxy's Home, see [[EngineGaps]] 10
    delete s.homes.galaxy;
    const academy = uid(s, 'p1', 'Colony 2C');
    moveCard(s, academy, { zone: 'slot', star: '21', row: 'structures', index: 0 });
    placeWorld(s, '21', 'World 2C');
    const w = s.stars['21'].world!;
    put(s, 'p1', 'Colony 4C', { zone: 'factory', player: 'p1', pile: 3 });
    s = ok(
      s,
      'p1',
      action({ kind: 'upgrade', starter: toHand(s, 'p1', 'Hero 2M'), starterEnd: 'weak', starterUse: 'secondary', source: '21', destination: '21', participants: [{ card: academy }], upgrade: { old: w, pile: 3 } }),
    );
    expect(s.log.at(-1)!.text).toBe('Upgrade at Academy: W2c@S21w => C4c, W2c->WorldDiscard << 2c');
    // the Hub sets the Class, not the Upgrade page
    expect(s.log.at(-1)!.klass).toBe('C');
    expect(s.cards[s.stars['21'].world!]).toMatchObject({ def: 'Colony 4C', owner: 'p1' });
    expect(s.cards[w]).toBeUndefined();
    expect(s.worldDiscard).toEqual(['World 2C']);
  });

  it('upgrades a captured rival Structure, it goes back to its own Factory, see [[Upgrade]] 5.1, 7.2', () => {
    let s = duel();
    toSlot(s, 'p1', 'Ship 2M', '21');
    const captured = toSlot(s, 'p2', 'Colony 2C', '21');
    expect(cardController(s, captured)).toBe('p1');
    const fresh = put(s, 'p1', 'Colony 4C', { zone: 'factory', player: 'p1', pile: 3 });
    const academy = uid(s, 'p1', 'Colony 2C');
    const upgrade = action({ kind: 'upgrade', starter: toHand(s, 'p1', 'Hero 2M'), starterEnd: 'weak', starterUse: 'secondary', source: '21', destination: '21', participants: [{ card: academy }], upgrade: { old: captured, pile: 3, oldTo: 1 } });
    const before = structuredClone(s);
    s = ok(s, 'p1', upgrade);
    expect(s.homes.p2.factory[1].cards.at(-1)).toBe(captured);
    expect(s.cards[captured].owner).toBe('p2');
    expect(s.cards[fresh].owner).toBe('p1');
    expect(locate(s, fresh)).toMatchObject({ zone: 'slot', star: '21' });
    expect(s.log.at(-1)!.text).toContain('-> B.Fac2');
    const { text, lines } = s.log.at(-1)!;
    expect(readMove(before, 'p1', [text, ...lines!].join('\n'))).toMatchObject({ type: 'action', action: { upgrade: { old: captured, pile: 3, oldTo: 1 } } });
  });

  it('a `+1Power` gives to an Action of any Class', () => {
    const s = duel();
    moveCard(s, uid(s, 'p1', 'Colony 2C'), { zone: 'factory', player: 'p1', pile: 3 });
    placeWorld(s, '21', 'World 4C');
    const w = s.stars['21'].world!;
    s.cards[w].end = 'weak';
    put(s, 'p1', 'Ship 2M', { zone: 'factory', player: 'p1', pile: 0 });
    const starter = toHand(s, 'p1', 'Ship 1P');
    const after = ok(s, 'p1', action({ kind: 'create', starter, source: '21', destination: '21', participants: [{ card: uid(s, 'p1', 'Base 2P') }, { card: w }], create: { piles: [0] } }));
    expect(after.log.at(-1)!.lines![0]).toContain('W3c@w:1Power] = 3p');
  });
});

describe('World Abilities read back, see [[Notation]] Reading', () => {
  it('reads Draw and Disrupt shown from a World, not the Draw phase', () => {
    const s = duel();
    toSlot(s, 'p1', 'Ship 2M', '12');
    placeWorld(s, '12', 'World 6C');
    expect(readMove(s, 'p1', 'Draw: W6c@S12w')).toEqual({ type: 'immediate', tech: 'Draw', card: 'w12' });
    expect(() => readMove(s, 'p1', 'Draw: S1p,S2m')).toThrow(/the card shown/);
  });
});

describe('Landing and Teleport', () => {
  /** a Landing by a Hand starter: its Range only, no Power, see [[Landing]] 4 */
  const landing = (s: State, land: string[], a: Partial<ActionDecl> = {}) =>
    action({ kind: 'landing', starter: toHand(s, 'p1', 'Ship 1S'), source: '21', destination: '21', land, ...a });

  it('puts own Units of the Destination into Discard, the starter Depletes', () => {
    let s = duel();
    const ship = toSlot(s, 'p1', 'Ship 2M', '21');
    const tool = toSlot(s, 'p1', 'Tool 1M', '21');
    expect(offeredActions(s, 'p1', [{ card: tool }])).toContain('landing');
    const move = landing(s, [ship, tool]);
    s = ok(s, 'p1', move);
    expect(locate(s, ship)).toMatchObject({ zone: 'discard', player: 'p1' });
    expect(locate(s, tool)).toMatchObject({ zone: 'discard', player: 'p1' });
    expect(s.homes.p1.discard).toContain((move as { action: ActionDecl }).action.starter);
    expect(s.log.at(-1)!.text).toMatch(/^Landing: S2m@S21u\d,T1m@S21u\d -> Discard$/);
  });

  it('leaves a Hidden Unit Hidden: a Target takes no part, the rival sees no name', () => {
    const s = duel();
    const ship = toSlot(s, 'p1', 'Ship 2M', '21');
    s.cards[ship].face = 'hidden';
    const after = ok(s, 'p1', landing(s, [ship]));
    expect(after.cards[ship]).toMatchObject({ face: 'front', end: 'strong' });
    expect(after.log.at(-1)!.seen?.text).toMatch(/^Landing: Hidden Unit@S21u\d -> Discard$/);
  });

  it('refuses a wreck, a rival or Hand card, a participant and another Star than the Destination', () => {
    const s = duel();
    const wreck = toSlot(s, 'p1', 'Ship 2M', '21');
    s.cards[wreck].face = 'damaged';
    expect(err(s, 'p1', landing(s, [wreck]))).toMatch(/Damaged: a wreck doesn't land/);
    expect(err(s, 'p1', landing(s, [toSlot(s, 'p2', 'Ship 1M', '00')], { destination: '00' }))).toMatch(/isn't yours to land/);
    expect(err(s, 'p1', landing(s, [toHand(s, 'p1', 'Ship 4M')]))).toMatch(/Landing takes Units on the Field/);
    const ship = toSlot(s, 'p1', 'Ship 1M', '21');
    expect(err(s, 'p1', landing(s, [ship], { participants: [{ card: ship }] }))).toMatch(/takes part in the Landing, it can't land/);
    expect(err(s, 'p1', landing(s, [ship], { destination: '00' }))).toMatch(/direct Landing to the Star of its Units/);
    expect(err(s, 'p1', landing(s, []))).toMatch(/select the Units to land/);
  });

  describe('Teleport', () => {
    /** World 6P prints Teleport, own Ship in its Star keeps it controlled */
    const setup = () => {
      const s = duel();
      const world = conquer(s, '12', 'World 6P');
      toSlot(s, 'p1', 'Ship 4P', '12');
      const ship = toSlot(s, 'p1', 'Ship 2M', '12');
      const teleport = (to: NonNullable<ActionDecl['teleport']>['to'], a: Partial<ActionDecl> = {}) =>
        landing(s, [ship], { source: '12', destination: '12', participants: [{ card: world }], teleport: { card: ship, to }, ...a });
      return { s, world, ship, teleport };
    };

    it('sends a landed Unit into a free Slot of a Star active for the player, with no route', () => {
      const { s, world, ship, teleport } = setup();
      const after = ok(s, 'p1', teleport({ zone: 'slot', star: '21' }));
      expect(locate(after, ship)).toMatchObject({ zone: 'slot', star: '21', row: 'units' });
      expect(after.log.at(-1)!.text).toMatch(/^Landing with Teleport: S2m@S12u\d -> S21u\d$/);
      // the World takes part and Depletes, see [[Deplete]]
      expect(after.cards[world].end).toBe('weak');
      expect(err(s, 'p1', teleport({ zone: 'slot', star: '00' }))).toMatch(/Teleport goes to a Star active for you/);
    });

    it('sends it into Hand or on top of the Reserve, the others go to Discard', () => {
      const { s, ship, teleport } = setup();
      expect(ok(s, 'p1', teleport({ zone: 'hand' })).homes.p1.hand).toContain(ship);
      const top = ok(s, 'p1', teleport({ zone: 'reserve' }));
      expect(top.homes.p1.reserve.at(-1)).toBe(ship);
      expect(top.log.at(-1)!.text).toMatch(/^Landing with Teleport: S2m@S12u\d -> Reserve$/);
      const tool = toSlot(s, 'p1', 'Tool 1M', '12');
      const both = ok(s, 'p1', teleport({ zone: 'hand' }, { land: [ship, tool] }));
      expect(locate(both, tool)).toMatchObject({ zone: 'discard' });
      expect(both.log.at(-1)!.text).toMatch(/^Landing with Teleport: S2m@S12u\d -> Hand, T1m@S12u\d -> Discard$/);
    });

    it('needs a participant with Teleport and one of the landed Units', () => {
      const { s, ship, teleport } = setup();
      expect(err(s, 'p1', teleport({ zone: 'hand' }, { participants: [] }))).toMatch(/Teleport needs a participant with Teleport/);
      const other = toSlot(s, 'p1', 'Ship 1M', '12');
      expect(err(s, 'p1', teleport({ zone: 'hand' }, { land: [other] }))).toMatch(/Teleport sends one of the landed Units/);
      expect(ship).toBeTruthy();
    });
  });
});
