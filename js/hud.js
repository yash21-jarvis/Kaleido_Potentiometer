/**
 * Kaleido Potentiometer — Live Gameplay Stained-Glass HUD
 */

import { ICONS, createGlassButton } from './interface.js';

export class GameplayHUD {
  /**
   * @param {HTMLElement} container
   * @param {object} actions
   */
  constructor(container, actions = {}) {
    this.container = container;
    this.actions = actions;
    this.root = null;
    this.els = {};
  }

  mount(levelCfg) {
    this.unmount();
    const layer = document.createElement('div');
    layer.className = 'hud-layer';

    // Top row
    const top = document.createElement('div');
    top.className = 'hud-top';

    const leftBox = document.createElement('div');
    leftBox.className = 'glass-panel hud-box';
    leftBox.innerHTML = `
      <div class="hud-level-meta">
        <div class="hud-level-name">LEVEL ${levelCfg.id}: ${levelCfg.name.toUpperCase()}</div>
        <div class="hud-objective" data-ref="networksText">NETWORKS: 0/${levelCfg.networks.length}</div>
      </div>
    `;

    const tideBadge = document.createElement('div');
    tideBadge.className = 'hud-tide-badge';
    tideBadge.innerHTML = `
      ${ICONS.wave}
      <span data-ref="tideText">TIDE: EBB →</span>
      <span data-ref="tideCountdown"></span>
    `;

    const rightBox = document.createElement('div');
    rightBox.className = 'glass-panel hud-box';
    rightBox.innerHTML = `
      <span data-ref="timerText">00:00</span>
      <span data-ref="attemptsText">ATTEMPTS: ${levelCfg.attemptsAllowed}</span>
    `;
    const pauseBtn = createGlassButton({
      label: '',
      variant: 'ghost',
      icon: ICONS.pause,
      ariaLabel: 'Pause Game',
      onClick: () => this.actions.onPause?.(),
    });
    rightBox.appendChild(pauseBtn);

    top.appendChild(leftBox);
    top.appendChild(tideBadge);
    top.appendChild(rightBox);

    // Middle row (side motor cards positioned at edges, leaving central rose window clear)
    const middle = document.createElement('div');
    middle.className = 'hud-middle';
    middle.innerHTML = `
      <div class="glass-panel hud-motor-card">
        <div class="hud-motor-card__title">${ICONS.motor}<span>MOTOR A</span></div>
        <div class="hud-motor-card__readout" data-ref="motorAText">0 / 0 V</div>
        <div data-ref="motorAAcc">Accuracy: --%</div>
      </div>
      <div class="glass-panel hud-motor-card">
        <div class="hud-motor-card__title">${ICONS.motor}<span>MOTOR B</span></div>
        <div class="hud-motor-card__readout" data-ref="motorBText">0 / 0 V</div>
        <div data-ref="motorBAcc">Accuracy: --%</div>
      </div>
    `;

    // Bottom row
    const bottom = document.createElement('div');
    bottom.className = 'hud-bottom';

    const controlsBar = document.createElement('div');
    controlsBar.className = 'glass-panel hud-controls-bar';

    const btnLeft = createGlassButton({
      label: 'SLIDE ◀',
      variant: 'secondary',
      ariaLabel: 'Slide Shard Left',
      onClick: () => this.actions.onNudgeShard?.(-0.03),
    });
    const btnConfirm = createGlassButton({
      label: 'CONFIRM',
      variant: 'primary',
      icon: ICONS.check,
      ariaLabel: 'Confirm Shard Position',
      onClick: () => this.actions.onConfirm?.(),
    });
    const btnRight = createGlassButton({
      label: 'SLIDE ▶',
      variant: 'secondary',
      ariaLabel: 'Slide Shard Right',
      onClick: () => this.actions.onNudgeShard?.(0.03),
    });
    const btnNet = createGlassButton({
      label: 'NETWORK [E]',
      variant: 'ghost',
      ariaLabel: 'Switch Network',
      onClick: () => this.actions.onSwitchNetwork?.(),
    });
    const btnAssist = createGlassButton({
      label: 'ASSIST [Q]',
      variant: 'ghost',
      ariaLabel: 'Toggle Alignment Assist',
      onClick: () => this.actions.onToggleAssist?.(),
    });

    controlsBar.append(btnLeft, btnConfirm, btnRight, btnNet, btnAssist);

    const statusStrip = document.createElement('div');
    statusStrip.className = 'glass-panel hud-status-strip';
    statusStrip.innerHTML = `
      <span data-ref="selectedNetText">NET: 1</span>
      <span data-ref="alignmentText">ALIGNMENT: 100%</span>
      <span data-ref="stabilityText">STABILITY: 75%</span>
    `;

    bottom.appendChild(controlsBar);
    bottom.appendChild(statusStrip);

    layer.append(top, middle, bottom);
    this.container.appendChild(layer);
    this.root = layer;
    this.tideBadge = tideBadge;

    layer.querySelectorAll('[data-ref]').forEach((el) => {
      this.els[el.getAttribute('data-ref')] = el;
    });
  }

