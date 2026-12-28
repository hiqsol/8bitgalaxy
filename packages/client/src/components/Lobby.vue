<script setup lang="ts">
import { scenario as scenarios, type ScenarioId } from '@8bitgalaxy/engine';
import { computed, ref, watch } from 'vue';
import { loadChoice, toOpening } from '../opening';
import { game, importLocal, replayableLocal, replayLocal, resumeLocal, savedLocal, startLocal, startOnline, startReplay } from '../session';
import OpeningPicker from './OpeningPicker.vue';

const params = new URLSearchParams(location.search);
const roomParam = params.get('room') ?? '';
/** ?seed=N starts a reproducible hot-seat game */
const seed = params.get('seed') ? Number(params.get('seed')) : undefined;

const names = ref<[string, string]>(['Ann', 'Bob']);
/** the [[Scenario]] of a new game, hot-seat or online, kept for the next one */
const stored = localStorage.getItem('8bitgalaxy.scenario');
const scenario = ref<ScenarioId>(scenarios.SCENARIOS.find((s) => s.id === stored)?.id ?? scenarios.SCENARIOS[0].id);
watch(scenario, (id) => localStorage.setItem('8bitgalaxy.scenario', id));
const openHands = ref(false);
const onlineName = ref(localStorage.getItem('8bitgalaxy.name') ?? '');
const roomId = ref(roomParam);
const canResume = savedLocal();
const canReplay = replayableLocal();
/** each seat's Opening: the hot-seat players', then this browser's online one */
const openings = ref([loadChoice('p1'), loadChoice('p2')]);
const onlineOpening = ref(loadChoice('online'));

function hotSeat() {
  startLocal(names.value, openHands.value, seed, openings.value.map(toOpening), scenario.value);
}

function online(create: boolean) {
  const name = onlineName.value.trim() || 'Player';
  localStorage.setItem('8bitgalaxy.name', name);
  void startOnline(name, create ? undefined : roomId.value.trim(), false, toOpening(onlineOpening.value), scenario.value).catch(() => undefined);
}

const inviteLink = computed(() => `${location.origin}${location.pathname}?room=${game.roomId}`);
const copy = () => navigator.clipboard?.writeText(inviteLink.value);

async function importFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) importLocal(await file.text());
}

/** a saved game, an Export or a seat's view, played again a move at a time */
async function replayFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) startReplay(await file.text());
}
</script>

