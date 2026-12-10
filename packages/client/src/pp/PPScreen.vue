<script setup lang="ts">
import { fullName, PATH_NAMES, victoryPoints, isUnknown, restorable, scenario, strongTile, weakFace } from '@8bitgalaxy/engine';
import { computed, onBeforeUnmount, onMounted } from 'vue';
import ActionPanel from '../components/ActionPanel.vue';
import CombatPanel from '../components/CombatPanel.vue';
import CubeHand from '../components/CubeHand.vue';
import KeysHelp from '../components/KeysHelp.vue';
import PendingPanel from '../components/PendingPanel.vue';
import LogPanel from '../components/LogPanel.vue';
import TablePanel from '../components/TablePanel.vue';
import TakeoffPanel from '../components/TakeoffPanel.vue';
import { cardName } from '../format';
import { spaceTile } from '../spaceLook';
import { downloadLocal, game, importLocal, leave } from '../session';
import { skin, toggleSkin } from '../skin/skin';
import { act, endTurn, exploring, menu, onKey, reset, startManual, ui } from '../ui';
import PPCard from './PPCard.vue';
import PPField from './PPField.vue';
import PPHome from './PPHome.vue';

// The legacy page as Game, Board and Scoreboard drawers make it, with the legacy canvas that
// sets the page size and so the background scale. Panels are overlays, empty at rest.
const view = computed(() => game.view!);
const me = computed(() => game.seat!);
const name = (p: string) => view.value.players.find((x) => x.id === p)!.name;
const myTurn = computed(() => view.value.turn.player === me.value && !view.value.combat && !view.value.pending && !view.value.winner);
const local = computed(() => game.kind === 'local');
const restoreOptions = computed(() => (myTurn.value ? restorable(view.value, me.value) : []));
const shown = computed(() => {
  const c = ui.inspect ? view.value.cards[ui.inspect] : undefined;
  return c && !isUnknown(c.def) ? ui.inspect : null;
});

/**
 * a hovered Space tile as printed, large, when no card is shown: the face up on top, the other one under it, a Tile
 * with no Weak face only the one; the badge skin only, the legacy board has no such tile
 */
const shownTile = computed(() => {
  const sp = ui.inspectTile ? view.value.spaces[ui.inspectTile] : undefined;
  if (shown.value || skin.value !== 'badge' || !sp?.revealed) return null;
  const strong = strongTile(sp);
  const weak = weakFace(strong);
  const other = sp.strong ? spaceTile(strong) : weak ? spaceTile({ ...weak, strong }) : null;
  return [spaceTile(sp), ...(other ? [other] : [])];
});

async function importFile(e: Event) {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) importLocal(await file.text());
}

function concede() {
  if (confirm('Concede the game?')) void act({ type: 'concede' });
}

onMounted(() => window.addEventListener('keydown', onKey));
onBeforeUnmount(() => window.removeEventListener('keydown', onKey));

/** The Galaxy's piles, see [[Galaxy]] 3: how many in the Reserve, the open Discard and Scrap by name in the tooltip */
const galaxy = computed(() => {
  const home = view.value.homes[scenario.GALAXY];
  if (!home) return null;
  const names = (uids: string[]) => uids.map((u) => fullName(view.value.cards[u].def)).join('\n') || 'empty';
  return { reserve: home.reserve.length, discard: home.discard, scrap: home.factory[0]?.cards ?? [], names };
});

const shareLink = computed(() => `${location.origin}${location.pathname}?room=${game.roomId}`);
</script>

