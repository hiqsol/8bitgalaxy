// How a Space Type looks: the fill and the edge of its tile on the board's FieldView, and the printed tile,
// tileSvg, of the Deck gallery and the action panel; see meta/VisualDesign.md, Space tiles
import { type Klass, type Space, type SpaceType, spacePlus, spaceSpec } from '@8bitgalaxy/engine';
import { CLASS_SYMBOLS, iconId, iconMarkup } from './skin/symbols';

export interface SpaceLook {
  fill: string;
  stroke: string;
  /** the Type's own color on the printed tile: its picture */
  hue: string;
  /** a word for the tile: the plain Space is just Space, `Hyper pass`, `Black hole` */
  name: string;
  /** the rules page of the Type, see [[Sector]] */
  page: string;
}

export const SPACE_LOOK: Record<SpaceType, SpaceLook> = {
  normal: { fill: '#1c2a52', stroke: 'rgba(255, 255, 255, 0.7)', hue: '#8fa6ff', name: 'Space', page: 'Sector' },
  belt: { fill: '#5a4632', stroke: 'rgba(255, 220, 160, 0.7)', hue: '#e0a05a', name: 'Belt', page: 'Belt' },
  nebula: { fill: '#000', stroke: 'rgba(220, 160, 255, 0.8)', hue: '#c07cff', name: 'Nebula', page: 'Nebula' },
  quasar: { fill: '#5e5420', stroke: 'rgba(255, 240, 140, 0.8)', hue: '#ffd84a', name: 'Quasar', page: 'Quasar' },
  pulsar: { fill: '#1d4a5e', stroke: 'rgba(140, 220, 255, 0.8)', hue: '#4fd8ff', name: 'Pulsar', page: 'Pulsar' },
  hyperpass: { fill: '#5e1d4a', stroke: 'rgba(255, 140, 220, 0.8)', hue: '#ff5fc8', name: 'Hyper pass', page: 'HyperPass' },
  void: { fill: '#000', stroke: '#333', hue: '#6a6a6a', name: 'Void', page: 'Void' },
  blackhole: { fill: '#17234a', stroke: '#b07cff', hue: '#ff9a3c', name: 'Black hole', page: 'BlackHole' },
};

/** The Types a route passes only with [[Navigation]]: printed on black, their edge dashed */
export const NAVI_SPACES: readonly SpaceType[] = ['void', 'nebula'];

/** The CSS variables a tile's polygon reads: `fill: var(--sp-fill)` */
export const spaceVars = (type: SpaceType) => `--sp-fill: ${SPACE_LOOK[type].fill}; --sp-stroke: ${SPACE_LOOK[type].stroke}`;

/*
 * The printed tile, a flat poster: a bar 200 x 60 with 5 sides, as it lies along a Star's side: its point fills the
 * corner where three tiles meet, its flat end meets the other tile of the side, so the Lengths of a side meet in its
 * middle. It reads from the flat end on the left to the point on the right, `R|+2g picture>`: the Length, once and
 * large, then its sign, a two-way arrow across the tile, the way a Group crosses it from one Star to the other; right
 * by the arrow the Price `o4` and what the Type does in white icons; then the Type as a picture of flat shapes in
 * three tones of its hue toward the point, cut off by it. The stock is the night sky, black for the Types a route
 * passes only with Navigation, their edge and arrow dashed, and for a Black hole, no arrow at all.
 */
const FONT = "'Barlow Condensed', 'Arial Narrow', sans-serif";
const SKY = '#0f1838';
/** the halo under the white marks */
const SHADE = '#0b0f22';
const INK = '#fff';
/** the Science of a Pulsar in the Science text tone for a dark card */
const SCIENCE = '#9fc0ff';
/** a Plus of Power in its Class's text tone for a dark card */
const KLASS_TONE: Record<Klass, string> = { M: '#ff6f69', C: '#5be08e', P: '#ffc62e', S: SCIENCE };
/** the spent Plus of a Weak face, grey as a spent Ability on a card, see [[PlusHero]] 4 */
const SPENT = '#999';
/** the silhouette of a Weak face's Strong picture, a shade lighter than the night or the black */
const GHOST = 'rgba(255, 255, 255, 0.14)';
/** the outline of a Weak face's Length, as of the Weak End's L + X on a card: `--hollow` of skin/badge.css */
const HOLLOW = 3;
/** the tile `span` long: 200 as printed, longer on the PP board, as the legacy pentagons; the flat end at 0 */
const shape = (span: number, from = 0) => `M${from} 0H${span - 17}L${span} 30L${span - 17} 60H${from}Z`;
/** the Length's middle, the arrow right of it, the Price and the marks right of the arrow */
const LENGTH_X = 25;
const ARROW_X = 50;
const MARKS_X = 59;
const ART_SCALE = 0.72;
/** the Types whose picture is drawn smaller, a single body that would crowd the tile */
const ART_SMALL: Partial<Record<SpaceType, number>> = { blackhole: 26 / 30, pulsar: 0.85, nebula: 0.85, hyperpass: 0.8 };

