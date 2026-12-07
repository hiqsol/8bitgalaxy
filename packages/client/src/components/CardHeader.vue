<script setup lang="ts">
import { type Ability, cardDef, type EndName, isSocialType, isStructureType, isUnknown, type Klass, scenario } from '@8bitgalaxy/engine';
import { computed } from 'vue';
import { cardWord, isClassless, isSpent, plusIcon } from '../format';
import { game } from '../session';
import { BADGE_H, BADGE_W, maskId, SHAPE_TRANSFORM, shapeOf } from '../skin/shapes';
import { handEnd, inMyHand, rotateHand, ui } from '../ui';
import AmountIcon from './AmountIcon.vue';
import CardCubes from './CardCubes.vue';
import ClassSymbol from './ClassSymbol.vue';

// A card as the action panel shows it: the two upper lines of its badge skin face, the badge with
// L+X, Class, Type and Origin, the Primary, the Secondary, of the End up; the boost cubes on it.
// Laid out in card pixels as skin/badge.css, scaled down. A shift-click turns a Hand card.
const props = defineProps<{
  uid: string;
  /** the End shown, else the End up: a Hand card's as turned */
  end?: EndName;
  /** no cubes: a pile card */
  bare?: boolean;
}>();

const view = computed(() => game.view!);
const card = computed(() => view.value.cards[props.uid]);
const def = computed(() => (card.value && !isUnknown(card.value.def) ? cardDef(card.value.def) : null));
const up = computed<EndName>(() => props.end ?? (inMyHand(props.uid) ? handEnd(props.uid) : (card.value?.end ?? 'strong')));
const side = computed(() => def.value?.[up.value]);
const structure = computed(() => (def.value ? isStructureType(def.value.type) : card.value?.def === '?Structure'));
const alien = computed(() => card.value && card.value.owner !== scenario.GALAXY && view.value.players.find((p) => p.id === card.value.owner)?.faction === 'Alien');
const shape = computed(() => (def.value ? shapeOf(def.value) : null));
const tone = computed(() => (!def.value ? '' : def.value.type === 'Hyperstructure' ? 'both' : isSocialType(def.value.type) ? 'social' : 'industrial'));
const mask = maskId();

/** as PPFace: a Power or a Plus of Power gets its Class symbol, a one letter Secondary a plus, a given Power a plus */
const isClassPower = (a: Ability) => a.kind === 'power' || (a.kind === 'plus' && a.what === 'power');
function words(list: Ability[], klass: Klass, secondary: boolean) {
  const givesPlus = !secondary && list.length === 1 && list[0].kind === 'power' && list[0].base > 0 && !list[0].field;
  return list.map((a, i) => {
    let text = cardWord(a, klass);
    if (list.length === 1 && secondary && text.length === 1) text = `+${text}`;
    if (givesPlus) text = `+${text}`;
    // a Plus with an icon prints its number and the icon, as PPFace in the badge skin
    const icon = plusIcon(a);
    if (icon) text = icon.number;
    const sym = isClassPower(a) ? klass : undefined;
    return { text: (i ? ' ' : '') + text, sym, icon: icon?.icon, classless: isClassless(a), spent: isSpent(a), letters: text.length + (sym || icon ? 2 : 0) };
  });
}
const primary = computed(() => (side.value ? words(side.value.primary, side.value.klass, false) : []));
const secondary = computed(() => (side.value ? words(side.value.secondary, side.value.klass, true) : []));
/** the third row, under the Secondary in its size, see [[TertiaryAbility]] */
const tertiary = computed(() => (side.value?.tertiary ? words(side.value.tertiary, side.value.klass, true) : []));
/** the font size that fits the room, skin/badge.css: a letter of the narrow font is 0.46 of its size */
const fit = (letters: number, room: number, max: number) => `${Math.min(max, room / (Math.max(letters, 1) * 0.46))}px`;
const primarySize = computed(() => fit(primary.value.reduce((n, w) => n + w.letters, 0), structure.value ? 232 : 132, 60));
const secondarySize = computed(() => fit(Math.max(0, ...[...secondary.value, ...tertiary.value].map((w) => w.letters)), structure.value ? 280 : 180, 52));

