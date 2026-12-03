// @ts-check
// Damage layers (docs/03-combat-flight.md): blue barrier -> yellow shield -> red hull.
// The shield regenerates after a delay without damage; the hull does not.

import { getHitRadius } from './movement.js';
import { isInvulnerable, onDamageDealt } from './kit.js';

/**
 * @typedef {Object} DamageOptions
 * @property {number} x       where the hit landed (for effects)
 * @property {number} y
 * @property {number} tick    current world tick
 * @property {string} [sourceId]
 * @property {string} [kind]  shot kind, for effects/audio
 */

/**
 * Apply damage through the layers. Returns how much went into each layer.
 * @param {import('../entities.js').Ship} ship
 * @param {number} amount
 * @param {DamageOptions} opts
 * @param {Array<import('../../core/events.js').GameEvent>} events
 * @param {{ invulnerableIds?: Set<string> }} [rules] debug-only god mode
 */
export function applyDamage(ship, amount, opts, events, rules = {}) {
  if (!ship.alive || amount <= 0) return { barrier: 0, shield: 0, hull: 0 };
  if (rules.invulnerableIds?.has(ship.id) || isInvulnerable(ship)) amount = 0;

  const h = ship.health;
  let rest = amount;
  const toBarrier = Math.min(h.barrier, rest);
  h.barrier -= toBarrier;
  rest -= toBarrier;
  const toShield = Math.min(h.shield, rest);
  h.shield -= toShield;
  rest -= toShield;
  const toHull = Math.min(h.hull, rest);
  h.hull -= toHull;

  h.shieldRegenTimer = ship.data.combat?.shieldRegenDelay ?? 3;
  h.lastHitTick = opts.tick;

  // Which layer took the (last part of the) hit decides the hit effect colour.
  const layer = toHull > 0 ? 'hull' : toShield > 0 ? 'shield' : toBarrier > 0 ? 'barrier' : 'none';
  events.push({
    type: 'hit', id: ship.id, team: ship.team, x: opts.x, y: opts.y,
    amount: toBarrier + toShield + toHull, layer, kind: opts.kind, sourceId: opts.sourceId,
  });

  if (toShield > 0 && h.shield <= 0) {
    events.push({ type: 'shieldBreak', id: ship.id, team: ship.team, x: ship.x, y: ship.y });
  }
  if (h.hull <= 0) {
    // Passive "Survivor" (Keith): once per cooldown, a killing blow leaves 1 hull instead.
    const survivor = ship.data.kit?.passives?.find((p) => p.type === 'survivor');
    if (survivor && ship.kit.survivorCd <= 0) {
      h.hull = 1;
      ship.kit.survivorCd = survivor.cooldown;
      ship.kit.invulnTimer = Math.max(ship.kit.invulnTimer, survivor.invulnerable);
      events.push({ type: 'survivor', id: ship.id, x: ship.x, y: ship.y, name: survivor.name });
      return { barrier: toBarrier, shield: toShield, hull: toHull - 1 };
    }
    ship.alive = false;
    events.push({ type: 'destroyed', id: ship.id, team: ship.team, dataId: ship.dataId, x: ship.x, y: ship.y });
  }
  return { barrier: toBarrier, shield: toShield, hull: toHull };
}

/**
 * Area attack centred on `source`: damages every ship of another team whose hitbox
 * touches the blast. Recorded in world.blasts for this tick (graze/perfect dodge use it).
 * @param {import('../world.js').World} world
 * @param {import('../entities.js').Ship} source
 * @param {import('../entities.js').ShotSpec} spec
 */
export function applyBlast(world, source, spec) {
  const radius = spec.blastRadius ?? 0;
  /** @type {string[]} */
  const hitIds = [];
  for (const ship of world.ships) {
    if (!ship.alive || ship.team === source.team || isInvulnerable(ship)) continue;
    const d = Math.hypot(ship.x - source.x, ship.y - source.y);
    if (d > radius + getHitRadius(ship)) continue;
    hitIds.push(ship.id);
    const split = applyDamage(ship, spec.damage, { x: ship.x, y: ship.y, tick: world.tick, sourceId: source.id, kind: spec.kind }, world.events, world.rules);
    onDamageDealt(world, source, split.barrier + split.shield + split.hull, { forte: spec.forte ?? 0, volley: world.tick });
  }
  world.blasts.push({ ownerId: source.id, team: source.team, x: source.x, y: source.y, radius, heavy: !!spec.heavy, hitIds });
  world.events.push({ type: 'blast', id: source.id, team: source.team, x: source.x, y: source.y, radius });
}

/**
 * Shield regeneration, once per tick.
 * @param {import('../entities.js').Ship} ship @param {number} dt
 */
export function updateShields(ship, dt) {
  const h = ship.health;
  if (h.shield >= h.shieldMax) return;
  h.shieldRegenTimer -= dt;
  if (h.shieldRegenTimer <= 0) {
    const rate = ship.data.combat?.shieldRegenRate ?? 0;
    h.shield = Math.min(h.shieldMax, h.shield + rate * dt);
  }
}
