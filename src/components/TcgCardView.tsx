import React from 'react';
import { Minus, Plus } from '@/src/components/LucideIcons';
import {
  DuelistCardDef,
  TCG_ENERGY_META,
  TcgAttackDef,
  TcgEnergyType,
  TcgStatusCondition,
  hasEnoughEnergyForAttack,
} from '../data/duelistCardData';
import { RARITY_CONFIG } from '../data/lootData';
import { BIOMES } from '../data/worldData';
import { LootRarity } from '../types/game';
import { PixelSprite } from './PixelSprite';
import {
  PixelElementIcon,
  PixelEyeSightIcon,
  PixelHeartVitalIcon,
  PixelLightningBoltIcon,
  PixelLockPadlockIcon,
  PixelScrollQuillIcon,
  PixelShieldGuardIcon,
  PixelSwordSlashIcon,
  PixelWindGustIcon,
  PixelXpSparkleIcon,
} from './PixelUiIcons';

export type TcgCardSize = 'bench' | 'hand' | 'active' | 'collector' | 'inspect';

export function TcgEnergyPip({
  energy,
  size = 'sm',
}: {
  energy: TcgEnergyType;
  size?: 'xs' | 'sm' | 'md';
}) {
  const meta = TCG_ENERGY_META[energy] ?? TCG_ENERGY_META.colorless;
  const dim =
    size === 'xs'
      ? 'w-3.5 h-3.5 text-[8px]'
      : size === 'sm'
        ? 'w-4 h-4 text-[9px]'
        : 'w-5 h-5 text-[11px]';

  const iconDim =
    size === 'xs'
      ? 'w-2.5 h-2.5'
      : size === 'sm'
        ? 'w-3 h-3'
        : 'w-3.5 h-3.5';

  return (
    <span
      title={`${meta.label} Energy`}
      className={`inline-flex items-center justify-center rounded-full border font-bold leading-none shrink-0 shadow-sm ${dim}`}
      style={{
        background: `radial-gradient(circle at 32% 30%, ${meta.frameLightHex}, ${meta.frameDarkHex})`,
        borderColor: `${meta.hex}CC`,
        color: '#FFFFFF',
      }}
    >
      {energy === 'colorless' ? (
        <PixelXpSparkleIcon className={iconDim} />
      ) : (
        <PixelElementIcon element={energy} className={iconDim} />
      )}
    </span>
  );
}

export function TcgStatusBadge({ status }: { status: TcgStatusCondition }) {
  const cfg: Record<TcgStatusCondition, { label: string; cls: string }> = {
    burn: { label: 'BURNED', cls: 'bg-orange-950/90 border-orange-400 text-orange-200' },
    poison: { label: 'POISONED', cls: 'bg-purple-950/90 border-purple-400 text-purple-200' },
    paralyze: { label: 'PARALYZED', cls: 'bg-amber-950/90 border-amber-300 text-amber-100' },
    sleep: { label: 'ASLEEP', cls: 'bg-indigo-950/90 border-indigo-300 text-indigo-100' },
  };
  const item = cfg[status];
  return (
    <span
      className={`px-1.5 py-0.5 rounded border text-[8.5px] font-mono font-bold tracking-wider uppercase ${item.cls}`}
    >
      {item.label}
    </span>
  );
}

