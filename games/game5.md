---
status: draft
scope: playtest
---

# Game 5: Scholar 27-20 Gambler

[[Duel]] playtest round 2, game 5, 2026-11-13/14, seed 105, version
`duel-v2`. A (Scholar) wins 27-20 on [[VictoryPoints|Victory points]]
at the 40-[[Turn]] cap, no achievement on either side and no
[[Combat]] at all: the home [[Star]]s never found a route to each
other.
A held three of the four [[Crown]]s at the end, 8s, 8m and 8p, but
not 8c.

## Score

One line per [[Turn]], only what happened. `!` good, `!!` decisive,
`?!` dubious, `!?` interesting, as in chess.
[[VictoryPoints|Victory points]] on the last lines.

```text
  1. A  Create C2s@S00s5; Research C4s
  2. B  Create C2m@S21s5; Takeoff S2s S1p T1c
  3. A  Research H4s; Takeoff T1p S1p
  4. B  Create C2p@S21s2; Takeoff S2m S1m
  5. A  Research B4s; Takeoff T1m S1m
  6. B  Create C2s@S21s4
  7. A  Research S4s; Takeoff T1c T1s
  8. B  Manage C2c<->C2s Slots?!
  9. A  Research B4p Lab3->Lab1, B4c
 10. B  Research C4m
 11. A  Receive +1e; Create B4c@S00s2 Megacademy!; Grow C2s=>C4s; Takeoff S2m
 12. B  Grow C2m=>C4m
 13. A  Research S4p; Takeoff H2s; Grow H2s=>H4s
 14. B  Research C4c,C4p Lab4->Lab5
 15. A  Enhance S1m=>S4p; Research H6s; Manage H4s
 16. B  Recon S21o9=Asteroids+1
 17. A  Grow H4s=>H6s; Manage; Research S4m
 18. B  Research C4s
 19. A  Takeoff S1s; Enhance S1s=>S4m; Research H8s!
 20. B  Grow C2s=>C4s
 21. A  Research 4 Cards Lab->Lab3; Research B4p
 22. B  Research C4p
 23. A  Takeoff H6s; Grow H6s=>H8s!; Manage; Research 4 Cards Lab5->Lab1; Takeoff T1p
 24. B  Grow C2p=>C4p
 25. A  Research S6m; Takeoff S1c
 26. B  Research S4m
 27. A  Enhance S1c=>S6m; Research S6p Lab4->Lab3
 28. B  Enhance S2m=>S4m
 29. A  Research S8m!; Takeoff S2c
 30. B  Research C4c
 31. A  Enhance S2c=>S8m!; Research HS6m Lab1->Lab4
 32. B  Move S2s->S20
 33. A  Research HS8p with UnifiedTheory!?; Takeoff S4p S2p
 34. B  Survey S20o11=Space+1?!; Takeoff S1p S1c
 35. A  Research HS6c Lab1->Lab4; Manage H6s; Takeoff H2c T1p
 36. B  Research H4m
 37. A  Grow H2c=>H3c; Receive +1e
 38. B  Move S4m S1m->S20; Takeoff H2m
 39. A  Create HS8p@S00s4 twice!!; Takeoff H8s S2m                             27-18
 40. B  Takeoff H2c                                                            27-20
```

## Record

```text
Game: Duel, playtest round 2, game 5, 2026-11-13, seed 105, duel-v2
Player A: Scholar (Opus), Human, home S00
Player B: Gambler (Sonnet), Alien, home S21
Stars: S00 home A 5+5, S21 home B 5+5, S11 Wild 5+5, S10 Wild 5+3, S12 Wild 5+3, S01 Wild 3+5, S20 Wild 3+5
Setup A: C2c@S00s1, B2p@S00s2, HW2s@S00w
Setup B: C2c@S21s1, B2p@S21s2, HW2s@S21w
# RG5-1: Starting cards are S1m/0s, S1c/0m, S1p/0c, S1s/0p
# RG5-3: piles as each player ordered them
A Reserve Heroes H2s, H2c; Fac1 H2m H2p, Fac2 C2s C2m, Fac3 B2s B2m, Fac4 B2c C2p
A Lab1 C4s C4c C4p C4m, Lab2 H4s H6s H8s H4c H4p H4m H6c, Lab3 B4s B4p B4c B4m, Lab4 S4s S4p S4m S4c S6m S6p S8m, Lab5 HS6s HS6p HS6c HS6m HS8p HS8c
B Reserve Heroes H2m, H2c; Fac1 H2p H2s, Fac2 B2m B2c B2s, Fac3 C2m C2p C2s; Lab default (Lab1 Ships, Lab2 Heroes, Lab3 Bases, Lab4 Colonies, Lab5 Hyperstructures)
Hands: A draws 3, B draws 5 (StartDraw)

# RG5-4: slot 1 is the lowest, slot k is overlapped while slot k-1 holds a Card
# RG5-5: each player picks the Slots of its starting Structures
Setup A Slots: C2c@S00s1, B2p@S00s3
Setup B Slots: C2c@S21s1, B2p@S21s3
```

### Turns 1 to 4

Both open on [[Culture]]: A [[Create]]s a C2s and [[Research]]es C4s
at once, B builds two home [[Colony|Colonies]] and fills its [[Unit]]
row by [[Takeoff]]; its first try, a [[Tool]] as [[Starter]], is
invalid.

