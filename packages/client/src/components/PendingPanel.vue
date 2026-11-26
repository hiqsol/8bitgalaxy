<script setup lang="ts">
import { computed } from 'vue';
import { cardName, cardTitle } from '../format';
import { game } from '../session';
import { confirmDiscard, mustDiscard, ui } from '../ui';

// A choice the game waits for: the rival of a Disrupt discards a card of own choice from Hand
const view = computed(() => game.view!);
const pending = computed(() => view.value.pending!);
const name = (p: string) => view.value.players.find((x) => x.id === p)!.name;
</script>

<template>
  <div class="panel pending">
    <h2>Disrupt by {{ name(pending.by) }}</h2>
    <template v-if="mustDiscard()">
      <p>Click a card in your Hand to discard.</p>
      <div class="row">
        <b v-if="ui.discard" :title="cardTitle(view.cards[ui.discard])">{{ cardName(view.cards[ui.discard]) }}</b>
        <button class="primary" :disabled="!ui.discard" title="Enter" @click="confirmDiscard">Discard</button>
      </div>
    </template>
    <p v-else class="muted">waiting for {{ name(pending.player) }} to discard a card</p>
  </div>
</template>

<style scoped>
.pending { border-color: var(--M); }
p { margin: 6px 0; }
</style>