<template>
  <!-- in the look of the Action panel, components/ActionPanel.vue, whatever the skin: a panel a card,
       the corner then the title, the sections, the main button green in the footer -->
  <div class="lobby">
    <header class="intro">
      <h1>8-bit Galaxy</h1>
      <p>A duel of 2 players, see rules/. The rules engine checks every move, the Table mode handles the rest.</p>
      <p>
        Looks: <a href="/legacy/">legacy</a> prototype, <a href="/pp/">pixel perfect</a> legacy look,
        <a href="/">new</a> look, see adr/0002-appearance.md
      </p>
    </header>
    <div class="scenarios" title="the galaxy a new game is played in; who joins online plays the creator's">
      <label v-for="s in scenarios.SCENARIOS" :key="s.id" class="choice"><input v-model="scenario" type="radio" :value="s.id" /> <b>{{ s.name }}</b>: {{ s.about }}</label>
    </div>
    <div class="cards">
      <section class="glass">
        <div class="head">
          <span class="corner"><span class="ccost">2</span><span class="cwhat">seats</span></span>
          <span class="kind">Hot seat<small>Two players at one screen, the screen is covered between turns.</small></span>
        </div>
        <div class="section">
          <div class="stitle">Players</div>
          <div class="rows">
            <div v-for="(_, i) in names" :key="i" class="srow">
              <OpeningPicker v-model="openings[i]" :seat="`p${i + 1}`"><input v-model="names[i]" class="name" :title="`player ${i + 1}`" /></OpeningPicker>
            </div>
          </div>
          <p class="hint">Each player prepares an Opening in secret, the other looks away: the Heroes to start with and the Factory and Laboratory piles.</p>
        </div>
        <div class="section">
          <label class="choice"><input v-model="openHands" type="checkbox" /> open hands: no secrets, no cover</label>
        </div>
        <div class="footer">
          <div class="status">
            <span v-if="game.error && !game.roomId && !game.status" class="bad">{{ game.error }}</span>
          </div>
          <label class="file" title="play a saved game again, a move at a time"><input type="file" accept=".json" @change="replayFile" /> <span>Replay…</span></label>
          <label class="file"><input type="file" accept=".json" @change="importFile" /> <span>Import…</span></label>
          <button v-if="canReplay" title="play the saved hot-seat game again, a move at a time" @click="replayLocal">Replay</button>
          <button v-if="canResume" @click="resumeLocal">Resume</button>
          <button class="perform" @click="hotSeat">New game</button>
        </div>
      </section>
      <section class="glass">
        <div class="head">
          <span class="corner"><span class="ccost">1</span><span class="cwhat">seat</span></span>
          <span class="kind">Online<small>Create a game and send the link to the rival, or join by the room id.</small></span>
        </div>
        <div class="section">
          <div class="stitle">You</div>
          <div class="rows">
            <div class="srow">
              <OpeningPicker v-model="onlineOpening" seat="online"><input v-model="onlineName" class="name" placeholder="your name" /></OpeningPicker>
            </div>
          </div>
        </div>
        <div class="section">
          <div class="stitle">Join</div>
          <div class="field-row">
            <input v-model="roomId" class="room" placeholder="room id" />
            <button :disabled="!roomId" @click="online(false)">Join</button>
          </div>
        </div>
        <div v-if="game.roomId" class="section">
          <div class="stitle">Invite the rival</div>
          <div class="field-row invite">
            <a :href="inviteLink">{{ inviteLink }}</a>
            <button @click="copy">copy</button>
          </div>
        </div>
        <div class="footer">
          <div class="status">
            <span v-if="game.status" class="good">{{ game.status }}</span>
            <span v-if="game.error" class="bad">{{ game.error }}</span>
          </div>
          <button class="perform" :disabled="!!roomParam" @click="online(true)">Create game</button>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
/* the tokens and controls of ActionPanel.vue: dark glass, Barlow Condensed for titles, names, buttons
   and amounts, Barlow for the text; the controls of OpeningPicker.vue too */
