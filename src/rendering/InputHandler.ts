import * as THREE from 'three';
import type { SpriteRenderer } from './SpriteRenderer.js';
import type { BoardRenderer } from './BoardRenderer.js';
import type { BoardStoreState } from '../state/BoardState.js';
import { hexToWorld, worldToHex } from '../grid/HexMath.js';
import type { StoreApi } from 'zustand/vanilla';
import type { UnitInstance } from '../types/index.js';
import type { ItemId } from '../data/items.js';

/** Height offset for drag ghost positioning above board surface. */
const DRAG_GHOST_Y = 0;

interface DragState {
  unitId: string;
  originalQ: number;
  originalR: number;
  ghostMesh: THREE.Object3D;
  selectionRing: THREE.Mesh;
  pointerId?: number;
  /** If true, this is a bench-to-board placement (unit not yet on board) */
  fromBench: boolean;
  /** The bench unit instance, if dragging from bench */
  benchUnit?: UnitInstance;
}

/** Callback for when a unit is placed from bench to board */
export type PlaceFromBenchCallback = (unit: UnitInstance, q: number, r: number) => void;
export type SellBoardUnitCallback = (unitId: string) => void;
export type InspectBoardUnitCallback = (
  unitId: string,
  clientX: number,
  clientY: number,
) => void;
export interface EquippedItemHoverInfo {
  unitId: string;
  itemId: ItemId;
  clientX: number;
  clientY: number;
}
export type HoverEquippedItemCallback = (
  info: EquippedItemHoverInfo | null,
) => void;
export type ResolveSellValueCallback = (
  unitId: string,
  benchUnit?: UnitInstance,
) => number | null;
export type MoveBoardToBenchCallback = (unitId: string) => boolean;
/** Swap a bench unit onto a hex occupied by a board unit (board unit goes to bench) */
export type SwapBenchWithBoardCallback = (benchUnit: UnitInstance, boardUnitId: string, hexQ: number, hexR: number) => boolean;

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
  private onPointerLeaveBound: (e: PointerEvent) => void;
  private onContextMenuBound: (e: MouseEvent) => void;

  /** Max units allowed on board (set by player level) */
  private boardSizeLimit: number = 1;

  /** Callback when a bench unit is successfully placed on the board */
  private onPlaceFromBench: PlaceFromBenchCallback | null = null;
  private onSellBoardUnit: SellBoardUnitCallback | null = null;
  private onInspectBoardUnit: InspectBoardUnitCallback | null = null;
  private onHoverEquippedItem: HoverEquippedItemCallback | null = null;
  private resolveSellValue: ResolveSellValueCallback | null = null;
  private onMoveBoardToBench: MoveBoardToBenchCallback | null = null;
  private onSwapBenchWithBoard: SwapBenchWithBoardCallback | null = null;
  private interactionEnabled = true;
  private sellDropIndicator: HTMLDivElement;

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
    this.onPointerLeaveBound = this.onPointerLeave.bind(this);
    this.onContextMenuBound = this.onContextMenu.bind(this);

    this.sellDropIndicator = document.createElement('div');
    this.sellDropIndicator.id = 'sell-drop-indicator';
    this.sellDropIndicator.style.cssText = `
      position: fixed;
      left: 0;
      top: 0;
      transform: translate(-50%, -50%);
      display: none;
      pointer-events: none;
      z-index: 60;
      padding: 6px 12px;
      border-radius: 999px;
      border: 1px solid rgba(255, 130, 130, 0.9);
      background: rgba(120, 18, 24, 0.92);
      color: #ffe6e6;
      font-family: 'Segoe UI', Arial, sans-serif;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.8px;
      text-transform: uppercase;
      box-shadow: 0 0 16px rgba(185, 35, 45, 0.6);
    `;
    this.sellDropIndicator.textContent = 'Sell';
    document.body.appendChild(this.sellDropIndicator);

    canvas.addEventListener('pointerdown', this.onPointerDownBound);
    canvas.addEventListener('pointermove', this.onPointerMoveBound);
    canvas.addEventListener('pointerup', this.onPointerUpBound);
    canvas.addEventListener('pointerleave', this.onPointerLeaveBound);
    canvas.addEventListener('contextmenu', this.onContextMenuBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    window.addEventListener('pointercancel', this.onPointerUpBound);
  }

  /** Update the board size limit (called when player levels up). */
  setBoardSizeLimit(limit: number): void {
    this.boardSizeLimit = limit;
  }

  /** Set callback for bench-to-board placement. */
  setPlaceFromBenchCallback(cb: PlaceFromBenchCallback): void {
    this.onPlaceFromBench = cb;
  }

  setSellBoardUnitCallback(cb: SellBoardUnitCallback): void {
    this.onSellBoardUnit = cb;
  }

  setInspectBoardUnitCallback(cb: InspectBoardUnitCallback): void {
    this.onInspectBoardUnit = cb;
  }

  setHoverEquippedItemCallback(cb: HoverEquippedItemCallback | null): void {
    this.onHoverEquippedItem = cb;
  }

  setSellValueResolver(cb: ResolveSellValueCallback | null): void {
    this.resolveSellValue = cb;
  }

  setMoveBoardToBenchCallback(cb: MoveBoardToBenchCallback): void {
    this.onMoveBoardToBench = cb;
  }

  setSwapBenchWithBoardCallback(cb: SwapBenchWithBoardCallback): void {
    this.onSwapBenchWithBoard = cb;
  }

  /**
   * Resolve the board unit under a screen-space point.
   * Returns null when the pointer is not over the canvas or no unit is hit.
   */
  getUnitIdAtClientPoint(clientX: number, clientY: number): string | null {
    const rect = this.canvas.getBoundingClientRect();
    if (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    ) {
      return null;
    }

    this.updateMouseFromClient(clientX, clientY);
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersects = this.raycaster.intersectObjects(
      this.spriteRenderer.getAllSpriteMeshes(),
      true,
    );

    for (const hit of intersects) {
      let current: THREE.Object3D | null = hit.object;
      while (current) {
        const candidate = current.userData['unitId'];
        if (typeof candidate === 'string') {
          return candidate;
        }
        current = current.parent;
      }
    }

    return null;
  }

  /** Enable/disable all pointer-driven board interaction. */
  setInteractionEnabled(enabled: boolean): void {
    this.interactionEnabled = enabled;

    if (!enabled && this.dragState) {
      this.cleanupDragState(this.dragState, !this.dragState.fromBench);
      this.dragState = null;
    }
    if (!enabled) {
      this.setSellDropIndicatorVisible(false);
    }
    if (!enabled) {
      this.emitEquippedItemHover(null);
    }
  }

  /**
   * Start a bench-to-board drag. Creates a ghost sprite that follows
   * the cursor. On drop, places the unit on the target hex.
   */
  startBenchDrag(unit: UnitInstance): void {
    // Board full check moved to drop logic — still allow drag for swaps
    if (this.dragState) {
      this.cleanupDragState(this.dragState, !this.dragState.fromBench);
      this.dragState = null;
    }

    const state = this.boardStore.getState();
    this.setSellDropIndicatorVisible(false);

    // Create 3D ghost mesh for the bench unit
    const ghostMesh = this.spriteRenderer.createDragGhost(unit.defId);
    ghostMesh.position.set(0, DRAG_GHOST_Y, 0);
    this.scene.add(ghostMesh);

    // Create a dummy selection ring at origin (will follow cursor)
    const selectionRing = this.spriteRenderer.createSelectionRing({ x: 0, z: 0 });
    this.scene.add(selectionRing);

    this.dragState = {
      unitId: unit.id,
      originalQ: -999,
      originalR: -999,
      ghostMesh,
      selectionRing,
      fromBench: true,
      benchUnit: unit,
    };

    state.setDragging(true);
  }

  /**
   * Normalize mouse coordinates using canvas bounding rect.
   * Always use getBoundingClientRect() -- not window dimensions.
   */
  private updateMouse(event: PointerEvent): void {
    this.updateMouseFromClient(event.clientX, event.clientY);
  }

  private updateMouseFromClient(clientX: number, clientY: number): void {
    const rect = this.canvas.getBoundingClientRect();
    this.mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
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

  private isPointerOverBenchPanel(event: PointerEvent): boolean {
    const elements = document.elementsFromPoint(event.clientX, event.clientY);
    return elements.some(
      (el) =>
        el instanceof HTMLElement &&
        (el.id === 'bench-panel' || el.closest('#bench-panel') !== null),
    );
  }

  private onPointerDown(event: PointerEvent): void {
    if (!this.interactionEnabled) return;
    if (this.dragState) {
      if (this.dragState.fromBench) {
        // Bench drag active: don't clear on left-click.
        // Let onPointerUp from this same click process the hex placement.
        if (event.button !== 0) {
          // Non-left-click: cancel the bench drag
          this.cleanupDragState(this.dragState, false);
          this.dragState = null;
        }
        return;
      }
      this.cleanupDragState(this.dragState, true);
      this.dragState = null;
    }
    this.setSellDropIndicatorVisible(false);

    // Ignore pointer events that target DOM elements over the canvas
    if (event.target !== this.canvas) return;

    this.updateMouse(event);
    this.raycaster.setFromCamera(this.mouse, this.camera);

    // Raycast against sprite meshes
    const spriteMeshes = this.spriteRenderer.getAllSpriteMeshes();
    const intersects = this.raycaster.intersectObjects(spriteMeshes, true);

    if (intersects.length === 0) return;

    let unitId: string | null = null;
    let current: THREE.Object3D | null = intersects[0]!.object;
    while (current) {
      const candidate = current.userData['unitId'];
      if (typeof candidate === 'string') {
        unitId = candidate;
        break;
      }
      current = current.parent;
    }
    if (!unitId) return;

    if (event.button === 2) {
      if (event.shiftKey && this.onSellBoardUnit) {
        this.onSellBoardUnit(unitId);
      } else if (this.onInspectBoardUnit) {
        this.onInspectBoardUnit(unitId, event.clientX, event.clientY);
      }
      return;
    }

    if (event.button !== 0) {
      return;
    }

    // Find the unit's current hex position from state
    const state = this.boardStore.getState();
    const placement = state.placements.find((p) => p.unitId === unitId);
    if (!placement) return;

    const ghostMesh = this.spriteRenderer.createDragGhost(placement.unitType);
    const originalWorldPos = hexToWorld({ q: placement.hexQ, r: placement.hexR });
    ghostMesh.position.set(originalWorldPos.x, DRAG_GHOST_Y, originalWorldPos.z);
    this.scene.add(ghostMesh);

    // Dim the original sprite
    this.spriteRenderer.setSpriteOpacity(unitId, 0.3);

    // Create selection ring at original hex position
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
      pointerId: event.pointerId,
      fromBench: false,
    };

    try {
      this.canvas.setPointerCapture(event.pointerId);
    } catch {
      // Some browsers can reject capture in edge cases; drag still works without it.
    }
  }

  private onPointerMove(event: PointerEvent): void {
    if (!this.interactionEnabled) {
      this.boardRenderer.highlightHex(null);
      this.setSellDropIndicatorVisible(false);
      this.emitEquippedItemHover(null);
      return;
    }

    this.updateMouse(event);
    this.raycaster.setFromCamera(this.mouse, this.camera);

    if (!this.dragState) {
      this.setSellDropIndicatorVisible(false);
      this.emitEquippedItemHover(
        this.resolveHoveredEquippedItem(event.clientX, event.clientY),
      );

      // Idle hover: highlight hex tiles
      const hitTile = this.raycastHexTiles();
      this.boardRenderer.highlightHex(hitTile);
      return;
    }

    this.emitEquippedItemHover(null);
    const showSellIndicator =
      !this.dragState.fromBench && this.isPointerOverShopPanel(event);
    this.setSellDropIndicatorVisible(
      showSellIndicator,
      event,
      showSellIndicator ? this.getSellValueForDrag(this.dragState) : null,
    );

    // Dragging: move ghost to follow cursor on ground plane
    const groundHit = this.raycastGroundPlane();
    if (groundHit) {
      this.dragState.ghostMesh.position.set(groundHit.x, DRAG_GHOST_Y, groundHit.z);
    }

    // Highlight the hex tile under the cursor during drag
    const hitTile = this.raycastHexTiles();
    this.boardRenderer.highlightHex(hitTile);
  }

  private onPointerUp(event: PointerEvent): void {
    if (!this.interactionEnabled) return;
    if (!this.dragState) return;

    const activeDrag = this.dragState;
    if (
      activeDrag.pointerId !== undefined &&
      event.pointerId !== activeDrag.pointerId
    ) {
      return;
    }

    const { unitId, originalQ, originalR, fromBench, benchUnit } = activeDrag;
    const state = this.boardStore.getState();
    let restoreOpacity = !fromBench;

    // Update raycaster to the release position (critical — without this,
    // quick drags use a stale position from the last pointermove)
    this.updateMouse(event);
    this.raycaster.setFromCamera(this.mouse, this.camera);

    try {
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
      

      if (fromBench && benchUnit) {
        // Bench-to-board placement
        if (targetQ !== null && targetR !== null) {
        const occupant = state.getUnitAtHex(targetQ, targetR);
        if (!occupant) {
          // Place on empty hex — only if board not full
          if (state.placements.length < this.boardSizeLimit) {
            if (this.onPlaceFromBench) {
              this.onPlaceFromBench(benchUnit, targetQ, targetR);
            }
          }
        } else {
          // Occupied hex — swap bench unit with board unit
          if (this.onSwapBenchWithBoard) {
            this.onSwapBenchWithBoard(benchUnit, occupant.unitId, targetQ, targetR);
          }
        }
      }
      // If no valid target, cancel placement (unit stays on bench)
      } else {
        // Board-to-board drag (existing behavior)
        const droppedOnShop = this.isPointerOverShopPanel(event);
        const droppedOnBench = this.isPointerOverBenchPanel(event);
        const targetHexQ = targetQ;
        const targetHexR = targetR;
        let movedToBench = false;

        if (droppedOnShop && this.onSellBoardUnit) {
          this.onSellBoardUnit(unitId);
          restoreOpacity = false;
          return;
        }

        if (
          targetHexQ !== null &&
          targetHexR !== null &&
          (targetHexQ !== originalQ || targetHexR !== originalR)
        ) {
          // Check if target hex is occupied
          const occupant = state.getUnitAtHex(targetHexQ, targetHexR);

          if (occupant) {
            // Swap units
            state.swapUnits(unitId, occupant.unitId);

            // Update both sprite positions
            const newPosA = hexToWorld({ q: targetHexQ, r: targetHexR });
            const newPosB = hexToWorld({ q: originalQ, r: originalR });
            this.spriteRenderer.moveSpriteTo(unitId, newPosA);
            this.spriteRenderer.moveSpriteTo(occupant.unitId, newPosB);
          } else {
            // Move to empty hex
            state.moveUnit(unitId, targetHexQ, targetHexR);
            const newPos = hexToWorld({ q: targetHexQ, r: targetHexR });
            this.spriteRenderer.moveSpriteTo(unitId, newPos);
          }
        } else if (droppedOnBench && this.onMoveBoardToBench) {
          // Only move to bench when there is no actionable hex target.
          // This avoids accidental "locked" drops near overlapping UI.
          movedToBench = this.onMoveBoardToBench(unitId);
        }
        // If invalid target (outside grid or same hex), unit stays in place (no state change)
        // If dropped on bench and bench is full, unit stays on its original hex.

        restoreOpacity = !movedToBench;
      }

    } finally {
      this.cleanupDragState(activeDrag, restoreOpacity);
      this.dragState = null;
    }
  }

  private onContextMenu(event: MouseEvent): void {
    event.preventDefault();
  }

  private onPointerLeave(_event: PointerEvent): void {
    this.boardRenderer.highlightHex(null);
    this.emitEquippedItemHover(null);
  }

  private cleanupDragState(drag: DragState, restoreOpacity: boolean): void {
    this.setSellDropIndicatorVisible(false);
    this.scene.remove(drag.ghostMesh);
    this.spriteRenderer.disposeDragGhost(drag.ghostMesh);

    this.scene.remove(drag.selectionRing);
    this.spriteRenderer.removeSelectionRing();

    if (restoreOpacity) {
      this.spriteRenderer.setSpriteOpacity(drag.unitId, 1.0);
    }

    if (
      drag.pointerId !== undefined &&
      this.canvas.hasPointerCapture(drag.pointerId)
    ) {
      this.canvas.releasePointerCapture(drag.pointerId);
    }

    this.boardStore.getState().setDragging(false);
    this.boardRenderer.highlightHex(null);
    this.emitEquippedItemHover(null);
  }

  private isPointerOverShopPanel(event: PointerEvent): boolean {
    const elements = document.elementsFromPoint(event.clientX, event.clientY);
    return elements.some(
      (el) =>
        el instanceof HTMLElement &&
        (el.id === 'shop-panel' || el.closest('#shop-panel') !== null),
    );
  }

  private getSellValueForDrag(drag: DragState): number | null {
    if (!this.resolveSellValue) {
      return null;
    }
    return this.resolveSellValue(drag.unitId, drag.benchUnit);
  }

  private setSellDropIndicatorVisible(
    visible: boolean,
    event?: PointerEvent,
    sellValue?: number | null,
  ): void {
    if (!visible) {
      this.sellDropIndicator.style.display = 'none';
      return;
    }

    const shopPanel = document.getElementById('shop-panel');
    if (!shopPanel) {
      this.sellDropIndicator.style.display = 'none';
      return;
    }

    const rect = shopPanel.getBoundingClientRect();
    const left =
      event?.clientX !== undefined
        ? Math.max(rect.left + 40, Math.min(event.clientX, rect.right - 40))
        : rect.left + rect.width / 2;
    const top = rect.top - 18;

    if (typeof sellValue === 'number' && Number.isFinite(sellValue)) {
      this.sellDropIndicator.textContent = `Sell +${Math.max(0, Math.round(sellValue))}g`;
    } else {
      this.sellDropIndicator.textContent = 'Sell';
    }
    this.sellDropIndicator.style.left = `${Math.round(left)}px`;
    this.sellDropIndicator.style.top = `${Math.round(top)}px`;
    this.sellDropIndicator.style.display = 'block';
  }

  private resolveHoveredEquippedItem(
    clientX: number,
    clientY: number,
  ): EquippedItemHoverInfo | null {
    this.updateMouseFromClient(clientX, clientY);
    this.raycaster.setFromCamera(this.mouse, this.camera);
    const intersects = this.raycaster.intersectObjects(
      this.spriteRenderer.getAllSpriteMeshes(),
      true,
    );

    for (const hit of intersects) {
      let current: THREE.Object3D | null = hit.object;
      while (current) {
        const candidateItem = current.userData['equippedItemId'];
        const candidateUnit = current.userData['unitId'];
        if (
          typeof candidateItem === 'string' &&
          typeof candidateUnit === 'string'
        ) {
          return {
            unitId: candidateUnit,
            itemId: candidateItem as ItemId,
            clientX,
            clientY,
          };
        }
        current = current.parent;
      }
    }

    return null;
  }

  private emitEquippedItemHover(info: EquippedItemHoverInfo | null): void {
    if (!this.onHoverEquippedItem) return;
    this.onHoverEquippedItem(info);
  }

  /**
   * Remove all event listeners. Call when disposing the handler.
   */
  dispose(): void {
    if (this.dragState) {
      this.cleanupDragState(this.dragState, !this.dragState.fromBench);
      this.dragState = null;
    }
    this.canvas.removeEventListener('pointerdown', this.onPointerDownBound);
    this.canvas.removeEventListener('pointermove', this.onPointerMoveBound);
    this.canvas.removeEventListener('pointerup', this.onPointerUpBound);
    this.canvas.removeEventListener('pointerleave', this.onPointerLeaveBound);
    this.canvas.removeEventListener('contextmenu', this.onContextMenuBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    window.removeEventListener('pointercancel', this.onPointerUpBound);
    this.sellDropIndicator.remove();
  }
}
