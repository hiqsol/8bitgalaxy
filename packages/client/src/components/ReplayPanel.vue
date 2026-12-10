<script setup lang="ts">
import { entryNumber, markOf, type LogEntry, type Step } from '@8bitgalaxy/engine';
import { computed, nextTick, ref, watch } from 'vue';
import { logPieces } from '../logtext';
import { game, goReplay, playFromHere, playReplay, replay, replaySeat, replaySteps, replayTurn } from '../session';
import { ui } from '../ui';

// A saved game played again: the controls, then every move by Turn, the one shown lit; a click goes to a move.
const view = computed(() => game.view!);
const name = (p: string) => view.value.players.find((x) => x.id === p)?.name ?? p;
const steps = computed(() => (replay.count ? replaySteps() : []));
const step = computed(() => steps.value[replay.step]);

/** the record as the eyes of the replay see it: all of it when open, else what the rival saw of the other's */
function seen(e: LogEntry): { text: string; lines: string[] } {
  const own = replay.open || e.player === game.seat || !e.seen;
  return own ? { text: e.text, lines: e.lines ?? [] } : { text: e.seen!.text, lines: e.seen!.lines ?? [] };
}

interface Row {
  /** the step the row goes to, none for the log of a game without moves */
  step?: number;
  turn: number;
  num: string;
  player?: string;
  text: string;
  klass?: LogEntry['klass'];
  lines: string[];
  quiet?: boolean;
}

/** a row a step, of its first record, under the Turn of that record: the move's other records are its lines; a game without moves lists its log */
const rows = computed<Row[]>(() => {
  if (replay.still) {
    return view.value.log.map((e) => ({ turn: e.turn, num: entryNumber(e), player: e.player, klass: e.klass, ...seen(e) }));
  }
  return steps.value.map((s: Step, i): Row => {
    if (!i) return { step: i, turn: s.turn, num: '', text: 'Start', lines: [], quiet: true };
    if (s.saved) return { step: i, turn: s.turn, num: '', text: 'the saved position', lines: [], quiet: true };
    const type = s.move!.move.type;
    const [first, ...more] = s.added.map(seen);
    const e = s.added[0];
    if (!e) return { step: i, turn: s.turn, num: '', player: s.move!.player, text: type === 'undo' ? `Undo: ${s.removed} records` : type, lines: [], quiet: true };
    const lines = [...first.lines, ...more.flatMap((m) => [m.text, ...m.lines])];
    return { step: i, turn: e.turn, num: entryNumber(e), player: e.player, klass: e.klass, text: first.text, lines };
  });
});

/** a Turn starts at its first row */
const turnStart = (k: number) => k === 0 || rows.value[k - 1].turn !== rows.value[k].turn;
const pieces = (r: Row, text: string, first = false) => logPieces(view.value, r.player ?? game.seat!, text, first ? r.klass : undefined);

const list = ref<HTMLElement>();
watch(
  () => replay.step,
  () => void nextTick(() => list.value?.querySelector('.cur')?.scrollIntoView({ block: 'nearest' })),
  { immediate: true },
);

function fromHere() {
  if (confirm('Play a hot-seat game from this position on? It takes the place of the saved hot-seat game.')) playFromHere();
}

function enter(uid?: string) {
  if (uid) ui.inspect = uid;
}
function leave(uid?: string) {
  if (uid && ui.inspect === uid) ui.inspect = null;
}
</script>