const box = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
/** a mark drawn in a 60 box, put at x, y, s wide */
const at = (x: number, y: number, s: number, inner: string) => `<g transform="translate(${r1(x)} ${r1(y)}) scale(${r1(s / 60, 1000)})">${inner}</g>`;
const r1 = (v: number, k = 10) => Math.round(v * k) / k;
const text = (x: number, y: number, size: number, fill: string, s: string | number, anchor = 'middle', weight = 800) =>
  `<text x="${r1(x)}" y="${r1(y)}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" font-family="${FONT}">${s}</text>`;

/** the tones of a hue: toward white by k, toward black by k */
const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
const light = (hex: string, k: number) => `rgb(${rgb(hex).map((v) => Math.round(v + (255 - v) * k)).join(',')})`;
const dark = (hex: string, k: number) => `rgb(${rgb(hex).map((v) => Math.round(v * (1 - k))).join(',')})`;
/** a random of its seed, the same picture on every print */
function random(seed: number) {
  let s = seed * 9301 + 49297;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
}
/** a four-pointed star */
const sparkle = (x: number, y: number, k: number, c: string) => {
  const q = k * 0.12;
  return `<path d="M${x} ${y - k}Q${x + q} ${y - q} ${x + k} ${y}Q${x + q} ${y + q} ${x} ${y + k}Q${x - q} ${y + q} ${x - k} ${y}Q${x - q} ${y - q} ${x} ${y - k}Z" fill="${c}"/>`;
};

/**
 * The pictures of the Types, flat shapes centred at x, y in the light L, the hue h and the dark D of the Type's hue;
 * a plain Space only a few stars, a Void nothing
 */
