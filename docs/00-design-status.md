# Design Status (end of session 1)

Working title: **Solar Vanguard** (placeholder). Process: concepts first -> modular architecture -> build slowly.
Owner drives design; AI asks questions, records answers, and critiques. No new code written yet.

## Where things stand
| Phase | Doc | Status |
|---|---|---|
| 1 Vision & pillars | 01-vision.md | Closed |
| 2 World | 02-world.md + World Bible | Closed (story deferred) |
| 3 Combat & flight | 03-combat-flight.md | **In progress** (Rounds 1-4 done, turning decided, elements parked) |
| 4 Code architecture | - | Not started |
| 5 Build roadmap | - | Not started |

## Decisions made
**Vision.** Freeform open-world space RPG (fight, trade, mine, bounties, explore, quests) with a
story spine, growing toward a gacha live-service game, co-op, and VR. Tone: apocalyptic but
beautiful and science-grounded (Wuthering Waves). Long-term engine: Unity. Prototype: 2D top-down,
vanilla JS (ES modules, no build), desktop browser only, localStorage saves.

**World.** Canon lives in `spacerpg_game_design_document_world_bible.md`. Planets are unreachable
backdrop; civilization lives on stations. Grand Architects are the long-reigning villains.
Story and characters are TBD (needs a writer later). Names are placeholders; third-party IP in
the Bible must be originalized before any public release. T0 is a **sandbox with no story**:
fight, mine, trade; 2-3 systems; mild death penalty (respawn, lose cargo).

