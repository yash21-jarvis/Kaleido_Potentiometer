/**
 * Kaleido Potentiometer — The Tidal Prism (G1183)
 * Entry point: initializes GameEngine, background, particles, and states.
 */

import { GameEngine, GAME_STATES } from './game.js';
import { THEME } from './interface.js';
import { ParticlePool, CathedralBackground } from './particles.js';

const canvas = document.getElementById('game-canvas');
const engine = new GameEngine(canvas, {
  logicalWidth: 1280,
  logicalHeight: 720,
  maxDelta: 0.05,
});

const particles = new ParticlePool(240);
const background = new CathedralBackground();

engine.shared.particles = particles;
engine.shared.background = background;

function createDefaultState(label) {
  return {
    enter() {},
    exit() {},
    update(dt, eng) {
      background.update(dt, particles, eng.logicalWidth, eng.logicalHeight);
      particles.update(dt, eng.logicalWidth, eng.logicalHeight);
    },
    render(ctx, eng) {
      background.render(ctx, eng.logicalWidth, eng.logicalHeight);
      particles.render(ctx);
      ctx.fillStyle = THEME.PEARL_WHITE;
      ctx.font = '600 22px Cinzel, serif';
      ctx.textAlign = 'center';
      ctx.fillText(label, eng.logicalWidth / 2, eng.logicalHeight / 2);
    },
  };
}

Object.values(GAME_STATES).forEach((stateName) => {
  engine.registerState(stateName, createDefaultState(`State: ${stateName}`));
});

engine.start(GAME_STATES.MENU);

window.__KALEIDO_ENGINE__ = engine;
