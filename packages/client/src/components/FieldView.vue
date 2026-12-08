<script setup lang="ts">
import { controller, isDisputed, isOverlapped, isWild, type Row, type Space, spaceSpec, starCenter, type Star } from '@8bitgalaxy/engine';
import { spaceTitle, spaceVars } from '../spaceLook';
import { computed } from 'vue';
import { game } from '../session';
import { clickSlot, clickTile, routeMark, slotPicked, spaceMark, ui } from '../ui';
import CardView from './CardView.vue';
import TokenPile from './TokenPile.vue';

// Board pixels of the legacy version: a Star is 775 wide, Space tiles run along its edges.
const R = 447.5;
const MARGIN = 40;
/** Space tile: length along the edge, thickness across it */
const TILE_L = 205;
const TILE_T = 56;
const SLOT_STEP = 100;

const view = computed(() => game.view!);

/** Star centers as in the rules, the first player's Home at the bottom */
const raw = computed(() => {
  const res: Record<string, { x: number; y: number }> = {};
  for (const id of Object.keys(view.value.stars)) {
    const c = starCenter(view.value, id);
    res[id] = { x: MARGIN + (Math.sqrt(3) / 2) * R + c.x * R, y: MARGIN + R + c.y * R };
  }
  return res;
});

const size = computed(() => {
  const pts = Object.values(raw.value);
  return {
    w: Math.max(...pts.map((p) => p.x)) + (Math.sqrt(3) / 2) * R + MARGIN,
    h: Math.max(...pts.map((p) => p.y)) + R + MARGIN,
  };
});

/** The Field turns around for the player whose Home is in the top row: your Home is at the bottom */
const flip = computed(() => {
  const home = Object.values(view.value.stars).find((s) => s.home === game.seat);
  return !!home && home.row === 0;
});
const turn = (p: { x: number; y: number }) => (flip.value ? { x: size.value.w - p.x, y: size.value.h - p.y } : p);

const centers = computed(() => Object.fromEntries(Object.entries(raw.value).map(([id, c]) => [id, turn(c)])));

function vertex(c: { x: number; y: number }, k: number, r = R) {
  const a = ((-90 + 60 * k) * Math.PI) / 180;
  return { x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) };
}

const hexPoints = (c: { x: number; y: number }, r = R) =>
  [0, 1, 2, 3, 4, 5].map((k) => vertex(c, k, r)).map((p) => `${p.x},${p.y}`).join(' ');

/** A bar with pointed ends, as the legacy pentagon tiles */
const TILE_SHAPE = (() => {
  const l = TILE_L / 2;
  const t = TILE_T / 2;
  const cut = t * 0.58;
  return `${-l},0 ${-l + cut},${-t} ${l - cut},${-t} ${l},0 ${l - cut},${t} ${-l + cut},${t}`;
})();

const tiles = computed(() =>
  Object.values(view.value.spaces).map((sp) => {
    const { star, bearing } = sp.sides[0];
    const c = raw.value[star];
    const side = Math.floor((bearing - 1) / 2);
    const t = (bearing - 1) % 2 === 0 ? 0.25 : 0.75;
    const a = vertex(c, side);
    const b = vertex(c, side + 1);
    return {
      sp,
      ...turn({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }),
      angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
    };
  }),
);

function starClass(star: Star) {
  const d = ui.draft;
  const owner = controller(view.value, star.id);
  return {
    [`ctl-${owner}`]: !!owner,
    disputed: isDisputed(view.value, star.id),
    source: d?.source === star.id,
    destination: d?.destination === star.id,
    route: !!routeMark(star.id),
  };
}

/** A Star is an open tile: its label is home, or wild with no Structure, see [[Wild]] */
const label = (star: Star) => (star.home ? 'home' : isWild(view.value, star.id) ? 'wild' : '');
/** the label stays between the Space tiles */
const labelSize = (star: Star) => ({ fontSize: `${Math.min(36, 420 / label(star).length)}px` });

const slotPos = (id: string, row: Row, i: number) => ({
  left: `${centers.value[id].x + (row === 'units' ? -330 : -50)}px`,
  top: `${centers.value[id].y - 215 + i * SLOT_STEP}px`,
});

const tileClass = (id: string) => ({ destination: ui.draft?.destination === id, route: routeMark(id) === 'route', via: routeMark(id) === 'via', offer: spaceMark(id) === 'offer', taken: spaceMark(id) === 'taken' });
/** A revealed Space shows its Tile, `Belt2r+2g`, a plain one only a Length other than 1, see [[SpaceBag]] */
const tileText = (sp: Space) => (!sp.revealed ? '' : (sp.type === 'normal' || sp.type === 'void') && !sp.power && !sp.strong ? (sp.length !== 1 ? `${sp.length}` : '') : spaceSpec(sp));
</script>

