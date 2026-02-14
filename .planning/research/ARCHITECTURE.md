# Architecture Research

**Domain:** Browser-based single-player auto-battler (TFT clone)
**Researched:** 2026-02-14
**Confidence:** HIGH

## Standard Architecture

### System Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                        PRESENTATION LAYER                           │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────┐    │
│  │ BoardView│  │ ShopView │  │ HUD/UI   │  │ CombatAnimator   │    │
│  │ (Three.js│  │ (DOM/CSS)│  │ (DOM/CSS)│  │ (Three.js)       │    │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────────┬─────────┘    │
│       │              │            │                  │              │
├───────┴──────────────┴────────────┴──────────────────┴──────────────┤
│                         EVENT BUS                                   │
├─────────────────────────────────────────────────────────────────────┤
│                        GAME LOGIC LAYER                             │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────┐    │
│  │GamePhase │  │ Shop     │  │ Combat   │  │ AI Controller    │    │
│  │Manager   │  │ Manager  │  │ Resolver │  │ (Bot Players)    │    │
│  │ (FSM)    │  │          │  │          │  │                  │    │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────────┬─────────┘    │
│       │              │            │                  │              │
├───────┴──────────────┴────────────┴──────────────────┴──────────────┤
│                        CORE SYSTEMS LAYER                           │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────────────┐    │
│  │ HexGrid  │  │ Unit     │  │ Trait    │  │ Item System      │    │
│  │ System   │  │ Factory  │  │ Engine   │  │                  │    │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────────┬─────────┘    │
│       │              │            │                  │              │
├───────┴──────────────┴────────────┴──────────────────┴──────────────┤
│                         DATA LAYER                                  │
│  ┌───────────┐  ┌───────────┐  ┌───────────┐  ┌────────────────┐   │
│  │ GameState │  │ UnitPool  │  │ ItemPool  │  │ PlayerState[]  │   │
│  └───────────┘  └───────────┘  └───────────┘  └────────────────┘   │
└─────────────────────────────────────────────────────────────────────┘
```

### Component Responsibilities

| Component | Responsibility | Typical Implementation |
|-----------|----------------|------------------------|
| **GamePhaseManager** | Controls round flow: buy phase, combat phase, carousel, PvE. Owns the master game clock. | Finite state machine with states for each phase. Emits phase transition events. |
| **ShopManager** | Generates shop offerings, handles buy/sell/reroll, manages gold economy (income, interest, streaks). | Draws from shared UnitPool using weighted tier probabilities. Tracks per-player gold. |
| **CombatResolver** | Simulates auto-combat: targeting, damage, abilities, mana, death. Produces a combat log. | Tick-based simulation. Each tick: units acquire targets, attack, generate mana, cast abilities. |
| **AIController** | Makes decisions for bot players: what to buy, where to place, when to reroll/level. | Rule-based heuristics per difficulty tier. Runs during buy phase before combat. |
| **HexGrid** | Hex coordinate math, board state, placement validation, pathfinding (nearest enemy). | Axial coordinates (q, r). Provides neighbor lookup, distance calc, A* pathfinding. |
| **UnitFactory** | Creates unit instances from data definitions. Handles star-level upgrades (3 copies = star up). | Factory pattern reading from unit data registry. Clones stats, applies star multipliers. |
| **TraitEngine** | Calculates active traits from board composition. Applies/removes synergy bonuses when composition changes. | Counts traits across player's board, checks thresholds, applies stat modifiers. |
| **ItemSystem** | Manages item inventory, combining two components into a completed item, equipping to units. | Combination lookup table. Items as stat modifier objects attached to units. |
| **BoardView** | Renders the 3D hex board, unit sprites, drag-and-drop placement. | Three.js scene with hex tile meshes and sprite planes. Raycasting for interaction. |
| **ShopView** | Renders shop UI, gold display, level/XP bar, reroll button. | DOM overlay on the Three.js canvas. Reads from ShopManager state. |
| **HUD/UI** | Renders player HP, trait panel, scoreboard, round counter, item bench. | DOM elements positioned around the canvas. |
| **CombatAnimator** | Plays combat visually: unit movement, attack animations, ability VFX, health bar updates. | Reads combat log from CombatResolver, replays events as Three.js animations over time. |
| **GameState** | Central data store. Current round, phase, all player states. | Plain object/class. Single source of truth. Modified only through manager methods. |
| **UnitPool** | Shared pool of available units (TFT's "bag" mechanic). Units removed when bought, returned when sold. | Array of unit IDs per tier. Ensures competition for popular units across all players. |
| **PlayerState** | Per-player data: gold, HP, XP, level, board, bench, items, streak. | One instance per player (1 human + 3-4 AI). |

## Recommended Project Structure

```
src/
├── core/                   # Pure game logic (no rendering)
│   ├── GameState.ts         # Central state container
│   ├── GamePhaseManager.ts  # FSM controlling round flow
│   ├── EventBus.ts          # Pub/sub event system
│   └── constants.ts         # Game balance numbers, tier odds, etc.
├── systems/                # Domain systems (no rendering)
│   ├── ShopManager.ts       # Shop, gold, economy
│   ├── CombatResolver.ts    # Auto-combat simulation
│   ├── TraitEngine.ts       # Synergy calculation
│   ├── ItemSystem.ts        # Item combining and equipping
│   ├── UnitFactory.ts       # Unit creation and star upgrades
│   ├── UnitPool.ts          # Shared unit bag
│   └── AIController.ts      # Bot decision-making
├── grid/                   # Hex grid math and board logic
│   ├── HexMath.ts           # Axial coords, neighbors, distance
│   ├── HexGrid.ts           # Board state, placement, pathfinding
│   └── HexCoord.ts          # Coordinate type/class
├── rendering/              # Three.js presentation
│   ├── SceneManager.ts      # Three.js scene, camera, renderer setup
│   ├── BoardRenderer.ts     # Hex tile meshes, board visuals
│   ├── UnitRenderer.ts      # 2D sprite planes for animals
│   ├── CombatAnimator.ts    # Combat playback animations
│   ├── InputHandler.ts      # Raycasting, drag-and-drop
│   └── AssetLoader.ts       # Texture/sprite loading
├── ui/                     # DOM-based UI overlays
│   ├── ShopUI.ts            # Shop panel
│   ├── TraitPanel.ts        # Active synergies display
│   ├── PlayerHUD.ts         # HP, gold, level, round info
│   ├── Scoreboard.ts        # All players HP overview
│   └── ItemBench.ts         # Item inventory UI
├── data/                   # Static game data (balance, definitions)
│   ├── units.ts             # Animal definitions: stats, traits, abilities
│   ├── traits.ts            # Trait definitions: thresholds, bonuses
│   ├── items.ts             # Item definitions: stats, combinations
│   └── rounds.ts            # Round structure: PvE waves, carousel timing
├── ai/                     # AI strategy definitions
│   ├── strategies.ts        # Bot behavior profiles
│   └── evaluation.ts        # Board strength evaluation heuristics
├── types/                  # TypeScript type definitions
│   └── index.ts             # Shared interfaces and types
└── main.ts                 # Entry point: bootstrap everything
```

### Structure Rationale

- **core/ vs systems/:** Core owns the game clock and state container. Systems are the domain engines that read/write state. This separation means you can test any system by injecting a mock GameState.
- **grid/:** Isolated because hex math is pure geometry with zero game-logic coupling. This module could be extracted as a standalone library. Well-established algorithms exist (Red Blob Games is the canonical reference).
- **rendering/ vs systems/:** Hard wall between game logic and presentation. CombatResolver produces a combat log (data); CombatAnimator consumes it (visuals). This means combat can run at any speed, be tested without rendering, or be replayed.
- **ui/:** DOM elements separate from Three.js rendering. Auto-battlers have heavy UI (shop, traits, items, scoreboard) that is far easier to build with HTML/CSS than with 3D UI. The canvas handles the board; the DOM handles everything else.
- **data/:** Static definitions separated from runtime logic. Balance tuning happens here without touching system code. This is where you spend most of your time once systems work.
- **ai/:** Isolated because bot logic is the most likely area to iterate and expand. Keeping it separate from core systems prevents AI concerns from leaking into game rules.

## Architectural Patterns

### Pattern 1: Event Bus for System Decoupling

**What:** A central pub/sub message bus that all systems publish to and subscribe from. Systems never call each other directly.
**When to use:** For all cross-system communication. ShopManager emits `UNIT_PURCHASED`; TraitEngine listens and recalculates. CombatResolver emits `COMBAT_COMPLETE`; GamePhaseManager listens and transitions phase.
**Trade-offs:** Excellent decoupling and testability. Slightly harder to trace execution flow (follow events instead of function calls). For a project this size, the tradeoff is strongly worth it.

**Example:**
```typescript
// EventBus.ts
type EventHandler = (payload: any) => void;

class EventBus {
  private listeners: Map<string, EventHandler[]> = new Map();

  on(event: string, handler: EventHandler): void {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event)!.push(handler);
  }

  emit(event: string, payload?: any): void {
    const handlers = this.listeners.get(event) || [];
    for (const handler of handlers) handler(payload);
  }
}

