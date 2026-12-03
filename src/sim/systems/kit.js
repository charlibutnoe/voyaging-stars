// @ts-check
// Ship kits (docs/03-combat-flight.md, docs/04-architecture.md): skill (E), forte (a bar with
// pips, released through a ship-specific input), ultimate (Q, spends energy) and passives.
// Everything is data in ships/*.json -> "kit". An ability is a list of timed steps; each step
// is one reusable effect:
//
//   fire         fire a shot spec once ("shot": inline spec, or "primary.charged" to reuse one)
//   fireRepeat   fire a shot every `interval` s for `duration` s
//   dash         fly along the facing at `speed` for `duration` s (no speed cap)
//   flip         rotate by `angle` radians over `duration` s
//   lockControl  ignore the pilot's movement/aim/fire for `duration` s
//   invulnerable attacks pass through the ship for `duration` s
//   refillDodges all dodge charges back
//   state        a timed state with stat multipliers ("mods"), an optional replacement
//                primary chain ("primary"), and effects to run when it ends ("onExpire")
//
// Gains: energy from damage dealt (energy.perDamage) and graze/perfect dodge (graze.js);
// forte pips from shots whose spec has "forte" (once per volley), the skill, and graze.

import { fireSpec } from './weapons.js';
import { addEnergy } from './graze.js';
import { wrapAngle } from '../../core/math.js';

/**
 * @typedef {Object} Effect
 * @property {string} type
 * @property {number} [at]        seconds after the ability starts (timeline steps)
 * @property {number} [duration]
 * @property {any} [shot]         ShotSpec or "primary.charged"
 * @property {number} [interval]
 * @property {number} [speed]
 * @property {number} [angle]
 * @property {string} [id]
 * @property {Record<string, number>} [mods]
 * @property {any} [primary]
 * @property {Effect[]} [onExpire]
 */

/**
 * @typedef {Object} Ability
 * @property {string} name
 * @property {Effect[]} steps
 */

/**
 * @typedef {Object} KitData
 * @property {Ability & { cooldown: number, energy?: number, forte?: number }} [skill]
 * @property {{ name: string, pips: number, release: 'skill', gain: { graze: number, grazeCooldown: number }, ability: Ability }} [forte]
 * @property {Ability & { cost: number }} [ultimate]
 * @property {{ perDamage: number }} [energy]
 * @property {Array<{ type: 'survivor', name: string, cooldown: number, invulnerable: number }>} [passives]
 */

export function createKitState() {
  return {
    skillCd: 0,
    forte: 0,
    forteGrazeCd: 0,
    /** volley id that last gave a forte pip (one pip per volley) */
    lastForteVolley: -1,
    invulnTimer: 0,
    survivorCd: 0,
    /** running ability timelines */
    /** @type {Array<{ name: string, steps: Effect[], t: number, next: number }>} */
    timelines: [],
    /** ongoing timed effects (dash, fireRepeat, flip, lockControl) */
    /** @type {Array<{ effect: Effect, timer: number, acc: number, dirX: number, dirY: number }>} */
    active: [],
    /** timed states such as an ultimate */
    /** @type {Array<{ id: string, timer: number, duration: number, mods: Record<string, number>, primary: any, onExpire: Effect[] }>} */
    states: [],
  };
}

/** @typedef {ReturnType<typeof createKitState>} KitState */

/**
 * Multiplier from active states, e.g. getMod(ship, 'turnRate').
 * @param {import('../entities.js').Ship} ship @param {string} key
 */
export function getMod(ship, key) {
  let m = 1;
  for (const s of ship.kit.states) m *= s.mods[key] ?? 1;
  return m;
}

/**
 * The primary weapon right now (a state such as Analog Override can replace the chain).
 * @param {import('../entities.js').Ship} ship
 * @returns {import('../entities.js').PrimaryWeapon | undefined}
 */
export function getPrimary(ship) {
  const base = ship.data.primary;
  for (const s of ship.kit.states) if (s.primary && base) return { ...base, ...s.primary };
  return base;
}

/** @param {import('../entities.js').Ship} ship */
export function isInvulnerable(ship) {
  return ship.kit.invulnTimer > 0;
}

/** @param {import('../entities.js').Ship} ship */
export function isControlLocked(ship) {
  return ship.kit.active.some((a) => a.effect.type === 'lockControl');
}

