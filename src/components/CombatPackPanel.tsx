import React from 'react';
import {
  STATUS_EFFECT_CATALOG,
  type ActiveStatusEffect,
} from '../data/combatData';
import type { CombatAddUnitState } from '../utils/proximityCombat';
import type { SpriteKey } from '../utils/pixelSprites';
import { PixelSprite } from './PixelSprite';
import { UnifiedStatusSymbol, type UnifiedStatusSymbolId } from './EffectSymbolIcon';
import {
  AlertTriangle,
  ChevronRight,
  Crosshair,
  Crown,
  Eye,
  Shield,
  Skull,
  Swords,
  Users,
} from './LucideIcons';

export interface CombatPackBannerState {
  title: string;
  subtitle?: string;
  tone: 'ambush' | 'reinforcement' | 'incoming';
}

export interface EnemyTargetPopup {
  id: number;
  targetId: string;
  text: string;
  color: string;
  kind?: 'damage' | 'crit' | 'synergy' | 'status' | 'heal' | 'ward' | 'info';
  statusIds?: UnifiedStatusSymbolId[];
  xOffsetPx: number;
  yOffsetPx: number;
  staggerDelayMs: number;
}

export interface EnemyTargetHitState {
  key: number;
  kind: 'physical-hit' | 'magic-hit' | 'status-tick' | 'dodge';
  color: string;
  intensity: number;
}

export interface EnemyTargetAttackState {
  key: number;
  kind: string;
  color?: string;
}

export interface LeadEnemyFormationSummary {
  name: string;
  level: number;
  tier: number;
  sprite: SpriteKey;
  flipX: boolean;
  hp: number;
  maxHp: number;
  ward: number;
  maxWard: number;
  statuses: ActiveStatusEffect[];
  isBoss: boolean;
  isElite: boolean;
  defeated: boolean;
  acting: boolean;
  animClassName?: string;
  spriteBoxRef?: React.RefObject<HTMLDivElement | null>;
  onInspectLead?: () => void;
}

interface CombatPackCompactBarProps {
  lead: LeadEnemyFormationSummary;
  adds: CombatAddUnitState[];
  selectedTargetId: string;
  onCycleTarget: () => void;
  disabled?: boolean;
}

interface CombatEnemyFormationProps {
  lead: LeadEnemyFormationSummary;
  adds: CombatAddUnitState[];
  selectedTargetId: string;
  onSelectTarget: (targetId: string) => void;
  activeActingAddId: string | null;
  isEnemyTurn?: boolean;
  targetPopups: EnemyTargetPopup[];
  targetHitAnims: Record<string, EnemyTargetHitState>;
  targetAttackAnims?: Record<string, EnemyTargetAttackState>;
  dyingTargetIds: Record<string, boolean>;
  registerEnemyTargetRef: (targetId: string, el: HTMLDivElement | null) => void;
  shouldFlipAddSprite: (sprite: SpriteKey) => boolean;
  reduceAnimations?: boolean;
  reduceCameraShake?: boolean;
  vfxQuality?: 'high' | 'balanced' | 'minimal';
  disabled?: boolean;
  leadPopupsNode?: React.ReactNode;
}

export const CombatPackBanner: React.FC<{ banner: CombatPackBannerState | null }> = ({ banner }) => {
  if (!banner) return null;
  const toneClasses =
    banner.tone === 'ambush'
      ? 'border-rose-500/85 bg-rose-950/92 text-rose-100 shadow-[0_0_24px_rgba(244,63,94,0.4)]'
      : banner.tone === 'reinforcement'
        ? 'border-amber-400/85 bg-amber-950/92 text-amber-100 shadow-[0_0_24px_rgba(251,191,36,0.36)]'
        : 'border-sky-400/80 bg-slate-900/92 text-sky-100 shadow-[0_0_20px_rgba(56,189,248,0.3)]';

  return (
    <div
      className={`pointer-events-none mx-auto flex max-w-md items-center gap-2.5 rounded-lg border px-3.5 py-2 backdrop-blur-md transition-all duration-300 ${toneClasses}`}
      role="status"
      aria-live="polite"
    >
      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-300" />
      <div className="min-w-0 leading-tight">
        <div className="text-[11px] font-black uppercase tracking-wider">{banner.title}</div>
        {banner.subtitle && (
          <div className="truncate text-[10px] font-medium opacity-90">{banner.subtitle}</div>
        )}
      </div>
    </div>
  );
};

