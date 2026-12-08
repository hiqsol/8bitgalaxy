<script setup lang="ts">
import { actionNeed, buildPool, type BoostTo, canSettle, type CardDef, cardDef, type CardType, type Contribution, costOf, deposits, distance, type EndName, extractGain, goodsAt, HANDLES, createHubTech, isUnknown, isWild, type Klass, onField, prepareAction, printedOf, spaceSpec, tileNote, recycleGoods, recycleLevel, recycleRefusal, sizeOf, type SupportUse } from '@8bitgalaxy/engine';
import { computed, watch } from 'vue';
import { boostable, cubes, ENERGY, setBoostTo, tintOf, tokensOn } from '../cubes';
import { cardName, KLASS_NAMES, USES, useText } from '../format';
import { game } from '../session';
import { actionError, committed, contactGo, contacting, exploring, handEnd, isRemote, laid, pickPile, pickTile, reset, setLanded, setSettler, submitAction, ui, where } from '../ui';
import { spaceTile } from '../spaceLook';
import { ACTION_HINTS, ACTION_KINDS } from './actions';
import CardHeader from './CardHeader.vue';
import ClassSymbol from './ClassSymbol.vue';
import CubePile from './CubePile.vue';

// The Action panel of adr/0003-boost.md, laid out as a card: the corner in the Class of the Action's
// Power with what it needs, a row a participant shown by its card header with what it provides of
// what the Action uses, the total line of what is provided against what is needed, then the picks
// of the Action, Perform green when it is ready. Only the Power of the Action's Class counts.
const view = computed(() => game.view!);
const seat = computed(() => game.seat!);
const d = computed(() => ui.draft!);
const plain = () => JSON.parse(JSON.stringify(d.value));

/** What the participants give, also when the boosts don't pay yet */
const pool = computed(() => {
  for (const f of [prepareAction, buildPool]) {
    try {
      return f(view.value, seat.value, plain());
    } catch {
      // the next one, or nothing yet
    }
  }
  return null;
});
const need = computed(() => actionNeed(view.value, seat.value, plain()));
/** An Attack on a Wild Star with rival cards: the rival or a conquest, see [[Wild]] 3 */
const choosesConquest = computed(() => {
  const star = view.value.stars[d.value.destination];
  if (d.value.kind !== 'attack' || !star || !isWild(view.value, star.id)) return false;
  return [...star.units, ...star.structures].some((uid) => uid && view.value.cards[uid].owner !== seat.value && view.value.cards[uid].face !== 'damaged');
});
// a conquest picked for another Destination goes
watch(choosesConquest, (on) => {
  if (!on && ui.draft) delete ui.draft.conquest;
});
/** The Attacks the participants' Technologies give: [[Siege]], [[Raid]], [[Decapitation]] */
const VARIANTS = ['Siege', 'Raid', 'Decapitation'] as const;
type Variant = (typeof VARIANTS)[number];
const variants = computed(() => (d.value.kind === 'attack' && !d.value.conquest ? VARIANTS.filter((v) => pool.value?.techs.has(v)) : []));
/** the rival face-up Heroes of the Destination a Decapitation strikes */
const heroes = computed(() => {
  const star = view.value.stars[d.value.destination];
  if (!star) return [];
  return star.units.filter((uid): uid is string => !!uid && view.value.cards[uid].owner !== seat.value && view.value.cards[uid].face === 'front' && !isUnknown(view.value.cards[uid].def) && cardDef(view.value.cards[uid].def).type === 'Hero');
});
function setVariant(v: Variant | undefined) {
  const x = d.value;
  delete x.decapitate;
  delete x.raid;
  if (!v) delete x.variant;
  else x.variant = v;
  if (v === 'Decapitation') x.decapitate = heroes.value[0];
}
// a variant no participant gives any more goes
watch(variants, (vs) => {
  if (ui.draft?.variant && !vs.includes(ui.draft.variant)) setVariant(undefined);
});
/** the Class of the Action's Power, null for a Move */
const klass = computed<Klass | null>(() => pool.value?.klass ?? need.value?.klass ?? estimate.value?.klass ?? (d.value.kind === 'research' ? 'S' : d.value.kind === 'attack' ? 'M' : null));
/** the Power the Action needs: the engine's, else what the picks tell */
const cost = computed(() => need.value?.cost ?? estimate.value?.cost ?? null);
/** an Attack is settled by Combat, it has no cost */
const costless = computed(() => d.value.kind === 'attack' || d.value.kind === 'move' || d.value.kind === 'landing');
const moving = computed(() => d.value.source !== d.value.destination);
/** the total Range line: an Explore of a Hidden Space takes no Range to it, the engine checks the tiles bordering it, see [[Explore]] 5.1 */
const ranged = computed(() => moving.value && d.value.target?.kind !== 'tile');
const cargo = computed(() => (d.value.kind === 'move' ? (d.value.cargo ?? []) : []));
/** a Move carries Goods of the Source to another Star, a token weighs 1, see [[Goods]] 3 */
const carried = computed(() => (d.value.kind === 'move' ? (d.value.goods ?? 0) : 0));
const sourceGoods = computed(() => goodsAt(view.value, d.value.source));
/** the revealed [[Quasar]]s a Move carrying Goods may sell them at */
const quasars = computed(() => Object.values(view.value.spaces).filter((sp) => sp.revealed && sp.type === 'quasar').map((sp) => sp.id));
function setQuasar(id: string) {
  if (id) d.value.quasar = id;
  else delete d.value.quasar;
}
/** an Extract from a Space Deposit: its route goes on to a Star, the Source by default, see [[Extract]] 3 */
const fromSpace = computed(() => d.value.kind === 'extract' && !!view.value.spaces[d.value.destination]);
function setRouteEnd(star: string) {
  if (star === d.value.source) delete d.value.to;
  else d.value.to = star;
}
function carryGoods(delta: number) {
  const n = Math.max(0, Math.min(sourceGoods.value, carried.value + delta));
  if (n) d.value.goods = n;
  else delete d.value.goods;
}
const fmtD = (n: number) => (n === Infinity ? '∞' : n);
const dist = computed(() => (moving.value ? distance(view.value, d.value.source, d.value.destination) : 0));