/**
 * Once per tick, before movement: count down, start abilities from the command, run
 * timelines and ongoing effects. Returns the command movement/weapons should use
 * (the pilot's, or an empty one while an ability has control).
 * @param {import('../world.js').World} world
 * @param {import('../entities.js').Ship} ship
 * @param {import('../commands.js').Command} cmd
 * @param {number} dt
 */
export function updateKit(world, ship, cmd, dt) {
  const k = ship.kit;
  const kit = /** @type {KitData | undefined} */ (ship.data.kit);
  k.skillCd = Math.max(0, k.skillCd - dt);
  k.forteGrazeCd = Math.max(0, k.forteGrazeCd - dt);
  k.invulnTimer = Math.max(0, k.invulnTimer - dt);
  k.survivorCd = Math.max(0, k.survivorCd - dt);

  // Timelines: start each step when its time comes.
  for (const tl of k.timelines) {
    tl.t += dt;
    while (tl.next < tl.steps.length && (tl.steps[tl.next].at ?? 0) <= tl.t + 1e-9) {
      runEffect(world, ship, tl.steps[tl.next]);
      tl.next++;
    }
  }
  k.timelines = k.timelines.filter((tl) => tl.next < tl.steps.length);

  // New activations (after the timelines, so a new ability's later steps wait for later ticks).
  if (kit && !isControlLocked(ship)) {
    // E: Forte release when the bar is full (Keith: "press E instead of the normal skill"), else the skill.
    if (cmd.skill) {
      const forte = kit.forte;
      if (forte && forte.release === 'skill' && k.forte >= forte.pips) {
        k.forte = 0;
        startAbility(world, ship, forte.ability, 'forte');
      } else if (kit.skill && k.skillCd <= 0) {
        k.skillCd = kit.skill.cooldown;
        addEnergy(ship, kit.skill.energy ?? 0);
        startAbility(world, ship, kit.skill, 'skill');
      }
    }
    if (cmd.ultimate && kit.ultimate && ship.energy.value >= kit.ultimate.cost && !k.states.some((s) => s.id === kit.ultimate?.name)) {
      ship.energy.value -= kit.ultimate.cost;
      startAbility(world, ship, kit.ultimate, 'ultimate');
    }
  }

  // Ongoing effects.
  for (const a of k.active) {
    const e = a.effect;
    if (e.type === 'dash') {
      ship.vx = a.dirX * (e.speed ?? 0);
      ship.vy = a.dirY * (e.speed ?? 0);
      ship.dodge.dashTimer = Math.max(ship.dodge.dashTimer, a.timer); // no speed cap during the dash
    } else if (e.type === 'fireRepeat') {
      a.acc += dt;
      while (a.acc >= (e.interval ?? 0.1) - 1e-9) {
        a.acc -= e.interval ?? 0.1;
        fireSpec(world, ship, resolveShot(ship, e.shot));
      }
    } else if (e.type === 'flip') {
      ship.angle = wrapAngle(ship.angle + ((e.angle ?? Math.PI) / (e.duration ?? 0.15)) * Math.min(dt, a.timer));
    }
    a.timer -= dt;
  }
  k.active = k.active.filter((a) => a.timer > 1e-9);

  // States (ultimate): count down, run onExpire when they end.
  for (const s of k.states) s.timer -= dt;
  const ended = k.states.filter((s) => s.timer <= 1e-9);
  k.states = k.states.filter((s) => s.timer > 1e-9);
  for (const s of ended) {
    for (const e of s.onExpire) runEffect(world, ship, e);
    ship.weapon.chainStep = 0;
    world.events.push({ type: 'stateEnd', id: ship.id, state: s.id });
  }

  if (isControlLocked(ship)) return { ...cmd, moveX: 0, moveY: 0, aim: null, fire: false, charge: false, boost: false, dodge: null };
  return cmd;
}

/**
 * @param {import('../world.js').World} world @param {import('../entities.js').Ship} ship
 * @param {Ability} ability @param {'skill' | 'forte' | 'ultimate'} slot
 */
