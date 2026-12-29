export type BgmMode = 'off' | 'elegy' | 'boss_phase2';

// Helper: MIDI note number -> Hz
function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 8-bar D-minor harmonic progression (8 eighth-note steps per bar = 64 steps total)
// Elegy: Dm -> Dm/C -> Bbmaj7 -> A7 -> Gm9 -> Dm/F -> Gm -> A7
const ELEGY_CHORDS: Array<{ bass: number; pad: number[]; arp: number[] }> = [
  { bass: 38, pad: [50, 57, 65], arp: [50, 57, 62, 65] }, // Dm
  { bass: 36, pad: [48, 57, 65], arp: [48, 55, 62, 65] }, // Dm/C
  { bass: 34, pad: [46, 53, 62], arp: [46, 53, 57, 62] }, // Bbmaj7
  { bass: 33, pad: [45, 52, 61], arp: [45, 52, 57, 61] }, // A7
  { bass: 31, pad: [43, 50, 58], arp: [43, 50, 55, 58] }, // Gm
  { bass: 29, pad: [41, 50, 57], arp: [41, 48, 53, 57] }, // Dm/F
  { bass: 31, pad: [43, 50, 58], arp: [43, 50, 58, 62] }, // Gm9
  { bass: 33, pad: [45, 52, 61], arp: [45, 52, 61, 64] }, // A7
];

// Haunting, sparse D-minor melancholic melody (step index 0..63 -> [midi, durationSteps])
const ELEGY_MELODY: Record<number, [number, number]> = {
  0: [69, 4], // A4
  4: [65, 2], // F4
  6: [64, 2], // E4
  8: [62, 5], // D4
  14: [60, 2], // C4
  16: [62, 4], // D4
  20: [65, 2], // F4
  22: [64, 2], // E4
  24: [61, 6], // C#4
  30: [57, 2], // A3
  32: [67, 4], // G4
  36: [65, 2], // F4
  38: [64, 2], // E4
  40: [65, 4], // F4
  44: [62, 4], // D4
  48: [67, 3], // G4
  51: [65, 1], // F4
  52: [64, 4], // E4
  56: [61, 4], // C#4
  60: [64, 2], // E4
  62: [62, 2], // D4
};

// Boss Phase 2: Same tragic D-minor DNA, elevated into sorrowful-yet-heroic variation (96 BPM)
// Progression: Dm -> Bb -> C -> Dm -> Gm -> Bb -> A7sus4 -> A7
const PHASE2_CHORDS: Array<{ bass: number; ostinato: number[]; pad: number[] }> = [
  { bass: 38, ostinato: [38, 38, 45, 38, 41, 38, 45, 38], pad: [50, 57, 62] }, // Dm
  { bass: 34, ostinato: [34, 34, 41, 34, 38, 34, 41, 34], pad: [46, 53, 62] }, // Bb
  { bass: 36, ostinato: [36, 36, 43, 36, 40, 36, 43, 36], pad: [48, 55, 64] }, // C
  { bass: 38, ostinato: [38, 38, 45, 38, 41, 45, 48, 45], pad: [50, 57, 65] }, // Dm
  { bass: 31, ostinato: [31, 31, 38, 31, 34, 31, 38, 31], pad: [43, 50, 58] }, // Gm
  { bass: 34, ostinato: [34, 34, 41, 34, 38, 34, 41, 38], pad: [46, 53, 62] }, // Bb
  { bass: 33, ostinato: [33, 33, 40, 33, 38, 33, 40, 38], pad: [45, 52, 62] }, // A7sus4
  { bass: 33, ostinato: [33, 33, 40, 37, 40, 45, 43, 40], pad: [45, 52, 61] }, // A7
];

