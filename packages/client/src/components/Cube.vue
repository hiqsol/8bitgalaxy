<script setup lang="ts">
// A white glassy cube, a pixel sprite in the 8-bit look: Energy and Goods tokens, see adr/0003-boost.md.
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
</script>

<template>
  <svg class="cube" viewBox="0 0 12 13" shape-rendering="crispEdges" aria-hidden="true">
    <path v-for="p in PATHS" :key="p.ch" :d="p.d" :fill="p.fill" :fill-opacity="p.glass ? 0.88 : 1" />
  </svg>
</template>

<style scoped>
.cube { display: block; width: 1em; height: 1.083em; image-rendering: pixelated; }
</style>
