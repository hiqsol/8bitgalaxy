// Energy and Goods as cubes, see adr/0003-boost.md: piles pay a boost, a cube dragged or clicked
// onto a card boosts it. Pure UI: the engine says how much a card boosts and what pays.
import {
  type ActionDecl,
  type Boost,
  type BoostTo,
  boostRoom,
  buildPool,
  controller,
  goodsAt,
  goodsStar,
  type Klass,
  payingStars,
  type Tokens,
  validate,
  type View,
} from '@8bitgalaxy/engine';
import { reactive } from 'vue';
import { game } from './session';
import { takeoffMove, ui } from './ui';

/** Where a cube comes from: `e` Energy from Hand, else the Star whose Goods pay */
export type Origin = string;
export const ENERGY: Origin = 'e';

const view = () => game.view as View;
const seat = () => game.seat!;
const plain = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const goodsOf = (o: Origin) => (o === ENERGY ? undefined : o);
const originOf = (t: Tokens): Origin => t.goods ?? ENERGY;

/** A cube in the pointer: from a pile, or taken off a card */
export const cubes = reactive({
  /** the pile a click armed or a drag holds, '' for none */
  origin: '' as Origin | '',
  /** the card the cube is dragged off */
  from: '',
  dragging: false,
  x: 0,
  y: 0,
  /** why the last drop was refused */
  error: '',
  /** the cubes fade out on Perform */
  fading: false,
});

/** The play the cubes boost now: a drafted Action, a Takeoff, or the own card being added in Combat */
export function context(): 'action' | 'takeoff' | 'combat' | null {
  const v = game.view;
  if (!v) return null;
  if (v.combat) return v.combat.phase === 'commit' && v.combat.toAct === seat() && ui.combat.card ? 'combat' : null;
  if (ui.mode === 'action' && ui.draft) return 'action';
  if (ui.mode === 'takeoff' && ui.takeoff.card) return 'takeoff';
  return null;
}

/** The boost of an Action participant: the starter's or a participant's */
function holder(d: ActionDecl, uid: string): { get(): Boost | undefined; set(b: Boost | undefined): void } | null {
  if (d.starter && d.starter === uid) return { get: () => d.starterBoost, set: (b) => (d.starterBoost = b) };
  const p = d.participants.find((x) => x.card === uid);
  return p ? { get: () => p.boost, set: (b) => (p.boost = b) } : null;
}

/** The tokens on a card, by origin, in the order they came */
export function tokensOn(uid: string): Tokens[] {
  switch (context()) {
    case 'action':
      return holder(ui.draft!, uid)?.get()?.tokens ?? [];
    case 'takeoff': {
      const t = ui.takeoff;
      if (uid !== t.card) return [];
      return merge([...(t.energy ? [{ n: t.energy }] : []), ...t.boost]);
    }
    case 'combat': {
      const c = ui.combat;
      if (uid !== c.card) return [];
      const star = goodsStar(view().combat!, seat());
      return [...(c.boost ? [{ n: c.boost }] : []), ...(c.goods ? [{ n: c.goods, goods: star }] : [])];
    }
    default:
      return [];
  }
}

/** Tokens of one origin summed */
function merge(list: Tokens[]): Tokens[] {
  const by = new Map<Origin, number>();
  for (const t of list) by.set(originOf(t), (by.get(originOf(t)) ?? 0) + t.n);
  return [...by].map(([o, n]) => (o === ENERGY ? { n } : { n, goods: o }));
}

/** The cards that hold cubes in the play */
function holders(): string[] {
  switch (context()) {
    case 'action': {
      const d = ui.draft!;
      return [...(d.starter ? [d.starter] : []), ...d.participants.map((p) => p.card)];
    }
    case 'takeoff':
      return [ui.takeoff.card];
    case 'combat':
      return [ui.combat.card];
    default:
      return [];
  }
}

/** The tokens the play spends from an origin so far */
export const spent = (o: Origin): number =>
  holders().reduce((n, uid) => n + tokensOn(uid).reduce((m, t) => m + (originOf(t) === o ? t.n : 0), 0), 0);

