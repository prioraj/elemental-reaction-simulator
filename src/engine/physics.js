/**
 * PhysicsEngine
 * -------------
 * Handles slow 3D orbital drift, clean bouncing off the visible containment
 * cube boundaries, and elastic sphere-sphere collision detection with cooldowns
 * so reactions remain distinct and never spam repeatedly every frame.
 */

import * as THREE from 'three';
import { BOUNDS } from './sceneManager.js';

const MIN_SPEED = 0.85;
const MAX_SPEED = 3.2;
const REACTION_COOLDOWN = 1.45; // seconds before the exact same orb pair triggers again

export class PhysicsEngine {
  constructor() {
    this.pairCooldowns = new Map();
    this._delta = new THREE.Vector3();
    this._normal = new THREE.Vector3();
    this._relVel = new THREE.Vector3();
  }

  _pairKey(idA, idB) {
    return idA < idB ? `${idA}:${idB}` : `${idB}:${idA}`;
  }

  resetCooldowns() {
    this.pairCooldowns.clear();
  }

  /**
   * Advances orb positions, resolves wall bounces and orb-orb collisions,
   * and fires callbacks for visible wall hits and elemental collisions.
   */
  step(orbs, dt, { onWallBounce, onOrbCollision } = {}) {
    // 1. Tick down active pair cooldowns
    for (const [key, remaining] of this.pairCooldowns.entries()) {
      const next = remaining - dt;
      if (next <= 0) this.pairCooldowns.delete(key);
      else this.pairCooldowns.set(key, next);
    }

    // 2. Integrate positions and softly regulate speed
    for (const orb of orbs) {
      orb.position.addScaledVector(orb.velocity, dt);

      const speed = orb.velocity.length();
      if (speed > MAX_SPEED) {
        orb.velocity.multiplyScalar(0.92 + 0.08 * (MAX_SPEED / speed));
      } else if (speed < MIN_SPEED && speed > 0.0001) {
        orb.velocity.multiplyScalar(1 + dt * 0.45);
      }

      // 3. Bounce cleanly off all 6 arena walls
      const r = orb.radius;
      if (orb.position.x > BOUNDS.halfX - r) {
        orb.position.x = BOUNDS.halfX - r;
        orb.velocity.x = -Math.abs(orb.velocity.x);
        if (onWallBounce) onWallBounce(orb, 'x', 1);
      } else if (orb.position.x < -BOUNDS.halfX + r) {
        orb.position.x = -BOUNDS.halfX + r;
        orb.velocity.x = Math.abs(orb.velocity.x);
        if (onWallBounce) onWallBounce(orb, 'x', -1);
      }

      if (orb.position.y > BOUNDS.halfY - r) {
        orb.position.y = BOUNDS.halfY - r;
        orb.velocity.y = -Math.abs(orb.velocity.y);
        if (onWallBounce) onWallBounce(orb, 'y', 1);
      } else if (orb.position.y < -BOUNDS.halfY + r) {
        orb.position.y = -BOUNDS.halfY + r;
        orb.velocity.y = Math.abs(orb.velocity.y);
        if (onWallBounce) onWallBounce(orb, 'y', -1);
      }

      if (orb.position.z > BOUNDS.halfZ - r) {
        orb.position.z = BOUNDS.halfZ - r;
        orb.velocity.z = -Math.abs(orb.velocity.z);
        if (onWallBounce) onWallBounce(orb, 'z', 1);
      } else if (orb.position.z < -BOUNDS.halfZ + r) {
        orb.position.z = -BOUNDS.halfZ + r;
        orb.velocity.z = Math.abs(orb.velocity.z);
        if (onWallBounce) onWallBounce(orb, 'z', -1);
      }
    }

    // 4. Pairwise sphere-sphere collision resolution
    for (let i = 0; i < orbs.length; i++) {
      for (let j = i + 1; j < orbs.length; j++) {
        const a = orbs[i];
        const b = orbs[j];

        this._delta.subVectors(b.position, a.position);
        const distSq = this._delta.lengthSq();
        const minDist = a.radius + b.radius;

        if (distSq >= minDist * minDist || distSq < 0.00001) continue;

        const dist = Math.sqrt(distSq);
        this._normal.copy(this._delta).divideScalar(dist);

        // Separate overlapping spheres equally
        const overlap = (minDist - dist) * 0.5;
        a.position.addScaledVector(this._normal, -overlap);
        b.position.addScaledVector(this._normal, overlap);

        // Elastic impulse along collision normal
        this._relVel.subVectors(b.velocity, a.velocity);
        const velAlongNormal = this._relVel.dot(this._normal);
        if (velAlongNormal < 0) {
          const restitution = 0.96;
          const jImpulse = (-(1 + restitution) * velAlongNormal) / 2;
          a.velocity.addScaledVector(this._normal, -jImpulse);
          b.velocity.addScaledVector(this._normal, jImpulse);
        }

        // Notify reaction system if cooldown has elapsed
        const key = this._pairKey(a.id, b.id);
        if (!this.pairCooldowns.has(key)) {
          this.pairCooldowns.set(key, REACTION_COOLDOWN);
          const contactPoint = new THREE.Vector3().addVectors(a.position, b.position).multiplyScalar(0.5);
          if (onOrbCollision) onOrbCollision(a, b, contactPoint, this._normal.clone());
        }
      }
    }
  }

  /**
   * Extra push-apart impulse used for Steam (Fire + Water) and Block (Earth + Any).
   */
  pushApart(orbA, orbB, strength = 2.6) {
    if (!orbA || !orbB) return;
    const normal = new THREE.Vector3().subVectors(orbB.position, orbA.position);
    if (normal.lengthSq() < 0.0001) normal.set(1, 0.2, 0);
    normal.normalize();
    orbA.velocity.addScaledVector(normal, -strength);
    orbB.velocity.addScaledVector(normal, strength);
  }
}
