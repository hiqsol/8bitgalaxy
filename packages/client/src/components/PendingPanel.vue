<script setup lang="ts">
import { cardName, counters, type EndName, endOf, galaxyPlaces, tileFrom } from '@8bitgalaxy/engine';
import { computed, ref } from 'vue';
import { game } from '../session';
import { act, confirmDiscard, mustDiscard, ui } from '../ui';
import CardHeader from './CardHeader.vue';

// A choice the game waits for: the rival of a Disrupt discards a card of own choice from Hand; the
// rival's Explore of a Hidden Space waits for its Tile, the explorer picks it in the action panel, see [[SpaceBag]] 3;
// the controller of a Star intercepts the rival cards that came into it or lets them stay, see [[Intercept]].
// Laid out as the action panel, glass.css: the corner warns, a row a card, the footer the green button.
const view = computed(() => game.view!);
const pending = computed(() => view.value.pending!);
const name = (p: string) => view.value.players.find((x) => x.id === p)!.name;
/** the cards that came in, picked to fight, see [[Intercept]] */
const picked = ref<string[]>([]);
async function intercept(cards: string[]) {
  if (await act({ type: 'intercept', cards })) picked.value = [];
}
function togglePicked(uid: string) {
  picked.value = picked.value.includes(uid) ? picked.value.filter((x) => x !== uid) : [...picked.value, uid];
}
/** the seat's cards that cancel the rival's Immediate, see [[Counterintelligence]] */
const answers = computed(() => (pending.value.kind === 'counter' && pending.value.player === game.seat ? counters(view.value, game.seat!) : []));
const mine = computed(() => pending.value.player === game.seat);

/** a conquest's World, the End it may be laid with and the guards that End draws, see [[Galaxy]] 6.2-6.3 */
const worldEnds = computed(() => {
  const p = pending.value;
  if (p.kind !== 'conquest') return [];
  const c = view.value.cards[p.world];
  return (['strong', 'weak'] as const).map((end) => ({ end, guards: endOf(c, end).level }));
});

/** the Galaxy cards drawn for the rival to place: the End picked, the Galaxy Stars it fits, the near ones first, see [[Galaxy]] 7.1 */
const ends = ref<Record<string, EndName>>({});
const flip = (uid: string) => (ends.value = { ...ends.value, [uid]: ends.value[uid] === 'weak' ? 'strong' : 'weak' });
const drawn = computed(() => {
  const p = pending.value;
  if (p.kind !== 'galaxy') return [];
  return p.cards.map((uid) => {
    const places = galaxyPlaces(view.value, uid);
    return { uid, end: ends.value[uid] ?? 'strong', stars: [...p.near.filter((s) => places.includes(s)), ...places.filter((s) => !p.near.includes(s))] };
  });
});
const placeGalaxy = (uid: string, end: EndName, star?: string) => act({ type: 'galaxy', card: uid, end, ...(star ? { star } : {}) });

/** the head: what waits, who it waits for, the Space or Star in [[Notation]] */
const head = computed(() => {
  const p = pending.value;
  switch (p.kind) {
    case 'tile':
      return { kind: 'Explore', of: p.decl.target?.kind === 'tile' ? tileFrom(view.value, p.decl.target.id, p.decl.source) : '', wait: 'to pick a Tile' };
    case 'world':
      return { kind: 'Contact', of: `S${p.decl.destination}`, wait: `to pay for ${cardName(view.value.cards[p.world]?.def ?? p.world)} or stop` };
    case 'conquest':
      return { kind: 'Conquest', of: `S${p.decl.destination}`, wait: `to choose the End of ${cardName(view.value.cards[p.world].def)}` };
    case 'counter':
      return { kind: p.tech, of: `by ${name(p.by)}`, wait: `to answer the ${p.tech}` };
    case 'galaxy':
      return { kind: 'Galaxy', of: `by ${name(p.by)}`, wait: 'to place the Galaxy cards drawn' };
    case 'intercept':
      return { kind: 'Intercept', of: `S${p.star}`, wait: 'to intercept or let the cards stay' };
    default:
      return { kind: 'Disrupt', of: `by ${name(p.by)}`, wait: 'to discard a card' };
  }
});
</script>

