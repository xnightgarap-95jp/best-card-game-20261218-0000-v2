# Moonfall Menagerie

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![make.fun rank](https://make.fun/badge/best-card-game-20261218-0000/xnightgarap-95jp/best-card-game-20261218-0000-v2/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![make.fun reward](https://make.fun/badge/best-card-game-20261218-0000/xnightgarap-95jp/best-card-game-20261218-0000-v2/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A beast-card duel under the market lanterns. Summon illustrated beasts,
combine them three ways, and counter the Moonfall Keeper — whose next move
is always telegraphed as an **intent** with its counter named, so every hand
is a decision: race face, wall up with Guard, or hold the counter-suit beast.

## How to play

Open `game/index.html` in desktop Chrome (offline, no network, no libraries),
or serve the folder with any static server.

- Click a hand card to select it, click again (or press Enter) to summon.
  Keys `1`–`7` / arrows select, `E` or Space ends the turn, `M` mutes.
- Energy grows 3 → 8. End Turn and your beasts strike: Guard beasts must be
  hit first, Swift strikes twice, counter-suit hits deal +2.
- Bring the Keeper (28 life, opens with a beast on the table) to 0 before
  your 24 life runs out.

## Suits, traits, combos

Four suits told apart by colour **and** shape: Ember (flame) > Thorn (leaf) >
Tide (droplet) > Ember; Star is wild. 32 named beasts, each illustrated
procedurally in canvas — silhouette family, suit weather, moon, glowing eyes.

- **Pair Bond** — two beasts of one rank: both +2/+2.
- **Suit Trio** — three of one suit: heal hero 3, mend the trio.
- **Run of Three** — three ranks in a row: +1 energy and draw.
- **Counter** — Ember/Thorn/Tide triangle deals +2 damage.
- Traits are rules: Guard, Swift, Spark (1 to foe), Bloom (heal 2),
  Echo (draw on combo).

## Structure

- `game/src/cards.js` — suit/card pool, traits, seeded deck.
- `game/src/art.js` — procedural beast illustration per card.
- `game/src/engine.js` — turns, energy, combos, combat, telegraphed AI.
- `game/src/render.js` — lantern table, cards, HUD, title/win/loss screens.
- `game/src/main.js` — loop, input, slide/flip/lunge choreography.
- `game/src/shots.js` — deterministic `?shot=cover|title|win|loss` scenes.
- `game/src/audio.js` — oscillator sound effects, no audio files.
- `main.ts` — copies `game/` + `screenshots/` out and builds the dossier.
