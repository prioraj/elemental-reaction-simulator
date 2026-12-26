/**
 * 3D Elemental Reaction Simulator — Main Entry Point
 * --------------------------------------------------
 * Connects the Three.js scene, procedural elemental orbs, physics engine,
 * 6 reaction VFX systems, Web Audio synthesizer, raycast click interaction,
 * and glassmorphic HUD controls.
 */

import './style.css';
import * as THREE from 'three';
import { ELEMENTS, ELEMENT_BY_ID, ELEMENT_BY_KEY, resolveReaction } from './config/elements.js';
import { SceneManager } from './engine/sceneManager.js';
import { OrbManager } from './engine/orbManager.js';
import { PhysicsEngine } from './engine/physics.js';
import { ReactionVFX } from './engine/reactionVFX.js';
import { SoundEngine } from './engine/audio.js';
import { HUDController } from './ui/hud.js';

// Application state
const state = {
  activeElementId: 'fire',
  paused: false,
  speed: 1.0,
  elapsed: 0
};

const appEl = document.getElementById('app');
const sceneManager = new SceneManager(appEl);
const orbManager = new OrbManager(sceneManager.scene);
const physics = new PhysicsEngine();
const vfx = new ReactionVFX(sceneManager.scene);
const sound = new SoundEngine();

const hud = new HUDController({
  onSelectElement: (id) => selectElement(id),
  onToggleMute: () => sound.toggleMute(),
  onResetCamera: () => sceneManager.resetCamera(),
  onTogglePause: () => togglePause(),
  onSetSpeed: (s) => {
    state.speed = s;
  },
  onSpawnOrb: () => spawnActiveOrb(),
  onRemoveOrb: () => removeLastOrb(),
  onResetAll: () => resetSimulation(),
  onPreviewReaction: (reactionDef) => previewReaction(reactionDef)
});

// Initialize HUD state & default 7 orbs
hud.setActiveElement(state.activeElementId);
hud.setMuted(sound.muted);
orbManager.spawnDefaultSet();
hud.updateStats(60, orbManager.orbs.length);

function selectElement(elementId) {
  if (!ELEMENT_BY_ID[elementId]) return;
  state.activeElementId = elementId;
  hud.setActiveElement(elementId);
  const idx = ELEMENTS.findIndex((e) => e.id === elementId);
  sound.playSelect(Math.max(0, idx));
}

function togglePause() {
  state.paused = !state.paused;
  hud.setPaused(state.paused);
}

function spawnActiveOrb() {
  if (orbManager.orbs.length >= 24) return;
  const orb = orbManager.spawnOrb(state.activeElementId);
  orbManager.flashOrb(orb, '#ffffff', 0.35);
  orbManager.pulseOrb(orb, 0.25);
  sound.playSelect(ELEMENTS.findIndex((e) => e.id === state.activeElementId));
}

function removeLastOrb() {
  if (orbManager.removeLastOrb()) {
    sound.playSelect(0);
  }
}

function resetSimulation() {
  vfx.clearAll();
  physics.resetCooldowns();
  orbManager.spawnDefaultSet();
  sceneManager.resetCamera();
  hud.clearLog();
  state.paused = false;
  hud.setPaused(false);
  sound.playSelect(2);
}

/**
 * Core reaction dispatcher shared by automatic collisions, user clicks, and previews.
 */
