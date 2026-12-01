<script setup lang="ts">
import { spaceSpec, tileNote } from '@8bitgalaxy/engine';
import { computed } from 'vue';
import { cardName, cardTitle } from '../format';
import { game } from '../session';
import { act, confirmDiscard, mustDiscard, ui } from '../ui';

// A choice the game waits for: the rival of a Disrupt discards a card of own choice from Hand;
// an Explore of a Hidden Space lays one of the 2 Tiles drawn, see [[SpaceBag]] 3
const view = computed(() => game.view!);
const pending = computed(() => view.value.pending!);
const name = (p: string) => view.value.players.find((x) => x.id === p)!.name;
const where = computed(() => (pending.value.kind === 'tile' && pending.value.decl.target?.kind === 'tile' ? tileNote(pending.value.decl.target.id) : ''));
const lay = (spec: string) => act({ type: 'pickTile', lay: spec });
</script>

<template>
  <div class="panel pending">
    <template v-if="pending.kind === 'tile'">
      <h2>Explore of {{ where }}</h2>
      <template v-if="mustDiscard()">
        <p>Lay one of the Tiles drawn: its Price is the Cost. The other goes back into the bag.</p>
        <div class="row">
          <button v-for="t in pending.offer" :key="spaceSpec(t)" class="primary" :title="`Price ${t.cost}`" @click="lay(spaceSpec(t))">{{ spaceSpec(t) }} · {{ t.cost }}</button>
          <button title="the Explore fails: its participants Deplete" @click="lay('none')">None</button>
        </div>
      </template>
      <p v-else class="muted">waiting for {{ name(pending.player) }} to pick a Tile</p>
    </template>
    <template v-else>
      <h2>Disrupt by {{ name(pending.by) }}</h2>
      <template v-if="mustDiscard()">
        <p>Click a card in your Hand to discard.</p>
        <div class="row">
          <b v-if="ui.discard" :title="cardTitle(view.cards[ui.discard])">{{ cardName(view.cards[ui.discard]) }}</b>
          <button class="primary" :disabled="!ui.discard" title="Enter" @click="confirmDiscard">Discard</button>
        </div>
      </template>
      <p v-else class="muted">waiting for {{ name(pending.player) }} to discard a card</p>
    </template>
  </div>
</template>

<style scoped>
.pending { border-color: var(--M); }
p { margin: 6px 0; }
</style>
