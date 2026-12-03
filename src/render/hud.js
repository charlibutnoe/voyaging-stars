// @ts-check
// Canvas HUD for M1: speed, boost meter, dodge charges, controls hint.

import { length } from '../core/math.js';

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} width @param {number} height
 * @param {import('../sim/entities.js').Ship} ship
 */
export function drawHud(ctx, width, height, ship) {
  const f = ship.flight;
  const x = 24;
  const y = height - 92;

  ctx.save();
  ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.textBaseline = 'middle';

  // Panel
  ctx.fillStyle = 'rgba(8, 12, 24, 0.6)';
  ctx.strokeStyle = 'rgba(120, 170, 255, 0.25)';
  roundRect(ctx, x - 12, y - 18, 250, 86, 8);
  ctx.fill();
  ctx.stroke();

  // Speed
  const speed = length(ship.vx, ship.vy);
  ctx.fillStyle = '#9fb4d9';
  ctx.fillText('SPEED', x, y);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`${Math.round(speed)}`, x + 70, y);

  // Boost meter
  ctx.fillStyle = '#9fb4d9';
  ctx.fillText('BOOST', x, y + 24);
  bar(ctx, x + 70, y + 18, 150, 10, ship.boost.meter / f.boostMax, ship.boost.active ? '#ffb347' : '#e8a33d');

  // Dodge charges
  ctx.fillStyle = '#9fb4d9';
  ctx.fillText('DODGE', x, y + 48);
  for (let i = 0; i < f.dodgeCharges; i++) {
    const cx = x + 76 + i * 22;
    const cy = y + 48;
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fill();
    if (i < ship.dodge.charges) {
      ctx.fillStyle = '#4dd8ff';
      ctx.fill();
    } else if (i === ship.dodge.charges && f.dodgeRecharge > 0) {
      // Recharge progress as a pie.
      const p = 1 - ship.dodge.rechargeTimer / f.dodgeRecharge;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, 7, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2);
      ctx.closePath();
      ctx.fillStyle = 'rgba(77,216,255,0.45)';
      ctx.fill();
    }
  }

  // Title + controls hint
  ctx.font = '600 13px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = 'rgba(200, 215, 240, 0.85)';
  ctx.fillText('M1 · FLIGHT SANDBOX', 24, 26);
  ctx.font = '12px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = 'rgba(160, 180, 210, 0.7)';
  ctx.fillText('W/S thrust · A/D turn · Shift boost · X brake · Space+A/D side dodge · Space spin · ` tuning panel', 24, 46);
  ctx.restore();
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
