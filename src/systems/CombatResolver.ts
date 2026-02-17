import { STAR_MULTIPLIERS } from '../data/constants.js';
import { UNIT_DEFINITIONS } from '../data/units.js';
import { getNeighbors, hexDistance } from '../grid/HexMath.js';
import { SeededRng } from './SeededRng.js';
import type {
  CombatDamageEntry,
  CombatEvent,
  CombatHexCoord,
  CombatHpDamage,
  CombatResolveResult,
  CombatRuntimeUnit,
  CombatTeamId,
  CombatUnitSeed,
  CombatUnitStatus,
  CombatWinner,
  ResolveCombatConfig,
  ResolveCombatInput,
} from '../types/combat.js';

const UNIT_BY_ID = new Map(UNIT_DEFINITIONS.map((def) => [def.id, def] as const));

const DEFAULT_CONFIG = {
  tickMs: 100,
  maxTicks: 600,
  manaOnAttack: 10,
  manaOnDamageTaken: 8,
  moveIntervalMs: 200,
  abilityLockoutMs: 400,
} as const;

interface RuntimeUnit extends CombatRuntimeUnit {
  abilityName: string;
  abilityEffect: string;
  abilityParams: Record<string, number>;
}

function toConfig(config: ResolveCombatConfig | undefined): Required<ResolveCombatConfig> {
  return {
    tickMs: config?.tickMs ?? DEFAULT_CONFIG.tickMs,
    maxTicks: config?.maxTicks ?? DEFAULT_CONFIG.maxTicks,
    manaOnAttack: config?.manaOnAttack ?? DEFAULT_CONFIG.manaOnAttack,
    manaOnDamageTaken: config?.manaOnDamageTaken ?? DEFAULT_CONFIG.manaOnDamageTaken,
    moveIntervalMs: config?.moveIntervalMs ?? DEFAULT_CONFIG.moveIntervalMs,
    abilityLockoutMs: config?.abilityLockoutMs ?? DEFAULT_CONFIG.abilityLockoutMs,
  };
}

function coordKey(hex: CombatHexCoord): string {
  return `${hex.q},${hex.r}`;
}

function cloneHex(hex: CombatHexCoord): CombatHexCoord {
  return { q: hex.q, r: hex.r };
}

function secondsToTicks(seconds: number, tickMs: number): number {
  return Math.max(1, Math.ceil((seconds * 1000) / tickMs));
}

function msToTicks(milliseconds: number, tickMs: number): number {
  return Math.max(1, Math.ceil(milliseconds / tickMs));
}

function makeInitialStatus(): CombatUnitStatus {
  return {
    shield: 0,
    dodgeCharges: 0,
    blindChance: 0,
    blindUntilTick: -1,
    stunnedUntilTick: -1,
    attackBuffs: [],
    attackSpeedBuffs: [],
  };
}

function sortById<T extends { id: string }>(items: T[]): T[] {
  return items.sort((a, b) => a.id.localeCompare(b.id));
}

function getAliveUnits(units: Map<string, RuntimeUnit>, team?: CombatTeamId): RuntimeUnit[] {
  const result: RuntimeUnit[] = [];
  for (const unit of units.values()) {
    if (!unit.alive) continue;
    if (team !== undefined && unit.team !== team) continue;
    result.push(unit);
  }
  return sortById(result);
}

function teamAliveCount(units: Map<string, RuntimeUnit>, team: CombatTeamId): number {
  return getAliveUnits(units, team).length;
}

function removeExpiredStatus(unit: RuntimeUnit, tick: number): void {
  unit.status.attackBuffs = unit.status.attackBuffs.filter((buff) => buff.expiresAtTick > tick);
  unit.status.attackSpeedBuffs = unit.status.attackSpeedBuffs.filter(
    (buff) => buff.expiresAtTick > tick,
  );

  if (unit.status.blindUntilTick <= tick) {
    unit.status.blindChance = 0;
  }
}

function getAttackMultiplier(unit: RuntimeUnit): number {
  let multiplier = 1;
  for (const buff of unit.status.attackBuffs) {
    multiplier *= buff.multiplier;
  }
  return multiplier;
}