interface Line {
  what: string;
  have: number;
  need: number | null;
  klass?: Klass;
  at?: string;
}
/** The total: what the Action needs against what is provided, its Class's Power, Range a Group, Capacity for Cargo */
const lines = computed<Line[]>(() => {
  const p = pool.value;
  const list: Line[] = [];
  if (klass.value && !costless.value) list.push({ what: KLASS_NAMES[klass.value], have: p?.power[klass.value] ?? 0, need: cost.value, klass: klass.value });
  // no Group yet, the participants don't add up: the Range the Destination needs, nothing provided
  if (ranged.value && !p?.groups.length) list.push({ what: 'Range', have: 0, need: dist.value });
  if (ranged.value && p)
    for (const g of p.groups) {
      const n = distance(view.value, g.star, d.value.destination);
      list.push({ what: 'Range', have: g.range, need: n, at: p.groups.length > 1 ? g.star : undefined });
    }
  if ((cargo.value.length || carried.value) && p) list.push({ what: 'Capacity', have: p.capacity, need: cargo.value.reduce((s, uid) => s + sizeOf(view.value.cards[uid]), carried.value) });
  return list;
});
/** The Tiles drawn for the declared Explore, each drawn as printed, see [[SpaceBag]] 3 */
const offer = computed(() => {
  const p = view.value.pending;
  if (!exploring() || p?.kind !== 'tile') return [];
  return p.offer.map((t) => {
    return { spec: spaceSpec(t), cost: t.cost, svg: spaceTile(t) };
  });
});
/** The World a declared Contact drew, its Cost twice its Price */
const drawnWorld = computed(() => {
  const p = view.value.pending;
  return contacting() && p?.kind === 'world' ? { def: p.world, name: p.world, cost: 2 * costOf(cardDef(p.world)) } : null;
});
function layTile(spec: string) {
  if (d.value.target?.kind === 'tile') d.value.target.lay = d.value.target.lay === spec ? undefined : spec;
}
const okOf = (l: Line) => (l.need === null ? null : l.have >= l.need);

/** The corner: the Power the Action needs, in its Class; a Move the Range */
const corner = computed(() => {
  if (klass.value && !costless.value) return { klass: klass.value, n: cost.value === null ? '?' : `${cost.value}`, what: '' };
  if (klass.value) return { klass: klass.value, n: '', what: '' };
  if (d.value.kind !== 'move' && d.value.kind !== 'landing') return { klass: null, n: '?', what: '' };
  return { klass: null, n: moving.value ? `${fmtD(dist.value)}` : '?', what: 'range' };
});

/** What the boosts spend: cubes of Energy and of the Goods of a Star */
const spends = computed(() => {
  const s = pool.value?.spend;
  if (!s) return [];
  return [...(s.energy ? [{ o: ENERGY, n: s.energy, text: 'Energy' }] : []), ...Object.entries(s.goods).map(([star, n]) => ({ o: star, n, text: `Goods S${star}` }))];
});

const error = computed(() => actionError());
const status = computed(() => cubes.error || error.value);

/** participants that can Settle into their Star */
const settlers = computed(() => d.value.participants.map((p) => p.card).filter((uid) => canSettle(view.value, seat.value, uid)));
const handStars = computed(() => [d.value.source, ...Object.keys(view.value.stars).filter((s) => s !== d.value.source)]);

interface RowView {
  uid: string;
  starter: boolean;
  /** `hand` or the Star */
  from: string;
  hand: boolean;
  remote: boolean;
  hidden: boolean;
  use?: SupportUse;
}

const rows = computed<RowView[]>(() => {
  const r = d.value;
  const row = (uid: string, starter: boolean, use?: SupportUse): RowView => {
    const loc = where(uid);
    const hand = loc?.zone === 'hand';
    return {
      uid,
      starter,
      from: hand ? 'hand' : loc && onField(loc) ? loc.star : '',
      hand,
      remote: !starter && !hand && isRemote({ card: uid }),
      hidden: view.value.cards[uid]?.face === 'hidden',
      use,
    };
  };
  return [...(r.starter ? [row(r.starter, true, r.starterUse)] : []), ...r.participants.map((p) => row(p.card, false, p.use))];
});

const participant = (uid: string) => d.value.participants.find((x) => x.card === uid);
/** the End a row plays with: a Hand card's as turned, a Field card's up */
const endOf = (r: RowView): EndName | undefined => (r.hand ? handEnd(r.uid) : undefined);

/** The abilities a card can give with its End up, the End is the card's: shift-click turns a Hand card */
function uses(r: RowView) {
  return USES.map((use) => ({ use, text: useText(view.value, r.uid, endOf(r), use) }))
    .filter((o) => !o.text.startsWith('no '))
    .map((o) => ({ use: o.use, label: (o.use === 'primary' || o.use === 'secondary' || o.use === 'tertiary') && !/^[+\d]/.test(o.text) ? o.text.toLowerCase() : o.use, title: o.text }));
}

function setUse(r: RowView, use: SupportUse) {
  if (r.starter) {
    d.value.starterUse = use;
    return;
  }
  const p = participant(r.uid);
  if (p) p.use = use;
}

function removeRow(r: RowView) {
  if (r.starter) {
    d.value.starter = '';
    d.value.starterBoost = undefined;
    return;
  }
  const i = d.value.participants.findIndex((p) => p.card === r.uid);
  if (i >= 0) d.value.participants.splice(i, 1);
}

const boostOf = (uid: string) => (d.value.starter === uid ? d.value.starterBoost : participant(uid)?.boost);
const cubesOn = (uid: string) => tokensOn(uid).reduce((n, t) => n + t.n, 0);
const boostTo = (uid: string, to: BoostTo) => (boostOf(uid)?.to === to ? cubesOn(uid) : 0);
const TO_TEXT: Record<BoostTo, string> = { power: 'power', range: 'range', capacity: 'capacity' };