type Art = (x: number, y: number, L: string, h: string, D: string, r: () => number) => string;
const PICTURE: Record<SpaceType, Art> = {
  normal: (x, y, L) =>
    [[-44, -14, 3.6], [-18, 10, 4.6], [8, -12, 3], [34, 12, 3.8], [52, -16, 2.6]].map(([a, b, k]) => sparkle(x + a, y + b, k, L)).join('') +
    [[-30, 16], [-6, -20], [20, 2], [44, -2], [-50, 6]].map(([a, b]) => `<circle cx="${x + a}" cy="${y + b}" r="1.1" fill="${L}"/>`).join(''),
  /** rocks of three tones scattered in a band that bows as it rises toward the point, clear of the marks by the arrow */
  belt: (x, y, L, h, D, r) => {
    let s = '';
    for (let i = 0; i < 24; i++) {
      const t = (i + r()) / 24;
      const across = (r() - 0.5) * 34 - 22 * (Math.sin(t * Math.PI) - 0.6);
      const cx = x + 58 - t * 116 - across * 0.56;
      const cy = y + 36 - t * 72 + across * 0.83;
      const k = 3 + r() * r() * 8;
      const pts = [0, 1, 2, 3, 4, 5].map((j) => {
        const a = (j / 6) * Math.PI * 2 + r();
        const rr = k * (0.75 + r() * 0.4);
        return `${r1(cx + rr * Math.cos(a))},${r1(cy + rr * Math.sin(a))}`;
      });
      s += `<polygon points="${pts.join(' ')}" fill="${[D, h, L][i % 3]}"/>`;
    }
    return s;
  },
  /** a cloud, dark on the black of a Navigation tile */
  nebula: (x, y, L, h) =>
    `<circle cx="${x - 30}" cy="${y + 12}" r="26" fill="${dark(h, 0.75)}"/><circle cx="${x + 8}" cy="${y - 10}" r="22" fill="#3a1030"/><circle cx="${x + 30}" cy="${y + 16}" r="24" fill="${dark(h, 0.62)}"/><circle cx="${x - 6}" cy="${y + 18}" r="14" fill="${dark(h, 0.45)}"/><circle cx="${x + 54}" cy="${y - 18}" r="10" fill="${dark(h, 0.75)}"/>`,
  /** a bright core in its disc, a jet out of it */
  quasar: (x, y, L, h, D) =>
    `<circle cx="${x}" cy="${y}" r="26" fill="${D}"/><path d="M${x - 90} ${y}L${x} ${y - 4}L${x + 44} ${y}L${x} ${y + 4}Z" fill="${h}"/><circle cx="${x}" cy="${y}" r="15" fill="${h}"/><ellipse cx="${x}" cy="${y}" rx="5" ry="24" fill="${L}"/><circle cx="${x}" cy="${y}" r="7" fill="#fff"/>`,
  /** a spinning star in its pulses, two beams; the one toward the flat end out past the edge, drawn mirrored */
  pulsar: (x, y, L, h, D) =>
    `<circle cx="${x}" cy="${y}" r="40" fill="${D}" opacity=".55"/><circle cx="${x}" cy="${y}" r="28" fill="${D}"/><circle cx="${x}" cy="${y}" r="17" fill="${dark(h, 0.15)}"/><path d="M${x} ${y}L${x + 112} ${y - 75}L${x + 130} ${y - 52}ZM${x} ${y}L${x - 90} ${y + 60}L${x - 104} ${y + 42}Z" fill="${L}"/><circle cx="${x}" cy="${y}" r="6" fill="#fff"/>`,
  /** a tunnel: rings narrowing to its far end */
  hyperpass: (x, y, L, h, D) =>
    ([[70, 34, D], [54, 26, h], [38, 18, D], [24, 11, L], [11, 5, '#fff']] as const).map(([rx, ry, c], k) => `<ellipse cx="${x + k * 4}" cy="${y}" rx="${rx}" ry="${ry}" fill="${c}"/>`).join(''),
  /** the hole in its lensed ring, the halves mirrored across the accretion disc: the upper one runs into the disc, the
   * lower one stands off it by a gap of the black; a thin ring of light inside, cut the same way */
  blackhole: (x, y, L, h) => {
    const g = 10;
    const R = 30;
    const r = 23;
    const off = (k: number) => r1(Math.sqrt(k * k - g * g));
    const upper = `<path d="M${r1(x - R)} ${y}A${R} ${R} 0 0 1 ${r1(x + R)} ${y}H${r1(x + r)}A${r} ${r} 0 0 0 ${r1(x - r)} ${y}Z" fill="${h}"/>`;
    const lower = `<path d="M${r1(x - off(R))} ${y + g}A${R} ${R} 0 0 0 ${r1(x + off(R))} ${y + g}H${r1(x + off(r))}A${r} ${r} 0 0 1 ${r1(x - off(r))} ${y + g}Z" fill="${h}"/>`;
    const thin = `<path d="M${r1(x - 17)} ${y}A17 17 0 0 1 ${r1(x + 17)} ${y}M${r1(x - off(17))} ${y + g}A17 17 0 0 0 ${r1(x + off(17))} ${y + g}" fill="none" stroke="${L}" stroke-width="2"/>`;
    const disc = `<path d="M${r1(x - 70)} ${y}Q${r1(x)} ${y - 7} ${r1(x + 70)} ${y}Q${r1(x)} ${y + 7} ${r1(x - 70)} ${y}Z" fill="${h}"/>`;
    return upper + lower + thin + disc;
  },
  void: () => '',
};

/** The marks of what a Type does, in a 60 box */
const MARK = {
  /** goods turn into energy */
  arrow: (c: string) => `<path d="M6 30H40" stroke="${c}" stroke-width="7" stroke-linecap="round"/><path d="M34 16L54 30L34 44Z" fill="${c}" stroke="${c}" stroke-width="3" stroke-linejoin="round"/>`,
  /** a card sinking: the Group passing a Pulsar Depletes one, the Draw icon the other way */
  deplete: (c: string, bg: string) =>
    `<g transform="rotate(10 30 30)"><path d="${box(15, 5, 32, 50, 5)}" fill="${c}"/><path d="M31 15V42M22 33L31 42L40 33" fill="none" stroke="${bg}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g>`,
  /** two rings linked: every Hyper pass connects to the others */
  link: (c: string) => `<g fill="none" stroke="${c}" stroke-width="6"><ellipse cx="21" cy="30" rx="16" ry="11"/><ellipse cx="39" cy="30" rx="16" ry="11"/></g>`,
};
const amountIcon = (name: 'goods' | 'energy', c: string) => `<g color="${c}">${iconMarkup(name, iconId())}</g>`;
const klassIcon = (k: Klass) => (c: string) => {
  const s = CLASS_SYMBOLS[k];
  // a symbol drawn in fill alone, the laurel, the cog, has no outline
  return `<path d="${s.fill}" fill="${c}"/>${s.stroke ? `<path d="${s.stroke}" fill="none" stroke="${c}" stroke-width="${s.width}" stroke-linecap="round"/>` : ''}`;
};
const science = klassIcon('S');

