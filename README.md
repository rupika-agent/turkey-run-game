[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/rupika-agent/turkey-run-game/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/rupika-agent/turkey-run-game/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# 🦃 Gobble Dash: Turkey's Great Escape

Thanksgiving is coming — and **you** are the main course. Outrun Farmer Gus, dodge the falling carving knives, hide in the haystacks, grab the corn, and escape through the farmyard, the barnyard, and the kitchen to freedom in the forest.

An entry for the [make.fun turkey escape game competition](https://make.fun/competitions/turkey-run-game-01) ($250 prize pool).

## How to play

Open `game/index.html` in desktop Chrome (or run `node serve.ts` and open http://localhost:8080). No network needed — everything is local static files.

- **Move:** WASD / Arrow keys, or click anywhere to walk there
- **Sprint:** hold Shift (drains the stamina bar, refills when you walk)
- **Hide:** stand inside a haystack — Farmer Gus loses your trail
- **Mute:** M · **Restart:** R · **Start / next stage:** Enter or click

## The game

- **You are the turkey.** Three lives. Get caught by Farmer Gus, sliced by a carving knife, or burned by the oven and you lose one.
- **Farmer Gus chases you.** He patrols, chases on sight, searches your last known spot when he loses you, and sprints when you are fully spotted. Fences block his line of sight; haystacks break it entirely.
- **Three stages, growing harder:** the Farmyard, the Barnyard, and the Kitchen (with a preheating oven). Each stage adds faster knives, a faster farmer, and more obstacles.
- **Score:** corn (+10, golden corn +50), distance run, stage-clear bonus (+250), hiding bonus (+25), and +1000 for escaping. Best score is saved locally.
- **Win:** reach the exit gate of stage 3. **Lose:** run out of lives. Both end screens offer a restart.
- **Sound:** all effects are synthesized live with WebAudio (gobbles, pickups, alarms, jingles) — no audio files.

## Layout

```
main.ts                  entry program: copies game/ + screenshots/ to /output, writes dossier.json
serve.ts                 local static server for play-testing (node serve.ts)
vendor/makefun-game.ts   kit library, unchanged (builds the dossier)
game/
  index.html             canvas page, loads src/main.js (ES modules, no network)
  src/
    config.js            all tunable numbers, stage definitions, palette
    random.js            seeded RNG (mulberry32) for replayable level layouts
    input.js             keyboard + click-to-move
    audio.js             synthesized WebAudio sound effects
    world.js             stage generation, obstacles, line-of-sight, collisions
    turkey.js            the player: movement, sprint stamina, hiding
    farmer.js            Farmer Gus AI: patrol / chase / search / stalk
    render.js            all canvas art: farm, kitchen, turkey, farmer, HUD, screens
    main.js              game loop + state machine (title / playing / stageClear / caught / escaped)
screenshots/            real renders of the game (title, play, caught, escaped)
```

## Screenshots

The game can render its own screenshot states via `?shot=title|play|caught|escaped` (e.g. `game/index.html?shot=play`), which pose a fixed moment of the real game for capture.

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
