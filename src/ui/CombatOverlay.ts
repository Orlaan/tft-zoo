import { getDefinition } from '../systems/UnitFactory.js';
import { eventBus } from '../core/EventBus.js';
import type { CombatDamageEntry, CombatResolveResult } from '../types/combat.js';

interface CombatOverlayOptions {
  onStartCombat: () => void;
  onSpeedChange: (speed: number) => void;
  getStage: () => number;
}

/**
 * Right-side combat UI:
 * - start combat trigger
 * - playback speed controls
 * - result summary and damage recap
 */
export class CombatOverlay {
  private container: HTMLDivElement;
  private stageText: HTMLDivElement;
  private statusText: HTMLDivElement;
  private startButton: HTMLButtonElement;
  private speedButtons = new Map<number, HTMLButtonElement>();
  private recapContent: HTMLDivElement;
  private options: CombatOverlayOptions;

  constructor(options: CombatOverlayOptions) {
    this.options = options;

    this.container = document.createElement('div');
    this.container.id = 'combat-overlay';
    this.container.style.cssText = `
      position: fixed;
      top: 12px;
      right: 12px;
      width: 280px;
      max-height: calc(100vh - 24px);
      overflow: hidden;
      background: rgba(10, 14, 22, 0.9);
      border: 1px solid rgba(255, 255, 255, 0.15);
      border-radius: 10px;
      color: #e6ebf4;
      font-family: 'Segoe UI', Arial, sans-serif;
      z-index: 30;
      pointer-events: auto;
      user-select: none;
      display: flex;
      flex-direction: column;
    `;

    const header = document.createElement('div');
    header.style.cssText = `
      padding: 10px 12px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.12);
      background: rgba(255, 255, 255, 0.04);
    `;

    const title = document.createElement('div');
    title.textContent = 'Combat';
    title.style.cssText = `
      font-size: 13px;
      text-transform: uppercase;
      letter-spacing: 1px;
      font-weight: 700;
      color: #b8c3d8;
    `;
    header.appendChild(title);

    this.stageText = document.createElement('div');
    this.stageText.style.cssText = `
      margin-top: 4px;
      font-size: 12px;
      color: #8be9fd;
      font-weight: 600;
    `;
    header.appendChild(this.stageText);

    this.statusText = document.createElement('div');
    this.statusText.style.cssText = `
      margin-top: 4px;
      font-size: 12px;
      color: #c9d2e4;
    `;
    header.appendChild(this.statusText);

    this.container.appendChild(header);

    const controls = document.createElement('div');
    controls.style.cssText = `
      padding: 10px 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    `;

    this.startButton = document.createElement('button');
    this.startButton.textContent = 'Start Combat';
    this.startButton.style.cssText = `
      border: 1px solid #3f88ff;
      background: #255fbd;
      color: #fff;
      border-radius: 6px;
      padding: 8px 10px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
    `;
    this.startButton.addEventListener('click', (event) => {
      event.stopPropagation();
      this.options.onStartCombat();
    });
    controls.appendChild(this.startButton);

    const speedRow = document.createElement('div');
    speedRow.style.cssText = `
      display: flex;
      align-items: center;
      gap: 6px;
    `;

    const speedLabel = document.createElement('span');
    speedLabel.textContent = 'Speed';
    speedLabel.style.cssText = `
      font-size: 11px;
      color: #9eabc3;
      min-width: 40px;
    `;
    speedRow.appendChild(speedLabel);

    for (const speed of [1, 2, 3]) {
      const button = document.createElement('button');
      button.textContent = `${speed}x`;
      button.style.cssText = `
        border: 1px solid rgba(255, 255, 255, 0.2);
        background: rgba(255, 255, 255, 0.08);
        color: #dbe4f6;
        border-radius: 5px;
        padding: 4px 8px;
        cursor: pointer;
        font-size: 11px;
      `;
      button.addEventListener('click', (event) => {
        event.stopPropagation();
        this.setActiveSpeed(speed);
        this.options.onSpeedChange(speed);
      });
      this.speedButtons.set(speed, button);
      speedRow.appendChild(button);
    }

    controls.appendChild(speedRow);
    this.container.appendChild(controls);

    const recapHeader = document.createElement('div');
    recapHeader.textContent = 'Damage Recap';
    recapHeader.style.cssText = `
      padding: 8px 12px 6px;
      font-size: 11px;
      color: #9eabc3;
      text-transform: uppercase;
      letter-spacing: 0.7px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
    `;
    this.container.appendChild(recapHeader);

    this.recapContent = document.createElement('div');
    this.recapContent.style.cssText = `
      overflow-y: auto;
      min-height: 120px;
      max-height: 300px;
      padding: 6px 8px 8px;
    `;
    this.container.appendChild(this.recapContent);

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
    this.setActiveSpeed(1);
    this.renderIdle();

    eventBus.on('COMBAT_STARTED', ({ stage, unitCount }) => {
      this.stageText.textContent = `Stage ${stage}`;
      this.statusText.textContent = `Combat in progress (${unitCount} units)`;
      this.startButton.disabled = true;
      this.startButton.style.opacity = '0.55';
      this.startButton.style.cursor = 'not-allowed';
      this.startButton.textContent = 'Combat Running...';
      this.clearRecap();
    });

    eventBus.on('COMBAT_ENDED', ({ result, remainingHp, nextStage }) => {
      this.stageText.textContent = `Stage ${nextStage}`;
      this.startButton.disabled = false;
      this.startButton.style.opacity = '1';
      this.startButton.style.cursor = 'pointer';
      this.startButton.textContent = 'Start Combat';

      const outcomeText =
        result.winner === 'player'
          ? 'Win'
          : result.winner === 'enemy'
            ? `Loss (${result.hpDamage.player} HP)`
            : 'Draw';
      this.statusText.textContent = `${outcomeText} | HP ${remainingHp}`;

      this.renderRecap(result);
    });

    eventBus.on('PLAYER_ELIMINATED', () => {
      this.statusText.textContent = 'Eliminated';
      this.startButton.disabled = true;
      this.startButton.style.opacity = '0.45';
      this.startButton.style.cursor = 'not-allowed';
      this.startButton.textContent = 'Eliminated';
    });
  }

