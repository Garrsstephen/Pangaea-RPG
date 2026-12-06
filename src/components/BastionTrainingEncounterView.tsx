import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Infinity as InfinityIcon, RotateCcw, Shield, Skull, Swords, X } from 'lucide-react';
import { combatAudio } from '../audio/combatAudio';
import { ARCHETYPE_TREES, SKILL_CATALOG, type ElementType } from '../data/classData';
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

type DummyArmorPreset = 'unarmored' | 'raid_t10' | 'immortal_pillar';
type TrainingHealthMode = 'infinite' | 'standard';
type TargetAnimState = 'idle' | 'hit' | 'crit' | 'weakness' | 'ult_charge' | 'ult_impact' | 'defeated';

const DUMMY_ARMOR_PRESETS: Record<
  DummyArmorPreset,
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

const STEPPED_ULTIMATE_MAX_HP_POOL = [50, 100, 200, 300, 400, 500, 600, 750, 1000] as const;

interface EncounterProfile {
  type: TrainingEncounterType;
  label: string;
  targetName: string;
  subtitle: string;
  defaultPreset: DummyArmorPreset;
  hpMultiplier: number;
  wardRatio: number;
  ultCadenceTurns: number | null;
  ultElement: ElementType;
  accentHex: string;
  glowBg: string;
  behaviorSummary: string;
}

const ENCOUNTER_PROFILES: Record<TrainingEncounterType, EncounterProfile> = {
  monster: {
    type: 'monster',
    label: 'Monster',
    targetName: 'Bastion Runic Construct',
    subtitle: 'Iron-Bound Proving Yard Automaton',
    defaultPreset: 'unarmored',
    hpMultiplier: 1.0,
    wardRatio: 0,
    ultCadenceTurns: null,
    ultElement: 'physical',
    accentHex: '#38BDF8',
    glowBg: 'radial-gradient(circle at 50% 62%, rgba(56,189,248,0.18), rgba(9,13,22,0) 68%)',
    behaviorSummary: 'Standard combat cadence · No telegraphed Ultimates · Ideal for baseline rotation tests.',
  },
  boss: {
    type: 'boss',
    label: 'Boss',
    targetName: 'Obsidian Bastion War-Golem',
    subtitle: 'Heavy Armored Champion Encounter',
    defaultPreset: 'raid_t10',
    hpMultiplier: 4.5,
    wardRatio: 0.15,
    ultCadenceTurns: 4,
    ultElement: 'fire',
    accentHex: '#F59E0B',
    glowBg: 'radial-gradient(circle at 50% 62%, rgba(245,158,11,0.22), rgba(9,13,22,0) 68%)',
    behaviorSummary: 'Charges a stepped 50%–1000% Max HP Ultimate every 4th turn · Guard to test mitigation.',
  },
  raid: {
    type: 'raid',
    label: 'Raid',
    targetName: 'Abyssal Siege Titan Monolith',
    subtitle: 'Pinnacle Raid Juggernaut Encounter',
    defaultPreset: 'immortal_pillar',
    hpMultiplier: 11.0,
    wardRatio: 0.3,
    ultCadenceTurns: 3,
    ultElement: 'astral',
    accentHex: '#E11D48',
    glowBg: 'radial-gradient(circle at 50% 62%, rgba(225,29,72,0.24), rgba(9,13,22,0) 68%)',
    behaviorSummary: 'Aegis Ward layer + stepped 50%–1000% Max HP Raid Ultimates every 3 turns + phase shifts.',
  },
};

function formatNumber(n: number): string {
  return Math.round(n).toLocaleString();
}

function rollSteppedUltimatePct(): number {
  return STEPPED_ULTIMATE_MAX_HP_POOL[
    Math.floor(Math.random() * STEPPED_ULTIMATE_MAX_HP_POOL.length)
  ];
}

interface FloatingHitPopup {
  id: number;
  text: string;
  color: string;
  isCrit?: boolean;
}

interface TrainingTargetStageCanvasProps {
  encounterType: TrainingEncounterType;
  animState: TargetAnimState;
  animNonce: number;
  ultChargePct: number | null;
  accentHex: string;
}

