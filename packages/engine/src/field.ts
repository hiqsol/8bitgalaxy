// [[Field]] geometry: Stars, Space tiles, routes and [[Distance]].
import type { PlayerId, Space, State } from './types';

/** Side of a Star: o'clock bearings on it and the shared bearings of the neighbour */
const SIDES = [
  { bearings: [1, 2], dRow: -1, shared: [8, 7] }, // upper right
  { bearings: [3, 4], dRow: 0, shared: [10, 9] }, // right
  { bearings: [5, 6], dRow: 1, shared: [12, 11] }, // lower right
  { bearings: [7, 8], dRow: 1, shared: [2, 1] }, // lower left
  { bearings: [9, 10], dRow: 0, shared: [4, 3] }, // left
  { bearings: [11, 12], dRow: -1, shared: [6, 5] }, // upper left
];

const starId = (row: number, col: number) => `${row}${col}`;

/**
 * Neighbour Star across a side, rows are offset by half a hex:
 * the middle row is the widest, see the [[Scenario]] schematic.
 */
function neighbour(rows: string[][], row: number, col: number, side: number): string | null {
  const s = SIDES[side];
  const r = row + s.dRow;
  if (r < 0 || r >= rows.length) return null;
  const wide = rows[row].length > (rows[r]?.length ?? 0);
  let c = col;
  if (s.dRow === 0) c = side === 1 ? col + 1 : col - 1;
  else {
    const right = side === 0 || side === 2;
    // from a wide row the right neighbour above or below has the same column
    if (wide) c = right ? col : col - 1;
    else c = right ? col + 1 : col;
  }
  return rows[r]?.[c] ?? null;
}

export interface SpaceSeed {
  id: string;
  sides: { star: string; bearing: number }[];
}

/** All Space tiles, a tile on a side shared by two Stars belongs to both */
export function buildSpaces(rows: string[][]): SpaceSeed[] {
  const byKey = new Map<string, SpaceSeed>();
  rows.forEach((stars, row) =>
    stars.forEach((star, col) => {
      SIDES.forEach((side, i) => {
        const other = neighbour(rows, row, col, i);
        side.bearings.forEach((bearing, k) => {
          const key = `${star}:${bearing}`;
          if (byKey.has(key)) return;
          const tile: SpaceSeed = { id: `${star}.${bearing}`, sides: [{ star, bearing }] };
          if (other) {
            tile.sides.push({ star: other, bearing: side.shared[k] });
            byKey.set(`${other}:${side.shared[k]}`, tile);
          }
          byKey.set(key, tile);
        });
      });
    }),
  );
  return [...new Set(byKey.values())];
}

export { starId };

/** Tile adjacency: a Space connects to the Stars it borders and the next tiles along the edges */
export function neighbours(state: State, id: string, links = true): string[] {
  const star = state.stars[id];
  if (star) {
    return Object.values(state.spaces)
      .filter((sp) => sp.sides.some((s) => s.star === id))
      .map((sp) => sp.id);
  }
  const space = state.spaces[id];
  const res = new Set<string>();
  // all laid Hyper passes connect to each other, wherever they lie, see [[HyperPass]]
  if (links && space.type === 'hyperpass' && space.revealed) for (const sp of Object.values(state.spaces)) if (sp.type === 'hyperpass' && sp.revealed && sp.id !== id) res.add(sp.id);
  for (const side of space.sides) {
    res.add(side.star);
    for (const b of [side.bearing - 1, side.bearing + 1]) {
      const bearing = ((b + 11) % 12) + 1;
      const next = spaceAt(state, side.star, bearing);
      if (next) res.add(next);
    }
  }
  return [...res];
}

export function spaceAt(state: State, star: string, bearing: number): string | null {
  for (const sp of Object.values(state.spaces)) {
    if (sp.sides.some((s) => s.star === star && s.bearing === bearing)) return sp.id;
  }
  return null;
}

/** A Star is an open tile, a [[Sector]] is [[Hidden]] until its tile is laid */
export function isRevealed(state: State, id: string): boolean {
  return !!state.stars[id] || state.spaces[id].revealed;
}

/** Length of a tile: Star 1, Space its length, a [[Black hole]] none */
const tileLength = (state: State, id: string) => (state.stars[id] ? 1 : state.spaces[id].length);

