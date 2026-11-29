<script setup lang="ts">
import { actionNeed, buildPool, type BoostTo, canSettle, deposits, isWild, onField, distance, type EndName, extractGain, prepareAction, recycleGoods, recycleLevel, recycleRefusal, sizeOf, type SupportUse } from '@8bitgalaxy/engine';
import { computed, watch } from 'vue';
import { boostable, cubes, ENERGY, setBoostTo, takeCube, tintOf, tokensOn } from '../cubes';
import { cardName, ENDS, KLASS_NAMES, USES, useText } from '../format';
import { game } from '../session';
import { actionError, isRemote, reset, setSettler, submitAction, ui, where } from '../ui';
import { ACTION_HINTS, ACTION_KINDS } from './actions';
import CubePile from './CubePile.vue';

// The Action panel of adr/0003-boost.md: the route, what the Action needs against what it is
// given, what the boosts spend, a row a participant with its boost; cubes are dragged onto them.
const view = computed(() => game.view!);
const seat = computed(() => game.seat!);
const d = computed(() => ui.draft!);
const name = (uid: string) => cardName(view.value.cards[uid]);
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
const klass = computed(() => pool.value?.klass ?? null);

const fmtD = (n: number) => (n === Infinity ? '∞' : n);
const mark = (ok: boolean) => (ok ? '✓' : '✗');

/** The requirements of the Action, needed against given: Power of its Class, Range of each Group, Capacity for Cargo */
const needs = computed(() => {
  const p = pool.value;
  if (!p) return [];
  const list: { text: string; ok: boolean; klass?: string }[] = [];
  const n = need.value;
  if (n) list.push({ text: `${n.klass} ${p.power[n.klass]} / ${n.cost}`, ok: p.power[n.klass] >= n.cost, klass: n.klass });
  if (d.value.source !== d.value.destination)
    for (const g of p.groups) {
      const dist = distance(view.value, g.star, d.value.destination);
      list.push({ text: `range ${g.range} / ${fmtD(dist)}${p.groups.length > 1 ? ` at ${g.star}` : ''}`, ok: dist <= g.range });
    }
  const cargo = d.value.kind === 'move' ? (d.value.cargo ?? []) : [];
  if (cargo.length) {
    const size = cargo.reduce((s, uid) => s + sizeOf(view.value.cards[uid]), 0);
    list.push({ text: `capacity ${p.capacity} / ${size}`, ok: p.capacity >= size });
  }
  return list;
});

/** What the boosts spend: `⚡2 ▣1 S21` */
const spends = computed(() => {
  const s = pool.value?.spend;
  if (!s) return [];
  return [...(s.energy ? [{ o: ENERGY, n: s.energy, text: '' }] : []), ...Object.entries(s.goods).map(([star, n]) => ({ o: star, n, text: `S${star}` }))];
});

const error = computed(() => actionError());

/** participants that can Settle into their Star */
const settlers = computed(() => d.value.participants.map((p) => p.card).filter((uid) => canSettle(view.value, seat.value, uid)));
const handStars = computed(() => [d.value.source, ...Object.keys(view.value.stars).filter((s) => s !== d.value.source)]);

interface RowView {
  uid: string;
  starter: boolean;
  /** `hand` or the Star */
  from: string;
  /** a Hand card: End and use in one select */
  hand: boolean;
  remote: boolean;
  hidden: boolean;
  end?: EndName;
  use?: SupportUse;
}

const rows = computed<RowView[]>(() => {
  const r = d.value;
  const row = (uid: string, starter: boolean, end?: EndName, use?: SupportUse): RowView => {
    const loc = where(uid);
    const hand = loc?.zone === 'hand';
    return {
      uid,
      starter,
      from: hand ? 'hand' : loc && onField(loc) ? loc.star : '',
      hand,
      remote: !starter && !hand && isRemote({ card: uid }),
      hidden: view.value.cards[uid]?.face === 'hidden',
      end,
      use,
    };
  };
  return [
    ...(r.starter ? [row(r.starter, true, r.starterEnd, r.starterUse)] : []),
    ...r.participants.map((p) => row(p.card, false, p.end, p.use)),
  ];
});

