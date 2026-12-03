// @ts-check
// Impact feel that lives outside the sim (Batch A): hit-stop, the camera
// (look-ahead + dynamic zoom) and screen shake. Pure functions with no DOM, so
// Node tests can check them. Tuning numbers are in src/data/feel.json.
//
// Hit-stop is applied by main.js by giving the game loop a time scale of 0 for a
// few frames: the sim simply runs no ticks, so it stays deterministic.

/**
 * @typedef {Object} FeelConfig
 * @property {{ kill: number, bossKill: number, playerDestroyed: number, shieldBreak: number, bigHit: number, bigHitDamage: number, playerHullHit: number, playerHullHitDamage: number, max: number }} hitStop
 * @property {{ lookAhead: number, follow: number, snapDistance: number, zoomNormal: number, zoomBoost: number, zoomBoss: number, zoomFollow: number }} camera
 * @property {{ max: number, fadeLinear: number, fadeExp: number, playerHit: number, playerHitPerDamage: number, playerHullHitExtra: number, playerDestroyed: number, kill: number, heavyHit: number, railFire: number, heavyFire: number, bumpPerSpeed: number }} shake
 * @property {{ shield: number, hull: number, hullShipFlash: number }} damageFlash
 */

/**
 * How long (seconds) an event should freeze the game. 0 = no freeze.
 * @param {import('../core/events.js').GameEvent} e
 * @param {{ playerId: string, catalog: Record<string, any> }} world
 * @param {FeelConfig['hitStop']} cfg
 */
export function hitStopFor(e, world, cfg) {
  let t = 0;
  if (e.type === 'destroyed') {
    if (e.cause === 'selfDestruct') t = 0; // a drone exploding is not a kill
    else if (e.id === world.playerId) t = cfg.playerDestroyed;
    else t = world.catalog[e.dataId]?.boss ? cfg.bossKill : cfg.kill;
  } else if (e.type === 'shieldBreak') {
    t = cfg.shieldBreak;
  } else if (e.type === 'hit' && e.id === world.playerId && e.layer === 'hull' && e.amount >= cfg.playerHullHitDamage) {
    t = cfg.playerHullHit; // getting hurt badly should feel like it
  } else if (e.type === 'hit' && e.amount >= cfg.bigHitDamage) {
    t = cfg.bigHit;
  }
  return Math.min(cfg.max, t);
}

/** @param {FeelConfig['camera']} cfg */
export function createCamera(cfg) {
  return { x: 0, y: 0, zoom: cfg.zoomNormal, ready: false };
}

/** @typedef {ReturnType<typeof createCamera>} Camera */

/**
 * Move the camera toward a point ahead of the player, and ease the zoom.
 * Frame-rate independent (exponential smoothing).
 * @param {Camera} cam
 * @param {{ x: number, y: number, vx: number, vy: number, boosting: boolean, bossPresent: boolean }} view
 * @param {number} dt real seconds since the last frame
 * @param {FeelConfig['camera']} cfg
 */
export function stepCamera(cam, view, dt, cfg) {
  const tx = view.x + view.vx * cfg.lookAhead;
  const ty = view.y + view.vy * cfg.lookAhead;
  const far = Math.hypot(tx - cam.x, ty - cam.y) > cfg.snapDistance;
  if (!cam.ready || far) {
    // First frame, or a teleport (respawn): jump instead of panning across the map.
    cam.x = tx;
    cam.y = ty;
    cam.ready = true;
  } else {
    const k = 1 - Math.exp(-cfg.follow * dt);
    cam.x += (tx - cam.x) * k;
    cam.y += (ty - cam.y) * k;
  }
  const targetZoom = view.bossPresent ? cfg.zoomBoss : view.boosting ? cfg.zoomBoost : cfg.zoomNormal;
  cam.zoom += (targetZoom - cam.zoom) * (1 - Math.exp(-cfg.zoomFollow * dt));
  return cam;
}

/**
 * Add shake, never above the cap.
 * @param {number} current @param {number} amount @param {FeelConfig['shake']} cfg
 */
export function addShake(current, amount, cfg) {
  return Math.min(cfg.max, current + Math.max(0, amount));
}

/**
 * Fade shake quickly: a fixed amount per second plus a proportional part.
 * @param {number} current @param {number} dt @param {FeelConfig['shake']} cfg
 */
export function fadeShake(current, dt, cfg) {
  return Math.max(0, current - (cfg.fadeLinear + current * cfg.fadeExp) * dt);
}
