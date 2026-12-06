<script setup lang="ts">
import { computed, ref } from 'vue';
import { loadChoice, toOpening } from '../opening';
import { skin } from '../skin/skin';
import { game, importLocal, resumeLocal, savedLocal, startLocal, startOnline } from '../session';
import OpeningPicker from './OpeningPicker.vue';

const params = new URLSearchParams(location.search);
const roomParam = params.get('room') ?? '';
/** ?seed=N starts a reproducible hot-seat game */
const seed = params.get('seed') ? Number(params.get('seed')) : undefined;

const names = ref<[string, string]>(['Ann', 'Bob']);
const openHands = ref(false);
const onlineName = ref(localStorage.getItem('8bitgalaxy.name') ?? '');
const roomId = ref(roomParam);
const canResume = savedLocal();
/** each seat's Opening: the hot-seat players', then this browser's online one */
const openings = ref([loadChoice('p1'), loadChoice('p2')]);
const onlineOpening = ref(loadChoice('online'));

function hotSeat() {
  startLocal(names.value, openHands.value, seed, openings.value.map(toOpening));
}

function online(create: boolean) {
  const name = onlineName.value.trim() || 'Player';
  localStorage.setItem('8bitgalaxy.name', name);
  void startOnline(name, create ? undefined : roomId.value.trim(), false, toOpening(onlineOpening.value)).catch(() => undefined);
}

const inviteLink = computed(() => `${location.origin}${location.pathname}?room=${game.roomId}`);
const copy = () => navigator.clipboard?.writeText(inviteLink.value);

async function importFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) importLocal(await file.text());
}
</script>

<template>
  <div class="lobby" :class="{ badge: skin === 'badge' }">
    <h1>8-bit Galaxy</h1>
    <p class="muted">First duel: 2 players, core rules, see rules/. The rules engine checks every move, the Table mode handles the rest.</p>
    <p class="muted">
      Looks: <a class="legacy" href="/legacy/">legacy</a> prototype, <a class="legacy" href="/pp/">pixel perfect</a> legacy look,
      <a class="legacy" href="/">new</a> look, see adr/0002-appearance.md
    </p>
    <div class="cards">
      <section class="panel">
        <h2>Hot seat</h2>
        <p class="muted">Two players at one screen, the screen is covered between turns.</p>
        <div class="row"><input v-model="names[0]" /> vs <input v-model="names[1]" /></div>
        <div v-for="(n, i) in names" :key="i" class="seat">
          <div class="who">{{ n }}</div>
          <OpeningPicker v-model="openings[i]" :seat="`p${i + 1}`" />
        </div>
        <p class="muted">Each player prepares an Opening in secret, the other looks away: the Heroes to start with and the Factory and Laboratory piles.</p>
        <label class="row"><input v-model="openHands" type="checkbox" /> open hands: no secrets, no cover</label>
        <div class="row">
          <button class="primary" @click="hotSeat">New game</button>
          <button v-if="canResume" @click="resumeLocal">Resume</button>
          <label class="file"><input type="file" accept=".json" @change="importFile" /> <span>Import…</span></label>
        </div>
        <div v-if="game.error && !game.roomId && !game.status" class="error">{{ game.error }}</div>
      </section>
      <section class="panel">
        <h2>Online</h2>
        <p class="muted">Create a game and send the link to the rival, or join by the room id.</p>
        <div class="row">name <input v-model="onlineName" placeholder="your name" /></div>
        <OpeningPicker v-model="onlineOpening" seat="online" />
        <div class="row">
          <button class="primary" :disabled="!!roomParam" @click="online(true)">Create game</button>
        </div>
        <div class="row">
          room <input v-model="roomId" placeholder="room id" />
          <button :disabled="!roomId" @click="online(false)">Join</button>
        </div>
        <div v-if="game.status" class="ok">{{ game.status }}</div>
        <div v-if="game.roomId" class="invite">
          invite the rival: <a :href="inviteLink">{{ inviteLink }}</a>
          <button @click="copy">copy</button>
        </div>
        <div v-if="game.error" class="error">{{ game.error }}</div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.lobby { max-width: 880px; margin: 40px auto; padding: 0 16px; }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(380px, 1fr)); gap: 16px; align-items: start; }
section { display: flex; flex-direction: column; gap: 8px; }
.file input { display: none; }
.seat { border-left: 2px solid var(--line); padding-left: 8px; }
.who { color: var(--muted); }
.invite a { color: var(--p1); word-break: break-all; }
.legacy { color: var(--p1); }
.file span { border: 2px solid var(--line); padding: 2px 10px; cursor: pointer; }
/* the badge skin, skin/ui.css: Import a button as the others, a seat a lit edge */
.badge .file span { display: inline-block; font-family: var(--font-title); font-weight: 600; font-size: 15px; line-height: 1.25; background: var(--ctl); border: 1px solid var(--ctl-line); border-radius: 7px; padding: 4px 11px; }
.badge .file span:hover { border-color: #7083ad; color: #fff; background: #243049; }
.badge .seat { border-left-color: var(--ctl-line); }
.badge .who { font-family: var(--font-title); font-weight: 700; font-size: 16px; color: var(--text); }
</style>