```text
1.0 A Energy: 0
1.1 A Create at Academy: C2s@Fac2 -> S00s5 << 3c
    H2c@Hand:2c + C2c@S00s1:Academy+2c = 4c
    H2c->Discard, C2c=>C1c
1.2 A Research at Archive: C4s@Lab1 -> Fac2 << 5s *2s
    Hand[S1s:1s + H2s:2s] + S00[C2s@s5:Explore+2s+*2s + HW2s@w:Archive+1e] = 5s *2s
    S1s,H2s->Discard, C2s=>C1s, HW2s=>HW1s; +1e -> Energy 1
1.3 A Draw: S2m,S1p,S2c,T1s,T1p
1.4 A Restore: C1c=>C2c, C1s=>C2s, HW1s=>HW2s

2.0 B Energy: 0
# invalid: Create with T1c@Hand as Starter, a Tool is no Actor
2.1 B Create at Academy: C2m@Fac3 -> S21s5 << 3c
    S2c@Hand:1c + C2c@S21s1:Academy+2c = 3c
    S2c->Discard, C2c=>C1c
# RG5-6: any number of Takeoffs, one Card each
2.2 B Takeoff: S2s -> S21u1
2.3 B Takeoff: S1p -> S21u2
2.4 B Takeoff: T1c -> S21u3
2.5 B Draw: T1s -> Discard; T1m,S1c,H2c,S2m,S1m
2.6 B Restore: C1c=>C2c

3.0 A Energy: 1
3.1 A Research at Archive: H4s@Lab2 -> Fac1 << 5s *2s *1c
    Hand[S1s/2m:1s + T1s:1s + S2c:*2c] + S00[C2s@s5:Explore+2s+*2s + HW2s@w:Archive+1e] +1e = 5s *2s *1c
    S2m,T1s,S2c->Discard, C2s=>C1s, HW2s=>HW1s; Energy 1
3.2 A Takeoff: T1p -> S00u1
3.3 A Takeoff: S1p -> S00u2
3.4 A Draw: T1m,S2p,S2s,S1c,S1m
3.5 A Restore: C1s=>C2s, HW1s=>HW2s

4.0 B Energy: 0
4.1 B Create at Academy: C2p@Fac3 -> S21s2 << 3c
    S1c@Hand:1c + C2c@S21s1:Academy+2c = 3c
    S1c->Discard, C2c=>C1c
4.2 B Takeoff: S2m -> S21u4
4.3 B Takeoff: S1m -> S21u5
4.4 B Draw with Shuffle: H2c,T1m -> Discard; T1p,S2p,H2m,S1s, Shuffle, T1s
4.5 B Restore: C1c=>C2c
```

### Turns 5 to 8

A [[Research]]es a [[Laboratory]] [[Card]] every [[Turn]] with the
[[Archive]], C2s and the [[Homeworld]]'s +1e. B makes one [[Action]] a
[[Turn]] and two invalid plays on [[Turn]] 8 ([[Hero limit]], [[Tool]]
as [[Starter]]).

```text
5.0 A Energy: 1
5.1 A Research at Archive: B4s@Lab3 -> Fac3 << 5s *2s
    S2s@Hand:1s + S00[C2s@s5:Explore+2s+*2s + HW2s@w:Archive+1e] +2e = 5s *2s
    S2s->Discard, C2s=>C1s, HW2s=>HW1s; Energy 0
5.2 A Takeoff: T1m -> S00u3
5.3 A Takeoff: S1m -> S00u4
5.4 A Draw with Shuffle: S2p,S1c -> Discard; T1c, Shuffle, S2s,T1s,S2c,H2s
5.5 A Restore: C1s=>C2s, HW1s=>HW2s

6.0 B Energy: 0
# invalid: Create without the Academy among its participants
6.1 B Create at Academy: C2s@Fac3 -> S21s4 << 3c
    H2m@Hand:2c + C2c@S21s1:Academy+2c = 4c
    H2m->Discard, C2c=>C1c
6.2 B Draw with Shuffle: T1p,S2p,S1s,T1s -> Discard; H2c,T1m,S2c,S1c, Shuffle, T1p
6.3 B Restore: C1c=>C2c

7.0 A Energy: 0
7.1 A Research at Archive: S4s@Lab4 -> Fac4 << 5s *2s *1p
    Hand[S2s:1s + H2s:2s] + S00[C2s@s5:Explore+2s+*2s + S1p@u2:*1p + HW2s@w:Archive+1e] = 5s *2s *1p
    S2s,H2s,S1p->Discard, C2s=>C1s, HW2s=>HW1s; Energy 1
7.2 A Takeoff: T1c -> S00u2
7.3 A Takeoff: T1s -> S00u5
7.4 A Draw: S2c -> Discard; S1s,H2c,S1c,S2m,S2p
7.5 A Restore: C1s=>C2s, HW1s=>HW2s

8.0 B Energy: 0
# invalid: Create at Academy: H2p@Fac1, B is at the Hero limit (H2c, H2m active)
# invalid: Receive with T1m@Hand as Starter, a Tool is no Actor
8.1 B Manage: S21[C2c@s1 + C2s@s4] -> S21[C2c@s4 + C2s@s1] << 2c
    Hand[S1c:1c + S2c:1c] = 2c; S1c,S2c->Discard
8.2 B Draw with Shuffle: H2c,T1m,T1p -> Discard; S1s,H2m,S2p,T1s, Shuffle, H2c
```

### Turns 9 to 12

A builds B4c, the [[Megacademy]], and [[Grow]]s C2s to C4s: its
[[Science]] engine is complete. B [[Research]]es C4m and [[Grow]]s C2m
into it.

