/**
 * PhysicsEngine
 * -------------
 * Slow 3D drift, containment cube wall bounces, elastic sphere-sphere
 * collisions with reaction cooldowns, Frozen immobility/heavy-impact Shatter
 * detection, and Dendro Core collision checks for Burgeon / Hyperbloom.
 */

import * as THREE from 'three';
import { BOUNDS } from './sceneManager.js';

const MIN_SPEED = 0.85;
const MAX_SPEED = 3.4;
const REACTION_COOLDOWN = 1.45;
const HEAVY_IMPACT_SPEED = 2.6;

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

  step(orbs, cores, dt, { onWallBounce, onOrbCollision, onCoreCollision } = {}) {
    for (const [key, remaining] of this.pairCooldowns.entries()) {
      const next = remaining - dt;
      if (next <= 0) this.pairCooldowns.delete(key);
      else this.pairCooldowns.set(key, next);
    }

    // Integrate positions & bounce off arena walls
    for (const orb of orbs) {
      const isFrozen = orb.aura === 'frozen';
      if (isFrozen) {
        orb.velocity.multiplyScalar(Math.pow(0.84, dt * 60));
      }

      orb.position.addScaledVector(orb.velocity, dt);

      if (!isFrozen) {
        const speed = orb.velocity.length();
        if (speed > MAX_SPEED) {
          orb.velocity.multiplyScalar(0.92 + 0.08 * (MAX_SPEED / speed));
        } else if (speed < MIN_SPEED && speed > 0.0001) {
          orb.velocity.multiplyScalar(1 + dt * 0.45);
        }
      }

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

    // Orb-to-Orb elastic collisions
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

        const overlap = (minDist - dist) * 0.5;
        a.position.addScaledVector(this._normal, -overlap);
        b.position.addScaledVector(this._normal, overlap);

        this._relVel.subVectors(b.velocity, a.velocity);
        const impactSpeed = this._relVel.length();
        const velAlongNormal = this._relVel.dot(this._normal);
        if (velAlongNormal < 0) {
          const jImpulse = (-(1 + 0.96) * velAlongNormal) / 2;
          a.velocity.addScaledVector(this._normal, -jImpulse);
          b.velocity.addScaledVector(this._normal, jImpulse);
        }

        const key = this._pairKey(a.id, b.id);
        if (!this.pairCooldowns.has(key)) {
          this.pairCooldowns.set(key, REACTION_COOLDOWN);
          const contactPoint = new THREE.Vector3().addVectors(a.position, b.position).multiplyScalar(0.5);
          if (onOrbCollision) {
            onOrbCollision(a, b, contactPoint, impactSpeed >= HEAVY_IMPACT_SPEED);
          }
        }
      }
    }

    // Dendro Core vs Orb collision checks (triggers Burgeon on Pyro, Hyperbloom on Electro)
    for (let ci = cores.length - 1; ci >= 0; ci--) {
      const core = cores[ci];
      for (const orb of orbs) {
        if (orb.elementId !== 'pyro' && orb.elementId !== 'electro') continue;
        const minDist = core.radius + orb.radius + 0.28;
        if (core.position.distanceToSquared(orb.position) < minDist * minDist) {
          if (onCoreCollision) onCoreCollision(core, orb);
          break;
        }
      }
    }
  }

  pushApart(orbA, orbB, strength = 2.6) {
    if (!orbA || !orbB) return;
    const normal = new THREE.Vector3().subVectors(orbB.position, orbA.position);
    if (normal.lengthSq() < 0.0001) normal.set(1, 0.2, 0);
    normal.normalize();
    if (orbA.aura !== 'frozen') orbA.velocity.addScaledVector(normal, -strength);
    if (orbB.aura !== 'frozen') orbB.velocity.addScaledVector(normal, strength);
  }

  /**
   * Radial AoE knockback impulse (used for Overloaded and Burgeon explosions).
   */
  applyBlast(orbs, center, radius = 4.6, strength = 3.8) {
    for (const orb of orbs) {
      if (orb.aura === 'frozen') continue;
      const diff = new THREE.Vector3().subVectors(orb.position, center);
      const dist = diff.length();
      if (dist > radius || dist < 0.001) continue;
      const falloff = 1 - dist / radius;
      orb.velocity.addScaledVector(diff.normalize(), strength * (0.4 + 0.6 * falloff));
    }
  }
}
