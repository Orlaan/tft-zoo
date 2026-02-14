# Stack Research

**Domain:** Browser-based auto-battler game (TFT clone) with Three.js
**Researched:** 2026-02-14
**Confidence:** MEDIUM-HIGH

## Recommended Stack

### Core Technologies

| Technology | Version | Purpose | Why Recommended |
|------------|---------|---------|-----------------|
| Three.js | ^0.182.0 | 3D rendering engine | Pre-decided. Current stable release. Handles the hex board scene, camera, lighting, sprite planes, and all WebGL rendering. Ships types bundled. Monthly release cadence. |
| TypeScript | ~5.9.3 | Language / type safety | Current stable. Catches game-logic bugs at compile time (unit stats, trait enums, shop math). Three.js ships its own `.d.ts` declarations so no `@types` package needed. Avoid 6.0 beta in production. |
| Vite | ^7.3.0 | Build tool / dev server | Current stable. Sub-second HMR for rapid iteration. Native ESM, so Three.js tree-shakes cleanly. Official Three.js docs and courses all standardize on Vite. Requires Node >= 20.19. |
| Zustand (vanilla) | ^5.0.11 | Game state management | Under 1 KB. `zustand/vanilla` provides `createStore` with `getState` / `setState` / `subscribe` -- zero React dependency. Perfect for game state (gold, bench, board, round, HP) that the Three.js render loop reads every frame. If UI moves to React later, the same store works as a hook. |
| CSS + HTML overlay | (native) | HUD / shop UI | Plain HTML/CSS positioned absolutely over the Three.js canvas. No framework needed for v1. Health bars, gold display, shop panel, trait tooltips are all standard DOM elements. Simpler, more accessible, and more performant than rendering UI in WebGL. Three.js `CSS2DRenderer` available if labels need to track 3D positions (e.g., health bars above units). |

### Supporting Libraries

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| @tweenjs/tween.js | ^25.0.0 | Tweening / interpolation | Unit movement across hex tiles, attack animations, damage number floats, UI transitions. Lightweight (~5 KB), built-in easing functions (bounce, elastic, etc.), designed to work with Three.js objects. Update in the render loop via `TWEEN.update(time)`. |
| honeycomb-grid | ^4.1.5 | Hex grid math | Hex coordinate systems (cube/axial/offset conversions), neighbor finding, pathfinding foundations, ring/spiral traversals. Rendering-agnostic -- pure math that feeds positions to Three.js. TypeScript-first. Based on Red Blob Games' reference algorithms. |
| mitt | ^3.0.1 | Event bus | Game event system: `unit-died`, `round-start`, `gold-changed`, `trait-activated`. 200 bytes. Typed with generics in TS (`Emitter<Events>`). Decouples game systems (combat engine emits events, UI subscribes). |
| lil-gui | ^0.21.0 | Debug GUI | Development-only. Tweak unit stats, gold values, spawn rates, camera position in real time. Official Three.js examples use lil-gui. Drop-in dat.gui replacement with better maintenance and no vulnerability warnings. Strip from production build. |

### Development Tools

| Tool | Version | Purpose | Notes |
|------|---------|---------|-------|
| Vitest | ^4.0.18 | Unit testing | Shares Vite config. Test game logic (combat resolution, economy math, trait synergies, hex grid helpers) without a browser. 2-10x faster than Jest. Native ESM + TypeScript support. |
| ESLint | ^10.0.0 | Linting | Flat config only (eslintrc removed in v10). Use `@typescript-eslint/eslint-plugin` for TS rules. `defineConfig()` for type-safe config. |
| Prettier | ^3.8.1 | Code formatting | Opinionated formatting. Pair with eslint-config-prettier to avoid rule conflicts. |
| TypeScript ESLint | latest | TS-specific lint rules | `@typescript-eslint/parser` + `@typescript-eslint/eslint-plugin`. Catches Three.js misuse patterns (e.g., creating objects in render loop). |

## Installation