/** The Stars whose Goods pay the play, of the seat: never a Disputed one, it has no controller */
export function payStars(): string[] {
  const v = view();
  const stars = (() => {
    switch (context()) {
      case 'action':
        return payingStars(ui.draft!);
      case 'takeoff':
        return ui.takeoff.star ? [ui.takeoff.star] : [];
      case 'combat':
        return [goodsStar(v.combat!, seat())];
      default:
        return [];
    }
  })();
  return stars.filter((s) => v.stars[s] && controller(v, s) === seat());
}

/** What is left in the pile */
export function left(o: Origin): number {
  const v = view();
  const has = o === ENERGY ? v.homes[seat()].energy : goodsAt(v, o);
  return has - (context() ? spent(o) : 0);
}

/** Can the pile pay a cube into the play now */
export const canPay = (o: Origin): boolean => !!context() && left(o) > 0 && (o === ENERGY || payStars().includes(o));

/** Why the pile can't pay now, null when it can */
function payRefusal(o: Origin): string | null {
  if (!context()) return 'no play to boost: start an Action or a Takeoff, or pick a card in Combat';
  if (o !== ENERGY && !payStars().includes(o))
    return payStars().length ? `the Goods of S${o} don't pay this play: only Goods at ${payStars().map((s) => `S${s}`).join(' or ')}` : 'no Goods pay this play';
  if (left(o) <= 0) return o === ENERGY ? 'no Energy left in Hand' : `no Goods left at S${o}`;
  return null;
}

/** What each Ability of the card can still take in the drafted Action, or why not; null when the draft can't tell */
export function rooms(uid: string): Record<BoostTo, number | string> | null {
  if (context() !== 'action') return null;
  try {
    return boostRoom(view(), seat(), plain(ui.draft!), uid);
  } catch {
    return null;
  }
}

const TOS: BoostTo[] = ['power', 'range', 'capacity'];

/** The Abilities the card can boost in the drafted Action: those it gives some of */
export function boostable(uid: string): BoostTo[] {
  const r = rooms(uid);
  if (!r) return [];
  const has = holder(ui.draft!, uid)?.get();
  return TOS.filter((to) => typeof r[to] === 'number' && (r[to] as number) + (has?.to === to ? count(has.tokens) : 0) > 0);
}

const count = (tokens: Tokens[]) => tokens.reduce((n, t) => n + t.n, 0);

/** Why a cube can't go on the card, null when it can */
export function refusal(uid: string, o: Origin): string | null {
  const why = payRefusal(o);
  if (why) return why;
  switch (context()) {
    case 'action': {
      const h = holder(ui.draft!, uid);
      if (!h) return 'a cube goes on a card of the Action: the starter or a participant';
      const r = rooms(uid);
      if (!r) return 'the Action is not ready to boost: pick its starter and participants first';
      const has = h.get();
      const to = has?.to ?? boostable(uid)[0];
      if (!to) return String(r.power);
      const room = r[to];
      if (typeof room === 'string') return room;
      return room > 0 ? null : `the card is full: it boosts ${to === 'power' ? 'Power' : to === 'range' ? 'Range' : 'Capacity'} by up to what it gives`;
    }
    case 'takeoff':
      if (uid !== ui.takeoff.card) return 'a cube goes on the card taking off';
      if (!ui.takeoff.star) return 'click a free Unit Slot first: Goods and Energy go to that Star';
      return takeoffWith(o) ? null : takeoffWhy(o);
    case 'combat': {
      if (uid !== ui.combat.card) return 'in a Combat only the card being added takes cubes';
      return validate(view(), seat(), combatMove(o)) ?? null;
    }
    default:
      return 'no play to boost';
  }
}

/** The Combat add with one more cube from the origin */
function combatMove(o?: Origin) {
  const c = ui.combat;
  return { type: 'combatAdd' as const, card: c.card, end: c.end, use: c.use, boost: c.boost + (o === ENERGY ? 1 : 0), goods: c.goods + (o && o !== ENERGY ? 1 : 0) };
}

/**
 * The Takeoff with one more cube: Energy is carried into Goods, and when the Cargo is over the
 * Capacity one more Energy boosts it, 2 for 1; Goods of the Star boost the Capacity, see [[Takeoff]] 4
 */
