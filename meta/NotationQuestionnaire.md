---
status: draft
scope: playtest
---

# Notation questionnaire

Questions to settle one canonical [[Notation]] for everything written:
the rules examples, the played games in `games/`, the game log, the
bot text and the client labels. Tick one box per question, or write
under `other`; the recommended variant comes first. Once answered, the
decisions go to [[Notation]] and this page shrinks to an entry in
[[Studies]].

## Decided

1. One canonical [[Notation]] everywhere: [[Notation]], `games/`, the
   log, the bot text, the client labels; a client tooltip may add the
   full name `Ship-2m/1s`
2. Human readable first, then shorter where possible
3. Every log line has a play number `T.n`, never a bare [[Turn]] `T`
4. A player is the first letter of the name; `H` and `A` by
   [[Faction]], Human and Alien, when the names start with the same
   letter
5. Brackets group only several [[Card]]s in one [[Star]]: one
   [[Card]] is `S2m@S21u1`, several are `S21[S2m@u1 + H2m@u2]`
6. A play shows where its [[Card]]s go:
   `Disrupt: S4m@Hand -> Discard`
7. The log holds the same record as `games/`: it shows the first line
   of a play, the other lines unfold on a click
8. The records in `games/` are rewritten to the settled [[Notation]],
   `3b` becomes `3.2`
9. One engine library both writes and reads [[Notation]], tested by a
   round trip: a record it writes reads back to the same thing;
   everything above uses it

## Today

What differs now, the questions below come from it:

1. [[Notation]]: plays numbered by letter `3b.`, a play is several
   lines: outcome `<<` requirements, [[Participants]], [[Deplete]]
2. `games/`: the same, game 6 adds a one-line score per [[Turn]]:
   `4. B  Explore S21o1=Space!; Takeoff S1s/2m S2c S1m S1s`
3. Game log: `3.1 Bob Takeoff S2m -> S01u1`, one line, no `:`,
   [[Restore]] and [[Draw]] take the bare [[Turn]] `3`
4. Bot text: `me`/`rival`, cards as `uid=S2m(R)`, [[Slot]]s counted
   from 0, [[Space]]s by engine id `00.3`, its own spec form
5. Client: [[Card]] names `Ship 2M`, [[End]]s `2S`, short
   [[Technology]] names `Acad`, `Yard`

## Records

1. What the reading of [[Notation]] serves:
	- [x] a) For moves too: the bot and a text client write
	  `Takeoff: S2m -> S21u1`, the library turns it into an engine
	  move; a [[Card]] is named by what it is and where it lies, two
	  `S2m` in [[Hand]] are the same choice, so the uids leave the bot
	  text
	- [ ] b) Only checks: the log, `games/` and the examples of
	  [[Notation]] must read back; the bot keeps its JSON moves with
	  uids
	- [ ] other:
2. What the check of `games/` does:
	- [x] a) Every line reads, nothing more: the old games were
	  played on older rules
	- [ ] b) A game replays through the engine from its header and
	  must end with its `Result`, only for games on today's rules
	- [ ] other:

## Numbers

1. [[Restore]], [[Draw]], [[Twilight]] and the result, now a bare
   [[Turn]]:
	- [x] a) They take the next number: `5.3 A Restore: B1p => B2p`,
	  `5.4 A Draw: 5`
	- [ ] b) The end phase is `5.0` of the next [[Turn]], or `5.9`
	- [ ] c) They take the number of the last play: `5.2`
	- [ ] other:
2. A [[Turn]] without a play, as `B can not make a move`:
	- [ ] a) `5.1 B can not make a move`
	- [x] b) `5.0 B can not make a move`
	- [ ] other:
3. The game start `1 A starts`:
	- [ ] a) Drop it, the game header names the first player, the log
	  starts with `1.1`
	- [x] b) `1.0 A starts`
	- [ ] other:
4. [[Combat]] lines after the [[Attack]] `7.2`:
	- [x] a) A round adds a number, as `7b1` today:
	  `7.2.1 B adds: H2c@Hand:1d`, `7.2.1 A passes`, `7.2.2 ...`
	- [ ] b) All lines take the [[Attack]] number `7.2`
	- [ ] c) One line per round: `7.2.1 B adds H2c@Hand:1d; A passes`
	- [ ] other:
5. A table move, the [[Card]]s moved by hand:
	- [x] a) A play of its own: `5.2 A Table: S1s@Hand -> Discard`
	- [ ] b) The number of the play before it, `5.1`
	- [ ] other:
6. An [[ImmediateAction]] at the rival's [[Turn]], a [[Disrupt]] in a
   [[Combat]]:
	- [x] a) The number of the line it answers:
	  `7.2.1 B Disrupt: ...`
	- [ ] b) A play of the [[Turn]] player's count:
	  `7.3 B Disrupt: ...`
	- [ ] other:

## Plays

1. The play name:
	- [x] a) A label with `:`: `Explore: S12o8 => Space+1r`
	- [ ] b) No `:`: `Explore S12o8 => Space+1r`
	- [ ] other:
2. A [[Takeoff]] goes to:
	- [x] a) The [[Slot]]: `Takeoff: S2m -> S21u1`
	- [ ] b) The [[Star]], when the [[Slot]] doesn't matter:
	  `Takeoff: S2m -> S21`
	- [ ] other:
3. A [[Move]] of several [[Card]]s:
	- [x] a) [[Slot]]s on both sides:
	  `Move: S00[S2m@u1 + H2m@u2] -> S01[S2m@u1 + H2m@u2]`
	- [ ] b) [[Slot]]s only where they come from:
	  `Move: S00[S2m@u1 + H2m@u2] -> S01`
	- [ ] c) No [[Slot]]s: `Move: S00[S2m + H2m] -> S01`
	- [ ] other:
4. An [[Attack]] names:
	- [x] a) The direct [[Participants]] of both sides:
	  `Attack: S2m@S21u1 -> S2s@S12u1`,
	  `Attack: S21[S2m@u1 + H2m@u2] -> S2s@S12u1`
	- [ ] b) The source [[Star]] and the [[Defender]]s, as today:
	  `Attack: S21 -> S12[S2s@u1]`
	- [ ] other:
5. A [[Card]] from [[Hand]] in a [[Combat]]: the engine commits it
   face down, so the log says `B adds Hidden Unit@Hand`; it is not a
   [[Draw]]. [[Backlog]] Settled 3 rejects [[Hand]] commitments face
   down (S:26), [[Combat]] 5 doesn't hide them either:
	- [ ] a) The engine is wrong: commit [[Hand]] [[Card]]s face up,
	  the log shows `7.2.1 B adds: H2c@Hand:1d`
	- [ ] b) Keep them face down: `7.2.1 B adds: ?u@Hand`, revealed in
	  the `Reveal` line
	- [x] other: player can add a card [[Hidden]] only with
	  [[Stealth]] tech
6. The [[Draw]] at the end of a [[Turn]]:
	- [ ] a) The unused [[Hand]] [[Card]]s go to the [[Discard]] face
	  up, then the count: `5.4 A Draw: S2s,S1m -> Discard, 5`
	- [ ] b) The count only: `5.4 A Draw: 5`
	- [ ] c) Not written, only `Draw with Shuffle`
	- [x] other: discard and draw separately:
	      `5.4 A Discard: S2s,T1m -> Discard`
		  `5.5 A Draw: S1p,S2m,T1c,T1s,S1s` - this for the A player
		  `5.5 A Draw: 5 units` - this for the B player, cause he
		  can't see A's hand
7. The [[Combat]] result:
	- [x] a) As today in [[Notation]]:
	  `Total: 4m against 1d, A wins, Advantage 3`, then `Outcome:`
	  with saved, [[Damaged]] and moved [[Card]]s
	- [ ] b) Shorter: `Total: 4m:1d, A wins +3`, then `Outcome:`
	- [ ] other:
8. An [[Explore]]d [[Star]]:
	- [x] a) Its world name: `Explore: S12 => W2p`
	- [ ] b) Its name and kind: `Explore: S12 => Energy 2p`
	- [ ] other:
9. The game result:
	- [x] a) `Result: A wins by Military`, `Result: draw`, as in
	  [[Notation]]
	- [ ] b) `A wins by Military` as a log line
	- [ ] other:

## Cards

1. A [[Card]] nobody knows yet:
	- [ ] a) By its [[Back]], short: `?u` [[Unit]], `?s`
	  [[Structure]], as `A?` for an [[Ancient]]
	- [x] b) By its [[Back]] in words, as today: `Hidden Unit`
	- [ ] other:
2. A [[State]]:
	- [x] a) A word, as today: `S2m Damaged`, `S2m@S21u1 Damaged`
	- [ ] b) A mark: `S2m×` [[Damaged]], `S2m~` [[Hidden]] to its
	  owner; `!` and `?` stay for comments in `games/`
	- [ ] other:
3. A [[Card]] on its [[Weak]] [[End]]:
	- [ ] a) Both [[End]]s, the upper first: `S1s/2m`
	- [x] b) The short form when no other [[Card]] has it: `S1s`
	- [ ] other:
4. A rival's [[Card]] or one taken from the rival:
	- [ ] a) A mark only where it matters: `B.Hand`,
	  `Recover: B2c@S21s2 Damaged => B2c, stolen`
	- [x] b) Always a mark: `B2c(B)`
	- [ ] other:

## Symbols

1. The blanks around `->` and `=>`:
	- [ ] a) Always: `S2s, S3m -> Discard`
	- [x] b) In the outcome, none in a [[Deplete]] list:
	  `S2s,S3m->Discard`, as today
	- [ ] other:
2. A list of [[Card]]s:
	- [x] a) `,` without blanks: `S2s,S3m`
	- [ ] b) A comma and a blank: `S2s, S3m`
	- [ ] other:
