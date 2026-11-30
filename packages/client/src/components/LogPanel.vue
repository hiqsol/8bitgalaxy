<script setup lang="ts">
import { entryNumber, markOf, type LogEntry } from '@8bitgalaxy/engine';
import { computed, reactive, ref, watch } from 'vue';
import { EVENTS, logPieces, type LogPiece } from '../logtext';
import { game } from '../session';
import { ui } from '../ui';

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

const first = (e: LogEntry) => logPieces(view.value, e.player, e.text, e.klass);
const line = (e: LogEntry, text: string) => logPieces(view.value, e.player, text);
/** a Turn starts under its first record: the record before it is of another Turn */
const turnStart = (k: number) => entries.value[k + 1] && entries.value[k + 1].e.turn !== entries.value[k].e.turn;
const event = (e: LogEntry) => EVENTS.some((w) => e.text.startsWith(`${w}:`));

/** records that came since the last update flash once; none at the start */
const freshFrom = ref(view.value.log.length);
watch(
  () => view.value.log.length,
  (n, old) => (freshFrom.value = n > old ? old : n),
);

/** a card note in the log lights its card on the board and shows it, as a hover on the board does */
function enter(p: LogPiece) {
  if (!p.uid) return;
  ui.logCard = p.uid;
  ui.inspect = p.uid;
}
function leave(p: LogPiece) {
  if (ui.logCard === p.uid) ui.logCard = null;
  if (p.uid && ui.inspect === p.uid) ui.inspect = null;
}
const pieceClass = (p: LogPiece) => [p.cls, { 'lg-lit': p.uid && ui.inspect === p.uid, 'lg-found': p.uid }];
</script>

<template>
  <div class="panel log">
    <h2>Log</h2>
    <div
      v-for="({ e, i }, k) in entries"
      :key="i"
      class="record"
      :class="{ more: e.lines?.length, rival: e.player !== game.seat, 'turn-start': turnStart(k), event: event(e), fresh: i >= freshFrom }"
      @click="e.lines?.length && toggle(i)"
    >
      <div class="entry">
        <span class="muted num">{{ entryNumber(e) }}</span>
        <span :class="`p-${e.player}`" :title="name(e.player)">{{ markOf(view, e.player) }}</span>
        <span
          ><span v-for="(p, j) in first(e)" :key="j" :class="pieceClass(p)" @mouseenter="enter(p)" @mouseleave="leave(p)">{{ p.text }}</span></span
        >
        <span v-if="e.lines?.length" class="muted">{{ open.has(i) ? '▾' : '▸' }}</span>
      </div>
      <div v-if="open.has(i)" class="lines">
        <div v-for="(l, j) in e.lines" :key="j" :class="{ outcome: l.startsWith('Outcome:') }">
          <span v-for="(p, n) in line(e, l)" :key="n" :class="pieceClass(p)" @mouseenter="enter(p)" @mouseleave="leave(p)">{{ p.text }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.log { max-height: 260px; overflow-y: auto; }
.entry { display: flex; gap: 6px; }
.num { min-width: 2em; font-variant-numeric: tabular-nums; }
.more { cursor: pointer; }
.lines { padding-left: 3.3em; opacity: 0.85; font-size: 0.92em; }
/* a band between the Turns, the rival's records a little dimmer */
.turn-start { border-bottom: 1px solid var(--line); padding-bottom: 2px; margin-bottom: 2px; }
.rival { opacity: 0.78; }
/* what decides the game stands out, a Combat's Outcome too */
.event { color: #fff; font-size: 1.15em; opacity: 1; }
.outcome { color: #fff; }
.fresh { animation: fresh 1.2s ease-out; }
@keyframes fresh {
  from { background: rgba(255, 255, 255, 0.22); }
  to { background: transparent; }
}
.lg-label { color: #fff; }
.lg-label.k-M { color: var(--M); } .lg-label.k-C { color: var(--C); } .lg-label.k-P { color: var(--P); } .lg-label.k-S { color: var(--S); }
.lg-quiet { color: var(--muted); }
.lg-hidden { color: var(--muted); font-style: italic; }
.lg-damaged { color: var(--warn); }
.lg-e { color: var(--E); }
.lg-g { color: var(--G); }
.lg-found { cursor: help; }
.lg-lit { background: rgba(255, 255, 255, 0.2); outline: 1px solid rgba(255, 255, 255, 0.6); }
</style>
