# Feature Research

**Domain:** Auto-battler / TFT clone (single-player, zoo-themed)
**Researched:** 2026-02-14
**Confidence:** HIGH (well-established genre with thoroughly documented mechanics)

## Feature Landscape

### Table Stakes (Users Expect These)

Features users assume exist. Missing these = product feels incomplete. These are the core auto-battler loop that defines the genre.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| **Hex grid board with unit placement** | Defines the genre. Players place units on hexes during prep phase. TFT, Dota Auto Chess, and all major auto-battlers use grid boards. | MEDIUM | 4x7 hex grid is TFT standard. Zoo Fight Tactics can use smaller board for 4-5 player lobby. Three.js hex rendering is the core technical challenge. |
| **Shop system with rolling/rerolling** | The primary player interaction loop. 5 units offered per roll, 2 gold to reroll. Without this, there is no game. | MEDIUM | Needs unit pool (shared across all players), cost tiers (1-5 gold), and reroll button. Shop odds change based on player level. |
| **Gold economy (income, interest, streaks)** | The strategic backbone. Base income per round + interest (1 gold per 10 saved, cap 5) + win/loss streak bonuses. Drives every meaningful decision. | MEDIUM | Direct TFT model: 5 gold base, interest cap at 50 gold (5 bonus), streak bonuses scale with consecutive wins/losses. Selling units refunds full cost. |
| **Unit star/tier upgrade system** | Core dopamine mechanic. 3 copies of same unit = 2-star, 3 two-stars = 3-star. Stat doubling on upgrade. Every auto-battler has this. | MEDIUM | Requires bench system (9 slots in TFT) to hold units waiting for upgrades. Auto-combine when third copy purchased. Visual indicator for star level. |
| **Trait/synergy system** | What creates strategic depth and replayability. Units have traits; fielding multiple units sharing a trait activates bonuses at thresholds. | HIGH | Zoo Fight Tactics uses two axes: Habitat (Savanna, Jungle, Ocean, Arctic) + Species (Predator, Herbivore, Bird, Reptile). Needs clear UI showing active traits and thresholds. Balancing ~20 units across two trait axes is a significant design challenge. |
| **Auto-combat (hands-off battle phase)** | Genre-defining. Units fight automatically based on targeting rules (nearest enemy), attack speed, and abilities. Player has zero control during combat. | HIGH | Requires: targeting AI, movement/pathfinding on hex grid, attack animations, ability triggers (mana-based), health bars. Combat must be readable -- players need to understand why they won or lost. |
| **XP/leveling system** | Controls power curve and board size. Player level = max units on board. Buying XP (4 gold for 4 XP) or gaining 2 free XP per round. Higher levels unlock higher-cost units in shop. | LOW | Level 1-9 in TFT, each level adds one board slot. For a 4-5 player lobby, can cap at level 7-8. XP table scales non-linearly. |
| **Round-based game flow** | Alternating prep phase (buy/position) and combat phase. Clear phase transitions. Timer on prep phase. | MEDIUM | Stages contain multiple rounds: PvE rounds, PvP rounds, and carousel rounds. Stage structure gives the game pacing and rhythm. |
| **Health/damage system (player HP)** | Creates tension and elimination. Players start with HP (100 in TFT). Losing a round deals damage based on surviving enemy units + stage scaling. Last player standing wins. | LOW | Damage formula: base damage per stage + 1-2 per surviving enemy unit. Lower HP players get priority on carousel (catch-up mechanic). |
| **Item system with component combining** | Adds another layer of strategic choice. 8 base components combine pairwise into ~36 completed items. Items dropped from PvE rounds and acquired from carousel. | HIGH | 8 components (maps to things like Attack, Defense, Speed, etc. in zoo theme). Each champion holds max 3 items. Items cannot be unequipped once placed -- deliberate and punishing. Recipes need a cheat sheet / UI reference. |
| **PvE/creep rounds** | Provide guaranteed item drops, pacing breaks, and narrative progression. Occur at predictable intervals (start of each stage). | MEDIUM | Zoo theme: rounds against wild animals, zookeepers, escaped exhibits. Different PvE encounters have different mechanics (tanky boss, swarm of small units, etc.). |
| **Carousel/shared draft** | Catch-up mechanic. All players circle a carousel of units holding items. Lower-HP players pick first. Creates tension and item/unit acquisition decisions. | MEDIUM | Requires: shared visual space, priority ordering by HP, unit+item pairs rotating, grab mechanic. Can simplify to a selection screen for v1 rather than animated carousel. |
| **Bench system** | Holding area for units not on the board. Essential for collecting copies for upgrades. TFT uses 9 bench slots. | LOW | Simple UI row below the board. Units draggable between bench and board. Full bench = cannot buy more units. |
| **Scouting (viewing opponent boards)** | Players need to see what opponents are building to counter-pick, contest units, or pivot strategy. | LOW | Tab through other players' boards. In a 4-5 player lobby this is faster than TFT's 8-player lobby. Shows their board, bench, items, HP, level. |
| **Damage recap / combat results** | After each round, players need to understand what happened. Who dealt the most damage, what abilities triggered, did items proc. | LOW | Can be as simple as showing damage dealt per unit after combat. More advanced: combat log, death order, ability highlights. |