function getAttackSpeedMultiplier(unit: RuntimeUnit): number {
  let multiplier = 1;
  for (const buff of unit.status.attackSpeedBuffs) {
    multiplier *= buff.multiplier;
  }
  return Math.max(0.2, multiplier);
}

function getAttackIntervalTicks(unit: RuntimeUnit, tickMs: number): number {
  const effectiveAttackSpeed = unit.attackSpeed * getAttackSpeedMultiplier(unit);
  const intervalMs = 1000 / Math.max(0.1, effectiveAttackSpeed);
  return msToTicks(intervalMs, tickMs);
}

function chooseTarget(
  actor: RuntimeUnit,
  units: Map<string, RuntimeUnit>,
  rng: SeededRng,
): RuntimeUnit | null {
  const enemies = getAliveUnits(units, actor.team === 'player' ? 'enemy' : 'player');
  if (enemies.length === 0) return null;

  let minDistance = Number.POSITIVE_INFINITY;
  const withDistance: Array<{ unit: RuntimeUnit; distance: number }> = [];
  for (const enemy of enemies) {
    const distance = hexDistance(actor.hex, enemy.hex);
    withDistance.push({ unit: enemy, distance });
    if (distance < minDistance) {
      minDistance = distance;
    }
  }

  const closest = withDistance
    .filter((entry) => entry.distance === minDistance)
    .sort((a, b) => a.unit.hp - b.unit.hp || a.unit.id.localeCompare(b.unit.id));

  if (closest.length === 1) {
    return closest[0]!.unit;
  }

  const lowestHp = closest[0]!.unit.hp;
  const lowestHpCandidates = closest.filter((entry) => entry.unit.hp === lowestHp);
  return rng.pick(lowestHpCandidates).unit;
}

function chooseMoveStep(
  actor: RuntimeUnit,
  target: RuntimeUnit,
  units: Map<string, RuntimeUnit>,
  rng: SeededRng,
): CombatHexCoord | null {
  const occupied = new Set<string>();
  for (const unit of units.values()) {
    if (!unit.alive || unit.id === actor.id) continue;
    occupied.add(coordKey(unit.hex));
  }

  const currentDistance = hexDistance(actor.hex, target.hex);
  const neighbors = getNeighbors(actor.hex)
    .map((hex) => ({ q: hex.q, r: hex.r }))
    .filter((hex) => !occupied.has(coordKey(hex)));

  if (neighbors.length === 0) return null;

  let bestDistance = Number.POSITIVE_INFINITY;
  const candidates: CombatHexCoord[] = [];

  for (const neighbor of neighbors) {
    const distance = hexDistance(neighbor, target.hex);
    if (distance >= currentDistance) continue;

    if (distance < bestDistance) {
      bestDistance = distance;
      candidates.length = 0;
      candidates.push(neighbor);
    } else if (distance === bestDistance) {
      candidates.push(neighbor);
    }
  }

  if (candidates.length === 0) return null;
  return cloneHex(rng.pick(candidates));
}

function addMana(unit: RuntimeUnit, delta: number, tick: number, events: CombatEvent[]): void {
  if (!unit.alive || delta === 0) return;

  const previous = unit.mana;
  unit.mana = Math.max(0, Math.min(unit.maxMana, unit.mana + delta));
  const actualDelta = unit.mana - previous;
  if (actualDelta === 0) return;

  events.push({
    tick,
    type: 'MANA',
    unitId: unit.id,
    mana: unit.mana,
    delta: actualDelta,
  });
}

function applyStun(
  unit: RuntimeUnit,
  durationSeconds: number,
  tick: number,
  tickMs: number,
): void {
  const stunTicks = secondsToTicks(durationSeconds, tickMs);
  unit.status.stunnedUntilTick = Math.max(unit.status.stunnedUntilTick, tick + stunTicks);
}

function addAttackBuff(
  unit: RuntimeUnit,
  multiplier: number,
  durationSeconds: number,
  tick: number,
  tickMs: number,
): void {
  if (multiplier <= 0) return;
  unit.status.attackBuffs.push({
    multiplier,
    expiresAtTick: tick + secondsToTicks(durationSeconds, tickMs),
  });
}

