// Flight and determinism tests. Run with: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { createRng } from '../src/core/rng.js';
import { DT } from '../src/core/loop.js';
import { createWorld, getPlayer, tickWorld } from '../src/sim/world.js';
import { idleCommand } from '../src/sim/commands.js';
import { getHitRadius } from '../src/sim/systems/movement.js';

const shipData = JSON.parse(readFileSync(new URL('../src/data/ships/keith.json', import.meta.url), 'utf8'));

function freshWorld({ asteroids = false } = {}) {
  // Deep copy so tests can't affect each other through shared flight stats.
  const w = createWorld({ seed: 42, playerShip: structuredClone(shipData) });
  if (!asteroids) w.asteroids.length = 0; // empty space, so long flights don't hit rocks
  return w;
}

/** @param {Partial<ReturnType<typeof idleCommand>>} over */
function cmd(over = {}) {
  return { ...idleCommand(), ...over };
}

function run(world, command, ticks) {
  for (let i = 0; i < ticks; i++) tickWorld(world, { [world.playerId]: command }, DT);
}

test('seeded rng repeats exactly', () => {
  const a = createRng(7);
  const b = createRng(7);
  for (let i = 0; i < 100; i++) assert.equal(a.next(), b.next());
});

test('same seed and commands give identical worlds (determinism)', () => {
  const w1 = freshWorld();
  const w2 = freshWorld();
  const script = [cmd({ moveY: -1 }), cmd({ moveX: 1, moveY: -1, aim: 0.5 }), cmd({ boost: true }), cmd({ moveX: -1, dodge: 'dash' }), cmd({ brake: true })];
  for (const c of script) {
    run(w1, c, 30);
    run(w2, c, 30);
  }
  const p1 = getPlayer(w1);
  const p2 = getPlayer(w2);
  assert.deepEqual([p1.x, p1.y, p1.vx, p1.vy, p1.angle], [p2.x, p2.y, p2.vx, p2.vy, p2.angle]);
});

test('W moves up the screen regardless of facing', () => {
  const w = freshWorld();
  const p = getPlayer(w);
  p.angle = 0; // facing right
  run(w, cmd({ moveY: -1 }), 30);
  assert.ok(p.vy < -50, `expected upward velocity, got vy=${p.vy}`);
  assert.ok(Math.abs(p.vx) < 1e-6);
});

test('diagonal movement is not faster than straight movement', () => {
  const straight = freshWorld();
  const diag = freshWorld();
  run(straight, cmd({ moveX: 1 }), 240);
  run(diag, cmd({ moveX: 1, moveY: 1 }), 240);
  const s = getPlayer(straight);
  const d = getPlayer(diag);
  assert.ok(Math.abs(Math.hypot(s.vx, s.vy) - Math.hypot(d.vx, d.vy)) < 2);
});

test('the ship turns toward the aim angle at its turn rate', () => {
  const w = freshWorld();
  const p = getPlayer(w); // starts at -PI/2
  run(w, cmd({ aim: 0 }), 1);
  assert.ok(Math.abs(p.angle - (-Math.PI / 2 + p.flight.turnRate / 60)) < 1e-9, 'one tick = one turn-rate step');
  run(w, cmd({ aim: 0 }), 60);
  assert.ok(Math.abs(p.angle) < 1e-9, 'reaches the aim and stops there');
});

test('cruise speed stays near the cap; boost goes faster', () => {
  const w = freshWorld();
  const p = getPlayer(w);
  run(w, cmd({ moveY: -1 }), 240);
  const cruise = Math.hypot(p.vx, p.vy);
  assert.ok(cruise <= p.flight.maxSpeed * 1.05, `cruise ${cruise}`);
  run(w, cmd({ boost: true }), 60);
  const boosted = Math.hypot(p.vx, p.vy);
  assert.ok(boosted > cruise * 1.2, `boosted ${boosted} vs cruise ${cruise}`);
  assert.ok(boosted <= p.flight.maxSpeed * p.flight.boostSpeedMult * 1.02, `boost exceeded its cap: ${boosted}`);
});

test('boost drains the meter and it regenerates after a delay', () => {
  const w = freshWorld();
  const p = getPlayer(w);
  run(w, cmd({ boost: true }), 60);
  const afterBoost = p.boost.meter;
  assert.ok(afterBoost < p.flight.boostMax);
  run(w, cmd(), 120);
  assert.ok(p.boost.meter > afterBoost);
});

test('brake slows the ship faster than drifting', () => {
  const drift = freshWorld();
  const brake = freshWorld();
  run(drift, cmd({ moveX: 1 }), 120);
  run(brake, cmd({ moveX: 1 }), 120);
  run(drift, cmd(), 30);
  run(brake, cmd({ brake: true }), 30);
  const d = getPlayer(drift);
  const b = getPlayer(brake);
  assert.ok(Math.hypot(b.vx, b.vy) < Math.hypot(d.vx, d.vy) * 0.6);
});

test('dash dodge goes in the move direction and uses a charge; charges recharge', () => {
  const w = freshWorld();
  const p = getPlayer(w);
  run(w, cmd({ moveX: 1, dodge: 'dash' }), 1);
  assert.ok(p.vx > 400, `expected a fast rightward dash, vx=${p.vx}`);
  assert.equal(p.dodge.charges, p.flight.dodgeCharges - 1);
  run(w, cmd(), Math.ceil(p.flight.dodgeRecharge / DT) + 2);
  assert.equal(p.dodge.charges, p.flight.dodgeCharges);
});

test('no dodge without charges', () => {
  const w = freshWorld();
  const p = getPlayer(w);
  for (let i = 0; i < p.flight.dodgeCharges; i++) run(w, cmd({ dodge: 'spin' }), 1);
  assert.equal(p.dodge.charges, 0);
  const vxBefore = p.vx;
  run(w, cmd({ dodge: 'dash' }), 1);
  assert.ok(Math.abs(p.vx - vxBefore) < 1, 'dodge should not fire with zero charges');
});

test('spin shrinks the hitbox, with no invulnerability flag', () => {
  const w = freshWorld();
  const p = getPlayer(w);
  const normal = getHitRadius(p);
  run(w, cmd({ dodge: 'spin' }), 1);
  assert.equal(getHitRadius(p), normal * p.flight.spinHitboxScale);
  run(w, cmd(), Math.ceil(p.flight.spinDuration / DT) + 1);
  assert.equal(getHitRadius(p), normal);
  assert.ok(!('invulnerable' in p));
});

test('ships bounce off asteroids instead of passing through', () => {
  const w = freshWorld({ asteroids: true });
  const p = getPlayer(w);
  const a = w.asteroids[0];
  p.x = a.x - a.radius - p.flight.bodyRadius - 5;
  p.y = a.y;
  p.vx = 400;
  p.vy = 0;
  run(w, cmd(), 20);
  const dist = Math.hypot(p.x - a.x, p.y - a.y);
  assert.ok(dist >= a.radius + p.flight.bodyRadius - 0.01, 'ship ended inside asteroid');
  assert.ok(p.vx < 0, 'ship should bounce back');
});
