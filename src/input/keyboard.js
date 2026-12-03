// @ts-check
// Turns keyboard state into Command objects. All key bindings come from
// src/data/keybinds.json, so they can be changed without touching code.

import { idleCommand } from '../sim/commands.js';

/**
 * @param {Record<string, string[]>} keybinds
 * @param {{ onAction?: (action: string) => void }} [hooks] for non-flight keys (debug toggle, ...)
 */
export function createKeyboard(keybinds, hooks = {}) {
  /** @type {Set<string>} */
  const held = new Set();
  /** @type {'left' | 'right' | 'spin' | null} */
  let pendingDodge = null;

  /** @type {Map<string, string>} key code -> action */
  const actionByCode = new Map();
  for (const [action, codes] of Object.entries(keybinds)) {
    if (!Array.isArray(codes)) continue;
    for (const code of codes) actionByCode.set(code, action);
  }

  /** @param {string} action */
  const isHeld = (action) => (keybinds[action] ?? []).some((c) => held.has(c));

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
      // Space + A/D = side dodge, Space alone = spin.
      const left = isHeld('turnLeft');
      const right = isHeld('turnRight');
      pendingDodge = left && !right ? 'left' : right && !left ? 'right' : 'spin';
    } else if (hooks.onAction) {
      hooks.onAction(action);
    }
  });

  window.addEventListener('keyup', (e) => {
    held.delete(e.code);
  });

  // Releasing keys while the window is unfocused would leave them "stuck".
  window.addEventListener('blur', () => held.clear());

  return {
    /** Build this tick's command. One-shot inputs (dodge) are consumed. */
    readCommand() {
      const cmd = idleCommand();
      cmd.thrust = (isHeld('thrust') ? 1 : 0) - (isHeld('reverse') ? 1 : 0);
      cmd.turn = (isHeld('turnRight') ? 1 : 0) - (isHeld('turnLeft') ? 1 : 0);
      cmd.boost = isHeld('boost');
      cmd.brake = isHeld('brake');
      cmd.dodge = pendingDodge;
      pendingDodge = null;
      return cmd;
    },
  };
}
