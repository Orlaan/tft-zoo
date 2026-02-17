import * as THREE from 'three';
import { getUnitModelPath } from '../data/unitModels.js';
import type { ItemId } from '../data/items.js';
import {
  getItemFallbackIconDataUrl,
  resolveItemIconSource,
} from '../data/itemVisuals.js';
import type { SpriteState } from '../data/spriteManifest.js';
import type { WorldPos } from '../types/index.js';
import { loadModelOrNull, loadTextureOrNull } from './AssetLoader.js';
import {
  getObjectHeight,
  normalizeUnitModelInstance,
} from './UnitModelUtils.js';

const MODEL_TARGET_HEIGHT = 1.15;
const MODEL_MAX_FOOTPRINT_DIAMETER = 1.48;
const UNIT_ITEM_ICON_SIZE = 0.28;
const UNIT_ITEM_ICON_SPACING = 0.24;
const MAX_EQUIPPED_ITEM_ICONS = 3;

const STAR_VISUALS: Record<
  1 | 2 | 3,
  {
    scale: number;
    emissiveColor: number;
    emissiveIntensity: number;
  }
> = {
  1: {
    scale: 1,
    emissiveColor: 0x000000,
    emissiveIntensity: 0,
  },
  2: {
    scale: 1.06,
    emissiveColor: 0x8ad8ff,
    emissiveIntensity: 0.3,
  },
  3: {
    scale: 1.12,
    emissiveColor: 0xffd586,
    emissiveIntensity: 0.45,
  },
};

const PLACEHOLDER_COLORS: Record<string, number> = {
  rabbit: 0xd4a574,
  parrot: 0x2ecc71,
  crab: 0xe74c3c,
  lemming: 0x95a5a6,
  gecko: 0x27ae60,
  hyena: 0xc0843c,
  monkey: 0x8b4513,
  pelican: 0xf0f0f0,
  penguin: 0x2f4f4f,
  zebra: 0xdddddd,
  crocodile: 0x228b22,
  shark: 0x4682b4,
  wolf: 0x708090,
  lion: 0xe8a735,
  gorilla: 0x4a4a4a,
  octopus: 0x8e44ad,
  walrus: 0xa0826e,
  eagle: 0x8b4513,
  whale: 0x1a5276,
  polar_bear: 0xecf0f1,
};

interface UnitRenderEntry {
  unitId: string;
  unitType: string;
  root: THREE.Group;
  bodyRoot: THREE.Group;
  modelToken: number;
  itemToken: number;
  state: SpriteState;
  star: 1 | 2 | 3;
  opacity: number;
  modelHeight: number;
  placeholder: THREE.Mesh | null;
}

type OrientationMode = 'camera' | 'combat';

function cloneMaterial(
  material: THREE.Material | THREE.Material[],
): THREE.Material | THREE.Material[] {
  if (Array.isArray(material)) {
    return material.map((entry) => entry.clone());
  }

  return material.clone();
}

function forEachMaterial(
  object: THREE.Object3D,
  callback: (material: THREE.Material) => void,
): void {
  object.traverse((entry) => {
    if (!(entry instanceof THREE.Mesh || entry instanceof THREE.Sprite)) return;

    const { material } = entry;
    if (Array.isArray(material)) {
      for (const instance of material) {
        callback(instance);
      }
      return;
    }

    callback(material);
  });
}

function assignUnitIdRecursive(object: THREE.Object3D, unitId: string): void {
  object.traverse((entry) => {
    entry.userData.unitId = unitId;
  });
}

function disposeObject3DResources(object: THREE.Object3D): void {
  object.traverse((entry) => {
    if (entry instanceof THREE.Mesh) {
      entry.geometry.dispose();
      const { material } = entry;
      if (Array.isArray(material)) {
        for (const instance of material) {
          instance.dispose();
        }
      } else {
        material.dispose();
      }
      return;
    }

    if (entry instanceof THREE.Sprite) {
      entry.geometry.dispose();
      entry.material.dispose();
    }
  });
}

function buildPlaceholderColor(unitType: string): number {
  return PLACEHOLDER_COLORS[unitType] ?? 0x777777;
}

function getStarVisual(star: number): (typeof STAR_VISUALS)[1 | 2 | 3] {
  if (star === 2 || star === 3) {
    return STAR_VISUALS[star];
  }
  return STAR_VISUALS[1];
}

