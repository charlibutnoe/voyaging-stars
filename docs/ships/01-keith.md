# Example Ship 01 — Keith T. Maxwell (Owner_Designing)

Status: owner is stepping in to manually design Keith's kit
Method: inspired by Wuthering Waves (kit structure) and Galaxy on Fire 2 (ship fantasy, secondary weapons, world building).
All numbers are placeholders for feel-testing, not balanced. 

## Identity
- **Pilot:** Keith T. Maxwell, the protagonist. Golden Age ace, displaced in time and space.
- **Ship (placeholder name): "Betty"**, a Golden Age prototype fighter. Old-world hardware,
  analog systems, no fancy modern tech. Scarred, patched, reliable.
- **Rarity / acquisition:** free protagonist unit (like the HSR Trailblazer / WuWa Rover).
- **Path:** Destruction (generalist damage dealer; fits any team). #"destruction" is placeholder name 
- **Element (placeholder):** Physical/kinetic slugs, matching the owner's "Physical" idea and the
  Bible's "analog / old-world" Keith. To be revisited when elements are designed.
- **Fantasy:** "the man the myth the legend, known to little in this world but will soon make a name for himself"
- **Unique hook:** skills. the gear is plain at the beginning but the mc makes it wok anyways, also, the early enmies are weak..
- **Betty's Traits**: agile, high maneuverability but low armor plating, also it's got low equipment slots, although how equipments work in this game is still yet to be decided as of now. Betty is good at mining, mundane at fighting. Betty will have low cargo. 
- **side notes**: mining will be a pretty important part of this game at least in early game, we want it to be fun until it's not (after players have done it a lot), by which point progression will kick in and players will no longer have to manually mine to balance the grindiness. 
- 

## Handling (shared baseline, relative)
Speed: medium. Turn rate: medium-high. Boost: medium-low. Dodge charges: 1.
Free unit = **manual aim** (owner rule), with only light lock-on assist on the primary.

## Kit

### Primary — left click: "Mechanical Autocannon" 
- Tap/hold to fire a **4-step chain**: steps 1-3 are twin kinetic slugs; step 4 is a single heavy
  slug with knockback.
- **Charged shot (hold ~0.8 s, release):** "Rail Lance", a fast piercing slug in a straight line.
  High damage, rewards lining up a shot. (WuWa Heavy Attack equivalent.) can pierce through enemies; have decent attack width  
  (not just a thin straight line) 
### Skill — E: "Old Guard Salvo" (GoF2 secondary-weapon style)
- Launches **2 edo-missiles** with light homing toward the target in front. (edo is a standard secondary weapon in gof2)
- Cooldown ~8 s. Generates Forte and ultimate energy.

### Forte bar: "Ace Rhythm" (5 pips)
Fills from:
- Hitting with the 4th chain shot or the Rail Lance (+1 pip)
- Skill missiles landing (+1 pip per salvo)
- **Near-miss**: an enemy projectile passes very close without hitting (+1 pip, 1 s internal cooldown)

Release when full: **press E** instead of the normal skill to perform **"Breakaway Run"**:
- Keith boosts forward in a strafing run (brief invulnerability), dropping kinetic rounds along the path,
- then performs a **flip-turn** (180°, like a Kulbit) to face back the way he came, and fires a Rail Lance automatically.
- Movement + damage in one move: a dogfighting maneuver, fitting the "total flight control" goal.

### Ultimate — Q: "Analog Override" (transformation type)
- Energy cost: 125 (from hits, skills, perfect dodges).
- Keith overrides his ship's safety limits using his legacy neural sync (Bible: "analog / old-world").
- **10 s state:** turn rate +50%, primary becomes a quad autocannon, dodge charges refill instantly,
  Ace Rhythm fills 2x faster.
- On expiry: a final **all-hardpoint broadside** (big burst in a forward cone).

### Inherent passive: "Survivor" (a nod to the Mission 66 HP-lock)
- Once every 600 s, damage that would destroy Betty leaves it at 1 hull, with 1.5 s invulnerability.

## When not player-controlled (AI behavior)
- Keeps medium range from the nearest threat, circle-strafes, uses E on cooldown.
- Uses Breakaway Run to escape when hull is low.
- Ultimate: AI does **not** fire it on its own; held for the player to use after swapping in.
  (Open question: should AI ships ever use ultimates?)

## Progression hooks (later, gacha-style)
- 6 upgrade nodes (like WuWa Sequences / HSR Eidolons), e.g. +1 dodge charge, Rail Lance pierce +1,
  Breakaway Run leaves a damaging trail, Survivor cooldown shorter.
- Ship upgrades / modules from the sandbox (GoF2 equipment) stack on top.

## Sources ("inspiration") map
| Feature | From |
|---|---|
| 4-step basic chain + charged shot | WuWa basic / heavy attack |
| E missile salvo | GoF2 secondary weapons |
| Forte bar released through E | WuWa Forte Circuit |
| Transformation ultimate | WuWa Resonance Liberation (transform types) |
| Free protagonist, Destruction path | HSR Trailblazer |
| 1-HP survival passive | Bible Mission 66 HP-lock |
| Near-miss reward | Bullet-hell "graze" mechanics |

## Questions this design raised (for the owner, later)
1. Should AI-controlled party ships use ultimates on their own?
2. Is the "near-miss fills the bar" idea something you want as a game-wide mechanic or Keith-only?
3. Does a transformation ultimate on the free unit leave room for the gacha units to feel special?
4. Is "Betty" OK as a placeholder name? (Any gibberish is fine.)

## Owner review [OWNER]
- **Approved as designed.** Keep this kit; no further simplification needed.
- Design principle: **the starting MC's kit can be mundane**, as in other gacha games; cool upgrades
  (upgrade nodes, gear) follow later. This answers question 3: gacha units have room to feel special.
- Questions 1, 2 and 4 remain open.

## Owner answers, round 2 [OWNER]
- **Ship name: "Betty"** (as in GoF2's starting ship). "Lodestar" rejected.
  [NOTE] Name clash: the World Bible also has a *character* named Betty (starter companion/mechanic).
  Needs resolving later (e.g. the ship is named after her, or one gets renamed).
- **Near-miss charging: game-wide** (see 03-combat-flight.md), not Keith-only.
- **Enemy ultimates:** elite enemies and bosses have ultimates. Boss ultimates are flashy;
  elite ultimates are less flashy.
  AI-flown party ships save their ultimate for the player; remote trigger via number + Q (see 03-combat-flight.md).

## Implementation note (M4) [NOTE]
Built as designed, numbers in `src/data/ships/keith.json -> kit`. Choices made while building:
- Breakaway Run's "kinetic rounds along the path" = twin slugs fired ahead during the 0.5 s dash.
- Ultimate cost 125 = the ULT bar's size. Energy also comes from damage dealt (0.05 per point).
- The brief invulnerability in Breakaway Run and Survivor was kept (ability-granted; dodges still have none).
  DECIDED [OWNER]: keep it.

## Implementation note (M2) [NOTE, provisional]
"Hold left click" can't mean both auto-fire and charge. Built as: **hold left click = auto-fire the 4-step chain**,
**hold right click then release = Rail Lance** (charged shot). Owner to confirm after playing.