function takeoffWith(o: Origin): { energy: number; boost: Tokens[] } | null {
  const t = ui.takeoff;
  const tries =
    o === ENERGY
      ? [
          { energy: t.energy + 1, boost: t.boost },
          { energy: t.energy + 1, boost: merge([...t.boost, { n: 1 }]) },
        ]
      : [{ energy: t.energy, boost: merge([...t.boost, { n: 1, goods: o }]) }];
  return tries.find((x) => !validate(view(), seat(), { ...takeoffMove(), ...x })) ?? null;
}

function takeoffWhy(o: Origin): string {
  const t = ui.takeoff;
  const x = o === ENERGY ? { energy: t.energy + 1, boost: merge([...t.boost, { n: 1 }]) } : { energy: t.energy, boost: merge([...t.boost, { n: 1, goods: o }]) };
  return validate(view(), seat(), { ...takeoffMove(), ...x }) ?? 'the card is full';
}

/** Put a cube from the origin on the card: the refusal, null when it went there */
export function addCube(uid: string, o: Origin): string | null {
  const why = refusal(uid, o);
  cubes.error = why ?? '';
  if (why) return why;
  switch (context()) {
    case 'action': {
      const h = holder(ui.draft!, uid)!;
      const has = h.get();
      h.set({ to: has?.to ?? boostable(uid)[0], tokens: merge([...(has?.tokens ?? []), { n: 1, goods: goodsOf(o) }]) });
      break;
    }
    case 'takeoff':
      Object.assign(ui.takeoff, takeoffWith(o));
      break;
    case 'combat':
      if (o === ENERGY) ui.combat.boost++;
      else ui.combat.goods++;
      break;
  }
  return null;
}

/** Take the last cube off the card, back to its pile: the origin, '' when it had none */
export function takeCube(uid: string): Origin | '' {
  const list = tokensOn(uid);
  const last = list.at(-1);
  if (!last) return '';
  const o = originOf(last);
  switch (context()) {
    case 'action': {
      const h = holder(ui.draft!, uid)!;
      const b = h.get()!;
      const tokens = b.tokens.map((t) => ({ ...t }));
      const i = tokens.findLastIndex((t) => originOf(t) === o);
      if (--tokens[i].n === 0) tokens.splice(i, 1);
      h.set(tokens.length ? { to: b.to, tokens } : undefined);
      break;
    }
    case 'takeoff': {
      const t = ui.takeoff;
      if (o === ENERGY && t.energy) {
        t.energy--;
        // the extra Energy that boosted the Capacity goes back too, when it is no longer needed
        const less = less1(t.boost, ENERGY);
        if (count(t.boost) && !validate(view(), seat(), { ...takeoffMove(), boost: less })) t.boost = less;
      } else t.boost = less1(t.boost, o);
      break;
    }
    case 'combat':
      if (o === ENERGY) ui.combat.boost = Math.max(0, ui.combat.boost - 1);
      else ui.combat.goods = Math.max(0, ui.combat.goods - 1);
      break;
  }
  cubes.error = '';
  return o;
}

function less1(tokens: Tokens[], o: Origin): Tokens[] {
  const list = tokens.map((t) => ({ ...t }));
  const i = list.findLastIndex((t) => originOf(t) === o);
  if (i < 0) return list;
  if (--list[i].n === 0) list.splice(i, 1);
  return list;
}

/** Change what an Action participant boosts: its cubes stay, as many as the new Ability takes */
export function setBoostTo(uid: string, to: BoostTo): void {
  const h = ui.draft && holder(ui.draft, uid);
  const b = h?.get();
  if (!h || !b || b.to === to) return;
  h.set({ to, tokens: b.tokens });
  const r = rooms(uid);
  const room = r?.[to];
  let over = typeof room === 'number' ? -room : count(b.tokens);
  while (over-- > 0) takeCube(uid);
}

/** The letter a boost adds to, as the number on the cubes is colored: the Class for Power, `r` Range, `l` Capacity */
export function boostLetter(uid: string): Klass | 'r' | 'l' | 'c' {
  switch (context()) {
    case 'action': {
      const b = holder(ui.draft!, uid)?.get();
      if (b?.to === 'range') return 'r';
      if (b?.to === 'capacity') return 'l';
      return klassOf() ?? 'c';
    }
    case 'takeoff':
      return 'l';
    case 'combat':
      return 'M';
    default:
      return 'c';
  }
}

/** The Class of the drafted Action, for the color of a Power boost */
export function klassOf(): Klass | null {
  try {
    return buildPool(view(), seat(), plain(ui.draft!)).klass;
  } catch {
    return null;
  }
}

