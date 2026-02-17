---
phase: 03-combat
plan: 02
subsystem: combat-playback-and-ui
tags: [combat, threejs, dom-overlay, health-bars, recap, hp-system]
requires:
  - phase: 03-01
    provides: deterministic combat resolver with event timeline and outcome payload
provides:
  - CombatManager bridge from board state -> resolver -> animator
  - CombatAnimator event-log playback with movement/attack/cast/death visuals
  - Health bar and floating damage number overlays during combat
  - CombatOverlay UI with start control, playback speed, and recap panel
  - Player HP loss application and elimination signal on 0 HP
affects: [phase 4 game flow wiring and round orchestration]
tech-stack:
  added: []
  patterns: [simulation-render decoupling, event-driven combat lifecycle, timeline playback]
key-files:
  created:
    - src/systems/CombatManager.ts
    - src/rendering/CombatAnimator.ts
    - src/ui/CombatOverlay.ts
  modified:
    - src/main.ts
    - src/core/EventBus.ts
    - src/ui/PlayerHUD.ts
    - src/rendering/InputHandler.ts
    - src/systems/ShopManager.ts
key-decisions:
  - "CombatManager owns stage progression and post-combat HP application"
  - "Animator consumes resolver timeline as source of truth and never re-simulates combat logic"
  - "Prep interactions are disabled during combat playback to prevent state corruption"
  - "Enemy team generation is deterministic per combat seed and stage-based cost/star scaling"
patterns-established:
  - "Lifecycle events COMBAT_STARTED/COMBAT_ENDED/PLAYER_ELIMINATED emitted via event bus"
  - "Right-side combat overlay controls start/speed and displays recap"
duration: completed
completed: 2026-02-14
---

# Phase 3 Plan 2: Combat Animator and HP System Summary

**Combat playback and outcome UI are now wired on top of the deterministic resolver.**

## Accomplishments

- Added `CombatManager` (`src/systems/CombatManager.ts`):
  - builds player team from current board placements
  - generates deterministic enemy team per stage/seed
  - calls `resolveCombat(...)`
  - starts playback through `CombatAnimator`
  - applies player HP damage after playback and emits elimination event at 0 HP
- Added `CombatAnimator` (`src/rendering/CombatAnimator.ts`):
  - consumes timeline events (`MOVE`, `ATTACK`, `ABILITY_CAST`, `DAMAGE`, `DEATH`, `END`)
  - animates movement and action pulses
  - renders world-anchored health bars and floating damage numbers
  - restores player sprites and cleans temporary enemy sprites after combat
- Added `CombatOverlay` (`src/ui/CombatOverlay.ts`):
  - start combat button
  - playback speed controls (1x/2x/3x)
  - post-combat recap list sorted by damage dealt
- Updated integration and lifecycle wiring:
  - `src/main.ts`: instantiated manager/animator/overlay, disabled prep interactions during combat, updated animation loop
  - `src/core/EventBus.ts`: added `COMBAT_STARTED`, `COMBAT_ENDED`, `PLAYER_ELIMINATED`
  - `src/ui/PlayerHUD.ts`: added HP display and elimination presentation
  - `src/rendering/InputHandler.ts`: added global interaction enable/disable gate
  - `src/systems/ShopManager.ts`: exposed read-only `getUnitInstance` for combat setup

## Verification

- `npx tsc --noEmit`: PASS
- `npm run build`: PASS

## Notes / Remaining Risk

- Manual browser smoke for interaction feel and visual pacing is still required (`npm run dev`).
- Current combat visuals are MVP-level (simple pulses/fades); polish can be layered without changing simulation contracts.

---
*Phase: 03-combat*
*Completed: 2026-02-14*