/** The End and use of a Hand card in one select: `Strong·2p` */
const handOptions = (uid: string) =>
  ENDS.flatMap((end) => USES.map((use) => ({ value: `${end}|${use}`, text: `${end === 'strong' ? 'Strong' : 'Weak'}·${useText(view.value, uid, end, use)}` }))).filter(
    (o) => !o.text.includes('·no '),
  );

function setHand(row: RowView, value: string) {
  const [end, use] = value.split('|') as [EndName, SupportUse];
  if (row.starter) {
    d.value.starterEnd = end;
    d.value.starterUse = use;
    return;
  }
  const p = d.value.participants.find((x) => x.card === row.uid);
  if (p) Object.assign(p, { end, use });
}

function setUse(uid: string, use: SupportUse) {
  const p = d.value.participants.find((x) => x.card === uid);
  if (p) p.use = use;
}

const participant = (uid: string) => d.value.participants.find((x) => x.card === uid);

function removeRow(row: RowView) {
  if (row.starter) {
    d.value.starter = '';
    d.value.starterBoost = undefined;
    return;
  }
  const i = d.value.participants.findIndex((p) => p.card === row.uid);
  if (i >= 0) d.value.participants.splice(i, 1);
}

const boostOf = (uid: string) => (d.value.starter === uid ? d.value.starterBoost : participant(uid)?.boost);
const TO_TEXT: Record<BoostTo, string> = { power: 'power', range: 'range', capacity: 'capacity' };
const toText = (to: BoostTo) => (to === 'power' ? (klass.value ?? 'power') : TO_TEXT[to]);
const boostColor = (uid: string) => (boostOf(uid)?.to === 'power' || !boostOf(uid) ? (klass.value ?? undefined) : undefined);

function onBoostTo(uid: string, e: Event) {
  setBoostTo(uid, (e.target as HTMLSelectElement).value as BoostTo);
}

const status = computed(() => cubes.error || error.value);

const KIND_TITLES: Partial<Record<string, string>> = {
  move: 'Cargo',
  explore: 'Target',
  research: 'Laboratory',
  create: 'Factory',
  upgrade: 'Upgrade',
  recover: 'Recover',
  extract: 'Deposits',
  recycle: 'Recycle',
  manage: 'Operations',
};

/** The Deposits at the Destination of the Resource taken and the gain: the Power of the Action's Class, up to them, Goods up to the room at the Source */
const extracted = computed(() => extractGain(view.value, seat.value, plain(), pool.value && klass.value ? pool.value.power[klass.value] : 0));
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
/** The Factory pile an own recycled card goes to, of the player's choice, by default the first, see [[Destroy]] 1.1 */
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
</script>

