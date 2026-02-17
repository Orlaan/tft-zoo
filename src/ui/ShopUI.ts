import { shopStore } from '../state/ShopState.js';
import { playerStore } from '../state/PlayerState.js';
import { benchStore } from '../state/BenchState.js';
import { boardStore } from '../state/BoardState.js';
import { getDefinition } from '../systems/UnitFactory.js';
import type { ShopManager } from '../systems/ShopManager.js';
import type { ShopSlot } from '../types/index.js';
import { ECONOMY } from '../data/constants.js';
import { resolveUnitModelThumbnail } from '../rendering/ModelThumbnailPipeline.js';

/** Color mapping for unit cost tiers */
const TIER_COLORS: Record<number, string> = {
  1: '#888',
  2: '#50fa7b',
  3: '#8be9fd',
  4: '#bd93f9',
  5: '#ffb86c',
};

/**
 * ShopUI renders a DOM overlay at the bottom of the screen with 5 unit cards,
 * a reroll button, and a level-up button. Click-to-buy calls shopManager methods.
 */
export class ShopUI {
  private container: HTMLDivElement;
  private cardsContainer: HTMLDivElement;
  private rerollButton: HTMLButtonElement;
  private levelUpButton: HTMLButtonElement;
  private shopManager: ShopManager;
  private unsubscribeShop: () => void;
  private unsubscribePlayer: () => void;
  private unsubscribeBench: () => void;
  private unsubscribeBoard: () => void;

