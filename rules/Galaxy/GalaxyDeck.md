---
status: issues
scope: events
aliases: [Galaxy card]
---

1. **Galaxy deck** is a pile in [[Galaxy]] [[Home]]
2. [[Card]]s in the **Galaxy deck** are [[Hidden]]
3. The [[Scenario]] composes the **Galaxy deck**, see [[Galaxy]]
4. A [[GalaxyMove]] takes its top [[Card]]
5. A **Galaxy card** is made as a [[Deck]] [[Card]]: a [[Type]], two
   [[End]]s with [[Level]], [[ExtraPrice]] and [[Class]], its
   [[Ability|Abilities]] and [[Prerequisites]], written in the same
   [[Notation]] and drawn by the same skin
6. The [[Galaxy]]'s [[Type]]s are the [[Deck]]'s under
   [[Galaxy]] names, a letter each:
	1. `A` [[Ancient]]: a [[Galaxy]] [[Hero]]
	2. `E` [[Event]]: a [[Galaxy]] [[Ship]]
	3. `O` [[Objective]]: a [[Galaxy]] [[Base]]
	4. `D` [[Derelict]]: a [[Galaxy]] [[Tool]]
	5. `W` [[World]]: a [[Galaxy]] [[Colony]], in the
	   [[WorldDeck|World deck]], not in the **Galaxy deck**
7. The [[Strong]] [[End]] is the [[Galaxy]]'s: a [[Technology]] there
   works for the [[Galaxy]], every player [[Faction]] is its rival
8. A [[GalaxyMove]] plays a **Galaxy card** by its [[Type]]:
	1. [[Ancient]]: [[Hidden]] to a [[Star]] by **Develop** or
	   **Expand**, see [[GalaxyMove]]; with no active [[Ancient]] on
	   the [[Field]], to a [[Wild]] [[Star]] of the resolving player's
	   choice
	2. [[Event]]: to [[FutureEvents]]; evaluated, it arrives in the
	   [[Star]] it names, else in one of the resolving player's
	   choice, and its [[Strong]] [[End]] happens
	3. [[Objective]]: [[Ready]] into a free [[Structure]] [[Slot]] of
	   a [[Star]] of the resolving player's choice, not a home
	   [[Star]]; a [[Wild]] [[Star]] stays [[Wild]]
	4. [[Derelict]]: face up into a [[Star]] of the resolving player's
	   choice
9. Then each **Galaxy card** plays on by its [[Type]]:
	1. An active [[Ancient]] is on its [[Strong]] [[End]], always
	   [[Military]]: it gives the [[Galaxy]] [[Control]] and defends
	   with its [[Level]]. Beaten in a [[Combat]], it turns to its
	   [[Weak]] [[End]] and stays, **tamed**: no [[Control]], no
	   [[Defense]], its [[Weak]] [[End]] works for the [[Faction]]
	   that controls its [[Star]]
	2. An [[Event]] that happened turns to its [[Weak]] [[End]]: one
	   that prints `-` goes to [[GalaxyScrap]], else it stays in its
	   [[Star]] as the aftermath, working for the [[Faction]] that
	   controls the [[Star]], until the next [[Event]] of its
	   [[Class]] arrives and sends it to [[GalaxyScrap]]
	3. An [[Objective]] works for the [[Faction]] that controls its
	   [[Star]], as a captured [[Structure]]. At **Check** of own
	   [[Turn]] that [[Faction]] claims it when it meets its
	   [[Prerequisites]]: the [[Objective]] goes into own [[History]]
	   and adds its [[Strong]] [[Level]] to own [[VictoryPoints]]; one
	   claim a [[Turn]]
	4. A face-up [[Ship]] in its [[Star]] carries a [[Derelict]] as
	   [[Cargo]], as a [[Tool]]; carried, it joins the [[Ship]]'s
	   [[Faction]] and goes to its [[Discard]] when it [[Deplete]]s
10. The **Galaxy deck** comes in four **Ages**, by the [[Strong]]
    [[Level]]: 2, 4, 6 and 8. Each **Age** is shuffled apart and laid
    on the next one, **Age** 2 on top
11. An **Age** holds 16, 12, 8 and 4 [[Card]]s, as many of each
    [[Class]] by the [[Strong]] [[End]]: 40 [[Card]]s, 40
    [[GalaxyMove]]s to [[Twilight]]
12. An [[Objective]], a [[Derelict]] and a [[World]] stop at [[Level]]
    6: a [[Faction]] shows them. [[Ancient]]s and [[Event]]s reach 8:
    they stay the [[Galaxy]]'s
13. A line is the [[Card]] as in the [[Deck]]: an [[Event]] prints its
    effect by name, see below, a `-` [[Weak]] [[End]] prints nothing

