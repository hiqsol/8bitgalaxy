---
status: issues
scope: core
aliases: [InterStellar Space, Length]
tags: [topic/movement]
---

1. **Sector** is a [[Field]] [[Tile]], see [[Component]]
2. **Sector** represents a stretch of **Interstellar Space** and
   separates [[Star]]s from each other
3. Each [[Star]] side has 2 **Sectors**, so a [[Star]] has 12,
   named by o'clock bearing:
	1. 1-2 upper right side, 3-4 right, 5-6 lower right, 7-8 lower
	   left, 9-10 left, 11-12 upper left
	2. A **Sector** on a side shared by two [[Star]]s belongs to both:
	   1↔8, 2↔7, 3↔10, 4↔9, 5↔12, 6↔11
	3. Each **Sector** is separate: explored and passed on its own, so
	   two [[Star]]s are linked by 2 routes
	4. **Sectors** connect where they touch, along an edge or at a
	   corner point: a **Sector** connects to the [[Star]]s it
	   borders, to the other **Sector** of its side and to the
	   **Sectors** meeting at its corners
4. A **Sector** is [[Hidden]] until its [[Tile]] is laid:
	1. At the beginning of the game only the [[Tile]]s the
	   [[Scenario]] places lie on the [[Field]]
	2. The other **Sector** [[Tile]]s are in the [[Space bag]]
	3. Revealing a [[Hidden]] **Sector** lays a [[Tile]] drawn at
	   random from the **Space bag**, the [[Scenario]] sets how
	4. A revealed **Sector** wakes the [[Galaxy]], see [[Galaxy#5]]
5. [[Card]]s can't stop in a **Sector**, and a route can't pass a
   [[Hidden]] one, see [[Distance]]
6. **Sectors** have multiple [[Property|Properties]]:
	1. [[Price]] - printed on both faces, the same, at least 1
	2. **Type**
	3. **Length** - 1 to 8, the **Sector**'s [[Level]], independent of
	   [[Type]]
	4. [[Ability]] - given by its [[Type]], e.g. a [[Deposit]]
7. [[Type]]s of **Sector**:
	1. Plain, a **Strong** face with a [[Plus]] of [[Power]], a
	   **Weak** one with none
	2. [[Belt]]
	3. [[Nebula]]
	4. [[Quasar]]
	5. [[Pulsar]]
	6. [[HyperPass|Hyper pass]]
	7. [[Void]]
	8. [[BlackHole|Black hole]]
	9. [[Supernova]]
	10. [[Relic]]
8. A **Sector** with a [[Plus]] of [[Power]], plain or a [[Void]],
   `Space1r+1p`, `Void1r+1m`: an [[Action]] of that [[Class]] started
   in a [[Star]] bordering it gets that [[Power]], see [[Plus]]:
	1. The player picks the **Sectors** that give, any number of
	   those bordering the [[Star]], each its own [[Power]]
	2. A **Sector** not picked gives nothing and keeps its
	   **Strong** face
9. A **Sector** [[Tile]] has two faces, see [[Side]]:
	1. **Strong** - the [[Front]], laid by the [[Explore]]
	2. **Weak** - the [[Back]], what is left once the **Strong** face
	   is used: its [[Length]] hollow, as a [[Card]]'s **Weak**
	   [[End]] its [[Level]], its spent [[Plus]] grey, giving
	   nothing; `Space1r(+2g)` in the [[Notation]]
	3. The two faces of every [[Tile]] differ, the [[SpaceBag]] lists
	   them: a [[Type]], a [[Plus]] or a [[Length]], see
	   [[SpaceBag#4]]
10. A revealed **Sector** flips to its **Weak** face after the
    [[Action]] that used its **Strong** face, as the [[Participants]]
    [[Deplete]]; a **Weak** face stays as it is
11. The faces, **Strong** to **Weak**, the [[Length]] the same unless
    said:
	1. [[Belt]] to plain 1 shorter, `Belt2r+2g` to `Space1r(+2g)`: an
	   [[Extract]] took its [[Goods]], the rocks are cleared
	2. [[Nebula]] to [[Void]] 1 shorter, `Nebula3r+1e` to
	   `Void2r(+1e)`: an [[Extract]] took its [[Energy]], the gas
	   thinned
	3. [[Quasar]] to [[BlackHole|Black hole]], `Quasar2r+g->e` to
	   `BlackHole(g->e)`, no [[Length]]: a [[Move]] turned [[Goods]]
	   into [[Energy]] there
	4. [[Pulsar]] to plain, `Pulsar1r` to `Space1r`: its beam
	   [[Deplete]]d a [[Card]], or it gave its [[Science power]]
	5. [[HyperPass|Hyper pass]] to [[Pulsar]], `HyperPass1r` to
	   `Pulsar1r`: a [[Move]] went through the wormhole
	6. A [[Plus]] of [[Power]] to none, `Space1r+1p` to
	   `Space1r(+1p)`, `Void2r+1m` to `Void2r(+1m)`: an [[Action]]
	   took the [[Power]]
12. [[Manage]] restores the **Strong** face, of [[Production]],
    [[Culture]] or [[Science]], never [[Military]]

#### Notes

1. A [[Hidden]] **Sector** is unknown: its **Length**, [[Type]] and
   [[Price]] are found together, when its [[Tile]] is laid
2. **Length** goes up to 8, like [[Level]] and [[Range]]: long
   **Sectors** are rare, as high [[Level]]s in the [[Deck]]
3. Routes go around a [[Star]] through **Sectors** alone: passing a
   [[Star]] costs its [[Level]], going around costs the **Sectors**
4. A **Sector** [[Tile]] is a pressboard piece, the [[Space bag]]
   holds the ones not laid
5. A more useful **Sector** costs more to [[Explore]]: a shorter one,
   a [[Deposit]], see [[SpaceBag]]
6. No [[Class]]: a **Sector** is valued by its **Length** and its
   [[Type]] alone; any [[Class]] but [[Military]] restores it:
   soldiers spend the [[Field]], the others mend it
7. The two faces as a [[Card]]'s two [[End]]s: a used **Sector** is
   spent as a [[Depleted]] [[Structure]], [[Manage]] restores it as
   a [[Restore]]; a **Sector** [[Deposit]] gives in bursts, a
   [[World]]'s steadily, see [[Deposit#5]]
8. A **Weak** face is not always worse for everyone: a quiet
   [[Pulsar]] lets fleets pass, a dark [[Quasar]] stops them, a
   collapsed [[HyperPass|Hyper pass]] beams at the one who follows
