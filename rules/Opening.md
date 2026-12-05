---
status: draft
scope: duel
aliases: [Openings, Quick start]
tags: [topic/deck]
---

1. **Opening** is how a player prepares its [[Faction]] deck before
   the start, see [[Setup]]:
	1. **Heroes**: the 2 [[Hero]]es 2/1 that start in the [[Reserve]],
	   the other two go to the [[Factory]]
	2. **Piles**: the [[Factory]] holds the [[Card]]s without
	   [[Prerequisites]], the [[Laboratory]] the [[Card]]s with them;
	   the player stacks each row as it likes, any number of [[Card]]s
	   in a pile, a pile may be empty
2. The players prepare their **Openings** in secret and reveal them
   together, before the first [[Turn]]: from then on the piles are
   open, see [[Factory#4]], [[Laboratory#5]]
3. A player may take a named **Opening** of the table below instead,
   or deal at random: the [[Hero]]es 2M and 2P, the piles shuffled and
   dealt one by one
4. **Quick start** is the named **Opening** for a fast tech: a
   [[Level]] 4 [[Card]] of every [[Class]] on top, under each the
   [[Level]] 6 it opens, then the [[Level]] 8 of [[Singularity]]

| Pile | **Quick start** |
|---|---|
| [[Reserve]] | H2m H2p |
| Fac1 | C2s H2s |
| Fac2 | C2p H2c |
| Fac3 | B2s B2c |
| Fac4 | C2m B2m |
| Lab1 | S4m S6m S8m C4m B6m |
| Lab2 | HS4c HS6c B8c C4c H6c |
| Lab3 | HS4p HS6p HS8p B4p S6p |
| Lab4 | HS4s S4s B6s S4p H4s |
| Lab5 | H4m H6s H8s H4c |

#### Notes

1. Like a chess opening or a build order of a strategy game: the
   order of the piles sets the pace of the tech, the random deal is
   the quick way to start and leaves it to luck
2. The cells list a pile top first, in [[Notation]]; the table checks
   by the engine, `npm run cards` reads it into the game
3. **Quick start** walks to [[Singularity]], see [[TechLevel]]:
	1. All the [[Level]] 4 [[Prerequisites]] are met at the start: the
	   [[Reserve]] holds the [[Level]]s 1 and 2 of every [[Class]]
	2. [[Hyperstructure]]s 4C, 4P, 4S and [[Ship]] 4M make a [[Level]]
	   4 of every [[Class]]; the 3 [[Hyperstructure]]s give an
	   [[Energy]] each, the first beyond the starting 5
	3. Under them [[Hyperstructure]]s 6C, 6P and [[Ship]] 6M; the
	   [[Hero]] 2M [[Grow]]s into [[Hero]] 4M and then 6S, see
	   [[Upgrade]], a [[Rotate]] between
	4. Then the [[Level]] 8 of each [[Class]]: [[Ship]] 8M, [[Base]]
	   8C, [[Hyperstructure]] 8P and [[Hero]] 8S; 6 of the 7
	   [[Hyperstructure]]s of [[KardashevAscension|Kardashev
	   Ascension]] are on the way
	5. The [[Factory]] tops give [[Science]] and [[Production]]: the
	   [[Colony]] 2S, the [[Colony]] 2P with [[Extract]] and the
	   [[Base]] 2S; the spare [[Hero]]es lie at the bottom
4. Moving a [[Card]] between [[Laboratory]] piles costs 1 [[Power]],
   see [[Laboratory#4]]: priced for the random deal, an **Opening**
   needs fewer moves
