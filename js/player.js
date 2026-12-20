/**
 * Kaleido Potentiometer — Prism Engineer State, Stability Vial & Circuit Completion
 */

import { THEME, hexAlpha } from './interface.js';
import { clamp } from './collision.js';

export class StabilityController {
  /**
   * @param {object} [opts]
   */
  constructor(opts = {}) {
    this.stability = opts.initialStability ?? 75; // 0..100
    this.riseRate = opts.riseRate ?? 14;
    this.fallRate = opts.fallRate ?? 10;
    this.holdTime = 0;
    this.requiredHoldTime = opts.requiredHoldTime ?? 5;
    this.outOfToleranceStreak = 0;
    this.maxOutOfTolerance = opts.maxOutOfTolerance ?? 18;
    this.prismCharge = 0; // 0..1
    this.prismFlare = 0; // 0..1
    this.completed = false;
    this.failed = false;
    this.failReason = '';
  }

  reset(opts = {}) {
    this.stability = opts.initialStability ?? 75;
    this.riseRate = opts.riseRate ?? 14;
    this.fallRate = opts.fallRate ?? 10;
    this.holdTime = 0;
    this.requiredHoldTime = opts.requiredHoldTime ?? 5;
    this.outOfToleranceStreak = 0;
    this.maxOutOfTolerance = opts.maxOutOfTolerance ?? 18;
    this.prismCharge = 0;
    this.prismFlare = 0;
    this.completed = false;
    this.failed = false;
    this.failReason = '';
  }

  /**
   * Update stability and completion progress from network readings.
   * @param {number} dt
   * @param {Array} readings
   * @param {{ onStabilized?: Function, onCritical?: Function }} [hooks]
   */
  update(dt, readings, hooks = {}) {
    if (this.completed || this.failed || !readings || readings.length === 0) return;

    const balancedCount = readings.filter((r) => r.balanced).length;
    const allBalanced = balancedCount === readings.length;
    const anyBad = readings.some((r) => r.statusA === 'bad' || r.statusB === 'bad');

    if (allBalanced) {
      this.stability = clamp(this.stability + this.riseRate * dt, 0, 100);
      this.holdTime += dt;
      this.outOfToleranceStreak = Math.max(0, this.outOfToleranceStreak - dt * 2);
    } else {
      const penaltyMult = anyBad ? 1.25 : 0.6;
      this.stability = clamp(this.stability - this.fallRate * penaltyMult * dt, 0, 100);
      this.holdTime = Math.max(0, this.holdTime - dt * 0.4);
      if (anyBad) {
        this.outOfToleranceStreak += dt;
      }
    }

    const targetCharge = clamp(
      (balancedCount / readings.length) * 0.45 + (this.holdTime / Math.max(0.5, this.requiredHoldTime)) * 0.55,
      0,
      1
    );
    this.prismCharge += (targetCharge - this.prismCharge) * Math.min(1, dt * 6);

    if (this.prismFlare > 0) {
      this.prismFlare = Math.max(0, this.prismFlare - dt * 1.5);
    }

    if (this.holdTime >= this.requiredHoldTime) {
      this.completed = true;
      this.prismCharge = 1;
      this.prismFlare = 1;
      hooks.onStabilized?.();
    } else if (this.stability <= 0) {
      this.failed = true;
      this.failReason = 'Stability depleted to zero';
      hooks.onCritical?.(this.failReason);
    } else if (this.outOfToleranceStreak >= this.maxOutOfTolerance) {
      this.failed = true;
      this.failReason = 'Voltage remained outside tolerance for too long';
      hooks.onCritical?.(this.failReason);
    }
  }

  /**
   * Render the glass stability vial on the canvas (can also be mirrored in HUD).
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} x
   * @param {number} y
   * @param {boolean} isRising
   */
  renderVial(ctx, x, y, isRising) {
    const w = 26;
    const h = 160;
    const fillRatio = clamp(this.stability / 100, 0, 1);
    const fillCol = isRising ? THEME.TURQUOISE : this.stability < 30 ? THEME.ROSE_PINK : THEME.GOLDEN_GLASS;

    ctx.save();
    ctx.translate(x, y);

    // Glass vial outer frame
    ctx.fillStyle = hexAlpha(THEME.MIDNIGHT_OCEAN, 0.82);
    ctx.strokeStyle = hexAlpha(THEME.PEARL_WHITE, 0.45);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 13);
    ctx.fill();
    ctx.stroke();

    // Liquid fill
    const fillH = Math.max(4, (h - 8) * fillRatio);
    ctx.fillStyle = hexAlpha(fillCol, 0.85);
    ctx.beginPath();
    ctx.roundRect(-w / 2 + 4, h / 2 - 4 - fillH, w - 8, fillH, 9);
    ctx.fill();

    // Label
    ctx.fillStyle = THEME.PEARL_WHITE;
    ctx.font = '700 12px Nunito, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(this.stability)}%`, 0, h / 2 + 18);
    ctx.restore();
  }
}
