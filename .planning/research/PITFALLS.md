# Pitfalls Research

**Domain:** Browser-based auto-battler (TFT clone) with Three.js
**Researched:** 2026-02-14
**Confidence:** MEDIUM-HIGH (core pitfalls well-documented across TFT community, Riot engineering blog, Three.js ecosystem, and hex grid literature; some items based on synthesized patterns from multiple indie auto-battler projects)

## Critical Pitfalls

### Pitfall 1: Non-Deterministic Combat Producing Unreproducible Results

**What goes wrong:**
Combat outcomes vary between runs with the same board state. Units target differently, abilities resolve in inconsistent order, and damage calculations produce different results. Bugs become impossible to reproduce because replaying the same fight yields different outcomes. Players perceive the game as "random" or "unfair" rather than strategically meaningful.

**Why it happens:**
Developers use `Math.random()` without seeding, rely on object iteration order (which is not guaranteed in JS for integer keys), or introduce timing-dependent logic via `requestAnimationFrame` callbacks that leak into game state. Floating-point arithmetic across different browsers produces subtly different results. Combat resolution depends on frame timing rather than discrete ticks.

**How to avoid:**
- Use a seeded pseudo-random number generator (e.g., a simple mulberry32 or xoshiro128 implementation) for ALL combat randomness. Store the seed per round for replay.
- Separate the combat simulation from rendering entirely. The simulation should run as a series of discrete ticks with deterministic resolution order, independent of frame rate.
- Resolve simultaneous events with explicit tie-breaking rules (e.g., units sorted by board position, then by unit ID).
- Never use `Date.now()`, `performance.now()`, or frame deltas in game logic -- only in rendering.

**Warning signs:**
- "Weird" combat outcomes that nobody can explain or reproduce.
- Bug reports that cannot be replicated by developers.
- Different outcomes when the game tab is backgrounded (throttled `requestAnimationFrame`).
- Combat feels different at 30 FPS vs 60 FPS.

**Phase to address:**
Phase 1 (Core Architecture). The simulation-vs-rendering separation must be a foundational design decision. Retrofitting determinism onto a coupled system requires a rewrite.

---

### Pitfall 2: Hex Grid Coordinate System Mismatches Causing Cascading Bugs

**What goes wrong:**
Distance calculations, neighbor lookups, pathfinding, and targeting all produce incorrect results due to inconsistent coordinate handling. Units walk to wrong hexes, attack ranges are miscalculated, and AOE abilities hit unintended tiles. These bugs are subtle and interact -- fixing one breaks another.

**Why it happens:**
Developers start with offset coordinates (col/row) because they map intuitively to screen space and 2D arrays. But offset coordinates require parity-dependent direction vectors -- the neighbors of hex (0,0) differ from hex (0,1). Every algorithm needs separate branches for odd/even rows. Red Blob Games documents this extensively: "movement vectors depend on position parity" in offset systems. Developers then mix offset and cube coordinate math in different parts of the codebase, creating conversion errors at every boundary.

**How to avoid:**
- Use axial coordinates (q, r) as the canonical internal representation from the very start. Derive the third cube coordinate s = -q - r only when needed for algorithms.
- Convert to/from pixel (screen) coordinates only at the rendering boundary.
- Implement and unit-test the core hex math library in isolation before any game logic: neighbors, distance, line drawing, range queries, pixel-to-hex and hex-to-pixel conversions.
- Follow the Red Blob Games hex grid reference implementation precisely.

**Warning signs:**
- Separate code paths for odd vs. even rows in game logic (not just rendering).
- Distance calculations that are off by one in certain board regions.
- Units targeting diagonally-adjacent hexes incorrectly.
- Pathfinding that works in some board positions but not others.

**Phase to address:**
Phase 1 (Core Architecture / Board System). The hex coordinate system is the foundation for combat, movement, abilities, and UI. It must be correct and tested before any game logic is built on top.

---

### Pitfall 3: Tightly Coupled Game State and Rendering Creating Untestable Spaghetti

