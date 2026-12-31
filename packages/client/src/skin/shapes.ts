// The Type shapes of the cards, see meta/VisualDesign.md, Icons for types; the reference of every drawing of them.
// The same numbers draw the design canvas: a change of a shape goes to both.
import type { CardDef, CardType } from '@8bitgalaxy/engine';

/** The badge in legacy pixels: the Level box is 46 x 60, the shape's 60 x 60 box is scaled by SCALE from x = LEVEL_W */
export const LEVEL_W = 46;
export const LEVEL_H = 60;
/** the Type shape is as high as the Class color, no higher */
export const SCALE = 1;
export const BADGE_W = Math.round(LEVEL_W + 60 * SCALE);
export const BADGE_H = Math.round(60 * SCALE);
/** the SVG transform that puts a 60 x 60 outline into the badge */
export const SHAPE_TRANSFORM = `translate(${LEVEL_W} 0) scale(${SCALE})`;

export interface Shape {
  /** the outline in the 60 x 60 box */
  outline: string;
  /** the Class color in badge pixels: left of the outline, cut at the Level box's bottom */
  klass: string;
  /** the inner image in the 60 x 60 box, a darker tone of the Origin: areas filled, lines stroked */
  shade?: string;
  lines?: string;
  /** a part under the outline, drawn first: the outline cuts the gap out of it where they cross */
  under?: { outline: string; shade?: string };
}

type Pt = [number, number];
const r1 = (v: number) => Math.round(v * 10) / 10;
const polar = (r: number, a: number, cx = 30, cy = 30): Pt => [r1(cx + r * Math.cos(a)), r1(cy + r * Math.sin(a))];
const path = (pts: Pt[]) => 'M' + pts.map(([x, y]) => `${r1(x)} ${r1(y)}`).join(' L') + 'Z';
const circle = (r: number, cx = 30, cy = 30) => `M${r1(cx - r)} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 -${2 * r} 0Z`;

/** a polygon cut to y <= LEVEL_H (Sutherland-Hodgman against one edge) */
function cut(pts: Pt[]): Pt[] {
  const out: Pt[] = [];
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length];
    const ain = a[1] <= LEVEL_H;
    if (ain) out.push(a);
    if (ain !== b[1] <= LEVEL_H) {
      const t = (LEVEL_H - a[1]) / (b[1] - a[1]);
      out.push([a[0] + t * (b[0] - a[0]), LEVEL_H]);
    }
  });
  return out;
}
/** the card's corner inside its 1 px border: the legacy Card clips nothing, the Class color rounds itself */
const CORNER = 19;
/**
 * The Class color from points of the 60 box left of the outline, the first at the top left, the last at
 * the bottom left: kept on the card, x >= 0, and rounded at the card's corner.
 */
function klass(pts: Pt[]): string {
  const p = cut(pts.map(([x, y]): Pt => [Math.max(0, x * SCALE + LEVEL_W), y * SCALE]));
  const inner = p.slice(1, -1).map(([x, y]) => `${r1(x)} ${r1(y)}`);
  return `M0 ${LEVEL_H} L0 ${CORNER} A${CORNER} ${CORNER} 0 0 1 ${CORNER} 0 L${inner.join(' L')}Z`;
}
/** a shape that covers its middle column from top to bottom: the Class color runs to the middle, the shape hides the rest */
const HALF: Pt[] = [[-50, 0], [30, 0], [30, 60], [-50, 60]];

const shape = (outline: string, area: Pt[], inner: { shade?: string; lines?: string; under?: Shape['under'] } = {}): Shape => ({
  outline,
  klass: klass(area),
  ...inner,
});

/**
 * A path turned by deg about the box's middle and scaled by s there, as SVG's rotate(deg 30 30) scale(s):
 * the absolute commands M L H V Q C A Z only; H and V become L.
 */