  constructor(shopManager: ShopManager) {
    this.shopManager = shopManager;

    // Main container
    this.container = document.createElement('div');
    this.container.id = 'shop-panel';
    this.container.style.cssText = `
      position: fixed;
      bottom: 0;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      padding: 8px 12px 10px;
      background: rgba(20, 20, 30, 0.92);
      border-radius: 10px 10px 0 0;
      z-index: 10;
      font-family: 'Segoe UI', Arial, sans-serif;
      pointer-events: auto;
      user-select: none;
    `;

    // Cards row
    this.cardsContainer = document.createElement('div');
    this.cardsContainer.style.cssText = `
      display: flex;
      gap: 6px;
    `;
    this.container.appendChild(this.cardsContainer);

    // Buttons row
    const buttonsRow = document.createElement('div');
    buttonsRow.style.cssText = `
      display: flex;
      gap: 10px;
    `;

    // Reroll button
    this.rerollButton = document.createElement('button');
    this.rerollButton.style.cssText = `
      padding: 5px 18px;
      background: #44475a;
      color: #f8f8f2;
      border: 1px solid #6272a4;
      border-radius: 6px;
      cursor: pointer;
      font-size: 13px;
      font-weight: bold;
      transition: background 0.15s;
    `;
    this.rerollButton.addEventListener('mouseenter', () => {
      this.rerollButton.style.background = '#6272a4';
    });
    this.rerollButton.addEventListener('mouseleave', () => {
      this.rerollButton.style.background = '#44475a';
    });
    this.rerollButton.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.shopManager.reroll();
    });
    buttonsRow.appendChild(this.rerollButton);

    // Level-up button
    this.levelUpButton = document.createElement('button');
    this.levelUpButton.style.cssText = `
      padding: 5px 18px;
      background: #44475a;
      color: #f8f8f2;
      border: 1px solid #6272a4;
      border-radius: 6px;
      cursor: pointer;
      font-size: 13px;
      font-weight: bold;
      transition: background 0.15s;
    `;
    this.levelUpButton.addEventListener('mouseenter', () => {
      this.levelUpButton.style.background = '#6272a4';
    });
    this.levelUpButton.addEventListener('mouseleave', () => {
      this.levelUpButton.style.background = '#44475a';
    });
    this.levelUpButton.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.shopManager.buyXP();
    });
    buttonsRow.appendChild(this.levelUpButton);

    this.container.appendChild(buttonsRow);

    // Stop all pointer events from reaching canvas
    this.container.addEventListener('pointerdown', (e) =>
      e.stopPropagation(),
    );
    this.container.addEventListener('pointermove', (e) =>
      e.stopPropagation(),
    );
    this.container.addEventListener('pointerup', (e) => e.stopPropagation());

    document.body.appendChild(this.container);

    // Subscribe to state changes
    this.unsubscribeShop = shopStore.subscribe(() => this.renderCards());
    this.unsubscribePlayer = playerStore.subscribe(() => {
      this.renderCards();
      this.renderButtons();
    });
    // Re-render cards when bench/board changes so star-up highlights update
    this.unsubscribeBench = benchStore.subscribe(() => this.renderCards());
    this.unsubscribeBoard = boardStore.subscribe(() => this.renderCards());

    // Initial render
    this.renderCards();
    this.renderButtons();
  }

  private renderCards(): void {
    this.cardsContainer.innerHTML = '';
    const slots = shopStore.getState().slots;

    for (let i = 0; i < ECONOMY.SHOP_SIZE; i++) {
      const slot = slots[i] ?? null;
      const card = this.createCard(slot, i);
      this.cardsContainer.appendChild(card);
    }
  }

  private createCard(slot: ShopSlot | null, index: number): HTMLDivElement {
    const card = document.createElement('div');

    if (!slot) {
      card.style.cssText = `
        width: 100px;
        height: 110px;
        background: rgba(40, 40, 55, 0.6);
        border: 1px dashed #555;
        border-radius: 8px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: #555;
        font-size: 12px;
      `;
      card.textContent = 'Empty';
      return card;
    }

    const def = getDefinition(slot.defId);
    const tierColor = TIER_COLORS[slot.cost] ?? '#888';
    const canAfford = playerStore.getState().gold >= slot.cost;
    const starUp = this.shopManager.wouldStarUp(slot.defId);

    const borderColor = starUp === 3 ? '#ffb86c' : starUp === 2 ? '#8be9fd' : tierColor;
    const glowStyle = starUp > 0
      ? `box-shadow: 0 0 10px ${starUp === 3 ? '#ffb86c' : '#8be9fd'}, inset 0 0 8px ${starUp === 3 ? 'rgba(255,180,108,0.3)' : 'rgba(139,233,253,0.3)'};`
      : '';

    card.style.cssText = `
      width: 100px;
      height: 110px;
      background: rgba(40, 40, 55, 0.9);
      border: 2px solid ${borderColor};
      border-radius: 8px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      padding: 6px;
      cursor: ${canAfford ? 'pointer' : 'not-allowed'};
      opacity: ${canAfford ? '1' : '0.5'};
      transition: transform 0.1s, box-shadow 0.1s;
      box-sizing: border-box;
      ${glowStyle}
    `;

    // Unit 3D thumbnail image (rendered from local GLB)
    const icon = document.createElement('img');
    icon.alt = def.name;
    icon.style.cssText = `
      width: 42px;
      height: 42px;
      object-fit: contain;
      image-rendering: auto;
    `;

    const applySpriteFallback = (): void => {
      if (!icon.isConnected || icon.dataset.fallback === '1') return;
      icon.dataset.fallback = '1';
      // Try 2D sprite before falling back to text
      icon.onerror = () => {
        icon.style.display = 'none';
        const fallback = document.createElement('div');
        fallback.style.cssText = `width:42px;height:42px;border-radius:50%;background:#555;display:flex;align-items:center;justify-content:center;font-size:9px;color:#fff;font-weight:bold;`;
        fallback.textContent = def.name.slice(0, 4);
        card.insertBefore(fallback, icon.nextSibling);
      };
      icon.src = `assets/sprites/animals/${slot.defId}/idle.png`;
    };

    icon.onerror = () => {
      applySpriteFallback();
    };
    card.appendChild(icon);
    void resolveUnitModelThumbnail(slot.defId, 96).then((thumbnail) => {
      if (!icon.isConnected) return;
      if (!thumbnail) {
        applySpriteFallback();
        return;
      }
      icon.src = thumbnail;
    }).catch(() => {
      applySpriteFallback();
    });

    // Unit name
    const nameEl = document.createElement('div');
    nameEl.style.cssText = `
      color: #f8f8f2;
      font-size: 11px;
      font-weight: bold;
      text-align: center;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      width: 100%;
    `;
    nameEl.textContent = def.name;
    card.appendChild(nameEl);

    // Traits
    const traitsEl = document.createElement('div');
    traitsEl.style.cssText = `
      color: #aaa;
      font-size: 9px;
      text-align: center;
    `;
    traitsEl.textContent = def.traits.join(' / ');
    card.appendChild(traitsEl);

    // Star-up indicator
    if (starUp > 0) {
      const starLabel = document.createElement('div');
      const starColor = starUp === 3 ? '#ffb86c' : '#8be9fd';
      starLabel.style.cssText = `
        color: ${starColor};
        font-size: 10px;
        font-weight: bold;
        text-shadow: 0 0 4px ${starColor};
      `;
      starLabel.textContent = starUp === 3 ? '\u2605\u2605\u2605' : '\u2605\u2605';
      card.appendChild(starLabel);
    }

    // Cost
    const costEl = document.createElement('div');
    costEl.style.cssText = `
      color: #ffd700;
      font-size: 12px;
      font-weight: bold;
    `;
    costEl.textContent = `${slot.cost}g`;
    card.appendChild(costEl);

    // Hover effects
    if (canAfford) {
      const baseGlow = glowStyle;
      card.addEventListener('mouseenter', () => {
        card.style.transform = 'translateY(-3px)';
        if (!baseGlow) {
          card.style.boxShadow = `0 4px 12px ${tierColor}44`;
        }
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = 'translateY(0)';
        if (!baseGlow) {
          card.style.boxShadow = 'none';
        }
      });
    }

    // Buy handler
    card.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      if (canAfford) {
        this.shopManager.buyUnit(index);
      }
    });

    return card;
  }

  private renderButtons(): void {
    const state = playerStore.getState();
    const canReroll = state.gold >= ECONOMY.REROLL_COST;
    const canLevelUp = state.gold >= ECONOMY.XP_BUY_COST && state.level < 9;

    this.rerollButton.textContent = `Reroll (${ECONOMY.REROLL_COST}g)`;
    this.rerollButton.style.opacity = canReroll ? '1' : '0.5';
    this.rerollButton.style.cursor = canReroll ? 'pointer' : 'not-allowed';

    this.levelUpButton.textContent = `Buy XP (${ECONOMY.XP_BUY_COST}g)`;
    this.levelUpButton.style.opacity = canLevelUp ? '1' : '0.5';
    this.levelUpButton.style.cursor = canLevelUp ? 'pointer' : 'not-allowed';
  }

  dispose(): void {
    this.unsubscribeShop();
    this.unsubscribePlayer();
    this.unsubscribeBench();
    this.unsubscribeBoard();
    this.container.remove();
  }
}