function startAbility(world, ship, ability, slot) {
  const steps = [...ability.steps].sort((a, b) => (a.at ?? 0) - (b.at ?? 0));
  ship.kit.timelines.push({ name: ability.name, steps, t: 0, next: 0 });
  world.events.push({ type: 'ability', id: ship.id, slot, name: ability.name, x: ship.x, y: ship.y });
  // Instant steps (at 0) run right away, this tick.
  const tl = ship.kit.timelines[ship.kit.timelines.length - 1];
  while (tl.next < tl.steps.length && (tl.steps[tl.next].at ?? 0) <= 1e-9) {
    runEffect(world, ship, tl.steps[tl.next]);
    tl.next++;
  }
}

/**
 * @param {import('../world.js').World} world @param {import('../entities.js').Ship} ship @param {Effect} e
 */
function runEffect(world, ship, e) {
  const k = ship.kit;
  switch (e.type) {
    case 'fire':
      fireSpec(world, ship, resolveShot(ship, e.shot));
      break;
    case 'fireRepeat':
      fireSpec(world, ship, resolveShot(ship, e.shot));
      k.active.push({ effect: e, timer: e.duration ?? 0, acc: 0, dirX: 0, dirY: 0 });
      break;
    case 'dash': {
      const dirX = Math.cos(ship.angle);
      const dirY = Math.sin(ship.angle);
      ship.vx = dirX * (e.speed ?? 0);
      ship.vy = dirY * (e.speed ?? 0);
      k.active.push({ effect: e, timer: e.duration ?? 0, acc: 0, dirX, dirY });
      world.events.push({ type: 'kitDash', id: ship.id });
      break;
    }
    case 'flip':
    case 'lockControl':
      k.active.push({ effect: e, timer: e.duration ?? 0, acc: 0, dirX: 0, dirY: 0 });
      break;
    case 'invulnerable':
      k.invulnTimer = Math.max(k.invulnTimer, e.duration ?? 0);
      break;
    case 'refillDodges':
      ship.dodge.charges = ship.flight.dodgeCharges;
      ship.dodge.rechargeTimer = 0;
      break;
    case 'state':
      k.states.push({ id: e.id ?? 'state', timer: e.duration ?? 0, duration: e.duration ?? 0, mods: e.mods ?? {}, primary: e.primary ?? null, onExpire: e.onExpire ?? [] });
      ship.weapon.chainStep = 0;
      world.events.push({ type: 'stateStart', id: ship.id, state: e.id, duration: e.duration });
      break;
    default:
      throw new Error(`unknown kit effect: ${e.type}`);
  }
}

/**
 * @param {import('../entities.js').Ship} ship @param {any} shot
 * @returns {import('../entities.js').ShotSpec}
 */
function resolveShot(ship, shot) {
  if (shot === 'primary.charged') {
    const c = ship.data.primary?.charged;
    if (!c) throw new Error('kit refers to primary.charged, but the ship has none');
    return c;
  }
  return shot;
}

/**
 * A shot of this ship hit something: energy from damage, forte pips from tagged shots.
 * @param {import('../world.js').World} world
 * @param {import('../entities.js').Ship} ship   the shooter
 * @param {number} dealt  damage that landed
 * @param {{ forte: number, volley: number }} shot
 */
export function onDamageDealt(world, ship, dealt, shot) {
  const kit = /** @type {KitData | undefined} */ (ship.data.kit);
  if (!kit) return;
  addEnergy(ship, dealt * (kit.energy?.perDamage ?? 0));
  if (shot.forte > 0 && shot.volley !== ship.kit.lastForteVolley) {
    ship.kit.lastForteVolley = shot.volley;
    addForte(world, ship, shot.forte);
  }
}

/** A graze also feeds the forte (with its own cooldown). @param {import('../world.js').World} world @param {import('../entities.js').Ship} ship */
export function onGraze(world, ship) {
  const forte = /** @type {KitData | undefined} */ (ship.data.kit)?.forte;
  if (!forte || ship.kit.forteGrazeCd > 0) return;
  ship.kit.forteGrazeCd = forte.gain.grazeCooldown;
  addForte(world, ship, forte.gain.graze);
}

/** @param {import('../world.js').World} world @param {import('../entities.js').Ship} ship @param {number} pips */
function addForte(world, ship, pips) {
  const forte = /** @type {KitData | undefined} */ (ship.data.kit)?.forte;
  if (!forte) return;
  const before = ship.kit.forte;
  ship.kit.forte = Math.min(forte.pips, before + pips * getMod(ship, 'forteGain'));
  if (before < forte.pips && ship.kit.forte >= forte.pips) world.events.push({ type: 'forteFull', id: ship.id });
}