export function TcgCardBack({
  size = 'sm',
  label,
  count,
  onClick,
  highlighted = false,
  className = '',
}: {
  size?: 'prize' | 'deck' | 'oppHand' | 'sm';
  label?: string;
  count?: number;
  onClick?: () => void;
  highlighted?: boolean;
  className?: string;
}) {
  const sizeClass =
    size === 'prize'
      ? 'w-11 h-15 sm:w-12 sm:h-16'
      : size === 'oppHand'
        ? 'w-8 h-11 sm:w-9 sm:h-12'
        : size === 'deck'
          ? 'w-16 h-22 sm:w-[74px] sm:h-[104px]'
          : 'w-14 h-20';

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      {...(onClick ? { type: 'button' as const, onClick } : {})}
      className={`relative rounded-lg border-2 select-none overflow-hidden flex flex-col items-center justify-center transition-transform ${sizeClass} ${
        highlighted
          ? 'border-[#FDE047] shadow-[0_0_16px_rgba(250,204,21,0.5)] hover:-translate-y-0.5 cursor-pointer'
          : 'border-[#C59B47]/80 shadow-md'
      } ${className}`}
      style={{
        background:
          'radial-gradient(circle at 50% 42%, #1E3A8A 0%, #172554 55%, #090D1C 100%)',
      }}
    >
      {/* Card Back Inner Gold Filigree */}
      <div
        aria-hidden="true"
        className="absolute inset-1 rounded border border-[#EAB308]/45 pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="w-6 h-6 sm:w-7 sm:h-7 rounded-full border border-[#FACC15]/70 flex items-center justify-center bg-[#0F172A]/80 shadow-[0_0_10px_rgba(250,204,21,0.28)]"
      >
        <PixelXpSparkleIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
      </div>
      {count !== undefined && (
        <span className="mt-1 px-1.5 py-0.2 rounded bg-[#090D1C]/90 border border-[#FACC15]/40 text-[10px] font-mono font-bold text-[#FEF08A] tabular-nums">
          {count}
        </span>
      )}
      {label && (
        <span className="mt-0.5 text-[8px] font-mono uppercase tracking-wider text-[#CBD5E1]/90">
          {label}
        </span>
      )}
    </Tag>
  );
}

function getRarityFrameClasses(rarity: LootRarity, owned: boolean): string {
  if (!owned) return 'border-white/15';
  switch (rarity) {
    case 'Mythic':
      return 'duelist-card-glow-mythic border-[#FBBF24]';
    case 'Legendary':
      return 'duelist-card-glow-legendary border-[#C084FC]';
    case 'Ornate':
      return 'duelist-card-glow-ornate border-[#FB7185]';
    case 'Advanced':
      return 'duelist-card-glow-advanced border-[#60A5FA]';
    default:
      return 'border-[#D4A24C]/80';
  }
}

function TrainerEmblemGraphic({ card }: { card: DuelistCardDef }) {
  const kind = card.trainerEffect?.kind ?? 'draw';
  const meta = TCG_ENERGY_META[card.element] ?? TCG_ENERGY_META.astral;

  const renderBadgeIcon = () => {
    switch (kind) {
      case 'heal':
        return <PixelHeartVitalIcon className="w-5 h-5" />;
      case 'energy_retrieval':
        return <PixelLightningBoltIcon className="w-5 h-5" />;
      case 'damage_boost':
        return <PixelSwordSlashIcon className="w-5 h-5" />;
      case 'gust':
        return <PixelWindGustIcon className="w-5 h-5" />;
      case 'full_heal':
        return <PixelXpSparkleIcon className="w-5 h-5" />;
      case 'draw':
      case 'discard_draw':
      case 'search_creature':
      case 'switch':
      default:
        return <PixelScrollQuillIcon className="w-5 h-5" />;
    }
  };

  return (
    <div className="relative flex items-center justify-center w-full h-full">
      <div
        aria-hidden="true"
        className="w-12 h-12 rounded-full border-2 flex items-center justify-center shadow-lg"
        style={{
          background: `radial-gradient(circle at 35% 30%, ${meta.frameLightHex}44, #0F172A 80%)`,
          borderColor: `${meta.hex}BB`,
        }}
      >
        {renderBadgeIcon()}
      </div>
    </div>
  );
}

export interface TcgCardViewProps {
  card: DuelistCardDef;
  displayName?: string;
  size?: TcgCardSize;
  currentHp?: number;
  maxHp?: number;
  attachedEnergy?: TcgEnergyType[];
  status?: TcgStatusCondition | null;
  damageBoost?: number;
  owned?: number;
  inDeck?: number;
  maxInDeck?: number;
  playable?: boolean;
  selected?: boolean;
  targetable?: boolean;
  canAttackTurn?: boolean;
  paralyzedOrAsleep?: boolean;
  isAnimatedHit?: boolean;
  isAnimatedAttack?: 'up' | 'down' | null;
  onCardClick?: () => void;
  onAttackClick?: (attackIndex: number, attack: TcgAttackDef) => void;
  onInspect?: () => void;
  onAddToDeck?: () => void;
  onRemoveFromDeck?: () => void;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent<HTMLElement>) => void;
  onDragEnd?: () => void;
  className?: string;
}

