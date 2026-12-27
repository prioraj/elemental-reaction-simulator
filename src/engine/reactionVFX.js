/**
 * ReactionVFX
 * -----------
 * Distinct, clear 3D visual effects for the full Genshin Impact reaction set:
 *   Vaporize, Melt, Overloaded, Frozen, Shatter (3D flying ice shards),
 *   Electro-Charged (lightning arcs), Superconduct, Burning (rising embers),
 *   Swirl (absorbed-color vortex), Crystallize, Bloom, Burgeon (AoE blast),
 *   Hyperbloom (homing green/purple beam projectile), Quicken, Aggravate,
 *   Spread, and subtle gray No-Reaction fizzle.
 */

import * as THREE from 'three';

function createSoftParticleTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0.0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.72)');
  grad.addColorStop(0.7, 'rgba(255,255,255,0.2)');
  grad.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

export class ReactionVFX {
  constructor(scene) {
    this.scene = scene;
    this.particleTex = createSoftParticleTexture();
    this.particles = [];
    this.shards = [];       // Rotating 3D ice shards (Shatter)
    this.bolts = [];        // Dynamic jagged lightning arcs (Electro-Charged)
    this.vortices = [];     // Helical wind ribbons (Swirl)
    this.rings = [];        // Expanding shockwave rings
    this.flashes = [];      // Short-lived point lights
    this.projectiles = [];  // Homing Hyperbloom projectiles with trail line

    this.ringGeo = new THREE.RingGeometry(0.22, 0.31, 36);
    this.iceShardGeo = new THREE.TetrahedronGeometry(0.2, 0);
    this.projGeo = new THREE.SphereGeometry(0.18, 14, 12);
  }

  trigger(reaction, point, orbA = null, orbB = null, extra = {}) {
    switch (reaction.type) {
      case 'vaporize':
        this.spawnSteam(point, 34, 1.0);
        break;
      case 'melt':
        this.spawnMelt(point);
        break;
      case 'overloaded':
        this.spawnOverloaded(point);
        break;
      case 'frozen':
        this.spawnFrozen(point);
        break;
      case 'shatter':
        this.spawnShatter(point);
        break;
      case 'electroCharged':
        this.spawnLightningArc(point, orbA, orbB, '#c266ff', '#62d9ff');
        break;
      case 'superconduct':
        this.spawnSuperconduct(point);
        break;
      case 'burning':
        this.spawnBurnBurst(point);
        break;
      case 'swirl':
        this.spawnSwirl(point, reaction.color);
        break;
      case 'crystallize':
        this.spawnCrystallize(point, reaction.color);
        break;
      case 'bloom':
        this.spawnBloom(point);
        break;
      case 'burgeon':
        this.spawnBurgeon(point);
        break;
      case 'hyperbloom':
        this.spawnHyperbloom(point, extra.targetOrb || orbB || orbA);
        break;
      case 'quicken':
        this.spawnQuicken(point);
        break;
      case 'aggravate':
        this.spawnSparkBurst(point, '#cf75ff', '#f3d4ff');
        break;
      case 'spread':
        this.spawnSparkBurst(point, '#4dff5e', '#d6ff82');
        break;
      case 'none':
        this.spawnFizzle(point);
        break;
      default:
        break;
    }
  }

