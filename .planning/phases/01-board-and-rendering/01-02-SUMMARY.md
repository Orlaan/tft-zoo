---
phase: 01-board-and-rendering
plan: 02
subsystem: rendering
tags: [three.js, sprites, drag-and-drop, raycasting, billboard, input-handling]
requires:
  - phase: 01-01
    provides: 3D hex board with scene, camera, board state, hex math
provides:
  - Billboard sprite rendering with placeholder textures
  - Texture loading with cache (AssetLoader)
  - Full drag-and-drop unit placement (ghost, snap, swap)
  - InputHandler with raycasting pointer events
affects: [02 economy and shop UI, 03 combat animations]
tech-stack:
  added: []
  patterns: [billboard sprites via quaternion.copy, custom raycasting drag-and-drop, OffscreenCanvas placeholder textures, ghost-on-cursor UX]
key-files:
  created:
    - src/rendering/AssetLoader.ts
    - src/rendering/SpriteRenderer.ts
    - src/rendering/InputHandler.ts
  modified:
    - src/main.ts
key-decisions:
  - "PlaneGeometry for sprites (not THREE.Sprite) for reliable raycasting"
  - "OffscreenCanvas placeholder textures (colored circles with names) instead of PNG files"
  - "Custom pointer event handlers instead of DragControls for ghost-on-cursor behavior"
  - "Ground plane intersection for ghost tracking, hex tile raycasting for snap targeting"
patterns-established:
  - "Billboard: sprite.quaternion.copy(camera.quaternion) each frame"
  - "Drag UX: ghost-on-cursor + dimmed original + selection ring + hex highlight"
  - "Sprite material: transparent, alphaTest 0.1, DoubleSide, depthWrite false"
  - "InputHandler owns all pointer events, replaces inline main.ts handlers"
duration: 3min
completed: 2026-02-14
---

# Phase 1 Plan 2: Sprites, Asset Loading, and Drag-and-Drop Placement Summary

**Billboard sprite planes with OffscreenCanvas placeholders, raycasting drag-and-drop with ghost-on-cursor, hex snapping, and unit swap on occupied tiles**

## Performance
- **Duration:** 3 minutes
- **Started:** 2026-02-14T21:20:00Z
- **Completed:** 2026-02-14T21:23:30Z
- **Tasks:** 2/2 (+ 1 human-verify checkpoint approved)
- **Files created:** 3, modified: 1

## Accomplishments
- Built AssetLoader with promise-based texture loading and cache
- Created SpriteRenderer with OffscreenCanvas placeholder textures (lion, eagle, shark, penguin) as billboard PlaneGeometry sprites
- Implemented InputHandler with full drag-and-drop: ghost-on-cursor, hex highlighting during drag, snap-to-hex on drop, swap on occupied, return-to-origin outside grid
- Selection ring renders beneath dragged unit without z-fighting
- Wired all components in main.ts with 4 test units and billboard updates in animation loop
- Human verification passed: all drag-and-drop behaviors confirmed working

## Task Commits
1. **Task 1: Asset loader, sprite renderer, and placeholder sprites** - `9b7b077` (feat)
2. **Task 2: Drag-and-drop input handler with ghost, snapping, and swap** - `2b2492e` (feat)

**Plan metadata:** (this commit)

## Files Created/Modified
- `src/rendering/AssetLoader.ts` - Promise-based texture loader with cache, SRGB color space, NearestFilter
- `src/rendering/SpriteRenderer.ts` - Billboard sprite manager with placeholder textures, selection ring, opacity control
- `src/rendering/InputHandler.ts` - Custom raycasting drag-and-drop with ghost, hex highlight, snap, swap
- `src/main.ts` - Updated: wires SpriteRenderer + InputHandler, places 4 test units, billboard updates in loop

## Decisions Made
- Used OffscreenCanvas to generate placeholder textures at runtime instead of requiring PNG files
- Custom pointer event handling rather than Three.js DragControls (needed ghost-on-cursor behavior)
- Ground plane ray intersection for smooth ghost tracking, separate hex tile raycasting for snap targeting

## Deviations from Plan
None - plan executed exactly as written.

## Issues Encountered
None.

## Next Phase Readiness
Phase 1 is complete. All 4 success criteria from the roadmap are met:
1. 3D hex grid renders with Three.js ✓
2. 2D sprite planes display correctly (billboard, correct scale) ✓
3. Drag-and-drop onto hex tiles with snapping works ✓
4. Axial coordinates used internally with correct conversion ✓

Ready for Phase 2: Units, Economy, and Traits.

---
*Phase: 01-board-and-rendering*
*Completed: 2026-02-14*
