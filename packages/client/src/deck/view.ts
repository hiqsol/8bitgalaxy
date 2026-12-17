// The Deck viewer's tabs: the Human and the Alien Deck (one list, two looks), the Galaxy deck of GalaxyDeck, its
// Worlds too, the Galaxy's cards given by example, the Sector tiles of Duel and the Anatomy of a card. A deck tab: cards table (rows Types,
// columns Levels), Level x Class balance, Prerequisites graph and Technology table, all filtered together:
// search, Class, Type, Technology kind and scope, a Technology or a LevelClass by click.
import { type Ability, cardText, isSocialType, isStructureType, type Klass, type SpaceType } from '@8bitgalaxy/engine';
import { SHAPES } from '../skin/shapes';
import { AMOUNT_ICONS, CLASS_SYMBOLS, type IconName, iconMarkup } from '../skin/symbols';
import { SPACE_LOOK, tileSvg } from '../spaceLook';
import { printedTech } from '../format';
import { keyOf } from '../keys';
import { faceHtml, type FaceOptions } from './face';
import {
  CLASS_NAMES, CLASSES, type Cls, D, type DeckCard, type End, eventKey, type GalaxyCard, KLASS, notation, plain,
  type Rules, SOURCES, type Tech, type Tile, TYPE_NAMES, unitOf,
} from './rules';

const UNITS: Record<string, string> = {
  m: 'Military', c: 'Culture', p: 'Production', s: 'Science', d: 'Defense', r: 'Range',
  l: 'Load (Capacity)', e: 'Energy', g: 'Goods', Draw: 'Draw',
};
const TYPES = ['S', 'H', 'B', 'C', 'HS', 'T', 'A', 'E', 'O', 'D', 'M', 'W'];
const KINDS = ['Action', 'Modifier', 'Immediate', 'Hub', 'None'];
const SCOPES = [...new Set(Object.values(D.techs).map((t) => t.scope))];
const ALL_LEVELS = [0, 1, 2, 3, 4, 5, 6, 7, 8];
type DeckName = 'Human' | 'Alien' | 'Galaxy' | 'Examples' | 'Sector' | 'Anatomy';
interface Deck {
  cards?: DeckCard[];
  race?: string;
  source: string;
  /** every Class has as many Ends at each Level as any other, Deck 5 */
  balanced?: boolean;
}
/* the tabs: the Human and the Alien Deck are one list in two looks, the Galaxy deck in the Galaxy tint */
const DECKS: Record<DeckName, Deck> = {
  Human: { cards: D.cards, race: 'Human', source: SOURCES.Deck, balanced: true },
  Alien: { cards: D.cards, race: 'Alien', source: SOURCES.Deck, balanced: true },
  Galaxy: { cards: D.galaxyDeck, race: 'Galaxy', source: SOURCES.Galaxy },
  Examples: { source: SOURCES.Examples },
  Sector: { source: SOURCES.Space },
  Anatomy: { source: SOURCES.Anatomy },
};
const HINTS: Partial<Record<DeckName, string>> = {
  Human: 'Rows are Types, columns the Level of the Strong End. Cards are drawn as the pp look of the game draws them, the Human Deck on white: Level, ExtraPrice and Prerequisites at the top left, Primary and Secondary at the right, the Weak End upside down. Click a card for details; hover a Technology to highlight every card that carries it.',
  Alien: 'The Alien Deck: the same cards as the Human one, drawn on black, see Duel 3. Rows are Types, columns the Level of the Strong End. Click a card for details; hover a Technology to highlight every card that carries it.',
  Galaxy: 'The Galaxy deck, one shuffle: the list of GalaxyDeck, the Worlds too, in the Galaxy tint, made as Deck cards under Galaxy names: an Ancient is a Hero, an Event a Ship, an Objective a Base, a Derelict a Tool, a World a Colony, a Monolith a Hyperstructure, see Galaxy 2. An Event, an Objective and a Monolith print a name, `-` gives nothing. Click a card for details.',
};
let cards: DeckCard[] = [];
let byKey: Record<string, DeckCard> = {};
let LEVELS: number[] = [];
const galaxyCards = D.galaxy;
const spaceTiles = D.space.tiles;
const $ = (id: string) => document.getElementById(id)!;
const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);

interface Filters {
  q: string;
  cls: Set<Cls>;
  type: Set<string>;
  kind: Set<string>;
  scope: Set<string>;
  tech: string | null;
  lc: { level: number; cls: Cls } | null;
  strongOnly: boolean;
  hide: boolean;
  deck: DeckName;
  ana: string | null;
  look: 'Human' | 'Alien';
  anaView: 'card' | 'slot';
}
const F: Filters = {
  q: '', cls: new Set(), type: new Set(), kind: new Set(), scope: new Set(),
  tech: null, lc: null, strongOnly: false, hide: false, deck: 'Human', ana: null, look: 'Human', anaView: 'card',
};
const SETS = ['cls', 'type', 'kind', 'scope'] as const;
const VALUES = ['q', 'tech', 'lc', 'strongOnly', 'hide', 'deck', 'ana', 'look', 'anaView'] as const;

function load() {
  try {
    const s = JSON.parse(localStorage.getItem('deckview') || '{}');
    for (const k of SETS) if (s[k]) F[k] = new Set(s[k]);
    for (const k of VALUES) if (k in s) (F as unknown as Record<string, unknown>)[k] = s[k];
    if (!['Human', 'Alien'].includes(F.look)) F.look = 'Human';
    if (!['card', 'slot'].includes(F.anaView)) F.anaView = 'card';
    if (!(F.deck in DECKS)) F.deck = 'Human';
  } catch {
    /* no storage: the defaults */
  }
  /* a tab by link: deck.html#Anatomy, a card's anatomy: deck.html#Anatomy/d:B4C */
  const [tab, card] = decodeURIComponent(location.hash.slice(1)).split('/');
  if (tab in DECKS) F.deck = tab as DeckName;
  if (card) F.ana = card;
}
function save() {
  try {
    localStorage.setItem('deckview', JSON.stringify({ ...F, cls: [...F.cls], type: [...F.type], kind: [...F.kind], scope: [...F.scope] }));
  } catch {
    /* no storage */
  }
}

const active = () => F.q.trim() || F.cls.size || F.type.size || F.kind.size || F.scope.size || F.tech || F.lc;
const ends = (c: DeckCard) => (F.strongOnly ? [c.strong] : [c.strong, c.weak]);
function matches(c: DeckCard) {
  if (F.q.trim() && !F.q.trim().toLowerCase().split(/\s+/).every((w) => c.search.includes(w))) return false;
  if (F.cls.size && !ends(c).some((e) => F.cls.has(e.cls))) return false;
  if (F.type.size && !F.type.has(c.type)) return false;
  if (F.kind.size && ![...c.kinds].some((k) => F.kind.has(k))) return false;
  if (F.scope.size && ![...c.scopes].some((s) => F.scope.has(s))) return false;
  if (F.tech && !c.techs.some((t) => t.name === F.tech)) return false;
  if (F.lc && !ends(c).some((e) => e.level === F.lc!.level && e.cls === F.lc!.cls)) return false;
  return true;
}
function techMatches(t: Tech) {
  if (F.q.trim() && !F.q.trim().toLowerCase().split(/\s+/).every((w) => `${t.name} ${t.desc} ${t.levels}`.toLowerCase().includes(w))) return false;
  if (F.cls.size && !t.classes.some((c) => F.cls.has(c))) return false;
  if (F.type.size && !t.types.some((n) => [...F.type].some((k) => TYPE_NAMES[k] === n))) return false;
  if (F.kind.size && !F.kind.has(t.kind)) return false;
  if (F.scope.size && !F.scope.has(t.scope)) return false;
  return true;
}

/* rendering */
/** Abilities in Notation, a Technology with its catalog entry */
function tok(list: Ability[], cls: Cls) {
  return list
    .map((given) => {
      // a spent Ability in brackets, it gives nothing, see [[PlusHero]] 4
      const spent = given.kind === 'spent';
      const a = given.kind === 'spent' ? given.of : given;
      const note = spent ? 'spent, gives nothing until a Restore. ' : '';
      if (a.kind === 'tech') {
        const info = D.techs[a.tech];
        const printed = printedTech(a.tech, KLASS[cls]);
        const label = spent ? `(${printed})` : printed;
        const event = info ? undefined : D.events[eventKey(a.tech)];
        if (event) return `<span class="t event" title="${esc(event)}">${esc(label)}</span>`;
        const tip = info ? `${label}${printed === a.tech ? '' : ` (${a.tech})`}: ${note}${info.hub || info.kind}, ${info.scope}. ${info.desc}` : `${a.tech}: not in the Technology catalog`;
        return `<span class="t${info ? '' : ' unknown'}" data-tech="${esc(a.tech)}" title="${esc(tip)}">${esc(label)}</span>`;
      }
      const unit = unitOf(a, cls);
      return `<span class="v ${(CLASSES as string[]).includes(unit) ? unit : 'u'}" title="${esc(note + (UNITS[unit] || ''))}">${esc(notation(given, cls))}</span>`;
    })
    .join(' ');
}
/* a Tool parks in a Unit Slot, see Tool#Notes#2 */
const UNIT_TYPES = new Set(['S', 'H', 'T']);
const KLASS_LEGACY: Record<Cls, string> = { m: 'Attack', c: 'Colonization', p: 'Production', s: 'Science' };
const spec = (name: string, cls: string, html: string | number) => `<div class="Spec ${name}"><div class="Value ${cls}">${html}</div></div>`;

function cardHtml(c: DeckCard) {
  return faceHtml(c.def, {
    race: DECKS[F.deck].race,
    text: cardText(c.def),
    attrs: { 'data-key': c.key, title: `${c.name}: ${c.line}` },
    extra: c.copies > 1 ? `<span class="copies">${c.copies}×</span>` : '',
  });
}