function addAttackSpeedBuff(
  unit: RuntimeUnit,
  multiplier: number,
  durationSeconds: number,
  tick: number,
  tickMs: number,
): void {
  if (multiplier <= 0) return;
  unit.status.attackSpeedBuffs.push({
    multiplier,
    expiresAtTick: tick + secondsToTicks(durationSeconds, tickMs),
  });
}

function addBlind(
  unit: RuntimeUnit,
  missChance: number,
  durationSeconds: number,
  tick: number,
  tickMs: number,
): void {
  unit.status.blindChance = Math.max(unit.status.blindChance, Math.min(0.95, missChance));
  unit.status.blindUntilTick = Math.max(
    unit.status.blindUntilTick,
    tick + secondsToTicks(durationSeconds, tickMs),
  );
}

function resolveAbilityDamage(
  attacker: RuntimeUnit,
  params: Record<string, number>,
  fallbackMultiplier: number,
): number {
  if (params['damage'] !== undefined) {
    return params['damage']!;
  }

  if (params['damagePerTick'] !== undefined && params['ticks'] !== undefined) {
    return params['damagePerTick']! * params['ticks']!;
  }

  if (params['damagePercent'] !== undefined) {
    return attacker.attack * (params['damagePercent']! / 100);
  }

  return attacker.attack * fallbackMultiplier;
}

function getDamageMultiplierFromResistance(resistance: number): number {
  const safeResistance = Math.max(-80, Math.min(500, resistance));
  if (safeResistance >= 0) {
    return 100 / (100 + safeResistance);
  }
  return 2 - 100 / (100 - safeResistance);
}

function applyDamage(
  source: RuntimeUnit | null,
  target: RuntimeUnit,
  rawDamage: number,
  kind: 'attack' | 'ability' | 'dot',
  tick: number,
  events: CombatEvent[],
  recapById: Map<string, CombatDamageEntry>,
): number {
  const resistance = kind === 'attack' ? target.armor : target.magicResist;
  const mitigatedDamage = rawDamage * getDamageMultiplierFromResistance(resistance);
  const roundedDamage = Math.max(0, Math.round(mitigatedDamage));
  let remaining = roundedDamage;

  if (remaining > 0 && target.status.shield > 0) {
    const absorbed = Math.min(target.status.shield, remaining);
    target.status.shield -= absorbed;
    remaining -= absorbed;
  }

  if (remaining > 0) {
    target.hp = Math.max(0, target.hp - remaining);
  }

  events.push({
    tick,
    type: 'DAMAGE',
    sourceId: source?.id ?? 'system',
    targetId: target.id,
    damage: remaining,
    kind,
  });

  if (source && remaining > 0) {
    const entry = recapById.get(source.id);
    if (entry) {
      entry.totalDamage += remaining;
      if (kind === 'attack') {
        entry.attackDamage += remaining;
      } else {
        entry.abilityDamage += remaining;
      }
    }
  }

  if (target.hp <= 0 && target.alive) {
    target.alive = false;
    target.hp = 0;
    events.push({
      tick,
      type: 'DEATH',
      unitId: target.id,
      byId: source?.id ?? null,
    });

    if (source) {
      const entry = recapById.get(source.id);
      if (entry) {
        entry.kills += 1;
      }
    }
  }

  return remaining;
}

function performBasicAttack(
  attacker: RuntimeUnit,
  target: RuntimeUnit,
  tick: number,
  tickMs: number,
  rng: SeededRng,
  config: Required<ResolveCombatConfig>,
  events: CombatEvent[],
  recapById: Map<string, CombatDamageEntry>,
): void {
  let missed = false;

  if (attacker.status.blindUntilTick > tick && attacker.status.blindChance > 0) {
    if (rng.next() < attacker.status.blindChance) {
      missed = true;
    }
  }

  if (!missed && target.status.dodgeCharges > 0) {
    target.status.dodgeCharges -= 1;
    missed = true;
  }

  let dealtDamage = 0;
  if (!missed) {
    const baseDamage = attacker.attack * getAttackMultiplier(attacker);
    dealtDamage = applyDamage(attacker, target, baseDamage, 'attack', tick, events, recapById);
    if (dealtDamage > 0) {
      addMana(target, config.manaOnDamageTaken, tick, events);
    }
  }

  events.push({
    tick,
    type: 'ATTACK',
    unitId: attacker.id,
    targetId: target.id,
    damage: dealtDamage,
    missed,
  });

  addMana(attacker, config.manaOnAttack, tick, events);
  attacker.nextAttackTick = tick + getAttackIntervalTicks(attacker, tickMs);
}

