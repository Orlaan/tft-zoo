import {
  getItemDefinition,
  type ItemComponentId,
} from '../data/items.js';
import {
  getItemIconSource,
  resolveItemIconSource,
} from '../data/itemVisuals.js';

export type ItemPickCallback = (itemId: ItemComponentId) => void;

export class ItemSelectionUI {
  private container: HTMLDivElement;
  private subtitle: HTMLDivElement;
  private optionsRow: HTMLDivElement;
  private statusText: HTMLDivElement;
  private onPick: ItemPickCallback | null = null;

  constructor() {
    this.container = document.createElement('div');
    this.container.id = 'item-selection-panel';
    this.container.style.cssText = `
      position: fixed;
      top: 14px;
      left: 50%;
      transform: translateX(-50%);
      width: min(560px, calc(100vw - 24px));
      background: rgba(9, 14, 22, 0.94);
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 12px;
      box-shadow: 0 14px 30px rgba(0, 0, 0, 0.45);
      padding: 12px;
      display: none;
      flex-direction: column;
      gap: 10px;
      z-index: 42;
      pointer-events: auto;
      user-select: none;
      font-family: 'Segoe UI', Arial, sans-serif;
      color: #edf3ff;
    `;

    const title = document.createElement('div');
    title.textContent = 'Choose An Item';
    title.style.cssText = `
      font-size: 13px;
      font-weight: 800;
      letter-spacing: 0.6px;
      text-transform: uppercase;
      color: #dce8ff;
    `;
    this.container.appendChild(title);

    this.subtitle = document.createElement('div');
    this.subtitle.style.cssText = `
      font-size: 12px;
      color: #9fb2d4;
      min-height: 14px;
    `;
    this.container.appendChild(this.subtitle);

    this.optionsRow = document.createElement('div');
    this.optionsRow.style.cssText = `
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
    `;
    this.container.appendChild(this.optionsRow);

    this.statusText = document.createElement('div');
    this.statusText.style.cssText = `
      min-height: 16px;
      font-size: 11px;
      color: #a9bddf;
    `;
    this.container.appendChild(this.statusText);

    this.container.addEventListener('pointerdown', (event) => {
      event.stopPropagation();
    });
    this.container.addEventListener('pointermove', (event) => {
      event.stopPropagation();
    });
    this.container.addEventListener('pointerup', (event) => {
      event.stopPropagation();
    });
    this.container.addEventListener('contextmenu', (event) => {
      event.preventDefault();
    });

    document.body.appendChild(this.container);
  }

  showOffer(
    options: readonly ItemComponentId[],
    pendingSelections: number,
    onPick: ItemPickCallback,
  ): void {
    this.onPick = onPick;
    this.optionsRow.innerHTML = '';
    this.subtitle.textContent =
      pendingSelections > 1
        ? `Pick 1 item (${pendingSelections} picks remaining)`
        : 'Pick 1 item';
    this.statusText.textContent = '';

    for (const itemId of options) {
      const definition = getItemDefinition(itemId);
      const button = document.createElement('button');
      button.type = 'button';
      button.style.cssText = `
        border: 1px solid rgba(255, 255, 255, 0.22);
        border-radius: 8px;
        background: rgba(24, 34, 52, 0.92);
        color: #eef4ff;
        padding: 9px 8px;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
        cursor: pointer;
        transition: transform 0.08s, border-color 0.08s, background 0.08s;
      `;

      const icon = document.createElement('img');
      icon.alt = definition?.name ?? itemId;
      icon.src = getItemIconSource(itemId);
      icon.style.cssText = `
        width: 34px;
        height: 34px;
        object-fit: contain;
        border-radius: 7px;
        image-rendering: pixelated;
      `;
      void resolveItemIconSource(itemId).then((source) => {
        if (icon.isConnected) {
          icon.src = source;
        }
      });
      button.appendChild(icon);

      const name = document.createElement('div');
      name.textContent = definition?.name ?? itemId;
      name.style.cssText = `
        font-size: 11px;
        font-weight: 700;
        text-align: center;
      `;
      button.appendChild(name);

      const stats = document.createElement('div');
      stats.textContent = this.formatStatSummary(itemId);
      stats.style.cssText = `
        font-size: 10px;
        color: #abc0e5;
        text-align: center;
        min-height: 24px;
        line-height: 1.2;
      `;
      button.appendChild(stats);

      button.addEventListener('mouseenter', () => {
        button.style.transform = 'translateY(-2px)';
        button.style.borderColor = '#87aef4';
        button.style.background = 'rgba(32, 46, 70, 0.96)';
      });
      button.addEventListener('mouseleave', () => {
        button.style.transform = 'translateY(0)';
        button.style.borderColor = 'rgba(255, 255, 255, 0.22)';
        button.style.background = 'rgba(24, 34, 52, 0.92)';
      });
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        if (this.onPick) {
          this.onPick(itemId);
        }
      });

      this.optionsRow.appendChild(button);
    }

    this.container.style.display = 'flex';
  }

  setStatus(text: string, tone: 'info' | 'warn' = 'info'): void {
    this.statusText.textContent = text;
    this.statusText.style.color = tone === 'warn' ? '#ffc28b' : '#a9bddf';
  }

  hide(): void {
    this.onPick = null;
    this.container.style.display = 'none';
    this.optionsRow.innerHTML = '';
    this.statusText.textContent = '';
  }

  dispose(): void {
    this.container.remove();
  }

  private formatStatSummary(itemId: ItemComponentId): string {
    const definition = getItemDefinition(itemId);
    if (!definition) return '';

    const parts: string[] = [];
    const { attack, hp, attackSpeed, mana, range } = definition.stats;
    if (attack) parts.push(`+${attack} ATK`);
    if (hp) parts.push(`+${hp} HP`);
    if (attackSpeed) parts.push(`+${attackSpeed.toFixed(2)} AS`);
    if (mana) parts.push(`+${mana} Mana`);
    if (range) parts.push(`+${range} Range`);
    return parts.join(' / ');
  }
}
