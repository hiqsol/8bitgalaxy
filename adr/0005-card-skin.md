---
status: draft
scope: meta
---

# ADR 0005: Card face: the corner badge in place of the legacy look

- Status: proposed
- Date: 2026-11-28

## Context

- The PP board and the Deck gallery draw a card with `PPFace.vue`:
  the legacy DOM, styled by the legacy CSS as is, see
  [ADR 0002](0002-appearance.md)
- The legacy card tells the Type by a large pale image, the Class
  and Level by a box in the corner, the Extracost by a small number
  after it; in a pocket the Type image is under the next card
- The new design joins Class + Level and Type + Extra price into one
  corner badge, see [Visual Design](../meta/VisualDesign.md), Card
  anatomy, and Face below: the Class color runs up to the Type shape,
  the card's own color is the border between them, `L + X` is written
  over both
- The legacy card was the reference, one switch away to compare, till
  the badge was accepted on 2026-12-28; git history has it

## Decision

1. **One face**: the badge is the only card face, the `skin` switch
   and the legacy face are deleted
2. **DOM**: `PPFace` draws each End with
	1. `.Badge`: an inline SVG of 106 × 60 legacy pixels with the
	   Class color path `.Badge-klass`, the Type shape `.Badge-type`
	   and its darker drawing `.Badge-shade` and `.Badge-lines`, then
	   `.Badge-lxp` with `.Badge-level` and `.Badge-price` as text
	   over it, in HTML, not SVG text
	2. The border: a `<mask>` per End takes the shape, widened by
	   `--gap`, out of the Class color, so the card shows through;
	   its id is unique in the page by a counter, the Deck gallery
	   mounts a Vue app per card and `useId` repeats
	3. `.Watermark`: the Type shape, large and faint, once per card
	4. The classes of the Card: the Type, `Unit`/`Structure`,
	   `Social`/`Industrial`, the race
3. **Shapes**: one module `packages/client/src/skin/shapes.ts`, a
   record by Type, a World apart
	1. `outline`: the SVG path in a 60 × 60 box, as high as the Class
	   color, from x = 46
	2. `klass`: the points of the Class color area left of the
	   outline, cut at 60; precomputed, no geometry at run time
	3. `shade` and `lines`: the darker drawing, filled and stroked
	4. The design canvas boards are the earlier drafts, `shapes.ts`
	   is the reference
4. **CSS**: `packages/client/src/skin/badge.css`, over the legacy
   styles in `pp/styles`
	1. Every rule starts with `:root`, it lifts the rule over the
	   legacy one
	2. Colors as custom properties of the Card: the Classes, their
	   text colors, the Origins; the Alien values under `.Card.Alien`,
	   the World under `.Card.Galaxy`
	3. Positions in legacy pixels, a Unit 250 × 350
	4. Text fits by CSS: `PPFace` gives each Primary and Secondary
	   its width in letters, `--ems`, the CSS sizes the narrow font
	   by it
	5. Sizes as custom properties on `:root`: the font sizes, `--gap`,
	   `--lxp-space`, the room of the text, to try in the browser
	6. A long word prints whole; a Secondary of several words wraps,
	   `--ems-word` fits its longest word
	7. A Power given as the Primary prints `+2`, as the Secondary

## Face

The implementation of [Visual Design](../meta/VisualDesign.md): its
ideas and Card anatomy, in measures, colors and fonts.

A brief for whoever draws the cards. Measures are on the 63 × 88 mm
card, about 4 px a mm in the legacy pixels (250 × 350).

### Anatomy

1. **Corner badge**
	1. **Class**: the [[Class]] color, 15 mm high from the top edge,
	   rounded with the card's corner
	2. **Type**: the [[Type]] shape, 15 × 15 mm, no higher than the
	   [[Class]] color but the [[Ship]], its tail runs 1.5 mm below;
	   in two tones of its [[Origin]] color: the shape a saturated
	   tint, its inner drawing darker, no outline
	3. **Border**: the [[Class]] color runs up to the shape's left
	   side, into every notch, and stops 2 mm short of it
	4. **L + X**: as `4 + 1`, one line over both, from 2.5 mm off the
	   left edge, the same space on both sides of the sign, in black,
	   white on black cards; the [[Level]] digits as far from the top
	   of the [[Class]] color as from its bottom, the sign centered on
	   them, the price on their baseline; on the [[Weak]] [[End]] only
	   their outline, 3 px, the badge showing inside
