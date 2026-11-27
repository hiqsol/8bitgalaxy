<script setup lang="ts">
import { computed } from 'vue';
import Cube from './Cube.vue';

// A pile of cubes by count: 1 to 3 in a row, 4 or 5 in two levels, 6 and up a pyramid, always with
// the number; a tint line under it tells the origin, see adr/0003-boost.md. Sizes are in em.
const props = defineProps<{
  n: number;
  /** the origin: Energy or the Goods of a Star */
  tint: 'energy' | 'goods';
  /** what the number is colored by: a Class letter for Power, else white */
  letter?: string;
  /** can it pay now, dimmed when not */
  dim?: boolean;
}>();

const STEP = 0.95;
const LEVEL = 0.62;

const cubes = computed(() => {
  const n = Math.min(props.n, 6);
  const at = (x: number, y: number) => ({ left: `${x * STEP}em`, top: `${y * LEVEL}em` });
  const levels = props.n >= 4 ? (props.n >= 6 ? 2 : 1) : 0;
  const base = Math.min(n, 3);
  const list = Array.from({ length: base }, (_, i) => at(i, levels));
  if (n >= 4) list.push(...Array.from({ length: Math.min(n - 3, 2) }, (_, i) => at(i + 0.5, levels - 1)));
  if (n >= 6) list.push(at(1, 0));
  return list;
});
const height = computed(() => `${1.083 + (props.n >= 6 ? 2 : props.n >= 4 ? 1 : 0) * LEVEL}em`);
const width = computed(() => `${(Math.max(1, Math.min(props.n, 3)) - 1) * STEP + 1}em`);
const color = computed(() => (props.letter && 'MCPS'.includes(props.letter) ? `k-${props.letter}` : ''));
</script>

<template>
  <div class="cube-pile" :class="[`tint-${tint}`, { dim, empty: !n }]">
    <div class="cubes" :style="{ width, height }">
      <Cube v-for="(s, i) in cubes" :key="i" class="at" :style="s" />
      <div class="tint" />
    </div>
    <b class="num" :class="color">{{ n }}</b>
  </div>
</template>

<style scoped>
.cube-pile { display: inline-flex; align-items: flex-end; gap: 0.15em; line-height: 1; cursor: grab; touch-action: none; user-select: none; }
.cube-pile.dim { opacity: 0.35; cursor: not-allowed; }
.cube-pile.empty .cubes { opacity: 0.25; }
.cubes { position: relative; padding-bottom: 0.2em; box-sizing: content-box; }
.at { position: absolute; filter: drop-shadow(0 0 0.06em rgba(0, 0, 0, 0.9)); }
.tint { position: absolute; left: 0.1em; right: 0.1em; bottom: 0; height: 0.12em; }
.tint-energy .tint { background: #ffd84a; }
.tint-goods .tint { background: #5ce0c0; }
.num { font-family: var(--font-title, monospace); font-size: 0.8em; color: #fff; text-shadow: 0 0 0.15em #000, 0 0 0.15em #000; }
</style>
