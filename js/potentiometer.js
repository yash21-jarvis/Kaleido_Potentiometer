/**
 * Kaleido Potentiometer — Central Stained-Glass Rose Window Board
 * Draws polygon facets, lead lines, glow, visible tracks, and manages network/shard selection.
 */

import { THEME, hexAlpha } from './interface.js';

export class PotentiometerBoard {
  /**
   * @param {{ x?: number, y?: number, radius?: number }} [opts]
   */
  constructor(opts = {}) {
    this.cx = opts.x ?? 640;
    this.cy = opts.y ?? 350;
    this.radius = opts.radius ?? 215;

    this.networks = [];
    this.activeNetworkIndex = 0;
    this.selectedShardIndex = 0;
    this.assistEnabled = false;
    this.prismCharge = 0; // 0..1
    this.pulseTime = 0;
  }

  /**
   * Load networks configuration.
   * Each network has { id, name, color, tracks: [{ id, angle, length, ... }], ... }
   * @param {Array} networks
   */
  setNetworks(networks) {
    this.networks = networks || [];
    this.activeNetworkIndex = 0;
    this.selectedShardIndex = 0;
  }

  getActiveNetwork() {
    return this.networks[this.activeNetworkIndex] || null;
  }

  switchNetwork(delta = 1) {
    if (this.networks.length <= 1) return false;
    this.activeNetworkIndex = (this.activeNetworkIndex + delta + this.networks.length) % this.networks.length;
    this.selectedShardIndex = 0;
    return true;
  }

  selectShardDelta(delta) {
    const net = this.getActiveNetwork();
    if (!net || !net.shards || net.shards.length === 0) return false;
    this.selectedShardIndex = (this.selectedShardIndex + delta + net.shards.length) % net.shards.length;
    return true;
  }

  getSelectedShard() {
    const net = this.getActiveNetwork();
    if (!net || !net.shards) return null;
    return net.shards[this.selectedShardIndex] || null;
  }

  /**
   * Compute track endpoints in logical canvas coordinates.
   * @param {object} track
   * @returns {{ x0: number, y0: number, x1: number, y1: number, dx: number, dy: number, len: number }}
   */
  getTrackEndpoints(track) {
    const angle = track.angle ?? 0;
    const len = (track.length ?? 0.72) * this.radius * 2;
    const offset = (track.offset ?? 0) * this.radius;
    const nx = -Math.sin(angle);
    const ny = Math.cos(angle);
    const midX = this.cx + nx * offset;
    const midY = this.cy + ny * offset;
    const hx = Math.cos(angle) * (len * 0.5);
    const hy = Math.sin(angle) * (len * 0.5);
    return {
      x0: midX - hx,
      y0: midY - hy,
      x1: midX + hx,
      y1: midY + hy,
      dx: Math.cos(angle),
      dy: Math.sin(angle),
      len,
    };
  }

  /**
   * Convert normalized shard position (0..1) on a track to logical (x, y).
   * @param {object} track
   * @param {number} pos
   * @returns {{ x: number, y: number }}
   */
  getPointOnTrack(track, pos) {
    const ep = this.getTrackEndpoints(track);
    const t = Math.max(0, Math.min(1, pos));
    return {
      x: ep.x0 + (ep.x1 - ep.x0) * t,
      y: ep.y0 + (ep.y1 - ep.y0) * t,
    };
  }

  /**
   * Project logical pointer (x, y) onto a track, returning normalized pos 0..1.
   * @param {object} track
   * @param {number} px
   * @param {number} py
   * @returns {number}
   */
  projectOntoTrack(track, px, py) {
    const ep = this.getTrackEndpoints(track);
    const vx = ep.x1 - ep.x0;
    const vy = ep.y1 - ep.y0;
    const denom = vx * vx + vy * vy || 1;
    const t = ((px - ep.x0) * vx + (py - ep.y0) * vy) / denom;
    return Math.max(0, Math.min(1, t));
  }

  update(dt) {
    this.pulseTime += dt;
  }

  /**
   * Render the stained-glass rose window frame, polygon facets, lead lines, and tracks.
   * @param {CanvasRenderingContext2D} ctx
   * @param {string} [accentColor]
   */
  render(ctx, accentColor = THEME.TURQUOISE) {
    ctx.save();
    ctx.translate(this.cx, this.cy);

    // Ambient glass halo
    const halo = ctx.createRadialGradient(0, 0, this.radius * 0.25, 0, 0, this.radius * 1.25);
    halo.addColorStop(0, hexAlpha(accentColor, 0.2));
    halo.addColorStop(0.7, hexAlpha(THEME.DEEP_TEAL, 0.25));
    halo.addColorStop(1, hexAlpha(THEME.MIDNIGHT_OCEAN, 0));
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 1.25, 0, Math.PI * 2);
    ctx.fill();

