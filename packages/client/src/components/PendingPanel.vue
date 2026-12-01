<script setup lang="ts">
import { counters, tileNote } from '@8bitgalaxy/engine';
import { computed, ref } from 'vue';
import { cardName, cardTitle } from '../format';
import { game } from '../session';
import { act, confirmDiscard, mustDiscard, ui } from '../ui';

// A choice the game waits for: the rival of a Disrupt discards a card of own choice from Hand; the
// rival's Explore of a Hidden Space waits for its Tile, the explorer picks it in the action panel, see [[SpaceBag]] 3;
// the controller of a Star intercepts the rival cards that came into it or lets them stay, see [[Intercept]]
const view = computed(() => game.view!);
const pending = computed(() => view.value.pending!);
const name = (p: string) => view.value.players.find((x) => x.id === p)!.name;
/** the cards that came in, picked to fight, see [[Intercept]] */
const picked = ref<string[]>([]);
async function intercept(cards: string[]) {
  if (await act({ type: 'intercept', cards })) picked.value = [];
}
/** the seat's cards that cancel the rival's Immediate, see [[Counterintelligence]] */
const answers = computed(() => (pending.value.kind === 'counter' && pending.value.player === game.seat ? counters(view.value, game.seat!) : []));
const where = computed(() => (pending.value.kind === 'tile' && pending.value.decl.target?.kind === 'tile' ? tileNote(pending.value.decl.target.id) : ''));
</script>

<template>
  <div class="panel pending">
    <template v-if="pending.kind === 'tile'">
      <h2>Explore of {{ where }}</h2>
      <p class="muted">waiting for {{ name(pending.player) }} to pick a Tile</p>
    </template>
    <template v-else-if="pending.kind === 'world'">
      <h2>Contact of S{{ pending.decl.destination }}</h2>
      <p class="muted">{{ pending.world }} drawn, waiting for {{ name(pending.player) }} to pay or stop</p>
    </template>
    <template v-else-if="pending.kind === 'counter'">
      <h2>{{ pending.tech }} by {{ name(pending.by) }}</h2>
      <template v-if="pending.player === game.seat">
        <p>Cancel it with Counterintelligence? The card shown Depletes.</p>
        <div class="row">
          <button v-for="a in answers" :key="a.card + (a.end ?? '')" :title="cardTitle(view.cards[a.card])" @click="act({ type: 'counter', card: a.card, end: a.end })">{{ cardName(view.cards[a.card]) }}{{ a.end ? ` (${a.end})` : '' }}</button>
          <button class="primary" @click="act({ type: 'counter' })">Let it be</button>
        </div>
      </template>
      <p v-else class="muted">waiting for {{ name(pending.player) }} to answer the {{ pending.tech }}</p>
    </template>
    <template v-else-if="pending.kind === 'intercept'">
      <h2>Intercept at S{{ pending.star }}</h2>
      <template v-if="pending.player === game.seat">
        <p>{{ name(pending.by) }}'s cards came into your Star: pick those you fight, you attack, they defend.</p>
        <label v-for="uid in pending.cards" :key="uid" class="row" :title="cardTitle(view.cards[uid])"><input v-model="picked" type="checkbox" :value="uid" /> {{ cardName(view.cards[uid]) }}</label>
        <div class="row">
          <button class="primary" :disabled="!picked.length" @click="intercept(picked)">Intercept</button>
          <button @click="intercept([])">Let them stay</button>
        </div>
      </template>
      <p v-else class="muted">waiting for {{ name(pending.player) }} to intercept or let the cards stay</p>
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