function TrainingTargetStageCanvas({
  encounterType,
  animState,
  animNonce,
  ultChargePct,
  accentHex,
}: TrainingTargetStageCanvasProps) {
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

    // Ground pedestal shadow ellipse (crisp dark slate, zero white halo)
    ctx.save();
    ctx.fillStyle = 'rgba(4, 7, 14, 0.72)';
    ctx.beginPath();
    ctx.ellipse(w / 2, h - 18, w * 0.28, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = ultChargePct ? 'rgba(244, 63, 94, 0.75)' : `${accentHex}55`;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    const drawSize = encounterType === 'raid' ? 196 : encounterType === 'boss' ? 184 : 168;
    const dx = Math.round((w - drawSize) / 2);
    const dy = Math.round(h - drawSize - 16);

    ctx.save();
    if (animState === 'defeated') {
      ctx.globalAlpha = 0.28;
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(sprite, dx, dy, drawSize, drawSize);

    // Subtle crisp hit/crit/weakness tint overlay clipped strictly to opaque sprite pixels
    if (
      animState === 'hit' ||
      animState === 'crit' ||
      animState === 'weakness' ||
      animState === 'ult_impact'
    ) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.fillStyle =
        animState === 'crit'
          ? 'rgba(251, 191, 36, 0.36)'
          : animState === 'weakness'
            ? 'rgba(168, 85, 247, 0.38)'
            : animState === 'ult_impact'
              ? 'rgba(244, 63, 94, 0.34)'
              : 'rgba(224, 242, 254, 0.28)';
      ctx.fillRect(dx, dy, drawSize, drawSize);
    }
    ctx.restore();
  }, [encounterType, animState, animNonce, ultChargePct, accentHex, spriteVersion]);

  const transformClass =
    animState === 'crit'
      ? 'scale-105 -translate-y-1.5 translate-x-1.5'
      : animState === 'hit' || animState === 'weakness'
        ? '-translate-x-1.5'
        : animState === 'ult_impact'
          ? 'scale-110 translate-y-1.5'
          : animState === 'ult_charge'
            ? 'scale-[1.03]'
            : animState === 'defeated'
              ? 'translate-y-2 scale-95 grayscale'
              : 'translate-y-0';

  return (
    <canvas
      ref={canvasRef}
      width={224}
      height={224}
      style={{
        width: 176,
        height: 176,
        imageRendering: 'pixelated',
      }}
      className={`pixelated select-none transition-transform duration-150 ${transformClass}`}
      aria-label={`${ENCOUNTER_PROFILES[encounterType].targetName} 64-bit sprite`}
    />
  );
}

