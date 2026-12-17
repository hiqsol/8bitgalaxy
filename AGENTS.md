---
status: draft
scope: meta
---

# 8-bit galaxy

An Obsidian style wiki: a page has frontmatter, numbered rules and
numbered notes, nested ones indented with tabs; [[Docs]]
defines the `scope` and `status` values.

1. Organize all my input into concise rules and notes
2. Keep only current information: delete obsolete text and resolved
   items, apply an accepted proposal to the rules first; a study
   shrinks to an entry in [[Studies]] once its decisions are made
3. IMPORTANT: an exception lives only on its specific page, the
   general page doesn't mention it: [[Distance]] doesn't mention
   [[Void]], a `core` page doesn't depend on a `duel` one
4. A capitalized word is a defined term, a page name or an alias, and
   is linked; a lowercase one is plain English. A [[Faction]] holds
   the states, a player acts: "[[ControlledBy]] own [[Faction]]", "the
   player shows", see [[Faction#5]], checkdocs flags the mix. Not
   linked: a title or a plain word in italics, *Rules of Play*, a UI
   label in backticks, `Export`, a name `mentions-ignore` of
   `uwiki.toml` lists, `Hidden`
5. Cite a rule by item link: `[[Upgrade#7.2]]`,
   `[[Upgrade#Notes#2]]`; fix them when rules renumber
6. Open items live in [[Backlog]] and [[Guidance]], they set the
   `status` of the page they are about; `stable` only when I approve
7. Write a page like the best one of its kind in `rules/`:
   `BasicActions/Attack`, `TechnologyActions/Upgrade`,
   `TechnologyModifiers/Ambush`, `Cards/Ship`, `Properties/Range`,
   `States/Damaged`, `Resources/MilitaryPower`, `Types/Social`,
   `Home/Hand`, `Field/Asteroids`
8. IMPORTANT: a [[Card]]'s values are its print in the lists of
   [[Deck]] and [[GalaxyDeck]], their one source: [[Class]]es,
   [[Level]]s, [[Ability|Abilities]] and [[Prerequisites]] aren't
   bound by formulae, the patterns of [[GameBalance#7]] are where
   values start, playtest tunes each [[Card]] on its own; never derive
   a value from a pattern or set a [[Card]] back to it. Prose never
   repeats a printed value: name the [[Card]], not its numbers; a
   statement about the lists is checked by
   `packages/engine/test/deck.test.ts` or not written
9. After editing run `mise run link`, then `mise run lint`;
   `mise run fix` wraps pages; move or rename a page with `uwiki mv`;
   lint, hooks and their files: `.config/devkit/AGENTS.md`

## Code

The game is in `packages/`, see `README.md` and
`adr/0001-engine-and-multiplayer.md`:

- The engine holds the rules, never the client or the server
- The engine reads every deck of the rules into `deck.json`: the
  [[Deck]], the [[GalaxyDeck]] with its [[World]]s, the
  [[SpaceBag|Space bag]], the [[Event]] and
  [[Hyperstructure]] examples, the text an [[Event]], an [[Objective]]
  or a [[Monolith]] prints, the technology table; after editing one
  run `npm run cards`, the engine test checks they are in sync. The
  [[Deck]] gallery shows them from the engine, never from the pages
- Run `npm test` and `npm run typecheck` after code changes
- Engine comments link rules pages as `[[Page]]`, values the rules
  don't set are marked `ASSUMPTION` in `scenario.ts`
