import * as THREE from 'three';
import type { SpriteRenderer } from './SpriteRenderer.js';
import type { BoardRenderer } from './BoardRenderer.js';
import type { BoardStoreState } from '../state/BoardState.js';
import { hexToWorld, worldToHex } from '../grid/HexMath.js';
import type { StoreApi } from 'zustand/vanilla';

/** Sprite Y height (must match SpriteRenderer SPRITE_SIZE / 2) */
const SPRITE_Y = 0.7;

interface DragState {
  unitId: string;
  originalQ: number;
  originalR: number;
  ghostMesh: THREE.Mesh;
  selectionRing: THREE.Mesh;
}

/**
 * InputHandler manages all pointer-based interaction: hover highlighting,
 * drag-and-drop with ghost sprite, hex snapping, and unit swapping.
 *
 * Uses custom raycasting (not DragControls) per research recommendations.
 */
export class InputHandler {
  private camera: THREE.Camera;
  private canvas: HTMLCanvasElement;
  private scene: THREE.Scene;
  private spriteRenderer: SpriteRenderer;
  private boardRenderer: BoardRenderer;
  private boardStore: StoreApi<BoardStoreState>;

  private raycaster = new THREE.Raycaster();
  private mouse = new THREE.Vector2();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  private dragState: DragState | null = null;

  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerUpBound: (e: PointerEvent) => void;

  constructor(
    camera: THREE.Camera,
    canvas: HTMLCanvasElement,
    scene: THREE.Scene,
    spriteRenderer: SpriteRenderer,
    boardRenderer: BoardRenderer,
    boardStore: StoreApi<BoardStoreState>,
  ) {
    this.camera = camera;
    this.canvas = canvas;
    this.scene = scene;
    this.spriteRenderer = spriteRenderer;
    this.boardRenderer = boardRenderer;
    this.boardStore = boardStore;

    this.onPointerDownBound = this.onPointerDown.bind(this);
    this.onPointerMoveBound = this.onPointerMove.bind(this);
    this.onPointerUpBound = this.onPointerUp.bind(this);

    canvas.addEventListener('pointerdown', this.onPointerDownBound);
    canvas.addEventListener('pointermove', this.onPointerMoveBound);
    canvas.addEventListener('pointerup', this.onPointerUpBound);
  }

  /**
   * Normalize mouse coordinates using canvas bounding rect.
   * Always use getBoundingClientRect() -- not window dimensions.
   */
  private updateMouse(event: PointerEvent): void {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  }

  /**
   * Raycast against the ground plane (y=0) to get world position.
   */
  private raycastGroundPlane(): THREE.Vector3 | null {
    const intersection = new THREE.Vector3();
    const ray = this.raycaster.ray;
    const hit = ray.intersectPlane(this.groundPlane, intersection);
    return hit;
  }

  /**
   * Raycast against hex tile meshes and return the first hit mesh.
   */
  private raycastHexTiles(): THREE.Mesh | null {
    const hexTileMeshes = this.boardRenderer.getHexTileMeshes();
    const intersects = this.raycaster.intersectObjects(hexTileMeshes);
    if (intersects.length > 0) {
      return intersects[0]!.object as THREE.Mesh;
    }
    return null;
  }

  private onPointerDown(event: PointerEvent): void {
    this.updateMouse(event);
    this.raycaster.setFromCamera(this.mouse, this.camera);

    // Raycast against sprite meshes
    const spriteMeshes = this.spriteRenderer.getAllSpriteMeshes();
    const intersects = this.raycaster.intersectObjects(spriteMeshes);

    if (intersects.length === 0) return;

    const hitMesh = intersects[0]!.object as THREE.Mesh;
    const unitId = hitMesh.userData['unitId'] as string | undefined;
    if (!unitId) return;

    // Find the unit's current hex position from state
    const state = this.boardStore.getState();
    const placement = state.placements.find((p) => p.unitId === unitId);
    if (!placement) return;

    // Create ghost mesh: clone the sprite, make semi-transparent
    const ghostMesh = hitMesh.clone();
    const ghostMaterial = (hitMesh.material as THREE.MeshBasicMaterial).clone();
    ghostMaterial.opacity = 0.5;
    ghostMesh.material = ghostMaterial;
    this.scene.add(ghostMesh);

    // Dim the original sprite
    this.spriteRenderer.setSpriteOpacity(unitId, 0.3);

    // Create selection ring at original hex position
    const originalWorldPos = hexToWorld({ q: placement.hexQ, r: placement.hexR });
    const selectionRing = this.spriteRenderer.createSelectionRing(originalWorldPos);
    this.scene.add(selectionRing);

    // Update board state
    state.setDragging(true);
    state.selectUnit(unitId);

    // Store drag state
    this.dragState = {
      unitId,
      originalQ: placement.hexQ,
      originalR: placement.hexR,
      ghostMesh,
      selectionRing,
    };
  }

