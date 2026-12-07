<script setup lang="ts">
// The Opening of one seat, see rules/Opening.md: a named one, the random deal or custom piles.
// The editor stays closed until asked, so a hot-seat rival doesn't see the stack.
// In the look of the Action panel whatever the skin, see Lobby.vue: a card shows its badge,
// components/MiniBadge.vue, a pile is a dark cell. The slot goes first in the top row: the seat's name.
import { cardDef, cardName, fullName, openingHeroes } from '@8bitgalaxy/engine';
import { computed, ref, watch } from 'vue';
import MiniBadge from './MiniBadge.vue';
import { CUSTOM, moveCard, NAMES, namedChoice, openingError, type OpeningChoice, RANDOM, randomChoice, saveChoice, toCustom, withHeroes } from '../opening';

/** the seat the choice is kept for in this browser, see loadChoice */
const props = defineProps<{ seat: string }>();
const choice = defineModel<OpeningChoice>({ required: true });
watch(choice, (c) => saveChoice(props.seat, c), { deep: true });

const open = ref(false);
/** the card picked to move, with its row */
const picked = ref<{ row: Row; card: string } | null>(null);
type Row = 'factory' | 'laboratory';
const ROWS: { row: Row; mark: string; title: string }[] = [
  { row: 'factory', mark: 'Fac', title: 'Factory: the cards without Prerequisites' },
  { row: 'laboratory', mark: 'Lab', title: 'Laboratory: the cards with Prerequisites' },
];
const HEROES = openingHeroes();
const error = computed(() => openingError(choice.value));
const klass = (def: string) => cardDef(def).strong.klass;

function pick(kind: string) {
  picked.value = null;
  if (kind === RANDOM) choice.value = randomChoice([...choice.value.heroes]);
  else if (kind === CUSTOM) choice.value = toCustom(choice.value);
  else choice.value = namedChoice(kind);
}

/** One of the two Heroes changed: the other stays */
function setHero(i: number, hero: string) {
  const heroes = [...choice.value.heroes];
  heroes[i] = hero;
  choice.value = withHeroes(choice.value, heroes);
}

/** A first click picks a card, a second one puts it above the clicked card of the same row */
function clickCard(row: Row, pile: number, card: string) {
  const p = picked.value;
  if (!p || p.row !== row || p.card === card) {
    picked.value = p?.card === card ? null : { row, card };
    return;
  }
  choice.value = moveCard(toCustom(choice.value), row, p.card, pile, card);
  picked.value = null;
}

function toTop(row: Row, pile: number) {
  const p = picked.value;
  if (!p || p.row !== row) return;
  choice.value = moveCard(toCustom(choice.value), row, p.card, pile, null);
  picked.value = null;
}
</script>

<template>
  <div class="opening">
    <div class="row">
      <slot />
      <span class="label">Opening</span>
      <select :value="choice.kind" @change="pick(($event.target as HTMLSelectElement).value)">
        <option v-for="n in NAMES" :key="n" :value="n">{{ n }}</option>
        <option :value="RANDOM">{{ RANDOM }}</option>
        <option :value="CUSTOM">custom</option>
      </select>
      <button v-if="!open" @click="open = true">edit…</button>
      <button v-else class="on" @click="(open = false), (picked = null)">done</button>
    </div>
    <div v-if="open" class="editor">
      <div class="row">
        Heroes
        <select v-for="(h, i) in choice.heroes" :key="i" :value="h" @change="setHero(i, ($event.target as HTMLSelectElement).value)">
          <option v-for="x in HEROES" :key="x" :value="x" :disabled="x !== h && choice.heroes.includes(x)">{{ cardName(x) }}</option>
        </select>
        <span class="hint">start in the Reserve, the other two in the Factory</span>
      </div>
      <template v-if="choice.kind !== RANDOM">
        <p class="hint">Piles top first: click a card, then a card to put it above, or a pile's ▲ to put it on top.</p>
        <div v-for="r in ROWS" :key="r.row" class="piles" :title="r.title">
          <div v-for="(p, i) in choice[r.row]" :key="i" class="pile">
            <button class="top" :class="{ on: picked?.row === r.row }" @click="toTop(r.row, i)">{{ r.mark }}{{ i + 1 }} ▲</button>
            <span
              v-for="c in [...p].reverse()"
              :key="c"
              class="chip"
              :class="[`k-${klass(c)}`, { picked: picked?.card === c }]"
              :title="fullName(c)"
              @click="clickCard(r.row, i, c)"
              ><MiniBadge :def="c" />{{ cardName(c) }}</span
            >
          </div>
        </div>
      </template>
      <div v-else class="row">
        <span class="hint">The piles are shuffled and dealt at the start.</span>
        <button @click="pick(CUSTOM)">stack them</button>
      </div>
    </div>
    <div v-if="error" class="error">{{ error }}</div>
  </div>
</template>

<style scoped>
/* as ActionPanel.vue: the controls come from Lobby.vue, a pile a dark cell, a card its badge and name */
.opening { display: flex; flex-direction: column; gap: 6px; }
.row { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.label { font-size: 13px; color: var(--dim); }
.hint { margin: 0; font-size: 12.5px; color: var(--dim); }
.editor { display: flex; flex-direction: column; gap: 6px; padding-top: 7px; border-top: 1px solid var(--rule); }
.piles { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; }
.pile { display: flex; flex-direction: column; gap: 3px; min-width: 0; padding: 4px; border-radius: 9px; background: rgba(0, 0, 0, 0.28); border: 1px solid var(--rule); }
.opening button.top { font-size: 13px; padding: 1px 4px; }
.chip {
  display: flex; align-items: center; gap: 3px; padding: 2px 3px 2px 2px; border-radius: 6px; overflow: hidden; white-space: nowrap; cursor: pointer;
  background: var(--ctl); border: 1px solid var(--ctl-line);
  font-family: var(--head); font-weight: 700; font-size: 13px; line-height: 1;
}
.chip :deep(.mini) { height: 18px; flex: none; }
.chip:hover { border-color: #7083ad; }
.chip.picked { border-color: #fff; background: rgba(255, 255, 255, 0.2); box-shadow: 0 0 0 1px #fff; }
.error { font-size: 13px; color: #ff6a4d; }
</style>
