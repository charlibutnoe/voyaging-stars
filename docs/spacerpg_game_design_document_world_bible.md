# SpaceRPG: Game Design Document & World Bible
**Target Phase:** 2D Prototyping (Transitioning toward Cross-Platform / VR-First 3D)  
**Primary Engine Target (Long-Term):** Unity (URP / OpenXR)  
**Core Genre:** Open-World Space Combat RPG / Gacha  
**Primary Inspirations:** *Galaxy on Fire 2* (Sandbox, Factions, Ship Archetypes), *Wuthering Waves* (Emotional Stakes, Character-Driven Narrative, Form-Switching Combat), *Honkai: Star Rail* (Galactic Conspiracy, Path/Role Synergy), *Genshin Impact* (Descender Lore, Long-Term Live-Service Structure), *Star Wars* (Order 66 Betrayal), Jin Yong's *The Heaven Sword and Dragon Saber* (Wuxia Political Drama & Romance).

---

## 1. High-Level Concept & Core Pillars

### 1.1 The Hook
The player assumes the role of **Keith T. Maxwell**, a legendary space commander and pilot from humanity's Golden Age who was betrayed by his own fleet during "Mission 66." Surviving via a malfunctioning hyperdrive jump, Keith is flung decades/centuries into the future into a fractured, post-catastrophe galaxy where planets have been rendered uninhabitable and civilizations survive exclusively on massive, gravity-controlled space stations.

### 1.2 Core Gameplay Loop (Adaptable for 2D Prototype)
* **Pilot-Ship Synergy (Unit System):** Similar to *Azur Lane*, characters (Pilots) and their signature vessels function as a single cohesive unit. Pulling/unlocking a character grants their unique ship hull, handling profile, weapon hardpoints, active skills, and ultimate abilities.
* **Fleet & Role Dynamics:** Combat revolves around fleet composition (solo with AI wingmen or co-op). Ships fall into distinct tactical classes:
  * **Interceptors / Light Fighters:** High speed, extreme maneuverability, thin armor (Glass Cannons / Flankers).
  * **Gunships / Heavy Fighters:** Sluggish handling, heavy armor, high-damage artillery (Main DPS).
  * **Tank / Vanguard Ships:** Hyper-extending shields or projecting energy fields to absorb fire for allies.
  * **Healer / Support Ships:** Equipped with repair beams, nanite drones, and purification fields to sustain the fleet.
  * **Tactician / Debuffer Ships:** High-tech disruption, enemy formation scrambling, and energy sapping.
* **Mission Archetypes:** Raiding enemy cargo fleets, escorting allied convoys, attacking/defending space stations, mining/extracting space resources (water, silicon, metals, polymers), and engaging capital ships/battleships with destructible turrets.
* **Co-op Feature ("Parallel Universes"):** Multiplayer sessions framed lore-wise as reality-syncing across parallel timelines.

## *human comment* for section1
the interceptor and gunship class should be adjusted, having obvious and hard-coded weakness is bad game design for gachas, we should just stick to the HSR way of "path"
to define different classes. harmony = buffer low damage self, nilhlity is debuffer, destruction is inteceptor or gunship dps, abundance is healer, preservation is tank/shielder, erudition is aoe gunship, no elation and rememberance for now! hunt is like sniper dealing high single target damage. 
there can be way more mission archetypes. can have way more diversity. 

---

## 2. World-Building & Lore

### 2.1 The Catastrophe & State of the Galaxy
* **The Golden Age (Past):** Humanity (Terrans) and intelligent alien species lived prosperously on habitable worlds, including Earth and the ancient civilization of Roya.
* **The Galaxy-Wide Catastrophe:** Shortly after Keith's disappearance during Mission 66, a massive catastrophe wiped out planetary life. Planets became completely uninhabitable—some appear lush and green from orbit ("Forbidden Paradises") but are choked with lethal toxins, radiation, and hostile flora.
* **Station-Bound Civilization:** Survivors built colossal, gravity-controlled space stations and developed technologies to harvest water, silicon, metals, and synthetic materials directly from asteroids, nebulae, and ice moons.
* **The Core Conflict (Planet-Seekers vs. Planet-Killers):** Humanity longs to return to a true planetary home. However, the shadow ruling class actively sabotages planetary restoration to keep populations dependent on life-support infrastructure, oxygen taxes, and station monopolies.

### 2.2 Key Factions
1. **The Grand Architects (GAs) [Primary Antagonists]:**
   * Immortalized "Temporal Descenders" and former Golden Age traitors who orchestrated Mission 66 and engineered the planetary catastrophe.
   * Heavily invested in "de-living" technologies (biochemical toxins, induced supernovas, radiation weapons, EMPs, and superweapons/Death Stars). They employ mad scientists, and wield superior funding and "Forbidden Knowledge."
