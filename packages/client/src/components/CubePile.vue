<script setup lang="ts">
import { computed } from 'vue';
import Cube from './Cube.vue';

// A pile of cubes by count, always with the number, see adr/0003-boost.md: the cubes of Energy and
// Goods look the same, as on the table; two to a row from the top, up to ten. Sizes are in em.
const props = defineProps<{
  n: number;
  /** the origin: Energy or the Goods of a Star, a class only, the cubes look the same */
  tint: 'energy' | 'goods';
  /** what the number is colored by: a Class letter for Power, else white */
  letter?: string;
  /** can it pay now, dimmed when not */
  dim?: boolean;
  /** on a card: the count and one chip, `+2▢`, not every chip */
  plus?: boolean;
}>();

/** the chips: their side, Cube.vue, the gap between them, how many show */
const CHIP = 0.66;
const GAP = 0.1;
const CHIPS = 10;
const cubes = computed(() =>
  Array.from({ length: Math.min(props.n, CHIPS) }, (_, i) => ({ left: `${(i % 2) * (CHIP + GAP)}em`, top: `${Math.floor(i / 2) * (CHIP + GAP)}em` })),
);
const rows = computed(() => Math.max(1, Math.ceil(cubes.value.length / 2)));
const height = computed(() => `${rows.value * (CHIP + GAP) - GAP}em`);
const width = computed(() => `${props.n > 1 ? 2 * CHIP + GAP : CHIP}em`);
const color = computed(() => (props.letter && 'MCPS'.includes(props.letter) ? `k-${props.letter}` : ''));
</script>

<template>
  <div v-if="plus" class="cube-pile counted" :class="[`tint-${tint}`, { dim, empty: !n }]">
    <b class="num" :class="color">+{{ n }}</b>
    <Cube />
  </div>
  <div v-else class="cube-pile" :class="[`tint-${tint}`, { dim, empty: !n }]">
    <div class="cubes" :style="{ width, height }">
      <Cube v-for="(s, i) in cubes" :key="i" class="at" :style="s" />
    </div>
    <b class="num" :class="color">{{ n }}</b>
  </div>
</template>

<style scoped>
.cube-pile { display: inline-flex; align-items: flex-end; gap: 0.15em; line-height: 1; cursor: grab; touch-action: none; user-select: none; }
.cube-pile.dim { opacity: 0.35; cursor: not-allowed; }
.cube-pile.empty .cubes { opacity: 0.25; }
.cubes { position: relative; }
.counted { align-items: center; gap: 0.08em; }
.counted .num { font-size: 1em; }
.counted > :deep(.cube) { filter: drop-shadow(0 0 0.06em rgba(0, 0, 0, 0.9)); }
.at { position: absolute; filter: drop-shadow(0 0 0.06em rgba(0, 0, 0, 0.9)); }
.num { font-family: var(--font-title, monospace); font-size: 0.8em; color: #fff; text-shadow: 0 0 0.15em #000, 0 0 0.15em #000; }
</style>
