// A log line as colored pieces: the engine splits the Notation, this gives each piece its style and
// finds the card a card note names on the table now, for the hover between the log and the board.
import { cardNote, isUnknown, locate, notationPieces, placeNote, type Klass, type Piece, type PlayerId, type View } from '@8bitgalaxy/engine';

export interface LogPiece extends Piece {
  cls: string[];
  /** the card the note names, where it lies now */
  uid?: string;
}

/** Labels of the plays that decide the game, written bigger */
export const EVENTS = ['Result', 'Twilight', 'Check'];

const k = (klass?: Klass) => (klass ? [`k-${klass}`] : []);

function style(p: Piece): string[] {
  switch (p.kind) {
    case 'label':
      return [...k(p.klass), 'lg-label', ...(EVENTS.includes(p.text) ? ['lg-event'] : [])];
    case 'card':
      return [...k(p.klass), 'lg-card'];
    case 'hidden':
      return ['lg-hidden', 'lg-card'];
    case 'tech':
      return k(p.klass);
    case 'amount':
      return p.klass ? k(p.klass) : p.unit === 'e' || p.unit === 'g' ? [`lg-${p.unit}`] : [];
    case 'place':
    case 'sym':
      return ['lg-quiet'];
    case 'mark':
      return [`p-${p.player}`];
    case 'state':
      return [p.text === 'Damaged' ? 'lg-damaged' : 'lg-hidden'];
    default:
      return [];
  }
}

/** The cards of the table by their note as a line of `line` writes them: `S2m@S21u1`, `Hidden Unit@S01u3` */
function tableIndex(v: View, line: PlayerId): { at: Map<string, string>; named: Map<string, string[]> } {
  const at = new Map<string, string>();
  const named = new Map<string, string[]>();
  for (const c of Object.values(v.cards)) {
    let place: string;
    try {
      place = placeNote(v, locate(v, c.uid), line);
    } catch {
      continue;
    }
    const name = cardNote(v, c, line, v.viewer, { mark: false }).replace(/( Damaged| Hidden)+$/, '');
    at.set(`${name}@${place}`, c.uid);
    if (!isUnknown(c.def)) named.set(name, [...(named.get(name) ?? []), c.uid]);
  }
  return { at, named };
}

const indexes = new WeakMap<View, Map<PlayerId, ReturnType<typeof tableIndex>>>();

/** The card a note names: by its name and place, else the one card of that name */
function resolve(v: View, line: PlayerId, p: Piece): string | undefined {
  let byLine = indexes.get(v);
  if (!byLine) indexes.set(v, (byLine = new Map()));
  let index = byLine.get(line);
  if (!index) byLine.set(line, (index = tableIndex(v, line)));
  if (p.place) return index.at.get(`${p.text}@${p.place}`);
  const named = p.kind === 'card' ? index.named.get(p.text) : undefined;
  return named?.length === 1 ? named[0] : undefined;
}

/** A line of a record in styled pieces; the first line takes the Class of the play for its label */
export function logPieces(v: View, line: PlayerId, text: string, klass?: Klass): LogPiece[] {
  return notationPieces(v, text, { klass }).map((p) => {
    const lp: LogPiece = { ...p, cls: style(p) };
    if (p.kind === 'card' || p.kind === 'hidden') lp.uid = resolve(v, line, p);
    return lp;
  });
}
