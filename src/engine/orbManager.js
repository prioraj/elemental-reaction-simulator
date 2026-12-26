/**
 * OrbManager
 * ----------
 * Creates, animates, and manages the 7 distinct elemental 3D spheres.
 * Uses procedural HTML5 Canvas textures for crisp mineral/organic surface detail
 * without relying on external image files.
 */

import * as THREE from 'three';
import { ELEMENTS, ELEMENT_BY_ID } from '../config/elements.js';
import { BOUNDS } from './sceneManager.js';

export const BASE_RADIUS = 0.68;

function createNoiseBumpTexture(seed = 1, contrast = 1) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);

  let s = seed * 9301 + 49297;
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };

  for (let i = 0; i < img.data.length; i += 4) {
    const px = (i / 4) % size;
    const py = Math.floor(i / 4 / size);
    // Layered sine ripples + subtle grain for smooth procedural texture
    const wave =
      Math.sin((px / size) * Math.PI * 8 + seed) * Math.cos((py / size) * Math.PI * 6 - seed) * 0.5 +
      Math.sin(((px + py) / size) * Math.PI * 10) * 0.25;
    const grain = (rand() - 0.5) * 0.55;
    const v = Math.max(0, Math.min(255, Math.floor((0.5 + (wave * 0.45 + grain) * contrast) * 255)));
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }

  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createEarthAlbedoTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#bd8c42';
  ctx.fillRect(0, 0, size, size);

  // Subtle sedimentary bands & pebble patches so Earth unmistakably reads as stone/soil
  for (let i = 0; i < 60; i++) {
    const y = (i / 60) * size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(92, 62, 24, 0.24)' : 'rgba(228, 190, 108, 0.2)';
    ctx.fillRect(0, y, size, 2 + (i % 5));
  }
  let s = 42;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 140; i++) {
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 3 + rand() * 11, 0, Math.PI * 2);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(72, 48, 18, 0.26)' : 'rgba(235, 200, 120, 0.22)';
    ctx.fill();
  }

  return new THREE.CanvasTexture(canvas);
}

function createGlowSpriteTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.95)');
  grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.42)');
  grad.addColorStop(0.6, 'rgba(255, 255, 255, 0.10)');
  grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