/** A Plus as the Notation writes it, `+2g`, `+1e`, `+1p`: the amount and what it is */
type Plus = { n: number; what: 'goods' | 'energy' } | { n: number; klass: Klass };
function readPlus(s?: string): Plus | null {
  const m = /^\+(\d+)([egpcms])$/.exec(s ?? '');
  if (!m) return null;
  if (m[2] === 'e' || m[2] === 'g') return { n: +m[1], what: m[2] === 'e' ? 'energy' : 'goods' };
  return { n: +m[1], klass: m[2].toUpperCase() as Klass };
}
/** A Plus as marks: `+2` and a crate, `+1` and the Class symbol in its tone, all grey when spent, as on a card */
function plusMarks(p: Plus, spent = false): Part[] {
  const tone = spent ? SPENT : 'klass' in p ? KLASS_TONE[p.klass] : INK;
  const icon = 'klass' in p ? klassIcon(p.klass) : (c: string) => amountIcon(p.what, c);
  return [{ n: `+${p.n}`, c: tone }, { icon, c: tone }];
}

/** one row of marks: a number is text, the rest are icons as high as its digits; width, then markup at x, baseline y */
type Part = { n: string; c: string } | { icon: (c: string) => string; c: string; w?: number };
const DIGIT = 0.705;
/** the advance of a Barlow Condensed ExtraBold character, a little generous */
const ADVANCE = 0.44;
function row(parts: Part[], size: number): { w: number; at: (x: number, y: number) => string } {
  const ih = size * DIGIT * 1.05;
  const gap = size * 0.08;
  const ws = parts.map((p) => ('n' in p ? p.n.length * size * ADVANCE : ih * (p.w ?? 1)) + gap);
  return {
    w: ws.reduce((a, b) => a + b, 0) - gap,
    at: (x, y) => {
      let s = '';
      parts.forEach((p, i) => {
        s += 'n' in p ? text(x + ws[i] - gap, y, size, p.c, p.n, 'end') : at(x, y - size * DIGIT - (ih - size * DIGIT) / 2, ih * (p.w ?? 1), p.icon(p.c));
        x += ws[i];
      });
      return s;
    },
  };
}

/**
 * What the Type does, as icons: a Deposit `+2` and a crate, goods into energy, the Pulsar's gift; the Pulsar's toll
 * is the card on its arrow, a Black hole's the cross in place of its Length
 */
function marks(type: SpaceType, plus: Plus | null): Part[] {
  switch (type) {
    case 'quasar':
      return [
        { icon: (c) => amountIcon('goods', c), c: INK },
        { icon: MARK.arrow, c: INK },
        { icon: (c) => amountIcon('energy', c), c: INK },
      ];
    case 'pulsar':
      return [
        { n: '+1', c: SCIENCE },
        { icon: science, c: SCIENCE },
      ];
    case 'hyperpass':
      return [{ icon: MARK.link, c: INK, w: 1.4 }];
    default:
      // a Deposit, a Plus of Power, see [[SpaceBag]]
      return plus ? plusMarks(plus) : [];
  }
}

/**
 * The arrow across the tile, a move from one Star to the other: dashed where a route needs Navigation; a Pulsar's
 * broken by the card a Group passing it Depletes; a Black hole has none, no move through it
 */
function arrow(type: SpaceType, navi: boolean, bg: string, x: number): string {
  const w = 3.4;
  const [y0, y1] = [3, 57];
  const hl = 10.5;
  const hw = hl * 0.62;
  const line = (a: number, z: number) => `<path d="M${x} ${r1(a)}V${r1(z)}" stroke="${INK}" stroke-width="${w}"${navi ? ' stroke-dasharray="6 3.5"' : ''}/>`;
  if (type === 'blackhole') return '';
  const heads = `<path d="M${x} ${y0}L${r1(x - hw)} ${y0 + hl}H${r1(x + hw)}ZM${x} ${y1}L${r1(x - hw)} ${y1 - hl}H${r1(x + hw)}Z" fill="${INK}"/>`;
  if (type !== 'pulsar') return line(y0 + hl - 0.5, y1 - hl + 0.5) + heads;
  const k = 25;
  return line(y0 + hl - 0.5, 30 - k / 2 - 1) + line(30 + k / 2 + 1, y1 - hl + 0.5) + heads + at(x - k / 2, 30 - k / 2, k, MARK.deplete(INK, bg));
}

