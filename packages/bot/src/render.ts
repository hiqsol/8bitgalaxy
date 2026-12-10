// A View as text in Notation for a player who reads instead of looking: Field, Homes, Combat, log, the moves.
import {
  galaxyPlaces,
  type Ability,
  actingPlayer,
  abilityLabel,
  cardDef,
  cardName,
  cardNote,
  controller,
  distances,
  type EndDef,
  entryLines,
  immediateTechs,
  isUnknown,
  isWild,
  isWorld,
  galaxyLetter,
  LETTER,
  locate,
  type Klass,
  markOf,
  placeNote,
  scenario,
  type PlayerId,
  restorable,
  spaceSpec,
  tileNote,
  type View,
  worldDeckDefs,
} from '@8bitgalaxy/engine';

const abilities = (list: Ability[], klass: Klass) =>
  list.map((a) => (a.kind === 'tech' ? abilityLabel(a) : abilityLabel(a, klass).replace(/[MCPS]$/, (k) => k.toLowerCase()))).join(' ') || '-';

function endSpec(e: EndDef): string {
  const lv = e.extraCost ? `${e.level}${e.extraCost > 0 ? '+' : ''}${e.extraCost}` : `${e.level}`;
  return `${lv}${e.klass.toLowerCase()}`;
}

/** A card spec in Notation: `S2+1s/1+2p: +1s Explore / +1p +1p << *2s` */
export function spec(def: string): string {
  const d = cardDef(def);
  const pre = d.prerequisites.length ? ` << ${d.prerequisites.map((p) => `*${p.level}${p.klass.toLowerCase()}`).join(' ')}` : '';
  const letter = def === scenario.HOME_WORLD.id ? 'HW' : isWorld(d) ? 'W' : (galaxyLetter(def) ?? LETTER[d.type]);
  const end = (e: EndDef) => [e.primary, e.secondary, e.tertiary ?? []].filter((l, i) => !i || l.length).map((l) => abilities(l, e.klass)).join(' ');
  return `${letter}${endSpec(d.strong)}/${endSpec(d.weak)}: ${end(d.strong)} / ${end(d.weak)}${pre}`;
}

const MOVES = `## Moves: one per line, an Action with its Participants line after it, the starter first
  Takeoff: S2m -> S21u1          a Hand card, S1s/2m for its Weak End, \`S2m Hidden\` with Stealth, \`, T1p -> S21u2\` as Cargo
  Move: S21[S2m@u1 + T1p@u2] -> S12     a card of the first line not in the Participants is Cargo;
      \`Move: S12[S4s@u1 + W2p@w] -> S12[S4s@u1 + W2p@s1]\` a Colony leaves or enters (\`@w\`) the World slot as Cargo with Range 1
  Attack: S2m@S21u1 -> B.S2s@S12u1 | Attack: S2m@S21u1 -> S12     a Wild Star is conquered, \`-> S12[A?]\` conquers one with rival cards
  Explore: S12o3 | Explore: S12 | Explore: B.Hidden Unit@S12u1 => ?
  Research: S4m@Lab1 -> Fac1 | -> Lab3
  Create: H2c@Fac2 -> Discard | C2m@Fac4 -> S21s2 | Create with Settle: C2m@Fac4 -> S12s1
  Upgrade: C2s@S21s2 => C4s | Recover: S2m@S21u1 Damaged => S2m
  Manage: C2c@S21s1 => C1c, C4m@S21s2 -> S21s4, H4s@Lab2 -> Lab1
  Participants: S1m@Hand:1m + S21[S2m@u1 + C2c@s1:Academy+2c]   what a card gives after \`:\`, its power 1m, Range 2r, Capacity 2l,
      a technology; \`Extract: +1g@S21 from W4c@S12w\` takes Goods; a Hand card gives one, without \`:\` it gives nothing; \`+2e\` adds a Boost; the total \`= 3m\` and the Depletes may follow, they are not read
  adds: H2c@Hand:1d | adds: S2m@S12u1 | passes | retreats
  the winner: damages: S2m,H2m (own cards of Combat power at least its loss) | destroys: B.S2s (the loser's, in a Rout or for room) | damages: none
  Disrupt: S4m@Hand | Draw: W6c@S12w (its +1Draw) | Discard: S2m@Hand | Reveal: S2m@S21u1
  a World \`W2p@S21w\` is a Colony of the Galaxy: in a Star you control it takes part, Depletes, defends, is Damaged and upgraded
      like your Structure; in the World slot it is never Destroyed; a Star is Wild only with no Structure, the World slot empty
  End | Restore: B1p@S21s5 (End restoring it) | Undo | Redo | Concede`;

