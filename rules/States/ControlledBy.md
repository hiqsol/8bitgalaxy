---
status: polish
scope: core
aliases: [Control]
tags: [topic/capture]
---

1. **Controlled by** is a [[Star]] and [[Card]] [[State]] relative to
   a [[Faction]]
2. **Control** is a [[Faction]]'s level of presence in a [[Star]]: it
   has **Control** only with [[Card]]s of its [[Faction]] there that
   are not [[Damaged]], the level in ascending order:
	1. **Structure** - a [[Structure]]
	2. **Actor** - an [[Actor]]
3. [[Star]] is **controlled by** the [[Faction]] with strictly the
   highest **Control** in it, a tie makes it [[Disputed]]
4. A [[Structure]], a [[Damaged]] [[Card]] and a [[Unit]] that is not
   an [[Actor]] are **controlled by** the [[Faction]] that controls
   their [[Star]], or by their own [[Faction]] if nobody does
	1. Other [[Card]]s on the [[Field]] are **controlled by** their
	   own [[Faction]]
	2. A [[Card]] in a player's [[Home]] is **controlled by** that
	   player's [[Faction]], a stolen rival one in [[History]] too

#### Notes

1. Only own [[Card]]s count, so **Control** doesn't depend on itself:
   a captured [[Structure]] gives the captor no **Control**
2. A [[Star]] with no such [[Card]]s is nobody's, not [[Disputed]]
3. Taking a [[Star]] captures the rival [[Card]]s in it that are not
   [[Actor]]s and the wrecks, a [[Disputed]] [[Star]] captures nothing
4. A [[Card]] [[Back]] shows [[Unit]] or [[Structure]], so
   **Control** is seen even with [[Hidden]] [[Card]]s: a [[Hidden]]
   [[Unit]] counts as an [[Actor]], see [[Hidden#3.1]]
5. A [[Star]] is held by what acts: a [[Unit]] that is not an
   [[Actor]] gives no **Control**