export class OrbManager {
  constructor(scene) {
    this.scene = scene;
    this.orbs = [];
    this.nextId = 1;
    this.hoveredOrb = null;

    // Shared geometries & procedural textures
    this.sphereGeo = new THREE.SphereGeometry(BASE_RADIUS, 44, 32);
    this.innerCoreGeo = new THREE.SphereGeometry(BASE_RADIUS * 0.42, 20, 16);
    this.ringGeo = new THREE.TorusGeometry(BASE_RADIUS * 1.24, 0.025, 10, 48);
    this.hoverRingGeo = new THREE.TorusGeometry(BASE_RADIUS * 1.42, 0.04, 12, 48);

    this.earthTex = createEarthAlbedoTexture();
    this.earthBump = createNoiseBumpTexture(3, 0.9);
    this.subtleBump = createNoiseBumpTexture(7, 0.35);
    this.glowTex = createGlowSpriteTexture();

    // Shared hover highlight ring that follows the currently hovered orb
    this.hoverRing = new THREE.Mesh(
      this.hoverRingGeo,
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.85,
        depthWrite: false
      })
    );
    this.hoverRing.visible = false;
    this.scene.add(this.hoverRing);
  }

  /**
   * Spawns the default balanced set of 7 orbs (one of each element) nicely
   * spaced around the 3D arena with slow random velocities.
   */
  spawnDefaultSet() {
    this.clearAll();
    const presets = [
      { id: 'fire', pos: [-3.4, 1.3, 0.8] },
      { id: 'water', pos: [-0.8, 0.6, 1.4] },
      { id: 'ice', pos: [-2.6, -1.6, -0.7] },
      { id: 'electric', pos: [1.4, -1.5, 1.1] },
      { id: 'wind', pos: [3.2, 1.5, -0.6] },
      { id: 'earth', pos: [0.8, 2.0, -1.8] },
      { id: 'nature', pos: [3.6, -1.2, -1.1] }
    ];

    presets.forEach(({ id, pos }) => {
      this.spawnOrb(id, new THREE.Vector3(...pos));
    });
  }

  /**
   * Creates a single elemental orb with tailored PBR visuals and slow drift velocity.
   */
  spawnOrb(elementId, position = null, velocity = null) {
    const def = ELEMENT_BY_ID[elementId] || ELEMENTS[0];
    const group = new THREE.Group();

    const matOpts = {
      color: new THREE.Color(def.color),
      emissive: new THREE.Color(def.emissive),
      emissiveIntensity: def.material.emissiveIntensity,
      roughness: def.material.roughness,
      metalness: def.material.metalness,
      transparent: def.material.transparent,
      opacity: def.material.opacity
    };

    if (def.id === 'earth') {
      matOpts.map = this.earthTex;
      matOpts.bumpMap = this.earthBump;
      matOpts.bumpScale = 0.06;
    } else if (def.id === 'ice' || def.id === 'water') {
      matOpts.clearcoat = def.material.clearcoat ?? 0.9;
      matOpts.clearcoatRoughness = def.material.clearcoatRoughness ?? 0.1;
      matOpts.bumpMap = this.subtleBump;
      matOpts.bumpScale = 0.014;
    } else if (def.id === 'nature') {
      matOpts.bumpMap = this.subtleBump;
      matOpts.bumpScale = 0.022;
    }

    const material = new THREE.MeshPhysicalMaterial(matOpts);
    const mesh = new THREE.Mesh(this.sphereGeo, material);
    group.add(mesh);

    // Subtle soft glow halo sprite (strongest on Fire, Electric, Ice, and Nature)
    const glowScale = def.id === 'fire' ? 2.75 : def.id === 'electric' ? 2.55 : def.id === 'earth' ? 1.8 : 2.25;
    const glowOpacity = def.id === 'fire' ? 0.56 : def.id === 'electric' ? 0.45 : def.id === 'earth' ? 0.18 : 0.34;
    const glowMat = new THREE.SpriteMaterial({
      map: this.glowTex,
      color: new THREE.Color(def.lightColor),
      transparent: true,
      opacity: glowOpacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const glowSprite = new THREE.Sprite(glowMat);
    glowSprite.scale.set(glowScale, glowScale, 1);
    group.add(glowSprite);

    // Extra distinct silhouette hints so every orb is readable at a glance
    let accentRing = null;
    if (def.id === 'wind') {
      // Soft glowing inner core makes the semi-transparent Wind orb look airy & layered
      const coreMat = new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.45
      });
      group.add(new THREE.Mesh(this.innerCoreGeo, coreMat));

      const ringMat = new THREE.MeshBasicMaterial({
        color: '#c9ffe0',
        transparent: true,
        opacity: 0.55,
        depthWrite: false
      });
      accentRing = new THREE.Mesh(this.ringGeo, ringMat);
      accentRing.rotation.x = Math.PI * 0.38;
      group.add(accentRing);
    } else if (def.id === 'electric') {
      const ringMat = new THREE.MeshBasicMaterial({
        color: '#e5b8ff',
        transparent: true,
        opacity: 0.65,
        depthWrite: false
      });
      accentRing = new THREE.Mesh(this.ringGeo, ringMat);
      accentRing.rotation.y = Math.PI * 0.25;
      group.add(accentRing);
    }

    // Place within bounds if position not provided
    if (position) {
      group.position.copy(position);
    } else {
      group.position.set(
        (Math.random() * 2 - 1) * (BOUNDS.halfX - 1.4),
        (Math.random() * 2 - 1) * (BOUNDS.halfY - 1.1),
        (Math.random() * 2 - 1) * (BOUNDS.halfZ - 1.2)
      );
    }

    // Slow, graceful random 3D drift velocity
    const vel = velocity
      ? velocity.clone()
      : new THREE.Vector3(
          (Math.random() * 2 - 1),
          (Math.random() * 2 - 1) * 0.72,
          (Math.random() * 2 - 1) * 0.85
        )
          .normalize()
          .multiplyScalar(1.05 + Math.random() * 0.55);

    const orb = {
      id: this.nextId++,
      elementId: def.id,
      def,
      group,
      mesh,
      material,
      glowSprite,
      accentRing,
      baseColor: new THREE.Color(def.color),
      baseEmissive: new THREE.Color(def.emissive),
      baseEmissiveIntensity: def.material.emissiveIntensity,
      position: group.position,
      velocity: vel,
      baseRadius: BASE_RADIUS,
      radius: BASE_RADIUS,
      scale: 1,
      targetScale: 1,
      // Temporary visual states triggered by reactions
      flashTimer: 0,
      flashColor: new THREE.Color('#ffffff'),
      meltRecoverTimer: 0,
      burnTimer: 0,
      burnEmitterAcc: 0,
      spinAxis: new THREE.Vector3(Math.random(), Math.random(), Math.random()).normalize(),
      bobPhase: Math.random() * Math.PI * 2,
      // Per-pair cooldown tracking lives in physics; pulse handles click feedback
      pulseScale: 0
    };

    // Tag mesh with orb reference for fast raycasting
    mesh.userData.orb = orb;

    this.scene.add(group);
    this.orbs.push(orb);
    return orb;
  }

  removeLastOrb() {
    if (this.orbs.length <= 1) return false;
    const orb = this.orbs.pop();
    if (this.hoveredOrb === orb) this.setHovered(null);
    this._disposeOrb(orb);
    return true;
  }

  clearAll() {
    this.setHovered(null);
    while (this.orbs.length > 0) {
      this._disposeOrb(this.orbs.pop());
    }
  }

  _disposeOrb(orb) {
    this.scene.remove(orb.group);
    orb.material.dispose();
    orb.glowSprite.material.dispose();
    if (orb.accentRing) orb.accentRing.material.dispose();
  }

  getHitMeshes() {
    return this.orbs.map((o) => o.mesh);
  }

  setHovered(orb, activeColorHex = '#ffffff') {
    this.hoveredOrb = orb;
    if (orb) {
      this.hoverRing.visible = true;
      this.hoverRing.material.color.set(activeColorHex);
    } else {
      this.hoverRing.visible = false;
    }
  }

  /**
   * Triggers a brief emissive color flash on an orb (Melt, Block, click feedback).
   */
  flashOrb(orb, colorHex = '#ffffff', duration = 0.4) {
    orb.flashColor.set(colorHex);
    orb.flashTimer = Math.max(orb.flashTimer, duration);
  }

  /**
   * Temporarily shrinks the Ice orb when hit by Melt, then smoothly recovers.
   */
  applyMeltEffect(orb) {
    orb.targetScale = 0.54;
    orb.meltRecoverTimer = 3.2;
    this.flashOrb(orb, '#e0fbff', 0.55);
  }

  /**
   * Marks a Nature orb as burning for 4 seconds.
   */
  applyBurnEffect(orb, duration = 4.0) {
    orb.burnTimer = Math.max(orb.burnTimer, duration);
    this.flashOrb(orb, '#ff9130', 0.35);
  }

  /**
   * Visual squash/pop feedback on user click or block bounce.
   */
  pulseOrb(orb, strength = 0.18) {
    orb.pulseScale = Math.max(orb.pulseScale, strength);
  }

  update(dt, elapsed, camera) {
    for (const orb of this.orbs) {
      // Gentle self-rotation & subtle breathing pulse on emissive elements
      orb.mesh.rotateOnAxis(orb.spinAxis, dt * 0.48);
      if (orb.accentRing) {
        orb.accentRing.rotation.z += dt * (orb.elementId === 'wind' ? 2.4 : 3.2);
        orb.accentRing.rotation.x += dt * 0.9;
      }

      // Recover from Melt shrink smoothly
      if (orb.meltRecoverTimer > 0) {
        orb.meltRecoverTimer -= dt;
        if (orb.meltRecoverTimer <= 0) {
          orb.targetScale = 1;
        }
      }

      orb.scale += (orb.targetScale - orb.scale) * Math.min(1, dt * 5.2);
      orb.pulseScale = Math.max(0, orb.pulseScale - dt * 1.15);
      const finalScale = orb.scale + orb.pulseScale;
      orb.group.scale.setScalar(finalScale);
      orb.radius = orb.baseRadius * orb.scale;

      // Subtle living glow modulation
      const breath = 1 + Math.sin(elapsed * 2.6 + orb.bobPhase) * 0.08;

      if (orb.flashTimer > 0) {
        orb.flashTimer = Math.max(0, orb.flashTimer - dt);
        const f = Math.min(1, orb.flashTimer * 3.0);
        orb.material.emissive.lerpColors(orb.baseEmissive, orb.flashColor, f);
        orb.material.emissiveIntensity = orb.baseEmissiveIntensity + f * 2.1;
      } else if (orb.burnTimer > 0) {
        // Warm flickering glow while Nature orb is burning
        orb.burnTimer = Math.max(0, orb.burnTimer - dt);
        const flicker = 0.55 + Math.sin(elapsed * 22 + orb.bobPhase) * 0.22;
        orb.material.emissive.lerpColors(orb.baseEmissive, new THREE.Color('#ff6a00'), flicker * 0.75);
        orb.material.emissiveIntensity = orb.baseEmissiveIntensity + flicker * 1.1;
      } else {
        orb.material.emissive.copy(orb.baseEmissive);
        orb.material.emissiveIntensity = orb.baseEmissiveIntensity * breath;
      }
    }

    // Billboard the hover indicator toward the camera
    if (this.hoveredOrb && this.hoverRing.visible) {
      this.hoverRing.position.copy(this.hoveredOrb.position);
      this.hoverRing.scale.setScalar(this.hoveredOrb.scale);
      this.hoverRing.quaternion.copy(camera.quaternion);
    }
  }
}