  unmount() {
    if (this.root) {
      this.root.remove();
      this.root = null;
      this.els = {};
    }
  }

  /**
   * Immediate per-frame HUD update.
   */
  update(data) {
    if (!this.root) return;
    const {
      elapsed,
      attemptsRemaining,
      networksBalanced,
      totalNetworks,
      activeNetwork,
      tideState,
      alignmentPct,
      stabilityPct,
    } = data;

    const mins = String(Math.floor(elapsed / 60)).padStart(2, '0');
    const secs = String(Math.floor(elapsed % 60)).padStart(2, '0');
    this.els.timerText.textContent = `${mins}:${secs}`;
    this.els.attemptsText.textContent = `ATTEMPTS: ${attemptsRemaining}`;
    this.els.networksText.textContent = `NETWORKS: ${networksBalanced}/${totalNetworks}`;

    if (tideState.enabled) {
      const arrow = tideState.mode === 'flood' ? '←' : '→';
      this.els.tideText.textContent = `TIDE: ${tideState.mode.toUpperCase()} ${arrow}`;
      this.els.tideCountdown.textContent = `${Math.ceil(tideState.timeRemaining)}s`;
      this.tideBadge.classList.toggle('is-flood', tideState.mode === 'flood');
      this.tideBadge.classList.toggle('is-warning', tideState.warningActive);
    } else {
      this.els.tideText.textContent = 'TIDE: CALM EBB →';
      this.els.tideCountdown.textContent = '';
      this.tideBadge.classList.remove('is-flood', 'is-warning');
    }

    if (activeNetwork?.reading) {
      const r = activeNetwork.reading;
      const vTotal = activeNetwork.vTotal || 100;
      const accA = Math.max(0, Math.round(100 - (r.diffA / vTotal) * 100));
      const accB = Math.max(0, Math.round(100 - (r.diffB / vTotal) * 100));

      this.els.motorAText.textContent = `${Math.round(r.motorA)} / ${Math.round(r.targetA)} V`;
      this.els.motorAText.className = `hud-motor-card__readout hud-stat-${r.statusA}`;
      this.els.motorAAcc.textContent = `Accuracy: ${accA}%`;

      this.els.motorBText.textContent = `${Math.round(r.motorB)} / ${Math.round(r.targetB)} V`;
      this.els.motorBText.className = `hud-motor-card__readout hud-stat-${r.statusB}`;
      this.els.motorBAcc.textContent = `Accuracy: ${accB}%`;

      this.els.selectedNetText.textContent = `NET: ${activeNetwork.name}`;
    }

    this.els.alignmentText.textContent = `ALIGNMENT: ${alignmentPct}%`;
    this.els.stabilityText.textContent = `STABILITY: ${Math.round(stabilityPct)}%`;
    this.els.stabilityText.className =
      stabilityPct >= 60 ? 'hud-stat-good' : stabilityPct >= 30 ? 'hud-stat-near' : 'hud-stat-bad';
  }
}
