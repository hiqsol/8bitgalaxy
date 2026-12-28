// Interaction state: what the next click means. Pure UI, the rules stay in the engine.
import {
  type ActionDecl,
  type ActionKind,
  actionRoute,
  buildPool,
  canSettle,
  contribution,
  controller,
  deposits,
  endOf,
  type EndName,
  immediateTechs,
  isActiveFor,
  onField,
  isActor,
  isFieldStarter,
  isTool,
  locate,
  type Location,
  type Move,
  offeredActions,
  type Participant,
  type PlayerId,
  type Resource,
  type Row,
  type SupportUse,
  type Tokens,
  typeOf,
  type View,
  isUnknown,
  isWild,
  type Klass,
  landingRefusal,
  prepareAction,
  printedOf,
  type Route,
  spaceOffers,
  validate,
} from '@8bitgalaxy/engine';
import { computed, reactive, watch } from 'vue';
import { ACTION_KINDS } from './components/actions';
import { clickWithCube, cubes, drop, fadeThen, takes, takesMoved } from './cubes';
import { cardName } from './format';
import { keyOf } from './keys';
import { PP } from './look';
import { cancelCover, game, goReplay, passCover, playReplay, replay, replayTurn, send } from './session';

/** What a click on the board picks while an action is drafted */
export type Pick = 'participant' | 'source' | 'destination' | 'cargo' | 'target' | 'recover' | 'recycle' | 'old' | 'rotate' | 'shift' | 'land' | 'teleport' | 'route';

export const ui = reactive({
  /** card shown in the inspector */
  inspect: null as string | null,
  /** the Space tile shown in the inspector, on a hover in the badge skin */
  inspectTile: null as string | null,
  /** the card a hover on its note in the log lights on the board */
  logCard: null as string | null,
  /** own cards selected at rest, the menu offers the actions they take part in together */
  selected: [] as string[],
  mode: 'idle' as 'idle' | 'takeoff' | 'action' | 'manual',
  /** the Unit Slot is picked by a click, the Takeoff waits for a confirm; a Ship may take a Hand Tool as Cargo */
  takeoff: { card: '', end: 'strong' as EndName, hidden: false, star: '', slot: -1, cargo: '', energy: 0, boost: [] as Tokens[] },
  draft: null as ActionDecl | null,
  pick: 'participant' as Pick,
  /** Manage Shift: the card waiting for its new Slot of its row */
  shiftCard: '',
  /** table mode: the card to put somewhere */
  manualCard: '',
  /** the card being added in Combat, its boost by Energy and by the Goods of the side's Star */
  combat: { card: '', end: 'strong' as EndName, use: 'primary' as SupportUse, boost: 0, goods: 0 },
  /** the cards the Combat winner picks to Damage or Destroy, see [[Combat]] 9-12 */
  saved: [] as string[],
  /** a pending [[Disrupt]]: the Hand card picked to discard */
  discard: '',
  /** Hand cards turned to their weak End by a shift-click: the End they play with */
  handEnds: {} as Record<string, EndName>,
  /** the Structure to restore at the end of Turn, '' for the best */
  restore: '',
  /** the Log is shown, by default in the new look, Ctrl-L toggles it */
  log: !PP,
  /** the key list is shown, ? toggles it */
  help: false,
  /** the actions a drop allows, when more than one: the player picks, see drag.ts */
  choices: [] as MenuItem[],
});

const view = () => game.view as View;
const seat = () => game.seat!;

export function reset(): void {
  ui.selected = [];
  ui.mode = 'idle';
  ui.draft = null;
  ui.pick = 'participant';
  ui.shiftCard = '';
  ui.manualCard = '';
  ui.combat.card = '';
  ui.saved = [];
  ui.discard = '';
  ui.choices = [];
  drop();
  cubes.error = '';
}

export function where(uid: string): Location | null {
  try {
    return locate(view(), uid);
  } catch {
    return null;
  }
}

export const inMyHand = (uid: string) => !!view().homes[seat()]?.hand.includes(uid);

const turnedEnd = (uid: string): EndName => ui.handEnds[uid] ?? 'strong';

/** The Technologies a Hand starter gives the Action by: a Hand card gives one Ability, see [[Support]] */
const STARTER_TECHS: Partial<Record<ActionKind, string[]>> = {
  explore: ['Explore'],
  contact: ['Contact'],
  upgrade: ['Upgrade'],
  recover: ['Recover'],
  extract: ['Extract'],
  recycle: ['Recycle'],
  create: ['Shipyard', 'Academy'],
  barrier: ['Barrier'],
  defection: ['Defection'],
  plusPile: ['PlusPile'],
};

/**
 * The use a Hand starter plays with: the Ability that gives the Action's Technology, else the one
 * with more Power for an Action of a Class, else its primary
 */
function starterUseFor(kind: ActionKind, uid: string, end: EndName): SupportUse {
  const c = uid ? view().cards[uid] : undefined;
  if (!c || isUnknown(c.def)) return 'primary';
  const gives = (use: SupportUse) => contribution(view(), uid, 'support', 'hand', { end, use });
  const [primary, secondary, tertiary] = [gives('primary'), gives('secondary'), gives('tertiary')];
  const techs = STARTER_TECHS[kind];
  if (techs) {
    if (techs.some((t) => primary.techs.includes(t))) return 'primary';
    if (techs.some((t) => secondary.techs.includes(t))) return 'secondary';
    if (techs.some((t) => tertiary.techs.includes(t))) return 'tertiary';
  }
  if (kind === 'move' || kind === 'landing') return 'primary';
  const power = (x: typeof primary) => x.power + Object.values(x.otherPower).reduce((n, p) => n + p, 0) + x.abilities.reduce((n, a) => n + (a.kind === 'plus' && a.what === 'anypower' ? a.n : 0), 0);
  return power(secondary) > power(primary) ? 'secondary' : 'primary';
}

/** The card a Recycle turns into Goods: it doesn't take part, see [[Recycle]] 2 */
export function setRecycled(uid: string): void {
  const d = ui.draft!;
  d.recycle = { card: uid, to: d.recycle?.to };
  d.participants = d.participants.filter((p) => p.card !== uid);
  d.destination = (where(uid) as { star?: string })?.star ?? d.destination;
}

/** An own Unit on the Field, not a wreck: a Landing takes it, as the engine tells, see [[Landing]] 2, 5 */
const landable = (uid: string): boolean => !landingRefusal(view(), seat(), uid);