function applyAbilityByEffect(
  caster: RuntimeUnit,
  primaryTarget: RuntimeUnit | null,
  units: Map<string, RuntimeUnit>,
  tick: number,
  config: Required<ResolveCombatConfig>,
  events: CombatEvent[],
  recapById: Map<string, CombatDamageEntry>,
): string[] {
  const enemies = getAliveUnits(units, caster.team === 'player' ? 'enemy' : 'player');
  const allies = getAliveUnits(units, caster.team);
  const params = caster.abilityParams;
  const targetIds: string[] = [];

  const applyToEnemiesInRadius = (
    center: CombatHexCoord,
    radius: number,
    kind: 'ability' | 'dot',
    damage: number,
  ): RuntimeUnit[] => {
    const affected: RuntimeUnit[] = [];
    for (const enemy of enemies) {
      if (!enemy.alive) continue;
      if (hexDistance(center, enemy.hex) <= radius) {
        applyDamage(caster, enemy, damage, kind, tick, events, recapById);
        affected.push(enemy);
      }
    }
    return affected;
  };

  switch (caster.abilityEffect) {
    case 'DODGE_NEXT': {
      caster.status.dodgeCharges += 1;
      targetIds.push(caster.id);
      break;
    }

    case 'AOE_DEBUFF': {
      if (!primaryTarget) break;
      const radius = params['radius'] ?? 1;
      const damage = resolveAbilityDamage(caster, params, 1.4);
      const affected = applyToEnemiesInRadius(primaryTarget.hex, radius, 'ability', damage);
      for (const enemy of affected) {
        addBlind(enemy, 0.2, params['duration'] ?? 2, tick, config.tickMs);
        targetIds.push(enemy.id);
      }
      break;
    }

    case 'SELF_BUFF': {
      if (params['armor'] !== undefined) {
        caster.status.shield += params['armor']! * 4;
      }
      addAttackBuff(caster, 1.15, params['duration'] ?? 3, tick, config.tickMs);
      targetIds.push(caster.id);
      break;
    }

    case 'LINE_DAMAGE':
    case 'STEALTH_STRIKE':
    case 'RANGED_STUN':
    case 'SINGLE_DOT':
    case 'SINGLE_FREEZE': {
      if (!primaryTarget) break;
      const kind = caster.abilityEffect === 'SINGLE_DOT' ? 'dot' : 'ability';
      const damage = resolveAbilityDamage(caster, params, 1.8);
      applyDamage(caster, primaryTarget, damage, kind, tick, events, recapById);
      if (params['stunDuration'] !== undefined) {
        applyStun(primaryTarget, params['stunDuration']!, tick, config.tickMs);
      }
      if (params['freezeDuration'] !== undefined) {
        applyStun(primaryTarget, params['freezeDuration']!, tick, config.tickMs);
      }
      if (caster.abilityEffect === 'STEALTH_STRIKE') {
        caster.status.dodgeCharges += 1;
      }
      targetIds.push(primaryTarget.id);
      break;
    }

    case 'SELF_BUFF_PER_ALLY': {
      const radius = params['radius'] ?? 2;
      const perAlly = params['attackSpeedPerAlly'] ?? 0.06;
      const nearbyAllies = allies.filter(
        (ally) => ally.id !== caster.id && hexDistance(ally.hex, caster.hex) <= radius,
      );
      const multiplier = 1 + perAlly * nearbyAllies.length;
      addAttackSpeedBuff(caster, multiplier, params['duration'] ?? 4, tick, config.tickMs);
      targetIds.push(caster.id);
      break;
    }

    case 'AOE_DAMAGE':
    case 'DASH_DAMAGE':
    case 'AOE_STUN':
    case 'AOE_KNOCKUP':
    case 'AOE_BLIND':
    case 'AOE_SLOW': {
      if (!primaryTarget) break;
      const radius = params['radius'] ?? 1;
      const damage = resolveAbilityDamage(caster, params, 1.6);
      const affected = applyToEnemiesInRadius(primaryTarget.hex, radius, 'ability', damage);
      for (const enemy of affected) {
        targetIds.push(enemy.id);
        if (caster.abilityEffect === 'AOE_STUN' || caster.abilityEffect === 'AOE_KNOCKUP') {
          applyStun(enemy, params['duration'] ?? params['knockupDuration'] ?? 1.25, tick, config.tickMs);
        }
        if (caster.abilityEffect === 'AOE_BLIND') {
          addBlind(
            enemy,
            Math.max(0.15, (params['missChance'] ?? 25) / 100),
            params['duration'] ?? 2.5,
            tick,
            config.tickMs,
          );
        }
        if (caster.abilityEffect === 'AOE_SLOW') {
          addBlind(enemy, 0.15, params['duration'] ?? 2.5, tick, config.tickMs);
        }
      }
      break;
    }

    case 'AOE_SHIELD': {
      const radius = params['radius'] ?? 1;
      const shieldAmount = params['shieldAmount'] ?? Math.round(caster.maxHp * 0.15);
      for (const ally of allies) {
        if (hexDistance(caster.hex, ally.hex) <= radius) {
          ally.status.shield += shieldAmount;
          targetIds.push(ally.id);
        }
      }
      break;
    }

    case 'EXECUTE_BUFF': {
      const speedBonus = params['attackSpeedBonus'] ?? 0.25;
      const asMultiplier = speedBonus > 3 ? 1 + speedBonus / 100 : 1 + speedBonus;
      addAttackSpeedBuff(caster, asMultiplier, params['duration'] ?? 4, tick, config.tickMs);
      targetIds.push(caster.id);
      break;
    }

    case 'TEAM_BUFF': {
      const attackBonus = params['attackBonus'] ?? 12;
      const attackMultiplier = 1 + attackBonus / 100;
      for (const ally of allies) {
        addAttackBuff(ally, attackMultiplier, params['duration'] ?? 4, tick, config.tickMs);
        targetIds.push(ally.id);
      }
      break;
    }

    case 'EXECUTE_STRIKE': {
      if (!primaryTarget) break;
      let damage = resolveAbilityDamage(caster, params, 2.2);
      const threshold = params['executeThreshold'] ?? 30;
      const hpPercent = (primaryTarget.hp / Math.max(1, primaryTarget.maxHp)) * 100;
      if (hpPercent <= threshold) {
        damage *= 1.5;
      }
      applyDamage(caster, primaryTarget, damage, 'ability', tick, events, recapById);
      targetIds.push(primaryTarget.id);
      break;
    }

    case 'BOARD_WAVE': {
      const damage = resolveAbilityDamage(caster, params, 2.0);
      for (const enemy of enemies) {
        if (!enemy.alive) continue;
        applyDamage(caster, enemy, damage, 'ability', tick, events, recapById);
        targetIds.push(enemy.id);
      }
      break;
    }

    default: {
      const fallbackTarget = primaryTarget ?? enemies[0] ?? null;
      if (!fallbackTarget) break;
      const damage = resolveAbilityDamage(caster, params, 1.6);
      applyDamage(caster, fallbackTarget, damage, 'ability', tick, events, recapById);
      targetIds.push(fallbackTarget.id);
      break;
    }
  }

  if (targetIds.length > 1) {
    targetIds.sort();
  }
  return targetIds;
}

