/**
 * Kaleido Potentiometer — Pooled Particle System & Underwater Cathedral Background
 * Strictly uses THEME palette colours.
 */

import { THEME, hexAlpha } from './interface.js';

export class ParticlePool {
  /**
   * @param {number} maxParticles
   */
  constructor(maxParticles = 240) {
    this.maxParticles = maxParticles;
    this.pool = [];
    for (let i = 0; i < maxParticles; i++) {
      this.pool.push({
        active: false,
        type: 'bubble',
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        size: 3,
        alpha: 1,
        life: 0,
        maxLife: 1,
        color: THEME.CRYSTAL_BLUE,
        phase: 0,
      });
    }
    this.enabled = true;
    this.quality = 'high'; // 'low' | 'medium' | 'high'
    this.reducedMotion = false;
  }

  getQualityMultiplier() {
    if (!this.enabled) return 0;
    if (this.reducedMotion) return 0.25;
    if (this.quality === 'low') return 0.4;
    if (this.quality === 'medium') return 0.7;
    return 1.0;
  }

  /**
   * Spawn a particle from the pool if available.
   * @param {object} opts
   */
  spawn(opts) {
    if (!this.enabled) return;
    const cap = Math.floor(this.maxParticles * this.getQualityMultiplier());
    for (let i = 0; i < cap; i++) {
      const p = this.pool[i];
      if (!p.active) {
        p.active = true;
        p.type = opts.type || 'bubble';
        p.x = opts.x ?? 0;
        p.y = opts.y ?? 0;
        p.vx = opts.vx ?? 0;
        p.vy = opts.vy ?? -20;
        p.size = opts.size ?? 4;
        p.alpha = opts.alpha ?? 0.7;
        p.life = 0;
        p.maxLife = opts.maxLife ?? 3;
        p.color = opts.color || THEME.CRYSTAL_BLUE;
        p.phase = Math.random() * Math.PI * 2;
        return;
      }
    }
  }

