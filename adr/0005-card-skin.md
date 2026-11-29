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
  corner badge, see [Design](../meta/Design.md), Card anatomy: the
  Class color runs up to the Type shape, the card's own color is the
  border between them, `L + X` is written over both
- The legacy look is the reference, it must stay one switch away to
  compare

## Decision

1. **Skin**: a skin is a CSS layer over the `PPFace` DOM; two skins:
	1. `legacy`: the legacy CSS as is, the default
	2. `badge`: the corner badge of meta/Design.md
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
