<script setup lang="ts">
import { combatChoice, powerOfEntry } from '@8bitgalaxy/engine';
import { computed } from 'vue';
import { cardName, ENDS, endText, USES, useText } from '../format';
import { game } from '../session';
import { cubes, ENERGY, takeCube, tintOf, tokensOn } from '../cubes';
import { act, combatAdd, immediatesOf, ui, useImmediate, where } from '../ui';
import CardHeader from './CardHeader.vue';
import ClassSymbol from './ClassSymbol.vue';
import CubePile from './CubePile.vue';

// The Combat panel, laid out as the action panel, glass.css: the corner Military, the two sides a column
// each, a row a card with how it joins, then the card the seat adds, the result line, the winner's choice,
// and the footer with the status and the green button, see [[Combat]]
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

type Entry = (typeof combat.value.entries)[number];
/** a rival's card added face down shows as its back */
const hiddenFromMe = (e: Entry) => e.secret && e.side !== game.seat;
/** how a card joins: direct or the ability it gives, face down, the cubes on it */
function howText(e: Entry): string {
  if (hiddenFromMe(e)) return 'face down';
  const how = e.mode === 'direct' ? 'direct' : `${e.use ?? ''}${e.secret ? ', face down' : ''}`;
  const goods = e.goods ?? 0;
  const boost = [...(e.boost > goods ? [`+e${e.boost - goods}`] : []), ...(goods ? [`+g${goods}`] : [])].join('');
  return `${how}${boost ? ` ${boost}` : ''}`;
}

/** the play the footer's button makes, what the status says */
const go = computed(() => {
  if (!myMove.value) return null;
  const c = combat.value;
  if (c.phase === 'commit') return { label: 'Add', title: 'Space', disabled: !ui.combat.card, run: combatAdd };
  const none = ui.saved.length ? '' : ' none';
  return { label: `${c.phase === 'damage' ? 'Damage' : 'Destroy'}${none}`, title: 'the cards picked', disabled: false, run: () => choose() };
});
const status = computed(() => {
  const c = combat.value;
  if (!myMove.value) return `waiting for ${name(c.toAct)} to ${c.phase === 'commit' ? 'add a card or pass' : 'choose'}`;
  if (c.phase === 'commit') return ui.combat.card ? '' : 'click a card in your Hand (face down) or on the Field, or pass';
  if (c.phase === 'damage') return `Damage your own cards of this Combat: Combat power ${c.result!.loss} at least, picked ${pickedPower.value}`;
  return c.result!.rout ? "a Rout: click the loser's cards to Destroy, the others stay Damaged" : `make room: click ${choice.value?.need} of the loser's cards Damaged in the target to Destroy`;
});

async function choose(cards = [...ui.saved]) {
  if (await act({ type: combat.value.phase === 'damage' ? 'combatDamage' : 'combatDestroy', cards })) ui.saved = [];
}
</script>

