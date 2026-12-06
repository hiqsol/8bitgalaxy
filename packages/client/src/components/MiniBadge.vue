<script setup lang="ts">
// A card by its def alone, no game needed, as the badge skin prints it: the Level on the Class
// color, the Type shape in its Origin tone, the Strong End; the Opening editor's chip in the badge skin.
import { cardDef, isSocialType } from '@8bitgalaxy/engine';
import { computed } from 'vue';
import { BADGE_H, BADGE_W, LEVEL_H, LEVEL_W, maskId, SHAPE_TRANSFORM, shapeOf } from '../skin/shapes';

const props = defineProps<{ def: string }>();
const d = computed(() => cardDef(props.def));
const side = computed(() => d.value.strong);
const shape = computed(() => shapeOf(d.value));
const tone = computed(() => (d.value.type === 'Hyperstructure' ? 'both' : isSocialType(d.value.type) ? 'social' : 'industrial'));
const mask = maskId();
</script>

<template>
  <svg class="mini" :viewBox="`0 0 ${BADGE_W} ${BADGE_H}`" aria-hidden="true">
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
    <rect class="card" :width="BADGE_W" :height="BADGE_H" rx="12" />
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
    <text class="level" :x="LEVEL_W / 2 - 2" :y="LEVEL_H - 10" text-anchor="middle">{{ side.level }}</text>
  </svg>
</template>

<style scoped>
/* the colors of CardHeader.vue and skin/badge.css */
.mini {
  display: block; height: 22px; width: auto; aspect-ratio: 106 / 60; overflow: visible;
  --class-m: #ff6f69; --class-c: #43cc77; --class-p: #ffc62e; --class-s: #6e9bff;
  --tone-industrial: #ffe03d; --tone-social: #86eb92; --tone-both: #c9a3ff;
  --tone-industrial-2: #d9a400; --tone-social-2: #22a83a; --tone-both-2: #8046e8;
}
.card { fill: #fff; }
.gap { fill: #000; stroke: #000; stroke-width: 15px; stroke-linejoin: round; }
.klass.kM { fill: var(--class-m); } .klass.kC { fill: var(--class-c); } .klass.kP { fill: var(--class-p); } .klass.kS { fill: var(--class-s); }
.tone.industrial { --tone: var(--tone-industrial); --tone-2: var(--tone-industrial-2); }
.tone.social { --tone: var(--tone-social); --tone-2: var(--tone-social-2); }
.tone.both { --tone: var(--tone-both); --tone-2: var(--tone-both-2); }
.type { fill: var(--tone); }
.shade { fill: var(--tone-2); fill-rule: evenodd; }
.lines { fill: none; stroke: var(--tone-2); stroke-width: 2.5px; stroke-linecap: round; stroke-linejoin: round; }
.level { font-family: 'Barlow Condensed', 'Arial Narrow', sans-serif; font-weight: 800; font-size: 56px; fill: #111; }
</style>