  private onPointerMove(event: PointerEvent): void {
    this.updateMouse(event);
    this.raycaster.setFromCamera(this.mouse, this.camera);

    if (!this.dragState) {
      // Idle hover: highlight hex tiles
      const hitTile = this.raycastHexTiles();
      this.boardRenderer.highlightHex(hitTile);
      return;
    }

    // Dragging: move ghost to follow cursor on ground plane
    const groundHit = this.raycastGroundPlane();
    if (groundHit) {
      this.dragState.ghostMesh.position.set(groundHit.x, SPRITE_Y, groundHit.z);
      // Billboard: copy camera quaternion
      this.dragState.ghostMesh.quaternion.copy(this.camera.quaternion);
    }

    // Highlight the hex tile under the cursor during drag
    const hitTile = this.raycastHexTiles();
    this.boardRenderer.highlightHex(hitTile);
  }

  private onPointerUp(_event: PointerEvent): void {
    if (!this.dragState) return;

    const { unitId, originalQ, originalR, ghostMesh, selectionRing } = this.dragState;
    const state = this.boardStore.getState();

    // Determine target hex: raycast tile meshes
    const hitTile = this.raycastHexTiles();
    let targetQ: number | null = null;
    let targetR: number | null = null;

    if (hitTile) {
      targetQ = hitTile.userData['hexQ'] as number;
      targetR = hitTile.userData['hexR'] as number;
    } else {
      // Fallback: try ground plane intersection -> worldToHex
      const groundHit = this.raycastGroundPlane();
      if (groundHit) {
        const hexCoord = worldToHex({ x: groundHit.x, z: groundHit.z });
        if (hexCoord) {
          targetQ = hexCoord.q;
          targetR = hexCoord.r;
        }
      }
    }

    // Check if we have a valid different target
    if (
      targetQ !== null &&
      targetR !== null &&
      (targetQ !== originalQ || targetR !== originalR)
    ) {
      // Check if target hex is occupied
      const occupant = state.getUnitAtHex(targetQ, targetR);

      if (occupant) {
        // Swap units
        state.swapUnits(unitId, occupant.unitId);

        // Update both sprite positions
        const newPosA = hexToWorld({ q: targetQ, r: targetR });
        const newPosB = hexToWorld({ q: originalQ, r: originalR });
        this.spriteRenderer.moveSpriteTo(unitId, newPosA);
        this.spriteRenderer.moveSpriteTo(occupant.unitId, newPosB);
      } else {
        // Move to empty hex
        state.moveUnit(unitId, targetQ, targetR);
        const newPos = hexToWorld({ q: targetQ, r: targetR });
        this.spriteRenderer.moveSpriteTo(unitId, newPos);
      }
    }
    // If invalid target (outside grid or same hex), unit stays in place (no state change)

    // Cleanup: remove ghost mesh
    this.scene.remove(ghostMesh);
    ghostMesh.geometry.dispose();
    (ghostMesh.material as THREE.MeshBasicMaterial).dispose();

    // Cleanup: remove selection ring
    this.scene.remove(selectionRing);
    this.spriteRenderer.removeSelectionRing();

    // Restore original sprite opacity
    this.spriteRenderer.setSpriteOpacity(unitId, 1.0);

    // Clear drag state in store
    state.setDragging(false);

    // Clear hex highlight
    this.boardRenderer.highlightHex(null);

    // Clear drag state
    this.dragState = null;
  }

  /**
   * Remove all event listeners. Call when disposing the handler.
   */
  dispose(): void {
    this.canvas.removeEventListener('pointerdown', this.onPointerDownBound);
    this.canvas.removeEventListener('pointermove', this.onPointerMoveBound);
    this.canvas.removeEventListener('pointerup', this.onPointerUpBound);
  }
}
