// Cards and pile tops dragged on the pixel perfect board start actions: the drop names what the
// action plays on, the selection takes part as for the menu. A drop that allows more than one
// action asks which one. Pure UI: the Action panel shows what the engine refuses.
import { type ActionDecl, type ActionKind, canSettle, isActor, isTool, onField, type PlayerId, type Row, scenario, typeOf, type View } from '@8bitgalaxy/engine';
import { ACTION_KINDS } from './components/actions';
import { game } from './session';
import { addToDraft, inMyHand, type MenuItem, myTurn, type PileZone, setRecycled, startAction, startTakeoff, ui, where } from './ui';

const view = () => game.view as View;
const seat = () => game.seat as PlayerId;

/** What is dragged: a card in Hand or on the Field, or the top card of an own Factory or Lab pile */
export type Source = { kind: 'card'; uid: string } | { kind: 'pile'; zone: PileZone; pile: number; uid: string };

/** What is under the pointer at the drop, the most specific first */
export interface Target {
  pile?: { zone: PileZone; player: PlayerId; pile: number };
  card?: string;
  slot?: { star: string; row: Row; index: number };
  /** a Space tile */
  tile?: string;
  /** the Star of the slot, card or Star area */
  star?: string;
}

interface Intent extends MenuItem {
  kind: ActionKind | 'takeoff';
}

const DRAG = 6;

const drag = {
  src: null as Source | null,
  el: null as HTMLElement | null,
  start: { x: 0, y: 0 },
  moving: false,
  /** screen pixels to the card's own pixels: the board is scaled, a Home may be turned */
  inv: [1, 0, 0, 1],
  lifted: [] as { el: HTMLElement; z: string; position: string }[],
  over: null as Element | null,
};

/** Can the card be dragged now: in the own Turn, an own card or a wreck, see [[Recycle]] */
function draggable(uid: string): boolean {
  const v = view();
  const c = v.cards[uid];
  if (!c || !myTurn() || ui.mode === 'manual' || ui.choices.length) return false;
  if (inMyHand(uid)) return true;
  const loc = where(uid);
  return !!loc && onField(loc) && (c.owner === seat() || c.face === 'damaged');
}

/** A pointer down on a board card: a drag starts once it moves, else it stays a click */
export function grabCard(e: PointerEvent, uid: string): void {
  if (e.button !== 0 || e.shiftKey || !draggable(uid)) return;
  grab(e, { kind: 'card', uid }, e.currentTarget as HTMLElement);
}

/** A pointer down on an own Factory or Lab pile: its top card is dragged */
export function grabPile(e: PointerEvent, player: PlayerId, zone: PileZone, pile: number): void {
  if (e.button !== 0 || player !== seat() || !myTurn() || ui.mode === 'manual' || ui.choices.length) return;
  const cards = view().homes[player][zone][pile]?.cards ?? [];
  const uid = cards.at(-1);
  const el = uid ? (e.currentTarget as HTMLElement).querySelector<HTMLElement>(`[data-uid="${uid}"]`) : null;
  if (uid && el) grab(e, { kind: 'pile', zone, pile, uid }, el);
}

/** The grab holds the pointer: no text selected under it, no native drag of an image */
function grab(e: PointerEvent, src: Source, el: HTMLElement): void {
  e.stopPropagation();
  e.preventDefault();
  Object.assign(drag, { src, el, start: { x: e.clientX, y: e.clientY }, moving: false });
  addEventListener('pointermove', onMove);
  addEventListener('pointerup', onUp, { once: true });
  addEventListener('pointercancel', onCancel, { once: true });
  addEventListener('dragstart', noNative);
  addEventListener('selectstart', noNative);
}

const noNative = (e: Event) => e.preventDefault();

function onMove(e: PointerEvent): void {
  const dx = e.clientX - drag.start.x;
  const dy = e.clientY - drag.start.y;
  if (!drag.moving) {
    if (Math.hypot(dx, dy) <= DRAG) return;
    drag.moving = true;
    lift();
  }
  const [a, b, c, d] = drag.inv;
  drag.el!.style.translate = `${a * dx + b * dy}px ${c * dx + d * dy}px`;
  const { target, el } = targetAt(e.clientX, e.clientY);
  if (el !== drag.over) {
    drag.over?.classList.remove('pp-drop');
    drag.over = el;
  }
  if (el) el.classList.toggle('pp-drop', intents(drag.src!, target).length > 0);
}