  dispose(): void {
    this.container.remove();
  }

  private renderIdle(): void {
    this.stageText.textContent = `Stage ${this.options.getStage()}`;
    this.statusText.textContent = 'Ready';
    this.clearRecap();
  }

  private clearRecap(): void {
    this.recapContent.innerHTML = '';
    const empty = document.createElement('div');
    empty.textContent = 'No combat yet';
    empty.style.cssText = `
      padding: 8px 6px;
      color: #8390a7;
      font-size: 12px;
    `;
    this.recapContent.appendChild(empty);
  }

  private renderRecap(result: CombatResolveResult): void {
    this.recapContent.innerHTML = '';

    const rows = [...result.recap]
      .filter((entry) => entry.totalDamage > 0)
      .sort((a, b) => b.totalDamage - a.totalDamage || a.unitId.localeCompare(b.unitId))
      .slice(0, 10);

    if (rows.length === 0) {
      const empty = document.createElement('div');
      empty.textContent = 'No damage recorded';
      empty.style.cssText = `
        padding: 8px 6px;
        color: #8390a7;
        font-size: 12px;
      `;
      this.recapContent.appendChild(empty);
      return;
    }

    for (const rowData of rows) {
      this.recapContent.appendChild(this.createRecapRow(rowData));
    }
  }

  private createRecapRow(entry: CombatDamageEntry): HTMLDivElement {
    const row = document.createElement('div');
    row.style.cssText = `
      display: grid;
      grid-template-columns: 1fr auto;
      align-items: center;
      gap: 8px;
      padding: 5px 6px;
      border-bottom: 1px solid rgba(255, 255, 255, 0.06);
      font-size: 11px;
    `;

    const left = document.createElement('div');
    left.style.cssText = `
      min-width: 0;
    `;

    const name = document.createElement('div');
    const definition = getDefinition(entry.defId);
    name.textContent = `${definition.name} (${entry.team})`;
    name.style.cssText = `
      color: #dfe7f7;
      font-weight: 600;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    `;
    left.appendChild(name);

    const detail = document.createElement('div');
    detail.textContent = `ATK ${entry.attackDamage}  ABI ${entry.abilityDamage}  K ${entry.kills}`;
    detail.style.cssText = `
      color: #94a1bb;
      margin-top: 2px;
      white-space: nowrap;
    `;
    left.appendChild(detail);

    row.appendChild(left);

    const total = document.createElement('div');
    total.textContent = `${entry.totalDamage}`;
    total.style.cssText = `
      color: #ffd27a;
      font-weight: 700;
      font-size: 12px;
    `;
    row.appendChild(total);

    return row;
  }

  private setActiveSpeed(speed: number): void {
    for (const [value, button] of this.speedButtons.entries()) {
      if (value === speed) {
        button.style.background = '#3f88ff';
        button.style.borderColor = '#74a9ff';
        button.style.color = '#fff';
      } else {
        button.style.background = 'rgba(255, 255, 255, 0.08)';
        button.style.borderColor = 'rgba(255, 255, 255, 0.2)';
        button.style.color = '#dbe4f6';
      }
    }
  }
}
