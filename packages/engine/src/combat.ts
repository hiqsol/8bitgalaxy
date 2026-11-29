// [[Combat]]: commit, alternate add or pass, reveal, resolve; see RulesReview P28, Guidance G5-G7.
import { deplete, depleteNote, type Gone, rangeNeeded, routeRules } from './actions';
import {
  card,
  controller,
  fieldCardsIn,
  freeSlot,
  isActiveFor,
  isWild,
  locate,
  moveCard,
  onField,
  opponentOf,
  publicName,
  starOf,
} from './board';
import { boostNote, checkTokens, spendTokens, tokensOf } from './boost';
import { endOf, isActor, isStructure, typeOf } from './cards';
import { ancientsNote, discardAncients, discardWorld, drawAncients, drawWorld, placeWorld, toDiscard } from './conquest';
import { check } from './errors';
import { distance } from './field';
import { amounts, bareNote, cardName, groupNote, markOf, noteAt, placeNote } from './notation';
import { abilitiesInUse, plusOf, type Pool, powerOf } from './pool';
import { cat, joinTwo, lit, record, two, type Two } from './record';
import { GALAXY } from './scenario';
import { show } from './tech';
import { checkGoals } from './turn';
import type { ActionDecl, Combat, CombatEntry, PlayerId, State } from './types';

/** A conquest that found no World: the first line and the World line, no Combat, see [[Wild]] 3.1 */
export interface NoConquest {
  first: Two;
  world: Two;
}

/** Start the Combat of an Attack; a conquest that draws no World starts none and tells so */
export function startCombat(state: State, player: PlayerId, decl: ActionDecl, pool: Pool, parts: Two): NoConquest | null {
  const target = state.stars[decl.destination];
  check(target, 'Attack is directed to a Star');
  check(!decl.conquest || isWild(state, target.id), `${decl.destination} is not Wild: there is nothing to conquer`);
  const direct = pool.contributions.filter((c) => c.mode === 'direct');
  check(
    direct.some((c) => isActor(card(state, c.card)) && c.klass === 'M'),
    'at least one direct participant must be a Military Actor',
  );
  if (decl.source !== decl.destination) {
    const rules = routeRules(state, player, pool, true);
    for (const g of pool.groups) {
      const d = distance(state, g.star, decl.destination, rules);
      check(d <= g.range, `the group at ${g.star} can't reach ${decl.destination}: Range ${g.range}`);
    }
  }
  const rival = opponentOf(state, player);
  // the rival's cards, its Colony in the World slot too, see [[Star]] 4
  const rivals = fieldCardsIn(state, target.id).filter((c) => c.owner === rival && c.face !== 'damaged');
  // a Wild Star with no rival cards is conquered, with them the Attacker chooses, see [[Wild]] 3
  const conquest = isWild(state, target.id) && (!!decl.conquest || !rivals.length);
  check(conquest || rivals.length > 0, `${decl.destination} has no rival cards to attack`);
  // the Galaxy's Colonies, the World first, defend a Star the rival controls, see [[World]] 6
  const galaxy = controller(state, target.id) === rival ? fieldCardsIn(state, target.id).filter((c) => c.owner === GALAXY && c.face !== 'damaged') : [];
  const defenders = conquest ? [] : [...rivals, ...galaxy];
  const defender = conquest ? GALAXY : rival;
  const r = decl.source === decl.destination ? 0 : rangeNeeded(state, pool, decl.destination, routeRules(state, player, pool, true));
  const attackers = direct.filter((c) => starOf(state, c.card) === decl.source).map((c) => c.card);
  const from = two(player, (sees) => groupNote(state, decl.source, attackers, player, sees));
  const range = r ? ` << ${r}r` : '';

  let won: Combat['conquest'];
  const worldLines: Two[] = [];
  if (conquest) {
    const draw = drawWorld(state, player);
    const under = draw.unmet.length ? [`${draw.unmet.map((def) => cardName(def)).join(',')}->WorldDiscard`] : [];
    if (!draw.world) {
      state.turn.played++;
      return { first: cat('Attack: ', from, ` -> S${target.id}${range}`), world: lit(`World: ${[...under, 'none met'].join(', ')}`) };
    }
    worldLines.push(lit(`World: ${[...under, cardName(draw.world)].join(', ')}`));
    if (draw.shown.length) worldLines.push(lit(`Shown: ${show(state, player, draw.shown)}`));
    won = { world: draw.world, ancients: drawAncients(state, draw.world) };
  }

  const entries: CombatEntry[] = [];
  for (const c of pool.contributions) {
    // a Power boost adds to the Combat power, the Goods of the Source pay a part, see [[Combat]] 6
    const power = c.boost?.to === 'power' ? c.boost.tokens : [];
    const goods = tokensOf(power.filter((t) => t.goods !== undefined));
    entries.push({
      card: c.card,
      side: player,
      mode: c.mode,
      use: c.mode === 'support' ? (c.starter ? decl.starterUse : decl.participants.find((p) => p.card === c.card)?.use) : undefined,
      end: c.end,
      // a Hand card joins face up, only a Hidden Field card joins Hidden, see [[Stealth]] Note 2
      secret: card(state, c.card).face === 'hidden',
      boost: tokensOf(power),
      ...(goods ? { goods } : {}),
    });
  }
  // the defending participants are all the defender's cards in the target IPS, P28 a
  for (const c of defenders) entries.push({ card: c.uid, side: defender, mode: 'direct', end: c.end, secret: c.face === 'hidden', boost: 0 });

  spendTokens(state, player, pool.spend);
  state.turn.played++;
  // the Ancients come face up before the first round, named by their Defense: `S01[A1,A3]`, see [[Notation]]
  const to = won ? lit(`S${target.id}[${ancientsNote(won.ancients)}]`) : two(player, (sees) => groupNote(state, target.id, defenders.map((c) => c.uid), player, sees));
  const e = record(state, player, cat('Attack: ', from, ' -> ', to, range), [parts, ...worldLines]);
  state.combat = {
    attacker: player,
    defender,
    source: decl.source,
    target: decl.destination,
    starter: decl.starter,
    entries,
    // the Ancients add nothing and always pass: the Attacker acts alone, see [[Ancient]] 5
    toAct: won ? player : defender,
    passes: 0,
    phase: 'commit',
    lines: 0,
    play: e.play,
    ...(won ? { conquest: won } : {}),
  };
  return null;
}

