# Phase 2: Units, Economy, and Traits - Research

**Researched:** 2026-02-14
**Domain:** Game data modeling, economy systems, unit pool mechanics, trait synergies, DOM overlay UI, Zustand state management
**Confidence:** HIGH

## Summary

Phase 2 transforms the Phase 1 rendering prototype into a playable game core by adding three interconnected systems: (1) a unit data layer with ~20 zoo animals, factory creation, shared pool, and star upgrades, (2) a gold economy with shop, rerolling, XP/leveling, and bench management, and (3) a trait synergy engine that recalculates bonuses when board composition changes. All three systems are pure game logic with no Three.js dependencies. The UI layer uses DOM overlays (HTML/CSS) positioned over the existing Three.js canvas for shop, gold display, bench, and trait panels.

The core technical challenge is state management architecture. Phase 1's single `boardStore` must expand into a multi-domain state system covering player state (gold, XP, level, HP, streak), shop state (5 offerings, locked slots), bench state (up to 9 units), board state (units on hexes), and trait calculations. Zustand vanilla stores remain the right tool, using separate stores per domain connected by an event bus (mitt) for cross-system communication.

The economy and pool mechanics follow well-documented TFT reference data. The numbers are proven over years of TFT balancing, so the implementation can use TFT's exact constants (pool sizes, shop odds, XP table, interest formula) scaled down for a 4-5 player lobby with ~20 units across 5 cost tiers.

**Primary recommendation:** Build all three subsystems as pure TypeScript modules in `src/data/`, `src/systems/`, and `src/ui/` with zero Three.js imports. The data layer defines static content (unit stats, trait thresholds). The systems layer contains runtime logic (shop rolls, pool management, trait calculation). The UI layer renders DOM overlays that read from Zustand stores. Connect systems via mitt event bus. This enforces the simulation/rendering separation established in Phase 1.

## Standard Stack

### Core (Phase 2 Additions)

| Library | Version | Purpose | Phase 2 Usage |
|---------|---------|---------|---------------|
| mitt | ^3.0.1 | Typed event bus | Cross-system events: `UNIT_PURCHASED`, `UNIT_SOLD`, `UNIT_PLACED`, `UNIT_STARRED_UP`, `TRAITS_UPDATED`, `GOLD_CHANGED`, `LEVEL_UP`. Decouples shop, trait engine, and UI. 200 bytes. |
| Zustand (vanilla) | ^5.0.11 | State management | Expand from single boardStore to domain-specific stores: playerStore, shopStore, benchStore. Each store owns one concern. Subscribe for reactive UI updates. |
| TypeScript | ~5.9.3 | Type safety | Discriminated unions for unit cost tiers, trait IDs, ability types. Strict typing on all data definitions prevents balance data entry errors. |

### Supporting (Phase 2 Only)

| Library | Version | Purpose | When Used |
|---------|---------|---------|-----------|
| CSS (native) | - | Shop/bench/trait panel UI | HTML overlays positioned absolutely over the Three.js canvas. Flexbox for shop card layout, bench slots, trait rows. |
| Three.js CSS2DRenderer | (bundled with three) | Unit star indicators | Optional: for star-level badges that track unit 3D positions. Can also use pure DOM overlay positioning from world-to-screen projection. |

### Not Needed in Phase 2

| Library | Why Not Yet |
|---------|------------|
| @tweenjs/tween.js | No animations yet (star-up VFX and combine animations deferred to Phase 3+ polish) |
| Vitest | Should be added for unit testing economy math and trait calculations, but not blocking |

### Installation

```bash
npm install mitt@^3.0.1
```

Note: zustand, three, honeycomb-grid, and typescript are already installed from Phase 1.

## Architecture Patterns

### Recommended Project Structure (Phase 2 Additions)

```
src/
├── data/                    # Static game data (NO runtime logic, NO Three.js)
│   ├── units.ts              # ~20 animal definitions: stats, traits, ability, cost
│   ├── traits.ts             # Trait definitions: IDs, thresholds, bonus descriptions
│   └── constants.ts          # Economy constants: pool sizes, shop odds, XP table, interest
├── systems/                 # Runtime game logic (NO Three.js imports)
│   ├── UnitFactory.ts        # Creates unit instances from data, handles star upgrades
│   ├── UnitPool.ts           # Shared pool (bag) tracking available copies per unit
│   ├── ShopManager.ts        # Shop generation, buy/sell/reroll, gold transactions
│   ├── EconomyManager.ts     # Income calculation, interest, streaks, XP/leveling
│   └── TraitEngine.ts        # Pure function: board units -> active traits + bonuses
├── state/                   # Zustand vanilla stores
│   ├── BoardState.ts         # (existing) Unit placements on hex grid
│   ├── PlayerState.ts        # Gold, XP, level, HP, streak, board size limit
│   ├── ShopState.ts          # Current 5 shop offerings, locked status
│   └── BenchState.ts         # Bench slots (up to 9 units off-board)
├── ui/                      # DOM overlay UI (reads state, dispatches actions)
│   ├── ShopUI.ts             # Shop panel: 5 unit cards, buy buttons, reroll, level-up
│   ├── BenchUI.ts            # Bench bar: slots below the board
│   ├── TraitPanel.ts         # Active synergies sidebar
│   └── PlayerHUD.ts          # Gold, level, XP bar display
├── core/                    # Infrastructure
│   └── EventBus.ts           # Typed mitt instance for game events
├── grid/                    # (existing) Pure hex math
├── rendering/               # (existing) Three.js presentation
├── types/                   # Shared type definitions
│   └── index.ts              # (expand) Unit, Trait, Ability, ShopSlot interfaces
└── main.ts                  # (expand) Wire up new systems and UI
```

