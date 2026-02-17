import { applyItemStatBonuses, getItemDefinition } from '../data/items.js';
import { getDefinition } from '../systems/UnitFactory.js';
import type { UnitInstance } from '../types/index.js';

type UnitRole = 'Tank' | 'Attack Carry' | 'Magic Carry';
type UnitRangeType = 'Melee Unit' | 'Range Unit';

const TANK_EFFECT_HINTS = new Set<string>([
  'DODGE_NEXT',
  'SELF_BUFF',
  'AOE_SHIELD',
  'AOE_STUN',
  'AOE_KNOCKUP',
  'AOE_SLOW',
]);

const ATTACK_CARRY_EFFECT_HINTS = new Set<string>([
  'STEALTH_STRIKE',
  'SELF_BUFF_PER_ALLY',
  'SINGLE_DOT',
  'EXECUTE_BUFF',
  'TEAM_BUFF',
  'EXECUTE_STRIKE',
]);

const MAGIC_CARRY_EFFECT_HINTS = new Set<string>([
  'AOE_DEBUFF',
  'LINE_DAMAGE',
  'RANGED_STUN',
  'AOE_DAMAGE',
  'DASH_DAMAGE',
  'AOE_BLIND',
  'BOARD_WAVE',
  'SINGLE_FREEZE',
]);

function toTitleCase(value: string): string {
  return value
    .split('_')
    .map((word) => {
      if (!word) return '';
      return word[0]!.toUpperCase() + word.slice(1);
    })
    .join(' ');
}

function getRangeType(range: number): UnitRangeType {
  return range <= 1 ? 'Melee Unit' : 'Range Unit';
}

function getUnitRole(
  abilityEffect: string,
  stats: UnitInstance['currentStats'],
  rangeType: UnitRangeType,
): UnitRole {
  if (TANK_EFFECT_HINTS.has(abilityEffect)) return 'Tank';
  if (ATTACK_CARRY_EFFECT_HINTS.has(abilityEffect)) return 'Attack Carry';
  if (MAGIC_CARRY_EFFECT_HINTS.has(abilityEffect)) return 'Magic Carry';

  const dps = stats.attack * stats.attackSpeed;
  const tankiness = stats.hp * (1 + (stats.armor + stats.magicResist) / 260);
  if (rangeType === 'Melee Unit' && tankiness >= 1250) return 'Tank';
  if (dps >= 48 || (stats.range >= 3 && dps >= 38)) return 'Attack Carry';
  return 'Magic Carry';
}

/**
 * Shared right-click tooltip for board + bench units.
 * Shows unit role tags and current effective stats (including item bonuses).
 */
export class UnitTooltip {
  private container: HTMLDivElement;
  private visibleUnitId: string | null = null;
  private onDocumentPointerDown: (event: PointerEvent) => void;
  private onDocumentKeyDown: (event: KeyboardEvent) => void;

  constructor() {
    this.container = document.createElement('div');
    this.container.id = 'unit-tooltip';
    this.container.style.cssText = `
      position: fixed;
      left: 0;
      top: 0;
      display: none;
      min-width: 220px;
      max-width: 280px;
      padding: 10px 12px;
      background: rgba(12, 12, 18, 0.96);
      border: 1px solid rgba(179, 190, 255, 0.45);
      border-radius: 8px;
      box-shadow: 0 12px 24px rgba(0, 0, 0, 0.45);
      color: #f5f6ff;
      font-family: 'Segoe UI', Arial, sans-serif;
      font-size: 12px;
      line-height: 1.3;
      z-index: 50;
      pointer-events: none;
      user-select: none;
    `;
    document.body.appendChild(this.container);

    this.onDocumentPointerDown = (event) => {
      const target = event.target;
      if (target instanceof Node && this.container.contains(target)) {
        return;
      }
      this.hide();
    };
    this.onDocumentKeyDown = (event) => {
      if (event.key === 'Escape') {
        this.hide();
      }
    };

    document.addEventListener('pointerdown', this.onDocumentPointerDown, true);
    document.addEventListener('keydown', this.onDocumentKeyDown);
  }

