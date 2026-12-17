---
status: issues
scope: duel
aliases: [Crown, Starting cards]
---

1. **Deck** lists the [[Card]]s of the Human and the Alien
   [[Faction]], one line per [[Card]]: the two are symmetric, the same
   [[Card]]s by values, only the color and design of the [[Faction]]
   differ
2. A line is the [[Card]] in [[Notation]]:
	1. Full name: [[Type]] letter, then each [[End]], [[Strong]]
	   first, as printed: [[Level]] + [[ExtraPrice]] and [[Class]]
	   letter, m [[Military]], c [[Culture]], p [[Production]], s
	   [[Science]]
	2. Then what each [[End]] gives, apart by `/`: [[PrimaryAbility]],
	   then [[SecondaryAbility]], then [[TertiaryAbility]], apart by
	   spaces; a [[Plus]] always with its sign, [[Power]] `+2m`,
	   `+1d` [[Defense]], `+1r` [[Range]], `+1l` [[Capacity]], one
	   with no letter by its word capitalized, `+1Draw`,
	   [[Technology]] by name, a combined [[Ability]] joined by `+`,
	   a spent [[Ability]] in brackets: printed grey, it gives
	   nothing, `(PlusHero)`, `(+1Draw)`, `-` an [[End]] that gives
	   nothing
	3. Then `<<` the [[Prerequisites]] as [[Level]] and [[Class]]
	   pairs, `*2m`, same for both [[End]]s
	4. `2×` - two copies
3. [[Card]] name is [[Type]] with [[Strong]] [[End]] [[Level]] and
   [[Class]]
4. A [[Card]] has its [[Weak]] [[End]] one [[Level]] below its
   [[Strong]] [[End]]: 1/0, 2/1, 4/3, 6/5, 8/7
5. Every [[Class]] has as many [[End]]s at each [[Level]] as any other
   [[Class]]
6. Every [[Class]] has one [[Level]] 8 [[Card]], its **crown**
7. **Starting cards** are the [[Ship]]s 1/0, see [[Setup]]
8. **Tools** are the [[Card]]s of the [[Tool]] [[Type]], four 1/0
   and four 2/1, one of each [[Class]] at each [[Level]], see
   [[Tool]]