// Usage: systems communicate through events, not direct calls
eventBus.on('UNIT_PURCHASED', (data) => {
  traitEngine.recalculate(data.playerId);
});

eventBus.on('COMBAT_TICK', (data) => {
  combatAnimator.playTick(data);
});
```

### Pattern 2: Finite State Machine for Game Phases

**What:** The game loop is a state machine where each state is a phase (BuyPhase, CombatPhase, CarouselPhase, PvEPhase). Transitions are triggered by timers or events.
**When to use:** For the master game flow. This is the backbone of the entire game loop.
**Trade-offs:** Clean phase boundaries prevent "what phase are we in?" bugs. Each phase knows exactly what systems are active. Slightly more ceremony than a simple if/else, but prevents an entire category of state-confusion bugs that plague game projects.

**Example:**
```typescript
// GamePhaseManager.ts
type Phase = 'BUY' | 'COMBAT' | 'CAROUSEL' | 'PVE' | 'GAME_OVER';

class GamePhaseManager {
  private currentPhase: Phase = 'BUY';
  private roundNumber: number = 1;

  transition(to: Phase): void {
    this.onExit(this.currentPhase);
    this.currentPhase = to;
    this.onEnter(to);
    eventBus.emit('PHASE_CHANGED', { phase: to, round: this.roundNumber });
  }

