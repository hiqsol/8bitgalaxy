// The log in color for the terminal of the seat, for a person who watches; view.txt stays plain for the AI.
import { entryNumber, markOf, notationPieces, scenario, type Klass, type LogEntry, type Piece, type PlayerId, type View } from '@8bitgalaxy/engine';

const sgr = (code: string, s: string) => `\x1b[${code}m${s}\x1b[0m`;
/** the Class colors of the client, as near as 16 colors get */
const CLASS: Record<Klass, string> = { M: '91', C: '92', P: '93', S: '94' };
const PLAYER: Record<string, string> = { p1: '96', p2: '95', [scenario.GALAXY]: '90' };
const UNIT: Record<string, string> = { e: '35', g: '33' };
const EVENTS = ['Result', 'Twilight', 'Check'];

const player = (id?: PlayerId) => PLAYER[id ?? ''] ?? '37';

function paint(p: Piece): string {
  const klass = p.klass ? CLASS[p.klass] : undefined;
  switch (p.kind) {
    case 'label':
      return sgr(`1;${klass ?? '97'}${EVENTS.includes(p.text) ? ';4' : ''}`, p.text);
    case 'card':
    case 'tech':
      return klass ? sgr(klass, p.text) : p.text;
    case 'amount':
      return klass ? sgr(klass, p.text) : p.unit && UNIT[p.unit] ? sgr(UNIT[p.unit], p.text) : p.text;
    case 'hidden':
      return sgr('2;3', p.text);
    case 'place':
    case 'sym':
      return sgr('2', p.text);
    case 'mark':
      return sgr(player(p.player), p.text);
    case 'state':
      return sgr(p.text === 'Damaged' ? '33' : '2;3', p.text);
    default:
      return p.text;
  }
}

const line = (v: View, text: string, klass?: Klass) =>
  notationPieces(v, text, { klass })
    .map(paint)
    .join('');

/** A record as the terminal shows it: the number, the mark, the first line, the others indented */
export function colorEntry(v: View, e: LogEntry): string[] {
  const num = entryNumber(e);
  const pad = ' '.repeat(num.length + 1);
  return [`${sgr('2', num)} ${sgr(`1;${player(e.player)}`, markOf(v, e.player))} ${line(v, e.text, e.klass)}`, ...(e.lines ?? []).map((l) => pad + line(v, l))];
}