export function BastionTrainingEncounterModal({
  isOpen,
  hero,
  forgeEndgame,
  onClose,
}: {
  isOpen: boolean;
  hero: HeroBuildState;
  forgeEndgame?: LocalForgeEndgameSave;
  onClose: () => void;
}) {
  const [encounterType, setEncounterType] = useState<TrainingEncounterType>('boss');
  const [healthMode, setHealthMode] = useState<TrainingHealthMode>('infinite');
  const [preset, setPreset] = useState<DummyArmorPreset>('raid_t10');
  const [allowCrits, setAllowCrits] = useState(true);
  const [weaknessActive, setWeaknessActive] = useState(false);

  const [totalParseDmg, setTotalParseDmg] = useState(0);
  const [turnsSimulated, setTurnsSimulated] = useState(0);
  const [peakHit, setPeakHit] = useState(0);
  const [lastHit, setLastHit] = useState<{
    dmg: number;
    isCrit: boolean;
    skillName: string;
    element: ElementType;
    note?: string;
  } | null>(null);

  const [targetHp, setTargetHp] = useState<number>(0);
  const [targetWard, setTargetWard] = useState<number>(0);
  const [ultChargePct, setUltChargePct] = useState<number | null>(null);
  const [guardActive, setGuardActive] = useState(false);
  const [lastUltBanner, setLastUltBanner] = useState<string | null>(null);
  const [phaseReached, setPhaseReached] = useState<1 | 2 | 3>(1);

  const [animState, setAnimState] = useState<TargetAnimState>('idle');
  const [animNonce, setAnimNonce] = useState(0);
  const [popups, setPopups] = useState<FloatingHitPopup[]>([]);
  const animTimerRef = useRef<number | null>(null);
  const popupIdRef = useRef(1);

  const stats = useMemo(() => computeHeroTotalStats(hero, forgeEndgame), [hero, forgeEndgame]);
  const profile = ENCOUNTER_PROFILES[encounterType];
  const armor = DUMMY_ARMOR_PRESETS[preset];

  const standardMaxHp = useMemo(() => {
    const baseMonsterHp = Math.round(
      (1200 + hero.tier * 1600 + (stats.atk + stats.mag) * 4.2) * (1 + hero.tier * 0.18)
    );
    return Math.max(500, Math.round(baseMonsterHp * profile.hpMultiplier));
  }, [hero.tier, stats.atk, stats.mag, profile.hpMultiplier]);

  const standardMaxWard = useMemo(
    () => (profile.wardRatio > 0 ? Math.round(standardMaxHp * profile.wardRatio) : 0),
    [standardMaxHp, profile.wardRatio]
  );

  const equippedSkillDefs = useMemo(
    () =>
      (hero.equippedActiveSkillIds ?? [])
        .map((id) => SKILL_CATALOG.find((s) => s.id === id))
        .filter((s): s is NonNullable<typeof s> => Boolean(s)),
    [hero.equippedActiveSkillIds]
  );

  const clearTimers = useCallback(() => {
    if (animTimerRef.current !== null) {
      window.clearTimeout(animTimerRef.current);
      animTimerRef.current = null;
    }
  }, []);

  const resetEncounterState = useCallback(
    (nextType: TrainingEncounterType = encounterType, nextHealthMode: TrainingHealthMode = healthMode) => {
      clearTimers();
      const nextProfile = ENCOUNTER_PROFILES[nextType];
      const baseMonsterHp = Math.round(
        (1200 + hero.tier * 1600 + (stats.atk + stats.mag) * 4.2) * (1 + hero.tier * 0.18)
      );
      const nextMaxHp = Math.max(500, Math.round(baseMonsterHp * nextProfile.hpMultiplier));
      const nextMaxWard =
        nextProfile.wardRatio > 0 ? Math.round(nextMaxHp * nextProfile.wardRatio) : 0;

      setTotalParseDmg(0);
      setTurnsSimulated(0);
      setPeakHit(0);
      setLastHit(null);
      setTargetHp(nextHealthMode === 'standard' ? nextMaxHp : nextMaxHp);
      setTargetWard(nextHealthMode === 'standard' ? nextMaxWard : 0);
      setUltChargePct(null);
      setGuardActive(false);
      setLastUltBanner(null);
      setPhaseReached(1);
      setAnimState('idle');
      setPopups([]);
    },
    [clearTimers, encounterType, healthMode, hero.tier, stats.atk, stats.mag]
  );

  useEffect(() => {
    if (!isOpen) {
      clearTimers();
      return;
    }
    preloadTrainingTargetSprites();
    setTargetHp(standardMaxHp);
    setTargetWard(healthMode === 'standard' ? standardMaxWard : 0);
  }, [isOpen, clearTimers, standardMaxHp, standardMaxWard, healthMode]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  if (!isOpen) return null;

  const isTargetDefeated = healthMode === 'standard' && targetHp <= 0;

  const pushPopup = (text: string, color: string, isCrit = false) => {
    const id = popupIdRef.current++;
    setPopups((prev) => [...prev.slice(-3), { id, text, color, isCrit }]);
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 850);
  };

  const triggerTargetAnim = (next: TargetAnimState, holdMs = 260, keepDefeated = false) => {
    clearTimers();
    setAnimState(next);
    setAnimNonce((n) => n + 1);
    if (next === 'defeated' || keepDefeated) return;
    animTimerRef.current = window.setTimeout(() => {
      setAnimState((cur) => (cur === 'defeated' ? 'defeated' : ultChargePct ? 'ult_charge' : 'idle'));
      animTimerRef.current = null;
    }, holdMs);
  };

  const handleSelectEncounterType = (nextType: TrainingEncounterType) => {
    if (nextType === encounterType) return;
    setEncounterType(nextType);
    setPreset(ENCOUNTER_PROFILES[nextType].defaultPreset);
    resetEncounterState(nextType, healthMode);
  };

  const handleSelectHealthMode = (nextMode: TrainingHealthMode) => {
    if (nextMode === healthMode) return;
    setHealthMode(nextMode);
    resetEncounterState(encounterType, nextMode);
  };

  const simulateSkillStrike = (
    skillIndex: number,
    explicitSkillId?: string
  ): { dmg: number; isCrit: boolean; skillName: string; element: ElementType; skillId?: string } => {
    const skill = explicitSkillId
      ? equippedSkillDefs.find((s) => s.id === explicitSkillId)
      : equippedSkillDefs[skillIndex % Math.max(1, equippedSkillDefs.length)];
    const skillName = skill?.name ?? 'Basic Strike';
    const element: ElementType = skill?.element ?? (stats.mag > stats.atk ? 'astral' : 'physical');
    const powerRatio = skill?.powerMultiplier ?? 1.25;
    const isMagic = skill ? skill.skillKind === 'spell' && skill.element !== 'physical' : stats.mag > stats.atk;
    const baseOffense = isMagic ? stats.mag : stats.atk;
    const rawPreMit = Math.max(20, baseOffense * powerRatio * (1 + stats.spd * 0.002));
    const afterDef = Math.max(rawPreMit * 0.3, rawPreMit - armor.def * 0.42);
    const afterRes = afterDef * (1 - armor.resPct / 100) * (weaknessActive ? 1.35 : 1);
    const isCrit = allowCrits && Math.random() * 100 < stats.crit;
    const dmg = Math.max(1, Math.round(afterRes * (isCrit ? 1.75 : 1)));
    return { dmg, isCrit, skillName, element, skillId: skill?.id };
  };

  const advanceEncounterMechanics = (
    nextTurn: number,
    damageDealtNow: number,
    isBurst = false
  ): { defeatedNow: boolean; note?: string } => {
    let defeatedNow = false;
    let note: string | undefined;

    if (healthMode === 'standard') {
      let remDmg = damageDealtNow;
      let nextWard = targetWard;
      if (nextWard > 0) {
        const absorbed = Math.min(nextWard, remDmg);
        nextWard -= absorbed;
        remDmg -= absorbed;
        if (absorbed > 0) {
          combatAudio.playParryBlock('ward', 0.72);
          note = `Ward absorbed ${formatNumber(absorbed)}`;
        }
      }
      const nextHp = Math.max(0, targetHp - remDmg);
      setTargetWard(nextWard);
      setTargetHp(nextHp);

      if (nextHp <= 0) {
        defeatedNow = true;
        setUltChargePct(null);
        setAnimState('defeated');
        combatAudio.playStandardRealmYield();
        pushPopup('TARGET DEFEATED!', '#34D399', true);
        return { defeatedNow, note: 'Target felled — Respawn anytime to parse again.' };
      }

      // Raid Phase Shift telegraph at 65% and 30% HP
      if (encounterType === 'raid') {
        const hpRatio = nextHp / Math.max(1, standardMaxHp);
        if (hpRatio <= 0.3 && phaseReached < 3) {
          setPhaseReached(3);
          combatAudio.playBossPhaseTelegraph(true);
          setLastUltBanner('Phase III Enrage Shift (30% HP) — Siege Titan Overdrive!');
        } else if (hpRatio <= 0.65 && phaseReached < 2) {
          setPhaseReached(2);
          combatAudio.playBossPhaseTelegraph(false);
          setLastUltBanner('Phase II Aegis Shift (65% HP) — Siege Titan Ward Reinforced!');
        }
      }
    }

    // Boss & Raid Stepped 50%–1000% Max HP Ultimate Telegraph / Impact cycle
    if (profile.ultCadenceTurns && !isBurst) {
      if (ultChargePct !== null) {
        const mitigated = guardActive;
        const rawUltDmg = Math.round(hero.maxHp * (ultChargePct / 100));
        const finalSimDmg = mitigated ? Math.round(rawUltDmg * 0.32) : rawUltDmg;
        combatAudio.playUltimateImpact(ultChargePct, profile.ultElement, mitigated);
        setLastUltBanner(
          mitigated
            ? `Guarded ${ultChargePct}% Max HP Ultimate (${formatNumber(rawUltDmg)} → ${formatNumber(finalSimDmg)} simulated)!`
            : `${profile.targetName} unleashed ${ultChargePct}% Max HP Ultimate (${formatNumber(finalSimDmg)} simulated)!`
        );
        pushPopup(
          mitigated ? `ULT ${ultChargePct}% GUARDED` : `ULT ${ultChargePct}% MAX HP!`,
          mitigated ? '#38BDF8' : '#FB7185',
          true
        );
        setUltChargePct(null);
        setGuardActive(false);
        triggerTargetAnim('ult_impact', 320);
      } else if (nextTurn > 0 && nextTurn % profile.ultCadenceTurns === 0) {
        const rolledPct = rollSteppedUltimatePct();
        setUltChargePct(rolledPct);
        combatAudio.playUltimateCharge(rolledPct);
        setLastUltBanner(
          `TELEGRAPH: ${profile.targetName} charging ${rolledPct}% Max HP Ultimate — Guard on next turn!`
        );
        setAnimState('ult_charge');
      }
    }

    return { defeatedNow, note };
  };

  const runSingleHit = (explicitSkillId?: string) => {
    if (isTargetDefeated) return;
    const hit = simulateSkillStrike(turnsSimulated, explicitSkillId);
    const nextTurn = turnsSimulated + 1;

    combatAudio.playSkillCue({
      element: hit.element,
      skillName: hit.skillName,
      skillId: hit.skillId,
      isCrit: hit.isCrit,
      isBoss: encounterType !== 'monster',
      comboIndex: turnsSimulated % 6,
    });

    setTotalParseDmg((d) => d + hit.dmg);
    setTurnsSimulated(nextTurn);
    setPeakHit((p) => Math.max(p, hit.dmg));

    const mech = advanceEncounterMechanics(nextTurn, hit.dmg, false);
    setLastHit({
      dmg: hit.dmg,
      isCrit: hit.isCrit,
      skillName: hit.skillName,
      element: hit.element,
      note: mech.note,
    });

    if (!mech.defeatedNow) {
      pushPopup(
        hit.isCrit ? `CRIT ${formatNumber(hit.dmg)}!` : `-${formatNumber(hit.dmg)}`,
        hit.isCrit ? '#FDE047' : weaknessActive ? '#E879F9' : '#7DD3FC',
        hit.isCrit
      );
      triggerTargetAnim(
        hit.isCrit ? 'crit' : weaknessActive ? 'weakness' : 'hit',
        hit.isCrit ? 300 : 210
      );
    }
  };

  const runSixTurnParse = () => {
    if (isTargetDefeated) return;
    let sum = 0;
    let maxH = 0;
    let last: { dmg: number; isCrit: boolean; skillName: string; element: ElementType; skillId?: string } = {
      dmg: 0,
      isCrit: false,
      skillName: 'Basic Strike',
      element: 'physical',
    };

    for (let i = 0; i < 6; i++) {
      const h = simulateSkillStrike(turnsSimulated + i);
      sum += h.dmg;
      if (h.dmg > maxH) maxH = h.dmg;
      last = h;
    }

    combatAudio.playSkillCue({
      element: last.element,
      skillName: last.skillName,
      skillId: last.skillId,
      isCrit: true,
      isBoss: encounterType !== 'monster',
      comboIndex: 5,
    });

    const nextTurn = turnsSimulated + 6;
    setTotalParseDmg((d) => d + sum);
    setTurnsSimulated(nextTurn);
    setPeakHit((p) => Math.max(p, maxH));

    const mech = advanceEncounterMechanics(nextTurn, sum, true);
    setLastHit({
      dmg: last.dmg,
      isCrit: last.isCrit,
      skillName: `6-Turn Burst (${last.skillName})`,
      element: last.element,
      note: mech.note ?? `Burst total: ${formatNumber(sum)}`,
    });

    if (!mech.defeatedNow) {
      pushPopup(`6T BURST -${formatNumber(sum)}`, '#F59E0B', true);
      triggerTargetAnim('crit', 320);
    }
  };

  const handleToggleGuard = () => {
    const next = !guardActive;
    setGuardActive(next);
    if (next) {
      combatAudio.playParryBlock('block', 0.9);
    }
  };

  const avgDps = turnsSimulated > 0 ? Math.round(totalParseDmg / turnsSimulated) : 0;
  const hpPct =
    healthMode === 'infinite'
      ? 100
      : Math.max(0, Math.min(100, (targetHp / Math.max(1, standardMaxHp)) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/82 backdrop-blur-sm p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Bastion Proving Yard Training Encounter"
    >
      <div className="w-full max-w-4xl rounded-2xl bg-[#0D111B] border-2 border-[#D4A24C]/65 shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col text-slate-100">
        {/* Header */}
        <div className="px-4 py-3 bg-[#151B29] border-b border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl border border-[#D4A24C]/55 bg-[#090D14] flex items-center justify-center shrink-0">
              <PixelSprite sprite="standing_stone_warden" size={34} />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[#FBBF24]">
                The Pale Bastion · Martial Proving Yard · Sandbox Practice
              </p>
              <h2 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3] truncate">
                Bastion Training Encounter
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Bastion Training Encounter"
            className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 flex items-center justify-center text-slate-200 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 sm:p-4 space-y-3.5 overflow-y-auto text-xs">
          {/* Encounter Controls Strip: Encounter Type + Health Mode */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <div className="md:col-span-7 rounded-xl bg-[#131926] border border-white/10 p-3 space-y-2">
              <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                Encounter Type
              </p>
              <div className="grid grid-cols-3 gap-1.5">
                {(['monster', 'boss', 'raid'] as TrainingEncounterType[]).map((type) => {
                  const cfg = ENCOUNTER_PROFILES[type];
                  const active = encounterType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => handleSelectEncounterType(type)}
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
                Target Health Mode
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSelectHealthMode('infinite')}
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
                  onClick={() => handleSelectHealthMode('standard')}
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

          {/* Live 64-Bit Pixel-Art Proving Yard Stage + Metrics */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            {/* Left/Main Arena Stage */}
            <div
              className="lg:col-span-7 rounded-2xl border p-4 flex flex-col justify-between gap-3 relative overflow-hidden"
              style={{
                background: `${profile.glowBg}, #090D16`,
                borderColor: ultChargePct ? 'rgba(244,63,94,0.75)' : `${profile.accentHex}55`,
              }}
            >
              {/* Target Title & HP / Ward Bar */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="min-w-0">
                    <p
                      className="text-[10px] font-mono uppercase tracking-wider font-bold"
                      style={{ color: profile.accentHex }}
                    >
                      {profile.label} Target · {armor.shortLabel} ({armor.def} DEF · {armor.resPct}% RES)
                    </p>
                    <h3 className="text-sm sm:text-base font-display font-bold text-[#F8FAFC] truncate">
                      {profile.targetName}
                    </h3>
                  </div>
                  <span className="text-[11px] font-mono text-slate-300 tabular-nums shrink-0">
                    {healthMode === 'infinite'
                      ? 'HP: ∞ (Unyielding)'
                      : `HP: ${formatNumber(targetHp)} / ${formatNumber(standardMaxHp)}`}
                  </span>
                </div>

                {/* Health Bar */}
                <div className="h-3 rounded-md bg-[#121826] border border-white/15 overflow-hidden relative">
                  <div
                    className="h-full transition-all duration-200"
                    style={{
                      width: `${hpPct}%`,
                      background:
                        healthMode === 'infinite'
                          ? 'linear-gradient(90deg, #0284C7, #38BDF8, #D4A24C)'
                          : encounterType === 'raid'
                            ? 'linear-gradient(90deg, #9F1239, #E11D48)'
                            : encounterType === 'boss'
                              ? 'linear-gradient(90deg, #B45309, #F59E0B)'
                              : 'linear-gradient(90deg, #059669, #34D399)',
                    }}
                  />
                </div>

                {healthMode === 'standard' && standardMaxWard > 0 && (
                  <div className="flex items-center justify-between text-[10px] font-mono text-cyan-300 tabular-nums">
                    <span>Aegis Ward Barrier</span>
                    <span>
                      {formatNumber(targetWard)} / {formatNumber(standardMaxWard)}
                    </span>
                  </div>
                )}
              </div>

              {/* 64-Bit Pixel-Art Target Sprite Display */}
              <div className="relative flex flex-col items-center justify-center py-1 min-h-[190px]">
                {/* Floating Hit Popups */}
                <div className="pointer-events-none absolute top-1 inset-x-0 flex flex-col items-center gap-0.5 z-10">
                  {popups.map((p) => (
                    <span
                      key={p.id}
                      style={{ color: p.color }}
                      className={`font-mono font-extrabold tracking-tight drop-shadow-[0_2px_2px_rgba(0,0,0,0.95)] ${
                        p.isCrit ? 'text-base' : 'text-xs'
                      }`}
                    >
                      {p.text}
                    </span>
                  ))}
                </div>

                <TrainingTargetStageCanvas
                  encounterType={encounterType}
                  animState={animState}
                  animNonce={animNonce}
                  ultChargePct={ultChargePct}
                  accentHex={profile.accentHex}
                />

                {isTargetDefeated && (
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-emerald-300">
                      Target Defeated in {turnsSimulated} Turn{turnsSimulated === 1 ? '' : 's'}!
                    </span>
                    <button
                      type="button"
                      onClick={() => resetEncounterState()}
                      className="min-h-[32px] px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Respawn Target</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Telegraph / Encounter Behavior Footer */}
              <div className="space-y-1">
                {ultChargePct !== null ? (
                  <div className="rounded-lg bg-rose-950/65 border border-rose-400/65 px-3 py-2 text-[11px] font-mono text-rose-100">
                    <strong>ULTIMATE TELEGRAPH ({ultChargePct}% Max HP):</strong>{' '}
                    {profile.targetName} is charging! Toggle <strong>Guard</strong> before striking
                    to test mitigation.
                  </div>
                ) : lastUltBanner ? (
                  <div className="rounded-lg bg-[#151D2F] border border-amber-400/35 px-3 py-1.5 text-[11px] font-mono text-amber-200">
                    {lastUltBanner}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400">{profile.behaviorSummary}</p>
                )}
              </div>
            </div>

            {/* Right Column: Live Metrics + Armor/Modifier Presets */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              {/* 4 Core Metrics */}
              <div className="grid grid-cols-2 gap-2 font-mono tabular-nums">
                <div className="rounded-lg bg-[#141A27] border border-white/10 p-2.5 text-center">
                  <p className="text-[10px] text-slate-400">ATK / MAG</p>
                  <p className="text-sm font-bold text-amber-200">
                    {formatNumber(stats.atk)} / {formatNumber(stats.mag)}
                  </p>
                </div>
                <div className="rounded-lg bg-[#141A27] border border-white/10 p-2.5 text-center">
                  <p className="text-[10px] text-slate-400">CRIT / SPD</p>
                  <p className="text-sm font-bold text-sky-200">
                    {stats.crit}% · {stats.spd}
                  </p>
                </div>
                <div className="rounded-lg bg-[#141A27] border border-white/10 p-2.5 text-center">
                  <p className="text-[10px] text-slate-400">PARSE AVG / TURN</p>
                  <p className="text-sm font-bold text-emerald-300">{formatNumber(avgDps)}</p>
                </div>
                <div className="rounded-lg bg-[#141A27] border border-white/10 p-2.5 text-center">
                  <p className="text-[10px] text-slate-400">PEAK HIT</p>
                  <p className="text-sm font-bold text-rose-300">{formatNumber(peakHit)}</p>
                </div>
              </div>

              {/* Armor & Modifier Presets */}
              <div className="rounded-xl bg-[#131926] border border-white/10 p-3 space-y-2.5 flex-1">
                <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                  Target Armor &amp; Modifiers
                </p>
                <div className="flex flex-col gap-1.5">
                  {(Object.keys(DUMMY_ARMOR_PRESETS) as DummyArmorPreset[]).map((key) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setPreset(key)}
                      className={`px-2.5 py-1.5 rounded-md border text-left text-[11px] font-semibold cursor-pointer transition-colors ${
                        preset === key
                          ? 'bg-[#D4A24C]/20 border-[#D4A24C] text-[#FDE68A]'
                          : 'bg-[#0A0E17] border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      {DUMMY_ARMOR_PRESETS[key].label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setAllowCrits((c) => !c)}
                    className={`px-2.5 py-1 rounded border text-[11px] font-mono cursor-pointer ${
                      allowCrits
                        ? 'bg-emerald-950/50 border-emerald-400/60 text-emerald-200'
                        : 'bg-[#0A0E17] border-white/10 text-slate-400'
                    }`}
                  >
                    Crits: {allowCrits ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setWeaknessActive((w) => !w)}
                    className={`px-2.5 py-1 rounded border text-[11px] font-mono cursor-pointer ${
                      weaknessActive
                        ? 'bg-purple-950/50 border-purple-400/60 text-purple-200'
                        : 'bg-[#0A0E17] border-white/10 text-slate-400'
                    }`}
                  >
                    Elemental Weakness (+35%): {weaknessActive ? 'ON' : 'OFF'}
                  </button>
                </div>

                <p className="text-[10px] font-mono text-slate-400 pt-1 border-t border-white/8">
                  Practice only · Never posts to Firestore leaderboards or grants Realm/Raid loot.
                </p>
              </div>
            </div>
          </div>

          {/* Parse Damage Summary + Combat Actions */}
          <div className="rounded-xl bg-[#090D16] border border-[#D4A24C]/35 p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-mono text-slate-400">
                Total Parse Damage ({turnsSimulated} turn{turnsSimulated === 1 ? '' : 's'})
              </p>
              <p className="text-xl font-mono font-extrabold text-[#FDE68A] tabular-nums">
                {formatNumber(totalParseDmg)}
              </p>
              {lastHit && (
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Last Strike: <strong className="text-white">{lastHit.skillName}</strong> dealt{' '}
                  <strong className={lastHit.isCrit ? 'text-amber-300' : 'text-sky-200'}>
                    {formatNumber(lastHit.dmg)}
                  </strong>
                  {lastHit.isCrit ? ' (CRIT!)' : ''}
                  {lastHit.note ? ` · ${lastHit.note}` : ''}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {profile.ultCadenceTurns && (
                <button
                  type="button"
                  onClick={handleToggleGuard}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    guardActive
                      ? 'bg-sky-500/25 border-sky-400 text-sky-100'
                      : 'bg-[#172033] hover:bg-[#202C45] border-white/15 text-slate-200'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span>{guardActive ? 'Guard Ready' : 'Guard'}</span>
                </button>
              )}
              <button
                type="button"
                disabled={isTargetDefeated}
                onClick={() => runSingleHit()}
                className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#222B3D] hover:bg-[#2C374F] border border-[#D4A24C]/55 text-[#F6E2B3] font-semibold whitespace-nowrap cursor-pointer disabled:opacity-45"
              >
                Strike Dummy (1T)
              </button>
              <button
                type="button"
                disabled={isTargetDefeated}
                onClick={runSixTurnParse}
                className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold whitespace-nowrap cursor-pointer disabled:opacity-45"
              >
                6-Turn Burst Parse
              </button>
              <button
                type="button"
                onClick={() => resetEncounterState()}
                className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 font-semibold whitespace-nowrap cursor-pointer"
              >
                {isTargetDefeated ? 'Respawn' : 'Reset'}
              </button>
            </div>
          </div>

          {/* Clickable Equipped Skill Rotation Bar */}
          <div className="space-y-1.5">
            <p className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
              Test Active Skill ({ARCHETYPE_TREES[hero.archetype].title}) — Click any skill to cast
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {equippedSkillDefs.slice(0, 8).map((sk, idx) => {
                const est = simulateSkillStrike(idx, sk.id);
                return (
                  <button
                    key={sk.id}
                    type="button"
                    disabled={isTargetDefeated}
                    onClick={() => runSingleHit(sk.id)}
                    className="rounded-lg bg-[#141A27] hover:bg-[#1C2436] border border-white/10 hover:border-[#D4A24C]/45 px-3 py-2 flex items-center justify-between gap-2 text-left cursor-pointer disabled:opacity-45 transition-colors"
                  >
                    <span className="font-semibold text-slate-100 truncate">{sk.name}</span>
                    <span className="font-mono text-[11px] text-amber-200 tabular-nums shrink-0">
                      ~{formatNumber(est.dmg)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
