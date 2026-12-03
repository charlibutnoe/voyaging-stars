// @ts-check
// Graze and perfect dodge (docs/03-combat-flight.md):
// - Graze: an enemy attack passes within `graze.range` px of a ship's hitbox without hitting it.
//   Reward: ultimate energy (more for heavy attacks), with a short cooldown so it can't be farmed.
// - Perfect dodge: a dash or spin started within `perfectDodge.window` s before an attack would
//   have hit (judged on the path the ship was on before dodging), and that attack then misses.
//   Reward: the dodge charge comes back, plus energy. No invulnerability is involved.
// Only ships with `graze` / `perfectDodge` in their data take part (the player's ships).

import { getHitRadius } from './movement.js';
import { getTelegraphs } from './telegraphs.js';
import { segmentHitsCircle } from './projectiles.js';
import { onGraze } from './kit.js';

/**
 * Call after ships act and before projectiles move: turns this tick's dodges into perfect-dodge
 * watches by looking for attacks that would have hit the ship had it not dodged.
 * @param {import('../world.js').World} world
 */
export function startDodgeWatches(world) {
  for (const ship of world.ships) {
    const start = ship.dodgeStart;
    ship.dodgeStart = null;
    const cfg = ship.data.perfectDodge;
    if (!start || !cfg || !ship.alive) continue;

    const r = ship.flight.hitboxRadius; // judged with the normal hitbox, before the dodge
    /** @type {NonNullable<typeof ship.dodgeWatch>['threats']} */
    const threats = [];
    for (const p of world.projectiles) {
      if (!p.alive || p.team === ship.team) continue;
      if (closestApproach(p.x - start.x, p.y - start.y, p.vx - start.vx, p.vy - start.vy, cfg.window) < r + p.radius) {
        threats.push({ type: 'proj', id: p.id });
      }
    }
    for (const t of getTelegraphs(world)) {
      if (t.timeLeft > cfg.window) continue;
      const owner = world.ships.find((s) => s.id === t.ownerId);
      if (!owner || owner.team === ship.team) continue;
      // Where the ship would have been when the attack fires.
      const qx = start.x + start.vx * t.timeLeft;
      const qy = start.y + start.vy * t.timeLeft;
      if (t.type === 'redZone' && Math.hypot(qx - t.x, qy - t.y) < t.radius + r) {
        threats.push({ type: 'charge', ownerId: t.ownerId });
      } else if (t.type === 'sightLine') {
        const shotRadius = owner.data.primary?.charged?.radius ?? 4;
        const along = (qx - t.x) * Math.cos(t.angle) + (qy - t.y) * Math.sin(t.angle);
        const side = Math.abs(-(qx - t.x) * Math.sin(t.angle) + (qy - t.y) * Math.cos(t.angle));
        if (along > 0 && along < t.length && side < r + shotRadius) threats.push({ type: 'charge', ownerId: t.ownerId });
      }
    }
    ship.dodgeWatch = threats.length > 0 ? { tick: world.tick, expires: world.tick + Math.ceil((cfg.window + 1.5) * 60), threats } : null;
  }
}

/**
 * Call after projectiles move (dead ones not yet removed): awards grazes and resolves
 * perfect-dodge watches.
 * @param {import('../world.js').World} world
 * @param {number} dt
 */
export function updateGraze(world, dt) {
  for (const ship of world.ships) {
    if (!ship.alive) continue;
    if (ship.data.graze) grazeProjectiles(world, ship, dt);
    if (ship.dodgeWatch) resolveDodgeWatch(world, ship);
  }
}

/**
 * @param {import('../world.js').World} world
 * @param {import('../entities.js').Ship} ship
 * @param {number} dt
 */
function grazeProjectiles(world, ship, dt) {
  const cfg = /** @type {NonNullable<typeof ship.data.graze>} */ (ship.data.graze);
  ship.graze.cooldown = Math.max(0, ship.graze.cooldown - dt);
  const hitR = getHitRadius(ship);

  for (const p of world.projectiles) {
    if (p.team === ship.team || p.hitIds.includes(ship.id) || p.grazedIds.includes(ship.id)) continue;
    const near = p.nearIds.includes(ship.id);
    if (!near) {
      if (!segmentHitsCircle(p.prevX, p.prevY, p.x, p.y, ship.x, ship.y, hitR + p.radius + cfg.range)) continue;
      p.nearIds.push(ship.id);
    }
    // Award once the shot has passed (moving apart) or is gone, having missed.
    const apart = (p.x - ship.x) * (p.vx - ship.vx) + (p.y - ship.y) * (p.vy - ship.vy) > 0;
    if (apart || !p.alive) {
      p.grazedIds.push(ship.id);
      award(world, ship, p.heavy, p.x, p.y);
    }
  }

  for (const b of world.blasts) {
    if (b.team === ship.team || b.hitIds.includes(ship.id)) continue;
    if (Math.hypot(ship.x - b.x, ship.y - b.y) <= b.radius + hitR + cfg.range) award(world, ship, true, b.x, b.y);
  }
}