```bash
# Core
npm install three@^0.182.0 zustand@^5.0.11

# Supporting
npm install @tweenjs/tween.js@^25.0.0 honeycomb-grid@^4.1.5 mitt@^3.0.1

# Dev dependencies
npm install -D typescript@~5.9.3 vite@^7.3.0 vitest@^4.0.18 eslint@^10.0.0 prettier@^3.8.1 @typescript-eslint/parser @typescript-eslint/eslint-plugin lil-gui@^0.21.0
```

## Alternatives Considered

| Recommended | Alternative | When to Use Alternative |
|-------------|-------------|-------------------------|
| Zustand (vanilla) | Custom EventEmitter + plain objects | If the game state is trivially simple (< 5 state slices). Zustand's subscribe/selector pattern becomes valuable the moment you have shop, board, combat, economy, and round states interacting. |
| Zustand (vanilla) | Redux | Never for this project. Redux's boilerplate (actions, reducers, dispatch) is overkill for a single-player game with no server state. Zustand provides the same immutable-update pattern in 1/10th the code. |
| Zustand (vanilla) | MobX | If you want auto-tracking reactivity. But MobX's proxy-based approach can conflict with Three.js object mutations (position.set, etc.). Zustand's explicit subscribe model is safer with a render loop. |
| @tweenjs/tween.js | GSAP 3.14 | If you need timeline sequencing for complex cutscenes or chained animations. GSAP is more powerful but heavier (~30 KB) and uses a custom license (free but not MIT). For unit movement and attack tweens, Tween.js is sufficient and MIT-licensed. |
| @tweenjs/tween.js | Custom lerp functions | If you only need linear interpolation. But the moment you want easing (bounce on land, elastic on attack), Tween.js saves significant time. |
| honeycomb-grid | Custom hex math | If you need highly specialized hex behavior. But hex math is tricky (cube coordinates, rounding errors, neighbor calculations) and honeycomb-grid is battle-tested. The 2-year gap since last release is acceptable because hex math is stable -- the algorithms don't change. |
| mitt | EventEmitter3 | If you need wildcard listeners or namespaced events. EventEmitter3 is ~1 KB and faster for high-throughput scenarios. For a turn-based auto-battler with ~20 units, mitt's simplicity wins. |
| Plain HTML/CSS overlay | React + react-three-fiber | If the UI becomes complex enough to warrant component architecture (many interactive panels, drag-and-drop, tooltips). For v1 with a shop panel and stat displays, vanilla DOM is simpler and avoids the React runtime overhead. Can migrate later since Zustand vanilla stores work with React hooks. |
| Vite | Webpack | Never. Webpack is slower in dev, harder to configure, and has no advantages for a new Three.js project in 2026. |
| Vite | Parcel | Only if zero-config is paramount. Vite's Three.js ecosystem support (GLSL plugins, asset handling) is superior. |
| Vitest | Jest | Only if the team already has Jest infrastructure. For a greenfield project using Vite, Vitest is the natural choice (shares config, faster, native ESM). |

## What NOT to Use

| Avoid | Why | Use Instead |
|-------|-----|-------------|
| React Three Fiber (R3F) | Adds React as a mandatory dependency. This is a vanilla Three.js game, not a React app. R3F's declarative model fights against imperative game loops (requestAnimationFrame). Significant overhead for a game that needs direct Three.js control. | Direct Three.js API with vanilla TypeScript |
| dat.gui | Unmaintained since 2020. NPM vulnerability warnings. Functionally replaced by lil-gui. | lil-gui ^0.21.0 |
| Cannon.js / Ammo.js / Rapier | Physics engines are unnecessary. Auto-battler combat is stat-based (HP, attack, defense), not physics-based. Units move on a hex grid with discrete tile positions, not continuous physics. Adding a physics engine adds 100-500 KB of dead weight. | Custom movement via tweening between hex tile positions |
| Phaser / PixiJS | 2D-only engines. The project explicitly uses Three.js for 3D hex board rendering with camera perspective. Mixing Phaser for UI with Three.js for the board creates two rendering pipelines and double the complexity. | Three.js for everything 3D; HTML/CSS for UI |
| Socket.io / Colyseus | Networking libraries for multiplayer. Explicitly out of scope for v1 (single-player only). Adding networking infrastructure would 3-5x the complexity. | Local game loop with AI opponents |
| three.js GLTFLoader / FBXLoader | 3D model loaders. The project uses 2D sprites, not 3D models. These loaders are large and unnecessary. | `THREE.TextureLoader` for sprite images, `THREE.SpriteMaterial` or textured `PlaneGeometry` for display |
| Webpack | Slower dev server, complex config, poor HMR compared to Vite. No reason to use it for a new project in 2026. | Vite ^7.3.0 |
| Redux / NgRx | Massive boilerplate for a single-player game. Action creators, reducers, middleware -- all unnecessary overhead when Zustand's `setState` does the same job in one line. | Zustand ^5.0.11 |
| jQuery | Should go without saying, but it still appears in Three.js tutorials from 2018. No place in a modern game project. | Native DOM APIs |