/** a row's Type in the left column: Hyper Structure breaks in two lines, the column stays narrow */
const rowName = (name: string) => name.replace('Hyperstructure', 'Hyper Structure');

function renderGrid() {
  const usedTypes = TYPES.filter((t) => cards.some((c) => c.type === t));
  const count = (f: (c: DeckCard) => boolean) => cards.filter(f).reduce((n, c) => n + c.copies, 0);
  let h = '<thead><tr><th></th>' + LEVELS.map((l) => `<th>Level ${l}<small>${count((c) => c.strong.level === l)} cards</small></th>`).join('') + '</tr></thead><tbody>';
  for (const t of usedTypes) {
    h += `<tr><th>${rowName(TYPE_NAMES[t])}<small>${count((c) => c.type === t)} cards</small></th>`;
    for (const l of LEVELS) {
      const cs = cards.filter((c) => c.type === t && c.strong.level === l).sort((a, b) => CLASSES.indexOf(a.strong.cls) - CLASSES.indexOf(b.strong.cls));
      /* a Structure is wide: in two rows, two of them one under another, the column stays narrow */
      const stack = cs.length && isStructureType(cs[0].def.type) ? ` style="grid-template-columns:repeat(${Math.ceil(cs.length / 2)}, max-content)"` : '';
      h += cs.length ? `<td><div class="cell"${stack}>${cs.map(cardHtml).join('')}</div></td>` : '<td class="empty"></td>';
    }
    h += '</tr>';
  }
  $('grid').innerHTML = h + '</tbody>';
}

function renderTechTable() {
  const carriers: Record<string, { c: DeckCard; end: 'Strong' | 'Weak' }[]> = {};
  for (const c of cards) for (const t of c.techs) (carriers[t.name] ||= []).push({ c, end: t.end });
  const list = Object.values(D.techs)
    .filter((t) => DECKS[F.deck].balanced || carriers[t.name])
    .sort((a, b) => CLASSES.indexOf(a.classes[0]) - CLASSES.indexOf(b.classes[0]) || a.minLevel - b.minLevel || a.name.localeCompare(b.name));
  let h = '<thead><tr><th>Technology</th><th>Levels</th><th>Kind</th><th>Scope</th><th>Carried by</th><th>Description</th></tr></thead><tbody>';
  for (const t of list) {
    const cs = carriers[t.name] || [];
    const chips = cs
      .map(({ c, end }) => {
        const e = end === 'Strong' ? c.strong : c.weak;
        return `<span class="carrier ${e.cls}" data-key="${c.key}" title="${end} End: ${esc(e.text)}">${c.id} ${end === 'Strong' ? '▲' : '▼'}</span>`;
      })
      .join('') || '<span class="tag">planned</span>';
    h += `<tr data-tech="${esc(t.name)}" class="${cs.length ? '' : 'planned'}">
      <td><b>${esc(t.name)}</b></td><td class="mono">${t.levels.replace(/(\d+)([mcps]+)/g, (_, l, k: string) => [...k].map((x) => `<span class="v ${x}">${l}${x}</span>`).join(''))}</td>
      <td>${esc(t.hub || t.kind)}</td><td><span class="tag">${esc(t.scope)}</span></td><td>${chips}</td><td class="desc">${esc(t.desc)}</td></tr>`;
  }
  $('tech').innerHTML = h + '</tbody>';
}

type Counts = Record<string, { s: number; w: number }>;
function balanceCounts(set: DeckCard[]): Counts {
  const n: Counts = {};
  for (const c of set)
    for (const [side, e] of [['s', c.strong], ['w', c.weak]] as const) {
      const k = e.level + e.cls;
      n[k] ||= { s: 0, w: 0 };
      n[k][side] += c.copies;
    }
  return n;
}
function renderBalance(matched: DeckCard[]) {
  const all = balanceCounts(cards);
  const sel = balanceCounts(matched);
  const count = (l: number, k: Cls) => (all[l + k] ? all[l + k].s + all[l + k].w : 0);
  // Deck 5: the count most Classes have at a Level is the one the others should have
  const mode = (l: number) => {
    const ns = CLASSES.map((k) => count(l, k));
    return ns.reduce((best, n) => (ns.filter((x) => x === n).length > ns.filter((x) => x === best).length ? n : best), ns[0]);
  };
  const expected = DECKS[F.deck].balanced ? Object.fromEntries(ALL_LEVELS.map((l) => [l, mode(l)])) : null;
  let h = '<thead><tr><th>Class \\ Level</th>' + ALL_LEVELS.map((l) => `<th>${l}</th>`).join('') + '<th>Total</th></tr></thead><tbody>';
  for (const k of CLASSES) {
    h += `<tr class="${k}"><th>${CLASS_NAMES[k]}</th>`;
    let total = 0;
    for (const l of ALL_LEVELS) {
      const a = all[l + k] || { s: 0, w: 0 };
      const n = a.s + a.w;
      const m = sel[l + k] ? sel[l + k].s + sel[l + k].w : 0;
      total += n;
      const cls = [expected && n !== expected[l] ? 'off' : '', n ? '' : 'zero', F.lc && F.lc.level === l && F.lc.cls === k ? 'on' : ''].join(' ');
      h += `<td class="${cls}" data-level="${l}" data-cls="${k}" title="${CLASS_NAMES[k]} Level ${l}: ${a.s} Strong + ${a.w} Weak${expected ? `, Deck 5 wants as many as the other Classes, ${expected[l]}` : ''}">
        <span class="n">${active() ? `${m}/${n}` : n}</span><span class="sw">${a.s} / ${a.w}</span></td>`;
    }
    h += `<td><span class="n">${total}</span></td></tr>`;
  }
  if (expected)
    h += '<tr class="exp"><th>Deck 5</th>' + ALL_LEVELS.map((l) => `<td>${expected[l]}</td>`).join('') + `<td>${ALL_LEVELS.reduce((s, l) => s + expected[l], 0)}</td></tr>`;
  $('bal').innerHTML = h + '</tbody>';
}

function renderGraph(matched: DeckCard[]) {
  const set = new Set(matched.map((c) => c.key));
  const W = 70;
  const H = 74;
  const X0 = 110;
  const Y0 = 34;
  const x = (l: number) => X0 + l * W * 1.25;
  const y = (k: Cls) => Y0 + CLASSES.indexOf(k) * H;
  const all = balanceCounts(cards);
  const r = (l: number, k: Cls) => {
    const a = all[l + k];
    return 8 + 2.2 * (a ? a.s + a.w : 0);
  };
  const edges: Record<string, { from: { level: number; cls: Cls }; to: { level: number; cls: Cls }; cards: DeckCard[] }> = {};
  for (const c of cards)
    for (const q of c.prereq) {
      const k = `${q.level}${q.cls}>${c.strong.level}${c.strong.cls}`;
      (edges[k] ||= { from: q, to: { level: c.strong.level, cls: c.strong.cls }, cards: [] }).cards.push(c);
    }
  const width = x(8) + 60;
  const height = Y0 + 3 * H + 40;
  let s = `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Prerequisites graph">`;
  s += '<defs>' + CLASSES.map((k) => `<marker id="ar-${k}" class="${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--${k})"/></marker>`).join('') + '</defs>';
  for (const l of ALL_LEVELS) s += `<text class="axis" x="${x(l)}" y="14" text-anchor="middle">Level ${l}</text>`;
  for (const k of CLASSES) s += `<text class="axis" x="8" y="${y(k)}" dominant-baseline="central" style="fill:var(--${k});font-weight:700">${CLASS_NAMES[k]}</text>`;
  for (const e of Object.values(edges)) {
    const x1 = x(e.from.level) + r(e.from.level, e.from.cls);
    const y1 = y(e.from.cls);
    const x2 = x(e.to.level) - r(e.to.level, e.to.cls) - 3;
    const y2 = y(e.to.cls);
    const mx = (x1 + x2) / 2;
    const live = !active() || e.cards.some((c) => set.has(c.key));
    s += `<path class="edge ${e.from.cls}${live ? '' : ' faded'}" d="M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}" stroke-width="${1.2 + e.cards.length * 1.1}" marker-end="url(#ar-${e.from.cls})"><title>${e.from.level}${e.from.cls.toUpperCase()} → ${e.cards.map((c) => c.name).join(', ')}</title></path>`;
  }
  for (const k of CLASSES)
    for (const l of ALL_LEVELS) {
      const a = all[l + k] || { s: 0, w: 0 };
      const live = !active() || matched.some((c) => ends(c).some((e) => e.level === l && e.cls === k));
      const on = F.lc && F.lc.level === l && F.lc.cls === k;
      s += `<g class="node ${k}${on ? ' on' : ''}${live ? '' : ' faded'}" data-level="${l}" data-cls="${k}"><title>${CLASS_NAMES[k]} ${l}: ${a.s} Strong + ${a.w} Weak Ends</title>
      <circle cx="${x(l)}" cy="${y(k)}" r="${r(l, k)}"/><text x="${x(l)}" y="${y(k)}">${a.s + a.w}</text></g>`;
    }
  $('graph').innerHTML = s + '</svg>';
}

