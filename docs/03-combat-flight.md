# 03 — Combat & Flight (OWNER'S DESIGN, guided Q&A)

Source: the owner's own answers. My earlier strawman draft was deleted.
Format: **[OWNER]** = stated by owner. **[NOTE]** = my observation/open item, not a decision.

## Round 1 — Core feel (answered)

### Reference model [OWNER]
Shamelessly copy **Galaxy on Fire 2** (flight, secondary weapons, sandbox) and
**Wuthering Waves** (combat structure: skill, forte, ultimate, team rotation), applied to ships.

### Controls (2D prototype) [OWNER]
| Input | Action |
|---|---|
| WASD | 2D ship movement |
| Left click | Primary weapon |
| E | Skill (cooldown), GoF2-secondary-weapon style (missiles etc.), can be more creative/colorful |
| Q | Ultimate (needs energy charged up) |
| Forte | Special bar unique to gacha ships; release method varies per ship: click, hold click, press E, hold E, etc. |

- Ultimates: some **transform the ship** into a stronger state with new attacks/moves; others deal huge damage.
- Ship skills = missile-like or more creative ("colorful").
- Lots of original sci-fi that expands beyond GoF2's worldbuilding.

### Skills / feel [OWNER]
- Player should feel **total control** and a **diverse feel per ship** (class system provides this).
- Later (3D phase) expand beyond WASD: aerial maneuvers, full control. Not for the 2D phase.
- **Element system** dictates a ship's firing type.

### Physics vs fantasy [OWNER]
- Movement follows basic physics.
- Weapons/matter are fantastical and unrealistic (what ships fire).

### Skill expression [OWNER]
1. Maneuvering to avoid enemy fire (most important)
2. Aiming
3. **Swapping ships in single-player (team rotation)**: buffers, healers, heavy damage dealers

### Key structural implication [NOTE]
Single-player team rotation means the player owns a **party of ships** and can swap between
them mid-fight. That makes the "Unit" (pilot + hull + kit) the central data object.

## Open items from Round 1 [NOTE]
- Targeting keys (Q/Tab in current prototype) conflict with Q = ultimate.
- How does aiming work with WASD + left click? (mouse aim vs ship-facing)
- Element list, forte designs, ult designs: not yet defined.

## Class system: HSR-style "Paths" [OWNER, from Bible comments]
Replaces the Bible's Interceptor/Gunship/Tank/Healer/Tactician roles. Reason (owner): obvious,
hard-coded weaknesses (e.g. "interceptor = glass cannon") are bad gacha design; Paths define
the *role in the team*, not a built-in handicap.

