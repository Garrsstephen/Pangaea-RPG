import { useState } from 'react';
import { ChevronDown } from '@/src/components/LucideIcons';
import { getActiveShrineRemainingSec } from '../../data/explorationGauntletData';
import {
  SEASONAL_BOSS_COOLDOWN_MS,
  SEASONAL_RAID_COOLDOWN_MS,
  getHeroSeasonalProgress,
  getSafeCooldownRemainingMs,
} from '../../data/seasonalEventsData';
import { BiomeDefinition } from '../../data/worldData';
import { getHorsemanTrackingInfo } from '../../data/questData';
import { computeHeroViewDistanceBreakdown } from '../../data/lootData';
import { HeroBuildState } from '../../types/game';
import { useResolvedUiLayout } from '../../utils/uiLayoutSettings';
import { PixelSprite } from '../PixelSprite';
import {
  PixelBuffAuraIcon,
  PixelMoonIcon,
  PixelShrineAegisIcon,
  PixelShrineAncientsIcon,
  PixelShrineWayfarerIcon,
  PixelSunIcon,
} from '../PixelUiIcons';

interface TopVitalsPanelProps {
  currentBiome?: BiomeDefinition;
  subLocationLabel?: string;
  locationLabel?: string;
  timeOfDay?: 'day' | 'night';
  dayNightRemainingSec?: number;
  heroPos?: { x: number; y: number };
  exploredPct?: number;
  hero?: HeroBuildState;
  onOpenSoulReliquary?: () => void;
  onOpenHorsemanTracker?: () => void;
}