function chipGroup<T extends string>(id: string, values: T[], set: Set<T>, label = (v: T): string => v, cls = (_: T) => '') {
  const g = $(id);
  g.querySelectorAll('.chip').forEach((b) => b.remove());
  for (const v of values) {
    const b = document.createElement('button');
    b.className = `chip ${cls(v)}${set.has(v) ? ' on' : ''}`;
    b.textContent = label(v);
    b.onclick = () => {
      if (set.has(v)) set.delete(v);
      else set.add(v);
      update();
    };
    g.appendChild(b);
  }
}
function renderFilters() {
  chipGroup('f-cls', CLASSES, F.cls, (v) => CLASS_NAMES[v], (v) => `cls ${v}`);
  chipGroup('f-type', TYPES.filter((t) => cards.some((c) => c.type === t)), F.type, (v) => TYPE_NAMES[v]);
  chipGroup('f-kind', KINDS, F.kind);
  chipGroup('f-scope', SCOPES, F.scope);
  const pills: [string, string][] = [];
  if (F.tech) pills.push(['tech', `Technology: ${F.tech}`]);
  if (F.lc) pills.push(['lc', `${CLASS_NAMES[F.lc.cls]} Level ${F.lc.level}`]);
  $('pills').innerHTML = pills.map(([k, t]) => `<span class="pill">${esc(t)} <button data-clear="${k}" aria-label="clear">×</button></span>`).join('');
  const q = $('q') as HTMLInputElement;
  if (document.activeElement !== q) q.value = F.q;
  ($('strongOnly') as HTMLInputElement).checked = F.strongOnly;
  ($('hide') as HTMLInputElement).checked = F.hide;
}

function update() {
  if (!DECKS[F.deck].cards) {
    renderTabs();
    return save();
  }
  const matched = cards.filter(matches);
  const keys = new Set(matched.map((c) => c.key));
  document.querySelectorAll<HTMLElement>('#grid .Card').forEach((el) => {
    const on = keys.has(el.dataset.key!);
    el.classList.toggle('dim', !on && !F.hide);
    el.style.display = !on && F.hide ? 'none' : '';
  });
  document.querySelectorAll<HTMLElement>('#grid td').forEach((td) => {
    const visible = [...td.querySelectorAll<HTMLElement>('.Card')].some((el) => el.style.display !== 'none');
    td.style.opacity = F.hide && td.querySelector('.Card') && !visible ? '.4' : '';
  });
  document.querySelectorAll<HTMLElement>('#tech tbody tr').forEach((tr) => {
    const t = D.techs[tr.dataset.tech!];
    tr.classList.toggle('gone', !techMatches(t) && !(F.tech === t.name));
    tr.classList.toggle('on', F.tech === t.name);
  });
  const n = matched.reduce((s, c) => s + c.copies, 0);
  const total = cards.reduce((s, c) => s + c.copies, 0);
  $('count').textContent = `${n} / ${total} cards`;
  renderBalance(matched);
  renderGraph(matched);
  renderFilters();
  renderTabs();
  save();
}

const dialog = () => $('detail') as HTMLDialogElement;
function showDetail(c: DeckCard) {
  const techs = [...new Map(c.techs.map((t) => [t.name, t])).values()];
  const endBlock = (e: End, side: string) => `<div class="de ${e.cls}"><h4>${side} End · Level ${e.level}${e.extra >= 0 ? '+' : ''}${e.extra} ${CLASS_NAMES[e.cls]}</h4>
    <div>Primary: ${tok(e.primary, e.cls) || '—'}</div><div>Secondary: ${tok(e.secondary, e.cls) || '—'}</div>${e.tertiary.length ? `<div>Tertiary: ${tok(e.tertiary, e.cls)}</div>` : ''}<div class="sub">Price ${e.level + e.extra}</div></div>`;
  dialog().innerHTML = `<button class="close" aria-label="close">×</button>
    <h3>${esc(c.name)}${c.copies > 1 ? ` <span class="tag">${c.copies}×</span>` : ''}</h3>
    <div class="sub">${esc(c.typeName)} · Price ${c.price}${c.prereq.length ? ' · needs ' + c.prereq.map((r) => `<span class="v ${r.cls}">${r.level}${r.cls.toUpperCase()}</span>`).join(' ') : ' · no Prerequisites'}</div>
    <div class="ends">${endBlock(c.strong, 'Strong')}${endBlock(c.weak, 'Weak')}</div>
    <code>${esc(c.line)}</code>
    ${techs.length ? '<dl>' + techs.map((t) => {
      const i = D.techs[t.name];
      return `<dt>${esc(t.name)} <span class="tag">${i ? esc(i.hub || i.kind) + ' · ' + esc(i.scope) : 'not in catalog'}</span></dt><dd>${esc(i ? i.desc : '')}</dd>`;
    }).join('') + '</dl>' : ''}`;
  dialog().showModal();
}

/* tabs */
const copies = (list: { copies: number }[]) => list.reduce((n, c) => n + c.copies, 0);
const TAB_COUNTS: Record<DeckName, () => string> = {
  Human: () => `${copies(D.cards)} cards`,
  Alien: () => `${copies(D.cards)} cards`,
  Galaxy: () => `${copies(D.galaxyDeck)} cards`,
  Examples: () => `${copies(galaxyCards)} cards`,
  Sector: () => `${copies(spaceTiles)} tiles`,
  Anatomy: () => `${Object.keys(A.properties).length} Properties`,
};
function renderTabs() {
  $('tabs').innerHTML = (Object.keys(DECKS) as DeckName[])
    .map((k) => `<button class="tab${F.deck === k ? ' on' : ''}" data-deck="${k}">${k}<small>${TAB_COUNTS[k]()}</small></button>`)
    .join('');
}
/* a tab of cards with Ends uses the filters and the analysis, the Galaxy and Space tabs draw their own */
function setDeck(deck: DeckName) {
  const was = DECKS[F.deck].cards;
  F.deck = deck;
  const d = DECKS[deck];
  if (d.cards && d.cards !== was) {
    F.type.clear();
    F.tech = null;
    F.lc = null;
  }
  $('v-deck').hidden = !d.cards;
  $('filters').hidden = !d.cards;
  $('v-galaxy').hidden = deck !== 'Examples';
  $('v-space').hidden = deck !== 'Sector';
  $('v-anatomy').hidden = deck !== 'Anatomy';
  $('meta').textContent = `${d.source} · ${TAB_COUNTS[deck]()} · ${Object.keys(D.techs).length} Technologies`;
  if (d.cards) {
    cards = d.cards;
    byKey = Object.fromEntries(cards.map((c) => [c.key, c]));
    LEVELS = [...new Set(cards.map((c) => c.strong.level))].sort((a, b) => a - b);
    $('hint-cards').textContent = HINTS[deck] ?? '';
    $('hint-bal').textContent = d.balanced
      ? 'Ends of each Class at each Level, Strong + Weak, against Deck 5: as many as every other Class. Click a cell to filter by that Level and Class.'
      : 'Ends of each Class at each Level, Strong + Weak, of every Galaxy card, the Worlds too: an Ancient is Military on its Strong End, see Ancient 2. Click a cell to filter by that Level and Class.';
    $('hint-tech').textContent = d.balanced
      ? 'The catalog in Technology, filtered with the cards. Grey rows are planned: no card carries them yet. Click a row to filter cards by it.'
      : 'The Technologies the Galaxy cards print, from the catalog in Technology; an Event prints its name instead. Click a row to filter cards by it.';
    (document.querySelector('.legend .rule6') as HTMLElement).hidden = !d.balanced;
    renderGrid();
    renderTechTable();
  }
  update();
  if (deck === 'Anatomy') renderAnatomy();
}

/* Galaxy cards: one Level and no Ends to draw, a name, the Type image and the rule text on the legacy card
   in the Galaxy tint; every Card has a Class and a Level, see Card#4 */
function galaxyCardHtml(c: GalaxyCard) {
  const image = D.images[c.type];
  const size = c.text.length > 95 ? 18 : 21;
  /* the 8-bit font is 1em a letter: the longest word fits the card */
  const longest = Math.max(...c.name.split(' ').map((w) => w.length));
  const nameSize = Math.min(26, Math.floor((250 - 74) / longest));
  const text = c.text[0].toUpperCase() + c.text.slice(1);
  const k = KLASS_LEGACY[c.cls];
  return `<div class="Card Galaxy gcard Unit" data-gkey="${c.key}" title="${esc(`${c.name}, ${CLASS_NAMES[c.cls]} ${c.level}: ${text}`)}">
    <div class="Specs Normal">${spec('Level', k, c.level)}</div>
    <div class="gname ${k}" style="font-size:${nameSize}px">${esc(c.name)}</div>
    ${image ? `<div class="gimg ${k}">${image.svg}</div>` : ''}
    ${c.defense ? `<div class="gdef ${k}">${c.defense}<small>def</small></div>` : ''}
    <div class="gtext" style="font-size:${size}px">${esc(text)}</div>
    ${c.copies > 1 ? `<span class="copies">${c.copies}×</span>` : ''}</div>`;
}
function renderGalaxy() {
  const rows = [['Event', 'Event', 'Event examples']];
  let h = '<tbody>';
  for (const [type, name, from] of rows) {
    const cs = galaxyCards.filter((c) => c.type === type).sort((a, b) => a.level - b.level || CLASSES.indexOf(a.cls) - CLASSES.indexOf(b.cls));
    h += `<tr><th>${esc(rowName(name))}<small>${copies(cs)} cards</small><small>${esc(from)}</small></th>
      <td><div class="cell" style="grid-template-columns:repeat(${Math.min(cs.length, 6)}, max-content)">${cs.map(galaxyCardHtml).join('')}</div></td></tr>`;
  }
  $('galaxy').innerHTML = h + '</tbody>';
}

