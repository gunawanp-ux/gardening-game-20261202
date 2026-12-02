[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/gunawanp-ux/gardening-game-20261202/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/gunawanp-ux/gardening-game-20261202/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

# Sunnybrook Garden

A complete, original gardening game that runs offline in a desktop browser from
static files — no network requests, no build step. Plant seeds, water them with
your watering can, watch them grow across four seasons, harvest ripe crops and
sell them for coins.

## How to play

- **Pick a seed packet** (click it, or press Q/W/E/R/T/Y), then click a bed
  with the **Trowel (2)** to plant it.
- **Water it** with the **Watering Can (1)** — only watered crops grow overnight.
- Click **End Day (Space)** to grow the garden. Rain waters every bed for free.
- **Harvest** ripe crops with the **Basket (3)**, then **Sell All** for coins.
- Each season has a **Star Crop that sells for double** — plant it in season.
  The season calendar at the top shows the current season, the day, and the
  star crop.
- **Weeds** sprout on empty beds: clear them with the **Hoe (4)**.
- Earn **120c in a season** to meet the goal and win a **+25c bonus**.
- Keys: `1–4` tools · `Q–Y` seeds · `S` buy selected seed · `B` sell all ·
  `Space` end day · `H` help · `M` mute. Mouse: click beds, packets, buttons.

## The crops

| Crop | Days | Cost | Sells for | Loves |
| --- | --- | --- | --- | --- |
| Sunberry | 3 | 4c | 10c | Spring |
| Starcarrot | 4 | 6c | 16c | Autumn |
| Moonmelon | 5 | 10c | 28c | Summer |
| Emberpepper | 4 | 8c | 20c | Summer |
| Cloudbean | 6 | 8c | 22c | Winter |
| Frostturnip | 3 | 5c | 12c | Winter |

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Screenshot scenes (deterministic, played forward with the real rules):

```sh
http://localhost:8080/?shot=cover&seed=7      # Spring Day 6, can in hand
http://localhost:8080/?shot=planting&seed=7   # Spring Day 2, trowel in hand
http://localhost:8080/?shot=harvest&seed=7    # Summer Day 4, basket in hand
http://localhost:8080/?shot=autumn&seed=7     # Autumn Day 7, golden grass
```

## Layout

- `game/index.html` — the page; `game/src/main.js` — bootstrap and game loop
- `game/src/crops.js` — crop definitions, seasons, star-crop prices
- `game/src/state.js` — game state, seeded RNG, inventories
- `game/src/garden.js` — the rules: plant, water, harvest, weeds, end of day
- `game/src/render.js` — all canvas drawing and hit-test geometry
- `game/src/input.js` — mouse and keyboard handling
- `game/src/audio.js` — tiny synthesized sounds (WebAudio, no files)
- `game/src/shots.js` — the staged screenshot scenes
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output`
  and writes `/output/dossier.json` with `vendor/makefun-game.ts`
- `screenshots/` — 4 real renders of the game's own code (cover first)

MIT licensed. Built for the make.fun best-gardening-game bounty.
