/**
 * HUDController
 * -------------
 * Renders the Genshin active-element corner indicator, React/Spawn mode toggle,
 * grouped Reaction Cheatsheet (toggle with H), bottom-left compact live log,
 * floating 3D-projected reaction callouts with anti-overlap stacking, and
 * simulation showcase controls.
 */

import { ELEMENTS, ELEMENT_BY_ID, REACTION_GROUPS } from '../config/elements.js';

const NAME_MAP = {
  ...Object.fromEntries(ELEMENTS.map((e) => [e.id, e.name])),
  dendroCore: 'Dendro Core',
  core: 'Dendro Core',
  frozen: 'Frozen',
  quicken: 'Quicken'
};

export class HUDController {
  constructor(callbacks) {
    this.callbacks = callbacks;

    this.activeSwatch = document.getElementById('active-swatch');
    this.activeKey = document.getElementById('active-key');
    this.activeName = document.getElementById('active-name');
    this.modeIndicator = document.getElementById('mode-indicator');
    this.modeText = document.getElementById('mode-text');
    this.elementBar = document.getElementById('element-bar');
    this.reactionList = document.getElementById('reaction-list');
    this.reactionLog = document.getElementById('reaction-log');
    this.worldLabelsEl = document.getElementById('world-labels');
    this.guidePanel = document.getElementById('guide-panel');
    this.hoverTooltip = document.getElementById('hover-tooltip');
    this.fpsReadout = document.getElementById('fps-readout');
    this.orbCountReadout = document.getElementById('orb-count-readout');
    this.coreCountWrap = document.getElementById('core-count-wrap');
    this.coreCountReadout = document.getElementById('core-count-readout');

    this.btnGuide = document.getElementById('btn-guide');
    this.btnMute = document.getElementById('btn-mute');
    this.btnCam = document.getElementById('btn-cam');
    this.btnMode = document.getElementById('btn-mode');
    this.btnPause = document.getElementById('btn-pause');
    this.btnSpawn = document.getElementById('btn-spawn');
    this.btnRemove = document.getElementById('btn-remove');
    this.btnReset = document.getElementById('btn-reset');
    this.btnClearLog = document.getElementById('btn-clear-log');
    this.speedBtns = Array.from(document.querySelectorAll('.speed-btn'));

    this.elementBtns = new Map();
    this.floatingLabels = [];
    this.logCount = 0;

    this._buildElementBar();
    this._buildReactionCheatsheet();
    this._wireControls();
  }

  _buildElementBar() {
    ELEMENTS.forEach((el) => {
      const btn = document.createElement('button');
      btn.className = 'el-btn';
      btn.style.setProperty('--el-color', el.color);
      btn.title = `Press ${el.key} to select ${el.name} (${el.description})`;
      btn.innerHTML = `
        <span class="el-dot" style="background:${el.color}; opacity:${el.id === 'anemo' ? 0.65 : 1};"></span>
        <span class="el-key">${el.key}</span>
        <span class="el-name">${el.name}</span>
      `;
      btn.addEventListener('click', () => this.callbacks.onSelectElement(el.id));
      this.elementBar.appendChild(btn);
      this.elementBtns.set(el.id, btn);
    });
  }

  _buildReactionCheatsheet() {
    REACTION_GROUPS.forEach((group) => {
      const title = document.createElement('div');
      title.className = 'reaction-group-title';
      title.textContent = group.title;
      this.reactionList.appendChild(title);

      group.items.forEach((r) => {
        const card = document.createElement('button');
        card.className = 'reaction-card';
        card.innerHTML = `
          <div class="rc-top">
            <span class="rc-name" style="color:${r.color}">${r.name}</span>
            <span class="rc-formula">${r.formula}</span>
          </div>
          <div class="rc-desc">${r.summary}</div>
        `;
        card.title = `Click to stage & demo ${r.name} (${r.formula})`;
        card.addEventListener('click', () => this.callbacks.onPreviewReaction(r));
        this.reactionList.appendChild(card);
      });
    });
  }

