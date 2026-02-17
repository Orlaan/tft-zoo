import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';

const textureCache = new Map<string, THREE.Texture>();
const textureLoader = new THREE.TextureLoader();
const modelTemplateCache = new Map<string, THREE.Object3D>();
const modelLoadPromises = new Map<string, Promise<THREE.Object3D>>();
const gltfLoader = new GLTFLoader();
const HTTP_PATTERN = /^https?:\/\//i;

export interface TextureNormalizationOptions {
  minFilter?: THREE.MinificationTextureFilter;
  magFilter?: THREE.MagnificationTextureFilter;
}

/**
 * Convert a relative project asset path to a Vite-served public path.
 * Examples:
 * - "assets/sprites/animals/rabbit/idle.png" -> "/assets/sprites/animals/rabbit/idle.png"
 * - "/assets/sprites/animals/rabbit/idle.png" -> "/assets/sprites/animals/rabbit/idle.png"
 */
export function normalizeTexturePath(path: string): string {
  const normalized = path.replace(/\\/g, '/').trim();
  if (normalized.length === 0) {
    throw new Error('Texture path cannot be empty');
  }

  if (HTTP_PATTERN.test(normalized)) {
    return normalized;
  }

  if (normalized.startsWith('/')) {
    return normalized;
  }

  return `/${normalized}`;
}

/**
 * Apply common texture settings used by board sprites.
 */
export function normalizeTexture(
  texture: THREE.Texture,
  options?: TextureNormalizationOptions,
): THREE.Texture {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = options?.minFilter ?? THREE.LinearFilter;
  texture.magFilter = options?.magFilter ?? THREE.NearestFilter;
  texture.needsUpdate = true;
  return texture;
}

/**
 * Load a texture from a path, returning a cached version if available.
 * Sets color space to SRGB and uses NearestFilter for crisp pixel art.
 */
export function loadTexture(path: string): Promise<THREE.Texture> {
  const normalizedPath = normalizeTexturePath(path);
  const cached = textureCache.get(normalizedPath);
  if (cached) return Promise.resolve(cached);

  return new Promise<THREE.Texture>((resolve, reject) => {
    textureLoader.load(
      normalizedPath,
      (texture) => {
        const normalized = normalizeTexture(texture);
        textureCache.set(normalizedPath, normalized);
        resolve(normalized);
      },
      undefined,
      (error) => {
        reject(error);
      },
    );
  });
}

/**
 * Dispose a cached texture and free GPU memory.
 */
export function disposeTexture(path: string): void {
  const normalizedPath = normalizeTexturePath(path);
  const texture = textureCache.get(normalizedPath);
  if (texture) {
    texture.dispose();
    textureCache.delete(normalizedPath);
  }
}

/**
 * Synchronous cache lookup for a previously loaded texture.
 */
export function getTexture(path: string): THREE.Texture | undefined {
  const normalizedPath = normalizeTexturePath(path);
  return textureCache.get(normalizedPath);
}

/**
 * Try-load variant used by manifest pipeline. Returns null if load fails
 * or if path is absent, allowing callers to fallback to placeholders.
 */
export async function loadTextureOrNull(
  path: string | null | undefined,
): Promise<THREE.Texture | null> {
  if (!path) return null;

  try {
    return await loadTexture(path);
  } catch {
    return null;
  }
}

/**
 * Convert a relative project asset path to a Vite-served public path for models.
 * Mirrors texture path normalization behavior.
 */
export function normalizeModelPath(path: string): string {
  const normalized = path.replace(/\\/g, '/').trim();
  if (normalized.length === 0) {
    throw new Error('Model path cannot be empty');
  }

  if (HTTP_PATTERN.test(normalized)) {
    return normalized;
  }

  if (normalized.startsWith('/')) {
    return normalized;
  }

  return `/${normalized}`;
}

function cloneMaterial(
  material: THREE.Material | THREE.Material[],
): THREE.Material | THREE.Material[] {
  if (Array.isArray(material)) {
    return material.map((entry) => entry.clone());
  }

  return material.clone();
}

function cloneModelForInstance(template: THREE.Object3D): THREE.Object3D {
  const cloned = cloneSkeleton(template);

  cloned.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry = object.geometry.clone();
    object.material = cloneMaterial(object.material);
    object.castShadow = true;
    object.receiveShadow = true;
  });

  return cloned;
}

/**
 * Load a GLB/GLTF model and return a deep-cloned instance suitable for scene use.
 * The source template is cached; each call gets independent geometry/material instances.
 */
export async function loadModel(path: string): Promise<THREE.Object3D> {
  const normalizedPath = normalizeModelPath(path);
  const cachedTemplate = modelTemplateCache.get(normalizedPath);
  if (cachedTemplate) {
    return cloneModelForInstance(cachedTemplate);
  }

  const inFlight = modelLoadPromises.get(normalizedPath);
  if (inFlight) {
    const template = await inFlight;
    return cloneModelForInstance(template);
  }

  const request = new Promise<THREE.Object3D>((resolve, reject) => {
    gltfLoader.load(
      normalizedPath,
      (gltf) => {
        modelTemplateCache.set(normalizedPath, gltf.scene);
        resolve(gltf.scene);
      },
      undefined,
      (error) => {
        reject(error);
      },
    );
  });

  modelLoadPromises.set(normalizedPath, request);

  try {
    const template = await request;
    return cloneModelForInstance(template);
  } finally {
    modelLoadPromises.delete(normalizedPath);
  }
}

/**
 * Try-load variant for models. Returns null on missing path or load failure.
 */
export async function loadModelOrNull(
  path: string | null | undefined,
): Promise<THREE.Object3D | null> {
  if (!path) return null;

  try {
    return await loadModel(path);
  } catch {
    return null;
  }
}
