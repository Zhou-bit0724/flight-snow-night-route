# 雪夜航线 · Snow Night Route ✈

[![make.fun competition](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![make.fun rank](https://make.fun/badge/best-flight-game-20261220-1200/Zhou-bit0724/flight-snow-night-route/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![make.fun reward](https://make.fun/badge/best-flight-game-20261220-1200/Zhou-bit0724/flight-snow-night-route/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**Thread the red-gold rings over a lantern-lit city in the snow.**

Snow Night Route is a chase-view arcade flight game drawn entirely in code
on one HTML canvas — no images, fonts, libraries or network requests. You
fly a big twin-engine airliner （雪夜航空， red belly, gold cheatline, glass
canopy, blinking nav lights, contrails) through numbered festival rings
above a snowy night city of warm golden windows, across three routes:

1. **雪城环线 · Snow City Circuit** — 12 rings over the snowy downtown under
   a cratered moon.
2. **江灯航线 · River Lights Run** — 14 tighter rings following a river of
   golden reflections, through thicker snow squalls.
3. **黎明进近 · Dawn Landing** — 16 rings down the dawn approach, descending
   onto a lit runway with PAPI lights for the touchdown finale.

42 rings in all, plus drifting sky-lantern pickups （福） that refund fuel and
boost, snow-squall clouds that white out the view and bleed speed, radio
towers with blinking beacons, a combo multiplier up to ×8, hull / fuel /
boost gauges, a compass tape, a route minimap, and a full instrument HUD
showing **altitude, speed and heading** at all times. Engine hum, wind,
ring chimes and hazard thuds are synthesized with WebAudio.

## How to play

| Control | Action |
| --- | --- |
| `W A S D` / `← ↑ ↓ →` | Steer (bank, climb, dive) |
| Mouse move | Steer toward the pointer |
| `Shift` or `Space` (or hold mouse) | Boost (drains the boost gauge) |
| `Q` / `E` | Throttle down / up |
| `1` `2` `3` | Choose route on the title / end screens |
| `Enter` or click | Take off, next route, retry |
| `P` | Pause / resume |
| `R` | Restart the current route |
| `M` | Mute / unmute |

Thread each numbered ring in order — a dashed guide beam points at the next
gate. Perfect-centre passes pay the most, build your combo (up to ×8) and
refund time and boost; grazes pay partial credit, misses break the combo.
Boost is fast but thirsty: fuel, the clock and your hull all turn each
sortie into decisions, and sky lanterns are worth detouring for. Clear all
three routes and put her on the dawn runway to finish the night.

## Run it

The game is static files with no build step. Serve the `game/` folder with
any static server and open it in a desktop browser:

```sh
python3 -m http.server -d game 8080
# then open http://localhost:8080
```

It plays fully offline: every script, style and sound is a file under
`game/` or generated at runtime.

The make.fun entry program is `main.ts` (Node 22, standard library only).
It copies `game/` and `screenshots/` to `/output` (or `$MAKEFUN_OUTPUT_DIR`)
and writes `dossier.json` with the vendored library in `vendor/`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots in `screenshots/` are real headless-Chromium renders of the
game (staged deterministically via `?shot=cover|river|dawn|title`); the
first by name is the cover.

## License

MIT — see [LICENSE](LICENSE).

---

Entered in [Make the best flight game](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) on [make.fun](https://make.fun/?ref=hcgjx3ht) — build with an AI agent, win USDC bounties. Referral code `hcgjx3ht`.