/** A Unit lands or stays: a landed one takes no part, the Destination is its Star; Teleport sends one of them */
export function setLanded(uid: string): void {
  const d = ui.draft!;
  d.land ??= [];
  const i = d.land.indexOf(uid);
  if (i >= 0) {
    d.land.splice(i, 1);
    if (d.teleport?.card === uid) delete d.teleport;
    return;
  }
  d.land.push(uid);
  d.participants = d.participants.filter((p) => p.card !== uid);
  d.destination = (where(uid) as { star?: string })?.star ?? d.destination;
}

/** The End a Hand card plays with: as its role in the draft, takeoff or Combat sets it, else as turned */
export function handEnd(uid: string): EndName {
  const d = ui.draft;
  if (d?.starter === uid) return d.starterEnd;
  const p = d?.participants.find((x) => x.card === uid);
  if (p?.end) return p.end;
  if (ui.mode === 'takeoff' && ui.takeoff.card === uid) return ui.takeoff.end;
  if (ui.combat.card === uid) return ui.combat.end;
  return turnedEnd(uid);
}

/** Shift-click on a Hand card: turns it to the other End, for the role it has and the actions after */
export function rotateHand(uid: string): boolean {
  if (!inMyHand(uid)) return false;
  // a committed card plays with the End it was declared with
  if (committed(uid)) return true;
  const end: EndName = handEnd(uid) === 'strong' ? 'weak' : 'strong';
  if (end === 'weak') ui.handEnds[uid] = end;
  else delete ui.handEnds[uid];
  const d = ui.draft;
  if (d?.starter === uid) {
    d.starterEnd = end;
    d.starterUse = starterUseFor(d.kind, uid, end);
  }
  const p = d?.participants.find((x) => x.card === uid);
  if (p?.end) p.end = end;
  if (ui.takeoff.card === uid) ui.takeoff.end = end;
  if (ui.combat.card === uid) ui.combat.end = end;
  return true;
}

/** A Star the seat controls, the home Star first */
export function defaultSource(): string {
  const v = view();
  const stars = Object.values(v.stars);
  const home = stars.find((s) => s.home === seat() && controller(v, s.id) === seat());
  return (home ?? stars.find((s) => controller(v, s.id) === seat()) ?? stars[0]).id;
}

/** Can a click select the card at rest: an own active card in the own Turn */
function selectable(uid: string): boolean {
  const v = view();
  return v.turn.player === seat() && !v.combat && !v.pending && !v.winner && isActiveFor(v, uid, seat());
}

const handActor = (uid: string) => inMyHand(uid) && isActor(view().cards[uid]);
const handTool = (uid: string) => inMyHand(uid) && isTool(view().cards[uid]);
const fieldTool = (uid: string) => where(uid)?.zone === 'slot' && isTool(view().cards[uid]);

/** Can the card start an action: an Actor in Hand or a ready Field card with Starter */
const canStart = (uid: string) => handActor(uid) || isFieldStarter(view(), seat(), uid);

/** The selected Hand Actor a click on a free Unit Slot takes off, the last selected one */
export const takeoffCard = (): string | undefined => ui.selected.findLast(handActor);

/** A click on a free Unit Slot moves the selected Field Actors there, when they can Move */
const moverSelected = (): boolean =>
  ui.selected.some((uid) => where(uid)?.zone === 'slot' && isActor(view().cards[uid])) && offered().includes('move');

/** The menu name of an offered action: a Move of Tools alone is their Cargo */
export const actionLabel = (kind: ActionKind, label: string): string =>
  kind === 'move' && ui.selected.length && ui.selected.every(fieldTool) ? 'Cargo' : label;

/** The actions the selected cards take part in together */
export function offered(): ActionKind[] {
  return offeredActions(
    view(),
    seat(),
    ui.selected.map((card) => ({ card, end: inMyHand(card) ? turnedEnd(card) : undefined })),
  );
}

export interface Immediate {
  tech: string;
  card: string;
  end?: EndName;
}

/** Immediate actions the cards can be shown for now, one per card and tech */
export function immediatesOf(cards: string[], end = (uid: string): EndName => turnedEnd(uid)): Immediate[] {
  return cards.flatMap((card) => {
    const e = inMyHand(card) ? end(card) : undefined;
    return immediateTechs(view(), seat(), card, e).map((tech) => ({ tech, card, end: e }));
  });
}

export interface MenuItem {
  label: string;
  title?: string;
  /** the Class the play would take, colors the item */
  klass?: Klass | null;
  run(): void;
}

/** The Technologies that set an Action's Class, see [[PerformAction]] 1.2: a build takes its Hub's */
const CLASS_TECHS: Partial<Record<ActionKind, string[]>> = {
  explore: ['Explore'],
  contact: ['Contact'],
  barrier: ['Barrier'],
  defection: ['Defection'],
  recover: ['Recover'],
  extract: ['Extract'],
  recycle: ['Recycle'],
  create: ['Academy', 'Shipyard', 'PlusHero', 'Settle'],
  upgrade: ['Academy', 'Shipyard'],
};

/** The End a selected card plays with: a Hand card as turned, a Field card as it lies */
const upEnd = (uid: string) => endOf(view().cards[uid], inMyHand(uid) ? turnedEnd(uid) : view().cards[uid].end);

/**
 * The Class an offered action of the selection takes, when the selection tells: Attack and Research by
 * their pages, Manage the starter's End, the others the one Class of the selected Ends that give the
 * Technology or the Hub; null when it waits for more cards or several could give it
 */
export function menuClass(kind: ActionKind): Klass | null {
  if (kind === 'attack') return 'M';
  if (kind === 'research') return 'S';
  const known = ui.selected.filter((uid) => !isUnknown(view().cards[uid]?.def ?? '?'));
  if (kind === 'manage' || kind === 'landing') {
    const starter = known.find(handActor) ?? known.find(canStart);
    return starter ? upEnd(starter).klass : null;
  }
  const techs = CLASS_TECHS[kind];
  if (!techs) return null;
  const klasses = new Set(
    known
      .map(upEnd)
      .filter((e) => printedOf(e).some((a) => a.kind === 'tech' && techs.includes(a.tech)))
      .map((e) => e.klass)
      .filter((k) => kind !== 'recycle' || k === 'P' || k === 'S'),
  );
  return klasses.size === 1 ? [...klasses][0] : null;
}

