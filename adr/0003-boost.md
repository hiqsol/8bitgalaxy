---
status: draft
scope: meta
---

# ADR 0003: Boost by participant, Energy and Goods as cubes

- Status: implemented
- Date: 2026-11-27

## Context

- The Action panel asks for a boost per Class in a separate row, but
  Boost#3 limits a boost per participant, and Combat already boosts
  per card
- The engine lets a boost go to any Class and checks it against the
  total Capacity: a C boost with only M participants is written on
  the starter and replays as M Power
- Combat caps a boost at the card's Capacity, Combat#6.2 says its
  Combat power
- The engine has no Goods, and Energy from a joining card's Plus is
  never added
- Class#6 lets Science pay any build, so builds are two-class in the
  rules though one-class in practice
- `+1e` in the notation means both a boost and Energy gained

## Decision

### Rules

1. **One boost rule**: a participant boosts the ability it gives to
   this Action by up to the amount it gives:
	1. Power that counts toward the Action, of the Action's Class
	2. Range, to its Group
	3. Capacity, to the Cargo total
	4. Combat power in a Combat, see Combat#6.2
2. A participant boosts one ability: a direct participant gives all,
   it chooses one; a supporter boosts the one it gives
3. A printed Plus counts toward the amount: Range 2 with `+1 range`
   boosts up to 3
4. A Hidden participant gives 1 Range and 1 Capacity, it boosts one
   of them by up to 1; in a Combat it boosts up to 1
5. **An Action has one Class**: the Hub's Class for an Action at a
   Hub, an Upgrade at Academy is C; else the Class of the card that
   gives its Technology, Explore by `H2m` is M, by `C2s` is S
6. Science doesn't pay any build: a Science Hub or Technology, e.g.
   a Science Recover, creates or fixes any card for Science Power,
   since Science handles any card, see Class#5
7. Hyperstructure stays two Creates in one Star in one Turn, each of
   one Class, see Hyperstructure#4
8. **What pays a boost**, 1 token for 1:
	1. Energy from Hand
	2. Goods at the Source or the Destination Star of the Action
	3. In a Combat: the Defender's Goods at the target Star, the
	   Attacker's at its Source
	4. At Takeoff: Goods at the Star the card goes to
	5. Never Goods at a Disputed Star
9. **Takeoff** can be boosted, Capacity only: more Tools, or more
   Energy carried into Goods, 2 Energy for 1 Goods, see Goods#7
10. Energy a Plus gives in an Action can't boost that Action: it
    comes to Hand after the Action succeeds; a Plus no longer pays
    for taking part, see [ADR 0004](0004-extract.md)
11. A failed Action loses its boost and pays no Plus
12. A Combat boost goes on the card as it is added, not later, see
    Combat#6
13. A non-Military card boosts by its Combat power: attacking with 0
    it can't, defending with 1 in a Star it boosts up to 1

### Notation

1. A boost names where it comes from, then the amount and what it
   boosts: `S1s@s1:1s1r+e1r`, `+g2l@S21`; Goods name their Star
2. `+1e` stays Energy gained: `HW2s@S00w:+1e`
3. Combat boosts the same way: `+e1m`, `+e1d`

### Engine

1. A participant and a Combat entry carry their boost: the target
   and the tokens by origin, Energy or Goods of a Star
2. `ActionDecl.boost` by Class goes
3. Checks per card: the target is one the card gives, the amount is
   within what it gives, the Class counts, the tokens are there
4. Goods in the state: per Star, within the Star Capacity, the excess
   lost when it drops; Takeoff carries Energy into Goods
5. The Action's Class from its Hub, else from the card that gives its
   Technology: `builders` by card type goes
6. Combat caps a boost at Combat power, a Hidden card at 1
7. Energy Pluses of the participants come to Hand after a successful
   Action
8. The notation reads and writes the new boost, and still reads the
   old `+2e` boost of the played games

### Client

