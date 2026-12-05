// The Class symbols of the badge skin, see meta/VisualDesign.md, Icons for powers: a Power's number is
// followed by its Class symbol, `+2` and a cog for Production. Drawn in a 60 x 60 box like the Type shapes.
import type { Klass } from '@8bitgalaxy/engine';
import { HERO_OUTLINE } from './shapes';

type Pt = [number, number];
const r1 = (v: number) => Math.round(v * 10) / 10;
const pt = (p: Pt) => `${r1(p[0])} ${r1(p[1])}`;
const circle = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

/** a leaf from its base b toward deg (y down), L long, W wide; a mirrored one runs backwards to keep the winding */
function leaf(b: Pt, deg: number, L: number, W: number, mirror: boolean): string {
  const a = (deg * Math.PI) / 180;
  const [d, n] = [[Math.cos(a), Math.sin(a)], [-Math.sin(a), Math.cos(a)]];
  const at = (u: number, v: number): Pt => [b[0] + u * L * d[0] + v * W * n[0], b[1] + u * L * d[1] + v * W * n[1]];
  let p = [b, at(0.2, 0.7), at(0.8, 0.35), at(1, 0), at(0.8, -0.35), at(0.2, -0.7)];
  if (mirror) p = p.map(([x, y]): Pt => [60 - x, y]);
  const [b0, c1, c2, t, c3, c4] = p.map(pt);
  return mirror ? `M${b0}C${c4} ${c3} ${t}C${c2} ${c1} ${b0}Z` : `M${b0}C${c1} ${c2} ${t}C${c3} ${c4} ${b0}Z`;
}

/**
 * A laurel wreath open at the top: on each side `count` leaves along an arc of radius R from `from` to `to`
 * degrees, turned phi out of it, leaves inward between them, a tip leaf; middle leaves bigger by taper
 */
function wreath(o: { R: number; cy: number; from: number; to: number; count: number; L: number; W: number; phi: number; inner: number; taper: number }): string {
  const P = (deg: number): Pt => [30 + o.R * Math.cos((deg * Math.PI) / 180), o.cy + o.R * Math.sin((deg * Math.PI) / 180)];
  const step = (o.to - o.from) / (o.count - 1);
  const k = (i: number) => 1 - o.taper + o.taper * Math.sin((Math.PI * i) / (o.count + 0.2));
  let f = '';
  for (const mirror of [false, true]) {
    for (let i = 0; i < o.count; i++) {
      const t = o.from + step * i;
      f += leaf(P(t), t + 90 - o.phi, o.L * k(i + 0.6), o.W * k(i + 0.6), mirror);
      if (i < o.count - 1) {
        const u = t + step / 2;
        f += leaf(P(u), u + 90 + o.phi, o.L * o.inner * k(i + 1.1), o.W * o.inner * k(i + 1.1), mirror);
      }
    }
    f += leaf(P(o.to), o.to + 50, o.L * 0.8, o.W * 0.75, mirror);
  }
  return f;
}

/** the Production cog: the gear the Tool had, eight teeth, a hole in the middle */
function cog(): string {
  const n = 8;
  const w = Math.PI / n;
  const polar = (r: number, a: number): Pt => [30 + r * Math.cos(a), 30 + r * Math.sin(a)];
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + i * 2 * w;
    pts.push(polar(23.5, a - w * 0.6), polar(30, a - w * 0.36), polar(30, a + w * 0.36), polar(23.5, a + w * 0.6));
  }
  return 'M' + pts.map(pt).join('L') + 'Z' + circle(30, 30, 9);
}

export interface ClassSymbol {
  /** areas filled */
  fill: string;
  /** filled even-odd: the cog's hole */
  evenodd?: boolean;
  /** lines stroked `width` wide, round ends */
  stroke?: string;
  width?: number;
  /** the ink's top and bottom in the 60 box, measured in a browser: the symbol is sized and placed by its ink */
  ink: [number, number];
}

