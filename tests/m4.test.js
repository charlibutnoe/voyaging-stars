// M4 tests: Keith's kit (skill, forte, ultimate, passive) built from data. Run with: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { DT } from '../src/core/loop.js';
import { wrapAngle } from '../src/core/math.js';
import { createWorld, getPlayer, tickWorld } from '../src/sim/world.js';
import { idleCommand } from '../src/sim/commands.js';
import { createProjectile } from '../src/sim/entities.js';
import { applyDamage } from '../src/sim/systems/damage.js';
import { getMod, getPrimary, isControlLocked, isInvulnerable } from '../src/sim/systems/kit.js';

const load = (path) => JSON.parse(readFileSync(new URL(`../src/data/${path}`, import.meta.url), 'utf8'));
const keith = load('ships/keith.json');
const kit = keith.kit;
const catalog = { dummy: load('enemies/dummy.json'), raider: load('enemies/raider.json') };

function makeWorld(shipOverride) {
  const w = createWorld({ seed: 4, playerShip: shipOverride ?? structuredClone(keith), catalog: structuredClone(catalog), asteroids: 0 });
  getPlayer(w).angle = 0;
  return w;
}
const cmd = (over = {}) => ({ ...idleCommand(), aim: 0, ...over });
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
const dealt = (s) => s.health.shieldMax + s.health.hullMax - s.health.shield - s.health.hull;

// --- Skill: Old Guard Salvo ---

test('E fires 4 homing micro-missiles that find a target off to the side', () => {
  const w = makeWorld();
  const d = w.spawnShip('dummy', 350, 140, 'enemy'); // ~22 degrees off the nose
  const ev = run(w, (i) => cmd({ skill: i === 0 }), sec(2));
  assert.equal(ev.filter((e) => e.type === 'shot' && e.kind === 'missile').length, 1, 'one salvo');
  assert.equal(dealt(d), kit.skill.steps[0].shot.damage * 4, 'all four missiles should land');
});

test('the skill has a cooldown', () => {
  const w = makeWorld();
  const salvos = (ev) => ev.filter((e) => e.type === 'ability' && e.name === kit.skill.name).length;
  let ev = run(w, (i) => cmd({ skill: i % 30 === 0 }), sec(kit.skill.cooldown - 0.5));
  assert.equal(salvos(ev), 1, 'only one salvo during the cooldown');
  ev = run(w, (i) => cmd({ skill: i % 30 === 0 }), sec(1.5));
  assert.equal(salvos(ev), 1, 'ready again after the cooldown');
});

// --- Gains: energy and forte ---

test('energy fills from damage dealt and skill casts; the ultimate costs 125', () => {
  const w = makeWorld();
  const p = getPlayer(w);
  w.spawnShip('dummy', 300, 0, 'enemy');
  run(w, cmd({ fire: true }), sec(1.5));
  assert.ok(p.energy.value > 0, 'shooting a target gives energy');
  const before = p.energy.value;
  run(w, (i) => cmd({ skill: i === 0 }), 1);
  assert.ok(Math.abs(p.energy.value - before - kit.skill.energy) < 1e-6 || p.energy.value > before, 'casting the skill gives energy');
  assert.equal(p.energy.max, kit.ultimate.cost);
});

test('forte: +1 for a heavy slug or Rail Lance hit, +1 per missile salvo (not per missile)', () => {
  const w = makeWorld();
  const p = getPlayer(w);
  w.spawnShip('dummy', 300, 0, 'enemy');
  run(w, (i) => cmd({ skill: i === 0 }), sec(1.5));
  assert.equal(p.kit.forte, 1, 'one pip for the whole salvo');
  // Fire one full chain loop: only the heavy slug (step 4) gives a pip.
  run(w, cmd({ fire: true }), sec(0.6));
  run(w, cmd(), sec(0.6));
  assert.equal(p.kit.forte, 2);
  // Rail Lance.
  run(w, cmd({ charge: true }), sec(keith.primary.charged.chargeTime) + 2);
  run(w, cmd(), sec(0.5));
  assert.equal(p.kit.forte, 3);
});

test('forte: a graze gives a pip, at most once per second', () => {
  const w = makeWorld();
  const p = getPlayer(w);
  const owner = w.spawnShip('dummy', 3000, 3000, 'enemy');
  for (let i = 0; i < 3; i++) {
    const b = createProjectile(`b${i}`, owner, { projectiles: 1, spacing: 0, damage: 5, speed: 400, radius: 4, kind: 'bolt', life: 3 }, 200 + i * 40, 20, Math.PI);
    w.projectiles.push(b);
  }
  run(w, cmd(), sec(1.5));
  assert.equal(p.kit.forte, kit.forte.gain.graze, 'three grazes within a second = one pip');
});

