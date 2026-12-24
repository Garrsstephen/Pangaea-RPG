import React, { useId } from 'react';
import { ElementType, StatusEffectId } from '../data/classData';
import { ActiveStatusEffect } from '../data/combatData';
import { VfxSkillVariant } from '../utils/combatVfxTypes';
import { VfxQuality } from '../utils/performanceSettings';

export type PixelCastArchetype =
  | 'spell'
  | 'martial'
  | 'heal'
  | 'ward'
  | 'buff'
  | 'debuff'
  | 'summon'
  | 'synergy';

export interface PixelCastVfxProps {
  archetype: PixelCastArchetype;
  element: ElementType;
  color: string;
  vfxQuality: VfxQuality;
  actor?: 'hero' | 'enemy';
  variant?: VfxSkillVariant;
  secondaryElement?: ElementType;
  hitCount?: number;
}

export interface PixelImpactVfxProps {
  kind: 'physical' | 'magic' | 'status' | 'synergy' | 'wave' | 'kelp';
  color: string;
  element?: ElementType;
  vfxQuality: VfxQuality;
  variant?: VfxSkillVariant;
  secondaryElement?: ElementType;
  hitCount?: number;
}

export interface PixelProjectileVfxProps {
  direction: 'to-enemy' | 'to-hero';
  element: ElementType;
  color: string;
  vfxQuality: VfxQuality;
  variant?: VfxSkillVariant;
  secondaryElement?: ElementType;
  hitCount?: number;
}

export interface PixelStatusVfxProps {
  statuses: ActiveStatusEffect[];
  windEvadeActive: boolean;
  useCanvasVfx?: boolean;
  hasActiveBuffs?: boolean;
  hasActiveDebuffs?: boolean;
  hasRegen?: boolean;
  hasWardShield?: boolean;
}

export interface PixelPetBarrierProps {
  color: string;
  vfxQuality: VfxQuality;
}

const INK = '#090B11';

interface ElementRamp {
  dark: string;
  mid: string;
  bright: string;
  core: string;
  rim: string;
}

const ELEMENT_RAMPS: Record<ElementType, ElementRamp> = {
  physical: { dark: '#78350F', mid: '#F59E0B', bright: '#FDE68A', core: '#FFFBEB', rim: '#FBBF24' },
  fire: { dark: '#7F1D1D', mid: '#F97316', bright: '#FACC15', core: '#FFFBEB', rim: '#EF4444' },
  water: { dark: '#0C4A6E', mid: '#0EA5E9', bright: '#7DD3FC', core: '#F0F9FF', rim: '#38BDF8' },
  storm: { dark: '#1E3A8A', mid: '#3B82F6', bright: '#93C5FD', core: '#EFF6FF', rim: '#60A5FA' },
  earth: { dark: '#064E3B', mid: '#10B981', bright: '#6EE7B7', core: '#ECFDF5', rim: '#34D399' },
  wind: { dark: '#115E59', mid: '#14B8A6', bright: '#99F6E4', core: '#F0FDFA', rim: '#2DD4BF' },
  blood: { dark: '#881337', mid: '#E11D48', bright: '#FB7185', core: '#FFE4E6', rim: '#F43F5E' },
  curse: { dark: '#4C1D95', mid: '#9333EA', bright: '#C084FC', core: '#F5F3FF', rim: '#A855F7' },
  astral: { dark: '#0C4A6E', mid: '#38BDF8', bright: '#FDE047', core: '#FFFFFF', rim: '#7DD3FC' },
};

function getRamp(element?: ElementType): ElementRamp {
  return element ? ELEMENT_RAMPS[element] : ELEMENT_RAMPS.astral;
}

function uidSafe(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '');
}

/** Sharp 4-point diamond star glint with luminous bloom & white core */
function StarSpark({
  color,
  coreColor = '#FFFFFF',
  className = '',
  style,
}: {
  color: string;
  coreColor?: string;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      style={{
        filter: `drop-shadow(0 0 6px ${color})`,
        ...style,
      }}
      className={`pointer-events-none overflow-visible ${className}`}
    >
      <path
        d="M12 1 L14.5 9.5 L23 12 L14.5 14.5 L12 23 L9.5 14.5 L1 12 L9.5 9.5 Z"
        fill={color}
        fillOpacity="0.92"
      />
      <path
        d="M12 5 L13.4 10.6 L19 12 L13.4 13.4 L12 19 L10.6 13.4 L5 12 L10.6 10.6 Z"
        fill={coreColor}
      />
    </svg>
  );
}

/** Glowing orbital energy orb mote */
function GlowMote({
  color,
  core = '#FFFFFF',
  className = '',
  style,
  sizeClass = 'w-2.5 h-2.5',
}: {
  color: string;
  core?: string;
  className?: string;
  style?: React.CSSProperties;
  sizeClass?: string;
}) {
  return (
    <span
      style={{
        background: `radial-gradient(circle, ${core} 0%, ${color} 60%, transparent 100%)`,
        boxShadow: `0 0 8px ${color}, 0 0 14px ${color}88`,
        ...style,
      }}
      className={`pointer-events-none rounded-full ${sizeClass} ${className}`}
    />
  );
}

/** 3D perspective floor magic seal rendered below units during casts & bursts */
function PerspectiveFloorSeal({
  accent,
  bright,
  dark,
  dashed = false,
  className = '',
}: {
  accent: string;
  bright: string;
  dark: string;
  dashed?: boolean;
  className?: string;
}) {
  const id = uidSafe(useId());
  return (
    <svg
      viewBox="0 0 128 128"
      className={`pointer-events-none overflow-visible ${className}`}
    >
      <defs>
        <radialGradient id={`floorGlow-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={bright} stopOpacity="0.65" />
          <stop offset="52%" stopColor={accent} stopOpacity="0.32" />
          <stop offset="86%" stopColor={dark} stopOpacity="0.12" />
          <stop offset="100%" stopColor={dark} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="64" cy="64" r="60" fill={`url(#floorGlow-${id})`} />
      <circle
        cx="64"
        cy="64"
        r="56"
        fill="none"
        stroke={INK}
        strokeWidth="4.5"
        strokeDasharray={dashed ? '11 5' : undefined}
      />
      <circle
        cx="64"
        cy="64"
        r="56"
        fill="none"
        stroke={accent}
        strokeWidth="2.4"
        strokeDasharray={dashed ? '11 5' : undefined}
      />
      <circle
        cx="64"
        cy="64"
        r="46"
        fill="none"
        stroke={bright}
        strokeWidth="1.4"
        strokeDasharray="4 6"
        opacity="0.9"
      />
      <polygon
        points="64,12 108,38 108,90 64,116 20,90 20,38"
        fill="none"
        stroke={accent}
        strokeWidth="1.5"
        opacity="0.72"
      />
      <polygon
        points="64,18 96,94 24,48 104,48 32,94"
        fill="none"
        stroke={bright}
        strokeWidth="1.2"
        opacity="0.58"
      />
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
        <line
          key={deg}
          x1="64"
          y1="10"
          x2="64"
          y2={deg % 90 === 0 ? '20' : '16'}
          stroke={deg % 90 === 0 ? '#FFFFFF' : bright}
          strokeWidth={deg % 90 === 0 ? '2.2' : '1.4'}
          strokeLinecap="round"
          transform={`rotate(${deg} 64 64)`}
        />
      ))}
      <circle cx="64" cy="64" r="16" fill="none" stroke={bright} strokeWidth="1.6" opacity="0.85" />
    </svg>
  );
}

/** Ascending luminous spell pillar with graduated core & floating spire highlights */
function RadiantLightPillar({
  accent,
  bright,
  core = '#FFFFFF',
  className = '',
}: {
  accent: string;
  bright: string;
  core?: string;
  className?: string;
}) {
  const id = uidSafe(useId());
  return (
    <svg
      viewBox="0 0 80 140"
      preserveAspectRatio="none"
      className={`pointer-events-none overflow-visible ${className}`}
    >
      <defs>
        <linearGradient id={`pillarGrad-${id}`} x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.68" />
          <stop offset="45%" stopColor={bright} stopOpacity="0.42" />
          <stop offset="100%" stopColor={core} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`pillarCore-${id}`} x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor={core} stopOpacity="0.9" />
          <stop offset="55%" stopColor={bright} stopOpacity="0.5" />
          <stop offset="100%" stopColor={core} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d="M12 140 L20 6 L60 6 L68 140 Z" fill={`url(#pillarGrad-${id})`} />
      <path d="M27 140 L31 14 L49 14 L53 140 Z" fill={`url(#pillarCore-${id})`} />
      <line x1="40" y1="140" x2="40" y2="10" stroke={core} strokeWidth="2.4" strokeOpacity="0.82" />
      <line x1="23" y1="132" x2="26" y2="28" stroke={bright} strokeWidth="1.2" strokeDasharray="10 8" strokeOpacity="0.7" />
      <line x1="57" y1="132" x2="54" y2="24" stroke={bright} strokeWidth="1.2" strokeDasharray="8 10" strokeOpacity="0.7" />
    </svg>
  );
}

/** 8-way crystalline ray burst for detonations, synergies & spells */
function RadiantRayBurst({
  accent,
  bright,
  core = '#FFFFFF',
  className = '',
}: {
  accent: string;
  bright: string;
  core?: string;
  className?: string;
}) {
  const id = uidSafe(useId());
  return (
    <svg viewBox="0 0 128 128" className={`pointer-events-none overflow-visible ${className}`}>
      <defs>
        <radialGradient id={`rayBloom-${id}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={core} stopOpacity="0.95" />
          <stop offset="28%" stopColor={bright} stopOpacity="0.62" />
          <stop offset="68%" stopColor={accent} stopOpacity="0.22" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="64" cy="64" r="56" fill={`url(#rayBloom-${id})`} />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => (
        <polygon
          key={deg}
          points={idx % 2 === 0 ? '64,4 69,56 64,64 59,56' : '64,16 68,58 64,64 60,58'}
          fill={idx % 2 === 0 ? core : bright}
          stroke={INK}
          strokeWidth="1.1"
          opacity={idx % 2 === 0 ? 0.95 : 0.8}
          transform={`rotate(${deg} 64 64)`}
        />
      ))}
      <circle cx="64" cy="64" r="10" fill={core} stroke={accent} strokeWidth="2.5" />
    </svg>
  );
}

/** Crisp SVG shockwave ring with dark rim and luminous edge */
function VectorShockRing({
  color,
  coreColor = '#FFFFFF',
  dashed = false,
  strokeWidth = 3,
  className = '',
  sizeClass = 'w-40 h-40',
}: {
  color: string;
  coreColor?: string;
  dashed?: boolean;
  strokeWidth?: number;
  className?: string;
  sizeClass?: string;
}) {
  return (
    <svg viewBox="0 0 96 96" className={`pointer-events-none overflow-visible ${sizeClass} ${className}`}>
      <circle
        cx="48"
        cy="48"
        r="41"
        fill="none"
        stroke={INK}
        strokeWidth={strokeWidth + 2.5}
        strokeDasharray={dashed ? '10 6' : undefined}
        opacity="0.72"
      />
      <circle
        cx="48"
        cy="48"
        r="41"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeDasharray={dashed ? '10 6' : undefined}
      />
      <circle
        cx="48"
        cy="48"
        r="37"
        fill="none"
        stroke={coreColor}
        strokeWidth="1.4"
        strokeDasharray={dashed ? '6 8' : '16 8'}
        opacity="0.88"
      />
    </svg>
  );
}

/** Distinct central glyph motif tailored to the spell's element */
function ElementSigilCenterpiece({
  element,
  accent,
  bright,
  core,
}: {
  element: ElementType;
  accent: string;
  bright: string;
  core: string;
}) {
  if (element === 'fire') {
    return (
      <g>
        <path
          d="M64 26 C72 40 86 48 82 68 C80 82 72 90 64 94 C56 90 48 82 46 68 C42 48 56 40 64 26 Z"
          fill={accent}
          stroke={INK}
          strokeWidth="2.4"
        />
        <path
          d="M64 38 C70 50 76 58 74 71 C72 80 68 85 64 88 C60 85 56 80 54 71 C52 58 58 50 64 38 Z"
          fill={bright}
        />
        <path d="M64 52 C67 60 70 67 68 75 C67 80 65 83 64 84 C63 83 61 80 60 75 C58 67 61 60 64 52 Z" fill={core} />
      </g>
    );
  }
  if (element === 'water') {
    return (
      <g>
        <path
          d="M64 28 C77 48 84 62 84 72 C84 84 75 93 64 93 C53 93 44 84 44 72 C44 62 51 48 64 28 Z"
          fill={accent}
          stroke={INK}
          strokeWidth="2.4"
        />
        <path
          d="M64 38 C72 52 77 63 77 71 C77 80 71 86 64 86 C57 86 51 80 51 71 C51 63 56 52 64 38 Z"
          fill={bright}
          opacity="0.88"
        />
        <path d="M58 58 C55 66 56 76 62 80" fill="none" stroke={core} strokeWidth="2.5" strokeLinecap="round" />
      </g>
    );
  }
  if (element === 'storm') {
    return (
      <g>
        <polygon
          points="69,24 44,66 62,66 55,102 84,56 66,56"
          fill={bright}
          stroke={INK}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <polygon points="68,32 51,62 65,62 59,90 77,59 63,59" fill={core} />
      </g>
    );
  }
  if (element === 'earth') {
    return (
      <g>
        <polygon
          points="64,26 84,48 76,88 64,98 52,88 44,48"
          fill={accent}
          stroke={INK}
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <polygon points="64,26 84,48 64,64 44,48" fill={bright} opacity="0.88" />
        <polygon points="64,36 74,48 64,84 54,48" fill={core} opacity="0.55" />
      </g>
    );
  }
  if (element === 'wind') {
    return (
      <g>
        <path
          d="M36 52 C48 34 78 34 88 52 C74 44 54 44 42 56 Z"
          fill={bright}
          stroke={INK}
          strokeWidth="2"
        />
        <path
          d="M92 76 C80 94 50 94 40 76 C54 84 74 84 86 72 Z"
          fill={accent}
          stroke={INK}
          strokeWidth="2"
        />
        <circle cx="64" cy="64" r="11" fill="none" stroke={core} strokeWidth="2.5" strokeDasharray="8 4" />
        <circle cx="64" cy="64" r="4.5" fill={core} />
      </g>
    );
  }
  if (element === 'blood') {
    return (
      <g>
        <path
          d="M64 28 C74 44 86 58 84 73 C82 86 73 94 64 94 C55 94 46 86 44 73 C42 58 54 44 64 28 Z"
          fill={accent}
          stroke={INK}
          strokeWidth="2.5"
        />
        <path
          d="M42 42 L86 86 M86 42 L42 86"
          stroke={core}
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.88"
        />
        <circle cx="64" cy="68" r="8" fill={bright} stroke={INK} strokeWidth="1.6" />
      </g>
    );
  }
  if (element === 'curse') {
    return (
      <g>
        <polygon
          points="64,94 38,44 90,44"
          fill="none"
          stroke={bright}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <polygon
          points="64,34 90,82 38,82"
          fill="none"
          stroke={accent}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <ellipse cx="64" cy="64" rx="14" ry="8" fill={INK} stroke={bright} strokeWidth="2" />
        <circle cx="64" cy="64" r="4" fill={core} />
      </g>
    );
  }
  if (element === 'physical') {
    return (
      <g>
        <polygon
          points="64,22 72,62 64,104 56,62"
          fill={core}
          stroke={INK}
          strokeWidth="2.4"
        />
        <polygon
          points="24,64 62,56 104,64 62,72"
          fill={bright}
          stroke={INK}
          strokeWidth="2.2"
        />
        <circle cx="64" cy="64" r="7" fill={accent} stroke={INK} strokeWidth="2" />
      </g>
    );
  }
  // Astral celestial astrolabe
  return (
    <g>
      <polygon
        points="64,24 72,54 102,64 72,74 64,104 56,74 26,64 56,54"
        fill={bright}
        stroke={INK}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <polygon points="64,38 69,59 90,64 69,69 64,90 59,69 38,64 59,59" fill={core} />
      <circle cx="64" cy="64" r="6" fill={accent} stroke={core} strokeWidth="1.8" />
    </g>
  );
}

/* ==========================================================================
   CAST VFX — ENCHANTED VECTOR-PIXEL RITUAL SEALS & SPELL CIRCLES
   ========================================================================== */
