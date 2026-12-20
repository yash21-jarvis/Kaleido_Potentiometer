/**
 * Kaleido Potentiometer — Voltage Model, Beams Renderer & Self-Tests
 */

import { THEME, hexAlpha } from './interface.js';
import { calculateTwinVoltages } from './physics.js';

export class VoltageSystem {
  constructor() {
    this.beamPhase = 0;
  }

  /**
   * Evaluate all networks in a level and return per-network voltage readings.
   * @param {Array} networks
   * @param {object} tideState
   * @param {object} [axisSystem]
   */
  evaluateNetworks(networks, tideState = {}, axisSystem = null) {
    const results = [];
    for (let i = 0; i < networks.length; i++) {
      const net = networks[i];
      const axisError = axisSystem ? axisSystem.getNetworkError(net.id) : (net.axisError ?? 0);
      const reading = calculateTwinVoltages({
        vTotal: net.vTotal ?? 100,
        shards: net.shards || [],
        tide: {
          tideMode: tideState.mode || 'ebb',
          floodFlip: net.floodFlip ?? true,
          ebbOffset: net.ebbOffset ?? 0,
          floodOffset: net.floodOffset ?? 0,
        },
        axisError,
        axisErrorGain: net.axisErrorGain ?? 18,
        couplingOffset: net.couplingOffset ?? 0,
      });

      const tol = net.tolerance ?? 4;
      const diffA = Math.abs(reading.motorA - net.targetA);
      const diffB = Math.abs(reading.motorB - net.targetB);
      const statusA = diffA <= tol ? 'good' : diffA <= tol * 2.2 ? 'near' : 'bad';
      const statusB = diffB <= tol ? 'good' : diffB <= tol * 2.2 ? 'near' : 'bad';

      net.reading = {
        ...reading,
        targetA: net.targetA,
        targetB: net.targetB,
        tolerance: tol,
        diffA,
        diffB,
        statusA,
        statusB,
        balanced: statusA === 'good' && statusB === 'good',
      };
      results.push(net.reading);
    }
    return results;
  }

  update(dt) {
    this.beamPhase += dt * 4;
  }

  /**
   * Draw colourful voltage beams from the rose window to Motor A (left) and Motor B (right).
   * Brightness and width follow the voltage level.
   * @param {CanvasRenderingContext2D} ctx
   * @param {{ cx: number, cy: number, radius: number }} board
   * @param {{ x: number, y: number }} motorAPos
   * @param {{ x: number, y: number }} motorBPos
   * @param {object} reading
   * @param {number} vTotal
   */
  renderBeams(ctx, board, motorAPos, motorBPos, reading, vTotal = 100) {
    if (!reading) return;
    const normA = Math.max(0.08, Math.min(1, reading.motorA / (vTotal || 100)));
    const normB = Math.max(0.08, Math.min(1, reading.motorB / (vTotal || 100)));

    this._drawBeam(ctx, board.cx - board.radius * 0.55, board.cy, motorAPos.x, motorAPos.y, normA, reading.statusA);
    this._drawBeam(ctx, board.cx + board.radius * 0.55, board.cy, motorBPos.x, motorBPos.y, normB, reading.statusB);
  }

  _drawBeam(ctx, x0, y0, x1, y1, strength, status) {
    const col =
      status === 'good'
        ? THEME.TURQUOISE
        : status === 'near'
          ? THEME.GOLDEN_GLASS
          : THEME.ROSE_PINK;

    const width = 2.5 + strength * 8;
    const alpha = 0.35 + strength * 0.55;

    ctx.save();
    ctx.lineCap = 'round';

    // Outer glow beam
    ctx.strokeStyle = hexAlpha(col, alpha * 0.35);
    ctx.lineWidth = width * 2.2;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) * 0.5, y0 - 24, x1, y1);
    ctx.stroke();

    // Core beam
    ctx.strokeStyle = hexAlpha(col, alpha);
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) * 0.5, y0 - 24, x1, y1);
    ctx.stroke();

    // Flowing pearl energy pulse
    ctx.strokeStyle = hexAlpha(THEME.PEARL_WHITE, 0.75);
    ctx.lineWidth = Math.max(1.5, width * 0.35);
    ctx.setLineDash([12, 18]);
    ctx.lineDashOffset = -this.beamPhase * 28;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) * 0.5, y0 - 24, x1, y1);
    ctx.stroke();

    ctx.restore();
  }
}

/**
 * Deterministic assertion suite for voltage maths.
 * @returns {boolean}
 */
export function runVoltageAssertions() {
  // 1. Aligned ebb split: pos 0.6 on 100V -> A=60, B=40
  const r1 = calculateTwinVoltages({
    vTotal: 100,
    shards: [{ pos: 0.6, weight: 1 }],
    tide: { tideMode: 'ebb', floodFlip: true },
    axisError: 0,
  });
  if (Math.abs(r1.motorA - 60) > 1e-6 || Math.abs(r1.motorB - 40) > 1e-6) {
    throw new Error(`Assertion 1 failed: ${JSON.stringify(r1)}`);
  }

  // 2. Flood flip reverses split: pos 0.6 -> ratio 0.4 -> A=40, B=60
  const r2 = calculateTwinVoltages({
    vTotal: 100,
    shards: [{ pos: 0.6, weight: 1 }],
    tide: { tideMode: 'flood', floodFlip: true },
    axisError: 0,
  });
  if (Math.abs(r2.motorA - 40) > 1e-6 || Math.abs(r2.motorB - 60) > 1e-6) {
    throw new Error(`Assertion 2 failed: ${JSON.stringify(r2)}`);
  }

  // 3. Axis error adds deterministic penalty
  const r3 = calculateTwinVoltages({
    vTotal: 100,
    shards: [{ pos: 0.5, weight: 1 }],
    tide: { tideMode: 'ebb', floodFlip: false },
    axisError: 0.5,
    axisErrorGain: 20,
  });
  if (Math.abs(r3.motorA - 60) > 1e-6 || Math.abs(r3.motorB - 45) > 1e-6) {
    throw new Error(`Assertion 3 failed: ${JSON.stringify(r3)}`);
  }

  return true;
}