function onClick(e: MouseEvent) {
  if (!e.shiftKey) return;
  e.stopPropagation();
  rotateHand(props.uid);
}
function onEnter() {
  if (def.value) ui.inspect = props.uid;
}
function onLeave() {
  if (ui.inspect === props.uid) ui.inspect = null;
}
</script>

<template>
  <span
    class="ch"
    :class="[structure ? 'structure' : 'unit', { alien, weak: up === 'weak', unknown: !def, turnable: inMyHand(uid) }]"
    :title="inMyHand(uid) ? 'shift-click to turn it' : undefined"
    @click="onClick"
    @mousedown="$event.shiftKey && $event.preventDefault()"
    @mouseenter="onEnter"
    @mouseleave="onLeave"
  >
    <span class="in">
      <template v-if="def && side && shape">
        <svg class="badge" :viewBox="`0 0 ${BADGE_W} ${BADGE_H}`" aria-hidden="true">
          <mask :id="mask" maskUnits="userSpaceOnUse" x="0" y="0" :width="BADGE_W" :height="BADGE_H">
            <rect :width="BADGE_W" :height="BADGE_H" fill="#fff" />
            <g :transform="SHAPE_TRANSFORM">
              <path class="gap" :d="shape.outline" />
              <path v-if="shape.under" class="gap" :d="shape.under.outline" />
            </g>
          </mask>
          <mask v-if="shape.under" :id="`${mask}-under`" maskUnits="userSpaceOnUse" x="-20" y="-20" width="100" height="100">
            <rect x="-20" y="-20" width="100" height="100" fill="#fff" />
            <path class="gap" :d="shape.outline" />
          </mask>
          <path :class="`klass k${side.klass}`" :d="shape.klass" :mask="`url(#${mask})`" />
          <g :transform="SHAPE_TRANSFORM" :class="`tone ${tone}`">
            <g v-if="shape.under" :mask="`url(#${mask}-under)`">
              <path class="type" :d="shape.under.outline" />
              <path v-if="shape.under.shade" class="shade" :d="shape.under.shade" />
            </g>
            <path class="type" :d="shape.outline" />
            <path v-if="shape.shade" class="shade" :d="shape.shade" />
            <path v-if="shape.lines" class="lines" :d="shape.lines" />
          </g>
        </svg>
        <span class="lxp">
          <span class="level">{{ side.level }}</span>
          <span v-if="side.extraCost" class="price"><span>{{ side.extraCost > 0 ? '+' : '−' }}</span><span>{{ Math.abs(side.extraCost) }}</span></span>
        </span>
        <span v-if="primary.length" class="primary" :class="`t${side.klass}`" :style="{ fontSize: primarySize }">
          <span v-for="(w, i) in primary" :key="i" :class="{ classless: w.classless, spent: w.spent }">{{ w.text }}<ClassSymbol v-if="w.sym" :klass="w.sym" /><AmountIcon v-if="w.icon" :name="w.icon" /></span>
        </span>
        <span v-if="secondary.length || tertiary.length" class="secondary" :class="`t${side.klass}`" :style="{ fontSize: secondarySize }">
          <span v-for="(w, i) in secondary" :key="i" :class="{ classless: w.classless, spent: w.spent }">{{ w.text }}<ClassSymbol v-if="w.sym" :klass="w.sym" /><AmountIcon v-if="w.icon" :name="w.icon" /></span>
          <span v-if="tertiary.length" class="tertiary">
            <span v-for="(w, i) in tertiary" :key="i" :class="{ classless: w.classless, spent: w.spent }">{{ w.text }}<ClassSymbol v-if="w.sym" :klass="w.sym" /><AmountIcon v-if="w.icon" :name="w.icon" /></span>
          </span>
        </span>
      </template>
      <span v-else class="hidden-card">hidden {{ structure ? 'Structure' : 'Unit' }}</span>
      <CardCubes v-if="!bare" :uid="uid" class="cubes" />
    </span>
  </span>
</template>