/** The selection menu: Takeoff, the offered actions, the Immediate actions; keys 1-9 run them */
export function menu(): MenuItem[] {
  const card = takeoffCard();
  return [
    ...(card ? [{ label: 'Take off', title: 'or click a free Unit Slot', run: () => startTakeoff(card) }] : []),
    ...offered().map((kind) => ({ label: actionLabel(kind, ACTION_KINDS[kind]), klass: menuClass(kind), run: () => startAction(kind) })),
    ...immediatesOf(ui.selected).map((x) => ({
      label: x.tech,
      klass: endOf(view().cards[x.card], x.end).klass,
      title: `show ${cardName(view().cards[x.card])}: it Depletes`,
      run: () => void useImmediate(x),
    })),
  ];
}

export async function useImmediate(x: Immediate): Promise<void> {
  if (await act({ type: 'immediate', ...x })) reset();
}

/** Does the game wait for the seat's choice: to discard, see [[Disrupt]], or to pick a Tile, see [[SpaceBag]] 3 */
export const mustDiscard = () => view().pending?.player === seat();

/**
 * The seat's declared Action learned its Cost and goes on: an Explore waits for its Tile, see [[Explore]] 7, an
 * Explore of a Star or a [[Contact]] for the End of the World drawn; the seat commits more and picks
 */
export const exploring = (): boolean => {
  const p = game.view?.pending;
  return (p?.kind === 'tile' || p?.kind === 'world') && p.player === game.seat;
};

/** The seat's Action that opens a [[World]] waits: its End chosen tells the Cost, see [[World]] 4.2 */
export const opening = (): boolean => exploring() && game.view?.pending?.kind === 'world';

/** The declared Action the pick goes on with */
const declared = () => {
  const p = game.view?.pending;
  return p?.kind === 'tile' || p?.kind === 'world' ? p.decl : null;
};

/** Is the card committed to the declared Explore: it stays as it is, see [[PerformAction]] 5.2 */
export const committed = (uid: string): boolean => {
  const d = exploring() ? declared() : null;
  return !!d && (d.starter === uid || d.participants.some((p) => p.card === uid));
};

/** The draft of the declared Explore, as the engine holds it: the Tiles drawn show in the action panel */
function resumeExplore(): void {
  const decl = declared()!;
  const p = game.view!.pending;
  reset();
  ui.mode = 'action';
  ui.draft = JSON.parse(JSON.stringify(decl));
  if (p?.kind === 'world') ui.draft!.open = { world: p.world, end: 'strong' };
  ui.pick = 'participant';
}

// a reload or a reconnect finds the Explore waiting too
watch(exploring, (on) => {
  if (on && !(ui.mode === 'action' && ui.draft?.kind === declared()?.kind)) resumeExplore();
});

/** Open the World with the End picked, none stops: it goes to the Galaxy Discard, the participants Deplete, see [[World]] 4.2 */
export async function openGo(end?: EndName): Promise<void> {
  const action = ui.draft && JSON.parse(JSON.stringify(ui.draft));
  if (action && (await fadeThen(() => act({ type: 'openWorld', ...(end ? { end } : {}), action })))) reset();
}

/** Lay the picked Tile, `none` stops: the Explore fails, its participants Deplete, see [[SpaceBag]] 3 */
export async function pickTile(lay: string): Promise<void> {
  const action = ui.draft && JSON.parse(JSON.stringify(ui.draft));
  if (action && (await fadeThen(() => act({ type: 'pickTile', lay, action })))) reset();
}

/** The Tile picked of the 2 drawn */
export const laid = (): string | undefined => (ui.draft?.target?.kind === 'tile' ? ui.draft.target.lay : undefined);

export async function confirmDiscard(): Promise<void> {
  if (ui.discard && (await act({ type: 'discard', card: ui.discard }))) reset();
}

/** A Takeoff of the card, with a selected Hand Tool as its Cargo */
export function startTakeoff(card: string): void {
  const cargo = ui.selected.find(handTool) ?? '';
  reset();
  ui.mode = 'takeoff';
  ui.takeoff = { card, end: turnedEnd(card), hidden: false, star: '', slot: -1, cargo, energy: 0, boost: [] };
}

/** Is the Slot the one the Takeoff goes to */
export const slotPicked = (star: string, row: Row, index: number) =>
  ui.mode === 'takeoff' && row === 'units' && ui.takeoff.star === star && ui.takeoff.slot === index;

/** The Tool goes first, into the picked Slot, the Ship into the next free one: a Tool after the Ship would overlap it, see [[Slot]] 5 */
export const takeoffMove = (): Extract<Move, { type: 'takeoff' }> => {
  const t = ui.takeoff;
  // Energy carried into Goods and the Capacity boost, see [[Takeoff]] 5
  const tokens = { ...(t.energy ? { energy: t.energy } : {}), ...(t.boost.length ? { boost: t.boost.map((x) => ({ ...x })) } : {}) };
  if (!t.cargo) return { type: 'takeoff', card: t.card, star: t.star, slot: t.slot, end: t.end, hidden: t.hidden, ...tokens };
  const units = view().stars[t.star]?.units ?? [];
  const after = units.findIndex((u, i) => i > t.slot && u === null);
  const before = units.findLastIndex((u, i) => i < t.slot && u === null);
  const [ship, tool] = after >= 0 ? [after, t.slot] : [t.slot, before >= 0 ? before : undefined];
  const cargo = { card: t.cargo, end: turnedEnd(t.cargo), ...(tool !== undefined ? { slot: tool } : {}) };
  return { type: 'takeoff', card: t.card, star: t.star, slot: ship, end: t.end, hidden: t.hidden, cargo, ...tokens };
};

/** Is it the seat's Turn with nothing else to answer first */
export const myTurn = (): boolean => {
  const v = view();
  return v.turn.player === seat() && !v.combat && !v.pending && !v.winner;
};

export async function endTurn(): Promise<void> {
  if (!myTurn()) return;
  if (await act({ type: 'endTurn', restore: ui.restore || undefined })) {
    ui.restore = '';
    reset();
  }
}

/** Does the seat add a card or pass in Combat now */
const myCombatMove = (): boolean => view().combat?.phase === 'commit' && view().combat?.toAct === seat();

export async function combatAdd(): Promise<void> {
  const c = ui.combat;
  if (c.card && (await fadeThen(() => act({ type: 'combatAdd', card: c.card, end: c.end, use: c.use, boost: c.boost, goods: c.goods })))) ui.combat.card = '';
}

/** What a click picks in the drafted action, as the action panel offers it; Tab cycles them */
function picks(kind: ActionKind): Pick[] {
  if (exploring()) return ['participant'];
  const more: Partial<Record<ActionKind, Pick[]>> = { move: ['cargo', 'route'], extract: ['route'], explore: ['target'], upgrade: ['old'], recover: ['recover'], recycle: ['recycle'], manage: ['rotate', 'shift'], landing: ['land', 'teleport'], defection: ['target'], plusPile: ['target'] };
  return ['participant', 'source', 'destination', ...(more[kind] ?? [])];
}

