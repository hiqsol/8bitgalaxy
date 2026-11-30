// The Class symbols of the badge skin, see meta/VisualDesign.md, Icons for powers: a Power's number is
// followed by its Class symbol, `+2` and a cog for Production. Drawn in a 60 x 60 box like the Type shapes.
import type { Klass } from '@8bitgalaxy/engine';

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
  const [top, bottom] = CLASS_SYMBOLS[klass].ink;
  const size = (INK_HEIGHT * 60) / (bottom - top);
  return { size: r3(size), lift: r3(INK_MIDDLE - (size * (60 - (top + bottom) / 2)) / 60) };
}
const r3 = (v: number) => Math.round(v * 1000) / 1000;
