// Reading [[Notation]]: a line to its parts and back to the same text, see meta/Notation.md Reading.

/** A noun of a line */
export type Term =
  /** `B.S1p@S01u2:1m`, `Hidden Unit@S01u3`, `S2m Damaged` */
  | { t: 'card'; owner?: string; name: string; at?: string; gives?: string; state?: 'Damaged' | 'Hidden' }
  /** `S21[S2m@u1 + H2m@u2]`, `Hand[S2s:Survey + S3m:3r]`, `S01[A1,A3]` */
  | { t: 'group'; at: string; items: Term[]; sep: ' + ' | ',' }
  /** `S21u1`, `S00o3`, `B.Discard`, `Fac2` */
  | { t: 'place'; place: string }
  /** `S11o1=Void1r` */
  | { t: 'tile'; tile: string; spec: string }
  /** `Space2r`, `Void1r`, `Belt2r+2g`, `Space1r+1p`, `Space1r(+2g)`, `BlackHole`, `BlackHole+1s`, the older `Space+2r` */
  | { t: 'spec'; text: string }
  /** `3r2s`, `+1e`, `*2s`, `5`, `?s`, a Star split `3+1`, Goods at a place `2g@S21`, a score `27-20` */
  | { t: 'amount'; text: string }
  /** a comment in parentheses: `(Social part)` */
  | { t: 'note'; text: string }
  | { t: 'word'; text: string };

/** A blank-separated piece of a line: lists joined by arrows without blanks `S2s,S3m->Discard`, an operator, a separator */
export type Tok =
  | { k: 'chain'; lists: Term[][]; arrows: ('->' | '=>')[] }
  | { k: 'op'; op: '->' | '=>' | '<<' | '+' | '=' }
  | { k: 'sep'; sep: ',' | ';' };

export interface Line {
  /** `5.2` is [5, 2], a Combat round adds one: `7.2.1` */
  number?: number[];
  mark?: string;
  /** `Explore with Explore`, nested ones follow: `Check`, `Singularity` */
  labels: string[];
  /** free text of a header line: `Game`, `Player A` */
  body: Tok[] | string;
  /** the indent of a line after the first of a record */
  indent?: string;
  /** a comment line: `# RG1-5: ...` */
  comment?: string;
}

export class NotationError extends Error {}

const MARK = '[A-Z][a-z]{0,2}';
const NAME = String.raw`(?:(?:HS|HW|[SHBCWTAEODM])\d+(?:\+\d+)?[mcps](?:/\d+(?:\+\d+)?[mcps])?|A(?:\d+|\?)|Hidden (?:Unit|Structure))`;
const STAR = String.raw`S(?:[+-]?\d){2}`;
const SLOT = String.raw`(?:u\d+|s\d+|w|o\d+)`;
const PILE = String.raw`(?:Hand|Reserve|Discard|History|Fac\d*|Lab\d*)`;
const DECK = '(?:WorldDeck|AncientDeck|AncientDiscard|GalaxyReserve|GalaxyDiscard|GalaxyScrap|GalaxyAside)';
const PLACE = `(?:${STAR}${SLOT}?|${SLOT}|(?:${MARK}\\.)?${PILE}|${DECK})`;
/** a boost names its origin, the amount and what it boosts: `e1r`, `g2l@S21`, see [[Notation]] Lines 6 */
const BOOST = String.raw`[eg]\d+[a-z](?:@${STAR})?`;
// `1power`: a Plus of any Class, see [[GalaxyDeck]] Worlds 3
const ITEM = String.raw`(?:[A-Z][A-Za-z]*|\d+power|\*?\d+[a-z*](?:\d+[a-z*])*|${BOOST})`;
const GIVES = String.raw`\+?${ITEM}(?:\+${ITEM})*`;
// a Space Tile: `Space2r`, `Belt2r+2g`, `Space1r+1p`, `BlackHole`, `BlackHole+1s`, on its Weak face its spent Plus
// `Space1r(+2g)`; the older `Space+2r` reads too
const SPEC = String.raw`(?:(?:[A-Z][A-Za-z]*\+?\d+r|BlackHole)(?:\+\d+[egpcms]|\+g->e|\(\+\d+[egpcms]\)|\(g->e\))?)`;

