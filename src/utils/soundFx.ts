// Gentle Web Audio API retro 8-bit/16-bit synthesized sound effects with live volume & category toggles

export type SoundCategory = 'combat' | 'ui' | 'world';

const MASTER_VOLUME_KEY = 'pangaea_master_vol';
const SFX_VOLUME_KEY = 'pangaea_sfx_vol';
const MAX_CONCURRENT_SFX_VOICES = 10;
const SFX_CATEGORY_KEYS: Record<SoundCategory, string> = {
  combat: 'pangaea_sfx_combat',
  ui: 'pangaea_sfx_ui',
  world: 'pangaea_sfx_world',
};

function readStoredMasterVolumePct(): number {
  try {
    const raw = localStorage.getItem(MASTER_VOLUME_KEY);
    if (raw === null) return 100;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return 100;
    return Math.max(0, Math.min(100, parsed));
  } catch {
    return 100;
  }
}

function readStoredVolumePct(): number {
  try {
    const raw = localStorage.getItem(SFX_VOLUME_KEY);
    if (raw === null) return 85;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return 85;
    return Math.max(0, Math.min(100, parsed));
  } catch {
    return 85;
  }
}

function readStoredCategoryEnabled(category: SoundCategory): boolean {
  try {
    const raw = localStorage.getItem(SFX_CATEGORY_KEYS[category]);
    if (raw === null) return true;
    return raw !== '0' && raw !== 'false';
  } catch {
    return true;
  }
}

class RetroSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private masterVolume = readStoredMasterVolumePct() / 100;
  private volume = readStoredVolumePct() / 100;
  private activeVoices = 0;
  private recentFreqTimestamps = new Map<number, number>();
  private categories: Record<SoundCategory, boolean> = {
    combat: readStoredCategoryEnabled('combat'),
    ui: readStoredCategoryEnabled('ui'),
    world: readStoredCategoryEnabled('world'),
  };
  public muted = false;

  constructor() {
    this.refreshSettings();
  }

  private getEffectiveGain(): number {
    if (this.muted) return 0;
    // Scale 0..100% smoothly; masterVolume * sfxVolume keeps peak headroom safe
    return Math.max(0, Math.min(1.25, this.volume * this.masterVolume * 1.15));
  }

  public refreshSettings() {
    this.masterVolume = readStoredMasterVolumePct() / 100;
    this.volume = readStoredVolumePct() / 100;
    this.categories.combat = readStoredCategoryEnabled('combat');
    this.categories.ui = readStoredCategoryEnabled('ui');
    this.categories.world = readStoredCategoryEnabled('world');
    this.syncMasterGain();
  }

  public setMasterVolumePct(pct: number) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    this.masterVolume = clamped / 100;
    try {
      localStorage.setItem(MASTER_VOLUME_KEY, String(clamped));
    } catch {
      // Ignore storage errors
    }
    this.syncMasterGain();
  }

  public getMasterVolumePct(): number {
    return Math.round(this.masterVolume * 100);
  }

  public setVolumePct(pct: number) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    this.volume = clamped / 100;
    try {
      localStorage.setItem(SFX_VOLUME_KEY, String(clamped));
    } catch {
      // Ignore storage errors
    }
    this.syncMasterGain();
  }

  public getVolumePct(): number {
    return Math.round(this.volume * 100);
  }

  public setCategoryEnabled(category: SoundCategory, enabled: boolean) {
    this.categories[category] = enabled;
    try {
      localStorage.setItem(SFX_CATEGORY_KEYS[category], enabled ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  }

  public isCategoryEnabled(category: SoundCategory): boolean {
    return this.categories[category];
  }

  public getCategoryStates(): Record<SoundCategory, boolean> {
    return { ...this.categories };
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    this.syncMasterGain();
  }

  private syncMasterGain() {
    if (!this.masterGain || !this.ctx) return;
    try {
      this.masterGain.gain.setTargetAtTime(this.getEffectiveGain(), this.ctx.currentTime, 0.02);
    } catch {
      // Ignore audio errors
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || this.volume <= 0.001 || this.masterVolume <= 0.001) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          this.masterGain.gain.setValueAtTime(this.getEffectiveGain(), this.ctx.currentTime);
          this.masterGain.connect(this.ctx.destination);
        }
      } catch {
        this.ctx = null;
        this.masterGain = null;
        return null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.08,
    delay = 0,
    category: SoundCategory = 'combat'
  ) {
    if (!this.categories[category] || this.muted || this.volume <= 0.001 || this.masterVolume <= 0.001) return;
    if (this.activeVoices >= MAX_CONCURRENT_SFX_VOICES) return;
    try {
      const ctx = this.ensureContext();
      if (!ctx || !this.masterGain) return;
      const bucket = Math.round(freq);
      const startAt = ctx.currentTime + delay;
      const prevAt = this.recentFreqTimestamps.get(bucket) ?? -1;
      if (prevAt >= 0 && Math.abs(startAt - prevAt) < 0.016) {
        return;
      }
      this.recentFreqTimestamps.set(bucket, startAt);

      const headroomScale = Math.max(0.45, 1 - this.activeVoices * 0.055);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startAt);
      gain.gain.setValueAtTime(Math.max(0.002, gainVal * headroomScale), startAt);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + duration);
      osc.connect(gain);
      gain.connect(this.masterGain);
      this.activeVoices += 1;
      osc.onended = () => {
        this.activeVoices = Math.max(0, this.activeVoices - 1);
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // Ignore disconnect errors
        }
      };
      osc.start(startAt);
      osc.stop(startAt + duration);
    } catch {
      // Ignore Web Audio errors in restricted browser environments
    }
  }

  playPreviewChime(category: SoundCategory = 'ui') {
    this.playTone(523.25, 0.07, 'triangle', 0.055, 0, category);
    this.playTone(783.99, 0.11, 'sine', 0.05, 0.045, category);
  }

  playUiConfirm() {
    this.playTone(440, 0.05, 'triangle', 0.045, 0, 'ui');
    this.playTone(659.25, 0.08, 'sine', 0.045, 0.035, 'ui');
  }

  playStep() {
    this.playTone(170, 0.05, 'triangle', 0.04, 0, 'world');
  }

  playEncounter() {
    this.playTone(220, 0.09, 'square', 0.06, 0, 'combat');
    this.playTone(330, 0.09, 'square', 0.06, 0.08, 'combat');
    this.playTone(440, 0.14, 'square', 0.07, 0.16, 'combat');
  }

  playHit() {
    this.playTone(140, 0.11, 'sawtooth', 0.07, 0, 'combat');
    this.playTone(95, 0.14, 'triangle', 0.06, 0.05, 'combat');
  }

  playCardPlay(isApex = false) {
    this.playTone(210, 0.06, 'triangle', 0.065, 0, 'combat');
    this.playTone(isApex ? 520 : 390, 0.11, 'sine', 0.06, 0.035, 'combat');
    if (isApex) {
      this.playTone(680, 0.16, 'triangle', 0.065, 0.075, 'combat');
    }
  }

  playSynergy() {
    this.playTone(440, 0.1, 'triangle', 0.08, 0, 'combat');
    this.playTone(587, 0.12, 'triangle', 0.08, 0.07, 'combat');
    this.playTone(880, 0.22, 'sine', 0.09, 0.14, 'combat');
  }

  playObelisk() {
    this.playTone(392, 0.12, 'sine', 0.07, 0, 'world');
    this.playTone(523, 0.14, 'sine', 0.07, 0.1, 'world');
    this.playTone(659, 0.24, 'sine', 0.08, 0.2, 'world');
  }

  playVictory() {
    this.playTone(523, 0.1, 'triangle', 0.07, 0, 'combat');
    this.playTone(659, 0.1, 'triangle', 0.07, 0.1, 'combat');
    this.playTone(784, 0.12, 'triangle', 0.08, 0.2, 'combat');
    this.playTone(1046, 0.28, 'triangle', 0.09, 0.32, 'combat');
  }

  playBloodlustEnrage() {
    this.playTone(88, 0.32, 'sawtooth', 0.09, 0, 'combat');
    this.playTone(62, 0.44, 'sawtooth', 0.09, 0.08, 'combat');
    this.playTone(523, 0.14, 'square', 0.07, 0.12, 'combat');
    this.playTone(740, 0.28, 'square', 0.08, 0.22, 'combat');
  }

  playStanceShift(stance: 'tiger' | 'crane' | 'turtle') {
    if (stance === 'tiger') {
      this.playTone(196, 0.08, 'sawtooth', 0.06, 0, 'combat');
      this.playTone(294, 0.12, 'triangle', 0.07, 0.05, 'combat');
    } else if (stance === 'crane') {
      this.playTone(523, 0.07, 'sine', 0.055, 0, 'combat');
      this.playTone(784, 0.12, 'triangle', 0.06, 0.04, 'combat');
    } else {
      this.playTone(164, 0.1, 'triangle', 0.07, 0, 'combat');
      this.playTone(247, 0.16, 'sine', 0.065, 0.06, 'combat');
    }
  }

  playChiFlurry() {
    this.playTone(320, 0.06, 'triangle', 0.065, 0, 'combat');
    this.playTone(480, 0.07, 'triangle', 0.065, 0.06, 'combat');
    this.playTone(640, 0.09, 'sine', 0.06, 0.12, 'combat');
  }

  playFlowReady() {
    this.playTone(587, 0.09, 'sine', 0.06, 0, 'combat');
    this.playTone(880, 0.15, 'sine', 0.07, 0.07, 'combat');
    this.playTone(1174, 0.2, 'triangle', 0.06, 0.14, 'combat');
  }

  playTrueDamageFinisher() {
    this.playTone(220, 0.12, 'sawtooth', 0.08, 0, 'combat');
    this.playTone(440, 0.12, 'square', 0.07, 0.05, 'combat');
    this.playTone(880, 0.18, 'triangle', 0.085, 0.11, 'combat');
    this.playTone(1318, 0.28, 'sine', 0.08, 0.18, 'combat');
  }

  playRiposte() {
    this.playTone(659, 0.06, 'square', 0.055, 0, 'combat');
    this.playTone(987, 0.11, 'triangle', 0.065, 0.04, 'combat');
  }

  playMeditateChime() {
    this.playTone(432, 0.24, 'sine', 0.055, 0, 'combat');
    this.playTone(648, 0.28, 'sine', 0.045, 0.07, 'combat');
    this.playTone(864, 0.36, 'triangle', 0.04, 0.14, 'combat');
  }

  playSpiritBladeSlash() {
    this.playTone(587, 0.06, 'triangle', 0.06, 0, 'combat');
    this.playTone(880, 0.08, 'sine', 0.06, 0.03, 'combat');
    this.playTone(1318, 0.12, 'triangle', 0.05, 0.065, 'combat');
  }

  playShehaiManifest() {
    this.playTone(392, 0.1, 'sine', 0.06, 0, 'combat');
    this.playTone(587, 0.12, 'triangle', 0.065, 0.05, 'combat');
    this.playTone(784, 0.16, 'sine', 0.07, 0.1, 'combat');
    this.playTone(1174, 0.24, 'sine', 0.06, 0.16, 'combat');
  }

  playCounterFlash() {
    this.playTone(740, 0.055, 'triangle', 0.07, 0, 'combat');
    this.playTone(1108, 0.1, 'sine', 0.07, 0.035, 'combat');
    this.playTone(1480, 0.16, 'triangle', 0.055, 0.075, 'combat');
  }

  playRiposteWard() {
    this.playTone(494, 0.08, 'sine', 0.065, 0, 'combat');
    this.playTone(740, 0.12, 'triangle', 0.065, 0.05, 'combat');
    this.playTone(988, 0.18, 'sine', 0.06, 0.11, 'combat');
  }

  playBowLoose() {
    this.playTone(340, 0.055, 'triangle', 0.065, 0, 'combat');
    this.playTone(520, 0.075, 'sine', 0.055, 0.03, 'combat');
    this.playTone(760, 0.09, 'triangle', 0.04, 0.065, 'combat');
  }

  playCrossbowBolt(hasSynergy = false) {
    this.playTone(190, 0.06, 'sawtooth', 0.075, 0, 'combat');
    this.playTone(460, 0.075, 'square', 0.06, 0.025, 'combat');
    if (hasSynergy) {
      this.playTone(690, 0.11, 'triangle', 0.07, 0.055, 'combat');
      this.playTone(1040, 0.16, 'sine', 0.065, 0.095, 'combat');
    }
  }

  playShrineActivate() {
    this.playTone(523.25, 0.16, 'sine', 0.065, 0, 'world');
    this.playTone(659.25, 0.18, 'triangle', 0.06, 0.08, 'world');
    this.playTone(783.99, 0.22, 'sine', 0.07, 0.16, 'world');
    this.playTone(1046.5, 0.34, 'sine', 0.075, 0.25, 'world');
  }

  playObeliskDiscover() {
    this.playTone(293.66, 0.16, 'triangle', 0.07, 0, 'world');
    this.playTone(440.0, 0.18, 'sine', 0.065, 0.09, 'world');
    this.playTone(587.33, 0.24, 'sine', 0.07, 0.18, 'world');
    this.playTone(880.0, 0.38, 'triangle', 0.065, 0.28, 'world');
  }

  playGauntletAscent() {
    this.playTone(392.0, 0.11, 'triangle', 0.06, 0, 'world');
    this.playTone(493.88, 0.12, 'triangle', 0.065, 0.07, 'world');
    this.playTone(587.33, 0.14, 'sine', 0.07, 0.14, 'world');
    this.playTone(783.99, 0.22, 'sine', 0.075, 0.21, 'world');
    this.playTone(1174.66, 0.32, 'sine', 0.065, 0.29, 'world');
  }

  playBossFloorHorn() {
    this.playTone(110, 0.32, 'sawtooth', 0.075, 0, 'combat');
    this.playTone(146.83, 0.36, 'sawtooth', 0.07, 0.12, 'combat');
    this.playTone(220, 0.48, 'triangle', 0.08, 0.24, 'combat');
    this.playTone(110, 0.52, 'sawtooth', 0.065, 0.36, 'combat');
  }

  playMerchantBell() {
    this.playTone(880, 0.09, 'sine', 0.055, 0, 'world');
    this.playTone(1318.5, 0.16, 'triangle', 0.06, 0.06, 'world');
  }

  playRuneForgeAnvil() {
    this.playTone(185, 0.08, 'square', 0.075, 0, 'world');
    this.playTone(740, 0.14, 'triangle', 0.07, 0.04, 'world');
    this.playTone(1174.66, 0.24, 'sine', 0.075, 0.1, 'world');
    this.playTone(1567.98, 0.34, 'sine', 0.05, 0.17, 'world');
  }

  playSoulHarvest() {
    this.playTone(329.63, 0.14, 'sine', 0.055, 0, 'combat');
    this.playTone(493.88, 0.18, 'triangle', 0.06, 0.08, 'combat');
    this.playTone(659.25, 0.28, 'sine', 0.065, 0.17, 'combat');
  }

  playStygianRiftHum() {
    this.playTone(98.0, 0.38, 'sawtooth', 0.065, 0, 'world');
    this.playTone(146.83, 0.42, 'triangle', 0.065, 0.1, 'world');
    this.playTone(293.66, 0.48, 'sine', 0.055, 0.22, 'world');
  }

  playColosseumGong() {
    this.playTone(130.81, 0.36, 'triangle', 0.09, 0, 'combat');
    this.playTone(196.0, 0.4, 'sawtooth', 0.065, 0.04, 'combat');
    this.playTone(261.63, 0.55, 'sine', 0.075, 0.12, 'combat');
    this.playTone(523.25, 0.3, 'triangle', 0.05, 0.25, 'combat');
  }

  playStrongholdUpgrade() {
    this.playTone(261.63, 0.12, 'triangle', 0.065, 0, 'world');
    this.playTone(329.63, 0.14, 'triangle', 0.065, 0.08, 'world');
    this.playTone(392.0, 0.16, 'triangle', 0.07, 0.16, 'world');
    this.playTone(523.25, 0.3, 'sine', 0.075, 0.24, 'world');
  }

  playLockedLatch() {
    this.playTone(132, 0.055, 'square', 0.06, 0, 'ui');
    this.playTone(76, 0.09, 'triangle', 0.085, 0.025, 'ui');
    this.playTone(290, 0.045, 'sawtooth', 0.035, 0.055, 'ui');
  }

  playBloodMageUnlockChime() {
    this.playTone(110.0, 0.42, 'sawtooth', 0.06, 0, 'world');
    this.playTone(220.0, 0.36, 'triangle', 0.075, 0.06, 'world');
    this.playTone(261.63, 0.38, 'sine', 0.075, 0.14, 'world');
    this.playTone(329.63, 0.44, 'triangle', 0.08, 0.22, 'world');
    this.playTone(440.0, 0.52, 'sine', 0.085, 0.3, 'world');
    this.playTone(659.25, 0.68, 'sine', 0.065, 0.4, 'world');
  }

  playAscensionChord() {
    // Deep brass fifth foundation
    this.playTone(130.81, 0.65, 'sawtooth', 0.065, 0, 'world');
    this.playTone(196.0, 0.65, 'sawtooth', 0.055, 0.03, 'world');
    this.playTone(261.63, 0.68, 'triangle', 0.085, 0.06, 'world');
    // Rising triumphant major triad + astral shimmer
    this.playTone(329.63, 0.72, 'triangle', 0.08, 0.12, 'world');
    this.playTone(392.0, 0.78, 'sine', 0.085, 0.18, 'world');
    this.playTone(523.25, 0.85, 'sine', 0.085, 0.25, 'world');
    this.playTone(659.25, 0.92, 'sine', 0.07, 0.33, 'world');
    this.playTone(783.99, 0.98, 'triangle', 0.06, 0.41, 'world');
    this.playTone(1046.5, 1.15, 'sine', 0.065, 0.5, 'world');
  }

  playRealmAttunementChime() {
    this.playTone(392.0, 0.16, 'sine', 0.065, 0, 'world');
    this.playTone(587.33, 0.2, 'triangle', 0.07, 0.06, 'world');
    this.playTone(783.99, 0.24, 'sine', 0.075, 0.13, 'world');
    this.playTone(1174.66, 0.36, 'sine', 0.08, 0.21, 'world');
    this.playTone(1567.98, 0.48, 'triangle', 0.06, 0.3, 'world');
  }

  playImmortalSealBreak() {
    this.playTone(146.83, 0.32, 'sawtooth', 0.07, 0, 'combat');
    this.playTone(293.66, 0.38, 'triangle', 0.08, 0.06, 'combat');
    this.playTone(440.0, 0.44, 'sine', 0.085, 0.13, 'combat');
    this.playTone(659.25, 0.52, 'triangle', 0.085, 0.2, 'combat');
    this.playTone(880.0, 0.68, 'sine', 0.08, 0.28, 'combat');
  }

  playMultiTargetImpact(opts: {
    mode: 'aoe' | 'cleave' | 'chain' | 'barrage' | 'status';
    isCrit?: boolean;
    hopIndex?: number;
  }) {
    const hop = Math.max(0, Math.min(6, opts.hopIndex ?? 0));
    const critBoost = opts.isCrit ? 1.18 : 1;
    if (opts.mode === 'chain') {
      const baseFreq = 310 + hop * 85;
      this.playTone(baseFreq, 0.07, 'sawtooth', 0.052, 0, 'combat');
      this.playTone(baseFreq * 1.48 * critBoost, 0.095, 'triangle', 0.055, 0.025, 'combat');
      return;
    }
    if (opts.mode === 'cleave') {
      this.playTone(175 + hop * 22, 0.08, 'sawtooth', 0.055, 0, 'combat');
      this.playTone(120 * critBoost, 0.11, 'triangle', 0.048, 0.03, 'combat');
      return;
    }
    if (opts.mode === 'barrage') {
      const baseFreq = 210 + hop * 46;
      this.playTone(baseFreq * critBoost, 0.065, 'triangle', 0.055, 0, 'combat');
      this.playTone(baseFreq * 0.68, 0.085, 'sawtooth', 0.045, 0.025, 'combat');
      if (opts.isCrit) {
        this.playTone(880 + hop * 55, 0.1, 'sine', 0.05, 0.035, 'combat');
      }
      return;
    }
    if (opts.mode === 'status') {
      this.playTone(460 + hop * 40, 0.08, 'sine', 0.042, 0, 'combat');
      this.playTone(620 + hop * 45, 0.11, 'triangle', 0.038, 0.04, 'combat');
      return;
    }
    // True AoE wave impact
    const baseFreq = 155 + hop * 24;
    this.playTone(baseFreq, 0.1, 'sawtooth', 0.052, 0, 'combat');
    this.playTone(baseFreq * 1.5 * critBoost, 0.12, 'triangle', 0.048, 0.035, 'combat');
    if (opts.isCrit) {
      this.playTone(780 + hop * 40, 0.11, 'sine', 0.05, 0.04, 'combat');
    }
  }

  playDangerProximityPulse(isBoss = false) {
    // Low atmospheric heartbeat/drone cue near lurking elites & bosses (automatically gated by muted)
    const root = isBoss ? 68 : 82;
    this.playTone(root, 0.28, 'sine', 0.036, 0, 'world');
    this.playTone(root * 1.5, 0.22, 'triangle', 0.022, 0.09, 'world');
  }
}

export const soundFx = new RetroSoundEngine();
