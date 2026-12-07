import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { getActiveShrineRemainingSec } from '../../data/explorationGauntletData';
import { BiomeDefinition, getBiomeThreatInfo } from '../../data/worldData';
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
  currentBiome: BiomeDefinition;
  subLocationLabel?: string;
  timeOfDay?: 'day' | 'night';
  dayNightRemainingSec?: number;
  heroPos: { x: number; y: number };
  exploredPct: number;
  hero: HeroBuildState;
}

export function formatBuffCountdown(totalSec: number): string {
  const clamped = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function TopVitalsPanel({
  currentBiome,
  subLocationLabel,
  timeOfDay = 'day',
  dayNightRemainingSec,
  hero,
}: TopVitalsPanelProps) {
  const uiLayout = useResolvedUiLayout();
  const compact = uiLayout.compactHud || uiLayout.isMobile;
  const threatInfo = getBiomeThreatInfo(currentBiome, hero.tier);
  const isNight = timeOfDay === 'night';
  const isSafeZone = Boolean(subLocationLabel?.startsWith('Safe Zone'));

  return (
    <section
      aria-label="Hero Vitals and Region"
      className={`inline-flex flex-wrap w-fit max-w-full items-center rpg-frame-stone rounded-[6px] pointer-events-auto ${
        compact ? 'gap-1 px-2 py-1' : 'gap-1.5 px-2.5 py-1.5'
      }`}
    >
      <p
        className={`font-display font-bold text-[#F6E2B3] tracking-wide leading-tight break-words min-w-0 drop-shadow-[0_1px_1px_rgba(0,0,0,0.95)] ${
          compact ? 'text-[11px]' : 'text-xs sm:text-sm'
        }`}
      >
        {currentBiome.countryLabel}
      </p>
      {subLocationLabel && (
        <span
          className={`rpg-chip-stone font-mono shrink-0 whitespace-nowrap ${
            compact ? 'text-[8.5px] px-1 py-0.5' : 'text-[9.5px] px-1.5 py-0.5'
          } ${
            isSafeZone
              ? 'border-emerald-400/75 text-emerald-200 font-bold'
              : 'border-teal-400/60 text-teal-200'
          }`}
        >
          {subLocationLabel}
        </span>
      )}
      {!compact && (
        <span
          title={`Biome Threat: ${threatInfo.label} — ${threatInfo.description}`}
          className={`rpg-chip-stone text-[9.5px] font-mono px-1.5 py-0.5 ${threatInfo.badgeClass} shrink-0 whitespace-nowrap cursor-help`}
        >
          {threatInfo.label}
        </span>
      )}
      <span
        title={
          isNight
            ? 'Nighttime (30m Day/Night Cycle) — Nocturnal beasts & night bosses prowl across the map'
            : 'Daytime (30m Day/Night Cycle) — Diurnal monsters roam safely in sunlight'
        }
        className={`rpg-chip-stone inline-flex items-center gap-1 font-mono shrink-0 whitespace-nowrap tabular-nums cursor-help ${
          compact ? 'text-[8.5px] px-1 py-0.5' : 'text-[9.5px] px-1.5 py-0.5'
        } ${isNight ? 'text-indigo-200' : 'text-amber-200'}`}
      >
        {isNight ? (
          <PixelMoonIcon className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
        ) : (
          <PixelSunIcon className={compact ? 'w-3 h-3 shrink-0' : 'w-3.5 h-3.5 shrink-0'} />
        )}
        <span>{isNight ? 'Night' : 'Day'}</span>
        {!compact && typeof dayNightRemainingSec === 'number' && (
          <span className="opacity-85">· {formatBuffCountdown(dayNightRemainingSec)}</span>
        )}
      </span>
    </section>
  );
}

export function CompactBuffsPill({ hero }: { hero: HeroBuildState }) {
  const [expanded, setExpanded] = useState(false);
  const viewInfo = computeHeroViewDistanceBreakdown(hero);
  const wayfarerSec = getActiveShrineRemainingSec(hero.activeShrineBuffs, 'wayfarer');
  const ancientsSec = getActiveShrineRemainingSec(hero.activeShrineBuffs, 'ancients');
  const aegisSec = getActiveShrineRemainingSec(hero.activeShrineBuffs, 'astral_aegis');

  const activeItems: Array<{
    key: string;
    label: string;
    detail: string;
    secs?: number;
    accentClass: string;
    icon: 'firepike' | 'torch' | 'potion' | 'wayfarer' | 'ancients' | 'aegis';
  }> = [];

  if (viewInfo.gearPct > 0) {
    activeItems.push({
      key: 'firepike',
      label: `Firepike +${viewInfo.gearPct}% View`,
      detail: 'Passive Fog & Proximity Radius',
      accentClass: 'text-amber-200',
      icon: 'firepike',
    });
  }
  if (viewInfo.torchSecs > 0) {
    activeItems.push({
      key: 'torch',
      label: 'Torch +3% View',
      detail: 'Overworld Fog Radius',
      secs: viewInfo.torchSecs,
      accentClass: 'text-orange-200',
      icon: 'torch',
    });
  }
  if (viewInfo.viewPotionSecs > 0) {
    activeItems.push({
      key: 'view_potion',
      label: 'View Tonic +20%',
      detail: 'Fog & Proximity Radius',
      secs: viewInfo.viewPotionSecs,
      accentClass: 'text-cyan-200',
      icon: 'potion',
    });
  }
  if (wayfarerSec > 0) {
    activeItems.push({
      key: 'wayfarer',
      label: 'Wayfarer Shrine',
      detail: '+20% View & +15% Move Speed',
      secs: wayfarerSec,
      accentClass: 'text-sky-200',
      icon: 'wayfarer',
    });
  }
  if (ancientsSec > 0) {
    activeItems.push({
      key: 'ancients',
      label: 'Ancients Shrine',
      detail: '+25% XP & Gold Gain',
      secs: ancientsSec,
      accentClass: 'text-amber-200',
      icon: 'ancients',
    });
  }
  if (aegisSec > 0) {
    activeItems.push({
      key: 'aegis',
      label: 'Astral Aegis',
      detail: '+25% Max Ward & +15% Dodge/Crit',
      secs: aegisSec,
      accentClass: 'text-purple-200',
      icon: 'aegis',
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

  return (
    <div className="relative pointer-events-auto">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        title="Active exploration & shrine buffs (click for details)"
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

      {expanded && (
        <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[235px] max-w-[285px] rpg-frame-bronze rounded-[6px] p-2.5 space-y-1.5 shadow-2xl">
          <p className="text-[9px] font-mono uppercase tracking-wider text-[#D4A24C] border-b border-white/10 pb-1">
            Active Modifiers
          </p>
          {activeItems.map((item) => (
            <div
              key={item.key}
              className="flex items-center justify-between gap-2 text-[10.5px] font-mono"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                {item.icon === 'firepike' && (
                  <PixelSprite sprite="item_weapon_firepike" size={14} className="shrink-0" />
                )}
                {item.icon === 'torch' && (
                  <PixelSprite sprite="item_torch" size={14} className="shrink-0" />
                )}
                {item.icon === 'potion' && (
                  <PixelSprite sprite="item_view_potion" size={14} className="shrink-0" />
                )}
                {item.icon === 'wayfarer' && (
                  <PixelShrineWayfarerIcon className="w-3.5 h-3.5 shrink-0" />
                )}
                {item.icon === 'ancients' && (
                  <PixelShrineAncientsIcon className="w-3.5 h-3.5 shrink-0" />
                )}
                {item.icon === 'aegis' && (
                  <PixelShrineAegisIcon className="w-3.5 h-3.5 shrink-0" />
                )}
                <div className="min-w-0">
                  <p className={`font-bold leading-tight truncate ${item.accentClass}`}>
                    {item.label}
                  </p>
                  <p className="text-[9px] text-[#94A3B8] leading-tight truncate">
                    {item.detail}
                  </p>
                </div>
              </div>
              {typeof item.secs === 'number' && (
                <span className="text-[#CBD5E1] tabular-nums shrink-0">
                  {formatBuffCountdown(item.secs)}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
