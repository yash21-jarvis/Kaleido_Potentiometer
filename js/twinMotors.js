/**
 * Kaleido Potentiometer — Twin Motors (Motor A & Motor B) and Live Voltage Meters
 */

import { THEME, hexAlpha } from './interface.js';

export class TwinMotors {
  /**
   * @param {{ leftPos?: { x: number, y: number }, rightPos?: { x: number, y: number } }} [opts]
   */
  constructor(opts = {}) {
    this.motorAPos = opts.leftPos || { x: 210, y: 350 };
    this.motorBPos = opts.rightPos || { x: 1070, y: 350 };
    this.angleA = 0;
    this.angleB = 0;
    this.pulseTime = 0;
  }

  /**
   * @param {number} dt
   * @param {object} reading
   */
  update(dt, reading) {
    this.pulseTime += dt * 4;
    if (!reading) return;

    const speedFor = (status) => {
      if (status === 'good') return 3.6;
      if (status === 'near') return 1.3;
      return 0.15;
    };

    this.angleA += speedFor(reading.statusA) * dt;
    this.angleB += speedFor(reading.statusB) * dt;
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {object} reading
   * @param {number} vTotal
   */
  render(ctx, reading, vTotal = 100) {
    if (!reading) return;
    this._renderMotorUnit(
      ctx,
      this.motorAPos.x,
      this.motorAPos.y,
      'MOTOR A',
      reading.motorA,
      reading.targetA,
      reading.tolerance,
      reading.statusA,
      this.angleA,
      vTotal
    );
    this._renderMotorUnit(
      ctx,
      this.motorBPos.x,
      this.motorBPos.y,
      'MOTOR B',
      reading.motorB,
      reading.targetB,
      reading.tolerance,
      reading.statusB,
      this.angleB,
      vTotal
    );
  }

  _statusInfo(status) {
    if (status === 'good') {
      return { color: THEME.TURQUOISE, badge: '✓ BALANCED', symbol: '✓' };
    }
    if (status === 'near') {
      return { color: THEME.GOLDEN_GLASS, badge: '~ NEAR', symbol: '~' };
    }
    return { color: THEME.ROSE_PINK, badge: '! STALLING', symbol: '!' };
  }

  _renderMotorUnit(ctx, x, y, label, currentV, targetV, tolerance, status, angle, vTotal) {
    const info = this._statusInfo(status);
    const pulse = status === 'bad' ? 1 + Math.sin(this.pulseTime * 1.5) * 0.08 : 1;
    const radius = 58 * pulse;

    ctx.save();
    ctx.translate(x, y);

    // Outer glass housing glow
    const glow = ctx.createRadialGradient(0, 0, 12, 0, 0, radius * 1.35);
    glow.addColorStop(0, hexAlpha(info.color, 0.28));
    glow.addColorStop(1, hexAlpha(THEME.MIDNIGHT_OCEAN, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.35, 0, Math.PI * 2);
    ctx.fill();

    // Housing ring
    ctx.fillStyle = hexAlpha(THEME.MIDNIGHT_OCEAN, 0.85);
    ctx.strokeStyle = hexAlpha(info.color, 0.85);
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rotating crystal turbine blades
    ctx.save();
    ctx.rotate(angle);
    const blades = 6;
    for (let i = 0; i < blades; i++) {
      const a = (i / blades) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = hexAlpha(info.color, 0.38);
      ctx.strokeStyle = hexAlpha(THEME.PEARL_WHITE, 0.6);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(14, -8);
      ctx.lineTo(radius * 0.78, 0);
      ctx.lineTo(14, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    // Center pearl hub
    ctx.fillStyle = THEME.PEARL_WHITE;
    ctx.strokeStyle = info.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Label & live voltage readout
    ctx.textAlign = 'center';
    ctx.fillStyle = THEME.PEARL_WHITE;
    ctx.font = '700 14px Cinzel, serif';
    ctx.fillText(label, 0, -radius - 16);

    ctx.fillStyle = info.color;
    ctx.font = '700 18px Nunito, sans-serif';
    ctx.fillText(`${Math.round(currentV)} / ${Math.round(targetV)} V`, 0, radius + 26);

    ctx.font = '700 12px Nunito, sans-serif';
    ctx.fillText(info.badge, 0, radius + 44);

    // Vertical tolerance meter bar beside the motor
    const barW = 14;
    const barH = 120;
    const barX = x < 640 ? -radius - 32 : radius + 18;
    const barY = -barH * 0.5;

    ctx.fillStyle = hexAlpha(THEME.MIDNIGHT_OCEAN, 0.85);
    ctx.strokeStyle = hexAlpha(THEME.PEARL_WHITE, 0.35);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(barX, barY, barW, barH, 7);
    ctx.fill();
    ctx.stroke();

    // Tolerance band
    const ratioMin = Math.max(0, (targetV - tolerance) / (vTotal || 100));
    const ratioMax = Math.min(1, (targetV + tolerance) / (vTotal || 100));
    const bandTop = barY + barH * (1 - ratioMax);
    const bandH = Math.max(6, barH * (ratioMax - ratioMin));
    ctx.fillStyle = hexAlpha(THEME.TURQUOISE, 0.28);
    ctx.fillRect(barX + 1, bandTop, barW - 2, bandH);

    // Fill level
    const fillRatio = Math.max(0, Math.min(1, currentV / (vTotal || 100)));
    const fillH = barH * fillRatio;
    ctx.fillStyle = hexAlpha(info.color, 0.85);
    ctx.beginPath();
    ctx.roundRect(barX + 2, barY + barH - fillH, barW - 4, fillH, 5);
    ctx.fill();

    // Target marker tick
    const targetY = barY + barH * (1 - Math.max(0, Math.min(1, targetV / (vTotal || 100))));
    ctx.strokeStyle = THEME.GOLDEN_GLASS;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(barX - 4, targetY);
    ctx.lineTo(barX + barW + 4, targetY);
    ctx.stroke();

    ctx.restore();
  }
}
