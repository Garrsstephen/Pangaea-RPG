import { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Infinity as InfinityIcon, Shield, Skull, Swords, X } from '@/src/components/LucideIcons';
import { type ElementType } from '../data/classData';
import type { EnemyTemplate } from '../data/combatData';
import type { LocalForgeEndgameSave } from '../data/forgeEndgameData';
import { computeHeroTotalStats } from '../data/lootData';
import type { HeroBuildState } from '../types/game';
import {
  getTrainingTargetSpriteCanvas,
  preloadTrainingTargetSprites,
  subscribeTrainingTargetSpriteLoad,
  type TrainingEncounterType,
} from '../utils/sprites/trainingTargetSprites';
import { PixelSprite } from './PixelSprite';

export type TrainingArmorPreset = 'unarmored' | 'raid_t10' | 'immortal_pillar';
export type TrainingHealthMode = 'infinite' | 'standard';

export interface BastionTrainingConfig {
  encounterType: TrainingEncounterType;
  healthMode: TrainingHealthMode;
  armorPreset: TrainingArmorPreset;
  allowCrits: boolean;
  weaknessActive: boolean;
}

export const DEFAULT_BASTION_TRAINING_CONFIG: BastionTrainingConfig = {
  encounterType: 'boss',
  healthMode: 'infinite',
  armorPreset: 'raid_t10',
  allowCrits: true,
  weaknessActive: false,
};

export const TRAINING_ARMOR_PRESETS: Record<
  TrainingArmorPreset,
  { label: string; shortLabel: string; def: number; resPct: number }
> = {
  unarmored: {
    label: 'Construct (0 DEF · 0% RES)',
    shortLabel: 'Construct',
    def: 0,
    resPct: 0,
  },
  raid_t10: {
    label: 'Raid Vanguard (320 DEF · 30% RES)',
    shortLabel: 'Raid Vanguard',
    def: 320,
    resPct: 30,
  },
  immortal_pillar: {
    label: 'Immortal Pillar (520 DEF · 45% RES)',
    shortLabel: 'Immortal Pillar',
    def: 520,
    resPct: 45,
  },
};

export interface TrainingEncounterProfile {
  type: TrainingEncounterType;
  label: string;
  targetName: string;
  subtitle: string;
  defaultPreset: TrainingArmorPreset;
  hpMultiplier: number;
  offenseMultiplier: number;
  wardRatio: number;
  ultCadenceTurns: number | null;
  ultElement: ElementType;
  accentHex: string;
  glowBg: string;
  behaviorSummary: string;
}

export const TRAINING_ENCOUNTER_PROFILES: Record<TrainingEncounterType, TrainingEncounterProfile> = {
  monster: {
    type: 'monster',
    label: 'Monster',
    targetName: 'Bastion Runic Construct',
    subtitle: 'Iron-Bound Proving Yard Automaton',
    defaultPreset: 'unarmored',
    hpMultiplier: 1.0,
    offenseMultiplier: 0.72,
    wardRatio: 0,
    ultCadenceTurns: null,
    ultElement: 'physical',
    accentHex: '#38BDF8',
    glowBg: 'radial-gradient(circle at 50% 62%, rgba(56,189,248,0.18), rgba(9,13,22,0) 68%)',
    behaviorSummary:
      'Standard combat pacing with physical strikes and no boss Ultimates — ideal for clean baseline rotation checks.',
  },
  boss: {
    type: 'boss',
    label: 'Boss',
    targetName: 'Obsidian Bastion War-Golem',
    subtitle: 'Heavy Armored Champion Encounter',
    defaultPreset: 'raid_t10',
    hpMultiplier: 4.5,
    offenseMultiplier: 0.95,
    wardRatio: 0.18,
    ultCadenceTurns: 4,
    ultElement: 'fire',
    accentHex: '#F59E0B',
    glowBg: 'radial-gradient(circle at 50% 62%, rgba(245,158,11,0.22), rgba(9,13,22,0) 68%)',
    behaviorSummary:
      'Full boss turn loop with Aegis Ward, status pressure, and telegraphed stepped 50%–1000% Max HP Ultimates every 4 turns.',
  },
  raid: {
    type: 'raid',
    label: 'Raid',
    targetName: 'Abyssal Siege Titan Monolith',
    subtitle: 'Pinnacle Raid Juggernaut Encounter',
    defaultPreset: 'immortal_pillar',
    hpMultiplier: 11.0,
    offenseMultiplier: 1.15,
    wardRatio: 0.32,
    ultCadenceTurns: 3,
    ultElement: 'astral',
    accentHex: '#E11D48',
    glowBg: 'radial-gradient(circle at 50% 62%, rgba(225,29,72,0.24), rgba(9,13,22,0) 68%)',
    behaviorSummary:
      'Heavy Raid Ward barrier, multi-phase overdrive shifts, and stepped 50%–1000% Max HP Raid Ultimates every 3 turns.',
  },
};