```text
9.0 A Energy: 1
# invalid: Upgrade with Grow from H2c/1p@Hand:Upgrade, a Production End
# RG5-7: an Upgrade from a Production End only Enhances
9.1 A Research at Archive: B4p@Lab3 -> Lab1 << 1s
    S1s@Hand:1s + HW2s@S00w:Archive+1e = 1s
    S1s->Discard, HW2s=>HW1s; Energy 2
9.2 A Research at Archive: B4c@Lab3 -> Fac1 << 5s *2c
    S1s/2m@Hand:1s + S00[C2s@s5:Explore+2s+2e + C2c@s1:Academy+2c+*2c + HW1s@w:Archive] = 5s *2c
    S2m->Discard, C2s=>C1s, C2c=>C1c; Energy 0
9.3 A Draw with Shuffle: S2p,H2c,S1c -> Discard; Shuffle, S1p,S1s,S2c,S2p,S2m
9.4 A Restore: C1s=>C2s, C1c=>C2c, HW1s=>HW2s

10.0 B Energy: 0
# invalid: Research of C4s@Lab4, not the top Card of the pile
10.1 B Research at Archive: C4m@Lab4 -> Fac3 << 5s *2m
     Hand[S1s:1s + T1s:1s] + S21[C2s@s1:Explore+2s + C2m@s5:*2m + HW2s@w:Archive+1e] +1e = 5s *2m
     S1s,T1s->Discard, C2s=>C1s, C2m=>C1m, HW2s=>HW1s; Energy 0
10.2 B Draw with Shuffle: H2m,S2p,H2c -> Discard; S2c,T1p,S1c,T1m, Shuffle, H2m
10.3 B Restore: C1s=>C2s, C1m=>C2m, HW1s=>HW2s

11.0 A Energy: 0
11.1 A Receive: +1e
     S1s@Hand + HW2s@S00w:+1e = +1e; S1s->Discard, HW2s=>HW1s; Energy 1
11.2 A Create at Shipyard: B4c@Fac1 -> S00s2 << 5p
     Hand[S2p:1p+1e + S1p:1p] + S00[B2p@s3:Shipyard+1p + T1p@u1:1p] = 5p
     S2p,S1p,T1p->Discard, B2p=>B1p; Energy 0
11.3 A Upgrade with Grow at Megacademy: C2s@S00s5 => C3s << 2c
     S2c@Hand:1c + S00[C2c@s1:Academy+2c + B4c@s2:Megacademy] = 3c
     S2c->Discard, C2c=>C1c, B4c=>B3c, C2s->Fac2
11.4 A Takeoff: S2m -> S00u1
11.5 A Draw with Shuffle: S2s,H2s,H2c,S1c, Shuffle, S2p
11.6 A Restore: C3s=>C4s, B3c=>B4c, HW1s=>HW2s

12.0 B Energy: 0
# invalid: Grow with H2m@Hand:2c+Upgrade (a Supporter gives one Ability) and C2c@S21s4:+2c (overlapped)
12.1 B Upgrade with Grow at Academy: C2m@S21s5 => C3m << 2c
     Hand[H2m:Upgrade + S2c:1c + S1c:1c] + C2c@S21s4:Academy = 2c
     H2m,S2c,S1c->Discard, C2c=>C1c, C2m->Fac3
12.2 B Draw with Shuffle: T1p,T1m -> Discard; S1s,T1s,S2p,H2c, Shuffle, S1c
12.3 B Restore: C1c=>C2c, C3m=>C4m
```

### Turns 13 to 16

A starts the [[Hero]] climb: H2s taken off and Grown to H4s at the
[[Megacademy]], S1m Enhanced to S4p, H6s Researched. B reorders its
[[Laboratory]] (RG5-9) and makes the game's first [[Explore]], an
[[Asteroids]] next to S21.

```text
13.0 A Energy: 0
# RG5-8: a Supporter from Hand gives its Level for a Prerequisite as its one Ability; A wrote S2s:1s+*1s, C4s gives the *1s
13.1 A Research at Archive: S4p@Lab4 -> Fac4 << 5s *1s *2p
     Hand[S2s:1s + S2p:*2p] + S00[C4s@s5:+3r+4s+*4s + HW2s@w:Archive+1e + S2m@u1] = 5s *1s *2p
     S2s,S2p,S2m->Discard, C4s=>C3s, HW2s=>HW1s; Energy 1
13.2 A Takeoff: H2s -> S00u1
13.3 A Upgrade with Grow at Megacademy: H2s@S00u1 => H3c << 2c
     Hand[S1c:1c + H2c:2c] + B4c@S00s2:Megacademy = 3c
     S1c,H2c->Discard, B4c=>B3c, H2s->Fac1
13.4 A Draw with Shuffle: S1s,S1p,T1p,S2c, Shuffle, H2c
13.5 A Restore: C3s=>C4s, HW1s=>HW2s, C1c=>C2c

14.0 B Energy: 0
# RG5-9: one Research moves several Cards between Laboratory piles, 1s each
14.1 B Research at Archive: C4c,C4p@Lab4 -> Lab5 << 2s
     Hand[S1s:1s + T1s:1s] + HW2s@S21w:Archive+1e = 2s
     S1s,T1s->Discard, HW2s=>HW1s; Energy 1
14.2 B Draw with Shuffle: S2p,H2c,S1c -> Discard; T1m,S2c,T1p,H2m, Shuffle, S1c
14.3 B Restore: HW1s=>HW2s

15.0 A Energy: 1
15.1 A Upgrade with Enhance at Shipyard: S1m@S00u4 => S4p << 3p
     Hand[H2c/1p:Upgrade + S1p:1p+1e + T1p:1p] + B1p@S00s3:Shipyard = 3p
     H2c,S1p,T1p->Discard, S1m->Fac2; Energy 0
15.2 A Research at Archive: H6s@Lab2 -> Fac1 << 7s *4s *3p
     S1s@Hand:1s + S00[C4s@s5:+3r+4s+*4s + T1s@u5:1s + S4p@u4:*4p + HW2s@w:Archive+1e] +1e = 7s *4s *3p
     S1s,T1s,S4p->Discard, C4s=>C3s, HW2s=>HW1s; Energy 0
15.3 A Manage: H3c@S00u1 => H4s << 1c
     S2c@Hand:1c = 1c; S2c->Discard
15.4 A Draw with Shuffle: S2m,S2p,S1c,S2s, Shuffle, S2c
15.5 A Restore: C3s=>C4s, HW1s=>HW2s, B3c=>B4c

16.0 B Energy: 1
# invalid claim: H2m@Hand:2m+Explore, a Supporter gives one Ability; read as H2m:Explore
16.1 B Explore with Recon: S21o9 => Asteroids+1r << 2m
     Hand[H2m:Recon + T1m:1m + S2c/1m:1m] = 2m
     drawn Asteroids+1r (Price 2) and Space+5r (Price 6), Space+5r back to the bag
     H2m,T1m,S2c->Discard
16.2 B Draw with Shuffle: T1p,S1c -> Discard; H2c,S1s,T1s,S2p, Shuffle, S2c
16.3 B Restore: none needed
```

