// M3 tests: Gunboat, Lancer, Swarm Drone, telegraphs, graze, perfect dodge. Run with: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { DT } from '../src/core/loop.js';
import { wrapAngle } from '../src/core/math.js';
import { createWorld, getPlayer, tickWorld } from '../src/sim/world.js';
import { idleCommand } from '../src/sim/commands.js';
import { createProjectile } from '../src/sim/entities.js';
import { getTelegraphs } from '../src/sim/systems/telegraphs.js';
import { fireSpec } from '../src/sim/systems/weapons.js';
import { GROUPS } from '../src/sim/arena.js';

const load = (path) => JSON.parse(readFileSync(new URL(`../src/data/${path}`, import.meta.url), 'utf8'));
const keith = load('ships/keith.json');
const catalog = {
  raider: load('enemies/raider.json'),
  dummy: load('enemies/dummy.json'),
  gunboat: load('enemies/gunboat.json'),
  lancer: load('enemies/lancer.json'),
  drone: load('enemies/drone.json'),
};

function makeWorld({ arena = false, seed = 11 } = {}) {
  return createWorld({ seed, playerShip: structuredClone(keith), catalog: structuredClone(catalog), arena, asteroids: 0 });
}
const cmd = (over = {}) => ({ ...idleCommand(), ...over });
/** Run ticks; returns every event of those ticks. */
function run(world, command, ticks) {
  const events = [];
  for (let i = 0; i < ticks; i++) {
    tickWorld(world, { [world.playerId]: typeof command === 'function' ? command(i) : command }, DT);
    events.push(...world.events);
    world.events.length = 0;
  }
  return events;
}
const sec = (s) => Math.round(s / DT);

/** An enemy bullet aimed at a point, placed `dist` px away along +x, flying -x. */
function bulletAt(world, x, y, { speed = 300, damage = 10, heavy = false } = {}) {
  const owner = world.ships.find((s) => s.team === 'enemy') ?? world.spawnShip('dummy', 2000, 2000, 'enemy');
  const p = createProjectile(`t${world.nextId++}`, owner, { projectiles: 1, spacing: 0, damage, speed, radius: 4, kind: 'bolt', heavy, life: 5 }, x, y, Math.PI);
  world.projectiles.push(p);
  return p;
}

// --- Gunboat ---

test('Gunboat: glows (telegraph) for the full charge before every fan of 5', () => {
  const w = makeWorld();
  const g = w.spawnShip('gunboat', 450, 0, 'enemy');
  let glowTicks = 0;
  const fans = [];
  for (let i = 0; i < sec(12); i++) {
    const ev = run(w, cmd(), 1);
    if (getTelegraphs(w).some((t) => t.ownerId === g.id && t.type === 'chargeGlow')) glowTicks++;
    for (const e of ev) {
      if (e.type === 'chargeStart' && e.id === g.id) glowTicks = 0;
      if (e.type === 'shot' && e.id === g.id) fans.push(glowTicks);
    }
  }
  assert.ok(fans.length >= 3, `expected several fans, got ${fans.length}`);
  for (const ticks of fans) assert.ok(ticks * DT >= catalog.gunboat.primary.charged.chargeTime - 2 * DT, `warning only ${(ticks * DT).toFixed(2)} s`);
});

test('Gunboat fan: 5 pellets spread evenly around the aim', () => {
  const w = makeWorld();
  const g = w.spawnShip('gunboat', 0, 300, 'enemy');
  g.angle = 0;
  fireSpec(w, g, g.data.primary.charged);
  const angles = w.projectiles.map((p) => Math.atan2(p.vy, p.vx)).sort((a, b) => a - b);
  assert.equal(angles.length, 5);
  const step = g.data.primary.charged.spread;
  for (let i = 0; i < 5; i++) assert.ok(Math.abs(angles[i] - (i - 2) * step) < 1e-9);
});

test('Gunboat keeps medium-long range', () => {
  const w = makeWorld();
  const g = w.spawnShip('gunboat', 900, 0, 'enemy');
  w.rules.invulnerableIds.add(w.playerId);
  const p = getPlayer(w);
  let inBand = 0;
  for (let i = 0; i < sec(20); i++) {
    run(w, cmd(), 1);
    const d = Math.hypot(g.x - p.x, g.y - p.y);
    if (i > sec(8) && d > 250 && d < 650) inBand++;
  }
  assert.ok(inBand / sec(12) > 0.9, `in range ${Math.round((100 * inBand) / sec(12))}% of the time`);
});

