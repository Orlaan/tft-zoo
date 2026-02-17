---
phase: 02-units-economy-and-traits
plan: 03
subsystem: traits-and-synergy-ui
tags: [typescript, traits, pure-function, dom-ui, event-bus]
requires:
  - phase: 02-02
    provides: board placements, shop/bench loop, UI/event wiring foundation
provides:
  - TraitEngine pure function for board composition -> ActiveTrait[]
  - TraitPanel left-side synergy UI with tier badges and threshold progress
  - Main wiring for live trait recalculation on board composition events
affects: [03 combat stat application and trait bonus consumption]
tech-stack:
  added: []
  patterns: [stateless trait recomputation, event-driven recalculation, data-driven trait metadata]
key-files:
  created:
    - src/systems/TraitEngine.ts
    - src/ui/TraitPanel.ts
  modified:
    - src/main.ts
key-decisions:
  - "Trait calculation always recomputes from current board state (no incremental diffs)"
  - "Only board units contribute to trait counts; bench units are excluded"
  - "Trait panel shows active and inactive-with-count traits, hides zero-count traits"
patterns-established:
  - "TraitEngine returns sorted traits: active tiers first, then inactive by count"
  - "Main emits TRAITS_UPDATED after every relevant board composition event"
duration: completed
completed: 2026-02-14
---

# Phase 2 Plan 3: Trait Engine and Trait Panel Summary

**Trait synergy system implemented with live recalculation and UI feedback**

## Accomplishments

- Added `calculateTraits(boardUnits)` in `src/systems/TraitEngine.ts`:
  - resolves unit definitions from `defId`
  - counts all trait IDs from board units
  - computes current tier, next threshold, and current bonuses
  - sorts output for UI priority (active first)
- Added `TraitPanel` in `src/ui/TraitPanel.ts`:
  - left-side overlay panel
  - trait badge, name, axis label, count/threshold progress
  - Bronze/Silver/Gold tier badges
  - bonus text formatting by stat and value
  - inactive-with-count traits shown in muted style
- Updated `src/main.ts`:
  - instantiate trait panel
  - recalculate traits on `UNIT_PLACED`, `UNIT_REMOVED_FROM_BOARD`, `UNIT_SOLD`, and `UNIT_STARRED_UP`
  - emit `TRAITS_UPDATED` with current active traits
  - initial trait calculation on startup

## Verification Run

- `npx tsc --noEmit` passed.
- `npm run build` passed.

## Notes / Remaining Risk

- Visual tuning and interaction feel still need manual browser pass (`npm run dev`) to validate UX behavior under real input.

---
*Phase: 02-units-economy-and-traits*
*Completed: 2026-02-14*
