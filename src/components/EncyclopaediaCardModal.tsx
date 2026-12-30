import { ReactNode, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Lock, RotateCw, X } from '@/src/components/LucideIcons';
import type { ElementType, SkillDefinition } from '../data/classData';
import type { ClassAscensionId } from '../types/game';
import type { SpriteKey } from '../utils/pixelSprites';
import { AscensionSpriteSvg } from './AscensionSpriteSvg';
import { PixelSprite } from './PixelSprite';
import {
  ElementIcon,
  ELEMENT_VISUALS,
  SkillAttackTypeBadge,
  SkillTypeGlyph,
  isChainSkill,
  isHolyThemedSkill,
  isMultiHitArrowsSkill,
  resolveMultiHitPartSpecs,
} from '../utils/elementVisuals';
import { resolveSkillTargetingProfile } from '../utils/skillTargeting';

export type CardGemTheme =
  | 'blood'
  | 'fire'
  | 'water'
  | 'storm'
  | 'earth'
  | 'wind'
  | 'curse'
  | 'astral'
  | 'holy'
  | 'rosegold'
  | 'physical'
  | 'emerald';

export interface CardBulletLine {
  label?: string;
  text: string;
  subBullets?: {
    label: string;
    text: string;
  }[];
}

export interface CardBackSection {
  heading: string;
  items: {
    title: string;
    detail?: string;
    rightText?: string;
    accentColor?: string;
  }[];
  prose?: string;
}

export type CardStatTone = 'emerald' | 'crimson' | 'amber' | 'violet' | 'sky' | 'obsidian';

export interface CardStatCell {
  label: string;
  value: string;
  sublabel?: string;
  tone?: CardStatTone;
}

export interface CardTierHeader {
  tierLabel: string;
  rankLabel?: string;
  habitatLabel?: string;
  weaknessLabel?: string;
}

export interface EncyclopaediaCardData {
  id: string;
  title: string;
  subtitle: string;
  romanTier: string;
  gemTheme: CardGemTheme;
  statusText?: string;
  hangTagValue?: string;
  visual:
    | {
        kind: 'sprite';
        sprite: SpriteKey;
        undiscovered?: boolean;
        aura?: boolean;
      }
    | {
        kind: 'ascension';
        ascensionId: ClassAscensionId;
        aura?: boolean;
      }
    | {
        kind: 'element';
        element: ElementType;
        sublabel?: string;
      }
    | {
        kind: 'skill';
        skill: SkillDefinition;
        ascensionId?: ClassAscensionId | null;
        sublabel?: string;
      }
    | {
        kind: 'effect';
        icon: ReactNode;
        accentHex: string;
        badgeText: string;
      };
  headerSkill?: {
    skill: SkillDefinition;
    ascensionId?: ClassAscensionId | null;
  };
  frontStatCells?: CardStatCell[];
  frontBullets: CardBulletLine[];
  frontFlipLabel?: string;
  backTierHeader?: CardTierHeader;
  backStatCells?: CardStatCell[];
  backSummary?: string;
  backSections: CardBackSection[];
  codexLore?: {
    lineageName: string;
    origin: string;
    creed: string;
  };
  lockedState?: {
    badgeText: string;
    unlockBannerText: string;
  };
}