/** What a row provides of what the Action uses: Power of its Class, Range when it goes, Capacity for Cargo */
function provides(uid: string): { n: number; what: 'power' | 'range' | 'capacity' }[] {
  const c: Contribution | undefined = pool.value?.contributions.find((x) => x.card === uid);
  if (!c) return [];
  const out: { n: number; what: 'power' | 'range' | 'capacity' }[] = [];
  if (klass.value && d.value.kind !== 'move') {
    const any = c.abilities.reduce((n, a) => n + (a.kind === 'plus' && a.what === 'anypower' ? a.n : 0), 0);
    const n = (c.klass === klass.value ? c.power : 0) + any + boostTo(uid, 'power');
    if (n) out.push({ n, what: 'power' });
  }
  if (moving.value && c.range + boostTo(uid, 'range')) out.push({ n: c.range + boostTo(uid, 'range'), what: 'range' });
  if (cargo.value.length && c.capacity + boostTo(uid, 'capacity')) out.push({ n: c.capacity + boostTo(uid, 'capacity'), what: 'capacity' });
  return out;
}

const home = computed(() => view.value.homes[seat.value]);
const topOf = (zone: 'factory' | 'laboratory', pile: number, depth = 0) => {
  const cards = home.value[zone][pile]?.cards ?? [];
  return cards[cards.length - 1 - depth] as string | undefined;
};
const costOfCard = (uid: string | undefined) => {
  const def = uid ? view.value.cards[uid]?.def : undefined;
  return def && !isUnknown(def) ? costOf(cardDef(def)) : null;
};
/** Create: the card each picked Factory pile builds, a pile picked twice its second card the second time */
const builds = computed(() =>
  (d.value.create?.piles ?? []).map((p, i, all) => {
    const uid = topOf('factory', p, all.slice(0, i).filter((x) => x === p).length);
    return { pile: p, i, uid, cost: costOfCard(uid) };
  }),
);
/** Research: the open Laboratory tops, the picked one, a top the Power doesn't reach dimmed */
const labTops = computed(() => home.value.laboratory.map((_, i) => ({ i, uid: topOf('laboratory', i), cost: costOfCard(topOf('laboratory', i)) })));
const collected = computed(() => (klass.value && pool.value ? pool.value.power[klass.value] : 0));
const defOfCard = (uid: string | undefined): CardDef | null => {
  const def = uid ? view.value.cards[uid]?.def : undefined;
  return def && !isUnknown(def) ? cardDef(def) : null;
};

/**
 * The Class of the player's Hub that builds a card type: a card on the Field with the End up that gives
 * Academy or Shipyard in a Class that handles the type, not Military, the one in the Source first
 */
function hubClass(type: CardType): Klass | null {
  const tech = createHubTech(type);
  const found: { klass: Klass; star: string }[] = [];
  for (const star of Object.values(view.value.stars))
    for (const uid of [...star.units, ...star.structures, star.world]) {
      const c = uid ? view.value.cards[uid] : undefined;
      const def = c && c.owner === seat.value && c.face === 'front' ? defOfCard(uid!) : null;
      const e = def?.[c!.end];
      if (!e || e.klass === 'M' || !HANDLES[type].includes(e.klass)) continue;
      if (printedOf(e).some((a) => a.kind === 'tech' && a.tech === tech)) found.push({ klass: e.klass, star: star.id });
    }
  return (found.find((f) => f.star === d.value.source) ?? found[0])?.klass ?? null;
}

/**
 * What the picks tell before the participants add up, the engine's need wins once it knows: a Create
 * costs its cards and takes the Class of the Hub that builds the first, a Research the cost of its top
 */
const estimate = computed<{ klass: Klass | null; cost: number } | null>(() => {
  const r = d.value;
  if (r.kind === 'create' && r.create && !r.create.settler && builds.value.length) {
    if (builds.value.some((b) => b.cost === null)) return null;
    const first = defOfCard(builds.value[0].uid);
    return { klass: first ? hubClass(first.type) : null, cost: builds.value.reduce((n, b) => n + b.cost!, 0) };
  }
  // a Contact costs twice the Price of the World drawn, see [[Contact]] 5
  if (drawnWorld.value) return { klass: pool.value?.klass ?? null, cost: drawnWorld.value.cost };
  // the Price of the Tile picked is the Cost, see [[SpaceBag]] 3
  const tile = offer.value.find((t) => t.spec === laid());
  if (tile) return { klass: pool.value?.klass ?? null, cost: tile.cost };
  if (r.kind === 'research' && r.research) {
    const top = labTops.value[r.research.pile];
    return top?.cost == null ? null : { klass: 'S', cost: top.cost };
  }
  return null;
});

/** The Deposits at the Destination of the Resource taken and the gain: the Power of the Action's Class, up to them, Goods up to the room at the Source */
const extracted = computed(() => extractGain(view.value, seat.value, plain(), collected.value));
/** Energy and Goods Deposits at the Destination: the player picks the Resource, see [[Extract]] 4.1 */
const bothResources = computed(() => (['energy', 'goods'] as const).every((r) => deposits(view.value, seat.value, d.value.destination, r).length));

/** The recycled card: why it can't be, its Level, the Goods it leaves in its Star, see [[Recycle]] 5 */
const recycled = computed(() => {
  const uid = d.value.recycle?.card;
  if (!uid || !view.value.cards[uid]) return null;
  const refusal = recycleRefusal(view.value, seat.value, uid);
  const star = where(uid)?.zone === 'slot' ? (where(uid) as { star: string }).star : '';
  const own = view.value.cards[uid].owner === seat.value;
  return { uid, refusal, star, own, level: refusal ? 0 : recycleLevel(view.value, uid), goods: refusal ? 0 : recycleGoods(view.value, uid) };
});
const recycleTo = computed(() => {
  const r = recycled.value;
  if (!r || r.refusal) return 0;
  return d.value.recycle?.to ?? 0;
});
/** Research to a Factory pile, the first by default, or to another Laboratory pile, see [[Research]] 2 */
const researchTo = computed(() => {
  const r = d.value.research;
  return r?.toLab !== undefined ? `l${r.toLab}` : `f${r?.toFactory ?? 0}`;
});
function setResearchTo(e: Event) {
  const r = d.value.research;
  if (!r) return;
  const v = (e.target as HTMLSelectElement).value;
  const i = Number(v.slice(1));
  r.toLab = v[0] === 'l' ? i : undefined;
  r.toFactory = v[0] === 'f' && i ? i : undefined;
}
function setRecycleTo(e: Event) {
  if (d.value.recycle) d.value.recycle.to = Number((e.target as HTMLSelectElement).value);
}
const starOf = (uid: string) => {
  const loc = where(uid);
  return loc && onField(loc) ? loc.star : '';
};

