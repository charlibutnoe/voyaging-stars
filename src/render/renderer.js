// @ts-check
// Draws the world on a canvas. Reads sim state, never changes it.
// Visual-only randomness (particles, stars, shake) may use Math.random freely.
// The camera leads the ship (look-ahead) and zooms out while boosting (see feel.js).

import { TAU, clamp, lerp, lerpAngle } from '../core/math.js';
import { createRng, hash3 } from '../core/rng.js';
import { getHitRadius } from '../sim/systems/movement.js';
import { drawDummy, drawRaider, drawShip } from './sprites.js';
import { drawHud } from './hud.js';
import { addShake, createCamera, fadeShake, stepCamera } from './feel.js';

const STAR_LAYERS = [
  { parallax: 0.08, cell: 220, perCell: 3, size: [0.6, 1.2], alpha: 0.45 },
  { parallax: 0.2, cell: 260, perCell: 3, size: [0.8, 1.6], alpha: 0.65 },
  { parallax: 0.45, cell: 320, perCell: 2, size: [1.1, 2.1], alpha: 0.9 },
];

const RADAR = {
  ringRadius: 260,
  range: 3200,
  colors: { enemy: '#ff4d5e', ally: '#5cff8a', neutral: '#ffd23f' },
};

/**
 * @param {import('../sim/entities.js').Ship} ship
 * @param {import('../sim/entities.js').Ship} viewer
 * @returns {'enemy' | 'ally' | 'neutral'}
 */
function relationOf(ship, viewer) {
  if (ship.data.relation === 'neutral') return 'neutral';
  return ship.team === viewer.team ? 'ally' : 'enemy';
}

// Colours of the damage layers (docs/03-combat-flight.md).
export const LAYER_COLORS = { barrier: '#4da3ff', shield: '#ffd23f', hull: '#ff4d5e' };

/**
 * @param {HTMLCanvasElement} canvas
 * @param {import('./feel.js').FeelConfig} feel tuning from src/data/feel.json
 */
