// 3-Layer Procedural Web Audio API Combat & Realm Synthesizer (Zero external audio files)
// Routing: [Transient Layer + Body Layer (Detuned Dual Osc + Sub-Bass) + Stereo Tail/Resonance Bus]
//          -> Master Gain -> DynamicsCompressorNode Limiter -> Destination
// Works 100% offline on Web and Android WebView (com.garrsstudios.pangaea_rpg).
// Automatically unlocks/resumes AudioContext on first user gesture, respects Settings audio controls,
// and cleanly disconnects finished audio nodes to prevent memory growth.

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

export type PhysicalWeaponStyle = 'slash' | 'heavy' | 'ranged';

export interface PlaySkillCueOptions {
  element?: ElementType | string;
  skillName?: string;
  skillId?: string;
  weaponStyle?: PhysicalWeaponStyle;
  comboIndex?: number;
  isCrit?: boolean;
  isBoss?: boolean;
  isHeal?: boolean;
  isWard?: boolean;
  isBuff?: boolean;
  statusApplied?: StatusEffectId | string | null;
  volumeScale?: number;
}

const STAGGER_MS = 38;
const MAX_ACTIVE_VOICES = 20;
const COMBO_WINDOW_MS = 2400;

interface VoiceVariation {
  pitchMult: number;
  cutoffMult: number;
  envMult: number;
  pan: number;
  comboMult: number;
}

class ProceduralCombatAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private tailSendBus: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private whiteNoiseBuffer: AudioBuffer | null = null;
  private pinkNoiseBuffer: AudioBuffer | null = null;
  private lastCueMsByKey = new Map<string, number>();
  private activeVoices = 0;
  private gestureHooked = false;
  private comboStep = 0;
  private lastComboAtMs = 0;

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
    return Math.min(1.0, combined * 0.94);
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
        const ctx = new AudioCtx();
        this.ctx = ctx;

        // Master Dynamics Compressor / Limiter
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-14, ctx.currentTime);
        comp.knee.setValueAtTime(14, ctx.currentTime);
        comp.ratio.setValueAtTime(6.5, ctx.currentTime);
        comp.attack.setValueAtTime(0.003, ctx.currentTime);
        comp.release.setValueAtTime(0.13, ctx.currentTime);
        comp.connect(ctx.destination);
        this.compressor = comp;

        // Master volume stage
        const master = ctx.createGain();
        master.gain.setValueAtTime(vol, ctx.currentTime);
        master.connect(comp);
        this.masterGain = master;

        // Dry Bus (Transient + Body)
        const dry = ctx.createGain();
        dry.gain.setValueAtTime(1.0, ctx.currentTime);
        dry.connect(master);
        this.dryBus = dry;

        // Layer 3: Lightweight Stereo Feedback Delay / Resonance Tail Bus
        const send = ctx.createGain();
        send.gain.setValueAtTime(0.85, ctx.currentTime);
        this.tailSendBus = send;

        const delayL = ctx.createDelay(0.5);
        const delayR = ctx.createDelay(0.5);
        delayL.delayTime.setValueAtTime(0.037, ctx.currentTime);
        delayR.delayTime.setValueAtTime(0.059, ctx.currentTime);

        const dampL = ctx.createBiquadFilter();
        dampL.type = 'lowpass';
        dampL.frequency.setValueAtTime(2700, ctx.currentTime);
        const dampR = ctx.createBiquadFilter();
        dampR.type = 'lowpass';
        dampR.frequency.setValueAtTime(2200, ctx.currentTime);

        const fbL = ctx.createGain();
        fbL.gain.setValueAtTime(0.24, ctx.currentTime);
        const fbR = ctx.createGain();
        fbR.gain.setValueAtTime(0.26, ctx.currentTime);

        // Cross-coupled stereo ping-pong decay
        send.connect(delayL);
        send.connect(delayR);
        delayL.connect(dampL);
        delayR.connect(dampR);
        dampL.connect(fbL);
        dampR.connect(fbR);
        fbL.connect(delayR);
        fbR.connect(delayL);

        const tailReturn = ctx.createGain();
        tailReturn.gain.setValueAtTime(0.32, ctx.currentTime);
        if (typeof ctx.createChannelMerger === 'function') {
          const merger = ctx.createChannelMerger(2);
          dampL.connect(merger, 0, 0);
          dampR.connect(merger, 0, 1);
          merger.connect(tailReturn);
        } else {
          dampL.connect(tailReturn);
          dampR.connect(tailReturn);
        }
        tailReturn.connect(master);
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
        // Ignore AudioParam timing edge cases
      }
    }
    return this.ctx;
  }

  private getWhiteNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.whiteNoiseBuffer && this.whiteNoiseBuffer.sampleRate === ctx.sampleRate) {
      return this.whiteNoiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 1.0);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.whiteNoiseBuffer = buffer;
    return buffer;
  }

  private getPinkNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.pinkNoiseBuffer && this.pinkNoiseBuffer.sampleRate === ctx.sampleRate) {
      return this.pinkNoiseBuffer;
    }
    const len = Math.floor(ctx.sampleRate * 1.0);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    let b3 = 0;
    let b4 = 0;
    let b5 = 0;
    let b6 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11));
      b6 = white * 0.115926;
    }
    this.pinkNoiseBuffer = buffer;
    return buffer;
  }

  private canTrigger(key: string): boolean {
    if (this.activeVoices >= MAX_ACTIVE_VOICES) return false;
    const now = performance.now();
    const prev = this.lastCueMsByKey.get(key) ?? 0;
    if (now - prev < STAGGER_MS) return false;
    this.lastCueMsByKey.set(key, now);
    return true;
  }

  private nextVariation(explicitComboIndex?: number, advanceCombo = false): VoiceVariation {
    const now = performance.now();
    let step = 0;
    if (typeof explicitComboIndex === 'number' && explicitComboIndex >= 0) {
      step = Math.min(6, explicitComboIndex);
    } else if (advanceCombo) {
      if (now - this.lastComboAtMs <= COMBO_WINDOW_MS) {
        this.comboStep = Math.min(6, this.comboStep + 1);
      } else {
        this.comboStep = 0;
      }
      this.lastComboAtMs = now;
      step = this.comboStep;
    }

    // Organic ±6–10% pitch jitter, ±12% filter variance, ±10% envelope variance, subtle stereo spread
    const pitchJitter = 1 + (Math.random() * 0.16 - 0.08);
    const comboMult = 1 + step * 0.025;
    const cutoffMult = 1 + (Math.random() * 0.24 - 0.12);
    const envMult = 1 + (Math.random() * 0.2 - 0.1);
    const pan = (Math.random() * 0.38 - 0.19);
    return {
      pitchMult: pitchJitter * comboMult,
      cutoffMult,
      envMult,
      pan,
      comboMult,
    };
  }

  private createVoiceOutput(
    ctx: AudioContext,
    pan: number,
    tailSendLevel: number
  ): { input: GainNode; cleanup: () => void } {
    const voiceIn = ctx.createGain();
    let panner: StereoPannerNode | null = null;
    let tailTap: GainNode | null = null;

    if (typeof ctx.createStereoPanner === 'function') {
      panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(Math.max(-0.85, Math.min(0.85, pan)), ctx.currentTime);
      voiceIn.connect(panner);
      if (this.dryBus) panner.connect(this.dryBus);
      if (tailSendLevel > 0.005 && this.tailSendBus) {
        tailTap = ctx.createGain();
        tailTap.gain.setValueAtTime(tailSendLevel, ctx.currentTime);
        panner.connect(tailTap);
        tailTap.connect(this.tailSendBus);
      }
    } else {
      if (this.dryBus) voiceIn.connect(this.dryBus);
      if (tailSendLevel > 0.005 && this.tailSendBus) {
        tailTap = ctx.createGain();
        tailTap.gain.setValueAtTime(tailSendLevel, ctx.currentTime);
        voiceIn.connect(tailTap);
        tailTap.connect(this.tailSendBus);
      }
    }

    const cleanup = () => {
      try {
        voiceIn.disconnect();
        panner?.disconnect();
        tailTap?.disconnect();
      } catch {
        // Already disconnected
      }
    };
    return { input: voiceIn, cleanup };
  }

  private trackSource(src: AudioScheduledSourceNode, extraNodes: AudioNode[] = []): void {
    this.activeVoices++;
    src.onended = () => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
      try {
        src.disconnect();
      } catch {
        // Ignore
      }
      for (const n of extraNodes) {
        try {
          n.disconnect();
        } catch {
          // Ignore
        }
      }
    };
  }

  /** Layer 1 helper: Filtered white/pink noise burst transient or texture */
  private playNoiseLayer(
    ctx: AudioContext,
    dest: AudioNode,
    opts: {
      startTime: number;
      duration: number;
      gain: number;
      noiseType?: 'white' | 'pink';
      filterType: BiquadFilterType;
      freqStart: number;
      freqEnd?: number;
      q?: number;
      attack?: number;
    }
  ): void {
    const src = ctx.createBufferSource();
    src.buffer =
      opts.noiseType === 'pink' ? this.getPinkNoiseBuffer(ctx) : this.getWhiteNoiseBuffer(ctx);
    // Randomize buffer read offset so repeated noise hits never repeat the same sample slice
    const offset = Math.random() * 0.45;

    const filter = ctx.createBiquadFilter();
    filter.type = opts.filterType;
    filter.Q.setValueAtTime(opts.q ?? 1.2, opts.startTime);
    filter.frequency.setValueAtTime(Math.max(40, opts.freqStart), opts.startTime);
    if (opts.freqEnd && opts.freqEnd !== opts.freqStart) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(40, opts.freqEnd),
        opts.startTime + opts.duration
      );
    }

    const env = ctx.createGain();
    const atk = Math.min(opts.duration * 0.45, opts.attack ?? 0.005);
    env.gain.setValueAtTime(0.0001, opts.startTime);
    env.gain.linearRampToValueAtTime(Math.max(0.001, opts.gain), opts.startTime + atk);
    env.gain.exponentialRampToValueAtTime(0.0001, opts.startTime + opts.duration);

    src.connect(filter);
    filter.connect(env);
    env.connect(dest);

    this.trackSource(src, [filter, env]);
    src.start(opts.startTime, offset, opts.duration + 0.02);
    src.stop(opts.startTime + opts.duration + 0.015);
  }

  /** Layer 2 helper: Single oscillator tone with optional filter & pitch sweep */
  private playTone(
    ctx: AudioContext,
    dest: AudioNode,
    opts: {
      type: OscillatorType;
      startTime: number;
      duration: number;
      freqStart: number;
      freqEnd?: number;
      gain: number;
      attack?: number;
      detuneCents?: number;
      filterType?: BiquadFilterType;
      filterFreq?: number;
      filterQ?: number;
    }
  ): void {
    const osc = ctx.createOscillator();
    osc.type = opts.type;
    osc.frequency.setValueAtTime(Math.max(24, opts.freqStart), opts.startTime);
    if (opts.detuneCents) {
      osc.detune.setValueAtTime(opts.detuneCents, opts.startTime);
    }
    if (opts.freqEnd && opts.freqEnd !== opts.freqStart) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(24, opts.freqEnd),
        opts.startTime + opts.duration
      );
    }

    const env = ctx.createGain();
    const atk = Math.min(opts.duration * 0.4, opts.attack ?? 0.006);
    env.gain.setValueAtTime(0.0001, opts.startTime);
    env.gain.linearRampToValueAtTime(Math.max(0.001, opts.gain), opts.startTime + atk);
    env.gain.exponentialRampToValueAtTime(0.0001, opts.startTime + opts.duration);

    const extra: AudioNode[] = [env];
    if (opts.filterType && opts.filterFreq) {
      const flt = ctx.createBiquadFilter();
      flt.type = opts.filterType;
      flt.frequency.setValueAtTime(opts.filterFreq, opts.startTime);
      if (opts.filterQ) flt.Q.setValueAtTime(opts.filterQ, opts.startTime);
      osc.connect(flt);
      flt.connect(env);
      extra.push(flt);
    } else {
      osc.connect(env);
    }
    env.connect(dest);

    this.trackSource(osc, extra);
    osc.start(opts.startTime);
    osc.stop(opts.startTime + opts.duration + 0.02);
  }

  /** Layer 2 helper: Detuned dual oscillators + dedicated Sub-Bass Sine Punch (45Hz–110Hz) */
  private playDetunedBody(
    ctx: AudioContext,
    dest: AudioNode,
    opts: {
      type: OscillatorType;
      startTime: number;
      duration: number;
      freqStart: number;
      freqEnd?: number;
      gain: number;
      detuneSpread?: number;
      subStart?: number;
      subEnd?: number;
      subGain?: number;
      filterFreq?: number;
    }
  ): void {
    const spread = opts.detuneSpread ?? 10;
    this.playTone(ctx, dest, {
      type: opts.type,
      startTime: opts.startTime,
      duration: opts.duration,
      freqStart: opts.freqStart,
      freqEnd: opts.freqEnd,
      gain: opts.gain * 0.56,
      detuneCents: -spread,
      filterType: opts.filterFreq ? 'lowpass' : undefined,
      filterFreq: opts.filterFreq,
    });
    this.playTone(ctx, dest, {
      type: opts.type,
      startTime: opts.startTime,
      duration: opts.duration,
      freqStart: opts.freqStart,
      freqEnd: opts.freqEnd,
      gain: opts.gain * 0.56,
      detuneCents: spread,
      filterType: opts.filterFreq ? 'lowpass' : undefined,
      filterFreq: opts.filterFreq,
    });
    if ((opts.subGain ?? 0) > 0.005) {
      this.playTone(ctx, dest, {
        type: 'sine',
        startTime: opts.startTime,
        duration: Math.min(opts.duration * 1.15, 0.28),
        freqStart: Math.max(45, Math.min(110, opts.subStart ?? 92)),
        freqEnd: Math.max(42, Math.min(110, opts.subEnd ?? 48)),
        gain: opts.subGain ?? 0.24,
        attack: 0.003,
      });
    }
  }

  /** FM metallic shimmer helper for swords, daggers, parries, and steel impacts */
  private playFmMetallic(
    ctx: AudioContext,
    dest: AudioNode,
    opts: {
      startTime: number;
      duration: number;
      carrierFreq: number;
      modFreq: number;
      modIndex: number;
      gain: number;
    }
  ): void {
    const carrier = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const env = ctx.createGain();
    const hp = ctx.createBiquadFilter();

    carrier.type = 'sine';
    carrier.frequency.setValueAtTime(opts.carrierFreq, opts.startTime);
    carrier.frequency.exponentialRampToValueAtTime(
      opts.carrierFreq * 0.88,
      opts.startTime + opts.duration
    );

    mod.type = 'triangle';
    mod.frequency.setValueAtTime(opts.modFreq, opts.startTime);

    modGain.gain.setValueAtTime(opts.modIndex, opts.startTime);
    modGain.gain.exponentialRampToValueAtTime(12, opts.startTime + opts.duration);

    hp.type = 'highpass';
    hp.frequency.setValueAtTime(780, opts.startTime);

    env.gain.setValueAtTime(0.0001, opts.startTime);
    env.gain.linearRampToValueAtTime(opts.gain, opts.startTime + 0.004);
    env.gain.exponentialRampToValueAtTime(0.0001, opts.startTime + opts.duration);

    mod.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(hp);
    hp.connect(env);
    env.connect(dest);

    this.trackSource(carrier, [mod, modGain, hp, env]);
    mod.start(opts.startTime);
    carrier.start(opts.startTime);
    mod.stop(opts.startTime + opts.duration + 0.02);
    carrier.stop(opts.startTime + opts.duration + 0.02);
  }

  /** Critical hit overlay: extra sub-bass thump + crystalline harmonic snap */
  private playCritOverlay(ctx: AudioContext, dest: AudioNode, t: number, scale: number): void {
    // Sub-bass punch
    this.playTone(ctx, dest, {
      type: 'sine',
      startTime: t,
      duration: 0.24,
      freqStart: 96,
      freqEnd: 44,
      gain: 0.34 * scale,
      attack: 0.002,
    });
    // Crystalline fifth/octave snap
    this.playNoiseLayer(ctx, dest, {
      startTime: t,
      duration: 0.055,
      gain: 0.16 * scale,
      noiseType: 'white',
      filterType: 'highpass',
      freqStart: 4200,
      q: 1.5,
      attack: 0.001,
    });
    this.playTone(ctx, dest, {
      type: 'triangle',
      startTime: t + 0.008,
      duration: 0.22,
      freqStart: 1660,
      freqEnd: 1760,
      gain: 0.15 * scale,
      attack: 0.003,
    });
    this.playTone(ctx, dest, {
      type: 'sine',
      startTime: t + 0.018,
      duration: 0.28,
      freqStart: 2489,
      freqEnd: 2637,
      gain: 0.12 * scale,
      attack: 0.004,
    });
  }

  public inferWeaponStyle(opts: PlaySkillCueOptions): PhysicalWeaponStyle {
    if (opts.weaponStyle) return opts.weaponStyle;
    const text = `${opts.skillId ?? ''} ${opts.skillName ?? ''}`.toLowerCase();
    if (
      /bow|crossbow|bolt|arrow|volley|snipe|shot|spear|lance|javelin|pierce|impale|harpoon|needle|dart/.test(
        text
      )
    ) {
      return 'ranged';
    }
    if (
      /hammer|mace|maul|greatsword|coloss|crush|slam|quake|cleaver|axe|smash|jugger|titan|club|bash|rend|sunder|heavy/.test(
        text
      )
    ) {
      return 'heavy';
    }
    return 'slash';
  }

  public resolveProfile(opts: PlaySkillCueOptions): CombatAudioProfile {
    const name = `${opts.skillId ?? ''} ${opts.skillName ?? ''}`.toLowerCase();
    const el = (opts.element ?? '').toLowerCase();
    const status = (opts.statusApplied ?? '').toLowerCase();

    if (
      name.includes('crimson') ||
      name.includes('blood_ward') ||
      name.includes('blood ward') ||
      name.includes('exsanguinat') ||
      name.includes('sanguine') ||
      name.includes('hemorrhag')
    ) {
      return name.includes('detonat') || name.includes('burst') ? 'blood_ward_detonation' : 'bleed';
    }
    if (opts.isHeal) return 'heal';
    if (opts.isWard) return 'ward';
    if (el === 'fire' || el === 'flame' || status === 'burning') return 'fire';
    if (el === 'ice' || el === 'frost' || el === 'water' || status === 'frozen' || status === 'chilled') {
      return 'ice';
    }
    if (el === 'lightning' || el === 'storm' || el === 'wind' || status === 'shocked') {
      return 'lightning';
    }
    if (el === 'shadow' || el === 'void' || el === 'dark' || el === 'necrotic' || status === 'cursed') {
      return 'shadow';
    }
    if (el === 'astral' || el === 'arcane' || el === 'light' || el === 'radiant' || el === 'holy') {
      return 'astral';
    }
    if (el === 'earth' || el === 'nature' || el === 'stone') return 'earth';
    if (el === 'poison' || el === 'venom' || status === 'poisoned') return 'poison';
    if (status === 'bleeding' || name.includes('bleed') || name.includes('lacerat')) return 'bleed';
    if (opts.isBuff) return 'ward';
    return 'physical';
  }

  /**
   * Plays a full 3-layer procedural soundscape for the resolved combat profile,
   * with organic per-hit variation, combo escalation, weapon-style shaping, and crit punch.
   */
  public playProfile(
    profile: CombatAudioProfile,
    opts?: {
      isCrit?: boolean;
      isBoss?: boolean;
      volumeScale?: number;
      weaponStyle?: PhysicalWeaponStyle;
      comboIndex?: number;
    }
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (!this.canTrigger(`profile:${profile}:${opts?.weaponStyle ?? 'std'}`)) return;

    const t = ctx.currentTime + 0.003;
    const isCrit = Boolean(opts?.isCrit);
    const isBoss = Boolean(opts?.isBoss);
    const scale = Math.max(0.2, Math.min(1.5, opts?.volumeScale ?? 1.0)) * (isBoss ? 1.12 : 1.0);
    const v = this.nextVariation(opts?.comboIndex, profile !== 'heal' && profile !== 'ward');
    const tailSend =
      profile === 'astral' || profile === 'ice' || profile === 'lightning' || profile === 'shadow'
        ? 0.42
        : profile === 'fire' || profile === 'blood_ward_detonation'
          ? 0.34
          : 0.22;

    const voice = this.createVoiceOutput(ctx, v.pan, tailSend);
    const dest = voice.input;
    const bossDrop = isBoss ? 0.8 : 1.0;

    switch (profile) {
      case 'physical': {
        const wStyle = opts?.weaponStyle ?? 'slash';
        if (wStyle === 'ranged') {
          // Tight bowstring/shaft snap + whistling zip
          this.playNoiseLayer(ctx, dest, {
            startTime: t,
            duration: 0.045 * v.envMult,
            gain: 0.22 * scale,
            noiseType: 'white',
            filterType: 'bandpass',
            freqStart: 3200 * v.cutoffMult,
            freqEnd: 1400,
            q: 2.8,
            attack: 0.002,
          });
          this.playTone(ctx, dest, {
            type: 'triangle',
            startTime: t,
            duration: 0.13 * v.envMult,
            freqStart: 660 * v.pitchMult * bossDrop,
            freqEnd: 210 * bossDrop,
            gain: 0.24 * scale,
            attack: 0.002,
          });
          // Whistling shaft zip
          this.playNoiseLayer(ctx, dest, {
            startTime: t + 0.015,
            duration: 0.14 * v.envMult,
            gain: 0.16 * scale,
            noiseType: 'white',
            filterType: 'bandpass',
            freqStart: 2700 * v.pitchMult,
            freqEnd: 1200,
            q: 6.5,
            attack: 0.012,
          });
          // Sub-thud on impact
          this.playTone(ctx, dest, {
            type: 'sine',
            startTime: t + 0.04,
            duration: 0.11,
            freqStart: 105,
            freqEnd: 52,
            gain: 0.2 * scale,
            attack: 0.003,
          });
        } else if (wStyle === 'heavy') {
          // Deep sub-impact + low-mid crunch (Mace / Greatsword / Hammer)
          this.playNoiseLayer(ctx, dest, {
            startTime: t,
            duration: 0.14 * v.envMult,
            gain: 0.3 * scale,
            noiseType: 'pink',
            filterType: 'bandpass',
            freqStart: 420 * v.cutoffMult,
            freqEnd: 150,
            q: 1.4,
            attack: 0.003,
          });
          this.playDetunedBody(ctx, dest, {
            type: 'sawtooth',
            startTime: t,
            duration: 0.21 * v.envMult,
            freqStart: 155 * v.pitchMult * bossDrop,
            freqEnd: 54 * bossDrop,
            gain: 0.25 * scale,
            detuneSpread: 14,
            subStart: 102,
            subEnd: 45,
            subGain: 0.34 * scale,
            filterFreq: 720 * v.cutoffMult,
          });
        } else {
          // Slash / Sword / Dagger: crisp air-cut transient + metallic FM shimmer
          this.playNoiseLayer(ctx, dest, {
            startTime: t,
            duration: 0.075 * v.envMult,
            gain: 0.24 * scale,
            noiseType: 'white',
            filterType: 'bandpass',
            freqStart: 3900 * v.cutoffMult,
            freqEnd: 1500,
            q: 2.1,
            attack: 0.002,
          });
          this.playFmMetallic(ctx, dest, {
            startTime: t + 0.006,
            duration: 0.17 * v.envMult,
            carrierFreq: 1120 * v.pitchMult * bossDrop,
            modFreq: 2980 * v.pitchMult,
            modIndex: 420,
            gain: 0.19 * scale,
          });
          this.playDetunedBody(ctx, dest, {
            type: 'triangle',
            startTime: t,
            duration: 0.12 * v.envMult,
            freqStart: 220 * v.pitchMult * bossDrop,
            freqEnd: 88 * bossDrop,
            gain: 0.18 * scale,
            detuneSpread: 8,
            subStart: 95,
            subEnd: 52,
            subGain: 0.22 * scale,
          });
        }
        break;
      }

      case 'bleed': {
        // Sharp crimson slice + wet sub-pulse
        this.playNoiseLayer(ctx, dest, {
          startTime: t,
          duration: 0.095 * v.envMult,
          gain: 0.24 * scale,
          noiseType: 'white',
          filterType: 'bandpass',
          freqStart: 3100 * v.cutoffMult,
          freqEnd: 880,
          q: 3.4,
          attack: 0.002,
        });
        this.playFmMetallic(ctx, dest, {
          startTime: t,
          duration: 0.15,
          carrierFreq: 940 * v.pitchMult,
          modFreq: 2410,
          modIndex: 340,
          gain: 0.14 * scale,
        });
        this.playDetunedBody(ctx, dest, {
          type: 'sawtooth',
          startTime: t + 0.015,
          duration: 0.22 * v.envMult,
          freqStart: 190 * v.pitchMult,
          freqEnd: 74,
          gain: 0.2 * scale,
          detuneSpread: 15,
          subStart: 88,
          subEnd: 46,
          subGain: 0.24 * scale,
          filterFreq: 860,
        });
        break;
      }

      case 'blood_ward_detonation': {
        // Sanguine shockwave: resonant crimson burst + deep sub-drop
        this.playNoiseLayer(ctx, dest, {
          startTime: t,
          duration: 0.28,
          gain: 0.3 * scale,
          noiseType: 'pink',
          filterType: 'bandpass',
          freqStart: 920 * v.cutoffMult,
          freqEnd: 160,
          q: 1.9,
          attack: 0.004,
        });
        this.playDetunedBody(ctx, dest, {
          type: 'sawtooth',
          startTime: t,
          duration: 0.34,
          freqStart: 240 * v.pitchMult,
          freqEnd: 52,
          gain: 0.26 * scale,
          detuneSpread: 18,
          subStart: 108,
          subEnd: 45,
          subGain: 0.36 * scale,
          filterFreq: 1100,
        });
        this.playFmMetallic(ctx, dest, {
          startTime: t + 0.02,
          duration: 0.24,
          carrierFreq: 680 * v.pitchMult,
          modFreq: 1710,
          modIndex: 310,
          gain: 0.14 * scale,
        });
        break;
      }

      case 'fire': {
        // Low-mid band-pass roar + rapid crackle bursts + warm sub ignition
        this.playNoiseLayer(ctx, dest, {
          startTime: t,
          duration: 0.34 * v.envMult,
          gain: 0.32 * scale,
          noiseType: 'pink',
          filterType: 'bandpass',
          freqStart: 240 * v.cutoffMult,
          freqEnd: 640 * v.cutoffMult,
          q: 1.5,
          attack: 0.018,
        });
        // Crackle bursts
        for (let i = 0; i < 3; i++) {
          this.playNoiseLayer(ctx, dest, {
            startTime: t + 0.015 + i * 0.055 + Math.random() * 0.015,
            duration: 0.032,
            gain: (0.17 - i * 0.03) * scale,
            noiseType: 'white',
            filterType: 'highpass',
            freqStart: 2800 + i * 500,
            q: 2.2,
            attack: 0.002,
          });
        }
        this.playDetunedBody(ctx, dest, {
          type: 'sawtooth',
          startTime: t,
          duration: 0.26 * v.envMult,
          freqStart: 145 * v.pitchMult * bossDrop,
          freqEnd: 68 * bossDrop,
          gain: 0.2 * scale,
          detuneSpread: 16,
          subStart: 96,
          subEnd: 48,
          subGain: 0.26 * scale,
          filterFreq: 620,
        });
        break;
      }

      case 'ice': {
        // High crystalline bell partials + sharp glass-shatter transient
        this.playNoiseLayer(ctx, dest, {
          startTime: t,
          duration: 0.085 * v.envMult,
          gain: 0.24 * scale,
          noiseType: 'white',
          filterType: 'highpass',
          freqStart: 3800 * v.cutoffMult,
          q: 2.4,
          attack: 0.002,
        });
        const base = 987.77 * v.pitchMult * (isBoss ? 0.88 : 1);
        const partials = [1.0, 2.02, 2.76, 4.07];
        partials.forEach((ratio, idx) => {
          this.playTone(ctx, dest, {
            type: idx === 0 ? 'triangle' : 'sine',
            startTime: t + idx * 0.012,
            duration: (0.34 - idx * 0.05) * v.envMult,
            freqStart: base * ratio,
            freqEnd: base * ratio * 0.985,
            gain: (0.14 / (idx + 1)) * scale,
            attack: 0.003,
          });
        });
        this.playTone(ctx, dest, {
          type: 'sine',
          startTime: t,
          duration: 0.14,
          freqStart: 88,
          freqEnd: 52,
          gain: 0.16 * scale,
          attack: 0.003,
        });
        break;
      }

      case 'lightning': {
        // High-voltage crackle transient + FM arc + sweeping sub-thunder drop
        this.playNoiseLayer(ctx, dest, {
          startTime: t,
          duration: 0.05,
          gain: 0.3 * scale,
          noiseType: 'white',
          filterType: 'highpass',
          freqStart: 3200 * v.cutoffMult,
          q: 1.6,
          attack: 0.001,
        });
        this.playNoiseLayer(ctx, dest, {
          startTime: t + 0.032,
          duration: 0.14 * v.envMult,
          gain: 0.2 * scale,
          noiseType: 'white',
          filterType: 'bandpass',
          freqStart: 4600,
          freqEnd: 1200,
          q: 4.0,
          attack: 0.002,
        });
        this.playFmMetallic(ctx, dest, {
          startTime: t,
          duration: 0.16,
          carrierFreq: 1480 * v.pitchMult,
          modFreq: 410,
          modIndex: 920,
          gain: 0.18 * scale,
        });
        // Sweeping sub-thunder drop
        this.playDetunedBody(ctx, dest, {
          type: 'sawtooth',
          startTime: t + 0.02,
          duration: 0.36 * v.envMult,
          freqStart: 135 * bossDrop,
          freqEnd: 44,
          gain: 0.22 * scale,
          detuneSpread: 14,
          subStart: 110,
          subEnd: 45,
          subGain: 0.32 * scale,
          filterFreq: 480,
        });
        break;
      }

      case 'earth': {
        // Tectonic sub-rumble + low-mid stone crunch
        this.playNoiseLayer(ctx, dest, {
          startTime: t,
          duration: 0.26 * v.envMult,
          gain: 0.3 * scale,
          noiseType: 'pink',
          filterType: 'bandpass',
          freqStart: 340 * v.cutoffMult,
          freqEnd: 110,
          q: 1.5,
          attack: 0.005,
        });
        this.playNoiseLayer(ctx, dest, {
          startTime: t + 0.025,
          duration: 0.11,
          gain: 0.18 * scale,
          noiseType: 'white',
          filterType: 'bandpass',
          freqStart: 1150 * v.cutoffMult,
          freqEnd: 460,
          q: 2.8,
          attack: 0.002,
        });
        this.playDetunedBody(ctx, dest, {
          type: 'triangle',
          startTime: t,
          duration: 0.32 * v.envMult,
          freqStart: 115 * v.pitchMult * bossDrop,
          freqEnd: 44,
          gain: 0.26 * scale,
          detuneSpread: 12,
          subStart: 88,
          subEnd: 45,
          subGain: 0.36 * scale,
          filterFreq: 420,
        });
        break;
      }

      case 'astral': {
        // Shimmering cosmic fifth/octave chord swell
        const root = 440 * v.pitchMult * (isBoss ? 0.85 : 1);
        const chord = [root, root * 1.5, root * 2.0, root * 2.25];
        this.playNoiseLayer(ctx, dest, {
          startTime: t,
          duration: 0.12,
          gain: 0.11 * scale,
          noiseType: 'white',
          filterType: 'bandpass',
          freqStart: 4200,
          freqEnd: 6200,
          q: 5.0,
          attack: 0.015,
        });
        chord.forEach((freq, idx) => {
          this.playTone(ctx, dest, {
            type: idx % 2 === 0 ? 'sine' : 'triangle',
            startTime: t + idx * 0.016,
            duration: (0.42 - idx * 0.03) * v.envMult,
            freqStart: freq,
            freqEnd: freq * 1.012,
            gain: (0.12 / (1 + idx * 0.28)) * scale,
            attack: 0.022,
            detuneCents: idx % 2 === 0 ? -6 : 6,
          });
        });
        this.playTone(ctx, dest, {
          type: 'sine',
          startTime: t,
          duration: 0.24,
          freqStart: 88,
          freqEnd: 65,
          gain: 0.18 * scale,
          attack: 0.012,
        });
        break;
      }

      case 'shadow': {
        // Detuned dark bass pulse + eerie downward pitch glide
        this.playNoiseLayer(ctx, dest, {
          startTime: t,
          duration: 0.28 * v.envMult,
          gain: 0.2 * scale,
          noiseType: 'pink',
          filterType: 'bandpass',
          freqStart: 740 * v.cutoffMult,
          freqEnd: 180,
          q: 3.6,
          attack: 0.014,
        });
        this.playDetunedBody(ctx, dest, {
          type: 'sawtooth',
          startTime: t,
          duration: 0.36 * v.envMult,
          freqStart: 128 * v.pitchMult * bossDrop,
          freqEnd: 62 * bossDrop,
          gain: 0.24 * scale,
          detuneSpread: 22,
          subStart: 82,
          subEnd: 45,
          subGain: 0.3 * scale,
          filterFreq: 520,
        });
        // Eerie descending phantom glide
        this.playTone(ctx, dest, {
          type: 'triangle',
          startTime: t + 0.02,
          duration: 0.34,
          freqStart: 540 * v.pitchMult,
          freqEnd: 155,
          gain: 0.12 * scale,
          attack: 0.016,
          filterType: 'lowpass',
          filterFreq: 1200,
        });
        break;
      }

      case 'poison': {
        // Acidic sizzling hiss + bubbling resonant sweep
        this.playNoiseLayer(ctx, dest, {
          startTime: t,
          duration: 0.24 * v.envMult,
          gain: 0.22 * scale,
          noiseType: 'white',
          filterType: 'bandpass',
          freqStart: 2200 * v.cutoffMult,
          freqEnd: 3400,
          q: 4.5,
          attack: 0.008,
        });
        this.playDetunedBody(ctx, dest, {
          type: 'triangle',
          startTime: t,
          duration: 0.22,
          freqStart: 320 * v.pitchMult,
          freqEnd: 165,
          gain: 0.16 * scale,
          detuneSpread: 18,
          subStart: 78,
          subEnd: 52,
          subGain: 0.16 * scale,
        });
        break;
      }

      case 'heal': {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, idx) => {
          this.playTone(ctx, dest, {
            type: 'sine',
            startTime: t + idx * 0.045,
            duration: 0.34,
            freqStart: f * (1 + (Math.random() * 0.03 - 0.015)),
            freqEnd: f * 1.01,
            gain: 0.11 * scale,
            attack: 0.016,
          });
        });
        break;
      }

      case 'ward': {
        this.playNoiseLayer(ctx, dest, {
          startTime: t,
          duration: 0.09,
          gain: 0.12 * scale,
          noiseType: 'white',
          filterType: 'bandpass',
          freqStart: 2600,
          freqEnd: 4600,
          q: 4.2,
          attack: 0.005,
        });
        this.playDetunedBody(ctx, dest, {
          type: 'triangle',
          startTime: t,
          duration: 0.3,
          freqStart: 392 * v.pitchMult,
          freqEnd: 587.33 * v.pitchMult,
          gain: 0.15 * scale,
          detuneSpread: 7,
          subStart: 98,
          subEnd: 74,
          subGain: 0.16 * scale,
        });
        break;
      }
    }

    if (isCrit) {
      this.playCritOverlay(ctx, dest, t, scale);
    }

    window.setTimeout(voice.cleanup, 950);
  }

  public playSkillCue(opts: PlaySkillCueOptions): void {
    const profile = this.resolveProfile(opts);
    const weaponStyle = profile === 'physical' ? this.inferWeaponStyle(opts) : opts.weaponStyle;
    this.playProfile(profile, {
      isCrit: opts.isCrit,
      isBoss: opts.isBoss,
      volumeScale: opts.volumeScale,
      weaponStyle,
      comboIndex: opts.comboIndex,
    });
  }

  /** Distinct Parry / Block / Ward Absorb feedback */
  public playParryBlock(kind: 'parry' | 'block' | 'ward', volumeScale = 1.0): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.canTrigger(`defend:${kind}`)) return;

    const t = ctx.currentTime + 0.002;
    const v = this.nextVariation(undefined, false);
    const scale = Math.max(0.25, Math.min(1.4, volumeScale));
    const voice = this.createVoiceOutput(ctx, v.pan, kind === 'block' ? 0.2 : 0.38);
    const dest = voice.input;

    if (kind === 'parry') {
      this.playNoiseLayer(ctx, dest, {
        startTime: t,
        duration: 0.045,
        gain: 0.24 * scale,
        noiseType: 'white',
        filterType: 'highpass',
        freqStart: 3600,
        q: 2.0,
        attack: 0.001,
      });
      this.playFmMetallic(ctx, dest, {
        startTime: t,
        duration: 0.34,
        carrierFreq: 1460 * v.pitchMult,
        modFreq: 3890 * v.pitchMult,
        modIndex: 560,
        gain: 0.22 * scale,
      });
      this.playTone(ctx, dest, {
        type: 'sine',
        startTime: t + 0.01,
        duration: 0.26,
        freqStart: 2217 * v.pitchMult,
        freqEnd: 2180 * v.pitchMult,
        gain: 0.12 * scale,
        attack: 0.003,
      });
    } else if (kind === 'block') {
      this.playNoiseLayer(ctx, dest, {
        startTime: t,
        duration: 0.09,
        gain: 0.26 * scale,
        noiseType: 'pink',
        filterType: 'bandpass',
        freqStart: 520 * v.cutoffMult,
        freqEnd: 180,
        q: 1.6,
        attack: 0.002,
      });
      this.playDetunedBody(ctx, dest, {
        type: 'triangle',
        startTime: t,
        duration: 0.16,
        freqStart: 168 * v.pitchMult,
        freqEnd: 68,
        gain: 0.24 * scale,
        detuneSpread: 10,
        subStart: 94,
        subEnd: 48,
        subGain: 0.32 * scale,
      });
    } else {
      // Ward absorb crystal resonance
      this.playNoiseLayer(ctx, dest, {
        startTime: t,
        duration: 0.075,
        gain: 0.14 * scale,
        noiseType: 'white',
        filterType: 'bandpass',
        freqStart: 3200,
        freqEnd: 5100,
        q: 4.5,
        attack: 0.003,
      });
      this.playTone(ctx, dest, {
        type: 'sine',
        startTime: t,
        duration: 0.24,
        freqStart: 740 * v.pitchMult,
        freqEnd: 987 * v.pitchMult,
        gain: 0.15 * scale,
        attack: 0.005,
      });
      this.playTone(ctx, dest, {
        type: 'triangle',
        startTime: t + 0.015,
        duration: 0.28,
        freqStart: 1108 * v.pitchMult,
        freqEnd: 1480 * v.pitchMult,
        gain: 0.11 * scale,
        attack: 0.008,
      });
    }

    window.setTimeout(voice.cleanup, 750);
  }

  /** Omnimancer 3-Slot Elemental Triad cues (1/3, 2/3, and full 3/3 Convergence Burst) */
  public playTriadCharge(slotsFilled: 1 | 2 | 3): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.canTrigger(`triad:${slotsFilled}`)) return;

    const t = ctx.currentTime + 0.003;
    const voice = this.createVoiceOutput(ctx, 0, slotsFilled === 3 ? 0.5 : 0.34);
    const dest = voice.input;

    if (slotsFilled === 1) {
      this.playTone(ctx, dest, {
        type: 'sine',
        startTime: t,
        duration: 0.26,
        freqStart: 523.25,
        freqEnd: 587.33,
        gain: 0.14,
        attack: 0.008,
      });
      this.playTone(ctx, dest, {
        type: 'triangle',
        startTime: t + 0.03,
        duration: 0.24,
        freqStart: 783.99,
        gain: 0.1,
        attack: 0.01,
      });
    } else if (slotsFilled === 2) {
      [659.25, 987.77, 1318.5].forEach((f, idx) => {
        this.playTone(ctx, dest, {
          type: idx === 1 ? 'triangle' : 'sine',
          startTime: t + idx * 0.028,
          duration: 0.32,
          freqStart: f,
          freqEnd: f * 1.015,
          gain: 0.13 - idx * 0.02,
          attack: 0.008,
        });
      });
    } else {
      // Full 3/3 Elemental Triad Convergence Detonation
      this.playNoiseLayer(ctx, dest, {
        startTime: t,
        duration: 0.26,
        gain: 0.24,
        noiseType: 'white',
        filterType: 'bandpass',
        freqStart: 1800,
        freqEnd: 5600,
        q: 2.4,
        attack: 0.01,
      });
      this.playDetunedBody(ctx, dest, {
        type: 'sawtooth',
        startTime: t,
        duration: 0.44,
        freqStart: 220,
        freqEnd: 440,
        gain: 0.18,
        detuneSpread: 12,
        subStart: 105,
        subEnd: 48,
        subGain: 0.34,
        filterFreq: 1800,
      });
      [523.25, 659.25, 783.99, 1046.5, 1567.98].forEach((f, idx) => {
        this.playTone(ctx, dest, {
          type: idx % 2 === 0 ? 'sine' : 'triangle',
          startTime: t + idx * 0.024,
          duration: 0.56,
          freqStart: f,
          freqEnd: f * 1.01,
          gain: 0.13 - idx * 0.015,
          attack: 0.014,
        });
      });
    }

    window.setTimeout(voice.cleanup, 1100);
  }

  /** 1% HP Standard Realm Battle Yield / Victory fanfare */
  public playStandardRealmYield(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.canTrigger('realm:yield')) return;

    const t = ctx.currentTime + 0.005;
    const voice = this.createVoiceOutput(ctx, 0, 0.48);
    const dest = voice.input;

    // Noble brass fifth foundation
    this.playDetunedBody(ctx, dest, {
      type: 'sawtooth',
      startTime: t,
      duration: 0.72,
      freqStart: 196,
      freqEnd: 196,
      gain: 0.18,
      detuneSpread: 8,
      subStart: 98,
      subEnd: 98,
      subGain: 0.24,
      filterFreq: 980,
    });
    // Ascending radiant chime arpeggio
    [392.0, 493.88, 587.33, 783.99, 1174.66].forEach((f, idx) => {
      this.playTone(ctx, dest, {
        type: idx >= 3 ? 'sine' : 'triangle',
        startTime: t + idx * 0.065,
        duration: 0.58,
        freqStart: f,
        freqEnd: f * 1.006,
        gain: 0.14 - idx * 0.014,
        attack: 0.012,
      });
    });

    window.setTimeout(voice.cleanup, 1400);
  }

  public playBossPhaseTelegraph(isEnrage = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.canTrigger('boss:phase')) return;

    const t = ctx.currentTime + 0.005;
    const voice = this.createVoiceOutput(ctx, 0, 0.44);
    const dest = voice.input;

    this.playNoiseLayer(ctx, dest, {
      startTime: t,
      duration: 0.42,
      gain: isEnrage ? 0.28 : 0.2,
      noiseType: 'pink',
      filterType: 'bandpass',
      freqStart: isEnrage ? 420 : 280,
      freqEnd: isEnrage ? 1150 : 620,
      q: 2.1,
      attack: 0.05,
    });
    this.playDetunedBody(ctx, dest, {
      type: 'sawtooth',
      startTime: t,
      duration: 0.52,
      freqStart: isEnrage ? 128 : 108,
      freqEnd: isEnrage ? 192 : 146,
      gain: 0.24,
      detuneSpread: 18,
      subStart: 78,
      subEnd: 52,
      subGain: 0.32,
      filterFreq: isEnrage ? 1100 : 760,
    });
    window.setTimeout(voice.cleanup, 1100);
  }

  /**
   * Boss / Raid / Realm God Ultimate telegraph scaled dynamically across
   * the discrete [50, 100, 200, 300, 400, 500, 600, 750, 1000]% Max HP pool.
   */
  public playUltimateCharge(maxHpPct: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.canTrigger('ult:charge')) return;

    const t = ctx.currentTime + 0.004;
    const severity = Math.max(0, Math.min(1, (maxHpPct - 50) / 950));
    const dur = 0.45 + severity * 0.45;
    const voice = this.createVoiceOutput(ctx, 0, 0.35 + severity * 0.25);
    const dest = voice.input;

    // Rising ominous roar
    this.playNoiseLayer(ctx, dest, {
      startTime: t,
      duration: dur,
      gain: 0.16 + severity * 0.18,
      noiseType: 'pink',
      filterType: 'bandpass',
      freqStart: 220,
      freqEnd: 780 + severity * 1400,
      q: 2.2 + severity * 1.5,
      attack: dur * 0.35,
    });
    // Detuned horn riser + sub swell
    this.playDetunedBody(ctx, dest, {
      type: 'sawtooth',
      startTime: t,
      duration: dur,
      freqStart: 92 + severity * 18,
      freqEnd: 165 + severity * 165,
      gain: 0.18 + severity * 0.14,
      detuneSpread: 12 + severity * 18,
      subStart: 62,
      subEnd: 88 + severity * 20,
      subGain: 0.24 + severity * 0.14,
      filterFreq: 560 + severity * 950,
    });

    // High lethal tritone warning pulse on 300%+ Ultimates
    if (maxHpPct >= 300) {
      this.playFmMetallic(ctx, dest, {
        startTime: t + dur * 0.42,
        duration: dur * 0.55,
        carrierFreq: 640 + severity * 340,
        modFreq: 910 + severity * 420,
        modIndex: 280 + severity * 420,
        gain: 0.12 + severity * 0.08,
      });
    }

    window.setTimeout(voice.cleanup, Math.ceil((dur + 0.65) * 1000));
  }

  /**
   * Boss / Raid / Realm God Ultimate impact scaled dynamically to the rolled
   * 50%–1000% Max HP threshold and whether the hero actively mitigated/guarded it.
   */
  public playUltimateImpact(
    maxHpPct: number,
    element?: ElementType | string,
    wasMitigated = false
  ): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.canTrigger('ult:impact')) return;

    const t = ctx.currentTime + 0.002;
    const severity = Math.max(0, Math.min(1, (maxHpPct - 50) / 950));
    const voice = this.createVoiceOutput(ctx, 0, 0.42 + severity * 0.22);
    const dest = voice.input;

    // Massive sub-bass seismic drop
    this.playTone(ctx, dest, {
      type: 'sine',
      startTime: t,
      duration: 0.36 + severity * 0.3,
      freqStart: 110,
      freqEnd: 42,
      gain: (wasMitigated ? 0.28 : 0.38) + severity * 0.12,
      attack: 0.002,
    });
    // Broadband impact explosion transient
    this.playNoiseLayer(ctx, dest, {
      startTime: t,
      duration: 0.3 + severity * 0.34,
      gain: (wasMitigated ? 0.22 : 0.34) + severity * 0.1,
      noiseType: 'pink',
      filterType: 'lowpass',
      freqStart: 2200 + severity * 2200,
      freqEnd: 160,
      q: 1.2,
      attack: 0.003,
    });
    // Detuned body shockwave
    this.playDetunedBody(ctx, dest, {
      type: 'sawtooth',
      startTime: t,
      duration: 0.35 + severity * 0.25,
      freqStart: 170 + severity * 75,
      freqEnd: 48,
      gain: 0.22 + severity * 0.1,
      detuneSpread: 18 + severity * 14,
      filterFreq: 900 + severity * 800,
    });

    if (wasMitigated) {
      // Metallic shield/ward deflection ring on top
      this.playParryBlock('parry', 0.85);
    }

    // Layer matching elemental signature
    if (element) {
      const profile = this.resolveProfile({ element });
      if (profile !== 'physical') {
        this.playProfile(profile, {
          isBoss: true,
          isCrit: !wasMitigated && maxHpPct >= 400,
          volumeScale: 0.85,
        });
      }
    }

    window.setTimeout(voice.cleanup, 1300);
  }

  public playThroneChallenge(isDamagePush = false): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.canTrigger('throne:challenge')) return;

    const t = ctx.currentTime + 0.005;
    const voice = this.createVoiceOutput(ctx, 0, 0.45);
    const dest = voice.input;
    const notes = isDamagePush ? [146.83, 220, 293.66, 440, 587.33] : [196, 293.66, 392, 587.33];

    this.playTone(ctx, dest, {
      type: 'sine',
      startTime: t,
      duration: 0.5,
      freqStart: 98,
      freqEnd: 52,
      gain: 0.26,
      attack: 0.01,
    });
    notes.forEach((f, idx) => {
      this.playTone(ctx, dest, {
        type: idx < 2 ? 'sawtooth' : 'triangle',
        startTime: t + idx * 0.055,
        duration: 0.48,
        freqStart: f,
        freqEnd: f * 1.005,
        gain: 0.14 - idx * 0.016,
        attack: 0.012,
        filterType: 'lowpass',
        filterFreq: 1600,
      });
    });

    window.setTimeout(voice.cleanup, 1200);
  }

  public playDamagePushRecord(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.canTrigger('realm:record')) return;

    const t = ctx.currentTime + 0.005;
    const voice = this.createVoiceOutput(ctx, 0, 0.48);
    const dest = voice.input;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
      this.playTone(ctx, dest, {
        type: idx % 2 === 0 ? 'triangle' : 'sine',
        startTime: t + idx * 0.06,
        duration: 0.5,
        freqStart: f,
        freqEnd: f * 1.008,
        gain: 0.13 - idx * 0.014,
        attack: 0.01,
      });
    });

    window.setTimeout(voice.cleanup, 1200);
  }

  /**
   * Dedicated Summon Companion Web Audio cues:
   * - conjure: resonant ethereal summoning chord + shimmer
   * - attack: brisk companion/pack strike flavored by summon element
   * - intercept: protective aether-shield clang + harmonic bell when absorbing/blocking hits
   * - expire: soft descending spirit chime when a summon departs
   */
  public playSummonCue(
    kind: 'conjure' | 'attack' | 'intercept' | 'expire',
    element?: ElementType | string,
    opts?: { isEnemy?: boolean; volumeScale?: number }
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const isEnemy = Boolean(opts?.isEnemy);
    if (!this.canTrigger(`summon:${kind}:${isEnemy ? 'e' : 'h'}`)) return;

    const t = ctx.currentTime + 0.004;
    const scale = Math.max(0.25, Math.min(1.25, opts?.volumeScale ?? (isEnemy ? 0.78 : 0.92)));
    const pan = isEnemy ? 0.24 : -0.22;
    const voice = this.createVoiceOutput(ctx, pan, 0.36);
    const dest = voice.input;
    const pitchBase = isEnemy ? 0.86 : 1.0;

    if (kind === 'conjure') {
      // Ethereal summoning swell + rising harmonic triad
      this.playNoiseLayer(ctx, dest, {
        startTime: t,
        duration: 0.24,
        gain: 0.14 * scale,
        noiseType: 'pink',
        filterType: 'bandpass',
        freqStart: 620 * pitchBase,
        freqEnd: 2400 * pitchBase,
        q: 2.2,
        attack: 0.02,
      });
      const chord = isEnemy ? [220, 277.18, 329.63, 440] : [293.66, 369.99, 440, 587.33];
      chord.forEach((f, idx) => {
        this.playTone(ctx, dest, {
          type: idx % 2 === 0 ? 'triangle' : 'sine',
          startTime: t + idx * 0.036,
          duration: 0.32,
          freqStart: f * 0.96,
          freqEnd: f * 1.02,
          gain: (0.12 - idx * 0.014) * scale,
          attack: 0.01,
        });
      });
      this.playTone(ctx, dest, {
        type: 'sine',
        startTime: t,
        duration: 0.28,
        freqStart: 120 * pitchBase,
        freqEnd: 82 * pitchBase,
        gain: 0.16 * scale,
        attack: 0.012,
      });
    } else if (kind === 'attack') {
      // Snappy companion volley lunge + elemental spark
      this.playNoiseLayer(ctx, dest, {
        startTime: t,
        duration: 0.085,
        gain: 0.18 * scale,
        noiseType: 'white',
        filterType: 'bandpass',
        freqStart: 1900 * pitchBase,
        freqEnd: 740 * pitchBase,
        q: 2.0,
        attack: 0.002,
      });
      this.playDetunedBody(ctx, dest, {
        type: 'triangle',
        startTime: t,
        duration: 0.15,
        freqStart: 420 * pitchBase,
        freqEnd: 175 * pitchBase,
        gain: 0.18 * scale,
        detuneSpread: 14,
        filterFreq: 1600,
        subStart: 105,
        subEnd: 58,
        subGain: 0.14 * scale,
      });
      const elProfile = element ? this.resolveProfile({ element }) : 'physical';
      const elFreq =
        elProfile === 'fire'
          ? 520
          : elProfile === 'ice'
            ? 1240
            : elProfile === 'lightning'
              ? 1560
              : elProfile === 'shadow'
                ? 280
                : elProfile === 'astral'
                  ? 1046
                  : elProfile === 'poison'
                    ? 660
                    : elProfile === 'earth'
                      ? 210
                      : 780;
      this.playTone(ctx, dest, {
        type: elProfile === 'lightning' || elProfile === 'fire' ? 'sawtooth' : 'sine',
        startTime: t + 0.015,
        duration: 0.14,
        freqStart: elFreq * pitchBase,
        freqEnd: elFreq * 0.72 * pitchBase,
        gain: 0.11 * scale,
        attack: 0.003,
        filterType: 'lowpass',
        filterFreq: 2400,
      });
    } else if (kind === 'intercept') {
      // Protective shield-catch metallic resonance + spirit ward chime
      this.playFmMetallic(ctx, dest, {
        startTime: t,
        duration: 0.19,
        carrierFreq: 740 * pitchBase,
        modFreq: 1120,
        modIndex: 260,
        gain: 0.18 * scale,
      });
      this.playTone(ctx, dest, {
        type: 'triangle',
        startTime: t + 0.012,
        duration: 0.24,
        freqStart: 587.33 * pitchBase,
        freqEnd: 880 * pitchBase,
        gain: 0.12 * scale,
        attack: 0.004,
      });
    } else {
      // Expire / depart: soft descending spirit bell
      [587.33, 440, 329.63].forEach((f, idx) => {
        this.playTone(ctx, dest, {
          type: 'sine',
          startTime: t + idx * 0.045,
          duration: 0.24,
          freqStart: f * pitchBase,
          freqEnd: f * 0.92 * pitchBase,
          gain: (0.1 - idx * 0.018) * scale,
          attack: 0.008,
        });
      });
    }

    window.setTimeout(voice.cleanup, 700);
  }

  /**
   * Dedicated Companion Pet Web Audio cues:
   * - attack: lively nimble pet strike + bright elemental zip
   * - buff: uplifting twin bell chime
   * - heal: gentle restorative water/sparkle trill
   * - debuff: sharp staccato hex whistle
   * - tame: celebratory golden bond arpeggio
   */
  public playPetCue(
    kind: 'attack' | 'buff' | 'heal' | 'debuff' | 'tame',
    element?: ElementType | string,
    opts?: { isEnemy?: boolean; volumeScale?: number }
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const isEnemy = Boolean(opts?.isEnemy);
    if (!this.canTrigger(`pet:${kind}:${isEnemy ? 'e' : 'h'}`)) return;

    const t = ctx.currentTime + 0.004;
    const scale = Math.max(0.25, Math.min(1.2, opts?.volumeScale ?? (isEnemy ? 0.72 : 0.88)));
    const pan = isEnemy ? 0.28 : -0.26;
    const voice = this.createVoiceOutput(ctx, pan, 0.28);
    const dest = voice.input;
    const pitchBase = isEnemy ? 0.88 : 1.04;

    if (kind === 'attack') {
      // Quick companion chirp-snap + agile nip
      this.playTone(ctx, dest, {
        type: 'triangle',
        startTime: t,
        duration: 0.075,
        freqStart: 640 * pitchBase,
        freqEnd: 1140 * pitchBase,
        gain: 0.13 * scale,
        attack: 0.002,
      });
      this.playNoiseLayer(ctx, dest, {
        startTime: t + 0.02,
        duration: 0.06,
        gain: 0.14 * scale,
        noiseType: 'white',
        filterType: 'bandpass',
        freqStart: 2800 * pitchBase,
        freqEnd: 1100 * pitchBase,
        q: 2.4,
        attack: 0.001,
      });
      const elProfile = element ? this.resolveProfile({ element }) : 'physical';
      const accentFreq =
        elProfile === 'fire'
          ? 740
          : elProfile === 'ice'
            ? 1480
            : elProfile === 'lightning'
              ? 1760
              : elProfile === 'shadow'
                ? 410
                : elProfile === 'astral'
                  ? 1318
                  : elProfile === 'poison'
                    ? 860
                    : 960;
      this.playTone(ctx, dest, {
        type: 'sine',
        startTime: t + 0.032,
        duration: 0.12,
        freqStart: accentFreq * pitchBase,
        freqEnd: accentFreq * 0.68 * pitchBase,
        gain: 0.12 * scale,
        attack: 0.002,
      });
    } else if (kind === 'heal') {
      // Warm emerald restorative trill
      [659.25, 783.99, 1046.5].forEach((f, idx) => {
        this.playTone(ctx, dest, {
          type: 'sine',
          startTime: t + idx * 0.042,
          duration: 0.22,
          freqStart: f * pitchBase,
          freqEnd: f * 1.015 * pitchBase,
          gain: (0.12 - idx * 0.015) * scale,
          attack: 0.006,
        });
      });
    } else if (kind === 'buff') {
      // Crisp twin rising companion blessing bell
      [523.25, 783.99, 1046.5].forEach((f, idx) => {
        this.playTone(ctx, dest, {
          type: 'triangle',
          startTime: t + idx * 0.045,
          duration: 0.2,
          freqStart: f * pitchBase,
          freqEnd: f * 1.01 * pitchBase,
          gain: (0.11 - idx * 0.012) * scale,
          attack: 0.005,
        });
      });
    } else if (kind === 'debuff') {
      // Sharp descending companion hex whistle
      this.playTone(ctx, dest, {
        type: 'sawtooth',
        startTime: t,
        duration: 0.14,
        freqStart: 920 * pitchBase,
        freqEnd: 410 * pitchBase,
        gain: 0.1 * scale,
        attack: 0.004,
        filterType: 'lowpass',
        filterFreq: 1650,
      });
      this.playTone(ctx, dest, {
        type: 'triangle',
        startTime: t + 0.04,
        duration: 0.14,
        freqStart: 620 * pitchBase,
        freqEnd: 310 * pitchBase,
        gain: 0.09 * scale,
        attack: 0.004,
      });
    } else {
      // Celebratory pet taming bond fanfare
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
        this.playTone(ctx, dest, {
          type: idx % 2 === 0 ? 'triangle' : 'sine',
          startTime: t + idx * 0.05,
          duration: 0.34,
          freqStart: f,
          freqEnd: f * 1.01,
          gain: (0.13 - idx * 0.014) * scale,
          attack: 0.006,
        });
      });
    }

    window.setTimeout(voice.cleanup, 720);
  }
}

export const combatAudio = new ProceduralCombatAudioEngine();

