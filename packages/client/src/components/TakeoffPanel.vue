<script setup lang="ts">
import { computed } from 'vue';
import { cardName, cardTitle, ENDS, endText } from '../format';
import { game } from '../session';
import { cubes, ENERGY, takeCube, tintOf, tokensOn } from '../cubes';
import { confirmTakeoff, reset, takeoffError, ui } from '../ui';
import CubePile from './CubePile.vue';

const t = computed(() => ui.takeoff);
const error = computed(() => takeoffError());
const status = computed(() => cubes.error || error.value);
const boost = computed(() => t.value.boost.reduce((n, x) => n + x.n, 0));
</script>

<template>
  <div class="panel">
    <h2 :title="cardTitle(game.view!.cards[t.card])">Take off {{ cardName(game.view!.cards[t.card]) }}</h2>
    <p v-if="t.star">to Star {{ t.star }}, Unit Slot {{ t.slot + 1 }}</p>
    <p v-if="t.cargo">with Cargo {{ cardName(game.view!.cards[t.cargo]) }}</p>
    <p v-else class="muted">click a Tool in Hand to take it as Cargo of a P or S Ship</p>
    <div class="boost" :data-boost="t.card" title="drag Energy here or onto the card: it is carried into Goods of the Star; Capacity boosts 2 Energy for 1 Goods">
      <span v-for="x in tokensOn(t.card)" :key="x.goods ?? 'e'" class="bpile" title="click to take a cube back" @click.stop="takeCube(t.card)">
        <CubePile :n="x.n" :tint="tintOf(x.goods ?? ENERGY)" letter="l" />
      </span>
      <span v-if="t.energy">carries {{ t.energy }} Energy into Goods{{ t.star ? ` at S${t.star}` : '' }}</span>
      <span v-if="boost">, boosts Capacity by {{ boost }}</span>
      <span v-if="!tokensOn(t.card).length" class="muted">drag Energy here to carry it into Goods</span>
    </div>
    <div class="row">
      <select v-model="ui.takeoff.end" title="End"><option v-for="e in ENDS" :key="e" :value="e">{{ endText(game.view!.cards[t.card], e) }}</option></select>
      <label><input v-model="ui.takeoff.hidden" type="checkbox" /> hidden (Stealth)</label>
    </div>
    <div class="status" :class="status ? 'error' : 'ok'">{{ status || 'ready' }}</div>
    <div class="row">
      <button class="primary" :disabled="!!error" title="Enter" @click="confirmTakeoff">Take off</button>
      <button title="Esc" @click="reset">Cancel</button>
    </div>
  </div>
</template>

<style scoped>
.boost { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; padding: 2px 4px; border: 1px dashed var(--line); margin: 4px 0; }
.bpile { cursor: pointer; font-size: 20px; }
</style>
