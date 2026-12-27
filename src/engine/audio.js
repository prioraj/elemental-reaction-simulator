/**
 * SoundEngine (Web Audio API)
 * ---------------------------
 * Procedural sound synthesizer for all 16 Genshin Impact elemental reactions,
 * no-reaction fizzle, and UI actions (zero external audio files needed).
 */

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuffer = null;
  }

  _ensureContext() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this._createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _createNoiseBuffer() {
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 1.5;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buffer;
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  playSelect(index = 0) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const baseFreq = 320 + index * 56;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.24, now + 0.06);

    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playReaction(type) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    switch (type) {
      case 'vaporize':
        this._playNoise(now, 0.7, 1600, 3400, 0.15, 'bandpass', 1.4);
        break;
      case 'melt':
        this._playNoise(now, 0.45, 2200, 1200, 0.09, 'highpass', 1.0);
        this._playTone(now, 'sine', 700, 300, 0.28, 0.11);
        this._playTone(now + 0.05, 'triangle', 980, 520, 0.22, 0.07);
        break;
      case 'overloaded':
        this._playNoise(now, 0.55, 650, 110, 0.24, 'lowpass', 0.9);
        this._playTone(now, 'sawtooth', 240, 48, 0.42, 0.15);
        this._playTone(now + 0.04, 'square', 520, 140, 0.2, 0.06);
        break;
      case 'frozen':
        this._playTone(now, 'sine', 1480, 2100, 0.26, 0.09);
        this._playTone(now + 0.04, 'triangle', 1960, 1650, 0.34, 0.07);
        this._playNoise(now, 0.22, 4200, 6200, 0.05, 'highpass', 1.5);
        break;
      case 'shatter':
        this._playNoise(now, 0.36, 3200, 1400, 0.16, 'bandpass', 2.0);
        this._playTone(now, 'triangle', 1700, 420, 0.22, 0.12);
        this._playTone(now + 0.03, 'sine', 2400, 780, 0.18, 0.08);
        break;
      case 'electroCharged':
        this._playTone(now, 'sawtooth', 880, 180, 0.22, 0.075);
        this._playTone(now + 0.07, 'square', 640, 240, 0.16, 0.05);
        this._playNoise(now, 0.28, 3000, 5200, 0.075, 'bandpass', 2.5);
        break;
      case 'superconduct':
        this._playNoise(now, 0.5, 2800, 650, 0.14, 'bandpass', 1.8);
        this._playTone(now, 'sawtooth', 420, 110, 0.35, 0.09);
        this._playTone(now + 0.03, 'sine', 1520, 820, 0.28, 0.07);
        break;
      case 'burning':
        this._playNoise(now, 0.65, 320, 960, 0.16, 'lowpass', 1.2);
        this._playTone(now, 'triangle', 165, 72, 0.35, 0.09);
        break;
      case 'swirl':
        this._playNoise(now, 0.78, 380, 1950, 0.14, 'bandpass', 3.2);
        this._playTone(now, 'sine', 290, 660, 0.38, 0.055);
        break;
      case 'crystallize':
        this._playTone(now, 'triangle', 880, 1320, 0.2, 0.09);
        this._playTone(now + 0.06, 'sine', 1320, 1760, 0.26, 0.08);
        break;
      case 'bloom':
        this._playTone(now, 'sine', 420, 680, 0.22, 0.08);
        this._playTone(now + 0.06, 'sine', 640, 960, 0.2, 0.06);
        break;
      case 'burgeon':
        this._playNoise(now, 0.62, 540, 95, 0.26, 'lowpass', 0.8);
        this._playTone(now, 'sawtooth', 190, 44, 0.45, 0.16);
        this._playTone(now + 0.05, 'triangle', 480, 160, 0.25, 0.09);
        break;
      case 'hyperbloom':
        this._playTone(now, 'sine', 620, 1480, 0.18, 0.1);
        this._playTone(now + 0.08, 'sawtooth', 1120, 480, 0.2, 0.07);
        this._playNoise(now, 0.2, 3400, 5600, 0.07, 'bandpass', 2.4);
        break;
      case 'quicken':
        this._playTone(now, 'triangle', 520, 1040, 0.24, 0.08);
        this._playTone(now + 0.05, 'sine', 780, 1180, 0.2, 0.06);
        break;
      case 'aggravate':
        this._playTone(now, 'sawtooth', 980, 420, 0.18, 0.08);
        this._playTone(now + 0.04, 'sine', 1420, 760, 0.18, 0.08);
        break;
      case 'spread':
        this._playTone(now, 'triangle', 740, 1240, 0.2, 0.09);
        this._playTone(now + 0.04, 'sine', 1110, 1620, 0.2, 0.07);
        break;
      case 'none':
        // Subtle muted gray fizzle / dull bounce
        this._playTone(now, 'sine', 190, 120, 0.11, 0.045);
        this._playNoise(now, 0.1, 700, 350, 0.03, 'lowpass', 1.0);
        break;
      default:
        break;
    }
  }

  _playTone(start, type, startFreq, endFreq, duration, volume) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  _playNoise(start, duration, freqStart, freqEnd, volume, filterType, q) {
    const ctx = this.ctx;
    if (!this.noiseBuffer) return;

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.setValueAtTime(q, start);
    filter.frequency.setValueAtTime(freqStart, start);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(start);
    src.stop(start + duration + 0.03);
  }
}