.lobby {
  --fg: #edf0f7; --dim: #9aa3b8; --rule: rgba(255, 255, 255, 0.11);
  --row-a: rgba(255, 255, 255, 0.02); --row-b: rgba(255, 255, 255, 0.065);
  --ctl: #1c2438; --ctl-line: #3a4868; --off: #3a4256; --off-fg: #8c95aa;
  --head: 'Barlow Condensed', 'Arial Narrow', sans-serif;
  --body: 'Barlow', Arial, sans-serif;
  max-width: 900px; margin: 40px auto; padding: 0 16px;
  color: var(--fg); font-family: var(--body); font-size: 14px; line-height: 1.3;
}
.lobby :deep(button) { font-family: var(--head); font-weight: 600; font-size: 14px; line-height: 1.3; color: var(--fg); background: var(--ctl); border: 1px solid var(--ctl-line); border-radius: 6px; padding: 2px 8px; letter-spacing: 0.02em; box-shadow: none; }
.lobby :deep(button:hover:not(:disabled)) { border-color: #7083ad; color: #fff; background: #243049; }
.lobby :deep(button.on) { border-color: #fff; color: #fff; background: rgba(255, 255, 255, 0.16); }
.lobby :deep(button:disabled) { opacity: 1; color: var(--off-fg); background: var(--off); border-color: transparent; cursor: not-allowed; }
.lobby :deep(select), .lobby :deep(input:not([type])) { font-family: var(--body); font-size: 13px; font-weight: 500; color: var(--fg); background: var(--ctl); border: 1px solid var(--ctl-line); border-radius: 6px; padding: 2px 5px; max-width: 100%; }
.lobby :deep(input::placeholder) { color: var(--off-fg); }
.lobby :deep(input[type='checkbox']) { accent-color: #1fae50; }

.intro h1 { margin: 0 0 6px; font-family: var(--head); font-weight: 800; font-size: 34px; letter-spacing: 0.01em; }
.intro p { margin: 0 0 4px; color: var(--dim); }
.intro a { color: #86abff; }
.scenarios { display: flex; flex-wrap: wrap; gap: 4px 18px; margin-top: 12px; }
.scenarios b { color: var(--fg); }
.scenarios input { accent-color: #1fae50; }
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(400px, 1fr)); gap: 16px; align-items: start; margin-top: 16px; }

/* a panel: dark glass with a lit top edge */
.glass {
  display: flex; flex-direction: column; gap: 8px; padding: 0 10px 10px;
  border: 1px solid #33405e; border-radius: 14px;
  background: linear-gradient(180deg, rgba(21, 28, 44, 0.96), rgba(13, 18, 29, 0.96));
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.08);
}
/* the head: the corner as a card's Level box, then the title in the condensed face */
.head { display: flex; align-items: stretch; gap: 10px; margin: 0 -10px; min-height: 46px; }
.corner { display: flex; align-items: center; justify-content: center; gap: 3px; min-width: 56px; padding: 0 10px; border-radius: 13px 0 16px 0; background: var(--off); font-family: var(--head); font-weight: 800; }
.ccost { font-size: 32px; line-height: 1; }
.cwhat { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; }
.kind { align-self: center; flex: 1; min-width: 0; padding: 6px 10px 6px 0; font-family: var(--head); font-weight: 800; font-size: 25px; line-height: 1; }
.kind small { display: block; margin-top: 3px; color: var(--dim); font-family: var(--body); font-weight: 500; font-size: 12px; line-height: 1.25; }

.section { display: flex; flex-direction: column; gap: 3px; padding-top: 7px; border-top: 1px solid var(--rule); }
.stitle { padding: 0 5px 2px; font-family: var(--head); font-weight: 700; font-size: 13px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--dim); }
.rows { display: flex; flex-direction: column; gap: 2px; }
.srow { padding: 4px 5px; border-radius: 6px; background: var(--row-a); }
.srow:nth-child(odd) { background: var(--row-b); }
.name { width: 110px; font-family: var(--head) !important; font-weight: 700 !important; font-size: 15px !important; }
.hint { margin: 0; padding: 1px 5px 0; font-size: 12.5px; color: var(--dim); }
.choice { display: flex; gap: 6px; align-items: center; padding: 0 5px; color: var(--dim); cursor: pointer; }
.field-row { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; padding: 0 5px; }
.room { flex: 1; }
.invite a { color: #86abff; word-break: break-all; font-size: 13px; }

.footer { display: flex; align-items: center; gap: 8px; padding-top: 9px; border-top: 1px solid var(--rule); }
.status { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; font-size: 13px; color: var(--dim); }
.good { color: #5fe08a; }
.bad { color: #ff6a4d; }
.file input { display: none; }
.file span { display: inline-block; font-family: var(--head); font-weight: 600; font-size: 14px; line-height: 1.3; letter-spacing: 0.02em; background: var(--ctl); border: 1px solid var(--ctl-line); border-radius: 6px; padding: 2px 8px; cursor: pointer; }
.file span:hover { border-color: #7083ad; color: #fff; background: #243049; }
/* the main button: green, as Perform */
.lobby button.perform { font-weight: 800; font-size: 17px; padding: 7px 16px; border: 0; border-radius: 8px; background: #1fae50; color: #fff; box-shadow: 0 2px 0 #137535; }
.lobby button.perform:hover:not(:disabled) { background: #25c25c; }
.lobby button.perform:disabled { background: var(--off); color: var(--off-fg); box-shadow: none; }
</style>