  _wireControls() {
    this.btnGuide.addEventListener('click', () => this.toggleGuide());
    this.btnMute.addEventListener('click', () => this.setMuted(this.callbacks.onToggleMute()));
    this.btnCam.addEventListener('click', () => this.callbacks.onResetCamera());
    this.btnMode.addEventListener('click', () => this.callbacks.onToggleMode());
    this.modeIndicator.addEventListener('click', () => this.callbacks.onToggleMode());
    this.btnPause.addEventListener('click', () => this.callbacks.onTogglePause());
    this.btnSpawn.addEventListener('click', () => this.callbacks.onSpawnOrb());
    this.btnRemove.addEventListener('click', () => this.callbacks.onRemoveOrb());
    this.btnReset.addEventListener('click', () => this.callbacks.onResetAll());
    this.btnClearLog.addEventListener('click', () => this.clearLog());

    this.speedBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const speed = parseFloat(btn.dataset.speed);
        this.setSpeed(speed);
        this.callbacks.onSetSpeed(speed);
      });
    });
  }

  setActiveElement(elementId) {
    const el = ELEMENT_BY_ID[elementId];
    if (!el) return;

    this.activeKey.textContent = el.key;
    this.activeName.textContent = el.name;
    this.activeSwatch.textContent = el.icon;
    this.activeSwatch.style.background =
      el.id === 'anemo'
        ? `radial-gradient(circle at 30% 30%, #ffffff, ${el.color} 70%)`
        : `radial-gradient(circle at 32% 28%, ${el.accent}, ${el.color} 68%)`;
    this.activeSwatch.style.boxShadow = `0 0 18px ${el.color}`;
    this.activeSwatch.style.transform = 'scale(1.12)';
    setTimeout(() => {
      this.activeSwatch.style.transform = 'scale(1)';
    }, 140);

    for (const [id, btn] of this.elementBtns.entries()) {
      btn.classList.toggle('active', id === elementId);
    }
  }

  setMode(mode) {
    const isSpawn = mode === 'spawn';
    this.modeIndicator.classList.toggle('spawn', isSpawn);
    this.modeIndicator.classList.toggle('react', !isSpawn);
    this.modeText.textContent = isSpawn ? 'Spawn Mode' : 'React Mode';
    this.btnMode.textContent = isSpawn ? 'Spawn Mode' : 'React Mode';
    this.btnMode.classList.toggle('spawn-active', isSpawn);
  }

  setPaused(paused) {
    this.btnPause.textContent = paused ? 'Resume' : 'Pause';
    this.btnPause.classList.toggle('active', paused);
  }

  setSpeed(speed) {
    this.speedBtns.forEach((btn) => {
      btn.classList.toggle('active', parseFloat(btn.dataset.speed) === speed);
    });
  }

  setMuted(muted) {
    this.btnMute.textContent = muted ? 'Muted' : 'Sound';
    this.btnMute.classList.toggle('active', !muted);
  }

  toggleGuide() {
    const collapsed = this.guidePanel.classList.toggle('collapsed');
    this.btnGuide.classList.toggle('active', !collapsed);
  }

  updateStats(fps, orbCount, coreCount = 0) {
    this.fpsReadout.textContent = `${Math.round(fps)} FPS`;
    this.orbCountReadout.textContent = `${orbCount} ${orbCount === 1 ? 'Orb' : 'Orbs'}`;
    if (coreCount > 0) {
      this.coreCountWrap.classList.remove('hidden');
      this.coreCountReadout.textContent = `${coreCount} ${coreCount === 1 ? 'Core' : 'Cores'}`;
    } else {
      this.coreCountWrap.classList.add('hidden');
    }
  }

  updateHoverTooltip(visible, x, y, htmlContent = '') {
    if (!visible) {
      this.hoverTooltip.classList.add('hidden');
      return;
    }
    this.hoverTooltip.classList.remove('hidden');
    this.hoverTooltip.style.left = `${x}px`;
    this.hoverTooltip.style.top = `${y}px`;
    this.hoverTooltip.innerHTML = htmlContent;
  }

  addLogEntry(reaction, elemA, elemB, sourceLabel = '') {
    if (this.logCount === 0) this.reactionLog.innerHTML = '';
    this.logCount++;

    const aName = NAME_MAP[elemA] ?? elemA;
    const bName = NAME_MAP[elemB] ?? elemB;

    const li = document.createElement('li');
    li.className = 'log-item';
    li.innerHTML = `
      <span class="log-name" style="color:${reaction.color}">${reaction.name}</span>
      <span class="log-pair">${aName} + ${bName}${sourceLabel ? ` · ${sourceLabel}` : ''}</span>
    `;
    this.reactionLog.prepend(li);

    while (this.reactionLog.children.length > 18) {
      this.reactionLog.removeChild(this.reactionLog.lastChild);
    }
  }

  clearLog() {
    this.logCount = 0;
    this.reactionLog.innerHTML = '<li class="log-empty">Select 1–7 and click any orb, or switch to Spawn Mode (Tab).</li>';
  }

  spawnWorldLabel(worldPos, reaction, elemA, elemB) {
    const aName = NAME_MAP[elemA] ?? elemA;
    const bName = NAME_MAP[elemB] ?? elemB;
    const isNoReact = reaction.type === 'none';

    const el = document.createElement('div');
    el.className = 'world-label';
    el.style.setProperty('--badge-color', reaction.color);
    el.innerHTML = isNoReact
      ? `<span class="wl-title" style="font-size:10.5px;">No Reaction</span><span class="wl-sub">${aName} + ${bName}</span>`
      : `<span class="wl-title">${reaction.name}!</span><span class="wl-sub">${aName} + ${bName}</span>`;
    this.worldLabelsEl.appendChild(el);

    this.floatingLabels.push({
      el,
      worldPos: worldPos.clone(),
      age: 0,
      maxAge: isNoReact ? 0.9 : reaction.type === 'burning' ? 2.0 : 1.5
    });
  }

  updateFloatingLabels(realDt, sceneManager) {
    const visibleItems = [];

    for (let i = this.floatingLabels.length - 1; i >= 0; i--) {
      const lbl = this.floatingLabels[i];
      lbl.age += realDt;
      const t = lbl.age / lbl.maxAge;
      if (t >= 1) {
        lbl.el.remove();
        this.floatingLabels.splice(i, 1);
        continue;
      }

      lbl.worldPos.y += realDt * 0.62;
      const screen = sceneManager.projectToScreen(lbl.worldPos);
      if (!screen.visible) {
        lbl.el.style.opacity = '0';
        continue;
      }

      const scale = t < 0.14 ? 0.65 + (t / 0.14) * 0.42 : 1.07 - (t - 0.14) * 0.12;
      const opacity = t > 0.68 ? (1 - t) / 0.32 : 1;
      visibleItems.push({ lbl, x: screen.x, y: screen.y, scale, opacity });
    }

    // De-overlap pass so simultaneous callouts stack cleanly
    visibleItems.sort((a, b) => b.y - a.y);
    for (let i = 0; i < visibleItems.length; i++) {
      for (let j = i + 1; j < visibleItems.length; j++) {
        const lower = visibleItems[i];
        const upper = visibleItems[j];
        if (Math.abs(lower.x - upper.x) < 130 && Math.abs(lower.y - upper.y) < 44) {
          upper.y = lower.y - 46;
        }
      }
    }

    for (const item of visibleItems) {
      item.lbl.el.style.left = `${item.x}px`;
      item.lbl.el.style.top = `${item.y}px`;
      item.lbl.el.style.transform = `translate(-50%, -50%) scale(${item.scale.toFixed(3)})`;
      item.lbl.el.style.opacity = `${item.opacity.toFixed(3)}`;
    }
  }
}
