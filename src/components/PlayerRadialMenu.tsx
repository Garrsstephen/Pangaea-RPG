import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Lock,
  Sparkles,
  Trophy,
  Wifi,
  X,
} from '@/src/components/LucideIcons';
import { isStoreDisabledForDesktop } from '../billing/playBilling';
import type { LocalForgeEndgameSave, StygianRiftState } from '../data/forgeEndgameData';
import { ALL_THRONE_REALM_IDS } from '../data/realmShrinesData';
import {
  ZONE_QUEST_NPCS,
  getVanHelsingIndicatorState,
  isZoneQuestReadyToTurnIn,
} from '../data/questData';
import type { ResolvedSeasonalEvent } from '../data/seasonalEventsData';
import type { BiomeDefinition } from '../data/worldData';
import { computeAstralLoomBonuses } from '../data/zodiacAstralLoomData';
import { HeroBuildState } from '../types/game';
import { SpriteManager } from '../utils/SpriteManager';
import { SpriteKey } from '../utils/pixelSprites';
import { preloadHdUiIconSheets } from '../utils/sprites/hdUiIcons';
import { useResolvedUiLayout } from '../utils/uiLayoutSettings';
import { soundFx } from '../utils/soundFx';
import { PixelSprite } from './PixelSprite';
import {
  PixelAstralWebIcon,
  PixelAtlasMapIcon,
  PixelBackpackIcon,
  PixelCogIcon,
  PixelDeckCardsIcon,
  PixelEncyclopaediaIcon,
  PixelEquipmentIcon,
  PixelExitSaveIcon,
  PixelFloppyIcon,
  PixelGalleonShipIcon,
  PixelLineageCrestIcon,
  PixelPetIcon,
  PixelPortAnchorIcon,
  PixelScrollQuillIcon,
  PixelSkillsStaffScrollIcon,
  PixelStoreStallIcon,
  PixelStygianRiftIcon,
  PixelTrophyIcon,
  PixelWardrobeArmorIcon,
} from './PixelUiIcons';
import { PlayerMenuTab } from './PlayerScreenModal';
import { PangaeaLogo } from './PangaeaLogo';

const DISCORD_INVITE_URL = 'https://discord.gg/VDGW2U88wX';

function DiscordLogoMark({ className = 'w-4 h-4 shrink-0' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
    </svg>
  );
}

export interface MenuGauntletFloorContext {
  floor: number;
  blueprintName: string;
  modifierLabel: string;
  modifierAccentHex: string;
  stairsUnlocked: boolean;
  remainingFoes: number;
  guardianName: string;
  isApexBossFloor: boolean;
  onExitSpire: () => void;
}

export interface MenuThemedZoneContext {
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
}

interface PlayerRadialMenuProps {
  isOpen: boolean;
  hero: HeroBuildState;
  forgeEndgame?: LocalForgeEndgameSave;
  activeStygianRift?: StygianRiftState | null;
  currentBiome?: BiomeDefinition;
  subLocationLabel?: string;
  currentPortName?: string | null;
  primarySeasonalEvent?: ResolvedSeasonalEvent | null;
  claimableSeasonalQuestCount?: number;
  devModeActive?: boolean;
  multiplayerLabel?: string;
  multiplayerConnected?: boolean;
  activeTownName?: string | null;
  gauntletFloorHud?: MenuGauntletFloorContext | null;
  themedZoneHud?: MenuThemedZoneContext | null;
  onSelectTab: (tab: PlayerMenuTab) => void;
  onClose: () => void;
  onManualSave?: () => void;
  onOpenOptions?: () => void;
  onOpenMultiplayer?: () => void;
  onOpenDeathsLedger?: () => void;
  onOpenStygianRift?: () => void;
  onOpenQuestLog?: () => void;
  onOpenLeaderboards?: () => void;
  onOpenRealmShrines?: () => void;
  onOpenSeasonalHub?: () => void;
  onOpenPorts?: () => void;
  onOpenDevMode?: () => void;
  onExitTown?: () => void;
  onOpenTownWaystone?: () => void;
  onExitToTitle?: () => void;
}

type OrbitalIconKind =
  | 'equipment'
  | 'inventory'
  | 'skills'
  | 'pets'
  | 'deck_builder'
  | 'wardrobe'
  | 'astral_web'
  | 'store'
  | 'lineages'
  | 'encyclopedia';

interface OrbitalNodeDef {
  id: string;
  label: string;
  tab: PlayerMenuTab;
  iconKind: OrbitalIconKind;
  angleDeg: number;
}