const SECTIONS: Partial<Record<string, string>> = {
  move: 'Cargo',
  explore: 'Target',
  drawn: 'Tiles drawn',
  contact: 'World drawn',
  research: 'Laboratory',
  create: 'Factory builds',
  upgrade: 'Upgrade',
  recover: 'Recover',
  extract: 'Deposits',
  recycle: 'Recycle',
  manage: 'Operations',
  landing: 'Landing',
  barrier: 'Barrier',
  defection: 'Defection',
  plusPile: 'Plus Pile',
};
/** A participant gives [[Teleport]]: one landed Unit may go elsewhere than Discard */
const teleports = computed(() => !!pool.value?.techs.has('Teleport'));
/** Where Teleport sends its Unit, a Slot picked on the board, see [[Teleport]] 2 */
const teleportTo = computed(() => {
  const to = d.value.teleport?.to;
  return !to ? 'discard' : to.zone === 'slot' ? 'slot' : to.zone;
});
function setTeleportTo(e: Event) {
  const v = (e.target as HTMLSelectElement).value as 'discard' | 'hand' | 'reserve' | 'slot';
  const card = d.value.teleport?.card ?? d.value.land?.[0];
  if (!card || v === 'discard') delete d.value.teleport;
  else if (v === 'slot') {
    d.value.teleport = { card, to: d.value.teleport?.to.zone === 'slot' ? d.value.teleport.to : { zone: 'slot', star: d.value.source } };
    ui.pick = 'teleport';
  } else d.value.teleport = { card, to: { zone: v } };
}
function setTeleported(e: Event) {
  const card = (e.target as HTMLSelectElement).value;
  if (d.value.teleport) d.value.teleport.card = card;
}
</script>

