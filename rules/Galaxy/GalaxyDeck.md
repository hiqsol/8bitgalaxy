---
status: draft
scope: duel
aliases: [Galaxy card]
---

1. **Galaxy deck** lists the [[Card]]s of the [[Galaxy Reserve]]
   beside the [[World]]s of [[WorldDeck]]: 51 [[Card]]s, 16
   [[Ancient]]s, 22 [[Event]]s, 8 [[Objective]]s and 5
   [[Derelict]]s; with the 24 [[World]]s the [[Duel]] shuffles 75
2. A **Galaxy card** is made as a [[Deck]] [[Card]]: a [[Type]], two
   [[End]]s with [[Level]], [[ExtraPrice]] and [[Class]], its
   [[Ability|Abilities]] and [[Prerequisites]], written in the same
   [[Notation]] and drawn by the same skin
3. The [[Galaxy]]'s [[Type]]s are the [[Deck]]'s under [[Galaxy]]
   names, a letter each:
	1. `A` [[Ancient]]: a [[Galaxy]] [[Hero]]
	2. `E` [[Event]]: a [[Galaxy]] [[Ship]]
	3. `O` [[Objective]]: a [[Galaxy]] [[Base]]
	4. `D` [[Derelict]]: a [[Galaxy]] [[Tool]]
	5. `W` [[World]]: a [[Galaxy]] [[Colony]], listed in
	   [[WorldDeck]]