### Turns 17 to 20

A [[Grow]]s H4s to H6s, then sends H6s to [[Discard]] to give *6s for
H8s, the first [[Crown]] in the [[Factory]]. RG5-10: a [[Starter]] of
any [[Class]] starts a [[Research]]. B [[Research]]es C4s and
[[Grow]]s into it.

```text
17.0 A Energy: 0
17.1 A Upgrade with Grow at Megacademy: H4s@S00u1 => H5p << 3c
     Hand[S1c:1c + S2c:1c] + S00[C2c@s1:Academy+2c + B4c@s2:Megacademy] = 4c
     S1c,S2c->Discard, C2c=>C1c, B4c=>B3c, H4s->Fac1
17.2 A Manage: H5p@S00u1 => H6s << 1c
     S1c/2p@Hand:1c = 1c; S2p->Discard
17.3 A Research at Archive: S4m@Lab4 -> Fac4 << 5s *1c *2m
     Hand[S2s:1s + S2m:*2m] + S00[C4s@s5:+3r+4s + C1c@s1:*1c + HW2s@w:Archive+1e] = 5s *1c *2m
     S2s,S2m->Discard, C4s=>C3s, HW2s=>HW1s; Energy 1
17.4 A Draw: S4p,S1s,H2c,S1p,T1p
17.5 A Restore: C3s=>C4s, HW1s=>HW2s, C1c=>C2c

18.0 B Energy: 1
18.1 B Research at Archive: C4s@Lab4 -> Fac4 << 5s *2s
     Hand[S1s:1s+1e + T1s:1s] + S21[C2s@s1:Explore+2s + HW2s@w:Archive+1e] = 5s *2s
     S1s,T1s->Discard, C2s=>C1s, HW2s=>HW1s; Energy 1
18.2 B Draw with Shuffle: H2c,S2p,S2c -> Discard; S1c,T1m,H2m,T1p, Shuffle, S2c
18.3 B Restore: C1s=>C2s, HW1s=>HW2s

19.0 A Energy: 1
19.1 A Takeoff: S1s -> S00u4
19.2 A Upgrade with Enhance at Shipyard: S1s@S00u4 => S4m << 3p
     Hand[H2c/1p:Upgrade + S1p:1p+1e + T1p:1p] + B1p@S00s3:Shipyard = 3p
     H2c,S1p,T1p->Discard, S1s->Fac2; Energy 0
# RG5-10: any Actor from Hand may start any Action; only Manage and Receive take the Starter's Class
19.3 A Research at Archive: H8s@Lab2 -> Fac1 << 9s *4m *4p *6s
     S4p@Hand:*4p + S00[H6s@u1:4s+*6s + C4s@s5:+3r+4s + S4m@u4:*4m + HW2s@w:Archive+1e+1e] = 9s *4m *4p *6s
     S4p,H6s,S4m->Discard, C4s=>C3s, HW2s=>HW1s; Energy 0
19.4 A Draw with Shuffle: T1s, Shuffle, S4p,S2m,S2p,S2s
19.5 A Restore: C3s=>C4s, HW1s=>HW2s, B3c=>B4c

20.0 B Energy: 1
20.1 B Upgrade with Grow at Academy: C2s@S21s1 => C3s << 2c
     Hand[H1c/2m:Upgrade + S1c:1c + S2c:1c] + C2c@S21s4:Academy = 2c
     H2m,S1c,S2c->Discard, C2c=>C1c, C2s->Fac3
20.2 B Draw with Shuffle: T1m,T1p -> Discard; S1s,H2c,S2p,T1s, Shuffle, T1p
20.3 B Restore: C3s=>C4s, C1c=>C2c
```

### Turns 21 to 24

A shuffles eight [[Laboratory]] [[Card]]s for 1s each and [[Grow]]s
H6s to H8s, the [[Science]] [[Crown]] on the [[Field]] ([[Turn]] 23).
B [[Grow]]s C2p into C4p, MegaYard.

