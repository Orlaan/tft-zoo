# Phase 1: Board and Rendering - Research

**Researched:** 2026-02-14
**Domain:** Three.js 3D hex grid rendering, 2D sprite billboarding, drag-and-drop via raycasting
**Confidence:** HIGH

## Summary

Phase 1 covers three technical domains: (1) rendering a 3D hex grid board with Three.js, (2) displaying 2D animal sprites as billboard planes in the 3D scene, and (3) implementing drag-and-drop unit placement via raycasting. All three domains are well-established Three.js patterns with authoritative documentation.

The hex grid uses flat-top hexagonal CylinderGeometry tiles positioned via axial coordinates (q, r). The honeycomb-grid library handles all coordinate math (axial, pixel conversion, neighbors, distance), while Three.js handles rendering. Sprites use PlaneGeometry with transparent PNG textures, billboarded to always face the camera via `quaternion.copy(camera.quaternion)`. Drag-and-drop uses custom pointer event handlers with Raycaster to pick sprites, track movement across a ground plane, and snap to hex positions on drop.

**Primary recommendation:** Build the hex grid math layer (using honeycomb-grid) completely separate from the Three.js rendering layer. The grid module converts between axial coords and world positions; the rendering module places Three.js objects at those positions. This separation is the foundation for all future phases.

## Standard Stack

The stack is already defined in the project-level STACK.md research. This section covers Phase 1-specific usage.

### Core (Phase 1 Only)

| Library | Version | Purpose | Phase 1 Usage |
|---------|---------|---------|---------------|
| Three.js | ^0.182.0 | 3D rendering | Scene, camera, renderer, CylinderGeometry hex tiles, PlaneGeometry sprites, Raycaster, TextureLoader |
| honeycomb-grid | ^4.1.5 | Hex coordinate math | defineHex, Grid, rectangle traverser, hexToPoint, pointToCube, neighbor lookups |
| TypeScript | ~5.9.3 | Type safety | HexCoord types, strict interfaces for grid/rendering boundary |
| Vite | ^7.3.0 | Dev server + build | HMR for rapid Three.js iteration, asset serving for sprite PNGs |

### Supporting (Phase 1 Only)

| Library | Version | Purpose | When Used |
|---------|---------|---------|-----------|
| lil-gui | ^0.21.0 | Debug panel | Tweaking camera angle, hex size, lighting, sprite scale during development |
| Zustand (vanilla) | ^5.0.11 | Board state | Tracks which units are placed on which hexes, selected unit, drag state |

### Not Needed in Phase 1

| Library | Why Not Yet |
|---------|------------|
| @tweenjs/tween.js | No animations in Phase 1 (static sprites, instant snap on drop) |
| mitt | No cross-system events yet (single-system phase) |
| Vitest | Tests should be set up, but heavy test coverage comes in Phase 2+ with game logic |

## Architecture Patterns

### Recommended Project Structure (Phase 1 Files)

```
src/
├── grid/                    # Pure hex math (NO Three.js imports)
│   ├── HexGrid.ts            # Grid state: which hexes exist, occupancy map
│   ├── HexMath.ts            # Axial coord helpers wrapping honeycomb-grid
│   └── types.ts              # HexCoord { q, r }, GridConfig, etc.
├── rendering/               # Three.js presentation (reads grid state)
│   ├── SceneManager.ts        # Scene, camera, renderer, lights, animation loop
│   ├── BoardRenderer.ts       # Creates hex tile meshes, positions them, handles highlights
│   ├── SpriteRenderer.ts      # Creates billboard sprite planes, manages textures
│   ├── InputHandler.ts        # Pointer events, raycasting, drag-and-drop logic
│   └── AssetLoader.ts         # TextureLoader wrapper, texture caching
├── state/                   # Game state (NO Three.js imports)
│   └── BoardState.ts          # Zustand vanilla store: unit placements, selection
├── types/                   # Shared type definitions
│   └── index.ts               # Unit, HexCoord, BoardSlot interfaces
├── assets/                  # Static files
│   └── sprites/               # Animal PNG files
├── style.css                # Canvas styling, ground color
└── main.ts                  # Bootstrap: create scene, grid, wire up input
```

### Pattern 1: Hex Grid with honeycomb-grid

**What:** Use honeycomb-grid's `defineHex` and `Grid` to manage the hex coordinate system. The library handles axial-to-pixel and pixel-to-axial conversion, neighbor lookups, and grid traversal. Three.js only reads pixel positions from the grid.

**When to use:** All hex coordinate operations -- placement validation, position lookup, neighbor finding, mouse-to-hex conversion.

**Example:**
```typescript
// grid/HexMath.ts
import { defineHex, Grid, rectangle, Orientation } from 'honeycomb-grid';

// Define hex properties matching the Three.js scene scale
const Tile = defineHex({
  dimensions: 1,                    // radius in world units
  orientation: Orientation.FLAT,    // flat-top hexagons
  origin: 'topLeft',                // origin at top-left for consistent positioning
});

// Create 4x7 grid (TFT standard)
const grid = new Grid(Tile, rectangle({ width: 7, height: 4 }));

// Get world position for a hex
function hexToWorld(q: number, r: number): { x: number; z: number } {
  const hex = grid.getHex({ q, r });
  if (!hex) throw new Error(`Invalid hex: ${q}, ${r}`);
  // honeycomb-grid gives x,y; we map to Three.js x,z (y is up)
  return { x: hex.x, z: hex.y };
}

// Convert world position (from raycaster) to hex coordinate
function worldToHex(worldX: number, worldZ: number): { q: number; r: number } | null {
  // honeycomb-grid's pointToCube handles the math
  const hex = grid.pointToHex({ x: worldX, y: worldZ }, { allowOutside: false });
  return hex ? { q: hex.q, r: hex.r } : null;
}
```

### Pattern 2: CylinderGeometry Hex Tiles

**What:** Each hex tile is a `THREE.CylinderGeometry` with `radialSegments: 6` to create a hexagonal prism. Low height (0.1-0.2 units) creates a tile-like appearance. Rotate 90 degrees on X-axis to lay flat, then rotate 30 degrees on Y-axis for flat-top orientation.

**When to use:** Creating the visual hex board.

**Example:**
```typescript
// rendering/BoardRenderer.ts
import * as THREE from 'three';

const HEX_RADIUS = 1;
const HEX_HEIGHT = 0.15;

function createHexTileMesh(): THREE.Mesh {
  // 6 radial segments = hexagonal prism
  const geometry = new THREE.CylinderGeometry(
    HEX_RADIUS,    // radiusTop
    HEX_RADIUS,    // radiusBottom
    HEX_HEIGHT,    // height
    6              // radialSegments -- this makes it hexagonal
  );

  const material = new THREE.MeshStandardMaterial({
    color: 0x4a7c3f,       // grassy green
    roughness: 0.8,
    metalness: 0.1,
    flatShading: true,      // crisp hex edges
  });

  const mesh = new THREE.Mesh(geometry, material);

  // CylinderGeometry is vertical by default; no rotation needed
  // since Three.js CylinderGeometry's Y-axis IS the height axis.
  // Position the tile so its top surface sits at y=0
  mesh.position.y = -HEX_HEIGHT / 2;

  // Rotate for flat-top orientation (align flat edge to face camera)
  mesh.rotation.y = Math.PI / 6; // 30 degrees

  return mesh;
}
```

### Pattern 3: Isometric Camera Setup

**What:** A perspective camera positioned at a ~45-degree angle looking down at the board center. Fixed position, no orbit controls. The camera sees the entire 4x7 board without scrolling.

**When to use:** Scene initialization, once.

**Example:**
```typescript
// rendering/SceneManager.ts
import * as THREE from 'three';

function createCamera(boardWidth: number, boardHeight: number): THREE.PerspectiveCamera {
  const camera = new THREE.PerspectiveCamera(
    45,                                    // FOV
    window.innerWidth / window.innerHeight, // aspect ratio
    0.1,                                   // near
    100                                    // far
  );

  // Position for ~45 degree isometric-like view
  // Board center is roughly at (boardWidth/2, 0, boardHeight/2)
  const centerX = boardWidth / 2;
  const centerZ = boardHeight / 2;
  const distance = 12; // adjust to fit entire board in view

  camera.position.set(
    centerX,                    // x: centered on board
    distance * Math.sin(Math.PI / 4), // y: elevated at ~45 degrees
    centerZ + distance * Math.cos(Math.PI / 4) // z: offset toward viewer
  );

  camera.lookAt(centerX, 0, centerZ);

  return camera;
}
```

**Note on camera choice:** TFT uses a perspective camera (not orthographic) for its board view. A perspective camera at ~45 degrees provides the "classic" auto-battler angle with natural depth. An orthographic camera would give a true isometric look but loses depth cues. The context decision says "classic isometric camera at ~45 degree angle" -- this is best achieved with a perspective camera at a fixed elevated position.