/** A line of a [[Combat round]], two lines to a round; an answer shares the round of the line it answers */
export function combatLog(state: State, player: PlayerId, first: Two, lines: Two[] = [], counts = true): void {
  const combat = state.combat!;
  const n = combat.lines ?? 0;
  record(state, player, first, lines, { play: combat.play ?? state.turn.line ?? state.turn.played, round: Math.floor(n / 2) + 1 });
  // against the Ancients a line of the Attacker is a whole round
  if (counts) combat.lines = n + (combat.conquest ? 2 : 1);
}

/** The round after the last one, for the result */
const resultRound = (combat: Combat) => Math.ceil((combat.lines ?? 0) / 2) + 1;

/** The Star whose Goods a side spends in a Combat: the Defender's at the target, the Attacker's at its Source, see [[Goods]] 5.2 */
/** The Star whose Goods pay a side's boost: the Defender's at the target, the Attacker's at its Source, see [[Goods]] 5.2 */
export const goodsStar = (combat: Combat, side: PlayerId) => (side === combat.attacker ? combat.source : combat.target);

/** What a Combat card gives: `2m` to the attack, `1d` to the defense, its [[Boost]]: `1d+e1d`, `2m+g1m@S00` */
function entryGives(state: State, combat: Combat, e: CombatEntry): string {
  const attacks = e.side === combat.attacker;
  const n = attacks ? { m: attackOf(state, e) } : { d: defenseOf(state, e) };
  const goods = e.goods ?? 0;
  const tokens = [...(e.boost > goods ? [{ n: e.boost - goods }] : []), ...(goods ? [{ n: goods, goods: goodsStar(combat, e.side) }] : [])];
  return amounts(n) + boostNote(tokens, attacks ? 'm' : 'd');
}

/** A card boosts not more than its own Combat power, a Hidden one up to 1, see [[Combat]] 6.2 */
export function combatBoostLimit(state: State, combat: Combat, e: CombatEntry): number {
  if (e.secret) return 1;
  return e.side === combat.attacker ? attackOf(state, e) : defenseOf(state, e);
}

function requireToAct(state: State, player: PlayerId, phase: Combat['phase']): Combat {
  const combat = state.combat;
  check(combat, 'no Combat');
  check(combat.phase === phase, phase === 'commit' ? 'the Combat is resolved' : 'the Combat is not resolved yet');
  check(combat.toAct === player, 'not your move in the Combat');
  return combat;
}

