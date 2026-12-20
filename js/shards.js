/**
 * Kaleido Potentiometer — Symmetry Shards & Track Sliding
 * Supports multiple shards per window, smooth interpolation, snapping,
 * clamping, Space confirm, target marker inspection, and sound hooks.
 */

import { THEME, hexAlpha } from './interface.js';
import { hitCircle, clamp } from './collision.js';

export class ShardManager {
  /**
   * @param {import('./potentiometer.js').PotentiometerBoard} board
   * @param {{ onSlideSound?: Function, onConfirmSound?: Function, onInspectTarget?: Function }} [hooks]
   */
  constructor(board, hooks = {}) {
    this.board = board;
    this.hooks = hooks;
    this.slideSpeed = 0.48; // normalized units per second
    this.snapStep = 0.01;
    this._soundCooldown = 0;
    this.inspectedMarker = null;
  }

  /**
   * Create a normalized shard state object from level config.
   * @param {object} cfg
   */
  static createShard(cfg) {
    const startPos = clamp(cfg.startPos ?? 0.5, 0, 1);
    return {
      id: cfg.id || 'shard-1',
      trackId: cfg.trackId || 'track-1',
      pos: startPos,
      targetPos: startPos,
      confirmedPos: startPos,
      weight: cfg.weight ?? 1,
      color: cfg.color || THEME.TURQUOISE,
      targetMarker: cfg.targetMarker ?? null, // optional 0..1 marker to inspect
      confirmedFlash: 0,
      pulsePhase: Math.random() * Math.PI * 2,
    };
  }

  /**
   * Smoothly slide the currently selected shard by keyboard input (-1..1).
   * @param {number} dir
   * @param {number} dt
   */
  slideSelected(dir, dt) {
    if (!dir) return;
    const shard = this.board.getSelectedShard();
    if (!shard) return;
    shard.targetPos = clamp(shard.targetPos + dir * this.slideSpeed * dt, 0, 1);
    this._triggerSlideSound(shard.targetPos);
  }

  /**
   * Nudge a shard (e.g. from strong currents in Level 4).
   * @param {object} shard
   * @param {number} delta
   */
  nudgeShard(shard, delta) {
    shard.targetPos = clamp(shard.targetPos + delta, 0, 1);
  }

  /**
   * Drag a shard directly to a logical (x, y) pointer position along its track.
   * @param {object} shard
   * @param {object} track
   * @param {number} px
   * @param {number} py
   */
  dragToPoint(shard, track, px, py) {
    const nextPos = this.board.projectOntoTrack(track, px, py);
    const snapped = Math.round(nextPos / this.snapStep) * this.snapStep;
    if (Math.abs(snapped - shard.targetPos) >= 0.005) {
      this._triggerSlideSound(snapped);
    }
    shard.targetPos = clamp(snapped, 0, 1);
    shard.pos = shard.targetPos;
  }

  /**
   * Confirm the currently selected shard's position (Space).
   */
  confirmSelected() {
    const shard = this.board.getSelectedShard();
    if (!shard) return false;
    shard.targetPos = clamp(Math.round(shard.targetPos / this.snapStep) * this.snapStep, 0, 1);
    shard.pos = shard.targetPos;
    shard.confirmedPos = shard.pos;
    shard.confirmedFlash = 1;
    this.hooks.onConfirmSound?.(shard);
    return true;
  }

  /**
   * Hit-test shards and target markers on the active network (and other networks).
   * Returns { type: 'shard'|'marker', networkIndex, shardIndex, shard, track } or null.
   * @param {number} px
   * @param {number} py
   */
  hitTest(px, py) {
    this.inspectedMarker = null;
    for (let nIdx = 0; nIdx < this.board.networks.length; nIdx++) {
      const net = this.board.networks[nIdx];
      const shards = net.shards || [];
      const tracks = net.tracks || [];
      for (let sIdx = 0; sIdx < shards.length; sIdx++) {
        const shard = shards[sIdx];
        const track = tracks.find((t) => t.id === shard.trackId) || tracks[0];
        if (!track) continue;

        const pt = this.board.getPointOnTrack(track, shard.pos);
        // 24px logical hit radius (>=44px touch target on screen)
        if (hitCircle(px, py, pt.x, pt.y, 24)) {
          return { type: 'shard', networkIndex: nIdx, shardIndex: sIdx, shard, track };
        }

        if (shard.targetMarker !== null && shard.targetMarker !== undefined) {
          const mPt = this.board.getPointOnTrack(track, shard.targetMarker);
          if (hitCircle(px, py, mPt.x, mPt.y, 18)) {
            this.inspectedMarker = { networkIndex: nIdx, shardIndex: sIdx, marker: shard.targetMarker, shard };
            this.hooks.onInspectTarget?.(this.inspectedMarker);
            return { type: 'marker', networkIndex: nIdx, shardIndex: sIdx, shard, track };
          }
        }
      }
    }
    return null;
  }