### Pattern 4: Billboard Sprites (PlaneGeometry)

**What:** Each animal unit is a `THREE.PlaneGeometry` with a PNG texture. The plane always faces the camera by copying the camera's quaternion each frame. Use PlaneGeometry instead of THREE.Sprite because planes receive raycasting and can be positioned precisely on hex tiles.

**When to use:** Displaying all unit sprites on the board.

**Example:**
```typescript
// rendering/SpriteRenderer.ts
import * as THREE from 'three';

function createUnitSprite(
  texture: THREE.Texture,
  hexWorldPos: { x: number; z: number }
): THREE.Mesh {
  const spriteSize = 1.4; // slightly smaller than hex radius
  const geometry = new THREE.PlaneGeometry(spriteSize, spriteSize);

  const material = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.1,    // discard nearly-transparent pixels
    side: THREE.DoubleSide,
    depthWrite: false,  // prevents z-fighting with other sprites
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(hexWorldPos.x, spriteSize / 2, hexWorldPos.z);

  return mesh;
}

// In the animation loop:
function updateBillboards(sprites: THREE.Mesh[], camera: THREE.Camera): void {
  for (const sprite of sprites) {
    sprite.quaternion.copy(camera.quaternion);
  }
}
```

**Why PlaneGeometry over THREE.Sprite:**
- PlaneGeometry receives raycasting via `intersectObjects` (needed for drag-and-drop)
- PlaneGeometry can be positioned precisely in world space on hex tiles
- PlaneGeometry supports `alphaTest` for clean transparency
- THREE.Sprite uses its own rendering path that can have z-ordering issues with other transparent objects
- PlaneGeometry can later be upgraded to InstancedMesh for performance

### Pattern 5: Raycasting Drag-and-Drop

**What:** Custom pointer event handling (not DragControls) for the ghost-on-cursor drag behavior. On pointerdown, raycast to detect a sprite. During pointermove, create a ghost copy that follows the cursor via ground-plane intersection, and raycast hex tiles to highlight the hovered hex. On pointerup, snap the unit to the hovered hex or swap if occupied.

**When to use:** All unit placement interaction.

**Why custom over DragControls:** DragControls moves objects freely in 3D space. We need constrained movement (cursor tracking on a ground plane), hex snapping, ghost copies, and swap-on-occupied behavior. Custom handling is simpler than fighting DragControls.

**Example:**
```typescript
// rendering/InputHandler.ts
import * as THREE from 'three';

class InputHandler {
  private raycaster = new THREE.Raycaster();
  private mouse = new THREE.Vector2();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private dragState: {
    unitId: string;
    ghost: THREE.Mesh;
    originalHex: { q: number; r: number };
  } | null = null;

  constructor(
    private camera: THREE.Camera,
    private domElement: HTMLCanvasElement,
    private unitMeshes: THREE.Mesh[],
    private hexTileMeshes: THREE.Mesh[],
  ) {
    domElement.addEventListener('pointerdown', this.onPointerDown);
    domElement.addEventListener('pointermove', this.onPointerMove);
    domElement.addEventListener('pointerup', this.onPointerUp);
  }

  private updateMouse(event: PointerEvent): void {
    const rect = this.domElement.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private onPointerDown = (event: PointerEvent): void => {
    this.updateMouse(event);
    this.raycaster.setFromCamera(this.mouse, this.camera);

    // Check if a unit sprite was clicked
    const hits = this.raycaster.intersectObjects(this.unitMeshes);
    if (hits.length > 0) {
      const hitMesh = hits[0].object as THREE.Mesh;
      // Start drag: dim original, create ghost
      // ... (implementation details)
    }
  };

  private onPointerMove = (event: PointerEvent): void => {
    if (!this.dragState) return;
    this.updateMouse(event);
    this.raycaster.setFromCamera(this.mouse, this.camera);

    // Move ghost to cursor position on ground plane
    const intersection = new THREE.Vector3();
    this.raycaster.ray.intersectPlane(this.groundPlane, intersection);
    if (intersection) {
      this.dragState.ghost.position.set(
        intersection.x,
        this.dragState.ghost.position.y,
        intersection.z
      );
    }

    // Highlight hex tile under cursor
    const hexHits = this.raycaster.intersectObjects(this.hexTileMeshes);
    // ... highlight logic
  };

  private onPointerUp = (event: PointerEvent): void => {
    if (!this.dragState) return;
    // Determine target hex from cursor position
    // Snap unit to hex center, handle swap if occupied
    // Remove ghost, restore original opacity
    // ... (implementation details)
    this.dragState = null;
  };
}
```