```text
A2+1m/1+1s:    2m Ambush             / 2s Explore
A2+1m/1+1c:    2m SensorArray        / 2c Settle
E2+1m/1+2p:    AncientOutbreak       / -
E2+1m/1+2s:    AncientProduction     / -
E2+1c/1+2m:    Settlers              / -
E2+1c/1+2s:    FirstContact          / -
E2+1p/1+2c:    Comet                 / +1goods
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
E4+1m/3+2c:    AncientInvasion       / -
E4+1c/3+2m:    PeaceTreaty           / -
E4+1c/3+2p:    Renaissance           / -
E4+1p/3+2s:    Boom                  / -
E4+1s/3+2m:    Collapse              / -
O4+1c/3+1c:    Megacademy +3c        / Megacademy         << *4c *2s
O4+1p/3+1p:    MegaYard +3p          / MegaYard           << *4p *2m
O4+1s/3+1s:    Xenoarchaeology +3s   / Xenoarchaeology    << *4s *2c
D4+0p/3+1p:    4p Salvage            / Salvage            << *2p
D4+0s/3+1s:    4s Espionage          / Espionage          << *2s

A6+1m/5+1p:    4m Ambush+Jamming     / 4p Teleport
E6+1m/5+2s:    AncientCrusade        / -
E6+1c/5+2p:    GoldenAge             / -
E6+1p/5+2c:    Bounty                / +1energy
E6+1s/5+2m:    Supernova             / -
E6+1s/5+2c:    Blackout              / -
O6+1c/5+1c:    +1Draw +5c            / +1Draw             << *6c *4p
O6+1p/5+1p:    +2energy +5p          / +1energy           << *6p *4s

E8+1m/7+2c:    Reckoning             / -
E8+1c/7+2s:    Council               / -
E8+1p/7+2m:    Monuments             / -
E8+1s/7+2p:    Darkness              / -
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
3. **Comet** - [[Production]] 2: arrives in a [[Star]] of the choice
   of the [[Faction]] with the fewest [[VictoryPoints]] with 3
   [[Goods]]; its [[Weak]] [[End]] stays: a [[Goods]] [[Deposit]] of 1
4. **Caravan** - [[Production]] 2: each player [[Faction]] puts 2
   [[Goods]] into a [[Star]] it controls
5. **Warp Storm** - [[Science]] 2: the resolving player puts the
   [[WarpStorm|Warp storm]] on two neighbouring [[Space]]s, or moves
   it by one [[Space]]
6. **Flare** - [[Science]] 2: every [[Hidden]] [[Card]] on the
   [[Field]] is revealed, the [[Ancient]]s too
7. **Renaissance** - [[Culture]] 4: each player [[Faction]] draws 1
   more [[Card]] at its next [[Draw]], the one with the fewest
   [[VictoryPoints]] 2
8. **Boom** - [[Production]] 4: each player [[Faction]] takes 1
   [[Energy]], the one with the fewest [[VictoryPoints]] 2
9. **Collapse** - [[Science]] 4: the resolving player turns two
   revealed [[Space]]s [[Hidden]] again, as a [[Barrier]] does
10. **Ancient Crusade** - [[Military]] 6: every active [[Ancient]]
    attacks a bordering [[Star]] with player [[Card]]s alone, with its
    [[Power]], those of the [[Faction]] with the most
    [[VictoryPoints]] first
11. **Golden Age** - [[Culture]] 6: each player [[Faction]] [[Flip]]s
    one own [[Damaged]] [[Card]] face up, the one with the fewest
    [[VictoryPoints]] two
12. **Bounty** - [[Production]] 6: arrives in a [[Wild]] [[Star]] of
    the resolving player's choice with 4 [[Goods]]; its [[Weak]]
    [[End]] stays: an [[Energy]] [[Deposit]] of 1
13. **Blackout** - [[Science]] 6: every player [[Structure]] on the
    [[Field]] becomes [[Depleted]]
14. **Reckoning** - [[Military]] 8: [[Ancient]]s from the
    [[Ancient deck]], as many as the [[Star]]s controlled by the
    [[Faction]] with the most [[VictoryPoints]], attack one of those
    [[Star]]s of the resolving player's choice; after the [[Combat]]
    they go to the [[Ancient discard]]
15. **Council** - [[Culture]] 8: each player [[Faction]] claims one
    [[Objective]] whose [[Prerequisites]] it meets, the [[Control]] of
    its [[Star]] not needed
16. **Monuments** - [[Production]] 8: each [[Hyperstructure]] adds 2
    to the [[VictoryPoints]] of the [[Faction]] that possesses it,
    till the end of the game
17. **Darkness** - [[Science]] 8: every revealed [[Space]] but a
    [[Void]] turns [[Hidden]] again

#### Notes

1. The [[Galaxy]] is a [[Faction]], see [[Faction#5]], so its
   [[Card]]s are made as the players': one [[Notation]], one skin on
   the [[World]] stone stock, a rule on [[Class]] or [[Level]] reaches
   them, see [[Card#Notes#1]]
2. The [[Type]]s fit their roles:
	1. A [[Hero]] is a living being upgraded with Warp, see [[Lore]]:
	   the [[Ancient]]s are the oldest of them
	2. An [[Event]] arrives as a [[Ship]] does; one that stays is a
	   wreck, a comet or a fleet in its [[Star]]
	3. An [[Objective]] is a place to hold, as a [[Base]] is
	4. A [[Derelict]] lies around to be carried off, as a [[Tool]]
	   is: its recruit is a [[Move]] with free [[Capacity]]
3. The [[Strong]] [[End]] is the [[Galaxy]]'s, the [[Weak]] one goes
   to a [[Faction]]: a beaten [[Ancient]], an aftermath, the lower
   [[End]] of a [[Depleted]] [[Objective]]
4. **Ages** like Through the **Ages**: windfalls first, threats later;
   the deck is the clock of the game, see [[GalaxyMove#3]]
5. Catch-up, see [[Event#Notes#1]]: windfalls give more to the fewest
   [[VictoryPoints]], threats aim at the most
6. A claimed [[Objective]] is out of play in [[History]], yet shows
   its [[Level]] for the [[TechLevel|Tech level]]: claiming trades its
   [[Ability]] on the [[Field]] for points and [[Level]]
7. [[Ancient]] names by [[Level]]: Sentinel 2, Warden 4, Archon 6
8. The [[Hyperstructure]] examples of [[Galaxy]] 6 are not in the
   **Galaxy deck**: a [[Scenario]] may add them to **Age** 6
9. Open: [[Backlog]] P:69
