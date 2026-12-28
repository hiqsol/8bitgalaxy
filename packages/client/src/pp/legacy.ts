// Positions of the drawers of the legacy prototype, adr/0002-appearance.md, in their unit of 50 board
// pixels, the legacy CSS zooms the board to 0.3. Computed as the drawers do, so they match.

export const M = 50;

export type Dir = 'TopToBottom' | 'BottomToTop' | 'LeftToRight' | 'RightToLeft';
export interface At {
  x: number;
  y: number;
}

/** The style of an element the legacy drawer places at `at` */
export const px = (at: At) => ({ left: `${at.x * M}px`, top: `${at.y * M}px` });

/** BoardDrawer: Home 1 at the bottom right, Home 2 at the top left */
export const HOME_DIRS = ['BottomToTop', 'TopToBottom'] as const;

export interface Placed extends At {
  dir: Dir;
}

/** StarDrawer: Stars in rows, a narrow row is indented by half a Star */
export function starAt(row: number, col: number, widths: number[]): At {
  const indent = ((Math.max(...widths) - widths[row]) / 2) * 15.5;
  return { x: col * 15.5 + indent, y: row * 13.4 + 1 };
}

/** SlotsDrawer: Slots in a Star are shifted from the StarDrawer params */
export const STAR_UNITS: At = { x: 0.2 + 0.4, y: 3.2 + 0.2 };
export const STAR_STRUCTURES: At = { x: 5.8 + 0.4, y: 3.2 + 0.2 };
/** The World slot, no legacy counterpart: a Structure slot in the lower center, over the ends of the rows */
export const STAR_WORLD: At = { x: 3.5, y: 10.6 };

/** Board pixels of a Star's middle and the distance to its corners, for the click area */
export const STAR_CENTER: At = { x: 350, y: 404 };
export const STAR_R = 447.5;

const ODD: Record<number, [number, number, number]> = {
  1: [8.51, -1.95, -60],
  3: [14.19, 3.72, 0],
  5: [12.13, 11.45, 60],
  7: [4.36, 13.53, 120],
  9: [-1.31, 7.85, 180],
  11: [0.77, 0.13, -120],
};
const REVERSED = [0, 8, 7, 10, 9, 12, 11, 2, 1, 4, 3, 6, 5];
const X_STEPS = [0, 0.5, 0.5, 1, 1, 0.5, 0.5, -0.5, -0.5, -1, -1, -0.5, -0.5];
const Y_STEPS = [0, -1, -1, 0, 0, 1, 1, 1, 1, 0, 0, -1, -1];

/** SpaceDrawer.getBearingParams: a Space tile at an o'clock bearing of its Star */
export function spaceAt(bearing: number): At & { rotate: number } {
  if (bearing % 2 === 0) {
    const p = spaceAt(REVERSED[bearing]);
    return { x: p.x + 15.5 * X_STEPS[bearing], y: p.y + 13.4 * Y_STEPS[bearing], rotate: p.rotate };
  }
  const [x, y, rotate] = ODD[bearing];
  return { x, y, rotate };
}

/** Card offsets in a pile, as the legacy ones: folded a little, `spread` units across
    the pile, fanned on hover */
export function pileOffset(k: number, n: number, folded: boolean, spread: number): number {
  if (!folded) return k * M;
  return n > 1 ? k * (spread / (n - 1)) * M : 0;
}

export const KLASS_NAMES = { M: 'Attack', C: 'Colonization', P: 'Production', S: 'Science' } as const;
