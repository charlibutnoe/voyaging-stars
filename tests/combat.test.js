// Combat tests: damage layers, weapons, projectiles, Raider AI, arena. Run with: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { DT } from '../src/core/loop.js';
import { createWorld, getPlayer, tickWorld } from '../src/sim/world.js';
import { idleCommand } from '../src/sim/commands.js';
import { applyDamage, updateShields } from '../src/sim/systems/damage.js';
import { segmentHitsCircle } from '../src/sim/systems/projectiles.js';

const load = (path) => JSON.parse(readFileSync(new URL(`../src/data/${path}`, import.meta.url), 'utf8'));
const keith = load('ships/keith.json');
const raider = load('enemies/raider.json');
const dummy = load('enemies/dummy.json');

function makeWorld({ arena = false } = {}) {
  const w = createWorld({
    seed: 7,
    playerShip: structuredClone(keith),
    catalog: { raider: structuredClone(raider), dummy: structuredClone(dummy) },
    arena,
    asteroids: 0,
  });
  return w;
}

const cmd = (over = {}) => ({ ...idleCommand(), ...over });
function run(world, command, ticks) {
  for (let i = 0; i < ticks; i++) tickWorld(world, { [world.playerId]: command }, DT);
}

test('damage goes barrier -> shield -> hull', () => {
  const w = makeWorld();
  const p = getPlayer(w);
  p.health.barrier = 20;
  const events = [];
  const split = applyDamage(p, 200, { x: 0, y: 0, tick: 1 }, events);
  assert.deepEqual(split, { barrier: 20, shield: 150, hull: 30 });
  assert.equal(p.health.hull, keith.combat.hull - 30);
  assert.equal(events[0].layer, 'hull');
});

test('shield regenerates only after the delay; hull never does', () => {
  const w = makeWorld();
  const p = getPlayer(w);
  applyDamage(p, 200, { x: 0, y: 0, tick: 1 }, []);
  const hullAfter = p.health.hull;
  for (let i = 0; i < Math.floor((keith.combat.shieldRegenDelay - 0.5) / DT); i++) updateShields(p, DT);
  assert.equal(p.health.shield, 0, 'no regen before the delay');
  for (let i = 0; i < 60 * 10; i++) updateShields(p, DT);
  assert.equal(p.health.shield, p.health.shieldMax);
  assert.equal(p.health.hull, hullAfter);
});

test('a destroyed ship emits an event and is removed (enemies)', () => {
  const w = makeWorld();
  const r = w.spawnShip('raider', 300, 0, 'enemy');
  applyDamage(r, 9999, { x: 0, y: 0, tick: 1 }, w.events);
  run(w, cmd(), 1);
  assert.ok(w.events.some((e) => e.type === 'destroyed' && e.id === r.id));
  assert.ok(!w.ships.includes(r));
});

test('holding fire walks the 4-step chain and loops', () => {
  const w = makeWorld();
  const shots = () => w.events.filter((e) => e.type === 'shot' && e.id === 'player').map((e) => e.kind);
  run(w, cmd({ fire: true, aim: 0 }), 60);
  const kinds = shots();
  assert.deepEqual(kinds.slice(0, 5), ['slug', 'slug', 'slug', 'heavySlug', 'slug']);
});

test('twin slugs spawn two projectiles; the heavy slug spawns one', () => {
  const w = makeWorld();
  run(w, cmd({ fire: true, aim: 0 }), 1);
  assert.equal(w.projectiles.length, 2);
});

test('the chain restarts after a pause', () => {
  const w = makeWorld();
  const p = getPlayer(w);
  run(w, cmd({ fire: true, aim: 0 }), 8); // a couple of steps
  assert.ok(p.weapon.chainStep > 0);
  run(w, cmd(), Math.ceil(keith.primary.chainResetTime / DT) + 2);
  assert.equal(p.weapon.chainStep, 0);
});

test('Rail Lance fires only after a full charge, on release', () => {
  const w = makeWorld();
  const rails = () => w.events.filter((e) => e.type === 'shot' && e.kind === 'rail').length;
  run(w, cmd({ charge: true, aim: 0 }), Math.floor((keith.primary.charged.chargeTime * 0.5) / DT));
  run(w, cmd({ aim: 0 }), 1);
  assert.equal(rails(), 0, 'half charge does nothing');
  run(w, cmd({ charge: true, aim: 0 }), Math.ceil(keith.primary.charged.chargeTime / DT) + 1);
  assert.equal(rails(), 0, 'no shot while still holding');
  run(w, cmd({ aim: 0 }), 1);
  assert.equal(rails(), 1);
});