export function formatBuffCountdown(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function TopVitalsPanel({
  locationLabel,
  timeOfDay = 'day',
  dayNightRemainingSec,
  hero,
  onOpenSoulReliquary,
  onOpenHorsemanTracker,
}: TopVitalsPanelProps) {
  const uiLayout = useResolvedUiLayout();
  const compact = uiLayout.compactHud || uiLayout.isMobile;
  const isNight = timeOfDay === 'night';
  const soulsHarvested = hero?.soulReliquary?.harvestedSouls.length ?? 0;
  const beelzebubReaped = Boolean(
    hero?.soulReliquary?.beelzebubSoulReaped || hero?.paleRidersHarvestQuest?.beelzebubSlain
  );
  const horsemanTrack = hero ? getHorsemanTrackingInfo(hero) : null;

  return (
    <section
      aria-label="Day and Night Cycle"
      title={
        isNight
          ? 'Nighttime (30m Day/Night Cycle) — Nocturnal beasts & night bosses prowl across the map'
          : 'Daytime (30m Day/Night Cycle) — Diurnal monsters roam safely in sunlight'
      }
      className={`relative inline-flex flex-col w-fit max-w-[calc(100vw-88px)] rpg-frame-stone rounded-[3px] pointer-events-auto cursor-help ${
        compact ? 'px-2.5 py-1.5' : 'px-3 py-1.5'
      }`}
    >
      {/* 4 corner bevelled iron rivets */}
      <span aria-hidden="true" className="pointer-events-none absolute top-[2px] left-[2px] w-[4px] h-[4px] bg-[#CBD5E1] border border-[#090B10]" />
      <span aria-hidden="true" className="pointer-events-none absolute top-[2px] right-[2px] w-[4px] h-[4px] bg-[#CBD5E1] border border-[#090B10]" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-[2px] left-[2px] w-[4px] h-[4px] bg-[#94A3B8] border border-[#090B10]" />
      <span aria-hidden="true" className="pointer-events-none absolute bottom-[2px] right-[2px] w-[4px] h-[4px] bg-[#94A3B8] border border-[#090B10]" />

      {locationLabel && (
        <div className="flex items-center gap-1.5 min-w-0 pr-1">
          <span
            className={`font-display font-bold tracking-tight text-[#F8FAFC] leading-tight truncate drop-shadow-[0_1px_0_#090B10] ${
              compact ? 'text-[11px]' : 'text-[12px]'
            }`}
          >
            {locationLabel}
          </span>
        </div>
      )}

      <div
        className={`flex items-center font-mono tabular-nums whitespace-nowrap leading-tight ${
          locationLabel ? 'mt-0.5' : ''
        } ${compact ? 'gap-1.5 text-[10px]' : 'gap-1.5 text-[11px]'} ${
          isNight ? 'text-[#C7D2FE]' : 'text-[#FDE68A]'
        }`}
      >
        {isNight ? (
          <PixelMoonIcon className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
        ) : (
          <PixelSunIcon className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
        )}
        <span className="font-bold tracking-wide">{isNight ? 'Night' : 'Day'}</span>
        {typeof dayNightRemainingSec === 'number' && (
          <span className="text-[#CBD5E1]">· {formatBuffCountdown(dayNightRemainingSec)}</span>
        )}
      </div>

      {onOpenSoulReliquary && hero && (
        <button
          type="button"
          onClick={onOpenSoulReliquary}
          title={`Open The Pale Lantern (${soulsHarvested}/15 Souls${beelzebubReaped ? ' + Final Harvest' : ''})`}
          aria-label={`Open The Pale Lantern: ${soulsHarvested} of 15 souls sealed`}
          className="mt-1 pt-1 border-t border-white/10 flex items-center justify-between gap-2 text-left hover:brightness-125 cursor-pointer"
        >
          <span className="text-[9px] font-mono uppercase tracking-wider text-teal-200 font-semibold">
            Pale Lantern
          </span>
          <span className="flex items-center gap-[2px]" aria-hidden="true">
            {Array.from({ length: 15 }, (_, idx) => (
              <span
                key={idx}
                className={`w-[3px] h-[6px] rounded-[1px] ${
                  idx < soulsHarvested
                    ? beelzebubReaped
                      ? 'bg-amber-300'
                      : 'bg-teal-300'
                    : 'bg-white/15'
                }`}
              />
            ))}
          </span>
          <span className="text-[9px] font-mono tabular-nums text-amber-200">
            {soulsHarvested}/15
          </span>
        </button>
      )}

      {horsemanTrack && onOpenHorsemanTracker && (
        <button
          type="button"
          onClick={onOpenHorsemanTracker}
          title={`4th Horseman (Death): ${horsemanTrack.questTitle} — Locate inside ${horsemanTrack.townName} (${horsemanTrack.regionName})`}
          aria-label={`Locate 4th Horseman in ${horsemanTrack.townName}`}
          className="mt-0.5 pt-1 border-t border-white/10 flex items-center justify-between gap-2 text-left hover:brightness-125 cursor-pointer"
        >
          <span className="text-[9px] font-mono uppercase tracking-wider text-amber-300 font-semibold truncate">
            4th Horseman
          </span>
          <span className="text-[9px] font-mono text-[#FDE68A] truncate max-w-[120px]">
            {horsemanTrack.townName}
          </span>
        </button>
      )}
    </section>
  );
}

export function CompactBuffsPill({
  hero,
  popoverDirection = 'down',
}: {
  hero: HeroBuildState;
  popoverDirection?: 'down' | 'up';
}) {
  const [expanded, setExpanded] = useState(false);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const viewInfo = computeHeroViewDistanceBreakdown(hero);
  const wayfarerSec = getActiveShrineRemainingSec(hero.activeShrineBuffs, 'wayfarer');
  const ancientsSec = getActiveShrineRemainingSec(hero.activeShrineBuffs, 'ancients');
  const aegisSec = getActiveShrineRemainingSec(hero.activeShrineBuffs, 'astral_aegis');
  const nowMs = Date.now();
  const activeBoosts = hero.premiumStore?.activeBoosts;
  const xpBoostSec = activeBoosts?.xpExpiresAtMs
    ? Math.max(0, Math.floor((activeBoosts.xpExpiresAtMs - nowMs) / 1000))
    : 0;
  const itemDropBoostSec = activeBoosts?.dropExpiresAtMs
    ? Math.max(0, Math.floor((activeBoosts.dropExpiresAtMs - nowMs) / 1000))
    : 0;
  const soulDropBoostSec = activeBoosts?.soulExpiresAtMs
    ? Math.max(0, Math.floor((activeBoosts.soulExpiresAtMs - nowMs) / 1000))
    : 0;

  const activeItems: Array<{
    key: string;
    label: string;
    shortTag: string;
    detail: string;
    secs?: number;
    accentHex: string;
    accentClass: string;
    icon: 'firepike' | 'torch' | 'potion' | 'wayfarer' | 'ancients' | 'aegis' | 'xp' | 'drop' | 'soul';
  }> = [];

  if (viewInfo.gearPct > 0) {
    activeItems.push({
      key: 'firepike',
      label: `Firepike +${viewInfo.gearPct}% View`,
      shortTag: 'VIEW',
      detail: 'Passive Fog & Proximity Sight Radius from equipped Firepike.',
      accentHex: '#FBBF24',
      accentClass: 'text-amber-200',
      icon: 'firepike',
    });
  }
  if (viewInfo.torchSecs > 0) {
    activeItems.push({
      key: 'torch',
      label: 'Torch +3% View',
      shortTag: 'TORCH',
      detail: 'Illuminates overworld fog and reveals nearby encounters (+3% View).',
      secs: viewInfo.torchSecs,
      accentHex: '#F97316',
      accentClass: 'text-orange-200',
      icon: 'torch',
    });
  }
  if (viewInfo.viewPotionSecs > 0) {
    activeItems.push({
      key: 'view_potion',
      label: 'View Tonic +20%',
      shortTag: 'TONIC',
      detail: 'Expands overworld fog and proximity radius by +20%.',
      secs: viewInfo.viewPotionSecs,
      accentHex: '#38BDF8',
      accentClass: 'text-cyan-200',
      icon: 'potion',
    });
  }
  if (wayfarerSec > 0) {
    activeItems.push({
      key: 'wayfarer',
      label: 'Wayfarer Shrine',
      shortTag: 'WAY',
      detail: '+20% View Distance & +15% Overworld Move Speed.',
      secs: wayfarerSec,
      accentHex: '#38BDF8',
      accentClass: 'text-sky-200',
      icon: 'wayfarer',
    });
  }
  if (ancientsSec > 0) {
    activeItems.push({
      key: 'ancients',
      label: 'Ancients Shrine',
      shortTag: 'ANC',
      detail: '+25% XP & Gold Gain from all battles.',
      secs: ancientsSec,
      accentHex: '#FBBF24',
      accentClass: 'text-amber-200',
      icon: 'ancients',
    });
  }
  if (aegisSec > 0) {
    activeItems.push({
      key: 'aegis',
      label: 'Astral Aegis',
      shortTag: 'AEGIS',
      detail: '+25% Max Ward & +15% Dodge/Crit in combat.',
      secs: aegisSec,
      accentHex: '#C084FC',
      accentClass: 'text-purple-200',
      icon: 'aegis',
    });
  }
  if (xpBoostSec > 0) {
    activeItems.push({
      key: 'xp_boost',
      label: 'XP Boost (+100%)',
      shortTag: '2×XP',
      detail: 'Doubles XP earned from combat encounters while active.',
      secs: xpBoostSec,
      accentHex: '#22C55E',
      accentClass: 'text-emerald-200',
      icon: 'xp',
    });
  }
  if (itemDropBoostSec > 0) {
    activeItems.push({
      key: 'drop_boost',
      label: 'Item Drop Boost',
      shortTag: 'LOOT',
      detail: 'Increases equipment and mythological artifact drop rates.',
      secs: itemDropBoostSec,
      accentHex: '#F59E0B',
      accentClass: 'text-amber-200',
      icon: 'drop',
    });
  }
  if (soulDropBoostSec > 0) {
    activeItems.push({
      key: 'soul_boost',
      label: 'Soul Drop Boost',
      shortTag: 'SOUL',
      detail: 'Boosts Soul drop rate from defeated foes and bosses.',
      secs: soulDropBoostSec,
      accentHex: '#38BDF8',
      accentClass: 'text-sky-200',
      icon: 'soul',
    });
  }

  // Midwinter Event Boss / Raid 30m safety cooldown timers & Frost-Fox Pup utility passive
  const mwProg = getHeroSeasonalProgress(hero, 'midwinter');
  const mwBossCdSec = Math.ceil(
    getSafeCooldownRemainingMs(mwProg.lastBossSummonAt, SEASONAL_BOSS_COOLDOWN_MS, nowMs) / 1000
  );
  const mwRaidCdSec = Math.ceil(
    getSafeCooldownRemainingMs(mwProg.lastRaidSummonAt, SEASONAL_RAID_COOLDOWN_MS, nowMs) / 1000
  );
  if (mwBossCdSec > 0) {
    activeItems.push({
      key: 'midwinter_boss_cd',
      label: 'Ymir-Vane Lockout',
      shortTag: 'YMIR',
      detail: '30-minute Event Boss safety cooldown for Ymir-Vane, the Glacial Regent.',
      secs: mwBossCdSec,
      accentHex: '#38BDF8',
      accentClass: 'text-cyan-200',
      icon: 'aegis',
    });
  }
  if (mwRaidCdSec > 0) {
    activeItems.push({
      key: 'midwinter_raid_cd',
      label: 'Midwinter Raid CD',
      shortTag: 'RAID',
      detail: '30-minute Event Raid safety cooldown.',
      secs: mwRaidCdSec,
      accentHex: '#F5B942',
      accentClass: 'text-amber-200',
      icon: 'aegis',
    });
  }
  if (hero.equippedPetId === 'pet_midwinter_frost_fox_pup') {
    activeItems.push({
      key: 'frost_fox_utility',
      label: 'Frost-Fox Pup (+10% Loot)',
      shortTag: 'FOX',
      detail: 'Midwinter companion passive: +10% Frost Shards & overworld treasure find.',
      accentHex: '#67E8F9',
      accentClass: 'text-cyan-200',
      icon: 'drop',
    });
  }

  if (activeItems.length === 0) return null;

  const timedItems = activeItems.filter((i) => typeof i.secs === 'number' && (i.secs ?? 0) > 0);
  const soonestSec =
    timedItems.length > 0 ? Math.min(...timedItems.map((i) => i.secs ?? 0)) : null;

  const summaryText =
    activeItems.length === 1 && viewInfo.totalPct > 0
      ? `+${viewInfo.totalPct}% View`
      : viewInfo.totalPct > 0
        ? `${activeItems.length} Buffs · +${viewInfo.totalPct}% View`
        : `${activeItems.length} Buff${activeItems.length > 1 ? 's' : ''}`;

  const renderHudIcon = (icon: (typeof activeItems)[number]['icon']) => {
    if (icon === 'firepike') return <PixelSprite sprite="item_weapon_firepike" size={14} className="shrink-0" />;
    if (icon === 'torch') return <PixelSprite sprite="item_torch" size={14} className="shrink-0" />;
    if (icon === 'potion') return <PixelSprite sprite="item_view_potion" size={14} className="shrink-0" />;
    if (icon === 'wayfarer') return <PixelShrineWayfarerIcon className="w-3.5 h-3.5 shrink-0" />;
    if (icon === 'ancients') return <PixelShrineAncientsIcon className="w-3.5 h-3.5 shrink-0" />;
    if (icon === 'aegis') return <PixelShrineAegisIcon className="w-3.5 h-3.5 shrink-0" />;
    return <PixelBuffAuraIcon className="w-3.5 h-3.5 shrink-0" />;
  };

  return (
    <div className="relative pointer-events-auto flex flex-wrap items-center gap-1">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        title="Active exploration, shrine, and boost buffs (tap/click for details)"
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] rpg-btn-stone text-[10px] font-mono text-cyan-200 transition-colors cursor-pointer"
      >
        <PixelBuffAuraIcon className="w-3.5 h-3.5 shrink-0" />
        <span className="font-bold whitespace-nowrap">{summaryText}</span>
        {soonestSec !== null && (
          <span className="text-[#CBD5E1] tabular-nums whitespace-nowrap">
            {formatBuffCountdown(soonestSec)}
          </span>
        )}
        <ChevronDown
          className={`w-3 h-3 text-cyan-300/80 transition-transform shrink-0 ${
            expanded ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Inline quick-scan micro badges with hover/tap tooltips */}
      <div className="hidden sm:flex items-center gap-1">
        {activeItems.slice(0, 4).map((item) => {
          const isOpen = activeKey === item.key;
          return (
            <div key={item.key} className="relative">
              <button
                type="button"
                onMouseEnter={() => setActiveKey(item.key)}
                onMouseLeave={() => setActiveKey((k) => (k === item.key ? null : k))}
                onClick={() => setActiveKey((k) => (k === item.key ? null : item.key))}
                style={{
                  borderColor: `${item.accentHex}88`,
                  backgroundColor: 'rgba(11, 15, 26, 0.9)',
                }}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[4px] border text-[9px] font-mono font-bold text-[#E2E8F0] cursor-pointer hover:brightness-110"
              >
                {renderHudIcon(item.icon)}
                <span style={{ color: item.accentHex }}>{item.shortTag}</span>
                {typeof item.secs === 'number' && (
                  <span className="text-[#CBD5E1] tabular-nums">{formatBuffCountdown(item.secs)}</span>
                )}
              </button>
              {isOpen && (
                <div
                  role="tooltip"
                  style={{ borderColor: `${item.accentHex}99` }}
                  className="absolute left-0 top-full mt-1.5 z-40 w-[220px] rounded-[6px] bg-[#0B0F1A]/97 border p-2 shadow-2xl text-left animate-overlay-pop"
                >
                  <div className="flex items-center justify-between gap-1.5 pb-1 border-b border-white/10">
                    <span className={`text-[10.5px] font-bold ${item.accentClass}`}>{item.label}</span>
                    {typeof item.secs === 'number' ? (
                      <span className="text-[9px] font-mono text-[#CBD5E1] tabular-nums">
                        {formatBuffCountdown(item.secs)}
                      </span>
                    ) : (
                      <span className="text-[9px] font-mono text-[#94A3B8]">Passive</span>
                    )}
                  </div>
                  <p className="mt-1 text-[10px] leading-snug text-[#CBD5E1]">{item.detail}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {expanded && (
        <div
          className={`absolute left-0 ${
            popoverDirection === 'up' ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          } z-50 min-w-[245px] max-w-[295px] rpg-frame-bronze rounded-[6px] p-2.5 space-y-1.5 shadow-2xl`}
        >
          <p className="text-[9px] font-mono uppercase tracking-wider text-[#D4A24C] border-b border-white/10 pb-1">
            Active HUD Modifiers
          </p>
          {activeItems.map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-2 text-[10.5px] font-mono"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                {renderHudIcon(item.icon)}
                <div className="min-w-0">
                  <p className={`font-bold leading-tight truncate ${item.accentClass}`}>
                    {item.label}
                  </p>
                  <p className="text-[9px] text-[#94A3B8] leading-tight break-words">
                    {item.detail}
                  </p>
                </div>
              </div>
              {typeof item.secs === 'number' ? (
                <span className="px-1 py-0.5 rounded bg-black/45 text-[#CBD5E1] text-[9px] tabular-nums shrink-0">
                  {formatBuffCountdown(item.secs)}
                </span>
              ) : (
                <span className="px-1 py-0.5 rounded bg-black/45 text-[#94A3B8] text-[9px] shrink-0">
                  ∞
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
