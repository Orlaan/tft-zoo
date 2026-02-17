import { getItemDefinition, type ItemId } from '../data/items.js';
import {
  getItemIconSource,
  resolveItemIconSource,
} from '../data/itemVisuals.js';

export class EquippedItemTooltip {
  private container: HTMLDivElement;
  private visibleItemId: ItemId | null = null;
  private renderToken = 0;

  constructor() {
    this.container = document.createElement('div');
    this.container.id = 'equipped-item-tooltip';
    this.container.style.cssText = `
      position: fixed;
      left: 0;
      top: 0;
      display: none;
      min-width: 210px;
      max-width: 280px;
      padding: 8px 10px;
      background: rgba(8, 12, 20, 0.95);
      border: 1px solid rgba(183, 199, 232, 0.45);
      border-radius: 8px;
      box-shadow: 0 10px 20px rgba(0, 0, 0, 0.4);
      color: #eef3ff;
      font-family: 'Segoe UI', Arial, sans-serif;
      font-size: 11px;
      line-height: 1.3;
      z-index: 70;
      pointer-events: none;
      user-select: none;
    `;

    document.body.appendChild(this.container);
  }

  show(itemId: ItemId, clientX: number, clientY: number): void {
    if (this.visibleItemId === itemId && this.container.style.display !== 'none') {
      this.positionTooltip(clientX, clientY);
      return;
    }

    const definition = getItemDefinition(itemId);
    if (!definition) {
      this.hide();
      return;
    }

    const stats = this.formatItemStats(itemId);
    const tierLabel = definition.tier === 'completed' ? 'Completed Item' : 'Component';
    const recipeText =
      definition.recipe
        ?.map((componentId) => getItemDefinition(componentId)?.name ?? componentId)
        .join(' + ') ?? null;

    const token = ++this.renderToken;
    this.visibleItemId = itemId;
    this.container.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;">
        <img src="${getItemIconSource(itemId)}" alt="${definition.name}" style="width:20px;height:20px;object-fit:contain;border-radius:4px;" />
        <strong style="font-size:12px;color:#ffffff;">${definition.name}</strong>
      </div>
      <div style="margin-top:2px;color:#b8c7e3;">${tierLabel}</div>
      <div style="margin-top:6px;color:#e4ecff;">${definition.description}</div>
      <div style="margin-top:6px;color:#d2ddf7;">${stats}</div>
      ${recipeText ? `<div style="margin-top:6px;color:#9cb0d2;">Recipe: ${recipeText}</div>` : ''}
    `;

    const icon = this.container.querySelector('img');
    if (icon) {
      void resolveItemIconSource(itemId).then((source) => {
        if (this.renderToken !== token || !icon.isConnected) {
          return;
        }
        icon.src = source;
      });
    }

    this.container.style.display = 'block';
    this.positionTooltip(clientX, clientY);
  }

  hide(): void {
    this.visibleItemId = null;
    this.container.style.display = 'none';
  }

  dispose(): void {
    this.hide();
    this.container.remove();
  }

  private positionTooltip(clientX: number, clientY: number): void {
    const margin = 10;
    const offset = 14;
    const bounds = this.container.getBoundingClientRect();

    let left = clientX + offset;
    let top = clientY + offset;

    if (left + bounds.width + margin > window.innerWidth) {
      left = clientX - bounds.width - offset;
    }
    if (left < margin) {
      left = margin;
    }

    if (top + bounds.height + margin > window.innerHeight) {
      top = window.innerHeight - bounds.height - margin;
    }
    if (top < margin) {
      top = margin;
    }

    this.container.style.left = `${Math.round(left)}px`;
    this.container.style.top = `${Math.round(top)}px`;
  }

  private formatItemStats(itemId: ItemId): string {
    const definition = getItemDefinition(itemId);
    if (!definition) return '';

    const parts: string[] = [];
    const { hp, attack, attackSpeed, range, mana, armor, magicResist } =
      definition.stats;

    if (hp) parts.push(`+${hp} HP`);
    if (attack) parts.push(`+${attack} ATK`);
    if (attackSpeed) parts.push(`+${attackSpeed.toFixed(2)} AS`);
    if (range) parts.push(`+${range} Range`);
    if (mana) parts.push(`+${mana} Mana`);
    if (armor) parts.push(`+${armor} Armor`);
    if (magicResist) parts.push(`+${magicResist} MR`);

    return parts.length > 0 ? parts.join(', ') : 'No direct stat bonuses.';
  }
}
