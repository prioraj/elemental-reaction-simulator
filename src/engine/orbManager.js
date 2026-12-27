/**
 * OrbManager
 * ----------
 * Manages the 7 Genshin elemental spheres, persistent aura countdown rings,
 * translucent Frozen ice shells, floating Dendro Cores (Bloom seeds), and
 * Crystallize elemental shield shards.
 */

import * as THREE from 'three';
import { ELEMENTS, ELEMENT_BY_ID, AURA_STYLES } from '../config/elements.js';
import { BOUNDS } from './sceneManager.js';

export const BASE_RADIUS = 0.66;
export const CORE_RADIUS = 0.4;
const ARC_SEGMENTS = 48;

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

function createGeoAlbedoTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e0a528';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 56; i++) {
    const y = (i / 56) * size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(128, 82, 12, 0.24)' : 'rgba(255, 226, 122, 0.22)';
    ctx.fillRect(0, y, size, 2 + (i % 5));
  }
  let s = 42;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let i = 0; i < 120; i++) {
    ctx.beginPath();
    ctx.arc(rand() * size, rand() * size, 3 + rand() * 10, 0, Math.PI * 2);
    ctx.fillStyle = rand() > 0.5 ? 'rgba(110, 72, 10, 0.25)' : 'rgba(255, 234, 150, 0.24)';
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

/**
 * Helper to create a billboarded circular timer arc line geometry whose
 * drawRange shrinks smoothly from 100% -> 0% to visualize remaining aura time.
 */
function createTimerRing(radius, colorHex) {
  const pts = [];
  for (let i = 0; i <= ARC_SEGMENTS; i++) {
    // Start at top (12 o'clock) and sweep clockwise
    const angle = Math.PI / 2 - (i / ARC_SEGMENTS) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.92,
    depthWrite: false
  });
  const line = new THREE.Line(geo, mat);
  return line;
}

