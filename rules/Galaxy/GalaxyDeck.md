---
status: draft
scope: duel
aliases: [Galaxy card]
---

1. **Galaxy deck** lists the [[Card]]s of the [[Galaxy Reserve]]: 80
   [[Card]]s, 24 [[World]]s, 16 [[Ancient]]s, 22 [[Event]]s, 9
   [[Objective]]s, 5 [[Derelict]]s and 4 [[Monolith]]s
2. A **Galaxy card** is made as a [[Deck]] [[Card]] of its [[Type]],
   see [[Galaxy#2]]: two [[End]]s with [[Level]], [[ExtraPrice]] and
   [[Class]], its [[Ability|Abilities]] and [[Prerequisites]], written
   in the same [[Notation]] and drawn by the same skin; its [[Type]]
   is a letter: `A` [[Ancient]], `E` [[Event]], `O` [[Objective]],
   `D` [[Derelict]], `M` [[Monolith]], `W` [[World]]
3. One shuffle: a [[Card]] of any [[Level]] may come first, its
   [[Prerequisites]] pace it, see [[Galaxy#7.2]]; they start as a
   [[Deck]] [[Card]]'s, see [[Deck#Notes#1]]: none at [[Level]] 2,
   from [[Level]] 4 the [[Strong]] [[Level]] − 2 of its [[Class]], an
   [[Ancient]]'s and an [[Event]]'s one less of another [[Class]]
   too
4. An [[Objective]] prints a task on its [[Strong]] [[End]], see
   below: at **Check** of own [[Turn]] a [[Faction]] that fulfills it
   claims the [[Objective]] face up on the [[Field]], [[Strong]]
   [[End]] up, into own [[History]], and adds its [[Strong]]
   [[Level]] to own [[VictoryPoints]]; one claim a [[Turn]]
5. A line is the [[Card]] as in the [[Deck]]: an [[Event]] prints its
   effect, an [[Objective]] its task, a [[Monolith]] its [[Ability]],
   by name, see below; `3×` counts the copies
6. An [[Event]]'s or an [[Objective]]'s [[Weak]] [[End]] is of its
   [[Strong]] [[End]]'s [[Class]] and prints its name spent, in
   brackets, and `+Nm`, N half its [[Strong]] [[Level]] to start:
   [[Military power]] on an [[End]] of any [[Class]], see
   [[Plus#3.1]], that it attacks with, see [[Combat#Notes#3]]

```text
3× W2+1m/1+1m: +1m                   / +1m +1d
3× W2+1c/1+1c: +1c                   / +1c
3× W2+1p/1+1p: +1p                   / +1p
3× W2+1s/1+1s: +1s                   / +1s
A2+1m/1+1s:    +2m Ambush            / +2s Explore
A2+1m/1+1c:    +2m SensorArray       / +2c Settle
A2+1m/1+1p:    +2m Siege             / +2p Salvage
A2+1m/1+1s:    +2m Raid              / +2s Scan
A2+1m/1+1c:    +2m Tactics           / +2c Envoy
A2+1m/1+1p:    +2m Cloak             / +2p FieldRepair

E2+1m/1+2m:    AncientOutbreak       / (AncientOutbreak)    +1m
E2+1m/1+2m:    AncientProduction     / (AncientProduction)  +1m
E2+1c/1+2c:    Settlers              / (Settlers)           +1m
E2+1c/1+2c:    FirstContact          / (FirstContact)       +1m
E2+1p/1+2p:    Comet                 / (Comet)              +1m
E2+1p/1+2p:    Caravan               / (Caravan)            +1m
E2+1s/1+2s:    WarpStorm             / (WarpStorm)          +1m
E2+1s/1+2s:    Flare                 / (Flare)              +1m

O2+1m/1+1m:    Beachhead             / (Beachhead)          +1m
O2+1c/1+1c:    Settlement            / (Settlement)         +1m
O2+1p/1+1p:    Industry              / (Industry)           +1m
O2+1s/1+1s:    Discovery             / (Discovery)          +1m

D2+0c/1+1c:    +2c Recall            / Recall
D2+0p/1+1p:    +2p +1l               / +1l
D2+0s/1+1s:    +2s Forecast          / Forecast

2× W4+1m/3+1m: +3d                   / +2d                      << *2m
2× W4+1c/3+1c: +1g                   / +1Power                  << *2c
2× W4+1p/3+1p: +3l                   / +1l                      << *2p
2× W4+1s/3+1s: +3r                   / +1r                      << *2s
A4+1m/3+1s:    +3m Jamming           / +3s Navigation           << *2m *1s
A4+1m/3+1c:    +3m Occupation        / +3c Recover              << *2m *1c
A4+1m/3+1p:    +3m Raid              / +3p Logistics            << *2m *1p
A4+1m/3+1s:    +3m Cloak             / +3s Forecast             << *2m *1s
A4+1m/3+1c:    +3m Defection         / +3c Mentor               << *2m *1c
E4+1m/3+2m:    AncientInvasion       / (AncientInvasion)    +2m << *2m *1c
E4+1c/3+2c:    PeaceTreaty           / (PeaceTreaty)        +2m << *2c *1m
E4+1c/3+2c:    Renaissance           / (Renaissance)        +2m << *2c *1p
E4+1p/3+2p:    Boom                  / (Boom)               +2m << *2p *1s
E4+1s/3+2s:    Collapse              / (Collapse)           +2m << *2s *1m
O4+1c/3+1c:    Dominion              / (Dominion)           +2m << *2c
O4+1p/3+1p:    HeavyIndustry         / (HeavyIndustry)      +2m << *2p
O4+1s/3+1s:    Enlightenment         / (Enlightenment)      +2m << *2s
D4+0p/3+1p:    +4p Salvage           / Salvage                  << *2p
D4+0s/3+1s:    +4s Espionage         / Espionage                << *2s

1× W6+1m/5+1m: Disrupt +4d           / (Disrupt) +3d            << *4m
1× W6+1c/5+1c: +1Draw                / (+1Draw)                 << *4c
1× W6+1p/5+1p: Teleport              / (Teleport)               << *4p
1× W6+1s/5+1s: +1e                   / (+1e)                    << *4s
A6+1m/5+1p:    +4m Ambush+Jamming    / +4p Teleport             << *4m *3p
A6+1m/5+1s:    +4m Siege+Tactics     / +4s Jump                 << *4m *3s
A6+1m/5+1c:    +4m Decapitation      / +4c Heritage             << *4m *3c
E6+1m/5+2m:    AncientCrusade        / (AncientCrusade)     +3m << *4m *3s
E6+1c/5+2c:    GoldenAge             / (GoldenAge)          +3m << *4c *3p
E6+1p/5+2p:    Bounty                / (Bounty)             +3m << *4p *3c
E6+1s/5+2s:    Supernova             / (Supernova)          +3m << *4s *3m
E6+1s/5+2s:    Blackout              / (Blackout)           +3m << *4s *3c
O6+1c/5+1c:    Empire                / (Empire)             +3m << *4c
O6+1p/5+1p:    Wonder                / (Wonder)             +3m << *4p
M6+0m/5+0m:    Citadel               / Citadel                  << *4m
M6+0c/5+0c:    Senate                / Senate                   << *4c
M6+0p/5+0p:    DysonSphere           / DysonSphere              << *4p
M6+0s/5+0s:    WarpGate              / WarpGate                 << *4s

A8+1m/7+1p:    +5m Raid+Cloak        / +5p StellarForge         << *6m *5p
A8+1m/7+1s:    +5m NovaBomb          / +5s UnifiedTheory        << *6m *5s

E8+1m/7+2m:    Reckoning             / (Reckoning)          +4m << *6m *5c
E8+1c/7+2c:    Council               / (Council)            +4m << *6c *5m
E8+1p/7+2p:    Monuments             / (Monuments)          +4m << *6p *5m
E8+1s/7+2s:    Darkness              / (Darkness)           +4m << *6s *5m
```

### Worlds

Each [[World]] is a [[Colony]] made as the [[Deck]]'s
[[Structure]]s, 3, 2 and 1 of each [[Class]] at [[Level]] 2, 4 and 6:

1. Both [[End]]s of one [[Class]], [[ExtraPrice]] 1 on both, so the
   [[Price]] is the [[Strong]] [[Level]] + 1
2. One [[Ability]], the Primary of its [[Strong]] [[End]], printed on
   the [[Weak]] [[End]] too, spent in brackets where it gives nothing
3. A [[Military]] [[World]] defends with its [[Defense]] [[Plus]] too,
   see [[Defense#3]]: its [[Weak]] [[End]] with 1 less than its
   [[Strong]] [[End]], a [[World]] 2M's with 1 more; `+1Power` is a
   [[Power]] [[Plus]] of any [[Class]]: it
   adds to an [[Action]] of any [[Class]] and to a [[Combat]]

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
   [[Card]], the one with the fewest [[VictoryPoints]] 2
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
    [[Objective]] on the [[Field]], its task not needed
16. **Monuments** - [[Production]] 8: each [[Hyperstructure]] adds 2
    to the [[VictoryPoints]] of the [[Faction]] that possesses it,
    till the end of the game
17. **Darkness** - [[Science]] 8: every revealed [[Sector]] but a
    [[Void]] turns [[Hidden]] again

### Objectives

Each [[Objective]] names its [[Class]] and [[Level]] and the task of
the [[Faction]] that claims it:

1. **Beachhead** - [[Military]] 2: controls a [[Star]] with a
   [[World]], see [[World#6]]
2. **Settlement** - [[Culture]] 2: controls 3 [[Star]]s
3. **Industry** - [[Production]] 2: has 3 [[Structure]]s
   [[ActiveFor|Active]] for it on the [[Field]]
4. **Discovery** - [[Science]] 2: shows a [[Level]] 4, see
   [[TechLevel]]
5. **Dominion** - [[Culture]] 4: controls 4 [[Star]]s
6. **Heavy Industry** - [[Production]] 4: has 5 [[Structure]]s
   [[ActiveFor|Active]] for it on the [[Field]]
7. **Enlightenment** - [[Science]] 4: shows [[Level]] 4 of three
   [[Class]]es
8. **Empire** - [[Culture]] 6: controls 5 [[Star]]s
9. **Wonder** - [[Production]] 6: possesses a [[Hyperstructure]], see
   [[Hyperstructure#5]]

### Monoliths

Each [[Monolith]] names its [[Class]] and [[Level]] and its
[[Ability]], for the [[Faction]] that possesses it, see
[[Hyperstructure#6]]:

1. **Citadel** - [[Military]] 6: +3 [[Defense]] to its [[Card]]s in
   the [[Monolith]]'s [[Star]]
2. **Senate** - [[Culture]] 6: its [[Hand]] size +1
3. **Dyson Sphere** - [[Production]] 6: an [[Energy]] [[Deposit]] of
   2
4. **Warp Gate** - [[Science]] 6: [[Distance]] between the
   [[Monolith]]'s [[Star]] and every [[Star]] with a [[Colony]] of it
   is 2, as between adjacent [[Star]]s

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
	3. An [[Objective]] stands in a [[Star]] as a [[Base]] does, a
	   prize in view
	4. A [[Derelict]] lies around to be carried off, as a [[Tool]]
	   is
	5. A [[Monolith]] is a wonder of the [[Ancient]]s, as a
	   [[Hyperstructure]] is a player's
3. The rarity of high [[Level]]s and the [[Prerequisites]] pace the
   one shuffle, 2 [[Ancient]]s of [[Level]] 8 in 56; the four
   [[Event]]s of [[Level]] 8 are the clock, see [[Event#9]]
4. Catch-up, see [[Event#Notes#1]]: windfalls give more to the fewest
   [[VictoryPoints]], threats aim at the most
5. An [[Objective]]'s task checks the table as it is, see
   [[Objective#Notes#3]]; a [[Hidden]] one waits for its reveal. A
   claimed one is out of play in [[History]], yet shows its [[Level]]
   for the [[TechLevel|Tech level]]
6. [[Ancient]] names by [[Level]]: Sentinel 2, Warden 4, Archon 6,
   Primarch 8
7. No [[World]] and no [[Monolith]] reaches [[Level]] 8, the
   [[Level]] of the [[Crown]]s: a captured one never gives a
   [[Faction]] [[Singularity]]
8. A better [[World]] is rarer, costs more and draws more guards, the
   [[Level]] of its [[End]] chosen, see [[Galaxy#6.3]]; a conquest
   draws until a [[World]] that is met, see [[Galaxy#6.1]]: early
   conquests find the weak [[World]]s, the strong ones wait for the
   galaxy to grow
9. [[Energy]] is above [[Power]]: an [[Energy]] [[Token]] [[Boost]]s
   an [[Action]] of any [[Class]] anywhere and stays between [[Turn]]s
10. `+1Draw` is the [[Draw]] [[Plus]], see [[DeckBuilding]]
11. Weapon or [[Technology]], see 6: a won [[Event]] or [[Objective]]
    fights for its holder on its [[Weak]] [[End]], or waits for its
    moment on its [[Strong]] [[End]]; happened or claimed it is gone,
    a mercenary it stays in the deck and fights again. No dead loot:
    an [[Objective]] out of reach or an [[Event]] that helps the
    rivals still fights. The [[Weak]] [[End]] keeps the [[Class]]
    color, so either [[End]] up tells whose [[Technology]] it is
12. Open: [[Backlog]] P:69