4. One shuffle, no **Ages**: a [[Card]] of any [[Level]] may come
   first, the [[Prerequisites]] pace it, see [[Galaxy#7.2]]:
	1. An [[Ancient]] prints none
	2. An [[Event]] from [[Level]] 4 its [[Level]] − 2 of its
	   [[Class]], from [[Level]] 6 also its [[Level]] − 4 of its
	   [[Weak]] [[End]]'s [[Class]]
	3. An [[Objective]], a [[Derelict]] and a [[World]] as a
	   [[Deck]] [[Card]] of their [[Level]]
5. An [[Objective]] is claimed at **Check** of own [[Turn]] by the
   [[Faction]] that controls its [[Star]]: it goes into own
   [[History]] and adds its [[Strong]] [[Level]] to own
   [[VictoryPoints]]; one claim a [[Turn]]. On the [[Field]] it
   serves nobody
6. An [[Objective]], a [[Derelict]] and a [[World]] stop at [[Level]]
   6; [[Ancient]]s and [[Event]]s reach 8
7. A line is the [[Card]] as in the [[Deck]]: an [[Event]] prints its
   effect by name, see below, a `-` [[Weak]] [[End]] prints nothing

```text
A2+1m/1+1s:    2m Ambush             / 2s Explore
A2+1m/1+1c:    2m SensorArray        / 2c Settle
A2+1m/1+1p:    2m Siege              / 2p Salvage
A2+1m/1+1s:    2m Raid               / 2s Scan
A2+1m/1+1c:    2m Tactics            / 2c Envoy
A2+1m/1+1p:    2m Cloak              / 2p FieldRepair
E2+1m/1+2p:    AncientOutbreak       / -
E2+1m/1+2s:    AncientProduction     / -
E2+1c/1+2m:    Settlers              / -
E2+1c/1+2s:    FirstContact          / -
E2+1p/1+2c:    Comet                 / -
E2+1p/1+2m:    Caravan               / -
E2+1s/1+2c:    WarpStorm             / -
E2+1s/1+2p:    Flare                 / -
O2+1c/1+1c:    Academy +1c           / Academy            << *2c
O2+1p/1+1p:    Shipyard +1p          / Shipyard           << *2p
O2+1s/1+1s:    Scan +1s              / Scan               << *2s
D2+0c/1+1c:    2c Recall             / Recall
D2+0p/1+1p:    2p +1l                / +1l
D2+0s/1+1s:    2s Forecast           / Forecast

A4+1m/3+1s:    3m Jamming            / 3s Navigation
A4+1m/3+1c:    3m Occupation         / 3c Recover
A4+1m/3+1p:    3m Raid               / 3p Logistics
A4+1m/3+1s:    3m Cloak              / 3s Forecast
A4+1m/3+1c:    3m Defection          / 3c Mentor
E4+1m/3+2c:    AncientInvasion       / -  << *2m
E4+1c/3+2m:    PeaceTreaty           / -  << *2c
E4+1c/3+2p:    Renaissance           / -  << *2c
E4+1p/3+2s:    Boom                  / -  << *2p
E4+1s/3+2m:    Collapse              / -  << *2s
O4+1c/3+1c:    Megacademy +3c        / Megacademy         << *4c *2s
O4+1p/3+1p:    MegaYard +3p          / MegaYard           << *4p *2m
O4+1s/3+1s:    Xenoarchaeology +3s   / Xenoarchaeology    << *4s *2c
D4+0p/3+1p:    4p Salvage            / Salvage            << *2p
D4+0s/3+1s:    4s Espionage          / Espionage          << *2s

A6+1m/5+1p:    4m Ambush+Jamming     / 4p Teleport
A6+1m/5+1s:    4m Siege+Tactics      / 4s Jump
A6+1m/5+1c:    4m Decapitation       / 4c Heritage
E6+1m/5+2s:    AncientCrusade        / -  << *4m *2s
E6+1c/5+2p:    GoldenAge             / -  << *4c *2p
E6+1p/5+2c:    Bounty                / -  << *4p *2c
E6+1s/5+2m:    Supernova             / -  << *4s *2m
E6+1s/5+2c:    Blackout              / -  << *4s *2c
O6+1c/5+1c:    +1Draw +5c            / +1Draw             << *6c *4p
O6+1p/5+1p:    +2energy +5p          / +1energy           << *6p *4s

A8+1m/7+1p:    5m Raid+Cloak         / 5p StellarForge
A8+1m/7+1s:    5m NovaBomb           / 5s UnifiedTheory

E8+1m/7+2c:    Reckoning             / -  << *6m *4c
E8+1c/7+2m:    Council               / -  << *6c *4m
E8+1p/7+2m:    Monuments             / -  << *6p *4m
E8+1s/7+2m:    Darkness              / -  << *6s *4m
```

### Events

Each [[Event]] names its [[Class]] and [[Level]], as the
[[Event]] examples do; **Ancient Outbreak**, **Ancient production**,
**Ancient Invasion**, **Peace Treaty** and **Supernova** are there:

1. **Settlers** - [[Culture]] 2: each player [[Faction]] puts the top
   [[Card]] of one own [[Factory]] pile, [[Strong]] [[Level]] 2 at
   most, into its [[Discard]], free; the one with the fewest
   [[VictoryPoints]] two
2. **First Contact** - [[Culture]] 2: each player [[Faction]] makes
   one free [[Research]], its [[Prerequisites]] met as usual
3. **Comet** - [[Production]] 2: puts 3 [[Goods]] into a [[Star]] of
   the choice of the [[Faction]] with the fewest [[VictoryPoints]]
4. **Caravan** - [[Production]] 2: each player [[Faction]] puts 2
   [[Goods]] into a [[Star]] it controls
5. **Warp Storm** - [[Science]] 2: the resolving player puts the
   [[WarpStorm|Warp storm]] on two neighbouring [[Sector]]s, or moves
   it by one [[Sector]]
6. **Flare** - [[Science]] 2: every [[Hidden]] [[Card]] on the
   [[Field]] is revealed, the [[Ancient]]s too
7. **Renaissance** - [[Culture]] 4: each player [[Faction]] draws 1
   more [[Card]] at its next [[Draw]], the one with the fewest
   [[VictoryPoints]] 2
8. **Boom** - [[Production]] 4: each player [[Faction]] takes 1
   [[Energy]], the one with the fewest [[VictoryPoints]] 2
9. **Collapse** - [[Science]] 4: the resolving player turns two
   revealed [[Sector]]s [[Hidden]] again, as a [[Barrier]] does
10. **Ancient Crusade** - [[Military]] 6: every [[Ancient]] on the
    [[Field]], not [[Damaged]], attacks a bordering [[Star]] with
    player [[Card]]s alone, with its [[Power]], those of the
    [[Faction]] with the most [[VictoryPoints]] first
11. **Golden Age** - [[Culture]] 6: each player [[Faction]] [[Flip]]s
    one own [[Damaged]] [[Card]] face up, the one with the fewest
    [[VictoryPoints]] two
12. **Bounty** - [[Production]] 6: puts 4 [[Goods]] into a [[Wild]]
    [[Star]] of the resolving player's choice
13. **Blackout** - [[Science]] 6: every player [[Structure]] on the
    [[Field]] becomes [[Depleted]]
14. **Reckoning** - [[Military]] 8: the resolving player draws from
    the [[Galaxy Reserve]] until as many [[Ancient]]s as the [[Star]]s
    controlled by the [[Faction]] with the most [[VictoryPoints]], the
    others to the [[Galaxy Discard]]; they attack one of those
    [[Star]]s of its choice, and after the [[Combat]] they go to the
    [[Galaxy Discard]]
15. **Council** - [[Culture]] 8: each player [[Faction]] claims one
    [[Objective]] on the [[Field]], the [[Control]] of its [[Star]]
    not needed
16. **Monuments** - [[Production]] 8: each [[Hyperstructure]] adds 2
    to the [[VictoryPoints]] of the [[Faction]] that possesses it,
    till the end of the game
17. **Darkness** - [[Science]] 8: every revealed [[Sector]] but a
    [[Void]] turns [[Hidden]] again

#### Notes

1. The [[Galaxy]] is a [[Faction]], see [[Faction#5]], so its
   [[Card]]s are made as the players': one [[Notation]], one skin on
   the [[World]] stone stock, a rule on [[Class]] or [[Level]] reaches
   them, see [[Card#Notes#1]]
2. The [[Type]]s fit their roles:
	1. A [[Hero]] is a living being upgraded with Warp, see [[Lore]]:
	   the [[Ancient]]s are the oldest of them
	2. An [[Event]] arrives as a [[Ship]] does: a fleet, a comet, a
	   council's envoys, a guard of its [[Star]] until a player beats
	   and shows it
	3. An [[Objective]] is a place to hold, as a [[Base]] is
	4. A [[Derelict]] lies around to be carried off, as a [[Tool]]
	   is
3. The rarity of high [[Level]]s and the [[Prerequisites]] pace the
   one shuffle, 2 [[Ancient]]s of [[Level]] 8 in 51; the four
   [[Event]]s of [[Level]] 8 are the clock, see [[Event#9]], each
   guarded by a [[Military]] [[End]]: **Reckoning** its [[Strong]]
   one, the others a `7+2m` [[Weak]] one
4. Catch-up, see [[Event#Notes#1]]: windfalls give more to the fewest
   [[VictoryPoints]], threats aim at the most
5. A claimed [[Objective]] is out of play in [[History]], yet shows
   its [[Level]] for the [[TechLevel|Tech level]]; it was met when
   shown, [[Galaxy#7.2]], so its claim asks only the [[Star]]: a
   [[Hidden]] one is revealed to be claimed
6. [[Ancient]] names by [[Level]]: Sentinel 2, Warden 4, Archon 6,
   Primarch 8
7. The [[Hyperstructure]] examples of [[Galaxy#10]] are not in the
   **Galaxy deck**: a [[Scenario]] may add them
8. Open: [[Backlog]] P:69