function turned(d: string, deg: number, s: number): string {
  const a = (deg * Math.PI) / 180;
  const [cos, sin] = [Math.cos(a), Math.sin(a)];
  const at = (x: number, y: number) => {
    const [u, v] = [(x - 30) * s, (y - 30) * s];
    return `${r1(30 + u * cos - v * sin)} ${r1(30 + u * sin + v * cos)}`;
  };
  let [x, y] = [0, 0];
  let out = '';
  for (const [, cmd, args] of d.matchAll(/([MLHVQCAZ])([^MLHVQCAZ]*)/g)) {
    const n = (args.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    if (cmd === 'Z') out += 'Z';
    else if (cmd === 'H' || cmd === 'V') {
      for (const v of n) [x, y] = cmd === 'H' ? [v, y] : [x, v];
      out += `L${at(x, y)}`;
    } else if (cmd === 'A') {
      for (let i = 0; i < n.length; i += 7) {
        [x, y] = [n[i + 5], n[i + 6]];
        out += `A${r1(n[i] * s)} ${r1(n[i + 1] * s)} ${r1(n[i + 2] + deg)} ${n[i + 3]} ${n[i + 4]} ${at(x, y)}`;
      }
    } else {
      const pts: string[] = [];
      for (let i = 0; i < n.length; i += 2) pts.push(at(n[i], n[i + 1]));
      [x, y] = [n[n.length - 2], n[n.length - 1]];
      out += cmd + pts.join(' ');
    }
  }
  return out;
}
/** an open jaw: a disk of radius r at c, a slot of half width h opening toward deg, its bottom db past the middle */
function jaw(cx: number, cy: number, r: number, h: number, db: number, deg: number): string {
  const a = (deg * Math.PI) / 180;
  const [u, v] = [[Math.cos(a), Math.sin(a)], [-Math.sin(a), Math.cos(a)]];
  const s = Math.sqrt(r * r - h * h);
  const p = (pv: number, pu: number) => `${r1(cx + v[0] * pv + u[0] * pu)} ${r1(cy + v[1] * pv + u[1] * pu)}`;
  return `M${p(h, s)}L${p(h, -db)}L${p(-h, -db)}L${p(-h, s)}A${r} ${r} 0 1 0 ${p(h, s)}Z`;
}
/**
 * The Tool: a double open ended spanner, its jaws turned 15°, over a claw hammer, crossed: both drawn upright
 * in the 60 box, the spanner turned 45° to the top right, the hammer -45° to the top left, both scaled by 1.08
 */
const TOOL_SCALE = 1.08;
const SPANNER = jaw(30, 11, 11.5, 4.8, 1, -75) + 'M25.5 19Q30 21.5 34.5 19L33.6 41Q30 38.5 26.4 41Z' + jaw(30, 49, 11.5, 4.8, 1, 105);
const SPANNER_GROOVE = 'M29 23H31V37H29Z';
/** the face, the neck, the head, the claw curving to the handle, the handle */
const HAMMER = 'M12 4H18V6H23V4Q23 2 25 2H37Q45 2 48 9Q50 14 49 20Q45 12 37 13V16H34V57Q34 60 31 60H29Q26 60 26 57V16H25Q23 16 23 14V11H18V13H12Z';
const HAMMER_SHADE = 'M12 4H18V13H12Z' + 'M26 42H34V57Q34 60 31 60H29Q26 60 26 57Z';
/**
 * The Class color runs to the Tool's left edge, never past it: the edge row by row from the shape's pixels,
 * 2.5 inside it, the least of ±4 rows so it doesn't run into the lower jaw; measured in a browser
 */
const TOOL_EDGE: Pt[] = [
  [15.7, 0], [13.7, 2], [11.7, 4], [9.7, 6], [7.7, 8], [6.5, 10], [6.5, 12], [6.5, 14], [2.7, 16], [2.5, 18], [2.5, 20],
  [2.5, 22], [2.5, 24], [2.5, 26], [2.5, 28], [2.5, 30], [3, 32], [5, 34], [6.4, 36], [5.8, 38], [5.6, 40], [5.6, 42],
  [5.6, 44], [5.6, 46], [5.6, 48], [11.8, 50], [11.8, 52], [0, 54], [0, 56], [0, 58], [0, 60],
];
/** a fat star: tips reach the top and the bottom of the box, so it looks as big as the others */
const SR = 33.2;
const STAR = Array.from({ length: 10 }, (_, i) => polar(i % 2 ? SR * 0.5 : SR, -Math.PI / 2 + (i * Math.PI) / 5, 30, SR));

/**
 * A wire cube, all 12 edges, its outline a hexagon: turned a little off the isometric view so the back
 * corner shows apart from the front one. Axes in pixels, scaled to the 60 box, the lines half a line inside.
 */
function cube(): { outline: string; lines: string } {
  const axes: Pt[] = [[27, 12], [-23, 15], [4, -35]];
  const corner = (v: number[]): Pt => [0, 1].map((d) => v.reduce((n, on, i) => n + on * axes[i][d], 0)) as Pt;
  // the bounds: x -23..31, y -35..27, the top and the bottom corners on x = 4
  const s = 60 / 62;
  const at = (v: number[], k = 1): Pt => {
    const [x, y] = corner(v);
    return [r1(30 + (x - 4) * s * k), r1(30 + (y + 4) * s * k)];
  };
  const hull = [[0, 0, 1], [1, 0, 1], [1, 0, 0], [1, 1, 0], [0, 1, 0], [0, 1, 1]];
  const edges: string[] = [];
  for (let n = 0; n < 8; n++) {
    const v = [n & 1, (n >> 1) & 1, (n >> 2) & 1];
    v.forEach((on, i) => {
      if (on) return;
      const w = v.map((x, j) => (j === i ? 1 : x));
      const [p, q] = [at(v, 0.955), at(w, 0.955)];
      edges.push(`M${p[0]} ${p[1]}L${q[0]} ${q[1]}`);
    });
  }
  return { outline: path(hull.map((v) => at(v))), lines: edges.join('') };
}
const CUBE = cube();
/** a globe: the rim, two meridians and the middle one, the equator and two parallels */
function globe(r = 28.7): string {
  const p = 14;
  const w = r1(Math.sqrt(r * r - p * p));
  return circle(r) + `M${30 - 12} 30a12 ${r} 0 1 0 24 0a12 ${r} 0 1 0 -24 0Z` +
    `M30 ${r1(30 - r)}V${r1(30 + r)}M${r1(30 - r)} 30H${r1(30 + r)}` +
    `M${r1(30 - w)} ${30 - p}H${r1(30 + w)}M${r1(30 - w)} ${30 + p}H${r1(30 + w)}`;
}
/** a ring around a planet: an ellipse turned by deg */
function ring(rx: number, ry: number, deg: number, cx = 30, cy = 30): string {
  const a = (deg * Math.PI) / 180;
  const [dx, dy] = [r1(rx * Math.cos(a)), r1(rx * Math.sin(a))];
  const e = `A${rx} ${ry} ${deg} 1 0`;
  return `M${r1(cx - dx)} ${r1(cy - dy)}${e} ${r1(cx + dx)} ${r1(cy + dy)}${e} ${r1(cx - dx)} ${r1(cy - dy)}Z`;
}
/** a bevelled star: one half of each point darker */
const facets = STAR.filter((_, i) => i % 2 === 0)
  .map((tip, k) => `M30 ${SR}L${tip[0]} ${tip[1]}L${STAR[2 * k + 1][0]} ${STAR[2 * k + 1][1]}Z`)
  .join('');

const HERO_BODY = 'M18.9 37.5C8.5 37.5 0 46 0 56.4C0 58.4 1.6 60 3.6 60H56.4C58.4 60 60 58.4 60 56.4C60 46 51.5 37.5 41.1 37.5Z';
/** the Hero's outline, a head over the shoulders: the Type shape and the icon of [[PlusHero]] */
export const HERO_OUTLINE = circle(16.9, 30, 16.9) + HERO_BODY;

export const SHAPES: Record<CardType | 'World', Shape> = {
  /**
   * an arrowhead to the right, a notch at the tail, the lower wing darker: a paper plane; 6 higher than
   * the box, its sharp corners make it look smaller than the others, the tail runs below the Class color
   */
  Ship: shape('M2 0 L60 33 L2 66 L18 33Z', [[-50, 0], [2, 0], [18, 33], [2, 66], [-50, 66]], { shade: 'M18 33 L60 33 L2 66Z' }),
  /** a claw hammer under a double open ended spanner, crossed: the spanner's groove, the hammer's face and grip darker */
  Tool: shape(turned(SPANNER, 45, TOOL_SCALE), [[-50, 0], ...TOOL_EDGE, [-50, 60]], {
    shade: turned(SPANNER_GROOVE, 45, TOOL_SCALE),
    under: { outline: turned(HAMMER, -45, TOOL_SCALE), shade: turned(HAMMER_SHADE, -45, TOOL_SCALE) },
  }),
  /** a wire cube, its outline a hexagon */
  Base: shape(CUBE.outline, HALF, { lines: CUBE.lines }),
  /** Font Awesome Free user-large (CC BY 4.0, fontawesome.com/license/free) in the 60 box: the head, the body darker */
  Hero: shape(HERO_OUTLINE, HALF, { shade: HERO_BODY }),
  /** a globe of meridians */
  Colony: shape(circle(30), HALF, { lines: globe() }),
  Hyperstructure: shape(path(STAR), [[-50, 0], STAR[0], STAR[9], STAR[8], STAR[7], STAR[6], [-50, STAR[6][1]]], { shade: facets }),
  /** a ringed planet */
  World: shape(circle(30), HALF, { lines: ring(26, 7, -20) }),
};

/** a mask id unique in the page: the Deck gallery mounts a Vue app per card, so useId repeats */
let masks = 0;
export const maskId = () => `badge-gap-${++masks}`;

/** a World is a Colony with a shape of its own, as with the Type images */
export const shapeOf = (def: CardDef): Shape => (def.id.startsWith('World') ? SHAPES.World : SHAPES[def.type]);
