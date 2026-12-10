<script setup lang="ts">
import { scenario } from '@8bitgalaxy/engine';
import { computed } from 'vue';
import { game } from '../session';
import { skin } from '../skin/skin';
import { BOARD } from './badge';
import { px, type At } from './legacy';
import PPPile from './PPPile.vue';

// The Galaxy's piles, see [[Galaxy]] 3, at the upper right of the Field as a Home's at the upper left: the Galaxy
// Reserve, its Discard under it, the Galaxy Scrap right of the Reserve, the cards drawn for the rival to place under
// the Scrap while there are some. In board units, as pp/badge.ts; the titles short, the lilac says Galaxy.
const view = computed(() => game.view!);
const home = computed(() => view.value.homes[scenario.GALAXY]);

/** a pile with its fan, as badge.ts UPRIGHT: 5 + 1.8 across, 7 + 1.8 tall; the title over it */
const PILE = { w: 6.8, h: 8.8 };
const TITLE = 1.25;
const TOP = 2.4;
const reserve: At = { x: BOARD.w - 2 * PILE.w - 0.6 - 1.4, y: TOP };
const scrap: At = { x: reserve.x + PILE.w + 0.6, y: TOP };
const discard: At = { x: reserve.x, y: TOP + PILE.h + TITLE + 0.1 };
const drawn: At = { x: scrap.x, y: discard.y };

const piles = computed(() => {
  const h = home.value;
  return [
    { name: 'Reserve', title: 'Galaxy Reserve', at: reserve, cards: h.reserve },
    { name: 'Scrap', title: 'Galaxy Scrap', at: scrap, cards: h.factory[0]?.cards ?? [] },
    { name: 'Discard', title: 'Galaxy Discard', at: discard, cards: h.discard },
    ...(h.hand.length ? [{ name: 'Drawn', title: 'Galaxy cards drawn, beside the Star', at: drawn, cards: h.hand }] : []),
  ];
});
</script>

<template>
  <div v-if="home" class="pp-galaxy" race="galaxy">
    <template v-for="p in piles" :key="p.name">
      <div v-if="skin === 'badge'" class="pp-title" :style="px({ x: p.at.x, y: p.at.y - TITLE })">{{ p.name }} <b>{{ p.cards.length }}</b></div>
      <PPPile :name="p.name" dir="TopToBottom" :at="p.at" :cards="p.cards" :title="p.title" />
    </template>
  </div>
</template>

<style scoped>
.pp-galaxy { position: absolute; left: 0; top: 0; }
/* the lilac of the Galaxy cards */
.pp-galaxy .pp-title { color: #d3cce6; }
</style>
