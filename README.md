# Voyaging Stars (prototype)

2D browser prototype of an open-world space action RPG. Plain JavaScript modules: no build step, no dependencies.
Design docs live in [`docs/`](docs/) (start with `docs/00-design-status.md`). The original one-prompt prototype is in `legacy/`.

## Run it
ES modules don't load from a double-clicked file, so start a tiny local server in this folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Controls
| Key | Action |
|---|---|
| W / A / S / D | Move up / left / down / right |
| Mouse | Aim (the ship turns toward the cursor) |
| Left mouse (hold) | Fire Keith's cannon chain |
| Right mouse (hold, release) | Charge and fire the Rail Lance |
| E | Skill: Old Guard Salvo (homing missiles). With a full Ace Rhythm bar: Breakaway Run |
| Q | Ultimate: Analog Override (needs a full ULT bar) |
| Shift | Boost (uses the meter) |
| X | Brake |
| Space + a direction | Dash dodge that way (uses a dodge charge) |
| Space | Spin dodge: barrel roll that halves your hitbox for a moment |
| N | Sound on/off |
| ` (backtick) | Tuning panel: flight numbers, god mode, spawn enemies, fill ULT + forte |

Key bindings are in `src/data/keybinds.json`. Ship flight numbers are in `src/data/ships/keith.json`.
Impact-feel numbers (hit-stop, camera look-ahead and zoom, screen shake) are in `src/data/feel.json`.

## Tests
```bash
node --test
```

## Layout
- `src/core/` loop, seeded random, math, events (engine-agnostic)
- `src/sim/` game rules only (no drawing, no keyboard)
- `src/input/` keyboard to commands
- `src/render/` canvas drawing and HUD
- `src/ui/` tuning panel
- `src/data/` content as JSON
- `tests/` Node tests for the sim
