/**
 * Kaleido Potentiometer — Ebb & Flood Tide System
 * Manages deterministic tide cycles, pre-reversal warnings, ripple waves,
 * and Crystal Blue / Violet Prism current streaks.
 */

import { THEME, hexAlpha } from './interface.js';

export class TideSystem {
  constructor() {
    this.enabled = false;
    this.mode = 'ebb'; // 'ebb' | 'flood'
    this.ebbDuration = 16;
    this.floodDuration = 16;
    this.warningDuration = 3;
    this.intensity = 1.0;
    this.timer = 0;
    this.timeRemaining = 16;
    this.warningActive = false;
    this.reversalsSurvived = 0;
    this.rippleProgress = -1; // 0..1 when crossing screen
    this._warningFired = false;
    this._streakOffset = 0;
  }

  /**
   * @param {{ enabled?: boolean, initialMode?: 'ebb'|'flood', ebbDuration?: number, floodDuration?: number, warningDuration?: number, intensity?: number }} cfg
   */
  configure(cfg = {}) {
    this.enabled = Boolean(cfg.enabled);
    this.mode = cfg.initialMode || 'ebb';
    this.ebbDuration = cfg.ebbDuration ?? 16;
    this.floodDuration = cfg.floodDuration ?? 16;
    this.warningDuration = cfg.warningDuration ?? 3;
    this.intensity = cfg.intensity ?? 1.0;
    this.timer = 0;
    this.timeRemaining = this.mode === 'ebb' ? this.ebbDuration : this.floodDuration;
    this.warningActive = false;
    this.reversalsSurvived = 0;
    this.rippleProgress = -1;
    this._warningFired = false;
    this._streakOffset = 0;
  }

  /**
   * @param {number} dt
   * @param {{ onWarning?: Function, onReversal?: Function }} [hooks]
   */
  update(dt, hooks = {}) {
    const dir = this.mode === 'flood' ? -1 : 1;
    this._streakOffset += dt * 75 * this.intensity * dir;

    if (this.rippleProgress >= 0) {
      this.rippleProgress += dt * 0.9;
      if (this.rippleProgress > 1.2) {
        this.rippleProgress = -1;
      }
    }

    if (!this.enabled) {
      this.warningActive = false;
      return;
    }

    const dur = this.mode === 'ebb' ? this.ebbDuration : this.floodDuration;
    this.timer += dt;
    this.timeRemaining = Math.max(0, dur - this.timer);

    if (this.timeRemaining <= this.warningDuration && !this._warningFired) {
      this._warningFired = true;
      this.warningActive = true;
      this.rippleProgress = 0;
      hooks.onWarning?.(this.mode);
    }

    if (this.timer >= dur) {
      this.timer = 0;
      this.mode = this.mode === 'ebb' ? 'flood' : 'ebb';
      this.timeRemaining = this.mode === 'ebb' ? this.ebbDuration : this.floodDuration;
      this.warningActive = false;
      this._warningFired = false;
      this.reversalsSurvived += 1;
      this.rippleProgress = 0;
      hooks.onReversal?.(this.mode, this.reversalsSurvived);
    }
  }

  getState() {
    return {
      enabled: this.enabled,
      mode: this.mode,
      intensity: this.intensity,
      timeRemaining: this.timeRemaining,
      warningActive: this.warningActive,
      reversalsSurvived: this.reversalsSurvived,
      duration: this.mode === 'ebb' ? this.ebbDuration : this.floodDuration,
    };
  }

  /**
   * Render subtle tide current streaks and pre-reversal Golden Glass ripple wave.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   */
  render(ctx, width, height) {
    const col = this.mode === 'flood' ? THEME.VIOLET_PRISM : THEME.CRYSTAL_BLUE;
    const dir = this.mode === 'flood' ? -1 : 1;

    ctx.save();
    // Subtle directional current streaks
    ctx.strokeStyle = hexAlpha(col, 0.16);
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const y = 110 + i * 74;
      const xStart = ((this._streakOffset + i * 190) % (width + 200) + (width + 200)) % (width + 200) - 100;
      ctx.beginPath();
      ctx.moveTo(xStart, y);
      ctx.lineTo(xStart + 58 * dir, y);
      ctx.stroke();
    }

    // Pre-reversal Golden Glass ripple wave crossing the screen
    if (this.rippleProgress >= 0 && this.rippleProgress <= 1.1) {
      const x = this.mode === 'ebb'
        ? this.rippleProgress * width
        : (1 - this.rippleProgress) * width;
      const alpha = Math.sin(Math.min(1, this.rippleProgress) * Math.PI) * 0.45;
      const grad = ctx.createLinearGradient(x - 50, 0, x + 50, 0);
      grad.addColorStop(0, hexAlpha(THEME.GOLDEN_GLASS, 0));
      grad.addColorStop(0.5, hexAlpha(THEME.GOLDEN_GLASS, alpha));
      grad.addColorStop(1, hexAlpha(THEME.GOLDEN_GLASS, 0));
      ctx.fillStyle = grad;
      ctx.fillRect(x - 50, 0, 100, height);
    }

    ctx.restore();
  }
}
