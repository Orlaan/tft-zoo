---
phase: 03-combat
plan: 01
subsystem: combat-core
tags: [typescript, deterministic-simulation, tick-loop, combat, pathfinding, abilities]
requires:
  - phase: 02-03
    provides: unit definitions, board coordinate math, trait/economy baseline
provides:
  - Combat domain types for deterministic simulation input/output/events
  - Seeded RNG utility for replay-stable randomness
  - Pure CombatResolver with targeting, movement, attacks, mana, abilities, and death handling
  - Combat outcome payload including recap, survivors, and HP damage
affects: [03-02 animator playback, phase 4 flow/round integration]
tech-stack:
  added: []
  patterns: [pure resolver, event-log-first simulation, deterministic tie breaks]
key-files:
  created:
    - src/types/combat.ts
    - src/systems/SeededRng.ts
    - src/systems/CombatResolver.ts
  modified:
    - src/types/index.ts
key-decisions:
  - "Fixed tick simulation (100ms default) with max tick cap to avoid infinite fights"
  - "All randomness routed through SeededRng; no Math.random calls in resolver"
  - "Ability effects grouped into MVP families with graceful default fallback"
  - "Result object includes both timeline events and recap state for renderer/UI consumers"
patterns-established:
  - "Nearest-target selection with deterministic ordering and seeded tie breaks"
  - "Movement chooses unoccupied neighbor that strictly reduces hex distance"
  - "Status effects tracked as typed runtime state (shield, stun, blind, dodge, timed buffs)"
duration: completed
completed: 2026-02-14
---

# Phase 3 Plan 1: Combat Resolver Summary

**Deterministic combat simulation core is now implemented and verified.**

## Accomplishments

- Added combat domain contracts in `src/types/combat.ts`:
  - typed unit seeds, runtime unit model, event union, config, and result payload
- Added seeded RNG in `src/systems/SeededRng.ts` for replay-stable randomness
- Implemented `resolveCombat` in `src/systems/CombatResolver.ts`:
  - initializes combat units from unit definitions + star multipliers
  - nearest-target acquisition on hex grid
  - one-step movement pathing via valid neighbors
  - basic attacks with hit/miss, dodge, shield, mana gain, cooldowns
  - ability casts keyed by existing unit `ability.effect` values
  - death processing, recap aggregation, winner/draw resolution
  - post-combat HP damage payload based on survivors and stage scaling
- Re-exported combat types from `src/types/index.ts` for shared usage

## Verification

- `npx tsc --noEmit`: PASS
- `npm run build`: PASS
- Determinism smoke check via `npx tsx` inline script:
  - same input + same seed executed twice
  - result stability: `stable=true`
  - sample run output: `winner=enemy`, `ticks=238`, `events=151`

## Notes / Remaining Risk

- Combat animation and UI playback are not wired yet (planned in `03-02`).
- Ability handling is intentionally grouped and simplified for MVP; balance/polish tuning remains.

---
*Phase: 03-combat*
*Completed: 2026-02-14*