1. **Action panel**, see the sketch below:
	1. The title breaks the top border
	2. The route: Source, Destination, the Range check
	3. The requirements needed against given, only those of the
	   Action, the main readout
	4. What the boost spends: `⚡2 ▣1 Sol`
	5. The starter is the first participant row, marked `★`
	6. A Hand row merges End and Use into one select: `Strong·P2`
	7. A row shows its boost and, when the card can boost more than
	   one ability, a select of what it boosts; no ± controls
	8. No Boost row
2. **Cubes**: Energy and Goods drawn as white glassy cubes, about one
   text row of a card high, a pixel sprite in the 8-bit look:
	1. Energy by the Discard pile, Goods at the top of a Star
	2. A boost on its card's upper row
	3. A pile by count: 1 or 2 in a row, 3 as 1 on 2, 4 as 2 on 2,
	   5 as 2 on 3, 6 and up a pyramid, always with the number
	4. Energy and Goods cubes look the same, no tint line: on the
	   table they are the same cubes; a pile's place tells its origin
	5. The number is colored by what it boosts: the Class color for
	   Power, white for Range and Capacity
	6. The arrows `◀ ▶` beside the Energy and the Goods of a Star
	   show in Table mode only: they set the count by hand, the Goods
	   within the Star Capacity
3. **Drag and drop** with pointer events, mouse and touch; a click on
   a pile, then on a card, does the same:
	1. While dragging, the cards that can take a cube glow, the piles
	   that can't pay dim
	2. A drop on a full card is refused, the status line says why
	3. A cube goes back when dragged off its card or clicked
	4. Panel rows take drops too, for Hand supporters
	5. In a Combat, only the card being added takes cubes
	6. Cubes fade out on Perform
4. The Combat and the Take off panels show boosts the same way
5. This applies AP21 of [ADR 0002](0002-appearance.md), Energy
   tokens, to PP

```
┌─ CREATE at Shipyard ────────────── ✕ ┐
│ Sol ━━▶ Vega                          │
│   P  5 / 4 ✓       range 3 / 2 ✓      │
│   spends ⚡2 ▣1 Sol                    │
├───────────────────────────────────────┤
│ ★ Engineer  hand  Strong·P2▾   ▣2 P   │
│   Freighter Sol   direct    ▣1 range▾ │
│   Probe     Sol   hidden 1r1l   ·     │
│   Dock      Vega  direct  P1    ·     │
├─ Factory ─────────────────────────────┤
│ Base L2 · price 4                     │
├───────────────────────────────────────┤
│ ✓ ready                  [Perform ⏎] │
└───────────────────────────────────────┘
```

### Rules text to change

1. Boost: #1 Takeoff too, #2 the Action's Class, #3 the amount given,
   the Hidden limit, what pays, when Energy comes
2. Capacity#2: Cargo only, no Boost
3. Card#2: drop "doesn't Boost"
4. Class#6: the Action's Class pays, Science through its own Hub or
   Technology
5. Combat: #6.2 the Hidden limit, note 3 the non-Military boost
6. Energy#3: gained Energy comes after the Action succeeds
7. Goods#4, #5: what pays, Combat, Takeoff, Disputed
8. Takeoff: a Capacity boost
9. PerformAction#3: a failed Action loses its boost
10. `meta/Notation.md`: #6 and the Research example 4.1, whose
    Homeworld boosts with the Energy it gives

## Alternatives

1. **Boost by Class, a row in the panel**: rejected, it isn't the
   rule's per participant limit and doesn't replay
2. **Boost to any Class**: rejected, an M Ship doesn't boost a P
   build
3. **Capacity limits every boost**: rejected, one rule for every
   ability instead, Capacity is not an exception
4. **± controls in the panel**: rejected, a boost needs its origin,
   a cube dragged from a pile names it

## Consequences

1. Rules first, then the engine with tests, then the client
2. The played games in `games/` keep the old rules and notation, not
   rewritten now: `games.test.ts` still reads them back
3. A Star gets a Goods count, the board draws it
4. A boost on a Hidden card shows little, at most 1