**What goes wrong:**
Game logic (unit stats, combat resolution, economy calculations, trait bonuses) becomes embedded in Three.js scene graph manipulation code. The shop modifies 3D objects directly. Combat damage is calculated inside animation callbacks. Trait bonuses are applied during sprite rendering. The result: game rules cannot be tested without rendering, balance changes require touching rendering code, and bugs in visual effects corrupt game state.

**Why it happens:**
In small prototypes, it is faster to put everything in the render loop. Three.js tutorials demonstrate this pattern. The game "works" early on, creating a false sense of progress. By the time the codebase grows, every system references `THREE.Mesh` objects and the scene graph.

**How to avoid:**
- Architect three distinct layers from day one:
  1. **Game State Layer**: Pure data objects. Units, boards, items, economy, traits. No Three.js imports. Fully testable with plain unit tests.
  2. **Game Logic Layer**: Operates on game state. Combat simulation, shop rolls, trait calculations, AI decisions. No rendering code.
  3. **Rendering Layer**: Reads game state and produces visuals. Three.js scene graph, sprites, animations, camera. Never writes to game state.
- Communication flows one way: Logic mutates State, Rendering reads State. Events or an observer pattern notify the rendering layer of state changes.
- Validate the architecture by writing tests: if you can run a full combat round in Node.js without Three.js, the separation is working.

**Warning signs:**
- Import of `three` in files that contain game rules or economy logic.
- Unit tests that require a canvas or WebGL context.
- Changing a damage formula requires modifying animation code.
- Combat outcomes depend on whether animations are playing.

**Phase to address:**
Phase 1 (Core Architecture). This is the single most important architectural decision. The template must enforce this separation in project structure (e.g., `src/game/` vs `src/rendering/`).

---

### Pitfall 4: Unit Pool and Shop Probability System Producing Broken Economy

**What goes wrong:**
The shared unit pool (all players draw from the same bag of units) has incorrect probability calculations, pool depletion tracking is buggy, or the shop roll odds do not match intended tier distributions by level. Players find units at wrong rates, 3-star upgrades are too easy or impossible, and the economy collapses because the cost-tier probability curve is wrong.

**Why it happens:**
TFT's shop system is deceptively complex. It involves: (1) a shared pool with fixed copies per unit per tier (e.g., 30 copies of each 1-cost), (2) a two-step roll: first pick cost tier based on player level odds, then pick a specific unit from remaining copies of that tier, (3) units on player boards and benches are removed from the pool, (4) sold units return to the pool, (5) the shop shows 5 units but they cannot duplicate what is already shown. Implementing even one of these steps incorrectly warps the entire economy. Riot's own TFT has had shop bugs where 3-starred units reappeared in the shop due to board state recognition timing issues.

**How to avoid:**
- Implement the pool as a concrete data structure (a Map of unit ID to remaining count), not as probability math.
- Write the two-step roll algorithm explicitly: `rollTier(level) -> costTier`, then `rollUnit(costTier, pool) -> unitId`. Unit test each step.
- Track pool mutations rigorously: buy removes from pool, sell returns to pool, 3-star merges remove the correct number of copies.
- Write integration tests that simulate full games and verify pool invariants (total copies never exceed starting amounts, no negative counts).
- Start with fixed odds tables from TFT reference data.

**Warning signs:**
- Players consistently hitting 3-star units too early (pool not depleting correctly).
- Certain units never appearing in shops (pool count went to zero erroneously).
- Shop offering units of tiers that should be unavailable at current level.
- Total unit count across all players + pool does not equal starting total.

**Phase to address:**
Phase 2 (Economy/Shop System). Must be implemented with thorough unit tests before AI opponents are added, since AI also draws from the same pool.

---

### Pitfall 5: Trait/Synergy System with Compounding Edge Cases

**What goes wrong:**
Trait bonuses stack incorrectly, interact in unintended ways, or fail to activate/deactivate properly when units are added/removed. A "Predator 4" bonus remains active after selling a unit, dropping to 3 Predators. Trait thresholds are checked at wrong times. Bonuses from one trait multiply with another in ways that break balance (e.g., Savanna gives +30% attack speed AND Predator gives +30% attack speed, but they multiply instead of add, giving +69% instead of +60%).

