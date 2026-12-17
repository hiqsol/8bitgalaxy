// [[Combat]]: commit, alternate add or pass, reveal, resolve; see RulesReview P28, Guidance G5-G7.
import { deplete, depleteNote, type Gone, goodsRoom, rangeNeeded, routeRules } from './actions';
import {
  card,
  controller,
  fieldCardsIn,
  freeSlot,
  isActiveFor,
  isWild,
  jammedFor,
  locate,
  moveCard,
  onField,
  opponentOf,
  publicName,
  starOf,
} from './board';
import { boostNote, checkTokens, goodsAt, spendTokens, tokensOf } from './boost';
import { endOf, isActor, isHero, isStructure, typeOf } from './cards';
import { ancientsNote, discardAncients, discardWorld, drawAncients, drawWorld, placeWorld, toDiscard } from './conquest';
import { askRival, drawGalaxy, drawWorld as drawGalaxyWorld, galaxyDefenders, guardsOf, hasGalaxy, layWorld, wake } from './galaxy';
import { check } from './errors';
import { distance } from './field';
import { amounts, bareNote, cardName, groupNote, markOf, noteAt, placeNote } from './notation';
import { abilitiesInUse, hasTech, otherPowerOf, overloads, plusOf, type Pool, powerOf } from './pool';
import { cat, joinTwo, lit, record, two, type Two } from './record';
import { GALAXY } from './scenario';
import { show } from './tech';
import { checkGoals } from './turn';
import type { ActionDecl, Combat, CombatEntry, Klass, PlayerId, State } from './types';