/** the Price `o4`: a coin, then its number, from x, its baseline y; its width; on a Weak face the coin
 * `spent` grey as its spent Plus, the face told apart at a glance */
const PRICE_SIZE = 15;
const priceWidth = (n: number) => String(n).length * PRICE_SIZE * ADVANCE + 13;
function price(x: number, y: number, n: number, spent = false): string {
  const cx = x + 5.2;
  const cy = y - (PRICE_SIZE * DIGIT) / 2;
  return (
    text(x + 12.6, y, PRICE_SIZE, INK, n, 'start', 700) +
    `<circle cx="${r1(cx)}" cy="${r1(cy)}" r="5.2" fill="${spent ? SPENT : '#e8c860'}"/><path d="M${r1(cx)} ${r1(cy - 3.2)}V${r1(cy + 3.2)}" stroke="rgba(0,0,0,.45)" stroke-width="1.5"/>`
  );
}

let tiles = 0;

/** how a tile is drawn: `span` long, 200 as printed; `turn` its contents half round in place, upright on the board */
export interface TileFit {
  span?: number;
  turn?: boolean;
}

/**
 * A Space tile as printed, an SVG 200 x 60, read from the flat end on the left: the Length and its arrow, a Black
 * hole's cross and no arrow; by the arrow the Price and what the Type does; its picture toward the point. `plus` as
 * in the Notation, a Deposit `+2g` or a Plus of Power `+1p`; a `weak` face prints its Length hollow, as a card its
 * Weak End's L + X, the same Price on a grey coin, the Strong face's Plus `spent` in grey, see [[Sector]]; the Deck gallery, the action panel and the PP board in the badge skin
 * alike. A longer tile gives the picture the room
 */
