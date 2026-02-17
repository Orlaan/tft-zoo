# Phase 3: Combat - Context

**Gathered:** 2026-02-14
**Status:** Ready for planning and execution

<domain>
## Phase Boundary

Units on opposing teams auto-fight via deterministic tick simulation: target nearest enemies, move on the hex grid, basic attack in range, gain mana, cast abilities, and die at 0 HP. Combat output must support rendering playback in the next plan (animations, health bars, damage numbers, recap).

In scope for this phase:
- Combat simulation and event log generation
- Health/mana/death state transitions
- Player HP damage from combat outcome and elimination checks
- Combat UI playback hooks (health bars, recap panel) in plan 03-02

Out of scope for this phase:
- Full round flow FSM (prep/combat timers, stage progression loops)
- Item effects
- Multi-opponent AI decision making (handled in Phase 4)

</domain>

<decisions>
## Implementation Decisions

### Architecture shape
- Keep simulation pure TypeScript, no Three.js imports in resolver modules.
- Resolver outputs an event log that the renderer can consume as playback instructions.
- Determinism is required: same seed + same inputs => same result.

### Combat modeling
- Tick loop with fixed step (100ms default) and max tick cap to avoid infinite combat.
- Nearest-enemy target selection with deterministic tie-break ordering.
- Movement is one-hex step pathing toward target using valid neighboring hexes.
- Abilities use data-driven dispatch keyed by existing unit `ability.effect`.

### Integration boundary
- Plan 03-01 implements simulation core and machine-verifiable outputs.
- Plan 03-02 consumes the event stream for visual playback and combat UI.

</decisions>

<specifics>
## Specific Ideas

- Use current board coordinates and unit definitions directly to avoid duplicate combat data sources.
- Support status effects with minimal model first: shield, stun, dodge-next, blind chance, temporary attack buffs.
- Emit coarse event types first (move/attack/cast/damage/death/end) to keep animator integration straightforward.

</specifics>

<deferred>
## Deferred Ideas

- Projectile travel timing and per-frame hit reactions
- Advanced pathfinding (A* with dynamic lane heuristics)
- Full ability-authored scripting system (retain simple effect dispatch for MVP)

</deferred>

---

*Phase: 03-combat*
*Context gathered: 2026-02-14*
