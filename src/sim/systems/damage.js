// @ts-check
// Damage layers (docs/03-combat-flight.md): blue barrier -> yellow shield -> red hull.
// The shield regenerates after a delay without damage; the hull does not.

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
  if (rules.invulnerableIds?.has(ship.id)) amount = 0;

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
    ship.alive = false;
    events.push({ type: 'destroyed', id: ship.id, team: ship.team, dataId: ship.dataId, x: ship.x, y: ship.y });
  }
  return { barrier: toBarrier, shield: toShield, hull: toHull };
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