export function toRomanNumeral(num: number): string {
  const n = Math.max(1, Math.min(50, Math.round(num)));
  const table: [number, string][] = [
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let rem = n;
  let out = '';
  for (const [val, sym] of table) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}

export function elementToGemTheme(el: ElementType): CardGemTheme {
  switch (el) {
    case 'blood':
      return 'blood';
    case 'fire':
      return 'fire';
    case 'water':
      return 'water';
    case 'storm':
      return 'storm';
    case 'earth':
      return 'earth';
    case 'wind':
      return 'wind';
    case 'curse':
      return 'curse';
    case 'astral':
      return 'astral';
    default:
      return 'physical';
  }
}

const GEM_PALETTE: Record<
  CardGemTheme,
  {
    topGemLight: string;
    topGemMid: string;
    topGemDark: string;
    cornerGemLight: string;
    cornerGemMid: string;
    cornerGemDark: string;
    auraColor: string;
    auraSecondary: string;
  }
> = {
  blood: {
    topGemLight: '#6EE7B7',
    topGemMid: '#10B981',
    topGemDark: '#065F46',
    cornerGemLight: '#FDA4AF',
    cornerGemMid: '#DC2626',
    cornerGemDark: '#7F1D1D',
    auraColor: 'rgba(220, 38, 38, 0.54)',
    auraSecondary: 'rgba(16, 185, 129, 0.22)',
  },
  fire: {
    topGemLight: '#FDE68A',
    topGemMid: '#F59E0B',
    topGemDark: '#92400E',
    cornerGemLight: '#FDBA74',
    cornerGemMid: '#EA580C',
    cornerGemDark: '#7C2D12',
    auraColor: 'rgba(249, 115, 22, 0.5)',
    auraSecondary: 'rgba(239, 68, 68, 0.26)',
  },
  water: {
    topGemLight: '#BAE6FD',
    topGemMid: '#0EA5E9',
    topGemDark: '#075985',
    cornerGemLight: '#7DD3FC',
    cornerGemMid: '#0284C7',
    cornerGemDark: '#0C4A6E',
    auraColor: 'rgba(56, 189, 248, 0.46)',
    auraSecondary: 'rgba(14, 165, 233, 0.24)',
  },
  storm: {
    topGemLight: '#FEF08A',
    topGemMid: '#EAB308',
    topGemDark: '#854D0E',
    cornerGemLight: '#A5B4FC',
    cornerGemMid: '#4F46E5',
    cornerGemDark: '#312E81',
    auraColor: 'rgba(234, 179, 8, 0.46)',
    auraSecondary: 'rgba(99, 102, 241, 0.28)',
  },
  earth: {
    topGemLight: '#FDE68A',
    topGemMid: '#B45309',
    topGemDark: '#78350F',
    cornerGemLight: '#F59E0B',
    cornerGemMid: '#92400E',
    cornerGemDark: '#451A03',
    auraColor: 'rgba(180, 83, 9, 0.48)',
    auraSecondary: 'rgba(146, 64, 14, 0.24)',
  },
  wind: {
    topGemLight: '#E0F2FE',
    topGemMid: '#7DD3FC',
    topGemDark: '#0369A1',
    cornerGemLight: '#BAE6FD',
    cornerGemMid: '#38BDF8',
    cornerGemDark: '#0C4A6E',
    auraColor: 'rgba(125, 211, 252, 0.46)',
    auraSecondary: 'rgba(56, 189, 248, 0.24)',
  },
  curse: {
    topGemLight: '#E9D5FF',
    topGemMid: '#A855F7',
    topGemDark: '#581C87',
    cornerGemLight: '#F0ABFC',
    cornerGemMid: '#9333EA',
    cornerGemDark: '#4C1D95',
    auraColor: 'rgba(168, 85, 247, 0.48)',
    auraSecondary: 'rgba(192, 132, 252, 0.25)',
  },
  astral: {
    topGemLight: '#FCE7F3',
    topGemMid: '#F472B6',
    topGemDark: '#9D174D',
    cornerGemLight: '#FBCFE8',
    cornerGemMid: '#EC4899',
    cornerGemDark: '#831843',
    auraColor: 'rgba(244, 114, 182, 0.48)',
    auraSecondary: 'rgba(236, 72, 153, 0.26)',
  },
  holy: {
    topGemLight: '#FFFFFF',
    topGemMid: '#FDE047',
    topGemDark: '#B45309',
    cornerGemLight: '#FFFBEB',
    cornerGemMid: '#F59E0B',
    cornerGemDark: '#92400E',
    auraColor: 'rgba(255, 251, 235, 0.56)',
    auraSecondary: 'rgba(245, 158, 11, 0.34)',
  },
  rosegold: {
    topGemLight: '#FCE4DE',
    topGemMid: '#E8A49A',
    topGemDark: '#8C4642',
    cornerGemLight: '#FAD4CA',
    cornerGemMid: '#D9887E',
    cornerGemDark: '#7A3532',
    auraColor: 'rgba(232, 164, 154, 0.56)',
    auraSecondary: 'rgba(250, 212, 202, 0.28)',
  },
  emerald: {
    topGemLight: '#6EE7B7',
    topGemMid: '#10B981',
    topGemDark: '#064E3B',
    cornerGemLight: '#FDE68A',
    cornerGemMid: '#D97706',
    cornerGemDark: '#78350F',
    auraColor: 'rgba(16, 185, 129, 0.46)',
    auraSecondary: 'rgba(212, 162, 76, 0.22)',
  },
  physical: {
    topGemLight: '#FFFBEB',
    topGemMid: '#FDE68A',
    topGemDark: '#854D0E',
    cornerGemLight: '#FEF08A',
    cornerGemMid: '#FACC15',
    cornerGemDark: '#78350F',
    auraColor: 'rgba(253, 230, 138, 0.44)',
    auraSecondary: 'rgba(212, 162, 76, 0.22)',
  },
};

interface EncyclopaediaCardModalProps {
  card: EncyclopaediaCardData;
  onClose: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  positionLabel?: string;
  returnLabel?: string;
  onReturn?: () => void;
  primaryActionLabel?: string;
  onPrimaryAction?: () => void;
  closeLabel?: string;
  lockedBannerMessage?: string | null;
}

export function EncyclopaediaCardModal({
  card,
  onClose,
  onPrev,
  onNext,
  positionLabel,
  returnLabel,
  onReturn,
  primaryActionLabel,
  onPrimaryAction,
  closeLabel,
  lockedBannerMessage,
}: EncyclopaediaCardModalProps) {
  const [isFlipped, setIsFlipped] = useState(false);
  const [tilt, setTilt] = useState<{ rx: number; ry: number; gx: number; gy: number; active: boolean }>({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 50,
    active: false,
  });
  const palette = GEM_PALETTE[card.gemTheme];

  useEffect(() => {
    setIsFlipped(false);
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  }, [card.id]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowLeft' && onPrev) {
        e.preventDefault();
        onPrev();
      } else if (e.key === 'ArrowRight' && onNext) {
        e.preventDefault();
        onNext();
      } else if (e.key === 'f' || e.key === 'F' || e.key === ' ') {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose, onPrev, onNext]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const xRatio = (e.clientX - rect.left) / rect.width;
    const yRatio = (e.clientY - rect.top) / rect.height;
    const xPct = xRatio - 0.5;
    const yPct = yRatio - 0.5;
    setTilt({
      rx: Math.max(-8.5, Math.min(8.5, -yPct * 17)),
      ry: Math.max(-8.5, Math.min(8.5, xPct * 17)),
      gx: Math.max(0, Math.min(100, xRatio * 100)),
      gy: Math.max(0, Math.min(100, yRatio * 100)),
      active: true,
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  const handleCardSurfaceClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    if (target?.closest('button, a, input, select')) return;
    const selection = typeof window !== 'undefined' ? window.getSelection()?.toString() : '';
    if (selection && selection.length > 0) return;
    setIsFlipped((prev) => !prev);
  };

  const statToneClasses: Record<CardStatTone, { border: string; value: string; badge: string }> = {
    emerald: {
      border: 'border-[#0F5132]/40 bg-[#E6D7B7]/85',
      value: 'text-[#0B4F33]',
      badge: 'text-[#14532D]',
    },
    crimson: {
      border: 'border-[#7F1D1D]/45 bg-[#E8D5B7]/85',
      value: 'text-[#7F1D1D]',
      badge: 'text-[#991B1B]',
    },
    amber: {
      border: 'border-[#92400E]/45 bg-[#EBDCB9]/90',
      value: 'text-[#78350F]',
      badge: 'text-[#92400E]',
    },
    violet: {
      border: 'border-[#4C1D95]/40 bg-[#E5D5BA]/85',
      value: 'text-[#4C1D95]',
      badge: 'text-[#5B21B6]',
    },
    sky: {
      border: 'border-[#1E3A8A]/40 bg-[#E4D6BB]/85',
      value: 'text-[#1E3A8A]',
      badge: 'text-[#1D4ED8]',
    },
    obsidian: {
      border: 'border-[#4D321B]/45 bg-[#E2D1B2]/85',
      value: 'text-[#231912]',
      badge: 'text-[#4E3928]',
    },
  };

  return (
    <div
      className="fixed inset-0 z-[75] bg-[#050406]/84 backdrop-blur-md flex flex-col items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${card.title} Collectible Card`}
    >
      <div
        className="w-full max-w-[430px] flex flex-col items-center gap-3 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top subtle status & deck position bar */}
        <div className="w-full flex items-center justify-between gap-2 px-1 text-xs font-mono text-[#D6C7AE]">
          <span className="leading-snug break-words min-w-0">{card.statusText ?? 'Grand Archive Record'}</span>
          {positionLabel && (
            <span className="tabular-nums text-[#D4A24C] shrink-0">Card {positionLabel}</span>
          )}
        </div>

        {/* 3D Deal, Hover-Tilt & Flip Perspective Stage (perspective isolated from transform/animation) */}
        <div
          className="card-3d-stage w-full"
          onMouseMove={handleMouseMove}
          onMouseLeave={resetTilt}
        >
          <div key={card.id} className="card-3d-deal-wrapper animate-card-deal-in w-full">
            <div
              className={`card-3d-tilt-wrapper w-full ${tilt.active ? 'is-tilting' : ''}`}
              style={
                {
                  '--card-rx': `${tilt.rx}deg`,
                  '--card-ry': `${tilt.ry}deg`,
                  '--card-scale': tilt.active ? '1.022' : '1',
                } as React.CSSProperties
              }
            >
              <div
                onClick={handleCardSurfaceClick}
                className={`card-3d-flip-inner w-full cursor-pointer ${isFlipped ? 'is-flipped' : ''}`}
                title={isFlipped ? 'Click card to flip to Front' : 'Click card to flip to Statistical Breakdown'}
              >
                {/* ==================== CARD FRONT FACE ==================== */}
                <div
                  aria-hidden={isFlipped}
                  className={`card-3d-face card-parchment-surface relative w-full rounded-[18px] border px-4 pt-4 pb-5 sm:px-5 sm:pt-5 sm:pb-6 select-text ${
                    card.lockedState
                      ? 'border-[#7F1D1D]/95 shadow-[0_0_28px_rgba(127,29,29,0.5)]'
                      : 'border-[#4D321B]/85'
                  } ${isFlipped ? 'pointer-events-none' : 'pointer-events-auto'}`}
                >
                  {/* Specular light sheen tracking hover tilt */}
                  <div
                    aria-hidden="true"
                    className="card-foil-glare"
                    style={
                      {
                        '--card-gx': `${tilt.gx}%`,
                        '--card-gy': `${tilt.gy}%`,
                        '--card-glare': tilt.active && !isFlipped ? '1' : '0',
                      } as React.CSSProperties
                    }
                  />
                  {/* Top-right subtle tactile flip prompt */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsFlipped(true);
                    }}
                    className="absolute top-2.5 right-2.5 z-30 flex items-center gap-1 rounded-md border border-[#5C3D22]/60 bg-[#E9DAC0]/90 hover:bg-[#F3E7CE] px-2 py-0.5 text-[10px] font-display font-bold text-[#3A271A] shadow-sm transition-colors"
                  >
                    <RotateCw className="w-2.5 h-2.5" />
                    <span>{card.frontFlipLabel ?? 'Stats'}</span>
                  </button>
              {/* Aged parchment corner ink/patina smudges & fine ruled inner border */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-[7px] rounded-[12px] border border-[#6E4A28]/30"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-2 left-2 w-14 h-14 rounded-full opacity-35"
                style={{
                  background: 'radial-gradient(circle, rgba(136, 30, 24, 0.35) 0%, transparent 72%)',
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-3 left-3 w-10 h-10 rounded-full opacity-25"
                style={{
                  background: 'radial-gradient(circle, rgba(96, 52, 24, 0.45) 0%, transparent 72%)',
                }}
              />

              {/* Ornate Gothic Iron, Bone & Gem Portrait Frame */}
              <div className="relative mx-auto w-full aspect-[1/0.92] max-h-[275px] flex items-center justify-center">
                {/* Dark recessed portrait chamber */}
                <div
                  className="relative w-[84%] h-[84%] rounded-[14px] overflow-hidden border border-[#2D2524] shadow-[inset_0_0_32px_rgba(0,0,0,0.92)] flex items-center justify-center"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 48%, #342B2A 0%, #201A1A 60%, #120F0F 100%)',
                  }}
                >
                  {/* Atmospheric elemental aura behind centerpiece */}
                  <div
                    aria-hidden="true"
                    className="animate-card-aura-pulse pointer-events-none absolute inset-4 rounded-full blur-md"
                    style={{
                      background: `radial-gradient(circle, ${palette.auraColor} 0%, ${palette.auraSecondary} 48%, transparent 74%)`,
                    }}
                  />

                  {/* Subtle gothic smoke/wisps SVG ring */}
                  <svg
                    viewBox="0 0 220 200"
                    className="pointer-events-none absolute inset-0 w-full h-full opacity-75"
                    aria-hidden="true"
                  >
                    <circle
                      cx="110"
                      cy="102"
                      r="74"
                      fill="none"
                      stroke={palette.auraColor}
                      strokeWidth="1.5"
                      strokeDasharray="10 6 4 6"
                      opacity="0.55"
                    />
                    <path
                      d="M36 154 Q78 172 122 158 T186 132"
                      fill="none"
                      stroke={palette.auraColor}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      opacity="0.45"
                    />
                    <path
                      d="M44 64 Q110 26 178 68"
                      fill="none"
                      stroke={palette.auraSecondary}
                      strokeWidth="2"
                      strokeLinecap="round"
                      opacity="0.45"
                    />
                  </svg>

                  {/* Centerpiece Artwork */}
                  <div className="relative z-10 flex flex-col items-center justify-center">
                    {card.visual.kind === 'sprite' && (
                      card.visual.undiscovered ? (
                        <div className="flex flex-col items-center justify-center gap-1 text-[#C8B8A2]">
                          <span className="font-display text-5xl font-bold drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]">
                            ?
                          </span>
                          <span className="text-[10px] font-mono tracking-wider text-[#A89680]">
                            UNSLATED
                          </span>
                        </div>
                      ) : (
                        <div className={`drop-shadow-[0_12px_18px_rgba(0,0,0,0.88)] ${card.lockedState ? 'grayscale contrast-115 opacity-75' : ''}`}>
                          <PixelSprite
                            sprite={card.visual.sprite}
                            size={138}
                            showAura={card.visual.aura}
                          />
                        </div>
                      )
                    )}

                    {card.visual.kind === 'ascension' && (
                      <div className={`drop-shadow-[0_12px_18px_rgba(0,0,0,0.88)] ${card.lockedState ? 'grayscale contrast-115 opacity-75' : ''}`}>
                        <AscensionSpriteSvg
                          ascensionId={card.visual.ascensionId}
                          size={142}
                          animate={!card.lockedState}
                        />
                      </div>
                    )}

                    {card.visual.kind === 'element' && (() => {
                      const elVis = ELEMENT_VISUALS[card.visual.element];
                      return (
                        <div className="flex flex-col items-center justify-center gap-2">
                          <div
                            className="w-24 h-24 rounded-full border-2 flex items-center justify-center shadow-[0_0_28px_rgba(0,0,0,0.8)]"
                            style={{
                              borderColor: elVis.accentHex,
                              background: `radial-gradient(circle, ${elVis.accentHex}33 0%, #151112 72%)`,
                            }}
                          >
                            <ElementIcon element={card.visual.element} className="w-12 h-12" />
                          </div>
                          {card.visual.sublabel && (
                            <span
                              className="text-[11px] font-display font-bold tracking-wider"
                              style={{ color: elVis.accentHex }}
                            >
                              {card.visual.sublabel}
                            </span>
                          )}
                        </div>
                      );
                    })()}

                    {card.visual.kind === 'skill' && (() => {
                      const sk = card.visual.skill;
                      const isHoly = isHolyThemedSkill(sk);
                      const elVis = ELEMENT_VISUALS[sk.element] ?? ELEMENT_VISUALS.physical;
                      const accentColor = isHoly ? '#FDE047' : elVis.accentHex;
                      return (
                        <div className="flex flex-col items-center justify-center gap-2">
                          <SkillTypeGlyph
                            skill={sk}
                            size="lg"
                            ascensionId={card.visual.ascensionId}
                            className="!w-24 !h-24 [&_svg]:!w-20 [&_svg]:!h-20 shadow-[0_0_28px_rgba(0,0,0,0.85)]"
                          />
                          {card.visual.sublabel && (
                            <span
                              className="text-[11px] font-display font-bold tracking-wider px-2.5 py-0.5 rounded bg-[#090D16]/75 border border-white/15"
                              style={{ color: accentColor }}
                            >
                              {card.visual.sublabel}
                            </span>
                          )}
                        </div>
                      );
                    })()}

                    {card.visual.kind === 'effect' && (
                      <div className="flex flex-col items-center justify-center gap-2">
                        <div
                          className="w-24 h-24 rounded-full border-2 flex items-center justify-center shadow-[0_0_28px_rgba(0,0,0,0.8)]"
                          style={{
                            borderColor: card.visual.accentHex,
                            background: `radial-gradient(circle, ${card.visual.accentHex}33 0%, #151112 72%)`,
                          }}
                        >
                          <div className="scale-[2.1]">{card.visual.icon}</div>
                        </div>
                        <span
                          className="text-[11px] font-display font-bold tracking-wider"
                          style={{ color: card.visual.accentHex }}
                        >
                          {card.visual.badgeText}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Subtle dark crimson vignette + padlock badge for Locked Blood Mage */}
                  {card.lockedState && (
                    <>
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 z-15"
                        style={{
                          background:
                            'radial-gradient(circle at 50% 45%, rgba(127, 29, 29, 0.14) 22%, rgba(14, 6, 9, 0.78) 100%)',
                        }}
                      />
                      <div className="absolute top-3 left-3 z-25 w-8 h-8 rounded-lg bg-[#1A0B0F]/95 border border-[#991B1B]/80 flex items-center justify-center shadow-md">
                        <Lock className="w-4 h-4 text-[#FCA5A5]" />
                      </div>
                    </>
                  )}
                </div>

                {/* Ornate Gothic Charcoal-Iron, Bone & Gem Bezel Overlay SVG */}
                <svg
                  viewBox="0 0 360 320"
                  className="pointer-events-none absolute inset-0 w-full h-full z-20 drop-shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id={`iron-${card.id}`} x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#5C5658" />
                      <stop offset="48%" stopColor="#322D2E" />
                      <stop offset="100%" stopColor="#1C1819" />
                    </linearGradient>
                    <linearGradient id={`bone-${card.id}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#DFD2BE" />
                      <stop offset="65%" stopColor="#B8A286" />
                      <stop offset="100%" stopColor="#7C6750" />
                    </linearGradient>
                    <radialGradient id={`topgem-${card.id}`} cx="38%" cy="32%" r="65%">
                      <stop offset="0%" stopColor={palette.topGemLight} />
                      <stop offset="52%" stopColor={palette.topGemMid} />
                      <stop offset="100%" stopColor={palette.topGemDark} />
                    </radialGradient>
                    <radialGradient id={`cornergem-${card.id}`} cx="35%" cy="30%" r="65%">
                      <stop offset="0%" stopColor={palette.cornerGemLight} />
                      <stop offset="52%" stopColor={palette.cornerGemMid} />
                      <stop offset="100%" stopColor={palette.cornerGemDark} />
                    </radialGradient>
                  </defs>

                  {/* Outer iron frame rails */}
                  <rect
                    x="26"
                    y="24"
                    width="308"
                    height="268"
                    rx="14"
                    fill="none"
                    stroke={`url(#iron-${card.id})`}
                    strokeWidth="12"
                  />
                  <rect
                    x="34"
                    y="32"
                    width="292"
                    height="252"
                    rx="10"
                    fill="none"
                    stroke="#141011"
                    strokeWidth="3"
                  />
                  {/* Inner circular arched filigree ring */}
                  <circle
                    cx="180"
                    cy="158"
                    r="116"
                    fill="none"
                    stroke={`url(#iron-${card.id})`}
                    strokeWidth="7"
                  />
                  <circle
                    cx="180"
                    cy="158"
                    r="111"
                    fill="none"
                    stroke="#6B6263"
                    strokeWidth="1"
                    opacity="0.7"
                  />

                  {/* Top and Bottom Bone Filigree Horns */}
                  <path
                    d="M92 34 C120 18, 148 22, 164 28 L196 28 C212 22, 240 18, 268 34 C244 40, 222 36, 198 34 L162 34 C138 36, 116 40, 92 34 Z"
                    fill={`url(#bone-${card.id})`}
                    stroke="#2B211B"
                    strokeWidth="1.5"
                  />
                  <path
                    d="M104 286 C132 298, 152 292, 166 286 L194 286 C208 292, 228 298, 256 286 C234 278, 214 282, 196 282 L164 282 C146 282, 126 278, 104 286 Z"
                    fill={`url(#bone-${card.id})`}
                    stroke="#2B211B"
                    strokeWidth="1.5"
                  />

                  {/* Corner Iron Brackets & Side Clamps */}
                  {[
                    [30, 28],
                    [330, 28],
                    [30, 290],
                    [330, 290],
                  ].map(([cx, cy], idx) => (
                    <g key={idx}>
                      <circle cx={cx} cy={cy} r="14" fill={`url(#iron-${card.id})`} stroke="#141011" strokeWidth="2" />
                      <polygon
                        points={`${cx},${cy - 8} ${cx + 6},${cy} ${cx},${cy + 8} ${cx - 6},${cy}`}
                        fill={`url(#cornergem-${card.id})`}
                        stroke="#24090B"
                        strokeWidth="1"
                      />
                    </g>
                  ))}

                  {/* Left & Right Mid-Frame Gems */}
                  {[
                    [26, 158],
                    [334, 158],
                  ].map(([cx, cy], idx) => (
                    <g key={idx}>
                      <ellipse cx={cx} cy={cy} rx="10" ry="13" fill={`url(#iron-${card.id})`} stroke="#141011" strokeWidth="2" />
                      <ellipse cx={cx} cy={cy} rx="5.5" ry="7.5" fill={`url(#cornergem-${card.id})`} stroke="#24090B" strokeWidth="0.9" />
                    </g>
                  ))}

                  {/* Top Crown Crest & Faceted Jewel */}
                  <polygon
                    points="180,4 202,22 194,46 166,46 158,22"
                    fill={`url(#iron-${card.id})`}
                    stroke="#120F10"
                    strokeWidth="2"
                  />
                  <polygon
                    points="180,12 191,26 180,40 169,26"
                    fill={`url(#topgem-${card.id})`}
                    stroke="#0A1E15"
                    strokeWidth="1.2"
                  />
                  <polygon
                    points="180,15 186,24 180,27 174,24"
                    fill="#FFFFFF"
                    opacity="0.42"
                  />

                  {/* Bottom Roman Numeral Shield Medallion */}
                  <polygon
                    points="154,274 206,274 200,298 180,312 160,298"
                    fill={`url(#iron-${card.id})`}
                    stroke="#120F10"
                    strokeWidth="2"
                  />
                  <polygon
                    points="159,278 201,278 196,295 180,306 164,295"
                    fill="#262020"
                    stroke="#695E59"
                    strokeWidth="0.9"
                  />
                </svg>

                {/* Roman Numeral Tier Text inside Bottom Shield Medallion */}
                <div className="pointer-events-none absolute bottom-[3.2%] left-1/2 -translate-x-1/2 z-30 flex items-center justify-center w-14 h-7">
                  <span className="font-display font-bold text-xs sm:text-sm tracking-wider text-[#E5D7C3] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] tabular-nums">
                    {card.romanTier}
                  </span>
                </div>
              </div>

              {/* Layered Torn-Parchment Scroll Plate (Bottom Half) */}
              <div className="card-scroll-plate relative z-20 -mt-1 rounded-[10px] border border-[#5C3D22]/65 px-4 pt-3.5 pb-4 sm:px-5 sm:pt-4 sm:pb-5 text-[#231912]">
                {/* Tiny corner curl accents */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-[1px] left-5 w-4 h-1 bg-[#B69A72] rounded-b-sm opacity-80"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-[1px] right-8 w-5 h-1 bg-[#9C7D53] rounded-t-sm opacity-80"
                />

                <div className="text-center border-b border-[#5B3D24]/25 pb-2 mb-2.5">
                  <h3
                    className={`font-display font-bold text-lg sm:text-[21px] leading-tight ${
                      card.gemTheme === 'rosegold' ? 'text-[#7A2E2B]' : 'text-[#1A120D]'
                    }`}
                    style={{ textWrap: 'balance' }}
                  >
                    {card.title}
                  </h3>
                  <p
                    className={`font-display text-xs sm:text-[13px] font-semibold mt-0.5 ${
                      card.gemTheme === 'rosegold' ? 'text-[#8F3733]' : 'text-[#4E3928]'
                    }`}
                  >
                    {card.subtitle}
                  </p>
                  {card.headerSkill && (() => {
                    const hSk = card.headerSkill.skill;
                    const isMulti = isMultiHitArrowsSkill(hSk);
                    const isChain = isChainSkill(hSk);
                    const multiParts = isMulti ? resolveMultiHitPartSpecs(hSk) : [];
                    const targeting = resolveSkillTargetingProfile(hSk);
                    return (
                      <div className="mt-1.5 flex flex-wrap items-center justify-center gap-1.5">
                        <SkillAttackTypeBadge
                          skill={hSk}
                          displayMode="label"
                          className="px-2 py-0.5 text-[10px] font-bold shadow-sm"
                          symbolClassName="w-4 h-3"
                        />
                        {isMulti && multiParts.length > 0 && (
                          <div className="inline-flex flex-wrap items-center gap-1 rounded border border-[#5B3D24]/35 bg-[#1A1412] px-1.5 py-0.5 text-[9.5px] font-mono text-[#F3E2C1]">
                            {multiParts.map((part, pIdx) => (
                              <span key={pIdx} className="inline-flex items-center gap-1">
                                <span
                                  className="w-2 h-2 rounded-full border border-black/50 shrink-0"
                                  style={{ backgroundColor: part.colorHex }}
                                />
                                <span>
                                  {pIdx + 1}:{part.label}
                                </span>
                              </span>
                            ))}
                          </div>
                        )}
                        {isChain && (
                          <span className="inline-flex items-center rounded border border-[#5B3D24]/35 bg-[#1A1412] px-1.5 py-0.5 text-[9.5px] font-mono text-[#DDD6FE]">
                            Up to {targeting.chainTargets} foes · {Math.round(targeting.chainDecayPct * 100)}%/hop
                          </span>
                        )}
                      </div>
                    );
                  })()}
                </div>

                {/* Bulleted Stats / Skills / Effects List */}
                <div className="space-y-2 text-[12px] sm:text-[12.5px] leading-snug text-[#261B13] max-h-[235px] overflow-y-auto pr-1">
                  {card.lockedState && (
                    <div className="flex items-center gap-1.5 text-[11px] font-mono font-semibold text-[#7F1D1D] border-b border-[#7F1D1D]/30 pb-1.5">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>{card.lockedState.badgeText}</span>
                    </div>
                  )}

                  {card.frontStatCells && card.frontStatCells.length > 0 && (
                    <div className="grid grid-cols-3 gap-1.5 pb-1">
                      {card.frontStatCells.map((cell, cIdx) => {
                        const tone = statToneClasses[cell.tone ?? 'obsidian'];
                        return (
                          <div
                            key={cIdx}
                            className={`rounded-md border px-2 py-1.5 shadow-[inset_0_1px_0_rgba(255,250,240,0.65)] ${tone.border}`}
                          >
                            <span
                              className={`block text-[9px] font-mono uppercase tracking-wider font-bold leading-none ${tone.badge}`}
                            >
                              {cell.label}
                            </span>
                            <span
                              className={`block font-display font-bold text-sm leading-tight mt-0.5 tabular-nums break-words ${tone.value}`}
                            >
                              {cell.value}
                            </span>
                            {cell.sublabel && (
                              <span className="block text-[9px] text-[#5C4430] leading-tight break-words">
                                {cell.sublabel}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <ul className="space-y-1.5">
                    {card.frontBullets.map((b, idx) => (
                      <li key={idx} className="pl-3.5 relative">
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-[0.38em] w-1.5 h-1.5 rounded-full bg-[#3A271A]"
                        />
                        <div>
                          {b.label && <strong className="font-bold text-[#1A120D]">{b.label}: </strong>}
                          <span>{b.text}</span>
                        </div>
                        {b.subBullets && b.subBullets.length > 0 && (
                          <ul className="mt-1 space-y-1 pl-3.5">
                            {b.subBullets.map((sub, subIdx) => (
                              <li key={subIdx} className="pl-3 relative text-[11.5px] sm:text-[12px]">
                                <span
                                  aria-hidden="true"
                                  className="absolute left-0 top-[0.42em] w-1 h-1 rounded-full bg-[#5C402C]"
                                />
                                <strong className="font-bold text-[#1A120D]">{sub.label}: </strong>
                                <span>{sub.text}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    ))}
                  </ul>

                  {card.codexLore && (
                    <div className="pt-2 mt-2 border-t border-[#8B6B3E]/40 space-y-2">
                      <div>
                        <p className="font-serif italic text-[11.5px] font-bold tracking-wide text-[#5E381E]">
                          Origin
                        </p>
                        <p className="text-[11.5px] leading-relaxed text-[#2C1E14]">
                          {card.codexLore.origin}
                        </p>
                      </div>
                      <div className="pt-1.5 border-t border-[#8B6B3E]/25">
                        <p className="font-serif italic text-[11.5px] font-bold tracking-wide text-[#5E381E]">
                          Creed
                        </p>
                        <p className="text-[11.5px] leading-relaxed text-[#2C1E14]">
                          {card.codexLore.creed}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Bottom-Right Pinned Price / Value Hang-Tag */}
              {card.hangTagValue && (
                <div
                  className="absolute -bottom-2.5 right-3 z-30 rotate-[-2deg] rounded-[5px] border border-[#4E3520]/85 bg-gradient-to-br from-[#EFE2C9] to-[#D4BC94] px-3 py-1 shadow-[0_6px_12px_rgba(0,0,0,0.55)] flex items-center gap-2"
                >
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-full border border-[#4E3520] bg-[#2D1F14]/25 shrink-0"
                  />
                  <span className="font-display font-bold text-xs sm:text-sm text-[#1E140E] tabular-nums whitespace-nowrap">
                    {card.hangTagValue}
                  </span>
                </div>
              )}
            </div>

              {/* ==================== CARD BACK FACE (PARCHMENT STATISTICAL DOSSIER) ==================== */}
              <div
                aria-hidden={!isFlipped}
                className={`card-3d-face-back card-parchment-surface absolute inset-0 w-full rounded-[18px] border border-[#4D321B]/85 px-3.5 pt-3.5 pb-4 sm:px-4.5 sm:pt-4.5 sm:pb-5 flex flex-col justify-between select-text ${
                  isFlipped ? 'pointer-events-auto' : 'pointer-events-none'
                }`}
              >
                {/* Specular light sheen tracking hover tilt on back face */}
                <div
                  aria-hidden="true"
                  className="card-foil-glare"
                  style={
                    {
                      '--card-gx': `${100 - tilt.gx}%`,
                      '--card-gy': `${tilt.gy}%`,
                      '--card-glare': tilt.active && isFlipped ? '1' : '0',
                    } as React.CSSProperties
                  }
                />
                {/* Aged parchment inner rule & patina smudges matching front card reference */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-[7px] rounded-[12px] border border-[#6E4A28]/35"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-2 right-2 w-12 h-12 rounded-full opacity-30"
                  style={{
                    background: 'radial-gradient(circle, rgba(136, 30, 24, 0.35) 0%, transparent 72%)',
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-3 left-3 w-12 h-12 rounded-full opacity-25"
                  style={{
                    background: 'radial-gradient(circle, rgba(96, 52, 24, 0.45) 0%, transparent 72%)',
                  }}
                />

                {/* Corner Iron & Gem Studs on Card Back */}
                {[
                  'top-2 left-2',
                  'top-2 right-2',
                  'bottom-2 left-2',
                  'bottom-2 right-2',
                ].map((pos, idx) => (
                  <span
                    key={idx}
                    aria-hidden="true"
                    className={`pointer-events-none absolute ${pos} w-3.5 h-3.5 rounded-full border border-[#141011] flex items-center justify-center shadow-sm z-20`}
                    style={{
                      background: 'linear-gradient(135deg, #5C5658 0%, #262122 100%)',
                    }}
                  >
                    <span
                      className="w-1.5 h-1.5 rotate-45"
                      style={{ backgroundColor: palette.cornerGemMid }}
                    />
                  </span>
                ))}

                {/* Top Center Jewel Crest & Tier Header Bar */}
                <div className="relative z-10 flex flex-col h-full min-h-0">
                  <div className="flex items-start justify-between gap-2.5 px-2 pb-2 border-b border-[#5B3D24]/30">
                    <div className="min-w-0 flex items-center gap-2.5">
                      {/* Faceted Iron-and-Gem Tier Medallion */}
                      <div
                        className="w-9 h-9 rounded-lg border-2 border-[#231C1D] flex flex-col items-center justify-center shrink-0 shadow-md"
                        style={{
                          background: 'linear-gradient(155deg, #3C3536 0%, #1B1718 100%)',
                        }}
                      >
                        <span className="text-[7px] font-mono uppercase tracking-wider text-[#C8B8A2] leading-none">
                          TIER
                        </span>
                        <span className="font-display font-bold text-xs text-[#F3E2C1] leading-tight tabular-nums">
                          {card.romanTier}
                        </span>
                      </div>

                      <div className="min-w-0">
                        <p className="text-[9.5px] font-mono uppercase tracking-wider text-[#6E4423] font-bold leading-snug break-words">
                          {card.backTierHeader?.tierLabel ?? `Archive Record · Tier ${card.romanTier}`}
                        </p>
                        <h3 className="font-display font-bold text-base sm:text-[17px] text-[#1A120D] leading-tight break-words">
                          {card.title}
                        </h3>
                        <p className="font-display text-[11px] font-semibold text-[#4E3928] leading-snug break-words">
                          {card.subtitle}
                        </p>
                        {card.headerSkill && (
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <SkillAttackTypeBadge
                              skill={card.headerSkill.skill}
                              displayMode="label"
                              className="px-1.5 py-0.5 text-[9.5px] font-bold"
                              symbolClassName="w-3.5 h-2.5"
                            />
                          </div>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setIsFlipped(false);
                      }}
                      className="min-h-[30px] px-2.5 py-1 rounded-md border border-[#3E2A1A]/75 bg-[#2A2220] hover:bg-[#3A2F2C] text-[10.5px] font-display font-bold text-[#EFE2C9] transition-colors shrink-0 whitespace-nowrap flex items-center gap-1 shadow-sm"
                    >
                      <RotateCw className="w-3 h-3" />
                      <span>Front</span>
                    </button>
                  </div>

                  {/* Inner Torn-Parchment Scroll Plate Dossier */}
                  <div className="card-scroll-plate relative mt-2.5 flex-1 min-h-0 rounded-[10px] border border-[#5C3D22]/65 px-3 py-2.5 sm:px-3.5 sm:py-3 text-[#231912] flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto pr-1 space-y-2.5 text-xs">
                      {/* Optional Habitat / Rank / Weakness Banner */}
                      {card.backTierHeader &&
                        (card.backTierHeader.rankLabel ||
                          card.backTierHeader.habitatLabel ||
                          card.backTierHeader.weaknessLabel) && (
                          <div className="flex flex-wrap items-center gap-1.5 pb-1.5 border-b border-[#5B3D24]/20 text-[10.5px] font-mono">
                            {card.backTierHeader.rankLabel && (
                              <span className="px-2 py-0.5 rounded bg-[#2A201A] text-[#F3E2C1] font-semibold">
                                {card.backTierHeader.rankLabel}
                              </span>
                            )}
                            {card.backTierHeader.habitatLabel && (
                              <span className="px-2 py-0.5 rounded border border-[#5B3D24]/40 bg-[#EADCC2]/80 text-[#3B2819]">
                                {card.backTierHeader.habitatLabel}
                              </span>
                            )}
                            {card.backTierHeader.weaknessLabel && (
                              <span className="px-2 py-0.5 rounded border border-[#7F1D1D]/45 bg-[#7F1D1D]/10 text-[#7F1D1D] font-bold">
                                {card.backTierHeader.weaknessLabel}
                              </span>
                            )}
                          </div>
                        )}

                      {/* Detailed Statistical Breakdown Matrix (HP, Attack, Tier, Magic, Defense, Speed) */}
                      {card.backStatCells && card.backStatCells.length > 0 && (
                        <div className="space-y-1">
                          <p className="text-[9.5px] font-mono uppercase tracking-wider text-[#5B3B22] font-bold">
                            Statistical Breakdown
                          </p>
                          <div className="grid grid-cols-3 gap-1.5">
                            {card.backStatCells.map((cell, cIdx) => {
                              const tone = statToneClasses[cell.tone ?? 'obsidian'];
                              return (
                                <div
                                  key={cIdx}
                                  className={`rounded-md border px-2 py-1.5 shadow-[inset_0_1px_0_rgba(255,250,240,0.65)] ${tone.border}`}
                                >
                                  <span
                                    className={`block text-[9px] font-mono uppercase tracking-wider font-bold leading-none ${tone.badge}`}
                                  >
                                    {cell.label}
                                  </span>
                                  <span
                                    className={`block font-display font-bold text-sm sm:text-[15px] leading-tight mt-0.5 tabular-nums break-words ${tone.value}`}
                                  >
                                    {cell.value}
                                  </span>
                                  {cell.sublabel && (
                                    <span className="block text-[9px] text-[#5C4430] leading-tight break-words">
                                      {cell.sublabel}
                                    </span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {card.backSummary && (
                        <p className="text-[#2B1E15] text-[11.5px] leading-relaxed border-l-2 border-[#7A4E27]/60 pl-2.5 italic">
                          {card.backSummary}
                        </p>
                      )}

                      {card.backSections.map((sec, sIdx) => (
                        <div
                          key={sIdx}
                          className="rounded-md border border-[#5B3D24]/30 bg-[#E8D8B9]/65 p-2.5 space-y-1.5"
                        >
                          <p className="text-[9.5px] font-mono uppercase tracking-wider text-[#5B3B22] font-bold border-b border-[#5B3D24]/20 pb-1">
                            {sec.heading}
                          </p>
                          {sec.prose && (
                            <p className="text-[#2D2016] text-[11px] leading-relaxed">{sec.prose}</p>
                          )}
                          {sec.items.length > 0 && (
                            <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                              {sec.items.map((item, iIdx) => (
                                <div
                                  key={iIdx}
                                  className="flex items-start justify-between gap-2 text-[11px] border-b border-[#5B3D24]/15 last:border-b-0 pb-1 last:pb-0"
                                >
                                  <div className="min-w-0">
                                    {item.accentColor ? (
                                      <span
                                        className="inline-block px-1.5 py-0.2 rounded bg-[#231B18] text-[10.5px] font-semibold max-w-full leading-snug break-words"
                                        style={{ color: item.accentColor }}
                                      >
                                        {item.title}
                                      </span>
                                    ) : (
                                      <span className="font-bold text-[#1A120D] block leading-snug break-words">
                                        {item.title}
                                      </span>
                                    )}
                                    {item.detail && (
                                      <span className="text-[#4B3626] text-[10.5px] leading-snug block mt-0.5">
                                        {item.detail}
                                      </span>
                                    )}
                                  </div>
                                  {item.rightText && (
                                    <span className="font-mono text-[10px] font-bold text-[#3B2616] bg-[#D9C29C]/75 border border-[#5B3D24]/30 rounded px-1.5 py-0.5 shrink-0 tabular-nums">
                                      {item.rightText}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              </div>
            </div>
          </div>
        </div>

        {lockedBannerMessage && (
          <div
            role="status"
            className="w-full rounded-xl border border-red-400/60 bg-[#230B10]/95 px-3.5 py-2.5 text-xs text-red-100 flex items-start gap-2 shadow-lg"
          >
            <Lock className="w-4 h-4 text-red-300 shrink-0 mt-0.5" />
            <p className="leading-snug">{lockedBannerMessage}</p>
          </div>
        )}

        {/* Deck Navigation & Flip Controls */}
        <div className="w-full flex flex-wrap items-center justify-center gap-2 pt-2">
          {onPrev && (
            <button
              type="button"
              onClick={onPrev}
              className="min-h-[40px] px-3 py-2 rounded-lg bg-[#1A1618] hover:bg-[#282224] border border-[#D4A24C]/35 text-xs font-semibold text-[#F3ECE0] flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Previous</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsFlipped((prev) => !prev)}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-[#D4A24C] hover:bg-[#E1B25F] text-[#140F0B] text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shadow-md"
          >
            <RotateCw className="w-3.5 h-3.5" />
            <span>{isFlipped ? 'Show Card Front' : 'Flip Card'}</span>
          </button>

          {onNext && (
            <button
              type="button"
              onClick={onNext}
              className="min-h-[40px] px-3 py-2 rounded-lg bg-[#1A1618] hover:bg-[#282224] border border-[#D4A24C]/35 text-xs font-semibold text-[#F3ECE0] flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span>Next</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}

          {returnLabel && onReturn && (
            <button
              type="button"
              onClick={onReturn}
              className="min-h-[40px] px-3 py-2 rounded-lg bg-[#233329] hover:bg-[#2D4235] border border-emerald-400/40 text-xs font-semibold text-emerald-100 transition-colors whitespace-nowrap"
            >
              Return to {returnLabel}
            </button>
          )}

          {primaryActionLabel && onPrimaryAction && (
            <button
              type="button"
              onClick={onPrimaryAction}
              className={`min-h-[40px] px-4 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shadow-md cursor-pointer ${
                card.lockedState
                  ? 'bg-[#2A1116] hover:bg-[#3A171E] border border-red-400/55 text-red-200 flex items-center gap-1.5'
                  : 'bg-emerald-600 hover:bg-emerald-500 border border-emerald-300/60 text-white'
              }`}
            >
              {card.lockedState && <Lock className="w-3.5 h-3.5" />}
              <span>{primaryActionLabel}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-3.5 py-2 rounded-lg bg-[#1A1618] hover:bg-[#282224] border border-white/20 text-xs font-semibold text-[#E5DDD1] flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span>{closeLabel ?? 'Close'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
