// [[Goal]]: the non-Military achievements, [[Twilight]] they trigger and the [[VictoryPoints]] that break a tie.
import { card, cardController, fieldCardsIn, isActiveFor, locate, onField } from './board';
import { endOf, galaxyKind, printedOf, isActor, isSocialType, isStructure, techsOf, typeOf } from './cards';
import { type Shown } from './tech';
import type { PlayerId, State } from './types';

/** The non-Military achievements of [[Goal]] 4 */
export type Achievement = 'Singularity' | 'Galactic Diaspora' | 'Kardashev Ascension';

/** The Hyperstructures [[KardashevAscension]] asks for */
export const KARDASHEV = 7;

/** A face-up card on the Field gives the technology to its controller, see [[ActiveFor]] */
export function activeTech(state: State, player: PlayerId, tech: string): boolean {
  return Object.values(state.stars).some((star) =>
    fieldCardsIn(state, star.id).some((c) => {
      if (c.face !== 'front' || !isActiveFor(state, c.uid, player)) return false;
      const e = endOf(c);
      return techsOf(printedOf(e)).includes(tech);
    }),
  );
}

/**
 * [[GalacticDiaspora|Galactic Diaspora]]: every Star holds a non-Damaged Actor or Structure of the
 * Faction, controlled or not; with [[Heritage]] a Damaged one counts too
 */
export function galacticDiaspora(state: State, player: PlayerId): boolean {
  const heritage = activeTech(state, player, 'Heritage');
  return Object.keys(state.stars).every((star) =>
    fieldCardsIn(state, star).some((c) => c.owner === player && (isActor(c) || isStructure(c)) && (c.face !== 'damaged' || heritage)),
  );
}

/** The [[Hyperstructure]]s the Faction possesses: on the Field, controlled by it, see [[Hyperstructure]] 5 */
export function hyperstructures(state: State, player: PlayerId): string[] {
  return Object.values(state.cards)
    .filter((c) => typeOf(c) === 'Hyperstructure' && onField(locate(state, c.uid)) && cardController(state, c.uid) === player)
    .map((c) => c.uid);
}

/** [[KardashevAscension|Kardashev Ascension]]: 7 Hyperstructures possessed */
export const kardashevAscension = (state: State, player: PlayerId): boolean => hyperstructures(state, player).length >= KARDASHEV;

/**
 * [[VictoryPoints]]: the current Levels of the non-Damaged Social cards on the Field the Faction controls,
 * a Hidden one by its Level, it is revealed for the count, see [[VictoryPoints]] 2
 */
export function victoryPoints(state: State, player: PlayerId, faceUp = false): number {
  let points = 0;
  for (const star of Object.keys(state.stars)) {
    for (const c of fieldCardsIn(state, star)) {
      if (c.face === 'damaged' || (faceUp && c.face !== 'front') || !isSocialType(typeOf(c)) || cardController(state, c.uid) !== player) continue;
      points += endOf(c).level;
    }
  }
  // a claimed [[Objective]] adds its Strong Level, see [[GalaxyDeck]] 4; after **Monuments** a Hyperstructure adds 2
  for (const uid of state.homes[player]?.history ?? []) if (galaxyKind(card(state, uid).def) === 'O') points += endOf(card(state, uid), 'strong').level;
  if (state.galaxy?.monuments) points += 2 * hyperstructures(state, player).length;
  return points;
}

/** The achievements a Faction has now, with the Crowns it shows for [[Singularity]]; a Fallen one has none, see [[PaxGalactica]] 7 */
export function achievements(state: State, player: PlayerId, crowns: (p: PlayerId) => Shown[] | null): { list: Achievement[]; crowns: Shown[] | null } {
  if (state.players.find((p) => p.id === player)?.over) return { list: [], crowns: null };
  const shown = crowns(player);
  const list: Achievement[] = [];
  if (shown) list.push('Singularity');
  if (galacticDiaspora(state, player)) list.push('Galactic Diaspora');
  if (kardashevAscension(state, player)) list.push('Kardashev Ascension');
  return { list, crowns: shown };
}

/** Reveal the Hidden cards on the Field to count their Levels, see [[VictoryPoints]] 2 */
export function revealForCount(state: State): void {
  for (const c of Object.values(state.cards)) if (c.face === 'hidden' && onField(locate(state, c.uid))) card(state, c.uid).face = 'front';
}
