import * as THREE from 'three';

const textureCache = new Map<string, THREE.Texture>();
const loader = new THREE.TextureLoader();

/**
 * Load a texture from a path, returning a cached version if available.
 * Sets color space to SRGB and uses NearestFilter for crisp pixel art.
 */
export function loadTexture(path: string): Promise<THREE.Texture> {
  const cached = textureCache.get(path);
  if (cached) return Promise.resolve(cached);

  return new Promise<THREE.Texture>((resolve, reject) => {
    loader.load(
      path,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.minFilter = THREE.LinearFilter;
        texture.magFilter = THREE.NearestFilter;
        textureCache.set(path, texture);
        resolve(texture);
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
  const texture = textureCache.get(path);
  if (texture) {
    texture.dispose();
    textureCache.delete(path);
  }
}

/**
 * Synchronous cache lookup for a previously loaded texture.
 */
export function getTexture(path: string): THREE.Texture | undefined {
  return textureCache.get(path);
}