1. **Deep Science [Allied Research Faction]:**
   * Ethical scientists dedicated to uncovering lost Golden Age and ancient alien tech to heal planets and advance humanity. Underfunded and technologically behind the GAs due to their refusal to use unethical methods.
3. **Voyaging Star Academy (VSA / 远航星学院) [Neutral/Allied Hub]:**
   * An elite space academy orbiting the desolate ice planet **Roya** in a far-flung star system.
   * Dedicated to training noble pilots for galactic defense and home-finding, as well as researching ancient Roya ruins.
   * Financed largely by harvesting and exporting massive glacier water reserves from Roya to water-starved systems.
   * *Insignia:* A primitive, elegant early-prototype Terran spaceship paired with a star, symbolizing humanity's Golden Age spirit of exploration.
4. **The Mongel Empire [Act II Antagonist Faction]:**
   * A brutal, nomadic alien empire that colonized and enslaved human systems post-catastrophe.
   * *Combat Doctrine:* Extreme velocity, aggressive swarming, and overwhelming numbers rather than heavy shielding. Secretly funded/manipulated by the GAs as a proxy buffer.

## *human comment*
The GAs are like the fractidus in wuwa, they do horrendous stuff, not only do they employ mad scientists, they also manipulate and coerse good talent into their service, they also do human trifficking and brainwashing, they embodies extremely wickedness and evil in the galaxy and unfortunately, they are in charge and will stay in charge for a very, very long time into the game. 
They will have lots of conflict with the "good faction", and some characters will suffer greatly from them, players will made to hate them. 

on VSA, vsa is funded by a bunch of international governments at first, like star torch academy in wuwa, being funded by deep space collective or something ?damn, even a wuwa addict like me cannot remember; 

---

## 3. Character Roster & Archetypes