  /**
   * @param {number} dt
   * @param {number} width
   * @param {number} height
   */
  update(dt, width, height) {
    if (!this.enabled) return;
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife || p.y < -30 || p.x < -40 || p.x > width + 40 || p.y > height + 40) {
        p.active = false;
        continue;
      }
      p.phase += dt * 2.5;
      if (p.type === 'bubble') {
        p.x += (p.vx + Math.sin(p.phase) * 10) * dt;
        p.y += p.vy * dt;
      } else {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   */
  render(ctx) {
    if (!this.enabled) return;
    ctx.save();
    for (let i = 0; i < this.pool.length; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      const t = p.life / p.maxLife;
      const fade = Math.sin(Math.min(t, 1) * Math.PI);
      const a = p.alpha * fade;
      if (a <= 0.01) continue;

      if (p.type === 'bubble') {
        ctx.strokeStyle = hexAlpha(p.color, a);
        ctx.fillStyle = hexAlpha(THEME.PEARL_WHITE, a * 0.22);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Specular pearl dot
        ctx.fillStyle = hexAlpha(THEME.PEARL_WHITE, a * 0.85);
        ctx.beginPath();
        ctx.arc(p.x - p.size * 0.3, p.y - p.size * 0.3, Math.max(1, p.size * 0.22), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'sparkle' || p.type === 'energy') {
        ctx.fillStyle = hexAlpha(p.color, a);
        ctx.beginPath();
        const s = p.size;
        ctx.moveTo(p.x, p.y - s);
        ctx.lineTo(p.x + s * 0.65, p.y);
        ctx.lineTo(p.x, p.y + s);
        ctx.lineTo(p.x - s * 0.65, p.y);
        ctx.closePath();
        ctx.fill();
      } else {
        // water mote
        ctx.fillStyle = hexAlpha(p.color, a * 0.6);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

export const BACKGROUND_PRESETS = Object.freeze({
  menu: {
    topColor: THEME.MIDNIGHT_OCEAN,
    bottomColor: THEME.DEEP_TEAL,
    rayColor: THEME.CRYSTAL_BLUE,
    currentColor: THEME.TURQUOISE,
    coralColor: THEME.ROSE_PINK,
    rayAngle: 0.22,
    bubbleRate: 14,
  },
  1: {
    topColor: THEME.MIDNIGHT_OCEAN,
    bottomColor: THEME.DEEP_TEAL,
    rayColor: THEME.PEARL_WHITE,
    currentColor: THEME.TURQUOISE,
    coralColor: THEME.ROSE_PINK,
    rayAngle: 0.16,
    bubbleRate: 10,
  },
  2: {
    topColor: THEME.MIDNIGHT_OCEAN,
    bottomColor: THEME.DEEP_TEAL,
    rayColor: THEME.CRYSTAL_BLUE,
    currentColor: THEME.TURQUOISE,
    coralColor: THEME.GOLDEN_GLASS,
    rayAngle: 0.26,
    bubbleRate: 14,
  },
  3: {
    topColor: THEME.MIDNIGHT_OCEAN,
    bottomColor: THEME.DEEP_TEAL,
    rayColor: THEME.VIOLET_PRISM,
    currentColor: THEME.ROSE_PINK,
    coralColor: THEME.GOLDEN_GLASS,
    rayAngle: -0.18,
    bubbleRate: 15,
  },
  4: {
    topColor: THEME.MIDNIGHT_OCEAN,
    bottomColor: THEME.MIDNIGHT_OCEAN,
    rayColor: THEME.CRYSTAL_BLUE,
    currentColor: THEME.VIOLET_PRISM,
    coralColor: THEME.CRYSTAL_BLUE,
    rayAngle: 0.34,
    bubbleRate: 18,
  },
  5: {
    topColor: THEME.MIDNIGHT_OCEAN,
    bottomColor: THEME.DEEP_TEAL,
    rayColor: THEME.GOLDEN_GLASS,
    currentColor: THEME.TURQUOISE,
    coralColor: THEME.GOLDEN_GLASS,
    rayAngle: 0.08,
    bubbleRate: 20,
  },
});

export class CathedralBackground {
  constructor() {
    this.time = 0;
    this.preset = BACKGROUND_PRESETS.menu;
    this.tideMode = 'ebb'; // 'ebb' | 'flood'
    this.reducedMotion = false;
    this._bubbleAcc = 0;
  }

  /**
   * @param {string|number} key
   */
  setPreset(key) {
    this.preset = BACKGROUND_PRESETS[key] || BACKGROUND_PRESETS.menu;
  }

  /**
   * @param {'ebb'|'flood'} mode
   */
  setTideMode(mode) {
    this.tideMode = mode;
  }

  /**
   * @param {number} dt
   * @param {ParticlePool} particles
   * @param {number} width
   * @param {number} height
   */
  update(dt, particles, width, height) {
    this.time += this.reducedMotion ? dt * 0.2 : dt;
    if (!particles) return;

    this._bubbleAcc += dt * this.preset.bubbleRate;
    while (this._bubbleAcc >= 1) {
      this._bubbleAcc -= 1;
      particles.spawn({
        type: Math.random() < 0.72 ? 'bubble' : 'water',
        x: Math.random() * width,
        y: height + 10,
        vx: (Math.random() - 0.5) * 14,
        vy: -(24 + Math.random() * 34),
        size: 2.5 + Math.random() * 5,
        alpha: 0.35 + Math.random() * 0.4,
        maxLife: 7 + Math.random() * 6,
        color: Math.random() < 0.6 ? THEME.CRYSTAL_BLUE : THEME.TURQUOISE,
      });
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   */
  render(ctx, width, height) {
    const p = this.preset;
    const drift = this.reducedMotion ? 0 : Math.sin(this.time * 0.25) * 12;

    // 1. Deep ocean vertical gradient
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, p.topColor);
    bgGrad.addColorStop(0.65, p.bottomColor);
    bgGrad.addColorStop(1, THEME.MIDNIGHT_OCEAN);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // 2. Sunlight rays entering underwater chamber
    ctx.save();
    for (let i = 0; i < 5; i++) {
      const baseX = width * (0.14 + i * 0.18) + drift * (0.4 + i * 0.1);
      const topW = 46 + (i % 2) * 24;
      const botW = 140 + (i % 3) * 40;
      const shiftX = Math.tan(p.rayAngle) * height;
      const rayGrad = ctx.createLinearGradient(baseX, 0, baseX + shiftX, height * 0.85);
      rayGrad.addColorStop(0, hexAlpha(p.rayColor, 0.13));
      rayGrad.addColorStop(0.6, hexAlpha(p.rayColor, 0.04));
      rayGrad.addColorStop(1, hexAlpha(p.rayColor, 0));
      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(baseX - topW * 0.5, 0);
      ctx.lineTo(baseX + topW * 0.5, 0);
      ctx.lineTo(baseX + shiftX + botW * 0.5, height * 0.85);
      ctx.lineTo(baseX + shiftX - botW * 0.5, height * 0.85);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // 3. Submerged Gothic Cathedral Arches & Pillars
    ctx.save();
    const archPositions = [0.12, 0.37, 0.63, 0.88];
    for (let i = 0; i < archPositions.length; i++) {
      const cx = width * archPositions[i] + drift * 0.3;
      const archW = 240;
      const topY = 90;
      ctx.strokeStyle = hexAlpha(THEME.PEARL_WHITE, 0.08);
      ctx.fillStyle = hexAlpha(THEME.MIDNIGHT_OCEAN, 0.32);
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.moveTo(cx - archW * 0.5, height);
      ctx.lineTo(cx - archW * 0.5, topY + 120);
      ctx.quadraticCurveTo(cx - archW * 0.45, topY + 20, cx, topY);
      ctx.quadraticCurveTo(cx + archW * 0.45, topY + 20, cx + archW * 0.5, topY + 120);
      ctx.lineTo(cx + archW * 0.5, height);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // 4. Animated Turquoise / Violet Water Currents
    ctx.save();
    const tideDir = this.tideMode === 'flood' ? -1 : 1;
    const streamColor = this.tideMode === 'flood' ? THEME.VIOLET_PRISM : p.currentColor;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const yBase = height * (0.2 + i * 0.12);
      const speed = (28 + i * 6) * tideDir;
      const phaseOffset = (this.time * speed) % width;
      ctx.strokeStyle = hexAlpha(streamColor, 0.12 + (i % 2) * 0.05);
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = -40; x <= width + 40; x += 32) {
        const y = yBase + Math.sin((x - phaseOffset) * 0.012 + i) * 14;
        if (x === -40) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();

    // 5. Sea plants, coral silhouettes & pearl ornaments along the chamber floor
    this._renderFloorDecor(ctx, width, height, p, drift);
  }

  _renderFloorDecor(ctx, width, height, preset, drift) {
    ctx.save();
    // Sea plants
    const plantXs = [60, 140, 220, width - 210, width - 130, width - 55];
    for (let i = 0; i < plantXs.length; i++) {
      const x = plantXs[i] + drift * 0.2;
      const sway = Math.sin(this.time * 1.4 + i) * (this.reducedMotion ? 2 : 10);
      const h = 70 + (i % 3) * 26;
      ctx.strokeStyle = hexAlpha(THEME.TURQUOISE, 0.25);
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, height);
      ctx.quadraticCurveTo(x + sway * 0.5, height - h * 0.5, x + sway, height - h);
      ctx.stroke();
    }

    // Coral clusters & pearls
    const coralClusters = [
      { x: 95, r: 22 },
      { x: width - 95, r: 26 },
    ];
    for (const c of coralClusters) {
      ctx.fillStyle = hexAlpha(preset.coralColor, 0.28);
      ctx.beginPath();
      ctx.arc(c.x, height - 10, c.r, Math.PI, 0);
      ctx.arc(c.x - 20, height - 6, c.r * 0.7, Math.PI, 0);
      ctx.arc(c.x + 22, height - 6, c.r * 0.65, Math.PI, 0);
      ctx.fill();

      // Pearl ornament
      ctx.fillStyle = hexAlpha(THEME.PEARL_WHITE, 0.7);
      ctx.beginPath();
      ctx.arc(c.x, height - c.r - 12, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
