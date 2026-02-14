import * as THREE from 'three';
import { getAllHexCoords, hexToWorld } from '../grid/HexMath.js';
import { DEFAULT_GRID_CONFIG } from '../grid/types.js';

const HEX_HEIGHT = 0.15;

export class BoardRenderer {
  private tileMap = new Map<string, THREE.Mesh>();
  private highlightedTile: THREE.Mesh | null = null;
  private sharedGeometry: THREE.CylinderGeometry;
  private baseMaterial: THREE.MeshStandardMaterial;

  constructor(scene: THREE.Scene) {
    // Shared geometry for all hex tiles
    this.sharedGeometry = new THREE.CylinderGeometry(
      DEFAULT_GRID_CONFIG.hexRadius,
      DEFAULT_GRID_CONFIG.hexRadius,
      HEX_HEIGHT,
      6,
    );

    // Base material (cloned per tile for independent emissive)
    this.baseMaterial = new THREE.MeshStandardMaterial({
      color: 0x4a7c3f,
      roughness: 0.8,
      metalness: 0.1,
      flatShading: true,
    });

    // Create all hex tile meshes
    const coords = getAllHexCoords();
    for (const coord of coords) {
      const worldPos = hexToWorld(coord);
      const material = this.baseMaterial.clone();
      const mesh = new THREE.Mesh(this.sharedGeometry, material);

      // Flat-top orientation: rotate 30 degrees on Y axis
      mesh.rotation.y = Math.PI / 6;

      // Position tile: top surface at y=0
      mesh.position.set(worldPos.x, -HEX_HEIGHT / 2, worldPos.z);

      // Enable shadows
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      // Store hex coordinate reference (no game state in userData)
      mesh.userData = { hexQ: coord.q, hexR: coord.r };

      const key = `${coord.q},${coord.r}`;
      this.tileMap.set(key, mesh);
      scene.add(mesh);
    }
  }

  /**
   * Highlight a hex tile with green emissive glow.
   * Pass null to clear all highlights.
   */
  highlightHex(tileMesh: THREE.Mesh | null): void {
    // Reset previous highlight
    if (this.highlightedTile && this.highlightedTile !== tileMesh) {
      const mat = this.highlightedTile.material as THREE.MeshStandardMaterial;
      mat.emissive.set(0x000000);
      mat.emissiveIntensity = 0;
    }

    // Apply new highlight
    if (tileMesh) {
      const mat = tileMesh.material as THREE.MeshStandardMaterial;
      mat.emissive.set(0x88ff88);
      mat.emissiveIntensity = 0.4;
    }

    this.highlightedTile = tileMesh;
  }

  /**
   * Get all hex tile meshes (needed for raycasting).
   */
  getHexTileMeshes(): THREE.Mesh[] {
    return Array.from(this.tileMap.values());
  }

  /**
   * Lookup a tile mesh by hex coordinate.
   */
  getTileMeshAt(q: number, r: number): THREE.Mesh | null {
    return this.tileMap.get(`${q},${r}`) ?? null;
  }
}
