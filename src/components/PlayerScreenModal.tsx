import { useEffect, useState } from 'react';
import {
  Check,
  ChevronLeft,
  X,
} from '@/src/components/LucideIcons';
import { WORLD_EVENT_CURRENCY_NAME } from '../data/worldEventData';
import { PLAYER_TITLE_CATALOG } from '../data/seasonalEventsData';
import type { LocalForgeEndgameSave, StygianRiftState } from '../data/forgeEndgameData';
import {
  ARCHETYPE_TREES,
  ArchetypeId,
} from '../data/classData';
import { BiomeDefinition, BiomeId, MapTileCell, WorldPort } from '../data/worldData';
import type { ResolvedSeasonalEvent } from '../data/seasonalEventsData';
import {
  ClassAscensionId,
  CrownAccessoryId,
  DuelistDeckPreset,
  EquipmentSlot,
  HeroBuildState,
  HeroSpriteSkinId,
  MonkMasteryBranchId,
  RaidConsumableTier,
  RaidIntensity,
  RoamingEntity,
  SupportRuneId,
  SwordDancerMasteryBranchId,
} from '../types/game';
import { getAscensionDef, getEffectiveAscensionId } from '../data/ascensionData';
import { SpriteManager } from '../utils/SpriteManager';
import { ActiveWorldMapId } from '../utils/saveSystem';
import type { ImmortalId, OuterRealmId, OuterRealmProgressState } from '../data/realmImmortalData';
import type { ThroneRealmId } from '../data/realmThemes';
import type { PremiumStoreProduct } from '../data/premiumStoreData';
import type { PurchaseProductResult } from '../utils/playBillingBridge';
import { SpriteKey } from '../utils/pixelSprites';
import { PixelSprite } from './PixelSprite';
import {
  PixelAetherMarkIcon,
  PixelAstralWebIcon,
  PixelAtlasMapIcon,
  PixelBackpackIcon,
  PixelDeckCardsIcon,
  PixelEncyclopaediaIcon,
  PixelEquipmentIcon,
  PixelFloppyIcon,
  PixelGoldCoinIcon,
  PixelLineageCrestIcon,
  PixelPetIcon,
  PixelRuneCrestIcon,
  PixelSkillsStaffScrollIcon,
  PixelSoulFlameIcon,
  PixelStoreStallIcon,
  PixelStygianRiftIcon,
  PixelTrophyIcon,
  PixelWardrobeArmorIcon,
} from './PixelUiIcons';
import { AppearanceView } from './AppearanceView';
import { ArtSpecView } from './ArtSpecView';
import { ZodiacAstralLoomView } from './ZodiacAstralLoomView';
import { AchievementsSubTab, BountyBoardView } from './BountyBoardView';
import { ClassLineageView } from './ClassLineageView';
import { CombatSpecView } from './CombatSpecView';
import { BagConsumableType, ConsumablesBagView } from './ConsumablesBagView';
import { DeckBuilderView } from './DeckBuilderView';
import {
  EncyclopaediaFocusTarget,
  EncyclopaediaReturnContext,
  EncyclopaediaView,
} from './EncyclopaediaView';
import { HeroStatusView } from './HeroStatusView';
import { LootVaultView } from './LootVaultView';
import { PetsTabView } from './PetsTabView';
import {
  MenuGauntletFloorContext,
  MenuThemedZoneContext,
  PlayerRadialMenu,
} from './PlayerRadialMenu';
import { PremiumStoreView } from './PremiumStoreView';
import { SkillLoadoutView } from './SkillLoadoutView';
import { PangaeaLogo } from './PangaeaLogo';
import { WorldAtlasView } from './WorldAtlasView';
import { ActivityLoadoutQuickBar } from './ActivityLoadoutQuickBar';
import { useResolvedUiLayout } from '../utils/uiLayoutSettings';
import type { ActivityLoadoutId } from '../types/game';
import type { ApplyActivityLoadoutResult } from '../utils/activityLoadouts';

export type PlayerMenuTab =
  | 'menu'
  | 'status'
  | 'appearance'
  | 'loadout'
  | 'equipment'
  | 'item_bag'
  | 'skills'
  | 'pets'
  | 'deck_builder'
  | 'bounties'
  | 'event_shop'
  | 'atlas'
  | 'art'
  | 'combat'
  | 'encyclopaedia'
  | 'astral_web';

