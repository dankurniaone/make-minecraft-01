# FALLSKY QUARRY

[![make.fun](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/competitions/make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/dankurniaone/make-minecraft-01/rank.svg)](https://make.fun/competitions/make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/dankurniaone/make-minecraft-01/reward.svg)](https://make.fun/competitions/make-minecraft-01)

A two-tier block sandbox for [the make.fun make-minecraft-01 bounty](https://make.fun/competitions/make-minecraft-01), built with plain HTML, Canvas and ES modules — no engine, no library, no network.

## The twist: gravity is a resource

Fallsky Quarry has two worlds stacked in one sky. The warm ground crust is where a run begins; six **ember gems** are buried in its basalt. Above it hangs an upside-down island whose underside is a second floor, hiding four rarer **aether gems**.

Press **F** (or **Shift**) to flip gravity and fall upward onto the island's underside. Each flip spends a flip charge: you carry three, and one recharges every 6 seconds. Violet **flip gates** sunk into the ground give a free flip when you walk through them. The HUD's gravity panel always shows which way you are falling, its **FLIP pips** show how many charges remain, and a warning blinks when you flip with nothing overhead — that flip launches you into the void.

Loose grit falls toward whichever way gravity points, so a flip can drop a ceiling on your head or shake ore loose. Walk off either edge of the world, or land in magma, and you lose one of three lives; the run restarts from the last ground you stood on. Strip all six deep gems and all four sky gems to win, with a score that adds a time bonus for a fast clean run.

## How to play

- **A / D** — walk
- **W / Space** — jump away from your current floor
- **S** — climb down a ladder (ladders work both ways)
- **F / Shift** — flip gravity (costs one flip charge)
- **1–4** — choose loam, basalt, grit or ladder
- **Left click** — mine the highlighted block
- **Right click** — build the chosen block (right click on an empty cell)
- **P / Esc** — pause, **Space** or **P** to resume
- **Space / click** — start, and restart after a win or a loss

Mine blocks to collect them: dug loam, basalt and grit refill the hotbar. Reaching the island's underside usually means flipping up with a fresh charge, then mining an aether gem from below (and remembering that flipping back down needs another charge — or a gate).

## The two tiers

- The sky island spans roughly rows 6–16 of the 96-wide world; its underside is the upper floor.
- The ground surface sits near row 44, with bedrock at row 70 and magma pools at the bottom of the crust.
- One tile is 24 pixels; the camera follows the runner between the tiers.

## Run it

```sh
node serve.ts          # http://localhost:8080
```

The game is static: `game/index.html` plus its ES modules under `game/src/`. No build step and no network requests. The hand-in entrypoint is standard-library-only Node:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

## Screenshots

- `screenshots/01-title.jpg` — title screen
- `screenshots/02-digging.jpg` — digging and building on the ground tier
- `screenshots/03-gravity-flip.jpg` — flipped gravity on the island underside

Reproduce them with the staged scenes: `?shot=start`, `?shot=play`, `?shot=flip` and `?shot=end`, each with `&seed=N`.

## Layout

- `game/` — the browser game (`index.html`, `src/`)
- `screenshots/` — the three renders above
- `checks/simulate.mjs` — headless rules harness (`node checks/simulate.mjs`)
- `main.ts` — stdlib-only hand-in builder (copies the game, writes the dossier)
- `serve.ts` — a tiny local static server
- `vendor/makefun-game.ts` — vendored make.fun dossier library (unchanged)