### Pattern 1: Data-Driven Unit Definitions

**What:** All unit content lives in a static data file. Each animal is a plain object with stats, traits, cost, and ability definition. Systems read this data at runtime. Balance tuning means editing data, not logic.

**When to use:** Defining the ~20 zoo animals and their properties.

**Example:**
```typescript
// data/units.ts
export interface UnitDefinition {
  id: string;           // e.g., 'lion'
  name: string;         // e.g., 'Lion'
  cost: 1 | 2 | 3 | 4 | 5;
  traits: [string, string]; // [habitat, species] e.g., ['savanna', 'predator']
  baseStats: {
    hp: number;
    attack: number;
    attackSpeed: number; // attacks per second
    range: number;       // hex distance
    mana: number;        // mana to cast ability
  };
  ability: {
    name: string;
    description: string;
    effect: string;      // ability type key for combat resolver
    params: Record<string, number>; // ability-specific parameters
  };
}

export const UNIT_DEFINITIONS: UnitDefinition[] = [
  {
    id: 'lion',
    name: 'Lion',
    cost: 4,
    traits: ['savanna', 'predator'],
    baseStats: { hp: 850, attack: 75, attackSpeed: 0.65, range: 1, mana: 80 },
    ability: {
      name: 'Roar',
      description: 'Stuns nearby enemies for 2s',
      effect: 'AOE_STUN',
      params: { radius: 2, duration: 2 }
    },
  },
  // ... ~19 more animals
];
```

### Pattern 2: Typed Event Bus with mitt

**What:** A single mitt instance typed with all game events. Systems emit events after state mutations. UI and other systems subscribe to react. Systems never call each other directly.

**When to use:** All cross-system communication: purchases, sales, level-ups, trait changes, board changes.

**Example:**
```typescript
// core/EventBus.ts
import mitt from 'mitt';

export type GameEvents = {
  UNIT_PURCHASED: { playerId: string; unitId: string; unitDefId: string };
  UNIT_SOLD: { playerId: string; unitId: string; unitDefId: string; refund: number };
  UNIT_PLACED: { playerId: string; unitId: string; hexQ: number; hexR: number };
  UNIT_REMOVED_FROM_BOARD: { playerId: string; unitId: string };
  UNIT_STARRED_UP: { playerId: string; unitId: string; newStar: 2 | 3 };
  GOLD_CHANGED: { playerId: string; gold: number; delta: number };
  LEVEL_UP: { playerId: string; level: number; boardSize: number };
  SHOP_REFRESHED: { playerId: string };
  TRAITS_UPDATED: { playerId: string; activeTraits: Map<string, number> };
  ROUND_INCOME: { playerId: string; base: number; interest: number; streak: number; total: number };
};

export const eventBus = mitt<GameEvents>();
```

### Pattern 3: Separate Zustand Stores per Domain

**What:** Instead of one massive store, use separate stores for player state, shop state, bench state, and board state. Each store owns one concern. Systems read from multiple stores as needed.

**When to use:** All Phase 2 state management.

**Example:**
```typescript
// state/PlayerState.ts
import { createStore } from 'zustand/vanilla';

export interface PlayerStoreState {
  gold: number;
  xp: number;
  level: number;
  hp: number;
  winStreak: number;
  lossStreak: number;
  boardSizeLimit: number; // derived from level

  addGold: (amount: number) => void;
  spendGold: (amount: number) => boolean; // returns false if insufficient
  addXP: (amount: number) => void;
  setHP: (hp: number) => void;
  recordWin: () => void;
  recordLoss: () => void;
}

export const playerStore = createStore<PlayerStoreState>((set, get) => ({
  gold: 0,
  xp: 0,
  level: 1,
  hp: 100,
  winStreak: 0,
  lossStreak: 0,
  boardSizeLimit: 1,

  addGold: (amount) => set((s) => ({ gold: s.gold + amount })),
  spendGold: (amount) => {
    const state = get();
    if (state.gold < amount) return false;
    set({ gold: state.gold - amount });
    return true;
  },
  addXP: (amount) => {
    // Check level-up thresholds from constants
    // Update level and boardSizeLimit if threshold crossed
  },
  setHP: (hp) => set({ hp: Math.max(0, hp) }),
  recordWin: () => set((s) => ({ winStreak: s.winStreak + 1, lossStreak: 0 })),
  recordLoss: () => set((s) => ({ lossStreak: s.lossStreak + 1, winStreak: 0 })),
}));
```

### Pattern 4: Unit Pool as Concrete Data Structure

**What:** The shared unit pool is a Map of unit definition ID to remaining copy count. NOT probability math -- actual counts. Buy removes a copy, sell returns a copy, star-up merges remove the correct number.

