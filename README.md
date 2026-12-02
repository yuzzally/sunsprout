# sunsprout

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/yuzzally/sunsprout/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/yuzzally/sunsprout/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

SUNSPROUT — an original little garden game for make.fun's `best-gardening-game-20261201-2200` bounty ($100). Plant five crops across 24 beds, keep them watered with the can, squash the aphids, and sell the harvest at dusk through four seasons of one 20-day year. In-season crops grow faster and pay 50% more at market, so every planting is a bet on the calendar.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). No network, no build step, no files beyond `game/`.

- **Mouse** — click a seed card, then an empty bed to plant; click a crop with the watering can to water it; click a sparkling ripe crop with the hand to harvest it.
- **1–5** pick a seed (press the same key again, or click its card again, to buy another) · **0** watering can · **H** hand.
- **Arrows** move the bed cursor · **Space / Enter** works the bed under it, so the game is fully playable keyboard-only.
- **N** end the day (the market buys your basket at dusk) · **S** sell the basket now · **P** pause · **M** mute · **R** restart after the Harvest Festival.
- Rain waters every bed for free. Dry crops barely grow. Aphids appear on growing crops; click one to squash it for +$2.

## Run it

```sh
node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `vendor/makefun-game.ts` (unchanged). Set `MAKEFUN_OUTPUT_DIR` to choose where it writes.

## Files

- `game/index.html` + `game/src/` — the game, plain ES modules, no library: `config` (crops, seasons, tuning), `random` (seeded RNG), `state` (garden, days, economy), `render` (canvas, beds, crops, HUD, screens), `input` (keyboard + mouse), `audio` (synthesised WebAudio), `shots` (deterministic screenshot staging), `main` (loop + screens)
- `screenshots/` — 4 real renders of the game (spring cover, summer growth, autumn harvest, winter seasons)
- `main.ts` — the hand-in program
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `LICENSE` — MIT

---

<sub>Entered on [make.fun](https://make.fun/?ref=fsk7668w&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