function formatCompactHp(value: number): string {
  const safe = Math.max(0, Math.round(value));
  if (safe >= 1_000_000) {
    return `${(safe / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (safe >= 10_000) {
    return `${Math.round(safe / 1_000)}k`;
  }
  if (safe >= 1_000) {
    return `${(safe / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return String(safe);
}

/**
 * Slim single-row Pack HUD bar docked cleanly between the top combat strip and arena.
 * Keeps vertical arena space completely open so all enemy sprites render uncropped.
 */
export const CombatPackCompactBar: React.FC<CombatPackCompactBarProps> = ({
  lead,
  adds,
  selectedTargetId,
  onCycleTarget,
  disabled = false,
}) => {
  if (adds.length === 0) return null;

  const arrivedAdds = adds.filter((a) => a.arrived);
  const livingCount = (lead.defeated ? 0 : 1) + arrivedAdds.filter((a) => !a.defeated).length;
  const totalCount = 1 + arrivedAdds.length;
  const selectedIdx =
    selectedTargetId === 'lead'
      ? 1
      : (() => {
          const i = arrivedAdds.findIndex((a) => a.id === selectedTargetId);
          return i >= 0 ? i + 2 : 1;
        })();
  const selectedName =
    selectedTargetId === 'lead'
      ? lead.name
      : adds.find((a) => a.id === selectedTargetId)?.template.name ?? lead.name;

  return (
    <div className="mx-auto flex h-7 w-full max-w-5xl items-center justify-between gap-1.5 rounded-[5px] border border-slate-700/85 bg-[#0D121D] px-2 shadow-sm">
      <div className="flex items-center gap-1.5 min-w-0 flex-1">
        <span className="inline-flex items-center gap-1 text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider text-amber-300 shrink-0 tabular-nums">
          <Users className="h-3 w-3 shrink-0" />
          {totalCount >= 7 ? 'Horde' : 'Pack'} ({livingCount}/{totalCount})
        </span>
        <span className="inline-flex items-center gap-1 rounded border border-amber-500/45 bg-[#1B150B] px-1.5 py-0.5 text-[9px] font-bold text-amber-100 truncate min-w-0 max-w-[140px] sm:max-w-[230px]">
          <Crosshair className="h-2.5 w-2.5 text-amber-300 shrink-0" />
          <span className="text-amber-300 font-mono shrink-0">#{selectedIdx}</span>
          <span className="truncate">{selectedName}</span>
        </span>
      </div>

      <button
        type="button"
        onClick={onCycleTarget}
        disabled={disabled || livingCount <= 1}
        className="inline-flex h-5 items-center gap-1 rounded border border-amber-400/60 bg-[#182032] px-2 text-[9.5px] sm:text-[10px] font-bold text-amber-200 transition hover:border-amber-300 hover:bg-amber-950/60 disabled:cursor-not-allowed disabled:brightness-75 cursor-pointer shrink-0"
        title="Cycle primary target (Tab)"
      >
        <Crosshair className="h-2.5 w-2.5" />
        <span>Next Target</span>
        <span className="hidden sm:inline rounded bg-slate-800 px-1 text-[8px] font-black text-slate-300">TAB</span>
        <ChevronRight className="h-3 w-3" />
      </button>
    </div>
  );
};

interface FormationSlotCoord {
  /** Horizontal offset (% across enemy half, 0 = inner left near center, 100 = outer right) */
  leftPct: number;
  /** Vertical offset (% from bottom of enemy half, higher = further back in depth) */
  bottomPct: number;
  zIndex: number;
}

type FormationDensity = 'standard' | 'compact' | 'micro';

function deterministicSlotNoise(index: number, salt: number): number {
  const n = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return n - Math.floor(n); // [0, 1)
}

function makeHuddleSlot(
  leftPct: number,
  bottomPct: number,
  noiseIdx: number,
  jitterX = 2.6,
  jitterY = 2.2,
  zBonus = 0
): FormationSlotCoord {
  const nx = (deterministicSlotNoise(noiseIdx, 1.37) - 0.5) * 2 * jitterX;
  const ny = (deterministicSlotNoise(noiseIdx, 4.91) - 0.5) * 2 * jitterY;
  const clampedLeft = Math.max(12, Math.min(88, leftPct + nx));
  const clampedBottom = Math.max(2, Math.min(73, bottomPct + ny));
  return {
    leftPct: Math.round(clampedLeft * 10) / 10,
    bottomPct: Math.round(clampedBottom * 10) / 10,
    zIndex: Math.max(6, Math.round(35 - clampedBottom * 0.36 + zBonus)),
  };
}

/**
 * Generates an organic, huddled pack formation anchored around a central/rear-center focal leader slot (index 0).
 * Keeps foes tightly clustered with depth staggering and natural asymmetry rather than a rigid spreadsheet grid.
 */
function buildOrganicHuddleSlots(totalCount: number): FormationSlotCoord[] {
  if (totalCount <= 2) {
    return [
      { leftPct: 58, bottomPct: 21, zIndex: 24 },
      { leftPct: 35, bottomPct: 5, zIndex: 31 },
    ];
  }
  if (totalCount === 3) {
    return [
      { leftPct: 52, bottomPct: 31, zIndex: 24 },
      { leftPct: 31, bottomPct: 6, zIndex: 31 },
      { leftPct: 71, bottomPct: 9, zIndex: 30 },
    ];
  }
  if (totalCount === 4) {
    return [
      { leftPct: 49, bottomPct: 35, zIndex: 23 },
      { leftPct: 29, bottomPct: 5, zIndex: 32 },
      { leftPct: 57, bottomPct: 8, zIndex: 30 },
      { leftPct: 77, bottomPct: 28, zIndex: 25 },
    ];
  }
  if (totalCount <= 6) {
    const slots: FormationSlotCoord[] = [
      { leftPct: 51, bottomPct: 35, zIndex: 24 }, // Centerpiece leader/boss
      makeHuddleSlot(26, 5, 1, 2.2, 1.5),
      makeHuddleSlot(52, 8, 2, 2.2, 1.5),
      makeHuddleSlot(76, 6, 3, 2.2, 1.5),
      makeHuddleSlot(24, 37, 4, 2.2, 1.8),
      makeHuddleSlot(77, 38, 5, 2.2, 1.8),
    ];
    return slots.slice(0, totalCount);
  }
  if (totalCount <= 9) {
    // Centerpiece leader in mid-rear pocket; vanguard crescent in front; flanks & rear crescent hugging around
    const slots: FormationSlotCoord[] = [
      { leftPct: 51, bottomPct: 34, zIndex: 24 },
    ];
    const addPresets: Array<[number, number, number, number]> = [
      [22, 4, 2.4, 1.6],
      [44, 7, 2.2, 1.6],
      [67, 6, 2.2, 1.6],
      [83, 12, 2.0, 1.8],
      [22, 34, 2.4, 2.2],
      [79, 34, 2.4, 2.2],
      [34, 56, 2.6, 2.0],
      [66, 57, 2.6, 2.0],
    ];
    for (let i = 0; i < addPresets.length && slots.length < totalCount; i++) {
      const [lx, by, jx, jy] = addPresets[i];
      slots.push(makeHuddleSlot(lx, by, i + 10, jx, jy));
    }
    return slots;
  }
  if (totalCount <= 14) {
    // Dense mid-large pack with breathing pocket around Lead/Boss at (51, 36)
    const slots: FormationSlotCoord[] = [
      { leftPct: 51, bottomPct: 36, zIndex: 23 },
    ];
    const addPresets: Array<[number, number, number, number]> = [
      // Front vanguard arc (4-5)
      [18, 3, 2.0, 1.4],
      [39, 6, 2.0, 1.4],
      [61, 6, 2.0, 1.4],
      [81, 4, 2.0, 1.4],
      // Left & right mid flankers hugging outside Lead pocket
      [17, 27, 2.2, 2.0],
      [32, 29, 1.8, 2.0],
      [70, 29, 1.8, 2.0],
      [84, 27, 2.2, 2.0],
      // Upper crescent behind Lead
      [25, 56, 2.2, 1.8],
      [44, 59, 2.0, 1.8],
      [63, 58, 2.0, 1.8],
      [80, 55, 2.2, 1.8],
      // Extra vanguard/mid overlap if 14
      [50, 10, 1.8, 1.4],
    ];
    for (let i = 0; i < addPresets.length && slots.length < totalCount; i++) {
      const [lx, by, jx, jy] = addPresets[i];
      slots.push(makeHuddleSlot(lx, by, i + 25, jx, jy));
    }
    return slots;
  }

  // 15 to 20 foes: full cohesive swarming horde rallying around Lead/Boss at (51, 38)
  const slots: FormationSlotCoord[] = [
    { leftPct: 51, bottomPct: 38, zIndex: 22 },
  ];
  const swarmPresets: Array<[number, number, number, number]> = [
    // Front vanguard arc (5)
    [15, 2, 1.8, 1.2],
    [33, 5, 1.8, 1.2],
    [51, 7, 1.8, 1.2],
    [69, 5, 1.8, 1.2],
    [86, 3, 1.8, 1.2],
    // Lower-mid flanking wings leaving centerpiece gap for Boss/Lead (4)
    [15, 23, 2.0, 1.8],
    [30, 25, 1.7, 1.8],
    [72, 25, 1.7, 1.8],
    [86, 23, 2.0, 1.8],
    // Upper-mid arc (5)
    [16, 48, 2.0, 1.8],
    [34, 52, 1.8, 1.8],
    [51, 56, 1.8, 1.6],
    [68, 52, 1.8, 1.8],
    [85, 48, 2.0, 1.8],
    // Rear swarm arc (5)
    [22, 68, 2.0, 1.6],
    [39, 71, 1.8, 1.4],
    [56, 72, 1.8, 1.4],
    [73, 70, 1.8, 1.4],
    [85, 66, 1.8, 1.6],
  ];
  for (let i = 0; i < swarmPresets.length && slots.length < totalCount; i++) {
    const [lx, by, jx, jy] = swarmPresets[i];
    slots.push(makeHuddleSlot(lx, by, i + 45, jx, jy));
  }
  return slots;
}

/**
 * Computes organic huddled formation coordinates inside the enemy half of the arena
 * based on total enemy count (2 to 20 enemies) so every sprite is uncropped, staggered, and clickable.
 */
function getEnemyFormationLayout(totalCount: number): {
  spriteSize: number;
  cardWidthClass: string;
  stageHeightClass: string;
  density: FormationDensity;
  slots: FormationSlotCoord[];
} {
  if (totalCount <= 2) {
    return {
      spriteSize: 82,
      cardWidthClass: 'w-[98px] sm:w-[118px]',
      stageHeightClass: 'h-[205px] sm:h-[245px]',
      density: 'standard',
      slots: buildOrganicHuddleSlots(totalCount),
    };
  }
  if (totalCount === 3) {
    return {
      spriteSize: 72,
      cardWidthClass: 'w-[90px] sm:w-[110px]',
      stageHeightClass: 'h-[215px] sm:h-[255px]',
      density: 'standard',
      slots: buildOrganicHuddleSlots(totalCount),
    };
  }
  if (totalCount === 4) {
    return {
      spriteSize: 64,
      cardWidthClass: 'w-[82px] sm:w-[100px]',
      stageHeightClass: 'h-[225px] sm:h-[268px]',
      density: 'standard',
      slots: buildOrganicHuddleSlots(totalCount),
    };
  }
  if (totalCount <= 6) {
    return {
      spriteSize: 54,
      cardWidthClass: 'w-[74px] sm:w-[92px]',
      stageHeightClass: 'h-[238px] sm:h-[278px]',
      density: 'standard',
      slots: buildOrganicHuddleSlots(totalCount),
    };
  }
  if (totalCount <= 9) {
    return {
      spriteSize: 44,
      cardWidthClass: 'w-[64px] sm:w-[80px]',
      stageHeightClass: 'h-[266px] sm:h-[314px]',
      density: 'compact',
      slots: buildOrganicHuddleSlots(totalCount),
    };
  }
  if (totalCount <= 12) {
    return {
      spriteSize: 36,
      cardWidthClass: 'w-[56px] sm:w-[68px]',
      stageHeightClass: 'h-[286px] sm:h-[336px]',
      density: 'compact',
      slots: buildOrganicHuddleSlots(totalCount),
    };
  }
  if (totalCount <= 16) {
    return {
      spriteSize: 31,
      cardWidthClass: 'w-[50px] sm:w-[62px]',
      stageHeightClass: 'h-[304px] sm:h-[354px]',
      density: 'micro',
      slots: buildOrganicHuddleSlots(totalCount),
    };
  }
  return {
    spriteSize: 28,
    cardWidthClass: 'w-[46px] sm:w-[56px]',
    stageHeightClass: 'h-[312px] sm:h-[364px]',
    density: 'micro',
    slots: buildOrganicHuddleSlots(totalCount),
  };
}

/**
 * Renders ALL enemies (Lead + up to 19 pulled Adds = 20 total) across the entire enemy half
 * with full uncropped pixel-art sprites, larger bosses, turn-clarity fading for inactive foes,
 * fixed-height opaque unit pills, non-shifting ACTING/TARGET reticles, and generous touch targets.
 */
export const CombatEnemyFormation: React.FC<CombatEnemyFormationProps> = ({
  lead,
  adds,
  selectedTargetId,
  onSelectTarget,
  activeActingAddId,
  isEnemyTurn = false,
  targetPopups,
  targetHitAnims,
  targetAttackAnims,
  dyingTargetIds,
  registerEnemyTargetRef,
  shouldFlipAddSprite,
  reduceAnimations = false,
  reduceCameraShake = false,
  vfxQuality = 'high',
  disabled = false,
  leadPopupsNode,
}) => {
  const visibleAdds = adds.filter((a) => a.arrived);
  const totalCount = 1 + visibleAdds.length;
  const layout = getEnemyFormationLayout(totalCount);
  const isCompact = layout.density === 'compact';
  const isMicro = layout.density === 'micro';

  const anyEnemyActing = Boolean(
    isEnemyTurn &&
      (lead.acting ||
        (activeActingAddId && visibleAdds.some((a) => a.id === activeActingAddId && !a.defeated)))
  );

  const renderStatusDots = (statuses: ActiveStatusEffect[]) => {
    if (!statuses || statuses.length === 0) return null;
    if (isCompact || isMicro) {
      return (
        <div className="pointer-events-none absolute -top-1 -right-1 z-20 flex items-center gap-0.5 rounded bg-[#070B12] border border-slate-700/80 px-0.5 py-[1px]">
          {statuses.slice(0, 2).map((st) => {
            const meta = STATUS_EFFECT_CATALOG[st.id];
            return (
              <span
                key={st.id}
                style={{ backgroundColor: meta?.colorHex ?? '#94A3B8' }}
                className="h-1.5 w-1.5 rounded-full"
                title={`${meta?.label ?? st.id} (${st.turnsLeft}T)`}
              />
            );
          })}
          {statuses.length > 2 && (
            <span className="text-[6px] font-mono font-bold leading-none text-slate-300">
              +{statuses.length - 2}
            </span>
          )}
        </div>
      );
    }
    return (
      <div className="mt-0.5 flex items-center justify-center gap-0.5 overflow-hidden">
        {statuses.slice(0, 2).map((st) => {
          const meta = STATUS_EFFECT_CATALOG[st.id];
          return (
            <span
              key={st.id}
              className={`rounded border px-0.5 py-0 text-[7px] font-bold uppercase leading-tight whitespace-nowrap ${
                meta?.badgeClass ?? 'border-slate-700 bg-slate-950 text-slate-200'
              }`}
              title={`${meta?.label ?? st.id} (${st.turnsLeft}T)`}
            >
              {(meta?.label ?? st.id).slice(0, 3)} {st.turnsLeft}
            </span>
          );
        })}
        {statuses.length > 2 && (
          <span className="rounded border border-slate-700 bg-slate-950 px-0.5 text-[7px] font-bold text-slate-300">
            +{statuses.length - 2}
          </span>
        )}
      </div>
    );
  };

  interface FormationUnitDescriptor {
    id: string;
    isLead: boolean;
    turnOrderNum: number;
    name: string;
    level: number;
    tier: number;
    sprite: SpriteKey;
    flipX: boolean;
    hp: number;
    maxHp: number;
    ward: number;
    maxWard: number;
    statuses: ActiveStatusEffect[];
    isBoss: boolean;
    isElite: boolean;
    defeated: boolean;
    acting: boolean;
    animClassName?: string;
    hitAnim?: EnemyTargetHitState;
    attackAnim?: EnemyTargetAttackState;
  }

  const getHitAnimClass = (hitAnim?: EnemyTargetHitState): string => {
    if (!hitAnim) return '';
    if (hitAnim.kind === 'dodge') return 'animate-sprite-dodge-right';
    if (hitAnim.kind === 'status-tick') return 'animate-sprite-status';
    if (reduceCameraShake) return '';
    return 'animate-sprite-hit-enemy';
  };

  const getAttackAnimClass = (attackAnim?: EnemyTargetAttackState): string => {
    if (!attackAnim || reduceAnimations) return '';
    if (attackAnim.kind === 'sanctuary-cast') return 'animate-sprite-cast-lift';
    if (attackAnim.kind === 'dodge') return 'animate-sprite-dodge-right';
    if (attackAnim.kind === 'guard') return 'animate-sprite-guard';
    if (attackAnim.kind === 'idle') return '';
    return 'animate-sprite-lunge-left';
  };

  const units: FormationUnitDescriptor[] = [
    {
      id: 'lead',
      isLead: true,
      turnOrderNum: 1,
      name: lead.name,
      level: lead.level,
      tier: lead.tier,
      sprite: lead.sprite,
      flipX: lead.flipX,
      hp: lead.hp,
      maxHp: lead.maxHp,
      ward: lead.ward,
      maxWard: lead.maxWard,
      statuses: lead.statuses,
      isBoss: lead.isBoss,
      isElite: lead.isElite,
      defeated: lead.defeated,
      acting: lead.acting,
      animClassName: lead.animClassName,
      hitAnim: targetHitAnims['lead'],
      attackAnim: targetAttackAnims?.['lead'],
    },
    ...visibleAdds.map((add, idx) => ({
      id: add.id,
      isLead: false,
      turnOrderNum: idx + 2,
      name: add.template.name,
      level: add.level,
      tier: add.template.tier,
      sprite: add.entity.sprite,
      flipX: shouldFlipAddSprite(add.entity.sprite),
      hp: add.hp,
      maxHp: add.maxHp,
      ward: add.ward,
      maxWard: add.maxWard,
      statuses: add.statuses,
      isBoss: Boolean(add.entity.isBoss || add.template.isBoss),
      isElite: add.isElite,
      defeated: add.defeated,
      acting: activeActingAddId === add.id,
      hitAnim: targetHitAnims[add.id],
      attackAnim: targetAttackAnims?.[add.id],
    })),
  ];

  return (
    <div
      className={`relative flex-1 min-w-0 w-full ${layout.stageHeightClass} overflow-visible select-none`}
    >
      {units.map((unit, idx) => {
        // If a non-lead Boss is present while lead isn't a Boss, give the Boss the centerpiece huddle slot (slot 0)
        const centerpieceBossIdx =
          !units[0]?.isBoss ? units.findIndex((u) => !u.isLead && u.isBoss) : -1;
        const slotIdx =
          centerpieceBossIdx > 0
            ? idx === 0
              ? centerpieceBossIdx
              : idx === centerpieceBossIdx
                ? 0
                : idx
            : idx;
        const slot = layout.slots[slotIdx] ?? {
          leftPct: Math.min(88, 16 + (slotIdx % 5) * 17),
          bottomPct: Math.min(72, Math.floor(slotIdx / 5) * 22 + 3),
          zIndex: 14,
        };
        const isDyingHold = Boolean(dyingTargetIds[unit.id]);
        const visuallyDefeated = unit.defeated && !isDyingHold;
        const isSelected = selectedTargetId === unit.id && !unit.defeated;
        const isActiveAttacker = Boolean(unit.acting && !unit.defeated);
        const isBeingHit = Boolean(unit.hitAnim) || isDyingHold;
        const shouldFadeInactive =
          anyEnemyActing && !isActiveAttacker && !isBeingHit && !unit.defeated;

        const hpPct =
          unit.maxHp > 0 ? Math.max(0, Math.min(100, (unit.hp / unit.maxHp) * 100)) : 0;
        const wardPct =
          unit.maxWard > 0 ? Math.max(0, Math.min(100, (unit.ward / unit.maxWard) * 100)) : 0;

        // Bosses are visibly larger than standard mobs even inside crowded 15–20 foe packs
        const unitSpriteSize = unit.isBoss
          ? Math.min(118, Math.max(Math.round(layout.spriteSize * 1.42), layout.spriteSize + 14))
          : unit.isElite
            ? Math.min(104, Math.max(Math.round(layout.spriteSize * 1.18), layout.spriteSize + 6))
            : layout.spriteSize;

        const unitPopups = targetPopups.filter((p) => p.targetId === unit.id);
        const idleFloatClass = reduceAnimations
          ? ''
          : totalCount >= 10
            ? 'animate-float-subtle'
            : 'animate-float-slow';
        const isLeadNonIdle =
          unit.isLead &&
          Boolean(unit.animClassName) &&
          unit.animClassName !== 'animate-float-slow';
        const isIdleBreathing =
          !isDyingHold &&
          !visuallyDefeated &&
          !unit.attackAnim &&
          !unit.hitAnim &&
          !isLeadNonIdle;
        const unitHitClass = isDyingHold
          ? 'animate-sprite-defeat'
          : unit.attackAnim
            ? getAttackAnimClass(unit.attackAnim)
            : unit.hitAnim
              ? getHitAnimClass(unit.hitAnim)
              : isLeadNonIdle
                ? unit.animClassName ?? ''
                : !visuallyDefeated
                  ? idleFloatClass
                  : '';
        const idleDelaySec = -(
          ((idx * 0.53 + (unit.id.charCodeAt(0) % 7) * 0.21) % 3.0)
        ).toFixed(2);
        const idleDurationSec = (
          (totalCount >= 10 ? 2.95 : 2.55) +
          (idx % 4) * 0.24
        ).toFixed(2);
        const showAttackFlashOverlay =
          Boolean(unit.attackAnim) &&
          !reduceAnimations &&
          vfxQuality !== 'minimal';
        const showHitFlashOverlay =
          Boolean(unit.hitAnim) &&
          unit.hitAnim?.kind !== 'dodge' &&
          !reduceAnimations &&
          vfxQuality !== 'minimal';

        const baseSlotZ = unit.isBoss ? slot.zIndex + 2 : slot.zIndex;
        const resolvedZIndex = isActiveAttacker
          ? 45
          : unit.hitAnim || isDyingHold
            ? 42
            : isSelected
              ? 38
              : baseSlotZ;

        return (
          <div
            key={`formation-unit-${unit.id}`}
            style={{
              left: `${slot.leftPct}%`,
              bottom: `${slot.bottomPct}%`,
              zIndex: resolvedZIndex,
            }}
            className="absolute -translate-x-1/2 flex flex-col items-center overflow-visible transition-all duration-300 ease-out"
          >
            {/* Lead Enemy legacy popups anchored right over the Lead */}
            {unit.isLead && leadPopupsNode}

            {/* Queued Per-Target Floating Damage, Crit, Synergy, & Status Popups */}
            {unitPopups.map((p) => {
              const clampedX =
                slot.leftPct >= 75
                  ? Math.max(-28, Math.min(2, p.xOffsetPx))
                  : slot.leftPct <= 22
                    ? Math.max(-4, Math.min(24, p.xOffsetPx))
                    : Math.max(-18, Math.min(18, p.xOffsetPx));
              const clampedY =
                slot.bottomPct >= 58
                  ? Math.max(-14, Math.min(12, p.yOffsetPx))
                  : Math.max(-34, Math.min(8, p.yOffsetPx));
              const isHighlighted =
                p.kind === 'crit' ||
                p.kind === 'synergy' ||
                p.kind === 'status' ||
                p.kind === 'heal' ||
                p.kind === 'ward';
              return (
                <div
                  key={p.id}
                  style={{
                    transform: `translate3d(${clampedX}px, ${clampedY}px, 0)`,
                  }}
                  className="pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 z-50"
                >
                  <span
                    style={{
                      color: p.color,
                      ...(isHighlighted
                        ? {
                            borderColor: `${p.color}CC`,
                            boxShadow: `0 0 12px ${p.color}55`,
                          }
                        : { borderColor: `${p.color}77` }),
                      ...(p.staggerDelayMs > 0
                        ? { animationDelay: `${p.staggerDelayMs}ms` }
                        : {}),
                    }}
                    className={`inline-flex items-center gap-1 whitespace-nowrap rounded-[4px] border bg-[#0B090A]/96 px-1.5 py-0.5 font-mono font-extrabold tabular-nums shadow-lg animate-float-damage drop-shadow-[0_2px_3px_rgba(0,0,0,0.96)] ${
                      p.kind === 'crit' || p.kind === 'synergy'
                        ? 'text-[10.5px] sm:text-xs scale-[1.06]'
                        : p.kind === 'status'
                          ? 'text-[9px] sm:text-[10px]'
                          : 'text-[9.5px] sm:text-[10.5px]'
                    }`}
                  >
                    {p.statusIds?.map((stId) => (
                      <UnifiedStatusSymbol
                        key={stId}
                        statusId={stId}
                        colorHex={p.color}
                        className="w-3 h-3 shrink-0"
                      />
                    ))}
                    <span>{p.text}</span>
                  </span>
                </div>
              );
            })}

            {/* Clickable Sprite & Ground Ring (Generous Mobile Tap Target) */}
            <div
              role="button"
              tabIndex={unit.defeated ? -1 : 0}
              aria-disabled={unit.defeated || disabled}
              onClick={(e) => {
                e.stopPropagation();
                if (!unit.defeated && !disabled) {
                  onSelectTarget(unit.id);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!unit.defeated && !disabled) onSelectTarget(unit.id);
                }
              }}
              title={
                unit.defeated
                  ? `${unit.name} (Slain)`
                  : `Target ${unit.name} (Lv.${unit.level} · Tier ${unit.tier}) — ${Math.round(unit.hp)}/${Math.round(unit.maxHp)} HP`
              }
              style={
                {
                  ...(unit.hitAnim?.color
                    ? { '--fx-color': unit.hitAnim.color }
                    : unit.attackAnim?.color
                      ? { '--fx-color': unit.attackAnim.color }
                      : {}),
                  ...(isIdleBreathing && !reduceAnimations
                    ? {
                        animationDelay: `${idleDelaySec}s`,
                        animationDuration: `${idleDurationSec}s`,
                      }
                    : {}),
                } as React.CSSProperties
              }
              className={`group relative min-w-[46px] min-h-[46px] flex flex-col items-center justify-end rounded-xl transition-all duration-300 overflow-visible ${
                visuallyDefeated
                  ? 'cursor-default opacity-25 grayscale'
                  : unit.defeated
                    ? 'cursor-default opacity-100'
                    : isActiveAttacker
                      ? 'cursor-pointer opacity-100 scale-[1.06]'
                      : shouldFadeInactive
                        ? 'cursor-pointer opacity-45 brightness-75 scale-[0.95]'
                        : 'cursor-pointer opacity-100 hover:scale-[1.04]'
              } ${unitHitClass}`}
            >
              {/* Non-Shifting Overlay ACTING / TARGET Reticle Pill */}
              {!unit.defeated && (isSelected || isActiveAttacker) && (
                <div className="pointer-events-none absolute -top-3.5 left-1/2 -translate-x-1/2 z-30 whitespace-nowrap">
                  {isActiveAttacker ? (
                    <span
                      className={`inline-flex items-center gap-0.5 rounded bg-rose-600 border border-rose-300/75 px-1.5 py-[1px] font-black uppercase tracking-wider text-white shadow-[0_2px_8px_rgba(244,63,94,0.85)] leading-none ${
                        isMicro ? 'text-[7px]' : 'text-[8px]'
                      }`}
                    >
                      <Swords className={isMicro ? 'h-2 w-2' : 'h-2.5 w-2.5'} />
                      {isMicro ? 'ACT' : 'ACTING'}
                    </span>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-0.5 rounded bg-amber-400 border border-amber-200 px-1.5 py-[1px] font-black uppercase tracking-wider text-slate-950 shadow-[0_2px_8px_rgba(251,191,36,0.85)] leading-none ${
                        isMicro ? 'text-[7px]' : 'text-[8px]'
                      }`}
                    >
                      <Crosshair className={isMicro ? 'h-2 w-2' : 'h-2.5 w-2.5'} />
                      {isMicro ? 'TGT' : 'TARGET'}
                    </span>
                  )}
                </div>
              )}

              {/* Uncropped Crisp Pixel-Art Sprite (Exact Anchor Box for Multi-Target Spell VFX) */}
              <div
                ref={(el) => {
                  registerEnemyTargetRef(unit.id, el);
                  if (unit.isLead && lead.spriteBoxRef) {
                    (lead.spriteBoxRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
                  }
                }}
                className={`relative z-10 flex items-center justify-center [image-rendering:pixelated] rounded-xl p-0.5 transition-all ${
                  isActiveAttacker
                    ? 'ring-2 ring-rose-500 shadow-[0_0_18px_rgba(244,63,94,0.65)] bg-rose-500/15'
                    : isSelected
                      ? 'ring-2 ring-amber-400 shadow-[0_0_16px_rgba(251,191,36,0.5)] bg-amber-500/10'
                      : unit.isBoss && !unit.defeated
                        ? 'ring-2 ring-amber-400/80 shadow-[0_0_16px_rgba(245,158,11,0.4)] bg-amber-500/10'
                        : unit.isElite && !unit.defeated
                          ? 'ring-1 ring-amber-500/55'
                          : ''
                }`}
              >
                <PixelSprite
                  sprite={unit.sprite}
                  size={unitSpriteSize}
                  showAura={Boolean((unit.isBoss || unit.isElite) && !visuallyDefeated)}
                  flipX={unit.flipX}
                  className="block max-w-none shrink-0 [image-rendering:pixelated]"
                />
                {!unit.defeated && (isCompact || isMicro) && renderStatusDots(unit.statuses)}
                {showAttackFlashOverlay && unit.attackAnim && (
                  <div
                    key={`atk-flash-${unit.id}-${unit.attackAnim.key}`}
                    aria-hidden="true"
                    style={{
                      background: `radial-gradient(circle at center, ${(unit.attackAnim.color ?? '#F43F5E')}66 0%, transparent 72%)`,
                      boxShadow: `0 0 18px ${unit.attackAnim.color ?? '#F43F5E'}99`,
                    }}
                    className="pointer-events-none absolute -inset-1 z-20 rounded-xl animate-ping [animation-duration:320ms] [animation-iteration-count:1]"
                  />
                )}
                {showHitFlashOverlay && unit.hitAnim && (
                  <div
                    key={`hit-flash-${unit.id}-${unit.hitAnim.key}`}
                    aria-hidden="true"
                    style={{
                      background: `radial-gradient(circle at center, #FFFFFFCC 0%, ${unit.hitAnim.color}88 42%, transparent 74%)`,
                      boxShadow: `0 0 ${Math.round(18 * unit.hitAnim.intensity)}px ${unit.hitAnim.color}AA`,
                      opacity: Math.min(0.92, 0.55 + unit.hitAnim.intensity * 0.35),
                    }}
                    className="pointer-events-none absolute -inset-1.5 z-20 rounded-xl animate-ping [animation-duration:280ms] [animation-iteration-count:1]"
                  />
                )}
              </div>

              {/* Ground Contact Shadow & Target/Turn Ring */}
              <div className="relative z-0 -mt-1 flex items-center justify-center">
                {!unit.defeated && isSelected && (
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute rounded-full border-2 border-amber-400/90 shadow-[0_0_12px_rgba(251,191,36,0.65)] ${
                      isMicro ? 'h-2 w-10' : isCompact ? 'h-2.5 w-12' : 'h-3.5 w-18'
                    }`}
                  />
                )}
                {!unit.defeated && isActiveAttacker && (
                  <div
                    aria-hidden="true"
                    className={`pointer-events-none absolute rounded-full border-2 border-rose-500/90 animate-arena-turn-ring shadow-[0_0_14px_rgba(244,63,94,0.75)] ${
                      isMicro ? 'h-2 w-10' : isCompact ? 'h-2.5 w-12' : 'h-3.5 w-18'
                    }`}
                  />
                )}
                <div
                  aria-hidden="true"
                  style={{
                    background:
                      'radial-gradient(ellipse at center, rgba(4,6,11,0.88) 0%, rgba(4,6,11,0.42) 65%, transparent 100%)',
                  }}
                  className={
                    unit.isBoss
                      ? 'h-3 w-18 rounded-full'
                      : isMicro
                        ? 'h-1.5 w-8 rounded-full'
                        : isCompact
                          ? 'h-2 w-11 rounded-full'
                          : 'h-2.5 w-15 rounded-full'
                  }
                />
              </div>

              {/* Fixed-Height Compact Enemy Pill: Zero Text Collision & Clean Opaque Contrast */}
              <div
                className={`relative z-20 mt-0.5 overflow-hidden ${
                  unit.isBoss && (isCompact || isMicro)
                    ? 'w-[72px] sm:w-[88px]'
                    : layout.cardWidthClass
                } ${
                  isMicro ? 'h-[23px] px-1 py-0.5' : isCompact ? 'h-[26px] px-1 py-0.5' : 'px-1.5 py-1'
                } rounded-[5px] border shadow-md flex flex-col justify-between ${
                  unit.defeated
                    ? 'border-slate-800 bg-[#07090F]'
                    : isActiveAttacker
                      ? 'border-rose-400 bg-[#230912]'
                      : isSelected
                        ? 'border-amber-400 bg-[#0A0E17]'
                        : unit.isBoss
                          ? 'border-amber-400/90 bg-[#1B1307]'
                          : unit.isElite
                            ? 'border-amber-600/80 bg-[#190B12]'
                            : 'border-slate-600/85 bg-[#0A0E17]'
                }`}
              >
                {/* Row 1: #Index + Name + Optional Boss/Inspect */}
                <div className="flex items-center justify-between gap-0.5 leading-none min-w-0">
                  <div className="flex items-center gap-0.5 min-w-0 flex-1">
                    <span
                      className={`rounded bg-slate-800 font-mono font-black text-amber-300 shrink-0 ${
                        isMicro ? 'px-0.5 text-[6px]' : 'px-0.5 text-[7px]'
                      }`}
                    >
                      #{unit.turnOrderNum}
                    </span>
                    {(unit.isBoss || unit.isElite) && (
                      <Crown
                        className={`shrink-0 ${unit.isBoss ? 'text-amber-300' : 'text-amber-400'} ${
                          isMicro ? 'h-2 w-2' : 'h-2.5 w-2.5'
                        }`}
                      />
                    )}
                    <span
                      className={`truncate font-bold min-w-0 ${
                        unit.isBoss
                          ? 'text-amber-200'
                          : unit.isElite
                            ? 'text-amber-300'
                            : 'text-slate-100'
                      } ${
                        isMicro
                          ? 'text-[6.5px] sm:text-[7.5px]'
                          : isCompact
                            ? 'text-[7px] sm:text-[8px]'
                            : 'text-[8.5px] sm:text-[9.5px]'
                      }`}
                    >
                      {unit.name}
                    </span>
                  </div>
                  {unit.isLead && lead.onInspectLead && !unit.defeated && !isMicro && !isCompact ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        lead.onInspectLead?.();
                      }}
                      title="Inspect enemy stats & buffs"
                      className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-amber-300 shrink-0 cursor-pointer"
                    >
                      <Eye className="h-2.5 w-2.5" />
                    </button>
                  ) : unit.defeated ? (
                    <Skull
                      className={`shrink-0 text-slate-400 ${isMicro ? 'h-2 w-2' : 'h-2.5 w-2.5'}`}
                    />
                  ) : !isMicro && !isCompact ? (
                    <span className="text-[7px] font-mono font-semibold text-slate-400 shrink-0">
                      T{unit.tier}
                    </span>
                  ) : null}
                </div>

                {/* Row 2: HP Bar + Non-Colliding Compact HP Value */}
                <div className="flex items-center gap-1 min-w-0">
                  <div
                    className={`flex-1 min-w-0 overflow-hidden rounded-full bg-slate-800 ${
                      isMicro ? 'h-1' : 'h-1.5'
                    }`}
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        unit.isBoss
                          ? 'bg-gradient-to-r from-amber-500 via-rose-500 to-amber-300'
                          : unit.isLead
                            ? 'bg-gradient-to-r from-rose-600 to-rose-400'
                            : 'bg-gradient-to-r from-orange-600 to-amber-400'
                      }`}
                      style={{ width: `${hpPct}%` }}
                    />
                  </div>
                  <span
                    className={`font-mono font-bold tabular-nums shrink-0 leading-none ${
                      unit.defeated ? 'text-slate-500' : 'text-slate-200'
                    } ${isMicro ? 'text-[6px]' : isCompact ? 'text-[6.5px]' : 'text-[7.5px]'}`}
                  >
                    {unit.defeated
                      ? 'OUT'
                      : isMicro || isCompact
                        ? formatCompactHp(unit.hp)
                        : `${formatCompactHp(unit.hp)}/${formatCompactHp(unit.maxHp)}`}
                  </span>
                </div>

                {/* Optional Slim Ward Line (Only Shown When Ward > 0) */}
                {unit.ward > 0 && !unit.defeated && (
                  <div className="mt-[1px] flex items-center gap-0.5">
                    <Shield className="h-1.5 w-1.5 text-sky-400 shrink-0" />
                    <div className="h-[2.5px] flex-1 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-sky-400 transition-all duration-300"
                        style={{ width: `${wardPct}%` }}
                      />
                    </div>
                  </div>
                )}

                {!unit.defeated && !isCompact && !isMicro && renderStatusDots(unit.statuses)}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