  private onEnter(phase: Phase): void {
    switch (phase) {
      case 'BUY':
        shopManager.generateShop();
        // Start buy phase timer (e.g., 30 seconds)
        break;
      case 'COMBAT':
        combatResolver.startCombat();
        break;
      case 'CAROUSEL':
        carouselManager.start();
        break;
    }
  }
}
```

### Pattern 3: Separation of Simulation and Presentation

**What:** Combat is resolved as pure data first (a log of events: "Unit A attacks Unit B for 50 damage at tick 12"), then played back visually by a separate animator. The simulation runs instantly; the animation takes real time.
**When to use:** For all combat. This is the single most important architectural decision for an auto-battler.
**Trade-offs:** More upfront work than coupling simulation to rendering. But it enables: instant combat resolution for AI-vs-AI rounds, combat replay, speed controls (1x/2x/skip), unit testing of combat without rendering, and deterministic combat for debugging.

**Example:**
```typescript
// CombatResolver.ts - pure logic, no rendering
interface CombatEvent {
  tick: number;
  type: 'MOVE' | 'ATTACK' | 'ABILITY' | 'DAMAGE' | 'DEATH' | 'MANA_GAIN';
  sourceId: string;
  targetId?: string;
  value?: number;
  position?: HexCoord;
}

class CombatResolver {
  resolve(teamA: Unit[], teamB: Unit[], grid: HexGrid): CombatEvent[] {
    const log: CombatEvent[] = [];
    let tick = 0;

    while (teamA.some(u => u.alive) && teamB.some(u => u.alive)) {
      for (const unit of [...teamA, ...teamB]) {
        if (!unit.alive) continue;
        // Target nearest enemy
        const target = this.findNearestEnemy(unit, grid);
        if (this.inRange(unit, target, grid)) {
          log.push({ tick, type: 'ATTACK', sourceId: unit.id, targetId: target.id, value: unit.attackDamage });
          // Apply damage, mana, etc.
        } else {
          const nextHex = this.pathToward(unit, target, grid);
          log.push({ tick, type: 'MOVE', sourceId: unit.id, position: nextHex });
        }
      }
      tick++;
    }
    return log;
  }
}

