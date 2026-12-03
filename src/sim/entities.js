// @ts-check
// Entity factories. Entities are plain data objects; systems update them.

import { TAU } from '../core/math.js';
import { createKitState } from './systems/kit.js';

/**
 * Flight stats come from ship data (src/data/.../*.json -> "flight").
 * The ship keeps a reference, so the debug panel can tune them live.
 * @typedef {Object} FlightStats
 * @property {number} turnRate          how fast the ship rotates toward the cursor (radians/s)
 * @property {number} thrustAccel       acceleration in the WASD direction (px/s^2)
 * @property {number} maxSpeed          cruise speed cap (px/s)
 * @property {number} drag              passive slowdown (per second, exponential)
 * @property {number} overSpeedDrag     how hard speed above the cap is pulled back
 * @property {number} boostSpeedMult    speed cap multiplier while boosting
 * @property {number} boostAccelMult    thrust multiplier while boosting
 * @property {number} boostMax          boost meter size
 * @property {number} boostDrain        meter used per second of boost
 * @property {number} boostRegen        meter regained per second
 * @property {number} boostRegenDelay   seconds after boosting before regen starts
 * @property {number} brakeDrag         extra slowdown while braking
 * @property {number} dashImpulse       speed added by a dash dodge in the move direction (px/s)
 * @property {number} dashDuration      seconds the dash ignores the speed cap
 * @property {number} spinDuration      seconds a spin dodge lasts
 * @property {number} spinHitboxScale   hitbox size multiplier during a spin
 * @property {number} dodgeCharges      max dodge charges
 * @property {number} dodgeRecharge     seconds to regain one charge
 * @property {number} hitboxRadius      radius used for getting hit by attacks (px)
 * @property {number} bodyRadius        radius used for bumping into asteroids (px)
 */

/**
 * @typedef {Object} CombatStats
 * @property {number} hull              red health; does not regenerate on its own
 * @property {number} shield            yellow shield; regenerates after a delay
 * @property {number} shieldRegenDelay  seconds without damage before shield regen starts
 * @property {number} shieldRegenRate   shield regained per second
 */

/**
 * @typedef {Object} ShotSpec
 * @property {number} projectiles  how many projectiles side by side
 * @property {number} spacing      px between side-by-side projectiles
 * @property {number} damage
 * @property {number} speed
 * @property {number} [delay]      seconds until the next chain step may fire
 * @property {number} radius
 * @property {string} kind         visual/audio kind: slug, heavySlug, rail, bolt
 * @property {number} [knockback]  px/s pushed into the target on hit
 * @property {number} [pierce]     how many targets it can pass through
 * @property {number} [recoil]     px/s the firing ship is pushed backward
 * @property {number} [stagger]    seconds between side-by-side projectiles (barrels fire one after another)
 * @property {number} [barrelOffset] px off-centre; single shots alternate left/right barrels
 * @property {number} [spread]     radians between side-by-side projectiles (a fan) instead of spacing
 * @property {number} [life]       seconds a projectile lives (default 1.6)
 * @property {boolean} [heavy]     heavy attack: grazing it is worth more
 * @property {number} [blastRadius] area attack: damages everything of the other team within this radius
 * @property {boolean} [selfDestruct] the ship is destroyed by firing this (Swarm Drone)
 * @property {number} [forte]      forte pips gained when this shot hits (once per volley)
 * @property {number} [homing]     turn rate (rad/s) toward the nearest enemy ahead; 0 = straight
 * @property {number} [homingRange] px within which homing shots find a target
 */

/**
 * Warning shown while an enemy charges a `charged` attack (docs/enemies/01-first-roster.md, telegraph language).
 * @typedef {Object} TelegraphSpec
 * @property {'sightLine' | 'chargeGlow' | 'redZone'} type
 * @property {number} [lockTime]  last seconds of the charge during which the ship cannot turn (aim is locked)
 * @property {number} [length]    sight line length (px)
 */

/**
 * @typedef {Object} PrimaryWeapon
 * @property {number} muzzle          px from ship centre where shots spawn
 * @property {number} chainResetTime  seconds without firing before the chain restarts at step 1
 * @property {number} [inheritVelocity] fraction of the ship's velocity its shots carry (0.15-0.25 feels right)
 * @property {ShotSpec[]} chain
 * @property {ShotSpec & { chargeTime: number, cooldown: number, telegraph?: TelegraphSpec }} [charged]
 */

/**
 * @typedef {Object} ShipData
 * @property {string} id
 * @property {string} name
 * @property {string} [team]
 * @property {FlightStats} flight
 * @property {CombatStats} [combat]
 * @property {PrimaryWeapon} [primary]
 * @property {Record<string, any>} [ai]
 * @property {number} [respawn]
 * @property {'neutral'} [relation]  overrides the team colour on radar (e.g. target dummies)
 * @property {boolean} [boss]          bosses make the camera zoom out
 * @property {{ max: number }} [energy] ultimate energy (filled by graze and perfect dodges; spent from M4)
 * @property {{ range: number, energy: number, heavyEnergy: number, cooldown: number }} [graze]
 *           near-miss reward: an enemy attack passing within `range` px of the hitbox without hitting
 * @property {{ window: number, energy: number }} [perfectDodge]
 *           dodging within `window` s before an attack would have hit, and it then misses
 * @property {import('./systems/kit.js').KitData} [kit]  skill, forte, ultimate, passives
 */