**When to use:** All shop roll and buy/sell operations.

**Example:**
```typescript
// systems/UnitPool.ts
import { UNIT_DEFINITIONS } from '../data/units.js';
import { POOL_SIZES } from '../data/constants.js';

export class UnitPool {
  private pool = new Map<string, number>();

  constructor() {
    for (const def of UNIT_DEFINITIONS) {
      const copies = POOL_SIZES[def.cost];
      this.pool.set(def.id, copies);
    }
  }

  /** Remove one copy from pool. Returns false if none available. */
  take(unitDefId: string): boolean {
    const count = this.pool.get(unitDefId) ?? 0;
    if (count <= 0) return false;
    this.pool.set(unitDefId, count - 1);
    return true;
  }

  /** Return copies to pool (on sell or player elimination). */
  return(unitDefId: string, count: number = 1): void {
    const current = this.pool.get(unitDefId) ?? 0;
    this.pool.set(unitDefId, current + count);
  }

  /** Get available units of a given cost tier for shop rolling. */
  getAvailableByTier(cost: number): { id: string; count: number }[] {
    return UNIT_DEFINITIONS
      .filter((d) => d.cost === cost)
      .map((d) => ({ id: d.id, count: this.pool.get(d.id) ?? 0 }))
      .filter((u) => u.count > 0);
  }
}
```

### Pattern 5: Trait Engine as Pure Function

**What:** Trait calculation is a pure function: given board units, return active traits with counts and tier. Always recalculate from scratch (not incrementally). Called on every board composition change.

**When to use:** Every time a unit is placed, removed, sold, or star-upgraded.

**Example:**
```typescript
// systems/TraitEngine.ts
import { TRAIT_DEFINITIONS } from '../data/traits.js';

export interface ActiveTrait {
  traitId: string;
  count: number;
  tier: number;       // 0 = inactive, 1/2/3 = threshold tiers
  nextThreshold: number | null;
  bonuses: TraitBonus[];
}

export function calculateTraits(
  boardUnits: { traits: [string, string] }[]
): ActiveTrait[] {
  // Step 1: Count each trait from all board units
  const traitCounts = new Map<string, number>();
  for (const unit of boardUnits) {
    for (const trait of unit.traits) {
      traitCounts.set(trait, (traitCounts.get(trait) ?? 0) + 1);
    }
  }

  // Step 2: For each trait with count > 0, determine tier from thresholds
  const activeTraits: ActiveTrait[] = [];
  for (const [traitId, count] of traitCounts) {
    const def = TRAIT_DEFINITIONS.find((t) => t.id === traitId);
    if (!def) continue;

    let tier = 0;
    let nextThreshold: number | null = null;
    for (let i = def.thresholds.length - 1; i >= 0; i--) {
      if (count >= def.thresholds[i]!.count) {
        tier = i + 1;
        nextThreshold = def.thresholds[i + 1]?.count ?? null;
        break;
      }
    }
    if (tier === 0) {
      nextThreshold = def.thresholds[0]?.count ?? null;
    }

    activeTraits.push({
      traitId,
      count,
      tier,
      nextThreshold,
      bonuses: tier > 0 ? def.thresholds[tier - 1]!.bonuses : [],
    });
  }

  return activeTraits;
}
```

### Pattern 6: DOM Overlay UI

**What:** Shop, bench, trait panel, and gold/level HUD are all HTML/CSS elements positioned absolutely over the Three.js canvas. They do not use WebGL rendering. This keeps UI styling trivial (flexbox, CSS transitions) and avoids the complexity of rendering text and interactive elements in 3D.

**When to use:** All non-board UI elements.

**Example:**
```typescript
// ui/ShopUI.ts
export class ShopUI {
  private container: HTMLDivElement;
  private cards: HTMLDivElement[] = [];

  constructor() {
    this.container = document.createElement('div');
    this.container.id = 'shop-panel';
    this.container.style.cssText = `
      position: fixed;
      bottom: 0;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      gap: 8px;
      padding: 12px;
      background: rgba(0, 0, 0, 0.85);
      border-radius: 8px 8px 0 0;
      z-index: 10;
    `;
    document.body.appendChild(this.container);
  }

  refresh(shopOfferings: ShopSlot[]): void {
    // Clear and rebuild 5 unit cards
    // Each card shows: unit name, cost, traits, owned count
    // Click-to-buy dispatches shopManager.buyUnit()
  }
}
```

### Anti-Patterns to Avoid

