# Phase 4: Items, Game Flow, and AI - Context

**Gathered:** 2026-02-15  
**Status:** Ready for execution (`04-01` first)

<domain>
## Phase Boundary

Phase 4 completes the remaining game loop systems that were intentionally deferred:

- Item definitions, combining, inventory/equip flow, and item bench UI
- Round/state orchestration (prep/combat/PvE/carousel) in a dedicated phase manager
- AI opponents, scouting, and end-of-game flow

Current execution scope is **04-01 only**:
- item data model
- pairwise combine logic
- runtime item inventory + equip constraints
- item bench UI integration with existing board/shop/combat systems

Out of scope for 04-01:
- PvE drops and carousel sequencing
- multi-opponent AI economy/positioning behavior
- scouting and win/loss screen
</domain>

<decisions>
## Implementation Decisions

- Keep item logic data-driven with explicit component/completed item registries.
- Treat item effects as stat bonuses for initial integration; effect keys are tracked for later expansion.
- Reuse existing state/render separation pattern:
  - state/system layers remain Three.js-free
  - UI remains DOM overlays
- Enforce the 3-item cap at equip time and also during star-up merges (overflow returns to item bench).
</decisions>

<specifics>
## Specific Ideas

- 6 base components combine into 15 completed items using unordered pair recipes.
- Item bench is an explicit slot array store (separate from unit bench).
- ItemBench UI supports:
  - debug component grants (until PvE drops are implemented)
  - selecting two components to combine
  - selecting one item + one unit to equip
- Combat input should consume item-adjusted unit stats via stat overrides.
</specifics>

<deferred>
## Deferred to 04-02 / 04-03

- PvE round item drops and carousel pickup flow
- non-stat completed item effects/procs
- AI understanding of itemization choices
</deferred>

---

*Phase: 04-items-game-flow-and-ai*  
*Context gathered: 2026-02-15*
