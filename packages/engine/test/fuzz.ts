import { describe, expect, it } from 'vitest';
import { readsAsWritten, toHand } from './helpers';
import { ACTIONS, apply, cardDef, combatChoice, controller, isWild, printsTech, spaceSpec, createGame, entryLines, locate, readsBack, viewFor, type ActionKind, type Move, type ScenarioId, type State, type SupportUse } from '../src';

/** Tiny deterministic RNG for the fuzzer itself */
function rng(seed: number) {
  return () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
}

const USES: SupportUse[] = ['primary', 'secondary', 'range', 'capacity'];

/** A random move: mostly legal-looking, often illegal, never an engine crash */
function randomMove(s: State, r: () => number): { player: string; move: Move } {
  const pick = <T>(xs: T[]): T => xs[Math.floor(r() * xs.length)];
  if (s.pending?.kind === 'tile') return { player: s.pending.player, move: { type: 'pickTile', lay: r() < 0.2 ? 'none' : spaceSpec(pick(s.pending.offer)) } };
  if (s.pending?.kind === 'world') return { player: s.pending.player, move: r() < 0.3 ? { type: 'openWorld' } : { type: 'openWorld', end: pick(['strong', 'weak']) } };
  if (s.pending?.kind === 'galaxy') return { player: s.pending.player, move: { type: 'galaxy', card: s.pending.cards[0], end: pick(['strong', 'weak']), ...(r() < 0.8 ? { star: pick(Object.keys(s.stars)) } : {}) } };
  if (s.pending) {
    const player = s.pending.player;
    return { player, move: { type: 'discard', card: pick(s.homes[player].hand) } };
  }
  const shown = (player: string): Move => ({ type: 'immediate', tech: 'Disrupt', card: pick(s.homes[player].hand), end: pick(['strong', 'weak']) });
  if (s.combat) {
    const player = s.combat.toAct;
    const choice = combatChoice(s);
    if (choice) return { player, move: { type: choice.phase === 'damage' ? 'combatDamage' : 'combatDestroy', cards: r() < 0.8 ? choice.cards : [] } };
    const hand = s.homes[player].hand;
    if (hand.length && r() < 0.3) {
      return { player, move: { type: 'combatAdd', card: pick(hand), end: pick(['strong', 'weak']), use: pick(USES) } };
    }
    if (hand.length && r() < 0.1) return { player, move: shown(player) };
    return { player, move: { type: r() < 0.05 ? 'combatRetreat' : 'combatPass' } };
  }
  const player = s.turn.player;
  const home = s.homes[player];
  const stars = Object.keys(s.stars);
  const tiles = [...stars, ...Object.keys(s.spaces)];
  const field = Object.values(s.cards).filter((c) => c.owner === player && locate(s, c.uid).zone === 'slot');
  const roll = r();
  if (roll < 0.15 || !home.hand.length) return { player, move: { type: 'endTurn' } };
  if (roll < 0.2) return { player, move: shown(player) };
  if (roll < 0.35) return { player, move: { type: 'takeoff', card: pick(home.hand), star: pick(stars), end: pick(['strong', 'weak']) } };
  // an Explore of a Wild Star with a card that prints it, the rest of the Hand its Range and Power: legal now and then
  const scouts = home.hand.filter((uid) => printsTech(cardDef(s.cards[uid].def), 'Explore'));
  const wild = stars.filter((x) => isWild(s, x));
  if (scouts.length && wild.length && roll < 0.55) {
    const starter = pick(scouts);
    const destination = pick(wild);
    const participants = home.hand.filter((uid) => uid !== starter).map((card) => ({ card, use: pick(['range', 'primary'] as const), end: 'strong' as const }));
    const source = Object.keys(s.stars).find((x) => controller(s, x) === player) ?? destination;
    return { player, move: { type: 'action', action: { kind: 'explore', starter, starterEnd: 'strong', starterUse: pick(['primary', 'secondary']), source, destination, participants, target: { kind: 'star', star: destination } } } };
  }
  const kind = r() < 0.2 ? 'explore' : pick(Object.keys(ACTIONS) as ActionKind[]);
  const held = stars.filter((x) => controller(s, x) === player);
  const boost = () => (r() < 0.2 ? { boost: { to: pick(['power', 'range', 'capacity'] as const), tokens: [r() < 0.5 ? { n: 1 } : { n: 1, goods: pick(stars) }] } } : {});
  const participants = [...field.filter(() => r() < 0.5).map((c) => ({ card: c.uid, use: pick(USES), ...boost() }))];
  const supporters = home.hand.filter(() => r() < 0.4).map((card) => ({ card, use: pick(USES), end: pick(['strong', 'weak'] as const) }));
  const destination = kind === 'explore' ? pick(tiles) : pick(stars);
  return {
    player,
    move: {
      type: 'action',
      action: {
        kind,
        starter: pick(home.hand),
        starterEnd: pick(['strong', 'weak']),
        starterUse: pick(USES),
        source: held.length && r() < 0.8 ? pick(held) : pick(stars),
        destination,
        participants: [...participants, ...supporters.filter((p) => p.card !== home.hand[0])],
        target: s.stars[destination] ? { kind: 'star', star: destination } : { kind: 'tile', id: destination },
        research: { pile: Math.floor(r() * 4) },
        create: { piles: [Math.floor(r() * 4)] },
        cargo: field.filter(() => r() < 0.2).map((c) => c.uid),
        manage: field.length ? [{ op: 'rotate', card: pick(field).uid }] : [],
        ...(r() < 0.3 ? { starterBoost: { to: 'power' as const, tokens: [{ n: Math.floor(r() * 2) + 1 }] } } : {}),
      },
    },
  };
}