// Soaring bittersweet-yet-fiery lead variation (octave up with heroic upward leaps)
const PHASE2_LEAD: Record<number, [number, number]> = {
  0: [74, 3], // D5
  3: [77, 1], // F5
  4: [76, 2], // E5
  6: [74, 2], // D5
  8: [70, 3], // Bb4
  11: [74, 1], // D5
  12: [72, 2], // C5
  14: [69, 2], // A4
  16: [72, 3], // C5
  19: [74, 1], // D5
  20: [76, 2], // E5
  22: [79, 2], // G5
  24: [77, 4], // F5
  28: [74, 2], // D5
  30: [72, 2], // C5
  32: [70, 3], // Bb4
  35: [72, 1], // C5
  36: [74, 2], // D5
  38: [77, 2], // F5
  40: [74, 3], // D5
  43: [70, 1], // Bb4
  44: [69, 4], // A4
  48: [74, 3], // D5
  51: [72, 1], // C5
  52: [69, 2], // A4
  54: [72, 2], // C5
  56: [73, 4], // C#5
  60: [76, 2], // E5
  62: [73, 2], // C#5
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  // Procedural BGM bus & scheduler state
  private bgmMasterGain: GainNode | null = null;
  private bgmDelayInput: GainNode | null = null;
  private bgmMode: BgmMode = 'off';
  private bgmTimerId: number | null = null;
  private nextNoteTime = 0;
  private currentStep = 0;

  private ensureContext(allowWhenMuted = false): AudioContext | null {
    if (this.muted && !allowWhenMuted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private ensureBgmBus(ctx: AudioContext): { master: GainNode; reverbIn: GainNode } {
    if (!this.bgmMasterGain || !this.bgmDelayInput) {
      const master = ctx.createGain();
      master.gain.setValueAtTime(this.muted ? 0.0001 : 0.28, ctx.currentTime);
      master.connect(ctx.destination);

      // Cathedral echo bus: dark low-passed delay feedback loop
      const delayIn = ctx.createGain();
      delayIn.gain.setValueAtTime(0.42, ctx.currentTime);

      const delay = ctx.createDelay(1.0);
      delay.delayTime.setValueAtTime(0.42, ctx.currentTime);

      const damp = ctx.createBiquadFilter();
      damp.type = 'lowpass';
      damp.frequency.setValueAtTime(1250, ctx.currentTime);

      const feedback = ctx.createGain();
      feedback.gain.setValueAtTime(0.32, ctx.currentTime);

      delayIn.connect(delay);
      delay.connect(damp);
      damp.connect(feedback);
      feedback.connect(delay);
      damp.connect(master);

      this.bgmMasterGain = master;
      this.bgmDelayInput = delayIn;
    }
    return { master: this.bgmMasterGain, reverbIn: this.bgmDelayInput };
  }

  public unlockAudio(): void {
    const ctx = this.ensureContext(true);
    if (!ctx) return;
    if (this.bgmMode !== 'off' && this.bgmTimerId === null) {
      this.startBgmScheduler(ctx);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.bgmMasterGain) {
      const now = this.ctx.currentTime;
      this.bgmMasterGain.gain.cancelScheduledValues(now);
      this.bgmMasterGain.gain.setValueAtTime(
        Math.max(0.0001, this.bgmMasterGain.gain.value),
        now
      );
      this.bgmMasterGain.gain.exponentialRampToValueAtTime(
        muted ? 0.0001 : 0.28,
        now + 0.22
      );
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public getBgmMode(): BgmMode {
    return this.bgmMode;
  }

  public setBgmMode(mode: BgmMode): void {
    if (this.bgmMode === mode) return;
    this.bgmMode = mode;
    if (typeof window === 'undefined') return;

    if (mode === 'off') {
      this.stopBgmScheduler();
      return;
    }

    // If AudioContext already exists and is running, smoothly transition right away;
    // otherwise wait for unlockAudio() on first user gesture.
    if (this.ctx && this.ctx.state === 'running') {
      const { master } = this.ensureBgmBus(this.ctx);
      const now = this.ctx.currentTime;
      if (!this.muted) {
        master.gain.cancelScheduledValues(now);
        master.gain.setValueAtTime(Math.max(0.0001, master.gain.value), now);
        master.gain.linearRampToValueAtTime(0.05, now + 0.25);
        master.gain.linearRampToValueAtTime(0.28, now + 0.85);
      }
      this.currentStep = 0;
      this.nextNoteTime = now + 0.12;
      if (this.bgmTimerId === null) {
        this.startBgmScheduler(this.ctx);
      }
    }
  }

  private stopBgmScheduler(): void {
    if (this.bgmTimerId !== null && typeof window !== 'undefined') {
      window.clearInterval(this.bgmTimerId);
      this.bgmTimerId = null;
    }
  }

  private startBgmScheduler(ctx: AudioContext): void {
    this.stopBgmScheduler();
    this.ensureBgmBus(ctx);
    this.nextNoteTime = ctx.currentTime + 0.08;
    this.currentStep = 0;

    this.bgmTimerId = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.bgmMode === 'off') return;
      const scheduleAhead = 0.24;
      while (this.nextNoteTime < this.ctx.currentTime + scheduleAhead) {
        this.scheduleBgmStep(this.ctx, this.currentStep, this.nextNoteTime);
        const stepDuration = this.bgmMode === 'boss_phase2' ? 60 / 96 / 2 : 60 / 62 / 2;
        this.nextNoteTime += stepDuration;
        this.currentStep = (this.currentStep + 1) % 64;
      }
    }, 90);
  }

  private scheduleBgmStep(ctx: AudioContext, step: number, time: number): void {
    const { master, reverbIn } = this.ensureBgmBus(ctx);
    const barIdx = Math.floor(step / 8);
    const beatInBar = step % 8;

    if (this.bgmMode === 'elegy') {
      const stepDur = 60 / 62 / 2;
      const chord = ELEGY_CHORDS[barIdx];

      // 1. Sustained warm low cello/string pad at start of each bar
      if (beatInBar === 0) {
        this.playBgmStringPad(ctx, midiToFreq(chord.bass), stepDur * 8.2, 0.14, 340, time, master);
        for (const n of chord.pad) {
          this.playBgmStringPad(ctx, midiToFreq(n), stepDur * 8.0, 0.055, 520, time, master);
        }
      }

      // 2. Sparse cold harp arpeggio on gentle eighth-note pulses
      if (beatInBar === 0 || beatInBar === 2 || beatInBar === 4 || beatInBar === 6) {
        const arpNote = chord.arp[(beatInBar / 2) % chord.arp.length];
        this.playBgmHarp(ctx, midiToFreq(arpNote), stepDur * 3.5, 0.052, time, master, reverbIn);
      }

      // 3. Lonely melancholic piano/celesta lead melody
      const mel = ELEGY_MELODY[step];
      if (mel) {
        const [midi, lenSteps] = mel;
        this.playBgmPiano(
          ctx,
          midiToFreq(midi),
          stepDur * Math.max(2.6, lenSteps * 1.15),
          0.115,
          time,
          master,
          reverbIn
        );
      }
    } else if (this.bgmMode === 'boss_phase2') {
      const stepDur = 60 / 96 / 2;
      const chord = PHASE2_CHORDS[barIdx];

      // 1. Tragic high string pad holding the sorrowful harmonic center
      if (beatInBar === 0) {
        for (const n of chord.pad) {
          this.playBgmStringPad(ctx, midiToFreq(n), stepDur * 8.1, 0.055, 760, time, master);
        }
      }

      // 2. Driving staccato low cello ostinato (adds noble tension & momentum)
      const ostNote = chord.ostinato[beatInBar];
      const accent = beatInBar === 0 || beatInBar === 4 ? 1.25 : 0.85;
      this.playBgmOstinato(
        ctx,
        midiToFreq(ostNote),
        stepDur * 0.85,
        0.11 * accent,
        time,
        master
      );

      // 3. Heartbeat war timpani (solemn yet fiery pulse)
      if (beatInBar === 0) {
        this.playBgmTimpani(ctx, midiToFreq(chord.bass), 0.22, time, master);
      } else if (beatInBar === 4) {
        this.playBgmTimpani(ctx, midiToFreq(chord.bass), 0.14, time, master);
      } else if ((barIdx === 3 || barIdx === 7) && (beatInBar === 6 || beatInBar === 7)) {
        this.playBgmTimpani(ctx, midiToFreq(chord.bass) * 1.12, 0.13, time, master);
      }

      // 4. Shimmering cold harp accent on bar starts & half-bar
      if (beatInBar === 0 || beatInBar === 4) {
        const harpMidi = chord.pad[beatInBar === 0 ? 2 : 1] + 12;
        this.playBgmHarp(ctx, midiToFreq(harpMidi), stepDur * 3.0, 0.05, time, master, reverbIn);
      }

      // 5. Soaring bittersweet-yet-heroic bowed solo violin / horn variation lead
      const lead = PHASE2_LEAD[step];
      if (lead) {
        const [midi, lenSteps] = lead;
        this.playBgmHeroicLead(
          ctx,
          midiToFreq(midi),
          stepDur * (lenSteps + 0.35),
          0.1,
          time,
          master,
          reverbIn
        );
      }
    }
  }

  private playBgmStringPad(
    ctx: AudioContext,
    freq: number,
    duration: number,
    peakGain: number,
    cutoff: number,
    time: number,
    dest: AudioNode
  ): void {
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.003, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, time);

    const attack = Math.min(0.65, duration * 0.25);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + attack);
    gain.gain.setValueAtTime(peakGain * 0.85, time + duration * 0.72);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + duration + 0.05);
    osc2.stop(time + duration + 0.05);
  }

  private playBgmPiano(
    ctx: AudioContext,
    freq: number,
    duration: number,
    peakGain: number,
    time: number,
    dest: AudioNode,
    reverbIn: AudioNode
  ): void {
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const overGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, time);
    overGain.gain.setValueAtTime(0.18, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800, time);
    filter.frequency.exponentialRampToValueAtTime(520, time + duration);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    overtone.connect(overGain);
    overGain.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    gain.connect(reverbIn);

    osc.start(time);
    overtone.start(time);
    osc.stop(time + duration + 0.05);
    overtone.stop(time + duration + 0.05);
  }

  private playBgmHarp(
    ctx: AudioContext,
    freq: number,
    duration: number,
    peakGain: number,
    time: number,
    dest: AudioNode,
    reverbIn: AudioNode
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(gain);
    gain.connect(dest);
    gain.connect(reverbIn);
    osc.start(time);
    osc.stop(time + duration + 0.04);
  }

  private playBgmOstinato(
    ctx: AudioContext,
    freq: number,
    duration: number,
    peakGain: number,
    time: number,
    dest: AudioNode
  ): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(720, time);
    filter.frequency.exponentialRampToValueAtTime(240, time + duration);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + duration + 0.03);
  }

  private playBgmTimpani(
    ctx: AudioContext,
    baseFreq: number,
    peakGain: number,
    time: number,
    dest: AudioNode
  ): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const startHz = Math.max(68, Math.min(115, baseFreq * 1.45));
    osc.frequency.setValueAtTime(startHz, time);
    osc.frequency.exponentialRampToValueAtTime(Math.max(42, startHz * 0.56), time + 0.24);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.34);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + 0.36);
  }

  private playBgmHeroicLead(
    ctx: AudioContext,
    freq: number,
    duration: number,
    peakGain: number,
    time: number,
    dest: AudioNode,
    reverbIn: AudioNode
  ): void {
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    // Expressive bowed violin vibrato
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(5.2, time);
    lfoGain.gain.setValueAtTime(freq * 0.006, time);
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    filter.type = 'lowpass';
    filter.Q.setValueAtTime(1.8, time);
    filter.frequency.setValueAtTime(980, time);
    filter.frequency.linearRampToValueAtTime(1650, time + Math.min(0.28, duration * 0.4));
    filter.frequency.exponentialRampToValueAtTime(780, time + duration);

    const attack = Math.min(0.14, duration * 0.22);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(peakGain, time + attack);
    gain.gain.setValueAtTime(peakGain * 0.82, time + duration * 0.72);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    gain.connect(reverbIn);

    osc.start(time);
    lfo.start(time);
    osc.stop(time + duration + 0.06);
    lfo.stop(time + duration + 0.06);
  }

  // =========================================================================
  // COMBAT SOUND EFFECTS (SFX)
  // =========================================================================

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType,
    gainPeak: number,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, filterFreq: number, gainPeak: number, delay = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleCount * 0.35));
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(1.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainPeak, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  public cardSnap(): void {
    this.playTone(420, 260, 0.06, 'triangle', 0.08);
  }

  public moveDash(): void {
    this.playNoise(0.12, 900, 0.09);
  }

  public swordSlash(): void {
    this.playNoise(0.14, 1800, 0.14);
    this.playTone(540, 180, 0.12, 'sawtooth', 0.08);
  }

  public heavyHit(): void {
    this.playTone(150, 42, 0.24, 'sawtooth', 0.2);
    this.playNoise(0.18, 420, 0.18);
  }

  public parryClang(): void {
    this.playTone(1320, 980, 0.32, 'triangle', 0.18);
    this.playTone(2180, 1740, 0.25, 'sine', 0.12, 0.01);
    this.playNoise(0.08, 3200, 0.15);
  }

  public staggerBreak(): void {
    this.playTone(240, 55, 0.42, 'sawtooth', 0.22);
    this.playTone(620, 140, 0.35, 'square', 0.12, 0.03);
    this.playNoise(0.28, 700, 0.2);
  }

  public thunderBolt(): void {
    this.playNoise(0.32, 1200, 0.22);
    this.playTone(320, 55, 0.34, 'sawtooth', 0.16);
  }

  public magicCast(element?: string): void {
    if (element === 'thunder') {
      this.thunderBolt();
      return;
    }
    if (element === 'fire') {
      this.playNoise(0.2, 650, 0.14);
      this.playTone(320, 140, 0.18, 'sawtooth', 0.09);
      return;
    }
    if (element === 'water') {
      this.playNoise(0.22, 1400, 0.12);
      this.playTone(460, 260, 0.18, 'sine', 0.1);
      return;
    }
    if (element === 'wind') {
      this.playNoise(0.16, 2400, 0.12);
      this.playTone(720, 380, 0.14, 'triangle', 0.08);
      return;
    }
    if (element === 'earth') {
      this.playTone(120, 50, 0.22, 'square', 0.14);
      this.playNoise(0.18, 300, 0.16);
      return;
    }
    this.playTone(520, 340, 0.14, 'sine', 0.09);
  }

  public flaskHeal(): void {
    this.playTone(440, 660, 0.22, 'sine', 0.11);
    this.playTone(660, 880, 0.26, 'triangle', 0.09, 0.08);
  }

  public shieldGuard(): void {
    this.playTone(320, 240, 0.16, 'triangle', 0.12);
    this.playTone(480, 420, 0.14, 'sine', 0.08, 0.02);
  }

  public phaseHorn(): void {
    this.playTone(110, 92, 0.75, 'sawtooth', 0.18);
    this.playTone(165, 138, 0.7, 'triangle', 0.14, 0.05);
  }
}

export const soundEngine = new SoundEngine();
