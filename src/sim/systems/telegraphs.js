// @ts-check
// Telegraphs: the warnings enemies show before dangerous attacks (docs/enemies/01-first-roster.md):
// - sightLine: thin line from the enemy along its aim; a fast snipe follows along it.
//              During the last `lockTime` seconds the aim is locked (movement.js enforces it).
// - chargeGlow: glow on the enemy's nose; a bullet pattern follows.
// - redZone:   circle on the playfield; area damage lands there when it fills.
// They are derived from ships that are charging a `charged` attack with a `telegraph` in data,
// so there is no extra state to keep in sync. Read by the renderer and by perfect-dodge checks.

/**
 * @typedef {Object} Telegraph
 * @property {'sightLine' | 'chargeGlow' | 'redZone'} type
 * @property {string} ownerId
 * @property {number} x @property {number} y  where it starts (the enemy)
 * @property {number} angle
 * @property {number} length   sight line length (px)
 * @property {number} radius   red zone radius (px)
 * @property {number} timeLeft seconds until the attack fires
 * @property {number} total    full warning time
 * @property {boolean} locked  aim can no longer change
 */

/**
 * @param {import('../world.js').World} world
 * @returns {Telegraph[]}
 */
export function getTelegraphs(world) {
  /** @type {Telegraph[]} */
  const out = [];
  for (const ship of world.ships) {
    if (!ship.alive || ship.weapon.chargeTimer <= 0) continue;
    const charged = ship.data.primary?.charged;
    const tele = charged?.telegraph;
    if (!charged || !tele) continue;
    const timeLeft = Math.max(0, charged.chargeTime - ship.weapon.chargeTimer);
    out.push({
      type: tele.type,
      ownerId: ship.id,
      x: ship.x,
      y: ship.y,
      angle: ship.angle,
      length: tele.length ?? 900,
      radius: charged.blastRadius ?? 0,
      timeLeft,
      total: charged.chargeTime,
      locked: !!tele.lockTime && timeLeft <= tele.lockTime + 1e-9,
    });
  }
  return out;
}
