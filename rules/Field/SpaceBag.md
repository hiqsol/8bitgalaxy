---
status: draft
scope: duel
aliases: [Space bag, Tile deck]
tags: [topic/movement]
---

1. The **Space bag** holds the [[Sector]] [[Tile]]s not laid, see
   [[Sector#4]]
2. In the [[Duel]] it holds 52 [[Tile]]s, one for each [[Hidden]]
   [[Sector]]: the 60 of the list below but the 8 laid at the start,
   see 7, and 4 [[Relic]] [[Tile]]s, never laid, 2 of [[Price]] 2
   and 2 of [[Price]] 4; a line is a [[Tile]]
   in the [[Notation]]: its copies, its **Strong** face, `/`, its
   **Weak** face, then `<<` and its [[Price]], the [[Cost]] of the
   [[Explore]] that lays it:
   `2× Space1r+1p / Space1r(+1p) << 3×Explore`
3. Revealing a [[Hidden]] [[Sector]] draws 2 [[Tile]]s from the
   **Space bag**, the last one if only one is left: the player picks
   one to lay, its [[Price]] is the [[Cost]] of the [[Explore]], the
   other goes back into the bag; a failed [[Explore]] lays none, both
   go back
4. Every [[Tile]] has two faces that differ, see [[Sector#9]]: the
   **Weak** one is what is left once the **Strong** one is used:
	1. The **Strong** face's [[Plus]] spent, printed grey; a
	   [[Quasar]] goes dark to a [[BlackHole|Black hole]], what it
	   did spent, `BlackHole(g->e)`, a
	   [[Pulsar]] quiet to a plain [[Sector]], a
	   [[HyperPass|Hyper pass]] collapses to a [[Pulsar]]
	2. The [[Length]] the same, but where the **Strong** face holds
	   matter in the way: a [[Belt]]'s rocks, a [[Nebula]]'s gas;
	   taken, the **Weak** face is 1 shorter, 1 at least
5. The [[Price]] is printed on both faces, the same: the route the
   [[Tile]] gives and one use of its **Strong** face, see Balancing:
	1. Route: by the shorter face a [[Card]] passes without
	   [[Navigation]], [[Length]] 1 is 3, 2 is 2, longer 1; a
	   [[Tile]] with no such face, a [[Void]] or a [[Nebula]],
	   [[Length]] 1 is 2, longer 1
	2. Use: a [[Goods]] [[Deposit]] 1, an [[Energy]] [[Deposit]] 1
	   for each [[Energy]], a [[Quasar]] 1, a [[HyperPass|Hyper
	   pass]] 2; a [[Plus]] of [[Power]] nothing, a [[Pulsar]] nothing
	3. A [[Price]] is at least 1: an [[Explore]] takes 1 [[Power]]
	   anyway
6. The **Weak** face prints the same [[Price]]: a [[Barrier]] costs
   it whichever face is up; a [[Manage]] restores the **Strong** face
   for 1 [[Power]], see [[Manage#4]]
7. The [[Duel]] lays the 8 `Nebula1r+1e` [[Tile]]s at the start, on
   their **Weak** face, [[Void]]s, see [[Duel#6.1]]: the bag holds
   the rest; a [[Barrier]] may put one into the bag later

```text
2× Space1r+1m    / Space1r(+1m)    << 3×Explore
2× Space1r+1c    / Space1r(+1c)    << 3×Explore
2× Space1r+1p    / Space1r(+1p)    << 3×Explore
2× Space1r+1s    / Space1r(+1s)    << 3×Explore
2× Space2r+1m    / Space2r(+1m)    << 2×Explore
2× Space2r+1c    / Space2r(+1c)    << 2×Explore
2× Space2r+1p    / Space2r(+1p)    << 2×Explore
1× Space2r+1s    / Space2r(+1s)    << 2×Explore
1× Space3r+1m    / Space3r(+1m)    << 1×Explore
1× Space3r+1c    / Space3r(+1c)    << 1×Explore
1× Space3r+1p    / Space3r(+1p)    << 1×Explore
1× Space3r+1s    / Space3r(+1s)    << 1×Explore

4× Belt1r+1g     / Space1r(+1g)    << 4×Explore
3× Belt2r+2g     / Space1r(+2g)    << 4×Explore
2× Belt3r+2g     / Space2r(+2g)    << 3×Explore
1× Belt4r+2g     / Space3r(+2g)    << 2×Explore

2× Quasar1r+g->e / BlackHole(g->e) << 4×Explore
1× Quasar2r+g->e / BlackHole(g->e) << 3×Explore
1× Quasar3r+g->e / BlackHole(g->e) << 2×Explore
1× Quasar4r+g->e / BlackHole(g->e) << 2×Explore

2× Pulsar1r      / Space1r         << 3×Explore
1× Pulsar2r      / Space2r         << 2×Explore
1× Pulsar3r      / Space3r         << 1×Explore
1× Pulsar4r      / Space4r         << 1×Explore

2× HyperPass1r   / Pulsar1r        << 5×Explore

8× Nebula1r+1e   / Void1r(+1e)     << 3×Explore
1× Nebula2r+1e   / Void1r(+1e)     << 2×Explore
1× Nebula3r+1e   / Void2r(+1e)     << 2×Explore
1× Nebula4r+2e   / Void3r(+2e)     << 3×Explore

1× Void1r+1m     / Void1r(+1m)     << 2×Explore
1× Void1r+1c     / Void1r(+1c)     << 2×Explore
1× Void1r+1p     / Void1r(+1p)     << 2×Explore
1× Void1r+1s     / Void1r(+1s)     << 2×Explore
1× Void2r+1m     / Void2r(+1m)     << 1×Explore
1× Void2r+1c     / Void2r(+1c)     << 1×Explore
1× Void2r+1p     / Void2r(+1p)     << 1×Explore
1× Void2r+1s     / Void2r(+1s)     << 1×Explore
```

#### Balancing

Principles to discuss; the list follows them.

1. **The [[Price]] buys now**: the route and one use, what the
   explorer can take before the rival; each later use is bought
   again by a [[Manage]], so the [[Price]] never counts it
2. **The route is most of it**: an [[Explore]] is for going
   somewhere, a short route the most: [[Length]] 1 costs 3, 2 costs
   2, longer 1, as a [[Star]] of [[Level]] 1 is a step and a
   [[Length]] 3 a detour
3. **The better face sets the route**: a [[Belt]] mined is 1 shorter,
   its miner, most often its explorer, gets the shorter route;
   `Belt2r+2g` to `Space1r` is priced as a [[Length]] 1; a face that
   closes, a [[Quasar]] to a [[BlackHole|Black hole]], closes by its
   user's choice, the open face sets it
4. **A use counts what it gives beyond its [[Cost]]**:
	1. A [[Goods]] [[Deposit]] 1 whatever its amount: an [[Extract]]
	   pays 1 [[Power]] for each [[Goods]] anyway, the [[Deposit]]
	   gives the place, not the [[Goods]]
	2. An [[Energy]] [[Deposit]] 1 for each: [[Energy]] is worth
	   more than the [[Power]] that [[Extract]]s it, it stays and
	   serves any [[Class]], see [[Energy]]
	3. A [[Quasar]] 1, the same: [[Goods]] in, [[Energy]] out
	4. A [[HyperPass|Hyper pass]] 2: the [[Field]] folded once
	5. A [[Pulsar]] nothing: +1 [[Science power]] one way, a
	   [[Card]] lost the other
	6. A [[Plus]] of [[Power]] nothing: one [[Power]] of one
	   [[Class]], once, to an [[Action]] started beside it; each
	   [[Class]] has much the same [[Tile]]s, see 9, so it colours a
	   [[Sector]] and moves no [[Price]]
5. **A wall is cheap**: a [[Void]], a [[Nebula]] pass only with
   [[Navigation]], they cost a [[Price]] less than a route of their
   [[Length]], 2 for 1, 1 for longer, and what their [[Deposit]]
   adds: a short wall is a shortcut for whoever has [[Navigation]]
6. **The pair drawn is a choice**: of 2 [[Tile]]s, one good and dear,
   one cheap; of the bag's 52 one in five costs 1, one in five 4 or
   5, the rest 2 or 3, the mean 2.5 as before the two faces: an
   [[Explore]] costs what it cost
7. **The [[Field]] keeps its shape as it is used**: the **Weak** faces
   close 5 routes, the [[Quasar]]s, and shorten 6, the [[Belt]]s
   longer than 1; of the bag's 52 [[Tile]]s 41 are open on the
   **Strong** face, 36 on the **Weak** one
8. **A restore is a dilemma**: 1 [[Power]] for a use worth about 1, a
   [[Belt]] gives its [[Goods]] back and lengthens the route, a
   [[Quasar]] reopens the lane for the rival too; a [[Plus]] of
   [[Power]] restored pays 1 for 1, only to turn one [[Class]] into
   another
9. **The [[Class]]es alike**: each has 7 [[Tile]]s with its [[Plus]],
   their [[Price]]s 14 in all: 2 of [[Length]] 1, 2 of 2, 1 of 3, a
   [[Void]] of 1 and one of 2; [[Science]] has one of [[Length]] 2
   less, 6 for 12, and the [[Pulsar]]s on top, with their beam
10. **[[Length]]s roughly halving**, as [[Level]]s in the [[Deck]]: of
    the bag's 52 on the **Strong** face 22 of [[Length]] 1, 17 of 2, 9
    of 3 and 4 of 4; a [[BlackHole|Black hole]] only on the
    **Weak** face, a dark [[Quasar]]

#### Notes

1. A long [[Belt]] gives no more than 2: `Belt3r+2g` takes 3 + 1
   [[Range]] for 2 [[Goods]], and mined it is a [[Length]] 2 route
2. A [[Deposit]] lies farther: a [[Belt]] or a [[Nebula]] is longer
   and its [[Extract]] moves there and on to a [[Star]], see
   [[Extract#3]]
3. The [[Duel]]'s 8 [[Tile]]s around `11` are [[Void]]s at the start,
   as they always were; a [[Manage]] restores one into a [[Nebula]], a
   [[Deposit]] in the middle of the [[Field]] for a [[Navigation]]