function castAbility(
  caster: RuntimeUnit,
  primaryTarget: RuntimeUnit | null,
  units: Map<string, RuntimeUnit>,
  tick: number,
  config: Required<ResolveCombatConfig>,
  events: CombatEvent[],
  recapById: Map<string, CombatDamageEntry>,
): void {
  const targetIds = applyAbilityByEffect(
    caster,
    primaryTarget,
    units,
    tick,
    config,
    events,
    recapById,
  );

  addMana(caster, -caster.mana, tick, events);
  caster.nextAttackTick = Math.max(
    caster.nextAttackTick,
    tick + msToTicks(config.abilityLockoutMs, config.tickMs),
  );

  events.push({
    tick,
    type: 'ABILITY_CAST',
    unitId: caster.id,
    abilityName: caster.abilityName,
    effect: caster.abilityEffect,
    targetIds,
  });
}

function calculateHpDamage(
  winner: CombatWinner,
  survivorsByTeam: Record<CombatTeamId, string[]>,
  stage: number,
): CombatHpDamage {
  const stageScale = Math.max(1, Math.floor(stage / 2));
  const hpDamage: CombatHpDamage = { player: 0, enemy: 0 };

  if (winner === 'enemy') {
    hpDamage.player = Math.max(1, survivorsByTeam.enemy.length + stageScale);
  } else if (winner === 'player') {
    hpDamage.enemy = Math.max(1, survivorsByTeam.player.length + stageScale);
  }

  return hpDamage;
}