// --- Forte release: Breakaway Run ---

test('with a full forte, E performs Breakaway Run instead of the salvo', () => {
  const w = makeWorld();
  const p = getPlayer(w);
  p.kit.forte = kit.forte.pips;
  const ev = run(w, (i) => cmd({ skill: i === 0 }), 1);
  assert.ok(ev.some((e) => e.type === 'ability' && e.name === 'Breakaway Run'));
  assert.ok(!ev.some((e) => e.type === 'shot' && e.kind === 'missile'), 'no salvo');
  assert.equal(p.kit.forte, 0, 'the bar empties');
  assert.equal(p.kit.skillCd, 0, 'the skill stays ready');
});

test('Breakaway Run: a fast run you cannot steer, attacks pass through, flip-turn, Rail Lance backward', () => {
  const w = makeWorld();
  const p = getPlayer(w);
  p.kit.forte = kit.forte.pips;
  const startX = p.x;
  let rail = null;
  let lockedTicks = 0;
  let invulnTicks = 0;
  for (let i = 0; i < sec(1.2); i++) {
    // The pilot tries to fly the other way and aim up: ignored during the run.
    const ev = run(w, cmd({ skill: i === 0, moveX: -1, aim: -Math.PI / 2 }), 1);
    if (isControlLocked(p)) lockedTicks++;
    if (isInvulnerable(p)) invulnTicks++;
    const s = ev.find((e) => e.type === 'shot' && e.kind === 'rail');
    if (s && !rail) rail = w.projectiles.find((q) => q.shotKind === 'rail');
    if (i === sec(0.45)) assert.ok(p.x - startX > 250, `run covers ground: ${Math.round(p.x - startX)} px`);
  }
  assert.ok(lockedTicks * DT > 0.7, 'controls are locked through the run and flip');
  assert.ok(Math.abs(invulnTicks * DT - 0.5) < 0.05, 'brief invulnerability (0.5 s)');
  assert.ok(rail, 'the flip-turn ends with a Rail Lance');
  assert.ok(Math.abs(wrapAngle(Math.atan2(rail.vy, rail.vx) - Math.PI)) < 0.2, 'fired back the way he came');
});

test('Breakaway Run: enemy shots pass through during the invulnerable part', () => {
  const w = makeWorld();
  const p = getPlayer(w);
  const owner = w.spawnShip('dummy', 3000, 3000, 'enemy');
  p.kit.forte = kit.forte.pips;
  run(w, cmd({ skill: true }), 1);
  const b = createProjectile('b', owner, { projectiles: 1, spacing: 0, damage: 30, speed: 600, radius: 6, kind: 'bolt', life: 3 }, p.x + 80, p.y, Math.PI);
  w.projectiles.push(b);
  run(w, cmd(), sec(0.3));
  assert.equal(p.health.shield, p.health.shieldMax);
});

// --- Ultimate: Analog Override ---

test('Q needs a full 125 energy', () => {
  const w = makeWorld();
  const p = getPlayer(w);
  p.energy.value = kit.ultimate.cost - 1;
  run(w, cmd({ ultimate: true }), 1);
  assert.equal(p.kit.states.length, 0);
  p.energy.value = kit.ultimate.cost;
  run(w, cmd({ ultimate: true }), 1);
  assert.equal(p.kit.states.length, 1);
  assert.equal(p.energy.value, 0);
});

test('Analog Override: 10 s of faster turning, quad cannon, refilled dodges, double forte', () => {
  const w = makeWorld();
  const p = getPlayer(w);
  p.energy.value = kit.ultimate.cost;
  p.dodge.charges = 0;
  run(w, cmd({ ultimate: true }), 1);
  assert.equal(p.dodge.charges, p.flight.dodgeCharges, 'dodges refilled');
  assert.equal(getMod(p, 'turnRate'), 1.5);
  assert.equal(getMod(p, 'forteGain'), 2);
  assert.equal(getPrimary(p)?.chain[0].projectiles, 4, 'quad autocannon');
  // Turning really is faster.
  const before = p.angle;
  run(w, cmd({ aim: Math.PI / 2 }), 5);
  assert.ok(Math.abs(wrapAngle(p.angle - before) - p.flight.turnRate * 1.5 * 5 * DT) < 1e-6);
  // Firing uses the quad chain: 4 slugs per volley once the stagger has played out.
  w.projectiles.length = 0;
  run(w, cmd({ fire: true, aim: Math.PI / 2 }), 6); // one volley: 4 barrels rippling out, before the next volley
  assert.equal(w.projectiles.filter((q) => q.shotKind === 'slug').length, 4);
});

