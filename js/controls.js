/**
 * Kaleido Potentiometer — Unified Keyboard, Mouse & Touch Controls
 * Cleanly attaches and detaches listeners on state transitions (no duplicate listeners).
 */

export class InputController {
  /**
   * @param {import('./game.js').GameEngine} engine
   * @param {object} callbacks
   */
  constructor(engine, callbacks = {}) {
    this.engine = engine;
    this.callbacks = callbacks;
    this.keysDown = new Set();
    this.dragging = false;
    this.activePointerId = null;
    this.attached = false;

    this._onKeyDown = this._handleKeyDown.bind(this);
    this._onKeyUp = this._handleKeyUp.bind(this);
    this._onPointerDown = this._handlePointerDown.bind(this);
    this._onPointerMove = this._handlePointerMove.bind(this);
    this._onPointerUp = this._handlePointerUp.bind(this);
  }

  attach() {
    if (this.attached) return;
    this.attached = true;
    const canvas = this.engine.canvas;
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
  }

  detach() {
    if (!this.attached) return;
    this.attached = false;
    this.keysDown.clear();
    this.dragging = false;
    this.activePointerId = null;
    const canvas = this.engine.canvas;
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    canvas.removeEventListener('pointerdown', this._onPointerDown);
    window.removeEventListener('pointermove', this._onPointerMove);
    window.removeEventListener('pointerup', this._onPointerUp);
    window.removeEventListener('pointercancel', this._onPointerUp);
  }

  /**
   * Returns continuous slide direction (-1, 0, +1) from held keys.
   * @returns {number}
   */
  getSlideInput() {
    const left = this.keysDown.has('ArrowLeft') || this.keysDown.has('KeyA');
    const right = this.keysDown.has('ArrowRight') || this.keysDown.has('KeyD');
    if (left && !right) return -1;
    if (right && !left) return 1;
    return 0;
  }

  _handleKeyDown(e) {
    this.keysDown.add(e.code);

    if (e.repeat) return;

    if (e.code === 'ArrowUp' || e.code === 'KeyW') {
      e.preventDefault();
      this.callbacks.onSelectShard?.(-1);
    } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
      e.preventDefault();
      this.callbacks.onSelectShard?.(1);
    } else if (e.code === 'Space') {
      e.preventDefault();
      this.callbacks.onConfirm?.();
    } else if (e.code === 'KeyE') {
      e.preventDefault();
      this.callbacks.onSwitchNetwork?.();
    } else if (e.code === 'KeyQ') {
      e.preventDefault();
      this.callbacks.onToggleAssist?.();
    } else if (e.code === 'Escape') {
      e.preventDefault();
      this.callbacks.onPause?.();
    } else if (e.code === 'KeyR') {
      e.preventDefault();
      this.callbacks.onRestart?.();
    }
  }

  _handleKeyUp(e) {
    this.keysDown.delete(e.code);
  }

  _handlePointerDown(e) {
    if (this.activePointerId !== null) return;
    this.activePointerId = e.pointerId;
    const pt = this.engine.screenToLogical(e.clientX, e.clientY);
    const hit = this.callbacks.onPointerDown?.(pt.x, pt.y);
    if (hit) {
      this.dragging = true;
    }
  }

  _handlePointerMove(e) {
    if (!this.dragging || e.pointerId !== this.activePointerId) return;
    const pt = this.engine.screenToLogical(e.clientX, e.clientY);
    this.callbacks.onPointerDrag?.(pt.x, pt.y);
  }

  _handlePointerUp(e) {
    if (e.pointerId !== this.activePointerId) return;
    this.activePointerId = null;
    if (this.dragging) {
      this.dragging = false;
      this.callbacks.onPointerUp?.();
    }
  }
}
