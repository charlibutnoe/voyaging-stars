// @ts-check
// Turns keyboard + mouse state into Command objects. Key bindings come from
// src/data/keybinds.json, so they can be changed without touching code.
//
// 2D twin-stick scheme: WASD move in screen directions, the mouse cursor aims.
// The camera keeps the player at the screen centre, so the aim angle is simply
// the direction from the screen centre to the cursor.

import { idleCommand } from '../sim/commands.js';

/**
 * @param {Record<string, string[] | string>} keybinds
 * @param {HTMLElement} aimSurface element the mouse moves over (the canvas)
 * @param {{ onAction?: (action: string) => void }} [hooks] for non-flight keys (debug toggle, ...)
 */
export function createInput(keybinds, aimSurface, hooks = {}) {
  /** @type {Set<string>} */
  const held = new Set();
  /** @type {'dash' | 'spin' | null} */
  let pendingDodge = null;
  /** @type {number | null} */
  let aimAngle = null;

  /** @type {Map<string, string>} key code -> action */
  const actionByCode = new Map();
  for (const [action, codes] of Object.entries(keybinds)) {
    if (!Array.isArray(codes)) continue;
    for (const code of codes) actionByCode.set(code, action);
  }

  /** @param {string} action */
  const isHeld = (action) => {
    const codes = keybinds[action];
    return Array.isArray(codes) && codes.some((c) => held.has(c));
  };

  /** @param {EventTarget | null} target */
  const isTyping = (target) =>
    target instanceof HTMLElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);

  window.addEventListener('keydown', (e) => {
    if (isTyping(e.target)) return;
    const action = actionByCode.get(e.code);
    if (!action) return;
    e.preventDefault();
    held.add(e.code);
    if (e.repeat) return;

    if (action === 'dodge') {
      // Space + a direction = dash that way; Space alone = spin.
      const { x, y } = moveVector();
      pendingDodge = x !== 0 || y !== 0 ? 'dash' : 'spin';
    } else if (hooks.onAction) {
      hooks.onAction(action);
    }
  });

  window.addEventListener('keyup', (e) => {
    held.delete(e.code);
  });

  // Releasing keys while the window is unfocused would leave them "stuck".
  window.addEventListener('blur', () => held.clear());

  // Mouse buttons act like keys named Mouse0 (left), Mouse1 (middle), Mouse2 (right).
  aimSurface.addEventListener('mousedown', (e) => {
    held.add(`Mouse${e.button}`);
    hooks.onAction?.('pointerDown');
  });
  window.addEventListener('mouseup', (e) => held.delete(`Mouse${e.button}`));
  aimSurface.addEventListener('contextmenu', (e) => e.preventDefault());

  aimSurface.addEventListener('mousemove', (e) => {
    const rect = aimSurface.getBoundingClientRect();
    const dx = e.clientX - rect.left - rect.width / 2;
    const dy = e.clientY - rect.top - rect.height / 2;
    if (dx !== 0 || dy !== 0) aimAngle = Math.atan2(dy, dx);
  });

  function moveVector() {
    return {
      x: (isHeld('right') ? 1 : 0) - (isHeld('left') ? 1 : 0),
      y: (isHeld('down') ? 1 : 0) - (isHeld('up') ? 1 : 0),
    };
  }

  return {
    /** Build this tick's command. One-shot inputs (dodge) are consumed. */
    readCommand() {
      const cmd = idleCommand();
      const { x, y } = moveVector();
      cmd.moveX = x;
      cmd.moveY = y;
      cmd.aim = aimAngle;
      cmd.boost = isHeld('boost');
      cmd.brake = isHeld('brake');
      cmd.dodge = pendingDodge;
      pendingDodge = null;
      cmd.fire = isHeld('fire');
      cmd.charge = isHeld('charge');
      return cmd;
    },
  };
}
