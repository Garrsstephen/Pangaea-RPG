import { useState } from 'react';
import { ChevronDown, SlidersHorizontal, Sparkles, Trophy, Wrench, X } from 'lucide-react';
import { ALL_THRONE_REALM_IDS } from '../../data/realmShrinesData';
import {
  BiomeDefinition,
  BIOMES,
  WORLD_PORTS,
  WorldPort,
  checkMaritimeTierGate,
} from '../../data/worldData';
import type { LocalForgeEndgameSave, StygianRiftState } from '../../data/forgeEndgameData';
import { WeatherDefinition, rollWeatherForBiome } from '../../data/combatData';
import { Direction4 } from '../../data/artSpecData';
import { HeroBuildState, RoamingEntity } from '../../types/game';
import { useResolvedUiLayout } from '../../utils/uiLayoutSettings';
import {
  PixelBossSkullIcon,
  PixelBuffAuraIcon,
  PixelChronicleLogIcon,
  PixelExitGateIcon,
  PixelLockPadlockIcon,
  PixelPortAnchorIcon,
  PixelSoulFlameIcon,
  PixelStygianRiftIcon,
} from '../PixelUiIcons';
import { ActiveEventsWidget } from './ActiveEventsWidget';
import { MovementPad } from './MovementPad';
import { PlayerDock } from './PlayerDock';
import { TopActionsBar } from './TopActionsBar';
import { CompactBuffsPill, TopVitalsPanel } from './TopVitalsPanel';
import { TrackedQuestHudWidget } from './TrackedQuestHudWidget';
import type { TrackedQuestHudSnapshot } from '../../data/questData';
import type { ResolvedSeasonalEvent } from '../../data/seasonalEventsData';
import type { PlayerMenuTab } from '../PlayerScreenModal';

interface GameHudProps {
  currentBiome: BiomeDefinition;
  subLocationLabel?: string;
  timeOfDay?: 'day' | 'night';
  dayNightRemainingSec?: number;
  activeWeather?: WeatherDefinition;
  weatherCycleSecLeft?: number;
  entities?: RoamingEntity[];
  heroPos: { x: number; y: number };
  exploredPct: number;
  hero: HeroBuildState;
  heroDir: Direction4;
  onOpenLogOverlay: (tab?: 'feed' | 'battle') => void;
  liveFeedCount: number;
  currentPort: WorldPort | undefined;
  currentRegionPort: WorldPort;
  showCollisionOverlay: boolean;
  muted: boolean;
  showPortsDirectory: boolean;
  setShowPortsDirectory: React.Dispatch<React.SetStateAction<boolean>>;
  cameraZoom: number;
  isPannedAway: boolean;
  isQuestLogOpen: boolean;
  focusedQuestId: string | null;
  onToggleQuestLog: () => void;
  onCloseQuestLog: () => void;
  onCompleteOnboarding?: () => void;
  onOpenTaweretMechanics?: () => void;
  onOpenZoneQuest?: (questId: string) => void;
  onOpenBuildGuide?: (tab: 'forge_helper' | 'guild_master') => void;
  onToggleTrackQuest?: (questId: string) => void;
  onOpenTrackedQuest?: (snapshot: TrackedQuestHudSnapshot) => void;
  onClaimTrackedQuest?: (snapshot: TrackedQuestHudSnapshot) => void;
  onChangeZoom: (nextZoom: number) => void;
  onReturnToPlayer: () => void;
  onStep: (dx: number, dy: number) => void;
  onHoldDirection?: (dx: number, dy: number) => void;
  onOpenPlayerTab: (tab: PlayerMenuTab) => void;
  onOpenWorldEvents?: () => void;
  primarySeasonalEvent?: ResolvedSeasonalEvent | null;
  claimableSeasonalQuestCount?: number;
  onOpenSeasonalHub?: () => void;
  forgeEndgame?: LocalForgeEndgameSave;
  activeStygianRift?: StygianRiftState | null;
  onOpenDeathsLedger?: () => void;
  onOpenStygianRift?: () => void;
  onOpenPortModal: (port: WorldPort) => void;
  onToggleCollision: () => void;
  onToggleMute: () => void;
  onResetWorld: () => void;
  onHoldItemsRefill: () => void;
  onOpenOptions: () => void;
  onManualSave?: () => void;
  onExitToTitle?: () => void;
  activeTownName?: string | null;
  onExitTown?: () => void;
  onOpenTownWaystone?: () => void;
  devModeActive?: boolean;
  onOpenDevMode?: () => void;
  onOpenLeaderboards?: () => void;
  onOpenRealmShrines?: () => void;
  onOpenEncyclopaedia?: () => void;
  multiplayerHudSlot?: React.ReactNode;
}

