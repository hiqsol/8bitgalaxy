// The two faces of a Space Tile: the Strong one laid by the Explore, the Weak one it flips to once used, a Manage
// restores the Strong one, see [[Sector]]
import type { BagRow, Klass, Space, SpaceType, Tile } from './types';

/** What each Type's Strong face flips to in a game laid before the Tiles printed their Weak face */
const WEAK: Partial<Record<SpaceType, SpaceType>> = {
  belt: 'normal',
  nebula: 'void',
  quasar: 'blackhole',
  pulsar: 'normal',
  hyperpass: 'pulsar',
};

/**
 * The Weak face of a Strong one as its back prints it, see [[SpaceBag]] 4; a Tile of an older game by its Type: a
 * plain Space, a Void and a Black hole flip only with a Plus of Power, null with none
 */
export function weakFace(t: Tile): Tile | null {
  if (t.weak) return { type: t.weak.type, length: t.weak.length, cost: t.cost };
  const type = t.power ? t.type : WEAK[t.type];
  if (!type) return null;
  return { type, length: type === 'blackhole' ? 0 : t.length, cost: t.cost };
}

/** A Tile of the bag on its Strong face */
export const bagTile = (r: BagRow): Tile => ({
  type: r.type,
  length: r.length,
  cost: r.price,
  ...(r.deposit ? { deposit: { ...r.deposit } } : {}),
  ...(r.power ? { power: { ...r.power } } : {}),
  ...(r.weak ? { weak: { ...r.weak } } : {}),
});

/** The Tile as laid: its Strong face, whichever is up */
export const strongTile = (sp: Tile & Pick<Space, 'strong'>): Tile =>
  sp.strong
    ? structuredClone(sp.strong)
    : { type: sp.type, length: sp.length, cost: sp.cost, ...(sp.deposit ? { deposit: { ...sp.deposit } } : {}), ...(sp.power ? { power: { ...sp.power } } : {}), ...(sp.weak ? { weak: { ...sp.weak } } : {}) };

/** Put a face up: its fields, none left over from the other, `strong` when it is the Weak one */
export function setFace(sp: Space, face: Tile, strong?: Tile): void {
  delete sp.deposit;
  delete sp.power;
  delete sp.weak;
  delete sp.strong;
  Object.assign(sp, structuredClone(face));
  if (strong) sp.strong = structuredClone(strong);
}

/** Is a revealed Space on its Strong face with a Weak one to flip to */
export const canWeaken = (sp: Space): boolean => sp.revealed && !sp.strong && !!(sp.weak || sp.power || WEAK[sp.type]);

/** Flip a used Space to its Weak face, see [[Sector]] */
export function weaken(sp: Space): void {
  const strong = strongTile(sp);
  setFace(sp, weakFace(strong)!, strong);
}

/** Flip a Space back to its Strong face, see [[Manage]] */
export function restoreFace(sp: Space): void {
  setFace(sp, strongTile(sp));
}

/** The Power a revealed Space gives an Action of the Class started beside it: a Pulsar +1 Science, `Space1r+1p` +1 Production */
export function spaceBonus(sp: Space | undefined, klass: Klass): number {
  if (!sp?.revealed) return 0;
  if (sp.type === 'pulsar' && klass === 'S') return 1;
  return sp.power?.klass === klass ? sp.power.n : 0;
}
