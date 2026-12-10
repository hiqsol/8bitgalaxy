// [[Immediate]]: show a card, get the effect at once; [[Disrupt]] makes the rival discard from Hand,
// the [[DeckBuilding|Draw]] [[Plus]] draws from Reserve to Hand.
import { deplete } from './actions';
import { card, isActiveFor, locate, moveCard, opponentOf } from './board';
import { endOf, galaxyName, printedOf, isStructure, techsOf } from './cards';
import { EVENT_NAMES, resolveEvent } from './events';
import { isEvent } from './galaxy';
import { plusOf } from './pool';
import { GALAXY } from './scenario';
import { combatLog } from './combat';
import { check } from './errors';
import { bareNote, cardName, cardNote, markOf, noteAt } from './notation';
import { lit, record, type Two } from './record';
import { drawCards } from './turn';
import type { Ability, EndName, Klass, PlayerId, State } from './types';

/** Immediate actions the engine plays: `+1Draw` is the Draw Plus, see [[GalaxyDeck]] Note 10 */
export const IMMEDIATE = ['Disrupt', 'Draw'];

/** The Immediate actions an End gives: its technologies, `Draw` for a Draw Plus */
function immediatesOf(abilities: Ability[]): string[] {
  const out = techsOf(abilities).filter((t) => IMMEDIATE.includes(t));
  return plusOf(abilities, 'draw') ? [...out, 'Draw'] : out;
}

/** The player whose move the game waits for: a pending choice, the one to act in Combat, the Turn player */
export function actingPlayer(state: State): PlayerId {
  return state.pending?.player ?? (state.combat ? state.combat.toAct : state.turn.player);
}

/** Own Turn at rest, or own move in a Combat the player takes part in */
function activeNow(state: State, player: PlayerId): boolean {
  if (state.winner || state.pending) return false;
  if (state.combat) return state.combat.phase === 'commit' && state.combat.toAct === player;
  return state.turn.player === player;
}

/** Immediate actions a card can be shown for now, with the End for a Hand card */
export function immediateTechs(state: State, player: PlayerId, uid: string, end?: EndName): string[] {
  if (!state.cards[uid] || !activeNow(state, player) || !isActiveFor(state, uid, player)) return [];
  const c = card(state, uid);
  // an own card or the World of a Star the player controls, see [[World]] 6
  if ((c.owner !== player && c.owner !== GALAXY) || c.face === 'damaged') return [];
  if (state.combat?.entries.some((e) => e.card === uid)) return [];
  const hand = locate(state, uid).zone === 'hand';
  // an [[Event]] happens only shown from Hand, by its Strong End that prints it, see [[Event]] 7-8
  if (isEvent(c.def)) return hand && (end ?? 'strong') === 'strong' ? [galaxyName(c.def)!] : [];
  // a Depleted Structure can't Deplete again
  if (!hand && isStructure(c) && c.end !== 'strong') return [];
  const e = endOf(c, hand ? (end ?? c.end) : c.end);
  return immediatesOf(printedOf(e));
}

/**
 * An [[Event]] happens: the player shows it from Hand and resolves it, then it goes to the [[GalaxyScrap]], see [[Event]] 8;
 * the first of Level 8 triggers [[Twilight]], see [[Event]] 9: `Flare: E2s@Hand -> GalaxyScrap`
 */
function happen(state: State, player: PlayerId, uid: string, name: string): void {
  const c = card(state, uid);
  const shown = cardNote(state, c, player, null, { place: 'Hand', end: 'strong' });
  if (state.turn.player === player) state.turn.played++;
  c.face = 'front';
  c.end = 'strong';
  delete c.color;
  c.owner = GALAXY;
  moveCard(state, uid, { zone: 'factory', player: GALAXY, pile: 0 });
  const e = endOf(c, 'strong');
  const lines = resolveEvent(state, player, name);
  const first = lit(`${name}: ${shown} -> GalaxyScrap`);
  if (e.level >= 8 && !state.twilight) {
    const order = state.players.map((p) => p.id);
    const i = order.indexOf(player);
    const last = [...order.slice(i + 1), ...order.slice(0, i)].filter((p) => !state.players.find((x) => x.id === p)!.over);
    state.twilight = { by: player, last, event: true };
    lines.push(lit(`Twilight: ${last.length ? `${last.map((p) => markOf(state, p)).join(',')} make${last.length === 1 ? 's' : ''} one last Turn, ` : ''}the most Victory points win`));
  }
  if (state.combat) {
    combatLog(state, player, first, lines, false, e.klass);
    state.combat.passes = 0;
  } else record(state, player, first, lines, { klass: e.klass });
}

