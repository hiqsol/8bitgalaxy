---
status: draft
scope: playtest
---

1. **Notation** writes [[Card]]s, places and plays as text, one form
   everywhere: rules examples, the played games in `games/`, the game
   log, the bot text and the client labels
2. Human readable first, then shorter where possible
3. [[Play]]s are whole words: `Takeoff`, `Create`

## Symbols

1. [[Card]]s:
	1. `B1` - [[Base]]-1
	2. `C1` - [[Colony]]-1
	3. `H1` - [[Hero]]-1
	4. `S1` - [[Ship]]-1
	5. `HS1` - [[Hyperstructure]]-1
	6. `T1` - [[Tool]]-1
	7. `W1` - [[World]]-1, a [[Colony]] of the [[Galaxy]]; `HW1` the
	   old [[Homeworld]] of saves before 2026-11-29
	8. `A2` - [[Ancient]] with [[Level]] 2, `A?` - [[Ancient]] not
	   revealed
2. LevelClass, [[Power]], [[Resource]]:
	1. `1m` - 1 [[Military]]
	2. `1c` - 1 [[Culture]]
	3. `1p` - 1 [[Production]]
	4. `1s` - 1 [[Science]]
	5. `3e` - 3 [[Energy]]
	6. `2g` - 2 [[Goods]]
	7. `2r` - 2 [[Range]]
	8. `1l` - 1 Load ([[Capacity]])
	9. `1d` - 1 [[Defense]]
	10. `1*` - 1 any [[Class]]: a pattern for a set of [[Card]]s
