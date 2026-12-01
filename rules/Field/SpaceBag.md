---
status: draft
scope: duel
aliases: [Space bag, Tile deck]
tags: [topic/movement]
---

1. The **Space bag** holds the [[Space]] [[Tile]]s not laid, see
   [[Space#4]]
2. In the [[Duel]] it holds 52 [[Tile]]s, one for each [[Hidden]]
   [[Space]], as the table below: a cell is the number of [[Tile]]s
   and their [[Price]], by [[Type]] and [[Length]]
3. Revealing a [[Hidden]] [[Space]] draws 2 [[Tile]]s from the
   **Space bag**, the last one if only one is left: the player picks
   one to lay, its [[Price]] is the [[Cost]] of the [[Explore]], the
   other goes back into the bag; a failed [[Explore]] lays none, both
   go back
4. The [[Price]] is printed on the [[Tile]]:
	1. A plain [[Space]] of [[Length]] 1 costs 3, of 2 costs 2, longer
	   1
	2. Another [[Type]] adds to the plain [[Price]] of its [[Length]]:
	   a [[Belt]] its [[Deposit]], a [[Nebula]] its [[Deposit]] and 1,
	   a [[Quasar]] or a [[Cache]] 1, a [[HyperPass|Hyper pass]] 2,
	   a [[Pulsar]] nothing
	3. A [[Void]] costs 1, a [[BlackHole|Black hole]] 2
	4. A [[Price]] is at least 1: an [[Explore]] takes 1 [[Power]]
	   anyway

| [[Type]] | Example | [[Length]] 1 | 2 | 3 | 4 | [[Tile]]s |
|---|---|---|---|---|---|---|
| Plain | `Space2r` | 9/3 | 5/2 | 3/1 | 2/1 | 19 |
| [[Belt]] +1 | `Belt1r+1g` | 3/4 | - | - | - | 3 |
| [[Belt]] +2 | `Belt2r+2g` | - | 3/4 | 3/3 | - | 6 |
| [[Nebula]] +1 | `Nebula3r+1e` | - | 1/4 | 1/3 | - | 2 |
| [[Nebula]] +2 | `Nebula4r+2e` | - | - | - | 1/4 | 1 |
| [[Quasar]] | `Quasar1r` | 1/4 | 1/3 | 1/2 | - | 3 |
| [[Pulsar]] | `Pulsar1r` | 2/3 | 1/2 | - | - | 3 |
| [[HyperPass\|Hyper pass]] | `HyperPass1r` | 2/5 | - | - | - | 2 |
| [[Cache]] | `Cache1r` | 2/4 | - | - | - | 2 |
| [[Void]] | `Void1r` | 4/1 | 2/1 | 1/1 | 1/1 | 8 |
| [[BlackHole\|Black hole]] | `BlackHole` | no [[Length]]: 3/2 | | | | 3 |
| All | | 23 | 13 | 9 | 4 | 52 |

#### Notes

1. The more a [[Tile]] gives the explorer, the more it costs: a short
   [[Space]] more than a long one, a [[Deposit]] more than an empty
   one, a wall the least; of the 2 drawn the player lays a good
   [[Tile]] or a cheap one
2. A [[Deposit]] lies farther: a [[Belt]] or a [[Nebula]] is longer
   and its [[Extract]] moves there and on to a [[Star]], see
   [[Extract#3]]
3. A long [[Belt]] gives no more than 2: `Belt3r+2g` takes 3 + 1
   [[Range]] for 2 [[Goods]]
4. 52 [[Tile]]s fill all the [[Hidden]] [[Space]]s of the [[Duel]],
   the [[Length]]s roughly halving: 23, 13, 9, 4
