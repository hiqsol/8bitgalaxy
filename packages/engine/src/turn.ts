// [[Turn]], [[Takeoff]], [[Draw]], [[Shuffle]] and the [[Goal]] paths.
import {
  card,
  cardController,
  cardsIn,
  controller,
  freeSlot,
  locate,
  place,
  remove,
  starTechs,
} from './board';
import { addTokens, boostNote, checkTokens, goodsAt, noSpend, spendTokens, starCapacity, tokensOf } from './boost';
import { capacityOf, cardDef, carries, endOf, isActor, isHero, isStructure, isTool, printsTech, sizeOf, typeOf } from './cards';
import { check } from './errors';
import { bareNote, cardName, markOf, noteAt, placeNote } from './notation';
import { cat, joinTwo, lit, record, two } from './record';
import { isFieldStarter } from './pool';
import { randomInt, shuffle } from './rng';
import { START, dealtCards } from './scenario';
import { show, showFor } from './tech';
import { type Ability, type EndName, KLASSES, type Klass, type PlayerId, type State, type TakeoffCargo, type Tokens, type Winner } from './types';

/** [[Energy]] the [[Plus]]es of an Ability list give */
const energyOf = (list: Ability[]) => list.reduce((n, a) => n + (a.kind === 'plus' && a.what === 'energy' ? a.n : 0), 0);

/**
 * New id for a card that leaves public view, so a rival can't follow it
 * from Discard through Reserve and Hand to a Hidden card on the Field.
 */
function rekey(state: State, uid: string): string {
  const c = state.cards[uid];
  let fresh: string;
  do fresh = `${c.owner}-${randomInt(state, 36 ** 4).toString(36).padStart(4, '0')}`;
  while (state.cards[fresh]);
  delete state.cards[uid];
  state.cards[fresh] = { ...c, uid: fresh };
  return fresh;
}

/** [[Draw]] from the top of Reserve, [[Shuffle]] Discard when Reserve is empty: the cards drawn */
export function drawCards(state: State, player: PlayerId, n: number): { cards: string[]; shuffled: boolean } {
  const home = state.homes[player];
  const cards: string[] = [];
  let shuffled = false;
  for (let i = 0; i < n; i++) {
    if (!home.reserve.length) {
      if (!home.discard.length) break;
      home.reserve = shuffle(state, home.discard.splice(0)).map((uid) => rekey(state, uid));
      shuffled = true;
    }
    cards.push(home.reserve.pop()!);
    home.hand.push(cards[cards.length - 1]);
  }
  return { cards, shuffled };
}

