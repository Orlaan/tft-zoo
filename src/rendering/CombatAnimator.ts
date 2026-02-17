import * as THREE from 'three';
import { STAR_MULTIPLIERS } from '../data/constants.js';
import { UNIT_DEFINITIONS } from '../data/units.js';
import { hexToWorld } from '../grid/HexMath.js';
import type { SpriteRenderer } from './SpriteRenderer.js';
import type {
  CombatEvent,
  CombatResolveResult,
  CombatTeamId,
  CombatUnitSeed,
} from '../types/combat.js';

const UNIT_BY_ID = new Map(UNIT_DEFINITIONS.map((def) => [def.id, def] as const));

interface CombatPlaybackRequest {
  units: CombatUnitSeed[];
  result: CombatResolveResult;
  tickMs: number;
  playbackSpeed?: number;
  onComplete?: () => void;
}

interface UnitVisual {
  unitId: string;
  defId: string;
  team: CombatTeamId;
  maxHp: number;
  hp: number;
  maxMana: number;
  mana: number;
  startWorld: THREE.Vector3;
  createdTempSprite: boolean;
  alive: boolean;
  barRoot: HTMLDivElement;
  hpFill: HTMLDivElement;
  manaFill: HTMLDivElement;
}

interface MoveTween {
  unitId: string;
  from: THREE.Vector3;
  to: THREE.Vector3;
  elapsedMs: number;
  durationMs: number;
}

interface PulseTween {
  unitId: string;
  elapsedMs: number;
  durationMs: number;
  intensity: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function buildMaxHp(defId: string, star: 1 | 2 | 3): number {
  const definition = UNIT_BY_ID.get(defId);
  if (!definition) {
    throw new Error(`Unknown unit definition for animator: ${defId}`);
  }
  return Math.max(1, Math.round(definition.baseStats.hp * STAR_MULTIPLIERS[star].hp));
}

function buildMaxMana(defId: string): number {
  const definition = UNIT_BY_ID.get(defId);
  if (!definition) {
    throw new Error(`Unknown unit definition for animator mana: ${defId}`);
  }
  return Math.max(1, Math.round(definition.baseStats.mana));
}

/**
 * Replays CombatResolver timeline events against Three.js sprites and DOM overlays.
 * All gameplay logic is already resolved; this class only visualizes the event log.
 */
export class CombatAnimator {
  private camera: THREE.Camera;
  private canvas: HTMLCanvasElement;
  private spriteRenderer: SpriteRenderer;

  private barsLayer: HTMLDivElement;
  private damageLayer: HTMLDivElement;
  private abilityLayer: HTMLDivElement;

  private unitVisuals = new Map<string, UnitVisual>();
  private moveTweens = new Map<string, MoveTween>();
  private pulseTweens: PulseTween[] = [];

  private events: CombatEvent[] = [];
  private eventIndex = 0;
  private elapsedMs = 0;
  private tickMs = 100;
  private playbackSpeed = 1;
  private active = false;
  private endProcessed = false;
  private onComplete: (() => void) | undefined;

  constructor(
    camera: THREE.Camera,
    canvas: HTMLCanvasElement,
    spriteRenderer: SpriteRenderer,
  ) {
    this.camera = camera;
    this.canvas = canvas;
    this.spriteRenderer = spriteRenderer;

    this.barsLayer = document.createElement('div');
    this.barsLayer.id = 'combat-bars-layer';
    this.barsLayer.style.cssText = `
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 22;
    `;

    this.damageLayer = document.createElement('div');
    this.damageLayer.id = 'combat-damage-layer';
    this.damageLayer.style.cssText = `
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 23;
      overflow: hidden;
    `;

    this.abilityLayer = document.createElement('div');
    this.abilityLayer.id = 'combat-ability-layer';
    this.abilityLayer.style.cssText = `
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 24;
      overflow: hidden;
    `;

    document.body.appendChild(this.barsLayer);
    document.body.appendChild(this.damageLayer);
    document.body.appendChild(this.abilityLayer);
  }

  isPlaying(): boolean {
    return this.active;
  }

  setPlaybackSpeed(speed: number): void {
    this.playbackSpeed = clamp(speed, 0.5, 4);
  }

