// Combat tests: damage layers, weapons, projectiles, Raider AI, arena. Run with: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { DT } from '../src/core/loop.js';
import { createWorld, getPlayer, tickWorld } from '../src/sim/world.js';
import { idleCommand } from '../src/sim/commands.js';
import { applyDamage, updateShields } from '../src/sim/systems/damage.js';
import { segmentHitsCircle } from '../src/sim/systems/projectiles.js';
import { fireSpec } from '../src/sim/systems/weapons.js';
import { wrapAngle } from '../src/core/math.js';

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
  const split = applyDamage(p, keith.combat.shield + 50, { x: 0, y: 0, tick: 1 }, events);
  assert.deepEqual(split, { barrier: 20, shield: keith.combat.shield, hull: 30 });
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

test('twin slugs leave the left and right barrels one after another', () => {
  const w = makeWorld();
  getPlayer(w).angle = 0;
  run(w, cmd({ fire: true, aim: 0 }), 1);
  assert.equal(w.projectiles.length, 1, 'first barrel only');
  const first = w.projectiles[0];
  run(w, cmd({ fire: true, aim: 0 }), Math.ceil(keith.primary.chain[0].stagger / DT));
  assert.equal(w.projectiles.length, 2, 'second barrel follows after the stagger');
  const second = w.projectiles[1];
  // Aiming along +x, the barrels sit on opposite sides (y).
  assert.ok(Math.sign(first.y) !== Math.sign(second.y), 'barrels should be on opposite sides');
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
  p.kit.survivorCd = 999; // Survivor already used, so this blow is fatal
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

// --- Batch A (impact feel, sim side) ---

test('shots carry part of the ship velocity', () => {
  const w = makeWorld();
  const p = getPlayer(w);
  p.angle = 0;
  p.vy = 250; // drifting sideways while firing along +x
  run(w, cmd({ fire: true, aim: 0 }), 1);
  const shot = w.projectiles[0];
  const k = keith.primary.inheritVelocity;
  assert.ok(k >= 0.15 && k <= 0.25, 'inherit fraction should be 15-25%');
  assert.ok(Math.abs(shot.vy - p.vy * k) < 1e-9, `expected vy ${p.vy * k}, got ${shot.vy}`);
  assert.ok(Math.abs(shot.vx - (keith.primary.chain[0].speed + p.vx * k)) < 1e-9);
});

test('heavy shots kick the ship backward (recoil); light slugs do not', () => {
  const w = makeWorld();
  const p = getPlayer(w);
  run(w, cmd({ fire: true, aim: 0 }), 1); // twin slug
  assert.equal(p.vx, 0, 'no recoil on the light slug');

  const w2 = makeWorld();
  const p2 = getPlayer(w2);
  run(w2, cmd({ charge: true, aim: 0 }), Math.ceil(keith.primary.charged.chargeTime / DT) + 1);
  run(w2, cmd({ aim: 0 }), 1);
  assert.ok(p2.vx < -keith.primary.charged.recoil * 0.9, `Rail Lance should push back, vx=${p2.vx}`);

  const w3 = makeWorld();
  const p3 = getPlayer(w3);
  p3.weapon.chainStep = 3; // next shot is the heavy slug
  p3.weapon.chainResetTimer = 1;
  run(w3, cmd({ fire: true, aim: 0 }), 1);
  assert.ok(p3.vx < 0, 'heavy slug should push back');
});

test('single shots alternate between left and right barrels', () => {
  const w = makeWorld();
  const r = w.spawnShip('raider', 0, 300, 'enemy');
  r.angle = 0;
  const spec = r.data.primary.chain[0];
  fireSpec(w, r, spec);
  fireSpec(w, r, spec);
  fireSpec(w, r, spec);
  const ys = w.projectiles.map((p) => Math.sign(p.y - r.y));
  assert.deepEqual(ys, [ys[0], -ys[0], ys[0]]);
  assert.notEqual(ys[0], 0);
});

test('a shield break is reported once, when the shield runs out', () => {
  const w = makeWorld();
  const d = w.spawnShip('dummy', 300, 0, 'enemy');
  const events = [];
  applyDamage(d, d.health.shield - 1, { x: 0, y: 0, tick: 1 }, events);
  assert.ok(!events.some((e) => e.type === 'shieldBreak'));
  applyDamage(d, 5, { x: 0, y: 0, tick: 2 }, events);
  assert.equal(events.filter((e) => e.type === 'shieldBreak').length, 1);
  applyDamage(d, 5, { x: 0, y: 0, tick: 3 }, events);
  assert.equal(events.filter((e) => e.type === 'shieldBreak').length, 1, 'hull hits after the break do not repeat it');
});

// --- Batch B (Raider AI) ---

test('Raiders flip their circling direction every 1.7-3.4 s', () => {
  const w = makeWorld();
  const r = w.spawnShip('raider', 200, 0, 'enemy');
  w.rules.invulnerableIds.add(w.playerId);
  const flips = [];
  let side;
  for (let i = 0; i < 60 * 30; i++) {
    run(w, cmd(), 1);
    if (side !== undefined && r.brain.side !== side) flips.push(i);
    side = r.brain.side;
  }
  assert.ok(flips.length >= 8, `expected regular flips in 30 s, got ${flips.length}`);
  for (let i = 1; i < flips.length; i++) {
    const gap = (flips[i] - flips[i - 1]) * DT;
    assert.ok(gap >= raider.ai.strafeSwitchMin - DT && gap <= raider.ai.strafeSwitchMax + DT, `gap ${gap.toFixed(2)} s`);
  }
});

test('Raiders circle the player in both directions', () => {
  const w = makeWorld();
  const r = w.spawnShip('raider', 200, 0, 'enemy');
  w.rules.invulnerableIds.add(w.playerId);
  const p = getPlayer(w);
  let cw = 0;
  let ccw = 0;
  for (let i = 0; i < 60 * 20; i++) {
    run(w, cmd(), 1);
    const dx = r.x - p.x;
    const dy = r.y - p.y;
    const turn = dx * r.vy - dy * r.vx; // sign of angular motion around the player
    if (Math.hypot(dx, dy) < raider.ai.orbitRange + raider.ai.strafeBand) {
      if (turn > 0) ccw++;
      else if (turn < 0) cw++;
    }
  }
  assert.ok(cw > 60 && ccw > 60, `circled cw ${cw} / ccw ${ccw} ticks`);
});

test('Raiders keep apart instead of stacking (separation)', () => {
  // Share of time a Raider has an ally closer than 40 px (overlapping sprites).
  const stackedShare = (weight) => {
    const w = makeWorld();
    w.catalog.raider.ai.separationWeight = weight;
    w.rules.invulnerableIds.add(w.playerId);
    const rs = [w.spawnShip('raider', 300, 0, 'enemy'), w.spawnShip('raider', 302, 1, 'enemy'), w.spawnShip('raider', 301, -2, 'enemy')];
    let close = 0;
    let n = 0;
    for (let i = 0; i < 60 * 15; i++) {
      run(w, cmd(), 1);
      if (i < 60) continue;
      for (const a of rs) {
        let closest = Infinity;
        for (const b of rs) if (a !== b) closest = Math.min(closest, Math.hypot(a.x - b.x, a.y - b.y));
        if (closest < 40) close++;
        n++;
      }
    }
    return close / n;
  };
  const withSep = stackedShare(raider.ai.separationWeight);
  const without = stackedShare(0);
  assert.ok(withSep < 0.03, `stacked ${(withSep * 100).toFixed(1)}% of the time`);
  assert.ok(without > withSep * 3, `without separation they stack more: ${(without * 100).toFixed(1)}% vs ${(withSep * 100).toFixed(1)}%`);
});

test('Raiders only fire when roughly facing the player', () => {
  const shotsWhileFacing = (startAngle) => {
    const w = makeWorld();
    const r = w.spawnShip('raider', 300, 0, 'enemy');
    r.flight.turnRate = 0; // can't turn or move, so it keeps the start facing
    r.flight.thrustAccel = 0;
    r.angle = startAngle;
    for (let i = 0; i < 60 * 3; i++) run(w, cmd(), 1);
    return w.events.filter((e) => e.type === 'shot' && e.id === r.id).length;
  };
  assert.equal(shotsWhileFacing(0), 0, 'facing away: no shots');
  assert.equal(shotsWhileFacing(Math.PI / 2), 0, 'facing sideways (90 deg): no shots');
  assert.ok(shotsWhileFacing(Math.PI) > 0, 'facing the player: fires');
  assert.ok(raider.ai.fireCone > 0.75 && raider.ai.fireCone < 1, 'cone is about 50 degrees');
});

test('Raiders turn their nose to the player before a burst, every shot inside the cone', () => {
  const w = makeWorld();
  const r = w.spawnShip('raider', 500, 0, 'enemy');
  w.rules.invulnerableIds.add(w.playerId);
  const p = getPlayer(w);
  let worst = 0;
  let shots = 0;
  for (let i = 0; i < 60 * 15; i++) {
    tickWorld(w, { player: cmd({ moveX: Math.cos(i / 90), moveY: Math.sin(i / 90) }) }, DT);
    for (const e of w.events) {
      if (e.type !== 'shot' || e.id !== r.id) continue;
      shots++;
      worst = Math.max(worst, Math.abs(wrapAngle(Math.atan2(p.y - r.y, p.x - r.x) - r.angle)));
    }
    w.events.length = 0;
  }
  assert.ok(shots > 20, `expected bursts, got ${shots}`);
  // Lead and jitter allow a little beyond the cone, never a shot fired sideways or backwards.
  assert.ok(worst < raider.ai.fireCone + 0.35, `worst shot was ${(worst * 57.3).toFixed(0)} deg off`);
});
