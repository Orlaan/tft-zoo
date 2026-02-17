import { SceneManager } from './rendering/SceneManager.js';
import { BoardRenderer } from './rendering/BoardRenderer.js';
import { SpriteRenderer } from './rendering/SpriteRenderer.js';
import { InputHandler } from './rendering/InputHandler.js';
import { boardStore } from './state/BoardState.js';
import { playerStore } from './state/PlayerState.js';
import { shopStore } from './state/ShopState.js';
import { benchStore } from './state/BenchState.js';
import { hexToWorld } from './grid/HexMath.js';
import { UnitPool } from './systems/UnitPool.js';
import { ShopManager } from './systems/ShopManager.js';
import { ShopUI } from './ui/ShopUI.js';
import { BenchUI } from './ui/BenchUI.js';
import { PlayerHUD } from './ui/PlayerHUD.js';
import { TraitPanel } from './ui/TraitPanel.js';
import { CombatOverlay } from './ui/CombatOverlay.js';
import { ItemBenchUI } from './ui/ItemBenchUI.js';
import { ItemSelectionUI } from './ui/ItemSelectionUI.js';
import { EquippedItemTooltip } from './ui/EquippedItemTooltip.js';
import { UnitTooltip } from './ui/UnitTooltip.js';
import { eventBus } from './core/EventBus.js';
import { getDefinition, getSellPrice } from './systems/UnitFactory.js';
import { calculateTraits } from './systems/TraitEngine.js';
import { CombatAnimator } from './rendering/CombatAnimator.js';
import { CombatManager } from './systems/CombatManager.js';
import { ItemSystem } from './systems/ItemSystem.js';
import { applyRoundIncome } from './systems/EconomyManager.js';
import { getItemDefinition, type ItemComponentId } from './data/items.js';

// Get the canvas element
const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
if (!canvas) throw new Error('Canvas element #game-canvas not found');

// Create the scene manager (scene, camera, renderer, lights, ground)
const sceneManager = new SceneManager(canvas);

// Create the board renderer (adds 28 hex tile meshes to the scene)
const boardRenderer = new BoardRenderer(sceneManager.scene);

// Create the sprite renderer (manages unit billboard sprites)
const spriteRenderer = new SpriteRenderer(sceneManager.scene, sceneManager.camera);

// Create the input handler (hover highlighting + drag-and-drop)
const inputHandler = new InputHandler(
  sceneManager.camera,
  canvas,
  sceneManager.scene,
  spriteRenderer,
  boardRenderer,
  boardStore,
);

// --- Game Systems ---

// Create the shared unit pool
const unitPool = new UnitPool();

// Create the shop manager
const shopManager = new ShopManager(unitPool);
const unitTooltip = new UnitTooltip();
const equippedItemTooltip = new EquippedItemTooltip();
inputHandler.setSellBoardUnitCallback((unitId) => {
  shopManager.sellUnit(unitId);
});
inputHandler.setSellValueResolver((unitId, benchUnit) => {
  const unit = benchUnit ?? shopManager.getUnitInstance(unitId);
  if (!unit) return null;
  return getSellPrice(unit);
});
inputHandler.setInspectBoardUnitCallback((unitId, clientX, clientY) => {
  const unit = shopManager.getUnitInstance(unitId);
  if (!unit) return;
  unitTooltip.show(unit, clientX, clientY);
});
inputHandler.setHoverEquippedItemCallback((hoverInfo) => {
  if (!hoverInfo) {
    equippedItemTooltip.hide();
    return;
  }

  equippedItemTooltip.show(
    hoverInfo.itemId,
    hoverInfo.clientX,
    hoverInfo.clientY,
  );
});
const itemSystem = new ItemSystem(shopManager);
const combatAnimator = new CombatAnimator(
  sceneManager.camera,
  canvas,
  spriteRenderer,
);
const combatManager = new CombatManager(combatAnimator, shopManager);