### Differentiators (Competitive Advantage)

Features that set the product apart. Not required, but valuable.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **Zoo theme with animal personality** | Every other auto-battler uses fantasy/sci-fi. Zoo animals are approachable, recognizable, and charming. Kids and casual players immediately understand a lion vs. a penguin. | LOW | Theme is free differentiation -- it's a reskin cost, not a mechanic cost. Animal sound effects and idle animations sell the theme. |
| **Simplified lobby (4-5 players)** | TFT's 8-player lobby means 25-35 minute games. 4-5 players means 15-20 minute games. Faster pace, less waiting, more accessible for casual/single-player. | LOW | Reduces game length, simplifies AI opponent count, makes scouting faster. Smaller shared unit pool keeps things contested. |
| **Habitat-based board visuals** | Board hex tiles could visually represent habitats (water hexes, grass hexes, ice hexes) and grant bonuses to matching animals. Purely thematic in v1, potentially mechanical later. | MEDIUM | Visual-only in v1 (cosmetic hex skins based on most-fielded habitat). Mechanical bonuses (terrain advantage) would be a v2 differentiator but adds significant balance complexity. |
| **Animal ability theming** | Abilities that feel like real animal behaviors: eagle swoops to backline (assassin), elephant charges through units (AoE knockback), porcupine reflects damage. More intuitive than generic fantasy spells. | LOW | This is ability design flavor, not new mechanics. Players intuit what animals "should" do, reducing learning curve. |
| **Streamlined item system** | TFT's 36+ item combinations overwhelm new players. Zoo Fight Tactics can use fewer components (6 instead of 8) with clearer naming (Claw, Shell, Feather, Fang, etc.) for ~15 completed items. | MEDIUM | Reduces combinatorial explosion. Fewer items to balance. Tradeoff: less strategic depth from items, more from positioning and synergies. |
| **AI difficulty tiers** | Single-player focused means AI quality matters more. Offering Easy/Normal/Hard AI gives replayability and accessibility that TFT (being PvP) never needed. | MEDIUM | Easy AI: random builds. Normal AI: follows meta compositions loosely. Hard AI: economy management, contested unit tracking, pivot behavior. Each tier is a separate development investment. |
| **Narrative/progression wrapper** | Single-player games benefit from a meta-progression layer. "Build your zoo" framing where winning games unlocks new animals, arenas, or cosmetics. Roguelike-style unlocks. | HIGH | This is a post-MVP feature but a strong differentiator for single-player. TFT has no single-player progression. Games like Storybook Brawl and Tales & Tactics show this works. |
| **Tutorial / guided first game** | Auto-battlers have notoriously steep learning curves. A guided tutorial explaining economy, synergies, items, and positioning with zoo-themed framing would significantly improve onboarding. | MEDIUM | TFT relies on community guides. A built-in tutorial is rare in the genre and valuable for a single-player product where there is no friend to teach you. |
| **Speed controls for combat** | Single-player means no need to sync with other players. 1x/2x/4x speed for combat phase lets impatient players skip through, or lets players slow down to learn. | LOW | Simple time-scale multiplier on the combat simulation. Small feature, high quality-of-life impact for single-player. |

