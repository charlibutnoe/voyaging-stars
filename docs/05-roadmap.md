# 05 — Build Roadmap (DRAFT for approval)

Rule: **every milestone is small and playable.** After each one, the owner plays it, tunes it in the
debug panel, and approves before the next starts. Each milestone ends with a commit.
"Owner tests" = what the owner should feel out and decide at that step.

## Stage A — Combat prototype (the arena)

**M0. Skeleton**
Folder structure from 04-architecture, fixed-timestep loop, seeded RNG, event bus, canvas renderer,
keybind table, debug panel shell, Node test runner. Shows an empty starfield.
- Done when: page runs at `localhost`, debug panel opens, one passing test.

**M1. Flight sandbox**
One ship. A/D turn, W/S thrust, Boost (Shift, meter), Brake (Ctrl), Side dodge (Space+A/D),
Spin dodge (Space, hitbox shrink), 2 dodge charges. Camera follow, parallax stars, a few asteroids to fly around.
Debug: all flight numbers live-tunable, hitbox display, slow motion.
- Owner tests: **does flying feel good?** Turn rate, drift, boost, dodge distance and timing.

**M2. Shooting and damage**
Keith's primary (4-step chain + charged Rail Lance), projectiles, collisions.
Damage layers: blue barrier / yellow shield (regen) / red hull. Target dummies + Raiders (simple AI).
HUD bars. Hit feedback (flashes, shake, sound).
- Owner tests: shooting feel, aim difficulty, Raider pressure.

**M3. Enemy attacks, telegraphs, graze**
Gunboat (bullet fans), Lancer (sight-line snipe), Swarm Drones (blink-explode).
Telegraph system (red zones, sight lines, charge glow). Graze + perfect dodge detection and feedback.
- Owner tests: can every attack be dodged? Is graze readable and rewarding?

**M4. Full kit: skill, forte, ultimate**
Keith's E salvo, Ace Rhythm forte + Breakaway Run, Analog Override ultimate, Survivor passive.
Energy and forte HUD. Ability/effect system built from data (so later ships are mostly data).
- Owner tests: does Keith's kit flow? Cooldowns and energy rates.

**M5. Party**
Carla (Athena) from data. 3-ship party (third slot: a temporary copy or simple placeholder unit),
swap (1-3, Tab, 1 s cooldown), party AI (follow, heal, never ult), remote ultimate (hold Q + number),
inactive state, Emergency Protocol death prevention.
- Owner tests: is swapping useful? Do remote ultimates from AI positions feel strategic?

**M6. Elites and toughness**
Toughness bar + break (stun, max 3 s, placeholder effect), Bandit Ace with Scatter Storm ultimate,
Hull Leech creature (latch + shake off).
- Owner tests: break satisfaction, elite difficulty.

**M7. Bosses**
Ace boss "Redline" Varga (duelist AI, phase 2, Redline Run).
Capital boss "Brood Mother" (breakable parts, drones, barrier generator, Broadside Barrage).
- Owner tests: are both boss types fun? Casual path vs expert path.

**M8. Arena mode**
The 5-wave sequence + bosses, party wipe = restart, simple results screen. **End of Stage A**:
a complete, polished combat demo to show people.

## Stage B — Sandbox prototype (T0 from the vision doc)

**M9. Saves** — versioned localStorage save/load, settings, keybind display.
**M10. One star system** — larger map, station to dock at (menu), respawn at last docked station.
**M11. Economy and mining** — asteroids and ores, cargo, market with drifting prices, repair.
**M12. Outfitting** — buy hull/equipment upgrades, repair bots, roster/party setup screen.
**M13. Multiple systems** — 2-3 placeholder systems linked by jump routes, faction reputation basics.
**M14. Missions and bounties** — mission board (kill, escort, deliver), bounty targets like Varga.
End of Stage B: the T0 sandbox.

## Later (not scheduled)
Elements, station walk-around, more ships and Paths, more bosses (space dragon), story slices and
2D cutscenes, gacha/collection layer, co-op, iOS, Unity.

## Working rhythm
- One milestone at a time; owner plays and approves before moving on.
- Design changes found while playing go back into the docs.
- Commit after each milestone; owner pushes to GitHub.