// Update input handler board size limit
inputHandler.setBoardSizeLimit(playerStore.getState().boardSizeLimit);

// --- UI Components ---

const playerHUD = new PlayerHUD();
const shopUI = new ShopUI(shopManager);
const benchUI = new BenchUI(shopManager);
const traitPanel = new TraitPanel();
const resolveUnitIdAtPoint = (clientX: number, clientY: number): string | null => {
  const elements = document.elementsFromPoint(clientX, clientY);
  for (const element of elements) {
    if (!(element instanceof HTMLElement)) continue;
    const unitElement = element.closest<HTMLElement>('[data-unit-id]');
    const benchUnitId = unitElement?.dataset.unitId;
    if (benchUnitId) {
      return benchUnitId;
    }
  }

  return inputHandler.getUnitIdAtClientPoint(clientX, clientY);
};
const itemBenchUI = new ItemBenchUI(itemSystem, { resolveUnitIdAtPoint });
const itemSelectionUI = new ItemSelectionUI();

let pendingItemSelections = 0;
let currentItemOffer: ItemComponentId[] | null = null;

const showNextItemSelectionOffer = (): void => {
  if (currentItemOffer || pendingItemSelections <= 0) {
    if (pendingItemSelections <= 0) {
      itemSelectionUI.hide();
    }
    return;
  }

  currentItemOffer = itemSystem.createSimpleOffer(3);
  itemSelectionUI.showOffer(
    currentItemOffer,
    pendingItemSelections,
    (pickedItemId) => {
      const inserted = itemSystem.grantComponent(pickedItemId, 'pve');
      if (!inserted) {
        itemSelectionUI.setStatus(
          'Item bench is full. Equip/combine items to free a slot, then pick.',
          'warn',
        );
        return;
      }

      const pickedItemName =
        getItemDefinition(pickedItemId)?.name ?? pickedItemId;
      pendingItemSelections = Math.max(0, pendingItemSelections - 1);
      currentItemOffer = null;

      if (pendingItemSelections > 0) {
        itemSelectionUI.setStatus(
          `Picked ${pickedItemName}. ${pendingItemSelections} pick(s) remaining.`,
        );
        window.setTimeout(() => {
          showNextItemSelectionOffer();
        }, 80);
      } else {
        itemSelectionUI.hide();
      }
    },
  );
};

const queueItemSelections = (count: number): void => {
  if (count <= 0) return;
  pendingItemSelections += count;
  showNextItemSelectionOffer();
};

const combatOverlay = new CombatOverlay({
  onStartCombat: () => {
    if (pendingItemSelections > 0 || currentItemOffer) {
      showNextItemSelectionOffer();
      itemSelectionUI.setStatus(
        'Pick an item before starting the next combat.',
        'warn',
      );
      return;
    }
    combatManager.startCombat();
  },
  onSpeedChange: (speed) => {
    combatManager.setPlaybackSpeed(speed);
  },
  getStage: () => combatManager.getStage(),
});

const recalculateTraits = (): void => {
  const boardUnits = boardStore
    .getState()
    .placements.map((placement) => ({ defId: placement.unitType }));

  const activeTraits = calculateTraits(boardUnits);
  traitPanel.update(activeTraits);
  eventBus.emit('TRAITS_UPDATED', { activeTraits });
};

// --- Wire bench-to-board placement ---

// When a bench unit is clicked, start a bench drag on the input handler
benchUI.setDragCallback((unit) => {
  inputHandler.startBenchDrag(unit);
});
benchUI.setInspectCallback((unit, clientX, clientY) => {
  unitTooltip.show(unit, clientX, clientY);
});

