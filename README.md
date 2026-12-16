---
status: draft
scope: meta
---

# 8-bit Galaxy

## Docs

1. [PITCH.md](PITCH.md) - the game pitch
2. [rules/](rules/index.md) - the rules, the source of truth
3. [meta/](meta/Backlog.md) - the [[Backlog]], reviews and playtest
   procedure
4. [ideas/](ideas/README.md) - ideas out of the rules
5. [lore/](lore/LoreVariants.md) - [[LoreVariants|Lore variants]] and
   their stories
6. [games/](games/README.md) - [[games|Played games]] and the playtest
   report
7. [[Docs]] - how the docs are kept: frontmatter, scopes, statuses
   and review items
8. [AGENTS.md](AGENTS.md) - how to write and check the docs

## About

A 4X strategy card game, see [PITCH](PITCH.md). The rules live in
`rules/`, the source of truth; the code follows them, see
[ADR 0001](adr/0001-engine-and-multiplayer.md).

## Run

```bash
npm install
npm run dev      # client at http://localhost:5173
npm run server   # game server at ws://localhost:2567, for online play
npm test         # engine tests
mise run site    # the site in dist/: game, pp/, docs.html
```

- **Hot seat**: two players at one screen, the screen is covered
  between turns; `open hands` plays without secrets
- **Online**: `Create game` gives an invite link for the rival, the
  server holds the game, every player sees only their view
- **Replay**: `Replay…` in the lobby opens a saved game, `Replay` the
  hot-seat game of this browser: the board shows the position after
  any move, open or as one player saw it, `Play from here` goes on
  playing; an `Export` keeps the start and every move since, an older
  one shows its last position and log only
- `?seed=N` in the URL starts a reproducible hot-seat game
- `VITE_LOOK=pp` builds the pixel perfect look, served at `/pp/`, see
  [ADR 0002](adr/0002-appearance.md)
- `?skin=badge` draws the cards of `/pp/` and `deck.html` with the
  corner badge, `Skin` switches back, see
  [ADR 0005](adr/0005-card-skin.md)
- `VITE_SERVER_URL` points the client to another server, a path
  like `/colyseus` is on the page host, as on the site

## Play

The board has your [[Home]] along the bottom with your [[Laboratory]]
and [[Factory]] on the right, the rival's along the top and on the
left; card colors and borders tell the players apart, the [[Field]]
turns so that your [[Home]] [[Star]] is at the bottom.

The pixel perfect look at `/pp/` has the first player's [[Home]] at
the bottom right, hover a card to see it in the Show box, hover a pile
to fan it out, the panels show up at the top right when needed.

1. Click a card in your [[Hand]]: take it off to a [[Star]] you
   control, or start an action
2. The action panel shows what is missing: pick the destination,
   click participants on the [[Field]] or in [[Hand]], then `Perform`
3. [[Play]] cards, then `End turn`; ending with no play passes
4. `Undo` takes back moves of the current turn that revealed nothing
5. `Table` mode makes free moves for what the engine doesn't
   handle yet, every one is logged for both players

## Code

- `packages/engine`: pure TypeScript rules, no DOM:
  `apply(state, player, move)` returns a new state or the broken
  rule, `viewFor(state, player)` hides what a player may not see
- `packages/client`: Vue 3 + Vite, renders a view, sends moves
- `packages/server`: Colyseus room that runs the engine
- `packages/bot`: a seat for a player outside the browser, e.g. an
  AI: `seat.ts` joins a room and keeps the view in files,
  `move.ts` sends moves written in [[Notation]], waits for the
  [[Turn]] or tries a move on the view; `--first` asks to move first
- `packages/engine/src/data/deck.json` is generated from
  `rules/Cards/Deck.md`: run `npm run cards` after editing the deck
- `packages/engine/src/scenario.ts` holds the first duel setup,
  values the docs don't set yet are marked `ASSUMPTION`

## Credits

Images of card types are from [game-icons.net](https://game-icons.net)
by Delapouite and Lorc, licensed under
[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), see
`public/images/types/README.md` for each icon.

## License

This project is released under the terms of the **CC BY-NC-ND**
[license](LICENSE). Read more [about the
license](https://creativecommons.org/licenses/by-nc-nd/4.0/).

Copyright ©2021-2024, Andrii Vasyliev (<sol@hiqdev.com>)

[![CC
BY-NC-ND](https://i.creativecommons.org/l/by-nc-nd/4.0/88x31.png)](https://creativecommons.org/licenses/by-nc-nd/4.0/)