**Why it happens:**
Trait calculation is inherently combinatorial. With 2 trait axes (Habitat + Species) and ~8 trait types with multiple tiers, the interaction space is large. Developers implement traits as imperative stat modifications applied in sequence, creating order-dependent bugs. Recalculation on board change events is error-prone (add unit, remove unit, swap positions, star-up merge all trigger recalculation).

**How to avoid:**
- Make trait calculation a pure function: `calculateTraitBonuses(boardUnits) -> Map<TraitId, { count, tier, bonuses }>`. Always recalculate from scratch based on current board state rather than incrementally modifying.
- Define a clear stacking model: additive bonuses stack additively (base + bonus1 + bonus2), multiplicative bonuses stack multiplicatively (base * modifier1 * modifier2). Document which is which.
- Define stat application order explicitly: base stats -> flat bonuses -> percentage bonuses -> caps.
- Write combinatorial tests: every pair of traits that could be active simultaneously should be tested together.

**Warning signs:**
- Trait UI shows wrong counts after selling or merging units.
- Same board composition gives different combat results depending on the order units were placed.
- One particular trait combination is dramatically stronger than all others.
- Trait bonuses persist after all units of that trait are removed.

**Phase to address:**
Phase 2 (Unit/Trait System). Must be designed with the stacking model documented and tested before balancing begins. Balancing a buggy trait system is futile.

---

### Pitfall 6: Three.js Memory Leaks from Undisposed Resources

**What goes wrong:**
Memory usage grows continuously during a game session. After 15-20 rounds, the browser tab uses 500MB+ of memory, frame rate drops below 30 FPS, and eventually the tab crashes. This is especially severe on lower-end machines.

**Why it happens:**
Three.js does NOT automatically garbage-collect WebGL resources. Every `Texture`, `Geometry`, `Material`, and `RenderTarget` allocates GPU memory that persists until explicitly `.dispose()`d. In an auto-battler, units are created and destroyed every round (combat deaths, selling, buying). If their Three.js objects are removed from the scene but not disposed, GPU memory leaks. Specific known issues include: `Texture.dispose()` not closing `ImageBitmap` sources (must call `texture.source.data.close()` first), canvas textures requiring image replacement before disposal, and `WebGLRenderer` leaking GPU contexts if recreated.

**How to avoid:**
- Create a resource manager that tracks every allocated Three.js resource (textures, geometries, materials).
- Implement a `destroyUnit(unitMesh)` function that traverses the mesh tree and disposes all resources: `mesh.geometry.dispose()`, `mesh.material.dispose()`, `texture.dispose()`.
- Reuse materials and textures across units of the same type via a texture atlas or cached material pool.
- Monitor memory with `renderer.info.memory` (reports active geometries, textures) every frame during development.
- Set up a development-mode warning that fires if texture/geometry counts exceed a threshold.

**Warning signs:**
- `renderer.info.memory.textures` count increases each round and never decreases.
- Browser DevTools Memory profiler shows "detached HTMLCanvasElement" or growing heap.
- Frame rate degrades over time within a single game session.
- Game works fine for 5 rounds but stutters after 15.

**Phase to address:**
Phase 1 (Core Architecture / Rendering Layer). The resource lifecycle pattern must be established when the first unit sprite is rendered, not bolted on later.

---

### Pitfall 7: Frame-Rate-Dependent Combat Animations Hiding State Bugs

**What goes wrong:**
Combat animations (attacks, projectiles, ability effects) are implemented as imperative sequences in the render loop. On a 144Hz monitor, animations play too fast; on a backgrounded tab, they freeze or skip. Worse, animation completion triggers game logic (e.g., "deal damage when attack animation finishes"), meaning combat outcomes change with frame rate. A unit at 30 FPS attacks half as often as a unit at 60 FPS.

**Why it happens:**
The natural Three.js pattern is: render loop ticks, update animation progress, check if animation is "done," trigger game event. This couples animation duration to frame rate and makes game logic dependent on rendering. `requestAnimationFrame` is paused by browsers when tabs are backgrounded, freezing the game state.