// CombatAnimator.ts - purely visual, reads the log
class CombatAnimator {
  async playback(log: CombatEvent[]): Promise<void> {
    for (const event of log) {
      await this.animateEvent(event); // Move sprites, show damage numbers, etc.
    }
  }
}
```

### Pattern 4: Data-Driven Game Content

**What:** All game content (units, traits, items, round structure) is defined as static data, not as code. Systems read data definitions at runtime.
**When to use:** For all game content. Animals, traits, items, and balance numbers should be editable without touching system code.
**Trade-offs:** Requires upfront schema design. But enables rapid balancing iteration and clean separation of "how systems work" from "what content exists."

**Example:**
```typescript
// data/units.ts
export const UNITS: UnitDefinition[] = [
  {
    id: 'lion',
    name: 'Lion',
    cost: 4,
    traits: ['savanna', 'predator'],
    stats: { hp: 850, attackDamage: 75, attackSpeed: 0.7, range: 1, mana: 80 },
    ability: {
      name: 'Roar',
      description: 'Stuns nearby enemies for 2s',
      manaCost: 80,
      effect: 'AOE_STUN',
      params: { radius: 2, duration: 2 }
    },
    starMultipliers: { hp: 1.8, attackDamage: 1.5 }
  },
  // ... 19 more animals
];
```

## Data Flow

### Round Loop Flow

```
┌──────────────────────────────────────────────────────────────┐
│                    GAME ROUND CYCLE                           │
│                                                              │
│  ┌─────────┐    ┌──────────┐    ┌─────────┐    ┌─────────┐  │
│  │  BUY    │───→│  COMBAT  │───→│ RESOLVE │───→│ CLEANUP │  │
│  │  PHASE  │    │  PHASE   │    │ OUTCOME │    │         │  │
│  └────┬────┘    └────┬─────┘    └────┬────┘    └────┬────┘  │
│       │              │              │              │        │
│  Player buys,   CombatResolver  Apply damage   Increment   │
│  places, sells  runs simulation to loser HP,   round,      │
│  rerolls, XPs.  → combat log.  update streaks. award gold. │
│  AI does same.  Animator plays  Check for      Generate    │
│  Timer expires. back visually.  elimination.   next shop.  │
│       │              │              │              │        │
│       └──────────────┴──────────────┴──────────────┘        │
│                         ↓ (repeat)                          │
│                    Next Round                                │
│                   (or GAME_OVER)                             │
└──────────────────────────────────────────────────────────────┘
```

### Key Data Flows

1. **Shop Purchase Flow:**
   ```
   Player clicks "Buy" in ShopUI
     → ShopManager.buyUnit(playerId, slotIndex)
       → UnitPool.remove(unitId)           // Remove from shared bag
       → UnitFactory.create(unitDef)        // Create unit instance
       → PlayerState.bench.add(unit)        // Add to player's bench
       → Check for triple (3 copies → star up)
       → EventBus.emit('UNIT_PURCHASED')
         → TraitEngine.recalculate()        // Update synergies
         → ShopUI.refresh()                 // Update gold display
         → BoardView.refresh()             // Show unit on bench
   ```

2. **Unit Placement Flow:**
   ```
   Player drags unit from bench to board hex
     → InputHandler detects drag-end on hex tile (raycasting)
       → HexGrid.isValidPlacement(hex, playerId)
       → PlayerState.moveUnit(unitId, fromBench, toHex)
       → EventBus.emit('UNIT_PLACED')
         → TraitEngine.recalculate()        // Synergies may change
         → BoardRenderer.updatePositions()  // Move sprite
         → TraitPanel.refresh()             // Update UI
   ```

3. **Combat Resolution Flow:**
   ```
   GamePhaseManager transitions to COMBAT
     → For each matchup (player vs opponent):
       → CombatResolver.resolve(teamA, teamB, grid)
         → Returns CombatEvent[] log
       → CombatAnimator.playback(log)       // Visual playback
       → Calculate damage to loser's HP
       → EventBus.emit('COMBAT_COMPLETE')
         → PlayerState.updateHP()
         → PlayerState.updateStreak()
         → Scoreboard.refresh()
   ```

4. **Trait Synergy Flow:**
   ```
   TraitEngine.recalculate(playerId)
     → Count traits from all board units
     → For each trait, check threshold (e.g., 2/4/6 Predators)
     → Remove old synergy buffs
     → Apply new synergy buffs to qualifying units
     → EventBus.emit('TRAITS_UPDATED')
       → TraitPanel.refresh()
       → UnitRenderer.updateStatBars()
   ```

5. **Star-Up (Triple) Flow:**
   ```
   On UNIT_PURCHASED or UNIT_PLACED:
     → UnitFactory.checkTriple(playerId, unitId)
       → Count copies of this unit on bench + board
       → If 3 found: merge into star-2 (or star-3)
         → Remove 2 copies, upgrade remaining
         → Transfer items from removed copies
         → EventBus.emit('UNIT_STARRED_UP')
           → UnitRenderer.playStarUpVFX()
           → TraitEngine.recalculate() (stats changed)
   ```

### State Management

```
GameState (single source of truth)
  ├── phase: Phase                    // Current game phase
  ├── round: number                   // Current round number
  ├── stage: { act: number, round: number }  // e.g., Stage 3-2
  ├── unitPool: UnitPool              // Shared bag of available units
  ├── itemPool: ItemPool              // Available item components
  └── players: PlayerState[]          // All players (human + AI)
        ├── id: string
        ├── hp: number                // Health points (start 100)
        ├── gold: number
        ├── xp: number
        ├── level: number             // Determines board size & shop odds
        ├── streak: number            // Win/loss streak for bonus gold
        ├── board: Map<HexCoord, Unit> // Units on the hex board
        ├── bench: Unit[]             // Units on the bench (up to 9)
        ├── items: Item[]             // Item components on item bench
        ├── shop: UnitDefinition[]    // Current 5 shop offerings
        └── isAlive: boolean
