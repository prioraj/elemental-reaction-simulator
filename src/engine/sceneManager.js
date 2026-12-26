/**
 * SceneManager
 * ------------
 * Sets up the Three.js WebGL2 renderer, camera, OrbitControls, multi-light rig,
 * selective-feel UnrealBloomPass post-processing, starry depth backdrop, and the
 * visible 3D containment cube where elemental orbs bounce.
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export const BOUNDS = {
  halfX: 6.2,
  halfY: 3.9,
  halfZ: 4.5
};

const DEFAULT_CAM_POS = new THREE.Vector3(-0.35, 2.25, 19.2);
const DEFAULT_TARGET = new THREE.Vector3(0.7, -0.1, 0);

export class SceneManager {
  constructor(container) {
    this.container = container;
    this.wallFlashes = [];

    // 1. Scene & atmospheric depth fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#070b14');
    this.scene.fog = new THREE.FogExp2('#070b14', 0.022);

    // 2. Perspective camera
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 120);
    this.camera.position.copy(DEFAULT_CAM_POS);

    // 3. Renderer with ACES Filmic tone mapping for rich emissive highlights
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    container.appendChild(this.renderer.domElement);

    // 4. Post-processing composer with subtle bloom so Fire/Electric/Sparks glow smoothly
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.52, // strength: crisp glow without washing out colors
      0.55, // radius
      0.72  // threshold: mostly emissives & VFX bloom
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // 5. OrbitControls (smooth damping; pan disabled so clicks stay predictable)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 26;
    this.controls.target.copy(DEFAULT_TARGET);

    this._camResetLerp = null;

    // 6. Lighting, Environment & Bounding Arena
    this._setupLights();
    this._setupBackdrop();
    this._setupArenaBox();

    // Handle window resizing cleanly
    this._onResize = this.resize.bind(this);
    window.addEventListener('resize', this._onResize);
  }

  _setupLights() {
    // Soft ambient fill using hemisphere light (cool zenith, deep warm-slate ground)
    const hemiLight = new THREE.HemisphereLight('#a9c8ff', '#161b2e', 0.9);
    this.scene.add(hemiLight);

    // Primary directional key light for crisp sphere shading & specular highlights
    const keyLight = new THREE.DirectionalLight('#ffffff', 1.8);
    keyLight.position.set(10, 12, 11);
    this.scene.add(keyLight);

    // Cool rim light from behind-left to carve silhouettes against dark background
    const rimLight = new THREE.DirectionalLight('#60a5fa', 0.95);
    rimLight.position.set(-12, 6, -10);
    this.scene.add(rimLight);

    // Subtle warm bounce from bottom-right
    const bounceLight = new THREE.PointLight('#ffaa66', 1.2, 28, 1.5);
    bounceLight.position.set(7, -6, 6);
    this.scene.add(bounceLight);
  }

  _setupBackdrop() {
    // Procedural gradient starfield & floating dust motes for parallax depth
    const count = 650;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const palette = [
      new THREE.Color('#7ca8ff'),
      new THREE.Color('#b6d4ff'),
      new THREE.Color('#d2a6ff'),
      new THREE.Color('#99ffe0')
    ];

    for (let i = 0; i < count; i++) {
      const radius = 22 + Math.random() * 44;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = radius * Math.cos(phi);

      const c = palette[i % palette.length];
      const bright = 0.4 + Math.random() * 0.6;
      colors[i * 3] = c.r * bright;
      colors[i * 3 + 1] = c.g * bright;
      colors[i * 3 + 2] = c.b * bright;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.16,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    this.starField = new THREE.Points(geo, mat);
    this.scene.add(this.starField);
  }

  _setupArenaBox() {
    const w = BOUNDS.halfX * 2;
    const h = BOUNDS.halfY * 2;
    const d = BOUNDS.halfZ * 2;

    const group = new THREE.Group();

    // Clean luminous wireframe edges marking the exact bounce boundary
    const boxGeo = new THREE.BoxGeometry(w, h, d);
    const edgesGeo = new THREE.EdgesGeometry(boxGeo);
    const edgeMat = new THREE.LineBasicMaterial({
      color: '#4e79c7',
      transparent: true,
      opacity: 0.42
    });
    const edges = new THREE.LineSegments(edgesGeo, edgeMat);
    group.add(edges);

    // Subtle glowing corner L-brackets for a crisp lab containment aesthetic
    const cornerMat = new THREE.MeshBasicMaterial({
      color: '#7ab3ff',
      transparent: true,
      opacity: 0.85
    });
    const cornerGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const node = new THREE.Mesh(cornerGeo, cornerMat);
          node.position.set(sx * BOUNDS.halfX, sy * BOUNDS.halfY, sz * BOUNDS.halfZ);
          group.add(node);
        }
      }
    }

    // Translucent glass floor plane with grid for instant 3D depth perception
    const floorGrid = new THREE.GridHelper(w, 12, '#3a68b8', '#1f3661');
    floorGrid.position.y = -BOUNDS.halfY + 0.01;
    floorGrid.scale.set(1, 1, d / w);
    floorGrid.material.transparent = true;
    floorGrid.material.opacity = 0.38;
    group.add(floorGrid);

    const floorPlaneGeo = new THREE.PlaneGeometry(w, d);
    const floorPlaneMat = new THREE.MeshStandardMaterial({
      color: '#0e172a',
      roughness: 0.85,
      metalness: 0.15,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide
    });
    const floorPlane = new THREE.Mesh(floorPlaneGeo, floorPlaneMat);
    floorPlane.rotation.x = -Math.PI / 2;
    floorPlane.position.y = -BOUNDS.halfY;
    group.add(floorPlane);

    // Dispose temporary BoxGeometry used only to derive edges
    boxGeo.dispose();

    this.arenaGroup = group;
    this.scene.add(group);

    // Pre-create reusable crisp wall-bounce ripple ring geometry
    this._rippleGeo = new THREE.RingGeometry(0.29, 0.34, 36);
  }

  /**
   * Spawns a subtle expanding ring on the exact arena wall where an orb bounced.
   */
  spawnWallRipple(position, axis, sign, colorHex) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });

    const ring = new THREE.Mesh(this._rippleGeo, mat);
    ring.position.copy(position);

    if (axis === 'x') {
      ring.position.x = sign * (BOUNDS.halfX - 0.02);
      ring.rotation.y = Math.PI / 2;
    } else if (axis === 'y') {
      ring.position.y = sign * (BOUNDS.halfY - 0.02);
      ring.rotation.x = Math.PI / 2;
    } else {
      ring.position.z = sign * (BOUNDS.halfZ - 0.02);
    }

    this.scene.add(ring);
    this.wallFlashes.push({ mesh: ring, age: 0, maxAge: 0.45 });
  }

  resetCamera() {
    this._camResetLerp = {
      startPos: this.camera.position.clone(),
      startTarget: this.controls.target.clone(),
      elapsed: 0,
      duration: 0.55
    };
  }

  /**
   * Projects a 3D world position into viewport pixel coordinates for HUD labels.
   */
  projectToScreen(worldPos) {
    const projected = worldPos.clone().project(this.camera);
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    return {
      x: (projected.x * 0.5 + 0.5) * w,
      y: (-projected.y * 0.5 + 0.5) * h,
      visible: projected.z >= -1 && projected.z <= 1
    };
  }

  update(dt, realDt) {
    // Smooth camera reset animation
    if (this._camResetLerp) {
      this._camResetLerp.elapsed += realDt;
      const t = Math.min(1, this._camResetLerp.elapsed / this._camResetLerp.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this._camResetLerp.startPos, DEFAULT_CAM_POS, ease);
      this.controls.target.lerpVectors(this._camResetLerp.startTarget, DEFAULT_TARGET, ease);
      if (t >= 1) this._camResetLerp = null;
    }

    this.controls.update();

    // Gentle starfield rotation for living 3D space feel
    this.starField.rotation.y += realDt * 0.012;
    this.starField.rotation.x += realDt * 0.004;

    // Update wall-bounce ripples
    for (let i = this.wallFlashes.length - 1; i >= 0; i--) {
      const f = this.wallFlashes[i];
      f.age += dt;
      const p = f.age / f.maxAge;
      if (p >= 1) {
        this.scene.remove(f.mesh);
        f.mesh.material.dispose();
        this.wallFlashes.splice(i, 1);
      } else {
        const s = 1 + p * 2.8;
        f.mesh.scale.set(s, s, s);
        f.mesh.material.opacity = (1 - p) * 0.65;
      }
    }
  }

  render() {
    this.composer.render();
  }

  resize() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);
    this.bloomPass.setSize(width, height);
  }

  dispose() {
    window.removeEventListener('resize', this._onResize);
    this.controls.dispose();
    this.renderer.dispose();
  }
}