### Anti-Features (Commonly Requested, Often Problematic)

Features that seem good but create problems. Deliberately NOT building these.

| Feature | Why Requested | Why Problematic | Alternative |
|---------|---------------|-----------------|-------------|
| **Real-time multiplayer** | "TFT is multiplayer, so should this be." | Networking adds massive complexity (WebSocket infrastructure, latency handling, matchmaking, anti-cheat, server costs). Kills the single-player focus. A single-player TFT clone's value IS that it works offline. | AI opponents that feel competitive. Better to nail single-player than ship broken multiplayer. |
| **Huge champion roster (50+)** | "More units = more variety." | Balancing 50+ units across two trait axes is exponentially harder. Art sourcing for 50 zoo animals is a bottleneck. Most players only learn 15-20 units anyway. | ~20 well-balanced, distinct animals. Expand roster in post-v1 updates only after core balance is solid. |
| **Complex ability system (multiple abilities per unit)** | "Each animal should have a passive AND an active ability." | Doubles the combat simulation complexity, doubles the balance surface area, doubles the animation/VFX work. TFT units have one ability each for good reason. | One ability per animal. Make each ability feel impactful and thematic. Passives can be handled via trait synergies instead. |
| **Augment system** | "TFT has augments, so we should too." | Augments are TFT's most complex system: hundreds of unique effects, balance nightmares, requires deep meta-game knowledge. Adds cognitive load that works in TFT's competitive context but overwhelms in a casual single-player game. | Skip augments entirely for v1. The trait synergy system provides enough per-game variation. Consider augments as a v2 feature after core loop is proven. |
| **Ranked/competitive ladder** | "Players need ranking to feel progression." | Requires persistent accounts, matchmaking, rating algorithms, anti-smurf measures, season resets. Meaningless without a real player base. | Single-player progression: track personal bests, win streaks, highest star units achieved. Achievement system instead of ranked. |
| **Mobile support** | "Auto-battlers are huge on mobile." | Responsive design for hex grid, touch controls for drag-and-drop, performance optimization for mobile GPUs, app store deployment. Each adds weeks of work. | Desktop browser only for v1. Three.js renders well on modern browsers. Mobile is a v2 consideration after desktop is polished. |
| **Cosmetic store / microtransactions** | "Monetization is important." | Requires account system, payment processing, content pipeline for cosmetics, storefront UI. Premature optimization of revenue before the game is fun. | Free game, no store. If the game gets traction, cosmetics can be added later. Focus on fun first. |
| **Sound/music system** | "Games need sound." | Audio adds asset sourcing, audio engine integration, volume controls, and doubles the feedback system complexity. | Visual-only for v1 per PROJECT.md. Sound is a meaningful v1.x addition but not launch-blocking. |
| **Save/load game state** | "Players should be able to save mid-game." | Auto-battler games are 15-20 minutes per session. Serializing full game state (all player boards, economies, unit pools, items) is complex for little value. | Games are short enough to play in one sitting. If the browser tab is closed, the game is lost. Acceptable for v1. |
| **Undo/reposition during combat** | "Let me fix my positioning after combat starts." | Breaks the core tension of auto-battlers: the commitment to your decisions. If you can undo, positioning decisions have no weight. | Prep phase timer gives time to think. Scouting opponents gives information to position against. The cost of bad positioning is the learning experience. |

## Feature Dependencies