**How to avoid:**
- Combat simulation runs on fixed-timestep ticks (e.g., 60 ticks/second), completely independent of rendering.
- The simulation produces an event log: `[{tick: 4, type: "attack", source: "unit3", target: "unit7", damage: 45}, ...]`.
- The rendering layer reads the event log and plays animations at whatever frame rate is available, using delta time (`THREE.Clock.getDelta()`) for smooth interpolation.
- If the tab is backgrounded, the simulation completes instantly; when the tab returns, the rendering layer can fast-forward or skip animations.

**Warning signs:**
- Combat takes longer on slower machines.
- Backgrounding and returning to the tab produces partially-resolved combat.
- Animations "skip" frames at lower FPS instead of interpolating.
- Combat unit attacks-per-second varies between machines.

**Phase to address:**
Phase 1 (Core Architecture) for the simulation/rendering split. Phase 3 (Combat System) for implementing the event log pattern.

---

## Technical Debt Patterns

Shortcuts that seem reasonable but create long-term problems.

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Storing game state in Three.js objects (e.g., `mesh.userData.hp = 100`) | Quick prototyping, no separate data model | Cannot test without renderer, cannot serialize, cannot run headless AI simulations | Never -- even prototypes should have a separate state object |
| Hardcoding unit stats in component files | Fast iteration on individual units | No single source of truth, balance changes require hunting across files, cannot generate data-driven UI | MVP only if you commit to extracting a data file within the same phase |
| Using `Math.random()` for combat | Simpler code, no PRNG library needed | Non-reproducible combat, impossible to implement replays or debug combat | Never -- seeded PRNG is trivial to implement |
| Skipping unit tests for hex math | Ship faster initially | Every subsequent system (combat, targeting, abilities, UI) inherits coordinate bugs | Never -- hex math is pure functions, testing is cheap |
| Implementing AI by copying the player systems with random inputs | AI "works" quickly | AI makes nonsensical decisions (buys units it cannot use, ignores synergies, hoards gold indefinitely), feels broken to players | Phase 1-2 prototype only; replace with intentional AI in Phase 4 |
| Using individual Three.js `Sprite` objects per unit | Simplest rendering approach | Each sprite is a separate draw call; 20+ units on board means 40+ draw calls for units alone (plus health bars, effects) | Acceptable for initial prototype, optimize with instancing or texture atlas in rendering polish phase |

## Performance Traps

Patterns that work at small scale but fail as the game grows.

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| Creating new `THREE.Mesh` + `THREE.Material` + `THREE.Texture` per unit per round | Works fine for 1-2 rounds | Pool/reuse meshes. Create a sprite factory that caches textures by unit type. | Round 10+ when accumulated undisposed resources cause GC pressure and GPU memory exhaustion |
| Recalculating all trait bonuses on every frame | Unnoticeable with 3 units | Recalculate only on board-change events (buy, sell, merge, reposition). Cache results. | 7+ units on board with 4+ active traits; each frame iterates all units x all traits |
| Running pathfinding (A*) for all units simultaneously at combat start | Imperceptible with 4v4 | Stagger pathfinding across ticks or use simpler "move toward nearest enemy" for most units. | 8v8 or larger boards; A* on hex grid with obstacles for 16 units in one frame causes 50ms+ stall |
| DOM-based UI overlays updated every frame | Smooth at 60 FPS with simple UI | Update DOM elements only when values change. Use `requestAnimationFrame` batching. Consider canvas-rendered UI for health bars. | Complex UI with gold, XP, traits panel, shop, all updating simultaneously causes layout thrashing |
| Sprite sheet animations with uncompressed PNG textures | Loads fine with 5 unit types | Use compressed texture formats (basis/KTX2), texture atlases, and power-of-2 dimensions. | 20 unit types with 4+ animation frames each; texture memory exceeds 256MB on integrated GPUs |

## Security Mistakes

Domain-specific security issues beyond general web security.

