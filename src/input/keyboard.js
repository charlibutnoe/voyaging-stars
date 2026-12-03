// @ts-check
// Turns keyboard + mouse state into Command objects. Key bindings come from
// src/data/keybinds.json, so they can be changed without touching code.
//
// 2D twin-stick scheme: WASD move in screen directions, the mouse cursor aims.
// The aim angle is the direction from the player's ship on screen to the cursor.
// The camera leads the ship (look-ahead), so the ship is not always at the screen
// centre: the renderer reports where it is via hooks.getAimOrigin().

import { idleCommand } from '../sim/commands.js';

/**
 * @param {Record<string, string[] | string>} keybinds
 * @param {HTMLElement} aimSurface element the mouse moves over (the canvas)
 * @param {{
 *   onAction?: (action: string) => void,
 *   getAimOrigin?: () => { x: number, y: number },
 * }} [hooks] onAction: non-flight keys (debug toggle, ...); getAimOrigin: the player's
 *   on-screen position in CSS px relative to the canvas (default: the canvas centre)
 */
export function createInput(keybinds, aimSurface, hooks = {}) {
  /** @type {Set<string>} */
  const held = new Set();
  /** @type {'dash' | 'spin' | null} */
  let pendingDodge = null;
  let pendingSkill = false;
  let pendingUltimate = false;
  /** Last cursor position relative to the canvas (CSS px); null until the mouse moves. */
  /** @type {{ x: number, y: number } | null} */
  let mouse = null;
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
    } else if (action === 'skill') {
      pendingSkill = true;
    } else if (action === 'ultimate') {
      pendingUltimate = true;
    }
    if (action !== 'dodge' && action !== 'skill' && action !== 'ultimate' && hooks.onAction) {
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
    mouse = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  });

  /** Recomputed every tick: the ship moves on screen even when the mouse is still. */
  function updateAim() {
    if (!mouse) return;
    const origin = hooks.getAimOrigin?.() ?? { x: aimSurface.clientWidth / 2, y: aimSurface.clientHeight / 2 };
    const dx = mouse.x - origin.x;
    const dy = mouse.y - origin.y;
    if (dx !== 0 || dy !== 0) aimAngle = Math.atan2(dy, dx);
  }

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
      updateAim();
      cmd.aim = aimAngle;
      cmd.boost = isHeld('boost');
      cmd.brake = isHeld('brake');
      cmd.dodge = pendingDodge;
      pendingDodge = null;
      cmd.skill = pendingSkill;
      cmd.ultimate = pendingUltimate;
      pendingSkill = false;
      pendingUltimate = false;
      cmd.fire = isHeld('fire');
      cmd.charge = isHeld('charge');
      return cmd;
    },
  };
}