function createRuntimeUnit(seed: CombatUnitSeed): RuntimeUnit {
  const definition = UNIT_BY_ID.get(seed.defId);
  if (!definition) {
    throw new Error(`Unknown unit definition: ${seed.defId}`);
  }

  const star = seed.star ?? 1;
  const multiplier = STAR_MULTIPLIERS[star];
  const hp = seed.statOverrides?.hp ?? Math.round(definition.baseStats.hp * multiplier.hp);
  const attack = seed.statOverrides?.attack ?? Math.round(definition.baseStats.attack * multiplier.attack);
  const attackSpeed = seed.statOverrides?.attackSpeed ?? definition.baseStats.attackSpeed;
  const range = seed.statOverrides?.range ?? definition.baseStats.range;
  const maxMana = seed.statOverrides?.mana ?? definition.baseStats.mana;
  const armor = seed.statOverrides?.armor ?? definition.baseStats.armor;
  const magicResist = seed.statOverrides?.magicResist ?? definition.baseStats.magicResist;

  return {
    id: seed.id,
    defId: seed.defId,
    team: seed.team,
    star,
    hex: cloneHex(seed.hex),
    maxHp: Math.max(1, Math.round(hp)),
    hp: Math.max(1, Math.round(hp)),
    attack: Math.max(1, Math.round(attack)),
    attackSpeed: Math.max(0.2, attackSpeed),
    range: Math.max(1, Math.round(range)),
    armor: Math.max(-80, Math.round(armor)),
    magicResist: Math.max(-80, Math.round(magicResist)),
    maxMana: Math.max(1, Math.round(maxMana)),
    mana: 0,
    nextAttackTick: 0,
    nextMoveTick: 0,
    alive: true,
    status: makeInitialStatus(),
    abilityName: definition.ability.name,
    abilityEffect: definition.ability.effect,
    abilityParams: { ...definition.ability.params },
  };
}

function createRecapEntry(unit: RuntimeUnit): CombatDamageEntry {
  return {
    unitId: unit.id,
    defId: unit.defId,
    team: unit.team,
    totalDamage: 0,
    attackDamage: 0,
    abilityDamage: 0,
    kills: 0,
  };
}

