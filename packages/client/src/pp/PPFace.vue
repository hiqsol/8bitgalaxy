<script setup lang="ts">
import { type Ability, type CardDef, type EndName, isSocialType, type Klass } from '@8bitgalaxy/engine';
import { cardWord, isClassless, isSpent, plusIcon, powerClass, splitWord } from '../format';
import AmountIcon from '../components/AmountIcon.vue';
import { computed } from 'vue';
import { BADGE_H, BADGE_W, maskId, SHAPE_TRANSFORM, shapeOf } from '../skin/shapes';
import { CLASS_SYMBOLS, symbolBox } from '../skin/symbols';
import { KLASS_NAMES, M } from './legacy';

// The legacy Card as CardDrawer, SpecsDrawer and SpecDrawer draw it, the legacy CSS styles it:
// the Normal Specs are the strong End, the Alternative the weak one, Altered is the weak End up.
// Only what is printed: the board (PPCard) and the Deck viewer both draw a card with it.
const props = defineProps<{
  /** null: a card whose face nobody sees */
  def: CardDef | null;
  /** the legacy race class: Human on white, Alien on black, Galaxy for a card of no Faction */
  race?: string;
  unit: boolean;
  turned?: boolean;
  altered?: boolean;
  /** the copy in the Show box: the notes go to the End up */
  show?: boolean;
  up?: EndName;
  /** what the Strong End's Ability does, under it after its Type: an Event's effect, an Objective's task, a Monolith's Ability */
  text?: { type: string; text: string };
}>();

/** SpecDrawer.decorate: a one letter plusable value gets a plus */
const plus = (v: string) => (v.length === 1 ? `+${v}` : v);
/** a Power of the End's Class: its Class symbol prints after the number */
const isClassPower = (a: Ability) => a.kind === 'plus' && a.what === 'power';
/** the symbol's width in letters of the font, for its fit */
const SYMBOL_LETTERS = 2;
/** each Ability apart: a Plus of no Class prints in black, not in its End's color */
function pieces(list: Ability[], klass: Klass, decorate = (v: string) => v) {
  return list.map((a, i) => {
    const word = list.length === 1 ? decorate(cardWord(a, klass)) : cardWord(a, klass);
    const sym = isClassPower(a) ? (powerClass(a) ?? klass) : undefined;
    // a Plus with an icon prints its number and the icon
    const icon = plusIcon(a);
    // a Galaxy card's long name of two words: two lines in a smaller font, skin/badge.css
    const split = props.race === 'Galaxy' ? splitWord(a, klass) : undefined;
    return {
      text: (i ? ' ' : '') + (icon ? icon.number : word),
      icon: icon?.icon,
      /** the width in letters of the font */
      letters: (i ? 1 : 0) + (icon ? icon.number.length + SYMBOL_LETTERS : split ? Math.max(...split.map((w) => w.length)) : word.length + (sym ? SYMBOL_LETTERS : 0)),
      split,
      sym,
      // a spent Technology prints grey, see [[PlusHero]] 4
      // a Power of another Class prints in that Class's color, see [[Plus]] 3.1
      cls: isSpent(a) ? 'Spent' : isClassless(a) ? 'Classless' : powerClass(a) ? KLASS_NAMES[powerClass(a)!] : undefined,
      tech: a.kind === 'tech' ? a.tech : undefined,
    };
  });
}
/**
 * The text's width in letters, skin/badge.css sizes the font by it: --ems of the line, --ems-word of its
 * longest word, a Secondary of several words wraps. `lead`: letters before the pieces; `below`: the
 * Tertiary, a line of its own below the Secondary, in its size
 */
function fit(list: ReturnType<typeof pieces>, lead = 0, below: ReturnType<typeof pieces> = []) {
  const rows = [list, below].filter((r) => r.length);
  return {
    '--ems': `${lead + Math.max(...rows.map((r) => r.reduce((n, w) => n + w.letters, 0)))}`,
    '--ems-word': `${Math.max(...rows.flatMap((r) => r.map((w, i) => w.letters - (i ? 1 : 0))))}`,
  };
}
/**
 * The text under the Strong End's Ability: the largest font, 13 to 28 px, its lines fit the box down to the Weak
 * End's band, the narrow font about half a letter wide per px
 */
function textStyle(text: string) {
  const unit = props.unit;
  const width = (unit ? 250 : 350) - 64;
  const height = (unit ? 350 : 250) - 66 - 64;
  let size = 28;
  for (; size > 13; size--) {
    const perLine = Math.floor(width / (size * 0.44));
    const lines = Math.ceil(text.length / perLine);
    if (lines * size * 1.08 <= height) break;
  }
  return { fontSize: `${size}px`, '--text-h': `${height}px` };
}
/** a Class symbol in em of its text: its ink as high as the digits, on them */
function symbolStyle(klass: Klass) {
  const { size, lift } = symbolBox(klass);
  return { width: `${size}em`, height: `${size}em`, verticalAlign: `${lift}em` };
}

