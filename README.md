# Embervale — The Lantern Road

[![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/duanfayutui-pixel/embervale-lantern-road/rank.svg)](https://make.fun/c/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/duanfayutui-pixel/embervale-lantern-road/reward.svg)](https://make.fun/c/best-open-world-game-20261224-0000)

An original open-world game that runs offline in a desktop browser, built for
[make.fun's best open world game bounty](https://make.fun/c/best-open-world-game-20261224-0000).

Cross a whole valley — lantern town, river bridge, lavender fields, autumn
mill, castle pass and a windy coast — on foot or by pony cart. Follow the gold
quest route on the minimap and atlas, gather five sunshards, relight three
beacons, deliver Mira's festival parcel, and ring the bell under the fireworks.

## Play

```sh
node serve.ts
# open http://localhost:8080
```

No build step and no network requests: `game/index.html` plus its modules and
a vendored three.js build are the whole game.

## Controls

- **WASD** walk / drive, **mouse drag** look, **wheel** zoom
- **E** talk, ride the pony cart, light beacons, ring the bell
- **Shift** sprint, **Space** hop, **M** atlas map, **N** sound on/off
- Click the minimap or atlas to drop a waypoint

## World

Eight named landmarks, four roads, a river you cross by the Singing Bridge,
villagers with their own rounds, sheep, birds, a full day cycle from morning
to starlit night, and one small Muse shrine under the whispering oak.

## Hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` to `out/` and writes `out/dossier.json`.

## License

MIT — see `LICENSE`. The vendored three.js build under `game/vendor/` is MIT
licensed by the three.js authors.
