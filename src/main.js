/**
 * 3D Elemental Reaction Simulator — Genshin Impact Edition
 * --------------------------------------------------------
 * Full 7-element system (Pyro, Hydro, Cryo, Electro, Anemo, Geo, Dendro) with
 * core, transformative, amplifying, Swirl, Crystallize, Frozen→Shatter,
 * Bloom→Burgeon/Hyperbloom, Quicken→Aggravate/Spread, persistent aura timer
 * rings, React vs Spawn mode, H-key cheatsheet, and synthesized Web Audio SFX.
 */

import './style.css';
import * as THREE from 'three';
import {
  ELEMENTS,
  ELEMENT_BY_ID,
  ELEMENT_BY_KEY,
  AURA_STYLES,
  resolveReaction,
  resolveCoreReaction
} from './config/elements.js';
import { SceneManager, BOUNDS } from './engine/sceneManager.js';
import { OrbManager } from './engine/orbManager.js';
import { PhysicsEngine } from './engine/physics.js';
import { ReactionVFX } from './engine/reactionVFX.js';
import { SoundEngine } from './engine/audio.js';
import { HUDController } from './ui/hud.js';

const state = {
  activeElementId: 'pyro',
  mode: 'react', // 'react' | 'spawn'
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
  onToggleMode: () => toggleMode(),
  onTogglePause: () => togglePause(),
  onSetSpeed: (s) => {
    state.speed = s;
  },
  onSpawnOrb: () => spawnActiveOrb(),
  onRemoveOrb: () => removeLastOrb(),
  onResetAll: () => resetSimulation(),
  onPreviewReaction: (reactionDef) => previewReaction(reactionDef)
});

hud.setActiveElement(state.activeElementId);
hud.setMode(state.mode);
hud.setMuted(sound.muted);
orbManager.spawnDefaultSet();
hud.updateStats(60, orbManager.orbs.length, orbManager.cores.length);

function selectElement(elementId) {
  if (!ELEMENT_BY_ID[elementId]) return;
  state.activeElementId = elementId;
  hud.setActiveElement(elementId);
  sound.playSelect(Math.max(0, ELEMENTS.findIndex((e) => e.id === elementId)));
}

function toggleMode() {
  state.mode = state.mode === 'react' ? 'spawn' : 'react';
  hud.setMode(state.mode);
  appEl.classList.toggle('spawn-cursor', state.mode === 'spawn');
  sound.playSelect(state.mode === 'spawn' ? 6 : 2);
}

function togglePause() {
  state.paused = !state.paused;
  hud.setPaused(state.paused);
}

function spawnActiveOrb(atPosition = null) {
  if (orbManager.orbs.length >= 26) return;
  const orb = orbManager.spawnOrb(state.activeElementId, atPosition);
  orbManager.flashOrb(orb, '#ffffff', 0.32);
  orbManager.pulseOrb(orb, 0.24);
  sound.playSelect(ELEMENTS.findIndex((e) => e.id === state.activeElementId));
}

