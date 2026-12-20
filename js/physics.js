/**
 * Kaleido Potentiometer — Deterministic Potentiometer Physics Helpers
 */

import { clamp } from './collision.js';

/**
 * Compute weighted normalized position (0..1) across a network's shards.
 * @param {Array<{ pos: number, weight?: number }>} shards
 * @returns {number}
 */
export function computeEffectiveShardPos(shards) {
  if (!shards || shards.length === 0) return 0.5;
  let totalWeight = 0;
  let weightedSum = 0;
  for (const s of shards) {
    const w = s.weight ?? 1;
    totalWeight += w;
    weightedSum += clamp(s.pos, 0, 1) * w;
  }
  return totalWeight > 0 ? clamp(weightedSum / totalWeight, 0, 1) : 0.5;
}

/**
 * Apply tide modifier to the normalized split ratio.
 * Supports smooth reversal factor (-1..1) or tideShift.
 * @param {number} ratio 0..1
 * @param {{ tideMode?: 'ebb'|'flood', tideProgress?: number, floodFlip?: boolean, ebbOffset?: number, floodOffset?: number }} tide
 * @returns {number}
 */
export function applyTideToRatio(ratio, tide = {}) {
  const mode = tide.tideMode || 'ebb';
  const flip = Boolean(tide.floodFlip);
  const ebbOffset = tide.ebbOffset ?? 0;
  const floodOffset = tide.floodOffset ?? 0;

  let effective = ratio;
  if (mode === 'flood') {
    if (flip) {
      effective = 1 - effective;
    }
    effective += floodOffset;
  } else {
    effective += ebbOffset;
  }
  return clamp(effective, 0, 1);
}

/**
 * Compute deterministic Motor A and Motor B voltages.
 * @param {{
 *   vTotal: number,
 *   shards: Array<{ pos: number, weight?: number }>,
 *   tide?: { tideMode?: 'ebb'|'flood', floodFlip?: boolean, ebbOffset?: number, floodOffset?: number },
 *   axisError?: number,
 *   axisErrorGain?: number,
 *   couplingOffset?: number
 * }} params
 * @returns {{ motorA: number, motorB: number, ratio: number, axisPenaltyV: number }}
 */
export function calculateTwinVoltages(params) {
  const vTotal = params.vTotal ?? 100;
  const rawPos = computeEffectiveShardPos(params.shards);
  const ratio = applyTideToRatio(rawPos, params.tide);

  const baseA = vTotal * ratio;
  const baseB = vTotal - baseA;

  // Axis alignment error (0 = aligned, 1 = max misaligned) adds deterministic voltage error
  const axisError = clamp(params.axisError ?? 0, 0, 1);
  const axisGain = params.axisErrorGain ?? 18;
  const axisPenaltyV = axisError * axisGain;

  // Interdependent coupling offset (for multi-network levels)
  const coupling = params.couplingOffset ?? 0;

  const motorA = clamp(baseA + axisPenaltyV + coupling, 0, vTotal);
  const motorB = clamp(baseB - axisPenaltyV * 0.5 - coupling * 0.5, 0, vTotal);

  return {
    motorA,
    motorB,
    ratio,
    axisPenaltyV,
  };
}