export interface RouteRules {
  /** [[Navigation]]: may pass [[Void]], pass or enter a [[Nebula]] */
  navigation?: boolean;
  /** the route moves Cards: it can't pass a [[Black hole]] */
  moving?: boolean;
  /** [[Pinning]] applies: the moving player, Stars with rival Military Actors stop the route */
  pinnedFor?: PlayerId;
  /** Star tiles a route can't pass, it can only end there */
  pins?: Set<string>;
  /** a route that keeps off the revealed [[Pulsar]]s */
  pulsar?: boolean;
  /** with `pulsar`: the Pulsars the route may pass, the ones the player routes through */
  pulsarBut?: Set<string>;
  /** a route that doesn't go through the wormhole: no [[HyperPass|Hyper pass]] links to another */
  noLinks?: boolean;
  /** [[Jamming]]: Stars the route can't pass, a Space bordering one it passes only into or out of that Star */
  jammed?: Set<string>;
  /** [[Jump]]: the route may pass one [[Hidden]] Space */
  jump?: boolean;
}

/** A route can't pass or enter the Space: a [[Void]] or a [[Nebula]] without Navigation, a [[Black hole]] when it moves Cards */
export function blocks(space: Space, rules: RouteRules): boolean {
  if ((space.type === 'void' || space.type === 'nebula') && !rules.navigation) return true;
  if (space.type === 'pulsar' && rules.pulsar && !rules.pulsarBut?.has(space.id)) return true;
  return space.type === 'blackhole' && !!rules.moving;
}

/** The shortest route to a tile: its Distance, the Hidden Space a [[Jump]] passes, the search node it ends at */
interface Reach {
  d: number;
  hop: string | null;
  key: string;
}

/** The Space tiles bordering a [[Jamming|jammed]] Star */
const jammedBy = (state: State, rules: RouteRules, id: string) => (rules.jammed?.size && state.spaces[id] ? state.spaces[id].sides.map((s) => s.star).filter((st) => rules.jammed!.has(st)) : []);

/**
 * The shortest routes from one tile to every reachable one, by [[Distance]]: the sum of lengths of all its
 * tiles but the first. A route can't pass a hidden Space, but one with [[Jump]], nor a Space that [[blocks]]
 * it; it ends at a pinned or [[Jamming|jammed]] Star, passes a Space bordering a jammed Star only into or out of it.
 * Each search node keeps the one before, to trace the route back
 */
function search(state: State, from: string, rules: RouteRules): { out: Map<string, Reach>; parent: Map<string, string> } {
  // a node is a tile, the Hidden Space passed, and the tile before when the rule of a jammed Star needs it
  const start = `${from}||`;
  // the start is reached at 0: no route back to it gets in, the trace back ends there
  const best = new Map<string, number>([[start, 0]]);
  const parent = new Map<string, string>();
  const out = new Map<string, Reach>();
  const queue: { id: string; d: number; hop: string | null; prev: string | null; key: string }[] = [{ id: from, d: 0, hop: null, prev: null, key: start }];
  while (queue.length) {
    queue.sort((a, b) => a.d - b.d || Number(!!a.hop) - Number(!!b.hop));
    const n = queue.shift()!;
    const was = out.get(n.id);
    if (isRevealed(state, n.id) && (!was || n.d < was.d)) out.set(n.id, { d: n.d, hop: n.hop, key: n.key });
    if (n.id !== from && (rules.pins?.has(n.id) || rules.jammed?.has(n.id))) continue; // can finish there, not pass
    const jams = n.id !== from ? jammedBy(state, rules, n.id) : [];
    for (const next of neighbours(state, n.id, !rules.noLinks)) {
      if (jams.length && !(n.prev && jams.includes(n.prev)) && !jams.includes(next)) continue;
      const hidden = !isRevealed(state, next);
      if (hidden && (!rules.jump || n.hop)) continue;
      const space = state.spaces[next];
      if (space && blocks(space, rules)) continue;
      const nd = n.d + tileLength(state, next);
      const hop = hidden ? next : n.hop;
      const key = `${next}|${hop ?? ''}|${jammedBy(state, rules, next).length ? n.id : ''}`;
      if (nd < (best.get(key) ?? Infinity)) {
        best.set(key, nd);
        parent.set(key, n.key);
        queue.push({ id: next, d: nd, hop, prev: n.id, key });
      }
    }
  }
  return { out, parent };
}

const routes = (state: State, from: string, rules: RouteRules) => search(state, from, rules).out;

/** [[Distance]] of the shortest route from one tile to every reachable one */
export function distances(state: State, from: string, rules: RouteRules = {}): Map<string, number> {
  return new Map([...routes(state, from, rules)].map(([id, r]) => [id, r.d]));
}

