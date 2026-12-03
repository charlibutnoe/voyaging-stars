# 02 — World Design (DRAFT v2, built on your World Bible)

**Canon source:** `spacerpg_game_design_document_world_bible.md` (the "Bible").
Anything marked **[CANON]** comes from the Bible and is not changed here.
Anything marked **[PROPOSAL]** is new design needed to make it playable; you approve or reject it.
The earlier "Shear / Resonance / Aberrants" draft is **discarded**.

## 1. Premise [CANON]
- Keith T. Maxwell, a Golden Age ace, is betrayed in "Mission 66", escapes via a
  malfunctioning hyperdrive and lands decades or centuries later.
- A galaxy-wide catastrophe made planets uninhabitable (some look lush: "Forbidden
  Paradises"). Civilization lives on gravity-controlled stations, harvesting water,
  silicon, metals and polymers from asteroids, nebulae and ice moons.
- Core conflict: **Planet-Seekers vs Planet-Killers**. A shadow elite sabotages
  restoration to keep people dependent on station life-support.
- Planets are visual backdrop and story set-pieces only; players dock at stations.

## 2. Factions [CANON]
| Faction | Role | Gameplay hook |
|---|---|---|
| Grand Architects (GAs) | Final antagonists, immortal Golden Age traitors | Elite enemies, superweapons, "Observer" vessels |
| Deep Science | Ethical researchers (ally) | Research quests, tech unlocks, healer/support tech |
| Voyaging Star Academy (VSA) | Neutral/allied hub at ice planet Roya | Training, pilot recruitment, Act III setting |
| Mongel Empire | Act II conquerors, fast swarm doctrine | Swarm AI, enslaved-system liberation |
| Bandit syndicates | Local pirates (Alice Paolini's crew in Act I) | Early enemies, bounties |

## 3. Cast and unit system [CANON + PROPOSAL]
Playable roster per the Bible: Keith (MC), Betty (starter), Carla (healer), Zhao Min
(tactician), Aemeath (high-speed attacker, mecha form), Denia (antagonist, later playable).

**[PROPOSAL] Data model:** a **Unit** = Pilot + signature Hull + skill kit + role tag.
This matches your Azur Lane-style "pilot and ship are one unit", while keeping Pilot
and Hull as separate data records so a future "pilot in different ship" mode stays possible.

Role tags (Bible): Interceptor, Gunship, Vanguard/Tank, Healer/Support, Tactician/Debuffer.

## 4. Story structure [CANON]
Prologue Mission 66 -> Act I (1.0) Scavenger Wastes -> Act II (2.0) Mongel overthrow ->
Act III (3.0) VSA and the Digital Ghost -> Endgame (4.0+) war on the Grand Architects.

## 5. Sandbox layer [PROPOSAL]
Your earlier goal was total freedom (fight, trade, mine, bounties, explore, quests).
The Bible gives the story spine; this layer is what players do between story beats.

- **Galaxy:** graph of systems linked by jump routes. Hand-made anchor systems (one
  or two per Act) plus seeded procedural filler sectors (asteroid belts, wrecks,
  convoy lanes, bandit camps).
- **Stations:** Market, Outfitter, Repair, Mission board, Bar/NPC hub. Each Act has
  at least one signature station (Act I mining hub, Act II enslaved colony, Act III VSA).
- **Careers:** Fighter, Miner, Trader, Bounty hunter, Escort, Explorer. All feed
  Credits + Reputation (per faction) + Pilot XP.
- **Economy:** ~12 commodities. Bible resources: water, silicon, metals, polymers; plus
  ores and goods. Per-station supply and demand that drifts and reacts to events.
- **Mission archetypes (Bible):** cargo raids, convoy escort, station attack/defense,
  mining, capital-ship assaults with destructible turrets.
- **Death:** [PROPOSAL] respawn at last station, lose carried cargo.

## 6. Prototype (T0) content slice (REVISED)
**Sandbox first. No story implementation yet** (no Mission 66, no cutscenes, no scripted
arcs). Story stays in the Bible as canon reference for later, ideally with a real writer.

T0 = a playable sandbox:
- 2-3 placeholder systems linked by jump routes, 1-2 stations each (menu-based docking).
- Careers: Fighter, Miner, Trader (Bounty/Escort/Explorer in T1).
- Ship classes from the Bible's roles, a few hulls to start.
- Economy with price drift, factions with reputation, saves.
- Names are **gibberish or borrowed placeholders**, stored in data files, never hard-coded.

Later tiers (not now): **station walk-around** (2D character moving through a station
interior to reach shops/NPCs; space flight stays ship-only), then story slices and
simple 2D cutscenes (static art + dialogue panels + scripted camera).

## 7. Decisions locked in Phase 2
- Sandbox before story; story/cutscenes deferred.
- Unit = Pilot + Hull records; in space the player is just the ship. Station interiors
  later add a walkable character form.
- Death: mild penalty, not survival. **Updated in 03-combat-flight.md:** a party wipe fails the
  current mission and respawns you at the last docked station; no cargo is lost.
- World naming and detailed lore are out of scope for now; placeholders are fine.

## 8. Flags and risks
1. **IP exposure** (Order 66, Aemeath, Zhao Min, etc.): fine for a private prototype;
   originalize before any public/commercial release. Names live in data to make this cheap.
2. **Scope:** T0 is deliberately a sandbox with no story.
3. **Engine target:** Unity long-term; rules stay engine-agnostic, data in JSON.

## Status: Phase 2 CLOSED.

## Owner comments on the Bible (recorded)
- **Grand Architects** are Fractidus-like (Wuthering Waves): they coerce talent, run human
  trafficking and brainwashing, embody extreme wickedness, and are *in charge for a very long
  time* in the game. Heavy conflict with the good factions; players should come to hate them.
- **Characters** are TBD; only a few demo characters are needed for the 2D prototype. Fleshing
  out is for later (owner or a hired writer).
- **Story** (Bible section 4) is largely ignored for now and will be overhauled later; the owner
  wants to keep some of the setups.
