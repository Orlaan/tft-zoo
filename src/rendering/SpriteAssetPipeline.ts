import type * as THREE from 'three';
import {
  getUnitSpriteManifestEntry,
  type SpriteState,
} from '../data/spriteManifest.js';
import { loadTextureOrNull } from './AssetLoader.js';

const STATE_FALLBACK_ORDER: Record<SpriteState, SpriteState[]> = {
  idle: ['idle'],
  attack: ['attack', 'idle'],
  death: ['death', 'idle'],
};

/**
 * Get manifest entry for a unit defId.
 */
export function getUnitSpriteSpec(defId: string) {
  return getUnitSpriteManifestEntry(defId);
}

/**
 * Resolve the best-available sprite path for a unit and requested state.
 * Falls back to idle for missing attack/death path entries.
 */
export function resolveUnitSpritePath(
  defId: string,
  state: SpriteState = 'idle',
): string | null {
  const spec = getUnitSpriteManifestEntry(defId);
  if (!spec) return null;

  for (const candidate of STATE_FALLBACK_ORDER[state]) {
    const clip = spec.clips[candidate];
    if (clip?.path) {
      return clip.path;
    }
  }

  return null;
}

/**
 * Returns true when manifest indicates this state is covered by source assets.
 */
export function hasSpriteStateCoverage(
  defId: string,
  state: SpriteState,
): boolean {
  const spec = getUnitSpriteManifestEntry(defId);
  if (!spec) return false;
  return spec.coverage[state];
}

/**
 * Load sprite texture for a unit/state from the manifest.
 * Returns null on missing path or failed load so renderers can fallback.
 */
export async function loadUnitSpriteTexture(
  defId: string,
  state: SpriteState = 'idle',
): Promise<THREE.Texture | null> {
  const spec = getUnitSpriteManifestEntry(defId);
  if (!spec) return null;

  for (const candidate of STATE_FALLBACK_ORDER[state]) {
    const path = spec.clips[candidate]?.path ?? null;
    const texture = await loadTextureOrNull(path);
    if (texture) {
      return texture;
    }
  }

  return null;
}