// --- Lancer ---

test('Lancer: sight line for the full charge, aim locked for the last 0.28 s, lance fires along it', () => {
  const w = makeWorld();
  const l = w.spawnShip('lancer', 600, 0, 'enemy');
  const spec = l.data.primary.charged;
  let lineTicks = 0;
  let lockedAngle = null;
  let lockedTicks = 0;
  let checked = 0;
  // The player drifts sideways so the Lancer has to track it until the lock.
  for (let i = 0; i < sec(14) && checked < 2; i++) {
    const ev = run(w, cmd({ moveY: Math.sin(i / 40) }), 1);
    const t = getTelegraphs(w).find((x) => x.ownerId === l.id);
    if (t) {
      lineTicks++;
      if (t.locked) {
        if (lockedAngle === null) lockedAngle = l.angle;
        assert.equal(l.angle, lockedAngle, 'aim must not move while locked');
        lockedTicks++;
      }
    }
    for (const e of ev) {
      if (e.type !== 'shot' || e.id !== l.id) continue;
      assert.ok(lineTicks * DT >= spec.chargeTime - 2 * DT, `sight line showed only ${(lineTicks * DT).toFixed(2)} s`);
      assert.ok(lockedTicks * DT >= spec.telegraph.lockTime - 2 * DT, `locked only ${(lockedTicks * DT).toFixed(2)} s`);
      const lance = w.projectiles.find((q) => q.ownerId === l.id);
      assert.ok(lance, 'lance projectile');
      assert.ok(Math.abs(wrapAngle(Math.atan2(lance.vy, lance.vx) - lockedAngle)) < 1e-9, 'lance flies along the locked line');
      assert.ok(lance.heavy);
      lineTicks = 0;
      lockedTicks = 0;
      lockedAngle = null;
      checked++;
    }
  }
  assert.equal(checked, 2, 'should have fired twice');
});

test('Lancer repositions between shots', () => {
  const w = makeWorld();
  const l = w.spawnShip('lancer', 600, 0, 'enemy');
  w.rules.invulnerableIds.add(w.playerId);
  const spots = []; // angle around the (stationary) player at each shot
  for (let i = 0; i < sec(25); i++) {
    for (const e of run(w, cmd(), 1)) if (e.type === 'shot' && e.id === l.id) spots.push(Math.atan2(l.y, l.x));
  }
  assert.ok(spots.length >= 3, `shots: ${spots.length}`);
  for (let i = 1; i < spots.length; i++) {
    assert.ok(Math.abs(wrapAngle(spots[i] - spots[i - 1])) > 0.4, 'each shot from a new angle around the player');
  }
});

test('a Lancer shot can be side-dodged once the line locks', () => {
  // Damage taken from the Lancer's first shot.
  const outcome = (dodge) => {
    const w = makeWorld();
    const l = w.spawnShip('lancer', 600, 0, 'enemy');
    let dodged = false;
    let fired = -1;
    let damage = 0;
    for (let i = 0; i < sec(6); i++) {
      const t = getTelegraphs(w).find((x) => x.ownerId === l.id);
      const now = dodge && t?.locked && !dodged;
      if (now) dodged = true;
      const ev = run(w, cmd(now ? { moveY: 1, dodge: 'dash' } : dodged ? { moveY: 1 } : {}), 1);
      for (const e of ev) {
        if (e.type === 'shot' && e.id === l.id) fired = i;
        if (e.type === 'hit' && e.id === w.playerId) damage += e.amount;
      }
      if (fired >= 0 && i > fired + sec(1)) break;
    }
    return damage;
  };
  assert.equal(outcome(false), catalog.lancer.primary.charged.damage, 'standing still gets hit');
  assert.equal(outcome(true), 0, 'dashing sideways at the lock dodges it');
});

// --- Swarm Drone ---

