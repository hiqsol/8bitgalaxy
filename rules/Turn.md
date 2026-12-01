---
status: polish
scope: core
aliases: [Play, Check]
---

1. A **turn** has four phases, in this order: **Play**, **Check**,
   **Draw**, **Restore**
2. **Play**: player plays [[Card]]s from [[Hand]], in any order. Each
   played [[Card]] either:
	1. Goes to [[Field]] with [[Takeoff]]
	2. Starts an [[Action]] as its **starter**, see [[PerformAction]]
	3. Joins an [[Action]] as a [[Support]]er
	4. Is shown for an [[Immediate]], which is no [[Action]]
3. Player may pass: end **Play** with no [[Takeoff]] and no
   [[Action]], the **turn** goes on with **Check**, **Draw** and
   **Restore**
4. **Check**: the [[Goal]] is checked
5. **Draw**: unused [[Card]]s from [[Hand]] go to [[Discard]], then
   player [[DeckBuilding|Draw]]s a full [[Hand]]
6. **Restore**: [[Restore]] one [[Structure]] [[ControlledBy]] own
   [[Faction]]

#### Notes

1. The [[Hand]] is the budget of the **turn**: no [[Action]] counting
   and no checks. Battle tested in Star Realms.
2. [[Card]]s drawn at **Draw** stay in [[Hand]] during the rivals'
   **Turns**, so they can be used for defense in [[Combat]]. [[Card]]s
   used for defense are missing at your own **Turn**.
3. Drawing at the end of **Turn** speeds the game up: player sees the
   next [[Hand]] and plans it during rivals' **Turns**
4. Allows Star Realms mechanics, e.g. [[Draw]] a [[Card]]: `+Draw`
   [[Plus]]
5. A pass costs what a play does: unused [[Card]]s go to [[Discard]]
   at **Draw** either way, so no rule forces a play that only fills a
   [[Slot]] or an [[Action]] made to fail
6. **Restore** comes after **Draw**: player sees the next [[Hand]] and
   [[Restore]]s the [[Structure]] it needs most; the others wait for
   [[Manage]]
7. Nothing to play is no loss: a [[Hand]] of [[Tool]]s, or one spent
   in [[Combat]], passes and draws a full [[Hand]]; a [[Faction]]
   falls by losing its [[Star]]s or its leaders, see
   [[PaxGalactica|Pax Galactica]]
