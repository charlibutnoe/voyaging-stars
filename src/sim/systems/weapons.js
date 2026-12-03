// @ts-check
// Primary weapons: a chain of shots that auto-fires while `fire` is held
// (WuWa basic-attack chain), plus an optional charged shot fired on release
// of `charge` once fully charged (WuWa heavy attack). Data in ships/*.json -> "primary".
//
// Feel options per shot (all optional, from data):
// - primary.inheritVelocity: shots carry this fraction of the ship's velocity.
// - spec.stagger: side-by-side projectiles leave one barrel after another, this many seconds apart.
// - spec.barrelOffset: single shots alternate between left and right barrels this far off-centre.
// - spec.recoil: the ship is pushed backward by this much speed (px/s) when firing.

import { createProjectile } from '../entities.js';

/**
 * @param {import('../world.js').World} world
 * @param {import('../entities.js').Ship} ship
 * @param {import('../commands.js').Command} cmd
 * @param {number} dt
 */
export function updateWeapons(world, ship, cmd, dt) {
  const primary = ship.data.primary;
  const w = ship.weapon;
  w.cooldown = Math.max(0, w.cooldown - dt);
  if (!primary) return;

  // --- Staggered barrels still waiting to fire.
  if (w.queue.length > 0) {
    for (const q of w.queue) {
      q.timer -= dt;
      if (q.timer <= 1e-9) spawnProjectile(world, ship, q.spec, q.offset);
    }
    w.queue = w.queue.filter((q) => q.timer > 1e-9);
  }

  // --- Charged shot: charging pauses the chain; release fires if fully charged.
  const charged = primary.charged;
  if (charged) {
    if (cmd.charge) {
      w.chargeTimer += dt;
      if (w.chargeTimer >= charged.chargeTime && !w.chargeReadySent) {
        w.chargeReadySent = true;
        world.events.push({ type: 'chargeReady', id: ship.id });
      }
    } else if (w.chargeTimer > 0) {
      if (w.chargeTimer >= charged.chargeTime && w.cooldown <= 0) {
        fireSpec(world, ship, charged);
        w.cooldown = charged.cooldown;
        w.chainStep = 0;
      }
      w.chargeTimer = 0;
      w.chargeReadySent = false;
    }
    ship.fx.charging = cmd.charge ? Math.min(1, w.chargeTimer / charged.chargeTime) : 0;
  }

  // --- Chain fire.
  w.chainResetTimer -= dt;
  if (w.chainResetTimer <= 0) w.chainStep = 0;
  const charging = !!charged && cmd.charge;
  if (cmd.fire && !charging && w.cooldown <= 0) {
    const step = primary.chain[w.chainStep % primary.chain.length];
    fireSpec(world, ship, step);
    w.cooldown = step.delay ?? 0.2;
    w.chainStep = (w.chainStep + 1) % primary.chain.length;
    w.chainResetTimer = primary.chainResetTime;
  }
}

/**
 * Fire one shot spec from the ship's nose: projectiles, barrel alternation, recoil.
 * @param {import('../world.js').World} world
 * @param {import('../entities.js').Ship} ship
 * @param {import('../entities.js').ShotSpec} spec
 */
export function fireSpec(world, ship, spec) {
  const muzzle = ship.data.primary?.muzzle ?? 18;
  const fx = Math.cos(ship.angle);
  const fy = Math.sin(ship.angle);
  const w = ship.weapon;
  const count = spec.projectiles ?? 1;
  const stagger = spec.stagger ?? 0;

  if (count === 1) {
    // Single shot: alternate barrels if the spec has an offset.
    const offset = (spec.barrelOffset ?? 0) * w.barrel;
    if (spec.barrelOffset) w.barrel = -w.barrel;
    spawnProjectile(world, ship, spec, offset);
  } else {
    for (let i = 0; i < count; i++) {
      const offset = (i - (count - 1) / 2) * (spec.spacing ?? 0);
      if (stagger > 0 && i > 0) w.queue.push({ spec, offset, timer: stagger * i });
      else spawnProjectile(world, ship, spec, offset);
    }
  }

  if (spec.recoil) {
    ship.vx -= fx * spec.recoil;
    ship.vy -= fy * spec.recoil;
  }
  world.events.push({ type: 'shot', id: ship.id, team: ship.team, kind: spec.kind, x: ship.x + fx * muzzle, y: ship.y + fy * muzzle });
}

/**
 * One projectile from the muzzle, `offset` px to the side, carrying part of the ship's velocity.
 * @param {import('../world.js').World} world
 * @param {import('../entities.js').Ship} ship
 * @param {import('../entities.js').ShotSpec} spec
 * @param {number} offset
 */
function spawnProjectile(world, ship, spec, offset) {
  const muzzle = ship.data.primary?.muzzle ?? 18;
  const inherit = ship.data.primary?.inheritVelocity ?? 0;
  const fx = Math.cos(ship.angle);
  const fy = Math.sin(ship.angle);
  const x = ship.x + fx * muzzle - fy * offset;
  const y = ship.y + fy * muzzle + fx * offset;
  const p = createProjectile(`p${world.nextId++}`, ship, spec, x, y, ship.angle);
  p.vx += ship.vx * inherit;
  p.vy += ship.vy * inherit;
  world.projectiles.push(p);
}
