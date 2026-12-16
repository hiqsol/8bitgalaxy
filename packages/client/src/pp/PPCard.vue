<script setup lang="ts">
import { cardDef, cardText, isStructureType, isUnknown, scenario } from '@8bitgalaxy/engine';
import { computed } from 'vue';
import { game } from '../session';
import { cardMarks, clickCard, handEnd, inMyHand, rotateHand, ui } from '../ui';
import CardCubes from '../components/CardCubes.vue';
import { grabCard } from '../drag';
import PPFace from './PPFace.vue';

// A card on the board: PPFace draws it, this places it in the game, its marks, cubes and clicks.
const props = defineProps<{
  uid: string;
  /** a pile card: clicks go to the pile */
  passive?: boolean;
  /** the copy in the Show box, with the notes */
  show?: boolean;
}>();

const view = computed(() => game.view!);
const card = computed(() => view.value.cards[props.uid]);
const def = computed(() => (card.value && !isUnknown(card.value.def) ? cardDef(card.value.def) : null));
const turned = computed(() => !props.show && (!def.value || card.value.face !== 'front'));
/** the End up: a Hand card of the seat as a shift-click turned it */
const up = computed(() => (inMyHand(props.uid) ? handEnd(props.uid) : card.value.end));
const altered = computed(() => (turned.value ? card.value.face === 'damaged' : up.value === 'weak'));
/** an Event's effect, an Objective's task, a Monolith's Ability, printed under the Strong End */
const text = computed(() => (def.value ? cardText(def.value) : undefined));
const unit = computed(() => (def.value ? !isStructureType(def.value.type) : card.value.def === '?Unit'));
/** the Faction of the owner, the Human deck on white, the Alien one on black, a World of no Faction in the Galaxy tint */
const race = computed(() =>
  card.value.owner === scenario.GALAXY ? 'Galaxy' : view.value.players.find((p) => p.id === card.value.owner)?.faction,
);

const MARKS: Record<string, string> = { starter: 'Selected', selected: 'Selected', manual: 'Selected' };
const marks = computed(() => (props.show ? [] : cardMarks(props.uid).map((m) => MARKS[m] ?? `pp-${m}`)));

function onClick(e: MouseEvent) {
  if (props.passive || props.show) return;
  e.stopPropagation();
  if (e.shiftKey && rotateHand(props.uid)) return;
  clickCard(props.uid);
}
/** a drag starts an action, see drag.ts; a pile card goes with its pile */
function onPointerDown(e: PointerEvent) {
  if (!props.passive && !props.show) grabCard(e, props.uid);
}
/** a shift-click doesn't select the text */
function onMouseDown(e: MouseEvent) {
  if (e.shiftKey && !props.passive && !props.show) e.preventDefault();
}

function onEnter() {
  if (!props.show && def.value) ui.inspect = props.uid;
}
function onLeave() {
  if (!props.show && ui.inspect === props.uid) ui.inspect = null;
}
</script>

<template>
  <PPFace
    v-if="card"
    :def="def"
    :race="race"
    :unit="unit"
    :turned="turned"
    :altered="altered"
    :show="show"
    :up="up"
    :text="text"
    :data-uid="uid"
    :class="['Alterable', marks]"
    @click="onClick"
    @mousedown="onMouseDown"
    @pointerdown="onPointerDown"
    @mouseenter="onEnter"
    @mouseleave="onLeave"
  >
    <CardCubes v-if="!show" :uid="uid" class="pp-cubes" />
  </PPFace>
</template>
