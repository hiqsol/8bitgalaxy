// The [[Galaxy]]'s [[Event]]s, shown from Hand, and its [[Objective]]s, claimed at Check, see [[GalaxyDeck]].
import { backToBag, deplete, gainEnergy, goodsRoom } from './actions';
import { card, cardController, controller, fieldCardsIn, isActiveFor, isStarActiveFor, isWild, locate, moveCard, onField } from './board';
import { cardDef, endOf, galaxyCardDefs, galaxyKind, galaxyName, isStructure, isWorld } from './cards';
import { askRival, drawGalaxy, drawsLine } from './galaxy';
import { hyperstructures, victoryPoints } from './goal';
import { bareNote, markOf, noteAt, tileNote } from './notation';
import { lit, two, type Two } from './record';
import { GALAXY, HOME_WORLD } from './scenario';
import { showFor } from './tech';
import { drawCards } from './turn';
import { KLASSES, type PlayerId, type State } from './types';

/** The names of the Events, as their Strong End prints them: `Flare`, `AncientOutbreak` */
export const EVENT_NAMES = new Set(galaxyCardDefs().flatMap((d) => (galaxyKind(d.id) === 'E' ? [galaxyName(d.id)!] : [])));

const alive = (state: State) => state.players.filter((p) => !p.over).map((p) => p.id);

/** The players with the fewest or the most [[VictoryPoints]] of face-up cards, each tied one counts, see [[Event]] 6 */
function byPoints(state: State, most: boolean): Set<PlayerId> {
  const points = alive(state).map((p) => ({ p, vp: victoryPoints(state, p, true) }));
  const best = most ? Math.max(...points.map((x) => x.vp)) : Math.min(...points.map((x) => x.vp));
  return new Set(points.filter((x) => x.vp === best).map((x) => x.p));
}

/** The Star of a player with the most room for Goods: one it controls, else none */
function roomiest(state: State, stars: string[]): string | undefined {
  return [...stars].sort((a, b) => goodsRoom(state, b) - goodsRoom(state, a))[0];
}

const controlled = (state: State, player: PlayerId) => Object.keys(state.stars).filter((s) => controller(state, s) === player);

/** Goods into a Star up to its room: the note, `3g -> S12`, none when no room */
function putGoods(state: State, star: string | undefined, n: number): string | null {
  if (!star) return null;
  const put = Math.min(n, goodsRoom(state, star));
  if (!put) return null;
  state.stars[star].goods = (state.stars[star].goods ?? 0) + put;
  return `${put}g -> S${star}`;
}

/** A revealed Sector turns Hidden again, its Tile back into the bag, as a [[Barrier]] does */
function hideSectors(state: State, ids: string[]): string | null {
  if (!ids.length) return null;
  for (const id of ids) state.spaces[id].revealed = false;
  backToBag(state, ids[0], []);
  return `${ids.map((id) => tileNote(id)).join(',')} => Hidden`;
}

type Resolver = (state: State, player: PlayerId) => Two[];

/**
 * What each Event does, see [[GalaxyDeck]] Events and the [[Event]] examples. ASSUMPTION: the engine makes the choices an
 * Event leaves open, see [[Event]] 4: the Star with the most room for Goods, the first pile that fits, the highest
 * Damaged card; the Events it doesn't play yet say so, see [[EngineGaps]] 10
 */