function cyclePick(back: boolean): void {
  const list = picks(ui.draft!.kind);
  const i = list.indexOf(ui.pick);
  ui.pick = list[(i + (back ? -1 : 1) + list.length) % list.length];
}

/** Backspace takes back the last pick of the action: as the click picks, else a participant, a Cargo, a Manage step, a Factory pile */
function takeBack(): boolean {
  if (ui.mode === 'takeoff' && ui.takeoff.cargo) {
    ui.takeoff.cargo = '';
    return true;
  }
  const d = ui.draft;
  if (ui.mode !== 'action' || !d) return false;
  if (ui.pick === 'shift' && ui.shiftCard) ui.shiftCard = '';
  else if (ui.pick === 'route' && waypoints().length) toggleWaypoint(waypoints().at(-1)!);
  else if (ui.pick === 'cargo' && d.cargo?.length) d.cargo.pop();
  else if ((ui.pick === 'rotate' || ui.pick === 'shift') && d.manage?.length) d.manage.pop();
  else if (ui.pick === 'teleport' && d.teleport) delete d.teleport;
  else if (ui.pick === 'land' && d.land?.length) setLanded(d.land.at(-1)!);
  else if (d.participants.length && !committed(d.participants.at(-1)!.card)) d.participants.pop();
  else if (d.cargo?.length) d.cargo.pop();
  else if (d.manage?.length) d.manage.pop();
  else if (d.create?.piles.length) d.create.piles.pop();
  else return false;
  return true;
}

export async function confirmTakeoff(): Promise<void> {
  if (await fadeThen(() => act(takeoffMove()))) reset();
}

/**
 * Draft an action of the selected cards: the first selected Hand Actor starts it, else a Field
 * card with Starter, the others take part; the source is the Star of a Field starter or of the
 * first selected Field card that the seat controls. Without a starter the next one clicked starts.
 */
export function startAction(kind: ActionKind): void {
  const v = view();
  const picked = [...ui.selected];
  reset();
  const starter = picked.find(handActor) ?? picked.find(canStart) ?? '';
  const stars = [starter, ...picked].map((uid) => where(uid)).flatMap((l) => (l && onField(l) ? [l.star] : []));
  const source = stars.find((s) => controller(v, s) === seat()) ?? defaultSource();
  ui.mode = 'action';
  ui.draft = {
    kind,
    starter,
    starterEnd: starter ? turnedEnd(starter) : 'strong',
    starterUse: starterUseFor(kind, starter, turnedEnd(starter)),
    source,
    destination: source,
    participants: [],
    cargo: [],
    research: kind === 'research' ? { pile: 0 } : undefined,
    create: kind === 'create' ? { piles: [] } : undefined,
    manage: kind === 'manage' ? [] : undefined,
    land: kind === 'landing' ? [] : undefined,
  };
  // the selected Units of a Landing land, see [[Landing]] 2
  if (kind === 'landing') ui.pick = 'land';
  for (const uid of picked) if (uid !== starter) toggleParticipant(uid);
  // a selected Ship with Settle makes the Create a Settle into its Star
  const settler = kind === 'create' ? picked.find((uid) => canSettle(v, seat(), uid)) : undefined;
  if (settler) setSettler(settler);
  ui.pick = kind === 'defection' || kind === 'plusPile' ? 'target' : kind === 'explore' || kind === 'attack' || kind === 'move' || kind === 'barrier' || kind === 'contact' ? 'destination' : kind === 'recycle' && !ui.draft.recycle ? 'recycle' : kind === 'landing' ? 'land' : 'participant';
}

/** Create by [[Settle]] of the Ship, or at a Hub without it */
export function setSettler(uid: string | undefined): void {
  const d = ui.draft;
  if (!d?.create) return;
  d.create.settler = uid;
  const loc = uid ? where(uid) : null;
  if (loc?.zone !== 'slot') return;
  d.destination = loc.star;
  if (controller(view(), loc.star) === seat()) d.source = loc.star;
}

export function startManual(): void {
  reset();
  ui.mode = 'manual';
}

function toggleParticipant(uid: string): void {
  const d = ui.draft!;
  if (uid === d.starter) return;
  // a Tool doesn't move on its own: in a Move it is Cargo
  if (d.kind === 'move' && fieldTool(uid)) {
    d.cargo ??= [];
    toggle(d.cargo, uid);
    return;
  }
  // a Field Tool or a wreck in a Recycle is what turns into Goods, until one is picked
  if (d.kind === 'recycle' && !d.recycle && (fieldTool(uid) || view().cards[uid]?.face === 'damaged')) {
    setRecycled(uid);
    return;
  }
  // an own Unit on the Field lands, until another pick: the starter comes from Hand
  if (d.kind === 'landing' && ui.pick === 'land' && landable(uid)) {
    setLanded(uid);
    return;
  }
  const i = d.participants.findIndex((p) => p.card === uid);
  if (i >= 0) {
    if (!committed(uid)) d.participants.splice(i, 1);
    return;
  }
  if (!d.starter && canStart(uid)) {
    d.starter = uid;
    d.starterEnd = turnedEnd(uid);
    if (inMyHand(uid)) d.starterUse = starterUseFor(d.kind, uid, d.starterEnd);
    const loc = where(uid);
    if (loc?.zone === 'slot') d.source = loc.star;
    return;
  }
  const loc = where(uid);
  if (!loc) return;
  // a Field card gives its primary ability when it turns out remote, a direct one ignores the use
  let p: Participant = { card: uid };
  if (loc.zone === 'hand') p = { card: uid, end: turnedEnd(uid), use: 'primary' };
  else if (onField(loc)) p = { card: uid, use: 'primary' };
  d.participants.push(p);
}

/** The card takes part in the drafted action, unless it already does: as the starter, a participant or Cargo */
export function addToDraft(uid: string): void {
  const d = ui.draft;
  if (!d || d.starter === uid || d.participants.some((p) => p.card === uid) || d.cargo?.includes(uid)) return;
  toggleParticipant(uid);
}

/** Does a participant from another Star than the source and destination need a use */
export function isRemote(p: Participant): boolean {
  const loc = where(p.card);
  const d = ui.draft;
  return !!d && !!loc && onField(loc) && loc.star !== d.source && loc.star !== d.destination;
}

function toggle(list: string[], uid: string): void {
  const i = list.indexOf(uid);
  if (i >= 0) list.splice(i, 1);
  else list.push(uid);
}

