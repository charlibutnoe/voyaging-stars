// @ts-check
// Fixed-timestep game loop. The sim always advances in steps of exactly DT;
// rendering happens once per display frame with an interpolation factor.

export const TICK_RATE = 60;
export const DT = 1 / TICK_RATE;
const MAX_STEPS_PER_FRAME = 8;

/**
 * @param {{
 *   step: (dt: number) => void,
 *   render: (alpha: number) => void,
 *   getTimeScale?: () => number,
 * }} opts
 */
export function startLoop({ step, render, getTimeScale = () => 1 }) {
  let accumulator = 0;
  let last = performance.now();

  /** @param {number} now */
  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    accumulator += elapsed * getTimeScale();

    let steps = 0;
    while (accumulator >= DT && steps < MAX_STEPS_PER_FRAME) {
      step(DT);
      accumulator -= DT;
      steps++;
    }
    if (steps === MAX_STEPS_PER_FRAME) accumulator = 0; // too far behind: drop time rather than spiral

    render(accumulator / DT);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