// 10 evenly spaced radial nodes (36° apart, starting from top -90° clockwise)
const ORBITAL_NODES: OrbitalNodeDef[] = [
  { id: 'equipment', tab: 'equipment', label: 'Equipment', iconKind: 'equipment', angleDeg: -90 },
  { id: 'inventory', tab: 'item_bag', label: 'Inventory', iconKind: 'inventory', angleDeg: -54 },
  { id: 'skills', tab: 'skills', label: 'Skills', iconKind: 'skills', angleDeg: -18 },
  { id: 'pets', tab: 'pets', label: 'Pets', iconKind: 'pets', angleDeg: 18 },
  { id: 'deck_builder', tab: 'deck_builder', label: 'Deck Builder', iconKind: 'deck_builder', angleDeg: 54 },
  { id: 'wardrobe', tab: 'appearance', label: 'Wardrobe', iconKind: 'wardrobe', angleDeg: 90 },
  { id: 'astral_web', tab: 'astral_web', label: 'Zodiac Loom', iconKind: 'astral_web', angleDeg: 126 },
  { id: 'store', tab: 'event_shop', label: 'Store', iconKind: 'store', angleDeg: 162 },
  { id: 'specialisations', tab: 'loadout', label: 'Specialisations', iconKind: 'astral_web', angleDeg: 198 },
  { id: 'encyclopedia', tab: 'encyclopaedia', label: 'Encyclopedia', iconKind: 'encyclopedia', angleDeg: 234 },
];

function renderOrbitalMenuIcon(kind: OrbitalIconKind, compact = false) {
  const iconCls = compact
    ? 'w-6 h-6 sm:w-9 sm:h-9 object-contain pixelated drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]'
    : 'w-8 h-8 sm:w-10 sm:h-10 object-contain pixelated drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]';
  switch (kind) {
    case 'equipment':
      return <PixelEquipmentIcon className={iconCls} />;
    case 'inventory':
      return <PixelBackpackIcon className={iconCls} />;
    case 'skills':
      return <PixelSkillsStaffScrollIcon className={iconCls} />;
    case 'pets':
      return <PixelPetIcon className={iconCls} />;
    case 'deck_builder':
      return <PixelDeckCardsIcon className={iconCls} />;
    case 'wardrobe':
      return <PixelWardrobeArmorIcon className={iconCls} />;
    case 'astral_web':
      return <PixelAstralWebIcon className={iconCls} />;
    case 'store':
      return <PixelStoreStallIcon className={iconCls} />;
    case 'lineages':
      return <PixelLineageCrestIcon className={iconCls} />;
    case 'encyclopedia':
      return <PixelEncyclopaediaIcon className={iconCls} />;
  }
}

