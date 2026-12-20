/**
 * Kaleido Potentiometer — Data-Driven Level Format, Loader & Solvability Solver
 */

import { THEME } from './interface.js';
import { calculateTwinVoltages } from './physics.js';
import { ShardManager } from './shards.js';

export const LEVELS = [
  // LEVEL 1: The Pearl Atrium (Easy Tutorial)
  {
    id: 1,
    name: 'The Pearl Atrium',
    subtitle: 'Chamber I • Tutorial',
    difficulty: 'Easy',
    objective: 'Slide the symmetry shard to balance Motor A (60 V) and Motor B (40 V).',
    mechanics: ['shard', 'motor'],
    newMechanicBanner: 'Welcome, Prism Engineer. Slide the crystal shard to divide 100 V between Twin Motors A and B.',
    theme: {
      accentColors: [THEME.PEARL_WHITE, THEME.TURQUOISE, THEME.CRYSTAL_BLUE],
      backgroundPreset: 1,
      uiFlavour: 'atrium',
      musicMood: 'calm',
    },
    tide: {
      enabled: false,
      initialMode: 'ebb',
      ebbDuration: 30,
      floodDuration: 30,
      warningDuration: 3,
      intensity: 0.6,
      currentNudge: 0,
    },
    stability: {
      initialStability: 80,
      requiredHoldTime: 4,
      riseRate: 18,
      fallRate: 6,
      maxOutOfTolerance: 30,
    },
    requiredCycles: 0,
    attemptsAllowed: 5,
    tutorialHints: [
      { id: 'select', text: 'Select the glowing shard (click it or press W/S).' },
      { id: 'slide', text: 'Slide along the track with A/D or drag toward the golden marker.' },
      { id: 'balance', text: 'Hold Motor A at 60 V and Motor B at 40 V until the stability vial fills.' },
    ],
    networks: [
      {
        id: 'net-1',
        name: 'Atrium Rose',
        color: THEME.TURQUOISE,
        vTotal: 100,
        targetA: 60,
        targetB: 40,
        tolerance: 5,
        floodFlip: false,
        axisErrorGain: 16,
        axis: { mode: 'fixed', lineCount: 4, targetAngle: 0, initialAngle: 0 },
        tracks: [{ id: 't1', angle: 0, length: 0.72, offset: 0 }],
        shards: [{ id: 's1', trackId: 't1', startPos: 0.25, weight: 1, color: THEME.TURQUOISE, targetMarker: 0.6 }],
      },
    ],
    solution: { ebb: [0.6], flood: [0.6] },
  },

  // LEVEL 2: The Twin Current Gallery (Medium)
  {
    id: 2,
    name: 'The Twin Current Gallery',
    subtitle: 'Chamber II • Dual Currents',
    difficulty: 'Medium',
    objective: 'Balance both Twin-Motor circuits across Ebb and Flood tide reversals.',
    mechanics: ['shard', 'motor', 'wave', 'axis'],
    newMechanicBanner: 'New Mechanic: Ebb & Flood Tides reverse voltage flow! Watch the Tide Badge and Golden Glass ripple.',
    theme: {
      accentColors: [THEME.CRYSTAL_BLUE, THEME.TURQUOISE, THEME.GOLDEN_GLASS],
      backgroundPreset: 2,
      uiFlavour: 'twin-lanes',
      musicMood: 'cathedral',
    },
    tide: {
      enabled: true,
      initialMode: 'ebb',
      ebbDuration: 14,
      floodDuration: 14,
      warningDuration: 3,
      intensity: 1.0,
      currentNudge: 0,
    },
    stability: {
      initialStability: 75,
      requiredHoldTime: 6,
      riseRate: 15,
      fallRate: 9,
      maxOutOfTolerance: 20,
    },
    requiredCycles: 1,
    attemptsAllowed: 4,
    tutorialHints: [],
    networks: [
      {
        id: 'net-1',
        name: 'North Current',
        color: THEME.CRYSTAL_BLUE,
        vTotal: 100,
        targetA: 70,
        targetB: 30,
        tolerance: 5,
        floodFlip: true,
        axisErrorGain: 16,
        axis: { mode: 'offset', lineCount: 4, targetAngle: 0, initialAngle: 0.22 },
        tracks: [{ id: 't1', angle: 0, length: 0.72, offset: -0.22 }],
        shards: [{ id: 's1', trackId: 't1', startPos: 0.45, weight: 1, color: THEME.CRYSTAL_BLUE, targetMarker: 0.7 }],
      },
      {
        id: 'net-2',
        name: 'South Current',
        color: THEME.GOLDEN_GLASS,
        vTotal: 120,
        targetA: 48,
        targetB: 72,
        tolerance: 5,
        floodFlip: true,
        axisErrorGain: 16,
        axis: { mode: 'offset', lineCount: 4, targetAngle: 0, initialAngle: -0.18 },
        tracks: [{ id: 't2', angle: 0, length: 0.72, offset: 0.22 }],
        shards: [{ id: 's2', trackId: 't2', startPos: 0.65, weight: 1, color: THEME.GOLDEN_GLASS, targetMarker: 0.4 }],
      },
    ],
    solution: { ebb: [0.7, 0.4], flood: [0.3, 0.6] },
  },

  // LEVEL 3: The Prism Labyrinth (Hard)
  {
    id: 3,
    name: 'The Prism Labyrinth',
    subtitle: 'Chamber III • Tri-Network',
    difficulty: 'Hard',
    objective: 'Stabilize all three colour-tagged networks while correcting rotating symmetry axes.',
    mechanics: ['shard', 'motor', 'wave', 'axis'],
    newMechanicBanner: 'New Mechanic: Rotating Symmetry Axes! Press Q for alignment guides and Space to snap/confirm.',
    theme: {
      accentColors: [THEME.VIOLET_PRISM, THEME.ROSE_PINK, THEME.GOLDEN_GLASS, THEME.TURQUOISE],
      backgroundPreset: 3,
      uiFlavour: 'labyrinth',
      musicMood: 'cathedral',
    },
    tide: {
      enabled: true,
      initialMode: 'ebb',
      ebbDuration: 13,
      floodDuration: 13,
      warningDuration: 3,
      intensity: 1.15,
      currentNudge: 0,
    },
    stability: {
      initialStability: 75,
      requiredHoldTime: 6.5,
      riseRate: 14,
      fallRate: 10,
      maxOutOfTolerance: 18,
    },
    requiredCycles: 1,
    attemptsAllowed: 4,
    tutorialHints: [],
    networks: [
      {
        id: 'net-1',
        name: 'Violet Conduit',
        color: THEME.VIOLET_PRISM,
        vTotal: 100,
        targetA: 65,
        targetB: 35,
        tolerance: 5,
        floodFlip: true,
        axisErrorGain: 18,
        axis: { mode: 'rotating', lineCount: 6, targetAngle: 0, initialAngle: 0.25, rotSpeed: 0.08 },
        tracks: [{ id: 't1', angle: 0, length: 0.72, offset: -0.28 }],
        shards: [{ id: 's1', trackId: 't1', startPos: 0.5, weight: 1, color: THEME.VIOLET_PRISM, targetMarker: 0.65 }],
      },
      {
        id: 'net-2',
        name: 'Rose Conduit',
        color: THEME.ROSE_PINK,
        vTotal: 100,
        targetA: 35,
        targetB: 65,
        tolerance: 5,
        floodFlip: true,
        axisErrorGain: 18,
        axis: { mode: 'rotating', lineCount: 6, targetAngle: 0, initialAngle: -0.2, rotSpeed: -0.07 },
        tracks: [{ id: 't2', angle: Math.PI / 6, length: 0.7, offset: 0 }],
        shards: [
          { id: 's2a', trackId: 't2', startPos: 0.5, weight: 0.5, color: THEME.ROSE_PINK, targetMarker: 0.35 },
          { id: 's2b', trackId: 't2', startPos: 0.2, weight: 0.5, color: THEME.GOLDEN_GLASS, targetMarker: 0.35 },
        ],
      },
      {
        id: 'net-3',
        name: 'Turquoise Conduit',
        color: THEME.TURQUOISE,
        vTotal: 120,
        targetA: 72,
        targetB: 48,
        tolerance: 5,
        floodFlip: true,
        axisErrorGain: 18,
        axis: { mode: 'offset', lineCount: 4, targetAngle: 0, initialAngle: 0.28 },
        tracks: [{ id: 't3', angle: -Math.PI / 6, length: 0.7, offset: 0.28 }],
        shards: [{ id: 's3', trackId: 't3', startPos: 0.4, weight: 1, color: THEME.TURQUOISE, targetMarker: 0.6 }],
      },
    ],
    solution: { ebb: [0.65, 0.35, 0.6], flood: [0.35, 0.65, 0.4] },
  },

  // LEVEL 4: The Drowned Observatory (Very Hard)
  {
    id: 4,
    name: 'The Drowned Observatory',
    subtitle: 'Chamber IV • Shifting Lenses',
    difficulty: 'Very Hard',
    objective: 'Counteract strong current nudges and shifting observatory axes across rapid tides.',
    mechanics: ['shard', 'motor', 'wave', 'axis'],
    newMechanicBanner: 'New Mechanic: Strong Currents gently nudge shards and Observatory Axes shift over time!',
    theme: {
      accentColors: [THEME.MIDNIGHT_OCEAN, THEME.CRYSTAL_BLUE, THEME.VIOLET_PRISM],
      backgroundPreset: 4,
      uiFlavour: 'observatory',
      musicMood: 'intense',
    },
    tide: {
      enabled: true,
      initialMode: 'ebb',
      ebbDuration: 11,
      floodDuration: 11,
      warningDuration: 3,
      intensity: 1.35,
      currentNudge: 0.014,
    },
    stability: {
      initialStability: 72,
      requiredHoldTime: 7,
      riseRate: 14,
      fallRate: 11,
      maxOutOfTolerance: 16,
    },
    requiredCycles: 2,
    attemptsAllowed: 4,
    tutorialHints: [],
    networks: [
      {
        id: 'net-1',
        name: 'Zenith Ring',
        color: THEME.CRYSTAL_BLUE,
        vTotal: 100,
        targetA: 75,
        targetB: 25,
        tolerance: 4,
        floodFlip: true,
        axisErrorGain: 20,
        axis: { mode: 'shifting', lineCount: 8, targetAngle: 0, initialAngle: 0.15, shiftAmp: 0.25, shiftFreq: 0.45 },
        tracks: [{ id: 't1', angle: 0, length: 0.74, offset: -0.3 }],
        shards: [{ id: 's1', trackId: 't1', startPos: 0.5, weight: 1, color: THEME.CRYSTAL_BLUE, targetMarker: 0.75 }],
      },
      {
        id: 'net-2',
        name: 'Nadir Ring',
        color: THEME.VIOLET_PRISM,
        vTotal: 100,
        targetA: 30,
        targetB: 70,
        tolerance: 4,
        floodFlip: true,
        axisErrorGain: 20,
        axis: { mode: 'rotating', lineCount: 8, targetAngle: 0, initialAngle: -0.2, rotSpeed: 0.09 },
        tracks: [{ id: 't2', angle: Math.PI / 4, length: 0.72, offset: 0 }],
        shards: [{ id: 's2', trackId: 't2', startPos: 0.5, weight: 1, color: THEME.VIOLET_PRISM, targetMarker: 0.3 }],
      },
      {
        id: 'net-3',
        name: 'East Lens',
        color: THEME.TURQUOISE,
        vTotal: 140,
        targetA: 84,
        targetB: 56,
        tolerance: 5,
        floodFlip: true,
        axisErrorGain: 18,
        axis: { mode: 'offset', lineCount: 4, targetAngle: 0, initialAngle: 0.24 },
        tracks: [{ id: 't3', angle: -Math.PI / 4, length: 0.72, offset: 0 }],
        shards: [{ id: 's3', trackId: 't3', startPos: 0.45, weight: 1, color: THEME.TURQUOISE, targetMarker: 0.6 }],
      },
      {
        id: 'net-4',
        name: 'West Lens',
        color: THEME.GOLDEN_GLASS,
        vTotal: 100,
        targetA: 45,
        targetB: 55,
        tolerance: 4,
        floodFlip: true,
        axisErrorGain: 18,
        axis: { mode: 'rotating', lineCount: 6, targetAngle: 0, initialAngle: 0.18, rotSpeed: -0.08 },
        tracks: [{ id: 't4', angle: Math.PI / 2, length: 0.7, offset: 0.28 }],
        shards: [{ id: 's4', trackId: 't4', startPos: 0.6, weight: 1, color: THEME.GOLDEN_GLASS, targetMarker: 0.45 }],
      },
    ],
    solution: { ebb: [0.75, 0.3, 0.6, 0.45], flood: [0.25, 0.7, 0.4, 0.55] },
  },

  // LEVEL 5: The Eternal Tidal Prism (Extreme Finale)
  {
    id: 5,
    name: 'The Eternal Tidal Prism',
    subtitle: 'Chamber V • Heart of the Kingdom',
    difficulty: 'Extreme',
    objective: 'Restore all five interconnected networks and ignite the Eternal Tidal Prism.',
    mechanics: ['shard', 'motor', 'wave', 'axis'],
    newMechanicBanner: 'Final Chamber: Interdependent networks! Stabilize all 5 circuits to restore the Sunken Glass Kingdom.',
    theme: {
      accentColors: [THEME.GOLDEN_GLASS, THEME.TURQUOISE, THEME.PEARL_WHITE],
      backgroundPreset: 5,
      uiFlavour: 'reactor',
      musicMood: 'intense',
    },
    tide: {
      enabled: true,
      initialMode: 'ebb',
      ebbDuration: 12,
      floodDuration: 12,
      warningDuration: 3,
      intensity: 1.4,
      currentNudge: 0.012,
    },
    stability: {
      initialStability: 75,
      requiredHoldTime: 7.5,
      riseRate: 14,
      fallRate: 11,
      maxOutOfTolerance: 16,
    },
    requiredCycles: 2,
    attemptsAllowed: 5,
    multiStageObjectives: [
      'Align Core Network 1',
      'Balance Networks 2 & 3',
      'Correct Rotating Axes',
      'Stabilize All 5 Twin Motors',
      'Activate the Eternal Tidal Prism',
    ],
    tutorialHints: [],
    networks: [
      {
        id: 'net-1',
        name: 'Crown Prism',
        color: THEME.GOLDEN_GLASS,
        vTotal: 100,
        targetA: 60,
        targetB: 40,
        tolerance: 4,
        floodFlip: true,
        axisErrorGain: 20,
        axis: { mode: 'rotating', lineCount: 8, targetAngle: 0, initialAngle: 0.2, rotSpeed: 0.07 },
        tracks: [{ id: 't1', angle: 0, length: 0.76, offset: -0.32 }],
        shards: [{ id: 's1', trackId: 't1', startPos: 0.4, weight: 1, color: THEME.GOLDEN_GLASS, targetMarker: 0.6 }],
      },
      {
        id: 'net-2',
        name: 'Turquoise Spire',
        color: THEME.TURQUOISE,
        vTotal: 100,
        targetA: 70,
        targetB: 30,
        tolerance: 4,
        floodFlip: true,
        axisErrorGain: 18,
        axis: { mode: 'interconnected', linkedNetworkId: 'net-1', lineCount: 6, targetAngle: 0, initialAngle: -0.15, rotSpeed: -0.06 },
        tracks: [{ id: 't2', angle: Math.PI / 5, length: 0.72, offset: 0 }],
        shards: [{ id: 's2', trackId: 't2', startPos: 0.5, weight: 1, color: THEME.TURQUOISE, targetMarker: 0.7 }],
      },
      {
        id: 'net-3',
        name: 'Crystal Arch',
        color: THEME.CRYSTAL_BLUE,
        vTotal: 120,
        targetA: 48,
        targetB: 72,
        tolerance: 5,
        floodFlip: true,
        axisErrorGain: 18,
        axis: { mode: 'shifting', lineCount: 6, targetAngle: 0, initialAngle: 0.18, shiftAmp: 0.2, shiftFreq: 0.4 },
        tracks: [{ id: 't3', angle: -Math.PI / 5, length: 0.72, offset: 0 }],
        shards: [{ id: 's3', trackId: 't3', startPos: 0.6, weight: 1, color: THEME.CRYSTAL_BLUE, targetMarker: 0.4 }],
      },
      {
        id: 'net-4',
        name: 'Violet Nave',
        color: THEME.VIOLET_PRISM,
        vTotal: 100,
        targetA: 35,
        targetB: 65,
        tolerance: 4,
        floodFlip: true,
        axisErrorGain: 18,
        axis: { mode: 'rotating', lineCount: 8, targetAngle: 0, initialAngle: -0.22, rotSpeed: 0.08 },
        tracks: [{ id: 't4', angle: Math.PI / 2, length: 0.7, offset: -0.26 }],
        shards: [{ id: 's4', trackId: 't4', startPos: 0.5, weight: 1, color: THEME.VIOLET_PRISM, targetMarker: 0.35 }],
      },
      {
        id: 'net-5',
        name: 'Rose Sanctuary',
        color: THEME.ROSE_PINK,
        vTotal: 100,
        targetA: 80,
        targetB: 20,
        tolerance: 4,
        floodFlip: true,
        axisErrorGain: 18,
        axis: { mode: 'offset', lineCount: 4, targetAngle: 0, initialAngle: 0.24 },
        tracks: [{ id: 't5', angle: Math.PI / 2, length: 0.7, offset: 0.26 }],
        shards: [{ id: 's5', trackId: 't5', startPos: 0.5, weight: 1, color: THEME.ROSE_PINK, targetMarker: 0.8 }],
      },
    ],
    solution: { ebb: [0.6, 0.7, 0.4, 0.35, 0.8], flood: [0.4, 0.3, 0.6, 0.65, 0.2] },
  },
];

