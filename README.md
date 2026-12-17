<a href="https://make.fun/c/best-stealth-game-20261216-1200"><img src="https://make.fun/badge/best-stealth-game-20261216-1200.svg" alt="make.fun competition badge"></a>
<a href="https://make.fun/c/best-stealth-game-20261216-1200"><img src="https://make.fun/badge/best-stealth-game-20261216-1200/Abkhas/stealth-fb4-r3-20261217/rank.svg" alt="make.fun rank badge"></a>
<a href="https://make.fun/c/best-stealth-game-20261216-1200"><img src="https://make.fun/badge/best-stealth-game-20261216-1200/Abkhas/stealth-fb4-r3-20261217/reward.svg" alt="make.fun reward badge"></a>

# LEAP OF THE GLASSHOUSE

A rainy-glass stealth heist for the make.fun competition
[best-stealth-game-20261216-1200](https://make.fun/c/best-stealth-game-20261216-1200).

You are a thief in a glass station. Four keepers patrol with red vision cones. The station
light sweeps a shade band across the floor: inside the band you are hidden from sight, but the
wet floor there carries your footsteps further. Walk to the jewel crate, take it, and reach
the rear door unseen. The door takes only the crate.

## Play

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

Open http://localhost:8080 in desktop Chrome.

| Key | Action |
| --- | --- |
| WASD / arrows | move |
| Ctrl or C (hold) | sneak (silent) |
| Shift | dash (costs crowns) |
| E | take the crate |
| Q | throw a coin (noise, costs crowns) |
| F | pull the brake cord (holds the light, costs crowns) |
| P | pause / resume |
| R | retry the stop |
| Esc | pause, then the almanac |

## What is in the campaign

48 carriages x 8 stops = 384 levels, each with its own seed: 20 cover kinds, four named
keepers, the shade clock and the jewel crate. 1,152 medals (three per stop, in grade order
S/A/B). A bot planned against the exact guard schedule crosses all 384 stops unseen; its worst
brush with a cone peaks at 63.3% WARY. Every number in the footer is reproduced by
`node game/tools/verify.js`.

## Build the entry

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with
`buildDossier` from the vendored `vendor/makefun-game.ts` (kept unchanged from the kit).

## Check it

```sh
node game/tools/verify.js        # the footer arithmetic and the unseen proof
node game/tools/flow-test.js     # the game's rules, 17 checks, in Node
```

The browser check (`game/tools/browser-check.html`, opened through `serve.ts`) covers what only
a browser can: real key events switching screens.

## Layout

- `game/` the game itself: static files, no build step, `index.html` plus ES modules in `game/src/`
- `screenshots/` the entry's shots (the first by name is the cover)
- `main.ts` the entry program; `serve.ts` the dev server
- `vendor/makefun-game.ts` the kit's dossier library, unchanged
- `TRANSCRIPTS.md` the session's command log

MIT licensed (see `LICENSE`).
