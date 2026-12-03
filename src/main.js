// @ts-check
// Boots the game: loads data, creates the world, wires input -> sim -> render/audio.

import { startLoop } from './core/loop.js';
import { createEventBus } from './core/events.js';
import { createWorld, tickWorld } from './sim/world.js';
import { spawnEnemies, spawnRaiderGroup } from './sim/arena.js';
import { createInput } from './input/keyboard.js';
import { createRenderer } from './render/renderer.js';
import { createSound } from './audio/sound.js';
import { createDebugPanel } from './ui/debug.js';
import { hitStopFor } from './render/feel.js';

/** @param {string} path */
async function loadJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Failed to load ${path}: ${res.status}`);
  return res.json();
}

async function main() {
  const [shipData, raider, dummy, gunboat, lancer, drone, keybinds, feel] = await Promise.all([
    loadJson('src/data/ships/keith.json'),
    loadJson('src/data/enemies/raider.json'),
    loadJson('src/data/enemies/dummy.json'),
    loadJson('src/data/enemies/gunboat.json'),
    loadJson('src/data/enemies/lancer.json'),
    loadJson('src/data/enemies/drone.json'),
    loadJson('src/data/keybinds.json'),
    loadJson('src/data/feel.json'),
  ]);
  const defaults = { ...shipData.flight };

  const world = createWorld({
    seed: 1337,
    playerShip: shipData,
    catalog: { raider, dummy, gunboat, lancer, drone },
    arena: true,
  });

  const bus = createEventBus();
  const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('game'));
  const renderer = createRenderer(canvas, feel);
  const sound = createSound();

  // Hit-stop: on kills, shield breaks and big hits the game freezes for a few
  // hundredths of a second. The loop just runs no sim ticks meanwhile (time scale 0),
  // so the sim stays deterministic. The longest pending stop wins; they don't add up.
  let hitStop = 0;
  let lastFrame = performance.now();
  bus.on('*', (e) => {
    hitStop = Math.max(hitStop, hitStopFor(e, world, feel.hitStop));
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
      'Spawn Gunboat': () => spawnEnemies(world, 'gunboat', 1),
      'Spawn Lancer': () => spawnEnemies(world, 'lancer', 1),
      'Spawn 5 Drones': () => spawnEnemies(world, 'drone', 5),
      'Fill ULT + forte': () => {
        const p = world.ships.find((s) => s.id === world.playerId);
        if (!p) return;
        p.energy.value = p.energy.max;
        p.kit.forte = shipData.kit?.forte?.pips ?? 0;
      },
      'Toggle auto waves': () => {
        if (world.arena) world.arena.autoWaves = !world.arena.autoWaves;
      },
    },
    onGodMode(on) {
      if (on) world.rules.invulnerableIds.add(world.playerId);
      else world.rules.invulnerableIds.delete(world.playerId);
    },
  });

  const input = createInput(keybinds, canvas, {
    getAimOrigin: renderer.getPlayerScreen,
    onAction(action) {
      sound.unlock(); // browsers allow audio only after a click or key press
      if (action === 'toggleDebug') debug.toggle();
      if (action === 'toggleSound') sound.toggle();
    },
  });

  startLoop({
    getTimeScale: () => (hitStop > 0 ? 0 : options.timeScale),
    step(dt) {
      tickWorld(world, { [world.playerId]: input.readCommand() }, dt);
    },
    render(alpha) {
      const now = performance.now();
      hitStop = Math.max(0, hitStop - Math.min(0.1, (now - lastFrame) / 1000));
      lastFrame = now;
      for (const e of world.events) bus.emit(e);
      world.events.length = 0;
      renderer.draw(world, alpha, options, { frozen: hitStop > 0 });
    },
  });

  // Exposed for poking at from the browser console while developing.
  /** @type {any} */ (window).game = { world, options, feel, renderer, getHitStop: () => hitStop };
}

main().catch((err) => {
  console.error(err);
  const box = document.getElementById('fatal');
  if (box) {
    box.hidden = false;
    box.textContent = `Could not start: ${err.message}. Run a local server (see README) instead of opening the file directly.`;
  }
});