<template>
  <div class="pp" @click="ui.selected = []">
    <canvas id="myCanvas" width="4100" height="3300" />
    <div id="Game" class="Game">
      <div id="Board" class="Board">
        <PPField />
        <PPHome v-for="p in view.players" :key="p.id" :player="p.id" />
      </div>
      <div class="Scoreboard">
        <label :class="{ 'pp-off': !local }" @click="local && downloadLocal()">Export</label>
        <form id="ImportForm">
          <label :class="{ 'pp-off': !local }">Import<input v-if="local" name="files[]" type="file" accept=".json" @change="importFile" /></label>
        </form>
        <div class="pp-pair">
          <label :class="{ 'pp-off': !view.undoable }" title="Ctrl-Z" @click="view.undoable && act({ type: 'undo' })">Undo</label>
          <label :class="{ 'pp-off': !view.redoable }" title="Ctrl-Y" @click="view.redoable && act({ type: 'redo' })">Redo</label>
        </div>
        <div id="Show" @click="ui.inspect = null">
          <PPCard v-if="shown" :uid="shown" show :style="{ left: '0px', bottom: '0px' }" />
          <div v-else-if="shownTile" class="pp-show-tile">
            <div v-for="(svg, i) in shownTile" :key="i" v-html="svg" />
          </div>
        </div>
        <label :class="{ 'pp-off': !myTurn }" title="End the turn, with no play it passes: Ctrl-Enter" @click="endTurn">End turn</label>
        <select v-if="restoreOptions.length" v-model="ui.restore" class="pp-restore" title="Structure to restore at the end of Turn">
          <option value="">restore: best</option>
          <option v-for="uid in restoreOptions" :key="uid" :value="uid">{{ cardName(view.cards[uid]) }}</option>
        </select>
        <label :class="{ 'pp-on': ui.mode === 'manual' }" title="Free table moves for what the engine doesn't handle, logged" @click="ui.mode === 'manual' ? reset() : startManual()">Table</label>
        <label :class="{ 'pp-on': ui.log }" title="Ctrl-L" @click="ui.log = !ui.log">Log</label>
        <label :class="{ 'pp-off': !!view.winner }" @click="!view.winner && concede()">Concede</label>
        <label @click="leave">Leave</label>
        <label :class="{ 'pp-on': ui.help }" title="?" @click.stop="ui.help = !ui.help">Keys</label>
        <label :class="{ 'pp-on': skin === 'badge' }" title="Card skin: legacy or badge, adr/0005-card-skin.md" @click.stop="toggleSkin">Skin</label>
        <div class="pp-status">
          Turn {{ view.turn.number }} <span :class="`pp-${view.players.find((p) => p.id === view.turn.player)?.faction.toLowerCase()}`">{{ name(view.turn.player) }}</span>
          <template v-if="local"><br />you see as {{ name(me) }}</template>
          <template v-if="view.twilight"><br />Twilight</template>
          <template v-if="galaxy">
            <br />Galaxy <span title="Galaxy Reserve: face down">R{{ galaxy.reserve }}</span> <span :title="`Galaxy Discard:\n${galaxy.names(galaxy.discard)}`">D{{ galaxy.discard.length }}</span>
            <span :title="`Galaxy Scrap:\n${galaxy.names(galaxy.scrap)}`">S{{ galaxy.scrap.length }}</span>
          </template>
          <template v-if="game.kind === 'online' && game.roomId">
            <br />room {{ game.roomId }} <a :href="shareLink">invite</a>
            <template v-if="game.status"><br />{{ game.status }}</template>
          </template>
        </div>
      </div>
    </div>

    <aside class="pp-ui pp-side" @click.stop>
      <div v-if="game.error" class="panel error" @click="game.error = ''">{{ game.error }}</div>
      <PendingPanel v-if="view.pending && !exploring()" />
      <!-- a drop that allows more than one action: the player picks, see drag.ts -->
      <div v-if="ui.choices.length" class="panel">
        <h2>Start</h2>
        <div class="row">
          <button v-for="(m, i) in ui.choices" :key="i" :class="m.klass && `k-${m.klass}`" @click="m.run()"><span v-if="i < 9" class="kbd">{{ i + 1 }}</span> {{ m.label }}</button>
          <button title="Esc" @click="ui.choices = []">Cancel</button>
        </div>
      </div>
      <CombatPanel v-if="view.combat" />
      <ActionPanel v-else-if="ui.mode === 'action' && ui.draft" />
      <TakeoffPanel v-else-if="ui.mode === 'takeoff'" />
      <TablePanel v-else-if="ui.mode === 'manual'" />
      <div v-else-if="ui.selected.length" class="panel">
        <h2>{{ ui.selected.map((uid) => cardName(view.cards[uid])).join(', ') }}</h2>
        <div class="row">
          <button v-for="(m, i) in menu()" :key="i" :title="m.title" :class="m.klass && `k-${m.klass}`" @click="m.run()"><span v-if="i < 9" class="kbd">{{ i + 1 }}</span> {{ m.label }}</button>
          <button title="Esc" @click="reset">Clear</button>
        </div>
        <p v-if="!menu().length" class="muted">no action: select more cards</p>
      </div>
      <LogPanel v-if="ui.log" />
    </aside>

    <div class="pp-ui"><KeysHelp /><CubeHand /></div>
    <div v-if="view.winner" class="pp-ui panel pp-winner" @click.stop>
      <h1>
        {{ view.winner.players.map(name).join(' and ') }} {{ view.winner.players.length > 1 ? 'draw' : 'wins' }} by
        {{ PATH_NAMES[view.winner.path] }}
      </h1>
      <div>Victory points: <span v-for="p in view.players" :key="p.id">{{ p.name }} {{ victoryPoints(view, p.id) }} </span></div>
    </div>
  </div>
</template>