/** The fuzz of one Scenario, each in a file of its own: vitest runs the files in parallel */
export const fuzz = (scenario: ScenarioId) => describe(`fuzz, ${scenario}`, () => {
  it('random moves never crash the engine and keep every card in one place', () => {
    let opened = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const r = rng(seed);
      let s = createGame({ seed, scenario, players: [{ name: 'A' }, { name: 'B' }] });
      // half the games start with every Sector revealed and strong explorers in Hand: the Wild Stars come in reach
      if (seed % 2) {
        for (const sp of Object.values(s.spaces)) sp.revealed = true;
        for (const p of ['p1', 'p2']) for (const def of ['Ship 4S', 'Hero 4S', 'Hero 4M', 'Ship 4M']) toHand(s, p, def);
      }
      let applied = 0;
      let failures = 0;
      for (let i = 0; i < 600 && !s.winner; i++) {
        let { player, move } = randomMove(s, r);
        // stuck with no legal play: pass, see [[Turn]] 3
        if (failures > 30 && !s.combat && !s.pending) {
          player = s.turn.player;
          move = { type: 'endTurn' };
        }
        const res = apply(s, player, move);
        if (!res.ok) {
          expect(res.error, JSON.stringify(move)).not.toMatch(/^engine error/);
          failures++;
          continue;
        }
        failures = 0;
        // the record of the move, read back as a move, plays the same record
        readsAsWritten(s, player, move, res.state);
        s = res.state;
        applied++;
        for (const uid of Object.keys(s.cards)) locate(s, uid);
      }
      if (process.env.FUZZ_LOG) console.log(seed, applied, s.turn.number, JSON.stringify(s.winner), s.log.slice(-3).map((l) => l.text));
      expect(applied).toBeGreaterThan(10);
      if (s.log.some((e) => /^(Explore|Contact): .* => W/.test(e.text))) opened++;
      // every record reads back to the same text, as the player and as the rival see it
      for (const v of [s, viewFor(s, 'p1'), viewFor(s, 'p2')]) {
        for (const e of v.log) {
          const text = entryLines(v, e).join('\n');
          expect(readsBack(text), text).toBeNull();
        }
      }
    }
    if (process.env.FUZZ_LOG) console.log(`${scenario}: opened a World in ${opened} games`);
    expect(opened, 'games that opened a World').toBeGreaterThan(0);
  }, 30_000);
});