    // Dark translucent cathedral backing disc
    ctx.fillStyle = hexAlpha(THEME.MIDNIGHT_OCEAN, 0.78);
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fill();

    // Outer stained-glass polygon facets (16 petals)
    const facets = 16;
    const facetColors = [
      THEME.DEEP_TEAL,
      THEME.CRYSTAL_BLUE,
      THEME.TURQUOISE,
      THEME.VIOLET_PRISM,
    ];
    for (let i = 0; i < facets; i++) {
      const a0 = (i / facets) * Math.PI * 2;
      const a1 = ((i + 1) / facets) * Math.PI * 2;
      const mid = (a0 + a1) * 0.5;
      const col = facetColors[i % facetColors.length];

      ctx.fillStyle = hexAlpha(col, 0.22);
      ctx.strokeStyle = hexAlpha(THEME.PEARL_WHITE, 0.22);
      ctx.lineWidth = 1.5;

      ctx.beginPath();
      ctx.moveTo(Math.cos(a0) * this.radius * 0.45, Math.sin(a0) * this.radius * 0.45);
      ctx.lineTo(Math.cos(a0) * this.radius * 0.94, Math.sin(a0) * this.radius * 0.94);
      ctx.lineTo(Math.cos(mid) * this.radius, Math.sin(mid) * this.radius);
      ctx.lineTo(Math.cos(a1) * this.radius * 0.94, Math.sin(a1) * this.radius * 0.94);
      ctx.lineTo(Math.cos(a1) * this.radius * 0.45, Math.sin(a1) * this.radius * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Inner rosette ring
    ctx.strokeStyle = hexAlpha(THEME.PEARL_WHITE, 0.28);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 0.45, 0, Math.PI * 2);
    ctx.stroke();

    // Central Tidal Prism diamond icon
    const prismSize = 18 + this.prismCharge * 8;
    const prismColor = this.prismCharge >= 0.99 ? THEME.GOLDEN_GLASS : accentColor;
    ctx.fillStyle = hexAlpha(prismColor, 0.35 + this.prismCharge * 0.45);
    ctx.strokeStyle = hexAlpha(THEME.GOLDEN_GLASS, 0.85);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -prismSize);
    ctx.lineTo(prismSize * 0.75, 0);
    ctx.lineTo(0, prismSize);
    ctx.lineTo(-prismSize * 0.75, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Outer golden lead-line frame
    ctx.strokeStyle = hexAlpha(THEME.GOLDEN_GLASS, 0.72);
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();

    // Draw visible tracks for active (and secondary) networks
    this._renderTracks(ctx);
  }

  _renderTracks(ctx) {
    for (let nIdx = 0; nIdx < this.networks.length; nIdx++) {
      const net = this.networks[nIdx];
      const isActive = nIdx === this.activeNetworkIndex;
      const netColor = net.color || THEME.TURQUOISE;
      const tracks = net.tracks || [];

      for (const track of tracks) {
        const ep = this.getTrackEndpoints(track);
        ctx.save();
        ctx.lineCap = 'round';

        // Outer lead-line groove
        ctx.strokeStyle = hexAlpha(THEME.MIDNIGHT_OCEAN, isActive ? 0.9 : 0.45);
        ctx.lineWidth = isActive ? 14 : 10;
        ctx.beginPath();
        ctx.moveTo(ep.x0, ep.y0);
        ctx.lineTo(ep.x1, ep.y1);
        ctx.stroke();

        // Glowing glass channel
        ctx.strokeStyle = hexAlpha(netColor, isActive ? 0.65 : 0.25);
        ctx.lineWidth = isActive ? 6 : 3;
        ctx.beginPath();
        ctx.moveTo(ep.x0, ep.y0);
        ctx.lineTo(ep.x1, ep.y1);
        ctx.stroke();

        // Track end caps
        for (const pt of [{ x: ep.x0, y: ep.y0 }, { x: ep.x1, y: ep.y1 }]) {
          ctx.fillStyle = isActive ? THEME.GOLDEN_GLASS : hexAlpha(THEME.PEARL_WHITE, 0.4);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, isActive ? 5 : 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    }
  }
}