### Pattern 6: Hex Highlight on Hover

**What:** During drag, the hex tile under the cursor changes appearance (emissive glow or color tint). Only one hex highlights at a time. Reset the previous hex when cursor moves to a new one.

**When to use:** Drag-and-drop visual feedback.

**Example:**
```typescript
// rendering/BoardRenderer.ts

private highlightedTile: THREE.Mesh | null = null;
private originalEmissive = new THREE.Color(0x000000);

highlightHex(tileMesh: THREE.Mesh | null): void {
  // Reset previous highlight
  if (this.highlightedTile) {
    const mat = this.highlightedTile.material as THREE.MeshStandardMaterial;
    mat.emissive.copy(this.originalEmissive);
    mat.emissiveIntensity = 0;
  }

  // Apply new highlight
  if (tileMesh) {
    const mat = tileMesh.material as THREE.MeshStandardMaterial;
    this.originalEmissive.copy(mat.emissive);
    mat.emissive.set(0x88ff88); // green glow
    mat.emissiveIntensity = 0.4;
  }

  this.highlightedTile = tileMesh;
}
```

### Anti-Patterns to Avoid

- **Storing game data in `mesh.userData`:** Never store unit state (HP, traits, hex position) on Three.js objects. Keep a separate `BoardState` store. The mesh only holds a reference ID to look up state.
- **Using THREE.Sprite instead of PlaneGeometry:** THREE.Sprite cannot be reliably raycasted for picking, has z-ordering issues with transparency, and does not support `alphaTest`. Use PlaneGeometry for all unit sprites.
- **Mixing hex math into rendering code:** Never compute hex neighbors or distances inside BoardRenderer. All coordinate math goes through `grid/HexMath.ts`. The renderer only receives world positions.
- **Creating new materials per hex tile:** Share a single material (or clone for highlight state). 28 unique materials for 28 hexes means 28 draw calls. Use shared material + per-mesh emissive overrides.
- **Using OrbitControls:** The design specifies fixed camera. OrbitControls adds unnecessary complexity and lets the user break the intended view angle. Set camera position once and leave it.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Axial coordinate math | Custom hex neighbor/distance/conversion functions | honeycomb-grid `defineHex`, `Grid`, `pointToCube`, `hexToPoint` | Hex math has subtle edge cases (rounding, parity). honeycomb-grid is based on Red Blob Games' algorithms and handles all of them. Custom implementations frequently have bugs at grid edges. |
| Hex-to-pixel conversion | Manual trigonometry for hex positioning | honeycomb-grid `hexToPoint()` | The spacing formulas (flat-top: horiz = 3/2 * size, vert = sqrt(3) * size) are easy to get wrong. Odd-row offsets are a common source of bugs. |
| Pixel-to-hex conversion | Inverse matrix math for mouse-to-hex | honeycomb-grid `pointToCube()` + `cubeRound()` | Pixel-to-hex requires fractional cube coordinate rounding with a specific algorithm (round each coord, then fix the one with largest rounding error). Getting this wrong causes misclicks near hex edges. |
| Texture caching | Manual Map of loaded textures | `THREE.TextureLoader` with a loading manager + simple cache wrapper | TextureLoader already handles async loading and caching by URL. Wrap it with a promise-based API for cleaner usage. |

## Common Pitfalls

### Pitfall 1: CylinderGeometry Rotation for Flat-Top Hexes

**What goes wrong:** CylinderGeometry with 6 radial segments creates a hexagon, but it defaults to pointy-top orientation. The flat edges don't align with the expected hex grid orientation.
**Why it happens:** CylinderGeometry starts vertex placement at angle 0 (pointing right). For flat-top hexagons, the geometry needs a 30-degree (PI/6) Y-axis rotation.
**How to avoid:** After creating the CylinderGeometry mesh, apply `mesh.rotation.y = Math.PI / 6`. Test visually that flat edges face the camera.
**Warning signs:** Hex tiles appear as pointy-top when the grid math assumes flat-top, causing visual misalignment between tile boundaries and grid coordinates.

### Pitfall 2: Transparency Sorting with Billboard Sprites