function formatNumber(n: number): string {
  return Math.round(n).toLocaleString();
}

export function buildTrainingEnemyTemplate(
  config: BastionTrainingConfig,
  hero: HeroBuildState,
  forgeEndgame?: LocalForgeEndgameSave
): EnemyTemplate {
  const stats = computeHeroTotalStats(hero, forgeEndgame);
  const profile = TRAINING_ENCOUNTER_PROFILES[config.encounterType];
  const armor = TRAINING_ARMOR_PRESETS[config.armorPreset];

  const baseMonsterHp = Math.round(
    (1400 + hero.tier * 1650 + (stats.atk + stats.mag) * 4.4) * (1 + hero.tier * 0.18)
  );
  const standardHp = Math.max(600, Math.round(baseMonsterHp * profile.hpMultiplier));
  const scaledOffense = Math.max(
    45,
    Math.round((48 + hero.tier * 46 + stats.def * 0.42) * profile.offenseMultiplier)
  );
  const heroPrimaryEl: ElementType = stats.mag > stats.atk ? 'astral' : 'physical';

  return {
    id: `bastion_training_${config.encounterType}_${config.healthMode}`,
    name: profile.targetName,
    category: 'Myth',
    faction: 'The Pale Bastion · Proving Altar',
    lore: profile.behaviorSummary,
    biome: 'iceland',
    tier: Math.max(1, hero.tier),
    level: Math.max(1, hero.level),
    isBoss: config.encounterType !== 'monster',
    isInfiniteHp: config.healthMode === 'infinite',
    isImmortalTrial: false,
    hp: config.healthMode === 'infinite' ? Math.max(999_999, standardHp * 20) : standardHp,
    atk: scaledOffense,
    mag: Math.round(scaledOffense * (config.encounterType === 'raid' ? 1.12 : 0.96)),
    def: armor.def,
    spd: Math.max(12, Math.round(stats.spd * (config.encounterType === 'raid' ? 0.92 : 0.82))),
    xpReward: 0,
    goldReward: 0,
    weakness: heroPrimaryEl,
    signatureSkill:
      config.encounterType === 'raid'
        ? {
            name: 'Astral Siege Rupture',
            element: 'astral',
            multiplier: 1.55,
            appliesStatus: 'armor_break',
          }
        : config.encounterType === 'boss'
          ? {
              name: 'Obsidian Bastion Cleave',
              element: 'fire',
              multiplier: 1.4,
              appliesStatus: 'burning',
            }
          : {
              name: 'Runic Piston Slam',
              element: 'physical',
              multiplier: 1.2,
            },
    bossPhases:
      config.encounterType === 'raid'
        ? [
            {
              phase: 2,
              hpThresholdPct: 65,
              title: 'Phase II · Aegis Overdrive',
              mechanic: 'Reinforces Aegis Ward and accelerates Raid cadence.',
              atkBoostPct: 16,
              spdBoost: 8,
            },
            {
              phase: 3,
              hpThresholdPct: 30,
              title: 'Phase III · Monolith Cataclysm',
              mechanic: 'Unleashes peak Raid pressure and heavy astral strikes.',
              atkBoostPct: 30,
              spdBoost: 14,
            },
          ]
        : config.encounterType === 'boss'
          ? [
              {
                phase: 2,
                hpThresholdPct: 50,
                title: 'Phase II · Forged Bulwark',
                mechanic: 'Tempers obsidian plating and sharpens counter strikes.',
                atkBoostPct: 18,
                spdBoost: 6,
              },
            ]
          : undefined,
  };
}

