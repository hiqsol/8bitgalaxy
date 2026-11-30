import { describe, expect, it } from 'vitest';
import { createGame, notationPieces, type Piece } from '../src';

const s = createGame({ seed: 1, players: [{ name: 'Ann' }, { name: 'Bob' }] });
/** the pieces as `[kind:text:Class]`, plain text bare */
const show = (text: string, klass?: 'M' | 'C' | 'P' | 'S') =>
  notationPieces(s, text, { klass })
    .map((p: Piece) => (p.kind === 'text' ? p.text : `[${p.kind}:${p.text}${p.klass ? `:${p.klass}` : ''}${p.player ? `:${p.player}` : ''}${p.place ? `@${p.place}` : ''}]`))
    .join('');

describe('notation pieces', () => {
  it('join back to the line', () => {
    for (const line of ['Create at Shipyard: S2m@Fac1 -> Discard << 3p', 'S1p@Hand:1p+1e + B2p@S21s5:Shipyard+1p = 3p', 'Move: S12[S4s@u1 + W2p@s1] -> S12[S4s@u1 + W2p@w]', 'Check: B has no leader and is over']) {
      expect(notationPieces(s, line).map((p) => p.text).join('')).toBe(line);
    }
  });

  it('the label takes the Class of the play, a card its upper End, a Technology the card that gives it', () => {
    expect(show('Create at Shipyard: S2m@Fac1 -> Discard << 3p', 'P')).toBe('[label:Create at Shipyard:P]: [card:S2m:M@Fac1][sym:@][place:Fac1] [sym:->] [place:Discard] [sym:<<] [amount:3p:P]');
    expect(show('S1p@Hand:1p+1e + B2p@S21s5:Shipyard+1p = 3p')).toBe(
      '[card:S1p:P@Hand][sym:@][place:Hand]:[amount:1p:P]+[amount:1e][sym: + ][card:B2p:P@S21s5][sym:@][place:S21s5]:[tech:Shipyard:P]+[amount:1p:P][sym: = ][amount:3p:P]',
    );
    expect(show('Takeoff: S1s/2m H4+1m/3+1p -> S21u1')).toBe('[label:Takeoff]: [card:S1s/2m:S] [card:H4+1m/3+1p:M] [sym:->] [place:S21u1]');
  });

  it('marks, places in brackets, States', () => {
    expect(show('Attack: B.S1p@S01u2 Damaged -> S12[S4s@u1 + B.Hidden Unit@w]')).toBe(
      '[label:Attack]: [mark:B.:p2][card:S1p:P@S01u2][sym:@][place:S01u2] [state:Damaged] [sym:->] [place:S12][sym:[][card:S4s:S@S12u1][sym:@][place:u1][sym: + ][mark:B.:p2][hidden:Hidden Unit@S12w][sym:@][place:w][sym:]]',
    );
    expect(show('Disrupt: H2c@B.Hand -> B.Discard')).toBe('[label:Disrupt]: [card:H2c:C@B.Hand][sym:@][mark:B.:p2][place:Hand] [sym:->] [mark:B.:p2][place:Discard]');
    expect(show('Check: B has no leader and is over')).toBe('[label:Check]: [mark:B:p2] has no leader and is over');
    expect(show('Explore: S21o4=Space+4r, 3r2l, ?s')).toBe('[label:Explore]: [place:S21o4]=Space+[amount:4r], [amount:3r][amount:2l], [amount:?s:S]');
  });
});
