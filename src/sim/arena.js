// @ts-check
// Test arena: target dummies near spawn that respawn, enemy groups that keep coming
// (M3: a rotation that mixes Raiders, Gunboats, Lancers and Swarm Drones), and player
// respawn. Replaced by the real wave system in M8.

import { TAU } from '../core/math.js';

const DUMMY_SPOTS = [
  { x: 220, y: -260 },
  { x: -220, y: -260 },
  { x: 0, y: -420 },
];
const GROUP_DELAY = 4;
/** Enemy groups, in order, looping. Each entry: [enemy id, count]. */
export const GROUPS = [
  [['raider', 3]],
  [['raider', 2], ['gunboat', 1]],
  [['drone', 5]],
  [['lancer', 1], ['raider', 2]],
  [['gunboat', 1], ['drone', 4]],
  [['lancer', 2], ['gunboat', 1]],
];
const PLAYER_RESPAWN = 2.5;

/** @param {import('./world.js').World} world */
export function setupArena(world) {
  world.arena = {
    dummyTimers: DUMMY_SPOTS.map(() => 0),
    dummyIds: DUMMY_SPOTS.map(() => /** @type {string | null} */ (null)),
    waveTimer: 3,
    autoWaves: true,
    groupIndex: 0,
    playerRespawnTimer: 0,
  };
  DUMMY_SPOTS.forEach((_, i) => spawnDummy(world, i));
}

/**
 * @param {import('./world.js').World} world
 * @param {number} dt
 */
export function updateArena(world, dt) {
  const arena = world.arena;
  if (!arena) return;

  // Dummies respawn some seconds after being destroyed.
  DUMMY_SPOTS.forEach((_, i) => {
    const id = arena.dummyIds[i];
    const exists = id && world.ships.some((s) => s.id === id && s.alive);
    if (exists) return;
    arena.dummyTimers[i] -= dt;
    if (arena.dummyTimers[i] <= 0) spawnDummy(world, i);
  });

  // The next enemy group some seconds after the last one is gone.
  const hostilesLeft = world.ships.some((s) => s.alive && s.team === 'enemy' && s.data.ai);
  if (!hostilesLeft && arena.autoWaves) {
    arena.waveTimer -= dt;
    if (arena.waveTimer <= 0) {
      spawnGroup(world, GROUPS[arena.groupIndex % GROUPS.length]);
      arena.groupIndex++;
      arena.waveTimer = GROUP_DELAY;
    }
  }

  // Player respawn at the start point with full health.
  const player = world.ships.find((s) => s.id === world.playerId);
  if (player && !player.alive) {
    if (arena.playerRespawnTimer <= 0) arena.playerRespawnTimer = PLAYER_RESPAWN;
    arena.playerRespawnTimer -= dt;
    if (arena.playerRespawnTimer <= 0) {
      const h = player.health;
      Object.assign(player, { alive: true, x: 0, y: 0, vx: 0, vy: 0 });
      player.prev.x = 0;
      player.prev.y = 0;
      h.hull = h.hullMax;
      h.shield = h.shieldMax;
      h.barrier = 0;
      player.weapon.queue.length = 0;
      Object.assign(player.kit, { timelines: [], active: [], states: [], invulnTimer: 0 });
      world.events.push({ type: 'respawn', id: player.id });
    }
  }
}

/**
 * Spawn `count` enemies of one kind in an arc 750 px from the player, facing in.
 * @param {import('./world.js').World} world
 * @param {string} dataId
 * @param {number} count
 * @param {number} [baseAngle] direction (from the player) of the middle of the arc
 */
export function spawnEnemies(world, dataId, count, baseAngle = world.rng.range(0, TAU)) {
  const player = world.ships.find((s) => s.id === world.playerId);
  const cx = player?.x ?? 0;
  const cy = player?.y ?? 0;
  const gap = dataId === 'drone' ? 0.12 : 0.35;
  for (let i = 0; i < count; i++) {
    const a = baseAngle + (i - (count - 1) / 2) * gap;
    const ship = world.spawnShip(dataId, cx + Math.cos(a) * 750, cy + Math.sin(a) * 750, 'enemy');
    ship.angle = a + Math.PI;
    ship.prev.angle = ship.angle;
  }
}

/**
 * One arena group: each kind comes from its own direction.
 * @param {import('./world.js').World} world
 * @param {Array<[string, number]> | Array<Array<string | number>>} group
 */
export function spawnGroup(world, group) {
  const base = world.rng.range(0, TAU);
  let total = 0;
  group.forEach(([id, count], i) => {
    spawnEnemies(world, String(id), Number(count), base + i * 2.1);
    total += Number(count);
  });
  world.events.push({ type: 'wave', count: total });
}

/** @param {import('./world.js').World} world @param {number} count */
export function spawnRaiderGroup(world, count) {
  spawnGroup(world, [['raider', count]]);
}

/** @param {import('./world.js').World} world @param {number} i */
function spawnDummy(world, i) {
  const spot = DUMMY_SPOTS[i];
  const ship = world.spawnShip('dummy', spot.x, spot.y, 'enemy');
  if (world.arena) {
    world.arena.dummyIds[i] = ship.id;
    world.arena.dummyTimers[i] = ship.data.respawn ?? 4;
  }
}
