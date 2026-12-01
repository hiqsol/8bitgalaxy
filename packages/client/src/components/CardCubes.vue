<script setup lang="ts">
import { computed } from 'vue';
import { boostLetter, cubes, grabCard, tintOf, tokensOn } from '../cubes';
import CubePile from './CubePile.vue';

// The boost on a card: a pile for each origin, dragged off or clicked a cube goes back; the badge
// skin shows each as its count and one chip, `+2▢`, in the second row under the Type badge.
const props = defineProps<{ uid: string }>();

const piles = computed(() => tokensOn(props.uid));
const letter = computed(() => boostLetter(props.uid));
</script>

<template>
  <div v-if="piles.length" class="card-cubes" :class="{ fading: cubes.fading }" title="the boost: drag a cube off or click it to take it back" @click.stop>
    <CubePile v-for="t in piles" :key="t.goods ?? 'e'" :n="t.n" :tint="tintOf(t.goods ?? 'e')" :letter="letter" plus @pointerdown="grabCard($event, uid)" />
  </div>
</template>

<style scoped>
.card-cubes { position: absolute; z-index: 5; display: flex; gap: 0.3em; transition: opacity 0.3s; }
.card-cubes.fading { opacity: 0; }
</style>