```text
S1+0m/0+1c:    +1m                   / -
S1+0c/0+1m:    +1c                   / -
S1+0p/0+1s:    +1p                   / -
S1+0s/0+1p:    +1s                   / -
S2+1m/1+2s:    +1m Retreat           / +1s +1s
S2+1c/1+2m:    +1c Settle            / +1m +1m
S2+1p/1+2c:    +1p Extract           / +1c +1c
S2+1s/1+2p:    +1s Explore           / +1p +1p
S4+1m/3+2c:    +2m Disrupt           / +2c +1c            << *2m *1c
S4+1p/3+2s:    +2p Settle            / +2s +1s            << *2p *1s
S4+1s/3+2m:    +2s Exhaust           / +2m +1m            << *2s *1m
S6+1m/5+2s:    +3m Siege             / +3s Jump           << *4m *3s
S6+1p/5+2c:    +3p Boarding          / +3c Settle         << *4p *3c
S8+1m/7+2s:    +4m Decapitation      / +4s Barrier        << *4c *4s *6m

H2+1m/1+1c:    +2m Recon             / +2c Upgrade
H2+1c/1+1p:    +2c Fix               / +2p Upgrade
H2+1p/1+1s:    +2p Fix               / +2s Extract
H2+1s/1+1m:    +2s Recycle           / +2m Stealth
H4+1m/3+1p:    +3m Disrupt Stealth   / +3p Fix Upgrade    << *2m *1p
H4+1c/3+1s:    +3c Fix Upgrade       / +3s Navi Recycle   << *2c *1s
H4+1s/3+1m:    +3s Navi Extract      / +3m Hijack Recon   << *2s *1m
H6+1c/5+1m:    +4c Envoy             / +4m Defection      << *4c *3m
H6+1s/5+1p:    +4s Invent            / +4p FieldRepair    << *4s *3p
H8+1s/7+1m:    +5s UnifiedTheory     / +5m Counterintelligence << *6s *5m

B2+1m/1+1m:    Hijack +1m            / Hijack
B2+1c/1+1c:    Starter +1c           / (Starter)
B2+1p/1+1p:    Shipyard +1p          / Shipyard
B2+1s/1+1s:    Recycle +1s           / Recycle
B4+1p/3+1p:    +3l +3p               / +1l                << *2p
B6+1m/5+1m:    Jamming +5m           / Jamming +3d        << *4m
B6+1s/5+1s:    PlusPile              / PlusPile           << *4s *4p
B8+1c/7+1c:    Heritage              / Heritage           << *6c *5s

C2+1m/1+1m:    Explore +2m           / Explore
C2+1c/1+1c:    Academy +2c           / Academy
C2+1p/1+1p:    Extract +2p           / Extract
C2+1s/1+1s:    Explore +2s           / Explore
C4+1m/3+1m:    Raid +4m              / Raid +2d           << *2m
C4+1c/3+1c:    Contact +4c           / Contact            << *2c

HS4+0c/3+0c:   Megacademy +1e        / Megacademy         << *2c
HS4+0p/3+0p:   MegaYard +1e          / MegaYard           << *2p
HS4+0s/3+0s:   Navigation +1e        / Navigation         << *2s
HS6+0p/5+0p:   DysonCollector +1e    / DysonCollector     << *4p
HS6+0c/5+0c:   PlusHero +1e          / (PlusHero)         << *4c
HS8+0p/7+0p:   StellarForge +2e      / StellarForge       << *6p *5s

T1+0m/0+1m:    +1m                   / -
T1+0c/0+1c:    +1c                   / -
T1+0p/0+1p:    +1p                   / -
T1+0s/0+1s:    +1s                   / -
T2+0m/1+1m:    +2m                   / -
T2+0c/1+1c:    +2c                   / -
T2+0p/1+1p:    +2p                   / -
T2+0s/1+1s:    +2s                   / -
```

#### Notes

