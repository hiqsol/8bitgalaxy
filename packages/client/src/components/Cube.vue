<script setup lang="ts">
// An Energy or Goods token, see adr/0003-boost.md: a chip, a square of glass, see-through, a white line
// between two black ones, so it shows on a white card, a black one and the board alike, adr/0005-card-skin.md
const CHIP = { edge: 'M1.2 1.2h7.6v7.6h-7.6z', glint: 'M3 3.1h2.3' };
</script>

<template>
  <svg class="cube" viewBox="0 0 10 10" aria-hidden="true">
    <path :d="CHIP.edge" fill="#fff" fill-opacity="0.16" stroke="#000" stroke-width="2.1" stroke-linejoin="round" />
    <path :d="CHIP.edge" fill="none" stroke="#fff" stroke-width="0.95" stroke-linejoin="round" />
    <path :d="CHIP.glint" stroke="#000" stroke-width="2" stroke-linecap="round" />
    <path :d="CHIP.glint" stroke="#fff" stroke-width="0.9" stroke-linecap="round" />
  </svg>
</template>

<style scoped>
.cube { display: block; width: 0.66em; height: 0.66em; image-rendering: pixelated; }
</style>
