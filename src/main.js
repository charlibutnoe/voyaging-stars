// @ts-check
// Boots the game: loads data, creates the world, wires input -> sim -> render/audio.

import { startLoop } from './core/loop.js';
import { createEventBus } from './core/events.js';
import { createWorld, tickWorld } from './sim/world.js';
import { spawnRaiderGroup } from './sim/arena.js';
import { createInput } from './input/keyboard.js';
import { createRenderer } from './render/renderer.js';
import { createSound } from './audio/sound.js';
import { createDebugPanel } from './ui/debug.js';

/** @param {string} path */
async function loadJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load ${path}: ${res.status}`);
  return res.json();
}

async function main() {
  const [shipData, raider, dummy, keybinds] = await Promise.all([
    loadJson('src/data/ships/keith.json'),
    loadJson('src/data/enemies/raider.json'),
    loadJson('src/data/enemies/dummy.json'),
    loadJson('src/data/keybinds.json'),
  ]);
  const defaults = { ...shipData.flight };

  const world = createWorld({
    seed: 1337,
    playerShip: shipData,
    catalog: { raider, dummy },
    arena: true,
  });

  const bus = createEventBus();
  const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('game'));
  const renderer = createRenderer(canvas);
  const sound = createSound();
  bus.on('*', (e) => {
    renderer.onEvent(e, world);
    sound.onEvent(e, world.playerId);
  });

  const options = { timeScale: 1, showHitbox: false, showVelocity: false, godMode: false };
  const debugRoot = /** @type {HTMLElement} */ (document.getElementById('debug'));
  const debug = createDebugPanel(debugRoot, {
    flight: shipData.flight,
    defaults,
    options,
    actions: {
      'Spawn 3 Raiders': () => spawnRaiderGroup(world, 3),
      'Toggle auto Raiders': () => {
        if (world.arena) world.arena.autoRaiders = !world.arena.autoRaiders;
      },
    },
    onGodMode(on) {
      if (on) world.rules.invulnerableIds.add(world.playerId);
      else world.rules.invulnerableIds.delete(world.playerId);
    },
  });

  const input = createInput(keybinds, canvas, {
    onAction(action) {
      sound.unlock(); // browsers allow audio only after a click or key press
      if (action === 'toggleDebug') debug.toggle();
      if (action === 'toggleSound') sound.toggle();
    },
  });

  startLoop({
    getTimeScale: () => options.timeScale,
    step(dt) {
      tickWorld(world, { [world.playerId]: input.readCommand() }, dt);
    },
    render(alpha) {
      for (const e of world.events) bus.emit(e);
      world.events.length = 0;
      renderer.draw(world, alpha, options);
    },
  });

  // Exposed for poking at from the browser console while developing.
  /** @type {any} */ (window).game = { world, options };
}

main().catch((err) => {
  console.error(err);
  const box = document.getElementById('fatal');
  if (box) {
    box.hidden = false;
    box.textContent = `Could not start: ${err.message}. Run a local server (see README) instead of opening the file directly.`;
  }
});