1. Patterns are where the values start, not formulae: a
   [[Card]]'s [[Class]]es, [[Level]]s, [[Ability|Abilities]] and
   [[Prerequisites]] aren't bound to each other, playtest tunes each
   [[Card]] on its own, see [[Playtest]]; a [[Card]] off its pattern
   is a value to know, not a fault to fix:
	1. [[Actor]]s: Primary is [[Power]], Secondary is `+1` or
	   [[Technology]], a [[Technology]] on both [[End]]s from
	   [[Level]] 6, [[End]]s have different [[Class]]es
	2. [[Structure]]s: Primary is [[Technology]] or a non-[[Power]]
	   [[Plus]] at both [[End]]s, Secondary is [[Power]] at [[Strong]]
	   [[End]] only, both [[End]]s have the same [[Class]]: a
	   [[Depleted]] [[Structure]] keeps the [[Technology]] but gives
	   no [[Power]]; a [[Military]] [[Weak]] [[End]] defends with 1
	   less than its [[Strong]] [[End]], by a Secondary [[Plus]]
	   [[Defense]] on a 4/3 and a 6/5, see [[Defense#3]]; a
	   [[Hyperstructure]]'s Secondary is [[Energy]] instead, `+1e` on
	   a 4/3 and a 6/5, `+2e` on an 8/7
	3. [[Ship]] [[End]]s have equal [[Level]] + ExtraPrice, so
	   [[Size]] doesn't change with rotation
	4. [[Ship]] Primary is half the [[Strong]] [[Level]], [[Hero]]
	   Primary one more, at both [[End]]s, above 1/0
	5. A **Crown** needs [[Level]] 6 of its [[Class]] and [[Level]] 4
	   of two other [[Class]]es: three [[Card]]s shown, see
	   [[TechLevel|Tech level]]
	6. [[Price]] of a [[Card]] is its [[Strong]] [[Level]] + 1: 3, 5,
	   7, 9; a [[Card]] 1/0 costs 1; a [[Hyperstructure]] has
	   [[ExtraPrice]] 0, both [[Create]]s cost 7 for a 4/3, 11 for a
	   6/5, 15 for an 8/7
	7. [[Base]] Secondary is the [[Strong]] [[Level]] − 1 and
	   [[Colony]] Secondary equals the [[Strong]] [[Level]]
	8. [[Tool]]s: Primary [[Power]] only, its [[Strong]] [[Level]] on
	   the [[Strong]] [[End]], nothing on the [[Weak]] [[End]], no
	   Secondary, both [[End]]s of one [[Class]] and the same [[Size]]
	9. [[Hero]]es grow as the Queen in chess: a [[Hero]] [[End]] 4/3
	   keeps a [[Technology]] of a [[Hero]] [[End]] 2/1 of its
	   [[Class]], its [[TertiaryAbility|Tertiary]], and adds a new
	   one, its Secondary; a [[Culture]] or [[Production]] [[End]]
	   keeps both of its [[Class]]
2. Each [[Strong]] [[Level]] from 2 holds fewer [[Card]]s than the
   one below, 16, 12, 8, 4, like the Trade Deck of Star Realms above
   cost 2: big [[Card]]s are few, decisive and contested. The
   [[Ship]]s 1/0 and all [[Tool]]s, 4 and 8, are out of that count,
   added for the starting deck
3. [[End]]s balance the [[Class]]es, not [[Strong]] [[End]]s: an
   [[Actor]]'s [[Weak]] [[End]] is of another [[Class]], a [[Card]]
   shows either [[End]], one in each check, see
   [[TechLevel|Tech level]]
4. [[Ship]], [[Hero]] and [[Base]] climb to [[Level]] 8 by
   [[Upgrade]], a [[Colony]] [[End]]s at [[Level]] 4. The six
   [[Hyperstructure]]s spread over the [[Level]]s as the [[Card]]s
   do, three 4/3, two 6/5 and one 8/7, built by their own rule:
	1. Wonders come through the whole game, as in 7 Wonders and
	   Through the Ages: an early one costs 7, the last 15
	2. A [[Hyperstructure]] carries a [[Technology]] worth keeping for
	   good, a [[Hub]] or a rule for the whole [[Faction]]: the
	   [[Hub]]s [[Megacademy]] and [[MegaYard]] are never
	   [[Destroy]]ed, a rival [[Damaged|Damages]] or captures one
	3. A [[Technology]] of its own [[Star]] or a narrow one is on a
	   [[Base]] a rival can [[Destroy]]: [[Jamming]], [[Heritage]],
	   and [[PlusPile]], which takes its [[Card]] off the [[Field]]
5. The **Crowns** are the [[Card]]s of [[Singularity]]. Reaching all
   four takes both [[Origin]]s and both [[Hub]]s
6. **Starting cards** and [[Tool]]s are like Scouts and Vipers of Star
   Realms, see [[Setup]]. The [[Tool]]s are in the **Deck**: with
   the same [[Back]] as the other [[Card]]s of the [[Faction]] a
   shuffle doesn't tell them apart
7. [[Technology]] [[Class]]es and scopes are in [[Technology]]
8. [[Explore]] on a [[Military]] [[End]] is printed as **Recon**
9. Human and Alien are for even, [[Symmetric]] games: every
   [[Technology]] of the **Deck** serves both. Later [[Faction]]s will
   be [[Asymmetric]], with decks and [[Technology|Technologies]] of
   their own
10. A combined print, joined by `+`, is one [[Ability]]: no **Deck**
    [[Card]] prints one now, [[Hero]] 4C [[Strong]] prints `Fix` and
    `Upgrade` as two, its Secondary and its
    [[TertiaryAbility|Tertiary]]
11. The [[Weak]] [[End]] `0+1` of a [[Card]] 1/0 tells its
    [[Strong]] [[End]]: one [[Level]] more, and for a [[Ship]] the
    same [[Size]] 1, see the patterns. [[Level]] 0 meets no
    [[Prerequisites]], but it has a [[Class]]: any [[Actor]] starts
    any [[Action]], and a [[Manage]] it starts pays in the [[Power]]
    of that [[Class]], see [[Manage#4]]
