import { TRAIT_DEFINITIONS } from '../data/traits.js';
import type { ActiveTrait } from '../types/index.js';

const TRAIT_COLOR: Record<string, string> = {
  savanna: '#DAA520',
  jungle: '#228B22',
  ocean: '#4682B4',
  arctic: '#B0C4DE',
  predator: '#DC143C',
  herbivore: '#32CD32',
  bird: '#87CEEB',
  reptile: '#8B4513',
};

const TIER_LABEL: Record<number, string> = {
  1: 'Bronze',
  2: 'Silver',
  3: 'Gold',
};

const TIER_COLOR: Record<number, string> = {
  1: '#CD7F32',
  2: '#C0C0C0',
  3: '#FFD700',
};

const TRAIT_BY_ID = new Map(TRAIT_DEFINITIONS.map((trait) => [trait.id, trait]));

function prettyStat(stat: string): string {
  switch (stat) {
    case 'attackSpeed':
      return 'Attack Speed';
    case 'damageReduction':
      return 'Damage Reduction';
    case 'hpRegen':
      return 'HP Regen';
    default:
      return stat.charAt(0).toUpperCase() + stat.slice(1);
  }
}

function bonusText(activeTrait: ActiveTrait): string {
  if (activeTrait.tier === 0 || activeTrait.bonuses.length === 0) {
    if (activeTrait.nextThreshold === null) {
      return 'No further thresholds';
    }
    const needed = Math.max(activeTrait.nextThreshold - activeTrait.count, 0);
    return `${needed} more needed`;
  }

  return activeTrait.bonuses
    .map((bonus) =>
      bonus.type === 'percent'
        ? `+${bonus.value}% ${prettyStat(bonus.stat)}`
        : `+${bonus.value} ${prettyStat(bonus.stat)}`,
    )
    .join(', ');
}

/**
 * Left-side trait panel showing current board synergies.
 */
export class TraitPanel {
  private container: HTMLDivElement;
  private content: HTMLDivElement;

  constructor() {
    this.container = document.createElement('div');
    this.container.id = 'trait-panel';
    this.container.style.cssText = `
      position: fixed;
      left: 0;
      top: 50%;
      transform: translateY(-50%);
      width: 270px;
      max-height: 70vh;
      overflow-y: auto;
      padding: 12px 10px 12px 0;
      background: rgba(12, 14, 20, 0.86);
      border-radius: 0 12px 12px 0;
      border-right: 1px solid rgba(255, 255, 255, 0.15);
      color: #f0f0f0;
      font-family: 'Segoe UI', Arial, sans-serif;
      pointer-events: none;
      z-index: 10;
      user-select: none;
    `;

    const title = document.createElement('div');
    title.textContent = 'Traits';
    title.style.cssText = `
      padding: 0 12px 8px;
      font-size: 12px;
      letter-spacing: 1px;
      text-transform: uppercase;
      color: #a5adbb;
      font-weight: 700;
    `;
    this.container.appendChild(title);

    this.content = document.createElement('div');
    this.content.style.cssText = `
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding-right: 6px;
    `;
    this.container.appendChild(this.content);

    document.body.appendChild(this.container);
  }

  update(activeTraits: ActiveTrait[]): void {
    this.content.innerHTML = '';

    if (activeTraits.length === 0) {
      const empty = document.createElement('div');
      empty.textContent = 'Place units to activate synergies';
      empty.style.cssText = `
        color: #7c8596;
        font-size: 12px;
        padding: 4px 12px;
      `;
      this.content.appendChild(empty);
      return;
    }

    for (const activeTrait of activeTraits) {
      const definition = TRAIT_BY_ID.get(activeTrait.traitId);
      if (!definition) {
        continue;
      }

      const row = document.createElement('div');
      const isActive = activeTrait.tier > 0;
      row.style.cssText = `
        margin-left: 10px;
        padding: 8px 10px;
        border-radius: 8px;
        border: 1px solid ${isActive ? 'rgba(255, 255, 255, 0.22)' : 'rgba(255, 255, 255, 0.12)'};
        background: ${isActive ? 'rgba(255, 255, 255, 0.07)' : 'rgba(255, 255, 255, 0.03)'};
        opacity: ${isActive ? '1' : '0.62'};
      `;

      const top = document.createElement('div');
      top.style.cssText = `
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      `;

      const left = document.createElement('div');
      left.style.cssText = `
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      `;

      const badge = document.createElement('div');
      badge.textContent = definition.name.charAt(0).toUpperCase();
      badge.style.cssText = `
        width: 20px;
        height: 20px;
        border-radius: 5px;
        background: ${TRAIT_COLOR[definition.id] ?? '#888'};
        color: #fff;
        font-size: 12px;
        font-weight: 700;
        display: flex;
        align-items: center;
        justify-content: center;
        flex: 0 0 auto;
      `;
      left.appendChild(badge);

      const nameBlock = document.createElement('div');
      nameBlock.style.cssText = `
        min-width: 0;
      `;

      const name = document.createElement('div');
      name.textContent = `${definition.name} (${definition.axis === 'habitat' ? 'Habitat' : 'Species'})`;
      name.style.cssText = `
        font-size: 12px;
        font-weight: 600;
        color: ${isActive ? '#f4f7fb' : '#c2c9d5'};
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      `;
      nameBlock.appendChild(name);

      const count = document.createElement('div');
      const thresholdText =
        activeTrait.nextThreshold === null
          ? `${activeTrait.count}/MAX`
          : `${activeTrait.count}/${activeTrait.nextThreshold}`;
      count.textContent = thresholdText;
      count.style.cssText = `
        font-size: 11px;
        color: ${isActive ? '#e0e6ef' : '#8a92a3'};
      `;
      nameBlock.appendChild(count);

      left.appendChild(nameBlock);
      top.appendChild(left);

      const tier = document.createElement('div');
      if (isActive) {
        const tierLabel = TIER_LABEL[activeTrait.tier] ?? `Tier ${activeTrait.tier}`;
        tier.textContent = tierLabel;
        tier.style.cssText = `
          flex: 0 0 auto;
          font-size: 10px;
          font-weight: 700;
          color: #111;
          background: ${TIER_COLOR[activeTrait.tier] ?? '#999'};
          border-radius: 999px;
          padding: 2px 7px;
          text-transform: uppercase;
        `;
        top.appendChild(tier);
      }

      row.appendChild(top);

      const bonus = document.createElement('div');
      bonus.textContent = bonusText(activeTrait);
      bonus.style.cssText = `
        margin-top: 6px;
        font-size: 11px;
        color: ${isActive ? '#b4e6bd' : '#8a92a3'};
      `;
      row.appendChild(bonus);

      this.content.appendChild(row);
    }
  }

  dispose(): void {
    this.container.remove();
  }
}
