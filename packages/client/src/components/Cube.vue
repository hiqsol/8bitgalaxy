<script setup lang="ts">
import { computed } from 'vue';
import { PP } from '../look';
import { skin } from '../skin/skin';

// A white glassy cube, Energy and Goods tokens, see adr/0003-boost.md: a pixel sprite in the 8-bit look,
// a smooth glass cube in the badge skin of the pp look, adr/0005-card-skin.md.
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

/**
 * The glass cube in the same 12 x 13 box: three faces see-through, lit from the top left, the three back
 * edges show through the glass, the front edges catch the light.
 */
const T = '6 0.6', L = '0.6 3.6', R = '11.4 3.6', C = '6 6.6', BL = '0.6 9.4', BR = '11.4 9.4', B = '6 12.4';
const GLASS = {
  top: `M${T}L${R}L${C}L${L}Z`,
  left: `M${L}L${C}L${B}L${BL}Z`,
  right: `M${C}L${R}L${BR}L${B}Z`,
  outline: `M${T}L${R}L${BR}L${B}L${BL}L${L}Z`,
  back: `M${C}L${T}M${C}L${BL}M${C}L${BR}`,
  front: `M${L}L${C}L${R}M${C}L${B}`,
  glint: 'M3.4 3.6L6 2.2',
};
const smooth = computed(() => PP && skin.value === 'badge');
</script>

<template>
  <svg v-if="smooth" class="cube" viewBox="0 0 12 13" aria-hidden="true">
    <path :d="GLASS.top" fill="#ffffff" fill-opacity="0.24" />
    <path :d="GLASS.left" fill="#d6e0f2" fill-opacity="0.14" />
    <path :d="GLASS.right" fill="#8f9dbb" fill-opacity="0.2" />
    <path :d="GLASS.back" fill="none" stroke="#ffffff" stroke-opacity="0.6" stroke-width="0.35" stroke-dasharray="0.7 0.5" />
    <path :d="GLASS.front" fill="none" stroke="#ffffff" stroke-opacity="0.95" stroke-width="0.45" stroke-linejoin="round" />
    <path :d="GLASS.outline" fill="none" stroke="#1b2030" stroke-width="0.6" stroke-linejoin="round" />
    <path :d="GLASS.glint" fill="none" stroke="#ffffff" stroke-width="0.7" stroke-linecap="round" />
  </svg>
  <svg v-else class="cube" viewBox="0 0 12 13" shape-rendering="crispEdges" aria-hidden="true">
    <path v-for="p in PATHS" :key="p.ch" :d="p.d" :fill="p.fill" :fill-opacity="p.glass ? 0.88 : 1" />
  </svg>
</template>

<style scoped>
.cube { display: block; width: 1em; height: 1.083em; image-rendering: pixelated; }
</style>