export function TcgCardView({
  card,
  displayName,
  size = 'hand',
  currentHp,
  maxHp,
  attachedEnergy = [],
  status = null,
  damageBoost = 0,
  owned = 1,
  inDeck,
  maxInDeck,
  playable = false,
  selected = false,
  targetable = false,
  canAttackTurn = false,
  paralyzedOrAsleep = false,
  isAnimatedHit = false,
  isAnimatedAttack = null,
  onCardClick,
  onAttackClick,
  onInspect,
  onAddToDeck,
  onRemoveFromDeck,
  draggable = false,
  onDragStart,
  onDragEnd,
  className = '',
}: TcgCardViewProps) {
  const title = displayName?.trim() || card.name;
  const elMeta = TCG_ENERGY_META[card.element] ?? TCG_ENERGY_META.physical;
  const weakMeta = TCG_ENERGY_META[card.weakness] ?? TCG_ENERGY_META.physical;
  const resistMeta = card.resistance ? TCG_ENERGY_META[card.resistance] : null;
  const rarityCfg = RARITY_CONFIG[card.rarity];
  const isUnowned = owned <= 0;
  const hasHolo = !isUnowned && (card.rarity === 'Mythic' || card.rarity === 'Legendary' || card.rarity === 'Ornate');

  const resolvedMaxHp = maxHp ?? card.hp;
  const resolvedCurHp = currentHp ?? resolvedMaxHp;
  const hpPct = resolvedMaxHp > 0 ? Math.max(0, Math.min(100, (resolvedCurHp / resolvedMaxHp) * 100)) : 100;
  const hpBarColor = hpPct > 50 ? '#22C55E' : hpPct > 25 ? '#FACC15' : '#EF4444';

  const outerFrameSize =
    size === 'bench'
      ? 'w-[92px] sm:w-[106px] min-h-[130px] sm:min-h-[148px] p-1.5'
      : size === 'hand'
        ? 'w-[126px] sm:w-[138px] min-h-[180px] sm:min-h-[196px] p-1.5'
        : size === 'active'
          ? 'w-[184px] sm:w-[208px] min-h-[258px] sm:min-h-[286px] p-2'
          : size === 'inspect'
            ? 'w-[276px] sm:w-[300px] min-h-[404px] p-3'
            : 'w-full min-h-[258px] p-2';

  const frameGradient =
    card.cardKind === 'trainer'
      ? 'linear-gradient(160deg, #334155 0%, #1E293B 46%, #0F172A 100%)'
      : card.cardKind === 'energy'
        ? `linear-gradient(160deg, ${elMeta.frameLightHex}55 0%, ${elMeta.frameDarkHex} 55%, #090C12 100%)`
        : `linear-gradient(160deg, ${elMeta.frameLightHex}38 0%, ${elMeta.frameDarkHex}BB 45%, #111319 100%)`;

  const animClass = isAnimatedHit
    ? 'vfx-tcg-hit'
    : isAnimatedAttack === 'up'
      ? 'vfx-tcg-attack-up'
      : isAnimatedAttack === 'down'
        ? 'vfx-tcg-attack-down'
        : '';

  const interactiveRing = selected
    ? 'ring-2 ring-[#FDE047] shadow-[0_0_20px_rgba(253,224,71,0.55)] -translate-y-1'
    : targetable
      ? 'ring-2 ring-[#34D399] shadow-[0_0_18px_rgba(52,211,153,0.48)] hover:-translate-y-0.5 cursor-pointer'
      : playable
        ? 'hover:border-[#FDE047] hover:-translate-y-1 shadow-md cursor-pointer'
        : '';

  const categoryBadgeLabel =
    card.cardKind === 'trainer'
      ? card.trainerSubType?.toUpperCase() ?? 'ITEM'
      : card.cardKind === 'energy'
        ? 'ENERGY'
        : card.category === 'raid'
          ? 'APEX RAID'
          : card.category === 'boss'
            ? 'BOSS'
            : card.category === 'pet'
              ? 'COMPANION'
              : 'CREATURE';

  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      onClick={onCardClick}
      role={onCardClick ? 'button' : undefined}
      tabIndex={onCardClick ? 0 : undefined}
      onKeyDown={
        onCardClick
          ? (e) => {
              if (e.repeat) return;
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onCardClick();
              }
            }
          : undefined
      }
      className={`relative rounded-xl border-2 flex flex-col justify-between text-left select-none transition-all ${
        hasHolo ? 'tribute-foil-shimmer' : ''
      } ${getRarityFrameClasses(card.rarity, !isUnowned)} ${outerFrameSize} ${interactiveRing} ${animClass} ${
        isUnowned ? 'opacity-60 saturate-50' : ''
      } ${className}`}
      style={{ background: frameGradient }}
    >
      {/* Top Collectible Card Header Strip */}
      <div className="flex items-start justify-between gap-1 px-0.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <span
              className="text-[7.5px] sm:text-[8px] font-mono uppercase tracking-wider font-bold px-1 rounded bg-black/50 border border-white/15 shrink-0"
              style={{ color: isUnowned ? '#94A3B8' : rarityCfg.hex }}
            >
              {categoryBadgeLabel}
            </span>
            {card.cardKind === 'creature' && size !== 'bench' && (
              <span className="text-[7.5px] font-mono text-[#CBD5E1]/80 shrink-0">
                {card.cardNumber}
              </span>
            )}
          </div>
          <p
            className={`font-bold text-[#FAF8F5] leading-tight break-words mt-0.5 ${
              size === 'bench'
                ? 'text-[9.5px]'
                : size === 'hand'
                  ? 'text-[10.5px]'
                  : size === 'inspect'
                    ? 'text-sm'
                    : 'text-[11.5px]'
            }`}
            title={title}
          >
            {title}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {card.cardKind === 'creature' && (
            <span
              className={`font-mono font-extrabold tabular-nums ${
                size === 'bench' ? 'text-[9.5px]' : size === 'inspect' ? 'text-xs' : 'text-[10.5px]'
              } ${resolvedCurHp < resolvedMaxHp ? 'text-amber-300' : 'text-white'}`}
            >
              {size === 'bench' ? `${resolvedCurHp}` : `${resolvedCurHp} HP`}
            </span>
          )}
          <TcgEnergyPip energy={card.element} size={size === 'bench' ? 'xs' : 'sm'} />
        </div>
      </div>

      {/* Live HP Bar when on Board (Active or Bench) */}
      {(size === 'active' || size === 'bench') && card.cardKind === 'creature' && (
        <div className="mt-1 px-0.5">
          <div className="w-full h-2 rounded-[2px] rpg-gauge-track overflow-hidden">
            <div
              className="h-full transition-all duration-300"
              style={{ width: `${hpPct}%`, backgroundColor: hpBarColor }}
            />
          </div>
        </div>
      )}

      {/* Framed Illustrated Card Artwork Window (Cards, never naked sprites!) */}
      <div
        className={`relative mt-1 rounded-lg border border-[#D4A24C]/65 overflow-hidden flex items-center justify-center ${
          size === 'bench'
            ? 'h-12 sm:h-14'
            : size === 'hand'
              ? 'h-16 sm:h-[72px]'
              : size === 'active'
                ? 'h-20 sm:h-24'
                : size === 'inspect'
                  ? 'h-36'
                  : 'h-24'
        }`}
        style={{
          background: `radial-gradient(circle at 50% 34%, ${elMeta.hex}44 0%, ${elMeta.artBgBottom} 58%, ${elMeta.artBgTop} 100%)`,
          boxShadow: 'inset 0 0 18px rgba(0,0,0,0.65)',
        }}
      >
        {/* Scenic Card Horizon & Astrolabe Backdrop inside the Art Box */}
        <svg
          aria-hidden="true"
          viewBox="0 0 120 64"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full opacity-35 pointer-events-none"
        >
          <circle cx="60" cy="24" r="20" fill="none" stroke={elMeta.frameLightHex} strokeWidth="0.7" />
          <path d="M0 52 Q30 38 60 48 T120 44 L120 64 L0 64 Z" fill="#06080D" opacity="0.75" />
        </svg>

        {card.cardKind === 'energy' ? (
          <div className="relative flex flex-col items-center justify-center gap-0.5">
            <div
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 flex items-center justify-center shadow-lg"
              style={{
                background: `radial-gradient(circle at 32% 30%, ${elMeta.frameLightHex}, ${elMeta.frameDarkHex})`,
                borderColor: elMeta.hex,
              }}
            >
              {card.element === 'colorless' ? (
                <PixelXpSparkleIcon className="w-7 h-7" />
              ) : (
                <PixelElementIcon element={card.element} className="w-7 h-7" />
              )}
            </div>
            {card.energyAmount === 2 && (
              <span className="text-[9px] font-mono font-extrabold text-[#FEF08A] bg-black/70 px-1.5 rounded">
                ×2 ENERGY
              </span>
            )}
          </div>
        ) : card.cardKind === 'trainer' ? (
          <TrainerEmblemGraphic card={card} />
        ) : (
          <div className="relative z-10 flex items-center justify-center">
            <PixelSprite
              sprite={card.sprite}
              size={
                size === 'bench'
                  ? 34
                  : size === 'hand'
                    ? 46
                    : size === 'active'
                      ? 58
                      : size === 'inspect'
                        ? 86
                        : 56
              }
              showAura={!isUnowned && (card.rarity === 'Mythic' || card.rarity === 'Legendary')}
              className={isUnowned ? 'grayscale opacity-55' : ''}
            />
          </div>
        )}

        {/* Status Condition Stamp */}
        {status && (
          <div className="absolute top-1 left-1 z-20">
            <TcgStatusBadge status={status} />
          </div>
        )}

        {/* Unowned Lock Stamp */}
        {isUnowned && (
          <div className="absolute inset-0 z-20 bg-black/45 flex flex-col items-center justify-center gap-0.5">
            <PixelLockPadlockIcon className="w-4 h-4" />
            <span className="text-[9px] font-mono uppercase tracking-wider text-[#E2E8F0] font-bold">
              Uncollected
            </span>
          </div>
        )}

        {/* Inspect Card Corner Button */}
        {onInspect && size !== 'inspect' && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onInspect();
            }}
            aria-label={`Inspect ${title}`}
            title="Inspect Card"
            className="absolute top-1 right-1 z-20 w-5 h-5 rounded bg-black/65 hover:bg-black/90 border border-white/25 text-[#E2E8F0] flex items-center justify-center cursor-pointer"
          >
            <PixelEyeSightIcon className="w-3 h-3" />
          </button>
        )}

        {/* Biome Tag inside Collector / Inspect Art Frame */}
        {(size === 'collector' || size === 'inspect') && card.cardKind === 'creature' && (
          <span className="absolute bottom-1 left-1 z-10 px-1.5 py-0.2 rounded bg-black/70 border border-white/15 text-[8.5px] font-mono text-[#CBD5E1]">
            {BIOMES[card.biome].countryLabel} · T{card.tier}
          </span>
        )}
      </div>

      {/* Card Body: Attacks / Trainer Rule / Energy Rule */}
      {size === 'bench' ? (
        <div className="mt-1 px-0.5 flex flex-col gap-1">
          {/* Attached Energy Pips */}
          <div className="flex flex-wrap items-center gap-0.5 min-h-[15px]">
            {attachedEnergy.length === 0 ? (
              <span className="text-[8px] font-mono text-[#94A3B8]/80">No Energy</span>
            ) : (
              attachedEnergy.slice(0, 6).map((en, i) => <TcgEnergyPip key={i} energy={en} size="xs" />)
            )}
            {attachedEnergy.length > 6 && (
              <span className="text-[8px] font-mono text-[#FEF08A]">+{attachedEnergy.length - 6}</span>
            )}
          </div>
          {(() => {
            const benchAtk = card.attacks[card.attacks.length - 1] ?? card.attacks[0];
            if (!benchAtk) return null;
            return (
              <div className="flex items-start justify-between gap-1 text-[8.5px] font-mono text-[#E2E8F0] bg-black/40 rounded px-1 py-0.5">
                <span className="leading-tight break-words min-w-0">{benchAtk.name}</span>
                <span className="font-bold text-[#FDE047] shrink-0">
                  {benchAtk.damage}
                </span>
              </div>
            );
          })()}
        </div>
      ) : (
        <div className="mt-1.5 flex-1 flex flex-col justify-between gap-1 bg-[#0B0D13]/82 border border-white/10 rounded-lg p-1.5">
          {card.cardKind === 'creature' ? (
            <div className="space-y-1">
              {card.attacks.map((atk, idx) => {
                const canAfford = hasEnoughEnergyForAttack(attachedEnergy, atk.energyCost);
                const isClickableAttack =
                  size === 'active' && Boolean(onAttackClick) && canAttackTurn && !paralyzedOrAsleep && canAfford;
                const displayDmg = atk.damage + (damageBoost > 0 ? damageBoost : 0);

                if (size === 'hand' && idx > 0 && card.attacks.length > 1) {
                  // On compact hand card show primary/highest move concisely
                  return (
                    <div
                      key={`${card.id}-atk-${idx}-${atk.name}`}
                      className="flex items-start justify-between gap-1 text-[9px] text-[#E2E8F0] border-t border-white/10 pt-1"
                    >
                      <div className="flex items-center flex-wrap gap-0.5 min-w-0">
                        {atk.energyCost.map((ec, i) => (
                          <TcgEnergyPip key={i} energy={ec} size="xs" />
                        ))}
                        <span className="font-semibold leading-tight break-words ml-0.5">{atk.name}</span>
                      </div>
                      <span className="font-mono font-bold text-[#FDE047] shrink-0">{atk.damage}</span>
                    </div>
                  );
                }

                if (size === 'active' && onAttackClick) {
                  return (
                    <button
                      key={`${card.id}-atk-${idx}-${atk.name}`}
                      type="button"
                      disabled={!isClickableAttack}
                      onClick={(e) => {
                        e.stopPropagation();
                        onAttackClick(idx, atk);
                      }}
                      className={`w-full rounded-md border px-1.5 py-1 text-left transition-all ${
                        isClickableAttack
                          ? 'bg-[#1D2D26] hover:bg-[#253C32] border-[#34D399]/75 shadow-sm cursor-pointer'
                          : 'bg-[#12151E]/90 border-white/10 opacity-75 cursor-default'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <div className="flex items-center flex-wrap gap-0.5 min-w-0">
                          {atk.energyCost.map((ec, i) => (
                            <TcgEnergyPip key={i} energy={ec} size="xs" />
                          ))}
                          <span className="text-[10px] font-bold text-[#F8FAFC] leading-tight break-words ml-1">
                            {atk.name}
                          </span>
                        </div>
                        <span
                          className={`text-[11px] font-mono font-extrabold tabular-nums shrink-0 ${
                            damageBoost > 0 ? 'text-[#34D399]' : 'text-[#FDE047]'
                          }`}
                        >
                          {displayDmg}
                        </span>
                      </div>
                      {atk.effectText && (
                        <p className="text-[8.5px] text-[#CBD5E1] leading-snug break-words mt-0.5">
                          {atk.effectText}
                        </p>
                      )}
                    </button>
                  );
                }

                return (
                  <div
                    key={`${card.id}-atk-${idx}-${atk.name}`}
                    className={`${idx > 0 ? 'border-t border-white/10 pt-1' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <div className="flex items-center flex-wrap gap-0.5 min-w-0">
                        {atk.energyCost.map((ec, i) => (
                          <TcgEnergyPip key={i} energy={ec} size="xs" />
                        ))}
                        <span
                          className={`font-bold text-[#F8FAFC] leading-tight break-words ml-1 ${
                            size === 'inspect' ? 'text-xs' : 'text-[9.5px]'
                          }`}
                        >
                          {atk.name}
                        </span>
                      </div>
                      <span
                        className={`font-mono font-extrabold text-[#FDE047] shrink-0 tabular-nums ${
                          size === 'inspect' ? 'text-xs' : 'text-[10px]'
                        }`}
                      >
                        {atk.damage}
                      </span>
                    </div>
                    {atk.effectText && size === 'inspect' && (
                      <p className="text-[#94A3B8] leading-snug break-words mt-0.5 text-[10.5px]">
                        {atk.effectText}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : card.cardKind === 'trainer' ? (
            <div className="flex flex-col justify-center flex-1 text-center px-1 py-1">
              <p className="text-[9px] font-mono uppercase tracking-wider text-[#7DD3FC] font-bold">
                Trainer · {card.trainerSubType}
              </p>
              <p
                className={`text-[#E2E8F0] leading-snug break-words mt-1 ${
                  size === 'hand' ? 'text-[9px]' : 'text-[10px]'
                }`}
              >
                {card.trainerEffect?.summary}
              </p>
            </div>
          ) : (
            <div className="flex flex-col justify-center flex-1 text-center px-1 py-1">
              <p className="text-[9.5px] font-mono font-bold text-[#FEF08A]">
                {card.skillName}
              </p>
              <p className="text-[8.5px] text-[#CBD5E1] leading-snug mt-0.5">
                Attach 1 Energy card per turn to power Creature attacks.
              </p>
            </div>
          )}

          {/* Attached Energy Strip for Active Cards */}
          {size === 'active' && card.cardKind === 'creature' && (
            <div className="flex flex-wrap items-center gap-1 border-t border-white/10 pt-1">
              <span className="text-[8.5px] font-mono text-[#94A3B8] uppercase">Energy:</span>
              {attachedEnergy.length === 0 ? (
                <span className="text-[8.5px] font-mono text-[#64748B]">0 attached</span>
              ) : (
                attachedEnergy.map((en, idx) => <TcgEnergyPip key={idx} energy={en} size="sm" />)
              )}
            </div>
          )}

          {/* Card Footer: Weakness · Resistance · Retreat */}
          {card.cardKind === 'creature' && size !== 'hand' && (
            <div className="flex items-center justify-between gap-1 border-t border-white/10 pt-1 text-[8.5px] font-mono text-[#CBD5E1]">
              <span className="inline-flex items-center gap-0.5" title={`Weakness: ${weakMeta.label} (×2)`}>
                <span className="text-[#94A3B8]">Wk</span>
                <TcgEnergyPip energy={card.weakness} size="xs" />
                <span className="text-rose-300 font-bold">×2</span>
              </span>
              {resistMeta && (
                <span className="inline-flex items-center gap-0.5" title={`Resistance: ${resistMeta.label} (-20)`}>
                  <PixelShieldGuardIcon className="w-2.5 h-2.5" />
                  <TcgEnergyPip energy={card.resistance!} size="xs" />
                  <span className="text-[#7DD3FC]">-20</span>
                </span>
              )}
              <span className="inline-flex items-center gap-0.5" title={`Retreat Cost: ${card.retreatCost} Energy`}>
                <span className="text-[#94A3B8]">Ret</span>
                <span className="inline-flex items-center gap-0.5 font-bold text-[#E2E8F0]">
                  {card.retreatCost}
                  <PixelXpSparkleIcon className="w-2.5 h-2.5" />
                </span>
              </span>
            </div>
          )}
        </div>
      )}

      {/* Inspect Lore Box */}
      {size === 'inspect' && (
        <div className="mt-2 rounded-lg bg-black/55 border border-white/10 px-2.5 py-2 space-y-1">
          <p className="text-[10.5px] italic text-[#D6CEC8] leading-snug">{card.lore}</p>
          <div className="flex items-center justify-between text-[9.5px] font-mono text-[#94A3B8] pt-1 border-t border-white/8">
            <span style={{ color: rarityCfg.hex }}>{rarityCfg.label}</span>
            <span>{card.traitLabel}</span>
          </div>
        </div>
      )}

      {/* Collector Deck Builder Footer Controls */}
      {size === 'collector' && (
        <div className="mt-1.5 flex items-center justify-between gap-1.5 px-0.5">
          <div className="text-[9.5px] font-mono text-[#CBD5E1] tabular-nums leading-tight break-words min-w-0">
            {card.category === 'energy'
              ? `Deck ${inDeck ?? 0}/${maxInDeck ?? 16}`
              : card.category === 'trainer' || card.category === 'starter'
                ? `Deck ${inDeck ?? 0}/${maxInDeck ?? 4}`
                : `Owned ×${owned} · ${inDeck ?? 0}/${maxInDeck ?? 4}`}
          </div>
          {(onAddToDeck || onRemoveFromDeck) && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                disabled={!inDeck || inDeck <= 0}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemoveFromDeck?.();
                }}
                aria-label={`Remove ${title} from deck`}
                className="w-7 h-7 rounded bg-[#1C1618] hover:bg-[#311F22] disabled:opacity-35 border border-white/15 text-[#E5E7EB] flex items-center justify-center cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={owned <= 0 || (maxInDeck !== undefined && (inDeck ?? 0) >= maxInDeck)}
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToDeck?.();
                }}
                aria-label={`Add ${title} to deck`}
                className="w-7 h-7 rounded bg-[#172822] hover:bg-[#1E3B31] disabled:opacity-35 border border-[#34D399]/50 text-[#A7F3D0] flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