export function PlayerRadialMenu({
  isOpen,
  hero,
  forgeEndgame,
  activeStygianRift,
  currentBiome,
  subLocationLabel,
  currentPortName,
  primarySeasonalEvent = null,
  claimableSeasonalQuestCount = 0,
  devModeActive = false,
  multiplayerLabel,
  multiplayerConnected = false,
  activeTownName,
  gauntletFloorHud,
  themedZoneHud,
  onSelectTab,
  onClose,
  onManualSave,
  onOpenOptions,
  onOpenMultiplayer,
  onOpenDeathsLedger,
  onOpenStygianRift,
  onOpenQuestLog,
  onOpenLeaderboards,
  onOpenRealmShrines,
  onOpenSeasonalHub,
  onOpenPorts,
  onOpenDevMode,
  onExitTown,
  onOpenTownWaystone,
  onExitToTitle,
}: PlayerRadialMenuProps) {
  const [savedFlash, setSavedFlash] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const centerBoxRef = useRef<HTMLDivElement | null>(null);
  const [centerBoxSize, setCenterBoxSize] = useState<{ w: number; h: number } | null>(null);
  const uiLayout = useResolvedUiLayout();
  const [viewport, setViewport] = useState(() =>
    typeof window !== 'undefined'
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 1024, h: 768 }
  );

  useEffect(() => {
    const updateSize = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setCenterBoxSize(null);
      return;
    }
    const el = centerBoxRef.current;
    if (!el) return;

    const measure = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w > 0 && h > 0) {
        setCenterBoxSize((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
      }
    };

    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.floor(entry.contentRect.width);
      const h = Math.floor(entry.contentRect.height);
      if (w > 0 && h > 0) {
        setCenterBoxSize((prev) => (prev && prev.w === w && prev.h === h ? prev : { w, h }));
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setConfirmExit(false);
      return;
    }
    preloadHdUiIconSheets();
    const handleKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSaveClick = () => {
    onManualSave?.();
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1600);
  };

  void forgeEndgame;
  void onOpenDeathsLedger;
  const activeHeroSprite = SpriteManager.resolveActiveSprite(hero) as SpriteKey;
  const isTier10Endgame = hero.tier >= 10;
  const loomBonuses = computeAstralLoomBonuses(hero);
  const unlockedAstralNodeCount = loomBonuses.unlockedStarCount;
  const availableLoomPoints = loomBonuses.availablePoints;
  const hasLiveRift = Boolean(
    isTier10Endgame && activeStygianRift && !activeStygianRift.completed
  );

  const hasReadyTurnIn =
    ZONE_QUEST_NPCS.some((zq) => isZoneQuestReadyToTurnIn(hero, zq.id)) ||
    getVanHelsingIndicatorState(hero) === 'ready_to_turn_in';
  const needsForgeStart = !hero.buildGuide?.spokeToLondiniumForgeMaster;

  const claimedShrines = hero.claimedRealmBlessings ?? [];
  const defeatedRealms = hero.defeatedStandardRealms ?? [];
  const unclaimedShrines = defeatedRealms.filter((r) => !claimedShrines.includes(r)).length;

  void currentBiome;
  void subLocationLabel;
  void devModeActive;
  void activeTownName;
  void gauntletFloorHud;
  void themedZoneHud;
  void onOpenDevMode;
  void onExitTown;
  void onOpenTownWaystone;

  // Orbital geometry driven by actual measured center flex-1 box (via ResizeObserver) so nothing ever overlaps header or footer
  const isNarrowWidth = uiLayout.isMobile || viewport.w < 640;
  const isTabletProfile = !isNarrowWidth && (uiLayout.isTablet || viewport.w < 1024);
  const measuredBoxW = centerBoxSize?.w ?? Math.max(260, viewport.w - 20);
  const measuredBoxH =
    centerBoxSize?.h ?? Math.max(240, viewport.h - (isNarrowWidth ? 260 : 190));

  const useCompactTwoColumnGrid = measuredBoxH < 228 || measuredBoxW < 276;
  const isCompactNode = isNarrowWidth || measuredBoxH < 410;
  const nodeDiameter = isCompactNode
    ? (measuredBoxH < 340 || viewport.w < 400 ? 40 : 44)
    : isTabletProfile
      ? 58
      : 66;
  const halfNode = Math.ceil(nodeDiameter / 2);

  // Explicit overhang per side to guarantee orbital node + badge chip labels clear both top header & bottom banner
  const labelOverhangY = isCompactNode ? halfNode + 28 : halfNode + 34;
  const labelOverhangX = isCompactNode ? halfNode + 44 : isTabletProfile ? 76 : 86;

  const maxSafeRadiusY = Math.max(58, Math.floor((measuredBoxH - labelOverhangY * 2) / 2));
  const maxSafeRadiusX = Math.max(72, Math.floor((measuredBoxW - labelOverhangX * 2) / 2));

  const desiredRadiusFromMinBox = Math.floor(
    Math.min(measuredBoxW, measuredBoxH) * (isCompactNode ? 0.36 : 0.37)
  );

  const orbitRadiusY = Math.min(
    maxSafeRadiusY,
    Math.max(66, desiredRadiusFromMinBox),
    isNarrowWidth ? 168 : 206
  );
  const orbitRadiusX = Math.min(
    maxSafeRadiusX,
    Math.max(76, Math.round(orbitRadiusY * (isNarrowWidth ? 1.18 : 1.16))),
    isNarrowWidth ? 178 : 218
  );

  const stageWidth = Math.min(measuredBoxW, orbitRadiusX * 2 + labelOverhangX * 2);
  const stageHeight = Math.min(measuredBoxH, orbitRadiusY * 2 + labelOverhangY * 2);

  // Clamp central hub portrait + "Status / Lv.X · Tier Y" label cleanly inside inner ring
  const maxHubDiameterForClearance = Math.max(
    48,
    (orbitRadiusY - halfNode - (isCompactNode ? 38 : 44)) * 2
  );
  const targetHubDiameter = isCompactNode
    ? (orbitRadiusY < 106 ? 64 : 76)
    : isTabletProfile
      ? 126
      : 148;
  const centerHubDiameter = Math.min(targetHubDiameter, maxHubDiameterForClearance);
  const centerSpriteSize = Math.round(centerHubDiameter * 0.72);
  const orbitalNodeSizeStyle = {
    width: nodeDiameter,
    height: nodeDiameter,
    minWidth: nodeDiameter,
    minHeight: nodeDiameter,
  };

  return (
    <div
      style={{
        paddingTop: 'max(6px, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(8px, env(safe-area-inset-bottom, 0px))',
        paddingLeft: 'max(8px, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(8px, env(safe-area-inset-right, 0px))',
      }}
      className="fixed inset-0 z-50 h-[100dvh] max-h-[100dvh] w-full max-w-full bg-[#090B0E]/90 backdrop-blur-[4px] flex flex-col justify-between gap-1 sm:gap-2 sm:p-4 overflow-hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Orbital Player Hub"
    >
      {/* ZONE 1: Header (shrink-0) — Brand Crest + Top-Right Essential Controls + Utility Bar */}
      <div className="w-full max-w-7xl mx-auto z-50 flex flex-col gap-1 sm:gap-1.5 shrink-0 pointer-events-auto min-w-0">
        <div className="w-full flex items-center justify-between gap-1.5 min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <PangaeaLogo size="badge" className="shrink-0" />
          </div>

          {/* Pinned Top-Right Essential Controls (Options / Save / Exit-to-Title / Close) */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {confirmExit && onExitToTitle ? (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmExit(false);
                    onExitToTitle();
                  }}
                  className="min-h-[36px] sm:min-h-[40px] px-2 sm:px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] sm:text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Save &amp; Exit
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmExit(false)}
                  aria-label="Cancel Exit"
                  className="min-h-[36px] sm:min-h-[40px] px-2 py-1 rounded-lg rpg-btn-stone text-[11px] sm:text-xs text-[#CBD5E1] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <>
                {onOpenOptions && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenOptions();
                    }}
                    aria-label="Open Options"
                    title="Options, Audio, Graphics, Reset & Controls"
                    className="min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] px-1.5 sm:px-2.5 py-1 rounded-lg rpg-btn-stone text-[#F6E2B3] hover:text-[#FEF08A] flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <PixelCogIcon className="w-4 h-4 shrink-0 pixelated" />
                    <span className="hidden sm:inline">Options</span>
                  </button>
                )}

                {onManualSave && (
                  <button
                    type="button"
                    onClick={handleSaveClick}
                    aria-label="Save Game Now"
                    title="Manual Save (Floppy Disk)"
                    className={`min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] px-1.5 sm:px-2.5 py-1 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      savedFlash
                        ? 'bg-emerald-500/25 border-2 border-emerald-400 text-emerald-200'
                        : 'rpg-btn-stone text-[#F6E2B3] hover:text-[#FEF08A]'
                    }`}
                  >
                    {savedFlash ? (
                      <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <PixelFloppyIcon className="w-4 h-4 shrink-0 pixelated" />
                    )}
                    <span className="hidden sm:inline">{savedFlash ? 'Saved' : 'Save'}</span>
                  </button>
                )}

                {onExitToTitle && (
                  <button
                    type="button"
                    onClick={() => setConfirmExit(true)}
                    aria-label="Save and Exit to Title"
                    title="Save & Exit to Title Screen"
                    className="min-h-[36px] min-w-[36px] sm:min-h-[40px] sm:min-w-[40px] px-1.5 sm:px-2.5 py-1 rounded-lg bg-rose-950/75 hover:bg-rose-900/85 border border-rose-400/55 text-rose-200 hover:text-white flex items-center justify-center gap-1 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <PixelExitSaveIcon className="w-4 h-4 shrink-0 pixelated" />
                    <span className="hidden sm:inline">Exit</span>
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Exit Player Menu"
              title="Close Menu"
              className="w-9 h-9 sm:w-10 sm:h-10 min-h-[36px] min-w-[36px] rounded-full rpg-close-circle flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Utility Bar: Two compact wrapped rows inside shrink-0 header (never touches radial ring) */}
        <div className="w-full max-w-full min-w-0 flex flex-wrap items-center justify-center sm:justify-end gap-1 sm:gap-1.5">
          {onOpenQuestLog && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenQuestLog();
              }}
              aria-label="Open Campaign Quest Log"
              title="Campaign Quest Log & Tracked Objectives"
              className={`relative min-h-[32px] sm:min-h-[38px] px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg flex items-center justify-center gap-1 text-[10.5px] sm:text-xs font-semibold transition-colors cursor-pointer ${
                hasReadyTurnIn
                  ? 'rpg-btn-sage border-emerald-300 text-emerald-100'
                  : needsForgeStart
                    ? 'rpg-btn-bronze border-amber-400 text-[#110E0B]'
                    : 'rpg-btn-stone text-teal-200 hover:text-white'
              }`}
            >
              <PixelScrollQuillIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 pixelated" />
              <span className="whitespace-nowrap">Quests</span>
              {hasReadyTurnIn ? (
                <span className="px-1.5 py-0.2 rounded-full bg-emerald-400 text-[#04140D] font-mono text-[10px] font-extrabold leading-tight">
                  ?
                </span>
              ) : needsForgeStart ? (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-300 text-[#090708] font-mono text-[10px] font-extrabold leading-tight">
                  !
                </span>
              ) : null}
            </button>
          )}

          <button
            type="button"
            onClick={() => onSelectTab('atlas')}
            aria-label="Open World Atlas"
            title="World Atlas & Fast Travel"
            className="min-h-[32px] sm:min-h-[38px] px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg rpg-btn-stone text-[#F6E2B3] hover:text-[#FEF08A] flex items-center justify-center gap-1 text-[10.5px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <PixelAtlasMapIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 pixelated" />
            <span className="hidden md:inline">World Atlas</span>
            <span className="md:hidden">Atlas</span>
          </button>

          {onOpenRealmShrines && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenRealmShrines();
              }}
              aria-label="Open Realm Shrines"
              title="Realm Shrines & Permanent +5% Stat Blessings Tracker"
              className={`min-h-[32px] sm:min-h-[38px] px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg rpg-btn-stone border text-[10.5px] sm:text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                unclaimedShrines > 0
                  ? 'border-amber-300/80 text-amber-200'
                  : 'border-emerald-400/45 text-emerald-200 hover:text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0 text-emerald-300" />
              <span>
                Shrines {claimedShrines.length}/{ALL_THRONE_REALM_IDS.length}
                {unclaimedShrines > 0 ? ` (+${unclaimedShrines})` : ''}
              </span>
            </button>
          )}

          {onOpenLeaderboards && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLeaderboards();
              }}
              aria-label="Open Realm Leaderboards"
              title="Global Cross-Platform Realm Damage-Push Leaderboards"
              className="min-h-[32px] sm:min-h-[38px] px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg rpg-btn-stone border border-amber-400/50 text-[#FDE68A] hover:text-white flex items-center justify-center gap-1 text-[10.5px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trophy className="w-3.5 h-3.5 shrink-0 text-amber-300" />
              <span className="hidden md:inline">Leaderboards</span>
              <span className="md:hidden">Ranks</span>
            </button>
          )}

          {primarySeasonalEvent && onOpenSeasonalHub && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenSeasonalHub();
              }}
              aria-label={`Open ${primarySeasonalEvent.def.name} Event Hub`}
              title={`${primarySeasonalEvent.def.name} Event Hub`}
              className={`min-h-[32px] sm:min-h-[38px] px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg border text-[10.5px] sm:text-xs font-bold flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${primarySeasonalEvent.def.badgeBgClass} ${primarySeasonalEvent.def.borderClass} ${primarySeasonalEvent.def.badgeTextClass} hover:brightness-115`}
            >
              <span aria-hidden="true" className="text-sm leading-none">
                {primarySeasonalEvent.def.iconGlyph}
              </span>
              <span>{primarySeasonalEvent.def.shortLabel}</span>
              {claimableSeasonalQuestCount > 0 && (
                <span className="px-1 py-0 rounded bg-emerald-400 text-[#05130E] text-[10px] font-extrabold leading-tight">
                  +{claimableSeasonalQuestCount}
                </span>
              )}
            </button>
          )}

          {onOpenPorts && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenPorts();
              }}
              aria-label={currentPortName ? `Set Sail from ${currentPortName}` : 'Open Maritime Harbors'}
              title={currentPortName ? `Docked at ${currentPortName} — Set Sail` : 'View Maritime Harbors'}
              className="min-h-[32px] sm:min-h-[38px] px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg rpg-btn-stone text-[#7DD3FC] hover:text-white flex items-center justify-center gap-1 text-[10.5px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              {currentPortName ? (
                <PixelGalleonShipIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 pixelated" />
              ) : (
                <PixelPortAnchorIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 pixelated" />
              )}
              <span>{currentPortName ? 'Set Sail' : 'Ports'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onSelectTab('bounties')}
            aria-label="Open Achievements"
            title="Achievements & Bounties"
            className="min-h-[32px] sm:min-h-[38px] px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg rpg-btn-stone text-[#F6E2B3] hover:text-[#FEF08A] flex items-center justify-center gap-1 text-[10.5px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <PixelTrophyIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 pixelated" />
            <span className="hidden md:inline">Achievements</span>
            <span className="md:hidden">Feats</span>
          </button>

          <a
            href={DISCORD_INVITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => soundFx.playUiConfirm()}
            aria-label="Join the Pangaea Discord Community"
            title="Join Discord"
            className="min-h-[32px] sm:min-h-[38px] px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg bg-[#1A1F38]/90 hover:bg-[#232A4B] border border-[#5865F2]/65 hover:border-[#8EA1E1] text-[#E0E7FF] hover:text-white flex items-center justify-center gap-1 text-[10.5px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <DiscordLogoMark className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 text-[#8EA1E1]" />
            <span className="hidden sm:inline">Discord</span>
          </a>

          {onOpenMultiplayer && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenMultiplayer();
              }}
              aria-label="Open Multiplayer"
              title="Multiplayer P2P Co-Op"
              className={`min-h-[32px] sm:min-h-[38px] px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg border flex items-center justify-center gap-1 text-[10.5px] sm:text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                multiplayerConnected
                  ? 'bg-emerald-950/85 border-emerald-400/70 text-emerald-200 hover:text-white'
                  : 'bg-[#0D1A2B]/95 hover:bg-[#132640] border-cyan-400/50 hover:border-cyan-300 text-cyan-100 hover:text-white'
              }`}
            >
              <Wifi
                className={`w-3.5 h-3.5 shrink-0 ${
                  multiplayerConnected ? 'text-emerald-400' : 'text-cyan-300'
                }`}
              />
              <span>{multiplayerLabel || '2P Co-Op'}</span>
            </button>
          )}

          {hasLiveRift && onOpenStygianRift && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenStygianRift();
              }}
              title="Enter Active Stygian Soul-Rift"
              className="min-h-[32px] sm:min-h-[38px] px-2 sm:px-2.5 py-0.5 sm:py-1 rounded-lg border border-fuchsia-400/75 bg-fuchsia-950/75 text-fuchsia-200 hover:text-white font-bold text-[10.5px] sm:text-xs flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap animate-pulse motion-reduce:animate-none"
            >
              <PixelStygianRiftIcon className="w-3.5 h-3.5 shrink-0 pixelated" />
              <span>Rift Active</span>
            </button>
          )}
        </div>
      </div>

      {/* ZONE 2: Center Radial Ring (flex-1 min-h-0) — Measured dynamically by ResizeObserver */}
      <div className="flex-1 min-h-0 w-full py-2 sm:py-4 overflow-hidden flex items-center justify-center">
        <div
          ref={centerBoxRef}
          className="w-full h-full flex items-center justify-center relative"
        >
        {useCompactTwoColumnGrid ? (
          <div className="w-full max-w-[360px] mx-auto flex flex-col items-center gap-2 pointer-events-auto select-none overflow-y-auto max-h-full py-1">
            {/* Centered STATUS Hub above symmetrical 2-column grid */}
            <div className="flex flex-col items-center">
              <button
                type="button"
                onClick={() => onSelectTab('status')}
                aria-label="Open Character Status & Stat Ledger"
                title="View Character Status & Stat Ledger"
                style={{
                  width: 78,
                  height: 78,
                  background:
                    'radial-gradient(circle at 36% 24%, #2B323D 0%, #171B22 66%, #0C0E13 100%)',
                  imageRendering: 'pixelated',
                }}
                className="group relative rounded-full border-[3px] border-[#C59B52] hover:border-[#FEF08A] ring-2 ring-[#090B0E] shadow-[0_0_28px_rgba(197,155,82,0.28),0_12px_26px_rgba(0,0,0,0.9),inset_0_1px_2px_rgba(246,224,179,0.26)] flex items-center justify-center transition-transform duration-150 active:scale-95 cursor-pointer focus:outline-none pixelated"
              >
                <div style={{ imageRendering: 'pixelated' }} className="pixelated">
                  <PixelSprite
                    sprite={activeHeroSprite}
                    size={56}
                    crownAccessory={hero.equippedCrownAccessory}
                    showAura={false}
                  />
                </div>
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('status')}
                className="mt-1.5 flex items-center gap-1.5 px-2.5 py-0.5 rounded-[4px] border border-[#9E7636]/75 bg-[#12161D]/95 text-[11px] font-display font-bold text-[#F6E2B3] tracking-wider uppercase cursor-pointer"
              >
                <span>Status</span>
                <span className="text-[#9E7636]" aria-hidden="true">·</span>
                <span className="font-mono font-semibold text-[#CBD5E1] normal-case tracking-normal">
                  Lv.{hero.level} · Tier {hero.tier}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 w-full">
              {ORBITAL_NODES.map((node) => {
                const isAstralWebNode = node.id === 'astral_web';
                const isStoreNode = node.id === 'store';
                const isNodeDisabled = isStoreNode && isStoreDisabledForDesktop(uiLayout.isDesktop);
                return (
                  <button
                    key={node.id}
                    type="button"
                    disabled={isNodeDisabled}
                    aria-disabled={isNodeDisabled}
                    onClick={() => {
                      if (isNodeDisabled) return;
                      onSelectTab(node.tab);
                    }}
                    className={`min-h-[48px] px-2.5 py-1.5 rounded-lg rpg-btn-stone flex items-center gap-2 text-left transition-transform active:scale-95 ${
                      isNodeDisabled ? 'cursor-not-allowed opacity-55 grayscale' : 'cursor-pointer'
                    }`}
                  >
                    <div className="w-8 h-8 shrink-0 rounded-full border border-[#9E7636]/70 bg-[#12161D] flex items-center justify-center relative">
                      {renderOrbitalMenuIcon(node.iconKind, true)}
                      {isAstralWebNode && (availableLoomPoints > 0 || unlockedAstralNodeCount > 0) && (
                        <span
                          className={`absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full border text-[8.5px] font-mono font-extrabold flex items-center justify-center ${
                            availableLoomPoints > 0
                              ? 'bg-amber-500 border-amber-200 text-slate-950'
                              : 'bg-[#24103B] border-fuchsia-300 text-fuchsia-100'
                          }`}
                        >
                          {availableLoomPoints > 0 ? `+${availableLoomPoints}` : unlockedAstralNodeCount}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-[#F6E2B3] leading-tight truncate">
                      {isNodeDisabled ? 'Store (Mobile)' : node.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
        <div
          className="relative flex items-center justify-center pointer-events-auto select-none shrink-0 overflow-visible"
          style={{
            width: stageWidth,
            height: stageHeight,
          }}
        >
          {/* Subtle Decorative Forged-Iron & Aged-Brass Orbit Ring */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full border border-[#C59B52]/30 shadow-[inset_0_0_40px_rgba(197,155,82,0.06),0_0_48px_rgba(0,0,0,0.5)]"
            style={{
              width: orbitRadiusX * 2,
              height: orbitRadiusY * 2,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full border border-dashed border-[#9E7636]/22"
            style={{
              width: orbitRadiusX * 2 - 20,
              height: orbitRadiusY * 2 - 20,
            }}
          />

          {/* CENTRAL 3x SCALED STATUS HUB */}
          <div className="relative z-20 flex flex-col items-center">
            <button
              type="button"
              onClick={() => onSelectTab('status')}
              aria-label="Open Character Status & Stat Ledger"
              title="View Character Status & Stat Ledger"
              style={{
                width: centerHubDiameter,
                height: centerHubDiameter,
                background:
                  'radial-gradient(circle at 36% 24%, #2B323D 0%, #171B22 64%, #0C0E13 100%)',
                imageRendering: 'pixelated',
              }}
              className="group relative rounded-full border-[3px] border-[#C59B52] hover:border-[#FEF08A] ring-2 ring-[#090B0E] shadow-[0_0_42px_rgba(197,155,82,0.28),0_18px_38px_rgba(0,0,0,0.92),inset_0_2px_4px_rgba(246,224,179,0.24)] hover:shadow-[0_0_54px_rgba(197,155,82,0.46),0_18px_38px_rgba(0,0,0,0.92)] flex items-center justify-center transition-all duration-150 hover:scale-105 active:scale-95 cursor-pointer focus:outline-none pixelated"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-[5px] rounded-full border border-[#9E7636]/35 group-hover:border-[#FEF08A]/55 transition-colors"
              />
              <div style={{ imageRendering: 'pixelated' }} className="pixelated">
                <PixelSprite
                  sprite={activeHeroSprite}
                  size={centerSpriteSize}
                  crownAccessory={hero.equippedCrownAccessory}
                  showAura={false}
                />
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectTab('status')}
              className="mt-1 flex flex-col items-center cursor-pointer focus:outline-none group"
            >
              <span className="px-2.5 py-[1px] rounded-[4px] border border-[#C59B52]/65 bg-[#12161D]/95 text-[11px] sm:text-sm font-display font-bold text-[#F6E2B3] tracking-[0.14em] group-hover:text-[#FEF08A] group-hover:border-[#FEF08A]/80 drop-shadow-[0_2px_4px_rgba(0,0,0,0.98)] whitespace-nowrap uppercase transition-colors">
                Status
              </span>
              <span className="mt-0.5 text-[10px] sm:text-[10.5px] font-mono tabular-nums text-[#CBD5E1] whitespace-nowrap">
                Lv.{hero.level} · Tier {hero.tier}
              </span>
            </button>
          </div>

          {/* 10 ORBITAL SUB-MENU NODES CENTERED EXACTLY ON THE ORBIT RING */}
          {ORBITAL_NODES.map((node) => {
            const rad = (node.angleDeg * Math.PI) / 180;
            const cosA = Math.cos(rad);
            const x = Math.round(cosA * orbitRadiusX);
            const y = Math.round(Math.sin(rad) * orbitRadiusY);
            const placeLabelAbove = node.angleDeg < 0 || node.angleDeg > 180;
            const isAstralWebNode = node.id === 'astral_web';
            const isStoreNode = node.id === 'store';
            const isNodeDisabled = isStoreNode && isStoreDisabledForDesktop(uiLayout.isDesktop);
            // Pull far-left / far-right orbital labels inward on narrow mobile viewports so nothing clips horizontally
            const labelHorizontalPosCls = isNarrowWidth
              ? cosA > 0.55
                ? 'right-[-2px]'
                : cosA < -0.55
                  ? 'left-[-2px]'
                  : 'left-1/2 -translate-x-1/2'
              : 'left-1/2 -translate-x-1/2';

            return (
              <button
                key={node.id}
                type="button"
                disabled={isNodeDisabled}
                aria-disabled={isNodeDisabled}
                onClick={() => {
                  if (isNodeDisabled) return;
                  onSelectTab(node.tab);
                }}
                title={
                  isAstralWebNode
                    ? `Zodiac Astral Loom (${loomBonuses.completedSignIds.length}/12 Signs · ${availableLoomPoints} Astral Pts Ready)`
                    : isStoreNode
                      ? isNodeDisabled
                        ? 'Store disabled on Desktop — available on Mobile & Google Play'
                        : 'Pangaea Store · Cosmetics & Supporter QoL (Non-Pay-to-Win)'
                      : node.label
                }
                style={{
                  left: `calc(50% + ${x}px)`,
                  top: `calc(50% + ${y}px)`,
                  transform: 'translate(-50%, -50%)',
                  ...orbitalNodeSizeStyle,
                }}
                className={`group absolute z-10 flex items-center justify-center focus:outline-none ${
                  isNodeDisabled ? 'cursor-not-allowed opacity-55' : 'cursor-pointer'
                }`}
              >
                <div
                  style={{
                    background: isNodeDisabled
                      ? 'radial-gradient(circle at 34% 26%, #24262B 0%, #15161A 68%, #0C0D10 100%)'
                      : isAstralWebNode
                        ? 'radial-gradient(circle at 34% 26%, #392352 0%, #1E122C 68%, #0F0918 100%)'
                        : isStoreNode
                          ? 'radial-gradient(circle at 34% 26%, #452F1E 0%, #24180F 68%, #120C08 100%)'
                          : 'radial-gradient(circle at 34% 26%, #2B323E 0%, #191E26 68%, #0F1218 100%)',
                    imageRendering: 'pixelated',
                  }}
                  className={`relative w-full h-full p-1 sm:p-2 rounded-full border-2 ring-2 ring-[#090B0E] shadow-[0_10px_24px_rgba(0,0,0,0.88),inset_0_1px_2px_rgba(246,224,179,0.22)] flex items-center justify-center transition-transform duration-150 pixelated ${
                    isNodeDisabled
                      ? 'border-slate-500/50 grayscale'
                      : `group-hover:scale-110 group-active:scale-95 ${
                          isAstralWebNode
                            ? 'border-fuchsia-300/85 group-hover:border-fuchsia-200'
                            : isStoreNode
                              ? 'border-[#C59B52] group-hover:border-[#FEF08A]'
                              : 'border-[#9E7636]/90 group-hover:border-[#F6E2B3]'
                        }`
                  }`}
                >
                  {renderOrbitalMenuIcon(node.iconKind, isCompactNode)}
                  {isNodeDisabled && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-1.5 -right-1.5 w-[20px] h-[20px] rounded-full bg-[#12161E] border border-slate-400/70 text-slate-200 flex items-center justify-center shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
                    >
                      <Lock className="w-2.5 h-2.5" />
                    </span>
                  )}
                  {isAstralWebNode && (availableLoomPoints > 0 || unlockedAstralNodeCount > 0) && (
                    <span
                      aria-label={
                        availableLoomPoints > 0
                          ? `${availableLoomPoints} Astral Points available`
                          : `${unlockedAstralNodeCount} Loom stars attuned`
                      }
                      className={`absolute -top-1.5 -right-1.5 min-w-[20px] h-[20px] px-1 rounded-full border text-[9px] font-mono font-extrabold tabular-nums flex items-center justify-center shadow-[0_2px_8px_rgba(0,0,0,0.9)] ${
                        availableLoomPoints > 0
                          ? 'bg-amber-500 border-amber-200 text-slate-950'
                          : 'bg-[#24103B] border-fuchsia-300 text-fuchsia-100'
                      }`}
                    >
                      {availableLoomPoints > 0 ? `+${availableLoomPoints}` : unlockedAstralNodeCount}
                    </span>
                  )}
                </div>

                <span
                  className={`absolute ${labelHorizontalPosCls} ${
                    placeLabelAbove ? 'bottom-full mb-1 sm:mb-1.5' : 'top-full mt-1 sm:mt-1.5'
                  } rpg-chip-stone px-1.5 sm:px-2 py-[1px] text-[9.5px] sm:text-xs font-semibold tracking-tight whitespace-nowrap max-w-[100px] sm:max-w-none truncate transition-colors shadow-[0_4px_12px_rgba(0,0,0,0.88)] ${
                    isNodeDisabled
                      ? 'text-slate-400'
                      : 'text-[#F6E2B3] group-hover:text-[#FEF08A]'
                  }`}
                >
                  {isNodeDisabled ? 'Store (Mobile)' : node.label}
                </span>
              </button>
            );
          })}
        </div>
        )}
        </div>
      </div>
    </div>
  );
}
