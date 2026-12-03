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
- **Batches A + B playtest verdict [OWNER]:** "feels ok now, albeit boring" — impact feel is fixed; what's missing
  is content (enemy variety, skills, deeper combat), expected to improve with M3+. Batch C folded into M3.
- **M3 done** (awaiting owner playtest): enemy attacks, telegraphs, graze, perfect dodge.
  - **Gunboat**: slow, holds ~420 px, sidesteps, turns to face you; orange charge glow (0.55 s), then a fan of
    5 slow pellets with gaps to fly through; 40% chance of a second fan.
  - **Lancer**: sniper at ~600 px. Dashed red sight line tracks you for 0.9 s, turns solid and **locks for the
    last 0.28 s** (the sim enforces the lock, so the warning never lies), then a fast heavy lance (45 dmg).
    Moves to a new angle around you after every shot.
  - **Swarm Drone** (packs of 4-5): flies at you, then a blinking **red zone** fills for 0.6 s while it creeps
    toward you slower than your cruise speed; then it explodes (70 px). Shoot it first and there is no blast.
  - **Telegraphs** come from data (`primary.charged.telegraph`: sightLine / chargeGlow / redZone), each with a sound.
  - **Graze**: an enemy attack passing within 22 px of your hitbox without hitting gives energy (2, heavy 6,
    0.12 s cooldown). **Perfect dodge**: a dash/spin started within 0.3 s before an attack would have hit, and it
    then misses: dodge charge refunded + 12 energy + "PERFECT" flash. Numbers in `keith.json`.
  - **Energy bar** in the HUD (max 100). Nothing spends it yet; Keith's ultimate (M4) will.
  - Batch C visuals: shield hits light up the side that was hit; kills send a double shockwave ring.
  - Arena: groups rotate (Raiders; Raiders+Gunboat; Drones; Lancer+Raiders; Gunboat+Drones; 2 Lancers+Gunboat).
    Tuning panel can spawn each enemy type. 56 tests passing.
- **M3 playtest verdict [OWNER]:** "ok, still boring"; getting hit is not punishing enough, and it's way too simple.
  Owner chose a **difficulty pass only** (the survival-run idea was not taken; arena mode stays in M8):
  - Betty: hull 300 -> 180, shield 150 -> 100, shield regen 50/s after 3 s -> 20/s after 4 s.
  - Enemy damage: Raider bolt 10 -> 12, Gunboat pellet 12 -> 14, Lancer lance 45 -> 50, drone blast 28 -> 32.
  - Hull hits: red ship flash, red screen edge, red sparks, extra shake; a 40 ms freeze when one hit takes
    20+ hull (Raider bolts only shake, so bursts don't stutter). Numbers in `src/data/feel.json`.
  - Result: a player who doesn't dodge dies about twice as fast (3 Raiders: ~15 s -> ~7.5 s). 57 tests passing.
- **Difficulty pass verdict [OWNER]:** "feels better now". Go ahead with M4.
- **M4 done** (awaiting owner playtest): Keith's full kit, built on a data-driven ability system.
  - Abilities live in `keith.json -> kit` as timed lists of reusable effects (fire, fireRepeat, dash, flip,
    lockControl, invulnerable, refillDodges, state). Code: `src/sim/systems/kit.js`. Later ships = mostly data.
  - **E: Old Guard Salvo** — 4 lightly homing micro-missiles (18 dmg each), 8 s cooldown, +8 energy.
  - **Ace Rhythm (5 pips)** — +1 for a heavy slug or Rail Lance hit, +1 per missile salvo, +1 per graze (1 s cooldown).
    When full, **E = Breakaway Run**: 0.5 s strafing dash firing ahead (attacks pass through you), a flip-turn,
    then an automatic Rail Lance back the way you came. Controls are locked for ~0.8 s.
  - **Q: Analog Override** (125 energy) — 10 s: turn rate x1.5, quad autocannon, dodges refilled, forte fills 2x;
    ends with a 13-slug broadside in a forward cone. Energy: 0.05 per damage dealt + skill + graze/perfect dodge.
  - **Survivor** (passive) — once per 60 s a killing blow leaves 1 hull and 1.5 s of safety.
  - HUD: ability bar (E / forte pips / Q) at the bottom; debug button "Fill ULT + forte". 73 tests passing.
  - DECIDED [OWNER]: **keep** the brief invulnerability in Breakaway Run (0.5 s) and Survivor (1.5 s). It is
    ability-granted; dodges still have no i-frames.
- **M4 playtest verdict [OWNER]:** "not good" — it feels terrible for a human to play. Keith's kit was AI-designed;
  the owner needs **human agency over Keith's design**. Next session: **back to the documentation phase** to
  redesign Keith's kit with the owner driving. M5 (party) is on hold until then. The M4 code stays for now
  (the ability system in `kit.js` is data-driven, so a redesigned kit may mostly be new data); nothing is reverted
  without the owner's say.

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

**Batch C (done inside M3):** 5. directional shield-hit flash + kill shockwave rings; 11. telegraphed heavy shot
(aim 0.9 s, lock the last 0.28 s) with the first marksman enemy (Lancer) in M3.

Not adopted: Halcyon's overheat system and aim assist (design decisions, not feel fixes).
After A-C: continue the roadmap with **M3** (Gunboat, Lancer, drones, telegraphs, graze, perfect dodge). **M3 built;**
**M4 built** (Keith's kit) but rejected in playtest: **next is a documentation session to redesign Keith's kit
with the owner driving**, then rebuild it. M5 (party) waits.

Workflow reminders: owner playtests and approves each step; run `node --test`; commit after each step;
the owner pushes (`git push`). Dev server: `python3 -m http.server 8000`.