interface PlayerScreenModalProps {
  isOpen: boolean;
  activeTab: PlayerMenuTab;
  setActiveTab: (tab: PlayerMenuTab) => void;
  onClose: () => void;
  hero: HeroBuildState;
  bloodMageUnlocked?: boolean;
  mapGrid: MapTileCell[][];
  fogGrid: number[][];
  heroPos: { x: number; y: number };
  entities: RoamingEntity[];
  activeMapId?: ActiveWorldMapId;
  worldMapGrid?: MapTileCell[][];
  worldFogGrid?: number[][];
  worldHeroPos?: { x: number; y: number };
  greeceMapGrid?: MapTileCell[][];
  greeceFogGrid?: number[][];
  greeceHeroPos?: { x: number; y: number };
  onChangeArchetype: (archetype: ArchetypeId) => void;
  onSelectAscension?: (ascId: ClassAscensionId) => void;
  onToggleInheritedSkill: (skillId: string) => void;
  onSetEchoSlot?: (slotIndex: 0 | 1, echoId: string | 'swap') => void;
  onToggleActiveSkill: (skillId: string) => void;
  onUpgradeSkillSoulRank?: (skillId: string) => void;
  onApplySkillLoadout?: (
    skillIds: string[],
    targetArchetype?: ArchetypeId,
    targetAscensionId?: ClassAscensionId | null
  ) => void;
  onAssignEquipmentSlot: (slot: EquipmentSlot, instanceId: string | null) => void;
  onSaveActivityLoadout?: (presetId: ActivityLoadoutId) => void;
  onApplyActivityLoadout?: (presetId: ActivityLoadoutId) => ApplyActivityLoadoutResult | void;
  onSalvageLootItem: (instanceId: string) => void;
  forgeEndgame?: LocalForgeEndgameSave;
  activeStygianRift?: StygianRiftState | null;
  inventoryCapacity?: number;
  onForgeAndSocketRune?: (slot: EquipmentSlot, runeId: string) => void;
  onUnsocketRune?: (slot: EquipmentSlot) => void;
  onUnlockSkillSupportSocket?: (skillId: string) => void;
  onSocketSkillSupportRune?: (
    skillId: string,
    socketIndex: number,
    runeId: SupportRuneId | null
  ) => void;
  onToggleLoomNode?: (nodeId: string) => void;
  onSocketHoroscope?: (slotIndex: number, horoscopeId: string | null) => void;
  onResetAstralLoom?: () => void;
  onOpenTaweretGuide?: () => void;
  onOpenDeathsLedger?: () => void;
  onOpenStygianRift?: () => void;
  onEquipSpriteSkin: (skinId: HeroSpriteSkinId) => void;
  onEquipCrownAccessory: (crownId: CrownAccessoryId) => void;
  currentPort: WorldPort | undefined;
  onSailToBiomePort: (biomeId: BiomeId) => boolean | void;
  onTeleportToTown?: (townId: string) => void;
  onChallengeBoss?: (bossId: string) => void;
  onUseOverworldPotion: () => void;
  onUseConsumable: (type: BagConsumableType) => void;
  onActivateRaidRune?: () => void;
  onActivateBossRune?: () => void;
  onSummonRaid?: (
    bossId: string,
    targetTier: RaidConsumableTier,
    runeTier: RaidConsumableTier
  ) => void;
  onResumeRaid?: (bossId: string) => void;
  onSetRaidIntensity?: (intensity: RaidIntensity) => void;
  onUnlockSubClass: (subClassId: string, cost: number) => void;
  onUnlockSpecialisation: (specId: string) => void;
  onEquipSpecialisation: (specId: string | null) => void;
  onSelectMonkMastery?: (branchId: MonkMasteryBranchId) => void;
  onSelectSwordDancerMastery?: (branchId: SwordDancerMasteryBranchId) => void;
  onClaimBounty: (bountyId: string) => void;
  onRefreshBounties: () => void;
  onPurchaseWorldEventReward?: (offerId: string) => void;
  onGrantStorePurchase?: (product: PremiumStoreProduct, receipt: PurchaseProductResult) => void;
  onRestoreStorePurchases?: (restoredSkus: string[], message: string) => void;
  encyclopaediaFocus?: EncyclopaediaFocusTarget | null;
  onOpenEncyclopaedia?: (focus: Omit<EncyclopaediaFocusTarget, 'requestKey'>) => void;
  onInspectSkillInEncyclopaedia?: (skillId: string, returnTo: EncyclopaediaReturnContext) => void;
  onReturnFromEncyclopaedia?: (returnTo: EncyclopaediaReturnContext) => void;
  onClearEncyclopaediaFocus?: () => void;
  onSaveDuelistDeckPreset?: (preset: DuelistDeckPreset) => void;
  onSelectDuelistDeck?: (presetId: string) => void;
  onChallengeDuelist?: (duelistId: string) => void;
  bountiesSubTabFocus?: { subTab: AchievementsSubTab; key: number } | null;
  onManualSave?: () => void;
  onOpenOptions?: () => void;
  onOpenMultiplayer?: () => void;
  onEquipPet?: (petId: string | null) => void;
  onRenamePet?: (petId: string, customName: string) => void;
  outerRealmProgress?: OuterRealmProgressState;
  isDevRealmsUnlocked?: boolean;
  onEnterOuterRealm?: (realmId: OuterRealmId, source: 'anchor' | 'overview') => void;
  onEnterIcelandRealm?: () => void;
  onOpenRealmThroneRoom?: (realmId: ThroneRealmId) => void;
  onOpenRealmShrines?: () => void;
  onChallengeImmortal?: (immortalId: ImmortalId) => void;
  currentBiome?: BiomeDefinition;
  subLocationLabel?: string;
  primarySeasonalEvent?: ResolvedSeasonalEvent | null;
  claimableSeasonalQuestCount?: number;
  devModeActive?: boolean;
  multiplayerLabel?: string;
  multiplayerConnected?: boolean;
  activeTownName?: string | null;
  gauntletFloorHud?: MenuGauntletFloorContext | null;
  themedZoneHud?: MenuThemedZoneContext | null;
  onOpenQuestLog?: () => void;
  onOpenLeaderboards?: () => void;
  onOpenSeasonalHub?: () => void;
  onOpenPorts?: () => void;
  onOpenDevMode?: () => void;
  onExitTown?: () => void;
  onOpenTownWaystone?: () => void;
  onOpenSoulReliquary?: () => void;
  onTravelToThingvellir?: () => void;
  onExitToTitle?: () => void;
}

