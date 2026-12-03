// @ts-check
// Placeholder ship art drawn with canvas paths. Nose points along +x.

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x @param {number} y @param {number} angle
 * @param {number} roll 1 = flat, 0 = edge-on, -1 = upside down (barrel roll)
 * @param {{ thrusting: boolean, boosting: boolean }} fx
 */
export function drawShip(ctx, x, y, angle, roll, fx) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const w = Math.max(0.12, Math.abs(roll));
  ctx.scale(1, w);
  const underside = roll < 0;

  // Engine glow
  if (fx.thrusting) {
    const len = fx.boosting ? 22 : 12;
    const g = ctx.createLinearGradient(-12, 0, -12 - len, 0);
    g.addColorStop(0, fx.boosting ? 'rgba(255,190,90,0.95)' : 'rgba(90,220,255,0.9)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-11, -4);
    ctx.lineTo(-12 - len, 0);
    ctx.lineTo(-11, 4);
    ctx.closePath();
    ctx.fill();
  }

  // Hull
  ctx.beginPath();
  ctx.moveTo(22, 0);
  ctx.lineTo(6, -5);
  ctx.lineTo(-4, -15);
  ctx.lineTo(-13, -15);
  ctx.lineTo(-9, -5);
  ctx.lineTo(-13, 0);
  ctx.lineTo(-9, 5);
  ctx.lineTo(-13, 15);
  ctx.lineTo(-4, 15);
  ctx.lineTo(6, 5);
  ctx.closePath();
  const hull = ctx.createLinearGradient(0, -15, 0, 15);
  hull.addColorStop(0, underside ? '#3b4252' : '#cfd8e6');
  hull.addColorStop(1, underside ? '#1d222c' : '#6f7d93');
  ctx.fillStyle = hull;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Wing stripes (Betty's livery)
  ctx.fillStyle = '#e8a33d';
  ctx.fillRect(-10, -13, 5, 3);
  ctx.fillRect(-10, 10, 5, 3);

  // Cockpit
  if (!underside) {
    ctx.fillStyle = '#4dd8ff';
    ctx.beginPath();
    ctx.ellipse(7, 0, 5, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Bandit Raider: a red, forward-swept light fighter.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x @param {number} y @param {number} angle @param {number} roll
 * @param {{ thrusting: boolean, boosting: boolean }} fx
 */
export function drawRaider(ctx, x, y, angle, roll, fx) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(1, Math.max(0.12, Math.abs(roll)));
  if (fx.thrusting) {
    ctx.fillStyle = fx.boosting ? 'rgba(255,170,80,0.9)' : 'rgba(255,110,80,0.75)';
    ctx.beginPath();
    ctx.moveTo(-10, -3);
    ctx.lineTo(fx.boosting ? -30 : -20, 0);
    ctx.lineTo(-10, 3);
    ctx.closePath();
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-2, -4);
  ctx.lineTo(6, -14);
  ctx.lineTo(-4, -14);
  ctx.lineTo(-12, -4);
  ctx.lineTo(-10, 0);
  ctx.lineTo(-12, 4);
  ctx.lineTo(-4, 14);
  ctx.lineTo(6, 14);
  ctx.lineTo(-2, 4);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, -14, 0, 14);
  g.addColorStop(0, '#ff7a6b');
  g.addColorStop(1, '#8c1f2b');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,180,0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(4, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Target dummy: a floating octagonal buoy.
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} x @param {number} y @param {number} time seconds, for the slow spin
 */
export function drawDummy(ctx, x, y, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(time * 0.4);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const px = Math.cos(a) * 18;
    const py = Math.sin(a) * 18;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = '#2c3446';
  ctx.fill();
  ctx.strokeStyle = '#e8a33d';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#e8a33d';
  ctx.fill();
  ctx.restore();
}