/**
 * SpriteRenderer now renders real unit 3D models, while preserving the
 * existing API used by game systems and interaction code.
 */
export class SpriteRenderer {
  private scene: THREE.Scene;
  private camera: THREE.Camera;
  private facingTarget = new THREE.Vector3();
  private units = new Map<string, UnitRenderEntry>();
  private unitItemMeshes = new Map<string, THREE.Sprite[]>();
  private selectionRing: THREE.Mesh | null = null;
  private orientationMode: OrientationMode = 'camera';

  constructor(scene: THREE.Scene, camera: THREE.Camera) {
    this.scene = scene;
    this.camera = camera;
  }

  private createPlaceholderBody(unitType: string, opacity = 1): THREE.Mesh {
    const geometry = new THREE.CapsuleGeometry(0.24, 0.58, 4, 8);
    const material = new THREE.MeshStandardMaterial({
      color: buildPlaceholderColor(unitType),
      roughness: 0.72,
      metalness: 0.08,
      transparent: opacity < 1,
      opacity,
      flatShading: true,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.position.y = 0.55;
    return mesh;
  }

  private async loadAndAttachModel(unitId: string): Promise<void> {
    const entry = this.units.get(unitId);
    if (!entry) return;

    const token = entry.modelToken + 1;
    entry.modelToken = token;

    const modelPath = getUnitModelPath(entry.unitType);
    const model = await loadModelOrNull(modelPath);

    const current = this.units.get(unitId);
    if (!current || current.modelToken !== token || !model) return;

    normalizeUnitModelInstance(
      model,
      MODEL_TARGET_HEIGHT,
      MODEL_MAX_FOOTPRINT_DIAMETER,
    );
    model.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.material = cloneMaterial(object.material);
      object.castShadow = true;
      object.receiveShadow = true;
    });

    for (const child of [...current.bodyRoot.children]) {
      current.bodyRoot.remove(child);
      disposeObject3DResources(child);
    }

    current.placeholder = null;
    current.bodyRoot.add(model);
    assignUnitIdRecursive(current.root, unitId);
    current.modelHeight = Math.max(0.72, getObjectHeight(model));
    this.applyVisualStyle(current);
    this.repositionUnitItemSprites(unitId);
  }

  private applyVisualStyle(entry: UnitRenderEntry): void {
    const starLook = getStarVisual(entry.star);
    const stateFlash =
      entry.state === 'attack'
        ? { color: 0xffffff, intensity: 0.35 }
        : entry.state === 'death'
          ? { color: 0x111111, intensity: 0.08 }
          : {
              color: starLook.emissiveColor,
              intensity: starLook.emissiveIntensity,
            };

    entry.bodyRoot.scale.setScalar(starLook.scale);

    forEachMaterial(entry.bodyRoot, (material) => {
      material.transparent = entry.opacity < 1;
      material.opacity = entry.opacity;
      material.needsUpdate = true;

      const litMaterial = material as THREE.MeshStandardMaterial;
      if (litMaterial.emissive) {
        litMaterial.emissive.setHex(stateFlash.color);
        litMaterial.emissiveIntensity = stateFlash.intensity;
      }
    });
  }

  private nextUnitItemToken(unitId: string): number {
    const entry = this.units.get(unitId);
    if (!entry) return 0;
    entry.itemToken += 1;
    return entry.itemToken;
  }

  private async loadItemIconTexture(itemId: ItemId): Promise<THREE.Texture> {
    const source = await resolveItemIconSource(itemId);
    const resolvedTexture = await loadTextureOrNull(source);
    if (resolvedTexture) return resolvedTexture;

    const fallbackTexture = await loadTextureOrNull(
      getItemFallbackIconDataUrl(itemId),
    );
    if (fallbackTexture) return fallbackTexture;

    const canvas = new OffscreenCanvas(32, 32);
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not get 2d context for item icon fallback');
    }
    context.fillStyle = '#7f8fa6';
    context.fillRect(0, 0, 32, 32);

