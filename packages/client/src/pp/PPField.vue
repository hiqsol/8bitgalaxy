<script setup lang="ts">
import { controller, isWild, type Row, type Space, spaceSpec, type SpaceType, type Star } from '@8bitgalaxy/engine';
import { computed } from 'vue';
import { game } from '../session';
import { act, clickSlot, clickTile, clickWorldSlot, routeMark, slotPicked, spaceMark, ui, worldPicked } from '../ui';
import { BADGE_FIELD } from './badge';
import { skin } from '../skin/skin';
import { spaceTile, spaceTitle, tileBackSvg } from '../spaceLook';
import { FIELD, M, px, spaceAt, STAR_CENTER, STAR_R, STAR_STRUCTURES, STAR_UNITS, STAR_WORLD, starAt } from './legacy';
import TokenPile from '../components/TokenPile.vue';
import PPCard from './PPCard.vue';

// The legacy Field of FieldDrawer and StarDrawer: a Star has no image, its Space tiles draw
// the hexagon. The click areas of the Stars are the additions, they are invisible at rest.
const view = computed(() => game.view!);
/** Table mode: the arrows set the Goods of a Star by hand, as the Energy of a Home */
const table = computed(() => ui.mode === 'manual');
const goods = (star: string, delta: number) => void act({ type: 'manual', op: { op: 'goods', star, delta } });
const stars = computed(() => Object.values(view.value.stars).sort((a, b) => a.row - b.row || a.col - b.col));
const widths = computed(() => {
  const w: number[] = [];
  for (const s of stars.value) w[s.row] = Math.max(w[s.row] ?? 0, s.col + 1);
  return w;
});
const at = (star: Star) => starAt(star.row, star.col, widths.value);

/** A shared tile is drawn by the Star that has it at an odd bearing, as in the legacy Field */
const tiles = computed(() => {
  const res: Record<string, { sp: Space; bearing: number }[]> = {};
  for (const sp of Object.values(view.value.spaces)) {
    const side = sp.sides.find((s) => s.bearing % 2 === 1) ?? sp.sides[0];
    (res[side.star] ??= []).push({ sp, bearing: side.bearing });
  }
  for (const list of Object.values(res)) list.sort((a, b) => a.bearing - b.bearing);
  return res;
});

const tileStyle = (bearing: number) => {
  const p = spaceAt(bearing);
  return { ...px(p), transform: p.rotate ? `rotate(${p.rotate}deg)` : undefined };
};
/** The legacy pictures of a Space: plain, two more skies, asteroids, nebula, black */
const LEGACY_TYPE: Record<SpaceType, string> = { normal: 'Type1', quasar: 'Type2', pulsar: 'Type3', hyperpass: 'Type3', belt: 'Type4', nebula: 'Type5', void: 'Type6', blackhole: 'Type6' };
const tileClass = (sp: Space, bearing: number) => [
  `oclock${bearing}`,
  sp.revealed ? LEGACY_TYPE[sp.type] : 'Type1',
  `sp-${sp.type}`,
  { even: bearing % 2 === 0, Turned: !sp.revealed, 'pp-dest': ui.draft?.destination === sp.id, 'pp-route': routeMark(sp.id) === 'route', 'pp-via': routeMark(sp.id) === 'via', 'pp-offer': spaceMark(sp.id) === 'offer', 'pp-taken': spaceMark(sp.id) === 'taken' },
];

/** The badge skin draws a tile as printed, as long as the legacy pentagon: 213 board pixels to its point, 56 across */
const SPAN = (213.2 / 56) * 60;
/** its contents turned half round where they would stand on their heads, the bearings turned -60 and -120 */
const upturned = (bearing: number) => [-60, -120].includes(spaceAt(bearing).rotate);
/** the tiles drawn, by the tile and what it shows: the markup the same while the tile is, no redraw on every move, its ids its own */
const drawn = new Map<string, string>();
function badgeTile(sp: Space, bearing: number): string {
  const turn = upturned(bearing);
  const key = sp.revealed ? `${sp.id} ${spaceSpec(sp)} ${sp.cost}${sp.strong ? ' weak' : ''} ${turn}` : 'back';
  let svg = drawn.get(key);
  if (!svg) drawn.set(key, (svg = sp.revealed ? spaceTile(sp, { span: SPAN, turn }) : tileBackSvg(SPAN)));
  return svg;
}
/** a hover shows a revealed tile large in the Show box, as a card */
const enterTile = (sp: Space) => void (sp.revealed && (ui.inspectTile = sp.id));
const leaveTile = (sp: Space) => void (ui.inspectTile === sp.id && (ui.inspectTile = null));