function onUp(e: PointerEvent): void {
  const { src, moving } = drag;
  const { target } = moving ? targetAt(e.clientX, e.clientY) : { target: null };
  end();
  if (!moving || !src || !target) return;
  swallowClick();
  const list = intents(src, target);
  if (list.length === 1) list[0].run();
  else if (list.length > 1) ui.choices = list.map((x) => ({ ...x, run: () => ((ui.choices = []), x.run()) }));
}

function onCancel(): void {
  end();
}

function end(): void {
  removeEventListener('pointermove', onMove);
  removeEventListener('pointercancel', onCancel);
  removeEventListener('dragstart', noNative);
  removeEventListener('selectstart', noNative);
  drag.over?.classList.remove('pp-drop');
  drag.over = null;
  if (drag.moving) land();
  drag.src = null;
  drag.el = null;
  drag.moving = false;
}

/** The click a drag ends with is not a click on the card or the board under it */
function swallowClick(): void {
  const stop = (e: Event) => e.stopPropagation();
  addEventListener('click', stop, { capture: true, once: true });
  setTimeout(() => removeEventListener('click', stop, { capture: true }), 50);
}

/** The card follows the pointer over the board: it and the boxes it is in go on top, the pointer sees through it */
function lift(): void {
  const el = drag.el!;
  const center = () => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  // the card's axes on the screen, as the scaled and turned boxes around it draw them
  const c0 = center();
  el.style.translate = '100px 0px';
  const c1 = center();
  el.style.translate = '0px 100px';
  const c2 = center();
  el.style.translate = '';
  const ex = { x: (c1.x - c0.x) / 100, y: (c1.y - c0.y) / 100 };
  const ey = { x: (c2.x - c0.x) / 100, y: (c2.y - c0.y) / 100 };
  const det = ex.x * ey.y - ey.x * ex.y || 1;
  drag.inv = [ey.y / det, -ey.x / det, -ex.y / det, ex.x / det];
  drag.lifted = [];
  for (let a: HTMLElement | null = el; a && !a.classList.contains('Board'); a = a.parentElement) {
    drag.lifted.push({ el: a, z: a.style.zIndex, position: a.style.position });
    if (getComputedStyle(a).position === 'static') a.style.position = 'relative';
    a.style.zIndex = '1000';
  }
  el.style.pointerEvents = 'none';
  el.classList.add('pp-dragged');
  document.body.style.userSelect = 'none';
}

/** The card goes back: the play that follows puts it where it goes */
function land(): void {
  const el = drag.el!;
  el.style.translate = '';
  el.style.pointerEvents = '';
  el.classList.remove('pp-dragged');
  for (const x of drag.lifted) {
    x.el.style.zIndex = x.z;
    x.el.style.position = x.position;
  }
  drag.lifted = [];
  document.body.style.userSelect = '';
}

/** What the pointer is over, and the element that shows it takes the drop */
function targetAt(x: number, y: number): { target: Target; el: Element | null } {
  // the boxes lifted with the card overlap their neighbours: the topmost element of the board under them
  const lifted = new Set<Element>(drag.lifted.map((l) => l.el));
  const at = document.elementsFromPoint(x, y).find((e) => !lifted.has(e) && !drag.el?.contains(e));
  if (!at) return { target: {}, el: null };
  const pile = at.closest<HTMLElement>('[data-zone][data-pile]');
  if (pile) {
    const player = pile.closest<HTMLElement>('[data-player]')?.dataset.player as PlayerId | undefined;
    if (player) return { target: { pile: { zone: pile.dataset.zone as PileZone, player, pile: Number(pile.dataset.pile) } }, el: pile };
  }
  const card = at.closest<HTMLElement>('[data-uid]');
  const slot = at.closest<HTMLElement>('.Slot[data-star]');
  if (card && view().cards[card.dataset.uid!]) {
    const uid = card.dataset.uid!;
    const loc = where(uid);
    return { target: { card: uid, star: loc && onField(loc) ? loc.star : undefined }, el: card };
  }
  if (slot) {
    const star = slot.dataset.star!;
    const row = slot.dataset.row as Row | 'world';
    if (row === 'world') return { target: { star }, el: slot };
    return { target: { slot: { star, row, index: Number(slot.dataset.index) }, star }, el: slot };
  }
  const tile = at.closest<HTMLElement>('[data-tile]');
  if (tile) return { target: { tile: tile.dataset.tile }, el: tile };
  const area = at.closest('[data-star]');
  if (area) return { target: { star: area.getAttribute('data-star')! }, el: area };
  return { target: {}, el: null };
}