function executeReaction(elemA, elemB, point, orbA = null, orbB = null, source = '') {
  const reaction = resolveReaction(elemA, elemB);
  if (!reaction) return false;

  // For Shock clicked by player on a single orb, link to nearest orb or a floating point
  let shockA = orbA;
  let shockB = orbB;
  if (reaction.type === 'shock' && !shockB && shockA) {
    let best = null;
    let bestDist = Infinity;
    for (const candidate of orbManager.orbs) {
      if (candidate === shockA) continue;
      const d = candidate.position.distanceTo(shockA.position);
      if (d < bestDist) {
        bestDist = d;
        best = candidate;
      }
    }
    if (best && bestDist < 7.5) {
      shockB = best;
    }
  }

  vfx.trigger(reaction, point, shockA, shockB);
  sound.playReaction(reaction.type);
  hud.addLogEntry(reaction, elemA, elemB, source);
  hud.spawnWorldLabel(point.clone().add(new THREE.Vector3(0, 0.9, 0)), reaction, elemA, elemB);

  // Per-reaction orb behaviors required by spec
  if (reaction.type === 'steam') {
    if (orbA && orbB) {
      physics.pushApart(orbA, orbB, 2.5);
    } else if (orbA) {
      orbA.velocity.add(
        new THREE.Vector3(Math.random() - 0.5, 0.4, Math.random() - 0.5).normalize().multiplyScalar(2.2)
      );
    }
    if (orbA) orbManager.flashOrb(orbA, '#ffffff', 0.35);
    if (orbB) orbManager.flashOrb(orbB, '#ffffff', 0.35);
  } else if (reaction.type === 'melt') {
    if (orbA && orbA.elementId === 'ice') orbManager.applyMeltEffect(orbA);
    if (orbB && orbB.elementId === 'ice') orbManager.applyMeltEffect(orbB);
    if (orbA && orbA.elementId === 'fire') orbManager.flashOrb(orbA, '#ffd480', 0.32);
    if (orbB && orbB.elementId === 'fire') orbManager.flashOrb(orbB, '#ffd480', 0.32);
  } else if (reaction.type === 'shock') {
    if (shockA) orbManager.flashOrb(shockA, '#e1b8ff', 0.5);
    if (shockB) orbManager.flashOrb(shockB, '#a6ecff', 0.5);
  } else if (reaction.type === 'burn') {
    if (orbA && orbA.elementId === 'nature') orbManager.applyBurnEffect(orbA, 4.0);
    if (orbB && orbB.elementId === 'nature') orbManager.applyBurnEffect(orbB, 4.0);
  } else if (reaction.type === 'spread') {
    if (orbA) orbManager.pulseOrb(orbA, 0.2);
    if (orbB) orbManager.pulseOrb(orbB, 0.2);
  } else if (reaction.type === 'block') {
    if (orbA && orbB) {
      physics.pushApart(orbA, orbB, 2.35);
    } else if (orbA) {
      orbA.velocity.negate().normalize().multiplyScalar(2.4);
    }
    if (orbA) {
      orbManager.flashOrb(orbA, '#ffe066', 0.42);
      orbManager.pulseOrb(orbA, 0.22);
    }
    if (orbB) {
      orbManager.flashOrb(orbB, '#ffe066', 0.42);
      orbManager.pulseOrb(orbB, 0.22);
    }
  }

  return true;
}

/**
 * Finds or creates a matching pair for a clean center-stage demo of any reaction.
 */
function previewReaction(reactionDef) {
  const [elemA, elemB] = reactionDef.previewPair;
  let orbA = orbManager.orbs.find((o) => o.elementId === elemA);
  let orbB = orbManager.orbs.find((o) => o.elementId === elemB && o !== orbA);

  if (!orbA) orbA = orbManager.spawnOrb(elemA);
  if (!orbB) orbB = orbManager.spawnOrb(elemB);

  // Stage both orbs cleanly near the center facing the camera
  const offset = reactionDef.id === 'shock' ? 1.85 : 1.05;
  orbA.position.set(-offset, 0.25, 0.6);
  orbB.position.set(offset, -0.1, 0.6);
  orbA.velocity.set(-0.6, 0.12, 0.15);
  orbB.velocity.set(0.6, -0.12, -0.15);

  const mid = new THREE.Vector3().addVectors(orbA.position, orbB.position).multiplyScalar(0.5);
  executeReaction(elemA, elemB, mid, orbA, orbB, 'Demo');
}

// --- Raycasting for Hover Tooltip & Click-to-React ---
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
let pointerDownPos = { x: 0, y: 0 };