test('Swarm Drone: red zone for the full arming time, then a blast that only hurts inside it', () => {
  const w = makeWorld();
  const d = w.spawnShip('drone', 400, 0, 'enemy');
  const p = getPlayer(w);
  let zoneTicks = 0;
  let blast = null;
  for (let i = 0; i < sec(6) && !blast; i++) {
    const ev = run(w, cmd(), 1);
    if (getTelegraphs(w).some((t) => t.type === 'redZone')) zoneTicks++;
    blast = ev.find((e) => e.type === 'blast');
  }
  assert.ok(blast, 'drone should explode');
  assert.ok(zoneTicks * DT >= catalog.drone.primary.charged.chargeTime - 2 * DT, `red zone only ${(zoneTicks * DT).toFixed(2)} s`);
  assert.equal(d.alive, false, 'the drone destroys itself');
  assert.ok(p.health.shield < p.health.shieldMax, 'a sitting duck inside the zone takes damage');
});

test('Swarm Drone: boosting away from the red zone avoids the blast', () => {
  const w = makeWorld();
  w.spawnShip('drone', 400, 0, 'enemy');
  const p = getPlayer(w);
  let fleeing = false;
  for (let i = 0; i < sec(6); i++) {
    if (getTelegraphs(w).some((t) => t.type === 'redZone')) fleeing = true;
    const ev = run(w, cmd(fleeing ? { moveX: -1, boost: true } : {}), 1);
    if (ev.some((e) => e.type === 'blast')) break;
  }
  assert.equal(p.health.shield, p.health.shieldMax);
});

test('a drone shot down before it explodes does no damage', () => {
  const w = makeWorld();
  const d = w.spawnShip('drone', 500, 0, 'enemy');
  const p = getPlayer(w);
  p.angle = 0;
  const ev = run(w, () => cmd({ fire: true, aim: Math.atan2(d.y - p.y, d.x - p.x) }), sec(3));
  assert.equal(d.alive, false);
  assert.ok(!ev.some((e) => e.type === 'blast'), 'no blast');
});

// --- Graze ---

test('graze: a near miss gives energy once; a hit gives none', () => {
  const w = makeWorld();
  const p = getPlayer(w);
  const g = keith.graze;
  bulletAt(w, 200, p.flight.hitboxRadius + 4 + g.range - 6); // passes just outside the hitbox
  const ev = run(w, cmd(), sec(1.5));
  const grazes = ev.filter((e) => e.type === 'graze');
  assert.equal(grazes.length, 1);
  assert.equal(p.energy.value, g.energy);
  assert.equal(p.health.shield, p.health.shieldMax);

  const w2 = makeWorld();
  const p2 = getPlayer(w2);
  bulletAt(w2, 200, 0); // dead centre
  const ev2 = run(w2, cmd(), sec(1.5));
  assert.equal(ev2.filter((e) => e.type === 'graze').length, 0);
  assert.equal(p2.energy.value, 0);
  assert.ok(p2.health.shield < p2.health.shieldMax);
});

test('graze: far misses give nothing; heavy attacks give more; a cooldown stops farming', () => {
  const w = makeWorld();
  bulletAt(w, 200, 80);
  assert.equal(run(w, cmd(), sec(1.5)).filter((e) => e.type === 'graze').length, 0);

  const w2 = makeWorld();
  const p2 = getPlayer(w2);
  bulletAt(w2, 200, 20, { heavy: true });
  run(w2, cmd(), sec(1.5));
  assert.equal(p2.energy.value, keith.graze.heavyEnergy);

  const w3 = makeWorld();
  for (let i = 0; i < 6; i++) bulletAt(w3, 200, 18 + i * 0.5); // six side by side, all at once
  const n = run(w3, cmd(), sec(1.5)).filter((e) => e.type === 'graze').length;
  assert.ok(n >= 1 && n < 6, `cooldown should limit simultaneous grazes, got ${n}`);
});

// --- Perfect dodge ---

test('perfect dodge: dashing just before a hit refunds the charge and gives energy', () => {
  const w = makeWorld();
  const p = getPlayer(w);
  const speed = 400;
  bulletAt(w, speed * 0.2, 0, { speed }); // would hit in ~0.2 s
  const ev = run(w, (i) => cmd(i === 0 ? { moveY: 1, dodge: 'dash' } : {}), sec(1));
  const perfect = ev.filter((e) => e.type === 'perfectDodge');
  assert.equal(perfect.length, 1);
  assert.equal(p.dodge.charges, p.flight.dodgeCharges, 'charge refunded');
  assert.ok(p.energy.value >= keith.perfectDodge.energy);
  assert.equal(p.health.shield, p.health.shieldMax);
});