// When a bench unit is dropped on a valid hex, place it on the board
inputHandler.setPlaceFromBenchCallback((unit, q, r) => {
  // Remove from bench
  benchStore.getState().removeUnit(unit.id);

  // Place on board state
  const def = getDefinition(unit.defId);
  boardStore.getState().placeUnit(unit.id, def.id, q, r);

  // Create sprite
  const worldPos = hexToWorld({ q, r });
  spriteRenderer.createUnitSprite(unit.id, def.id, worldPos, unit.items);

  // Update texture with star level if upgraded
  if (unit.star > 1) {
    spriteRenderer.updateSpriteTexture(unit.id, def.id, unit.star);
  }

  // Emit placement event
  eventBus.emit('UNIT_PLACED', { unitId: unit.id, hexQ: q, hexR: r });
});

// When a bench unit is dropped onto an occupied hex, swap them
inputHandler.setSwapBenchWithBoardCallback((benchUnit, boardUnitId, hexQ, hexR) => {
  const boardUnit = shopManager.getUnitInstance(boardUnitId);
  if (!boardUnit) return false;

  // Replace the dragged bench unit with the displaced board unit in-place.
  // This keeps swap working even when the bench was full before the drag.
  const existingBenchUnit = benchStore.getState().getUnit(benchUnit.id);
  if (!existingBenchUnit) {
    return false;
  }
  benchStore.getState().replaceUnit(benchUnit.id, boardUnit);

  // Remove board unit from board
  boardStore.getState().removeUnit(boardUnitId);
  spriteRenderer.removeUnitSprite(boardUnitId);

  // Place bench unit on board at the hex
  const def = getDefinition(benchUnit.defId);
  boardStore.getState().placeUnit(benchUnit.id, def.id, hexQ, hexR);
  const worldPos = hexToWorld({ q: hexQ, r: hexR });
  spriteRenderer.createUnitSprite(benchUnit.id, def.id, worldPos, benchUnit.items);

  if (benchUnit.star > 1) {
    spriteRenderer.updateSpriteTexture(benchUnit.id, def.id, benchUnit.star);
  }

  eventBus.emit('UNIT_PLACED', { unitId: benchUnit.id, hexQ, hexR });
  return true;
});

// When a board unit is dropped onto the bench panel, move it back to bench
inputHandler.setMoveBoardToBenchCallback((unitId) => {
  const unit = shopManager.getUnitInstance(unitId);
  if (!unit) return false;

  const placement = boardStore
    .getState()
    .placements.find((p) => p.unitId === unitId);
  if (!placement) return false;

  const benchIndex = benchStore.getState().addUnit(unit);
  if (benchIndex === -1) {
    return false;
  }

  boardStore.getState().removeUnit(unitId);
  eventBus.emit('UNIT_REMOVED_FROM_BOARD', { unitId });
  return true;
});

// --- Event bus wiring ---

const setPrepInteractionEnabled = (enabled: boolean): void => {
  inputHandler.setInteractionEnabled(enabled);

  for (const id of ['shop-panel', 'bench-panel', 'item-bench-panel', 'item-selection-panel']) {
    const element = document.getElementById(id);
    if (!element) continue;
    element.style.pointerEvents = enabled ? 'auto' : 'none';
    element.style.opacity = enabled ? '1' : '0.68';
  }
};

eventBus.on('ITEM_RETURNED_TO_BENCH', ({ itemId }) => {
  const inserted = itemSystem.addItemToBench(itemId, 'overflow');
  if (!inserted) {
    console.warn(`Dropped overflow item because item bench is full: ${itemId}`);
  }
});

eventBus.on('ITEM_EQUIPPED', ({ unitId }) => {
  const placement = boardStore
    .getState()
    .placements.find((entry) => entry.unitId === unitId);
  if (!placement) return;

  const unit = shopManager.getUnitInstance(unitId);
  if (!unit) return;

  spriteRenderer.setUnitItems(unitId, unit.items);
  unitTooltip.hideIfShowingUnit(unitId);
  equippedItemTooltip.hide();
});

// Update board size limit when player levels up
eventBus.on('LEVEL_UP', ({ boardSize }) => {
  inputHandler.setBoardSizeLimit(boardSize);
});