3. [[Star]]s:
	1. `S+0+0` - [[Star]] at `[0,0]`, when possible shortens to `S00`,
	   `S11`
		1. [[Star]] could get negative coordinates: `S-1-1` is at
		   `[-1,-1]`
	2. `S00u1` - [[Unit]] [[Slot]] 1 at S00, [[Slot]]s count from 1
	3. `S-1-1s2` - [[Structure]] [[Slot]] 2 at [[Star]] at `[-1,-1]`
	4. `S00w` - [[World slot]] at S00
	5. `S00o3` - [[Sector]] at 3 o'clock of S00
		1. A shared [[Tile]] has two names: `S00o3` is `S01o10`; a
		   play names it from its [[Source]], `Explore: S21o1` from
		   S21, not `S12o8`, a [[Tile]] beside no [[Source]] by either
		   name
		2. A revealed [[Tile]] with its [[Type]], the [[Range]] its
		   [[Length]] takes and its [[Deposit]]: `S11o1=Void1r`,
		   `S00o3=Belt2r+2g`
		3. A plain [[Sector]] is just `Space2r`, the others by name:
		   `Nebula3r+1e`, a [[Quasar]] with what it does,
		   `Quasar1r+g->e`; a [[BlackHole|Black hole]] has no
		   [[Length]]: `BlackHole`; the older `Space+2r` reads too
		4. A [[Sector]] with a [[Plus]] of [[Power]]: `Space1r+1p`,
		   `Void2r+1m`
		5. A **Weak** face, see [[Sector#9]], by what it shows, the
		   **Strong** face's [[Plus]] spent in brackets:
		   `Space1r(+2g)`, `Void2r(+1e)`, `Space1r(+1p)`; a dark
		   [[Quasar]] what it did, `BlackHole(g->e)`, a collapsed
		   [[HyperPass|Hyper pass]] `Pulsar1r`
		6. A [[Tile]] in the list of the [[SpaceBag]]: its copies, its
		   **Strong** face, `/`, its **Weak** face, then `<<` and its
		   [[Price]] as the [[Cost]] of the [[Explore]]:
		   `3× Belt2r+2g / Space1r(+2g) << 4×Explore`
	6. `@s1` - at [[Structure]] [[Slot]]-1
	7. `@u1` - at [[Unit]] [[Slot]]-1
	8. `@w` - at the [[World slot]]
4. Players:
	1. Each player chooses a mark before the start and keeps it the
	   whole game: one letter, two or more when needed: `A` for Ann,
	   `B` for Bob
	2. The marks differ from each other and from `G`, the [[Galaxy]]:
	   Gina and Greg can be `Gi` and `Gr`, or `I` and `R`
	3. The game header names each mark: `Player A: Ann, ...`
5. Other:
	1. [[Home]] piles are words: `Hand`, `Reserve`, `Discard`,
	   `History`
		1. A pile of a row adds its number: `Fac2`, `Lab1`
		2. A pile of another player adds the player and a dot:
		   `B.Hand`
	2. The [[Galaxy]]'s piles are words: `GalaxyReserve`,
	   `GalaxyDiscard`, `GalaxyScrap`; games played before it write
	   `WorldDeck`, `WorldDiscard`, `AncientDeck`, `AncientDiscard`
	3. `S1c:1c` - [[Ship]]-1c gives 1c: the `:` of a [[Card]] takes no
	   space, the `:` of a label takes one: `Total: 6m`,
	   `Explore: S00o3`
	4. `a << b` - a required b
	5. `a -> b` - a moved to b
	6. `a => b` - a turned into b
	7. A list of [[Card]]s is joined by `,` without blanks: `S2s,S3m`
	8. `->` and `=>` take blanks in the outcome of a play, none in a
	   [[Deplete]] list: `S2s,S3m -> Discard`, `S2s,S3m->Discard`
	9. `3+1` - a [[Star]]'s [[Unit]] and [[Structure]] [[Slot]]s, its
	   split
	10. `2g@S21` - [[Goods]] in a [[Star]]
	11. `?s` - an amount nobody knows yet
	12. `27-20` - a score
	13. Text in parentheses is a comment: `(Social part)`

## Cards

1. Full [[Card]] name: [[Card]] [[Type]], then the [[End]] that is up,
   then the other [[End]]; an [[End]] is its [[Level]] and its
   [[Class]] letter: `C1s/2s` is a [[Depleted]] [[Colony]]-2s/1s
2. A [[Card]] is written short, its upper [[End]]: `S2m`, `C1s`; the
   normal form, both [[End]]s, only when the short form names another
   [[Card]]:
	1. A [[Card]] 1/0 owns its short form: `S1s` is [[Ship]]-1s/0p
	2. So [[Ship]]-2m/1s on its [[Weak]] [[End]] is `S1s/2m`; today
	   only `S1c`, `S1m`, `S1p` and `S1s` need it
	3. A [[Card]] 1/0 on its [[Weak]] [[End]] is `S0s`, no other
	   [[Card]] has [[Level]] 0
3. [[ExtraPrice]] follows the [[Level]] as printed, 0 too:
   `S2+1m/1+2s`, `S1+0m/0+1s`
4. A [[State]] follows the [[Card]] as a word: `Damaged`, `Hidden`:
   `B2p Damaged`, `S2m@S21u1 Damaged`, the [[End]] that is up shows
   the rest
5. A [[Card]] nobody knows yet is written by its [[Back]]:
   `Hidden Unit`, `Hidden Structure`
6. A [[Card]] of another player than the one of the line starts with
   its owner and a dot, as a pile does: `B.S1p@S01u2`,
   `B.Hidden Unit@S01u3`, `G.T1m@S12u1`
	1. A [[Card]] in or into a pile of its owner takes no mark, the
	   pile names the owner: `H2c@B.Hand`, `H2c->B.Discard`
	2. [[World]]s and [[Ancient]]s take no mark
7. A [[Card]] in [[Hand]] gives one [[End]], what it gives shows
   which: `S1s/2m@Hand:1s` is S2m/1s on its [[Weak]] [[End]]
8. A **spec** writes a whole [[Card]] in one line: its full name with
   the [[Strong]] [[End]] first, then `:` with a space and what each
   [[End]] gives, the [[End]]s apart by `/`, then `<<` and the
   [[Prerequisites]] apart by spaces:
	1. An [[End]] gives its [[PrimaryAbility]], then its
	   [[SecondaryAbility]] and its [[TertiaryAbility]], each after a
	   space; a combined [[Ability]] joins by `+`, `-` gives nothing,
	   a spent [[Ability]] in brackets gives nothing either:
	   `H4+1m/3+1p: 3m Disrupt Stealth / 3p Fix Upgrade`,
	   `W6+1m/5+1m: Disrupt / (Disrupt)`,
	   `HS6+0c/5+0c: PlusHero +1e / (PlusHero)`
	2. Copies come first: `3× W2+1m/1+1m: +1m / +1m`
	3. A **spec** defines a [[Card]], so its `:` takes a space like a
	   label: `S4+1m/3+2c: 2m Disrupt / 2c +1c << *2m *1c`
9. Forms:

Full                 |short | normal  | alternative
---------------------|------|---------|--------
[[Ship]]-1m/0s           |  S1m |  S1m/0s |  S1m0s
[[Ship]]-2m/1s           |  S2m |  S2m/1s |  S2m1s
[[Hero]]-2c/1p           |  H2c |  H2c/1p |  H2c1p
[[Base]]-2p/1p           |  B2p |  B2p/1p |  B2p1p
[[Colony]]-2s/1s         |  C2s |  C2s/1s |  C2s1s
[[World]]-2p/1p          |  W2p |  W2p/1p |  W2p1p
[[Hyperstructure]]-6c/5c | HS6c | HS6c/5c | HS6c5c

## Lines

1. A line starts with its number and the player: `5.2 A Explore: ...`
2. The number is the [[Turn]], a dot and the play: `5.2` is the second
   play of [[Turn]] 5, [[Turn]]s count through the whole game
	1. Every line has a play number, never a bare [[Turn]] `5`
	2. The plays count from 1 in the order they happen: [[Takeoff]]s,
	   [[Action]]s, [[Immediate]]s, table moves, then the phases
	   `Check`, `Discard`, `Draw`, `Restore`, each when it changes
	   something
	3. `.0` is the start of a [[Turn]]: `1.0 A starts`,
	   `5.0 B has no Star`
	4. A [[Combat round]] adds its number to the [[Attack]]'s:
	   `7.2.1`, see [[Combat]]
	5. An [[Immediate]] in a [[Combat]] takes the number of the
	   line it answers: `7.2.1 B Disrupt: ...`, the rival's discard
	   takes the number of the [[Disrupt]]:
	   `7.2.1 A Discard: S2m@Hand -> Discard`
3. A play is a record of one or more lines, from the most important:
	1. The play name as a label `Name:`, the outcome with where its
	   [[Card]]s go, then `<< requirements`
	2. Then the [[Participants]] with what they give and the total
	3. Then `Shown:` the [[Card]]s shown for the [[Prerequisites]],
	   each with the pair it meets:
	   `Shown: C2s@S21s1:*2s,S2p@Hand:*2p`, see
	   [[TechLevel|Tech level]]
	4. Then the [[Deplete]]s
	5. The lines after the first are indented and take no number; the
	   log shows the first line, the others unfold on a click
4. [[Participants]] at one place group in brackets, only when they are
   several: `Hand[S2s:Survey + S3m:3r]`, `S21[S2m@u1 + H2m@u2]`; a
   single one names its place: `S2c@S00u1`
5. A used [[Technology]] follows the play name after `with`, its
   [[Hub]] after `at`, and shows on the [[Card]] that gives it:
   `Explore with Survey:`, `Upgrade with Grow at Academy:`,
   `Create at Shipyard:`, `S2s:Survey`
6. A [[Boost]] follows what its [[Card]] gives: `+`, where it comes
   from, `e` for [[Energy]], `g` for [[Goods]] with their [[Star]],
   then the amount and what it boosts: `S1s@s1:1s1r+e1r`,
   `S2p@u1:2l+g2l@S21`; the total counts it in what it boosts:
   `S1m@Hand:1m+e1m = 2m`, a [[Star]] [[Ability]] too
	1. A [[Card]] doesn't write its `+1e`: it is a [[Deposit]], it
	   gives nothing to an [[Action]] it joins, see [[Plus#4]]
	2. A [[Combat]] [[Boost]] is written the same way: `+e1m`, `+e1d`
	3. [[Energy]] over the [[Hand]] size ends the outcome as lost, see
	   [[Energy#7]]: `+2e from W6s@S12w, 1e lost`
	4. A [[Sector]] beside the [[Source]] the player takes the
	   [[Power]] of adds to the [[Action]] as an amount at its
	   [[Tile]], a [[Pulsar]] to a [[Science]] one:
	   `S1s@[[Hand]]:1s + 1s@S21o3 = 2s`; a [[Sector]] not written
	   gives nothing, see [[Sector#8]]; a moving [[Card]] it
	   [[Deplete]]s is left out of the [[Move]]'s first line, the
	   [[Deplete]] line takes it, see [[Pulsar#2]]
7. What a [[Card]] gives is a list joined by `+`, a [[Plus]] brings
   its own: `C2c@S21w:Academy+2c`, `B2m@s1:Hijack+1m`; what a play
   requires and its total are lists apart by spaces; amounts join
   without a sign: `<< 3r2l`, `<< 5s *2s`
8. A [[Prerequisites]] pair is a [[Card]] pattern: `*2s` is any
   [[Card]] of [[Level]] 2 [[Science]], each pair is listed on its
   own: `<< 5s *2s`
9. Remote [[Support]] [[Group]]s: each [[Group]] is its [[Star]] in
   brackets with its own total, on its own line after `+`, a [[Hand]]
   [[Card]] in the [[Group]] it gives [[Range]] to:
   `+ S00[S1p@Hand:1r + C2m@s4:2m] = 1r2m`
10. An [[Immediate]] shows where its [[Card]] goes:
    `Disrupt: S4m@Hand -> Discard`, a [[World]] turns:
    `Disrupt: W6m@S12w => W5m`; the [[DeckBuilding|Draw]] [[Plus]]
    names the drawn [[Card]]s on its next line, as the `Draw` phase
    does: `Draw: W6c@S12w => W5c`, then `Drawn: S2m`, `Drawn: 1 Unit`
    as a rival sees it
11. A table move, [[Card]]s moved by hand for what the engine doesn't
    do, is a play of its own: `5.2 A Table: S1s@Hand -> Discard`
12. A [[Move]] to another [[Star]] and an [[Extract]] from a
    [[Sector]] write the route of the moving [[Group]] after its
    outcome, `via` and the [[Tile]]s between its ends, see
    [[Distance]]: `S2m@S21u1 -> S2m@S12u1 via S21o1`,
    `+1e from S21o1 via S21o1`
	1. The route is the player's: the shortest one through the
	   [[Tile]]s picked, by default the harmless one in [[Range]],
	   off the [[Pulsar]]s, then off the wormhole of the
	   [[HyperPass|Hyper passes]]
	2. A line without `via` reads as that default route

## Examples

[[Takeoff]]:
```text
1.1 A Takeoff: S2m -> S21u1
```

[[Takeoff]] with [[Energy]] carried into [[Goods]], the [[Goods]]
there [[Boost]] the [[Capacity]]:
```text
1.2 A Takeoff: S2p:2l+g1l@S21 -> S21u1, 3e -> S21
```

[[Move]] a [[Colony]] as [[Cargo]]:
```text
2.1 A Move: S00[C1c@s2 + S2c@u1] -> S01[C1c@s1 + S2c@u1] via S00o3 << 3r2l
    S1m@Hand:1r + S2c@S00u1:2r2l = 3r2l; S1m->Discard
```

[[Move]] a [[World]] out of the [[World slot]] in its own [[Star]], as
[[Cargo]] with [[Range]] 1; `@w` names the [[World slot]] as the
place it goes to, see [[Star#4]]:
```text
2.2 A Move: S12[S4s@u1 + W2p@w] -> S12[S4s@u1 + W2p@s1] << 1r3l
    S1c@Hand:1c + S4s@S12u1:4r4l2s = 4r4l1c2s; S1c->Discard
```

[[Move]] [[Goods]] as [[Cargo]]: the [[Goods]] of the [[Source]] go
to the [[Destination]], see [[Goods#3]]:
```text
2.3 A Move: S2m@S21u1 -> S2m@S12u1 via S21o2, 2g@S21 -> S12 << 2r2l
    S1c@Hand:1c + S2m@S21u1:Retreat+2r1m = 2r1m1c; S1c->Discard
```

[[Move]] [[Goods]] past a [[Quasar]]: they turn into [[Energy]] in
[[Hand]], none arrive; the route goes by it:
```text
2.4 A Move: S2m@S21u1 -> S2m@S12u1 via S21o1, 2g@S21 -> S21o1 => 2e << 2r2l
    S1c@Hand:1c + S2m@S21u1:Retreat+2r1m = 2r1m1c; S1c->Discard
```

[[Explore]] [[Sector]]:
```text
3.1 A Explore with Survey: S00o3 => Space2r << 2r2s
    Hand[S2s:Survey + S3m:3r] + C2s@S00s1:2s+e1s = 3r3s
    S2s,S3m->Discard, C2s=>C1s
```

[[Explore]] of a [[Wild]] [[Star]]: the [[World]] with the [[End]]
chosen up, the [[Card]]s drawn before it on the `World` line; in a
[[GalaxyDuel|Galaxy Duel]] the [[Card]]s it wakes, each placed by the
rival on a line of its own:
```text
3.2 A Explore: S12 => W2c@S12w << 2r3m
    Hand[H2m:Explore + S1m:1m] + S2m@S21u1:Retreat+2r1m+e1m = 2r3m
    World: A6m->GalaxyDiscard, W2c
    Galaxy: draws 2
    H2m,S1m,S2m->Discard
3.3 B Galaxy: A2m -> S12u1
3.4 B Galaxy: E2c -> GalaxyDiscard
```

1. The [[World]] stands `W1c@S12w` when its [[Weak]] [[End]] is chosen
2. A stop writes `Explore: S12 => none, W2c->GalaxyDiscard`, none met
   `Explore: S12 => none` with the line
   `World: W6s->GalaxyDiscard, none met`; a [[Contact]] writes the
   same under its own name

[[Research]], the [[Colony]] [[Boost]]s it with [[Energy]] from
[[Hand]], a participant is shown too:
```text
4.1 A Research at Academy: H4s@Lab1 -> Fac2 << 5s *2s *1m
    S2s@Hand:1s + S21[C2s@s1:2s+e2s + C2c@w:Academy+2c] = 2c5s
    Shown: C2s@S21s1:*2s,S1m@Hand:*1m
    S2s->Discard, C2s=>C1s, C2c=>C1c
```

[[Upgrade]]:
```text
5.1 A Upgrade with Grow at Academy: C2m@S21s2 => C3m << 2c
    H1c@Hand:Grow + C2c@S21w:Academy+2c = 2c
    H1c->Discard, C2c=>C1c, C2m->Fac3
```

[[Upgrade]] of a [[World]] into an own [[Colony]] one [[Level]] up, in
another [[Star]], the [[World]] goes to the [[GalaxyScrap]]:
```text
5.2 A Upgrade with Grow at Academy: W2c@S12w => C3c, W2c->GalaxyScrap << 2r2c
    Hand[H1c:Grow + S2m:2r] + C2c@S21w:Academy+2c = 2r2c; H1c,S2m->Discard, C2c=>C1c
```

[[Settle]], the [[Ship]] goes to a [[Factory]] pile:
```text
6.1 A Create with Settle: B2c@Fac2 -> S01s1 << 3p
    S1p@Hand:1p + S4p@S01u1:2p+Settle = 3p; S1p->Discard, S4p->Fac1
```

[[Manage]], the [[Ship]]-2m/1s turns to its [[Weak]] [[End]]:
```text
7.1 A Manage: S2m@S00u1 => S1s/2m << 1m
    S1m@Hand:1m = 1m; S1m->Discard
```

[[Manage]] restores a [[Sector]] on its **Weak** face, a [[Belt]]
taken from, see [[Sector#12]]:
```text
7.2 A Manage: S21o1 Space1r(+2g) => Belt2r+2g << 1p
    S1p@Hand:1p = 1p; S1p->Discard
```

An [[Action]] that used a [[Sector]] flips it after its outcome, the
**Strong** face, `=>`, the **Weak** one, see [[Sector#10]]:
```text
7.3 A Extract: +2g@S21 from S21o1, S21o1 Belt2r+2g => Space1r(+2g) << 2r2p
```

[[Manage]], a swap of two [[Structure]]s, the [[Starter]] is a
[[Ship]] 1/0 on its [[Science]] [[End]] of [[Level]] 0:
```text
8.1 A Manage: S00[C4m@s2 + C2p@s4] -> S00[C4m@s4 + C2p@s2] << 2s
    S0s@Hand:0s + C2s@S00s1:2s = 2s; S0s->Discard, C2s=>C1s
```

[[Research]] between [[Laboratory]] piles:
```text
9.1 A Research at Shipyard: S4p@Lab1 -> Lab3 << 1s
    S1s@Hand:1s + B2p@S00s5:Shipyard+1p = 1p1s; S1s->Discard, B2p=>B1p
```

Several [[Card]]s in one [[Research]], in order, each at its pile as
the moves before left it: a pile move brings a [[Card]] to the top
for the [[Factory]]:
```text
9.2 A Research at Shipyard: S2m@Lab1 -> Lab2, B2m@Lab1 -> Fac2 << 4s
    Hand[S1s:1s + S2s:1s] + H2s@S21u1:2s = 4s; S1s,S2s,H2s->Discard
```

[[Create]] an [[Actor]], it goes to the [[Discard]]:
```text
10.1 A Create at Shipyard: S4m@Fac1 -> Discard << 5p
     H2p@Hand:2p + S21[B2p@s5:Shipyard+1p + S2p@u2:1p+e1p] = 5p
     H2p,S2p->Discard, B2p=>B1p
```

[[Upgrade]] in another [[Star]], the [[Hub]] in the [[Source]]:
```text
11.1 A Upgrade with Grow at Academy: C2m@S01s1 => C3m << 2r2c
     Hand[S1c:1r + S1p:1r] + C2c@S00w:Academy+2c + H1c@S01u3:2c+Grow
     = 2r4c; S1c,S1p,H1c->Discard, C2c=>C1c, C2m->Fac3
```

[[Recover]] of a rival wreck, it becomes the player's:
```text
12.1 A Recover: B.B2c@S21s2 Damaged => B2c << 2p
     Hand[H2p:Recover + S1p:1p + S2p:1p] = 2p; H2p,S1p,S2p->Discard
```

[[Extract]] from a [[World]] with an [[Energy]] [[Deposit]]:
```text
13.1 A Extract: +1e from W6s@S12w << 1p
     Hand[S2p:Extract + S1p:1p] = 1p; S2p,S1p->Discard
```

[[Extract]] from a [[World]] with a [[Goods]] [[Deposit]], the
[[Goods]] go to the [[Source]]:
```text
13.2 A Extract: +1g@S12 from W4c@S12w << 1p
     Hand[S2p:Extract + S1p:1p] = 1p; S2p,S1p->Discard
```

[[Extract]] from a [[Belt]], a route through it on to a [[Star]], the
[[Goods]] go there, see [[Extract#3]]; from a [[Nebula]] an arrow
tells the [[Star]] the route ends at, `+1e from S21o1 -> S12`, none
the [[Source]]; `via` the route, the [[Sector]] on it:
```text
13.3 A Extract: +1g@S12 from S21o1 via S21o1 << 2r1p
     Hand[S2p:Extract + S1p:1p + S2m:2r] = 2r1p; S2p,S1p,S2m->Discard
```

[[Recycle]] of a [[Tool]], its [[Level]] turns into [[Goods]] in its
[[Star]], the [[Tool]] goes to a [[Factory]] pile:
```text
14.1 A Recycle: T1m@S00u1 => 1g@S00, T1m->Fac1 << 1s
     Hand[H2s:Recycle + S1s:1s] = 1s; H2s,S1s->Discard
```

[[Landing]] of own [[Unit]]s, they go to the [[Discard]]:
```text
15.1 A Landing: S2m@S21u1,T1m@S21u2 -> Discard
     S1s@Hand:1s = 1s; S1s->Discard
```

[[Landing]] with [[Teleport]] of the [[World]] in its [[Star]]: the
[[Unit]] goes into a free [[Slot]] of a [[Star]] active for the
player, or `-> Hand`, `-> Reserve`; the others go to the [[Discard]]:
```text
15.2 A Landing with Teleport: S1m@S12u2 -> S21u3
     S1c@Hand:1c + W6p@S12w:Teleport = 1c; S1c->Discard, W6p=>W5p
```

The [[Technology]] plays of the [[Deck]], each by its page:
```text
16.1 A Research with Invent at Shipyard: S4m@Lab1 -> Fac1 << 5s
16.2 A Create at Academy: HS6c@Fac1 -> S21 << 6c
16.3 A Create at Shipyard: HS6c@Fac1 -> S21s1 << 5p
16.4 A Move with Jump: S5s@S21u1 -> S5s@S12u1 via S12o7, S12o7 => Space1r
16.5 A Explore with Recon: B.C2c@S00w => Hand[B.S2c] << 2r3m
16.6 A Barrier: S21o1 Space1r => Hidden << 1s
16.7 A Defection: B.H4m@S12u1 Damaged -> B.Fac1, H4m@Lab2 -> Discard << 2r4m
16.8 A Contact: S12 => W2m@S12w << 2r3c
16.9 A PlusPile: B6s@S21s1 -> Lab6
```

1. A [[Hyperstructure]] is built by two [[Create]]s: the [[Social]]
   one names its [[Star]] only, the [[Card]] stays in its
   [[Factory]] pile, the [[Industrial]] one puts it into its [[Slot]]
2. A [[Contact]] that stops writes `Contact: S12 => none,
   W2m->GalaxyDiscard`, the `World` line after the [[Participants]]
3. An [[Intercept]] after the [[Action]] that brought the rival
   [[Card]]s in: `Intercept: S12[S4m@u2]`, then a [[Combat]] where
   its player attacks, or `Intercept: none`
4. An [[Immediate]] the rival answers: `Counterintelligence:
   H8s@Hand -> Discard` cancels it, `Counterintelligence: none` lets
   it be

## Combat

1. An [[Attack]] names the direct [[Participants]] of both sides, in
   brackets when several share a [[Star]]:
   `Attack: S2m@S00u1 -> B.S1p@S01u2`; its outcome comes after the
   [[Combat]]; one a [[Technology]] gives names it: `Attack with
   Siege:`, `Attack with Raid on Structures:`, `Attack with
   Decapitation:`; a won [[Raid]] writes `Raid: 2g@S12 -> S21` after
   the moves, [[Boarding]] its copy taken, `Boarding: S4p@Lab3 ->
   Discard`, in the `Outcome`
2. Then a line per addition or pass, in [[Combat]] order, numbered by
   its [[Combat round]]: `7.2.1 B adds: S4m@Hand:2d`,
   `7.2.1 A passes`
3. A [[Card]] from [[Hand]] joins face up; only a [[Hidden]] [[Card]]
   on the [[Field]] joins [[Hidden]], see [[Stealth]]:
   `adds: Hidden Unit@S01u3`
4. The winner's choices take a line each, numbered as the result,
   before it, `none` for no [[Card]]: `damages: S1m,H2m`, its own
   [[Card]]s of **Combat power** at least its loss, see
   [[Combat#9.2]]; `destroys: B.S2m`, the loser's [[Card]]s in a
   **Rout** or to make room, see [[Combat#10]], [[Combat#12]]
5. The result takes the next number, the player is the [[Attacker]]:
   `Reveal` the [[Hidden]] [[Card]]s, the `Total` of both sides, the
   winner, the **Advantage** and a `Rout`
6. Then `Outcome`, as for any play: [[Damaged]] [[Card]]s, a
   [[Supporter]] from [[Hand]] `Damaged -> S01u3` into the target,
   Destroyed ones, moves into the [[Destination]], [[Deplete]]
7. The [[Galaxy]]'s [[Card]]s take the mark `G.`, a [[World]] none:
   `-> S12[G.A2m@u1 + W2c@w]`
	1. Named alone they tell the [[Defender]] where a rival has
	   [[Card]]s too, see [[Combat#2.2]]
	2. An [[Attack]] on a **Stronghold** waits for the [[Card]] it
	   wakes: `Galaxy: A2m -> S12u2` comes first, see
	   [[GalaxyDuel#3.3]]
	3. The **Galaxy** passes, so a line of the [[Attacker]] is a whole
	   [[Combat round]]
8. Example, A's lines, B's [[Card]]s take the mark `B.`: B's
   [[Hand]] [[Card]] defends with its `+2m`, the [[Production]]
   [[Ship]] with 1, see [[Defense]]; A wins 4 to 3, loses 3 − 1 and
   Damages its `H2m`, B's [[Card]] from [[Hand]] goes [[Damaged]]
   into the target

```text
7.2 A Attack: S00[S1m@u1 + H2m@u2] -> B.S1p@S01u2 << 2r
    S2m@Hand:1m + S00[S1m@u1:1r1m + H2m@u2:2r2m] = 3r4m
7.2.1 B adds: S4m@Hand:2d
7.2.1 A passes
7.2.2 B passes
7.2.2 A passes
7.2.3 A damages: H2m
7.2.3 A Total: 4m against 3d, A wins, Advantage 1
      Outcome: B.S1p,H2m Damaged, B.S4m Damaged -> S01u3
      S1m -> S01u1; S2m->Discard
```

9. Example against the [[Galaxy]], a **Stronghold**, a **Rout**:

```text
9.3 B Galaxy: A2m -> GalaxyDiscard
9.4 A Attack: S00[H1m@u3 + S1s@u4] -> S01[G.A2m@u1] << 2r
    Hand[S2m:1m+e1m + S1m:1m+e1m] + S00[H1m@u3:1r2m + S1s@u4:1r] = 2r6m
9.4.1 A passes
9.4.2 A Total: 6m against 2d, A wins, Advantage 4, Rout
      Outcome: G.A2m Damaged
      H1m -> S01u2, S1s -> S01u3; S2m,S1m->Discard
```

## Game

1. A game record starts with a header, one item per line: `Game`,
   the [[Scenario]], then each `Player` with its letter, name,
   [[Faction]] and home [[Star]]: `Player A: Ann, Human, home S00`
	1. `Stars:` the [[Star]]s with their kind and split, as known at
	   the end
	2. `Setup A:` the [[Structure]]s each player starts with
2. A [[Turn]] starts with `.0` and the player's [[Energy]]:
   `5.0 A Energy: 2`
	1. [[Turn]] 1 starts with each player's [[Opening]], then
	   `1.0 A starts`: `1.0 A Opening: Warp Wake`, its lines the
	   [[Card]]s each pile takes, bottom first, as they are laid:
	   `H2m,H2p -> Reserve`, `H2s,C2s -> Fac1`
3. Then the plays, then the phases, each a play with its number when
   it changes something:
	1. `Check: Singularity: HS8c@S00s4,HS8p@S01s1,H8s@S00u2,S8m@Hand`,
	   see [[Singularity]], `Check: Galactic Diaspora`, then
	   `Twilight: B makes one last Turn`, see [[Goal]]; `Check: B has
	   no leader and is over`
	2. `Discard: S2s,T1m -> Discard`: the [[Hand]] [[Card]]s not used
	3. `Draw: S1p,S2m,T1c,T1s,S1s` as the player and the full record
	   see it, `Draw: 5 Units` as a rival sees it;
	   `Draw with Shuffle:` when the [[Reserve]] ran out, see
	   [[DeckBuilding]]
	4. `Restore: B1p@S21s5 => B2p`: the restored [[Structure]]s
	5. After the last [[Turn]] of [[Twilight]]: `Achievements: A
	   Singularity; B none`, on a tie `Victory points: A 12, B 9`, see
	   [[VictoryPoints]]
4. A player with no [[Star]] falls: `5.0 B has no Star`, see
   [[PaxGalactica|Pax Galactica]]; the played games still write the
   old `5.0 B can not make a move`
5. A pass has no play of its own: the phases follow `.0`,
   `6.1 A Discard: S2s,T1m,S1p -> Discard`, see [[Turn]]
6. The record ends with the result, a play of its own:
   `12.4 A Result: A wins by Military`, `40.5 B Result: A wins by
   Achievements`, `41.5 A Result: draw by Victory points`,
   `12.4 B Result: B concedes, A wins`
7. A comment names the ruling it follows: `# RG1-5: ...`; the header
   lines take no number, every line after them does or is a comment
8. Example:

```text
Game: First duel
Player A: Ann, Human, home S00
Player B: Bob, Alien, home S21

5.0 A Energy: 1
5.1 A Takeoff: S2m -> S00u2
5.2 A Explore with Survey: S00o3 => Space2r << 2r2s
    Hand[S2s:Survey + S3m:3r] + C2s@S00s1:2s+e1s = 3r3s
    S2s,S3m->Discard, C2s=>C1s
5.3 A Discard: S1c -> Discard
5.4 A Draw with Shuffle: S1p,S2m,T1c,T1s,S1s
5.5 A Restore: C1s@S00s1 => C2s
```

## Reading

1. One engine library writes and reads **Notation**: the log, the bot
   text, the client labels and the checks of the records use it
2. A line it writes reads back to the same thing, the tests check the
   round trip
3. A move written in **Notation** is a move of the game: the bot and a
   text client write `Takeoff: S2m -> S21u1`
	1. A [[Card]] is named by what it is and where it lies, two `S2m`
	   in [[Hand]] are the same choice
	2. A move is the first line of its play with its [[Participants]]
	   line, what each gives shows the [[End]] chosen:
	   `S1s/2m@Hand:1s`
	3. The `Shown:` and the [[Deplete]] lines follow from them, the
	   engine writes them: it shows the [[Card]]s the rivals know
	   first
	4. A [[Combat]] move is a line of its round: `adds: S2m@Hand:2d`,
	   `passes`, `retreats`; the winner's choices `damages: S2m`,
	   `destroys: none`; the engine moves the attacking [[Unit]]s into
	   the free [[Slot]]s of the [[Destination]] and writes the
	   `Total`
	5. Where a play leaves a [[Star]] open, the source of an
	   [[Explore]] or the [[Hub]] of a [[Research]], the first
	   [[Star]] that works is taken, the one a [[Sector]] is named
	   from first: `S21` of `Explore: S21o1`
	6. A [[Card]] of the first line of a [[Move]] that gives nothing
	   is [[Cargo]]
	7. `Explore: B.Hidden Unit@S12u1 => ?` reveals the [[Card]],
	   without `=> ?` the explorer only looks at it
	8. `Explore: S12o3 => Space2r` lays that [[Tile]] of the 2 drawn,
	   see [[SpaceBag#3]], `=> none` lays none and fails; without the
	   [[Tile]] the game waits for the explorer to pick one
	9. [[Move]]s that are no play: `End`, `Restore: B1p@S21s5` ends
	   the [[Turn]] restoring that [[Structure]], `Undo`, `Redo`,
	   `Concede`
4. Every line in `games/` and every example here must read; the old
   games are not replayed, they were played on older rules: their
   `+2e` after what a [[Card]] gives is a [[Boost]] from [[Energy]]
5. A client label names a [[Card]] in **Notation**, a tooltip may add
   the full name `Ship-2m/1s`

## Pseudographics

Symbols for diagrams in the docs:

```py
┌──┬──┐╔══╦══╗╓────╥────╖╒════╤════╕
│╴╶│╵╷│║ Ǝ║E ║║█▓▒░║█ ▐▌║│    │    │
├──┼──┤╠══╬══╣╟────╫────╢╞════╪════╡
│  │ɔc│║ww║mm║║▄▄▄ ║ ▀▀▀║│    │    │
└──┴──┘╚══╩══╝╙────╨────╜╘════╧════╛
╭──┬──╮┏━━┳━━┓
│╭╮│╳ │┃●○┃  ┃
├──┼──┤┣━━╋━━┫
│╰╯│╱╲│┃  ┃  ┃
╰──┴──╯┗━━┻━━┛
```
