<script setup lang="ts">
import { computed } from 'vue';
import { AMOUNT_ICONS, type IconName, iconId, iconMarkup, inkBox } from '../skin/symbols';

// An amount or state icon of skin/symbols.ts in currentColor: after a number it is as high as the digits
// and stands on them, as a Class symbol; with `px` a set size, as in a Legend.
const props = defineProps<{ name: IconName; px?: number }>();

const id = iconId();
const markup = computed(() => iconMarkup(props.name, id));
const style = computed(() => {
  if (props.px) return { width: `${props.px}px`, height: `${props.px}px` };
  const { size, lift } = inkBox(AMOUNT_ICONS[props.name].ink as [number, number]);
  return { width: `${size}em`, height: `${size}em`, verticalAlign: `${lift}em`, marginLeft: '0.04em' };
});
</script>

<template>
  <!-- eslint-disable-next-line vue/no-v-html -- the markup is built from the fixed paths of skin/symbols.ts -->
  <svg class="amount-icon" viewBox="0 0 60 60" :style="style" role="img" :aria-label="AMOUNT_ICONS[name].name" v-html="markup" />
</template>

<style scoped>
.amount-icon { overflow: visible; flex: none; }
</style>
