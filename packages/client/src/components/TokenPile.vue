<script setup lang="ts">
import { computed } from 'vue';
import { canPay, context, cubes, ENERGY, grabPile, left, type Origin, originName } from '../cubes';
import CubePile from './CubePile.vue';

// A pile that pays a boost: the Energy in Hand or the Goods of a Star; dragged or clicked, a cube
// goes onto a card. It dims when it can't pay the play, a rival's pile only shows its count.
const props = defineProps<{ origin: Origin; n: number; own: boolean }>();

const live = computed(() => props.own && !!context());
const shown = computed(() => (live.value ? left(props.origin) : props.n));
const dim = computed(() => live.value && (!canPay(props.origin) || (!!cubes.origin && cubes.origin !== props.origin && !cubes.from)));
const title = computed(() => `${originName(props.origin)}: ${props.n}${live.value ? ', drag a cube onto a card or click the pile, then a card' : ''}`);

function down(e: PointerEvent) {
  if (live.value) grabPile(e, props.origin);
}
</script>

<template>
  <div class="token-pile" :class="{ armed: cubes.origin === origin && !cubes.from, live }" :title="title" @pointerdown="down" @click.stop>
    <CubePile :n="shown" :tint="origin === ENERGY ? 'energy' : 'goods'" :dim="dim" />
  </div>
</template>

<style scoped>
.token-pile { display: inline-block; padding: 0.1em 0.15em; border-radius: 0.15em; }
.token-pile:not(.live) :deep(.cube-pile) { cursor: default; }
.token-pile.armed { box-shadow: 0 0 0 0.06em #fff, 0 0 0.4em #fff; }
</style>