export const CLASS_SYMBOLS: Record<Klass, ClassSymbol> = {
  /** Military: a sight, the ring cut in four by the cross */
  M: {
    fill: circle(30, 30, 4.5),
    stroke: 'M49.7 37.2A21 21 0 0 1 37.2 49.7M22.8 49.7A21 21 0 0 1 10.3 37.2M10.3 22.8A21 21 0 0 1 22.8 10.3M37.2 10.3A21 21 0 0 1 49.7 22.8M30 3V17M30 43V57M3 30H17M43 30H57',
    width: 6,
    ink: [0, 60],
  },
  /** Culture: a laurel of fat leaves, out and in, open at the top; the laurel of Winning Points too */
  C: { fill: wreath({ R: 19, cy: 32, from: 104, to: 230, count: 5, L: 16, W: 12, phi: 32, inner: 0.8, taper: 0.3 }), ink: [4.8, 56.1] },
  /** Production: a cog */
  P: { fill: cog(), evenodd: true, ink: [0.3, 59.7] },
  /** Science: an atom, three orbits round a nucleus */
  S: {
    fill: circle(30, 30, 5.5),
    stroke: 'M3 30A27 10 0 1 0 57 30A27 10 0 1 0 3 30ZM16.5 6.6A27 10 60 1 0 43.5 53.4A27 10 60 1 0 16.5 6.6ZM43.5 6.6A27 10 120 1 0 16.5 53.4A27 10 120 1 0 43.5 6.6Z',
    width: 4,
    ink: [4.1, 55.9],
  },
};

/** Barlow Condensed digits stand 0.705 em on the baseline */
const DIGITS = 0.705;
/** the ink 3% higher than the digits for its round edges, its middle a little above theirs: centered it looks low */
const INK_HEIGHT = DIGITS * 1.03;
const INK_MIDDLE = DIGITS / 2 + 0.03;

/** The symbol's size and its lift off the baseline in em of the text it follows: its ink as high as the digits */
export function symbolBox(klass: Klass): { size: number; lift: number } {
  return inkBox(CLASS_SYMBOLS[klass].ink);
}
/** A mark of the 60 box sized and lifted by its ink, the top and the bottom of it in the box */
export function inkBox([top, bottom]: [number, number]): { size: number; lift: number } {
  const size = (INK_HEIGHT * 60) / (bottom - top);
  return { size: r3(size), lift: r3(INK_MIDDLE - (size * (60 - (top + bottom) / 2)) / 60) };
}
const r3 = (v: number) => Math.round(v * 1000) / 1000;

/*
 * The amount and state icons, see meta/VisualDesign.md, Icons for amounts: drawn as the Class symbols, one
 * ink in the 60 box, the details inside cut out of it, so the card stock shows through on any stock.
 */
type IconLayer =
  /** an area filled in the ink, or in a Class color */
  | { as: 'fill'; d: string; evenodd?: boolean; t?: string; klass?: Klass }
  /** a line stroked `w` wide, round ends */
  | { as: 'line'; d: string; w: number; t?: string }
  /** a gap cut out of the ink drawn before it: an area or a line `w` wide */
  | { as: 'cut'; d: string; w?: number; t?: string };

export interface AmountIcon {
  name: string;
  layers: IconLayer[];
  /** the ink's top and bottom in the 60 box: it sizes and places the icon as a Class symbol */
  ink: [number, number];
}