**What goes wrong:** When two transparent sprite planes overlap from the camera's perspective, the one rendered first can occlude the one behind it, even in transparent areas. You see rectangular cutouts where sprites overlap.
**Why it happens:** WebGL renders transparent objects in painter's algorithm order (back to front). If two sprites are at similar distances, the sort order is unstable. Also, `depthWrite: true` (the default) causes transparent pixels to write to the depth buffer, blocking objects behind them.
**How to avoid:**
- Set `depthWrite: false` on all sprite materials
- Set `alphaTest: 0.1` to discard nearly-transparent pixels (prevents depth buffer writes for transparent areas)
- If needed, manually sort sprites by distance to camera before rendering
**Warning signs:** Sprite edges show as rectangles. Sprites flicker or disappear when another sprite is nearby. Transparent areas of sprites block objects behind them.

### Pitfall 3: Mouse Coordinate Normalization

**What goes wrong:** Raycasting misses objects or picks wrong objects because the mouse position is calculated relative to the window instead of the canvas element.
**Why it happens:** The standard formula `(event.clientX / window.innerWidth) * 2 - 1` only works if the canvas fills the entire window. If the canvas has margins, padding, or is not full-screen, the coordinates are offset.
**How to avoid:** Always use `canvas.getBoundingClientRect()` for coordinate normalization:
```typescript
const rect = canvas.getBoundingClientRect();
mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
```
**Warning signs:** Clicks register on the wrong hex. Raycasting accuracy degrades near the edges of the canvas.

### Pitfall 4: Hex Grid Coordinate-to-World Mapping

**What goes wrong:** Hex tiles render in the correct grid pattern, but sprites placed "at" a hex position appear offset, or mouse-to-hex conversion returns adjacent hexes.
**Why it happens:** honeycomb-grid's `hexToPoint()` returns 2D coordinates (x, y). These must map to Three.js 3D coordinates (x, y, z). If you map honeycomb's y to Three.js y (vertical axis) instead of Three.js z (depth axis), everything breaks. Additionally, honeycomb-grid's origin may not match the Three.js scene origin.
**How to avoid:** Establish a clear mapping convention:
- honeycomb x -> Three.js x
- honeycomb y -> Three.js z (NOT y)
- Three.js y is always the vertical axis (height above board)
- Center the grid by applying an offset to all positions
**Warning signs:** Sprites float above the board or appear at wrong positions. Mouse picks the wrong hex consistently in one direction.

### Pitfall 5: Three.js Memory Leaks on Sprite Creation/Destruction

