/**
 * Audio Synthesizer for MichiFocus
 * Generates soft authentic cat meows, relaxing cat purrs, and ambient study sounds
 * completely using Web Audio API (100% self-contained, no external audio files required).
 */

class AudioSynthesizer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGains: Map<string, GainNode> = new Map();
  private ambientNodes: Map<string, { stop: () => void }> = new Map();
  private isMuted: boolean = false;
  private masterVolume: number = 0.8;

  private initContext(): AudioContext {
    if (!this.ctx || this.ctx.state === 'closed') {
      const AudioCtxClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtxClass();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.masterVolume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    return this.ctx;
  }

  public setMasterVolume(val: number) {
    this.masterVolume = Math.max(0, Math.min(1, val));
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setValueAtTime(this.masterVolume, this.ctx.currentTime);
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(muted ? 0 : this.masterVolume, this.ctx.currentTime);
    }
  }

  public getMuted() {
    return this.isMuted;
  }

  /**
   * Generates a soft, charming kitten "mew~" (maullido suave)
   */
  public playSoftMeow(variant: 'soft' | 'chirp' | 'happy' = 'soft') {
    if (this.isMuted) return;
    try {
      const ctx = this.initContext();
      const now = ctx.currentTime;

      // Primary vocal tract oscillator
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const subOsc = ctx.createOscillator();

      // Bandpass filter to shape the cat vowel "m-ee-aa-oo-w"
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.setValueAtTime(3.5, now);

      // Amplitude Envelope
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);

      if (variant === 'chirp') {
        // Playful kitten trill (prr-miau!)
        osc1.type = 'triangle';
        osc2.type = 'sine';
        subOsc.type = 'sine';

        osc1.frequency.setValueAtTime(450, now);
        osc1.frequency.linearRampToValueAtTime(800, now + 0.08);
        osc1.frequency.linearRampToValueAtTime(650, now + 0.22);

        filter.frequency.setValueAtTime(700, now);
        filter.frequency.exponentialRampToValueAtTime(1400, now + 0.08);
        filter.frequency.exponentialRampToValueAtTime(800, now + 0.22);

        gain.gain.exponentialRampToValueAtTime(0.4, now + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

        osc1.connect(filter);
        osc2.connect(filter);
        subOsc.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain!);

        osc1.start(now);
        osc2.start(now);
        subOsc.start(now);
        osc1.stop(now + 0.26);
        osc2.stop(now + 0.26);
        subOsc.stop(now + 0.26);
      } else {
        // Classic tender gentle meow
        osc1.type = 'triangle'; // rich odd harmonics
        osc2.type = 'sine';
        subOsc.type = 'sine';

        // Natural feline vocal glide
        const baseFreq = variant === 'happy' ? 560 : 500;
        const peakFreq = variant === 'happy' ? 880 : 790;
        const endFreq = variant === 'happy' ? 520 : 420;

        osc1.frequency.setValueAtTime(baseFreq, now);
        osc1.frequency.exponentialRampToValueAtTime(peakFreq, now + 0.16);
        osc1.frequency.exponentialRampToValueAtTime(endFreq, now + 0.45);

        osc2.frequency.setValueAtTime(baseFreq * 1.5, now);
        osc2.frequency.exponentialRampToValueAtTime(peakFreq * 1.48, now + 0.16);
        osc2.frequency.exponentialRampToValueAtTime(endFreq * 1.5, now + 0.45);

        // Vocal formant frequency sweep
        filter.frequency.setValueAtTime(850, now);
        filter.frequency.exponentialRampToValueAtTime(1600, now + 0.18);
        filter.frequency.exponentialRampToValueAtTime(700, now + 0.45);

        // Gentle volume curve
        gain.gain.exponentialRampToValueAtTime(0.35, now + 0.08);
        gain.gain.linearRampToValueAtTime(0.28, now + 0.25);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);

        // Gentle vibrato
        const vibrato = ctx.createOscillator();
        const vibratoGain = ctx.createGain();
        vibrato.frequency.setValueAtTime(5.5, now); // 5.5 Hz vibrato
        vibratoGain.gain.setValueAtTime(18, now);
        vibrato.connect(osc1.frequency);
        vibrato.connect(osc2.frequency);
        vibrato.start(now + 0.08);
        vibrato.stop(now + 0.48);

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain!);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.5);
        osc2.stop(now + 0.5);
      }
    } catch (e) {
      console.warn('Audio meow synthesis error', e);
    }
  }

  /**
   * Warm Singing Bowl / Tibetan chime for Pomodoro end
   */
  public playChime(success = true) {
    if (this.isMuted) return;
    try {
      const ctx = this.initContext();
      const now = ctx.currentTime;
      const freqs = success ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];

      freqs.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);

        gain.gain.setValueAtTime(0.0001, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.25 / freqs.length, now + idx * 0.08 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.08 + 2.0);

        osc.connect(gain);
        gain.connect(this.masterGain!);

        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 2.1);
      });
    } catch (e) {
      console.warn('Audio chime error', e);
    }
  }

  /**
   * Ambient sound generators: Cat Purr, Rain, Café, Crickets, Fire, Breeze
   */
  public toggleAmbientSound(id: string, active: boolean, volume = 0.5) {
    const ctx = this.initContext();

    if (!active) {
      const existing = this.ambientNodes.get(id);
      if (existing) {
        existing.stop();
        this.ambientNodes.delete(id);
      }
      return;
    }

    // Stop previous if running
    if (this.ambientNodes.has(id)) {
      this.ambientNodes.get(id)!.stop();
      this.ambientNodes.delete(id);
    }

    const soundGain = ctx.createGain();
    soundGain.gain.setValueAtTime(this.isMuted ? 0 : volume * 0.45, ctx.currentTime);
    soundGain.connect(this.masterGain!);
    this.ambientGains.set(id, soundGain);

    let stopper: () => void = () => {};

    if (id === 'purr') {
      stopper = this.createCatPurrNode(ctx, soundGain);
    } else if (id === 'rain') {
      stopper = this.createRainNode(ctx, soundGain);
    } else if (id === 'cafe') {
      stopper = this.createCafeNode(ctx, soundGain);
    } else if (id === 'night') {
      stopper = this.createNightCricketsNode(ctx, soundGain);
    } else if (id === 'fire') {
      stopper = this.createFireplaceNode(ctx, soundGain);
    } else if (id === 'breeze') {
      stopper = this.createBreezeNode(ctx, soundGain);
    }

    this.ambientNodes.set(id, { stop: stopper });
  }

  public updateAmbientVolume(id: string, volume: number) {
    const gainNode = this.ambientGains.get(id);
    if (gainNode && this.ctx && !this.isMuted) {
      gainNode.gain.setValueAtTime(volume * 0.45, this.ctx.currentTime);
    }
  }

  /**
   * Deep Soothing Cat Purr (Ronroneo)
   * Real cats purr at ~24Hz with resonant chest harmonics at 50-80Hz
   */
  private createCatPurrNode(ctx: AudioContext, dest: AudioNode): () => void {
    // Generate gentle brown noise buffer
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 3.5;
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    // Resonant lowpass filter to mimic cat body resonance
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(95, ctx.currentTime);
    filter.Q.setValueAtTime(4.0, ctx.currentTime);

    // Motor oscillator at 25 Hz (cat laryngeal flutter)
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(24, ctx.currentTime);

    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(0.65, ctx.currentTime);

    // Harmonic warm chest tone
    const harmonicOsc = ctx.createOscillator();
    harmonicOsc.type = 'triangle';
    harmonicOsc.frequency.setValueAtTime(48, ctx.currentTime);

    const harmonicGain = ctx.createGain();
    harmonicGain.gain.setValueAtTime(0.2, ctx.currentTime);

    // Modulation gain for purr pulse
    const modGain = ctx.createGain();
    lfo.connect(modGain.gain);

    noiseSource.connect(filter);
    filter.connect(modGain);
    harmonicOsc.connect(harmonicGain);
    harmonicGain.connect(modGain);
    modGain.connect(dest);

    noiseSource.start();
    lfo.start();
    harmonicOsc.start();

    return () => {
      try {
        noiseSource.stop();
        lfo.stop();
        harmonicOsc.stop();
      } catch {
        // ignore
      }
    };
  }

  /**
   * Soft Rain ambient (Lluvia suave)
   */
  private createRainNode(ctx: AudioContext, dest: AudioNode): () => void {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      data[i] = (b0 + b1 + b2) * 0.15;
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(800, ctx.currentTime);

    source.connect(filter);
    filter.connect(dest);
    source.start();

    return () => {
      try { source.stop(); } catch {}
    };
  }

  /**
   * Lo-Fi Café Murmur
   */
  private createCafeNode(ctx: AudioContext, dest: AudioNode): () => void {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.12;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(400, ctx.currentTime);
    filter.Q.setValueAtTime(1.2, ctx.currentTime);

    source.connect(filter);
    filter.connect(dest);
    source.start();

    return () => {
      try { source.stop(); } catch {}
    };
  }

  /**
   * Night Crickets (Noche estrellada)
   */
  private createNightCricketsNode(ctx: AudioContext, dest: AudioNode): () => void {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(4400, ctx.currentTime);

    const lfo = ctx.createOscillator();
    lfo.type = 'square';
    lfo.frequency.setValueAtTime(8, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.04, ctx.currentTime);

    lfo.connect(gain.gain);
    osc.connect(gain);
    gain.connect(dest);

    osc.start();
    lfo.start();

    return () => {
      try {
        osc.stop();
        lfo.stop();
      } catch {}
    };
  }

  /**
   * Fireplace Crackle (Chimenea acogedora)
   */
  private createFireplaceNode(ctx: AudioContext, dest: AudioNode): () => void {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      // low rumble with intermittent crackle spikes
      const r = Math.random();
      if (r > 0.996) {
        data[i] = (Math.random() * 2 - 1) * 0.7; // crackle pop
      } else {
        data[i] = (Math.random() * 2 - 1) * 0.05;
      }
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, ctx.currentTime);

    source.connect(filter);
    filter.connect(dest);
    source.start();

    return () => {
      try { source.stop(); } catch {}
    };
  }

  /**
   * Garden Breeze (Brisa campestre)
   */
  private createBreezeNode(ctx: AudioContext, dest: AudioNode): () => void {
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.1;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(320, ctx.currentTime);
    filter.Q.setValueAtTime(0.8, ctx.currentTime);

    // LFO to slowly sweep the wind frequency
    const sweep = ctx.createOscillator();
    sweep.type = 'sine';
    sweep.frequency.setValueAtTime(0.15, ctx.currentTime);

    const sweepGain = ctx.createGain();
    sweepGain.gain.setValueAtTime(150, ctx.currentTime);
    sweep.connect(sweepGain);
    sweepGain.connect(filter.frequency);

    source.connect(filter);
    filter.connect(dest);

    source.start();
    sweep.start();

    return () => {
      try {
        source.stop();
        sweep.stop();
      } catch {}
    };
  }
}

export const audioService = new AudioSynthesizer();