  _triggerSlideSound(pos) {
    if (this._soundCooldown <= 0) {
      this._soundCooldown = 0.08;
      this.hooks.onSlideSound?.(pos);
    }
  }

  update(dt) {
    if (this._soundCooldown > 0) {
      this._soundCooldown = Math.max(0, this._soundCooldown - dt);
    }
    const lerpFactor = Math.min(1, dt * 16);
    for (const net of this.board.networks) {
      for (const shard of net.shards || []) {
        shard.pos += (shard.targetPos - shard.pos) * lerpFactor;
        shard.pulsePhase += dt * 3;
        if (shard.confirmedFlash > 0) {
          shard.confirmedFlash = Math.max(0, shard.confirmedFlash - dt * 2.5);
        }
      }
    }
  }

  /**
   * Render all target markers and glowing geometric shards.
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    for (let nIdx = 0; nIdx < this.board.networks.length; nIdx++) {
      const net = this.board.networks[nIdx];
      const isActiveNet = nIdx === this.board.activeNetworkIndex;
      const tracks = net.tracks || [];
      const shards = net.shards || [];

      for (let sIdx = 0; sIdx < shards.length; sIdx++) {
        const shard = shards[sIdx];
        const track = tracks.find((t) => t.id === shard.trackId) || tracks[0];
        if (!track) continue;

        // Render target marker if present
        if (shard.targetMarker !== null && shard.targetMarker !== undefined) {
          const mPt = this.board.getPointOnTrack(track, shard.targetMarker);
          ctx.save();
          ctx.strokeStyle = hexAlpha(THEME.GOLDEN_GLASS, isActiveNet ? 0.9 : 0.4);
          ctx.fillStyle = hexAlpha(THEME.GOLDEN_GLASS, 0.2);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(mPt.x, mPt.y, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Render geometric shard
        const pt = this.board.getPointOnTrack(track, shard.pos);
        const isSelected = isActiveNet && sIdx === this.board.selectedShardIndex;
        const size = isSelected ? 19 : 15;
        const col = shard.color || net.color || THEME.TURQUOISE;

        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(track.angle ?? 0);

        // Selection ring
        if (isSelected) {
          const pulse = 1 + Math.sin(shard.pulsePhase) * 0.12;
          ctx.strokeStyle = hexAlpha(THEME.GOLDEN_GLASS, 0.88);
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(0, 0, (size + 8) * pulse, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Confirm flash ring
        if (shard.confirmedFlash > 0) {
          ctx.strokeStyle = hexAlpha(THEME.PEARL_WHITE, shard.confirmedFlash);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, size + (1 - shard.confirmedFlash) * 20, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Faceted diamond shard body
        const grad = ctx.createLinearGradient(-size, -size, size, size);
        grad.addColorStop(0, hexAlpha(THEME.PEARL_WHITE, 0.92));
        grad.addColorStop(0.45, hexAlpha(col, 0.88));
        grad.addColorStop(1, hexAlpha(THEME.DEEP_TEAL, 0.95));

        ctx.fillStyle = grad;
        ctx.strokeStyle = isSelected ? THEME.GOLDEN_GLASS : THEME.PEARL_WHITE;
        ctx.lineWidth = isSelected ? 2.4 : 1.6;

        ctx.beginPath();
        ctx.moveTo(0, -size * 1.15);
        ctx.lineTo(size * 0.78, 0);
        ctx.lineTo(0, size * 1.15);
        ctx.lineTo(-size * 0.78, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner facet lead line
        ctx.strokeStyle = hexAlpha(THEME.PEARL_WHITE, 0.55);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(0, -size * 1.15);
        ctx.lineTo(0, size * 1.15);
        ctx.moveTo(-size * 0.78, 0);
        ctx.lineTo(size * 0.78, 0);
        ctx.stroke();

        ctx.restore();
      }
    }
  }
}