**Combat (owner's design).**
- Controls: WASD move, left-click primary, E skill (cooldown), Q ultimate (energy), plus a per-ship Forte bar.
- Ships fire in the facing direction; some weapons home, some are sniper beams; melee deferred.
- Classes are **HSR-style Paths** (Harmony, Nihility, Destruction, Abundance, Preservation, Erudition, Hunt),
  not built-in weaknesses. Ships feel different through kit (skill, forte, ultimate) and structure.
- Element system decides firing type (not yet defined).
- Party of **3** ships (4 later), all in the arena, one player-controlled, rest AI. Strategic swap, 1 s cooldown.
- **All attacks are dodgeable**, never forced hits. Dodge by flying: no dodge button; richer movement
  toolkit instead (boost, brake, rolls, aerial moves; TBD).
- Aim is optional for progression: early units manual-aim, later units auto-aim, hard-hitting manual units as a balance lever.
- Fun targets: destroying ships and cargo, nice maneuvers, dodging heavy fire.

## Open questions (next session)
Round 4 questions, ready to answer:
1. Movement toolkit: which moves, what each does and when you'd use it.
2. Cost/limits on movement (meter, cooldown) so the best dodge isn't spammed.
3. Key bindings for extra moves.
4. What makes heavy enemy attacks readable (visual, sound, speed).
5. Swap presentation, and what idle party ships do on screen.

Later: Elements, Forte/skill/ultimate designs, mission archetypes, economy numbers, station walk-around,
enemy design, then architecture (data schemas, engine-agnostic sim) and the build roadmap.

## Files
- `01-vision.md`, `02-world.md`, `03-combat-flight.md`, this file
- `spacerpg_game_design_document_world_bible.md` (owner's canon, with owner comments)
- `../index.html`, `../game.js`, `../style.css` (original one-prompt prototype, untouched)

## Update (session 2)
- Ship turning decided: **A/D rotate** (GoF2 style); mouse only fires.
- Elements **parked** (owner wants to relearn physics and think about elements' mechanical role). Owner idea: Physical element incl. melee.
- Example ship drafted by AI at owner's request: `ships/01-keith.md` (Keith, Destruction, placeholder kinetic). Approved by owner (starter MC kit may be mundane; upgrades later).
- Damage model decided (blue barrier / yellow shield / red hull, toughness break, breakable parts, wipe = respawn without cargo loss).
- Example ship 02 drafted: `ships/02-carla.md` (Carla, ship "Athena", Abundance healer, free standard unit). Approved with edits.
- Enemy roster drafted: `enemies/01-first-roster.md` (bandits + Hull Leech creature, Bandit Ace elite, Brood Mother carrier). Awaiting owner review.
- Boss categories: capital (breakable parts) and ace/flagship duelists; many more boss kinds later.
- Movement toolkit (minimum) decided: Boost (Shift, meter), Brake (Ctrl, free), Side dodge (Space+A/D),
  Spin dodge (Space; shrinks hitbox ~50% for ~0.4 s), 2 shared charges. **No i-frames.** Perfect dodge = reward
  (charge refund + energy + flash). Player hitbox smaller than ship art.
- **Combat design is now complete enough to start Phase 4 (code architecture).**
- Phase 5 roadmap drafted: `05-roadmap.md` (Stage A combat arena M0-M8, Stage B sandbox M9-M14).

## Build progress
- **M0 + M1 done** (flight sandbox): skeleton (loop, seeded RNG, events, sim/render split, Node tests),
  flight with turning, thrust, boost, brake, side dodge, spin dodge (hitbox shrink), dodge charges,
  asteroids, HUD, live tuning panel. Brake moved from Ctrl to **X** (Ctrl+W closes the browser tab).
- **M1 revised after owner playtest:** 2D controls switched to twin-stick (WASD screen movement, mouse aims,
  Space+direction dash, Space spin). A/D rotation kept for the future 3D/VR version.
- **M2 done** (shooting & damage): Keith's 4-step Relic Autocannon chain (hold LMB) and Rail Lance (hold RMB, release),
  projectiles with swept hits and pierce, barrier/shield/hull layers with shield regen, Raiders (hit-and-run AI),
  respawning target dummies, player respawn, hit flashes, damage numbers, enemy bars, screen shake, synthesized sound (N toggles),
  debug: spawn Raiders, god mode. 25 tests passing.
- M2 playtest fixes: radar ring (red/green/yellow contacts), aggressive Raiders that stay close.
- **Batches A + B done** (awaiting owner playtest). A: hit-stop (35 ms kills, 25 ms shield breaks, 30 ms
  Rail Lance hits; render-side, the sim just runs no ticks), camera look-ahead (velocity x 0.24, smoothed),
  zoom 0.93 boosting / 0.88 with a boss (`"boss": true` in data), capped fast-fading shake, shots inherit
  20% (Keith) / 15% (Raider) of ship velocity, recoil on heavy slug and Rail Lance, twin slugs leave
  left/right barrels in turn, Raider bolts alternate barrels. Feel numbers: `src/data/feel.json`.
  B: Raiders circle-strafe and flip direction every 1.7-3.4 s, steer apart (separation), fly nose-first
  and turn their nose to you to attack, firing only within ~50 degrees. 40 tests passing.

## NEXT UP (handoff for a fresh session)
Reference: the owner's fun AI Studio prototype "Halcyon Drift" is in `halcyon-drift-nov-30-2026-9-14-06-pm/`
(git-ignored, read-only reference). A side-chat analysis found our movement is similar; the gap is impact feel
and enemy behaviour. Planned changes, all compatible with the deterministic sim (hit-stop/camera are render-side):

**Batch A — impact feel (no design change):** DONE
1. Hit-stop 25-55 ms on kills, shield breaks, big hits.
2. Camera look-ahead (velocity x 0.24, smoothed).
3. Dynamic zoom: 0.93 while boosting, 0.88 with a boss present.
4. Capped, fast-fading screen shake.
6. Shots inherit 15-25% of the ship's velocity.
7. Recoil on heavy shots (Rail Lance, heavy slug); alternating left/right barrels.

**Batch B — Raider AI:** DONE
8. Circle-strafe left/right, switching every 1.7-3.4 s.
9. Separation so enemies don't stack.
10. Only fire when roughly facing the player (within ~50 degrees).

**Batch C:** 5. directional shield-hit flash + kill shockwave rings; 11. telegraphed heavy shot
(aim 0.9 s, lock the last 0.28 s) with the first marksman enemy (Lancer) in M3.

Not adopted: Halcyon's overheat system and aim assist (design decisions, not feel fixes).
After A-C: continue the roadmap with **M3** (Gunboat, Lancer, drones, telegraphs, graze, perfect dodge).

Workflow reminders: owner playtests and approves each step; run `node --test`; commit after each step;
the owner pushes (`git push`). Dev server: `python3 -m http.server 8000`.