/** A conquest that found no World: the first line and the World line, no Combat, see [[EngineGaps]] 10 */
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
  const variant = decl.variant;
  if (variant) check(hasTech(pool, variant), `${variant} needs a participant with ${variant}`);
  // the rival's cards, its Colony in the World slot too, see [[Star]] 4
  const rivals = fieldCardsIn(state, target.id).filter((c) => c.owner === rival && c.face !== 'damaged');
  // a Wild Star with no rival cards is conquered, with them the Attacker chooses, see [[Wild]] 3
  const conquest = isWild(state, target.id) && (!!decl.conquest || !rivals.length);
  const galaxyMode = hasGalaxy(state);
  // an Attack on a **Stronghold**, a Star the Galaxy controls: the Galaxy defends, see [[Galaxy]] 5.3
  const stronghold = galaxyMode && !conquest && controller(state, target.id) === GALAXY;
  check(conquest || stronghold || rivals.length > 0, `${decl.destination} has no rival cards to attack`);
  check(!variant || (!conquest && !stronghold), `${variant} is an Attack on a rival: no conquest`);
  // the Galaxy's Colonies, the World first, defend a Star the rival controls, see [[World]] 6
  const galaxy = controller(state, target.id) === rival ? fieldCardsIn(state, target.id).filter((c) => c.owner === GALAXY && c.face !== 'damaged') : [];
  let defenders = conquest || stronghold ? [] : [...rivals, ...galaxy];
  if (variant === 'Decapitation') {
    // one rival face-up Hero is the only defending direct participant, see [[Decapitation]] 2-3
    const hero = decl.decapitate ? state.cards[decl.decapitate] : undefined;
    check(hero && hero.owner === rival && hero.face === 'front' && isHero(hero) && starOf(state, hero.uid) === target.id, `Decapitation strikes a rival face-up Hero in S${target.id}`);
    defenders = [hero!];
  }
  const defender = conquest || stronghold ? GALAXY : rival;
  const r = decl.source === decl.destination ? 0 : rangeNeeded(state, pool, decl.destination, routeRules(state, player, pool, true));
  const attackers = direct.filter((c) => starOf(state, c.card) === decl.source).map((c) => c.card);
  const from = two(player, (sees) => groupNote(state, decl.source, attackers, player, sees));
  const range = r ? ` << ${r}r` : '';

  let won: Combat['conquest'];
  const worldLines: Two[] = [];
  if (conquest && galaxyMode) {
    const pend = state.pending;
    const p = pend?.kind === 'conquest' && pend.player === player ? pend : null;
    // the guards placed: the rival's pending holds the World and the End chosen
    const placed = pend?.kind === 'galaxy' && pend.by === player && pend.world ? pend : null;
    if (!placed && (!decl.worldEnd || !p)) {
      // the Attacker draws until a World that is met, then chooses its End: the game waits, see [[Galaxy]] 6.1-6.2
      const draw = drawGalaxyWorld(state);
      if (!draw.world) {
        state.turn.played++;
        const under = draw.unmet.length ? [`${draw.unmet.join(',')}->GalaxyDiscard`] : [];
        return { first: cat('Attack: ', from, ` -> S${target.id}${range}`), world: lit(`World: ${[...under, 'none met'].join(', ')}`) };
      }
      state.pending = { kind: 'conquest', player, decl, world: draw.world, unmet: draw.unmet };
      return null;
    }
    const world = placed ? placed.world! : p!.world;
    const end = decl.worldEnd!;
    const unmet = (placed ? placed.unmet : p!.unmet) ?? [];
    if (!placed) {
      // the rival draws as many as the Level of the End chosen and places them: the game waits, see [[Galaxy]] 6.3
      const guards = drawGalaxy(state, guardsOf(state, world, end));
      askRival(state, guards, [target.id], player, { decl, world, unmet });
      if (state.pending?.kind === 'galaxy') return null;
    }
    // then the World goes in, see [[Galaxy]] 6.4
    worldLines.push(lit(`World: ${[...(unmet.length ? [`${unmet.join(',')}->GalaxyDiscard`] : []), cardName(card(state, world).def, end)].join(', ')}`));
    layWorld(state, world, target.id, end);
    defenders = galaxyDefenders(state, target.id).map((uid) => card(state, uid));
  } else if (conquest) {
    const draw = drawWorld(state, player);
    const under = draw.unmet.length ? [`${draw.unmet.map((def) => cardName(def)).join(',')}->WorldDiscard`] : [];
    if (!draw.world) {
      state.turn.played++;
      return { first: cat('Attack: ', from, ` -> S${target.id}${range}`), world: lit(`World: ${[...under, 'none met'].join(', ')}`) };
    }
    worldLines.push(lit(`World: ${[...under, cardName(draw.world)].join(', ')}`));
    if (draw.shown.length) worldLines.push(lit(`Shown: ${show(state, player, draw.shown)}`));
    won = { world: draw.world, ancients: drawAncients(state, draw.world) };
  } else if (stronghold) {
    // the Galaxy wakes: the rival draws one card and places it, the game waits, see [[Galaxy]] 5.3
    const pend = state.pending;
    if (!(pend?.kind === 'galaxy' && pend.by === player && pend.decl)) {
      const line = wake(state, 1, [target.id], player);
      if (state.pending?.kind === 'galaxy') {
        state.pending.decl = decl;
        return null;
      }
      if (line) worldLines.push(lit(line));
    }
    defenders = galaxyDefenders(state, target.id).map((uid) => card(state, uid));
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
  // a conquest of the Galaxy names the World laid with its End up among the defenders, see [[Galaxy]] 6.4
  const shown = conquest && galaxyMode && target.world && !defenders.some((c) => c.uid === target.world) ? [target.world, ...defenders.map((c) => c.uid)] : defenders.map((c) => c.uid);
  const to = won ? lit(`S${target.id}[${ancientsNote(won.ancients)}]`) : shown.length ? two(player, (sees) => groupNote(state, target.id, shown, player, sees)) : lit(`S${target.id}`);
  const label = variant ? ` with ${variant}${variant === 'Raid' && decl.raid === 'structures' && goodsAt(state, target.id) ? ' on Structures' : ''}` : '';
  const e = record(state, player, cat(`Attack${label}: `, from, ' -> ', to, range), [parts, ...worldLines], { klass: pool.klass });
  state.combat = {
    attacker: player,
    defender,
    source: decl.source,
    target: decl.destination,
    starter: decl.starter,
    entries,
    // the Galaxy adds nothing and always passes: the Attacker acts alone, see [[EngineGaps]] 10
    toAct: defender === GALAXY ? player : defender,
    passes: 0,
    phase: 'commit',
    lines: 0,
    play: e.play,
    ...(won ? { conquest: won } : {}),
    ...(variant ? { variant } : {}),
    ...(variant === 'Raid' ? { raid: decl.raid ?? (goodsAt(state, target.id) ? 'goods' : 'structures') } : {}),
  };
  return null;
}

