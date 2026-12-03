# 04 — Code Architecture (DRAFT for approval)

Constraints from earlier phases: vanilla JS ES modules, no build step, desktop browser, localStorage saves,
co-op later, Unity later, content must be data-driven (many ships, enemies, bosses), "everything in data".

## 1. Guiding principles
1. **Simulation is separate from presentation.** Game rules (`sim/`) never touch the DOM, canvas, audio or
   keyboard. Rendering, audio and UI only *read* the simulation state and *listen* to its events.
2. **Everyone controls a ship the same way: commands.** The keyboard, the party AI and enemy AI all
   produce the same `Command` objects (thrust, turn, fire, skill, ult, dodge...). The sim does not know
   who sent them. This is what makes AI party ships, replays and co-op possible.
3. **Deterministic.** Fixed timestep (60 ticks/s), seeded random numbers, no `Math.random()` or clock time
   inside the sim. Same seed + same commands = same result. (Needed for co-op and for replay debugging.)
4. **Content is data.** Ships, kits, enemies, attack patterns, telegraphs, bosses and parts are JSON files.
   Code provides reusable building blocks; data combines them. A new boss should be mostly new data + art.
5. **Small modules, one job each.** No more 2,500-line files.

## 2. Honest note on Unity
JavaScript code will **not** transfer to Unity (C#). What transfers: the design docs, the JSON content,
the module boundaries, the command/event model and the tuned numbers. The prototype's job is to find the
fun and pin down the systems, so the Unity rewrite is a translation, not a redesign.

## 3. Folder layout
```
index.html                 entry page (canvas + UI containers)
style.css
src/
  main.js                  boots everything, starts the loop
  core/                    engine-agnostic utilities
    loop.js                fixed-timestep loop + render interpolation
    rng.js                 seeded random generator
    math.js                vectors, angles, collision helpers
    events.js              event bus (sim -> render/audio/UI)
  sim/                     GAME RULES (no DOM/canvas/audio)
    world.js               world state + tick(): runs systems in order
    entities.js            create/destroy entities (ships, projectiles, zones, drones)
    systems/
      movement.js          thrust, turn, drag, boost, brake, dodges, hitbox shrink
      weapons.js           primary chains, charged shots, projectiles
      abilities.js         skill / forte / ultimate execution from data
      damage.js            barrier -> shield -> hull, toughness & break, parts
      graze.js             near-miss + perfect dodge detection
      party.js             3-ship party, swap cooldown, remote ultimates (Q then number)
      telegraphs.js        red zones, sight lines, charge-ups (timed warnings)
      collisions.js        spatial checks
    ai/
      partyAI.js           AI for player's off-field ships (follow, heal, never ult)
      enemyAI.js           behavior states per enemy type
      patterns.js          reusable attack patterns: fan, spiral, lane sweep, snipe, dash-ram, drone launch
    effects.js             effect building blocks used by abilities: damage, heal, barrier, buff,
                           dash, spawnProjectile, spawnZone, spawnDrone, revive-guard
  input/
    keyboard.js            keys/mouse -> Command objects (all keybinds in one table)
  render/
    renderer.js            draws state on canvas (camera, interpolation)
    sprites.js             ship/enemy drawing
    vfx.js                 particles, flashes, screen shake (driven by sim events)
    hud.js                 bars (blue/yellow/red), forte, ult, party, boss bars
  audio/
    sound.js               synthesized SFX, driven by sim events
  ui/
    menus.js               title, pause, docking screens (DOM)
    debug.js               tuning panel, hitbox view, time scale, replay controls
  platform/
    save.js                versioned localStorage saves + migrations
  data/                    CONTENT (JSON)
    ships/keith.json, carla.json
    enemies/raider.json, gunboat.json, lancer.json, swarm-drone.json, hull-leech.json, bandit-ace.json
    bosses/brood-mother.json, redline-varga.json
    tuning/global.json     game-wide numbers (graze window, swap cooldown, dodge recharge...)
    keybinds.json
tests/                     sim tests that run in Node (no browser needed)
legacy/                    the original one-prompt prototype, kept for reference
docs/
```

## 4. Data flow (one frame)
```
keyboard ----\
partyAI ------> Commands --> sim.tick() x N (fixed 60 Hz) --> new State + Events
enemyAI -----/                                                   |
                                     renderer reads State <------+--> vfx / audio / hud react to Events
```

## 5. Key data shapes (simplified)
- **Unit** = `pilot` + `hull` + `kit` + `path` (+ `element`, later). Pilot and hull are separate records.
- **Kit**: `primary` (chain steps, charged shot), `skill`, `forte` (pips, fill sources, release input,
  effect), `ultimate` (energy cost, effect list or transform state), `passives`.
- **Effect**: `{ type: "heal" | "damage" | "barrier" | "buff" | "dash" | "spawnZone" | ..., params }`.
  Abilities are lists of effects. Rare unique behavior gets a small named script hook.
- **Enemy**: hull, shield, toughness, movement stats, behavior type, attack list (pattern + telegraph +
  damage), parts (optional), phases (optional), ultimate (elite/boss), break effect, loot.
- **Save**: `{ version, player: {...}, roster, party, credits, cargo, reputation, lastStation }`.

## 6. Tooling (still no build step)
- Run locally with a tiny static server (ES modules don't load from `file://`):
  `python3 -m http.server` in the project folder, then open `http://localhost:8000`.
- **Type safety without a build:** JSDoc type comments + `// @ts-check`, so VS Code catches mistakes.
- **Tests:** sim modules are plain JS, so they run in Node with the built-in test runner (`node --test`).
- **Debug panel:** live tuning of numbers, hitbox display, slow motion, command recording/replay.
- **Git** for version history (the folder is not a git repo yet).

## Decisions needed from the owner
1. **Old prototype:** move it to `legacy/` and build fresh with this structure (recommended), or refactor it in place?
2. **Git:** may I initialize a git repository so every step is saved and reversible? (Recommended.)
3. **Unity reality check (section 2):** OK that the prototype's code is throwaway and the data/design is what carries over?

## Owner decisions [OWNER]
1. Old prototype moved to `legacy/`; new code is built fresh with this structure.
2. Git: yes. Project to be hosted on the owner's GitHub account.
3. Browser prototype for a long while before any engine move; the code is browser-first and may stay for some time.