const TAB_TITLES: Record<Exclude<PlayerMenuTab, 'menu'>, string> = {
  status: 'Hero Status',
  appearance: 'Wardrobe & Appearance',
  loadout: 'Specialisations',
  equipment: 'Equipment & Gear',
  item_bag: 'Inventory & Draughts',
  skills: 'Spells & Skills',
  pets: 'Companions & Pets',
  deck_builder: 'Deck Builder & Duelists',
  bounties: 'Achievements & Bounties',
  event_shop: 'Pangaea Store · Cosmetics & Supporter Shop',
  atlas: 'World Atlas',
  art: 'Art & Sprite Guide',
  combat: 'Combat Spec',
  encyclopaedia: 'Encyclopaedia',
  astral_web: 'Zodiac Astral Loom',
};

function renderTabHeaderBadge(tab: Exclude<PlayerMenuTab, 'menu'>, hero: HeroBuildState) {
  switch (tab) {
    case 'appearance':
      return <PixelWardrobeArmorIcon className="w-6 h-6" />;
    case 'equipment':
      return <PixelEquipmentIcon className="w-6 h-6" />;
    case 'item_bag':
      return <PixelBackpackIcon className="w-6 h-6" />;
    case 'skills':
      return <PixelSkillsStaffScrollIcon className="w-6 h-6" />;
    case 'pets':
      return <PixelPetIcon className="w-6 h-6" />;
    case 'deck_builder':
      return <PixelDeckCardsIcon className="w-6 h-6" />;
    case 'bounties':
      return <PixelTrophyIcon className="w-6 h-6" />;
    case 'event_shop':
      return <PixelStoreStallIcon className="w-6 h-6" />;
    case 'atlas':
      return <PixelAtlasMapIcon className="w-6 h-6" />;
    case 'loadout':
      return <PixelLineageCrestIcon className="w-6 h-6" />;
    case 'encyclopaedia':
      return <PixelEncyclopaediaIcon className="w-6 h-6" />;
    case 'astral_web':
      return <PixelAstralWebIcon className="w-6 h-6" />;
    default:
      return (
        <PixelSprite
          sprite={SpriteManager.resolveActiveSprite(hero) as SpriteKey}
          size={30}
          crownAccessory={hero.equippedCrownAccessory}
          ascensionId={getEffectiveAscensionId(hero)}
          druidForm={hero.druidForm}
          hpRatio={hero.hp / Math.max(1, hero.maxHp)}
        />
      );
  }
}