const DEFAULT_COMBAT = { hull: 100, shield: 0, shieldRegenDelay: 3, shieldRegenRate: 0 };

/**
 * @param {string} id
 * @param {ShipData} shipData
 * @param {number} x @param {number} y @param {number} angle
 * @param {'player' | 'enemy'} team
 */
export function createShip(id, shipData, x, y, angle, team) {
  const flight = shipData.flight;
  const combat = shipData.combat ?? DEFAULT_COMBAT;
  return {
    id,
    kind: /** @type {'ship'} */ ('ship'),
    dataId: shipData.id,
    name: shipData.name,
    team,
    data: shipData,
    flight,
    x, y, vx: 0, vy: 0,
    angle,
    prev: { x, y, angle },
    alive: true,
    boost: { meter: flight.boostMax, regenTimer: 0, active: false },
    dodge: { charges: flight.dodgeCharges, rechargeTimer: 0, dashTimer: 0 },
    spin: { timer: 0 },
    /** Ultimate energy (M3: filled by graze/perfect dodge; nothing spends it until M4). */
    energy: { value: 0, max: shipData.energy?.max ?? 0 },
    graze: { cooldown: 0 },
    /**
     * Set by movement on the tick a dodge starts (position/velocity before the dodge), then
     * turned into a perfect-dodge watch by the graze system.
     * @type {{ x: number, y: number, vx: number, vy: number } | null}
     */
    dodgeStart: null,
    /** @type {{ tick: number, expires: number, threats: Array<{ type: 'proj', id: string } | { type: 'charge', ownerId: string }> } | null} */
    dodgeWatch: null,
    // Damage layers (docs/03-combat-flight.md): blue barrier -> yellow shield -> red hull.
    health: {
      barrier: 0,
      shield: combat.shield,
      shieldMax: combat.shield,
      hull: combat.hull,
      hullMax: combat.hull,
      shieldRegenTimer: 0,
      lastHitTick: -1,
    },
    weapon: {
      cooldown: 0, chainStep: 0, chainResetTimer: 0, chargeTimer: 0, chargeReadySent: false,
      /** next single-shot barrel: 1 or -1 */
      barrel: 1,
      /** staggered projectiles waiting to leave their barrel */
      /** @type {Array<{ spec: ShotSpec, offset: number, timer: number, volley: number }>} */
      queue: [],
    },
    /** Skill cooldown, forte pips, running abilities and states (systems/kit.js). */
    kit: createKitState(),
    /** Free-form state owned by the AI system. */
    /** @type {Record<string, any>} */
    brain: {},
    // Visual hints for the renderer (the sim does not draw anything).
    fx: { thrusting: false, thrustX: 0, thrustY: 0, braking: false, charging: 0 },
  };
}

/** @typedef {ReturnType<typeof createShip>} Ship */

/**
 * @param {string} id
 * @param {Ship} owner
 * @param {ShotSpec} spec
 * @param {number} x @param {number} y @param {number} angle
 */
export function createProjectile(id, owner, spec, x, y, angle) {
  return {
    id,
    kind: /** @type {'projectile'} */ ('projectile'),
    ownerId: owner.id,
    team: owner.team,
    shotKind: spec.kind,
    x, y,
    prevX: x, prevY: y,
    vx: Math.cos(angle) * spec.speed,
    vy: Math.sin(angle) * spec.speed,
    angle,
    radius: spec.radius,
    damage: spec.damage,
    knockback: spec.knockback ?? 0,
    heavy: !!spec.heavy,
    spawnTick: 0,
    forte: spec.forte ?? 0,
    /** id of the volley this projectile belongs to (forte counts once per volley) */
    volley: 0,
    speed: spec.speed,
    homing: spec.homing ?? 0,
    homingRange: spec.homingRange ?? 0,
    /** @type {string | null} */
    targetId: null,
    /** ships this projectile came close to, and ships it already gave a graze to */
    /** @type {string[]} */
    nearIds: [],
    /** @type {string[]} */
    grazedIds: [],
    pierceLeft: spec.pierce ?? 1,
    /** ids already hit (piercing shots must not hit the same target twice) */
    /** @type {string[]} */
    hitIds: [],
    life: spec.life ?? 1.6,
    alive: true,
  };
}

/** @typedef {ReturnType<typeof createProjectile>} Projectile */

/**
 * @param {string} id
 * @param {import('../core/rng.js').Rng} rng
 * @param {number} x @param {number} y @param {number} radius
 */
export function createAsteroid(id, rng, x, y, radius) {
  const count = rng.int(7, 11);
  /** @type {Array<{ a: number, r: number }>} */
  const verts = [];
  for (let i = 0; i < count; i++) {
    verts.push({ a: (i / count) * TAU, r: radius * rng.range(0.78, 1.12) });
  }
  return {
    id,
    kind: /** @type {'asteroid'} */ ('asteroid'),
    x, y, radius,
    angle: rng.range(0, TAU),
    spin: rng.range(-0.25, 0.25),
    shade: rng.range(0.75, 1.1),
    verts,
  };
}

/** @typedef {ReturnType<typeof createAsteroid>} Asteroid */
