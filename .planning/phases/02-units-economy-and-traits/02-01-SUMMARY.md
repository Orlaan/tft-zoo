---
phase: 02-units-economy-and-traits
plan: 01
subsystem: game-data
tags: [typescript, zustand, mitt, event-bus, unit-definitions, economy, traits, unit-pool, star-upgrades]

requires:
  - phase: 01-02
    provides: Types (HexCoord, WorldPos, UnitPlacement), BoardState store, rendering foundation
provides:
  - 20 zoo animal definitions with stats, traits, and ability placeholders
  - Economy constants (pool sizes, shop odds, XP table, streak bonuses, star multipliers)
  - 8 trait definitions (4 habitats + 4 species) with threshold bonuses
  - Typed event bus with all game event types
  - UnitFactory with create, upgrade, triple-check, and sell price logic
  - UnitPool shared bag with take/return/query operations
  - PlayerState zustand store with gold, XP, level, HP, streaks
  - Expanded type definitions (UnitInstance, ShopSlot, ActiveTrait)
affects: [02-02 shop and economy, 02-03 trait engine, 03-01 combat resolver, 03-02 combat animator]

tech-stack:
  added: [mitt ^3.0.1]
  patterns: [data-driven unit definitions, typed event bus, domain-specific zustand stores, pure-TypeScript game systems]

key-files:
  created:
    - src/data/constants.ts
    - src/data/units.ts
    - src/data/traits.ts
    - src/core/EventBus.ts
    - src/systems/UnitFactory.ts
    - src/systems/UnitPool.ts
    - src/state/PlayerState.ts
  modified:
    - src/types/index.ts

key-decisions:
  - "Formulaic stat scaling: tier N base HP = 400 + (N-1)*150, attack = 40 + (N-1)*15 with role-based adjustments"
  - "Cumulative XP thresholds (not per-level deltas) for simpler level-up logic"
  - "UnitFactory.upgradeUnit keeps survivor ID and merges items from all 3 copies"
  - "Bird trait uses 2/4 thresholds only (4 birds in roster), all other traits use 2/4/6"

patterns-established:
  - "Data layer in src/data/ with zero runtime logic and zero Three.js imports"
  - "Systems layer in src/systems/ with pure TypeScript game logic, no rendering"
  - "Event bus pattern: systems emit events, UI subscribes to react"
  - "Sell price = cost * (1/3/9) for 1/2/3-star units"
  - "Star multipliers applied to base stats, not current stats"

duration: 3min
completed: 2026-02-14
---

# Phase 2 Plan 1: Unit Data, Factory, Pool, and Player State Summary

**20 zoo animal definitions with economy constants, typed event bus, UnitFactory with star upgrades, UnitPool shared bag, and PlayerState zustand store**

## Performance

- **Duration:** 3 minutes
- **Started:** 2026-02-14T22:03:37Z
- **Completed:** 2026-02-14T22:07:00Z
- **Tasks:** 2/2
- **Files created:** 7, modified: 1

## Accomplishments

- Defined 20 zoo animals across 5 cost tiers (5/4/4/4/3) with formulaic stat scaling, 2 traits each, and ability placeholders
- Created complete economy constant set: pool sizes, shop odds by level, XP table, board size limits, streak bonuses, star multipliers
- Built UnitPool shared bag tracking available copies per unit with take/return/query
- Built UnitFactory with unit creation, star upgrade (3 copies -> star+1), triple detection, and sell pricing
- Created PlayerState zustand store with gold/XP/level/HP/streaks and event bus integration
- All 8 files are pure TypeScript with zero Three.js imports

## Task Commits

1. **Task 1: Data definitions and types** - `71c1262` (feat)
2. **Task 2: UnitFactory, UnitPool, and PlayerState** - `be684bd` (feat)

**Plan metadata:** (this commit)

## Files Created/Modified

- `src/data/constants.ts` - Pool sizes, shop odds, XP table, economy constants, streak bonuses, star multipliers
- `src/data/units.ts` - UnitDefinition interface and 20 zoo animal definitions
- `src/data/traits.ts` - TraitBonus/TraitThreshold/TraitDefinition interfaces and 8 trait definitions
- `src/types/index.ts` - Added UnitInstance, ShopSlot, ActiveTrait interfaces
- `src/core/EventBus.ts` - Typed mitt event bus with GameEvents type map
- `src/systems/UnitFactory.ts` - createUnit, upgradeUnit, checkTriple, getSellPrice, getDefinition
- `src/systems/UnitPool.ts` - Shared pool class with take, return, getAvailableByTier, getCount
- `src/state/PlayerState.ts` - Zustand vanilla store with gold, XP, level, HP, streaks, and event emission

## Decisions Made

- Used formulaic stat scaling (HP = 400 + (N-1)*150, attack = 40 + (N-1)*15) with manual role adjustments for tanks/ranged
- Bird trait limited to 2/4 thresholds since only 4 birds exist in the roster; all other traits use 2/4/6
- Cumulative XP thresholds for cleaner level-up while-loop (no per-level delta math)
- UnitFactory.upgradeUnit preserves survivor ID (first unit in array) for board position continuity
- Star multipliers apply to base stats from definition, not current stats, ensuring consistent scaling

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

All data definitions and core systems are in place for the remaining Phase 2 plans:
- Plan 02-02 (Shop/Economy) can import UnitPool, PlayerState, constants, and event bus
- Plan 02-03 (Trait Engine) can import TRAIT_DEFINITIONS, UNIT_DEFINITIONS, and event bus
- All files compile cleanly with strict TypeScript

---
*Phase: 02-units-economy-and-traits*
*Completed: 2026-02-14*