  spawnSteam(origin, count = 34, scaleMult = 1) {
    this._spawnFlash(origin, '#e6f0ff', 3.4, 0.45);
    this._spawnRing(origin, '#ffffff', 2.4 * scaleMult, 0.52);

    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.particleTex,
        color: i % 3 === 0 ? '#d8e6ff' : '#ffffff',
        transparent: true,
        opacity: 0.72,
        depthWrite: false
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(
        origin.x + (Math.random() - 0.5) * 0.65,
        origin.y + (Math.random() - 0.5) * 0.45,
        origin.z + (Math.random() - 0.5) * 0.65
      );
      const scale = (0.52 + Math.random() * 0.55) * scaleMult;
      sprite.scale.set(scale, scale, 1);
      this.scene.add(sprite);

      const angle = Math.random() * Math.PI * 2;
      const spread = 0.45 + Math.random() * 1.15;
      this.particles.push({
        sprite,
        vel: new THREE.Vector3(Math.cos(angle) * spread, 1.35 + Math.random() * 1.9, Math.sin(angle) * spread),
        gravity: -0.35,
        drag: 0.94,
        age: 0,
        maxAge: 1.0 + Math.random() * 0.65,
        startScale: scale,
        endScale: scale * 2.5,
        startOpacity: 0.68
      });
    }
  }

  spawnMelt(origin) {
    this._spawnFlash(origin, '#9cf3ff', 5.0, 0.45);
    this._spawnRing(origin, '#6be8ff', 2.7, 0.48);

    for (let i = 0; i < 38; i++) {
      const isSteam = i > 26;
      const mat = new THREE.SpriteMaterial({
        map: this.particleTex,
        color: isSteam ? '#ffffff' : i % 2 === 0 ? '#5ce1ff' : '#1f9bff',
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: isSteam ? THREE.NormalBlending : THREE.AdditiveBlending
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.copy(origin);
      const scale = isSteam ? 0.55 : 0.22 + Math.random() * 0.22;
      sprite.scale.set(scale, scale, 1);
      this.scene.add(sprite);

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = isSteam ? 0.9 + Math.random() * 0.9 : 2.2 + Math.random() * 2.8;
      this.particles.push({
        sprite,
        vel: new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.abs(Math.cos(phi)) * speed * 0.85 + 1.0,
          Math.sin(phi) * Math.sin(theta) * speed
        ),
        gravity: isSteam ? -0.4 : 6.4,
        drag: isSteam ? 0.94 : 0.97,
        age: 0,
        maxAge: isSteam ? 0.95 : 0.68 + Math.random() * 0.42,
        startScale: scale,
        endScale: isSteam ? scale * 2.2 : scale * 0.25,
        startOpacity: isSteam ? 0.55 : 0.95
      });
    }
  }

  // Overloaded (Pyro + Electro): fiery purple/orange blast
  spawnOverloaded(origin) {
    this._spawnFlash(origin, '#ff6a2b', 7.5, 0.52);
    this._spawnRing(origin, '#ff6a2b', 4.2, 0.46);
    this._spawnRing(origin, '#c94dff', 3.4, 0.56, true);

    const palette = ['#ff3b1f', '#ff8c24', '#c94dff', '#ffea80'];
    for (let i = 0; i < 42; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.particleTex,
        color: palette[i % palette.length],
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.copy(origin);
      const scale = 0.34 + Math.random() * 0.42;
      sprite.scale.set(scale, scale, 1);
      this.scene.add(sprite);

      const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      const speed = 2.6 + Math.random() * 4.2;
      this.particles.push({
        sprite,
        vel: dir.multiplyScalar(speed),
        gravity: 0.5,
        drag: 0.92,
        age: 0,
        maxAge: 0.5 + Math.random() * 0.45,
        startScale: scale,
        endScale: scale * 2.1,
        startOpacity: 0.95
      });
    }
  }

  // Frozen (Hydro + Cryo): frost flash & crystalline mist
  spawnFrozen(origin) {
    this._spawnFlash(origin, '#8ef5ff', 4.8, 0.42);
    this._spawnRing(origin, '#b5f9ff', 2.8, 0.44);
    this._spawnRing(origin, '#ffffff', 2.0, 0.34, true);

    for (let i = 0; i < 22; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.particleTex,
        color: i % 2 === 0 ? '#d9fcff' : '#64e2ff',
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.copy(origin);
      const scale = 0.25 + Math.random() * 0.25;
      sprite.scale.set(scale, scale, 1);
      this.scene.add(sprite);

      const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      this.particles.push({
        sprite,
        vel: dir.multiplyScalar(1.2 + Math.random() * 1.8),
        gravity: 0.2,
        drag: 0.92,
        age: 0,
        maxAge: 0.55 + Math.random() * 0.3,
        startScale: scale,
        endScale: 0.04,
        startOpacity: 0.9
      });
    }
  }

  // Shatter (Frozen + Geo / heavy impact): exploding 3D ice shards
  spawnShatter(origin) {
    this._spawnFlash(origin, '#e6fdff', 6.2, 0.38);
    this._spawnRing(origin, '#a8f6ff', 3.6, 0.38);

    for (let i = 0; i < 18; i++) {
      const mat = new THREE.MeshPhysicalMaterial({
        color: i % 2 === 0 ? '#b8f7ff' : '#ffffff',
        emissive: '#45d4ff',
        emissiveIntensity: 0.5,
        roughness: 0.1,
        transparent: true,
        opacity: 0.92,
        flatShading: true
      });
      const shard = new THREE.Mesh(this.iceShardGeo, mat);
      shard.position.copy(origin);
      const sc = 0.65 + Math.random() * 0.85;
      shard.scale.set(sc, sc * 1.4, sc * 0.55);
      this.scene.add(shard);

      const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.2, Math.random() - 0.5).normalize();
      const speed = 3.2 + Math.random() * 3.6;
      this.shards.push({
        mesh: shard,
        vel: dir.multiplyScalar(speed),
        rotVel: new THREE.Vector3(Math.random() * 12, Math.random() * 12, Math.random() * 12),
        age: 0,
        maxAge: 0.72 + Math.random() * 0.45
      });
    }
  }

  // Electro-Charged: dynamic jagged lightning line between two orbs
  spawnLightningArc(origin, orbA, orbB, colorA = '#c266ff', colorB = '#70e0ff') {
    this._spawnFlash(origin, colorA, 6.2, 0.52);
    this._spawnRing(origin, '#d59eff', 2.8, 0.45);

    const anchorA = orbA ? orbA.position : origin.clone().add(new THREE.Vector3(-1.35, 0.2, 0));
    const anchorB = orbB ? orbB.position : origin.clone().add(new THREE.Vector3(1.35, -0.2, 0));

    const segments = 12;
    const makeLine = (color) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((segments + 1) * 3), 3));
      const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1, blending: THREE.AdditiveBlending });
      const line = new THREE.Line(geo, mat);
      this.scene.add(line);
      return line;
    };

    this.bolts.push({
      lines: [makeLine('#ffffff'), makeLine(colorA), makeLine(colorB)],
      orbA,
      orbB,
      fallbackA: anchorA.clone(),
      fallbackB: anchorB.clone(),
      segments,
      age: 0,
      maxAge: 1.8,
      sparkAcc: 0
    });
  }

  // Superconduct (Cryo + Electro): icy-purple shockwave burst
  spawnSuperconduct(origin) {
    this._spawnFlash(origin, '#b5b8ff', 6.0, 0.48);
    this._spawnRing(origin, '#8ef5ff', 4.6, 0.54);
    this._spawnRing(origin, '#c270ff', 3.6, 0.46, true);

    for (let i = 0; i < 34; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.particleTex,
        color: i % 2 === 0 ? '#9cf5ff' : '#cb8cff',
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.copy(origin);
      const scale = 0.24 + Math.random() * 0.26;
      sprite.scale.set(scale, scale, 1);
      this.scene.add(sprite);

      const angle = Math.random() * Math.PI * 2;
      const elev = (Math.random() - 0.5) * 0.9;
      const speed = 3.0 + Math.random() * 3.4;
      this.particles.push({
        sprite,
        vel: new THREE.Vector3(Math.cos(angle) * speed, elev * speed, Math.sin(angle) * speed),
        gravity: 0.1,
        drag: 0.93,
        age: 0,
        maxAge: 0.55 + Math.random() * 0.35,
        startScale: scale,
        endScale: 0.04,
        startOpacity: 0.92
      });
    }
  }

  spawnBurnBurst(origin) {
    this._spawnFlash(origin, '#ff7b24', 5.2, 0.52);
    this._spawnRing(origin, '#ff9436', 2.4, 0.46);
    for (let i = 0; i < 18; i++) this.spawnBurnEmber(origin, 1.25);
  }

  spawnBurnEmber(origin, speedBoost = 1.0) {
    const colors = ['#ff4500', '#ff7b1a', '#ffb732', '#ffe066'];
    const mat = new THREE.SpriteMaterial({
      map: this.particleTex,
      color: colors[Math.floor(Math.random() * colors.length)],
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const sprite = new THREE.Sprite(mat);
    const angle = Math.random() * Math.PI * 2;
    const r = Math.random() * 0.55;
    sprite.position.set(
      origin.x + Math.cos(angle) * r,
      origin.y + (Math.random() - 0.3) * 0.42,
      origin.z + Math.sin(angle) * r
    );
    const scale = 0.24 + Math.random() * 0.28;
    sprite.scale.set(scale, scale, 1);
    this.scene.add(sprite);

    this.particles.push({
      sprite,
      vel: new THREE.Vector3(
        (Math.random() - 0.5) * 0.85 * speedBoost,
        (1.6 + Math.random() * 1.9) * speedBoost,
        (Math.random() - 0.5) * 0.85 * speedBoost
      ),
      gravity: -0.6,
      drag: 0.95,
      age: 0,
      maxAge: 0.52 + Math.random() * 0.42,
      startScale: scale,
      endScale: 0.04,
      startOpacity: 0.92
    });
  }

  // Swirl (Anemo + P/H/C/E): 3-strand helical vortex tinted in absorbed element color
  spawnSwirl(origin, colorHex) {
    this._spawnFlash(origin, colorHex, 4.8, 0.62);
    const group = new THREE.Group();
    group.position.copy(origin);

    const matList = [];
    for (let s = 0; s < 3; s++) {
      const pts = [];
      const phase = (s / 3) * Math.PI * 2;
      for (let i = 0; i <= 42; i++) {
        const t = i / 42;
        const angle = phase + t * Math.PI * 4.5;
        const radius = 0.36 + t * 1.6;
        pts.push(new THREE.Vector3(Math.cos(angle) * radius, -0.82 + t * 1.95, Math.sin(angle) * radius));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tubeGeo = new THREE.TubeGeometry(curve, 44, s === 0 ? 0.032 : 0.056, 6, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: s === 0 ? '#f4fff8' : colorHex,
        transparent: true,
        opacity: s === 0 ? 0.62 : 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      matList.push(tubeMat);
      group.add(new THREE.Mesh(tubeGeo, tubeMat));
    }

    this.scene.add(group);
    this.vortices.push({ group, materials: matList, age: 0, maxAge: 1.45, spinSpeed: 6.4 });

    for (let i = 0; i < 24; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = 0.4 + Math.random() * 0.65;
      const mat = new THREE.SpriteMaterial({
        map: this.particleTex,
        color: i % 4 === 0 ? '#ffffff' : colorHex,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(origin.x + Math.cos(angle) * r, origin.y + (Math.random() - 0.5) * 0.55, origin.z + Math.sin(angle) * r);
      const scale = 0.24 + Math.random() * 0.26;
      sprite.scale.set(scale, scale, 1);
      this.scene.add(sprite);

      this.particles.push({
        sprite,
        vel: new THREE.Vector3(
          -Math.sin(angle) * 2.8 + Math.cos(angle) * 0.85,
          1.1 + Math.random() * 1.4,
          Math.cos(angle) * 2.8 + Math.sin(angle) * 0.85
        ),
        gravity: -0.2,
        drag: 0.96,
        age: 0,
        maxAge: 0.78 + Math.random() * 0.5,
        startScale: scale,
        endScale: scale * 0.2,
        startOpacity: 0.88
      });
    }
  }

  // Crystallize (Geo + P/H/C/E)
  spawnCrystallize(origin, colorHex) {
    this._spawnFlash(origin, '#ffe066', 4.8, 0.4);
    this._spawnRing(origin, '#ffe066', 2.8, 0.42);
    this._spawnRing(origin, colorHex, 2.1, 0.5, true);
    this.spawnSparkBurst(origin, colorHex, '#ffe98c', 16);
  }

  // Bloom (Hydro + Dendro)
  spawnBloom(origin) {
    this._spawnFlash(origin, '#52ff7a', 4.6, 0.45);
    this._spawnRing(origin, '#52ff7a', 2.6, 0.48);
    this.spawnSparkBurst(origin, '#5eff78', '#b8ff73', 18);
  }

  // Burgeon (Dendro Core + Pyro): large AoE orange/green explosion
  spawnBurgeon(origin) {
    this._spawnFlash(origin, '#ff8024', 9.0, 0.62);
    this._spawnRing(origin, '#ff8a24', 5.8, 0.58);
    this._spawnRing(origin, '#62ff5e', 4.6, 0.68, true);

    const palette = ['#ff511c', '#ff9d2e', '#5eff62', '#ffe066'];
    for (let i = 0; i < 52; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.particleTex,
        color: palette[i % palette.length],
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.copy(origin);
      const scale = 0.42 + Math.random() * 0.55;
      sprite.scale.set(scale, scale, 1);
      this.scene.add(sprite);

      const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.4, Math.random() - 0.5).normalize();
      const speed = 2.8 + Math.random() * 4.8;
      this.particles.push({
        sprite,
        vel: dir.multiplyScalar(speed),
        gravity: 0.35,
        drag: 0.92,
        age: 0,
        maxAge: 0.65 + Math.random() * 0.55,
        startScale: scale,
        endScale: scale * 2.1,
        startOpacity: 0.95
      });
    }
  }

  // Hyperbloom (Dendro Core + Electro): homing green/purple beam projectile
  spawnHyperbloom(origin, targetOrb) {
    this._spawnFlash(origin, '#b566ff', 5.8, 0.42);
    this._spawnRing(origin, '#6dff7c', 2.4, 0.36);

    const mat = new THREE.MeshBasicMaterial({ color: '#e6b8ff' });
    const mesh = new THREE.Mesh(this.projGeo, mat);
    mesh.position.copy(origin);
    this.scene.add(mesh);

    const glowMat = new THREE.SpriteMaterial({
      map: this.particleTex,
      color: '#6eff78',
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const glow = new THREE.Sprite(glowMat);
    glow.scale.set(1.1, 1.1, 1);
    mesh.add(glow);

    const maxTrail = 20;
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(maxTrail * 3), 3));
    const trailMat = new THREE.LineBasicMaterial({
      color: '#c266ff',
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending
    });
    const trail = new THREE.Line(trailGeo, trailMat);
    this.scene.add(trail);

    // Give it an iconic upward arc initial velocity before curving into the target!
    const initVel = new THREE.Vector3((Math.random() - 0.5) * 3.5, 4.2, (Math.random() - 0.5) * 2.5);
    const fallbackTarget = origin.clone().add(new THREE.Vector3(2.5, 0.4, 0));

    this.projectiles.push({
      mesh,
      glow,
      trail,
      trailPts: [origin.clone()],
      maxTrail,
      pos: mesh.position,
      vel: initVel,
      targetOrb,
      fallbackTarget,
      age: 0,
      maxAge: 1.1
    });
  }

  // Quicken (Electro + Dendro)
  spawnQuicken(origin) {
    this._spawnFlash(origin, '#a8ff4d', 4.6, 0.42);
    this._spawnRing(origin, '#a8ff4d', 2.8, 0.48);
    this.spawnSparkBurst(origin, '#a8ff4d', '#d28aff', 20);
  }

  // Aggravate (bright purple sparks) / Spread (bright green sparks)
  spawnSparkBurst(origin, colorA, colorB, count = 28) {
    this._spawnFlash(origin, colorA, 5.8, 0.36);
    this._spawnRing(origin, colorA, 3.0, 0.38);

    for (let i = 0; i < count; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.particleTex,
        color: i % 2 === 0 ? colorA : colorB,
        transparent: true,
        opacity: 1.0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.copy(origin);
      const scale = 0.22 + Math.random() * 0.24;
      sprite.scale.set(scale, scale, 1);
      this.scene.add(sprite);

      const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      const speed = 2.8 + Math.random() * 3.4;
      this.particles.push({
        sprite,
        vel: dir.multiplyScalar(speed),
        gravity: 0.4,
        drag: 0.91,
        age: 0,
        maxAge: 0.38 + Math.random() * 0.28,
        startScale: scale,
        endScale: 0.03,
        startOpacity: 1.0
      });
    }
  }

  // Subtle gray fizzle for intentional No-Reaction pairs (Anemo+Geo, Anemo+Dendro, Geo+Dendro, same-element)
  spawnFizzle(origin) {
    this._spawnRing(origin, '#8f9cb5', 1.4, 0.32);
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.particleTex,
        color: '#9aa4b8',
        transparent: true,
        opacity: 0.48,
        depthWrite: false
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.copy(origin);
      const scale = 0.24 + Math.random() * 0.14;
      sprite.scale.set(scale, scale, 1);
      this.scene.add(sprite);

      const dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      this.particles.push({
        sprite,
        vel: dir.multiplyScalar(0.9 + Math.random() * 0.9),
        gravity: -0.1,
        drag: 0.92,
        age: 0,
        maxAge: 0.32 + Math.random() * 0.15,
        startScale: scale,
        endScale: scale * 1.45,
        startOpacity: 0.45
      });
    }
  }

  _spawnRing(origin, colorHex, maxScale, maxAge, tilted = false) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const ring = new THREE.Mesh(this.ringGeo, mat);
    ring.position.copy(origin);
    if (tilted) ring.rotation.set(Math.PI * 0.35, Math.PI * 0.25, 0);
    this.scene.add(ring);
    this.rings.push({ mesh: ring, age: 0, maxAge, maxScale });
  }

  _spawnFlash(origin, colorHex, intensity, maxAge) {
    const light = new THREE.PointLight(colorHex, intensity, 11, 1.5);
    light.position.copy(origin);
    this.scene.add(light);
    this.flashes.push({ light, age: 0, maxAge, intensity });
  }

  _spawnMiniSpark(origin, colorHex) {
    const mat = new THREE.SpriteMaterial({
      map: this.particleTex,
      color: colorHex,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.copy(origin);
    sprite.scale.set(0.18, 0.18, 1);
    this.scene.add(sprite);

    this.particles.push({
      sprite,
      vel: new THREE.Vector3((Math.random() - 0.5) * 3.8, (Math.random() - 0.5) * 3.8, (Math.random() - 0.5) * 3.8),
      gravity: 0,
      drag: 0.92,
      age: 0,
      maxAge: 0.22 + Math.random() * 0.12,
      startScale: 0.18,
      endScale: 0.02,
      startOpacity: 1
    });
  }

  update(dt, camera) {
    // 1. Sprite particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.age += dt;
      const t = p.age / p.maxAge;
      if (t >= 1) {
        this.scene.remove(p.sprite);
        p.sprite.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }

      p.vel.y -= p.gravity * dt;
      p.vel.multiplyScalar(Math.pow(p.drag, dt * 60));
      p.sprite.position.addScaledVector(p.vel, dt);

      const s = p.startScale + (p.endScale - p.startScale) * t;
      p.sprite.scale.set(s, s, 1);
      p.sprite.material.opacity = p.startOpacity * (1 - t * t);
    }

    // 2. Flying 3D ice shards (Shatter)
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const sh = this.shards[i];
      sh.age += dt;
      const t = sh.age / sh.maxAge;
      if (t >= 1) {
        this.scene.remove(sh.mesh);
        sh.mesh.material.dispose();
        this.shards.splice(i, 1);
        continue;
      }
      sh.vel.y -= 5.8 * dt;
      sh.mesh.position.addScaledVector(sh.vel, dt);
      sh.mesh.rotation.x += sh.rotVel.x * dt;
      sh.mesh.rotation.y += sh.rotVel.y * dt;
      sh.mesh.rotation.z += sh.rotVel.z * dt;
      sh.mesh.material.opacity = (1 - t) * 0.92;
    }

    // 3. Homing Hyperbloom projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.age += dt;
      const targetPos = pr.targetOrb ? pr.targetOrb.position : pr.fallbackTarget;
      const toTarget = new THREE.Vector3().subVectors(targetPos, pr.pos);
      const dist = toTarget.length();

      if (dist < 0.55 || pr.age >= pr.maxAge) {
        // Impact flash burst!
        this.spawnSparkBurst(pr.pos.clone(), '#c266ff', '#62ff7c', 18);
        this.scene.remove(pr.mesh);
        this.scene.remove(pr.trail);
        pr.mesh.material.dispose();
        pr.glow.material.dispose();
        pr.trail.geometry.dispose();
        pr.trail.material.dispose();
        this.projectiles.splice(i, 1);
        continue;
      }

      // Smooth homing steer force
      const desired = toTarget.normalize().multiplyScalar(11.5);
      pr.vel.lerp(desired, Math.min(1, dt * 6.5));
      pr.pos.addScaledVector(pr.vel, dt);

      pr.trailPts.push(pr.pos.clone());
      if (pr.trailPts.length > pr.maxTrail) pr.trailPts.shift();
      const attr = pr.trail.geometry.getAttribute('position');
      for (let k = 0; k < pr.trailPts.length; k++) {
        const pt = pr.trailPts[k];
        attr.setXYZ(k, pt.x, pt.y, pt.z);
      }
      attr.needsUpdate = true;
      pr.trail.geometry.setDrawRange(0, pr.trailPts.length);
    }

    // 4. Lightning bolts (Electro-Charged)
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.age += dt;
      const t = b.age / b.maxAge;
      if (t >= 1) {
        b.lines.forEach((line) => {
          this.scene.remove(line);
          line.geometry.dispose();
          line.material.dispose();
        });
        this.bolts.splice(i, 1);
        continue;
      }

      const start = b.orbA ? b.orbA.position : b.fallbackA;
      const end = b.orbB ? b.orbB.position : b.fallbackB;
      const dir = new THREE.Vector3().subVectors(end, start);
      const len = Math.max(0.2, dir.length());
      dir.normalize();

      const up = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const sideA = new THREE.Vector3().crossVectors(dir, up).normalize();
      const sideB = new THREE.Vector3().crossVectors(dir, sideA).normalize();

      const fade = t > 0.78 ? (1 - t) / 0.22 : 1;
      b.lines.forEach((line, li) => {
        const attr = line.geometry.getAttribute('position');
        const jitterAmp = (li === 0 ? 0.24 : 0.42) * Math.min(1.4, len * 0.25);
        for (let s = 0; s <= b.segments; s++) {
          const p = new THREE.Vector3().lerpVectors(start, end, s / b.segments);
          if (s > 0 && s < b.segments) {
            p.addScaledVector(sideA, (Math.random() - 0.5) * 2 * jitterAmp);
            p.addScaledVector(sideB, (Math.random() - 0.5) * 2 * jitterAmp);
          }
          attr.setXYZ(s, p.x, p.y, p.z);
        }
        attr.needsUpdate = true;
        line.material.opacity = fade * (0.75 + Math.random() * 0.25);
      });

      b.sparkAcc += dt;
      if (b.sparkAcc > 0.065) {
        b.sparkAcc = 0;
        this._spawnMiniSpark(new THREE.Vector3().lerpVectors(start, end, Math.random()), Math.random() > 0.5 ? '#e4b8ff' : '#7ae8ff');
      }
    }

    // 5. Helical vortices (Swirl)
    for (let i = this.vortices.length - 1; i >= 0; i--) {
      const v = this.vortices[i];
      v.age += dt;
      const t = v.age / v.maxAge;
      if (t >= 1) {
        v.group.traverse((child) => {
          if (child.isMesh) child.geometry.dispose();
        });
        v.materials.forEach((m) => m.dispose());
        this.scene.remove(v.group);
        this.vortices.splice(i, 1);
        continue;
      }

      v.group.rotation.y += dt * v.spinSpeed;
      const scale = 0.65 + t * 0.95;
      v.group.scale.set(scale, 0.8 + t * 0.5, scale);
      const opacity = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;
      v.materials.forEach((m) => {
        m.opacity = opacity * 0.88;
      });
    }

    // 6. Expanding shockwave rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.age += dt;
      const t = r.age / r.maxAge;
      if (t >= 1) {
        this.scene.remove(r.mesh);
        r.mesh.material.dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const ease = 1 - Math.pow(1 - t, 3);
      const s = 1 + ease * r.maxScale;
      r.mesh.scale.set(s, s, s);
      r.mesh.material.opacity = (1 - t) * 0.84;
      r.mesh.quaternion.copy(camera.quaternion);
    }

    // 7. Temporary flash lights
    for (let i = this.flashes.length - 1; i >= 0; i--) {
      const f = this.flashes[i];
      f.age += dt;
      const t = f.age / f.maxAge;
      if (t >= 1) {
        this.scene.remove(f.light);
        this.flashes.splice(i, 1);
        continue;
      }
      f.light.intensity = f.intensity * (1 - t);
    }
  }

  clearAll() {
    this.particles.forEach((p) => {
      this.scene.remove(p.sprite);
      p.sprite.material.dispose();
    });
    this.particles = [];

    this.shards.forEach((s) => {
      this.scene.remove(s.mesh);
      s.mesh.material.dispose();
    });
    this.shards = [];

    this.projectiles.forEach((pr) => {
      this.scene.remove(pr.mesh);
      this.scene.remove(pr.trail);
      pr.mesh.material.dispose();
      pr.glow.material.dispose();
      pr.trail.geometry.dispose();
      pr.trail.material.dispose();
    });
    this.projectiles = [];

    this.bolts.forEach((b) => {
      b.lines.forEach((line) => {
        this.scene.remove(line);
        line.geometry.dispose();
        line.material.dispose();
      });
    });
    this.bolts = [];

    this.vortices.forEach((v) => {
      v.group.traverse((child) => {
        if (child.isMesh) child.geometry.dispose();
      });
      v.materials.forEach((m) => m.dispose());
      this.scene.remove(v.group);
    });
    this.vortices = [];

    this.rings.forEach((r) => {
      this.scene.remove(r.mesh);
      r.mesh.material.dispose();
    });
    this.rings = [];

    this.flashes.forEach((f) => this.scene.remove(f.light));
    this.flashes = [];
  }
}