// --- what a drop starts

/**
 * The action of the kind with the cards: the drafted one when it is of this kind, they join it;
 * else a new one of the selection and the cards, as the menu starts it
 */
function draftOf(kind: ActionKind, cards: string[] = []): ActionDecl {
  const d = ui.draft;
  if (ui.mode === 'action' && d?.kind === kind) {
    for (const uid of cards) addToDraft(uid);
    return d;
  }
  ui.selected = [...new Set([...(ui.mode === 'idle' ? ui.selected : []), ...cards])];
  startAction(kind);
  return ui.draft!;
}

const intent = (kind: ActionKind | 'takeoff', run: () => void, label?: string): Intent => ({
  kind,
  label: label ?? (kind === 'takeoff' ? 'Take off' : ACTION_KINDS[kind]),
  // the dragged cards don't tell the Class yet, only the pages of Attack and Research do
  klass: kind === 'attack' ? 'M' : kind === 'research' ? 'S' : null,
  run,
});

const starOf = (uid: string): string | undefined => {
  const loc = where(uid);
  return loc && onField(loc) ? loc.star : undefined;
};

/** The first free Unit Slot of a Star */
const freeUnit = (star: string) => view().stars[star]?.units.indexOf(null) ?? -1;

const freeSlot = (t: Target) => !!t.slot && view().stars[t.slot.star]?.[t.slot.row][t.slot.index] === null;

/** The actions the drop of the source on the target can start */
export function intents(src: Source, t: Target): Intent[] {
  return src.kind === 'pile' ? pileIntents(src, t) : inMyHand(src.uid) ? handIntents(src.uid, t) : fieldIntents(src.uid, t);
}

/** A Lab top to a Factory pile is a Research, between Lab piles a Research or a Manage Shift, between Factory piles a Manage Shift */
function pileIntents(src: Extract<Source, { kind: 'pile' }>, t: Target): Intent[] {
  const v = view();
  const { zone, pile, uid } = src;
  if (t.pile) {
    if (t.pile.player !== seat()) return [];
    const to = t.pile.pile;
    if (zone === 'laboratory' && t.pile.zone === 'factory') return [intent('research', () => void (draftOf('research').research = { pile, toFactory: to }))];
    if (t.pile.zone !== zone || to === pile) return [];
    const shift = intent('manage', () => draftOf('manage').manage!.push({ op: zone === 'factory' ? 'factoryShift' : 'labShift', from: pile, to }), 'Manage: Shift');
    if (zone === 'factory') return [shift];
    return [intent('research', () => void (draftOf('research').research = { pile, toLab: to }), 'Research to the Lab'), shift];
  }
  if (zone !== 'factory') return [];
  const top = typeOf(v.cards[uid]);
  if (t.card) {
    const old = v.cards[t.card];
    const star = starOf(t.card);
    if (!old || !star) return [];
    const list: Intent[] = [];
    // a Ship with Settle turns into the Colony or Base, see [[Settle]]
    if ((top === 'Colony' || top === 'Base') && canSettle(v, seat(), t.card)) {
      list.push(intent('create', () => {
        const d = draftOf('create');
        d.create = { piles: [pile], settler: t.card, settlerTo: d.create?.settlerTo };
        d.destination = star;
      }, 'Create: Settle'));
    }
    // the new card replaces the old one of its Type on the Field, see [[Upgrade]] 3
    if (typeOf(old) === top && old.face === 'front') {
      list.push(intent('upgrade', () => {
        const d = draftOf('upgrade');
        d.upgrade = { old: t.card!, pile, oldTo: d.upgrade?.oldTo };
        d.destination = star;
      }));
    }
    return list;
  }
  const star = t.star;
  if (!star || (t.slot && !freeSlot(t))) return [];
  return [intent('create', () => {
    const d = draftOf('create');
    d.create!.piles.push(pile);
    d.destination = star;
    if (t.slot) d.slots = { ...d.slots, [uid]: t.slot.index };
  })];
}