<template>
  <div class="panel glass pending on-M">
    <div class="head">
      <span class="corner" title="the game waits for a choice"><span class="ccost">!</span></span>
      <span class="kind">
        {{ head.kind }}
        <small>{{ mine ? 'your choice' : `waiting for ${name(pending.player)}` }}</small>
      </span>
      <span class="route"><span class="place">{{ head.of }}</span></span>
    </div>

    <template v-if="pending.kind === 'counter' && mine">
      <div class="hint">Cancel it with Counterintelligence? The card shown Depletes.</div>
      <div class="rows">
        <div v-for="a in answers" :key="a.card + (a.end ?? '')" class="prow">
          <span class="pcard"><CardHeader :uid="a.card" :end="a.end" bare /></span>
          <span class="from">{{ a.end ?? '' }}</span>
          <span class="use" />
          <span class="gives"><button title="show it: the rival's play is cancelled" @click="act({ type: 'counter', card: a.card, end: a.end })">Cancel</button></span>
          <span />
        </div>
      </div>
    </template>

    <template v-else-if="pending.kind === 'conquest' && mine">
      <div class="hint">
        The World drawn for S{{ pending.decl.destination }}<span v-if="pending.unmet.length">, {{ pending.unmet.join(', ') }} unmet to the Galaxy Discard</span>: lay it with an End,
        the rival draws as many Galaxy cards as its Level to guard it.
      </div>
      <div class="rows">
        <div v-for="w in worldEnds" :key="w.end" class="prow">
          <span class="pcard"><CardHeader :uid="pending.world" :end="w.end" bare /></span>
          <span class="from">{{ w.end }}</span>
          <span class="use">{{ w.guards }} guard{{ w.guards === 1 ? '' : 's' }}</span>
          <span class="gives"><button :title="`lay the World with its ${w.end === 'strong' ? 'Strong' : 'Weak'} End`" @click="act({ type: 'conquest', end: w.end })">Lay</button></span>
          <span />
        </div>
      </div>
    </template>

    <template v-else-if="pending.kind === 'galaxy' && mine">
      <div class="hint">
        The Galaxy woke: you play it. Place each card on an End into a Galaxy Star, a Wild one or a Stronghold, or to the Galaxy Discard; an unmet one only there.
      </div>
      <div class="rows">
        <div v-for="d in drawn" :key="d.uid" class="prow gprow">
          <span class="pcard"><CardHeader :uid="d.uid" :end="d.end" bare /></span>
          <span class="from"><button :title="`placed on its ${d.end === 'strong' ? 'Strong' : 'Weak'} End: click to turn`" @click="flip(d.uid)">{{ d.end }}</button></span>
          <span class="use stars">
            <button v-for="s in d.stars" :key="s" :title="`into S${s}`" @click="placeGalaxy(d.uid, d.end, s)">S{{ s }}</button>
          </span>
          <span class="gives"><button title="to the Galaxy Discard" @click="placeGalaxy(d.uid, d.end)">Discard</button></span>
        </div>
      </div>
    </template>

    <template v-else-if="pending.kind === 'intercept' && mine">
      <div class="hint">{{ name(pending.by) }}'s cards came into your Star: pick those you fight, you attack, they defend.</div>
      <div class="rows">
        <div v-for="uid in pending.cards" :key="uid" class="prow pickable" :class="{ starter: picked.includes(uid) }" @click="togglePicked(uid)">
          <span class="pcard"><CardHeader :uid="uid" bare /></span>
          <span class="from">S{{ pending.star }}</span>
          <span class="use">{{ picked.includes(uid) ? 'fight' : 'stays' }}</span>
          <span class="gives"><input type="checkbox" :checked="picked.includes(uid)" @click.stop="togglePicked(uid)" /></span>
          <span />
        </div>
      </div>
    </template>

    <template v-else-if="pending.kind === 'discard' && mustDiscard()">
      <div class="rows">
        <div v-if="ui.discard" class="prow starter">
          <span class="pcard"><CardHeader :uid="ui.discard" bare /></span>
          <span class="from">hand</span>
          <span class="use">→ Discard</span>
          <span class="gives" />
          <button class="x" aria-label="keep it" @click="ui.discard = ''">✕</button>
        </div>
        <div class="hint">click a card in your Hand to discard</div>
      </div>
    </template>

    <div class="footer">
      <span class="status">
        <span v-if="!mine" class="why">waiting for {{ name(pending.player) }} {{ head.wait }}</span>
        <span v-else-if="pending.kind === 'tile' || pending.kind === 'world'" class="why">pick it in the action panel</span>
      </span>
      <template v-if="mine">
        <button v-if="pending.kind === 'counter'" class="perform" @click="act({ type: 'counter' })">Let it be</button>
        <template v-else-if="pending.kind === 'intercept'">
          <button @click="intercept([])">Let them stay</button>
          <button class="perform" :disabled="!picked.length" @click="intercept(picked)">Intercept</button>
        </template>
        <button v-else-if="pending.kind === 'discard' && mustDiscard()" class="perform" :disabled="!ui.discard" title="Enter" @click="confirmDiscard">Discard ⏎</button>
      </template>
    </div>
  </div>
</template>

<style scoped src="./glass.css"></style>

<style scoped>
.panel.glass.pending { border-color: var(--M, #ff7f79); }
.head .route:last-child { padding-right: 12px; }
.route .place { font-family: var(--head); font-weight: 700; font-size: 15px; color: var(--fg); }
.prow.pickable { cursor: pointer; }
.prow.gprow { grid-template-columns: 119px 56px minmax(0, 1fr) 62px; }
/* the Galaxy Stars under the card, the whole row wide */
.prow.gprow .stars { grid-column: 1 / -1; grid-row: 2; }
.use.stars { display: flex; flex-direction: row; flex-wrap: wrap; gap: 4px; }
.use.stars button { width: auto; flex: 0 0 auto; padding: 2px 10px; }
</style>