export function clickCard(uid: string): void {
  const v = view();
  ui.inspect = uid;
  // a pile armed by a click: the cube goes on the card
  if (clickWithCube(uid)) return;
  if (ui.mode === 'manual') {
    ui.manualCard = ui.manualCard === uid ? '' : uid;
    return;
  }
  if (v.pending && !exploring()) {
    if (v.pending.kind === 'discard' && mustDiscard() && inMyHand(uid)) ui.discard = ui.discard === uid ? '' : uid;
    return;
  }
  if (v.combat) {
    if (v.combat.toAct !== seat()) return;
    if (v.combat.phase !== 'commit') {
      toggle(ui.saved, uid);
      return;
    }
    const loc = where(uid);
    // a Field card the seat controls joins, see [[ControlledBy]] 4
    if (loc && (inMyHand(uid) || (onField(loc) && isActiveFor(v, uid, seat())))) {
      // another card picked: its cubes go back
      if (ui.combat.card !== uid) ui.combat = { card: uid, end: inMyHand(uid) ? turnedEnd(uid) : 'strong', use: 'primary', boost: 0, goods: 0 };
    }
    return;
  }
  if (ui.mode === 'action' && ui.draft) {
    const d = ui.draft;
    switch (ui.pick) {
      case 'cargo':
        d.cargo ??= [];
        toggle(d.cargo, uid);
        return;
      case 'target':
        // a Plus Pile picks the own card that turns into a pile, see [[PlusPile]]
        if (d.kind === 'plusPile') {
          d.plusPile = { card: uid, zone: d.plusPile?.zone ?? 'factory' };
          d.destination = (where(uid) as { star?: string })?.star ?? d.destination;
          ui.pick = 'participant';
          return;
        }
        // a Defection picks the rival Damaged Hero, see [[Defection]]
        if (d.kind === 'defection') {
          d.defection = { card: uid };
          d.destination = (where(uid) as { star?: string })?.star ?? d.destination;
          ui.pick = 'participant';
          return;
        }
        d.target = { kind: 'card', card: uid, reveal: true };
        d.destination = (where(uid) as { star?: string })?.star ?? d.destination;
        ui.pick = 'participant';
        return;
      case 'recover':
        d.recover = { card: uid };
        d.destination = (where(uid) as { star?: string })?.star ?? d.destination;
        ui.pick = 'participant';
        return;
      case 'recycle':
        setRecycled(uid);
        ui.pick = 'participant';
        return;
      case 'old': {
        const loc = where(uid);
        d.upgrade = { old: uid, pile: d.upgrade?.pile ?? 0, oldTo: d.upgrade?.oldTo };
        if (loc?.zone === 'slot') d.destination = loc.star;
        ui.pick = 'participant';
        return;
      }
      case 'rotate':
        d.manage ??= [];
        d.manage.push({ op: 'rotate', card: uid });
        d.destination = (where(uid) as { star?: string })?.star ?? d.destination;
        return;
      case 'land':
        if (landable(uid)) setLanded(uid);
        else toggleParticipant(uid);
        return;
      case 'teleport':
        // a landed Unit picks the one Teleport sends, see [[Teleport]] 2
        if (d.land?.includes(uid)) d.teleport = { card: uid, to: d.teleport?.to ?? { zone: 'hand' } };
        return;
      case 'shift':
        ui.shiftCard = uid;
        d.destination = (where(uid) as { star?: string })?.star ?? d.destination;
        return;
      default:
        toggleParticipant(uid);
        return;
    }
  }
  if (ui.mode === 'takeoff') {
    if (handTool(uid)) ui.takeoff.cargo = ui.takeoff.cargo === uid ? '' : uid;
    return;
  }
  if (ui.mode === 'idle' && extractable(uid)) {
    startExtract(uid);
    return;
  }
  if (ui.mode === 'idle' && selectable(uid)) toggle(ui.selected, uid);
}

/** The Star of a Field card or a World */
const starAt = (uid: string): string | undefined => {
  const loc = where(uid);
  return loc && 'star' in loc ? loc.star : undefined;
};

/**
 * Does a click at rest on the card start an Extract from it: an own Energy or Goods [[Deposit]] in the own Turn
 * with nothing selected, after a selection when it offers Extract, else the click selects it and the card
 * takes part, see ADR 0004
 */
function extractable(uid: string): boolean {
  const star = starAt(uid);
  const deposit = (r: Resource) => deposits(view(), seat(), star!, r).some((x) => x.uid === uid);
  if (!star || !myTurn() || !(deposit('energy') || deposit('goods'))) return false;
  if (!ui.selected.length) return true;
  return !selectable(uid) || (!ui.selected.includes(uid) && offered().includes('extract'));
}

/** Does a click at rest on a Star start an Extract there: nothing selected, an own Deposit in it, see ADR 0004 */
function starExtractable(star: string): boolean {
  const v = view();
  if (!v.stars[star] || ui.selected.length || !myTurn()) return false;
  return deposits(v, seat(), star, 'energy').length > 0 || deposits(v, seat(), star, 'goods').length > 0;
}

/** An Extract of the selected cards from the Star of the Deposit */
function startExtract(uid: string): void {
  startAction('extract');
  ui.draft!.destination = starAt(uid)!;
}

export async function clickSlot(star: string, row: Row, index: number): Promise<void> {
  if (row === 'units' && (ui.mode === 'takeoff' || (ui.mode === 'idle' && takeoffCard()))) {
    if (ui.mode === 'idle') startTakeoff(takeoffCard()!);
    ui.takeoff.star = star;
    ui.takeoff.slot = index;
    return;
  }
  // a free Unit Slot clicked with Ships selected starts their Move to it
  if (row === 'units' && ui.mode === 'idle' && view().stars[star]?.units[index] === null && moverSelected()) startAction('move');
  if (ui.mode === 'manual' && ui.manualCard) {
    if (await act({ type: 'manual', op: { op: 'moveCard', card: ui.manualCard, to: { zone: 'slot', star, row, index } } })) ui.manualCard = '';
    return;
  }
  if (ui.mode === 'action' && ui.draft) {
    if (ui.pick === 'shift' && ui.shiftCard) {
      // a card shifts within its row, see [[Manage]] 2.2.1
      const loc = where(ui.shiftCard);
      if (loc?.zone !== 'slot' || loc.row !== row) return;
      ui.draft.manage ??= [];
      ui.draft.manage.push({ op: 'shift', card: ui.shiftCard, slot: index });
      ui.shiftCard = '';
      return;
    }
    // Teleport into a free Unit Slot of a Star active for the player, see [[Teleport]] 2.3
    if (ui.draft.kind === 'landing' && ui.pick === 'teleport' && row === 'units') {
      const card = ui.draft.teleport?.card ?? ui.draft.land?.[0];
      if (card) ui.draft.teleport = { card, to: { zone: 'slot', star, index } };
      return;
    }
    if (ui.draft.kind === 'move' || ui.draft.kind === 'create') {
      // a click on a free Slot places the last selected traveller there, the starter when it moves alone
      const d = ui.draft;
      const fieldStarter = where(d.starter)?.zone === 'slot' ? d.starter : null;
      const last = d.kind === 'create' ? null : (d.participants.at(-1)?.card ?? fieldStarter);
      if (last) ui.draft.slots = { ...ui.draft.slots, [last]: index };
      ui.draft.destination = star;
    }
  }
}