function updatePointerNDC(event) {
  const rect = sceneManager.renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

function pickOrb(event) {
  updatePointerNDC(event);
  raycaster.setFromCamera(pointerNDC, sceneManager.camera);
  const hits = raycaster.intersectObjects(orbManager.getHitMeshes(), false);
  return hits.length > 0 ? hits[0].object.userData.orb : null;
}

const dom = sceneManager.renderer.domElement;

dom.addEventListener('pointermove', (e) => {
  const orb = pickOrb(e);
  const activeDef = ELEMENT_BY_ID[state.activeElementId];
  orbManager.setHovered(orb, activeDef.color);
  appEl.classList.toggle('orb-hover', Boolean(orb));

  if (orb) {
    const preview = resolveReaction(state.activeElementId, orb.elementId);
    const info = preview
      ? `Click → <strong style="color:${preview.color}">${preview.name}</strong> (${activeDef.name} + ${orb.def.name})`
      : orb.elementId === state.activeElementId
        ? `Same element (${orb.def.name}) — press 1–7 to switch`
        : `${activeDef.name} + ${orb.def.name} (No reaction)`;
    hud.updateHoverTooltip(true, e.clientX, e.clientY, info);
  } else {
    hud.updateHoverTooltip(false);
  }
});

dom.addEventListener('pointerleave', () => {
  orbManager.setHovered(null);
  appEl.classList.remove('orb-hover');
  hud.updateHoverTooltip(false);
});

dom.addEventListener('pointerdown', (e) => {
  pointerDownPos = { x: e.clientX, y: e.clientY };
});

dom.addEventListener('pointerup', (e) => {
  if (e.button !== 0) return;
  const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  // Ignore pointer releases that were actually camera orbit drags
  if (dist > 6) return;

  const orb = pickOrb(e);
  if (!orb) return;

  orbManager.pulseOrb(orb, 0.22);
  const triggered = executeReaction(
    state.activeElementId,
    orb.elementId,
    orb.position.clone(),
    orb,
    null,
    'Click'
  );

  if (!triggered) {
    // Gentle visual nudge when clicking an incompatible pair or same element
    orbManager.flashOrb(orb, ELEMENT_BY_ID[state.activeElementId].color, 0.26);
    sound.playSelect(0);
  }
});

// Keyboard shortcuts: 1-7 select element, Space pause, M mute, R camera, G guide, +/- orbs
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

  if (ELEMENT_BY_KEY[e.key]) {
    selectElement(ELEMENT_BY_KEY[e.key].id);
    return;
  }

  switch (e.key.toLowerCase()) {
    case ' ':
      e.preventDefault();
      togglePause();
      break;
    case 'm':
      hud.setMuted(sound.toggleMute());
      break;
    case 'r':
      sceneManager.resetCamera();
      break;
    case 'g':
      hud.toggleGuide();
      break;
    case '+':
    case '=':
      spawnActiveOrb();
      break;
    case '-':
    case '_':
      removeLastOrb();
      break;
    default:
      break;
  }
});

// --- Main Render & Simulation Loop ---
let lastTime = performance.now();
let fpsAcc = 0;
let fpsFrames = 0;
let fpsTimer = 0;

function animate(now) {
  requestAnimationFrame(animate);

  const realDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const simDt = state.paused ? 0 : realDt * state.speed;
  state.elapsed += simDt;

  // Step 3D physics & automatic collision reactions
  if (simDt > 0) {
    physics.step(orbManager.orbs, simDt, {
      onWallBounce: (orb, axis, sign) => {
        sceneManager.spawnWallRipple(orb.position, axis, sign, orb.def.color);
      },
      onOrbCollision: (orbA, orbB, contactPoint) => {
        executeReaction(orbA.elementId, orbB.elementId, contactPoint, orbA, orbB, 'Auto');
      }
    });

    // Emit rising orange flames continuously on any burning Nature orb
    for (const orb of orbManager.orbs) {
      if (orb.burnTimer > 0) {
        orb.burnEmitterAcc += simDt;
        if (orb.burnEmitterAcc >= 0.055) {
          orb.burnEmitterAcc = 0;
          vfx.spawnBurnEmber(orb.position, 0.92);
        }
      }
    }
  }

  orbManager.update(realDt, state.elapsed, sceneManager.camera);
  vfx.update(simDt > 0 ? simDt : realDt * 0.25, sceneManager.camera);
  sceneManager.update(simDt, realDt);
  hud.updateFloatingLabels(realDt, sceneManager);
  sceneManager.render();

  // Refresh FPS & orb count every 0.35s
  fpsAcc += realDt;
  fpsFrames++;
  fpsTimer += realDt;
  if (fpsTimer >= 0.35) {
    const fps = fpsAcc > 0 ? fpsFrames / fpsAcc : 60;
    hud.updateStats(fps, orbManager.orbs.length);
    fpsAcc = 0;
    fpsFrames = 0;
    fpsTimer = 0;
  }
}

requestAnimationFrame(animate);
