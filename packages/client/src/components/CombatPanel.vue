<script setup lang="ts">
import { combatChoice, powerOfEntry } from '@8bitgalaxy/engine';
import { computed } from 'vue';
import { cardName, cardTitle, ENDS, endText, USES, useText } from '../format';
import { game } from '../session';
import { cubes, ENERGY, takeCube, tintOf, tokensOn } from '../cubes';
import { act, combatAdd, immediatesOf, ui, useImmediate, where } from '../ui';
import CubePile from './CubePile.vue';

const view = computed(() => game.view!);
const combat = computed(() => view.value.combat!);
// the Galaxy defends a conquest with its Ancients, see [[Ancient]]
const name = (p: string) => view.value.players.find((x) => x.id === p)?.name ?? 'the Ancients';
const myMove = computed(() => combat.value.toAct === game.seat);
const fromHand = computed(() => where(ui.combat.card)?.zone === 'hand');
/** Immediate actions the picked card can be shown for instead of being added */
const immediates = computed(() => (ui.combat.card && myMove.value ? immediatesOf([ui.combat.card], () => ui.combat.end) : []));

const worldName = computed(() => (combat.value.conquest ? cardName({ uid: '', def: combat.value.conquest.world, owner: 'galaxy', end: 'strong', face: 'front' }) : ''));

/** the winner's choice after the Combat, see [[Combat]] 9.2, 10, 12: `ui.saved` holds the cards picked */
const choice = computed(() => combatChoice(view.value));
const pickedPower = computed(() =>
  ui.saved.reduce((n, uid) => {
    const e = combat.value.entries.find((x) => x.card === uid);
    return n + (e ? powerOfEntry(view.value, combat.value, e) : 0);
  }, 0),
);

function entryText(e: (typeof combat.value.entries)[number]): string {
  const card = view.value.cards[e.card];
  if (e.secret && e.side !== game.seat) return 'a card face down';
  const how = e.mode === 'direct' ? 'direct' : `${e.use ?? ''}${e.secret ? ', face down' : ''}`;
  const goods = e.goods ?? 0;
  const boost = [...(e.boost > goods ? [`+e${e.boost - goods}`] : []), ...(goods ? [`+g${goods}`] : [])].join('');
  return `${cardName(card)} (${how})${boost ? ` ${boost}` : ''}`;
}

async function choose(cards = [...ui.saved]) {
  if (await act({ type: combat.value.phase === 'damage' ? 'combatDamage' : 'combatDestroy', cards })) ui.saved = [];
}
</script>

<template>
  <div class="panel combat">
    <h2>Combat at {{ combat.target }}</h2>
    <div class="sides">
      <div v-for="side in [combat.attacker, combat.defender]" :key="side" class="side">
        <h3 :class="`p-${side}`">{{ side === combat.attacker ? 'attacker' : 'defender' }} {{ name(side) }}</h3>
        <div v-for="e in combat.entries.filter((x) => x.side === side)" :key="e.card">{{ entryText(e) }}</div>
        <template v-if="combat.conquest && side === combat.defender">
          <div v-for="(level, i) in combat.conquest.ancients" :key="i" title="an Ancient defends with its Level">Ancient {{ level }}</div>
          <div class="muted" title="a win puts it into the Star, a loss to the World discard">for {{ worldName }}</div>
        </template>
      </div>
    </div>
    <template v-if="combat.phase === 'commit'">
      <p v-if="!myMove" class="muted">waiting for {{ name(combat.toAct) }} to add a card or pass</p>
      <template v-else>
        <p>Your move: add one card or pass. Click a card in your Hand (face down) or on the Field.</p>
        <div v-if="ui.combat.card" class="row">
          <b :title="cardTitle(view.cards[ui.combat.card])">{{ cardName(view.cards[ui.combat.card]) }}</b>
          <template v-if="fromHand">
            <select v-model="ui.combat.end" title="End"><option v-for="e in ENDS" :key="e" :value="e">{{ endText(view.cards[ui.combat.card], e) }}</option></select>
          </template>
          <select v-model="ui.combat.use" title="what it gives">
            <option v-for="u in USES" :key="u" :value="u">{{ useText(view, ui.combat.card, fromHand ? ui.combat.end : undefined, u) }}</option>
          </select>
          <span class="boost" :data-boost="ui.combat.card" title="drag cubes here or onto the card: up to its Combat power, a Hidden card 1">
            <span v-for="t in tokensOn(ui.combat.card)" :key="t.goods ?? 'e'" class="bpile" title="click to take a cube back" @click.stop="takeCube(ui.combat.card)">
              <CubePile :n="t.n" :tint="tintOf(t.goods ?? ENERGY)" letter="M" />
            </span>
            <span v-if="!tokensOn(ui.combat.card).length" class="muted">boost: drag cubes</span>
          </span>
          <button class="primary" title="Space" @click="combatAdd">Add</button>
          <button v-for="x in immediates" :key="x.tech" title="show the card: it Depletes" @click="useImmediate(x)">{{ x.tech }}</button>
        </div>
        <div v-if="cubes.error" class="error">{{ cubes.error }}</div>
        <div class="row">
          <button title="Ctrl-P" @click="act({ type: 'combatPass' })">Pass</button>
          <button @click="act({ type: 'combatRetreat' })">Retreat</button>
        </div>
      </template>
    </template>
    <template v-else>
      <p>
        attack {{ combat.result!.attack }} · defense {{ combat.result!.defense }} ·
        <b :class="`p-${combat.result!.winner}`">{{ name(combat.result!.winner) }}</b> wins by {{ combat.result!.advantage }}{{ combat.result!.rout ? ', a Rout' : '' }}
      </p>
      <p v-if="!myMove" class="muted">waiting for {{ name(combat.toAct) }} to choose</p>
      <template v-else-if="combat.phase === 'damage'">
        <p>Damage your own cards of this Combat: click them, total Combat power {{ combat.result!.loss }} at least.</p>
        <div class="row">
          <span>picked {{ pickedPower }}</span>
          <button class="primary" @click="choose()">Damage {{ ui.saved.length ? '' : 'none' }}</button>
          <button v-if="choice" title="the strongest first" @click="choose(choice.cards)">Default</button>
        </div>
      </template>
      <template v-else>
        <p v-if="combat.result!.rout">A Rout: click the loser's cards to Destroy, the others stay Damaged.</p>
        <p v-else>Make room for your cards: click {{ choice?.need }} of the loser's cards Damaged in the target to Destroy.</p>
        <div class="row">
          <button class="primary" @click="choose()">Destroy {{ ui.saved.length ? '' : 'none' }}</button>
          <button v-if="choice" @click="choose(choice.cards)">Default</button>
        </div>
      </template>
    </template>
  </div>
</template>

<style scoped>
.combat { border-color: var(--M); }
.sides { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
p { margin: 6px 0; }
.boost { display: inline-flex; gap: 4px; align-items: center; padding: 0 4px; border: 1px dashed var(--line); }
.bpile { cursor: pointer; font-size: 20px; }
</style>
