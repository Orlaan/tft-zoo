import { playerStore } from '../state/PlayerState.js';
import { XP_TABLE } from '../data/constants.js';

/**
 * PlayerHUD renders a DOM overlay at the top of the screen showing
 * gold, level, and XP progress bar. Subscribes to playerStore for
 * real-time updates.
 */
export class PlayerHUD {
  private container: HTMLDivElement;
  private goldDisplay: HTMLSpanElement;
  private hpDisplay: HTMLSpanElement;
  private levelDisplay: HTMLSpanElement;
  private xpBarFill: HTMLDivElement;
  private xpText: HTMLSpanElement;
  private unsubscribe: () => void;

  constructor() {
    // Build DOM structure
    this.container = document.createElement('div');
    this.container.id = 'player-hud';
    this.container.style.cssText = `
      position: fixed;
      top: 12px;
      left: 50%;
      transform: translateX(-50%);
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 8px 20px;
      background: rgba(0, 0, 0, 0.8);
      border-radius: 8px;
      z-index: 10;
      font-family: 'Segoe UI', Arial, sans-serif;
      color: #fff;
      font-size: 14px;
      pointer-events: auto;
      user-select: none;
    `;

    // Gold display
    this.goldDisplay = document.createElement('span');
    this.goldDisplay.style.cssText = `
      color: #ffd700;
      font-weight: bold;
      font-size: 16px;
      min-width: 60px;
    `;
    this.container.appendChild(this.goldDisplay);

    // HP display
    this.hpDisplay = document.createElement('span');
    this.hpDisplay.style.cssText = `
      color: #ff6b6b;
      font-weight: bold;
      min-width: 62px;
      text-align: center;
    `;
    this.container.appendChild(this.hpDisplay);

    // Level display
    this.levelDisplay = document.createElement('span');
    this.levelDisplay.style.cssText = `
      color: #8be9fd;
      font-weight: bold;
    `;
    this.container.appendChild(this.levelDisplay);

    // XP bar container
    const xpBarContainer = document.createElement('div');
    xpBarContainer.style.cssText = `
      width: 120px;
      height: 14px;
      background: #333;
      border-radius: 7px;
      overflow: hidden;
      position: relative;
      border: 1px solid #555;
    `;

    this.xpBarFill = document.createElement('div');
    this.xpBarFill.style.cssText = `
      height: 100%;
      background: linear-gradient(90deg, #50fa7b, #8be9fd);
      border-radius: 7px;
      transition: width 0.3s ease;
      width: 0%;
    `;
    xpBarContainer.appendChild(this.xpBarFill);

    this.xpText = document.createElement('span');
    this.xpText.style.cssText = `
      position: absolute;
      inset: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 10px;
      font-weight: bold;
      color: #fff;
      text-shadow: 0 0 2px #000;
    `;
    xpBarContainer.appendChild(this.xpText);

    this.container.appendChild(xpBarContainer);

    document.body.appendChild(this.container);

    // Stop click events from propagating to canvas
    this.container.addEventListener('pointerdown', (e) =>
      e.stopPropagation(),
    );

    // Subscribe to player state changes
    this.unsubscribe = playerStore.subscribe(() => this.render());

    // Initial render
    this.render();
  }

  private render(): void {
    const state = playerStore.getState();

    this.goldDisplay.textContent = `${state.gold}g`;
    this.hpDisplay.textContent = `HP ${state.hp}`;
    this.hpDisplay.style.color = state.hp <= 0 ? '#ff2f2f' : '#ff6b6b';
    this.levelDisplay.textContent = `Lv ${state.level}`;

    if (state.hp <= 0) {
      this.levelDisplay.textContent = 'Eliminated';
      this.levelDisplay.style.color = '#ff9e9e';
    } else {
      this.levelDisplay.style.color = '#8be9fd';
    }

    // Calculate XP bar progress
    const currentLevelXp = state.level >= 2 ? (XP_TABLE[state.level] ?? 0) : 0;
    const nextLevelXp =
      state.level < 9 ? (XP_TABLE[state.level + 1] ?? 100) : currentLevelXp;

    if (state.level >= 9) {
      // Max level
      this.xpBarFill.style.width = '100%';
      this.xpText.textContent = 'MAX';
    } else {
      const xpInLevel = state.xp - currentLevelXp;
      const xpNeeded = nextLevelXp - currentLevelXp;
      const percent = xpNeeded > 0 ? Math.min((xpInLevel / xpNeeded) * 100, 100) : 0;
      this.xpBarFill.style.width = `${percent}%`;
      this.xpText.textContent = `${state.xp}/${nextLevelXp}`;
    }
  }

  dispose(): void {
    this.unsubscribe();
    this.container.remove();
  }
}
