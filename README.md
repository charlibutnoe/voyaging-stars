# Voyaging Stars (prototype)

2D browser prototype of an open-world space action RPG. Plain JavaScript modules: no build step, no dependencies.
Design docs live in [`docs/`](docs/) (start with `docs/00-design-status.md`). The original one-prompt prototype is in `legacy/`.

## Run it
ES modules don't load from a double-clicked file, so start a tiny local server in this folder:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Controls (M1 flight sandbox)
| Key | Action |
|---|---|
| W / A / S / D | Move up / left / down / right |
| Mouse | Aim (the ship turns toward the cursor) |
| Shift | Boost (uses the meter) |
| X | Brake |
| Space + a direction | Dash dodge that way (uses a dodge charge) |
| Space | Spin dodge: barrel roll that halves your hitbox for a moment |
| ` (backtick) | Tuning panel: change flight numbers live, then "Copy values" |

Key bindings are in `src/data/keybinds.json`. Ship flight numbers are in `src/data/ships/keith.json`.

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
