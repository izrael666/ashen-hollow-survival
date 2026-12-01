# Ashen Hollow — a survival game

[![Competition](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/izrael666/ashen-hollow-survival/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/izrael666/ashen-hollow-survival/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

A complete survival game that runs offline in a desktop browser from its
own files — gather by day, craft by firelight, and survive the wolves
that hunt every night.

**Play it:** open `game/index.html` in desktop Chrome. No network, no
build step, no install. (Or serve it: `node serve.ts`, then open
http://localhost:8080 — only if you keep a copy of `serve.ts` beside it.)

## The game

- **A living valley:** a seeded 2400×1800 clearing with a pond, pines,
  rocks, berry bushes and tall grass — the same seed always grows the
  same valley.
- **Day and night, 120 seconds a turn:** 60 seconds of daylight to
  gather, 60 of darkness to endure. Night is genuinely dark; only
  campfire and torch light cut through it.
- **Health and hunger:** hunger drains over about five minutes, and an
  empty belly drains health. Berries (+25 hunger) and cooked meals
  (+60 hunger, +10 HP) keep you alive.
- **A small inventory:** Wood, Stone, Berry, Fiber — plus the things you
  make from them: Torch, Campfire, Spear, Cooked Meal.
- **Gathering and building:** hold E (or click) near a node to gather it
  in half a second; craft a torch for light, a campfire to hold the dark
  back, a spear to fight, and cook meals over a lit fire.
- **A threat on screen:** wolves hunt every night — two on the first,
  one more each night, up to six. They chase you, shy away from
  campfire light, bite for 8 HP, and die to two spear swings (+25 score).

## Controls

| Key | What it does |
| --- | --- |
| WASD / Arrows | Move |
| E (hold) or click a node | Gather wood, stone, berries, fiber |
| Space or click the wilds | Spear attack (needs a spear) |
| C | Open / close crafting (keys 1–4 craft) |
| F | Place a campfire from your pack |
| Q | Eat a berry (+25 hunger) |
| R | Eat a cooked meal (+60 hunger, +10 HP) |
| P | Pause |
| M | Mute |

Best score is kept in your browser (localStorage).

## Files

- `game/index.html` — the page; `game/src/*.js` — the game, split by job:
  `main.js` (state and loop), `world.js` (the seeded valley),
  `entities.js` (the survivor and the wolves), `render.js` (all drawing,
  night light and HUD), `input.js`, `audio.js` (WebAudio sound effects),
  `rng.js`, `shots.js` (the four screenshot scenes).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/`
  to `/output` and writes `dossier.json`.
- `screenshots/` — four real renders of the game's own code: title,
  a day of gathering, a night at the campfire, and the crafting panel.
- `shots.json` — which `?shot=` scene each screenshot was taken from.

## License

MIT — see `LICENSE`.
