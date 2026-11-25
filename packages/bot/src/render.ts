// A View as text for a player who reads instead of looking: Field, Homes, Combat, log.
import {
  type Ability,
  actingPlayer,
  abilityLabel,
  type Card,
  cardDef,
  controller,
  distances,
  type EndDef,
  immediateTechs,
  isUnknown,
  type Klass,
  type PlayerId,
  restorable,
  scenario,
  type View,
} from '@8bitgalaxy/engine';

const LETTER: Record<string, string> = { Ship: 'S', Hero: 'H', Base: 'B', Colony: 'C', Hyperstructure: 'HS', Tool: 'T' };

const abilities = (list: Ability[], klass: Klass) =>
  list.map((a) => (a.kind === 'tech' ? abilityLabel(a) : abilityLabel(a, klass).replace(/[MCPS]$/, (k) => k.toLowerCase()))).join(' ') || '-';

function endSpec(e: EndDef): string {
  const lv = e.extraCost ? `${e.level}${e.extraCost > 0 ? '+' : ''}${e.extraCost}` : `${e.level}`;
  return `${lv}${e.klass.toLowerCase()}`;
}

/** `Ship 2S: S2+1s/1+2p: 1s Explore / 1p +1p` */
export function spec(def: string): string {
  const d = cardDef(def);
  const pre = d.prerequisites.length ? ` << ${d.prerequisites.map((p) => `*${p.level}${p.klass.toLowerCase()}`).join(' ')}` : '';
  const letter = def.startsWith('World') ? 'W' : LETTER[d.type];
  return `${def}: ${letter}${endSpec(d.strong)}/${endSpec(d.weak)}: ${abilities([...d.strong.primary], d.strong.klass)} | ${abilities(d.strong.secondary, d.strong.klass)} / ${abilities(d.weak.primary, d.weak.klass)} | ${abilities(d.weak.secondary, d.weak.klass)}${pre}`;
}

/** Notation of a card as it lies: `S2m`, `C1c/2c Damaged`, `hidden Unit` */
export function short(c: Card | undefined): string {
  if (!c) return '?';
  if (isUnknown(c.def)) return c.def === '?Unit' ? 'hidden Unit' : 'hidden Structure';
  const d = cardDef(c.def);
  const up = d[c.end];
  const other = d[c.end === 'strong' ? 'weak' : 'strong'];
  // a World is a Colony in the engine, see HOME_WORLD in scenario.ts
  const letter = d.id.startsWith('World') ? 'W' : LETTER[d.type];
  let s = `${letter}${up.level}${up.klass.toLowerCase()}`;
  if (c.end === 'weak') s += `/${other.level}${other.klass.toLowerCase()}`;
  if (c.face === 'damaged') s += ' Damaged';
  if (c.face === 'hidden') s += ' Hidden';
  return s;
}