**What goes wrong:** In Phase 1, this may not be severe (units aren't frequently created/destroyed). But if textures are loaded fresh for each sprite instead of cached, memory grows.
**Why it happens:** `TextureLoader.load()` creates a new GPU texture each call. Without caching, 20 units of the same type = 20 identical GPU textures.
**How to avoid:** Build a simple texture cache in AssetLoader:
```typescript
const textureCache = new Map<string, THREE.Texture>();
function getTexture(path: string): THREE.Texture {
  if (!textureCache.has(path)) {
    textureCache.set(path, new THREE.TextureLoader().load(path));
  }
  return textureCache.get(path)!;
}
```
**Warning signs:** `renderer.info.memory.textures` is higher than expected. Loading the same sprite type multiple times causes visible load delays.

### Pitfall 6: Selection Ring Z-Fighting with Hex Tiles

**What goes wrong:** The glowing selection ring (colored circle beneath a selected sprite) flickers or shows visual artifacts because it sits at exactly the same Y position as the hex tile surface.
**Why it happens:** Two surfaces at the same depth fight for which one gets rendered (z-fighting). This is a classic WebGL issue with coplanar surfaces.
**How to avoid:** Offset the selection ring slightly above the hex surface (y = 0.01 or similar small offset). Alternatively, use `material.polygonOffset` and `material.polygonOffsetFactor` to bias the ring's depth.
**Warning signs:** Flickering checkerboard pattern on the selection ring, especially when the camera is far from the board.

## Code Examples

### Complete Hex Grid Setup with honeycomb-grid

```typescript
// grid/HexMath.ts
import { defineHex, Grid, rectangle, Orientation, type HexCoordinates } from 'honeycomb-grid';

export interface HexCoord {
  q: number;
  r: number;
}

export interface WorldPos {
  x: number;
  z: number;
}

// Board configuration
const BOARD_COLS = 7;
const BOARD_ROWS = 4;
const HEX_RADIUS = 1; // world units

// Define hex class with flat-top orientation
const BoardHex = defineHex({
  dimensions: HEX_RADIUS,
  orientation: Orientation.FLAT,
  origin: 'topLeft',
});

// Create the grid
const grid = new Grid(BoardHex, rectangle({ width: BOARD_COLS, height: BOARD_ROWS }));

// Convert hex coordinate to Three.js world position
export function hexToWorld(coord: HexCoord): WorldPos {
  const hex = grid.getHex(coord);
  if (!hex) throw new Error(`Hex not found: ${coord.q}, ${coord.r}`);
  return { x: hex.x, z: hex.y }; // honeycomb y -> Three.js z
}

// Convert Three.js world position to hex coordinate (for mouse picking)
export function worldToHex(worldPos: WorldPos): HexCoord | null {
  const hex = grid.pointToHex(
    { x: worldPos.x, y: worldPos.z }, // Three.js z -> honeycomb y
    { allowOutside: false }
  );
  return hex ? { q: hex.q, r: hex.r } : null;
}

// Get all hex coordinates in the grid
export function getAllHexCoords(): HexCoord[] {
  const coords: HexCoord[] = [];
  grid.forEach((hex) => coords.push({ q: hex.q, r: hex.r }));
  return coords;
}

// Get hex neighbors (for future pathfinding)
export function getNeighbors(coord: HexCoord): HexCoord[] {
  const directions: HexCoord[] = [
    { q: 1, r: 0 }, { q: 1, r: -1 }, { q: 0, r: -1 },
    { q: -1, r: 0 }, { q: -1, r: 1 }, { q: 0, r: 1 },
  ];
  return directions
    .map((d) => ({ q: coord.q + d.q, r: coord.r + d.r }))
    .filter((c) => grid.getHex(c) !== undefined);
}

// Distance between two hexes
export function hexDistance(a: HexCoord, b: HexCoord): number {
  return Math.max(
    Math.abs(a.q - b.q),
    Math.abs(a.r - b.r),
    Math.abs((-a.q - a.r) - (-b.q - b.r))
  );
}
```

### Complete Scene Setup

```typescript
// rendering/SceneManager.ts
import * as THREE from 'three';

export class SceneManager {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  private clock = new THREE.Clock();

  constructor(canvas: HTMLCanvasElement) {
    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb); // sky blue

    // Camera -- fixed isometric-style view at ~45 degrees
    this.camera = new THREE.PerspectiveCamera(
      45, canvas.clientWidth / canvas.clientHeight, 0.1, 100
    );
    this.camera.position.set(5, 10, 12);
    this.camera.lookAt(5, 0, 3);

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
    });
    this.renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Lighting
    this.setupLighting();

    // Ground plane
    this.setupGround();

    // Handle resize
    window.addEventListener('resize', this.onResize);
  }

  private setupLighting(): void {
    // Ambient light for base illumination
    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambient);

    // Directional light for shadows and depth
    const directional = new THREE.DirectionalLight(0xffffff, 0.8);
    directional.position.set(5, 10, 5);
    directional.castShadow = true;
    directional.shadow.mapSize.set(2048, 2048);
    this.scene.add(directional);
  }

  private setupGround(): void {
    const groundGeo = new THREE.PlaneGeometry(30, 30);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x5a8f3c, // darker green ground
      roughness: 1,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2; // lay flat
    ground.position.y = -0.1;         // slightly below hex tiles
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  private onResize = (): void => {
    const canvas = this.renderer.domElement;
    this.camera.aspect = canvas.clientWidth / canvas.clientHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(canvas.clientWidth, canvas.clientHeight);
  };

  start(updateCallback: (dt: number) => void): void {
    const animate = (): void => {
      requestAnimationFrame(animate);
      const dt = this.clock.getDelta();
      updateCallback(dt);
      this.renderer.render(this.scene, this.camera);
    };
    animate();
  }
}
```

### Texture Loading with Cache

```typescript
// rendering/AssetLoader.ts
import * as THREE from 'three';

const textureCache = new Map<string, THREE.Texture>();
const loader = new THREE.TextureLoader();

export function loadTexture(path: string): Promise<THREE.Texture> {
  const cached = textureCache.get(path);
  if (cached) return Promise.resolve(cached);

  return new Promise((resolve, reject) => {
    loader.load(
      path,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.minFilter = THREE.LinearFilter;   // avoid mipmap blurring
        texture.magFilter = THREE.NearestFilter;   // crisp pixel art
        textureCache.set(path, texture);
        resolve(texture);
      },
      undefined,
      reject
    );
  });
}

export function disposeTexture(path: string): void {
  const texture = textureCache.get(path);
  if (texture) {
    texture.dispose();
    textureCache.delete(path);
  }
}
```

### Board State Management

```typescript
// state/BoardState.ts
import { createStore } from 'zustand/vanilla';

export interface UnitPlacement {
  unitId: string;
  unitType: string; // e.g., 'lion', 'eagle'
  hexQ: number;
  hexR: number;
}

export interface BoardStore {
  placements: UnitPlacement[];
  selectedUnitId: string | null;
  isDragging: boolean;

  placeUnit: (unitId: string, unitType: string, q: number, r: number) => void;
  moveUnit: (unitId: string, toQ: number, toR: number) => void;
  swapUnits: (unitIdA: string, unitIdB: string) => void;
  selectUnit: (unitId: string | null) => void;
  setDragging: (dragging: boolean) => void;
  getUnitAtHex: (q: number, r: number) => UnitPlacement | undefined;
}

export const boardStore = createStore<BoardStore>((set, get) => ({
  placements: [],
  selectedUnitId: null,
  isDragging: false,

  placeUnit: (unitId, unitType, q, r) => set((state) => ({
    placements: [...state.placements, { unitId, unitType, hexQ: q, hexR: r }],
  })),

  moveUnit: (unitId, toQ, toR) => set((state) => ({
    placements: state.placements.map((p) =>
      p.unitId === unitId ? { ...p, hexQ: toQ, hexR: toR } : p
    ),
  })),

  swapUnits: (unitIdA, unitIdB) => set((state) => {
    const a = state.placements.find((p) => p.unitId === unitIdA);
    const b = state.placements.find((p) => p.unitId === unitIdB);
    if (!a || !b) return state;
    return {
      placements: state.placements.map((p) => {
        if (p.unitId === unitIdA) return { ...p, hexQ: b.hexQ, hexR: b.hexR };
        if (p.unitId === unitIdB) return { ...p, hexQ: a.hexQ, hexR: a.hexR };
        return p;
      }),
    };
  }),

  selectUnit: (unitId) => set({ selectedUnitId: unitId }),
  setDragging: (dragging) => set({ isDragging: dragging }),
  getUnitAtHex: (q, r) => get().placements.find((p) => p.hexQ === q && p.hexR === r),
}));
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `import from 'three/examples/jsm/...'` | `import from 'three/addons/...'` | Three.js r0.170+ | Use `three/addons/` path for all addon imports (DragControls, CSS2DRenderer, etc.) |
| `THREE.Geometry` (mutable) | `THREE.BufferGeometry` (immutable) | Three.js r125+ | All geometries are BufferGeometry now. No migration needed for new projects. |
| `sRGBEncoding` on textures | `texture.colorSpace = THREE.SRGBColorSpace` | Three.js r152+ | Use `colorSpace` property, not `encoding`. |
| dat.gui for debug panels | lil-gui | 2022+ | lil-gui is the maintained replacement. Same API. |
| `renderer.outputEncoding` | `renderer.outputColorSpace` | Three.js r152+ | Use `outputColorSpace` for renderer color management. |
| `THREE.Sprite` for 2D-in-3D | `PlaneGeometry` + billboard | Current best practice | PlaneGeometry is more controllable, raycasting-friendly, and GPU-efficient for this use case. |

**Deprecated/outdated:**
- `THREE.Geometry` -- removed entirely, use `BufferGeometry`
- `texture.encoding` -- use `texture.colorSpace` instead
- `import from 'three/examples/jsm/'` -- use `three/addons/` path
- `dat.gui` -- use `lil-gui` instead

## Open Questions

1. **Exact hex tile texture approach**
   - What we know: CylinderGeometry with MeshStandardMaterial works for solid-color hex tiles. Grassy terrain is specified.
   - What's unclear: Whether to use a procedural grass texture, load a grass PNG as a repeating texture on the hex top face, or use a simple green color with noise. All approaches are valid.
   - Recommendation: Start with a solid green MeshStandardMaterial with slight roughness variation. Add a grass texture in a polish pass if the flat color feels too plain. This avoids UV mapping complexity on CylinderGeometry top faces.

2. **Sprite art availability for Phase 1**
   - What we know: The ANIMAL_SPRITES.md research identified multiple sources. For Phase 1, we only need static sprites (no animations).
   - What's unclear: Whether placeholder sprites will be used for initial development or if final sprite assets will be sourced first.
   - Recommendation: Use simple colored rectangles or basic shapes as placeholders during development. Swap in real sprite PNGs once the rendering pipeline is working. This prevents blocking development on art assets.

3. **honeycomb-grid `pointToHex` accuracy with flat-top + topLeft origin**
   - What we know: honeycomb-grid supports flat-top orientation and pixel-to-hex conversion.
   - What's unclear: Whether the `origin: 'topLeft'` setting interacts correctly with `pointToHex` when the grid is centered in the Three.js scene (offset from 0,0).
   - Recommendation: Write an integration test early that places hex tiles, clicks the center of each tile, and verifies `pointToHex` returns the correct coordinate. If offset issues arise, apply the grid offset manually before calling `pointToHex`.

## Sources

### Primary (HIGH confidence)
- [Red Blob Games: Hexagonal Grids](https://www.redblobgames.com/grids/hexagons/) -- canonical hex math reference: axial coordinates, pixel conversion, neighbor directions, distance, rounding algorithm
- [honeycomb-grid documentation](https://abbekeultjes.nl/honeycomb/) -- defineHex, Grid, coordinate system, pointToCube, hexToPoint APIs
- [honeycomb-grid npm](https://www.npmjs.com/package/honeycomb-grid) -- version 4.1.5 confirmed
- [Three.js Raycasting & Picking (DeepWiki)](https://deepwiki.com/mrdoob/three.js/5.1-raycasting-and-picking) -- standard raycasting pattern with code examples
- [Three.js DragControls tutorial (sbcode.net)](https://sbcode.net/threejs/drag-controls/) -- DragControls usage and limitations
- [Three.js MeshStandardMaterial (sbcode.net)](https://sbcode.net/threejs/meshstandardmaterial/) -- emissive property for hover highlighting

### Secondary (MEDIUM confidence)
- [Three.js isometric camera setup (GitHub Gist)](https://gist.github.com/nitaku/032c1724a0433ae0f85f) -- orthographic camera at equal XYZ position for isometric view
- [CylinderGeometry hexagonal prism approach (trengrj.net)](https://trengrj.net/2014/08/08/threejs-hexagons.html) -- 6 radialSegments for hex shape
- [von-grid hex grid library](https://github.com/vonWolfehaus/von-grid) -- reference implementation for Three.js hex grids
- [threejs-hex-map](https://github.com/Bunkerbewohner/threejs-hex-map) -- simple 3D hex terrain map with Three.js
- [Three.js billboard fundamentals (threejsfundamentals.org)](https://threejsfundamentals.org/threejs/lessons/threejs-billboards.html) -- Sprite vs PlaneGeometry vs quaternion.copy approaches (redirects to threejs.org/manual)
- [Three.js transparent texture issues (GitHub)](https://github.com/mrdoob/three.js/issues/247) -- depthWrite: false and alphaTest for transparent planes
- [Isometric camera angles for games (lensviewing.com)](https://lensviewing.com/camera-angle-for-isometric-game/) -- 45-degree horizontal, ~35-degree vertical standard angles

### Tertiary (LOW confidence)
- [threejs-drag-and-snap-tutorial (GitHub)](https://github.com/ISMAELHADDAD/threejs-drag-and-snap-tutorial) -- community example of snap-to-grid drag, not verified in detail
- [Fake glow material for Three.js (GitHub)](https://github.com/ektogamat/fake-glow-material-threejs) -- alternative to emissive for glow effects, not verified for current Three.js version

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH -- versions confirmed in project STACK.md research, APIs verified via official docs
- Architecture patterns: HIGH -- hex grid math well-documented (Red Blob Games), billboarding is standard Three.js, raycasting is core Three.js API
- Don't hand-roll: HIGH -- honeycomb-grid capabilities verified via official documentation
- Pitfalls: HIGH -- transparency sorting and z-fighting are well-documented Three.js issues; hex coordinate mapping verified against Red Blob Games
- Code examples: MEDIUM -- examples synthesized from official docs and verified patterns, but not copy-pasted from a running project

**Research date:** 2026-02-14
**Valid until:** 2026-03-14 (30 days -- Three.js and honeycomb-grid are stable libraries with infrequent breaking changes)