test('perfect dodge: not when dodging early, with nothing coming, or when hit anyway', () => {
  // Too early: the bullet would hit in ~0.8 s, outside the window.
  const w = makeWorld();
  bulletAt(w, 400 * 0.8, 0, { speed: 400 });
  let ev = run(w, (i) => cmd(i === 0 ? { moveY: 1, dodge: 'dash' } : {}), sec(1.5));
  assert.equal(ev.filter((e) => e.type === 'perfectDodge').length, 0, 'early dodge');

  // Nothing coming.
  const w2 = makeWorld();
  ev = run(w2, (i) => cmd(i === 0 ? { moveY: 1, dodge: 'dash' } : {}), sec(1));
  assert.equal(ev.filter((e) => e.type === 'perfectDodge').length, 0, 'no threat');

  // Dodging into a second bullet: still hit, so no reward.
  const w3 = makeWorld();
  bulletAt(w3, 80, 0, { speed: 400 });
  bulletAt(w3, 120, 60, { speed: 400 }); // where the dash goes
  ev = run(w3, (i) => cmd(i === 0 ? { moveY: 1, dodge: 'dash' } : { moveY: 1 }), sec(1));
  const p3 = getPlayer(w3);
  if (p3.health.shield < p3.health.shieldMax) assert.equal(ev.filter((e) => e.type === 'perfectDodge').length, 0, 'hit anyway');
});

test('perfect dodge works on a Swarm Drone blast', () => {
  const w = makeWorld();
  w.spawnShip('drone', 400, 0, 'enemy');
  const p = getPlayer(w);
  let dashed = false;
  let perfect = 0;
  for (let i = 0; i < sec(6); i++) {
    const t = getTelegraphs(w).find((x) => x.type === 'redZone');
    const now = !dashed && t && t.timeLeft < 0.28;
    if (now) dashed = true;
    const ev = run(w, cmd(now ? { moveX: -1, dodge: 'dash' } : dashed ? { moveX: -1 } : {}), 1);
    perfect += ev.filter((e) => e.type === 'perfectDodge').length;
    if (ev.some((e) => e.type === 'blast')) break;
  }
  assert.equal(p.health.shield, p.health.shieldMax, 'dash got out of the blast');
  assert.equal(perfect, 1);
});

// --- Arena and determinism ---

test('arena rotation brings every M3 enemy type', () => {
  const kinds = new Set(GROUPS.flat().map(([id]) => id));
  for (const id of ['raider', 'gunboat', 'lancer', 'drone']) assert.ok(kinds.has(id), id);
  const w = makeWorld({ arena: true });
  const seen = new Set();
  // Kill each group as it arrives so the rotation advances.
  for (let i = 0; i < sec(60) && seen.size < 4; i++) {
    run(w, cmd(), 1);
    for (const s of w.ships) {
      if (s.team === 'enemy' && s.data.ai && s.alive) {
        seen.add(s.dataId);
        if (i % 30 === 0) s.alive = false;
      }
    }
    w.ships = w.ships.filter((s) => s.alive || s.id === w.playerId);
  }
  assert.deepEqual([...seen].sort(), ['drone', 'gunboat', 'lancer', 'raider']);
});

test('M3 combat is deterministic', () => {
  const script = () => {
    const w = makeWorld({ arena: true, seed: 99 });
    w.spawnShip('gunboat', 500, 200, 'enemy');
    w.spawnShip('lancer', -600, 100, 'enemy');
    for (let i = 0; i < 4; i++) w.spawnShip('drone', 300 + i * 30, -400, 'enemy');
    run(w, (i) => cmd({ fire: i % 80 < 40, aim: i / 70, moveX: Math.sin(i / 45), moveY: Math.cos(i / 60), dodge: i % 97 === 0 ? 'dash' : null }), sec(20));
    const p = getPlayer(w);
    return [w.tick, p.energy.value, Math.round(p.health.hull * 1000), ...w.ships.map((s) => [s.id, Math.round(s.x * 100)])];
  };
  assert.deepEqual(script(), script());
});
