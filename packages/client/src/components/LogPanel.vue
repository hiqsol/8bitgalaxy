<script setup lang="ts">
import { entryNumber, markOf } from '@8bitgalaxy/engine';
import { computed, reactive } from 'vue';
import { game } from '../session';

const view = computed(() => game.view!);
// the newest first, each with its index in the whole log as its key
const entries = computed(() =>
  view.value.log
    .map((e, i) => ({ e, i }))
    .slice(-60)
    .reverse(),
);
const name = (p: string) => view.value.players.find((x) => x.id === p)?.name ?? p;
/** records unfolded by a click: their Participants and Depletes show */
const open = reactive(new Set<number>());
const toggle = (i: number) => (open.has(i) ? open.delete(i) : open.add(i));
</script>

<template>
  <div class="panel log">
    <h2>Log</h2>
    <div v-for="{ e, i } in entries" :key="i" class="record" :class="{ more: e.lines?.length }" @click="e.lines?.length && toggle(i)">
      <div class="entry">
        <span class="muted num">{{ entryNumber(e) }}</span>
        <span :class="`p-${e.player}`" :title="name(e.player)">{{ markOf(view, e.player) }}</span>
        <span>{{ e.text }}</span>
        <span v-if="e.lines?.length" class="muted">{{ open.has(i) ? '▾' : '▸' }}</span>
      </div>
      <div v-if="open.has(i)" class="lines">
        <div v-for="(l, j) in e.lines" :key="j">{{ l }}</div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.log { max-height: 260px; overflow-y: auto; }
.entry { display: flex; gap: 6px; }
.num { min-width: 3.2em; font-variant-numeric: tabular-nums; }
.more { cursor: pointer; }
.lines { padding-left: 4.5em; opacity: 0.85; font-size: 0.92em; }
</style>
