// @ts-check
// Draws the world on a canvas. Reads sim state, never changes it.
// Visual-only randomness (particles, stars) may use Math.random / hashes freely.

import { TAU, clamp, lerp, lerpAngle } from '../core/math.js';
import { createRng, hash3 } from '../core/rng.js';
import { getHitRadius } from '../sim/systems/movement.js';
import { drawShip } from './sprites.js';
import { drawHud } from './hud.js';

const STAR_LAYERS = [
  { parallax: 0.08, cell: 220, perCell: 3, size: [0.6, 1.2], alpha: 0.45 },
  { parallax: 0.2, cell: 260, perCell: 3, size: [0.8, 1.6], alpha: 0.65 },
  { parallax: 0.45, cell: 320, perCell: 2, size: [1.1, 2.1], alpha: 0.9 },
];

/** @param {HTMLCanvasElement} canvas */
export function createRenderer(canvas) {
  const ctxOrNull = canvas.getContext('2d');
  if (!ctxOrNull) throw new Error('2D canvas not supported');
  const ctx = ctxOrNull;
  let width = 0;
  let height = 0;

  /** @type {Array<{x:number,y:number,vx:number,vy:number,life:number,max:number,size:number,color:string}>} */
  const particles = [];
  /** @type {Array<{x:number,y:number,angle:number,roll:number,life:number}>} */
  const ghosts = [];
  let shake = 0;
  let lastTime = performance.now();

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
   * React to sim events with visual effects.
   * @param {import('../core/events.js').GameEvent} e
   * @param {import('../sim/world.js').World} world
   */
  function onEvent(e, world) {
    const ship = world.ships.find((s) => s.id === e.id);
    if (e.type === 'dashDodge' && ship) {
      ghosts.push({ x: ship.x, y: ship.y, angle: ship.angle, roll: 1, life: 0.25 });
    } else if (e.type === 'bump') {
      shake = Math.min(10, shake + e.strength / 60);
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * TAU;
        const sp = 40 + Math.random() * 120;
        particles.push({ x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.4, max: 0.4, size: 2, color: '#c9b8a3' });
      }
    }
  }

  /**
   * @param {import('../sim/world.js').World} world
   * @param {number} alpha interpolation between previous and current tick
   * @param {{ showHitbox: boolean, showVelocity: boolean }} debug
   */
  function draw(world, alpha, debug) {
    const now = performance.now();
    const frameDt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    const player = world.ships.find((s) => s.id === world.playerId);
    if (!player) return;
    const px = lerp(player.prev.x, player.x, alpha);
    const py = lerp(player.prev.y, player.y, alpha);

    shake = Math.max(0, shake - frameDt * 30);
    const camX = px + (Math.random() - 0.5) * shake;
    const camY = py + (Math.random() - 0.5) * shake;

    drawBackground(camX, camY);

    ctx.save();
    ctx.translate(width / 2 - camX, height / 2 - camY);

    for (const a of world.asteroids) drawAsteroid(a);

    updateAndDrawParticles(frameDt);
    for (let i = ghosts.length - 1; i >= 0; i--) {
      const g = ghosts[i];
      g.life -= frameDt;
      if (g.life <= 0) { ghosts.splice(i, 1); continue; }
      ctx.save();
      ctx.globalAlpha = (g.life / 0.25) * 0.35;
      drawShip(ctx, g.x, g.y, g.angle, g.roll, { thrusting: false, boosting: false });
      ctx.restore();
    }

    for (const ship of world.ships) {
      const x = lerp(ship.prev.x, ship.x, alpha);
      const y = lerp(ship.prev.y, ship.y, alpha);
      const angle = lerpAngle(ship.prev.angle, ship.angle, alpha);
      emitEngineParticles(ship, x, y, angle);
      const forwardThrust = ship.fx.thrusting && ship.fx.thrustX * Math.cos(angle) + ship.fx.thrustY * Math.sin(angle) > 0.3;
      drawShip(ctx, x, y, angle, rollFactor(ship), { thrusting: forwardThrust, boosting: ship.boost.active });

      if (debug.showHitbox) {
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
      if (debug.showVelocity) {
        ctx.strokeStyle = '#ffd166';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + ship.vx * 0.3, y + ship.vy * 0.3);
        ctx.stroke();
      }
    }
    ctx.restore();

    drawHud(ctx, width, height, player);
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
        color: boosting ? '#ffb347' : '#4dd8ff',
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

  return { draw, onEvent };
}
