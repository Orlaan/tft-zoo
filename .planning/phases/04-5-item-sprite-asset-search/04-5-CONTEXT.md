# Phase 4.5 (Inserted): Item Sprite Asset Search - Context

**Gathered:** 2026-02-15  
**Status:** Ready for execution (`04-5-01` first)

<domain>
## Phase Boundary

This inserted phase captures an explicit item-icon asset search pass before continuing with remaining game-flow/AI work.

In scope:
- discover candidate icon/sprite packs for all item IDs (components + completed items)
- evaluate licenses/commercial-use constraints and attribution requirements
- produce a per-item coverage matrix and source decision
- define handoff conventions for later import/integration

Out of scope:
- wiring icon textures into runtime UI
- animation polish, VFX, or combat-effect redesign
- replacing existing Phase 4 goals (`04-02`, `04-03`)
</domain>

<decisions>
## Implementation Decisions

- Insert this phase between completed `04-01` and planned `04-02` based on immediate request to search item sprites now.
- Keep this phase documentation-first (research + decision artifacts) so the integration implementation can be scheduled cleanly.
- Use `src/data/items.ts` as the source of truth for required coverage.
</decisions>

<specifics>
## Specific Ideas

- Prioritize icon readability at small UI sizes (item bench slots).
- Prefer free/open licenses first; keep paid fallback packs as explicitly marked alternatives.
- Record exact attribution text and URL requirements in a dedicated ledger.
</specifics>

<deferred>
## Deferred to Post-Search Execution

- Item icon import pipeline and runtime texture rendering in `ItemBenchUI`
- Asset normalization scripts (cropping/scaling/background cleanup)
- Visual QA in live prep/combat loop with icon overlays
</deferred>

---

*Phase: 04-5-item-sprite-asset-search*  
*Context gathered: 2026-02-15*