/** Add one card: from Hand face up, or a Field card, a Hidden one stays Hidden */
export function combatAdd(state: State, player: PlayerId, move: { card: string; end?: 'strong' | 'weak'; use?: CombatEntry['use']; boost?: number; goods?: number }): void {
  const combat = requireToAct(state, player, 'commit');
  check(!combat.entries.some((e) => e.card === move.card), 'the card takes part already');
  check(isActiveFor(state, move.card, player), 'the card is not active for you');
  const c = card(state, move.card);
  const loc = locate(state, move.card);
  const energy = move.boost ?? 0;
  const goods = move.goods ?? 0;
  check(Number.isInteger(energy) && energy >= 0 && Number.isInteger(goods) && goods >= 0, 'a boost is a whole number of tokens');
  const star = goodsStar(combat, player);
  const spend = { energy, goods: goods ? { [star]: goods } : {} };
  checkTokens(state, player, spend, [star]);
  const boost = energy + goods;
  let entry: CombatEntry;
  if (loc.zone === 'hand') {
    check(move.end && move.use, 'a Hand supporter needs an End and the ability it gives');
    check(isActor(c), 'only Actors join from Hand');
    entry = { card: move.card, side: player, mode: 'support', use: move.use, end: move.end, secret: false, boost };
  } else {
    const star = starOf(state, move.card)!;
    if (star === combat.target) {
      entry = { card: move.card, side: player, mode: 'direct', end: c.end, secret: c.face === 'hidden', boost };
    } else {
      check(move.use, 'a remote supporter needs the ability it gives');
      const d = distance(state, star, combat.target);
      const range = isActor(c) ? endOf(c).level : 0;
      check(d <= range, `${publicName(state, move.card)} can't reach ${combat.target}`);
      entry = { card: move.card, side: player, mode: 'support', use: move.use, end: c.end, secret: c.face === 'hidden', boost };
    }
  }
  if (goods) entry.goods = goods;
  const limit = combatBoostLimit(state, combat, entry);
  check(boost <= limit, `${publicName(state, move.card)} boosts by up to its Combat power ${limit}, not ${boost}`);
  spendTokens(state, player, spend);
  combat.entries.push(entry);
  combat.passes = 0;
  combat.toAct = other(combat, player);
  const gives = entryGives(state, combat, entry);
  combatLog(state, player, cat('adds: ', two(player, (sees) => noteAt(state, move.card, player, sees, { gives: sees === player || !entry.secret ? gives : undefined }))));
}

export function combatPass(state: State, player: PlayerId): void {
  const combat = requireToAct(state, player, 'commit');
  combat.passes++;
  combatLog(state, player, lit('passes'));
  if (combat.passes >= 2 || combat.conquest) resolveCombat(state);
  else combat.toAct = other(combat, player);
}

/** [[Retreat]]: finish the Combat, own participants are Depleted, not Damaged */
export function combatRetreat(state: State, player: PlayerId): void {
  const combat = requireToAct(state, player, 'commit');
  const has = combat.entries.some(
    (e) => e.side === player && abilitiesFor(state, e).some((a) => a.kind === 'tech' && a.tech === 'Retreat'),
  );
  check(has, 'Retreat needs a participant with Retreat');
  const shown = revealAll(state, combat);
  const out = depleteAll(state, combat, (e) => e.mode === 'support' || e.side === player || (e.card === combat.starter && !!state.cards[e.card]));
  const gone = joinTwo([...(combat.conquest ? [lit(endConquest(state, combat, false))] : []), ...(out ? [out] : [])], ', ');
  combatLog(state, player, lit('retreats'), [...shown, ...(gone.own ? [cat('Outcome: ', gone)] : [])]);
  endCombat(state);
}

/** Deplete the Combat cards that `which` picks: the Deplete text */
function depleteAll(state: State, combat: Combat, which: (e: CombatEntry) => boolean): Two | null {
  const player = combat.attacker;
  const units: Gone[] = [];
  const turned: Two[] = [];
  for (const e of combat.entries) {
    if (!which(e) || !state.cards[e.card]) continue;
    const loc = locate(state, e.card);
    if (loc.zone !== 'hand' && !onField(loc)) continue;
    const c = card(state, e.card);
    const structure = isStructure(c);
    if (!structure && c.face === 'damaged') continue;
    const before = two(player, (sees) => bareNote(state, e.card, player, sees, { end: loc.zone === 'hand' ? e.end : undefined, mark: structure }));
    deplete(state, e.card);
    if (structure) turned.push(cat(before, '=>', two(player, (sees) => bareNote(state, e.card, player, sees))));
    else units.push({ owner: c.owner, note: before });
  }
  return depleteNote(state, player, units, turned);
}