<template>
  <div class="panel action-panel" :class="corner.klass ? `on-${corner.klass}` : 'no-power'">
    <div class="head">
      <span class="corner" :title="corner.klass ? `${KLASS_NAMES[corner.klass]}${corner.n ? ' needed' : ''}` : corner.what ? 'no Power: the Range needed' : 'the Class comes with the starter'">
        <template v-if="corner.klass"><span v-if="corner.n" class="ccost">{{ corner.n }}</span><ClassSymbol :klass="corner.klass" :px="corner.n ? 26 : 30" /></template>
        <template v-else><span class="ccost">{{ corner.n }}</span><span v-if="corner.what" class="cwhat">{{ corner.what }}</span></template>
      </span>
      <span class="kind" :title="ACTION_HINTS[d.kind]">
        {{ ACTION_KINDS[d.kind] }}
        <small>{{ klass ? KLASS_NAMES[klass] : d.kind === 'move' ? 'needs no Power' : 'pick the starter' }}</small>
      </span>
      <span class="route">
        <button :class="{ on: ui.pick === 'source' }" :disabled="exploring()" title="pick the Source" @click="ui.pick = 'source'">{{ d.source }}</button>
        →
        <button :class="{ on: ui.pick === 'destination' }" :disabled="exploring()" title="pick the Destination" @click="ui.pick = 'destination'">{{ d.destination }}</button>
      </span>
      <button v-if="!exploring()" class="close" title="Esc" aria-label="cancel" @click="reset">✕</button>
    </div>

    <div v-if="choosesConquest" class="choice" title="a Wild Star: attack the rival's cards there, or conquer it against the Ancients">
      attack
      <label><input type="radio" :checked="!d.conquest" @change="d.conquest = undefined" /> the rival</label>
      <label><input type="radio" :checked="!!d.conquest" @change="d.conquest = true" /> the Ancients</label>
    </div>

    <div v-if="variants.length" class="choice" title="an Attack a participant's Technology gives: Siege, Raid or Decapitation">
      attack as
      <label><input type="radio" :checked="!d.variant" @change="setVariant(undefined)" /> plain</label>
      <label v-for="v in variants" :key="v"><input type="radio" :checked="d.variant === v" @change="setVariant(v)" /> {{ v }}</label>
      <select v-if="d.variant === 'Decapitation'" v-model="d.decapitate" title="the rival Hero that defends alone" @click.stop>
        <option v-for="h in heroes" :key="h" :value="h">{{ cardName(view.cards[h]) }}</option>
      </select>
      <select v-if="d.variant === 'Raid'" :value="d.raid ?? 'goods'" title="what a won Raid takes" @click.stop @change="d.raid = ($event.target as HTMLSelectElement).value as 'goods' | 'structures'">
        <option value="goods">take the Goods</option>
        <option value="structures">Deplete the Structures</option>
      </select>
    </div>

    <div class="rows" :class="{ pick: ui.pick === 'participant' }" @click="ui.pick = 'participant'">
      <div v-for="r in rows" :key="r.uid" class="prow" :class="{ starter: r.starter }" :data-boost="r.uid" :title="r.starter ? 'the starter' : undefined">
        <span class="pcard"><CardHeader :uid="r.uid" /></span>
        <span class="from">{{ r.from }}</span>
        <span class="use">
          <select v-if="r.hand || r.remote" :value="r.use" :disabled="committed(r.uid)" title="the ability it gives; shift-click a Hand card to turn it" @click.stop @change="setUse(r, ($event.target as HTMLSelectElement).value as SupportUse)">
            <option v-for="o in uses(r)" :key="o.use" :value="o.use" :title="o.title">{{ o.label }}</option>
          </select>
          <template v-else>{{ r.hidden ? 'hidden' : 'direct' }}</template>
          <select v-if="!r.starter && r.hand && participant(r.uid)?.use === 'range'" v-model="participant(r.uid)!.group" title="the group it adds Range to" @click.stop>
            <option :value="undefined">group at {{ d.source }}</option>
            <option v-for="s in handStars.slice(1)" :key="s" :value="s">group at {{ s }}</option>
          </select>
          <select v-if="cubesOn(r.uid) && boostable(r.uid).length > 1" :value="boostOf(r.uid)?.to ?? boostable(r.uid)[0]" title="what the cubes boost" @click.stop @change="setBoostTo(r.uid, ($event.target as HTMLSelectElement).value as BoostTo)">
            <option v-for="to in boostable(r.uid)" :key="to" :value="to">cubes: {{ TO_TEXT[to] }}</option>
          </select>
        </span>
        <span class="gives">
          <template v-for="g in provides(r.uid)" :key="g.what">
            <b v-if="g.what === 'power'" class="amount kc">+{{ g.n }}<ClassSymbol :klass="klass!" /></b>
            <span v-else class="word"><b>+{{ g.n }}</b>{{ g.what }}</span>
          </template>
        </span>
        <span v-if="committed(r.uid)" class="x" title="committed: it stays">•</span>
        <button v-else class="x" title="take it out of the Action" aria-label="take it out" @click.stop="removeRow(r)">✕</button>
      </div>
      <div class="hint">
        <template v-if="!d.starter">click an Actor in your Hand or a Field card with Starter</template>
        <template v-else-if="exploring()">the Cost is known: add cards and boosts, {{ d.kind === 'explore' ? 'pick a Tile to lay' : 'then pay or stop' }}</template>
        <template v-else>click your cards on the Field or in Hand to add them; shift-click a Hand card to turn it</template>
      </div>
    </div>

    <div v-if="lines.length" class="total">
      <div v-for="(l, i) in lines" :key="i" class="tline">
        <span class="label">{{ l.what }} provided<template v-if="l.at"> at {{ l.at }}</template></span>
        <b class="big" :class="{ kc: l.klass }">{{ l.have }}<ClassSymbol v-if="l.klass" :klass="l.klass" /></b>
        <span class="need">/ {{ l.need === null ? '?' : fmtD(l.need) }}</span>
        <span class="mark" :class="okOf(l) === null ? 'unknown' : okOf(l) ? 'ok' : 'bad'">{{ okOf(l) === null ? '?' : okOf(l) ? '✓' : '✗' }}</span>
      </div>
    </div>

    <div v-if="SECTIONS[d.kind]" class="section">
      <div class="stitle">{{ SECTIONS[exploring() && d.kind === 'explore' ? 'drawn' : d.kind] }}</div>

      <template v-if="d.kind === 'move'">
        <div v-for="uid in d.cargo ?? []" :key="uid" class="srow">
          <span class="lab">↳</span><CardHeader :uid="uid" bare /><span class="cost"><small>size</small>{{ sizeOf(view.cards[uid]) }}</span>
          <button class="x" aria-label="unload" @click="d.cargo!.splice(d.cargo!.indexOf(uid), 1)">✕</button>
        </div>
        <div class="field-row">
          <button :class="{ on: ui.pick === 'cargo' }" @click="ui.pick = 'cargo'">pick Cargo</button>
          <span v-if="!d.cargo?.length && !carried" class="muted">no Cargo</span>
        </div>
        <div v-if="carried && quasars.length" class="field-row" title="the route passes a Quasar: the Goods carried turn into Energy there, see [[Quasar]]">
          sell at
          <select :value="d.quasar ?? ''" @change="setQuasar(($event.target as HTMLSelectElement).value)">
            <option value="">no Quasar</option>
            <option v-for="q in quasars" :key="q" :value="q">{{ tileNote(q) }}</option>
          </select>
        </div>
        <div v-if="sourceGoods || carried" class="field-row" title="any Ship carries Goods of the Source to the Destination, each weighs 1">
          <span>Goods from {{ d.source }}</span>
          <button aria-label="fewer Goods" :disabled="!carried" @click="carryGoods(-1)">−</button>
          <b>{{ carried }}</b>
          <button aria-label="more Goods" :disabled="carried >= sourceGoods" @click="carryGoods(1)">+</button>
          <span class="muted">of {{ sourceGoods }}</span>
        </div>
      </template>

      <template v-if="d.kind === 'explore' && exploring()">
        <div class="tops">
          <button
            v-for="t in offer"
            :key="t.spec"
            class="top drawn"
            :class="{ on: laid() === t.spec, short: t.cost > collected }"
            :title="`${t.spec}, Price ${t.cost}${t.cost > collected ? ': costs more than the Power collected' : ''}`"
            @click="layTile(t.spec)"
          >
            <span class="tsvg" v-html="t.svg" />
            <code>{{ t.spec }}</code>
          </button>
        </div>
        <div class="field-row">
          <button title="lay none: the Explore fails, its participants Deplete" @click="pickTile('none')">Stop</button>
          <span class="muted">the other Tile goes back into the bag</span>
        </div>
      </template>
      <template v-else-if="d.kind === 'contact'">
        <div v-if="drawnWorld" class="field-row">
          <b :title="drawnWorld.def">{{ drawnWorld.name }}</b>
          <span class="muted">costs {{ drawnWorld.cost }}, twice its Price</span>
        </div>
        <div v-if="drawnWorld" class="field-row">
          <button title="the Contact fails: the World goes to the World discard, the participants Deplete" @click="contactGo(false)">Stop</button>
        </div>
        <div v-else class="muted">the World is drawn when the Contact is declared, its Cost comes with it</div>
      </template>
      <template v-else-if="d.kind === 'explore'">
        <div class="field-row">
          <button :class="{ on: ui.pick === 'target' }" @click="ui.pick = 'target'">pick a hidden card</button>
          <span v-if="d.target?.kind === 'tile'">tile {{ d.target.id }}</span>
          <template v-else-if="d.target?.kind === 'card'">
            <CardHeader :uid="d.target.card" bare />
            <label><input v-model="d.target.reveal" type="checkbox" /> reveal to all</label>
          </template>
          <span v-else class="muted">or click a hidden tile</span>
        </div>
      </template>

      <template v-if="d.kind === 'research' && d.research">
        <div class="tops">
          <button
            v-for="t in labTops"
            :key="t.i"
            class="top"
            :class="{ on: d.research.pile === t.i, short: t.cost !== null && t.cost > collected }"
            :disabled="!t.uid"
            :title="t.cost !== null && t.cost > collected ? 'costs more than the Power collected' : 'research it'"
            @click="pickPile(seat, 'laboratory', t.i)"
          >
            <span class="tcap"><span class="lab">L{{ t.i + 1 }}</span><b v-if="t.cost !== null" class="kc">{{ t.cost }}<ClassSymbol klass="S" /></b></span>
            <CardHeader v-if="t.uid" :uid="t.uid" bare />
          </button>
        </div>
        <div class="field-row">
          <select :value="researchTo" title="the pile the card goes to" @change="setResearchTo">
            <option v-for="(_, i) in home.factory" :key="`f${i}`" :value="`f${i}`">the card goes to Factory {{ i + 1 }}</option>
            <option v-for="(_, i) in home.laboratory" :key="`l${i}`" :value="`l${i}`" :disabled="i === d.research.pile">the card goes to Laboratory {{ i + 1 }}</option>
          </select>
        </div>
      </template>

      <template v-if="d.kind === 'create' && d.create">
        <div v-if="settlers.length || d.create.settler" class="field-row">
          <select :value="d.create.settler ?? ''" title="a Ship with Settle turns into a Colony or a Base in its Star, no Hub" @change="setSettler(($event.target as HTMLSelectElement).value || undefined)">
            <option value="">at a Hub</option>
            <option v-for="uid in settlers" :key="uid" :value="uid">Settle the Ship at S{{ starOf(uid) }}</option>
          </select>
          <select v-if="d.create.settler" v-model="d.create.settlerTo" title="the Factory pile the Ship goes to">
            <option v-for="(_, i) in home.factory" :key="i" :value="i === 0 ? undefined : i">Ship → Factory {{ i + 1 }}</option>
          </select>
        </div>
        <div v-for="b in builds" :key="b.i" class="srow">
          <span class="lab">F{{ b.pile + 1 }}</span>
          <CardHeader v-if="b.uid" :uid="b.uid" bare /><span v-else class="muted">empty</span>
          <span class="cost kc"><small>cost</small>{{ b.cost ?? '?' }}<ClassSymbol v-if="klass" :klass="klass" /></span>
          <button class="x" aria-label="drop the pile" @click="d.create.piles.splice(b.i, 1)">✕</button>
        </div>
        <div class="hint">click Factory piles; the cards go to your Discard</div>
      </template>

      <template v-if="d.kind === 'upgrade'">
        <div class="field-row">
          <button :class="{ on: ui.pick === 'old' }" @click="ui.pick = 'old'">pick the old card</button>
          <CardHeader v-if="d.upgrade?.old" :uid="d.upgrade.old" bare />
          <template v-if="d.upgrade && topOf('factory', d.upgrade.pile)">→ <CardHeader :uid="topOf('factory', d.upgrade.pile)!" bare /><span class="muted">F{{ d.upgrade.pile + 1 }}</span></template>
        </div>
        <div v-if="d.upgrade?.old" class="field-row">
          <select v-model="d.upgrade.oldTo" title="the Factory pile the old card goes to">
            <option v-for="(_, i) in home.factory" :key="i" :value="i === 0 ? undefined : i">old → Factory {{ i + 1 }}</option>
          </select>
        </div>
      </template>

      <template v-if="d.kind === 'recover'">
        <div class="field-row">
          <button :class="{ on: ui.pick === 'recover' }" @click="ui.pick = 'recover'">pick</button>
          <CardHeader v-if="d.recover" :uid="d.recover.card" bare />
          <span v-else class="muted">a Damaged card</span>
        </div>
      </template>

      <template v-if="d.kind === 'defection'">
        <div class="field-row">
          <button :class="{ on: ui.pick === 'target' }" @click="ui.pick = 'target'">pick</button>
          <CardHeader v-if="d.defection" :uid="d.defection.card" bare />
          <span v-else class="muted">a rival Damaged Hero in a Star you control</span>
        </div>
      </template>

      <template v-if="d.kind === 'plusPile'">
        <div class="field-row">
          <button :class="{ on: ui.pick === 'target' }" @click="ui.pick = 'target'">pick</button>
          <CardHeader v-if="d.plusPile" :uid="d.plusPile.card" bare />
          <span v-else class="muted">your card with Plus Pile</span>
          <select v-if="d.plusPile" v-model="d.plusPile.zone" title="the row of the new pile">
            <option value="factory">→ a new Factory pile</option>
            <option value="laboratory">→ a new Laboratory pile</option>
          </select>
        </div>
      </template>

      <template v-if="d.kind === 'barrier'">
        <div class="field-row">
          <button :class="{ on: ui.pick === 'destination' }" @click="ui.pick = 'destination'">pick</button>
          <span class="muted">{{ view.spaces[d.destination] ? `the Space ${d.destination} turns face down` : 'a revealed Space bordering the Source' }}</span>
        </div>
      </template>

      <template v-if="d.kind === 'extract'">
        <div v-if="bothResources" class="field-row" title="Power converts to one Resource: Energy to Hand, Goods to the Source">
          take
          <label><input type="radio" :checked="extracted.resource === 'energy'" @change="d.resource = 'energy'" /> Energy</label>
          <label><input type="radio" :checked="extracted.resource === 'goods'" @change="d.resource = 'goods'" /> Goods</label>
        </div>
        <div v-for="x in extracted.deposits" :key="x.uid" class="srow">
          <span class="lab" /><CardHeader :uid="x.uid" bare /><span class="cost">+{{ x.n }}<small>{{ extracted.resource === 'energy' ? 'Energy' : 'Goods' }}</small></span><span />
        </div>
        <div v-if="!extracted.deposits.length" class="muted">no Deposit of yours at the Destination</div>
        <div v-else class="field-row">
          <template v-if="extracted.resource === 'energy'">+{{ extracted.gain }} Energy of {{ extracted.total }}</template>
          <template v-else>+{{ extracted.gain }} Goods of {{ extracted.total }} to S{{ fromSpace ? (d.to ?? d.source) : d.source }}, room {{ extracted.room }}</template>
        </div>
        <div v-if="fromSpace" class="field-row" title="an Extract from a Belt or a Nebula moves by a route through it on to a Star: its Goods go there, see [[Extract]] 3">
          route on to
          <select :value="d.to ?? d.source" @change="setRouteEnd(($event.target as HTMLSelectElement).value)">
            <option v-for="s in Object.keys(view.stars)" :key="s" :value="s">S{{ s }}</option>
          </select>
        </div>
      </template>

      <template v-if="d.kind === 'recycle'">
        <div class="field-row">
          <button :class="{ on: ui.pick === 'recycle' }" @click="ui.pick = 'recycle'">pick</button>
          <CardHeader v-if="recycled" :uid="recycled.uid" bare />
          <span v-else class="muted">a card on the Field, a wreck</span>
          <select v-if="recycled?.own && !recycled.refusal" :value="recycleTo" title="the Factory pile it goes to" @change="setRecycleTo">
            <option v-for="(_, i) in home.factory" :key="i" :value="i">→ Factory {{ i + 1 }}</option>
          </select>
        </div>
        <div v-if="recycled?.refusal" class="field-row error">{{ recycled.refusal }}</div>
        <div v-else-if="recycled" class="field-row">
          <CubePile v-if="recycled.goods" :n="recycled.goods" :tint="tintOf(recycled.star)" /> +{{ recycled.goods }} of {{ recycled.level }} at S{{ recycled.star }}
          <span v-if="recycled.goods < recycled.level" class="muted">the Star Capacity holds no more</span>
        </div>
      </template>

      <template v-if="d.kind === 'landing'">
        <div class="field-row">
          <button :class="{ on: ui.pick === 'land' }" @click="ui.pick = 'land'">pick Units</button>
          <span v-if="!d.land?.length" class="muted">your Units on the Field, no wreck</span>
        </div>
        <div v-for="uid in d.land ?? []" :key="uid" class="srow">
          <span class="lab">↓</span><CardHeader :uid="uid" bare /><span class="cost"><small>to</small>{{ d.teleport?.card === uid ? (d.teleport.to.zone === 'slot' ? `S${d.teleport.to.star}` : d.teleport.to.zone) : 'discard' }}</span>
          <button class="x" aria-label="it stays" @click="setLanded(uid)">✕</button>
        </div>
        <div v-if="teleports && d.land?.length" class="field-row" title="Teleport: one landed Unit goes into Hand, on top of the Reserve or into a free Unit Slot of a Star active for you">
          Teleport
          <select v-if="d.teleport && d.land.length > 1" :value="d.teleport.card" @change="setTeleported">
            <option v-for="uid in d.land" :key="uid" :value="uid">{{ cardName(view.cards[uid]) }}</option>
          </select>
          <select :value="teleportTo" @change="setTeleportTo">
            <option value="discard">→ Discard</option>
            <option value="hand">→ Hand</option>
            <option value="reserve">→ top of Reserve</option>
            <option value="slot">→ a Star: click a free Unit Slot</option>
          </select>
        </div>
      </template>

      <template v-if="d.kind === 'manage'">
        <div class="field-row">
          <button :class="{ on: ui.pick === 'rotate' }" @click="ui.pick = 'rotate'">rotate</button>
          <button :class="{ on: ui.pick === 'shift' }" @click="ui.pick = 'shift'">shift</button>
        </div>
        <div v-for="(op, i) in d.manage" :key="i" class="field-row">
          <template v-if="op.op === 'rotate'">rotate <CardHeader :uid="op.card" bare /></template>
          <template v-else-if="op.op === 'shift'">shift <CardHeader :uid="op.card" bare /> to slot {{ op.slot + 1 }}</template>
          <template v-else-if="op.op === 'restore'">restore {{ tileNote(op.space) }} <code>{{ spaceSpec(view.spaces[op.space]) }}</code> → <code>{{ view.spaces[op.space]?.strong ? spaceSpec(view.spaces[op.space].strong!) : '?' }}</code></template>
          <span v-else>{{ op.op === 'labShift' ? 'Laboratory' : 'Factory' }} pile {{ op.from + 1 }} → {{ op.to < 0 ? '(click a pile)' : op.to + 1 }}</span>
          <button class="x" aria-label="drop it" @click="d.manage!.splice(i, 1)">✕</button>
        </div>
        <div class="hint">rotate: click a card; shift: click a Structure, then a free Slot; piles: click two piles; restore: click a Space on its Weak face beside the Source, not with Military</div>
      </template>
    </div>

    <div class="footer">
      <span class="status">
        <span v-for="s in spends" :key="s.o" class="spend">spends <CubePile :n="s.n" :tint="tintOf(s.o)" /> {{ s.text }}</span>
        <span v-if="status" class="why"><span class="bad">✗</span> {{ status }}</span>
      </span>
      <button class="perform" :disabled="!!error" title="Enter" @click="submitAction">{{ exploring() ? (d.kind === 'explore' ? 'Lay' : 'Pay') : 'Perform' }} ⏎</button>
    </div>
  </div>
