# Enemy Roster 01 — First prototype enemies (DRAFT, AI-designed at owner's request)

Status: **proposal**. Built on decided rules: all attacks dodgeable, graze rewards near-misses,
blue barrier / yellow shield / red hull, toughness break (max 3 s effects), breakable parts on big
enemies, elite ultimates modest, boss ultimates flashy, "high ceiling, low floor".
Names are placeholders. Numbers are relative, for feel-testing.

## 1. Telegraph language (game-wide rule)
Every dangerous attack uses one of a small set of readable warnings, so players learn them once:
| Warning | Meaning |
|---|---|
| **Red zone** on the playfield (circle, cone, lane) | Area damage lands here when the zone fills |
| **Thin sight line** from enemy to target | A fast beam/snipe is coming along this line |
| **Charge glow + rising sound** on the enemy | Big attack about to fire |
| **Projectile size/color**: small orange = normal, large purple = heavy | How much it hurts; heavy shots are slower |
Rules: heavy attacks have at least ~0.5 s of warning; every attack has a counterplay (move, boost, dodge,
break line of fire). Grazing heavy projectiles gives more Forte/energy than small ones.

## 2. Faction for the prototype: Bandit syndicate (World Bible: Act I bandits)
Plus one space creature, because enemies should not be limited to ships.

### Regular enemies
| Enemy | Role | Behavior | Attacks | What it teaches |
|---|---|---|---|---|
| **Raider** | Fodder, rusher | Fast light fighter; hit-and-run strafing passes, then loops away | 3-bolt bursts on each pass | Basic dodging, tracking a moving target |
| **Gunboat** | Ranged pressure | Slow; keeps medium-long range, turns to face you | Slow **fan of 5 bullets**, sometimes 2 fans in a row | Reading bullet patterns, **grazing** |
| **Lancer** | Sniper | Stays far, repositions after each shot | **Sight line** for ~1.2 s, then a fast rail shot | Telegraph reading; side dodge timing |
| **Swarm Drone** | Group pest | Launched in packs by carriers; tiny | Flies at you and explodes; **blinks red** before detonating | Crowd handling, AoE value (Erudition later) |

### Space creature
| Enemy | Role | Behavior | Attacks | What it teaches |
|---|---|---|---|---|
| **Hull Leech** (wildlife) | Disruptor | Drifts in packs, neutral until attacked or approached | **Latches onto your ship** and drains yellow shield; shake it off by **boosting or dodging** | Movement as defense, not just shooting |

### Elite: **Bandit Ace**
- A fighter with a yellow shield, a **toughness bar**, and better AI: it dodges your shots and flanks.
- **Elite ultimate (modest): "Scatter Storm"** — charge glow + sound for ~1 s, then a 2 s **spiral of bullets**
  around itself. Gaps in the spiral are wide enough to fly through; grazing it is a big energy source.
- Break effect: stunned (max 3 s), shield stops regenerating during the stun.

## 3. Big enemy: Bandit Carrier "Brood Mother" (breakable parts, boss-tier)
A slow capital ship that rotates to bring weapons to bear. Parts can be destroyed individually:

| Part | What it does | When destroyed |
|---|---|---|
| **2 Flak Turrets** (port, starboard) | Short-range spread fire at nearby ships | That side becomes safe to approach |
| **Hangar Bay** | Launches packs of Swarm Drones every ~15 s | No more drones |
| **Shield Generator** | Gives **blue barriers** to itself and nearby bandit fighters | Barriers drop; core takes full damage |
| **Engines** | Lets it turn and reposition | Turns very slowly; rear exposed |
| **Core** (main hull) | Its life | Carrier destroyed |

- The core can always be damaged, but takes **reduced damage while the Shield Generator stands**. Casual players
  can just shoot the core; skilled players dismantle parts first (high ceiling, low floor).
- **Toughness break on the core:** carrier stunned, **all turrets offline** for 3 s (a damage window).
- **Phase 2 at 50% hull:** launches drones faster, fighters respawn once.
- **Boss ultimate (flashy): "Broadside Barrage"** — lanes across the arena light up red one after another, then
  are swept by heavy fire. There are always safe gaps; the pattern changes each time.

## 4. Group behavior
- Bandit fighters stay inside the carrier's barrier range when the Shield Generator is up.
- Raiders try to come from your sides/rear; Gunboats and Lancers stay back.
- Enemies prefer to target the **player's active ship**, but some target AI party ships, so party positioning matters.
- Hull Leeches ignore everyone until disturbed, then attack the nearest ship.

## 5. Prototype arena waves (suggested)
1. Raiders only (learn dodging)
2. Raiders + Gunboats (learn grazing)
3. Lancers + Raiders (learn telegraphs)
4. Bandit Ace + escorts (elite with ultimate)
5. Brood Mother carrier (breakable parts, boss ultimate)
Hull Leech packs drift in the arena as an optional hazard.

## 6. Data fields each enemy needs (input for the architecture phase)
id, name, faction, hull, shield, barrier source, toughness, speed, turn rate, behavior type, attack list
(pattern, telegraph type, telegraph time, damage, projectile type), parts (for big enemies), break effect,
ultimate (elite/boss only), loot table.

## Sources ("inspiration") map
| Feature | From |
|---|---|
| Carrier with turrets/hangars, breakable parts | GoF2 battleships, carriers, expansion station boss |
| Red zones, charge-up telegraphs | WuWa / Genshin |
| Bullet fans, spirals, graze | Bullet-hell shooters |
| Toughness break window | HSR |
| Latching creature | Classic space-game parasites |

## Questions for the owner
1. Are the Bandit faction and a creature the right first enemies, or should the Grand Architects or Mongel Empire appear early?
2. Is "reduced damage on the core until the shield generator is down" a good balance, or should parts be fully optional?
3. Placeholder names (Brood Mother, Hull Leech, Bandit Ace): keep, or rename?

## Owner correction: boss types [OWNER]
**Not all bosses have breakable parts, and not all bosses are big.** Two boss categories:
| Type | Size | Fight style | Example |
|---|---|---|---|
| **Capital boss** | Huge | Breakable parts, dismantle it | Brood Mother carrier |
| **Ace / flagship boss** | Similar size to the player's ship | A dangerous pilot: one health pool, fast, smart, skill-vs-skill duel | GoF2 bounty criminals (e.g. the owner's reference to a named GoF2 bounty pilot) |

### Example ace boss (proposal): "Redline" Varga, bandit bounty target
- Ship-sized flagship with yellow shield, toughness bar, **no breakable parts**.
- Duelist AI: dodges your shots, uses side dodge and spin like the player, punishes predictable flying.
- Attacks: fast twin-cannon bursts, a mine trail when chased, a dash-ram with a sight-line telegraph.
- **Phase 2 at 50% hull:** calls 2 Raider wingmen, attacks get faster.
- **Boss ultimate (flashy): "Redline Run"**: red lanes criss-cross the arena as Varga makes 3 high-speed
  strafing runs along them; graze-heavy, always dodgeable.
- Sandbox role: posted on bounty boards; drops a rare part/credits. (Bounty career comes in T1.)

## Owner direction: boss diversity (later) [OWNER]
Many more bosses of different sizes and kinds are wanted later, e.g. a giant space dragon
(an "Ender Dragon in space"). Diversity is a core trait. Not needed for the prototype; the two
categories above are just the starting point, not a limit.