function TrainingTargetPreviewCanvas({
  encounterType,
  accentHex,
}: {
  encounterType: TrainingEncounterType;
  accentHex: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [spriteVersion, setSpriteVersion] = useState(0);

  useEffect(() => {
    preloadTrainingTargetSprites();
    return subscribeTrainingTargetSpriteLoad(() => setSpriteVersion((v) => v + 1));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const sprite = getTrainingTargetSpriteCanvas(encounterType);
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    if (!sprite) return;

    ctx.save();
    ctx.fillStyle = 'rgba(4, 7, 14, 0.72)';
    ctx.beginPath();
    ctx.ellipse(w / 2, h - 18, w * 0.29, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = `${accentHex}75`;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    const drawSize = encounterType === 'raid' ? 196 : encounterType === 'boss' ? 184 : 168;
    const dx = Math.round((w - drawSize) / 2);
    const dy = Math.round(h - drawSize - 16);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite, dx, dy, drawSize, drawSize);
  }, [encounterType, accentHex, spriteVersion]);

  return (
    <canvas
      ref={canvasRef}
      width={224}
      height={224}
      style={{ width: 168, height: 168, imageRendering: 'pixelated' }}
      className="pixelated select-none"
      aria-label={`${TRAINING_ENCOUNTER_PROFILES[encounterType].targetName} 64-bit preview`}
    />
  );
}

export function BastionTrainingEncounterModal({
  isOpen,
  hero,
  forgeEndgame,
  initialConfig = DEFAULT_BASTION_TRAINING_CONFIG,
  onPreviewTargetChange,
  onSummonEncounter,
  onClose,
}: {
  isOpen: boolean;
  hero: HeroBuildState;
  forgeEndgame?: LocalForgeEndgameSave;
  initialConfig?: BastionTrainingConfig;
  onPreviewTargetChange?: (targetType: TrainingEncounterType) => void;
  onSummonEncounter: (config: BastionTrainingConfig) => void;
  onClose: () => void;
}) {
  const [encounterType, setEncounterType] = useState<TrainingEncounterType>(
    initialConfig.encounterType
  );
  const [healthMode, setHealthMode] = useState<TrainingHealthMode>(initialConfig.healthMode);
  const [armorPreset, setArmorPreset] = useState<TrainingArmorPreset>(initialConfig.armorPreset);
  const [allowCrits, setAllowCrits] = useState<boolean>(initialConfig.allowCrits);
  const [weaknessActive, setWeaknessActive] = useState<boolean>(initialConfig.weaknessActive);

  useEffect(() => {
    if (!isOpen) return;
    preloadTrainingTargetSprites();
    setEncounterType(initialConfig.encounterType);
    setHealthMode(initialConfig.healthMode);
    setArmorPreset(initialConfig.armorPreset);
    setAllowCrits(initialConfig.allowCrits);
    setWeaknessActive(initialConfig.weaknessActive);
  }, [isOpen, initialConfig]);

  const currentConfig: BastionTrainingConfig = useMemo(
    () => ({
      encounterType,
      healthMode,
      armorPreset,
      allowCrits,
      weaknessActive,
    }),
    [encounterType, healthMode, armorPreset, allowCrits, weaknessActive]
  );

  const previewTemplate = useMemo(
    () => buildTrainingEnemyTemplate(currentConfig, hero, forgeEndgame),
    [currentConfig, hero, forgeEndgame]
  );

  if (!isOpen) return null;

  const profile = TRAINING_ENCOUNTER_PROFILES[encounterType];
  const armor = TRAINING_ARMOR_PRESETS[armorPreset];
  const standardWard =
    profile.wardRatio > 0 && healthMode === 'standard'
      ? Math.round(previewTemplate.hp * profile.wardRatio)
      : 0;

  const handleSelectType = (nextType: TrainingEncounterType) => {
    setEncounterType(nextType);
    setArmorPreset(TRAINING_ENCOUNTER_PROFILES[nextType].defaultPreset);
    onPreviewTargetChange?.(nextType);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-sm p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Summon Training Encounter"
    >
      <div className="w-full max-w-3xl rounded-2xl bg-[#0D111B] border-2 border-[#34D399]/55 shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col text-slate-100">
        {/* Header */}
        <div className="px-4 py-3 bg-[#121924] border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl border border-[#34D399]/55 bg-[#090D14] flex items-center justify-center shrink-0">
              <PixelSprite sprite="standing_stone_warden" size={34} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                The Pale Bastion · Bastion Training Altar
              </p>
              <h2 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3] truncate">
                Summon Training Encounter
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Summon Training Encounter"
            className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 sm:p-4 space-y-3.5 overflow-y-auto text-xs">
          {/* Row 1: Target Type + Health Mode */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <div className="md:col-span-7 rounded-xl bg-[#131926] border border-white/10 p-3 space-y-2">
              <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Target Type
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {(['monster', 'boss', 'raid'] as TrainingEncounterType[]).map((type) => {
                  const cfg = TRAINING_ENCOUNTER_PROFILES[type];
                  const active = encounterType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => handleSelectType(type)}
                      className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#D4A24C]/22 border-[#D4A24C] text-[#FDE68A]'
                          : 'bg-[#0A0E17] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {type === 'monster' ? (
                        <Swords className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                      ) : type === 'boss' ? (
                        <Flame className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      ) : (
                        <Skull className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      )}
                      <span>{cfg.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="md:col-span-5 rounded-xl bg-[#131926] border border-white/10 p-3 space-y-2">
              <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Health Mode
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setHealthMode('infinite')}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                    healthMode === 'infinite'
                      ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                      : 'bg-[#0A0E17] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <InfinityIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>Infinite HP</span>
                </button>
                <button
                  type="button"
                  onClick={() => setHealthMode('standard')}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                    healthMode === 'standard'
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : 'bg-[#0A0E17] border-white/10 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <span>Standard Health</span>
                </button>
              </div>
            </div>
          </div>

          {/* Row 2: Live 64-Bit Target Preview + Armor & Modifiers */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div
              className="lg:col-span-6 rounded-2xl border p-4 flex flex-col items-center justify-between gap-2.5"
              style={{
                background: `${profile.glowBg}, #090D16`,
                borderColor: `${profile.accentHex}55`,
              }}
            >
              <div className="w-full flex items-baseline justify-between gap-2">
                <div className="min-w-0">
                  <p
                    className="text-[10px] font-mono uppercase tracking-wider font-bold"
                    style={{ color: profile.accentHex }}
                  >
                    {profile.label} Encounter · {armor.shortLabel}
                  </p>
                  <h3 className="text-sm sm:text-base font-display font-bold text-[#F8FAFC] truncate">
                    {profile.targetName}
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-slate-300 tabular-nums shrink-0">
                  {healthMode === 'infinite'
                    ? '∞ HP'
                    : `${formatNumber(previewTemplate.hp)} HP`}
                </span>
              </div>

              <div className="py-1 flex items-center justify-center">
                <TrainingTargetPreviewCanvas
                  encounterType={encounterType}
                  accentHex={profile.accentHex}
                />
              </div>

              <div className="w-full grid grid-cols-3 gap-1.5 font-mono text-[10px] tabular-nums">
                <div className="rounded-md bg-[#111725] border border-white/10 px-2 py-1.5 text-center">
                  <p className="text-slate-400">ATK / MAG</p>
                  <p className="font-bold text-amber-200">
                    {formatNumber(previewTemplate.atk)} / {formatNumber(previewTemplate.mag)}
                  </p>
                </div>
                <div className="rounded-md bg-[#111725] border border-white/10 px-2 py-1.5 text-center">
                  <p className="text-slate-400">DEF / RES</p>
                  <p className="font-bold text-sky-200">
                    {armor.def} · {armor.resPct}%
                  </p>
                </div>
                <div className="rounded-md bg-[#111725] border border-white/10 px-2 py-1.5 text-center">
                  <p className="text-slate-400">ULTIMATE</p>
                  <p className="font-bold text-rose-300">
                    {profile.ultCadenceTurns ? `Every ${profile.ultCadenceTurns}T` : 'None'}
                  </p>
                </div>
              </div>

              <p className="w-full text-[11px] text-slate-300 leading-relaxed">
                {profile.behaviorSummary}
                {standardWard > 0 ? ` Starts with ${formatNumber(standardWard)} Aegis Ward.` : ''}
              </p>
            </div>

            <div className="lg:col-span-6 rounded-xl bg-[#131926] border border-white/10 p-3.5 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Target Armor &amp; Modifiers
                </p>
                <div className="flex flex-col gap-1.5">
                  {(Object.keys(TRAINING_ARMOR_PRESETS) as TrainingArmorPreset[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setArmorPreset(key)}
                      className={`px-3 py-2 rounded-lg border text-left text-xs font-semibold cursor-pointer transition-colors ${
                        armorPreset === key
                          ? 'bg-[#D4A24C]/20 border-[#D4A24C] text-[#FDE68A]'
                          : 'bg-[#0A0E17] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {TRAINING_ARMOR_PRESETS[key].label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setAllowCrits((c) => !c)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-[11px] font-mono font-semibold cursor-pointer transition-colors ${
                      allowCrits
                        ? 'bg-emerald-950/55 border-emerald-400/65 text-emerald-200'
                        : 'bg-[#0A0E17] border-white/10 text-slate-400'
                    }`}
                  >
                    Crits: {allowCrits ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setWeaknessActive((w) => !w)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-lg border text-[11px] font-mono font-semibold cursor-pointer transition-colors ${
                      weaknessActive
                        ? 'bg-purple-950/55 border-purple-400/65 text-purple-200'
                        : 'bg-[#0A0E17] border-white/10 text-slate-400'
                    }`}
                  >
                    Weakness (+35%): {weaknessActive ? 'ON' : 'OFF'}
                  </button>
                </div>
              </div>

              <div className="rounded-lg bg-[#090D16] border border-emerald-400/25 p-3 space-y-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-200">
                  <Shield className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Full Turn-Based Combat Arena</span>
                </div>
                <p className="text-[11px] text-slate-300 leading-relaxed">
                  Test your real skills, stances, Parry/Guard, consumables, and Omnimancer Elemental
                  Triad in live combat. Practice only — zero Firestore leaderboard posts, XP, gold,
                  souls, or loot.
                </p>
              </div>
            </div>
          </div>

          {/* Primary Action Footer */}
          <div className="pt-1 flex flex-wrap items-center justify-between gap-2.5 border-t border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => onSummonEncounter(currentConfig)}
              className="min-h-[42px] px-6 py-2 rounded-lg bg-gradient-to-r from-emerald-600 via-teal-600 to-amber-600 hover:from-emerald-500 hover:via-teal-500 hover:to-amber-500 border border-emerald-300/60 text-white text-sm font-bold inline-flex items-center gap-2 shadow-lg cursor-pointer"
            >
              <Swords className="w-4 h-4 shrink-0" />
              <span>Summon Encounter</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