export function tileSvg(t: { type: SpaceType; length: number; plus?: string; spent?: string; price?: number; weak?: boolean; was?: SpaceType }, fit: TileFit = {}): string {
  const span = fit.span ?? 200;
  const turn = (cx: number, cy: number, s: string) => (fit.turn ? `<g transform="rotate(180 ${r1(cx)} ${cy})">${s}</g>` : s);
  const look = SPACE_LOOK[t.type];
  const navi = NAVI_SPACES.includes(t.type);
  const hole = t.type === 'blackhole';
  const bg = navi || hole ? '#000' : SKY;
  const plus = readPlus(t.plus);
  const spent = readPlus(t.spent);
  // a Weak face of another Type prints what its Strong face did, grey: a dark Quasar's `g->e`, a quiet Pulsar's
  // Science
  const was = t.weak && t.was !== t.type ? t.was : undefined;
  const unlit = was === 'quasar' || was === 'pulsar' ? marks(was, null).map((p) => ({ ...p, c: SPENT })) : [];
  const id = `space-tile-${++tiles}`;

  const ps = [...marks(t.type, plus), ...(spent ? plusMarks(spent, true) : []), ...unlit];
  // the picture toward the point, a plain Space's stars over the room right of the arrow; drawn for a point on
  // the left, so mirrored
  const ax = (type: SpaceType) => (type === 'normal' ? (ARROW_X + span) / 2 + 8 : span - 44);
  const draw = (type: SpaceType, seed: number) => {
    const c = SPACE_LOOK[type].hue;
    const x = ax(type);
    const k = ART_SCALE * (ART_SMALL[type] ?? 1);
    const art = PICTURE[type](x, 30, light(c, 0.45), c, dark(c, 0.45), random(type === 'belt' ? 5 : seed));
    return turn(x, 30, `<g transform="translate(${r1(x)} 30) scale(${-k} ${k}) translate(${r1(-x)} -30)">${art}</g>`);
  };
  // a Belt mined, a Nebula drained to a plain Space, a Void, a Pulsar gone quiet: the Strong face's picture as a
  // silhouette under the Weak one's
  const ghost = was && (t.type === 'normal' || t.type === 'void') ? `<g filter="url(#${id}-ghost)">${draw(was, 0)}</g>` : '';
  const picture = `<g clip-path="url(#${id}-art)">${ghost}${draw(t.type, (t.price ?? 0) * 11 + t.length * 3 + (plus?.n ?? 0))}</g>`;

  // the Price and the marks right by the arrow, past the card on a Pulsar's
  const x0 = MARKS_X + (t.type === 'pulsar' ? 6 : 0);
  let r = row(ps, 25);
  if (r.w > 80) r = row(ps, (25 * 80) / r.w);
  // the Price a little further off the arrow than the marks, to stand apart from it, on both faces
  const px = x0 + 5;
  const middle =
    (t.price !== undefined ? turn(px + priceWidth(t.price) / 2, 30, `<g filter="url(#${id}-halo)">${price(px, 19, t.price, t.weak)}</g>`) : '') +
    (ps.length ? turn(x0 + r.w / 2, 30, `<g filter="url(#${id}-halo)">${r.at(x0, t.price !== undefined ? 46 : 39)}</g>`) : '');

  // a Black hole's cross as far from the flat end as from the long sides, the same either way up; a Weak face's
  // hollow, its outline in the white, the stock showing inside
  const cross = (c: string, w: number, cap = 'butt') => `<path d="M14 14L46 46M46 14L14 46" stroke="${c}" stroke-width="${w}" stroke-linecap="${cap}"/>`;
  const length = t.length
    ? turn(LENGTH_X, 30, t.weak ? text(LENGTH_X, 50, 54, INK, t.length).replace(`fill="${INK}"`, `fill="none" stroke="${INK}" stroke-width="${HOLLOW}" stroke-linejoin="round"`) : text(LENGTH_X, 50, 54, INK, t.length))
    : t.weak
      ? cross(INK, 8.5, 'square') + cross(bg, 8.5 - 2 * HOLLOW, 'square')
      : cross(INK, 8.5);
  const rim = navi ? 'stroke="#777" stroke-width="2.2" stroke-dasharray="7 5"' : hole ? 'stroke="#666" stroke-width="2"' : `stroke="${bg}" stroke-width="1"`;
  const defs =
    `<clipPath id="${id}-art"><path d="${shape(span, ARROW_X + 6)}"/></clipPath>` +
    (ghost ? `<filter id="${id}-ghost"><feFlood flood-color="${GHOST}"/><feComposite in2="SourceAlpha" operator="in"/></filter>` : '') +
    `<filter id="${id}-halo" x="-20%" y="-50%" width="140%" height="200%"><feMorphology in="SourceAlpha" operator="dilate" radius="1.5" result="d"/><feFlood flood-color="${SHADE}"/><feComposite in2="d" operator="in" result="c"/><feGaussianBlur in="c" stdDeviation="1.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  const edge = shape(span);
  return `<svg viewBox="-2 -2 ${span + 4} 64" role="img" aria-label="${look.name}"><defs>${defs}</defs><path d="${edge}" fill="${bg}"/>${picture}${middle}${turn(ARROW_X, 30, arrow(t.type, navi, bg, ARROW_X))}${length}<path d="${edge}" fill="none" ${rim}/></svg>`;
}

/** The tile of a Space of the game, or of a drawn one, on the face that is up: a Weak one its Length hollow, its
 * Plus spent, the same Price */
export const spaceTile = (sp: Pick<Space, 'type' | 'length' | 'deposit' | 'power' | 'cost' | 'strong'>, fit?: TileFit) =>
  tileSvg({ type: sp.type, length: sp.length, plus: spacePlus(sp), price: sp.cost, ...(sp.strong ? { spent: spacePlus(sp.strong), weak: true, was: sp.strong.type } : {}) }, fit);

/** A Space's title on the board: hidden, or its face and Price, a Weak face what restores it */
export const spaceTitle = (sp: Space) =>
  `Space ${sp.id}: ${!sp.revealed ? 'hidden' : `${spaceSpec(sp)}${sp.strong ? `, the Weak face of ${spaceSpec(sp.strong)}` : ''}, Price ${sp.cost}${sp.strong ? ': a Manage restores it' : ''}`}`;

/** A tile not yet explored: its back, a plain grey stock in the same shape, none of the blue of a plain Space;
 * its colors the CSS variables --tile-back and --tile-back-rim, to tune them live */
export const tileBackSvg = (span = 200) =>
  `<svg viewBox="-2 -2 ${span + 4} 64" role="img" aria-label="Hidden Space"><path d="${shape(span)}" style="fill: var(--tile-back, #222); stroke: var(--tile-back-rim, rgba(200, 210, 235, 0.6))" stroke-width="1.6"/></svg>`;
