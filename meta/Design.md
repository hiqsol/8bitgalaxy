---
status: draft
scope: meta
---

## Icons for types

I want easily distinguishable symbols from unicode.
Like card suits.

- [[Tool]] - cog(gear)
- [[Ship]] - arrowhead
- [[Hero]] - user
- [[Base]] - square, diamond, cube, ...
- [[Colony]] - saturn, ...
- [[World]] - world(circle)
- [[Hyperstructure]] - star

## Icons for powers

## Card anatomy

A brief for whoever draws the cards. Measures are on the 63 × 88 mm
card, about 4 px a mm in the legacy pixels (250 × 350).

1. A [[Unit]] stands, a [[Structure]] lies across
2. The face has two [[End]]s: the [[Strong]] one at the top left,
   the [[Weak]] one the same layout turned 180° at the bottom right,
   so the card reads the same with either [[End]] up
3. **Corner badge**: an [[End]] starts with it at the card's corner
	1. **Class**: the [[Class]] color, 15 mm high from the top edge,
	   rounded with the card's corner
	2. **Type**: the [[Type]] shape, 15 × 15 mm, no higher than the
	   [[Class]] color but the [[Ship]], its tail runs 1.5 mm below;
	   in two tones of its [[Origin]] color: the shape a saturated
	   tint, its inner drawing darker, no outline
	3. **Border**: the [[Class]] color runs up to the shape's left
	   side, into every notch, and stops 2 mm short of it: the card's
	   own color is the border between them
	4. **L + X**: the [[Level]] and the [[ExtraPrice]], as `4 + 1`,
	   one line over both, from 2.5 mm off the left edge, the same
	   space on both sides of the sign, in black, white on black
	   cards; the [[Level]] alone when the price is 0
4. **Primary** right of the badge on the top line, **Secondary** under
   it, both in the [[Class]] color; a [[Power]] given prints as a
   [[Plus]] in both, `+2`; a [[Plus]] of no [[Class]], energy,
   goods, range, cap, in black, white on black cards; a
   [[Technology]] name prints whole, not shrunk; a Secondary of
   several words wraps, its longest word fits
5. **Prerequisites**: small boxes under the badge at the left edge,
   the [[Strong]] [[End]] only, in a pale tint of their [[Class]]
6. **Middle**: a large faint [[Type]] shape, decoration only, nothing
   to read
7. **Overlap**: a card covered by the next one in its [[Slot]]s shows
   its badge and Primary only: they must read without the rest

### Colors

1. [[Class]] is solid and strong, [[Origin]] is a lighter tint with
   a darker drawing in it: a yellow [[Production]] beside an
   [[Industrial]] shape, or green [[Culture]] beside [[Social]],
   differ by depth, by the drawing and by the border between them
2. Every color comes with a shape: the [[Class]] with its [[Level]]
   box place, the [[Origin]] with its [[Type]] shape, so the card
   reads in grey

| What | White card | Black card |
|---|---|---|
| [[Military]] | `#FF6F69`, text `#D3222A` | text `#FF6F69` |
| [[Culture]] | `#43CC77`, text `#12873D` | text `#5BE08E` |
| [[Production]] | `#FFC62E`, text `#C96F00` | text `#FFC62E` |
| [[Science]] | `#6E9BFF`, text `#1E4FC8` | text `#86ABFF` |
| [[Industrial]] | `#FFE03D`, drawing `#D9A400` | `#6E5200`, drawing `#D1A100` |
| [[Social]] | `#86EB92`, drawing `#22A83A` | `#0A5E26`, drawing `#1DB84F` |
| Both, [[Hyperstructure]] | `#C9A3FF`, drawing `#8046E8` | `#4B1C9E`, drawing `#9257FF` |

3. [[Card]] stock: Human `#FFFDF6`, Alien `#0E0E14`, a [[World]] stone
   `#C9C3B6`, nobody's

### Fonts

1. One family on the card: Barlow Condensed, narrow, so long words
   keep their size; sizes in legacy pixels, 1 px is 0.7 pt

| What | Weight | Font size |
|---|---|---|
| [[Level]] | ExtraBold 800 | 56 px |
| [[ExtraPrice\|Extra price]] | ExtraBold 800 | 54 px |
| Primary | Bold 700 | up to 60 px, smaller for a long word |
| Secondary | Bold 700 | up to 52 px, a long word smaller, words wrap |
| Prerequisite | ExtraBold 800 | 34 px in a 46 px square |

2. Nothing on the card is under 8.5 pt
3. The sizes are being tried: they are custom properties on `<html>`
   in `skin/badge.css`, to change in the browser

### Type shapes

| [[Type]] | [[Origin]] | Shape | Darker drawing |
|---|---|---|---|
| [[Ship]] | [[Industrial]] | arrowhead, pointing right, a notch at the tail, 10% higher than the box, its sharp corners look smaller | the lower wing, a paper plane |
| [[Tool]] | [[Industrial]] | gear of eight teeth | a hub ring |
| [[Base]] | [[Industrial]] | hexagon: a cube turned a little off the isometric view | its 12 edges, a wire cube |
| [[Hero]] | [[Social]] | Font Awesome `user-large`: a round head over the shoulders | the shoulders |
| [[Colony]] | [[Social]] | circle | a globe: the rim, meridians, equator and parallels |
| [[Hyperstructure]] | both | fat five-point star, tip to tip as tall as the others | one half of each point |
| [[World]] | [[Social]] | circle | a ring |

1. A shape fills its box: the star looks smaller than a circle of
   the same size, it is drawn to the full height
2. The [[Hero]] is Font Awesome Free, CC BY 4.0: the credit goes with
   the other image credits
3. Drawings: the design canvas "PP Client Redesign", boards
   `Card design v2` and `Hero variants`; the CSS plan in [ADR
   0005](../adr/0005-card-skin.md)