const EVENTS: Record<string, Resolver> = {
  AncientOutbreak: (state, player) => {
    const stars = Object.keys(state.stars).filter((s) => fieldCardsIn(state, s).some((c) => c.owner === GALAXY && galaxyKind(c.def) === 'A' && c.face !== 'damaged'));
    if (!stars.length) return [lit('no Star with an Ancient')];
    // the rival places them, the game waits, see [[Galaxy]] 7.1
    const drawn = drawGalaxy(state, stars.length);
    askRival(state, drawn, stars, player);
    return [lit(drawsLine(drawn.length))];
  },
  AncientProduction: (state) => {
    const notes = Object.keys(state.stars)
      .filter((s) => controller(state, s) === GALAXY)
      .map((s) => putGoods(state, s, 2))
      .filter((n) => !!n);
    return [lit(notes.length ? notes.join(', ') : 'no Stronghold with room')];
  },
  Settlers: (state) => {
    const fewest = byPoints(state, false);
    const lines: Two[] = [];
    for (const p of alive(state)) {
      const notes: string[] = [];
      for (let n = fewest.has(p) ? 2 : 1; n > 0; n--) {
        const piles = state.homes[p].factory;
        const i = piles.findIndex((pile) => pile.cards.length && endOf(card(state, pile.cards.at(-1)!), 'strong').level <= 2);
        if (i < 0) break;
        const uid = piles[i].cards.at(-1)!;
        notes.push(`${bareNote(state, uid, p, null)}@Fac${i + 1}`);
        moveCard(state, uid, { zone: 'discard', player: p });
      }
      lines.push(lit(`${markOf(state, p)}: ${notes.length ? `${notes.join(',')} -> Discard` : 'none'}`));
    }
    return lines;
  },
  FirstContact: (state) =>
    alive(state).map((p) => {
      const labs = state.homes[p].laboratory;
      // the top card of the first Laboratory pile whose Prerequisites the Faction meets, to its first Factory pile
      const i = labs.findIndex((pile) => pile.cards.length && !!showFor(state, p, cardDef(card(state, pile.cards.at(-1)!).def).prerequisites, true));
      if (i < 0) return lit(`${markOf(state, p)}: none`);
      const uid = labs[i].cards.at(-1)!;
      const note = `${bareNote(state, uid, p, null)}@Lab${i + 1}`;
      moveCard(state, uid, { zone: 'factory', player: p, pile: 0 });
      return lit(`${markOf(state, p)}: ${note} -> Fac1`);
    }),
  Comet: (state) => {
    const [p] = byPoints(state, false);
    return [lit(putGoods(state, roomiest(state, controlled(state, p)), 3) ?? 'no Star with room')];
  },
  Caravan: (state) => alive(state).map((p) => lit(`${markOf(state, p)}: ${putGoods(state, roomiest(state, controlled(state, p)), 2) ?? 'none'}`)),
  Flare: (state) => {
    const shown: string[] = [];
    for (const c of Object.values(state.cards)) {
      if (c.face !== 'hidden' || !onField(locate(state, c.uid))) continue;
      c.face = 'front';
      shown.push(noteAt(state, c.uid, c.owner, null));
    }
    return [lit(shown.length ? `Reveal: ${shown.join(',')}` : 'no Hidden card')];
  },
  Renaissance: (state) => {
    const fewest = byPoints(state, false);
    return alive(state).map((p) => {
      const drawn = drawCards(state, p, fewest.has(p) ? 2 : 1).cards;
      return two(p, (sees) => `${markOf(state, p)}: Draw ${sees === p ? drawn.map((uid) => bareNote(state, uid, p, p)).join(',') || 'none' : `${drawn.length} Units`}`);
    });
  },
  Boom: (state) => {
    const fewest = byPoints(state, false);
    return alive(state).map((p) => {
      const n = fewest.has(p) ? 2 : 1;
      const lost = gainEnergy(state, p, n);
      return lit(`${markOf(state, p)}: +${n}e${lost ? `, ${lost}e lost` : ''}`);
    });
  },
  Collapse: (state, player) => {
    // two revealed Sectors, a Void stays: those bordering the leader's Stars first
    const leaders = byPoints(state, true);
    const near = (id: string) => state.spaces[id].sides.some((sd) => leaders.has(controller(state, sd.star) ?? '') && controller(state, sd.star) !== player);
    const ids = Object.keys(state.spaces)
      .filter((id) => state.spaces[id].revealed && state.spaces[id].type !== 'void')
      .sort((a, b) => Number(near(b)) - Number(near(a)))
      .slice(0, 2);
    return [lit(hideSectors(state, ids) ?? 'no Sector to hide')];
  },
  GoldenAge: (state) => {
    const fewest = byPoints(state, false);
    return alive(state).map((p) => {
      const wrecks = Object.values(state.cards)
        .filter((c) => c.owner === p && c.face === 'damaged' && onField(locate(state, c.uid)))
        .sort((a, b) => endOf(b, 'strong').level - endOf(a, 'strong').level)
        .slice(0, fewest.has(p) ? 2 : 1);
      const notes = wrecks.map((c) => {
        const before = noteAt(state, c.uid, p, null);
        c.face = 'front';
        return `${before} => ${bareNote(state, c.uid, p, null)}`;
      });
      return lit(`${markOf(state, p)}: ${notes.join(', ') || 'none'}`);
    });
  },
  Bounty: (state) => [lit(putGoods(state, roomiest(state, Object.keys(state.stars).filter((s) => isWild(state, s))), 4) ?? 'no Wild Star with room')],
  Blackout: (state) => {
    const turned: string[] = [];
    for (const star of Object.keys(state.stars)) {
      for (const c of fieldCardsIn(state, star)) {
        if (c.owner === GALAXY || !isStructure(c) || c.face !== 'front' || c.end !== 'strong') continue;
        const before = noteAt(state, c.uid, c.owner, null);
        deplete(state, c.uid);
        turned.push(`${before}=>${bareNote(state, c.uid, c.owner, null)}`);
      }
    }
    return [lit(turned.length ? turned.join(', ') : 'no Structure to Deplete')];
  },
  Council: (state) =>
    alive(state).map((p) => {
      const [uid] = objectivesOnField(state);
      return lit(`${markOf(state, p)}: ${uid ? claim(state, p, uid) : 'none'}`);
    }),
  Monuments: (state) => {
    state.galaxy = { ...state.galaxy, monuments: true };
    return [lit(`Hyperstructures: ${alive(state).map((p) => `${markOf(state, p)} ${hyperstructures(state, p).length}`).join(', ')}, 2 VP each`)];
  },
  Darkness: (state) => [lit(hideSectors(state, Object.keys(state.spaces).filter((id) => state.spaces[id].revealed && state.spaces[id].type !== 'void')) ?? 'no Sector to hide')],
};

