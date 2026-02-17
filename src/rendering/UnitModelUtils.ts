import * as THREE from 'three';

const TMP_BOUNDS = new THREE.Box3();
const TMP_SIZE = new THREE.Vector3();
const TMP_CENTER = new THREE.Vector3();

function hasFiniteBounds(bounds: THREE.Box3): boolean {
  return Number.isFinite(bounds.min.x) && Number.isFinite(bounds.max.x);
}

/**
 * Normalize a model so its feet rest on y=0, while respecting height and footprint caps.
 * Keeps the model centered on x/z for predictable board placement.
 */
export function normalizeUnitModelInstance(
  model: THREE.Object3D,
  targetHeight = 1.15,
  maxFootprintDiameter = Number.POSITIVE_INFINITY,
): void {
  // Force-update all world matrices (critical for freshly-cloned SkinnedMesh
  // models whose bone matrices may be stale).
  model.updateMatrixWorld(true);

  // precise=true iterates actual vertex positions through bone transforms,
  // giving correct bounds for SkinnedMesh models (e.g. the rabbit skeleton).
  TMP_BOUNDS.setFromObject(model, true);
  if (!hasFiniteBounds(TMP_BOUNDS)) return;

  TMP_BOUNDS.getSize(TMP_SIZE);
  if (TMP_SIZE.y <= 0.0001) return;

  const heightScale = targetHeight / TMP_SIZE.y;
  const footprintDiameter = Math.hypot(TMP_SIZE.x, TMP_SIZE.z);
  const footprintScale =
    Number.isFinite(maxFootprintDiameter) && footprintDiameter > 0.0001
      ? maxFootprintDiameter / footprintDiameter
      : Number.POSITIVE_INFINITY;

  const scale = Math.min(heightScale, footprintScale);
  if (!Number.isFinite(scale) || scale <= 0) return;
  model.scale.multiplyScalar(scale);

  model.updateMatrixWorld(true);
  TMP_BOUNDS.setFromObject(model, true);
  TMP_BOUNDS.getCenter(TMP_CENTER);

  model.position.x -= TMP_CENTER.x;
  model.position.z -= TMP_CENTER.z;
  model.position.y -= TMP_BOUNDS.min.y;
}

/**
 * Compute world-space object height from bounds.
 */
export function getObjectHeight(object: THREE.Object3D): number {
  object.updateMatrixWorld(true);
  TMP_BOUNDS.setFromObject(object, true);
  if (!hasFiniteBounds(TMP_BOUNDS)) return 0;

  TMP_BOUNDS.getSize(TMP_SIZE);
  return TMP_SIZE.y;
}
