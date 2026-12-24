import { useEffect, useState } from 'react';
import { X } from '@/src/components/LucideIcons';
import { WeatherDefinition } from '../../data/combatData';
import { ELEMENT_VISUALS } from '../../utils/elementVisuals';
import { ElementType } from '../../data/classData';
import { BiomeDefinition, BIOMES, WorldPort } from '../../data/worldData';
import { WORLD_EVENT_CURRENCY_NAME } from '../../data/worldEventData';
import { HeroBuildState, RoamingEntity } from '../../types/game';
import {
  PixelAtlasMapIcon,
  PixelBuffAuraIcon,
  PixelElementIcon,
  PixelGalleonShipIcon,
  PixelPortAnchorIcon,
  PixelShrineWayfarerIcon,
  PixelTimerHourglassIcon,
  PixelWeatherIcon,
} from '../PixelUiIcons';
import { QuestLogPopover } from './QuestLogPopover';
import { WeatherRadialOrb } from './WeatherRadialOrb';

interface TopActionsBarProps {
  hero: HeroBuildState;
  currentBiome: BiomeDefinition;
  exploredPct: number;
  currentPort: WorldPort | undefined;
  activeWeather: WeatherDefinition;
  weatherCycleSecLeft?: number;
  entities?: RoamingEntity[];
  isQuestLogOpen: boolean;
  focusedQuestId: string | null;
  onCloseQuestLog: () => void;
  onCompleteOnboarding?: () => void;
  onOpenTaweretMechanics?: () => void;
  onOpenZoneQuest?: (questId: string) => void;
  onOpenBuildGuide?: (tab: 'forge_helper' | 'guild_master') => void;
  onOpenHorsemanConversation?: () => void;
  onOpenVanHelsingConversation?: () => void;
  onToggleTrackQuest?: (questId: string) => void;
  onOpenAtlas: () => void;
  onPortAction: () => void;
}