export function createRenderer(canvas, feel) {
  const ctxOrNull = canvas.getContext('2d');
  if (!ctxOrNull) throw new Error('2D canvas not supported');
  const ctx = ctxOrNull;
  let width = 0;
  let height = 0;

  /** @type {Array<{x:number,y:number,vx:number,vy:number,life:number,max:number,size:number,color:string}>} */
  const particles = [];
  /** @type {Array<{x:number,y:number,angle:number,roll:number,life:number}>} */
  const ghosts = [];
  /** @type {Array<{x:number,y:number,r:number,grow:number,life:number,max:number,color:string,width:number}>} */
  const rings = [];
  /** @type {Array<{x:number,y:number,text:string,life:number,color:string,vy:number}>} */
  const numbers = [];
  /** @type {Map<string, number>} ship id -> seconds of white hit flash left */
  const flashes = new Map();
  let shake = 0;
  const camera = createCamera(feel.camera);
  /** Where the player's ship is on screen (CSS px, without shake); used for mouse aim. */
  const playerScreen = { x: 0, y: 0 };
  let damageVignette = 0;
  let lastTime = performance.now();
  let frozenFlag = false;
  let time = 0;

  function resize() {
    const dpr = window.devicePixelRatio || 1;
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize();

  /**
   * @param {number} x @param {number} y @param {string} color @param {number} count
   * @param {number} speedMin @param {number} speedMax @param {number} life @param {number} size
   */
  function burst(x, y, color, count, speedMin, speedMax, life, size) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU;
      const sp = speedMin + Math.random() * (speedMax - speedMin);
      const l = life * (0.6 + Math.random() * 0.4);
      particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: l, max: l, size, color });
    }
  }

  /**
   * React to sim events with visual effects.
   * @param {import('../core/events.js').GameEvent} e
   * @param {import('../sim/world.js').World} world
   */
  function onEvent(e, world) {
    const ship = world.ships.find((s) => s.id === e.id);
    const isPlayer = e.id === world.playerId;
    switch (e.type) {
      case 'dashDodge':
        if (ship) ghosts.push({ x: ship.x, y: ship.y, angle: ship.angle, roll: 1, life: 0.25 });
        break;
      case 'bump':
        if (isPlayer) shake = addShake(shake, e.strength * feel.shake.bumpPerSpeed, feel.shake);
        burst(e.x, e.y, '#c9b8a3', 10, 40, 160, 0.4, 2);
        break;
      case 'shot':
        if (e.kind === 'rail') {
          rings.push({ x: e.x, y: e.y, r: 4, grow: 160, life: 0.18, max: 0.18, color: '#bfefff', width: 2 });
          if (isPlayer) shake = addShake(shake, feel.shake.railFire, feel.shake);
        } else if (e.kind === 'heavySlug') {
          burst(e.x, e.y, '#ffe2a0', 4, 60, 140, 0.12, 2);
          if (isPlayer) shake = addShake(shake, feel.shake.heavyFire, feel.shake);
        }
        break;
      case 'hit': {
        const color = LAYER_COLORS[/** @type {'barrier'|'shield'|'hull'} */ (e.layer)] ?? '#ffffff';
        if (e.layer === 'shield' || e.layer === 'barrier') {
          rings.push({ x: ship?.x ?? e.x, y: ship?.y ?? e.y, r: (ship?.flight.bodyRadius ?? 14) + 4, grow: 20, life: 0.18, max: 0.18, color, width: 2 });
        } else {
          burst(e.x, e.y, '#ffb36b', 6, 60, 200, 0.25, 2);
        }
        flashes.set(e.id, 0.08);
        if (e.amount > 0) {
          numbers.push({ x: e.x + (Math.random() - 0.5) * 10, y: e.y - 10, text: String(Math.round(e.amount)), life: 0.7, color, vy: -50 });
        }
        if (isPlayer) {
          shake = addShake(shake, feel.shake.playerHit + e.amount * feel.shake.playerHitPerDamage, feel.shake);
          damageVignette = Math.min(1, damageVignette + (e.layer === 'hull' ? 0.6 : 0.25));
        } else if (e.kind === 'rail' || e.kind === 'heavySlug') {
          shake = addShake(shake, feel.shake.heavyHit, feel.shake);
        }
        break;
      }
      case 'destroyed':
        burst(e.x, e.y, '#ffb347', 26, 60, 320, 0.7, 3);
        burst(e.x, e.y, '#ff5e3a', 16, 30, 180, 0.9, 4);
        burst(e.x, e.y, '#d6e2f5', 10, 100, 400, 0.35, 2);
        rings.push({ x: e.x, y: e.y, r: 8, grow: 260, life: 0.4, max: 0.4, color: '#ffd9a0', width: 3 });
        shake = addShake(shake, isPlayer ? feel.shake.playerDestroyed : feel.shake.kill, feel.shake);
        break;
      case 'chargeReady':
        if (ship) rings.push({ x: ship.x, y: ship.y, r: 26, grow: -40, life: 0.2, max: 0.2, color: '#bfefff', width: 2 });
        break;
    }
  }

  /**
   * @param {import('../sim/world.js').World} world
   * @param {number} alpha interpolation between previous and current tick
   * @param {{ showHitbox: boolean, showVelocity: boolean }} debug
   * @param {{ frozen?: boolean }} [state] frozen = hit-stop: effects pause too, only the shake jitters
   */
  function draw(world, alpha, debug, state = {}) {
    const now = performance.now();
    const realDt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    frozenFlag = !!state.frozen;
    const frameDt = frozenFlag ? 0 : realDt;
    time += frameDt;

    const player = world.ships.find((s) => s.id === world.playerId);
    if (!player) return;
    const px = lerp(player.prev.x, player.x, alpha);
    const py = lerp(player.prev.y, player.y, alpha);

    const bossPresent = world.ships.some((s) => s.alive && s.data.boss);
    stepCamera(camera, { x: px, y: py, vx: player.vx, vy: player.vy, boosting: player.alive && player.boost.active, bossPresent }, frameDt, feel.camera);
    const zoom = camera.zoom;
    playerScreen.x = width / 2 + (px - camera.x) * zoom;
    playerScreen.y = height / 2 + (py - camera.y) * zoom;

    shake = fadeShake(shake, frameDt, feel.shake);
    damageVignette = Math.max(0, damageVignette - frameDt * 2);
    const camX = camera.x + ((Math.random() * 2 - 1) * shake) / zoom;
    const camY = camera.y + ((Math.random() * 2 - 1) * shake) / zoom;

    drawBackground(camX, camY);

    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-camX, -camY);

    for (const a of world.asteroids) drawAsteroid(a);
    drawProjectiles(world, alpha);
    updateAndDrawParticles(frameDt);
    drawGhosts(frameDt);

    for (const ship of world.ships) {
      if (!ship.alive) continue;
      const x = lerp(ship.prev.x, ship.x, alpha);
      const y = lerp(ship.prev.y, ship.y, alpha);
      const angle = lerpAngle(ship.prev.angle, ship.angle, alpha);
      drawOneShip(ship, x, y, angle);
      if (ship.team === 'enemy') drawEnemyBars(ship, x, y, world.tick);
      if (debug.showHitbox) drawHitbox(ship, x, y);
      if (debug.showVelocity) {
        ctx.strokeStyle = '#ffd166';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + ship.vx * 0.3, y + ship.vy * 0.3);
        ctx.stroke();
      }
    }

    drawRings(frameDt);
    drawNumbers(frameDt);
    if (player.alive) drawRadarRing(world, player, px, py, zoom);
    ctx.restore();

    if (damageVignette > 0) drawVignette();
    drawHud(ctx, width, height, player, world);
  }

  /**
   * @param {import('../sim/entities.js').Ship} ship
   * @param {number} x @param {number} y @param {number} angle
   */
  function drawOneShip(ship, x, y, angle) {
    emitEngineParticles(ship, x, y, angle);
    const forwardThrust = ship.fx.thrusting && ship.fx.thrustX * Math.cos(angle) + ship.fx.thrustY * Math.sin(angle) > 0.3;
    const fx = { thrusting: forwardThrust, boosting: ship.boost.active };
    const roll = rollFactor(ship);

    if (ship.dataId === 'dummy') drawDummy(ctx, x, y, time);
    else if (ship.dataId === 'raider') drawRaider(ctx, x, y, angle, roll, fx);
    else drawShip(ctx, x, y, angle, roll, fx);

    // White flash on hit.
    const flash = flashes.get(ship.id) ?? 0;
    if (flash > 0) {
      flashes.set(ship.id, flash - (frozenFlag ? 0 : 1 / 60));
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, ship.flight.bodyRadius, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // Charged-shot glow at the nose, growing while charging; a ring when ready.
    if (ship.fx.charging > 0) {
      const nx = x + Math.cos(angle) * 22;
      const ny = y + Math.sin(angle) * 22;
      const c = ship.fx.charging;
      ctx.save();
      ctx.globalAlpha = 0.35 + c * 0.6;
      ctx.fillStyle = c >= 1 ? '#e8fbff' : '#7fd8ff';
      ctx.beginPath();
      ctx.arc(nx, ny, 2 + c * 5 + (c >= 1 ? Math.sin(time * 30) : 0), 0, TAU);
      ctx.fill();
      if (c >= 1) {
        ctx.strokeStyle = '#bfefff';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(x, y, 24, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /**
   * GoF2-style radar: a dim ring around the player's ship, with a dot on the ring
   * pointing toward every contact. Red = enemy, green = ally, yellow = neutral.
   * Closer contacts get bigger, brighter dots; contacts inside the ring get none.
   * @param {import('../sim/world.js').World} world
   * @param {import('../sim/entities.js').Ship} player
   * @param {number} px @param {number} py
   * @param {number} zoom world is drawn this much bigger; the ring keeps its on-screen size
   */
  function drawRadarRing(world, player, px, py, zoom) {
    // Big ring, but never bigger than the window allows.
    const ringRadius = Math.min(RADAR.ringRadius, Math.min(width, height) * 0.42) / zoom;
    ctx.save();
    ctx.strokeStyle = 'rgba(220, 235, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(px, py, ringRadius, 0, TAU);
    ctx.stroke();

    for (const s of world.ships) {
      if (!s.alive || s.id === player.id) continue;
      const dx = s.x - px;
      const dy = s.y - py;
      const dist = Math.hypot(dx, dy);
      if (dist < ringRadius || dist > RADAR.range) continue;
      const a = Math.atan2(dy, dx);
      const near = 1 - (dist - ringRadius) / (RADAR.range - ringRadius); // 1 near .. 0 far
      ctx.globalAlpha = 0.35 + near * 0.65;
      ctx.fillStyle = RADAR.colors[relationOf(s, player)];
      ctx.beginPath();
      ctx.arc(px + Math.cos(a) * ringRadius, py + Math.sin(a) * ringRadius, (1.2 + near * 1) / zoom, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  /**
   * Small barrier/shield/hull bars over enemies (shown after they take damage).
   * @param {import('../sim/entities.js').Ship} ship @param {number} x @param {number} y @param {number} tick
   */
  function drawEnemyBars(ship, x, y, tick) {
    const h = ship.health;
    const recentlyHit = h.lastHitTick >= 0 && tick - h.lastHitTick < 60 * 4;
    if (!recentlyHit && h.hull >= h.hullMax && h.shield >= h.shieldMax) return;
    const w = 36;
    let by = y - ship.flight.bodyRadius - 14;
    if (h.shieldMax > 0) {
      bar(x - w / 2, by, w, 3, h.shield / h.shieldMax, LAYER_COLORS.shield);
      by += 4;
    }
    bar(x - w / 2, by, w, 3, h.hull / h.hullMax, LAYER_COLORS.hull);
    if (h.barrier > 0) bar(x - w / 2, by - 8, w, 3, 1, LAYER_COLORS.barrier);
  }

  /** @param {number} x @param {number} y @param {number} w @param {number} h @param {number} frac @param {string} color */
  function bar(x, y, w, h, frac, color) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  }

  /** @param {import('../sim/entities.js').Ship} ship @param {number} x @param {number} y */
  function drawHitbox(ship, x, y) {
    ctx.strokeStyle = ship.spin.timer > 0 ? '#ff5cf0' : '#4dfcff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(x, y, getHitRadius(ship), 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(x, y, ship.flight.bodyRadius, 0, TAU);
    ctx.stroke();
  }

  /** @param {import('../sim/world.js').World} world @param {number} alpha */
  function drawProjectiles(world, alpha) {
    for (const p of world.projectiles) {
      const x = lerp(p.prevX, p.x, alpha);
      const y = lerp(p.prevY, p.y, alpha);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(p.angle);
      if (p.shotKind === 'rail') {
        const g = ctx.createLinearGradient(-90, 0, 6, 0);
        g.addColorStop(0, 'rgba(120,220,255,0)');
        g.addColorStop(1, 'rgba(230,252,255,1)');
        ctx.fillStyle = g;
        ctx.fillRect(-90, -2.5, 96, 5);
      } else if (p.shotKind === 'heavySlug') {
        ctx.fillStyle = '#ffe2a0';
        ctx.fillRect(-12, -3.5, 18, 7);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, -2, 6, 4);
      } else if (p.shotKind === 'slug') {
        ctx.fillStyle = '#fff1c4';
        ctx.fillRect(-8, -1.5, 12, 3);
      } else {
        // Enemy bolt: small orange = normal damage (telegraph language).
        ctx.fillStyle = 'rgba(255,140,60,0.35)';
        ctx.beginPath();
        ctx.arc(0, 0, p.radius + 3, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#ff9a3c';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.radius + 3, p.radius, 0, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  /** @param {number} dt */
  function drawGhosts(dt) {
    for (let i = ghosts.length - 1; i >= 0; i--) {
      const g = ghosts[i];
      g.life -= dt;
      if (g.life <= 0) { ghosts.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = (g.life / 0.25) * 0.35;
      drawShip(ctx, g.x, g.y, g.angle, g.roll, { thrusting: false, boosting: false });
      ctx.restore();
    }
  }

  /** @param {number} dt */
  function drawRings(dt) {
    for (let i = rings.length - 1; i >= 0; i--) {
      const r = rings[i];
      r.life -= dt;
      if (r.life <= 0) { rings.splice(i, 1); continue; }
      r.r = Math.max(1, r.r + r.grow * dt);
      ctx.save();
      ctx.globalAlpha = r.life / r.max;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.width;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }

  /** @param {number} dt */
  function drawNumbers(dt) {
    ctx.save();
    ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    for (let i = numbers.length - 1; i >= 0; i--) {
      const n = numbers[i];
      n.life -= dt;
      if (n.life <= 0) { numbers.splice(i, 1); continue; }
      n.y += n.vy * dt;
      ctx.globalAlpha = clamp(n.life / 0.35, 0, 1);
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillText(n.text, n.x + 1, n.y + 1);
      ctx.fillStyle = n.color;
      ctx.fillText(n.text, n.x, n.y);
    }
    ctx.restore();
  }

  function drawVignette() {
    const g = ctx.createRadialGradient(width / 2, height / 2, Math.min(width, height) * 0.35, width / 2, height / 2, Math.max(width, height) * 0.7);
    g.addColorStop(0, 'rgba(255,40,60,0)');
    g.addColorStop(1, `rgba(255,40,60,${0.35 * damageVignette})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }

  /**
   * Spin dodge = barrel roll: the ship's width shrinks and flips (1 -> -1 -> 1).
   * @param {import('../sim/entities.js').Ship} ship
   */
  function rollFactor(ship) {
    if (ship.spin.timer <= 0) return 1;
    const p = 1 - ship.spin.timer / ship.flight.spinDuration;
    return Math.cos(p * TAU);
  }

  /** @param {number} camX @param {number} camY */
  function drawBackground(camX, camY) {
    const grad = ctx.createRadialGradient(width * 0.7, height * 0.3, 0, width * 0.7, height * 0.3, Math.max(width, height));
    grad.addColorStop(0, '#141a33');
    grad.addColorStop(0.5, '#0a0d1c');
    grad.addColorStop(1, '#05060d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    STAR_LAYERS.forEach((layer, li) => {
      const ox = camX * layer.parallax - width / 2;
      const oy = camY * layer.parallax - height / 2;
      const c0 = Math.floor(ox / layer.cell);
      const r0 = Math.floor(oy / layer.cell);
      const c1 = Math.floor((ox + width) / layer.cell);
      const r1 = Math.floor((oy + height) / layer.cell);
      for (let cx = c0; cx <= c1; cx++) {
        for (let cy = r0; cy <= r1; cy++) {
          const rng = createRng(hash3(cx, cy, li + 1));
          for (let i = 0; i < layer.perCell; i++) {
            const sx = (cx + rng.next()) * layer.cell - ox;
            const sy = (cy + rng.next()) * layer.cell - oy;
            const size = rng.range(layer.size[0], layer.size[1]);
            const tint = rng.next();
            ctx.globalAlpha = layer.alpha * rng.range(0.5, 1);
            ctx.fillStyle = tint < 0.15 ? '#ffd9a8' : tint < 0.3 ? '#a8c8ff' : '#ffffff';
            ctx.fillRect(sx, sy, size, size);
          }
        }
      }
    });
    ctx.globalAlpha = 1;
  }

  /** @param {import('../sim/entities.js').Asteroid} a */
  function drawAsteroid(a) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.angle);
    ctx.beginPath();
    a.verts.forEach((v, i) => {
      const x = Math.cos(v.a) * v.r;
      const y = Math.sin(v.a) * v.r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.closePath();
    const g = ctx.createLinearGradient(-a.radius, -a.radius, a.radius, a.radius);
    const s = a.shade;
    g.addColorStop(0, `rgb(${Math.round(120 * s)},${Math.round(108 * s)},${Math.round(98 * s)})`);
    g.addColorStop(1, `rgb(${Math.round(42 * s)},${Math.round(38 * s)},${Math.round(40 * s)})`);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,220,0.12)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  /**
   * @param {import('../sim/entities.js').Ship} ship
   * @param {number} x @param {number} y @param {number} angle
   */
  function emitEngineParticles(ship, x, y, angle) {
    if (!ship.fx.thrusting) return;
    const boosting = ship.boost.active;
    const count = boosting ? 3 : 1;
    const isEnemy = ship.team === 'enemy';
    // Exhaust comes out opposite to the direction the ship is accelerating.
    const back = Math.atan2(-ship.fx.thrustY, -ship.fx.thrustX);
    for (let i = 0; i < count; i++) {
      const dir = back + (Math.random() - 0.5) * 0.6;
      const sp = boosting ? 260 : 150;
      particles.push({
        x: x + Math.cos(back) * 12,
        y: y + Math.sin(back) * 12,
        vx: ship.vx * 0.5 + Math.cos(dir) * sp,
        vy: ship.vy * 0.5 + Math.sin(dir) * sp,
        life: boosting ? 0.3 : 0.18,
        max: boosting ? 0.3 : 0.18,
        size: boosting ? 3 : 2,
        color: boosting ? '#ffb347' : isEnemy ? '#ff7a5c' : '#4dd8ff',
      });
    }
  }

  /** @param {number} dt */
  function updateAndDrawParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.globalAlpha = clamp(p.life / p.max, 0, 1);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  return {
    draw,
    onEvent,
    /** Player's on-screen position (CSS px) from the last frame, for aiming with the mouse. */
    getPlayerScreen: () => ({ x: playerScreen.x, y: playerScreen.y }),
  };
}