export function GameHud({
  currentBiome,
  subLocationLabel,
  timeOfDay = 'day',
  dayNightRemainingSec,
  activeWeather: propWeather,
  weatherCycleSecLeft,
  entities,
  heroPos,
  exploredPct,
  hero,
  heroDir,
  onOpenLogOverlay,
  liveFeedCount,
  currentPort,
  currentRegionPort,
  showCollisionOverlay,
  muted,
  showPortsDirectory,
  setShowPortsDirectory,
  cameraZoom,
  isPannedAway,
  isQuestLogOpen,
  focusedQuestId,
  onToggleQuestLog,
  onCloseQuestLog,
  onCompleteOnboarding,
  onOpenTaweretMechanics,
  onOpenZoneQuest,
  onOpenBuildGuide,
  onToggleTrackQuest,
  onOpenTrackedQuest,
  onClaimTrackedQuest,
  onChangeZoom,
  onReturnToPlayer,
  onStep,
  onHoldDirection,
  onOpenPlayerTab,
  onOpenWorldEvents,
  primarySeasonalEvent = null,
  claimableSeasonalQuestCount = 0,
  onOpenSeasonalHub,
  forgeEndgame,
  activeStygianRift,
  onOpenDeathsLedger,
  onOpenStygianRift,
  onOpenPortModal,
  onToggleCollision,
  onToggleMute,
  onResetWorld,
  onHoldItemsRefill,
  onOpenOptions,
  onManualSave,
  onExitToTitle,
  activeTownName,
  onExitTown,
  onOpenTownWaystone,
  devModeActive = false,
  onOpenDevMode,
  onOpenLeaderboards,
  onOpenRealmShrines,
  onOpenEncyclopaedia,
  multiplayerHudSlot,
}: GameHudProps) {
  const [endgameMenuOpen, setEndgameMenuOpen] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);
  const uiLayout = useResolvedUiLayout();
  const hudScale = Math.max(0.75, Math.min(1.25, hero.hudScale ?? 1.0));
  const useCompactChrome = uiLayout.compactHud || uiLayout.isMobile;

  const activeWeather = propWeather ?? rollWeatherForBiome(currentBiome.id);
  const isTier10EndgameUnlocked = hero.tier >= 10;
  const hasLiveRift = Boolean(
    isTier10EndgameUnlocked && activeStygianRift && !activeStygianRift.completed
  );

  const handlePortAction = () => {
    if (currentPort) {
      onOpenPortModal(currentPort);
    } else {
      setShowPortsDirectory((prev) => !prev);
    }
  };

  return (
    <div
      style={
        hudScale !== 1
          ? {
              transform: `scale(${hudScale})`,
              transformOrigin: 'top left',
              width: `${100 / hudScale}%`,
              height: `${100 / hudScale}%`,
            }
          : undefined
      }
      className={`fixed ${
        hudScale !== 1 ? 'top-0 left-0' : 'inset-0'
      } z-10 pointer-events-none flex flex-col justify-between overflow-hidden safe-area-hud ${
        useCompactChrome ? '' : uiLayout.isTablet ? 'sm:p-3' : 'sm:p-3.5'
      }`}
    >
      {/* TOP BAR: Compact 2-Row Region & Utility Strip + Right Weather Circle & Actions */}
      <header className="relative flex items-start justify-between gap-2 sm:gap-4 w-full min-w-0">
        <div
          className={`flex flex-col items-start min-w-0 ${
            useCompactChrome
              ? 'gap-1 max-w-[calc(100%-160px)]'
              : uiLayout.isTablet
                ? 'gap-1.5 max-w-[calc(100%-166px)] sm:max-w-sm'
                : 'gap-1.5 max-w-[calc(100%-166px)] sm:max-w-md'
          }`}
        >
          <TopVitalsPanel
            currentBiome={currentBiome}
            subLocationLabel={subLocationLabel}
            timeOfDay={timeOfDay}
            dayNightRemainingSec={dayNightRemainingSec}
            heroPos={heroPos}
            exploredPct={exploredPct}
            hero={hero}
          />

          {/* Single slim utility row: collapses secondary chips behind a compact toggle on mobile/compact HUD */}
          <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
            {useCompactChrome && (
              <button
                type="button"
                onClick={() => setMobileToolsOpen((v) => !v)}
                aria-expanded={mobileToolsOpen}
                title="Toggle Events, Buffs, Shrines & Leaderboards"
                className={`pointer-events-auto inline-flex items-center gap-1 min-h-[32px] px-2 py-1 rounded-[5px] rpg-btn-stone border text-[10px] font-mono font-bold transition-colors cursor-pointer ${
                  mobileToolsOpen
                    ? 'border-[#D4A24C] text-[#FDE68A]'
                    : 'border-white/20 text-[#CBD5E1]'
                }`}
              >
                <SlidersHorizontal className="w-3 h-3 shrink-0 text-[#D4A24C]" />
                <span>{mobileToolsOpen ? 'Hide' : 'HUD'}</span>
                <ChevronDown
                  className={`w-3 h-3 transition-transform shrink-0 ${
                    mobileToolsOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>
            )}

            {primarySeasonalEvent && onOpenSeasonalHub && (
              <button
                type="button"
                onClick={onOpenSeasonalHub}
                aria-label={`Open ${primarySeasonalEvent.def.name} Event Hub`}
                title={`${primarySeasonalEvent.def.name} (${primarySeasonalEvent.source === 'remote_config' ? 'Remote Config' : primarySeasonalEvent.source === 'local_preview' ? 'Preview' : 'Calendar'}) — Click to open Event Hub`}
                className={`pointer-events-auto inline-flex items-center gap-1.5 min-h-[32px] px-2.5 py-1 rounded-[5px] border text-[10px] font-mono font-bold transition-colors cursor-pointer shadow-md ${primarySeasonalEvent.def.badgeBgClass} ${primarySeasonalEvent.def.borderClass} ${primarySeasonalEvent.def.badgeTextClass} hover:brightness-115`}
              >
                <span aria-hidden="true" className="text-xs leading-none">
                  {primarySeasonalEvent.def.iconGlyph}
                </span>
                <span>{primarySeasonalEvent.def.shortLabel}</span>
                {claimableSeasonalQuestCount > 0 && (
                  <span className="px-1 py-0 rounded bg-emerald-400 text-[#05130E] text-[9px] font-extrabold leading-tight">
                    +{claimableSeasonalQuestCount}
                  </span>
                )}
              </button>
            )}

            {(!useCompactChrome || mobileToolsOpen) && (
              <>
                <ActiveEventsWidget
                  currentBiome={currentBiome}
                  activeWeather={activeWeather}
                  weatherCycleSecLeft={weatherCycleSecLeft}
                  entities={entities ?? []}
                  heroPos={heroPos}
                  eventMarks={hero.eventCurrency ?? 0}
                  onOpenWorldEvents={
                    onOpenWorldEvents ?? (() => onOpenPlayerTab('bounties'))
                  }
                />

                <CompactBuffsPill hero={hero} />
              </>
            )}

            {activeTownName && onExitTown && (
              <>
                {onOpenTownWaystone && (
                  <button
                    type="button"
                    onClick={onOpenTownWaystone}
                    title={`Open ${activeTownName} Astral Waystone Teleport Network`}
                    className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-[5px] rpg-btn-stone outline-cyan-400/65 text-[10px] font-mono font-bold text-cyan-200 transition-colors cursor-pointer"
                  >
                    <PixelStygianRiftIcon className="w-3.5 h-3.5 shrink-0" />
                    <span>Waystone</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onExitTown}
                  title={
                    activeTownName === 'The Pale Bastion'
                      ? 'Return through the gate back to Iceland'
                      : activeTownName === 'The Astral Spire'
                        ? 'Return through the gate back to Japan'
                        : `Exit ${activeTownName} back to the Overworld`
                  }
                  className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-[5px] rpg-btn-stone outline-teal-400/65 text-[10px] font-mono font-bold text-teal-200 transition-colors cursor-pointer"
                >
                  <PixelExitGateIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {activeTownName === 'The Pale Bastion' || activeTownName === 'The Astral Spire'
                      ? 'Exit Realm'
                      : 'Exit Town'}
                  </span>
                </button>
              </>
            )}

            {devModeActive && onOpenDevMode && (
              <button
                type="button"
                onClick={onOpenDevMode}
                title="Open Developer Playtest Toolkit"
                className="pointer-events-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-[5px] rpg-btn-stone outline-emerald-400/65 text-[10px] font-mono font-bold text-emerald-200 transition-colors cursor-pointer"
              >
                <Wrench className="w-3 h-3 shrink-0 text-[#D4A24C]" />
                <span>DEV</span>
              </button>
            )}

            {(!useCompactChrome || mobileToolsOpen) && isTier10EndgameUnlocked && (onOpenDeathsLedger || hasLiveRift) && (
              <div className="relative pointer-events-auto">
                <button
                  type="button"
                  onClick={() => setEndgameMenuOpen((v) => !v)}
                  aria-expanded={endgameMenuOpen}
                  title="Tier 10 Endgame Ledger & Stygian Soul-Rifts"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[5px] rpg-btn-stone text-[10px] font-mono font-bold transition-colors cursor-pointer ${
                    hasLiveRift
                      ? 'outline-fuchsia-400/80 text-fuchsia-200 animate-pulse motion-reduce:animate-none'
                      : 'outline-purple-400/60 hover:outline-purple-300 text-[#E9D5FF]'
                  }`}
                >
                  <PixelBuffAuraIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {hero.gauntletActiveRun?.active
                      ? `Endgame · F${hero.gauntletActiveRun.floor}`
                      : hasLiveRift
                        ? 'Endgame · Rift'
                        : 'Endgame'}
                  </span>
                  <ChevronDown
                    className={`w-3 h-3 transition-transform shrink-0 ${
                      endgameMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {endgameMenuOpen && (
                  <div className="absolute left-0 top-full mt-1.5 z-30 min-w-[210px] rpg-frame-bronze rounded-[6px] p-1.5 space-y-1 shadow-2xl">
                    {onOpenDeathsLedger && (
                      <button
                        type="button"
                        onClick={() => {
                          setEndgameMenuOpen(false);
                          onOpenDeathsLedger();
                        }}
                        className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-500/20 text-[11px] font-mono font-bold text-slate-200 cursor-pointer text-left"
                      >
                        <span className="inline-flex items-center gap-1.5">
                          <PixelBossSkullIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>Death&apos;s Ledger</span>
                        </span>
                        <span className="text-[10px] text-amber-300 tabular-nums inline-flex items-center gap-1">
                          <PixelSoulFlameIcon className="w-3 h-3 shrink-0" />
                          {forgeEndgame?.reapedSouls ?? 0}
                        </span>
                      </button>
                    )}
                    {onOpenStygianRift && hasLiveRift && activeStygianRift && (
                        <button
                          type="button"
                          onClick={() => {
                            setEndgameMenuOpen(false);
                            onOpenStygianRift();
                          }}
                          className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-fuchsia-950/75 hover:bg-fuchsia-900/80 border border-fuchsia-400/50 text-[11px] font-mono font-bold text-fuchsia-200 cursor-pointer text-left"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <PixelStygianRiftIcon className="w-4 h-4 shrink-0" />
                            <span>Stygian Soul-Rift</span>
                          </span>
                          <span className="text-[10px] tabular-nums">
                            ({activeStygianRift.x},{activeStygianRift.y})
                          </span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

            {(!useCompactChrome || mobileToolsOpen) && onOpenLeaderboards && (
              <button
                type="button"
                onClick={onOpenLeaderboards}
                title="Global Cross-Platform Realm Damage-Push Leaderboards"
                className="pointer-events-auto inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 rounded-[5px] rpg-btn-stone border border-amber-400/55 hover:border-amber-300 text-[10px] font-mono font-bold text-[#FDE68A] transition-colors cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>{uiLayout.isMobile ? 'Ranks' : 'Leaderboards'}</span>
              </button>
            )}

            {(!useCompactChrome || mobileToolsOpen) && onOpenRealmShrines && (() => {
              const claimed = hero.claimedRealmBlessings ?? [];
              const defeated = hero.defeatedStandardRealms ?? [];
              const unclaimedReady = defeated.filter((r) => !claimed.includes(r)).length;
              return (
                <button
                  type="button"
                  onClick={onOpenRealmShrines}
                  title="Realm Shrines & Permanent +5% Stat Blessings Tracker"
                  className={`pointer-events-auto inline-flex items-center gap-1.5 min-h-[34px] px-2.5 py-1 rounded-[5px] rpg-btn-stone border text-[10px] font-mono font-bold transition-colors cursor-pointer ${
                    unclaimedReady > 0
                      ? 'border-amber-300/80 text-amber-100 animate-pulse motion-reduce:animate-none'
                      : 'border-emerald-400/55 hover:border-emerald-300 text-emerald-200'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  <span>
                    Shrines {claimed.length}/{ALL_THRONE_REALM_IDS.length}
                    {unclaimedReady > 0 ? ` (+${unclaimedReady})` : ''}
                  </span>
                </button>
              );
            })()}

            {(!useCompactChrome || mobileToolsOpen) && multiplayerHudSlot}
          </div>

          {onOpenTrackedQuest && onToggleTrackQuest && (
            <TrackedQuestHudWidget
              hero={hero}
              compact={useCompactChrome}
              onOpenTrackedQuest={onOpenTrackedQuest}
              onClaimTrackedQuest={onClaimTrackedQuest}
              onUnpinQuest={() => {
                if (hero.trackedQuestId) onToggleTrackQuest(hero.trackedQuestId);
              }}
            />
          )}
        </div>

        <TopActionsBar
          hero={hero}
          currentBiome={currentBiome}
          exploredPct={exploredPct}
          currentPort={currentPort}
          currentRegionPort={currentRegionPort}
          showCollisionOverlay={showCollisionOverlay}
          muted={muted}
          activeWeather={activeWeather}
          weatherCycleSecLeft={weatherCycleSecLeft}
          entities={entities}
          cameraZoom={cameraZoom}
          isPannedAway={isPannedAway}
          isQuestLogOpen={isQuestLogOpen}
          focusedQuestId={focusedQuestId}
          onToggleQuestLog={onToggleQuestLog}
          onCloseQuestLog={onCloseQuestLog}
          onCompleteOnboarding={onCompleteOnboarding}
          onOpenTaweretMechanics={onOpenTaweretMechanics}
          onOpenZoneQuest={onOpenZoneQuest}
          onOpenBuildGuide={onOpenBuildGuide}
          onToggleTrackQuest={onToggleTrackQuest}
          onChangeZoom={onChangeZoom}
          onReturnToPlayer={onReturnToPlayer}
          onOpenAtlas={() => onOpenPlayerTab('atlas')}
          onOpenEncyclopaedia={onOpenEncyclopaedia ?? (() => onOpenPlayerTab('encyclopaedia'))}
          onPortAction={handlePortAction}
          onToggleCollision={onToggleCollision}
          onToggleMute={onToggleMute}
          onResetWorld={onResetWorld}
          onOpenOptions={onOpenOptions}
          onManualSave={onManualSave}
          onExitToTitle={onExitToTitle}
        />
      </header>

      {/* MIDDLE ROW: Optional Ports Directory Drawer */}
      <div className="flex flex-col items-end justify-center my-auto w-full gap-2 min-h-0">
        {showPortsDirectory && (
          <section
            aria-label="Global Harbor Directory"
            className="pointer-events-auto w-full max-w-[330px] max-h-[min(58dvh,380px)] flex flex-col rpg-frame-bronze rounded-xl p-3 space-y-2.5 shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/10">
              <div className="flex items-center gap-1.5 min-w-0">
                <PixelPortAnchorIcon className="w-4 h-4 shrink-0" />
                <h3 className="text-xs font-display font-bold text-[#F6E2B3] leading-tight">
                  Maritime Harbors
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowPortsDirectory(false)}
                aria-label="Close Ports Directory"
                className="w-7 h-7 rounded rpg-btn-stone flex items-center justify-center text-[#C8D0DC] hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-[11px] font-mono text-[#9AA4B2]">
              Click any coastal port within range to board galleons between realms:
            </p>
            <div className="max-h-56 overflow-y-auto space-y-1.5 pr-1">
              {WORLD_PORTS.map((port) => {
                const isHere = port.biome === currentBiome.id;
                const biomeInfo = BIOMES[port.biome];
                const gate = checkMaritimeTierGate(hero.tier, port.biome);
                return (
                  <div
                    key={port.id}
                    className={`rpg-panel-recessed rounded px-2.5 py-2 flex items-center justify-between gap-2 border ${
                      !gate.allowed
                        ? 'opacity-55 grayscale-[45%] border-white/10'
                        : isHere
                          ? 'border-[#22D3EE]/50'
                          : 'border-white/10'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#F3F4F6] leading-snug flex items-start gap-1.5">
                        {!gate.allowed && <PixelLockPadlockIcon className="w-3.5 h-3.5 shrink-0 mt-0.5" />}
                        <span className="break-words">{port.name}</span>
                      </p>
                      <p className="text-[10px] font-mono text-[#9AA4B2] leading-snug break-words mt-0.5">
                        {port.countryLabel} · {biomeInfo?.tierRange.split('(')[0].trim()}
                        {!gate.allowed ? ` · Helm Locked (Need T${gate.requiredHeroTierToUnlock})` : ''}
                      </p>
                    </div>
                    <span className="text-[10px] font-mono tabular-nums text-[#7DD3FC] shrink-0">
                      ({port.x},{port.y})
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* BOTTOM BAR: Left Collapsible D-Pad + Center Player Dock */}
      <footer className="flex items-end justify-between gap-1.5 sm:gap-4 w-full min-w-0">
        <div className="shrink-0">
          <MovementPad onStep={onStep} onHoldDirection={onHoldDirection} />
        </div>

        <div className="flex-1 flex justify-center min-w-0">
          <PlayerDock
            hero={hero}
            heroDir={heroDir}
            forgeEndgame={forgeEndgame}
            onOpenPlayerTab={onOpenPlayerTab}
            onHoldItemsRefill={onHoldItemsRefill}
          />
        </div>

        <div className="shrink-0">
          <button
            type="button"
            onClick={() => onOpenLogOverlay('feed')}
            aria-label="Open Chronicle Log & Battle History Overlay"
            title={`Open Action Feed & Battle Archive (${liveFeedCount} events)`}
            className="pointer-events-auto w-10 h-10 sm:w-12 sm:h-12 rounded-[6px] rpg-frame-stone hover:outline-[#D4A24C]/80 flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer"
          >
            <PixelChronicleLogIcon className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>
      </footer>
    </div>
  );
}
