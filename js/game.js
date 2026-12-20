/**
 * Kaleido Potentiometer — Core Engine, Canvas Scaling & State Machine
 */

export const GAME_STATES = Object.freeze({
  MENU: 'menu',
  LEVEL_SELECT: 'levelSelect',
  HOW_TO_PLAY: 'howToPlay',
  SETTINGS: 'settings',
  CREDITS: 'credits',
  LEVEL_INTRO: 'levelIntro',
  PLAYING: 'playing',
  PAUSED: 'paused',
  LEVEL_COMPLETE: 'levelComplete',
  GAME_OVER: 'gameOver',
  VICTORY: 'victory',
});

export class GameEngine {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {{ logicalWidth?: number, logicalHeight?: number, maxDelta?: number }} [options]
   */
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.logicalWidth = options.logicalWidth || 1280;
    this.logicalHeight = options.logicalHeight || 720;
    this.maxDelta = options.maxDelta || 0.05;

    this.dpr = 1;
    this.scale = 1;
    this.offsetX = 0;
    this.offsetY = 0;
    this.viewportWidth = window.innerWidth;
    this.viewportHeight = window.innerHeight;

    this.states = new Map();
    this.currentStateName = null;
    this.currentState = null;
    this.previousStateName = null;

    this.running = false;
    this.rafId = null;
    this.lastTime = 0;
    this.elapsed = 0;
    this.shared = {};

    this._onResize = this.resize.bind(this);
    this._onFrame = this._frame.bind(this);
  }

  /**
   * Register a state handler with optional enter, exit, update, render hooks.
   * @param {string} name
   * @param {{ enter?: Function, exit?: Function, update?: Function, render?: Function }} handler
   */
  registerState(name, handler) {
    this.states.set(name, handler);
  }

  /**
   * Transition to a registered game state.
   * @param {string} name
   * @param {object} [payload]
   */
  setState(name, payload = {}) {
    if (!this.states.has(name)) {
      throw new Error(`Unknown game state: ${name}`);
    }
    const prevName = this.currentStateName;
    if (this.currentState && typeof this.currentState.exit === 'function') {
      this.currentState.exit(this, name, payload);
    }
    this.previousStateName = prevName;
    this.currentStateName = name;
    this.currentState = this.states.get(name);
    if (typeof this.currentState.enter === 'function') {
      this.currentState.enter(this, prevName, payload);
    }
  }

  /**
   * Resize canvas to match viewport while preserving logical coordinate scaling.
   */
  resize() {
    this.viewportWidth = Math.max(1, window.innerWidth);
    this.viewportHeight = Math.max(1, window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.canvas.width = Math.floor(this.viewportWidth * this.dpr);
    this.canvas.height = Math.floor(this.viewportHeight * this.dpr);

    const scaleX = this.viewportWidth / this.logicalWidth;
    const scaleY = this.viewportHeight / this.logicalHeight;
    this.scale = Math.min(scaleX, scaleY);

    this.offsetX = (this.viewportWidth - this.logicalWidth * this.scale) * 0.5;
    this.offsetY = (this.viewportHeight - this.logicalHeight * this.scale) * 0.5;
  }

  /**
   * Convert client/screen coordinates to logical canvas coordinates.
   * @param {number} clientX
   * @param {number} clientY
   * @returns {{ x: number, y: number }}
   */
  screenToLogical(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    return {
      x: (sx - this.offsetX) / this.scale,
      y: (sy - this.offsetY) / this.scale,
    };
  }

  /**
   * Start the engine loop.
   * @param {string} initialState
   */
  start(initialState = GAME_STATES.MENU) {
    if (this.running) return;
    window.addEventListener('resize', this._onResize);
    this.resize();
    this.setState(initialState);
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this._onFrame);
  }

  /**
   * Stop the engine loop and clean up resize listener.
   */
  stop() {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    window.removeEventListener('resize', this._onResize);
  }

  /**
   * @param {number} now
   */
  _frame(now) {
    if (!this.running) return;
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), this.maxDelta);
    this.elapsed += dt;

    this.update(dt);
    this.render();

    this.rafId = requestAnimationFrame(this._onFrame);
  }

  /**
   * @param {number} dt
   */
  update(dt) {
    if (this.currentState && typeof this.currentState.update === 'function') {
      this.currentState.update(dt, this);
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = '#071D35';
    ctx.fillRect(0, 0, this.viewportWidth, this.viewportHeight);

    ctx.save();
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);

    if (this.currentState && typeof this.currentState.render === 'function') {
      this.currentState.render(ctx, this);
    }

    ctx.restore();
  }
}