## Stack Patterns by Variant

**If the UI grows complex (many drag-and-drop panels, nested tooltips, item combining UI):**
- Consider adding Preact (~3 KB) for the UI layer only
- Zustand vanilla stores integrate with Preact via `useSyncExternalStore`
- Keep Three.js rendering completely separate from the UI framework
- Because this avoids React's 40 KB runtime while still getting component architecture

**If performance becomes critical (many units, complex particle effects):**
- Use `InstancedMesh` for rendering multiple similar units instead of individual meshes
- Custom sprite sheet animation via UV offset manipulation on shared geometry
- Consider OffscreenCanvas + Web Worker for separating game logic from rendering
- Because Three.js can handle 100+ sprites easily, but poor patterns (creating objects per frame) kill performance

**If animation needs become complex (sequenced combat, multi-step abilities):**
- Upgrade from @tweenjs/tween.js to GSAP
- GSAP timelines allow chaining: move -> attack -> damage number -> knockback
- Because GSAP's `timeline()` is purpose-built for sequencing, while Tween.js requires manual chaining with `onComplete`

## Version Compatibility

| Package A | Compatible With | Notes |
|-----------|-----------------|-------|
| three@^0.182.0 | typescript@~5.9.3 | Three.js ships its own type declarations. No `@types/three` needed since r0.160+. |
| three@^0.182.0 | vite@^7.3.0 | Works out of the box. Vite handles Three.js ESM imports natively. For GLSL shaders, add `vite-plugin-glsl`. |
| three@^0.182.0 | @tweenjs/tween.js@^25.0.0 | Tween.js was removed from Three.js examples at r151. Must install separately. Works with any Three.js version. |
| zustand@^5.0.11 | (no React) | `import { createStore } from 'zustand/vanilla'` -- zero React dependency. The `zustand` package includes vanilla exports without requiring React as a peer dep. |
| vite@^7.3.0 | vitest@^4.0.18 | Share the same `vite.config.ts`. Vitest extends Vite's transform pipeline. |
| eslint@^10.0.0 | @typescript-eslint/* | Requires flat config format. No `.eslintrc` support. Use `eslint.config.ts` with `defineConfig()`. |
| honeycomb-grid@^4.1.5 | typescript@~5.9.3 | Written in TypeScript. Full type support. |

## Sprite Animation Strategy

Three.js does not ship a built-in sprite sheet animator. For 2D animal sprites with idle/attack/death animations, the recommended approach is:

1. **Load sprite sheets** as `THREE.Texture` via `THREE.TextureLoader`
2. **Display on `PlaneGeometry`** (not `THREE.Sprite`) -- planes can be positioned on the hex board and receive raycasting
3. **Animate via UV offset** -- update `texture.offset` and `texture.repeat` each frame to step through sprite sheet frames
4. **Billboard toward camera** -- use `mesh.lookAt(camera.position)` or `mesh.quaternion.copy(camera.quaternion)` so sprites always face the player
5. **Build a small `SpriteAnimator` class** (~50 lines) that manages frame timing, current animation state (idle/attack/walk/death), and UV updates

This is a well-documented pattern. No third-party library needed -- keeping it custom avoids dependency on unmaintained packages (three-SpriteMixer hasn't been updated in years).

## Three.js Import Conventions (v0.170+)

```typescript
// Core
import * as THREE from 'three';

// Addons (the modern path)
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

// NOT the old path (still works but deprecated convention):
// import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
```

## Sources

- [Three.js npm](https://www.npmjs.com/package/three) -- version 0.182.0 confirmed (HIGH confidence)
- [Three.js 2026 changes](https://www.utsubo.com/blog/threejs-2026-what-changed) -- WebGPU, API renames (MEDIUM confidence)
- [Three.js GitHub releases](https://github.com/mrdoob/three.js/releases) -- release cadence (HIGH confidence)
- [Zustand npm](https://www.npmjs.com/package/zustand) -- version 5.0.11 confirmed (HIGH confidence)
- [Zustand vanilla store docs](https://zustand.docs.pmnd.rs/apis/create-store) -- `createStore` API (HIGH confidence)
- [Zustand vanilla JS usage](https://medium.com/@scriptingwithcharles/how-to-use-zustand-in-vanilla-javascript-019c9bcc1056) -- non-React pattern (MEDIUM confidence)
- [Vite npm / releases](https://vite.dev/releases) -- version 7.3.1 confirmed (HIGH confidence)
- [Vite getting started](https://vite.dev/guide/) -- Node >= 20.19 requirement (HIGH confidence)
- [@tweenjs/tween.js npm](https://www.npmjs.com/package/@tweenjs/tween.js?activeTab=versions) -- version 25.0.0 confirmed (HIGH confidence)
- [Tween.js docs](https://sbcode.net/threejs/tween/) -- Three.js integration pattern, removed from examples at r151 (HIGH confidence)
- [honeycomb-grid npm](https://www.npmjs.com/package/honeycomb-grid) -- version 4.1.5, TypeScript-first (HIGH confidence)
- [honeycomb-grid GitHub](https://github.com/flauwekeul/honeycomb) -- Red Blob Games inspiration (HIGH confidence)
- [mitt npm](https://www.npmjs.com/package/mitt) -- version 3.0.1, 200 bytes (HIGH confidence)
- [Event emitter comparison](https://npm-compare.com/emittery,eventemitter3,mitt,nanoevents) -- mitt vs EventEmitter3 tradeoffs (MEDIUM confidence)
- [lil-gui npm](https://www.npmjs.com/package/lil-gui) -- version 0.21.0, dat.gui replacement (HIGH confidence)
- [lil-gui in Three.js](https://sbcode.net/threejs/lil-gui/) -- official examples use lil-gui (HIGH confidence)
- [GSAP npm](https://www.npmjs.com/package/gsap) -- version 3.14.2, now free for all (HIGH confidence)
- [GSAP license](https://gsap.com/community/standard-license/) -- free but not open-source (HIGH confidence)
- [Vitest npm](https://www.npmjs.com/package/vitest) -- version 4.0.18 (HIGH confidence)
- [Vitest 2026 adoption](https://jeffbruchado.com.br/en/blog/vitest-2026-standard-modern-javascript-testing) -- standard for modern JS testing (MEDIUM confidence)
- [ESLint v10 release](https://eslint.org/blog/2026/02/eslint-v10.0.0-released/) -- flat config only, defineConfig() (HIGH confidence)
- [TypeScript 5.9](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-5-9.html) -- version 5.9.3 stable (HIGH confidence)
- [TypeScript 6.0 beta](https://devblogs.microsoft.com/typescript/announcing-typescript-6-0-beta/) -- avoid for production (HIGH confidence)
- [Prettier npm](https://www.npmjs.com/package/prettier) -- version 3.8.1 (HIGH confidence)
- [CSS2DRenderer usage](https://waelyasmina.net/articles/how-to-integrate-html-elements-into-a-three-js-scene/) -- HTML overlay pattern (MEDIUM confidence)
- [Three.js sprite animation patterns](https://github.com/felixmariotto/three-SpriteMixer) -- SpriteMixer reference, UV offset approach (MEDIUM confidence)
- [InstancedSpriteMesh](https://three-kit.vercel.app/instancedsprite/01-instanced-sprite-mesh/) -- high-perf sprite instancing (MEDIUM confidence)

---
*Stack research for: Browser-based auto-battler game (TFT clone) with Three.js*
*Researched: 2026-02-14*
