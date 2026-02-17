# 03-5-01 Asset Decision

**Date:** 2026-02-14  
**Phase:** 03-5-animal-asset-integration  
**Decision ID:** 03-5-01-D1

## Decision

Adopt a **hybrid source strategy with planned AI gap-fill**:

1. Use curated free/low-cost packs as the base for animals with acceptable coverage.
2. Use a strict sprite manifest + license ledger as source-of-truth.
3. Fill missing/low-quality animals using AI-generated sprites (PixelLab) in the selected style reference.

## Why

- Existing research confirms no single free pack covers all 20 zoo animals with consistent idle/attack/death states.
- This keeps immediate cost low while preserving a path to full roster completion.
- Governance artifacts (manifest + ledger) reduce legal and integration risk before renderer swap work.

## Research Basis

Primary source: `.planning/research/ANIMAL_SPRITES.md` (2026-02-14)

- Top recommendation: LPC + supplemental packs
- Confirmed gap: Zebra and Hyena have no strong free coverage
- Recommended practical fallback: PixelLab generation for missing units

## Chosen Quality Bar

- Required for "ready" status in manifest:
  - consistent framing/scale on board
  - clear silhouette at gameplay zoom
  - at least idle state for Phase 3.5 integration
- Required before phase close:
  - explicit plan for attack/death state support per unit (native pack or generated)

## Deferred to 03-5-02

- SpriteRenderer consumption of manifest paths
- Live texture replacement (placeholder -> real sprite)
- Visual QA pass in runtime
