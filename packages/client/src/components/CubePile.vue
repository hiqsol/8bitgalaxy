<script setup lang="ts">
import { computed } from 'vue';
import Cube from './Cube.vue';

// A pile of cubes by count: 1 or 2 in a row, 3 as 1 on 2, 4 as 2 on 2, 5 as 2 on 3, 6 and up a
// pyramid, always with the number, see adr/0003-boost.md: the cubes of Energy and Goods look the same,
// as on the table. Sizes are in em.
const props = defineProps<{
  n: number;
  /** the origin: Energy or the Goods of a Star, a class only, the cubes look the same */
  tint: 'energy' | 'goods';
  /** what the number is colored by: a Class letter for Power, else white */
  letter?: string;
  /** can it pay now, dimmed when not */
  dim?: boolean;
}>();

const STEP = 0.95;
const LEVEL = 0.62;

/** the rows from the bottom: the cubes in each, a row over a longer one sits between its cubes */
const ROWS: Record<number, number[]> = { 0: [], 1: [1], 2: [2], 3: [2, 1], 4: [2, 2], 5: [3, 2], 6: [3, 2, 1] };
const rows = computed(() => ROWS[Math.min(props.n, 6)]);
const base = computed(() => Math.max(1, rows.value[0] ?? 1));
const cubes = computed(() => {
  const top = rows.value.length - 1;
  return rows.value.flatMap((k, r) =>
    Array.from({ length: k }, (_, i) => ({ left: `${(i + (base.value - k) / 2) * STEP}em`, top: `${(top - r) * LEVEL}em` })),
  );
});
const height = computed(() => `${1.083 + Math.max(0, rows.value.length - 1) * LEVEL}em`);
const width = computed(() => `${(base.value - 1) * STEP + 1}em`);
const color = computed(() => (props.letter && 'MCPS'.includes(props.letter) ? `k-${props.letter}` : ''));
</script>

<template>
  <div class="cube-pile" :class="[`tint-${tint}`, { dim, empty: !n }]">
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
.at { position: absolute; filter: drop-shadow(0 0 0.06em rgba(0, 0, 0, 0.9)); }
.num { font-family: var(--font-title, monospace); font-size: 0.8em; color: #fff; text-shadow: 0 0 0.15em #000, 0 0 0.15em #000; }
</style>