  playCombat(request: CombatPlaybackRequest): void {
    this.cleanup();

    this.active = true;
    this.endProcessed = false;
    this.events = [...request.result.events];
    this.eventIndex = 0;
    this.elapsedMs = 0;
    this.tickMs = Math.max(1, request.tickMs);
    this.onComplete = request.onComplete;
    this.playbackSpeed = clamp(request.playbackSpeed ?? this.playbackSpeed, 0.5, 4);

    const finalById = new Map(
      request.result.finalUnits.map((unit) => [unit.id, unit] as const),
    );

    for (const unit of request.units) {
      const world = hexToWorld(unit.hex);
      const startWorld = new THREE.Vector3(world.x, 0.7, world.z);
      const final = finalById.get(unit.id);
      const maxHp =
        final?.maxHp ??
        buildMaxHp(unit.defId, (unit.star ?? 1) as 1 | 2 | 3);
      const maxMana =
        final?.maxMana ??
        Math.max(1, Math.round(unit.statOverrides?.mana ?? buildMaxMana(unit.defId)));

      let createdTempSprite = false;
      let mesh = this.spriteRenderer.getSpriteMesh(unit.id);
      if (!mesh) {
        this.spriteRenderer.createUnitSprite(unit.id, unit.defId, {
          x: world.x,
          z: world.z,
        });
        mesh = this.spriteRenderer.getSpriteMesh(unit.id);
        createdTempSprite = true;
      } else {
        this.spriteRenderer.moveSpriteTo(unit.id, { x: world.x, z: world.z });
        this.spriteRenderer.setSpriteOpacity(unit.id, 1);
      }

      if (mesh && (unit.star ?? 1) > 1) {
        this.spriteRenderer.updateSpriteTexture(
          unit.id,
          unit.defId,
          (unit.star ?? 1) as 1 | 2 | 3,
        );
      }

      const barRoot = document.createElement('div');
      barRoot.style.cssText = `
        position: absolute;
        display: flex;
        flex-direction: column;
        gap: 2px;
        border: 1px solid rgba(0, 0, 0, 0.65);
        border-radius: 6px;
        background: rgba(10, 10, 14, 0.72);
        padding: 2px;
        transform: translate(-50%, -50%);
      `;

      const hpTrack = document.createElement('div');
      hpTrack.style.cssText = `
        width: 52px;
        height: 7px;
        border-radius: 999px;
        background: rgba(25, 25, 30, 0.75);
        overflow: hidden;
      `;

      const hpFill = document.createElement('div');
      hpFill.style.cssText = `
        width: 100%;
        height: 100%;
        border-radius: 999px;
        background: ${unit.team === 'player' ? '#5ddf6c' : '#f36b6b'};
      `;
      hpTrack.appendChild(hpFill);

      const manaTrack = document.createElement('div');
      manaTrack.style.cssText = `
        width: 52px;
        height: 4px;
        border-radius: 999px;
        background: rgba(22, 28, 42, 0.82);
        overflow: hidden;
      `;

      const manaFill = document.createElement('div');
      manaFill.style.cssText = `
        width: 0%;
        height: 100%;
        border-radius: 999px;
        background: linear-gradient(90deg, #4da1ff 0%, #87d4ff 100%);
      `;
      manaTrack.appendChild(manaFill);

      barRoot.appendChild(hpTrack);
      barRoot.appendChild(manaTrack);
      this.barsLayer.appendChild(barRoot);

      const visual: UnitVisual = {
        unitId: unit.id,
        defId: unit.defId,
        team: unit.team,
        maxHp,
        hp: maxHp,
        maxMana,
        mana: 0,
        startWorld,
        createdTempSprite,
        alive: true,
        barRoot,
        hpFill,
        manaFill,
      };
      this.unitVisuals.set(unit.id, visual);
      this.updateHealthFill(visual);
      this.updateManaFill(visual);
    }

    // Face each unit toward the opposing team's centroid so they start
    // looking at the enemy rather than staying in camera-billboard orientation.
    this.faceUnitsTowardOpponents();

    this.updateOverlayPositions();
  }