export function takeoff(
  state: State,
  player: PlayerId,
  move: { card: string; star: string; slot?: number; end: EndName; hidden?: boolean; cargo?: TakeoffCargo; energy?: number; boost?: Tokens[] },
): void {
  check(!state.winner, 'the game is over');
  check(!state.combat, 'finish the Combat first');
  check(state.turn.player === player, 'not your Turn');
  check(state.homes[player].hand.includes(move.card), 'Takeoff plays a card from your Hand');
  const c = card(state, move.card);
  check(isActor(c), isTool(c) ? 'a Tool takes off only as Cargo of a Ship' : 'only Actors take off');
  const star = state.stars[move.star];
  check(star && controller(state, move.star) === player, 'Takeoff goes to a Star you control');
  // with no Slots picked the Tool goes first: after the Ship it would overlap it, see [[Slot]] 5
  const toolFirst = move.cargo && move.slot === undefined && move.cargo.slot === undefined ? freeSlot(star, 'units') : -1;
  const index = toolFirst >= 0 ? star.units.findIndex((u, i) => i > toolFirst && u === null) : freeSlot(star, 'units', move.slot);
  check(index >= 0, `no free Unit Slot at ${move.star}`);
  if (toolFirst >= 0) move = { ...move, cargo: { ...move.cargo!, slot: toolFirst } };
  if (move.hidden) {
    // the Hidden End needs Stealth from the card itself or an own Enabled card there
    check(printsTech(cardDef(c.def), 'Stealth') || starTechs(state, move.star, player).includes('Stealth'), 'the Hidden End needs Stealth');
  }
  // the Capacity carries a Tool and Energy, a boost adds to it, see [[Takeoff]] 4
  const capacity = capacityOf({ ...c, face: move.hidden ? 'hidden' : 'front' }, move.end);
  const carried = move.energy ?? 0;
  check(Number.isInteger(carried) && carried >= 0, 'carry a whole number of Energy');
  const boost = move.boost ?? [];
  const spend = noSpend();
  addTokens(spend, boost);
  check(tokensOf(boost) <= capacity, `${cardName(c.def, move.end)} boosts its Capacity by up to ${capacity}, not ${tokensOf(boost)}`);
  // Goods at the Star the card goes to pay, Energy carried comes from Hand too, see [[Goods]] 5.3, 7
  checkTokens(state, player, spend, [move.star], state.homes[player].energy - carried);
  check(carried <= state.homes[player].energy, `not enough Energy to carry: ${carried} of ${state.homes[player].energy}`);
  const room = capacity + tokensOf(boost);
  const goods = goodsAt(state, move.star) - (spend.goods[move.star] ?? 0) + carried;
  check(goods <= starCapacity(state, move.star), `S${move.star} holds ${starCapacity(state, move.star)} Goods, not ${goods}: its Star Capacity`);
  check(carried || move.cargo || !boost.length, 'a Capacity boost needs Cargo: a Tool or Energy');
  remove(state, move.card);
  place(state, move.card, { zone: 'slot', star: move.star, row: 'units', index });
  c.end = move.end;
  c.face = move.hidden ? 'hidden' : 'front';
  const size = move.cargo ? takeoffCargo(state, player, move.card, move.star, move.cargo) : 0;
  check(size + carried <= room, carried ? `Cargo ${size + carried} is over the Capacity ${room}: ${size ? 'the Tool and ' : ''}${carried} Energy` : `Tool Size ${size} is over the Ship Capacity ${room}`);
  spendTokens(state, player, spend);
  if (carried) {
    state.homes[player].energy -= carried;
    state.stars[move.star].goods = goods;
  }
  state.turn.played++;
  // a boost follows the Capacity the card gives: `S2p:2l+e1l`
  const gives = boost.length ? `${capacity}l${boostNote(boost, 'l')}` : undefined;
  const ship = two(player, (sees) => `${bareNote(state, move.card, player, sees, { gives })} -> ${placeNote(state, locate(state, move.card), player)}`);
  const goes = (uid: string) => two(player, (sees) => `${bareNote(state, uid, player, sees)} -> ${placeNote(state, locate(state, uid), player)}`);
  const energy = carried ? [lit(`${carried}e -> S${move.star}`)] : [];
  record(state, player, cat('Takeoff: ', joinTwo([ship, ...(move.cargo ? [goes(move.cargo.card)] : []), ...energy], ', ')));
}

/** A Ship takes off with a Tool from Hand as its [[Cargo]], see [[Tool]] 4: the Tool's Size */
function takeoffCargo(state: State, player: PlayerId, ship: string, star: string, cargo: TakeoffCargo): number {
  const s = card(state, ship);
  check(state.homes[player].hand.includes(cargo.card), 'the Cargo comes from your Hand');
  const t = card(state, cargo.card);
  check(isTool(t), 'only a Tool takes off as Cargo');
  check(typeOf(s) === 'Ship', 'only a Ship takes off with Cargo');
  check(carries(s, endOf(s).klass, t), `${s.face === 'hidden' ? 'a Hidden Ship' : `a ${endOf(s).klass} Ship`} doesn't carry a Tool`);
  t.end = cargo.end;
  const index = freeSlot(state.stars[star], 'units', cargo.slot);
  check(index >= 0, `no free Unit Slot at ${star} for the Tool`);
  remove(state, cargo.card);
  place(state, cargo.card, { zone: 'slot', star, row: 'units', index });
  t.face = 'front';
  return sizeOf(t);
}

/** A player reveals own Hidden card on the Field at any time of own Turn */
export function reveal(state: State, player: PlayerId, uid: string): void {
  check(state.turn.player === player && !state.combat, 'reveal at your own Turn');
  const c = card(state, uid);
  check(c.owner === player && c.face === 'hidden' && locate(state, uid).zone === 'slot', 'reveal your own Hidden card on the Field');
  c.face = 'front';
  record(state, player, lit(`Reveal: ${noteAt(state, uid, player)}`));
}