/** What an Event does: the lines of its effect; one the engine doesn't play says so */
export function resolveEvent(state: State, player: PlayerId, name: string): Two[] {
  const r = EVENTS[name];
  return r ? r(state, player) : [lit(`${name}: not played by the engine yet`)];
}

// --- Objectives

/** The [[Objective]]s face up on the Field, Strong End up, the highest first */
export function objectivesOnField(state: State): string[] {
  return Object.values(state.cards)
    .filter((c) => galaxyKind(c.def) === 'O' && c.face === 'front' && c.end === 'strong' && onField(locate(state, c.uid)))
    .sort((a, b) => endOf(b, 'strong').level - endOf(a, 'strong').level)
    .map((c) => c.uid);
}

const ownStars = (state: State, player: PlayerId) => Object.keys(state.stars).filter((s) => isStarActiveFor(state, s, player) && controller(state, s) === player);
const starsOf = (state: State, player: PlayerId) => ownStars(state, player).length;
/** A Galaxy [[World]] in the World slot, not a Faction's own Homeworld, see [[World]] Notes 4 */
const hasWorld = (state: State, star: string) => {
  const uid = state.stars[star].world;
  return !!uid && isWorld(cardDef(card(state, uid).def)) && card(state, uid).def !== HOME_WORLD.id;
};
const activeStructures = (state: State, player: PlayerId) =>
  Object.keys(state.stars).flatMap((s) => fieldCardsIn(state, s)).filter((c) => isStructure(c) && cardController(state, c.uid) === player && isActiveFor(state, c.uid, player)).length;
const showsLevel4 = (state: State, player: PlayerId, classes: number) => {
  const combos = (n: number, from = 0): (typeof KLASSES)[] => (n === 0 ? [[]] : KLASSES.slice(from).flatMap((k, i) => combos(n - 1, from + i + 1).map((rest) => [k, ...rest])));
  return combos(classes).some((ks) => !!showFor(state, player, ks.map((klass) => ({ klass, level: 4 }))));
};

/** The task of each Objective, see [[GalaxyDeck]] Objectives */
const TASKS: Record<string, (state: State, player: PlayerId) => boolean> = {
  Beachhead: (state, p) => ownStars(state, p).some((s) => hasWorld(state, s)),
  Settlement: (state, p) => starsOf(state, p) >= 3,
  Dominion: (state, p) => starsOf(state, p) >= 4,
  Empire: (state, p) => starsOf(state, p) >= 5,
  Industry: (state, p) => activeStructures(state, p) >= 3,
  HeavyIndustry: (state, p) => activeStructures(state, p) >= 5,
  Discovery: (state, p) => showsLevel4(state, p, 1),
  Enlightenment: (state, p) => showsLevel4(state, p, 3),
  Wonder: (state, p) => hyperstructures(state, p).length > 0,
};

/** Does the Faction fulfill the task of the Objective */
export const fulfills = (state: State, player: PlayerId, uid: string): boolean => !!TASKS[galaxyName(card(state, uid).def) ?? '']?.(state, player);

/** Claim an Objective: into own [[History]], its Strong Level adds to the [[VictoryPoints]], see [[GalaxyDeck]] 4: the note */
function claim(state: State, player: PlayerId, uid: string): string {
  const before = noteAt(state, uid, player, null);
  moveCard(state, uid, { zone: 'history', player });
  card(state, uid).end = 'strong';
  return `${before} -> History, +${endOf(card(state, uid), 'strong').level} VP`;
}

/** At Check a Faction claims the highest Objective whose task it fulfills, one a Turn, see [[GalaxyDeck]] 4: the line, or null */
export function claimObjective(state: State, player: PlayerId): string | null {
  const uid = objectivesOnField(state).find((u) => fulfills(state, player, u));
  return uid ? `Objective: ${claim(state, player, uid)}` : null;
}