- **Storing economy data in Three.js objects:** Never put gold, XP, or trait counts on mesh.userData. All game state lives in Zustand stores and system classes. Three.js objects hold only rendering reference IDs.
- **Incremental trait calculation:** Never try to "add +1 Predator" when a unit is placed. Always recalculate all traits from the full board composition. Incremental updates are a guaranteed source of stale-count bugs.
- **Coupling shop UI to shop logic:** The ShopUI should not contain gold validation or pool roll logic. ShopUI calls ShopManager methods; ShopManager validates and mutates state; events notify UI to refresh.
- **Hardcoding economy numbers in logic:** All balance values (gold per round, interest cap, XP per level, pool sizes, shop odds) live in `data/constants.ts`. Systems import constants, not magic numbers.
- **Single massive Zustand store:** Do not put gold, board placements, shop offerings, bench units, and trait state in one store. This creates update storms where every state change triggers every subscriber. Use domain-specific stores.
- **Building shop UI in Three.js:** The shop is 5 cards with buy buttons and a reroll button. This is trivial in HTML/CSS and impossibly complex in WebGL. Reserve Three.js for the hex board and unit sprites only.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Event system | Custom EventEmitter class | mitt ^3.0.1 with TypeScript generics | 200 bytes, fully typed, handles all edge cases (wildcard listeners, removal). Custom implementations miss edge cases around listener removal during emission. |
| Weighted random selection | Manual probability math for shop rolls | Two-step algorithm: pick cost tier from odds table, then pick random unit from pool of that tier | The two-step approach (tier then unit) naturally handles pool depletion. Single-step weighted random over all units is harder to tune and debug. |
| State subscriptions for UI | Manual DOM update polling in requestAnimationFrame | Zustand store.subscribe() with selector | Zustand's subscribe fires only when selected state changes. Polling every frame wastes CPU and creates visual tearing. |
| Star upgrade detection | Ad-hoc counting logic scattered across buy/place handlers | Centralized UnitFactory.checkTriple() called after any unit acquisition | Triple detection must check board + bench combined. Scattering the logic means some paths miss the check (e.g., buying triggers it, but moving from bench to board doesn't). |

**Key insight:** Phase 2 is 80% data modeling and state management, 20% rendering. The temptation is to build flashy UI first. Instead, build the data layer and systems with pure functions that can be tested without rendering. The UI is a thin read-only shell over working game logic.

## Common Pitfalls

### Pitfall 1: Shop Roll Probability Bugs

**What goes wrong:** Shop offers units at wrong rates. Tier 5 units appear at level 3. Pool depletion is not tracked correctly, so 3-starring is too easy or impossible. The economy collapses.
**Why it happens:** The shop roll algorithm has two steps (pick tier, then pick unit from tier) and both must account for current pool state. If the tier is selected but no units of that tier remain in the pool, the algorithm must re-roll or fall back. Also, shop offerings must not duplicate already-shown units in the same roll.
**How to avoid:**
- Implement the two-step roll explicitly and unit-test each step.
- Handle empty-tier edge case: if selected tier has no pool copies, re-roll the tier or pick from adjacent tier.
- Track pool mutations atomically: buy removes, sell returns, star-up removes correct count (3 for 2-star, 9 for 3-star returned minus 1 kept = return 0, keep 1 upgraded).
- Write integration test: simulate 1000 rolls, verify distribution matches odds table within statistical tolerance.
**Warning signs:** Players consistently hitting 3-star units too early; certain units never appearing; shop offering tier-5 units at low levels.

### Pitfall 2: Trait Stale State After Unit Operations

**What goes wrong:** Trait panel shows wrong counts after selling, merging, or moving units. "4 Predators" displays after removing one, still showing the old bonus.
**Why it happens:** Trait recalculation is triggered in some code paths but not others. Buying triggers recalc, but selling does not. Moving from bench to board triggers recalc, but swapping two board units does not.
**How to avoid:**
- Trigger trait recalculation on EVERY board composition change: place, remove, sell, star-up, swap. Use the event bus: subscribe to all unit-change events and recalculate.
- Make trait calculation a pure function that reads current board state fresh each time. Never cache intermediate results.
- Test: place 2 predators (trait active), sell 1 (trait should deactivate), verify.
**Warning signs:** Trait bonuses persist after selling units. Same board gives different traits depending on placement order.

### Pitfall 3: Star Upgrade Counting Errors

**What goes wrong:** Three copies of a unit are on bench + board but the upgrade does not trigger. Or two copies trigger an upgrade. Or a 2-star unit's items are lost during merge.
**Why it happens:** The triple detection must count units of the same definition ID across BOTH board and bench simultaneously. Star level must be considered: three 1-star copies make a 2-star; three 2-star copies make a 3-star. Different star levels should not mix. Items from consumed copies must transfer to the result.
**How to avoid:**
- Count by (unitDefId, starLevel) pair, not just unitDefId.
- When merging, pick one copy as the "survivor" (prefer the one on the board), transfer items from the other two, then remove the other two.
- Unit test: 2 on bench + 1 on board = upgrade. 1 on bench + 2 on board = upgrade. 2 one-stars + 1 two-star = no upgrade.
**Warning signs:** Upgrades failing when third copy is purchased; items disappearing during merge; 2-star + two 1-stars incorrectly merging.

### Pitfall 4: DOM Overlay Z-Index and Pointer Event Conflicts

**What goes wrong:** Clicking shop buttons also triggers Three.js raycasting underneath. Or the Three.js canvas captures pointer events that should go to UI elements. Dragging from board to bench does not work because the bench is a DOM element over the canvas.
**Why it happens:** The DOM overlay sits on top of the Three.js canvas. Without proper event handling, pointer events propagate through DOM elements to the canvas, or the canvas steals events from UI elements.
**How to avoid:**
- Set `pointer-events: auto` on all UI overlay elements and `pointer-events: none` on the overlay container (let events pass through to canvas except where UI elements exist).
- Call `event.stopPropagation()` on UI element click handlers to prevent canvas raycasting.
- For drag between board (3D) and bench (DOM), use a unified input system that detects whether the pointer is over a DOM element or the canvas and routes accordingly.
**Warning signs:** Clicking buy button also moves a unit on the board. Hovering over shop cards causes hex highlights. Cannot interact with UI elements that overlap the board area.

### Pitfall 5: Board Size Limit Not Enforced on Placement

**What goes wrong:** Players place more units on the board than their level allows. Level 3 player has 6 units on the board because placement validation only checks hex occupancy, not unit count.
**Why it happens:** The Phase 1 placement logic does not know about levels or unit counts. It only validates that the target hex is on the grid and handles swaps.
**How to avoid:**
- Add a board unit count check to the placement validation: `boardStore.placements.length < playerStore.boardSizeLimit`.
- When selling creates space, allow placement from bench.
- When leveling up increases the limit, no action needed (player manually places).
- Swapping two board units does not change count, so always allowed.
**Warning signs:** Board has more units than the player's level permits; no error or feedback when trying to place over the limit.

### Pitfall 6: Sell Price Calculation for Starred Units

**What goes wrong:** Selling a 2-star unit refunds the wrong amount. Selling a 3-star unit crashes because the refund calculation does not account for 9 base copies.
**Why it happens:** A 2-star unit was created from 3 copies, each costing X gold. The sell price should be the full buy cost of the base copies (3 * cost for 2-star, 9 * cost for 3-star). If the sell price is just the base cost (not multiplied), players lose gold on upgrades, breaking the economy.
**How to avoid:**
- Store the original cost on the unit instance. Calculate sell price as: `cost * (star === 1 ? 1 : star === 2 ? 3 : 9)`.
- TFT convention: sell price equals total buy cost (no loss). This is important for economy feel.
- Return the correct number of copies to the pool on sell: 3 copies for 2-star, 9 for 3-star.
**Warning signs:** Players losing gold when selling upgraded units; pool counts drifting from expected totals.

## Code Examples

### Economy Constants (TFT Reference Data)

```typescript
// data/constants.ts

/** Copies of each unit available in the shared pool, by cost tier */
export const POOL_SIZES: Record<number, number> = {
  1: 22,  // TFT uses 30 for 8 players; scaled for ~4-5 players with ~20 units
  2: 18,
  3: 14,
  4: 8,
  5: 7,
};

/** Shop roll odds: probability of each cost tier by player level */
export const SHOP_ODDS: Record<number, number[]> = {
  // [tier1%, tier2%, tier3%, tier4%, tier5%]
  1: [100, 0,  0,  0,  0],
  2: [100, 0,  0,  0,  0],
  3: [75,  25, 0,  0,  0],
  4: [55,  30, 15, 0,  0],
  5: [45,  33, 20, 2,  0],
  6: [30,  40, 25, 5,  0],
  7: [19,  30, 40, 10, 1],
  8: [15,  20, 32, 30, 3],
  9: [10,  17, 25, 33, 15],
};

/** XP required to reach each level (cumulative) */
export const XP_TABLE: Record<number, number> = {
  2: 2,
  3: 6,    // +4 from level 2
  4: 10,   // +4 from level 3
  5: 20,   // +10 from level 4
  6: 36,   // +16 from level 5
  7: 60,   // +24 from level 6
  8: 84,   // +24 from level 7
  9: 100,  // +16 from level 8  (max level for 4-5 player lobby)
};

/** Board slots available at each player level */
export const BOARD_SIZE_BY_LEVEL: Record<number, number> = {
  1: 1,
  2: 2,
  3: 3,
  4: 4,
  5: 5,
  6: 6,
  7: 7,
  8: 8,
  9: 9,
};

/** Economy constants */
export const ECONOMY = {
  BASE_INCOME: 5,
  INTEREST_PER_10_GOLD: 1,
  INTEREST_CAP: 5,
  WIN_BONUS: 1,
  REROLL_COST: 2,
  XP_BUY_COST: 4,    // 4 gold buys 4 XP
  XP_BUY_AMOUNT: 4,
  XP_PER_ROUND: 2,    // free XP each round
  SHOP_SIZE: 5,
  BENCH_SIZE: 9,
  STARTING_GOLD: 0,
  STARTING_HP: 100,
  STARTING_LEVEL: 1,
} as const;

/** Streak bonus gold */
export const STREAK_BONUSES: Record<number, number> = {
  0: 0,
  1: 0,
  2: 0,
  3: 1,   // 3-4 streak: +1
  4: 1,
  5: 2,   // 5 streak: +2
  6: 3,   // 6+ streak: +3
};

export function getStreakBonus(streakLength: number): number {
  if (streakLength >= 6) return 3;
  return STREAK_BONUSES[streakLength] ?? 0;
}

/** Star upgrade stat multipliers */
export const STAR_MULTIPLIERS = {
  1: { hp: 1,   attack: 1   },
  2: { hp: 1.8, attack: 1.5 },
  3: { hp: 3.24, attack: 2.25 }, // 1.8^2 and 1.5^2
} as const;
```

### Unit Roster Design (~20 Zoo Animals)

```typescript
// data/units.ts - Recommended roster with 4 habitats x 4-5 species across 5 cost tiers

// Habitat traits: Savanna, Jungle, Ocean, Arctic (4 habitats)
// Species traits: Predator, Herbivore, Bird, Reptile (4 species)
// Each unit has exactly 1 habitat + 1 species = 2 traits

// Cost distribution: 5x tier-1, 4x tier-2, 4x tier-3, 4x tier-4, 3x tier-5 = 20 units
// This ensures each trait appears on 4-6 units (enough for 2/4/6 thresholds)

// Tier 1 (cost 1) - 5 units: cheap, accessible
// Tier 2 (cost 2) - 4 units: slightly stronger
// Tier 3 (cost 3) - 4 units: mid-power
// Tier 4 (cost 4) - 4 units: strong
// Tier 5 (cost 5) - 3 units: legendary

// Trait distribution target:
// Savanna: 5 units  (Predator x2, Herbivore x1, Bird x1, Reptile x1)
// Jungle:  5 units  (Predator x1, Herbivore x2, Bird x1, Reptile x1)
// Ocean:   5 units  (Predator x2, Herbivore x1, Bird x1, Reptile x1)
// Arctic:  5 units  (Predator x1, Herbivore x1, Bird x1, Reptile x2)
//
// Predator: 6 units, Herbivore: 5 units, Bird: 4 units, Reptile: 5 units
```

### Shop Roll Algorithm (Two-Step)

```typescript
// systems/ShopManager.ts

rollShop(level: number, pool: UnitPool): string[] {
  const odds = SHOP_ODDS[level];
  if (!odds) throw new Error(`No shop odds for level ${level}`);

  const offerings: string[] = [];
  const usedIds = new Set<string>(); // prevent duplicates in same roll

  for (let i = 0; i < ECONOMY.SHOP_SIZE; i++) {
    // Step 1: Pick cost tier based on level odds
    const roll = Math.random() * 100;
    let cumulative = 0;
    let tier = 1;
    for (let t = 0; t < odds.length; t++) {
      cumulative += odds[t]!;
      if (roll < cumulative) {
        tier = t + 1;
        break;
      }
    }

    // Step 2: Pick a random unit from that tier's available pool
    const available = pool.getAvailableByTier(tier)
      .filter((u) => !usedIds.has(u.id));

    if (available.length === 0) {
      // Tier depleted: try adjacent tiers
      // Fall through to any available unit
      continue;
    }

    // Weighted random by remaining copies
    const totalCopies = available.reduce((sum, u) => sum + u.count, 0);
    let pick = Math.random() * totalCopies;
    for (const unit of available) {
      pick -= unit.count;
      if (pick <= 0) {
        offerings.push(unit.id);
        usedIds.add(unit.id);
        break;
      }
    }
  }

  return offerings;
}
```

### Trait Definitions

```typescript
// data/traits.ts

export interface TraitBonus {
  stat: string;   // e.g., 'attack', 'hp', 'attackSpeed'
  type: 'flat' | 'percent';
  value: number;
}

export interface TraitThreshold {
  count: number;
  bonuses: TraitBonus[];
  label: string;  // e.g., 'Bronze', 'Silver', 'Gold'
}

export interface TraitDefinition {
  id: string;
  name: string;
  axis: 'habitat' | 'species';
  description: string;
  thresholds: TraitThreshold[];
}

export const TRAIT_DEFINITIONS: TraitDefinition[] = [
  // --- HABITATS ---
  {
    id: 'savanna',
    name: 'Savanna',
    axis: 'habitat',
    description: 'Savanna units gain bonus HP',
    thresholds: [
      { count: 2, label: 'Bronze', bonuses: [{ stat: 'hp', type: 'percent', value: 15 }] },
      { count: 4, label: 'Silver', bonuses: [{ stat: 'hp', type: 'percent', value: 30 }] },
      { count: 6, label: 'Gold',   bonuses: [{ stat: 'hp', type: 'percent', value: 50 }] },
    ],
  },
  {
    id: 'jungle',
    name: 'Jungle',
    axis: 'habitat',
    description: 'Jungle units gain bonus attack speed',
    thresholds: [
      { count: 2, label: 'Bronze', bonuses: [{ stat: 'attackSpeed', type: 'percent', value: 15 }] },
      { count: 4, label: 'Silver', bonuses: [{ stat: 'attackSpeed', type: 'percent', value: 30 }] },
      { count: 6, label: 'Gold',   bonuses: [{ stat: 'attackSpeed', type: 'percent', value: 50 }] },
    ],
  },
  {
    id: 'ocean',
    name: 'Ocean',
    axis: 'habitat',
    description: 'Ocean units gain mana at combat start',
    thresholds: [
      { count: 2, label: 'Bronze', bonuses: [{ stat: 'mana', type: 'flat', value: 15 }] },
      { count: 4, label: 'Silver', bonuses: [{ stat: 'mana', type: 'flat', value: 30 }] },
      { count: 6, label: 'Gold',   bonuses: [{ stat: 'mana', type: 'flat', value: 50 }] },
    ],
  },
  {
    id: 'arctic',
    name: 'Arctic',
    axis: 'habitat',
    description: 'Arctic units gain damage reduction',
    thresholds: [
      { count: 2, label: 'Bronze', bonuses: [{ stat: 'damageReduction', type: 'flat', value: 10 }] },
      { count: 4, label: 'Silver', bonuses: [{ stat: 'damageReduction', type: 'flat', value: 25 }] },
      { count: 6, label: 'Gold',   bonuses: [{ stat: 'damageReduction', type: 'flat', value: 40 }] },
    ],
  },
  // --- SPECIES ---
  {
    id: 'predator',
    name: 'Predator',
    axis: 'species',
    description: 'Predators gain bonus attack damage',
    thresholds: [
      { count: 2, label: 'Bronze', bonuses: [{ stat: 'attack', type: 'percent', value: 10 }] },
      { count: 4, label: 'Silver', bonuses: [{ stat: 'attack', type: 'percent', value: 25 }] },
      { count: 6, label: 'Gold',   bonuses: [{ stat: 'attack', type: 'percent', value: 45 }] },
    ],
  },
  {
    id: 'herbivore',
    name: 'Herbivore',
    axis: 'species',
    description: 'Herbivores regenerate HP over time in combat',
    thresholds: [
      { count: 2, label: 'Bronze', bonuses: [{ stat: 'hpRegen', type: 'flat', value: 2 }] },
      { count: 4, label: 'Silver', bonuses: [{ stat: 'hpRegen', type: 'flat', value: 5 }] },
      { count: 6, label: 'Gold',   bonuses: [{ stat: 'hpRegen', type: 'flat', value: 10 }] },
    ],
  },
  {
    id: 'bird',
    name: 'Bird',
    axis: 'species',
    description: 'Birds gain bonus attack range',
    thresholds: [
      { count: 2, label: 'Bronze', bonuses: [{ stat: 'range', type: 'flat', value: 1 }] },
      { count: 4, label: 'Silver', bonuses: [{ stat: 'range', type: 'flat', value: 2 }] },
    ],
  },
  {
    id: 'reptile',
    name: 'Reptile',
    axis: 'species',
    description: 'Reptiles gain bonus armor and magic resist',
    thresholds: [
      { count: 2, label: 'Bronze', bonuses: [{ stat: 'armor', type: 'flat', value: 20 }] },
      { count: 4, label: 'Silver', bonuses: [{ stat: 'armor', type: 'flat', value: 40 }] },
      { count: 6, label: 'Gold',   bonuses: [{ stat: 'armor', type: 'flat', value: 70 }] },
    ],
  },
];
```

### Income Calculation

```typescript
// systems/EconomyManager.ts

import { ECONOMY, STREAK_BONUSES, getStreakBonus } from '../data/constants.js';

export function calculateRoundIncome(
  gold: number,
  winStreak: number,
  lossStreak: number,
  didWin: boolean,
): { base: number; interest: number; streak: number; winBonus: number; total: number } {
  const base = ECONOMY.BASE_INCOME;
  const interest = Math.min(Math.floor(gold / 10), ECONOMY.INTEREST_CAP);
  const streakLength = didWin ? winStreak : lossStreak;
  const streak = getStreakBonus(streakLength);
  const winBonus = didWin ? ECONOMY.WIN_BONUS : 0;
  const total = base + interest + streak + winBonus;

  return { base, interest, streak, winBonus, total };
}
```

### DOM Overlay Layout Structure

```html
<!-- Added to index.html body, alongside the canvas -->
<!-- All UI is absolutely positioned over the Three.js canvas -->

<!-- Top bar: gold, level, XP -->
<div id="hud-top">
  <span id="hud-gold">Gold: 50</span>
  <span id="hud-level">Lv 5</span>
  <div id="hud-xp-bar"><div id="hud-xp-fill"></div></div>
</div>

<!-- Left sidebar: trait panel -->
<div id="trait-panel">
  <!-- Dynamically populated with active traits -->
</div>

<!-- Bottom: shop + bench -->
<div id="bottom-panel">
  <div id="bench-bar">
    <!-- 9 bench slots -->
  </div>
  <div id="shop-panel">
    <!-- 5 shop cards + reroll button + level-up button -->
  </div>
</div>
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Single monolithic game state object | Domain-specific Zustand stores with event bus | Zustand 5.x (2025) | Separate stores avoid update storms. mitt events decouple systems. |
| Inline magic numbers for economy | Data-driven constants files | Best practice | All balance values in one place. Systems import constants. |
| Rendering UI in Three.js canvas | DOM overlay with HTML/CSS | Established pattern | HTML/CSS is orders of magnitude easier for interactive UI than WebGL text. |
| `import mitt from 'mitt'` | Same -- mitt is stable | mitt 3.0.1 (2023) | 200-byte event bus. Typed with generics. No changes needed. |
| Trait calculation in render loop | Pure function called on board change | Always best practice | Avoids per-frame trait iteration. Guarantees consistency. |

## Open Questions

1. **Bench-to-board drag interaction across DOM and Three.js**
   - What we know: Bench is a DOM overlay; board is Three.js scene. Dragging from bench to board requires crossing the DOM/3D boundary.
   - What's unclear: Whether to use a unified pointer system (track pointer globally, detect transition from DOM to canvas) or separate systems (DOM drag for bench, Three.js drag for board) with a handoff.
   - Recommendation: Use a unified pointer approach. On pointerdown in bench slot, create a ghost sprite that follows the cursor in DOM space. On pointerup over the canvas, raycast to determine target hex. This avoids fighting two separate drag systems. The ghost can be a simple absolutely-positioned DOM element rather than a Three.js object.

2. **Sprite visual differentiation for star levels**
   - What we know: Phase 1 uses OffscreenCanvas placeholder textures. Star upgrades need visual distinction (1-star, 2-star, 3-star).
   - What's unclear: Whether to modify the OffscreenCanvas texture to include star indicators, use a second overlay mesh (stars above the sprite), or use CSS2DRenderer for star badges.
   - Recommendation: For MVP, add star indicators to the OffscreenCanvas placeholder (draw 1/2/3 star symbols in the texture). This requires no new rendering infrastructure. Polish with glow effects or size scaling later.

3. **Exact stat scaling for ~20 units across 5 cost tiers**
   - What we know: Higher cost = stronger stats. TFT roughly doubles HP and attack from tier 1 to tier 5. Star upgrades multiply stats (1.8x HP, 1.5x attack for 2-star).
   - What's unclear: The exact stat values for 20 zoo animals that feel balanced. This is a design/balance question, not a technical one.
   - Recommendation: Start with formulaic scaling: tier N base HP = 400 + (N-1)*150, base attack = 40 + (N-1)*15. Manually adjust outliers (tanks get more HP, assassins get more attack). The exact numbers will be tuned during playtesting in later phases.

4. **Pool size scaling for 4-5 player lobby**
   - What we know: TFT uses pool sizes calibrated for 8 players (30/25/18/10/9 per tier). With 4-5 players, these pools are too large (less competition, 3-starring too easy).
   - What's unclear: The exact pool sizes for a smaller lobby.
   - Recommendation: Scale pool sizes proportionally: multiply TFT sizes by (4.5/8) and round. This gives approximately 17/14/10/6/5. However, this may need further tuning. Start with 22/18/14/8/7 (keeping slightly larger for flexibility) and tune during playtesting.

## Sources

### Primary (HIGH confidence)
- [TFT Set 16 Pool Sizes and Shop Odds (Esports Tales)](https://www.esportstales.com/teamfight-tactics/champion-pool-size-and-draw-chances) -- pool sizes per tier (30/25/18/10/9), shop odds table by level, verified for Set 16
- [TFT Gold Income/EXP (Blitz.gg)](https://blitz.gg/tft/guides/gold) -- base income 5, interest formula, streak bonuses (3-4: +1, 5: +2, 6+: +3), XP table by level
- [Zustand Slices Pattern (official docs)](https://zustand.docs.pmnd.rs/guides/slices-pattern) -- store composition pattern for multiple domains
- [Zustand createStore API (official docs)](https://zustand.docs.pmnd.rs/apis/create-store) -- vanilla store without React
- [mitt GitHub (official)](https://github.com/developit/mitt) -- typed event emitter, 200 bytes, TypeScript generics support

### Secondary (MEDIUM confidence)
- [TFT Economy Mastery (Boosteria)](https://boosteria.org/guides/tft-economy-mastery) -- economy strategy patterns: econ, aggressive, and hyper-roll
- [TFT Shop Odds (MetaTFT)](https://www.metatft.com/tables/shop-odds) -- Set 16 shop odds reference table
- [Three.js CSS2DRenderer (Wael Yasmina)](https://waelyasmina.net/articles/how-to-integrate-html-elements-into-a-three-js-scene/) -- HTML elements tracking 3D positions
- [Zustand multiple stores discussion (GitHub #2496)](https://github.com/pmndrs/zustand/discussions/2496) -- community consensus: prefer multiple small stores over one large store
- [Mitt TypeScript guide (xjavascript.com)](https://www.xjavascript.com/blog/mitt-typescript/) -- typed event emitter patterns for games

### Tertiary (LOW confidence)
- Pool size scaling for 4-5 players is extrapolated from TFT's 8-player data. No authoritative source for smaller lobbies exists. Needs playtesting validation.
- Exact stat values for ~20 zoo animals are design decisions, not researched data. Recommended formulaic approach needs balance iteration.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- zustand, mitt, and DOM overlay are all established patterns verified via official docs
- Architecture: HIGH -- data-driven unit definitions, event bus, separate stores, pure trait calculation are all well-documented patterns from TFT community and game dev literature
- Economy/pool mechanics: HIGH -- exact TFT constants verified from multiple sources (Esports Tales, Blitz.gg, MetaTFT)
- Pitfalls: HIGH -- shop probability bugs, trait stale state, star upgrade counting are all documented TFT community issues
- Unit roster/balance: LOW -- design decisions delegated to Claude's discretion, formulaic approach needs playtesting
- Code examples: MEDIUM -- patterns synthesized from official docs and verified patterns, not extracted from a running project

**Research date:** 2026-02-14
**Valid until:** 2026-03-14 (30 days -- all libraries and patterns are stable)