    const texture = new THREE.CanvasTexture(canvas as unknown as HTMLCanvasElement);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.NearestFilter;
    texture.needsUpdate = true;
    return texture;
  }

  private clearUnitItemMeshes(unitId: string): void {
    const icons = this.unitItemMeshes.get(unitId);
    if (!icons) return;

    const entry = this.units.get(unitId);
    for (const icon of icons) {
      if (entry) {
        entry.root.remove(icon);
      }
      icon.geometry.dispose();
      icon.material.dispose();
    }

    this.unitItemMeshes.delete(unitId);
  }

  private repositionUnitItemSprites(unitId: string): void {
    const icons = this.unitItemMeshes.get(unitId);
    const entry = this.units.get(unitId);
    if (!icons || !entry) return;

    const y = entry.modelHeight * getStarVisual(entry.star).scale + 0.22;
    const startX = -((icons.length - 1) * UNIT_ITEM_ICON_SPACING) / 2;
    icons.forEach((icon, index) => {
      icon.position.set(startX + index * UNIT_ITEM_ICON_SPACING, y, 0);
    });
  }

  private async applyUnitItemIcons(
    unitId: string,
    itemIds: readonly ItemId[],
  ): Promise<void> {
    const entry = this.units.get(unitId);
    if (!entry) return;

    const token = this.nextUnitItemToken(unitId);
    const textures: THREE.Texture[] = [];

    for (const itemId of itemIds) {
      const texture = await this.loadItemIconTexture(itemId);
      const current = this.units.get(unitId);
      if (!current || current.itemToken !== token) return;
      textures.push(texture);
    }

    const current = this.units.get(unitId);
    if (!current || current.itemToken !== token) return;
    this.clearUnitItemMeshes(unitId);

    if (textures.length === 0) return;

    const y = current.modelHeight * getStarVisual(current.star).scale + 0.22;
    const startX = -((textures.length - 1) * UNIT_ITEM_ICON_SPACING) / 2;
    const icons: THREE.Sprite[] = [];
    for (let index = 0; index < textures.length; index++) {
      const texture = textures[index];
      if (!texture) continue;

      const material = new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        depthWrite: false,
      });
      const icon = new THREE.Sprite(material);
      icon.scale.set(UNIT_ITEM_ICON_SIZE, UNIT_ITEM_ICON_SIZE, 1);
      icon.position.set(startX + index * UNIT_ITEM_ICON_SPACING, y, 0);
      icon.renderOrder = 3;
      icon.userData.unitId = unitId;
      icon.userData.equippedItemId = itemIds[index];
      current.root.add(icon);
      icons.push(icon);
    }

    this.unitItemMeshes.set(unitId, icons);
  }

  createUnitSprite(
    unitId: string,
    unitType: string,
    worldPos: WorldPos,
    itemIds: readonly ItemId[] = [],
  ): THREE.Object3D {
    const root = new THREE.Group();
    root.position.set(worldPos.x, 0, worldPos.z);
    root.userData.unitId = unitId;

    const bodyRoot = new THREE.Group();
    root.add(bodyRoot);

    const placeholder = this.createPlaceholderBody(unitType, 1);
    bodyRoot.add(placeholder);

    const entry: UnitRenderEntry = {
      unitId,
      unitType,
      root,
      bodyRoot,
      modelToken: 0,
      itemToken: 0,
      state: 'idle',
      star: 1,
      opacity: 1,
      modelHeight: 0.82,
      placeholder,
    };

    assignUnitIdRecursive(root, unitId);
    this.scene.add(root);
    this.units.set(unitId, entry);

    void this.loadAndAttachModel(unitId);
    if (itemIds.length > 0) {
      this.setUnitItems(unitId, itemIds);
    }

    return root;
  }

  removeUnitSprite(unitId: string): void {
    const entry = this.units.get(unitId);
    if (!entry) return;

    this.clearUnitItemMeshes(unitId);
    this.scene.remove(entry.root);
    disposeObject3DResources(entry.root);
    this.units.delete(unitId);
  }

  setOrientationMode(mode: OrientationMode): void {
    this.orientationMode = mode;
  }

  faceUnitTowardsUnit(unitId: string, targetUnitId: string): void {
    const source = this.units.get(unitId);
    const target = this.units.get(targetUnitId);
    if (!source || !target) return;
    this.faceEntryTowardsPoint(source, target.root.position.x, target.root.position.z);
  }

  faceUnitTowardsPoint(unitId: string, targetX: number, targetZ: number): void {
    const entry = this.units.get(unitId);
    if (!entry) return;
    this.faceEntryTowardsPoint(entry, targetX, targetZ);
  }

  updateBillboards(): void {
    if (this.orientationMode !== 'camera') {
      return;
    }

    for (const entry of this.units.values()) {
      this.faceEntryTowardsPoint(
        entry,
        this.camera.position.x,
        this.camera.position.z,
      );
      // Flip 180° so models face the camera rather than looking away from it.
      // Combat-mode facing (lookAt enemy) does NOT apply this flip.
      entry.root.rotation.y += Math.PI;
    }
  }

  getSpriteMesh(unitId: string): THREE.Object3D | null {
    return this.units.get(unitId)?.root ?? null;
  }

  getAllSpriteMeshes(): THREE.Object3D[] {
    return Array.from(this.units.values(), (entry) => entry.root);
  }

  moveSpriteTo(unitId: string, worldPos: WorldPos): void {
    const entry = this.units.get(unitId);
    if (!entry) return;
    entry.root.position.set(worldPos.x, 0, worldPos.z);
  }

  setUnitItems(unitId: string, itemIds: readonly ItemId[]): void {
    if (!this.units.has(unitId)) return;
    void this.applyUnitItemIcons(unitId, itemIds.slice(0, MAX_EQUIPPED_ITEM_ICONS));
  }

  setSpriteOpacity(unitId: string, opacity: number): void {
    const entry = this.units.get(unitId);
    if (!entry) return;
    entry.opacity = THREE.MathUtils.clamp(opacity, 0, 1);
    this.applyVisualStyle(entry);
  }

  createSelectionRing(worldPos: WorldPos): THREE.Mesh {
    const geometry = new THREE.RingGeometry(0.56, 0.72, 32);
    const material = new THREE.MeshBasicMaterial({
      color: 0xffd700,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
    });

    const ring = new THREE.Mesh(geometry, material);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(worldPos.x, 0.02, worldPos.z);

    if (this.selectionRing) {
      this.scene.remove(this.selectionRing);
      this.selectionRing.geometry.dispose();
      const previousMaterial = this.selectionRing.material;
      if (Array.isArray(previousMaterial)) {
        for (const material of previousMaterial) {
          material.dispose();
        }
      } else {
        previousMaterial.dispose();
      }
    }

    this.selectionRing = ring;
    return ring;
  }

  removeSelectionRing(): void {
    if (!this.selectionRing) return;
    this.scene.remove(this.selectionRing);
    this.selectionRing.geometry.dispose();
    const material = this.selectionRing.material;
    if (Array.isArray(material)) {
      for (const entry of material) {
        entry.dispose();
      }
    } else {
      material.dispose();
    }
    this.selectionRing = null;
  }

  getSpriteCount(): number {
    return this.units.size;
  }

  setUnitSpriteState(unitId: string, state: SpriteState): void {
    const entry = this.units.get(unitId);
    if (!entry) return;
    entry.state = state;
    this.applyVisualStyle(entry);
  }

  updateSpriteTexture(unitId: string, _unitType: string, starLevel: 1 | 2 | 3): void {
    const entry = this.units.get(unitId);
    if (!entry) return;
    entry.star = starLevel === 2 || starLevel === 3 ? starLevel : 1;
    this.applyVisualStyle(entry);
    this.repositionUnitItemSprites(unitId);
  }

  /**
   * Create a light-weight ghost object used while dragging units.
   */
  createDragGhost(unitType: string): THREE.Object3D {
    const ghost = new THREE.Group();
    const body = this.createPlaceholderBody(unitType, 0.45);
    ghost.add(body);
    ghost.userData.dragGhost = true;
    return ghost;
  }

  disposeDragGhost(ghost: THREE.Object3D): void {
    disposeObject3DResources(ghost);
  }

  private faceEntryTowardsPoint(
    entry: UnitRenderEntry,
    targetX: number,
    targetZ: number,
  ): void {
    const dx = targetX - entry.root.position.x;
    const dz = targetZ - entry.root.position.z;
    if (Math.abs(dx) < 0.0001 && Math.abs(dz) < 0.0001) return;

    this.facingTarget.set(targetX, entry.root.position.y, targetZ);
    entry.root.lookAt(this.facingTarget);
  }
}
