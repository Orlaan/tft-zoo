import * as THREE from 'three';
import { SceneManager } from './rendering/SceneManager.js';
import { BoardRenderer } from './rendering/BoardRenderer.js';

// Get the canvas element
const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
if (!canvas) throw new Error('Canvas element #game-canvas not found');

// Create the scene manager (scene, camera, renderer, lights, ground)
const sceneManager = new SceneManager(canvas);

// Create the board renderer (adds 28 hex tile meshes to the scene)
const boardRenderer = new BoardRenderer(sceneManager.scene);

// Raycaster for hover detection
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
const hexTileMeshes = boardRenderer.getHexTileMeshes();

// Pointer move handler for hex hover highlighting
canvas.addEventListener('pointermove', (event: PointerEvent) => {
  // Normalize mouse coordinates using canvas bounding rect (not window)
  const rect = canvas.getBoundingClientRect();
  mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

  // Raycast against hex tile meshes
  raycaster.setFromCamera(mouse, sceneManager.camera);
  const intersects = raycaster.intersectObjects(hexTileMeshes);

  if (intersects.length > 0) {
    const hitTile = intersects[0]!.object as THREE.Mesh;
    boardRenderer.highlightHex(hitTile);
  } else {
    boardRenderer.highlightHex(null);
  }
});

// Start the animation loop
sceneManager.start((_dt: number) => {
  // Update callback -- billboard updates will come in Plan 02
});

console.log('TFT Zoo initialized - 4x7 hex board rendered');