<template>
  <div class="panel replay" @click.stop>
    <h2>Replay</h2>
    <template v-if="!replay.still">
      <div class="row ctl">
        <button title="Home: the start" @click="goReplay(0)">|‹</button>
        <button title="PgUp: the start of this Turn, or of the one before" @click="replayTurn(-1)">«</button>
        <button title="←: a move back" @click="goReplay(replay.step - 1)">‹</button>
        <button class="play" :class="{ on: replay.playing }" title="Space: play or pause" @click="playReplay()">{{ replay.playing ? '❚❚' : '▶' }}</button>
        <button title="→: a move on" @click="goReplay(replay.step + 1)">›</button>
        <button title="PgDn: the next Turn" @click="replayTurn(1)">»</button>
        <button title="End: the last position" @click="goReplay(replay.count - 1)">›|</button>
      </div>
      <input class="slider" type="range" min="0" :max="replay.count - 1" :value="replay.step" @input="goReplay(Number(($event.target as HTMLInputElement).value))" />
      <div class="muted">move {{ replay.step }} of {{ replay.count - 1 }}, Turn {{ step?.turn }}</div>
    </template>
    <div v-if="replay.playable" class="row seats">
      <span class="muted">bottom</span>
      <button v-for="p in view.players" :key="p.id" :class="[`p-${p.id}`, { on: game.seat === p.id }]" @click="replaySeat(p.id)">{{ p.name }}</button>
      <label class="muted" title="no secrets: both Hands and Hidden cards are open, else what the bottom player saw"
        ><input type="checkbox" :checked="replay.open" @change="replaySeat(game.seat!, ($event.target as HTMLInputElement).checked)" /> open</label
      >
      <button title="a hot-seat game from this position on" @click="fromHere">Play from here</button>
    </div>
    <p v-if="replay.error" class="error">{{ replay.error }}</p>
    <p v-if="replay.still" class="muted">This save has no moves, an older Export or the view of a seat: its position and its log only.</p>

    <div ref="list" class="moves">
      <div
        v-for="(r, k) in rows"
        :key="k"
        class="move"
        :class="{ cur: r.step === replay.step, quiet: r.quiet, 'turn-start': turnStart(k), go: r.step !== undefined, rival: r.player && r.player !== game.seat }"
        @click="r.step !== undefined && goReplay(r.step)"
      >
        <div v-if="turnStart(k)" class="turn muted">Turn {{ r.turn }}</div>
        <div class="entry">
          <span class="muted num">{{ r.num }}</span>
          <span v-if="r.player" :class="`p-${r.player}`" :title="name(r.player)">{{ markOf(view, r.player) }}</span>
          <span v-if="r.quiet">{{ r.text }}</span>
          <span v-else
            ><span v-for="(p, j) in pieces(r, r.text, true)" :key="j" :class="p.cls" @mouseenter="enter(p.uid)" @mouseleave="leave(p.uid)">{{ p.text }}</span></span
          >
        </div>
        <div v-if="r.lines.length && (r.step === replay.step || replay.still)" class="lines">
          <div v-for="(l, j) in r.lines" :key="j">
            <span v-for="(p, n) in pieces(r, l)" :key="n" :class="p.cls" @mouseenter="enter(p.uid)" @mouseleave="leave(p.uid)">{{ p.text }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.replay { display: flex; flex-direction: column; gap: 6px; }
.ctl { display: flex; gap: 4px; }
.ctl button { min-width: 30px; }
.slider { width: 100%; }
.seats { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.on { outline: 1px solid #fff; }
.error { color: var(--warn, #ff6a4d); margin: 0; }
.moves { max-height: 46vh; overflow-y: auto; font-size: 0.95em; }
.move { padding: 1px 4px; border-radius: 4px; }
.go { cursor: pointer; }
.go:hover { background: rgba(255, 255, 255, 0.08); }
.cur { background: rgba(255, 255, 255, 0.2); }
.quiet { opacity: 0.7; font-style: italic; }
.rival { opacity: 0.8; }
.cur.rival, .cur.quiet { opacity: 1; }
.turn { margin-top: 4px; padding-top: 2px; border-top: 1px solid var(--line, rgba(255, 255, 255, 0.2)); font-size: 0.85em; }
.entry { display: flex; gap: 6px; }
.num { min-width: 2.4em; font-variant-numeric: tabular-nums; }
.lines { padding-left: 3.6em; opacity: 0.85; font-size: 0.92em; }
.lg-label { color: #fff; }
.lg-label.k-M { color: var(--M); } .lg-label.k-C { color: var(--C); } .lg-label.k-P { color: var(--P); } .lg-label.k-S { color: var(--S); }
.lg-quiet { color: var(--muted); }
.lg-hidden { color: var(--muted); font-style: italic; }
.lg-damaged { color: var(--warn); }
.lg-e { color: var(--E); }
.lg-g { color: var(--G); }
</style>