export function render(v: View): string {
  const me = v.viewer as PlayerId;
  const rival = v.players.find((p) => p.id !== me)!.id;
  const mark = (p: PlayerId) => markOf(v, p);
  const out: string[] = [];
  const defs = new Set<string>();
  /** a card in Notation as I see it, its place in brackets of its Star */
  const at = (uid: string | null, place?: string) => {
    if (!uid) return '.';
    const c = v.cards[uid];
    if (!isUnknown(c.def)) defs.add(c.def);
    return cardNote(v, c, me, me, { place });
  };
  const inPile = (uid: string) => {
    const c = v.cards[uid];
    if (!isUnknown(c.def)) defs.add(c.def);
    return isUnknown(c.def) ? 'Hidden Unit' : cardName(c.def, c.end);
  };

  const homeOf = (p: PlayerId) => Object.values(v.stars).find((s) => s.home === p)?.id;
  const who = (p: PlayerId) => `${mark(p)} (${v.players.find((x) => x.id === p)!.name})`;
  out.push(`# Turn ${v.turn.number}, ${mark(v.turn.player)} to play, ${v.turn.played} played; I am ${who(me)} home S${homeOf(me)}, the rival ${who(rival)} home S${homeOf(rival)}`);
  out.push(`Energy: ${mark(me)} ${v.homes[me].energy}, ${mark(rival)} ${v.homes[rival].energy}`);
  if (v.winner) out.push(`GAME OVER: ${v.winner.players.map(mark).join(', ')} by ${v.winner.path}`);
  if (v.twilight) out.push(`Twilight by ${mark(v.twilight.by)}, last Turns: ${v.twilight.last.map(mark).join(', ')}`);
  for (const p of v.players) if (p.over) out.push(`${mark(p.id)} is over`);

  out.push('', `## Field: a card of the rival is ${mark(rival)}.S2m, a Hidden card shows its Back, Slots count from 1`);
  for (const s of Object.values(v.stars).sort((a, b) => a.id.localeCompare(b.id))) {
    const ctl = controller(v, s.id);
    const row = (r: 'units' | 'structures') => s[r].map((uid, i) => at(uid, uid ? `${r[0]}${i + 1}` : undefined)).join('  ');
    out.push(
      `S${s.id}: ${isWild(v, s.id) ? 'Wild' : s.world ? 'World' : 'no World'} ${s.def.units}+${s.def.structures}${s.home ? `, home of ${mark(s.home)}` : ''}, control ${ctl ? mark(ctl) : 'none'}` +
        `\n    u: ${row('units')}\n    s: ${row('structures')}\n    w: ${at(s.world, 'w')}`,
    );
  }
  const galaxy = v.homes[scenario.GALAXY];
  // the Galaxy's piles, see [[Galaxy]] 3; a game without them plays the old World and Ancient decks
  if (galaxy) out.push(`Galaxy Reserve: ${galaxy.reserve.length} cards, Galaxy Discard: ${galaxy.discard.map((u) => cardName(v.cards[u].def)).join(',') || 'none'}, Galaxy Scrap: ${galaxy.factory[0].cards.map((u) => cardName(v.cards[u].def)).join(',') || 'none'}`);
  else out.push(`World deck: ${v.worldDeck?.length ?? worldDeckDefs().length} cards, World discard: ${v.worldDiscard?.map((d) => cardName(d)).join(',') || 'none'}, Ancient deck: ${v.ancients?.deck.length ?? 12}, Ancient discard: ${v.ancients?.discard.join(',') || 'none'}`);
  const spaces = Object.values(v.spaces);
  const sides = (sp: (typeof spaces)[number]) => sp.sides.map((x) => `S${x.star}`).join('-');
  const revealed = spaces.filter((sp) => sp.revealed && sp.type !== 'void');
  out.push(`Sectors revealed: ${revealed.map((sp) => `${tileNote(sp.id)}=${spaceSpec(sp)} (${sides(sp)})`).join(', ') || 'none'}`);
  // a Hidden Space's Tile and Price are found when it is laid, see [[SpaceBag]]
  const open = spaces.filter((sp) => !sp.revealed).map((sp) => `${tileNote(sp.id)} (${sides(sp)})`);
  out.push(`Sectors hidden, Explore cost unknown, 1 to 5: ${open.join(', ')}`);
  out.push(`Voids: ${spaces.filter((sp) => sp.type === 'void').map((sp) => tileNote(sp.id)).join(', ')}`);
  for (const s of Object.values(v.stars)) {
    if (controller(v, s.id) !== me) continue;
    const d = distances(v, s.id);
    const stars = [...d].filter(([id, n]) => v.stars[id] && n > 0).map(([id, n]) => `S${id}:${n}`);
    if (stars.length) out.push(`Distances from S${s.id}: ${stars.join(' ')}`);
  }

  for (const p of [me, rival]) {
    const h = v.homes[p];
    const pile = (name: string) => (p === me ? name : `${mark(p)}.${name}`);
    out.push('', `## ${p === me ? 'My' : 'Rival'} Home ${mark(p)}`);
    out.push(`${pile('Hand')} (${h.hand.length}): ${h.hand.map(inPile).join(', ') || '-'}`);
    out.push(`${pile('Reserve')}: ${h.reserve.length} | ${pile('Discard')} (${h.discard.length}): ${h.discard.map(inPile).join(', ') || '-'}`);
    if (h.history?.length) out.push(`${pile('History')} (${h.history.length}): ${h.history.map(inPile).join(', ')}`);
    out.push(`Factory, the top last: ${h.factory.map((pl, i) => `${pile(`Fac${i + 1}`)}[${pl.cards.map(inPile).join(',')}]`).join('  ')}`);
    out.push(`Laboratory, the top last: ${h.laboratory.map((pl, i) => `${pile(`Lab${i + 1}`)}[${pl.cards.map(inPile).join(',')}]`).join('  ')}`);
  }
  if (v.turn.player === me && !v.combat) {
    const r = restorable(v, me);
    if (r.length) out.push(`Restorable at End: ${r.map((uid) => at(uid, placeNote(v, locate(v, uid), me))).join(', ')}`);
  }

  if (mustAct(v) && !v.pending) {
    const shows: string[] = [];
    for (const uid of Object.keys(v.cards)) {
      const hand = v.homes[me].hand.includes(uid);
      for (const end of hand ? (['strong', 'weak'] as const) : [undefined]) {
        for (const tech of immediateTechs(v, me, uid, end)) shows.push(`${tech}: ${cardNote(v, v.cards[uid], me, me, { place: hand ? 'Hand' : placeNote(v, locate(v, uid), me), end })}`);
      }
    }
    if (shows.length) out.push('', `Immediate actions, the shown card Depletes: ${shows.join(' | ')}`);
  }

  if (v.pending) {
    const p = v.pending;
    if (p.kind === 'tile') {
      // an Explore of a Hidden Space waits for the Tile laid of the 2 drawn, see [[SpaceBag]] 3
      out.push('', `## Pending: ${mark(p.player)} explores and picks the Tile to lay, nothing else goes on until then`);
      if (p.player === me) out.push(`  Drawn: ${p.offer.map((x) => `${spaceSpec(x)} Price ${x.cost}`).join(', ')}`, '  Move: Explore: <the Sector> => <a Tile drawn> | => none (the Explore fails)');
    } else if (p.kind === 'world') {
      // a Contact learned its Cost: twice the World's Price, see [[Contact]] 5
      const world = cardName(v.cards[p.world]?.def ?? p.world);
      out.push('', `## Pending: ${mark(p.player)} contacts S${p.decl.destination}, ${world} drawn, it pays or stops, nothing else goes on until then`);
      if (p.player === me) out.push(`  Move: Contact: S${p.decl.destination} => ${world}@S${p.decl.destination}w (pays twice its Price) | Contact: S${p.decl.destination} => none`);
    } else if (p.kind === 'conquest') {
      // a conquest drew its World: the Attacker chooses the End, as many guards as its Level come, see [[Galaxy]] 6.2
      const def = v.cards[p.world].def;
      out.push('', `## Pending: ${mark(p.player)} conquers S${p.decl.destination}, ${cardName(def)} drawn, it chooses the End to lay it with, nothing else goes on until then`);
      if (p.player === me) out.push(`  Move: Attack: S${p.decl.destination} -> ${cardName(def, 'strong')}@S${p.decl.destination}w (Strong End, more guards) | Attack: S${p.decl.destination} -> ${cardName(def, 'weak')}@S${p.decl.destination}w (Weak End)`);
    } else if (p.kind === 'galaxy') {
      // the Galaxy woke: the rival places each card drawn into a Galaxy Star or the Galaxy Discard, see [[Galaxy]] 7.1
      out.push('', `## Pending: the Galaxy woke, ${mark(p.player)} plays it and places the cards drawn, one move a card, nothing else goes on until then`);
      if (p.player === me) {
        const places = (uid: string) => galaxyPlaces(v, uid).map((s) => `S${s}`).join(',') || 'none, unmet or no room';
        out.push(`  Drawn: ${p.cards.map((uid) => `${cardName(v.cards[uid].def)} / ${cardName(v.cards[uid].def, 'weak')} (into ${places(uid)})`).join('; ')}`, '  Move: Galaxy: <a card drawn, by the End chosen> -> S12u1 | -> S12w (a World) | -> GalaxyDiscard');
      }
    } else if (p.kind === 'counter') {
      out.push('', `## Pending: ${mark(p.by)} shows a card for ${p.tech}, ${mark(p.player)} cancels it with Counterintelligence or lets it be, nothing else goes on until then`);
      if (p.player === me) out.push('  Move: Counterintelligence: <a card that gives it>@Hand | Counterintelligence: none');
    } else if (p.kind === 'intercept') {
      // the controller before may fight the rival cards that came into its Star, see [[Intercept]]
      out.push('', `## Pending: ${mark(p.by)}'s cards came into S${p.star}, ${mark(p.player)} intercepts them or lets them stay, nothing else goes on until then`);
      if (p.player === me) out.push(`  Came in: ${p.cards.map((uid) => at(uid, placeNote(v, locate(v, uid), me))).join(', ')}`, '  Move: Intercept: <the cards it fights, you attack> | Intercept: none');
    } else {
      out.push('', `## Pending: ${mark(p.by)} disrupts, ${mark(p.player)} discards a card from Hand, nothing else goes on until then`);
      if (p.player === me) out.push('  Move: Discard: <a card>@Hand');
    }
  }

  if (v.combat) {
    const c = v.combat;
    out.push('', `## Combat at S${c.target} from S${c.source}: ${mark(c.attacker)} attacks, ${mark(c.toAct)} to act, phase ${c.phase}, passes ${c.passes}`);
    for (const e of c.entries) {
      const loc = locate(v, e.card);
      out.push(`  ${mark(e.side)} ${e.mode}${e.use ? ` ${e.use}` : ''}${e.secret ? ' Hidden' : ''}${e.boost ? ` +${e.boost}e` : ''}: ${at(e.card, placeNote(v, loc, me))}`);
    }
    // a conquest: the Ancients defend the drawn World, they add nothing and always pass, see [[Ancient]]
    if (c.conquest) out.push(`  G Ancients ${c.conquest.ancients.map((l) => `A${l}`).join(',')} defend ${cardName(c.conquest.world)}: a win puts it into S${c.target}`);
    if (c.result) out.push(`  Total: ${c.result.attack}m against ${c.result.defense}d, ${mark(c.result.winner)} wins, Advantage ${c.result.advantage}${c.result.rout ? ', Rout' : ''}`);
    if (c.phase === 'damage') out.push(`  ${mark(c.toAct)} damages own cards of Combat power ${c.result!.loss} at least`);
    if (c.phase === 'destroy') out.push(`  ${mark(c.toAct)} destroys ${c.result!.rout ? "any of the loser's cards, none too" : "the loser's cards Damaged in the target that make room for its cards"}`);
  }

  out.push('', '## Log, the last 20 records');
  for (const l of v.log.slice(-20)) out.push(...entryLines(v, l, me).map((t) => `  ${t}`));

  out.push('', '## Cards: the name, the Strong End / the Weak End, each its Primary then Secondary abilities, << Prerequisites');
  for (const d of [...defs].sort()) out.push(`  ${cardName(d)}: ${spec(d)}`);
  out.push('', MOVES);
  return out.join('\n');
}


/** Must this player move now: a pending discard, own move in a Combat, own Turn */
export function mustAct(v: View): boolean {
  if (v.winner) return false;
  return actingPlayer(v) === v.viewer;
}