/* Sector tiles: rows Types, columns Lengths, a Black hole has none; a tile lies across its cell as printed, see spaceLook.ts */
const tiles = (n: number) => `${n} tile${n === 1 ? '' : 's'}`;
const lengthName = (l: number) => (l ? `Length ${l}` : 'no Length');
/** a Tile, and under it, framed together, the Weak face it flips to once used, its Length hollow, see [[Sector]] */
function tileHtml(t: Tile) {
  const look = SPACE_LOOK[t.type];
  const weak = t.weak ? tileSvg({ type: t.weak.type, length: t.weak.length, spent: t.weak.spent, weak: true, was: t.weak.was, price: t.price }) : '';
  return `<div class="tile${t.weak ? ' pair' : ''}" data-skey="${t.key}" title="${esc(`${t.spec}: ${look.name}, ${lengthName(t.length)}, Price ${t.price}${t.weak ? `; used, it flips to ${t.weak.spec}` : ''}`)}">
    ${tileSvg({ type: t.type, length: t.length, plus: t.plus, price: t.price })}${weak}
    <div class="tcap"><code class="spec">${esc(t.spec)}${t.weak ? ` → ${esc(t.weak.spec)}` : ''}</code><span class="copies">${t.copies}×</span></div></div>`;
}
function renderSpace() {
  // a Black hole, of no Length, last
  const lengths = [...new Set(spaceTiles.map((t) => t.length))].sort((a, b) => (a || 99) - (b || 99));
  // a plain Space with a Plus of Power has its own row, after the plain ones
  const kinds = (Object.keys(SPACE_LOOK) as SpaceType[]).flatMap((k): [string, (t: Tile) => boolean][] =>
    k === 'normal'
      ? [[SPACE_LOOK[k].name, (t) => t.type === k && !t.plus], [`${SPACE_LOOK[k].name} +1 Power`, (t) => t.type === k && !!t.plus]]
      : [[SPACE_LOOK[k].name, (t) => t.type === k]],
  );
  const rows = kinds.map(([name, is]): [string, Tile[]] => [name, spaceTiles.filter(is)]);
  let h = '<thead><tr><th></th>' + lengths.map((l) => `<th>${lengthName(l)}<small>${tiles(copies(spaceTiles.filter((t) => t.length === l)))}</small></th>`).join('') + '</tr></thead><tbody>';
  for (const [name, list] of rows) {
    if (!list.length) continue;
    h += `<tr><th>${esc(rowName(name))}<small>${tiles(copies(list))}</small></th>`;
    for (const l of lengths) {
      const ts = list.filter((t) => t.length === l);
      h += ts.length ? `<td><div class="tiles">${ts.map(tileHtml).join('')}</div></td>` : '<td class="empty"></td>';
    }
    h += '</tr>';
  }
  $('space').innerHTML = h + '</tbody>';
}

function showGalaxyDetail(c: GalaxyCard) {
  dialog().innerHTML = `<button class="close" aria-label="close">×</button>
    <h3>${esc(c.name)}${c.copies > 1 ? ` <span class="tag">${c.copies}×</span>` : ''}</h3>
    <div class="sub">${esc(c.type)} · <span class="v ${c.cls}">${CLASS_NAMES[c.cls]} ${c.level}</span>${c.defense ? ` · Defense ${c.defense}` : ''} · ${esc(c.source)}</div>
    <p>${esc(c.text[0].toUpperCase() + c.text.slice(1))}</p>`;
  dialog().showModal();
}
function showSpaceDetail(t: Tile) {
  const rules = D.space.rules[t.type] || [];
  dialog().innerHTML = `<button class="close" aria-label="close">×</button>
    <h3>${esc(SPACE_LOOK[t.type].name)} · ${lengthName(t.length)} <span class="tag">${t.copies}×</span></h3>
    <div class="sub"><code>${esc(t.spec)}</code> · Price ${t.price} · ${t.placed ? `${t.placed} laid on the Weak face at the start, Duel 6.1, SpaceBag 7${t.copies > t.placed ? `, ${t.copies - t.placed} in the Space bag, SpaceBag` : ''}` : 'in the Space bag, SpaceBag'}${t.weak ? ` · used, it flips to its Weak face <code>${esc(t.weak.spec)}</code>, a Manage restores it, Space 9-12, SpaceBag 4` : ''}</div>
    ${rules.length ? '<ol>' + rules.map((r) => `<li>${esc(r)}</li>`).join('') + '</ol>' : '<p class="sub">A plain Sector: no rules of its own.</p>'}`;
  dialog().showModal();
}