/** Who acts after the player: against the Ancients the Attacker again */
const other = (combat: Combat, player: PlayerId) => (combat.conquest || player !== combat.attacker ? combat.attacker : combat.defender);

/**
 * The World and the Ancients after a conquest: a won one puts the World into the Star, a lost one
 * to the World discard, the Ancients go to their discard, see [[Wild]] 3.3-3.4, [[Ancient]] 6
 */
function endConquest(state: State, combat: Combat, won: boolean): string {
  const { world, ancients } = combat.conquest!;
  const name = cardName(world);
  if (won) placeWorld(state, combat.target, world);
  else toDiscard(state, [world]);
  discardAncients(state, ancients);
  return `${won ? `${name} -> S${combat.target}w` : `${name}->WorldDiscard`}, ${ancientsNote(ancients)}->AncientDiscard`;
}

function abilitiesFor(state: State, e: CombatEntry) {
  return abilitiesInUse(state, e.card, e.end ?? card(state, e.card).end, e.mode, e.use);
}

/** [[AttackPower]] of an entry: power of its Military abilities in use, a `+1power` of any End too */
export function attackOf(state: State, e: CombatEntry): number {
  const c = card(state, e.card);
  const abilities = abilitiesFor(state, e);
  return (endOf(c, e.end ?? c.end).klass === 'M' ? powerOf(abilities) : 0) + plusOf(abilities, 'anypower');
}

/** [[Defense]] = AttackPower, at least 1, plus `+N Defense`, see Guidance G6 */
export function defenseOf(state: State, e: CombatEntry): number {
  return Math.max(1, attackOf(state, e)) + plusOf(abilitiesFor(state, e), 'defense');
}

export function combatTotals(state: State, combat: Combat): { attack: number; defense: number } {
  let attack = 0;
  let defense = 0;
  for (const e of combat.entries) {
    if (e.side === combat.attacker) attack += attackOf(state, e) + e.boost;
    else defense += defenseOf(state, e) + e.boost;
  }
  // an Ancient defends with its Level, see [[Ancient]] 2
  for (const level of combat.conquest?.ancients ?? []) defense += level;
  return { attack, defense };
}

/** Reveal the Hidden Combat cards: the `Reveal` line */
function revealAll(state: State, combat: Combat): Two[] {
  const shown: string[] = [];
  for (const e of combat.entries) {
    e.secret = false;
    const c = card(state, e.card);
    if (c.face === 'hidden') {
      c.face = 'front';
      shown.push(noteAt(state, e.card, combat.attacker, null));
    }
  }
  return shown.length ? [lit(`Reveal: ${shown.join(',')}`)] : [];
}

function resolveCombat(state: State): void {
  const combat = state.combat!;
  combat.reveal = revealAll(state, combat).map((t) => t.own);
  const { attack, defense } = combatTotals(state, combat);
  // a tie goes to the defender
  const winner = attack > defense ? combat.attacker : combat.defender;
  const advantage = Math.abs(attack - defense);
  combat.result = { winner, attack, defense, advantage };
  const savable = combat.entries.filter((e) => e.side === winner && e.mode === 'direct' && level(state, e.card) <= advantage);
  if (savable.length) {
    combat.phase = 'save';
    combat.toAct = winner;
  } else {
    finishCombat(state, []);
  }
}

const level = (state: State, uid: string) => endOf(card(state, uid)).level;

/** Winner saves direct participants with total Level not more than the advantage */
export function combatSave(state: State, player: PlayerId, cards: string[]): void {
  const combat = requireToAct(state, player, 'save');
  const own = new Set(combat.entries.filter((e) => e.side === player && e.mode === 'direct').map((e) => e.card));
  check(cards.every((uid) => own.has(uid)), 'save only your own direct participants');
  check(new Set(cards).size === cards.length, 'save a card once');
  const total = cards.reduce((n, uid) => n + level(state, uid), 0);
  check(total <= combat.result!.advantage, `saved Levels ${total} are over the advantage ${combat.result!.advantage}`);
  finishCombat(state, cards);
}

