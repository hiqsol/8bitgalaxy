import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { apply, cardName, fullName, parseLine, parseRecords, playerMarks, printLine, readMove, readMoves, readsBack } from '../src';
import { clearHands, game, toHand } from './helpers';

/** The ```text blocks of a Markdown page */
export function textBlocks(path: string): string[] {
  const md = readFileSync(new URL(path, import.meta.url), 'utf8');
  return [...md.matchAll(/```text\n([\s\S]*?)```/g)].map((m) => m[1]);
}

describe('Notation', () => {
  it('writes a card short, the normal form only when the short names another card', () => {
    expect(cardName('Ship 2M')).toBe('S2m');
    expect(cardName('Ship 1S')).toBe('S1s');
    // Ship-2m/1s on its Weak End would be S1s, the Ship 1/0
    expect(cardName('Ship 2M', 'weak')).toBe('S1s/2m');
    expect(cardName('Ship 1M', 'weak')).toBe('S0c');
    expect(cardName('World 2S')).toBe('W2s');
    expect(cardName('Homeworld 2S')).toBe('HW2s');
    expect(cardName('?Unit')).toBe('Hidden Unit');
    expect(fullName('Ship 2M')).toBe('Ship-2m/1s');
  });

  it('gives each player a distinct mark, never G', () => {
    expect(playerMarks(['Ann', 'Bob'])).toEqual(['A', 'B']);
    expect(playerMarks(['Gina', 'Greg'])).toEqual(['Gi', 'Gr']);
    expect(playerMarks(['Ann', 'Alex'])).toEqual(['A', 'Al']);
  });

  it('reads a line to its parts', () => {
    const line = parseLine('7.2 A Attack: S00[S1m@u1 + H2m@u2] -> B.S1p@S01u2 << 2r');
    expect(line).toMatchObject({ number: [7, 2], mark: 'A', labels: ['Attack'] });
    const body = line.body as Exclude<typeof line.body, string>;
    expect(body[0]).toMatchObject({ k: 'chain', lists: [[{ t: 'group', at: 'S00', items: [{ name: 'S1m', at: 'u1' }, { name: 'H2m', at: 'u2' }] }]] });
    expect(body[2]).toMatchObject({ k: 'chain', lists: [[{ t: 'card', owner: 'B', name: 'S1p', at: 'S01u2' }]] });
    expect(parseLine('    S2s,S3m->Discard, C2s=>C1s').body).toMatchObject([
      { k: 'chain', lists: [[{ name: 'S2s' }, { name: 'S3m' }], [{ t: 'place', place: 'Discard' }]], arrows: ['->'] },
      { k: 'sep', sep: ',' },
      { k: 'chain', arrows: ['=>'] },
    ]);
    expect(parseLine('7.2.3 A Total: 6m against 2d, A wins, Advantage 4').number).toEqual([7, 2, 3]);
  });

  it('refuses what is no Notation', () => {
    expect(readsBack('3b. A Explore S12')).toMatch(/no card, place or amount/);
    expect(readsBack('5.1 A Takeoff: S9q -> S21u1')).toMatch(/S9q/);
    expect(readsBack('5.1 A Move: S00[S2m@u1 -> S01')).toMatch(/brackets/);
  });

  it('reads every example of the Notation page back to the same text', () => {
    const blocks = textBlocks('../../../meta/Notation.md');
    expect(blocks.length).toBeGreaterThan(10);
    for (const block of blocks) {
      expect(readsBack(block), block).toBeNull();
      for (const record of parseRecords(block)) expect(record[0].number ?? record[0].labels[0] ?? record[0].comment).toBeDefined();
    }
  });

  it('prints a parsed line back', () => {
    for (const text of ['5.4 A Draw: 5 Units', '12.1 A Recover: B.B2c@S21s2 Damaged => B2c << 2p', '7.2.1 B adds: H2c@Hand:1d', '3.1 A Explore: S00o3 => Space+2r << 2r2s'])
      expect(printLine(parseLine(text))).toBe(text);
  });

  it('reads moves written in Notation, one after the other', () => {
    const s = game();
    clearHands(s);
    const ship = toHand(s, 'p1', 'Ship 2M');
    toHand(s, 'p1', 'Ship 2C');
    expect(readMove(s, 'p1', 'Takeoff: S1s/2m -> S21u2')).toEqual({ type: 'takeoff', card: ship, star: '21', slot: 1, end: 'weak' });
    const moves = readMoves(s, 'p1', 'Takeoff: S2m -> S21\nTakeoff: S2c -> S21\nEnd');
    expect(moves.map((m) => m.type)).toEqual(['takeoff', 'takeoff', 'endTurn']);
    let t = s;
    for (const m of moves) t = (apply(t, 'p1', m) as { state: typeof s }).state;
    expect(t.turn.number).toBe(2);
  });

  it('tells what is wrong with a move', () => {
    const s = game();
    clearHands(s);
    toHand(s, 'p1', 'Ship 1M');
    expect(() => readMove(s, 'p1', 'Takeoff: S2m -> S21u1')).toThrow(/no S2m@Hand/);
    expect(() => readMove(s, 'p1', 'Explore: S12')).toThrow(/Participants line/);
    expect(() => readMove(s, 'p1', 'Explore: S12\nS1m@Hand:7s')).toThrow(/gives one of 1m/);
    expect(() => readMove(s, 'p1', 'Fly: S1m')).toThrow(/no play/);
  });
});