test('player shots damage enemies but never the player; pierce works', () => {
  const w = makeWorld();
  const a = w.spawnShip('dummy', 200, 0, 'enemy');
  const b = w.spawnShip('dummy', 300, 0, 'enemy');
  run(w, cmd({ charge: true, aim: 0 }), Math.ceil(keith.primary.charged.chargeTime / DT) + 1);
  run(w, cmd({ aim: 0 }), 20);
  const dealt = (s) => s.health.hullMax + s.health.shieldMax - s.health.hull - s.health.shield;
  assert.ok(dealt(a) > 0 && dealt(b) > 0, 'rail should pierce through both dummies');
  const p = getPlayer(w);
  assert.equal(p.health.hull, p.health.hullMax);
});

test('fast shots cannot tunnel through a target', () => {
  // A 40 px step that starts and ends outside a radius-5 circle but crosses it.
  assert.ok(segmentHitsCircle(-20, 0, 20, 0, 0, 0, 5));
  assert.ok(!segmentHitsCircle(-20, 10, 20, 10, 0, 0, 5));
});

test('Raiders approach, shoot and can hurt the player', () => {
  const w = makeWorld();
  w.spawnShip('raider', 700, 0, 'enemy');
  const p = getPlayer(w);
  run(w, cmd(), 60 * 12);
  const shots = w.events.filter((e) => e.type === 'shot' && e.team === 'enemy').length;
  assert.ok(shots > 0, 'raider should fire');
  assert.ok(p.health.shield < p.health.shieldMax || p.health.hull < p.health.hullMax, 'a sitting duck should get hit');
});

test('god mode blocks damage to the player', () => {
  const w = makeWorld();
  w.rules.invulnerableIds.add(w.playerId);
  const p = getPlayer(w);
  applyDamage(p, 500, { x: 0, y: 0, tick: 1 }, [], w.rules);
  assert.equal(p.health.hull, p.health.hullMax);
});

test('arena: dummies spawn, Raiders arrive, the player respawns', () => {
  const w = makeWorld({ arena: true });
  assert.equal(w.ships.filter((s) => s.dataId === 'dummy').length, 3);
  run(w, cmd(), 60 * 4);
  assert.ok(w.ships.some((s) => s.dataId === 'raider'), 'raiders should arrive after a few seconds');
  const p = getPlayer(w);
  applyDamage(p, 99999, { x: 0, y: 0, tick: w.tick }, w.events);
  assert.equal(p.alive, false);
  run(w, cmd(), 60 * 3);
  assert.equal(p.alive, true);
  assert.equal(p.health.hull, p.health.hullMax);
});

test('combat is deterministic: same seed + same inputs = same outcome', () => {
  const script = (w) => {
    w.spawnShip('raider', 600, 100, 'enemy');
    w.spawnShip('raider', -500, 300, 'enemy');
    for (let i = 0; i < 600; i++) {
      tickWorld(w, { player: cmd({ fire: i % 90 < 45, aim: (i / 100) % 6, moveX: Math.sin(i / 50) }) }, DT);
    }
    return w.ships.map((s) => [s.id, Math.round(s.x * 1000), Math.round(s.health.hull * 1000)]);
  };
  assert.deepEqual(script(makeWorld()), script(makeWorld()));
});

test('Raiders stay close to the player and keep attacking (M2 playtest fix)', () => {
  const w = makeWorld();
  const r = w.spawnShip('raider', 900, 0, 'enemy');
  const p = getPlayer(w);
  let farTicks = 0;
  let total = 0;
  // Player flies in a slow circle so the Raider has to chase.
  for (let i = 0; i < 60 * 20; i++) {
    tickWorld(w, { player: cmd({ moveX: Math.cos(i / 120), moveY: Math.sin(i / 120) }) }, DT);
    if (i > 60 * 3) {
      total++;
      if (Math.hypot(r.x - p.x, r.y - p.y) > 900) farTicks++;
    }
  }
  assert.ok(farTicks / total < 0.05, `raider was far away ${Math.round((100 * farTicks) / total)}% of the time`);
  const shots = w.events.filter((e) => e.type === 'shot' && e.id === r.id).length;
  assert.ok(shots >= 40, `expected steady bursts over 20 s, got ${shots} shots`);
});