<template>
  <div class="panel action-panel">
    <div class="title">
      <h2>{{ ACTION_KINDS[d.kind].toUpperCase() }}<template v-if="klass"> · <span :class="`k-${klass}`">{{ KLASS_NAMES[klass] }}</span></template></h2>
      <button class="close" title="Esc" @click="reset">✕</button>
    </div>
    <p class="hint muted">{{ ACTION_HINTS[d.kind] }}</p>

    <div class="route">
      <button :class="{ on: ui.pick === 'source' }" title="pick the Source" @click="ui.pick = 'source'">{{ d.source }}</button>
      <span>━━▶</span>
      <button :class="{ on: ui.pick === 'destination' }" title="pick the Destination" @click="ui.pick = 'destination'">{{ d.destination }}</button>
    </div>
    <div v-if="choosesConquest" class="row" title="a Wild Star: attack the rival's cards there, or conquer it against the Ancients">
      attack
      <label><input type="radio" :checked="!d.conquest" @change="d.conquest = undefined" /> the rival</label>
      <label><input type="radio" :checked="!!d.conquest" @change="d.conquest = true" /> the Ancients: conquest</label>
    </div>
    <div class="needs">
      <span v-for="(n, i) in needs" :key="i" :class="n.ok ? 'ok' : 'error'">
        <span :class="n.klass ? `k-${n.klass}` : ''">{{ n.text }}</span> {{ mark(n.ok) }}
      </span>
      <span v-if="!needs.length" class="muted">needs: pick the starter and the target</span>
    </div>
    <div v-if="spends.length" class="spends">
      spends
      <span v-for="s in spends" :key="s.o" class="spend"><CubePile :n="s.n" :tint="tintOf(s.o)" /> {{ s.text }}</span>
    </div>

    <div class="rows" :class="{ pick: ui.pick === 'participant' }" title="click your cards on the Field or in Hand to add them" @click="ui.pick = 'participant'">
      <div v-for="r in rows" :key="r.uid" class="prow" :data-boost="r.uid">
        <span class="star-mark">{{ r.starter ? '★' : '' }}</span>
        <span class="pname">{{ name(r.uid) }}</span>
        <span class="from muted">{{ r.from }}</span>
        <span class="gives">
          <select v-if="r.hand" :value="`${r.end}|${r.use}`" title="End and what it gives" @click.stop @change="setHand(r, ($event.target as HTMLSelectElement).value)">
            <option v-for="o in handOptions(r.uid)" :key="o.value" :value="o.value">{{ o.text }}</option>
          </select>
          <select v-else-if="r.remote" :value="participant(r.uid)?.use" title="what it gives" @click.stop @change="setUse(r.uid, ($event.target as HTMLSelectElement).value as SupportUse)">
            <option v-for="u in USES" :key="u" :value="u">{{ useText(view, r.uid, undefined, u) }}</option>
          </select>
          <span v-else class="muted">{{ r.hidden ? 'hidden' : 'direct' }}</span>
          <select v-if="!r.starter && r.hand && participant(r.uid)?.use === 'range'" v-model="participant(r.uid)!.group" title="the group it adds Range to" @click.stop>
            <option :value="undefined">group at {{ d.source }}</option>
            <option v-for="s in handStars.slice(1)" :key="s" :value="s">group at {{ s }}</option>
          </select>
        </span>
        <span class="boost">
          <span v-for="t in tokensOn(r.uid)" :key="t.goods ?? 'e'" class="bpile" title="click to take a cube back" @click.stop="takeCube(r.uid)">
            <CubePile :n="t.n" :tint="tintOf(t.goods ?? ENERGY)" :letter="boostColor(r.uid)" />
          </span>
          <select v-if="boostable(r.uid).length > 1" :value="boostOf(r.uid)?.to ?? boostable(r.uid)[0]" title="what the cubes boost" @click.stop @change="onBoostTo(r.uid, $event)">
            <option v-for="to in boostable(r.uid)" :key="to" :value="to">{{ toText(to) }}</option>
          </select>
          <span v-else-if="tokensOn(r.uid).length" class="muted">{{ toText(boostOf(r.uid)!.to) }}</span>
          <span v-else class="muted">·</span>
        </span>
        <button class="x" title="take it out of the Action" @click.stop="removeRow(r)">✕</button>
      </div>
      <div v-if="!d.starter" class="muted">click an Actor in your Hand or a Field card with Starter</div>
      <div v-else-if="!d.participants.length" class="muted">click your cards on the Field or in Hand to add them</div>
    </div>

    <div v-if="KIND_TITLES[d.kind]" class="section">
      <div class="stitle">{{ KIND_TITLES[d.kind] }}</div>

      <template v-if="d.kind === 'move'">
        <div class="field-row">
          <button :class="{ on: ui.pick === 'cargo' }" @click="ui.pick = 'cargo'">pick</button>
          <span class="muted">{{ d.cargo?.map(name).join(', ') || 'no Cargo' }}</span>
        </div>
      </template>

      <template v-if="d.kind === 'explore'">
        <div class="field-row">
          <button :class="{ on: ui.pick === 'target' }" @click="ui.pick = 'target'">pick a hidden card</button>
          <span v-if="d.target?.kind === 'tile'">tile {{ d.target.id }}</span>
          <template v-else-if="d.target?.kind === 'card'">
            {{ name(d.target.card) }}
            <label><input v-model="d.target.reveal" type="checkbox" /> reveal to all</label>
          </template>
          <span v-else class="muted">or click a hidden tile</span>
        </div>
      </template>

      <template v-if="d.kind === 'research' && d.research">
        <div class="field-row">
          pile {{ d.research.pile + 1 }}
          <select :value="researchTo" title="the pile the card goes to" @change="setResearchTo">
            <option v-for="(_, i) in view.homes[seat].factory" :key="`f${i}`" :value="`f${i}`">to Factory {{ i + 1 }}</option>
            <option v-for="(_, i) in view.homes[seat].laboratory" :key="`l${i}`" :value="`l${i}`" :disabled="i === d.research.pile">to Laboratory {{ i + 1 }}</option>
          </select>
        </div>
      </template>

      <template v-if="d.kind === 'create' && d.create">
        <div v-if="settlers.length || d.create.settler" class="field-row">
          <select :value="d.create.settler ?? ''" title="a Ship with Settle turns into a Colony or a Base in its Star, no Hub" @change="setSettler(($event.target as HTMLSelectElement).value || undefined)">
            <option value="">at a Hub</option>
            <option v-for="uid in settlers" :key="uid" :value="uid">Settle {{ name(uid) }}</option>
          </select>
          <select v-if="d.create.settler" v-model="d.create.settlerTo" title="the Factory pile the Ship goes to">
            <option v-for="(_, i) in view.homes[seat].factory" :key="i" :value="i === 0 ? undefined : i">Ship → Factory {{ i + 1 }}</option>
          </select>
        </div>
        <div class="field-row">
          <span v-for="(p, i) in d.create.piles" :key="i">Factory {{ p + 1 }} <button @click="d.create.piles.splice(i, 1)">✕</button></span>
          <span v-if="!d.create.piles.length" class="muted">click Factory piles</span>
        </div>
      </template>

      <template v-if="d.kind === 'upgrade'">
        <div class="field-row">
          <button :class="{ on: ui.pick === 'old' }" @click="ui.pick = 'old'">pick</button>
          <span>{{ d.upgrade?.old ? name(d.upgrade.old) : 'the old card on the Field' }}</span>
          <span v-if="d.upgrade">from Factory {{ d.upgrade.pile + 1 }}</span>
          <select v-if="d.upgrade?.old" v-model="d.upgrade.oldTo" title="the Factory pile the old card goes to">
            <option v-for="(_, i) in view.homes[seat].factory" :key="i" :value="i === 0 ? undefined : i">old → Factory {{ i + 1 }}</option>
          </select>
        </div>
      </template>

      <template v-if="d.kind === 'recover'">
        <div class="field-row">
          <button :class="{ on: ui.pick === 'recover' }" @click="ui.pick = 'recover'">pick</button>
          <span>{{ d.recover ? name(d.recover.card) : 'a Damaged card' }}</span>
        </div>
      </template>

      <template v-if="d.kind === 'extract'">
        <div v-if="bothResources" class="field-row" title="Power converts to one Resource: Energy to Hand, Goods to the Source">
          take
          <label><input type="radio" :checked="extracted.resource === 'energy'" @change="d.resource = 'energy'" /> Energy</label>
          <label><input type="radio" :checked="extracted.resource === 'goods'" @change="d.resource = 'goods'" /> Goods</label>
        </div>
        <div class="field-row">
          <span v-for="x in extracted.deposits" :key="x.uid">{{ name(x.uid) }} +{{ x.n }}{{ extracted.resource === 'energy' ? 'e' : 'g' }}</span>
          <span v-if="!extracted.deposits.length" class="muted">no Deposit of yours at the Destination</span>
        </div>
        <div v-if="extracted.deposits.length" class="field-row">
          <template v-if="extracted.resource === 'energy'">⚡ +{{ extracted.gain }} of {{ extracted.total }}</template>
          <template v-else>+{{ extracted.gain }} Goods of {{ extracted.total }} to S{{ d.source }}, room {{ extracted.room }}</template>
        </div>
      </template>

      <template v-if="d.kind === 'recycle'">
        <div class="field-row">
          <button :class="{ on: ui.pick === 'recycle' }" @click="ui.pick = 'recycle'">pick</button>
          <span>{{ recycled ? name(recycled.uid) : 'a card on the Field, a wreck' }}</span>
          <select v-if="recycled?.own && !recycled.refusal" :value="recycleTo" title="the Factory pile it goes to" @change="setRecycleTo">
            <option v-for="(_, i) in view.homes[seat].factory" :key="i" :value="i">→ Factory {{ i + 1 }}</option>
          </select>
        </div>
        <div v-if="recycled?.refusal" class="field-row error">{{ recycled.refusal }}</div>
        <div v-else-if="recycled" class="field-row">
          <CubePile v-if="recycled.goods" :n="recycled.goods" :tint="tintOf(recycled.star)" /> +{{ recycled.goods }} of {{ recycled.level }} at S{{ recycled.star }}
          <span v-if="recycled.goods < recycled.level" class="muted">the Star Capacity holds no more</span>
        </div>
      </template>

      <template v-if="d.kind === 'manage'">
        <div class="field-row">
          <button :class="{ on: ui.pick === 'rotate' }" @click="ui.pick = 'rotate'">rotate</button>
          <button :class="{ on: ui.pick === 'shift' }" @click="ui.pick = 'shift'">shift</button>
        </div>
        <div v-for="(op, i) in d.manage" :key="i" class="field-row">
          <span v-if="op.op === 'rotate'">rotate {{ name(op.card) }}</span>
          <span v-else-if="op.op === 'shift'">shift {{ name(op.card) }} to slot {{ op.slot + 1 }}</span>
          <span v-else>{{ op.op === 'labShift' ? 'Laboratory' : 'Factory' }} pile {{ op.from + 1 }} → {{ op.to < 0 ? '(click a pile)' : op.to + 1 }}</span>
          <button @click="d.manage!.splice(i, 1)">✕</button>
        </div>
        <div class="muted">rotate: click a card; shift: click a Structure, then a free Slot; piles: click two piles</div>
      </template>
    </div>

    <div class="footer">
      <span class="status" :class="status ? 'error' : 'ok'">{{ status ? `✗ ${status}` : '✓ ready' }}</span>
      <button class="primary" :disabled="!!error" title="Enter" @click="submitAction">Perform ⏎</button>
    </div>
  </div>
