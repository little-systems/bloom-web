/**
 * Opt-in Web Audio API keynote ambient score & psychoacoustic tactile foley.
 * Never auto-plays; unlocks cleanly on user gesture, and guards navigator.vibrate
 * behind explicit user activation.
 */
class KeynoteAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private fftData: Uint8Array<ArrayBuffer> | null = null;
  private padOscs: OscillatorNode[] = [];
  private soundEnabled = false;
  private musicPlaying = false;
  private musicVolume = 0.72;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.55;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 64;
      this.analyser.smoothingTimeConstant = 0.78;
      this.fftData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

      this.musicGain.connect(this.analyser);
      this.analyser.connect(this.masterGain);
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlockAndEnable(startBed = false) {
    this.soundEnabled = true;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (startBed) this.setMusicPlaying(true);
  }

  public get enabled(): boolean {
    return this.soundEnabled;
  }

  /** Flip the opt-in ambient score and return the new state. */
  public toggle(): boolean {
    this.setSoundEnabled(!this.soundEnabled);
    return this.soundEnabled;
  }

  public setSoundEnabled(enabled: boolean) {
    this.soundEnabled = enabled;
    if (enabled) {
      this.ensureContext();
      if (this.musicPlaying) this.updateMusicGain();
    } else if (this.musicGain && this.ctx) {
      this.musicGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.08);
    }
  }

  public setMusicPlaying(playing: boolean) {
    this.musicPlaying = playing;
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (playing && this.padOscs.length === 0) {
      // Warm monochrome minimalist ambient fifth/ninth chord
      const freqs = [130.81, 196.0, 246.94, 293.66];
      const filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 520;
      filter.connect(this.musicGain!);

      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = i % 2 === 0 ? "sine" : "triangle";
        osc.frequency.value = f;
        g.gain.value = i === 0 ? 0.14 : 0.06;
        osc.connect(g);
        g.connect(filter);
        osc.start();
        this.padOscs.push(osc);
      });
    }
    this.updateMusicGain();
  }

  public setMusicVolume(v: number) {
    this.musicVolume = Math.max(0, Math.min(1, v));
    this.updateMusicGain();
  }

  private updateMusicGain() {
    if (!this.ctx || !this.musicGain) return;
    const target = this.soundEnabled && this.musicPlaying ? this.musicVolume * 0.24 : 0;
    this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.12);
  }

  public sampleBands(isPlaying: boolean, timeSec: number): number[] {
    if (this.soundEnabled && isPlaying && this.analyser && this.fftData) {
      this.analyser.getByteFrequencyData(this.fftData);
      return [0, 2, 4, 7, 10].map((idx, i) => {
        const raw = (this.fftData![idx] ?? 0) / 255;
        const pulse = 0.22 + 0.26 * Math.abs(Math.sin(timeSec * (2.6 + i * 0.55) + i * 1.1));
        return Math.min(1, Math.max(0.18, raw * 0.9 + pulse));
      });
    }
    if (!isPlaying) return [0.16, 0.16, 0.16, 0.16, 0.16];
    return [0, 1, 2, 3, 4].map((i) => {
      const a = Math.sin(timeSec * (3.2 + i * 0.65) + i * 1.3);
      const b = Math.cos(timeSec * (5.1 - i * 0.4) + i * 0.7);
      return Math.min(0.98, Math.max(0.18, 0.48 + 0.28 * a + 0.18 * b));
    });
  }

  public vibrate(ms = 8) {
    if (!this.soundEnabled) return;
    const activation = (navigator as unknown as { userActivation?: { hasBeenActive?: boolean } })
      .userActivation;
    if (activation && !activation.hasBeenActive) return;
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(ms);
      } catch {
        // ignore unsupported
      }
    }
  }

  public playTap(freq = 96, gainLevel = 0.14) {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.48, now + 0.022);
    gain.gain.setValueAtTime(gainLevel, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.026);
    this.vibrate(6);
  }

  public playChime(bright = false) {
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const notes = bright ? [523.25, 659.25] : [392.0, 493.88];
    notes.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now + idx * 0.045);
      g.gain.setValueAtTime(0.0001, now + idx * 0.045);
      g.gain.linearRampToValueAtTime(0.09, now + idx * 0.045 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.045 + 0.24);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + idx * 0.045);
      osc.stop(now + idx * 0.045 + 0.26);
    });
  }
}

export const keynoteAudio = new KeynoteAudioEngine();