/** A Power alone as the Primary prints its plus apart, `+2` */
const givesPlus = (list: Ability[]) => list.length === 1 && isClassPower(list[0]);
/** the Primary's pieces, without the plus givesPlus prints apart */
const primaryPieces = (end: EndName) => {
  const list = props.def![end].primary;
  return pieces(list, props.def![end].klass, givesPlus(list) ? (v) => v.replace(/^\+/, '') : undefined);
};

/** the corner badge and the watermark */
const shape = computed(() => (props.def ? shapeOf(props.def) : null));
/** the masks that cut the gap between the Class color and the Type shape, one per End */
const uid = maskId();

const ENDS: { end: EndName; specs: string }[] = [
  { end: 'strong', specs: 'Normal' },
  { end: 'weak', specs: 'Alternative' },
];
const noted = (end: EndName) => props.show && end === props.up;

/** ShowDrawer.drawNote: a black note at the right edge and a white one over it, shifted by a pixel */
const D = 0.1;
const LINE = { left: `${((D - 2) / 4) * M}px`, top: `${-D * M}px`, width: `${3 * M}px`, height: `${D * M}px` };
const LABEL = { left: `${((D + 2) / 4) * M}px`, top: `${(-D - 1) * M}px` };
const NOTES = [
  { cls: 'Note', pos: { right: '0px', top: '0px' } },
  { cls: 'Inverted Note', pos: { right: '-1px', top: '-1px' } },
];
</script>