/** Hand cards a player may discard: not those committed to a Combat */
export function discardable(state: State, player: PlayerId): string[] {
  const busy = new Set(state.combat?.entries.map((e) => e.card));
  return state.homes[player].hand.filter((uid) => !busy.has(uid));
}

export function immediate(state: State, player: PlayerId, move: { tech: string; card: string; end?: EndName }): void {
  check(!state.winner, 'the game is over');
  check(IMMEDIATE.includes(move.tech) || EVENT_NAMES.has(move.tech), `${move.tech} is not an Immediate action`);
  check(activeNow(state, player), 'an Immediate action is used at your Turn or at your move in a Combat');
  check(state.cards[move.card] && isActiveFor(state, move.card, player), 'show a card from your Hand or one you control on the Field');
  const hand = locate(state, move.card).zone === 'hand';
  check(!hand || move.end, 'name the End the Hand card is shown with');
  check(immediateTechs(state, player, move.card, move.end).includes(move.tech), `the card can't be shown for ${move.tech}`);
  if (EVENT_NAMES.has(move.tech)) return happen(state, player, move.card, move.tech);
  const c = card(state, move.card);
  const shown = hand ? cardNote(state, c, player, null, { place: 'Hand', end: move.end }) : noteAt(state, move.card, player, null);
  const e = endOf(c, hand ? move.end! : c.end);
  const draws = plusOf(printedOf(e), 'draw');
  const rival = state.combat ? (state.combat.attacker === player ? state.combat.defender : state.combat.attacker) : opponentOf(state, player);
  if (state.turn.player === player) state.turn.played++;
  // the shown card Depletes at once, see [[Immediate]] 3
  if (hand) moveCard(state, move.card, { zone: 'discard', player });
  else deplete(state, move.card);
  c.face = 'front';
  const where = locate(state, move.card).zone === 'discard' ? 'Discard' : bareNote(state, move.card, player, null);
  const first = lit(`${move.tech}: ${shown} ${where === 'Discard' ? '->' : '=>'} ${where}`);
  // the rival may cancel it with Counterintelligence first, see [[Counterintelligence]] 2
  if (counters(state, rival).length) {
    const entry = state.combat ? (combatLog(state, player, first, [], false, e.klass), state.log[state.log.length - 1]) : record(state, player, first, [], { klass: e.klass });
    if (state.combat) state.combat.passes = 0;
    state.pending = { kind: 'counter', player: rival, by: player, tech: move.tech as 'Disrupt' | 'Draw', ...(move.tech === 'Draw' ? { draws, klass: e.klass } : {}), play: entry.play, round: entry.round };
    return;
  }
  if (move.tech === 'Draw') return drawNow(state, player, first, draws, e.klass);
  const empty = !discardable(state, rival).length;
  const lines = empty ? [lit(`${markOf(state, rival)} has no card in Hand`)] : [];
  // in a Combat it answers the line before, see [[Notation]] Lines 2.5
  if (state.combat) combatLog(state, player, first, lines, false, e.klass);
  else record(state, player, first, lines, { klass: e.klass });
  // the rival may answer in the Combat
  if (state.combat) state.combat.passes = 0;
  if (!empty) {
    const e = state.log[state.log.length - 1];
    state.pending = { kind: 'discard', player: rival, by: player, play: e.play, round: e.round };
  }
}

