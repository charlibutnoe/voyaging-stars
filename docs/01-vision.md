# 01 — Vision & Pillars (APPROVED)

Working title: **Solar Vanguard** (placeholder)

## One-line pitch
An open-world space RPG: a freeform sandbox where you fight, trade, mine, hunt bounties,
explore and quest across a living galaxy, anchored by a main story — designed to grow
into a live-service game with gacha-style collection and, eventually, VR.

## Inspirations (and how we use them)
- **Galaxy on Fire 2** — structure of play: dock/undock loop, station hubs, faction
  conflict, bounty/mining/trade side-careers, ship & equipment upgrades, a main story.
- **Genshin Impact / BotW lineage** — the *expansion model*: a handcrafted open world
  that stays fun without monetization, with a collection layer added on top.
- **Rule:** inspired by, not copied. Original names, factions, characters, story, art, audio.

## Design pillars
1. **Freedom of career.** No mandatory path. Fighter, trader, miner, bounty hunter,
   explorer, quest-runner are all viable and all progress the same character.
2. **Fun without the gacha.** The base loop (flying, fighting, exploring) must be
   satisfying on its own. Gacha is a layer, never the reason the core is fun.
3. **A world that feels alive.** Factions, patrols, markets and events continue around
   the player; systems have identity.
4. **Moment-to-moment feel first.** Flight and combat feel is the product. Everything
   else is built on it.
5. **Portable by design.** Game rules and data are independent of rendering/input so
   they survive the move to an engine and to VR.

## Studio pillars (owner's statement to the future team) [OWNER]
On top of everything successful modern gacha games already have, our game's key traits are:
1. **Extremely high degree of freedom** (sandbox careers, total flight control)
2. **Extremely high skill ceiling** (maneuvering, graze, remote ultimates from positioned party ships)
3. **Extremely fancy art and science-savvy design**
Owner's belief: many low-quality gacha games still earn; if produced well, with marketing, PR and
optimization done right, this game can be a major hit.

## Scope tiers (so the dream doesn't block the start)
| Tier | Goal | Content |
|------|------|---------|
| **T0 Prototype** (vanilla JS, now) | Prove the loop is fun | 2-3 systems, 1 faction conflict, trade+mine+bounty, 1 short quest chain, saves |
| **T1 Vertical slice** | Prove the *game* | ~5 systems, 3 factions, ship classes, main story prologue, 20ish quests |
| **T2 Full single-player** | Complete GoF2-scale game | Hybrid galaxy (hand-made story systems + procedural filler), full story |
| **T3 Live-service layer** | Gacha/collection + events | Engine migration, backend, content cadence |
| **T4 VR** | Cockpit mode | Engine-based, 3D flight model |

Only **T0** is in scope for the current phase.

## Gacha — decisions to make deliberately (flagged, not decided)
- **What is pulled?** Safest/best-fit options: ship skins, pilots/companions (crew
  bonuses), blueprints/cosmetic modules. Avoid pay-to-win power in a game with PvE-only
  economy.
- **Regulation/store policy:** paid random-reward mechanics are restricted or need
  odds disclosure in many regions and on app stores. Needs checking before T3.
- **Backend required:** real gacha needs server-side state to be trustworthy. Local
  saves cannot protect a paid economy. So: **T0-T2 are fully offline with zero
  monetization hooks beyond a clean "reward grant" interface** so a server can be
  slotted in later.
- **Content treadmill:** live-service needs a steady content pipeline. This favors
  **data-driven content** (JSON-defined ships, items, quests, systems) from day one.

## Confirmed decisions
- World: **hybrid** — handcrafted story systems + procedural filler sectors (seeded).
- Persistence: **localStorage** save slots (versioned save format, migration-ready).
- Tech: **vanilla JS ES modules, no build step** for prototype; engine later.
- Planets: **visual backdrop only**; stations/hubs are the dockable places.

## Answers locked in (Phase 1 closed)
- **World canon:** now lives in `spacerpg_game_design_document_world_bible.md` (supersedes any world details in this doc). Long-term engine target: Unity.
- **Tone:** apocalyptic yet beautiful, science-grounded (Wuthering Waves feel). Ruin as
  spectacle: auroras through shattered habitats, silent graveyards of ships, real physics
  vocabulary (Lagrange points, tidal locking, pulsars) used as worldbuilding.
- **Protagonist:** fixed pilot for T0-T2. Data model must treat "pilot" and "ship" as
  separate, swappable entities (future roster of pilots x ships).
- **Co-op:** wanted eventually. Architecture consequence: deterministic simulation,
  seeded RNG, player input expressed as commands, state separable from rendering. No
  multiplayer is built in T0; we just don't paint ourselves into a corner.
- **Camera:** top-down 2D throughout the prototype.
- **Platform:** desktop browser only (keyboard + mouse). Touch/iOS deferred.
- **Design rule: "high ceiling, low floor"** [OWNER]. Like WuWa's quickswap: experts gain a lot from
  advanced techniques (graze, remote ultimates, maneuvers), but casuals can play and progress with zero
  use of them. Every advanced mechanic must be optional for progression.
