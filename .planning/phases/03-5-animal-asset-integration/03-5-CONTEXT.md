# Phase 3.5 (Inserted): Animal Asset Integration - Context

**Gathered:** 2026-02-14
**Status:** Ready for planning

<domain>
## Phase Boundary

Replace current placeholder circle textures with real zoo animal sprite assets for all units, while keeping rendering and combat systems stable. This phase focuses on sourcing, licensing, normalization, and renderer integration of real assets.

In scope:
- Asset source decision and gap-fill strategy
- Sprite manifest per unit
- Asset import/normalization conventions (resolution, framing, naming)
- SpriteRenderer integration with fallback behavior

Out of scope:
- Item/game flow systems (Phase 4)
- Combat balance redesign
- Full VFX polish

</domain>

<decisions>
## Implementation Decisions

- This phase is inserted between combat and items/game-flow to avoid compounding technical debt from placeholder art.
- Existing asset research is already available and should be treated as the primary source:
  - `.planning/research/ANIMAL_SPRITES.md`
  - `.planning/research/UI_BOARD_ASSETS.md`
- No single free pack covers all 20 animals with consistent combat-ready animations; hybrid sourcing or AI generation is expected.

</decisions>

<specifics>
## Specific Ideas

- Keep a source-of-truth sprite manifest keyed by unit `defId`.
- Preserve placeholder fallback path until all animals are integrated.
- Document attribution/license obligations per source before merging assets.

</specifics>

<deferred>
## Deferred Ideas

- Shader/VFX polish and animation state machine upgrades
- Final art-direction overhaul beyond MVP consistency

</deferred>

---

*Phase: 03-5-animal-asset-integration*
*Context gathered: 2026-02-14*
