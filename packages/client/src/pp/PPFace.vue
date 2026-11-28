<script setup lang="ts">
import { type Ability, type CardDef, type EndName, isSocialType, type Klass } from '@8bitgalaxy/engine';
import { cardWord, isClassless, wordScale } from '../format';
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
/** each Ability apart: a Plus of no Class prints in black, not in its End's color; a long word is smaller */
function pieces(list: Ability[], klass: Klass, decorate = (v: string) => v) {
  return list.map((a, i) => {
    const word = list.length === 1 ? decorate(cardWord(a, klass)) : cardWord(a, klass);
    const scale = wordScale(word);
    return {
      text: (i ? ' ' : '') + word,
      /** the width in letters of the font */
      ems: (i ? 1 : 0) + word.length * scale,
      style: scale < 1 ? { fontSize: `${scale}em` } : undefined,
      cls: isClassless(a) ? 'Classless' : undefined,
      tech: a.kind === 'tech' ? a.tech : undefined,
    };
  });
}
/**
 * A longer text is smaller to stay clear of the left column, the font is 1em a letter:
 * the Level box and the Extracost after it beside the Power, the Prerequisites below the Cooperation.
 */
function fit(list: ReturnType<typeof pieces>, spec: 'Power' | 'Cooperation', end: EndName) {
  const shape = props.unit ? 'Unit' : 'Structure';
  const room = SPEC_WIDTH[shape] - (spec === 'Cooperation' ? 45 : props.def?.[end].extraCost ? 92 : 55);
  const ems = list.reduce((n, w) => n + w.ems, 0);
  return ems * SPEC_FONT[spec][shape] > room ? { fontSize: `${Math.floor(room / ems)}px` } : undefined;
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
          <div class="Value" :class="KLASS_NAMES[def[end].klass]" :style="fit(pieces(def[end].primary, def[end].klass), 'Power', end)">
            <span v-for="(w, i) in pieces(def[end].primary, def[end].klass)" :key="i" :class="w.cls" :style="w.style" :data-tech="w.tech">{{ w.text }}</span>
            <template v-if="noted(end)">
              <div v-for="(n, i) in NOTES.Primary" :key="i" :class="n.cls" :style="n.pos"><div class="Line" :style="n.line" /><div class="Text" :style="n.label">{{ n.text }}</div></div>
            </template>
          </div>
        </div>
        <div v-if="def[end].secondary.length" class="Spec Cooperation">
          <div class="Value" :class="KLASS_NAMES[def[end].klass]" :style="fit(pieces(def[end].secondary, def[end].klass, plus), 'Cooperation', end)">
            <span v-for="(w, i) in pieces(def[end].secondary, def[end].klass, plus)" :key="i" :class="w.cls" :style="w.style" :data-tech="w.tech">{{ w.text }}</span>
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
