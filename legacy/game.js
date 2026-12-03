(function () {
  'use strict';

  // =========================================================================
  // Constants & Upgrade Tables
  // =========================================================================
  const WORLD_RADIUS = 1650;
  const STATION = {
    x: 0,
    y: 0,
    coreRadius: 56,
    dockRadius: 175,
    turretRange: 380,
    turretCooldown: 0.9,
    turretDamage: 16,
  };

  const UPGRADES = {
    weapons: {
      name: 'Blaster Turrets',
      costs: [0, 180, 420, 800],
      names: ['Single Pulse Laser', 'Twin Linked Laser', 'Triple Spread Plasma', 'Quad Overcharged Cannon'],
      fireRate: [0.22, 0.19, 0.17, 0.145],
      damage: [18, 15, 14, 14],
      projectiles: [1, 2, 3, 4],
      speed: [820, 880, 920, 980],
    },
    shields: {
      name: 'Shield Generator',
      costs: [0, 150, 360, 700],
      names: ['Basic Deflector', 'Aegis Mk-II', 'Valiant Matrix', 'Khador Field Core'],
      max: [80, 130, 195, 275],
      regen: [11, 17, 25, 36],
    },
    hull: {
      name: 'Titanium Armor',
      costs: [0, 140, 320, 620],
      names: ['Standard Plating', 'Reinforced Alloy', 'Vossk Composite', 'Dreadnought Hull'],
      max: [100, 155, 225, 320],
    },
    thrusters: {
      name: 'Ion Thrusters',
      costs: [0, 160, 350, 650],
      names: ['Stock Betty Thruster', 'Vortex Drive', 'Micro-Nova Thrusters', 'Hyper-Ion Core'],
      speed: [290, 345, 400, 460],
      turn: [3.4, 3.9, 4.4, 4.9],
      boostMax: [100, 140, 185, 240],
      missilesMax: [4, 6, 8, 10],
      cargoMax: [14, 20, 28, 40],
    },
  };

  const ORES = {
    iron: { label: 'Iron Ore', value: 35, color: '#a8b7cc', glow: '#d4e0f0' },
    gold: { label: 'Gold Ore', value: 80, color: '#ffb84d', glow: '#ffe19c' },
    crystal: { label: 'Void Crystal', value: 155, color: '#c77dff', glow: '#ebb8ff' },
    salvage: { label: 'Pirate Salvage', value: 65, color: '#38e8ff', glow: '#9ef4ff' },
    repair: { label: 'Nanobot Repair', value: 0, color: '#3df29d', glow: '#a3ffd4' },
  };

  const ENEMY_TYPES = {
    scout: {
      label: 'Raider Scout',
      radius: 14,
      hull: 42,
      shield: 0,
      speed: 255,
      turn: 3.8,
      fireCd: 1.05,
      damage: 8,
      projSpeed: 540,
      bounty: 45,
      color: '#ff6b6b',
      accent: '#ffb36b',
    },
    interceptor: {
      label: 'Vossk Interceptor',
      radius: 17,
      hull: 68,
      shield: 50,
      speed: 225,
      turn: 3.1,
      fireCd: 0.9,
      damage: 11,
      projSpeed: 590,
      bounty: 95,
      color: '#ff4d6d',
      accent: '#ff94b2',
    },
    warlord: {
      label: 'Pirate Warlord',
      radius: 30,
      hull: 480,
      shield: 280,
      speed: 170,
      turn: 2.1,
      fireCd: 0.72,
      damage: 14,
      projSpeed: 540,
      bounty: 650,
      color: '#e63946',
      accent: '#ffd166',
    },
  };

  // =========================================================================
  // Procedural Web Audio SoundFX
  // =========================================================================
  const SoundFX = {
    ctx: null,
    muted: false,
    ensureCtx() {
      if (this.muted) return null;
      try {
        if (!this.ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) return null;
          this.ctx = new AudioCtx();
        }
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(function () {});
        }
        return this.ctx;
      } catch (err) {
        return null;
      }
    },
    tone(freqStart, freqEnd, duration, type, gainVal) {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      try {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type || 'sine';
        osc.frequency.setValueAtTime(Math.max(30, freqStart), now);
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
        gain.gain.setValueAtTime(gainVal, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + duration);
      } catch (err) {
        // Ignore audio errors
      }
    },
    noise(duration, filterFreq, gainVal) {
      const ctx = this.ensureCtx();
      if (!ctx) return;
      try {
        const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
        const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < sampleCount; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = filterFreq;
        const gain = ctx.createGain();
        const now = ctx.currentTime;
        gain.gain.setValueAtTime(gainVal, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        src.start(now);
      } catch (err) {
        // Ignore audio errors
      }
    },
    laser(lvl) {
      const base = 760 + lvl * 55;
      this.tone(base, 210, 0.085, 'sawtooth', 0.055);
    },
    missile() {
      this.tone(240, 620, 0.18, 'triangle', 0.08);
      this.noise(0.16, 1200, 0.05);
    },
    shieldHit() {
      this.tone(540, 290, 0.09, 'sine', 0.06);
    },
    hullHit() {
      this.tone(170, 65, 0.11, 'square', 0.07);
    },
    explosion(big) {
      this.noise(big ? 0.55 : 0.25, big ? 480 : 800, big ? 0.18 : 0.11);
      this.tone(big ? 110 : 160, 32, big ? 0.45 : 0.22, 'sawtooth', big ? 0.12 : 0.07);
    },
    pickup() {
      this.tone(560, 920, 0.1, 'sine', 0.06);
    },
    dock() {
      this.tone(330, 660, 0.22, 'triangle', 0.07);
    },
    upgrade() {
      this.tone(440, 880, 0.16, 'triangle', 0.08);
    },
    warp() {
      this.tone(180, 740, 0.28, 'sine', 0.05);
    },
  };

  // =========================================================================
  // DOM References
  // =========================================================================
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  const dom = {
    hud: document.getElementById('hud'),
    barShield: document.getElementById('bar-shield'),
    valShield: document.getElementById('val-shield'),
    barHull: document.getElementById('bar-hull'),
    valHull: document.getElementById('val-hull'),
    barBoost: document.getElementById('bar-boost'),
    valBoost: document.getElementById('val-boost'),
    valCredits: document.getElementById('val-credits'),
    valCargo: document.getElementById('val-cargo'),
    valCargoWorth: document.getElementById('val-cargo-worth'),
    valMissiles: document.getElementById('val-missiles'),
    waveStatus: document.getElementById('wave-status'),
    bossBarWrap: document.getElementById('boss-bar-wrap'),
    bossName: document.getElementById('boss-name'),
    bossShield: document.getElementById('boss-shield'),
    bossHull: document.getElementById('boss-hull'),
    boundaryWarn: document.getElementById('boundary-warn'),
    btnMouseAim: document.getElementById('btn-mouse-aim'),
    btnSound: document.getElementById('btn-sound'),
    btnPause: document.getElementById('btn-pause'),
    commsToast: document.getElementById('comms-toast'),
    dockPrompt: document.getElementById('dock-prompt'),
    overlayTitle: document.getElementById('overlay-title'),
    btnStart: document.getElementById('btn-start'),
    overlayHangar: document.getElementById('overlay-hangar'),
    hangarCredits: document.getElementById('hangar-credits'),
    hangarCargoMsg: document.getElementById('hangar-cargo-msg'),
    btnRepair: document.getElementById('btn-repair'),
    btnRefillMissiles: document.getElementById('btn-refill-missiles'),
    hangarUpgrades: document.getElementById('hangar-upgrades'),
    btnUndock: document.getElementById('btn-undock'),
    overlayPause: document.getElementById('overlay-pause'),
    btnResume: document.getElementById('btn-resume'),
    btnRestartPause: document.getElementById('btn-restart-pause'),
    overlayEnd: document.getElementById('overlay-end'),
    endTitle: document.getElementById('end-title'),
    endSubtitle: document.getElementById('end-subtitle'),
    endStats: document.getElementById('end-stats'),
    btnEndless: document.getElementById('btn-endless'),
    btnRestart: document.getElementById('btn-restart'),
  };

  // =========================================================================
  // Math & Utility Helpers
  // =========================================================================
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function randInt(min, max) {
    return Math.floor(rand(min, max + 1));
  }

  function dist(ax, ay, bx, by) {
    return Math.hypot(bx - ax, by - ay);
  }

  function angleNorm(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function turnToward(current, target, maxStep) {
    const diff = angleNorm(target - current);
    if (Math.abs(diff) <= maxStep) return target;
    return angleNorm(current + Math.sign(diff) * maxStep);
  }

  function computeLeadPoint(sx, sy, target, projSpeed) {
    const dx = target.x - sx;
    const dy = target.y - sy;
    const t = clamp(Math.hypot(dx, dy) / Math.max(120, projSpeed), 0, 1.3);
    return {
      x: target.x + (target.vx || 0) * t * 0.85,
      y: target.y + (target.vy || 0) * t * 0.85,
    };
  }

  // =========================================================================
  // Game State & Background Scenery
  // =========================================================================
  const keys = new Set();
  const mouse = { x: 0, y: 0, left: false, right: false };
  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  const bgStars = [];
  const bgNebulae = [];

  function initBackground() {
    bgStars.length = 0;
    bgNebulae.length = 0;
    const layers = [
      { count: 140, parallax: 0.14, sizeMin: 0.7, sizeMax: 1.3, alpha: 0.45 },
      { count: 100, parallax: 0.32, sizeMin: 1.0, sizeMax: 1.9, alpha: 0.7 },
      { count: 60, parallax: 0.58, sizeMin: 1.4, sizeMax: 2.4, alpha: 0.92 },
    ];
    const tints = ['#ffffff', '#cde9ff', '#ffe8c2', '#a8f0ff'];
    layers.forEach(function (layer) {
      for (let i = 0; i < layer.count; i++) {
        bgStars.push({
          x: rand(-1400, 1400),
          y: rand(-1400, 1400),
          r: rand(layer.sizeMin, layer.sizeMax),
          parallax: layer.parallax,
          alpha: layer.alpha * rand(0.6, 1),
          twinkle: rand(0, Math.PI * 2),
          color: tints[i % tints.length],
        });
      }
    });

    bgNebulae.push(
      { x: -420, y: -260, r: 520, color: 'rgba(32, 118, 220, 0.13)' },
      { x: 520, y: 310, r: 460, color: 'rgba(138, 60, 210, 0.11)' },
      { x: -160, y: 520, r: 420, color: 'rgba(24, 175, 165, 0.10)' }
    );
  }

  let state = null;

  function createFreshState() {
    return {
      mode: 'title', // 'title' | 'playing' | 'hangar' | 'paused' | 'victory' | 'gameover'
      time: 0,
      mouseAim: false,
      stationAngle: 0,
      stationTurretTimer: 0,
      camera: { x: 0, y: 120, shake: 0 },
      wave: 1,
      waveState: 'breather', // 'spawning' | 'combat' | 'breather'
      waveTimer: 2.2,
      endless: false,
      stats: {
        kills: 0,
        mined: 0,
        creditsEarned: 0,
      },
      player: {
        x: 0,
        y: 210,
        vx: 0,
        vy: 0,
        angle: -Math.PI / 2,
        radius: 15,
        hull: 100,
        maxHull: 100,
        shield: 80,
        maxShield: 80,
        shieldRegen: 11,
        shieldDelay: 0,
        boost: 100,
        maxBoost: 100,
        boosting: false,
        fireCd: 0,
        missileCd: 0,
        missiles: 4,
        maxMissiles: 4,
        credits: 80,
        cargo: [],
        cargoMax: 14,
        upgrades: {
          weapons: 0,
          shields: 0,
          hull: 0,
          thrusters: 0,
        },
        targetId: null,
        invuln: 0,
        shieldFlash: 0,
      },
      enemies: [],
      nextEnemyId: 1,
      asteroids: [],
      loot: [],
      projectiles: [],
      particles: [],
      shockwaves: [],
      floatTexts: [],
      commsTimer: 0,
    };
  }

  // =========================================================================
  // Player Stat Sync & Cargo Helpers
  // =========================================================================
  function syncPlayerStats(adjustCurrentHull) {
    const p = state.player;
    const u = p.upgrades;
    const oldMaxHull = p.maxHull;
    p.maxShield = UPGRADES.shields.max[u.shields];
    p.shieldRegen = UPGRADES.shields.regen[u.shields];
    p.maxHull = UPGRADES.hull.max[u.hull];
    p.maxBoost = UPGRADES.thrusters.boostMax[u.thrusters];
    p.maxMissiles = UPGRADES.thrusters.missilesMax[u.thrusters];
    p.cargoMax = UPGRADES.thrusters.cargoMax[u.thrusters];

    if (adjustCurrentHull && p.maxHull > oldMaxHull) {
      p.hull = Math.min(p.maxHull, p.hull + (p.maxHull - oldMaxHull));
    }
    p.hull = clamp(p.hull, 0, p.maxHull);
    p.shield = clamp(p.shield, 0, p.maxShield);
    p.boost = clamp(p.boost, 0, p.maxBoost);
    p.missiles = clamp(p.missiles, 0, p.maxMissiles);
  }

  function getCargoValue() {
    let total = 0;
    for (let i = 0; i < state.player.cargo.length; i++) {
      const ore = ORES[state.player.cargo[i]];
      if (ore) total += ore.value;
    }
    return total;
  }

  function showComms(sender, message, duration) {
    dom.commsToast.innerHTML =
      '<div class="comms-sender">' + sender + '</div>' +
      '<div>' + message + '</div>';
    dom.commsToast.classList.remove('hidden');
    state.commsTimer = duration || 4.2;
  }

  function addFloatText(x, y, text, color) {
    state.floatTexts.push({
      x: x,
      y: y,
      vy: -36,
      text: text,
      color: color || '#ffffff',
      life: 1.15,
      maxLife: 1.15,
    });
  }

  // =========================================================================
  // Spawning: Asteroids, Loot, Waves
  // =========================================================================
  function createAsteroid(x, y, tier) {
    const chosenTier = tier || (Math.random() < 0.16 ? 'crystal' : Math.random() < 0.48 ? 'gold' : 'iron');
    const radius = chosenTier === 'crystal' ? rand(26, 36) : chosenTier === 'gold' ? rand(28, 40) : rand(30, 46);
    const hp = chosenTier === 'crystal' ? 70 : chosenTier === 'gold' ? 54 : 42;
    const vertexCount = randInt(8, 11);
    const verts = [];
    for (let i = 0; i < vertexCount; i++) {
      const a = (i / vertexCount) * Math.PI * 2;
      const r = radius * rand(0.76, 1.14);
      verts.push({ a: a, r: r });
    }
    return {
      x: x,
      y: y,
      vx: rand(-14, 14),
      vy: rand(-14, 14),
      angle: rand(0, Math.PI * 2),
      rotSpeed: rand(-0.45, 0.45),
      radius: radius,
      tier: chosenTier,
      hp: hp,
      maxHp: hp,
      verts: verts,
      flash: 0,
    };
  }

  function populateAsteroids(targetCount) {
    let guard = 0;
    while (state.asteroids.length < targetCount && guard < 200) {
      guard++;
      const angle = rand(0, Math.PI * 2);
      const r = rand(360, WORLD_RADIUS - 140);
      const x = Math.cos(angle) * r;
      const y = Math.sin(angle) * r;
      let clear = true;
      for (let i = 0; i < state.asteroids.length; i++) {
        if (dist(x, y, state.asteroids[i].x, state.asteroids[i].y) < 120) {
          clear = false;
          break;
        }
      }
      if (clear) {
        state.asteroids.push(createAsteroid(x, y));
      }
    }
  }

  function spawnLoot(x, y, type, count) {
    const n = count || 1;
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(35, 95);
      state.loot.push({
        x: x + rand(-8, 8),
        y: y + rand(-8, 8),
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        type: type,
        life: 32,
        pulse: rand(0, Math.PI * 2),
      });
    }
  }

  function spawnEnemy(typeKey, x, y, waveScale) {
    const base = ENEMY_TYPES[typeKey];
    const scale = waveScale || 1;
    const enemy = {
      id: state.nextEnemyId++,
      type: typeKey,
      label: base.label,
      x: x,
      y: y,
      vx: 0,
      vy: 0,
      angle: Math.atan2(state.player.y - y, state.player.x - x),
      radius: base.radius,
      hull: Math.round(base.hull * scale),
      maxHull: Math.round(base.hull * scale),
      shield: Math.round(base.shield * scale),
      maxShield: Math.round(base.shield * scale),
      shieldDelay: 0,
      speed: base.speed,
      turn: base.turn,
      fireCd: rand(0.3, base.fireCd),
      torpedoCd: typeKey === 'warlord' ? 3.2 : 999,
      damage: Math.round(base.damage * (0.85 + 0.15 * scale)),
      projSpeed: base.projSpeed,
      bounty: Math.round(base.bounty * scale),
      color: base.color,
      accent: base.accent,
      strafeSign: Math.random() < 0.5 ? 1 : -1,
      strafeTimer: rand(1.5, 3.5),
      warpTimer: 0.7,
      shieldFlash: 0,
    };
    state.enemies.push(enemy);
    state.shockwaves.push({
      x: x,
      y: y,
      r: 8,
      maxR: typeKey === 'warlord' ? 110 : 65,
      color: '#38e8ff',
      life: 0.55,
      maxLife: 0.55,
    });
  }

  function startWave(waveNum) {
    state.wave = waveNum;
    state.waveState = 'combat';

    const p = state.player;
    const baseAngle = Math.atan2(p.y, p.x) + rand(-0.6, 0.6);
    const spawnDist = clamp(dist(p.x, p.y, 0, 0) + 520, 620, WORLD_RADIUS - 180);

    function spawnNearArc(typeKey, offsetAngle, scale) {
      const a = baseAngle + offsetAngle;
      const sx = clamp(Math.cos(a) * spawnDist, -WORLD_RADIUS + 140, WORLD_RADIUS - 140);
      const sy = clamp(Math.sin(a) * spawnDist, -WORLD_RADIUS + 140, WORLD_RADIUS - 140);
      spawnEnemy(typeKey, sx, sy, scale);
    }

    if (waveNum === 1) {
      for (let i = 0; i < 3; i++) spawnNearArc('scout', (i - 1) * 0.28, 1);
      showComms('THYNOME CONTROL', 'Hostile Raider Scouts detected on long-range radar. Engage at will.');
    } else if (waveNum === 2) {
      for (let i = 0; i < 3; i++) spawnNearArc('scout', (i - 1) * 0.25, 1.05);
      spawnNearArc('interceptor', 0.5, 1);
      showComms('THYNOME CONTROL', 'Wave 2 incoming! Watch out for shielded Vossk Interceptors.');
    } else if (waveNum === 3) {
      for (let i = 0; i < 3; i++) spawnNearArc('scout', (i - 1) * 0.24, 1.1);
      for (let i = 0; i < 2; i++) spawnNearArc('interceptor', (i === 0 ? -0.45 : 0.45), 1.05);
      showComms('THYNOME CONTROL', 'Multiple signatures jumping in. Use missiles [E] on shielded targets.');
    } else if (waveNum === 4) {
      for (let i = 0; i < 4; i++) spawnNearArc('scout', (i - 1.5) * 0.22, 1.15);
      for (let i = 0; i < 3; i++) spawnNearArc('interceptor', (i - 1) * 0.35, 1.12);
      showComms('THYNOME CONTROL', 'Heavy pirate wing inbound! Dock at station [F] if armor gets low.');
    } else if (waveNum === 5 && !state.endless) {
      spawnNearArc('warlord', 0, 1);
      spawnNearArc('interceptor', -0.35, 1);
      spawnNearArc('interceptor', 0.35, 1);
      showComms('KRAGOR VEX', 'You dare defend this scrap station? My gunship will turn your Betty into dust!', 5.2);
    } else {
      const extraScale = 1 + (waveNum - 5) * 0.16;
      const scouts = Math.min(6, 2 + Math.floor(waveNum / 2));
      const interceptors = Math.min(5, 2 + Math.floor((waveNum - 3) / 2));
      for (let i = 0; i < scouts; i++) spawnNearArc('scout', (i - scouts / 2) * 0.2, extraScale);
      for (let i = 0; i < interceptors; i++) spawnNearArc('interceptor', (i - interceptors / 2) * 0.3, extraScale);
      if (waveNum % 3 === 0) {
        spawnNearArc('warlord', 0, extraScale * 0.9);
      }
      showComms('THYNOME CONTROL', 'Endless Wave ' + waveNum + ' jumping into sector!');
    }

    SoundFX.warp();
    ensureValidTarget();
  }

  // =========================================================================
  // Targeting & Combat Actions
  // =========================================================================
  function getLockedTarget() {
    if (!state.player.targetId) return null;
    for (let i = 0; i < state.enemies.length; i++) {
      if (state.enemies[i].id === state.player.targetId) return state.enemies[i];
    }
    return null;
  }

  function ensureValidTarget() {
    if (getLockedTarget()) return;
    if (state.enemies.length === 0) {
      state.player.targetId = null;
      return;
    }
    let best = state.enemies[0];
    let bestD = dist(state.player.x, state.player.y, best.x, best.y);
    for (let i = 1; i < state.enemies.length; i++) {
      const d = dist(state.player.x, state.player.y, state.enemies[i].x, state.enemies[i].y);
      if (d < bestD) {
        best = state.enemies[i];
        bestD = d;
      }
    }
    state.player.targetId = best.id;
  }

  function cycleTarget() {
    if (state.enemies.length === 0) {
      state.player.targetId = null;
      return;
    }
    const sorted = state.enemies.slice().sort(function (a, b) {
      return dist(state.player.x, state.player.y, a.x, a.y) - dist(state.player.x, state.player.y, b.x, b.y);
    });
    const idx = sorted.findIndex(function (e) {
      return e.id === state.player.targetId;
    });
    const next = sorted[(idx + 1) % sorted.length];
    state.player.targetId = next.id;
    SoundFX.pickup();
  }

  function firePlayerLaser() {
    const p = state.player;
    const lvl = p.upgrades.weapons;
    const rate = UPGRADES.weapons.fireRate[lvl];
    const dmg = UPGRADES.weapons.damage[lvl];
    const count = UPGRADES.weapons.projectiles[lvl];
    const speed = UPGRADES.weapons.speed[lvl];

    p.fireCd = rate;
    SoundFX.laser(lvl);

    // Subtle gimbal auto-assist toward locked target lead point (max 9 deg)
    let baseAngle = p.angle;
    const locked = getLockedTarget();
    if (locked) {
      const lead = computeLeadPoint(p.x, p.y, locked, speed);
      const desired = Math.atan2(lead.y - p.y, lead.x - p.x);
      const diff = angleNorm(desired - p.angle);
      const maxGimbal = 0.157; // ~9 degrees
      if (Math.abs(diff) < 0.36) {
        baseAngle = p.angle + clamp(diff, -maxGimbal, maxGimbal);
      }
    }

    const fwdX = Math.cos(baseAngle);
    const fwdY = Math.sin(baseAngle);
    const rightX = -fwdY;
    const rightY = fwdX;

    let offsets = [0];
    let spreads = [0];
    if (count === 2) {
      offsets = [-8, 8];
      spreads = [0, 0];
    } else if (count === 3) {
      offsets = [0, -10, 10];
      spreads = [0, -0.055, 0.055];
    } else if (count === 4) {
      offsets = [-12, -5, 5, 12];
      spreads = [-0.045, 0, 0, 0.045];
    }

    const color = lvl >= 3 ? '#c77dff' : lvl === 2 ? '#3df29d' : '#38e8ff';
    for (let i = 0; i < count; i++) {
      const a = baseAngle + spreads[i];
      const sx = p.x + fwdX * 18 + rightX * offsets[i];
      const sy = p.y + fwdY * 18 + rightY * offsets[i];
      state.projectiles.push({
        owner: 'player',
        kind: 'laser',
        x: sx,
        y: sy,
        vx: Math.cos(a) * speed + p.vx * 0.22,
        vy: Math.sin(a) * speed + p.vy * 0.22,
        angle: a,
        damage: dmg,
        radius: 4,
        life: 1.05,
        color: color,
      });
    }
  }

  function firePlayerMissile() {
    const p = state.player;
    if (p.missiles <= 0 || p.missileCd > 0) return;
    p.missiles -= 1;
    p.missileCd = 0.45;
    SoundFX.missile();

    ensureValidTarget();
    const target = getLockedTarget();
    const fwdX = Math.cos(p.angle);
    const fwdY = Math.sin(p.angle);
    state.projectiles.push({
      owner: 'player',
      kind: 'missile',
      x: p.x + fwdX * 16,
      y: p.y + fwdY * 16,
      vx: fwdX * 520,
      vy: fwdY * 520,
      angle: p.angle,
      speed: 520,
      turnRate: 4.5,
      damage: 85,
      splash: 65,
      radius: 6,
      life: 2.8,
      targetId: target ? target.id : null,
      color: '#ffb84d',
    });
  }

  // =========================================================================
  // Damage, Particles & Explosions
  // =========================================================================
  function spawnParticles(x, y, color, count, speedMin, speedMax, sizeMin, sizeMax, lifeMax) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2);
      const sp = rand(speedMin, speedMax);
      const life = rand(lifeMax * 0.45, lifeMax);
      state.particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: rand(sizeMin, sizeMax),
        color: color,
        life: life,
        maxLife: life,
      });
    }
  }

  function damagePlayer(amount) {
    const p = state.player;
    if (p.invuln > 0 || state.mode !== 'playing') return;

    let remaining = amount;
    if (p.shield > 0) {
      const absorbed = Math.min(p.shield, remaining);
      p.shield -= absorbed;
      remaining -= absorbed;
      p.shieldFlash = 0.22;
      SoundFX.shieldHit();
    }
    p.shieldDelay = 3.0;

    if (remaining > 0) {
      p.hull -= remaining;
      state.camera.shake = Math.min(12, state.camera.shake + 4.5);
      SoundFX.hullHit();
      spawnParticles(p.x, p.y, '#ff6b6b', 6, 40, 140, 1.5, 3, 0.35);
    }

    if (p.hull <= 0) {
      p.hull = 0;
      SoundFX.explosion(true);
      state.shockwaves.push({
        x: p.x,
        y: p.y,
        r: 10,
        maxR: 130,
        color: '#ff4d6d',
        life: 0.7,
        maxLife: 0.7,
      });
      spawnParticles(p.x, p.y, '#ffb84d', 36, 40, 260, 2, 5, 0.9);
      endGame(false);
    }
  }

  function damageEnemy(enemy, amount, hitX, hitY) {
    let remaining = amount;
    if (enemy.shield > 0) {
      const absorbed = Math.min(enemy.shield, remaining);
      enemy.shield -= absorbed;
      remaining -= absorbed;
      enemy.shieldFlash = 0.2;
      spawnParticles(hitX, hitY, '#38e8ff', 4, 30, 110, 1.4, 2.6, 0.25);
    }
    enemy.shieldDelay = 3.5;

    if (remaining > 0) {
      enemy.hull -= remaining;
      spawnParticles(hitX, hitY, '#ffb84d', 5, 40, 140, 1.5, 3, 0.3);
    }

    if (enemy.hull <= 0) {
      destroyEnemy(enemy);
      return true;
    }
    return false;
  }

  function destroyEnemy(enemy) {
    const idx = state.enemies.indexOf(enemy);
    if (idx !== -1) state.enemies.splice(idx, 1);

    const isBoss = enemy.type === 'warlord';
    SoundFX.explosion(isBoss);
    state.camera.shake = Math.min(14, state.camera.shake + (isBoss ? 12 : 4));

    state.shockwaves.push({
      x: enemy.x,
      y: enemy.y,
      r: 8,
      maxR: isBoss ? 155 : 70,
      color: isBoss ? '#ffd166' : '#ff6b6b',
      life: isBoss ? 0.75 : 0.42,
      maxLife: isBoss ? 0.75 : 0.42,
    });
    spawnParticles(enemy.x, enemy.y, '#ffb84d', isBoss ? 48 : 20, 40, isBoss ? 290 : 190, 2, 4.8, isBoss ? 1.0 : 0.6);
    spawnParticles(enemy.x, enemy.y, enemy.color, isBoss ? 28 : 12, 30, 180, 1.8, 3.8, 0.65);

    state.player.credits += enemy.bounty;
    state.stats.creditsEarned += enemy.bounty;
    state.stats.kills += 1;
    addFloatText(enemy.x, enemy.y - 12, '+' + enemy.bounty + ' Cr', '#ffb84d');

    // Drops
    if (isBoss) {
      spawnLoot(enemy.x, enemy.y, 'crystal', 3);
      spawnLoot(enemy.x, enemy.y, 'salvage', 3);
      spawnLoot(enemy.x, enemy.y, 'repair', 1);
    } else {
      if (Math.random() < 0.72) spawnLoot(enemy.x, enemy.y, 'salvage', 1);
      if (Math.random() < 0.24) spawnLoot(enemy.x, enemy.y, 'repair', 1);
    }

    if (state.player.targetId === enemy.id) {
      state.player.targetId = null;
      ensureValidTarget();
    }

    if (isBoss && state.wave === 5 && !state.endless && state.enemies.length === 0) {
      endGame(true);
    }
  }

  function explodeMissile(proj) {
    SoundFX.explosion(false);
    state.shockwaves.push({
      x: proj.x,
      y: proj.y,
      r: 6,
      maxR: proj.splash,
      color: '#ffb84d',
      life: 0.35,
      maxLife: 0.35,
    });
    spawnParticles(proj.x, proj.y, '#ffb84d', 18, 40, 180, 2, 4.2, 0.48);

    for (let i = state.enemies.length - 1; i >= 0; i--) {
      const e = state.enemies[i];
      if (dist(proj.x, proj.y, e.x, e.y) <= proj.splash + e.radius) {
        damageEnemy(e, proj.damage, proj.x, proj.y);
      }
    }
  }

  // =========================================================================
  // Hangar, Pause, Victory / Game Over Flows
  // =========================================================================
  function openHangar() {
    state.mode = 'hangar';
    keys.clear();
    mouse.left = false;
    mouse.right = false;
    SoundFX.dock();

    const p = state.player;
    p.vx = 0;
    p.vy = 0;
    p.shield = p.maxShield;
    p.boost = p.maxBoost;

    // Auto-sell cargo
    const count = p.cargo.length;
    const earned = getCargoValue();
    if (count > 0) {
      p.credits += earned;
      state.stats.creditsEarned += earned;
      p.cargo.length = 0;
      dom.hangarCargoMsg.textContent =
        'Sold ' + count + ' cargo unit' + (count > 1 ? 's' : '') + ' for +' + earned + ' Cr! Shields and boost recharged.';
    } else {
      dom.hangarCargoMsg.textContent =
        'Docked at Thynome Station. Shields and boost recharged to 100%.';
    }

    renderHangarUI();
    dom.overlayHangar.classList.remove('hidden');
  }

  function closeHangar() {
    if (state.mode !== 'hangar') return;
    dom.overlayHangar.classList.add('hidden');
    state.mode = 'playing';
    state.player.invuln = 1.0;
    SoundFX.dock();
  }

  function renderHangarUI() {
    const p = state.player;
    dom.hangarCredits.textContent = p.credits + ' Cr';

    const missingHull = Math.ceil(p.maxHull - p.hull);
    const repairCost = missingHull;
    dom.btnRepair.textContent =
      missingHull > 0 ? 'Repair Hull (+' + missingHull + ' HP) — ' + repairCost + ' Cr' : 'Hull Integrity 100%';
    dom.btnRepair.disabled = missingHull <= 0 || p.credits < repairCost;

    const missingMissiles = p.maxMissiles - p.missiles;
    const missileCost = missingMissiles * 20;
    dom.btnRefillMissiles.textContent =
      missingMissiles > 0 ? 'Refill Missiles (+' + missingMissiles + ') — ' + missileCost + ' Cr' : 'Missiles Full (' + p.missiles + '/' + p.maxMissiles + ')';
    dom.btnRefillMissiles.disabled = missingMissiles <= 0 || p.credits < missileCost;

    dom.hangarUpgrades.innerHTML = '';
    const keysOrder = ['weapons', 'shields', 'hull', 'thrusters'];
    keysOrder.forEach(function (key) {
      const cfg = UPGRADES[key];
      const lvl = p.upgrades[key];
      const isMax = lvl >= cfg.costs.length - 1;
      const nextCost = isMax ? 0 : cfg.costs[lvl + 1];

      const card = document.createElement('div');
      card.className = 'upgrade-card';

      let pipsHtml = '';
      for (let i = 0; i < 4; i++) {
        pipsHtml += '<div class="upg-pip' + (i <= lvl ? ' filled' : '') + '"></div>';
      }

      const nextSpec = isMax ? 'Maximum Tier Installed' : 'Next: ' + cfg.names[lvl + 1];
      card.innerHTML =
        '<div>' +
          '<div class="upg-head">' +
            '<span class="upg-name">' + cfg.name + '</span>' +
            '<span class="upg-lvl">LV ' + (lvl + 1) + '/4</span>' +
          '</div>' +
          '<div class="upg-desc">' + cfg.names[lvl] + '</div>' +
          '<div class="upg-desc">' + nextSpec + '</div>' +
        '</div>' +
        '<div class="upg-pips">' + pipsHtml + '</div>';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'upgrade-btn';
      btn.textContent = isMax ? 'MAXED OUT' : 'UPGRADE — ' + nextCost + ' Cr';
      btn.disabled = isMax || p.credits < nextCost;
      btn.addEventListener('click', function () {
        if (isMax || p.credits < nextCost) return;
        p.credits -= nextCost;
        p.upgrades[key] += 1;
        syncPlayerStats(key === 'hull');
        p.shield = p.maxShield;
        p.boost = p.maxBoost;
        SoundFX.upgrade();
        renderHangarUI();
      });

      card.appendChild(btn);
      dom.hangarUpgrades.appendChild(card);
    });
  }

  function togglePause() {
    if (state.mode === 'playing') {
      state.mode = 'paused';
      keys.clear();
      mouse.left = false;
      mouse.right = false;
      dom.overlayPause.classList.remove('hidden');
    } else if (state.mode === 'paused') {
      dom.overlayPause.classList.add('hidden');
      state.mode = 'playing';
    }
  }

  function endGame(victory) {
    state.mode = victory ? 'victory' : 'gameover';
    keys.clear();
    mouse.left = false;
    mouse.right = false;
    dom.bossBarWrap.classList.add('hidden');

    dom.endTitle.textContent = victory ? 'SECTOR SECURED' : 'SHIP DESTROYED';
    dom.endTitle.style.color = victory ? '#3df29d' : '#ff4d6d';
    dom.endSubtitle.textContent = victory
      ? 'You defeated Pirate Warlord Kragor Vex and saved Thynome Station!'
      : 'Your Betty Mk-II was lost in the Thynome sector.';

    dom.endStats.innerHTML =
      '<div><div class="end-stat-label">WAVE REACHED</div><div class="end-stat-val">' + state.wave + '</div></div>' +
      '<div><div class="end-stat-label">PIRATES DESTROYED</div><div class="end-stat-val">' + state.stats.kills + '</div></div>' +
      '<div><div class="end-stat-label">ASTEROIDS MINED</div><div class="end-stat-val">' + state.stats.mined + '</div></div>' +
      '<div><div class="end-stat-label">TOTAL CREDITS EARNED</div><div class="end-stat-val">' + state.stats.creditsEarned + ' Cr</div></div>';

    if (victory) {
      dom.btnEndless.classList.remove('hidden');
    } else {
      dom.btnEndless.classList.add('hidden');
    }
    dom.overlayEnd.classList.remove('hidden');
  }

  function startNewGame() {
    state = createFreshState();
    syncPlayerStats(false);
    populateAsteroids(24);
    state.mode = 'playing';

    dom.overlayTitle.classList.add('hidden');
    dom.overlayHangar.classList.add('hidden');
    dom.overlayPause.classList.add('hidden');
    dom.overlayEnd.classList.add('hidden');
    dom.hud.classList.remove('hidden');

    updateButtonLabels();
    showComms('THYNOME CONTROL', 'Betty Mk-II cleared for launch. Mine asteroids or engage incoming pirates!', 4.8);
  }

  function continueEndless() {
    dom.overlayEnd.classList.add('hidden');
    state.endless = true;
    state.mode = 'playing';
    state.waveState = 'breather';
    state.waveTimer = 5.0;
    state.player.shield = state.player.maxShield;
    state.player.hull = Math.max(state.player.hull, Math.round(state.player.maxHull * 0.5));
    showComms('THYNOME CONTROL', 'Endless Patrol active! Next wave arrives in 5 seconds.');
  }

  function updateButtonLabels() {
    dom.btnMouseAim.textContent = '[M] Mouse Aim: ' + (state.mouseAim ? 'ON' : 'OFF');
    dom.btnMouseAim.classList.toggle('active', state.mouseAim);
    dom.btnSound.textContent = '[N] Audio: ' + (SoundFX.muted ? 'OFF' : 'ON');
    dom.btnSound.classList.toggle('active', !SoundFX.muted);
  }

  // =========================================================================
  // Simulation Update
  // =========================================================================
  function updatePlaying(dt) {
    const p = state.player;
    state.time += dt;
    state.stationAngle += dt * 0.16;
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    if (p.shieldFlash > 0) p.shieldFlash = Math.max(0, p.shieldFlash - dt);
    if (p.fireCd > 0) p.fireCd = Math.max(0, p.fireCd - dt);
    if (p.missileCd > 0) p.missileCd = Math.max(0, p.missileCd - dt);

    if (state.commsTimer > 0) {
      state.commsTimer -= dt;
      if (state.commsTimer <= 0) {
        dom.commsToast.classList.add('hidden');
      }
    }

    // Player movement & steering
    const thrSpec = UPGRADES.thrusters;
    const thrLvl = p.upgrades.thrusters;
    const maxSpeed = thrSpec.speed[thrLvl];
    const turnSpeed = thrSpec.turn[thrLvl];

    const thrustUp = keys.has('KeyW') || keys.has('ArrowUp');
    const thrustDown = keys.has('KeyS') || keys.has('ArrowDown');
    const turnLeft = keys.has('KeyA') || keys.has('ArrowLeft');
    const turnRight = keys.has('KeyD') || keys.has('ArrowRight');
    const wantBoost = (keys.has('ShiftLeft') || keys.has('ShiftRight')) && p.boost > 4;

    if (wantBoost && (thrustUp || state.mouseAim)) {
      p.boosting = true;
      p.boost = Math.max(0, p.boost - 34 * dt);
    } else {
      p.boosting = false;
      p.boost = Math.min(p.maxBoost, p.boost + 18 * dt);
    }

    const boostMult = p.boosting ? 1.65 : 1.0;
    const accel = maxSpeed * 2.55 * boostMult;

    if (state.mouseAim) {
      const worldMouseX = state.camera.x + (mouse.x - viewW * 0.5);
      const worldMouseY = state.camera.y + (mouse.y - viewH * 0.5);
      const targetAngle = Math.atan2(worldMouseY - p.y, worldMouseX - p.x);
      p.angle = turnToward(p.angle, targetAngle, turnSpeed * 2.1 * dt);

      const fwdX = Math.cos(p.angle);
      const fwdY = Math.sin(p.angle);
      const rightX = -fwdY;
      const rightY = fwdX;
      if (thrustUp) {
        p.vx += fwdX * accel * dt;
        p.vy += fwdY * accel * dt;
      } else if (thrustDown) {
        p.vx -= fwdX * accel * 0.55 * dt;
        p.vy -= fwdY * accel * 0.55 * dt;
      }
      if (turnLeft) {
        p.vx -= rightX * accel * 0.65 * dt;
        p.vy -= rightY * accel * 0.65 * dt;
      }
      if (turnRight) {
        p.vx += rightX * accel * 0.65 * dt;
        p.vy += rightY * accel * 0.65 * dt;
      }
    } else {
      if (turnLeft) p.angle = angleNorm(p.angle - turnSpeed * dt);
      if (turnRight) p.angle = angleNorm(p.angle + turnSpeed * dt);
      const fwdX = Math.cos(p.angle);
      const fwdY = Math.sin(p.angle);
      if (thrustUp) {
        p.vx += fwdX * accel * dt;
        p.vy += fwdY * accel * dt;
      } else if (thrustDown) {
        p.vx -= fwdX * accel * 0.55 * dt;
        p.vy -= fwdY * accel * 0.55 * dt;
      }
    }

    // Smooth space drag & speed cap
    const damping = Math.exp(-1.75 * dt);
    p.vx *= damping;
    p.vy *= damping;
    const speedCap = maxSpeed * boostMult;
    const curSpeed = Math.hypot(p.vx, p.vy);
    if (curSpeed > speedCap) {
      p.vx = (p.vx / curSpeed) * speedCap;
      p.vy = (p.vy / curSpeed) * speedCap;
    }

    p.x += p.vx * dt;
    p.y += p.vy * dt;

    // Thruster exhaust particles
    if (thrustUp || p.boosting) {
      const backX = p.x - Math.cos(p.angle) * 14;
      const backY = p.y - Math.sin(p.angle) * 14;
      state.particles.push({
        x: backX + rand(-2, 2),
        y: backY + rand(-2, 2),
        vx: -Math.cos(p.angle) * rand(80, 150) + p.vx * 0.25,
        vy: -Math.sin(p.angle) * rand(80, 150) + p.vy * 0.25,
        r: p.boosting ? rand(2.5, 4.2) : rand(1.6, 2.8),
        color: p.boosting ? '#ffb84d' : '#38e8ff',
        life: p.boosting ? 0.28 : 0.18,
        maxLife: p.boosting ? 0.28 : 0.18,
      });
    }

    // World boundary soft pushback
    const playerFromOrigin = Math.hypot(p.x, p.y);
    if (playerFromOrigin > WORLD_RADIUS) {
      const nx = p.x / playerFromOrigin;
      const ny = p.y / playerFromOrigin;
      p.x = nx * WORLD_RADIUS;
      p.y = ny * WORLD_RADIUS;
      p.vx -= nx * 160 * dt;
      p.vy -= ny * 160 * dt;
    }
    dom.boundaryWarn.classList.toggle('hidden', playerFromOrigin < WORLD_RADIUS - 180);

    // Shield regeneration
    if (p.shieldDelay > 0) {
      p.shieldDelay -= dt;
    } else if (p.shield < p.maxShield) {
      p.shield = Math.min(p.maxShield, p.shield + p.shieldRegen * dt);
    }

    // Weapons firing
    const wantLaser = keys.has('Space') || mouse.left;
    if (wantLaser && p.fireCd <= 0) {
      firePlayerLaser();
    }
    if ((keys.has('KeyE') || mouse.right) && p.missileCd <= 0) {
      firePlayerMissile();
    }

    // Station Defense Turret
    state.stationTurretTimer -= dt;
    if (state.stationTurretTimer <= 0 && state.enemies.length > 0) {
      let nearest = null;
      let nearestD = STATION.turretRange;
      for (let i = 0; i < state.enemies.length; i++) {
        const d = dist(0, 0, state.enemies[i].x, state.enemies[i].y);
        if (d < nearestD) {
          nearestD = d;
          nearest = state.enemies[i];
        }
      }
      if (nearest) {
        state.stationTurretTimer = STATION.turretCooldown;
        const lead = computeLeadPoint(0, 0, nearest, 720);
        const a = Math.atan2(lead.y, lead.x);
        state.projectiles.push({
          owner: 'station',
          kind: 'laser',
          x: Math.cos(a) * 52,
          y: Math.sin(a) * 52,
          vx: Math.cos(a) * 720,
          vy: Math.sin(a) * 720,
          angle: a,
          damage: STATION.turretDamage,
          radius: 4.5,
          life: 0.85,
          color: '#3df29d',
        });
      }
    }

    // Asteroids update & collision
    for (let i = 0; i < state.asteroids.length; i++) {
      const ast = state.asteroids[i];
      ast.x += ast.vx * dt;
      ast.y += ast.vy * dt;
      ast.angle += ast.rotSpeed * dt;
      if (ast.flash > 0) ast.flash = Math.max(0, ast.flash - dt);

      const dOrigin = Math.hypot(ast.x, ast.y);
      if (dOrigin < STATION.dockRadius + 90) {
        const nx = ast.x / Math.max(1, dOrigin);
        const ny = ast.y / Math.max(1, dOrigin);
        ast.vx += nx * 35 * dt;
        ast.vy += ny * 35 * dt;
      } else if (dOrigin > WORLD_RADIUS - 80) {
        const nx = ast.x / dOrigin;
        const ny = ast.y / dOrigin;
        ast.vx -= nx * 35 * dt;
        ast.vy -= ny * 35 * dt;
      }

      // Player bounce off asteroid
      const dp = dist(p.x, p.y, ast.x, ast.y);
      const minSep = p.radius + ast.radius * 0.88;
      if (dp < minSep && dp > 0.001) {
        const nx = (p.x - ast.x) / dp;
        const ny = (p.y - ast.y) / dp;
        p.x = ast.x + nx * minSep;
        p.y = ast.y + ny * minSep;
        p.vx += nx * 130;
        p.vy += ny * 130;
        damagePlayer(8);
      }
    }

    // Replenish asteroids slowly if sparse
    if (state.asteroids.length < 16 && Math.random() < dt * 0.8) {
      const a = rand(0, Math.PI * 2);
      const r = WORLD_RADIUS - 220;
      state.asteroids.push(createAsteroid(Math.cos(a) * r, Math.sin(a) * r));
    }

    // Update Enemies
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      if (e.warpTimer > 0) e.warpTimer = Math.max(0, e.warpTimer - dt);
      if (e.shieldFlash > 0) e.shieldFlash = Math.max(0, e.shieldFlash - dt);

      if (e.shieldDelay > 0) {
        e.shieldDelay -= dt;
      } else if (e.shield < e.maxShield) {
        const regen = e.type === 'warlord' ? 14 : 6;
        e.shield = Math.min(e.maxShield, e.shield + regen * dt);
      }

      e.strafeTimer -= dt;
      if (e.strafeTimer <= 0) {
        e.strafeSign *= -1;
        e.strafeTimer = rand(1.8, 3.8);
      }

      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const dToPlayer = Math.hypot(dx, dy);
      const angleToPlayer = Math.atan2(dy, dx);

      let desiredAngle = angleToPlayer;
      const preferredDist = e.type === 'warlord' ? 270 : e.type === 'interceptor' ? 210 : 170;
      if (dToPlayer < preferredDist) {
        desiredAngle = angleToPlayer + e.strafeSign * 1.25;
      } else if (dToPlayer < preferredDist + 110) {
        desiredAngle = angleToPlayer + e.strafeSign * 0.55;
      }

      // Avoid station core
      const dStation = Math.hypot(e.x, e.y);
      if (dStation < STATION.dockRadius + 40) {
        desiredAngle = Math.atan2(e.y, e.x);
      }

      e.angle = turnToward(e.angle, desiredAngle, e.turn * dt);
      const thr = e.warpTimer > 0 ? 0.35 : 1.0;
      e.vx += Math.cos(e.angle) * e.speed * 2.1 * thr * dt;
      e.vy += Math.sin(e.angle) * e.speed * 2.1 * thr * dt;

      // Gentle separation from other enemies
      for (let j = 0; j < state.enemies.length; j++) {
        if (i === j) continue;
        const other = state.enemies[j];
        const sep = dist(e.x, e.y, other.x, other.y);
        const targetSep = e.radius + other.radius + 26;
        if (sep < targetSep && sep > 0.1) {
          e.vx += ((e.x - other.x) / sep) * 180 * dt;
          e.vy += ((e.y - other.y) / sep) * 180 * dt;
        }
      }

      const eDamp = Math.exp(-1.9 * dt);
      e.vx *= eDamp;
      e.vy *= eDamp;
      const eSpd = Math.hypot(e.vx, e.vy);
      if (eSpd > e.speed) {
        e.vx = (e.vx / eSpd) * e.speed;
        e.vy = (e.vy / eSpd) * e.speed;
      }
      e.x += e.vx * dt;
      e.y += e.vy * dt;

      // Enemy Weapons
      e.fireCd -= dt;
      if (e.warpTimer <= 0 && e.fireCd <= 0 && dToPlayer < 650) {
        const lead = computeLeadPoint(e.x, e.y, p, e.projSpeed);
        const aimAngle = Math.atan2(lead.y - e.y, lead.x - e.x);
        if (Math.abs(angleNorm(aimAngle - e.angle)) < 0.72) {
          e.fireCd = ENEMY_TYPES[e.type].fireCd * rand(0.88, 1.18);
          if (e.type === 'warlord') {
            for (let k = -1; k <= 1; k++) {
              const a = aimAngle + k * 0.14;
              state.projectiles.push({
                owner: 'enemy',
                kind: 'laser',
                x: e.x + Math.cos(a) * 26,
                y: e.y + Math.sin(a) * 26,
                vx: Math.cos(a) * e.projSpeed,
                vy: Math.sin(a) * e.projSpeed,
                angle: a,
                damage: e.damage,
                radius: 4.5,
                life: 1.4,
                color: '#ff4d6d',
              });
            }
          } else {
            const barrels = e.type === 'interceptor' ? [-7, 7] : [0];
            const rx = -Math.sin(aimAngle);
            const ry = Math.cos(aimAngle);
            for (let b = 0; b < barrels.length; b++) {
              state.projectiles.push({
                owner: 'enemy',
                kind: 'laser',
                x: e.x + Math.cos(aimAngle) * 16 + rx * barrels[b],
                y: e.y + Math.sin(aimAngle) * 16 + ry * barrels[b],
                vx: Math.cos(aimAngle) * e.projSpeed,
                vy: Math.sin(aimAngle) * e.projSpeed,
                angle: aimAngle,
                damage: e.damage,
                radius: 4,
                life: 1.3,
                color: e.type === 'interceptor' ? '#ff4d6d' : '#ff8c42',
              });
            }
          }
        }
      }

      // Warlord Torpedo
      if (e.type === 'warlord') {
        e.torpedoCd -= dt;
        if (e.torpedoCd <= 0 && dToPlayer < 760) {
          e.torpedoCd = 4.0;
          const a = Math.atan2(dy, dx);
          state.projectiles.push({
            owner: 'enemy',
            kind: 'torpedo',
            x: e.x + Math.cos(a) * 28,
            y: e.y + Math.sin(a) * 28,
            vx: Math.cos(a) * 320,
            vy: Math.sin(a) * 320,
            angle: a,
            speed: 320,
            turnRate: 1.75,
            damage: 28,
            radius: 7,
            life: 3.4,
            color: '#ff2a5f',
          });
        }
      }
    }

    // Update Projectiles
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const pr = state.projectiles[i];
      pr.life -= dt;
      if (pr.life <= 0) {
        if (pr.kind === 'missile') explodeMissile(pr);
        state.projectiles.splice(i, 1);
        continue;
      }

      if (pr.kind === 'missile') {
        let tgt = null;
        for (let j = 0; j < state.enemies.length; j++) {
          if (state.enemies[j].id === pr.targetId) {
            tgt = state.enemies[j];
            break;
          }
        }
        if (!tgt && state.enemies.length > 0) {
          tgt = state.enemies[0];
          pr.targetId = tgt.id;
        }
        if (tgt) {
          const desired = Math.atan2(tgt.y - pr.y, tgt.x - pr.x);
          pr.angle = turnToward(pr.angle, desired, pr.turnRate * dt);
          pr.vx = Math.cos(pr.angle) * pr.speed;
          pr.vy = Math.sin(pr.angle) * pr.speed;
        }
        state.particles.push({
          x: pr.x,
          y: pr.y,
          vx: rand(-20, 20),
          vy: rand(-20, 20),
          r: 2.3,
          color: '#ffb84d',
          life: 0.22,
          maxLife: 0.22,
        });
      } else if (pr.kind === 'torpedo') {
        const desired = Math.atan2(p.y - pr.y, p.x - pr.x);
        pr.angle = turnToward(pr.angle, desired, pr.turnRate * dt);
        pr.vx = Math.cos(pr.angle) * pr.speed;
        pr.vy = Math.sin(pr.angle) * pr.speed;
        state.particles.push({
          x: pr.x,
          y: pr.y,
          vx: rand(-15, 15),
          vy: rand(-15, 15),
          r: 2.5,
          color: '#ff4d6d',
          life: 0.25,
          maxLife: 0.25,
        });
      }

      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      let consumed = false;
      if (pr.owner === 'player' || pr.owner === 'station') {
        for (let j = state.enemies.length - 1; j >= 0; j--) {
          const e = state.enemies[j];
          if (dist(pr.x, pr.y, e.x, e.y) <= e.radius + pr.radius) {
            if (pr.kind === 'missile') {
              explodeMissile(pr);
            } else {
              damageEnemy(e, pr.damage, pr.x, pr.y);
            }
            consumed = true;
            break;
          }
        }
        if (!consumed && pr.owner === 'player') {
          for (let j = state.asteroids.length - 1; j >= 0; j--) {
            const ast = state.asteroids[j];
            if (dist(pr.x, pr.y, ast.x, ast.y) <= ast.radius * 0.92 + pr.radius) {
              ast.hp -= pr.damage;
              ast.flash = 0.12;
              spawnParticles(pr.x, pr.y, ORES[ast.tier].color, 5, 30, 120, 1.4, 2.8, 0.28);
              if (ast.hp <= 0) {
                SoundFX.explosion(false);
                spawnParticles(ast.x, ast.y, ORES[ast.tier].color, 18, 40, 170, 2, 4.2, 0.5);
                spawnLoot(ast.x, ast.y, ast.tier, ast.tier === 'crystal' ? 2 : randInt(2, 3));
                state.asteroids.splice(j, 1);
                state.stats.mined += 1;
              }
              consumed = true;
              break;
            }
          }
        }
      } else if (pr.owner === 'enemy') {
        if (dist(pr.x, pr.y, p.x, p.y) <= p.radius + pr.radius) {
          damagePlayer(pr.damage);
          consumed = true;
        }
      }

      if (consumed) {
        state.projectiles.splice(i, 1);
      }
    }

    // Tractor Beam & Loot
    for (let i = state.loot.length - 1; i >= 0; i--) {
      const l = state.loot[i];
      l.life -= dt;
      l.pulse += dt * 4;
      if (l.life <= 0) {
        state.loot.splice(i, 1);
        continue;
      }

      const d = dist(p.x, p.y, l.x, l.y);
      const canCarry = l.type === 'repair' || p.cargo.length < p.cargoMax;
      if (d < 145 && canCarry) {
        const pull = 360 + (145 - d) * 2.2;
        const a = Math.atan2(p.y - l.y, p.x - l.x);
        l.vx = Math.cos(a) * pull;
        l.vy = Math.sin(a) * pull;
      } else {
        l.vx *= Math.exp(-2.2 * dt);
        l.vy *= Math.exp(-2.2 * dt);
      }

      l.x += l.vx * dt;
      l.y += l.vy * dt;

      if (d < p.radius + 14 && canCarry) {
        SoundFX.pickup();
        if (l.type === 'repair') {
          const heal = Math.min(30, p.maxHull - p.hull);
          p.hull = Math.min(p.maxHull, p.hull + 30);
          addFloatText(p.x, p.y - 16, heal > 0 ? '+' + Math.round(heal) + ' HULL' : 'HULL FULL', '#3df29d');
        } else {
          p.cargo.push(l.type);
          addFloatText(p.x, p.y - 16, '+1 ' + ORES[l.type].label, ORES[l.type].glow);
        }
        state.loot.splice(i, 1);
      }
    }

    // Particles, Shockwaves, FloatText
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        state.particles.splice(i, 1);
      } else {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
      }
    }
    for (let i = state.shockwaves.length - 1; i >= 0; i--) {
      const sw = state.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        state.shockwaves.splice(i, 1);
      } else {
        const t = 1 - sw.life / sw.maxLife;
        sw.r = Math.max(0.5, sw.maxR * t);
      }
    }
    for (let i = state.floatTexts.length - 1; i >= 0; i--) {
      const ft = state.floatTexts[i];
      ft.life -= dt;
      if (ft.life <= 0) {
        state.floatTexts.splice(i, 1);
      } else {
        ft.y += ft.vy * dt;
      }
    }

    // Wave progression
    if (state.waveState === 'combat' && state.enemies.length === 0) {
      if (state.wave === 5 && !state.endless) {
        endGame(true);
        return;
      }
      state.waveState = 'breather';
      state.waveTimer = 10.0;
      const nextWave = state.wave + 1;
      showComms('THYNOME CONTROL', 'Wave cleared! Dock to trade/upgrade, or press [G] to call Wave ' + nextWave + ' early.');
    } else if (state.waveState === 'breather') {
      state.waveTimer -= dt;
      if (state.waveTimer <= 0) {
        startWave(state.wave === 1 && state.stats.kills === 0 && state.time < 6 ? 1 : state.wave + 1);
      }
    }

    // Camera follow with subtle look-ahead + shake
    const lookX = p.x + p.vx * 0.22;
    const lookY = p.y + p.vy * 0.22;
    const camLerp = 1 - Math.exp(-7.5 * dt);
    state.camera.x += (lookX - state.camera.x) * camLerp;
    state.camera.y += (lookY - state.camera.y) * camLerp;
    if (state.camera.shake > 0) {
      state.camera.shake = Math.max(0, state.camera.shake - 22 * dt);
    }

    // Dock prompt & HUD update
    const canDock = dist(p.x, p.y, STATION.x, STATION.y) <= STATION.dockRadius;
    dom.dockPrompt.classList.toggle('hidden', !canDock);
    updateHUD();
  }

  function updateHUD() {
    const p = state.player;
    dom.barShield.style.width = (p.shield / p.maxShield) * 100 + '%';
    dom.valShield.textContent = Math.ceil(p.shield) + '/' + p.maxShield;
    dom.barHull.style.width = (p.hull / p.maxHull) * 100 + '%';
    dom.valHull.textContent = Math.ceil(p.hull) + '/' + p.maxHull;
    dom.barBoost.style.width = (p.boost / p.maxBoost) * 100 + '%';
    dom.valBoost.textContent = Math.round((p.boost / p.maxBoost) * 100) + '%';

    dom.valCredits.textContent = p.credits + ' Cr';
    dom.valCargo.textContent = p.cargo.length + '/' + p.cargoMax;
    dom.valCargoWorth.textContent = '(' + getCargoValue() + ' Cr)';
    dom.valMissiles.textContent = p.missiles + '/' + p.maxMissiles;

    if (state.waveState === 'breather') {
      const nextW = state.wave === 1 && state.stats.kills === 0 && state.time < 6 ? 1 : state.wave + 1;
      dom.waveStatus.textContent = 'NEXT WAVE ' + nextW + ' IN ' + Math.ceil(Math.max(0, state.waveTimer)) + 's [G]';
    } else {
      dom.waveStatus.textContent =
        (state.endless ? 'ENDLESS WAVE ' + state.wave : 'WAVE ' + state.wave + ' / 5') +
        ' • ' + state.enemies.length + ' HOSTILE' + (state.enemies.length === 1 ? '' : 'S');
    }

    const boss = state.enemies.find(function (e) {
      return e.type === 'warlord';
    });
    if (boss) {
      dom.bossBarWrap.classList.remove('hidden');
      dom.bossName.textContent = 'PIRATE WARLORD — KRAGOR VEX';
      dom.bossShield.style.width = (boss.shield / boss.maxShield) * 100 + '%';
      dom.bossHull.style.width = (boss.hull / boss.maxHull) * 100 + '%';
    } else {
      dom.bossBarWrap.classList.add('hidden');
    }
  }

  // =========================================================================
  // Rendering
  // =========================================================================
  function render() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Space gradient
    const bgGrad = ctx.createRadialGradient(viewW * 0.5, viewH * 0.45, 40, viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.85);
    bgGrad.addColorStop(0, '#0a142d');
    bgGrad.addColorStop(0.55, '#060b1b');
    bgGrad.addColorStop(1, '#03050d');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, viewW, viewH);

    const camX = state.camera.x + (state.camera.shake > 0 ? rand(-state.camera.shake, state.camera.shake) : 0);
    const camY = state.camera.y + (state.camera.shake > 0 ? rand(-state.camera.shake, state.camera.shake) : 0);

    // Nebulae (parallax)
    for (let i = 0; i < bgNebulae.length; i++) {
      const nb = bgNebulae[i];
      const sx = viewW * 0.5 + (nb.x - camX * 0.12);
      const sy = viewH * 0.5 + (nb.y - camY * 0.12);
      const g = ctx.createRadialGradient(sx, sy, 10, sx, sy, nb.r);
      g.addColorStop(0, nb.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(sx, sy, nb.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant Ringed Planet (parallax)
    drawDistantPlanet(camX, camY);

    // Parallax Starfield
    for (let i = 0; i < bgStars.length; i++) {
      const st = bgStars[i];
      const span = 2400;
      let sx = ((st.x - camX * st.parallax) % span + span) % span - span * 0.5 + viewW * 0.5;
      let sy = ((st.y - camY * st.parallax) % span + span) % span - span * 0.5 + viewH * 0.5;
      if (sx < -4 || sx > viewW + 4 || sy < -4 || sy > viewH + 4) continue;
      const tw = 0.78 + 0.22 * Math.sin(state.time * 2.1 + st.twinkle);
      ctx.globalAlpha = st.alpha * tw;
      ctx.fillStyle = st.color;
      ctx.beginPath();
      ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // World Space Transform
    ctx.save();
    ctx.translate(viewW * 0.5 - camX, viewH * 0.5 - camY);

    // Sector boundary ring
    ctx.strokeStyle = 'rgba(255, 77, 109, 0.22)';
    ctx.lineWidth = 3;
    ctx.setLineDash([18, 16]);
    ctx.beginPath();
    ctx.arc(0, 0, WORLD_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    drawStation();
    drawAsteroids();
    drawLootAndTractor();
    drawShockwaves();
    drawProjectiles();
    drawEnemies();
    if (state.mode !== 'gameover') {
      drawPlayer();
    }
    drawParticles();
    drawTargetReticle();
    drawFloatTexts();

    ctx.restore();

    if (state.mode === 'playing' || state.mode === 'paused') {
      drawOffscreenIndicators(camX, camY);
      drawRadar();
      if (state.mouseAim && state.mode === 'playing') {
        drawMouseCrosshair();
      }
    }
  }

  function drawDistantPlanet(camX, camY) {
    const px = viewW * 0.76 - camX * 0.06;
    const py = viewH * 0.26 - camY * 0.06;
    const pr = 95;

    const grad = ctx.createRadialGradient(px - 28, py - 28, 12, px, py, pr);
    grad.addColorStop(0, '#5a8fd6');
    grad.addColorStop(0.55, '#254378');
    grad.addColorStop(1, '#091124');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();

    // Planet rings
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-0.32);
    ctx.strokeStyle = 'rgba(130, 195, 255, 0.24)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(0, 0, 168, 34, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255, 200, 140, 0.16)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 144, 28, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawStation() {
    // Docking ring
    const dPlayer = dist(state.player.x, state.player.y, 0, 0);
    const inDock = dPlayer <= STATION.dockRadius;
    ctx.save();
    ctx.strokeStyle = inDock ? 'rgba(61, 242, 157, 0.72)' : 'rgba(61, 242, 157, 0.32)';
    ctx.lineWidth = inDock ? 2.5 : 1.5;
    ctx.setLineDash([12, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, STATION.dockRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rotating outer ring
    ctx.rotate(state.stationAngle);
    ctx.strokeStyle = '#5c7ea8';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.stroke();

    // Solar / docking spokes
    for (let i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 2);
      ctx.fillStyle = '#334c70';
      ctx.fillRect(22, -7, 46, 14);
      ctx.fillStyle = '#1b5f8c';
      ctx.fillRect(66, -15, 22, 30);
      // Beacon light
      const blink = 0.55 + 0.45 * Math.sin(state.time * 4 + i);
      ctx.fillStyle = 'rgba(61, 242, 157, ' + blink + ')';
      ctx.beginPath();
      ctx.arc(88, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Station core hub
    const coreGrad = ctx.createRadialGradient(-8, -8, 4, 0, 0, 30);
    coreGrad.addColorStop(0, '#96c2eb');
    coreGrad.addColorStop(0.6, '#39557a');
    coreGrad.addColorStop(1, '#1a2b42');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 28, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Label
    ctx.font = '700 11px "SF Mono", ui-monospace, monospace';
    ctx.fillStyle = 'rgba(61, 242, 157, 0.85)';
    ctx.textAlign = 'center';
    ctx.fillText('THYNOME STATION', 0, -STATION.dockRadius - 10);
  }

  function drawAsteroids() {
    for (let i = 0; i < state.asteroids.length; i++) {
      const a = state.asteroids[i];
      const ore = ORES[a.tier];
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.angle);

      ctx.beginPath();
      for (let v = 0; v < a.verts.length; v++) {
        const pt = a.verts[v];
        const vx = Math.cos(pt.a) * pt.r;
        const vy = Math.sin(pt.a) * pt.r;
        if (v === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();

      ctx.fillStyle = a.flash > 0 ? '#6a7f9e' : '#2a3347';
      ctx.fill();
      ctx.strokeStyle = '#4e5d7a';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Mineral veins
      ctx.strokeStyle = ore.color;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-a.radius * 0.35, -a.radius * 0.2);
      ctx.lineTo(a.radius * 0.15, a.radius * 0.1);
      ctx.lineTo(a.radius * 0.32, -a.radius * 0.25);
      ctx.stroke();

      ctx.fillStyle = ore.glow;
      ctx.beginPath();
      ctx.arc(a.radius * 0.15, a.radius * 0.1, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawLootAndTractor() {
    const p = state.player;
    for (let i = 0; i < state.loot.length; i++) {
      const l = state.loot[i];
      const ore = ORES[l.type];
      const d = dist(p.x, p.y, l.x, l.y);
      const canCarry = l.type === 'repair' || p.cargo.length < p.cargoMax;

      if (d < 145 && canCarry && state.mode === 'playing') {
        ctx.strokeStyle = 'rgba(56, 232, 255, 0.42)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(l.x, l.y);
        ctx.stroke();
      }

      const r = 6 + Math.sin(l.pulse) * 1.2;
      ctx.fillStyle = ore.color;
      ctx.shadowColor = ore.glow;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(l.x, l.y, Math.max(2, r), 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(l.x - 1.5, l.y - 1.5, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawProjectiles() {
    for (let i = 0; i < state.projectiles.length; i++) {
      const pr = state.projectiles[i];
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.rotate(pr.angle);
      ctx.shadowColor = pr.color;
      ctx.shadowBlur = 10;

      if (pr.kind === 'missile' || pr.kind === 'torpedo') {
        ctx.fillStyle = pr.color;
        ctx.beginPath();
        ctx.moveTo(9, 0);
        ctx.lineTo(-6, -4);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-6, 4);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.strokeStyle = pr.color;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(8, 0);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.shadowBlur = 0;
  }

  function drawPlayer() {
    const p = state.player;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);

    // Thruster glow
    if (keys.has('KeyW') || keys.has('ArrowUp') || p.boosting) {
      const flameLen = p.boosting ? rand(22, 32) : rand(12, 18);
      ctx.fillStyle = p.boosting ? '#ffb84d' : '#38e8ff';
      ctx.beginPath();
      ctx.moveTo(-12, -5);
      ctx.lineTo(-12 - flameLen, 0);
      ctx.lineTo(-12, 5);
      ctx.closePath();
      ctx.fill();
    }

    // Betty Mk-II Corvette Hull
    ctx.fillStyle = '#d4e6ff';
    ctx.strokeStyle = '#38e8ff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-6, -13);
    ctx.lineTo(-14, -9);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-14, 9);
    ctx.lineTo(-6, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Wing stripes & cockpit
    ctx.fillStyle = '#1b4a7a';
    ctx.beginPath();
    ctx.moveTo(6, -5);
    ctx.lineTo(-6, -10);
    ctx.lineTo(-8, -4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6, 5);
    ctx.lineTo(-6, 10);
    ctx.lineTo(-8, 4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#38e8ff';
    ctx.beginPath();
    ctx.ellipse(5, 0, 6, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Shield shimmer
    if (p.shieldFlash > 0) {
      ctx.strokeStyle = 'rgba(56, 232, 255, ' + (p.shieldFlash * 3.5) + ')';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawEnemies() {
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.rotate(e.angle);

      if (e.type === 'warlord') {
        // Boss Gunship
        ctx.fillStyle = '#3d1522';
        ctx.strokeStyle = e.accent;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(34, 0);
        ctx.lineTo(8, -22);
        ctx.lineTo(-24, -26);
        ctx.lineTo(-18, -10);
        ctx.lineTo(-28, 0);
        ctx.lineTo(-18, 10);
        ctx.lineTo(-24, 26);
        ctx.lineTo(8, 22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ff4d6d';
        ctx.beginPath();
        ctx.arc(8, 0, 7, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'interceptor') {
        ctx.fillStyle = '#5c1428';
        ctx.strokeStyle = e.accent;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(20, 0);
        ctx.lineTo(-2, -14);
        ctx.lineTo(-14, -10);
        ctx.lineTo(-9, 0);
        ctx.lineTo(-14, 10);
        ctx.lineTo(-2, 14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(4, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Scout
        ctx.fillStyle = '#75231c';
        ctx.strokeStyle = e.accent;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-10, -11);
        ctx.lineTo(-6, 0);
        ctx.lineTo(-10, 11);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();

      if (e.shieldFlash > 0) {
        ctx.strokeStyle = 'rgba(56, 232, 255, ' + (e.shieldFlash * 3.5) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.radius + 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function drawTargetReticle() {
    const tgt = getLockedTarget();
    if (!tgt) return;

    const r = tgt.radius + 11;
    const b = 7;
    ctx.strokeStyle = '#ff4d6d';
    ctx.lineWidth = 2;

    // Corner brackets
    ctx.beginPath();
    ctx.moveTo(tgt.x - r, tgt.y - r + b); ctx.lineTo(tgt.x - r, tgt.y - r); ctx.lineTo(tgt.x - r + b, tgt.y - r);
    ctx.moveTo(tgt.x + r - b, tgt.y - r); ctx.lineTo(tgt.x + r, tgt.y - r); ctx.lineTo(tgt.x + r, tgt.y - r + b);
    ctx.moveTo(tgt.x - r, tgt.y + r - b); ctx.lineTo(tgt.x - r, tgt.y + r); ctx.lineTo(tgt.x - r + b, tgt.y + r);
    ctx.moveTo(tgt.x + r - b, tgt.y + r); ctx.lineTo(tgt.x + r, tgt.y + r); ctx.lineTo(tgt.x + r, tgt.y + r - b);
    ctx.stroke();

    // Micro hull/shield bars
    const bw = 36;
    const bx = tgt.x - bw * 0.5;
    const by = tgt.y - r - 11;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(bx, by, bw, 4);
    ctx.fillStyle = '#ff4d6d';
    ctx.fillRect(bx, by, bw * clamp(tgt.hull / tgt.maxHull, 0, 1), 4);
    if (tgt.maxShield > 0) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(bx, by - 5, bw, 3);
      ctx.fillStyle = '#38e8ff';
      ctx.fillRect(bx, by - 5, bw * clamp(tgt.shield / tgt.maxShield, 0, 1), 3);
    }

    // Lead-shot diamond reticle
    const projSpeed = UPGRADES.weapons.speed[state.player.upgrades.weapons];
    const lead = computeLeadPoint(state.player.x, state.player.y, tgt, projSpeed);
    ctx.strokeStyle = 'rgba(255, 184, 77, 0.72)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(tgt.x, tgt.y);
    ctx.lineTo(lead.x, lead.y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.moveTo(lead.x, lead.y - 7);
    ctx.lineTo(lead.x + 7, lead.y);
    ctx.lineTo(lead.x, lead.y + 7);
    ctx.lineTo(lead.x - 7, lead.y);
    ctx.closePath();
    ctx.stroke();
  }

  function drawParticles() {
    for (let i = 0; i < state.particles.length; i++) {
      const pt = state.particles[i];
      ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(0.4, pt.r), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawShockwaves() {
    for (let i = 0; i < state.shockwaves.length; i++) {
      const sw = state.shockwaves[i];
      ctx.globalAlpha = clamp(sw.life / sw.maxLife, 0, 1) * 0.8;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, Math.max(0.5, sw.r), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function drawFloatTexts() {
    ctx.font = '700 12px "SF Mono", ui-monospace, monospace';
    ctx.textAlign = 'center';
    for (let i = 0; i < state.floatTexts.length; i++) {
      const ft = state.floatTexts[i];
      ctx.globalAlpha = clamp(ft.life / ft.maxLife, 0, 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawOffscreenIndicators(camX, camY) {
    const pad = 34;
    function drawMarker(wx, wy, color, label) {
      const sx = viewW * 0.5 + (wx - camX);
      const sy = viewH * 0.5 + (wy - camY);
      if (sx >= 24 && sx <= viewW - 24 && sy >= 24 && sy <= viewH - 24) return;

      const a = Math.atan2(sy - viewH * 0.5, sx - viewW * 0.5);
      const mx = clamp(sx, pad, viewW - pad);
      const my = clamp(sy, pad, viewH - pad);

      ctx.save();
      ctx.translate(mx, my);
      ctx.rotate(a);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-6, -6);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-6, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      if (label) {
        ctx.font = '700 10px "SF Mono", ui-monospace, monospace';
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.fillText(label, mx, my + 17);
      }
    }

    const stDist = Math.round(dist(state.player.x, state.player.y, 0, 0));
    drawMarker(0, 0, '#3df29d', 'BASE ' + stDist + 'm');

    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      drawMarker(e.x, e.y, e.type === 'warlord' ? '#ffd166' : '#ff4d6d', e.type === 'warlord' ? 'BOSS' : '');
    }
  }

  function drawRadar() {
    const cx = viewW - 96;
    const cy = 96;
    const rad = 74;
    const range = 1400;

    ctx.save();
    ctx.fillStyle = 'rgba(7, 15, 32, 0.82)';
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.42)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner rings & crosshairs
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, rad * 0.5, 0, Math.PI * 2);
    ctx.moveTo(cx - rad, cy);
    ctx.lineTo(cx + rad, cy);
    ctx.moveTo(cx, cy - rad);
    ctx.lineTo(cx, cy + rad);
    ctx.stroke();

    const p = state.player;
    function plot(wx, wy, color, size) {
      const dx = wx - p.x;
      const dy = wy - p.y;
      const d = Math.hypot(dx, dy);
      const ratio = Math.min(1, d / range);
      const a = Math.atan2(dy, dx);
      const bx = cx + Math.cos(a) * ratio * (rad - 5);
      const by = cy + Math.sin(a) * ratio * (rad - 5);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(bx, by, size, 0, Math.PI * 2);
      ctx.fill();
    }

    for (let i = 0; i < state.asteroids.length; i++) {
      plot(state.asteroids[i].x, state.asteroids[i].y, 'rgba(160, 180, 210, 0.45)', 1.5);
    }
    for (let i = 0; i < state.loot.length; i++) {
      plot(state.loot[i].x, state.loot[i].y, '#ffb84d', 1.7);
    }
    plot(0, 0, '#3df29d', 3.5);
    for (let i = 0; i < state.enemies.length; i++) {
      const e = state.enemies[i];
      plot(e.x, e.y, e.type === 'warlord' ? '#ffd166' : '#ff4d6d', e.type === 'warlord' ? 3.8 : 2.5);
    }

    // Center player blip
    ctx.fillStyle = '#38e8ff';
    ctx.beginPath();
    ctx.arc(cx, cy, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawMouseCrosshair() {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 232, 255, 0.78)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, 10, 0, Math.PI * 2);
    ctx.moveTo(mouse.x - 15, mouse.y);
    ctx.lineTo(mouse.x - 6, mouse.y);
    ctx.moveTo(mouse.x + 6, mouse.y);
    ctx.lineTo(mouse.x + 15, mouse.y);
    ctx.moveTo(mouse.x, mouse.y - 15);
    ctx.lineTo(mouse.x, mouse.y - 6);
    ctx.moveTo(mouse.x, mouse.y + 6);
    ctx.lineTo(mouse.x, mouse.y + 15);
    ctx.stroke();
    ctx.restore();
  }

  // =========================================================================
  // Event Listeners & Loop
  // =========================================================================
  function handleResize() {
    viewW = window.innerWidth;
    viewH = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
  }

  window.addEventListener('resize', handleResize);
  window.addEventListener('blur', function () {
    keys.clear();
    mouse.left = false;
    mouse.right = false;
  });

  window.addEventListener('keydown', function (e) {
    if (e.code === 'Space' || e.code === 'Tab' || e.code.startsWith('Arrow')) {
      if (state.mode === 'playing' || state.mode === 'hangar' || state.mode === 'paused') {
        e.preventDefault();
      }
    }

    keys.add(e.code);

    if (e.repeat) return;

    if (e.code === 'KeyF') {
      if (state.mode === 'playing') {
        if (dist(state.player.x, state.player.y, STATION.x, STATION.y) <= STATION.dockRadius) {
          openHangar();
        }
      } else if (state.mode === 'hangar') {
        closeHangar();
      }
    } else if (e.code === 'Escape') {
      if (state.mode === 'hangar') {
        closeHangar();
      } else if (state.mode === 'playing' || state.mode === 'paused') {
        togglePause();
      }
    } else if (e.code === 'KeyP') {
      if (state.mode === 'playing' || state.mode === 'paused') {
        togglePause();
      }
    } else if (e.code === 'KeyM') {
      state.mouseAim = !state.mouseAim;
      updateButtonLabels();
    } else if (e.code === 'KeyN') {
      SoundFX.muted = !SoundFX.muted;
      updateButtonLabels();
    } else if ((e.code === 'KeyQ' || e.code === 'Tab') && state.mode === 'playing') {
      cycleTarget();
    } else if (e.code === 'KeyG' && state.mode === 'playing' && state.waveState === 'breather') {
      state.waveTimer = 0;
    }
  });

  window.addEventListener('keyup', function (e) {
    keys.delete(e.code);
  });

  canvas.addEventListener('mousemove', function (e) {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  });

  canvas.addEventListener('mousedown', function (e) {
    if (state.mode !== 'playing') return;
    if (e.button === 0) mouse.left = true;
    if (e.button === 2) mouse.right = true;
  });

  window.addEventListener('mouseup', function (e) {
    if (e.button === 0) mouse.left = false;
    if (e.button === 2) mouse.right = false;
  });

  canvas.addEventListener('contextmenu', function (e) {
    e.preventDefault();
  });

  // UI Button bindings
  dom.btnStart.addEventListener('click', startNewGame);
  dom.btnUndock.addEventListener('click', closeHangar);
  dom.btnPause.addEventListener('click', togglePause);
  dom.btnResume.addEventListener('click', togglePause);
  dom.btnRestartPause.addEventListener('click', startNewGame);
  dom.btnRestart.addEventListener('click', startNewGame);
  dom.btnEndless.addEventListener('click', continueEndless);

  dom.btnMouseAim.addEventListener('click', function () {
    state.mouseAim = !state.mouseAim;
    updateButtonLabels();
  });

  dom.btnSound.addEventListener('click', function () {
    SoundFX.muted = !SoundFX.muted;
    updateButtonLabels();
  });

  dom.btnRepair.addEventListener('click', function () {
    const p = state.player;
    const cost = Math.ceil(p.maxHull - p.hull);
    if (cost <= 0 || p.credits < cost) return;
    p.credits -= cost;
    p.hull = p.maxHull;
    SoundFX.upgrade();
    renderHangarUI();
  });

  dom.btnRefillMissiles.addEventListener('click', function () {
    const p = state.player;
    const missing = p.maxMissiles - p.missiles;
    const cost = missing * 20;
    if (missing <= 0 || p.credits < cost) return;
    p.credits -= cost;
    p.missiles = p.maxMissiles;
    SoundFX.upgrade();
    renderHangarUI();
  });

  // Initialize & Main Loop
  handleResize();
  initBackground();
  state = createFreshState();
  populateAsteroids(24);
  updateButtonLabels();

  let lastTime = performance.now();
  function loop(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;

    if (state.mode === 'title') {
      state.time += dt;
      state.stationAngle += dt * 0.12;
      state.camera.x = Math.cos(state.time * 0.14) * 140;
      state.camera.y = Math.sin(state.time * 0.14) * 140;
    } else if (state.mode === 'playing') {
      updatePlaying(dt);
    }

    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
