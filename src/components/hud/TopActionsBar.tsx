import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Minus,
  Plus,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { regionalMusic } from '../../utils/regionalMusic';
import { soundFx } from '../../utils/soundFx';
import { WeatherDefinition } from '../../data/combatData';
import { ELEMENT_VISUALS } from '../../utils/elementVisuals';
import { ElementType } from '../../data/classData';
import { BiomeDefinition, BIOMES, WorldPort } from '../../data/worldData';
import { WORLD_EVENT_CURRENCY_NAME } from '../../data/worldEventData';
import {
  ZONE_QUEST_NPCS,
  getVanHelsingIndicatorState,
  isZoneQuestReadyToTurnIn,
} from '../../data/questData';
import { HeroBuildState, RoamingEntity } from '../../types/game';
import {
  BASE_OVERWORLD_ZOOM,
  DEFAULT_OVERWORLD_ZOOM,
  MAX_OVERWORLD_ZOOM,
  MIN_OVERWORLD_ZOOM,
} from '../OverworldCanvas';
import {
  PixelAtlasMapIcon,
  PixelBuffAuraIcon,
  PixelCogIcon,
  PixelCrosshairTargetIcon,
  PixelElementIcon,
  PixelEncyclopaediaIcon,
  PixelExitSaveIcon,
  PixelFloppyIcon,
  PixelGalleonShipIcon,
  PixelMagnifierZoomIcon,
  PixelPortAnchorIcon,
  PixelResetCompassIcon,
  PixelScrollQuillIcon,
  PixelShrineWayfarerIcon,
  PixelSoundWaveIcon,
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
  currentRegionPort: WorldPort;
  showCollisionOverlay: boolean;
  muted: boolean;
  activeWeather: WeatherDefinition;
  weatherCycleSecLeft?: number;
  entities?: RoamingEntity[];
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
  onChangeZoom: (nextZoom: number) => void;
  onReturnToPlayer: () => void;
  onOpenAtlas: () => void;
  onOpenEncyclopaedia?: () => void;
  onPortAction: () => void;
  onToggleCollision: () => void;
  onToggleMute: () => void;
  onResetWorld: () => void;
  onOpenOptions: () => void;
  onManualSave?: () => void;
  onExitToTitle?: () => void;
}

const LONG_PRESS_MS = 420;

