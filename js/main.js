/**
 * Kaleido Potentiometer — The Tidal Prism (G1183)
 * Entry point: Phase 1 initialization loop.
 */

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function frame() {
  ctx.fillStyle = '#071D35';
  ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