export class OrbManager {
  constructor(scene) {
    this.scene = scene;
    this.orbs = [];
    this.cores = [];  // Temporary floating Dendro Cores (Bloom)
    this.shards = []; // Temporary Crystallize elemental shield shards
    this.nextId = 1;
    this.hoveredTarget = null; // Either an orb or a Dendro Core

    // Shared geometries & procedural textures
    this.sphereGeo = new THREE.SphereGeometry(BASE_RADIUS, 44, 32);
    this.innerCoreGeo = new THREE.SphereGeometry(BASE_RADIUS * 0.42, 20, 16);
    this.ringGeo = new THREE.TorusGeometry(BASE_RADIUS * 1.24, 0.024, 10, 48);
    this.hoverRingGeo = new THREE.TorusGeometry(BASE_RADIUS * 1.44, 0.036, 12, 48);
    this.iceShellGeo = new THREE.IcosahedronGeometry(BASE_RADIUS * 1.24, 0);
    this.iceEdgesGeo = new THREE.EdgesGeometry(this.iceShellGeo);
    this.coreBodyGeo = new THREE.IcosahedronGeometry(CORE_RADIUS, 1);
    this.coreCageGeo = new THREE.TorusGeometry(CORE_RADIUS * 1.22, 0.02, 8, 28);
    this.shardGeo = new THREE.OctahedronGeometry(0.32, 0);
    this.shardEdgesGeo = new THREE.EdgesGeometry(this.shardGeo);

    this.geoTex = createGeoAlbedoTexture();
    this.geoBump = createNoiseBumpTexture(3, 0.9);
    this.subtleBump = createNoiseBumpTexture(7, 0.35);
    this.glowTex = createGlowSpriteTexture();

    // Shared hover highlight ring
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
   * Default balanced set of all 7 Genshin Impact elements floating in the arena.
   */
  spawnDefaultSet() {
    this.clearAll();
    const presets = [
      { id: 'pyro', pos: [-3.5, 1.3, 0.8] },
      { id: 'hydro', pos: [-0.9, 0.5, 1.4] },
      { id: 'cryo', pos: [-2.6, -1.6, -0.7] },
      { id: 'electro', pos: [1.3, -1.4, 1.0] },
      { id: 'anemo', pos: [3.2, 1.5, -0.5] },
      { id: 'geo', pos: [0.6, 2.0, -1.7] },
      { id: 'dendro', pos: [3.5, -1.1, -1.1] }
    ];

    presets.forEach(({ id, pos }) => {
      this.spawnOrb(id, new THREE.Vector3(...pos));
    });
  }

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

    if (def.id === 'geo') {
      matOpts.map = this.geoTex;
      matOpts.bumpMap = this.geoBump;
      matOpts.bumpScale = 0.055;
    } else if (def.id === 'cryo' || def.id === 'hydro') {
      matOpts.clearcoat = def.material.clearcoat ?? 0.9;
      matOpts.clearcoatRoughness = def.material.clearcoatRoughness ?? 0.1;
      matOpts.bumpMap = this.subtleBump;
      matOpts.bumpScale = 0.014;
    } else if (def.id === 'dendro') {
      matOpts.bumpMap = this.subtleBump;
      matOpts.bumpScale = 0.02;
    }

    const material = new THREE.MeshPhysicalMaterial(matOpts);
    const mesh = new THREE.Mesh(this.sphereGeo, material);
    group.add(mesh);

    // Soft glow halo sprite
    const glowScale = def.id === 'pyro' ? 2.75 : def.id === 'electro' ? 2.55 : def.id === 'geo' ? 1.9 : 2.2;
    const glowOpacity = def.id === 'pyro' ? 0.56 : def.id === 'electro' ? 0.45 : def.id === 'geo' ? 0.22 : 0.34;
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

    // Distinctive silhouette ring for Anemo (windy) and Electro (spark)
    let accentRing = null;
    if (def.id === 'anemo') {
      const coreMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.48 });
      group.add(new THREE.Mesh(this.innerCoreGeo, coreMat));
      const ringMat = new THREE.MeshBasicMaterial({ color: '#d4ffea', transparent: true, opacity: 0.55, depthWrite: false });
      accentRing = new THREE.Mesh(this.ringGeo, ringMat);
      accentRing.rotation.x = Math.PI * 0.38;
      group.add(accentRing);
    } else if (def.id === 'electro') {
      const ringMat = new THREE.MeshBasicMaterial({ color: '#e5b8ff', transparent: true, opacity: 0.65, depthWrite: false });
      accentRing = new THREE.Mesh(this.ringGeo, ringMat);
      accentRing.rotation.y = Math.PI * 0.25;
      group.add(accentRing);
    }

    // Translucent faceted Ice shell (hidden until orb is Frozen)
    const iceMat = new THREE.MeshPhysicalMaterial({
      color: '#a8f4ff',
      emissive: '#38cfff',
      emissiveIntensity: 0.35,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      flatShading: true
    });
    const iceShell = new THREE.Mesh(this.iceShellGeo, iceMat);
    iceShell.visible = false;
    group.add(iceShell);

    const iceWire = new THREE.LineSegments(
      this.iceEdgesGeo,
      new THREE.LineBasicMaterial({ color: '#e6fdff', transparent: true, opacity: 0.78 })
    );
    iceShell.add(iceWire);

    // Persistent aura timer ring (billboarded in update())
    const auraRing = createTimerRing(BASE_RADIUS * 1.56, '#ffffff');
    auraRing.visible = false;
    this.scene.add(auraRing);

    const auraPulseRing = new THREE.Mesh(
      new THREE.RingGeometry(BASE_RADIUS * 1.38, BASE_RADIUS * 1.44, 36),
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    auraPulseRing.visible = false;
    this.scene.add(auraPulseRing);

    if (position) {
      group.position.copy(position);
    } else {
      group.position.set(
        (Math.random() * 2 - 1) * (BOUNDS.halfX - 1.4),
        (Math.random() * 2 - 1) * (BOUNDS.halfY - 1.1),
        (Math.random() * 2 - 1) * (BOUNDS.halfZ - 1.2)
      );
    }

    const vel = velocity
      ? velocity.clone()
      : new THREE.Vector3(Math.random() * 2 - 1, (Math.random() * 2 - 1) * 0.72, (Math.random() * 2 - 1) * 0.85)
          .normalize()
          .multiplyScalar(1.0 + Math.random() * 0.52);

    const orb = {
      id: this.nextId++,
      kind: 'orb',
      elementId: def.id,
      def,
      group,
      mesh,
      material,
      glowSprite,
      accentRing,
      iceShell,
      auraRing,
      auraPulseRing,
      baseColor: new THREE.Color(def.color),
      baseEmissive: new THREE.Color(def.emissive),
      baseEmissiveIntensity: def.material.emissiveIntensity,
      position: group.position,
      velocity: vel,
      savedVelocity: vel.clone(),
      baseRadius: BASE_RADIUS,
      radius: BASE_RADIUS,
      scale: 1,
      targetScale: 1,
      flashTimer: 0,
      flashColor: new THREE.Color('#ffffff'),
      meltRecoverTimer: 0,
      burnEmitterAcc: 0,
      // Persistent elemental aura state: 'burning' | 'frozen' | 'electroCharged' | 'quicken' | null
      aura: null,
      auraTime: 0,
      auraMaxTime: 0,
      spinAxis: new THREE.Vector3(Math.random(), Math.random(), Math.random()).normalize(),
      bobPhase: Math.random() * Math.PI * 2,
      pulseScale: 0
    };

    mesh.userData.target = orb;

    this.scene.add(group);
    this.orbs.push(orb);
    return orb;
  }

  /**
   * Spawns a floating green Dendro Core (created by Bloom = Hydro + Dendro).
   * Lasts 8.5s and reacts with Pyro (Burgeon) or Electro (Hyperbloom).
   */
  spawnDendroCore(position) {
    // Keep scene tidy if too many cores accumulate
    if (this.cores.length >= 6) {
      this.removeCore(this.cores[0]);
    }

    const group = new THREE.Group();
    group.position.copy(position);
    // Keep cleanly inside bounds
    group.position.x = THREE.MathUtils.clamp(group.position.x, -BOUNDS.halfX + 0.8, BOUNDS.halfX - 0.8);
    group.position.y = THREE.MathUtils.clamp(group.position.y, -BOUNDS.halfY + 0.8, BOUNDS.halfY - 0.8);
    group.position.z = THREE.MathUtils.clamp(group.position.z, -BOUNDS.halfZ + 0.8, BOUNDS.halfZ - 0.8);

    const mat = new THREE.MeshPhysicalMaterial({
      color: '#5eff6e',
      emissive: '#1fd63a',
      emissiveIntensity: 0.95,
      roughness: 0.25,
      metalness: 0.1,
      clearcoat: 0.8,
      flatShading: true
    });
    const mesh = new THREE.Mesh(this.coreBodyGeo, mat);
    group.add(mesh);

    const cageMat = new THREE.MeshBasicMaterial({ color: '#d7ff80', transparent: true, opacity: 0.72, depthWrite: false });
    const cage = new THREE.Mesh(this.coreCageGeo, cageMat);
    cage.rotation.x = Math.PI * 0.3;
    group.add(cage);

    const glowMat = new THREE.SpriteMaterial({
      map: this.glowTex,
      color: '#73ff7a',
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const glow = new THREE.Sprite(glowMat);
    glow.scale.set(1.9, 1.9, 1);
    group.add(glow);

    const timerRing = createTimerRing(CORE_RADIUS * 1.75, '#a8ff66');
    this.scene.add(timerRing);

    const maxLife = 8.5;
    const core = {
      id: this.nextId++,
      kind: 'core',
      elementId: 'dendroCore',
      def: { name: 'Dendro Core', color: '#5eff78' },
      group,
      mesh,
      material: mat,
      cage,
      glow,
      timerRing,
      position: group.position,
      velocity: new THREE.Vector3(
        (Math.random() - 0.5) * 0.75,
        0.35 + Math.random() * 0.35,
        (Math.random() - 0.5) * 0.75
      ),
      radius: CORE_RADIUS,
      life: maxLife,
      maxLife,
      bobPhase: Math.random() * Math.PI * 2
    };

    mesh.userData.target = core;
    this.scene.add(group);
    this.cores.push(core);
    return core;
  }

  removeCore(core) {
    const idx = this.cores.indexOf(core);
    if (idx === -1) return;
    if (this.hoveredTarget === core) this.setHovered(null);
    this.scene.remove(core.group);
    this.scene.remove(core.timerRing);
    core.material.dispose();
    core.cage.material.dispose();
    core.glow.material.dispose();
    core.timerRing.geometry.dispose();
    core.timerRing.material.dispose();
    this.cores.splice(idx, 1);
  }

  /**
   * Spawns a floating Crystallize elemental shield shard (Geo + Pyro/Hydro/Cryo/Electro).
   */
  spawnCrystallizeShard(position, absorbedElementId) {
    if (this.shards.length >= 6) {
      this._removeShardAt(0);
    }
    const def = ELEMENT_BY_ID[absorbedElementId] || ELEMENT_BY_ID.geo;
    const group = new THREE.Group();
    group.position.copy(position);
    group.position.y += 0.45;

    const mat = new THREE.MeshPhysicalMaterial({
      color: def.color,
      emissive: def.color,
      emissiveIntensity: 0.75,
      roughness: 0.12,
      metalness: 0.45,
      transparent: true,
      opacity: 0.88,
      flatShading: true
    });
    const mesh = new THREE.Mesh(this.shardGeo, mat);
    mesh.scale.set(0.85, 1.35, 0.85);
    group.add(mesh);

    const edges = new THREE.LineSegments(
      this.shardEdgesGeo,
      new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85 })
    );
    mesh.add(edges);

    const glowMat = new THREE.SpriteMaterial({
      map: this.glowTex,
      color: def.color,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const glow = new THREE.Sprite(glowMat);
    glow.scale.set(1.5, 1.5, 1);
    group.add(glow);

    this.scene.add(group);
    this.shards.push({
      group,
      mesh,
      material: mat,
      glow,
      baseY: group.position.y,
      life: 7.5,
      maxLife: 7.5,
      phase: Math.random() * Math.PI * 2
    });
  }

  _removeShardAt(idx) {
    const s = this.shards[idx];
    this.scene.remove(s.group);
    s.material.dispose();
    s.glow.material.dispose();
    this.shards.splice(idx, 1);
  }

  removeLastOrb() {
    if (this.orbs.length <= 1) return false;
    const orb = this.orbs.pop();
    if (this.hoveredTarget === orb) this.setHovered(null);
    this._disposeOrb(orb);
    return true;
  }

  clearAll() {
    this.setHovered(null);
    while (this.orbs.length > 0) this._disposeOrb(this.orbs.pop());
    while (this.cores.length > 0) this.removeCore(this.cores[0]);
    while (this.shards.length > 0) this._removeShardAt(0);
  }

  _disposeOrb(orb) {
    this.scene.remove(orb.group);
    this.scene.remove(orb.auraRing);
    this.scene.remove(orb.auraPulseRing);
    orb.material.dispose();
    orb.glowSprite.material.dispose();
    orb.iceShell.material.dispose();
    orb.auraRing.geometry.dispose();
    orb.auraRing.material.dispose();
    orb.auraPulseRing.geometry.dispose();
    orb.auraPulseRing.material.dispose();
    if (orb.accentRing) orb.accentRing.material.dispose();
  }

  getHitMeshes() {
    return [...this.orbs.map((o) => o.mesh), ...this.cores.map((c) => c.mesh)];
  }

  setHovered(target, activeColorHex = '#ffffff') {
    this.hoveredTarget = target;
    if (target) {
      this.hoverRing.visible = true;
      this.hoverRing.material.color.set(activeColorHex);
    } else {
      this.hoverRing.visible = false;
    }
  }

  /**
   * Applies a persistent elemental aura with a glowing circular countdown timer ring.
   */
  applyAura(orb, auraType, customDuration = null) {
    const style = AURA_STYLES[auraType];
    if (!orb || !style) return;

    const duration = customDuration ?? style.duration;
    // Save velocity before stopping motion for Frozen
    if (auraType === 'frozen' && orb.aura !== 'frozen') {
      orb.savedVelocity.copy(orb.velocity);
      orb.velocity.multiplyScalar(0.08);
      orb.iceShell.visible = true;
    } else if (auraType !== 'frozen' && orb.aura === 'frozen') {
      orb.iceShell.visible = false;
      orb.velocity.copy(orb.savedVelocity);
    }

    orb.aura = auraType;
    orb.auraTime = duration;
    orb.auraMaxTime = duration;
    orb.auraRing.visible = true;
    orb.auraRing.material.color.set(style.color);
    orb.auraPulseRing.visible = true;
    orb.auraPulseRing.material.color.set(style.color);
  }

  clearAura(orb) {
    if (!orb || !orb.aura) return;
    if (orb.aura === 'frozen') {
      orb.iceShell.visible = false;
      // Restore gentle drift if orb was practically stopped
      if (orb.velocity.lengthSq() < 0.25) {
        orb.velocity.copy(
          orb.savedVelocity.lengthSq() > 0.25
            ? orb.savedVelocity
            : new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize().multiplyScalar(1.2)
        );
      }
    }
    orb.aura = null;
    orb.auraTime = 0;
    orb.auraMaxTime = 0;
    orb.auraRing.visible = false;
    orb.auraPulseRing.visible = false;
  }

  flashOrb(orb, colorHex = '#ffffff', duration = 0.38) {
    orb.flashColor.set(colorHex);
    orb.flashTimer = Math.max(orb.flashTimer, duration);
  }

  applyMeltEffect(orb) {
    orb.targetScale = 0.54;
    orb.meltRecoverTimer = 3.2;
    this.flashOrb(orb, '#e0fbff', 0.55);
  }

  pulseOrb(orb, strength = 0.18) {
    orb.pulseScale = Math.max(orb.pulseScale, strength);
  }

  /**
   * Finds nearest elemental orb to a given point (used for Hyperbloom homing!).
   */
  findNearestOrb(point, excludeOrb = null) {
    let best = null;
    let bestDist = Infinity;
    for (const orb of this.orbs) {
      if (orb === excludeOrb) continue;
      const d = orb.position.distanceTo(point);
      if (d < bestDist) {
        bestDist = d;
        best = orb;
      }
    }
    return best;
  }

  update(dt, elapsed, camera, { onCoreExpired } = {}) {
    // 1. Update elemental orbs & persistent aura timers
    for (const orb of this.orbs) {
      const spinMult = orb.aura === 'frozen' ? 0.05 : 1.0;
      orb.mesh.rotateOnAxis(orb.spinAxis, dt * 0.48 * spinMult);
      if (orb.accentRing) {
        orb.accentRing.rotation.z += dt * (orb.elementId === 'anemo' ? 2.4 : 3.2) * spinMult;
        orb.accentRing.rotation.x += dt * 0.9 * spinMult;
      }

      if (orb.meltRecoverTimer > 0) {
        orb.meltRecoverTimer -= dt;
        if (orb.meltRecoverTimer <= 0) orb.targetScale = 1;
      }

      orb.scale += (orb.targetScale - orb.scale) * Math.min(1, dt * 5.2);
      orb.pulseScale = Math.max(0, orb.pulseScale - dt * 1.15);
      orb.group.scale.setScalar(orb.scale + orb.pulseScale);
      orb.radius = orb.baseRadius * orb.scale;

      // Update active aura timer & glowing countdown ring
      if (orb.aura) {
        orb.auraTime -= dt;
        if (orb.auraTime <= 0) {
          this.clearAura(orb);
        } else {
          const frac = Math.max(0, orb.auraTime / orb.auraMaxTime);
          const count = Math.max(2, Math.round(frac * (ARC_SEGMENTS + 1)));
          orb.auraRing.geometry.setDrawRange(0, count);
          orb.auraRing.position.copy(orb.position);
          orb.auraRing.scale.setScalar(orb.scale);
          orb.auraRing.quaternion.copy(camera.quaternion);

          const pulse = 0.25 + (Math.sin(elapsed * 7 + orb.bobPhase) * 0.5 + 0.5) * 0.35;
          orb.auraPulseRing.position.copy(orb.position);
          orb.auraPulseRing.scale.setScalar(orb.scale * (0.98 + pulse * 0.14));
          orb.auraPulseRing.material.opacity = pulse * 0.72;
          orb.auraPulseRing.quaternion.copy(camera.quaternion);
        }
      }

      // Emissive state coloring
      const breath = 1 + Math.sin(elapsed * 2.6 + orb.bobPhase) * 0.08;
      if (orb.flashTimer > 0) {
        orb.flashTimer = Math.max(0, orb.flashTimer - dt);
        const f = Math.min(1, orb.flashTimer * 3.0);
        orb.material.emissive.lerpColors(orb.baseEmissive, orb.flashColor, f);
        orb.material.emissiveIntensity = orb.baseEmissiveIntensity + f * 2.0;
      } else if (orb.aura === 'burning') {
        const flicker = 0.55 + Math.sin(elapsed * 22 + orb.bobPhase) * 0.22;
        orb.material.emissive.lerpColors(orb.baseEmissive, new THREE.Color('#ff6600'), flicker * 0.75);
        orb.material.emissiveIntensity = orb.baseEmissiveIntensity + flicker * 1.1;
      } else if (orb.aura === 'quicken') {
        const glow = 0.45 + Math.sin(elapsed * 10 + orb.bobPhase) * 0.25;
        orb.material.emissive.lerpColors(orb.baseEmissive, new THREE.Color('#98ff38'), glow * 0.55);
        orb.material.emissiveIntensity = orb.baseEmissiveIntensity + glow * 0.7;
      } else if (orb.aura === 'electroCharged') {
        const zap = 0.4 + (Math.sin(elapsed * 24 + orb.bobPhase) * 0.5 + 0.5) * 0.45;
        orb.material.emissive.lerpColors(orb.baseEmissive, new THREE.Color('#c870ff'), zap * 0.5);
        orb.material.emissiveIntensity = orb.baseEmissiveIntensity + zap * 0.7;
      } else {
        orb.material.emissive.copy(orb.baseEmissive);
        orb.material.emissiveIntensity = orb.baseEmissiveIntensity * breath;
      }
    }

    // 2. Update floating Dendro Cores
    for (let i = this.cores.length - 1; i >= 0; i--) {
      const c = this.cores[i];
      c.life -= dt;
      if (c.life <= 0) {
        const pos = c.position.clone();
        this.removeCore(c);
        if (onCoreExpired) onCoreExpired(pos);
        continue;
      }

      // Gentle buoyancy float inside bounds
      c.velocity.multiplyScalar(Math.pow(0.96, dt * 60));
      c.position.addScaledVector(c.velocity, dt);
      c.position.y += Math.sin(elapsed * 3.5 + c.bobPhase) * dt * 0.18;
      c.mesh.rotation.y += dt * 1.5;
      c.mesh.rotation.x += dt * 0.8;
      c.cage.rotation.z -= dt * 2.2;

      const frac = c.life / c.maxLife;
      const count = Math.max(2, Math.round(frac * (ARC_SEGMENTS + 1)));
      c.timerRing.geometry.setDrawRange(0, count);
      c.timerRing.position.copy(c.position);
      c.timerRing.quaternion.copy(camera.quaternion);
      // Blink faster when about to expire
      const urgency = frac < 0.25 ? 0.5 + Math.sin(elapsed * 22) * 0.5 : 1;
      c.timerRing.material.opacity = 0.45 + 0.5 * urgency;
      c.glow.scale.setScalar(1.7 + Math.sin(elapsed * 6 + c.bobPhase) * 0.2);
    }

    // 3. Update Crystallize elemental shield shards
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      s.life -= dt;
      if (s.life <= 0) {
        this._removeShardAt(i);
        continue;
      }
      s.mesh.rotation.y += dt * 2.6;
      s.group.position.y = s.baseY + Math.sin(elapsed * 2.8 + s.phase) * 0.18;
      const fade = s.life < 1.2 ? s.life / 1.2 : 1;
      s.material.opacity = 0.88 * fade;
      s.glow.material.opacity = 0.55 * fade;
    }

    // 4. Update hover ring
    if (this.hoveredTarget && this.hoverRing.visible) {
      this.hoverRing.position.copy(this.hoveredTarget.position);
      const scale = this.hoveredTarget.kind === 'core' ? 0.62 : this.hoveredTarget.scale;
      this.hoverRing.scale.setScalar(scale);
      this.hoverRing.quaternion.copy(camera.quaternion);
    }
  }
}