function hexPoints(star: Star) {
  const c = { x: at(star).x * M + STAR_CENTER.x, y: at(star).y * M + STAR_CENTER.y };
  return [0, 1, 2, 3, 4, 5]
    .map((k) => ((-90 + 60 * k) * Math.PI) / 180)
    .map((a) => `${c.x + STAR_R * Math.cos(a)},${c.y + STAR_R * Math.sin(a)}`)
    .join(' ');
}
const areaClass = (star: Star) => ({
  'pp-dest': ui.draft?.destination === star.id || (ui.mode === 'takeoff' && ui.takeoff.star === star.id),
  'pp-source': ui.draft?.source === star.id,
  'pp-route': !!routeMark(star.id),
});

const ROWS: { row: Row; at: typeof STAR_UNITS; dir: string; name: string }[] = [
  { row: 'units', at: STAR_UNITS, dir: 'TopToBottom', name: 'Ship' },
  { row: 'structures', at: STAR_STRUCTURES, dir: 'LeftToRight', name: 'Base' },
];

const starTitle = (s: Star) => `Star ${s.id}: ${s.home ? 'home' : isWild(view.value, s.id) ? 'Wild' : s.world ? 'World' : 'no World'}, ${s.def.units}+${s.def.structures}`;
</script>

<template>
  <div class="Field" :style="px(skin === 'badge' ? BADGE_FIELD : FIELD)">
    <svg class="pp-areas">
      <polygon v-for="star in stars" :key="star.id" class="pp-area" :class="areaClass(star)" :points="hexPoints(star)" :data-star="star.id" @click.stop="clickTile(star.id)">
        <title>{{ starTitle(star) }}</title>
      </polygon>
    </svg>
    <div v-for="star in stars" :key="star.id" class="Star" :style="px(at(star))">
      <div class="Id">{{ star.id }}</div>
      <!-- Goods at the top of a Star, see adr/0003-boost.md -->
      <div v-if="star.goods || table" class="pp-goods" :style="{ left: `${STAR_CENTER.x}px`, top: `${STAR_CENTER.y - STAR_R * 0.84}px` }">
        <b v-if="table" class="pp-arrow" @click.stop="goods(star.id, -1)">◀</b>
        <TokenPile :origin="star.id" :n="star.goods ?? 0" :own="controller(view, star.id) === game.seat" />
        <b v-if="table" class="pp-arrow" @click.stop="goods(star.id, 1)">▶</b>
      </div>
      <div
        v-for="t in tiles[star.id]"
        :key="t.sp.id"
        class="Space"
        :class="tileClass(t.sp, t.bearing)"
        :style="tileStyle(t.bearing)"
        :title="spaceTitle(t.sp)"
        :data-tile="t.sp.id"
        @click.stop="clickTile(t.sp.id)"
        @mouseenter="enterTile(t.sp)"
        @mouseleave="leaveTile(t.sp)"
      >
        <div v-if="skin === 'badge'" class="pp-tile" v-html="badgeTile(t.sp, t.bearing)" />
        <div v-else class="pentagon"><span /><div class="Type">{{ t.sp.length }}</div></div>
      </div>
      <div v-for="r in ROWS" :key="r.row" class="Slots" :class="r.dir" :style="px(r.at)">
        <div class="Name"><div class="Value">{{ r.name }}</div></div>
        <div
          v-for="(uid, i) in star[r.row]"
          :key="i"
          class="Slot droppable"
          :class="[r.dir, { 'pp-picked': slotPicked(star.id, r.row, i) }]"
          :style="px({ x: 0, y: i })"
          :data-star="star.id"
          :data-row="r.row"
          :data-index="i"
          @click.stop="clickSlot(star.id, r.row, i)"
        >
          <PPCard v-if="uid" :uid="uid" />
        </div>
      </div>
      <div class="Slots LeftToRight pp-world" :style="px(STAR_WORLD)">
        <div class="Slot LeftToRight" :class="{ 'pp-picked': worldPicked(star.id) }" :data-star="star.id" data-row="world" @click.stop="clickWorldSlot(star.id)">
          <PPCard v-if="star.world" :uid="star.world" />
        </div>
      </div>
    </div>
  </div>
</template>