export function resolveCombat(
  input: ResolveCombatInput,
  config?: ResolveCombatConfig,
): CombatResolveResult {
  const resolvedConfig = toConfig(config);
  const rng = new SeededRng(input.seed);
  const events: CombatEvent[] = [];

  const units = new Map<string, RuntimeUnit>();
  const recapById = new Map<string, CombatDamageEntry>();

  for (const seed of sortById([...input.units])) {
    if (units.has(seed.id)) {
      throw new Error(`Duplicate combat unit id: ${seed.id}`);
    }
    const runtime = createRuntimeUnit(seed);
    units.set(runtime.id, runtime);
    recapById.set(runtime.id, createRecapEntry(runtime));
  }

  const initialPlayer = teamAliveCount(units, 'player');
  const initialEnemy = teamAliveCount(units, 'enemy');
  if (initialPlayer === 0 || initialEnemy === 0) {
    const winner: CombatWinner =
      initialPlayer === initialEnemy ? 'draw' : initialPlayer > 0 ? 'player' : 'enemy';
    const survivorsByTeam: Record<CombatTeamId, string[]> = {
      player: getAliveUnits(units, 'player').map((unit) => unit.id),
      enemy: getAliveUnits(units, 'enemy').map((unit) => unit.id),
    };
    const hpDamage = calculateHpDamage(winner, survivorsByTeam, input.stage);
    events.push({
      tick: 0,
      type: 'END',
      winner,
      reason: 'no-units',
      hpDamage,
    });
    return {
      winner,
      reason: 'no-units',
      ticksElapsed: 0,
      events,
      recap: Array.from(recapById.values()).sort(
        (a, b) => b.totalDamage - a.totalDamage || a.unitId.localeCompare(b.unitId),
      ),
      survivorsByTeam,
      finalUnits: sortById(Array.from(units.values())).map((unit) => ({
        ...unit,
        hex: cloneHex(unit.hex),
        status: {
          ...unit.status,
          attackBuffs: [...unit.status.attackBuffs],
          attackSpeedBuffs: [...unit.status.attackSpeedBuffs],
        },
      })),
      hpDamage,
    };
  }

  let winner: CombatWinner = 'draw';
  let reason: 'team-wiped' | 'tick-cap' | 'no-units' = 'tick-cap';
  let lastTick = 0;

  for (let tick = 0; tick < resolvedConfig.maxTicks; tick++) {
    lastTick = tick;

    const playerAlive = teamAliveCount(units, 'player');
    const enemyAlive = teamAliveCount(units, 'enemy');
    if (playerAlive === 0 || enemyAlive === 0) {
      winner = playerAlive > 0 ? 'player' : 'enemy';
      reason = 'team-wiped';
      break;
    }

    const actors = getAliveUnits(units);
    for (const actor of actors) {
      if (!actor.alive) continue;
      removeExpiredStatus(actor, tick);
      if (actor.status.stunnedUntilTick > tick) continue;

      const target = chooseTarget(actor, units, rng);
      if (!target) continue;

      if (actor.mana >= actor.maxMana) {
        castAbility(actor, target, units, tick, resolvedConfig, events, recapById);
        continue;
      }

      const distance = hexDistance(actor.hex, target.hex);
      if (distance <= actor.range) {
        if (tick >= actor.nextAttackTick) {
          performBasicAttack(
            actor,
            target,
            tick,
            resolvedConfig.tickMs,
            rng,
            resolvedConfig,
            events,
            recapById,
          );
        }
        continue;
      }

      if (tick < actor.nextMoveTick) {
        continue;
      }

      const step = chooseMoveStep(actor, target, units, rng);
      if (!step) continue;

      const from = cloneHex(actor.hex);
      actor.hex = step;
      actor.nextMoveTick = tick + msToTicks(resolvedConfig.moveIntervalMs, resolvedConfig.tickMs);
      events.push({
        tick,
        type: 'MOVE',
        unitId: actor.id,
        from,
        to: cloneHex(step),
      });
    }
  }

  if (reason === 'tick-cap') {
    const playerAlive = teamAliveCount(units, 'player');
    const enemyAlive = teamAliveCount(units, 'enemy');
    winner = playerAlive === enemyAlive ? 'draw' : playerAlive > enemyAlive ? 'player' : 'enemy';
  }

  const survivorsByTeam: Record<CombatTeamId, string[]> = {
    player: getAliveUnits(units, 'player').map((unit) => unit.id),
    enemy: getAliveUnits(units, 'enemy').map((unit) => unit.id),
  };
  const hpDamage = calculateHpDamage(winner, survivorsByTeam, input.stage);

  events.push({
    tick: lastTick,
    type: 'END',
    winner,
    reason,
    hpDamage,
  });

  const recap = Array.from(recapById.values()).sort(
    (a, b) => b.totalDamage - a.totalDamage || a.unitId.localeCompare(b.unitId),
  );
  const finalUnits = sortById(Array.from(units.values())).map((unit) => ({
    ...unit,
    hex: cloneHex(unit.hex),
    status: {
      ...unit.status,
      attackBuffs: [...unit.status.attackBuffs],
      attackSpeedBuffs: [...unit.status.attackSpeedBuffs],
    },
  }));

  return {
    winner,
    reason,
    ticksElapsed: lastTick + 1,
    events,
    recap,
    survivorsByTeam,
    finalUnits,
    hpDamage,
  };
}
