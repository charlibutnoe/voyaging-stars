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
