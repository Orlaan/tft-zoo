import { SceneManager } from './rendering/SceneManager.js';
import { BoardRenderer } from './rendering/BoardRenderer.js';
import { SpriteRenderer } from './rendering/SpriteRenderer.js';
import { InputHandler } from './rendering/InputHandler.js';
import { boardStore } from './state/BoardState.js';
import { hexToWorld } from './grid/HexMath.js';

// Get the canvas element
const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
if (!canvas) throw new Error('Canvas element #game-canvas not found');

// Create the scene manager (scene, camera, renderer, lights, ground)
const sceneManager = new SceneManager(canvas);

// Create the board renderer (adds 28 hex tile meshes to the scene)
const boardRenderer = new BoardRenderer(sceneManager.scene);

// Create the sprite renderer (manages unit billboard sprites)
const spriteRenderer = new SpriteRenderer(sceneManager.scene, sceneManager.camera);

// Create the input handler (hover highlighting + drag-and-drop)
// Kept alive for the lifetime of the app; event listeners are registered in constructor
void new InputHandler(
  sceneManager.camera,
  canvas,
  sceneManager.scene,
  spriteRenderer,
  boardRenderer,
  boardStore,
);

// Place test units on the board
const testUnits = [
  { id: 'unit-lion', type: 'lion', q: 0, r: 0 },
  { id: 'unit-eagle', type: 'eagle', q: 2, r: 1 },
  { id: 'unit-shark', type: 'shark', q: 4, r: 0 },
  { id: 'unit-penguin', type: 'penguin', q: 1, r: 2 },
];

for (const unit of testUnits) {
  boardStore.getState().placeUnit(unit.id, unit.type, unit.q, unit.r);
  const worldPos = hexToWorld({ q: unit.q, r: unit.r });
  spriteRenderer.createUnitSprite(unit.id, unit.type, worldPos);
}

// Start the animation loop
sceneManager.start((_dt: number) => {
  // Keep all sprites facing the camera (billboard effect)
  spriteRenderer.updateBillboards();
});

console.log('TFT Zoo initialized - hex board with animal sprites and drag-and-drop');
