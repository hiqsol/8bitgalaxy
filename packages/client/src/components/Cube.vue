<script setup lang="ts">
import { computed } from 'vue';
import { PP } from '../look';
import { skin } from '../skin/skin';

// A white glassy cube, Energy and Goods tokens, see adr/0003-boost.md: a pixel sprite in the 8-bit look,
// a glass chip in the badge skin of the pp look, adr/0005-card-skin.md.
const SPRITE = [
  '.....oo.....',
  '...oowwoo...',
  '.oowwhwwwoo.',
  'owwhwwwwwwwo',
  'oLLwwwwwwRRo',
  'oLLLLwwRRRRo',
  'oLgLLLRRRRRo',
  'oLgLLLRRRRRo',
  'oLLLLLRRRRRo',
  'oLLLLLRRRRRo',
  '.ooLLLRRRoo.',
  '...ooLRoo...',
  '.....oo.....',
];
const COLORS: Record<string, string> = { o: '#1b2030', w: '#f4f8ff', h: '#ffffff', L: '#cfd8ea', R: '#94a0bb', g: '#ffffff' };

/** One path per color, a unit square a pixel */
const PATHS = Object.entries(COLORS).map(([ch, fill]) => ({
  ch,
  fill,
  glass: ch === 'L' || ch === 'R' || ch === 'w',
  d: SPRITE.flatMap((row, y) => [...row].flatMap((c, x) => (c === ch ? [`M${x} ${y}h1v1h-1z`] : []))).join(''),
}));

/** the badge skin draws a chip, a square of glass: see-through, a white line between two black ones,
    so it shows on a white card, a black one and the board alike, adr/0005-card-skin.md */
const CHIP = { edge: 'M1.2 1.2h7.6v7.6h-7.6z', glint: 'M3 3.1h2.3' };
const smooth = computed(() => PP && skin.value === 'badge');
</script>

<template>
  <svg v-if="smooth" class="cube chip" viewBox="0 0 10 10" aria-hidden="true">
    <path :d="CHIP.edge" fill="#fff" fill-opacity="0.16" stroke="#000" stroke-width="2.1" stroke-linejoin="round" />
    <path :d="CHIP.edge" fill="none" stroke="#fff" stroke-width="0.95" stroke-linejoin="round" />
    <path :d="CHIP.glint" stroke="#000" stroke-width="2" stroke-linecap="round" />
    <path :d="CHIP.glint" stroke="#fff" stroke-width="0.9" stroke-linecap="round" />
  </svg>
  <svg v-else class="cube" viewBox="0 0 12 13" shape-rendering="crispEdges" aria-hidden="true">
    <path v-for="p in PATHS" :key="p.ch" :d="p.d" :fill="p.fill" :fill-opacity="p.glass ? 0.88 : 1" />
  </svg>
</template>

<style scoped>
.cube { display: block; width: 1em; height: 1.083em; image-rendering: pixelated; }
.cube.chip { width: 0.66em; height: 0.66em; }
</style>