</template>

<style scoped>
/* dark glass, Barlow: the condensed face of the cards for names and amounts, plain Barlow for the text */
.panel.action-panel {
  --fg: #edf0f7; --dim: #9aa3b8; --rule: rgba(255, 255, 255, 0.11);
  --row-a: rgba(255, 255, 255, 0.02); --row-b: rgba(255, 255, 255, 0.065); --row-st: rgba(255, 255, 255, 0.14);
  --ctl: #1c2438; --ctl-line: #3a4868; --off: #3a4256; --off-fg: #8c95aa;
  --head: 'Barlow Condensed', 'Arial Narrow', sans-serif;
  --body: 'Barlow', Arial, sans-serif;
  position: relative; display: flex; flex-direction: column; gap: 8px;
  padding: 0 10px 10px; border: 1px solid #33405e; border-radius: 14px;
  background: linear-gradient(180deg, rgba(21, 28, 44, 0.96), rgba(13, 18, 29, 0.96));
  box-shadow: 0 14px 34px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  color: var(--fg); font-family: var(--body); font-size: 14px; line-height: 1.3;
}
/* the Class: the corner in the card's Class colour, the name and the amounts in a light tone of it */
.on-M { --kfill: #ff6f69; --kc: #ff7f79; } .on-C { --kfill: #43cc77; --kc: #4fd884; }
.on-P { --kfill: #ffc62e; --kc: #ffc62e; } .on-S { --kfill: #6e9bff; --kc: #86abff; }
.no-power { --kfill: var(--off); --kc: var(--fg); }
.kc { color: var(--kc); }

.action-panel button, .action-panel select, .action-panel input { font-family: var(--body); }
.action-panel button { font-family: var(--head); font-weight: 600; font-size: 14px; color: var(--fg); background: var(--ctl); border: 1px solid var(--ctl-line); border-radius: 6px; padding: 2px 8px; letter-spacing: 0.02em; }
.action-panel button.on { border-color: #fff; background: rgba(255, 255, 255, 0.16); }
.action-panel select { font-size: 13px; font-weight: 500; color: var(--fg); background: var(--ctl); border: 1px solid var(--ctl-line); border-radius: 6px; padding: 2px 3px; max-width: 100%; }
.action-panel button.x, .action-panel button.close { background: none; border: 0; color: var(--dim); padding: 0 2px; font-family: var(--body); font-size: 14px; }
.action-panel button.x:hover, .action-panel button.close:hover { color: var(--fg); }

.head { display: flex; align-items: stretch; gap: 10px; margin: 0 -10px; min-height: 46px; }
/* the corner: what the Action needs, the number then the Class symbol, as a card's Level on its Class colour */
.corner { display: flex; align-items: center; justify-content: center; gap: 3px; min-width: 56px; padding: 0 10px; border-radius: 13px 0 16px 0; background: var(--kfill); color: #111; font-family: var(--head); font-weight: 800; }
.ccost { font-size: 32px; line-height: 1; }
.cwhat { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; }
.no-power .corner { color: var(--fg); }
.kind { align-self: center; flex: 1; min-width: 0; color: var(--kc); font-family: var(--head); font-weight: 800; font-size: 25px; line-height: 1; cursor: help; }
.kind small { display: block; margin-top: 2px; color: var(--dim); font-family: var(--body); font-weight: 500; font-size: 12px; }
.route { align-self: center; display: flex; align-items: center; gap: 4px; color: var(--dim); }
.route button { font-size: 15px; font-weight: 700; padding: 0 6px; }
.close { align-self: center; padding-right: 10px !important; font-size: 16px !important; }
.choice { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; color: var(--dim); }

/* a row a card: header, place, direct or the ability, what it provides; alternate shades, the starter first and the most shaded */
.rows { display: flex; flex-direction: column; gap: 2px; }
.rows.pick { box-shadow: -3px 0 0 var(--ok); }
.prow, .srow { display: grid; align-items: center; gap: 5px; padding: 3px 5px; border-radius: 6px; background: var(--row-a); }
.prow { grid-template-columns: 119px 30px minmax(0, 1fr) 46px 12px; }
.prow:nth-child(even), .srow:nth-of-type(odd) { background: var(--row-b); }
.prow.starter { background: var(--row-st); }
.pcard { display: flex; justify-content: flex-end; }
.from { font-family: var(--head); font-weight: 600; font-size: 14px; color: var(--dim); white-space: nowrap; }
.use { min-width: 0; display: flex; flex-direction: column; gap: 2px; color: var(--dim); font-size: 13px; }
.use select { width: 100%; text-overflow: ellipsis; }
.gives { display: flex; flex-direction: column; align-items: flex-end; text-align: right; line-height: 1.05; white-space: nowrap; }
.amount { font-family: var(--head); font-weight: 800; font-size: 21px; }
.word { display: flex; flex-direction: column; align-items: flex-end; font-size: 12px; font-weight: 600; color: var(--dim); }
.word b { font-family: var(--head); font-size: 19px; font-weight: 800; color: var(--fg); line-height: 1; }
.hint { padding: 1px 5px 0; font-size: 12.5px; color: var(--dim); }

/* the total line: what is provided over what is needed */
.total { display: flex; flex-direction: column; gap: 3px; margin: 0 5px; padding-top: 4px; border-top: 2px solid var(--fg); }
.tline { display: flex; align-items: baseline; gap: 8px; }
.tline .label { flex: 1; font-size: 13px; color: var(--dim); }
.big { font-family: var(--head); font-weight: 800; font-size: 30px; line-height: 1; }
.need { font-family: var(--head); font-weight: 700; font-size: 20px; color: var(--dim); }
.mark { width: 14px; text-align: center; font-weight: 800; font-size: 19px; }
.mark.ok, .footer .ok { color: #5fe08a; } .mark.bad, .bad { color: #ff6a4d; } .mark.unknown { color: var(--dim); }

.section { display: flex; flex-direction: column; gap: 3px; padding-top: 7px; border-top: 1px solid var(--rule); }
.stitle { padding: 0 5px 2px; font-family: var(--head); font-weight: 700; font-size: 13px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--dim); }
.srow { grid-template-columns: 30px 119px 1fr 12px; }
.srow > :deep(.ch) { justify-self: end; }
.lab { font-family: var(--head); font-weight: 700; font-size: 15px; color: var(--dim); }
.cost { display: inline-flex; align-items: baseline; justify-content: flex-end; gap: 3px; font-family: var(--head); font-weight: 800; font-size: 20px; }
.cost small { font-family: var(--body); font-weight: 500; font-size: 12.5px; color: var(--dim); margin-right: 2px; }
.field-row { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; padding: 0 5px; }
.tops { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 5px; }
.action-panel button.top { display: flex; flex-direction: column; gap: 2px; padding: 3px 4px 4px; background: transparent; border: 1px solid transparent; border-radius: 6px; }
.action-panel button.top.on { border-color: #fff; background: rgba(255, 255, 255, 0.12); }
.top.short { opacity: 0.4; }
/* a Tile drawn, as printed: the Price in its coin */
.top.drawn { align-items: center; }
.top.drawn.short { opacity: 0.6; }
.tsvg :deep(svg) { display: block; width: 150px; height: 47px; filter: drop-shadow(0 0 3px rgb(0 0 0 / 0.5)); }
.top.drawn code { font-size: 11px; color: var(--dim); }
.tcap { display: flex; justify-content: space-between; align-items: baseline; font-family: var(--head); font-weight: 800; font-size: 17px; }

.footer { display: flex; align-items: center; gap: 10px; padding-top: 9px; border-top: 1px solid var(--rule); }
.status { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; font-size: 13px; color: var(--dim); }
.spend { display: inline-flex; align-items: center; gap: 4px; }
.spend :deep(.cube-pile) { font-size: 18px; }
.why { color: var(--fg); }
/* Perform: green when the Action is ready, grey else */
.action-panel button.perform { font-family: var(--head); font-weight: 800; font-size: 17px; padding: 7px 16px; border: 0; border-radius: 8px; background: #1fae50; color: #fff; box-shadow: 0 2px 0 #137535; }
.action-panel button.perform:hover:not(:disabled) { background: #25c25c; }
.action-panel button.perform:disabled { opacity: 1; background: var(--off); color: var(--off-fg); box-shadow: none; cursor: not-allowed; }
</style>
