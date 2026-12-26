# best-open-world-game-20261224-0000

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/arukh89/best-open-world-game-20261224-0000/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/arukh89/best-open-world-game-20261224-0000/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**Embervale Courier** — an open-world delivery adventure in a sunset valley.
Ride your horse-cart between six named towns, deliver twelve chained parcels,
choose the fast toll bridge or the free forest trail, find twelve hidden
relics, run 24 townsfolk errands (talk to any of the 24 townsfolk, E),
collect 60 ember shards scattered along the roads, race 6 time-trial gates
(start arch starts the clock, chequered finish arch stops it, best time
kept), upgrade your cart, and watch day turn to night over the river.
Keyboard and mouse, offline, no build step.

Controls: WASD ride · Shift gallop · Space brake · E deliver/talk ·
F walk on foot · M full map · Tab courier ledger + upgrades · drag to look.

## Run it

```sh
node serve.ts   # or any static server over game/
# then open http://localhost:8080
```

Hand-in program (Node 22): `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>

## Asset credits (CC0)

Forest vegetation (trees, bushes, rocks) uses the **KayKit Forest Nature
Pack** by Kay Lousberg — https://kaylousberg.itch.io/kaykit-forest —
licensed CC0 (public domain). Town props (market stalls, wells, barrels,
fences) use the **Avramania Free Medieval Collection** —
https://avramania.itch.io/free-collection — licensed CC0. Models live in
`game/assets/` and load offline; the procedural valley remains as fallback.
Three.js and its GLTFLoader are vendored in `game/vendor/` (MIT).
