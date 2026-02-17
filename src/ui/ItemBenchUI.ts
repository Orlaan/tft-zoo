import { ITEM_SYSTEM } from '../data/constants.js';
import {
  getItemDefinition,
  type ItemComponentId,
  type ItemId,
} from '../data/items.js';
import {
  getItemIconSource,
  resolveItemIconSource,
} from '../data/itemVisuals.js';
import { boardStore } from '../state/BoardState.js';
import { benchStore } from '../state/BenchState.js';
import { itemStore } from '../state/ItemState.js';
import type { ItemSystem } from '../systems/ItemSystem.js';

const TIER_BORDER: Record<'component' | 'completed', string> = {
  component: '#7f8fa6',
  completed: '#f7c76b',
};

const ITEM_DRAG_START_DISTANCE = 8;

interface SlotDragState {
  pointerId: number;
  slotIndex: number;
  startX: number;
  startY: number;
  dragging: boolean;
  ghost: HTMLDivElement | null;
}

export interface ItemBenchUIOptions {
  resolveUnitIdAtPoint?: (clientX: number, clientY: number) => string | null;
}

export class ItemBenchUI {
  private container: HTMLDivElement;
  private slotsGrid: HTMLDivElement;
  private statusText: HTMLDivElement;
  private tooltip: HTMLDivElement;
  private unitSelect: HTMLSelectElement;
  private combineButton: HTMLButtonElement;
  private equipButton: HTMLButtonElement;
  private itemSystem: ItemSystem;
  private selectedSlots: number[] = [];
  private selectedUnitId: string | null = null;
  private slotDragState: SlotDragState | null = null;
  private resolveUnitIdAtPoint: ((clientX: number, clientY: number) => string | null) | null;
  private unsubscribeItem: () => void;
  private unsubscribeBoard: () => void;
  private unsubscribeBench: () => void;