const CARD_RE = new RegExp(`^(?:(${MARK})\\.)?(${NAME})(?:@(${PLACE}))?(?::(${GIVES}))?$`);
const PLACE_RE = new RegExp(`^${PLACE}$`);
const GROUP_RE = new RegExp(`^((?:${MARK}\\.)?(?:${STAR}|${PILE}))\\[(.*)\\]$`);
const TILE_RE = new RegExp(`^(${STAR}(?:o\\d+)?)=(${SPEC}|${NAME}|[A-Z][a-z]+)$`);
const SPEC_RE = new RegExp(`^${SPEC}$`);
const AMOUNT_RE = new RegExp(`^(?:\\+?(?:[*?]?\\d*[a-z*]?)+(?:@${PLACE})?|\\d+\\+\\d+|\\d+[-:]\\d+)$`);
const WORD_RE = /^[A-Za-z][A-Za-z']*$/;
const NUMBER_RE = new RegExp(`^(\\d+(?:\\.\\d+){1,2}) (${MARK}) (.*)$`);
const LABEL_RE = /^([A-Za-z][A-Za-z ]*?): (.*)$/;
/** labels of header lines, their text is free */
const HEADERS = /^(Game|Player [A-Z][a-z]{0,2})$/;
const STATES = new Set(['Damaged', 'Hidden']);

/** Split at a separator outside brackets, round ones too: a dark Quasar's `BlackHole(g->e)` is one; a Quasar's
 * `Quasar1r+g->e` is one too, its arrow no separator */
function split(text: string, sep: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '[' || ch === '(') depth++;
    else if (ch === ']' || ch === ')') depth--;
    else if (depth === 0 && text.startsWith(sep, i) && !text.startsWith('g->e', i - 1)) {
      parts.push(text.slice(start, i));
      start = i + sep.length;
      i += sep.length - 1;
    }
  }
  if (depth !== 0) throw new NotationError(`unbalanced brackets in "${text}"`);
  parts.push(text.slice(start));
  return parts;
}

/** Blank-separated words outside brackets, `Hidden Unit` is one, a comment in parentheses is one */
function words(text: string): string[] {
  const out: string[] = [];
  let open: string[] | null = null;
  for (const w of split(text, ' ')) {
    if (open) {
      open.push(w);
      if (w.includes(')')) {
        out.push(open.join(' '));
        open = null;
      }
      continue;
    }
    if (w.startsWith('(') && !w.includes(')')) {
      open = [w];
      continue;
    }
    const prev = out[out.length - 1];
    if (prev !== undefined && /(^|\.)Hidden$/.test(prev) && /^(Unit|Structure)\b/.test(w)) out[out.length - 1] = `${prev} ${w}`;
    else out.push(w);
  }
  return out;
}

export function parseTerm(text: string): Term {
  let m = CARD_RE.exec(text);
  if (m) {
    const term: Term = { t: 'card', name: m[2] };
    if (m[1]) term.owner = m[1];
    if (m[3]) term.at = m[3];
    if (m[4]) term.gives = m[4];
    return term;
  }
  if (PLACE_RE.test(text)) return { t: 'place', place: text };
  m = GROUP_RE.exec(text);
  if (m) {
    const plus = split(m[2], ' + ');
    const sep = plus.length > 1 || !m[2].includes(',') ? ' + ' : ',';
    return { t: 'group', at: m[1], items: (sep === ',' ? split(m[2], ',') : plus).map(parseItem), sep };
  }
  m = TILE_RE.exec(text);
  if (m) return { t: 'tile', tile: m[1], spec: m[2] };
  if (SPEC_RE.test(text)) return { t: 'spec', text };
  if (/\d|\?/.test(text) && AMOUNT_RE.test(text)) return { t: 'amount', text };
  if (WORD_RE.test(text)) return { t: 'word', text };
  throw new NotationError(`"${text}" is no card, place or amount`);
}

/** A card in brackets may carry its State: `S2m@u1 Hidden` */
function parseItem(text: string): Term {
  const ws = words(text);
  const last = ws[ws.length - 1];
  const term = parseTerm(ws.slice(0, STATES.has(last) && ws.length > 1 ? -1 : undefined).join(' '));
  if (ws.length > 1) {
    if (term.t !== 'card' || ws.length > 2 || !STATES.has(last)) throw new NotationError(`"${text}" is no card`);
    term.state = last as 'Damaged' | 'Hidden';
  }
  return term;
}

export function printTerm(term: Term): string {
  switch (term.t) {
    case 'card':
      return `${term.owner ? `${term.owner}.` : ''}${term.name}${term.at ? `@${term.at}` : ''}${term.gives ? `:${term.gives}` : ''}${term.state ? ` ${term.state}` : ''}`;
    case 'group':
      return `${term.at}[${term.items.map(printTerm).join(term.sep)}]`;
    case 'place':
      return term.place;
    case 'tile':
      return `${term.tile}=${term.spec}`;
    case 'note':
      return `(${term.text})`;
    default:
      return term.text;
  }
}

function parseChain(text: string): Tok {
  const lists: Term[][] = [];
  const arrows: ('->' | '=>')[] = [];
  let rest = text;
  for (;;) {
    const parts = [split(rest, '->'), split(rest, '=>')];
    const at = parts.map((p) => (p.length > 1 ? p[0].length : Infinity));
    const i = at[0] <= at[1] ? 0 : 1;
    if (at[i] === Infinity) break;
    lists.push(split(rest.slice(0, at[i]), ',').map(parseTerm));
    arrows.push(i === 0 ? '->' : '=>');
    rest = rest.slice(at[i] + 2);
  }
  lists.push(split(rest, ',').map(parseTerm));
  return { k: 'chain', lists, arrows };
}

