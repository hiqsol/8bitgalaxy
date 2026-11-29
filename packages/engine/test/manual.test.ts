import { describe, expect, it } from 'vitest';
import { apply, createGame, type Move, type State, starCapacity } from '../src';

// Table moves set by hand what the engine doesn't handle yet, see src/manual.ts
describe('table moves', () => {
  const s = createGame({ seed: 1, players: [{ name: 'Ann' }, { name: 'Bob' }] });
  const p = s.players[0].id;
  const goods = (star: string, delta: number): Move => ({ type: 'manual', op: { op: 'goods', star, delta } });
  const ok = (state: State, move: Move) => {
    const r = apply(state, p, move);
    if (!r.ok) throw new Error(r.error);
    return r.state;
  };

  it('adds and takes the Goods of a Star, within 0 and its Star Capacity', () => {
    const star = Object.keys(s.stars).find((id) => starCapacity(s, id) >= 2)!;
    expect(star).toBeDefined();
    const cap = starCapacity(s, star);
    const has = s.stars[star].goods ?? 0;
    const full = ok(s, goods(star, cap - has));
    expect(full.stars[star].goods).toBe(cap);
    expect(ok(full, goods(star, -1)).stars[star].goods).toBe(cap - 1);
    expect(apply(full, p, goods(star, 1))).toMatchObject({ ok: false, error: expect.stringContaining('Star Capacity') });
    expect(apply(s, p, goods(star, -has - 1))).toMatchObject({ ok: false, error: 'Goods can not be negative' });
  });
});
