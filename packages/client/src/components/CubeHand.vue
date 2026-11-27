<script setup lang="ts">
import { cubes, originName, tintOf } from '../cubes';
import CubePile from './CubePile.vue';

// The cube in the pointer while it is dragged, and the armed pile a card click takes from.
</script>

<template>
  <div v-if="cubes.origin && cubes.dragging" class="cube-hand" :style="{ left: `${cubes.x}px`, top: `${cubes.y}px` }">
    <CubePile :n="1" :tint="tintOf(cubes.origin)" />
  </div>
  <div v-else-if="cubes.origin && !cubes.from" class="cube-armed panel">
    <CubePile :n="1" :tint="tintOf(cubes.origin)" /> {{ originName(cubes.origin) }}: click a glowing card, Esc to put it back
  </div>
</template>

<style scoped>
.cube-hand { position: fixed; z-index: 2000; pointer-events: none; font-size: 28px; transform: translate(-50%, -60%); }
.cube-armed { position: fixed; z-index: 1900; left: 50%; top: 8px; transform: translateX(-50%); display: flex; gap: 8px; align-items: center; font-size: 16px; pointer-events: none; }
.cube-armed :deep(.cube-pile) { font-size: 22px; }
</style>