| Mistake | Risk | Prevention |
|---------|------|------------|
| Client-side economy validation only | Players modify gold/XP via browser console to buy unlimited units or level instantly | Treat the game state manager as the "server" -- all economy mutations must go through validated functions that check preconditions (have enough gold, shop has the unit, etc.) even in single-player |
| RNG seed exposed in client state | Players inspect the seed, predict shop rolls, and optimize play deterministically | For single-player this is low-risk, but if you ever add leaderboards, the seed must be server-generated. For now, document the risk. |
| Item combine recipes in client-readable data | Not a security risk for single-player | N/A for v1, but keep in mind if multiplayer is added later |

## UX Pitfalls

Common user experience mistakes in auto-battler games.

| Pitfall | User Impact | Better Approach |
|---------|-------------|-----------------|
| No visual feedback for trait activation/deactivation | Players cannot tell which synergies are active or why; they make suboptimal decisions without understanding the system | Show trait icons on the board frame, highlight active traits with tier indicators (bronze/silver/gold), animate activation when threshold is reached |
| Shop offers no indication of how close a unit is to star-up | Players must manually count units on board and bench to know if buying one more completes a 2-star or 3-star upgrade | Show unit count overlays on shop cards (e.g., "2/3" for 2 copies owned) |
| Combat resolves too fast to follow | Players cannot learn what happened or why they lost; the game feels like pure RNG | Pace combat so individual attacks are visible. Add a brief death animation. Consider a combat log or post-combat summary showing damage dealt by each unit |
| No preview of where units can be placed | Dragging a unit around the board with no hex highlighting makes placement frustrating | Highlight valid hex positions on hover/drag. Show occupied vs. available hexes clearly |
| Economy values not visible at a glance | Players miss interest thresholds or do not understand streak bonuses | Show current gold, interest earned next round, streak status, and XP progress in a persistent HUD. Use color coding for interest tiers (10g = +1, 20g = +2, etc.) |
| Carousel/PvE rounds with no tutorial or indication | New players have no idea what is happening during carousel rounds | Add minimal text prompts: "Pick an item!" "Fight the monsters!" -- even without a full tutorial system |

## "Looks Done But Isn't" Checklist

Things that appear complete but are missing critical pieces.

- [ ] **Combat system:** Often missing tie-breaking rules for simultaneous deaths -- verify that a round can end with both players' last units dying and the game handles it (draw? who takes damage?)
- [ ] **Shop system:** Often missing pool return on sell -- verify that selling a 2-star unit returns 3 copies to the pool (not 1)
- [ ] **Star-up merge:** Often missing item transfer -- verify that when 3 units merge into a 2-star, all items from the component units transfer to the result (with overflow handling if > 3 items)
- [ ] **Trait system:** Often missing recalculation on bench -- verify that benched units do NOT contribute to active traits, only board units
- [ ] **Economy:** Often missing interest cap -- verify that interest is capped at +5 gold per round (at 50g) and does not scale further
- [ ] **AI opponents:** Often missing "ghost" army handling -- verify what happens when a player is eliminated: their board state must persist as a "ghost" opponent for remaining players to fight
- [ ] **Board:** Often missing unit cap enforcement -- verify that placing a unit when at max capacity triggers either a bench overflow (unit stays on bench) or a forced sell
- [ ] **Item combining:** Often missing invalid-combination handling -- verify that placing two components that do not form a valid recipe does NOT destroy either component

## Recovery Strategies

When pitfalls occur despite prevention, how to recover.

| Pitfall | Recovery Cost | Recovery Steps |
|---------|---------------|----------------|
| Non-deterministic combat | HIGH | Requires extracting all game logic from render loop into a pure simulation layer. Typically 1-2 weeks of refactoring for a mid-size codebase. |
| Hex coordinate bugs | MEDIUM | Rewrite hex math module (pure functions, well-tested). Update all callers. Usually 2-3 days if game logic is decoupled from rendering. |
| Coupled state/rendering | HIGH | This is a partial rewrite. Extract game state objects, introduce event system, redirect all rendering to read from state. 2-4 weeks depending on coupling depth. |
| Pool/shop probability errors | LOW-MEDIUM | Fix the pool data structure and roll algorithm. Write comprehensive tests. Usually 1-2 days if the shop system is isolated. |
| Trait stacking bugs | MEDIUM | Rewrite trait calculation as a pure function. Takes 2-3 days. The harder part is re-testing all balance after the fix. |
| Three.js memory leaks | MEDIUM | Audit all resource creation points, add dispose calls, implement resource manager. 3-5 days. Tedious but straightforward. |
| Frame-rate-dependent combat | HIGH | Same recovery as non-deterministic combat -- requires simulation/rendering separation. |

