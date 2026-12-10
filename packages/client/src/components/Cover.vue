<script setup lang="ts">
import { computed } from 'vue';
import { cancelCover, game, passCover } from '../session';

const name = computed(() => game.view?.players.find((p) => p.id === game.seat)?.name);
const why = computed(() => (game.view?.pending?.kind === 'galaxy' ? 'to play the Galaxy' : game.view?.pending ? 'to answer' : game.view?.combat ? 'to answer in Combat' : 'for the turn'));
</script>

<template>
  <div v-if="game.cover" class="cover" @click="passCover()">
    <div class="panel">
      <h1 :class="`p-${game.seat}`">{{ name }}</h1>
      <p>Pass the screen to {{ name }} {{ why }}.</p>
      <div class="row">
        <button class="primary" title="Enter">I am {{ name }}</button>
        <button v-if="game.cancelable" title="Esc: take back the last move, the screen stays with its player" @click.stop="cancelCover()">Cancel</button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cover { position: fixed; inset: 0; z-index: 1000; background: var(--bg) url('/images/space1.jpg') center / cover; display: grid; place-items: center; }
.panel { text-align: center; padding: 30px 50px; }
.row { display: flex; gap: 12px; justify-content: center; }
</style>