<template>
  <div class="field" :style="{ width: `${size.w}px`, height: `${size.h}px` }">
    <svg :width="size.w" :height="size.h" class="svg">
      <defs>
        <pattern id="space-image" patternUnits="userSpaceOnUse" width="700" height="700">
          <image href="/images/space1.jpg" width="700" height="700" preserveAspectRatio="xMidYMid slice" />
        </pattern>
      </defs>
      <g v-for="star in view.stars" :key="star.id" class="star" :data-star="star.id" :class="starClass(star)" @click="clickTile(star.id)">
        <polygon class="area" :points="hexPoints(centers[star.id])" />
        <polygon class="ring" :points="hexPoints(centers[star.id], R - 52)" />
        <text :x="centers[star.id].x" :y="centers[star.id].y + R * 0.8" class="star-id">{{ star.id }}</text>
        <title>Star {{ star.id }}: {{ label(star) || 'World' }}, {{ star.def.units }}+{{ star.def.structures }}</title>
        <text v-if="label(star)" :x="centers[star.id].x" :y="centers[star.id].y - R * 0.53" class="star-name" :style="labelSize(star)">
          {{ label(star) }}
        </text>
      </g>
      <g
        v-for="t in tiles"
        :key="t.sp.id"
        class="tile"
        :data-tile="t.sp.id"
        :class="[t.sp.revealed ? t.sp.type : 'hidden', tileClass(t.sp.id)]"
        :style="t.sp.revealed ? spaceVars(t.sp.type) : undefined"
        :transform="`translate(${t.x} ${t.y}) rotate(${t.angle})`"
        @click.stop="clickTile(t.sp.id)"
      >
        <title>{{ spaceTitle(t.sp) }}</title>
        <polygon :points="TILE_SHAPE" />
        <text v-if="tileText(t.sp)" y="11" class="tile-text">{{ tileText(t.sp) }}</text>
      </g>
    </svg>
    <!-- Goods at the top of a Star, see adr/0003-boost.md -->
    <template v-for="star in view.stars" :key="`g${star.id}`">
      <TokenPile
        v-if="star.goods"
        class="goods"
        :origin="star.id"
        :n="star.goods"
        :own="controller(view, star.id) === game.seat"
        :style="{ left: `${centers[star.id].x}px`, top: `${centers[star.id].y - R * 0.86}px` }"
      />
    </template>
    <template v-for="star in view.stars" :key="star.id">
      <template v-for="row in ['units', 'structures'] as const" :key="row">
        <div
          v-for="(uid, i) in star[row]"
          :key="`${row}${i}`"
          class="slot"
          :data-star="star.id"
          :data-row="row"
          :data-index="i"
          :class="[row, { free: !uid, picked: slotPicked(star.id, row, i) }]"
          :style="{ ...slotPos(star.id, row, i), zIndex: uid ? i + 1 : 0 }"
          @click.stop="clickSlot(star.id, row, i)"
        >
          <CardView v-if="uid" :uid="uid" look="field" :overlapped="isOverlapped(view, uid)" />
        </div>
      </template>
    </template>
  </div>
</template>

<style scoped>
.field { position: relative; }
.svg { position: absolute; inset: 0; }
.star .area { fill: rgba(0, 0, 0, 0.25); cursor: pointer; }
.star .ring { fill: none; stroke: none; stroke-width: 12; pointer-events: none; }
.star.ctl-p1 .ring { stroke: var(--p1); opacity: 0.75; }
.star.ctl-p2 .ring { stroke: var(--p2); opacity: 0.75; }
.star.disputed .ring { stroke: var(--warn); stroke-dasharray: 40 20; opacity: 0.8; }
.star.source .area { fill: rgba(255, 255, 255, 0.08); }
.star.destination .area { fill: rgba(255, 140, 90, 0.16); }
.star:hover .area { fill: rgba(255, 255, 255, 0.05); }
.star-id, .star-name { text-anchor: middle; font-family: var(--font-title); pointer-events: none; }
.star-id { font-size: 30px; fill: #555; }
.star-name { font-size: 40px; fill: #777; }

.tile { cursor: pointer; }
/* a revealed tile's colors by its Type, see spaceLook.ts; a plain Space shows the sky */
.tile polygon { fill: var(--sp-fill, #1f2626); stroke: var(--sp-stroke, rgba(200, 210, 210, 0.3)); stroke-width: 3; filter: drop-shadow(0 0 6px #000); }
.tile.normal polygon { fill: url(#space-image); }
.tile.blackhole polygon { stroke-width: 6; }
.tile.destination polygon { stroke: var(--warn); stroke-width: 10; }
.tile.route polygon { stroke: var(--route); stroke-width: 8; }
.tile.via polygon { stroke: var(--route); stroke-width: 14; }
/* a Space whose Power the drafted Action can take, brighter when taken, see [[Sector]] 8 */
.tile.offer polygon { stroke: var(--ok); stroke-width: 6; stroke-dasharray: 18 10; }
.tile.taken polygon { stroke: var(--ok); stroke-width: 14; }
.star.route .area { fill: rgba(255, 233, 168, 0.08); }
.tile:hover polygon { stroke: #fff; filter: drop-shadow(0 0 20px #fff); }
.tile-text { text-anchor: middle; fill: #fff; font-family: var(--font-title); font-size: 24px; pointer-events: none; }

.goods { position: absolute; z-index: 30; transform: translateX(-50%); font-size: 64px; }
.slot { position: absolute; border-radius: 20px; }
.slot.units { width: 250px; height: 250px; }
.slot.structures { width: 350px; height: 150px; }
.slot.free { border: 3px dashed rgba(255, 255, 255, 0.16); }
.slot.free:hover { border-color: #fff; }
.slot.picked { border: 3px solid var(--warn); box-shadow: 0 0 30px 10px var(--warn); }
</style>
