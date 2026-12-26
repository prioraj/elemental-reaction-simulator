/**
 * SoundEngine (Web Audio API)
 * ---------------------------
 * Synthesizes crisp, lightweight sound effects for each elemental reaction
 * and UI action with zero external audio asset files needed.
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
    const baseFreq = 320 + index * 58;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.06);

    gain.gain.setValueAtTime(0.06, now);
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
      case 'steam':
        // Soft rising hiss (bandpass-filtered white noise)
        this._playNoise(now, 0.7, 1600, 3200, 0.16, 'bandpass', 1.4);
        break;
      case 'melt':
        // Bright watery chime + gentle sizzle
        this._playNoise(now, 0.45, 2200, 1200, 0.09, 'highpass', 1.0);
        this._playTone(now, 'sine', 680, 290, 0.28, 0.11);
        this._playTone(now + 0.05, 'triangle', 920, 480, 0.22, 0.07);
        break;
      case 'shock':
        // Electric zap crackle
        this._playTone(now, 'sawtooth', 880, 180, 0.22, 0.08);
        this._playTone(now + 0.07, 'square', 620, 240, 0.16, 0.05);
        this._playNoise(now, 0.28, 3000, 5000, 0.08, 'bandpass', 2.5);
        break;
      case 'burn':
        // Warm whoosh + ember crackle
        this._playNoise(now, 0.65, 320, 950, 0.16, 'lowpass', 1.2);
        this._playTone(now, 'triangle', 160, 72, 0.35, 0.09);
        break;
      case 'spread':
        // Swirling wind whoosh
        this._playNoise(now, 0.75, 400, 1800, 0.14, 'bandpass', 3.0);
        this._playTone(now, 'sine', 300, 620, 0.38, 0.05);
        break;
      case 'block':
        // Metallic/stone clink-thud
        this._playTone(now, 'triangle', 220, 95, 0.18, 0.16);
        this._playTone(now, 'sine', 1240, 980, 0.14, 0.07);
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