/** The Draw Plus: as many cards from Reserve to Hand, Discard shuffled in when it runs out, see [[DeckBuilding]]; after a Counterintelligence pass its own line */
function drawNow(state: State, player: PlayerId, first: Two | null, n: number, klass: Klass): void {
  const drawn = drawCards(state, player, n);
  const label = drawn.shuffled ? 'Drawn with Shuffle' : 'Drawn';
  const count = drawn.cards.length;
  const lines: Two[] = count
    ? [{ own: `${label}: ${drawn.cards.map((uid) => cardName(card(state, uid).def)).join(',')}`, pub: `${label}: ${count} Unit${count === 1 ? '' : 's'}` }]
    : [lit(`${markOf(state, player)} has no card to draw`)];
  if (!first) {
    const [line] = lines;
    if (state.combat) combatLog(state, player, line, [], false, klass);
    else record(state, player, line, [], { klass });
    return;
  }
  if (state.combat) combatLog(state, player, first, lines, false, klass);
  else record(state, player, first, lines, { klass });
}

/** The rival of a [[Disrupt]] moves a card of own choice from Hand to Discard */
export function discard(state: State, player: PlayerId, uid: string): void {
  const p = state.pending;
  check(p?.kind === 'discard' && p.player === player, 'nothing to discard');
  check(discardable(state, player).includes(uid), 'discard a card from your Hand');
  // the answer shares the number of the Disrupt
  record(state, player, lit(`Discard: ${noteAt(state, uid, player, null)} -> Discard`), [], { play: p.play ?? state.turn.line ?? state.turn.played, round: p.round });
  moveCard(state, uid, { zone: 'discard', player });
  state.pending = null;
}

/** The cards a player can show for [[Counterintelligence]] now: from Hand with an End that gives it, or on the Field, as for an Immediate */
export function counters(state: State, player: PlayerId): { card: string; end?: EndName }[] {
  const out: { card: string; end?: EndName }[] = [];
  const gives = (abilities: Ability[]) => techsOf(abilities).includes('Counterintelligence');
  const busy = new Set(state.combat?.entries.map((e) => e.card));
  for (const uid of state.homes[player]?.hand ?? []) {
    if (busy.has(uid)) continue;
    for (const end of ['strong', 'weak'] as const) {
      const e = endOf(card(state, uid), end);
      if (gives(printedOf(e))) out.push({ card: uid, end });
    }
  }
  for (const c of Object.values(state.cards)) {
    const loc = locate(state, c.uid);
    if (loc.zone === 'hand' || busy.has(c.uid) || c.face !== 'front' || !isActiveFor(state, c.uid, player)) continue;
    if (isStructure(c) && c.end !== 'strong') continue;
    if (gives(printedOf(endOf(c)))) out.push({ card: c.uid });
  }
  return out;
}

/**
 * The rival answers an Immediate: a card shown for [[Counterintelligence]] cancels it, the card Depletes, `Counterintelligence:
 * H8s@Hand -> Discard`; none lets it take effect, `Counterintelligence: none`
 */
export function counter(state: State, player: PlayerId, move: { card?: string; end?: EndName }): void {
  const p = state.pending;
  check(p?.kind === 'counter' && p.player === player, 'no Immediate to answer');
  state.pending = null;
  const at = { play: p.play ?? state.turn.line ?? state.turn.played, round: p.round };
  if (!move.card) {
    record(state, player, lit('Counterintelligence: none'), [], at);
    if (p.tech === 'Draw') return drawNow(state, p.by, null, p.draws ?? 0, p.klass ?? 'S');
    if (!discardable(state, player).length) return void record(state, p.by, lit(`${markOf(state, player)} has no card in Hand`), [], at);
    state.pending = { kind: 'discard', player, by: p.by, play: at.play, round: at.round };
    return;
  }
  const ok = counters(state, player).some((x) => x.card === move.card && (x.end === undefined || x.end === move.end));
  check(ok, 'show a card that gives Counterintelligence: from Hand with its End, or on the Field');
  const c = card(state, move.card);
  const hand = locate(state, move.card).zone === 'hand';
  const shown = hand ? cardNote(state, c, player, null, { place: 'Hand', end: move.end }) : noteAt(state, move.card, player, null);
  if (hand) moveCard(state, move.card, { zone: 'discard', player });
  else deplete(state, move.card);
  c.face = 'front';
  const where = locate(state, move.card).zone === 'discard' ? 'Discard' : bareNote(state, move.card, player, null);
  record(state, player, lit(`Counterintelligence: ${shown} ${where === 'Discard' ? '->' : '=>'} ${where}`), [], at);
}
