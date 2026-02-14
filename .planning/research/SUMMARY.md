# Project Research Summary

**Project:** Zoo Fight Tactics
**Domain:** Browser-based single-player auto-battler (TFT clone) with Three.js 3D rendering
**Researched:** 2026-02-14
**Confidence:** HIGH

## Executive Summary

Zoo Fight Tactics is a browser-based auto-battler game that brings the TFT formula to single-player with a charming zoo animal theme. The research shows this is a well-established genre with thoroughly documented mechanics, proven architecture patterns, and known pitfalls from both TFT's production history and the indie auto-battler ecosystem. The recommended approach is to use vanilla Three.js for 3D hex board rendering, maintain strict separation between game logic and presentation, and implement the core auto-battler loop (shop → buy → place → combat) before adding complexity layers like items or AI.

The technical foundation is straightforward: Three.js for the 3D board, Zustand vanilla stores for state management, and plain HTML/CSS overlays for UI. The architectural pattern of separating combat simulation (pure data/event log) from rendering (visual playback) is critical and must be established from day one. This pattern enables testable combat, deterministic outcomes, AI-vs-AI simulation, and speed controls — all essential for a single-player experience.

Key risks center on determinism (non-reproducible combat is the #1 pitfall), hex coordinate system correctness (axial coordinates from the start, not offset), and Three.js memory management (dispose all resources or face leaks after 10+ rounds). The good news: these are all preventable with upfront architectural decisions documented in the research. The game's smaller scope (20 animals vs TFT's 60, 4-5 player lobbies vs 8, simplified item system) reduces complexity while preserving strategic depth.

## Key Findings

### Recommended Stack

**Three.js (^0.182.0) + TypeScript (~5.9.3) + Vite (^7.3.0)** forms the core rendering and build pipeline. This combination is the current standard for browser-based 3D games, with Three.js shipping native TypeScript declarations and Vite providing sub-second HMR for rapid iteration. Zustand vanilla stores (^5.0.11) manage game state without React overhead, giving a clean `getState` / `setState` / `subscribe` API that works in the Three.js render loop. Supporting libraries are minimal: honeycomb-grid for hex math, @tweenjs/tween.js for animations, mitt for event bus, and lil-gui for debug controls.

**Core technologies:**
- **Three.js ^0.182.0:** 3D rendering engine for the hex board scene, camera, lighting, and sprite planes. Pre-decided. Ships types bundled.
- **Zustand vanilla ^5.0.11:** Game state management under 1 KB. Zero React dependency. Perfect for game state that the render loop reads every frame.
- **Vite ^7.3.0:** Build tool with native ESM and fast HMR. Standard for Three.js projects in 2026. Requires Node >= 20.19.
- **TypeScript ~5.9.3:** Catches game-logic bugs at compile time (unit stats, trait enums, shop math).
- **honeycomb-grid ^4.1.5:** Hex coordinate math (cube/axial conversions, neighbors, pathfinding). Based on Red Blob Games algorithms.
- **@tweenjs/tween.js ^25.0.0:** Unit movement, attack animations, damage floats, UI transitions. Designed for Three.js.
- **mitt ^3.0.1:** Event bus for game events (unit-died, round-start, trait-activated). 200 bytes, typed with generics.

**What NOT to use:**
- React Three Fiber (adds React dependency, fights imperative game loops)
- Physics engines (auto-battlers are stat-based, not physics-based)
- Phaser/PixiJS (2D-only, incompatible with Three.js 3D board)
- Socket.io/Colyseus (multiplayer out of scope for v1)

### Expected Features

Research confirms the core auto-battler loop is table stakes: hex board with placement, shop with rolling, gold economy (income + interest + streaks), star upgrades (3 copies → 2-star), trait/synergy system, auto-combat, health/damage/elimination, round-based flow, PvE rounds, item system, and AI opponents. Missing any of these makes the game feel incomplete.

**Must have (table stakes):**
- Hex grid board with unit placement
- Shop system with 5-unit rolls and rerolling (2 gold per reroll)
- Gold economy: 5 base income + interest (1 per 10 gold, cap 5) + win/loss streak bonuses
- Unit star upgrades: 3 copies → 2-star with stat doubling
- Bench system (9 slots) to hold units for upgrades
- XP/leveling system: level = max board slots and shop tier odds
- ~20 zoo animals with stats, one ability each, two traits each (Habitat + Species)
- Trait/synergy system with threshold bonuses (e.g., 2/4/6 Predators)
- Auto-combat: targeting, movement, attacks, abilities, mana-based abilities
- Player HP and damage system with elimination (last player standing wins)
- Round-based flow: prep phase (buy/place) → combat phase (auto-resolve)
- PvE rounds with item drops (pacing breaks, guaranteed items)
- Item system: ~6 components combining into ~15 completed items
- 3-4 AI opponents with basic economy/comp-building behavior

**Should have (competitive differentiators):**
- Zoo theme with animal personality (free differentiation via art/sound)
- Simplified lobby (4-5 players → 15-20 min games vs TFT's 25-35 min)
- Streamlined item system (6 components vs TFT's 8, ~15 items vs 36+)
- AI difficulty tiers (Easy/Normal/Hard for replayability)
- Combat speed controls (1x/2x/4x — single-player advantage)
- Tutorial/guided first game (addresses steep learning curve)

**Defer (v2+):**
- Augment system (TFT's most complex feature, adds cognitive load)
- Narrative/progression wrapper ("Build your zoo" meta-game)
- Habitat terrain bonuses (adds balance complexity)
- Expanded roster (30-40 animals — balance first 20 before expanding)
- Mobile support (responsive design, touch controls, performance optimization)
- Ranked/competitive ladder (requires accounts, matchmaking, rating system)

### Architecture Approach

The architecture follows a strict layered model: **Data Layer** (GameState, UnitPool, PlayerState) → **Game Logic Layer** (ShopManager, CombatResolver, TraitEngine, AIController) → **Core Systems Layer** (HexGrid, UnitFactory, ItemSystem) → **Event Bus** (decouples all systems) → **Presentation Layer** (BoardView, ShopView, HUD, CombatAnimator). Systems communicate through events, never direct calls. Game logic never imports Three.js. Rendering reads state and produces visuals but never writes to state.

The most critical pattern is **separation of simulation and presentation**: combat resolves as pure data (a log of events: "Unit A attacks Unit B for 50 damage at tick 12"), then plays back visually by a separate animator. The simulation runs instantly; the animation takes real time. This enables instant combat for AI-vs-AI, speed controls, replays, and unit testing without rendering.

**Major components:**
1. **GamePhaseManager (FSM):** Controls round flow (buy phase, combat phase, carousel, PvE). Master game clock. Emits phase transition events.
2. **HexGrid System:** Axial coordinate math, board state, placement validation, pathfinding (nearest enemy). Pure geometry with zero game-logic coupling.
3. **CombatResolver:** Simulates auto-combat as tick-based simulation. Produces event log. Deterministic, testable without rendering.
4. **ShopManager:** Generates shop offerings from shared UnitPool using weighted tier probabilities. Handles buy/sell/reroll, manages gold economy.
5. **TraitEngine:** Calculates active traits from board composition. Pure function: recalculates from scratch on board change rather than incrementally modifying.
6. **UnitFactory:** Creates unit instances from data definitions. Handles 3-copy star upgrades with stat multipliers.
7. **ItemSystem:** Manages item inventory, combining two components into completed items, equipping to units.
8. **AIController:** Bot decision-making (what to buy, where to place, when to reroll/level). Rule-based heuristics per difficulty tier.
9. **BoardView (Three.js):** Renders 3D hex board, unit sprite planes, drag-and-drop placement via raycasting.
10. **CombatAnimator:** Reads combat log from CombatResolver, replays events as Three.js animations over time with delta-time interpolation.

**Project structure:**
```
src/
├── core/         # GameState, GamePhaseManager, EventBus, constants
├── systems/      # ShopManager, CombatResolver, TraitEngine, ItemSystem, UnitFactory, UnitPool, AIController
├── grid/         # HexMath, HexGrid, HexCoord (pure geometry, no game logic)
├── rendering/    # SceneManager, BoardRenderer, UnitRenderer, CombatAnimator, InputHandler, AssetLoader
├── ui/           # ShopUI, TraitPanel, PlayerHUD, Scoreboard, ItemBench (DOM overlays)
├── data/         # units.ts, traits.ts, items.ts, rounds.ts (static definitions)
├── ai/           # strategies.ts, evaluation.ts
└── main.ts       # Entry point
```

### Critical Pitfalls

Research identified 7 critical pitfalls from TFT production bugs, Three.js ecosystem patterns, and indie auto-battler post-mortems:

1. **Non-deterministic combat:** Using `Math.random()` without seeding, relying on object iteration order, or mixing timing-dependent logic into game state produces unreproducible bugs. **Prevention:** Seeded PRNG for all combat randomness. Separate simulation from rendering. Explicit tie-breaking rules. Never use `Date.now()` or frame deltas in game logic.

2. **Hex coordinate system mismatches:** Starting with offset coordinates (col/row) creates parity-dependent direction vectors. Every algorithm needs odd/even branches. Mixing coordinate systems creates conversion errors at boundaries. **Prevention:** Use axial (q, r) coordinates as canonical from the start. Convert to/from pixels only at rendering boundary. Unit test hex math in isolation before any game logic.

3. **Coupled state/rendering:** Game logic embedded in Three.js scene graph manipulation. Shop modifies 3D objects directly. Combat damage calculated inside animation callbacks. **Prevention:** Three distinct layers: Game State (pure data), Game Logic (operates on state), Rendering (reads state). Communication flows one way: Logic mutates State, Rendering reads State. Validate by running combat in Node.js without Three.js.

4. **Unit pool probability bugs:** TFT's shared pool (all players draw from same bag) has complex probability calculations, pool depletion tracking, and shop roll odds by level. Implementing any step incorrectly warps the economy. **Prevention:** Implement pool as concrete data structure (Map of unit ID to count). Two-step roll: `rollTier(level) → costTier`, then `rollUnit(costTier, pool) → unitId`. Track pool mutations rigorously (buy removes, sell returns, 3-star merges remove correct count). Integration tests that verify pool invariants.

5. **Trait/synergy stacking bugs:** Trait bonuses stack incorrectly, interact unintentionally, or fail to activate/deactivate when units change. Order-dependent bugs from imperative stat modifications. **Prevention:** Make trait calculation a pure function: `calculateTraitBonuses(boardUnits) → Map<TraitId, { count, tier, bonuses }>`. Always recalculate from scratch. Define stacking model explicitly (additive vs multiplicative). Combinatorial tests for every trait pair.

6. **Three.js memory leaks:** Every `Texture`, `Geometry`, `Material` allocates GPU memory that persists until explicitly `.dispose()`d. Units created/destroyed every round leak if not disposed. **Prevention:** Resource manager that tracks every allocated Three.js resource. `destroyUnit(unitMesh)` function that disposes geometry, material, and texture. Reuse materials/textures via caching. Monitor `renderer.info.memory` during dev.

7. **Frame-rate-dependent combat:** Animation completion triggers game logic ("deal damage when attack finishes"), meaning combat outcomes change with frame rate. 30 FPS units attack half as often as 60 FPS. **Prevention:** Combat simulation runs on fixed-timestep ticks (60/sec), independent of rendering. Simulation produces event log. Rendering reads log and plays at whatever frame rate available using delta time. Backgrounded tabs complete instantly, fast-forward on return.

## Implications for Roadmap

Based on research, suggested phase structure follows the dependency chain documented in ARCHITECTURE.md. The build order respects three principles: foundation first (infrastructure that every feature needs), playable increments (each step produces visible progress), and complexity last (AI and special rounds require all other systems working).

### Phase 1: Foundation & Core Architecture
**Rationale:** EventBus, GameState, HexGrid, and Three.js setup are infrastructure every feature depends on. Building these first prevents rework. Hex math is pure geometry with zero dependencies — must be correct before combat/UI/AI build on top.

**Delivers:**
- Event bus and state management infrastructure
- Hex grid math (axial coordinates, neighbors, distance, pathfinding) with unit tests
- Three.js scene setup with 3D hex board rendering
- Camera, lighting, basic interaction (raycasting)

**Addresses:**
- Critical Pitfall #2 (hex coordinate bugs) — axial coords from day one, tested before use
- Critical Pitfall #3 (coupled state/rendering) — architecture enforces separation from the start
- Critical Pitfall #7 (frame-rate-dependent combat) — simulation/rendering split established

**Avoids:**
- Foundation-level architectural decisions that are expensive to change later
- Coordinate system bugs that cascade into every subsequent system
- Tight coupling between Three.js and game logic

### Phase 2: Units, Economy, and Shop
**Rationale:** Core gameplay loop starts here. Shop system requires unit definitions, UnitPool, and economy calculations. This is the primary interaction point — players earn gold, buy units, see them on board. Dependencies: Phase 1's state management and hex grid for placement.

**Delivers:**
- Unit data definitions (20 zoo animals with stats, traits, abilities)
- UnitFactory and UnitPool (shared bag mechanic)
- ShopManager: shop generation, buy/sell/reroll, gold economy (income, interest, streaks)
- XP/leveling system (level → board slots and shop tier odds)
- Unit rendering as 2D sprite planes on 3D board
- Bench system (9 slots) for holding units
- Star upgrade system (3 copies → 2-star with stat doubling)
- Drag-and-drop unit placement (raycasting from Three.js to hex coords)

**Uses:**
- Three.js `PlaneGeometry` + `TextureLoader` for 2D sprites on 3D board
- Zustand stores for player state (gold, XP, level, bench, board)
- honeycomb-grid for hex coordinate validation during placement
- UnitPool as shared bag (buy removes from pool, sell returns)

**Implements:**
- ShopManager (game logic component)
- UnitFactory (core system)
- UnitRenderer (presentation layer)
- ShopUI (DOM overlay)

**Addresses:**
- Critical Pitfall #4 (unit pool bugs) — pool as concrete data structure, two-step roll algorithm, rigorous mutation tracking
- Feature set: shop, economy, bench, star upgrades (table stakes features)

**Avoids:**
- Hardcoding unit stats in component files (use data-driven `data/units.ts`)
- Creating new Three.js meshes per unit per round (implement resource pooling)

### Phase 3: Traits and Synergies
**Rationale:** Synergies make composition matter. Without traits, units are just stat blocks. TraitEngine depends on UnitFactory (units have trait definitions) and board state (which units are fielded). This adds strategic depth without new mechanics — just bonus calculations.

**Delivers:**
- Trait data definitions (Habitat: Savanna/Jungle/Ocean/Arctic; Species: Predator/Herbivore/Bird/Reptile)
- TraitEngine: calculates active traits from board composition, applies bonuses at thresholds
- TraitPanel UI showing active synergies with tier indicators (2/4/6 thresholds)
- Recalculation on board change events (buy, sell, merge, reposition)

**Uses:**
- Pure function pattern: `calculateTraitBonuses(boardUnits) → Map<TraitId, { count, tier, bonuses }>`
- Event bus subscriptions: `UNIT_PLACED`, `UNIT_PURCHASED`, `UNIT_SOLD` → recalculate
- game-icons.net SVG icons color-coded by habitat (green=Jungle, yellow=Savanna, blue=Ocean, white=Arctic)

**Implements:**
- TraitEngine (system)
- TraitPanel (UI component)

**Addresses:**
- Critical Pitfall #5 (trait stacking bugs) — pure function recalculation, explicit stacking model, combinatorial tests
- Feature set: trait/synergy system (table stakes)

**Avoids:**
- Incremental trait updates (recalculate from scratch every time)
- Order-dependent stat application (define explicit order: base → flat → percentage)

### Phase 4: Combat System
**Rationale:** The other half of the game loop. CombatResolver depends on HexGrid (pathfinding, targeting), UnitFactory (unit stats/abilities), and TraitEngine (bonuses applied in combat). This is the most complex system but fully testable in isolation because simulation is separated from rendering.

**Delivers:**
- CombatResolver: tick-based simulation producing event log (move, attack, ability, damage, death events)
- Combat event log structure: `{ tick, type, sourceId, targetId?, value?, position? }`
- Targeting AI (nearest enemy), movement (pathfinding toward target), attack (damage calculation)
- Mana system (units generate mana on attacks, cast abilities at threshold)
- Ability resolution (20 unique animal abilities)
- Combat outcome: damage to losing player's HP based on surviving units + stage scaling
- CombatAnimator: reads event log, plays back as Three.js animations with tweening
- Health bars above units (DOM overlays or Three.js CSS2DRenderer)
- Damage numbers floating on hit
- Death animations

**Uses:**
- @tweenjs/tween.js for unit movement between hexes, attack animations, ability VFX
- Seeded PRNG (mulberry32 or xoshiro128) for all combat randomness
- Fixed timestep (60 ticks/sec) independent of rendering frame rate
- honeycomb-grid pathfinding for movement toward targets

**Implements:**
- CombatResolver (game logic)
- CombatAnimator (presentation)
- Ability effects system (game logic + VFX)

**Addresses:**
- Critical Pitfall #1 (non-deterministic combat) — seeded PRNG, deterministic event ordering, no frame-rate dependency
- Critical Pitfall #7 (frame-rate-dependent animations) — simulation/animation separation with event log playback
- Feature set: auto-combat, abilities, health/damage system (table stakes)

**Avoids:**
- Mixing combat simulation with animation code (render loop never modifies game state)
- Using `Math.random()` without seeding (store seed per round for replay)
- Frame-delta-dependent logic (combat ticks at fixed 60 Hz)

### Phase 5: Items and Game Flow
**Rationale:** Items add the second progression axis. GamePhaseManager orchestrates the full round loop (buy → combat → results → next round). PvE rounds provide item drops and pacing breaks. Dependencies: all previous systems must work because the game loop integrates everything.

**Delivers:**
- Item data definitions (~6 components: Claw, Shell, Feather, Fang, Scale, Horn)
- Item combining logic (2 components → 1 completed item, ~15 total recipes)
- ItemSystem: inventory management, combining, equipping to units (max 3 per unit)
- Item stat modifiers applied in combat (attack damage, defense, speed, mana, special effects)
- PvE rounds: scripted enemy waves (wild animals, zookeepers) with guaranteed item drops
- GamePhaseManager FSM: BUY → COMBAT → RESOLVE → PVE (every N rounds) → CLEANUP → next round
- Round timer for buy phase (30 seconds)
- Stage/round counter UI
- Item bench UI (drag-and-drop item combining and equipping)
- Win/loss screen with final placement

**Uses:**
- Item combination lookup table (2D map: component1 × component2 → result item or null)
- Kyrise's 16x16 RPG Icon Pack for item icons
- EventBus: `PHASE_CHANGED`, `COMBAT_COMPLETE`, `ITEM_DROPPED`, `ITEM_EQUIPPED`
- Kenney UI Pack elements for item bench and shop panels

**Implements:**
- ItemSystem (game logic)
- GamePhaseManager (core orchestrator)
- ItemBench UI (DOM overlay)
- PvE encounter definitions (data)

**Addresses:**
- Feature set: item system, PvE rounds, round-based flow (table stakes)
- Phase FSM prevents "what phase are we in?" bugs

**Avoids:**
- Items that cannot be unequipped (once placed, permanent — intentional punishing design)
- Invalid item combinations destroying components (return components if recipe doesn't exist)

### Phase 6: AI Opponents and Polish
**Rationale:** AI is the most complex and least fundamental. It requires all other systems working (shop, economy, placement, traits, combat). Building AI last prevents blocked progress and lets you iterate on core mechanics first. Polish pass adds UX improvements identified in pitfalls research.

**Delivers:**
- AIController with rule-based heuristics per difficulty tier:
  - Easy: random builds, poor economy management
  - Normal: follows meta compositions loosely, decent economy
  - Hard: optimized economy, contests popular units, pivots based on board strength
- AI decision loop during buy phase: evaluate board strength, decide reroll/level/buy, place units with positioning logic
- AI trait awareness (builds toward synergy thresholds)
- Scouting UI (tab through opponent boards to see their composition)
- Scoreboard showing all players' HP, level, and streak
- Combat speed controls (1x/2x/4x buttons)
- Damage recap after combat (which units dealt most damage)
- Carousel rounds (simplified selection screen, lowest HP picks first)
- Tutorial prompts for first game ("This is the shop", "Place units here", "Traits activate at thresholds")
- Asset polish: animal sprite animations (idle/attack/death), VFX particles, UI transitions
- Performance optimizations: Three.js resource disposal, texture atlasing, InstancedMesh for repeated units
- Final balancing pass: unit stats, trait bonuses, item effects, economy values

**Uses:**
- AI evaluation heuristics: board strength = sum(unit stats × star level × synergy multipliers)
- game-icons.net for trait/synergy icons
- Kenney Particle Pack + PIPOYA VFX for combat effects
- PixelLab.ai or hand-sourced sprites for animal animations

**Implements:**
- AIController (game logic)
- Scouting UI (DOM overlay)
- Scoreboard UI (DOM overlay)
- Tutorial system (UI prompts + event triggers)

**Addresses:**
- Feature set: AI opponents, scouting, carousel, tutorial (table stakes + differentiators)
- UX pitfalls: trait activation feedback, shop unit count indicators, combat pacing

**Avoids:**
- AI that makes nonsensical decisions (test in 10 playtests, verify coherent compositions)
- Performance degradation after 15+ rounds (monitor `renderer.info.memory`, dispose resources)

### Phase Ordering Rationale

The order follows documented dependency chains from ARCHITECTURE.md:
- **Foundation first:** EventBus, GameState, HexGrid, Three.js are infrastructure needed by everything. Building them first prevents architectural rework.
- **Playable increments:** Phase 1 shows board. Phase 2 lets you buy/place. Phase 3 adds synergies. Phase 4 runs combat. Phase 5 completes the loop. Phase 6 adds AI. You never go more than one phase without visible progress.
- **Complexity last:** AI and special rounds are most complex and require all other systems. Deferring them prevents blocked progress and enables core mechanic iteration.

The hex coordinate system (Phase 1) must be axial from the start — offset coordinates cause cascading bugs in combat, targeting, abilities, and UI. The simulation/rendering split (Phase 1 + Phase 4) is critical for determinism, testability, and speed controls. The unit pool shared bag mechanic (Phase 2) is central to strategic depth and cannot be bolted on later. TraitEngine (Phase 3) must use pure function recalculation to avoid stacking bugs. GamePhaseManager (Phase 5) orchestrates everything, so it comes after all individual systems work.

### Research Flags

**Phases needing deeper research during planning:**
- **Phase 4 (Combat System):** Ability design for 20 unique animals needs creative input. Combat balancing (damage formulas, mana rates, targeting priority) will require iteration. Consider `/gsd:research-phase` for ability mechanics and balancing formulas once core combat simulation works.
- **Phase 6 (AI Opponents):** AI evaluation heuristics and decision-making are domain-specific. If AI feels broken during testing, consider `/gsd:research-phase` for AI strategy patterns in auto-battlers (contested units, pivot conditions, economy optimization).

**Phases with standard patterns (skip research-phase):**
- **Phase 1 (Foundation):** Three.js setup, hex grid math, event bus are well-documented. Red Blob Games hex algorithms are canonical. No additional research needed.
- **Phase 2 (Shop/Economy):** TFT's shop system is thoroughly documented. Unit pool mechanics, gold economy formulas, and star upgrades are established patterns with reference implementations.
- **Phase 3 (Traits):** Synergy calculations are pure math. Threshold-based bonuses are standard (TFT, Dota Auto Chess). Implementation is straightforward once stacking model is defined.
- **Phase 5 (Items/Flow):** Item combining (lookup table), FSM for game phases, PvE encounter scripting are standard game dev patterns. No novel research needed.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Three.js ^0.182.0 confirmed via npm. Zustand vanilla, Vite, honeycomb-grid, tween.js all verified. Official docs and community patterns aligned. Version compatibility checked. |
| Features | HIGH | Auto-battler genre well-established with thorough TFT documentation. Table stakes features confirmed across multiple sources (TFT wiki, BunnyMuffins guides, Riot dev blogs). Feature dependencies mapped. MVP definition clear. |
| Architecture | HIGH | Simulation/rendering separation is documented best practice (Game Programming Patterns, Chickensoft architecture, Gaffer on Games). Project structure based on successful Three.js patterns. Dependency chain verified with TFT production architecture. |
| Pitfalls | MEDIUM-HIGH | 7 critical pitfalls sourced from Riot bug blogs, Three.js GitHub issues, Red Blob Games, and indie post-mortems. Determinism, hex math, and memory leaks are well-documented. Trait stacking and unit pool bugs based on pattern synthesis across sources. |

**Overall confidence:** HIGH

The core technical stack (Three.js + TypeScript + Vite) is current-generation stable with verified versions. The auto-battler genre is mature with 5+ years of production data from TFT, thorough community documentation, and multiple indie implementations to reference. The architectural patterns (event-driven, simulation/rendering split, data-driven content) are established game dev best practices with authoritative sources.

The only MEDIUM confidence area is pitfall specificity — while the 7 critical pitfalls are well-supported, some details are synthesized from multiple indie project experiences rather than single authoritative sources. For example, trait stacking bugs are inferred from AAAI academic research on auto-battler balance complexity combined with general game programming patterns, not a specific "here's how TFT's trait system broke" case study.

### Gaps to Address

**Asset sourcing uncertainty:** Animal sprite research (ANIMAL_SPRITES.md) shows no single pack covers all 20 zoo animals with consistent style and full battle animations (idle/attack/death). 7 of 20 animals have free attack+death animations; 13 of 20 have idle/walk; 2 of 20 (Zebra, Hyena) not found at all. **Resolution:** Budget $12-25 for PixelLab.ai to generate missing animals in consistent style, or mix LPC + ToffeeCraft packs and accept style inconsistency for MVP. Address asset pipeline in Phase 2 when UnitRenderer is implemented.

**Combat ability design:** Research identifies that each animal needs one ability, but specific ability mechanics (AOE radius, stun duration, damage scaling, mana costs) require game design input not found in reference materials. TFT ability data exists but is fantasy-themed (not animal-themed). **Resolution:** Define ability design principles early in Phase 4 planning. Use TFT ability archetypes (single-target nuke, AOE stun, backline assassin, tank sustain, buff allies) as templates, then theme to animal behaviors (eagle dive, elephant charge, porcupine reflect, etc.).

**Balancing surface area:** With 20 units × 2 trait axes × 8 traits × 15 items, the balancing space is large. Research shows AAAI papers on auto-battler optimization frameworks, but no actionable balancing methodology. **Resolution:** Start with TFT reference values (HP ranges by cost tier, attack damage scaling, trait bonus percentages) and iterate based on playtesting. Expect Phase 6 balancing pass to extend 1-2 weeks beyond initial implementation. Consider data-driven balance tools (CSV-editable unit stats, trait bonuses, item effects) to enable rapid iteration without code changes.

**Three.js sprite animation details:** STACK.md documents UV offset animation pattern for sprite sheets, but implementation details (frame timing, atlas layout, billboard orientation) need validation during Phase 2. **Resolution:** Prototype sprite animation in Phase 1 setup. Test with 2-3 sample animals before committing to full asset pipeline. Reference Three.js fundamentals sprite examples and InstancedSprite mesh patterns.

## Sources

### Primary (HIGH confidence)

**Stack research:**
- Three.js npm package v0.182.0 — current stable version verification
- Zustand npm package v5.0.11 + vanilla store docs — API patterns
- Vite release notes v7.3.1 — version + Node requirements
- honeycomb-grid npm v4.1.5 + GitHub — hex math library
- @tweenjs/tween.js npm v25.0.0 — Three.js integration patterns
- TypeScript 5.9.3 release notes — stable version, avoid 6.0 beta
- Red Blob Games: Hexagonal Grids — canonical hex coordinate algorithms

**Features research:**
- Teamfight Tactics Wikipedia + League Wiki — genre definition, core mechanics
- TFT Fundamentals by BunnyMuffins — economy, shop odds, leveling
- TFT Economy Guide by Tacter — interest, streaks, gold optimization
- TFT Item System (League Wiki) — component combining, recipes
- Dota Auto Chess fundamentals (SteelSeries) — synergy systems, class/race traits
- Auto-Battler Development Guide (iLogos) — genre requirements

**Architecture research:**
- Red Blob Games: Hexagonal Grids — hex coordinate implementation
- Game Programming Patterns: Event Queue — event-driven decoupling
- Game Programming Patterns: State — FSM for game phases
- TFT Galaxies Systems Update (Riot dev blog) — official architecture insights
- Auto-Battle Framework Documentation — reference implementation

**Pitfalls research:**
- Riot Games Bug Blog: TFT Bugs and Patches — TFT production bugs, micropatching
- Three.js GitHub issues #23953, #8102 — memory leak patterns, ImageBitmap disposal
- Three.js Cleanup Fundamentals — resource disposal best practices
- Gaffer on Games: Floating Point Determinism — deterministic simulation challenges
- TFT Shop Odds and Pool Sizes (eloboost24.eu) — unit pool reference data
- LUDUS: Optimization Framework for Auto Battler Balance (AAAI) — synergy complexity research

**Asset research:**
- OpenGameArt: LPC Bears/Lions pack, LPC Wolf Animation, Animated Top-Down Creatures — animal sprites
- itch.io: ToffeeCraft Animal Mega Pack, finalbossblues Animals 2 — animated sprite packs
- Kenney.nl: Hexagon Pack (310 assets), UI Pack (430 assets), Particle Pack — board, UI, VFX assets
- game-icons.net: 4170+ SVG icons — trait/ability icons
- PixelLab.ai documentation — AI sprite generation capabilities

### Secondary (MEDIUM confidence)

- Three.js 2026 changes (utsubo.com) — WebGPU updates, API renames
- Zustand vanilla JS usage (Medium) — non-React patterns
- Vitest 2026 adoption (jeffbruchado.com.br) — testing standard
- ESLint v10 release notes — flat config requirement
- Chickensoft Game Architecture blog — state/rendering separation
- Three.js Performance Tips (Codrops 2025) — draw call optimization
- TFT 2026 Roadmap (Esports Insider) — future features
- Auto-Battling Design Critique (Medium/ggDigest) — genre analysis

### Tertiary (LOW confidence)

- Three.js sprite performance GitHub #7371 — FPS impact discussion
- InstancedSpriteMesh examples (three-kit.vercel.app) — optimization patterns
- CSS2DRenderer usage (waelyasmina.net) — HTML overlay integration
- three-SpriteMixer GitHub — sprite animation reference (unmaintained but pattern-relevant)

---
*Research completed: 2026-02-14*
*Ready for roadmap: yes*
