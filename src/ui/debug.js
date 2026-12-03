// @ts-check
// Live tuning panel. Edits the ship's flight stats directly while you fly,
// and can copy the tuned values as JSON (to paste back into src/data/ships/*.json).

/** @type {Array<{ group: string, params: Array<[key: string, label: string, min: number, max: number, step: number]> }>} */
const FLIGHT_PARAMS = [
  { group: 'Turning', params: [
    ['turnRate', 'Turn toward cursor', 1, 30, 0.5],
  ] },
  { group: 'Thrust & speed', params: [
    ['thrustAccel', 'Thrust', 50, 1500, 10],
    ['maxSpeed', 'Cruise speed cap', 50, 900, 10],
    ['drag', 'Drift loss (drag)', 0, 3, 0.05],
    ['overSpeedDrag', 'Over-cap pullback', 0, 10, 0.1],
  ] },
  { group: 'Boost', params: [
    ['boostSpeedMult', 'Boost speed x', 1, 3, 0.05],
    ['boostAccelMult', 'Boost thrust x', 1, 4, 0.05],
    ['boostMax', 'Meter size', 10, 300, 5],
    ['boostDrain', 'Drain / s', 0, 150, 1],
    ['boostRegen', 'Regen / s', 0, 150, 1],
    ['boostRegenDelay', 'Regen delay (s)', 0, 3, 0.05],
  ] },
  { group: 'Brake', params: [
    ['brakeDrag', 'Brake strength', 0, 10, 0.1],
  ] },
  { group: 'Dodge', params: [
    ['dashImpulse', 'Dash power', 0, 1500, 10],
    ['dashDuration', 'Dash time (s)', 0, 0.6, 0.01],
    ['spinDuration', 'Spin time (s)', 0.1, 1.2, 0.01],
    ['spinHitboxScale', 'Spin hitbox x', 0.1, 1, 0.05],
    ['dodgeCharges', 'Charges', 1, 5, 1],
    ['dodgeRecharge', 'Recharge (s)', 0.2, 8, 0.1],
  ] },
  { group: 'Size', params: [
    ['hitboxRadius', 'Hitbox radius', 2, 20, 0.5],
    ['bodyRadius', 'Body radius', 5, 30, 0.5],
  ] },
];

/**
 * @param {HTMLElement} root
 * @param {{
 *   flight: Record<string, number>,
 *   defaults: Record<string, number>,
 *   options: { timeScale: number, showHitbox: boolean, showVelocity: boolean, godMode?: boolean },
 *   actions?: Record<string, () => void>,
 *   onGodMode?: (on: boolean) => void,
 * }} target
 */
export function createDebugPanel(root, target) {
  root.innerHTML = '';
  root.classList.add('debug-panel');
  root.hidden = true;

  /** @type {Array<() => void>} re-sync sliders after a reset */
  const refreshers = [];

  const title = document.createElement('div');
  title.className = 'debug-title';
  title.textContent = 'Tuning panel';
  root.append(title);

  // Global options
  root.append(section('View', [
    slider('Game speed', 0.1, 2, 0.05, () => target.options.timeScale, (v) => { target.options.timeScale = v; }),
    checkbox('Show hitbox', () => target.options.showHitbox, (v) => { target.options.showHitbox = v; }),
    checkbox('Show velocity', () => target.options.showVelocity, (v) => { target.options.showVelocity = v; }),
    checkbox('God mode (no damage taken)', () => !!target.options.godMode, (v) => {
      target.options.godMode = v;
      target.onGodMode?.(v);
    }),
  ]));

  if (target.actions) {
    const row = document.createElement('div');
    row.className = 'debug-actions';
    for (const [label, fn] of Object.entries(target.actions)) row.append(button(label, fn));
    root.append(section('Arena', [row]));
  }

  for (const { group, params } of FLIGHT_PARAMS) {
    const rows = params.map(([key, label, min, max, step]) =>
      slider(label, min, max, step, () => target.flight[key], (v) => { target.flight[key] = v; }));
    root.append(section(group, rows));
  }

  const actions = document.createElement('div');
  actions.className = 'debug-actions';
  const copyBtn = button('Copy values', async () => {
    const json = JSON.stringify(target.flight, null, 2);
    output.value = json;
    output.hidden = false;
    try {
      await navigator.clipboard.writeText(json);
      copyBtn.textContent = 'Copied!';
    } catch {
      copyBtn.textContent = 'Select & copy below';
    }
    setTimeout(() => { copyBtn.textContent = 'Copy values'; }, 1500);
  });
  const resetBtn = button('Reset', () => {
    Object.assign(target.flight, target.defaults);
    refreshers.forEach((r) => r());
  });
  actions.append(copyBtn, resetBtn);
  root.append(actions);

  const output = document.createElement('textarea');
  output.className = 'debug-output';
  output.readOnly = true;
  output.hidden = true;
  root.append(output);

  return {
    toggle() { root.hidden = !root.hidden; },
  };

  /**
   * @param {string} label @param {number} min @param {number} max @param {number} step
   * @param {() => number} get @param {(v: number) => void} set
   */
  function slider(label, min, max, step, get, set) {
    const row = document.createElement('label');
    row.className = 'debug-row';
    const name = document.createElement('span');
    name.textContent = label;
    const input = document.createElement('input');
    input.type = 'range';
    input.min = String(min);
    input.max = String(max);
    input.step = String(step);
    const value = document.createElement('span');
    value.className = 'debug-value';
    const refresh = () => {
      input.value = String(get());
      value.textContent = formatNum(get());
    };
    input.addEventListener('input', () => {
      set(Number(input.value));
      value.textContent = formatNum(get());
    });
    refresh();
    refreshers.push(refresh);
    row.append(name, input, value);
    return row;
  }

  /** @param {string} label @param {() => boolean} get @param {(v: boolean) => void} set */
  function checkbox(label, get, set) {
    const row = document.createElement('label');
    row.className = 'debug-row debug-check';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = get();
    input.addEventListener('change', () => set(input.checked));
    const name = document.createElement('span');
    name.textContent = label;
    row.append(input, name);
    return row;
  }
}

/** @param {string} name @param {HTMLElement[]} rows */
function section(name, rows) {
  const s = document.createElement('div');
  s.className = 'debug-section';
  const h = document.createElement('div');
  h.className = 'debug-group';
  h.textContent = name;
  s.append(h, ...rows);
  return s;
}

/** @param {string} label @param {() => void} onClick */
function button(label, onClick) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.addEventListener('click', onClick);
  return b;
}

/** @param {number} v */
function formatNum(v) {
  return Number.isInteger(v) ? String(v) : v.toFixed(2);
}