  update(dtSeconds: number): void {
    if (!this.active) return;

    const scaledDtMs = dtSeconds * 1000 * this.playbackSpeed;
    this.elapsedMs += scaledDtMs;
    const targetTick = Math.floor(this.elapsedMs / this.tickMs);

    while (
      this.eventIndex < this.events.length &&
      this.events[this.eventIndex]!.tick <= targetTick
    ) {
      const event = this.events[this.eventIndex]!;
      this.handleEvent(event);
      this.eventIndex++;
    }

    this.updateMoveTweens(scaledDtMs);
    this.updatePulseTweens(scaledDtMs);
    this.updateOverlayPositions();

    if (
      this.endProcessed &&
      this.eventIndex >= this.events.length &&
      this.moveTweens.size === 0 &&
      this.pulseTweens.length === 0
    ) {
      const complete = this.onComplete;
      this.cleanup();
      if (complete) {
        complete();
      }
    }
  }

  dispose(): void {
    this.cleanup();
    this.barsLayer.remove();
    this.damageLayer.remove();
    this.abilityLayer.remove();
  }

  private handleEvent(event: CombatEvent): void {
    switch (event.type) {
      case 'MOVE': {
        const from = hexToWorld(event.from);
        const to = hexToWorld(event.to);
        this.moveTweens.set(event.unitId, {
          unitId: event.unitId,
          from: new THREE.Vector3(from.x, 0.7, from.z),
          to: new THREE.Vector3(to.x, 0.7, to.z),
          elapsedMs: 0,
          durationMs: 220,
        });
        break;
      }

      case 'ATTACK': {
        this.spriteRenderer.faceUnitTowardsUnit(event.unitId, event.targetId);
        this.spriteRenderer.setUnitSpriteState(event.unitId, 'attack');
        window.setTimeout(() => {
          this.spriteRenderer.setUnitSpriteState(event.unitId, 'idle');
        }, 140);
        this.startPulse(event.unitId, 0.18, 120);
        if (!event.missed) {
          this.startPulse(event.targetId, 0.1, 100);
        }
        break;
      }

      case 'ABILITY_CAST': {
        if (event.targetIds.length > 0) {
          this.spriteRenderer.faceUnitTowardsUnit(event.unitId, event.targetIds[0]!);
        }
        this.spriteRenderer.setUnitSpriteState(event.unitId, 'attack');
        window.setTimeout(() => {
          this.spriteRenderer.setUnitSpriteState(event.unitId, 'idle');
        }, 180);
        this.startPulse(event.unitId, 0.26, 160);
        this.spawnAbilityCastEffect(event.unitId, event.abilityName);
        break;
      }

      case 'DAMAGE': {
        const target = this.unitVisuals.get(event.targetId);
        if (target) {
          target.hp = Math.max(0, target.hp - event.damage);
          this.updateHealthFill(target);
        }
        if (event.damage > 0) {
          this.spawnDamageNumber(event.targetId, event.damage, event.kind);
        }
        break;
      }

      case 'DEATH': {
        const target = this.unitVisuals.get(event.unitId);
        if (!target) break;
        this.spriteRenderer.setUnitSpriteState(event.unitId, 'death');
        target.alive = false;
        target.hp = 0;
        this.updateHealthFill(target);
        target.barRoot.style.display = 'none';
        this.spriteRenderer.setSpriteOpacity(event.unitId, 0.15);
        break;
      }

      case 'END': {
        this.endProcessed = true;
        break;
      }

      case 'MANA': {
        const unit = this.unitVisuals.get(event.unitId);
        if (!unit) break;
        unit.mana = clamp(event.mana, 0, unit.maxMana);
        this.updateManaFill(unit);
        break;
      }
    }
  }

  private updateMoveTweens(dtMs: number): void {
    for (const [unitId, tween] of this.moveTweens.entries()) {
      tween.elapsedMs += dtMs;
      const t = clamp(tween.elapsedMs / tween.durationMs, 0, 1);
      const x = tween.from.x + (tween.to.x - tween.from.x) * t;
      const z = tween.from.z + (tween.to.z - tween.from.z) * t;
      this.spriteRenderer.moveSpriteTo(unitId, { x, z });
      if (t >= 1) {
        this.moveTweens.delete(unitId);
      }
    }
  }

  private startPulse(unitId: string, intensity: number, durationMs: number): void {
    this.pulseTweens.push({
      unitId,
      elapsedMs: 0,
      durationMs,
      intensity,
    });
  }

