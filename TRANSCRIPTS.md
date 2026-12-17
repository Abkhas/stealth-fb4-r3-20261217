# Transcript log

This build was made with Codebuff (Freebuff) as the coding agent, driving the tools below.
The full session transcript is the agent conversation itself; this log records each command
and its result so the reasoning can be followed from the files.

## Session commands (in order)

The requests and commands that made this entry, condensed from the session:

1. Read the make.fun kit (`RULES.txt`, `kit.json`, `competition.yaml`) and the starter's files
   (`main.ts`, `serve.ts`, `shots.json`, `game/src/*.js`, `vendor/makefun-game.ts`) as reference.
2. `mkdir -p vendor game/src game/tools screenshots`
3. `cp best-stealth-game-20261216-1200-kit/starter/vendor/makefun-game.ts vendor/makefun-game.ts`
   (kept unchanged; `sha256 dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129`)
4. Wrote `main.ts` (copies `game/` and `screenshots/` to the output directory, builds `dossier.json`
   with `buildDossier` from the vendored library) and `serve.ts` (a static dev server for `game/`).
5. Wrote the game: `game/index.html` and the modules under `game/src/` (see the source outline).
6. `node --input-type=module -e ...` bot smoke runs: the first bot got caught on 3 of 7 levels,
   so the bot was rewritten as a time-expanded grid search over the guard schedule.
7. `node --input-type=module -e ...` again: 5 of 7 levels unplannable, because the search never
   revisited a cell; fixed with phase-bucketed deduplication.
8. `node --input-type=module -e ...` on 40 levels: 37 escaped but only 9 with zero brush;
   the visibility probe was padded by the player's body radius, and the generator now shifts
   guard phases until a level has an unseen route.
9. `node --input-type=module -e "import { proveAll } ..."` over the whole campaign:
   `{"seen":384,"clean":225,"escaped":384,"played":384,"worst":63.3,"worstIndex":239}` (48 s).
10. `node game/tools/verify.js`:
    `levels: 384 (want 384)`, `medals: 1152 (want 1152)`, `cover kinds claimed: 20 (want 20)`,
    `cover kinds placed somewhere: 20 (want 20)`, `bot crossed unseen: 384 (want 384)`,
    `worst peak WARY %: 63.3`, exit 0.

## How the build was verified

- The campaign arithmetic is checked against the code, not copied from this file:
  `node game/tools/verify.js` prints each count and exits non-zero if a claim is false.
- The unseen claim is a real play: the bot plans against the guards' exact schedule and the
  shade clock, then replays the plan through the same simulation the player plays.
