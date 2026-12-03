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
