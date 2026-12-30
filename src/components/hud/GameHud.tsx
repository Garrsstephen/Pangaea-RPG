import { BiomeDefinition } from '../../data/worldData';
import type { LocalForgeEndgameSave, StygianRiftState } from '../../data/forgeEndgameData';
import { WeatherDefinition, rollWeatherForBiome } from '../../data/combatData';
import { Direction4 } from '../../data/artSpecData';
import { HeroBuildState, RoamingEntity } from '../../types/game';
import { useResolvedUiLayout } from '../../utils/uiLayoutSettings';
import { PixelChronicleLogIcon } from '../PixelUiIcons';
import { MovementPad } from './MovementPad';
import { PlayerDock } from './PlayerDock';
import { TopActionsBar } from './TopActionsBar';
import { TopVitalsPanel } from './TopVitalsPanel';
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
  showCollisionOverlay: boolean;
  muted: boolean;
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
  onOpenHorsemanConversation?: () => void;
  onOpenVanHelsingConversation?: () => void;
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
  onOpenSoulReliquary?: () => void;
  onOpenEncyclopaedia?: () => void;
  multiplayerHudSlot?: React.ReactNode;
  gauntletFloorHud?: {
    floor: number;
    blueprintName: string;
    modifierLabel: string;
    modifierAccentHex: string;
    stairsUnlocked: boolean;
    remainingFoes: number;
    guardianName: string;
    isApexBossFloor: boolean;
    onExitSpire: () => void;
  } | null;
  themedZoneHud?: {
    zoneId: string;
    actTitle: string;
    zoneName: string;
    subtitle: string;
    tierBadge: string;
    accentHex: string;
    remainingFoes: number;
    bossAlive: boolean;
    championAlive: boolean;
    isPeaceful: boolean;
    onOpenWaypoints: () => void;
    onReturnToTownHub: () => void;
    onResetZoneInstance: () => void;
  } | null;
  isMovementDisabled?: boolean;
}

export function GameHud({
  currentBiome,
  timeOfDay = 'day',
  dayNightRemainingSec,
  activeWeather: propWeather,
  weatherCycleSecLeft,
  entities,
  exploredPct,
  hero,
  heroDir,
  onOpenLogOverlay,
  liveFeedCount,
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
  onOpenTrackedQuest,
  onClaimTrackedQuest,
  onStep,
  onHoldDirection,
  onOpenPlayerTab,
  forgeEndgame,
  onHoldItemsRefill,
  activeTownName,
  themedZoneHud,
  onOpenSoulReliquary,
  isMovementDisabled = false,
}: GameHudProps) {
  const uiLayout = useResolvedUiLayout();
  const hudScale = Math.max(0.75, Math.min(1.25, hero.hudScale ?? 1.0));
  const useCompactChrome = uiLayout.compactHud || uiLayout.isMobile;

  const activeWeather = propWeather ?? rollWeatherForBiome(currentBiome.id);
  const locationLabel = themedZoneHud?.zoneName ?? activeTownName ?? currentBiome.name;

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
      {/* TOP BAR: Minimalist HUD — Day/Night (Top-Left) & Weather (Top-Right) */}
      <header className="relative flex items-start justify-between gap-2 w-full min-w-0">
        <div className="flex flex-col items-start gap-2 min-w-0">
          <TopVitalsPanel
            locationLabel={locationLabel}
            timeOfDay={timeOfDay}
            dayNightRemainingSec={dayNightRemainingSec}
            hero={hero}
            onOpenSoulReliquary={onOpenSoulReliquary}
          />
          {onOpenTrackedQuest && (
            <TrackedQuestHudWidget
              hero={hero}
              compact={useCompactChrome}
              onOpenTrackedQuest={onOpenTrackedQuest}
              onClaimTrackedQuest={onClaimTrackedQuest}
              onUnpinQuest={() => {
                if (hero.trackedQuestId) {
                  onToggleTrackQuest?.(hero.trackedQuestId);
                }
              }}
            />
          )}
        </div>

        <TopActionsBar
          hero={hero}
          currentBiome={currentBiome}
          exploredPct={exploredPct}
          activeWeather={activeWeather}
          weatherCycleSecLeft={weatherCycleSecLeft}
          entities={entities}
          isQuestLogOpen={isQuestLogOpen}
          focusedQuestId={focusedQuestId}
          onCloseQuestLog={onCloseQuestLog}
          onCompleteOnboarding={onCompleteOnboarding}
          onOpenTaweretMechanics={onOpenTaweretMechanics}
          onOpenZoneQuest={onOpenZoneQuest}
          onOpenBuildGuide={onOpenBuildGuide}
          onOpenHorsemanConversation={onOpenHorsemanConversation}
          onOpenVanHelsingConversation={onOpenVanHelsingConversation}
          onToggleTrackQuest={onToggleTrackQuest}
          onOpenAtlas={() => onOpenPlayerTab('atlas')}
        />
      </header>

      {/* MIDDLE ROW */}
      <div className="flex flex-col items-end justify-center my-auto w-full gap-2 min-h-0" />

      {/* BOTTOM BAR: Left Thumbstick + Center Player Dock + Right Chronicle Log */}
      <footer className="flex items-end justify-between gap-1.5 sm:gap-4 w-full min-w-0">
        <div className="shrink-0">
          <MovementPad onStep={onStep} onHoldDirection={onHoldDirection} disabled={isMovementDisabled} />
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
            className="pointer-events-auto w-10 h-10 sm:w-12 sm:h-12 rounded-[3px] rpg-frame-stone hover:outline-[#D4A24C]/80 flex items-center justify-center transition-transform hover:scale-105 active:scale-95 cursor-pointer"
          >
            <PixelChronicleLogIcon className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>
      </footer>
    </div>
  );
}
