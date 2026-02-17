# Phase 3: Combat - Research

**Researched:** 2026-02-14
**Domain:** Deterministic auto-battler combat simulation, tick-loop state machines, event-log playback boundaries
**Confidence:** HIGH

## Summary

The project already has strong separation between pure game logic (`src/systems`, `src/state`, `src/data`) and rendering (`src/rendering`). Combat should preserve this by implementing a pure resolver that consumes combat setup data and emits a deterministic event log plus final outcome.

The existing assets support this directly:
- Hex distance and neighbors exist in `src/grid/HexMath.ts`
- Unit base stats + ability metadata exist in `src/data/units.ts`
- Trait bonuses exist in `src/data/traits.ts`
- Event bus exists in `src/core/EventBus.ts`

Primary recommendation:
1. Build `CombatResolver` as a pure module with no store mutations.
2. Drive simulation by fixed-size ticks and accumulated per-unit timers.
3. Emit typed combat events to be consumed by `CombatAnimator` in plan 03-02.

## Architecture Patterns

### Pattern 1: Pure Resolver, External Integrator

`CombatResolver.resolve(input, config)` returns:
- timeline event list
- per-unit damage totals
- survivors by team
- winner/draw
- player HP damage payload

No DOM, no Three.js, no direct Zustand writes.

### Pattern 2: Deterministic Randomness

Use a seeded PRNG (Mulberry32 or equivalent) for all stochastic steps:
- tie-breaks among equal-distance targets
- chance-based effects (blind/miss, dodge-next)

Never call `Math.random()` inside combat logic.

### Pattern 3: Event-First Simulation

Every meaningful action emits an event:
- `COMBAT_MOVE`
- `COMBAT_ATTACK`
- `COMBAT_ABILITY_CAST`
- `COMBAT_DAMAGE`
- `COMBAT_MANA`
- `COMBAT_DEATH`
- `COMBAT_END`

This lets 03-02 replay combat at variable speeds without re-simulating.

### Pattern 4: Data-Driven Ability Dispatch

Use the current ability `effect` keys as dispatch labels and map them to a compact MVP effect implementation:
- single-target damage/stun
- area damage
- self/team buffs
- shield/blind/dodge effects

Unsupported keys should degrade gracefully to a default single-target damage cast.

## Common Pitfalls

1. Non-deterministic target order
- Root cause: iterating map/object keys without stable ordering.
- Mitigation: sort candidates by distance, hp, id; use seeded RNG only for final tie breaks.

2. Infinite combat loops
- Root cause: units unable to path to enemies or zero-damage states.
- Mitigation: max tick cap + fallback draw result.

3. Path blocking deadlocks
- Root cause: naive movement into occupied tiles.
- Mitigation: choose best available neighbor that decreases distance; if none, unit idles that tick.

4. Ability complexity explosion
- Root cause: implementing every effect uniquely in first pass.
- Mitigation: grouped MVP effect families with clear defaults.

5. Desync between sim and animation
- Root cause: animator recomputing logic from render state.
- Mitigation: animator must consume resolver event log as source of truth.

## Open Questions

1. Exact mana gain tuning from damage dealt/taken:
- MVP recommendation: fixed mana on attack + fixed mana on being hit.

2. Stage damage formula:
- MVP recommendation: `survivorCount + floor(stage / 2)` with minimum 1.

3. Trait application timing in combat:
- MVP recommendation: apply precomputed trait bonuses at combat start and keep static for that fight.

## Metadata

**Confidence breakdown:**
- Resolver architecture: HIGH
- Deterministic simulation strategy: HIGH
- Ability simplification strategy: HIGH
- Exact balance tuning values: MEDIUM (needs playtesting)

**Research date:** 2026-02-14
**Valid until:** 2026-03-14