export function render(v: View): string {
  const me = v.viewer as PlayerId;
  const rival = v.players.find((p) => p.id !== me)!.id;
  const name = (p: PlayerId) => (p === me ? 'me' : 'rival');
  const out: string[] = [];
  const defs = new Set<string>();
  const cardText = (uid: string | null) => {
    if (!uid) return '.';
    const c = v.cards[uid];
    if (!isUnknown(c.def)) defs.add(c.def);
    return `${uid}=${short(c)}${c.owner === me ? '' : c.owner === scenario.GALAXY ? '(G)' : '(R)'}`;
  };

  const homeOf = (p: PlayerId) => Object.values(v.stars).find((s) => s.home === p)?.id;
  out.push(`# Turn ${v.turn.number}, ${name(v.turn.player)} to play, played ${v.turn.played}; I am ${me} home S${homeOf(me)}, rival ${rival} home S${homeOf(rival)}`);
  out.push(`Energy: me ${v.homes[me].energy}, rival ${v.homes[rival].energy}`);
  if (v.winner) out.push(`GAME OVER: ${v.winner.players.map(name).join(', ')} by ${v.winner.path}`);
  if (v.twilight) out.push(`Twilight by ${name(v.twilight.by)}, last Turns: ${v.twilight.last.map(name).join(', ')}`);
  for (const p of v.players) if (p.over) out.push(`${name(p.id)} is over`);

  out.push('', '## Field (u = Unit Slots, s = Structure Slots, index from 0; (R) = rival, (G) = Galaxy)');
  for (const s of Object.values(v.stars).sort((a, b) => a.id.localeCompare(b.id))) {
    if (!s.revealed) {
      out.push(`S${s.id}: hidden Star, Size ${s.def.units}, Explore cost ${s.def.units + s.def.extraCost}`);
      continue;
    }
    const ab = s.def.ability;
    const abText = !ab ? 'no Ability' : ab.kind === 'tech' ? ab.tech : `${ab.kind} +${ab.n}`;
    const ctl = controller(v, s.id);
    out.push(
      `S${s.id}: ${s.def.name} (${s.def.klass}, ${abText})${s.home ? ` home of ${name(s.home)}` : ''}, control ${ctl ? name(ctl) : 'none'}` +
        `\n    u: ${s.units.map(cardText).join('  ')}\n    s: ${s.structures.map(cardText).join('  ')}` +
        (s.world ? `\n    World: ${cardText(s.world)}` : ''),
    );
  }
  const spaces = Object.values(v.spaces);
  const revealed = spaces.filter((sp) => sp.revealed && sp.type !== 'void');
  out.push(`Spaces revealed: ${revealed.map((sp) => `${sp.id}(${sp.sides.map((x) => 'S' + x.star).join('-')}, len ${sp.length})`).join(', ') || 'none'}`);
  const open = spaces.filter((sp) => !sp.revealed).map((sp) => `${sp.id}(${sp.sides.map((x) => 'S' + x.star).join('-')})`);
  out.push(`Spaces hidden, Explore cost ${spaces.find((sp) => !sp.revealed)?.cost ?? '-'}: ${open.join(', ')}`);
  out.push(`Voids: ${spaces.filter((sp) => sp.type === 'void').map((sp) => sp.id).join(', ')}`);
  for (const s of Object.values(v.stars)) {
    if (controller(v, s.id) !== me) continue;
    const d = distances(v, s.id);
    const stars = [...d].filter(([id, n]) => v.stars[id] && n > 0).map(([id, n]) => `S${id}:${n}`);
    if (stars.length) out.push(`Distances from S${s.id}: ${stars.join(' ')}`);
  }

  for (const p of [me, rival]) {
    const h = v.homes[p];
    out.push('', `## ${p === me ? 'My' : 'Rival'} Home`);
    out.push(`Hand (${h.hand.length}): ${h.hand.map(cardText).join('  ') || '-'}`);
    out.push(`Reserve: ${h.reserve.length} | Discard (${h.discard.length}): ${h.discard.map(cardText).join('  ') || '-'}`);
    if (h.history?.length) out.push(`History (${h.history.length}): ${h.history.map(cardText).join('  ')}`);
    out.push(`Factory: ${h.factory.map((pl, i) => `${i}:${pl.type}[${pl.cards.map(cardText).join(' ')}]`).join('  ')}`);
    out.push(`Laboratory: ${h.laboratory.map((pl, i) => `${i}:${pl.type}[${pl.cards.map(cardText).join(' ')}]`).join('  ')}`);
  }
  if (v.turn.player === me && !v.combat) {
    const r = restorable(v, me);
    if (r.length) out.push(`Restorable at End turn: ${r.map(cardText).join(' ')}`);
  }

  if (mustAct(v) && !v.pending) {
    const shows: string[] = [];
    for (const uid of Object.keys(v.cards)) {
      for (const end of v.homes[me].hand.includes(uid) ? (['strong', 'weak'] as const) : [undefined]) {
        for (const tech of immediateTechs(v, me, uid, end)) shows.push(JSON.stringify({ type: 'immediate', tech, card: uid, end }));
      }
    }
    if (shows.length) out.push('', `Immediate actions, the shown card Depletes: ${shows.join('  ')}`);
  }

  if (v.pending) {
    const p = v.pending;
    const who = p.player === me ? 'I must' : 'the rival must';
    out.push('', `## Pending: ${name(p.by)} disrupts, ${who} discard a card from Hand, nothing else goes on until then`);
    if (p.player === me) out.push(`  Move: {"type":"discard","card":"<uid from my Hand>"}`);
  }

  if (v.combat) {
    const c = v.combat;
    out.push('', `## Combat at S${c.target} from S${c.source}: ${name(c.attacker)} attacks, ${name(c.toAct)} to act, phase ${c.phase}, passes ${c.passes}`);
    for (const e of c.entries) out.push(`  ${name(e.side)} ${e.mode}${e.use ? ' ' + e.use : ''}${e.end ? ' ' + e.end : ''}${e.secret ? ' face down' : ''}${e.boost ? ' boost ' + e.boost : ''}: ${cardText(e.card)}`);
    if (c.result) out.push(`  Result: ${name(c.result.winner)} wins, attack ${c.result.attack}, defense ${c.result.defense}, advantage ${c.result.advantage}`);
  }

  out.push('', '## Log (last 20)');
  for (const l of v.log.slice(-20)) out.push(`  T${l.turn} ${name(l.player)}: ${l.text}`);

  out.push('', '## Cards: Type Level+Extra Class, Primary | Secondary of the strong End / of the weak End');
  for (const d of [...defs].sort()) out.push(`  ${spec(d)}`);
  return out.join('\n');
}

/** Must this player move now: a pending discard, own move in a Combat, own Turn */
export function mustAct(v: View): boolean {
  if (v.winner) return false;
  return actingPlayer(v) === v.viewer;
}
