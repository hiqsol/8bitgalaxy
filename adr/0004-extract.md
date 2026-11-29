---
status: draft
scope: meta
---

# ADR 0004: Extract from Deposits, no income

- Status: proposed
- Date: 2026-11-27

## Context

- The engine pays each own World's Energy Plus at the end of the
  Turn: an income step the Turn doesn't have, left from
  SimplificationReview S21 a
- A card's Energy Plus pays when the card joins an Action of its
  Class, Energy#3 and Plus#4; Receive is an Action for that alone; a
  won Attack pays the Military attackers' Energy Pluses
- Dyson Collector gives Energy at Restore by itself
- Energy for taking part pays the cards, not the play: any Action
  with the Homeworld earns, nothing is chosen for it
- Extract already takes Goods from Asteroids, Recycle turns a card
  into Goods: a Resource comes from acting on something

## Decision

### Rules

1. **Nothing comes by itself**: no income step, no payout at
   Restore or at the end of a Turn
2. **Taking part pays nothing**: a Resource Plus doesn't pay when its
   card joins an Action, a Combat neither
3. **Deposit** is where a Resource is taken from; "Source" names the
   Star an Action starts from, so the new term:
	1. A card on the Field with a Resource Plus on its current End is
	   a Deposit of that much: the Homeworld `+1e`, a Hyperstructure
	   `+1e` or `+2e`; a Depleted Hyperstructure has none
	2. A card's Deposit works for its Faction, a World's for the
	   Faction controlling its Star, see World#6
	3. Asteroids are a Goods Deposit of 2, anyone's
	4. Dyson Collector adds 1 to its Deposit while it is Ready and its
	   Star holds 3 or more Ready own Structures: still 2 at most
	5. A Deposit isn't used up: each Extract takes from it again
4. **Extract** stays a Technology, Production and Science with `H2p`,
   the only one that takes from a Deposit:
	1. Direction: the Source Star to the Star or Space of the
	   Deposits, the Source too
	2. Outcome: Power converts one to one into one Resource, up to the
	   Deposits of it at the Destination
	3. Energy comes to Hand after the Action, it can't Boost the
	   Extract; Goods go to the Source Star, within its Star Capacity
	4. Scope `duel`: the duel Deck carries it on `S2p`, `C2p` and
	   `H2p`'s Weak End
5. **Receive** goes: no Action exists only to pay Pluses
6. Recycle, Debt, Export and Trade stay: they convert, they don't
   pay income
7. **Recycle** costs and goes `duel`, I:104 and I:117:
	1. Cost: Power of the Action's Class equal to the Level of the
	   card, as Recover; the Goods equal that Level, so it converts
	   Power into Goods and thins the Deck, nothing is free
	2. Targets: a face up own Field card, not a World and not a
	   participant; an own wreck; a rival wreck in a Star the player
	   controls; never a Hand card
	3. A wreck's Level is its Weak End, as its Size, Damaged#8
	4. Goods go to the card's Star within its Star Capacity after the
	   Destroy, the excess is lost; the card is still Destroyed
	5. Scope `duel`: the duel Deck carries it on `H2s` and `B2s`

### Notation

1. Extract writes the gain, then the Deposits it takes from:
   `Extract: +1e from HW2s@S00w << 1p`
2. Recycle writes the card, the Goods, then where the card goes:
   `Recycle: T1m@S21u1 => 1g@S21, T1m->Fac1 << 1s`
3. A participant no longer writes the Energy it gives: no `+1e` on
   `HW2s@S00w`; the reader still takes an old `+1e` as given, not as
   a boost

### Engine

1. The income loop of `endTurn` goes
2. `energyGain` after an Action and `energyOfAttack` after a won
   Combat go
3. `extract` is an Action kind: offered with an Extract participant,
   the Action's Class from the End that gives Extract
4. The Deposits at the Destination: the World of a Star the player
   controls, own Field cards with an Energy Plus; Spaces hold no
   Asteroids yet, an Extract to a Space is refused
5. The gain is the Power of the Action's Class, up to the Deposits;
   it needs 1 Power and a Deposit
	1. A Goods Plus, World 4C's `+1g`, is a Goods Deposit: Extract
	   takes Goods to the Source, up to its room under the Star
	   Capacity, `+1g@S12 from W4c@S12w`; with both Deposits at the
	   Destination the player picks the Resource, Energy by default
6. `recycle` is an Action kind: offered with a Recycle participant,
   the Action's Class from the End that gives Recycle, Production or
   Science; the destroyed card goes to a Factory pile the player
   picks, by default its type's, the first for a Tool that has none;
   a rival wreck to its owner's pile of its type
7. Extract and Asteroids leave their ASSUMPTION, Dyson Collector waits
   for Hyperstructures

### Client

1. Extract in the Action menu, its Destination picked on the Field; a
   click on an own Energy or Goods Deposit at rest starts it there:
   the World with nothing selected, a Field card when the selection
   offers Extract; a World clicked after another card is selected,
   it takes part like a Structure
2. The panel shows the Deposits and the gain: `⚡ +1 of 1`, a pick of
   Energy or Goods when the Destination has both
3. Recycle in the Action menu, its card picked on the Field; the
   panel shows the card, its cost and the Goods: `▣ +2 of 2 at S21`

## Alternatives

1. **Income at the Turn's end**: rejected, nothing is chosen for it
2. **Energy for taking part**: rejected, the card pays, not the play
3. **Extract a Basic action**: rejected, Energy stays a Technology
   the Deck carries
4. **A fixed gain per Extract**: rejected, Power converts, as at
   Asteroids
5. **Uncapped Power**: rejected, a Deposit sets how much a Star gives

## Consequences

1. Energy is scarce: only Extract cards make it, the Homeworld gives
   it only to an Extract; since 2026-11-29 the Homeworld is the
   Academy, a Faction starts with 5 Energy and finds its first Energy
   Deposit on a World or a Hyperstructure, see StartDraw
2. The played games in `games/` keep the old payouts, not
   rewritten: `games.test.ts` still reads them
3. I:109 loses its empty Receive: a full home that can't Take off may
   have no legal play
4. Rules first, then the engine with tests, then the client

### Rules text to change

1. New page `Resources/Deposit`
2. Extract: Deposits, Energy, scope `duel`; Technology#42 too
3. Asteroids: a Goods Deposit of 2
4. Dyson Collector and Technology#49: adds to its Deposit
5. Energy#3, Plus#4, Boost#6, PerformAction#3: no payout for taking
   part
6. Receive goes, BasicAction#2 drops it
7. Duel note 4: the Homeworld is an Energy Deposit
8. `meta/Notation.md` example 13.1, Backlog I:102 and I:109
9. Recycle: targets, cost, Goods within the Star Capacity, scope
   `duel`; Technology#55, Backlog I:104, Notation example 14.1
