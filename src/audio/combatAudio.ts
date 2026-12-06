// Procedural Web Audio API Combat & Realm Synthesizer (Zero external audio files)
// Works 100% offline on Web and Android WebView.
// Automatically unlocks/resumes AudioContext on first user gesture and mirrors
// player SFX mute/volume/category settings stored alongside saveData.

import type { ElementType, StatusEffectId } from '../data/classData';
import { soundFx } from '../utils/soundFx';

export type CombatAudioProfile =
  | 'physical'
  | 'bleed'
  | 'blood_ward_detonation'
  | 'fire'
  | 'ice'
  | 'lightning'
  | 'shadow'
  | 'astral'
  | 'earth'
  | 'poison'
  | 'heal'
  | 'ward';

export interface PlaySkillCueOptions {
  element?: ElementType | string;
  skillName?: string;
  skillId?: string;
  isCrit?: boolean;
  isBoss?: boolean;
  isHeal?: boolean;
  isWard?: boolean;
  isBuff?: boolean;
  statusApplied?: StatusEffectId | string | null;
  volumeScale?: number;
}

const STAGGER_MS = 40; // ~30-50ms stagger throttle to prevent clipping on multi-hits & DoT ticks
const MAX_ACTIVE_NODES = 18;

class ProceduralCombatAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private lastCueMsByKey = new Map<string, number>();
  private activeCount = 0;
  private gestureHooked = false;

  constructor() {
    this.installGestureUnlock();
  }

  public installGestureUnlock(): void {
    if (this.gestureHooked || typeof window === 'undefined') return;
    this.gestureHooked = true;
    const unlock = () => {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });
    window.addEventListener('touchstart', unlock, { passive: true });
  }

  private getEffectiveVolume(): number {
    if (soundFx.muted) return 0;
    if (!soundFx.isCategoryEnabled('combat')) return 0;
    const master = soundFx.getMasterVolumePct() / 100;
    const sfx = soundFx.getVolumePct() / 100;
    const combined = master * sfx;
    if (combined <= 0.002) return 0;
    return Math.min(1.0, combined * 0.92);
  }

  private ensureContext(): AudioContext | null {
    const vol = this.getEffectiveVolume();
    if (vol <= 0 || typeof window === 'undefined') return null;

    if (!this.ctx) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
        this.compressor.knee.setValueAtTime(16, this.ctx.currentTime);
        this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
        this.compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
        this.compressor.release.setValueAtTime(0.14, this.ctx.currentTime);

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.setValueAtTime(vol, this.ctx.currentTime);
        this.masterGain.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);
      } catch {
        this.ctx = null;
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.masterGain) {
      try {
        this.masterGain.gain.setTargetAtTime(vol, this.ctx.currentTime, 0.015);
      } catch {
        // Ignore AudioParam scheduling edge cases
      }
    }
    return this.ctx;
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 1.0);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  /**
   * Computes a staggered start offset so rapid multi-hit bursts or simultaneous
   * DoT ticks space themselves cleanly by ~40ms instead of clipping together.
   */
  private reserveStartOffsetSec(cueKey: string): number {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const prev = this.lastCueMsByKey.get(cueKey) ?? 0;
    const targetMs = Math.max(now, prev + STAGGER_MS);
    const delayMs = Math.min(180, Math.max(0, targetMs - now));
    this.lastCueMsByKey.set(cueKey, now + delayMs);
    return delayMs / 1000;
  }

  private trackNode(node: AudioScheduledSourceNode, cleanupNodes: AudioNode[]): void {
    this.activeCount += 1;
    node.onended = () => {
      this.activeCount = Math.max(0, this.activeCount - 1);
      for (const n of cleanupNodes) {
        try {
          n.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      }
    };
  }

  private spawnOsc(
    ctx: AudioContext,
    opts: {
      type: OscillatorType;
      startFreq: number;
      endFreq?: number;
      startTime: number;
      duration: number;
      attack?: number;
      peakGain: number;
      detuneCents?: number;
      filterType?: BiquadFilterType;
      filterFreq?: number;
      filterQ?: number;
    }
  ): void {
    if (!this.masterGain || this.activeCount >= MAX_ACTIVE_NODES) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = opts.type;
    osc.frequency.setValueAtTime(Math.max(20, opts.startFreq), opts.startTime);
    if (opts.endFreq && opts.endFreq !== opts.startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.endFreq), opts.startTime + opts.duration);
    }
    if (opts.detuneCents) {
      osc.detune.setValueAtTime(opts.detuneCents, opts.startTime);
    }

    const atk = Math.min(opts.duration * 0.4, opts.attack ?? 0.008);
    gain.gain.setValueAtTime(0.0008, opts.startTime);
    gain.gain.linearRampToValueAtTime(Math.max(0.002, opts.peakGain), opts.startTime + atk);
    gain.gain.exponentialRampToValueAtTime(0.0008, opts.startTime + opts.duration);

    const nodes: AudioNode[] = [osc, gain];
    if (opts.filterType) {
      const filt = ctx.createBiquadFilter();
      filt.type = opts.filterType;
      filt.frequency.setValueAtTime(opts.filterFreq ?? 1200, opts.startTime);
      if (opts.filterQ) filt.Q.setValueAtTime(opts.filterQ, opts.startTime);
      osc.connect(filt);
      filt.connect(gain);
      nodes.push(filt);
    } else {
      osc.connect(gain);
    }
    gain.connect(this.masterGain);
    this.trackNode(osc, nodes);
    osc.start(opts.startTime);
    osc.stop(opts.startTime + opts.duration + 0.015);
  }

  private spawnNoise(
    ctx: AudioContext,
    opts: {
      startTime: number;
      duration: number;
      attack?: number;
      peakGain: number;
      filterType: BiquadFilterType;
      startFreq: number;
      endFreq?: number;
      q?: number;
    }
  ): void {
    if (!this.masterGain || this.activeCount >= MAX_ACTIVE_NODES) return;
    const src = ctx.createBufferSource();
    src.buffer = this.getNoiseBuffer(ctx);
    const filt = ctx.createBiquadFilter();
    filt.type = opts.filterType;
    filt.frequency.setValueAtTime(Math.max(40, opts.startFreq), opts.startTime);
    if (opts.endFreq && opts.endFreq !== opts.startFreq) {
      filt.frequency.exponentialRampToValueAtTime(Math.max(40, opts.endFreq), opts.startTime + opts.duration);
    }
    if (opts.q) filt.Q.setValueAtTime(opts.q, opts.startTime);

    const gain = ctx.createGain();
    const atk = Math.min(opts.duration * 0.4, opts.attack ?? 0.006);
    gain.gain.setValueAtTime(0.0008, opts.startTime);
    gain.gain.linearRampToValueAtTime(Math.max(0.002, opts.peakGain), opts.startTime + atk);
    gain.gain.exponentialRampToValueAtTime(0.0008, opts.startTime + opts.duration);

    src.connect(filt);
    filt.connect(gain);
    gain.connect(this.masterGain);
    this.trackNode(src, [src, filt, gain]);
    src.start(opts.startTime);
    src.stop(opts.startTime + opts.duration + 0.015);
  }

  /**
   * Maps any skill element / name / status to its canonical elemental audio profile.
   */
  public resolveProfile(opts: PlaySkillCueOptions): CombatAudioProfile {
    const combinedText = `${opts.skillId ?? ''} ${opts.skillName ?? ''} ${opts.statusApplied ?? ''}`.toLowerCase();
    if (combinedText.includes('blood-ward') || combinedText.includes('blood_ward') || combinedText.includes('crimson_detonat')) {
      return 'blood_ward_detonation';
    }
    if (opts.isWard || combinedText.includes('ward') || combinedText.includes('aegis') || combinedText.includes('bulwark') || combinedText.includes('barrier')) {
      return 'ward';
    }
    if (opts.isHeal || opts.isBuff || combinedText.includes('heal') || combinedText.includes('mend') || combinedText.includes('elixir') || combinedText.includes('rally')) {
      return 'heal';
    }
    if (combinedText.includes('bleed') || combinedText.includes('blood') || combinedText.includes('crimson') || combinedText.includes('hemorrhage') || combinedText.includes('siphon')) {
      return 'bleed';
    }
    if (combinedText.includes('poison') || combinedText.includes('venom') || combinedText.includes('plague') || combinedText.includes('toxic') || combinedText.includes('rot')) {
      return 'poison';
    }

    const elem = String(opts.element ?? 'physical').toLowerCase();
    switch (elem) {
      case 'fire':
      case 'solar':
        return 'fire';
      case 'water':
      case 'ice':
      case 'frost':
        return 'ice';
      case 'storm':
      case 'lightning':
      case 'wind':
        return 'lightning';
      case 'curse':
      case 'shadow':
      case 'void':
      case 'dark':
      case 'necrotic':
        return 'shadow';
      case 'astral':
      case 'arcane':
      case 'holy':
        return 'astral';
      case 'earth':
      case 'nature':
        return 'earth';
      case 'blood':
        return 'bleed';
      case 'physical':
      default:
        return 'physical';
    }
  }

  /**
   * Plays a procedural elemental/damage-type sound cue with automatic crit metallic
   * accent, boss bass weight scaling, and 40ms anti-clipping stagger.
   */
  public playProfile(
    profile: CombatAudioProfile,
    opts?: { isCrit?: boolean; isBoss?: boolean; volumeScale?: number }
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const scale = Math.max(0.25, Math.min(1.35, opts?.volumeScale ?? 1));
    const bassBoost = opts?.isBoss ? 1.28 : opts?.isCrit ? 1.15 : 1.0;
    const t0 = ctx.currentTime + this.reserveStartOffsetSec(profile);

    switch (profile) {
      case 'physical': {
        // Filtered air-whoosh + heavy sub-bass impact thud (130Hz -> 45Hz)
        this.spawnNoise(ctx, {
          startTime: t0,
          duration: 0.09,
          peakGain: 0.14 * scale,
          filterType: 'bandpass',
          startFreq: 1900,
          endFreq: 420,
          q: 1.6,
        });
        this.spawnOsc(ctx, {
          type: 'sine',
          startFreq: opts?.isBoss ? 115 : 130,
          endFreq: opts?.isBoss ? 36 : 45,
          startTime: t0 + 0.015,
          duration: 0.16,
          attack: 0.004,
          peakGain: 0.24 * scale * bassBoost,
        });
        this.spawnOsc(ctx, {
          type: 'triangle',
          startFreq: 195,
          endFreq: 68,
          startTime: t0 + 0.012,
          duration: 0.11,
          peakGain: 0.11 * scale,
        });
        break;
      }

      case 'bleed': {
        // Deep heartbeat-like double pulse + sharp descending crimson hiss
        this.spawnOsc(ctx, {
          type: 'sine',
          startFreq: 78,
          endFreq: 42,
          startTime: t0,
          duration: 0.11,
          peakGain: 0.2 * scale * bassBoost,
        });
        this.spawnOsc(ctx, {
          type: 'sine',
          startFreq: 70,
          endFreq: 38,
          startTime: t0 + 0.09,
          duration: 0.13,
          peakGain: 0.16 * scale * bassBoost,
        });
        this.spawnNoise(ctx, {
          startTime: t0 + 0.02,
          duration: 0.17,
          peakGain: 0.11 * scale,
          filterType: 'highpass',
          startFreq: 4200,
          endFreq: 1100,
          q: 2.2,
        });
        break;
      }

      case 'blood_ward_detonation': {
        // Massive sub-bass shockwave + crimson roar + high crystal shatter layer
        this.spawnOsc(ctx, {
          type: 'sine',
          startFreq: 155,
          endFreq: 28,
          startTime: t0,
          duration: 0.48,
          attack: 0.005,
          peakGain: 0.34 * scale,
        });
        this.spawnOsc(ctx, {
          type: 'sawtooth',
          startFreq: 110,
          endFreq: 34,
          startTime: t0 + 0.01,
          duration: 0.36,
          peakGain: 0.15 * scale,
          filterType: 'lowpass',
          filterFreq: 480,
        });
        // Crystal shatter chime scatter
        [2480, 3120, 1980, 3760].forEach((freq, i) => {
          this.spawnOsc(ctx, {
            type: 'triangle',
            startFreq: freq,
            endFreq: freq * 0.86,
            startTime: t0 + 0.02 + i * 0.024,
            duration: 0.14,
            peakGain: 0.09 * scale,
          });
        });
        this.spawnNoise(ctx, {
          startTime: t0,
          duration: 0.28,
          peakGain: 0.17 * scale,
          filterType: 'bandpass',
          startFreq: 3600,
          endFreq: 680,
          q: 1.1,
        });
        break;
      }

      case 'fire': {
        // Crackling filtered noise bursts + roaring low-pass flame sweep
        this.spawnNoise(ctx, {
          startTime: t0,
          duration: 0.28,
          attack: 0.015,
          peakGain: 0.18 * scale * bassBoost,
          filterType: 'lowpass',
          startFreq: 1450,
          endFreq: 240,
          q: 2.4,
        });
        this.spawnNoise(ctx, {
          startTime: t0 + 0.04,
          duration: 0.12,
          peakGain: 0.12 * scale,
          filterType: 'bandpass',
          startFreq: 3200,
          endFreq: 1600,
          q: 3.5,
        });
        this.spawnOsc(ctx, {
          type: 'sawtooth',
          startFreq: 135,
          endFreq: 55,
          startTime: t0,
          duration: 0.22,
          peakGain: 0.1 * scale * bassBoost,
          filterType: 'lowpass',
          filterFreq: 340,
        });
        break;
      }

      case 'ice': {
        // High crystalline bell chimes + brittle ice-shatter burst
        [1568, 2349, 3136].forEach((f, idx) => {
          this.spawnOsc(ctx, {
            type: idx === 1 ? 'triangle' : 'sine',
            startFreq: f,
            endFreq: f * 0.992,
            startTime: t0 + idx * 0.022,
            duration: 0.24 - idx * 0.03,
            attack: 0.003,
            peakGain: (0.09 - idx * 0.015) * scale,
          });
        });
        this.spawnNoise(ctx, {
          startTime: t0 + 0.018,
          duration: 0.11,
          peakGain: 0.13 * scale,
          filterType: 'highpass',
          startFreq: 4800,
          endFreq: 2800,
          q: 1.8,
        });
        break;
      }

      case 'lightning': {
        // Ultra-fast high-to-low pitch-drop electric snap + static crackle
        this.spawnOsc(ctx, {
          type: 'sawtooth',
          startFreq: 2600,
          endFreq: 95,
          startTime: t0,
          duration: 0.11,
          attack: 0.002,
          peakGain: 0.15 * scale,
        });
        this.spawnOsc(ctx, {
          type: 'square',
          startFreq: 1480,
          endFreq: 68,
          startTime: t0 + 0.02,
          duration: 0.09,
          attack: 0.002,
          peakGain: 0.09 * scale * bassBoost,
        });
        this.spawnNoise(ctx, {
          startTime: t0,
          duration: 0.14,
          peakGain: 0.15 * scale,
          filterType: 'bandpass',
          startFreq: 5200,
          endFreq: 1200,
          q: 1.2,
        });
        break;
      }

      case 'shadow': {
        // Eerie detuned minor-second swell + hollow sub-bass drop
        this.spawnOsc(ctx, {
          type: 'sawtooth',
          startFreq: 146.83,
          endFreq: 132,
          startTime: t0,
          duration: 0.34,
          attack: 0.04,
          peakGain: 0.1 * scale,
          filterType: 'lowpass',
          filterFreq: 620,
        });
        this.spawnOsc(ctx, {
          type: 'sawtooth',
          startFreq: 155.56, // Minor second dissonance
          endFreq: 138,
          detuneCents: -9,
          startTime: t0,
          duration: 0.34,
          attack: 0.045,
          peakGain: 0.09 * scale,
          filterType: 'lowpass',
          filterFreq: 580,
        });
        this.spawnOsc(ctx, {
          type: 'sine',
          startFreq: 92,
          endFreq: 36,
          startTime: t0 + 0.03,
          duration: 0.28,
          peakGain: 0.2 * scale * bassBoost,
        });
        break;
      }

      case 'astral': {
        // Shimmering harmonic triad chime with ethereal decay tail
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          this.spawnOsc(ctx, {
            type: 'sine',
            startFreq: f,
            endFreq: f * 1.006,
            startTime: t0 + idx * 0.028,
            duration: 0.36 + idx * 0.04,
            attack: 0.01,
            peakGain: (0.085 - idx * 0.01) * scale,
          });
        });
        break;
      }

      case 'earth': {
        // Tectonic low-end rumble + rocky crunch
        this.spawnOsc(ctx, {
          type: 'triangle',
          startFreq: 96,
          endFreq: 32,
          startTime: t0,
          duration: 0.32,
          attack: 0.008,
          peakGain: 0.25 * scale * bassBoost,
        });
        this.spawnNoise(ctx, {
          startTime: t0,
          duration: 0.26,
          peakGain: 0.18 * scale,
          filterType: 'lowpass',
          startFreq: 520,
          endFreq: 110,
          q: 1.5,
        });
        break;
      }

      case 'poison': {
        // Bubbling resonant filter sweep
        [0, 0.055, 0.115].forEach((off, i) => {
          this.spawnOsc(ctx, {
            type: 'sine',
            startFreq: 210 + i * 75,
            endFreq: 480 + i * 110,
            startTime: t0 + off,
            duration: 0.08,
            peakGain: 0.1 * scale,
          });
        });
        this.spawnNoise(ctx, {
          startTime: t0,
          duration: 0.22,
          peakGain: 0.1 * scale,
          filterType: 'bandpass',
          startFreq: 750,
          endFreq: 1650,
          q: 6.0,
        });
        break;
      }

      case 'heal': {
        // Warm ascending harmonic arpeggio
        [392.0, 493.88, 587.33, 783.99].forEach((f, i) => {
          this.spawnOsc(ctx, {
            type: 'triangle',
            startFreq: f,
            startTime: t0 + i * 0.042,
            duration: 0.24,
            attack: 0.01,
            peakGain: 0.08 * scale,
          });
        });
        break;
      }

      case 'ward': {
        // Resonant metallic-crystal hum
        this.spawnOsc(ctx, {
          type: 'sine',
          startFreq: 293.66,
          endFreq: 311.13,
          startTime: t0,
          duration: 0.32,
          attack: 0.02,
          peakGain: 0.12 * scale,
        });
        this.spawnOsc(ctx, {
          type: 'triangle',
          startFreq: 880,
          endFreq: 932.33,
          startTime: t0 + 0.015,
          duration: 0.28,
          attack: 0.015,
          peakGain: 0.075 * scale,
        });
        break;
      }
    }

    // Crisp metallic ring overtone on critical strikes
    if (opts?.isCrit) {
      this.spawnOsc(ctx, {
        type: 'triangle',
        startFreq: 2093,
        endFreq: 1760,
        startTime: t0 + 0.01,
        duration: 0.18,
        attack: 0.002,
        peakGain: 0.11 * scale,
      });
      this.spawnOsc(ctx, {
        type: 'sine',
        startFreq: 3136,
        endFreq: 2960,
        startTime: t0 + 0.018,
        duration: 0.22,
        attack: 0.002,
        peakGain: 0.075 * scale,
      });
    }
  }

  public playSkillCue(opts: PlaySkillCueOptions): void {
    const profile = this.resolveProfile(opts);
    this.playProfile(profile, {
      isCrit: opts.isCrit,
      isBoss: opts.isBoss,
      volumeScale: opts.volumeScale,
    });
  }

  /**
   * Deep boss phase-shift / heavy telegraph warning cue.
   */
  public playBossPhaseTelegraph(isEnrage = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t0 = ctx.currentTime + this.reserveStartOffsetSec('boss_telegraph');

    this.spawnOsc(ctx, {
      type: 'sawtooth',
      startFreq: isEnrage ? 92 : 110,
      endFreq: isEnrage ? 55 : 73.42,
      startTime: t0,
      duration: 0.46,
      attack: 0.03,
      peakGain: 0.18,
      filterType: 'lowpass',
      filterFreq: 520,
    });
    this.spawnOsc(ctx, {
      type: 'sine',
      startFreq: isEnrage ? 62 : 73.42,
      endFreq: 38,
      startTime: t0,
      duration: 0.52,
      peakGain: 0.26,
    });
    this.spawnOsc(ctx, {
      type: 'triangle',
      startFreq: isEnrage ? 622.25 : 440,
      endFreq: isEnrage ? 587.33 : 415.3,
      startTime: t0 + 0.06,
      duration: 0.34,
      peakGain: 0.09,
    });
  }

  /**
   * Solemn royal war-horn + resonant chord when challenging an enthroned Realm God.
   */
  public playThroneChallenge(isDamagePush = false): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t0 = ctx.currentTime + this.reserveStartOffsetSec('throne_challenge');

    this.spawnOsc(ctx, {
      type: 'sawtooth',
      startFreq: 110,
      endFreq: 146.83,
      startTime: t0,
      duration: 0.42,
      attack: 0.04,
      peakGain: 0.15,
      filterType: 'lowpass',
      filterFreq: 680,
    });
    const chord = isDamagePush ? [220, 293.66, 329.63, 440, 587.33] : [220, 261.63, 329.63, 440];
    chord.forEach((f, i) => {
      this.spawnOsc(ctx, {
        type: 'triangle',
        startFreq: f,
        startTime: t0 + 0.08 + i * 0.045,
        duration: 0.46,
        attack: 0.015,
        peakGain: 0.085,
      });
    });
  }

  /**
   * Triumphant crystalline fanfare when setting a new Damage-Push Personal Best.
   */
  public playDamagePushRecord(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t0 = ctx.currentTime + this.reserveStartOffsetSec('damage_push_record');
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      this.spawnOsc(ctx, {
        type: i >= 3 ? 'sine' : 'triangle',
        startFreq: f,
        startTime: t0 + i * 0.065,
        duration: 0.36 + i * 0.05,
        attack: 0.008,
        peakGain: 0.1,
      });
    });
  }
}

export const combatAudio = new ProceduralCombatAudioEngine();