// --- drag and drop, mouse and touch; a click on a pile, then on a card, does the same

const DRAG = 6;
let start = { x: 0, y: 0 };

/** A pointer down on a pile: a drag starts once it moves, a click arms the pile */
export function grabPile(e: PointerEvent, o: Origin): void {
  e.stopPropagation();
  if (cubes.origin === o && !cubes.from) {
    cubes.origin = '';
    return;
  }
  const why = payRefusal(o);
  if (why) {
    cubes.error = why;
    return;
  }
  grab(e, o, '');
}

/** A pointer down on the cubes of a card: dragged off, a cube goes back; clicked, one goes back */
export function grabCard(e: PointerEvent, uid: string): void {
  e.stopPropagation();
  const last = tokensOn(uid).at(-1);
  if (!last) return;
  grab(e, originOf(last), uid);
}

function grab(e: PointerEvent, o: Origin, from: string): void {
  e.preventDefault();
  start = { x: e.clientX, y: e.clientY };
  Object.assign(cubes, { origin: o, from, dragging: false, x: e.clientX, y: e.clientY, error: '' });
  addEventListener('pointermove', onMove);
  addEventListener('pointerup', onUp, { once: true });
  addEventListener('pointercancel', onCancel, { once: true });
}

function onMove(e: PointerEvent): void {
  cubes.x = e.clientX;
  cubes.y = e.clientY;
  if (!cubes.dragging && Math.hypot(e.clientX - start.x, e.clientY - start.y) > DRAG) cubes.dragging = true;
}

/** The card or panel row under the pointer that takes cubes */
function targetAt(x: number, y: number): string | null {
  const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-boost], [data-uid]');
  return el?.dataset.boost ?? el?.dataset.uid ?? null;
}

/** The click a drag ends with is not a click on the card or the board under it */
function swallowClick(): void {
  const stop = (e: Event) => e.stopPropagation();
  addEventListener('click', stop, { capture: true, once: true });
  setTimeout(() => removeEventListener('click', stop, { capture: true }), 50);
}

function onUp(e: PointerEvent): void {
  removeEventListener('pointermove', onMove);
  removeEventListener('pointercancel', onCancel);
  const { origin, from, dragging } = cubes;
  if (!origin) return;
  if (dragging) swallowClick();
  if (!dragging) {
    // a click: on a card a cube goes back, on a pile the pile is armed for a card click
    if (from) {
      takeCube(from);
      cubes.origin = '';
    }
    cubes.from = '';
    return;
  }
  const uid = targetAt(e.clientX, e.clientY);
  if (from && uid !== from) takeCube(from);
  if (uid && uid !== from) addCube(uid, origin);
  else if (!from && !uid) cubes.error = '';
  drop();
}

function onCancel(): void {
  removeEventListener('pointermove', onMove);
  drop();
}

/** The cube leaves the pointer */
export function drop(): void {
  Object.assign(cubes, { origin: '', from: '', dragging: false });
}

/** A card click with an armed pile puts a cube on it, true when the click is taken */
export function clickWithCube(uid: string): boolean {
  if (!cubes.origin || cubes.dragging || cubes.from) return false;
  addCube(uid, cubes.origin);
  return true;
}

/** Does the card glow as one a cube can go on */
export const takes = (uid: string): boolean => !!cubes.origin && !cubes.from && holders().includes(uid) && refusal(uid, cubes.origin) === null;

/** Can the card take the cube being dragged off another one */
export const takesMoved = (uid: string): boolean => !!cubes.from && cubes.dragging && uid !== cubes.from && holders().includes(uid);

/** The tint of an origin: Energy, or Goods of a Star */
export const tintOf = (o: Origin) => (o === ENERGY ? 'energy' : 'goods');

/** The name of an origin: `Energy`, `Goods S21` */
export const originName = (o: Origin) => (o === ENERGY ? 'Energy' : `Goods S${o}`);

/** Cubes fade out, then the play goes */
export async function fadeThen<T>(go: () => Promise<T>): Promise<T> {
  if (!holders().some((uid) => tokensOn(uid).length)) return go();
  cubes.fading = true;
  await new Promise((r) => setTimeout(r, 300));
  try {
    return await go();
  } finally {
    cubes.fading = false;
  }
}