function finishCombat(state: State, saved: string[]): void {
  const combat = state.combat!;
  const player = combat.attacker;
  const result = combat.result!;
  // a won Attack pays the Energy of the Attacker's Military participants, see [[Energy]] 3, [[Plus]] 4
  const direct = combat.entries.filter((e) => e.mode === 'direct');
  const bare = (uid: string) => two(player, (sees) => bareNote(state, uid, player, sees));
  const outcome: Two[] = [];
  if (saved.length) outcome.push(cat(joinTwo(saved.map(bare), ','), ' saved'));
  const damaged: Two[] = [];
  for (const e of direct) {
    if (saved.includes(e.card)) continue;
    const before = bare(e.card);
    const fac = damage(state, e.card);
    if (fac) outcome.push(cat(before, ` -> ${fac}`));
    else if (card(state, e.card).face === 'damaged') damaged.push(before);
  }
  if (damaged.length) outcome.push(cat(joinTwo(damaged, ','), ' Damaged'));

  const moves: Two[] = [];
  if (result.winner === combat.attacker) {
    // surviving attacking Units move to free Slots of the target, the rest stay
    const target = state.stars[combat.target];
    for (const e of direct) {
      const c = card(state, e.card);
      if (e.side !== combat.attacker || c.face === 'damaged' || !isActor(c) || !state.cards[e.card]) continue;
      if (starOf(state, e.card) === combat.target) continue;
      const index = freeSlot(target, 'units');
      if (index < 0) continue;
      moveCard(state, e.card, { zone: 'slot', star: target.id, row: 'units', index });
      moves.push(cat(bare(e.card), ` -> ${placeNote(state, locate(state, e.card), player)}`));
    }
  }
  // a Field starter depletes even when it fought, see [[Starter]]
  const out = depleteAll(state, combat, (e) => e.mode === 'support' || (e.card === combat.starter && !!state.cards[e.card]));
  const conquered = combat.conquest ? endConquest(state, combat, result.winner === combat.attacker) : null;
  const lines: Two[] = (combat.reveal ?? []).map(lit);
  if (outcome.length) lines.push(cat('Outcome: ', joinTwo(outcome, ', ')));
  const gone = [...(conquered ? [lit(conquered)] : []), ...(out ? [out] : [])];
  const after = [...(moves.length ? [joinTwo(moves, ', ')] : []), ...(gone.length ? [joinTwo(gone, ', ')] : [])];
  if (after.length) lines.push(joinTwo(after, '; '));
  const first = `Total: ${result.attack}m against ${result.defense}d, ${markOf(state, result.winner)} wins, Advantage ${result.advantage}`;
  record(state, player, lit(first), lines, { play: combat.play ?? state.turn.line ?? state.turn.played, round: resultRound(combat) });
  endCombat(state);
}

function endCombat(state: State): void {
  state.combat = null;
  checkGoals(state);
}

/**
 * [[Damaged]]: a Damaged card that gets Damaged again is [[Destroyed]]: where it goes; a Colony in
 * the World slot is never Destroyed, it stays Damaged, see [[Star]] 4
 */
export function damage(state: State, uid: string): string | null {
  const c = card(state, uid);
  const loc = locate(state, uid);
  if (!onField(loc)) return null;
  // a Hyperstructure stays Damaged too, see [[Hyperstructure]] 7
  if (c.face === 'damaged' && loc.zone === 'slot' && typeOf(c) !== 'Hyperstructure') return destroy(state, uid, state.combat?.attacker ?? state.turn.player);
  c.face = 'damaged';
  return null;
}

/**
 * [[Destroyed]]: to the top of the faction's Factory pile of its Type, the pile as the line of `line`
 * writes it; a World of the Galaxy to the World discard, see [[Destroy]] 1.2
 */
export function destroy(state: State, uid: string, line: PlayerId, to?: number): string {
  const c = card(state, uid);
  check(locate(state, uid).zone !== 'world', 'a Colony in the World slot is never Destroyed, see [[Star]] 4');
  check(typeOf(c) !== 'Hyperstructure', 'a Hyperstructure is never Destroyed, see [[Hyperstructure]] 7');
  if (c.owner === GALAXY) {
    discardWorld(state, uid);
    return 'WorldDiscard';
  }
  // on a Factory pile of the player's choice, by default its type's; a Tool has none, the first, see [[Destroy]] 1.1
  const piles = state.homes[c.owner].factory;
  const pile = to !== undefined && piles[to] ? to : Math.max(0, piles.findIndex((p) => p.type === typeOf(c)));
  moveCard(state, uid, { zone: 'factory', player: c.owner, pile });
  c.face = 'front';
  c.end = 'strong';
  delete c.known;
  return placeNote(state, locate(state, uid), line);
}
