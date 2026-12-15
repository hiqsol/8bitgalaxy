---
status: draft
scope: meta
---

# Irregularities

Every place where the rules of `rules/` leave a uniform mechanic: an
exception a page states, one that follows from the rules without being
called one, a pattern of the [[Deck]] or the [[GalaxyDeck]] broken by
a [[Card]], and two rules that disagree. Found by a reading of all
pages, 2026-12-15, for the elegance lens of [[DesignTheory]]: each
item costs a player memory. Open items of the [[Backlog]] are cited,
not repeated.

Each item starts with its kind:

1. **E** - explicit: a page names the exception
2. **I** - implicit: it follows from the rules, no page calls it one
3. **P** - pattern: a [[Card]] or a [[Tile]] breaks the pattern its
   list states or follows
4. **C** - conflict or gap: two rules disagree, or a rule cites what
   doesn't exist

## Action

The frame of [[PerformAction]]: a [[Starter]] from [[Hand]], a
[[Source]] [[Star]] to a [[Destination]], [[Participants]] pay the
[[Requirements]], all of them [[Deplete]].

1. **The Class of an Action** comes by four rules, not one:
	1. **E** a [[BasicAction]] the [[Class]] its page names, a build
	   at a [[Hub]] the [[Hub]]'s, else the [[End]] that gives the
	   [[Technology]], [[PerformAction#1.2]]
	2. **E** [[Manage]] and [[Landing]] are of any [[Class]]: a
	   [[Manage]] pays in its [[Starter]]'s, [[Manage#4]]
	3. **C** [[Move]] names no [[Class]] at all, [[Move#1]]: harmless
	   while it costs no [[Power]], open for a [[Plus]] of a
	   [[Sector]], [[Sector#8]], or a [[Pulsar]] bonus
	4. **E** a [[TechnologyAction]] pays its [[Technology]]'s
	   [[Class]], of its [[End]] for a two-[[Class]] one, but a build
	   pays by [[Class#6]], [[TechnologyAction#2]]; [[Settle]] in its
	   [[Ship]]'s [[Class]], [[Hijack]] in its [[Starter]]'s,
	   [[Emulate]] in [[Culture power]], [[Espionage]] in
	   [[Science power]], [[StellarForge]] in [[Production power]]
2. **Every Action has a Starter from Hand**, [[PerformAction#1.1]],
   except:
	1. **E** a [[Field]] [[Card]] with the [[Starter]]
	   [[Technology]], [[Starter#2]]
	2. **E** an [[Intercept]]: no [[Starter]], no [[Military]]
	   [[Actor]], [[Intercept#2.2]]
	3. **I** the attacks of the [[Event]]s **Ancient Invasion**,
	   **Ancient Crusade** and **Reckoning**, and the conquest
	   [[Combat]] of the [[Galaxy]] as [[Defender]]: the [[Galaxy]]
	   starts no [[Action]], [[Galaxy#Notes#1]]
	4. **E** the other party of a [[Trade]] adds [[Participants]] at
	   the [[Starter]]'s [[Turn]], [[Trade#5]]
3. **The Direction goes from a Source Star to a Destination**,
   [[PerformAction#1.3]], with other shapes:
	1. **E** [[Create]] two ways: an [[Actor]] any [[Star]] to the
	   [[Hub]], a [[Structure]] the [[Hub]] to its [[Star]],
	   [[Create#5]] (S:35)
	2. **E** [[Recover]] from the [[Card]] that provides it to the
	   target [[Card]], [[Recover#3]]
	3. **E** a [[Starter]] [[Card]]'s [[Source]] is its own [[Star]],
	   [[Starter#2.1]]; [[Mentor]] keeps a **Grow** inside one
	   [[Star]], [[Mentor#2]]; an [[Intercept]]'s [[Source]] is its
	   target, [[Intercept#2.2]]
	4. **E** [[Teleport]] has no route at all, [[Teleport#3]]; a
	   [[Hub]] is the [[Destination]] of [[Research]] without taking
	   part, [[Research#4]]
4. **Range is always a requirement**, [[PerformAction#4]], except:
	1. **E** [[Card]]s in the [[Destination]], [[PerformAction#4.5]]
	2. **E** an [[Explore]] of a bordering [[Hidden]] [[Sector]], and
	   the [[Hidden]] [[Sector]] at the end of a route,
	   [[Explore#5.1]]
	3. **E** a [[Colony]] into or out of the [[World slot]] takes
	   [[Range]] 1 inside its own [[Star]], where [[Distance]] is 0,
	   [[Star#4.3]], [[Distance#Notes#1]]
	4. **E** **Warp Gate** sets a [[Distance]] of 2 whatever the
	   route, [[GalaxyDeck]] [[Monolith]]s 4
5. **A Supporter gives one Ability, a Direct participant all**,
   [[PerformAction#2]], except:
	1. **E** a [[Supporter]] reaches with its [[Range]] without
	   spending its one [[Ability]], [[Support#1.2]], and a
	   [[Supporter]] from [[Hand]] adds its [[Range]] to its
	   [[Group]], [[Range#4]] (S:65)
	2. **E** a defending [[Supporter]] adds its whole [[Defense]], the
	   [[Plus]] included, [[Defense#5]]
	3. **E** [[Exhaust]] gives a [[Supporter]] all its
	   [[Ability|Abilities]], [[Exhaust#2]]
	4. **E** a combined print is one [[Ability]], [[Ability#6]]
6. **After the Action the Participants Deplete**, [[PerformAction#6]],
   [[Deplete#1]]; the fates differ:
	1. **E** a [[Unit]] [[Direct participant]] that moved or fought
	   holds its [[Slot]], [[Move#6]], [[Combat#9.4]]; a [[Field]]
	   [[Starter]] [[Deplete]]s anyway, [[Starter#2.3]]
	2. **E** [[Settle]]'s [[Ship]] goes to a [[Factory]] pile,
	   [[Settle#3]]; [[Debt]]'s [[Card]] is [[Destroy]]ed,
	   [[Debt#2]]; [[Exhaust]]'s is [[Destroy]]ed or [[Damaged]],
	   [[Exhaust#3]]; [[MinusDeplete]] keeps one, a [[Hand]] [[Card]]
	   on top of the [[Reserve]], [[MinusDeplete#2]]
	3. **E** [[NovaBomb]]'s [[Card]] leaves the game, the only
	   [[Card]] that does, [[NovaBomb#5]]; [[PlusPile]]'s goes into
	   [[Home]] for good as a pile, [[PlusPile#4]]
	4. **E** in [[Combat]] a [[Damaged]] [[Participants|Participant]]
	   doesn't [[Deplete]]; a [[Retreat]]ing one only [[Deplete]]s,
	   a retreating [[Defender]]'s face-up [[Unit]]s go to
	   [[Discard]], [[Retreat#3]]
	5. **E** an [[Immediate]] is no [[Action]], yet its [[Card]]
	   [[Deplete]]s at once, [[Immediate#3]]
7. **Cost**: one word, many formulas:
	1. **P** the [[Price]]: [[Create]], [[Research]], [[Explore]] and
	   [[Barrier]] of a [[Sector]]; half of it, rounded up:
	   [[Upgrade]]; half and +1 for a [[Structure]]'s [[Strong]]
	   [[End]]: [[Recover#4]]; twice: [[Contact#5]]; the [[Price]] of
	   one [[End]]: [[Assimilate#5]]
	2. **P** the [[Level]]: [[Recycle]], [[Hijack]] per [[Card]],
	   [[Defection]]; the total [[Level]] of a [[Star]]: [[NovaBomb]]
	3. **P** 1 per [[Card]]: [[Manage]], a move between
	   [[Laboratory]] piles; none: [[Move]], [[Landing]], [[Attack]]
	4. **E** learned after the start: [[Explore#7]], [[Contact#5]],
	   [[NovaBomb#4]], against [[PerformAction#Notes#2]]
	5. **E** [[Upgrade]] on a [[Structure]]'s [[Weak]] [[End]] costs 1
	   less and comes [[Depleted]], [[Upgrade#Notes#2]]

## Card patterns

The [[Deck]] states its patterns in [[Deck#Notes#1]]; these
[[Card]]s or [[Type]]s break them.

1. **Price** is the [[Strong]] [[Level]] + 1, [[Deck#Notes#1.6]],
   except:
	1. **P** a [[Card]] 1/0 costs 1, a [[Tool]] its [[Level]], a
	   [[Hyperstructure]] its [[Level]] with [[ExtraPrice]] 0 and two
	   [[Create]]s summing 7, 11, 15
	2. **P** the [[ExtraPrice]]s: a [[Ship]] `+1/+2`, so its [[Size]]
	   doesn't change with a rotation, [[Deck#Notes#1.3]]; a [[Hero]],
	   [[Base]] or [[Colony]] `+1/+1`; a [[Tool]] and a [[Ship]] 1/0
	   `+0/+1`; a [[Hyperstructure]] `+0/+0`; the [[Galaxy]]'s
	   [[Event]]s `+1/+2` as [[Ship]]s, [[Derelict]]s `+0/+1` as
	   [[Tool]]s
2. **Prerequisites**: each [[End]]'s [[Level]] − 2 of its [[Class]],
   the [[Strong]] [[End]]'s alone where both share a [[Class]],
   [[GalaxyDeck#3]]. Four [[Card]]s break it:
	1. **P** [[Ship]] 8M `<< *4c *4s *6m`, by the rule `*6m *5s`: it
	   follows the **Crown** rule of [[Deck#Notes#1.5]], [[Level]] 6
	   of its [[Class]] and 4 of two others
	2. **P** the other **Crowns** don't follow [[Deck#Notes#1.5]]:
	   [[Base]] 8C `*6c *5s`, [[Hyperstructure]] 8P `*6p *5s`,
	   [[Hero]] 8S `*6s *5m`, two pairs; by [[GalaxyDeck#3]] the
	   [[Base]] and the [[Hyperstructure]] would need `*6c`, `*6p`
	3. **P** [[Base]] 6S `*4s *4p`, by the rule `*4s`
3. **Actor Ends**, [[Deck#Notes#1.1]]: Primary [[Power]], Secondary
   `+1` or a [[Technology]]:
	1. **P** the [[Weak]] [[End]] of a [[Ship]] 2/1 or 4/3 gives two
	   [[Plus]]es of [[Power]], `+1s +1s`, `+2c +1c`, the [[Strong]]
	   [[End]] a [[Power]] and a [[Technology]]
	2. **P** a [[Hero]]'s Primary is one more than a [[Ship]]'s,
	   [[Deck#Notes#1.4]], the same at both [[End]]s; a [[Ship]]'s
	   [[Weak]] Primary equals its [[Strong]] one
	3. **P** the Queen pattern, [[Deck#Notes#1.9]],
	   [[TertiaryAbility#3]]: a [[Hero]] 4/3 keeps a [[Technology]] of
	   its [[Class]] from a [[Hero]] 2/1, but the [[Hero]]es 6/5 and
	   8/7 print one [[Technology]] per [[End]] and keep none:
	   **Envoy**, **Defection**, **Invent**, **FieldRepair**,
	   **UnifiedTheory**, **Counterintelligence**
	4. **E** only [[Hero]]es print a [[TertiaryAbility]],
	   [[TertiaryAbility#3]]
4. **Structure Ends**, [[Deck#Notes#1.2]]: Primary a [[Technology]] or
   a non-[[Power]] [[Plus]], Secondary [[Power]] on the [[Strong]]
   [[End]], a [[Base]]'s the [[Strong]] [[Level]] − 1,
   [[Deck#Notes#1.7]]:
	1. **P** [[Base]] 6S and 8C give no [[Power]]: `PlusPile`,
	   `Heritage` alone, by the pattern +5s and +7c
	2. **P** [[Base]] 4P has no [[Technology]]: `+3l +3p / +1l`
	3. **P** a spent [[Weak]] [[End]] on two [[Structure]]s,
	   `(Starter)` of [[Base]] 2C and `(PlusHero)` of
	   [[Hyperstructure]] 6C, [[PlusHero#4]]; every other
	   [[Structure]] keeps its [[Technology]] on the [[Weak]] [[End]]
	4. **E** a [[Hyperstructure]]'s Secondary is [[Energy]], `+1e`,
	   `+2e`, not [[Power]]
5. **Classes and Ends**: an [[Actor]]'s two [[End]]s differ in
   [[Class]], a [[Structure]]'s are one, [[Class#4]]:
	1. **P** a [[Tool]] is a [[Unit]] with one [[Class]] on both
	   [[End]]s, like a [[Structure]], and a [[Weak]] [[End]] that
	   gives nothing, [[Deck#Notes#1.8]]
	2. **I** the **Crowns** are four [[Type]]s, [[Ship]] 8M, [[Base]]
	   8C, [[Hyperstructure]] 8P, [[Hero]] 8S: the [[Culture]] one is
	   [[Industrial]], built and handled by [[Production]],
	   [[Class#5]], [[Class#6]]
6. **Levels by Type**, [[Deck#Notes#4]]: a [[Ship]], [[Hero]] and
   [[Base]] climb to 8:
	1. **P** a [[Colony]] ends at 4, a [[Tool]] at 2, a
	   [[Hyperstructure]] starts at 4; a [[Base]] above 2 is one per
	   [[Level]] and [[Class]]
	2. **E** a [[World]] and a [[Monolith]] never reach 8,
	   [[GalaxyDeck#Notes#7]]
7. **Galaxy prints** spell what the [[Deck]] abbreviates:
	1. **P** [[World]] 4/3 prints `+3defence`, `+1goods`, `+1power`,
	   `+3capacity`, `+3range`, [[World]] 6S `+1energy`; the [[Deck]]
	   prints `+1d`, `+1g`, `+1l`, `+1r`, `+1e`, [[Deck#2.2]], and
	   spells **Defense** in American
	2. **E** `+1power` is a [[Plus]] of any [[Class]], [[GalaxyDeck]]
	   [[World]]s 3, and the `+1m` of an [[Event]]'s or an
	   [[Objective]]'s [[Weak]] [[End]] is of another [[Class]] than
	   its [[End]], [[Plus#3.1]]: every other [[Power]] [[Plus]] is of
	   its [[End]]'s [[Class]]
	3. **P** a [[World]] 2/1 gives its [[Ability]] on both [[End]]s, a
	   [[World]] 4/3 a weaker one on the [[Weak]] [[End]], a [[World]]
	   6/5 nothing there
	4. **C** the catalog of [[Technology]] lists [[Recall]] and
	   [[Forecast]] at [[Level]] 1 on a [[Tool]], the [[Derelict]]s
	   print them at 2; the catalog names Player, not [[Galaxy]], for
	   most of the [[Technology|Technologies]] only the [[Galaxy]]
	   prints (P:69g)
8. **E** flavour names: [[Explore]] prints **Recon** on a
   [[Military]] [[End]], **Survey** is its [[Science]] name,
   [[Recover]] prints **Fix**, [[Navigation]] **Navi**; only **Recon**
   is told in [[Deck#Notes#8]]

## Card Types and Roles

1. **Tool** is a [[Unit]] that is not an [[Actor]], [[Tool#3]]:
	1. **E** it starts no [[Action]], gives no [[Control]], is
	   captured as a [[Structure]], doesn't move on its own
	2. **E** it takes off only as [[Cargo]] of a [[Ship]]'s
	   [[Takeoff]], [[Tool#4]], every other [[Unit]] by itself
	3. **E** any face-up [[Ship]] carries it, whatever its [[Class]],
	   [[Tool#5]]: [[Class]] handling covers only [[Structure]]s
	4. **E** [[Hidden]] it plays as an [[Actor]]: [[Control]],
	   [[Range]] 1, [[Size]] 9, [[Tool#Notes#4]]
	5. **I** it counts for no [[GalacticDiaspora|Galactic Diaspora]],
	   which takes an [[Actor]] or a [[Structure]],
	   [[GalacticDiaspora#2]]
2. **Hero**:
	1. **E** only a [[PlusHero]] [[Create]]s one, never a
	   [[Social hub]], [[PlusHero#2]], yet its [[Research]],
	   [[Manage]] and **Grow** stay at the [[Social hub]],
	   [[PlusHero#Notes#4]] (I:123, I:124)
	2. **E** a [[Hero]] in [[History]] is no [[Leader]], [[History#5]]
	3. **E** any [[Ship]] carries it, [[Card]] table, as a [[Tool]]
3. **Hyperstructure**, [[Hyperstructure]]:
	1. **E** two [[Origin]]s; built by two [[Create]]s in one [[Star]]
	   and [[Turn]], the first [[Social]] though its [[Weak]] [[End]]
	   is above [[Level]] 1, against [[Create#3]]
	2. **E** never [[Destroy]]ed, moved or [[Upgrade]]d; [[Damaged]]
	   again it stays [[Damaged]], against [[Damaged#3]]
	3. **E** never [[Cargo]], [[Card]] table
	4. **E** a [[Faction]] **possesses** it, a [[State]] of its own,
	   [[Hyperstructure#5]], not [[ControlledBy]] or [[ActiveFor]]
4. **Colony in the World slot**, [[Star#4]]:
	1. **E** never [[Destroy]]ed, [[Damaged]] again it stays
	   [[Damaged]]; never shifted by [[Manage]]; in or out only as
	   [[Cargo]] with [[Range]] 1
	2. **I** the [[World slot]] is a [[Structure]] [[Slot]] outside
	   the rows: never overlapped, never overlapping, [[Slot#5]]
	3. **E** [[Recycle]] can't take it, [[Recycle#2.1]]
5. **Objective**:
	1. **C** an [[Agenda]] is never on the [[Field]] or in [[Hand]],
	   [[Agenda#2]], [[Card]] table; a [[Galaxy]] [[Objective]] is a
	   [[Base]] standing in a [[Star]], [[Galaxy#2]],
	   [[GalaxyDeck#Notes#2.3]] (P:69b)
	2. **E** it scores from [[History]], off the [[Field]], and its
	   [[Strong]] [[Level]], not its current one, [[GalaxyDeck#4]]
6. **Event**:
	1. **C** a [[Card]] [[Type]], [[Event#1]], and a [[Galaxy]]
	   [[Ship]], [[Event#3]]; the [[Card]] table lists no [[Event]]
	2. **E** it works only shown from [[Hand]] as an [[Immediate]],
	   though it is no [[Technology]], [[Event#8]]
	3. **E** a happened [[Event]] goes to the [[GalaxyScrap]], the
	   [[Galaxy]]'s [[Factory]], undamaged, [[GalaxyScrap#3]]
7. **Galaxy Types**: the [[Galaxy]] follows every rule of a
   [[Faction]], [[Galaxy#1]], except:
	1. **E** a [[World]] gives no [[Control]], "the one exception",
	   [[World#5]]
	2. **E** an [[Ancient]]'s [[Strong]] [[End]] is always
	   [[Military]], [[Ancient#2]]: no other [[Type]] fixes a
	   [[Class]]
	3. **E** a [[Derelict]] is recruited by [[Culture]] [[Power]] or
	   [[Explore]], [[Derelict#3]], a mechanic no other [[Card]] has
	   (P:69f)
	4. **E** a [[Monolith]] is never built, [[Monolith#Notes#2]]
	5. **E** no [[Hand]] and no [[Turn]]; the rival plays it and knows
	   its [[Hidden]] [[Card]]s, [[Galaxy#4]]; it acts only on a wake,
	   [[Galaxy#5]]
	6. **E** its [[Prerequisites]] are met by all [[Faction]]s
	   together, once, at the first show, [[Galaxy#7.2]]; a player's
	   by its own [[Faction]] at each [[Research]]
	7. **E** it hides its [[Card]]s at will, [[Galaxy#7.1]], where a
	   player needs [[Stealth]], "the only way", [[Stealth#Notes#1]]
8. **Structure Range 0**:
	1. **E** a [[Structure]] supports from another [[Star]] only in a
	   [[Group]] with an [[Actor]], [[Support#Notes#2]]
	2. **E** a [[Hidden]] [[Structure]] doesn't move, [[Hidden#3.3]]
9. **C** [[Trait]] and [[NoSupport]] are rules of `core` that no
   [[Card]] prints (S:52)

## Control and capture

1. **Control** has two levels, [[ControlledBy#2]]:
	1. **E** [[Occupation]] adds a third above **Actor**,
	   [[Occupation#2]]
	2. **E** [[Envoy]], a [[World]] and a face-up [[Tool]] give none
	3. **E** a [[Hidden]] [[Unit]] gives **Actor** by its [[Back]],
	   even a [[Tool]], [[Hidden#3.1]]
2. **A Card is controlled by its Faction**, [[ControlledBy#4]],
   except:
	1. **E** a non-[[Actor]] or [[Damaged]] [[Card]] in a [[Star]] of
	   another [[Faction]] serves that [[Faction]]
	2. **E** a [[Card]] in a [[Home]] serves that [[Home]]'s
	   [[Faction]]: a stolen one in [[History]], a mercenary in
	   [[Hand]]; taken off, the mercenary is its own color's again,
	   [[Recover#Notes#4]]
	3. **E** a [[World]] in a [[Disputed]] [[Star]] is nobody's,
	   [[World#Notes#2]]
3. **Control comes from the Cards in a Star**, [[ControlledBy#3]],
   but:
	1. **E** a [[Takeoff]] can't break a tie, [[Takeoff#2]]: the
	   [[Card]]s it brings count for nothing until an [[Action]]
	2. **E** a [[Disputed]] [[Star]] captures nothing,
	   [[ControlledBy#Notes#3]]
4. **A Star ActiveFor a Faction is its to use**, [[ActiveFor#3]],
   but:
	1. **E** [[Goods]] are never spent at a [[Disputed]] [[Star]],
	   [[Goods#5.4]], though it is the [[Source]] of [[Action]]s and
	   takes [[Takeoff]]s
	2. **E** no [[Structure]] is [[Create]]d into a [[Wild]] [[Star]],
	   [[Wild#4]], though it may be [[ActiveFor]] the builder; a
	   [[Colony]] carried in fills its [[World slot]],
	   [[Wild#Notes#4]]
5. **E** the **Fallen** checks come at two moments: no [[Star]] at
   the start of the [[Turn]], no [[Leader]] at **Check**,
   [[PaxGalactica#3]]

## Combat

1. **Combat power**: an attacker its [[Military power]], a defender
   its [[Defense]], [[Combat#8]]:
	1. **E** [[Defense]] is the [[Level]] for a [[Military]] [[Card]],
	   1 for another in a [[Star]], 0 for another from [[Hand]],
	   [[Defense#3]]; the attack of a non-[[Military]] [[Card]] is 0
	   without a printed `+1m`, [[Combat#Notes#3]]
	2. **E** a [[Hidden]] [[Card]] [[Boost]]s up to 1, [[Combat#6.2]]
	3. **E** a tie goes to the [[Defender]], [[Combat#8.3]]
	4. **C** [[Siege#3]]: [[Depleted]] [[Structure]]s defend with 0;
	   [[Siege#Notes#2]]: [[Military]] [[Card]]s still defend with
	   their [[Level]]. A [[Depleted]] [[Military]] [[Base]] is both
2. **The Attacker selects the defending Direct participants**,
   [[Combat#2.2]], with other sources:
	1. **E** at an [[Academy]] from the [[Defender]]'s [[Discard]],
	   [[Reserve]] or [[Hand]], blindly, [[Academy#2]]: the only
	   [[Combat]] that reaches [[Home]] piles
	2. **I** a [[Megacademy]] is "a full **Social hub**", not an
	   [[Academy]]: whether [[Academy#2]] reaches its piles is unsaid
	3. **E** [[Decapitation]]: one [[Hero]], no other
	   [[Direct participant]] of the [[Defender]], [[Decapitation#4]]
	4. **E** an [[Intercept]] selects only the [[Card]]s that came
	   in, [[Intercept#2.3]]
3. **The Combat's aftermath**, [[Combat#9]]-12:
	1. **E** a [[Retreat]] loses as by a **Rout**, yet nothing is
	   [[Damaged]], [[Retreat#3]]
	2. **E** a [[Raid]]'s winners stay home, [[Raid#2]]
	3. **E** a [[Damaged]] [[Supporter]] from [[Hand]] lands in the
	   target [[Star]], the only way a [[Hand]] [[Card]] reaches the
	   [[Field]] without a [[Takeoff]], besides [[Teleport]];
	   without a [[Slot]] it is [[Destroy]]ed, [[Combat#11.3]]
	4. **E** [[Boarding]] and [[Salvage]] act on [[Card]]s
	   [[Damaged]] in it
4. **E** an [[Attack]] on [[Damaged]] [[Card]]s is a [[Combat]] of its
   own: nobody defends, 1 [[Military power]] [[Destroy]]s one,
   [[Damaged#7]]
5. **E** a [[Boost]] comes when its [[Card]] is added, [[Combat#6]];
   a selected defender is added by nobody (I:111)
6. **E** a [[Hidden]] [[Card]] taking part in a [[Combat]] is revealed
   at the reveal, not at the start, [[Hidden#4.1]]
7. **E** a third party joins only with an active [[Military]]
   [[Actor]] in the [[Star]], [[Combat#4.1]]
8. **E** [[NovaBomb]] [[Destroy]]s without a [[Combat]]: no defense,
   [[NovaBomb#Notes#2]]

## Damage and destruction

1. **Damaged again is Destroyed**, [[Damaged#3]], except:
	1. **E** a [[Colony]] in the [[World slot]], [[Star#4.4]], and a
	   [[Hyperstructure]], [[Hyperstructure#7]]: [[Scuttle]] and
	   [[NovaBomb]] only damage them
2. **Destroy puts a Card on a Factory pile of its own Faction**,
   [[Destroy#1]]:
	1. **E** a [[Galaxy]] [[Card]] goes to the [[GalaxyScrap]],
	   [[GalaxyScrap#3]]
	2. **E** [[Defection]] and [[Boarding]] [[Destroy]] the rival
	   [[Card]] and take the own copy from anywhere in the piles,
	   against the top [[Card]] rule of [[Factory#3]],
	   [[Laboratory#3]]; [[Invent]] too
3. **A Damaged Card is no Participant**, [[Damaged#6]], yet:
	1. **E** anybody's is [[Cargo]], [[Damaged#8]]: the only rival
	   [[Card]]s a player moves without [[Hijack]]
	2. **E** its [[Size]] is its [[Weak]] [[End]]'s, not the [[End]]
	   in use, [[Size#3]]
	3. **E** it doesn't land, [[Landing#5]]
4. **Repair** comes by five roads, each with its own reach:
	1. **E** [[Recover]], any [[Damaged]] [[Card]]: an [[Actor]] to
	   [[Discard]], a [[Structure]] flipped in place, either [[End]]
	2. **E** [[FieldRepair]], an [[Industrial]] [[Card]] at
	   **Restore**, in place of the [[Restore]]
	3. **E** **Golden Age**, one per [[Faction]]
	4. **P** [[Megacademy]] provides [[Recover]] and [[Upgrade]],
	   [[MegaYard]] only [[Recover]], [[Megacademy#2]],
	   [[MegaYard#2]]: the two big [[Hub]]s are not alike
	5. **E** [[Heritage]] counts [[Damaged]] [[Card]]s for
	   [[GalacticDiaspora|Galactic Diaspora]], [[Heritage#2]]

## Movement and routes

1. **What a route can't pass** differs by blocker and by route:
	1. **E** a [[Void]], a [[Supernova]], a [[WarpStorm|Warp storm]]
	   and a [[Hidden]] [[Sector]] block every route
	2. **E** a [[BlackHole|Black hole]] blocks only routes of moving
	   [[Card]]s, others pass it at [[Length]] 0, [[BlackHole#2]]-4
	3. **E** [[Pinning]] stops only moving [[Card]]s, [[Pinning#2]];
	   [[Jamming]] stops every [[Range]] check, [[Jamming#3]]
	4. **E** the way through: [[Navigation]] passes a [[Void]] and
	   passes or enters a [[Nebula]], [[Jump]] one [[Hidden]]
	   [[Sector]], [[Cloak]] a lone picket, [[Teleport]] everything;
	   nothing passes a [[Supernova]] or a [[WarpStorm|Warp storm]]
	5. **E** a [[Nebula]] needs [[Navigation]] to be entered, a
	   [[Void]] only to be passed
2. **Who pins**: a face-up [[Military]] [[Actor]], [[Pinning#1]], and:
	1. **E** a [[Structure]] with [[Guard]]; never a [[Hidden]]
	   [[Card]] or an [[Envoy]], nor its [[Group]]; [[Cloak]] needs
	   two
3. **Distance**: the [[Tile]]s but the first, [[Distance#1]]:
	1. **E** a [[HyperPass|Hyper pass]] connects to every other one,
	   [[HyperPass#2]]
	2. **E** a **Warp Gate** fixes it at 2, a [[BlackHole|Black
	   hole]] counts 0
4. **Cargo by Class handling**, [[Card#3]], [[Class#5]]: a
   [[Structure]] by a [[Ship]] whose [[Class]] handles it, but:
	1. **E** any [[Ship]] carries a [[Hero]], a [[Tool]] or a
	   [[Hidden]] [[Unit]]; never a [[Hyperstructure]]
	2. **E** [[Goods]] go with any face-up [[Ship]], not a [[Hidden]]
	   one, [[Goods#3]]; [[Energy]] at [[Takeoff]] with any
	   [[Actor]], a [[Hidden]] one too, [[Goods#7]],
	   [[Hidden#Notes#1.3]]
	3. **E** a [[Hidden]] [[Card]] carries as a [[Hero]], no [[Cargo]]
	   of its own, [[Move#5.3]], and weighs 9, [[Hidden#3.4]]
5. **Card values by Back**: a [[Hidden]] [[Card]] has [[Range]] 1,
   [[Capacity]] 1 and [[Size]] 9 whatever it is, [[Hidden#3.2]]: one
   more set of values to learn

## Sectors

1. **Strong face to Weak face, the Length the same**, [[Sector#11]]:
	1. **E** a [[Belt]] and a [[Nebula]] get 1 shorter, a [[Quasar]]
	   loses its [[Length]] as a [[BlackHole|Black hole]]
	2. **E** a [[HyperPass|Hyper pass]] flips every laid one at once,
	   [[HyperPass#3]], every other [[Tile]] only itself
	3. **E** a [[Pulsar]] born of a [[HyperPass|Hyper pass]] is a
	   [[Weak]] face that keeps beaming and never flips,
	   [[Pulsar#4]]
	4. **E** the [[Duel]] lays 8 [[Tile]]s on their [[Weak]] face at
	   the start, [[SpaceBag#7]], every other [[Tile]] is laid
	   [[Strong]]
2. **Restore**:
	1. **E** a [[Sector]] is never restored for free, only by
	   [[Manage]], [[Restore#3]]
	2. **E** a [[Manage]] of any [[Class]] but [[Military]] restores
	   it, [[Sector#12]]: [[Military]] handles [[Actor]]s,
	   [[Class#5]], this is the one place a [[Class]] is shut out of a
	   [[Manage]] by name
3. **A Sector's Plus of Power**, [[Sector#8]]:
	1. **E** a [[Supernova]] gives +1 to any [[Class]],
	   [[Supernova#4]]; a [[Pulsar]] +1 only to [[Science]],
	   [[Pulsar#3]]
4. **Deposits**:
	1. **E** a [[Card]]'s [[Deposit]] is never used up, a
	   [[Sector]]'s flips once taken, [[Deposit#5]]
	2. **E** a [[Resource]] [[Plus]] pays nothing when its [[Card]]
	   joins, [[Plus#4]], every other [[Plus]] does
5. **Revealing**:
	1. **E** an [[Explore]] draws 2 [[Tile]]s and lays one,
	   [[SpaceBag#3]]; a [[Relic]] is not laid, it draws
	   [[Galaxy]] [[Card]]s and goes back, [[Relic#2]]
	2. **E** [[Scan]] reveals one more for free, [[Jump]] reveals by a
	   [[Move]]
	3. **E** a [[Supernova]] can't be explored or [[Barrier]]ed,
	   [[Supernova#3]], [[Barrier#4]]; **Darkness** hides every
	   [[Sector]] but a [[Void]]
6. **I** [[Price]] is derived on a [[Card]], printed on a [[Sector]],
   [[Price#1]]

## Resources and economy

1. **Spending Goods**, [[Goods#5]]: at the [[Source]] or the
   [[Destination]], but in a [[Combat]] the [[Defender]]'s at the
   target and the [[Attacker]]'s at its [[Source]], at a
   [[Takeoff]] at its [[Star]], never at a [[Disputed]] one, and
   [[Logistics]] at every [[Group]]'s [[Star]]
2. **Energy**:
	1. **E** [[Energy]] taken by an [[Action]] can't [[Boost]] it,
	   [[Boost#6]]
	2. **E** at most a [[Hand]] size of [[Token]]s, checked when an
	   [[Action]] ends, [[Energy#7]]; [[Goods]] are capped by **Star
	   Capacity** instead, [[Goods#6]]
3. **Where Goods arrive** differs by [[Action]]: [[Extract]] at the
   [[Source]], from a [[Sector]] at the [[Star]] its route ends,
   [[Extract#4.3]]; [[Recycle]] at the [[Destination]],
   [[Recycle#5.3]]; [[Raid]] and [[Smuggle]] at the [[Source]];
   [[Salvage]] at the target [[Star]]; [[Trade]] as the players
   agree
4. **E** [[Takeoff]] [[Boost]]s only [[Capacity]], [[Takeoff#5]]

## Turn and timing

1. **Restore**: one [[Structure]] a [[Turn]], [[Turn#6]]:
	1. **E** [[Festival]] every one in its [[Star]], [[FieldRepair]]
	   a repair in its place, a [[Plus]] [[Restore]] more
2. **Draw**:
	1. **E** the first player starts with 3 [[Card]]s, [[Setup#2.1]]
	2. **E** [[Standby]] keeps one [[Card]], [[Standby#2]];
	   [[Token]]s stay, [[Energy#5]]
	3. **E** a player can't discard at will, [[Discard#3]], but
	   [[Disrupt]] makes the rival do it
3. **Immediates**: at any time of the player's activity,
   [[Immediate#2]]:
	1. **E** [[Retreat]] only in a [[Combat]]; [[Counterintelligence]]
	   at the rival's [[Turn]], outside the player's activity
	2. **C** [[Stealth]] at [[Takeoff]] [[Deplete]]s the [[Card]]
	   taking off into [[Discard]] (I:126)
4. **E** [[Takeoff]] is no [[Action]]: no [[Cost]], any number, the
   [[Card]] acts in the same [[Turn]], [[Takeoff#4]]

## Building

1. **Create** at a [[Hub]] of the [[Card]]'s [[Origin]], [[Hub#2]],
   except:
	1. **E** a [[Social]] [[Card]] only when its [[Weak]] [[End]] has
	   [[Level]] 1, [[Create#3]]; an [[Industrial]] one at any
	   [[Level]]
	2. **E** a [[Hero]] at a [[PlusHero]]; a [[Hyperstructure]] in
	   two halves; with [[StellarForge]] its [[Social]] half at an
	   [[Industrial]] [[Hub]]
	3. **E** with no [[Hub]]: [[Settle]] from a [[Ship]],
	   [[Assimilate]], a **Grow** with [[Mentor]]
2. **Upgrade**, [[Upgrade#5]]:
	1. **E** **Grow** goes one [[Level]] up, **Enhance** any
	   [[Level]], a downgrade too
	2. **E** a [[World]] the player's [[Faction]] controls is
	   upgraded as an own [[Card]], [[Upgrade#5.1]]
	3. **E** [[Retool]] turns a [[Tool]] into a [[Ship]], against
	   "the same [[Type]]", [[Upgrade#3]]
	4. **E** [[EfficientUpgrade]] costs 1 less
	5. (I:107, open) the [[End]] that gives [[Upgrade]] may decide
	   **Grow** or **Enhance**
3. **Is a Hub a Participant?**
	1. **C** [[Research#4]]: the [[Hub]] needn't take part;
	   [[PlusHero#3]]: it takes part in the [[Create]];
	   [[Upgrade#5.2]]: a [[Hub]] doesn't upgrade itself, as if it
	   took part
4. **C** a **Science hub**, [[Class#6]], [[Upgrade#2]]: no [[Card]]
   carries one, and "a [[Science]] [[Recover]]" of [[Class#6]] can't
   be, [[Recover]] is [[Culture]] and [[Production]]
5. **C** **Settlers** moves [[Structure]]s into the [[Discard]],
   against [[Structure#2.2]] (I:128)
6. **E** a [[Laboratory]] move costs 1 [[Power]] whatever
   [[Action]] makes it, [[Laboratory#4]]

## Technology kinds

1. **Variants of a Basic Action** are [[TechnologyAction]]s, a
   change of an [[Action]] is a [[TechnologyModifier]]:
	1. **I** [[Siege]], [[Raid]] and [[Decapitation]] are "an
	   [[Attack]] ..." as [[Action]]s of their own; [[Cloak]],
	   [[Jump]], [[Tactics]] change a [[Move]] or an [[Attack]] as
	   modifiers. [[Smuggle]] and [[Sell]] are [[Trade]]s,
	   [[Export]] "a [[Move]] of [[Goods]]"
	2. **C** a [[TechnologyModifier]] changes a rule "for better",
	   [[TechnologyModifier#1]]: [[Envoy]] takes [[Control]] away
2. **Hubs**: a [[Hub]] is a kind of [[Technology]] that provides
   [[Create]], [[Hub#2.1]]:
	1. **C** [[PlusHero]] is a **Social Hub** in the catalog and
	   never one by [[PlusHero#2]] (I:124)
	2. **E** [[FloatingFactory]] works only in its [[Ship]]'s
	   [[Star]], a [[Hub]] that moves
3. **C** [[Starter]] names a [[Technology]] and the first
   [[Participants|Participant]] of every [[Action]] (S:32)

## Goal and scoring

1. **Victory points** are the [[Level]]s of [[Social]] [[Card]]s on
   the [[Field]], [[VictoryPoints#1]], and:
	1. **E** a claimed [[Objective]] adds its [[Strong]] [[Level]]
	   from [[History]], **Monuments** 2 for each
	   [[Hyperstructure]], [[VictoryPoints#3]]
	2. **E** an [[Event]] compares only face-up [[Card]]s,
	   [[Event#6]]; [[Twilight]] counts achievements before the
	   [[Hidden]] [[Card]]s are revealed, [[VictoryPoints#2]]
2. **Twilight** has two triggers with two verdicts:
	1. **E** an achievement: most achievements, then
	   [[VictoryPoints]], [[Goal#6]]; the first [[Level]] 8
	   [[Event]]: the most [[VictoryPoints]], [[Event#9]]
3. **Achievements** read the [[Field]] in four ways:
	1. **E** [[GalacticDiaspora|Galactic Diaspora]] needs no
	   [[Control]] and no [[World]] counts, [[World#Notes#3]];
	   [[Envoy]] counts, [[Heritage]] adds the wrecks
	2. **E** [[KardashevAscension|Kardashev Ascension]] asks 7
	   [[Hyperstructure]]s of a deck that has 6: the seventh is a
	   rival's or a [[Monolith]], [[KardashevAscension#Notes#3]]
	3. **E** [[Singularity]] takes the bar from the [[Faction]] deck
	   as dealt; [[UnifiedTheory]] counts for [[Prerequisites]], not
	   for it, [[UnifiedTheory#3]]
	4. **E** [[PaxGalactica|Pax Galactica]] wins at once, the others
	   trigger [[Twilight]], [[Goal#3]]
4. **Tech level**, [[TechLevel]]:
	1. **E** a [[Field]] [[Card]] shows its [[End]] in use, a [[Home]]
	   [[Card]] either [[End]], [[TechLevel#5]]: a [[Depleted]]
	   [[Structure]] lowers its own [[Faction]]'s [[TechLevel|Tech
	   level]], [[Singularity#Notes#3]]
	2. **E** a [[Card]] shown from the [[Reserve]] is searched and the
	   [[Reserve]] shuffled, [[TechLevel#3]]

## Candidates to unify

The irregularities that cost most memory for least play, to weigh one
by one:

1. **The Prerequisites of the Crowns and of Base 6S**: one rule,
   [[GalaxyDeck#3]] or [[Deck#Notes#1.5]], for all four **Crowns**
2. **Base 6S and 8C** without [[Power]], **Base 4P** without a
   [[Technology]]: print by the pattern or state the exception in
   [[Deck#Notes#1.7]]
3. **The Hero 6/5 and 8/7** break the Queen pattern: keep a lower
   [[Technology]] as a [[TertiaryAbility|Tertiary]] or drop the
   pattern's claim
4. **The Galaxy's Plus spelling**: `+3d`, `+1g`, `+1l`, `+3r`, `+1e`
   as in the [[Deck]]
5. **Route blockers**: one scope for all, every route or moving
   [[Card]]s only; a [[BlackHole|Black hole]] alone lets some routes
   through
6. **Never Destroyed**: the [[World slot]] [[Colony]] and the
   [[Hyperstructure]] share the rule, one page could own it
7. **The Class of Move**, the **Science hub**, the [[Megacademy]]'s
   [[Academy]] defense, [[Siege]] on a [[Depleted]] [[Military]]
   [[Base]], the [[Hub]] as a [[Participants|Participant]]: gaps to
   settle in the [[Backlog]]
8. **Megacademy and MegaYard**: both [[Recover]] and [[Upgrade]], or
   say why the yard doesn't upgrade
9. **Agenda and Event in the Card table**: the [[Galaxy]]'s
   [[Objective]] stands on the [[Field]], the [[Event]] is a
   [[Ship]]; the table and [[Agenda#2]] lag (P:69)