/** Structures the player may [[Restore]] at the end of the Turn */
export function restorable(state: State, player: PlayerId): string[] {
  const res: string[] = [];
  for (const star of Object.keys(state.stars)) {
    for (const c of cardsIn(state, star)) {
      if (isStructure(c) && c.face === 'front' && c.end === 'weak' && cardController(state, c.uid) === player) res.push(c.uid);
    }
  }
  return res;
}

export function endTurn(state: State, player: PlayerId, restore?: string): void {
  check(!state.winner, 'the game is over');
  check(!state.combat, 'finish the Combat first');
  check(state.turn.player === player, 'not your Turn');
  const home = state.homes[player];
  check(state.turn.played > 0 || home.hand.length === 0, "a player can't pass: play at least one card");

  const candidates = restorable(state, player);
  if (restore) check(candidates.includes(restore), 'restore a Depleted Structure you control');
  const restored = restore ?? candidates.sort((a, b) => endOf(card(state, b), 'strong').level - endOf(card(state, a), 'strong').level)[0];
  // Income: [[World]] Abilities that give Energy, see [[World]] 6
  for (const star of Object.values(state.stars)) {
    if (controller(state, star.id) !== player) continue;
    if (star.world) home.energy += energyOf(endOf(card(state, star.world)).primary);
  }
  // Check: the Goal, see [[Turn]] 4
  const leader = hasLeader(state, player);
  const crowns = leader ? singularity(state, player) : null;
  if (!leader) {
    state.players.find((p) => p.id === player)!.over = true;
    record(state, player, lit(`Check: ${markOf(state, player)} has no leader and is over`));
  } else if (crowns) {
    record(state, player, lit(`Check: Singularity: ${show(state, player, crowns)}`));
    win(state, { players: [player], path: 'singularity' });
    return;
  }
  // Draw: the unused Hand to Discard, then a full Hand, see [[Turn]] 5
  if (home.hand.length) record(state, player, lit(`Discard: ${home.hand.map((uid) => bareNote(state, uid, player, null)).join(',')} -> Discard`));
  home.discard.push(...home.hand.splice(0));
  const drawn = drawCards(state, player, START.handSize);
  if (drawn.cards.length) {
    const label = drawn.shuffled ? 'Draw with Shuffle' : 'Draw';
    const cards = drawn.cards.map((uid) => cardName(card(state, uid).def)).join(',');
    record(state, player, { own: `${label}: ${cards}`, pub: `${label}: ${drawn.cards.length} Units` });
  }
  // Restore: after the Draw, the player sees the next Hand, see [[Turn]] 6
  if (restored) {
    const before = noteAt(state, restored, player);
    card(state, restored).end = 'strong';
    record(state, player, lit(`Restore: ${before} => ${bareNote(state, restored, player)}`));
  }

  if (checkTwilight(state, player)) return;
  if (checkGoals(state)) return;
  nextTurn(state);
}

function nextTurn(state: State): void {
  const order = state.players.map((p) => p.id);
  let i = order.indexOf(state.turn.player);
  for (let tries = 0; tries < order.length; tries++) {
    i = (i + 1) % order.length;
    const p = state.players[i];
    if (p.over) continue;
    state.turn = { player: p.id, number: state.turn.number + 1, played: 0, line: 0 };
    state.undo = [];
    state.redo = [];
    // Start of turn: a player who can make neither a Takeoff nor an Action is over
    if (!canMove(state, p.id)) {
      p.over = true;
      record(state, p.id, lit('can not make a move'), [], { play: 0 });
      if (checkGoals(state)) return;
      continue;
    }
    record(state, p.id, lit(`Energy: ${state.homes[p.id].energy}`), [], { play: 0 });
    return;
  }
}

/** Approximation of [[Goal]] 4.1: controls a Star and has a card in Hand */
function canMove(state: State, player: PlayerId): boolean {
  const controls = Object.keys(state.stars).some((s) => controller(state, s) === player);
  // a Field Starter acts with an empty Hand, see [[Starter]]
  return controls && (state.homes[player].hand.length > 0 || Object.keys(state.cards).some((uid) => isFieldStarter(state, player, uid)));
}

