---
status: draft
scope: meta
---

# ADR 0005: Card skin: the corner badge beside the legacy look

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
  anatomy, and Skins below: the Class color runs up to the Type shape,
  the card's own color is the border between them, `L + X` is written
  over both
- The legacy look is the reference, it must stay one switch away to
  compare

## Decision

1. **Skin**: a skin is a CSS layer over the `PPFace` DOM; two skins:
	1. `legacy`: the legacy CSS as is, the default
	2. `badge`: the corner badge, see Skins below
2. **Switch**: the attribute `data-skin` on `<html>`
	1. Read at start from `?skin=`, then from `localStorage`, else
	   `VITE_SKIN`, else `legacy`
	2. A toggle sets it and stores it, no reload: `Skin` chips in the
	   Deck gallery header, a `Skin` label on the PP Scoreboard
	3. One page shows one skin; to compare, toggle, or open two tabs
3. **DOM**: `PPFace` adds one element to each End, kept by both
   skins:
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
	4. The legacy skin hides both, `display: none`; the badge skin
	   hides `.Spec.Level`, `.Spec.Extracost` and `.Image`
	5. The Card keeps its classes: the Type, `Unit`/`Structure`,
	   `Social`/`Industrial`, the race; the badge skin adds
	   nothing to it
4. **Shapes**: one module `packages/client/src/skin/shapes.ts`, a
   record by Type, a World apart, as the Type images in `legacy.ts`
	1. `outline`: the SVG path in a 60 × 60 box, as high as the Class
	   color, from x = 46
	2. `klass`: the points of the Class color area left of the
	   outline, cut at 60; precomputed, no geometry at run time
	3. `shade` and `lines`: the darker drawing, filled and stroked
	4. The design canvas boards are the earlier drafts, `shapes.ts`
	   is the reference
5. **CSS**: one file `packages/client/src/skin/badge.css`
	1. Every rule under `[data-skin="badge"] .Card`, so it can't leak
	   into the legacy skin nor the board
	2. Colors as custom properties: `--class-m`, `--class-c`,
	   `--class-p`, `--class-s` and their text colors,
	   `--origin-industrial`, `--origin-social`, `--origin-both`; the
	   Alien values under `.Card.Alien`, the World under
	   `.Card.Galaxy`; the card stock stays the legacy one, the player
	   tints on the board
	3. Positions in legacy pixels, a Unit 250 × 350: both skins share
	   the card size, the pile, Slot and Hand offsets, the zoom
	4. The font of the badge skin, Barlow Condensed from Google
	   Fonts, as the legacy font comes: `skin.ts` adds its link the
	   first time the badge skin is on
	5. Text fits by CSS: `PPFace` gives each Primary and Secondary
	   its width in letters, `--ems`, the badge skin sizes the narrow
	   font by it, the legacy fit stays for the 8-bit font
	6. Sizes as custom properties on `:root[data-skin="badge"]`: the
	   font sizes, `--gap`, `--lxp-space`, the room of the text, to
	   try in the browser
	7. A long word prints whole, the legacy shrink of a word over 6
	   letters is off; a Secondary of several words wraps,
	   `--ems-word` fits its longest word
	8. A Power given as the Primary prints `+2`, as the Secondary:
	   `PPFace` adds `.Badge-plus`, the legacy skin hides it, the
	   legacy plusses only the Cooperation and the Extracost
6. **Loading**: PP, the Deck gallery and `deck.css` import
   `badge.css` beside the legacy styles, both skins are always
   loaded, the switch is the attribute only
7. **Cubes**: in the badge skin of the pp look `Cube.vue` draws a
   smooth glass cube, see-through, its back edges showing, in place
   of the 8-bit sprite; the same 12 × 13 box, so the piles keep
   their layout; one size everywhere, `--cube`: a boost on a card
   right after the badge, the Energy and the Goods piles
8. **Untouched**: `legacy/src/legacy/styles` and `pp/card.css`; the
   new look at `/` with `CardView.vue` is out of scope, it can take
   the shapes later
9. **Steps**, each one a commit with the gallery in both skins
	1. `shapes.ts` and the `.Badge` DOM, hidden in both skins
	2. The switch and its toggles
	3. `badge.css`: the badge, the Primary and Secondary, the
	   Prerequisites, then the Alien and World colors
	4. The watermark

## Skins

The two implementations of [Visual Design](../meta/VisualDesign.md):
its ideas and Card anatomy, in measures, colors and fonts.

### Legacy

The 8-bit look of the legacy prototype, the reference, see
[ADR 0002](0002-appearance.md):

1. The [[Type]] by a large pale image in the middle of the card
2. The [[Class]] and the [[Level]] by a colored box in the corner,
   the [[ExtraPrice]] by a small number after it
3. In a [[Pocket]] the [[Type]] image is under the next card: the
   top band shows the box and the words only
4. The 8-bit font, a word over 6 letters shrinks to fit

### Badge

A brief for whoever draws the cards. Measures are on the 63 × 88 mm
card, about 4 px a mm in the legacy pixels (250 × 350).

#### Anatomy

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

#### Colors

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

#### Fonts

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

#### Type shapes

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

#### Class symbols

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

#### Board and interface

No 8-bit left in the badge skin; the legacy skin keeps all of it.

1. Panels and controls in dark glass, Barlow for the text, Barlow
   Condensed for titles, buttons and amounts: `skin/ui.css`
2. The board, `skin/board.css`: pile names, Star numbers, Space
   lengths and the Show box notes in Barlow Condensed; pile frames
   as thin lines; Space tiles as in the legacy. The page as large as
   the board, no legacy canvas to scroll over; the card shown on a
   hover right of the Scoreboard, not over its labels
3. A card back is one design, half hatched: turned, the hatched half
   marks the End that is off, the lower half of a hidden card, the
   upper half of a damaged one, with the legacy stripes of the deck
4. Layout A, `pp/badge.ts`: the legacy corners with the folded piles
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

1. Every card carries both DOMs, one hidden: a little more DOM per
   card, no second build
2. A shape change touches `shapes.ts` only, the canvas copies it
3. The Hero is Font Awesome Free `user-large`, CC BY 4.0: the
   Deck gallery credits it beside game-icons.net
4. The legacy skin stays the default until the badge skin is
   accepted; then the default flips by `VITE_SKIN`, legacy stays one
   toggle away
