# Hollowmere — 144 Rooms, 72 Haunts, 96 Relics

[![make.fun](https://make.fun/badge/best-horror-game-20261220-1600.svg)](https://make.fun/competitions/best-horror-game-20261220-1600)
[![rank](https://make.fun/badge/best-horror-game-20261220-1600/janiyabautista613/hollowmere-horror-dec21/rank.svg)](https://make.fun/competitions/best-horror-game-20261220-1600)
[![reward](https://make.fun/badge/best-horror-game-20261220-1600/janiyabautista613/hollowmere-horror-dec21/reward.svg)](https://make.fun/competitions/best-horror-game-20261220-1600)

A complete original horror game that plays offline in a desktop browser from
static files. The house has **144 rooms** across **12 wings**; something is
standing in most of them. Aim your torch cone with the mouse, keep the
half-seen things at the edge of the light, collect **3 Moon Sigils** per wing,
and take the stair — twelve wings down to dawn.

## Exact content counts (computed from the data tables at runtime)

| Content | Count | How |
| --- | ---: | --- |
| Rooms | **144** | 12 wings × 12 named rooms each |
| Haunts | **72** | 12 families × 6 epithets, each with its own behaviour |
| Relics | **96** | 16 kinds × 6 materials |
| Lore notes | **60** | 5 per wing |
| Upgrades | **36** | 6 tracks × 6 ranks |
| Modes | **6** | Story Escape, Nightmare, Blackout, Relic Hunt, Endless Descent, Dawn Rush |
| Endings | **4** | Dawn Door, New Tenant, Moth, Heart of Hollowmere |

## How to play

- **WASD / arrows** move · **mouse** aims the torch cone · **Shift** sprints (loud — the Bell Warden hears it)
- **E** interact (stair) · **Q** drop a salt ring haunts cannot cross · **F** dim/bright torch
- **C** codex (72 haunts, 96 relics, 60 notes, 36 upgrades) · **M** atlas map · **P** pause · **N** mute
- Health, sanity and torch battery are all resources: darkness and nearby
  haunts drain sanity, candles restore it, batteries refill the torch.
- Haunts behave by family: Sister Static only moves while unobserved, Mother
  Moth is drawn to a bright torch, Auntie Vesper snuffs candles, the Mirror
  Twin copies your route, and Old Hollowmere is the house itself.
- Between wings, spend relic shards on 36 upgrades across 6 tracks.
- Procedural WebAudio drone, heartbeat, footsteps and stings — no audio files,
  no network requests, no external assets.

## Run it

```sh
node serve.ts          # serves game/ on http://localhost:8080
# or open game/index.html through any static file server
```

`main.ts` (Node 22) copies `game/` and `screenshots/` to the output directory
(`MAKEFUN_OUTPUT_DIR` outside the grader) and writes `dossier.json` with the
kit's `vendor/makefun-game.ts`, unchanged.

## Source layout

- `game/src/data.js` — wings, 72 haunts, 96 relics, 60 notes, 36 upgrades, 6 modes, 4 endings
- `game/src/world.js` — procedural wing generation (12 rooms, door graph, furniture, pickups)
- `game/src/render.js` — torch-cone darkness, half-seen haunts, HUD, title, codex, atlas, endings
- `game/src/main.js` — game loop, haunt AI, resources, input, screenshot staging
- `game/src/audio.js` — procedural WebAudio soundscape

MIT licensed. Original idea, art, names and sounds.