function removeLastOrb() {
  if (orbManager.removeLastOrb()) sound.playSelect(0);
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
 * Triggers a Dendro Core reaction (Burgeon on Pyro, Hyperbloom on Electro).
 */
function executeCoreReaction(core, elementId, triggerOrb = null, source = '') {
  const reaction = resolveCoreReaction(elementId);
  if (!reaction) return false;

  const origin = core.position.clone();
  orbManager.removeCore(core);

  if (reaction.type === 'burgeon') {
    vfx.trigger(reaction, origin, triggerOrb, null);
    physics.applyBlast(orbManager.orbs, origin, 5.2, 4.2);
  } else if (reaction.type === 'hyperbloom') {
    const targetOrb = orbManager.findNearestOrb(origin, triggerOrb);
    vfx.trigger(reaction, origin, triggerOrb, targetOrb, { targetOrb });
  }

  sound.playReaction(reaction.type);
  hud.addLogEntry(reaction, 'dendroCore', elementId, source);
  hud.spawnWorldLabel(origin.clone().add(new THREE.Vector3(0, 0.85, 0)), reaction, 'dendroCore', elementId);
  return true;
}

/**
 * Main reaction dispatcher for orb collisions, user clicks, and cheatsheet demos.
 */
function executeReaction(elemA, elemB, point, orbA = null, orbB = null, source = '', options = {}) {
  const auraA = options.auraA ?? orbA?.aura ?? null;
  const auraB = options.auraB ?? orbB?.aura ?? null;

  const reaction = resolveReaction(elemA, elemB, auraA, auraB);
  if (!reaction) return false;

  // Heavy collision on a Frozen orb can also trigger Shatter!
  if (options.heavyImpact && (auraA === 'frozen' || auraB === 'frozen') && reaction.type !== 'shatter') {
    const frozenOrb = orbA?.aura === 'frozen' ? orbA : orbB?.aura === 'frozen' ? orbB : null;
    if (frozenOrb) {
      const shatterRx = { type: 'shatter', name: 'Shatter', color: '#d8fbff', elements: ['frozen', elemB] };
      orbManager.clearAura(frozenOrb);
      vfx.trigger(shatterRx, frozenOrb.position.clone(), orbA, orbB);
      sound.playReaction('shatter');
      hud.addLogEntry(shatterRx, 'frozen', frozenOrb === orbA ? elemB : elemA, 'Impact');
      hud.spawnWorldLabel(frozenOrb.position.clone().add(new THREE.Vector3(0, 0.9, 0)), shatterRx, 'frozen', elemB);
      return true;
    }
  }

  // Handle Electro-Charged linking target for single-orb clicks
  let shockA = orbA;
  let shockB = orbB;
  if (reaction.type === 'electroCharged' && !shockB && shockA) {
    const nearest = orbManager.findNearestOrb(shockA.position, shockA);
    if (nearest && nearest.position.distanceTo(shockA.position) < 8.0) shockB = nearest;
  }

  vfx.trigger(reaction, point, shockA, shockB);
  sound.playReaction(reaction.type);

  // Subtle no-reaction feedback
  if (reaction.type === 'none') {
    if (source !== 'Auto') {
      hud.spawnWorldLabel(point.clone().add(new THREE.Vector3(0, 0.78, 0)), reaction, elemA, elemB);
    }
    if (orbA) orbManager.pulseOrb(orbA, 0.1);
    if (orbB) orbManager.pulseOrb(orbB, 0.1);
    return true;
  }

  hud.addLogEntry(reaction, elemA, elemB, source);
  hud.spawnWorldLabel(point.clone().add(new THREE.Vector3(0, 0.9, 0)), reaction, elemA, elemB);

  // Per-reaction physical & aura mechanics
  switch (reaction.type) {
    case 'vaporize':
      if (orbA && orbB) physics.pushApart(orbA, orbB, 2.6);
      else if (orbA) orbA.velocity.add(new THREE.Vector3(Math.random() - 0.5, 0.4, Math.random() - 0.5).normalize().multiplyScalar(2.2));
      if (orbA) orbManager.flashOrb(orbA, '#ffffff', 0.35);
      if (orbB) orbManager.flashOrb(orbB, '#ffffff', 0.35);
      break;

    case 'melt':
      if (orbA?.elementId === 'cryo') orbManager.applyMeltEffect(orbA);
      if (orbB?.elementId === 'cryo') orbManager.applyMeltEffect(orbB);
      if (orbA?.elementId === 'pyro') orbManager.flashOrb(orbA, '#ffd480', 0.32);
      if (orbB?.elementId === 'pyro') orbManager.flashOrb(orbB, '#ffd480', 0.32);
      break;

    case 'overloaded':
      physics.applyBlast(orbManager.orbs, point, 4.8, 3.9);
      if (orbA) orbManager.flashOrb(orbA, '#ff944d', 0.45);
      if (orbB) orbManager.flashOrb(orbB, '#d07aff', 0.45);
      break;

    case 'frozen': {
      const target = orbA?.elementId === 'hydro' ? orbA : orbB?.elementId === 'hydro' ? orbB : orbA;
      if (target) orbManager.applyAura(target, 'frozen');
      break;
    }

    case 'shatter':
      if (orbA?.aura === 'frozen') orbManager.clearAura(orbA);
      if (orbB?.aura === 'frozen') orbManager.clearAura(orbB);
      if (orbA && orbB) physics.pushApart(orbA, orbB, 2.8);
      break;

    case 'electroCharged':
      if (shockA) orbManager.applyAura(shockA, 'electroCharged');
      if (shockB) orbManager.applyAura(shockB, 'electroCharged');
      break;

    case 'superconduct':
      if (orbA && orbB) physics.pushApart(orbA, orbB, 2.2);
      if (orbA) orbManager.flashOrb(orbA, '#99f3ff', 0.38);
      if (orbB) orbManager.flashOrb(orbB, '#cf8cff', 0.38);
      break;

    case 'burning': {
      const target = orbA?.elementId === 'dendro' ? orbA : orbB?.elementId === 'dendro' ? orbB : orbA;
      if (target) orbManager.applyAura(target, 'burning');
      break;
    }

    case 'swirl':
      if (orbA) orbManager.pulseOrb(orbA, 0.22);
      if (orbB) orbManager.pulseOrb(orbB, 0.22);
      break;

    case 'crystallize':
      orbManager.spawnCrystallizeShard(point, reaction.absorbedElement);
      if (orbA && orbB) physics.pushApart(orbA, orbB, 1.8);
      break;

    case 'bloom':
      orbManager.spawnDendroCore(point.clone().add(new THREE.Vector3(0, 0.35, 0)));
      break;

    case 'quicken': {
      const target = orbA?.elementId === 'dendro' ? orbA : orbB?.elementId === 'dendro' ? orbB : orbA;
      if (target) orbManager.applyAura(target, 'quicken');
      break;
    }

    case 'aggravate':
      if (orbA) orbManager.flashOrb(orbA, '#d88aff', 0.4);
      if (orbB) orbManager.flashOrb(orbB, '#d88aff', 0.4);
      break;

    case 'spread':
      if (orbA) orbManager.flashOrb(orbA, '#70ff6b', 0.4);
      if (orbB) orbManager.flashOrb(orbB, '#70ff6b', 0.4);
      break;

    default:
      break;
  }

  return true;
}

/**
 * Clean center-stage preview for EVERY reaction in the cheatsheet (including multi-step!).
 */
function previewReaction(def) {
  const [a, b] = def.previewPair;

  // Multi-step core reactions: Burgeon / Hyperbloom
  if (a === 'core') {
    const core = orbManager.spawnDendroCore(new THREE.Vector3(0, 0.2, 0.6));
    let triggerOrb = orbManager.orbs.find((o) => o.elementId === b);
    if (!triggerOrb) triggerOrb = orbManager.spawnOrb(b, new THREE.Vector3(-1.3, 0.1, 0.6));
    executeCoreReaction(core, b, triggerOrb, 'Demo');
    return;
  }

  // Aura-gated Shatter demo (auto-freezes a Hydro orb first, then hits with Geo!)
  if (a === 'frozen') {
    let hydro = orbManager.orbs.find((o) => o.elementId === 'hydro');
    if (!hydro) hydro = orbManager.spawnOrb('hydro');
    let geo = orbManager.orbs.find((o) => o.elementId === 'geo');
    if (!geo) geo = orbManager.spawnOrb('geo');

    hydro.position.set(-0.9, 0.15, 0.6);
    geo.position.set(0.95, 0.05, 0.6);
    orbManager.applyAura(hydro, 'frozen');
    executeReaction('hydro', 'geo', hydro.position.clone().lerp(geo.position, 0.5), hydro, geo, 'Demo', { auraA: 'frozen' });
    return;
  }

  // Aura-gated Quicken → Aggravate / Spread demo
  if (a === 'quicken') {
    let dendro = orbManager.orbs.find((o) => o.elementId === 'dendro');
    if (!dendro) dendro = orbManager.spawnOrb('dendro');
    let partner = orbManager.orbs.find((o) => o.elementId === b && o !== dendro);
    if (!partner) partner = orbManager.spawnOrb(b);

    dendro.position.set(-0.85, 0.15, 0.6);
    partner.position.set(0.9, 0.05, 0.6);
    orbManager.applyAura(dendro, 'quicken');
    executeReaction('dendro', b, dendro.position.clone().lerp(partner.position, 0.5), dendro, partner, 'Demo', { auraA: 'quicken' });
    return;
  }

  // Standard 2-orb reactions
  let orbA = orbManager.orbs.find((o) => o.elementId === a);
  let orbB = orbManager.orbs.find((o) => o.elementId === b && o !== orbA);
  if (!orbA) orbA = orbManager.spawnOrb(a);
  if (!orbB) orbB = orbManager.spawnOrb(b);

  const offset = def.id === 'electroCharged' ? 1.85 : 1.02;
  orbA.position.set(-offset, 0.2, 0.6);
  orbB.position.set(offset, -0.05, 0.6);
  orbA.velocity.set(-0.55, 0.12, 0.12);
  orbB.velocity.set(0.55, -0.12, -0.12);

  const mid = new THREE.Vector3().addVectors(orbA.position, orbB.position).multiplyScalar(0.5);
  executeReaction(a, b, mid, orbA, orbB, 'Demo');
}

// --- Raycasting for Hover, React Mode, and Spawn Mode ---
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
const spawnPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
const intersectPt = new THREE.Vector3();
let pointerDownPos = { x: 0, y: 0 };

function updatePointerNDC(event) {
  const rect = sceneManager.renderer.domElement.getBoundingClientRect();
  pointerNDC.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointerNDC.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

function pickTarget(event) {
  updatePointerNDC(event);
  raycaster.setFromCamera(pointerNDC, sceneManager.camera);
  const hits = raycaster.intersectObjects(orbManager.getHitMeshes(), false);
  return hits.length > 0 ? hits[0].object.userData.target : null;
}

const dom = sceneManager.renderer.domElement;

dom.addEventListener('pointermove', (e) => {
  const activeDef = ELEMENT_BY_ID[state.activeElementId];

  if (state.mode === 'spawn') {
    orbManager.setHovered(null);
    appEl.classList.remove('orb-hover');
    hud.updateHoverTooltip(true, e.clientX, e.clientY, `Click to spawn <strong style="color:${activeDef.color}">${activeDef.name}</strong> orb`);
    return;
  }

  const target = pickTarget(e);
  orbManager.setHovered(target, activeDef.color);
  appEl.classList.toggle('orb-hover', Boolean(target));

  if (!target) {
    hud.updateHoverTooltip(false);
    return;
  }

  if (target.kind === 'core') {
    const coreRx = resolveCoreReaction(state.activeElementId);
    const info = coreRx
      ? `Click → <strong style="color:${coreRx.color}">${coreRx.name}!</strong> (${activeDef.name} + Dendro Core)`
      : `Dendro Core (${target.life.toFixed(1)}s left) — hit with Pyro or Electro`;
    hud.updateHoverTooltip(true, e.clientX, e.clientY, info);
    return;
  }

  const rx = resolveReaction(state.activeElementId, target.elementId, null, target.aura);
  const auraTag = target.aura ? ` <span style="color:${AURA_STYLES[target.aura]?.color}">[${AURA_STYLES[target.aura]?.label}]</span>` : '';
  const info =
    rx && rx.type !== 'none'
      ? `Click → <strong style="color:${rx.color}">${rx.name}!</strong> (${activeDef.name} + ${target.def.name}${auraTag})`
      : `${activeDef.name} + ${target.def.name}${auraTag} — No reaction`;
  hud.updateHoverTooltip(true, e.clientX, e.clientY, info);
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
  if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) return;

  // SPAWN MODE: clicking spawns a new orb of the active element in 3D space
  if (state.mode === 'spawn') {
    updatePointerNDC(e);
    raycaster.setFromCamera(pointerNDC, sceneManager.camera);
    if (raycaster.ray.intersectPlane(spawnPlane, intersectPt)) {
      intersectPt.x = THREE.MathUtils.clamp(intersectPt.x, -BOUNDS.halfX + 0.9, BOUNDS.halfX - 0.9);
      intersectPt.y = THREE.MathUtils.clamp(intersectPt.y, -BOUNDS.halfY + 0.9, BOUNDS.halfY - 0.9);
      intersectPt.z = THREE.MathUtils.clamp((Math.random() - 0.5) * 1.4, -BOUNDS.halfZ + 1, BOUNDS.halfZ - 1);
      spawnActiveOrb(intersectPt.clone());
    }
    return;
  }

  // REACT MODE: clicking an orb or Dendro Core triggers a reaction
  const target = pickTarget(e);
  if (!target) return;

  if (target.kind === 'core') {
    if (!executeCoreReaction(target, state.activeElementId, null, 'Click')) {
      vfx.spawnFizzle(target.position);
      sound.playReaction('none');
    }
    return;
  }

  orbManager.pulseOrb(target, 0.2);
  executeReaction(state.activeElementId, target.elementId, target.position.clone(), target, null, 'Click');
});

// Keyboard shortcuts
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
    case 'tab':
      e.preventDefault();
      toggleMode();
      break;
    case 'h':
    case 'g':
      hud.toggleGuide();
      break;
    case 'm':
      hud.setMuted(sound.toggleMute());
      break;
    case 'r':
      sceneManager.resetCamera();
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

// --- Main Loop ---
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

  if (simDt > 0) {
    physics.step(orbManager.orbs, orbManager.cores, simDt, {
      onWallBounce: (orb, axis, sign) => {
        sceneManager.spawnWallRipple(orb.position, axis, sign, orb.def.color);
      },
      onOrbCollision: (orbA, orbB, contactPoint, heavyImpact) => {
        executeReaction(orbA.elementId, orbB.elementId, contactPoint, orbA, orbB, 'Auto', { heavyImpact });
      },
      onCoreCollision: (core, orb) => {
        executeCoreReaction(core, orb.elementId, orb, 'Auto');
      }
    });

    // Ongoing aura visual emitters (Burning flames!)
    for (const orb of orbManager.orbs) {
      if (orb.aura === 'burning') {
        orb.burnEmitterAcc += simDt;
        if (orb.burnEmitterAcc >= 0.055) {
          orb.burnEmitterAcc = 0;
          vfx.spawnBurnEmber(orb.position, 0.92);
        }
      }
    }
  }

  orbManager.update(realDt, state.elapsed, sceneManager.camera, {
    onCoreExpired: (pos) => {
      // Dendro Core naturally pops with a subtle green puff when timer ends
      vfx.spawnBloom(pos);
    }
  });
  vfx.update(simDt > 0 ? simDt : realDt * 0.25, sceneManager.camera);
  sceneManager.update(simDt, realDt);
  hud.updateFloatingLabels(realDt, sceneManager);
  sceneManager.render();

  fpsAcc += realDt;
  fpsFrames++;
  fpsTimer += realDt;
  if (fpsTimer >= 0.35) {
    const fps = fpsAcc > 0 ? fpsFrames / fpsAcc : 60;
    hud.updateStats(fps, orbManager.orbs.length, orbManager.cores.length);
    fpsAcc = 0;
    fpsFrames = 0;
    fpsTimer = 0;
  }
}

requestAnimationFrame(animate);
