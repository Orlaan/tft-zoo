---
phase: 04-items-game-flow-and-ai
plan: 01
subsystem: item-system-foundation
tags: [items, inventory, recipes, ui, combat-stats]
requires:
  - phase: 03-5-animal-asset-integration
    provides: stable board/shop/combat runtime and manifest-driven rendering
provides:
  - 6 component item definitions and 15 completed item recipes
  - Item bench store and ItemSystem orchestration (grant/combine/equip)
  - Item bench UI panel for inventory interactions
  - Item equip cap enforcement (3 items) including star-up overflow handling
  - Combat stat overrides sourced from equipped item bonuses
affects: [04-02 game phase flow, 04-03 AI itemization behavior]
tech-stack:
  added: []
  patterns: [data-driven item recipes, store-backed inventory, fail-safe combine semantics]
key-files:
  created:
    - src/data/items.ts
    - src/state/ItemState.ts
    - src/systems/ItemSystem.ts
    - src/ui/ItemBenchUI.ts
    - .planning/phases/04-items-game-flow-and-ai/04-CONTEXT.md
    - .planning/phases/04-items-game-flow-and-ai/04-01-PLAN.md
  modified:
    - src/core/EventBus.ts
    - src/types/index.ts
    - src/systems/UnitFactory.ts
    - src/systems/ShopManager.ts
    - src/systems/CombatManager.ts
    - src/main.ts
    - src/data/constants.ts
key-decisions:
  - "Items are data-driven with explicit component/completed registries and recipe lookup"
  - "Invalid combine attempts never consume components"
  - "Equipped items are non-removable in current UI and capped to 3 per unit"
  - "Combat reads item-adjusted stat overrides rather than mutating resolver internals"
patterns-established:
  - "Item bench and unit bench remain separate stores with clear ownership"
  - "Star-up merge overflow emits ITEM_RETURNED_TO_BENCH for recovery into item bench"
duration: completed
completed: 2026-02-15
---

# Phase 4 Plan 1: Item System Foundation Summary

**04-01 is complete.**

## Accomplishments

- Added item data layer:
  - `src/data/items.ts` defines:
    - 6 base components (`claw`, `shell`, `feather`, `fang`, `scale`, `horn`)
    - 15 completed pairwise recipes
    - stat bonus utility (`applyItemStatBonuses`)
- Added item inventory store:
  - `src/state/ItemState.ts` with fixed slot bench state and mutation APIs
- Added item runtime orchestration:
  - `src/systems/ItemSystem.ts`
    - grant component/random component
    - combine two slots with invalid-recipe safety
    - equip from item bench slot to a target unit
- Added item UI:
  - `src/ui/ItemBenchUI.ts`
    - debug component grant controls
    - slot selection and combine
    - unit selector and equip flow
- Integrated runtime wiring:
  - `src/main.ts`
    - instantiates `ItemSystem` + `ItemBenchUI`
    - routes `ITEM_RETURNED_TO_BENCH` overflow events back into item bench
    - includes item panel in prep interaction lock + pointer isolation
- Enforced item constraints in unit lifecycle:
  - `src/systems/ShopManager.ts`
    - `addItemToUnit(...)` with 3-item cap
    - star-up merges cap items and emit overflow return events
    - exposes owned units with location for item targeting UI
- Combat integration:
  - `src/systems/CombatManager.ts` now passes item-adjusted stat overrides into resolver seeds.

## Verification

- `npx tsc --noEmit`: PASS
- `npm run build`: PASS
- Recipe integrity check:
  - components: `6`
  - completed items: `15`
  - valid pairwise recipes: `15/15`

## Notes / Remaining Risk

- Manual browser smoke for UX flow is still recommended:
  - add components
  - combine
  - equip on board/bench units
  - confirm cap behavior at `3/3`
- Non-stat completed item proc/effect behavior is intentionally deferred; `effectKey` metadata is now in place for 04-02/04-03 integration.

---
*Phase: 04-items-game-flow-and-ai*  
*Completed: 2026-02-15*