## Pitfall-to-Phase Mapping

How roadmap phases should address these pitfalls.

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| Non-deterministic combat | Phase 1: Core Architecture | Run combat simulation 100x with same seed; verify identical outcomes. Run headless (no rendering). |
| Hex coordinate bugs | Phase 1: Board System | Unit test suite covering all hex math functions: neighbors at edges, distances across full board, pathfinding with obstacles |
| Coupled state/rendering | Phase 1: Core Architecture | Can you `npm test` the game logic without a browser? If yes, separation works. |
| Pool/shop probability errors | Phase 2: Economy/Shop | Integration test: simulate 1000 shop rolls, verify distribution matches expected odds within statistical tolerance |
| Trait stacking bugs | Phase 2: Unit/Trait System | Test every trait pair combination at every tier; verify bonus calculations match design doc |
| Three.js memory leaks | Phase 1: Rendering Setup | After 20 rounds of unit creation/destruction, `renderer.info.memory.textures` stays constant |
| Frame-rate-dependent combat | Phase 1 + Phase 3: Architecture + Combat | Run combat at 30 FPS and 144 FPS; verify identical game outcomes and identical total damage dealt |
| AI making nonsensical decisions | Phase 4: AI System | Playtest 10 games; verify AI builds coherent team compositions and does not hoard gold past 50 |
| UX confusion (traits, shop, economy) | Phase 5: Polish/UX | Playtest with fresh eyes (someone who has not seen the game); can they understand the economy and traits within 2 rounds? |

## Sources

- [Riot Games Bug Blog: TFT Bugs and Patches](https://technology.riotgames.com/news/bug-blog-tft-bugs-and-patches) -- first-party documentation of TFT combat bugs, micropatching architecture, and data pipeline issues
- [Red Blob Games: Hexagonal Grids](https://www.redblobgames.com/grids/hexagons/) -- definitive reference on hex coordinate systems, common implementation errors, and algorithm patterns
- [Three.js Performance Tips (Codrops, 2025)](https://tympanus.net/codrops/2025/02/11/building-efficient-three-js-scenes-optimize-performance-while-maintaining-quality/) -- draw call optimization, texture management, rendering strategy
- [Three.js Memory Leak Issues (GitHub #23953, #8102)](https://github.com/mrdoob/three.js/issues/23953) -- documented disposal bugs with ImageBitmap textures and workarounds
- [Three.js Cleanup Fundamentals](https://threejsfundamentals.org/threejs/lessons/threejs-cleanup.html) -- proper resource disposal patterns
- [Chickensoft Game Architecture](https://chickensoft.games/blog/game-architecture) -- state/rendering separation patterns, repository pattern for domain logic
- [Gaffer on Games: Floating Point Determinism](https://gafferongames.com/post/floating_point_determinism/) -- deterministic simulation challenges and solutions
- [TFT Shop Odds and Pool Sizes](https://eloboost24.eu/blog/tft-set-14-shop-odds-champion-pool-roll-chances-guide) -- reference data for unit pool sizes and roll probability tables
- [LUDUS: Optimization Framework for Auto Battler Balance (AAAI)](https://ojs.aaai.org/index.php/AAAI/article/view/21550/21299) -- academic research on balance complexity in auto-battler synergy systems
- [Three.js Sprite Performance (GitHub #7371)](https://github.com/mrdoob/three.js/issues/7371) -- documented FPS impact of multiple sprite objects

---
*Pitfalls research for: Browser-based auto-battler (TFT clone) with Three.js*
*Researched: 2026-02-14*
