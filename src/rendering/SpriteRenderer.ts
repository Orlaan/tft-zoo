import * as THREE from 'three';
import type { WorldPos } from '../types/index.js';

/** Size of the sprite plane (slightly smaller than hex radius=1 diameter) */
const SPRITE_SIZE = 1.4;

/** Placeholder animal colors by unit type */
const PLACEHOLDER_COLORS: Record<string, number> = {
  lion: 0xe8a735,
  eagle: 0x8b4513,
  shark: 0x4682b4,
  penguin: 0x2f4f4f,
};

/**
 * SpriteRenderer manages unit sprite meshes in the Three.js scene.
 * Sprites are billboard PlaneGeometry quads that always face the camera.
 */
export class SpriteRenderer {
  private scene: THREE.Scene;
  private camera: THREE.Camera;
  private sprites = new Map<string, THREE.Mesh>();
  private placeholderTextures = new Map<string, THREE.CanvasTexture>();
  private selectionRing: THREE.Mesh | null = null;

  constructor(scene: THREE.Scene, camera: THREE.Camera) {
    this.scene = scene;
    this.camera = camera;
  }

  /**
   * Create a placeholder texture using an OffscreenCanvas.
   * Draws a colored circle with the animal name in white text.
   */
  createPlaceholderTexture(animalName: string, color: number): THREE.CanvasTexture {
    const cached = this.placeholderTextures.get(animalName);
    if (cached) return cached;

    const size = 128;
    const canvas = new OffscreenCanvas(size, size);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not get 2d context from OffscreenCanvas');

    // Clear canvas
    ctx.clearRect(0, 0, size, size);

    // Draw colored circle
    const r = (color >> 16) & 0xff;
    const g = (color >> 8) & 0xff;
    const b = color & 0xff;
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 4, 0, Math.PI * 2);
    ctx.fill();

    // Draw darker border
    ctx.strokeStyle = `rgb(${Math.floor(r * 0.6)}, ${Math.floor(g * 0.6)}, ${Math.floor(b * 0.6)})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - 4, 0, Math.PI * 2);
    ctx.stroke();

    // Draw animal name text
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(animalName, size / 2, size / 2);

    const texture = new THREE.CanvasTexture(canvas as unknown as HTMLCanvasElement);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;

    this.placeholderTextures.set(animalName, texture);
    return texture;
  }

  /**
   * Get the placeholder texture for a unit type.
   * Falls back to a gray placeholder for unknown types.
   */
  private getTextureForType(unitType: string): THREE.CanvasTexture {
    const color = PLACEHOLDER_COLORS[unitType] ?? 0x888888;
    return this.createPlaceholderTexture(unitType, color);
  }

  /**
   * Create a sprite mesh for a unit and add it to the scene.
   * The sprite is a PlaneGeometry billboard with a placeholder texture.
   */
  createUnitSprite(unitId: string, unitType: string, worldPos: WorldPos): THREE.Mesh {
    const texture = this.getTextureForType(unitType);

    const geometry = new THREE.PlaneGeometry(SPRITE_SIZE, SPRITE_SIZE);
    const material = new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      alphaTest: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(worldPos.x, SPRITE_SIZE / 2, worldPos.z);
    mesh.userData = { unitId };

    this.scene.add(mesh);
    this.sprites.set(unitId, mesh);

    return mesh;
  }

  /**
   * Remove a unit sprite from the scene and dispose its resources.
   */
  removeUnitSprite(unitId: string): void {
    const mesh = this.sprites.get(unitId);
    if (!mesh) return;

    this.scene.remove(mesh);
    mesh.geometry.dispose();
    (mesh.material as THREE.MeshBasicMaterial).dispose();
    this.sprites.delete(unitId);
  }

  /**
   * Update all sprite meshes to face the camera (billboard effect).
   * Call this every frame in the animation loop.
   */
  updateBillboards(): void {
    for (const mesh of this.sprites.values()) {
      mesh.quaternion.copy(this.camera.quaternion);
    }
  }

  /**
   * Get a sprite mesh by unit ID.
   */
  getSpriteMesh(unitId: string): THREE.Mesh | null {
    return this.sprites.get(unitId) ?? null;
  }

  /**
   * Get all sprite meshes (for raycasting).
   */
  getAllSpriteMeshes(): THREE.Mesh[] {
    return Array.from(this.sprites.values());
  }

  /**
   * Move a sprite to a new world position (instant snap).
   */
  moveSpriteTo(unitId: string, worldPos: WorldPos): void {
    const mesh = this.sprites.get(unitId);
    if (!mesh) return;
    mesh.position.set(worldPos.x, SPRITE_SIZE / 2, worldPos.z);
  }

  /**
   * Set a sprite's opacity (used for dimming during drag).
   */
  setSpriteOpacity(unitId: string, opacity: number): void {
    const mesh = this.sprites.get(unitId);
    if (!mesh) return;
    const material = mesh.material as THREE.MeshBasicMaterial;
    material.opacity = opacity;
  }

  /**
   * Create a selection ring that lays flat on the hex surface.
   * Position slightly above hex surface to avoid z-fighting.
   */
  createSelectionRing(worldPos: WorldPos): THREE.Mesh {
    const geometry = new THREE.RingGeometry(0.55, 0.7, 32);
    const material = new THREE.MeshBasicMaterial({
      color: 0xffd700,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    });

    const ring = new THREE.Mesh(geometry, material);
    // Lay flat on XZ plane and position slightly above hex surface
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(worldPos.x, 0.02, worldPos.z);

    // Clean up previous selection ring if it exists
    if (this.selectionRing) {
      this.scene.remove(this.selectionRing);
      this.selectionRing.geometry.dispose();
      (this.selectionRing.material as THREE.MeshBasicMaterial).dispose();
    }

    this.selectionRing = ring;
    return ring;
  }

  /**
   * Remove and dispose the active selection ring.
   */
  removeSelectionRing(): void {
    if (this.selectionRing) {
      this.scene.remove(this.selectionRing);
      this.selectionRing.geometry.dispose();
      (this.selectionRing.material as THREE.MeshBasicMaterial).dispose();
      this.selectionRing = null;
    }
  }
}