</template>

<style scoped>
.action-panel { position: relative; display: flex; flex-direction: column; gap: 6px; margin-top: 12px; padding-top: 16px; }
/* the title breaks the top border */
.title { position: absolute; left: 10px; right: 10px; top: -10px; line-height: 20px; display: flex; justify-content: space-between; align-items: center; pointer-events: none; }
.title > * { pointer-events: auto; background: var(--bg, #000); padding: 0 6px; }
.title h2 { margin: 0; font-size: 14px; line-height: 20px; }
.close { padding: 0 6px; }
.hint { margin: 0; font-size: 15px; }
.route { display: flex; gap: 6px; align-items: center; }
.route button { min-width: 3em; }
.needs { display: flex; gap: 14px; flex-wrap: wrap; font-size: 1.1em; }
.spends { display: flex; gap: 8px; align-items: center; font-size: 20px; }
.spend { display: inline-flex; gap: 4px; align-items: center; font-size: 16px; }
.spends :deep(.cube-pile) { font-size: 22px; }
.rows { border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); padding: 4px 0; display: flex; flex-direction: column; gap: 3px; }
.rows.pick { box-shadow: inset 2px 0 0 var(--ok); }
.prow { display: grid; grid-template-columns: 1em minmax(4em, auto) 2.6em 1fr auto auto; gap: 4px; align-items: center; border-radius: 3px; }
.prow:hover { background: rgba(255, 255, 255, 0.05); }
.from { font-size: 0.9em; }
.gives { display: flex; gap: 4px; flex-wrap: wrap; }
.boost { display: flex; gap: 4px; align-items: center; justify-content: flex-end; }
.bpile { cursor: pointer; font-size: 20px; }
.x { padding: 0 4px; }
.section { position: relative; border-bottom: 1px solid var(--line); padding: 10px 0 6px; display: flex; flex-direction: column; gap: 4px; }
.stitle { position: absolute; top: -0.7em; left: 10px; background: var(--bg, #000); padding: 0 6px; color: var(--muted); }
.field-row { display: flex; gap: 6px; align-items: center; flex-wrap: wrap; }
.footer { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.status { min-height: 1.2em; }
</style>
