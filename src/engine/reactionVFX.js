/**
 * ReactionVFX
 * -----------
 * Crystal-clear particle, lightning, and vortex visual effects for all 6 reactions:
 *   1. Steam  (Fire + Water)     : Fluffy rising white smoke puffs
 *   2. Melt   (Fire + Ice)       : Outward cyan splash droplets + bright mist
 *   3. Shock  (Water + Electric) : Dynamic jagged lightning line connecting both orbs (1.8s)
 *   4. Burn   (Fire + Nature)    : Rising orange/amber embers attached to Nature orb (4.0s)
 *   5. Spread (Wind + Any)       : Helical vortex swirl tinted in the OTHER element's color
 *   6. Block  (Earth + Any)      : Crisp yellow "clink" flash burst + expanding shock rings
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
    this.particles = [];      // Sprite-based fluffy particles (steam, splash, embers, swirl dots)
    this.bolts = [];          // Active jagged lightning arcs (Shock)
    this.vortices = [];       // Active helical ribbons (Spread)
    this.rings = [];          // Expanding flash rings (Block, Melt, etc.)
    this.flashes = [];        // Short-lived point lights for punchy illumination
    this.ringGeo = new THREE.RingGeometry(0.18, 0.34, 32);
    this.spikeGeo = new THREE.CylinderGeometry(0.015, 0.045, 0.42, 6);
  }

  /**
   * Dispatches the visual effect corresponding to the resolved reaction.
   */
  trigger(reaction, point, orbA = null, orbB = null) {
    switch (reaction.type) {
      case 'steam':
        this.spawnSteam(point);
        break;
      case 'melt':
        this.spawnMelt(point);
        break;
      case 'shock':
        this.spawnShock(point, orbA, orbB);
        break;
      case 'burn':
        this.spawnBurnBurst(point);
        break;
      case 'spread':
        this.spawnSpread(point, reaction.color);
        break;
      case 'block':
        this.spawnBlock(point);
        break;
      default:
        break;
    }
  }

  // 1. STEAM (Fire + Water): Puff of white rising smoke particles
  spawnSteam(origin) {
    this._spawnFlash(origin, '#e6f0ff', 3.5, 0.5);
    this._spawnRing(origin, '#ffffff', 2.4, 0.55);

    const count = 34;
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
      const scale = 0.55 + Math.random() * 0.6;
      sprite.scale.set(scale, scale, 1);
      this.scene.add(sprite);

      const angle = Math.random() * Math.PI * 2;
      const spread = 0.45 + Math.random() * 1.15;
      this.particles.push({
        sprite,
        vel: new THREE.Vector3(
          Math.cos(angle) * spread,
          1.35 + Math.random() * 1.9,
          Math.sin(angle) * spread
        ),
        gravity: -0.35, // slight buoyancy upward
        drag: 0.94,
        age: 0,
        maxAge: 1.05 + Math.random() * 0.7,
        startScale: scale,
        endScale: scale * 2.55,
        startOpacity: 0.68
      });
    }
  }

  // 2. MELT (Fire + Ice): Bright cyan/water splash droplets + flash
  spawnMelt(origin) {
    this._spawnFlash(origin, '#9cf3ff', 5.0, 0.45);
    this._spawnRing(origin, '#6be8ff', 2.7, 0.48);

    const count = 38;
    for (let i = 0; i < count; i++) {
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
        gravity: isSteam ? -0.4 : 6.4, // droplets arc downward crisply
        drag: isSteam ? 0.94 : 0.97,
        age: 0,
        maxAge: isSteam ? 0.95 : 0.68 + Math.random() * 0.42,
        startScale: scale,
        endScale: isSteam ? scale * 2.2 : scale * 0.25,
        startOpacity: isSteam ? 0.55 : 0.95
      });
    }
  }

  // 3. SHOCK (Water + Electric): Bright jagged lightning connecting two orbs for 1.8s
  spawnShock(origin, orbA, orbB) {
    this._spawnFlash(origin, '#c98aff', 6.5, 0.55);
    this._spawnRing(origin, '#d59eff', 2.6, 0.45);

    const anchorA = orbA ? orbA.position : origin.clone().add(new THREE.Vector3(-1.3, 0.2, 0));
    const anchorB = orbB ? orbB.position : origin.clone().add(new THREE.Vector3(1.3, -0.2, 0));

    // Create 2 layered jagged arcs (bright core + soft violet arc) for unmistakable readability
    const segments = 12;
    const makeLine = (color) => {
      const geo = new THREE.BufferGeometry();
      const positions = new Float32Array((segments + 1) * 3);
      geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      const mat = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending
      });
      const line = new THREE.Line(geo, mat);
      this.scene.add(line);
      return line;
    };

    this.bolts.push({
      lines: [makeLine('#ffffff'), makeLine('#c266ff'), makeLine('#70e0ff')],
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

  // 4. BURN (Fire + Nature): Initial fiery burst + ongoing embers spawned from Nature orb
  spawnBurnBurst(origin) {
    this._spawnFlash(origin, '#ff7b24', 5.2, 0.55);
    this._spawnRing(origin, '#ff9436', 2.2, 0.5);
    for (let i = 0; i < 18; i++) {
      this.spawnBurnEmber(origin, 1.3);
    }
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
    const r = Math.random() * 0.56;
    sprite.position.set(
      origin.x + Math.cos(angle) * r,
      origin.y + (Math.random() - 0.3) * 0.45,
      origin.z + Math.sin(angle) * r
    );
    const scale = 0.24 + Math.random() * 0.3;
    sprite.scale.set(scale, scale, 1);
    this.scene.add(sprite);

    this.particles.push({
      sprite,
      vel: new THREE.Vector3(
        (Math.random() - 0.5) * 0.9 * speedBoost,
        (1.6 + Math.random() * 1.9) * speedBoost,
        (Math.random() - 0.5) * 0.9 * speedBoost
      ),
      gravity: -0.6,
      drag: 0.95,
      age: 0,
      maxAge: 0.55 + Math.random() * 0.45,
      startScale: scale,
      endScale: 0.04,
      startOpacity: 0.92
    });
  }

  // 5. SPREAD (Wind + Any): Swirling vortex colored like the OTHER element
  spawnSpread(origin, colorHex) {
    this._spawnFlash(origin, colorHex, 4.8, 0.65);

    const group = new THREE.Group();
    group.position.copy(origin);

    // 3 helical glowing wind ribbons spiraling upward
    const strandCount = 3;
    const matList = [];
    for (let s = 0; s < strandCount; s++) {
      const pts = [];
      const phase = (s / strandCount) * Math.PI * 2;
      const steps = 42;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const angle = phase + t * Math.PI * 4.5;
        const radius = 0.38 + t * 1.55;
        const y = -0.85 + t * 1.95;
        pts.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const tubeGeo = new THREE.TubeGeometry(curve, 44, s === 0 ? 0.032 : 0.056, 6, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: s === 0 ? '#f4fff8' : colorHex,
        transparent: true,
        opacity: s === 0 ? 0.6 : 0.92,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      matList.push(tubeMat);
      group.add(new THREE.Mesh(tubeGeo, tubeMat));
    }

    this.scene.add(group);
    this.vortices.push({
      group,
      materials: matList,
      age: 0,
      maxAge: 1.45,
      spinSpeed: 6.2
    });

    // Matching swirling dust particles tinted with the other element's color
    for (let i = 0; i < 28; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = 0.4 + Math.random() * 0.7;
      const mat = new THREE.SpriteMaterial({
        map: this.particleTex,
        color: i % 4 === 0 ? '#ffffff' : colorHex,
        transparent: true,
        opacity: 0.88,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(
        origin.x + Math.cos(angle) * r,
        origin.y + (Math.random() - 0.5) * 0.6,
        origin.z + Math.sin(angle) * r
      );
      const scale = 0.25 + Math.random() * 0.28;
      sprite.scale.set(scale, scale, 1);
      this.scene.add(sprite);

      // Tangential velocity creates an immediate outward swirl
      this.particles.push({
        sprite,
        vel: new THREE.Vector3(
          -Math.sin(angle) * 2.8 + Math.cos(angle) * 0.9,
          1.1 + Math.random() * 1.4,
          Math.cos(angle) * 2.8 + Math.sin(angle) * 0.9
        ),
        gravity: -0.2,
        drag: 0.96,
        age: 0,
        maxAge: 0.8 + Math.random() * 0.55,
        startScale: scale,
        endScale: scale * 0.2,
        startOpacity: 0.9
      });
    }
  }

  // 6. BLOCK (Earth + Any): Yellow clink flash + crisp bounce rings & radial spikes
  spawnBlock(origin) {
    this._spawnFlash(origin, '#ffe066', 6.5, 0.32);
    this._spawnRing(origin, '#ffe066', 2.4, 0.36);
    this._spawnRing(origin, '#ffffff', 1.65, 0.26, true);

    // Sharp yellow "clink" sparks flying radially
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.SpriteMaterial({
        map: this.particleTex,
        color: i % 2 === 0 ? '#ffe066' : '#fff5b3',
        transparent: true,
        opacity: 1.0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.copy(origin);
      const scale = 0.22 + Math.random() * 0.14;
      sprite.scale.set(scale, scale, 1);
      this.scene.add(sprite);

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 3.2 + Math.random() * 2.4;
      this.particles.push({
        sprite,
        vel: new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta) * speed,
          Math.cos(phi) * speed,
          Math.sin(phi) * Math.sin(theta) * speed
        ),
        gravity: 2.2,
        drag: 0.91,
        age: 0,
        maxAge: 0.34 + Math.random() * 0.18,
        startScale: scale,
        endScale: 0.03,
        startOpacity: 1.0
      });
    }
  }

  _spawnRing(origin, colorHex, maxScale, maxAge, tilted = false) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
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
    const light = new THREE.PointLight(colorHex, intensity, 10, 1.5);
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
      vel: new THREE.Vector3(
        (Math.random() - 0.5) * 3.8,
        (Math.random() - 0.5) * 3.8,
        (Math.random() - 0.5) * 3.8
      ),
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
    // 1. Update sprite particles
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
      const damping = Math.pow(p.drag, dt * 60);
      p.vel.multiplyScalar(damping);
      p.sprite.position.addScaledVector(p.vel, dt);

      const s = p.startScale + (p.endScale - p.startScale) * t;
      p.sprite.scale.set(s, s, 1);
      p.sprite.material.opacity = p.startOpacity * (1 - t * t);
    }

    // 2. Update jagged lightning bolts (Shock)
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

      // Build perpendicular basis vectors so the bolt jitters cleanly in 3D space
      const up = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const sideA = new THREE.Vector3().crossVectors(dir, up).normalize();
      const sideB = new THREE.Vector3().crossVectors(dir, sideA).normalize();

      const fade = t > 0.78 ? (1 - t) / 0.22 : 1;
      b.lines.forEach((line, li) => {
        const attr = line.geometry.getAttribute('position');
        const jitterAmp = (li === 0 ? 0.26 : 0.44) * Math.min(1.4, len * 0.25);
        for (let s = 0; s <= b.segments; s++) {
          const frac = s / b.segments;
          const p = new THREE.Vector3().lerpVectors(start, end, frac);
          if (s > 0 && s < b.segments) {
            const jA = (Math.random() - 0.5) * 2 * jitterAmp;
            const jB = (Math.random() - 0.5) * 2 * jitterAmp;
            p.addScaledVector(sideA, jA).addScaledVector(sideB, jB);
          }
          attr.setXYZ(s, p.x, p.y, p.z);
        }
        attr.needsUpdate = true;
        line.material.opacity = fade * (0.75 + Math.random() * 0.25);
      });

      // Emit intermittent crackling sparks along the lightning arc
      b.sparkAcc += dt;
      if (b.sparkAcc > 0.065) {
        b.sparkAcc = 0;
        const mid = new THREE.Vector3().lerpVectors(start, end, Math.random());
        this._spawnMiniSpark(mid, Math.random() > 0.5 ? '#e4b8ff' : '#7ae8ff');
      }
    }

    // 3. Update helical vortices (Spread)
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

    // 4. Update expanding rings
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
      r.mesh.material.opacity = (1 - t) * 0.85;
      // Face camera so shockwaves always read boldly from any orbit angle
      r.mesh.quaternion.copy(camera.quaternion);
    }

    // 5. Update temporary flash lights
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