/** A click on the World slot of a Star: in a Move the last Cargo Colony goes there, see [[Move]] */
export function clickWorldSlot(star: string): void {
  const d = ui.draft;
  if (ui.mode !== 'action' || d?.kind !== 'move') return;
  const colony = [...(d.cargo ?? [])].reverse().find((uid) => view().cards[uid] && typeOf(view().cards[uid]) === 'Colony');
  if (!colony) return;
  d.world = d.world === colony && d.destination === star ? undefined : colony;
  d.destination = star;
}

/** Is the World slot picked for a Move */
export const worldPicked = (star: string) => ui.mode === 'action' && ui.draft?.kind === 'move' && !!ui.draft.world && ui.draft.destination === star;

export function clickTile(id: string): void {
  const v = view();
  if (ui.mode === 'manual') {
    const tile = v.spaces[id];
    if (tile && !tile.revealed) void act({ type: 'manual', op: { op: 'revealTile', id } });
    return;
  }
  // a hidden Space clicked at rest starts an Explore of it with the selected cards, a Star is an open tile
  const hidden = v.spaces[id] ? !v.spaces[id].revealed : false;
  if (ui.mode === 'idle' && hidden && myTurn()) startAction('explore');
  // a Space on its Weak face clicked at rest starts a Manage that restores it, see [[Sector]]
  const weak = !!v.spaces[id]?.revealed && !!v.spaces[id].strong;
  if (ui.mode === 'idle' && weak && myTurn()) startAction('manage');
  if (ui.mode === 'action' && ui.draft?.kind === 'manage' && weak) {
    ui.draft.manage = [{ op: 'restore', space: id }];
    ui.draft.destination = id;
    return;
  }
  // a Star of own Deposits clicked with nothing selected starts an Extract there
  if (ui.mode === 'idle' && starExtractable(id)) {
    startAction('extract');
    ui.draft!.destination = id;
    return;
  }
  if (ui.mode !== 'action' || !ui.draft || exploring()) return;
  const d = ui.draft;
  if (ui.pick === 'source') {
    if (v.stars[id]) d.source = id;
    ui.pick = 'participant';
    return;
  }
  // a tile the route goes by: any one when the route is picked, a Space a Move can't end in, see [[Distance]]
  if (routed() && (ui.pick === 'route' || (d.kind === 'move' && v.spaces[id]))) {
    if (id !== d.destination && id !== d.source) toggleWaypoint(id);
    return;
  }
  // a Space beside the Source with a Plus of the Action's Power: the player takes it or leaves it, see [[Sector]] 8
  if (draftOffers.value.some((o) => o.space === id)) {
    toggleSpace(id);
    return;
  }
  // an Extract from another Space goes by another route
  if (d.kind === 'extract' && id !== d.destination) delete d.via;
  d.destination = id;
  if (d.kind === 'explore') {
    const tile = v.spaces[id];
    if (tile && !tile.revealed) d.target = { kind: 'tile', id };
    else if (v.stars[id] && isWild(v, id)) d.target = { kind: 'star', star: id };
  }
  if (ui.pick === 'destination') ui.pick = 'participant';
}

/** The Spaces beside the Source that can give the drafted Action Power of its Class, the player's to pick, see [[Sector]] 8 */
export const draftOffers = computed(() => {
  const d = ui.draft;
  if (ui.mode !== 'action' || !d || !game.view) return [];
  const { spaces: _, ...rest } = JSON.parse(JSON.stringify(d)) as ActionDecl;
  return spaceOffers(view(), d.source, draftPool(rest)?.klass ?? null);
});

// a Space picked that gives no more, the Source or the Class changed, goes
watch(draftOffers, (offers) => {
  const d = ui.draft;
  if (!d?.spaces) return;
  const kept = d.spaces.filter((id) => offers.some((o) => o.space === id));
  if (kept.length !== d.spaces.length) setSpaces(kept);
});

const setSpaces = (ids: string[]) => {
  if (ids.length) ui.draft!.spaces = ids;
  else delete ui.draft!.spaces;
};

/** Take the Power of a Space beside the Source, or leave it: a Space taken flips after the Action, see [[Sector]] 10 */
export function toggleSpace(id: string): void {
  const now = ui.draft?.spaces ?? [];
  setSpaces(now.includes(id) ? now.filter((x) => x !== id) : [...now, id]);
}

/** How a Space shows for the drafted Action: its Power taken, offered to take, else neither */
export function spaceMark(id: string): 'taken' | 'offer' | null {
  if (ui.draft?.spaces?.includes(id)) return 'taken';
  return draftOffers.value.some((o) => o.space === id) ? 'offer' : null;
}

/** Does the drafted Action go by a route the player may pick: a Move to another Star, an Extract from a Space */
export const routed = (): boolean => {
  const d = ui.draft;
  return ui.mode === 'action' && !!d && ((d.kind === 'move' && d.source !== d.destination) || (d.kind === 'extract' && !!view().spaces[d.destination]));
};

/** The pool of the drafted Action: what the participants give, also when the boosts don't pay yet */
function draftPool(d: ActionDecl = JSON.parse(JSON.stringify(ui.draft))) {
  for (const f of [prepareAction, buildPool]) {
    try {
      return f(view(), seat(), d);
    } catch {
      // the next one, or nothing yet
    }
  }
  return null;
}

/** The route of the drafted Move or Extract from a Space: the engine's pick, or the one by the waypoints, see [[Distance]] */
export const draftRoute = computed<Route | null>(() => {
  if (!routed() || !game.view) return null;
  return actionRoute(view(), seat(), JSON.parse(JSON.stringify(ui.draft)), draftPool());
});

