// Procedural Web Audio API Monotone & Polyphonic Engine for the Skald Class
// Synthesizes crisp Nordic horn/string monotone pitches (D3, F3, A3, C4),
// Harmonic Skald 5th-interval dual-voice harmonies & cascades, and
// Iron-Horn Skald inverted low brass counter-chants & Death-Horn sub-bass drones.

import { soundFx } from './soundFx';

export type SkaldNoteValue = 1 | 2 | 3 | 4;

export const SKALD_NOTE_FREQUENCIES: Record<SkaldNoteValue, number> = {
  1: 146.83, // Note I (Root): D3
  2: 174.61, // Note II (Low): F3
  3: 220.0,  // Note III (Mid): A3
  4: 261.63, // Note IV (High): C4
};

export const SKALD_NOTE_PITCH_LABELS: Record<SkaldNoteValue, string> = {
  1: 'D3',
  2: 'F3',
  3: 'A3',
  4: 'C4',
};

class SkaldAudioSynthesizer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private gestureHooked = false;

  constructor() {
    this.installGestureUnlock();
  }

  private installGestureUnlock(): void {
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

  private getEffectiveGain(): number {
    if (soundFx.muted) return 0;
    if (!soundFx.isCategoryEnabled('combat')) return 0;
    const master = soundFx.getMasterVolumePct() / 100;
    const sfx = soundFx.getVolumePct() / 100;
    const combined = master * sfx;
    if (combined <= 0.002) return 0;
    return Math.min(1.0, combined * 0.9);
  }

  private ensureContext(): AudioContext | null {
    const vol = this.getEffectiveGain();
    if (vol <= 0 || typeof window === 'undefined') return null;
    if (!this.ctx) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return null;
        const ctx = new AudioCtx();
        const master = ctx.createGain();
        master.gain.setValueAtTime(vol, ctx.currentTime);
        master.connect(ctx.destination);
        this.ctx = ctx;
        this.masterGain = master;
      } catch {
        this.ctx = null;
        this.masterGain = null;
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
        // Ignore AudioParam edge cases
      }
    }
    return this.ctx;
  }

  private triggerVoice(
    freq: number,
    durationSec: number,
    delaySec = 0,
    options?: {
      wave?: OscillatorType;
      gain?: number;
      filterHz?: number;
      attackSec?: number;
      detuneCents?: number;
    }
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    try {
      const startAt = ctx.currentTime + Math.max(0, delaySec);
      const attack = options?.attackSec ?? 0.012;
      const peakGain = Math.max(0.01, Math.min(0.28, options?.gain ?? 0.14));

      const osc = ctx.createOscillator();
      osc.type = options?.wave ?? 'sawtooth';
      osc.frequency.setValueAtTime(freq, startAt);
      if (options?.detuneCents) {
        osc.detune.setValueAtTime(options.detuneCents, startAt);
      }

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(options?.filterHz ?? 1450, startAt);
      filter.Q.setValueAtTime(2.1, startAt);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0008, startAt);
      env.gain.linearRampToValueAtTime(peakGain, startAt + attack);
      env.gain.exponentialRampToValueAtTime(0.0008, startAt + durationSec);

      osc.connect(filter);
      filter.connect(env);
      env.connect(this.masterGain);

      osc.onended = () => {
        try {
          osc.disconnect();
          filter.disconnect();
          env.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      };

      osc.start(startAt);
      osc.stop(startAt + durationSec + 0.02);
    } catch {
      // Ignore restricted audio environment failures
    }
  }

  /**
   * Plays a single Skald monotone horn/string note.
   * Harmonic Skald automatically layers a 5th interval (+1.498x) Dual-Voice harmony.
   */
  public playNote(note: SkaldNoteValue, options?: { dualVoiceHarmony?: boolean; delaySec?: number }): void {
    const freq = SKALD_NOTE_FREQUENCIES[note];
    const delay = options?.delaySec ?? 0;
    // Fundamental horn/string body
    this.triggerVoice(freq, 0.28, delay, {
      wave: 'sawtooth',
      gain: 0.13,
      filterHz: 1180,
      attackSec: 0.015,
    });
    // Warm octave-under or triangle string pluck transient
    this.triggerVoice(freq * 2, 0.16, delay, {
      wave: 'triangle',
      gain: 0.06,
      filterHz: 1850,
      attackSec: 0.006,
    });

    if (options?.dualVoiceHarmony) {
      // Fifth harmony above (3:2 ratio ~ 1.4983)
      const fifthHz = freq * 1.4983;
      this.triggerVoice(fifthHz, 0.34, delay + 0.015, {
        wave: 'triangle',
        gain: 0.1,
        filterHz: 1750,
        attackSec: 0.018,
      });
    }
  }

  /**
   * Plays the full 3-note or 4-note Song arpeggio + final resonant chord when a Song auto-triggers.
   */
  public playSongMelody(
    sequence: SkaldNoteValue[],
    options?: { dualVoiceHarmony?: boolean; startDelaySec?: number }
  ): void {
    const baseDelay = options?.startDelaySec ?? 0.06;
    const stepSec = 0.095;
    sequence.forEach((n, idx) => {
      const freq = SKALD_NOTE_FREQUENCIES[n];
      const t = baseDelay + idx * stepSec;
      this.triggerVoice(freq, 0.26, t, {
        wave: 'sawtooth',
        gain: 0.12,
        filterHz: 1450,
        attackSec: 0.01,
      });
      if (options?.dualVoiceHarmony) {
        this.triggerVoice(freq * 1.4983, 0.28, t + 0.01, {
          wave: 'triangle',
          gain: 0.08,
          filterHz: 1900,
          attackSec: 0.01,
        });
      }
    });

    // Final sustained chord ringing out across the unique notes in the song
    const chordDelay = baseDelay + sequence.length * stepSec + 0.04;
    const uniqueFreqs = Array.from(new Set(sequence.map((n) => SKALD_NOTE_FREQUENCIES[n])));
    uniqueFreqs.forEach((f, idx) => {
      this.triggerVoice(f, 0.52, chordDelay + idx * 0.01, {
        wave: idx === 0 ? 'sawtooth' : 'triangle',
        gain: 0.09,
        filterHz: 1650,
        attackSec: 0.02,
      });
    });
  }

  /**
   * Harmonic Skald: Symphony of Blood & Iron rapid cascade across up to 3 unique melodies.
   */
  public playSymphonyCascade(sequences: SkaldNoteValue[][]): void {
    let cursor = 0.05;
    sequences.forEach((seq) => {
      this.playSongMelody(seq, { dualVoiceHarmony: true, startDelaySec: cursor });
      cursor += seq.length * 0.075 + 0.16;
    });
  }

  /**
   * Iron-Horn Skald: Low distorted brass note forced into the Enemy Echo bar.
   */
  public playEnemyEchoBrass(fillCount: number): void {
    const baseHz = fillCount >= 2 ? 98.0 : 110.0; // G2 / A2 heavy low brass
    this.triggerVoice(baseHz, 0.26, 0, {
      wave: 'sawtooth',
      gain: 0.15,
      filterHz: 680,
      attackSec: 0.018,
      detuneCents: -14,
    });
    this.triggerVoice(baseHz * 1.0595, 0.22, 0.02, {
      wave: 'square',
      gain: 0.06,
      filterHz: 520,
      attackSec: 0.012,
    });
  }

  /**
   * Iron-Horn Skald: Out-of-turn Counter-Chant interrupt blast when Enemy Echo fills (2/2).
   */
  public playCounterChantBlast(): void {
    this.triggerVoice(116.54, 0.34, 0, {
      wave: 'sawtooth',
      gain: 0.17,
      filterHz: 940,
      attackSec: 0.012,
    });
    this.triggerVoice(87.31, 0.42, 0.05, {
      wave: 'sawtooth',
      gain: 0.16,
      filterHz: 620,
      attackSec: 0.015,
    });
  }

  /**
   * Iron-Horn Skald Crescendo Upgrade: Deep sustained sub-bass Death-Horn drone.
   */
  public playDeathHornDrone(): void {
    // D1 (36.71) / A1 (55.0) / D2 (73.42) + dissonant minor-second brass overtone
    this.triggerVoice(55.0, 1.05, 0, {
      wave: 'sawtooth',
      gain: 0.22,
      filterHz: 460,
      attackSec: 0.04,
      detuneCents: -8,
    });
    this.triggerVoice(73.42, 0.98, 0.02, {
      wave: 'sawtooth',
      gain: 0.18,
      filterHz: 720,
      attackSec: 0.035,
      detuneCents: 6,
    });
    this.triggerVoice(110.0, 0.85, 0.06, {
      wave: 'triangle',
      gain: 0.12,
      filterHz: 880,
      attackSec: 0.04,
    });
  }

  /**
   * Gjallar's Broken Reed: Distorted dissonant chord for Shattered Verse (3 identical notes).
   */
  public playShatteredVerseChord(): void {
    const freqs = [146.83, 155.56, 207.65, 293.66]; // D3 + D#3 + G#3 + D4 tritone clash
    freqs.forEach((f, idx) => {
      this.triggerVoice(f, 0.42, idx * 0.014, {
        wave: idx % 2 === 0 ? 'sawtooth' : 'square',
        gain: 0.14,
        filterHz: 1120,
        attackSec: 0.008,
        detuneCents: idx % 2 === 0 ? -18 : 22,
      });
    });
  }

  /**
   * Banner of the Mute Jarl: Low-brass drone layered beneath Borrowed Rhythm free note replays.
   */
  public playBorrowedRhythmDrone(): void {
    this.triggerVoice(73.42, 0.56, 0, {
      wave: 'sawtooth',
      gain: 0.16,
      filterHz: 540,
      attackSec: 0.025,
      detuneCents: -10,
    });
    this.triggerVoice(110.0, 0.48, 0.02, {
      wave: 'triangle',
      gain: 0.11,
      filterHz: 760,
      attackSec: 0.025,
    });
  }
}

export const skaldAudioEngine = new SkaldAudioSynthesizer();