```text
21.0 A Energy: 0
21.1 A Research at Archive: S4c@Lab4 -> Lab3, H4c@Lab2 -> Lab3, H4p@Lab2 -> Lab3, H4m@Lab2 -> Lab3 << 4s
     Hand[S1s/2m:1s + T1s:1s + S3s/4p:2s] + HW2s@S00w:Archive+1e = 4s
     S2m,T1s,S4p->Discard, HW2s=>HW1s; Energy 1
21.2 A Research at Archive: B4p@Lab1 -> Fac2 << 5s *2p
     Hand[S2s:1s + S2p:*2p] + S00[C4s@s5:+3r+4s + HW1s@w:Archive] = 5s *2p
     S2s,S2p->Discard, C4s=>C3s; Energy 1
21.3 A Draw: H2c,H6s,T1p,S1p,S2c
21.4 A Restore: C3s=>C4s, HW1s=>HW2s, B1p=>B2p

22.0 B Energy: 1
22.1 B Research at Archive: C4p@Lab5 -> Fac4 << 5s *2p
     Hand[S1s:1s + S2p:*2p] + S21[C4s@s1:+3r+4s + HW2s@w:Archive+1e] = 5s *2p
     S1s,S2p->Discard, C4s=>C3s, HW2s=>HW1s; Energy 2
22.2 B Draw with Shuffle: H2c,T1s,T1p -> Discard; S1c,S2c,T1m,H2m, Shuffle, H2c
22.3 B Restore: C3s=>C4s, HW1s=>HW2s

23.0 A Energy: 1
23.1 A Takeoff: H6s -> S00u1
23.2 A Upgrade with Grow at Megacademy: H6s@S00u1 => H7m << 4c
     S2c@Hand:1c + S00[C2c@s1:Academy+2c+1e + B4c@s2:Megacademy] = 4c
     S2c->Discard, C2c=>C1c, B4c=>B3c, H6s->Fac1; Energy 0
23.3 A Manage: H7m@S00u1 => H8s << 1c
     H2c@Hand:2c = 2c; H2c->Discard
23.4 A Research at Archive: HS6s@Lab5 -> Lab1, HS6p@Lab5 -> Lab1, HS6c@Lab5 -> Lab1, HS6m@Lab5 -> Lab1 << 4s
     S1p@Hand + S00[C4s@s5:+3r+4s + HW2s@w:Archive+1e] = 4s
     S1p->Discard, C4s=>C3s, HW2s=>HW1s; Energy 1
23.5 A Takeoff: T1p -> S00u4
23.6 A Draw with Shuffle: S1c,S4m, Shuffle, T1s,S2s,S2m
23.7 A Restore: C3s=>C4s, HW1s=>HW2s, C1c=>C2c

24.0 B Energy: 2
24.1 B Upgrade with Grow at Academy: C2p@S21s2 => C3p << 2c
     Hand[H1c/2m:Upgrade + S1c:1c + S2c:1c] + C2c@S21s4:Academy = 2c
     H2m,S1c,S2c->Discard, C2c=>C1c, C2p->Fac3
24.2 B Draw with Shuffle: T1m,H2c -> Discard; S1s,S2p,T1p,T1s, Shuffle, H2m
24.3 B Restore: C3p=>C4p, C1c=>C2c
```

### Turns 25 to 28

A [[Research]]es S6m and [[Enhance]]s a Starting card into it; B
[[Research]]es S4m and [[Enhance]]s S2m into it. Neither side can
reach the other: the [[Void]]s around S11 and the [[Hidden]]
[[Space]]s close every route.

```text
25.0 A Energy: 1
25.1 A Research at Archive: S6m@Lab4 -> Fac4 << 7s *4m *3s
     Hand[S4m:*4m + S2s:1s + S1s/2m:1s + T1s:1s] + S00[C4s@s5:+3r+4s+*3s + HW2s@w:Archive+1e] = 7s *4m *3s
     S4m,S2s,S2m,T1s->Discard, C4s=>C3s, HW2s=>HW1s; Energy 2
25.2 A Takeoff: S1c -> S00u5
25.3 A Draw: S1p,H2c,S2p,S2c,S4p
25.4 A Restore: C3s=>C4s, HW1s=>HW2s, B3c=>B4c

26.0 B Energy: 2
26.1 B Research at Archive: S4m@Lab1 -> Fac4 << 5s *1c *2m
     Hand[S1s:1s + H2m:*2m] + S21[C4s@s1:+3r+4s + C2c@s4:*1c + HW2s@w:Archive+1e] = 5s *1c *2m
     S1s,H2m->Discard, C4s=>C3s, C2c=>C1c, HW2s=>HW1s; Energy 3
26.2 B Draw with Shuffle: S2p,T1p,T1s -> Discard; S1c,H2c,T1m,S2c, Shuffle, S1s
26.3 B Restore: C3s=>C4s, C1c=>C2c, HW1s=>HW2s

27.0 A Energy: 2
27.1 A Upgrade with Enhance at Shipyard: S1c@S00u5 => S6m << 4p
     Hand[H2c/1p:Upgrade + S4p:2p + S1p:1p + S2p:1p] + B2p@S00s3:Shipyard = 4p
     H2c,S4p,S1p,S2p->Discard, B2p=>B1p, S1c->Fac2
27.2 A Research at Archive: S6p@Lab4 -> Lab3 << 1s
     S2c@Hand + S00[C4s@s5:+3r+4s + HW2s@w:Archive+1e] = 4s
     S2c->Discard, C4s=>C3s, HW2s=>HW1s; Energy 3
27.3 A Draw with Shuffle: Shuffle, S4m,S2m,S2c,T1s,S2p
27.4 A Restore: C3s=>C4s, HW1s=>HW2s, B1p=>B2p

28.0 B Energy: 3
28.1 B Upgrade with Enhance at Shipyard: S2m@S21u4 => S4m << 3p
     H1p/2c@Hand:Upgrade + S21[S1p@u2:1p+1e + B2p@s3:Shipyard+1e] = 3p
     H2c,S1p->Discard, B2p=>B1p, S2m->Fac3; Energy 1
28.2 B Draw with Shuffle: S1c,T1m,S2c,S1s -> Discard; T1s,S2p,H2m,T1p, Shuffle, S2c
28.3 B Restore: B1p=>B2p
```

