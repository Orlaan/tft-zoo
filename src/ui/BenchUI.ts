import { benchStore } from '../state/BenchState.js';
import { getDefinition } from '../systems/UnitFactory.js';
import type { ShopManager } from '../systems/ShopManager.js';
import type { UnitInstance } from '../types/index.js';
import { ECONOMY } from '../data/constants.js';
import { resolveUnitModelThumbnail } from '../rendering/ModelThumbnailPipeline.js';

/** Callback for starting a bench-to-board drag */
export type BenchDragCallback = (unit: UnitInstance) => void;
export type BenchInspectCallback = (
  unit: UnitInstance,
  clientX: number,
  clientY: number,
) => void;

/**
 * BenchUI renders a DOM overlay bar between the board and the shop,
 * displaying up to 9 bench slots with unit names and star levels.
 *
 * Left-click starts a bench-to-board placement (calls onBenchDrag).
 * Right-click shows unit details. Shift + right-click sells the unit.
 */
export class BenchUI {
  private container: HTMLDivElement;
  private slotsContainer: HTMLDivElement;
  private shopManager: ShopManager;
  private onBenchDrag: BenchDragCallback | null = null;
  private onBenchInspect: BenchInspectCallback | null = null;
  private unsubscribe: () => void;

  constructor(shopManager: ShopManager) {
    this.shopManager = shopManager;

    this.container = document.createElement('div');
    this.container.id = 'bench-panel';
    this.container.style.cssText = `
      position: fixed;
      bottom: 140px;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
      padding: 6px 10px;
      background: rgba(20, 20, 30, 0.85);
      border-radius: 8px;
      z-index: 10;
      font-family: 'Segoe UI', Arial, sans-serif;
      pointer-events: auto;
      user-select: none;
    `;

    // Label
    const label = document.createElement('div');
    label.style.cssText = `
      color: #888;
      font-size: 10px;
      letter-spacing: 1px;
      text-transform: uppercase;
    `;
    label.textContent = 'Bench';
    this.container.appendChild(label);

    // Slots row
    this.slotsContainer = document.createElement('div');
    this.slotsContainer.style.cssText = `
      display: flex;
      gap: 4px;
    `;
    this.container.appendChild(this.slotsContainer);

    // Block pointer events from reaching canvas
    this.container.addEventListener('pointerdown', (e) =>
      e.stopPropagation(),
    );
    this.container.addEventListener('pointermove', (e) =>
      e.stopPropagation(),
    );
    this.container.addEventListener('pointerup', (e) => e.stopPropagation());

    // Block context menu on bench
    this.container.addEventListener('contextmenu', (e) => e.preventDefault());

    document.body.appendChild(this.container);

    // Subscribe to bench state changes
    this.unsubscribe = benchStore.subscribe(() => this.render());

    // Initial render
    this.render();
  }

  /** Set the callback for when a bench unit is clicked for board placement. */
  setDragCallback(cb: BenchDragCallback): void {
    this.onBenchDrag = cb;
  }

  setInspectCallback(cb: BenchInspectCallback): void {
    this.onBenchInspect = cb;
  }

  private render(): void {
    this.slotsContainer.innerHTML = '';
    const units = benchStore.getState().units;

    for (let i = 0; i < ECONOMY.BENCH_SIZE; i++) {
      const unit = units[i] ?? null;
      const slot = this.createSlot(unit, i);
      this.slotsContainer.appendChild(slot);
    }
  }

  private createSlot(
    unit: UnitInstance | null,
    _index: number,
  ): HTMLDivElement {
    const slot = document.createElement('div');

    if (!unit) {
      slot.style.cssText = `
        width: 56px;
        height: 56px;
        background: rgba(40, 40, 55, 0.5);
        border: 1px dashed #444;
        border-radius: 6px;
      `;
      return slot;
    }

    const def = getDefinition(unit.defId);
    const starText = '\u2605'.repeat(unit.star);
    const starColor =
      unit.star === 3 ? '#ffb86c' : unit.star === 2 ? '#8be9fd' : '#aaa';

    slot.style.cssText = `
      width: 56px;
      height: 56px;
      background: rgba(40, 40, 55, 0.9);
      border: 2px solid ${starColor};
      border-radius: 6px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: transform 0.1s;
      position: relative;
      gap: 1px;
    `;
    slot.dataset.unitId = unit.id;

    // Unit 3D thumbnail image (rendered from local GLB)
    const img = document.createElement('img');
    img.alt = def.name;
    img.style.cssText = `
      width: 32px;
      height: 32px;
      object-fit: contain;
      image-rendering: auto;
    `;
    const applySpriteFallback = (): void => {
      if (!img.isConnected || img.dataset.fallback === '1') return;
      img.dataset.fallback = '1';
      img.onerror = () => {
        img.style.display = 'none';
        const fallback = document.createElement('div');
        fallback.style.cssText = `color:#f8f8f2;font-size:9px;font-weight:bold;text-align:center;`;
        fallback.textContent = def.name.slice(0, 4);
        slot.insertBefore(fallback, img.nextSibling);
      };
      img.src = `assets/sprites/animals/${unit.defId}/idle.png`;
    };
    img.onerror = () => {
      applySpriteFallback();
    };
    slot.appendChild(img);
    void resolveUnitModelThumbnail(unit.defId, 72).then((thumbnail) => {
      if (!img.isConnected) return;
      if (!thumbnail) {
        applySpriteFallback();
        return;
      }
      img.src = thumbnail;
    }).catch(() => {
      applySpriteFallback();
    });

    // Star indicator
    const starEl = document.createElement('div');
    starEl.style.cssText = `
      color: ${starColor};
      font-size: 10px;
      line-height: 1;
    `;
    starEl.textContent = starText;
    slot.appendChild(starEl);

    // Hover
    slot.addEventListener('mouseenter', () => {
      slot.style.transform = 'translateY(-2px)';
    });
    slot.addEventListener('mouseleave', () => {
      slot.style.transform = 'translateY(0)';
    });

    // Left-click: start bench-to-board placement
    slot.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (e.button === 0 && this.onBenchDrag) {
        this.onBenchDrag(unit);
      }
    });

    // Right-click: inspect unit, Shift+Right-click: sell unit
    slot.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.shiftKey) {
        this.shopManager.sellUnit(unit.id);
        return;
      }

      if (this.onBenchInspect) {
        this.onBenchInspect(unit, e.clientX, e.clientY);
      }
    });

    return slot;
  }

  dispose(): void {
    this.unsubscribe();
    this.container.remove();
  }
}
