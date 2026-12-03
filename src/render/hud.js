// @ts-check
// Canvas HUD: health layers (blue barrier / yellow shield / red hull), boost,
// dodge charges, ultimate energy, speed, enemy count and a controls hint.

import { length } from '../core/math.js';

const COLORS = { barrier: '#4da3ff', shield: '#ffd23f', hull: '#ff4d5e' };
const FONT = 'ui-monospace, SFMono-Regular, Menlo, monospace';

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} width @param {number} height
 * @param {import('../sim/entities.js').Ship} ship
 * @param {import('../sim/world.js').World} world
 */
export function drawHud(ctx, width, height, ship, world) {
  const f = ship.flight;
  const h = ship.health;
  const x = 24;
  const y = height - 168;

  ctx.save();
  ctx.textBaseline = 'middle';

  // Panel
  ctx.fillStyle = 'rgba(8, 12, 24, 0.6)';
  ctx.strokeStyle = 'rgba(120, 170, 255, 0.25)';
  roundRect(ctx, x - 12, y - 20, 270, 162, 8);
  ctx.fill();
  ctx.stroke();

  ctx.font = `700 12px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${ship.name.toUpperCase()}`, x, y - 4);

  // Health layers
  ctx.font = `600 11px ${FONT}`;
  label(ctx, 'HULL', x, y + 18);
  bar(ctx, x + 60, y + 13, 150, 10, h.hull / h.hullMax, COLORS.hull);
  value(ctx, `${Math.ceil(h.hull)}`, x + 216, y + 18);

  label(ctx, 'SHIELD', x, y + 36);
  bar(ctx, x + 60, y + 31, 150, 10, h.shieldMax > 0 ? h.shield / h.shieldMax : 0, COLORS.shield);
  value(ctx, `${Math.ceil(h.shield)}`, x + 216, y + 36);

  if (h.barrier > 0) {
    // Barrier sits on top of the shield bar as a blue overlay.
    bar(ctx, x + 60, y + 31, 150, 4, Math.min(1, h.barrier / Math.max(1, h.shieldMax)), COLORS.barrier);
  }

  label(ctx, 'BOOST', x, y + 58);
  bar(ctx, x + 60, y + 54, 150, 7, ship.boost.meter / f.boostMax, ship.boost.active ? '#ffb347' : '#e8a33d');

  label(ctx, 'DODGE', x, y + 78);
  for (let i = 0; i < f.dodgeCharges; i++) {
    const cx = x + 66 + i * 20;
    const cy = y + 78;
    ctx.beginPath();
    ctx.arc(cx, cy, 6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    if (i < ship.dodge.charges) {
      ctx.fillStyle = '#4dd8ff';
      ctx.fill();
    } else if (i === ship.dodge.charges && f.dodgeRecharge > 0) {
      const p = 1 - ship.dodge.rechargeTimer / f.dodgeRecharge;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 6, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = 'rgba(77,216,255,0.45)';
      ctx.fill();
    }
  }

  if (ship.energy.max > 0) {
    // Filled by graze and perfect dodges; the ultimate (M4) will spend it.
    label(ctx, 'ENERGY', x, y + 98);
    const full = ship.energy.value >= ship.energy.max;
    bar(ctx, x + 60, y + 94, 150, 7, ship.energy.value / ship.energy.max, full ? '#bff6ff' : '#7fe8ff');
    value(ctx, `${Math.floor(ship.energy.value)}`, x + 216, y + 98);
  }

  label(ctx, 'SPEED', x, y + 118);
  value(ctx, `${Math.round(length(ship.vx, ship.vy))}`, x + 60, y + 118, 'left');

  // Top: title, controls, enemies
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = 'rgba(200, 215, 240, 0.85)';
  ctx.fillText('M3 · ENEMY ATTACKS, TELEGRAPHS, GRAZE', 24, 26);
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = 'rgba(160, 180, 210, 0.7)';
  ctx.fillText('WASD move · mouse aim · LMB fire · RMB hold+release Rail Lance · Shift boost · X brake · Space(+dir) dodge · N sound · ` tuning', 24, 46);

  /** @type {Record<string, number>} */
  const counts = {};
  for (const s of world.ships) {
    if (s.alive && s.team === 'enemy' && s.data.ai) counts[s.name] = (counts[s.name] ?? 0) + 1;
  }
  const list = Object.entries(counts).map(([name, n]) => `${name.toUpperCase()} ${n}`).join(' · ');
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = list ? '#ff8a7a' : 'rgba(160, 180, 210, 0.7)';
  ctx.fillText(list || 'Enemies incoming…', 24, 68);

  if (!ship.alive) {
    ctx.textAlign = 'center';
    ctx.font = `700 22px ${FONT}`;
    ctx.fillStyle = '#ff6b7a';
    ctx.fillText('SHIP DESTROYED', width / 2, height / 2 - 40);
    ctx.font = `13px ${FONT}`;
    ctx.fillStyle = '#d6e2f5';
    ctx.fillText('Respawning…', width / 2, height / 2 - 14);
  }
  ctx.restore();
}

/** @param {CanvasRenderingContext2D} ctx @param {string} text @param {number} x @param {number} y */
function label(ctx, text, x, y) {
  ctx.fillStyle = '#9fb4d9';
  ctx.textAlign = 'left';
  ctx.fillText(text, x, y);
}

/**
 * @param {CanvasRenderingContext2D} ctx @param {string} text @param {number} x @param {number} y
 * @param {CanvasTextAlign} [align]
 */
function value(ctx, text, x, y, align = 'left') {
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x @param {number} y @param {number} w @param {number} h @param {number} frac @param {string} color
 */
function bar(ctx, x, y, w, h, frac, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x @param {number} y @param {number} w @param {number} h @param {number} r
 */
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
