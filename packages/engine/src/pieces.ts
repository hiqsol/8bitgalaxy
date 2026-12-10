// A line of [[Notation]] in pieces by what they name, for a client to color: the label of the play,
// cards, amounts, places, player marks, States. The text of the pieces joined is the line.
import { playerOfMark } from './notation';
import type { Klass, PlayerId, State } from './types';

export type PieceKind = 'text' | 'label' | 'card' | 'hidden' | 'tech' | 'amount' | 'place' | 'mark' | 'state' | 'sym';

export interface Piece {
  text: string;
  kind: PieceKind;
  /** the Class: of a card its upper End, of an amount its letter, of a label the play's, of a tech the card's that gives it */
  klass?: Klass;
  /** the player of a mark, `B` or `B.` before a card or a pile */
  player?: PlayerId;
  /** the letter of an amount that is not a Class: `e` Energy, `g` Goods, `r` Range, `l` Load, `d` Defense */
  unit?: string;
  /** of a card: its place as the line writes it, `S21u1`, `B.Hand`, `S12w` of `S12[...@w]` */
  place?: string;
}

const CLASS_LETTERS = 'mcps';
const PILES = 'Fac\\d+|Lab\\d+|Hand|Reserve|Discard|History|WorldDeck|WorldDiscard|AncientDeck|AncientDiscard|GalaxyReserve|GalaxyDiscard|GalaxyScrap|GalaxyAside';

/**
 * One alternative per kind, tried in order at each position:
 * a card `S2m`, `HS6c`, `S1s/2m`, `S2+1m/1+2s`, not the Slot `S21s5`; `Hidden Unit`; a place: a Star, a Slot,
 * a Space `S00o3`, a pile, a Slot inside the brackets of a Star `@u1`; a mark before a dot `B.`; a Technology
 * a card gives `:Survey`; amounts `2s`, `3r2l`, `?s`; a State; the joining signs; a mark alone `B`
 */
const TOKEN = new RegExp(
  [
    String.raw`(?<!\w)(?<card>(?:HS|HW|[SHBCTWAEODM])\d(?:[+-]\d)?(?<k>[mcps])(?:\/\d(?:[+-]\d)?[mcps])?)(?!\w)`,
    String.raw`(?<hidden>Hidden (?:Unit|Structure))`,
    String.raw`(?<!\w)(?<place>S[+-]?\d[+-]?\d(?:[us]\d+|w|o\d+)?|${PILES}|(?<=@)(?:[us]\d+|w))(?!\w)`,
    String.raw`(?<!\w)(?<dot>[A-Z][a-z]?|P\d)\.(?=[A-Z])`,
    String.raw`(?<=\S:)(?<tech>[A-Z][A-Za-z]+)`,
    String.raw`(?<!\w)(?<amt>(?:(?:\d+|\?)[mcpsegrld])+)(?!\w)`,
    String.raw`\b(?<state>Damaged|Hidden)\b`,
    String.raw`(?<sym>->|=>|<<|@| \+ | = |\[|\])`,
    String.raw`(?<!\w)(?<mark>[A-Z][a-z]?)(?!\w)`,
  ].join('|'),
  'g',
);

/** The label of a play: words before the first `: `, `Create at Shipyard`, `adds`; a card note is none */
const LABEL = /^([A-Za-z][A-Za-z ]*): /;

const klassOf = (letter: string): Klass | undefined => (CLASS_LETTERS.includes(letter) ? (letter.toUpperCase() as Klass) : undefined);

export interface PieceOptions {
  /** the Class of the label: the play's, given for the first line of a record */
  klass?: Klass;
}

/** A line of a record in pieces; the marks are known by the players of the state */
export function notationPieces(state: State, text: string, o: PieceOptions = {}): Piece[] {
  const out: Piece[] = [];
  const label = text.match(LABEL);
  if (label) {
    out.push({ text: label[1], kind: 'label', ...(o.klass ? { klass: o.klass } : {}) });
    out.push({ text: ': ', kind: 'text' });
  }
  const body = label ? label[0].length : 0;
  let at = body;
  /** the last card and where its note ends, for the Technology it gives and its place */
  let last: Piece | null = null;
  /** the Star of the brackets the line is in: `S12[` */
  let group: string | null = null;
  const plain = (end: number) => {
    if (end > at) out.push({ text: text.slice(at, end), kind: 'text' });
  };
  TOKEN.lastIndex = body;
  for (let m = TOKEN.exec(text); m; m = TOKEN.exec(text)) {
    plain(m.index);
    const g = m.groups!;
    const prev = out[out.length - 1];
    if (g.card) {
      last = { text: g.card, kind: 'card', klass: klassOf(g.k) };
      out.push(last);
    } else if (g.hidden) {
      last = { text: g.hidden, kind: 'hidden' };
      out.push(last);
    } else if (g.place) {
      const place: Piece = { text: g.place, kind: 'place' };
      out.push(place);
      // the place of the card just before: `S2m@S21u1`, `H2c@B.Hand`, `S4s@u1` in `S12[...]`
      const before = out[out.length - 2];
      const owner = before?.kind === 'mark' && before.text.endsWith('.') && out[out.length - 3]?.text === '@' ? before.text : '';
      const sign = owner ? out[out.length - 3] : before;
      const note = owner ? out[out.length - 4] : out[out.length - 3];
      if (sign?.text === '@' && note === last && last) last.place = group && /^(?:[us]\d+|w)$/.test(g.place) ? `S${group}${g.place}` : owner + g.place;
    } else if (g.dot) {
      const player = playerOfMark(state, g.dot);
      out.push(player ? { text: `${g.dot}.`, kind: 'mark', player } : { text: `${g.dot}.`, kind: 'text' });
    } else if (g.tech) {
      // a Technology the card gives takes its Class: `B2p@S21s5:Shipyard`
      const own = last && !/\s/.test(text.slice(text.lastIndexOf(last.text, m.index), m.index));
      out.push({ text: g.tech, kind: 'tech', ...(own && last!.klass ? { klass: last!.klass } : {}) });
    } else if (g.amt) {
      // amounts of several letters split: `1r1m` is 1 Range and 1 Military
      for (const a of g.amt.matchAll(/(?:\d+|\?)([a-z])/g)) {
        const klass = klassOf(a[1]);
        out.push(klass ? { text: a[0], kind: 'amount', klass } : { text: a[0], kind: 'amount', unit: a[1] });
      }
    } else if (g.state) out.push({ text: g.state, kind: 'state' });
    else if (g.sym) {
      out.push({ text: g.sym, kind: 'sym' });
      if (g.sym === '[' && prev?.kind === 'place') group = prev.text.slice(1);
      if (g.sym === ']') group = null;
    } else {
      const player = playerOfMark(state, g.mark);
      out.push(player ? { text: g.mark, kind: 'mark', player } : { text: g.mark, kind: 'text' });
    }
    at = m.index + m[0].length;
  }
  plain(text.length);
  return out;
}
