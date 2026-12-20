/**
 * Kaleido Potentiometer — The Tidal Prism (G1183)
 * Entry point: initializes GameEngine and registers states.
 */

import { GameEngine, GAME_STATES } from './game.js';

const canvas = document.getElementById('game-canvas');
const engine = new GameEngine(canvas, {
  logicalWidth: 1280,
  logicalHeight: 720,
  maxDelta: 0.05,
});

function createDefaultState(label) {
  return {
    enter() {},
    exit() {},
    update() {},
    render(ctx, eng) {
      ctx.fillStyle = '#071D35';
      ctx.fillRect(0, 0, eng.logicalWidth, eng.logicalHeight);
      ctx.fillStyle = '#F3F1E9';
      ctx.font = '600 20px Cinzel, serif';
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