/* Anatomy: one card, every Property and State the rules define, drawn as the pp look draws it */
const A = D.anatomy;
type AnaCard = DeckCard & { akey: string };
const ANA_CARDS: AnaCard[] = [...D.cards.map((c) => ({ ...c, akey: 'd:' + c.key })), ...D.world.map((c) => ({ ...c, akey: 'w:' + c.key }))];
const anaByKey = Object.fromEntries(ANA_CARDS.map((c) => [c.akey, c]));
/* an example of each Type: the card nearest to Level 4, it prints the most */
const ANA_EXAMPLES = Object.fromEntries(
  TYPES.map((t) => [t, ANA_CARDS.filter((c) => c.type === t).sort((a, b) => Math.abs(a.strong.level - 4) - Math.abs(b.strong.level - 4) || b.prereq.length - a.prereq.length)[0]] as const).filter(([, c]) => c),
) as Record<string, AnaCard>;
const WL = /\[\[([^\]|#]*)(#[^\]|]*)?(?:\\?\|([^\]]*))?\]\]/g;
const anchorText = (a?: string) => (a ? ' ' + a.slice(1).replace(/#/g, ' ') : '');
/* a rule in markdown: links are defined terms, a link to an item reads as Page 3.1 */
const md = (s: string) =>
  esc(s)
    .replace(WL, (_, p: string, a?: string, l?: string) => `<span class="term" title="${esc(p + (a || ''))}">${esc(l || p + anchorText(a))}</span>`)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
function rulesHtml(page: Rules, skip = 0) {
  const li = ([n, t]: [string, string]) => `<li style="padding-left:${(n.split('.').length - 1) * 22}px"><span class="n">${n}</span><span>${md(t)}</span></li>`;
  return (
    `<ol class="rules">${page.rules.slice(skip).map(li).join('')}</ol>` +
    (page.notes.length ? `<details class="notes"><summary>Notes (${page.notes.length})</summary><ol class="rules">${page.notes.map(li).join('')}</ol></details>` : '')
  );
}

/* the Type table of Card: a value is L, X, a number or their sum, `-` is none */
const TYPE_HEAD = A.types[0].map(plain);
const TYPE_ROWS = Object.fromEntries(A.types.slice(1).map((r) => [plain(r[0]), r]));
const typeCell = (c: { typeName: string }, name: string) => plain((TYPE_ROWS[c.typeName] || [])[TYPE_HEAD.findIndex((h) => h.startsWith(name))] || '-');
function evalExpr(expr: string, e: End) {
  if (!/^[LX\d +]+$/.test(expr)) return null;
  return expr.split('+').reduce((s, t) => s + (t.trim() === 'L' ? e.level : t.trim() === 'X' ? e.extra : +t), 0);
}
/* Price and Size stay at least 1, ExtraPrice 3 */
const atLeast1 = (v: number | null) => (v === null ? null : Math.max(1, v));
const derived = {
  Range: (c: DeckCard, e: End) => evalExpr(typeCell(c, 'Range'), e),
  Capacity: (c: DeckCard, e: End) => evalExpr(typeCell(c, 'Capacity'), e),
  Size: (c: DeckCard, e: End) => atLeast1(evalExpr(typeCell(c, 'Size'), e)),
  Price: (_: DeckCard, e: End) => atLeast1(e.level + e.extra),
};
const roleOf = (c: { typeName: string }) => typeCell(c, 'Role');
const originsOf = (c: { typeName: string }) => typeCell(c, 'Origin').split(/,\s*/);
const isUnit = (c: DeckCard) => UNIT_TYPES.has(c.type);
/* Class 5: Military handles Actors, Culture Social Cards, Production Industrial ones, Science any */
const handledBy = (c: { typeName: string }) =>
  CLASSES.filter((k) => {
    const h = A.handles[k];
    return h.any || (h.role && roleOf(c) === h.role) || (h.origin && originsOf(c).includes(h.origin));
  });
/* Military power of an End: its own Power on a Military End, a printed `+Nm` and a `+1Power` on any */
const militaryPower = (e: End) =>
  [...e.primary, ...e.secondary, ...e.tertiary].reduce(
    (n, a) => n + (a.kind !== 'plus' ? 0 : a.what === 'anypower' || (a.what === 'power' && (a.klass === 'M' || (!a.klass && e.cls === 'm'))) ? a.n : 0),
    0,
  );
/* Defense 3: its Military power, else 1 in a Star; its Plus Defense adds */
const defense = (e: End, where: 'hand' | 'field') =>
  militaryPower(e) + [...e.primary, ...e.secondary, ...e.tertiary].reduce((n, a) => n + (a.kind === 'plus' && a.what === 'defense' ? a.n : 0), 0) ||
  (where === 'hand' ? 0 : 1);
const signed = (n: number) => (n > 0 ? '+' : '') + n;
const lc = (e: { level: number; cls: Cls }) => `<span class="v ${e.cls}">${e.level}${e.cls.toUpperCase()}</span>`;
const endChip = (e: End, mark: string, html: string | number | null) => `<span class="ev ${e.cls}"><i>${mark}</i>${html}</span>`;
const ends2 = (c: DeckCard, f: (e: End) => string | number | null) => endChip(c.strong, '▲', f(c.strong)) + endChip(c.weak, '▼', f(c.weak));
const abilities = (e: End) => [tok(e.primary, e.cls), tok(e.secondary, e.cls), tok(e.tertiary, e.cls)].filter(Boolean).join(' · ') || '<span class="no">nothing</span>';
const anaRace = (c: DeckCard) => (c.type === 'W' ? 'Galaxy' : F.look);

function anaCardHtml(c: DeckCard, o: FaceOptions & { slot?: boolean } = {}) {
  return faceHtml(c.def, { race: o.race || anaRace(c), turned: o.turned, altered: o.altered, attrs: o.slot ? { class: 'inslot' } : {} });
}

/* where a Property shows on the drawn card, or what it is derived from: the callouts it lights */
const PROP_CALLOUTS: Record<string, string[]> = {
  Side: ['bFaction', 'bHidden', 'bDamaged', 'bRole'], End: ['endS', 'endW', 'bHidden', 'bDamaged'],
  Faction: ['faction', 'bFaction'], Class: ['lcS', 'lcW'], Level: ['lcS', 'lcW'], ExtraPrice: ['xS', 'xW'],
  Type: ['type'], PrimaryAbility: ['priS', 'priW'], SecondaryAbility: ['secS', 'secW'], TertiaryAbility: ['terS', 'terW'], Trait: [], Prerequisites: ['req'],
  Defense: ['lcS', 'lcW'], Capacity: ['lcS', 'lcW', 'type'], Range: ['lcS', 'lcW', 'type'], Price: ['lcS', 'xS'],
  Size: ['lcS', 'xS', 'lcW', 'xW', 'type'], Role: ['type', 'bRole'], Origin: ['type'],
};
const PROP_TITLES: Record<string, string> = { PrimaryAbility: 'Primary Ability', SecondaryAbility: 'Secondary Ability', TertiaryAbility: 'Tertiary Ability' };

interface Callout {
  id: string;
  name: string;
  val: string;
  e?: End;
  /** the selectors of what it points at, `.Card` the whole card */
  t: string[];
  text?: boolean;
  side?: 'L' | 'R' | 'T' | 'B';
  edge?: boolean;
  mark?: string;
}
function frontCallouts(c: DeckCard): Callout[] {
  const S = c.strong;
  const W = c.weak;
  const sp = (n: string, k: string) => `.Specs.${n} .Spec.${k} .Value`;
  const end = (e: End, n: string, mark: string): (Callout | false | 0)[] => [
    { id: 'lc' + mark, name: 'Level · Class', val: `${e.level} ${CLASS_NAMES[e.cls]}`, e, t: [sp(n, 'Level'), `.Specs.${n} .Badge-level`] },
    e.extra !== 0 && { id: 'x' + mark, name: 'ExtraPrice', val: signed(e.extra), e, t: [sp(n, 'Extracost'), `.Specs.${n} .Badge-price`], text: true },
    e.primary.length && { id: 'pri' + mark, name: 'Primary Ability', val: tok(e.primary, e.cls), e, t: [sp(n, 'Power')], text: true },
    e.secondary.length && { id: 'sec' + mark, name: 'Secondary Ability', val: tok(e.secondary, e.cls), e, t: [sp(n, 'Cooperation')], text: true },
    e.tertiary.length && { id: 'ter' + mark, name: 'Tertiary Ability', val: tok(e.tertiary, e.cls), e, t: [`.Specs.${n} .Spec.Cooperation .Tertiary`], text: true },
  ];
  return [
    ...end(S, 'Normal', 'S'),
    ...end(W, 'Alternative', 'W'),
    c.prereq.length && { id: 'req', name: 'Prerequisites', val: c.prereq.map(lc).join(' '), t: ['.Specs.Normal .Spec[class*="Require"] .Value'] },
    { id: 'type', name: 'Type · image', val: `${c.typeName}${c.type === 'W' ? ' (World)' : ''}`, t: ['.Image svg', '.Specs.Normal .Badge-type'], side: 'L' as const },
    { id: 'faction', name: 'Faction · color', val: c.type === 'W' ? 'none: Galaxy tint' : `${F.look} deck`, t: ['.Card'], side: 'R' as const, edge: true },
    { id: 'endS', name: 'Strong End · up', val: `${S.level}+${S.extra} ${CLASS_NAMES[S.cls]}`, e: S, t: ['.Card'], side: 'T' as const },
    { id: 'endW', name: 'Weak End · upside down', val: `${W.level}+${W.extra} ${CLASS_NAMES[W.cls]}`, e: W, t: ['.Card'], side: 'B' as const },
  ]
    .filter((co): co is Callout => Boolean(co))
    .map((co) => ({ ...co, mark: co.e ? (co.e === S ? '▲' : '▼') : '' }));
}
function backCallouts(c: DeckCard): Callout[] {
  const unit = isUnit(c);
  return [
    { id: 'bHidden', name: 'Hidden End · up', val: 'plain', t: ['.Back1'], side: 'L' },
    { id: 'bDamaged', name: 'Damaged End', val: 'hatched', t: ['.Back2'], side: 'L' },
    { id: 'bFaction', name: 'Faction', val: c.type === 'W' ? 'none: Galaxy tint' : `${F.look}: color and design`, t: ['.Card'], side: 'R', edge: true },
    { id: 'bRole', name: 'Role', val: unit ? 'Unit: vertical' : 'Structure: horizontal', t: ['.Card'], side: 'R', edge: true },
  ];
}

const LW = 200;
const PAD = 34;
function diagramHtml(c: DeckCard, opts: FaceOptions, zoom: number) {
  const w = (isUnit(c) ? 250 : 350) * zoom;
  const h = (isUnit(c) ? 350 : 250) * zoom;
  return `<div class="dia" style="width:${LW * 2 + w}px;height:${h + PAD * 2}px">
    <div class="dcard" style="left:${LW}px;top:${PAD}px"><div style="zoom:${zoom}">${anaCardHtml(c, opts)}</div></div>
    <svg class="lines"></svg><div class="cos"></div></div>`;
}
/* the text of a Value, not its box: a Power box is the card's whole width */
function targetRect(el: Element, text?: boolean) {
  if (text) {
    const r = document.createRange();
    r.selectNodeContents(el);
    const b = r.getBoundingClientRect();
    if (b.width) return b;
  }
  return el.getBoundingClientRect();
}
interface Placed extends Callout {
  rects: { x: number; y: number; w: number; h: number }[];
  cy: number;
  y: number;
  h: number;
}
function layoutDia(box: HTMLElement | null, callouts: Callout[]) {
  if (!box || !box.offsetParent) return;
  const B = box.getBoundingClientRect();
  const rel = (r: DOMRect) => ({ x: r.left - B.left, y: r.top - B.top, w: r.width, h: r.height });
  const card = box.querySelector('.Card')!;
  const C = rel(card.getBoundingClientRect());
  const items = callouts
    .map((co): Placed | null => {
      const rects = co.t
        .flatMap((sel) => (sel === '.Card' ? [card] : [...box.querySelectorAll(sel)]))
        .map((el) => rel(targetRect(el, co.text)))
        .filter((r) => r.w);
      if (!rects.length) return null;
      const cx = rects.reduce((s, r) => s + r.x + r.w / 2, 0) / rects.length;
      const cy = rects.reduce((s, r) => s + r.y + r.h / 2, 0) / rects.length;
      return { ...co, rects, cy, y: 0, h: 0, side: co.side || (cx < C.x + C.w / 2 ? 'L' : 'R') };
    })
    .filter((it): it is Placed => it !== null);
  const cos = box.querySelector<HTMLElement>('.cos')!;
  cos.innerHTML = items
    .map((it, i) => `<div class="co ${'TB'.includes(it.side!) ? 'C' : it.side} ${it.e ? it.e.cls : ''}" data-co="${it.id}" data-i="${i}">
    <b>${it.mark ? `<i>${it.mark}</i> ` : ''}${esc(it.name)}</b><span class="val">${it.val}</span></div>`)
    .join('');
  const el = (i: number) => cos.querySelector<HTMLElement>(`[data-i="${i}"]`)!;
  const W = box.clientWidth;
  const H = box.clientHeight;
  for (const side of ['L', 'R']) {
    const list = items.filter((it) => it.side === side).sort((a, b) => a.cy - b.cy);
    list.forEach((it) => (it.h = el(items.indexOf(it)).offsetHeight));
    let y = 0;
    for (const it of list) {
      it.y = Math.max(it.cy - it.h / 2, y);
      y = it.y + it.h + 5;
    }
    let limit = H;
    for (const it of [...list].reverse()) {
      if (it.y + it.h > limit) it.y = limit - it.h;
      limit = it.y - 5;
    }
  }
  let svg = '';
  items.forEach((it, i) => {
    const e = el(i);
    let paths = '';
    let dots = '';
    if (it.side === 'T' || it.side === 'B') {
      /* an End is a half of the card: the label above or below it, the half lights on hover */
      const top = it.side === 'T';
      e.style.left = `${C.x + C.w / 2 - e.offsetWidth / 2}px`;
      e.style.top = top ? `${C.y - e.offsetHeight - 6}px` : `${C.y + C.h + 6}px`;
      svg += `<g class="g" data-g="${it.id}"><rect class="tgt" x="${C.x}" y="${top ? C.y : C.y + C.h / 2}" width="${C.w}" height="${C.h / 2}" rx="8"/></g>`;
      return;
    }
    const L = it.side === 'L';
    const ly = it.y + it.h / 2;
    e.style.top = `${it.y}px`;
    e.style[L ? 'left' : 'right'] = '4px';
    const lx = L ? 4 + e.offsetWidth : W - 4 - e.offsetWidth;
    const ex = L ? C.x - 14 : C.x + C.w + 14;
    const tgts = it.rects
      .map((r) => {
        const tx = it.edge ? (L ? C.x : C.x + C.w) : L ? r.x : r.x + r.w;
        const ty = Math.min(Math.max(ly, r.y + 3), r.y + r.h - 3);
        paths += `M${lx},${ly} H${ex} L${tx},${ty} `;
        dots += `<circle class="dot" cx="${tx}" cy="${ty}" r="3.5"/>`;
        return it.edge ? '' : `<rect class="tgt" x="${r.x - 3}" y="${r.y - 3}" width="${r.w + 6}" height="${r.h + 6}" rx="4"/>`;
      })
      .join('');
    const whole = it.edge ? `<rect class="tgt" x="${C.x - 4}" y="${C.y - 4}" width="${C.w + 8}" height="${C.h + 8}" rx="14"/>` : '';
    svg += `<g class="g" data-g="${it.id}">${tgts}${whole}<path class="halo" d="${paths}"/><path class="ln" d="${paths}"/>${dots}</g>`;
  });
  box.querySelector('svg.lines')!.innerHTML = svg;
}

function propTile(name: string, kind: string, c: DeckCard) {
  const page = A.properties[name];
  const S = c.strong;
  const type = c.typeName;
  const formula = (n: string) => `<span class="fx">${esc(type)}: ${esc(typeCell(c, n))}</span>`;
  const DERIVED_FROM: Record<string, string> = {
    Defense: 'Military power, Plus Defense', Capacity: 'Level, Type', Range: 'Level, Type', Price: 'Level, ExtraPrice',
    Size: 'Level, ExtraPrice, Type', Role: 'Type', Origin: 'Type',
  };
  const value = ({
    Side: () => '<span class="ev">Front: drawn above</span><span class="ev">Back: below it</span>',
    End: () => ends2(c, (e) => `${e === S ? 'Strong' : 'Weak'} ${lc(e)}`),
    Faction: () => (c.type === 'W' ? '<span class="ev">none: a World is a Galaxy card</span>' : `<span class="ev">${F.look}</span><span class="note sub">the same card in both decks, Deck 1</span>`),
    Class: () => ends2(c, (e) => CLASS_NAMES[e.cls]),
    Level: () => ends2(c, (e) => e.level),
    ExtraPrice: () => ends2(c, (e) => (e.extra ? signed(e.extra) : '0, not printed')),
    Type: () => `<span class="ev">${esc(type)}${c.type === 'W' ? ', a World' : ''}</span>`,
    PrimaryAbility: () => ends2(c, (e) => tok(e.primary, e.cls) || 'nothing'),
    SecondaryAbility: () => ends2(c, (e) => tok(e.secondary, e.cls) || 'none'),
    TertiaryAbility: () => ends2(c, (e) => tok(e.tertiary, e.cls) || 'none'),
    Trait: () => '<span class="ev">none printed</span>',
    Prerequisites: () => (c.prereq.length ? c.prereq.map((r) => `<span class="ev ${r.cls}">${lc(r)}</span>`).join('') : '<span class="ev">none</span>'),
    Defense: () => ends2(c, (e) => defense(e, 'field')) + '<span class="fx">Military power and Plus Defense, with neither 1 in a Star</span>',
    Capacity: () => ends2(c, (e) => derived.Capacity(c, e)) + formula('Capacity'),
    Range: () => ends2(c, (e) => derived.Range(c, e)) + formula('Range'),
    Price: () => `<span class="ev">card ${derived.Price(c, S)}</span>` + ends2(c, (e) => derived.Price(c, e)) + '<span class="fx">L + X</span>',
    Size: () => ends2(c, (e) => derived.Size(c, e)) + formula('Size'),
    Role: () => `<span class="ev">${esc(roleOf(c))}${roleOf(c) === 'Actor' ? ', a Unit' : ''}</span>`,
    Origin: () => originsOf(c).map((o) => `<span class="ev">${esc(o)}</span>`).join(''),
  } as Record<string, () => string>)[name];
  return `<div class="ptile" data-prop="${name}">
    <h4>${esc(PROP_TITLES[name] || name)} <span class="tag">${kind}</span>${DERIVED_FROM[name] ? `<span class="from">from ${DERIVED_FROM[name]}</span>` : ''}</h4>
    ${value ? `<div class="this"><b>${esc(c.name)}</b>${value()}</div>` : ''}
    ${page ? rulesHtml(page, 1) : ''}</div>`;
}
function renderProps(c: DeckCard) {
  const KIND_TEXT: Record<string, string> = { physical: 'the card as an object', explicit: 'printed on the card', implicit: 'derived from other Properties' };
  $('a-props').innerHTML = Object.entries(A.kinds)
    .map(([kind, names]) => `<div class="pgroup">
    <h3>${kind} <span>· ${KIND_TEXT[kind]}</span></h3>
    <div class="ptiles">${names.map((n) => propTile(n, kind, c)).join('')}</div></div>`)
    .join('');
}

/* the States: the card on the Field in each one, and in Home */
interface StateCol {
  id: string;
  name: string;
  sub: string;
  page?: string | null;
  home?: boolean;
  o: FaceOptions;
  pocket?: string;
}
function stateCols(c: DeckCard): StateCol[] {
  const unit = isUnit(c);
  const row = (name: string) => A.stateTable.find((r) => plain(r[0]) === name)?.map(plain);
  const st = (name: string, fallback = '') => {
    const r = row(name);
    return r ? `${r[2]} up · ${r[3]} End up` : fallback;
  };
  return [
    { id: 'strong', name: unit ? 'Face up' : 'Ready', sub: unit ? 'Front up · Strong End up' : st('Ready'), page: unit ? null : 'Ready', o: {}, pocket: 'Weak End' },
    { id: 'weak', name: unit ? 'Face up' : 'Depleted', sub: unit ? 'Front up · Weak End up' : st('Depleted'), page: unit ? null : 'Depleted', o: { altered: true }, pocket: 'Strong End' },
    { id: 'hidden', name: 'Hidden', sub: st('Hidden'), page: 'Hidden', o: { turned: true }, pocket: 'Damaged End' },
    { id: 'damaged', name: 'Damaged', sub: st('Damaged'), page: 'Damaged', o: { turned: true, altered: true }, pocket: 'Hidden End' },
    { id: 'home', name: unit ? 'In Hand, History' : 'In Home', sub: 'no Side or End State, Home 2', home: true, o: {} },
  ];
}
type Cell = { html: string; ref?: string };
function stateRows(c: DeckCard): [string, string, Record<string, Cell>][] {
  const unit = isUnit(c);
  const S = c.strong;
  const W = c.weak;
  const no = (t: string, ref?: string): Cell => ({ html: `<span class="no">${t}</span>`, ref });
  const v = (html: string | number | null, ref?: string): Cell => ({ html: String(html), ref });
  const both = (f: (e: End) => string | number | null, ref: string) => ({ strong: v(f(S), ref), weak: v(f(W), ref) });
  const control = roleOf(c) === 'Structure' ? 'Structure' : 'Unit';
  const rows: ([string, Record<string, Cell>] | [string, string, Record<string, Cell>])[] = [
    ['Seen by', { strong: v('everyone'), weak: v('everyone'), hidden: v('its player only', 'Hidden 2'), damaged: v('anyone may look', 'Damaged 5'), home: unit ? v('Hand: its player only', 'Hand 2') : no('—') }],
    ['Level · Class', 'it provides', { ...both(lc, 'Level 4'), hidden: no('once revealed', 'Hidden 3.8, 4'), damaged: no('none: not Active', 'ActiveFor 2.1'), home: v(`${lc(S)} or ${lc(W)}: one, of the player's choice`, 'Level 4') }],
    ['Abilities', 'Primary · Secondary', { ...both(abilities, 'End 6'), hidden: no('none until revealed', 'Hidden 4.1'), damaged: no('none: no Participant', 'Damaged 6'), home: unit ? v('those of the End selected', 'End 6') : no('—') }],
    ['Range', '', { ...both((e) => derived.Range(c, e), 'Card'), hidden: unit ? v('1', 'Hidden 3.2') : no("0: doesn't move", 'Hidden 3.3'), damaged: no('none: moves only as Cargo', 'Damaged 8'), home: no('—') }],
    ['Capacity', '', { ...both((e) => derived.Capacity(c, e), 'Card'), hidden: unit ? v('1, carries as a Hero', 'Hidden 3.2') : no('—'), damaged: no('none', 'Damaged 6'), home: no('—') }],
    ['Size', 'as Cargo', { ...both((e) => derived.Size(c, e), 'Card'), hidden: no('never Cargo', 'Hidden 3.4'), damaged: v(`${derived.Size(c, W)}: its Weak End's`, 'Damaged 8, Size 3'), home: no('—') }],
    ['Defense', '', {
      ...both((e) => defense(e, 'field'), 'Defense 3'), hidden: no('as face up, revealed in Combat', 'Hidden 4.1'), damaged: no('none: 1 Military power destroys it', 'Damaged 7'),
      home: unit ? v(`${defense(S, 'hand')} / ${defense(W, 'hand')}: no 1 out of a Star`, 'Defense 3') : no('—'),
    }],
    ['Control', 'it gives in a Star', { strong: v(control, 'ControlledBy 2'), weak: v(control, 'ControlledBy 2'), hidden: v(`${control}, by its Role`, 'Hidden 3.1'), damaged: no('none', 'ControlledBy 2'), home: no('—') }],
    ['Active', 'for its Faction', { strong: v('yes'), weak: v('yes'), hidden: v('yes'), damaged: no('no', 'ActiveFor 2.1'), home: v(unit ? 'yes, in Hand or History' : 'only in History', 'ActiveFor 2.3') }],
  ];
  return rows.map((r) => (r.length === 2 ? [r[0], '', r[1]] : r));
}
function renderStates(c: DeckCard) {
  const cols = stateCols(c);
  const slot = F.anaView === 'slot';
  const card = (col: StateCol) => {
    const html = anaCardHtml(c, { ...col.o, slot: slot && !col.home });
    return `<div class="scard">${slot && !col.home ? `<div class="slotf">${html}<div class="pocket">${esc(col.pocket)} in the Pocket</div></div>` : html}</div>`;
  };
  let h = `<thead><tr><th></th>${cols.map((col) => `<th data-col="${col.id}">${card(col)}<b>${esc(col.name)}</b><small>${esc(col.sub)}</small></th>`).join('')}</tr></thead><tbody>`;
  for (const [label, sub, cells] of stateRows(c))
    h += `<tr><th>${esc(label)}${sub ? `<small>${esc(sub)}</small>` : ''}</th>${cols.map((col) => {
      const x = cells[col.id];
      return `<td data-col="${col.id}">${x.html}${x.ref ? `<span class="ref">${esc(x.ref)}</span>` : ''}</td>`;
    }).join('')}</tr>`;
  const stateRule = A.states.State.rules.find(([n]) => n === '3');
  const levelRule = A.properties.Level.rules.find(([n]) => n === '4');
  h += `<tr><th>Rules</th>${cols.map((col) => `<td data-col="${col.id}">${col.page
    ? `<details class="notes"><summary>${col.page}</summary>${rulesHtml(A.states[col.page], 1)}</details>`
    : col.home && levelRule ? `<details class="notes"><summary>Home 2, Level 4</summary><ol class="rules"><li><span class="n"></span><span>${md(levelRule[1])}</span></li></ol></details>`
    : stateRule ? `<details class="notes"><summary>State 3</summary><ol class="rules"><li><span class="n">3</span><span>${md(stateRule[1])}</span></li></ol></details>` : ''}</td>`).join('')}</tr>`;
  $('a-states').innerHTML = h + '</tbody>';
  $('a-states-hint').textContent =
    `State: a card on the Field shows its State by the Side and the End up, ${isUnit(c) ? 'a face-up Unit has no other State' : 'a face-up Structure is Ready or Depleted'}; a card in Home has none. Each column is ${c.name} in that State, ` +
    'then what it provides there, with the rule that says so. Drawn in a Slot, a card shows only the End up, the other End is inside the Pocket, Slot 2.';
}

function renderFlow() {
  const N: Record<string, { x: number; y: number; title: string; sub: string; k: string; col?: string }> = {
    factory: { x: 10, y: 40, title: 'Factory', sub: 'Home pile', k: 'pile' },
    hand: { x: 10, y: 196, title: 'Hand', sub: 'Home', k: 'pile', col: 'home' },
    strong: { x: 300, y: 40, title: 'Face up · Strong End', sub: 'a Structure is Ready', k: 'face', col: 'strong' },
    weak: { x: 660, y: 40, title: 'Face up · Weak End', sub: 'a Structure is Depleted', k: 'face', col: 'weak' },
    hidden: { x: 300, y: 266, title: 'Hidden', sub: 'Back up · Hidden End', k: 'back', col: 'hidden' },
    damaged: { x: 660, y: 266, title: 'Damaged', sub: 'Back up · Damaged End', k: 'back', col: 'damaged' },
    discard: { x: 980, y: 40, title: 'Discard', sub: 'Home pile', k: 'pile' },
    destroyed: { x: 980, y: 266, title: 'Factory', sub: 'Home pile', k: 'pile' },
  };
  const nw = (n: { x: number }) => (n.x < 200 || n.x > 900 ? 150 : 200);
  const NH = 58;
  const E: { d: string; cls?: string; lab?: [number, number, string, string, string] }[] = [
    { d: 'M160,69 H298', cls: 'build', lab: [229, 49, 'mid', 'Create', 'Ready 2'] },
    { d: 'M160,215 C230,215 240,90 298,90', lab: [234, 122, 'end', 'Takeoff,', 'either End · Takeoff 3'] },
    { d: 'M160,240 C230,240 240,290 298,290', lab: [182, 296, '', 'Takeoff with', 'Stealth · Stealth 4'] },
    { d: 'M500,58 H658', lab: [579, 38, 'mid', 'Deplete a Structure, Rotate', 'Deplete 1.2, Manage 2.1'] },
    { d: 'M660,84 H502', lab: [579, 112, 'mid', 'Restore, Rotate', 'Restore 1, Manage 2.1'] },
    { d: 'M370,98 V264', lab: [362, 182, 'end', 'Stealth', 'Stealth 3'] },
    { d: 'M430,264 V100', lab: [438, 182, '', 'reveal', 'Hidden 4'] },
    { d: 'M730,98 V264', cls: 'combat', lab: [722, 182, 'end', 'lost in Combat', 'Damaged 2'] },
    { d: 'M790,264 V100', cls: 'build', lab: [798, 172, '', 'Recover: Weak End,', 'Strong for 1 more · Recover 4'] },
    { d: 'M500,300 H658', cls: 'combat', lab: [579, 280, 'mid', 'lost in Combat', 'Damaged 2'] },
    { d: 'M480,98 L672,264', cls: 'combat' },
    { d: 'M860,69 H978', lab: [919, 49, 'mid', 'Deplete a Unit', 'Deplete 1.1'] },
    { d: 'M860,300 H978', cls: 'combat', lab: [919, 280, 'mid', 'Destroy', 'Damaged 3, 7'] },
  ];
  let s = `<svg viewBox="0 0 1140 350" width="1140" height="350" role="img" aria-label="Card State transitions"><defs>
    <pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="var(--panel)"/><rect width="3" height="8" fill="var(--chip)"/></pattern>
    ${['muted', 'bad', 'good'].map((k) => `<marker id="fa-${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 z" fill="var(--${k})"/></marker>`).join('')}</defs>
    <rect class="band" x="0" y="0" width="170" height="350" rx="10"/><text class="bandt" x="85" y="20" text-anchor="middle">HOME</text>
    <rect class="band" x="270" y="0" width="620" height="350" rx="10" opacity=".55"/><text class="bandt" x="580" y="20" text-anchor="middle">FIELD</text>
    <rect class="band" x="970" y="0" width="170" height="350" rx="10"/><text class="bandt" x="1055" y="20" text-anchor="middle">HOME</text>`;
  for (const e of E) {
    s += `<path class="edge ${e.cls || ''}" d="${e.d}" marker-end="url(#fa-${e.cls === 'combat' ? 'bad' : e.cls === 'build' ? 'good' : 'muted'})"/>`;
    if (e.lab) {
      const [x, y, anchor, t, ref] = e.lab;
      s += `<text class="lab ${anchor}" x="${x}" y="${y}">${esc(t)}<tspan class="r" x="${x}" dy="13">${esc(ref)}</tspan></text>`;
    }
  }
  for (const n of Object.values(N)) {
    const w = nw(n);
    s += `<g class="node ${n.k}"${n.col ? ` data-col="${n.col}"` : ''}><rect x="${n.x}" y="${n.y}" width="${w}" height="${NH}" rx="10"/>
      <text class="t1" x="${n.x + w / 2}" y="${n.y + 24}">${esc(n.title)}</text><text class="t2" x="${n.x + w / 2}" y="${n.y + 42}">${esc(n.sub)}</text></g>`;
  }
  $('a-flow').innerHTML = s + '</svg>';
}

function renderRelative() {
  const tile = (name: string, what: string) => (A.states[name] ? `<div class="ptile"><h4>${esc(name)} <span class="tag">${what}</span></h4>${rulesHtml(A.states[name], 1)}</div>` : '');
  $('a-rel').innerHTML = tile('ActiveFor', 'Card and Star') + tile('ControlledBy', 'Card and Star') + tile('Disputed', 'Star') + tile('Wild', 'Star');
}

function renderTypes(c: DeckCard) {
  const cols = TYPE_HEAD.slice(1);
  let h = `<thead><tr><th>${esc(TYPE_HEAD[0])}</th>${cols.map((x) => `<th>${esc(x)}</th>`).join('')}<th>Handled by</th><th>Build pays in</th><th>Example</th></tr></thead><tbody>`;
  for (const row of A.types.slice(1)) {
    const name = plain(row[0]);
    const letter = Object.keys(TYPE_NAMES).find((k) => TYPE_NAMES[k] === name);
    const ex = letter ? ANA_EXAMPLES[letter] : undefined;
    const handled = handledBy({ typeName: name });
    const img = D.images[name];
    h += `<tr${ex ? ` data-ana="${ex.akey}"` : ''} class="${c.typeName === name && c.type !== 'W' ? 'cur' : ''}">
      <td><b>${img ? img.svg : ''}${esc(name)}</b></td>
      ${row.slice(1).map((x) => `<td>${md(x)}</td>`).join('')}
      <td>${CLASSES.map((k) => `<span class="hand ${k}${handled.includes(k) ? '' : ' off'}" title="${CLASS_NAMES[k]}: ${esc(plain(A.handles[k].text))}">${handled.includes(k) ? k.toUpperCase() : '·'}</span>`).join('')}</td>
      <td>${handled.filter((k) => k !== 'm').map((k) => `<span class="v ${k}">${CLASS_NAMES[k]}</span>`).join(', ')}</td>
      <td>${ex ? `<span class="carrier ${ex.strong.cls}">${ex.id}</span>` : '<span class="tag">no card yet</span>'}</td></tr>`;
  }
  $('a-types').innerHTML = h + '</tbody>';
}

let anaCallouts: { front: Callout[]; back: Callout[] } = { front: [], back: [] };
function layoutAnatomy() {
  layoutDia($('a-front').querySelector<HTMLElement>('.dia'), anaCallouts.front);
  layoutDia($('a-back').querySelector<HTMLElement>('.dia'), anaCallouts.back);
}
// a callout points at the Level box or the badge, whichever the card skin shows
window.addEventListener('skin', () => layoutAnatomy());
function chips(id: string, html: string, remove = '.chip') {
  $(id).querySelectorAll(remove).forEach((b) => b.remove());
  $(id).insertAdjacentHTML('beforeend', html);
}
function renderAnatomy() {
  const c = (F.ana && anaByKey[F.ana]) || ANA_EXAMPLES.S || ANA_CARDS[0];
  F.ana = c.akey;
  const select = $('a-card') as HTMLSelectElement;
  if (!select.options.length) {
    const groups: [string, AnaCard[]][] = [['Deck', ANA_CARDS.filter((x) => x.type !== 'W')], ['Galaxy deck: Worlds', ANA_CARDS.filter((x) => x.type === 'W')]];
    select.innerHTML = groups
      .map(([g, list]) => `<optgroup label="${g}">${list.map((x) => `<option value="${x.akey}">${esc(x.name)} · ${esc(x.line.split(':')[0])}</option>`).join('')}</optgroup>`)
      .join('');
  }
  select.value = c.akey;
  chips('a-ex', Object.entries(ANA_EXAMPLES).map(([t, x]) => `<button class="chip${c.type === t ? ' on' : ''}" data-ana="${x.akey}">${TYPE_NAMES[t]}</button>`).join(''));
  chips(
    'a-look',
    ['Human', 'Alien'].map((k) => `<button class="chip${F.look === k ? ' on' : ''}" data-look="${k}">${k}</button>`).join('') + (c.type === 'W' ? '<span class="note">a World is of no Faction</span>' : ''),
    '.chip, .note',
  );
  chips('a-view', [['card', 'Whole card'], ['slot', 'In a Slot']].map(([k, t]) => `<button class="chip${F.anaView === k ? ' on' : ''}" data-aview="${k}">${t}</button>`).join(''));
  anaCallouts = { front: frontCallouts(c), back: backCallouts(c) };
  $('a-front').innerHTML = diagramHtml(c, {}, isUnit(c) ? 1.1 : 1);
  $('a-back').innerHTML = diagramHtml(c, { turned: true }, isUnit(c) ? 0.62 : 0.6);
  renderProps(c);
  renderStates(c);
  renderTypes(c);
  layoutAnatomy();
  document.fonts?.ready.then(layoutAnatomy);
}
/* a Property lights its callouts, a callout its Properties */
function anaHighlight(ids: string[], props: string[] = []) {
  for (const box of document.querySelectorAll('#v-anatomy .dia')) {
    box.classList.toggle('hl', ids.length > 0);
    box.querySelectorAll<HTMLElement>('[data-co]').forEach((el) => el.classList.toggle('on', ids.includes(el.dataset.co!)));
    box.querySelectorAll<HTMLElement>('[data-g]').forEach((el) => el.classList.toggle('on', ids.includes(el.dataset.g!)));
  }
  document.querySelectorAll<HTMLElement>('#a-props .ptile').forEach((el) => el.classList.toggle('on', props.includes(el.dataset.prop!)));
}

/* events */
const data = (e: Event, sel: string) => (e.target as Element).closest<HTMLElement>(sel);
document.addEventListener('click', (e) => {
  const ana = data(e, '[data-ana]');
  if (ana) {
    F.ana = ana.dataset.ana!;
    renderAnatomy();
    return save();
  }
  const look = data(e, '[data-look]');
  if (look) {
    F.look = look.dataset.look as Filters['look'];
    renderAnatomy();
    return save();
  }
  const view = data(e, '[data-aview]');
  if (view) {
    F.anaView = view.dataset.aview as Filters['anaView'];
    renderAnatomy();
    return save();
  }
  const tab = data(e, '[data-deck]');
  if (tab) return setDeck(tab.dataset.deck as DeckName);
  const gcard = data(e, '[data-gkey]');
  if (gcard) return showGalaxyDetail(galaxyCards.find((c) => c.key === gcard.dataset.gkey)!);
  const tile = data(e, '[data-skey]');
  if (tile) return showSpaceDetail(spaceTiles.find((t) => t.key === tile.dataset.skey)!);
  const clear = data(e, '[data-clear]');
  if (clear) {
    if (clear.dataset.clear === 'tech') F.tech = null;
    else F.lc = null;
    return update();
  }
  if (data(e, 'dialog .close') || e.target === dialog()) return dialog().close();
  const tech = data(e, 'dialog [data-tech]');
  if (tech) {
    F.tech = tech.dataset.tech!;
    dialog().close();
    return update();
  }
  const card = data(e, '#grid .Card, .carrier');
  if (card) {
    e.stopPropagation();
    return showDetail(byKey[card.dataset.key!]);
  }
  const row = data(e, '#tech tbody tr');
  if (row) {
    F.tech = F.tech === row.dataset.tech ? null : row.dataset.tech!;
    return update();
  }
  const cell = data(e, '#bal td[data-level], #graph .node');
  if (cell) {
    const lc = { level: +cell.dataset.level!, cls: cell.dataset.cls as Cls };
    F.lc = F.lc && F.lc.level === lc.level && F.lc.cls === lc.cls ? null : lc;
    return update();
  }
});
document.addEventListener('mouseover', (e) => {
  const t = data(e, '#grid [data-tech]');
  document.querySelectorAll('#grid .Card.hl').forEach((el) => el.classList.remove('hl'));
  if (!t) return;
  for (const c of cards) if (c.techs.some((x) => x.name === t.dataset.tech)) document.querySelector(`#grid .Card[data-key="${c.key}"]`)?.classList.add('hl');
});
document.addEventListener('mouseover', (e) => {
  if ($('v-anatomy').hidden) return;
  const co = data(e, '#v-anatomy [data-co]');
  const tile = data(e, '#a-props .ptile');
  if (co) anaHighlight([co.dataset.co!], Object.keys(PROP_CALLOUTS).filter((p) => PROP_CALLOUTS[p].includes(co.dataset.co!)));
  else if (tile) anaHighlight(PROP_CALLOUTS[tile.dataset.prop!] || [], [tile.dataset.prop!]);
  else anaHighlight([]);
  const node = data(e, '#a-flow [data-col], #a-states [data-col]');
  document.querySelectorAll('#a-states .colhl').forEach((el) => el.classList.remove('colhl'));
  if (node) document.querySelectorAll(`#a-states [data-col="${node.dataset.col}"]`).forEach((el) => el.classList.add('colhl'));
});
$('a-card').addEventListener('change', (e) => {
  F.ana = (e.target as HTMLSelectElement).value;
  renderAnatomy();
  save();
});
$('q').addEventListener('input', (e) => {
  F.q = (e.target as HTMLInputElement).value;
  update();
});
$('strongOnly').addEventListener('change', (e) => {
  F.strongOnly = (e.target as HTMLInputElement).checked;
  update();
});
$('hide').addEventListener('change', (e) => {
  F.hide = (e.target as HTMLInputElement).checked;
  update();
});
$('reset').addEventListener('click', () => {
  Object.assign(F, { q: '', tech: null, lc: null, strongOnly: false });
  for (const k of SETS) F[k].clear();
  update();
});
document.addEventListener('keydown', (e) => {
  if (keyOf(e) === '/' && document.activeElement !== $('q') && !dialog().open) {
    e.preventDefault();
    $('q').focus();
  }
});

/* the Legend: the Types and the Classes as the cards draw them, in both skins, the CSS shows the one in use */
const ORIGIN: Record<string, string> = { Hyperstructure: 'both', Event: 'none' };
const originOf = (type: string) => ORIGIN[type] ?? (isSocialType(type === 'World' ? 'Colony' : (type as never)) ? 'social' : 'industrial');
function badgeShape(type: string): string | null {
  const s = SHAPES[type as keyof typeof SHAPES];
  if (!s) return null;
  const part = (outline: string, shade?: string, lines?: string) =>
    `<path class="o" d="${outline}"/>${shade ? `<path class="sh" d="${shade}"/>` : ''}${lines ? `<path class="ln" d="${lines}"/>` : ''}`;
  return `<svg viewBox="-3 0 66 66" aria-hidden="true">${s.under ? part(s.under.outline, s.under.shade) : ''}${part(s.outline, s.shade, s.lines)}</svg>`;
}
function classSymbol(k: Klass): string {
  const s = CLASS_SYMBOLS[k];
  return `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="${s.fill}"${s.evenodd ? ' fill-rule="evenodd"' : ''}/>${s.stroke ? `<path class="ln" d="${s.stroke}" stroke-width="${s.width}"/>` : ''}</svg>`;
}
function renderLegend() {
  const types = Object.entries(D.images)
    .map(([type, i]) => {
      const badge = badgeShape(type);
      return `<figure class="lg ${originOf(type)}" title="${esc(type)}">
        <span class="ico sk-legacy" title="${esc(i.name)}">${i.svg}</span><span class="ico sk-badge${badge ? '' : ' img'}">${badge ?? i.svg}</span>
        <figcaption>${esc(type)}</figcaption></figure>`;
    })
    .join('');
  const classes = CLASSES.map((k) => {
    const K = k.toUpperCase() as Klass;
    return `<figure class="lg k-${k}" title="${CLASS_NAMES[k]}">
      <span class="sw sk-legacy">${K}</span><span class="sw sk-badge"></span><span class="ico sym sk-badge">${classSymbol(K)}</span>
      <figcaption>${CLASS_NAMES[k]}</figcaption></figure>`;
  }).join('');
  // the amount and state icons, the badge skin's only: the legacy one prints the words
  const icons = (Object.keys(AMOUNT_ICONS) as IconName[])
    .map((k) => `<figure class="lg" title="${AMOUNT_ICONS[k].name}"><span class="ico amt"><svg viewBox="0 0 60 60" aria-hidden="true">${iconMarkup(k, `legend-${k}`)}</svg></span>
      <figcaption>${AMOUNT_ICONS[k].name}</figcaption></figure>`)
    .join('');
  const authors = [...new Set(Object.values(D.images).map((i) => i.author))].join(', ');
  $('legend').innerHTML = `<div class="lrow"><b>Type</b>${types}</div><div class="lrow"><b>Class</b>${classes}</div><div class="lrow sk-badge"><b>Icon</b>${icons}</div>
    <div class="credits">Images: <a href="https://game-icons.net">game-icons.net</a> by ${authors}, <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a>; the Hero of the badge skin: <a href="https://fontawesome.com">Font Awesome Free</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></div>`;
}
renderLegend();
load();
renderGalaxy();
renderSpace();
renderFlow();
renderRelative();
setDeck(F.deck);
