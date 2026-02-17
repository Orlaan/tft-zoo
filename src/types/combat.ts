export type CombatTeamId = 'player' | 'enemy';
export type CombatWinner = CombatTeamId | 'draw';

export interface CombatHexCoord {
  q: number;
  r: number;
}

export interface CombatUnitStats {
  hp: number;
  attack: number;
  attackSpeed: number;
  range: number;
  mana: number;
  armor: number;
  magicResist: number;
}

export interface CombatUnitSeed {
  id: string;
  defId: string;
  team: CombatTeamId;
  hex: CombatHexCoord;
  star?: 1 | 2 | 3;
  statOverrides?: Partial<CombatUnitStats>;
}

export interface CombatTimedMultiplier {
  multiplier: number;
  expiresAtTick: number;
}

export interface CombatUnitStatus {
  shield: number;
  dodgeCharges: number;
  blindChance: number;
  blindUntilTick: number;
  stunnedUntilTick: number;
  attackBuffs: CombatTimedMultiplier[];
  attackSpeedBuffs: CombatTimedMultiplier[];
}

export interface CombatRuntimeUnit {
  id: string;
  defId: string;
  team: CombatTeamId;
  star: 1 | 2 | 3;
  hex: CombatHexCoord;
  maxHp: number;
  hp: number;
  attack: number;
  attackSpeed: number;
  range: number;
  armor: number;
  magicResist: number;
  maxMana: number;
  mana: number;
  nextAttackTick: number;
  nextMoveTick: number;
  alive: boolean;
  status: CombatUnitStatus;
}

export interface CombatDamageEntry {
  unitId: string;
  defId: string;
  team: CombatTeamId;
  totalDamage: number;
  attackDamage: number;
  abilityDamage: number;
  kills: number;
}

export interface CombatHpDamage {
  player: number;
  enemy: number;
}

export type CombatEvent =
  | {
      tick: number;
      type: 'MOVE';
      unitId: string;
      from: CombatHexCoord;
      to: CombatHexCoord;
    }
  | {
      tick: number;
      type: 'ATTACK';
      unitId: string;
      targetId: string;
      damage: number;
      missed: boolean;
    }
  | {
      tick: number;
      type: 'ABILITY_CAST';
      unitId: string;
      abilityName: string;
      effect: string;
      targetIds: string[];
    }
  | {
      tick: number;
      type: 'DAMAGE';
      sourceId: string;
      targetId: string;
      damage: number;
      kind: 'attack' | 'ability' | 'dot';
    }
  | {
      tick: number;
      type: 'MANA';
      unitId: string;
      mana: number;
      delta: number;
    }
  | {
      tick: number;
      type: 'DEATH';
      unitId: string;
      byId: string | null;
    }
  | {
      tick: number;
      type: 'END';
      winner: CombatWinner;
      reason: 'team-wiped' | 'tick-cap' | 'no-units';
      hpDamage: CombatHpDamage;
    };

export interface ResolveCombatInput {
  units: CombatUnitSeed[];
  seed: number;
  stage: number;
}

export interface ResolveCombatConfig {
  tickMs?: number;
  maxTicks?: number;
  manaOnAttack?: number;
  manaOnDamageTaken?: number;
  moveIntervalMs?: number;
  abilityLockoutMs?: number;
}

export interface CombatResolveResult {
  winner: CombatWinner;
  reason: 'team-wiped' | 'tick-cap' | 'no-units';
  ticksElapsed: number;
  events: CombatEvent[];
  recap: CombatDamageEntry[];
  survivorsByTeam: Record<CombatTeamId, string[]>;
  finalUnits: CombatRuntimeUnit[];
  hpDamage: CombatHpDamage;
}
