import type { At, Dir, Placed } from './legacy';

// The board of the badge skin, Layout A of adr/0005-card-skin.md: the legacy corners, roomier. The
// folded piles fan twice as far, so a pile is 1.8 units wider and taller than its card: the columns
// widen, the board grows from 82 to 84 units and the Field moves to its middle. Every pile and row
// has a title over it. In board units of the legacy drawers, the Homes at the
// board's corner: Bob's Home is drawn here, Ann's is the same turned half round about the board's
// middle, only the fans still go down and right and the titles stay over what they name. The legacy skin keeps legacy.ts.

/** the folded fan, units across the pile: the legacy 0.9 doubled */
export const BADGE_FAN = 1.8;
export const BOARD = { w: 84, h: 66 };
/** the Field in the middle of the board: its middle row is 46.5 units wide, from 0.75 left of it */
export const BADGE_FIELD: At = { x: BOARD.w / 2 - 22.5, y: 10.8 };

/** a pile across, a card lying with the fan, and one upright */
const ACROSS = { w: 7 + BADGE_FAN, h: 5 + BADGE_FAN };
const UPRIGHT = { w: 5 + BADGE_FAN, h: 7 + BADGE_FAN };
/** piles in a row as close as the legacy ones, a hairline between the fans */
const STEP = ACROSS.h + 0.1;
const HAND_STEP = 5.3;
const HAND = { w: 5, h: 7 };
/** a title's text, and the gap between it and what it names */
const TEXT = 0.95;
const TITLE_GAP = 0.3;
const TITLE = TEXT + TITLE_GAP;
const ROW_X = { laboratory: 0.6, factory: 0.6 + ACROSS.w + 0.1 };
const ROWS_Y = 2.0;
/** the Energy: its title over its chips, both centred, as wide as the title; five chips, three
    rows of CubePile.vue, as tall as they show */
const ENERGY = { w: 4.6, h: TITLE + 2.8 };
/** between the Energy and the piles beside it */
const ENERGY_GAP = 0.4;
/** the Hand row near the Field, as far from it as Ann's */
const HAND_Y = 2.4;

export interface Titled extends At {
  text: string;
  /** which count follows it */
  of: 'laboratory' | 'factory' | 'reserve' | 'discard' | 'hand' | 'energy';
  /** a centred title: its width */
  w?: number;
}

/** Bob's Home, the upper one: boxes of the pile with its fan. Along the Hand row from the board's
    edge the Reserve, its top with the Hand's, the Energy in the middle of the row, then the Hand;
    the Discard under the Reserve and its title */
function upper(factory: number, laboratory: number, hand: number) {
  const reserve = { x: 18.6, y: HAND_Y, ...UPRIGHT };
  const energy = { x: reserve.x + reserve.w + ENERGY_GAP, y: HAND_Y + (HAND.h - ENERGY.h) / 2, ...ENERGY };
  return {
    reserve,
    discard: { x: reserve.x, y: reserve.y + reserve.h + TITLE + 0.1, ...UPRIGHT },
    energy,
    hand: { x: energy.x + energy.w + ENERGY_GAP, y: HAND_Y, w: Math.max(hand - 1, 0) * HAND_STEP + HAND.w, h: HAND.h },
    factory: Array.from({ length: factory }, (_, i) => ({ x: ROW_X.factory, y: ROWS_Y + i * STEP, ...ACROSS })),
    laboratory: Array.from({ length: laboratory }, (_, i) => ({ x: ROW_X.laboratory, y: ROWS_Y + i * STEP, ...ACROSS })),
  };
}
type Box = At & { w: number; h: number };
const turn = (b: Box): Box => ({ ...b, x: BOARD.w - b.x - b.w, y: BOARD.h - b.y - b.h });

/** the layout of a Home as homeLayout gives it, with its titles: the Home itself at the board's corner */
export function badgeLayout(top: boolean, factory: number, laboratory: number, hand: number) {
  const u = upper(factory, laboratory, hand);
  /** Ann's Home is Bob's turned half round */
  const b = top
    ? u
    : {
        reserve: turn(u.reserve),
        discard: turn(u.discard),
        energy: turn(u.energy),
        hand: turn(u.hand),
        factory: u.factory.map(turn),
        laboratory: u.laboratory.map(turn),
      };
  const dir: Dir = top ? 'TopToBottom' : 'BottomToTop';
  const across: Dir = top ? 'LeftToRight' : 'RightToLeft';
  const at = (p: At, d: Dir = dir): Placed => ({ x: p.x, y: p.y, dir: d });
  /** the Hand from its first Slot: the upper one to the right, the lower one to the left */
  const handAt = top ? b.hand : { ...b.hand, x: b.hand.x + b.hand.w - HAND.w };
  const xs = top ? 1 : -1;
  /** a title over what it names */
  const title = (p: Box, text: string, of: Titled['of']): Titled => ({ x: p.x, y: p.y - TITLE, text, of });
  /** a column's title over its top pile, the place of its first pile when it has none */
  const column = (piles: Box[], first: Box, of: 'laboratory' | 'factory', text: string) =>
    title(piles.length ? piles.reduce((a, p) => (p.y < a.y ? p : a)) : first, text, of);
  const first = (x: number): Box => (top ? { x, y: ROWS_Y, ...ACROSS } : turn({ x, y: ROWS_Y, ...ACROSS }));
  const titles: Titled[] = [
    column(b.laboratory, first(ROW_X.laboratory), 'laboratory', 'Laboratory'),
    column(b.factory, first(ROW_X.factory), 'factory', 'Factory'),
    title(b.reserve, 'Reserve', 'reserve'),
    title(b.discard, 'Discard', 'discard'),
    title(b.hand, 'Hand', 'hand'),
    { x: b.energy.x, y: b.energy.y, w: b.energy.w, text: 'Energy', of: 'energy' },
  ];
  return {
    /** the cubes under the Energy title, centred */
    counter: { ...at({ x: b.energy.x, y: b.energy.y + TITLE }, 'LeftToRight'), w: b.energy.w },
    hand: at(handAt, 'TopToBottom'),
    handSlot: (i: number): At => ({ x: i * xs * HAND_STEP, y: 0 }),
    discard: at(b.discard),
    reserve: at(b.reserve),
    factory: { at: { x: 0, y: 0, dir }, piles: b.factory.map((p) => at(p, across)) },
    laboratory: { at: { x: 0, y: 0, dir }, piles: b.laboratory.map((p) => at(p, across)) },
    titles,
  };
}
