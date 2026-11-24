<script setup lang="ts">
import { computed } from 'vue';
import { cardName, ENDS, endText } from '../format';
import { game } from '../session';
import { confirmTakeoff, reset, takeoffError, ui } from '../ui';

const t = computed(() => ui.takeoff);
const error = computed(() => takeoffError());
</script>

<template>
  <div class="panel">
    <h2>Take off {{ cardName(game.view!.cards[t.card]) }}</h2>
    <p v-if="t.star">to Star {{ t.star }}, Unit Slot {{ t.slot + 1 }}</p>
    <div class="row">
      <select v-model="ui.takeoff.end" title="End"><option v-for="e in ENDS" :key="e" :value="e">{{ endText(game.view!.cards[t.card], e) }}</option></select>
      <label><input v-model="ui.takeoff.hidden" type="checkbox" /> hidden (Stealth)</label>
    </div>
    <div class="status" :class="error ? 'error' : 'ok'">{{ error ?? 'ready' }}</div>
    <div class="row">
      <button class="primary" :disabled="!!error" title="Enter" @click="confirmTakeoff">Take off</button>
      <button @click="reset">Cancel</button>
    </div>
  </div>
</template>