### Turns 29 to 32

A [[Research]]es S8m and [[Enhance]]s S2c into it, the second
[[Crown]] ([[Turn]] 31); its double [[Research]] is invalid (RG5-11).
B's first [[Move]], to S11, has no route; S2s goes to S20 instead.

```text
29.0 A Energy: 3
29.1 A Research at Archive: S8m@Lab4 -> Fac4 << 9s *4c *4s *6m
     Hand[S4m + S1s/2m:1s + T1s:1s] + S00[C4s@s5:+3r+4s+*4s+3e + B4c@s2:*4c + S6m@u5:*6m + HW2s@w:Archive+1e] = 9s *4c *4s *6m
     S4m,S2m,T1s,S6m->Discard, C4s=>C3s, B4c=>B3c, HW2s=>HW1s; Energy 1
29.2 A Takeoff: S2c -> S00u5
29.3 A Draw with Shuffle: S2p -> Discard; H2c,S4p,S1p,S2s, Shuffle, S6m
29.4 A Restore: C3s=>C4s, HW1s=>HW2s, B3c=>B4c

30.0 B Energy: 1
30.1 B Research at Archive: C4c@Lab5 -> Fac4 << 5s *2c
     Hand[S2c:*2c + T1s:1s] + S21[C4s@s1:+3r+4s + HW2s@w:Archive+1e] = 5s *2c
     S2c,T1s->Discard, C4s=>C3s, HW2s=>HW1s; Energy 2
30.2 B Draw: S2p,H2m,T1p -> Discard; T1m,S1s,S1c,H2c,S1p
30.3 B Restore: C3s=>C4s, HW1s=>HW2s

31.0 A Energy: 1
31.1 A Upgrade with Enhance at Shipyard: S2c@S00u5 => S8m << 5p
     Hand[H2c/1p:Upgrade + S4p:2p + S1p:1p + S1p/2s:1p] + S00[T1p@u4:1p + B2p@s3:Shipyard] = 5p
     H2c,S4p,S1p,S2s,T1p->Discard, B2p=>B1p, S2c->Fac2
# invalid: Research of HS6m@Lab1 -> Lab4 and HS6c@Lab1 -> Fac3 in one Action
# RG5-11: one Research moves one Card to the Factory, or Cards between Laboratory piles, not both
31.2 A Research at Archive: HS6m@Lab1 -> Lab4 << 1s
     S6m@Hand + S00[C4s@s5:+3r+4s + HW2s@w:Archive+1e] = 4s
     S6m->Discard, C4s=>C3s, HW2s=>HW1s; Energy 2
31.3 A Draw with Shuffle: S4m,S2p,S2m,T1s, Shuffle, S4p
31.4 A Restore: C3s=>C4s, HW1s=>HW2s, B1p=>B2p

32.0 B Energy: 2
# invalid: Move S2s from S21 to S11, no route (S21o11, S21o12 Voids, the rest Hidden)
32.1 B Move: S21[S2s@u1] -> S20[S2s@u1] << 2r
     S1s@Hand + S2s@S21u1:2r = 2r; S1s->Discard
32.2 B Draw with Shuffle: T1m,S1c,H2c,S1p -> Discard; Shuffle, T1p,H2c,H2m,S1c,S1p
32.3 B Restore: none needed
```

### Turns 33 to 36

[[UnifiedTheory|Unified Theory]] lets H8s give *6p, so A
[[Research]]es HS8p directly ([[Turn]] 33). B's [[Survey]] reveals
S20o11 and costs it S2s and S20. Told of the cap, A turns to
[[VictoryPoints|Victory points]] on [[Turn]] 35.

```text
33.0 A Energy: 2
33.1 A Research at Archive: HS8p@Lab5 -> Fac3 << 8s *4c *4s *6p
     Hand[S4m + S1s/2m:1s + T1s:1s] + S00[C4s@s5:+3r+4s+*4s + B4c@s2:*4c + H8s@u1:5s+UnifiedTheory+*6p + HW2s@w:Archive+1e] = 11s *4c *4s *6p
     S4m,S2m,T1s,H8s->Discard, C4s=>C3s, B4c=>B3c, HW2s=>HW1s; Energy 3
33.2 A Takeoff: S4p -> S00u4
33.3 A Takeoff: S2p -> S00u1
33.4 A Draw: T1p,S6m,H2c,S1p,S2s
33.5 A Restore: C3s=>C4s, HW1s=>HW2s, B3c=>B4c

34.0 B Energy: 2
# invalid: Explore with a remote S21 Group of Range 1 (C4s has Range 0, its +3r adds only in a Move), Distance at least 2
34.1 B Explore with Survey: S20o11 => Space+1r << 2s
     H2m@Hand:Explore + S2s@S20u1:1s+Explore+1e = 2s
     drawn Space+1r (Price 2) and BlackHole+6r (Price 8), BlackHole+6r back to the bag
     H2m,S2s->Discard; Energy 1
34.2 B Takeoff: S1p -> S21u1
34.3 B Takeoff: S1c -> S21u2
34.4 B Draw: T1p,H2c -> Discard; S2p,S2c,T1s,S1s,T1m
34.5 B Restore: none needed

35.0 A Energy: 3
35.1 A Research at Archive: HS6c@Lab1 -> Lab4 << 1s
     S2s@Hand:1s + S00[C4s@s5:+3r+4s + HW2s@w:Archive+1e + T1c@u2 + T1m@u3] = 5s
     S2s,T1c,T1m->Discard, C4s=>C3s, HW2s=>HW1s; Energy 4
35.2 A Manage: H6s@Fac1 -> Fac4 << 1c
     S0c/1p@Hand:0c + C2c@S00s1:Academy+2c = 2c; S1p->Discard, C2c=>C1c
35.3 A Takeoff: H2c -> S00u2
35.4 A Takeoff: T1p -> S00u3
35.5 A Draw with Shuffle: S6m -> Discard; Shuffle, T1m,T1c,T1s,S6m,S2s
35.6 A Restore: C3s=>C4s, HW1s=>HW2s, C1c=>C2c

36.0 B Energy: 1
36.1 B Research at Archive: H4m@Lab2 -> Fac1 << 5s *1p *2m
     Hand[S1s:1s + S2p:*1p] + S21[C4s@s1:+3r+4s + C4m@s5:*2m + HW2s@w:Archive+1e] = 5s *1p *2m
     S1s,S2p->Discard, C4s=>C3s, C4m=>C3m, HW2s=>HW1s; Energy 2
36.2 B Draw with Shuffle: S2c,T1s,T1m -> Discard; Shuffle, T1p,H2m,T1s,S2p,S2c
36.3 B Restore: C3s=>C4s, C3m=>C4m, HW1s=>HW2s
```