/** The tiles the player routes by, the Space of an Extract apart: it is always on the route */
export const waypoints = (): string[] => (ui.draft?.via ?? []).filter((id) => !(ui.draft!.kind === 'extract' && id === ui.draft!.destination));

/**
 * A waypoint clicked again leaves the route, a new one goes in where the route gets shortest, see [[Distance]];
 * an Extract's route goes by its Space
 */
export function toggleWaypoint(id: string): void {
  const d = ui.draft!;
  const via = d.via ?? (d.kind === 'extract' ? [d.destination] : []);
  if (via.includes(id)) {
    const rest = via.filter((x) => x !== id);
    if (rest.length && !(d.kind === 'extract' && rest.length === 1)) d.via = rest;
    else delete d.via;
    return;
  }
  const pool = draftPool();
  const tries = via.map((_, i) => [...via.slice(0, i), id, ...via.slice(i)]).concat([[...via, id]]);
  const score = (v: string[]) => {
    const r = actionRoute(view(), seat(), { ...(JSON.parse(JSON.stringify(d)) as ActionDecl), via: v }, pool);
    // a route that keeps the rules first, then the shortest
    return !r ? Infinity : r.length + (r.error ? 1000 : 0);
  };
  d.via = tries.reduce((best, v) => (score(v) < score(best) ? v : best));
}

/** How a tile shows on the route of the drafted Action: a waypoint, passed, else not on it */
export function routeMark(id: string): 'via' | 'route' | null {
  if (waypoints().includes(id)) return 'via';
  const tiles = draftRoute.value?.tiles ?? [];
  return tiles.slice(1, -1).includes(id) ? 'route' : null;
}

export async function clickPile(to: Location): Promise<void> {
  if (ui.mode === 'manual' && ui.manualCard) {
    if (await act({ type: 'manual', op: { op: 'moveCard', card: ui.manualCard, to } })) ui.manualCard = '';
  }
}

export type PileZone = 'factory' | 'laboratory';

/** A Factory or Laboratory pile click: picks it for the drafted action, or is a table move target */
export function pickPile(player: PlayerId, zone: PileZone, pile: number): void {
  const d = ui.draft;
  if (ui.mode === 'manual') {
    const cards = view().homes[player][zone][pile].cards;
    if (!ui.manualCard && cards.length) ui.manualCard = cards[cards.length - 1];
    else void clickPile({ zone, player, pile });
    return;
  }
  if (!d || player !== seat()) return;
  if (zone === 'laboratory' && d.kind === 'research') {
    if (d.research && d.research.pile !== pile && ui.pick === 'target') d.research = { pile: d.research.pile, toLab: pile };
    else d.research = { pile };
  }
  // the Factory pile of the player's choice, see [[Research]] 2.1
  if (zone === 'factory' && d.kind === 'research' && d.research) d.research = { pile: d.research.pile, toFactory: pile };
  if (zone === 'factory' && d.kind === 'create') d.create!.piles.push(pile);
  if (zone === 'factory' && d.kind === 'upgrade') d.upgrade = { old: d.upgrade?.old ?? '', pile, oldTo: d.upgrade?.oldTo };
  if (d.kind === 'manage') {
    const prev = d.manage!.at(-1);
    const op = zone === 'factory' ? 'factoryShift' : 'labShift';
    if (prev && prev.op === op && prev.to === -1) prev.to = pile;
    else d.manage!.push({ op, from: pile, to: -1 });
  }
}

/** Is the pile picked by the drafted action */
export function pilePicked(player: PlayerId, zone: PileZone, i: number): boolean {
  const d = ui.draft;
  if (!d || player !== seat()) return false;
  if (zone === 'laboratory') return !!(d.research?.pile === i || d.research?.toLab === i || d.manage?.some((o) => o.op === 'labShift' && (o.from === i || o.to === i)));
  return !!(d.create?.piles.includes(i) || d.upgrade?.pile === i || (d.research && d.research.toLab === undefined && (d.research.toFactory ?? 0) === i) || d.manage?.some((o) => o.op === 'factoryShift' && (o.from === i || o.to === i)));
}

/** The roles of a card in the drafted action, Combat or table move */
export function cardMarks(uid: string): string[] {
  const m: string[] = [];
  const d = ui.draft;
  if (d) {
    if (d.starter === uid) m.push('starter');
    if (d.participants.some((p) => p.card === uid)) m.push('participant');
    if (d.cargo?.includes(uid)) m.push('cargo');
    const t = d.target;
    if ((t?.kind === 'card' && t.card === uid) || d.recover?.card === uid || d.recycle?.card === uid || d.upgrade?.old === uid) m.push('target');
    if (d.manage?.some((o) => 'card' in o && o.card === uid) || ui.shiftCard === uid) m.push('target');
  }
  if (ui.mode === 'takeoff' && ui.takeoff.card === uid) m.push('starter');
  if (ui.mode === 'takeoff' && ui.takeoff.cargo === uid) m.push('cargo');
  if (ui.manualCard === uid) m.push('manual');
  if (ui.logCard === uid) m.push('logged');
  if (ui.selected.includes(uid)) m.push('selected');
  if (ui.combat.card === uid) m.push('participant');
  if (ui.saved.includes(uid)) m.push('saved');
  if (ui.discard === uid) m.push('target');
  if (game.view?.combat?.entries.some((e) => e.card === uid)) m.push('fighting');
  if (takes(uid) || takesMoved(uid)) m.push('takes');
  return m;
}

/** Send a move, true when it is applied */
export async function act(move: Move): Promise<boolean> {
  const error = await send(move);
  if (error === null) cubes.error = '';
  return error === null;
}

/** The rule the drafted action breaks, null when it is ready */
export function actionError(): string | null {
  if (!ui.draft) return 'no action';
  const action = JSON.parse(JSON.stringify(ui.draft));
  if (!exploring()) return validate(view(), seat(), { type: 'action', action });
  if (opening()) return ui.draft.open?.end ? validate(view(), seat(), { type: 'openWorld', end: ui.draft.open.end, action }) : 'pick the End of the World, or stop';
  const lay = laid();
  return lay ? validate(view(), seat(), { type: 'pickTile', lay, action }) : 'pick a Tile drawn, or stop';
}

/** The rule the Takeoff breaks, null when it is ready */
export const takeoffError = (): string | null =>
  ui.takeoff.star ? validate(view(), seat(), takeoffMove()) : 'click a free Unit Slot in a Star you control';