  constructor(itemSystem: ItemSystem, options: ItemBenchUIOptions = {}) {
    this.itemSystem = itemSystem;
    this.resolveUnitIdAtPoint = options.resolveUnitIdAtPoint ?? null;

    this.container = document.createElement('div');
    this.container.id = 'item-bench-panel';
    this.container.style.cssText = `
      position: fixed;
      right: 12px;
      bottom: 12px;
      width: 300px;
      background: rgba(10, 16, 24, 0.92);
      border: 1px solid rgba(255, 255, 255, 0.16);
      border-radius: 10px;
      color: #e7edf9;
      font-family: 'Segoe UI', Arial, sans-serif;
      z-index: 30;
      pointer-events: auto;
      user-select: none;
      padding: 10px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    `;

    const title = document.createElement('div');
    title.textContent = 'Items';
    title.style.cssText = `
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: #b6c2da;
    `;
    this.container.appendChild(title);

    this.slotsGrid = document.createElement('div');
    this.slotsGrid.style.cssText = `
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      gap: 4px;
    `;
    this.container.appendChild(this.slotsGrid);

    const actions = document.createElement('div');
    actions.style.cssText = `
      display: flex;
      gap: 6px;
      align-items: center;
    `;

    this.combineButton = document.createElement('button');
    this.combineButton.textContent = 'Combine';
    this.combineButton.style.cssText = this.smallButtonCss('#6b6f3d');
    this.combineButton.addEventListener('click', (event) => {
      event.stopPropagation();
      this.combineSelected();
    });
    actions.appendChild(this.combineButton);

    this.unitSelect = document.createElement('select');
    this.unitSelect.style.cssText = `
      flex: 1;
      background: rgba(255, 255, 255, 0.08);
      color: #e8eefb;
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 6px;
      font-size: 11px;
      padding: 5px;
    `;
    this.unitSelect.addEventListener('change', () => {
      this.selectedUnitId = this.unitSelect.value || null;
      this.renderControls();
    });
    actions.appendChild(this.unitSelect);

    this.equipButton = document.createElement('button');
    this.equipButton.textContent = 'Equip';
    this.equipButton.style.cssText = this.smallButtonCss('#3f8840');
    this.equipButton.addEventListener('click', (event) => {
      event.stopPropagation();
      this.equipSelected();
    });
    actions.appendChild(this.equipButton);

    this.container.appendChild(actions);

    this.statusText = document.createElement('div');
    this.statusText.style.cssText = `
      font-size: 11px;
      color: #9dafc9;
      min-height: 14px;
    `;
    this.statusText.textContent =
      'Items come from selection phases. Drag item to a unit to equip or onto another component to combine.';
    this.container.appendChild(this.statusText);

    this.tooltip = document.createElement('div');
    this.tooltip.id = 'item-tooltip';
    this.tooltip.style.cssText = `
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

    this.container.addEventListener('pointerdown', (event) =>
      event.stopPropagation(),
    );
    this.container.addEventListener('pointermove', (event) =>
      event.stopPropagation(),
    );
    this.container.addEventListener('pointerup', (event) =>
      event.stopPropagation(),
    );

    document.body.appendChild(this.container);
    document.body.appendChild(this.tooltip);

    this.unsubscribeItem = itemStore.subscribe(() => this.render());
    this.unsubscribeBoard = boardStore.subscribe(() => this.renderControls());
    this.unsubscribeBench = benchStore.subscribe(() => this.renderControls());

    this.render();
  }

  dispose(): void {
    this.hideItemTooltip();
    this.clearDragGhost();
    this.unsubscribeItem();
    this.unsubscribeBoard();
    this.unsubscribeBench();
    this.container.remove();
    this.tooltip.remove();
  }

  private render(): void {
    this.renderSlots();
    this.renderControls();
  }

  private renderSlots(): void {
    this.slotsGrid.innerHTML = '';
    const slots = itemStore.getState().slots;

    for (let i = 0; i < ITEM_SYSTEM.BENCH_SIZE; i++) {
      const entry = slots[i];
      const slot = document.createElement('button');
      slot.type = 'button';
      slot.dataset.itemSlot = `${i}`;
      slot.style.cssText = `
        width: 52px;
        height: 52px;
        border-radius: 6px;
        border: 1px dashed rgba(255, 255, 255, 0.2);
        background: rgba(255, 255, 255, 0.03);
        color: #9eabc4;
        font-size: 10px;
        line-height: 1;
        padding: 2px;
        cursor: ${entry ? 'pointer' : 'default'};
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;
      `;
      slot.textContent = '-';

      if (entry) {
        const definition = getItemDefinition(entry.itemId);
        slot.title = definition?.name ?? entry.itemId;
        slot.style.border = `2px solid ${TIER_BORDER[entry.tier]}`;
        slot.style.background =
          entry.tier === 'completed'
            ? 'rgba(255, 215, 120, 0.12)'
            : 'rgba(140, 160, 180, 0.12)';
        slot.style.color = '#f2f6ff';
        slot.textContent = '';
        slot.appendChild(this.createItemIcon(entry.itemId));

        const label = document.createElement('div');
        label.textContent =
          definition?.shortLabel ?? entry.itemId.slice(0, 2).toUpperCase();
        label.style.cssText = `
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.4px;
          line-height: 1;
        `;
        slot.appendChild(label);

        slot.addEventListener('pointerenter', (event) => {
          this.showItemTooltip(entry.itemId, event.clientX, event.clientY);
        });
        slot.addEventListener('pointermove', (event) => {
          this.moveItemTooltip(event.clientX, event.clientY);
        });
        slot.addEventListener('pointerleave', () => {
          this.hideItemTooltip();
        });
      }

      if (this.selectedSlots.includes(i)) {
        slot.style.outline = '2px solid #8be9fd';
      }

      if (entry) {
        slot.addEventListener('pointerdown', (event) => {
          event.stopPropagation();
          if (event.button !== 0) return;
          this.beginSlotInteraction(slot, i, event);
        });
      }

      this.slotsGrid.appendChild(slot);
    }
  }

  private beginSlotInteraction(
    slot: HTMLButtonElement,
    slotIndex: number,
    event: PointerEvent,
  ): void {
    if (this.slotDragState) {
      return;
    }
    this.hideItemTooltip();

    this.slotDragState = {
      pointerId: event.pointerId,
      slotIndex,
      startX: event.clientX,
      startY: event.clientY,
      dragging: false,
      ghost: null,
    };

    try {
      slot.setPointerCapture(event.pointerId);
    } catch {
      // Pointer capture may fail in rare browser edge cases.
    }

    const onPointerMove = (moveEvent: PointerEvent): void => {
      if (moveEvent.pointerId !== event.pointerId) return;
      if (!this.slotDragState || this.slotDragState.pointerId !== moveEvent.pointerId) {
        return;
      }

      const dx = moveEvent.clientX - this.slotDragState.startX;
      const dy = moveEvent.clientY - this.slotDragState.startY;
      const distance = Math.hypot(dx, dy);

      if (!this.slotDragState.dragging && distance >= ITEM_DRAG_START_DISTANCE) {
        this.slotDragState.dragging = true;
        this.slotDragState.ghost = this.createDragGhost(slotIndex);
      }

      if (this.slotDragState.dragging && this.slotDragState.ghost) {
        this.updateDragGhostPosition(
          this.slotDragState.ghost,
          moveEvent.clientX,
          moveEvent.clientY,
        );
      }
    };

    const finishPointer = (upEvent: PointerEvent): void => {
      if (upEvent.pointerId !== event.pointerId) return;

      slot.removeEventListener('pointermove', onPointerMove);
      slot.removeEventListener('pointerup', finishPointer);
      slot.removeEventListener('pointercancel', finishPointer);

      if (
        slot.hasPointerCapture(event.pointerId)
      ) {
        slot.releasePointerCapture(event.pointerId);
      }

      const currentDrag = this.slotDragState;
      this.slotDragState = null;

      if (!currentDrag) return;
      if (currentDrag.dragging) {
        this.handleItemDrop(currentDrag.slotIndex, upEvent.clientX, upEvent.clientY);
      } else {
        this.toggleSlotSelection(currentDrag.slotIndex);
      }

      if (currentDrag.ghost) {
        currentDrag.ghost.remove();
      }
    };

    slot.addEventListener('pointermove', onPointerMove);
    slot.addEventListener('pointerup', finishPointer);
    slot.addEventListener('pointercancel', finishPointer);
  }

  private handleItemDrop(
    fromSlotIndex: number,
    clientX: number,
    clientY: number,
  ): void {
    const slots = itemStore.getState().slots;
    const draggedEntry = slots[fromSlotIndex];
    if (!draggedEntry) {
      this.statusText.textContent = 'Dragged item is no longer available.';
      this.render();
      return;
    }

    const targetSlotIndex = this.findItemSlotAtPoint(clientX, clientY);
    if (
      targetSlotIndex !== null &&
      targetSlotIndex !== fromSlotIndex &&
      this.tryCombineByDragDrop(fromSlotIndex, targetSlotIndex)
    ) {
      this.render();
      return;
    }

    const targetUnitId =
      this.resolveUnitIdAtPoint?.(clientX, clientY) ?? null;
    if (targetUnitId) {
      this.tryEquipByDragDrop(fromSlotIndex, targetUnitId);
      this.render();
      return;
    }

    this.statusText.textContent =
      'Drop on a unit to equip, or onto another component to combine.';
    this.render();
  }

  private tryCombineByDragDrop(
    fromSlotIndex: number,
    targetSlotIndex: number,
  ): boolean {
    const slots = itemStore.getState().slots;
    const first = slots[fromSlotIndex];
    const second = slots[targetSlotIndex];
    if (!first || !second) return false;

    if (
      !this.isComponent(first.itemId) ||
      !this.isComponent(second.itemId)
    ) {
      this.statusText.textContent = 'Only components can be combined.';
      return false;
    }

    const result = this.itemSystem.combineSlots(fromSlotIndex, targetSlotIndex);
    if (!result) {
      this.statusText.textContent = 'No valid recipe for selected components.';
      return false;
    }

    const definition = getItemDefinition(result);
    this.selectedSlots = [];
    this.statusText.textContent = `Combined into ${definition?.name ?? result}.`;
    return true;
  }

  private tryEquipByDragDrop(slotIndex: number, unitId: string): boolean {
    const entry = itemStore.getState().slots[slotIndex];
    if (!entry) {
      this.statusText.textContent = 'Selected slot is empty.';
      return false;
    }

    const equipped = this.itemSystem.equipFromSlot(slotIndex, unitId);
    if (!equipped) {
      this.statusText.textContent = 'Equip failed: unit may be full (3/3 items).';
      return false;
    }

    const definition = getItemDefinition(entry.itemId);
    this.selectedSlots = [];
    this.selectedUnitId = unitId;
    this.statusText.textContent = `Equipped ${definition?.name ?? entry.itemId}.`;
    return true;
  }

  private isComponent(itemId: ItemId): itemId is ItemComponentId {
    return getItemDefinition(itemId)?.tier === 'component';
  }

  private findItemSlotAtPoint(clientX: number, clientY: number): number | null {
    const elements = document.elementsFromPoint(clientX, clientY);
    for (const element of elements) {
      if (!(element instanceof HTMLElement)) continue;
      const slotElement = element.closest<HTMLElement>('[data-item-slot]');
      if (!slotElement) continue;
      const indexText = slotElement.dataset.itemSlot;
      if (!indexText) continue;
      const index = Number.parseInt(indexText, 10);
      if (!Number.isNaN(index)) {
        return index;
      }
    }
    return null;
  }

  private createDragGhost(slotIndex: number): HTMLDivElement | null {
    const entry = itemStore.getState().slots[slotIndex];
    if (!entry) return null;

    const definition = getItemDefinition(entry.itemId);
    const ghost = document.createElement('div');
    ghost.style.cssText = `
      position: fixed;
      left: 0;
      top: 0;
      width: 44px;
      height: 44px;
      border-radius: 8px;
      border: 2px solid ${TIER_BORDER[entry.tier]};
      background: rgba(14, 20, 34, 0.9);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 1px;
      pointer-events: none;
      z-index: 80;
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.45);
      transform: translate(-50%, -50%);
    `;
    ghost.appendChild(this.createItemIcon(entry.itemId));

    const label = document.createElement('div');
    label.style.cssText = `
      color: #f4f7ff;
      font-size: 9px;
      font-weight: 700;
      letter-spacing: 0.3px;
      line-height: 1;
    `;
    label.textContent = definition?.shortLabel ?? entry.itemId.slice(0, 2).toUpperCase();
    ghost.appendChild(label);

    document.body.appendChild(ghost);
    return ghost;
  }

  private updateDragGhostPosition(
    ghost: HTMLDivElement,
    clientX: number,
    clientY: number,
  ): void {
    ghost.style.left = `${clientX}px`;
    ghost.style.top = `${clientY}px`;
  }

  private clearDragGhost(): void {
    this.hideItemTooltip();
    if (this.slotDragState?.ghost) {
      this.slotDragState.ghost.remove();
    }
    this.slotDragState = null;
  }

  private showItemTooltip(itemId: ItemId, clientX: number, clientY: number): void {
    const definition = getItemDefinition(itemId);
    if (!definition) return;

    const stats = this.formatItemStats(itemId);
    const tierLabel = definition.tier === 'completed' ? 'Completed Item' : 'Component';
    const recipeText =
      definition.recipe
        ?.map((componentId) => getItemDefinition(componentId)?.name ?? componentId)
        .join(' + ') ?? null;

    this.tooltip.innerHTML = `
      <div style="display:flex;align-items:center;gap:8px;">
        <img src="${getItemIconSource(itemId)}" alt="${definition.name}" style="width:20px;height:20px;object-fit:contain;border-radius:4px;" />
        <strong style="font-size:12px;color:#ffffff;">${definition.name}</strong>
      </div>
      <div style="margin-top:2px;color:#b8c7e3;">${tierLabel}</div>
      <div style="margin-top:6px;color:#e4ecff;">${definition.description}</div>
      <div style="margin-top:6px;color:#d2ddf7;">${stats}</div>
      ${recipeText ? `<div style="margin-top:6px;color:#9cb0d2;">Recipe: ${recipeText}</div>` : ''}
    `;

    this.tooltip.style.display = 'block';
    this.positionTooltip(clientX, clientY);
  }

  private moveItemTooltip(clientX: number, clientY: number): void {
    if (this.tooltip.style.display === 'none') return;
    this.positionTooltip(clientX, clientY);
  }

  private hideItemTooltip(): void {
    this.tooltip.style.display = 'none';
  }

  private positionTooltip(clientX: number, clientY: number): void {
    const margin = 10;
    const offset = 14;
    const bounds = this.tooltip.getBoundingClientRect();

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

    this.tooltip.style.left = `${Math.round(left)}px`;
    this.tooltip.style.top = `${Math.round(top)}px`;
  }

  private formatItemStats(itemId: ItemId): string {
    const definition = getItemDefinition(itemId);
    if (!definition) return '';

    const parts: string[] = [];
    const { hp, attack, attackSpeed, range, mana } = definition.stats;

    if (hp) parts.push(`+${hp} HP`);
    if (attack) parts.push(`+${attack} ATK`);
    if (attackSpeed) parts.push(`+${attackSpeed.toFixed(2)} AS`);
    if (range) parts.push(`+${range} Range`);
    if (mana) parts.push(`+${mana} Mana`);

    return parts.length > 0 ? parts.join(', ') : 'No direct stat bonuses.';
  }

  private createItemIcon(itemId: ItemId): HTMLImageElement {
    const icon = document.createElement('img');
    icon.alt = getItemDefinition(itemId)?.name ?? itemId;
    icon.style.cssText = `
      width: 24px;
      height: 24px;
      object-fit: contain;
      image-rendering: pixelated;
      border-radius: 5px;
      pointer-events: none;
      filter: drop-shadow(0 1px 1px rgba(0, 0, 0, 0.55));
    `;

    icon.src = getItemIconSource(itemId);
    void resolveItemIconSource(itemId).then((source) => {
      if (icon.isConnected) {
        icon.src = source;
      }
    });
    return icon;
  }

  private renderControls(): void {
    const targets = this.itemSystem.getUnitTargets();
    if (this.selectedUnitId && !targets.some((target) => target.unitId === this.selectedUnitId)) {
      this.selectedUnitId = null;
    }
    if (!this.selectedUnitId && targets.length > 0) {
      this.selectedUnitId = targets[0]!.unitId;
    }

    this.unitSelect.innerHTML = '';
    if (targets.length === 0) {
      const option = document.createElement('option');
      option.value = '';
      option.textContent = 'No units available';
      this.unitSelect.appendChild(option);
      this.unitSelect.disabled = true;
    } else {
      this.unitSelect.disabled = false;
      for (const target of targets) {
        const option = document.createElement('option');
        option.value = target.unitId;
        option.selected = target.unitId === this.selectedUnitId;
        option.textContent = `${target.label} [${target.location}] ${target.itemCount}/${target.maxItems}`;
        this.unitSelect.appendChild(option);
      }
    }

    const slots = itemStore.getState().slots;
    const selectedEntries = this.selectedSlots
      .map((index) => ({ index, entry: slots[index] }))
      .filter((entry): entry is { index: number; entry: NonNullable<typeof slots[number]> } => Boolean(entry.entry));

    const canCombine =
      selectedEntries.length === 2 &&
      selectedEntries.every(
        (selected) =>
          getItemDefinition(selected.entry.itemId)?.tier === 'component',
      );
    this.combineButton.disabled = !canCombine;
    this.combineButton.style.opacity = canCombine ? '1' : '0.45';
    this.combineButton.style.cursor = canCombine ? 'pointer' : 'not-allowed';

    const selectedTarget = targets.find(
      (target) => target.unitId === this.selectedUnitId,
    );
    const canEquip =
      selectedEntries.length === 1 &&
      !!selectedTarget &&
      selectedTarget.itemCount < selectedTarget.maxItems;
    this.equipButton.disabled = !canEquip;
    this.equipButton.style.opacity = canEquip ? '1' : '0.45';
    this.equipButton.style.cursor = canEquip ? 'pointer' : 'not-allowed';
  }

  private toggleSlotSelection(index: number): void {
    const existing = this.selectedSlots.indexOf(index);
    if (existing >= 0) {
      this.selectedSlots.splice(existing, 1);
      this.render();
      return;
    }

    if (this.selectedSlots.length >= 2) {
      this.selectedSlots = [index];
    } else {
      this.selectedSlots.push(index);
    }
    this.render();
  }

  private combineSelected(): void {
    if (this.selectedSlots.length !== 2) {
      this.statusText.textContent = 'Pick exactly 2 component slots.';
      return;
    }
    const [a, b] = this.selectedSlots;
    if (a === undefined || b === undefined) return;
    const result = this.itemSystem.combineSlots(a, b);
    if (!result) {
      this.statusText.textContent = 'No valid recipe for selected components.';
      return;
    }

    const definition = getItemDefinition(result);
    this.statusText.textContent = `Combined into ${definition?.name ?? result}.`;
    this.selectedSlots = [];
    this.render();
  }

  private equipSelected(): void {
    if (this.selectedSlots.length !== 1) {
      this.statusText.textContent = 'Pick exactly 1 item slot to equip.';
      return;
    }
    if (!this.selectedUnitId) {
      this.statusText.textContent = 'Select a target unit first.';
      return;
    }

    const slotIndex = this.selectedSlots[0];
    if (slotIndex === undefined) return;
    const slotEntry = itemStore.getState().slots[slotIndex];
    if (!slotEntry) {
      this.statusText.textContent = 'Selected slot is empty.';
      return;
    }

    const equipped = this.itemSystem.equipFromSlot(slotIndex, this.selectedUnitId);
    if (!equipped) {
      this.statusText.textContent = 'Equip failed: unit may be full (3/3 items).';
      return;
    }

    const definition = getItemDefinition(slotEntry.itemId);
    this.statusText.textContent = `Equipped ${definition?.name ?? slotEntry.itemId}.`;
    this.selectedSlots = [];
    this.render();
  }

  private smallButtonCss(background: string): string {
    return `
      border: 1px solid rgba(255, 255, 255, 0.2);
      border-radius: 6px;
      background: ${background};
      color: #f5f8ff;
      font-size: 10px;
      padding: 4px 6px;
      cursor: pointer;
    `;
  }
}