  private updatePulseTweens(dtMs: number): void {
    const pulsesById = new Map<string, number>();
    const next: PulseTween[] = [];

    for (const pulse of this.pulseTweens) {
      pulse.elapsedMs += dtMs;
      const t = clamp(pulse.elapsedMs / pulse.durationMs, 0, 1);
      const wave = Math.sin(Math.PI * t);
      const scaleBoost = wave * pulse.intensity;
      const existing = pulsesById.get(pulse.unitId) ?? 0;
      pulsesById.set(pulse.unitId, Math.max(existing, scaleBoost));
      if (t < 1) {
        next.push(pulse);
      }
    }

    this.pulseTweens = next;

    for (const visual of this.unitVisuals.values()) {
      const mesh = this.spriteRenderer.getSpriteMesh(visual.unitId);
      if (!mesh) continue;
      const boost = pulsesById.get(visual.unitId) ?? 0;
      const scale = 1 + boost;
      mesh.scale.set(scale, scale, scale);
    }
  }

  private updateHealthFill(target: UnitVisual): void {
    const ratio = clamp(target.hp / Math.max(1, target.maxHp), 0, 1);
    target.hpFill.style.width = `${Math.round(ratio * 100)}%`;
    if (ratio <= 0.25) {
      target.hpFill.style.background = '#ff4f4f';
    } else if (ratio <= 0.5) {
      target.hpFill.style.background = '#f7be4a';
    } else {
      target.hpFill.style.background = target.team === 'player' ? '#5ddf6c' : '#f36b6b';
    }
  }

  private updateManaFill(target: UnitVisual): void {
    const ratio = clamp(target.mana / Math.max(1, target.maxMana), 0, 1);
    target.manaFill.style.width = `${Math.round(ratio * 100)}%`;
  }

  private spawnAbilityCastEffect(unitId: string, abilityName: string): void {
    const mesh = this.spriteRenderer.getSpriteMesh(unitId);
    if (!mesh) return;

    const world = mesh.position.clone();
    world.y += 1.12;
    const projected = this.projectWorld(world);
    if (!projected.visible) return;

    const ring = document.createElement('div');
    ring.style.cssText = `
      position: absolute;
      left: ${projected.x}px;
      top: ${projected.y}px;
      width: 16px;
      height: 16px;
      border-radius: 999px;
      border: 2px solid rgba(118, 212, 255, 0.98);
      box-shadow: 0 0 16px rgba(90, 178, 255, 0.9);
      transform: translate(-50%, -50%) scale(0.5);
      opacity: 0.95;
      pointer-events: none;
      transition: transform 0.34s ease-out, opacity 0.34s ease-out;
    `;
    this.abilityLayer.appendChild(ring);

    requestAnimationFrame(() => {
      ring.style.transform = 'translate(-50%, -50%) scale(3.1)';
      ring.style.opacity = '0';
    });

    window.setTimeout(() => {
      ring.remove();
    }, 360);

    let labelText = abilityName.trim().toUpperCase();
    if (!labelText) labelText = 'CAST';
    if (labelText.length > 18) {
      labelText = `${labelText.slice(0, 18)}...`;
    }

    const label = document.createElement('div');
    label.textContent = labelText;
    label.style.cssText = `
      position: absolute;
      left: ${projected.x}px;
      top: ${projected.y - 16}px;
      transform: translate(-50%, -60%);
      color: #bce7ff;
      font-family: 'Segoe UI', Arial, sans-serif;
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.6px;
      text-shadow: 0 0 8px rgba(17, 40, 77, 0.95);
      opacity: 0.98;
      pointer-events: none;
      transition: transform 0.4s ease-out, opacity 0.4s ease-out;
    `;
    this.abilityLayer.appendChild(label);

    requestAnimationFrame(() => {
      label.style.transform = 'translate(-50%, -160%)';
      label.style.opacity = '0';
    });

    window.setTimeout(() => {
      label.remove();
    }, 430);
  }

  private spawnDamageNumber(
    unitId: string,
    damage: number,
    kind: 'attack' | 'ability' | 'dot',
  ): void {
    const mesh = this.spriteRenderer.getSpriteMesh(unitId);
    if (!mesh) return;

    const world = mesh.position.clone();
    world.y += 1.15;
    const projected = this.projectWorld(world);
    if (!projected.visible) return;

    const node = document.createElement('div');
    node.textContent = `${Math.max(0, Math.round(damage))}`;
    node.style.cssText = `
      position: absolute;
      left: ${projected.x}px;
      top: ${projected.y}px;
      transform: translate(-50%, -50%);
      color: ${kind === 'ability' ? '#9dd7ff' : kind === 'dot' ? '#ffd27a' : '#ffffff'};
      font-weight: 700;
      font-family: 'Segoe UI', Arial, sans-serif;
      text-shadow: 0 0 6px rgba(0, 0, 0, 0.9);
      opacity: 1;
      transition: transform 0.55s ease-out, opacity 0.55s ease-out;
      pointer-events: none;
      font-size: 14px;
    `;

    this.damageLayer.appendChild(node);

    requestAnimationFrame(() => {
      node.style.transform = 'translate(-50%, -130%)';
      node.style.opacity = '0';
    });

    window.setTimeout(() => {
      node.remove();
    }, 600);
  }