/** Esc steps back: closes the key list, cancels the action, Takeoff or Table mode, else clears the picks, the error, the inspected card */
function escape(): boolean {
  if (ui.help) ui.help = false;
  else if (ui.choices.length) ui.choices = [];
  else if (cubes.origin) drop();
  else if (ui.mode !== 'idle' && !exploring()) reset();
  else if (ui.selected.length || ui.combat.card || ui.saved.length || ui.discard) {
    ui.selected = [];
    ui.combat.card = '';
    ui.saved = [];
    ui.discard = '';
  } else if (game.error) game.error = '';
  else if (ui.inspect) ui.inspect = null;
  else return false;
  return true;
}

/** The keys, as the ? list shows them */
export const KEYS: [string, string][] = [
  ['Enter', 'perform the action, Takeoff or discard; pass the hot-seat cover'],
  ['Esc', 'take back the move that passed the hot-seat cover; put back a cube a pile click took; cancel the action, Takeoff or Table mode; clear the selection'],
  ['1-9', 'run the action of the selection menu by its number'],
  // only the pixel perfect look shows a Hand card turned
  ...(PP ? [['Shift-click, R', 'turn the Hand card, R the one under the mouse, to its other End'] as [string, string]] : []),
  ...(PP ? [['Drag', 'a card or a pile top onto a pile, Slot, card, Star or Sector starts the action it shows, with the selected cards'] as [string, string]] : []),
  ['Tab, Shift-Tab', 'switch what a click picks in the action'],
  ['Backspace', 'take back the last participant, Cargo or Manage step'],
  ['Space', 'add the picked card in Combat; pass the hot-seat cover'],
  ['Ctrl-P', 'pass in Combat'],
  ['Ctrl-Enter', 'end the Turn'],
  ['Ctrl-Z', 'undo'],
  ['Ctrl-Y, Ctrl-Shift-Z', 'redo'],
  ['Ctrl-L', 'show or hide the Log'],
  ['?', 'show or hide this list'],
];

/** The keys of a replay, as the ? list shows them */
export const REPLAY_KEYS: [string, string][] = [
  ['←, →', 'a move back or on'],
  ['Shift-←, Shift-→, PgUp, PgDn', 'the start of this Turn or the one before, the next Turn'],
  ['Home, End', 'the start of the game, the last position'],
  ['Space', 'play the moves one after the other, or pause'],
  ['Esc', 'clear the shown card'],
  ['?', 'show or hide this list'],
];

/** Runs a key of the replay, true when it did something */
function replayKey(e: KeyboardEvent): boolean {
  const key = keyOf(e);
  if (e.ctrlKey) return false;
  switch (key) {
    case 'ArrowLeft':
      return (e.shiftKey ? replayTurn(-1) : goReplay(replay.step - 1), true);
    case 'ArrowRight':
      return (e.shiftKey ? replayTurn(1) : goReplay(replay.step + 1), true);
    case 'PageUp':
      return (replayTurn(-1), true);
    case 'PageDown':
      return (replayTurn(1), true);
    case 'Home':
      return (goReplay(0), true);
    case 'End':
      return (goReplay(replay.count - 1), true);
    case ' ':
      return (playReplay(), true);
    case '?':
      return ((ui.help = !ui.help), true);
    case 'Escape':
      return escape();
  }
  return false;
}

/** Runs the key, true when it did something; nothing but passing or Cancel works under the hot-seat cover */
function runKey(e: KeyboardEvent, v: View): boolean {
  if (game.cover) {
    if (e.key === 'Escape' && game.cancelable) return (cancelCover(), true);
    if (e.key !== 'Enter' && e.key !== ' ') return false;
    passCover();
    return true;
  }
  const key = keyOf(e);
  if (e.ctrlKey) {
    if (key === 'Enter') return myTurn() && (void endTurn(), true);
    if (key === 'l') return ((ui.log = !ui.log), true);
    if (key === 'p') return myCombatMove() && (void act({ type: 'combatPass' }), true);
    const move = key === 'z' && !e.shiftKey ? 'undo' : key === 'y' || (key === 'z' && e.shiftKey) ? 'redo' : null;
    if (!move) return false;
    if (move === 'undo' ? v.undoable : v.redoable) void act({ type: move }).then((done) => done && reset());
    return true;
  }
  switch (key) {
    case 'Escape':
      return escape();
    case '?':
      return ((ui.help = !ui.help), true);
    case 'Enter':
      if (v.pending && mustDiscard() && ui.discard) void confirmDiscard();
      else if (ui.mode === 'action' && !actionError()) void submitAction();
      else if (ui.mode === 'takeoff' && !takeoffError()) void confirmTakeoff();
      else return false;
      return true;
    case ' ':
      return myCombatMove() && !!ui.combat.card && (void combatAdd(), true);
    case 'Tab':
      return ui.mode === 'action' && !!ui.draft && (cyclePick(e.shiftKey), true);
    case 'Backspace':
      return takeBack();
    case 'r':
      return PP && !!ui.inspect && rotateHand(ui.inspect);
  }
  if (/^[1-9]$/.test(key) && (ui.choices.length || (ui.mode === 'idle' && ui.selected.length))) {
    const item = (ui.choices.length ? ui.choices : menu())[Number(key) - 1];
    item?.run();
    return !!item;
  }
  return false;
}

/** The game keys, see KEYS; none while typing text, only Enter, Esc and Ctrl ones in a number field */
export function onKey(e: KeyboardEvent): void {
  const v = game.view;
  if (!v || e.altKey || e.metaKey) return;
  const target = e.target as HTMLElement | null;
  if (target?.matches?.('textarea, input[type=text], input:not([type])')) return;
  if (target?.matches?.('input[type=number]') && !e.ctrlKey && e.key !== 'Enter' && e.key !== 'Escape') return;
  if (game.kind === 'replay') {
    // a focused slider or list moves by itself
    if (!target?.matches?.('input[type=range], select') && replayKey(e)) e.preventDefault();
    return;
  }
  if (runKey(e, v)) e.preventDefault();
}

export async function submitAction(): Promise<void> {
  if (opening()) return ui.draft?.open?.end && openGo(ui.draft.open.end);
  if (exploring()) {
    const lay = laid();
    if (lay) await pickTile(lay);
    return;
  }
  const action = ui.draft && JSON.parse(JSON.stringify(ui.draft));
  // an Explore of a Hidden Space or a Star goes on: the Tiles or the World drawn show, see [[Explore]] 7
  if (action && (await fadeThen(() => act({ type: 'action', action })))) {
    if (exploring()) resumeExplore();
    else reset();
  }
}

export const isUnitCard = (v: View, uid: string) => isActor(v.cards[uid]);
