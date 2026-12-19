# NINTH BELL AIRLIFT

[![Make the best flight game](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![Rank](https://make.fun/badge/best-flight-game-20261219-1200/Abkhas/flight-exact-fb1-20261219/rank.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![Reward](https://make.fun/badge/best-flight-game-20261219-1200/Abkhas/flight-exact-fb1-20261219/reward.svg)](https://make.fun/c/best-flight-game-20261219-1200)

**NINTH BELL AIRLIFT: 9 sorties, 18 stages, 3 storm fronts, 18 refits, 20 feats - fly a rescue flying boat through Ha Long Bay before Typhoon No. 9, greasing sea-lane landings in a rising swell**

A complete hand-drawn canvas flight game. You are Linh, pilot of the cream-and-red rescue flying boat **Hai Au 07**. Fly nine rescue sorties over Ha Long Bay's karst towers, sea lanes, junks and lighthouse before the storm wall closes the bay.

## Play

The game is static files under `game/` with no build step and no network requests.

```bash
node serve.ts --port 9321
# open http://127.0.0.1:9321/
```

`?shot=cover|cockpit|turnaround|debrief&seed=9` stages the four screenshot scenes. `?sortie=9` is a development jump to a later sortie.

## Controls

| Key | Action |
| --- | --- |
| `W` / `S` | Pitch up / down |
| `A` / `D` | Roll left / right |
| `R` / `F` | Throttle up / down |
| `Space` | Drop a flare / action |
| `1` / `2` | Decide priced prompts (BINGO FUEL, GO AROUND?) |
| `1` / `2` / `3` | Pick REFUEL / REPAIR / REFIT at turnaround |
| `C` | Chase / cockpit view |
| `G` / `L` / `B` | Gear / flaps / brakes |
| `M` | Storm chart |
| `P` | Pause |
| `Enter` | Confirm |
| `R` / `S` | Retry / change seed (outside flight) |
| `Esc` | Hangar |

## The loop

- **9 sorties** — CHECK RIDE, THE NARROWS, STORM WARNING, MEDEVAC AT CUA VAN, LOST JUNK, SUPPLY RUN, LIGHTHOUSE KEEPER, HEAVEN'S GATE, LAST LIGHT.
- **18 stages**, **3 storm fronts** (OUTER BAND, GUST FRONT, NINTH BELL), **18 refits**, **20 feats** — all counted from data arrays.
- Thread rings on speed for **+6000**. Clean turns and on-speed holds extend the discipline ladder: **STEADY x1 → SMOOTH x2 → IN THE GROOVE x4 → ON RAILS x8**. Sloppy turns break it.
- Priced decisions: **BINGO FUEL** — 1 STRAIGHT IN burns 38 kg, drops 2 rings (−12,000) and saves 30 s; 2 PRESS ON burns 43 kg, keeps the rings (+12,000) and loses 30 s. Spare = fuel left − burn; dry = lose. **GO AROUND?** — 1 GO AROUND costs 25 kg + 90 s; 2 CONTINUE accepts 35% more hard-sink damage.
- **TURNAROUND — pick 1 of 3**: REFUEL (25→95%, +633 kg, climb −192 fpm, −9 min), REPAIR (float 42→87%, −11 min), REFIT (LEAN MIXTURE burn −8%, −5 min, saves 44% vs refuel).
- **LEAP C — LANDING MASTERY**: every touchdown is graded by sink, speed, offset, crab, float symmetry and swell phase. 640 fpm costs 17 gear and 29 hull (100→83, 100→71); a 176 fpm greaser costs 0. Bounce and porpoise are recoverable. Every sortie records a 10 Hz trace; the EVERYONE HOME debrief draws the real recorder graph and touchdown diamond.

## Screenshots

| Cover | Cockpit |
| --- | --- |
| ![Cover](screenshots/01-cover.jpg) | ![Cockpit](screenshots/02-cockpit.jpg) |

| Turnaround | Debrief |
| --- | --- |
| ![Turnaround](screenshots/03-turnaround.jpg) | ![Debrief](screenshots/04-debrief.jpg) |

Eye-check contact sheets at 768 / 384 / 192 px are in `eye-check/`.

## Source

`game/src/` holds 50 one-job modules: flight model, throttle discipline, turn coordinator, stall/buffet, speed gates, ring threading, discipline ladder, fuel planner, bingo decision, damage model, float/hull, engine health, storm fronts, gust cells, downdraught columns, sea state, landing grader, touchdown recorder, crash investigator, mission goals, sortie board, sortie decisions, turnaround economy, refit catalog, mechanic crew, feat ledger, score ledger, radio script, chart plotter, instrument panel, dial renderer, chase camera, cockpit view, karst world, sea renderer, rain/spray, rescue cast, save slots, seeded random, sound engine, input map, shot director, cover shot, plus the HUD, HUD screens, renderer, drawing helpers, campaign data and boot.

`vendor/makefun-game.ts` is the kit's unchanged dossier library. `main.ts` is the kit's hand-in program with NINTH BELL AIRLIFT entry identity and a dossier-size log; it copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.

## Checks

```bash
node tools/playtest.mjs        # counts, LEAP C math, 9-sortie autopilot campaign, shot data, no-network scan
node tools/shoot.mjs           # 4 x 1024x640 JPEG shots + eye-check sheets
node tools/browser-test.mjs    # headless Chrome: hangar, controls, decision, touchdown, turnaround, debrief
```

## License

MIT. See `LICENSE` (`SPDX-License-Identifier: MIT`).
