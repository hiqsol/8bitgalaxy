<script setup lang="ts">
import { computed } from 'vue';
import { game } from '../session';
import { act, reset, ui } from '../ui';
import { PP } from '../look';
import CardHeader from './CardHeader.vue';

// Table mode, laid out as the action panel, glass.css: free moves for what the engine doesn't do, each in the log
const view = computed(() => game.view!);
</script>

<template>
  <div class="panel glass table no-power">
    <div class="head">
      <span class="corner" title="free moves: no Cost, no rules"><span class="cwhat">free</span></span>
      <span class="kind">
        Table
        <small>free moves, everyone sees them in the log</small>
      </span>
      <button class="close" title="Esc" aria-label="leave Table mode" @click="reset">✕</button>
    </div>

    <div class="rows">
      <div v-if="ui.manualCard" class="prow starter">
        <span class="pcard"><CardHeader :uid="ui.manualCard" bare /></span>
        <span class="from" />
        <span class="use ops">
          <button @click="act({ type: 'manual', op: { op: 'setFace', card: ui.manualCard, face: 'front' } })">enable</button>
          <button @click="act({ type: 'manual', op: { op: 'setFace', card: ui.manualCard, face: 'damaged' } })">damage</button>
          <button @click="act({ type: 'manual', op: { op: 'setFace', card: ui.manualCard, face: 'hidden' } })">hide</button>
          <button @click="act({ type: 'manual', op: { op: 'setEnd', card: ui.manualCard, end: view.cards[ui.manualCard].end === 'strong' ? 'weak' : 'strong' } })">rotate</button>
        </span>
        <span class="gives" />
        <button class="x" aria-label="drop it" @click="ui.manualCard = ''">✕</button>
      </div>
      <div class="hint">Click a card, then a Slot or a pile. Click a hidden tile to reveal it. ◀ ▶ change Energy{{ PP ? ' and the Goods of a Star' : '' }}.</div>
    </div>
  </div>
</template>

<style scoped src="./glass.css"></style>

<style scoped>
/* the card row: the header, then its moves across the rest */
.prow { grid-template-columns: 119px 0 minmax(0, 1fr) 0 12px; }
.use.ops { flex-direction: row; flex-wrap: wrap; gap: 4px; }
</style>
