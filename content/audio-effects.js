/**
 * SnapMagic - Procedural Magical Audio Synthesizer
 * Uses Web Audio API to generate high-fidelity magical sound effects
 * tailored to each effect theme without external audio assets.
 */

class MagicAudioSynthesizer {
  constructor() {
    this.audioCtx = null;
    this.enabled = true;
    this.volume = 0.75;
  }

  init() {
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  setSettings(enabled, volume) {
    this.enabled = enabled !== undefined ? enabled : this.enabled;
    if (volume !== undefined) {
      this.volume = Math.max(0, Math.min(1, volume / 100));
    }
  }

  createNoiseBuffer(duration) {
    const sampleRate = this.audioCtx.sampleRate;
    const buffer = this.audioCtx.createBuffer(1, sampleRate * duration, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  getMasterGain(now) {
    const master = this.audioCtx.createGain();
    master.gain.setValueAtTime(this.volume, now);
    master.connect(this.audioCtx.destination);
    return master;
  }

  /**
   * Play Effect-Specific Disappear Sound
   */
  playDisappear(effectId = 'magic-sparkle') {
    if (!this.enabled || this.volume <= 0.01) return;
    try {
      this.init();
      if (!this.audioCtx) return;
      const now = this.audioCtx.currentTime;
      const master = this.getMasterGain(now);

      switch (effectId) {
        case 'fire-disintegration':
          this.synthesizeFireSound(now, master, 'disappear');
          break;
        case 'ice-freeze':
          this.synthesizeIceSound(now, master, 'disappear');
          break;
        case 'digital-glitch':
          this.synthesizeGlitchSound(now, master, 'disappear');
          break;
        case 'smoke':
          this.synthesizeSmokeSound(now, master, 'disappear');
          break;
        case 'black-hole':
          this.synthesizeBlackHoleSound(now, master, 'disappear');
          break;
        case 'teleportation':
          this.synthesizeTeleportSound(now, master, 'disappear');
          break;
        case 'pixel-disintegration':
          this.synthesizePixelSound(now, master, 'disappear');
          break;
        case 'golden-dust':
          this.synthesizeGoldenSound(now, master, 'disappear');
          break;
        case 'hologram':
          this.synthesizeHologramSound(now, master, 'disappear');
          break;
        default:
          this.synthesizeSparkleSound(now, master, 'disappear');
          break;
      }
    } catch (err) {
      console.warn('[SnapMagic Audio] Sound playback warning:', err);
    }
  }

  /**
   * Play Effect-Specific Reappear Sound
   */
  playReappear(effectId = 'magic-sparkle') {
    if (!this.enabled || this.volume <= 0.01) return;
    try {
      this.init();
      if (!this.audioCtx) return;
      const now = this.audioCtx.currentTime;
      const master = this.getMasterGain(now);

      switch (effectId) {
        case 'fire-disintegration':
          this.synthesizeFireSound(now, master, 'reappear');
          break;
        case 'ice-freeze':
          this.synthesizeIceSound(now, master, 'reappear');
          break;
        case 'digital-glitch':
          this.synthesizeGlitchSound(now, master, 'reappear');
          break;
        case 'smoke':
          this.synthesizeSmokeSound(now, master, 'reappear');
          break;
        case 'black-hole':
          this.synthesizeBlackHoleSound(now, master, 'reappear');
          break;
        case 'teleportation':
          this.synthesizeTeleportSound(now, master, 'reappear');
          break;
        case 'pixel-disintegration':
          this.synthesizePixelSound(now, master, 'reappear');
          break;
        case 'golden-dust':
          this.synthesizeGoldenSound(now, master, 'reappear');
          break;
        case 'hologram':
          this.synthesizeHologramSound(now, master, 'reappear');
          break;
        default:
          this.synthesizeSparkleSound(now, master, 'reappear');
          break;
      }
    } catch (err) {
      console.warn('[SnapMagic Audio] Sound playback warning:', err);
    }
  }

  // --- Sound Synthesizers for Themes ---

  synthesizeSparkleSound(now, master, mode) {
    if (mode === 'disappear') {
      const snapOsc = this.audioCtx.createOscillator();
      const snapGain = this.audioCtx.createGain();
      snapOsc.type = 'triangle';
      snapOsc.frequency.setValueAtTime(1400, now);
      snapOsc.frequency.exponentialRampToValueAtTime(120, now + 0.04);
      snapGain.gain.setValueAtTime(0.8, now);
      snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      snapOsc.connect(snapGain);
      snapGain.connect(master);
      snapOsc.start(now);
      snapOsc.stop(now + 0.06);

      const chimeFreqs = [1108.73, 1318.51, 1661.22, 2217.46, 2637.02, 3322.44];
      chimeFreqs.forEach((freq, idx) => {
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const st = now + 0.03 + idx * 0.05;
        gain.gain.setValueAtTime(0, st);
        gain.gain.linearRampToValueAtTime(0.2, st + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, st + 0.55);
        osc.connect(gain);
        gain.connect(master);
        osc.start(st);
        osc.stop(st + 0.55);
      });
    } else {
      const swellOsc = this.audioCtx.createOscillator();
      const swellGain = this.audioCtx.createGain();
      swellOsc.type = 'sine';
      swellOsc.frequency.setValueAtTime(220, now);
      swellOsc.frequency.exponentialRampToValueAtTime(1480, now + 0.5);
      swellGain.gain.setValueAtTime(0.01, now);
      swellGain.gain.linearRampToValueAtTime(0.4, now + 0.45);
      swellGain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
      swellOsc.connect(swellGain);
      swellGain.connect(master);
      swellOsc.start(now);
      swellOsc.stop(now + 0.65);

      const chord = [880, 1108.73, 1318.51, 1760];
      chord.forEach((freq) => {
        const osc = this.audioCtx.createOscillator();
        const gain = this.audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.25, now + 0.48);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.0);
        osc.connect(gain);
        gain.connect(master);
        osc.start(now + 0.48);
        osc.stop(now + 1.05);
      });
    }
  }

  synthesizeFireSound(now, master, mode) {
    const noise = this.audioCtx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(0.7);
    const filter = this.audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(mode === 'disappear' ? 800 : 300, now);
    filter.frequency.exponentialRampToValueAtTime(mode === 'disappear' ? 2200 : 1200, now + 0.5);
    filter.Q.value = 3.0;

    const gain = this.audioCtx.createGain();
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    noise.start(now);
  }

  synthesizeIceSound(now, master, mode) {
    const freqs = [2400, 3200, 4800, 6200];
    freqs.forEach((f, i) => {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + i * 0.03);
      gain.gain.setValueAtTime(0.25, now + i * 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4 + i * 0.03);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now + i * 0.03);
      osc.stop(now + 0.5 + i * 0.03);
    });
  }

  synthesizeGlitchSound(now, master, mode) {
    for (let i = 0; i < 4; i++) {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(400 + Math.random() * 1200, now + i * 0.06);
      gain.gain.setValueAtTime(0.18, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.05);
      osc.connect(gain);
      gain.connect(master);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.06);
    }
  }

  synthesizeSmokeSound(now, master, mode) {
    const noise = this.audioCtx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(0.8);
    const filter = this.audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, now);
    filter.frequency.exponentialRampToValueAtTime(150, now + 0.7);

    const gain = this.audioCtx.createGain();
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    noise.start(now);
  }

  synthesizeBlackHoleSound(now, master, mode) {
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(mode === 'disappear' ? 140 : 45, now);
    osc.frequency.exponentialRampToValueAtTime(mode === 'disappear' ? 35 : 160, now + 0.8);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.linearRampToValueAtTime(0.5, now + 0.4);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 0.9);
  }

  synthesizeTeleportSound(now, master, mode) {
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(mode === 'disappear' ? 200 : 1800, now);
    osc.frequency.exponentialRampToValueAtTime(mode === 'disappear' ? 2200 : 250, now + 0.55);

    const filter = this.audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 3500;

    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 0.65);
  }

  synthesizePixelSound(now, master, mode) {
    const arpeggio = mode === 'disappear' ? [800, 600, 400, 200] : [200, 400, 600, 800];
    arpeggio.forEach((f, i) => {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = 'square';
      osc.frequency.value = f;
      const t = now + i * 0.05;
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + 0.07);
    });
  }

  synthesizeGoldenSound(now, master, mode) {
    const chord = [1567.98, 1975.53, 2349.32, 3135.96]; // G6 Pentatonic
    chord.forEach((freq, idx) => {
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const st = now + idx * 0.04;
      gain.gain.setValueAtTime(0.18, st);
      gain.gain.exponentialRampToValueAtTime(0.0001, st + 0.7);
      osc.connect(gain);
      gain.connect(master);
      osc.start(st);
      osc.stop(st + 0.75);
    });
  }

  synthesizeHologramSound(now, master, mode) {
    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.linearRampToValueAtTime(1760, now + 0.3);
    osc.frequency.linearRampToValueAtTime(440, now + 0.6);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 0.7);
  }
}

window.MagicAudioSynthesizer = MagicAudioSynthesizer;
