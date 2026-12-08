<script setup lang="ts">
import { capacityOf, cardDef, isUnknown, sizeOf } from '@8bitgalaxy/engine';
import { computed } from 'vue';
import { ENDS, endText } from '../format';
import { game } from '../session';
import { cubes, ENERGY, takeCube, tintOf, tokensOn } from '../cubes';
import { confirmTakeoff, reset, takeoffError, ui } from '../ui';
import CardHeader from './CardHeader.vue';
import CubePile from './CubePile.vue';

// The Takeoff panel, laid out as the action panel, glass.css: a Takeoff has no Cost and is no Action, see
// [[Takeoff]] 3; the corner says so. A row the card with its End and Stealth, a row its Cargo Tool, the
// Energy carried into Goods, the Capacity line when it carries, then the status and the green Take off.
const view = computed(() => game.view!);
const t = computed(() => ui.takeoff);
const card = computed(() => view.value.cards[t.value.card]);
const ship = computed(() => !!card.value && !isUnknown(card.value.def) && cardDef(card.value.def).type === 'Ship');
const error = computed(() => takeoffError());
const status = computed(() => cubes.error || error.value);
const boost = computed(() => t.value.boost.reduce((n, x) => n + x.n, 0));
/** the Unit Slot it goes to, in [[Notation]]: `S21u1` */
const slot = computed(() => (t.value.star ? `S${t.value.star}u${t.value.slot + 1}` : 'Slot?'));
/** the Capacity it carries the Tool and the Energy with, a boost adds to it, see [[Takeoff]] 4 */
const capacity = computed(() => {
  const cargo = t.value.cargo ? sizeOf(view.value.cards[t.value.cargo]) : 0;
  if (!cargo && !t.value.energy && !boost.value) return null;
  const have = capacityOf({ ...card.value, face: t.value.hidden ? 'hidden' : 'front' }, t.value.end) + boost.value;
  const need = cargo + t.value.energy;
  return { have, need, ok: have >= need };
});
</script>

<template>
  <div class="panel glass takeoff no-power">
    <div class="head">
      <span class="corner" title="a Takeoff has no Cost and is no Action: the card can act this Turn"><span class="ccost">0</span><span class="cwhat">cost</span></span>
      <span class="kind" title="play a Unit from Hand into a Star active for you">
        Takeoff
        <small>no Cost, no Action</small>
      </span>
      <span class="route">
        <span class="place">Hand</span>
        →
        <span class="place" :class="{ unset: !t.star }" title="click a free Unit Slot in a Star active for you">{{ slot }}</span>
      </span>
      <button class="close" title="Esc" aria-label="cancel" @click="reset">✕</button>
    </div>

    <div class="rows">
      <div class="prow starter" :data-boost="t.card">
        <span class="pcard"><CardHeader :uid="t.card" /></span>
        <span class="from">hand</span>
        <span class="use">
          <select v-model="ui.takeoff.end" title="the End it is placed with; shift-click the card to turn it"><option v-for="e in ENDS" :key="e" :value="e">{{ endText(card, e) }}</option></select>
          <label title="placed Hidden: needs Stealth on the card or an own card there"><input v-model="ui.takeoff.hidden" type="checkbox" /> hidden</label>
        </span>
        <span class="gives" />
        <span />
      </div>
      <div v-if="t.cargo" class="prow">
        <span class="pcard"><CardHeader :uid="t.cargo" bare /></span>
        <span class="from">hand</span>
        <span class="use">Cargo</span>
        <span class="gives"><span class="word"><b>{{ sizeOf(view.cards[t.cargo]) }}</b>size</span></span>
        <button class="x" title="Backspace" aria-label="unload" @click="ui.takeoff.cargo = ''">✕</button>
      </div>
      <div class="hint">
        <template v-if="ship && !t.cargo">click a Tool in your Hand to take it as Cargo; </template>shift-click the card to turn it
      </div>
    </div>

    <div v-if="capacity" class="total">
      <div class="tline">
        <span class="label">Capacity provided</span>
        <b class="big">{{ capacity.have }}</b>
        <span class="need">/ {{ capacity.need }}</span>
        <span class="mark" :class="capacity.ok ? 'ok' : 'bad'">{{ capacity.ok ? '✓' : '✗' }}</span>
      </div>
    </div>

    <div class="section">
      <div class="stitle">Goods</div>
      <div class="boost" :data-boost="t.card" title="drag Energy here or onto the card: it is carried into Goods of the Star; Capacity boosts 2 Energy for 1 Goods">
        <span v-for="x in tokensOn(t.card)" :key="x.goods ?? 'e'" class="bpile" title="click to take a cube back" @click.stop="takeCube(t.card)">
          <CubePile :n="x.n" :tint="tintOf(x.goods ?? ENERGY)" letter="l" />
        </span>
        <span v-if="t.energy">carries {{ t.energy }} Energy into Goods{{ t.star ? ` at S${t.star}` : '' }}</span>
        <span v-if="boost">{{ t.energy ? ', ' : '' }}boosts Capacity by {{ boost }}</span>
        <span v-if="!tokensOn(t.card).length" class="muted">drag Energy here to carry it into Goods</span>
      </div>
    </div>

    <div class="footer">
      <span class="status">
        <span v-if="status" class="why"><span class="bad">✗</span> {{ status }}</span>
        <span v-else class="why"><span class="ok">✓</span> ready</span>
      </span>
      <button class="perform" :disabled="!!error" title="Enter" @click="confirmTakeoff">Take off ⏎</button>
    </div>
  </div>
</template>

<style scoped src="./glass.css"></style>

<style scoped>
.route .place { font-family: var(--head); font-weight: 700; font-size: 15px; color: var(--fg); }
.route .place.unset { color: var(--dim); }
.use label { display: flex; align-items: center; gap: 4px; }
.boost { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; min-height: 26px; margin: 0 5px; padding: 2px 6px; border: 1px dashed var(--ctl-line); border-radius: 6px; color: var(--dim); font-size: 13px; }
.bpile { cursor: pointer; font-size: 20px; }
</style>