export function PixelCombatCastFx({
  archetype,
  element,
  color,
  vfxQuality,
  actor = 'hero',
  variant,
  secondaryElement,
}: PixelCastVfxProps) {
  const showParticles = vfxQuality === 'high';
  const isMinimal = vfxQuality === 'minimal';
  const ramp = getRamp(element);
  const secRamp = getRamp(secondaryElement ?? element);
  const accent = color || ramp.mid;
  const id = uidSafe(useId());
  const isEnemy = actor === 'enemy';

  if (variant === 'arrow_volley') {
    return (
      <div className="pointer-events-none relative w-52 h-52 flex items-center justify-center">
        <svg
          viewBox="0 0 128 128"
          className={`vfx-martial-charge w-48 h-48 overflow-visible ${isEnemy ? '-scale-x-100' : ''}`}
        >
          <path
            d="M42 14 Q96 64 42 114"
            fill="none"
            stroke={INK}
            strokeWidth="7"
            strokeLinecap="round"
          />
          <path
            d="M42 14 Q96 64 42 114"
            fill="none"
            stroke={accent}
            strokeWidth="3.8"
            strokeLinecap="round"
          />
          <line x1="42" y1="16" x2="22" y2="64" stroke="#E2E8F0" strokeWidth="1.8" />
          <line x1="42" y1="112" x2="22" y2="64" stroke="#E2E8F0" strokeWidth="1.8" />
          <line x1="22" y1="64" x2="108" y2="64" stroke={ramp.bright} strokeWidth="3" strokeLinecap="round" />
          <polygon points="102,56 120,64 102,72 106,64" fill="#FFFFFF" stroke={INK} strokeWidth="1.6" />
          {!isMinimal && (
            <circle cx="94" cy="64" r="18" fill="none" stroke={accent} strokeWidth="1.8" strokeDasharray="6 4" />
          )}
        </svg>
        {showParticles && (
          <>
            <StarSpark color={ramp.bright} className="vfx-spark-a absolute w-4 h-4" />
            <GlowMote color={accent} className="vfx-spark-d absolute" />
          </>
        )}
      </div>
    );
  }

  if (variant === 'chi_palm') {
    return (
      <div className="pointer-events-none relative w-52 h-52 flex items-center justify-center">
        <VectorShockRing color={accent} sizeClass="w-42 h-42" className="vfx-shockwave-ring absolute" />
        {!isMinimal && (
          <VectorShockRing color={ramp.bright} dashed sizeClass="w-30 h-30" className="vfx-cast-inner-spin absolute" />
        )}
        <svg viewBox="0 0 128 128" className="vfx-cast-sigil w-44 h-44 overflow-visible">
          <circle cx="64" cy="64" r="46" fill={accent} fillOpacity="0.14" stroke={accent} strokeWidth="2.4" />
          <path d="M22 64 A42 42 0 0 1 106 64" fill="none" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M106 64 A42 42 0 0 1 22 64" fill="none" stroke={ramp.bright} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="64" cy="64" r="12" fill={ramp.core} stroke={accent} strokeWidth="2.5" />
        </svg>
        {showParticles && (
          <>
            <GlowMote color={ramp.bright} className="vfx-cast-mote-a absolute" />
            <StarSpark color="#FFFFFF" className="vfx-cast-mote-b absolute w-4 h-4" />
          </>
        )}
      </div>
    );
  }

  if (variant === 'spirit_blade') {
    return (
      <div className="pointer-events-none relative w-56 h-56 flex items-center justify-center">
        <PerspectiveFloorSeal accent={accent} bright={ramp.bright} dark={ramp.dark} className="vfx-perspective-floor-seal absolute -bottom-2 w-44 h-44" />
        <svg viewBox="0 0 128 128" className="vfx-cast-inner-spin w-48 h-48 overflow-visible">
          {[0, 120, 240].map((deg) => (
            <g key={deg} transform={`rotate(${deg} 64 64)`}>
              <polygon
                points="64,6 69,28 64,38 59,28"
                fill="#E0F2FE"
                stroke={INK}
                strokeWidth="1.8"
              />
              <polygon points="64,9 67,26 64,34 61,26" fill={ramp.bright} />
              <line x1="57" y1="30" x2="71" y2="30" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
            </g>
          ))}
          <circle cx="64" cy="64" r="40" fill="none" stroke={accent} strokeWidth="1.8" strokeDasharray="10 6" />
        </svg>
        {showParticles && (
          <>
            <StarSpark color="#7DD3FC" className="vfx-spark-a absolute w-4 h-4" />
            <StarSpark color="#FDE047" className="vfx-spark-b absolute w-4 h-4" />
          </>
        )}
      </div>
    );
  }

  if (variant === 'shadow_strike') {
    return (
      <div className="pointer-events-none relative w-52 h-52 flex items-center justify-center">
        <svg viewBox="0 0 128 128" className={`vfx-martial-charge w-48 h-48 overflow-visible ${isEnemy ? '-scale-x-100' : ''}`}>
          <circle cx="64" cy="64" r="46" fill="#1E1B4B" fillOpacity="0.42" stroke="#7E22CE" strokeWidth="2.2" strokeDasharray="12 6" />
          <path d="M16 96 Q58 34 106 20 Q68 52 24 104 Z" fill="#C084FC" stroke={INK} strokeWidth="2.2" />
          <path d="M26 24 Q74 52 108 98 Q66 64 20 34 Z" fill="#581C87" stroke="#E9D5FF" strokeWidth="1.6" />
        </svg>
        {showParticles && (
          <>
            <GlowMote color="#A855F7" className="vfx-spark-d absolute" />
            <GlowMote color="#E9D5FF" className="vfx-spark-e absolute" />
          </>
        )}
      </div>
    );
  }

  if (variant === 'pack_command') {
    return (
      <div className="pointer-events-none relative w-52 h-52 flex items-center justify-center">
        <VectorShockRing color={accent} dashed sizeClass="w-40 h-40" className="vfx-shockwave-ring absolute" />
        <svg viewBox="0 0 128 128" className={`vfx-martial-charge w-46 h-46 overflow-visible ${isEnemy ? '-scale-x-100' : ''}`}>
          {[0, 1, 2].map((idx) => (
            <path
              key={idx}
              d={`M${20 + idx * 8} ${84 + idx * 8} Q60 ${24 + idx * 10} ${102 + idx * 4} ${28 + idx * 14}`}
              fill="none"
              stroke={idx === 1 ? '#FFFFFF' : accent}
              strokeWidth={idx === 1 ? '4.2' : '3.2'}
              strokeLinecap="round"
            />
          ))}
        </svg>
      </div>
    );
  }

  if (variant === 'heavy_cleave') {
    return (
      <div className="pointer-events-none relative w-54 h-54 flex items-center justify-center">
        <VectorShockRing color={accent} sizeClass="w-42 h-42" className="vfx-shockwave-ring absolute" />
        <svg viewBox="0 0 128 128" className={`vfx-martial-charge w-50 h-50 overflow-visible ${isEnemy ? '-scale-x-100' : ''}`}>
          <path
            d="M12 104 Q48 14 116 24 Q72 44 22 112 Z"
            fill={accent}
            stroke={INK}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M24 96 Q54 26 106 30 Q68 46 30 102 Z" fill="#FFFFFF" opacity="0.9" />
          <polyline points="20,104 46,96 64,108 92,98" fill="none" stroke={ramp.bright} strokeWidth="2.6" strokeLinecap="round" />
        </svg>
        {showParticles && (
          <>
            <StarSpark color="#FDE68A" className="vfx-hit-star absolute w-14 h-14" />
            <GlowMote color="#FFFFFF" className="vfx-spark-d absolute" />
          </>
        )}
      </div>
    );
  }

  if (variant === 'beam_ray') {
    return (
      <div className="pointer-events-none relative w-56 h-56 flex items-center justify-center">
        <VectorShockRing color={accent} sizeClass="w-36 h-36" className="vfx-shockwave-ring absolute" />
        <svg viewBox="0 0 128 128" className={`vfx-cast-sigil w-48 h-48 overflow-visible ${isEnemy ? '-scale-x-100' : ''}`}>
          <circle cx="52" cy="64" r="32" fill="none" stroke={accent} strokeWidth="2.6" />
          <circle cx="52" cy="64" r="20" fill={ramp.core} fillOpacity="0.28" stroke="#FFFFFF" strokeWidth="1.8" />
          <polygon points="52,44 122,64 52,84" fill={accent} fillOpacity="0.48" />
          <polygon points="52,54 118,64 52,74" fill="#FFFFFF" fillOpacity="0.88" />
        </svg>
      </div>
    );
  }

  if (variant === 'sky_bombard') {
    return (
      <div className="pointer-events-none relative w-56 h-60 flex items-center justify-center">
        {!isMinimal && (
          <RadiantLightPillar accent={accent} bright={ramp.bright} core="#FFFFFF" className="vfx-cast-pillar-beam absolute bottom-2 w-36 h-56 rotate-180" />
        )}
        <svg viewBox="0 0 128 128" className="vfx-cast-sigil absolute -top-4 w-44 h-24 overflow-visible">
          <ellipse cx="64" cy="48" rx="54" ry="18" fill={ramp.dark} fillOpacity="0.45" stroke={accent} strokeWidth="2.8" strokeDasharray="12 6" />
          <ellipse cx="64" cy="48" rx="34" ry="10" fill={ramp.core} fillOpacity="0.72" />
        </svg>
        <PerspectiveFloorSeal accent={accent} bright={ramp.bright} dark={ramp.dark} className="vfx-perspective-floor-seal absolute -bottom-2 w-48 h-48" />
      </div>
    );
  }

  if (variant === 'siphon_drain') {
    return (
      <div className="pointer-events-none relative w-56 h-56 flex items-center justify-center">
        <svg viewBox="0 0 128 128" className="vfx-cast-inner-spin w-48 h-48 overflow-visible">
          <circle cx="64" cy="64" r="52" fill={ramp.dark} fillOpacity="0.26" stroke={accent} strokeWidth="2.6" strokeDasharray="14 6" />
          <path d="M64 14 A50 50 0 0 1 114 64 Q88 64 64 64 Z" fill={accent} fillOpacity="0.24" />
          <path d="M64 114 A50 50 0 0 1 14 64 Q40 64 64 64 Z" fill={ramp.bright} fillOpacity="0.24" />
          <circle cx="64" cy="64" r="14" fill={INK} stroke={ramp.bright} strokeWidth="2.4" />
        </svg>
        {showParticles && (
          <>
            <GlowMote color={accent} className="vfx-cast-mote-a absolute" />
            <GlowMote color={ramp.bright} className="vfx-cast-mote-b absolute" />
          </>
        )}
      </div>
    );
  }

  if (variant === 'convergence_ult') {
    return (
      <div className="pointer-events-none relative w-60 h-60 flex items-center justify-center">
        {!isMinimal && (
          <>
            <RadiantRayBurst accent={accent} bright={secRamp.bright} core="#FFFFFF" className="vfx-spell-flare-rays absolute w-56 h-56" />
            <RadiantLightPillar accent={secRamp.mid} bright={ramp.bright} core="#FFFFFF" className="vfx-cast-pillar-beam absolute bottom-2 w-40 h-56" />
          </>
        )}
        <svg viewBox="0 0 128 128" className="vfx-cast-sigil w-52 h-52 overflow-visible">
          <circle cx="64" cy="64" r="58" fill="none" stroke={accent} strokeWidth="3" strokeDasharray="14 6" />
          <circle cx="64" cy="64" r="48" fill="none" stroke={secRamp.bright} strokeWidth="2.2" strokeDasharray="6 6" />
          <polygon points="64,10 112,92 16,92" fill="none" stroke={accent} strokeWidth="2.2" />
          <polygon points="64,118 112,36 16,36" fill="none" stroke={secRamp.bright} strokeWidth="2.2" />
        </svg>
        <PerspectiveFloorSeal accent={accent} bright={secRamp.bright} dark={ramp.dark} className="vfx-perspective-floor-seal absolute -bottom-3 w-52 h-52" />
      </div>
    );
  }

  if (archetype === 'heal') {
    return (
      <div className="pointer-events-none relative w-56 h-60 flex items-center justify-center">
        {!isMinimal && (
          <div
            className="vfx-cast-aura-bloom absolute inset-2 rounded-full"
            style={{
              background: `radial-gradient(circle, ${accent}48 0%, #34D39926 52%, transparent 74%)`,
            }}
          />
        )}
        {!isMinimal && (
          <RadiantLightPillar
            accent={accent}
            bright="#A7F3D0"
            core="#ECFDF5"
            className="vfx-sanctuary-pillar absolute bottom-3 w-36 h-56"
          />
        )}
        <svg viewBox="0 0 128 128" className="vfx-cast-sigil absolute w-44 h-44 overflow-visible">
          <defs>
            <radialGradient id={`healGlow-${id}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ECFDF5" stopOpacity="0.45" />
              <stop offset="65%" stopColor={accent} stopOpacity="0.18" />
              <stop offset="100%" stopColor={accent} stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="64" cy="64" r="56" fill={`url(#healGlow-${id})`} />
          <circle cx="64" cy="64" r="54" fill="none" stroke={INK} strokeWidth="4.5" strokeDasharray="14 6" />
          <circle cx="64" cy="64" r="54" fill="none" stroke={accent} strokeWidth="2.4" strokeDasharray="14 6" />
          <circle cx="64" cy="64" r="44" fill="none" stroke="#A7F3D0" strokeWidth="1.5" strokeDasharray="6 6" />
          {!isMinimal && (
            <>
              <path
                d="M57 22 L71 22 L71 57 L106 57 L106 71 L71 71 L71 106 L57 106 L57 71 L22 71 L22 57 L57 57 Z"
                fill="#34D399"
                fillOpacity="0.72"
                stroke={INK}
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
              <path
                d="M61 28 L67 28 L67 61 L100 61 L100 67 L67 67 L67 100 L61 100 L61 67 L28 67 L28 61 L61 61 Z"
                fill="#ECFDF5"
              />
              <circle cx="64" cy="64" r="8" fill="#FEF08A" stroke={INK} strokeWidth="1.6" />
            </>
          )}
        </svg>
        {!isMinimal && (
          <svg viewBox="0 0 128 128" className="vfx-cast-inner-spin absolute w-32 h-32 overflow-visible">
            <polygon
              points="64,14 114,64 64,114 14,64"
              fill="none"
              stroke={INK}
              strokeWidth="4"
            />
            <polygon
              points="64,14 114,64 64,114 14,64"
              fill="none"
              stroke="#FEF08A"
              strokeWidth="2"
            />
          </svg>
        )}
        <PerspectiveFloorSeal
          accent={accent}
          bright="#A7F3D0"
          dark="#064E3B"
          className="vfx-perspective-floor-seal absolute -bottom-2 w-48 h-48"
        />
        {showParticles && (
          <>
            <StarSpark color="#34D399" className="vfx-cast-mote-a absolute w-5 h-5" />
            <GlowMote color="#A7F3D0" className="vfx-cast-mote-b absolute" />
            <StarSpark color="#FDE68A" className="vfx-cast-mote-c absolute w-4 h-4" />
            <GlowMote color="#FEF08A" sizeClass="w-2.5 h-2.5" className="vfx-spark-d absolute" />
            <GlowMote color="#ECFDF5" sizeClass="w-2 h-2" className="vfx-spark-e absolute" />
          </>
        )}
      </div>
    );
  }

  if (archetype === 'ward') {
    const bubbleAccent = '#38BDF8';
    return (
      <div className="pointer-events-none relative w-56 h-56 flex items-center justify-center">
        {!isMinimal && (
          <div
            className="vfx-cast-aura-bloom absolute inset-2 rounded-full"
            style={{ background: `radial-gradient(circle, ${bubbleAccent}46 0%, transparent 72%)` }}
          />
        )}
        {!isMinimal && (
          <svg viewBox="0 0 128 128" className="vfx-cast-inner-spin absolute w-52 h-52 overflow-visible">
            <circle cx="64" cy="64" r="57" fill="none" stroke={bubbleAccent} strokeWidth="1.6" strokeOpacity="0.45" strokeDasharray="18 10" />
            <circle cx="64" cy="64" r="52" fill="none" stroke="#BAE6FD" strokeWidth="1.1" strokeOpacity="0.55" strokeDasharray="6 10" />
          </svg>
        )}
        <svg viewBox="0 0 128 128" className="vfx-ward-dome w-48 h-48 overflow-visible">
          <defs>
            <radialGradient id={`wardBubbleGrad-${id}`} cx="36%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.42" />
              <stop offset="28%" stopColor="#E0F2FE" stopOpacity="0.22" />
              <stop offset="68%" stopColor={bubbleAccent} stopOpacity="0.16" />
              <stop offset="90%" stopColor="#0EA5E9" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.62" />
            </radialGradient>
          </defs>
          {/* Outer atmospheric bubble halo */}
          <circle
            cx="64"
            cy="64"
            r="52"
            fill={`url(#wardBubbleGrad-${id})`}
            stroke="#0EA5E9"
            strokeWidth="2.8"
            strokeOpacity="0.82"
          />
          <circle
            cx="64"
            cy="64"
            r="52"
            fill="none"
            stroke="#7DD3FC"
            strokeWidth="1.4"
            strokeOpacity="0.95"
          />
          {!isMinimal && (
            <>
              {/* Inner membrane refraction ring */}
              <circle
                cx="64"
                cy="64"
                r="47.5"
                fill="none"
                stroke="#E0F2FE"
                strokeWidth="1"
                strokeOpacity="0.48"
              />
              {/* Upper-left glossy bubble specular highlight arc */}
              <path
                d="M27 52 A38 38 0 0 1 60 22"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeOpacity="0.72"
              />
              <ellipse
                cx="39"
                cy="35"
                rx="6.5"
                ry="3.6"
                transform="rotate(-32 39 35)"
                fill="#FFFFFF"
                fillOpacity="0.62"
              />
              {/* Subtle lower-right rim reflection */}
              <path
                d="M95 79 A37 37 0 0 1 71 102"
                fill="none"
                stroke="#BAE6FD"
                strokeWidth="2"
                strokeLinecap="round"
                strokeOpacity="0.52"
              />
            </>
          )}
        </svg>
        <PerspectiveFloorSeal
          accent={bubbleAccent}
          bright="#E0F2FE"
          dark="#0369A1"
          className="vfx-perspective-floor-seal absolute -bottom-3 w-48 h-48"
        />
        {showParticles && (
          <>
            <GlowMote color="#38BDF8" sizeClass="w-3 h-3" className="vfx-spark-a absolute" />
            <GlowMote color="#BAE6FD" sizeClass="w-2.5 h-2.5" className="vfx-spark-b absolute" />
            <GlowMote color="#FFFFFF" sizeClass="w-2.5 h-2.5" className="vfx-spark-d absolute" />
            <GlowMote color="#7DD3FC" sizeClass="w-2 h-2" className="vfx-spark-e absolute" />
          </>
        )}
      </div>
    );
  }

  if (archetype === 'martial') {
    return (
      <div className="pointer-events-none relative w-52 h-52 flex items-center justify-center">
        <svg
          viewBox="0 0 128 96"
          className={`vfx-martial-charge w-48 h-36 overflow-visible ${isEnemy ? '-scale-x-100' : ''}`}
        >
          <defs>
            <linearGradient id={`martialArc-${id}`} x1="0%" y1="50%" x2="100%" y2="50%">
              <stop offset="0%" stopColor={accent} stopOpacity="0.1" />
              <stop offset="55%" stopColor={accent} stopOpacity="0.95" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
            </linearGradient>
          </defs>
          <path
            d="M14 68 Q64 8 114 48 Q72 28 18 76 Z"
            fill={`url(#martialArc-${id})`}
            stroke={INK}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M26 62 Q68 20 108 46 Q70 30 30 68 Z" fill="#FFFFFF" opacity="0.9" />
          <path d="M18 82 Q68 42 106 66" fill="none" stroke={ramp.bright} strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
        </svg>
        {!isMinimal && (
          <>
            <VectorShockRing color={accent} sizeClass="w-36 h-36" className="vfx-shockwave-ring absolute" />
            <StarSpark color={accent} className="vfx-hit-star absolute w-14 h-14" />
          </>
        )}
        {showParticles && (
          <>
            <GlowMote color="#FDE68A" className="vfx-spark-d absolute" />
            <GlowMote color="#FFFFFF" className="vfx-spark-e absolute" />
          </>
        )}
      </div>
    );
  }

  if (archetype === 'buff') {
    return (
      <div className="pointer-events-none relative w-56 h-56 flex items-center justify-center">
        {!isMinimal && (
          <RadiantLightPillar
            accent={accent}
            bright={ramp.bright}
            core="#FEF08A"
            className="vfx-cast-pillar-beam absolute bottom-2 w-32 h-52"
          />
        )}
        <VectorShockRing
          color={accent}
          dashed
          sizeClass="w-40 h-40"
          className="vfx-buff-spiral"
        />
        {!isMinimal && (
          <svg viewBox="0 0 96 96" className="vfx-buff-chevron absolute w-32 h-32 overflow-visible">
            <path d="M16 74 L48 42 L80 74 L70 74 L48 52 L26 74 Z" fill="#6EE7B7" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            <path d="M22 52 L48 26 L74 52 L65 52 L48 35 L31 52 Z" fill="#FEF08A" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M30 32 L48 14 L66 32 L58 32 L48 22 L38 32 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
          </svg>
        )}
        <PerspectiveFloorSeal
          accent={accent}
          bright={ramp.bright}
          dark={ramp.dark}
          className="vfx-perspective-floor-seal absolute -bottom-2 w-46 h-46"
        />
        {showParticles && (
          <>
            <GlowMote color={accent} className="vfx-cast-mote-a absolute" />
            <StarSpark color="#FEF08A" className="vfx-cast-mote-b absolute w-4 h-4" />
            <GlowMote color="#A7F3D0" className="vfx-cast-mote-c absolute" />
            <GlowMote color="#FFFFFF" sizeClass="w-2 h-2" className="vfx-spark-d absolute" />
          </>
        )}
      </div>
    );
  }

  if (archetype === 'debuff') {
    return (
      <div className="pointer-events-none relative w-56 h-56 flex items-center justify-center">
        {!isMinimal && (
          <div
            className="vfx-cast-aura-bloom absolute inset-3 rounded-full"
            style={{ background: `radial-gradient(circle, ${accent}40 0%, #581C8730 56%, transparent 74%)` }}
          />
        )}
        <svg viewBox="0 0 128 128" className="vfx-debuff-crush w-48 h-48 overflow-visible">
          <polygon
            points="64,12 116,64 64,116 12,64"
            fill={accent}
            fillOpacity="0.18"
            stroke={INK}
            strokeWidth="4.5"
          />
          <polygon points="64,12 116,64 64,116 12,64" fill="none" stroke={accent} strokeWidth="2.4" />
          <polygon points="64,24 104,64 64,104 24,64" fill="none" stroke="#FDA4AF" strokeWidth="1.6" strokeDasharray="8 5" />
          {!isMinimal && (
            <>
              <path d="M34 42 L64 72 L94 42 L84 42 L64 62 L44 42 Z" fill="#F5D0FE" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
              <path d="M40 66 L64 90 L88 66 L78 66 L64 80 L50 66 Z" fill={accent} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            </>
          )}
        </svg>
        {!isMinimal && (
          <VectorShockRing
            color="#FB7185"
            dashed
            sizeClass="w-46 h-46"
            className="vfx-cast-inner-spin absolute"
          />
        )}
        <PerspectiveFloorSeal
          accent={accent}
          bright="#E9D5FF"
          dark="#4C1D95"
          dashed
          className="vfx-perspective-floor-seal absolute -bottom-2 w-46 h-46"
        />
        {showParticles && (
          <>
            <GlowMote color="#FDA4AF" className="vfx-spark-d absolute" />
            <GlowMote color="#C084FC" className="vfx-spark-e absolute" />
          </>
        )}
      </div>
    );
  }

  if (archetype === 'summon' || archetype === 'synergy') {
    return (
      <div className="pointer-events-none relative w-60 h-60 flex items-center justify-center">
        {!isMinimal && (
          <>
            <div
              className="vfx-cast-aura-bloom absolute inset-0 rounded-full"
              style={{ background: `radial-gradient(circle, ${accent}52 0%, ${ramp.bright}22 52%, transparent 74%)` }}
            />
            <RadiantLightPillar
              accent={accent}
              bright={ramp.bright}
              core="#FFFFFF"
              className="vfx-cast-pillar-beam absolute bottom-2 w-40 h-56"
            />
            <RadiantRayBurst
              accent={accent}
              bright={ramp.bright}
              core="#FFFFFF"
              className="vfx-spell-flare-rays absolute w-56 h-56 opacity-85"
            />
          </>
        )}
        <svg viewBox="0 0 128 128" className="vfx-cast-sigil w-52 h-52 overflow-visible">
          <circle cx="64" cy="64" r="58" fill="none" stroke={INK} strokeWidth="5" strokeDasharray="16 6" />
          <circle cx="64" cy="64" r="58" fill="none" stroke={accent} strokeWidth="2.8" strokeDasharray="16 6" />
          <circle cx="64" cy="64" r="49" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeDasharray="6 6" opacity="0.9" />
          {!isMinimal && (
            <>
              <polygon points="64,10 112,92 16,92" fill="none" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
              <polygon points="64,10 112,92 16,92" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinejoin="round" />
              <polygon points="64,118 112,36 16,36" fill="none" stroke={INK} strokeWidth="4.2" strokeLinejoin="round" />
              <polygon points="64,118 112,36 16,36" fill="none" stroke={accent} strokeWidth="2" strokeLinejoin="round" />
            </>
          )}
        </svg>
        {!isMinimal && (
          <svg viewBox="0 0 128 128" className="vfx-cast-inner-spin absolute w-38 h-38 overflow-visible">
            <circle cx="64" cy="64" r="44" fill="none" stroke="#FDE68A" strokeWidth="2" strokeDasharray="8 6" />
            <ElementSigilCenterpiece element={element} accent={accent} bright={ramp.bright} core={ramp.core} />
          </svg>
        )}
        <PerspectiveFloorSeal
          accent={accent}
          bright={ramp.bright}
          dark={ramp.dark}
          className="vfx-perspective-floor-seal absolute -bottom-3 w-52 h-52"
        />
        {showParticles && (
          <>
            <StarSpark color="#FFFFFF" className="vfx-cast-mote-a absolute w-4.5 h-4.5" />
            <GlowMote color={accent} className="vfx-cast-mote-b absolute" />
            <GlowMote color="#FDE68A" className="vfx-cast-mote-c absolute" />
            <StarSpark color="#FEF08A" className="vfx-spark-d absolute w-4 h-4" />
            <GlowMote color="#FFFFFF" sizeClass="w-2.5 h-2.5" className="vfx-spark-e absolute" />
          </>
        )}
      </div>
    );
  }

  // Default Arcane / Elemental Spell Cast Mandala
  return (
    <div className="pointer-events-none relative w-56 h-56 flex items-center justify-center">
      {!isMinimal && (
        <>
          <div
            className="vfx-cast-aura-bloom absolute inset-2 rounded-full"
            style={{ background: `radial-gradient(circle, ${accent}46 0%, ${ramp.bright}18 52%, transparent 74%)` }}
          />
          <RadiantLightPillar
            accent={accent}
            bright={ramp.bright}
            core={ramp.core}
            className="vfx-cast-pillar-beam absolute bottom-2 w-32 h-52"
          />
        </>
      )}
      <PerspectiveFloorSeal
        accent={accent}
        bright={ramp.bright}
        dark={ramp.dark}
        dashed
        className="vfx-perspective-floor-seal absolute -bottom-2 w-48 h-48"
      />
      <svg viewBox="0 0 128 128" className="vfx-cast-sigil w-48 h-48 overflow-visible">
        <circle cx="64" cy="64" r="56" fill="none" stroke={INK} strokeWidth="4.6" strokeDasharray="15 6" />
        <circle cx="64" cy="64" r="56" fill="none" stroke={accent} strokeWidth="2.5" strokeDasharray="15 6" />
        <circle cx="64" cy="64" r="47" fill="none" stroke="#FFFFFF" strokeWidth="1.4" strokeDasharray="5 6" opacity="0.86" />
        {!isMinimal && (
          <>
            <polygon
              points="64,12 109,38 109,90 64,116 19,90 19,38"
              fill="none"
              stroke={accent}
              strokeWidth="1.8"
              opacity="0.82"
            />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <circle
                key={deg}
                cx="64"
                cy="8"
                r="3.2"
                fill={ramp.core}
                stroke={accent}
                strokeWidth="1.5"
                transform={`rotate(${deg} 64 64)`}
              />
            ))}
          </>
        )}
      </svg>
      {!isMinimal && (
        <svg viewBox="0 0 128 128" className="vfx-cast-inner-spin absolute w-36 h-36 overflow-visible">
          <circle cx="64" cy="64" r="36" fill="none" stroke={ramp.bright} strokeWidth="1.5" strokeDasharray="7 5" opacity="0.8" />
          <ElementSigilCenterpiece element={element} accent={accent} bright={ramp.bright} core={ramp.core} />
        </svg>
      )}
      {showParticles && (
        <>
          <GlowMote color={accent} className="vfx-cast-mote-a absolute" />
          <StarSpark color="#FFFFFF" className="vfx-cast-mote-b absolute w-4 h-4" />
          <GlowMote color={ramp.bright} className="vfx-cast-mote-c absolute" />
          <GlowMote color="#FEF08A" sizeClass="w-2 h-2" className="vfx-spark-d absolute" />
          <GlowMote color="#FFFFFF" sizeClass="w-2 h-2" className="vfx-spark-e absolute" />
        </>
      )}
    </div>
  );
}