### 3.1 Playable Characters (Launch & Planned Arcs)
* **Keith T. Maxwell (Protagonist / MC):**
  * *Archetype:* The "Temporal Descender" / Legendary Ace Pilot.
  * *Background:* Golden Age Terran commander and VSA alumnus. Possesses legacy "Analog/Old World" neural sync compatibility that bypasses modern digital locks and allows him to perceive anomalies (like Aemeath's ghost).
  * *Motivation:* Personal (uncover the truth of Mission 66 and avenge his fallen comrades) and Global (liberate enslaved systems and find/restore a habitable home planet).
* **Betty (Starter Companion):**
  * *Archetype:* Scrappy Mechanic & Guide (Homage to the starter mining ship in *GoF2*).
  * *Role:* Support / Utility. Rescues Keith in the 1.0 mining sector, introducing him to the modern galaxy and piloting a heavily modified, underdog starter vessel.
* **Carla Paolini (Major Lead):**
  * *Archetype:* Brilliant, Ethical Scientist (Homage to *GoF2*).
  * *Role:* Healer / Support (Repair drones, life-link shielding).
  * *Background:* Lead researcher at Deep Science. Estranged younger sister of Alice Paolini. Crucial to decoding corrupted black boxes and developing a way to restore Aemeath.
* **Zhao Min (Act II Main Lead):**
  * *Archetype:* Calculating Imperial Princess / Enemies-to-Lovers Strategist (Inspired by Jin Yong's *倚天屠龙记*).
  * *Role:* Tactician / Debuffer (High-speed Mongel craft; disrupts formations and saps enemy energy).
  * *Arc:* Tasked with crushing human rebellions, she clashes intellectually and tactically with Keith. Despite Keith's severe trust issues from Mission 66, she eventually abandons her royal family and empire out of love and principle, helping Keith overthrow the Mongel regime.
* **Aemeath (Act III Main Lead):**
  * *Archetype:* The Golden Idol & Digital Ghost (Tribute to *Wuthering Waves*).
  * *Role:* High-Speed Attacker / Mecha Transformer. Her signature ship can hyper-extend into a humanoid space-mecha (**Exorider**).
  * *Arc:* Dubbed VSA's "greatest prospect since Keith T. Maxwell." During the Great Siege of VSA (10+ years prior to Act III), she pushed her neural overclocking past lethal limits to destroy an invader flagship. Her physical body and ship were destroyed, segregating her soul into a **Digital Ghost** that only Keith can see and hear until she is restored.
* **Denia (Act III Antagonist -> Redeemable Playable):**
  * *Archetype:* The Fallen Best Friend / Brainwashed Rival.
  * *Arc:* Aemeath's closest friend at VSA who lived in her shadow. Captured via EMP and tractor beams during the VSA Siege while trying to follow Aemeath's charge. Experimented on by the GAs ("Winter Soldier" style), weaponizing her latent insecurities to turn her into a ruthless cybernetic enforcer against VSA.

### 3.2 Key Non-Playable Characters (NPCs)
* **Alice Paolini:** Carla's older sister and a VSA graduate. Became a ruthless bandit leader/rogue pilot after drifting apart from Carla. Ultimately finds redemption by sacrificing herself to shield Carla's lab from a GA attack (*"Tell my little sister I love her!"*).
* **The Loyal Wingman (Deceased):** Keith's trusted friend during Mission 66 whom Keith was forced to shoot down during the ambush. Leaves behind a **Corrupted Black Box** that serves as a multi-arc collectible/mystery.

## *human comment*
ok so this is a very TBD part!!! even what are already written can get changed / tweaked, and obviously a lot of characters need to be written and added, so idk, we only need like a few characters as demo ones during the 2D prototyping so we can flesh these out later either by ourselves or by a more professional writer to be hired. 

---

## 4. Main Storyline & Patch Roadmap

### Prologue: Mission 66 (Tutorial & Inciting Incident)
* **Gameplay Flow:** Keith leads a Terran fleet in a routine operation against space pirates (teaching basic flight, targeting, and fleet commands).
* **The Betrayal:** Upon mission completion, Command transmits *"Execute Order 66."* Keith's own squad forms a death-trap perimeter and opens fire.
* **Climax:** Control returns to the player (HP-locked so the player cannot game-over, emphasizing survival against overwhelming odds). Keith is forced to shoot down his own crew, including his best friend. Attempting an emergency retreat, his damaged hyperdrive malfunctions, warping him forward through time.
* **Milestone:** Unlocks the achievement **"Execute Order 66."**

### Act I (Version 1.0): Reawakening & The Scavenger Wastes
* **Setting:** Gritty, industrial mining sectors and space stations.
* **Plot:** Keith wakes up with nothing, rescued by **Betty**. Operating under the radar in a low-tier ship, Keith takes on mercenary contracts, convoy escorts, and salvage operations while hiding his "Descender" identity from GA sensors.
* **Key Beats:** Introduction to **Deep Science** and **Carla Paolini**; recovering the first fragments of the Mission 66 Black Box; clashes with local bandit syndicates (introducing **Alice Paolini**); ending with a terrifying encounter with a GA "Observer" vessel that confirms Keith is alive.

### Act II (Version 2.0): The Empire Overthrow Arc
* **Setting:** Human colonies enslaved by the **Mongel Empire**.
* **Plot:** Keith leads a guerrilla liberation campaign against the fast, ruthless Mongel fleets.
* **Key Beats:** Cat-and-mouse tactical warfare against Princess **Zhao Min**; forced alliance against a rogue faction/GA manipulation; the emotional climax where Zhao Min betrays her imperial lineage to side with Keith, unlocking her as a playable unit and liberating the enslaved systems.

### Act III (Version 3.0): Voyaging Star Academy & The Digital Ghost
* **Setting:** **Voyaging Star Academy (VSA)** orbiting the frozen world of **Roya**.
* **Plot:** Keith returns to his alma mater incognito as a "Special Guest Flight Instructor."
* **Key Beats:**
  * *Playable Prequel Cameo:* Players experience the tragic Great Siege of VSA 10+ years prior as **Aemeath** (trial unit), ending in her Exorider sacrifice and **Denia's** capture.
  * *Present Timeline:* Keith discovers Aemeath's **Digital Ghost** bound to his neural frequency. Together, they defend VSA from sabotage led by the brainwashed **Denia**, culminating in a high-stakes duel to disable Denia's slave-drive without killing her and utilizing Carla's research to restore Aemeath.

### Long-Term Endgame (Version 4.0+)
* Direct war against the council of **Grand Architects**, uncovering the true cause of Earth's destruction, and executing planetary restoration projects to give humanity a true home again.

## *human comment*
ok so this part can be largely ignored for now, story needs complete overhaul by professional writer or by myself after I have done much more reading/ but I do want to keep some of these setups

---

## 5. Implementation Notes for 2D Prototyping
When translating this GDD into a 2D prototype (e.g., top-down 2D space shooter / tactical fleet sim):
1. **2D Flight & Physics:** Implement Newtonian-lite 2D space physics (thrust, drift/inertia, rotational turn rates differentiated by ship class: snappy rotation for Interceptors, heavy drift/slow turn for Gunships).
2. **Core Prototype Slice (Mission 66):**
   * *Phase 1:* Spawn player (Keith) + 4 AI Wingmen vs. 5 Pirate AI ships.
   * *Phase 2:* Trigger state change on Pirate wipe -> Wingmen switch faction tags to Hostile, surround player, and engage.
   * *Phase 3:* Clamp player health at 1% (HP-lock), allow player to defeat traitors, and trigger hyperdrive warp transition into the 1.0 Mining Sector hub.
1. **Modular Data Structures:** Design Pilot/Ship stats using decoupled JSON/ScriptableObjects (Hull HP, Shield Capacity, Turn Speed, Max Velocity, Primary Weapon Hardpoint, Special Ability Cooldown, Role Tag) to easily scale from 2D prototype to 3D Unity URP later.
## *human comment*
ok so this part I don't have much comments on it but the data structures can be reworked 