import { useEffect, useState } from 'react';
import {
  Check,
  Compass,
  Lock,
  RotateCcw,
  Sparkles,
  Trophy,
  Wifi,
  Wrench,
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
import { BiomeDefinition, getBiomeThreatInfo } from '../data/worldData';
import { WORLD_EVENT_CURRENCY_NAME } from '../data/worldEventData';
import { computeAstralLoomBonuses } from '../data/zodiacAstralLoomData';
import { HeroBuildState } from '../types/game';
import { SpriteManager } from '../utils/SpriteManager';
import { SpriteKey } from '../utils/pixelSprites';
import { preloadHdUiIconSheets } from '../utils/sprites/hdUiIcons';
import { useResolvedUiLayout } from '../utils/uiLayoutSettings';
import { soundFx } from '../utils/soundFx';
import { CompactBuffsPill } from './hud/TopVitalsPanel';
import { PixelSprite } from './PixelSprite';
import {
  PixelAetherMarkIcon,
  PixelAstralWebIcon,
  PixelAtlasMapIcon,
  PixelBackpackIcon,
  PixelBossSkullIcon,
  PixelCogIcon,
  PixelDeckCardsIcon,
  PixelEncyclopaediaIcon,
  PixelEquipmentIcon,
  PixelExitGateIcon,
  PixelExitSaveIcon,
  PixelFloppyIcon,
  PixelGalleonShipIcon,
  PixelGoldCoinIcon,
  PixelLineageCrestIcon,
  PixelPetIcon,
  PixelPortAnchorIcon,
  PixelRuneCrestIcon,
  PixelScrollQuillIcon,
  PixelSkillsStaffScrollIcon,
  PixelSoulFlameIcon,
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

function renderOrbitalMenuIcon(kind: OrbitalIconKind) {
  const iconCls =
    'w-8 h-8 sm:w-11 sm:h-11 object-contain pixelated drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]';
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

  const activeHeroSprite = SpriteManager.resolveActiveSprite(hero) as SpriteKey;
  const soulsTotal = hero.souls ?? 150;
  const isTier10Endgame = hero.tier >= 10;
  const loomBonuses = computeAstralLoomBonuses(hero);
  const unlockedAstralNodeCount = loomBonuses.unlockedStarCount;
  const availableLoomPoints = loomBonuses.availablePoints;
  const reapedSoulsCount = forgeEndgame?.reapedSouls ?? 0;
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

  const threatInfo = currentBiome ? getBiomeThreatInfo(currentBiome, hero.tier) : null;
  const isSafeZone = Boolean(subLocationLabel?.startsWith('Safe Zone') || activeTownName);
  const hasBottomContextStrip = Boolean(
    currentBiome ||
      subLocationLabel ||
      gauntletFloorHud ||
      themedZoneHud ||
      activeTownName ||
      devModeActive
  );

  // Orbital geometry computed from both viewport dimensions and the active UI Device Profile
  const isNarrowWidth = uiLayout.isMobile || viewport.w < 640;
  const isTabletProfile = !isNarrowWidth && (uiLayout.isTablet || viewport.w < 1024);
  const isShortHeight = viewport.h < 620;
  const isCompactRadius = isNarrowWidth || isShortHeight;

  const horizontalMargin = isNarrowWidth ? 98 : isTabletProfile ? 128 : 148;
  const orbitRadiusX = isNarrowWidth
    ? Math.max(108, Math.min(162, Math.floor((viewport.w - horizontalMargin) / 2)))
    : isTabletProfile
      ? Math.max(142, Math.min(188, Math.floor((viewport.w - horizontalMargin) / 2)))
      : Math.max(156, Math.min(216, Math.floor((viewport.w - horizontalMargin) / 2)));

  const reservedTopH = isNarrowWidth ? 148 : 96;
  const reservedBottomH = hasBottomContextStrip ? (isNarrowWidth ? 92 : 70) : 16;
  const stageVerticalOverhang = isNarrowWidth ? 112 : 140;
  const maxOrbitYFromViewport = Math.floor(
    (viewport.h - reservedTopH - reservedBottomH - stageVerticalOverhang) / 2
  );
  const orbitRadiusY = isNarrowWidth
    ? Math.max(108, Math.min(172, maxOrbitYFromViewport))
    : isTabletProfile
      ? Math.max(130, Math.min(188, maxOrbitYFromViewport))
      : Math.max(142, Math.min(208, maxOrbitYFromViewport));

  const stageWidth = Math.min(
    viewport.w - 8,
    orbitRadiusX * 2 + (isNarrowWidth ? 92 : 136)
  );
  const stageHeight = orbitRadiusY * 2 + stageVerticalOverhang;

  const centerHubDiameter = isCompactRadius
    ? (orbitRadiusY < 138 ? 86 : 102)
    : isTabletProfile
      ? 134
      : (orbitRadiusY < 176 ? 140 : 160);
  const centerSpriteSize = Math.round(centerHubDiameter * 0.72);
  const orbitalNodeSizeCls = isNarrowWidth
    ? 'w-[48px] h-[48px]'
    : isTabletProfile
      ? 'w-[60px] h-[60px]'
      : 'w-[54px] h-[54px] sm:w-[70px] sm:h-[70px]';

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0B090A]/88 backdrop-blur-[4px] flex flex-col justify-between p-3 sm:p-5 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Orbital Player Hub"
    >
      {/* Top Bar: Currencies (Left) + Complete Utility Bar (Right) */}
      <div className="w-full max-w-7xl mx-auto z-50 flex flex-wrap items-center justify-between gap-2.5 shrink-0 pointer-events-auto">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <PangaeaLogo size="badge" className="hidden sm:block" />
          <div
            aria-label="Player Currencies"
            className="rpg-frame-stone rounded-xl px-3 py-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 min-w-0 text-xs font-mono tabular-nums shadow-lg"
          >
            <span className="inline-flex items-center gap-1.5 text-[#F6E2B3] font-bold">
              <PixelGoldCoinIcon className="w-4 h-4 shrink-0 pixelated" />
              <span>{hero.gold.toLocaleString()}</span>
              <span className="text-[10px] uppercase tracking-wider text-[#D4A24C]/90 font-semibold">
                Gold
              </span>
            </span>
            <span className="text-white/20" aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1.5 text-[#E9D5FF] font-bold">
              <PixelSoulFlameIcon className="w-4 h-4 shrink-0 pixelated" />
              <span>{soulsTotal.toLocaleString()}</span>
              <span className="text-[10px] uppercase tracking-wider text-[#C084FC]/90 font-semibold">
                Souls
              </span>
            </span>
            <span className="text-white/20" aria-hidden="true">·</span>
            <span
              title="Aether Marks — Spend at the Aether Reliquary inside Wing of Famine (The Pale Bastion)"
              className="inline-flex items-center gap-1.5 text-rose-200 font-bold cursor-help"
            >
              <PixelAetherMarkIcon className="w-4 h-4 shrink-0 pixelated" />
              <span>{(hero.eventCurrency ?? 0).toLocaleString()}</span>
              <span className="text-[10px] uppercase tracking-wider text-rose-300/90 font-semibold">
                {WORLD_EVENT_CURRENCY_NAME}
              </span>
            </span>
            <span className="text-white/20" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onSelectTab('item_bag')}
              title="View Boss & Raid Runes in Inventory"
              className="inline-flex items-center gap-1.5 text-amber-200 hover:text-white font-bold cursor-pointer hover:underline"
            >
              <PixelRuneCrestIcon className="w-4 h-4 shrink-0 pixelated" />
              <span>{hero.bossRunes ?? 0}</span>
              <span className="text-[10px] uppercase tracking-wider text-amber-300/85 font-semibold">
                Boss
              </span>
              <span className="text-white/25">/</span>
              <span>{hero.raidRunes ?? 0}</span>
              <span className="text-[10px] uppercase tracking-wider text-cyan-300/85 font-semibold">
                Raid
              </span>
            </button>
            {isTier10Endgame && (
              <>
                <span className="text-white/20" aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenDeathsLedger?.();
                  }}
                  title="Open Death's Soul-Reaping Ledger"
                  className="inline-flex items-center gap-1.5 text-slate-200 hover:text-white font-bold cursor-pointer hover:underline"
                >
                  <PixelSoulFlameIcon className="w-4 h-4 shrink-0 pixelated" />
                  <span>{reapedSoulsCount.toLocaleString()}</span>
                  <span className="text-[10px] uppercase tracking-wider text-slate-300/90 font-semibold">
                    Reaped
                  </span>
                </button>
                <span className="text-white/20" aria-hidden="true">·</span>
                <span
                  title="Stygian Shards — Earned from Tier 10+ Endgame Rifts & Bosses"
                  className="inline-flex items-center gap-1.5 text-fuchsia-200 font-bold"
                >
                  <PixelStygianRiftIcon className="w-4 h-4 shrink-0 pixelated" />
                  <span>{(forgeEndgame?.stygianShards ?? 0).toLocaleString()}</span>
                  <span className="text-[10px] uppercase tracking-wider text-fuchsia-300/90 font-semibold">
                    Shards
                  </span>
                </span>
                {onOpenDeathsLedger && (
                  <>
                    <span className="text-white/20" aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenDeathsLedger();
                      }}
                      title="Open Death's Ledger"
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] border border-amber-400/45 bg-[#1B1418]/90 hover:border-amber-300 text-[#F6E2B3] hover:text-white font-bold cursor-pointer transition-colors"
                    >
                      <PixelBossSkullIcon className="w-4 h-4 shrink-0 pixelated" />
                      <span className="text-[10px] uppercase tracking-wider">Death&apos;s Ledger</span>
                      <span className="text-[10px] text-amber-300 font-extrabold">
                        ({reapedSoulsCount.toLocaleString()})
                      </span>
                    </button>
                  </>
                )}
                {hasLiveRift && onOpenStygianRift && (
                  <>
                    <span className="text-white/20" aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenStygianRift();
                      }}
                      title="Enter Active Stygian Soul-Rift"
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[4px] border border-fuchsia-400/75 bg-fuchsia-950/75 text-fuchsia-200 hover:text-white font-bold cursor-pointer animate-pulse motion-reduce:animate-none"
                    >
                      <PixelStygianRiftIcon className="w-4 h-4 shrink-0 pixelated" />
                      <span className="text-[10px] uppercase tracking-wider">Rift Active</span>
                    </button>
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* Top-Right Utility Cluster: Quests, Atlas, Shrines, Ranks, Seasonal, Ports, Feats, Discord, Options, Co-Op, Save, Exit & Close */}
        <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2 shrink-0 ml-auto">
          {onOpenQuestLog && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenQuestLog();
              }}
              aria-label="Open Campaign Quest Log"
              title="Campaign Quest Log & Tracked Objectives"
              className={`relative min-h-[42px] min-w-[42px] px-2.5 sm:px-3 py-1.5 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                hasReadyTurnIn
                  ? 'rpg-btn-sage border-emerald-300 text-emerald-100'
                  : needsForgeStart
                    ? 'rpg-btn-bronze border-amber-400 text-[#110E0B]'
                    : 'rpg-btn-stone text-teal-200 hover:text-white'
              }`}
            >
              <PixelScrollQuillIcon className="w-4 h-4 shrink-0 pixelated" />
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
            className="min-h-[42px] min-w-[42px] px-2.5 sm:px-3 py-1.5 rounded-lg rpg-btn-stone text-[#F6E2B3] hover:text-[#FEF08A] flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <PixelAtlasMapIcon className="w-4 h-4 shrink-0 pixelated" />
            <span className="hidden md:inline">World Atlas</span>
            <span className="md:hidden text-[11px]">Atlas</span>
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
              className={`min-h-[42px] min-w-[42px] px-2.5 sm:px-3 py-1.5 rounded-lg rpg-btn-stone border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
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
              className="min-h-[42px] min-w-[42px] px-2.5 sm:px-3 py-1.5 rounded-lg rpg-btn-stone border border-amber-400/50 text-[#FDE68A] hover:text-white flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Trophy className="w-3.5 h-3.5 shrink-0 text-amber-300" />
              <span className="hidden md:inline">Leaderboards</span>
              <span className="md:hidden text-[11px]">Ranks</span>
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
              className={`min-h-[42px] min-w-[42px] px-2.5 sm:px-3 py-1.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${primarySeasonalEvent.def.badgeBgClass} ${primarySeasonalEvent.def.borderClass} ${primarySeasonalEvent.def.badgeTextClass} hover:brightness-115`}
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
              className="min-h-[42px] min-w-[42px] px-2.5 sm:px-3 py-1.5 rounded-lg rpg-btn-stone text-[#7DD3FC] hover:text-white flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              {currentPortName ? (
                <PixelGalleonShipIcon className="w-4 h-4 shrink-0 pixelated" />
              ) : (
                <PixelPortAnchorIcon className="w-4 h-4 shrink-0 pixelated" />
              )}
              <span>{currentPortName ? 'Set Sail' : 'Ports'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onSelectTab('bounties')}
            aria-label="Open Achievements"
            title="Achievements & Bounties"
            className="min-h-[42px] min-w-[42px] px-2.5 sm:px-3 py-1.5 rounded-lg rpg-btn-stone text-[#F6E2B3] hover:text-[#FEF08A] flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <PixelTrophyIcon className="w-4 h-4 shrink-0 pixelated" />
            <span className="hidden md:inline">Achievements</span>
            <span className="md:hidden text-[11px]">Feats</span>
          </button>

          <a
            href={DISCORD_INVITE_URL}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => soundFx.playUiConfirm()}
            aria-label="Join the Pangaea Discord Community"
            title="Join Discord"
            className="min-h-[42px] min-w-[42px] px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#1A1F38]/90 hover:bg-[#232A4B] border border-[#5865F2]/65 hover:border-[#8EA1E1] text-[#E0E7FF] hover:text-white flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <DiscordLogoMark className="w-4 h-4 shrink-0 text-[#8EA1E1]" />
            <span className="hidden sm:inline">Discord</span>
          </a>

          {onOpenOptions && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenOptions();
              }}
              aria-label="Open Options"
              title="Options, Audio, Graphics, Reset & Controls"
              className="min-h-[42px] min-w-[42px] px-2.5 sm:px-3 py-1.5 rounded-lg rpg-btn-stone text-[#F6E2B3] hover:text-[#FEF08A] flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <PixelCogIcon className="w-4 h-4 shrink-0 pixelated" />
              <span className="hidden sm:inline">Options</span>
            </button>
          )}

          {onOpenMultiplayer && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenMultiplayer();
              }}
              aria-label="Open Multiplayer"
              title="Multiplayer P2P Co-Op"
              className={`min-h-[42px] min-w-[42px] px-2.5 sm:px-3 py-1.5 rounded-lg border flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                multiplayerConnected
                  ? 'bg-emerald-950/85 border-emerald-400/70 text-emerald-200 hover:text-white'
                  : 'bg-[#0D1A2B]/95 hover:bg-[#132640] border-cyan-400/50 hover:border-cyan-300 text-cyan-100 hover:text-white'
              }`}
            >
              <Wifi
                className={`w-4 h-4 shrink-0 ${
                  multiplayerConnected ? 'text-emerald-400' : 'text-cyan-300'
                }`}
              />
              <span>{multiplayerLabel || '2P Co-Op'}</span>
            </button>
          )}

          {onManualSave && (
            <button
              type="button"
              onClick={handleSaveClick}
              aria-label="Save Game Now"
              title="Manual Save (Floppy Disk)"
              className={`min-h-[42px] min-w-[42px] px-2.5 sm:px-3 py-1.5 rounded-lg flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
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
              <span>{savedFlash ? 'Saved' : 'Save'}</span>
            </button>
          )}

          {onExitToTitle &&
            (!confirmExit ? (
              <button
                type="button"
                onClick={() => setConfirmExit(true)}
                aria-label="Save and Exit to Title"
                title="Save & Exit to Title Screen"
                className="min-h-[42px] min-w-[42px] px-2.5 sm:px-3 py-1.5 rounded-lg bg-rose-950/75 hover:bg-rose-900/85 border border-rose-400/55 text-rose-200 hover:text-white flex items-center justify-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <PixelExitSaveIcon className="w-4 h-4 shrink-0 pixelated" />
                <span className="hidden sm:inline">Exit</span>
              </button>
            ) : (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmExit(false);
                    onExitToTitle();
                  }}
                  className="min-h-[42px] px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  Save &amp; Exit
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmExit(false)}
                  aria-label="Cancel Exit"
                  className="min-h-[42px] px-2 py-1.5 rounded-lg rpg-btn-stone text-xs text-[#CBD5E1] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ))}

          <button
            type="button"
            onClick={onClose}
            aria-label="Exit Player Menu"
            title="Close Menu"
            className="w-11 h-11 min-h-[44px] min-w-[44px] rounded-full rpg-close-circle flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Circular Orbital Hub Stage (10 evenly-spaced nodes around central STATUS medallion) */}
      <div className="flex-1 flex items-center justify-center py-2 sm:py-3">
        <div
          className="relative flex items-center justify-center pointer-events-auto select-none shrink-0 overflow-visible"
          style={{
            width: stageWidth,
            height: stageHeight,
          }}
        >
          {/* Subtle Decorative Chiseled Orbit Ring */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full border border-[#D4A24C]/25 shadow-[inset_0_0_40px_rgba(212,162,76,0.06),0_0_48px_rgba(0,0,0,0.45)]"
            style={{
              width: orbitRadiusX * 2,
              height: orbitRadiusY * 2,
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute rounded-full border border-dashed border-[#94A3B8]/18"
            style={{
              width: orbitRadiusX * 2 - 22,
              height: orbitRadiusY * 2 - 22,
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
                  'radial-gradient(circle at 36% 24%, #4B3D30 0%, #241D18 64%, #110E0C 100%)',
                imageRendering: 'pixelated',
              }}
              className="group relative rounded-full border-[3px] border-[#D4A24C] hover:border-[#FEF08A] ring-2 ring-[#38BDF8]/30 hover:ring-[#FEF08A]/70 shadow-[0_0_42px_rgba(212,162,76,0.3),0_18px_38px_rgba(0,0,0,0.92),inset_0_2px_4px_rgba(255,255,255,0.22)] hover:shadow-[0_0_54px_rgba(212,162,76,0.48),0_18px_38px_rgba(0,0,0,0.92)] flex items-center justify-center transition-all duration-150 hover:scale-105 active:scale-95 cursor-pointer focus:outline-none pixelated"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-[5px] rounded-full border border-[#38BDF8]/25 group-hover:border-[#FEF08A]/45 transition-colors"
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
              className="mt-1.5 flex flex-col items-center cursor-pointer focus:outline-none group"
            >
              <span className="px-2.5 py-[1px] rounded-[4px] border border-[#D4A24C]/55 bg-[#121620]/90 text-xs sm:text-sm font-display font-bold text-[#F6E2B3] tracking-[0.16em] group-hover:text-[#FEF08A] group-hover:border-[#FEF08A]/75 drop-shadow-[0_2px_4px_rgba(0,0,0,0.98)] whitespace-nowrap uppercase transition-colors">
                Status
              </span>
              <span className="mt-0.5 text-[10.5px] font-mono tabular-nums text-[#CBD5E1] whitespace-nowrap">
                Lv.{hero.level} · Tier {hero.tier}
              </span>
            </button>
          </div>

          {/* 10 ORBITAL SUB-MENU NODES CENTERED EXACTLY ON THE ORBIT RING */}
          {ORBITAL_NODES.map((node) => {
            const rad = (node.angleDeg * Math.PI) / 180;
            const x = Math.round(Math.cos(rad) * orbitRadiusX);
            const y = Math.round(Math.sin(rad) * orbitRadiusY);
            const placeLabelAbove = node.angleDeg < 0 || node.angleDeg > 180;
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
                }}
                className={`group absolute z-10 ${orbitalNodeSizeCls} flex items-center justify-center focus:outline-none ${
                  isNodeDisabled ? 'cursor-not-allowed opacity-55' : 'cursor-pointer'
                }`}
              >
                <div
                  style={{
                    background: isNodeDisabled
                      ? 'radial-gradient(circle at 34% 26%, #2A2A2E 0%, #17171B 68%, #0E0E11 100%)'
                      : isAstralWebNode
                        ? 'radial-gradient(circle at 34% 26%, #3D235C 0%, #1F1230 68%, #10091A 100%)'
                        : isStoreNode
                          ? 'radial-gradient(circle at 34% 26%, #523426 0%, #2A1914 68%, #150C0A 100%)'
                          : 'radial-gradient(circle at 34% 26%, #4A4039 0%, #26201C 68%, #151210 100%)',
                    imageRendering: 'pixelated',
                  }}
                  className={`relative w-full h-full p-1.5 sm:p-2 rounded-full border-2 ring-2 ring-[#090708] shadow-[0_10px_24px_rgba(0,0,0,0.88),inset_0_1px_2px_rgba(255,255,255,0.22)] flex items-center justify-center transition-transform duration-150 pixelated ${
                    isNodeDisabled
                      ? 'border-slate-500/50 grayscale'
                      : `group-hover:scale-110 group-active:scale-95 ${
                          isAstralWebNode
                            ? 'border-fuchsia-300/90 group-hover:border-fuchsia-200'
                            : isStoreNode
                              ? 'border-amber-300/90 group-hover:border-amber-200'
                              : 'border-[#C4B5A3]/90 group-hover:border-[#F6E2B3]'
                        }`
                  }`}
                >
                  {renderOrbitalMenuIcon(node.iconKind)}
                  {isNodeDisabled && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-1.5 -right-1.5 w-[20px] h-[20px] rounded-full bg-[#151822] border border-slate-400/70 text-slate-200 flex items-center justify-center shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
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
                  className={`absolute left-1/2 -translate-x-1/2 ${
                    placeLabelAbove ? 'bottom-full mb-1.5 sm:mb-2' : 'top-full mt-1.5 sm:mt-2'
                  } rpg-chip-stone px-1.5 sm:px-2 py-[2px] text-[10px] sm:text-xs font-semibold tracking-tight whitespace-nowrap transition-colors shadow-[0_4px_12px_rgba(0,0,0,0.85)] ${
                    isNodeDisabled
                      ? 'text-slate-400'
                      : 'text-[#F5F5F4] group-hover:text-[#F6E2B3]'
                  }`}
                >
                  {isNodeDisabled ? 'Store (Mobile)' : node.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Location, Active Buffs & Zone/Town/Spire Controls Strip */}
      {hasBottomContextStrip ? (
        <div className="w-full max-w-7xl mx-auto z-40 shrink-0 pointer-events-auto flex flex-wrap items-center justify-center gap-2">
          {currentBiome && (
            <div className="rpg-frame-stone rounded-xl px-3 py-1.5 flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono shadow-lg">
              <span className="font-display font-bold text-[#F6E2B3] tracking-wide">
                {currentBiome.countryLabel}
              </span>
              {subLocationLabel && (
                <span
                  className={`rpg-chip-stone px-1.5 py-0.5 text-[10px] whitespace-nowrap ${
                    isSafeZone
                      ? 'border-emerald-400/75 text-emerald-200 font-bold'
                      : 'border-teal-400/60 text-teal-200'
                  }`}
                >
                  {subLocationLabel}
                </span>
              )}
              {threatInfo && (
                <span
                  title={`Biome Threat: ${threatInfo.label} — ${threatInfo.description}`}
                  className={`rpg-chip-stone px-1.5 py-0.5 text-[10px] whitespace-nowrap cursor-help ${threatInfo.badgeClass}`}
                >
                  {threatInfo.label}
                </span>
              )}
            </div>
          )}

          <CompactBuffsPill hero={hero} popoverDirection="up" />

          {gauntletFloorHud && (
            <div className="rpg-frame-stone rounded-xl border border-purple-400/55 bg-[#120B24]/92 px-3 py-1.5 flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono shadow-lg">
              <span className="font-bold text-[#F6E2B3] tabular-nums">
                Spire F{gauntletFloorHud.floor} · {gauntletFloorHud.blueprintName}
              </span>
              <span
                className="px-1.5 py-0.5 rounded-[3px] font-bold border text-[9px] uppercase tracking-wider"
                style={{
                  color: gauntletFloorHud.modifierAccentHex,
                  borderColor: `${gauntletFloorHud.modifierAccentHex}66`,
                  backgroundColor: `${gauntletFloorHud.modifierAccentHex}18`,
                }}
              >
                {gauntletFloorHud.modifierLabel}
              </span>
              <span
                className={`font-bold tabular-nums ${
                  gauntletFloorHud.stairsUnlocked ? 'text-[#FDE047]' : 'text-[#FDA4AF]'
                }`}
              >
                {gauntletFloorHud.stairsUnlocked
                  ? 'Stairs Open'
                  : gauntletFloorHud.isApexBossFloor
                    ? `Apex: ${gauntletFloorHud.guardianName.split(' [')[0]}`
                    : `Guardian · ${gauntletFloorHud.remainingFoes} left`}
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  gauntletFloorHud.onExitSpire();
                }}
                className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-lg bg-[#241226] hover:bg-[#351A38] border border-rose-400/50 text-rose-200 font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <PixelExitGateIcon className="w-3.5 h-3.5 shrink-0" />
                <span>Exit Spire</span>
              </button>
            </div>
          )}

          {!gauntletFloorHud && themedZoneHud && (
            <div className="rpg-frame-stone rounded-xl border border-[#D4A24C]/45 bg-[#121016]/92 px-3 py-1.5 flex flex-wrap items-center justify-center gap-2 text-[11px] font-mono shadow-lg">
              <span
                className="px-1.5 py-0.5 rounded-[3px] font-bold border text-[9.5px] uppercase tracking-wider"
                style={{
                  color: themedZoneHud.accentHex,
                  borderColor: `${themedZoneHud.accentHex}66`,
                  backgroundColor: `${themedZoneHud.accentHex}1A`,
                }}
              >
                {themedZoneHud.tierBadge}
              </span>
              <span className="font-bold text-[#F6E2B3]">{themedZoneHud.zoneName}</span>
              <span
                className={`font-bold tabular-nums ${
                  themedZoneHud.isPeaceful
                    ? 'text-emerald-300'
                    : themedZoneHud.remainingFoes === 0
                      ? 'text-teal-300'
                      : 'text-[#FDE68A]'
                }`}
              >
                {themedZoneHud.isPeaceful
                  ? 'Sanctuary'
                  : themedZoneHud.remainingFoes === 0
                    ? 'Cleared'
                    : `${themedZoneHud.remainingFoes} foes${
                        themedZoneHud.bossAlive
                          ? ' · Boss'
                          : themedZoneHud.championAlive
                            ? ' · Champ'
                            : ''
                      }`}
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  themedZoneHud.onOpenWaypoints();
                }}
                className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-lg bg-[#0B2230] hover:bg-[#113144] border border-sky-400/55 text-sky-200 font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Compass className="w-3.5 h-3.5 shrink-0" />
                <span>Waypoints</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  themedZoneHud.onReturnToTownHub();
                }}
                className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-lg bg-[#0B2620] hover:bg-[#113830] border border-teal-400/55 text-teal-200 font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <PixelExitGateIcon className="w-3.5 h-3.5 shrink-0" />
                <span>Town</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  themedZoneHud.onResetZoneInstance();
                }}
                className="inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-lg bg-[#1F1A18] hover:bg-[#2E2520] border border-[#D4A24C]/40 text-[#F6E2B3] font-bold transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                <span>Reset</span>
              </button>
            </div>
          )}

          {!gauntletFloorHud && activeTownName && onExitTown && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {onOpenTownWaystone && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenTownWaystone();
                  }}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg rpg-btn-stone border border-cyan-400/60 text-xs font-mono font-bold text-cyan-200 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <PixelStygianRiftIcon className="w-3.5 h-3.5 shrink-0" />
                  <span>Waystone</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onExitTown();
                }}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg rpg-btn-stone border border-teal-400/60 text-xs font-mono font-bold text-teal-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                <PixelExitGateIcon className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {activeTownName === 'The Pale Bastion' || activeTownName === 'The Astral Spire'
                    ? 'Exit Realm'
                    : 'Exit Town'}
                </span>
              </button>
            </div>
          )}

          {devModeActive && onOpenDevMode && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenDevMode();
              }}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg rpg-btn-stone border border-emerald-400/60 text-xs font-mono font-bold text-emerald-200 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Wrench className="w-3.5 h-3.5 shrink-0 text-[#D4A24C]" />
              <span>DEV Toolkit</span>
            </button>
          )}
        </div>
      ) : (
        <div className="h-1 shrink-0" aria-hidden="true" />
      )}
    </div>
  );
}
