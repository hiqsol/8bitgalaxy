<script setup lang="ts">
import type { PlayerId } from '@8bitgalaxy/engine';
import { computed } from 'vue';
import { game } from '../session';
import { act, clickPile, type PileZone, pickPile, pilePicked, ui } from '../ui';
import { HOMES, homeLayout, M, px, type At } from './legacy';
import { badgeLayout } from './badge';
import { skin } from '../skin/skin';
import TokenPile from '../components/TokenPile.vue';
import { ENERGY } from '../cubes';
import { grabPile } from '../drag';
import PPCard from './PPCard.vue';
import PPPile from './PPPile.vue';

// A Home as HomeDrawer.drawHuman draws it: Home 1 of the first player at the bottom right,
// Home 2 at the top left, Lab piles in the places of the RnD piles.
const props = defineProps<{ player: PlayerId }>();

/** the legacy Hand has 3 Slots, more show when the Hand is bigger */
const HAND_SLOTS = 3;

const view = computed(() => game.view!);
const home = computed(() => view.value.homes[props.player]);
const legacy = computed(() => HOMES[view.value.players.findIndex((p) => p.id === props.player)]);
/** the badge skin has a board of its own, pp/badge.ts, with titles over the piles */
const badge = computed(() => skin.value === 'badge');
const layout = computed(() =>
  badge.value
    ? badgeLayout(legacy.value.dir === 'TopToBottom', home.value.factory.length, home.value.laboratory.length, slots.value)
    : { ...homeLayout(legacy.value.dir, home.value.factory.length, home.value.laboratory.length), titles: [] },
);
/** a box placed and as wide as the layout gives it: the Energy title and its cubes, centred */
const boxed = (b: At & { w?: number }) => ({ ...px(b), ...(b.w ? { width: `${b.w * M}px` } : {}) });
const homeAt = computed(() => (badge.value ? { x: 0, y: 0 } : legacy.value.at));
/** what a title counts */
const counts = computed(() => ({
  laboratory: home.value.laboratory.reduce((n, p) => n + p.cards.length, 0),
  factory: home.value.factory.reduce((n, p) => n + p.cards.length, 0),
  reserve: home.value.reserve.length,
  discard: home.value.discard.length,
  hand: home.value.hand.length,
  energy: home.value.energy,
}));
const slots = computed(() => Math.max(HAND_SLOTS, home.value.hand.length));
const manual = computed(() => ui.mode === 'manual' && !!ui.manualCard);

const ROWS = [
  { zone: 'factory', name: 'Factory' },
  { zone: 'laboratory', name: 'RnD' },
] as const;
/** RowDrawer draws the last pile first */
const reversed = (n: number) => Array.from({ length: n }, (_, i) => n - 1 - i);

function energy(delta: number) {
  if (ui.mode === 'manual') void act({ type: 'manual', op: { op: 'energy', player: props.player, delta } });
}

function onPile(zone: 'reserve' | 'discard' | 'hand') {
  if (manual.value) void clickPile({ zone, player: props.player });
}
const onRowPile = (zone: PileZone, i: number) => pickPile(props.player, zone, i);
</script>

<template>
  <div class="Home" :data-player="player" :class="legacy.dir" :race="view.players.find((p) => p.id === player)?.faction" :style="px(homeAt)">
    <div v-for="t in layout.titles" :key="t.of" class="pp-title" :class="{ 'pp-centred': t.w }" :style="boxed(t)">{{ t.text }} <b>{{ counts[t.of] }}</b></div>
    <div class="Counter" :class="layout.counter.dir" :style="boxed(layout.counter)" title="Energy">
      <!-- the arrows set the Energy by hand: shown in Table mode only -->
      <b class="Minus" :class="{ 'pp-hidden': ui.mode !== 'manual' }" @click.stop="energy(-1)">◀</b>
      <!-- Energy tokens as cubes instead of the number, AP21 of adr/0002-appearance.md -->
      <TokenPile class="Count pp-energy" :origin="ENERGY" :n="home.energy" :own="player === game.seat" />
      <b class="Plus" :class="{ 'pp-hidden': ui.mode !== 'manual' }" @click.stop="energy(1)">▶</b>
    </div>
    <div class="Slots" :class="layout.hand.dir" :style="px(layout.hand)" @click.stop="onPile('hand')">
      <div class="Name"><div class="Value">Hand</div></div>
      <div v-for="i in slots" :key="i" class="Slot droppable for-Hero for-Ship" :class="layout.hand.dir" :style="px(layout.handSlot(i - 1))">
        <PPCard v-if="home.hand[i - 1]" :uid="home.hand[i - 1]" />
      </div>
    </div>
    <PPPile name="Discard" :dir="layout.discard.dir" :at="layout.discard" :cards="home.discard" @click.stop="onPile('discard')" />
    <PPPile name="Reserve" :dir="layout.reserve.dir" :at="layout.reserve" :cards="home.reserve" @click.stop="onPile('reserve')" />
    <div v-for="r in ROWS" :key="r.zone" class="Row" :class="legacy.dir" :style="px(layout[r.zone].at)">
      <PPPile
        v-for="i in reversed(home[r.zone].length)"
        :key="i"
        :name="`${r.name} ${i + 1}`"
        :title="`${r.name} ${i + 1}`"
        :dir="layout[r.zone].piles[i].dir"
        :at="layout[r.zone].piles[i]"
        :cards="home[r.zone][i].cards"
        :picked="pilePicked(player, r.zone, i)"
        :data-zone="r.zone"
        :data-pile="i"
        @click.stop="onRowPile(r.zone, i)"
        @pointerdown="grabPile($event, player, r.zone, i)"
      />
    </div>
  </div>
</template>
