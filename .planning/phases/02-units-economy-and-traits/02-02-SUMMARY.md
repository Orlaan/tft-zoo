---
phase: 02-units-economy-and-traits
plan: 02
subsystem: economy-and-shop-loop
tags: [typescript, zustand, shop, economy, bench, hud, input, star-upgrade]
requires:
  - phase: 02-01
    provides: Unit data, UnitPool, UnitFactory, PlayerState, event bus
provides:
  - ShopManager with roll, reroll, buy, sell, XP-buy flows
  - EconomyManager income/interest/streak calculation helpers
  - ShopState and BenchState zustand stores
  - Shop UI, Bench UI, and Player HUD DOM overlays
  - Bench-to-board placement flow with board size limit enforcement
  - Board right-click sell interaction
  - Cross-bench-and-board star-upgrade resolution
affects: [02-03 trait panel updates, 03 combat roster/state consumption]
tech-stack:
  added: []
  patterns: [domain stores, event-driven UI updates, DOM overlay + canvas isolation, pure logic systems]
key-files:
  created:
    - src/systems/ShopManager.ts
    - src/systems/EconomyManager.ts
    - src/state/ShopState.ts
    - src/state/BenchState.ts
    - src/ui/ShopUI.ts
    - src/ui/BenchUI.ts
    - src/ui/PlayerHUD.ts
  modified:
    - src/main.ts
    - src/rendering/InputHandler.ts
    - src/rendering/SpriteRenderer.ts
key-decisions:
  - "Shop roll uses level odds -> tier selection -> weighted pick by remaining pool copies"
  - "Unit instances tracked by ShopManager registry to support board+bench triple merges and sells"
  - "Board unit selling exposed via right-click on sprite in InputHandler"
  - "Board limit checked before bench drag; level-up updates limit through LEVEL_UP event"
patterns-established:
  - "UI overlays subscribe to zustand stores and never hold gameplay source-of-truth"
  - "Shop/economy state transitions emit typed events through EventBus"
  - "Star upgrades preserve survivor ID and emit UNIT_STARRED_UP for visual sync"
duration: resumed-and-finalized
completed: 2026-02-14
---

# Phase 2 Plan 2: Shop, Economy, Bench, and HUD Summary

**Interactive economy loop implemented: roll shop, buy units, manage bench, place to board, level up, reroll, and sell**

## Accomplishments

- Added `ShopManager` with:
  - shop rolling by level odds
  - reroll for 2 gold
  - buy to bench with pool depletion
  - sell from bench/board with correct star-based refund and pool return
  - XP purchase (4 gold -> 4 XP)
  - auto star-upgrade checks across bench + board
- Added `EconomyManager` for round income breakdown and application helpers.
- Added `ShopState` (5 slots + lock flag) and `BenchState` (9 slots + replacement/removal actions).
- Added `ShopUI`, `BenchUI`, and `PlayerHUD` overlays with real-time updates from stores.
- Added bench-to-board placement wiring and board-size limit enforcement via player level.
- Extended `SpriteRenderer` with all 20 unit placeholder colors and star texture updates.
- Added right-click board selling through `InputHandler` callback integration.

## Verification Run

- `npx tsc --noEmit` passed.
- `npm run build` passed (Vite build successful).

## Notes / Remaining Risk

- Shop card owned-count hint from the original plan is not displayed yet.
- Full UX behavior (drag feel, click isolation, and end-to-end game loop) still requires manual browser verification with `npm run dev`.

---
*Phase: 02-units-economy-and-traits*
*Completed: 2026-02-14*
