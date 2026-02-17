import { UNIT_DEFINITIONS } from '../data/units.js';
import { applyItemStatBonuses } from '../data/items.js';
import { eventBus } from '../core/EventBus.js';
import { getAllHexCoords } from '../grid/HexMath.js';
import { boardStore } from '../state/BoardState.js';
import { playerStore } from '../state/PlayerState.js';
import type { CombatAnimator } from '../rendering/CombatAnimator.js';
import { resolveCombat } from './CombatResolver.js';
import { SeededRng } from './SeededRng.js';
import type { ShopManager } from './ShopManager.js';
import type {
  CombatResolveResult,
  CombatUnitSeed,
  ResolveCombatInput,
} from '../types/combat.js';

/**
 * Bridges board state + combat resolver + playback animator.
 * This class owns stage progression, enemy generation, and HP application.
 */
export class CombatManager {
  private animator: CombatAnimator;
  private shopManager: ShopManager;
  private stage = 1;
  private combatIndex = 0;
  private active = false;
  private playbackSpeed = 1;

  constructor(animator: CombatAnimator, shopManager: ShopManager) {
    this.animator = animator;
    this.shopManager = shopManager;
  }

  getStage(): number {
    return this.stage;
  }

  isActive(): boolean {
    return this.active;
  }

  setPlaybackSpeed(speed: number): void {
    this.playbackSpeed = Math.max(0.5, Math.min(4, speed));
    this.animator.setPlaybackSpeed(this.playbackSpeed);
  }

  /**
   * Starts combat from current player board setup.
   * Returns null when combat cannot start (already active or no units).
   */
  startCombat(): CombatResolveResult | null {
    if (this.active || this.animator.isPlaying()) {
      return null;
    }

    const playerSeeds = this.buildPlayerTeam();
    if (playerSeeds.length === 0) {
      return null;
    }

    const stage = this.stage;
    const seed = this.makeSeed();
    const enemySeeds = this.buildEnemyTeam(playerSeeds, stage, seed);

    const input: ResolveCombatInput = {
      units: [...playerSeeds, ...enemySeeds],
      seed,
      stage,
    };

    const result = resolveCombat(input);

    this.active = true;
    eventBus.emit('COMBAT_STARTED', {
      stage,
      seed,
      unitCount: input.units.length,
    });

    this.animator.playCombat({
      units: input.units,
      result,
      tickMs: 100,
      playbackSpeed: this.playbackSpeed,
      onComplete: () => {
        this.finishCombat(stage, seed, result);
      },
    });

    return result;
  }

  private finishCombat(
    stage: number,
    seed: number,
    result: CombatResolveResult,
  ): void {
    const playerState = playerStore.getState();

    // Win/loss streak tracking is handled by applyRoundIncome in the COMBAT_ENDED handler

    if (result.hpDamage.player > 0) {
      playerState.setHP(playerState.hp - result.hpDamage.player);
    }

    const remainingHp = playerStore.getState().hp;
    if (remainingHp <= 0) {
      eventBus.emit('PLAYER_ELIMINATED', {
        stage,
        remainingHp,
      });
    }

    const nextStage = stage + 1;
    this.stage = nextStage;

    eventBus.emit('COMBAT_ENDED', {
      stage,
      nextStage,
      seed,
      result,
      remainingHp,
    });

    this.active = false;
    this.combatIndex += 1;
  }

  private buildPlayerTeam(): CombatUnitSeed[] {
    const placements = boardStore.getState().placements;
    if (placements.length === 0) {
      return [];
    }

    const team: CombatUnitSeed[] = [];
    for (const placement of placements) {
      const unit = this.shopManager.getUnitInstance(placement.unitId);
      const statOverrides = unit
        ? applyItemStatBonuses(unit.currentStats, unit.items)
        : undefined;
      team.push({
        id: placement.unitId,
        defId: placement.unitType,
        team: 'player',
        hex: { q: placement.hexQ, r: placement.hexR },
        star: unit?.star ?? 1,
        statOverrides,
      });
    }

    team.sort((a, b) => a.id.localeCompare(b.id));
    return team;
  }

  private buildEnemyTeam(
    playerTeam: CombatUnitSeed[],
    stage: number,
    seed: number,
  ): CombatUnitSeed[] {
    const rng = new SeededRng(seed ^ 0x9e3779b9);
    const desiredCount = Math.max(1, playerTeam.length);

    const occupiedByPlayer = new Set(
      playerTeam.map((unit) => `${unit.hex.q},${unit.hex.r}`),
    );

    const spawnHexes = getAllHexCoords()
      .sort((a, b) => a.r - b.r || a.q - b.q)
      .filter((hex) => !occupiedByPlayer.has(`${hex.q},${hex.r}`));

    const actualCount = Math.min(desiredCount, spawnHexes.length);
    const costCap = Math.min(5, 2 + Math.floor(stage / 2));
    const candidates = UNIT_DEFINITIONS.filter((unit) => unit.cost <= costCap);
    if (candidates.length === 0) {
      throw new Error(`No enemy unit candidates for stage ${stage}`);
    }

    const team: CombatUnitSeed[] = [];
    for (let i = 0; i < actualCount; i++) {
      const definition = rng.pick(candidates);
      const starChance = stage >= 6 ? 0.28 : stage >= 3 ? 0.14 : 0;
      const star = rng.next() < starChance ? 2 : 1;
      const spawn = spawnHexes[i]!;
      team.push({
        id: `enemy-${this.combatIndex}-${i}`,
        defId: definition.id,
        team: 'enemy',
        hex: { q: spawn.q, r: spawn.r },
        star,
      });
    }

    return team;
  }

  private makeSeed(): number {
    const now = Date.now() >>> 0;
    return (now ^ ((this.combatIndex + 1) * 2654435761)) >>> 0;
  }
}