const OPS = new Set(['->', '=>', '<<', '+', '=']);

/** The text after the labels: chains, operators and separators */
export function parseBody(text: string): Tok[] {
  const toks: Tok[] = [];
  for (const w of words(text)) {
    if (w === '') throw new NotationError(`a double blank in "${text}"`);
    const note = /^\(([^()]*)\)([,;.:]?)$/.exec(w);
    if (note) {
      toks.push({ k: 'chain', lists: [[{ t: 'note', text: note[1] }]], arrows: [] });
      if (note[2] === ',' || note[2] === ';') toks.push({ k: 'sep', sep: note[2] });
      else if (note[2]) throw new NotationError(`"${w}": a comment closes without "${note[2]}"`);
      continue;
    }
    const sep = /[,;]$/.test(w) && !w.endsWith(']') ? (w[w.length - 1] as ',' | ';') : null;
    const core = sep ? w.slice(0, -1) : w;
    if (OPS.has(core)) toks.push({ k: 'op', op: core as '->' });
    else if (STATES.has(core) && toks.length && toks[toks.length - 1].k === 'chain') {
      // the State of the card before: `S2m@S21u1 Damaged`
      const chain = toks[toks.length - 1] as Extract<Tok, { k: 'chain' }>;
      const list = chain.lists[chain.lists.length - 1];
      const term = list[list.length - 1];
      if (term.t === 'card' && !term.state) term.state = core as 'Damaged';
      else toks.push(parseChain(core));
    } else toks.push(parseChain(core));
    if (sep) toks.push({ k: 'sep', sep });
  }
  return toks;
}

export function printBody(toks: Tok[]): string {
  let out = '';
  for (const tok of toks) {
    if (tok.k === 'sep') {
      out += tok.sep;
      continue;
    }
    const text = tok.k === 'op' ? tok.op : tok.lists.map((l) => l.map(printTerm).join(',')).reduce((s, l, i) => `${s}${tok.arrows[i - 1]}${l}`);
    out += (out ? ' ' : '') + text;
  }
  return out;
}

/** One line of a record: `5.2 A Explore: S00o3 => Space+2r << 1r`, an indented line after it, a comment */
export function parseLine(text: string): Line {
  const indent = /^\s*/.exec(text)![0];
  let rest = text.slice(indent.length);
  if (rest.startsWith('#')) return { labels: [], body: [], comment: rest, ...(indent ? { indent } : {}) };
  const line: Line = { labels: [], body: [] };
  if (indent) line.indent = indent;
  const m = indent ? null : NUMBER_RE.exec(rest);
  if (m) {
    line.number = m[1].split('.').map(Number);
    line.mark = m[2];
    rest = m[3];
  }
  for (let l = LABEL_RE.exec(rest); l; l = LABEL_RE.exec(rest)) {
    line.labels.push(l[1]);
    rest = l[2];
    if (HEADERS.test(l[1]) && !line.number) {
      line.body = rest;
      return line;
    }
  }
  line.body = parseBody(rest);
  return line;
}

export function printLine(line: Line): string {
  if (line.comment !== undefined) return `${line.indent ?? ''}${line.comment}`;
  const head = line.number ? `${line.number.join('.')} ${line.mark} ` : '';
  const labels = line.labels.map((l) => `${l}: `).join('');
  const body = typeof line.body === 'string' ? line.body : printBody(line.body);
  return `${line.indent ?? ''}${head}${labels}${body}`;
}

/** Records of a text: each a first line and the indented lines after it */
export function parseRecords(text: string): Line[][] {
  const records: Line[][] = [];
  for (const raw of text.split('\n')) {
    if (!raw.trim()) continue;
    const line = parseLine(raw.trimEnd());
    if (line.indent && records.length) records[records.length - 1].push(line);
    else records.push([line]);
  }
  return records;
}

/** Does the text read and print back the same */
export function readsBack(text: string): string | null {
  try {
    for (const raw of text.split('\n')) {
      if (!raw.trim()) continue;
      const back = printLine(parseLine(raw.trimEnd()));
      if (back !== raw.trimEnd()) return `"${raw}" prints back as "${back}"`;
    }
    return null;
  } catch (e) {
    return (e as Error).message;
  }
}

/** All terms of a body, the cards in groups too */
export function termsOf(toks: Tok[]): Term[] {
  const out: Term[] = [];
  const walk = (t: Term) => {
    out.push(t);
    if (t.t === 'group') t.items.forEach(walk);
  };
  for (const tok of toks) if (tok.k === 'chain') tok.lists.flat().forEach(walk);
  return out;
}