<template>
  <div class="panel glass combat on-M">
    <div class="head">
      <span class="corner" title="Combat: Military against Defense"><ClassSymbol klass="M" :px="30" /></span>
      <span class="kind">
        Combat
        <small>{{ combat.phase === 'commit' ? (myMove ? 'your move' : `${name(combat.toAct)} to act`) : `${name(combat.result!.winner)} wins` }}</small>
      </span>
      <span class="route"><span class="place">S{{ combat.source }}</span> → <span class="place">S{{ combat.target }}</span></span>
    </div>

    <div class="sides">
      <div v-for="side in [combat.attacker, combat.defender]" :key="side" class="side">
        <div class="stitle" :class="`p-${side}`">{{ side === combat.attacker ? 'attacker' : 'defender' }} {{ name(side) }}</div>
        <div v-for="e in combat.entries.filter((x) => x.side === side)" :key="e.card" class="entry">
          <CardHeader :uid="e.card" bare />
          <span class="how">{{ howText(e) }}</span>
        </div>
        <template v-if="combat.conquest && side === combat.defender">
          <div v-for="(level, i) in combat.conquest.ancients" :key="i" class="entry ancient" title="an Ancient defends with its Level"><b>{{ level }}</b> Ancient</div>
          <div class="how" title="a win puts it into the Star, a loss to the World discard">for {{ worldName }}</div>
        </template>
      </div>
    </div>

    <div v-if="combat.result" class="total">
      <div class="tline">
        <span class="label">Military against Defense</span>
        <b class="big kc">{{ combat.result.attack }}</b>
        <span class="need">/ {{ combat.result.defense }}</span>
        <span class="mark" :class="combat.result.winner === combat.attacker ? 'ok' : 'bad'">{{ combat.result.winner === combat.attacker ? '✓' : '✗' }}</span>
      </div>
      <div class="field-row">
        <b :class="`p-${combat.result.winner}`">{{ name(combat.result.winner) }}</b> wins by {{ combat.result.advantage }}{{ combat.result.rout ? ', a Rout' : '' }}
      </div>
    </div>

    <div v-if="combat.phase === 'commit' && myMove" class="section">
      <div class="stitle">Add</div>
      <div v-if="ui.combat.card" class="prow starter" :data-boost="ui.combat.card">
        <span class="pcard"><CardHeader :uid="ui.combat.card" /></span>
        <span class="from">{{ fromHand ? 'hand' : 'field' }}</span>
        <span class="use">
          <select v-if="fromHand" v-model="ui.combat.end" title="End"><option v-for="e in ENDS" :key="e" :value="e">{{ endText(view.cards[ui.combat.card], e) }}</option></select>
          <select v-model="ui.combat.use" title="what it gives">
            <option v-for="u in USES" :key="u" :value="u">{{ useText(view, ui.combat.card, fromHand ? ui.combat.end : undefined, u) }}</option>
          </select>
        </span>
        <span class="gives" />
        <button class="x" aria-label="drop it" @click="ui.combat.card = ''">✕</button>
      </div>
      <div v-if="ui.combat.card" class="boost" :data-boost="ui.combat.card" title="drag cubes here or onto the card: up to its Combat power, a Hidden card 1">
        <span v-for="t in tokensOn(ui.combat.card)" :key="t.goods ?? 'e'" class="bpile" title="click to take a cube back" @click.stop="takeCube(ui.combat.card)">
          <CubePile :n="t.n" :tint="tintOf(t.goods ?? ENERGY)" letter="M" />
        </span>
        <span v-if="!tokensOn(ui.combat.card).length">boost: drag cubes here</span>
      </div>
      <div v-if="immediates.length" class="field-row">
        <span class="muted">or show it for</span>
        <button v-for="x in immediates" :key="x.tech" title="show the card: it Depletes" @click="useImmediate(x)">{{ x.tech }}</button>
      </div>
      <div class="field-row">
        <button title="Ctrl-P" @click="act({ type: 'combatPass' })">Pass</button>
        <button @click="act({ type: 'combatRetreat' })">Retreat</button>
      </div>
    </div>

    <div class="footer">
      <span class="status">
        <span v-if="cubes.error" class="why"><span class="bad">✗</span> {{ cubes.error }}</span>
        <span v-else-if="status" class="why">{{ status }}</span>
        <span v-else class="why"><span class="ok">✓</span> ready</span>
      </span>
      <button v-if="combat.phase !== 'commit' && myMove && choice" title="the strongest first" @click="choose(choice.cards)">Default</button>
      <button v-if="go" class="perform" :disabled="go.disabled" :title="go.title" @click="go.run">{{ go.label }}</button>
    </div>
  </div>
</template>

<style scoped src="./glass.css"></style>

<style scoped>
.panel.glass.combat { border-color: var(--M, #ff7f79); }
.head .route:last-child { padding-right: 12px; }
.route .place { font-family: var(--head); font-weight: 700; font-size: 15px; color: var(--fg); }
/* the two sides, a column each: a card's header, how it joins under it */
.sides { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.side { display: flex; flex-direction: column; gap: 3px; min-width: 0; }
.side .stitle { padding: 0 0 2px; }
.entry { display: flex; flex-direction: column; align-items: flex-start; gap: 1px; padding: 3px 5px; border-radius: 6px; background: var(--row-b); }
.entry.ancient { flex-direction: row; align-items: baseline; gap: 5px; font-family: var(--head); font-size: 15px; }
.entry.ancient b { font-size: 21px; }
.how { font-size: 12.5px; color: var(--dim); }
.boost { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; min-height: 26px; margin: 0 5px; padding: 2px 6px; border: 1px dashed var(--ctl-line); border-radius: 6px; color: var(--dim); font-size: 13px; }
.bpile { cursor: pointer; font-size: 20px; }
</style>
