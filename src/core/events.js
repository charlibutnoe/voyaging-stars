// @ts-check
// Event bus. The simulation pushes plain event objects into world.events;
// main.js drains them after each frame and dispatches them here so that
// rendering, audio and UI can react without the sim knowing about them.

/** @typedef {{ type: string, [key: string]: any }} GameEvent */

export function createEventBus() {
  /** @type {Map<string, Array<(e: GameEvent) => void>>} */
  const listeners = new Map();

  return {
    /** @param {string} type  @param {(e: GameEvent) => void} fn */
    on(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type)?.push(fn);
    },
    /** @param {GameEvent} event */
    emit(event) {
      for (const fn of listeners.get(event.type) ?? []) fn(event);
      for (const fn of listeners.get('*') ?? []) fn(event);
    },
  };
}
