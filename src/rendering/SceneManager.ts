import * as THREE from 'three';
import { getGridCenter } from '../grid/HexMath.js';

export class SceneManager {
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly renderer: THREE.WebGLRenderer;
  private clock = new THREE.Clock();
  private onResizeBound: () => void;

  constructor(canvas: HTMLCanvasElement) {
    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb); // sky blue

    // Camera -- fixed isometric-style view at ~45 degrees
    const center = getGridCenter();
    this.camera = new THREE.PerspectiveCamera(
      45,
      canvas.clientWidth / canvas.clientHeight,
      0.1,
      100,
    );
    // Position camera above and behind center, looking down at ~45 degrees
    // LookAt shifted +1.5z to push the board higher on screen (clears bench overlap)
    this.camera.position.set(center.x, 10, center.z + 8);
    this.camera.lookAt(center.x, 0, center.z + 1.5);

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
    });
    this.renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Surface context issues immediately in logs; white-screen symptoms often
    // come from silent WebGL context loss.
    this.renderer.domElement.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      console.error('Main WebGL context lost');
    });

    // Lighting
    this.setupLighting();

    // Ground plane
    this.setupGround(center);

    // Handle resize
    this.onResizeBound = this.onResize.bind(this);
    window.addEventListener('resize', this.onResizeBound);
  }

  private setupLighting(): void {
    // Ambient light for base illumination
    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    this.scene.add(ambient);

    // Directional light for shadows and depth
    const directional = new THREE.DirectionalLight(0xffffff, 0.8);
    directional.position.set(8, 12, 6);
    directional.castShadow = true;
    directional.shadow.mapSize.set(2048, 2048);
    directional.shadow.camera.near = 0.5;
    directional.shadow.camera.far = 50;
    directional.shadow.camera.left = -15;
    directional.shadow.camera.right = 15;
    directional.shadow.camera.top = 15;
    directional.shadow.camera.bottom = -15;
    this.scene.add(directional);
  }

  private setupGround(center: { x: number; z: number }): void {
    const groundGeo = new THREE.PlaneGeometry(30, 30);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x5a8f3c,
      roughness: 1,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(center.x, -0.1, center.z);
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  private onResize(): void {
    const canvas = this.renderer.domElement;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  start(updateCallback: (dt: number) => void): void {
    const animate = (): void => {
      requestAnimationFrame(animate);
      const dt = this.clock.getDelta();
      updateCallback(dt);
      this.renderer.render(this.scene, this.camera);
    };
    animate();
  }

  dispose(): void {
    window.removeEventListener('resize', this.onResizeBound);
  }
}
