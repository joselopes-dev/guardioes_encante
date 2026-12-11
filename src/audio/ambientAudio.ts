import { GameSettings } from '../types/game';

/**
 * 100% procedural Web Audio API soundscape, positional creature SFX & dynamic chase music.
 * Zero external audio files so there are never 404 or CORS failures.
 */
class AmazonAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private chaseGain: GainNode | null = null;
  private chaseDroneOsc: OscillatorNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private windLfo: OscillatorNode | null = null;
  private isAmbientRunning = false;
  private wildlifeSuppressed = false;
  private wildlifeTimerId: number | null = null;
  private chasePulseTimerId: number | null = null;
  private currentChaseIntensity = 0;
  private settings: GameSettings | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();
      this.chaseGain = this.ctx.createGain();
      this.chaseGain.gain.value = 0;
      this.ambientGain.connect(this.masterGain);
      this.chaseGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applySettings();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public updateSettings(settings: GameSettings): void {
    this.settings = settings;
    this.applySettings();
  }

  public setWildlifeSuppressed(suppressed: boolean): void {
    this.wildlifeSuppressed = suppressed;
  }

  public setChaseIntensity(intensity: number): void {
    const clamped = Math.max(0, Math.min(1, intensity));
    this.currentChaseIntensity = clamped;
    if (!this.ctx || !this.chaseGain) return;
    const now = this.ctx.currentTime;
    this.chaseGain.gain.setTargetAtTime(clamped * 0.35, now, 0.25);
  }

  private applySettings(): void {
    if (!this.ctx || !this.masterGain || !this.ambientGain || !this.settings) {
      return;
    }
    const now = this.ctx.currentTime;
    const targetMaster = this.settings.muted ? 0 : this.settings.masterVolume;
    this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.08);
    this.ambientGain.gain.setTargetAtTime(
      this.settings.ambientVolume * 0.55,
      now,
      0.12
    );
    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(
        this.settings.rainEnabled ? 0.34 : 0.0,
        now,
        0.35
      );
    }
  }

  public startAmbient(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.ambientGain || !this.chaseGain || this.isAmbientRunning) {
      return;
    }

    // Pink/brown noise buffer for rainforest rain & canopy wind
    const sampleRate = ctx.sampleRate;
    const length = sampleRate * 3;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      data[i] = (b0 + b1 + b2 + white * 0.1848) * 0.08;
    }

    const rainSource = ctx.createBufferSource();
    rainSource.buffer = buffer;
    rainSource.loop = true;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1350;
    rainFilter.Q.value = 0.65;

    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = this.settings?.rainEnabled ?? true ? 0.34 : 0;

    rainSource.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.ambientGain);
    rainSource.start();
    this.rainSource = rainSource;

    const windSource = ctx.createBufferSource();
    windSource.buffer = buffer;
    windSource.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 320;

    const windLfo = ctx.createOscillator();
    windLfo.frequency.value = 0.11;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 110;
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);
    windLfo.start();
    this.windLfo = windLfo;

    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.42;

    windSource.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(this.ambientGain);
    windSource.start();
    this.windSource = windSource;

    // Dynamic tense bass drone for chase intensity
    const drone = ctx.createOscillator();
    drone.type = 'sawtooth';
    drone.frequency.value = 55;
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.value = 140;
    drone.connect(droneFilter);
    droneFilter.connect(this.chaseGain);
    drone.start();
    this.chaseDroneOsc = drone;

    this.isAmbientRunning = true;
    this.applySettings();

    // Wildlife birds/frogs loop (silenced automatically during encounter tension)
    const scheduleWildlife = () => {
      if (!this.isAmbientRunning) return;
      if (!this.wildlifeSuppressed) {
        this.playNocturnalChirp();
      }
      const nextMs = 4500 + Math.random() * 7500;
      this.wildlifeTimerId = window.setTimeout(scheduleWildlife, nextMs);
    };
    this.wildlifeTimerId = window.setTimeout(scheduleWildlife, 2400);

    // Dynamic chase rhythmic percussion pulse
    const scheduleChasePulse = () => {
      if (!this.isAmbientRunning) return;
      if (this.currentChaseIntensity > 0.15 && !this.settings?.muted) {
        this.playChaseDrumBeat(this.currentChaseIntensity);
      }
      const intervalMs = this.currentChaseIntensity > 0.65 ? 420 : 620;
      this.chasePulseTimerId = window.setTimeout(scheduleChasePulse, intervalMs);
    };
    this.chasePulseTimerId = window.setTimeout(scheduleChasePulse, 600);
  }

  public stopAmbient(): void {
    this.isAmbientRunning = false;
    if (this.wildlifeTimerId !== null) {
      window.clearTimeout(this.wildlifeTimerId);
      this.wildlifeTimerId = null;
    }
    if (this.chasePulseTimerId !== null) {
      window.clearTimeout(this.chasePulseTimerId);
      this.chasePulseTimerId = null;
    }
    [this.chaseDroneOsc, this.rainSource, this.windSource, this.windLfo].forEach((node) => {
      if (node) {
        try {
          node.stop();
          node.disconnect();
        } catch {
          // ignore
        }
      }
    });
    this.chaseDroneOsc = null;
    this.rainSource = null;
    this.windSource = null;
    this.windLfo = null;
  }

  private connectWithPan(node: AudioNode, pan: number, dest: AudioNode): void {
    const ctx = this.ctx;
    if (!ctx) return;
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      node.connect(panner);
      panner.connect(dest);
    } else {
      node.connect(dest);
    }
  }

  private playChaseDrumBeat(intensity: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(105, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.18);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.14 * intensity, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.26);
  }

  private playNocturnalChirp(): void {
    const ctx = this.ctx;
    if (!ctx || !this.ambientGain || ctx.state !== 'running') return;
    if (this.settings?.muted) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const isBird = Math.random() > 0.45;
    osc.type = isBird ? 'sine' : 'triangle';
    const baseFreq = isBird ? 980 + Math.random() * 480 : 340 + Math.random() * 140;

    osc.frequency.setValueAtTime(baseFreq, now);
    if (isBird) {
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.24, now + 0.14);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.92, now + 0.34);
    } else {
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.78, now + 0.11);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(isBird ? 0.045 : 0.035, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + (isBird ? 0.42 : 0.16));

    osc.connect(gain);
    gain.connect(this.ambientGain);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  public playUiClick(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.settings?.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.065);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playFootstep(isWet = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.settings?.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const startF = isWet ? 150 + Math.random() * 35 : 95 + Math.random() * 25;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.09);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playMapinguariStep(pan = 0, distance = 12): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.settings?.muted) return;
    const atten = Math.max(0.08, 1 - distance / 28);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(72, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.22);
    gain.gain.setValueAtTime(0.24 * atten, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(gain);
    this.connectWithPan(gain, pan, this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playMapinguariBreathing(pan = 0, distance = 14): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.settings?.muted) return;
    const atten = Math.max(0.1, 1 - distance / 26);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(52, now);
    osc.frequency.linearRampToValueAtTime(44, now + 0.7);
    filter.type = 'bandpass';
    filter.frequency.value = 160;
    filter.Q.value = 2.0;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.11 * atten, now + 0.25);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);

    osc.connect(filter);
    filter.connect(gain);
    this.connectWithPan(gain, pan, this.masterGain);
    osc.start(now);
    osc.stop(now + 0.85);
  }

  public playBranchSnap(pan = 0, distance = 15): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.settings?.muted) return;
    const atten = Math.max(0.12, 1 - distance / 26);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.08);
    gain.gain.setValueAtTime(0.12 * atten, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    osc.connect(gain);
    this.connectWithPan(gain, pan, this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playMapinguariGrowl(pan = 0, distance = 10): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.settings?.muted) return;
    const atten = Math.max(0.15, 1 - distance / 30);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const sub = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    sub.type = 'sine';
    osc.frequency.setValueAtTime(84, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 1.15);
    sub.frequency.setValueAtTime(54, now);
    sub.frequency.exponentialRampToValueAtTime(30, now + 1.15);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 240;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.24 * atten, now + 0.16);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.3);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    this.connectWithPan(gain, pan, this.masterGain);
    osc.start(now);
    sub.start(now);
    osc.stop(now + 1.35);
    sub.stop(now + 1.35);
  }

  public playBowShot(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.settings?.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(125, now + 0.14);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playArrowImpact(kind: 'wood' | 'metal' | 'hive' | 'flesh'): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.settings?.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    if (kind === 'metal') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(760, now + 0.4);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    } else if (kind === 'hive') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(310, now + 0.3);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.1);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    }
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  public playDodge(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.settings?.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.15);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playRitualSound(kind: 'smoke' | 'barrier' | 'vision'): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.settings?.muted) return;
    const now = ctx.currentTime;
    const freqs =
      kind === 'barrier'
        ? [293.66, 440, 587.33]
        : kind === 'vision'
        ? [523.25, 659.25, 783.99]
        : [220, 329.63];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.06);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.09, now + idx * 0.06 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.06 + 0.65);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.7);
    });
  }

  public playInteract(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.settings?.muted) return;
    const now = ctx.currentTime;
    const notes = [330, 440, 554.37];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.055);
      gain.gain.setValueAtTime(0.0001, now + idx * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.08, now + idx * 0.055 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 0.35);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.38);
    });
  }

  public playHeal(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.settings?.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(392, now);
    osc.frequency.exponentialRampToValueAtTime(587.33, now + 0.35);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.48);
  }

  public playPaddleSplash(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.settings?.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190 + Math.random() * 45, now);
    osc.frequency.exponentialRampToValueAtTime(68, now + 0.18);
    filter.type = 'bandpass';
    filter.frequency.value = 340;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  public playRiverWhisper(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.settings?.muted) return;
    const now = ctx.currentTime;
    [293.66, 349.23, 440].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      osc.frequency.linearRampToValueAtTime(freq * 1.03, now + i * 0.14 + 0.9);
      gain.gain.setValueAtTime(0.0001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.045, now + i * 0.14 + 0.22);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 1.15);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 1.2);
    });
  }

  public playCobraRumble(pan = 0, distance = 12): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.settings?.muted) return;
    const atten = Math.max(0.12, 1 - distance / 28);
    const now = ctx.currentTime;
    const sub = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(64, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.95);
    filter.type = 'lowpass';
    filter.frequency.value = 175;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.22 * atten, now + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.05);
    sub.connect(filter);
    filter.connect(gain);
    this.connectWithPan(gain, pan, this.masterGain);
    sub.start(now);
    sub.stop(now + 1.1);
  }

  public playGuardWhistle(pan = 0, distance = 12): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.settings?.muted) return;
    const atten = Math.max(0.15, 1 - distance / 24);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1450, now);
    osc.frequency.exponentialRampToValueAtTime(1920, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(1280, now + 0.24);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.08 * atten, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
    osc.connect(gain);
    this.connectWithPan(gain, pan, this.masterGain);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playRescueBell(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.settings?.muted) return;
    const now = ctx.currentTime;
    [392, 493.88, 587.33, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.0001, now + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.085, now + i * 0.07 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.07 + 0.55);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.6);
    });
  }
}

export const audioEngine = new AmazonAudioEngine();