/* ==========================================================================
   ARENA PROJECTILE VFX — HIGH-DETAIL ELEMENTAL BOLTS, COMETS & CRESCENT WAVES
   ========================================================================== */
export function PixelArenaProjectile({
  direction,
  element,
  color,
  vfxQuality,
  variant,
  secondaryElement,
  hitCount = 1,
}: PixelProjectileVfxProps) {
  if (vfxQuality === 'minimal') return null;
  const dirClass = direction === 'to-enemy' ? 'vfx-proj-to-enemy' : 'vfx-proj-to-hero';
  const showTrail = vfxQuality === 'high';
  const ramp = getRamp(element);
  const secRamp = getRamp(secondaryElement ?? element);
  const accent = color || ramp.mid;
  const id = uidSafe(useId());

  if (variant === 'arrow_volley') {
    const count = Math.min(3, Math.max(1, hitCount));
    return (
      <div aria-hidden="true" className={`pointer-events-none absolute z-25 ${dirClass}`}>
        <div className="relative flex flex-col items-center gap-1">
          {Array.from({ length: count }).map((_, idx) => (
            <svg
              key={idx}
              viewBox="0 0 180 28"
              style={{ marginLeft: idx * -14 }}
              className="vfx-proj-trail-streak w-44 h-7 overflow-visible"
            >
              <line x1="8" y1="14" x2="150" y2="14" stroke={accent} strokeWidth="6" strokeOpacity="0.32" strokeLinecap="round" />
              <line x1="18" y1="14" x2="156" y2="14" stroke={INK} strokeWidth="5" strokeLinecap="round" />
              <line x1="20" y1="14" x2="156" y2="14" stroke={ramp.bright} strokeWidth="2.4" strokeLinecap="round" />
              <polygon points="18,14 6,7 14,14 6,21" fill={accent} stroke={INK} strokeWidth="1.2" />
              <polygon points="148,7 174,14 148,21 154,14" fill="#FFFFFF" stroke={INK} strokeWidth="1.6" />
            </svg>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'beam_ray') {
    return (
      <div aria-hidden="true" className={`pointer-events-none absolute z-25 ${dirClass}`}>
        <div className="relative flex items-center">
          <svg viewBox="0 0 260 48" className="vfx-proj-trail-streak w-64 h-12 overflow-visible">
            <defs>
              <linearGradient id={`beamProj-${id}`} x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor={accent} stopOpacity="0.15" />
                <stop offset="28%" stopColor={accent} stopOpacity="0.92" />
                <stop offset="82%" stopColor={ramp.bright} stopOpacity="1" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
              </linearGradient>
            </defs>
            <rect x="0" y="10" width="238" height="28" rx="14" fill={`url(#beamProj-${id})`} />
            <rect x="8" y="18" width="234" height="12" rx="6" fill="#FFFFFF" opacity="0.92" />
            <polygon points="222,4 256,24 222,44 234,24" fill={ramp.bright} stroke={INK} strokeWidth="2" />
          </svg>
          {showTrail && <StarSpark color="#FFFFFF" className="absolute right-0 w-5 h-5" />}
        </div>
      </div>
    );
  }

  if (variant === 'siphon_drain') {
    return (
      <div aria-hidden="true" className={`pointer-events-none absolute z-25 ${dirClass}`}>
        <div className="relative flex items-center">
          <svg viewBox="0 0 184 52" className="vfx-proj-trail-streak w-46 h-13 overflow-visible">
            <path d="M8 26 Q56 10 96 26 T172 26" fill="none" stroke={accent} strokeWidth="5.5" strokeLinecap="round" />
            <path d="M12 26 Q56 42 96 26 T172 26" fill="none" stroke="#FFE4E6" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="44" cy="22" r="5" fill={ramp.bright} stroke={INK} strokeWidth="1.4" />
            <circle cx="96" cy="28" r="6" fill={accent} stroke="#FFFFFF" strokeWidth="1.5" />
            <circle cx="158" cy="26" r="10" fill={accent} stroke={INK} strokeWidth="2" />
            <circle cx="158" cy="26" r="4.5" fill="#FFFFFF" />
          </svg>
        </div>
      </div>
    );
  }

  if (variant === 'spirit_blade') {
    return (
      <div aria-hidden="true" className={`pointer-events-none absolute z-25 ${dirClass}`}>
        <div className="relative flex items-center">
          <svg viewBox="0 0 184 64" className="vfx-proj-trail-streak w-46 h-16 overflow-visible">
            <polygon points="18,16 144,12 174,18 144,24" fill="#38BDF8" stroke={INK} strokeWidth="2" />
            <polygon points="44,16 146,14 166,18 146,22" fill="#FFFFFF" />
            <polygon points="8,44 134,40 164,46 134,52" fill="#FDE047" stroke={INK} strokeWidth="2" />
            <polygon points="34,44 136,42 156,46 136,50" fill="#FFFFFF" />
          </svg>
          {showTrail && <StarSpark color="#7DD3FC" className="absolute right-2 w-4 h-4" />}
        </div>
      </div>
    );
  }

  if (variant === 'chi_palm') {
    return (
      <div aria-hidden="true" className={`pointer-events-none absolute z-25 ${dirClass}`}>
        <svg viewBox="0 0 168 64" className="vfx-proj-trail-streak w-42 h-16 overflow-visible">
          <path d="M54 10 Q86 32 54 54" fill="none" stroke={accent} strokeWidth="4.5" strokeLinecap="round" />
          <path d="M88 8 Q124 32 88 56" fill="none" stroke={ramp.bright} strokeWidth="5" strokeLinecap="round" />
          <path d="M120 12 Q158 32 120 52" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  if (variant === 'sky_bombard') {
    return (
      <div aria-hidden="true" className={`pointer-events-none absolute z-25 ${dirClass}`}>
        <svg viewBox="0 0 176 76" className="vfx-proj-trail-streak w-44 h-19 overflow-visible rotate-20">
          <path d="M10 12 L148 50 L132 64 Z" fill={accent} opacity="0.82" />
          <polygon points="124,38 170,62 114,64" fill={ramp.bright} stroke={INK} strokeWidth="2.2" />
          <circle cx="150" cy="56" r="8" fill="#FFFFFF" />
        </svg>
      </div>
    );
  }

  if (variant === 'shadow_strike' || variant === 'pack_command' || variant === 'multi_flurry') {
    const laneCount = variant === 'pack_command' || variant === 'multi_flurry' ? 3 : 2;
    return (
      <div aria-hidden="true" className={`pointer-events-none absolute z-25 ${dirClass}`}>
        <svg viewBox="0 0 176 64" className="vfx-proj-trail-streak w-44 h-16 overflow-visible">
          {Array.from({ length: laneCount }).map((_, idx) => {
            const y = 14 + idx * 18;
            return (
              <g key={idx}>
                <path
                  d={`M${14 + idx * 8} ${y} Q92 ${y - 7} ${160 - idx * 6} ${y}`}
                  fill="none"
                  stroke={idx === 1 ? '#FFFFFF' : accent}
                  strokeWidth={idx === 1 ? '4.5' : '3.2'}
                  strokeLinecap="round"
                />
                <polygon
                  points={`${142 - idx * 6},${y - 5} ${168 - idx * 6},${y} ${142 - idx * 6},${y + 5}`}
                  fill={ramp.bright}
                  stroke={INK}
                  strokeWidth="1.4"
                />
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  if (variant === 'heavy_cleave') {
    return (
      <div aria-hidden="true" className={`pointer-events-none absolute z-25 ${dirClass}`}>
        <svg viewBox="0 0 168 72" className="vfx-proj-trail-streak w-42 h-18 overflow-visible">
          <path
            d="M84 6 Q158 36 84 66 Q116 36 84 6 Z"
            fill={accent}
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path d="M94 14 Q142 36 94 58 Q116 36 94 14 Z" fill="#FFFFFF" />
        </svg>
      </div>
    );
  }

  if (variant === 'convergence_ult' || (secondaryElement && secondaryElement !== element)) {
    return (
      <div aria-hidden="true" className={`pointer-events-none absolute z-25 ${dirClass}`}>
        <div className="relative flex items-center">
          <svg viewBox="0 0 200 68" className="vfx-proj-trail-streak w-50 h-17 overflow-visible">
            {/* Twin counter-rotating dual-element helical ribbons with dark ink outlines */}
            <path d="M8 24 Q58 6 106 34 T162 28" fill="none" stroke={INK} strokeWidth="7.2" strokeLinecap="round" />
            <path d="M8 24 Q58 6 106 34 T162 28" fill="none" stroke={ramp.bright} strokeWidth="4" strokeLinecap="round" />
            <path d="M8 44 Q58 62 106 34 T162 40" fill="none" stroke={INK} strokeWidth="7.2" strokeLinecap="round" />
            <path d="M8 44 Q58 62 106 34 T162 40" fill="none" stroke={secRamp.bright} strokeWidth="4" strokeLinecap="round" />
            {/* Primary-element outer wave mantle */}
            <path
              d="M116 34 Q146 10 186 34 Q146 58 116 34 Z"
              fill={accent}
              stroke={INK}
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            {/* Secondary-element swept crescent wings */}
            <path
              d="M134 34 Q148 16 172 34 Q148 52 134 34 Z"
              fill={secRamp.mid}
              stroke={INK}
              strokeWidth="1.8"
            />
            {/* Engraved antique bronze-gold rune collar */}
            <ellipse
              cx="154"
              cy="34"
              rx="8"
              ry="20"
              fill="none"
              stroke={INK}
              strokeWidth="4"
            />
            <ellipse
              cx="154"
              cy="34"
              rx="8"
              ry="20"
              fill="none"
              stroke="#D4A857"
              strokeWidth="2"
              strokeDasharray="5 3"
            />
            {/* Contrasting secondary bright core + specular highlight */}
            <circle cx="162" cy="34" r="9" fill={secRamp.bright} stroke={INK} strokeWidth="2" />
            <circle cx="165" cy="32" r="4.2" fill="#FFFFFF" />
          </svg>
          {showTrail && (
            <>
              <StarSpark color={ramp.bright} className="absolute -top-1 left-12 w-4 h-4" />
              <StarSpark color={secRamp.bright} className="absolute bottom-0 left-24 w-4 h-4" />
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div aria-hidden="true" className={`pointer-events-none absolute z-25 ${dirClass}`}>
      {element === 'fire' && (
        <div className="relative flex items-center">
          <svg viewBox="0 0 176 56" className="vfx-proj-trail-streak w-44 h-14 overflow-visible">
            <defs>
              <linearGradient id={`fireProj-${id}`} x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#991B1B" stopOpacity="0" />
                <stop offset="35%" stopColor="#DC2626" stopOpacity="0.85" />
                <stop offset="72%" stopColor="#F97316" stopOpacity="0.98" />
                <stop offset="100%" stopColor="#FEF08A" stopOpacity="1" />
              </linearGradient>
              <radialGradient id={`fireOrb-${id}`} cx="60%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="40%" stopColor="#FACC15" />
                <stop offset="78%" stopColor="#EA580C" />
                <stop offset="100%" stopColor="#991B1B" />
              </radialGradient>
            </defs>
            <path
              d="M10 28 Q56 12 138 14 Q122 28 138 42 Q56 44 10 28 Z"
              fill={`url(#fireProj-${id})`}
            />
            <path d="M44 28 Q86 20 144 21 Q136 28 144 35 Q86 36 44 28 Z" fill="#FFFBEB" opacity="0.72" />
            <path
              d="M126 11 C154 11 168 20 168 28 C168 36 154 45 126 45 C135 37 135 19 126 11 Z"
              fill={`url(#fireOrb-${id})`}
              stroke={INK}
              strokeWidth="2.4"
            />
            <ellipse cx="148" cy="28" rx="9" ry="6" fill="#FFFFFF" />
          </svg>
          {showTrail && (
            <>
              <GlowMote color="#FEF08A" className="absolute top-0 left-8" />
              <GlowMote color="#FB923C" className="absolute bottom-0 left-16" />
              <StarSpark color="#FFFFFF" className="absolute -top-1 left-28 w-3.5 h-3.5" />
            </>
          )}
        </div>
      )}

      {element === 'water' && (
        <div className="relative flex items-center">
          <svg viewBox="0 0 188 56" className="vfx-proj-trail-streak w-46 h-14 overflow-visible">
            <defs>
              <linearGradient id={`waterProj-${id}`} x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#075985" stopOpacity="0.15" />
                <stop offset="40%" stopColor="#0EA5E9" stopOpacity="0.88" />
                <stop offset="80%" stopColor="#7DD3FC" stopOpacity="0.98" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
              </linearGradient>
            </defs>
            <path d="M4 28 Q54 14 148 16 Q160 28 148 40 Q54 42 4 28 Z" fill={`url(#waterProj-${id})`} />
            <path d="M10 28 L156 22 L156 34 Z" fill="#F0F9FF" opacity="0.85" />
            <path d="M12 22 Q46 8 82 26 T152 26" fill="none" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M18 34 Q54 46 92 28 T156 28" fill="none" stroke="#BAE6FD" strokeWidth="2" strokeLinecap="round" />
            <path
              d="M138 10 Q168 18 182 28 Q168 38 138 46 Q152 28 138 10 Z"
              fill="#38BDF8"
              stroke={INK}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <polygon points="146,19 176,28 146,37" fill="#FFFFFF" />
          </svg>
          {showTrail && (
            <>
              <GlowMote color="#BAE6FD" className="absolute top-0 left-10" />
              <GlowMote color="#E0F2FE" sizeClass="w-2 h-2" className="absolute bottom-0 left-20" />
            </>
          )}
        </div>
      )}

      {element === 'wind' && (
        <div className="relative flex items-center">
          <svg viewBox="0 0 176 52" className="vfx-proj-trail-streak w-44 h-13 overflow-visible">
            <defs>
              <linearGradient id={`windProj-${id}`} x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#0F766E" stopOpacity="0" />
                <stop offset="55%" stopColor="#14B8A6" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#F0FDFA" stopOpacity="1" />
              </linearGradient>
            </defs>
            <path d="M8 22 Q70 10 144 22" fill="none" stroke={`url(#windProj-${id})`} strokeWidth="4" strokeLinecap="round" />
            <path d="M18 32 Q80 42 142 29" fill="none" stroke="#99F6E4" strokeWidth="2.6" strokeLinecap="round" />
            <path
              d="M124 6 Q164 26 124 46 Q142 26 124 6 Z"
              fill="#2DD4BF"
              stroke={INK}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M132 12 Q154 26 132 40 Q142 26 132 12 Z" fill="#F0FDFA" />
          </svg>
          {showTrail && (
            <>
              <GlowMote color="#99F6E4" className="absolute top-0 left-10" />
              <GlowMote color="#CCFBF1" sizeClass="w-2 h-2" className="absolute bottom-1 left-22" />
            </>
          )}
        </div>
      )}

      {element === 'storm' && (
        <div className="relative flex items-center">
          <svg viewBox="0 0 176 56" className="vfx-proj-trail-streak w-44 h-14 overflow-visible">
            <polyline
              points="10,28 38,16 56,36 86,14 108,38 138,18 168,28"
              fill="none"
              stroke={INK}
              strokeWidth="8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <polyline
              points="10,28 38,16 56,36 86,14 108,38 138,18 168,28"
              fill="none"
              stroke="#3B82F6"
              strokeWidth="4.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <polyline
              points="20,26 38,16 56,36 86,14 108,38 138,18 168,28"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="164" cy="28" r="6" fill="#EFF6FF" stroke="#3B82F6" strokeWidth="2.4" />
          </svg>
          {showTrail && (
            <>
              <StarSpark color="#60A5FA" className="absolute -top-1 left-14 w-3.5 h-3.5" />
              <GlowMote color="#93C5FD" sizeClass="w-2 h-2" className="absolute bottom-0 left-28" />
            </>
          )}
        </div>
      )}

      {element === 'earth' && (
        <div className="relative flex items-center">
          <svg viewBox="0 0 168 56" className="vfx-proj-trail-streak w-42 h-14 overflow-visible">
            <path d="M10 28 Q66 16 132 22 L132 34 Q66 40 10 28 Z" fill="#78716C" fillOpacity="0.45" />
            <polygon
              points="118,22 134,8 156,12 166,28 154,44 130,44"
              fill="#57534E"
              stroke={INK}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <polygon points="134,8 156,12 166,28 142,26" fill="#A8A29E" />
            <polyline points="126,34 142,26 156,16" fill="none" stroke="#6EE7B7" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          {showTrail && (
            <>
              <GlowMote color="#A8A29E" className="absolute top-0 left-12" />
              <GlowMote color="#34D399" sizeClass="w-2 h-2" className="absolute bottom-0 left-20" />
            </>
          )}
        </div>
      )}

      {element === 'blood' && (
        <div className="relative flex items-center">
          <svg viewBox="0 0 172 52" className="vfx-proj-trail-streak w-43 h-13 overflow-visible">
            <defs>
              <linearGradient id={`bloodProj-${id}`} x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#881337" stopOpacity="0" />
                <stop offset="45%" stopColor="#E11D48" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#FFE4E6" stopOpacity="1" />
              </linearGradient>
            </defs>
            <path d="M10 26 Q64 14 142 18 L142 34 Q64 38 10 26 Z" fill={`url(#bloodProj-${id})`} />
            <path
              d="M124 8 C154 14 166 22 166 26 C166 30 154 38 124 44 C136 33 136 19 124 8 Z"
              fill="#E11D48"
              stroke={INK}
              strokeWidth="2.4"
            />
            <path d="M134 15 C150 20 157 24 157 26 C157 28 150 32 134 37" fill="none" stroke="#FFE4E6" strokeWidth="2.2" />
          </svg>
          {showTrail && (
            <>
              <GlowMote color="#FB7185" className="absolute top-0 left-12" />
              <GlowMote color="#FDA4AF" sizeClass="w-2 h-2" className="absolute bottom-0 left-22" />
            </>
          )}
        </div>
      )}

      {element === 'curse' && (
        <div className="relative flex items-center">
          <svg viewBox="0 0 176 56" className="vfx-proj-trail-streak w-44 h-14 overflow-visible">
            <defs>
              <linearGradient id={`curseProj-${id}`} x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#3B0764" stopOpacity="0" />
                <stop offset="50%" stopColor="#9333EA" stopOpacity="0.9" />
                <stop offset="100%" stopColor="#E9D5FF" stopOpacity="1" />
              </linearGradient>
            </defs>
            <path d="M10 28 Q68 14 142 20 L142 36 Q68 42 10 28 Z" fill={`url(#curseProj-${id})`} />
            <path d="M18 18 Q54 8 88 28 T144 28" fill="none" stroke="#C084FC" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M22 38 Q58 48 92 28 T144 28" fill="none" stroke="#7E22CE" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="146" cy="28" r="14" fill="#3B0764" stroke="#C084FC" strokeWidth="2.2" />
            <ellipse cx="146" cy="28" rx="9" ry="5" fill="#090B11" stroke="#E9D5FF" strokeWidth="1.6" />
            <circle cx="146" cy="28" r="3" fill="#F3E8FF" />
          </svg>
          {showTrail && (
            <>
              <GlowMote color="#C084FC" className="absolute -top-1 left-14" />
              <GlowMote color="#9333EA" sizeClass="w-2 h-2" className="absolute bottom-0 left-24" />
            </>
          )}
        </div>
      )}

      {element === 'astral' && (
        <div className="relative flex items-center">
          <svg viewBox="0 0 184 64" className="vfx-proj-trail-streak w-46 h-16 overflow-visible -rotate-12">
            <defs>
              <linearGradient id={`astralComet-${id}`} x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#0C4A6E" stopOpacity="0" />
                <stop offset="40%" stopColor="#38BDF8" stopOpacity="0.88" />
                <stop offset="78%" stopColor="#FDE047" stopOpacity="0.96" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
              </linearGradient>
            </defs>
            <path d="M6 32 Q66 12 152 22 L152 42 Q66 52 6 32 Z" fill={`url(#astralComet-${id})`} />
            <path d="M40 32 Q90 24 152 28 L152 36 Q90 40 40 32 Z" fill="#FDE047" opacity="0.85" />
            <circle cx="152" cy="32" r="16" fill="none" stroke="#7DD3FC" strokeWidth="2.2" strokeDasharray="6 4" />
            <polygon
              points="152,10 158,26 176,32 158,38 152,54 146,38 128,32 146,26"
              fill="#FDE047"
              stroke={INK}
              strokeWidth="2.2"
            />
            <circle cx="152" cy="32" r="6" fill="#FFFFFF" />
          </svg>
          {showTrail && (
            <>
              <StarSpark color="#FDE047" className="absolute -top-1 left-14 w-3.5 h-3.5" />
              <GlowMote color="#7DD3FC" sizeClass="w-2.5 h-2.5" className="absolute bottom-0 left-24" />
            </>
          )}
        </div>
      )}

      {element === 'physical' && (
        <div className="relative flex items-center">
          <svg viewBox="0 0 160 44" className="vfx-proj-trail-streak w-40 h-11 overflow-visible">
            <defs>
              <linearGradient id={`physProj-${id}`} x1="0%" y1="50%" x2="100%" y2="50%">
                <stop offset="0%" stopColor="#B45309" stopOpacity="0" />
                <stop offset="60%" stopColor="#FDE68A" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="1" />
              </linearGradient>
            </defs>
            <path d="M12 22 L134 17 L134 27 Z" fill={`url(#physProj-${id})`} />
            <path
              d="M118 6 Q156 22 118 38 Q134 22 118 6 Z"
              fill="#FDE68A"
              stroke={INK}
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M124 11 Q146 22 124 33" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </div>
      )}
    </div>
  );
}

/* ==========================================================================
   COMBAT IMPACT VFX — MULTI-STAGE ELEMENTAL BURSTS & CLEAVES
   ========================================================================== */
export function PixelCombatImpactFx({
  kind,
  color,
  element,
  vfxQuality,
  variant,
  secondaryElement,
  hitCount = 1,
}: PixelImpactVfxProps) {
  const showExtras = vfxQuality === 'high';
  const isMinimal = vfxQuality === 'minimal';
  const ramp = getRamp(element);
  const secRamp = getRamp(secondaryElement ?? element);
  const accent = color || ramp.mid;
  const id = uidSafe(useId());

  if (kind === 'wave') {
    return (
      <div className="relative w-56 h-44 flex items-center justify-center pointer-events-none">
        {!isMinimal && (
          <PerspectiveFloorSeal
            accent="#7DD3FC"
            bright="#E0F2FE"
            dark="#075985"
            className="vfx-perspective-floor-seal absolute -bottom-2 w-48 h-48"
          />
        )}
        <svg viewBox="0 0 144 96" className="combat-fx-wave w-56 h-38 overflow-visible">
          <defs>
            <linearGradient id={`waveGrad-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#F0F9FF" />
              <stop offset="32%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0369A1" />
            </linearGradient>
          </defs>
          <path
            d="M12 78 Q24 32 52 24 Q64 46 76 18 Q106 28 118 52 Q128 32 134 62 Q136 82 120 86 L24 86 Z"
            fill={`url(#waveGrad-${id})`}
            stroke={INK}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M36 32 Q50 20 56 36 M70 24 Q84 12 96 34 M28 74 Q74 62 118 76"
            fill="none"
            stroke="#F0F9FF"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </svg>
        {showExtras && (
          <>
            <GlowMote color="#BAE6FD" className="vfx-water-droplet-a absolute" />
            <GlowMote color="#E0F2FE" className="vfx-water-droplet-b absolute" />
            <GlowMote color="#FFFFFF" sizeClass="w-2 h-2" className="vfx-spark-c absolute" />
            <GlowMote color="#7DD3FC" sizeClass="w-2 h-2" className="vfx-spark-d absolute" />
          </>
        )}
      </div>
    );
  }

  if (kind === 'kelp') {
    return (
      <div className="relative w-48 h-48 flex items-center justify-center pointer-events-none">
        {!isMinimal && (
          <VectorShockRing color="#6EE7B7" sizeClass="w-44 h-44" className="vfx-shockwave-ring-delayed absolute" />
        )}
        <svg viewBox="0 0 112 112" className="combat-fx-kelp w-42 h-42 overflow-visible">
          <circle cx="56" cy="56" r="46" fill={accent} fillOpacity="0.18" stroke={INK} strokeWidth="4" />
          <circle cx="56" cy="56" r="46" fill="none" stroke={accent} strokeWidth="2.4" />
          <circle cx="56" cy="56" r="38" fill="none" stroke="#A7F3D0" strokeWidth="1.5" strokeDasharray="8 5" />
          {[
            { x: 34, top: 28 },
            { x: 56, top: 18 },
            { x: 78, top: 30 },
          ].map((frond, idx) => (
            <path
              key={idx}
              d={`M${frond.x} 90 Q${frond.x - 8} 62 ${frond.x + 5} ${frond.top} Q${frond.x + 12} 58 ${frond.x} 90 Z`}
              fill="#34D399"
              stroke={INK}
              strokeWidth="2.2"
            />
          ))}
        </svg>
        {showExtras && (
          <>
            <GlowMote color="#6EE7B7" className="vfx-spark-a absolute" />
            <GlowMote color="#A7F3D0" className="vfx-spark-b absolute" />
            <StarSpark color="#ECFDF5" className="vfx-spark-d absolute w-4 h-4" />
          </>
        )}
      </div>
    );
  }

  if (kind === 'synergy') {
    return (
      <div className="relative w-60 h-60 flex items-center justify-center pointer-events-none">
        {!isMinimal && (
          <>
            <PerspectiveFloorSeal
              accent={accent}
              bright={ramp.bright}
              dark={ramp.dark}
              className="vfx-perspective-floor-seal absolute -bottom-3 w-52 h-52"
            />
            <RadiantRayBurst
              accent={accent}
              bright={ramp.bright}
              core="#FFFFFF"
              className="vfx-spell-flare-rays absolute w-56 h-56"
            />
          </>
        )}
        <VectorShockRing color={accent} dashed sizeClass="w-48 h-48" className="combat-fx-synergy-ring absolute" />
        <VectorShockRing color="#FFFFFF" sizeClass="w-38 h-38" className="vfx-shockwave-ring absolute" />
        {!isMinimal && (
          <VectorShockRing color={accent} sizeClass="w-44 h-44" className="vfx-shockwave-ring-delayed absolute" />
        )}
        <svg viewBox="0 0 112 112" className="vfx-hit-star absolute w-42 h-42 overflow-visible">
          <polygon
            points="56,4 66,44 108,56 66,68 56,108 46,68 4,56 46,44"
            fill={accent}
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <polygon points="56,18 62,48 94,56 62,64 56,94 50,64 18,56 50,48" fill="#FFFFFF" />
        </svg>
        {showExtras && (
          <>
            <StarSpark color="#FFFFFF" className="vfx-spark-a absolute w-4.5 h-4.5" />
            <StarSpark color="#FFFFFF" className="vfx-spark-b absolute w-4.5 h-4.5" />
            <GlowMote color={accent} className="vfx-spark-c absolute" />
            <StarSpark color="#FEF08A" className="vfx-spark-d absolute w-4.5 h-4.5" />
            <GlowMote color="#FFFFFF" className="vfx-spark-e absolute" />
          </>
        )}
      </div>
    );
  }

  if (element === 'wind') {
    return (
      <div className="relative w-56 h-56 flex items-center justify-center pointer-events-none">
        {!isMinimal && (
          <VectorShockRing color="#99F6E4" sizeClass="w-42 h-42" className="vfx-shockwave-ring-delayed absolute" />
        )}
        <svg viewBox="0 0 128 128" className="vfx-impact-wind w-48 h-48 overflow-visible">
          <circle cx="64" cy="64" r="54" fill="none" stroke={INK} strokeWidth="4.5" strokeDasharray="24 10" />
          <circle cx="64" cy="64" r="54" fill="none" stroke="#5EEAD4" strokeWidth="2.5" strokeDasharray="24 10" />
          <circle cx="64" cy="64" r="38" fill="none" stroke="#F0FDFA" strokeWidth="2.2" strokeDasharray="18 8" />
          <circle cx="64" cy="64" r="22" fill="none" stroke="#2DD4BF" strokeWidth="2" strokeDasharray="12 6" />
          <path d="M18 46 Q64 16 106 42 Q64 26 22 52 Z" fill="#CCFBF1" stroke={INK} strokeWidth="1.6" />
          <path d="M110 82 Q64 112 22 86 Q64 102 106 76 Z" fill="#2DD4BF" stroke={INK} strokeWidth="1.6" />
        </svg>
        <svg viewBox="0 0 120 20" className="vfx-wind-ribbon absolute w-48 h-6 overflow-visible">
          <path d="M4 10 Q60 2 116 10 Q60 18 4 10 Z" fill="#5EEAD4" stroke={INK} strokeWidth="1.8" />
          <path d="M22 10 Q60 6 98 10 Q60 14 22 10 Z" fill="#FFFFFF" />
        </svg>
        {showExtras && (
          <>
            <GlowMote color="#CCFBF1" className="vfx-wind-particle-a absolute" />
            <GlowMote color="#5EEAD4" className="vfx-wind-particle-b absolute" style={{ animationDelay: '0.04s' }} />
            <GlowMote color="#99F6E4" sizeClass="w-3.5 h-1.5" className="vfx-wind-particle-c absolute" style={{ animationDelay: '0.08s' }} />
            <GlowMote color="#A7F3D0" sizeClass="w-1.5 h-3.5" className="vfx-wind-particle-a absolute" style={{ animationDelay: '0.12s' }} />
            <GlowMote color="#F0FDFA" sizeClass="w-3.5 h-1.5" className="vfx-wind-particle-b absolute" style={{ animationDelay: '0.14s' }} />
          </>
        )}
      </div>
    );
  }

  if (kind === 'status') {
    return (
      <div className="relative w-44 h-44 flex items-center justify-center pointer-events-none">
        <VectorShockRing color={accent} dashed sizeClass="w-36 h-36" className="combat-fx-status" />
        {!isMinimal && (
          <>
            <VectorShockRing color={accent} sizeClass="w-30 h-30" className="vfx-shockwave-ring absolute" />
            <StarSpark color={accent} className="vfx-hit-star absolute w-16 h-16" />
          </>
        )}
        {showExtras && (
          <>
            <GlowMote color={accent} className="vfx-spark-a absolute" />
            <StarSpark color="#FFFFFF" className="vfx-spark-b absolute w-3.5 h-3.5" />
            <GlowMote color="#FFFFFF" sizeClass="w-2 h-2" className="vfx-spark-d absolute" />
          </>
        )}
      </div>
    );
  }

  if (variant === 'arrow_volley') {
    const arrowCount = Math.min(3, Math.max(1, hitCount));
    return (
      <div className="relative w-52 h-52 flex items-center justify-center pointer-events-none">
        <VectorShockRing color={accent} dashed sizeClass="w-34 h-34" className="vfx-shockwave-ring absolute" />
        <svg viewBox="0 0 112 112" className="vfx-hit-star w-44 h-44 overflow-visible">
          <circle cx="56" cy="56" r="24" fill="none" stroke={accent} strokeWidth="2.2" strokeDasharray="6 4" />
          <line x1="56" y1="22" x2="56" y2="90" stroke={ramp.bright} strokeWidth="1.6" />
          <line x1="22" y1="56" x2="90" y2="56" stroke={ramp.bright} strokeWidth="1.6" />
          {Array.from({ length: arrowCount }).map((_, idx) => {
            const ox = (idx - (arrowCount - 1) / 2) * 14;
            const oy = (idx % 2 === 0 ? -1 : 1) * idx * 8;
            return (
              <g key={idx} transform={`translate(${ox} ${oy}) rotate(-28 56 56)`}>
                <line x1="16" y1="56" x2="72" y2="56" stroke={INK} strokeWidth="4.6" strokeLinecap="round" />
                <line x1="18" y1="56" x2="72" y2="56" stroke={ramp.bright} strokeWidth="2.2" strokeLinecap="round" />
                <polygon points="66,50 84,56 66,62" fill="#FFFFFF" stroke={INK} strokeWidth="1.5" />
              </g>
            );
          })}
        </svg>
        {showExtras && (
          <>
            <StarSpark color="#FFFFFF" className="vfx-spark-a absolute w-4 h-4" />
            <GlowMote color={accent} className="vfx-spark-b absolute" />
          </>
        )}
      </div>
    );
  }

  if (variant === 'heavy_cleave') {
    return (
      <div className="relative w-56 h-56 flex items-center justify-center pointer-events-none">
        <VectorShockRing color={accent} sizeClass="w-44 h-44" className="vfx-shockwave-ring absolute" />
        <svg viewBox="0 0 112 112" className="vfx-cleave-arc-a w-50 h-50 overflow-visible">
          <path d="M8 98 Q56 34 106 8 Q68 54 18 104 Z" fill={accent} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
          <path d="M18 92 Q58 44 98 16 Q66 52 24 96 Z" fill="#FFFFFF" />
          <polyline points="20,94 42,88 58,98 84,86 98,94" fill="none" stroke={ramp.bright} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
        <StarSpark color={accent} className="vfx-hit-star absolute w-18 h-18" />
        {showExtras && (
          <>
            <GlowMote color="#FEF08A" className="vfx-spark-a absolute" />
            <GlowMote color="#FFFFFF" className="vfx-spark-d absolute" />
          </>
        )}
      </div>
    );
  }

  if (variant === 'multi_flurry') {
    return (
      <div className="relative w-56 h-56 flex items-center justify-center pointer-events-none">
        <VectorShockRing color={accent} sizeClass="w-38 h-38" className="vfx-shockwave-ring absolute" />
        <svg viewBox="0 0 112 112" className="vfx-cleave-arc-a absolute w-46 h-46 overflow-visible">
          <path d="M14 92 Q54 44 96 14 Q62 54 22 98 Z" fill={accent} stroke={INK} strokeWidth="2.2" />
          <path d="M98 90 Q58 46 14 18 Q50 56 90 96 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2.2" />
        </svg>
        {!isMinimal && (
          <svg viewBox="0 0 112 112" className="vfx-cleave-arc-b absolute w-44 h-44 overflow-visible">
            <path d="M12 56 Q56 44 100 56 Q56 62 12 56 Z" fill={ramp.bright} stroke={INK} strokeWidth="2" />
            <path d="M56 12 Q64 56 56 100 Q48 56 56 12 Z" fill="#FFFFFF" stroke={INK} strokeWidth="2" />
          </svg>
        )}
        {showExtras && (
          <>
            <StarSpark color={ramp.bright} className="vfx-spark-a absolute w-4 h-4" />
            <StarSpark color="#FFFFFF" className="vfx-spark-b absolute w-4 h-4" />
            <GlowMote color={accent} className="vfx-spark-d absolute" />
          </>
        )}
      </div>
    );
  }

  if (variant === 'chi_palm') {
    return (
      <div className="relative w-56 h-56 flex items-center justify-center pointer-events-none">
        <VectorShockRing color={accent} sizeClass="w-46 h-46" className="vfx-shockwave-ring-delayed absolute" />
        <VectorShockRing color={ramp.bright} sizeClass="w-38 h-38" className="vfx-shockwave-ring absolute" />
        {!isMinimal && (
          <VectorShockRing color="#FFFFFF" dashed sizeClass="w-28 h-28" className="vfx-cast-inner-spin absolute" />
        )}
        <StarSpark color={ramp.bright} coreColor="#FFFFFF" className="vfx-hit-star w-20 h-20" />
      </div>
    );
  }

  if (variant === 'spirit_blade') {
    return (
      <div className="relative w-56 h-56 flex items-center justify-center pointer-events-none">
        <VectorShockRing color={accent} sizeClass="w-42 h-42" className="vfx-shockwave-ring absolute" />
        <svg viewBox="0 0 112 112" className="vfx-hit-star w-46 h-46 overflow-visible">
          {[0, 55, -55].map((deg) => (
            <g key={deg} transform={`rotate(${deg} 56 56)`}>
              <polygon points="56,6 62,54 56,104 50,54" fill="#E0F2FE" stroke={INK} strokeWidth="2" />
              <polygon points="56,14 59,54 56,94 53,54" fill={deg === 0 ? '#FFFFFF' : '#7DD3FC'} />
            </g>
          ))}
        </svg>
        {showExtras && (
          <>
            <StarSpark color="#FDE047" className="vfx-spark-a absolute w-4.5 h-4.5" />
            <StarSpark color="#7DD3FC" className="vfx-spark-b absolute w-4.5 h-4.5" />
          </>
        )}
      </div>
    );
  }

  if (variant === 'shadow_strike') {
    return (
      <div className="relative w-56 h-56 flex items-center justify-center pointer-events-none">
        <VectorShockRing color="#7E22CE" dashed sizeClass="w-42 h-42" className="vfx-shockwave-ring absolute" />
        <svg viewBox="0 0 112 112" className="vfx-cleave-arc-a w-46 h-46 overflow-visible">
          <circle cx="56" cy="56" r="24" fill="#090B11" fillOpacity="0.65" stroke="#C084FC" strokeWidth="2" />
          <path d="M12 96 Q56 44 100 12 Q64 56 20 100 Z" fill="#A855F7" stroke={INK} strokeWidth="2.4" />
          <path d="M100 96 Q56 44 12 12 Q48 56 92 100 Z" fill="#E9D5FF" stroke={INK} strokeWidth="2.4" />
        </svg>
      </div>
    );
  }

  if (variant === 'pack_command') {
    return (
      <div className="relative w-56 h-56 flex items-center justify-center pointer-events-none">
        <VectorShockRing color={accent} sizeClass="w-40 h-40" className="vfx-shockwave-ring absolute" />
        <svg viewBox="0 0 112 112" className="vfx-cleave-arc-a w-46 h-46 overflow-visible">
          {[0, 1, 2].map((idx) => (
            <path
              key={idx}
              d={`M${14 + idx * 10} ${82 + idx * 8} Q54 ${30 + idx * 8} ${90 + idx * 6} ${16 + idx * 10} Q58 ${44 + idx * 8} ${22 + idx * 10} ${90 + idx * 6} Z`}
              fill={idx === 1 ? '#FFFFFF' : accent}
              stroke={INK}
              strokeWidth="2.2"
            />
          ))}
        </svg>
      </div>
    );
  }

  if (variant === 'siphon_drain') {
    return (
      <div className="relative w-56 h-56 flex items-center justify-center pointer-events-none">
        <VectorShockRing color={accent} sizeClass="w-42 h-42" className="vfx-shockwave-ring absolute" />
        <svg viewBox="0 0 112 112" className="vfx-cast-inner-spin w-44 h-44 overflow-visible">
          <circle cx="56" cy="56" r="38" fill={ramp.dark} fillOpacity="0.32" stroke={accent} strokeWidth="2.6" strokeDasharray="12 6" />
          <path d="M56 18 A38 38 0 0 1 94 56 Q72 56 56 56 Z" fill={accent} fillOpacity="0.45" />
          <path d="M56 94 A38 38 0 0 1 18 56 Q40 56 56 56 Z" fill={ramp.bright} fillOpacity="0.45" />
          <circle cx="56" cy="56" r="10" fill={INK} stroke="#FFE4E6" strokeWidth="2" />
        </svg>
      </div>
    );
  }

  if (variant === 'sky_bombard') {
    return (
      <div className="relative w-56 h-64 flex items-center justify-center pointer-events-none">
        {!isMinimal && (
          <>
            <RadiantLightPillar accent={accent} bright={ramp.bright} core="#FFFFFF" className="vfx-cast-pillar-beam absolute bottom-4 w-38 h-60 rotate-180" />
            <PerspectiveFloorSeal accent={accent} bright={ramp.bright} dark={ramp.dark} className="vfx-perspective-floor-seal absolute -bottom-2 w-50 h-50" />
          </>
        )}
        <VectorShockRing color={ramp.bright} sizeClass="w-44 h-44" className="vfx-shockwave-ring absolute" />
        <RadiantRayBurst accent={accent} bright={ramp.bright} core="#FFFFFF" className="vfx-spell-flare-rays absolute w-48 h-48" />
      </div>
    );
  }

  if (variant === 'convergence_ult') {
    return (
      <div className="relative w-60 h-60 flex items-center justify-center pointer-events-none">
        {!isMinimal && (
          <>
            <PerspectiveFloorSeal accent={accent} bright={secRamp.bright} dark={ramp.dark} className="vfx-perspective-floor-seal absolute -bottom-3 w-52 h-52" />
            <RadiantRayBurst accent={accent} bright={secRamp.bright} core="#FFFFFF" className="vfx-spell-flare-rays absolute w-56 h-56" />
          </>
        )}
        <VectorShockRing color={accent} dashed sizeClass="w-48 h-48" className="combat-fx-synergy-ring absolute" />
        <VectorShockRing color={secRamp.bright} sizeClass="w-40 h-40" className="vfx-shockwave-ring absolute" />
        {showExtras && (
          <>
            <StarSpark color={accent} className="vfx-spark-a absolute w-5 h-5" />
            <StarSpark color={secRamp.bright} className="vfx-spark-b absolute w-5 h-5" />
            <GlowMote color="#FFFFFF" className="vfx-spark-c absolute" />
          </>
        )}
      </div>
    );
  }

  if (element === 'fire') {
    return (
      <div className="relative w-56 h-56 flex items-center justify-center pointer-events-none">
        {!isMinimal && (
          <>
            <RadiantRayBurst accent="#F97316" bright="#FEF08A" core="#FFFBEB" className="vfx-spell-flare-rays absolute w-52 h-52" />
            <VectorShockRing color="#FB923C" dashed sizeClass="w-46 h-46" className="vfx-shockwave-ring-delayed absolute" />
          </>
        )}
        <VectorShockRing color="#FEF08A" sizeClass="w-40 h-40" className="vfx-shockwave-ring absolute" />
        <svg viewBox="0 0 112 112" className="vfx-impact-fire w-44 h-44 overflow-visible">
          <defs>
            <radialGradient id={`fireBurst-${id}`} cx="50%" cy="62%" r="54%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="32%" stopColor="#FACC15" />
              <stop offset="68%" stopColor="#F97316" />
              <stop offset="100%" stopColor="#991B1B" />
            </radialGradient>
          </defs>
          <path
            d="M56 6 C68 28 84 36 86 58 C94 50 96 68 88 82 C78 96 66 102 56 102 C46 102 34 96 24 82 C16 68 18 50 26 58 C28 36 44 28 56 6 Z"
            fill={`url(#fireBurst-${id})`}
            stroke={INK}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M56 32 C64 46 72 56 70 72 C68 84 62 90 56 90 C50 90 44 84 42 72 C40 56 48 46 56 32 Z"
            fill="#FEF08A"
          />
          <ellipse cx="56" cy="70" rx="10" ry="12" fill="#FFFFFF" />
        </svg>
        {showExtras && (
          <>
            <GlowMote color="#FEF08A" className="vfx-ember-rise-a absolute" />
            <GlowMote color="#FB923C" className="vfx-ember-rise-b absolute" style={{ animationDelay: '0.06s' }} />
            <StarSpark color="#FFFBEB" className="vfx-spark-a absolute w-4 h-4" />
            <GlowMote color="#FDE047" className="vfx-spark-c absolute" />
            <GlowMote color="#FCA5A5" sizeClass="w-2 h-2" className="vfx-spark-d absolute" />
            <StarSpark color="#FEF08A" className="vfx-spark-e absolute w-4 h-4" />
          </>
        )}
      </div>
    );
  }

  if (element === 'water') {
    return (
      <div className="relative w-56 h-52 flex items-center justify-center pointer-events-none">
        {!isMinimal && (
          <PerspectiveFloorSeal
            accent="#7DD3FC"
            bright="#E0F2FE"
            dark="#075985"
            className="vfx-perspective-floor-seal absolute -bottom-3 w-48 h-48"
          />
        )}
        <VectorShockRing color="#E0F2FE" sizeClass="w-40 h-40" className="vfx-shockwave-ring absolute" />
        <svg viewBox="0 0 128 96" className="vfx-water-crown w-48 h-36 overflow-visible">
          <defs>
            <linearGradient id={`waterCrown-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#F0F9FF" />
              <stop offset="45%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0369A1" />
            </linearGradient>
          </defs>
          <path
            d="M14 78 Q22 40 32 30 Q42 54 50 42 Q58 14 64 10 Q70 14 78 42 Q86 54 96 30 Q106 40 114 78 Q90 88 64 88 Q38 88 14 78 Z"
            fill={`url(#waterCrown-${id})`}
            stroke={INK}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M58 24 Q64 12 70 24 M30 42 Q35 32 40 46 M98 42 Q93 32 88 46" fill="none" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
        {showExtras && (
          <>
            <GlowMote color="#E0F2FE" className="vfx-water-droplet-a absolute" />
            <GlowMote color="#BAE6FD" className="vfx-water-droplet-b absolute" />
            <GlowMote color="#E0F2FE" className="vfx-spark-a absolute" />
            <GlowMote color="#7DD3FC" className="vfx-spark-b absolute" />
            <GlowMote color="#FFFFFF" sizeClass="w-2 h-2" className="vfx-spark-d absolute" />
          </>
        )}
      </div>
    );
  }

  if (element === 'storm') {
    return (
      <div className="relative w-56 h-60 flex items-center justify-center pointer-events-none">
        {!isMinimal && (
          <PerspectiveFloorSeal
            accent="#60A5FA"
            bright="#EFF6FF"
            dark="#1E3A8A"
            className="vfx-perspective-floor-seal absolute -bottom-3 w-48 h-48"
          />
        )}
        <VectorShockRing color="#DBEAFE" sizeClass="w-38 h-38" className="vfx-shockwave-ring absolute" />
        <svg viewBox="0 0 96 144" className="vfx-impact-storm w-40 h-52 -mt-6 overflow-visible">
          <polygon
            points="58,4 28,62 48,62 34,136 74,72 52,72"
            fill="#3B82F6"
            stroke={INK}
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          <polygon points="56,14 35,58 52,58 40,120 66,76 48,76" fill="#FFFFFF" />
        </svg>
        {!isMinimal && (
          <svg viewBox="0 0 96 144" className="vfx-lightning-fork absolute w-40 h-52 -mt-6 overflow-visible">
            <polyline points="20,24 8,48 22,58 10,88" fill="none" stroke="#93C5FD" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points="78,34 88,58 72,70 84,98" fill="none" stroke="#DBEAFE" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
        {showExtras && (
          <>
            <StarSpark color="#60A5FA" className="vfx-spark-a absolute w-4.5 h-4.5" />
            <GlowMote color="#93C5FD" className="vfx-spark-b absolute" />
            <StarSpark color="#FFFFFF" className="vfx-spark-c absolute w-4 h-4" />
            <GlowMote color="#DBEAFE" sizeClass="w-2 h-2" className="vfx-spark-d absolute" />
            <GlowMote color="#FFFFFF" sizeClass="w-2 h-2" className="vfx-spark-e absolute" />
          </>
        )}
      </div>
    );
  }

  if (element === 'earth') {
    return (
      <div className="relative w-56 h-52 flex items-center justify-center pointer-events-none">
        {!isMinimal && (
          <PerspectiveFloorSeal
            accent="#78716C"
            bright="#6EE7B7"
            dark="#1C1917"
            className="vfx-perspective-floor-seal absolute -bottom-3 w-48 h-48"
          />
        )}
        <VectorShockRing color="#A8A29E" sizeClass="w-40 h-40" className="vfx-shockwave-ring absolute" />
        <svg viewBox="0 0 136 96" className="vfx-earth-erupt w-52 h-38 overflow-visible">
          <polyline points="12,88 38,84 68,90 98,84 124,88" fill="none" stroke="#1C1917" strokeWidth="4.5" strokeLinecap="round" />
          <polyline points="20,87 48,85 68,89 92,85 116,87" fill="none" stroke="#6EE7B7" strokeWidth="1.8" strokeLinecap="round" />
          {[
            { pts: '14,88 22,46 38,88', fill: '#44403C', hi: '22,46 31,88 22,88' },
            { pts: '30,88 46,24 62,88', fill: '#57534E', hi: '46,24 54,88 46,88' },
            { pts: '52,88 68,8 84,88', fill: '#78716C', hi: '68,8 76,88 68,88' },
            { pts: '74,88 90,26 106,88', fill: '#57534E', hi: '90,26 98,88 90,88' },
            { pts: '98,88 112,44 124,88', fill: '#44403C', hi: '112,44 118,88 112,88' },
          ].map((spire, idx) => (
            <g key={idx}>
              <polygon points={spire.pts} fill={spire.fill} stroke={INK} strokeWidth="2.8" strokeLinejoin="round" />
              <polygon points={spire.hi} fill="#D6D3D1" opacity="0.72" />
            </g>
          ))}
        </svg>
        {showExtras && (
          <>
            <GlowMote color="#6EE7B7" className="vfx-earth-shard-a absolute w-3 h-3" />
            <GlowMote color="#A8A29E" className="vfx-earth-shard-b absolute w-3 h-3" />
            <GlowMote color="#A7F3D0" className="vfx-spark-a absolute" />
            <GlowMote color="#34D399" className="vfx-spark-b absolute" />
            <GlowMote color="#ECFDF5" sizeClass="w-2 h-2" className="vfx-spark-d absolute" />
          </>
        )}
      </div>
    );
  }

  if (element === 'blood') {
    return (
      <div className="relative w-56 h-56 flex items-center justify-center pointer-events-none">
        {!isMinimal && (
          <VectorShockRing color="#FB7185" sizeClass="w-44 h-44" className="vfx-shockwave-ring-delayed absolute" />
        )}
        <VectorShockRing color="#FFE4E6" sizeClass="w-38 h-38" className="vfx-shockwave-ring absolute" />
        <svg viewBox="0 0 112 112" className="vfx-impact-blood w-44 h-44 overflow-visible">
          <path
            d="M56 16 C70 30 92 42 86 64 C94 78 76 98 56 94 C36 98 18 78 26 64 C20 42 42 30 56 16 Z"
            fill="#E11D48"
            fillOpacity="0.82"
            stroke={INK}
            strokeWidth="2.6"
          />
          <circle cx="56" cy="56" r="14" fill="#FFE4E6" opacity="0.85" />
        </svg>
        {!isMinimal && (
          <>
            <svg viewBox="0 0 112 112" className="vfx-cleave-arc-a absolute w-46 h-46 overflow-visible">
              <path d="M16 94 Q54 44 98 18 Q62 56 24 98 Z" fill="#FFE4E6" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            </svg>
            <svg viewBox="0 0 112 112" className="vfx-cleave-arc-b absolute w-44 h-44 overflow-visible">
              <path d="M96 94 Q58 44 14 18 Q50 56 88 98 Z" fill="#FB7185" stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
            </svg>
          </>
        )}
        {showExtras && (
          <>
            <GlowMote color="#FB7185" className="vfx-spark-a absolute" />
            <GlowMote color="#FFE4E6" className="vfx-spark-b absolute" />
            <GlowMote color="#FDA4AF" sizeClass="w-2 h-2" className="vfx-spark-c absolute" />
            <GlowMote color="#E11D48" className="vfx-spark-d absolute" />
            <StarSpark color="#FFE4E6" className="vfx-spark-e absolute w-4 h-4" />
          </>
        )}
      </div>
    );
  }

  if (element === 'curse') {
    return (
      <div className="relative w-56 h-56 flex items-center justify-center pointer-events-none">
        {!isMinimal && (
          <VectorShockRing color="#C084FC" sizeClass="w-44 h-44" className="vfx-shockwave-ring-delayed absolute" />
        )}
        <svg viewBox="0 0 128 128" className="vfx-curse-hex w-48 h-48 overflow-visible">
          <circle cx="64" cy="64" r="54" fill="#3B0764" fillOpacity="0.42" stroke={INK} strokeWidth="4.5" strokeDasharray="14 6" />
          <circle cx="64" cy="64" r="54" fill="none" stroke="#C084FC" strokeWidth="2.6" strokeDasharray="14 6" />
          <polyline points="10,16 32,38 26,48 48,54" fill="none" stroke="#C084FC" strokeWidth="2.2" />
          <polyline points="118,16 96,38 102,48 80,54" fill="none" stroke="#A855F7" strokeWidth="2.2" />
          <polyline points="10,112 32,90 26,80 48,74" fill="none" stroke="#A855F7" strokeWidth="2.2" />
          <polyline points="118,112 96,90 102,80 80,74" fill="none" stroke="#C084FC" strokeWidth="2.2" />
          <polygon points="64,14 110,94 18,94" fill="none" stroke="#E9D5FF" strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="64,114 110,34 18,34" fill="none" stroke="#9333EA" strokeWidth="2.4" strokeLinejoin="round" />
          <ellipse cx="64" cy="64" rx="16" ry="9" fill={INK} stroke="#F3E8FF" strokeWidth="2" />
          <circle cx="64" cy="64" r="4.5" fill="#F3E8FF" />
        </svg>
        {showExtras && (
          <>
            <GlowMote color="#C084FC" className="vfx-cast-mote-a absolute" />
            <StarSpark color="#F3E8FF" className="vfx-cast-mote-b absolute w-4 h-4" />
            <GlowMote color="#9333EA" className="vfx-spark-d absolute" />
            <GlowMote color="#E9D5FF" sizeClass="w-2 h-2" className="vfx-spark-e absolute" />
          </>
        )}
      </div>
    );
  }

  if (element === 'astral') {
    return (
      <div className="relative w-56 h-56 flex items-center justify-center pointer-events-none">
        {!isMinimal && (
          <>
            <RadiantRayBurst accent="#38BDF8" bright="#FDE047" core="#FFFFFF" className="vfx-spell-flare-rays absolute w-52 h-52" />
            <VectorShockRing color="#7DD3FC" sizeClass="w-46 h-46" className="vfx-shockwave-ring-delayed absolute" />
          </>
        )}
        <VectorShockRing color="#FDE047" sizeClass="w-40 h-40" className="vfx-shockwave-ring absolute" />
        <svg viewBox="0 0 112 112" className="vfx-astral-nova w-46 h-46 overflow-visible">
          <circle cx="56" cy="56" r="46" fill="none" stroke="#7DD3FC" strokeWidth="2" strokeDasharray="10 6" />
          <polygon
            points="56,6 66,44 106,56 66,68 56,106 46,68 6,56 46,44"
            fill="#38BDF8"
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <polygon points="56,18 62,48 92,56 62,64 56,94 50,64 20,56 50,48" fill="#FDE047" />
          <circle cx="56" cy="56" r="10" fill="#FFFFFF" />
        </svg>
        {showExtras && (
          <>
            <StarSpark color="#FDE047" className="vfx-spark-a absolute w-4.5 h-4.5" />
            <StarSpark color="#7DD3FC" className="vfx-spark-b absolute w-4.5 h-4.5" />
            <GlowMote color="#FFFFFF" className="vfx-spark-c absolute" />
            <GlowMote color="#BAE6FD" className="vfx-spark-d absolute" />
            <StarSpark color="#FDE047" className="vfx-spark-e absolute w-4 h-4" />
          </>
        )}
      </div>
    );
  }

  if (kind === 'physical') {
    return (
      <div className="relative w-52 h-52 flex items-center justify-center pointer-events-none">
        <VectorShockRing color={accent} sizeClass="w-38 h-38" className="vfx-shockwave-ring absolute" />
        <svg viewBox="0 0 112 112" className="vfx-cleave-arc-a absolute w-46 h-46 overflow-visible">
          <path d="M12 96 Q54 42 102 12 Q64 56 20 100 Z" fill={accent} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M22 90 Q58 48 96 18 Q64 54 26 94 Z" fill="#FFFFFF" />
        </svg>
        {!isMinimal && (
          <svg viewBox="0 0 112 112" className="vfx-cleave-arc-b absolute w-44 h-44 overflow-visible">
            <path d="M100 96 Q58 42 10 12 Q48 56 92 100 Z" fill={accent} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
          </svg>
        )}
        <StarSpark color={accent} className="vfx-hit-star absolute w-18 h-18" />
        {showExtras && (
          <>
            <GlowMote color="#FEF08A" className="vfx-spark-a absolute" />
            <GlowMote color="#FFFFFF" className="vfx-spark-b absolute" />
            <GlowMote color="#FDE68A" sizeClass="w-2 h-2" className="vfx-spark-c absolute" />
            <GlowMote color="#FFFFFF" sizeClass="w-2 h-2" className="vfx-spark-d absolute" />
            <GlowMote color="#FBBF24" sizeClass="w-2 h-2" className="vfx-spark-e absolute" />
          </>
        )}
      </div>
    );
  }

  // Default Arcane Burst
  return (
    <div className="relative w-52 h-52 flex items-center justify-center pointer-events-none">
      {!isMinimal && (
        <VectorShockRing color={accent} sizeClass="w-42 h-42" className="vfx-shockwave-ring-delayed absolute" />
      )}
      <svg viewBox="0 0 112 112" className="combat-fx-magic w-40 h-40 overflow-visible">
        <circle cx="56" cy="56" r="46" fill={accent} fillOpacity="0.16" stroke={INK} strokeWidth="4" />
        <circle cx="56" cy="56" r="46" fill="none" stroke={accent} strokeWidth="2.5" />
        <circle cx="56" cy="56" r="36" fill="none" stroke="#FFFFFF" strokeWidth="1.4" strokeDasharray="8 5" />
        <polygon points="56,14 96,82 16,82" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinejoin="round" />
        <polygon points="56,98 96,30 16,30" fill="none" stroke={accent} strokeWidth="2.2" strokeLinejoin="round" />
        <circle cx="56" cy="56" r="10" fill="#FFFFFF" stroke={accent} strokeWidth="2" />
      </svg>
      {showExtras && (
        <>
          <StarSpark color="#FFFFFF" className="vfx-spark-a absolute w-4 h-4" />
          <GlowMote color="#FEF08A" className="vfx-spark-b absolute" />
          <GlowMote color={accent} className="vfx-spark-d absolute" />
          <GlowMote color="#FFFFFF" sizeClass="w-2 h-2" className="vfx-spark-e absolute" />
        </>
      )}
    </div>
  );
}

/* ==========================================================================
   UNIT STATUS VFX — LUMINOUS TRANSLUCENT AURAS (NO COMIC STICKER OUTLINES)
   ========================================================================== */
export function PixelUnitStatusVfx({
  statuses,
  windEvadeActive,
  useCanvasVfx = false,
  hasActiveBuffs = false,
  hasActiveDebuffs = false,
  hasRegen = false,
  hasWardShield = false,
}: PixelStatusVfxProps) {
  const has = (id: StatusEffectId) => statuses.some((s) => s.id === id);
  const isBurning = has('burning');
  const isDrenched = has('drenched');
  const isVenom = has('venom');
  const isStunned = has('stunned');
  const isSuspended = has('suspended');
  const isBleeding = has('bleeding') || has('maimed');
  const isCursed = has('cursed');
  const isOiled = has('oiled');
  const isSlowed = has('slowed');
  const isShielded = has('shielded') || hasWardShield;
  const isArmorBreak = has('armor_break');
  const isBlind = has('blind');

  if (
    !windEvadeActive &&
    !isBurning &&
    !isDrenched &&
    !isVenom &&
    !isStunned &&
    !isSuspended &&
    !isBleeding &&
    !isCursed &&
    !isOiled &&
    !isSlowed &&
    !isShielded &&
    !isArmorBreak &&
    !isBlind &&
    !hasActiveBuffs &&
    !hasActiveDebuffs &&
    !hasRegen
  ) {
    return null;
  }

  // Determine primary sprite tint pulse color by highest-impact active condition
  const tintHex = isStunned
    ? '#FACC15'
    : isSuspended
      ? '#C084FC'
      : isBurning
        ? '#F97316'
        : isVenom
          ? '#22C55E'
          : isBleeding
            ? '#EF4444'
            : isSlowed || isDrenched
              ? '#38BDF8'
              : isCursed || isArmorBreak || isBlind || hasActiveDebuffs
                ? '#A855F7'
                : hasRegen
                  ? '#22C55E'
                  : isShielded
                    ? '#38BDF8'
                    : hasActiveBuffs
                      ? '#FBBF24'
                      : undefined;

  return (
    <div aria-hidden="true" className="pointer-events-none absolute -inset-4 z-10 overflow-visible">
      {/* Direct Sprite Tint Pulse Overlay */}
      {tintHex && (
        <div
          className="vfx-status-tint-pulse absolute inset-1 rounded-full"
          style={{
            background: `radial-gradient(ellipse at center, ${tintHex}42 0%, ${tintHex}1C 52%, transparent 76%)`,
            mixBlendMode: 'screen',
          }}
        />
      )}

      {/* Wind Evade Veil */}
      {windEvadeActive && (
        <div className="vfx-status-wind-evade absolute -inset-2 flex items-center justify-center">
          <svg
            viewBox="0 0 96 96"
            shapeRendering="crispEdges"
            className="w-full h-full overflow-visible pixelated"
            style={{ filter: 'drop-shadow(0 0 7px rgba(45,212,191,0.75))' }}
          >
            <circle cx="48" cy="48" r="42" fill="none" stroke="#5EEAD4" strokeWidth="1.8" strokeDasharray="16 9" strokeOpacity="0.85" />
            <path d="M20 16 Q48 4 76 16" fill="none" stroke="#CCFBF1" strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.9" />
            <path d="M20 80 Q48 92 76 80" fill="none" stroke="#2DD4BF" strokeWidth="1.8" strokeLinecap="round" strokeOpacity="0.85" />
          </svg>
          {!useCanvasVfx && (
            <>
              <GlowMote color="#99F6E4" className="vfx-wind-veil-mote absolute top-1/2 left-1/2 -ml-1 -mt-1" />
              <GlowMote
                color="#ECFDF5"
                sizeClass="w-2 h-2"
                className="vfx-wind-veil-mote absolute top-1/2 left-1/2 -ml-0.5 -mt-0.5"
                style={{ animationDelay: '-0.9s' }}
              />
            </>
          )}
        </div>
      )}

      {/* Protective Ward Energy Bubble */}
      {isShielded && (
        <svg
          viewBox="0 0 96 96"
          className="vfx-status-shield-prism absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)] overflow-visible"
          style={{ filter: 'drop-shadow(0 0 11px rgba(56,189,248,0.62))' }}
        >
          <defs>
            <radialGradient id="statusWardBubbleGrad" cx="34%" cy="30%" r="68%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
              <stop offset="32%" stopColor="#BAE6FD" stopOpacity="0.14" />
              <stop offset="72%" stopColor="#38BDF8" stopOpacity="0.11" />
              <stop offset="92%" stopColor="#0EA5E9" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0.54" />
            </radialGradient>
          </defs>
          <circle
            cx="48"
            cy="48"
            r="43"
            fill="url(#statusWardBubbleGrad)"
            stroke="#38BDF8"
            strokeWidth="2.1"
            strokeOpacity="0.88"
          />
          <circle
            cx="48"
            cy="48"
            r="40"
            fill="none"
            stroke="#E0F2FE"
            strokeWidth="0.9"
            strokeOpacity="0.5"
          />
          <path
            d="M19 38 A31 31 0 0 1 44 14"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeOpacity="0.78"
          />
          <ellipse
            cx="28"
            cy="24"
            rx="4.8"
            ry="2.6"
            transform="rotate(-34 28 24)"
            fill="#FFFFFF"
            fillOpacity="0.64"
          />
          <path
            d="M72 60 A29 29 0 0 1 54 78"
            fill="none"
            stroke="#BAE6FD"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeOpacity="0.5"
          />
          <circle cx="77" cy="24" r="2.2" fill="#E0F2FE" fillOpacity="0.75" />
          <circle cx="20" cy="71" r="1.7" fill="#7DD3FC" fillOpacity="0.65" />
        </svg>
      )}

      {/* Orbiting Golden Pixel Runes for Active Buffs */}
      {hasActiveBuffs && (
        <div className="vfx-status-buff-orbit absolute -inset-2 flex items-center justify-center">
          <svg
            viewBox="0 0 96 96"
            shapeRendering="crispEdges"
            className="w-full h-full overflow-visible pixelated"
            style={{ filter: 'drop-shadow(0 0 6px rgba(251,191,36,0.75))' }}
          >
            {/* Top-left golden diamond rune */}
            <polygon points="18,16 23,21 18,26 13,21" fill="#FBBF24" stroke="#090B11" strokeWidth="1.2" />
            <rect x="17" y="20" width="2" height="2" fill="#FEF9C3" />
            {/* Right-bottom golden diamond rune */}
            <polygon points="78,70 83,75 78,80 73,75" fill="#FBBF24" stroke="#090B11" strokeWidth="1.2" />
            <rect x="77" y="74" width="2" height="2" fill="#FEF9C3" />
            {/* Top-right golden rune */}
            <polygon points="79,22 83,26 79,30 75,26" fill="#FDE047" stroke="#090B11" strokeWidth="1" />
            <rect x="78" y="25" width="2" height="2" fill="#FFFBEB" />
          </svg>
        </div>
      )}

      {/* Rising Emerald-Gold Pixel + Motes for Regen / HoT */}
      {hasRegen && (
        <>
          <svg
            viewBox="0 0 16 16"
            shapeRendering="crispEdges"
            className="vfx-status-regen-rise absolute bottom-4 left-2 w-4 h-4 pixelated"
            style={{ filter: 'drop-shadow(0 0 4px rgba(34,197,94,0.8))' }}
          >
            <rect x="6" y="2" width="4" height="12" fill="#22C55E" stroke="#090B11" strokeWidth="1" />
            <rect x="2" y="6" width="12" height="4" fill="#22C55E" stroke="#090B11" strokeWidth="1" />
            <rect x="7" y="4" width="2" height="8" fill="#BBF7D0" />
            <rect x="4" y="7" width="8" height="2" fill="#BBF7D0" />
          </svg>
          <svg
            viewBox="0 0 16 16"
            shapeRendering="crispEdges"
            className="vfx-status-regen-rise absolute bottom-6 right-2 w-3.5 h-3.5 pixelated"
            style={{ animationDelay: '0.65s', filter: 'drop-shadow(0 0 4px rgba(34,197,94,0.8))' }}
          >
            <rect x="6" y="2" width="4" height="12" fill="#4ADE80" stroke="#090B11" strokeWidth="1" />
            <rect x="2" y="6" width="12" height="4" fill="#4ADE80" stroke="#090B11" strokeWidth="1" />
            <rect x="7" y="4" width="2" height="8" fill="#FDE68A" />
          </svg>
        </>
      )}

      {/* Burn (#F97316): 64-bit Rising Pixel Flames & Embers */}
      {isBurning && (
        <>
          <div
            className="absolute bottom-0 left-1/2 -translate-x-1/2 w-28 h-6 rounded-full opacity-90"
            style={{
              background:
                'radial-gradient(ellipse, rgba(250,204,21,0.5) 0%, rgba(249,115,22,0.4) 48%, transparent 82%)',
            }}
          />
          <svg
            viewBox="0 0 20 24"
            shapeRendering="crispEdges"
            className="vfx-status-pixel-flame absolute bottom-2 left-2 w-5 h-6 pixelated"
            style={{ filter: 'drop-shadow(0 0 5px rgba(249,115,22,0.85))' }}
          >
            <rect x="8" y="2" width="4" height="4" fill="#F97316" />
            <rect x="6" y="6" width="8" height="6" fill="#F97316" />
            <rect x="4" y="12" width="12" height="8" fill="#EA580C" />
            <rect x="8" y="10" width="4" height="8" fill="#FACC15" />
            <rect x="9" y="14" width="2" height="4" fill="#FFFBEB" />
          </svg>
          <svg
            viewBox="0 0 20 24"
            shapeRendering="crispEdges"
            className="vfx-status-pixel-flame absolute bottom-3 right-2 w-4.5 h-5.5 pixelated"
            style={{ animationDelay: '0.45s', filter: 'drop-shadow(0 0 5px rgba(249,115,22,0.85))' }}
          >
            <rect x="8" y="3" width="4" height="4" fill="#FACC15" />
            <rect x="6" y="7" width="8" height="6" fill="#F97316" />
            <rect x="4" y="13" width="12" height="7" fill="#EA580C" />
            <rect x="8" y="12" width="4" height="6" fill="#FDE047" />
          </svg>
          {!useCanvasVfx && (
            <GlowMote color="#F97316" sizeClass="w-2 h-2" className="vfx-status-ember absolute bottom-8 left-1/2" />
          )}
        </>
      )}

      {/* Poison (#22C55E): Dripping Emerald Bubbles & Toxic Pool */}
      {isVenom && (
        <>
          <div
            className="absolute bottom-0 left-1/2 -translate-x-1/2 w-26 h-5 rounded-full opacity-85"
            style={{
              background:
                'radial-gradient(ellipse, rgba(34,197,94,0.48) 0%, rgba(21,128,61,0.28) 55%, transparent 86%)',
            }}
          />
          <svg
            viewBox="0 0 20 24"
            shapeRendering="crispEdges"
            className="vfx-status-poison-drip absolute top-5 left-2.5 w-4 h-5 pixelated"
            style={{ filter: 'drop-shadow(0 0 4px rgba(34,197,94,0.8))' }}
          >
            <rect x="6" y="2" width="6" height="6" fill="#22C55E" stroke="#090B11" strokeWidth="1" />
            <rect x="7" y="3" width="2" height="2" fill="#DCFCE7" />
            <rect x="8" y="10" width="4" height="6" fill="#16A34A" />
            <rect x="9" y="17" width="2" height="4" fill="#4ADE80" />
          </svg>
          <svg
            viewBox="0 0 20 24"
            shapeRendering="crispEdges"
            className="vfx-status-poison-drip absolute top-6 right-2.5 w-4 h-5 pixelated"
            style={{ animationDelay: '0.6s', filter: 'drop-shadow(0 0 4px rgba(34,197,94,0.8))' }}
          >
            <rect x="7" y="3" width="6" height="6" fill="#4ADE80" stroke="#090B11" strokeWidth="1" />
            <rect x="8" y="4" width="2" height="2" fill="#ECFDF5" />
            <rect x="9" y="11" width="3" height="6" fill="#22C55E" />
          </svg>
        </>
      )}

      {/* Freeze / Chill / Slow (#38BDF8): Crystalline 64-bit Frost Shards & Ice Ring */}
      {isSlowed && (
        <>
          <svg
            viewBox="0 0 96 28"
            shapeRendering="crispEdges"
            className="vfx-status-frost-shard absolute bottom-0 left-1/2 -translate-x-1/2 w-28 h-6 overflow-visible pixelated"
            style={{ filter: 'drop-shadow(0 0 7px rgba(56,189,248,0.75))' }}
          >
            <ellipse cx="48" cy="15" rx="42" ry="9" fill="#38BDF8" fillOpacity="0.14" stroke="#38BDF8" strokeWidth="1.8" strokeDasharray="10 5" />
            <polygon points="14,18 19,5 24,18" fill="#7DD3FC" stroke="#090B11" strokeWidth="1.2" />
            <polygon points="72,18 77,4 82,18" fill="#BAE6FD" stroke="#090B11" strokeWidth="1.2" />
            <polygon points="44,21 48,10 52,21" fill="#E0F2FE" stroke="#090B11" strokeWidth="1" />
          </svg>
          <svg
            viewBox="0 0 18 18"
            shapeRendering="crispEdges"
            className="vfx-status-frost-shard absolute top-4 right-2 w-4 h-4 pixelated"
            style={{ animationDelay: '0.4s' }}
          >
            <polygon points="9,1 13,9 9,17 5,9" fill="#38BDF8" stroke="#090B11" strokeWidth="1.2" />
            <rect x="8" y="6" width="2" height="6" fill="#F0F9FF" />
          </svg>
        </>
      )}

      {/* Drenched Water Ripple */}
      {isDrenched && (
        <div
          className="vfx-status-ripple absolute bottom-0 left-1/2 -translate-x-1/2 w-24 h-5 rounded-full"
          style={{
            background:
              'radial-gradient(ellipse, rgba(56,189,248,0.38) 0%, rgba(14,165,233,0.2) 58%, transparent 86%)',
            boxShadow: '0 0 10px rgba(56,189,248,0.32)',
          }}
        />
      )}

      {/* Stun / Shock (#FACC15 / #38BDF8): Orbiting Stun Stars + Crackling Electric Arcs */}
      {isStunned && (
        <>
          <div className="vfx-status-stun absolute -top-3 left-1/2 -translate-x-1/2 w-20 h-7">
            <StarSpark color="#FACC15" coreColor="#FEF08A" className="absolute left-0 top-1/2 -translate-y-1/2 w-4 h-4" />
            <StarSpark color="#FDE047" coreColor="#FFFFFF" className="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-4" />
            <StarSpark color="#FEF08A" coreColor="#FFFFFF" className="absolute left-1/2 -top-0.5 -translate-x-1/2 w-3.5 h-3.5" />
          </div>
          <svg
            viewBox="0 0 96 96"
            shapeRendering="crispEdges"
            className="vfx-status-shock-arc absolute inset-0 w-full h-full overflow-visible pixelated"
            style={{ filter: 'drop-shadow(0 0 7px rgba(250,204,21,0.85))' }}
          >
            <polyline points="14,34 26,42 20,52 34,62" fill="none" stroke="#FACC15" strokeWidth="2.4" />
            <polyline points="14,34 26,42 20,52 34,62" fill="none" stroke="#FEF9C3" strokeWidth="1" />
            <polyline points="82,28 70,38 78,48 64,58" fill="none" stroke="#38BDF8" strokeWidth="2.4" />
            <polyline points="82,28 70,38 78,48 64,58" fill="none" stroke="#F0F9FF" strokeWidth="1" />
          </svg>
        </>
      )}

      {/* Astral Suspend Stasis Ring */}
      {isSuspended && (
        <svg
          viewBox="0 0 96 96"
          shapeRendering="crispEdges"
          className="vfx-status-wind-evade absolute -inset-1 w-[calc(100%+8px)] h-[calc(100%+8px)] overflow-visible pixelated"
          style={{ filter: 'drop-shadow(0 0 8px rgba(192,132,252,0.8))' }}
        >
          <ellipse cx="48" cy="48" rx="42" ry="18" fill="none" stroke="#C084FC" strokeWidth="2" strokeDasharray="8 5" />
          <ellipse cx="48" cy="48" rx="18" ry="42" fill="none" stroke="#38BDF8" strokeWidth="1.5" strokeDasharray="6 6" />
        </svg>
      )}

      {/* Bleed / Maimed (#EF4444): Arterial Slash & Crimson Blood Drops */}
      {isBleeding && (
        <svg
          viewBox="0 0 64 64"
          shapeRendering="crispEdges"
          className="vfx-status-bleed-gash absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)] opacity-90 overflow-visible pixelated"
          style={{ filter: 'drop-shadow(0 0 6px rgba(239,68,68,0.8))' }}
        >
          <path d="M12 18 L52 44 M20 42 L48 16" stroke="#EF4444" strokeWidth="2.6" strokeLinecap="square" />
          <path d="M14 19 L50 43 M22 40 L46 18" stroke="#FECACA" strokeWidth="1" strokeLinecap="square" />
          <rect x="48" y="46" width="3" height="5" fill="#EF4444" />
          <rect x="16" y="42" width="3" height="4" fill="#DC2626" />
        </svg>
      )}

      {/* Cursed Hex Sigil */}
      {isCursed && (
        <svg
          viewBox="0 0 96 96"
          shapeRendering="crispEdges"
          className="vfx-status-curse-sigil absolute inset-0 w-full h-full overflow-visible pixelated"
          style={{ filter: 'drop-shadow(0 0 8px rgba(168,85,247,0.7))' }}
        >
          <circle cx="48" cy="48" r="42" fill="none" stroke="#C084FC" strokeWidth="1.6" strokeDasharray="10 6" opacity="0.85" />
          <polygon points="48,10 82,68 14,68" fill="none" stroke="#A855F7" strokeWidth="1.4" opacity="0.7" />
          <polygon points="48,86 82,28 14,28" fill="none" stroke="#E9D5FF" strokeWidth="1.1" opacity="0.55" />
        </svg>
      )}

      {/* Armor Break Fracture Emblem */}
      {isArmorBreak && (
        <svg
          viewBox="0 0 24 24"
          shapeRendering="crispEdges"
          className="vfx-status-debuff-sink absolute top-3 left-2 w-5 h-5 pixelated"
          style={{ filter: 'drop-shadow(0 0 5px rgba(251,113,133,0.8))' }}
        >
          <path d="M5 4H19V11.5C19 16.2 12 20.5 12 20.5C12 20.5 5 16.2 5 11.5V4Z" fill="#FB7185" fillOpacity="0.85" stroke="#090B11" strokeWidth="1.5" />
          <polyline points="12,4.5 10.5,10 13.5,12.5 11,18.5" fill="none" stroke="#090B11" strokeWidth="2.2" />
        </svg>
      )}

      {/* Blind Shadow Visor */}
      {isBlind && (
        <div
          className="vfx-status-tint-pulse absolute top-4 left-1/2 -translate-x-1/2 w-16 h-4 rounded-full"
          style={{
            background: 'linear-gradient(90deg, transparent, rgba(15,23,42,0.88), rgba(100,116,139,0.5), rgba(15,23,42,0.88), transparent)',
          }}
        />
      )}

      {/* Oiled Slick */}
      {isOiled && (
        <div
          className="vfx-status-oil-shimmer absolute bottom-0.5 left-1/2 -translate-x-1/2 w-24 h-4 rounded-full opacity-85"
          style={{
            background:
              'radial-gradient(ellipse, rgba(168,85,247,0.34) 0%, rgba(146,64,14,0.45) 45%, rgba(28,25,23,0.62) 80%, transparent 100%)',
          }}
        />
      )}

      {/* Downward Debuff Rune Marker (when unit has stat debuffs without another primary debuff visual) */}
      {hasActiveDebuffs && !isCursed && !isArmorBreak && (
        <svg
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className="vfx-status-debuff-sink absolute top-4 right-2 w-4 h-4 pixelated"
          style={{ filter: 'drop-shadow(0 0 4px rgba(251,113,133,0.8))' }}
        >
          <polygon points="8,14 14,7 10,7 10,2 6,2 6,7 2,7" fill="#FB7185" stroke="#090B11" strokeWidth="1.2" />
        </svg>
      )}
    </div>
  );
}

/* ==========================================================================
   PET ELEMENTAL BARRIER, ENTRY PORTAL, STAGE BLOOM & RIFT AURA
   ========================================================================== */
export function PixelPetBarrierFx({ color, vfxQuality }: PixelPetBarrierProps) {
  const id = uidSafe(useId());
  return (
    <>
      {vfxQuality !== 'minimal' && (
        <>
          <VectorShockRing color={color} sizeClass="w-38 h-38" className="vfx-pet-barrier-ring absolute" />
          <svg
            viewBox="0 0 96 96"
            className="vfx-pet-barrier-runes absolute w-42 h-42 overflow-visible"
            style={{ filter: `drop-shadow(0 0 8px ${color})` }}
          >
            <circle cx="48" cy="48" r="42" fill="none" stroke={color} strokeWidth="1.8" strokeDasharray="12 6" opacity="0.88" />
          </svg>
        </>
      )}
      <svg
        viewBox="0 0 96 96"
        className="vfx-pet-barrier-dome relative w-40 h-40 overflow-visible"
        style={{ filter: `drop-shadow(0 0 12px ${color}88)` }}
      >
        <defs>
          <radialGradient id={`petBarrier-${id}`} cx="50%" cy="42%" r="54%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.12" />
            <stop offset="65%" stopColor={color} stopOpacity="0.24" />
            <stop offset="100%" stopColor={color} stopOpacity="0.52" />
          </radialGradient>
        </defs>
        <polygon
          points="48,6 86,26 86,70 48,90 10,70 10,26"
          fill={`url(#petBarrier-${id})`}
          stroke={color}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <polygon points="48,16 78,32 78,64 48,80 18,64 18,32" fill="none" stroke="#FFFFFF" strokeWidth="1.1" opacity="0.72" />
      </svg>
      {vfxQuality === 'high' && (
        <>
          <StarSpark color="#FFFFFF" className="vfx-pet-barrier-spark-a absolute w-4 h-4" />
          <GlowMote color={color} sizeClass="w-2 h-2" className="vfx-pet-barrier-spark-b absolute" />
          <GlowMote color={color} sizeClass="w-2 h-2" className="vfx-pet-barrier-spark-c absolute" />
        </>
      )}
    </>
  );
}

export function PixelPetEntryVfx({
  color,
  vfxQuality,
}: {
  color: string;
  vfxQuality: VfxQuality;
}) {
  return (
    <>
      <div
        aria-hidden="true"
        className="vfx-pet-entry-portal pointer-events-none absolute -top-6 left-1/2 w-24 h-8 z-20 flex items-center justify-center"
      >
        <svg
          viewBox="0 0 96 32"
          className="w-full h-full overflow-visible"
          style={{ filter: `drop-shadow(0 0 10px ${color})` }}
        >
          <ellipse cx="48" cy="16" rx="42" ry="12" fill={color} fillOpacity="0.32" stroke={color} strokeWidth="1.8" strokeDasharray="12 6" />
          <ellipse cx="48" cy="16" rx="26" ry="7" fill="#FFFFFF" fillOpacity="0.82" />
        </svg>
      </div>

      {vfxQuality !== 'minimal' && (
        <RadiantLightPillar
          accent={color}
          bright={color}
          core="#FFFFFF"
          className="vfx-pet-entry-beam pointer-events-none absolute -top-3 left-1/2 w-14 h-18 z-0 rotate-180"
        />
      )}

      {vfxQuality !== 'minimal' && (
        <PerspectiveFloorSeal
          accent={color}
          bright="#FFFFFF"
          dark={color}
          className="vfx-pet-entry-ring pointer-events-none absolute -bottom-4 left-1/2 w-20 h-20 z-0"
        />
      )}

      {vfxQuality === 'high' && (
        <>
          <StarSpark color="#FFFFFF" className="vfx-pet-entry-spark-a pointer-events-none absolute top-3 left-1/2 w-3.5 h-3.5 z-20" />
          <GlowMote color={color} sizeClass="w-2 h-2" className="vfx-pet-entry-spark-b pointer-events-none absolute top-3 left-1/2 z-20" />
          <GlowMote color="#FFFFFF" sizeClass="w-1.5 h-1.5" className="vfx-pet-entry-spark-c pointer-events-none absolute bottom-2 left-1/2 z-20" />
          <GlowMote color={color} sizeClass="w-1.5 h-1.5" className="vfx-pet-entry-spark-d pointer-events-none absolute bottom-2 left-1/2 z-20" />
        </>
      )}
    </>
  );
}

/** Atmospheric radial illumination bloom centered on active caster/target */
export function PixelSpellStageFlash({
  color,
  side,
}: {
  color: string;
  side: 'hero' | 'enemy';
}) {
  const cx = side === 'hero' ? '26%' : '74%';
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[3] animate-spell-stage-bloom overflow-hidden"
      style={{
        background: `radial-gradient(ellipse 52% 46% at ${cx} 52%, ${color}34 0%, ${color}14 44%, transparent 78%)`,
      }}
    />
  );
}

/** Animated Violet Dimensional Vortex Aura rendered around Stygian Rift Adds & Rift Portals */
export function RiftPurpleAuraVfx({ size = 128 }: { size?: number }) {
  return (
    <div
      aria-hidden="true"
      style={{ width: size, height: size, filter: 'drop-shadow(0 0 12px rgba(168,85,247,0.55))' }}
      className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[14]"
    >
      <svg viewBox="0 0 96 96" className="w-full h-full animate-spin overflow-visible" style={{ animationDuration: '5.5s' }}>
        <circle cx="48" cy="48" r="42" fill="none" stroke="#A855F7" strokeWidth="1.8" strokeDasharray="16 8" strokeOpacity="0.88" />
        <circle cx="48" cy="6" r="2.8" fill="#F0ABFC" />
        <circle cx="90" cy="48" r="2.8" fill="#C084FC" />
        <circle cx="48" cy="90" r="2.8" fill="#A855F7" />
        <circle cx="6" cy="48" r="2.8" fill="#E879F9" />
      </svg>
      <svg
        viewBox="0 0 96 96"
        className="absolute inset-0 w-full h-full animate-spin overflow-visible"
        style={{ animationDuration: '3.2s', animationDirection: 'reverse' }}
      >
        <circle cx="48" cy="48" r="31" fill="none" stroke="#7E22CE" strokeWidth="1.6" strokeDasharray="10 6" opacity="0.92" />
        <circle cx="26" cy="26" r="2.2" fill="#D946EF" />
        <circle cx="70" cy="26" r="2.2" fill="#C084FC" />
        <circle cx="70" cy="70" r="2.2" fill="#E879F9" />
        <circle cx="26" cy="70" r="2.2" fill="#9333EA" />
      </svg>
      <div
        className="absolute inset-2 rounded-full animate-pulse"
        style={{
          background:
            'radial-gradient(circle, rgba(168,85,247,0.36) 0%, rgba(126,34,206,0.18) 54%, transparent 76%)',
        }}
      />
    </div>
  );
}