```
[Gold Economy]
    |
    +--requires--> [Shop System]
    |                  |
    |                  +--requires--> [Unit Pool / Shared Draft Pool]
    |                  +--requires--> [Unit Star Upgrades]
    |                  |                  +--requires--> [Bench System]
    |                  +--requires--> [XP/Leveling System]
    |
    +--requires--> [Round-Based Game Flow]
                       |
                       +--requires--> [Auto-Combat System]
                       |                  +--requires--> [Hex Grid Board]
                       |                  +--requires--> [Unit Stats & Abilities]
                       |                  +--requires--> [Health Bars & Combat VFX]
                       |                  +--requires--> [Unit Targeting & Pathfinding]
                       |
                       +--requires--> [Player HP / Damage System]
                       |                  +--requires--> [Elimination / Win Condition]
                       |
                       +--requires--> [PvE Rounds]
                       |                  +--requires--> [Item Drops]
                       |
                       +--requires--> [Carousel Rounds]
                                          +--requires--> [Player HP Ordering]

[Trait/Synergy System]
    +--requires--> [Unit Data Model (traits per unit)]
    +--requires--> [Synergy UI (active traits display)]
    +--enhances--> [Auto-Combat System] (synergy bonuses applied in combat)

[Item System]
    +--requires--> [Item Components (base items)]
    +--requires--> [Item Combining Logic]
    +--requires--> [Item UI (recipe reference, equipped items display)]
    +--enhances--> [Auto-Combat System] (item stats/effects applied in combat)
    +--fed-by----> [PvE Rounds] (item drops)
    +--fed-by----> [Carousel Rounds] (item acquisition)

[AI Opponents]
    +--requires--> [Shop System] (AI needs to buy units)
    +--requires--> [Gold Economy] (AI needs to manage gold)
    +--requires--> [Unit Placement Logic] (AI needs to position)
    +--requires--> [Trait/Synergy awareness] (AI needs to build comps)

[Scouting]
    +--requires--> [Multiple Player Boards Rendered]
    +--requires--> [AI Opponents] (need something to scout)
```

### Dependency Notes

- **Shop System requires Gold Economy:** Cannot buy units without gold. Economy must exist first.
- **Unit Star Upgrades require Bench System:** Need somewhere to hold duplicate units while collecting 3 copies.
- **Auto-Combat requires Hex Grid + Unit Stats:** Combat cannot function without the spatial board and unit data.
- **PvE Rounds feed Item System:** PvE is the primary source of item components. Items are meaningless without PvE drops.
- **Carousel requires Player HP tracking:** Priority ordering (lowest HP picks first) depends on the damage/HP system.
- **AI Opponents require nearly everything:** AI needs economy, shop, placement, and synergy awareness. This is why AI is built last, on top of all other systems.
- **Trait System enhances Combat:** Synergy bonuses modify combat stats. Traits can be added after basic combat works, making combat richer.

## MVP Definition

### Launch With (v1)

Minimum viable product -- what is needed to validate the core auto-battler loop.

- [ ] **Hex grid board with unit placement** -- the spatial canvas everything sits on
- [ ] **Gold economy (base income, interest, streaks)** -- the strategic backbone of every decision
- [ ] **Shop system with 5-unit rolls and rerolling** -- the primary interaction point
- [ ] **Unit star upgrade system (3 copies = 2-star)** -- the core dopamine mechanic
- [ ] **Bench system (hold units off-board)** -- required for star upgrades to function
- [ ] **XP/leveling (level = board slots, unlocks higher-cost units)** -- controls power curve
- [ ] **~20 zoo animals with stats, one ability each, two traits each** -- the content layer
- [ ] **Trait/synergy system with threshold bonuses** -- the strategic depth layer
- [ ] **Auto-combat with targeting, movement, attacks, abilities** -- the payoff for all decisions
- [ ] **Health bars and basic combat visualization** -- player must understand outcomes
- [ ] **Player HP and damage system with elimination** -- creates stakes and win condition
- [ ] **Round-based game flow (prep phase + combat phase)** -- the pacing structure
- [ ] **PvE rounds with item drops** -- item acquisition and pacing breaks
- [ ] **Item system with ~6 components combining into ~15 completed items** -- secondary strategic layer
- [ ] **3-4 AI opponents with basic economy/comp-building behavior** -- the "other players"
- [ ] **Win/loss screen** -- game needs an ending

