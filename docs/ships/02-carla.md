# Example Ship 02 — Carla Paolini (APPROVED with owner edits, AI-designed)

Status: **approved with owner edits**. Owner brief: tribute character (GoF2), **free standard character** given to players,
**baseline healer**, kit **mundane but serviceable**, like Verina in Wuthering Waves.
All numbers are placeholders for feel-testing.

## Identity
- **Pilot:** Carla Paolini, lead researcher at Deep Science (World Bible). Calm, precise, kind.
- **Ship: "Athena"** (owner: symbol of a woman of high intellect, who also happens to be very beautiful). A converted Deep Science research vessel. Sample bays turned into
  drone hangars, a sensor dish, a soft-glowing hull.
- **Rarity / acquisition:** free standard unit (gift to players).
- **Path:** Abundance (healer).
- **Element:** placeholder; nanite-themed visuals (element system is parked).
- **Fantasy:** "The fleet doesn't die while I'm here."
- **Design goal:** works in any team, easy to play, never a wrong pick. Low damage, reliable healing.

## Handling (shared baseline, relative)
Speed: medium. Turn rate: medium. Dodge charges: 2. Light homing on attacks (a healer shouldn't need precise aim).

## Kit

### Primary — left click: "Sample Darts" (damage only, very low)
- **3-step chain** of slow, lightly homing nanite darts. **Very little damage. No healing** (owner rule:
  Carla heals only through skills and ultimate).
- **Charged (hold ~0.8 s): "Concentrated Sample"**: one larger dart, still low damage, fills extra Forte.

### Skill — E: "Repair Drone Swarm"
- Deploys **3 repair drones** that each attach to a party ship for 8 s, repairing hull over time and
  firing weak shots at nearby enemies.
- Cooldown ~14 s. Generates Forte and ultimate energy.

### Forte bar: "Lab Samples" (4 pips)
Fills from: Sample Dart hits, drone hits, graze (game-wide near-miss), and healing done.
Release when full: **hold left click** (counts as a skill, not a basic attack) to fire **"Restoration Pulse"**: a burst around Carla that heals
all allies in range and removes debuffs.

### Ultimate — Q: "Field Hospital" (non-transforming)
- Energy cost: 100.
- Deploys a large nanite field **at Carla's position** for 10 s.
- Allies inside repair hull every second and deal **+15% damage** (Verina-style team buff).
- Works with **remote ultimates** (Q then number): it spawns where off-field Carla is flying, so keeping
  her AI near the fight matters.

### Inherent passive: "Emergency Protocol" (revive, per owner's rule)
- Once every **5 minutes**: when a party ship would be destroyed, Carla's nanites stop it, leaving it at 30%
  hull with 1 s of invulnerability.
- Works while Carla is off-field. Not available if Carla herself is inactive.

## When not player-controlled (AI behavior)
- Follows behind the player's active ship at medium range, avoids the front line.
- Uses E when any ally is below ~70% hull; fires Restoration Pulse when 2+ allies are hurt.
- Never uses her ultimate on her own (game rule); saved for the player's remote trigger.

## Progression hooks (later)
6 upgrade nodes, e.g. +1 drone, larger Field Hospital, Emergency Protocol cooldown 5 -> 4 min,
Restoration Pulse also restores some yellow shield.

## Team fit
- With Keith: Keith grazes and dives in; Carla patches his hull and buffs his damage with Field Hospital.
- She repairs **hull (red)** only. Barriers (blue) remain the job of shielders (Preservation).

## Sources ("inspiration") map
| Feature | From |
|---|---|
| Ult = heal + damage buff | WuWa Verina |
| Death prevention once per long cooldown | WuWa healers (Verina/Shorekeeper style), owner's 5 min rule |
| Repair drones | GoF2 repair bots, sci-fi nanites |
| Free standard healer | HSR / WuWa free healer gifts |

## Owner decisions [OWNER]
- Ship name: **Athena**.
- Revive: **death prevention** (when a party ship is about to be downed), as drafted.
- **Heals only through skills (E, Forte) and ultimate.** Basic attacks deal very little damage and do not heal.
  (The earlier charged "Mending Tether" heal beam was removed for this reason.)