/** A line of a [[Combat round]], two lines to a round; an answer shares the round of the line it answers */
export function combatLog(state: State, player: PlayerId, first: Two, lines: Two[] = [], counts = true, klass?: Klass): void {
  const combat = state.combat!;
  const n = combat.lines ?? 0;
  record(state, player, first, lines, { play: combat.play ?? state.turn.line ?? state.turn.played, round: Math.floor(n / 2) + 1, klass });
  // against the Galaxy a line of the Attacker is a whole round
  if (counts) combat.lines = n + (combat.defender === GALAXY ? 2 : 1);
}

/** The round after the last one, for the result */
const resultRound = (combat: Combat) => Math.ceil((combat.lines ?? 0) / 2) + 1;

/** The Star whose Goods a side spends in a Combat: the Defender's at the target, the Attacker's at its Source, see [[Goods]] 5.2 */
/** The Star whose Goods pay a side's boost: the Defender's at the target, the Attacker's at its Source, see [[Goods]] 5.2 */
export const goodsStar = (combat: Combat, side: PlayerId) => (side === combat.attacker ? combat.source : combat.target);

/** What a Combat card gives: `2m` to the attack, `1d` to the defense, its [[Boost]]: `1d+e1d`, `2m+g1m@S00` */
function entryGives(state: State, combat: Combat, e: CombatEntry): string {
  const attacks = e.side === combat.attacker;
  const n = attacks ? { m: attackOf(state, e) } : { d: defenseOf(state, e, combat) };
  const goods = e.goods ?? 0;
  const tokens = [...(e.boost > goods ? [{ n: e.boost - goods }] : []), ...(goods ? [{ n: goods, goods: goodsStar(combat, e.side) }] : [])];
  return amounts(n) + boostNote(tokens, attacks ? 'm' : 'd');
}