export function distance(state: State, from: string, to: string, rules: RouteRules = {}): number {
  return distances(state, from, rules).get(to) ?? Infinity;
}

/** The Hidden Space the shortest route passes with [[Jump]], null when it passes none */
export function jumpedSpace(state: State, from: string, to: string, rules: RouteRules): string | null {
  return routes(state, from, rules).get(to)?.hop ?? null;
}

/** The tiles of the shortest route, both ends in, null when there is none */
export function shortestRoute(state: State, from: string, to: string, rules: RouteRules = {}): string[] | null {
  const { out, parent } = search(state, from, rules);
  const end = out.get(to);
  if (!end) return null;
  const tiles: string[] = [];
  for (let k: string | undefined = end.key; k !== undefined; k = parent.get(k)) tiles.unshift(k.split('|')[0]);
  return tiles;
}

/**
 * The route through the tiles picked, in order: the shortest one between each two, a step straight on to a
 * picked tile that connects; a Pulsar picked is passed even when the rules keep off the others
 */
export function routeVia(state: State, from: string, via: string[], to: string, rules: RouteRules = {}): string[] | null {
  const tiles = [from];
  const legRules = rules.pulsar ? { ...rules, pulsarBut: new Set([...(rules.pulsarBut ?? []), ...via]) } : rules;
  for (const next of [...via, to]) {
    const at = tiles[tiles.length - 1];
    if (next === at) continue;
    const leg = neighbours(state, at).includes(next) ? [at, next] : shortestRoute(state, at, next, legRules);
    if (!leg) return null;
    tiles.push(...leg.slice(1));
  }
  return tiles;
}

/** [[Distance]] of a route: the lengths of all its tiles but the first */
export const routeLength = (state: State, tiles: string[]): number => tiles.slice(1).reduce((n, id) => n + tileLength(state, id), 0);

/** A tile as [[Notation]] writes it: `S12`, `S12o3` */
const note = (id: string) => `S${id.replace('.', 'o')}`;

/**
 * Why a route breaks the rules, undefined when it keeps them: each tile connects to the one before, no Space that
 * [[blocks]] it, one [[Hidden]] Space with [[Jump]] only, a pinned or jammed Star at its end only, a Space
 * bordering a jammed Star passed only into or out of it, see [[Distance]], [[Pinning]], [[Jamming]]
 */
export function routeError(state: State, tiles: string[], rules: RouteRules): string | undefined {
  let hidden = 0;
  for (let i = 1; i < tiles.length; i++) {
    const [a, b] = [tiles[i - 1], tiles[i]];
    if (!state.stars[b] && !state.spaces[b]) return `the route goes by tiles: ${b} is none`;
    if (!neighbours(state, a).includes(b)) return `the route breaks: ${note(a)} doesn't connect to ${note(b)}`;
    const space = state.spaces[b];
    if (space && !space.revealed) {
      if (!rules.jump) return `the route can't pass the Hidden ${note(b)}: Jump passes one`;
      if (++hidden > 1) return 'Jump passes one Hidden Space, the route passes more';
    }
    if (space?.revealed && blocks(space, { ...rules, pulsar: false })) return `the route can't pass ${note(b)}, a ${space.type === 'blackhole' ? 'Black hole' : space.type === 'nebula' ? 'Nebula without Navigation' : 'Void without Navigation'}`;
    if (i === tiles.length - 1) continue;
    if (rules.pins?.has(b)) return `rival Military Actors at ${note(b)} pin the route: it can end there, not pass`;
    if (rules.jammed?.has(b)) return `a rival's Jamming at ${note(b)} stops the route: it can end there, not pass`;
    const jams = jammedBy(state, rules, b);
    if (jams.length && !jams.includes(a) && !jams.includes(tiles[i + 1])) return `a rival's Jamming at ${note(jams[0])}: the route passes ${note(b)} only into or out of it`;
  }
  return undefined;
}

/** Hex center of a Star in field units, for clients */
export function starCenter(state: State, id: string): { x: number; y: number } {
  const star = state.stars[id];
  const rows = Math.max(...Object.values(state.stars).map((s) => s.row)) + 1;
  const widths: number[] = Array(rows).fill(0);
  for (const s of Object.values(state.stars)) widths[s.row] = Math.max(widths[s.row], s.col + 1);
  const widest = Math.max(...widths);
  const offset = (widest - widths[star.row]) / 2;
  return { x: (star.col + offset) * Math.sqrt(3), y: star.row * 1.5 };
}