### Add After Validation (v1.x)

Features to add once the core loop is working and fun.

- [ ] **Carousel rounds** -- trigger: once PvE rounds and item system feel solid, add carousel as a second item acquisition method and catch-up mechanic
- [ ] **Scouting opponent boards** -- trigger: once AI opponents have distinct strategies worth scouting
- [ ] **AI difficulty tiers (Easy/Normal/Hard)** -- trigger: once base AI works, create harder variants
- [ ] **Speed controls for combat (1x/2x/4x)** -- trigger: once combat visualization is polished
- [ ] **Tutorial / guided first game** -- trigger: once the game is fun enough to teach to someone
- [ ] **Damage recap per unit** -- trigger: once combat is readable enough to provide meaningful stats
- [ ] **Sound effects and basic music** -- trigger: once visual game is polished

### Future Consideration (v2+)

Features to defer until the core product is validated and polished.

- [ ] **Narrative/progression wrapper ("Build your zoo")** -- why defer: requires meta-game design, persistence layer, unlock system. Only worth it if core loop is addictive.
- [ ] **Habitat terrain bonuses on board** -- why defer: adds a new balance dimension. Cool idea but needs the base game balanced first.
- [ ] **Augment system** -- why defer: massive content/balance undertaking. Only add if the game needs more per-game variety.
- [ ] **Expanded roster (30-40 animals)** -- why defer: each animal needs stats, ability, art, balance. Only expand after ~20 is proven.
- [ ] **Mobile support** -- why defer: responsive hex grid, touch controls, performance. Only worth the effort if desktop version has traction.

## Feature Prioritization Matrix

| Feature | User Value | Implementation Cost | Priority |
|---------|------------|---------------------|----------|
| Hex grid board | HIGH | MEDIUM | P1 |
| Gold economy | HIGH | LOW | P1 |
| Shop system | HIGH | MEDIUM | P1 |
| Unit star upgrades | HIGH | MEDIUM | P1 |
| Bench system | HIGH | LOW | P1 |
| XP/leveling | MEDIUM | LOW | P1 |
| Animal roster (~20 units) | HIGH | HIGH | P1 |
| Trait/synergy system | HIGH | HIGH | P1 |
| Auto-combat | HIGH | HIGH | P1 |
| Combat visualization (health bars, basic anims) | HIGH | MEDIUM | P1 |
| Player HP / elimination | HIGH | LOW | P1 |
| Round-based flow | HIGH | MEDIUM | P1 |
| PvE rounds | MEDIUM | MEDIUM | P1 |
| Item system | MEDIUM | HIGH | P1 |
| AI opponents (basic) | HIGH | HIGH | P1 |
| Carousel rounds | MEDIUM | MEDIUM | P2 |
| Scouting | LOW | LOW | P2 |
| AI difficulty tiers | MEDIUM | MEDIUM | P2 |
| Combat speed controls | MEDIUM | LOW | P2 |
| Tutorial | MEDIUM | MEDIUM | P2 |
| Damage recap | LOW | LOW | P2 |
| Sound/music | MEDIUM | MEDIUM | P2 |
| Progression system | MEDIUM | HIGH | P3 |
| Terrain bonuses | LOW | HIGH | P3 |
| Augment system | MEDIUM | HIGH | P3 |
| Expanded roster | MEDIUM | HIGH | P3 |
| Mobile support | MEDIUM | HIGH | P3 |

**Priority key:**
- P1: Must have for launch (the core auto-battler loop)
- P2: Should have, add when possible (polish, QoL, depth)
- P3: Nice to have, future consideration (expansion features)

