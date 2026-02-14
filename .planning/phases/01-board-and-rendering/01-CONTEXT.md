# Phase 1: Board and Rendering - Context

**Gathered:** 2026-02-14
**Status:** Ready for planning

<domain>
## Phase Boundary

3D hex board rendered in the browser with animal sprites and drag-and-drop placement. Players see a hex grid, place animal sprites on tiles, and reposition them by dragging. No combat, no shop, no economy -- just the board, sprites, and placement interaction.

</domain>

<decisions>
## Implementation Decisions

### Board visual style
- Colorful and playful tone -- bright colors, rounded edges, zoo/cartoon vibe
- Grassy terrain textured hex tiles -- natural zoo ground feel
- Glow/highlight effect on hex hover (tile brightens or gets colored border glow)
- Minimal board edges -- just the hex grid on a simple ground plane, no environmental decoration

### Camera and perspective
- Classic isometric camera at ~45 degree angle -- standard TFT auto-battler view
- Fixed rotation -- camera stays at one angle, no orbit
- Fixed zoom -- whole board always visible, no scroll-to-zoom
- 4 rows x 7 columns hex grid -- standard TFT board size

### Sprite presentation
- Simple/chibi art style -- cute simplified cartoon, big heads, small bodies, expressive
- Static sprites in Phase 1 -- no idle animations, animations come with combat later
- Glowing ring beneath sprite for selection highlight -- colored circle on the hex
- Billboard sprites -- always face the camera (standard 2D-in-3D approach)

### Drag-and-drop interaction
- Ghost-on-cursor drag -- semi-transparent copy follows cursor while original dims in place
- Highlight hovered hex only during drag -- only the hex under cursor highlights, minimal visual noise
- Swap positions when dropping on occupied hex -- two units trade places
- Instant snap on drop -- unit immediately appears at hex center, no animation delay

### Claude's Discretion
- Exact hex tile texture/shader implementation
- Lighting setup and shadow behavior
- Sprite scale relative to hex size
- Ground plane material and color
- Hex grid line thickness and color

</decisions>

<specifics>
## Specific Ideas

- Board should feel like a zoo arena -- grassy terrain tiles reinforce the zoo theme
- Chibi/cute animal style matches the playful tone -- think big expressive eyes, chunky proportions
- TFT's 4x7 board is proven for auto-battler gameplay and works well with ~20 unit roster

</specifics>

<deferred>
## Deferred Ideas

None -- discussion stayed within phase scope

</deferred>

---

*Phase: 01-board-and-rendering*
*Context gathered: 2026-02-14*
