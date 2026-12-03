// @ts-check
// Synthesized sound effects (no audio files), driven by sim events.
// Browsers only allow audio after a user gesture, so call unlock() on the first click/key.

export function createSound() {
  /** @type {AudioContext | null} */
  let ctx = null;
  /** @type {GainNode | null} */
  let master = null;
  let enabled = true;
  /** limit how often the same sound can play (rapid fire would be noise) */
  /** @type {Record<string, number>} */
  const lastPlayed = {};

  function unlock() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AC = window.AudioContext || /** @type {any} */ (window).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
  }

  /**
   * @param {string} key
   * @param {number} minGapMs
   */
  function throttle(key, minGapMs) {
    const now = performance.now();
    if (now - (lastPlayed[key] ?? 0) < minGapMs) return false;
    lastPlayed[key] = now;
    return true;
  }

  /**
   * @param {{ type?: OscillatorType, from: number, to: number, dur: number, vol: number }} o
   */
  function tone({ type = 'square', from, to, dur, vol }) {
    if (!ctx || !master || !enabled) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  /** @param {number} dur @param {number} vol @param {number} cutoff */
  function noise(dur, vol, cutoff) {
    if (!ctx || !master || !enabled) return;
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(master);
    src.start(t);
  }

  /**
   * @param {import('../core/events.js').GameEvent} e
   * @param {string} playerId
   */
  function onEvent(e, playerId) {
    if (!ctx || !enabled) return;
    const mine = e.id === playerId || e.sourceId === playerId;
    switch (e.type) {
      case 'shot':
        if (e.kind === 'rail') tone({ type: 'sawtooth', from: 1400, to: 120, dur: 0.35, vol: 0.5 });
        else if (e.kind === 'heavySlug') tone({ type: 'square', from: 320, to: 90, dur: 0.14, vol: 0.35 });
        else if (e.kind === 'slug' && throttle('slug', 60)) tone({ type: 'square', from: 720, to: 260, dur: 0.06, vol: 0.18 });
        else if (e.kind === 'bolt' && throttle('bolt', 70)) tone({ type: 'triangle', from: 520, to: 300, dur: 0.08, vol: 0.12 });
        break;
      case 'hit':
        if (!throttle(`hit-${mine}-${e.layer}`, 45)) break;
        if (e.layer === 'shield' || e.layer === 'barrier') tone({ type: 'sine', from: 1100, to: 700, dur: 0.08, vol: e.team === 'player' ? 0.3 : 0.15 });
        else noise(0.09, e.team === 'player' ? 0.45 : 0.25, 1800);
        break;
      case 'destroyed':
        noise(0.6, 0.7, 900);
        tone({ type: 'sine', from: 160, to: 40, dur: 0.5, vol: 0.5 });
        break;
      case 'chargeReady':
        tone({ type: 'sine', from: 880, to: 1320, dur: 0.12, vol: 0.25 });
        break;
      case 'dashDodge':
      case 'spinDodge':
        noise(0.18, 0.25, 3000);
        break;
      case 'bump':
        if (throttle('bump', 150)) noise(0.12, 0.3, 600);
        break;
    }
  }

  return {
    unlock,
    onEvent,
    toggle() {
      enabled = !enabled;
      return enabled;
    },
  };
}
