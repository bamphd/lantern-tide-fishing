# lantern-tide-fishing

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/bamphd/lantern-tide-fishing/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/bamphd/lantern-tide-fishing/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**LANTERN TIDE** — a complete, original fishing game on a lantern-lit pier at night. Aim and charge your cast: where the bobber lands picks the water — Shallows, Lantern Glow or the Deep Channel — and each zone holds different fish. Nibbles lie; strike only when the bobber plunges, then fight the fish on line tension: reel in the green, ease off when it surges, or the line snaps and the hook slips. Ten original species from Cinder Minnow to the legendary Old Ember, every catch weighed, priced and counted in the logbook, and the night's worth tracked against its target while coins buy rod, line, bait and lantern upgrades that change the cast, the fight and the odds. Dusk slides into deep night and the heavy fish rise. It runs offline in a desktop browser from static files: no network, no libraries, all art and sound synthesized in code.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static file server and open `index.html`.

## How to play

- **↑ ↓ / mouse** — aim the cast · **hold SPACE / mouse** — charge power, release to cast
- **SPACE / click** — strike when the bobber plunges (nibbles are lies; too soon spooks it)
- **Hold SPACE** — reel; keep tension in the GREEN. Red snaps the line, slack slips the hook
- **TAB** logbook · **B** pier shop (↑↓ + ENTER, or 1–4, or click) · **P** pause · **M** mute
- `?seed=N` replays a night cast for cast

## Structure

One job per file, named for what it does: `config.js` zones/species/gear data, `random.js` seeded RNG, `fight.js` the tension model, `state.js` the cast→bite→fight→catch state machine, `fishart.js` species silhouettes drawn from code, `render.js` the pier scene, `hud.js` counter/logbook/shop/tension meter, `input.js` keyboard+mouse, `audio.js` WebAudio synth, `shots.js` deterministic screenshot states, `main.js` fixed-step loop. `main.ts` hands the entry in (copies `game/` + `screenshots/`, writes the dossier).

Screenshots are real renders of the game's own code via `?shot=cover|cast|catch|shop`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
