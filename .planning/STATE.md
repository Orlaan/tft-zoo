# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-14)

**Core value:** The core TFT gameplay loop -- buy, place, fight, adapt -- must feel satisfying and strategically interesting with zoo-themed animals on a hex board.
**Current focus:** Phase 2: Units, Economy, and Traits

## Current Position

Phase: 2 of 4 (Units, Economy, and Traits)
Plan: 1 of 3 in current phase
Status: In progress
Last activity: 2026-02-14 -- Completed 02-01-PLAN.md

Progress: [###.......] 30%

## Performance Metrics

**Velocity:**
- Total plans completed: 3
- Average duration: 3.3min
- Total execution time: 10min

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-board-and-rendering | 2/2 | 7min | 3.5min |
| 02-units-economy-and-traits | 1/3 | 3min | 3min |

**Recent Trend:**
- Last 5 plans: 01-01 (4min), 01-02 (3min), 02-01 (3min)
- Trend: stable

*Updated after each plan completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- [Roadmap]: Compressed research's 6 phases into 4 for quick depth -- merged traits into economy phase, merged items/flow/AI into final phase
- [Roadmap]: Axial hex coordinates from day one per research pitfall guidance
- [Roadmap]: Simulation/rendering separation established in Phase 1, enforced in Phase 3 combat
- [01-01]: Flat-top hex orientation with mesh.rotation.y = PI/6 for CylinderGeometry
- [01-01]: honeycomb x -> Three.js x, honeycomb y -> Three.js z mapping convention
- [01-01]: Shared CylinderGeometry, cloned MeshStandardMaterial per tile for independent emissive
- [01-01]: Camera at (centerX, 10, centerZ+8) for ~45-degree isometric view
- [01-02]: PlaneGeometry for sprites (not THREE.Sprite) for reliable raycasting
- [01-02]: Custom pointer events instead of DragControls for ghost-on-cursor UX
- [01-02]: OffscreenCanvas placeholder textures instead of PNG files
- [02-01]: Formulaic stat scaling: tier N base HP = 400 + (N-1)*150, attack = 40 + (N-1)*15 with role adjustments
- [02-01]: Bird trait uses 2/4 thresholds only (4 birds exist), all others use 2/4/6
- [02-01]: Cumulative XP thresholds for simpler level-up logic
- [02-01]: Star multipliers apply to base stats from definition, not current stats
- [02-01]: UnitFactory.upgradeUnit preserves survivor ID for board position continuity

### Pending Todos

None yet.

### Blockers/Concerns

- Asset sourcing: No single sprite pack covers all 20 zoo animals with consistent style and battle animations. May need PixelLab.ai ($12-25) or accept style inconsistency for MVP.
- Combat ability design: 20 unique animal abilities have placeholder effect keys defined in 02-01. Creative design needed during Phase 3 planning.

## Session Continuity

Last session: 2026-02-14
Stopped at: Completed 02-01-PLAN.md
Resume file: None
