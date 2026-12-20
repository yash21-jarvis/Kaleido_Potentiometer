/**
 * Kaleido Potentiometer — Symmetry Axes System
 * Supports fixed, offset, rotating, shifting, and interconnected axes with
 * 4+ symmetry lines, alignment error calculation, and optional Q alignment assist.
 */

import { THEME, hexAlpha } from './interface.js';
import { clamp } from './collision.js';

function normalizeAngle(rad) {
  let a = rad % (Math.PI * 2);
  if (a > Math.PI) a -= Math.PI * 2;
  if (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export class SymmetrySystem {
  constructor() {
    this.axes = new Map(); // networkId -> axis state
    this.assistEnabled = false;
    this.time = 0;
  }

  /**
   * Configure symmetry axes for a level's networks.
   * @param {Array} networks
   */
  configure(networks) {
    this.axes.clear();
    this.time = 0;
    for (const net of networks) {
      const cfg = net.axis || {};
      this.axes.set(net.id, {
        networkId: net.id,
        mode: cfg.mode || 'fixed', // 'fixed' | 'offset' | 'rotating' | 'shifting' | 'interconnected'
        lineCount: Math.max(4, cfg.lineCount || 4),
        targetAngle: cfg.targetAngle ?? 0,
        actualAngle: cfg.initialAngle ?? 0,
        rotSpeed: cfg.rotSpeed ?? 0, // rad/sec
        shiftAmp: cfg.shiftAmp ?? 0, // rad
        shiftFreq: cfg.shiftFreq ?? 0.6,
        linkedNetworkId: cfg.linkedNetworkId || null,
        maxErrorAngle: cfg.maxErrorAngle ?? (Math.PI / 4),
        correctionSpeed: cfg.correctionSpeed ?? 1.4,
      });
    }
  }

  toggleAssist() {
    this.assistEnabled = !this.assistEnabled;
    return this.assistEnabled;
  }

  /**
   * Manually adjust a network's axis angle (e.g. clicking axis ring or fine-tuning).
   * @param {string} networkId
   * @param {number} deltaRad
   */
  nudgeAxis(networkId, deltaRad) {
    const ax = this.axes.get(networkId);
    if (!ax || ax.mode === 'fixed') return;
    ax.actualAngle = normalizeAngle(ax.actualAngle + deltaRad);
  }

  /**
   * Align a network's axis directly toward its target (used by Space confirm or axis snap).
   * @param {string} networkId
   * @param {number} [factor] 0..1
   */
  alignTowardTarget(networkId, factor = 0.5) {
    const ax = this.axes.get(networkId);
    if (!ax || ax.mode === 'fixed') return;
    const diff = normalizeAngle(ax.targetAngle - ax.actualAngle);
    ax.actualAngle = normalizeAngle(ax.actualAngle + diff * factor);
  }

  /**
   * Returns normalized alignment error (0 = perfectly aligned, 1 = max misaligned).
   * @param {string} networkId
   * @returns {number}
   */
  getNetworkError(networkId) {
    const ax = this.axes.get(networkId);
    if (!ax) return 0;
    const diff = Math.abs(normalizeAngle(ax.actualAngle - ax.targetAngle));
    // Symmetry repeats every (2*PI / lineCount) or PI/2 for 4-line cross
    const period = (Math.PI * 2) / ax.lineCount;
    const modDiff = Math.min(diff % period, period - (diff % period));
    return clamp(modDiff / Math.max(0.05, ax.maxErrorAngle), 0, 1);
  }

  /**
   * Returns overall alignment percentage (0..100) across all networks.
   */
  getAverageAlignmentPercent() {
    if (this.axes.size === 0) return 100;
    let sum = 0;
    for (const id of this.axes.keys()) {
      sum += (1 - this.getNetworkError(id)) * 100;
    }
    return Math.round(sum / this.axes.size);
  }

  update(dt) {
    this.time += dt;
    for (const ax of this.axes.values()) {
      if (ax.mode === 'rotating') {
        ax.actualAngle = normalizeAngle(ax.actualAngle + ax.rotSpeed * dt);
      } else if (ax.mode === 'shifting') {
        ax.targetAngle = Math.sin(this.time * ax.shiftFreq) * ax.shiftAmp;
      } else if (ax.mode === 'interconnected' && ax.linkedNetworkId) {
        const linked = this.axes.get(ax.linkedNetworkId);
        if (linked) {
          ax.targetAngle = normalizeAngle(-linked.actualAngle * 0.5);
        }
        ax.actualAngle = normalizeAngle(ax.actualAngle + ax.rotSpeed * dt);
      }
    }
  }

  /**
   * Render symmetry lines, target alignment guides (when assist or offset), and status ring.
   * @param {CanvasRenderingContext2D} ctx
   * @param {import('./potentiometer.js').PotentiometerBoard} board
   * @param {string} activeNetworkId
   */
  render(ctx, board, activeNetworkId) {
    const ax = this.axes.get(activeNetworkId);
    if (!ax) return;

    const err = this.getNetworkError(activeNetworkId);
    const aligned = err < 0.08;
    const axisColor = aligned
      ? THEME.TURQUOISE
      : err < 0.35
        ? THEME.GOLDEN_GLASS
        : THEME.ROSE_PINK;

    ctx.save();
    ctx.translate(board.cx, board.cy);

    // 1. Desired target symmetry lines (always faint, bright Golden Glass when Q assist is on)
    if (this.assistEnabled || !aligned) {
      ctx.save();
      ctx.rotate(ax.targetAngle);
      ctx.strokeStyle = hexAlpha(THEME.GOLDEN_GLASS, this.assistEnabled ? 0.65 : 0.22);
      ctx.lineWidth = this.assistEnabled ? 2.2 : 1.4;
      ctx.setLineDash([6, 6]);
      for (let i = 0; i < ax.lineCount; i++) {
        const a = (i / ax.lineCount) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * board.radius * 0.9, Math.sin(a) * board.radius * 0.9);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 2. Actual current symmetry lines
    ctx.save();
    ctx.rotate(ax.actualAngle);
    ctx.strokeStyle = hexAlpha(axisColor, 0.55);
    ctx.lineWidth = 2;
    for (let i = 0; i < ax.lineCount; i++) {
      const a = (i / ax.lineCount) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 24, Math.sin(a) * 24);
      ctx.lineTo(Math.cos(a) * board.radius * 0.88, Math.sin(a) * board.radius * 0.88);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Outer observatory alignment arc indicator
    ctx.strokeStyle = hexAlpha(axisColor, 0.7);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, board.radius + 10, ax.actualAngle - 0.35, ax.actualAngle + 0.35);
    ctx.stroke();

    ctx.restore();
  }
}