```

All state mutations flow through manager methods (ShopManager, CombatResolver, etc.), never through direct property assignment. The EventBus notifies listeners after mutations complete. This is not a full Redux/Flux pattern (that would be overkill here), but it follows the same principle: state changes are explicit and observable.

## Anti-Patterns

### Anti-Pattern 1: Coupling Combat Simulation to Rendering

**What people do:** Run combat frame-by-frame in the render loop, mixing damage calculations with sprite animations in the same update tick.
**Why it's wrong:** Makes combat untestable without a renderer. Makes AI-vs-AI matchups (which don't need to be shown) as expensive as the displayed fight. Makes speed controls (2x, skip) extremely difficult. Creates frame-rate-dependent combat outcomes.
**Do this instead:** Resolve combat as pure data (tick-based simulation producing a log), then play back the log visually. The simulation and presentation run on different timelines.

### Anti-Pattern 2: Hardcoding Game Balance in Logic

**What people do:** Scatter magic numbers throughout system code. `if (gold >= 2) { reroll(); gold -= 2; }` and `unit.hp *= 1.8` appear inline in combat and shop code.
**Why it's wrong:** Balance tuning requires hunting through logic code. Changing reroll cost means finding every `2` in ShopManager. Risk of inconsistency when the same value appears in multiple places.
**Do this instead:** Define all balance values in `data/` files and `constants.ts`. Systems read from data. `const REROLL_COST = CONSTANTS.REROLL_COST;` makes tuning a data change, not a code change.

### Anti-Pattern 3: God Object GameManager

**What people do:** Create a single `GameManager` class that owns shop logic, combat logic, UI updates, AI decisions, and state management. It grows to 2000+ lines.
**Why it's wrong:** Impossible to test individual systems. Every change risks breaking unrelated functionality. Multiple developers cannot work on different systems simultaneously.
**Do this instead:** Split into focused managers (ShopManager, CombatResolver, AIController) connected through the EventBus. Each system has a single responsibility and can be developed and tested in isolation.

### Anti-Pattern 4: Building UI in Three.js

**What people do:** Render shop buttons, gold counters, trait panels, and text labels as Three.js 3D objects or canvas textures.
**Why it's wrong:** 3D UI is dramatically harder to build, style, and make responsive than HTML/CSS. Text rendering in WebGL is poor. Click handling requires raycasting instead of native DOM events. Accessibility is nonexistent.
**Do this instead:** Use DOM overlays (HTML/CSS) for all UI elements. Reserve Three.js exclusively for the hex board, unit sprites, and combat animations. The canvas handles the game world; the DOM handles the interface.

### Anti-Pattern 5: Skipping the Unit Pool (Bag) Mechanic

**What people do:** Generate shop offerings purely randomly from the full unit list, ignoring that TFT uses a shared pool where buying a unit removes it from the available pool.
**Why it's wrong:** Without a shared pool, there is no strategic interaction between players competing for the same units. There's no "contested" vs "uncontested" composition. A core strategic dimension is lost.
**Do this instead:** Implement the shared UnitPool. When any player (human or AI) buys a unit, it is removed from the pool. When a unit is sold, it is returned. Shop offerings are drawn from the current pool. This is central to TFT's strategic depth.

## Integration Points

### Internal Boundaries

| Boundary | Communication | Notes |
|----------|---------------|-------|
| Game Logic <-> Rendering | EventBus (one-way: logic emits, rendering listens) | Rendering never mutates game state. It only reads state and listens for events. |
| Game Logic <-> UI (DOM) | EventBus + direct state reads | UI reads PlayerState for display, listens for events to know when to refresh. User input in UI calls manager methods. |
| Systems <-> Systems | EventBus | Systems do not import each other. ShopManager does not know TraitEngine exists. They communicate only through events. |
| Systems <-> Data | Direct import | Systems import from `data/` for definitions. This is intentionally direct, not event-driven. |
| InputHandler <-> Game Logic | Method calls via event handlers | Raycasting results are translated into game actions (buyUnit, placeUnit, sellUnit). |

### Rendering Integration

| Concern | Approach | Notes |
|---------|----------|-------|
| Three.js scene setup | Single SceneManager owns Scene, Camera, Renderer, animation loop | Created once at startup. Other rendering modules add objects to the scene. |
| Hex board rendering | BoardRenderer creates hex tile meshes, adds to scene | Flat hexagonal prisms or planes with hex textures. Highlight on hover via raycasting. |
| Unit sprites | UnitRenderer creates PlaneGeometry + sprite texture per unit | Billboarded planes (always face camera). Position matches hex coordinate. |
| Combat animations | CombatAnimator tweens unit positions, shows damage numbers | Uses requestAnimationFrame. Reads from combat log, plays events sequentially. |
| Camera | Fixed isometric-style camera, no orbit controls needed | Orthographic or perspective with fixed angle. Zoom in/out optional. |

## Build Order (Dependency Chain)

This is the critical output for roadmap planning. Systems must be built in an order that respects their dependencies.

### Dependency Graph

```
                    ┌──────────┐
                    │  main.ts │
                    │ (entry)  │
                    └────┬─────┘
                         │ depends on
           ┌─────────────┼─────────────┐
           ↓             ↓             ↓
    ┌────────────┐ ┌──────────┐ ┌────────────┐
    │ EventBus   │ │ GameState│ │ SceneManager│
    │            │ │          │ │ (Three.js)  │
    └─────┬──────┘ └────┬─────┘ └──────┬─────┘
          │              │              │
          │         depends on          │
          │              ↓              │
          │       ┌────────────┐        │
          │       │  HexGrid   │        │
          │       │  + HexMath │        │
          │       └──────┬─────┘        │
          │              │              │
          │         depends on     depends on
          │              ↓              ↓
          │       ┌────────────┐ ┌──────────────┐
          │       │ UnitFactory│ │BoardRenderer  │
          │       │ + UnitPool │ │+ UnitRenderer │
          │       └──────┬─────┘ └──────┬───────┘
          │              │              │
          │         depends on     depends on
          │         ┌────┴────┐         │
          │         ↓         ↓         │
          │  ┌──────────┐ ┌────────┐    │
          │  │  Shop     │ │  Trait │    │
          │  │  Manager  │ │ Engine │    │
          │  └─────┬─────┘ └───┬────┘   │
          │        │           │        │
          │   depends on  depends on    │
          │        ↓           ↓        │
          │  ┌───────────────────────┐  │
          │  │   CombatResolver     │  │
          │  └──────────┬───────────┘  │
          │             │              │
          │        depends on     depends on
          │             ↓              ↓
          │  ┌───────────────────────────────┐
          │  │      CombatAnimator          │
          │  └──────────┬───────────────────┘
          │             │
          │        depends on
          │             ↓
          │  ┌───────────────────────────────┐
          │  │   GamePhaseManager (FSM)      │
          │  │   orchestrates all systems    │
          │  └──────────┬───────────────────┘
          │             │
          │        depends on
          │             ↓
          │  ┌───────────────────────────────┐
          │  │     ItemSystem               │
          │  └──────────┬───────────────────┘
          │             │
          │        depends on
          │             ↓
          │  ┌───────────────────────────────┐
          │  │     AIController             │
          │  │  (needs all systems working) │
          │  └──────────────────────────────┘