## Competitor Feature Analysis

| Feature | TFT (Riot) | Dota Auto Chess | Super Auto Pets | Zoo Fight Tactics Approach |
|---------|------------|-----------------|-----------------|---------------------------|
| Board type | 4x7 hex grid | 8x8 square grid | 1D line (5 slots) | Hex grid (sized for 4-5 players) |
| Lobby size | 8 players | 8 players | 1v1 async or 8-player | 4-5 players (1 human + 3-4 AI) |
| Unit count | 50-60 per set | 50+ | ~130 pets | ~20 zoo animals |
| Trait axes | 2 (Origin + Class) | 2 (Race + Class) | N/A (food buffs) | 2 (Habitat + Species) |
| Star upgrades | 1/2/3-star (3 copies each) | 1/2/3-star (3 copies each) | Level 1-3 (merge 2) | 1/2/3-star (3 copies, standard) |
| Item system | 8 components, 36+ combos | Items from PvE drops | Food items (1 per shop) | 6 components, ~15 combos (streamlined) |
| Economy | 5 base + interest + streaks | 5 base + interest + streaks | 10 gold per turn, flat | 5 base + interest + streaks (TFT model) |
| Augments | Yes (3 per game, 3 choices each) | No | No | No (v1). Maybe v2. |
| Carousel | Yes (every stage) | No (items from PvE only) | No | v1.x (simplified selection screen) |
| PvE rounds | Yes (monsters at stage start) | Yes (creep rounds) | No (all PvP) | Yes (zoo-themed wild encounters) |
| Combat speed | Fixed | Fixed | Fast (simple animations) | Adjustable (1x/2x/4x) -- single-player advantage |
| Tutorial | Minimal (community guides) | None | Minimal | Built-in guided first game (differentiator) |
| Game length | 25-35 min | 30-40 min | 10-15 min | 15-20 min (smaller lobby) |
| Platform | PC + Mobile | PC (Dota 2 mod) | PC + Mobile | Desktop browser (Three.js) |

## Sources

- [Teamfight Tactics Wikipedia](https://en.wikipedia.org/wiki/Teamfight_Tactics)
- [TFT Fundamentals - BunnyMuffins](https://bunnymuffins.lol/fundamentals-of-tft/)
- [TFT Item System - League Wiki](https://wiki.leagueoflegends.com/en-us/TFT:Item)
- [TFT Basic Mechanics - The Game of Nerds](https://thegameofnerds.com/2024/12/19/teamfight-tactics-basics/)
- [TFT Economy Guide - Tacter](https://www.tacter.com/tft/guides/how-optimize-your-economy-in-tft-set-11-economy-guide-3784208a)
- [Dota Auto Chess Fundamentals - SteelSeries](https://steelseries.com/blog/fundamentals-dota-auto-chess-101)
- [Dota Auto Chess Synergy List - Esports Tales](https://www.esportstales.com/dota-2/auto-chess-class-and-species-hero-synergy-list)
- [Auto-Battler Development Guide - iLogos](https://ilogos.biz/auto-battler-game-development-guide/)
- [Auto-Battling Design Critique - Medium/ggDigest](https://medium.com/ggdigest/auto-battling-your-way-to-victory-is-not-a-good-design-109937a1f236)
- [Best Auto Battler Games 2025 - GamingScan](https://www.gamingscan.com/best-auto-battler-games/)
- [TFT 2026 Roadmap - Esports Insider](https://esportsinsider.com/2025/12/teamfight-tactics-unveils-2026-roadmap)
- [TFT Leveling Guide - BunnyMuffins](https://bunnymuffins.lol/tft-leveling-guide/)
- [Super Auto Pets - Steam](https://store.steampowered.com/app/1714040/Super_Auto_Pets/)

---
*Feature research for: Auto-battler / TFT clone (single-player, zoo-themed)*
*Researched: 2026-02-14*
