---
status: living
scope: meta
---

# Engine gaps

What the engine and the client don't play of the rules yet, and the
readings they chose where a rule leaves a choice open, see
[[Backlog]] I:118. The engine plays every [[Technology]] printed on
the [[Deck]], see [[Duel]] 10; `PLAYED_ADVANCED` in
`packages/engine/src/cards.ts` lists the `advanced` ones it plays.

## Not played

1. **Technologies without a card**: no [[Deck]] [[Card]] prints them,
   so nothing can use them, see [[Technology]] Notes 1: [[Scuttle]],
   [[Smuggle]], [[Ambush]], [[Cloak]], [[Occupation]], [[Tactics]],
   [[Recall]], [[Trade]], [[Debt]], [[Export]], [[MinusDeplete]],
   [[Sell]], [[Assimilate]], [[Emulate]], [[Festival]], [[Mentor]],
   [[EfficientUpgrade]], [[Guard]], [[Logistics]], [[Salvage]],
   [[FloatingFactory]], [[Retool]], [[Forecast]], [[Scan]],
   [[Standby]], [[Xenoarchaeology]], [[Espionage]], [[GreatLibrary]],
   [[MinusRequirement]], [[SensorArray]], [[Legacy]] and
   [[NovaBomb]]
2. **Out of the [[Duel]] scope**: the `events`, `objectives` and
   `politics` pages, [[GalaxyDeck]], [[GalaxyMove]], [[Event]]s,
   [[Relic]], [[Supernova]], [[Derelict]], [[Objective]]s,
   [[Politics]]; their own rules are open, see [[Backlog]] I:43,
   I:44, I:45, I:89
3. **[[Explore]] 10**: no [[Explore]] in a [[Combat]] reveals a
   rival's [[Hidden]] [[Card]]s, a [[Combat]] takes only adds, passes
   and a [[Retreat]]
4. **[[Pinning]] 1.2**: the rival can't allow a [[Group]] to pass, the
   engine has no way to ask it during the mover's [[Action]]
5. **[[PaxGalactica|Pax Galactica]] 5-6**: a **Fallen** [[Faction]]
   never stands again; in a [[Duel]] the first fall ends the game, so
   only games of 3 or more players miss it. [[Combat]] 4, more
   players joining a [[Combat]], waits for them too
6. **[[Counterintelligence]]** answers a [[Disrupt]] and the
   [[DeckBuilding|Draw]] [[Plus]] only, not a [[Retreat]] or a
   [[Stealth]] [[Takeoff]], and not another **Counterintelligence**
7. **The client** picks no [[Card]] below the top of a [[Laboratory]]
   pile for [[Invent]]: the [[Notation]] plays it,
   `Research with Invent: S4m@Lab1 -> Fac1`
8. **Open rulings** the engine waits for, see [[Backlog]]: I:107, an
   [[Upgrade]] from a [[Production]] or [[Culture]] [[End]], and
   I:111, the [[Boost]] of a [[Defender]] the [[Attacker]] selects
9. **[[Stealth]] 2**: no [[Immediate]] hides a [[Card]] on the
   [[Field]], only a [[Takeoff]] with the [[Hidden]] [[End]] up; a
   [[Tool]] takes off face up as [[Cargo]], never [[Hidden]] of
   [[Size]] 9, so the engine makes no [[Hidden]] [[Tool]]

## Readings chosen

Where a page leaves a choice open, the engine plays one reading; a
ruling replaces it.

1. **[[PlusPile|Plus Pile]] [[Cost]]** is 0, an `ASSUMPTION` in
   `scenario.ts`: the [[Card]] itself pays, [[Backlog]] I:94c
2. **[[Exhaust]]** overloads its own [[Card]]: a [[Supporter]] whose
   [[Ability]] in use gives **Exhaust** gives all its
   [[Ability|Abilities]]
3. **[[Boarding]]**: the engine picks the [[Ship]], the highest one
   the winner has a copy of, else the highest
4. **[[Raid]]**: the [[Attacker]] chooses at the declaration what a
   won **Raid** takes, the [[Goods]] by default when the target has
   some
5. **[[Jump]]**: only a [[Move]] out of [[Range]] jumps; the
   [[Hidden]] [[Sector]] passed counts its own [[Length]] and is
   revealed with its own [[Tile]], no draw of 2
6. **[[Hyperstructure]]**: one [[Create]] builds one half of one
   **Hyperstructure**, no other [[Card]] with it; a [[Social]] half
   not completed in the [[Turn]] is lost
7. **[[Barrier]]**: the [[Tile]] goes back into the bag, the bag is
   shuffled over the [[Hidden]] [[Sector]]s; a [[Void]] of the setup
   goes too, a `Nebula1r+1e` on its **Weak** face, see [[SpaceBag#7]]
8. **[[Intercept]]**: the [[Attacker]] starts with no [[Card]]s, it
   adds them in the rounds; a [[Structure]] of its own in that
   [[Star]] serves the new controller, see [[ControlledBy]] 4
9. **[[Counterintelligence]]**: the game waits for the rival only when
   it holds a [[Card]] that gives it, so the wait tells it has one
10. **[[Explore]] 9**: a **Recon** looks at the rival's [[Hand]] once,
    the record shows it to the explorer only
