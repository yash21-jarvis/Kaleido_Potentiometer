/**
 * Kaleido Potentiometer — Procedural Web Audio API Sound & Music Engine
 * Zero external copyrighted audio; all tones synthesized cleanly.
 */

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.settings = {
      masterVolume: 80,
      musicVolume: 65,
      sfxVolume: 85,
      muted: false,
    };
    this._musicTimer = null;
    this._mood = 'calm';
    this._step = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applySettings(this.settings);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return true;
  }

  applySettings(settings) {
    this.settings = { ...this.settings, ...settings };
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const master = this.settings.muted ? 0 : (this.settings.masterVolume ?? 80) / 100;
    const music = ((this.settings.musicVolume ?? 65) / 100) * 0.22;
    const sfx = ((this.settings.sfxVolume ?? 85) / 100) * 0.45;
    this.masterGain.gain.setTargetAtTime(master, now, 0.04);
    this.musicGain.gain.setTargetAtTime(music, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(sfx, now, 0.04);
  }

  _playTone(freq, duration, type = 'sine', gainVal = 0.25, dest = 'sfx', slideTo = null) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(gainVal, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(g);
    g.connect(dest === 'music' ? this.musicGain : this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playSlide(pos = 0.5) {
    this._playTone(340 + pos * 260, 0.07, 'triangle', 0.14, 'sfx');
  }

  playConfirm() {
    this._playTone(523.25, 0.14, 'sine', 0.28, 'sfx', 783.99);
  }

  playBalanceChime() {
    this._playTone(659.25, 0.18, 'sine', 0.22, 'sfx');
  }

  playTideWarning() {
    this._playTone(440, 0.28, 'triangle', 0.28, 'sfx', 330);
  }

  playTideReversal() {
    this._playTone(293.66, 0.35, 'sine', 0.3, 'sfx', 440);
  }

  playAxisSnap() {
    this._playTone(587.33, 0.12, 'triangle', 0.2, 'sfx');
  }

  playLevelComplete() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      setTimeout(() => this._playTone(f, 0.32, 'sine', 0.26, 'sfx'), idx * 110);
    });
  }

  playGameOver() {
    [392, 349.23, 293.66].forEach((f, idx) => {
      setTimeout(() => this._playTone(f, 0.35, 'triangle', 0.26, 'sfx'), idx * 140);
    });
  }

  startMusic(mood = 'calm') {
    this._mood = mood;
    if (this._musicTimer) return;
    const scales = {
      calm: [261.63, 293.66, 329.63, 392.0, 440.0],
      cathedral: [220.0, 261.63, 329.63, 392.0, 493.88],
      intense: [196.0, 233.08, 293.66, 349.23, 440.0],
    };
    const intervalMs = mood === 'intense' ? 420 : 620;
    this._musicTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const scale = scales[this._mood] || scales.calm;
      const note = scale[this._step % scale.length];
      this._step += 1;
      this._playTone(note, 0.55, 'sine', 0.16, 'music');
    }, intervalMs);
  }

  stopMusic() {
    if (this._musicTimer) {
      clearInterval(this._musicTimer);
      this._musicTimer = null;
    }
  }
}