2. **Primary** and **Secondary**: a [[Power]] given prints as `+2`
   in both; a [[Plus]] of no [[Class]], energy, goods, range, cap,
   in black, white on black cards; a Secondary of several words
   wraps, its longest word fits
3. **Prerequisites**: at the left edge under the badge

### Colors

| What | White card | Black card |
|---|---|---|
| [[Military]] | `#FF6F69`, text `#D3222A` | text `#FF6F69` |
| [[Culture]] | `#43CC77`, text `#12873D` | text `#5BE08E` |
| [[Production]] | `#FFC62E`, text `#C96F00` | text `#FFC62E` |
| [[Science]] | `#6E9BFF`, text `#1E4FC8` | text `#86ABFF` |
| [[Industrial]] | `#FFE03D`, drawing `#D9A400` | `#6E5200`, drawing `#D1A100` |
| [[Social]] | `#86EB92`, drawing `#22A83A` | `#0A5E26`, drawing `#1DB84F` |
| Both, [[Hyperstructure]] | `#C9A3FF`, drawing `#8046E8` | `#4B1C9E`, drawing `#9257FF` |

1. A yellow [[Production]] beside an [[Industrial]] shape, or green
   [[Culture]] beside [[Social]], differ by depth, by the drawing and
   by the border between them
2. [[Card]] stock: Human `#FFFDF6`, Alien `#0E0E14`, a [[World]]
   stone `#C9C3B6`, nobody's

### Fonts

Barlow Condensed; sizes in legacy pixels, 1 px is 0.7 pt.

| What | Weight | Font size |
|---|---|---|
| [[Level]] | ExtraBold 800 | 56 px |
| [[ExtraPrice\|Extra price]] | ExtraBold 800 | 48 px |
| Its sign, `+` or `−` | ExtraBold 800 | 60 px |
| Primary | Bold 700 | up to 60 px, smaller for a long word |
| Secondary | Bold 700 | up to 52 px, a long word smaller, words wrap |
| Prerequisite | ExtraBold 800 | 34 px in a 46 px square |

1. Nothing on the card is under 8.5 pt
2. The sizes are being tried: they are custom properties on `<html>`
   in `skin/badge.css`, to change in the browser

### Type shapes

| [[Type]] | [[Origin]] | Shape | Darker drawing |
|---|---|---|---|
| [[Ship]] | [[Industrial]] | arrowhead, pointing right, a notch at the tail, 10% higher than the box, its sharp corners look smaller | the lower wing, a paper plane |
| [[Tool]] | [[Industrial]] | a double open ended spanner over a claw hammer, crossed, the spanner to the top right; the spanner cuts a gap out of the hammer | the spanner's groove, the hammer's face and grip |
| [[Base]] | [[Industrial]] | hexagon: a cube turned a little off the isometric view | its 12 edges, a wire cube |
| [[Hero]] | [[Social]] | Font Awesome `user-large`: a round head over the shoulders | the shoulders |
| [[Colony]] | [[Social]] | circle | a globe: the rim, meridians, equator and parallels |
| [[Hyperstructure]] | both | fat five-point star, tip to tip as tall as the others | one half of each point |
| [[World]] | [[Social]] | circle | a ring |

1. The star is drawn to the full height of its box, it looks smaller
   than a circle of the same size
2. The Class color runs to the [[Tool]]'s left edge, never past it,
   into the notch left of the crossing
3. The [[Hero]] is Font Awesome Free, CC BY 4.0: the credit goes with
   the other image credits
4. Drawings: the design canvas "PP Client Redesign", boards
   `Card design v2` and `Hero variants`, the [[Tool]] on the canvas
   "Class Symbols"; `shapes.ts` is the reference