<style scoped>
/* card pixels: a Unit is 250 wide, a Structure 350, the header the upper 112 of the card */
.ch {
  --z: 0.34;
  position: relative; display: inline-block; flex: none; vertical-align: middle;
  width: calc(250px * var(--z)); height: calc(112px * var(--z));
  background: #fff; border-radius: calc(20px * var(--z)) calc(20px * var(--z)) 2px 2px; overflow: hidden;
  box-shadow: 0 0 0 1px #000, 0 1px 4px rgba(0, 0, 0, 0.4);
  --ink: #111;
  --class-m: #ff6f69; --class-c: #43cc77; --class-p: #ffc62e; --class-s: #6e9bff;
  --text-m: #d3222a; --text-c: #12873d; --text-p: #c96f00; --text-s: #1e4fc8;
  --tone-industrial: #ffe03d; --tone-social: #86eb92; --tone-both: #c9a3ff;
  --tone-industrial-2: #d9a400; --tone-social-2: #22a83a; --tone-both-2: #8046e8;
}
.ch.structure { width: calc(350px * var(--z)); }
/* the Alien deck on black, as skin/badge.css */
.ch.alien {
  background: #000; box-shadow: 0 0 0 1px #555, 0 1px 4px rgba(0, 0, 0, 0.4); --ink: #fff;
  --text-m: #ff6f69; --text-c: #5be08e; --text-p: #ffc62e; --text-s: #86abff;
  --tone-industrial: #6e5200; --tone-social: #0a5e26; --tone-both: #4b1c9e;
  --tone-industrial-2: #d1a100; --tone-social-2: #1db84f; --tone-both-2: #9257ff;
}
.ch.unknown { background: var(--hidden, #2c3147); }
.ch.turnable { cursor: pointer; }
.ch:hover { box-shadow: 0 0 0 1px #000, 0 0 0 3px rgba(255, 255, 255, 0.55); }
.in { position: absolute; left: 0; top: 0; width: 250px; height: 112px; transform: scale(var(--z)); transform-origin: 0 0; font-family: 'Barlow Condensed', 'Arial Narrow', sans-serif; line-height: 1; }
.structure .in { width: 350px; }
.badge { position: absolute; left: 0; top: 0; width: 106px; height: 60px; overflow: visible; }
.gap { fill: #000; stroke: #000; stroke-width: 15px; stroke-linejoin: round; }
.klass.kM { fill: var(--class-m); } .klass.kC { fill: var(--class-c); } .klass.kP { fill: var(--class-p); } .klass.kS { fill: var(--class-s); }
.tone.industrial { --tone: var(--tone-industrial); --tone-2: var(--tone-industrial-2); }
.tone.social { --tone: var(--tone-social); --tone-2: var(--tone-social-2); }
.tone.both { --tone: var(--tone-both); --tone-2: var(--tone-both-2); }
.type { fill: var(--tone); }
.shade { fill: var(--tone-2); fill-rule: evenodd; }
.lines { fill: none; stroke: var(--tone-2); stroke-width: 2.5px; stroke-linecap: round; stroke-linejoin: round; }
.lxp { position: absolute; left: 10px; top: -2px; height: 60px; display: flex; align-items: baseline; gap: 7px; font-weight: 800; line-height: 60px; white-space: nowrap; color: var(--ink); }
.level { font-size: 56px; }
/* the Weak End's L + X in outline, as skin/badge.css */
.weak .lxp { color: transparent; -webkit-text-stroke: 3px var(--ink); }
.price { display: flex; align-items: baseline; gap: 7px; font-size: 48px; }
.price > :first-child { font-size: 60px; line-height: 0; }
.primary { position: absolute; right: 10px; top: 0; line-height: 62px; font-weight: 700; white-space: nowrap; }
.secondary { position: absolute; right: 10px; top: 62px; width: 180px; text-align: right; font-weight: 700; line-height: 0.9; }
.structure .secondary { width: 280px; }
.tertiary { display: block; }
.tM { color: var(--text-m); } .tC { color: var(--text-c); } .tP { color: var(--text-p); } .tS { color: var(--text-s); }
.classless { color: var(--ink); }
.spent { color: #999; }
.hidden-card { position: absolute; inset: 0; display: grid; place-items: center; font-size: 40px; font-weight: 700; color: #aab; }
/* the boost on the second line under the badge: on the top line it would cover the Primary */
.cubes { left: 10px; top: 60px; height: 52px; align-items: center; font-size: 46px; }
.cubes :deep(.num) { font-family: 'Barlow Condensed', 'Arial Narrow', sans-serif; font-weight: 800; font-size: 1.15em; -webkit-text-stroke: 0.04em #111; paint-order: stroke fill; }
</style>