export function TopActionsBar({
  hero,
  currentBiome,
  exploredPct,
  currentPort,
  activeWeather,
  weatherCycleSecLeft,
  entities = [],
  isQuestLogOpen,
  focusedQuestId,
  onCloseQuestLog,
  onCompleteOnboarding,
  onOpenTaweretMechanics,
  onOpenZoneQuest,
  onOpenBuildGuide,
  onOpenHorsemanConversation,
  onOpenVanHelsingConversation,
  onToggleTrackQuest,
  onOpenAtlas,
  onPortAction,
}: TopActionsBarProps) {
  const [isWeatherPopoutOpen, setIsWeatherPopoutOpen] = useState(false);

  // Auto-collapse weather popover when Quest Log opens (e.g. from clicking an NPC or menu)
  useEffect(() => {
    if (isQuestLogOpen) {
      setIsWeatherPopoutOpen(false);
    }
  }, [isQuestLogOpen]);

  const handleToggleWeatherPopout = () => {
    const next = !isWeatherPopoutOpen;
    setIsWeatherPopoutOpen(next);
    if (next) {
      onCloseQuestLog();
    }
  };

  const weatherElementEntries = (
    Object.entries(activeWeather.elementMultipliers) as [ElementType, number][]
  ).filter(([, mult]) => Math.abs(mult - 1) > 0.001);

  const activeWorldEvents = entities.filter((e) => !e.defeated && e.isWorldEvent);

  return (
    <nav
      aria-label="Active Weather Indicator"
      className="pointer-events-none relative shrink-0"
    >
      {/* Top-Right Weather Orb Only */}
      <div className="relative w-[58px] h-[64px]">
        <WeatherRadialOrb
          weather={activeWeather}
          isRadialOpen={isWeatherPopoutOpen}
          onClick={handleToggleWeatherPopout}
        />
      </div>

      {/* Weather Impact & World Atlas Pop-Out (Anchored under Weather Orb on tap) */}
      {isWeatherPopoutOpen && !isQuestLogOpen && (
        <div
          role="dialog"
          aria-label="Regional Weather Effects and World Atlas"
          className="pointer-events-auto absolute top-[72px] right-0 z-40 w-[min(348px,calc(100vw-16px))] max-h-[min(64dvh,calc(100dvh-215px))] overflow-y-auto rpg-frame-bronze rounded-xl p-3.5 space-y-3 shadow-2xl"
        >
          {/* Pop-out Header */}
          <div className="flex items-start justify-between gap-2.5 border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                style={{ borderColor: activeWeather.accentHex }}
                className="w-10 h-10 rounded-lg rpg-panel-recessed border-2 flex items-center justify-center shrink-0"
              >
                <PixelWeatherIcon weatherId={activeWeather.id} className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-wider text-[#D4A24C] leading-snug break-words">
                  {currentBiome.countryLabel} · Dynamic Climate
                  {typeof weatherCycleSecLeft === 'number' ? ` (${weatherCycleSecLeft}s)` : ''}
                </p>
                <h3 className="text-sm font-display font-bold text-[#F6E2B3] leading-snug break-words">
                  {activeWeather.name}
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsWeatherPopoutOpen(false)}
              aria-label="Close Weather & Atlas Menu"
              className="min-h-[36px] min-w-[36px] rounded-lg rpg-btn-stone text-[#C8D0DC] hover:text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Lore / Environmental Summary */}
          <p className="text-xs text-[#CBD5E1] leading-relaxed">
            {activeWeather.description}
          </p>

          {/* Exact Real-Time Combat Modifiers Breakdown */}
          <div className="rpg-panel-recessed rounded-lg p-2.5 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[#D4A24C]">
              <span>Active Combat Modifiers</span>
              <span className="text-[#8892A0]">{activeWeather.shortTag}</span>
            </div>

            <div className="grid grid-cols-1 gap-1.5 text-[11px] font-mono">
              {weatherElementEntries.map(([el, mult]) => {
                const vis = ELEMENT_VISUALS[el];
                const pct = Math.round((mult - 1) * 100);
                const isBuff = pct > 0;
                return (
                  <div
                    key={el}
                    className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-[#0D1119]/90 border border-white/10"
                  >
                    <span className={`font-semibold ${vis.textClass}`}>
                      {vis.label} Damage
                    </span>
                    <span
                      className={`tabular-nums font-bold ${
                        isBuff ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {isBuff ? `+${pct}%` : `${pct}%`}
                    </span>
                  </div>
                );
              })}

              <div className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-[#0D1119]/90 border border-white/10">
                <span className="text-[#CBD5E1] flex items-center gap-1.5">
                  <PixelShrineWayfarerIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>Strike &amp; Skill Accuracy</span>
                </span>
                <span
                  className={`tabular-nums font-bold ${
                    activeWeather.accuracyPenaltyPct > 0 ? 'text-rose-400' : 'text-emerald-400'
                  }`}
                >
                  {activeWeather.accuracyPenaltyPct > 0
                    ? `-${Math.round(activeWeather.accuracyPenaltyPct * 100)}%`
                    : '0% (Clear)'}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-[#0D1119]/90 border border-white/10">
                <span className="text-[#CBD5E1] flex items-center gap-1.5">
                  <PixelTimerHourglassIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>Initiative Speed</span>
                </span>
                <span
                  className={`tabular-nums font-bold ${
                    activeWeather.speedMultiplier < 1 ? 'text-rose-400' : 'text-[#9AA4B2]'
                  }`}
                >
                  {activeWeather.speedMultiplier < 1
                    ? `${Math.round((activeWeather.speedMultiplier - 1) * 100)}% SPD`
                    : '100% Normal'}
                </span>
              </div>

              {activeWeather.dodgeBonusPct > 0 && (
                <div className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-[#0D1119]/90 border border-white/10">
                  <span className="text-[#CBD5E1] flex items-center gap-1.5">
                    <PixelElementIcon element="wind" className="w-3.5 h-3.5 shrink-0" />
                    <span>Evasion / Dodge</span>
                  </span>
                  <span className="tabular-nums font-bold text-emerald-400">
                    +{Math.round(activeWeather.dodgeBonusPct * 100)}%
                  </span>
                </div>
              )}

              {activeWeather.critStormBonusPct > 0 && (
                <div className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-[#0D1119]/90 border border-white/10">
                  <span className="text-[#CBD5E1] flex items-center gap-1.5">
                    <PixelElementIcon element="storm" className="w-3.5 h-3.5 shrink-0" />
                    <span>Storm &amp; Astral Crit</span>
                  </span>
                  <span className="tabular-nums font-bold text-emerald-400">
                    +{activeWeather.critStormBonusPct}%
                  </span>
                </div>
              )}

              {Math.abs(activeWeather.burnDotMultiplier - 1) > 0.001 && (
                <div className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-[#0D1119]/90 border border-white/10">
                  <span className="text-[#CBD5E1] flex items-center gap-1.5">
                    <PixelElementIcon element="fire" className="w-3.5 h-3.5 shrink-0" />
                    <span>Burning DoT Potency</span>
                  </span>
                  <span
                    className={`tabular-nums font-bold ${
                      activeWeather.burnDotMultiplier > 1 ? 'text-amber-300' : 'text-sky-300'
                    }`}
                  >
                    {activeWeather.burnDotMultiplier > 1 ? '+' : ''}
                    {Math.round((activeWeather.burnDotMultiplier - 1) * 100)}%
                  </span>
                </div>
              )}

              {activeWeather.drenchedAmbientChance > 0 && (
                <div className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-[#0D1119]/90 border border-white/10">
                  <span className="text-[#CBD5E1] flex items-center gap-1.5">
                    <PixelElementIcon element="water" className="w-3.5 h-3.5 shrink-0" />
                    <span>Ambient Drench / Turn</span>
                  </span>
                  <span className="tabular-nums font-bold text-sky-300">
                    {Math.round(activeWeather.drenchedAmbientChance * 100)}% Chance
                  </span>
                </div>
              )}
            </div>
          </div>

          {activeWorldEvents.length > 0 && (
            <div className="rpg-panel-recessed rounded-lg p-2.5 space-y-2 border-rose-500/45 bg-[#1B0D14]/85">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-rose-300">
                <span>Active World Events</span>
                <span className="tabular-nums font-bold">{activeWorldEvents.length} Manifested</span>
              </div>
              <div className="space-y-1.5">
                {activeWorldEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="px-2 py-1.5 rounded bg-[#0D1119]/90 border border-rose-400/35 flex items-center justify-between gap-2 text-[11px] font-mono"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-[#FDE68A] leading-snug break-words">{ev.name}</p>
                      <p className="text-[10px] text-[#CBD5E1] leading-snug break-words">
                        {BIOMES[ev.biome]?.countryLabel ?? ev.biome} · ({ev.x}, {ev.y})
                      </p>
                    </div>
                    <span className="text-[10px] font-bold text-rose-300 tabular-nums shrink-0">
                      +{ev.worldEventCurrencyReward ?? 25} {WORLD_EVENT_CURRENCY_NAME}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Integrated World Atlas & Fast Travel Navigation */}
          <div className="rpg-panel-recessed rounded-lg p-2.5 space-y-2 border-[#2FB573]/35">
            <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
              <span className="text-[#2FB573] font-bold flex items-center gap-1.5">
                <PixelBuffAuraIcon className="w-4 h-4 shrink-0" />
                <span>World Atlas &amp; Voyages</span>
              </span>
              <span className="tabular-nums text-[#F6E2B3] font-semibold">
                {exploredPct}% Charted
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setIsWeatherPopoutOpen(false);
                  onOpenAtlas();
                }}
                className="min-h-[44px] px-3 py-2 rounded-lg rpg-btn-bronze text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-transform active:scale-95"
              >
                <PixelAtlasMapIcon className="w-4 h-4 shrink-0" />
                <span>World Atlas</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsWeatherPopoutOpen(false);
                  onPortAction();
                }}
                className="min-h-[44px] px-3 py-2 rounded-lg rpg-btn-stone text-xs font-bold text-[#7DD3FC] flex items-center justify-center gap-1.5 cursor-pointer transition-transform active:scale-95"
              >
                {currentPort ? (
                  <PixelGalleonShipIcon className="w-4 h-4 shrink-0" />
                ) : (
                  <PixelPortAnchorIcon className="w-4 h-4 shrink-0" />
                )}
                <span>{currentPort ? 'Set Sail' : 'Ports'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quest Log Popover when opened from Menu or Quest NPC */}
      {isQuestLogOpen && (
        <div className="absolute top-[72px] right-0 z-30">
          <QuestLogPopover
            hero={hero}
            focusedQuestId={focusedQuestId}
            onClose={onCloseQuestLog}
            onCompleteOnboarding={onCompleteOnboarding}
            onOpenTaweretMechanics={onOpenTaweretMechanics}
            onOpenZoneQuest={onOpenZoneQuest}
            onOpenBuildGuide={onOpenBuildGuide}
            onOpenHorsemanConversation={onOpenHorsemanConversation}
            onOpenVanHelsingConversation={onOpenVanHelsingConversation}
            onToggleTrackQuest={onToggleTrackQuest}
          />
        </div>
      )}
    </nav>
  );
}
