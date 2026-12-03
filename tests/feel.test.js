// Impact-feel tests (Batch A, render side): hit-stop, camera look-ahead/zoom, shake.
// These are pure functions, so they run in Node without a browser. Run with: node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { addShake, createCamera, fadeShake, hitStopFor, stepCamera } from '../src/render/feel.js';

const feel = JSON.parse(readFileSync(new URL('../src/data/feel.json', import.meta.url), 'utf8'));
const world = { playerId: 'player', catalog: { raider: {}, boss: { boss: true } } };
const stop = (e) => hitStopFor(e, world, feel.hitStop);

test('hit-stop: 25-55 ms on kills, shield breaks and big hits; nothing on small hits', () => {
  const kill = stop({ type: 'destroyed', id: 'raider3', dataId: 'raider' });
  const brk = stop({ type: 'shieldBreak', id: 'dummy2' });
  const big = stop({ type: 'hit', id: 'raider3', amount: 70, kind: 'rail' });
  for (const t of [kill, brk, big]) assert.ok(t >= 0.025 && t <= 0.055, `hit-stop ${t}`);
  assert.equal(stop({ type: 'hit', id: 'raider3', amount: 8, kind: 'slug' }), 0);
  assert.equal(stop({ type: 'shot', id: 'player' }), 0);
  assert.equal(stop({ type: 'destroyed', id: 'boss1', dataId: 'boss' }), feel.hitStop.bossKill);
  assert.ok(stop({ type: 'destroyed', id: 'player', dataId: 'keith' }) <= feel.hitStop.max);
});

test('hit-stop when your hull takes a big hit, but not for small hits or shield hits', () => {
  const big = stop({ type: 'hit', id: 'player', layer: 'hull', amount: 50, kind: 'lance' });
  assert.ok(big >= 0.025 && big <= 0.055, `big hull hit ${big}`);
  assert.equal(stop({ type: 'hit', id: 'player', layer: 'hull', amount: 12, kind: 'bolt' }), 0, 'Raider bolts must not stutter the game');
  assert.equal(stop({ type: 'hit', id: 'player', layer: 'shield', amount: 30, kind: 'blast' }), 0);
});

test('camera leads the ship by velocity x 0.24, smoothly', () => {
  const cfg = feel.camera;
  const cam = createCamera(cfg);
  stepCamera(cam, { x: 0, y: 0, vx: 0, vy: 0, boosting: false, bossPresent: false }, 1 / 60, cfg);
  assert.equal(cam.x, 0);
  // Start moving right at 300 px/s: the camera should not jump, but settle 72 px ahead.
  let x = 0;
  stepCamera(cam, { x, y: 0, vx: 300, vy: 0, boosting: false, bossPresent: false }, 1 / 60, cfg);
  assert.ok(cam.x > 0 && cam.x < 300 * cfg.lookAhead * 0.5, `first frame moved ${cam.x}`);
  for (let i = 0; i < 120; i++) {
    x += 300 / 60;
    stepCamera(cam, { x, y: 0, vx: 300, vy: 0, boosting: false, bossPresent: false }, 1 / 60, cfg);
  }
  const lead = cam.x - x;
  assert.ok(Math.abs(lead - 300 * 0.24) < 50, `lead ${lead.toFixed(1)} px`);
  assert.ok(lead > 0, 'camera should be ahead of the ship');
});

test('camera snaps on teleports (respawn) instead of panning across the map', () => {
  const cfg = feel.camera;
  const cam = createCamera(cfg);
  stepCamera(cam, { x: 5000, y: 0, vx: 0, vy: 0, boosting: false, bossPresent: false }, 1 / 60, cfg);
  stepCamera(cam, { x: 0, y: 0, vx: 0, vy: 0, boosting: false, bossPresent: false }, 1 / 60, cfg);
  assert.equal(cam.x, 0);
});

test('dynamic zoom: 0.93 while boosting, 0.88 with a boss, back to 1 after', () => {
  const cfg = feel.camera;
  const cam = createCamera(cfg);
  const settle = (view) => {
    for (let i = 0; i < 180; i++) stepCamera(cam, { x: 0, y: 0, vx: 0, vy: 0, ...view }, 1 / 60, cfg);
    return cam.zoom;
  };
  assert.ok(Math.abs(settle({ boosting: true, bossPresent: false }) - 0.93) < 0.005);
  assert.ok(Math.abs(settle({ boosting: true, bossPresent: true }) - 0.88) < 0.005);
  assert.ok(Math.abs(settle({ boosting: false, bossPresent: false }) - 1) < 0.005);
});

test('screen shake is capped and fades within a third of a second', () => {
  const cfg = feel.shake;
  let s = 0;
  for (let i = 0; i < 10; i++) s = addShake(s, cfg.kill, cfg);
  assert.equal(s, cfg.max, 'stacking hits never exceeds the cap');
  let t = 0;
  while (s > 0 && t < 2) {
    s = fadeShake(s, 1 / 60, cfg);
    t += 1 / 60;
  }
  assert.ok(t <= 0.34, `full shake took ${t.toFixed(2)} s to fade`);
});