test('Analog Override ends after 10 s with a broadside in a forward cone', () => {
  const w = makeWorld();
  const p = getPlayer(w);
  p.energy.value = kit.ultimate.cost;
  run(w, cmd({ ultimate: true }), 1);
  run(w, cmd(), sec(10) - 3);
  assert.equal(p.kit.states.length, 1, 'still active just before 10 s');
  w.projectiles.length = 0;
  const ev = run(w, cmd(), 4);
  assert.equal(p.kit.states.length, 0);
  assert.ok(ev.some((e) => e.type === 'stateEnd'));
  const broadside = w.projectiles.filter((q) => q.shotKind === 'heavySlug');
  assert.equal(broadside.length, 13);
  const spreadOut = Math.max(...broadside.map((q) => Math.abs(wrapAngle(Math.atan2(q.vy, q.vx) - p.angle))));
  assert.ok(spreadOut > 0.4 && spreadOut < 0.6, 'a cone about 1 radian wide');
  assert.equal(getPrimary(p)?.chain.length, keith.primary.chain.length, 'normal cannon again');
});

test('no second ultimate while one is active', () => {
  const w = makeWorld();
  const p = getPlayer(w);
  p.energy.value = kit.ultimate.cost;
  run(w, cmd({ ultimate: true }), 1);
  p.energy.value = kit.ultimate.cost;
  run(w, cmd({ ultimate: true }), 1);
  assert.equal(p.kit.states.length, 1);
  assert.equal(p.energy.value, kit.ultimate.cost, 'energy not spent');
});

// --- Passive: Survivor ---

test('Survivor: a killing blow leaves 1 hull and 1.5 s of safety, once per 60 s', () => {
  const w = makeWorld();
  const p = getPlayer(w);
  const ev = [];
  applyDamage(p, 9999, { x: 0, y: 0, tick: w.tick }, ev);
  assert.equal(p.alive, true);
  assert.equal(p.health.hull, 1);
  assert.ok(ev.some((e) => e.type === 'survivor'));
  assert.ok(!ev.some((e) => e.type === 'destroyed'));
  applyDamage(p, 9999, { x: 0, y: 0, tick: w.tick }, ev);
  assert.equal(p.alive, true, 'safe during the 1.5 s');
  run(w, cmd(), sec(1.6));
  applyDamage(p, 9999, { x: 0, y: 0, tick: w.tick }, ev);
  assert.equal(p.alive, false, 'second killing blow within 60 s is fatal');
});

test('Survivor is ready again after 60 s', () => {
  const w = makeWorld();
  const p = getPlayer(w);
  applyDamage(p, 9999, { x: 0, y: 0, tick: w.tick }, []);
  run(w, cmd(), sec(60.5));
  applyDamage(p, 9999, { x: 0, y: 0, tick: w.tick }, []);
  assert.equal(p.alive, true);
});

// --- Data-driven and deterministic ---

test('the kit is data: changing keith.json changes the ability', () => {
  const ship = structuredClone(keith);
  ship.kit.skill.cooldown = 1;
  ship.kit.skill.steps[0].shot.projectiles = 6;
  const w = makeWorld(ship);
  run(w, (i) => cmd({ skill: i === 0 || i === sec(1.1) }), sec(1.2));
  assert.equal(w.projectiles.filter((q) => q.shotKind === 'missile').length, 12);
});

test('kit combat is deterministic', () => {
  const script = () => {
    const w = makeWorld();
    const p = getPlayer(w);
    p.energy.value = 100;
    w.spawnShip('raider', 500, 100, 'enemy');
    w.spawnShip('raider', -400, 300, 'enemy');
    run(w, (i) => cmd({ fire: i % 70 < 40, aim: i / 90, moveX: Math.sin(i / 50), skill: i % 200 === 5, ultimate: i === 400, dodge: i % 113 === 0 ? 'dash' : null }), sec(20));
    return [p.energy.value, p.kit.forte, Math.round(p.health.hull * 100), ...w.ships.map((s) => [s.id, Math.round(s.x * 100)])];
  };
  assert.deepEqual(script(), script());
});