| Path | Role (owner's mapping) |
|---|---|
| Harmony | Buffer, low personal damage |
| Nihility | Debuffer |
| Destruction | Interceptor- or gunship-style damage dealer |
| Abundance | Healer |
| Preservation | Tank / shielder |
| Erudition | AoE gunship |
| Hunt | Sniper, high single-target damage |
| (Elation, Remembrance) | Deliberately excluded for now |

[NOTE] This also reshapes ship *feel* differentiation: handling is no longer tied to class
weakness, so what makes two ships feel different (speed, turn, weapon type via Element) is an open question.

## Other owner notes
- Mission archetypes: many more than the Bible lists; wide diversity wanted.
- Data structures in Bible section 5 can be reworked (agreed; will be redone in the architecture phase).

## Round 2 — Aiming, movement, dodging, swap, targeting (answered)

### Ship feel [OWNER]
Same as Genshin/WuWa characters who all walk/run the same: ships share baseline flight
handling; **skills, forte, ultimate and ship structure** are what make them different to play.

### Aiming [OWNER]
- Ranged weapons fire **in the direction the ship faces** (simple, "boring" on purpose for now).
- Some weapons **home** (like GoF2 thermal weapons); some are powerful **sniper beams**
  (a GoF2-style sniper weapon; exact name TBD).
- **Melee** (e.g. lightsaber-like blades) may exist later; hard to design, deferred.

### Dodging [OWNER]
- Hybrid of WuWa and GoF2: **some attacks can be perfect-dodged, most cannot.**
- **Taking damage is part of the game**; that is why Healers (Abundance) and Tanks (Preservation) exist.

### Team swap [OWNER]
- Swapping is **strategic**, not a quick-swap combo tool like WuWa (for now).
- Uncontrolled ships are **AI-controlled** (reference: Duet Night Abyss).

### Targeting [OWNER]
- Hybrid: some attacks/skills home; overall, **most attacks should be able to hit** the target (gacha-style).

## Implications [NOTE, for owner to confirm or reject]
1. **The whole party is in the arena at once**, player controls one, the rest are AI. So AI must
   understand Paths (healer heals, tank draws fire, buffer buffs) or the Path system won't be felt.
2. **Two enemy attack classes** are needed: telegraphed/dodgeable (perfect-dodge window) vs
   unavoidable (must be absorbed, healed, or shielded).
3. "Most attacks hit" plus "aiming is a key skill" need reconciling (how much is assist vs player skill?).
4. A dodge input is not defined yet (only WASD, click, E, Q, forte).

## Round 3 — Corrections and answers (answered)

### Corrections to my Round 2 notes [OWNER]
- **No unavoidable attacks.** Every attack can be dodged; success depends on player skill.
  Players should never be *forced* to take hits (that would be unpleasant). Healers/tanks
  still matter because dodging is imperfect, not because damage is mandatory.
  (Replaces my "two enemy attack classes" note. Perfect-dodge is therefore a skill bonus
  on top of ordinary dodgeable attacks, not the only way to avoid damage.)

### Aim vs assist [OWNER]
- Aiming exists but is **not the focus**. Normal players must progress without good aim.
- **Aim-assist as unit design lever:** early/free units need manual aim; later units can
  auto-aim ("aimbot"); some manual-aim units hit very hard when they land. Doubles as balance.
- Skilled players get skill expression from aiming, but it is optional for progression.
- Proud moments: destroying enemy ships and cargo, nice maneuvers, dodging heavy fire by skill.

### Dodge [OWNER]
- **No dedicated dodge button.** On hold: GoF2 mobile's swipe-dodge has no desktop translation yet.
- For now: dodge by WASD movement (as the current prototype does).
- Design direction: **give the ship more movement options** (boost, halt/brake, barrel roll,
  special aerial moves) and let players choose when to use which. "Total free flight";
  intended to feel even better in VR. (Specific moves TBD.)

### Party / swap [OWNER]
- Party size: **3 for now**, maybe 4 later.
- Swap has a **1 second cooldown** (open to change if a better design appears).
- Swap input (keys vs menu) and how the new ship appears: not yet answered.

## Open items [NOTE]
- Movement toolkit: which moves, what they cost (boost meter? cooldown?), how they're triggered with keyboard only.
- Swap input and swap presentation.
- Enemy attack design that is always dodgeable: what makes heavy attacks "readable" (telegraphs? speed?).
- Elements (firing types), Forte designs, Ultimate designs, skill (E) designs.

## Round 4 — Movement toolkit, enemies, swap (answered)

### Movement [OWNER]
- Beyond basic movement, special moves are wanted; full toolkit **TBD** (needs more design).
- For now: **GoF2-style side dodge** and a **spin dodge**.

### Enemies [OWNER]
- Readability comes from variety, as in Genshin/WuWa: visual warnings, projectiles, visual cues,
  and the enemy's own movement.
- Enemies are **not limited to ships**: mechs, robots, giant bio-creatures (e.g. an evil dragon).
  "Extremely expansive and diverse" is a core differentiator of the game.

### Swap presentation [OWNER]
- Leading idea: **instantly switch POV to the other ship** (you may "teleport" and see the enemies
  from a new angle). Alternative kept open: a Genshin/WuWa-style swap-in. TBD.

### Movement cost [OWNER]: undecided, wants expert input. See proposal below.

## Proposals (AI, NOT decisions) — accept, change or reject

**Movement cost, options:**
| Option | How it works | Pro | Con |
|---|---|---|---|
| A. Shared stamina | One meter pays for boost and dodges, regenerates | Simple, one UI element, forces choices | Can feel stingy |
| B. Dodge charges | 2-3 charges, each recharges on a timer | Easy to read, allows quick double dodge | Separate meter from boost |
| C. Cooldown per move | Side dodge, spin each have their own cooldown | Easy to tune per ship | Spammable across moves, more UI |
Recommendation: **B (charges) for dodges, A for boost**, tuned per ship in data. This is the
common pattern in action games (e.g. WuWa-style short dodge windows); per-ship charges are
also an easy gacha stat lever. Prototype and feel-test before locking.

**Key bindings (provisional):**
| Key | Action |
|---|---|
| W / S | Thrust / reverse thrust |
| A / D | Turn left / right (DECIDED) |
| Shift | Boost (hold) |
| Ctrl | Brake / halt (hold) |
| Space + A or D | Side dodge |
| Space (no direction) | Spin dodge |
| Left click | Primary weapon |
| E | Skill |
| Q | Ultimate |
| Right click | Forte release (variants: hold/tap) |
| 1 / 2 / 3 | Swap to that ship |
| Tab | Swap to next ship |
| R | Cycle target |
| F | Interact / dock |
Notes: Q and Tab no longer cycle targets (they are ultimate and swap now); R takes over.
This **does** introduce a dodge key after all; it is context-sensitive movement, in line with
your "more movement controls" idea, so say if you'd rather bind dodges differently.

## Biggest open item [NOTE]
**How does the player control the ship's facing?** "Fires where it faces" is decided, but not what
turns the ship. Options: A/D rotate (classic GoF2/current prototype), or the ship aims at the
mouse cursor (then A/D strafe). This changes what "side dodge" means and has to be settled before
the keybinds above are final.

## Architecture notes for later [NOTE]
- Enemy diversity implies a **data-driven attack/behavior system** (telegraph type, projectile type,
  movement pattern) shared by ships, mechs and creatures, not hard-coded per enemy.
- Instant POV swap means all party ships live in the same arena simulation at once.

## Ship turning — DECIDED [OWNER]: Option A, A/D rotate the ship
Classic GoF2 / current-prototype steering. W thrusts along the nose, A/D turn, S reverse thrust.
The mouse does NOT aim; left click only fires. Facing is controlled entirely by the keyboard.

### Consequences [NOTE]
- Keybind table above is now final for movement: A/D = turn left/right.
- **Side dodge** = lateral dash (Space + A/D) is useful because the ship can slide sideways
  without changing facing. **Spin dodge** (Space alone) stays.
- **Aiming is turning the ship.** This is harder than twin-stick, so the aim-assist lever matters more:
  homing, auto-aim and aim-assisted weapons are what make the game playable for casual players.
  Manual-aim units become the higher-skill option, as the owner intended.
- Per-ship **turn rate** is a natural stat for differentiating ship feel.
- Good fit for the later VR/3D phase.

## Elements — Round 1 (owner's raw list, unsorted) [OWNER]
- Thermal (pyro/fusion): fusion + absolute heat to eviscerate enemies
- Quantum: (undefined)
- Plasma: (undefined)
- Cryogenic: extreme cold (owner's doubt: space is already near absolute zero, so does it make sense?)
- Spectro: photon-based weapons
- Dark matter: "Havoc" equivalent from WuWa
- "maybe more?" — owner asked for help untangling overlaps.

## Elements — PROPOSAL (not yet decided) [NOTE]
Owner chose "a mix of familiar and original". Candidate lineup (8):
Thermal (Burn), Plasma (Chain), Spectro (Pierce), Gravity (Pull/Crush) | Entropy (Drain), Nanite (Infest),
Temporal (Warp), Magnetic (Redirect). Reserve: Antimatter (Annihilate), Radiation (Irradiate).
Principle: physics is flavor and a lore hook; each element needs a distinct gameplay verb (players don't need physics).
Prototype first three suggested: Thermal, Plasma, Nanite.
Cryo reframed as Entropy (heat removal), since space is a vacuum with poor heat transfer.
Quantum folded into Temporal for now (spacetime/probability).

## Elements — PARKED [OWNER]
Owner is deferring the element system. Reasons: wants to relearn some physics first, and needs more
game-design thinking on what elements *do* mechanically (their role in the game), before choosing a distribution.
- New owner idea: **Physical** as an element: solid projectiles, and **melee** such as mech arms with sharp meteor blades.
  (Note: this reopens melee, which was deferred earlier; it affects the ship/mech model and enemy design.)
- The 8-element proposal above is a placeholder only; nothing is decided.
- Questions to revisit later: what elements do in mechanics (damage types? enemy interactions? team synergy?), how Physical/melee works with A/D-turn flight.

## Near-miss charging ("graze") — DECIDED game-wide [OWNER]
When an enemy attack passes very close to the player's ship without hitting it, the ship gains a
small amount of Forte and/or ultimate energy (exact amounts per ship, in data; short internal
cooldown so it can't be farmed). Rewards skilled dodging for every ship, in line with
"dodging heavy fire through skill" being a core satisfaction. Origin: bullet-hell "graze" mechanics.

## Enemy ultimates [OWNER]
Elite enemies and bosses have ultimates. Boss ultimates are flashy; elite ultimates are toned down.

## Party ultimates — DECIDED [OWNER]
- AI-flown party ships **never fire their own ultimate**; it is saved for the player.
- **Remote ultimate:** the player can trigger an off-field ship's ultimate without swapping,
  e.g. pressing **2 + Q together** fires ship 2's ultimate instantly.

[NOTE] Implementation detail to settle: 1/2/3 also swap ships, so the game needs to tell "2" from
"2 + Q". Options: (a) a ~100 ms chord window (swap waits briefly to see if Q follows),
(b) hold Q, then press a number. (b) is more reliable on keyboards; (a) matches the owner's wording.
Open: does the remote ultimate fire from the off-field ship's own position, or does that ship
briefly warp next to the player to fire it?
- DECIDED [OWNER]: input is **Q then number** (e.g. Q, then 2).
  [NOTE] Since Q alone fires your own ultimate, proposed handling: own ultimate fires on Q *release*;
  if a number is pressed while Q is held, that party ship's ultimate fires instead. To feel-test.
- DECIDED [OWNER]: the remote ultimate fires **from the off-field ship's own position**, so positioning the
  AI party ships matters (strategic aerial combat, more skill expression).

## Damage model — DECIDED [OWNER]: hybrid (GoF2 shields + support roles)
| Layer | Color | Behavior |
|---|---|---|
| **Barrier** (external) | Blue | Granted by shielders (Preservation). Extra layer on top; absorbs first. |
| **Shield** (innate) | Yellow | Every ship has one; regenerates by itself after a delay without damage. |
| **Hull** (health) | Red | Real health. Does not regenerate on its own in combat. |
Damage order: Barrier -> Shield -> Hull.

- **Repair bots** (GoF2-style equipment): repair hull **very slowly**; they don't replace healers.
- **Healers (Abundance)**: main source of meaningful hull repair mid-fight.
- **Shielders (Preservation)**: grant blue barriers to allies (can absorb bursts like boss ultimates).
- Dodging well lets the yellow shield regenerate, so skilled players lean less on healers ("high ceiling, low floor").
- Tuning risk [NOTE]: shield regen too fast makes healers pointless; regen delay and rate live in data.

## Party ship death — DECIDED [OWNER] (same as WuWa/Genshin/HSR)
- A destroyed party ship becomes **inactive** for the rest of the fight.
- **Some healers can revive** an inactive ally, about once per 5 minutes (like Shorekeeper, Baizhi, Verina in WuWa).
- All inactive ships are restored when the player **docks at a station**.
- Open: what happens when all three are down (sandbox death penalty: respawn at last station, lose some cargo?).

## Toughness / break — DECIDED [OWNER] (copy HSR)
- Enemies have a **toughness bar**. Depleting it **breaks** the enemy: a short stun plus an effect that
  depends on the element that broke it. Effects last **no longer than 3 seconds**.
- Flavor: science-sounding but not real physics. Examples from owner:
  - Quantum break -> "Entangled"
  - Cryogenic break -> temporary freeze + system downtime
- Full list waits for the (parked) element system.
- [NOTE] Name idea to accept or reject: call the toughness bar **"Coherence"** and breaking it **"Decoherence"**.

## Breakable parts — DECIDED [OWNER]
**Some** big enemies (capital-type bosses) have destructible parts, like GoF2's battleships/carriers with turrets and the station
boss in the GoF2 expansion: turrets, engines, launch bays, limbs, etc. can be destroyed individually.
Not every boss has parts: capital bosses (parts) vs ace/flagship bosses (ship-sized duelists, GoF2 bounty-pilot style).

## Total party wipe — DECIDED [OWNER]
- Fails the current mission (if any).
- Respawn at the **last docked station**.
- **No cargo is lost** (keep players happy). Replaces the earlier "lose some cargo" penalty.

## Movement toolkit (minimum) — Round 1
DECIDED [OWNER]: **no invulnerability frames.** Dodges only move you out of the way.
Clarified [OWNER, M4]: abilities may still grant brief invulnerability when their design says so
(e.g. Keith's Breakaway Run 0.5 s, Survivor 1.5 s); the rule is about dodges.
Proposed toolkit (keys from earlier): Boost (hold Shift, meter), Brake (hold Ctrl, free),
Side dodge (Space + A/D, lateral dash), Spin dodge (Space alone). Side dodge and spin share 2 charges,
~3 s recharge each; charges are a per-ship stat.

DECIDED [OWNER] (all three accepted) after the no-i-frames decision:
1. **Spin dodge needs a new job** (without i-frames, spinning in place would do nothing). Proposal: the roll turns
   the ship edge-on, **shrinking its hitbox by about half for ~0.4 s**, so you can thread between bullets. It's
   geometry, not invulnerability.
2. **Perfect dodge, without i-frames:** a side dodge or spin that makes a projectile miss within a short window
   before it would have hit. Reward: refund the dodge charge + a chunk of Forte/energy + a small visual flash.
   No time slow for now (feel-test later).
3. **Low-floor safety net:** the player's hitbox is smaller than the ship's art (standard bullet-hell practice),
   so near-misses feel fair and casual players get hit less, without i-frames.

## Ship turning — REVISED after playtesting M1 [OWNER]
Playtest verdict: A/D rotation does not feel good in 2D. **New 2D scheme (twin-stick):**
- **W/A/S/D move the ship up/left/down/right on screen** (with inertia).
- **The mouse cursor sets the ship's facing**; the ship rotates toward it (per-ship turn rate, tunable).
- **Space + a direction = dash dodge** in that direction; **Space alone = spin dodge** (hitbox shrink).
- A/D rotation is **kept as the intended scheme for the future 3D/VR version**, where it fits better.
Consequences [NOTE]: aiming is now much easier (the mouse aims), so aim-assist matters less in 2D;
manual-aim units remain viable for everyone. The earlier "Ship turning — DECIDED: Option A" section is superseded for 2D.

## M2 playtest feedback [OWNER] and fixes
1. Enemies were often out of view with no way to find them -> **GoF2-style radar ring**: a dim white circle around
   the player's ship with a dot on the ring toward each contact. **Red = enemy, green = ally, yellow = neutral.**
   Closer contacts show bigger, brighter dots.
2. Raiders ran off screen -> Raiders now **stay within ~650 px**, make passes beside the player, circle at close
   range, and fire bursts continuously. They are slightly faster than the player's cruise speed but slower than
   boost, so escaping takes a deliberate boost.
3. Combat still feels rough; the owner has a more fun reference prototype built in Google AI Studio (to be shared as code).
   Revised: ring radius 95 -> 260 px, fainter line, tiny dots (1.2-2.2 px) so they don't blend with enemy fire.
