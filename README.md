# Last Light Lagoon

A fishing game about reading water. Twelve species live in three spots —
the Sunny Shallows, the Reed Bed and the Deep Channel — and each keeps its
own hours: dawn fish, golden-hour fish, and one legendary fish that only
rises at dusk in the deep.

## How to play

- **Cast** — hold SPACE or the mouse to charge, release to drop the bobber.
  Power picks the spot. Every cast costs about half an hour of daylight;
  the day runs 06:00–19:00.
- **Bite** — ignore the nibbles. When the bobber plunges and the **!**
  appears, strike fast: a PERFECT hook pays bonus coins and tires the fish.
- **Fight** — hold to reel, release to give line. The fish telegraphs its
  surge before it runs; reeling through a surge spikes line tension toward
  the red SNAP zone. Reel hard while it is tired.
- **Grow** — sell catches, finish the daily quest, and spend coins in the
  tackle shop (**B**): rods cast further, lines forgive more, lures draw
  rarer fish. The species album (**L**) tracks all twelve, with habitat
  hints for the ones still missing. **H** is help, **M** mutes.

Weather matters: breeze hides your line, soft rain wakes the big ones.
Progress (coins, gear, album) is saved in the browser.

## Run it

Static files, no build step, no network:

```sh
node serve.ts        # then open http://localhost:8080
```

or serve `game/` with any static HTTP server and open `game/index.html`.

Screenshot scenes: `game/index.html?shot=cover|title|catch|shop&seed=7`.

## Structure

- `game/src/world.js` — the rules: casting, bites, the reel fight, economy
- `game/src/render.js` — sky, water, dock, angler, HUD and fight UI
- `game/src/panels.js` — title, catch card, tackle shop, album, day ledger
- `game/src/species.js` — the twelve fish, their habitats and fighting styles
- `game/src/fishart.js` — procedural fish portraits from shape/colour/pattern
- `game/src/config.js` — spots, light phases, weather, gear tiers
- `game/src/audio.js` — synthesised WebAudio sound, no audio files
- `game/src/input.js`, `game/src/main.js`, `game/src/shots.js`, `game/src/ui.js`

MIT licensed. All art, names and sounds are original and generated in code.