/** Has an Enabled Hero on the Field, in Hand, Reserve or Discard */
export function hasLeader(state: State, player: PlayerId): boolean {
  return Object.values(state.cards).some((c) => {
    if (c.owner !== player || !isHero(c) || c.face !== 'front') return false;
    const zone = locate(state, c.uid).zone;
    return zone === 'slot' || zone === 'hand' || zone === 'reserve' || zone === 'discard';
  });
}

/** The highest Level of each Class among the cards dealt to a faction, see [[Singularity]] */
export function topLevels(): Record<Klass, number> {
  const top: Record<Klass, number> = { M: 0, C: 0, P: 0, S: 0 };
  for (const id of dealtCards()) {
    const def = cardDef(id);
    for (const e of [def.strong, def.weak]) top[e.klass] = Math.max(top[e.klass], e.level);
  }
  return top;
}

/** The Crowns a player shows: every Class at its top Level, a separate card each, see [[Singularity]] */
export function singularity(state: State, player: PlayerId) {
  const top = topLevels();
  return showFor(state, player, KLASSES.map((klass) => ({ klass, level: top[klass] })));
}

/** Culture points: current Levels of controlled Colonies plus printed points of active cards */
export function culturePoints(state: State, player: PlayerId): number {
  let points = 0;
  for (const star of Object.keys(state.stars)) {
    for (const c of cardsIn(state, star)) {
      if (typeOf(c) === 'Colony' && c.face === 'front' && cardController(state, c.uid) === player) points += endOf(c).level;
    }
  }
  return points;
}

/** [[Twilight]]: an empty Laboratory makes it the last Turn of the player, every rival gets one more */
function checkTwilight(state: State, player: PlayerId): boolean {
  if (!state.twilight && state.homes[player].laboratory.every((p) => p.cards.length === 0)) {
    const order = state.players.map((p) => p.id);
    const i = order.indexOf(player);
    const last = [...order.slice(i + 1), ...order.slice(0, i)].filter((p) => !state.players.find((x) => x.id === p)!.over);
    state.twilight = { by: player, last };
    record(state, player, lit(`Twilight: ${last.map((p) => markOf(state, p)).join(',')} make${last.length === 1 ? 's' : ''} one last Turn`));
  } else if (state.twilight && state.twilight.by !== player) {
    state.twilight.last = state.twilight.last.filter((p) => p !== player);
  }
  if (state.twilight && state.twilight.last.length === 0) {
    const scores = state.players.filter((p) => !p.over).map((p) => ({ id: p.id, points: culturePoints(state, p.id) }));
    const best = Math.max(...scores.map((s) => s.points));
    win(state, { players: scores.filter((s) => s.points === best).map((s) => s.id), path: 'culture' });
    return true;
  }
  return false;
}

/** Military path: every rival is over */
export function checkGoals(state: State): boolean {
  if (state.winner) return true;
  const alive = state.players.filter((p) => !p.over);
  if (alive.length === 1) {
    win(state, { players: [alive[0].id], path: 'military' });
    return true;
  }
  return false;
}

export function win(state: State, winner: Winner): void {
  state.winner = winner;
  state.pending = null;
  state.undo = [];
  state.redo = [];
  const path = winner.path[0].toUpperCase() + winner.path.slice(1);
  const [first, ...others] = winner.players;
  const text = others.length ? `draw by ${path}` : `${markOf(state, first)} wins by ${path}`;
  result(state, text);
}

/** The result, a play of its own of the Turn player, see [[Notation]] Game 5 */
function result(state: State, text: string): void {
  record(state, state.turn.player, lit(`Result: ${text}`));
}

export function concede(state: State, player: PlayerId): void {
  check(!state.winner, 'the game is over');
  state.players.find((p) => p.id === player)!.over = true;
  const alive = state.players.filter((p) => !p.over);
  if (alive.length !== 1) {
    record(state, player, lit(`Result: ${markOf(state, player)} concedes`));
    return;
  }
  state.winner = { players: [alive[0].id], path: 'military' };
  state.pending = null;
  state.undo = [];
  state.redo = [];
  record(state, player, lit(`Result: ${markOf(state, player)} concedes, ${markOf(state, alive[0].id)} wins`));
}