```

### Suggested Build Order

Build in this sequence. Each step builds on the previous and produces a testable milestone.

| Order | System | Why This Order | Testable Milestone |
|-------|--------|----------------|--------------------|
| 1 | **EventBus + GameState + Types** | Foundation everything else depends on. Zero game-specific logic, just infrastructure. | Events fire and state object exists. |
| 2 | **HexGrid + HexMath** | Pure geometry, no dependencies. Board is the stage everything happens on. | Hex coordinates, neighbors, distance, pathfinding all work in unit tests. |
| 3 | **SceneManager + BoardRenderer** | First visual output. Need to see the board to validate hex math visually. | 3D hex board renders in browser. Can rotate/zoom camera. |
| 4 | **Data definitions (units, traits, items)** | Define the content that all systems will consume. Cheap to do, unblocks everything. | Data files importable, type-checked. |
| 5 | **UnitFactory + UnitPool + UnitRenderer** | Create units and show them. First "game objects" on screen. | Can create a unit, see its sprite on a hex tile. |
| 6 | **InputHandler (drag-and-drop)** | Place units on the board by dragging. First real interactivity. | Can drag a unit sprite from bench to a board hex. |
| 7 | **ShopManager + ShopUI + Economy** | Core gameplay loop starts: earn gold, buy units, place them. | Can buy units from shop, see gold change, place on board. |
| 8 | **TraitEngine + TraitPanel** | Synergies make composition matter. Strategic depth begins. | Place 2 Predators, see synergy activate in UI. |
| 9 | **CombatResolver** | The other half of the game loop. Pure logic, unit-testable. | Run combat between two teams, get a log of events. Deterministic, verifiable. |
| 10 | **CombatAnimator** | Make combat visible. The spectacle. | Watch units move, attack, take damage, die on the 3D board. |
| 11 | **GamePhaseManager (FSM)** | Connect buy and combat phases into a loop. The game now flows. | Full round loop: buy phase timer -> combat -> results -> next round. |
| 12 | **ItemSystem + ItemBench UI** | Adds the second progression axis (items complement synergies). | Pick up items, combine two components, equip to a unit, see stat changes. |
| 13 | **AIController** | Bots make the game a game. They buy, place, and compete. | AI opponents build boards, fight the player, create competitive pressure. |
| 14 | **PvE rounds + Carousel** | Special round types add variety and item acquisition. | PvE creep rounds drop items. Carousel lets player pick unit+item. |
| 15 | **Scoreboard + Win/Loss + Polish** | End-to-end game with elimination, winner declaration, and polish. | Complete playable game from start to "Victory/Defeat" screen. |

### Build Order Rationale

The order follows three principles:

1. **Foundation first:** EventBus, GameState, HexGrid, and Three.js setup are infrastructure that every feature needs. Building them first prevents rework.

2. **Playable increments:** Each step produces something you can see or interact with. Step 3 shows a board. Step 5 shows units. Step 7 lets you buy and place. Step 11 runs a full round. You never go more than one step without visible progress.

3. **Complexity last:** AI and special rounds (carousel, PvE) are the most complex and the least fundamental. They require all other systems to be working. Deferring them to the end prevents blocked progress and lets you iterate on core mechanics first.

## Sources

- [Red Blob Games: Hexagonal Grids](https://www.redblobgames.com/grids/hexagons/) - Canonical reference for hex grid coordinate systems, algorithms, and implementation (HIGH confidence)
- [Game Programming Patterns: Event Queue](https://gameprogrammingpatterns.com/event-queue.html) - Event-driven architecture patterns for game systems decoupling (HIGH confidence)
- [Game Programming Patterns: State](https://gameprogrammingpatterns.com/state.html) - FSM patterns for managing game phases and entity behavior (HIGH confidence)
- [Auto-Battle Framework Documentation](https://gambitegy.github.io/autobattleframeworkweb/overview/Introduction.html) - Reference implementation of auto-battler system architecture (MEDIUM confidence)
- [TFT Galaxies Systems Update](https://teamfighttactics.leagueoflegends.com/en-us/news/dev/dev-teamfight-tactics-galaxies-systems-update/) - Official Riot developer discussion of TFT systems design (HIGH confidence)
- [ECS Architecture for Games](https://www.webgamedev.com/code-architecture/ecs) - Entity Component System patterns for browser games (MEDIUM confidence)
- [Three.js Project Structure](https://pierfrancesco-soffritti.medium.com/how-to-organize-the-structure-of-a-three-js-project-77649f58fa3f) - Code organization patterns for Three.js projects (MEDIUM confidence)

---
*Architecture research for: Browser-based single-player auto-battler (TFT clone)*
*Researched: 2026-02-14*
