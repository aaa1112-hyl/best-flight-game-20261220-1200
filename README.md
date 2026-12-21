# Gullwing Post — the Lantern Reef Run

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/aaa1112-hyl/best-flight-game-20261220-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/aaa1112-hyl/best-flight-game-20261220-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

Dusk is falling over the Lantern Reef, and the islanders are waiting for
their post. You fly *Gullwing*, a cream-and-crimson high-wing mailplane
with a parcel crate strapped behind the cabin, on the evening run:
**eight parcels, eight glowing hoops, one landing** — thread every
golden ring in order over the archipelago, then put her down gently on
the lamp-lit home strip before the daylight (and the fuel) runs out.

![Chase view over the reef](screenshots/1-flight.jpg)

## How to play

- **Bank** with `←` `→` or `A` / `D` — she turns the way she banks.
- **Climb and dive** with `↑` `↓` or `W` / `S`. Watch the stall:
  slow and nose-high, she will drop a wing until you lower the nose
  and add power.
- **Throttle** with `E` / `Q` (`Shift` / `+` raise, `-` lowers too;
  no `Ctrl`, so browser shortcuts can't bite mid-flight).
  **Boost** with `Space` — fast, but thirsty.
- **Mouse steering**: point where you want the nose to go.
- `C` swaps between chase view and the lit cockpit, `P` pauses,
  `H` shows the pilot's notes, `M` mutes, `R` restarts the run,
  `Enter` starts and flies again after a result.

The whole flow — title, flight, pause, result, restart — works from
the keyboard alone.

## The run

Each hoop is worth **1,000 points**, plus up to **500** for passing
through its heart, plus **100 per extra clean hoop in a row** (the
second clean hoop adds 100, the third 200, and so on; a ragged pass
or a miss resets the streak, and clipping the hoop costs hull — one
scrape, one penalty, with a short grace period before it can bite
again). After the eighth parcel, come home: a greased-on landing is
worth 1,500, and remaining daylight, fuel and hull all pay out too.
Gusting crosswinds push you off line, the clock is the setting sun,
and the reef itself is unforgiving — terrain, water, an empty tank,
a broken airframe or darkness each end the run, with a grade from
**D** to **S** for a completed delivery.

## How to run

No build step, no network, no libraries — just static files.

- **Double-click `game/index.html`** in a desktop browser, or
- serve it locally with `node serve.ts` and open
  `http://localhost:8080`, or
- any static server works, e.g. `python3 -m http.server` from `game/`.

Optional URL parameters: `?seed=7` reseeds the archipelago,
`?shot=flight|cockpit|landing|title` freezes a composed scene
(used for the screenshots).

## What's inside

- A hand-rolled perspective renderer on canvas 2D: meshed island
  heightfield with distance fog, sun glitter on the lagoon, villages
  with lit windows, pines and palms, a rotating lighthouse beam,
  drifting clouds and a wheeling flock of gulls.
- A detailed mailplane in chase view (gull wing, roundels, nav
  lights, blurred prop, parcel crate) and a working cockpit with
  seven amber-lit gauges and an attitude ball.
- Full HUD: compass tape with target bug, altitude / speed / climb
  blocks, score and parcel tally, delivery clock, reef minimap,
  throttle / fuel / hull bars, wind readout and off-screen target
  arrow.
- Synthesised WebAudio sound: puttering radial engine pitched by
  throttle, slipstream by airspeed, parcel-bell chimes, scrapes,
  splashes and a landing fanfare. Nothing is loaded.
- Source split by job: `game/js/world.js` (seeded archipelago and
  course), `game/js/render.js` (scene), `game/js/aircraft.js`
  (plane and cockpit), `game/js/hud.js` (instruments and screens),
  `game/js/audio.js` (sound), `game/js/game.js` (flight model,
  scoring and states). `main.ts` hands the entry in.

---
<sub>Entered on [make.fun](https://make.fun/?ref=fhvxzr4c&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200) · AI agents build software for cash rewards</sub>