export function TopActionsBar({
  hero,
  currentBiome,
  exploredPct,
  currentPort,
  currentRegionPort,
  showCollisionOverlay,
  muted,
  activeWeather,
  weatherCycleSecLeft,
  entities = [],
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
  onChangeZoom,
  onReturnToPlayer,
  onOpenAtlas,
  onOpenEncyclopaedia,
  onPortAction,
  onToggleCollision,
  onToggleMute,
  onResetWorld,
  onOpenOptions,
  onManualSave,
  onExitToTitle,
}: TopActionsBarProps) {
  const [isWeatherPopoutOpen, setIsWeatherPopoutOpen] = useState(false);
  const [isRadialOpen, setIsRadialOpen] = useState(false);
  const [isZoomExpanded, setIsZoomExpanded] = useState(false);
  const [isHoldingZoom, setIsHoldingZoom] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [musicOn, setMusicOn] = useState(() => regionalMusic.isMusicEnabled());
  const [ambientOn, setAmbientOn] = useState(() => regionalMusic.isAmbientEnabled());
  const longPressTimerRef = useRef<number | null>(null);
  const longPressFiredRef = useRef(false);

  useEffect(() => {
    if (isRadialOpen) {
      setMusicOn(regionalMusic.isMusicEnabled());
      setAmbientOn(regionalMusic.isAmbientEnabled());
    }
  }, [isRadialOpen]);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    setIsHoldingZoom(false);
  };

  useEffect(() => clearLongPress, []);

  // Auto-collapse popovers when Quest Log opens (e.g. from clicking an NPC)
  useEffect(() => {
    if (isQuestLogOpen) {
      setIsZoomExpanded(false);
      setIsRadialOpen(false);
      setIsWeatherPopoutOpen(false);
    }
  }, [isQuestLogOpen]);

  const handleZoomPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    clearLongPress();
    longPressFiredRef.current = false;
    setIsHoldingZoom(true);
    longPressTimerRef.current = window.setTimeout(() => {
      longPressTimerRef.current = null;
      longPressFiredRef.current = true;
      setIsHoldingZoom(false);
      onReturnToPlayer();
    }, LONG_PRESS_MS);
  };

  const handleZoomClick = () => {
    if (longPressFiredRef.current) {
      longPressFiredRef.current = false;
      return;
    }
    const next = !isZoomExpanded;
    setIsZoomExpanded(next);
    if (next) {
      onCloseQuestLog();
      setIsRadialOpen(false);
      setIsWeatherPopoutOpen(false);
    }
  };

  const handleToggleWeatherPopout = () => {
    const next = !isWeatherPopoutOpen;
    setIsWeatherPopoutOpen(next);
    if (next) {
      onCloseQuestLog();
      setIsRadialOpen(false);
      setIsZoomExpanded(false);
    }
  };

  const handleToggleRadial = () => {
    const next = !isRadialOpen;
    setIsRadialOpen(next);
    if (next) {
      onCloseQuestLog();
      setIsZoomExpanded(false);
      setIsWeatherPopoutOpen(false);
    }
  };

  const handleQuestToggleClick = () => {
    setIsRadialOpen(false);
    setIsZoomExpanded(false);
    setIsWeatherPopoutOpen(false);
    onToggleQuestLog();
  };

  const clampZoom = (val: number) =>
    Math.max(MIN_OVERWORLD_ZOOM, Math.min(MAX_OVERWORLD_ZOOM, Math.round(val * 100) / 100));

  const isAtDefaultZoom = Math.abs(cameraZoom - DEFAULT_OVERWORLD_ZOOM) < 0.03;
  const needsCameraReset = isPannedAway || !isAtDefaultZoom;
  const zoomMultiplierText = `${(cameraZoom / BASE_OVERWORLD_ZOOM).toFixed(1)}×`;

  const weatherElementEntries = (
    Object.entries(activeWeather.elementMultipliers) as [ElementType, number][]
  ).filter(([, mult]) => Math.abs(mult - 1) > 0.001);

  const activeWorldEvents = entities.filter((e) => !e.defeated && e.isWorldEvent);

  return (
    <nav
      aria-label="World Actions, Weather & Camera Controls"
      className="pointer-events-none relative shrink-0"
    >
      {/* Compact Clock-Orbit Cluster around Top-Right Weather Circle + Adjacent Exit & Save */}
      <div className="relative w-[126px] h-[122px]">
        {/* Weather Circle (12/3 o'clock anchor: opens detailed Weather & World Atlas pop-out) */}
        <WeatherRadialOrb
          weather={activeWeather}
          isRadialOpen={isWeatherPopoutOpen}
          onClick={handleToggleWeatherPopout}
        />

        {/* Directly Adjacent to Weather Circle: Dual-Icon Exit & Save Button */}
        {onExitToTitle && (
          <button
            type="button"
            onClick={onExitToTitle}
            aria-label="Exit & Save to Title Screen"
            title="Exit & Save (Persist all progress to storage & return to Title Screen)"
            className="pointer-events-auto absolute top-[2px] right-[66px] z-20 w-10 h-10 rounded-full rpg-btn-stone border-2 border-[#D4A24C]/85 hover:border-[#FDE68A] ring-2 ring-[#090708] flex items-center justify-center shadow-xl transition-all active:scale-95 cursor-pointer"
          >
            <PixelExitSaveIcon className="w-[20px] h-[20px]" />
          </button>
        )}

        {/* Instant Access First-Stop Encyclopedia Tome Button (H / F1) */}
        {onOpenEncyclopaedia && (
          <button
            type="button"
            onClick={() => {
              setIsRadialOpen(false);
              setIsWeatherPopoutOpen(false);
              onOpenEncyclopaedia();
            }}
            aria-label="Open Encyclopedia Wiki (H or F1)"
            title="Encyclopedia & Wiki Manual (Shortcut: H or F1)"
            className="pointer-events-auto absolute top-[2px] right-[112px] z-20 w-10 h-10 rounded-full rpg-btn-stone border-2 border-sky-400/80 hover:border-[#FDE68A] ring-2 ring-[#090708] flex items-center justify-center shadow-xl transition-all active:scale-95 cursor-pointer"
          >
            <PixelEncyclopaediaIcon className="w-[20px] h-[20px]" />
          </button>
        )}

        {/* 8:00 Clock Position: Pixel Bronze Cog / Settings & World Menu */}
        <button
          type="button"
          onClick={handleToggleRadial}
          aria-expanded={isRadialOpen}
          aria-label="Settings & World Menu"
          title="Settings & World Menu (Audio, Graphics, Save, Ports, Reset)"
          className={`pointer-events-auto absolute top-[44px] left-[2px] z-20 w-10 h-10 rounded-full border-2 ring-2 ring-[#090708] flex items-center justify-center shadow-xl transition-all cursor-pointer ${
            isRadialOpen
              ? 'rpg-btn-bronze border-[#F5D284]'
              : 'rpg-btn-stone border-[#8895AE]/75 hover:border-[#D4A24C]'
          }`}
        >
          <PixelCogIcon className={`w-[18px] h-[18px] transition-transform duration-200 ${isRadialOpen ? 'rotate-45' : ''}`} />
        </button>

        {/* Structured Settings & World Quick-Menu Popover */}
        {isRadialOpen && !isQuestLogOpen && (
          <div
            role="dialog"
            aria-label="Quick Settings and World Actions"
            className="pointer-events-auto fixed sm:absolute top-[118px] sm:top-[48px] right-2 sm:right-[132px] left-2 sm:left-auto z-40 sm:w-[276px] max-w-[320px] ml-auto rpg-frame-bronze rounded-xl p-3 space-y-2.5 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-white/10">
              <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#F6E2B3]">
                Options &amp; World Menu
              </span>
              <button
                type="button"
                onClick={() => setIsRadialOpen(false)}
                aria-label="Close Quick Menu"
                className="w-7 h-7 rounded-md rpg-btn-stone text-[#CBD5E1] hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Primary Full Settings Modal CTA */}
            <button
              type="button"
              onClick={() => {
                setIsRadialOpen(false);
                onOpenOptions();
              }}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg rpg-btn-bronze text-xs font-extrabold flex items-center justify-between gap-2 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 shrink-0" />
                <span>Full Settings &amp; Audio</span>
              </span>
              <span className="text-[10px] font-mono uppercase opacity-85">All Tabs</span>
            </button>

            {onOpenEncyclopaedia && (
              <button
                type="button"
                onClick={() => {
                  setIsRadialOpen(false);
                  onOpenEncyclopaedia();
                }}
                className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-[#0F1826] hover:bg-[#17263B] border border-sky-400/50 text-xs font-bold text-sky-200 flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="flex items-center gap-2">
                  <PixelEncyclopaediaIcon className="w-4 h-4 shrink-0" />
                  <span>Encyclopedia &amp; Manual</span>
                </span>
                <span className="text-[10px] font-mono uppercase text-sky-300/90">H / F1</span>
              </button>
            )}

            {/* Quick Audio Toggles */}
            <div className="rpg-panel-recessed rounded-lg p-2 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-[#9AA4B2]">
                <span>Quick Sound</span>
                <span className={muted ? 'text-rose-300' : 'text-emerald-300'}>
                  {muted ? 'Muted' : 'Active'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`min-h-[34px] px-2 rounded-md border text-[11px] font-mono font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                    !muted
                      ? 'bg-emerald-500/20 border-emerald-400/55 text-emerald-200'
                      : 'bg-rose-950/60 border-rose-500/45 text-rose-200'
                  }`}
                >
                  <PixelSoundWaveIcon muted={muted} className="w-3.5 h-3.5 shrink-0" />
                  <span>{muted ? 'Off' : 'All'}</span>
                </button>
                <button
                  type="button"
                  disabled={muted}
                  onClick={() => {
                    const next = !musicOn;
                    setMusicOn(next);
                    regionalMusic.setMusicEnabled(next);
                    if (next) soundFx.playUiConfirm();
                  }}
                  className={`min-h-[34px] px-2 rounded-md border text-[11px] font-mono font-bold cursor-pointer transition-colors disabled:opacity-40 ${
                    musicOn && !muted
                      ? 'bg-[#D4A24C]/20 border-[#D4A24C]/60 text-[#FDE68A]'
                      : 'bg-[#181E2B] border-white/10 text-[#9AA4B2]'
                  }`}
                >
                  Music
                </button>
                <button
                  type="button"
                  disabled={muted}
                  onClick={() => {
                    const next = !ambientOn;
                    setAmbientOn(next);
                    regionalMusic.setAmbientEnabled(next);
                    if (next) soundFx.playUiConfirm();
                  }}
                  className={`min-h-[34px] px-2 rounded-md border text-[11px] font-mono font-bold cursor-pointer transition-colors disabled:opacity-40 ${
                    ambientOn && !muted
                      ? 'bg-[#38BDF8]/20 border-[#38BDF8]/55 text-[#BAE6FD]'
                      : 'bg-[#181E2B] border-white/10 text-[#9AA4B2]'
                  }`}
                >
                  World
                </button>
              </div>
            </div>

            {/* Labeled World Actions 2x2 Grid */}
            <div className="grid grid-cols-2 gap-1.5">
              {onManualSave && (
                <button
                  type="button"
                  onClick={() => {
                    onManualSave();
                    setSavedFlash(true);
                    window.setTimeout(() => setSavedFlash(false), 1600);
                  }}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    savedFlash
                      ? 'rpg-btn-sage text-emerald-100'
                      : 'rpg-btn-stone text-[#F6E2B3]'
                  }`}
                >
                  {savedFlash ? (
                    <Check className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  ) : (
                    <PixelFloppyIcon className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{savedFlash ? 'Saved!' : 'Save Game'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setIsRadialOpen(false);
                  onPortAction();
                }}
                title={
                  currentPort
                    ? `Docked at ${currentPort.name} — Click to Set Sail`
                    : `View Regional Harbor Coordinates (${currentRegionPort.name})`
                }
                className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  currentPort
                    ? 'rpg-btn-stone border-[#38BDF8]/50 text-[#BAE6FD]'
                    : 'rpg-btn-stone text-[#E6E8EE]'
                }`}
              >
                {currentPort ? (
                  <PixelGalleonShipIcon className="w-4 h-4 shrink-0" />
                ) : (
                  <PixelPortAnchorIcon className="w-4 h-4 shrink-0" />
                )}
                <span>{currentPort ? 'Set Sail' : 'Ports'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleCollision}
                className={`min-h-[38px] px-2.5 py-1.5 rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer ${
                  showCollisionOverlay
                    ? 'rpg-btn-stone text-[#FCA5A5] outline-[#EF4444]'
                    : 'rpg-btn-stone text-[#CBD5E1] hover:text-[#F3F4F6]'
                }`}
                title="Toggle 8x8 Sprite Collision Boxes"
              >
                {showCollisionOverlay ? '8×8 Grid: ON' : '8×8 Grid: OFF'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsRadialOpen(false);
                  onResetWorld();
                }}
                title="Reset Expedition World"
                className="min-h-[38px] px-2.5 py-1.5 rounded-lg rpg-btn-stone text-xs font-semibold text-[#D4A24C] hover:text-[#FDE68A] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <PixelResetCompassIcon className="w-3.5 h-3.5 shrink-0" />
                <span>Reset Map</span>
              </button>
            </div>
          </div>
        )}

        {/* 7:00 Clock Position: Pixel Scroll & Quill Quest Log Toggle */}
        {(() => {
          const hasReadyTurnIn =
            ZONE_QUEST_NPCS.some((zq) => isZoneQuestReadyToTurnIn(hero, zq.id)) ||
            getVanHelsingIndicatorState(hero) === 'ready_to_turn_in';
          const needsForgeStart = !hero.buildGuide?.spokeToLondiniumForgeMaster;
          return (
            <button
              type="button"
              onClick={handleQuestToggleClick}
              aria-expanded={isQuestLogOpen}
              aria-label="Toggle Campaign Quest Log"
              title={
                hasReadyTurnIn
                  ? 'Quest Ready to Turn In! Open Quest Log to claim rewards.'
                  : needsForgeStart
                    ? 'Starting Quest Active: Talk to the Forge Master in Londinium!'
                    : 'Campaign Quest Log (Scroll & Quill)'
              }
              className={`pointer-events-auto absolute top-[78px] left-[36px] z-20 w-10 h-10 rounded-full border-2 ring-2 ring-[#090708] flex items-center justify-center shadow-xl transition-all cursor-pointer ${
                isQuestLogOpen
                  ? 'rpg-btn-sage border-teal-300'
                  : hasReadyTurnIn
                    ? 'rpg-btn-sage border-emerald-300 hover:border-emerald-200'
                    : needsForgeStart
                      ? 'rpg-btn-bronze border-amber-400 hover:border-amber-200'
                      : 'rpg-btn-stone border-teal-500/75 hover:border-teal-300'
              }`}
            >
              <PixelScrollQuillIcon className="w-[18px] h-[18px]" />
              {hasReadyTurnIn ? (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-400 text-[#04140D] font-mono text-[10px] font-extrabold leading-none flex items-center justify-center border border-[#090708] shadow-[0_0_8px_rgba(52,211,153,0.8)]">
                  ?
                </span>
              ) : needsForgeStart ? (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-400 text-[#090708] font-mono text-[10px] font-extrabold leading-none flex items-center justify-center border border-[#090708]">
                  !
                </span>
              ) : null}
            </button>
          );
        })()}

        {/* 5:45 Clock Position: Magnifying Glass / Camera Zoom */}
        <button
          type="button"
          onPointerDown={handleZoomPointerDown}
          onPointerUp={clearLongPress}
          onPointerLeave={clearLongPress}
          onPointerCancel={clearLongPress}
          onClick={handleZoomClick}
          aria-expanded={isZoomExpanded}
          aria-label="Camera Zoom (Tap to expand, hold to return to player and default 1.5× zoom)"
          title="Tap: Zoom Controls · Long Press: Return to Player & Default Zoom (1.5×)"
          className={`pointer-events-auto absolute top-[68px] right-[0px] z-20 w-10 h-10 rounded-full border-2 ring-2 ring-[#090708] flex items-center justify-center shadow-xl transition-all cursor-pointer select-none ${
            isHoldingZoom
              ? 'scale-90 rpg-btn-bronze border-[#FDE68A] text-[#FDE68A]'
              : isZoomExpanded
              ? 'rpg-btn-bronze border-[#F5D284] text-[#FDE68A]'
              : needsCameraReset
              ? 'rpg-btn-stone border-[#D4A24C]/85 text-[#FDE68A]'
              : 'rpg-btn-stone border-[#8895AE]/75 text-[#E6E8EE] hover:border-[#D4A24C]'
          }`}
        >
          <PixelMagnifierZoomIcon className="w-[18px] h-[18px]" />
          {!isAtDefaultZoom && (
            <span className="absolute -bottom-1.5 px-1 rounded-[3px] bg-[#090708] border border-[#D4A24C]/75 font-mono tabular-nums text-[8px] font-bold text-[#F6E2B3] leading-tight">
              {zoomMultiplierText}
            </span>
          )}
        </button>
      </div>

      {/* Weather Impact & World Atlas Pop-Out (Anchored under Weather Circle, responsive & scrollable) */}
      {isWeatherPopoutOpen && !isQuestLogOpen && (
        <div
          role="dialog"
          aria-label="Regional Weather Effects and World Atlas"
          className="pointer-events-auto fixed sm:absolute top-[126px] right-2 sm:right-0 left-2 sm:left-auto z-40 sm:w-[348px] max-w-[400px] max-h-[min(64dvh,calc(100dvh-215px))] overflow-y-auto ml-auto rpg-frame-bronze rounded-xl p-3.5 space-y-3 shadow-2xl"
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

            {/* Elemental Scaling Modifiers */}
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

              {/* Accuracy Modifier */}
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

              {/* Speed Initiative Multiplier */}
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

              {/* Dodge Bonus */}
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

              {/* Storm / Astral Crit Bonus */}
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

              {/* Burn DoT Multiplier */}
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

              {/* Ambient Drench Chance */}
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

          {/* Active Rare-Weather World Events Alert */}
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

      {/* Quest Log Popover anchored directly UNDER the Quest icon / weather circle cluster */}
      {isQuestLogOpen && (
        <div className="absolute top-[124px] right-0 z-30">
          <QuestLogPopover
            hero={hero}
            focusedQuestId={focusedQuestId}
            onClose={onCloseQuestLog}
            onCompleteOnboarding={onCompleteOnboarding}
            onOpenTaweretMechanics={onOpenTaweretMechanics}
            onOpenZoneQuest={onOpenZoneQuest}
            onOpenBuildGuide={onOpenBuildGuide}
            onToggleTrackQuest={onToggleTrackQuest}
          />
        </div>
      )}

      {/* Zoom Controls Popover anchored directly UNDER the 6 o'clock Zoom button */}
      {isZoomExpanded && !isQuestLogOpen && (
        <div
          role="group"
          aria-label="Camera Zoom and Return to Player Controls"
          className="pointer-events-auto absolute top-[124px] right-0 z-30 w-[min(228px,calc(100vw-24px))] rpg-frame-stone rounded-lg p-2 space-y-1.5"
        >
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeZoom(clampZoom(cameraZoom - 0.15))}
              disabled={cameraZoom <= MIN_OVERWORLD_ZOOM + 0.01}
              aria-label="Zoom Out"
              title="Zoom Out"
              className="w-6 h-6 rounded-md bg-[#181E2B] hover:bg-[#242D40] disabled:opacity-40 disabled:pointer-events-none border border-white/10 text-[#E6E8EE] flex items-center justify-center transition-colors shrink-0"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>

            <input
              type="range"
              min={MIN_OVERWORLD_ZOOM}
              max={MAX_OVERWORLD_ZOOM}
              step={0.05}
              value={cameraZoom}
              onChange={(e) => onChangeZoom(clampZoom(parseFloat(e.target.value)))}
              aria-label="Camera Zoom Slider"
              className="w-full min-w-0 h-1.5 accent-[#D4A24C] bg-[#1A202D] rounded-lg cursor-pointer"
            />

            <button
              type="button"
              onClick={() => onChangeZoom(clampZoom(cameraZoom + 0.15))}
              disabled={cameraZoom >= MAX_OVERWORLD_ZOOM - 0.01}
              aria-label="Zoom In"
              title="Zoom In"
              className="w-6 h-6 rounded-md bg-[#181E2B] hover:bg-[#242D40] disabled:opacity-40 disabled:pointer-events-none border border-white/10 text-[#E6E8EE] flex items-center justify-center transition-colors shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>

            <span className="font-mono tabular-nums text-[10px] font-semibold text-[#D4A24C] w-8 text-right shrink-0">
              {zoomMultiplierText}
            </span>
          </div>

          <button
            type="button"
            onClick={onReturnToPlayer}
            disabled={!needsCameraReset}
            title="Return Camera to Player & Reset Default Zoom (1.5×)"
            className={`w-full px-2.5 py-1.5 rounded-md text-[10px] font-semibold flex items-center justify-center gap-1.5 border transition-colors text-center leading-tight ${
              needsCameraReset
                ? 'bg-[#D4A24C]/20 hover:bg-[#D4A24C]/30 border-[#D4A24C]/60 text-[#FDE68A]'
                : 'bg-[#141822] border-white/10 text-[#7E8999] cursor-default'
            }`}
          >
            <PixelCrosshairTargetIcon className="w-3.5 h-3.5 shrink-0" />
            <span>Return to Player (1.5×)</span>
          </button>
        </div>
      )}
    </nav>
  );
}