// When a unit is starred up, update its sprite texture
eventBus.on('UNIT_STARRED_UP', ({ unitId, newStar }) => {
  // Find unit in bench to get its defId
  const benchUnit = benchStore.getState().getUnit(unitId);
  if (benchUnit) {
    // Unit is on bench, no sprite to update (will update when placed)
    return;
  }

  // Check if unit is on the board
  const placement = boardStore
    .getState()
    .placements.find((p) => p.unitId === unitId);
  if (placement) {
    spriteRenderer.updateSpriteTexture(unitId, placement.unitType, newStar);
  }
});

// When a unit is sold from the board, remove its sprite
eventBus.on('UNIT_REMOVED_FROM_BOARD', ({ unitId }) => {
  spriteRenderer.removeUnitSprite(unitId);
  unitTooltip.hideIfShowingUnit(unitId);
  equippedItemTooltip.hide();
});

eventBus.on('UNIT_PLACED', () => {
  recalculateTraits();
});

eventBus.on('UNIT_REMOVED_FROM_BOARD', () => {
  recalculateTraits();
});

eventBus.on('UNIT_SOLD', () => {
  recalculateTraits();
});

eventBus.on('UNIT_SOLD', ({ unitId }) => {
  unitTooltip.hideIfShowingUnit(unitId);
  equippedItemTooltip.hide();
});

eventBus.on('UNIT_STARRED_UP', () => {
  recalculateTraits();
});

eventBus.on('UNIT_STARRED_UP', ({ unitId }) => {
  unitTooltip.hideIfShowingUnit(unitId);
  equippedItemTooltip.hide();
});

eventBus.on('COMBAT_STARTED', () => {
  spriteRenderer.setOrientationMode('combat');
  unitTooltip.hide();
  equippedItemTooltip.hide();
  setPrepInteractionEnabled(false);
});

eventBus.on('COMBAT_ENDED', ({ result }) => {
  spriteRenderer.setOrientationMode('camera');
  equippedItemTooltip.hide();
  setPrepInteractionEnabled(true);
  applyRoundIncome(result.winner === 'player');
  shopManager.rollShop();
});

eventBus.on('COMBAT_ENDED', ({ stage }) => {
  if (playerStore.getState().hp <= 0) return;
  if (stage % 5 === 0) {
    queueItemSelections(1);
  }
});

eventBus.on('PLAYER_ELIMINATED', () => {
  equippedItemTooltip.hide();
  setPrepInteractionEnabled(false);
});

// --- Initial shop roll ---
shopManager.rollShop();
recalculateTraits();
queueItemSelections(3);

// --- Pointer event isolation ---
// Wrap canvas pointer events to ignore when UI is above
const uiOverlayIds = [
  'shop-panel',
  'bench-panel',
  'item-bench-panel',
  'item-selection-panel',
  'player-hud',
  'trait-panel',
  'combat-overlay',
];
canvas.addEventListener(
  'pointerdown',
  (e) => {
    // Check if the event target is a UI element
    const target = e.target as HTMLElement;
    if (target !== canvas) {
      // Event originated from a UI element overlaying the canvas
      return;
    }
    // Check if pointer is over any UI overlay
    const elements = document.elementsFromPoint(e.clientX, e.clientY);
    for (const el of elements) {
      if (el instanceof HTMLElement && uiOverlayIds.includes(el.id)) {
        e.stopImmediatePropagation();
        return;
      }
    }
  },
  { capture: true },
);

// Start the animation loop
sceneManager.start((_dt: number) => {
  combatAnimator.update(_dt);

  // Keep all sprites facing the camera (billboard effect)
  spriteRenderer.updateBillboards();
});

// Keep references alive to prevent GC
void playerHUD;
void shopUI;
void benchUI;
void traitPanel;
void combatOverlay;
void itemBenchUI;
void itemSelectionUI;
void itemSystem;
void combatManager;
void combatAnimator;
void unitTooltip;
void equippedItemTooltip;
void shopStore;

console.log('TFT Zoo initialized - combat manager active');
