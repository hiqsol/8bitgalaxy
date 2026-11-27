// [[Combat]]: commit, alternate add or pass, reveal, resolve; see RulesReview P28, Guidance G5-G7.
import { deplete, depleteNote, type Gone, rangeNeeded, routeRules } from './actions';
import {
  card,
  cardsIn,
  freeSlot,
  isActiveFor,
  locate,
  moveCard,
  opponentOf,
  publicName,
  starOf,
} from './board';
import { boostNote, checkTokens, spendTokens, tokensOf } from './boost';
import { endOf, isActor, isStructure, typeOf } from './cards';
import { check } from './errors';
import { distance } from './field';
import { amounts, bareNote, groupNote, markOf, noteAt, placeNote } from './notation';
import { abilitiesInUse, plusOf, type Pool, powerOf } from './pool';
import { cat, joinTwo, lit, record, two, type Two } from './record';
import { checkGoals } from './turn';
import type { ActionDecl, Combat, CombatEntry, PlayerId, State } from './types';

export function startCombat(state: State, player: PlayerId, decl: ActionDecl, pool: Pool, parts: Two): void {
  const target = state.stars[decl.destination];
  check(target, 'Attack is directed to a Star');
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
  const defender = opponentOf(state, player);
  const defenders = cardsIn(state, target.id).filter((c) => c.owner === defender && c.face !== 'damaged');
  check(defenders.length > 0, `${decl.destination} has no rival cards to attack`);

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
  const attackers = direct.filter((c) => starOf(state, c.card) === decl.source).map((c) => c.card);
  const from = two(player, (sees) => groupNote(state, decl.source, attackers, player, sees));
  const to = two(player, (sees) => groupNote(state, target.id, defenders.map((c) => c.uid), player, sees));
  const r = decl.source === decl.destination ? 0 : rangeNeeded(state, pool, decl.destination, routeRules(state, player, pool, true));
  const e = record(state, player, cat('Attack: ', from, ' -> ', to, r ? ` << ${r}r` : ''), [parts]);
  state.combat = {
    attacker: player,
    defender,
    source: decl.source,
    target: decl.destination,
    starter: decl.starter,
    entries,
    toAct: defender,
    passes: 0,
    phase: 'commit',
    lines: 0,
    play: e.play,
  };
}

/** A line of a [[Combat round]], two lines to a round; an answer shares the round of the line it answers */
export function combatLog(state: State, player: PlayerId, first: Two, lines: Two[] = [], counts = true): void {
  const combat = state.combat!;
  const n = combat.lines ?? 0;
  record(state, player, first, lines, { play: combat.play ?? state.turn.line ?? state.turn.played, round: Math.floor(n / 2) + 1 });
  if (counts) combat.lines = n + 1;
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
  if (combat.passes >= 2) resolveCombat(state);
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
  combatLog(state, player, lit('retreats'), [...shown, ...(out ? [cat('Outcome: ', out)] : [])]);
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
    if (loc.zone !== 'hand' && loc.zone !== 'slot') continue;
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

const other = (combat: Combat, player: PlayerId) => (player === combat.attacker ? combat.defender : combat.attacker);

function abilitiesFor(state: State, e: CombatEntry) {
  return abilitiesInUse(state, e.card, e.end ?? card(state, e.card).end, e.mode, e.use);
}

/** [[AttackPower]] of an entry: power of its Military abilities in use */
export function attackOf(state: State, e: CombatEntry): number {
  const c = card(state, e.card);
  if (endOf(c, e.end ?? c.end).klass !== 'M') return 0;
  return powerOf(abilitiesFor(state, e));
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
  if (result.winner === player) state.homes[player].energy += energyOfAttack(state, combat);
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
  const lines: Two[] = (combat.reveal ?? []).map(lit);
  if (outcome.length) lines.push(cat('Outcome: ', joinTwo(outcome, ', ')));
  const after = [...(moves.length ? [joinTwo(moves, ', ')] : []), ...(out ? [out] : [])];
  if (after.length) lines.push(joinTwo(after, '; '));
  const first = `Total: ${result.attack}m against ${result.defense}d, ${markOf(state, result.winner)} wins, Advantage ${result.advantage}`;
  record(state, player, lit(first), lines, { play: combat.play ?? state.turn.line ?? state.turn.played, round: resultRound(combat) });
  endCombat(state);
}

function energyOfAttack(state: State, combat: Combat): number {
  return combat.entries
    .filter((e) => e.side === combat.attacker && state.cards[e.card] && endOf(card(state, e.card), e.end ?? card(state, e.card).end).klass === 'M')
    .reduce((n, e) => n + plusOf(abilitiesFor(state, e), 'energy'), 0);
}

function endCombat(state: State): void {
  state.combat = null;
  checkGoals(state);
}

/** [[Damaged]]: a Damaged card that gets Damaged again is [[Destroyed]]: the Factory pile it goes to */
export function damage(state: State, uid: string): string | null {
  const c = card(state, uid);
  if (locate(state, uid).zone !== 'slot') return null;
  if (c.face === 'damaged') return destroy(state, uid, state.combat?.attacker ?? state.turn.player);
  c.face = 'damaged';
  return null;
}

/** [[Destroyed]]: to the top of the faction's Factory pile of its Type, the pile as the line of `line` writes it */
export function destroy(state: State, uid: string, line: PlayerId): string {
  const c = card(state, uid);
  const pile = state.homes[c.owner].factory.findIndex((p) => p.type === typeOf(c));
  moveCard(state, uid, { zone: 'factory', player: c.owner, pile });
  c.face = 'front';
  c.end = 'strong';
  delete c.known;
  return placeNote(state, locate(state, uid), line);
}