  show(unit: UnitInstance, clientX: number, clientY: number): void {
    const def = getDefinition(unit.defId);
    const baseStats = unit.currentStats;
    const stats = applyItemStatBonuses(baseStats, unit.items);
    const rangeType = getRangeType(stats.range);
    const role = getUnitRole(def.ability.effect, stats, rangeType);
    const traitsText = def.traits.map((trait) => toTitleCase(trait)).join(' / ');
    const starsText = `${'*'.repeat(unit.star)}`;
    const dps = (stats.attack * stats.attackSpeed).toFixed(1);
    const rows: Array<{
      label: string;
      value: number;
      baseValue: number;
      digits?: number;
    }> = [
      { label: 'HP', value: stats.hp, baseValue: baseStats.hp },
      { label: 'Attack', value: stats.attack, baseValue: baseStats.attack },
      {
        label: 'Attack Speed',
        value: stats.attackSpeed,
        baseValue: baseStats.attackSpeed,
        digits: 2,
      },
      { label: 'Range', value: stats.range, baseValue: baseStats.range },
      { label: 'Armor', value: stats.armor, baseValue: baseStats.armor },
      {
        label: 'Magic Resist',
        value: stats.magicResist,
        baseValue: baseStats.magicResist,
      },
      { label: 'Mana', value: stats.mana, baseValue: baseStats.mana },
      {
        label: 'DPS',
        value: Number.parseFloat(dps),
        baseValue: baseStats.attack * baseStats.attackSpeed,
        digits: 1,
      },
    ];

    const statMarkup = rows
      .map(
        (row) => `
          <div style="display:flex;justify-content:space-between;gap:12px;">
            <span style="color:#bfc3de;">${row.label}</span>
            <div style="display:flex;align-items:baseline;gap:6px;">
              <strong style="font-weight:600;">${this.formatStatValue(row.value, row.digits ?? 0)}</strong>
              ${this.formatStatBonus(row.value - row.baseValue, row.digits ?? 0)}
            </div>
          </div>
        `,
      )
      .join('');

    const itemBonusText = this.formatItemBonusSummary(baseStats, stats);
    const equippedItemsText =
      unit.items.length > 0
        ? unit.items
            .map((itemId) => getItemDefinition(itemId)?.name ?? itemId)
            .join(' / ')
        : 'None';

    this.container.innerHTML = `
      <div style="display:flex;justify-content:space-between;gap:8px;align-items:baseline;">
        <strong style="font-size:14px;color:#ffffff;">${def.name}</strong>
        <span style="color:#ffd36f;font-weight:600;">${starsText}</span>
      </div>
      <div style="margin-top:2px;color:#9fa7d3;">Traits: ${traitsText}</div>
      <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap;">
        <span style="padding:2px 7px;border-radius:999px;background:#24314e;color:#a8c7ff;font-weight:600;">${role}</span>
        <span style="padding:2px 7px;border-radius:999px;background:#3d2d24;color:#ffc595;font-weight:600;">${rangeType}</span>
      </div>
      <div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(159,167,211,0.25);display:flex;flex-direction:column;gap:3px;">
        ${statMarkup}
      </div>
      <div style="margin-top:8px;color:#8ff0a0;font-size:11px;">Item Bonus: ${itemBonusText}</div>
      <div style="margin-top:4px;color:#aeb9d5;font-size:11px;">Items: ${equippedItemsText}</div>
      <div style="margin-top:8px;color:#8f95bb;font-size:11px;">Shift + Right Click to sell</div>
    `;

    this.container.style.display = 'block';
    this.container.style.visibility = 'hidden';
    this.positionNear(clientX, clientY);
    this.container.style.visibility = 'visible';

    this.visibleUnitId = unit.id;
  }

  hide(): void {
    this.visibleUnitId = null;
    this.container.style.display = 'none';
  }

  hideIfShowingUnit(unitId: string): void {
    if (this.visibleUnitId === unitId) {
      this.hide();
    }
  }

  dispose(): void {
    document.removeEventListener(
      'pointerdown',
      this.onDocumentPointerDown,
      true,
    );
    document.removeEventListener('keydown', this.onDocumentKeyDown);
    this.container.remove();
  }

  private positionNear(clientX: number, clientY: number): void {
    const margin = 8;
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

  private formatStatValue(value: number, digits: number): string {
    if (digits > 0) {
      return value.toFixed(digits);
    }
    return `${Math.round(value)}`;
  }

  private formatStatBonus(delta: number, digits: number): string {
    const epsilon = digits > 0 ? 0.001 : 0.5;
    if (Math.abs(delta) < epsilon) {
      return '';
    }

    const sign = delta > 0 ? '+' : '';
    const value =
      digits > 0 ? delta.toFixed(digits) : `${Math.round(delta)}`;
    return `<span style="font-size:11px;color:${delta > 0 ? '#8ff0a0' : '#ff9d9d'};">(${sign}${value})</span>`;
  }

  private formatItemBonusSummary(
    baseStats: UnitInstance['currentStats'],
    enhancedStats: UnitInstance['currentStats'],
  ): string {
    const parts: string[] = [];
    const hpBonus = enhancedStats.hp - baseStats.hp;
    const attackBonus = enhancedStats.attack - baseStats.attack;
    const attackSpeedBonus = enhancedStats.attackSpeed - baseStats.attackSpeed;
    const rangeBonus = enhancedStats.range - baseStats.range;
    const armorBonus = enhancedStats.armor - baseStats.armor;
    const mrBonus = enhancedStats.magicResist - baseStats.magicResist;
    const manaBonus = enhancedStats.mana - baseStats.mana;

    if (hpBonus !== 0) parts.push(`${hpBonus > 0 ? '+' : ''}${hpBonus} HP`);
    if (attackBonus !== 0) parts.push(`${attackBonus > 0 ? '+' : ''}${attackBonus} ATK`);
    if (Math.abs(attackSpeedBonus) >= 0.001) {
      parts.push(`${attackSpeedBonus > 0 ? '+' : ''}${attackSpeedBonus.toFixed(2)} AS`);
    }
    if (rangeBonus !== 0) parts.push(`${rangeBonus > 0 ? '+' : ''}${rangeBonus} Range`);
    if (armorBonus !== 0) parts.push(`${armorBonus > 0 ? '+' : ''}${armorBonus} Armor`);
    if (mrBonus !== 0) parts.push(`${mrBonus > 0 ? '+' : ''}${mrBonus} MR`);
    if (manaBonus !== 0) parts.push(`${manaBonus > 0 ? '+' : ''}${manaBonus} Mana`);

    return parts.length > 0 ? parts.join(', ') : 'No direct stat bonuses';
  }
}