/** A card boosts not more than its own Combat power, a Hidden one up to 1, see [[Combat]] 6.2 */
export function combatBoostLimit(state: State, combat: Combat, e: CombatEntry): number {
  if (e.secret) return 1;
  return e.side === combat.attacker ? attackOf(state, e) : defenseOf(state, e, combat);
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
      // the Defender of a Decapitation adds only Supporters, see [[Decapitation]] 4
      check(!(combat.variant === 'Decapitation' && player === combat.defender), 'in a Decapitation the Defender adds no Direct participant of the target, only Supporters');
      entry = { card: move.card, side: player, mode: 'direct', end: c.end, secret: c.face === 'hidden', boost };
    } else {
      check(move.use, 'a remote supporter needs the ability it gives');
      // a rival's Jamming stops the route, see [[Jamming]] 3
      const d = distance(state, star, combat.target, { jammed: jammedFor(state, player) });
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
  if (combat.passes >= 2 || combat.defender === GALAXY) resolveCombat(state);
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

/** Who acts after the player: against the Galaxy the Attacker again */
const other = (combat: Combat, player: PlayerId) => (combat.defender === GALAXY || player !== combat.attacker ? combat.attacker : combat.defender);

/**
 * The World and the Ancients after a conquest: a won one puts the World into the Star, a lost one
 * to the World discard, the Ancients go to their discard, see [[EngineGaps]] 10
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

/** [[Military power]] of abilities on an End: its own power on a Military End, a printed `+Nm` and a `+1power` on any */
function militaryPower(state: State, e: CombatEntry, abilities: ReturnType<typeof abilitiesInUse>): number {
  const c = card(state, e.card);
  return (endOf(c, e.end ?? c.end).klass === 'M' ? powerOf(abilities) : 0) + (otherPowerOf(abilities).M ?? 0) + plusOf(abilities, 'anypower');
}

/** [[AttackPower]] of an entry: the Military power of its abilities in use */
export function attackOf(state: State, e: CombatEntry): number {
  return militaryPower(state, e, abilitiesFor(state, e));
}

/**
 * [[Defense]] 3: its Level if Military, else its Military power, else 1 in a Star; its Plus Defense adds, a
 * Supporter's too: its whole Defense is its one Ability, see [[Defense]] 5
 */
export function defenseOf(state: State, e: CombatEntry, combat: Combat | null = state.combat): number {
  const c = card(state, e.card);
  const end = endOf(c, e.end ?? c.end);
  const abilities = abilitiesInUse(state, e.card, e.end ?? c.end, 'direct');
  // in a [[Siege]] the Defender's cards lose their Plus Defense, a Depleted Structure defends with 0
  const siege = combat?.variant === 'Siege' && e.side === combat.defender;
  if (siege && isStructure(c) && c.end === 'weak' && onField(locate(state, e.card))) return 0;
  const base = end.klass === 'M' ? end.level : militaryPower(state, e, abilities) || (locate(state, e.card).zone === 'hand' ? 0 : 1);
  return base + (siege ? 0 : plusOf(abilities, 'defense'));
}

/** The Combat power of an entry: what it adds to its side, its Boost too, see [[Combat]] 8 */
export function powerOfEntry(state: State, combat: Combat, e: CombatEntry): number {
  return (e.side === combat.attacker ? attackOf(state, e) : defenseOf(state, e, combat)) + e.boost;
}

export function combatTotals(state: State, combat: Combat): { attack: number; defense: number } {
  let attack = 0;
  let defense = 0;
  for (const e of combat.entries) {
    if (e.side === combat.attacker) attack += attackOf(state, e) + e.boost;
    else defense += defenseOf(state, e, combat) + e.boost;
  }
  // an Ancient defends with its Level, see [[EngineGaps]] 10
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
  const [won, lost] = winner === combat.attacker ? [attack, defense] : [defense, attack];
  const advantage = won - lost;
  // a Rout at twice the loser's Combat power, the winner loses nothing then, see [[Combat]] 9.2, 10
  const rout = won >= 2 * lost;
  const loss = rout ? 0 : lost - advantage;
  combat.result = { winner, attack, defense, advantage, rout, loss };
  delete combat.damage;
  nextChoice(state);
}

/** Cards of the side still in the Combat: on the Field or in Hand */
const inPlay = (state: State, combat: Combat, side: PlayerId) =>
  combat.entries.filter((e) => e.side === side && state.cards[e.card] && (onField(locate(state, e.card)) || locate(state, e.card).zone === 'hand'));

/** The winner's own cards whose Combat power counts toward its loss */
const lossCards = (state: State, combat: Combat) => inPlay(state, combat, combat.result!.winner).filter((e) => powerOfEntry(state, combat, e) > 0);

/** The loser's cards the winner may Destroy: any in a Rout, else those Damaged in the target in this Combat, see [[Combat]] 10, 12 */
function destroyable(state: State, combat: Combat): string[] {
  const loser = loserOf(combat);
  const cards = inPlay(state, combat, loser)
    .map((e) => e.card)
    .filter((uid) => !neverDestroyed(state, uid));
  if (combat.result!.rout) return cards;
  return cards.filter((uid) => {
    const loc = locate(state, uid);
    return loc.zone === 'hand' || (loc.zone === 'slot' && loc.star === combat.target);
  });
}

const loserOf = (combat: Combat) => (combat.result!.winner === combat.attacker ? combat.defender : combat.attacker);

/** The Slots of the target the winner's cards need: the attacking Units that move in, the Supporters from Hand Damaged there */
function roomNeeded(state: State, combat: Combat): number {
  const target = state.stars[combat.target];
  const free = target.units.filter((u) => u === null).length;
  const winner = combat.result!.winner;
  const damaged = new Set(combat.damage ?? []);
  let need = 0;
  for (const e of inPlay(state, combat, winner)) {
    const loc = locate(state, e.card);
    if (loc.zone === 'hand') need += damaged.has(e.card) ? 1 : 0;
    else if (winner === combat.attacker && e.mode === 'direct' && !damaged.has(e.card) && isActor(card(state, e.card)) && loc.zone === 'slot' && loc.star !== combat.target) need++;
  }
  return Math.max(0, need - free);
}

/** The winner's next choice: own cards to Damage, then the loser's cards to Destroy; none left finishes */
function nextChoice(state: State): void {
  const combat = state.combat!;
  const r = combat.result!;
  // the Galaxy wins: the engine Damages its strongest cards up to its loss, as the default choice, see [[EngineGaps]] 10
  if (combat.damage === undefined && r.winner === GALAXY) {
    combat.damage = r.loss > 0 ? defaultDamage(state, combat) : [];
  }
  if (combat.damage === undefined) {
    combat.damage = [];
    const cards = r.loss > 0 ? lossCards(state, combat) : [];
    const total = cards.reduce((n, e) => n + powerOfEntry(state, combat, e), 0);
    const least = Math.min(...cards.map((e) => powerOfEntry(state, combat, e)));
    // a real choice when some card can be spared, else all of them
    if (cards.length && total - least >= r.loss) {
      combat.phase = 'damage';
      combat.toAct = r.winner;
      return;
    }
    combat.damage = cards.map((e) => e.card);
  }
  // the Galaxy chooses nothing: the Attacker's cards stay Damaged
  if (r.winner === GALAXY) return finishCombat(state, []);
  const candidates = destroyable(state, combat);
  const room = roomNeeded(state, combat);
  if (candidates.length && (r.rout || (room > 0 && candidates.length > room))) {
    combat.phase = 'destroy';
    combat.toAct = r.winner;
    return;
  }
  finishCombat(state, room > 0 ? candidates : []);
}

/** The winner's strongest own cards up to its loss: the default Damage */
function defaultDamage(state: State, combat: Combat): string[] {
  const cards = lossCards(state, combat).sort((a, b) => powerOfEntry(state, combat, b) - powerOfEntry(state, combat, a));
  const out: string[] = [];
  let n = 0;
  for (const e of cards) {
    if (n >= combat.result!.loss) break;
    out.push(e.card);
    n += powerOfEntry(state, combat, e);
  }
  return out;
}

/**
 * The winner's choice the Combat waits for, with a default that is legal: the strongest own cards
 * first up to the loss; in a Rout all the loser's cards, else those the room needs
 */
export function combatChoice(state: State): { phase: 'damage' | 'destroy'; cards: string[]; need: number } | null {
  const combat = state.combat;
  if (!combat || combat.phase === 'commit') return null;
  if (combat.phase === 'damage') return { phase: 'damage', cards: defaultDamage(state, combat), need: combat.result!.loss };
  const candidates = destroyable(state, combat);
  const room = Math.min(roomNeeded(state, combat), candidates.length);
  return { phase: 'destroy', cards: combat.result!.rout ? candidates : candidates.slice(0, room), need: combat.result!.rout ? 0 : room };
}

/** The winner Damages own cards of total Combat power at least its loss, see [[Combat]] 9.2: `damages: S1m,H2m` */
export function combatDamage(state: State, player: PlayerId, cards: string[]): void {
  const combat = requireToAct(state, player, 'damage');
  const own = new Map(inPlay(state, combat, player).map((e) => [e.card, e]));
  check(cards.every((uid) => own.has(uid)), 'Damage only your own cards of this Combat');
  check(new Set(cards).size === cards.length, 'Damage a card once');
  const total = cards.reduce((n, uid) => n + powerOfEntry(state, combat, own.get(uid)!), 0);
  check(total >= combat.result!.loss, `Damage own cards of Combat power ${combat.result!.loss} at least, not ${total}`);
  combat.damage = cards;
  combatLog(state, player, cat('damages: ', cards.length ? joinTwo(cards.map((uid) => two(player, (sees) => bareNote(state, uid, player, sees))), ',') : lit('none')), [], false);
  nextChoice(state);
}

/**
 * The winner Destroys the loser's cards: in a Rout any of them, else only to make room in the target, those
 * Damaged there in this Combat, see [[Combat]] 10, 12: `destroys: B.S1p`
 */
export function combatDestroy(state: State, player: PlayerId, cards: string[]): void {
  const combat = requireToAct(state, player, 'destroy');
  const candidates = destroyable(state, combat);
  check(cards.every((uid) => candidates.includes(uid)), combat.result!.rout ? "Destroy only the loser's cards of this Combat" : "Destroy only the loser's cards Damaged in the target");
  check(new Set(cards).size === cards.length, 'Destroy a card once');
  const room = roomNeeded(state, combat);
  if (!combat.result!.rout) check(cards.length === Math.min(room, candidates.length), `Destroy ${Math.min(room, candidates.length)} to make room for your cards in S${combat.target}`);
  combatLog(state, player, cat('destroys: ', cards.length ? joinTwo(cards.map((uid) => two(player, (sees) => bareNote(state, uid, player, sees))), ',') : lit('none')), [], false);
  finishCombat(state, cards);
}

/**
 * [[Combat]] 9-12: the loser's cards and the winner's chosen ones are Damaged, the chosen loser's ones Destroyed;
 * the attacking Units move in, a Supporter from Hand goes Damaged into the target, Destroyed without a Slot;
 * the rest Deplete, a Unit Direct participant holds its Slot
 */
function finishCombat(state: State, destroyed: string[]): void {
  const combat = state.combat!;
  const player = combat.attacker;
  const result = combat.result!;
  const loser = loserOf(combat);
  const bare = (uid: string) => two(player, (sees) => bareNote(state, uid, player, sees));
  const target = state.stars[combat.target];
  const outcome: Two[] = [];
  const damagedNotes: Two[] = [];
  const hit = new Set<string>();
  const fromHand: { uid: string; before: Two }[] = [];
  const toDamage = [...inPlay(state, combat, loser).map((e) => e.card).filter((uid) => !destroyed.includes(uid)), ...(combat.damage ?? [])];
  // [[Boarding]]: one rival Ship that would be Damaged is Destroyed, the winner's own copy goes to its Discard
  const boarded = boarding(state, combat, toDamage.filter((uid) => !destroyed.includes(uid)));
  if (boarded) {
    destroyed = [...destroyed, boarded.ship];
    const copy = boarded.copy;
    if (copy) {
      const from = noteAt(state, copy, result.winner);
      moveCard(state, copy, { zone: 'discard', player: result.winner });
      outcome.push(lit(`Boarding: ${from} -> ${placeNote(state, locate(state, copy), player)}`));
    }
  }
  // Destroyed first: they make room
  for (const uid of destroyed) {
    const before = bare(uid);
    hit.add(uid);
    outcome.push(cat(before, ` -> ${destroy(state, uid, player)}`));
  }
  for (const uid of toDamage) {
    if (!state.cards[uid] || hit.has(uid)) continue;
    const before = bare(uid);
    hit.add(uid);
    if (locate(state, uid).zone === 'hand') {
      card(state, uid).face = 'damaged';
      fromHand.push({ uid, before });
      continue;
    }
    const fac = damage(state, uid);
    if (fac) outcome.push(cat(before, ` -> ${fac}`));
    else if (card(state, uid).face === 'damaged') damagedNotes.push(before);
  }

  const moves: Two[] = [];
  // the winners of a Raid stay home, they take the Goods or Deplete the rival Structures, see [[Raid]]
  if (combat.variant === 'Raid' && result.winner === combat.attacker) moves.push(raidOutcome(state, combat));
  else if (result.winner === combat.attacker) {
    // surviving attacking Units move to free Slots of the target, the rest stay, see [[Combat]] 9.3
    for (const e of combat.entries) {
      const c = state.cards[e.card];
      if (!c || e.side !== combat.attacker || e.mode !== 'direct' || hit.has(e.card) || !isActor(c)) continue;
      const loc = locate(state, e.card);
      if (loc.zone !== 'slot' || loc.star === combat.target) continue;
      const index = freeSlot(target, 'units');
      if (index < 0) continue;
      moveCard(state, e.card, { zone: 'slot', star: target.id, row: 'units', index });
      moves.push(cat(bare(e.card), ` -> ${placeNote(state, locate(state, e.card), player)}`));
    }
  }
  // a Supporter from Hand goes Damaged into the target, the winner's first, Destroyed without a Slot, see [[Combat]] 11.3, 12
  fromHand.sort((a, b) => Number(card(state, b.uid).owner === result.winner) - Number(card(state, a.uid).owner === result.winner));
  for (const { uid, before } of fromHand) {
    const index = freeSlot(target, 'units');
    if (index < 0) {
      outcome.push(cat(before, ` -> ${destroyFromHand(state, uid, player)}`));
      continue;
    }
    moveCard(state, uid, { zone: 'slot', star: target.id, row: 'units', index });
    outcome.push(cat(before, ` Damaged -> ${placeNote(state, locate(state, uid), player)}`));
  }
  if (damagedNotes.length) outcome.unshift(cat(joinTwo(damagedNotes, ','), ' Damaged'));
  // a Supporter overloaded by [[Exhaust]]: Destroyed from Hand, Damaged in a Star, see [[Exhaust]] 3
  for (const e of combat.entries) {
    if (e.mode !== 'support' || hit.has(e.card) || !state.cards[e.card] || !overloads(abilitiesFor(state, e))) continue;
    const loc = locate(state, e.card);
    const before = bare(e.card);
    hit.add(e.card);
    if (loc.zone === 'hand') outcome.push(cat(before, ` -> ${destroyFromHand(state, e.card, player)}`));
    else if (onField(loc)) {
      const fac = damage(state, e.card);
      outcome.push(cat(before, fac ? ` -> ${fac}` : ' Damaged'));
    }
  }

  // the rest Deplete: a Unit Direct participant holds its Slot, a Field starter depletes even when it fought, see [[Combat]] 9.4, [[Starter]]
  const out = depleteAll(state, combat, (e) => !hit.has(e.card) && (e.mode === 'support' || e.card === combat.starter || isStructure(card(state, e.card))));
  const conquered = combat.conquest ? endConquest(state, combat, result.winner === combat.attacker) : null;
  const lines: Two[] = (combat.reveal ?? []).map(lit);
  if (outcome.length) lines.push(cat('Outcome: ', joinTwo(outcome, ', ')));
  const gone = [...(conquered ? [lit(conquered)] : []), ...(out ? [out] : [])];
  const after = [...(moves.length ? [joinTwo(moves, ', ')] : []), ...(gone.length ? [joinTwo(gone, ', ')] : [])];
  if (after.length) lines.push(joinTwo(after, '; '));
  const first = `Total: ${result.attack}m against ${result.defense}d, ${markOf(state, result.winner)} wins, Advantage ${result.advantage}${result.rout ? ', Rout' : ''}`;
  record(state, player, lit(first), lines, { play: combat.play ?? state.turn.line ?? state.turn.played, round: resultRound(combat) });
  endCombat(state);
}

/** A won [[Raid]]: the Goods of the target move to the Source, up to its room, or the rival Structures there Deplete */
function raidOutcome(state: State, combat: Combat): Two {
  const player = combat.attacker;
  if (combat.raid === 'goods') {
    const n = Math.min(goodsAt(state, combat.target), goodsRoom(state, combat.source));
    if (!n) return lit('Raid: no Goods taken');
    state.stars[combat.target].goods = goodsAt(state, combat.target) - n;
    if (!state.stars[combat.target].goods) delete state.stars[combat.target].goods;
    state.stars[combat.source].goods = goodsAt(state, combat.source) + n;
    return lit(`Raid: ${n}g@S${combat.target} -> S${combat.source}`);
  }
  const turned: Two[] = [];
  for (const c of fieldCardsIn(state, combat.target)) {
    if (c.owner !== combat.defender || !isStructure(c) || c.face !== 'front' || c.end === 'weak') continue;
    const before = two(player, (sees) => bareNote(state, c.uid, player, sees, { mark: true }));
    c.end = 'weak';
    turned.push(cat(before, '=>', two(player, (sees) => bareNote(state, c.uid, player, sees))));
  }
  return turned.length ? cat('Raid: ', joinTwo(turned, ', ')) : lit('Raid: no Structure Depleted');
}

/**
 * [[Boarding]]: with a winner's participant giving it, one rival Ship the Combat Damages is Destroyed instead, the winner's
 * own copy of it, anywhere in its Factory or Laboratory piles, goes to its Discard. The engine picks the Ship: the highest
 * one the winner has a copy of, else the highest
 */
function boarding(state: State, combat: Combat, damaged: string[]): { ship: string; copy?: string } | null {
  const winner = combat.result!.winner;
  if (winner === GALAXY) return null;
  const has = combat.entries.some((e) => e.side === winner && state.cards[e.card] && abilitiesFor(state, e).some((a) => a.kind === 'tech' && a.tech === 'Boarding'));
  if (!has) return null;
  const ships = damaged.filter((uid) => {
    const c = state.cards[uid];
    return c && c.owner !== winner && c.owner !== GALAXY && typeOf(c) === 'Ship' && c.face !== 'hidden' && locate(state, uid).zone !== 'world';
  });
  if (!ships.length) return null;
  const home = state.homes[winner];
  const copyOf = (uid: string) => [...home.factory, ...home.laboratory].flatMap((p) => p.cards).find((x) => card(state, x).def === card(state, uid).def);
  const level = (uid: string) => endOf(card(state, uid), 'strong').level;
  const ship = [...ships].sort((a, b) => Number(!!copyOf(b)) - Number(!!copyOf(a)) || level(b) - level(a))[0];
  return { ship, copy: copyOf(ship) };
}

/** A Supporter from Hand with no Slot in the target is Destroyed, see [[Combat]] 12 */
function destroyFromHand(state: State, uid: string, line: PlayerId): string {
  const c = card(state, uid);
  c.face = 'front';
  // a mercenary goes home to its color, see [[Destroy]] Notes 2
  if (c.color) {
    c.owner = c.color;
    delete c.color;
  }
  moveCard(state, uid, { zone: 'factory', player: c.owner, pile: 0 });
  c.end = 'strong';
  delete c.known;
  return placeNote(state, locate(state, uid), line);
}

function endCombat(state: State): void {
  state.combat = null;
  checkGoals(state);
}

/** A card that is never Destroyed, it is Damaged in place of it: a Colony in the World slot, a Hyperstructure, see [[Destroy]] 2 */
export function neverDestroyed(state: State, uid: string): boolean {
  return locate(state, uid).zone === 'world' || typeOf(card(state, uid)) === 'Hyperstructure';
}

/** [[Damaged]]: a Damaged card that gets Damaged again is [[Destroyed]]: where it goes; one never Destroyed stays Damaged */
export function damage(state: State, uid: string): string | null {
  const c = card(state, uid);
  const loc = locate(state, uid);
  if (!onField(loc)) return null;
  if (c.face === 'damaged' && !neverDestroyed(state, uid)) return destroy(state, uid, state.combat?.attacker ?? state.turn.player);
  c.face = 'damaged';
  return null;
}

/**
 * [[Destroyed]]: to the top of the faction's Factory pile of its Type, the pile as the line of `line`
 * writes it; a World of the Galaxy to the World discard, see [[Destroy]] 1.2
 */
export function destroy(state: State, uid: string, line: PlayerId, to?: number): string {
  const c = card(state, uid);
  check(!neverDestroyed(state, uid), `${typeOf(c)} ${c.def} is never Destroyed, see [[Destroy]] 2`);
  // by color: a mercenary goes home to its own Faction, a Galaxy card to the Galaxy Scrap, see [[Destroy]] Notes 2, [[GalaxyScrap]] 3
  if (c.color) {
    c.owner = c.color;
    delete c.color;
  }
  if (c.owner === GALAXY) {
    discardWorld(state, uid);
    return hasGalaxy(state) ? 'GalaxyScrap' : 'WorldDiscard';
  }
  // on a Factory pile of the player's choice, by default the first, see [[Destroy]] 1.1
  const piles = state.homes[c.owner].factory;
  const pile = to !== undefined && piles[to] ? to : 0;
  moveCard(state, uid, { zone: 'factory', player: c.owner, pile });
  c.face = 'front';
  c.end = 'strong';
  delete c.known;
  return placeNote(state, locate(state, uid), line);
}