### Class symbols

| [[Class]] | Symbol | Ink in the 60 box |
|---|---|---|
| [[Military]] | sight: a ring of radius 21 cut in four, the cross through the gaps, a dot | 0 to 60 |
| [[Culture]] | laurel: five fat leaves a side along an arc, four inward between them, a tip leaf, open at the top | 4.8 to 56.1 |
| [[Production]] | cog: the eight-teeth gear, a hole of radius 9 | 0.3 to 59.7 |
| [[Science]] | atom: three orbits 27 by 10 turned 60° apart, a nucleus | 4.1 to 55.9 |

1. A [[Power]] or a [[Plus]] of [[Power]] in the Primary or the
   Secondary prints its symbol after the number, in the Class text
   color: `skin/symbols.ts`, `PPFace.vue`
2. The size and the place are in em of the text, so they follow the
   fitted font: the ink is 1.03 times as high as Barlow Condensed's
   digits, 0.705 em, measured in a browser; its middle 0.03 em above
   theirs, centered on them it looks low
3. The symbol counts as two letters when the line is fitted to its
   room
4. Drawings: the design canvas "Class Symbols", boards `v2 symbols`,
   `v2 Culture laurels` and `v2 cards`

### Board and interface

No 8-bit left.

1. Panels and controls in dark glass, Barlow for the text, Barlow
   Condensed for titles, buttons and amounts: `skin/ui.css`
2. The board, `skin/board.css`: pile names, Star numbers, Space
   lengths and the Show box notes in Barlow Condensed; pile frames as
   thin lines; Space tiles as printed, `spaceLook.ts`; the card shown
   on a hover right of the Scoreboard, not over its labels
3. A card back is one design, half hatched: turned, the hatched half
   marks the End that is off, the lower half of a hidden card, the
   upper half of a damaged one, with the legacy stripes of the deck
4. Layout A, `pp/layout.ts`: the legacy corners with the folded piles
   fanned twice as far, 1.8 units, the rows, the Discard and the
   Reserve; the piles of a row a hairline apart as in the legacy.
   The columns widen, the board grows from 82 to 84 units and the
   Field moves to its middle, the Scoreboard 40 px lower. Along the
   Hand row the Reserve, the Energy in the middle of the row, then
   the Hand; the Reserve ends with the Hand at the board's edge, the
   Discard beyond it. Ann's Home is Bob's turned half round, so the
   Hand rows are as near the Field
5. Titles over the piles: Laboratory and Factory with the row's
   cards, Reserve, Discard, Hand and Energy with their counts, in the
   player's tint; no name inside a frame, no count over the cards,
   the Energy cubes without their number, centred under its title
6. Energy and Goods as glass chips, `components/Cube.vue`: a
   see-through square, a white line between two black ones, so the
   one chip shows on the board, a white card and a black one; two to
   a row from the top, up to ten, `CubePile.vue`. On a card the boost
   is its count and one chip, `+2▢`, in the second row under the Type
   badge, a pile for each origin; on the top row it would cover the
   Primary
7. Drawings: the artifacts "8bitgalaxy pile layouts" and
   "8bitgalaxy Energy tokens"

## Alternatives

1. **A third build, `VITE_LOOK=badge`**: rejected, comparing would
   take two sites, and the board, panels and rules are the same
2. **Rewrite the card in a new component**: rejected, PP's positions
   and the pile and Slot code rely on the `PPFace` DOM
3. **Shapes by CSS `clip-path`**: rejected, the darker drawing and
   the border need SVG
4. **The Class area as a box to the shape's middle**: rejected for
   the Ship and the Hyperstructure, the box shows beside them; the
   `klass` points follow the outline
5. **The border in the card color by a stroke**: rejected, the card
   color differs by race, the World and the player tint on the
   board; the mask lets the card show through

## Consequences

1. A shape change touches `shapes.ts` only, the canvas copies it
2. The Hero is Font Awesome Free `user-large`, CC BY 4.0: the
   Deck gallery credits it beside game-icons.net