<template>
  <div
    class="Card"
    :class="[
      { Turned: turned, Altered: altered },
      def?.type,
      unit ? 'Unit' : 'Structure',
      def ? (isSocialType(def.type) ? 'Social' : 'Industrial') : '',
      race,
    ]"
  >
    <span class="Back1" />
    <span class="Back2" />
    <svg v-if="shape" class="Watermark" viewBox="0 0 60 60" aria-hidden="true">
      <template v-if="shape.under">
        <path :d="shape.under.outline" />
        <path v-if="shape.under.shade" class="Badge-shade" :d="shape.under.shade" />
      </template>
      <path :d="shape.outline" />
      <path v-if="shape.shade" class="Badge-shade" :d="shape.shade" />
      <path v-if="shape.lines" class="Badge-lines" :d="shape.lines" />
    </svg>
    <template v-if="def">
      <div v-for="{ end, specs } in ENDS" :key="end" class="Specs" :class="specs">
        <div v-if="shape" class="Badge">
          <svg :viewBox="`0 0 ${BADGE_W} ${BADGE_H}`" aria-hidden="true">
            <mask :id="`${uid}-${end}`" maskUnits="userSpaceOnUse" x="0" y="0" :width="BADGE_W" :height="BADGE_H">
              <rect :width="BADGE_W" :height="BADGE_H" fill="#fff" />
              <g :transform="SHAPE_TRANSFORM">
                <path class="Badge-gap" :d="shape.outline" fill="#000" stroke="#000" />
                <path v-if="shape.under" class="Badge-gap" :d="shape.under.outline" fill="#000" stroke="#000" />
              </g>
            </mask>
            <!-- the part under the outline loses the gap where the outline crosses it -->
            <mask v-if="shape.under" :id="`${uid}-${end}-under`" maskUnits="userSpaceOnUse" x="-20" y="-20" width="100" height="100">
              <rect x="-20" y="-20" width="100" height="100" fill="#fff" />
              <path class="Badge-gap" :d="shape.outline" fill="#000" stroke="#000" />
            </mask>
            <path class="Badge-klass" :class="KLASS_NAMES[def[end].klass]" :d="shape.klass" :mask="`url(#${uid}-${end})`" />
            <g :transform="SHAPE_TRANSFORM">
              <g v-if="shape.under" :mask="`url(#${uid}-${end}-under)`">
                <path class="Badge-type" :d="shape.under.outline" />
                <path v-if="shape.under.shade" class="Badge-shade" :d="shape.under.shade" />
              </g>
              <path class="Badge-type" :d="shape.outline" />
              <path v-if="shape.shade" class="Badge-shade" :d="shape.shade" />
              <path v-if="shape.lines" class="Badge-lines" :d="shape.lines" />
            </g>
          </svg>
          <div class="Badge-lxp">
            <span class="Badge-level">{{ def[end].level }}</span>
            <span v-if="def[end].extraCost" class="Badge-price"><span>{{ def[end].extraCost > 0 ? '+' : '−' }}</span><span>{{ Math.abs(def[end].extraCost) }}</span></span>
          </div>
        </div>
        <div v-if="def[end].primary.length" class="Spec Power">
          <div class="Value" :class="KLASS_NAMES[def[end].klass]" :style="fit(primaryPieces(end), givesPlus(def[end].primary) ? 1 : 0)">
            <span v-if="givesPlus(def[end].primary)" class="Badge-plus">+</span>
            <span v-for="(w, i) in primaryPieces(end)" :key="i" :class="w.cls" :data-tech="w.tech"><template v-if="w.split">{{ i ? ' ' : '' }}<span class="Split"><span>{{ w.split[0] }}</span><span>{{ w.split[1] }}</span></span></template><template v-else>{{ w.text }}</template><svg v-if="w.sym" class="Badge-sym" viewBox="0 0 60 60" :style="symbolStyle(w.sym)" aria-hidden="true"><path :d="CLASS_SYMBOLS[w.sym].fill" :fill-rule="CLASS_SYMBOLS[w.sym].evenodd ? 'evenodd' : 'nonzero'" /><path v-if="CLASS_SYMBOLS[w.sym].stroke" class="Badge-sym-line" :d="CLASS_SYMBOLS[w.sym].stroke" :stroke-width="CLASS_SYMBOLS[w.sym].width" /></svg><AmountIcon v-if="w.icon" :name="w.icon" /></span>
            <template v-if="noted(end)">
              <div v-for="(n, i) in NOTES" :key="i" :class="n.cls" :style="n.pos"><div class="Line" :style="LINE" /><div class="Text" :style="LABEL">Primary</div></div>
            </template>
          </div>
        </div>
        <div v-if="def[end].secondary.length || def[end].tertiary?.length" class="Spec Cooperation">
          <div class="Value" :class="KLASS_NAMES[def[end].klass]" :style="fit(pieces(def[end].secondary, def[end].klass, plus), 0, pieces(def[end].tertiary ?? [], def[end].klass, plus))">
            <span v-for="(w, i) in pieces(def[end].secondary, def[end].klass, plus)" :key="i" :class="w.cls" :data-tech="w.tech"><template v-if="w.split">{{ i ? ' ' : '' }}<span class="Split"><span>{{ w.split[0] }}</span><span>{{ w.split[1] }}</span></span></template><template v-else>{{ w.text }}</template><svg v-if="w.sym" class="Badge-sym" viewBox="0 0 60 60" :style="symbolStyle(w.sym)" aria-hidden="true"><path :d="CLASS_SYMBOLS[w.sym].fill" :fill-rule="CLASS_SYMBOLS[w.sym].evenodd ? 'evenodd' : 'nonzero'" /><path v-if="CLASS_SYMBOLS[w.sym].stroke" class="Badge-sym-line" :d="CLASS_SYMBOLS[w.sym].stroke" :stroke-width="CLASS_SYMBOLS[w.sym].width" /></svg><AmountIcon v-if="w.icon" :name="w.icon" /></span>
            <!-- the Tertiary: a third row, under the Secondary, see [[TertiaryAbility]] -->
            <div v-if="def[end].tertiary?.length" class="Tertiary">
              <span v-for="(w, i) in pieces(def[end].tertiary, def[end].klass, plus)" :key="i" :class="w.cls" :data-tech="w.tech"><template v-if="w.split">{{ i ? ' ' : '' }}<span class="Split"><span>{{ w.split[0] }}</span><span>{{ w.split[1] }}</span></span></template><template v-else>{{ w.text }}</template><svg v-if="w.sym" class="Badge-sym" viewBox="0 0 60 60" :style="symbolStyle(w.sym)" aria-hidden="true"><path :d="CLASS_SYMBOLS[w.sym].fill" :fill-rule="CLASS_SYMBOLS[w.sym].evenodd ? 'evenodd' : 'nonzero'" /><path v-if="CLASS_SYMBOLS[w.sym].stroke" class="Badge-sym-line" :d="CLASS_SYMBOLS[w.sym].stroke" :stroke-width="CLASS_SYMBOLS[w.sym].width" /></svg><AmountIcon v-if="w.icon" :name="w.icon" /></span>
            </div>
            <template v-if="noted(end)">
              <div v-for="(n, i) in NOTES" :key="i" :class="n.cls" :style="n.pos"><div class="Line" :style="LINE" /><div class="Text" :style="LABEL">Secondary</div></div>
            </template>
          </div>
        </div>
        <div v-if="text && end === 'strong'" class="Spec Text">
          <div class="Value" :style="textStyle(`${text.type}: ${text.text}`)"><span><b>{{ text.type }}:</b> {{ text.text }}</span></div>
        </div>
        <template v-if="end === 'strong'">
          <div v-for="(p, i) in def.prerequisites.slice(0, 3)" :key="i" class="Spec" :class="`Require${i + 1}`">
            <div class="Value" :class="KLASS_NAMES[p.klass]">{{ p.level }}</div>
          </div>
        </template>
      </div>
    </template>
    <slot />
  </div>
</template>