/**
 * @param {import('../world.js').World} world
 * @param {import('../entities.js').Ship} ship
 * @param {boolean} heavy
 * @param {number} x @param {number} y
 */
function award(world, ship, heavy, x, y) {
  const cfg = /** @type {NonNullable<typeof ship.data.graze>} */ (ship.data.graze);
  onGraze(world, ship); // Keith's forte also fills from grazes (own 1 s cooldown)
  if (ship.graze.cooldown > 0) return;
  ship.graze.cooldown = cfg.cooldown;
  const amount = heavy ? cfg.heavyEnergy : cfg.energy;
  addEnergy(ship, amount);
  world.events.push({ type: 'graze', id: ship.id, x, y, heavy, energy: amount });
}

/**
 * @param {import('../world.js').World} world
 * @param {import('../entities.js').Ship} ship
 */
function resolveDodgeWatch(world, ship) {
  const watch = /** @type {NonNullable<typeof ship.dodgeWatch>} */ (ship.dodgeWatch);
  // Hit after dodging (or the watch ran out): not a perfect dodge.
  if (ship.health.lastHitTick >= watch.tick || world.tick > watch.expires) {
    ship.dodgeWatch = null;
    return;
  }
  let missed = false;
  /** @type {typeof watch.threats} */
  const still = [];
  for (const t of watch.threats) {
    if (t.type === 'proj') {
      const p = world.projectiles.find((q) => q.id === t.id);
      const apart = p && (p.x - ship.x) * (p.vx - ship.vx) + (p.y - ship.y) * (p.vy - ship.vy) > 0;
      if (!p || !p.alive || apart) missed = true;
      else still.push(t);
      continue;
    }
    // A charged attack: once it fires, follow what it fired.
    const blast = world.blasts.find((b) => b.ownerId === t.ownerId);
    if (blast) {
      missed = true; // it went off and the ship wasn't hit (checked above)
      continue;
    }
    const owner = world.ships.find((s) => s.id === t.ownerId);
    const fired = world.projectiles.filter((p) => p.ownerId === t.ownerId && p.spawnTick === world.tick);
    if (fired.length > 0) for (const p of fired) still.push({ type: 'proj', id: p.id });
    else if (owner && owner.alive && owner.weapon.chargeTimer > 0) still.push(t);
    // otherwise the attacker died or gave up: nothing to dodge any more
  }
  if (missed) {
    perfectDodge(world, ship);
    ship.dodgeWatch = null;
  } else {
    watch.threats = still;
    if (still.length === 0) ship.dodgeWatch = null;
  }
}

/**
 * @param {import('../world.js').World} world
 * @param {import('../entities.js').Ship} ship
 */
function perfectDodge(world, ship) {
  const cfg = /** @type {NonNullable<typeof ship.data.perfectDodge>} */ (ship.data.perfectDodge);
  ship.dodge.charges = Math.min(ship.flight.dodgeCharges, ship.dodge.charges + 1);
  if (ship.dodge.charges >= ship.flight.dodgeCharges) ship.dodge.rechargeTimer = 0;
  addEnergy(ship, cfg.energy);
  world.events.push({ type: 'perfectDodge', id: ship.id, x: ship.x, y: ship.y, energy: cfg.energy });
}

/** @param {import('../entities.js').Ship} ship @param {number} amount */
export function addEnergy(ship, amount) {
  ship.energy.value = Math.min(ship.energy.max, ship.energy.value + amount);
}

/**
 * Smallest distance between two points moving apart at relative velocity (vx, vy) within `time` s,
 * starting `(dx, dy)` apart.
 * @param {number} dx @param {number} dy @param {number} vx @param {number} vy @param {number} time
 */
export function closestApproach(dx, dy, vx, vy, time) {
  const vv = vx * vx + vy * vy;
  const t = vv > 0 ? Math.max(0, Math.min(time, -(dx * vx + dy * vy) / vv)) : 0;
  return Math.hypot(dx + vx * t, dy + vy * t);
}
