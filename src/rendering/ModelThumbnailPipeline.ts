import * as THREE from 'three';
import { getUnitModelPath } from '../data/unitModels.js';
import { loadModelOrNull } from './AssetLoader.js';
import {
  getObjectHeight,
  normalizeUnitModelInstance,
} from './UnitModelUtils.js';

const thumbnailCache = new Map<string, Promise<string | null>>();
let thumbnailQueue: Promise<void> = Promise.resolve();
let sharedRenderer: THREE.WebGLRenderer | null = null;
let sharedCanvas: HTMLCanvasElement | null = null;

function disposeObject3D(object: THREE.Object3D): void {
  object.traverse((entry) => {
    if (!(entry instanceof THREE.Mesh)) return;
    entry.geometry.dispose();
    if (Array.isArray(entry.material)) {
      for (const material of entry.material) {
        material.dispose();
      }
      return;
    }

    entry.material.dispose();
  });
}

function getSharedRenderer(): THREE.WebGLRenderer | null {
  if (sharedRenderer) return sharedRenderer;

  try {
    sharedCanvas = document.createElement('canvas');
    sharedRenderer = new THREE.WebGLRenderer({
      canvas: sharedCanvas,
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    sharedRenderer.outputColorSpace = THREE.SRGBColorSpace;
    sharedRenderer.setPixelRatio(1);
    sharedRenderer.setClearColor(0x000000, 0);
    return sharedRenderer;
  } catch {
    sharedRenderer = null;
    sharedCanvas = null;
    return null;
  }
}

function enqueueThumbnailTask(task: () => Promise<string | null>): Promise<string | null> {
  const run = thumbnailQueue.then(task, task);
  thumbnailQueue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

async function renderThumbnail(defId: string, size: number): Promise<string | null> {
  const modelPath = getUnitModelPath(defId);
  if (!modelPath) return null;

  const model = await loadModelOrNull(modelPath);
  if (!model) return null;

  const scene = new THREE.Scene();
  scene.background = null;

  normalizeUnitModelInstance(model, 1.1);
  model.rotation.y = Math.PI / 6;
  scene.add(model);

  const objectHeight = Math.max(0.75, getObjectHeight(model));
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 20);
  camera.position.set(1.6, objectHeight * 0.9, 2.0);
  camera.lookAt(0, objectHeight * 0.42, 0);

  const hemi = new THREE.HemisphereLight(0xffffff, 0x6f7da2, 0.95);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffffff, 0.85);
  key.position.set(2.5, 3.8, 1.6);
  scene.add(key);

  const fill = new THREE.DirectionalLight(0xffffff, 0.3);
  fill.position.set(-2.1, 1.6, -1.8);
  scene.add(fill);

  const renderer = getSharedRenderer();
  if (!renderer || !sharedCanvas) {
    disposeObject3D(model);
    return null;
  }

  renderer.setSize(size, size, false);
  renderer.clear();
  renderer.render(scene, camera);

  // Verify the render produced visible pixels (not an all-transparent image)
  const gl = renderer.getContext();
  const pixels = new Uint8Array(size * size * 4);
  gl.readPixels(0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  let hasVisiblePixel = false;
  for (let i = 3; i < pixels.length; i += 16) {
    if (pixels[i]! > 10) {
      hasVisiblePixel = true;
      break;
    }
  }
  if (!hasVisiblePixel) {
    disposeObject3D(model);
    return null;
  }

  const thumbnail = sharedCanvas.toDataURL('image/png');

  disposeObject3D(model);

  return thumbnail;
}

/**
 * Build and cache a PNG thumbnail generated from the local 3D unit model.
 */
export function resolveUnitModelThumbnail(
  defId: string,
  size = 96,
): Promise<string | null> {
  const key = `${defId}:${size}`;
  const cached = thumbnailCache.get(key);
  if (cached) return cached;

  const request = enqueueThumbnailTask(() =>
    renderThumbnail(defId, size).catch(() => null),
  );
  thumbnailCache.set(key, request);
  return request;
}