/**
 * Retrieve raw level configuration by 1-based ID.
 * @param {number} id
 */
export function getLevelConfig(id) {
  return LEVELS.find((lvl) => lvl.id === id) || LEVELS[0];
}

/**
 * Create a fresh, mutable runtime clone of a level's networks and shards.
 * @param {number} id
 */
export function createLevelRuntime(id) {
  const cfg = getLevelConfig(id);
  const networks = cfg.networks.map((net) => ({
    ...net,
    axis: { ...net.axis },
    tracks: net.tracks.map((t) => ({ ...t })),
    shards: net.shards.map((s) => ShardManager.createShard(s)),
    reading: null,
  }));
  return {
    config: cfg,
    networks,
  };
}

/**
 * Solver / Solvability Check:
 * Verifies every network in a level has at least one shard position in [0, 1]
 * that satisfies both Motor A and Motor B targets within tolerance under BOTH Ebb and Flood.
 * @param {object} levelCfg
 * @returns {{ solvable: boolean, details: Array }}
 */
export function verifyLevelSolvable(levelCfg) {
  const details = [];
  let allSolvable = true;

  for (const net of levelCfg.networks) {
    const modes = levelCfg.tide.enabled ? ['ebb', 'flood'] : ['ebb'];
    for (const mode of modes) {
      let found = false;
      for (let step = 0; step <= 100; step++) {
        const pos = step / 100;
        const reading = calculateTwinVoltages({
          vTotal: net.vTotal,
          shards: net.shards.map((s) => ({ pos, weight: s.weight ?? 1 })),
          tide: {
            tideMode: mode,
            floodFlip: net.floodFlip,
            ebbOffset: net.ebbOffset ?? 0,
            floodOffset: net.floodOffset ?? 0,
          },
          axisError: 0,
          axisErrorGain: net.axisErrorGain ?? 18,
        });
        const okA = Math.abs(reading.motorA - net.targetA) <= net.tolerance;
        const okB = Math.abs(reading.motorB - net.targetB) <= net.tolerance;
        if (okA && okB) {
          found = true;
          details.push({ network: net.id, mode, pos });
          break;
        }
      }
      if (!found) {
        allSolvable = false;
        details.push({ network: net.id, mode, pos: null, error: 'Unsolvable' });
      }
    }
  }
  return { solvable: allSolvable, details };
}

export function verifyAllLevels() {
  return LEVELS.map((lvl) => ({
    id: lvl.id,
    name: lvl.name,
    ...verifyLevelSolvable(lvl),
  }));
}
