---
status: draft
scope: meta
---

# Visual Design

How the game looks: the ideas and the requirements every look of the
cards and the board must meet. The look that implements them is in the
code, see [[#Measures]].

## Ideas

1. **Infographics first**: a [[Card]] carries a lot, [[Type]],
   [[Class]], [[Origin]], [[Level]], [[ExtraPrice]], two
   [[Ability|Abilities]] per [[End]], [[Prerequisites]]; it
   must read at a glance all the same
	1. A shape or a color before a word, a word before a number:
	   the eye finds a [[Type]] or a [[Class]] before it reads
	2. Every [[Property]] has its own place, the same on every
	   [[Card]]: a player looks there, not for it
	3. What is needed most is biggest and first: the [[Level]], the
	   [[Class]] and the [[Type]], then the [[PrimaryAbility]], then
	   the rest
	4. Related [[Property|Properties]] are joined: the [[Class]] and
	   its [[Level]], the [[Type]] and its [[ExtraPrice]], so two
	   reads are one
	5. Decoration says nothing: it never competes with what is read
2. **Physical first**: every face prints and works on the table, the
   digital client draws the same faces
	1. The [[Front]] is double ended: the [[Weak]] [[End]] is the
	   [[Strong]] one's layout turned 180°, so the card reads the
	   same with either [[End]] up
	2. Nothing is screen only: no hover, no tooltip, no line that
	   reads only one way up
	3. The [[Back]] shows a state, [[Hidden]] or [[Damaged]], by
	   which half is up
3. **Slots and piles**: [[Card]]s overlap, most of a card is under
   the next one most of the time
	1. In a [[Slot]] a [[Card]] shows only the [[End]] that is up,
	   the other one is inside the [[Pocket]]
	2. An overlapped [[Card]] shows only its top band: the band holds
	   what a covered card still gives, the [[Level]], the [[Class]],
	   the [[Type]], the [[PrimaryAbility]]
	3. The [[SecondaryAbility]] and the [[TertiaryAbility]] under it
	   lie below the band: overlap hides them as the rule takes them
	   away, the look and the rule agree
	4. A [[Unit]] stands, a [[Structure]] lies across: the two rows
	   of [[Slot]]s differ in width, the top band reads in both
	5. The same band reads in the [[Home]] piles, the [[Factory]],
	   the [[Laboratory]], the [[Hand]], whichever way a pile turns
	   its cards
4. **Readable in grey**: every color comes with a shape or a place,
   the card reads in a black and white print and for a color blind
   player
5. **Readable at the table**: nothing is too small to read across a
   table, a long word keeps its size or wraps, it is not shrunk out
   of reach
6. **Light and dark**: the card stock tells who owns the card, the
   colors and the text read on every stock

## Icons for types

Easily distinguishable symbols, like card suits: a [[Type]] tells
apart by its outline alone, at a corner's size.

- [[Tool]] - claw hammer and spanner, crossed
- [[Ship]] - arrowhead
- [[Hero]] - user
- [[Base]] - cube frame
- [[Colony]] - globe
- [[Hyperstructure]] - star

1. The [[Origin]] goes with the shape: [[Industrial]] and [[Social]]
   [[Type]]s differ by the shape's tone and its inner drawing
2. Every shape fills its box: a star or a circle looks as big as the
   others
3. A borrowed icon carries its credit with the other image credits

## Icons for powers

A [[Power]] reads as its [[Class]] symbol, the way a [[Type]] reads as
its shape:

- [[Military]] - sight: a ring cut in four by the cross
- [[Culture]] - laurel of fat leaves, open at the top: [[Culture]]
  wins [[VictoryPoints]] too, and the laurel is their usual mark
- [[Production]] - cog
- [[Science]] - atom: three orbits round a nucleus

1. The symbol follows the number of a [[Power]] or a [[Plus]] of
   [[Power]], in the [[Class]] color: `+2` and a cog is `+2p`; a
   [[Plus]] of no [[Class]], `+1Range`, stays a word
2. The badge stays color only: the symbol is for the amounts, and for
   other places that name a [[Class]]
3. The symbol is as high as the digits and stands on them: a symbol
   smaller or lower than the number reads as a footnote
4. Every symbol tells apart from the others and from the [[Type]]
   shapes by its outline alone, in black and white too

## Icons for amounts

A [[Plus]] of no [[Class]] and a few states read as an icon, the way a
[[Power]] reads as its [[Class]] symbol:

- [[Energy]] - bolt
- [[Goods]] - crate braced with an X, seen flat, not the [[Base]] cube
- [[Power]] of any [[Class]] - four lobes cut apart, one in each
  [[Class]] color: [[Military]] at the top, then clockwise
  [[Culture]], [[Science]], [[Production]]
- [[Range]] - arrow both ways
- [[Capacity]] - weight with a handle: what a [[Card]] lifts
- [[Size]] - balance: what a [[Card]] weighs as [[Cargo]]
- [[Defense]] - shield, its right half hollow
- [[Draw]] - card lifting off, an arrow up on it
- [[Restore]] - two half turns: the [[End]]s change places
- [[Control]] - swallowtail flag
- [[Disputed]] - two flags crossed
- [[Hidden]] - eye struck through
- [[Damaged]] - card broken in two
- [[Hero]] - its [[Type]] shape, after a plus: `+` and the [[Hero]] is
  [[PlusHero]]

1. One ink, the color of the text it follows, but the [[Power]] of any
   [[Class]]; a detail inside is a gap cut out to the card stock
2. Set as a [[Class]] symbol: after the number, as high as the digits
   and standing on them, `+2` and a crate is `+2Goods`
3. A card prints the icon in place of the word
4. [[Control]], [[Disputed]], [[Hidden]] and [[Damaged]] are for the
   screen: on the table a [[Card]] shows its state by [[Side]] and
   [[End]]
5. A spent [[Technology]] prints grey, its icon too, on either stock:
   on the [[Weak]] [[End]] its place tells it in black and white,
   see [[PlusHero]]

## Sector tiles

A [[Sector]] [[Tile]] reads as a [[Card]] does, from the flat end on
the left to the point on the right, `R|+2g picture>`: its [[Length]],
then whether a route passes it, then what its [[Type]] does. A flat
poster: the [[Type]] a picture of flat shapes in three tones of its
color, the marks large in white.

1. **Shape**: a bar of 5 sides, as it lies along a [[Star]]'s side:
   its point fills the corner where three [[Tile]]s meet, its flat end
   meets the other [[Tile]] of the side; the gallery shows it lying,
   its point to the right
2. **Length**: once, large, at the flat end, so the two [[Length]]s of
   a side meet in its middle
	1. **Arrow**: a two-way arrow right of it, across the [[Tile]],
	   the way a [[Group]] crosses it from one [[Star]] to the other;
	   the sign of a move, after its number as a [[Range]] reads
	2. A [[BlackHole|Black hole]] prints a cross for its [[Length]]
	   and no arrow: no move through it
	3. A [[Pulsar]]'s arrow is broken by a card sinking: a [[Group]]
	   passing it [[Deplete|Depletes]] a card
3. **Stock**: the night sky, but black for a [[Void]] and a
   [[Nebula]], its edge and arrow dashed: a route passes them only
   with [[Navigation]]; black for a [[BlackHole|Black hole]] too
4. **Picture**: the [[Type]] in flat shapes toward the point, cut off
   by it; a plain [[Sector]] only a few small stars, a [[Void]]
   nothing, a [[Belt]] rocks scattered in a band that bows as it rises
   toward the point, clear of the marks, the same on every [[Belt]]; a
   [[Pulsar]], a [[Nebula]] and a [[HyperPass|Hyper pass]] a little
   smaller, a [[BlackHole|Black hole]]'s ring as wide as a
   [[Quasar]]'s disc and where it stands, its ring in orange, the disc
   across it level, the upper half running into the disc, the lower
   half its mirror, apart from it
5. **Marks**: what the [[Type]] does, right by the arrow, in white
   icons, the Icons for amounts
	1. [[Belt]] - `+2` and a crate
	2. [[Nebula]] - `+1` and a bolt
	3. [[Quasar]] - a crate, an arrow, a bolt
	4. [[Pulsar]] - `+1` and the atom
	5. [[HyperPass|Hyper pass]] - two rings linked
	6. A [[Sector]] with a [[Plus]] of [[Power]], plain or a
	   [[Void]] - `+1` and its [[Class]] symbol,
	   both in the [[Class]]'s text tone for a dark card
6. **Price**: a coin and its number, `o4`, above the marks, a little
   further off the arrow than they are, read when the [[Tile]] is
   drawn and when a [[Barrier]] takes it; the same on both faces
7. **Weak face**, the [[Back]], see [[Sector#9]]: drawn as the
   [[Type]] it shows, on its own stock, told the way a [[Card]]
   tells its **Weak** [[End]]
	1. The **Length** hollow, only its outline in white, the stock
	   showing inside, as the **Weak** [[End]]'s L + X; a
	   [[BlackHole|Black hole]]'s cross too; its own [[Length]], a
	   mined [[Belt]]'s 1 shorter
	2. The **Price** as on the **Strong** face, solid: it is the
	   [[Tile]]'s, not the face's
	3. The **Strong** face's [[Plus]] grey where the marks stand,
	   as a spent [[Ability]], no brackets: the brackets are the
	   [[Notation]]'s; what a [[Type]] did grey too: a dark
	   [[Quasar]]'s crate, arrow and bolt on its
	   [[BlackHole|Black hole]], a quiet [[Pulsar]]'s `+1` and atom
	   on its [[Sector]]
	4. **Silhouette**: a plain [[Sector]] or a [[Void]] that was
	   another [[Type]] shows its picture as a silhouette, one faint
	   shade, under its own: a mined [[Belt]]'s rocks, a drained
	   [[Nebula]]'s cloud, a quiet [[Pulsar]]'s star and beams
	5. The gallery frames the two faces together, the **Weak** one
	   under the **Strong** one, a pair apart from the next
8. **Unexplored**: a [[Sector]] with no [[Tile]] laid is plain dark
   grey, `#222`, none of the blue of a plain [[Sector]], with a light
   edge

## Card anatomy

What an [[End]] holds and where, without the measures, see
[[#Measures]].

1. **Corner badge**: an [[End]] starts with it at the card's corner
	1. **Class**: the [[Class]] color, the strongest color on the
	   card
	2. **Type**: the [[Type]] shape right of it, in the tones of its
	   [[Origin]]
	3. **Border**: the card's own color between the two, so they
	   read as two
	4. **L + X**: the [[Level]] and the [[ExtraPrice]] written over
	   both, the [[Level]] alone when the price is 0
	5. **Which End**: the [[Strong]] [[End]]'s L + X solid, the
	   [[Weak]] one's hollow, only its outline: which [[End]] is up
	   reads at the number, in a [[Slot]], in a pile, in grey
2. **Primary** right of the badge on the top line, **Secondary** under
   it, a **Tertiary** under that, all in the [[Class]] color
	1. A [[Power]] given prints as a [[Plus]]; a [[Plus]] of no
	   [[Class]] prints neutral
	2. A [[Technology]] name prints whole
3. **Prerequisites**: small boxes under the badge, on the [[Strong]]
   [[End]] only, each in a pale tint of its [[Class]]
4. **Middle**: a large faint [[Type]] shape, decoration only
5. **Overlap**: the badge and the Primary are the top band, they must
   read without the rest

### Colors

1. [[Class]] is solid and strong, [[Origin]] is a lighter tint with a
   darker drawing in it: a [[Class]] and an [[Origin]] of a similar
   hue differ by depth, by the drawing and by the border between them
2. The card stock is the owner's: a light one, a dark one, a neutral
   one for the [[World]]s of the [[Galaxy]]
3. Text keeps its contrast on every stock: a color has a darker text
   tone for a light card and a lighter one for a dark card

### Fonts

1. One narrow family on the card, so long words keep their size
2. Weight orders what is read first: the [[Level]] and the
   [[ExtraPrice]] heaviest, the [[Ability|Abilities]] bold
3. A minimum size for everything on the card, set by reading across
   a table

## Measures

The code is their one source, in `packages/client/src`:

- `skin/badge.css` - the colors on each card stock, the font sizes and
  the gaps of the face, custom properties to try in the browser
- `skin/shapes.ts`, `skin/symbols.ts` - the [[Type]] shapes and the
  [[Class]] symbols, in a box of 60 × 60
- `pp/layout.ts`, `skin/board.css`, `skin/ui.css` - the board and the
  panels

1. A printed card is 63 × 88 mm, 250 × 350 in the code: about 4 px a
   mm, 1 px of a font is 0.7 pt
2. The badge is 15 mm high, the card's own color between the [[Class]]
   and the [[Type]] is 2 mm wide
3. Nothing on a card is under 8.5 pt
