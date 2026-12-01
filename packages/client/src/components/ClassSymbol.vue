<script setup lang="ts">
import type { Klass } from '@8bitgalaxy/engine';
import { computed } from 'vue';
import { CLASS_SYMBOLS, symbolBox } from '../skin/symbols';
import { KLASS_NAMES } from '../format';

// A Class symbol of skin/symbols.ts in currentColor: after a number it is as high as the digits and
// stands on them, as the badge skin prints a Power; with `px` a set size, as in a corner.
const props = defineProps<{ klass: Klass; px?: number }>();

const s = computed(() => CLASS_SYMBOLS[props.klass]);
const style = computed(() => {
  if (props.px) return { width: `${props.px}px`, height: `${props.px}px` };
  const { size, lift } = symbolBox(props.klass);
  return { width: `${size}em`, height: `${size}em`, verticalAlign: `${lift}em`, marginLeft: '0.04em' };
});
</script>

<template>
  <svg class="class-symbol" viewBox="0 0 60 60" :style="style" role="img" :aria-label="KLASS_NAMES[klass]">
    <path :d="s.fill" :fill-rule="s.evenodd ? 'evenodd' : 'nonzero'" />
    <path v-if="s.stroke" class="line" :d="s.stroke" :stroke-width="s.width" />
  </svg>
</template>

<style scoped>
.class-symbol { overflow: visible; flex: none; }
path { fill: currentColor; }
.line { fill: none; stroke: currentColor; stroke-linecap: round; stroke-linejoin: round; }
</style>