const box = (x: number, y: number, w: number, h: number, r = 0) =>
  r
    ? `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`
    : `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
const tri = (a: Pt, b: Pt, c: Pt) => `M${pt(a)}L${pt(b)}L${pt(c)}Z`;
/** an arrowhead with its tip at p, pointing along the unit vector u, len long, hw half wide */
function head(p: Pt, u: Pt, len: number, hw: number): string {
  const b: Pt = [p[0] - u[0] * len, p[1] - u[1] * len];
  return tri(p, [b[0] - u[1] * hw, b[1] + u[0] * hw], [b[0] + u[1] * hw, b[1] - u[0] * hw]);
}
/** Restore: two half turns round the middle, an arrowhead past each end */
function turns(): IconLayer[] {
  const R = 20;
  const P = (deg: number): Pt => [30 + R * Math.cos((deg * Math.PI) / 180), 30 + R * Math.sin((deg * Math.PI) / 180)];
  const arc = (a: number, b: number) => `M${pt(P(a))}A${R} ${R} 0 0 1 ${pt(P(b))}`;
  const tip = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    const u: Pt = [-Math.sin(a), Math.cos(a)];
    const p = P(deg + 6);
    return head([p[0] + u[0] * 6, p[1] + u[1] * 6], u, 15, 11);
  };
  return [{ as: 'line', d: arc(198, 318) + arc(18, 138), w: 7 }, { as: 'fill', d: tip(318) + tip(138) }];
}
const POLE = box(27.25, 4, 5.5, 54, 2.75);
const CARD_HALF = 'M15 4H29L25 18L32 30L26 44L30 56H15Q10 56 10 51V9Q10 4 15 4Z';

export const AMOUNT_ICONS = {
  /** a bolt: the token in Hand, spent on any Action */
  energy: { name: 'Energy', layers: [{ as: 'fill', d: 'M24 1H46L36 22H51L18 59L25 33H10Z' }], ink: [1, 59] },
  /** a crate braced with an X, seen flat: the token in a Star, never the wire cube of a Base */
  goods: {
    name: 'Goods',
    layers: [
      { as: 'fill', d: box(4, 6, 52, 48, 4) + box(11, 13, 38, 34), evenodd: true },
      { as: 'line', d: 'M14 16L46 44M46 16L14 44', w: 6.5 },
    ],
    ink: [6, 54],
  },
  /** four lobes in the four Class colors, Military at the top and on clockwise: one Power of any of them */
  power: {
    name: 'Power of any Class',
    layers: [
      { as: 'fill', d: 'M16 16A14 14 0 0 1 44 16L30 30Z', klass: 'M' },
      { as: 'fill', d: 'M44 16A14 14 0 0 1 44 44L30 30Z', klass: 'C' },
      { as: 'fill', d: 'M44 44A14 14 0 0 1 16 44L30 30Z', klass: 'S' },
      { as: 'fill', d: 'M16 44A14 14 0 0 1 16 16L30 30Z', klass: 'P' },
      { as: 'cut', d: 'M0 0L60 60M60 0L0 60', w: 4.5 },
    ],
    ink: [2, 58],
  },
  /** an arrow both ways: a Distance; flat, so sized as if it were 44 high, an arrow and not a bar */
  range: {
    name: 'Range',
    layers: [
      { as: 'line', d: 'M17 30H43', w: 6 },
      { as: 'fill', d: head([2, 30], [-1, 0], 17, 13) + head([58, 30], [1, 0], 17, 13) },
    ],
    ink: [8, 52],
  },
  /** a weight with a handle: what a card lifts */
  capacity: {
    name: 'Capacity',
    layers: [
      { as: 'line', d: 'M38 13.5A8 8 0 1 0 22 13.5A8 8 0 1 0 38 13.5Z', w: 5.5 },
      { as: 'fill', d: 'M14 23H46Q49 23 50 26L57 54Q58 58 54 58H6Q2 58 3 54L10 26Q11 23 14 23Z' },
    ],
    ink: [2.75, 58],
  },
  /** a balance: what a card weighs as Cargo */
  size: {
    name: 'Size',
    layers: [
      { as: 'line', d: 'M30 8V52M6 14H54', w: 5 },
      { as: 'line', d: 'M12 14L5 36M12 14L19 36M48 14L41 36M48 14L55 36', w: 3.5 },
      { as: 'fill', d: box(16, 51, 28, 7, 3) + 'M2 36H22A10 10 0 0 1 2 36ZM38 36H58A10 10 0 0 1 38 36Z' },
    ],
    ink: [5.5, 58],
  },
  /** a shield, its right half hollow */
  defense: {
    name: 'Defense',
    layers: [
      { as: 'fill', d: 'M30 2L55 10V28C55 44 44 53 30 58C16 53 5 44 5 28V10Z' },
      { as: 'cut', d: 'M33 12L47 16.5V29C47 40 40 46.5 33 49.5Z' },
    ],
    ink: [2, 58],
  },
  /** a card lifting off: one more card into Hand */
  draw: {
    name: 'Draw',
    layers: [
      { as: 'fill', d: box(15, 5, 32, 50, 5), t: 'rotate(10 30 30)' },
      { as: 'cut', d: 'M31 45V18M22 27L31 18L40 27', w: 5, t: 'rotate(10 30 30)' },
    ],
    ink: [2.6, 57.4],
  },
  /** two half turns: a Structure turned end over end, back to its Strong End */
  restore: { name: 'Restore', layers: turns(), ink: [5, 55] },
  /** the Hero shape, a head over the shoulders: after a plus one more Hero, see [[PlusHero]] */
  hero: { name: 'Hero', layers: [{ as: 'fill', d: HERO_OUTLINE }], ink: [0, 60] },
  /** a swallowtail flag: a Star held */
  control: { name: 'Control', layers: [{ as: 'fill', d: box(8, 2, 6.5, 56, 3.25) + 'M14 4H54L45 16.5L54 29H14Z' }], ink: [2, 58] },
  /** two flags crossed: a tie for Control */
  disputed: {
    name: 'Disputed',
    layers: [
      { as: 'fill', d: POLE + 'M28 5H5L12 15L5 25H28Z', t: 'rotate(-20 30 36)' },
      { as: 'cut', d: POLE, w: 5, t: 'rotate(20 30 36)' },
      { as: 'fill', d: POLE + 'M32 5H55L48 15L55 25H32Z', t: 'rotate(20 30 36)' },
    ],
    ink: [2, 58],
  },
  /** an eye struck through */
  hidden: {
    name: 'Hidden',
    layers: [
      { as: 'fill', d: 'M2 30Q30 -2 58 30Q30 62 2 30ZM17 30a13 13 0 1 0 26 0a13 13 0 1 0 -26 0Z', evenodd: true },
      { as: 'fill', d: 'M23 30a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z' },
      { as: 'cut', d: 'M11 53L49 7', w: 13 },
      { as: 'line', d: 'M11 53L49 7', w: 5.5 },
    ],
    ink: [4.25, 55.75],
  },
  /** a card broken in two, the halves apart */
  damaged: {
    name: 'Damaged',
    layers: [
      { as: 'fill', d: CARD_HALF, t: 'rotate(-9 10 56)' },
      { as: 'fill', d: 'M33 4H45Q50 4 50 9V51Q50 56 45 56H34L30 44L36 30L29 18Z', t: 'rotate(9 50 56)' },
    ],
    ink: [2, 58],
  },
} satisfies Record<string, AmountIcon>;
export type IconName = keyof typeof AMOUNT_ICONS;

const KLASS_INK: Record<Klass, string> = { M: '--text-m', C: '--text-c', P: '--text-p', S: '--text-s' };
const KLASS_FALLBACK: Record<Klass, string> = { M: '#d3222a', C: '#12873d', P: '#c96f00', S: '#1e4fc8' };

/**
 * The icon's inside for an <svg viewBox="0 0 60 60">, in currentColor: a cut masks the ink drawn before it,
 * so a mark drawn after a cut lies whole over the gap; `id` is unique on the page, the masks are named by it
 */
export function iconMarkup(name: IconName, id: string): string {
  let ink = '';
  let cuts = 0;
  for (const l of AMOUNT_ICONS[name].layers as IconLayer[]) {
    const t = l.t ? ` transform="${l.t}"` : '';
    if (l.as === 'cut') {
      const gap = l.w ? `fill="none" stroke="#000" stroke-width="${l.w}" stroke-linecap="round" stroke-linejoin="round"` : 'fill="#000"';
      const m = `${id}-${++cuts}`;
      ink = `<mask id="${m}" maskUnits="userSpaceOnUse" x="-10" y="-10" width="80" height="80"><rect x="-10" y="-10" width="80" height="80" fill="#fff"/><path d="${l.d}" ${gap}${t}/></mask><g mask="url(#${m})">${ink}</g>`;
    } else if (l.as === 'line') {
      ink += `<path d="${l.d}" fill="none" stroke="currentColor" stroke-width="${l.w}" stroke-linecap="round" stroke-linejoin="round"${t}/>`;
    } else {
      const fill = l.klass ? `var(${KLASS_INK[l.klass]}, ${KLASS_FALLBACK[l.klass]})` : 'currentColor';
      ink += `<path d="${l.d}" fill="${fill}"${l.evenodd ? ' fill-rule="evenodd"' : ''}${t}/>`;
    }
  }
  return ink;
}
let icons = 0;
/** a page-unique id for an icon's masks */
export const iconId = () => `amount-icon-${++icons}`;