/** A Hand Actor to a Unit Slot takes off, a Hand Tool goes with a Ship as its Cargo, see [[Takeoff]] */
function handIntents(uid: string, t: Target): Intent[] {
  const v = view();
  const c = v.cards[uid];
  if (isTool(c)) {
    if (ui.mode === 'takeoff' && (t.card === ui.takeoff.card || t.slot?.row === 'units')) {
      return [intent('takeoff', () => {
        ui.takeoff.cargo = uid;
        if (t.slot && freeSlot(t)) Object.assign(ui.takeoff, { star: t.slot.star, slot: t.slot.index });
      }, 'Take off: Cargo')];
    }
    if (t.card && inMyHand(t.card) && isActor(v.cards[t.card])) {
      const ship = t.card;
      return [intent('takeoff', () => {
        ui.selected = [uid];
        startTakeoff(ship);
      }, 'Take off: Cargo')];
    }
    return [];
  }
  if (!isActor(c) || t.card) return [];
  const star = t.slot?.star ?? t.star;
  if (!star || (t.slot && (t.slot.row !== 'units' || !freeSlot(t)))) return [];
  const slot = t.slot?.index ?? freeUnit(star);
  if (slot < 0) return [];
  return [intent('takeoff', () => {
    if (!(ui.mode === 'takeoff' && ui.takeoff.card === uid)) startTakeoff(uid);
    Object.assign(ui.takeoff, { star, slot });
  })];
}

/**
 * A Field card to a Factory pile is Recycled; a Unit onto a rival card Attacks, onto a Hidden one or
 * a hidden Space Explores; to another Star it Moves, the rival decides on Combat; to a free Slot of
 * its own Star an Actor Moves or is Shifted, a Structure is Shifted; a Tool or Colony onto a Ship of the drafted Move is its Cargo
 */
function fieldIntents(uid: string, t: Target): Intent[] {
  const v = view();
  const c = v.cards[uid];
  const own = c.owner === seat();
  if (t.pile) {
    if (t.pile.player !== seat() || t.pile.zone !== 'factory') return [];
    const to = t.pile.pile;
    return [intent('recycle', () => {
      const d = draftOf('recycle');
      setRecycled(uid);
      d.recycle = { card: uid, to: own ? to : undefined };
    })];
  }
  if (!own) return [];
  const from = starOf(uid);
  const d = ui.draft;
  if (t.card && ui.mode === 'action' && d?.kind === 'move' && (d.starter === t.card || d.participants.some((p) => p.card === t.card))) {
    if (isTool(c) || typeOf(c) === 'Colony') {
      return [intent('move', () => {
        d.cargo ??= [];
        if (!d.cargo.includes(uid)) d.cargo.push(uid);
      }, 'Move: Cargo')];
    }
  }
  if (t.card) {
    const target = v.cards[t.card];
    const star = starOf(t.card);
    if (!target || !star || target.owner === seat()) return star && star !== from ? [moveTo(uid, star)] : [];
    if (target.owner === scenario.GALAXY) return star !== from ? [moveTo(uid, star)] : [];
    if (!isActor(c) && !isTool(c)) return [];
    if (target.face === 'hidden') {
      return [intent('explore', () => {
        const x = draftOf('explore', [uid]);
        x.destination = star;
        x.target = { kind: 'card', card: t.card!, reveal: true };
      })];
    }
    return [intent('attack', () => void (draftOf('attack', [uid]).destination = star))];
  }
  if (t.tile) {
    const sp = v.spaces[t.tile];
    if (!sp || sp.revealed || !(isActor(c) || isTool(c))) return [];
    return [intent('explore', () => {
      const x = draftOf('explore', [uid]);
      x.destination = t.tile!;
      x.target = { kind: 'tile', id: t.tile! };
    })];
  }
  const star = t.star;
  if (!star) return [];
  if (star !== from) return [moveTo(uid, star, t.slot && freeSlot(t) && t.slot.row === rowOf(uid) ? t.slot.index : undefined)];
  // within its Star: to a free Slot of its row by a Manage Shift, an Actor by a Move first, see [[Move]] 2.1, [[Manage]] 2.2.1
  if (!t.slot || !freeSlot(t) || t.slot.row !== rowOf(uid)) return [];
  const slot = t.slot.index;
  const shift = intent('manage', () => {
    const x = draftOf('manage');
    x.manage!.push({ op: 'shift', card: uid, slot });
    x.destination = star;
  }, 'Manage: Shift');
  return isActor(c) ? [moveTo(uid, star, slot), shift] : [shift];
}

const rowOf = (uid: string): Row | undefined => {
  const loc = where(uid);
  return loc?.zone === 'slot' ? loc.row : undefined;
};

/** A Move of the card to the Star, into the Slot when one is given */
function moveTo(uid: string, star: string, slot?: number): Intent {
  return intent('move', () => {
    const d = draftOf('move', [uid]);
    d.destination = star;
    if (slot !== undefined) d.slots = { ...d.slots, [uid]: slot };
  });
}