### Turns 37 to 40

A banks [[Energy]], then builds HS8p with two [[Create]]s and takes
H8s off again on [[Turn]] 39, +16 [[VictoryPoints|Victory points]]. B,
out of reach, can only take off a [[Hero]]. A wins 27-20 at the cap.

```text
37.0 A Energy: 4
37.1 A Upgrade with Grow at Megacademy: H2c@S00u2 => H3c << 2c
     S6m@Hand + S00[C2c@s1:Academy+2c + B4c@s2:Megacademy] = 2c
     S6m->Discard, C2c=>C1c, B4c=>B3c, H2c->Fac1
37.2 A Receive: +1e
     S2s@Hand:1s + HW2s@S00w:Archive+1e = +1e; S2s->Discard, HW2s=>HW1s; Energy 5
37.3 A Draw with Shuffle: T1m,T1c,T1s -> Discard; S1p,S2m,S4m,H8s, Shuffle, T1c
37.4 A Restore: C1c=>C2c, B3c=>B4c, HW1s=>HW2s

38.0 B Energy: 2
38.1 B Move: S21[S4m@u4 + S1m@u5] -> S20[S4m@u1 + S1m@u2] << 2r
     S2p@Hand + S21[S4m@u4:4r + S1m@u5:1r] = 5r; S2p->Discard
38.2 B Takeoff: H2m -> S21u4
38.3 B Draw with Shuffle: T1p,T1s,S2c -> Discard; S1s,H2c,T1m,S2s, Shuffle, T1p
38.4 B Restore: none needed

39.0 A Energy: 5
39.1 A Create at Academy: HS8p@Fac3 -> S00s4, first as a Social Card << 8c
     Hand[S3c/4m:2c+1e + T1c:1c] + C2c@S00s1:Academy+2c+2e = 8c
     S4m,T1c->Discard, C2c=>C1c; Energy 2
39.2 A Create at Shipyard: HS8p@Fac3 -> S00s4, then as an Industrial Card, HS8p built << 7p
     S1p@Hand:1p + S00[S2p@u1:1p + T1p@u3:1p + S4p@u4:2p+2e + B2p@s3:Shipyard] = 7p
     S1p,S2p,T1p,S4p->Discard, B2p=>B1p; Energy 0
39.3 A Takeoff: H8s -> S00u1
39.4 A Takeoff: S2m -> S00u3
39.5 A Check: no achievement (A provides 8m S8m, 8s H8s, 8p HS8p, no 8c)
39.6 A Draw with Shuffle: T1m,S2s,T1s,S6m, Shuffle, S2p
39.7 A Restore: C1c=>C2c, B1p=>B2p

40.0 B Energy: 2
40.1 B Takeoff: H2c -> S21u5
40.2 B Check: no achievement
40.3 B Draw with Shuffle: S1s,T1m,S2s,T1p -> Discard; S2c,T1s,S2p, Shuffle, S2s,T1p
40.4 B Restore: none needed
```

## Result

```text
# Cap: 40 Turns, the game ends as at Twilight. No achievement on either side (Goal.md 6.2):
# Victory points: A 27 (C2c 2, C4s 4, HW2s 2, H3c 3, H8s 8, HS8p 8), B 20 (C4s 4, C4p 4, C2c 2, C4m 4, HW2s 2, H2m 2, H2c 2)
40.5 B Result: A wins 27-20
```

## Rulings