export function PlayerScreenModal({
  isOpen,
  activeTab,
  setActiveTab,
  onClose,
  hero,
  bloodMageUnlocked,
  mapGrid,
  fogGrid,
  heroPos,
  entities,
  activeMapId,
  worldMapGrid,
  worldFogGrid,
  worldHeroPos,
  greeceMapGrid,
  greeceFogGrid,
  greeceHeroPos,
  onChangeArchetype,
  onSelectAscension,
  onToggleInheritedSkill,
  onSetEchoSlot,
  onToggleActiveSkill,
  onUpgradeSkillSoulRank,
  onApplySkillLoadout,
  onAssignEquipmentSlot,
  onSaveActivityLoadout,
  onApplyActivityLoadout,
  onSalvageLootItem,
  forgeEndgame,
  activeStygianRift,
  inventoryCapacity,
  onForgeAndSocketRune,
  onUnsocketRune,
  onUnlockSkillSupportSocket,
  onSocketSkillSupportRune,
  onToggleLoomNode,
  onSocketHoroscope,
  onResetAstralLoom,
  onOpenTaweretGuide,
  onOpenDeathsLedger,
  onOpenStygianRift,
  onEquipSpriteSkin,
  onEquipCrownAccessory,
  currentPort,
  onSailToBiomePort,
  onTeleportToTown,
  onChallengeBoss,
  onUseOverworldPotion,
  onUseConsumable,
  onActivateRaidRune,
  onActivateBossRune,
  onResumeRaid,
  onSetRaidIntensity,
  onUnlockSubClass,
  onUnlockSpecialisation,
  onEquipSpecialisation,
  onSelectMonkMastery,
  onSelectSwordDancerMastery,
  onClaimBounty,
  onRefreshBounties,
  onPurchaseWorldEventReward,
  onGrantStorePurchase,
  onRestoreStorePurchases,
  encyclopaediaFocus,
  onOpenEncyclopaedia,
  onInspectSkillInEncyclopaedia,
  onReturnFromEncyclopaedia,
  onClearEncyclopaediaFocus,
  onSaveDuelistDeckPreset,
  onSelectDuelistDeck,
  onChallengeDuelist,
  bountiesSubTabFocus,
  onManualSave,
  onOpenOptions,
  onOpenMultiplayer,
  onEquipPet,
  onRenamePet,
  outerRealmProgress,
  isDevRealmsUnlocked,
  onEnterOuterRealm,
  onEnterIcelandRealm,
  onOpenRealmThroneRoom,
  onOpenRealmShrines,
  onChallengeImmortal,
  currentBiome,
  subLocationLabel,
  primarySeasonalEvent,
  claimableSeasonalQuestCount,
  devModeActive,
  multiplayerLabel,
  multiplayerConnected,
  activeTownName,
  gauntletFloorHud,
  themedZoneHud,
  onOpenQuestLog,
  onOpenLeaderboards,
  onOpenSeasonalHub,
  onOpenPorts,
  onOpenDevMode,
  onExitTown,
  onOpenTownWaystone,
  onOpenSoulReliquary,
  onTravelToThingvellir,
  onExitToTitle,
}: PlayerScreenModalProps) {
  const [savedFlash, setSavedFlash] = useState(false);
  const [isAstralPopOutFromStatus, setIsAstralPopOutFromStatus] = useState(false);
  const uiLayout = useResolvedUiLayout();
  const archetypeInfo = ARCHETYPE_TREES[hero.archetype];
  const activeAscId = getEffectiveAscensionId(hero);
  const activeAscDef = activeAscId ? getAscensionDef(activeAscId) : null;

  useEffect(() => {
    if (!isOpen || activeTab !== 'status') {
      setIsAstralPopOutFromStatus(false);
    }
  }, [isOpen, activeTab]);

  useEffect(() => {
    if (!isOpen || activeTab === 'menu' || isAstralPopOutFromStatus) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, activeTab, isAstralPopOutFromStatus, onClose]);

  if (!isOpen) return null;

  if (activeTab === 'menu') {
    return (
      <PlayerRadialMenu
        isOpen={true}
        hero={hero}
        forgeEndgame={forgeEndgame}
        activeStygianRift={activeStygianRift}
        currentBiome={currentBiome}
        subLocationLabel={subLocationLabel}
        currentPortName={currentPort?.name ?? null}
        primarySeasonalEvent={primarySeasonalEvent}
        claimableSeasonalQuestCount={claimableSeasonalQuestCount}
        devModeActive={devModeActive}
        multiplayerLabel={multiplayerLabel}
        multiplayerConnected={multiplayerConnected}
        activeTownName={activeTownName}
        gauntletFloorHud={gauntletFloorHud}
        themedZoneHud={themedZoneHud}
        onSelectTab={(tab) => {
          if (tab !== 'encyclopaedia') {
            onClearEncyclopaediaFocus?.();
          }
          setActiveTab(tab);
        }}
        onClose={onClose}
        onManualSave={onManualSave}
        onOpenOptions={onOpenOptions}
        onOpenMultiplayer={onOpenMultiplayer}
        onOpenDeathsLedger={onOpenDeathsLedger}
        onOpenStygianRift={onOpenStygianRift}
        onOpenQuestLog={onOpenQuestLog}
        onOpenLeaderboards={onOpenLeaderboards}
        onOpenRealmShrines={onOpenRealmShrines}
        onOpenSeasonalHub={onOpenSeasonalHub}
        onOpenPorts={onOpenPorts}
        onOpenDevMode={onOpenDevMode}
        onExitTown={onExitTown}
        onOpenTownWaystone={onOpenTownWaystone}
        onExitToTitle={onExitToTitle}
      />
    );
  }

  const sectionTitle =
    activeTab === 'astral_web' && uiLayout.isMobile
      ? 'Zodiac Loom'
      : TAB_TITLES[activeTab];
  const isOverlayInspectActive =
    Boolean(encyclopaediaFocus?.returnTo?.closeToOverlay) && activeTab === 'encyclopaedia';

  if (activeTab === 'astral_web') {
    return (
      <ZodiacAstralLoomView
        hero={hero}
        isModal
        returnLabel="Menu"
        onClose={onClose}
        onBackToMenu={() => setActiveTab('menu')}
        onToggleLoomNode={onToggleLoomNode}
        onSocketHoroscope={onSocketHoroscope}
        onResetAstralLoom={onResetAstralLoom}
        onOpenEncyclopaedia={onOpenEncyclopaedia}
      />
    );
  }

  const modalOuterPadding = uiLayout.isMobile
    ? 'safe-area-modal-backdrop'
    : uiLayout.isTablet
      ? 'safe-area-modal-backdrop'
      : 'safe-area-modal-backdrop sm:p-4';
  const modalBoxClass = uiLayout.isMobile
    ? 'w-full max-w-full max-h-full h-full rpg-frame-bronze rounded-xl flex flex-col overflow-hidden'
    : uiLayout.isTablet
      ? 'w-full max-w-[960px] max-h-full h-[90dvh] rpg-frame-bronze rounded-2xl flex flex-col overflow-hidden'
      : 'w-full max-w-[1220px] max-h-full sm:h-[90dvh] rpg-frame-bronze rounded-2xl flex flex-col overflow-hidden';

  return (
    <>
      <div
        className={`fixed inset-0 h-[100dvh] max-h-[100dvh] ${isOverlayInspectActive ? 'z-[65]' : 'z-30'} bg-[#090708]/70 backdrop-blur-[3px] flex items-center justify-center overflow-hidden ${modalOuterPadding}`}
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
        role="dialog"
        aria-modal="true"
        aria-label={sectionTitle}
      >
      <div
        className={modalBoxClass}
        style={
          uiLayout.panelScale !== 1
            ? { fontSize: `${Math.round(uiLayout.panelScale * 100)}%` }
            : undefined
        }
      >
        {/* Clean Minimalist Header + Balanced Currency Strip */}
        <div className="shrink-0 px-3 sm:px-4 py-2 bg-[#141820] border-b border-[#9E7636]/40">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => {
                  onClearEncyclopaediaFocus?.();
                  setActiveTab('menu');
                }}
                className="min-h-[40px] px-2.5 py-1 rounded-lg rpg-btn-stone text-xs font-semibold text-[#F6E2B3] flex items-center gap-1 transition-colors shrink-0 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4 shrink-0" />
                <span>Menu</span>
              </button>

              <div className="hidden xs:flex w-9 h-9 rounded-lg rpg-panel-recessed border-[#C59B52]/45 items-center justify-center shrink-0">
                {renderTabHeaderBadge(activeTab, hero)}
              </div>

              <div className="min-w-0 flex-1">
                <h2 className="text-sm sm:text-lg font-display font-bold text-[#F6E2B3] leading-tight break-words">
                  {sectionTitle}
                </h2>
                <p className="text-[11px] font-mono tabular-nums text-[#9AA4B2] flex flex-wrap items-center gap-1.5 leading-tight">
                  <span className="break-words">
                    {hero.name} · {archetypeInfo.title}
                    {activeAscDef ? ` · ${activeAscDef.name}` : ''}
                  </span>
                  {hero.equippedTitle && PLAYER_TITLE_CATALOG[hero.equippedTitle] && (
                    <span className="px-1.5 py-0.5 rounded bg-[#0A1D33] border border-[#C59B52]/55 text-[#FDE68A] text-[10px] font-bold">
                      ❄ {PLAYER_TITLE_CATALOG[hero.equippedTitle].label}
                    </span>
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <PangaeaLogo size="badge" className="hidden md:block mr-1" />
              {onManualSave && (
                <button
                  type="button"
                  onClick={() => {
                    onManualSave();
                    setSavedFlash(true);
                    window.setTimeout(() => setSavedFlash(false), 1600);
                  }}
                  aria-label="Save Game Now"
                  title="Manual Save (Floppy Disk)"
                  className={`min-h-[40px] px-2.5 py-1.5 rounded-lg flex items-center gap-1 text-xs font-semibold transition-colors cursor-pointer ${
                    savedFlash
                      ? 'bg-emerald-500/20 border-2 border-emerald-400 text-emerald-200'
                      : 'rpg-btn-stone text-[#F6E2B3]'
                  }`}
                >
                  {savedFlash ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <PixelFloppyIcon className="w-4 h-4" />
                  )}
                  <span className="hidden sm:inline">{savedFlash ? 'Saved' : 'Save'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                aria-label={`Close ${sectionTitle}`}
                className="w-10 h-10 rounded-full rpg-close-circle flex items-center justify-center transition-colors shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Real-Time Gold, Souls, Aether Marks, Runes & Reaped Souls Strip — Inventory Only */}
          {activeTab === 'item_bag' && (
            <div className="mt-1.5 pt-1.5 border-t border-[#9E7636]/25 grid grid-cols-2 gap-x-2.5 gap-y-0.5 sm:flex sm:flex-wrap sm:items-center sm:justify-end sm:gap-x-2.5 sm:gap-y-1 text-[10.5px] sm:text-[11px] font-mono tabular-nums">
              <span className="inline-flex items-center gap-1.5 text-[#F6E2B3] font-bold min-w-0">
                <PixelGoldCoinIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="truncate">{hero.gold.toLocaleString()}</span>
                <span className="text-[9.5px] sm:text-[10px] uppercase tracking-wider text-[#D4A24C]/85 font-semibold shrink-0">
                  Gold
                </span>
              </span>
              <span className="hidden sm:inline text-white/20" aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5 text-[#E9D5FF] font-bold min-w-0">
                <PixelSoulFlameIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="truncate">{(hero.souls ?? 150).toLocaleString()}</span>
                <span className="text-[9.5px] sm:text-[10px] uppercase tracking-wider text-[#C084FC]/85 font-semibold shrink-0">
                  Souls
                </span>
              </span>
              <span className="hidden sm:inline text-white/20" aria-hidden="true">·</span>
              <span
                title="Aether Marks — Spend at the Aether Reliquary in Wing of Famine (The Pale Bastion)"
                className="inline-flex items-center gap-1.5 font-bold text-rose-200 cursor-help min-w-0"
              >
                <PixelAetherMarkIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="truncate">{(hero.eventCurrency ?? 0).toLocaleString()}</span>
                <span className="text-[9.5px] sm:text-[10px] uppercase tracking-wider text-rose-300/90 font-semibold truncate">
                  {WORLD_EVENT_CURRENCY_NAME}
                </span>
              </span>
              <span className="hidden sm:inline text-white/20" aria-hidden="true">·</span>
              <span
                title="Boss & Raid Summoning Runes"
                className="inline-flex items-center gap-1.5 text-amber-200 font-bold min-w-0 text-left"
              >
                <PixelRuneCrestIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span>{hero.bossRunes ?? 0}/{hero.raidRunes ?? 0}</span>
                <span className="text-[9.5px] sm:text-[10px] uppercase tracking-wider text-amber-300/85 font-semibold">
                  Runes
                </span>
              </span>
              {hero.tier >= 10 && (
                <>
                  <span className="hidden sm:inline text-white/20" aria-hidden="true">·</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenDeathsLedger?.();
                    }}
                    title="Open Death's Soul-Reaping Ledger"
                    className="inline-flex items-center gap-1.5 text-slate-200 hover:underline font-bold cursor-pointer min-w-0 text-left"
                  >
                    <PixelSoulFlameIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                    <span className="truncate">{(forgeEndgame?.reapedSouls ?? 0).toLocaleString()}</span>
                    <span className="text-[9.5px] sm:text-[10px] uppercase tracking-wider text-slate-300/90 font-semibold">
                      Reaped
                    </span>
                  </button>
                  <span className="hidden sm:inline text-white/20" aria-hidden="true">·</span>
                  <span
                    title="Stygian Shards — Earned from Tier 10+ Endgame Rifts & Bosses"
                    className="inline-flex items-center gap-1.5 font-bold text-fuchsia-200 min-w-0"
                  >
                    <PixelStygianRiftIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                    <span className="truncate">{(forgeEndgame?.stygianShards ?? 0).toLocaleString()}</span>
                    <span className="text-[9.5px] sm:text-[10px] uppercase tracking-wider text-fuchsia-300/90 font-semibold">
                      Shards
                    </span>
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Focused Section Content Body */}
        <div
          className={`flex-1 min-h-0 overflow-y-auto overscroll-contain bg-[#141112] ${
            uiLayout.isMobile ? 'p-2.5' : uiLayout.isTablet ? 'p-3' : 'p-3 sm:p-4'
          }`}
        >
          {onSaveActivityLoadout &&
            onApplyActivityLoadout &&
            (activeTab === 'status' ||
              activeTab === 'equipment' ||
              activeTab === 'skills' ||
              activeTab === 'pets' ||
              activeTab === 'deck_builder') && (
              <div className="mb-3.5">
                <ActivityLoadoutQuickBar
                  hero={hero}
                  onSaveLoadout={onSaveActivityLoadout}
                  onApplyLoadout={onApplyActivityLoadout}
                  recommendedPresetId={activeTab === 'deck_builder' ? 'pvp_duel' : undefined}
                />
              </div>
            )}

          {activeTab === 'status' && (
            <HeroStatusView
              hero={hero}
              forgeEndgame={forgeEndgame}
              onUseOverworldPotion={onUseOverworldPotion}
              onNavigateTab={(tab) => setActiveTab(tab)}
              onOpenFullScreenAstralMap={() => setIsAstralPopOutFromStatus(true)}
              onOpenDeathsLedger={
                onOpenDeathsLedger
                  ? () => {
                      onClose();
                      onOpenDeathsLedger();
                    }
                  : undefined
              }
              onOpenEncyclopaedia={
                onOpenEncyclopaedia
                  ? (focus) =>
                      onOpenEncyclopaedia({
                        ...focus,
                        returnTo: { label: 'Hero Status', playerTab: 'status' },
                      })
                  : undefined
              }
            />
          )}

          {activeTab === 'appearance' && (
            <AppearanceView
              hero={hero}
              onEquipSpriteSkin={onEquipSpriteSkin}
              onEquipCrownAccessory={onEquipCrownAccessory}
            />
          )}

          {activeTab === 'loadout' && (
            <ClassLineageView
              hero={hero}
              bloodMageUnlocked={bloodMageUnlocked}
              onChangeArchetype={onChangeArchetype}
              onSelectAscension={onSelectAscension}
              onUnlockSubClass={onUnlockSubClass}
              onUnlockSpecialisation={onUnlockSpecialisation}
              onEquipSpecialisation={onEquipSpecialisation}
              onSelectMonkMastery={onSelectMonkMastery}
              onSelectSwordDancerMastery={onSelectSwordDancerMastery}
              onEquipSpriteSkin={onEquipSpriteSkin}
              onOpenSkillsTab={() => setActiveTab('skills')}
              onOpenEncyclopaedia={
                onOpenEncyclopaedia
                  ? (focus) =>
                      onOpenEncyclopaedia({
                        ...focus,
                        returnTo: { label: 'Specialisations', playerTab: 'loadout' },
                      })
                  : undefined
              }
            />
          )}

          {activeTab === 'equipment' && (
            <LootVaultView
              hero={hero}
              forgeEndgame={forgeEndgame}
              inventoryCapacity={inventoryCapacity}
              onAssignEquipmentSlot={onAssignEquipmentSlot}
              onSalvageLootItem={onSalvageLootItem}
              onForgeAndSocketRune={onForgeAndSocketRune}
              onUnsocketRune={onUnsocketRune}
              onOpenEncyclopaedia={
                onOpenEncyclopaedia
                  ? (focus) =>
                      onOpenEncyclopaedia({
                        ...focus,
                        returnTo: { label: 'Equipment & Gear', playerTab: 'equipment' },
                      })
                  : undefined
              }
            />
          )}

          {activeTab === 'item_bag' && (
            <ConsumablesBagView
              hero={hero}
              forgeEndgame={forgeEndgame}
              onUseConsumable={onUseConsumable}
              onActivateRaidRune={onActivateRaidRune}
              onActivateBossRune={onActivateBossRune}
              onResumeRaid={onResumeRaid}
              onSetRaidIntensity={onSetRaidIntensity}
              onSaveActivityLoadout={onSaveActivityLoadout}
              onApplyActivityLoadout={onApplyActivityLoadout}
              onOpenEncyclopaedia={
                onOpenEncyclopaedia
                  ? (focus) =>
                      onOpenEncyclopaedia({
                        ...focus,
                        returnTo: { label: 'Inventory & Draughts', playerTab: 'item_bag' },
                      })
                  : undefined
              }
            />
          )}

          {activeTab === 'skills' && (
            <SkillLoadoutView
              hero={hero}
              forgeEndgame={forgeEndgame}
              onChangeArchetype={onChangeArchetype}
              onToggleActiveSkill={onToggleActiveSkill}
              onUpgradeSkillSoulRank={onUpgradeSkillSoulRank}
              onApplySkillLoadout={onApplySkillLoadout}
              onToggleInheritedSkill={onToggleInheritedSkill}
              onSetEchoSlot={onSetEchoSlot}
              onUnlockSkillSupportSocket={onUnlockSkillSupportSocket}
              onSocketSkillSupportRune={onSocketSkillSupportRune}
              onOpenEncyclopaedia={
                onOpenEncyclopaedia
                  ? (focus) =>
                      onOpenEncyclopaedia({
                        ...focus,
                        returnTo: { label: 'Spells & Skills', playerTab: 'skills' },
                      })
                  : undefined
              }
              onInspectSkill={
                onInspectSkillInEncyclopaedia
                  ? (skillOrEchoId) =>
                      onInspectSkillInEncyclopaedia(skillOrEchoId, {
                        label: 'Spells & Skills',
                        playerTab: 'skills',
                      })
                  : undefined
              }
              onInspectClass={
                onOpenEncyclopaedia
                  ? (classArchetype) =>
                      onOpenEncyclopaedia({
                        tab: 'classes',
                        classArchetype,
                        returnTo: { label: 'Spells & Skills', playerTab: 'skills' },
                      })
                  : undefined
              }
            />
          )}

          {activeTab === 'pets' && (
            <PetsTabView
              hero={hero}
              onEquipPet={(petId) => onEquipPet?.(petId)}
              onRenamePet={onRenamePet}
              onOpenEncyclopaedia={
                onOpenEncyclopaedia
                  ? (focus) =>
                      onOpenEncyclopaedia({
                        ...focus,
                        returnTo: { label: 'Companions', playerTab: 'pets' },
                      })
                  : undefined
              }
            />
          )}

          {activeTab === 'deck_builder' && onSaveDuelistDeckPreset && onSelectDuelistDeck && (
            <DeckBuilderView
              hero={hero}
              heroPos={heroPos}
              onSavePreset={onSaveDuelistDeckPreset}
              onSelectActivePreset={onSelectDuelistDeck}
              onChallengeDuelist={(duelistId) => {
                onClose();
                onChallengeDuelist?.(duelistId);
              }}
              onOpenEncyclopaedia={
                onOpenEncyclopaedia
                  ? (focus) =>
                      onOpenEncyclopaedia({
                        ...focus,
                        returnTo: { label: 'Deck Builder', playerTab: 'deck_builder' },
                      })
                  : undefined
              }
            />
          )}

          {activeTab === 'bounties' && (
            <BountyBoardView
              hero={hero}
              entities={entities}
              defaultSubTab={bountiesSubTabFocus?.subTab}
              focusKey={bountiesSubTabFocus?.key}
              onClaimBounty={onClaimBounty}
              onRefreshBounties={onRefreshBounties}
              onPurchaseWorldEventReward={onPurchaseWorldEventReward}
              onOpenAppearance={() => setActiveTab('appearance')}
              onOpenEncyclopaedia={
                onOpenEncyclopaedia
                  ? (focus) =>
                      onOpenEncyclopaedia({
                        ...focus,
                        returnTo: { label: 'Bounties & Events', playerTab: 'bounties' },
                      })
                  : undefined
              }
            />
          )}

          {activeTab === 'event_shop' && (
            <PremiumStoreView
              hero={hero}
              onGrantStorePurchase={onGrantStorePurchase}
              onRestoreStorePurchases={onRestoreStorePurchases}
              onEquipSpriteSkin={onEquipSpriteSkin}
              onOpenWardrobe={() => setActiveTab('appearance')}
            />
          )}

          {activeTab === 'atlas' && (
            <WorldAtlasView
              hero={hero}
              heroTier={hero.tier}
              heroLevel={hero.level}
              unlockedAct={hero.unlockedAct ?? 1}
              soulReliquary={hero.soulReliquary}
              paleRidersHarvestQuest={hero.paleRidersHarvestQuest}
              newGamePlusCycle={hero.newGamePlusCycle ?? 0}
              onOpenSoulReliquary={onOpenSoulReliquary}
              onTravelToThingvellir={onTravelToThingvellir}
              mapGrid={mapGrid}
              fogGrid={fogGrid}
              heroPos={heroPos}
              entities={entities}
              activatedObeliskIds={hero.activatedObeliskIds}
              currentPort={currentPort}
              activeMapId={activeMapId}
              worldMapGrid={worldMapGrid}
              worldFogGrid={worldFogGrid}
              worldHeroPos={worldHeroPos}
              greeceMapGrid={greeceMapGrid}
              greeceFogGrid={greeceFogGrid}
              greeceHeroPos={greeceHeroPos}
              discoveredTownIds={hero.discoveredTownIds}
              outerRealmProgress={outerRealmProgress}
              defeatedStandardRealms={
                hero.defeatedStandardRealms ?? outerRealmProgress?.defeatedStandardRealms ?? []
              }
              claimedRealmBlessings={
                hero.claimedRealmBlessings ?? outerRealmProgress?.claimedRealmBlessings ?? []
              }
              icelandRealmRoomUnlocked={Boolean(
                hero.icelandRealmRoomUnlocked || outerRealmProgress?.icelandRealmRoomUnlocked
              )}
              isDevRealmsUnlocked={isDevRealmsUnlocked}
              onEnterOuterRealm={
                onEnterOuterRealm
                  ? (realmId, source) => {
                      onClose();
                      onEnterOuterRealm(realmId, source);
                    }
                  : undefined
              }
              onEnterIcelandRealm={
                onEnterIcelandRealm
                  ? () => {
                      onClose();
                      onEnterIcelandRealm();
                    }
                  : undefined
              }
              onOpenRealmShrines={
                onOpenRealmShrines
                  ? () => {
                      onClose();
                      onOpenRealmShrines();
                    }
                  : undefined
              }
              onChallengeImmortal={
                onChallengeImmortal
                  ? (immortalId) => {
                      onClose();
                      onChallengeImmortal(immortalId);
                    }
                  : undefined
              }
              onTeleportToTown={
                onTeleportToTown
                  ? (townId) => {
                      onClose();
                      onTeleportToTown(townId);
                    }
                  : undefined
              }
              onSailToBiomePort={(bId) => {
                const sailed = onSailToBiomePort(bId);
                if (sailed !== false) {
                  onClose();
                }
              }}
            />
          )}

          {activeTab === 'art' && <ArtSpecView />}

          {activeTab === 'combat' && (
            <CombatSpecView
              onChallengeBoss={(bossId) => {
                onChallengeBoss?.(bossId);
                onClose();
              }}
            />
          )}

          {activeTab === 'encyclopaedia' && (
            <EncyclopaediaView
              hero={hero}
              forgeEndgame={forgeEndgame}
              focusTarget={encyclopaediaFocus}
              onReturnFromFocus={onReturnFromEncyclopaedia}
              onClearReturnFocus={onClearEncyclopaediaFocus}
              defeatedStandardRealms={
                hero.defeatedStandardRealms ?? outerRealmProgress?.defeatedStandardRealms ?? []
              }
              claimedRealmBlessings={
                hero.claimedRealmBlessings ?? outerRealmProgress?.claimedRealmBlessings ?? []
              }
              icelandRealmRoomUnlocked={Boolean(
                hero.icelandRealmRoomUnlocked || outerRealmProgress?.icelandRealmRoomUnlocked
              )}
              isDevRealmsUnlocked={isDevRealmsUnlocked}
              onQuickLaunchRealmPortal={
                onOpenRealmThroneRoom
                  ? (realmId) => {
                      onClose();
                      onOpenRealmThroneRoom(realmId);
                    }
                  : undefined
              }
              onOpenTaweretGuide={
                onOpenTaweretGuide
                  ? () => {
                      onClose();
                      onOpenTaweretGuide();
                    }
                  : undefined
              }
            />
          )}

        </div>
      </div>
      </div>

      {isAstralPopOutFromStatus && (
        <ZodiacAstralLoomView
          hero={hero}
          isModal
          returnLabel="Return"
          onBackToMenu={() => setIsAstralPopOutFromStatus(false)}
          onClose={() => setIsAstralPopOutFromStatus(false)}
          onToggleLoomNode={onToggleLoomNode}
          onSocketHoroscope={onSocketHoroscope}
          onResetAstralLoom={onResetAstralLoom}
          onOpenEncyclopaedia={
            onOpenEncyclopaedia
              ? (focus) => {
                  setIsAstralPopOutFromStatus(false);
                  onOpenEncyclopaedia({
                    ...focus,
                    returnTo: { label: 'Hero Status', playerTab: 'status' },
                  });
                }
              : undefined
          }
        />
      )}
    </>
  );
}
