<script setup lang="ts">
import { type Ability, type CardDef, type EndName, isSocialType, type Klass } from '@8bitgalaxy/engine';
import { cardWord } from '../format';
import { KLASS_NAMES, M, SPEC_FONT, SPEC_WIDTH, typeImage } from './legacy';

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
}>();

/** SpecDrawer.decorate: a one letter plusable value gets a plus */
const plus = (v: string) => (v.length === 1 ? `+${v}` : v);
const words = (list: Ability[], klass: Klass) => list.map((a) => cardWord(a, klass)).join(' ');
/** each Ability apart: Energy has no Class, it prints neutral, not in its End's color */
const pieces = (list: Ability[], klass: Klass, decorate = (v: string) => v) =>
  list.map((a, i) => ({
    text: (i ? ' ' : '') + (list.length === 1 ? decorate(cardWord(a, klass)) : cardWord(a, klass)),
    cls: a.kind === 'plus' && a.what === 'energy' ? 'None' : undefined,
    tech: a.kind === 'tech' ? a.tech : undefined,
  }));
/** as in the Deck viewer: a combined Ability is smaller to stay on the card, the font is 1em a letter */
function fit(text: string, spec: 'Power' | 'Cooperation') {
  const shape = props.unit ? 'Unit' : 'Structure';
  const width = SPEC_WIDTH[shape];
  return text.length * SPEC_FONT[spec][shape] > width ? { fontSize: `${Math.floor(width / text.length)}px` } : undefined;
}

const ENDS: { end: EndName; specs: string }[] = [
  { end: 'strong', specs: 'Normal' },
  { end: 'weak', specs: 'Alternative' },
];
const noted = (end: EndName) => props.show && end === props.up;

/** ShowDrawer.drawNote: a black note and a white one over it, shifted by a pixel */
function note(text: string, d: number, at: { x: number; y: number } | null) {
  const h = Math.abs(d);
  const line = { left: `${((d - 2) / 4) * M}px`, top: `${-d * M}px`, width: `${3 * M}px`, height: `${h * M}px` };
  const label = { left: `${((h + 2) / 4) * M}px`, top: `${(-d - 1) * M}px` };
  const pos = at ? { left: `${at.x * M}px`, top: `${at.y * M}px` } : { right: '0px', top: '0px' };
  const inv = at ? { left: `${at.x * M}px`, right: '-1px', top: `${(at.y - 1 / 50) * M}px` } : { right: '-1px', top: '-1px' };
  return [
    { cls: 'Note', pos, line, label, text },
    { cls: 'Inverted Note', pos: inv, line, label, text },
  ];
}

const NOTES = {
  Level: [...note('Level', 3.5, { x: 35 / 50, y: 10 / 50 }), ...note('Class', 2.6, { x: 60 / 50, y: 5 / 50 })],
  Extracost: note('Extracost', 2.1, { x: 55 / 50, y: 19 / 50 }),
  Type: note('Type', 2.0, { x: 2.1, y: 1 }),
  Primary: note('Primary', 0.1, null),
  Secondary: note('Secondary', 0.1, null),
};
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
    <div class="Image">
      <div class="Klass lni">
        <span v-if="def" style="display: contents" v-html="typeImage(def)" />
        <template v-if="show">
          <div v-for="(n, i) in NOTES.Type" :key="i" :class="n.cls" :style="n.pos"><div class="Line" :style="n.line" /><div class="Text" :style="n.label">{{ n.text }}</div></div>
        </template>
      </div>
    </div>
    <div class="Name"><div class="Value">{{ def?.id ?? 'Name' }}</div></div>
    <template v-if="def">
      <div v-for="{ end, specs } in ENDS" :key="end" class="Specs" :class="specs">
        <div class="Spec Level">
          <div class="Value" :class="KLASS_NAMES[def[end].klass]">
            {{ def[end].level }}
            <template v-if="noted(end)">
              <div v-for="(n, i) in NOTES.Level" :key="i" :class="n.cls" :style="n.pos"><div class="Line" :style="n.line" /><div class="Text" :style="n.label">{{ n.text }}</div></div>
            </template>
          </div>
        </div>
        <div v-if="def[end].extraCost" class="Spec Extracost">
          <div class="Value None">
            {{ def[end].extraCost > 0 ? plus(`${def[end].extraCost}`) : def[end].extraCost }}
            <template v-if="noted(end)">
              <div v-for="(n, i) in NOTES.Extracost" :key="i" :class="n.cls" :style="n.pos"><div class="Line" :style="n.line" /><div class="Text" :style="n.label">{{ n.text }}</div></div>
            </template>
          </div>
        </div>
        <div v-if="def[end].primary.length" class="Spec Power">
          <div class="Value" :class="KLASS_NAMES[def[end].klass]" :style="fit(words(def[end].primary, def[end].klass), 'Power')">
            <span v-for="(w, i) in pieces(def[end].primary, def[end].klass)" :key="i" :class="w.cls" :data-tech="w.tech">{{ w.text }}</span>
            <template v-if="noted(end)">
              <div v-for="(n, i) in NOTES.Primary" :key="i" :class="n.cls" :style="n.pos"><div class="Line" :style="n.line" /><div class="Text" :style="n.label">{{ n.text }}</div></div>
            </template>
          </div>
        </div>
        <div v-if="def[end].secondary.length" class="Spec Cooperation">
          <div class="Value" :class="KLASS_NAMES[def[end].klass]" :style="fit(plus(words(def[end].secondary, def[end].klass)), 'Cooperation')">
            <span v-for="(w, i) in pieces(def[end].secondary, def[end].klass, plus)" :key="i" :class="w.cls" :data-tech="w.tech">{{ w.text }}</span>
            <template v-if="noted(end)">
              <div v-for="(n, i) in NOTES.Secondary" :key="i" :class="n.cls" :style="n.pos"><div class="Line" :style="n.line" /><div class="Text" :style="n.label">{{ n.text }}</div></div>
            </template>
          </div>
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