  private updateOverlayPositions(): void {
    for (const visual of this.unitVisuals.values()) {
      const mesh = this.spriteRenderer.getSpriteMesh(visual.unitId);
      if (!mesh || !visual.alive) {
        visual.barRoot.style.display = 'none';
        continue;
      }

      const world = mesh.position.clone();
      world.y += 1.15;
      const projected = this.projectWorld(world);
      if (!projected.visible) {
        visual.barRoot.style.display = 'none';
        continue;
      }

      visual.barRoot.style.display = 'block';
      visual.barRoot.style.left = `${projected.x}px`;
      visual.barRoot.style.top = `${projected.y}px`;
    }
  }

  private projectWorld(world: THREE.Vector3): {
    x: number;
    y: number;
    visible: boolean;
  } {
    const rect = this.canvas.getBoundingClientRect();
    const projected = world.clone().project(this.camera);

    const visible =
      projected.z >= -1 &&
      projected.z <= 1 &&
      projected.x >= -1.2 &&
      projected.x <= 1.2 &&
      projected.y >= -1.2 &&
      projected.y <= 1.2;

    return {
      x: rect.left + (projected.x * 0.5 + 0.5) * rect.width,
      y: rect.top + (-projected.y * 0.5 + 0.5) * rect.height,
      visible,
    };
  }

  private faceUnitsTowardOpponents(): void {
    const teamPositions: Record<CombatTeamId, THREE.Vector3[]> = {
      player: [],
      enemy: [],
    };

    for (const visual of this.unitVisuals.values()) {
      const mesh = this.spriteRenderer.getSpriteMesh(visual.unitId);
      if (!mesh) continue;
      teamPositions[visual.team].push(mesh.position);
    }

    const centroid = (positions: THREE.Vector3[]): THREE.Vector3 | null => {
      if (positions.length === 0) return null;
      const sum = new THREE.Vector3();
      for (const pos of positions) {
        sum.add(pos);
      }
      return sum.divideScalar(positions.length);
    };

    const playerCenter = centroid(teamPositions.player);
    const enemyCenter = centroid(teamPositions.enemy);

    for (const visual of this.unitVisuals.values()) {
      const target = visual.team === 'player' ? enemyCenter : playerCenter;
      if (!target) continue;
      const mesh = this.spriteRenderer.getSpriteMesh(visual.unitId);
      if (!mesh) continue;
      this.spriteRenderer.faceUnitTowardsPoint(visual.unitId, target.x, target.z);
    }
  }

  private cleanup(): void {
    for (const tween of this.moveTweens.values()) {
      void tween;
    }
    this.moveTweens.clear();
    this.pulseTweens = [];
    this.events = [];
    this.eventIndex = 0;
    this.elapsedMs = 0;
    this.endProcessed = false;

    for (const visual of this.unitVisuals.values()) {
      const mesh = this.spriteRenderer.getSpriteMesh(visual.unitId);
      if (mesh) {
        mesh.scale.set(1, 1, 1);
        this.spriteRenderer.setSpriteOpacity(visual.unitId, 1);
      }

      if (visual.team === 'player') {
        this.spriteRenderer.setUnitSpriteState(visual.unitId, 'idle');
        this.spriteRenderer.moveSpriteTo(visual.unitId, {
          x: visual.startWorld.x,
          z: visual.startWorld.z,
        });
      } else if (visual.createdTempSprite) {
        this.spriteRenderer.removeUnitSprite(visual.unitId);
      }

      visual.barRoot.remove();
    }

    this.unitVisuals.clear();
    this.damageLayer.innerHTML = '';
    this.abilityLayer.innerHTML = '';
    this.active = false;
    this.onComplete = undefined;
  }
}