- **RG5-1: Starting cards' Weak Ends.** Gap: `Cards/Deck.md` rule 8
  and `meta/Notation.md` give the [[Starting cards]] as 1M/0S, 1C/0M,
  1P/0C, 1S/0P ([[Weak]] [[End]] of the [[Class]] of the [[Ship]]
  2/1's [[Weak]] [[End]]), the [[Deck]] list prints `S1+0m/0+1c` and
  `S1+0p/0+1s`. Ruling: rule 8 and [[Notation]] govern: S1m/0s,
  S1c/0m, S1p/0c, S1s/0p. Pages: [[Card]]s/[[Deck]].md (rule 8 vs the
  list), meta/[[Notation]].md.
- **RG5-2: Asteroids ExtraPrice by Length.** Gap: `Duel.md` gives 13
  [[Asteroids]], "1 on 7, 2 on 6", but not which [[Length]]s carry
  which. Ruling: alternate down the [[Length]]s from EP 1: L1 4×EP1
  3×EP2, L2 1×EP1 2×EP2, L3 1×EP1 1×EP2, L4 1×EP1. Pages: [[Duel]].md
  ([[Space bag]] table).
- **RG5-3: Order of the Factory and Laboratory piles at setup.** Gap:
  `StartDraw.md` names the [[Card]]s of the [[Factory]] and the
  [[Laboratory]] but not how they are split into the 4 and 5 piles or
  ordered. Ruling: each player splits and orders its own piles at
  setup, any split, a default offered. Pages: StartDraw.md,
  [[Home]]/[[Factory]].md, [[Home]]/[[Laboratory]].md.
- **RG5-4: Which Slot overlaps which.** Gap: `Field/Slot.md` 5:
  "numbered 1-5 by height", "overlapped when the next lower slot of
  its row holds a [[Card]]" doesn't say whether slot 1 is at the top
  or the bottom. Ruling: slot 1 is the lowest, a [[Card]] in slot k is
  overlapped while slot k-1 holds a [[Card]]; s1 is never overlapped.
  Pages: [[Field]]/[[Slot]].md.
- **RG5-5: Slots of the starting Structures.** Gap: `StartDraw.md` 3
  puts the [[Academy]] and the [[Shipyard]] into the home [[Star]]
  without [[Slot]]s. Ruling: each player picks them at setup (both
  took s1 and s3). Pages: StartDraw.md, [[Field]]/[[Slot]].md.
- **RG5-6: How many Takeoffs per Turn.** Gap: `Takeoff.md` 1 "plays
  **ONE** [[Unit]] [[Card]]" reads as one [[Card]] per [[Takeoff]] or
  one [[Takeoff]] per [[Turn]]. Ruling: one [[Card]] per [[Takeoff]],
  any number of [[Takeoff]]s per [[Turn]] ([[Turn]].md 2: "each played
  [[Card]] either goes to [[Field]] with [[Takeoff]]"), limited by
  [[Slot]]s; a [[Card]] taken off without a named [[End]] comes
  [[Strong]] [[End]] up. Pages: [[Takeoff]].md, [[Turn]].md.
- **RG5-7: Grow from a Production End.** Gap: `Upgrade.md` 2 pays
  [[Grow]] in [[Culture]] and [[Enhance]] in [[Production]],
  `TechnologyAction.md` 2 pays a two-[[Class]] [[Technology]] in the
  [[Class]] of the [[End]] that provides it; [[Upgrade]] on H2c's
  [[Weak]] [[End]] is a [[Production]] [[End]]. Ruling: an [[Upgrade]]
  from a [[Production]] [[End]] only [[Enhance]]s, one from a
  [[Culture]] [[End]] only [[Grow]]s; a [[Hub]] with [[Upgrade]]
  ([[Megacademy]]) gives its own [[Class]]. Pages:
  TechnologyActions/[[Upgrade]].md, TechnologyAction.md,
  Concepts/[[Technology]].md ([[Upgrade]] 2cp 4cp).
- **RG5-8: A Supporter's Level for Prerequisites.** Gap: `Support.md`
  2 lists a [[Supporter]]'s one [[Ability]] as Primary, Secondary,
  [[Range]] or [[Capacity]], `Ability.md` 3.2 counts the [[Level]]
  with [[Class]] for [[Prerequisites]] as an [[Ability]] too. Ruling:
  a [[Supporter]] may give its [[Level]] for one Prerequisite pair as
  its one [[Ability]], not on top of another; a [[Direct participant]]
  gives it with all the rest. Pages: Concepts/[[Support]].md,
  Concepts/[[Ability]].md,
  [[Property|Properties]]/[[Prerequisites]].md.
- **RG5-9: Several Cards in one Research between Laboratory piles.**
  Gap: `Research.md` 2 "moves a [[Card]]", `Laboratory.md` 4 "1
  [[Power]] per [[Card]], whatever [[Action]] moves it". Ruling: one
  [[Research]] may move several [[Card]]s between own [[Laboratory]]
  piles, each from a pile top in turn, each onto the top of its target
  pile, 1 [[Science power]] per [[Card]]. Pages:
  BasicActions/[[Research]].md, [[Home]]/[[Laboratory]].md.
- **RG5-10: The Class of the Starter.** Gap: `PerformAction.md` 1.1
  asks only for "an [[Actor]] from [[Hand]]"; `Cards/Deck.md` note 13
  says a Starting card's [[Class]] "lets [it] start an [[Action]] of
  another [[Class]], e.g. a [[Manage]] in [[Science]]", which reads as
  if a [[Starter]] had to match the [[Action]]'s [[Class]]. A started
  a [[Research]] with S4p on its [[Production]] [[End]] (T19). Ruling:
  any [[Actor]] from [[Hand]] may start any [[Action]]; only
  [[Manage]] and [[Receive]], whose [[Class]] is the [[Starter]]'s,
  depend on it, and note 13 speaks of those. Pages: PerformAction.md,
  [[Card]]s/[[Deck]].md (note 13), BasicActions/[[Manage]].md,
  BasicActions/[[Receive]].md.
- **RG5-11: A Research to the Factory and Laboratory moves in one
  Action.** Gap: RG5-9 lets one [[Research]] move several [[Card]]s
  between [[Laboratory]] piles; A then sent one [[Card]] on to another
  [[Laboratory]] pile and the next one to the [[Factory]] in the same
  [[Research]] (T31). Ruling: one [[Research]] either moves one
  [[Card]] from the [[Laboratory]] to the [[Factory]], with that
  [[Card]]'s [[Prerequisites]] and [[Price]], or moves [[Card]]s
  between [[Laboratory]] piles at 1 [[Science power]] each, not both.
  Pages: BasicActions/[[Research]].md (2, 4, 5),
  [[Home]]/[[Laboratory]].md (4).
