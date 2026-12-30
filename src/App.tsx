import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Users, Wifi, WifiOff, X } from '@/src/components/LucideIcons';
import { CombatArena, CombatArenaCoopConfig } from './components/CombatArena';
import { CombatInviteBanner, MultiplayerConnectionBar } from './components/MultiplayerOverlay';
import { useMultiplayerPeer } from './hooks/useMultiplayerPeer';
import { computeCoopScaledEnemyHp } from './utils/coopCombatHelper';
import {
  MAX_COMBAT_ADDS,
  buildForcedCombatAddSpecs,
  scanProximityReinforcements,
  type CombatAddEnemySpec,
} from './utils/proximityCombat';
import {
  generateGauntletFloor,
  type GeneratedGauntletFloor,
} from './utils/gauntletFloorGenerator';
import {
  buildScaledCelestialTemplate,
  type CelestialModifierId,
} from './data/celestialGauntletData';
import {
  applyPostCombatDeaggroCooldown,
  type MonsterRuntimeState,
} from './utils/overworldMonsterAI';
import {
  ACT_SOUL_MANIFEST,
  CAMPAIGN_ACTS_BY_ID,
  CAMPAIGN_ZONES_BY_ID,
  DEFAULT_STARTING_ZONE_ID,
  checkTierTravelGate,
  getPrimaryZoneForBiome,
  getPrimaryZoneForTown,
  isCampaignCompleted,
  resolveCampaignZone,
} from './data/campaignZonesData';
import {
  generateThemedZone,
  revealThemedZoneFog,
  type GeneratedThemedZone,
} from './utils/themedZoneGenerator';
import {
  materializePadOccupantEntity,
  reconcileZoneSummoningPad,
  type PadBossOption,
  type PadRaidOption,
} from './data/summoningPadData';
import {
  getAutoTransformationSkinForLevel,
  isTierClassSkinPurchased,
  isTransformationSkinUnlocked,
  SpriteManager,
  syncUnlockedMilestonesForLevel,
} from './utils/SpriteManager';
import type {
  CombatInviteInfo,
  CoopCombatPlayerAction,
  CoopCombatStateSyncPayload,
  CoopPlayerRole,
  CoopSummonSyncPayload,
  PeerWireMessage,
  PlayerDeathAggroResetPayload,
  RemotePlayerPresence,
  SyncedPeerSummon,
} from './types/multiplayer';
import {
  PixelFloppyIcon,
  PixelGalleonShipIcon,
  PixelLockPadlockIcon,
  PixelPortAnchorIcon,
  PixelShieldAlertIcon,
  PixelStoreStallIcon,
} from './components/PixelUiIcons';
import {
  DEFAULT_OVERWORLD_ZOOM,
  MAX_OVERWORLD_ZOOM,
  MIN_OVERWORLD_ZOOM,
  OverworldCanvas,
} from './components/OverworldCanvas';
import { OverworldEventOverlay } from './components/OverworldEventOverlay';
import {
  getClusteredLandmarkAt,
  getTerrainTravelProfile,
  resolveMicroLandmarkInteraction,
  type ClusteredLandmarkInfo,
  type MicroInteractionOutcome,
} from './utils/overworldLandmarksAndTerrain';
import {
  buildLiveEventWaveEntities,
  createDynamicEventDirectorState,
  evaluateStepDynamicEvent,
  type ActiveOverworldHazard,
  type OverworldLiveEvent,
  type OverworldTelegraphBanner,
} from './utils/overworldDynamicEvents';
import { GamepadGlobalBridge } from './components/GamepadGlobalBridge';
import {
  dispatchInputFlush,
  hasOpenDialogInDom,
  shouldPreventMenuDefaultKey,
} from './utils/inputFlush';
import {
  EncyclopaediaFocusTarget,
  EncyclopaediaReturnContext,
} from './components/EncyclopaediaView';
import { AchievementsSubTab } from './components/BountyBoardView';
import { BagConsumableType } from './components/ConsumablesBagView';
import { PlayerMenuTab, PlayerScreenModal } from './components/PlayerScreenModal';
import {
  applyRestoredStoreEntitlements,
  applyStoreProductGrant,
  getActiveStoreBoostSnapshot,
  mergePremiumStoreEntitlements,
  sanitizePremiumStoreEntitlements,
  type PremiumStoreProduct,
} from './data/premiumStoreData';
import type { PurchaseProductResult } from './billing/playBilling';
import { SpellShopView, VendorProvisionId } from './components/SpellShopView';
import type { CustomSpellForgeInput } from './components/CustomSpellForgeWorkbench';
import { GameHud } from './components/hud/GameHud';
import { ActiveBattleSnapshot, LogArchiveOverlay } from './components/LogArchiveOverlay';
import { ScreenEdgeWeatherVfx } from './components/hud/ScreenEdgeWeatherVfx';
import {
  evaluateAllAchievementUnlocks,
} from './data/achievementData';
import { Direction4 } from './data/artSpecData';
import {
  ARCHETYPE_TREES,
  ArchetypeId,
  DRUID_MORPH_SKILLS_BY_FORM,
  MONK_MASTERY_BRANCHES,
  SKILL_CATALOG,
  SWORD_DANCER_MASTERY_BRANCHES,
  getActiveSkillSlotCap,
  getClassManaPotionConfig,
  getMaxEchoSlots,
  getMaxUnlockedTier,
  getSkillEquipPartition,
  getTier5BridgedUnlocksOnMilestone,
  isSkillAllowedForClass,
  formatSkillAllowedClasses,
  isSkillEligibleForFlexEchoSlot,
  isSkillNativeToHeroClass,
  normalizeArchetypeId,
  normalizeLegacySkillId,
  sanitizeEquippedActiveSkillIds,
} from './data/classData';
import {
  MAX_SKILL_SOUL_RANK,
  clampSkillSoulRank,
  getSkillRankUpgradeCost,
  getSkillSoulRank,
  isSkillRankableWithSouls,
} from './data/soulSkillLeveling';
import {
  ANCESTRAL_ECHO_CATALOG,
  DEFAULT_STARTER_ECHO_IDS,
  ECHO_FLAVOR_CATEGORY_LABELS,
  getFragmentByMilestoneId,
  isAncestralFragmentUnlocked,
  sanitizeInheritedEchoIds,
} from './data/lineageData';
import { BIOME_SPELL_SHOPS, SHOP_SKILLS } from './data/shopSkillsData';
import {
  ARCANE_VELLUM_NAME,
  CRAFTABLE_SPELLS,
  SPELL_CRAFT_PART_BY_ID,
  compileCustomCraftedSpell,
  computeSalvageVellumBonus,
  computeVictoryVellumReward,
  generateDefaultCraftedSpellName,
  getCraftableSpellById,
  getCraftableSpellRecipe,
  getHeroCraftedSkills,
} from './data/spellCraftingData';
import {
  SPECIALISATION_BY_ID,
  getActiveSpecialisationSkills,
  getEquippedSpecialisation,
  getSpecialisationById,
  isSpecialisationSkillId,
  normalizeSpecialisationId,
  normalizeUnlockedSpecialisationIds,
  stripInactiveSpecialisationSkills,
} from './data/specialisationData';
import {
  CombatWeatherId,
  ENEMY_BESTIARY,
  EnemyTemplate,
  WEATHER_CATALOG,
  WeatherDefinition,
  rollDynamicRegionalWeather,
  scaleEnemyForHeroTier,
} from './data/combatData';
import {
  ConsumableDrops,
  EQUIPMENT_LOOT_POOL,
  RARITY_CONFIG,
  applyAutoEquipForHero,
  canEquipTemplateInSlot,
  canPairOffHandWithWeapon,
  computeHeroTotalStats,
  computeHeroViewDistanceBreakdown,
  computeSoulMultiplier,
  createStarterInventory,
  getDualWieldStatInfo,
  getHeroMaxResource,
  getItemEquipBlockReason,
  getLootTemplate,
  hasNativeClassAffinity,
  isBowWeapon,
  isCrossbowWeapon,
  isItemUsableByClass,
  isQuarterstaffWeapon,
  isQuiverOffHand,
  isShieldEquipment,
  isSwordWeapon,
  isTwoHandedWeapon,
  partitionSalvageThresholdLoot,
  resolveEncounterLoot,
  resolveLootInstanceTemplate,
  rollTreasureChestLoot,
} from './data/lootData';
import { getDefaultZoneIdForBiome } from './data/zoneSetsData';
import {
  ASCENSION_RESPEC_COST,
  ASCENSION_UNLOCK_LEVEL,
  DRUID_FORM_DEFS,
  getAscensionDef,
  getEffectiveAscensionId,
  isEndgameAscensionUnlocked,
  isSkillForbiddenByAscension,
} from './data/ascensionData';
import { preloadCoreHdSpriteSheets } from './utils/sprites/hdHeroSprites';
import { LEGACY_MYTHIC_TEMPLATE_ALIASES } from './data/mythicRosterData';
import { hasMythicUniqueEquipped } from './data/mythicUniquesData';
import {
  WORLD_EVENT_CURRENCY_NAME,
  WORLD_EVENT_EXCHANGE_OFFERS,
  WORLD_EVENTS,
  syncBloodMoonNightBossSpawns,
  syncWorldEventEntitiesForWeather,
} from './data/worldEventData';
import {
  MIDWINTER_BOOSTER_CARD_POOL,
  MIDWINTER_RIME_ENEMY_IDS,
  PLAYER_TITLE_CATALOG,
  SEASONAL_BOSS_COOLDOWN_MS,
  SEASONAL_EVENT_BY_ID,
  SEASONAL_RAID_COOLDOWN_MS,
  type SeasonalEventId,
  advanceSeasonalProgressForActiveEvents,
  countClaimableSeasonalQuests,
  evaluateSeasonalQuestStatus,
  formatCooldownMmSs,
  getHeroSeasonalProgress,
  getSafeCooldownRemainingMs,
  normalizeSeasonalEventProgressMap,
} from './data/seasonalEventsData';
import { useSeasonalEventsState } from './utils/seasonalRemoteConfig';
import { SeasonalEventHubModal } from './components/SeasonalEventHubModal';
import {
  PET_BY_ID,
  PET_TYPE_META,
  canHeroUsePets,
  getPetById,
  getPetDisplayName,
  sanitizePetCustomName,
} from './data/petData';
import {
  RAID_BOSSES,
  RAID_INTENSITY_CONFIG,
  createInitialRaidState,
} from './data/raidData';
import {
  computeEncounterAetherMarks,
  isDynamicOverworldEventEntity,
} from './data/unifiedLootSystem';
import {
  IMMORTAL_ENCOUNTERS,
  ImmortalId,
  OUTER_REALM_MAP,
  OuterRealmId,
  OuterRealmProgressState,
  buildImmortalEnemyTemplate,
  createEmptyOuterRealmProgress,
  isImmortalEnemyId,
  readOuterRealmProgress,
  writeOuterRealmProgress,
} from './data/realmImmortalData';
import { TaweretGuideModal } from './components/TaweretGuideModal';
import { HorsemanTownModal } from './components/HorsemanTownModal';
import {
  VAN_HELSING_REWARD_BOSS_RUNES,
  VAN_HELSING_REWARD_GOLD,
  VAN_HELSING_REWARD_POTIONS,
  VAN_HELSING_REWARD_SOULS,
  VAN_HELSING_REWARD_XP,
  VanHelsingQuestModal,
} from './components/VanHelsingQuestModal';
import { ZoneQuestModal } from './components/ZoneQuestModal';
import {
  QuestRewardCelebrationBanner,
  QuestRewardCelebrationData,
} from './components/QuestRewardCelebrationBanner';
import { NpcDuelistModal } from './components/NpcDuelistModal';
import { ChestRewardModal, ChestRewardPayload } from './components/ChestRewardModal';
import { BuildGuideModal, BuildGuideTab } from './components/BuildGuideModal';
import {
  GUILD_MASTER_CLASS_CURRICULA,
  LONDINIUM_FORGE_QUEST_REWARD_GOLD,
  TIER_BUILD_HELPER_GUIDES,
  createInitialBuildGuideState,
  getClassGuildQuestState,
  sanitizeBuildGuideState,
  switchBuildGuideClass,
} from './data/buildGuideData';
import {
  DUELIST_CARDS_BY_ID,
  NPC_DUELISTS_BY_ID,
  createInitialDuelistDecks,
  formatBuffStatLabel,
} from './data/duelistCardData';
import { DungeonModal } from './components/DungeonModal';
import {
  ActiveDungeonRunState,
  DUNGEON_TOTAL_WAVES,
  STONEHENGE_DUNGEONS,
  StonehengeDungeonDef,
  buildDungeonWaveEntity,
  findDungeonAt,
  getDungeonThemeMeta,
} from './data/dungeonData';
import {
  STARTING_FORGE_MASTER_QUEST_ID,
  TIER_HORSEMAN_LOCATIONS,
  TrackedQuestHudSnapshot,
  VAN_HELSING_BLOOD_MAGE_QUEST,
  VAN_HELSING_POS_LABEL,
  VAN_HELSING_QUEST_REQUIREMENT,
  ZONE_QUEST_NPCS_BY_ID,
  ZoneQuestProgressState,
  acceptZoneQuest,
  advanceZoneQuestsOnEvent,
  claimReadyZoneQuestStage,
  getActiveHorsemanQuest,
  isVampireEnemyId,
} from './data/questData';
import {
  ANCIENT_GREECE_ISLANDS,
  BIOMES,
  BiomeId,
  GREECE_MAP_HEIGHT,
  GREECE_MAP_WIDTH,
  GREECE_NODES,
  GREECE_PORTS,
  MAP_HEIGHT,
  MAP_WIDTH,
  MapTileCell,
  MaritimeGateStatus,
  TileType,
  WORLD_NODES,
  WORLD_PORTS,
  WorldNode,
  WorldPort,
  applyXpGain,
  checkMaritimeTierGate,
  generateAncientGreeceMap,
  generateWorldMap,
  getBiomePort,
  getGreeceIslandAt,
  getPortAt,
  getTierForLevel,
  getTierLevelBounds,
  isCoordInSafeTown,
  resolveDefeatRespawnLocation,
} from './data/worldData';
import {
  ASTRAL_SPIRE_REALM_ID,
  ASTRAL_SPIRE_RETURN_POS,
  ASTRAL_SPIRE_SPAWN_POS,
  PALE_BASTION_REALM_ID,
  PALE_BASTION_RETURN_POS,
  PALE_BASTION_SPAWN_POS,
  TOWN_SPAWN_POS,
  getTownAreaById,
} from './data/townData';
import {
  DEFAULT_BASTION_TRAINING_CONFIG,
  TRAINING_ENCOUNTER_PROFILES,
  buildTrainingEnemyTemplate,
  type BastionTrainingConfig,
} from './components/BastionTrainingEncounterView';
import {
  ActiveShrineBuffs,
  ActivityLoadoutId,
  AstralConstellationState,
  AstralGlyphId,
  BeelzebubReckoningResult,
  BountyQuest,
  CaravanAmbushState,
  ClassAscensionId,
  CombatCarryoverSnapshot,
  CombatLogEntry,
  CrownAccessoryId,
  CustomCraftedSpellRecipe,
  DruidFormId,
  DuelistDeckPreset,
  DuelistTempBuff,
  EquipmentSlot,
  FOUNTAIN_COOLDOWN_MS,
  GauntletRunState,
  HarvestedSoulRecord,
  HeroBuildState,
  HeroSpriteSkinId,
  LastBattleArchive,
  LiveActionFeedEntry,
  LiveFeedCategory,
  LootItemInstance,
  LootRarity,
  MobAiStance,
  MonkMasteryBranchId,
  PersistentRaidState,
  PetTameLogEntry,
  RaidConsumableTier,
  RaidIntensity,
  RoamingEntity,
  ShrineBuffId,
  SkillSupportSocketState,
  SpellCraftPartId,
  SummonedPadOccupant,
  SupportRuneId,
  SwordDancerMasteryBranchId,
  WanderingMerchantState,
} from './types/game';
import {
  CraftingActionKind,
  canAffordCraftingCost,
  executeCraftingBenchAction,
  getCraftingActionCost,
  resolveItemAffixes,
  toggleAffixLockOnItem,
} from './data/affixCraftingData';
import {
  ALL_SUPPORT_RUNE_IDS,
  SUPPORT_RUNE_BY_ID,
  getSupportSocketUnlockCost,
  rollSupportRuneDrop,
  sanitizeSkillSupportSocketMap,
  sanitizeSkillSupportSocketState,
  saveSupportSocketsForArchetype,
} from './data/supportRuneData';
import {
  ACTIVITY_LOADOUT_META,
  type ApplyActivityLoadoutResult,
  applyActivityLoadoutToHero,
  sanitizeActiveActivityLoadoutId,
  sanitizeActivityLoadouts,
  saveActivityLoadoutToHero,
} from './utils/activityLoadouts';
import {
  HOROSCOPE_BY_ID,
  LOOM_CONSTELLATION_BY_SIGN,
  LOOM_NODE_BY_ID,
  canRefundLoomNode,
  canUnlockLoomNode,
  computeAstralLoomBonuses,
  createDefaultZodiacAstralLoomState,
  formatLoomNodeBonuses,
  getClassOriginNodeId,
  getLoomNodePointCost,
  migrateAndSanitizeAstralLoomState,
  rollHoroscopeDrop,
  sanitizeAstralLoomState,
} from './data/zodiacAstralLoomData';
import {
  TAWERET_ALMANAC_REWARD,
  TaweretTutorialStepId,
} from './data/encyclopediaManualData';
import { SpriteKey } from './utils/pixelSprites';
import {
  auditEntityAtCoordinate,
  auditTerrainContext,
  collectWalkablePerimeterTiles,
  isFrostboundChestId,
  isRandomTreasureChestId,
  rollCoastalHippocampusSpawn,
  rollVerifiedMobAtTile,
  spawnRandomTreasureChests,
  syncMidwinterOverworldEntities,
} from './utils/spawnEngine';
import { soundFx } from './utils/soundFx';
import { CRIMSON_MOON_DLC_ENABLED, setBloodMageAccountUnlocked } from './data/classCodexData';
import { regionalMusic } from './utils/regionalMusic';
import { OptionsModal, type OptionsTab } from './components/OptionsModal';
import { EventShopView } from './components/EventShopView';
import { StartupVideoIntro } from './components/StartupVideoIntro';
import { TitleScreen } from './components/TitleScreen';
import { CharacterSelectScreen } from './components/CharacterSelectScreen';
import { DeveloperModeModal, DevWarpTarget } from './components/DeveloperModeModal';
import {
  DevSessionState,
  applyDeveloperFullUnlock,
  buildFullUnlockedFogGrid,
  equipBestClassMythicGear,
  verifyDevSession,
} from './utils/developerMode';
import {
  type AuthUser,
  loginWithGoogle,
  logoutPlayer,
  watchAuthState,
} from './authService';
import {
  buildShopSku,
  executeInGamePurchase,
  onShopTransaction,
} from './shopService';
import {
  CloudPlayerGameStateSummary,
  applyCloudInventoryToHero,
  collectClientSettings,
  deleteCloudSlot,
  readStoredAudioBoolean,
  saveSlotToCloud,
  syncAndHydrateCloudProfile,
  syncSettingsToCloud,
  writeStoredAudioBoolean,
} from './utils/cloudSaveService';
import {
  ActiveWorldMapId,
  PRE_DEFEAT_SAVE_KEY,
  SaveSlotId,
  SaveSlotSummary,
  SavedMapState,
  createEmptyFogGrid,
  deleteSaveSlot,
  exportSoulKey,
  getStoredActiveSlot,
  hydrateLocalSavesFromNativeStorage,
  importSoulKey,
  listSaveSlotSummaries,
  migrateLegacySaveToSlot1,
  migrateMapStateToCurrentDimensions,
  readSaveSlotRecord,
  setStoredActiveSlot,
  writeSaveSlotRecord,
} from './utils/saveSystem';
import {
  ActSummoningPadModal,
  CampaignWaypointsModal,
  CaravanAmbushModal,
  SanctuaryBoonChoice,
  ShatteredGauntletModal,
  ShrineChoiceModal,
  TownInnkeeperModal,
  TownProvisionerModal,
  TownWaystoneModal,
  WanderingPeddlerModal,
} from './components/OverworldLandmarkModals';
import {
  AquariusSpireQuestModal,
  ColosseumSessionState,
  ColosseumTournamentModal,
  DeathsBastionQuestModal,
  DeathsLedgerHadesModal,
  OrinStarBellModal,
  PaleBastionModal,
  PaleBastionTrainingDummyModal,
  PaleRidersHarvestModal,
  SoulReliquaryModal,
  StygianRiftModal,
  ThingvellirRiftModal,
} from './components/EndgameWorldModals';
import { PaleHarvestSceneModal } from './components/PaleHarvestSceneModal';
import {
  getSoulHarvestSceneIdForAct,
  type StorySceneId,
} from './data/storyBibleData';
import {
  RealmThroneRoomModal,
  type RealmBattleMode,
} from './components/RealmThroneRoomModal';
import {
  CharacterNamePromptModal,
  LeaderboardsModal,
} from './components/LeaderboardsModal';
import { getRealmTheme, type ThroneRealmId } from './data/realmThemes';
import {
  getRealmShrineByRealmId,
  hasDefeatedAllStandardRealms,
} from './data/realmShrinesData';
import {
  flushPendingLeaderboardScores,
  renamePlayerOnLeaderboards,
  resolveRealmIdFromImmortal,
  submitRealmDamageScore,
} from './leaderboardService';
import { validateCharacterName } from './utils/nameFilter';
import { combatAudio } from './audio/combatAudio';
import {
  ASTRAL_SPIRE_COORDS,
  SAFE_TOWNS,
  SHRINE_BLESSING_CATALOG,
  SHRINE_BUFF_DURATION_MS,
  SHRINE_NODE_COOLDOWN_MS,
  SafeTownDef,
  WANDERING_PEDDLER_STOCK,
  buildGauntletEncounterSpec,
  createCaravanAmbushEvent,
  createWanderingMerchantEvent,
  getBlockedZoneAt,
  getGauntletBossTemplateFallback,
  getGauntletEnemySprite,
  getLoreObeliskByNodeId,
  getSafeTownAt,
  getShrineNodeLabel,
  isSafeTownTile,
  loadGauntletAndWorldExtras,
  pickCaravanWaveEnemyId,
  pickEuropeanMerchantCandidateTiles,
  resolveSafeTownId,
  saveGauntletAndWorldExtras,
} from './data/explorationGauntletData';
import {
  CUSTOM_ENDGAME_BESTIARY,
  ColosseumArenaDef,
  EUROPEAN_COLOSSEUMS,
  GATES_OF_TARTARUS_COORDS,
  LocalForgeEndgameSave,
  PALE_BASTION_COORDS,
  RUNE_BY_ID,
  SALVAGE_MATERIALS,
  SalvageMaterialId,
  StygianRiftState,
  TARTARUS_SOUL_REQUIREMENT,
  buildColosseumRoundEnemyTemplate,
  computeSalvageYield,
  computeStrongholdBonuses,
  computeStrongholdCruciblePending,
  createDefaultForgeEndgameSave,
  createStygianRiftEvent,
  getStrongholdUpgradeCost,
  inferItemDropBiome,
  loadForgeEndgameExtras,
  rollRarityRollPct,
  saveForgeEndgameExtras,
  scaleCustomEndgameTemplateForAscension,
} from './data/forgeEndgameData';

export const DAY_PHASE_MS = 15 * 60 * 1000; // 15 minutes Day
export const NIGHT_PHASE_MS = 5 * 60 * 1000; // 5 minutes Night
export const DAY_NIGHT_CYCLE_MS = DAY_PHASE_MS + NIGHT_PHASE_MS; // 20 minutes total (15m Day, 5m Night)
export const DAY_OR_NIGHT_PHASE_MS = DAY_PHASE_MS;

export interface DayNightCycleInfo {
  timeOfDay: 'day' | 'night';
  remainingMs: number;
  remainingSec: number;
  phaseProgress: number; // 0..1 within current phase (15m Day or 5m Night)
}

export function getDayNightCycleInfo(nowMs: number = Date.now()): DayNightCycleInfo {
  const cyclePosMs = ((nowMs % DAY_NIGHT_CYCLE_MS) + DAY_NIGHT_CYCLE_MS) % DAY_NIGHT_CYCLE_MS;
  const isNight = cyclePosMs >= DAY_PHASE_MS;
  const phaseDurationMs = isNight ? NIGHT_PHASE_MS : DAY_PHASE_MS;
  const phaseElapsedMs = isNight ? cyclePosMs - DAY_PHASE_MS : cyclePosMs;
  const remainingMs = Math.max(0, phaseDurationMs - phaseElapsedMs);
  return {
    timeOfDay: isNight ? 'night' : 'day',
    remainingMs,
    remainingSec: Math.ceil(remainingMs / 1000),
    phaseProgress: Math.min(1, Math.max(0, phaseElapsedMs / phaseDurationMs)),
  };
}

export function getTimeOfDay(_totalSteps = 0, nowMs: number = Date.now()): 'day' | 'night' {
  return getDayNightCycleInfo(nowMs).timeOfDay;
}

const getBiomeMobPool = (biomeId: BiomeId): (keyof typeof ENEMY_BESTIARY)[] =>
  Object.values(ENEMY_BESTIARY)
    .filter((e) => !e.isBoss && e.biome === biomeId)
    .map((e) => e.id);

const REGION_GRIND_QUOTAS: Record<
  BiomeId,
  { count: number; pool: (keyof typeof ENEMY_BESTIARY)[] }
> = {
  uk: { count: 160, pool: getBiomeMobPool('uk') },
  iceland: { count: 0, pool: [] },
  greenland: { count: 210, pool: getBiomeMobPool('greenland') },
  scandinavia: { count: 200, pool: getBiomeMobPool('scandinavia') },
  europe: { count: 240, pool: getBiomeMobPool('europe') },
  southern_europe: { count: 220, pool: getBiomeMobPool('southern_europe') },
  ancient_greece: { count: 240, pool: getBiomeMobPool('ancient_greece') },
  eastern_europe: { count: 260, pool: getBiomeMobPool('eastern_europe') },
  north_america: { count: 420, pool: getBiomeMobPool('north_america') },
  south_america: { count: 360, pool: getBiomeMobPool('south_america') },
  mediterranean: { count: 270, pool: getBiomeMobPool('mediterranean') },
  africa: { count: 340, pool: getBiomeMobPool('africa') },
  asia: { count: 440, pool: getBiomeMobPool('asia') },
  japan: { count: 150, pool: getBiomeMobPool('japan') },
  australia: { count: 330, pool: getBiomeMobPool('australia') },
};

const ALL_NON_BOSS_ENEMIES = Object.values(ENEMY_BESTIARY).filter((e) => !e.isBoss);

function randomIntInclusive(min: number, max: number, rng: () => number): number {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  return lo + Math.floor(rng() * (hi - lo + 1));
}

export function rollRandomMobForBiome(
  biomeId: BiomeId,
  heroTier = 1,
  timeOfDay: 'day' | 'night' = 'day',
  rng: () => number = Math.random
): {
  enemyId: string;
  sprite: RoamingEntity['sprite'];
  name: string;
  biome: BiomeId;
  tier: number;
  level: number;
} {
  const cfg = REGION_GRIND_QUOTAS[biomeId];
  const zoneDef = BIOMES[biomeId];
  const clampedHeroTier = Math.max(1, Math.min(10, Math.round(heroTier)));

  // Strict biome lock & day/night schedule: night mobs never spawn in day
  const rawBiomePool = cfg.pool.map((k) => ENEMY_BESTIARY[k]).filter(Boolean);
  const timeFiltered =
    timeOfDay === 'day'
      ? rawBiomePool.filter((e) => e.spawnTime !== 'night')
      : rawBiomePool;
  const biomePool = timeFiltered.length > 0 ? timeFiltered : rawBiomePool;
  const tierCappedPool = biomePool.filter(
    (e) => e.tier >= zoneDef.minTier && e.tier <= zoneDef.maxTier
  );
  const fallbackPool = biomePool.filter((e) => e.tier <= zoneDef.maxTier);
  const selectedPool =
    tierCappedPool.length > 0
      ? tierCappedPool
      : fallbackPool.length > 0
      ? fallbackPool
      : biomePool.length > 0
      ? biomePool
      : ALL_NON_BOSS_ENEMIES;

  let activeCapTier: number;
  let activeFloorTier: number;
  if (clampedHeroTier >= zoneDef.minTier && clampedHeroTier <= zoneDef.maxTier) {
    activeCapTier = clampedHeroTier;
    activeFloorTier = clampedHeroTier;
  } else if (clampedHeroTier < zoneDef.minTier) {
    activeFloorTier = zoneDef.minTier;
    activeCapTier = randomIntInclusive(zoneDef.minTier, zoneDef.maxTier, rng);
  } else {
    activeFloorTier = zoneDef.minTier;
    activeCapTier = zoneDef.maxTier;
  }

  const alignedCandidates = selectedPool.filter(
    (e) => e.tier >= activeFloorTier && e.tier <= activeCapTier
  );
  const finalPool = alignedCandidates.length > 0 ? alignedCandidates : selectedPool;
  const tpl = finalPool[Math.floor(rng() * finalPool.length)] ?? selectedPool[0];

  const { minLevel: zoneMinLvl } = getTierLevelBounds(zoneDef.minTier);
  const { maxLevel: zoneMaxLvl } = getTierLevelBounds(zoneDef.maxTier);
  const tplBounds = getTierLevelBounds(Math.min(zoneDef.maxTier, Math.max(zoneDef.minTier, tpl.tier)));
  const bandMin = Math.max(zoneMinLvl, tplBounds.minLevel);
  const bandMax = Math.min(zoneMaxLvl, tplBounds.maxLevel);
  const rolledLevel = randomIntInclusive(bandMin, bandMax, rng);
  const verifiedTier = Math.min(
    zoneDef.maxTier,
    Math.max(zoneDef.minTier, getTierForLevel(rolledLevel))
  );

  return {
    enemyId: tpl.id,
    sprite: tpl.id as RoamingEntity['sprite'],
    name: tpl.name,
    biome: biomeId,
    tier: verifiedTier,
    level: rolledLevel,
  };
}

export function collectWalkableBiomeTiles(
  mapGrid: ReturnType<typeof generateWorldMap>
): Record<BiomeId, { x: number; y: number }[]> {
  const reserved = new Set<string>();
  for (const node of [...WORLD_NODES, ...GREECE_NODES]) {
    reserved.add(`${node.x},${node.y}`);
  }
  for (const port of [...WORLD_PORTS, ...GREECE_PORTS]) {
    reserved.add(`${port.x},${port.y}`);
  }
  for (const b of Object.values(BIOMES)) {
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        reserved.add(`${b.spawnTile.x + dx},${b.spawnTile.y + dy}`);
      }
    }
  }
  for (const loc of Object.values(TIER_HORSEMAN_LOCATIONS)) {
    reserved.add(`${loc.x},${loc.y}`);
  }

  const pools = {} as Record<BiomeId, { x: number; y: number }[]>;
  for (const biomeId of Object.keys(REGION_GRIND_QUOTAS) as BiomeId[]) {
    if (biomeId === 'iceland' || REGION_GRIND_QUOTAS[biomeId].count <= 0) {
      pools[biomeId] = [];
      continue;
    }
    const start = BIOMES[biomeId].spawnTile;
    const port = getBiomePort(biomeId);
    const visited = new Set<string>();
    const queue: [number, number][] = [];
    const candidates: { x: number; y: number }[] = [];

    for (const seed of [start, { x: port.x, y: port.y }]) {
      const seedCell = mapGrid[seed.y]?.[seed.x];
      const seedKey = `${seed.x},${seed.y}`;
      if (seedCell && seedCell.walkable && seedCell.biome === biomeId && !visited.has(seedKey)) {
        visited.add(seedKey);
        queue.push([seed.x, seed.y]);
      }
    }

    const roadFallback: { x: number; y: number }[] = [];
    while (queue.length > 0) {
      const [cx, cy] = queue.shift()!;
      const key = `${cx},${cy}`;
      if (!reserved.has(key)) {
        const cell = mapGrid[cy]?.[cx];
        const inSafeZone =
          isSafeTownTile(cx, cy, 'world') ||
          Boolean(getBlockedZoneAt(cx, cy)) ||
          isCoordInSafeTown(cx, cy, cell?.biome);
        if (!inSafeZone) {
          if (cell?.tile === 'road') {
            roadFallback.push({ x: cx, y: cy });
          } else {
            candidates.push({ x: cx, y: cy });
          }
        }
      }
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = cx + dx;
        const ny = cy + dy;
        const nKey = `${nx},${ny}`;
        if (visited.has(nKey)) continue;
        const cell = mapGrid[ny]?.[nx];
        if (cell && cell.walkable && cell.biome === biomeId) {
          visited.add(nKey);
          queue.push([nx, ny]);
        }
      }
    }

    pools[biomeId] = candidates.length >= 20 ? candidates : [...candidates, ...roadFallback];
  }

  return pools;
}

function hasNearbySpawn(
  x: number,
  y: number,
  placed: { x: number; y: number }[],
  minDistSq: number
): boolean {
  for (let i = 0; i < placed.length; i++) {
    const dx = placed[i].x - x;
    const dy = placed[i].y - y;
    if (dx * dx + dy * dy < minDistSq) return true;
  }
  return false;
}

function pickRandomFreeTile(
  candidates: { x: number; y: number }[],
  occupied: Set<string>,
  rng: () => number = Math.random
): { x: number; y: number } | null {
  if (candidates.length === 0) return null;
  const occupiedList: { x: number; y: number }[] = [];
  occupied.forEach((key) => {
    const [ox, oy] = key.split(',').map(Number);
    if (!Number.isNaN(ox) && !Number.isNaN(oy)) occupiedList.push({ x: ox, y: oy });
  });
  // Prefer natural spacing (at least 2 tiles from other spawns), relaxing to any free cell if dense
  for (const minDistSq of [5, 2, 1]) {
    for (let attempt = 0; attempt < 24; attempt++) {
      const pick = candidates[Math.floor(rng() * candidates.length)];
      if (!occupied.has(`${pick.x},${pick.y}`) && !hasNearbySpawn(pick.x, pick.y, occupiedList, minDistSq)) {
        return pick;
      }
    }
  }
  const available = candidates.filter((c) => !occupied.has(`${c.x},${c.y}`));
  if (available.length === 0) return null;
  return available[Math.floor(rng() * available.length)];
}

function createOrganicMobMeta(
  mapGrid: ReturnType<typeof generateWorldMap>,
  x: number,
  y: number,
  rng: () => number = Math.random
): Pick<RoamingEntity, 'jitterX' | 'jitterY' | 'aiStance' | 'bobSpeed' | 'bobPhase' | 'idleDelayMs'> {
  const angle = rng() * Math.PI * 2;
  const dist = 0.08 + rng() * 0.30;
  let jx = Math.cos(angle) * dist * (0.85 + rng() * 0.35);
  let jy = Math.sin(angle) * dist * (0.85 + rng() * 0.35);

  const isWalkable = (tx: number, ty: number) => Boolean(mapGrid[ty]?.[tx]?.walkable);
  if (jx > 0.14 && !isWalkable(x + 1, y)) jx *= 0.25;
  else if (jx < -0.14 && !isWalkable(x - 1, y)) jx *= 0.25;
  if (jy > 0.14 && !isWalkable(x, y + 1)) jy *= 0.25;
  else if (jy < -0.14 && !isWalkable(x, y - 1)) jy *= 0.25;

  const stanceRoll = rng();
  const aiStance: MobAiStance =
    stanceRoll < 0.24
      ? 'static'
      : stanceRoll < 0.54
      ? 'breathe'
      : stanceRoll < 0.80
      ? 'patrol'
      : 'prowl';

  return {
    jitterX: Math.round(jx * 1000) / 1000,
    jitterY: Math.round(jy * 1000) / 1000,
    aiStance,
    bobSpeed: Math.round((0.55 + rng() * 0.95) * 100) / 100,
    bobPhase: Math.round(rng() * Math.PI * 2 * 1000) / 1000,
    idleDelayMs: Math.round(800 + rng() * 2900),
  };
}

function createNocturnalPacksForWorld(
  mapGrid: ReturnType<typeof generateWorldMap>,
  walkablePools: Record<BiomeId, { x: number; y: number }[]>,
  occupied: Set<string>,
  heroTier = 1,
  heroLevel?: number,
  heroPos: { x: number; y: number } | null = null,
  rng: () => number = Math.random,
  campaignComplete = false
): RoamingEntity[] {
  const extra: RoamingEntity[] = [];
  const effectiveHeroLevel = heroLevel ?? Math.max(1, (heroTier - 1) * 25 + 1);
  for (const biomeId of Object.keys(REGION_GRIND_QUOTAS) as BiomeId[]) {
    if (
      biomeId === 'ancient_greece' ||
      biomeId === 'iceland' ||
      REGION_GRIND_QUOTAS[biomeId].count <= 0
    ) {
      continue;
    }
    const zoneDef = BIOMES[biomeId];
    const nightTpls = Object.values(ENEMY_BESTIARY).filter(
      (e) => !e.isBoss && e.biome === biomeId && e.spawnTime === 'night' && e.tier <= zoneDef.maxTier + 1
    );
    const candidates = [...(walkablePools[biomeId] ?? [])];
    if (nightTpls.length === 0 || candidates.length === 0) continue;

    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    const targetNightCount = Math.min(18, nightTpls.length, candidates.length);
    let spawnedForBiome = 0;
    for (let i = 0; i < candidates.length && spawnedForBiome < targetNightCount; i++) {
      const pos = candidates[i];
      const key = `${pos.x},${pos.y}`;
      if (occupied.has(key)) continue;
      if (
        isSafeTownTile(pos.x, pos.y, 'world') ||
        getBlockedZoneAt(pos.x, pos.y) ||
        isCoordInSafeTown(pos.x, pos.y, biomeId)
      ) {
        continue;
      }
      if (heroPos && Math.hypot(pos.x - heroPos.x, pos.y - heroPos.y) < 3) continue;
      const rolled = rollVerifiedMobAtTile(
        mapGrid,
        pos.x,
        pos.y,
        heroTier,
        heroPos,
        rng,
        effectiveHeroLevel,
        'night',
        { campaignComplete }
      );
      const forcedNightTpl =
        ENEMY_BESTIARY[rolled.enemyId]?.spawnTime === 'night'
          ? ENEMY_BESTIARY[rolled.enemyId]
          : nightTpls[spawnedForBiome % nightTpls.length];
      occupied.add(key);
      spawnedForBiome++;
      extra.push({
        id: `night-${biomeId}-${spawnedForBiome}`,
        enemyId: forcedNightTpl.id,
        sprite: forcedNightTpl.id as RoamingEntity['sprite'],
        name: forcedNightTpl.name,
        x: pos.x,
        y: pos.y,
        biome: biomeId,
        terrainTile: rolled.terrainTile,
        tier: campaignComplete
          ? rolled.tier
          : Math.max(zoneDef.minTier, Math.min(zoneDef.maxTier, forcedNightTpl.tier)),
        level: rolled.level,
        isBoss: false,
        defeated: false,
        spawnTime: 'night',
        ...createOrganicMobMeta(mapGrid, pos.x, pos.y, rng),
      });
    }
  }
  return extra;
}

function createNocturnalPacksForGreece(
  greeceGrid: ReturnType<typeof generateAncientGreeceMap>,
  occupied: Set<string>,
  heroTier = 1,
  heroLevel?: number,
  heroPos: { x: number; y: number } | null = null,
  rng: () => number = Math.random,
  campaignComplete = false
): RoamingEntity[] {
  const extra: RoamingEntity[] = [];
  const effectiveHeroLevel = heroLevel ?? Math.max(1, (heroTier - 1) * 25 + 1);
  const nightTpls = Object.values(ENEMY_BESTIARY).filter(
    (e) => !e.isBoss && e.biome === 'ancient_greece' && e.spawnTime === 'night'
  );
  if (nightTpls.length === 0) return extra;

  let tplIdx = 0;
  for (const island of ANCIENT_GREECE_ISLANDS) {
    const candidates: { x: number; y: number }[] = [];
    for (let y = island.y1; y <= island.y2; y++) {
      for (let x = island.x1; x <= island.x2; x++) {
        const key = `${x},${y}`;
        if (occupied.has(key)) continue;
        const cell = greeceGrid[y]?.[x];
        if (!cell || !cell.walkable || cell.biome !== 'ancient_greece') continue;
        if (getGreeceIslandAt(x, y).id !== island.id) continue;
        candidates.push({ x, y });
      }
    }
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    let spawned = 0;
    for (let i = 0; i < candidates.length && spawned < 3; i++) {
      const pos = candidates[i];
      if (heroPos && Math.hypot(pos.x - heroPos.x, pos.y - heroPos.y) < 3) continue;
      const tpl = nightTpls[tplIdx++ % nightTpls.length];
      const rolled = rollVerifiedMobAtTile(
        greeceGrid,
        pos.x,
        pos.y,
        heroTier,
        heroPos,
        rng,
        effectiveHeroLevel,
        'night',
        { campaignComplete }
      );
      occupied.add(`${pos.x},${pos.y}`);
      spawned++;
      extra.push({
        id: `night-greece-${island.id}-${spawned}`,
        enemyId: tpl.id,
        sprite: tpl.id as RoamingEntity['sprite'],
        name: tpl.name,
        x: pos.x,
        y: pos.y,
        biome: 'ancient_greece',
        terrainTile: rolled.terrainTile,
        tier: campaignComplete ? rolled.tier : Math.max(1, Math.min(10, island.tier)),
        level: rolled.level,
        isBoss: false,
        defeated: false,
        spawnTime: 'night',
        ...createOrganicMobMeta(greeceGrid, pos.x, pos.y, rng),
      });
    }
  }
  return extra;
}

export function syncEntitiesForTimeOfDay(
  currentEntities: RoamingEntity[],
  mapId: ActiveWorldMapId,
  mapGrid: MapTileCell[][],
  walkablePools: Record<BiomeId, { x: number; y: number }[]>,
  heroTier: number,
  heroLevel: number,
  heroPos: { x: number; y: number },
  timeOfDay: 'day' | 'night',
  defeatedBossIds: string[],
  isAscended = false,
  campaignComplete = false
): RoamingEntity[] {
  if (timeOfDay === 'day') {
    const dayFiltered: RoamingEntity[] = [];
    for (const e of currentEntities) {
      if (e.isRaid || e.isDungeonEncounter) {
        dayFiltered.push(e);
        continue;
      }
      if (e.isBloodMoonBossSpawn) {
        continue;
      }
      const tpl = ENEMY_BESTIARY[e.enemyId];
      const isNocturnal = tpl?.spawnTime === 'night' || e.spawnTime === 'night' || e.id.startsWith('night-');
      if (e.isBoss || e.isWorldEvent) {
        if (isNocturnal) {
          // Despawn nocturnal bosses and night world events during Day time
          continue;
        }
        dayFiltered.push(e);
        continue;
      }
      if (e.id.startsWith('night-')) {
        // Despawn dedicated nocturnal prowler packs at Day time
        continue;
      }
      if (isNocturnal) {
        // Reroll ambient mob slot to a valid daytime enemy
        const rerolled = rollVerifiedMobAtTile(
          mapGrid,
          e.x,
          e.y,
          heroTier,
          heroPos,
          Math.random,
          heroLevel,
          'day',
          { campaignComplete }
        );
        dayFiltered.push({
          ...e,
          enemyId: rerolled.enemyId,
          sprite: rerolled.sprite,
          name: rerolled.name,
          biome: rerolled.biome,
          terrainTile: rerolled.terrainTile,
          tier: rerolled.tier,
          level: rerolled.level,
          spawnTime: rerolled.spawnTime,
        });
        continue;
      }
      dayFiltered.push(e);
    }
    return dayFiltered;
  }

  // timeOfDay === 'night': ensure nocturnal node bosses + dedicated night packs are spawned
  const nextEntities = [...currentEntities];
  const existingIds = new Set(nextEntities.map((e) => e.id));
  const existingBossIds = new Set(nextEntities.filter((e) => e.isBoss && !e.isRaid).map((e) => e.enemyId));
  const occupied = new Set<string>([`${heroPos.x},${heroPos.y}`]);
  for (const e of nextEntities) {
    if (!e.defeated || e.isBoss) occupied.add(`${e.x},${e.y}`);
  }

  const nodes = mapId === 'ancient_greece' ? GREECE_NODES : WORLD_NODES;
  for (const node of nodes) {
    occupied.add(`${node.x},${node.y}`);
    if (node.kind === 'boss' && node.enemyId) {
      const tpl = ENEMY_BESTIARY[node.enemyId];
      if (tpl && tpl.spawnTime === 'night' && !existingIds.has(node.id) && !existingBossIds.has(tpl.id)) {
        nextEntities.push(
          auditEntityAtCoordinate(
            {
              id: node.id,
              enemyId: tpl.id,
              sprite: tpl.id as RoamingEntity['sprite'],
              name: tpl.name,
              x: node.x,
              y: node.y,
              biome: mapId === 'ancient_greece' ? 'ancient_greece' : tpl.biome,
              tier: tpl.tier,
              level: tpl.level,
              isBoss: true,
              defeated: defeatedBossIds.includes(tpl.id),
              spawnTime: 'night',
              aiStance: 'breathe',
              bobSpeed: 0.75,
              bobPhase: Math.random() * Math.PI * 2,
              idleDelayMs: 1400 + Math.round(Math.random() * 1400),
            },
            mapGrid,
            heroTier,
            heroPos,
            heroLevel,
            'night',
            { isAscended, campaignComplete }
          )
        );
        existingIds.add(node.id);
        existingBossIds.add(tpl.id);
      }
    }
  }

  const hasNightPacks = nextEntities.some((e) => e.id.startsWith('night-'));
  if (!hasNightPacks) {
    const packs =
      mapId === 'ancient_greece'
        ? createNocturnalPacksForGreece(greeceMapGridRefCache ?? mapGrid, occupied, heroTier, heroLevel, heroPos, Math.random, campaignComplete)
        : createNocturnalPacksForWorld(mapGrid, walkablePools, occupied, heroTier, heroLevel, heroPos, Math.random, campaignComplete);
    nextEntities.push(...packs);
  }

  return nextEntities;
}

let greeceMapGridRefCache: ReturnType<typeof generateAncientGreeceMap> | null = null;

export function createInitialEntities(
  mapGrid: ReturnType<typeof generateWorldMap>,
  heroTier = 1,
  rng: () => number = Math.random,
  heroLevel?: number,
  timeOfDay: 'day' | 'night' = getTimeOfDay(),
  isAscended = false,
  campaignComplete = false
): RoamingEntity[] {
  const effectiveHeroLevel = heroLevel ?? Math.max(1, (heroTier - 1) * 25 + 1);
  const entities: RoamingEntity[] = [];
  const occupied = new Set<string>();

  for (const loc of Object.values(TIER_HORSEMAN_LOCATIONS)) {
    occupied.add(`${loc.x},${loc.y}`);
  }
  for (const node of WORLD_NODES) {
    occupied.add(`${node.x},${node.y}`);
    if (node.kind === 'boss' && node.enemyId) {
      const tpl =
        ENEMY_BESTIARY[node.enemyId] ??
        (isImmortalEnemyId(node.enemyId)
          ? buildImmortalEnemyTemplate(node.enemyId, isAscended)
          : undefined);
      if (tpl) {
        if (tpl.spawnTime === 'night' && timeOfDay === 'day') {
          continue;
        }
        entities.push(
          auditEntityAtCoordinate(
            {
              id: node.id,
              enemyId: tpl.id,
              sprite: tpl.id as RoamingEntity['sprite'],
              name: tpl.name,
              x: node.x,
              y: node.y,
              biome: tpl.biome,
              tier: tpl.tier,
              level: tpl.level,
              isBoss: true,
              defeated: false,
              spawnTime: tpl.spawnTime ?? 'any',
              aiStance: 'breathe',
              bobSpeed: 0.75,
              bobPhase: rng() * Math.PI * 2,
              idleDelayMs: 1400 + Math.round(rng() * 1400),
            },
            mapGrid,
            heroTier,
            null,
            effectiveHeroLevel,
            timeOfDay,
            { isAscended }
          )
        );
      }
    }
  }

  // Spawn The Hippocampus on a verified Mediterranean coastal/maritime reef tile
  const medHippocampus = rollCoastalHippocampusSpawn(mapGrid, heroTier, rng, {
    targetBiome: 'mediterranean',
    occupied,
    isAscended,
  });
  if (medHippocampus) {
    occupied.add(`${medHippocampus.x},${medHippocampus.y}`);
    entities.push(medHippocampus);
  }

  const walkablePools = collectWalkableBiomeTiles(mapGrid);

  const getZonePackDensityProfile = (zoneMinTier: number, zoneMaxTier: number) => {
    // Act 1 / Tier 1 zones: sparse solo & duo encounters with breathing room for new characters
    if (zoneMaxTier <= 1) {
      return {
        countScale: 0.24,
        packQuotaRatio: 0.15,
        minExtraMates: 1,
        maxExtraMates: 1,
        packSpacingSq: 32,
      };
    }
    // Early Act 2 / Tier 2 zones: light roaming patrols with wider spacing
    if (zoneMinTier <= 1 || zoneMaxTier <= 2) {
      return {
        countScale: 0.34,
        packQuotaRatio: 0.24,
        minExtraMates: 1,
        maxExtraMates: 1,
        packSpacingSq: 26,
      };
    }
    // Early-mid zones (Tier 3–4): moderate group count and 2–3 mob skirmish packs
    if (zoneMinTier <= 3 && zoneMaxTier <= 5) {
      return {
        countScale: 0.54,
        packQuotaRatio: 0.42,
        minExtraMates: 1,
        maxExtraMates: 2,
        packSpacingSq: 16,
      };
    }
    // High-tier zones (Tier 5+): full tactical 3–4 mob warbands
    return {
      countScale: 1.0,
      packQuotaRatio: 0.82,
      minExtraMates: 2,
      maxExtraMates: 3,
      packSpacingSq: 9,
    };
  };

  for (const [biomeId, cfg] of Object.entries(REGION_GRIND_QUOTAS) as [
    BiomeId,
    { count: number; pool: (keyof typeof ENEMY_BESTIARY)[] }
  ][]) {
    if (biomeId === 'iceland' || cfg.count <= 0) continue;
    const candidates = [...(walkablePools[biomeId] ?? [])];
    if (candidates.length === 0) continue;

    // Organic Fisher-Yates shuffle
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }

    const zoneDef = BIOMES[biomeId];
    const packDensity = getZonePackDensityProfile(zoneDef.minTier, zoneDef.maxTier);
    const minZoneCap = zoneDef.maxTier <= 1 ? 6 : zoneDef.maxTier <= 2 ? 8 : 10;
    const targetCount = Math.min(Math.max(minZoneCap, Math.round(cfg.count * packDensity.countScale)), candidates.length);
    const picked: Array<{ x: number; y: number; packId?: string }> = [];

    // Score clearing / chokepoint / off-road pocket seeds higher so packs guard tactical terrain
    const countAdjacentObstacles = (tx: number, ty: number): number => {
      let obs = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const nc = mapGrid[ty + dy]?.[tx + dx];
          if (nc && (!nc.walkable || nc.obstacle)) obs++;
        }
      }
      return obs;
    };

    // Pass 1: Tier-scaled intentional mob groups (lighter & sparser in low-level zones, denser in high-tier regions)
    const clusterQuota = Math.floor(targetCount * packDensity.packQuotaRatio);
    let seedCursor = 0;
    let packSerial = 0;
    while (picked.length < clusterQuota && seedCursor < candidates.length) {
      const seed = candidates[seedCursor++];
      const seedKey = `${seed.x},${seed.y}`;
      if (occupied.has(seedKey) || hasNearbySpawn(seed.x, seed.y, picked, packDensity.packSpacingSq)) continue;

      const seedCell = mapGrid[seed.y]?.[seed.x];
      const adjObs = countAdjacentObstacles(seed.x, seed.y);
      // Prefer off-road clearings, ruins, and chokepoint pockets over bare open roads
      if (seedCell?.tile === 'road' && rng() < 0.72) continue;
      if (adjObs === 0 && rng() < 0.35 && seedCursor < candidates.length * 0.7) continue;

      packSerial++;
      const packId = `pack-${biomeId}-${packSerial}`;
      occupied.add(seedKey);
      picked.push({ x: seed.x, y: seed.y, packId });

      const extraMates =
        packDensity.minExtraMates === packDensity.maxExtraMates
          ? packDensity.minExtraMates
          : rng() < 0.45
            ? packDensity.maxExtraMates
            : packDensity.minExtraMates;
      const nearby = candidates.filter((c) => {
        if (occupied.has(`${c.x},${c.y}`)) return false;
        const d2 = (c.x - seed.x) * (c.x - seed.x) + (c.y - seed.y) * (c.y - seed.y);
        return d2 >= 1 && d2 <= 7;
      });
      // Sort mates closest first with light jitter so packs cluster tightly
      nearby.sort((a, b) => {
        const da = (a.x - seed.x) * (a.x - seed.x) + (a.y - seed.y) * (a.y - seed.y);
        const db = (b.x - seed.x) * (b.x - seed.x) + (b.y - seed.y) * (b.y - seed.y);
        return da - db + (rng() - 0.5) * 1.5;
      });
      for (let k = 0; k < extraMates && nearby.length > 0 && picked.length < clusterQuota; k++) {
        const mate = nearby.shift()!;
        occupied.add(`${mate.x},${mate.y}`);
        picked.push({ x: mate.x, y: mate.y, packId });
      }
    }

    // Pass 2: Remaining scouts / chokepoint sentinels (keep wider separation in low-level zones)
    const soloDistSteps = packDensity.packSpacingSq >= 18 ? [12, 6, 3] : [5, 2, 1];
    for (const minDistSq of soloDistSteps) {
      for (let i = 0; i < candidates.length && picked.length < targetCount; i++) {
        const c = candidates[i];
        const key = `${c.x},${c.y}`;
        if (occupied.has(key)) continue;
        if (minDistSq > 1 && rng() < 0.2) continue;
        if (!hasNearbySpawn(c.x, c.y, picked, minDistSq)) {
          occupied.add(key);
          picked.push({ x: c.x, y: c.y });
        }
      }
    }

    picked.forEach((pos, idx) => {
      const rolled = rollVerifiedMobAtTile(
        mapGrid,
        pos.x,
        pos.y,
        heroTier,
        null,
        rng,
        effectiveHeroLevel,
        timeOfDay,
        { campaignComplete }
      );
      const organicMeta = createOrganicMobMeta(mapGrid, pos.x, pos.y, rng);
      entities.push({
        id: `mob-${biomeId}-${idx + 1}`,
        enemyId: rolled.enemyId,
        sprite: rolled.sprite,
        name: rolled.name,
        x: pos.x,
        y: pos.y,
        biome: rolled.biome,
        terrainTile: rolled.terrainTile,
        tier: rolled.tier,
        level: rolled.level,
        isBoss: false,
        defeated: false,
        spawnTime: rolled.spawnTime,
        packId: pos.packId,
        ...organicMeta,
      });
    });
  }

  if (timeOfDay === 'night') {
    entities.push(
      ...createNocturnalPacksForWorld(
        mapGrid,
        walkablePools,
        occupied,
        heroTier,
        effectiveHeroLevel,
        null,
        rng,
        campaignComplete
      )
    );
  }

  return entities;
}

export function createInitialGreeceEntities(
  greeceGrid: ReturnType<typeof generateAncientGreeceMap>,
  heroTier = 1,
  rng: () => number = Math.random,
  heroLevel?: number,
  timeOfDay: 'day' | 'night' = getTimeOfDay(),
  isAscended = false,
  campaignComplete = false
): RoamingEntity[] {
  greeceMapGridRefCache = greeceGrid;
  const effectiveHeroLevel = heroLevel ?? Math.max(1, (heroTier - 1) * 25 + 1);
  const entities: RoamingEntity[] = [];
  const occupied = new Set<string>();

  for (const port of GREECE_PORTS) {
    occupied.add(`${port.x},${port.y}`);
  }
  for (const node of GREECE_NODES) {
    occupied.add(`${node.x},${node.y}`);
    if (node.kind === 'boss' && node.enemyId) {
      const tpl =
        ENEMY_BESTIARY[node.enemyId] ??
        (isImmortalEnemyId(node.enemyId)
          ? buildImmortalEnemyTemplate(node.enemyId, isAscended)
          : undefined);
      if (tpl) {
        if (tpl.spawnTime === 'night' && timeOfDay === 'day') {
          continue;
        }
        entities.push(
          auditEntityAtCoordinate(
            {
              id: node.id,
              enemyId: tpl.id,
              sprite: tpl.id as RoamingEntity['sprite'],
              name: tpl.name,
              x: node.x,
              y: node.y,
              biome: 'ancient_greece',
              tier: tpl.tier,
              level: tpl.level,
              isBoss: true,
              defeated: false,
              spawnTime: tpl.spawnTime ?? 'any',
              aiStance: 'breathe',
              bobSpeed: 0.75,
              bobPhase: rng() * Math.PI * 2,
              idleDelayMs: 1400 + Math.round(rng() * 1400),
            },
            greeceGrid,
            heroTier,
            null,
            effectiveHeroLevel,
            timeOfDay,
            { isAscended, campaignComplete }
          )
        );
      }
    }
  }

  for (const island of ANCIENT_GREECE_ISLANDS) {
    const candidates: { x: number; y: number }[] = [];
    const roadFallback: { x: number; y: number }[] = [];
    for (let y = island.y1; y <= island.y2; y++) {
      for (let x = island.x1; x <= island.x2; x++) {
        const key = `${x},${y}`;
        if (occupied.has(key)) continue;
        const cell = greeceGrid[y]?.[x];
        if (!cell || !cell.walkable || cell.biome !== 'ancient_greece') continue;
        if (getGreeceIslandAt(x, y).id !== island.id) continue;
        if (cell.tile === 'road') {
          roadFallback.push({ x, y });
        } else {
          candidates.push({ x, y });
        }
      }
    }
    const pool = candidates.length >= 20 ? candidates : [...candidates, ...roadFallback];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const picked: Array<{ x: number; y: number; packId?: string }> = [];
    // Low-tier Greek islands have fewer monster groups & smaller pack sizes than high-tier islands
    const gIsLowTier = island.tier <= 2;
    const gIsMidTier = island.tier >= 3 && island.tier <= 4;
    const baseQuota = island.tier <= 1 ? 5 : gIsLowTier ? 7 : gIsMidTier ? 12 : 24;
    const quota = Math.min(baseQuota, pool.length);
    const packQuota = Math.floor(quota * (gIsLowTier ? 0.2 : gIsMidTier ? 0.42 : 0.8));
    const gSpacingSq = gIsLowTier ? 28 : gIsMidTier ? 16 : 8;
    let gPackSerial = 0;
    let gCursor = 0;
    while (picked.length < packQuota && gCursor < pool.length) {
      const seed = pool[gCursor++];
      const seedKey = `${seed.x},${seed.y}`;
      if (occupied.has(seedKey) || hasNearbySpawn(seed.x, seed.y, picked, gSpacingSq)) continue;
      gPackSerial++;
      const packId = `pack-greece-${island.id}-${gPackSerial}`;
      occupied.add(seedKey);
      picked.push({ x: seed.x, y: seed.y, packId });
      const mates = pool.filter((c) => {
        if (occupied.has(`${c.x},${c.y}`)) return false;
        const d2 = (c.x - seed.x) * (c.x - seed.x) + (c.y - seed.y) * (c.y - seed.y);
        return d2 >= 1 && d2 <= 7;
      });
      const extraMates = gIsLowTier ? 1 : gIsMidTier ? (rng() < 0.45 ? 2 : 1) : rng() < 0.4 ? 3 : 2;
      for (let k = 0; k < extraMates && mates.length > 0 && picked.length < packQuota; k++) {
        const mate = mates.splice(Math.floor(rng() * Math.min(3, mates.length)), 1)[0];
        occupied.add(`${mate.x},${mate.y}`);
        picked.push({ x: mate.x, y: mate.y, packId });
      }
    }
    const gSoloDistSteps = gIsLowTier ? [11, 6, 3] : [5, 2, 1];
    for (const minDistSq of gSoloDistSteps) {
      for (let i = 0; i < pool.length && picked.length < quota; i++) {
        const c = pool[i];
        const key = `${c.x},${c.y}`;
        if (occupied.has(key)) continue;
        if (!hasNearbySpawn(c.x, c.y, picked, minDistSq)) {
          occupied.add(key);
          picked.push({ x: c.x, y: c.y });
        }
      }
    }
    picked.forEach((pos, idx) => {
      const rolled = rollVerifiedMobAtTile(
        greeceGrid,
        pos.x,
        pos.y,
        heroTier,
        null,
        rng,
        effectiveHeroLevel,
        timeOfDay,
        { campaignComplete }
      );
      const organicMeta = createOrganicMobMeta(greeceGrid, pos.x, pos.y, rng);
      entities.push({
        id: `mob-${island.id}-${idx + 1}`,
        enemyId: rolled.enemyId,
        sprite: rolled.sprite,
        name: rolled.name,
        x: pos.x,
        y: pos.y,
        biome: 'ancient_greece',
        terrainTile: rolled.terrainTile,
        tier: rolled.tier,
        level: rolled.level,
        isBoss: false,
        defeated: false,
        packId: pos.packId,
        spawnTime: rolled.spawnTime,
        ...organicMeta,
      });
    });
  }

  if (timeOfDay === 'night') {
    entities.push(
      ...createNocturnalPacksForGreece(
        greeceGrid,
        occupied,
        heroTier,
        effectiveHeroLevel,
        null,
        rng
      )
    );
  }

  return entities;
}

function createEmptyFog(width = MAP_WIDTH, height = MAP_HEIGHT): number[][] {
  return createEmptyFogGrid(width, height);
}

function revealFogAtPos(
  grid: number[][],
  px: number,
  py: number,
  radius = 8
): number[][] {
  const ceilR = Math.ceil(radius + 0.35);
  const r2 = (radius + 0.35) * (radius + 0.35);
  return grid.map((row, y) => {
    const dy = y - py;
    const inBand = Math.abs(dy) <= ceilR;
    const has2 = row.indexOf(2) !== -1;
    if (!inBand && !has2) return row;
    let changed = false;
    const nextRow = row.map((cell, x) => {
      const dx = x - px;
      const nextVal = inBand && dx * dx + dy * dy <= r2 ? 2 : cell > 0 ? 1 : 0;
      if (nextVal !== cell) changed = true;
      return nextVal;
    });
    return changed ? nextRow : row;
  });
}

function createInitialBounties(): BountyQuest[] {
  return [
    {
      id: 'bounty_uk_1',
      title: 'Albion Woad Extermination',
      biome: 'uk',
      targetCount: 3,
      currentCount: 0,
      rewardSouls: 120,
      completed: false,
    },
    {
      id: 'bounty_scand_1',
      title: 'Norse Raiding Party Quota',
      biome: 'scandinavia',
      targetCount: 4,
      currentCount: 0,
      rewardSouls: 250,
      completed: false,
    },
    {
      id: 'bounty_med_1',
      title: 'Mediterranean Incursion Quota',
      biome: 'mediterranean',
      targetCount: 3,
      currentCount: 0,
      rewardSouls: 350,
      completed: false,
    },
    {
      id: 'bounty_americas_1',
      title: 'Jaguar Stalker Purge',
      biome: 'north_america',
      targetCount: 3,
      currentCount: 0,
      rewardSouls: 400,
      completed: false,
    },
  ];
}

const BASE_UNLOCKED_SUBCLASSES = [
  'warrior_1',
  'mage_1',
  'rogue_1',
  'warden_1',
  'shadowmancer_1',
  'monk_1',
  'sword_dancer_1',
  'exorcist_1',
  'blood_mage_1',
  'skald_1',
];

function computeActiveHeroTier(level: number, archetype: ArchetypeId, unlockedSubClasses: string[]): number {
  const levelTier = Math.min(10, Math.floor(level / 25) + 1);
  let archMaxTier = 1;
  for (const id of unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES) {
    if (id.startsWith(`${archetype}_`)) {
      const parts = id.split('_');
      const t = parseInt(parts[parts.length - 1] ?? '0', 10);
      if (!isNaN(t) && t > archMaxTier) {
        archMaxTier = t;
      }
    }
  }
  return Math.max(levelTier, archMaxTier);
}

const DEFAULT_ARCHETYPE_HERO_NAMES: Record<ArchetypeId, string> = {
  warrior: 'Aethric Warden',
  mage: 'Khemite Magus',
  rogue: 'Ashur Shadowrunner',
  warden: 'Sylvan Spiritkeeper',
  blood_mage: 'Vladislav Hemomancer',

  exorcist: 'Occult Banisher',
  shadowmancer: 'Nyx Veilbinder',
  monk: 'Sifu Kai',
  sword_dancer: 'Amina Al-Shehai',
  skald: 'Torvald Skaldson',
};

const DEFAULT_STARTER_SKILL_BY_ARCHETYPE: Record<ArchetypeId, string> = {
  warrior: 'warrior_bone_crusher_slam',
  mage: 'omnimancer_cinder_lance',
  rogue: 'rogue_decoy_feint',
  warden: 'warden_spirit_hound_lunge',
  blood_mage: 'bm_sanguine_bolt',

  exorcist: 'exorcist_hexed_chalk_sigil',
  shadowmancer: 'shadowmancer_rift_edge_slash',
  monk: 'monk_tiger_storm_stance',
  sword_dancer: 'sd_conjure_twin_blades',
  skald: 'skald_iron_strike',
};

const getLineageDefaultSkillKit = (archetype: ArchetypeId): string[] => {
  const ids = SKILL_CATALOG.filter((s) => s.archetype === archetype).map((s) => s.id);
  return ids.length > 0 ? ids.slice(0, 9) : [DEFAULT_STARTER_SKILL_BY_ARCHETYPE[archetype]];
};

const MONK_STARTER_SKILL_KIT = getLineageDefaultSkillKit('monk');

const SWORD_DANCER_STARTER_SKILL_KIT = getLineageDefaultSkillKit('sword_dancer');

const DEFAULT_ECHOES_BY_ARCHETYPE: Record<ArchetypeId, string[]> = {
  warrior: ['echo_colossus_bastion', 'echo_solar_zenith'],
  mage: ['echo_solar_zenith', 'echo_rogue_windrunner'],
  rogue: ['echo_rogue_windrunner', 'echo_solar_zenith'],
  warden: ['echo_worldroot_pack', 'echo_solar_zenith'],
  blood_mage: ['echo_revenant_7_sanguimancer', 'echo_solar_zenith'],

  exorcist: ['echo_shadowmancer_1_acolyte', 'echo_solar_zenith'],
  shadowmancer: ['echo_shadowmancer_1_acolyte', 'echo_rogue_windrunner'],
  monk: ['echo_monk_1_initiate', 'echo_solar_zenith'],
  sword_dancer: ['echo_sword_dancer_1_initiate', 'echo_solar_zenith'],
  skald: ['echo_colossus_bastion', 'echo_solar_zenith'],
};

function createInitialHero(archetype: ArchetypeId = 'warrior', customName?: string): HeroBuildState {
  const starter = createStarterInventory();
  const baseEquipped: Partial<Record<EquipmentSlot, string>> = {};
  for (const [slotKey, instId] of Object.entries(starter.equippedSlots) as [
    EquipmentSlot,
    string | undefined
  ][]) {
    if (!instId) continue;
    const inst = starter.lootInventory.find((i) => i.instanceId === instId);
    const tpl = inst ? getLootTemplate(inst.templateId) : undefined;
    if (
      tpl &&
      isItemUsableByClass(tpl, archetype) &&
      ((slotKey !== 'Weapon' && slotKey !== 'Off-Hand') ||
        hasNativeClassAffinity(tpl, archetype))
    ) {
      baseEquipped[slotKey] = instId;
    }
  }
  if (!baseEquipped.Weapon) {
    const preferredRogueBow =
      archetype === 'rogue'
        ? starter.lootInventory.find((i) => {
            const tpl = getLootTemplate(i.templateId);
            return (
              tpl &&
              tpl.slot === 'Weapon' &&
              isBowWeapon(tpl) &&
              isItemUsableByClass(tpl, archetype)
            );
          })
        : undefined;
    const preferredMonkStaff =
      archetype === 'monk'
        ? starter.lootInventory.find((i) => {
            const tpl = getLootTemplate(i.templateId);
            return (
              tpl &&
              tpl.slot === 'Weapon' &&
              isQuarterstaffWeapon(tpl) &&
              isItemUsableByClass(tpl, archetype)
            );
          })
        : undefined;
    const nativeClassWeapon = starter.lootInventory.find((i) => {
      const tpl = getLootTemplate(i.templateId);
      return (
        tpl &&
        tpl.slot === 'Weapon' &&
        hasNativeClassAffinity(tpl, archetype) &&
        isItemUsableByClass(tpl, archetype)
      );
    });
    const classWeapon =
      preferredRogueBow ??
      preferredMonkStaff ??
      nativeClassWeapon ??
      starter.lootInventory.find((i) => {
        const tpl = getLootTemplate(i.templateId);
        return tpl && tpl.slot === 'Weapon' && isItemUsableByClass(tpl, archetype);
      });
    if (classWeapon) {
      baseEquipped.Weapon = classWeapon.instanceId;
    }
  }
  if (archetype === 'rogue' && !baseEquipped['Off-Hand']) {
    const starterQuiver = starter.lootInventory.find((i) => {
      const tpl = getLootTemplate(i.templateId);
      return tpl && tpl.slot === 'Off-Hand' && isQuiverOffHand(tpl) && isItemUsableByClass(tpl, archetype);
    });
    if (starterQuiver) {
      baseEquipped['Off-Hand'] = starterQuiver.instanceId;
    }
  }
  if (baseEquipped.Weapon) {
    const wInst = starter.lootInventory.find((i) => i.instanceId === baseEquipped.Weapon);
    const wTpl = wInst ? getLootTemplate(wInst.templateId) : undefined;
    if (isTwoHandedWeapon(wTpl) || baseEquipped['Off-Hand'] === baseEquipped.Weapon) {
      delete baseEquipped['Off-Hand'];
    }
  }

  const initialActiveSkills = getLineageDefaultSkillKit(archetype);
  const draft: HeroBuildState = {
    name: customName?.trim() || DEFAULT_ARCHETYPE_HERO_NAMES[archetype],
    archetype,
    equippedSpriteSkin: 'class_default',
    equippedCrownAccessory: 'none',
    monkMasteryBranch: 'tempest_striker',
    swordDancerMasteryBranch: 'first_rank_ansei',
    ascensionId: null,
    classAscensions: {},
    druidForm: null,
    tier: 1,
    level: 1,
    xp: 0,
    gold: 180,
    souls: 150,
    eventCurrency: 0,
    autoEquip: false,
    salvageBelowRarity: null,
    unlockedSubClasses: [...BASE_UNLOCKED_SUBCLASSES],
    buildGuide: createInitialBuildGuideState(archetype),
    bounties: createInitialBounties(),
    hp: 295,
    maxHp: 295,
    potions: 3,
    manaPotions: 2,
    manaPotionsDrunk: 0,
    energyPotions: 0,
    cleansingPotions: 2,
    torches: 2,
    viewDistancePotions: 1,
    bossRunes: 1,
    raidRunes: 1,
    torchBuffRemainingSec: 0,
    viewDistanceBuffRemainingSec: 0,
    openedChestIds: [],
    overworldAfflictions: [],
    bloodMageSelfBleed: null,
    raidConsumables: {},
    raidIntensity: 'standard',
    activeRaids: {},
    equippedSlots: baseEquipped,
    lootInventory: starter.lootInventory,
    unlockedSpecialisationIds: [],
    equippedSpecialisationId: null,
    ownedPetIds: [],
    equippedPetId: null,
    petCustomNames: {},
    petTameLogs: [],
    inheritedSkillIds: [...(DEFAULT_ECHOES_BY_ARCHETYPE[archetype] ?? DEFAULT_STARTER_ECHO_IDS)],
    equippedActiveSkillIds: initialActiveSkills,
    skillRanks: {},
    purchasedSkillIds: [],
    arcaneVellum: 2,
    craftedSpellIds: [],
    spellCraftParts: {},
    customCraftedSpells: [],
    classSkillLoadouts: {
      warrior: getLineageDefaultSkillKit('warrior'),
      mage: getLineageDefaultSkillKit('mage'),
      rogue: getLineageDefaultSkillKit('rogue'),
      warden: getLineageDefaultSkillKit('warden'),
      blood_mage: getLineageDefaultSkillKit('blood_mage'),

      exorcist: getLineageDefaultSkillKit('exorcist'),
      shadowmancer: getLineageDefaultSkillKit('shadowmancer'),
      monk: getLineageDefaultSkillKit('monk'),
      sword_dancer: getLineageDefaultSkillKit('sword_dancer'),
      skald: getLineageDefaultSkillKit('skald'),
    },
    classEquipmentLoadouts: {
      warrior: archetype === 'warrior' ? baseEquipped : {},
      mage: archetype === 'mage' ? baseEquipped : {},
      rogue: archetype === 'rogue' ? baseEquipped : {},
      warden: archetype === 'warden' ? baseEquipped : {},
      blood_mage: archetype === 'blood_mage' ? baseEquipped : {},
      exorcist: archetype === 'exorcist' ? baseEquipped : {},
      shadowmancer: archetype === 'shadowmancer' ? baseEquipped : {},
      monk: archetype === 'monk' ? baseEquipped : {},
      sword_dancer: archetype === 'sword_dancer' ? baseEquipped : {},
      skald: archetype === 'skald' ? baseEquipped : {},
    },
    ownedSupportRunes: [],
    skillSupportSockets: {},
    classSkillSupportLoadouts: {},
    zodiacAstralLoom: createDefaultZodiacAstralLoomState(archetype),
    vanHelsingQuest: {
      accepted: false,
      vampiresSlain: 0,
      completed: false,
    },
    zoneQuests: {},
    defeatedBossIds: [],
    dungeonClears: {},
    activatedObeliskIds: [],
    unlockedShrineIds: [],
    lastUnlockedShrineId: undefined,
    fountainCooldowns: {},
    unlockedAchievementIds: [],
    playtimeSeconds: 0,
    duelistDecks: createInitialDuelistDecks(),
    activeDuelistDeckId: 'preset_1',
    duelistWins: {},
    unlockedDuelistCosmetics: [],
    temporaryDuelistBuffs: [],
    activeShrineBuffs: {},
    discoveredLoreObeliskIds: [],
    unlockedMerchantSkins: [],
    gauntletHighestFloor: 0,
    gauntletActiveRun: null,
    dungeonCarryover: null,
    discoveredZoneIds: [DEFAULT_STARTING_ZONE_ID],
    discoveredTownIds: ['town_londinium'],
    unlockedAct: 1,
    unlockedSubZoneIds: [DEFAULT_STARTING_ZONE_ID],
    completedDungeonIds: [],
    acquiredProgressionKeys: [],
    hiberniaTravelUnlocked: false,
    orinZodiacUnlocked: false,
    icelandThingvellirUnlocked: false,
    soulReliquary: {
      harvestedSouls: [],
      beelzebubSoulReaped: false,
    },
    paleRidersHarvestQuest: {
      active: false,
      deathManifestedAtUluru: false,
      hellUnsealed: false,
      empoweredForBeelzebub: false,
      beelzebubSlain: false,
    },
    seenStorySceneIds: [],
    newGamePlusCycle: 0,
    grind: {
      totalSteps: 0,
      enemiesSlain: 0,
      synergiesDetonated: 0,
      ancestralEchoesTriggered: 0,
      damageDealtTotal: 0,
      shrinesVisited: 0,
      apepSlainCount: 0,
      talosSlainCount: 0,
      goldEarnedTotal: 0,
      mapExploredPct: 0,
    },
  };
  const totals = computeHeroTotalStats(draft);
  return {
    ...draft,
    hp: totals.maxHp,
    maxHp: totals.maxHp,
    resource: totals.maxResource,
  };
}

function sanitizeLoadedHero(parsed: Partial<HeroBuildState> | null): HeroBuildState {
  if (!parsed) return createInitialHero();
  try {
    const rawArchStr = String(parsed.archetype ?? 'warrior');
    const hadRevenantBloodUnlock =
      CRIMSON_MOON_DLC_ENABLED &&
      (Boolean(parsed.vanHelsingQuest?.completed) ||
        (Array.isArray(parsed.unlockedSubClasses) &&
          parsed.unlockedSubClasses.includes('blood_mage_7')) ||
        (Array.isArray(parsed.equippedActiveSkillIds) &&
          parsed.equippedActiveSkillIds.some(
            (id) => SKILL_CATALOG.find((s) => s.id === id)?.archetype === 'blood_mage'
          )));
    const parsedArch: ArchetypeId = (() => {
      const lowered = rawArchStr.trim().toLowerCase();
      if (lowered === 'revenant') {
        return hadRevenantBloodUnlock ? 'blood_mage' : 'mage';
      }
      const norm = normalizeArchetypeId(rawArchStr, 'warrior');
      if (!CRIMSON_MOON_DLC_ENABLED && norm === 'blood_mage') {
        return 'exorcist';
      }
      return norm;
    })();
    const base = createInitialHero(parsedArch, parsed.name);
    const rawSlots = parsed.equippedSlots ?? base.equippedSlots;
    const sanitizedSlots: Partial<Record<EquipmentSlot, string>> = {};
    const rawInv =
      Array.isArray(parsed.lootInventory) && parsed.lootInventory.length > 0
        ? parsed.lootInventory.map((item) => {
            if (!item) return item;
            if (item.rarity && !(item.rarity in RARITY_CONFIG)) {
              const { rarity: _invalidRarity, ...rest } = item;
              return rest;
            }
            const remappedTemplateId =
              LEGACY_MYTHIC_TEMPLATE_ALIASES[item.templateId] ?? item.templateId;
            const nextItem =
              remappedTemplateId !== item.templateId
                ? { ...item, templateId: remappedTemplateId }
                : item;
            if (nextItem.rarity === 'Mythic') {
              const baseTpl = getLootTemplate(nextItem.templateId);
              if (baseTpl && baseTpl.rarity !== 'Mythic') {
                return { ...nextItem, rarity: 'Ornate' as const, rarityRollPct: 200 };
              }
              return { ...nextItem, rarityRollPct: 800 };
            }
            return nextItem;
          })
        : [...base.lootInventory];
    // Backfill newly introduced starter items (Helmet, Legs, Feet, Warden Totem) for existing saves
    for (const starterInst of base.lootInventory) {
      if (!rawInv.some((item) => item.templateId === starterInst.templateId)) {
        rawInv.push(starterInst);
      }
    }
    const parsedTierEst = Math.max(1, Math.floor(Number(parsed.tier) || 1));
    const inv = rawInv.map((item) => {
      if (!item) return item;
      const tpl = resolveLootInstanceTemplate(item);
      if (!tpl) return item;
      if (tpl.isUltraMythic) {
        return item.affixes && item.affixes.length > 0 ? { ...item, affixes: [] } : item;
      }
      if (!Array.isArray(item.affixes) || item.affixes.length === 0) {
        return {
          ...item,
          affixes: resolveItemAffixes(item, tpl, parsedTierEst),
        };
      }
      return item;
    });
    const arch = parsedArch;
    const sanitizedClassAscensions: Partial<Record<ArchetypeId, ClassAscensionId>> = {};
    if (parsed.classAscensions && typeof parsed.classAscensions === 'object') {
      for (const [archKey, ascVal] of Object.entries(parsed.classAscensions) as [ArchetypeId, ClassAscensionId | undefined][]) {
        if (!ascVal) continue;
        const def = getAscensionDef(ascVal);
        if (def && def.archetype === archKey) {
          sanitizedClassAscensions[archKey] = def.id;
        }
      }
    }
    const rawParsedAscDef = getAscensionDef(parsed.ascensionId);
    const sanitizedAscensionId: ClassAscensionId | null =
      sanitizedClassAscensions[arch] ??
      (rawParsedAscDef && rawParsedAscDef.archetype === arch ? rawParsedAscDef.id : null);
    if (sanitizedAscensionId) {
      sanitizedClassAscensions[arch] = sanitizedAscensionId;
    }
    // Beast morphs apply strictly inside combat; keep out-of-combat state unmorphed
    const sanitizedDruidForm: DruidFormId | null = null;

    for (const [slotKey, instId] of Object.entries(rawSlots) as [EquipmentSlot, string | undefined][]) {
      if (!instId) continue;
      const inst = inv.find((i) => i.instanceId === instId);
      const tpl = inst ? resolveLootInstanceTemplate(inst) : undefined;
      if (
        tpl &&
        canEquipTemplateInSlot(tpl, slotKey, sanitizedAscensionId) &&
        isItemUsableByClass(tpl, arch, sanitizedAscensionId)
      ) {
        sanitizedSlots[slotKey] = instId;
      }
    }
    if (sanitizedSlots.Weapon) {
      const wInst = inv.find((i) => i.instanceId === sanitizedSlots.Weapon);
      const wTpl = wInst ? resolveLootInstanceTemplate(wInst) : undefined;
      const offInst = sanitizedSlots['Off-Hand']
        ? inv.find((i) => i.instanceId === sanitizedSlots['Off-Hand'])
        : undefined;
      const offTpl = offInst ? resolveLootInstanceTemplate(offInst) : undefined;
      const isBerserker = sanitizedAscensionId === 'warrior_berserker';
      if (
        (!isBerserker && isTwoHandedWeapon(wTpl)) ||
        sanitizedSlots['Off-Hand'] === sanitizedSlots.Weapon ||
        (offTpl && !canPairOffHandWithWeapon(wTpl, offTpl, sanitizedAscensionId))
      ) {
        delete sanitizedSlots['Off-Hand'];
      }
    }
    // Auto-equip newly added Helmet/Legs/Feet starter gear if those slots were absent in an older save
    for (const newSlot of ['Helmet', 'Legs', 'Feet'] as EquipmentSlot[]) {
      if (!sanitizedSlots[newSlot] && !(rawSlots && newSlot in rawSlots)) {
        const fallbackInst = inv.find((i) => {
          const t = resolveLootInstanceTemplate(i);
          return t && t.slot === newSlot && isItemUsableByClass(t, arch, sanitizedAscensionId);
        });
        if (fallbackInst) {
          sanitizedSlots[newSlot] = fallbackInst.instanceId;
        }
      }
    }

    const normalizedParsedSubClasses = (parsed.unlockedSubClasses ?? [])
      .map((id) => {
        if (id === 'monk_t9_boghisattav' || id === 'monk_9_boghisattav') {
          return 'monk_9';
        }
        if (id === 'warden_t9_chrimeria_binder' || id === 'warden_9_chrimeria') {
          return 'warden_9';
        }
        if (id === 'blood_mage_10_nosferatu') {
          return 'blood_mage_10';
        }
        if (id === 'mage_10_prime_omnimancer' || id === 'omnimancer_10') {
          return 'mage_10';
        }
        if (id.startsWith('omnimancer_')) {
          return `mage_${id.slice('omnimancer_'.length)}`;
        }
        return id;
      })
      .filter((id) => !id.startsWith('revenant_'));
    const rawMergedSubClasses = Array.from(
      new Set([...BASE_UNLOCKED_SUBCLASSES, ...normalizedParsedSubClasses])
    );
    const saveHeroLevel = typeof parsed.level === 'number' ? parsed.level : 1;
    const hasLegacyBloodMageUnlock =
      CRIMSON_MOON_DLC_ENABLED &&
      (Boolean(parsed.vanHelsingQuest?.completed) ||
        rawMergedSubClasses.includes('blood_mage_7') ||
        parsedArch === 'blood_mage');
    const preSyncUnlockedSubClasses = hasLegacyBloodMageUnlock && !rawMergedSubClasses.includes('blood_mage_7')
      ? [...rawMergedSubClasses, 'blood_mage_7']
      : rawMergedSubClasses;
    const mergedUnlockedSubClasses = syncUnlockedMilestonesForLevel(
      preSyncUnlockedSubClasses,
      saveHeroLevel
    );

    const validUnlockedSpecs = normalizeUnlockedSpecialisationIds(
      parsed.unlockedSpecialisationIds
    );
    const mergedTierForSpec = Math.max(
      typeof parsed.tier === 'number' ? parsed.tier : 1,
      computeActiveHeroTier(typeof parsed.level === 'number' ? parsed.level : 1, arch, mergedUnlockedSubClasses)
    );
    const normEquippedId = normalizeSpecialisationId(
      typeof parsed.equippedSpecialisationId === 'string'
        ? parsed.equippedSpecialisationId
        : null
    );
    const rawEquippedSpec = normEquippedId ? SPECIALISATION_BY_ID[normEquippedId] : undefined;
    const validEquippedSpecId =
      rawEquippedSpec &&
      validUnlockedSpecs.includes(rawEquippedSpec.id) &&
      mergedTierForSpec >= rawEquippedSpec.minTier
        ? rawEquippedSpec.id
        : null;
    const activeSpecSkillIds = validEquippedSpecId
      ? SPECIALISATION_BY_ID[validEquippedSpecId].skillIds
      : [];

    const rawLegacySkillLoadouts = parsed.classSkillLoadouts as
      | Record<string, string[] | undefined>
      | undefined;
    const migratedMageSkillLoadout =
      rawArchStr === 'omnimancer' && Array.isArray(rawLegacySkillLoadouts?.omnimancer)
        ? rawLegacySkillLoadouts.omnimancer
        : Array.isArray(rawLegacySkillLoadouts?.mage)
          ? rawLegacySkillLoadouts.mage
          : getLineageDefaultSkillKit('mage');
    const savedLoadouts: Record<ArchetypeId, string[]> = {
      warrior: Array.isArray(rawLegacySkillLoadouts?.warrior)
        ? rawLegacySkillLoadouts.warrior
        : getLineageDefaultSkillKit('warrior'),
      mage: migratedMageSkillLoadout,
      rogue: Array.isArray(rawLegacySkillLoadouts?.rogue)
        ? rawLegacySkillLoadouts.rogue
        : getLineageDefaultSkillKit('rogue'),
      warden: Array.isArray(rawLegacySkillLoadouts?.warden)
        ? rawLegacySkillLoadouts.warden
        : getLineageDefaultSkillKit('warden'),
      blood_mage: Array.isArray(rawLegacySkillLoadouts?.blood_mage)
        ? rawLegacySkillLoadouts.blood_mage
        : getLineageDefaultSkillKit('blood_mage'),
      exorcist: Array.isArray(rawLegacySkillLoadouts?.exorcist)
        ? rawLegacySkillLoadouts.exorcist
        : getLineageDefaultSkillKit('exorcist'),
      shadowmancer: Array.isArray(rawLegacySkillLoadouts?.shadowmancer)
        ? rawLegacySkillLoadouts.shadowmancer
        : getLineageDefaultSkillKit('shadowmancer'),
      monk: Array.isArray(rawLegacySkillLoadouts?.monk)
        ? rawLegacySkillLoadouts.monk
        : [...MONK_STARTER_SKILL_KIT],
      sword_dancer: Array.isArray(rawLegacySkillLoadouts?.sword_dancer)
        ? rawLegacySkillLoadouts.sword_dancer
        : [...SWORD_DANCER_STARTER_SKILL_KIT],
      skald: Array.isArray(rawLegacySkillLoadouts?.skald)
        ? rawLegacySkillLoadouts.skald
        : getLineageDefaultSkillKit('skald'),
    };
    const validPurchased = Array.isArray(parsed.purchasedSkillIds)
      ? parsed.purchasedSkillIds.filter((id) => SHOP_SKILLS.some((s) => s.id === id))
      : [];
    const validSpellCraftParts: Partial<Record<SpellCraftPartId, number>> = {};
    if (
      parsed.spellCraftParts &&
      typeof parsed.spellCraftParts === 'object' &&
      !Array.isArray(parsed.spellCraftParts)
    ) {
      for (const [partKey, rawQty] of Object.entries(parsed.spellCraftParts)) {
        if (
          Object.prototype.hasOwnProperty.call(SPELL_CRAFT_PART_BY_ID, partKey) &&
          typeof rawQty === 'number' &&
          Number.isFinite(rawQty) &&
          rawQty > 0
        ) {
          validSpellCraftParts[partKey as SpellCraftPartId] = Math.floor(rawQty);
        }
      }
    }
    const validCustomCraftedSpells: CustomCraftedSpellRecipe[] = [];
    if (Array.isArray(parsed.customCraftedSpells)) {
      const seenCustomIds = new Set<string>();
      for (const entry of parsed.customCraftedSpells) {
        if (!entry || typeof entry !== 'object') continue;
        if (typeof entry.id !== 'string' || !entry.id.trim() || seenCustomIds.has(entry.id)) continue;
        const core1 = SPELL_CRAFT_PART_BY_ID[entry.core1Id];
        const core2 = SPELL_CRAFT_PART_BY_ID[entry.core2Id];
        const stone = SPELL_CRAFT_PART_BY_ID[entry.stoneId];
        const inscr = SPELL_CRAFT_PART_BY_ID[entry.inscriptionId];
        const cat = SPELL_CRAFT_PART_BY_ID[entry.catalystId];
        if (
          core1?.kind === 'core' &&
          core2?.kind === 'core' &&
          stone?.kind === 'stone' &&
          inscr?.kind === 'inscription' &&
          cat?.kind === 'catalyst'
        ) {
          seenCustomIds.add(entry.id);
          validCustomCraftedSpells.push({
            id: entry.id,
            name:
              typeof entry.name === 'string' && entry.name.trim().length > 0
                ? entry.name.trim().slice(0, 42)
                : generateDefaultCraftedSpellName({
                    core1Id: entry.core1Id,
                    core2Id: entry.core2Id,
                    stoneId: entry.stoneId,
                    inscriptionId: entry.inscriptionId,
                    catalystId: entry.catalystId,
                  }),
            core1Id: entry.core1Id,
            core2Id: entry.core2Id,
            stoneId: entry.stoneId,
            inscriptionId: entry.inscriptionId,
            catalystId: entry.catalystId,
            forgedAtTier:
              typeof entry.forgedAtTier === 'number' && Number.isFinite(entry.forgedAtTier)
                ? Math.max(1, Math.min(10, Math.floor(entry.forgedAtTier)))
                : 1,
            createdAt:
              typeof entry.createdAt === 'number' && Number.isFinite(entry.createdAt)
                ? entry.createdAt
                : Date.now(),
          });
        }
      }
    }
    const compiledHeroCraftedSkills = getHeroCraftedSkills({
      craftedSpellIds: Array.isArray(parsed.craftedSpellIds) ? parsed.craftedSpellIds : [],
      customCraftedSpells: validCustomCraftedSpells,
    });
    const compiledCraftedIdSet = new Set(compiledHeroCraftedSkills.map((s) => s.id));
    const validCrafted = Array.from(
      new Set([
        ...(Array.isArray(parsed.craftedSpellIds)
          ? parsed.craftedSpellIds.filter((id) => compiledCraftedIdSet.has(id))
          : []),
        ...validCustomCraftedSpells.map((c) => c.id),
      ])
    );
    const validAllIds = new Set([
      ...SKILL_CATALOG.map((s) => s.id),
      ...validPurchased,
      ...validCrafted,
      ...activeSpecSkillIds,
    ]);
    const activeSpecSkillLookup = new Map<string, typeof SKILL_CATALOG[number]>();
    for (const s of SKILL_CATALOG) activeSpecSkillLookup.set(s.id, s);
    for (const s of SHOP_SKILLS) activeSpecSkillLookup.set(s.id, s);
    for (const s of compiledHeroCraftedSkills) activeSpecSkillLookup.set(s.id, s);
    for (const s of getActiveSpecialisationSkills({
      tier: parsed.tier ?? 1,
      equippedSpecialisationId: parsed.equippedSpecialisationId,
      unlockedSpecialisationIds: parsed.unlockedSpecialisationIds,
    })) {
      activeSpecSkillLookup.set(s.id, s);
    }
    const saveSlotCap = getActiveSkillSlotCap(
      Math.max(mergedTierForSpec, getMaxUnlockedTier(mergedUnlockedSubClasses))
    );
    const sanitizeClassLoadout = (
      ids: string[] | undefined,
      fallbackIds: string[],
      targetArch: ArchetypeId
    ): string[] => {
      const targetAscId = sanitizedClassAscensions[targetArch] ?? null;
      const cleaned = sanitizeEquippedActiveSkillIds({
        skillIds: Array.isArray(ids) ? ids : [],
        activeArchetype: targetArch,
        activeSlotCap: saveSlotCap,
        unlockedSubClasses: mergedUnlockedSubClasses,
        heroLevel: saveHeroLevel,
        ascensionId: targetAscId,
        skillLookup: activeSpecSkillLookup,
        purchasedSkillIds: validPurchased,
        craftedSpellIds: validCrafted,
        equippedSpecialisationId: validEquippedSpecId,
        normalizeId: normalizeLegacySkillId,
      });
      return cleaned.length > 0 ? cleaned : fallbackIds;
    };
    const syncedLoadouts: Record<ArchetypeId, string[]> = {
      warrior: sanitizeClassLoadout(savedLoadouts.warrior, getLineageDefaultSkillKit('warrior'), 'warrior'),
      mage: sanitizeClassLoadout(savedLoadouts.mage, getLineageDefaultSkillKit('mage'), 'mage'),
      rogue: sanitizeClassLoadout(savedLoadouts.rogue, getLineageDefaultSkillKit('rogue'), 'rogue'),
      warden: sanitizeClassLoadout(savedLoadouts.warden, getLineageDefaultSkillKit('warden'), 'warden'),
      blood_mage: sanitizeClassLoadout(savedLoadouts.blood_mage, getLineageDefaultSkillKit('blood_mage'), 'blood_mage'),

      exorcist: sanitizeClassLoadout(savedLoadouts.exorcist, getLineageDefaultSkillKit('exorcist'), 'exorcist'),
      shadowmancer: sanitizeClassLoadout(savedLoadouts.shadowmancer, getLineageDefaultSkillKit('shadowmancer'), 'shadowmancer'),
      monk: sanitizeClassLoadout(savedLoadouts.monk, [...MONK_STARTER_SKILL_KIT], 'monk'),
      sword_dancer: sanitizeClassLoadout(savedLoadouts.sword_dancer, [...SWORD_DANCER_STARTER_SKILL_KIT], 'sword_dancer'),
      skald: sanitizeClassLoadout(savedLoadouts.skald, getLineageDefaultSkillKit('skald'), 'skald'),
    };
    const activeAscForSave = sanitizedClassAscensions[arch] ?? sanitizedAscensionId;
    const savedActiveSkills = Array.isArray(parsed.equippedActiveSkillIds)
      ? sanitizeEquippedActiveSkillIds({
          skillIds: parsed.equippedActiveSkillIds,
          activeArchetype: arch,
          activeSlotCap: saveSlotCap,
          unlockedSubClasses: mergedUnlockedSubClasses,
          heroLevel: saveHeroLevel,
          ascensionId: activeAscForSave,
          skillLookup: activeSpecSkillLookup,
          purchasedSkillIds: validPurchased,
          craftedSpellIds: validCrafted,
          equippedSpecialisationId: validEquippedSpecId,
          normalizeId: normalizeLegacySkillId,
        })
      : syncedLoadouts[arch];
    const finalActiveSkills =
      savedActiveSkills.length > 0 ? savedActiveSkills : syncedLoadouts[arch];
    syncedLoadouts[arch] = finalActiveSkills;

    const sanitizeEquipSlots = (
      raw: Partial<Record<EquipmentSlot, string>> | undefined,
      targetArch: ArchetypeId
    ): Partial<Record<EquipmentSlot, string>> => {
      const result: Partial<Record<EquipmentSlot, string>> = {};
      if (!raw) return result;
      const targetAscId = sanitizedClassAscensions[targetArch] ?? null;
      const isBerserker = targetAscId === 'warrior_berserker';
      for (const [slotKey, instId] of Object.entries(raw) as [EquipmentSlot, string | undefined][]) {
        if (!instId) continue;
        const inst = inv.find((i) => i.instanceId === instId);
        const tpl = inst ? resolveLootInstanceTemplate(inst) : undefined;
        if (
          tpl &&
          canEquipTemplateInSlot(tpl, slotKey, targetAscId) &&
          isItemUsableByClass(tpl, targetArch, targetAscId)
        ) {
          result[slotKey] = instId;
        }
      }
      if (result.Weapon) {
        const wInst = inv.find((i) => i.instanceId === result.Weapon);
        const wTpl = wInst ? resolveLootInstanceTemplate(wInst) : undefined;
        const offInst = result['Off-Hand']
          ? inv.find((i) => i.instanceId === result['Off-Hand'])
          : undefined;
        const offTpl = offInst ? resolveLootInstanceTemplate(offInst) : undefined;
        if (
          (!isBerserker && isTwoHandedWeapon(wTpl)) ||
          result['Off-Hand'] === result.Weapon ||
          (offTpl && !canPairOffHandWithWeapon(wTpl, offTpl, targetAscId))
        ) {
          delete result['Off-Hand'];
        }
      }
      return result;
    };

    const rawLegacyEquipLoadouts = parsed.classEquipmentLoadouts as
      | Record<string, Partial<Record<EquipmentSlot, string>> | undefined>
      | undefined;
    const savedEquipLoadouts: Record<ArchetypeId, Partial<Record<EquipmentSlot, string>>> = {
      warrior: sanitizeEquipSlots(rawLegacyEquipLoadouts?.warrior, 'warrior'),
      mage: sanitizeEquipSlots(
        rawArchStr === 'omnimancer'
          ? rawLegacyEquipLoadouts?.omnimancer ?? rawLegacyEquipLoadouts?.mage
          : rawLegacyEquipLoadouts?.mage,
        'mage'
      ),
      rogue: sanitizeEquipSlots(rawLegacyEquipLoadouts?.rogue, 'rogue'),
      warden: sanitizeEquipSlots(rawLegacyEquipLoadouts?.warden, 'warden'),
      blood_mage: sanitizeEquipSlots(
        rawLegacyEquipLoadouts?.blood_mage ?? rawLegacyEquipLoadouts?.revenant,
        'blood_mage'
      ),
      exorcist: sanitizeEquipSlots(
        rawLegacyEquipLoadouts?.exorcist,
        'exorcist'
      ),
      shadowmancer: sanitizeEquipSlots(rawLegacyEquipLoadouts?.shadowmancer, 'shadowmancer'),
      monk: sanitizeEquipSlots(rawLegacyEquipLoadouts?.monk, 'monk'),
      sword_dancer: sanitizeEquipSlots(rawLegacyEquipLoadouts?.sword_dancer, 'sword_dancer'),
      skald: sanitizeEquipSlots(rawLegacyEquipLoadouts?.skald, 'skald'),
    };
    savedEquipLoadouts[arch] = sanitizedSlots;

    const migratedEchoIds = sanitizeInheritedEchoIds(parsed.inheritedSkillIds, mergedUnlockedSubClasses);
    const normalizeSavedSkinId = (rawVal: unknown): HeroSpriteSkinId => {
      const rawStr = String(rawVal ?? 'class_default');
      const alias =
        rawStr === 'blood_mage_t10_count'
          ? 'blood_mage_t10_nosferatu_archon'
          : rawStr === 'mage_t10_prime_omnimancer'
            ? 'mage_t10_pangaean'
            : rawStr === 'monk_t9_boghisattav'
              ? 'monk_t9_astral_bodhisattva'
              : rawStr === 'warden_t9_chrimeria_binder'
                ? 'warden_t9_primordial_druid'
                : rawStr;
      if (alias === 'owner_crowned' || alias.startsWith('omnimancer_')) {
        return 'class_default';
      }
      if (
        alias.startsWith('revenant_t7') ||
        alias.startsWith('revenant_t8') ||
        alias.startsWith('revenant_t9') ||
        alias.startsWith('revenant_t10')
      ) {
        return `blood_mage_${alias.slice('revenant_'.length)}` as HeroSpriteSkinId;
      }
      if (alias.startsWith('revenant_')) {
        return 'class_default';
      }
      return (alias as HeroSpriteSkinId) ?? 'class_default';
    };
    const sanitizedSpriteSkin: HeroSpriteSkinId = normalizeSavedSkinId(parsed.equippedSpriteSkin);
    const sanitizedClassSpriteSkins: Partial<Record<ArchetypeId, HeroSpriteSkinId>> = {};
    if (parsed.classSpriteSkins && typeof parsed.classSpriteSkins === 'object') {
      for (const [kArch, vSkin] of Object.entries(parsed.classSpriteSkins)) {
        if (typeof vSkin !== 'string') continue;
        const cleanSkin = normalizeSavedSkinId(vSkin);
        if (
          cleanSkin === 'class_default' ||
          isTransformationSkinUnlocked(cleanSkin, saveHeroLevel, mergedUnlockedSubClasses)
        ) {
          sanitizedClassSpriteSkins[kArch as ArchetypeId] = cleanSkin;
        }
      }
    }
    if (sanitizedSpriteSkin !== 'class_default' && !sanitizedClassSpriteSkins[arch]) {
      sanitizedClassSpriteSkins[arch] = sanitizedSpriteSkin;
    }
    const sanitizedCrownAccessory: CrownAccessoryId =
      parsed.equippedCrownAccessory ?? 'none';

    const sanitizedRaidConsumables: Partial<Record<RaidConsumableTier, number>> = {};
    if (parsed.raidConsumables && typeof parsed.raidConsumables === 'object') {
      for (const tierKey of [5, 6, 7, 8, 9, 10] as RaidConsumableTier[]) {
        const val = parsed.raidConsumables[tierKey];
        if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
          sanitizedRaidConsumables[tierKey] = Math.floor(val);
        }
      }
    }

    const sanitizedActiveRaids: Record<string, PersistentRaidState> = {};
    if (parsed.activeRaids && typeof parsed.activeRaids === 'object') {
      for (const [bossKey, entry] of Object.entries(parsed.activeRaids)) {
        if (entry && typeof entry.bossId === 'string' && RAID_BOSSES[entry.bossId]) {
          sanitizedActiveRaids[bossKey] = entry;
        }
      }
    }

    const legacyRaidRuneTotal = Object.values(sanitizedRaidConsumables).reduce(
      (sum, count) => sum + (count ?? 0),
      0
    );

    const sanitizeCount = (val: unknown, fallback: number): number =>
      typeof val === 'number' && Number.isFinite(val) ? Math.max(0, Math.floor(val)) : fallback;

    const validSalvageRarities: LootRarity[] = [
      'Basic',
      'Standard',
      'Advanced',
      'Legendary',
      'Ornate',
      'Mythic',
    ];
    const sanitizedSalvageRarity: LootRarity | null =
      parsed.salvageBelowRarity && validSalvageRarities.includes(parsed.salvageBelowRarity)
        ? parsed.salvageBelowRarity
        : null;

    const sanitizedOwnedPets = Array.isArray(parsed.ownedPetIds)
      ? Array.from(
          new Set(
            parsed.ownedPetIds.filter(
              (id): id is string => typeof id === 'string' && Boolean(PET_BY_ID[id])
            )
          )
        )
      : [];
    const rawEquippedPetId =
      typeof parsed.equippedPetId === 'string' && PET_BY_ID[parsed.equippedPetId]
        ? parsed.equippedPetId
        : null;
    const sanitizedEquippedPetId =
      canHeroUsePets(arch) &&
      rawEquippedPetId &&
      sanitizedOwnedPets.includes(rawEquippedPetId)
        ? rawEquippedPetId
        : null;
    const sanitizedPetTameLogs: PetTameLogEntry[] = Array.isArray(parsed.petTameLogs)
      ? parsed.petTameLogs
          .filter(
            (entry): entry is PetTameLogEntry =>
              Boolean(entry) &&
              typeof entry.id === 'string' &&
              typeof entry.timestamp === 'number' &&
              typeof entry.petId === 'string' &&
              Boolean(PET_BY_ID[entry.petId]) &&
              typeof entry.petName === 'string' &&
              typeof entry.enemyName === 'string'
          )
          .slice(0, 120)
      : [];

    const sanitizedPetCustomNames: Record<string, string> = {};
    if (parsed.petCustomNames && typeof parsed.petCustomNames === 'object' && !Array.isArray(parsed.petCustomNames)) {
      for (const [petId, rawCustomName] of Object.entries(parsed.petCustomNames)) {
        if (!PET_BY_ID[petId] || typeof rawCustomName !== 'string') continue;
        const cleanName = sanitizePetCustomName(rawCustomName);
        if (cleanName) {
          sanitizedPetCustomNames[petId] = cleanName;
        }
      }
    }

      const legacyEnergyToMigrate = sanitizeCount(parsed.energyPotions, 0);
      const mergedManaPotions = sanitizeCount(parsed.manaPotions, 2) + legacyEnergyToMigrate;

    const merged: HeroBuildState = {
      ...base,
      ...parsed,
      archetype: arch,
      manaPotions: mergedManaPotions,
      manaPotionsDrunk: sanitizeCount(parsed.manaPotionsDrunk, 0),
      energyPotions: 0,
      ownedPetIds: sanitizedOwnedPets,
      equippedPetId: sanitizedEquippedPetId,
      petCustomNames: sanitizedPetCustomNames,
      petTameLogs: sanitizedPetTameLogs,
      equippedSpriteSkin: sanitizedSpriteSkin,
      classSpriteSkins: sanitizedClassSpriteSkins,
      equippedCrownAccessory: sanitizedCrownAccessory,
      monkMasteryBranch:
        parsed.monkMasteryBranch === 'iron_lotus' || parsed.monkMasteryBranch === 'astral_ascetic'
          ? parsed.monkMasteryBranch
          : 'tempest_striker',
      swordDancerMasteryBranch:
        parsed.swordDancerMasteryBranch === 'aegis_sword_saint' ||
        parsed.swordDancerMasteryBranch === 'shatter_edge_ascendant'
          ? parsed.swordDancerMasteryBranch
          : 'first_rank_ansei',
      ascensionId: sanitizedAscensionId,
      classAscensions: sanitizedClassAscensions,
      druidForm: sanitizedDruidForm,
      eventCurrency: sanitizeCount(parsed.eventCurrency, 0),
      autoEquip: Boolean(parsed.autoEquip),
      salvageBelowRarity: sanitizedSalvageRarity,
      unlockedSubClasses: mergedUnlockedSubClasses,
      buildGuide: sanitizeBuildGuideState(parsed.buildGuide, arch),
      cleansingPotions: sanitizeCount(parsed.cleansingPotions, 2),
      torches: sanitizeCount(parsed.torches, 2),
      viewDistancePotions: sanitizeCount(parsed.viewDistancePotions, 1),
      bossRunes: sanitizeCount(parsed.bossRunes, 1),
      raidRunes:
        parsed.raidRunes !== undefined
          ? sanitizeCount(parsed.raidRunes, 1)
          : Math.max(1, legacyRaidRuneTotal),
      torchBuffRemainingSec: sanitizeCount(parsed.torchBuffRemainingSec, 0),
      viewDistanceBuffRemainingSec: sanitizeCount(parsed.viewDistanceBuffRemainingSec, 0),
      openedChestIds: Array.isArray(parsed.openedChestIds)
        ? parsed.openedChestIds.filter((id): id is string => typeof id === 'string')
        : [],
      seasonalEventProgress: normalizeSeasonalEventProgressMap(parsed.seasonalEventProgress),
      unlockedTitles: Array.isArray(parsed.unlockedTitles)
        ? Array.from(
            new Set(
              parsed.unlockedTitles.filter(
                (t): t is string => typeof t === 'string' && Boolean(PLAYER_TITLE_CATALOG[t])
              )
            )
          )
        : [],
      equippedTitle:
        typeof parsed.equippedTitle === 'string' &&
        Boolean(PLAYER_TITLE_CATALOG[parsed.equippedTitle]) &&
        Array.isArray(parsed.unlockedTitles) &&
        parsed.unlockedTitles.includes(parsed.equippedTitle)
          ? parsed.equippedTitle
          : null,
      unlockedBonusCards: (() => {
        const raw = parsed.unlockedBonusCards;
        if (!raw || typeof raw !== 'object') return undefined;
        const clean: Record<string, number> = {};
        for (const [k, v] of Object.entries(raw)) {
          if (typeof k === 'string' && typeof v === 'number' && Number.isFinite(v) && v > 0) {
            clean[k] = Math.min(99, Math.floor(v));
          }
        }
        return Object.keys(clean).length > 0 ? clean : undefined;
      })(),
      overworldAfflictions: Array.isArray(parsed.overworldAfflictions)
        ? parsed.overworldAfflictions
        : [],
      raidConsumables: sanitizedRaidConsumables,
      raidIntensity:
        parsed.raidIntensity === 'hardened' || parsed.raidIntensity === 'mythic'
          ? parsed.raidIntensity
          : 'standard',
      activeRaids: sanitizedActiveRaids,
      summoningPads: (() => {
        const cleanPads: Record<string, SummonedPadOccupant> = {};
        if (
          parsed.summoningPads &&
          typeof parsed.summoningPads === 'object' &&
          !Array.isArray(parsed.summoningPads)
        ) {
          for (const [zId, rawOcc] of Object.entries(parsed.summoningPads)) {
            if (
              rawOcc &&
              typeof rawOcc === 'object' &&
              (rawOcc.kind === 'boss' || rawOcc.kind === 'raid') &&
              typeof rawOcc.enemyId === 'string' &&
              typeof rawOcc.name === 'string'
            ) {
              cleanPads[zId] = {
                zoneId: typeof rawOcc.zoneId === 'string' ? rawOcc.zoneId : zId,
                kind: rawOcc.kind,
                enemyId: rawOcc.enemyId,
                name: rawOcc.name,
                sprite: rawOcc.sprite,
                tier: Math.max(1, Math.min(12, Number(rawOcc.tier) || 1)),
                level: Math.max(1, Math.min(300, Number(rawOcc.level) || 1)),
                biome: rawOcc.biome,
                raidIntensity:
                  rawOcc.raidIntensity === 'hardened' || rawOcc.raidIntensity === 'mythic'
                    ? rawOcc.raidIntensity
                    : rawOcc.kind === 'raid'
                      ? 'standard'
                      : undefined,
                summonedAt: Number(rawOcc.summonedAt) || Date.now(),
              };
            }
          }
        }
        return cleanPads;
      })(),
      equippedSlots: sanitizedSlots,
      lootInventory: inv,
      unlockedSpecialisationIds: validUnlockedSpecs,
      equippedSpecialisationId: validEquippedSpecId,
      purchasedSkillIds: validPurchased,
      arcaneVellum:
        typeof parsed.arcaneVellum === 'number' && Number.isFinite(parsed.arcaneVellum)
          ? Math.max(0, Math.floor(parsed.arcaneVellum))
          : 2,
      craftedSpellIds: validCrafted,
      spellCraftParts: validSpellCraftParts,
      customCraftedSpells: validCustomCraftedSpells,
      classSkillLoadouts: syncedLoadouts,
      classEquipmentLoadouts: savedEquipLoadouts,
      equippedActiveSkillIds: finalActiveSkills,
      skillRanks: (() => {
        const cleanRanks: Record<string, number> = {};
        if (parsed.skillRanks && typeof parsed.skillRanks === 'object' && !Array.isArray(parsed.skillRanks)) {
          for (const [rawId, rawRank] of Object.entries(parsed.skillRanks)) {
            if (typeof rawId !== 'string') continue;
            const normId = normalizeLegacySkillId(rawId);
            const rank = clampSkillSoulRank(rawRank);
            if (rank > 1) {
              cleanRanks[normId] = Math.max(cleanRanks[normId] ?? 1, rank);
            }
          }
        }
        return cleanRanks;
      })(),
      ownedSupportRunes: Array.isArray(parsed.ownedSupportRunes)
        ? Array.from(
            new Set(
              parsed.ownedSupportRunes.filter(
                (id): id is SupportRuneId => typeof id === 'string' && ALL_SUPPORT_RUNE_IDS.includes(id as SupportRuneId)
              )
            )
          )
        : [],
      skillSupportSockets: sanitizeSkillSupportSocketMap(parsed.skillSupportSockets),
      classSkillSupportLoadouts: (() => {
        const rawMap = parsed.classSkillSupportLoadouts;
        const cleanMap: Partial<Record<ArchetypeId, Record<string, SkillSupportSocketState>>> = {};
        if (rawMap && typeof rawMap === 'object') {
          for (const [k, v] of Object.entries(rawMap)) {
            if (k in ARCHETYPE_TREES && v) {
              cleanMap[k as ArchetypeId] = sanitizeSkillSupportSocketMap(v);
            }
          }
        }
        cleanMap[arch] = sanitizeSkillSupportSocketMap(parsed.skillSupportSockets);
        return cleanMap;
      })(),
      zodiacAstralLoom: migrateAndSanitizeAstralLoomState({
        archetype: arch,
        zodiacAstralLoom: parsed.zodiacAstralLoom,
        zodiacConstellation: parsed.zodiacConstellation,
        astralConstellation: parsed.astralConstellation,
      }),
      activityLoadouts: sanitizeActivityLoadouts(parsed.activityLoadouts),
      activeActivityLoadoutId: sanitizeActiveActivityLoadoutId(parsed.activeActivityLoadoutId),
      trackedQuestId:
        typeof parsed.trackedQuestId === 'string' && parsed.trackedQuestId.trim().length > 0
          ? parsed.trackedQuestId.trim().slice(0, 80)
          : null,
      taweretTutorial:
        parsed.taweretTutorial && typeof parsed.taweretTutorial === 'object'
          ? parsed.taweretTutorial
          : undefined,
      recentCastSkillIds: Array.isArray(parsed.recentCastSkillIds)
        ? Array.from(
            new Set(
              parsed.recentCastSkillIds
                .filter((id): id is string => typeof id === 'string')
                .map((id) => normalizeLegacySkillId(id))
                .filter((id) => validAllIds.has(id))
            )
          ).slice(0, 3)
        : [],
      lastUsedBattleConsumable:
        parsed.lastUsedBattleConsumable === 'health' ||
        parsed.lastUsedBattleConsumable === 'mana' ||
        parsed.lastUsedBattleConsumable === 'cleansing'
          ? parsed.lastUsedBattleConsumable
          : null,
      inheritedSkillIds: migratedEchoIds,
      unlockedShrineIds: Array.isArray(parsed.unlockedShrineIds) ? parsed.unlockedShrineIds : [],
      lastUnlockedShrineId:
        typeof parsed.lastUnlockedShrineId === 'string' ? parsed.lastUnlockedShrineId : undefined,
      fountainCooldowns:
        parsed.fountainCooldowns && typeof parsed.fountainCooldowns === 'object'
          ? Object.fromEntries(
              Object.entries(parsed.fountainCooldowns).filter(
                ([k, v]) => typeof k === 'string' && typeof v === 'number' && Number.isFinite(v)
              )
            )
          : {},
      playtimeSeconds: typeof parsed.playtimeSeconds === 'number' ? parsed.playtimeSeconds : 0,
      premiumStore: sanitizePremiumStoreEntitlements(parsed.premiumStore),
      duelistDecks:
        Array.isArray(parsed.duelistDecks) && parsed.duelistDecks.length > 0
          ? parsed.duelistDecks.slice(
              0,
              3 + sanitizePremiumStoreEntitlements(parsed.premiumStore).bonusDeckSlots
            )
          : createInitialDuelistDecks(),
      activeDuelistDeckId:
        typeof parsed.activeDuelistDeckId === 'string' ? parsed.activeDuelistDeckId : 'preset_1',
      duelistWins:
        parsed.duelistWins && typeof parsed.duelistWins === 'object'
          ? Object.fromEntries(
              Object.entries(parsed.duelistWins).filter(
                ([k, v]) => typeof k === 'string' && typeof v === 'number' && Number.isFinite(v)
              )
            )
          : {},
      unlockedDuelistCosmetics: Array.isArray(parsed.unlockedDuelistCosmetics)
        ? parsed.unlockedDuelistCosmetics.filter((id): id is string => typeof id === 'string')
        : [],
      temporaryDuelistBuffs: Array.isArray(parsed.temporaryDuelistBuffs)
        ? parsed.temporaryDuelistBuffs.filter(
            (b): b is DuelistTempBuff =>
              Boolean(b) && typeof b.id === 'string' && typeof b.remainingSec === 'number' && b.remainingSec > 0
          )
        : [],
      vanHelsingQuest: {
        accepted: Boolean(parsed.vanHelsingQuest?.accepted),
        vampiresSlain:
          typeof parsed.vanHelsingQuest?.vampiresSlain === 'number'
            ? Math.max(0, Math.floor(parsed.vanHelsingQuest.vampiresSlain))
            : 0,
        completed: Boolean(parsed.vanHelsingQuest?.completed),
      },
      paleBastionQuest: parsed.paleBastionQuest
        ? {
            accepted: Boolean(parsed.paleBastionQuest.accepted),
            spokeToDeath: Boolean(parsed.paleBastionQuest.spokeToDeath),
            visitedWings: Boolean(parsed.paleBastionQuest.visitedWings),
            visitedCrafting: Boolean(parsed.paleBastionQuest.visitedCrafting),
            ascensionTrialCompleted: Boolean(parsed.paleBastionQuest.ascensionTrialCompleted),
            completed: Boolean(parsed.paleBastionQuest.completed),
          }
        : undefined,
      spokenHorsemanQuestIds: Array.isArray(parsed.spokenHorsemanQuestIds)
        ? Array.from(
            new Set(parsed.spokenHorsemanQuestIds.filter((id): id is string => typeof id === 'string'))
          )
        : [],
      astralSpireQuest: parsed.astralSpireQuest
        ? {
            accepted: Boolean(parsed.astralSpireQuest.accepted),
            spokeToAquarius: Boolean(parsed.astralSpireQuest.spokeToAquarius),
            visitedGauntlet: Boolean(parsed.astralSpireQuest.visitedGauntlet),
            visitedConstellation: Boolean(parsed.astralSpireQuest.visitedConstellation),
            completed: Boolean(parsed.astralSpireQuest.completed),
          }
        : undefined,
      zoneQuests: (() => {
        const sanitizedZoneQuests: Record<string, ZoneQuestProgressState> = {};
        if (parsed.zoneQuests && typeof parsed.zoneQuests === 'object' && !Array.isArray(parsed.zoneQuests)) {
          for (const [qId, qVal] of Object.entries(parsed.zoneQuests)) {
            if (!ZONE_QUEST_NPCS_BY_ID[qId] || !qVal || typeof qVal !== 'object') continue;
            sanitizedZoneQuests[qId] = {
              accepted: Boolean(qVal.accepted),
              stage:
                typeof qVal.stage === 'number' && Number.isFinite(qVal.stage)
                  ? Math.max(1, Math.min(5, Math.floor(qVal.stage)))
                  : 1,
              progress:
                typeof qVal.progress === 'number' && Number.isFinite(qVal.progress)
                  ? Math.max(0, Math.floor(qVal.progress))
                  : 0,
              completed: Boolean(qVal.completed),
            };
          }
        }
        return sanitizedZoneQuests;
      })(),
      dungeonClears:
        parsed.dungeonClears && typeof parsed.dungeonClears === 'object'
          ? Object.fromEntries(
              Object.entries(parsed.dungeonClears).filter(
                ([k, v]) => typeof k === 'string' && typeof v === 'number' && Number.isFinite(v)
              )
            )
          : {},
      activeShrineBuffs:
        parsed.activeShrineBuffs && typeof parsed.activeShrineBuffs === 'object'
          ? parsed.activeShrineBuffs
          : {},
      discoveredLoreObeliskIds: Array.isArray(parsed.discoveredLoreObeliskIds)
        ? parsed.discoveredLoreObeliskIds.filter((id): id is string => typeof id === 'string')
        : [],
      unlockedMerchantSkins: Array.isArray(parsed.unlockedMerchantSkins)
        ? (parsed.unlockedMerchantSkins.filter((id) => typeof id === 'string') as HeroSpriteSkinId[])
        : [],
      gauntletHighestFloor:
        typeof parsed.gauntletHighestFloor === 'number' && Number.isFinite(parsed.gauntletHighestFloor)
          ? Math.max(0, Math.floor(parsed.gauntletHighestFloor))
          : 0,
      gauntletActiveRun: parsed.gauntletActiveRun ?? null,
      dungeonCarryover: parsed.dungeonCarryover ?? null,
      ...(() => {
        const effLvl = Math.max(1, Number(parsed.level) || 1);
        const effTier = Math.max(1, Number(parsed.tier) || 1);
        const rawDiscoveredZones = Array.isArray(parsed.discoveredZoneIds)
          ? parsed.discoveredZoneIds
              .filter((z): z is string => typeof z === 'string')
              .map((z) => resolveCampaignZone(z).id)
          : [];
        const rawDiscoveredTowns = Array.isArray(parsed.discoveredTownIds)
          ? parsed.discoveredTownIds
              .filter((t): t is string => typeof t === 'string')
              .map((t) => resolveSafeTownId(t) ?? t)
          : [];
        const rawUnlockedSubZones = Array.isArray(parsed.unlockedSubZoneIds)
          ? parsed.unlockedSubZoneIds
              .filter((z): z is string => typeof z === 'string')
              .map((z) => resolveCampaignZone(z).id)
          : [];
        const existingSouls: HarvestedSoulRecord[] = Array.isArray(
          parsed.soulReliquary?.harvestedSouls
        )
          ? parsed.soulReliquary.harvestedSouls.filter(
              (s): s is HarvestedSoulRecord =>
                Boolean(s) && typeof s.act === 'number' && typeof s.soulName === 'string'
            )
          : [];
        const soulByAct = new Map<number, HarvestedSoulRecord>(
          existingSouls.map((s) => [s.act, s])
        );
        const defeatedRealmsList = Array.isArray(parsed.defeatedStandardRealms)
          ? parsed.defeatedStandardRealms
          : [];
        for (const rId of defeatedRealmsList) {
          const m = ACT_SOUL_MANIFEST.find((entry) => entry.realmId === rId);
          if (m && !soulByAct.has(m.act)) {
            soulByAct.set(m.act, {
              act: m.act,
              realmId: m.realmId,
              bossId: m.bossId,
              bossName: m.bossName,
              soulName: m.soulName,
              harvestedAt: Date.now(),
            });
          }
        }
        const highestSoulAct = Array.from(soulByAct.keys()).reduce((a, b) => Math.max(a, b), 0);
        const icelandSanctuaryReady = Boolean(
          parsed.icelandThingvellirUnlocked || effLvl >= ASCENSION_UNLOCK_LEVEL
        );
        const orinReady = Boolean(
          parsed.orinZodiacUnlocked ||
            parsed.astralSpireQuest?.spokeToAquarius ||
            (parsed.zodiacAstralLoom?.unlockedNodeIds?.length ?? 0) > 3 ||
            highestSoulAct >= 10
        );
        const inferredAct = Math.max(
          1,
          Math.min(
            16,
            typeof parsed.unlockedAct === 'number' ? Math.floor(parsed.unlockedAct) : 1,
            highestSoulAct > 0 ? Math.min(16, highestSoulAct + 1) : 1,
            orinReady ? 10 : 1,
            Math.min(16, effTier)
          )
        );
        const zoneSet = new Set<string>([
          DEFAULT_STARTING_ZONE_ID,
          ...rawDiscoveredZones,
          ...rawUnlockedSubZones,
        ]);
        const townSet = new Set<string>(['town_londinium', ...rawDiscoveredTowns]);
        if (icelandSanctuaryReady) {
          zoneSet.add('zone_iceland_thingvellir');
          townSet.add('town_thingvellir');
        }
        if (orinReady) {
          zoneSet.add('zone_act10_ussuri_taiga');
          townSet.add('town_vladivostok');
        }
        const uluruHarvested = soulByAct.has(16);
        const rawHarvest = parsed.paleRidersHarvestQuest;
        const beelzSlain = Boolean(
          rawHarvest?.beelzebubSlain || parsed.soulReliquary?.beelzebubSoulReaped
        );
        return {
          discoveredZoneIds: Array.from(zoneSet),
          discoveredTownIds: Array.from(townSet),
          unlockedAct: inferredAct,
          unlockedSubZoneIds: Array.from(
            new Set([
              DEFAULT_STARTING_ZONE_ID,
              ...rawUnlockedSubZones,
              ...(icelandSanctuaryReady ? ['zone_iceland_thingvellir'] : []),
              ...(orinReady ? ['zone_act10_ussuri_taiga'] : []),
            ])
          ),
          completedDungeonIds: Array.isArray(parsed.completedDungeonIds)
            ? Array.from(new Set(parsed.completedDungeonIds.filter((id): id is string => typeof id === 'string')))
            : [],
          acquiredProgressionKeys: Array.isArray(parsed.acquiredProgressionKeys)
            ? Array.from(new Set(parsed.acquiredProgressionKeys.filter((k): k is string => typeof k === 'string')))
            : [],
          hiberniaTravelUnlocked: Boolean(parsed.hiberniaTravelUnlocked),
          orinZodiacUnlocked: orinReady,
          icelandThingvellirUnlocked: icelandSanctuaryReady,
          soulReliquary: {
            harvestedSouls: Array.from(soulByAct.values()).sort((a, b) => a.act - b.act),
            beelzebubSoulReaped: beelzSlain,
          },
          paleRidersHarvestQuest: {
            active: Boolean(rawHarvest?.active || uluruHarvested || beelzSlain),
            deathManifestedAtUluru: Boolean(rawHarvest?.deathManifestedAtUluru || uluruHarvested || beelzSlain),
            hellUnsealed: Boolean(rawHarvest?.hellUnsealed || uluruHarvested || beelzSlain),
            empoweredForBeelzebub: Boolean(
              !beelzSlain && (rawHarvest?.empoweredForBeelzebub || uluruHarvested)
            ),
            beelzebubSlain: beelzSlain,
            completedAt: rawHarvest?.completedAt,
          },
          seenStorySceneIds: Array.isArray(parsed.seenStorySceneIds)
            ? Array.from(
                new Set(
                  parsed.seenStorySceneIds.filter(
                    (id): id is string => typeof id === 'string'
                  )
                )
              )
            : [],
          newGamePlusCycle:
            typeof parsed.newGamePlusCycle === 'number' && Number.isFinite(parsed.newGamePlusCycle)
              ? Math.max(0, Math.floor(parsed.newGamePlusCycle))
              : 0,
        };
      })(),
      grind: {
        ...base.grind,
        ...(parsed.grind ?? {}),
      },
    };
    delete (merged as unknown as Record<string, unknown>).equippedArtifactIds;
    if (
      merged.equippedSpriteSkin &&
      merged.equippedSpriteSkin !== 'class_default' &&
      !isTransformationSkinUnlocked(merged.equippedSpriteSkin, merged.level, merged.unlockedSubClasses)
    ) {
      merged.equippedSpriteSkin = 'class_default';
    }
    const totals = computeHeroTotalStats(merged);
    const maxResource = totals.maxResource;
    return {
      ...merged,
      maxHp: totals.maxHp,
      hp: Math.min(totals.maxHp, merged.hp ?? totals.maxHp),
      resource:
        typeof merged.resource === 'number'
          ? Math.max(0, Math.min(maxResource, merged.resource))
          : maxResource,
    };
  } catch {
    return createInitialHero();
  }
}

const DEFAULT_SPAWN = BIOMES.uk.spawnTile;

function sanitizeLoadedMapState(
  rawMap: Partial<SavedMapState> | null | undefined,
  mapGrid: ReturnType<typeof generateWorldMap>
): SavedMapState {
  return migrateMapStateToCurrentDimensions(rawMap, mapGrid);
}

const GREECE_DEFAULT_SPAWN = { x: 36, y: 86 };
const EMPTY_TOWN_ENTITIES: RoamingEntity[] = [];
const EMPTY_TOWN_PORTS: WorldPort[] = [];

export default function App() {
  const mapGrid = useMemo(() => generateWorldMap(), []);
  const greeceMapGrid = useMemo(() => generateAncientGreeceMap(), []);
  const worldWalkablePools = useMemo(() => collectWalkableBiomeTiles(mapGrid), [mapGrid]);
  const greeceWalkablePools = useMemo(() => collectWalkableBiomeTiles(greeceMapGrid), [greeceMapGrid]);

  const [activeMapId, setActiveMapId] = useState<ActiveWorldMapId>('world');
  const activeMapIdRef = useRef<ActiveWorldMapId>(activeMapId);
  activeMapIdRef.current = activeMapId;

  const activeMapGrid = activeMapId === 'ancient_greece' ? greeceMapGrid : mapGrid;
  const baseActiveNodes = useMemo(
    () =>
      (activeMapId === 'ancient_greece' ? GREECE_NODES : WORLD_NODES).filter(
        (n) => n.kind !== 'npc'
      ),
    [activeMapId]
  );
  const activePorts = activeMapId === 'ancient_greece' ? GREECE_PORTS : WORLD_PORTS;
  const activeWalkablePools =
    activeMapId === 'ancient_greece' ? greeceWalkablePools : worldWalkablePools;

  const [dynamicWorldChests, setDynamicWorldChests] = useState<WorldNode[]>(() =>
    spawnRandomTreasureChests({
      mapGrid,
      mapId: 'world',
      walkablePools: worldWalkablePools,
      existingNodes: WORLD_NODES,
      existingDynamicChests: [],
      heroPos: DEFAULT_SPAWN,
      currentBiome: 'uk',
      targetCount: 28,
      maxPerBiome: 3,
    })
  );
  const [dynamicGreeceChests, setDynamicGreeceChests] = useState<WorldNode[]>(() =>
    spawnRandomTreasureChests({
      mapGrid: greeceMapGrid,
      mapId: 'ancient_greece',
      walkablePools: greeceWalkablePools,
      existingNodes: GREECE_NODES,
      existingDynamicChests: [],
      heroPos: GREECE_DEFAULT_SPAWN,
      currentBiome: 'ancient_greece',
      targetCount: 10,
      maxPerBiome: 10,
    })
  );
  const openedRandomChestSessionRef = useRef<Set<string>>(new Set());
  const portArrivalCooldownUntilRef = useRef<number>(0);
  const lastPortSailAtRef = useRef<number>(0);
  const [portVoyageLockedUntil, setPortVoyageLockedUntil] = useState<number>(0);

  const activeDynamicChests =
    activeMapId === 'ancient_greece' ? dynamicGreeceChests : dynamicWorldChests;
  const activeNodes = useMemo(
    () => [...baseActiveNodes, ...activeDynamicChests],
    [baseActiveNodes, activeDynamicChests]
  );

  const [saveSlotSummaries, setSaveSlotSummaries] = useState<SaveSlotSummary[]>(() => {
    migrateLegacySaveToSlot1(mapGrid, sanitizeLoadedHero);
    return listSaveSlotSummaries();
  });
  const [showStartupIntro, setShowStartupIntro] = useState<boolean>(true);
  const [screenState, setScreenState] = useState<'title' | 'character_select' | 'playing'>('title');
  const [titleSubView, setTitleSubView] = useState<'press_start' | 'menu' | 'load'>('press_start');
  const [activeSaveSlot, setActiveSaveSlot] = useState<SaveSlotId>(() => getStoredActiveSlot());
  const [preferredNewGameSlot, setPreferredNewGameSlot] = useState<SaveSlotId>(() => {
    const firstEmpty = listSaveSlotSummaries().find((s) => s.isEmpty)?.slot;
    return firstEmpty ?? getStoredActiveSlot();
  });

  const [hero, setHero] = useState<HeroBuildState>(() => createInitialHero());
  const [bloodMageUnlocked, setBloodMageUnlocked] = useState<boolean>(CRIMSON_MOON_DLC_ENABLED);

  useEffect(() => {
    preloadCoreHdSpriteSheets();
    setBloodMageAccountUnlocked(CRIMSON_MOON_DLC_ENABLED);
    setBloodMageUnlocked(CRIMSON_MOON_DLC_ENABLED);
  }, []);
  const [dayNightNowMs, setDayNightNowMs] = useState<number>(() => Date.now());
  const dayNightInfo = useMemo(() => getDayNightCycleInfo(dayNightNowMs), [dayNightNowMs]);
  const timeOfDay = dayNightInfo.timeOfDay;
  const timeOfDayRef = useRef<'day' | 'night'>(timeOfDay);
  timeOfDayRef.current = timeOfDay;
  const [heroPos, setHeroPos] = useState<{ x: number; y: number }>(() => ({ ...DEFAULT_SPAWN }));
  const [heroDir, setHeroDir] = useState<Direction4>('down');
  const heroDirRef = useRef<Direction4>(heroDir);
  heroDirRef.current = heroDir;
  const [fogGrid, setFogGrid] = useState<number[][]>(() => createEmptyFog());
  const [permanentRevealCenters, setPermanentRevealCenters] = useState<
    { x: number; y: number; r: number }[]
  >([]);
  const [entities, setEntities] = useState<RoamingEntity[]>(() =>
    createInitialEntities(mapGrid, 1, Math.random, 1, getTimeOfDay())
  );
  const inactiveWorldMapRef = useRef<SavedMapState>({
    heroPos: { ...DEFAULT_SPAWN },
    fogGrid: createEmptyFog(MAP_WIDTH, MAP_HEIGHT),
    permanentRevealCenters: [],
  });
  const inactiveWorldEntitiesRef = useRef<RoamingEntity[] | null>(null);
  const inactiveGreeceMapRef = useRef<SavedMapState>({
    heroPos: { ...GREECE_DEFAULT_SPAWN },
    fogGrid: createEmptyFog(GREECE_MAP_WIDTH, GREECE_MAP_HEIGHT),
    permanentRevealCenters: [],
  });
  const inactiveGreeceEntitiesRef = useRef<RoamingEntity[] | null>(null);

  const [activeCombatEntity, setActiveCombatEntity] = useState<RoamingEntity | null>(null);
  const [activePortModal, setActivePortModal] = useState<WorldPort | null>(null);
  const [activeShopBiome, setActiveShopBiome] = useState<BiomeId | null>(null);
  const [liveFeed, setLiveFeed] = useState<LiveActionFeedEntry[]>(() => {
    const ukPort = getBiomePort('uk');
    return [
      {
        id: 'feed-init',
        timestamp: Date.now(),
        category: 'overworld',
        title: 'Expedition Chronicle Started',
        detail: `Begin in Albion (UK). Hunt Druidic & Celtic patrols across the island or sail from Port of Dover (${ukPort.x},${ukPort.y}).`,
        biomeLabel: BIOMES.uk.name,
      },
    ];
  });
  const [lastBattleArchive, setLastBattleArchive] = useState<LastBattleArchive | null>(null);
  const [activeBattleSnapshot, setActiveBattleSnapshot] = useState<ActiveBattleSnapshot | null>(null);
  const [logOverlayOpen, setLogOverlayOpen] = useState(false);
  const [logOverlayTab, setLogOverlayTab] = useState<'feed' | 'battle'>('feed');
  const liveFeedCounterRef = useRef(1);
  const [muted, setMuted] = useState(() => readStoredAudioBoolean('muted', false));
  const [showOptionsModal, setShowOptionsModal] = useState(false);
  const [optionsInitialTab, setOptionsInitialTab] = useState<OptionsTab>('graphics');
  const [devSession, setDevSession] = useState<DevSessionState | null>(null);
  const devSessionRef = useRef<DevSessionState | null>(null);
  devSessionRef.current = devSession;
  const [showDevModeModal, setShowDevModeModal] = useState(false);
  const [showTaweretModal, setShowTaweretModal] = useState(false);
  const [showHorsemanModal, setShowHorsemanModal] = useState(false);
  const [showVanHelsingModal, setShowVanHelsingModal] = useState(false);
  const [buildGuideModal, setBuildGuideModal] = useState<{
    open: boolean;
    tab: BuildGuideTab;
  }>({ open: false, tab: 'forge_helper' });
  const [activeZoneQuestId, setActiveZoneQuestId] = useState<string | null>(null);
  const [questCelebration, setQuestCelebration] = useState<QuestRewardCelebrationData | null>(null);
  const [activeDuelistId, setActiveDuelistId] = useState<string | null>(null);
  const [activeChestReward, setActiveChestReward] = useState<ChestRewardPayload | null>(null);
  const [showSeasonalHubModal, setShowSeasonalHubModal] = useState(false);
  const seasonalEventsState = useSeasonalEventsState();
  const activeSeasonalEventIdsRef = useRef<SeasonalEventId[]>([]);
  activeSeasonalEventIdsRef.current = seasonalEventsState.activeEvents.map((e) => e.def.id);
  const isMidwinterActive = seasonalEventsState.activeEvents.some((e) => e.def.id === 'midwinter');
  const isMidwinterActiveRef = useRef<boolean>(isMidwinterActive);
  isMidwinterActiveRef.current = isMidwinterActive;
  const [dungeonPrompt, setDungeonPrompt] = useState<{
    dungeon: StonehengeDungeonDef;
    x: number;
    y: number;
    tile: TileType;
  } | null>(null);
  const [activeDungeonRun, setActiveDungeonRun] = useState<ActiveDungeonRunState | null>(null);
  const activeDungeonRunRef = useRef<ActiveDungeonRunState | null>(null);
  activeDungeonRunRef.current = activeDungeonRun;
  const [dungeonIntermissionMode, setDungeonIntermissionMode] = useState<
    'complete' | null
  >(null);

  const slotExtrasKey = useCallback((slot: SaveSlotId) => `slot_${slot}`, []);
  const [forgeEndgame, setForgeEndgame] = useState<LocalForgeEndgameSave>(() =>
    loadForgeEndgameExtras(`slot_${getStoredActiveSlot()}`)
  );
  const forgeEndgameRef = useRef<LocalForgeEndgameSave>(forgeEndgame);
  forgeEndgameRef.current = forgeEndgame;

  const [shrineNodeCooldowns, setShrineNodeCooldowns] = useState<Record<string, number>>(
    () => loadGauntletAndWorldExtras(`slot_${getStoredActiveSlot()}`)?.shrineNodeCooldowns ?? {}
  );
  const shrineNodeCooldownsRef = useRef<Record<string, number>>(shrineNodeCooldowns);
  shrineNodeCooldownsRef.current = shrineNodeCooldowns;

  const [gauntletActiveRun, setGauntletActiveRun] = useState<GauntletRunState | null>(
    () => loadGauntletAndWorldExtras(`slot_${getStoredActiveSlot()}`)?.gauntletActiveRun ?? null
  );
  const gauntletActiveRunRef = useRef<GauntletRunState | null>(gauntletActiveRun);
  gauntletActiveRunRef.current = gauntletActiveRun;

  // Physical 2.5D Shattered Gauntlet Spire Dungeon Floor runtime state
  const [activeGauntletFloor, setActiveGauntletFloor] = useState<GeneratedGauntletFloor | null>(null);
  const activeGauntletFloorRef = useRef<GeneratedGauntletFloor | null>(activeGauntletFloor);
  activeGauntletFloorRef.current = activeGauntletFloor;
  const [gauntletFloorHeroPos, setGauntletFloorHeroPos] = useState<{ x: number; y: number }>({
    x: 12,
    y: 17,
  });
  const gauntletFloorHeroPosRef = useRef<{ x: number; y: number }>(gauntletFloorHeroPos);
  gauntletFloorHeroPosRef.current = gauntletFloorHeroPos;

  // PoE2-Style Interconnected Themed Campaign Zone state (32x24 2.5D dungeon/zone instances)
  const zoneSessionCacheRef = useRef<Map<string, GeneratedThemedZone>>(new Map());
  const [activeZoneInstance, setActiveZoneInstance] = useState<GeneratedThemedZone | null>(() => {
    const startDef = CAMPAIGN_ZONES_BY_ID[DEFAULT_STARTING_ZONE_ID];
    const inst = generateThemedZone(startDef, {
      heroLevel: 1,
      heroTier: 1,
      timeOfDay: getTimeOfDay(),
    });
    return inst;
  });
  const activeZoneInstanceRef = useRef<GeneratedThemedZone | null>(activeZoneInstance);
  activeZoneInstanceRef.current = activeZoneInstance;
  const [zoneHeroPos, setZoneHeroPos] = useState<{ x: number; y: number }>(
    () => activeZoneInstance?.spawnPos ?? { x: 15, y: 20 }
  );
  const zoneHeroPosRef = useRef<{ x: number; y: number }>(zoneHeroPos);
  zoneHeroPosRef.current = zoneHeroPos;
  const [showZoneWaypointsModal, setShowZoneWaypointsModal] = useState(false);
  const [showSoulReliquaryModal, setShowSoulReliquaryModal] = useState(false);
  const [showOrinModal, setShowOrinModal] = useState(false);
  const [showThingvellirRiftModal, setShowThingvellirRiftModal] = useState(false);
  const [paleHarvestModalMode, setPaleHarvestModalMode] = useState<
    'hell_unsealed' | 'beelzebub_reaped' | null
  >(null);
  const [activeStorySceneId, setActiveStorySceneId] = useState<StorySceneId | null>(null);
  const triggerStoryScene = useCallback(
    (sceneId: StorySceneId, options?: { force?: boolean }) => {
      const seen = heroRef.current.seenStorySceneIds ?? [];
      if (!options?.force && seen.includes(sceneId)) return;
      if (!seen.includes(sceneId)) {
        setHero((prev) => ({
          ...prev,
          seenStorySceneIds: Array.from(new Set([...(prev.seenStorySceneIds ?? []), sceneId])),
        }));
      }
      setActiveStorySceneId(sceneId);
    },
    []
  );

  const [dungeonCarryover, setDungeonCarryover] = useState<CombatCarryoverSnapshot | null>(
    () => loadGauntletAndWorldExtras(`slot_${getStoredActiveSlot()}`)?.dungeonCarryover ?? null
  );
  const dungeonCarryoverRef = useRef<CombatCarryoverSnapshot | null>(dungeonCarryover);
  dungeonCarryoverRef.current = dungeonCarryover;

  const [wanderingMerchant, setWanderingMerchant] = useState<WanderingMerchantState | null>(null);
  const wanderingMerchantRef = useRef<WanderingMerchantState | null>(wanderingMerchant);
  wanderingMerchantRef.current = wanderingMerchant;
  const [caravanAmbush, setCaravanAmbush] = useState<CaravanAmbushState | null>(null);
  const caravanAmbushRef = useRef<CaravanAmbushState | null>(caravanAmbush);
  caravanAmbushRef.current = caravanAmbush;
  const [activeStygianRift, setActiveStygianRift] = useState<StygianRiftState | null>(null);
  const activeStygianRiftRef = useRef<StygianRiftState | null>(activeStygianRift);
  activeStygianRiftRef.current = activeStygianRift;

  // Dynamic Overworld Exploration: Living Event Director, Active Hazards, Forced Dilemmas & Micro-Landmarks
  const dynamicEventDirectorRef = useRef(createDynamicEventDirectorState());
  const [activeWorldHazard, setActiveWorldHazard] = useState<ActiveOverworldHazard | null>(null);
  const activeWorldHazardRef = useRef<ActiveOverworldHazard | null>(activeWorldHazard);
  activeWorldHazardRef.current = activeWorldHazard;
  const [hazardSecLeft, setHazardSecLeft] = useState(0);
  const [eventBanner, setEventBanner] = useState<OverworldTelegraphBanner | null>(null);
  const bannerTimerRef = useRef<number | null>(null);
  const [microToast, setMicroToast] = useState<(MicroInteractionOutcome & { id: string }) | null>(null);
  const microToastTimerRef = useRef<number | null>(null);
  const [activeLiveEvent, setActiveLiveEvent] = useState<OverworldLiveEvent | null>(null);
  const activeLiveEventRef = useRef<OverworldLiveEvent | null>(activeLiveEvent);
  activeLiveEventRef.current = activeLiveEvent;
  const liveEventDefeatedCount = useMemo(() => {
    if (!activeLiveEvent) return 0;
    const pool = activeZoneInstance ? activeZoneInstance.entities : entities;
    const livingIds = new Set(pool.filter((e) => !e.defeated).map((e) => e.id));
    let defeated = 0;
    for (const id of activeLiveEvent.entityIds) {
      if (!livingIds.has(id)) defeated += 1;
    }
    return defeated;
  }, [activeLiveEvent, activeZoneInstance, entities]);
  const [landmarkCooldowns, setLandmarkCooldowns] = useState<Record<string, number>>({});
  const landmarkCooldownsRef = useRef<Record<string, number>>(landmarkCooldowns);
  landmarkCooldownsRef.current = landmarkCooldowns;
  const [postCombatGraceUntilMs, setPostCombatGraceUntilMs] = useState(0);
  const wasInCombatForGraceRef = useRef(false);
  const isOverworldModalOpenRef = useRef(false);
  const initiateCombatRef = useRef<
    | ((
        ent: RoamingEntity,
        opts?: {
          closeModals?: boolean;
          customTemplate?: EnemyTemplate;
          forcedAdds?: RoamingEntity[];
        }
      ) => void)
    | null
  >(null);
  const handleMicroLandmarkInteractRef = useRef<((landmark: ClusteredLandmarkInfo) => void) | null>(null);

  const showEventBanner = useCallback((banner: OverworldTelegraphBanner) => {
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    setEventBanner(banner);
    bannerTimerRef.current = window.setTimeout(() => {
      setEventBanner((cur) => (cur?.id === banner.id ? null : cur));
    }, banner.durationMs);
  }, []);

  const [focusTransitionOverlay, setFocusTransitionOverlay] = useState<{
    key: number;
    title: string;
    subtitle?: string;
    tone: 'combat' | 'ambush' | 'zone' | 'town' | 'death';
    accentHex: string;
  } | null>(null);
  const focusTransitionTimerRef = useRef<number | null>(null);

  const triggerFocusTransition = useCallback(
    (opts: {
      title: string;
      subtitle?: string;
      tone: 'combat' | 'ambush' | 'zone' | 'town' | 'death';
      accentHex: string;
    }) => {
      if (focusTransitionTimerRef.current) window.clearTimeout(focusTransitionTimerRef.current);
      const nextKey = Date.now() + Math.random();
      setFocusTransitionOverlay({ ...opts, key: nextKey });
      focusTransitionTimerRef.current = window.setTimeout(() => {
        setFocusTransitionOverlay((cur) => (cur?.key === nextKey ? null : cur));
      }, opts.tone === 'death' ? 1280 : opts.tone === 'town' ? 1200 : 920);
    },
    []
  );

  const showMicroToast = useCallback((outcome: MicroInteractionOutcome) => {
    const id = `micro-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    if (microToastTimerRef.current) window.clearTimeout(microToastTimerRef.current);
    setMicroToast({ ...outcome, id });
    microToastTimerRef.current = window.setTimeout(() => {
      setMicroToast((cur) => (cur?.id === id ? null : cur));
    }, 3400);
  }, []);

  useEffect(() => {
    if (!activeWorldHazard) {
      setHazardSecLeft(0);
      return;
    }
    const tickHazard = () => {
      const rem = Math.max(0, Math.ceil((activeWorldHazard.expiresAtMs - Date.now()) / 1000));
      setHazardSecLeft(rem);
      if (rem <= 0) {
        setActiveWorldHazard(null);
      }
    };
    tickHazard();
    const timer = window.setInterval(tickHazard, 1000);
    return () => window.clearInterval(timer);
  }, [activeWorldHazard]);

  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
      if (microToastTimerRef.current) window.clearTimeout(microToastTimerRef.current);
    };
  }, []);

  const [activeShrineModal, setActiveShrineModal] = useState<{
    nodeId: string;
    label: string;
  } | null>(null);
  const [activeTownId, setActiveTownId] = useState<string | null>(null);
  const activeTownIdRef = useRef<string | null>(activeTownId);
  activeTownIdRef.current = activeTownId;
  const [townHeroPos, setTownHeroPos] = useState<{ x: number; y: number }>(() => ({
    ...TOWN_SPAWN_POS,
  }));
  const townHeroPosRef = useRef<{ x: number; y: number }>(townHeroPos);
  townHeroPosRef.current = townHeroPos;
  const activeTownArea = useMemo(() => getTownAreaById(activeTownId), [activeTownId]);
  const [activeTownInnModal, setActiveTownInnModal] = useState<SafeTownDef | null>(null);
  const [activeTownProvisionerModal, setActiveTownProvisionerModal] =
    useState<SafeTownDef | null>(null);
  const [showTownWaystoneModal, setShowTownWaystoneModal] = useState(false);
  const [activeSummoningPadZoneId, setActiveSummoningPadZoneId] = useState<string | null>(null);
  const [showPeddlerModal, setShowPeddlerModal] = useState(false);
  const [showCaravanModal, setShowCaravanModal] = useState(false);
  const [showGauntletModal, setShowGauntletModal] = useState(false);
  const [showDeathsLedgerModal, setShowDeathsLedgerModal] = useState(false);
  const [showPaleBastionModal, setShowPaleBastionModal] = useState(false);
  const [showDeathsBastionModal, setShowDeathsBastionModal] = useState(false);
  const [showAquariusSpireModal, setShowAquariusSpireModal] = useState(false);
  const [showAetherReliquaryModal, setShowAetherReliquaryModal] = useState(false);
  const [showTrainingDummyModal, setShowTrainingDummyModal] = useState(false);
  const [activeTrainingConfig, setActiveTrainingConfig] = useState<BastionTrainingConfig | null>(
    null
  );
  const [lastTrainingConfig, setLastTrainingConfig] = useState<BastionTrainingConfig>(
    DEFAULT_BASTION_TRAINING_CONFIG
  );
  const trainingPreHeroSnapshotRef = useRef<{ hp: number; resource: number } | null>(null);
  const [paleBastionInitialTab, setPaleBastionInitialTab] = useState<
    'stronghold' | 'crafting' | 'pale_altar'
  >('stronghold');
  const [activeColosseumArenaId, setActiveColosseumArenaId] = useState<
    ColosseumArenaDef['id'] | null
  >(null);
  const [colosseumSession, setColosseumSession] = useState<ColosseumSessionState | null>(null);
  const colosseumSessionRef = useRef<ColosseumSessionState | null>(colosseumSession);
  colosseumSessionRef.current = colosseumSession;
  const [showStygianRiftModal, setShowStygianRiftModal] = useState(false);
  const [outerRealmProgress, setOuterRealmProgress] = useState<OuterRealmProgressState>(() =>
    readOuterRealmProgress(getStoredActiveSlot())
  );
  const outerRealmProgressRef = useRef<OuterRealmProgressState>(outerRealmProgress);
  outerRealmProgressRef.current = outerRealmProgress;
  const [activeOuterRealmSanctuaryId, setActiveOuterRealmSanctuaryId] = useState<ThroneRealmId | null>(
    null
  );
  const [showLeaderboardsModal, setShowLeaderboardsModal] = useState(false);
  const [showIcelandUnlockBanner, setShowIcelandUnlockBanner] = useState(false);
  const [leaderboardsInitialRealmId, setLeaderboardsInitialRealmId] =
    useState<ThroneRealmId>('atlantis');
  const [pendingLeaderboardNamePrompt, setPendingLeaderboardNamePrompt] = useState<{
    realmId: ThroneRealmId;
    realmName: string;
    damage: number;
    turnsSurvived: number;
  } | null>(null);
  const [customCombatTemplate, setCustomCombatTemplate] = useState<EnemyTemplate | undefined>(
    undefined
  );
  const eventSpawnTickRef = useRef(0);

  const strongholdBonuses = useMemo(() => {
    const base = computeStrongholdBonuses(
      forgeEndgame.stronghold,
      hero.defeatedBossIds.length,
      forgeEndgame.hadesDefeated
    );
    const storeVaultBonus = hero.premiumStore?.bonusInventorySlots ?? 0;
    return {
      ...base,
      inventoryCapacity: Math.min(500, base.inventoryCapacity + storeVaultBonus),
    };
  }, [
    forgeEndgame.stronghold,
    hero.defeatedBossIds.length,
    forgeEndgame.hadesDefeated,
    hero.premiumStore?.bonusInventorySlots,
  ]);

  useEffect(() => {
    if (screenState !== 'playing') return;
    saveForgeEndgameExtras(slotExtrasKey(activeSaveSlot), forgeEndgame);
  }, [activeSaveSlot, forgeEndgame, screenState, slotExtrasKey]);

  useEffect(() => {
    if (screenState !== 'playing') return;
    writeOuterRealmProgress(activeSaveSlot, outerRealmProgress);
  }, [activeSaveSlot, outerRealmProgress, screenState]);

  useEffect(() => {
    if (screenState !== 'playing') return;
    saveGauntletAndWorldExtras(slotExtrasKey(activeSaveSlot), {
      activeShrineBuffs: hero.activeShrineBuffs ?? {},
      shrineNodeCooldowns,
      discoveredLoreObeliskIds: hero.discoveredLoreObeliskIds ?? [],
      unlockedMerchantSkins: hero.unlockedMerchantSkins ?? [],
      gauntletHighestFloor: hero.gauntletHighestFloor ?? 0,
      gauntletActiveRun,
      dungeonCarryover,
      updatedAt: Date.now(),
    });
  }, [
    activeSaveSlot,
    dungeonCarryover,
    gauntletActiveRun,
    hero.activeShrineBuffs,
    hero.discoveredLoreObeliskIds,
    hero.gauntletHighestFloor,
    hero.unlockedMerchantSkins,
    screenState,
    shrineNodeCooldowns,
    slotExtrasKey,
  ]);

  const [isQuestLogOpen, setIsQuestLogOpen] = useState(false);
  const [focusedQuestId, setFocusedQuestId] = useState<string | null>(null);
  const [showCollisionOverlay, setShowCollisionOverlay] = useState(() =>
    readStoredAudioBoolean('collision', false)
  );
  const [optionsPlaytimeSnapshot, setOptionsPlaytimeSnapshot] = useState(0);
  const [cloudUser, setCloudUser] = useState<AuthUser | null>(null);
  const cloudUserRef = useRef<AuthUser | null>(null);
  cloudUserRef.current = cloudUser;
  const [cloudAuthLoading, setCloudAuthLoading] = useState(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>(
    'idle'
  );
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudPrimarySummary, setCloudPrimarySummary] =
    useState<CloudPlayerGameStateSummary | null>(null);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const showCollisionOverlayRef = useRef(showCollisionOverlay);
  showCollisionOverlayRef.current = showCollisionOverlay;
  const cloudSlotSyncTimerRef = useRef<number | null>(null);
  const cloudSettingsSyncTimerRef = useRef<number | null>(null);
  const cloudInventorySyncTimerRef = useRef<number | null>(null);
  const syncedCloudUidRef = useRef<string | null>(null);
  const hydratingCloudUidRef = useRef<string | null>(null);
  const prevInCombatForCloudRef = useRef<boolean>(false);
  const lastInventoryCheckpointSigRef = useRef<string>('');
  const latestCloudPushRef = useRef<{
    record: ReturnType<typeof writeSaveSlotRecord>;
    overrideHero?: HeroBuildState;
  } | null>(null);
  const localAutosaveTimerRef = useRef<number | null>(null);
  const pendingLocalSaveRef = useRef(false);

  const [playerScreenOpen, setPlayerScreenOpen] = useState(false);
  const [playerMenuTab, setPlayerMenuTab] = useState<PlayerMenuTab>('menu');
  const [encyclopaediaFocus, setEncyclopaediaFocus] = useState<EncyclopaediaFocusTarget | null>(null);
  const [bountiesSubTabFocus, setBountiesSubTabFocus] = useState<{
    subTab: AchievementsSubTab;
    key: number;
  } | null>(null);
  const [maritimeWarning, setMaritimeWarning] = useState<{
    destPort: WorldPort;
    gate: MaritimeGateStatus;
  } | null>(null);
  const [cameraZoom, setCameraZoom] = useState<number>(DEFAULT_OVERWORLD_ZOOM);
  const cameraPan = { x: 0, y: 0 };
  const setCameraPan: React.Dispatch<React.SetStateAction<{ x: number; y: number }>> = useCallback(
    () => {},
    []
  );

  const stepMoveRef = useRef<((dx: number, dy: number) => void) | null>(null);
  const holdMoveRef = useRef<((dx: number, dy: number) => void) | null>(null);
  const gamepadInteractRef = useRef<(() => void) | null>(null);
  const prevPosRef = useRef(heroPos);
  const heroRef = useRef(hero);
  heroRef.current = hero;
  const heroPosRef = useRef(heroPos);
  heroPosRef.current = heroPos;
  const fogGridRef = useRef(fogGrid);
  fogGridRef.current = fogGrid;
  const permanentRevealCentersRef = useRef(permanentRevealCenters);
  permanentRevealCentersRef.current = permanentRevealCenters;
  const entitiesRef = useRef(entities);
  entitiesRef.current = entities;

  const sessionStartMsRef = useRef<number | null>(null);
  const screenStateRef = useRef(screenState);
  screenStateRef.current = screenState;
  const activeSaveSlotRef = useRef(activeSaveSlot);
  activeSaveSlotRef.current = activeSaveSlot;

  const appendLiveFeed = useCallback(
    (entry: Omit<LiveActionFeedEntry, 'id' | 'timestamp'>) => {
      const nextEntry: LiveActionFeedEntry = {
        ...entry,
        id: `feed-${Date.now()}-${liveFeedCounterRef.current++}`,
        timestamp: Date.now(),
      };
      setLiveFeed((prev) => [nextEntry, ...prev].slice(0, 260));
    },
    []
  );

  const setWorldMessage = useCallback(
    (msg: string) => {
      if (!msg) return;
      const lower = msg.toLowerCase();
      let category: LiveFeedCategory = 'overworld';
      let title = 'Overworld Event';
      if (lower.includes('loot') || lower.includes('gear:') || lower.includes('raid') || lower.includes('victory')) {
        category = 'loot';
        title = lower.includes('raid') ? 'Raid Chronicle' : 'Expedition Spoils';
      } else if (
        lower.includes('fountain') ||
        lower.includes('potion') ||
        lower.includes('philtre') ||
        lower.includes('tonic') ||
        lower.includes('monument') ||
        lower.includes('shrine')
      ) {
        category = 'gathering';
        title = 'Shrine & Provisions';
      } else if (
        lower.includes('purchased') ||
        lower.includes('switched') ||
        lower.includes('saved') ||
        lower.includes('sandbox') ||
        lower.includes('loaded') ||
        lower.includes('grant')
      ) {
        category = 'system';
        title = 'System & Loadout';
      } else if (lower.includes('defeated') || lower.includes('retreat') || lower.includes('withdrew')) {
        category = 'combat';
        title = 'Battle Outcome';
      }
      const cellBiome = activeMapGrid[heroPosRef.current.y]?.[heroPosRef.current.x]?.biome ?? 'uk';
      appendLiveFeed({
        category,
        title,
        detail: msg,
        biomeLabel: BIOMES[cellBiome]?.name,
      });
    },
    [activeMapGrid, appendLiveFeed]
  );

  const handleOpenLogOverlay = useCallback((tab: 'feed' | 'battle' = 'feed') => {
    setLogOverlayTab(tab);
    setLogOverlayOpen(true);
  }, []);

  const handleCombatLogStreamEntry = useCallback(
    (entry: CombatLogEntry, meta: { enemyName: string; biomeName: string }) => {
      let category: LiveFeedCategory = 'combat';
      if (entry.kind === 'status' || entry.isIntercept) {
        category = 'status';
      } else if (entry.action.toLowerCase().includes('loot') || entry.action.toLowerCase().includes('spoils')) {
        category = 'loot';
      } else if (entry.kind === 'system') {
        category = 'system';
      }
      appendLiveFeed({
        category,
        title: entry.synergyName ?? entry.action,
        detail: entry.detail,
        biomeLabel: meta.biomeName,
        turn: entry.turn,
        damage: entry.damage,
        damageType: entry.damageType,
        heal: entry.heal,
        isCrit: entry.isCrit,
        isIntercept: entry.isIntercept,
      });
    },
    [appendLiveFeed]
  );

  const currentBiome = useMemo(() => {
    if (activeGauntletFloor) {
      return BIOMES.japan;
    }
    if (activeTownArea) {
      return BIOMES[activeTownArea.town.biomeId];
    }
    if (activeZoneInstance) {
      return BIOMES[activeZoneInstance.def.biomeId];
    }
    const cell = activeMapGrid[heroPos.y]?.[heroPos.x];
    return BIOMES[cell?.biome ?? (activeMapId === 'ancient_greece' ? 'ancient_greece' : 'uk')];
  }, [activeGauntletFloor, activeMapGrid, activeMapId, activeTownArea, activeZoneInstance, heroPos]);

  const currentGreeceIsland = useMemo(
    () =>
      !activeTownArea && activeMapId === 'ancient_greece'
        ? getGreeceIslandAt(heroPos.x, heroPos.y)
        : null,
    [activeMapId, activeTownArea, heroPos.x, heroPos.y]
  );

  const heroTerrainCtx = useMemo(
    () => auditTerrainContext(activeMapGrid, heroPos.x, heroPos.y),
    [activeMapGrid, heroPos.x, heroPos.y]
  );

  const WEATHER_CYCLE_SECONDS = 55;
  const WORLD_EVENT_BIOMES = useMemo(
    () => Array.from(new Set(WORLD_EVENTS.map((ev) => ev.biome))),
    []
  );
  const [weatherCycleSecLeft, setWeatherCycleSecLeft] = useState<number>(WEATHER_CYCLE_SECONDS);
  const weatherCycleSecRef = useRef<number>(WEATHER_CYCLE_SECONDS);
  const defeatedWorldEventsRef = useRef<Set<string>>(new Set());
  const announcedWorldEventIdsRef = useRef<Set<string>>(new Set());
  const announcedBloodMoonKeyRef = useRef<string>('');
  const [biomeWeatherMap, setBiomeWeatherMap] = useState<
    Partial<Record<BiomeId, WeatherDefinition>>
  >(() => {
    const initialTime = getTimeOfDay();
    const initial: Partial<Record<BiomeId, WeatherDefinition>> = {
      uk: rollDynamicRegionalWeather('uk', { isCoastal: false, isHighland: false, timeOfDay: initialTime }),
    };
    for (const ev of WORLD_EVENTS) {
      if (!initial[ev.biome]) {
        initial[ev.biome] = rollDynamicRegionalWeather(ev.biome, { timeOfDay: initialTime });
      }
    }
    return initial;
  });
  const prevMicroClimateRef = useRef<{
    biome: BiomeId;
    isCoastal: boolean;
    isHighland: boolean;
  }>({
    biome: 'uk',
    isCoastal: false,
    isHighland: false,
  });

  useEffect(() => {
    const prevClimate = prevMicroClimateRef.current;
    const biomeChanged = prevClimate.biome !== currentBiome.id;
    const microClimateChanged =
      prevClimate.isCoastal !== heroTerrainCtx.isCoastal ||
      prevClimate.isHighland !== heroTerrainCtx.isHighland;
    prevMicroClimateRef.current = {
      biome: currentBiome.id,
      isCoastal: heroTerrainCtx.isCoastal,
      isHighland: heroTerrainCtx.isHighland,
    };

    setBiomeWeatherMap((prev) => {
      const existing = prev[currentBiome.id];
      const currentPhase = timeOfDayRef.current;
      if (!existing || (currentPhase === 'day' && existing.nightOnly)) {
        return {
          ...prev,
          [currentBiome.id]: rollDynamicRegionalWeather(currentBiome.id, {
            isCoastal: heroTerrainCtx.isCoastal,
            isHighland: heroTerrainCtx.isHighland,
            timeOfDay: currentPhase,
            previousWeatherId: existing?.id,
          }),
        };
      }
      if (!biomeChanged && microClimateChanged && Math.random() < 0.55) {
        return {
          ...prev,
          [currentBiome.id]: rollDynamicRegionalWeather(currentBiome.id, {
            isCoastal: heroTerrainCtx.isCoastal,
            isHighland: heroTerrainCtx.isHighland,
            previousWeatherId: existing.id,
            timeOfDay: currentPhase,
          }),
        };
      }
      return prev;
    });
  }, [currentBiome.id, heroTerrainCtx.isCoastal, heroTerrainCtx.isHighland]);

  // Real-time 1s tick for 30m Day/Night Cycle, Regional Dynamic Weather Cycles, and Timed View Distance Buffs
  // Throttle React HUD clock state updates to every 5s (or immediate on phase/weather flip) to prevent 1Hz full-App re-renders.
  useEffect(() => {
    if (screenState !== 'playing') return;
    let tickCount = 0;
    let lastPhase: 'day' | 'night' = getTimeOfDay(0, Date.now());
    const timerId = window.setInterval(() => {
      tickCount += 1;
      const nowTickMs = Date.now();
      const phaseNow = getTimeOfDay(0, nowTickMs);
      if (phaseNow !== lastPhase || tickCount % 5 === 0) {
        lastPhase = phaseNow;
        setDayNightNowMs(nowTickMs);
      }

      if (weatherCycleSecRef.current <= 1) {
        weatherCycleSecRef.current = WEATHER_CYCLE_SECONDS;
        setWeatherCycleSecLeft(WEATHER_CYCLE_SECONDS);
        const pos = heroPosRef.current;
        const gridNow = activeMapIdRef.current === 'ancient_greece' ? greeceMapGrid : mapGrid;
        const ctx = auditTerrainContext(gridNow, pos.x, pos.y);
        setBiomeWeatherMap((prevMap) => {
          const nextMap: Partial<Record<BiomeId, WeatherDefinition>> = {
            ...prevMap,
            [ctx.biome]: rollDynamicRegionalWeather(ctx.biome, {
              isCoastal: ctx.isCoastal,
              isHighland: ctx.isHighland,
              previousWeatherId: prevMap[ctx.biome]?.id,
              timeOfDay: phaseNow,
            }),
          };
          for (const evBiome of WORLD_EVENT_BIOMES) {
            if (evBiome === ctx.biome) continue;
            nextMap[evBiome] = rollDynamicRegionalWeather(evBiome, {
              previousWeatherId: prevMap[evBiome]?.id,
              timeOfDay: phaseNow,
            });
          }
          return nextMap;
        });
      } else {
        weatherCycleSecRef.current -= 1;
        if (weatherCycleSecRef.current <= 5 || weatherCycleSecRef.current % 5 === 0) {
          setWeatherCycleSecLeft(weatherCycleSecRef.current);
        }
      }

      setHero((prev) => {
        const torchRem = prev.torchBuffRemainingSec ?? 0;
        const potionRem = prev.viewDistanceBuffRemainingSec ?? 0;
        const activeBuffs = prev.temporaryDuelistBuffs ?? [];
        const shrineEntries = Object.entries(prev.activeShrineBuffs ?? {});
        const hasExpiredShrine = shrineEntries.some(([, exp]) => typeof exp === 'number' && exp <= nowTickMs);
        if (torchRem <= 0 && potionRem <= 0 && activeBuffs.length === 0 && !hasExpiredShrine) return prev;
        const tickedBuffs = activeBuffs
          .map((b) => ({ ...b, remainingSec: b.remainingSec - 1 }))
          .filter((b) => b.remainingSec > 0);
        const nextShrines: ActiveShrineBuffs = {};
        if (hasExpiredShrine) {
          for (const [k, exp] of shrineEntries) {
            if (typeof exp === 'number' && exp > nowTickMs) {
              nextShrines[k as ShrineBuffId] = exp;
            }
          }
        }
        const draft: HeroBuildState = {
          ...prev,
          torchBuffRemainingSec: Math.max(0, torchRem - 1),
          viewDistanceBuffRemainingSec: Math.max(0, potionRem - 1),
          temporaryDuelistBuffs: tickedBuffs,
          ...(hasExpiredShrine ? { activeShrineBuffs: nextShrines } : {}),
        };
        if (tickedBuffs.length !== activeBuffs.length || hasExpiredShrine) {
          const totals = computeHeroTotalStats(draft, forgeEndgameRef.current);
          return {
            ...draft,
            maxHp: totals.maxHp,
            hp: Math.min(prev.hp, totals.maxHp),
          };
        }
        return draft;
      });

      setShrineNodeCooldowns((prev) => {
        const hasExp = Object.values(prev).some((exp) => exp <= nowTickMs);
        if (!hasExp) return prev;
        return Object.fromEntries(Object.entries(prev).filter(([, exp]) => exp > nowTickMs));
      });

      if (wanderingMerchantRef.current && wanderingMerchantRef.current.expiresAt <= nowTickMs) {
        setWanderingMerchant(null);
      }
      if (caravanAmbushRef.current && caravanAmbushRef.current.expiresAt <= nowTickMs) {
        setCaravanAmbush(null);
      }
      if (activeStygianRiftRef.current && activeStygianRiftRef.current.expiresAt <= nowTickMs) {
        setActiveStygianRift(null);
      }

      eventSpawnTickRef.current += 1;
      if (eventSpawnTickRef.current % 15 === 0 && activeMapIdRef.current === 'world') {
        if (!wanderingMerchantRef.current && Math.random() < 0.08) {
          const pt = pickEuropeanMerchantCandidateTiles(worldWalkablePools, heroRef.current.tier);
          if (pt) {
            const spawned = createWanderingMerchantEvent(pt.biomeId, pt.x, pt.y);
            setWanderingMerchant(spawned);
            soundFx.playMerchantBell();
            appendLiveFeed({
              category: 'overworld',
              title: 'Wandering Relic Peddler Sighted!',
              detail: `${spawned.name} set up camp in ${BIOMES[pt.biomeId]?.countryLabel ?? pt.biomeId} at (${pt.x}, ${pt.y}).`,
              biomeLabel: BIOMES[pt.biomeId]?.name,
            });
          }
        }
        if (!caravanAmbushRef.current && Math.random() < 0.09) {
          const pt = pickEuropeanMerchantCandidateTiles(worldWalkablePools, heroRef.current.tier);
          if (pt) {
            const spawned = createCaravanAmbushEvent(pt.biomeId, pt.x, pt.y, heroRef.current.tier);
            setCaravanAmbush(spawned);
            appendLiveFeed({
              category: 'overworld',
              title: 'Caravan Ambush Distress Signal!',
              detail: `${spawned.title} near (${pt.x}, ${pt.y}) in ${BIOMES[pt.biomeId]?.countryLabel ?? pt.biomeId}. Defeat 2 waves for 2× Gold & Rare+ gear!`,
              biomeLabel: BIOMES[pt.biomeId]?.name,
            });
          }
        }
        if (
          heroRef.current.tier >= 10 &&
          forgeEndgameRef.current.hadesDefeated &&
          !activeStygianRiftRef.current &&
          Math.random() < 0.14
        ) {
          const pt = pickEuropeanMerchantCandidateTiles(worldWalkablePools, heroRef.current.tier);
          if (pt) {
            const rift = createStygianRiftEvent(pt.biomeId, pt.x, pt.y);
            setActiveStygianRift(rift);
            soundFx.playStygianRiftHum();
            appendLiveFeed({
              category: 'overworld',
              title: 'Stygian Soul-Rift Opened!',
              detail: `${rift.title} tore open at (${pt.x}, ${pt.y}) in ${BIOMES[pt.biomeId]?.countryLabel ?? pt.biomeId}.`,
              biomeLabel: BIOMES[pt.biomeId]?.name,
            });
          }
        }
      }
    }, 1000);
    return () => window.clearInterval(timerId);
  }, [appendLiveFeed, greeceMapGrid, mapGrid, screenState, WORLD_EVENT_BIOMES, worldWalkablePools]);

  // Synchronize entities and clear nightOnly weather whenever Day <-> Night transitions
  const prevSyncedTimeRef = useRef<'day' | 'night'>(timeOfDay);
  useEffect(() => {
    if (screenState !== 'playing') {
      prevSyncedTimeRef.current = timeOfDay;
      return;
    }
    const phaseChanged = prevSyncedTimeRef.current !== timeOfDay;
    prevSyncedTimeRef.current = timeOfDay;

    if (timeOfDay === 'day') {
      setBiomeWeatherMap((prevMap) => {
        let changed = false;
        const nextMap: Partial<Record<BiomeId, WeatherDefinition>> = { ...prevMap };
        for (const [bKey, wDef] of Object.entries(prevMap) as [BiomeId, WeatherDefinition | undefined][]) {
          if (wDef?.nightOnly) {
            changed = true;
            nextMap[bKey] = rollDynamicRegionalWeather(bKey, {
              isCoastal: bKey === currentBiome.id ? heroTerrainCtx.isCoastal : false,
              isHighland: bKey === currentBiome.id ? heroTerrainCtx.isHighland : false,
              previousWeatherId: wDef.id,
              timeOfDay: 'day',
            });
          }
        }
        return changed ? nextMap : prevMap;
      });
    }

    setEntities((prev) =>
      syncEntitiesForTimeOfDay(
        prev,
        activeMapId,
        activeMapGrid,
        activeWalkablePools,
        heroRef.current.tier,
        heroRef.current.level,
        heroPosRef.current,
        timeOfDay,
        heroRef.current.defeatedBossIds,
        Boolean(getEffectiveAscensionId(heroRef.current)),
        isCampaignCompleted(heroRef.current)
      )
    );

    if (phaseChanged) {
      appendLiveFeed({
        category: 'overworld',
        title: timeOfDay === 'night' ? 'Nightfall Across Pangaea' : 'Dawn Breaks',
        detail:
          timeOfDay === 'night'
            ? 'Darkness blankets the world — nocturnal monsters and night bosses have emerged.'
            : 'Daylight returns — nocturnal creatures, night bosses, and Crimson Eclipses have faded.',
        biomeLabel: currentBiome.name,
      });
    }
  }, [
    timeOfDay,
    activeMapId,
    activeMapGrid,
    activeWalkablePools,
    screenState,
    currentBiome.id,
    currentBiome.name,
    heroTerrainCtx.isCoastal,
    heroTerrainCtx.isHighland,
    appendLiveFeed,
  ]);

  const activeWeather = useMemo(() => {
    const rolled =
      (biomeWeatherMap[currentBiome.id] &&
      !(timeOfDay === 'day' && biomeWeatherMap[currentBiome.id]?.nightOnly)
        ? biomeWeatherMap[currentBiome.id]
        : null) ??
      rollDynamicRegionalWeather(currentBiome.id, {
        isCoastal: heroTerrainCtx.isCoastal,
        isHighland: heroTerrainCtx.isHighland,
        timeOfDay,
      });

    // Apply active seasonal event weather atmosphere unless a rare World Event / Night Surge weather is active
    const primarySeasonal = seasonalEventsState.primaryActiveEvent;
    const isRareRegionalEventWeather =
      rolled.id === 'blood_eclipse' ||
      rolled.id === 'astral_tempest' ||
      rolled.id === 'solar_zenith';
    if (primarySeasonal && !isRareRegionalEventWeather) {
      const seasonalWeatherDef = WEATHER_CATALOG[primarySeasonal.def.weatherId];
      if (seasonalWeatherDef && !(timeOfDay === 'day' && seasonalWeatherDef.nightOnly)) {
        return seasonalWeatherDef;
      }
    }
    return rolled;
  }, [
    biomeWeatherMap,
    currentBiome.id,
    heroTerrainCtx.isCoastal,
    heroTerrainCtx.isHighland,
    seasonalEventsState.primaryActiveEvent,
    timeOfDay,
  ]);
  const activeWeatherRef = useRef<WeatherDefinition>(activeWeather);
  activeWeatherRef.current = activeWeather;

  // Midwinter Live Event overworld synchronization:
  // Spawns Frostbound Treasure Chests, Rime-Touched roamers, and Ymir-Vane when Midwinter is active,
  // and cleanly removes them when the seasonal window ends or Remote Config toggles off.
  useEffect(() => {
    if (screenState !== 'playing') return;
    if (isMidwinterActive) {
      setDynamicWorldChests((prev) => {
        const hasFrostbound = prev.some((c) => isFrostboundChestId(c.id));
        if (hasFrostbound) return prev;
        const kept = prev.slice(0, Math.floor(prev.length / 2));
        return spawnRandomTreasureChests({
          mapGrid,
          mapId: 'world',
          walkablePools: worldWalkablePools,
          existingNodes: WORLD_NODES,
          existingDynamicChests: kept,
          heroPos: heroPosRef.current,
          currentBiome: currentBiome.id,
          targetCount: 28,
          maxPerBiome: 3,
          midwinterActive: true,
        });
      });
      setDynamicGreeceChests((prev) => {
        const hasFrostbound = prev.some((c) => isFrostboundChestId(c.id));
        if (hasFrostbound) return prev;
        const kept = prev.slice(0, Math.floor(prev.length / 2));
        return spawnRandomTreasureChests({
          mapGrid: greeceMapGrid,
          mapId: 'ancient_greece',
          walkablePools: greeceWalkablePools,
          existingNodes: GREECE_NODES,
          existingDynamicChests: kept,
          heroPos: heroPosRef.current,
          currentBiome: 'ancient_greece',
          targetCount: 10,
          maxPerBiome: 10,
          midwinterActive: true,
        });
      });
    } else {
      setDynamicWorldChests((prev) => {
        if (!prev.some((c) => isFrostboundChestId(c.id))) return prev;
        return spawnRandomTreasureChests({
          mapGrid,
          mapId: 'world',
          walkablePools: worldWalkablePools,
          existingNodes: WORLD_NODES,
          existingDynamicChests: prev.filter((c) => !isFrostboundChestId(c.id)),
          heroPos: heroPosRef.current,
          currentBiome: currentBiome.id,
          targetCount: 28,
          maxPerBiome: 3,
          midwinterActive: false,
        });
      });
      setDynamicGreeceChests((prev) => {
        if (!prev.some((c) => isFrostboundChestId(c.id))) return prev;
        return spawnRandomTreasureChests({
          mapGrid: greeceMapGrid,
          mapId: 'ancient_greece',
          walkablePools: greeceWalkablePools,
          existingNodes: GREECE_NODES,
          existingDynamicChests: prev.filter((c) => !isFrostboundChestId(c.id)),
          heroPos: heroPosRef.current,
          currentBiome: 'ancient_greece',
          targetCount: 10,
          maxPerBiome: 10,
          midwinterActive: false,
        });
      });
    }
  }, [
    isMidwinterActive,
    screenState,
    currentBiome.id,
    mapGrid,
    greeceMapGrid,
    worldWalkablePools,
    greeceWalkablePools,
  ]);

  useEffect(() => {
    if (screenState !== 'playing' || activeTownArea) return;
    if (mpModeRef.current === 'guest' && mpIsConnectedRef.current) return;
    setEntities((prev) =>
      syncMidwinterOverworldEntities({
        entities: prev,
        mapGrid: activeMapGrid,
        heroPos: heroPosRef.current,
        heroTier: heroRef.current.tier,
        heroLevel: heroRef.current.level,
        isMidwinterActive,
        isAscended: Boolean(getEffectiveAscensionId(heroRef.current)),
        targetRimeCount: 4,
        includeOverworldBoss: true,
      })
    );
  }, [isMidwinterActive, screenState, activeMapId, currentBiome.id, activeTownArea, activeMapGrid]);

  // ============================================================
  // 3-PLAYER PEERJS / RELAY P2P MULTIPLAYER STATE & WORLD/COMBAT SYNC
  // ============================================================
  type RemotePeerEntry = {
    presence: RemotePlayerPresence;
    heroSnapshot?: HeroBuildState | null;
    inGame: boolean;
    lastPosSeq: number;
  };
  const [showHudMpPanel, setShowHudMpPanel] = useState(false);
  const [remotePeers, setRemotePeers] = useState<Record<string, RemotePeerEntry>>({});
  const remotePeersRef = useRef<Record<string, RemotePeerEntry>>({});
  remotePeersRef.current = remotePeers;
  const remotePresenceList = useMemo(
    () =>
      Object.values(remotePeers)
        .map((entry) => entry.presence)
        .sort((a, b) => a.role.localeCompare(b.role)),
    [remotePeers]
  );
  const remotePresence = remotePresenceList[0] ?? null;
  const remotePresenceRef = useRef<RemotePlayerPresence | null>(null);
  remotePresenceRef.current = remotePresence;
  const remoteHeroSnapshot = useMemo(() => {
    const ordered = Object.values(remotePeers).sort((a, b) =>
      a.presence.role.localeCompare(b.presence.role)
    );
    return ordered[0]?.heroSnapshot ?? null;
  }, [remotePeers]);
  const [inBattleEntityIds, setInBattleEntityIds] = useState<string[]>([]);
  const inBattleEntityIdsRef = useRef<string[]>([]);
  inBattleEntityIdsRef.current = inBattleEntityIds;
  const [activeCombatReinforcements, setActiveCombatReinforcements] = useState<CombatAddEnemySpec[]>([]);
  const activeCombatReinforcementsRef = useRef<CombatAddEnemySpec[]>([]);
  activeCombatReinforcementsRef.current = activeCombatReinforcements;
  const overworldMonsterAiMapRef = useRef<Map<string, MonsterRuntimeState>>(new Map());
  const overworldHeroFloatRef = useRef<{ x: number; y: number }>({
    x: heroPos.x + 0.5,
    y: heroPos.y + 0.5,
  });
  const [pendingCombatInvite, setPendingCombatInvite] = useState<CombatInviteInfo | null>(null);
  const pendingInviteStarterHeroRef = useRef<{
    battleId: string;
    starterHero: HeroBuildState;
    initialEnemyHp?: number;
  } | null>(null);
  const [disconnectNotice, setDisconnectNotice] = useState<string | null>(null);
  const disconnectNoticeTimerRef = useRef<number | null>(null);
  const [coopSession, setCoopSession] = useState<{
    battleId: string;
    mode: 'solo' | 'host' | 'guest';
    localRole: CoopPlayerRole;
    partnerPeerId?: string | null;
    partnerHero: HeroBuildState | null;
    partner2PeerId?: string | null;
    partner2Hero?: HeroBuildState | null;
    enemyMaxHpOverride?: number;
    initialEnemyHp?: number;
    partnerDisconnected?: boolean;
    partner2Disconnected?: boolean;
    incomingSync?: CoopCombatStateSyncPayload | null;
    incomingGuestAction?: CoopCombatPlayerAction | null;
    incomingSummonSync?: CoopSummonSyncPayload | null;
    incomingAggroReset?: PlayerDeathAggroResetPayload | null;
  } | null>(null);
  const coopSessionRef = useRef(coopSession);
  coopSessionRef.current = coopSession;
  const [remoteOverworldSummons, setRemoteOverworldSummons] = useState<SyncedPeerSummon[]>([]);
  const remoteOverworldSummonsMapRef = useRef<Map<string, SyncedPeerSummon>>(new Map());
  const overworldSummonSeqRef = useRef(0);
  const lastOverworldSummonBroadcastAtRef = useRef(0);
  const lastOverworldSummonIdRef = useRef<string | null>(null);
  const activeCombatEntityRef = useRef<RoamingEntity | null>(activeCombatEntity);
  activeCombatEntityRef.current = activeCombatEntity;
  const lastLocalFloatRef = useRef<{ fx: number; fy: number; dir: Direction4 } | null>(null);
  const worldSnapSeqRef = useRef(0);
  const localPosSeqRef = useRef(0);
  const lastPosSentAtRef = useRef(0);
  const lastGuestAppliedSeqRef = useRef(0);
  const guestAutoSyncedHostRef = useRef(false);
  const coopClaimedBattleIdsRef = useRef<Set<string>>(new Set());
  const mpModeRef = useRef<'solo' | 'host' | 'guest'>('solo');
  const mpLocalRoleRef = useRef<CoopPlayerRole>('p1');
  const mpIsConnectedRef = useRef(false);
  const mpLocalPeerIdRef = useRef<string>('local-p1');
  const mpSendRef = useRef<(msg: PeerWireMessage, targetPeerId?: string) => boolean>(() => false);
  const mpResumeWaitingRef = useRef<() => void>(() => {});

  // Strict minimal whitelist (~1.2–2.2 KB) so hello / combat_invite / combat_coop_start NEVER bloat WebRTC
  const buildCompactHeroSnapshot = useCallback((h: HeroBuildState): HeroBuildState => {
    const equippedIds = new Set(
      Object.values(h.equippedSlots ?? {}).filter(
        (v): v is string => typeof v === 'string' && v.length > 0
      )
    );
    const activeSkillSet = new Set(h.equippedActiveSkillIds ?? []);
    const activeSupportSockets: HeroBuildState['skillSupportSockets'] = {};
    if (h.skillSupportSockets) {
      for (const [k, v] of Object.entries(h.skillSupportSockets)) {
        if (activeSkillSet.has(k)) {
          activeSupportSockets[k] = v;
        }
      }
    }
    const activeAscension = h.classAscensions?.[h.archetype];
    const activeMastery = h.classMasteryNodes?.[h.archetype];
    return {
      name: h.name,
      archetype: h.archetype,
      equippedSpriteSkin: h.equippedSpriteSkin,
      equippedCrownAccessory: h.equippedCrownAccessory,
      tier: h.tier,
      level: h.level,
      xp: 0,
      gold: 0,
      souls: 0,
      unlockedSubClasses: [],
      hp: h.hp,
      maxHp: h.maxHp,
      resource: h.resource,
      potions: h.potions,
      manaPotions: h.manaPotions,
      cleansingPotions: h.cleansingPotions,
      equippedSlots: h.equippedSlots ?? {},
      lootInventory: (h.lootInventory ?? []).filter((item) =>
        equippedIds.has(item.instanceId)
      ),
      unlockedSpecialisationIds: h.unlockedSpecialisationIds,
      equippedSpecialisationId: h.equippedSpecialisationId ?? null,
      ascensionId: h.ascensionId ?? null,
      classAscensions:
        activeAscension !== undefined ? { [h.archetype]: activeAscension } : undefined,
      classMasteryNodes:
        activeMastery !== undefined ? { [h.archetype]: activeMastery } : undefined,
      druidForm: h.druidForm ?? null,
      monkMasteryBranch: h.monkMasteryBranch ?? null,
      swordDancerMasteryBranch: h.swordDancerMasteryBranch ?? null,
      skillRanks: h.skillRanks,
      inheritedSkillIds: h.inheritedSkillIds ?? [],
      equippedActiveSkillIds: h.equippedActiveSkillIds ?? [],
      defeatedBossIds: [],
      activatedObeliskIds: [],
      unlockedShrineIds: [],
      unlockedAchievementIds: [],
      equippedPetId: h.equippedPetId ?? null,
      activeShrineBuffs: h.activeShrineBuffs,
      skillSupportSockets: activeSupportSockets,
      zodiacAstralLoom: h.zodiacAstralLoom,
      grind: {
        totalSteps: 0,
        enemiesSlain: 0,
        synergiesDetonated: 0,
        ancestralEchoesTriggered: 0,
        damageDealtTotal: 0,
        shrinesVisited: 0,
        apepSlainCount: 0,
        talosSlainCount: 0,
        goldEarnedTotal: 0,
        mapExploredPct: 0,
      },
    };
  }, []);

  const findAdjacentWalkableTile = useCallback(
    (
      grid: Array<Array<{ walkable?: boolean }>>,
      targetX: number,
      targetY: number
    ): { x: number; y: number } => {
      const rows = grid.length;
      const cols = grid[0]?.length ?? 0;
      const clampX = Math.max(0, Math.min(cols - 1, Math.round(targetX)));
      const clampY = Math.max(0, Math.min(rows - 1, Math.round(targetY)));
      const isValid = (x: number, y: number) =>
        y >= 0 && y < rows && x >= 0 && x < cols && Boolean(grid[y]?.[x]?.walkable);

      // Prefer an adjacent tile next to partner (spiral radius 1..5) so characters stand side-by-side
      for (let radius = 1; radius <= 5; radius++) {
        for (let dy = -radius; dy <= radius; dy++) {
          for (let dx = -radius; dx <= radius; dx++) {
            if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue;
            const nx = clampX + dx;
            const ny = clampY + dy;
            if (isValid(nx, ny)) return { x: nx, y: ny };
          }
        }
      }
      if (isValid(clampX, clampY)) return { x: clampX, y: clampY };
      return { x: clampX, y: clampY };
    },
    []
  );

  const showTemporaryDisconnectNotice = useCallback((text: string) => {
    setDisconnectNotice(text);
    if (disconnectNoticeTimerRef.current !== null) {
      window.clearTimeout(disconnectNoticeTimerRef.current);
    }
    disconnectNoticeTimerRef.current = window.setTimeout(() => {
      disconnectNoticeTimerRef.current = null;
      setDisconnectNotice(null);
    }, 6500);
  }, []);

  const buildLocalPresence = useCallback((): RemotePlayerPresence => {
    const curHero = heroRef.current;
    const isInTown = Boolean(activeTownIdRef.current);
    const tilePos = isInTown ? townHeroPosRef.current : heroPosRef.current;
    const centeredX = tilePos.x + 0.5;
    const centeredY = tilePos.y + 0.5;
    const liveFloat = lastLocalFloatRef.current;
    const fx =
      liveFloat && Math.hypot(liveFloat.fx - centeredX, liveFloat.fy - centeredY) <= 1.8
        ? liveFloat.fx
        : centeredX;
    const fy =
      liveFloat && Math.hypot(liveFloat.fx - centeredX, liveFloat.fy - centeredY) <= 1.8
        ? liveFloat.fy
        : centeredY;
    return {
      peerId: mpLocalPeerIdRef.current,
      role: mpModeRef.current === 'host' ? 'p1' : mpLocalRoleRef.current === 'p3' ? 'p3' : 'p2',
      name: curHero.name,
      archetype: curHero.archetype,
      ascensionId: getEffectiveAscensionId(curHero) ?? null,
      level: curHero.level,
      tier: curHero.tier,
      spriteKey: SpriteManager.resolveVisualKey(curHero),
      crownAccessory: curHero.equippedCrownAccessory,
      mapId: activeMapIdRef.current,
      townId: activeTownIdRef.current,
      x: tilePos.x,
      y: tilePos.y,
      fx,
      fy,
      dir: liveFloat?.dir ?? heroDirRef.current,
      hp: curHero.hp,
      maxHp: curHero.maxHp,
      isDead: curHero.hp <= 0,
      inCombatEntityId: activeCombatEntityRef.current?.id ?? null,
    };
  }, []);

  const sendLocalPosNow = useCallback(
    (override?: { fx: number; fy: number; dir: Direction4; x?: number; y?: number }) => {
      if (screenStateRef.current !== 'playing') return;
      const base = buildLocalPresence();
      const presence: RemotePlayerPresence = override
        ? {
            ...base,
            fx: override.fx,
            fy: override.fy,
            dir: override.dir,
            x: override.x ?? Math.floor(override.fx),
            y: override.y ?? Math.floor(override.fy),
          }
        : base;
      const sent = mpSendRef.current({
        type: 'player_pos',
        seq: ++localPosSeqRef.current,
        presence,
      });
      if (sent) {
        const now = Date.now();
        lastPosSentAtRef.current = now;
        // Broadcast active overworld companion/summon state cleanly alongside throttled player movement packets
        const curHero = heroRef.current;
        const activePetDef = curHero.equippedPetId ? getPetById(curHero.equippedPetId) : undefined;
        const activeSumId = activePetDef ? `ow-pet-${activePetDef.id}` : null;
        const prevSumId = lastOverworldSummonIdRef.current;
        if (activeSumId !== prevSumId) {
          lastOverworldSummonIdRef.current = activeSumId;
          lastOverworldSummonBroadcastAtRef.current = now;
          const offsetX = presence.dir === 'left' ? 0.65 : presence.dir === 'right' ? -0.65 : -0.5;
          const offsetY = presence.dir === 'up' ? 0.55 : -0.35;
          mpSendRef.current({
            type: 'summon_sync',
            payload: {
              seq: ++overworldSummonSeqRef.current,
              ownerPeerId: mpLocalPeerIdRef.current,
              ownerRole: presence.role,
              scope: 'overworld',
              event: activePetDef ? 'spawn' : 'despawn',
              removedSummonIds: prevSumId ? [prevSumId] : undefined,
              summons: activePetDef
                ? [
                    {
                      ownerPeerId: mpLocalPeerIdRef.current,
                      ownerRole: presence.role,
                      summonId: activeSumId!,
                      specId: activePetDef.id,
                      name: activePetDef.name,
                      sprite: activePetDef.sprite,
                      element: activePetDef.element,
                      role: 'striker',
                      hp: 100,
                      maxHp: 100,
                      guardSharePct: 0,
                      powerMultiplier: 1,
                      x: presence.fx + offsetX,
                      y: presence.fy + offsetY,
                      facing: presence.dir === 'left' ? 'left' : 'right',
                      animState: 'move',
                      targetId: null,
                      updatedAt: now,
                      scope: 'overworld',
                      mapId: presence.mapId,
                      townId: presence.townId,
                    },
                  ]
                : [],
            },
          });
        } else if (activePetDef && activeSumId && now - lastOverworldSummonBroadcastAtRef.current >= 95) {
          lastOverworldSummonBroadcastAtRef.current = now;
          const offsetX = presence.dir === 'left' ? 0.65 : presence.dir === 'right' ? -0.65 : -0.5;
          const offsetY = presence.dir === 'up' ? 0.55 : -0.35;
          mpSendRef.current({
            type: 'summon_sync',
            payload: {
              seq: ++overworldSummonSeqRef.current,
              ownerPeerId: mpLocalPeerIdRef.current,
              ownerRole: presence.role,
              scope: 'overworld',
              event: 'update',
              summons: [
                {
                  ownerPeerId: mpLocalPeerIdRef.current,
                  ownerRole: presence.role,
                  summonId: activeSumId,
                  specId: activePetDef.id,
                  name: activePetDef.name,
                  sprite: activePetDef.sprite,
                  element: activePetDef.element,
                  role: 'striker',
                  hp: 100,
                  maxHp: 100,
                  guardSharePct: 0,
                  powerMultiplier: 1,
                  x: presence.fx + offsetX,
                  y: presence.fy + offsetY,
                  facing: presence.dir === 'left' ? 'left' : 'right',
                  animState: override ? 'move' : 'idle',
                  targetId: null,
                  updatedAt: now,
                  scope: 'overworld',
                  mapId: presence.mapId,
                  townId: presence.townId,
                },
              ],
            },
          });
        }
      }
    },
    [buildLocalPresence]
  );

  const buildHostWorldSnapMessage = useCallback((): PeerWireMessage => {
    const hostPresence = buildLocalPresence();
    const peerPresences = Object.values(remotePeersRef.current).map((e) => e.presence);
    const inBattleSet = new Set(inBattleEntityIdsRef.current);
    const allEntities = entitiesRef.current;
    // Cap to 28 nearest / active-battle entities (~4 KB) so snapshots stay instant and ultra-light
    const scored: Array<{ ent: RoamingEntity; score: number }> = [];
    for (const ent of allEntities) {
      let minDist = Math.hypot(ent.x - hostPresence.x, ent.y - hostPresence.y);
      for (const gp of peerPresences) {
        if (gp.mapId === hostPresence.mapId) {
          minDist = Math.min(minDist, Math.hypot(ent.x - gp.x, ent.y - gp.y));
        }
      }
      const isInBattle = inBattleSet.has(ent.id);
      if (minDist <= 28 || isInBattle) {
        scored.push({ ent, score: isInBattle ? -1000 : minDist });
      }
    }
    scored.sort((a, b) => a.score - b.score);
    const compactEntities = scored.slice(0, 28).map((item) => item.ent);
    return {
      type: 'world_snap',
      seq: ++worldSnapSeqRef.current,
      hostPresence,
      timeOfDay: timeOfDayRef.current,
      weatherId: activeWeatherRef.current.id,
      entities: compactEntities,
      entitiesPartial: compactEntities.length < allEntities.length,
      openedChestIds: (heroRef.current.openedChestIds ?? []).slice(-40),
      inBattleEntityIds: inBattleEntityIdsRef.current,
    };
  }, [buildLocalPresence]);

  const warpLocalPlayerToPresence = useCallback(
    (target: RemotePlayerPresence, reasonLabel?: string) => {
      const targetMapId: ActiveWorldMapId =
        target.mapId === 'ancient_greece' ? 'ancient_greece' : 'world';
      const currentMapId = activeMapIdRef.current;
      let targetFogBase = fogGridRef.current;

      if (targetMapId !== currentMapId) {
        const outgoingSnapshot: SavedMapState = {
          heroPos: heroPosRef.current,
          fogGrid: fogGridRef.current,
          permanentRevealCenters: permanentRevealCentersRef.current,
          worldRaids: entitiesRef.current.filter(
            (e) => (e.isRaid || e.isBossRuneSpawn) && !e.defeated
          ),
        };
        if (currentMapId === 'world') {
          inactiveWorldMapRef.current = outgoingSnapshot;
          inactiveWorldEntitiesRef.current = entitiesRef.current;
        } else {
          inactiveGreeceMapRef.current = outgoingSnapshot;
          inactiveGreeceEntitiesRef.current = entitiesRef.current;
        }

        const nextGrid = targetMapId === 'ancient_greece' ? greeceMapGrid : mapGrid;
        const rawSavedMap =
          targetMapId === 'ancient_greece'
            ? inactiveGreeceMapRef.current
            : inactiveWorldMapRef.current;
        const expectedH = nextGrid.length;
        const expectedW = nextGrid[0]?.length ?? MAP_WIDTH;
        targetFogBase =
          Array.isArray(rawSavedMap.fogGrid) &&
          rawSavedMap.fogGrid.length === expectedH &&
          rawSavedMap.fogGrid[0]?.length === expectedW
            ? rawSavedMap.fogGrid
            : createEmptyFog(expectedW, expectedH);

        const nowPhase = getTimeOfDay();
        const isAsc = Boolean(getEffectiveAscensionId(heroRef.current));
        const campDone = isCampaignCompleted(heroRef.current);
        const rawTargetEntities =
          targetMapId === 'ancient_greece'
            ? inactiveGreeceEntitiesRef.current ??
              createInitialGreeceEntities(
                greeceMapGrid,
                heroRef.current.tier,
                Math.random,
                heroRef.current.level,
                nowPhase,
                isAsc,
                campDone
              )
            : inactiveWorldEntitiesRef.current ??
              createInitialEntities(
                mapGrid,
                heroRef.current.tier,
                Math.random,
                heroRef.current.level,
                nowPhase,
                isAsc,
                campDone
              );
        activeMapIdRef.current = targetMapId;
        setActiveMapId(targetMapId);
        setPermanentRevealCenters(rawSavedMap.permanentRevealCenters);
        setEntities(rawTargetEntities);
      }

      const targetTownArea = target.townId ? getTownAreaById(target.townId) : null;
      if (targetTownArea) {
        const townSpawn = findAdjacentWalkableTile(targetTownArea.mapGrid, target.x, target.y);
        activeTownIdRef.current = targetTownArea.town.id;
        setActiveTownId(targetTownArea.town.id);
        townHeroPosRef.current = townSpawn;
        setTownHeroPos(townSpawn);
        overworldHeroFloatRef.current = {
          x: townSpawn.x + 0.5,
          y: townSpawn.y + 0.5,
        };
        lastLocalFloatRef.current = {
          fx: townSpawn.x + 0.5,
          fy: townSpawn.y + 0.5,
          dir: 'down',
        };
      } else {
        activeTownIdRef.current = null;
        setActiveTownId(null);
        const destGrid = targetMapId === 'ancient_greece' ? greeceMapGrid : mapGrid;
        const spawn = findAdjacentWalkableTile(destGrid, target.x, target.y);
        prevPosRef.current = spawn;
        heroPosRef.current = spawn;
        setHeroPos(spawn);
        overworldHeroFloatRef.current = {
          x: spawn.x + 0.5,
          y: spawn.y + 0.5,
        };
        const revealedFog = revealFogAtPos(targetFogBase, spawn.x, spawn.y, 10);
        fogGridRef.current = revealedFog;
        setFogGrid(revealedFog);
        lastLocalFloatRef.current = {
          fx: spawn.x + 0.5,
          fy: spawn.y + 0.5,
          dir: 'down',
        };
      }

      setCameraPan({ x: 0, y: 0 });
      if (reasonLabel) {
        setWorldMessage(`${reasonLabel} — positioned beside ${target.name}!`);
      }
      window.setTimeout(() => {
        sendLocalPosNow();
      }, 40);
    },
    [findAdjacentWalkableTile, greeceMapGrid, mapGrid, sendLocalPosNow, setWorldMessage]
  );

  const handleWarpToPartner = useCallback(
    (targetPeerId?: string) => {
      const entries = Object.values(remotePeersRef.current).sort((a, b) =>
        a.presence.role.localeCompare(b.presence.role)
      );
      const partner = targetPeerId
        ? entries.find((e) => e.presence.peerId === targetPeerId)?.presence ?? entries[0]?.presence
        : entries[0]?.presence;
      if (!partner || !mpIsConnectedRef.current) return;
      soundFx.playObelisk();
      warpLocalPlayerToPresence(partner, 'Warped to partner');
      setShowHudMpPanel(false);
    },
    [warpLocalPlayerToPresence]
  );

  const handlePeerMessage = useCallback(
    (msg: PeerWireMessage, fromPeerId?: string) => {
      const upsertRemoteEntry = (
        key: string,
        build: (prev?: RemotePeerEntry) => RemotePeerEntry
      ) => {
        const nextEntry = build(remotePeersRef.current[key]);
        const nextMap = { ...remotePeersRef.current, [key]: nextEntry };
        remotePeersRef.current = nextMap;
        setRemotePeers(nextMap);
      };

      switch (msg.type) {
        case 'hello': {
          const peerKey = msg.presence.peerId || fromPeerId || msg.role;
          const normalizedPresence: RemotePlayerPresence = {
            ...msg.presence,
            peerId: peerKey,
            role: msg.role,
          };
          upsertRemoteEntry(peerKey, (prev) => ({
            presence: normalizedPresence,
            heroSnapshot: msg.heroSnapshot ?? prev?.heroSnapshot ?? null,
            inGame: msg.inGame !== false,
            lastPosSeq: prev?.lastPosSeq ?? 0,
          }));
          const roleTag = msg.role === 'p1' ? 'Host P1' : msg.role.toUpperCase();
          setWorldMessage(`${msg.presence.name} (${roleTag}) connected to your session!`);
          if (mpModeRef.current === 'host' && screenStateRef.current === 'playing') {
            sendLocalPosNow();
            mpSendRef.current(buildHostWorldSnapMessage(), peerKey);
          } else if (mpModeRef.current === 'guest' && screenStateRef.current === 'playing') {
            sendLocalPosNow();
          }
          break;
        }
        case 'player_pos': {
          const peerKey = msg.presence.peerId || fromPeerId || msg.presence.role;
          const prevSeq = remotePeersRef.current[peerKey]?.lastPosSeq ?? 0;
          if (msg.seq <= prevSeq && Math.abs(prevSeq - msg.seq) < 500) {
            return;
          }
          upsertRemoteEntry(peerKey, (prev) => ({
            presence: { ...msg.presence, peerId: peerKey },
            heroSnapshot: prev?.heroSnapshot ?? null,
            inGame: true,
            lastPosSeq: msg.seq,
          }));
          break;
        }
        case 'world_snap': {
          if (
            msg.seq <= lastGuestAppliedSeqRef.current &&
            Math.abs(lastGuestAppliedSeqRef.current - msg.seq) < 500
          ) {
            return;
          }
          lastGuestAppliedSeqRef.current = msg.seq;
          const hostKey = msg.hostPresence.peerId || fromPeerId || 'p1';
          upsertRemoteEntry(hostKey, (prev) => ({
            presence: { ...msg.hostPresence, peerId: hostKey, role: 'p1' },
            heroSnapshot: prev?.heroSnapshot ?? null,
            inGame: true,
            lastPosSeq: prev?.lastPosSeq ?? 0,
          }));
          setInBattleEntityIds(msg.inBattleEntityIds);
          if (
            Array.isArray(msg.entities) &&
            msg.entities.length > 0 &&
            msg.hostPresence.mapId === activeMapIdRef.current
          ) {
            if (msg.entitiesPartial) {
              const incomingById = new Map(msg.entities.map((e) => [e.id, e]));
              setEntities((prev) => {
                const seen = new Set<string>();
                const merged = prev.map((e) => {
                  const fresh = incomingById.get(e.id);
                  if (fresh) {
                    seen.add(e.id);
                    return fresh;
                  }
                  return e;
                });
                for (const ent of msg.entities!) {
                  if (!seen.has(ent.id)) merged.push(ent);
                }
                return merged;
              });
            } else {
              setEntities(msg.entities);
            }
          }
          const curBiomeId =
            activeMapGrid[heroPosRef.current.y]?.[heroPosRef.current.x]?.biome ?? 'uk';
          const syncedWeather = WEATHER_CATALOG[msg.weatherId];
          if (syncedWeather) {
            setBiomeWeatherMap((prev) =>
              prev[curBiomeId]?.id === syncedWeather.id
                ? prev
                : { ...prev, [curBiomeId]: syncedWeather }
            );
          }
          if (msg.openedChestIds.length > 0) {
            setHero((prev) => {
              const existing = prev.openedChestIds ?? [];
              const missing = msg.openedChestIds.filter((id) => !existing.includes(id));
              if (missing.length === 0) return prev;
              return { ...prev, openedChestIds: [...existing, ...missing] };
            });
          }
          break;
        }
        case 'guest_pos': {
          const peerKey = msg.presence.peerId || fromPeerId || msg.presence.role;
          upsertRemoteEntry(peerKey, (prev) => ({
            presence: { ...msg.presence, peerId: peerKey },
            heroSnapshot: msg.heroSnapshot ?? prev?.heroSnapshot ?? null,
            inGame: true,
            lastPosSeq: prev?.lastPosSeq ?? 0,
          }));
          break;
        }
        case 'chest_open': {
          setHero((prev) => {
            if ((prev.openedChestIds ?? []).includes(msg.chestId)) return prev;
            return {
              ...prev,
              openedChestIds: [...(prev.openedChestIds ?? []), msg.chestId],
            };
          });
          const openerName =
            (fromPeerId && remotePeersRef.current[fromPeerId]?.presence.name) ||
            remotePresenceRef.current?.name ||
            'Teammate';
          setWorldMessage(`${openerName} discovered & opened ${msg.label}!`);
          break;
        }
        case 'chest_claimed': {
          setHero((prev) => {
            const already = (prev.openedChestIds ?? []).includes(msg.chestId);
            if (already) return prev;
            return {
              ...prev,
              openedChestIds: [...(prev.openedChestIds ?? []), msg.chestId],
              gold: prev.gold + msg.gold,
              souls: (prev.souls ?? 150) + msg.souls,
            };
          });
          if (msg.gold > 0 || msg.souls > 0) {
            setWorldMessage(
              `Co-op Chest Shared (${msg.label}): +${msg.gold.toLocaleString()}g${
                msg.souls > 0 ? `, +${msg.souls} Souls` : ''
              }!`
            );
          }
          break;
        }
        case 'combat_lock': {
          setInBattleEntityIds((prev) => {
            if (msg.locked) {
              return prev.includes(msg.entityId) ? prev : [...prev, msg.entityId];
            }
            return prev.filter((id) => id !== msg.entityId);
          });
          break;
        }
        case 'combat_invite': {
          setInBattleEntityIds((prev) =>
            prev.includes(msg.invite.entity.id) ? prev : [...prev, msg.invite.entity.id]
          );
          pendingInviteStarterHeroRef.current = {
            battleId: msg.invite.battleId,
            starterHero: msg.starterHero,
            initialEnemyHp: msg.currentEnemyHp,
          };
          setPendingCombatInvite(msg.invite);
          soundFx.playEncounter();
          break;
        }
        case 'combat_invite_reply': {
          const responderPeerKey =
            msg.responderPeerId ||
            fromPeerId ||
            Object.values(remotePeersRef.current).find((e) => e.presence.role === msg.responderRole)
              ?.presence.peerId;
          const responderName =
            (responderPeerKey && remotePeersRef.current[responderPeerKey]?.presence.name) ||
            (msg.responderRole === 'p3' ? 'Player 3' : 'Teammate');
          if (!msg.accepted) {
            setWorldMessage(`${responderName} declined the co-op battle invite.`);
            return;
          }
          if (
            mpModeRef.current === 'host' &&
            activeCombatEntityRef.current &&
            coopSessionRef.current?.battleId === msg.battleId &&
            msg.responderHero
          ) {
            const partner = msg.responderHero;
            const inferredRole =
              msg.responderRole === 'p3' ||
              (responderPeerKey && remotePeersRef.current[responderPeerKey]?.presence.role === 'p3')
                ? 'p3'
                : 'p2';
            const resolvedPeerId = responderPeerKey || `peer-${inferredRole}`;
            const curSession = coopSessionRef.current;
            const nextPartnerPeerId =
              inferredRole === 'p2' ? resolvedPeerId : curSession.partnerPeerId;
            const nextPartnerHero = inferredRole === 'p2' ? partner : curSession.partnerHero;
            const nextPartner2PeerId =
              inferredRole === 'p3' ? resolvedPeerId : curSession.partner2PeerId;
            const nextPartner2Hero = inferredRole === 'p3' ? partner : curSession.partner2Hero;

            setCoopSession((prev) =>
              prev && prev.battleId === msg.battleId
                ? {
                    ...prev,
                    mode: 'host',
                    localRole: 'p1',
                    partnerPeerId: nextPartnerPeerId,
                    partnerHero: nextPartnerHero,
                    partner2PeerId: nextPartner2PeerId,
                    partner2Hero: nextPartner2Hero,
                    ...(inferredRole === 'p3'
                      ? { partner2Disconnected: false }
                      : { partnerDisconnected: false }),
                  }
                : prev
            );

            const guestsPayload: Array<{
              role: 'p2' | 'p3';
              peerId: string;
              hero: HeroBuildState;
            }> = [];
            if (nextPartnerHero) {
              guestsPayload.push({
                role: 'p2',
                peerId: nextPartnerPeerId || 'peer-p2',
                hero: buildCompactHeroSnapshot(nextPartnerHero),
              });
            }
            if (nextPartner2Hero) {
              guestsPayload.push({
                role: 'p3',
                peerId: nextPartner2PeerId || 'peer-p3',
                hero: buildCompactHeroSnapshot(nextPartner2Hero),
              });
            }

            mpSendRef.current({
              type: 'combat_coop_start',
              battleId: msg.battleId,
              entity: activeCombatEntityRef.current,
              scaledEnemyMaxHp: 0,
              initialEnemyHp: 0,
              hostHero: buildCompactHeroSnapshot(heroRef.current),
              hostPeerId: mpLocalPeerIdRef.current,
              guestHero: buildCompactHeroSnapshot(partner),
              guestPeerId: resolvedPeerId,
              guests: guestsPayload,
            });
          }
          break;
        }
        case 'combat_coop_start': {
          setPendingCombatInvite(null);
          pendingInviteStarterHeroRef.current = null;
          setPlayerScreenOpen(false);
          setActivePortModal(null);
          setActiveShopBiome(null);
          setCustomCombatTemplate(undefined);
          setActiveCombatEntity(msg.entity);
          const myRole: CoopPlayerRole = mpLocalRoleRef.current === 'p3' ? 'p3' : 'p2';
          const siblingRole: 'p2' | 'p3' = myRole === 'p3' ? 'p2' : 'p3';
          const siblingGuest = msg.guests?.find((g) => g.role === siblingRole);
          const hostEntry = Object.values(remotePeersRef.current).find(
            (e) => e.presence.role === 'p1'
          );
          const siblingEntry = Object.values(remotePeersRef.current).find(
            (e) => e.presence.role === siblingRole
          );
          setCoopSession((prev) => {
            if (prev && prev.battleId === msg.battleId && prev.mode === 'guest') {
              return {
                ...prev,
                localRole: myRole,
                partnerPeerId: msg.hostPeerId ?? prev.partnerPeerId ?? hostEntry?.presence.peerId ?? null,
                partnerHero: msg.hostHero,
                partner2PeerId: siblingGuest?.peerId ?? prev.partner2PeerId ?? siblingEntry?.presence.peerId ?? null,
                partner2Hero: siblingGuest?.hero ?? prev.partner2Hero ?? null,
                partner2Disconnected: siblingGuest ? false : prev.partner2Disconnected,
              };
            }
            return {
              battleId: msg.battleId,
              mode: 'guest',
              localRole: myRole,
              partnerPeerId: msg.hostPeerId ?? hostEntry?.presence.peerId ?? null,
              partnerHero: msg.hostHero,
              partner2PeerId: siblingGuest?.peerId ?? siblingEntry?.presence.peerId ?? null,
              partner2Hero: siblingGuest?.hero ?? null,
              enemyMaxHpOverride: msg.scaledEnemyMaxHp > 0 ? msg.scaledEnemyMaxHp : undefined,
              initialEnemyHp: msg.initialEnemyHp > 0 ? msg.initialEnemyHp : undefined,
              partnerDisconnected: false,
              partner2Disconnected: false,
              incomingSync: null,
              incomingGuestAction: null,
            };
          });
          break;
        }
        case 'combat_state_sync': {
          setCoopSession((prev) => {
            if (!prev || prev.battleId !== msg.payload.battleId) return prev;
            return {
              ...prev,
              incomingSync: msg.payload,
            };
          });
          break;
        }
        case 'combat_guest_action': {
          const senderPeerId = msg.action.senderPeerId ?? fromPeerId;
          const inferredSenderRole =
            msg.action.senderRole ??
            (senderPeerId && remotePeersRef.current[senderPeerId]?.presence.role === 'p3'
              ? 'p3'
              : 'p2');
          setCoopSession((prev) => {
            if (!prev || prev.battleId !== msg.battleId) return prev;
            return {
              ...prev,
              incomingGuestAction: {
                ...msg.action,
                senderRole: inferredSenderRole,
                senderPeerId,
              },
            };
          });
          break;
        }
        case 'combat_end': {
          const end = msg.payload;
          setInBattleEntityIds((prev) => prev.filter((id) => id !== end.entityId));
          setPendingCombatInvite((prev) =>
            prev?.battleId === end.battleId ? null : prev
          );
          if (end.outcome === 'victory') {
            setEntities((prev) =>
              prev.map((e) =>
                e.id === end.entityId &&
                !e.isWorldEvent &&
                !e.seasonalEventId &&
                !e.isRimeTouched
                  ? { ...e, defeated: true }
                  : e
              )
            );
          }
          const wasParticipatingGuest =
            mpModeRef.current === 'guest' && coopSessionRef.current?.battleId === end.battleId;
          if (wasParticipatingGuest) {
            if (end.outcome === 'flee' || end.outcome === 'defeat') {
              setActiveBattleSnapshot(null);
              setActiveCombatEntity(null);
              setCoopSession(null);
              setWorldMessage(
                end.outcome === 'defeat'
                  ? `Defeated alongside Host against ${end.enemyName}.`
                  : `Party retreated from ${end.enemyName}.`
              );
            }
          }
          break;
        }
        case 'combat_player_left': {
          const leaverRole =
            msg.leaverRole ??
            (msg.leaverPeerId && remotePeersRef.current[msg.leaverPeerId]?.presence.role) ??
            'p2';
          setPendingCombatInvite((prev) =>
            prev?.battleId === msg.battleId ? null : prev
          );
          setCoopSession((prev) => {
            if (!prev || prev.battleId !== msg.battleId) return prev;
            if (prev.mode === 'host') {
              if (leaverRole === 'p3') {
                return { ...prev, partner2Disconnected: true, partner2Hero: null };
              }
              return { ...prev, partnerDisconnected: true, partnerHero: null };
            }
            // Guest: Host leaving forces solo fallback; sibling leaving only drops ally #2
            if (leaverRole === 'p1') {
              return { ...prev, partnerDisconnected: true };
            }
            return { ...prev, partner2Disconnected: true, partner2Hero: null };
          });
          setWorldMessage(`${leaverRole.toUpperCase()} withdrew from combat.`);
          break;
        }
        case 'summon_sync': {
          const payload = msg.payload;
          if (payload.scope === 'combat') {
            setCoopSession((prev) => {
              if (!prev) return prev;
              if (payload.battleId && prev.battleId !== payload.battleId) return prev;
              return {
                ...prev,
                incomingSummonSync: payload,
              };
            });
          } else {
            const map = remoteOverworldSummonsMapRef.current;
            if (payload.event === 'snapshot') {
              for (const [k, existing] of map.entries()) {
                if (existing.ownerPeerId === payload.ownerPeerId) map.delete(k);
              }
            }
            if (payload.removedSummonIds) {
              for (const remId of payload.removedSummonIds) {
                map.delete(`${payload.ownerPeerId}:${remId}`);
              }
            }
            for (const s of payload.summons) {
              const key = `${s.ownerPeerId}:${s.summonId}`;
              if (s.hp <= 0 || s.animState === 'despawn') {
                map.delete(key);
              } else {
                map.set(key, s);
              }
            }
            setRemoteOverworldSummons(Array.from(map.values()));
          }
          break;
        }
        case 'player_death_aggro_reset': {
          const reset = msg.payload;
          if (reset.battleId) {
            setCoopSession((prev) =>
              prev && prev.battleId === reset.battleId
                ? { ...prev, incomingAggroReset: reset }
                : prev
            );
          }
          if (reset.leashed && reset.purgedEntityIds.length > 0) {
            const purgedSet = new Set(reset.purgedEntityIds);
            setInBattleEntityIds((prev) => prev.filter((id) => !purgedSet.has(id)));
          }
          break;
        }
      }
    },
    [
      activeMapGrid,
      buildCompactHeroSnapshot,
      buildHostWorldSnapMessage,
      sendLocalPosNow,
      setWorldMessage,
    ]
  );

  const mp = useMultiplayerPeer({
    onMessage: handlePeerMessage,
    onConnected: (role, peerId, assignedRole) => {
      setDisconnectNotice(null);
      mpModeRef.current = role;
      const effectiveRole: CoopPlayerRole =
        role === 'host' ? 'p1' : assignedRole === 'p3' ? 'p3' : 'p2';
      mpLocalRoleRef.current = effectiveRole;
      mpIsConnectedRef.current = true;
      lastGuestAppliedSeqRef.current = 0;
      const sendHandshake = () => {
        const localPresence = buildLocalPresence();
        mpSendRef.current(
          {
            type: 'hello',
            role: effectiveRole,
            presence: { ...localPresence, role: effectiveRole },
            heroSnapshot: buildCompactHeroSnapshot(heroRef.current),
            inGame: screenStateRef.current === 'playing',
          },
          peerId
        );
        if (screenStateRef.current === 'playing') {
          sendLocalPosNow();
          if (role === 'host') {
            mpSendRef.current(buildHostWorldSnapMessage(), peerId);
          }
        }
      };
      sendHandshake();
      window.setTimeout(sendHandshake, 450);
    },
    onPeerDisconnected: (_reason, prevMode, info) => {
      const remaining = info?.remainingCount ?? 0;
      const droppedPeerId = info?.peerId;
      const droppedRole =
        info?.role ??
        (droppedPeerId && remotePeersRef.current[droppedPeerId]?.presence.role) ??
        (prevMode === 'host' ? 'p2' : 'p1');

      if (prevMode === 'host' && droppedPeerId && remaining > 0) {
        const leaverName =
          remotePeersRef.current[droppedPeerId]?.presence.name ??
          droppedRole.toUpperCase();
        const nextPeers = { ...remotePeersRef.current };
        delete nextPeers[droppedPeerId];
        remotePeersRef.current = nextPeers;
        setRemotePeers(nextPeers);

        const sumMap = remoteOverworldSummonsMapRef.current;
        for (const [k, s] of sumMap.entries()) {
          if (s.ownerPeerId === droppedPeerId) sumMap.delete(k);
        }
        setRemoteOverworldSummons(Array.from(sumMap.values()));

        if (coopSessionRef.current) {
          setCoopSession((prev) => {
            if (!prev) return null;
            if (droppedRole === 'p3') {
              return { ...prev, partner2Disconnected: true, partner2Hero: null };
            }
            return { ...prev, partnerDisconnected: true, partnerHero: null };
          });
        }
        showTemporaryDisconnectNotice(
          `${leaverName} (${droppedRole.toUpperCase()}) left — continuing with remaining party!`
        );
        return;
      }

      setPendingCombatInvite(null);
      setInBattleEntityIds([]);
      remotePeersRef.current = {};
      setRemotePeers({});
      remoteOverworldSummonsMapRef.current.clear();
      setRemoteOverworldSummons([]);
      lastOverworldSummonIdRef.current = null;
      guestAutoSyncedHostRef.current = false;
      lastGuestAppliedSeqRef.current = 0;
      if (coopSessionRef.current) {
        setCoopSession((prev) =>
          prev ? { ...prev, partnerDisconnected: true, partner2Disconnected: true } : null
        );
      }
      showTemporaryDisconnectNotice(
        prevMode === 'host'
          ? 'All teammates disconnected — continuing solo cleanly.'
          : 'Host disconnected — switched safely to Solo Play.'
      );
      if (prevMode === 'host') {
        window.setTimeout(() => {
          mpResumeWaitingRef.current();
        }, 50);
      }
    },
  });

  mpModeRef.current = mp.mode;
  mpLocalRoleRef.current = mp.localRole;
  mpIsConnectedRef.current = mp.isConnected;
  mpLocalPeerIdRef.current = mp.localPeerId;
  mpSendRef.current = mp.send;
  mpResumeWaitingRef.current = mp.resumeWaitingAfterDisconnect;

  // Re-broadcast compact hello & presence when entering world or changing map/town while connected
  useEffect(() => {
    if (!mp.isConnected || screenState !== 'playing') return;
    const role: CoopPlayerRole =
      mp.mode === 'host' ? 'p1' : mp.localRole === 'p3' ? 'p3' : 'p2';
    const localPresence = buildLocalPresence();
    mpSendRef.current({
      type: 'hello',
      role,
      presence: { ...localPresence, role },
      heroSnapshot: buildCompactHeroSnapshot(heroRef.current),
      inGame: true,
    });
    sendLocalPosNow();
    if (mp.mode === 'host') {
      mpSendRef.current(buildHostWorldSnapMessage());
    }
  }, [
    activeMapId,
    activeTownId,
    buildCompactHeroSnapshot,
    buildHostWorldSnapMessage,
    buildLocalPresence,
    mp.isConnected,
    mp.localRole,
    mp.mode,
    screenState,
    sendLocalPosNow,
  ]);

  // Auto-spawn joining Guest right next to Host as soon as Guest enters the world and Host's live position is known
  useEffect(() => {
    if (screenState !== 'playing' || mp.mode !== 'guest' || !mp.isConnected || guestAutoSyncedHostRef.current) {
      return;
    }
    const hostEntry =
      Object.values(remotePeers).find((e) => e.presence.role === 'p1') ??
      Object.values(remotePeers)[0];
    if (!hostEntry || !hostEntry.inGame) return;
    guestAutoSyncedHostRef.current = true;
    warpLocalPlayerToPresence(hostEntry.presence, 'Joined Host');
  }, [mp.isConnected, mp.mode, remotePeers, screenState, warpLocalPlayerToPresence]);

  // Gentle presence heartbeat (1.5s) & compact Host world reconciliation (2.5s) without flooding WebRTC
  useEffect(() => {
    if (screenState !== 'playing' || !mp.isConnected) return;
    const posHeartbeatId = window.setInterval(() => {
      if (Date.now() - lastPosSentAtRef.current >= 1200) {
        sendLocalPosNow();
      }
    }, 1500);

    let snapIntervalId: number | null = null;
    if (mp.mode === 'host') {
      snapIntervalId = window.setInterval(() => {
        mpSendRef.current(buildHostWorldSnapMessage());
      }, 2500);
    }

    return () => {
      window.clearInterval(posHeartbeatId);
      if (snapIntervalId !== null) window.clearInterval(snapIntervalId);
    };
  }, [buildHostWorldSnapMessage, mp.isConnected, mp.mode, screenState, sendLocalPosNow]);

  // Movement-triggered instant position sync (~18Hz on input, ~220 bytes per packet for Host & Guests)
  const handleLocalFloatChange = useCallback(
    (fx: number, fy: number, dir: Direction4) => {
      lastLocalFloatRef.current = { fx, fy, dir };
      if (!mpIsConnectedRef.current || screenStateRef.current !== 'playing') return;
      const now = Date.now();
      if (now - lastPosSentAtRef.current >= 55) {
        sendLocalPosNow({ fx, fy, dir });
      }
    },
    [sendLocalPosNow]
  );

  const handleHostSyncCombatState = useCallback((payload: CoopCombatStateSyncPayload) => {
    mpSendRef.current({ type: 'combat_state_sync', payload });
  }, []);

  const handleGuestSendCombatAction = useCallback(
    (battleId: string, action: CoopCombatPlayerAction) => {
      mpSendRef.current({
        type: 'combat_guest_action',
        battleId,
        action: {
          ...action,
          senderRole: mpLocalRoleRef.current === 'p3' ? 'p3' : 'p2',
          senderPeerId: mpLocalPeerIdRef.current,
        },
      });
    },
    []
  );

  const handleSendCoopSummonSync = useCallback((payload: CoopSummonSyncPayload) => {
    mpSendRef.current({ type: 'summon_sync', payload });
  }, []);

  const handleBroadcastDeathAggroReset = useCallback(
    (payload: PlayerDeathAggroResetPayload) => {
      mpSendRef.current({ type: 'player_death_aggro_reset', payload });
    },
    []
  );

  const handleClearGuestCombatAction = useCallback(() => {
    setCoopSession((prev) => (prev ? { ...prev, incomingGuestAction: null } : null));
  }, []);

  const handleAcceptCombatInvite = useCallback(() => {
    const invite = pendingCombatInvite;
    if (!invite) return;
    const starterInfo = pendingInviteStarterHeroRef.current;
    setPendingCombatInvite(null);
    pendingInviteStarterHeroRef.current = null;
    setPlayerScreenOpen(false);
    setActivePortModal(null);
    setActiveShopBiome(null);
    setCustomCombatTemplate(undefined);

    const isHostAccepting = mpModeRef.current === 'host';
    const myRole: CoopPlayerRole = isHostAccepting
      ? 'p1'
      : mpLocalRoleRef.current === 'p3'
        ? 'p3'
        : 'p2';
    mpSendRef.current({
      type: 'combat_invite_reply',
      battleId: invite.battleId,
      accepted: true,
      responderRole: myRole,
      responderPeerId: mpLocalPeerIdRef.current,
      responderHero: buildCompactHeroSnapshot(heroRef.current),
    });

    if (isHostAccepting) {
      const partner = starterInfo?.starterHero ?? remoteHeroSnapshot ?? null;
      const starterRole = invite.fromRole === 'p3' ? 'p3' : 'p2';
      setActiveCombatEntity(invite.entity);
      setCoopSession({
        battleId: invite.battleId,
        mode: 'host',
        localRole: 'p1',
        partnerPeerId: starterRole === 'p2' ? invite.fromPeerId ?? null : null,
        partnerHero: starterRole === 'p2' ? partner : null,
        partner2PeerId: starterRole === 'p3' ? invite.fromPeerId ?? null : null,
        partner2Hero: starterRole === 'p3' ? partner : null,
        partnerDisconnected: false,
        partner2Disconnected: false,
        incomingSync: null,
        incomingGuestAction: null,
      });
      if (partner) {
        mpSendRef.current({
          type: 'combat_coop_start',
          battleId: invite.battleId,
          entity: invite.entity,
          scaledEnemyMaxHp: 0,
          initialEnemyHp: starterInfo?.initialEnemyHp ?? 0,
          hostHero: buildCompactHeroSnapshot(heroRef.current),
          hostPeerId: mpLocalPeerIdRef.current,
          guestHero: buildCompactHeroSnapshot(partner),
          guestPeerId: invite.fromPeerId,
          guests: [
            {
              role: starterRole,
              peerId: invite.fromPeerId || `peer-${starterRole}`,
              hero: buildCompactHeroSnapshot(partner),
            },
          ],
        });
      }
    } else {
      const hostEntry = Object.values(remotePeersRef.current).find((e) => e.presence.role === 'p1');
      const partner = starterInfo?.starterHero ?? hostEntry?.heroSnapshot ?? remoteHeroSnapshot ?? null;
      setActiveCombatEntity(invite.entity);
      setCoopSession({
        battleId: invite.battleId,
        mode: 'guest',
        localRole: myRole,
        partnerPeerId: invite.fromPeerId ?? hostEntry?.presence.peerId ?? null,
        partnerHero: partner,
        initialEnemyHp: starterInfo?.initialEnemyHp,
        partnerDisconnected: false,
        partner2Disconnected: false,
        incomingSync: null,
        incomingGuestAction: null,
      });
    }
  }, [buildCompactHeroSnapshot, pendingCombatInvite, remoteHeroSnapshot]);

  const handleDeclineCombatInvite = useCallback(() => {
    if (!pendingCombatInvite) return;
    const myRole: CoopPlayerRole =
      mpModeRef.current === 'host'
        ? 'p1'
        : mpLocalRoleRef.current === 'p3'
          ? 'p3'
          : 'p2';
    mpSendRef.current({
      type: 'combat_invite_reply',
      battleId: pendingCombatInvite.battleId,
      accepted: false,
      responderRole: myRole,
      responderPeerId: mpLocalPeerIdRef.current,
    });
    setPendingCombatInvite(null);
    pendingInviteStarterHeroRef.current = null;
  }, [pendingCombatInvite]);

  // Sync rare-weather World Event Bosses & Blood Moon unique night bosses with active biome weather
  useEffect(() => {
    if (screenState !== 'playing') return;

    const weatherIdMap: Record<BiomeId, CombatWeatherId> = {
      uk: biomeWeatherMap.uk?.id ?? 'rain',
      iceland: biomeWeatherMap.iceland?.id ?? 'mist',
      scandinavia: biomeWeatherMap.scandinavia?.id ?? 'blizzard',
      europe: biomeWeatherMap.europe?.id ?? 'rain',
      southern_europe: biomeWeatherMap.southern_europe?.id ?? 'heatwave',
      ancient_greece: biomeWeatherMap.ancient_greece?.id ?? 'heatwave',
      eastern_europe: biomeWeatherMap.eastern_europe?.id ?? 'mist',
      greenland: biomeWeatherMap.greenland?.id ?? 'blizzard',
      north_america: biomeWeatherMap.north_america?.id ?? 'rain',
      south_america: biomeWeatherMap.south_america?.id ?? 'rain',
      mediterranean: biomeWeatherMap.mediterranean?.id ?? 'heatwave',
      africa: biomeWeatherMap.africa?.id ?? 'heatwave',
      asia: biomeWeatherMap.asia?.id ?? 'mist',
      japan: biomeWeatherMap.japan?.id ?? 'mist',
      australia: biomeWeatherMap.australia?.id ?? 'sandstorm',
    };

    if (activeMapId === 'world') {
      for (const ev of WORLD_EVENTS) {
        if (
          weatherIdMap[ev.biome] !== ev.requiredWeatherId ||
          (timeOfDay === 'day' && ev.requiredWeatherId === 'blood_eclipse')
        ) {
          defeatedWorldEventsRef.current.delete(ev.id);
          announcedWorldEventIdsRef.current.delete(ev.id);
        }
      }
    }

    const effectiveWeatherMap: Partial<Record<BiomeId, WeatherDefinition>> = {
      ...biomeWeatherMap,
      [currentBiome.id]: activeWeather,
    };
    if (timeOfDay === 'day') {
      for (const bKey of Object.keys(effectiveWeatherMap) as BiomeId[]) {
        if (effectiveWeatherMap[bKey]?.nightOnly) {
          delete effectiveWeatherMap[bKey];
        }
      }
    }

    setEntities((prev) => {
      let workingEntities = prev;
      let changed = false;
      const isAscended = Boolean(getEffectiveAscensionId(heroRef.current));

      if (activeMapId === 'world') {
        const eventSync = syncWorldEventEntitiesForWeather(
          workingEntities,
          weatherIdMap,
          mapGrid,
          heroRef.current.tier,
          Array.from(defeatedWorldEventsRef.current),
          { isAscended }
        );
        if (
          eventSync.newlySpawnedEvents.length > 0 ||
          eventSync.nextEntities.length !== workingEntities.length
        ) {
          workingEntities = eventSync.nextEntities;
          changed = true;
        }
      }

      const bloodMoonSync = syncBloodMoonNightBossSpawns({
        entities: workingEntities,
        biomeWeatherMap: effectiveWeatherMap,
        currentBiomeId: currentBiome.id,
        mapId: activeMapId,
        mapGrid: activeMapGrid,
        heroTier: heroRef.current.tier,
        heroPos: heroPosRef.current,
        timeOfDay,
        isAscended,
      });

      if (
        bloodMoonSync.newlySpawnedBosses.length > 0 ||
        bloodMoonSync.nextEntities.length !== workingEntities.length
      ) {
        workingEntities = bloodMoonSync.nextEntities;
        changed = true;
      }

      return changed ? workingEntities : prev;
    });
  }, [
    activeMapId,
    activeMapGrid,
    activeWeather,
    biomeWeatherMap,
    currentBiome.id,
    mapGrid,
    screenState,
    timeOfDay,
  ]);

  // Announce newly active World Events and Blood Moon night-boss surges in the live feed
  useEffect(() => {
    if (screenState !== 'playing') return;

    if (activeMapId === 'world') {
      for (const ent of entities) {
        if (ent.defeated || !ent.isWorldEvent || !ent.worldEventId) continue;
        if (announcedWorldEventIdsRef.current.has(ent.worldEventId)) continue;
        const ev = WORLD_EVENTS.find((item) => item.id === ent.worldEventId);
        if (!ev) continue;
        announcedWorldEventIdsRef.current.add(ev.id);
        appendLiveFeed({
          category: 'overworld',
          title: `World Event: ${ev.title}`,
          detail: ev.announcement,
          biomeLabel: BIOMES[ev.biome]?.name,
        });
        setWorldMessage(ev.announcement);
      }
    }

    if (timeOfDay === 'night' && activeWeather.nightOnly) {
      const bmKey = `${activeMapId}:${currentBiome.id}:${activeWeather.id}`;
      const localBloodMoonBosses = entities.filter(
        (e) => e.isBloodMoonBossSpawn && !e.defeated && e.biome === currentBiome.id
      );
      if (localBloodMoonBosses.length > 0 && announcedBloodMoonKeyRef.current !== bmKey) {
        announcedBloodMoonKeyRef.current = bmKey;
        const namesList = localBloodMoonBosses
          .map((b) => b.name.replace(/\s*★$/, ''))
          .join(', ');
        const msg = `${activeWeather.name} rises over ${currentBiome.name}! Unique night bosses surge across the land: ${namesList}.`;
        appendLiveFeed({
          category: 'overworld',
          title: `${activeWeather.name} Surge`,
          detail: msg,
          biomeLabel: currentBiome.name,
        });
        setWorldMessage(msg);
      }
    } else {
      announcedBloodMoonKeyRef.current = '';
    }
  }, [
    entities,
    activeMapId,
    activeWeather,
    currentBiome.id,
    currentBiome.name,
    screenState,
    timeOfDay,
    appendLiveFeed,
    setWorldMessage,
  ]);

  useEffect(() => {
    if (screenState === 'playing') {
      // Compute coordinate-based coastal water proximity (radius 3) & settlement/market proximity
      let minWaterDist = 99;
      for (let dy = -3; dy <= 3; dy++) {
        for (let dx = -3; dx <= 3; dx++) {
          const cell = activeMapGrid[heroPos.y + dy]?.[heroPos.x + dx];
          if (!cell || cell.tile === 'water' || cell.tile === 'port') {
            const dist = Math.hypot(dx, dy);
            if (dist < minWaterDist) minWaterDist = dist;
          }
        }
      }
      const waterProximity =
        minWaterDist <= 1.5 ? 1 : minWaterDist <= 2.5 ? 0.65 : minWaterDist <= 3.6 ? 0.35 : 0;

      let minSettlementDist = 99;
      for (const port of activePorts) {
        const d = Math.hypot(port.x - heroPos.x, port.y - heroPos.y);
        if (d < minSettlementDist) minSettlementDist = d;
      }
      for (const node of activeNodes) {
        if (
          node.kind === 'spell_shop' ||
          node.kind === 'npc' ||
          node.kind === 'shrine' ||
          node.kind === 'obelisk'
        ) {
          const d = Math.hypot(node.x - heroPos.x, node.y - heroPos.y);
          if (d < minSettlementDist) minSettlementDist = d;
        }
      }
      const distFactor =
        minSettlementDist <= 2.5
          ? 1
          : minSettlementDist >= 14
          ? 0
          : (14 - minSettlementDist) / (14 - 2.5);
      const tileBoost =
        heroTerrainCtx.tile === 'port' ||
        heroTerrainCtx.tile === 'forum' ||
        heroTerrainCtx.tile === 'pagoda'
          ? 0.75
          : heroTerrainCtx.tile === 'road' || heroTerrainCtx.tile === 'stepwell'
          ? 0.35
          : 0;
      const settlementProximity = Math.max(distFactor, tileBoost);

      regionalMusic.updateEnvironmentContext({
        biome: currentBiome.id,
        x: heroPos.x,
        y: heroPos.y,
        tile: heroTerrainCtx.tile,
        isCoastal: heroTerrainCtx.isCoastal,
        isMaritime: heroTerrainCtx.isMaritime,
        isHighland: heroTerrainCtx.isHighland,
        isForest: heroTerrainCtx.isForest,
        waterProximity,
        settlementProximity,
        weatherId: activeWeather.id,
        inCombat: Boolean(activeCombatEntity),
      });

      if (activeCombatEntity) {
        regionalMusic.playBattleTheme();
      } else {
        regionalMusic.playRegionalAmbient(currentBiome.id);
      }
    } else {
      regionalMusic.stopAmbient();
    }
  }, [
    activeCombatEntity,
    activeMapGrid,
    activeNodes,
    activePorts,
    activeWeather.id,
    currentBiome.id,
    heroPos.x,
    heroPos.y,
    heroTerrainCtx.isCoastal,
    heroTerrainCtx.isForest,
    heroTerrainCtx.isHighland,
    heroTerrainCtx.isMaritime,
    heroTerrainCtx.tile,
    screenState,
  ]);

  const buildCurrentCloudSettings = useCallback(
    (overrideHero?: HeroBuildState, overrideMuted?: boolean, overrideCollision?: boolean) => {
      const h = overrideHero ?? heroRef.current;
      return collectClientSettings({
        hudScale: h.hudScale ?? 1.0,
        autoEquip: Boolean(h.autoEquip),
        salvageBelowRarity: h.salvageBelowRarity ?? null,
        muted: overrideMuted ?? mutedRef.current,
        showCollisionOverlay: overrideCollision ?? showCollisionOverlayRef.current,
      });
    },
    []
  );

  const scheduleCloudSettingsSync = useCallback(
    (overrideHero?: HeroBuildState, overrideMuted?: boolean, overrideCollision?: boolean) => {
      const user = cloudUserRef.current;
      if (!user) return;
      if (cloudSettingsSyncTimerRef.current !== null) {
        window.clearTimeout(cloudSettingsSyncTimerRef.current);
      }
      const nextSettings = buildCurrentCloudSettings(
        overrideHero,
        overrideMuted,
        overrideCollision
      );
      const slot = activeSaveSlotRef.current;
      cloudSettingsSyncTimerRef.current = window.setTimeout(() => {
        cloudSettingsSyncTimerRef.current = null;
        setCloudSyncStatus('syncing');
        syncSettingsToCloud(user, slot, nextSettings)
          .then(() => {
            setCloudSyncStatus('synced');
            setCloudError(null);
          })
          .catch(() => {
            setCloudSyncStatus('error');
            setCloudError('Cloud settings sync failed.');
          });
      }, 600);
    },
    [buildCurrentCloudSettings]
  );

  const pushRecordToCloud = useCallback(
    (
      record: ReturnType<typeof writeSaveSlotRecord>,
      immediate: boolean,
      overrideHero?: HeroBuildState
    ) => {
      const user = cloudUserRef.current;
      if (!user || !record) return;
      const runUpload = (
        targetRecord: NonNullable<ReturnType<typeof writeSaveSlotRecord>>,
        targetHero?: HeroBuildState
      ) => {
        const activeUser = cloudUserRef.current;
        if (!activeUser) return;
        const settingsSnapshot = buildCurrentCloudSettings(targetHero ?? targetRecord.hero);
        setCloudSyncStatus('syncing');
        saveSlotToCloud(activeUser, targetRecord, settingsSnapshot)
          .then((summary) => {
            setCloudPrimarySummary((prev) => {
              if (
                !prev ||
                prev.slot === summary.slot ||
                targetRecord.slot === activeSaveSlotRef.current
              ) {
                return summary;
              }
              return prev;
            });
            setCloudSyncStatus('synced');
            setCloudError(null);
          })
          .catch(() => {
            setCloudSyncStatus('error');
            setCloudError('Cloud save sync failed.');
          });
      };

      if (immediate) {
        if (cloudSlotSyncTimerRef.current !== null) {
          window.clearTimeout(cloudSlotSyncTimerRef.current);
          cloudSlotSyncTimerRef.current = null;
        }
        latestCloudPushRef.current = null;
        runUpload(record, overrideHero);
        return;
      }

      // Coalesce debounced cloud writes without starving behind 1s buff ticks or walking
      latestCloudPushRef.current = { record, overrideHero };
      if (cloudSlotSyncTimerRef.current === null) {
        cloudSlotSyncTimerRef.current = window.setTimeout(() => {
          cloudSlotSyncTimerRef.current = null;
          const pending = latestCloudPushRef.current;
          latestCloudPushRef.current = null;
          if (pending?.record) {
            runUpload(pending.record, pending.overrideHero);
          }
        }, 4000);
      }
    },
    [buildCurrentCloudSettings]
  );

  useEffect(() => {
    soundFx.setMuted(muted);
    soundFx.refreshSettings();
    regionalMusic.setMuted(muted);
    regionalMusic.refreshAudioSettings();
  }, [muted]);

  const hydrateCloudUser = useCallback(
    async (user: AuthUser) => {
      if (syncedCloudUidRef.current === user.uid || hydratingCloudUidRef.current === user.uid) {
        return;
      }
      hydratingCloudUidRef.current = user.uid;
      setCloudSyncStatus('syncing');
      setCloudError(null);
      try {
        const result = await syncAndHydrateCloudProfile(user, buildCurrentCloudSettings());
        syncedCloudUidRef.current = user.uid;

        if (result.hasCloudSettings) {
          const restored = result.settings;
          setMuted(restored.muted);
          writeStoredAudioBoolean('muted', restored.muted);
          soundFx.setMuted(restored.muted);
          regionalMusic.setMuted(restored.muted);

          setShowCollisionOverlay(restored.showCollisionOverlay);
          writeStoredAudioBoolean('collision', restored.showCollisionOverlay);
        }

        setSaveSlotSummaries(listSaveSlotSummaries());
        setActiveSaveSlot(result.activeSaveSlot);
        setStoredActiveSlot(result.activeSaveSlot);
        setCloudPrimarySummary(result.primarySummary);
        setCloudSyncStatus('synced');

        if (screenStateRef.current === 'title' && result.hasCloudSettings) {
          setHero((prev) => ({
            ...prev,
            hudScale: result.settings.hudScale,
            autoEquip: result.settings.autoEquip,
            salvageBelowRarity: result.settings.salvageBelowRarity,
          }));
        } else if (screenStateRef.current === 'playing') {
          const activeSlotMatch = result.slots.find((s) => s.slot === activeSaveSlotRef.current);
          if (result.loadedFromCloud && activeSlotMatch) {
            setHero((prev) => {
              const base = sanitizeLoadedHero(activeSlotMatch.hero);
              const withInv = result.cloudInventory
                ? applyCloudInventoryToHero(base, result.cloudInventory)
                : base;
              return {
                ...withInv,
                premiumStore: mergePremiumStoreEntitlements(
                  prev.premiumStore,
                  withInv.premiumStore
                ),
                hudScale: result.hasCloudSettings ? result.settings.hudScale : prev.hudScale,
                autoEquip: result.hasCloudSettings ? result.settings.autoEquip : prev.autoEquip,
                salvageBelowRarity: result.hasCloudSettings
                  ? result.settings.salvageBelowRarity
                  : prev.salvageBelowRarity,
              };
            });
          } else if (result.cloudInventory) {
            setHero((prev) => applyCloudInventoryToHero(prev, result.cloudInventory));
          }
        }
      } catch {
        setCloudSyncStatus('error');
        setCloudError('Failed to sync cloud saves from Firestore.');
      } finally {
        if (hydratingCloudUidRef.current === user.uid) {
          hydratingCloudUidRef.current = null;
        }
      }
    },
    [buildCurrentCloudSettings]
  );

  useEffect(() => {
    void hydrateLocalSavesFromNativeStorage().then((restoredCount) => {
      if (restoredCount > 0) {
        setSaveSlotSummaries(listSaveSlotSummaries());
        setActiveSaveSlot(getStoredActiveSlot());
      }
    });
  }, []);

  useEffect(() => {
    const unsubscribe = watchAuthState((user) => {
      setCloudUser(user);
      cloudUserRef.current = user;
      if (!user) {
        syncedCloudUidRef.current = null;
        hydratingCloudUidRef.current = null;
        setCloudSyncStatus('idle');
        setCloudPrimarySummary(null);
        setCloudError(null);
        return;
      }
      void hydrateCloudUser(user);
      void flushPendingLeaderboardScores(user.uid, heroRef.current.name);
    });
    return () => unsubscribe();
  }, [hydrateCloudUser]);

  // Auto-flush queued offline leaderboard scores whenever connectivity returns or app resumes
  useEffect(() => {
    const flushIfSignedIn = () => {
      const uid = cloudUserRef.current?.uid;
      if (!uid) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      void flushPendingLeaderboardScores(uid, heroRef.current.name);
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        flushIfSignedIn();
      }
    };
    window.addEventListener('online', flushIfSignedIn);
    document.addEventListener('visibilitychange', handleVisibility);
    document.addEventListener('resume', flushIfSignedIn);
    return () => {
      window.removeEventListener('online', flushIfSignedIn);
      document.removeEventListener('visibilitychange', handleVisibility);
      document.removeEventListener('resume', flushIfSignedIn);
    };
  }, []);

  const handleSignInWithGoogle = useCallback(async () => {
    setCloudAuthLoading(true);
    setCloudError(null);
    try {
      const signedInUser = await loginWithGoogle();
      if (signedInUser) {
        setCloudUser(signedInUser);
        cloudUserRef.current = signedInUser;
        await hydrateCloudUser(signedInUser);
      }
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        const rawMsg = (err as { message?: string })?.message ?? String(err); setCloudError(`Google sign-in failed (${code || "native"}): ${rawMsg}`);
      }
    } finally {
      setCloudAuthLoading(false);
    }
  }, [hydrateCloudUser]);

  const handleSignOutGoogle = useCallback(async () => {
    if (cloudSlotSyncTimerRef.current !== null) {
      window.clearTimeout(cloudSlotSyncTimerRef.current);
      cloudSlotSyncTimerRef.current = null;
    }
    if (cloudSettingsSyncTimerRef.current !== null) {
      window.clearTimeout(cloudSettingsSyncTimerRef.current);
      cloudSettingsSyncTimerRef.current = null;
    }
    if (cloudInventorySyncTimerRef.current !== null) {
      window.clearTimeout(cloudInventorySyncTimerRef.current);
      cloudInventorySyncTimerRef.current = null;
    }
    try {
      await logoutPlayer();
      syncedCloudUidRef.current = null;
      hydratingCloudUidRef.current = null;
      setCloudUser(null);
      cloudUserRef.current = null;
      setCloudPrimarySummary(null);
      setCloudSyncStatus('idle');
      setCloudError(null);
    } catch {
      setCloudError('Failed to sign out.');
    }
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    writeStoredAudioBoolean('muted', next);
    soundFx.setMuted(next);
    regionalMusic.setMuted(next);
    scheduleCloudSettingsSync(undefined, next, undefined);
  };

  const toggleCollisionOverlay = () => {
    const next = !showCollisionOverlay;
    setShowCollisionOverlay(next);
    writeStoredAudioBoolean('collision', next);
    scheduleCloudSettingsSync(undefined, undefined, next);
  };

  const handleRenameHero = (newName: string) => {
    const check = validateCharacterName(newName);
    if (!check.valid) return;
    setHero((prev) => {
      const next = { ...prev, name: check.normalized };
      scheduleCloudSettingsSync(next);
      return next;
    });
    void renamePlayerOnLeaderboards(cloudUserRef.current?.uid ?? null, check.normalized);
  };

  const handleUpdateHudScale = (scale: number) => {
    setHero((prev) => {
      const next = { ...prev, hudScale: scale };
      scheduleCloudSettingsSync(next);
      return next;
    });
  };

  const handleToggleAutoEquip = () => {
    const enabling = !heroRef.current.autoEquip;
    const previewRes = enabling
      ? applyAutoEquipForHero(
          heroRef.current,
          heroRef.current.lootInventory ?? [],
          heroRef.current.lootInventory ?? []
        )
      : null;
    setHero((prev) => {
      const nextEnabled = !prev.autoEquip;
      if (!nextEnabled) {
        const next = { ...prev, autoEquip: false };
        scheduleCloudSettingsSync(next);
        return next;
      }
      const inv = prev.lootInventory ?? [];
      const res = applyAutoEquipForHero(prev, inv, inv);
      const draft: HeroBuildState = {
        ...prev,
        autoEquip: true,
        equippedSlots: res.nextEquippedSlots,
        classEquipmentLoadouts: res.nextClassEquipmentLoadouts,
      };
      const totals = computeHeroTotalStats(draft, forgeEndgameRef.current);
      const next = {
        ...draft,
        maxHp: totals.maxHp,
        hp: Math.min(totals.maxHp, prev.hp),
      };
      scheduleCloudSettingsSync(next);
      return next;
    });
    if (enabling && previewRes && previewRes.equippedChanges.length > 0) {
      const names = previewRes.equippedChanges.map((c) => `${c.slot}: ${c.itemName}`).join(', ');
      setWorldMessage(`Auto-Equip enabled! Equipped higher-stat gear (${names}).`);
    } else {
      setWorldMessage(
        enabling
          ? 'Auto-Equip enabled! New loot with higher total stats will equip automatically.'
          : 'Auto-Equip disabled.'
      );
    }
  };

  const handleSetSalvageThreshold = (threshold: LootRarity | null) => {
    setHero((prev) => {
      const next = {
        ...prev,
        salvageBelowRarity: threshold,
      };
      scheduleCloudSettingsSync(next);
      return next;
    });
    setWorldMessage(
      threshold
        ? `Auto-Salvage Threshold set: gear below ${threshold} rarity will convert to Gold on pickup (Mythics preserved).`
        : 'Auto-Salvage Threshold turned Off — all looted items will be stored in your vault.'
    );
  };

  const handlePurchaseWorldEventReward = (offerId: string) => {
    const offer = WORLD_EVENT_EXCHANGE_OFFERS.find((o) => o.id === offerId);
    if (!offer) return;
    const currentMarks = heroRef.current.eventCurrency ?? 0;
    const alreadyOwned =
      offer.kind === 'equipment' && Boolean(offer.templateId)
        ? (heroRef.current.lootInventory ?? []).some((item) => item.templateId === offer.templateId)
        : false;
    const purchase = executeInGamePurchase({
      sku: buildShopSku('event_reward', offer.id),
      label: offer.name,
      currency: 'event_marks',
      cost: offer.costMarks,
      currentBalance: currentMarks,
      alreadyOwned,
    });
    if (!purchase.ok) {
      if (purchase.errorCode === 'insufficient_funds') {
        soundFx.playHit();
        setWorldMessage(
          `Insufficient ${WORLD_EVENT_CURRENCY_NAME}: need ${offer.costMarks} (have ${currentMarks}).`
        );
      }
      return;
    }

    if (offer.kind === 'equipment' && offer.templateId) {
      const tpl = getLootTemplate(offer.templateId);
      if (!tpl) return;

      const newInst: LootItemInstance = {
        instanceId: `event-gear-${offer.templateId}-${Date.now()}`,
        templateId: offer.templateId,
        acquiredAtTurnOrTime: Date.now(),
      };
      setHero((prev) => {
        if ((prev.eventCurrency ?? 0) < offer.costMarks) return prev;
        const nextInv = [newInst, ...(prev.lootInventory ?? [])];
        const autoRes = prev.autoEquip
          ? applyAutoEquipForHero(prev, [newInst], nextInv)
          : null;
        const draft: HeroBuildState = {
          ...prev,
          eventCurrency: Math.max(0, (prev.eventCurrency ?? 0) - offer.costMarks),
          lootInventory: nextInv,
          ...(autoRes
            ? {
                equippedSlots: autoRes.nextEquippedSlots,
                classEquipmentLoadouts: autoRes.nextClassEquipmentLoadouts,
              }
            : {}),
        };
        const totals = computeHeroTotalStats(draft, forgeEndgameRef.current);
        return {
          ...draft,
          maxHp: totals.maxHp,
          hp: Math.min(totals.maxHp, prev.hp),
        };
      });
      soundFx.playVictory();
      setWorldMessage(
        `Exchanged ${offer.costMarks} ${WORLD_EVENT_CURRENCY_NAME} for ${tpl.name} (${tpl.rarity})!`
      );
      return;
    }

    if (offer.kind === 'raid_rune') {
      const tierKey = offer.raidTier ?? 10;
      setHero((prev) => {
        if ((prev.eventCurrency ?? 0) < offer.costMarks) return prev;
        return {
          ...prev,
          eventCurrency: Math.max(0, (prev.eventCurrency ?? 0) - offer.costMarks),
          raidRunes: (prev.raidRunes ?? 0) + 1,
          raidConsumables: {
            ...(prev.raidConsumables ?? {}),
            [tierKey]: (prev.raidConsumables?.[tierKey] ?? 0) + 1,
          },
        };
      });
      soundFx.playObelisk();
      setWorldMessage(
        `Exchanged ${offer.costMarks} ${WORLD_EVENT_CURRENCY_NAME} for a Tier ${tierKey} Pantheon Raid Rune!`
      );
      return;
    }

    if (offer.kind === 'boss_rune_bundle') {
      setHero((prev) => {
        if ((prev.eventCurrency ?? 0) < offer.costMarks) return prev;
        return {
          ...prev,
          eventCurrency: Math.max(0, (prev.eventCurrency ?? 0) - offer.costMarks),
          bossRunes: (prev.bossRunes ?? 0) + 3,
          torches: (prev.torches ?? 0) + 2,
          viewDistancePotions: (prev.viewDistancePotions ?? 0) + 2,
        };
      });
      soundFx.playVictory();
      setWorldMessage(
        `Exchanged ${offer.costMarks} ${WORLD_EVENT_CURRENCY_NAME} for World Boss Summon Satchel (+3 Boss Runes, +2 Torches, +2 View Potions)!`
      );
      return;
    }

    setHero((prev) => {
      if ((prev.eventCurrency ?? 0) < offer.costMarks) return prev;
      return {
        ...prev,
        eventCurrency: Math.max(0, (prev.eventCurrency ?? 0) - offer.costMarks),
        potions: prev.potions + 4,
        manaPotions: (prev.manaPotions ?? 2) + 5,
        energyPotions: 0,
        cleansingPotions: (prev.cleansingPotions ?? 0) + 3,
        viewDistancePotions: (prev.viewDistancePotions ?? 0) + 2,
        bossRunes: (prev.bossRunes ?? 0) + 2,
      };
    });
    soundFx.playVictory();
    setWorldMessage(
      `Exchanged ${offer.costMarks} ${WORLD_EVENT_CURRENCY_NAME} for a Celestial Expedition Coffer!`
    );
  };

  const currentPort = useMemo(
    () => (activeTownArea ? undefined : getPortAt(heroPos.x, heroPos.y, activePorts)),
    [activePorts, activeTownArea, heroPos]
  );

  const totalLandCells = useMemo(() => {
    let total = 0;
    const rows = activeMapGrid.length;
    const cols = activeMapGrid[0]?.length ?? 0;
    for (let y = 0; y < rows; y++) {
      const row = activeMapGrid[y];
      if (!row) continue;
      for (let x = 0; x < cols; x++) {
        if (row[x] && row[x].tile !== 'water') total++;
      }
    }
    return Math.max(1, total);
  }, [activeMapGrid]);

  const [exploredPct, setExploredPct] = useState(0);
  const lastExploredScanAtRef = useRef(0);
  const lastExploredGridRef = useRef<typeof activeMapGrid | null>(null);
  const exploredScanTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const computeExplored = () => {
      let seen = 0;
      const rows = activeMapGrid.length;
      const cols = activeMapGrid[0]?.length ?? 0;
      for (let y = 0; y < rows; y++) {
        const mapRow = activeMapGrid[y];
        const fogRow = fogGrid[y];
        if (!mapRow || !fogRow) continue;
        for (let x = 0; x < cols; x++) {
          if (fogRow[x] > 0 && mapRow[x] && mapRow[x].tile !== 'water') seen++;
        }
      }
      lastExploredScanAtRef.current = Date.now();
      lastExploredGridRef.current = activeMapGrid;
      setExploredPct(Math.round((seen / totalLandCells) * 100));
    };

    const gridChanged = lastExploredGridRef.current !== activeMapGrid;
    const elapsed = Date.now() - lastExploredScanAtRef.current;
    if (gridChanged || elapsed >= 2500) {
      if (exploredScanTimerRef.current !== null) {
        window.clearTimeout(exploredScanTimerRef.current);
        exploredScanTimerRef.current = null;
      }
      computeExplored();
      return;
    }

    if (exploredScanTimerRef.current === null) {
      exploredScanTimerRef.current = window.setTimeout(() => {
        exploredScanTimerRef.current = null;
        computeExplored();
      }, Math.max(250, 2500 - elapsed));
    }
  }, [activeMapGrid, fogGrid, totalLandCells]);

  useEffect(() => {
    return () => {
      if (exploredScanTimerRef.current !== null) {
        window.clearTimeout(exploredScanTimerRef.current);
        exploredScanTimerRef.current = null;
      }
    };
  }, []);

  const flushSessionPlaytime = useCallback((baseHero: HeroBuildState): HeroBuildState => {
    if (screenStateRef.current !== 'playing' || !sessionStartMsRef.current) {
      return baseHero;
    }
    const now = Date.now();
    const elapsedSec = Math.max(0, Math.floor((now - sessionStartMsRef.current) / 1000));
    if (elapsedSec <= 0) return baseHero;
    sessionStartMsRef.current = now;
    return {
      ...baseHero,
      playtimeSeconds: (baseHero.playtimeSeconds ?? 0) + elapsedSec,
    };
  }, []);

  // Explicit multi-trigger save serializer (Local Auto-Save 30s; Cloud sync on Battle End, Inventory/Equip, Safe Zone, Port, Manual, Exit)
  const persistGameState = useCallback(
    (
      reason:
        | 'auto'
        | 'combat_start'
        | 'combat_end'
        | 'inventory_change'
        | 'defeat_snapshot'
        | 'port_entry'
        | 'safe_zone'
        | 'manual'
        | 'exit_to_title',
      overrideHero?: HeroBuildState,
      overrideMap?: SavedMapState,
      overrideSlot?: SaveSlotId
    ) => {
      try {
        if (screenStateRef.current !== 'playing' && !overrideHero && !overrideMap) {
          return;
        }
        const targetSlot = overrideSlot ?? activeSaveSlotRef.current;
        const heroWithPlaytime = flushSessionPlaytime(overrideHero ?? heroRef.current);
        if (!overrideHero && heroWithPlaytime.playtimeSeconds !== heroRef.current.playtimeSeconds) {
          setHero((prev) => ({
            ...prev,
            playtimeSeconds: heroWithPlaytime.playtimeSeconds,
          }));
        }
        const liveSnapshot: SavedMapState = overrideMap ?? {
          heroPos: heroPosRef.current,
          fogGrid: fogGridRef.current,
          permanentRevealCenters: permanentRevealCentersRef.current,
          worldRaids: entitiesRef.current.filter(
            (e) => (e.isRaid || e.isBossRuneSpawn) && !e.defeated
          ),
        };
        const currentMapId = activeMapIdRef.current;
        const earthMapToSave: SavedMapState =
          currentMapId === 'world' ? liveSnapshot : inactiveWorldMapRef.current;
        const greeceMapToSave: SavedMapState =
          currentMapId === 'ancient_greece' ? liveSnapshot : inactiveGreeceMapRef.current;

        if (reason === 'defeat_snapshot') {
          localStorage.setItem(
            PRE_DEFEAT_SAVE_KEY,
            JSON.stringify({
              savedAt: Date.now(),
              slot: targetSlot,
              hero: heroWithPlaytime,
              map: earthMapToSave,
              activeMapId: currentMapId,
              greeceMap: greeceMapToSave,
            })
          );
        }
        const savedRec = writeSaveSlotRecord(targetSlot, heroWithPlaytime, earthMapToSave, mapGrid, {
          activeMapId: currentMapId,
          greeceMap: greeceMapToSave,
          activeTownId: activeTownIdRef.current,
          townHeroPos: activeTownIdRef.current ? townHeroPosRef.current : null,
          activeZoneId: activeZoneInstanceRef.current?.zoneId ?? null,
          zoneHeroPos: activeZoneInstanceRef.current ? zoneHeroPosRef.current : null,
          biomeIdOverride:
            getTownAreaById(activeTownIdRef.current)?.town.biomeId ??
            activeZoneInstanceRef.current?.def.biomeId,
        });
        setSaveSlotSummaries(listSaveSlotSummaries());
        // Sync to Firestore strictly at meaningful checkpoints (never on routine 30s/frame ticks)
        const isCloudCheckpoint = reason !== 'auto' && reason !== 'combat_start';
        if (isCloudCheckpoint) {
          pushRecordToCloud(savedRec, reason !== 'inventory_change', heroWithPlaytime);
        }
        if (reason === 'manual') {
          soundFx.playObelisk();
          setWorldMessage(
            cloudUserRef.current
              ? `Game progress saved locally & synced to Cloud Slot ${targetSlot}.`
              : `Game progress saved manually to Slot ${targetSlot}.`
          );
        }
      } catch {
        // Ignore storage quota errors
      }
    },
    [flushSessionPlaytime, mapGrid, pushRecordToCloud, setWorldMessage]
  );

  // Automated Save Trigger #1: 30-second interval auto-save during active playtime
  useEffect(() => {
    if (screenState !== 'playing') return;
    const intervalId = window.setInterval(() => {
      persistGameState('auto');
    }, 30000);
    return () => window.clearInterval(intervalId);
  }, [persistGameState, screenState]);

  const flushCoalescedLocalSave = useCallback(() => {
    if (localAutosaveTimerRef.current !== null) {
      window.clearTimeout(localAutosaveTimerRef.current);
      localAutosaveTimerRef.current = null;
    }
    if (!pendingLocalSaveRef.current) return;
    pendingLocalSaveRef.current = false;
    try {
      const liveHero = heroRef.current;
      const worldRaids = entitiesRef.current.filter(
        (e) => (e.isRaid || e.isBossRuneSpawn) && !e.defeated
      );
      const livePayload: SavedMapState = {
        heroPos: heroPosRef.current,
        fogGrid: fogGridRef.current,
        permanentRevealCenters: permanentRevealCentersRef.current,
        worldRaids,
      };
      const currentMapId = activeMapIdRef.current;
      const earthMapPayload =
        currentMapId === 'world' ? livePayload : inactiveWorldMapRef.current;
      const greeceMapPayload =
        currentMapId === 'ancient_greece' ? livePayload : inactiveGreeceMapRef.current;
      writeSaveSlotRecord(
        activeSaveSlotRef.current,
        liveHero,
        earthMapPayload,
        mapGrid,
        {
          activeMapId: currentMapId,
          greeceMap: greeceMapPayload,
          activeTownId: activeTownIdRef.current,
          townHeroPos: activeTownIdRef.current ? townHeroPosRef.current : null,
          activeZoneId: activeZoneInstanceRef.current?.zoneId ?? null,
          zoneHeroPos: activeZoneInstanceRef.current ? zoneHeroPosRef.current : null,
          biomeIdOverride:
            getTownAreaById(activeTownIdRef.current)?.town.biomeId ??
            activeZoneInstanceRef.current?.def.biomeId,
        }
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [mapGrid]);

  // Cloud Checkpoint #1: Sync progress to Firestore immediately after battles conclude (victory, defeat, or flee)
  useEffect(() => {
    const inCombat = Boolean(activeCombatEntity);
    if (prevInCombatForCloudRef.current && !inCombat && screenState === 'playing') {
      persistGameState('combat_end');
    }
    prevInCombatForCloudRef.current = inCombat;
  }, [activeCombatEntity, persistGameState, screenState]);

  // Cloud Checkpoint #2: Sync progress to Firestore when inventory, equipment, pets, quests, regions, or currencies change
  const inventoryCheckpointSig = useMemo(() => {
    const equippedSig = Object.entries(hero.equippedSlots ?? {})
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([slot, id]) => `${slot}:${id ?? ''}`)
      .join('|');
    const lootList = hero.lootInventory ?? [];
    const lootSig = `${lootList.length}:${lootList[0]?.instanceId ?? ''}:${
      lootList[lootList.length - 1]?.instanceId ?? ''
    }:${lootList.reduce((acc, item) => acc + (item.affixes?.length ?? 0), 0)}`;
    const consumablesSig = `${hero.potions}:${hero.manaPotions ?? 0}:${hero.energyPotions ?? 0}:${
      hero.cleansingPotions ?? 0
    }:${hero.torches ?? 0}:${hero.viewDistancePotions ?? 0}:${hero.bossRunes ?? 0}:${
      hero.raidRunes ?? 0
    }`;
    const petsSig = `${(hero.ownedPetIds ?? []).length}:${hero.equippedPetId ?? ''}`;
    const economySig = `${hero.gold}:${hero.souls ?? 0}:${hero.eventCurrency ?? 0}:${hero.level}:${hero.tier}`;
    const completedZoneQuestsCount = Object.values(hero.zoneQuests ?? {}).filter((q) =>
      Boolean(q?.completed)
    ).length;
    const completedBountiesCount = (hero.bounties ?? []).filter((b) => Boolean(b?.completed)).length;
    const progressionSig = `${completedZoneQuestsCount}:${completedBountiesCount}:${
      (hero.defeatedBossIds ?? []).length
    }:${(hero.unlockedAchievementIds ?? []).length}:${(hero.unlockedShrineIds ?? []).length}:${
      (hero.activatedObeliskIds ?? []).length
    }:${(hero.openedChestIds ?? []).length}:${(hero.purchasedSkillIds ?? []).length}:${
      (hero.unlockedMerchantSkins ?? []).length
    }`;
    return `${activeSaveSlot}#${equippedSig}#${lootSig}#${consumablesSig}#${petsSig}#${economySig}#${progressionSig}`;
  }, [
    activeSaveSlot,
    hero.activatedObeliskIds,
    hero.bossRunes,
    hero.bounties,
    hero.cleansingPotions,
    hero.defeatedBossIds,
    hero.energyPotions,
    hero.equippedPetId,
    hero.equippedSlots,
    hero.eventCurrency,
    hero.gold,
    hero.level,
    hero.lootInventory,
    hero.manaPotions,
    hero.openedChestIds,
    hero.ownedPetIds,
    hero.potions,
    hero.purchasedSkillIds,
    hero.raidRunes,
    hero.souls,
    hero.tier,
    hero.torches,
    hero.unlockedAchievementIds,
    hero.unlockedMerchantSkins,
    hero.unlockedShrineIds,
    hero.viewDistancePotions,
    hero.zodiacAstralLoom,
    hero.zoneQuests,
  ]);

  useEffect(() => {
    if (screenState !== 'playing') {
      lastInventoryCheckpointSigRef.current = '';
      if (cloudInventorySyncTimerRef.current !== null) {
        window.clearTimeout(cloudInventorySyncTimerRef.current);
        cloudInventorySyncTimerRef.current = null;
      }
      return;
    }
    if (!lastInventoryCheckpointSigRef.current) {
      lastInventoryCheckpointSigRef.current = inventoryCheckpointSig;
      return;
    }
    if (lastInventoryCheckpointSigRef.current === inventoryCheckpointSig) return;
    lastInventoryCheckpointSigRef.current = inventoryCheckpointSig;
    if (!cloudUserRef.current || activeCombatEntity) return;
    if (cloudInventorySyncTimerRef.current !== null) {
      window.clearTimeout(cloudInventorySyncTimerRef.current);
    }
    cloudInventorySyncTimerRef.current = window.setTimeout(() => {
      cloudInventorySyncTimerRef.current = null;
      persistGameState('inventory_change');
    }, 1500);
  }, [activeCombatEntity, inventoryCheckpointSig, persistGameState, screenState]);

  // Cloud Checkpoint #3: Trigger checkpoint sync after any shopService merchant/IAP transaction
  useEffect(() => {
    return onShopTransaction(() => {
      if (screenStateRef.current !== 'playing' || !cloudUserRef.current) return;
      if (cloudInventorySyncTimerRef.current !== null) {
        window.clearTimeout(cloudInventorySyncTimerRef.current);
      }
      cloudInventorySyncTimerRef.current = window.setTimeout(() => {
        cloudInventorySyncTimerRef.current = null;
        persistGameState('inventory_change');
      }, 900);
    });
  }, [persistGameState]);

  // Flush any pending local save safely on tab background / close
  useEffect(() => {
    const handleFlush = () => {
      if (pendingLocalSaveRef.current) {
        flushCoalescedLocalSave();
      }
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        handleFlush();
      }
    };
    window.addEventListener('pagehide', handleFlush);
    window.addEventListener('beforeunload', handleFlush);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.removeEventListener('pagehide', handleFlush);
      window.removeEventListener('beforeunload', handleFlush);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      handleFlush();
    };
  }, [flushCoalescedLocalSave]);

  // Coalesced active slot persistence (prevents synchronous full-world JSON.stringify every 1s / step)
  useEffect(() => {
    if (screenState !== 'playing') {
      if (pendingLocalSaveRef.current) {
        flushCoalescedLocalSave();
      }
      return;
    }
    pendingLocalSaveRef.current = true;
    if (localAutosaveTimerRef.current === null) {
      localAutosaveTimerRef.current = window.setTimeout(() => {
        flushCoalescedLocalSave();
      }, 2500);
    }
  }, [
    activeMapId,
    activeSaveSlot,
    activeTownId,
    entities,
    flushCoalescedLocalSave,
    fogGrid,
    hero,
    heroPos,
    mapGrid,
    permanentRevealCenters,
    screenState,
    townHeroPos,
  ]);

  const stepCounterRef = useRef<number>(hero.grind?.totalSteps ?? 0);
  const lastHippocampusEmergeStepRef = useRef<number>(-999);

  // Sync mapExploredPct & passively evaluate Tiered Achievements + Mythic Avatar Unlocks
  const heroProgressKey = `${hero.level}:${hero.tier}:${hero.activatedObeliskIds?.length ?? 0}:${hero.unlockedShrineIds?.length ?? 0}:${hero.defeatedBossIds?.length ?? 0}:${hero.unlockedAchievementIds?.length ?? 0}:${hero.grind?.totalSteps ?? 0}:${hero.grind?.enemiesSlain ?? 0}:${hero.grind?.synergiesDetonated ?? 0}:${hero.grind?.ancestralEchoesTriggered ?? 0}:${hero.grind?.damageDealtTotal ?? 0}:${hero.grind?.shrinesVisited ?? 0}:${hero.grind?.apepSlainCount ?? 0}:${hero.grind?.talosSlainCount ?? 0}:${hero.grind?.goldEarnedTotal ?? 0}:${hero.grind?.mapExploredPct ?? 0}:${exploredPct}`;
  useEffect(() => {
    const snapHero = heroRef.current;
    const baseGrind = snapHero.grind ?? {
      totalSteps: 0,
      enemiesSlain: 0,
      synergiesDetonated: 0,
      ancestralEchoesTriggered: 0,
      damageDealtTotal: 0,
      shrinesVisited: 0,
      apepSlainCount: 0,
      talosSlainCount: 0,
      goldEarnedTotal: 0,
      mapExploredPct: 0,
    };
    const updatedForCheck: HeroBuildState =
      baseGrind.mapExploredPct !== exploredPct
        ? { ...snapHero, grind: { ...baseGrind, mapExploredPct: exploredPct } }
        : snapHero;

    const newlyUnlocked = evaluateAllAchievementUnlocks(updatedForCheck);

    if (newlyUnlocked.length > 0) {
      const totalSoulBonus = newlyUnlocked.reduce((sum, u) => sum + u.rewardSouls, 0);
      setHero((prev) => {
        const prevGrind = prev.grind ?? baseGrind;
        const mergedIds = Array.from(
          new Set([...(prev.unlockedAchievementIds ?? []), ...newlyUnlocked.map((a) => a.id)])
        );
        return {
          ...prev,
          souls: (prev.souls ?? 150) + totalSoulBonus,
          grind:
            prevGrind.mapExploredPct !== exploredPct
              ? { ...prevGrind, mapExploredPct: exploredPct }
              : prevGrind,
          unlockedAchievementIds: mergedIds,
        };
      });
    } else if (baseGrind.mapExploredPct !== exploredPct) {
      setHero((prev) => ({
        ...prev,
        grind: { ...(prev.grind ?? baseGrind), mapExploredPct: exploredPct },
      }));
    }
  }, [exploredPct, heroProgressKey]);

  // Track step count & high-density proximity perimeter monster patrol respawn every 2 steps
  const handlePositionChange = useCallback(
    (nextPos: { x: number; y: number }) => {
      setHeroPos(nextPos);
      const prev = prevPosRef.current;
      if (prev.x !== nextPos.x || prev.y !== nextPos.y) {
        prevPosRef.current = nextPos;
        stepCounterRef.current += 1;
        const nextSteps = stepCounterRef.current;
        const stepTerrainCtx = auditTerrainContext(activeMapGrid, nextPos.x, nextPos.y, nextPos);
        const shouldCheckCoastalBoss =
          activeMapIdRef.current === 'world' &&
          (stepTerrainCtx.isCoastal || stepTerrainCtx.isMaritime) &&
          nextSteps - lastHippocampusEmergeStepRef.current >= 14 &&
          nextSteps % 4 === 0 &&
          Math.random() < 0.42;
        if (mpModeRef.current !== 'guest' && (nextSteps % 2 === 0 || shouldCheckCoastalBoss)) {
          setEntities((ents) => {
            const occupied = new Set<string>([`${nextPos.x},${nextPos.y}`]);
            for (const node of activeNodes) {
              occupied.add(`${node.x},${node.y}`);
            }
            for (const e of ents) {
              if (!e.defeated || e.isBoss) {
                occupied.add(`${e.x},${e.y}`);
              }
            }

            const heroBiome = activeMapGrid[nextPos.y]?.[nextPos.x]?.biome ?? 'uk';
            const heroTierNow = heroRef.current.tier;
            const heroLevelNow = heroRef.current.level;

            let updatedList = ents;
            if (nextSteps % 2 === 0 && heroBiome !== 'iceland') {
              const perimeterTiles = collectWalkablePerimeterTiles(
                activeMapGrid,
                nextPos,
                occupied,
                3,
                9
              ).filter(
                (c) =>
                  !isSafeTownTile(c.x, c.y, activeMapIdRef.current) &&
                  !(activeMapIdRef.current === 'world' && Boolean(getBlockedZoneAt(c.x, c.y))) &&
                  !isCoordInSafeTown(c.x, c.y, activeMapGrid[c.y]?.[c.x]?.biome)
              );
              let localActiveCount = 0;
              for (const e of ents) {
                if (!e.defeated && !e.isBoss && e.biome === heroBiome) {
                  const dist = Math.max(Math.abs(e.x - nextPos.x), Math.abs(e.y - nextPos.y));
                  if (dist <= 9) localActiveCount++;
                }
              }
              const heroBiomeDef = BIOMES[heroBiome];
              const greeceLocTier =
                heroBiome === 'ancient_greece'
                  ? getGreeceIslandAt(nextPos.x, nextPos.y).tier
                  : null;
              const localZoneMinTier = greeceLocTier ?? heroBiomeDef?.minTier ?? 1;
              const localZoneMaxTier = greeceLocTier ?? heroBiomeDef?.maxTier ?? 2;
              const isLowLevelZone = localZoneMinTier <= 1 || localZoneMaxTier <= 2;
              const isMidLevelZone = !isLowLevelZone && localZoneMinTier <= 3 && localZoneMaxTier <= 5;
              const targetLocalActiveCap = isLowLevelZone ? 4 : isMidLevelZone ? 7 : 12;
              let perimeterReinforceQuota = Math.max(0, targetLocalActiveCap - localActiveCount);
              // Anchor perimeter reinforcements in tier-scaled packs (mostly solos/pairs in low-level zones, larger packs in high-tier zones)
              let activePackAnchor: { x: number; y: number; packId?: string; remaining: number } | null = null;

              updatedList = ents.map((e) => {
                if (e.isBoss) return e;

                // Reposition distant out-of-sight biome patrols onto active grid perimeter in cohesive packs
                const distFromHero = Math.max(Math.abs(e.x - nextPos.x), Math.abs(e.y - nextPos.y));
                const canReinforcePerimeter =
                  e.biome === heroBiome &&
                  perimeterReinforceQuota > 0 &&
                  perimeterTiles.length > 0 &&
                  (e.defeated || distFromHero > 16);

                if (canReinforcePerimeter) {
                  let cellPickIdx = -1;
                  if (activePackAnchor && activePackAnchor.remaining > 0) {
                    let bestD2 = Infinity;
                    for (let pi = 0; pi < perimeterTiles.length; pi++) {
                      const pt = perimeterTiles[pi];
                      const d2 =
                        (pt.x - activePackAnchor.x) * (pt.x - activePackAnchor.x) +
                        (pt.y - activePackAnchor.y) * (pt.y - activePackAnchor.y);
                      if (d2 >= 1 && d2 <= 6 && d2 < bestD2) {
                        bestD2 = d2;
                        cellPickIdx = pi;
                      }
                    }
                  }
                  if (cellPickIdx === -1) {
                    cellPickIdx = Math.floor(Math.random() * perimeterTiles.length);
                    const anchorTile = perimeterTiles[cellPickIdx];
                    if (anchorTile) {
                      const spawnAsPack = isLowLevelZone
                        ? Math.random() < 0.25
                        : isMidLevelZone
                          ? Math.random() < 0.5
                          : true;
                      const packExtras = !spawnAsPack
                        ? 0
                        : isLowLevelZone
                          ? 1
                          : isMidLevelZone
                            ? Math.random() < 0.45
                              ? 2
                              : 1
                            : 2 + (Math.random() < 0.4 ? 1 : 0);
                      activePackAnchor = {
                        x: anchorTile.x,
                        y: anchorTile.y,
                        packId: spawnAsPack
                          ? `pack-dyn-${heroBiome}-${nextSteps}-${anchorTile.x}-${anchorTile.y}`
                          : undefined,
                        remaining: packExtras,
                      };
                    }
                  } else if (activePackAnchor) {
                    activePackAnchor.remaining--;
                  }
                  const cellPick = perimeterTiles.splice(cellPickIdx, 1)[0];
                  if (cellPick) {
                    perimeterReinforceQuota--;
                    occupied.add(`${cellPick.x},${cellPick.y}`);
                    const rolled = rollVerifiedMobAtTile(
                      activeMapGrid,
                      cellPick.x,
                      cellPick.y,
                      heroTierNow,
                      nextPos,
                      Math.random,
                      heroLevelNow,
                      timeOfDayRef.current,
                      { campaignComplete: isCampaignCompleted(heroRef.current) }
                    );
                    return {
                      ...e,
                      enemyId: rolled.enemyId,
                      sprite: rolled.sprite,
                      name: rolled.name,
                      biome: rolled.biome,
                      terrainTile: rolled.terrainTile,
                      tier: rolled.tier,
                      level: rolled.level,
                      spawnTime: rolled.spawnTime,
                      packId: activePackAnchor?.packId,
                      x: cellPick.x,
                      y: cellPick.y,
                      defeated: false,
                      ...createOrganicMobMeta(activeMapGrid, cellPick.x, cellPick.y),
                    };
                  }
                }

                if (!e.defeated) return e;
                if (e.id.startsWith('night-') && timeOfDayRef.current === 'day') return e;
                const spot = pickRandomFreeTile(activeWalkablePools[e.biome] ?? [], occupied);
                if (!spot) return e;
                occupied.add(`${spot.x},${spot.y}`);
                const rolled = rollVerifiedMobAtTile(
                  activeMapGrid,
                  spot.x,
                  spot.y,
                  heroTierNow,
                  nextPos,
                  Math.random,
                  heroLevelNow,
                  timeOfDayRef.current,
                  { campaignComplete: isCampaignCompleted(heroRef.current) }
                );
                return {
                  ...e,
                  enemyId: rolled.enemyId,
                  sprite: rolled.sprite,
                  name: rolled.name,
                  biome: rolled.biome,
                  terrainTile: rolled.terrainTile,
                  tier: rolled.tier,
                  level: rolled.level,
                  spawnTime: rolled.spawnTime,
                  x: spot.x,
                  y: spot.y,
                  packId: undefined,
                  defeated: false,
                  ...createOrganicMobMeta(activeMapGrid, spot.x, spot.y),
                };
              });
            }

            return updatedList;
          });
        }

        if (shouldCheckCoastalBoss) {
          const currentEnts = entitiesRef.current;
          const heroBiome = activeMapGrid[nextPos.y]?.[nextPos.x]?.biome ?? 'uk';
          const hasLiveHippocampusInBiome = currentEnts.some(
            (e) => e.enemyId === 'hippocampus_boss' && e.biome === heroBiome && !e.defeated
          );
          if (!hasLiveHippocampusInBiome) {
            const occupiedNow = new Set<string>([`${nextPos.x},${nextPos.y}`]);
            for (const node of activeNodes) occupiedNow.add(`${node.x},${node.y}`);
            for (const e of currentEnts) {
              if (!e.defeated || e.isBoss) occupiedNow.add(`${e.x},${e.y}`);
            }
            const emergedBoss = rollCoastalHippocampusSpawn(
              activeMapGrid,
              heroRef.current.tier,
              Math.random,
              {
                targetBiome: heroBiome,
                occupied: occupiedNow,
                heroPos: nextPos,
                minHeroDist: 3,
                maxHeroDist: 8,
                emergedAtMs: Date.now(),
                isAscended: Boolean(getEffectiveAscensionId(heroRef.current)),
              }
            );
            if (emergedBoss) {
              lastHippocampusEmergeStepRef.current = nextSteps;
              setEntities((prevEnts) => [
                ...prevEnts.filter(
                  (e) => !(e.enemyId === 'hippocampus_boss' && e.biome === heroBiome && e.defeated)
                ),
                emergedBoss,
              ]);
              soundFx.playObelisk();
              setWorldMessage(
                `Crashing waves surge along the ${BIOMES[heroBiome].countryLabel} coast — Hippocampus (T${emergedBoss.tier} · Lv.${emergedBoss.level}) emerges!`
              );
            }
          }
        }
        setHero((h) => ({
          ...h,
          grind: { ...h.grind, totalSteps: h.grind.totalSteps + 1 },
        }));

        // Dynamic Exploration: Zero-menu landmark micro-interactions, hazard escape progress & unavoidable step events
        const steppedCell = activeMapGrid[nextPos.y]?.[nextPos.x];
        const inSafeZoneNow =
          Boolean(activeTownIdRef.current) ||
          isSafeTownTile(nextPos.x, nextPos.y, activeMapIdRef.current) ||
          (steppedCell ? isCoordInSafeTown(nextPos.x, nextPos.y, steppedCell.biome) : false);

        if (steppedCell && !inSafeZoneNow && mpModeRef.current !== 'guest') {
          const lm = getClusteredLandmarkAt(steppedCell, activeMapGrid);
          if (lm && lm.interactive) {
            const cdUntil = landmarkCooldownsRef.current[lm.tileKey] ?? 0;
            if (Date.now() >= cdUntil) {
              handleMicroLandmarkInteractRef.current?.(lm);
            }
          }
        }

        // Advance escape step counter if currently traveling through an active dynamic hazard
        const curHazard = activeWorldHazardRef.current;
        if (curHazard && Date.now() < curHazard.expiresAtMs && !activeTownIdRef.current) {
          const nextEsc = curHazard.escapeStepsTaken + 1;
          if (nextEsc >= curHazard.escapeStepsRequired) {
            setActiveWorldHazard(null);
            showMicroToast({
              tileKey: `hazard-clear-${Date.now()}`,
              title: `${curHazard.name} Cleared`,
              detail: 'You pushed clear of the hazard zone — sightlines & stride restored.',
              accentHex: '#34D399',
              category: 'lore_discovery',
              cooldownSec: 0,
            });
          } else {
            setActiveWorldHazard((prevHaz) =>
              prevHaz && prevHaz.id === curHazard.id
                ? { ...prevHaz, escapeStepsTaken: nextEsc }
                : prevHaz
            );
          }
        }

        // Evaluate unavoidable dynamic random events on overworld travel (guarded by anti-spam cooldowns & safe zones)
        const nowMs = Date.now();
        const hasNearbyChampion = entitiesRef.current.some(
          (e) =>
            !e.defeated &&
            e.isRoamingChampion &&
            Math.hypot(e.x - nextPos.x, e.y - nextPos.y) <= 14
        );
        const eventRoll = evaluateStepDynamicEvent({
          director: dynamicEventDirectorRef.current,
          mapGrid: activeMapGrid,
          heroPos: nextPos,
          heroDir: heroDirRef.current,
          heroTier: heroRef.current.tier,
          heroLevel: heroRef.current.level,
          heroGold: heroRef.current.gold,
          timeOfDay: timeOfDayRef.current,
          totalSteps: nextSteps,
          nowMs,
          hasActiveHazard: Boolean(curHazard && nowMs < curHazard.expiresAtMs),
          hasActiveLiveEvent: Boolean(activeLiveEventRef.current),
          hasNearbyChampion,
          isSafeZone: inSafeZoneNow,
          isTownMap: Boolean(activeTownIdRef.current),
          isModalOrCombatOpen:
            isOverworldModalOpenRef.current || Boolean(activeCombatEntityRef.current),
          isMultiplayerGuest: mpModeRef.current === 'guest',
        });

        if (eventRoll) {
          if (eventRoll.kind === 'live_spawn_event') {
            activeLiveEventRef.current = eventRoll.liveEvent;
            setActiveLiveEvent(eventRoll.liveEvent);
            setEntities((prev) => [
              ...prev.filter((e) => !e.id.startsWith('live-ev-') || !e.defeated),
              ...eventRoll.spawnedEntities,
            ]);
            showEventBanner(eventRoll.banner);
            if (eventRoll.liveEvent.kind === 'cursed_shrine') {
              soundFx.playObelisk();
            } else {
              soundFx.playEncounter();
            }
          } else if (eventRoll.kind === 'hazard') {
            activeWorldHazardRef.current = eventRoll.hazard;
            setActiveWorldHazard(eventRoll.hazard);
            showEventBanner(eventRoll.banner);
            soundFx.playObelisk();
          }
        }
      }
    },
    [activeMapGrid, activeNodes, activeWalkablePools, showEventBanner, showMicroToast]
  );

  // PoE2-Style Themed Zone Entry & Transition Handler (clears active AI, hazards & inputs cleanly)
  const enterThemedZone = useCallback(
    (
      zoneId: string,
      opts?: {
        entryFromId?: string | null;
        forceFresh?: boolean;
        customPos?: { x: number; y: number } | null;
        silent?: boolean;
      }
    ) => {
      const def = CAMPAIGN_ZONES_BY_ID[zoneId] ?? CAMPAIGN_ZONES_BY_ID[DEFAULT_STARTING_ZONE_ID];
      dispatchInputFlush();
      overworldMonsterAiMapRef.current.clear();
      activeLiveEventRef.current = null;
      setActiveLiveEvent(null);
      activeWorldHazardRef.current = null;
      setActiveWorldHazard(null);
      setEventBanner(null);
      setEntities((prev) => prev.filter((e) => !e.id.startsWith('live-ev-')));

      setActiveTownId(null);
      setActiveTownInnModal(null);
      setActiveTownProvisionerModal(null);
      setShowTownWaystoneModal(false);
      setActiveSummoningPadZoneId(null);
      setShowZoneWaypointsModal(false);
      setShowDeathsBastionModal(false);
      setShowAquariusSpireModal(false);
      setActiveShopBiome(null);
      setActivePortModal(null);
      setPlayerScreenOpen(false);
      setCameraPan({ x: 0, y: 0 });

      const campaignCompleteNow = isCampaignCompleted(heroRef.current);
      const isAscendedZone = Boolean(getEffectiveAscensionId(heroRef.current));
      const clampedHeroTierNow = Math.max(1, Math.min(10, Math.round(heroRef.current.tier)));
      const rawCached = !opts?.forceFresh ? zoneSessionCacheRef.current.get(def.id) : undefined;
      const cached =
        rawCached &&
        Boolean(rawCached.scaledCampaignComplete) === campaignCompleteNow &&
        (!campaignCompleteNow || rawCached.scaledForHeroTier === clampedHeroTierNow)
          ? rawCached
          : undefined;
      let nextInst: GeneratedThemedZone;
      let targetPos: { x: number; y: number };

      if (cached) {
        const matchExit =
          (opts?.entryFromId && def.exits.find((ex) => ex.targetId === opts.entryFromId)) ||
          def.exits.find((ex) => ex.slot === 'S') ||
          def.exits[0];
        const gatePos = matchExit ? cached.slotPos[matchExit.slot] : cached.spawnPos;
        const inward =
          matchExit?.slot === 'S'
            ? { dx: 0, dy: -1 }
            : matchExit?.slot === 'N'
              ? { dx: 0, dy: 1 }
              : matchExit?.slot === 'E'
                ? { dx: -2, dy: 0 }
                : matchExit?.slot === 'W'
                  ? { dx: 2, dy: 0 }
                  : { dx: 0, dy: 0 };
        const candidatePos =
          opts?.customPos && cached.mapGrid[opts.customPos.y]?.[opts.customPos.x]?.walkable
            ? { ...opts.customPos }
            : {
                x: Math.max(2, Math.min(cached.mapGrid[0].length - 3, gatePos.x + inward.dx)),
                y: Math.max(2, Math.min(cached.mapGrid.length - 3, gatePos.y + inward.dy)),
              };
        targetPos = cached.mapGrid[candidatePos.y]?.[candidatePos.x]?.walkable
          ? candidatePos
          : { ...cached.spawnPos };
        nextInst = reconcileZoneSummoningPad(
          {
            ...cached,
            entities: cached.entities.filter((e) => !e.id.startsWith('live-ev-')),
            fogGrid: revealThemedZoneFog(cached.fogGrid, targetPos.x, targetPos.y, 7),
          },
          heroRef.current.summoningPads,
          heroRef.current.activeRaids
        );
      } else {
        const generated = generateThemedZone(def, {
          heroLevel: heroRef.current.level,
          heroTier: heroRef.current.tier,
          timeOfDay: timeOfDayRef.current,
          entryFromId: opts?.entryFromId,
          seedOverride: opts?.forceFresh ? Math.floor(Math.random() * 1_000_000) + 1 : undefined,
          summoningPads: heroRef.current.summoningPads,
          activeRaids: heroRef.current.activeRaids,
          campaignComplete: campaignCompleteNow,
          isAscended: isAscendedZone,
        });
        targetPos =
          opts?.customPos && generated.mapGrid[opts.customPos.y]?.[opts.customPos.x]?.walkable
            ? { ...opts.customPos }
            : { ...generated.spawnPos };
        nextInst = {
          ...generated,
          fogGrid: revealThemedZoneFog(generated.fogGrid, targetPos.x, targetPos.y, 7),
        };
      }

      zoneSessionCacheRef.current.set(def.id, nextInst);
      activeZoneInstanceRef.current = nextInst;
      setActiveZoneInstance(nextInst);
      zoneHeroPosRef.current = targetPos;
      setZoneHeroPos(targetPos);
      overworldHeroFloatRef.current = { x: targetPos.x + 0.5, y: targetPos.y + 0.5 };
      setHeroDir('up');
      setPostCombatGraceUntilMs(Date.now() + 2400);

      setHero((prev) => {
        const discovered = new Set([DEFAULT_STARTING_ZONE_ID, ...(prev.discoveredZoneIds ?? [])]);
        if (discovered.has(def.id)) return prev;
        discovered.add(def.id);
        return { ...prev, discoveredZoneIds: Array.from(discovered) };
      });

      if (!opts?.silent) {
        soundFx.playObelisk();
        const postCampaignTier = Math.min(12, Math.max(2, clampedHeroTierNow + 1));
        triggerFocusTransition({
          title: def.name,
          subtitle: `${def.actTitle} · ${
            campaignCompleteNow
              ? `Scaled Tier ${postCampaignTier}`
              : `Tier ${def.minTier}${def.maxTier > def.minTier ? `–${def.maxTier}` : ''}`
          }`,
          tone: 'zone',
          accentHex: def.accentHex,
        });
      }
    },
    [triggerFocusTransition]
  );

  // Step handler inside PoE2 themed zones (fog-of-war reveal + balanced dynamic events)
  const handleZoneHeroPosChange = useCallback(
    (nextPos: { x: number; y: number }) => {
      const curZone = activeZoneInstanceRef.current;
      if (!curZone) return;
      zoneHeroPosRef.current = nextPos;
      setZoneHeroPos(nextPos);

      const updatedFog = revealThemedZoneFog(curZone.fogGrid, nextPos.x, nextPos.y, 7);
      let updatedZone: GeneratedThemedZone = { ...curZone, fogGrid: updatedFog };

      const nextSteps = stepCounterRef.current + 1;
      stepCounterRef.current = nextSteps;
      if (nextSteps % 5 === 0) {
        setHero((prev) => ({
          ...prev,
          grind: { ...prev.grind, totalSteps: Math.max(prev.grind.totalSteps, nextSteps) },
        }));
      }

      if (
        !curZone.def.isPeaceful &&
        mpModeRef.current !== 'guest' &&
        !isOverworldModalOpenRef.current &&
        !activeCombatEntityRef.current
      ) {
        const nowMs = Date.now();
        const curHazard = activeWorldHazardRef.current;
        const hasNearbyChampion = updatedZone.entities.some(
          (e) =>
            !e.defeated &&
            e.isRoamingChampion &&
            Math.hypot(e.x - nextPos.x, e.y - nextPos.y) <= 12
        );
        const eventRoll = evaluateStepDynamicEvent({
          director: dynamicEventDirectorRef.current,
          mapGrid: updatedZone.mapGrid,
          heroPos: nextPos,
          heroDir: heroDirRef.current,
          heroTier: heroRef.current.tier,
          heroLevel: heroRef.current.level,
          heroGold: heroRef.current.gold,
          timeOfDay: timeOfDayRef.current,
          totalSteps: nextSteps,
          nowMs,
          hasActiveHazard: Boolean(curHazard && nowMs < curHazard.expiresAtMs),
          hasActiveLiveEvent: Boolean(activeLiveEventRef.current),
          hasNearbyChampion,
          isSafeZone: Boolean(curZone.def.isPeaceful),
          isTownMap: false,
          isModalOrCombatOpen: false,
          isMultiplayerGuest: false,
        });

        if (eventRoll) {
          if (eventRoll.kind === 'live_spawn_event') {
            activeLiveEventRef.current = eventRoll.liveEvent;
            setActiveLiveEvent(eventRoll.liveEvent);
            updatedZone = {
              ...updatedZone,
              entities: [
                ...updatedZone.entities.filter((e) => !e.id.startsWith('live-ev-') || !e.defeated),
                ...eventRoll.spawnedEntities,
              ],
            };
            showEventBanner(eventRoll.banner);
            if (eventRoll.liveEvent.kind === 'cursed_shrine') {
              soundFx.playObelisk();
            } else {
              soundFx.playEncounter();
            }
          } else if (eventRoll.kind === 'hazard') {
            activeWorldHazardRef.current = eventRoll.hazard;
            setActiveWorldHazard(eventRoll.hazard);
            showEventBanner(eventRoll.banner);
            soundFx.playObelisk();
          }
        }
      }

      activeZoneInstanceRef.current = updatedZone;
      zoneSessionCacheRef.current.set(curZone.zoneId, updatedZone);
      setActiveZoneInstance(updatedZone);
    },
    [showEventBanner]
  );

  const viewDistanceMultiplier = useMemo(
    () => computeHeroViewDistanceBreakdown(hero).multiplier,
    [
      hero.equippedSlots,
      hero.lootInventory,
      hero.torchBuffRemainingSec,
      hero.viewDistanceBuffRemainingSec,
      hero.activeShrineBuffs,
    ]
  );

  // Recompute Fog-of-War around hero (scaled by View Distance gear, road sightlines & dynamic hazards) & activated obelisks
  const updateVisibility = useCallback(
    (
      px: number,
      py: number,
      archetype: ArchetypeId,
      obeliskCenters: { x: number; y: number; r: number }[],
      viewMult = 1,
      sightlineDelta = 0
    ) => {
      const baseVision = archetype === 'rogue' || archetype === 'warden' ? 8 : 7;
      const visionRadius = Math.max(4.6, baseVision * viewMult + sightlineDelta);
      const visionCeil = Math.ceil(visionRadius + 0.35);
      const visionR2 = (visionRadius + 0.35) * (visionRadius + 0.35);
      setFogGrid((prev) =>
        prev.map((row, y) => {
          const dy = y - py;
          const inHeroBand = Math.abs(dy) <= visionCeil;
          const rowHasActive2 = row.indexOf(2) !== -1;
          const obelisksInRow = obeliskCenters.filter((c) => Math.abs(y - c.y) <= c.r);
          if (!inHeroBand && !rowHasActive2 && obelisksInRow.length === 0) {
            return row;
          }
          let changed = false;
          const nextRow = row.map((cell, x) => {
            let nextVal: number;
            const dx = x - px;
            if (inHeroBand && dx * dx + dy * dy <= visionR2) {
              nextVal = 2;
            } else if (
              obelisksInRow.some(
                (c) => (x - c.x) * (x - c.x) + (y - c.y) * (y - c.y) <= c.r * c.r
              )
            ) {
              nextVal = cell === 2 ? 1 : Math.max(cell, 1);
            } else {
              nextVal = cell > 0 ? 1 : 0;
            }
            if (nextVal !== cell) changed = true;
            return nextVal;
          });
          return changed ? nextRow : row;
        })
      );
    },
    []
  );

  const currentTerrainProfile = useMemo(
    () =>
      getTerrainTravelProfile(
        activeMapGrid[heroPos.y]?.[heroPos.x],
        activeWorldHazard
      ),
    [activeMapGrid, heroPos.x, heroPos.y, activeWorldHazard]
  );

  useEffect(() => {
    updateVisibility(
      heroPos.x,
      heroPos.y,
      hero.archetype,
      permanentRevealCenters,
      viewDistanceMultiplier,
      currentTerrainProfile.sightlineBonusTiles
    );
  }, [
    activeMapId,
    heroPos,
    hero.archetype,
    permanentRevealCenters,
    updateVisibility,
    viewDistanceMultiplier,
    currentTerrainProfile.sightlineBonusTiles,
  ]);

  const openPlayerScreenAt = (tab: PlayerMenuTab) => {
    setEncyclopaediaFocus(null);
    setBountiesSubTabFocus(null);
    setPlayerMenuTab(tab);
    setPlayerScreenOpen(true);
    setActivePortModal(null);
    setActiveShopBiome(null);
    if (tab === 'status' && !heroRef.current.taweretTutorial?.openedStatusPage) {
      setHero((prev) => ({
        ...prev,
        taweretTutorial: { ...(prev.taweretTutorial ?? {}), openedStatusPage: true },
      }));
    } else if (
      (tab === 'equipment' || tab === 'skills' || tab === 'loadout') &&
      !heroRef.current.taweretTutorial?.inspectedGearOrSkills
    ) {
      setHero((prev) => ({
        ...prev,
        taweretTutorial: { ...(prev.taweretTutorial ?? {}), inspectedGearOrSkills: true },
      }));
    } else if (tab === 'encyclopaedia' && !heroRef.current.taweretTutorial?.openedEncyclopaedia) {
      setHero((prev) => {
        const tut = prev.taweretTutorial ?? {};
        const shouldReward = !tut.almanacRewardClaimed;
        return {
          ...prev,
          gold: shouldReward ? prev.gold + TAWERET_ALMANAC_REWARD.gold : prev.gold,
          eventCurrency: shouldReward
            ? (prev.eventCurrency ?? 0) + TAWERET_ALMANAC_REWARD.aetherMarks
            : prev.eventCurrency,
          taweretTutorial: {
            ...tut,
            openedEncyclopaedia: true,
            almanacRewardClaimed: true,
          },
        };
      });
    }
  };

  const openWorldEventsPanel = () => {
    setEncyclopaediaFocus(null);
    setBountiesSubTabFocus({ subTab: 'events', key: Date.now() });
    setPlayerMenuTab('bounties');
    setPlayerScreenOpen(true);
    setActivePortModal(null);
    setActiveShopBiome(null);
  };

  const handleOpenEncyclopaedia = useCallback(
    (focus: Omit<EncyclopaediaFocusTarget, 'requestKey'>) => {
      setEncyclopaediaFocus({
        ...focus,
        requestKey: Date.now(),
      });
      if (focus.returnTo?.shopBiome) {
        setActiveShopBiome(null);
      }
      setActivePortModal(null);
      setPlayerMenuTab('encyclopaedia');
      setPlayerScreenOpen(true);
      if (
        !heroRef.current.taweretTutorial?.openedEncyclopaedia ||
        !heroRef.current.taweretTutorial?.almanacRewardClaimed
      ) {
        const grantReward = !heroRef.current.taweretTutorial?.almanacRewardClaimed;
        setHero((prev) => {
          const tut = prev.taweretTutorial ?? {};
          const shouldReward = !tut.almanacRewardClaimed;
          return {
            ...prev,
            gold: shouldReward ? prev.gold + TAWERET_ALMANAC_REWARD.gold : prev.gold,
            eventCurrency: shouldReward
              ? (prev.eventCurrency ?? 0) + TAWERET_ALMANAC_REWARD.aetherMarks
              : prev.eventCurrency,
            taweretTutorial: {
              ...tut,
              openedEncyclopaedia: true,
              almanacRewardClaimed: true,
            },
          };
        });
        if (grantReward) {
          soundFx.playUiConfirm();
          setWorldMessage(
            `Encyclopedia Almanac unlocked! Claimed ${TAWERET_ALMANAC_REWARD.label}.`
          );
        }
      }
    },
    []
  );

  const handleInspectSkillInEncyclopaedia = useCallback(
    (skillId: string, returnTo: EncyclopaediaReturnContext) => {
      handleOpenEncyclopaedia({
        tab: 'skills',
        skillId,
        returnTo,
      });
    },
    [handleOpenEncyclopaedia]
  );

  const handleReturnFromEncyclopaedia = useCallback((returnTo: EncyclopaediaReturnContext) => {
    setEncyclopaediaFocus(null);
    if (returnTo.closeToOverlay) {
      setPlayerScreenOpen(false);
      return;
    }
    if (returnTo.shopBiome) {
      setPlayerScreenOpen(false);
      setActiveShopBiome(returnTo.shopBiome);
      return;
    }
    if (returnTo.playerTab) {
      setPlayerMenuTab(returnTo.playerTab);
      setPlayerScreenOpen(true);
    }
  }, []);

  const handleActivateObelisk = (obeliskId: string, x: number, y: number, label: string) => {
    const alreadyActivated = heroRef.current.activatedObeliskIds.includes(obeliskId);
    if (alreadyActivated) {
      soundFx.playObelisk();
      setWorldMessage(`${label} is already awakened — regional Fog-of-War remains lifted and its blessing endures.`);
      return;
    }
    const obBiome = activeMapGrid[y]?.[x]?.biome ?? currentBiome.id;
    const loreObelisk = getLoreObeliskByNodeId(obeliskId);
    const isNewLore = Boolean(
      loreObelisk && !(heroRef.current.discoveredLoreObeliskIds ?? []).includes(loreObelisk.nodeId)
    );
    const zqPreview = advanceZoneQuestsOnEvent(heroRef.current, {
      kind: 'obelisk',
      biome: obBiome,
      nodeId: obeliskId,
    });
    setHero((prev) => {
      const prevDiscovered = prev.discoveredLoreObeliskIds ?? [];
      const nextDiscovered =
        loreObelisk && !prevDiscovered.includes(loreObelisk.nodeId)
          ? [...prevDiscovered, loreObelisk.nodeId]
          : prevDiscovered;
      const withObelisk: HeroBuildState = {
        ...prev,
        activatedObeliskIds: prev.activatedObeliskIds.includes(obeliskId)
          ? prev.activatedObeliskIds
          : [...prev.activatedObeliskIds, obeliskId],
        discoveredLoreObeliskIds: nextDiscovered,
      };
      const progressed = advanceZoneQuestsOnEvent(withObelisk, {
        kind: 'obelisk',
        biome: obBiome,
        nodeId: obeliskId,
      }).hero;
      const totals = computeHeroTotalStats(progressed, forgeEndgameRef.current);
      return {
        ...progressed,
        maxHp: totals.maxHp,
        hp: Math.min(totals.maxHp, progressed.hp + Math.max(0, totals.maxHp - prev.maxHp)),
      };
    });
    if (isNewLore) {
      soundFx.playObeliskDiscover();
    } else {
      soundFx.playObelisk();
    }
    setPermanentRevealCenters((prev) =>
      prev.some((c) => c.x === x && c.y === y) ? prev : [...prev, { x, y, r: 48 }]
    );
    setWorldMessage(
      isNewLore && loreObelisk
        ? `Lore Obelisk Discovered: ${loreObelisk.name}! Unlocked Encyclopaedia entry & ${loreObelisk.bonusLabel}.`
        : `Monument awakened: ${label}. Regional Fog-of-War lifted!`
    );
    if (isNewLore && loreObelisk) {
      appendLiveFeed({
        category: 'gathering',
        title: `Encyclopaedia Unlocked: ${loreObelisk.name}`,
        detail: `${loreObelisk.era} · Permanent Passive Granted: ${loreObelisk.bonusLabel}`,
        biomeLabel: BIOMES[obBiome]?.name,
      });
    }
    for (const notice of zqPreview.notices) {
      appendLiveFeed({
        category: notice.category,
        title: notice.title,
        detail: notice.detail,
        biomeLabel: BIOMES[obBiome]?.name,
      });
      setWorldMessage(`${notice.title} — ${notice.detail}`);
    }
  };

  const handleOpenTaweretQuest = useCallback(() => {
    setIsQuestLogOpen(false);
    setShowTaweretModal(true);
    setWorldMessage('Consulted Taweret, Hippo Goddess of Rebirth.');
  }, []);

  const handleOpenHorsemanQuest = useCallback(() => {
    const activeMq = getActiveHorsemanQuest(heroRef.current);
    setHero((prev) => {
      const existing = prev.spokenHorsemanQuestIds ?? [];
      if (existing.includes(activeMq.id)) return prev;
      const nextHero: HeroBuildState = {
        ...prev,
        spokenHorsemanQuestIds: [...existing, activeMq.id],
      };
      heroRef.current = nextHero;
      persistGameState('safe_zone', nextHero);
      return nextHero;
    });
    setIsQuestLogOpen(false);
    setShowHorsemanModal(true);
    setWorldMessage(`Spoke with the 4th Horseman (Death) — ${activeMq.title}.`);
  }, []);

  const handleCompleteOnboarding = useCallback(() => {
    setHero((prev) => {
      if (prev.unlockedShrineIds?.includes('taweret-onboarding')) return prev;
      soundFx.playVictory();
      return {
        ...prev,
        souls: (prev.souls ?? 150) + 150,
        unlockedShrineIds: [...(prev.unlockedShrineIds ?? []), 'taweret-onboarding'],
        taweretTutorial: {
          ...(prev.taweretTutorial ?? {}),
          completed: true,
        },
      };
    });
    setWorldMessage('Taweret’s Rite of Rebirth completed (+150 Souls)!');
  }, []);

  const handleMarkTaweretTutorialComplete = useCallback(() => {
    setHero((prev) => {
      const tut = prev.taweretTutorial ?? {};
      const shouldReward = !tut.almanacRewardClaimed;
      const alreadyClaimedSouls = prev.unlockedShrineIds?.includes('taweret-onboarding');
      return {
        ...prev,
        gold: shouldReward ? prev.gold + TAWERET_ALMANAC_REWARD.gold : prev.gold,
        eventCurrency: shouldReward
          ? (prev.eventCurrency ?? 0) + TAWERET_ALMANAC_REWARD.aetherMarks
          : prev.eventCurrency,
        souls: alreadyClaimedSouls ? prev.souls : (prev.souls ?? 150) + 150,
        unlockedShrineIds: alreadyClaimedSouls
          ? prev.unlockedShrineIds
          : [...(prev.unlockedShrineIds ?? []), 'taweret-onboarding'],
        taweretTutorial: {
          ...tut,
          openedStatusPage: true,
          inspectedGearOrSkills: true,
          drillBasicAttack: true,
          drillClassSkillOrStatus: true,
          drillCompanionOrFinisher: true,
          drillCompleted: true,
          inspectedStrongholdWings: true,
          openedEncyclopaedia: true,
          openedRealmPortal: true,
          almanacRewardClaimed: true,
          completed: true,
        },
      };
    });
    soundFx.playVictory();
    setShowTaweretModal(false);
    setWorldMessage('Taweret’s 3-Phase Tutorial completed! Press H or F1 anytime for the Encyclopedia.');
  }, []);

  const handleUseShrine = (shrineId: string, label: string) => {
    if (shrineId.startsWith('gauntlet-shrine-')) {
      const gRun = gauntletActiveRunRef.current;
      const gFloor = activeGauntletFloorRef.current;
      if (!gRun || !gFloor) return;
      const used = gRun.usedAlcoveIds ?? [];
      if (used.includes(shrineId)) {
        soundFx.playLockedLatch();
        setWorldMessage('Starlight Restoration Shrine has already been drained on this floor.');
        return;
      }
      const h = heroRef.current;
      const maxRes = getHeroMaxResource(h, forgeEndgameRef.current);
      const curCarry = gRun.carryover ?? {
        hp: h.hp,
        resource: h.resource ?? maxRes,
        ward: 0,
        statuses: [],
        statMods: [],
      };
      const nextHp = Math.min(h.maxHp, Math.max(1, curCarry.hp + Math.round(h.maxHp * 0.35)));
      const nextRes = Math.min(maxRes, curCarry.resource + Math.round(maxRes * 0.35));
      const estWard = Math.max(40, Math.round(h.maxHp * 0.25));
      const nextRun: GauntletRunState = {
        ...gRun,
        usedAlcoveIds: [...used, shrineId],
        carryover: {
          ...curCarry,
          hp: nextHp,
          resource: nextRes,
          ward: Math.round(curCarry.ward + estWard),
          statuses: [],
          statMods: curCarry.statMods.filter((m) => m.direction === 'up'),
        },
      };
      gauntletActiveRunRef.current = nextRun;
      setGauntletActiveRun(nextRun);
      setHero((prev) => ({
        ...prev,
        hp: nextHp,
        resource: nextRes,
        overworldAfflictions: [],
        bloodMageSelfBleed: null,
        gauntletActiveRun: nextRun,
        fountainCooldowns: {
          ...(prev.fountainCooldowns ?? {}),
          [shrineId]: Date.now() + 60 * 60 * 1000,
        },
      }));
      soundFx.playShrineActivate();
      setWorldMessage(
        'Starlight Alcove Shrine: Restored +35% HP & Resource, granted Astral Ward, and cleansed debuffs!'
      );
      return;
    }

    if (shrineId === 'taweret-onboarding') {
      soundFx.playObelisk();
      handleOpenTaweretQuest();
      return;
    }

    const resolvedLabel = label || getShrineNodeLabel(shrineId);
    const now = Date.now();
    const readyAt = heroRef.current.fountainCooldowns?.[shrineId] ?? 0;
    if (now < readyAt) {
      setActiveShrineModal({ nodeId: shrineId, label: resolvedLabel });
      return;
    }

    setEntities((ents) => {
      const occupied = new Set<string>([`${heroPos.x},${heroPos.y}`]);
      for (const e of ents) {
        if (e.isBoss || !e.defeated) {
          occupied.add(`${e.x},${e.y}`);
        }
      }
      const nowTime = timeOfDayRef.current;
      const isAscendedNow = Boolean(getEffectiveAscensionId(heroRef.current));
      const campaignCompleteNow = isCampaignCompleted(heroRef.current);
      const cleaned = syncEntitiesForTimeOfDay(
        ents.map((e) => {
          if (e.isBoss) {
            return { ...e, defeated: false };
          }
          if (!e.defeated) return e;
          if (e.id.startsWith('night-') && nowTime === 'day') return e;
          const spot = pickRandomFreeTile(activeWalkablePools[e.biome] ?? [], occupied);
          if (!spot) return e;
          occupied.add(`${spot.x},${spot.y}`);
          const rolled = rollVerifiedMobAtTile(
            activeMapGrid,
            spot.x,
            spot.y,
            heroRef.current.tier,
            heroPosRef.current,
            Math.random,
            heroRef.current.level,
            nowTime,
            { campaignComplete: campaignCompleteNow }
          );
          return {
            ...e,
            enemyId: rolled.enemyId,
            sprite: rolled.sprite,
            name: rolled.name,
            biome: rolled.biome,
            terrainTile: rolled.terrainTile,
            tier: rolled.tier,
            level: rolled.level,
            spawnTime: rolled.spawnTime,
            x: spot.x,
            y: spot.y,
            defeated: false,
            ...createOrganicMobMeta(activeMapGrid, spot.x, spot.y),
          };
        }),
        activeMapIdRef.current,
        activeMapGrid,
        activeWalkablePools,
        heroRef.current.tier,
        heroRef.current.level,
        heroPosRef.current,
        nowTime,
        []
      );
      return cleaned;
    });
    const archResourceName = ARCHETYPE_TREES[heroRef.current.archetype].resourceName;
    const shrineBiome =
      activeNodes.find((n) => n.id === shrineId)?.biome ?? currentBiome.id;
    const zqShrinePreview = advanceZoneQuestsOnEvent(heroRef.current, {
      kind: 'shrine',
      biome: shrineBiome,
      nodeId: shrineId,
    });
    setHero((prev) => {
      const nextMaxRes = getHeroMaxResource(prev, forgeEndgameRef.current);
      const nextHeroBase: HeroBuildState = {
        ...prev,
        hp: prev.maxHp,
        resource: nextMaxRes,
        potions: Math.max(prev.potions, 3),
        unlockedShrineIds: [
          ...(prev.unlockedShrineIds ?? []).filter((id) => id !== shrineId),
          shrineId,
        ],
        lastUnlockedShrineId: shrineId,
        fountainCooldowns: {
          ...(prev.fountainCooldowns ?? {}),
          [shrineId]: now + FOUNTAIN_COOLDOWN_MS,
        },
        grind: {
          ...(prev.grind ?? ({} as HeroBuildState['grind'])),
          shrinesVisited: (prev.grind?.shrinesVisited ?? 0) + 1,
        },
      };
      const nextHero = advanceZoneQuestsOnEvent(nextHeroBase, {
        kind: 'shrine',
        biome: shrineBiome,
        nodeId: shrineId,
      }).hero;
      // Automated Save Trigger #4 (Safe Zone Restorative Fountain)
      persistGameState('safe_zone', nextHero);
      return nextHero;
    });
    soundFx.playShrineActivate();
    setActiveShrineModal({ nodeId: shrineId, label: resolvedLabel });
    setWorldMessage(
      `Restorative Fountain: ${resolvedLabel} — 100% HP & 100% ${archResourceName} restored & progress saved.`
    );
    for (const notice of zqShrinePreview.notices) {
      appendLiveFeed({
        category: notice.category,
        title: notice.title,
        detail: notice.detail,
        biomeLabel: BIOMES[shrineBiome]?.name,
      });
      setWorldMessage(`${notice.title} — ${notice.detail}`);
    }
  };

  const handleActivateShrineBlessing = (nodeId: string, buffId: ShrineBuffId) => {
    const spec = SHRINE_BLESSING_CATALOG.find((s) => s.id === buffId);
    if (!spec) return;
    const now = Date.now();
    if ((shrineNodeCooldownsRef.current[nodeId] ?? 0) > now) {
      setWorldMessage('This Shrine’s blessing basin is still on cooldown.');
      return;
    }
    const snap = heroRef.current;
    if (spec.goldCost && snap.gold < spec.goldCost) {
      soundFx.playHit();
      setWorldMessage(`Need ${spec.goldCost} G to activate ${spec.name}.`);
      return;
    }
    if (spec.hpSacrificePct && snap.hp <= 1) {
      soundFx.playHit();
      setWorldMessage('HP too low for Astral Aegis blood tithe.');
      return;
    }
    soundFx.playShrineActivate();
    const expiresAt = now + SHRINE_BUFF_DURATION_MS;
    setShrineNodeCooldowns((prev) => ({
      ...prev,
      [nodeId]: now + SHRINE_NODE_COOLDOWN_MS,
    }));
    setHero((prev) => {
      const nextGold = spec.goldCost ? Math.max(0, prev.gold - spec.goldCost) : prev.gold;
      const nextHp = spec.hpSacrificePct
        ? Math.max(1, prev.hp - Math.max(1, Math.round(prev.hp * spec.hpSacrificePct)))
        : prev.hp;
      const draft: HeroBuildState = {
        ...prev,
        gold: nextGold,
        hp: nextHp,
        activeShrineBuffs: {
          ...(prev.activeShrineBuffs ?? {}),
          [buffId]: expiresAt,
        },
      };
      const totals = computeHeroTotalStats(draft, forgeEndgameRef.current);
      return {
        ...draft,
        maxHp: totals.maxHp,
        hp: Math.min(totals.maxHp, draft.hp),
      };
    });
    setWorldMessage(`Activated ${spec.name}! (${spec.effectSummary})`);
    appendLiveFeed({
      category: 'gathering',
      title: `Shrine Blessing Active: ${spec.name}`,
      detail: spec.effectSummary,
      biomeLabel: currentBiome.name,
    });
  };

  // Zero-menu landmark micro-interaction handler (campfires, wayside shrines, ore/herbs, crates, ruins)
  const handleMicroLandmarkInteract = useCallback(
    (landmark: ClusteredLandmarkInfo) => {
      const nowMs = Date.now();
      if ((landmarkCooldownsRef.current[landmark.tileKey] ?? 0) > nowMs) return;
      const cell = activeMapGrid[landmark.y]?.[landmark.x];
      const biome = cell?.biome ?? currentBiome.id;
      const outcome = resolveMicroLandmarkInteraction(
        landmark,
        biome,
        heroRef.current.tier,
        heroRef.current.level
      );
      setLandmarkCooldowns((prev) => ({
        ...prev,
        [landmark.tileKey]: nowMs + outcome.cooldownSec * 1000,
      }));
      if (outcome.category === 'shrine_buff') {
        soundFx.playShrineActivate();
      } else {
        soundFx.playObelisk();
      }
      setHero((prev) => {
        const totals = computeHeroTotalStats(prev, forgeEndgameRef.current);
        const maxRes = getHeroMaxResource(prev, forgeEndgameRef.current);
        const xpGain = outcome.xpGain ?? 0;
        const xpRes = xpGain > 0 ? applyXpGain(prev.level, prev.xp, xpGain) : null;
        const nextLevel = xpRes ? xpRes.newLevel : prev.level;
        const nextXp = xpRes ? xpRes.newXp : prev.xp;
        const nextUnlockedSubs = xpRes
          ? syncUnlockedMilestonesForLevel(
              prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES,
              nextLevel
            )
          : prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES;
        const autoSkin = xpRes
          ? getAutoTransformationSkinForLevel(prev.archetype, prev.level ?? 1, nextLevel)
          : null;
        if (autoSkin) {
          SpriteManager.invalidateHeroSpriteCache();
        }
        const nextTier = xpRes
          ? Math.max(
              prev.tier,
              computeActiveHeroTier(nextLevel, prev.archetype, nextUnlockedSubs)
            )
          : prev.tier;
        const nextHp = outcome.hpRestorePct
          ? Math.min(totals.maxHp, prev.hp + Math.max(1, Math.round((totals.maxHp * outcome.hpRestorePct) / 100)))
          : prev.hp;
        const curRes = prev.resource ?? maxRes;
        const nextResource = outcome.resourceRestorePct
          ? Math.min(maxRes, curRes + Math.max(1, Math.round((maxRes * outcome.resourceRestorePct) / 100)))
          : curRes;
        const nextBuffs =
          outcome.shrineBuffId && outcome.shrineBuffDurationSec
            ? {
                ...(prev.activeShrineBuffs ?? {}),
                [outcome.shrineBuffId]: Math.max(
                  prev.activeShrineBuffs?.[outcome.shrineBuffId] ?? 0,
                  nowMs + outcome.shrineBuffDurationSec * 1000
                ),
              }
            : prev.activeShrineBuffs;
        return {
          ...prev,
          level: nextLevel,
          tier: nextTier,
          xp: nextXp,
          unlockedSubClasses: nextUnlockedSubs,
          ...(autoSkin
            ? {
                equippedSpriteSkin: autoSkin,
                classSpriteSkins: {
                  ...(prev.classSpriteSkins ?? {}),
                  [prev.archetype]: autoSkin,
                },
              }
            : {}),
          hp: nextHp,
          resource: nextResource,
          gold: prev.gold + (outcome.goldGain ?? 0),
          souls: prev.souls + (outcome.soulsGain ?? 0),
          potions: prev.potions + (outcome.potionDrop === 'health' ? 1 : 0),
          manaPotions:
            prev.manaPotions +
            (outcome.potionDrop === 'mana' || outcome.potionDrop === 'energy' ? 1 : 0),
          activeShrineBuffs: nextBuffs,
        };
      });
      showMicroToast(outcome);
      appendLiveFeed({
        category: 'gathering',
        title: outcome.title,
        detail: outcome.detail,
        biomeLabel: BIOMES[biome]?.name ?? currentBiome.name,
      });
    },
    [activeMapGrid, appendLiveFeed, currentBiome.id, currentBiome.name, showMicroToast]
  );
  handleMicroLandmarkInteractRef.current = handleMicroLandmarkInteract;

  const handleTerritorialGuardAlert = useCallback(
    (guardCount: number) => {
      if (guardCount <= 0) return;
      soundFx.playUiConfirm();
      showMicroToast({
        tileKey: `guard-alert-${Date.now()}`,
        title: guardCount > 1 ? `${guardCount} Territorial Guards Alerted!` : 'Territorial Guard Alerted!',
        detail: 'Disturbing their site provoked nearby sentinels into pursuit.',
        accentHex: '#FB7185',
        category: 'lore_discovery',
        cooldownSec: 0,
      });
    },
    [showMicroToast]
  );

  const handleUseOverworldPotion = () => {
    if (hero.potions <= 0 || hero.hp >= hero.maxHp) return;
    const heal = Math.round(hero.maxHp * 0.42);
    soundFx.playObelisk();
    setHero((prev) => ({
      ...prev,
      hp: Math.min(prev.maxHp, prev.hp + heal),
      potions: prev.potions - 1,
    }));
    setWorldMessage(`Drank Reed-Honey Draught (+${heal} HP).`);
  };

  const handleHoldItemsRefill = () => {
    const maxResource = getHeroMaxResource(hero, forgeEndgameRef.current);
    const currentResource = hero.resource ?? maxResource;
    if (
      hero.potions <= 0 ||
      (hero.hp >= hero.maxHp &&
        currentResource >= maxResource &&
        (hero.manaPotions ?? 2) >= 3)
    ) {
      setWorldMessage('No potions available or reserves are already full.');
      return;
    }
    soundFx.playObelisk();
    setHero((prev) => ({
      ...prev,
      hp: prev.maxHp,
      resource: getHeroMaxResource(prev, forgeEndgameRef.current),
      manaPotions: 3,
      energyPotions: 0,
      potions: Math.max(0, prev.potions - 1),
    }));
    setWorldMessage(`Consumed 1 potion to instantly refill Health, ${ARCHETYPE_TREES[hero.archetype].resourceName}, and Potion reserves!`);
  };

  const handleUseConsumable = (type: BagConsumableType) => {
    const current = heroRef.current;
    const resourceName = ARCHETYPE_TREES[current.archetype].resourceName;
    if (type === 'health') {
      if (current.potions <= 0 || current.hp >= current.maxHp) return;
      const heal = Math.round(current.maxHp * 0.42);
      soundFx.playObelisk();
      setHero((prev) => ({
        ...prev,
        potions: Math.max(0, prev.potions - 1),
        hp: Math.min(prev.maxHp, prev.hp + Math.round(prev.maxHp * 0.42)),
        lastUsedBattleConsumable: 'health',
      }));
      setWorldMessage(`Used Health Potion: Restored +${heal} HP.`);
      return;
    }
    if (type === 'mana') {
      const manaCfg = getClassManaPotionConfig(current.archetype, getEffectiveAscensionId(current));
      if (!manaCfg.usesManaPotion) {
        setWorldMessage(manaCfg.disabledReason);
        return;
      }
      if ((current.manaPotions ?? 2) <= 0) return;
      soundFx.playObelisk();
      setHero((prev) => ({
        ...prev,
        manaPotions: Math.max(0, (prev.manaPotions ?? 2) - 1),
        manaPotionsDrunk: (prev.manaPotionsDrunk ?? 0) + 1,
        resource: getHeroMaxResource(prev, forgeEndgameRef.current),
        lastUsedBattleConsumable: 'mana',
      }));
      setWorldMessage(`Used ${manaCfg.potionName}: ${resourceName} restored to full.`);
      return;
    }
    if (type === 'cleansing') {
      if ((current.cleansingPotions ?? 0) <= 0) return;
      soundFx.playObelisk();
      setHero((prev) => ({
        ...prev,
        cleansingPotions: Math.max(0, (prev.cleansingPotions ?? 0) - 1),
        overworldAfflictions: [],
        bloodMageSelfBleed: null,
        lastUsedBattleConsumable: 'cleansing',
      }));
      setWorldMessage(
        'Used Cleansing Potion: Purged all negative status debuffs, poisons, and lingering hexes!'
      );
      return;
    }
    if (type === 'torch') {
      if ((current.torches ?? 0) <= 0) return;
      soundFx.playObelisk();
      setHero((prev) => ({
        ...prev,
        torches: Math.max(0, (prev.torches ?? 0) - 1),
        torchBuffRemainingSec: 1800,
      }));
      setWorldMessage(
        'Lit Exploration Torch: +3% View Distance active for 30:00 across Fog-of-War & proximity sight!'
      );
      return;
    }
    if (type === 'view_potion') {
      if ((current.viewDistancePotions ?? 0) <= 0) return;
      soundFx.playObelisk();
      setHero((prev) => ({
        ...prev,
        viewDistancePotions: Math.max(0, (prev.viewDistancePotions ?? 0) - 1),
        viewDistanceBuffRemainingSec: 1800,
      }));
      setWorldMessage(
        'Drank Far-Sight Draught: +20% View Distance active for 30:00 across Fog-of-War & proximity sight!'
      );
    }
  };

  useEffect(() => {
    if (screenState !== 'playing' || activeCombatEntity || activeTownId) return;
    const timer = window.setInterval(() => {
      const curMap = activeMapIdRef.current;
      const curPos = heroPosRef.current;
      const curGrid = curMap === 'ancient_greece' ? greeceMapGrid : mapGrid;
      const curBiome = curGrid[curPos.y]?.[curPos.x]?.biome;
      if (curMap === 'ancient_greece') {
        setDynamicGreeceChests((prev) => {
          const retained =
            prev.length >= 10
              ? prev.filter(
                  (c, idx) =>
                    idx !== 0 ||
                    Math.max(Math.abs(c.x - curPos.x), Math.abs(c.y - curPos.y)) <= 24
                )
              : prev;
          return spawnRandomTreasureChests({
            mapGrid: greeceMapGrid,
            mapId: 'ancient_greece',
            walkablePools: greeceWalkablePools,
            existingNodes: GREECE_NODES,
            existingDynamicChests: retained,
            heroPos: curPos,
            currentBiome: 'ancient_greece',
            targetCount: 10,
            maxPerBiome: 10,
          });
        });
      } else {
        setDynamicWorldChests((prev) => {
          const farIdx = prev.findIndex(
            (c) =>
              c.biome !== curBiome &&
              Math.max(Math.abs(c.x - curPos.x), Math.abs(c.y - curPos.y)) > 36
          );
          const retained =
            farIdx >= 0 && prev.length >= 28
              ? prev.filter((_, idx) => idx !== farIdx)
              : prev;
          return spawnRandomTreasureChests({
            mapGrid,
            mapId: 'world',
            walkablePools: worldWalkablePools,
            existingNodes: WORLD_NODES,
            existingDynamicChests: retained,
            heroPos: curPos,
            currentBiome: curBiome,
            targetCount: 28,
            maxPerBiome: 3,
          });
        });
      }
    }, 75_000);
    return () => window.clearInterval(timer);
  }, [
    screenState,
    activeCombatEntity,
    activeTownId,
    mapGrid,
    greeceMapGrid,
    worldWalkablePools,
    greeceWalkablePools,
  ]);

  const handleOpenChest = useCallback(
    (chestId: string, label: string, biomeId: BiomeId) => {
      if (chestId.startsWith('gauntlet-cache-')) {
        const gRun = gauntletActiveRunRef.current;
        const gFloor = activeGauntletFloorRef.current;
        if (!gRun || !gFloor) return;
        const used = gRun.usedAlcoveIds ?? [];
        if (used.includes(chestId)) {
          soundFx.playLockedLatch();
          setWorldMessage('Celestial Reliquary Cache has already been claimed on this floor.');
          return;
        }
        const goldBonus = Math.round((95 + gFloor.floor * 28) * gFloor.modifier.rewardMult);
        const boonRoll = (gFloor.seed + gFloor.floor) % 3;
        const boonStat: 'damagePct' | 'dodgePct' | 'maxWardPct' =
          boonRoll === 0 ? 'damagePct' : boonRoll === 1 ? 'dodgePct' : 'maxWardPct';
        const boonAmt = boonStat === 'dodgePct' ? 2 : boonStat === 'damagePct' ? 4 : 5;
        const boonLabel =
          boonStat === 'damagePct'
            ? `+${boonAmt}% Run Damage`
            : boonStat === 'dodgePct'
              ? `+${boonAmt}% Run Dodge`
              : `+${boonAmt}% Run Max Ward`;
        const nextRun: GauntletRunState = {
          ...gRun,
          earnedGold: gRun.earnedGold + goldBonus,
          usedAlcoveIds: [...used, chestId],
          blessings: {
            ...gRun.blessings,
            [boonStat]: gRun.blessings[boonStat] + boonAmt,
          },
        };
        gauntletActiveRunRef.current = nextRun;
        setGauntletActiveRun(nextRun);
        setHero((prev) => ({
          ...prev,
          gold: prev.gold + goldBonus,
          openedChestIds: Array.from(new Set([...(prev.openedChestIds ?? []), chestId])),
          gauntletActiveRun: nextRun,
        }));
        setForgeEndgame((prev) => ({
          ...prev,
          salvageMaterials: {
            ...prev.salvageMaterials,
            void_star_fragments: (prev.salvageMaterials.void_star_fragments ?? 0) + 1,
          },
        }));
        soundFx.playObelisk();
        setWorldMessage(
          `Celestial Reliquary Cache: +${goldBonus.toLocaleString()} G, +1 Void Fragment & ${boonLabel}!`
        );
        return;
      }

      const isRandomChest = isRandomTreasureChestId(chestId);
      const isFrostbound = isFrostboundChestId(chestId);
      if (isRandomChest) {
        if (openedRandomChestSessionRef.current.has(chestId)) return;
        openedRandomChestSessionRef.current.add(chestId);
        if (openedRandomChestSessionRef.current.size > 160) {
          openedRandomChestSessionRef.current.clear();
          openedRandomChestSessionRef.current.add(chestId);
        }
        const curPos = heroPosRef.current;
        if (activeMapIdRef.current === 'ancient_greece') {
          setDynamicGreeceChests((prev) =>
            spawnRandomTreasureChests({
              mapGrid: greeceMapGrid,
              mapId: 'ancient_greece',
              walkablePools: greeceWalkablePools,
              existingNodes: GREECE_NODES,
              existingDynamicChests: prev.filter((c) => c.id !== chestId),
              heroPos: curPos,
              currentBiome: biomeId,
              targetCount: 10,
              maxPerBiome: 10,
              midwinterActive: isMidwinterActiveRef.current,
            })
          );
        } else {
          setDynamicWorldChests((prev) =>
            spawnRandomTreasureChests({
              mapGrid,
              mapId: 'world',
              walkablePools: worldWalkablePools,
              existingNodes: WORLD_NODES,
              existingDynamicChests: prev.filter((c) => c.id !== chestId),
              heroPos: curPos,
              currentBiome: biomeId,
              targetCount: 28,
              maxPerBiome: 3,
              midwinterActive: isMidwinterActiveRef.current,
            })
          );
        }
      } else if ((heroRef.current.openedChestIds ?? []).includes(chestId)) {
        return;
      }

      const zoneMaxTier = BIOMES[biomeId]?.maxTier ?? heroRef.current.tier;
      const spoils = rollTreasureChestLoot(zoneMaxTier, heroRef.current.archetype);
      const hasFrostFoxLootPassive = heroRef.current.equippedPetId === 'pet_midwinter_frost_fox_pup';
      const chestGoldBonus = hasFrostFoxLootPassive ? Math.max(5, Math.round(spoils.gold * 0.1)) : 0;
      const totalChestBaseGold = spoils.gold + chestGoldBonus;
      const soulsGained = Math.round(
        spoils.souls *
          computeSoulMultiplier(heroRef.current) *
          (hasFrostFoxLootPassive ? 1.1 : 1)
      );
      const chestSeasonalPreview =
        activeSeasonalEventIdsRef.current.length > 0
          ? advanceSeasonalProgressForActiveEvents(
              heroRef.current,
              activeSeasonalEventIdsRef.current,
              { kind: 'chest_open', isFrostboundChest: isFrostbound }
            ).earnedCurrencySummary
          : [];
      const chestSalvagePreview = partitionSalvageThresholdLoot(
        spoils.gearDrops,
        heroRef.current.salvageBelowRarity
      );
      soundFx.playVictory();
      const chestAutoEquipPreview =
        heroRef.current.autoEquip && chestSalvagePreview.keptItems.length > 0
          ? applyAutoEquipForHero(
              heroRef.current,
              chestSalvagePreview.keptItems,
              [...chestSalvagePreview.keptItems, ...(heroRef.current.lootInventory ?? [])]
            )
          : null;

      const zqChestPreview = advanceZoneQuestsOnEvent(heroRef.current, {
        kind: 'chest',
        biome: biomeId,
        nodeId: chestId,
      });

      setHero((prev) => {
        if (!isRandomChest && (prev.openedChestIds ?? []).includes(chestId)) return prev;
        const cap = Math.min(500, strongholdBonuses.inventoryCapacity);
        const salvageRes = partitionSalvageThresholdLoot(
          spoils.gearDrops,
          prev.salvageBelowRarity
        );
        const stampedKept = salvageRes.keptItems.map((it) => {
          const tpl = resolveLootInstanceTemplate(it);
          const effR = it.rarity ?? tpl?.rarity ?? 'Basic';
          return {
            ...it,
            rarityRollPct: it.rarityRollPct ?? rollRarityRollPct(effR),
            dropBiome: it.dropBiome ?? biomeId,
          };
        });
        const nextInventory = [...stampedKept, ...(prev.lootInventory ?? [])].slice(0, cap);
        const autoRes =
          prev.autoEquip && stampedKept.length > 0
            ? applyAutoEquipForHero(prev, stampedKept, nextInventory)
            : null;
        const baseDraft: HeroBuildState = {
          ...prev,
          openedChestIds: isRandomChest
            ? (prev.openedChestIds ?? [])
            : [...(prev.openedChestIds ?? []), chestId],
          gold: prev.gold + totalChestBaseGold + salvageRes.salvagedGold,
          souls: (prev.souls ?? 150) + soulsGained,
          potions: prev.potions + spoils.consumables.healthPotions,
          manaPotions:
            (prev.manaPotions ?? 2) +
            spoils.consumables.manaPotions +
            spoils.consumables.energyPotions,
          energyPotions: 0,
          cleansingPotions:
            (prev.cleansingPotions ?? 0) + (spoils.consumables.cleansingPotions ?? 0),
          torches: (prev.torches ?? 0) + (spoils.consumables.torches ?? 0),
          viewDistancePotions:
            (prev.viewDistancePotions ?? 0) + (spoils.consumables.viewDistancePotions ?? 0),
          bossRunes: (prev.bossRunes ?? 0) + (spoils.consumables.bossRunes ?? 0),
          raidRunes: (prev.raidRunes ?? 0) + (spoils.consumables.raidRunes ?? 0),
          spellCraftParts: (() => {
            const chestParts = spoils.consumables.spellCraftParts;
            if (!chestParts) return prev.spellCraftParts;
            const nextParts: Partial<Record<SpellCraftPartId, number>> = {
              ...(prev.spellCraftParts ?? {}),
            };
            for (const [partId, qty] of Object.entries(chestParts)) {
              if (typeof qty === 'number' && qty > 0) {
                nextParts[partId as SpellCraftPartId] =
                  (nextParts[partId as SpellCraftPartId] ?? 0) + qty;
              }
            }
            return nextParts;
          })(),
          lootInventory: nextInventory,
          ...(autoRes
            ? {
                equippedSlots: autoRes.nextEquippedSlots,
                classEquipmentLoadouts: autoRes.nextClassEquipmentLoadouts,
              }
            : {}),
          grind: {
            ...(prev.grind ?? ({} as HeroBuildState['grind'])),
            goldEarnedTotal:
              (prev.grind?.goldEarnedTotal ?? 0) + totalChestBaseGold + salvageRes.salvagedGold,
          },
        };
        const zqDraft = advanceZoneQuestsOnEvent(baseDraft, {
          kind: 'chest',
          biome: biomeId,
          nodeId: chestId,
        }).hero;
        const activeSeasonalIds = activeSeasonalEventIdsRef.current;
        const draft: HeroBuildState =
          activeSeasonalIds.length > 0
            ? {
                ...zqDraft,
                seasonalEventProgress: advanceSeasonalProgressForActiveEvents(
                  zqDraft,
                  activeSeasonalIds,
                  { kind: 'chest_open', isFrostboundChest: isFrostbound }
                ).nextSeasonalEventProgress,
              }
            : zqDraft;
        if (!autoRes || autoRes.equippedChanges.length === 0) return draft;
        const totals = computeHeroTotalStats(draft, forgeEndgameRef.current);
        return {
          ...draft,
          maxHp: totals.maxHp,
          hp: Math.min(totals.maxHp, prev.hp),
        };
      });

      setForgeEndgame((prevForge) => {
        const nextRolls = { ...prevForge.itemRarityRollPcts };
        const nextBiomes = { ...prevForge.itemDropBiomes };
        const nextMats = { ...prevForge.salvageMaterials };
        for (const item of chestSalvagePreview.keptItems) {
          const tpl = resolveLootInstanceTemplate(item);
          const effR = item.rarity ?? tpl?.rarity ?? 'Basic';
          nextRolls[item.instanceId] = item.rarityRollPct ?? rollRarityRollPct(effR);
          nextBiomes[item.instanceId] = item.dropBiome ?? biomeId;
        }
        for (const salvaged of chestSalvagePreview.salvagedItems) {
          const tpl = resolveLootInstanceTemplate(salvaged);
          if (!tpl) continue;
          const effR = salvaged.rarity ?? tpl.rarity;
          const y = computeSalvageYield(tpl, effR, salvaged.dropBiome ?? biomeId);
          for (const [mId, qty] of Object.entries(y)) {
            if (mId === 'goldValue') continue;
            if (typeof qty === 'number' && qty > 0) {
              nextMats[mId as SalvageMaterialId] = (nextMats[mId as SalvageMaterialId] ?? 0) + qty;
            }
          }
        }
        return {
          ...prevForge,
          itemRarityRollPcts: nextRolls,
          itemDropBiomes: nextBiomes,
          salvageMaterials: nextMats,
          updatedAt: Date.now(),
        };
      });

      setActiveChestReward({
        chestId,
        label,
        biomeId,
        zoneTier: zoneMaxTier,
        gold: totalChestBaseGold + chestSalvagePreview.salvagedGold,
        souls: soulsGained,
        consumables: spoils.consumables,
        gearDrops: chestSalvagePreview.keptItems,
        autoSalvagedGold: chestSalvagePreview.salvagedGold,
        autoSalvagedCount: chestSalvagePreview.salvagedItems.length,
      });

      const itemSummary = [
        spoils.consumables.cleansingPotions
          ? `+${spoils.consumables.cleansingPotions} Cleansing Potion`
          : '',
        spoils.consumables.torches ? `+${spoils.consumables.torches} Torch` : '',
        spoils.consumables.viewDistancePotions
          ? `+${spoils.consumables.viewDistancePotions} View Distance Potion`
          : '',
        spoils.consumables.bossRunes ? `+${spoils.consumables.bossRunes} Boss Rune` : '',
        spoils.consumables.raidRunes ? `+${spoils.consumables.raidRunes} Raid Rune` : '',
      ]
        .filter(Boolean)
        .join(', ');
      const gearNames = chestSalvagePreview.keptItems
        .map((g) => resolveLootInstanceTemplate(g)?.name)
        .filter(Boolean)
        .join(', ');
      const salvageNote =
        chestSalvagePreview.salvagedItems.length > 0
          ? ` · Auto-Salvaged ${chestSalvagePreview.salvagedItems.length} item(s) (+${chestSalvagePreview.salvagedGold}g)`
          : '';
      const autoEquipSummary =
        chestAutoEquipPreview && chestAutoEquipPreview.equippedChanges.length > 0
          ? ` · Auto-Equipped: ${chestAutoEquipPreview.equippedChanges
              .map((c) => `${c.itemName} (${c.slot})`)
              .join(', ')}`
          : '';
      const seasonalChestNote =
        chestSeasonalPreview.length > 0
          ? ` · ${chestSeasonalPreview.map((s) => `+${s.amount} ${s.currencyName}`).join(', ')}`
          : '';

      setWorldMessage(
        `Opened ${label}! Looted +${totalChestBaseGold}g${seasonalChestNote}${
          itemSummary ? ` · ${itemSummary}` : ''
        }${gearNames ? ` · Gear: ${gearNames}` : ''}${salvageNote}${autoEquipSummary}`
      );
      for (const notice of zqChestPreview.notices) {
        appendLiveFeed({
          category: notice.category,
          title: notice.title,
          detail: notice.detail,
          biomeLabel: BIOMES[biomeId]?.name,
        });
        setWorldMessage(`${notice.title} — ${notice.detail}`);
      }
      if (mpIsConnectedRef.current) {
        const sharedGold = Math.round((spoils.gold + chestSalvagePreview.salvagedGold) * 0.5);
        const sharedSouls = Math.round(soulsGained * 0.5);
        mpSendRef.current({
          type: 'chest_claimed',
          chestId,
          label,
          biomeId,
          gold: sharedGold,
          souls: sharedSouls,
        });
      }
    },
    [
      appendLiveFeed,
      setWorldMessage,
      mapGrid,
      greeceMapGrid,
      worldWalkablePools,
      greeceWalkablePools,
    ]
  );

  const handleEnterPaleBastionRealm = useCallback(
    (opts?: { bypassTierGate?: boolean }) => {
      if (!opts?.bypassTierGate && !devSessionRef.current && heroRef.current.tier < 10) {
        setWorldMessage(
          `Sealed Threshold: The Pale Bastion Teleport Gate in Iceland is locked until Hero Tier 10 (Lv. 225+). You are currently Tier ${heroRef.current.tier}.`
        );
        return;
      }
      setOuterRealmProgress((prev) =>
        prev.attunedRealmIds.includes('pale_bastion')
          ? prev
          : { ...prev, attunedRealmIds: [...prev.attunedRealmIds, 'pale_bastion'] }
      );
      if (activeTownIdRef.current === PALE_BASTION_REALM_ID) {
        return;
      }

      const gateReturnPos = { ...PALE_BASTION_RETURN_POS };
      if (activeMapIdRef.current === 'ancient_greece') {
        inactiveGreeceMapRef.current = {
          heroPos: { ...heroPosRef.current },
          fogGrid: fogGridRef.current,
          permanentRevealCenters: permanentRevealCentersRef.current,
          worldRaids: entitiesRef.current.filter(
            (e) => (e.isRaid || e.isBossRuneSpawn) && !e.defeated
          ),
        };
        inactiveGreeceEntitiesRef.current = entitiesRef.current;
        const nowPhase = getTimeOfDay();
        const campDone = isCampaignCompleted(heroRef.current);
        const isAsc = Boolean(getEffectiveAscensionId(heroRef.current));
        const rawWorldEntitiesNow =
          inactiveWorldEntitiesRef.current ??
          createInitialEntities(
            mapGrid,
            heroRef.current.tier,
            Math.random,
            heroRef.current.level,
            nowPhase,
            isAsc,
            campDone
          );
        const worldEntitiesNow = syncEntitiesForTimeOfDay(
          rawWorldEntitiesNow,
          'world',
          mapGrid,
          worldWalkablePools,
          heroRef.current.tier,
          heroRef.current.level,
          gateReturnPos,
          nowPhase,
          heroRef.current.defeatedBossIds,
          isAsc,
          campDone
        );
        setActiveMapId('world');
        setFogGrid(inactiveWorldMapRef.current.fogGrid);
        setPermanentRevealCenters(inactiveWorldMapRef.current.permanentRevealCenters);
        setEntities(worldEntitiesNow);
      }

      soundFx.playObelisk();
      prevPosRef.current = gateReturnPos;
      setHeroPos(gateReturnPos);
      setActiveCombatEntity(null);
      setActivePortModal(null);
      setActiveShopBiome(null);
      setActiveTownInnModal(null);
      setActiveTownProvisionerModal(null);
      setShowTownWaystoneModal(false);
      setShowDeathsLedgerModal(false);
      setPlayerScreenOpen(false);
      setTownHeroPos({ ...PALE_BASTION_SPAWN_POS });
      setHeroDir('up');
      setCameraPan({ x: 0, y: 0 });
      setActiveTownId(PALE_BASTION_REALM_ID);
      setWorldMessage(
        'Stepped through the Iceland Teleport Gate into The Pale Bastion — Gothic Sanctum Realm.'
      );
    },
    [mapGrid, setWorldMessage, worldWalkablePools]
  );

  const handleEnterAstralSpireRealm = useCallback(
    (opts?: { bypassTierGate?: boolean }) => {
      if (!opts?.bypassTierGate && !devSessionRef.current && heroRef.current.tier < 10) {
        setWorldMessage(
          `Sealed Threshold: The Astral Archive Teleport Gate in Japan (${ASTRAL_SPIRE_RETURN_POS.x}, ${ASTRAL_SPIRE_RETURN_POS.y - 1}) is locked until Hero Tier 10 (Lv. 225+). You are currently Tier ${heroRef.current.tier}.`
        );
        return;
      }
      setOuterRealmProgress((prev) =>
        prev.attunedRealmIds.includes('astral_archive')
          ? prev
          : { ...prev, attunedRealmIds: [...prev.attunedRealmIds, 'astral_archive'] }
      );
      if (activeTownIdRef.current === ASTRAL_SPIRE_REALM_ID) {
        return;
      }

      const gateReturnPos = { ...ASTRAL_SPIRE_RETURN_POS };
      if (activeMapIdRef.current === 'ancient_greece') {
        inactiveGreeceMapRef.current = {
          heroPos: { ...heroPosRef.current },
          fogGrid: fogGridRef.current,
          permanentRevealCenters: permanentRevealCentersRef.current,
          worldRaids: entitiesRef.current.filter(
            (e) => (e.isRaid || e.isBossRuneSpawn) && !e.defeated
          ),
        };
        inactiveGreeceEntitiesRef.current = entitiesRef.current;
        const nowPhase = getTimeOfDay();
        const campDone = isCampaignCompleted(heroRef.current);
        const isAsc = Boolean(getEffectiveAscensionId(heroRef.current));
        const rawWorldEntitiesNow =
          inactiveWorldEntitiesRef.current ??
          createInitialEntities(
            mapGrid,
            heroRef.current.tier,
            Math.random,
            heroRef.current.level,
            nowPhase,
            isAsc,
            campDone
          );
        const worldEntitiesNow = syncEntitiesForTimeOfDay(
          rawWorldEntitiesNow,
          'world',
          mapGrid,
          worldWalkablePools,
          heroRef.current.tier,
          heroRef.current.level,
          gateReturnPos,
          nowPhase,
          heroRef.current.defeatedBossIds,
          isAsc,
          campDone
        );
        setActiveMapId('world');
        setFogGrid(inactiveWorldMapRef.current.fogGrid);
        setPermanentRevealCenters(inactiveWorldMapRef.current.permanentRevealCenters);
        setEntities(worldEntitiesNow);
      }

      soundFx.playObelisk();
      prevPosRef.current = gateReturnPos;
      setHeroPos(gateReturnPos);
      setActiveCombatEntity(null);
      setActivePortModal(null);
      setActiveShopBiome(null);
      setActiveTownInnModal(null);
      setActiveTownProvisionerModal(null);
      setShowTownWaystoneModal(false);
      setShowDeathsLedgerModal(false);
      setPlayerScreenOpen(false);
      setTownHeroPos({ ...ASTRAL_SPIRE_SPAWN_POS });
      setHeroDir('up');
      setCameraPan({ x: 0, y: 0 });
      setActiveTownId(ASTRAL_SPIRE_REALM_ID);
      setWorldMessage(
        'Stepped through the Japan Teleport Gate into The Astral Archive — Celestial Spire Realm.'
      );
    },
    [mapGrid, setWorldMessage, worldWalkablePools]
  );

  const handleExitTown = () => {
    const curArea = getTownAreaById(activeTownIdRef.current);
    setActiveTownId(null);
    setActiveTownInnModal(null);
    setActiveTownProvisionerModal(null);
    setShowTownWaystoneModal(false);
    setShowDeathsBastionModal(false);
    setShowAquariusSpireModal(false);
    setActiveShopBiome(null);
    setCameraPan({ x: 0, y: 0 });
    if (curArea?.town.id === PALE_BASTION_REALM_ID) {
      enterThemedZone('zone_iceland_gate', { entryFromId: PALE_BASTION_REALM_ID });
    } else if (curArea?.town.id === ASTRAL_SPIRE_REALM_ID) {
      enterThemedZone('zone_japan_caldera', { entryFromId: ASTRAL_SPIRE_REALM_ID });
    } else if (curArea) {
      const targetZone = getPrimaryZoneForTown(curArea.town.id);
      enterThemedZone(targetZone.id, { entryFromId: curArea.town.id });
    } else {
      enterThemedZone(activeZoneInstanceRef.current?.zoneId ?? DEFAULT_STARTING_ZONE_ID);
    }
  };

  const launchImmortalTrial = useCallback(
    (
      immortalId: ImmortalId,
      opts?: { realmId?: ThroneRealmId; spawnNode?: WorldNode; mode?: RealmBattleMode }
    ) => {
      const immDef = IMMORTAL_ENCOUNTERS[immortalId];
      if (!immDef) return;
      const battleMode: RealmBattleMode = opts?.mode ?? 'damage_push';
      const devModeActive = Boolean(
        devSessionRef.current && devSessionRef.current.expiresAt > Date.now()
      );
      if (
        battleMode === 'damage_push' &&
        !devModeActive &&
        (heroRef.current.tier < 10 || heroRef.current.level < 250)
      ) {
        soundFx.playHit();
        setWorldMessage(
          `Infinite Damage-Push Trials unlock at Hero Tier 10 & Level 250 (currently Tier ${heroRef.current.tier} · Lv.${heroRef.current.level}). Challenge Standard Realm Battle instead.`
        );
        return;
      }
      const isAscended = Boolean(getEffectiveAscensionId(heroRef.current));
      const resolvedRealmId: ThroneRealmId =
        opts?.realmId ?? (immDef.realmKey as ThroneRealmId);

      if (resolvedRealmId !== 'atlantis' && resolvedRealmId !== 'iceland') {
        setOuterRealmProgress((prev) =>
          prev.attunedRealmIds.includes(resolvedRealmId)
            ? prev
            : { ...prev, attunedRealmIds: [...prev.attunedRealmIds, resolvedRealmId] }
        );
      }
      setActiveOuterRealmSanctuaryId(null);

      if (immortalId === 'raid_beelzebub' && battleMode === 'damage_push') {
        const bossDef = RAID_BOSSES.raid_beelzebub;
        if (bossDef) {
          const chosenIntensity: RaidIntensity = heroRef.current.raidIntensity ?? 'standard';
          const beelzTier = isAscended ? 12 : 10;
          const freshState = createInitialRaidState(bossDef.id, beelzTier, chosenIntensity);
          const beelzebubEntity: RoamingEntity = {
            id: `portal-raid-${bossDef.id}-${Date.now()}`,
            enemyId: bossDef.id,
            sprite: bossDef.sprite,
            name: bossDef.name,
            x: opts?.spawnNode?.x ?? heroPosRef.current.x,
            y: opts?.spawnNode?.y ?? heroPosRef.current.y,
            biome: 'australia',
            tier: beelzTier,
            level: freshState.level,
            isBoss: true,
            isRaid: true,
            raidTier: beelzTier,
            raidIntensity: chosenIntensity,
            raidState: freshState,
            terrainTile: 'red_outback',
            defeated: false,
          };
          soundFx.playBossFloorHorn();
          setWorldMessage(
            'Stepped into the Seventh Pit — Engaging Beelzebub in Damage-Push Trial!'
          );
          initiateCombat(beelzebubEntity, { closeModals: true });
        }
        return;
      }

      const tpl = buildImmortalEnemyTemplate(
        immortalId,
        isAscended,
        battleMode,
        heroRef.current.tier,
        heroRef.current.level
      );
      const immortalEntity: RoamingEntity = {
        id: `immortal-${battleMode}-${immDef.id}-${Date.now()}`,
        enemyId: immDef.id,
        sprite: immDef.id as SpriteKey,
        name: immDef.name,
        x: opts?.spawnNode?.x ?? heroPosRef.current.x,
        y: opts?.spawnNode?.y ?? heroPosRef.current.y,
        biome: immDef.biome,
        tier: tpl.tier,
        level: tpl.level,
        isBoss: true,
        defeated: false,
      };
      soundFx.playBossFloorHorn();
      setWorldMessage(
        battleMode === 'standard'
          ? `Entered ${immDef.realmName} Throne — Standard Realm Battle vs. ${immDef.name} (Tier ${tpl.tier} · Lv.${tpl.level})!`
          : `Entered ${immDef.realmName} Throne — Damage-Push Trial vs. ${immDef.name}!`
      );
      initiateCombat(immortalEntity, { closeModals: true, customTemplate: tpl });
    },
    [setWorldMessage]
  );

  const handleClaimRealmShrineBlessing = useCallback(
    (realmId: ThroneRealmId) => {
      const shrine = getRealmShrineByRealmId(realmId);
      if (!shrine) return;
      const curHero = heroRef.current;
      const prevClaimed = curHero.claimedRealmBlessings ?? [];
      if (prevClaimed.includes(realmId)) return;
      const nextClaimed = [...prevClaimed, realmId];
      const nextDefeated = (curHero.defeatedStandardRealms ?? []).includes(realmId)
        ? (curHero.defeatedStandardRealms ?? [])
        : [...(curHero.defeatedStandardRealms ?? []), realmId];
      const nextIceland = Boolean(
        curHero.icelandRealmRoomUnlocked || hasDefeatedAllStandardRealms(nextDefeated)
      );

      setOuterRealmProgress((prev) => ({
        ...prev,
        defeatedStandardRealms: Array.from(
          new Set([...(prev.defeatedStandardRealms ?? []), ...nextDefeated])
        ),
        claimedRealmBlessings: Array.from(
          new Set([...(prev.claimedRealmBlessings ?? []), realmId])
        ),
        icelandRealmRoomUnlocked: Boolean(prev.icelandRealmRoomUnlocked || nextIceland),
      }));

      const draftHero: HeroBuildState = {
        ...curHero,
        defeatedStandardRealms: nextDefeated,
        claimedRealmBlessings: nextClaimed,
        icelandRealmRoomUnlocked: nextIceland,
      };
      const totals = computeHeroTotalStats(draftHero, forgeEndgameRef.current);
      const nextHero: HeroBuildState = {
        ...draftHero,
        maxHp: totals.maxHp,
        hp: Math.min(totals.maxHp, Math.max(curHero.hp, curHero.hp + Math.max(0, totals.maxHp - curHero.maxHp))),
        resource: Math.min(totals.maxResource, curHero.resource ?? totals.maxResource),
      };
      setHero(nextHero);
      soundFx.playObelisk();
      setWorldMessage(
        `${shrine.shrineName} Claimed! Permanent ${shrine.shortLabel} (${shrine.godName}) is now active.`
      );
      persistGameState('safe_zone', nextHero);
    },
    [setWorldMessage]
  );

  const handleEnterOuterRealm = useCallback(
    (realmId: OuterRealmId, _source: 'anchor' | 'overview') => {
      const devModeActive = Boolean(
        devSessionRef.current && devSessionRef.current.expiresAt > Date.now()
      );
      const hasVisitedPortal = outerRealmProgressRef.current.attunedRealmIds.includes(realmId);
      const hasBestedFirstEncounter =
        (heroRef.current.defeatedStandardRealms ?? []).includes(realmId) ||
        (outerRealmProgressRef.current.defeatedStandardRealms ?? []).includes(realmId);
      const canTeleport = devModeActive || (hasVisitedPortal && hasBestedFirstEncounter);
      if (!canTeleport) {
        soundFx.playLockedLatch();
        const realmDef = OUTER_REALM_MAP[realmId];
        setWorldMessage(
          !hasVisitedPortal
            ? `${realmDef.name} Portal is locked. Interact with its portal in the open world (${realmDef.anchorLabel}) and best its first encounter to unlock teleportation.`
            : `${realmDef.name} teleportation is sealed until you best ${IMMORTAL_ENCOUNTERS[realmDef.immortalId].name} in the first encounter at its open-world portal.`
        );
        return;
      }
      soundFx.playObelisk();
      setActiveOuterRealmSanctuaryId(realmId);
    },
    [setWorldMessage]
  );

  const handleEnterPortal = (node: WorldNode) => {
    if (activeGauntletFloorRef.current && node.id.startsWith('gauntlet-exit-')) {
      handleAbandonGauntletRun();
      return;
    }
    if (activeGauntletFloorRef.current && node.id.startsWith('gauntlet-stairs-')) {
      const gRun = gauntletActiveRunRef.current;
      const gFloor = activeGauntletFloorRef.current;
      if (!gRun || !gFloor) return;
      if (!gRun.stairsUnlocked) {
        soundFx.playLockedLatch();
        setWorldMessage(
          `Ascendant Stairs Sealed! Defeat ${gFloor.guardianName} to unseal the path to Floor ${gFloor.floor + 1}.`
        );
        return;
      }
      const clearedFloor = gRun.floor;
      const nextFloor = clearedFloor + 1;
      const hitsSanctuary = clearedFloor % 5 === 0;
      const recentIds = Array.from(
        new Set([gFloor.blueprintId, ...(gRun.recentBlueprintIds ?? [])])
      ).slice(0, 6);
      const nextRun: GauntletRunState = {
        ...gRun,
        floor: nextFloor,
        awaitingSanctuaryChoice: hitsSanctuary,
        floorSeed: undefined,
        blueprintId: undefined,
        blueprintName: undefined,
        orientation: undefined,
        modifierId: undefined,
        modifierLabel: undefined,
        stairsUnlocked: false,
        defeatedFloorEntityIds: [],
        usedAlcoveIds: [],
        recentBlueprintIds: recentIds,
      };
      gauntletActiveRunRef.current = nextRun;
      setGauntletActiveRun(nextRun);
      setHero((prev) => ({
        ...prev,
        gauntletHighestFloor: Math.max(prev.gauntletHighestFloor ?? 0, clearedFloor),
        gauntletActiveRun: nextRun,
      }));
      soundFx.playGauntletAscent();
      if (hitsSanctuary) {
        dispatchInputFlush();
        setShowGauntletModal(true);
        setWorldMessage(
          `Floor ${clearedFloor} Cleared! Choose 1 Astral Sanctuary Boon before entering Floor ${nextFloor}.`
        );
      } else {
        enterPhysicalGauntletFloor(nextRun, { forceReroll: true });
      }
      return;
    }

    if (activeTownIdRef.current || node.townId) {
      handleExitTown();
      return;
    }
    const curZoneSnap = activeZoneInstanceRef.current;
    if (curZoneSnap && (node.dungeonId || node.id.startsWith('zone-dungeon-'))) {
      const targetDungeonId = node.dungeonId ?? node.id.replace('zone-dungeon-', '');
      const dungeonTile =
        curZoneSnap.mapGrid[node.y]?.[node.x]?.tile ??
        getDungeonThemeMeta(STONEHENGE_DUNGEONS[targetDungeonId]?.themeKind, targetDungeonId)
          .fallbackTerrainTile;
      handleOpenDungeonAt(node.x, node.y, node.biome, dungeonTile, targetDungeonId);
      return;
    }
    if (curZoneSnap && node.id.startsWith('zone-waypoint-')) {
      soundFx.playObelisk();
      setShowZoneWaypointsModal(true);
      return;
    }
    if (curZoneSnap && node.id.startsWith('zone-exit-')) {
      const exitLink = curZoneSnap.exitByNodeId[node.id];
      if (exitLink) {
        if (exitLink.targetKind === 'town') {
          handleInteractTown(exitLink.targetId);
        } else {
          const devModeActive = Boolean(
            devSessionRef.current && devSessionRef.current.expiresAt > Date.now()
          );
          const gate = checkTierTravelGate(heroRef.current, {
            targetZoneId: exitLink.targetId,
            devModeActive,
          });
          if (!gate.allowed) {
            soundFx.playHit();
            setWorldMessage(gate.blockedReason ?? 'This frontier is sealed until the area quest & Tier are met.');
            return;
          }
          enterThemedZone(exitLink.targetId, { entryFromId: curZoneSnap.zoneId });
        }
        return;
      }
    }
    if (node.portalTargetRealmId === PALE_BASTION_REALM_ID) {
      setOuterRealmProgress((prev) =>
        prev.attunedRealmIds.includes('pale_bastion')
          ? prev
          : { ...prev, attunedRealmIds: [...prev.attunedRealmIds, 'pale_bastion'] }
      );
      soundFx.playObelisk();
      setActiveOuterRealmSanctuaryId('pale_bastion');
      return;
    }
    if (node.portalTargetRealmId === ASTRAL_SPIRE_REALM_ID) {
      setOuterRealmProgress((prev) =>
        prev.attunedRealmIds.includes('astral_archive')
          ? prev
          : { ...prev, attunedRealmIds: [...prev.attunedRealmIds, 'astral_archive'] }
      );
      soundFx.playObelisk();
      setActiveOuterRealmSanctuaryId('astral_archive');
      return;
    }
    if (node.outerRealmId && node.outerRealmId in OUTER_REALM_MAP) {
      const realmId = node.outerRealmId as OuterRealmId;
      setOuterRealmProgress((prev) =>
        prev.attunedRealmIds.includes(realmId)
          ? prev
          : { ...prev, attunedRealmIds: [...prev.attunedRealmIds, realmId] }
      );
      soundFx.playObelisk();
      setActiveOuterRealmSanctuaryId(realmId);
      return;
    }
    if (node.portalRaidBossId === 'raid_beelzebub') {
      setOuterRealmProgress((prev) =>
        prev.attunedRealmIds.includes('hell')
          ? prev
          : { ...prev, attunedRealmIds: [...prev.attunedRealmIds, 'hell'] }
      );
      soundFx.playObelisk();
      setActiveOuterRealmSanctuaryId('hell');
      return;
    }
    const outgoingMapId = activeMapIdRef.current;
    const targetMapId: ActiveWorldMapId =
      node.portalTargetMap ?? (outgoingMapId === 'world' ? 'ancient_greece' : 'world');
    if (targetMapId === outgoingMapId) return;
    if (targetMapId === 'ancient_greece') {
      const devModeActive = Boolean(
        devSessionRef.current && devSessionRef.current.expiresAt > Date.now()
      );
      const gate = checkTierTravelGate(heroRef.current, {
        targetBiomeId: 'ancient_greece',
        devModeActive,
      });
      if (!gate.allowed) {
        soundFx.playHit();
        setWorldMessage(gate.blockedReason ?? 'Complete the preceding area quest & Tier to enter Sunken Atlantis.');
        return;
      }
    }

    const outgoingSnapshot: SavedMapState = {
      heroPos: { ...heroPosRef.current },
      fogGrid: fogGridRef.current,
      permanentRevealCenters: permanentRevealCentersRef.current,
      worldRaids: entitiesRef.current.filter(
        (e) => (e.isRaid || e.isBossRuneSpawn) && !e.defeated
      ),
    };
    if (outgoingMapId === 'world') {
      inactiveWorldMapRef.current = outgoingSnapshot;
      inactiveWorldEntitiesRef.current = entitiesRef.current;
    } else {
      inactiveGreeceMapRef.current = outgoingSnapshot;
      inactiveGreeceEntitiesRef.current = entitiesRef.current;
    }

    const targetDefaultSpawn =
      targetMapId === 'ancient_greece' ? { ...GREECE_DEFAULT_SPAWN } : { x: 268, y: 83 };
    const targetSpawn = node.portalTargetPos ? { ...node.portalTargetPos } : targetDefaultSpawn;
    const targetGrid = targetMapId === 'ancient_greece' ? greeceMapGrid : mapGrid;
    const rawSavedMap =
      targetMapId === 'ancient_greece'
        ? inactiveGreeceMapRef.current
        : inactiveWorldMapRef.current;
    const expectedH = targetGrid.length;
    const expectedW = targetGrid[0]?.length ?? MAP_WIDTH;
    const validTargetFog =
      Array.isArray(rawSavedMap.fogGrid) &&
      rawSavedMap.fogGrid.length === expectedH &&
      rawSavedMap.fogGrid[0]?.length === expectedW
        ? rawSavedMap.fogGrid
        : createEmptyFog(expectedW, expectedH);
    const revealedTargetFog = revealFogAtPos(validTargetFog, targetSpawn.x, targetSpawn.y, 9);

    const nowPhase = getTimeOfDay();
    const isAscendedPortal = Boolean(getEffectiveAscensionId(heroRef.current));
    const campDonePortal = isCampaignCompleted(heroRef.current);
    const rawTargetEntities =
      targetMapId === 'ancient_greece'
        ? inactiveGreeceEntitiesRef.current ??
          createInitialGreeceEntities(
            greeceMapGrid,
            heroRef.current.tier,
            Math.random,
            heroRef.current.level,
            nowPhase,
            isAscendedPortal,
            campDonePortal
          )
        : inactiveWorldEntitiesRef.current ??
          createInitialEntities(
            mapGrid,
            heroRef.current.tier,
            Math.random,
            heroRef.current.level,
            nowPhase,
            isAscendedPortal,
            campDonePortal
          );
    const targetEntities = syncEntitiesForTimeOfDay(
      rawTargetEntities,
      targetMapId,
      targetGrid,
      targetMapId === 'ancient_greece' ? greeceWalkablePools : worldWalkablePools,
      heroRef.current.tier,
      heroRef.current.level,
      targetSpawn,
      nowPhase,
      heroRef.current.defeatedBossIds,
      isAscendedPortal,
      campDonePortal
    );

    const zqPortalPreview = advanceZoneQuestsOnEvent(heroRef.current, {
      kind: 'portal',
      biome: node.biome,
      targetMap: targetMapId,
    });
    if (zqPortalPreview.notices.length > 0) {
      setHero((prev) =>
        advanceZoneQuestsOnEvent(prev, {
          kind: 'portal',
          biome: node.biome,
          targetMap: targetMapId,
        }).hero
      );
    }

    soundFx.playObelisk();
    setActiveMapId(targetMapId);
    prevPosRef.current = targetSpawn;
    setHeroPos(targetSpawn);
    if (!activeZoneInstanceRef.current && !activeTownIdRef.current && !activeGauntletFloorRef.current) {
      overworldHeroFloatRef.current = {
        x: targetSpawn.x + 0.5,
        y: targetSpawn.y + 0.5,
      };
    }
    setFogGrid(revealedTargetFog);
    setPermanentRevealCenters(rawSavedMap.permanentRevealCenters);
    setEntities(targetEntities);
    setCameraPan({ x: 0, y: 0 });
    setActiveCombatEntity(null);
    setActivePortModal(null);
    setActiveShopBiome(null);

    if (targetMapId === 'ancient_greece') {
      setOuterRealmProgress((prev) =>
        prev.attunedRealmIds.includes('atlantis')
          ? prev
          : { ...prev, attunedRealmIds: [...prev.attunedRealmIds, 'atlantis'] }
      );
      const arrivalIsland = getGreeceIslandAt(targetSpawn.x, targetSpawn.y);
      setWorldMessage(
        `Stepped through the Brundisium Aether Portal into Ancient Greece (Atlantis)! Arrived at ${arrivalIsland.name} (Tier ${arrivalIsland.tier}). Island realms scale from Tier 1 Ithaca to Tier 10 Mount Olympus.`
      );
    } else {
      setWorldMessage(
        'Returned through the Roman Return Portal to Brundisium, Southern Europe (Earth World).'
      );
    }
    for (const notice of zqPortalPreview.notices) {
      appendLiveFeed({
        category: notice.category,
        title: notice.title,
        detail: notice.detail,
        biomeLabel: BIOMES[targetMapId === 'ancient_greece' ? 'ancient_greece' : 'southern_europe']?.name,
      });
      setWorldMessage(`${notice.title} — ${notice.detail}`);
    }
  };

  const handleEnterPort = (port: WorldPort) => {
    const now = Date.now();
    if (now < portArrivalCooldownUntilRef.current) {
      return;
    }
    setActivePortModal(port);
    // Automated Save Trigger #4: Save immediately upon entering a port / safe zone
    persistGameState('port_entry');
    setWorldMessage(`Arrived at ${port.name} (${port.countryLabel}) — Progress auto-saved.`);
  };

  const handleSailToPort = (destPort: WorldPort): boolean => {
    const now = Date.now();
    if (now - lastPortSailAtRef.current < 1200) {
      return false;
    }
    const gate = checkMaritimeTierGate(
      heroRef.current.tier,
      destPort.biome
    );
    const devModeActive = Boolean(
      devSessionRef.current && devSessionRef.current.expiresAt > Date.now()
    );
    const campaignGate = checkTierTravelGate(heroRef.current, {
      targetBiomeId: destPort.biome,
      devModeActive,
    });
    if (!gate.allowed || !campaignGate.allowed) {
      soundFx.playHit();
      const effectiveGate: MaritimeGateStatus = {
        ...gate,
        allowed: false,
        requiredMinTier: Math.max(gate.requiredMinTier, campaignGate.requiredTier),
        requiredHeroTierToUnlock: Math.max(gate.requiredHeroTierToUnlock, campaignGate.requiredTier),
      };
      setMaritimeWarning({ destPort, gate: effectiveGate });
      setWorldMessage(
        campaignGate.blockedReason ??
          `Helm Locked: ${destPort.countryLabel} (Tier ${effectiveGate.requiredMinTier}+) waters are locked until Hero Tier ${effectiveGate.requiredHeroTierToUnlock}.`
      );
      return false;
    }

    lastPortSailAtRef.current = now;
    // Prevent accidental instant dock re-entry or rapid port-to-port double jumps after arrival
    portArrivalCooldownUntilRef.current = now + 2200;
    setPortVoyageLockedUntil(now + 1200);
    window.setTimeout(() => setPortVoyageLockedUntil(0), 1250);

    const nextPos = { x: destPort.x, y: destPort.y };
    if (activeMapIdRef.current === 'ancient_greece' && destPort.biome !== 'ancient_greece') {
      inactiveGreeceMapRef.current = {
        heroPos: { ...heroPosRef.current },
        fogGrid: fogGridRef.current,
        permanentRevealCenters: permanentRevealCentersRef.current,
        worldRaids: entitiesRef.current.filter(
          (e) => (e.isRaid || e.isBossRuneSpawn) && !e.defeated
        ),
      };
      inactiveGreeceEntitiesRef.current = entitiesRef.current;
      const nowPhase = getTimeOfDay();
      const rawWorldEntitiesNow =
        inactiveWorldEntitiesRef.current ??
        createInitialEntities(mapGrid, heroRef.current.tier, Math.random, heroRef.current.level, nowPhase);
      const worldEntitiesNow = syncEntitiesForTimeOfDay(
        rawWorldEntitiesNow,
        'world',
        mapGrid,
        worldWalkablePools,
        heroRef.current.tier,
        heroRef.current.level,
        nextPos,
        nowPhase,
        heroRef.current.defeatedBossIds
      );
      setActiveMapId('world');
      setFogGrid(inactiveWorldMapRef.current.fogGrid);
      setPermanentRevealCenters(inactiveWorldMapRef.current.permanentRevealCenters);
      setEntities(worldEntitiesNow);
    }
    prevPosRef.current = nextPos;
    setHeroPos(nextPos);
    if (!activeZoneInstanceRef.current && !activeTownIdRef.current && !activeGauntletFloorRef.current) {
      overworldHeroFloatRef.current = {
        x: nextPos.x + 0.5,
        y: nextPos.y + 0.5,
      };
    }
    setActiveTownId(null);
    setActiveTownInnModal(null);
    setActiveTownProvisionerModal(null);
    setCameraPan({ x: 0, y: 0 });
    setActiveCombatEntity(null);
    setActivePortModal(null);
    setActiveShopBiome(null);
    setMaritimeWarning(null);
    soundFx.playObelisk();
    persistGameState('port_entry', undefined, {
      heroPos: nextPos,
      fogGrid:
        activeMapIdRef.current === 'ancient_greece' && destPort.biome !== 'ancient_greece'
          ? inactiveWorldMapRef.current.fogGrid
          : fogGridRef.current,
      permanentRevealCenters:
        activeMapIdRef.current === 'ancient_greece' && destPort.biome !== 'ancient_greece'
          ? inactiveWorldMapRef.current.permanentRevealCenters
          : permanentRevealCentersRef.current,
      worldRaids: entitiesRef.current.filter(
        (e) => (e.isRaid || e.isBossRuneSpawn) && !e.defeated
      ),
    });
    setWorldMessage(
      `Sailed across ${destPort.seaLabel} to ${destPort.name} (${destPort.countryLabel} · ${BIOMES[destPort.biome].civilization}).`
    );
    return true;
  };

  const handleSailToBiomePort = (biomeId: BiomeId): boolean => {
    const devModeActive = Boolean(
      devSessionRef.current && devSessionRef.current.expiresAt > Date.now()
    );
    const gate = checkTierTravelGate(heroRef.current, {
      targetBiomeId: biomeId,
      devModeActive,
    });
    if (!gate.allowed) {
      soundFx.playHit();
      setWorldMessage(gate.blockedReason ?? 'Complete the preceding area quest & Tier requirement before sailing here.');
      return false;
    }
    const destZone = getPrimaryZoneForBiome(biomeId);
    enterThemedZone(destZone.id);
    return true;
  };

  const handleChangeArchetype = (archetype: ArchetypeId) => {
    if (!CRIMSON_MOON_DLC_ENABLED && archetype === 'blood_mage') {
      setWorldMessage('Blood Mage is reserved for the Crimson Moon DLC expansion.');
      return;
    }
    if (heroRef.current.archetype === archetype) return;
    const isPlayingActiveChar = screenStateRef.current === 'playing';
    const devModeActive = Boolean(
      devSessionRef.current && devSessionRef.current.expiresAt > Date.now()
    );
    if (isPlayingActiveChar && !devModeActive) {
      setWorldMessage('Your class is locked after character creation. Create a new character slot to play another class.');
      return;
    }
    soundFx.playObelisk();
    const prev = heroRef.current;
    const prevVisualKey = SpriteManager.resolveVisualKey(prev);
    const unlocked = prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES;
    const maxT = computeActiveHeroTier(prev.level, archetype, unlocked);
    const maxCapTier = Math.max(maxT, getMaxUnlockedTier(unlocked));
    const activeSlotCap = getActiveSkillSlotCap(maxCapTier);

    // Save current archetype's equipment & active skills before switching
    const currentEquipLoadouts: Record<ArchetypeId, Partial<Record<EquipmentSlot, string>>> = {
      warrior: { ...(prev.classEquipmentLoadouts?.warrior ?? {}) },
      mage: { ...(prev.classEquipmentLoadouts?.mage ?? {}) },
      rogue: { ...(prev.classEquipmentLoadouts?.rogue ?? {}) },
      warden: { ...(prev.classEquipmentLoadouts?.warden ?? {}) },
      blood_mage: { ...(prev.classEquipmentLoadouts?.blood_mage ?? {}) },
      exorcist: { ...(prev.classEquipmentLoadouts?.exorcist ?? {}) },
      shadowmancer: { ...(prev.classEquipmentLoadouts?.shadowmancer ?? {}) },
      monk: { ...(prev.classEquipmentLoadouts?.monk ?? {}) },
      sword_dancer: { ...(prev.classEquipmentLoadouts?.sword_dancer ?? {}) },
      skald: { ...(prev.classEquipmentLoadouts?.skald ?? {}) },
    };
    currentEquipLoadouts[prev.archetype] = { ...(prev.equippedSlots ?? {}) };

    const nextSlots: Partial<Record<EquipmentSlot, string>> = {};
    const savedTargetSlots = currentEquipLoadouts[archetype] ?? {};
    const fallbackSlots = prev.equippedSlots ?? {};

    const targetAscId = prev.classAscensions?.[archetype] ?? null;

    // Restore saved target-archetype gear first, then inherit class-compatible gear (preferring native class affinity on Weapon/Off-Hand when unconfigured)
    for (const [isSavedTarget, candidateMap] of [
      [false, fallbackSlots],
      [true, savedTargetSlots],
    ] as const) {
      for (const [slotKey, instId] of Object.entries(candidateMap) as [
        EquipmentSlot,
        string | undefined
      ][]) {
        if (!instId) continue;
        const inst = prev.lootInventory.find((i) => i.instanceId === instId);
        const tpl = inst ? resolveLootInstanceTemplate(inst) : undefined;
        if (
          tpl &&
          canEquipTemplateInSlot(tpl, slotKey, targetAscId) &&
          isItemUsableByClass(tpl, archetype, targetAscId) &&
          (isSavedTarget ||
            (slotKey !== 'Weapon' && slotKey !== 'Off-Hand') ||
            hasNativeClassAffinity(tpl, archetype, targetAscId))
        ) {
          nextSlots[slotKey] = instId;
        }
      }
    }
    // If switching to an archetype with an empty Weapon slot, equip a usable Weapon from inventory (preferring native class affinity)
    if (!nextSlots.Weapon) {
      const preferredRogueBow =
        archetype === 'rogue'
          ? prev.lootInventory.find((i) => {
              const t = resolveLootInstanceTemplate(i);
              return (
                t &&
                t.slot === 'Weapon' &&
                isBowWeapon(t) &&
                i.instanceId !== nextSlots['Off-Hand'] &&
                isItemUsableByClass(t, archetype, targetAscId)
              );
            })
          : undefined;
      const preferredMonkStaff =
        archetype === 'monk'
          ? prev.lootInventory.find((i) => {
              const t = resolveLootInstanceTemplate(i);
              return (
                t &&
                t.slot === 'Weapon' &&
                isQuarterstaffWeapon(t) &&
                i.instanceId !== nextSlots['Off-Hand'] &&
                isItemUsableByClass(t, archetype, targetAscId)
              );
            })
          : undefined;
      const nativeWeapon = prev.lootInventory.find((i) => {
        const t = resolveLootInstanceTemplate(i);
        return (
          t &&
          t.slot === 'Weapon' &&
          i.instanceId !== nextSlots['Off-Hand'] &&
          hasNativeClassAffinity(t, archetype, targetAscId) &&
          isItemUsableByClass(t, archetype, targetAscId)
        );
      });
      const usableWeapon =
        preferredRogueBow ??
        preferredMonkStaff ??
        nativeWeapon ??
        prev.lootInventory.find((i) => {
          const t = resolveLootInstanceTemplate(i);
          return (
            t &&
            t.slot === 'Weapon' &&
            i.instanceId !== nextSlots['Off-Hand'] &&
            isItemUsableByClass(t, archetype, targetAscId)
          );
        });
      if (usableWeapon) {
        nextSlots.Weapon = usableWeapon.instanceId;
      }
    }
    if (archetype === 'rogue' && !nextSlots['Off-Hand']) {
      const usableQuiver = prev.lootInventory.find((i) => {
        const t = resolveLootInstanceTemplate(i);
        return (
          t &&
          t.slot === 'Off-Hand' &&
          isQuiverOffHand(t) &&
          isItemUsableByClass(t, archetype, targetAscId)
        );
      });
      if (usableQuiver) {
        nextSlots['Off-Hand'] = usableQuiver.instanceId;
      }
    }
    if (nextSlots.Weapon) {
      const wInst = prev.lootInventory.find((i) => i.instanceId === nextSlots.Weapon);
      const wTpl = wInst ? resolveLootInstanceTemplate(wInst) : undefined;
      const offInst = nextSlots['Off-Hand']
        ? prev.lootInventory.find((i) => i.instanceId === nextSlots['Off-Hand'])
        : undefined;
      const offTpl = offInst ? resolveLootInstanceTemplate(offInst) : undefined;
      const isBerserkerTarget = targetAscId === 'warrior_berserker';
      if (
        (!isBerserkerTarget && isTwoHandedWeapon(wTpl)) ||
        nextSlots['Off-Hand'] === nextSlots.Weapon ||
        (offTpl && !canPairOffHandWithWeapon(wTpl, offTpl, targetAscId))
      ) {
        delete nextSlots['Off-Hand'];
      }
    }
    currentEquipLoadouts[archetype] = nextSlots;

    const defaultSkillByArch: Record<ArchetypeId, string> = DEFAULT_STARTER_SKILL_BY_ARCHETYPE;
    const currentLoadouts: Record<ArchetypeId, string[]> = {
      warrior: [...(prev.classSkillLoadouts?.warrior ?? getLineageDefaultSkillKit('warrior'))],
      mage: [...(prev.classSkillLoadouts?.mage ?? getLineageDefaultSkillKit('mage'))],
      rogue: [...(prev.classSkillLoadouts?.rogue ?? getLineageDefaultSkillKit('rogue'))],
      warden: [...(prev.classSkillLoadouts?.warden ?? getLineageDefaultSkillKit('warden'))],
      blood_mage: [...(prev.classSkillLoadouts?.blood_mage ?? getLineageDefaultSkillKit('blood_mage'))],

      exorcist: [...(prev.classSkillLoadouts?.exorcist ?? getLineageDefaultSkillKit('exorcist'))],
      shadowmancer: [...(prev.classSkillLoadouts?.shadowmancer ?? getLineageDefaultSkillKit('shadowmancer'))],
      monk: [...(prev.classSkillLoadouts?.monk ?? MONK_STARTER_SKILL_KIT)],
      sword_dancer: [...(prev.classSkillLoadouts?.sword_dancer ?? SWORD_DANCER_STARTER_SKILL_KIT)],
      skald: [...(prev.classSkillLoadouts?.skald ?? getLineageDefaultSkillKit('skald'))],
    };
    currentLoadouts[prev.archetype] = prev.equippedActiveSkillIds ?? [];

    const activeSpecForTarget = getEquippedSpecialisation({
      tier: maxT,
      equippedSpecialisationId: prev.equippedSpecialisationId,
      unlockedSpecialisationIds: prev.unlockedSpecialisationIds,
    });
    const nextEquippedSpecId = activeSpecForTarget ? activeSpecForTarget.id : null;

    const rawTargetSkills = currentLoadouts[archetype];
    const switchSkillLookup = new Map<string, (typeof SKILL_CATALOG)[number]>();
    for (const s of SKILL_CATALOG) switchSkillLookup.set(s.id, s);
    for (const s of SHOP_SKILLS) switchSkillLookup.set(s.id, s);
    for (const s of getHeroCraftedSkills(prev)) switchSkillLookup.set(s.id, s);
    for (const s of getActiveSpecialisationSkills({
      tier: maxT,
      equippedSpecialisationId: nextEquippedSpecId,
      unlockedSpecialisationIds: prev.unlockedSpecialisationIds,
    })) {
      switchSkillLookup.set(s.id, s);
    }
    const filteredTargetSkills = sanitizeEquippedActiveSkillIds({
      skillIds: rawTargetSkills,
      activeArchetype: archetype,
      activeSlotCap,
      unlockedSubClasses: prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES,
      heroLevel: prev.level,
      ascensionId: targetAscId,
      skillLookup: switchSkillLookup,
      purchasedSkillIds: prev.purchasedSkillIds,
      craftedSpellIds: prev.craftedSpellIds,
      equippedSpecialisationId: nextEquippedSpecId,
      normalizeId: normalizeLegacySkillId,
    });
    const restoredForArch =
      filteredTargetSkills.length > 0
        ? filteredTargetSkills
        : archetype === 'monk'
          ? [...MONK_STARTER_SKILL_KIT]
          : archetype === 'sword_dancer'
            ? [...SWORD_DANCER_STARTER_SKILL_KIT]
            : [defaultSkillByArch[archetype]];
    currentLoadouts[archetype] = restoredForArch;
    const swappedCount = restoredForArch.length;

    const isClassBoundSkin =
      prev.equippedSpriteSkin.startsWith('warrior_') ||
      prev.equippedSpriteSkin.startsWith('mage_') ||
      prev.equippedSpriteSkin.startsWith('rogue_') ||
      prev.equippedSpriteSkin.startsWith('warden_') ||
      prev.equippedSpriteSkin.startsWith('blood_mage_') ||
      prev.equippedSpriteSkin.startsWith('shadowmancer_') ||
      prev.equippedSpriteSkin.startsWith('monk_') ||
      prev.equippedSpriteSkin.startsWith('sword_dancer_') ||
      prev.equippedSpriteSkin.startsWith('exorcist_') ||
      prev.equippedSpriteSkin.startsWith('skald_');

    const nextSkillSupportLoadouts = saveSupportSocketsForArchetype(
      prev.classSkillSupportLoadouts,
      prev.archetype,
      prev.skillSupportSockets
    );
    const nextRestoredSupportSockets = sanitizeSkillSupportSocketMap(
      nextSkillSupportLoadouts[archetype]
    );

    const curLoom = migrateAndSanitizeAstralLoomState(prev);
    const nextOriginId = getClassOriginNodeId(archetype);
    const hasNonOriginLoomNodes = curLoom.unlockedNodeIds.some(
      (id) => !id.startsWith('origin_')
    );
    const nextLoom = sanitizeAstralLoomState(
      {
        ...curLoom,
        unlockedNodeIds: hasNonOriginLoomNodes
          ? Array.from(new Set([nextOriginId, ...curLoom.unlockedNodeIds]))
          : [nextOriginId],
        focusedNodeId: nextOriginId,
      },
      archetype
    );

    const syncedSubsForSwap = syncUnlockedMilestonesForLevel(
      prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES,
      prev.level
    );
    const nextClassSpriteSkins: Partial<Record<ArchetypeId, HeroSpriteSkinId>> = {
      ...(prev.classSpriteSkins ?? {}),
      [prev.archetype]: prev.equippedSpriteSkin,
    };
    const savedTargetSkin = nextClassSpriteSkins[archetype];
    const resolvedTargetSkin: HeroSpriteSkinId =
      savedTargetSkin &&
      (savedTargetSkin === 'class_default' ||
        isTransformationSkinUnlocked(savedTargetSkin, prev.level, syncedSubsForSwap))
        ? savedTargetSkin
        : isClassBoundSkin
          ? 'class_default'
          : prev.equippedSpriteSkin;

    const nextDraft: HeroBuildState = {
      ...prev,
      archetype,
      tier: maxT,
      ascensionId: targetAscId,
      unlockedSubClasses: syncedSubsForSwap,
      equippedPetId: canHeroUsePets(archetype) ? prev.equippedPetId : null,
      equippedSpecialisationId: nextEquippedSpecId,
      equippedSpriteSkin: resolvedTargetSkin,
      classSpriteSkins: nextClassSpriteSkins,
      equippedSlots: nextSlots,
      classEquipmentLoadouts: currentEquipLoadouts,
      classSkillLoadouts: currentLoadouts,
      equippedActiveSkillIds: restoredForArch,
      skillSupportSockets: nextRestoredSupportSockets,
      classSkillSupportLoadouts: nextSkillSupportLoadouts,
      zodiacAstralLoom: nextLoom,
      buildGuide: switchBuildGuideClass(prev.buildGuide, prev.archetype, archetype),
      inheritedSkillIds: sanitizeInheritedEchoIds(
        prev.inheritedSkillIds,
        syncedSubsForSwap
      ),
    };
    const totals = computeHeroTotalStats(nextDraft, forgeEndgameRef.current);
    const nextHero: HeroBuildState = {
      ...nextDraft,
      maxHp: totals.maxHp,
      hp: totals.maxHp,
      resource: totals.maxResource,
    };
    const nextVisualKey = SpriteManager.resolveVisualKey(nextHero);
    SpriteManager.invalidateHeroSpriteCache([prevVisualKey, nextVisualKey]);
    heroRef.current = nextHero;
    setHero(nextHero);
    persistGameState('inventory_change', nextHero);
    setWorldMessage(
      `Switched Loadout to ${ARCHETYPE_TREES[archetype].title} (${swappedCount} active skill${
        swappedCount === 1 ? '' : 's'
      } equipped).${
        !canHeroUsePets(archetype)
          ? ' Summoners cannot equip companion pets (active pet dismissed to stable).'
          : ''
      }`
    );
  };

  const handleToggleActiveSkill = (skillId: string) => {
    const prev = heroRef.current;
    const currentActive = prev.equippedActiveSkillIds ?? [];
    const maxTier = Math.max(
      prev.tier,
      getMaxUnlockedTier(prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES)
    );
    const activeSlotCap = getActiveSkillSlotCap(maxTier);

    const exists = currentActive.includes(skillId);
    let nextActive: string[];
    if (exists) {
      nextActive = currentActive.filter((id) => id !== skillId);
    } else {
      const effAscId = getEffectiveAscensionId(prev);
      const toggleSkillLookup = new Map<string, (typeof SKILL_CATALOG)[number]>();
      for (const s of SKILL_CATALOG) toggleSkillLookup.set(s.id, s);
      for (const s of SHOP_SKILLS) toggleSkillLookup.set(s.id, s);
      for (const s of getHeroCraftedSkills(prev)) toggleSkillLookup.set(s.id, s);
      for (const s of getActiveSpecialisationSkills(prev)) toggleSkillLookup.set(s.id, s);
      const targetSkillObj = toggleSkillLookup.get(skillId);
      if (!targetSkillObj) return;

      const ascBlock = isSkillForbiddenByAscension(targetSkillObj, effAscId, prev.archetype);
      if (ascBlock.forbidden) return;

      if (isSpecialisationSkillId(skillId)) {
        const activeSpec = getEquippedSpecialisation(prev);
        if (!activeSpec || !activeSpec.skillIds.includes(skillId)) return;
      }
      const shopSkill = SHOP_SKILLS.find((s) => s.id === skillId);
      if (shopSkill) {
        if (!(prev.purchasedSkillIds ?? []).includes(skillId)) {
          return;
        }
      }
      if (targetSkillObj.source === 'crafted') {
        const isOwnedCustom = (prev.customCraftedSpells ?? []).some((c) => c.id === skillId);
        if (!isOwnedCustom && !(prev.craftedSpellIds ?? []).includes(skillId)) {
          return;
        }
      }

      if (currentActive.length >= activeSlotCap) return;
      nextActive = [...currentActive, skillId];
    }

    const currentLoadouts: Record<ArchetypeId, string[]> = {
      warrior: [...(prev.classSkillLoadouts?.warrior ?? getLineageDefaultSkillKit('warrior'))],
      mage: [...(prev.classSkillLoadouts?.mage ?? getLineageDefaultSkillKit('mage'))],
      rogue: [...(prev.classSkillLoadouts?.rogue ?? getLineageDefaultSkillKit('rogue'))],
      warden: [...(prev.classSkillLoadouts?.warden ?? getLineageDefaultSkillKit('warden'))],
      blood_mage: [...(prev.classSkillLoadouts?.blood_mage ?? getLineageDefaultSkillKit('blood_mage'))],

      exorcist: [...(prev.classSkillLoadouts?.exorcist ?? getLineageDefaultSkillKit('exorcist'))],
      shadowmancer: [...(prev.classSkillLoadouts?.shadowmancer ?? getLineageDefaultSkillKit('shadowmancer'))],
      monk: [...(prev.classSkillLoadouts?.monk ?? MONK_STARTER_SKILL_KIT)],
      sword_dancer: [...(prev.classSkillLoadouts?.sword_dancer ?? SWORD_DANCER_STARTER_SKILL_KIT)],
      skald: [...(prev.classSkillLoadouts?.skald ?? getLineageDefaultSkillKit('skald'))],
    };
    currentLoadouts[prev.archetype] = nextActive;

    const nextHero: HeroBuildState = {
      ...prev,
      equippedActiveSkillIds: nextActive,
      classSkillLoadouts: currentLoadouts,
    };
    heroRef.current = nextHero;
    setHero(nextHero);
    persistGameState('inventory_change', nextHero);
  };

  const handleUpgradeSkillSoulRank = (skillId: string) => {
    const morphPool = [
      ...DRUID_MORPH_SKILLS_BY_FORM.bear,
      ...DRUID_MORPH_SKILLS_BY_FORM.dire_wolf,
      ...DRUID_MORPH_SKILLS_BY_FORM.storm_eagle,
    ];
    const targetSkill =
      SKILL_CATALOG.find((s) => s.id === skillId) ?? morphPool.find((s) => s.id === skillId);
    if (!targetSkill || !isSkillRankableWithSouls(targetSkill)) return;

    const currentRank = getSkillSoulRank(heroRef.current.skillRanks, skillId);
    const upgradeCost = getSkillRankUpgradeCost(currentRank);
    if (upgradeCost === null || currentRank >= MAX_SKILL_SOUL_RANK) {
      setWorldMessage(`${targetSkill.name} is already at Max Soul Rank (${MAX_SKILL_SOUL_RANK}/${MAX_SKILL_SOUL_RANK}).`);
      return;
    }
    if ((heroRef.current.souls ?? 0) < upgradeCost) {
      soundFx.playLockedLatch();
      setWorldMessage(
        `Need ${upgradeCost.toLocaleString()} Souls to upgrade ${targetSkill.name} to Rank ${currentRank + 1}.`
      );
      return;
    }

    soundFx.playVictory();
    setHero((prev) => {
      const rankNow = getSkillSoulRank(prev.skillRanks, skillId);
      const costNow = getSkillRankUpgradeCost(rankNow);
      if (costNow === null || rankNow >= MAX_SKILL_SOUL_RANK || (prev.souls ?? 0) < costNow) {
        return prev;
      }
      return {
        ...prev,
        souls: (prev.souls ?? 0) - costNow,
        skillRanks: {
          ...(prev.skillRanks ?? {}),
          [skillId]: rankNow + 1,
        },
      };
    });
    setWorldMessage(
      `Soul-Leveled ${targetSkill.name} to Rank ${currentRank + 1}/${MAX_SKILL_SOUL_RANK} (-${upgradeCost} Souls)!`
    );
  };

  const handleApplySkillLoadout = (
    skillIds: string[],
    targetArchetype?: ArchetypeId,
    targetAscensionId?: ClassAscensionId | null
  ) => {
    const destArch = targetArchetype ?? hero.archetype;

    soundFx.playObelisk();
    let appliedCount = 0;

    setHero((prev) => {
      const unlocked = prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES;
      const unlockedSet = new Set(unlocked);
      const maxT = computeActiveHeroTier(prev.level, destArch, unlocked);
      const maxCapTier = Math.max(maxT, getMaxUnlockedTier(unlocked));
      const activeSlotCap = getActiveSkillSlotCap(maxCapTier);

      const canUseAscensions = isEndgameAscensionUnlocked(
        prev,
        forgeEndgameRef.current,
        destArch
      );
      const resolvedAscOverride =
        canUseAscensions &&
        targetAscensionId !== undefined &&
        getAscensionDef(targetAscensionId)?.archetype === destArch
          ? targetAscensionId
          : undefined;
      const targetAscForApply = canUseAscensions
        ? resolvedAscOverride ??
          prev.classAscensions?.[destArch] ??
          (destArch === prev.archetype ? getEffectiveAscensionId(prev) : null)
        : null;
      const activeSpec = getEquippedSpecialisation({
        tier: maxT,
        equippedSpecialisationId: prev.equippedSpecialisationId,
        unlockedSpecialisationIds: prev.unlockedSpecialisationIds,
      });
      const applySkillLookup = new Map<string, (typeof SKILL_CATALOG)[number]>();
      for (const s of SKILL_CATALOG) applySkillLookup.set(s.id, s);
      for (const s of SHOP_SKILLS) applySkillLookup.set(s.id, s);
      for (const s of getHeroCraftedSkills(prev)) applySkillLookup.set(s.id, s);
      for (const s of getActiveSpecialisationSkills({
        tier: maxT,
        equippedSpecialisationId: prev.equippedSpecialisationId,
        unlockedSpecialisationIds: prev.unlockedSpecialisationIds,
      })) {
        applySkillLookup.set(s.id, s);
      }

      const deduped = sanitizeEquippedActiveSkillIds({
        skillIds,
        activeArchetype: destArch,
        activeSlotCap,
        unlockedSubClasses: unlocked,
        heroLevel: prev.level,
        ascensionId: targetAscForApply,
        skillLookup: applySkillLookup,
        purchasedSkillIds: prev.purchasedSkillIds,
        craftedSpellIds: prev.craftedSpellIds,
        equippedSpecialisationId: activeSpec?.id ?? null,
        normalizeId: normalizeLegacySkillId,
      });
      appliedCount = deduped.length;

      const currentLoadouts: Record<ArchetypeId, string[]> = {
        warrior: [...(prev.classSkillLoadouts?.warrior ?? getLineageDefaultSkillKit('warrior'))],
        mage: [...(prev.classSkillLoadouts?.mage ?? getLineageDefaultSkillKit('mage'))],
        rogue: [...(prev.classSkillLoadouts?.rogue ?? getLineageDefaultSkillKit('rogue'))],
        warden: [...(prev.classSkillLoadouts?.warden ?? getLineageDefaultSkillKit('warden'))],
        blood_mage: [...(prev.classSkillLoadouts?.blood_mage ?? getLineageDefaultSkillKit('blood_mage'))],

        exorcist: [...(prev.classSkillLoadouts?.exorcist ?? getLineageDefaultSkillKit('exorcist'))],
        shadowmancer: [...(prev.classSkillLoadouts?.shadowmancer ?? getLineageDefaultSkillKit('shadowmancer'))],
        monk: [...(prev.classSkillLoadouts?.monk ?? MONK_STARTER_SKILL_KIT)],
        sword_dancer: [...(prev.classSkillLoadouts?.sword_dancer ?? SWORD_DANCER_STARTER_SKILL_KIT)],
        skald: [...(prev.classSkillLoadouts?.skald ?? getLineageDefaultSkillKit('skald'))],
      };
      currentLoadouts[prev.archetype] = prev.equippedActiveSkillIds ?? [];
      currentLoadouts[destArch] = deduped;

      if (destArch === prev.archetype) {
        const updatedClassAscensions =
          resolvedAscOverride && prev.classAscensions?.[destArch] !== resolvedAscOverride
            ? { ...(prev.classAscensions ?? {}), [destArch]: resolvedAscOverride }
            : prev.classAscensions;
        const baseNext: HeroBuildState = {
          ...prev,
          classAscensions: updatedClassAscensions,
          ascensionId: targetAscForApply,
          equippedPetId: canHeroUsePets(destArch) ? prev.equippedPetId : null,
          equippedActiveSkillIds: deduped,
          classSkillLoadouts: currentLoadouts,
        };
        if (resolvedAscOverride && prev.classAscensions?.[destArch] !== resolvedAscOverride) {
          return applyAscensionToHeroState(baseNext, resolvedAscOverride);
        }
        return baseNext;
      }

      const currentEquipLoadouts: Record<ArchetypeId, Partial<Record<EquipmentSlot, string>>> = {
        warrior: { ...(prev.classEquipmentLoadouts?.warrior ?? {}) },
        mage: { ...(prev.classEquipmentLoadouts?.mage ?? {}) },
        rogue: { ...(prev.classEquipmentLoadouts?.rogue ?? {}) },
        warden: { ...(prev.classEquipmentLoadouts?.warden ?? {}) },
        blood_mage: { ...(prev.classEquipmentLoadouts?.blood_mage ?? {}) },
        exorcist: { ...(prev.classEquipmentLoadouts?.exorcist ?? {}) },
        shadowmancer: { ...(prev.classEquipmentLoadouts?.shadowmancer ?? {}) },
        monk: { ...(prev.classEquipmentLoadouts?.monk ?? {}) },
        sword_dancer: { ...(prev.classEquipmentLoadouts?.sword_dancer ?? {}) },
        skald: { ...(prev.classEquipmentLoadouts?.skald ?? {}) },
      };
      currentEquipLoadouts[prev.archetype] = { ...(prev.equippedSlots ?? {}) };
      const nextSlots: Partial<Record<EquipmentSlot, string>> = {};
      const targetAscId = targetAscForApply;
      const savedTargetSlots = currentEquipLoadouts[destArch] ?? {};
      for (const [isSavedTarget, candidateMap] of [
        [false, prev.equippedSlots ?? {}],
        [true, savedTargetSlots],
      ] as const) {
        for (const [slotKey, instId] of Object.entries(candidateMap) as [
          EquipmentSlot,
          string | undefined
        ][]) {
          if (!instId) continue;
          const inst = prev.lootInventory.find((i) => i.instanceId === instId);
          const tpl = inst ? resolveLootInstanceTemplate(inst) : undefined;
          if (
            tpl &&
            canEquipTemplateInSlot(tpl, slotKey, targetAscId) &&
            isItemUsableByClass(tpl, destArch, targetAscId) &&
            (isSavedTarget ||
              (slotKey !== 'Weapon' && slotKey !== 'Off-Hand') ||
              hasNativeClassAffinity(tpl, destArch, targetAscId))
          ) {
            nextSlots[slotKey] = instId;
          }
        }
      }
      if (!nextSlots.Weapon) {
        const preferredRogueBow =
          destArch === 'rogue'
            ? prev.lootInventory.find((i) => {
                const t = resolveLootInstanceTemplate(i);
                return (
                  t &&
                  t.slot === 'Weapon' &&
                  isBowWeapon(t) &&
                  i.instanceId !== nextSlots['Off-Hand'] &&
                  isItemUsableByClass(t, destArch, targetAscId)
                );
              })
            : undefined;
        const preferredMonkStaff =
          destArch === 'monk'
            ? prev.lootInventory.find((i) => {
                const t = resolveLootInstanceTemplate(i);
                return (
                  t &&
                  t.slot === 'Weapon' &&
                  isQuarterstaffWeapon(t) &&
                  i.instanceId !== nextSlots['Off-Hand'] &&
                  isItemUsableByClass(t, destArch, targetAscId)
                );
              })
            : undefined;
        const nativeWeapon = prev.lootInventory.find((i) => {
          const t = resolveLootInstanceTemplate(i);
          return (
            t &&
            t.slot === 'Weapon' &&
            i.instanceId !== nextSlots['Off-Hand'] &&
            hasNativeClassAffinity(t, destArch, targetAscId) &&
            isItemUsableByClass(t, destArch, targetAscId)
          );
        });
        const usableWeapon =
          preferredRogueBow ??
          preferredMonkStaff ??
          nativeWeapon ??
          prev.lootInventory.find((i) => {
            const t = resolveLootInstanceTemplate(i);
            return (
              t &&
              t.slot === 'Weapon' &&
              i.instanceId !== nextSlots['Off-Hand'] &&
              isItemUsableByClass(t, destArch, targetAscId)
            );
          });
        if (usableWeapon) nextSlots.Weapon = usableWeapon.instanceId;
      }
      if (nextSlots.Weapon) {
        const wInst = prev.lootInventory.find((i) => i.instanceId === nextSlots.Weapon);
        const wTpl = wInst ? resolveLootInstanceTemplate(wInst) : undefined;
        const offInst = nextSlots['Off-Hand']
          ? prev.lootInventory.find((i) => i.instanceId === nextSlots['Off-Hand'])
          : undefined;
        const offTpl = offInst ? resolveLootInstanceTemplate(offInst) : undefined;
        const isBerserkerTarget = targetAscId === 'warrior_berserker';
        if (
          (!isBerserkerTarget && isTwoHandedWeapon(wTpl)) ||
          nextSlots['Off-Hand'] === nextSlots.Weapon ||
          (offTpl && !canPairOffHandWithWeapon(wTpl, offTpl, targetAscId))
        ) {
          delete nextSlots['Off-Hand'];
        }
      }
      currentEquipLoadouts[destArch] = nextSlots;

      const isClassBoundSkin =
        prev.equippedSpriteSkin.startsWith('warrior_') ||
        prev.equippedSpriteSkin.startsWith('mage_') ||
        prev.equippedSpriteSkin.startsWith('rogue_') ||
        prev.equippedSpriteSkin.startsWith('warden_') ||
        prev.equippedSpriteSkin.startsWith('blood_mage_') ||
        prev.equippedSpriteSkin.startsWith('shadowmancer_') ||
        prev.equippedSpriteSkin.startsWith('monk_') ||
        prev.equippedSpriteSkin.startsWith('sword_dancer_') ||
        prev.equippedSpriteSkin.startsWith('exorcist_') ||
        prev.equippedSpriteSkin.startsWith('skald_');

      const nextSkillSupportLoadouts = saveSupportSocketsForArchetype(
        prev.classSkillSupportLoadouts,
        prev.archetype,
        prev.skillSupportSockets
      );
      const nextRestoredSupportSockets =
        destArch === prev.archetype
          ? sanitizeSkillSupportSocketMap(prev.skillSupportSockets)
          : sanitizeSkillSupportSocketMap(nextSkillSupportLoadouts[destArch]);

      const curLoom = migrateAndSanitizeAstralLoomState(prev);
      const nextOriginId = getClassOriginNodeId(destArch);
      const hasNonOriginLoomNodes = curLoom.unlockedNodeIds.some(
        (id) => !id.startsWith('origin_')
      );
      const nextLoom =
        destArch === prev.archetype
          ? curLoom
          : sanitizeAstralLoomState(
              {
                ...curLoom,
                unlockedNodeIds: hasNonOriginLoomNodes
                  ? Array.from(new Set([nextOriginId, ...curLoom.unlockedNodeIds]))
                  : [nextOriginId],
                focusedNodeId: nextOriginId,
              },
              destArch
            );

      const syncedSubsForApply = syncUnlockedMilestonesForLevel(
        prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES,
        prev.level
      );
      const nextClassSpriteSkins: Partial<Record<ArchetypeId, HeroSpriteSkinId>> = {
        ...(prev.classSpriteSkins ?? {}),
        [prev.archetype]: prev.equippedSpriteSkin,
      };
      const savedDestSkin = nextClassSpriteSkins[destArch];
      const resolvedDestSkin: HeroSpriteSkinId =
        destArch === prev.archetype
          ? prev.equippedSpriteSkin
          : savedDestSkin &&
              (savedDestSkin === 'class_default' ||
                isTransformationSkinUnlocked(savedDestSkin, prev.level, syncedSubsForApply))
            ? savedDestSkin
            : isClassBoundSkin
              ? 'class_default'
              : prev.equippedSpriteSkin;

      const nextHero: HeroBuildState = {
        ...prev,
        archetype: destArch,
        tier: maxT,
        unlockedSubClasses: syncedSubsForApply,
        classAscensions:
          resolvedAscOverride
            ? { ...(prev.classAscensions ?? {}), [destArch]: resolvedAscOverride }
            : prev.classAscensions,
        ascensionId: targetAscId,
        equippedPetId: canHeroUsePets(destArch) ? prev.equippedPetId : null,
        equippedSpecialisationId: activeSpec ? activeSpec.id : null,
        equippedSpriteSkin: resolvedDestSkin,
        classSpriteSkins: nextClassSpriteSkins,
        equippedSlots: nextSlots,
        classEquipmentLoadouts: currentEquipLoadouts,
        classSkillLoadouts: currentLoadouts,
        equippedActiveSkillIds: deduped,
        skillSupportSockets: nextRestoredSupportSockets,
        classSkillSupportLoadouts: nextSkillSupportLoadouts,
        zodiacAstralLoom: nextLoom,
        inheritedSkillIds: sanitizeInheritedEchoIds(
          prev.inheritedSkillIds,
          syncedSubsForApply
        ),
      };
      const totals = computeHeroTotalStats(nextHero, forgeEndgameRef.current);
      return {
        ...nextHero,
        maxHp: totals.maxHp,
        hp: totals.maxHp,
        resource: totals.maxResource,
      };
    });

    setWorldMessage(
      `Applied ${ARCHETYPE_TREES[destArch].title} Showcase Loadout (${appliedCount} skill${
        appliedCount === 1 ? '' : 's'
      } equipped).${
        !canHeroUsePets(destArch)
          ? ' Summoners cannot equip companion pets (active pet dismissed to stable).'
          : ''
      }`
    );
  };

  const handlePurchaseShopSkill = (skillId: string) => {
    const item = SHOP_SKILLS.find((s) => s.id === skillId);
    if (!item) return;
    const current = heroRef.current;
    const cost = item.goldCost ?? 0;
    const requirementError = !isSkillAllowedForClass(item, current.archetype)
      ? item.archetype !== 'universal'
        ? `Exclusive to ${item.archetype} lineage.`
        : `Requires ${formatSkillAllowedClasses(item)} class affinity.`
      : null;
    const purchase = executeInGamePurchase({
      sku: buildShopSku('skill', item.id),
      label: item.name,
      currency: 'gold',
      cost,
      currentBalance: current.gold,
      alreadyOwned: (current.purchasedSkillIds ?? []).includes(skillId),
      requirementError,
    });
    if (!purchase.ok) return;

    const shopTheme = BIOME_SPELL_SHOPS[activeShopBiome ?? currentBiome.id] ?? BIOME_SPELL_SHOPS.uk;
    let autoEquipped = false;

    setHero((prev) => {
      const owned = prev.purchasedSkillIds ?? [];
      if (owned.includes(skillId) || prev.gold < cost) return prev;
      const nextOwned = [...owned, skillId];
      const maxTier = Math.max(
        prev.tier,
        getMaxUnlockedTier(prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES)
      );
      const activeSlotCap = getActiveSkillSlotCap(maxTier);
      const currentActive = prev.equippedActiveSkillIds ?? [];
      let nextActive = currentActive;
      if (currentActive.length < activeSlotCap && !currentActive.includes(skillId)) {
        nextActive = [...currentActive, skillId];
        autoEquipped = true;
      }

      const currentLoadouts: Record<ArchetypeId, string[]> = {
        warrior: [...(prev.classSkillLoadouts?.warrior ?? getLineageDefaultSkillKit('warrior'))],
        mage: [...(prev.classSkillLoadouts?.mage ?? getLineageDefaultSkillKit('mage'))],
        rogue: [...(prev.classSkillLoadouts?.rogue ?? getLineageDefaultSkillKit('rogue'))],
        warden: [...(prev.classSkillLoadouts?.warden ?? getLineageDefaultSkillKit('warden'))],
        blood_mage: [...(prev.classSkillLoadouts?.blood_mage ?? getLineageDefaultSkillKit('blood_mage'))],

        exorcist: [...(prev.classSkillLoadouts?.exorcist ?? getLineageDefaultSkillKit('exorcist'))],
        shadowmancer: [...(prev.classSkillLoadouts?.shadowmancer ?? getLineageDefaultSkillKit('shadowmancer'))],
        monk: [...(prev.classSkillLoadouts?.monk ?? MONK_STARTER_SKILL_KIT)],
        sword_dancer: [...(prev.classSkillLoadouts?.sword_dancer ?? SWORD_DANCER_STARTER_SKILL_KIT)],
        skald: [...(prev.classSkillLoadouts?.skald ?? getLineageDefaultSkillKit('skald'))],
      };
      currentLoadouts[prev.archetype] = nextActive;

      return {
        ...prev,
        gold: prev.gold - cost,
        purchasedSkillIds: nextOwned,
        equippedActiveSkillIds: nextActive,
        classSkillLoadouts: currentLoadouts,
      };
    });

    soundFx.playVictory();
    setWorldMessage(
      `Purchased "${item.name}" at ${shopTheme.shopName}!${
        autoEquipped ? ' Equipped to combat bar.' : ' Visit Skills tab to equip it.'
      }`
    );
  };

  const handleCraftSpell = (skillId: string) => {
    const spell = getCraftableSpellById(skillId);
    const recipe = getCraftableSpellRecipe(skillId);
    if (!spell || !recipe) return;

    const current = heroRef.current;
    if ((current.craftedSpellIds ?? []).includes(skillId)) {
      setWorldMessage(`"${spell.name}" is already scribed in your Grimoire.`);
      return;
    }
    if (!isSkillAllowedForClass(spell, current.archetype)) {
      soundFx.playLockedLatch();
      setWorldMessage(`Requires ${formatSkillAllowedClasses(spell)} class affinity.`);
      return;
    }
    const maxTier = Math.max(
      current.tier,
      getMaxUnlockedTier(current.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES)
    );
    if (maxTier < recipe.minTier) {
      soundFx.playLockedLatch();
      setWorldMessage(`Requires Tier ${recipe.minTier} to craft "${spell.name}".`);
      return;
    }
    if ((current.arcaneVellum ?? 0) < recipe.vellumCost) {
      soundFx.playLockedLatch();
      setWorldMessage(
        `Need ${recipe.vellumCost} ${ARCANE_VELLUM_NAME} to craft "${spell.name}" (you have ${current.arcaneVellum ?? 0}).`
      );
      return;
    }
    if (current.gold < recipe.goldCost) {
      soundFx.playLockedLatch();
      setWorldMessage(`Need ${recipe.goldCost.toLocaleString()} Gold to craft "${spell.name}".`);
      return;
    }

    let autoEquipped = false;
    setHero((prev) => {
      const owned = prev.craftedSpellIds ?? [];
      if (owned.includes(skillId)) return prev;
      if ((prev.arcaneVellum ?? 0) < recipe.vellumCost || prev.gold < recipe.goldCost) return prev;
      const nextCrafted = [...owned, skillId];
      const tierCap = Math.max(
        prev.tier,
        getMaxUnlockedTier(prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES)
      );
      const activeSlotCap = getActiveSkillSlotCap(tierCap);
      const currentActive = prev.equippedActiveSkillIds ?? [];
      const effAscId = getEffectiveAscensionId(prev);
      const ascBlock = isSkillForbiddenByAscension(spell, effAscId, prev.archetype);
      let nextActive = currentActive;
      if (!ascBlock.forbidden && currentActive.length < activeSlotCap && !currentActive.includes(skillId)) {
        nextActive = [...currentActive, skillId];
        autoEquipped = true;
      }

      const currentLoadouts: Record<ArchetypeId, string[]> = {
        warrior: [...(prev.classSkillLoadouts?.warrior ?? getLineageDefaultSkillKit('warrior'))],
        mage: [...(prev.classSkillLoadouts?.mage ?? getLineageDefaultSkillKit('mage'))],
        rogue: [...(prev.classSkillLoadouts?.rogue ?? getLineageDefaultSkillKit('rogue'))],
        warden: [...(prev.classSkillLoadouts?.warden ?? getLineageDefaultSkillKit('warden'))],
        blood_mage: [...(prev.classSkillLoadouts?.blood_mage ?? getLineageDefaultSkillKit('blood_mage'))],
        exorcist: [...(prev.classSkillLoadouts?.exorcist ?? getLineageDefaultSkillKit('exorcist'))],
        shadowmancer: [...(prev.classSkillLoadouts?.shadowmancer ?? getLineageDefaultSkillKit('shadowmancer'))],
        monk: [...(prev.classSkillLoadouts?.monk ?? MONK_STARTER_SKILL_KIT)],
        sword_dancer: [...(prev.classSkillLoadouts?.sword_dancer ?? SWORD_DANCER_STARTER_SKILL_KIT)],
        skald: [...(prev.classSkillLoadouts?.skald ?? getLineageDefaultSkillKit('skald'))],
      };
      currentLoadouts[prev.archetype] = nextActive;

      return {
        ...prev,
        gold: prev.gold - recipe.goldCost,
        arcaneVellum: Math.max(0, (prev.arcaneVellum ?? 0) - recipe.vellumCost),
        craftedSpellIds: nextCrafted,
        equippedActiveSkillIds: nextActive,
        classSkillLoadouts: currentLoadouts,
      };
    });

    soundFx.playVictory();
    setWorldMessage(
      `Scribed "${spell.name}" (-${recipe.vellumCost} ${ARCANE_VELLUM_NAME}, -${recipe.goldCost.toLocaleString()} G)!${
        autoEquipped ? ' Equipped to combat bar.' : ' Visit Skills tab to equip it.'
      }`
    );
  };

  const handleForgeCustomSpell = (input: CustomSpellForgeInput) => {
    const current = heroRef.current;
    const parts = current.spellCraftParts ?? {};
    const needed: Partial<Record<SpellCraftPartId, number>> = {};
    needed[input.core1Id] = (needed[input.core1Id] ?? 0) + 1;
    needed[input.core2Id] = (needed[input.core2Id] ?? 0) + 1;
    needed[input.stoneId] = (needed[input.stoneId] ?? 0) + 1;
    needed[input.inscriptionId] = (needed[input.inscriptionId] ?? 0) + 1;
    needed[input.catalystId] = (needed[input.catalystId] ?? 0) + 1;

    for (const [partId, reqQty] of Object.entries(needed)) {
      const ownedQty = parts[partId as SpellCraftPartId] ?? 0;
      if (ownedQty < (reqQty ?? 0)) {
        const partMeta = SPELL_CRAFT_PART_BY_ID[partId as SpellCraftPartId];
        soundFx.playLockedLatch();
        setWorldMessage(
          `Need ${reqQty}x ${partMeta?.name ?? partId} to forge (you have ${ownedQty}).`
        );
        return;
      }
    }

    const forgedTier = Math.max(
      1,
      Math.min(
        10,
        Math.max(
          current.tier,
          getMaxUnlockedTier(current.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES)
        )
      )
    );
    const trimmedName = input.name?.trim().slice(0, 42);
    const recipe: CustomCraftedSpellRecipe = {
      id: `custom_forge_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name:
        trimmedName && trimmedName.length > 0
          ? trimmedName
          : generateDefaultCraftedSpellName({
              core1Id: input.core1Id,
              core2Id: input.core2Id,
              stoneId: input.stoneId,
              inscriptionId: input.inscriptionId,
              catalystId: input.catalystId,
            }),
      core1Id: input.core1Id,
      core2Id: input.core2Id,
      stoneId: input.stoneId,
      inscriptionId: input.inscriptionId,
      catalystId: input.catalystId,
      forgedAtTier: forgedTier,
      createdAt: Date.now(),
    };
    const compiledSkill = compileCustomCraftedSpell(recipe);

    let autoEquipped = false;
    setHero((prev) => {
      const prevParts = prev.spellCraftParts ?? {};
      for (const [partId, reqQty] of Object.entries(needed)) {
        if ((prevParts[partId as SpellCraftPartId] ?? 0) < (reqQty ?? 0)) {
          return prev;
        }
      }
      const nextParts: Partial<Record<SpellCraftPartId, number>> = { ...prevParts };
      for (const [partId, reqQty] of Object.entries(needed)) {
        const remaining = Math.max(
          0,
          (nextParts[partId as SpellCraftPartId] ?? 0) - (reqQty ?? 0)
        );
        if (remaining > 0) {
          nextParts[partId as SpellCraftPartId] = remaining;
        } else {
          delete nextParts[partId as SpellCraftPartId];
        }
      }

      const nextCustomSpells = [...(prev.customCraftedSpells ?? []), recipe];
      const nextCraftedIds = Array.from(new Set([...(prev.craftedSpellIds ?? []), recipe.id]));
      const tierCap = Math.max(
        prev.tier,
        getMaxUnlockedTier(prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES)
      );
      const activeSlotCap = getActiveSkillSlotCap(tierCap);
      const currentActive = prev.equippedActiveSkillIds ?? [];
      let nextActive = currentActive;
      if (currentActive.length < activeSlotCap && !currentActive.includes(recipe.id)) {
        nextActive = [...currentActive, recipe.id];
        autoEquipped = true;
      }

      const currentLoadouts: Record<ArchetypeId, string[]> = {
        warrior: [...(prev.classSkillLoadouts?.warrior ?? getLineageDefaultSkillKit('warrior'))],
        mage: [...(prev.classSkillLoadouts?.mage ?? getLineageDefaultSkillKit('mage'))],
        rogue: [...(prev.classSkillLoadouts?.rogue ?? getLineageDefaultSkillKit('rogue'))],
        warden: [...(prev.classSkillLoadouts?.warden ?? getLineageDefaultSkillKit('warden'))],
        blood_mage: [...(prev.classSkillLoadouts?.blood_mage ?? getLineageDefaultSkillKit('blood_mage'))],
        exorcist: [...(prev.classSkillLoadouts?.exorcist ?? getLineageDefaultSkillKit('exorcist'))],
        shadowmancer: [...(prev.classSkillLoadouts?.shadowmancer ?? getLineageDefaultSkillKit('shadowmancer'))],
        monk: [...(prev.classSkillLoadouts?.monk ?? MONK_STARTER_SKILL_KIT)],
        sword_dancer: [...(prev.classSkillLoadouts?.sword_dancer ?? SWORD_DANCER_STARTER_SKILL_KIT)],
        skald: [...(prev.classSkillLoadouts?.skald ?? getLineageDefaultSkillKit('skald'))],
      };
      currentLoadouts[prev.archetype] = nextActive;

      return {
        ...prev,
        spellCraftParts: nextParts,
        customCraftedSpells: nextCustomSpells,
        craftedSpellIds: nextCraftedIds,
        equippedActiveSkillIds: nextActive,
        classSkillLoadouts: currentLoadouts,
      };
    });

    soundFx.playVictory();
    setWorldMessage(
      `Forged "${compiledSkill.name}" (${compiledSkill.customScalingStat === 'atk' ? 'ATK Skill' : 'MAG Spell'})!${
        autoEquipped ? ' Equipped to combat bar.' : ' Visit Skills tab to equip it.'
      }`
    );
  };

  const handlePurchaseProvision = (provisionId: VendorProvisionId, goldCost: number) => {
    const current = heroRef.current;
    const labelByProvision: Record<VendorProvisionId, string> = {
      cleansing_potion: 'Cleansing Potion',
      torch: 'Exploration Torch (+3% View Distance · 30m)',
      view_potion: 'View Distance Potion (+20% View Distance · 30m)',
      boss_rune: 'Boss Summoning Rune',
      health_potion: 'Reed-Honey Health Draught',
      firepike: 'Firepike (+10% Passive View Distance Weapon)',
    };
    const alreadyOwned =
      provisionId === 'firepike' &&
      (current.lootInventory ?? []).some((i) => i.templateId === 'weapon_firepike');

    const purchase = executeInGamePurchase({
      sku: buildShopSku('provision', provisionId),
      label: labelByProvision[provisionId],
      currency: 'gold',
      cost: goldCost,
      currentBalance: current.gold,
      alreadyOwned,
    });
    if (!purchase.ok) return;

    soundFx.playVictory();
    setHero((prev) => {
      if (prev.gold < goldCost) return prev;
      const nextGold = prev.gold - goldCost;
      if (provisionId === 'cleansing_potion') {
        return {
          ...prev,
          gold: nextGold,
          cleansingPotions: (prev.cleansingPotions ?? 0) + 1,
        };
      }
      if (provisionId === 'torch') {
        return {
          ...prev,
          gold: nextGold,
          torches: (prev.torches ?? 0) + 1,
        };
      }
      if (provisionId === 'view_potion') {
        return {
          ...prev,
          gold: nextGold,
          viewDistancePotions: (prev.viewDistancePotions ?? 0) + 1,
        };
      }
      if (provisionId === 'boss_rune') {
        return {
          ...prev,
          gold: nextGold,
          bossRunes: (prev.bossRunes ?? 0) + 1,
        };
      }
      if (provisionId === 'health_potion') {
        return {
          ...prev,
          gold: nextGold,
          potions: prev.potions + 1,
        };
      }
      if (provisionId === 'firepike') {
        if ((prev.lootInventory ?? []).some((i) => i.templateId === 'weapon_firepike')) {
          return prev;
        }
        const firepikeInst: LootItemInstance = {
          instanceId: `vendor-firepike-${Date.now()}`,
          templateId: 'weapon_firepike',
          acquiredAtTurnOrTime: Date.now(),
        };
        return {
          ...prev,
          gold: nextGold,
          lootInventory: [firepikeInst, ...(prev.lootInventory ?? [])],
        };
      }
      return prev;
    });

    setWorldMessage(`Purchased ${labelByProvision[provisionId]} from regional vendor!`);
  };

  const handlePurchasePet = (petId: string) => {
    const pet = getPetById(petId);
    if (!pet || typeof pet.shopPriceGold !== 'number') return;
    const current = heroRef.current;
    const cost = pet.shopPriceGold;
    const purchase = executeInGamePurchase({
      sku: buildShopSku('pet', pet.id),
      label: pet.name,
      currency: 'gold',
      cost,
      currentBalance: current.gold,
      alreadyOwned: (current.ownedPetIds ?? []).includes(petId),
      requirementError: pet.tier > current.tier ? `Requires Tier ${pet.tier}.` : null,
    });
    if (!purchase.ok) return;

    const shopTheme = BIOME_SPELL_SHOPS[activeShopBiome ?? currentBiome.id] ?? BIOME_SPELL_SHOPS.uk;
    let autoEquipped = false;
    let summonerBlockedEquip = false;

    setHero((prev) => {
      const owned = prev.ownedPetIds ?? [];
      if (owned.includes(petId) || prev.gold < cost) return prev;
      const canUse = canHeroUsePets(prev.archetype);
      if (!canUse) summonerBlockedEquip = true;
      const shouldAutoEquip = canUse && !prev.equippedPetId;
      if (shouldAutoEquip) autoEquipped = true;
      return {
        ...prev,
        gold: prev.gold - cost,
        ownedPetIds: [...owned, petId],
        equippedPetId: shouldAutoEquip ? petId : canUse ? prev.equippedPetId : null,
      };
    });

    soundFx.playVictory();
    setWorldMessage(
      `Adopted [${pet.rarity}] ${pet.name} (${PET_TYPE_META[pet.petType].label}) at ${shopTheme.shopName}!${
        autoEquipped
          ? ' Equipped at your side.'
          : summonerBlockedEquip
            ? ' Saved in Player → Pets (Summoners cannot equip pets).'
            : ' Manage in Player → Pets.'
      }`
    );
  };

  const handleEquipPet = (petId: string | null) => {
    if (petId === null) {
      setHero((prev) => ({ ...prev, equippedPetId: null }));
      setWorldMessage('Dismissed active pet back to your Sanctuary stable.');
      return;
    }
    if (!canHeroUsePets(heroRef.current.archetype)) {
      setHero((prev) => (prev.equippedPetId ? { ...prev, equippedPetId: null } : prev));
      setWorldMessage(
        'Summoners (Warden) cannot equip companion pets — switch to another class to bring a pet into battle.'
      );
      return;
    }
    const pet = getPetById(petId);
    if (!pet) return;
    let equippedOk = false;
    setHero((prev) => {
      if (!canHeroUsePets(prev.archetype)) {
        return prev.equippedPetId ? { ...prev, equippedPetId: null } : prev;
      }
      const owned = prev.ownedPetIds ?? [];
      if (!owned.includes(petId)) return prev;
      equippedOk = true;
      return {
        ...prev,
        equippedPetId: petId,
      };
    });
    if (equippedOk) {
      const displayName = getPetDisplayName(pet, hero.petCustomNames);
      soundFx.playObelisk();
      setWorldMessage(
        `Equipped [${pet.rarity}] ${displayName} (${PET_TYPE_META[pet.petType].label} · ${pet.blockChancePct}% Block).`
      );
    }
  };

  const handleRenamePet = (petId: string, customName: string) => {
    const pet = getPetById(petId);
    if (!pet) return;
    const cleanName = sanitizePetCustomName(customName);
    let updated = false;
    setHero((prev) => {
      const owned = prev.ownedPetIds ?? [];
      if (!owned.includes(petId)) return prev;
      updated = true;
      const nextMap = { ...(prev.petCustomNames ?? {}) };
      if (!cleanName || cleanName === pet.name) {
        delete nextMap[petId];
      } else {
        nextMap[petId] = cleanName;
      }
      return {
        ...prev,
        petCustomNames: nextMap,
      };
    });
    if (updated) {
      soundFx.playObelisk();
      if (!cleanName || cleanName === pet.name) {
        setWorldMessage(`Restored ${pet.name}'s original species name.`);
      } else {
        setWorldMessage(`Renamed [${pet.rarity}] ${pet.name} to "${cleanName}".`);
      }
    }
  };

  const handleToggleInheritedSkill = (echoId: string) => {
    setHero((prev) => {
      const unlocked = prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES;
      const maxEchoSlots = getMaxEchoSlots();
      const echo = ANCESTRAL_ECHO_CATALOG.find((e) => e.id === echoId);
      if (!echo || !isAncestralFragmentUnlocked(echo, unlocked)) return prev;

      const currentValid = sanitizeInheritedEchoIds(prev.inheritedSkillIds, unlocked);
      const exists = currentValid.includes(echoId);
      if (exists) {
        if (currentValid.length <= 1) return prev;
        return { ...prev, inheritedSkillIds: currentValid.filter((id) => id !== echoId) };
      }
      if (currentValid.length >= maxEchoSlots) {
        return { ...prev, inheritedSkillIds: [currentValid[0], echoId] };
      }
      return { ...prev, inheritedSkillIds: [...currentValid, echoId] };
    });
  };

  const handleSetEchoSlot = (slotIndex: 0 | 1, echoId: string | 'swap') => {
    setHero((prev) => {
      const unlocked = prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES;
      const current = sanitizeInheritedEchoIds(prev.inheritedSkillIds, unlocked);
      if (current.length < 2) return prev;
      if (echoId === 'swap') {
        soundFx.playObelisk();
        return { ...prev, inheritedSkillIds: [current[1], current[0]] };
      }
      const frag = ANCESTRAL_ECHO_CATALOG.find((e) => e.id === echoId);
      if (!frag || !isAncestralFragmentUnlocked(frag, unlocked)) return prev;

      const otherIndex: 0 | 1 = slotIndex === 0 ? 1 : 0;
      const next: [string, string] = [current[0], current[1]];
      if (next[otherIndex] === echoId) {
        // Keep Slot A and Slot B distinct by swapping positions
        next[otherIndex] = next[slotIndex];
      }
      next[slotIndex] = echoId;
      soundFx.playObelisk();
      return { ...prev, inheritedSkillIds: next };
    });
  };

  const handleUnlockSpecialisation = (specId: string) => {
    const spec = getSpecialisationById(specId);
    if (!spec) return;
    const prev = heroRef.current;
    const prevUnlocked = prev.unlockedSpecialisationIds ?? [];
    if (prevUnlocked.includes(spec.id)) return;
    const effectiveCost = spec.soulCost;
    if (prev.tier < spec.minTier || (prev.souls ?? 0) < effectiveCost) {
      return;
    }

    soundFx.playVictory();
    const nextHero: HeroBuildState = {
      ...prev,
      souls: (prev.souls ?? 0) - effectiveCost,
      unlockedSpecialisationIds: [...prevUnlocked, spec.id],
    };
    heroRef.current = nextHero;
    setHero(nextHero);
    persistGameState('inventory_change', nextHero);
    setWorldMessage(
      `Unlocked Sub-Class Specialisation "${spec.name}"! Equip it in the Classes menu to activate its passive stats and 3 dedicated skills.`
    );
  };

  const handleEquipSpecialisation = (specId: string | null) => {
    const prev = heroRef.current;
    let nextSpecId: string | null = null;
    if (specId !== null) {
      const spec = getSpecialisationById(specId);
      if (!spec) return;
      const unlocked = (prev.unlockedSpecialisationIds ?? []).includes(spec.id);
      const meetsTier = prev.tier >= spec.minTier;
      if (!unlocked || !meetsTier) return;
      nextSpecId = spec.id;
    }
    if ((prev.equippedSpecialisationId ?? null) === specId) return;

    soundFx.playObelisk();
    const prevVisualKey = SpriteManager.resolveVisualKey(prev);
    const maxTier = Math.max(
      prev.tier,
      getMaxUnlockedTier(prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES)
    );
    const activeSlotCap = getActiveSkillSlotCap(maxTier);

    const specSkillLookup = new Map<string, (typeof SKILL_CATALOG)[number]>();
    for (const s of SKILL_CATALOG) specSkillLookup.set(s.id, s);
    for (const s of SHOP_SKILLS) specSkillLookup.set(s.id, s);
    for (const s of getHeroCraftedSkills(prev)) specSkillLookup.set(s.id, s);
    for (const s of getActiveSpecialisationSkills({
      tier: maxTier,
      equippedSpecialisationId: nextSpecId,
      unlockedSpecialisationIds: prev.unlockedSpecialisationIds,
    })) {
      specSkillLookup.set(s.id, s);
    }

    // Purge skills from any previous/inactive Specialisation and re-enforce strict class skill identity
    let nextActiveSkills = sanitizeEquippedActiveSkillIds({
      skillIds: stripInactiveSpecialisationSkills(
        prev.equippedActiveSkillIds ?? [],
        nextSpecId
      ),
      activeArchetype: prev.archetype,
      activeSlotCap,
      unlockedSubClasses: prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES,
      heroLevel: prev.level,
      ascensionId: getEffectiveAscensionId(prev),
      skillLookup: specSkillLookup,
      purchasedSkillIds: prev.purchasedSkillIds,
      craftedSpellIds: prev.craftedSpellIds,
      equippedSpecialisationId: nextSpecId,
      normalizeId: normalizeLegacySkillId,
    });

    // Auto-slot the newly equipped Specialisation's 3 dedicated skills into open Combat Bar slots
    if (nextSpecId) {
      const nextSpec = SPECIALISATION_BY_ID[nextSpecId];
      for (const sId of nextSpec.skillIds) {
        if (nextActiveSkills.length >= activeSlotCap) break;
        if (!nextActiveSkills.includes(sId)) {
          nextActiveSkills = [...nextActiveSkills, sId];
        }
      }
    }

    if (nextActiveSkills.length === 0) {
      nextActiveSkills = [DEFAULT_STARTER_SKILL_BY_ARCHETYPE[prev.archetype]];
    }

    const sanitizeArchSkills = (arch: ArchetypeId, rawIds: string[] | undefined): string[] => {
      const stripped = sanitizeEquippedActiveSkillIds({
        skillIds: stripInactiveSpecialisationSkills(
          rawIds ?? [DEFAULT_STARTER_SKILL_BY_ARCHETYPE[arch]],
          nextSpecId
        ),
        activeArchetype: arch,
        activeSlotCap,
        unlockedSubClasses: prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES,
        heroLevel: prev.level,
        ascensionId: prev.classAscensions?.[arch] ?? null,
        skillLookup: specSkillLookup,
        purchasedSkillIds: prev.purchasedSkillIds,
        craftedSpellIds: prev.craftedSpellIds,
        equippedSpecialisationId: nextSpecId,
        normalizeId: normalizeLegacySkillId,
      });
      return stripped.length > 0 ? stripped : [DEFAULT_STARTER_SKILL_BY_ARCHETYPE[arch]];
    };

    const nextClassLoadouts: Record<ArchetypeId, string[]> = {
      warrior: sanitizeArchSkills('warrior', prev.classSkillLoadouts?.warrior),
      mage: sanitizeArchSkills('mage', prev.classSkillLoadouts?.mage),
      rogue: sanitizeArchSkills('rogue', prev.classSkillLoadouts?.rogue),
      warden: sanitizeArchSkills('warden', prev.classSkillLoadouts?.warden),
      blood_mage: sanitizeArchSkills('blood_mage', prev.classSkillLoadouts?.blood_mage),

      exorcist: sanitizeArchSkills('exorcist', prev.classSkillLoadouts?.exorcist),
      shadowmancer: sanitizeArchSkills('shadowmancer', prev.classSkillLoadouts?.shadowmancer),
      monk: sanitizeArchSkills('monk', prev.classSkillLoadouts?.monk),
      sword_dancer: sanitizeArchSkills('sword_dancer', prev.classSkillLoadouts?.sword_dancer),
      skald: sanitizeArchSkills('skald', prev.classSkillLoadouts?.skald),
    };
    nextClassLoadouts[prev.archetype] = nextActiveSkills;

    const nextRecentCasts = stripInactiveSpecialisationSkills(
      prev.recentCastSkillIds ?? [],
      nextSpecId
    ).slice(0, 3);

    const draft: HeroBuildState = {
      ...prev,
      equippedSpecialisationId: nextSpecId,
      equippedActiveSkillIds: nextActiveSkills,
      classSkillLoadouts: nextClassLoadouts,
      recentCastSkillIds: nextRecentCasts,
    };
    const prevMaxRes = getHeroMaxResource(prev, forgeEndgameRef.current);
    const totals = computeHeroTotalStats(draft, forgeEndgameRef.current);
    const resDelta = Math.max(0, totals.maxResource - prevMaxRes);
    const nextHero: HeroBuildState = {
      ...draft,
      maxHp: totals.maxHp,
      hp: Math.min(totals.maxHp, Math.max(1, prev.hp + (totals.maxHp - prev.maxHp))),
      resource: Math.max(
        0,
        Math.min(totals.maxResource, (prev.resource ?? prevMaxRes) + resDelta)
      ),
    };
    const nextVisualKey = SpriteManager.resolveVisualKey(nextHero);
    SpriteManager.invalidateHeroSpriteCache([prevVisualKey, nextVisualKey]);
    heroRef.current = nextHero;
    setHero(nextHero);
    persistGameState('inventory_change', nextHero);

    if (specId) {
      const spec = getSpecialisationById(specId);
      if (spec) {
        setWorldMessage(
          `Equipped Sub-Class "${spec.name}"! Passive "${spec.passiveName}" and 3 dedicated Specialisation skills are now active.`
        );
      }
    } else {
      setWorldMessage(
        'Unequipped Sub-Class Specialisation. Previous sub-class passive stats and dedicated skills deactivated.'
      );
    }
  };

  const handleSelectMonkMastery = (branchId: MonkMasteryBranchId) => {
    const branch = MONK_MASTERY_BRANCHES.find((b) => b.id === branchId);
    if (!branch) return;
    soundFx.playObelisk();
    setHero((prev) => ({
      ...prev,
      monkMasteryBranch: branchId,
    }));
    setWorldMessage(`Monk Mastery Branch shifted to "${branch.name}": ${branch.summary}`);
  };

  const handleSelectSwordDancerMastery = (branchId: SwordDancerMasteryBranchId) => {
    const branch = SWORD_DANCER_MASTERY_BRANCHES.find((b) => b.id === branchId);
    if (!branch) return;
    soundFx.playShehaiManifest();
    setHero((prev) => ({
      ...prev,
      swordDancerMasteryBranch: branchId,
    }));
    setWorldMessage(`Ansei Mastery Branch shifted to "${branch.name}": ${branch.summary}`);
  };

  const applyAscensionToHeroState = (
    prev: HeroBuildState,
    ascId: ClassAscensionId
  ): HeroBuildState => {
    const targetArch = getAscensionDef(ascId)?.archetype ?? prev.archetype;
    const prevSlotsForTarget =
      targetArch === prev.archetype
        ? { ...(prev.equippedSlots ?? {}) }
        : { ...(prev.classEquipmentLoadouts?.[targetArch] ?? {}) };
    for (const [slotKey, instId] of Object.entries(prevSlotsForTarget) as [
      EquipmentSlot,
      string | undefined
    ][]) {
      if (!instId) continue;
      const inst = prev.lootInventory.find((i) => i.instanceId === instId);
      const tpl = inst ? resolveLootInstanceTemplate(inst) : undefined;
      if (
        !tpl ||
        !canEquipTemplateInSlot(tpl, slotKey, ascId) ||
        !isItemUsableByClass(tpl, targetArch, ascId)
      ) {
        delete prevSlotsForTarget[slotKey];
      }
    }
    const offInst = prevSlotsForTarget['Off-Hand']
      ? prev.lootInventory.find((i) => i.instanceId === prevSlotsForTarget['Off-Hand'])
      : undefined;
    const offTpl = offInst ? resolveLootInstanceTemplate(offInst) : undefined;
    if (offTpl && !canEquipTemplateInSlot(offTpl, 'Off-Hand', ascId)) {
      delete prevSlotsForTarget['Off-Hand'];
    }
    const mainInst = prevSlotsForTarget.Weapon
      ? prev.lootInventory.find((i) => i.instanceId === prevSlotsForTarget.Weapon)
      : undefined;
    const mainTpl = mainInst ? resolveLootInstanceTemplate(mainInst) : undefined;
    if (offTpl && mainTpl && !canPairOffHandWithWeapon(mainTpl, offTpl, ascId)) {
      delete prevSlotsForTarget['Off-Hand'];
    }
    const nextClassEquipLoadouts: Record<ArchetypeId, Partial<Record<EquipmentSlot, string>>> = {
      warrior: { ...(prev.classEquipmentLoadouts?.warrior ?? {}) },
      mage: { ...(prev.classEquipmentLoadouts?.mage ?? {}) },
      rogue: { ...(prev.classEquipmentLoadouts?.rogue ?? {}) },
      warden: { ...(prev.classEquipmentLoadouts?.warden ?? {}) },
      blood_mage: { ...(prev.classEquipmentLoadouts?.blood_mage ?? {}) },
      exorcist: { ...(prev.classEquipmentLoadouts?.exorcist ?? {}) },
      shadowmancer: { ...(prev.classEquipmentLoadouts?.shadowmancer ?? {}) },
      monk: { ...(prev.classEquipmentLoadouts?.monk ?? {}) },
      sword_dancer: { ...(prev.classEquipmentLoadouts?.sword_dancer ?? {}) },
      skald: { ...(prev.classEquipmentLoadouts?.skald ?? {}) },
    };
    nextClassEquipLoadouts[targetArch] = prevSlotsForTarget;

    const isActiveArch = targetArch === prev.archetype;
    const ascSkillMap = new Map<string, typeof SKILL_CATALOG[number]>();
    for (const s of SKILL_CATALOG) ascSkillMap.set(s.id, s);
    for (const s of SHOP_SKILLS) ascSkillMap.set(s.id, s);
    for (const s of getHeroCraftedSkills(prev)) ascSkillMap.set(s.id, s);
    for (const s of getActiveSpecialisationSkills(prev)) ascSkillMap.set(s.id, s);

    const ascCap = getActiveSkillSlotCap(
      Math.max(prev.tier, getMaxUnlockedTier(prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES))
    );
    const nextClassSkillLoadouts: Record<ArchetypeId, string[]> = {
      warrior: [...(prev.classSkillLoadouts?.warrior ?? getLineageDefaultSkillKit('warrior'))],
      mage: [...(prev.classSkillLoadouts?.mage ?? getLineageDefaultSkillKit('mage'))],
      rogue: [...(prev.classSkillLoadouts?.rogue ?? getLineageDefaultSkillKit('rogue'))],
      warden: [...(prev.classSkillLoadouts?.warden ?? getLineageDefaultSkillKit('warden'))],
      blood_mage: [...(prev.classSkillLoadouts?.blood_mage ?? getLineageDefaultSkillKit('blood_mage'))],

      exorcist: [...(prev.classSkillLoadouts?.exorcist ?? getLineageDefaultSkillKit('exorcist'))],
      shadowmancer: [...(prev.classSkillLoadouts?.shadowmancer ?? getLineageDefaultSkillKit('shadowmancer'))],
      monk: [...(prev.classSkillLoadouts?.monk ?? MONK_STARTER_SKILL_KIT)],
      sword_dancer: [...(prev.classSkillLoadouts?.sword_dancer ?? SWORD_DANCER_STARTER_SKILL_KIT)],
      skald: [...(prev.classSkillLoadouts?.skald ?? getLineageDefaultSkillKit('skald'))],
    };
    const sanitizedTarget = sanitizeEquippedActiveSkillIds({
      skillIds: isActiveArch ? prev.equippedActiveSkillIds : nextClassSkillLoadouts[targetArch],
      activeArchetype: targetArch,
      activeSlotCap: ascCap,
      unlockedSubClasses: prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES,
      heroLevel: prev.level,
      ascensionId: ascId,
      skillLookup: ascSkillMap,
      purchasedSkillIds: prev.purchasedSkillIds,
      craftedSpellIds: prev.craftedSpellIds,
      equippedSpecialisationId: prev.equippedSpecialisationId,
      normalizeId: normalizeLegacySkillId,
    });
    const filteredTargetLoadout =
      sanitizedTarget.length > 0
        ? sanitizedTarget
        : [DEFAULT_STARTER_SKILL_BY_ARCHETYPE[targetArch]];
    nextClassSkillLoadouts[targetArch] = filteredTargetLoadout;

    const draft: HeroBuildState = {
      ...prev,
      ascensionId: isActiveArch ? ascId : prev.ascensionId,
      classAscensions: {
        ...(prev.classAscensions ?? {}),
        [targetArch]: ascId,
      },
      druidForm: null,
      equippedSpriteSkin: isActiveArch ? 'class_default' : prev.equippedSpriteSkin,
      classSpriteSkins: {
        ...(prev.classSpriteSkins ?? {}),
        [targetArch]: 'class_default',
      },
      equippedSlots: isActiveArch ? prevSlotsForTarget : prev.equippedSlots,
      classEquipmentLoadouts: nextClassEquipLoadouts,
      equippedActiveSkillIds: isActiveArch ? filteredTargetLoadout : prev.equippedActiveSkillIds,
      classSkillLoadouts: nextClassSkillLoadouts,
    };
    const totals = computeHeroTotalStats(draft, forgeEndgameRef.current);
    return {
      ...draft,
      maxHp: totals.maxHp,
      hp: Math.min(totals.maxHp, Math.max(prev.hp, Math.round(totals.maxHp * 0.8))),
      resource: totals.maxResource,
    };
  };

  const handleOpenDeathsLedger = useCallback(() => setShowDeathsLedgerModal(true), []);
  const handleOpenStygianRift = useCallback(() => setShowStygianRiftModal(true), []);
  const handleClearEncyclopaediaFocus = useCallback(() => setEncyclopaediaFocus(null), []);
  const handleChallengeDuelistFromPlayer = useCallback(
    (duelistId: string) => setActiveDuelistId(duelistId),
    []
  );
  const handleManualSaveFromPlayer = useCallback(() => {
    persistGameState('manual');
  }, [persistGameState]);

  const handleClaimDeathsPaleSeal = useCallback(() => {
    const snap = heroRef.current;
    if (snap.paleBastionQuest?.ascensionTrialCompleted) return;
    soundFx.playAscensionChord();
    setForgeEndgame((prev) => ({
      ...prev,
      reapedSouls: prev.reapedSouls + 250,
      salvageMaterials: {
        ...prev.salvageMaterials,
        astral_dust: (prev.salvageMaterials.astral_dust ?? 0) + 5,
      },
      updatedAt: Date.now(),
    }));
    setHero((prev) => ({
      ...prev,
      paleBastionQuest: {
        accepted: true,
        spokeToDeath: true,
        visitedWings: true,
        visitedCrafting: true,
        ascensionTrialCompleted: true,
        completed: Boolean(getEffectiveAscensionId(prev) || prev.paleBastionQuest?.completed),
      },
    }));
    appendLiveFeed({
      category: 'loot',
      title: "Death's Pale Seal Claimed",
      detail: 'Pale Altar unsealed (+250 Reaped Souls & +5 Astral Dust). Kneel at the Pale Altar to awaken an Ascension Class!',
    });
    setWorldMessage(
      "Claimed Death's Pale Seal (+250 Reaped Souls, +5 Astral Dust)! Approach the Pale Altar (12, 3) to choose your Ascension Class."
    );
  }, [appendLiveFeed]);

  const handleClaimAquariusSpireReward = useCallback(() => {
    const snap = heroRef.current;
    if (snap.astralSpireQuest?.completed || (snap.gauntletHighestFloor ?? 0) < 1) return;
    soundFx.playAscensionChord();
    setForgeEndgame((prev) => ({
      ...prev,
      reapedSouls: prev.reapedSouls + 300,
      salvageMaterials: {
        ...prev.salvageMaterials,
        astral_dust: (prev.salvageMaterials.astral_dust ?? 0) + 6,
      },
      updatedAt: Date.now(),
    }));
    setHero((prev) => ({
      ...prev,
      astralSpireQuest: {
        accepted: true,
        spokeToAquarius: true,
        visitedGauntlet: true,
        visitedConstellation: Boolean(prev.astralSpireQuest?.visitedConstellation),
        completed: true,
      },
    }));
    appendLiveFeed({
      category: 'loot',
      title: 'Aetherian Archive Seal Claimed',
      detail: 'Aquarius bestowed +300 Reaped Souls & +6 Astral Dust for conquering the Astral Archive Spire.',
    });
    setWorldMessage(
      'Aquarius bestowed the Aetherian Archive Seal (+300 Reaped Souls & +6 Astral Dust)!'
    );
  }, [appendLiveFeed]);

  const handleSelectAscension = useCallback((ascId: ClassAscensionId) => {
    const prev = heroRef.current;
    const def = getAscensionDef(ascId);
    if (!def) return;
    if (
      (prev.tier ?? 1) < 10 ||
      (prev.level ?? 1) < ASCENSION_UNLOCK_LEVEL ||
      !isEndgameAscensionUnlocked(prev, forgeEndgameRef.current, def.archetype)
    ) {
      setWorldMessage(
        `Ascensions unlock at Tier 10 (Level ${ASCENSION_UNLOCK_LEVEL}) inside The Pale Bastion after claiming Death's Pale Seal.`
      );
      return;
    }
    soundFx.playAscensionChord();
    const prevVisualKey = SpriteManager.resolveVisualKey(prev);
    const targetHero =
      prev.archetype === def.archetype
        ? prev
        : {
            ...prev,
            archetype: def.archetype,
          };
    const awakened = applyAscensionToHeroState(targetHero, ascId);
    const nextHero: HeroBuildState = {
      ...awakened,
      paleBastionQuest: {
        accepted: true,
        spokeToDeath: Boolean(prev.paleBastionQuest?.spokeToDeath ?? true),
        visitedWings: Boolean(prev.paleBastionQuest?.visitedWings),
        visitedCrafting: Boolean(prev.paleBastionQuest?.visitedCrafting),
        ascensionTrialCompleted: true,
        completed: true,
      },
    };
    const nextVisualKey = SpriteManager.resolveVisualKey(nextHero);
    SpriteManager.invalidateHeroSpriteCache([prevVisualKey, nextVisualKey]);
    heroRef.current = nextHero;
    setHero(nextHero);
    persistGameState('inventory_change', nextHero);
    setWorldMessage(`Ascension Awakened: ${def.name} — ${def.tagline}`);
  }, [persistGameState]);

  const handleRespecAscension = useCallback((targetAscId: ClassAscensionId) => {
    const prev = heroRef.current;
    const def = getAscensionDef(targetAscId);
    if (!def) return;
    const curForge = forgeEndgameRef.current;
    const astralDustQty = curForge.salvageMaterials.astral_dust ?? 0;
    if (
      curForge.reapedSouls < ASCENSION_RESPEC_COST.reapedSouls ||
      astralDustQty < ASCENSION_RESPEC_COST.astralDust
    ) {
      soundFx.playHit();
      setWorldMessage(
        `Insufficient Ascension Respec materials (${ASCENSION_RESPEC_COST.reapedSouls} Reaped Souls & ${ASCENSION_RESPEC_COST.astralDust} Astral Dust required).`
      );
      return;
    }
    const nextForge: LocalForgeEndgameSave = {
      ...curForge,
      reapedSouls: Math.max(0, curForge.reapedSouls - ASCENSION_RESPEC_COST.reapedSouls),
      salvageMaterials: {
        ...curForge.salvageMaterials,
        astral_dust: Math.max(0, astralDustQty - ASCENSION_RESPEC_COST.astralDust),
      },
      updatedAt: Date.now(),
    };
    soundFx.playAscensionChord();
    const prevVisualKey = SpriteManager.resolveVisualKey(prev);
    forgeEndgameRef.current = nextForge;
    setForgeEndgame(nextForge);
    const nextDraft = applyAscensionToHeroState(prev, targetAscId);
    const totals = computeHeroTotalStats(nextDraft, nextForge);
    const nextHero: HeroBuildState = {
      ...nextDraft,
      maxHp: totals.maxHp,
      hp: Math.min(totals.maxHp, nextDraft.hp),
      resource: totals.maxResource,
    };
    const nextVisualKey = SpriteManager.resolveVisualKey(nextHero);
    SpriteManager.invalidateHeroSpriteCache([prevVisualKey, nextVisualKey]);
    heroRef.current = nextHero;
    setHero(nextHero);
    persistGameState('inventory_change', nextHero);
    setWorldMessage(`Ascension Respec complete: Now ${def.name}!`);
  }, [persistGameState]);

  const handleSetDruidForm = useCallback((formId: DruidFormId) => {
    soundFx.playObelisk();
    const prev = heroRef.current;
    const prevVisualKey = SpriteManager.resolveVisualKey(prev);
    const draft: HeroBuildState = { ...prev, druidForm: formId };
    const totals = computeHeroTotalStats(draft, forgeEndgameRef.current);
    const nextHero: HeroBuildState = {
      ...draft,
      maxHp: totals.maxHp,
      hp: Math.min(totals.maxHp, prev.hp),
    };
    const nextVisualKey = SpriteManager.resolveVisualKey(nextHero);
    SpriteManager.invalidateHeroSpriteCache([prevVisualKey, nextVisualKey]);
    heroRef.current = nextHero;
    setHero(nextHero);
    persistGameState('inventory_change', nextHero);
    setWorldMessage(`Shapeshifted into ${DRUID_FORM_DEFS[formId].name}!`);
  }, [persistGameState]);

  const handleAssignEquipmentSlot = (slot: EquipmentSlot, instanceId: string | null) => {
    const snap = heroRef.current;
    const ascId = getEffectiveAscensionId(snap);
    const isBerserker = ascId === 'warrior_berserker';
    const isDreadnought = ascId === 'warrior_dreadnought';
    let feedbackMsg: string | null = null;
    if (instanceId !== null) {
      const target = snap.lootInventory.find((i) => i.instanceId === instanceId);
      const tpl = target ? resolveLootInstanceTemplate(target) : undefined;
      if (!tpl) return;
      const existingMainForCheck = snap.equippedSlots?.Weapon
        ? snap.lootInventory.find((i) => i.instanceId === snap.equippedSlots?.Weapon)
        : undefined;
      const mainTplForCheck = existingMainForCheck
        ? resolveLootInstanceTemplate(existingMainForCheck)
        : undefined;
      const blockReason = getItemEquipBlockReason(
        tpl,
        slot,
        snap.archetype,
        ascId,
        mainTplForCheck
      );
      if (blockReason) {
        if (isBerserker && slot === 'Off-Hand' && isShieldEquipment(tpl)) {
          setWorldMessage('Berserker Warriors cannot wield Shields — dual-wield Weapons in both hands instead!');
        } else if (isDreadnought && slot === 'Off-Hand' && !isShieldEquipment(tpl)) {
          setWorldMessage('Dreadnought Warriors lock their Off-Hand strictly to Shields!');
        } else if (slot === 'Off-Hand' && mainTplForCheck && (isCrossbowWeapon(mainTplForCheck) || (!isBerserker && isTwoHandedWeapon(mainTplForCheck)))) {
          setWorldMessage(
            `Your equipped 2-Handed weapon (${mainTplForCheck.name}) locks the Off-Hand slot! Unequip it first to equip an Off-Hand.`
          );
        } else if (slot === 'Off-Hand' && mainTplForCheck && isBowWeapon(mainTplForCheck) && !isQuiverOffHand(tpl)) {
          setWorldMessage(
            `Your equipped 1-Handed Bow (${mainTplForCheck.name}) can only pair with an Off-Hand Quiver — Shields and melee weapons cannot be wielded alongside a Bow.`
          );
        } else {
          setWorldMessage(`Cannot equip ${tpl.name}: ${blockReason}.`);
        }
        return;
      }
      const existingOffInst = snap.equippedSlots?.['Off-Hand']
        ? snap.lootInventory.find((i) => i.instanceId === snap.equippedSlots?.['Off-Hand'])
        : undefined;
      const existingOffTpl = existingOffInst ? resolveLootInstanceTemplate(existingOffInst) : undefined;
      const existingMainInst = snap.equippedSlots?.Weapon
        ? snap.lootInventory.find((i) => i.instanceId === snap.equippedSlots?.Weapon)
        : undefined;
      const existingMainTpl = existingMainInst ? resolveLootInstanceTemplate(existingMainInst) : undefined;

      if (slot === 'Weapon' && snap.archetype === 'monk' && isQuarterstaffWeapon(tpl)) {
        feedbackMsg = `Equipped 2-Handed Quarterstaff (${tpl.name}): +115% Monk Proficiency active & Off-Hand unequipped/locked!`;
      } else if (slot === 'Weapon' && snap.archetype === 'sword_dancer' && isSwordWeapon(tpl)) {
        feedbackMsg = `Equipped Sword (${tpl.name}): +25% Sword-Dancer Blade Mastery active!`;
      } else if (slot === 'Weapon' && isCrossbowWeapon(tpl)) {
        feedbackMsg = `Equipped 2-Handed Crossbow (${tpl.name}): Attack converts to Bolt with DoT Synergy${snap.archetype === 'rogue' ? ' (+25% Rogue Ranged Proficiency)' : ''}; Off-Hand locked!`;
      } else if (slot === 'Weapon' && isBowWeapon(tpl)) {
        const droppedNonQuiverOff = Boolean(existingOffTpl && !isQuiverOffHand(existingOffTpl));
        const hasPairedQuiver = Boolean(existingOffTpl && isQuiverOffHand(existingOffTpl));
        feedbackMsg = `Equipped 1-Handed Bow (${tpl.name})${snap.archetype === 'rogue' ? ': +25% Rogue Archery active' : ''}${
          hasPairedQuiver
            ? ' — Paired with Quiver for Follow-Up Volley & bonus Capacity!'
            : droppedNonQuiverOff
              ? `: unequipped incompatible ${existingOffTpl?.name ?? 'Off-Hand'} (Bows only pair with a Quiver).`
              : ': pair with an Off-Hand Quiver for Volley synergy & extra capacity!'
        }`;
      } else if (slot === 'Off-Hand' && isQuiverOffHand(tpl)) {
        const hasBowMain = Boolean(existingMainTpl && isBowWeapon(existingMainTpl));
        feedbackMsg = hasBowMain
          ? `Equipped Off-Hand Quiver (${tpl.name}) with ${existingMainTpl?.name}: Bow Volley & Resource Capacity unlocked!`
          : `Equipped Unpaired Quiver (${tpl.name}): active at 35% belt-pouch stats until paired with a 1-Handed Bow.`;
      } else if (slot === 'Weapon' && !isBerserker && isTwoHandedWeapon(tpl) && snap.equippedSlots?.['Off-Hand']) {
        feedbackMsg = `Equipped 2-Handed ${tpl.name}: Off-Hand unequipped & locked (Skills now hit twice with a 33% follow-up)!`;
      } else if (slot === 'Off-Hand' && tpl.slot === 'Weapon') {
        const dualPct = getDualWieldStatInfo({ ...snap, equippedSlots: { ...snap.equippedSlots, 'Off-Hand': instanceId } });
        feedbackMsg = `Dual-Wielding ${tpl.name} in Off-Hand: Both weapons provide ${Math.round(dualPct.weaponMultiplier * 100)}% stats!`;
      }
    } else if (snap.archetype === 'monk' && (slot === 'Weapon' || slot === 'Off-Hand')) {
      const remainingOther = slot === 'Weapon' ? snap.equippedSlots?.['Off-Hand'] : snap.equippedSlots?.Weapon;
      if (!remainingOther) {
        feedbackMsg = 'Unarmed Combat Active! Monk gains +260% increased damage (3.6× Strike power) with empty hands.';
      }
    } else if (snap.archetype === 'sword_dancer' && (slot === 'Weapon' || slot === 'Off-Hand')) {
      const remainingOther = slot === 'Weapon' ? snap.equippedSlots?.['Off-Hand'] : snap.equippedSlots?.Weapon;
      if (!remainingOther) {
        feedbackMsg = 'Pure Shehai Manifested! Empty hands channel an Astral Blade scaling directly off INT + DEX.';
      }
    }

    soundFx.playObelisk();
    setHero((prev) => {
      const prevAscId = getEffectiveAscensionId(prev);
      const prevIsBerserker = prevAscId === 'warrior_berserker';
      const prevMaxRes = getHeroMaxResource(prev, forgeEndgameRef.current);
      const nextSlots = { ...(prev.equippedSlots ?? {}) };
      if (instanceId === null) {
        delete nextSlots[slot];
      } else {
        const target = prev.lootInventory.find((i) => i.instanceId === instanceId);
        const tpl = target ? resolveLootInstanceTemplate(target) : undefined;
        if (
          !tpl ||
          !canEquipTemplateInSlot(tpl, slot, prevAscId) ||
          !isItemUsableByClass(tpl, prev.archetype, prevAscId)
        ) {
          return prev;
        }
        if (slot === 'Off-Hand' && nextSlots.Weapon) {
          const mainInst = prev.lootInventory.find((i) => i.instanceId === nextSlots.Weapon);
          const mainTpl = mainInst ? resolveLootInstanceTemplate(mainInst) : undefined;
          if (!canPairOffHandWithWeapon(mainTpl, tpl, prevAscId)) {
            return prev;
          }
        }
        nextSlots[slot] = instanceId;
        // Prevent equipping the exact same item instance in both hands
        if (slot === 'Weapon' && nextSlots['Off-Hand'] === instanceId) {
          delete nextSlots['Off-Hand'];
        } else if (slot === 'Off-Hand' && nextSlots.Weapon === instanceId) {
          delete nextSlots.Weapon;
        }
        // Two-handed weapons lock & return Off-Hand (unless Berserker, though 2H Crossbows always lock Off-Hand); 1H Bows return non-Quiver Off-Hands
        if (slot === 'Weapon' && (isCrossbowWeapon(tpl) || (!prevIsBerserker && isTwoHandedWeapon(tpl)))) {
          delete nextSlots['Off-Hand'];
        } else if (slot === 'Weapon' && isBowWeapon(tpl) && nextSlots['Off-Hand']) {
          const curOffInst = prev.lootInventory.find((i) => i.instanceId === nextSlots['Off-Hand']);
          const curOffTpl = curOffInst ? resolveLootInstanceTemplate(curOffInst) : undefined;
          if (!isQuiverOffHand(curOffTpl)) {
            delete nextSlots['Off-Hand'];
          }
        }
      }
      const nextEquipLoadouts: Record<ArchetypeId, Partial<Record<EquipmentSlot, string>>> = {
        warrior: { ...(prev.classEquipmentLoadouts?.warrior ?? {}) },
        mage: { ...(prev.classEquipmentLoadouts?.mage ?? {}) },
        rogue: { ...(prev.classEquipmentLoadouts?.rogue ?? {}) },
        warden: { ...(prev.classEquipmentLoadouts?.warden ?? {}) },
        blood_mage: { ...(prev.classEquipmentLoadouts?.blood_mage ?? {}) },
        exorcist: { ...(prev.classEquipmentLoadouts?.exorcist ?? {}) },
        shadowmancer: { ...(prev.classEquipmentLoadouts?.shadowmancer ?? {}) },
        monk: { ...(prev.classEquipmentLoadouts?.monk ?? {}) },
        sword_dancer: { ...(prev.classEquipmentLoadouts?.sword_dancer ?? {}) },
        skald: { ...(prev.classEquipmentLoadouts?.skald ?? {}) },
      };
      nextEquipLoadouts[prev.archetype] = nextSlots;
      const draft = { ...prev, equippedSlots: nextSlots, classEquipmentLoadouts: nextEquipLoadouts };
      const totals = computeHeroTotalStats(draft, forgeEndgameRef.current);
      const resDelta = Math.max(0, totals.maxResource - prevMaxRes);
      return {
        ...draft,
        maxHp: totals.maxHp,
        hp: Math.min(totals.maxHp, prev.hp),
        resource: Math.max(
          0,
          Math.min(totals.maxResource, (prev.resource ?? prevMaxRes) + resDelta)
        ),
      };
    });
    if (feedbackMsg) {
      setWorldMessage(feedbackMsg);
    }
  };

  const handleSaveActivityLoadout = useCallback(
    (presetId: ActivityLoadoutId) => {
      const snap = heroRef.current;
      const { hero: updatedHero, preset } = saveActivityLoadoutToHero(snap, presetId);
      soundFx.playObelisk();
      setHero(updatedHero);
      heroRef.current = updatedHero;
      persistGameState('inventory_change', updatedHero);
      const gearCount = Object.keys(preset.equippedSlots).length;
      const skillCount = preset.equippedActiveSkillIds.length;
      setWorldMessage(
        `Saved current setup to ${ACTIVITY_LOADOUT_META[presetId].label} (${gearCount} gear, ${skillCount} skills${
          preset.equippedPetId ? ', Pet' : ''
        }${preset.activeDuelistDeckId ? ', Deck' : ''}).`
      );
    },
    [persistGameState]
  );

  const handleApplyActivityLoadout = useCallback(
    (presetId: ActivityLoadoutId): ApplyActivityLoadoutResult => {
      const snap = heroRef.current;
      const result = applyActivityLoadoutToHero(snap, presetId, forgeEndgameRef.current);
      if (!result.applied) {
        setWorldMessage(result.summary);
        return result;
      }
      soundFx.playObelisk();
      setHero(result.hero);
      heroRef.current = result.hero;
      persistGameState('inventory_change', result.hero);
      setWorldMessage(result.summary);
      return result;
    },
    [persistGameState]
  );

  const handleSalvageLootItem = (instanceId: string) => {
    const snap = heroRef.current;
    if (Object.values(snap.equippedSlots ?? {}).includes(instanceId)) return;
    const target = snap.lootInventory.find((i) => i.instanceId === instanceId);
    const tpl = target ? resolveLootInstanceTemplate(target) : undefined;
    if (!target || !tpl || tpl.rarity === 'Mythic') return;
    const effRarity = target.rarity ?? tpl.rarity;
    const dropBiome =
      target.dropBiome ??
      forgeEndgameRef.current.itemDropBiomes[instanceId] ??
      inferItemDropBiome(tpl, currentBiome.id);
    const salvageYield = computeSalvageYield(tpl, effRarity, dropBiome);
    const vellumBonus = computeSalvageVellumBonus(effRarity);

    soundFx.playRuneForgeAnvil();
    setHero((prev) => {
      if (Object.values(prev.equippedSlots ?? {}).includes(instanceId)) return prev;
      if (!prev.lootInventory.some((i) => i.instanceId === instanceId)) return prev;
      return {
        ...prev,
        gold: prev.gold + salvageYield.goldValue,
        arcaneVellum: (prev.arcaneVellum ?? 0) + vellumBonus,
        lootInventory: prev.lootInventory.filter((i) => i.instanceId !== instanceId),
        grind: {
          ...(prev.grind ?? ({} as HeroBuildState['grind'])),
          goldEarnedTotal: (prev.grind?.goldEarnedTotal ?? 0) + salvageYield.goldValue,
        },
      };
    });
    setForgeEndgame((prevForge) => {
      const nextMats = { ...prevForge.salvageMaterials };
      for (const [mId, qty] of Object.entries(salvageYield)) {
        if (mId === 'goldValue') continue;
        if (typeof qty === 'number' && qty > 0) {
          nextMats[mId as SalvageMaterialId] = (nextMats[mId as SalvageMaterialId] ?? 0) + qty;
        }
      }
      const nextRolls = { ...prevForge.itemRarityRollPcts };
      delete nextRolls[instanceId];
      const nextBiomes = { ...prevForge.itemDropBiomes };
      delete nextBiomes[instanceId];
      return {
        ...prevForge,
        salvageMaterials: nextMats,
        itemRarityRollPcts: nextRolls,
        itemDropBiomes: nextBiomes,
        updatedAt: Date.now(),
      };
    });
    const matSummary = Object.entries(salvageYield)
      .filter(([mId, q]) => mId !== 'goldValue' && typeof q === 'number' && q > 0)
      .map(([mId, q]) => `+${q} ${SALVAGE_MATERIALS[mId as SalvageMaterialId]?.shortName ?? mId}`)
      .join(', ');
    setWorldMessage(
      `Salvaged ${tpl.name} (${effRarity}): +${salvageYield.goldValue} G${
        vellumBonus > 0 ? ` · +${vellumBonus} ${ARCANE_VELLUM_NAME}` : ''
      }${matSummary ? ` · ${matSummary}` : ''}`
    );
  };

  const handleForgeAndSocketRune = (slot: EquipmentSlot, runeId: string) => {
    const spec = RUNE_BY_ID[runeId];
    if (!spec) return;
    if (!spec.recommendedSlots.includes(slot)) {
      setWorldMessage(`${spec.name} cannot be socketed into ${slot}.`);
      return;
    }
    const curForge = forgeEndgameRef.current;
    const canAfford = Object.entries(spec.cost).every(
      ([mId, amt]) => (curForge.salvageMaterials[mId as SalvageMaterialId] ?? 0) >= Number(amt ?? 0)
    );
    if (!canAfford) {
      soundFx.playHit();
      setWorldMessage(`Insufficient salvage materials to forge ${spec.name}.`);
      return;
    }
    soundFx.playRuneForgeAnvil();
    const nextMats = { ...curForge.salvageMaterials };
    for (const [mId, amt] of Object.entries(spec.cost)) {
      if (typeof amt === 'number' && amt > 0) {
        nextMats[mId as SalvageMaterialId] = Math.max(
          0,
          (nextMats[mId as SalvageMaterialId] ?? 0) - amt
        );
      }
    }
    const nextForge: LocalForgeEndgameSave = {
      ...curForge,
      salvageMaterials: nextMats,
      socketedSlotRunes: {
        ...curForge.socketedSlotRunes,
        [slot]: runeId,
      },
      updatedAt: Date.now(),
    };
    setForgeEndgame(nextForge);
    setHero((prev) => {
      const prevMaxRes = getHeroMaxResource(prev, curForge);
      const totals = computeHeroTotalStats(prev, nextForge);
      const resDelta = Math.max(0, totals.maxResource - prevMaxRes);
      return {
        ...prev,
        maxHp: totals.maxHp,
        hp: Math.min(totals.maxHp, prev.hp),
        resource: Math.max(
          0,
          Math.min(totals.maxResource, (prev.resource ?? prevMaxRes) + resDelta)
        ),
      };
    });
    setWorldMessage(`Forged & Socketed ${spec.name} into ${slot}! (${spec.effectSummary})`);
  };

  const handleUnsocketRune = (slot: EquipmentSlot) => {
    const curForge = forgeEndgameRef.current;
    if (!curForge.socketedSlotRunes[slot]) return;
    const nextRunes = { ...curForge.socketedSlotRunes };
    delete nextRunes[slot];
    const nextForge: LocalForgeEndgameSave = {
      ...curForge,
      socketedSlotRunes: nextRunes,
      updatedAt: Date.now(),
    };
    soundFx.playObelisk();
    setForgeEndgame(nextForge);
    setHero((prev) => {
      const prevMaxRes = getHeroMaxResource(prev, curForge);
      const totals = computeHeroTotalStats(prev, nextForge);
      return {
        ...prev,
        maxHp: totals.maxHp,
        hp: Math.min(totals.maxHp, prev.hp),
        resource: Math.max(0, Math.min(totals.maxResource, prev.resource ?? prevMaxRes)),
      };
    });
    setWorldMessage(`Cleared socketed Rune from ${slot}.`);
  };

  // ── PALE BASTION CRAFTING BENCH (AFFIXES & LOCKING) ──────────────────────
  const handleToggleItemAffixLock = (instanceId: string, affixId: string) => {
    setHero((prev) => ({
      ...prev,
      lootInventory: (prev.lootInventory ?? []).map((item) => {
        if (item.instanceId !== instanceId) return item;
        const tpl = resolveLootInstanceTemplate(item);
        if (!tpl || tpl.isUltraMythic) return item;
        const currentAffixes = resolveItemAffixes(item, tpl, prev.tier);
        return {
          ...item,
          affixes: toggleAffixLockOnItem(currentAffixes, affixId),
        };
      }),
    }));
  };

  const handleCraftItemAffixes = (instanceId: string, action: CraftingActionKind) => {
    const snap = heroRef.current;
    const curForge = forgeEndgameRef.current;
    const item = snap.lootInventory.find((i) => i.instanceId === instanceId);
    const tpl = item ? resolveLootInstanceTemplate(item) : undefined;
    if (!item || !tpl) return;
    if (tpl.isUltraMythic) {
      soundFx.playHit();
      setWorldMessage('Signature Ultra-Mythics have fixed relic powers and cannot be reforged.');
      return;
    }
    const effRarity = item.rarity ?? tpl.rarity;
    const curAffixes = resolveItemAffixes(item, tpl, snap.tier);
    const hasLocked = curAffixes.some((a) => a.locked);
    const cost = getCraftingActionCost(action, effRarity, hasLocked);
    if (!canAffordCraftingCost(snap.gold, curForge.salvageMaterials, cost)) {
      soundFx.playHit();
      setWorldMessage('Insufficient Gold or Salvage Materials for Crafting Bench operation.');
      return;
    }
    const craftRes = executeCraftingBenchAction(item, tpl, snap.tier, action);
    if (!craftRes.ok) {
      soundFx.playHit();
      if (craftRes.reason) setWorldMessage(craftRes.reason);
      return;
    }

    soundFx.playRuneForgeAnvil();
    const nextMats = { ...curForge.salvageMaterials };
    for (const [mId, amt] of Object.entries(cost.materials)) {
      if (typeof amt === 'number' && amt > 0) {
        nextMats[mId as SalvageMaterialId] = Math.max(
          0,
          (nextMats[mId as SalvageMaterialId] ?? 0) - amt
        );
      }
    }
    const nextForge: LocalForgeEndgameSave = {
      ...curForge,
      salvageMaterials: nextMats,
      updatedAt: Date.now(),
    };
    forgeEndgameRef.current = nextForge;
    setForgeEndgame(nextForge);

    setHero((prev) => {
      const prevMaxRes = getHeroMaxResource(prev, curForge);
      const nextInventory = (prev.lootInventory ?? []).map((it) =>
        it.instanceId === instanceId ? { ...it, affixes: craftRes.affixes } : it
      );
      const draft: HeroBuildState = {
        ...prev,
        gold: Math.max(0, prev.gold - cost.gold),
        lootInventory: nextInventory,
      };
      const totals = computeHeroTotalStats(draft, nextForge);
      const resDelta = Math.max(0, totals.maxResource - prevMaxRes);
      return {
        ...draft,
        maxHp: totals.maxHp,
        hp: Math.min(totals.maxHp, prev.hp),
        resource: Math.max(
          0,
          Math.min(totals.maxResource, (prev.resource ?? prevMaxRes) + resDelta)
        ),
      };
    });
    const actionLabel =
      action === 'reroll_suffixes'
        ? 'Rerolled Suffixes'
        : action === 'augment_affix'
          ? 'Augmented Affix'
          : 'Reforged Unlocked Affixes';
    setWorldMessage(`Pale Bastion Crafting Bench: ${actionLabel} on ${tpl.name}!`);
  };

  // ── SKILL SUPPORT RUNE SOCKETS ───────────────────────────────────────────
  const handleUnlockSkillSupportSocket = (skillId: string) => {
    const snap = heroRef.current;
    const curForge = forgeEndgameRef.current;
    const currentSocketState = sanitizeSkillSupportSocketState(snap.skillSupportSockets?.[skillId]);
    const cost = getSupportSocketUnlockCost(currentSocketState.unlockedSockets);
    if (!cost) return;
    const canPayShards = (curForge.stygianShards ?? 0) >= cost.stygianShards;
    const canPaySouls = (curForge.reapedSouls ?? 0) >= cost.reapedSouls;
    if (!canPayShards && !canPaySouls) {
      soundFx.playHit();
      setWorldMessage(
        `Need ${cost.stygianShards} Stygian Shards (or ${cost.reapedSouls} Reaped Souls) to unlock Socket #${cost.nextSocket}.`
      );
      return;
    }

    soundFx.playObelisk();
    const nextForge: LocalForgeEndgameSave = canPayShards
      ? {
          ...curForge,
          stygianShards: Math.max(0, (curForge.stygianShards ?? 0) - cost.stygianShards),
          updatedAt: Date.now(),
        }
      : {
          ...curForge,
          reapedSouls: Math.max(0, (curForge.reapedSouls ?? 0) - cost.reapedSouls),
          updatedAt: Date.now(),
        };
    forgeEndgameRef.current = nextForge;
    setForgeEndgame(nextForge);

    setHero((prev) => {
      const prevState = sanitizeSkillSupportSocketState(prev.skillSupportSockets?.[skillId]);
      const nextState: SkillSupportSocketState = {
        unlockedSockets: Math.min(3, prevState.unlockedSockets + 1),
        runes: [...prevState.runes],
      };
      const nextSockets = {
        ...(prev.skillSupportSockets ?? {}),
        [skillId]: nextState,
      };
      return {
        ...prev,
        skillSupportSockets: nextSockets,
        classSkillSupportLoadouts: saveSupportSocketsForArchetype(
          prev.classSkillSupportLoadouts,
          prev.archetype,
          nextSockets
        ),
      };
    });
    setWorldMessage(`Unlocked Support Rune Socket #${cost.nextSocket}!`);
  };

  const handleSocketSkillSupportRune = (
    skillId: string,
    socketIndex: number,
    runeId: SupportRuneId | null
  ) => {
    const snap = heroRef.current;
    if (runeId && !(snap.ownedSupportRunes ?? []).includes(runeId)) return;
    soundFx.playObelisk();
    setHero((prev) => {
      const prevState = sanitizeSkillSupportSocketState(prev.skillSupportSockets?.[skillId]);
      if (socketIndex < 0 || socketIndex >= prevState.unlockedSockets) return prev;
      const nextRunes = [...prevState.runes];
      if (runeId) {
        // Prevent duplicate of same support rune on the same skill
        for (let i = 0; i < nextRunes.length; i++) {
          if (i !== socketIndex && nextRunes[i] === runeId) {
            nextRunes[i] = null;
          }
        }
      }
      nextRunes[socketIndex] = runeId;
      const nextSockets = {
        ...(prev.skillSupportSockets ?? {}),
        [skillId]: sanitizeSkillSupportSocketState({
          unlockedSockets: prevState.unlockedSockets,
          runes: nextRunes,
        }),
      };
      return {
        ...prev,
        skillSupportSockets: nextSockets,
        classSkillSupportLoadouts: saveSupportSocketsForArchetype(
          prev.classSkillSupportLoadouts,
          prev.archetype,
          nextSockets
        ),
      };
    });
    if (runeId) {
      setWorldMessage(`Linked [${SUPPORT_RUNE_BY_ID[runeId].name}] Support Rune!`);
    }
  };

  // ── UNIFIED ZODIAC ASTRAL LOOM & HOROSCOPE SOCKETS ───────────────────────
  const handleToggleLoomNode = (nodeId: string) => {
    const def = LOOM_NODE_BY_ID[nodeId];
    if (!def) return;
    const snap = heroRef.current;
    const state = migrateAndSanitizeAstralLoomState(snap);
    const isUnlocked = state.unlockedNodeIds.includes(nodeId);

    if (isUnlocked) {
      const check = canRefundLoomNode(state, nodeId, snap.archetype);
      if (!check.ok) {
        soundFx.playHit();
        setWorldMessage(check.reason ?? 'Refund outer stars first to keep the loom connected.');
        return;
      }
      soundFx.playUiConfirm();
      const refundPts = getLoomNodePointCost(nodeId, snap.archetype);
      const nextState = sanitizeAstralLoomState(
        {
          ...state,
          unlockedNodeIds: state.unlockedNodeIds.filter((id) => id !== nodeId),
          focusedNodeId: nodeId,
        },
        snap.archetype
      );
      const draft: HeroBuildState = {
        ...snap,
        zodiacAstralLoom: nextState,
      };
      const totals = computeHeroTotalStats(draft, forgeEndgameRef.current);
      const nextHero: HeroBuildState = {
        ...draft,
        maxHp: totals.maxHp,
        hp: Math.max(1, Math.min(totals.maxHp, snap.hp)),
        resource: Math.min(totals.maxResource, snap.resource ?? totals.maxResource),
      };
      heroRef.current = nextHero;
      setHero(nextHero);
      persistGameState('inventory_change', nextHero);
      setWorldMessage(
        `Unattuned ${def.name} (+${refundPts} Astral Point${refundPts === 1 ? '' : 's'} refunded).`
      );
      return;
    }

    const check = canUnlockLoomNode(snap, nodeId);
    if (!check.ok) {
      soundFx.playHit();
      setWorldMessage(check.reason ?? 'Cannot attune that star yet.');
      return;
    }

    const nextUnlocked = [...state.unlockedNodeIds, nodeId];
    const nextUnlockedSet = new Set(nextUnlocked);
    const nextOwnedHoroscopes = new Set(state.ownedHoroscopeIds);
    let completionNotice = '';

    if (def.signId) {
      const signLayout = LOOM_CONSTELLATION_BY_SIGN[def.signId];
      if (signLayout) {
        const wasComplete = signLayout.starNodeIds.every((id) =>
          state.unlockedNodeIds.includes(id)
        );
        const isNowComplete = signLayout.starNodeIds.every((id) => nextUnlockedSet.has(id));
        if (!wasComplete && isNowComplete) {
          const sigHoro = HOROSCOPE_BY_ID[signLayout.signatureHoroscopeId];
          const isNewHoro = Boolean(sigHoro && !nextOwnedHoroscopes.has(sigHoro.id));
          if (sigHoro) nextOwnedHoroscopes.add(sigHoro.id);
          completionNotice = ` · ${signLayout.name} Completed! +1 Horoscope Socket Unlocked${
            isNewHoro && sigHoro ? ` & Earned [${sigHoro.name}]` : ''
          }`;
        }
      }
    }

    if (def.kind === 'keystone' || completionNotice) {
      soundFx.playAscensionChord();
    } else {
      soundFx.playObelisk();
    }

    const nextState = sanitizeAstralLoomState(
      {
        ...state,
        unlockedNodeIds: nextUnlocked,
        ownedHoroscopeIds: Array.from(nextOwnedHoroscopes),
        focusedNodeId: nodeId,
      },
      snap.archetype
    );
    const draft: HeroBuildState = {
      ...snap,
      zodiacAstralLoom: nextState,
    };
    const totals = computeHeroTotalStats(draft, forgeEndgameRef.current);
    const hpGain = Math.max(0, totals.maxHp - snap.maxHp);
    const nextHero: HeroBuildState = {
      ...draft,
      maxHp: totals.maxHp,
      hp: Math.max(1, Math.min(totals.maxHp, snap.hp + hpGain)),
      resource: Math.min(totals.maxResource, snap.resource ?? totals.maxResource),
    };
    heroRef.current = nextHero;
    setHero(nextHero);
    persistGameState('inventory_change', nextHero);
    const bonusList = formatLoomNodeBonuses(def).slice(0, 3).join(', ');
    setWorldMessage(
      `Attuned ${def.name}${bonusList ? ` (${bonusList})` : ''}!${completionNotice}`
    );
  };

  const handleSocketHoroscope = (slotIndex: number, horoscopeId: string | null) => {
    const snap = heroRef.current;
    const state = migrateAndSanitizeAstralLoomState(snap);
    if (slotIndex < 0 || slotIndex >= state.socketedHoroscopeIds.length) {
      soundFx.playHit();
      setWorldMessage('Complete a full constellation first to unlock that Horoscope socket.');
      return;
    }
    if (horoscopeId && !state.ownedHoroscopeIds.includes(horoscopeId)) {
      soundFx.playHit();
      setWorldMessage('You have not collected that Horoscope yet.');
      return;
    }

    const nextSockets = [...state.socketedHoroscopeIds];
    if (horoscopeId) {
      for (let i = 0; i < nextSockets.length; i++) {
        if (nextSockets[i] === horoscopeId) nextSockets[i] = null;
      }
    }
    nextSockets[slotIndex] = horoscopeId;

    soundFx.playObelisk();
    const nextState = sanitizeAstralLoomState(
      {
        ...state,
        socketedHoroscopeIds: nextSockets,
      },
      snap.archetype
    );
    const draft: HeroBuildState = {
      ...snap,
      zodiacAstralLoom: nextState,
    };
    const totals = computeHeroTotalStats(draft, forgeEndgameRef.current);
    const hpGain = Math.max(0, totals.maxHp - snap.maxHp);
    const nextHero: HeroBuildState = {
      ...draft,
      maxHp: totals.maxHp,
      hp: Math.max(1, Math.min(totals.maxHp, snap.hp + hpGain)),
      resource: Math.min(totals.maxResource, snap.resource ?? totals.maxResource),
    };
    heroRef.current = nextHero;
    setHero(nextHero);
    persistGameState('inventory_change', nextHero);
    if (horoscopeId) {
      const hDef = HOROSCOPE_BY_ID[horoscopeId];
      setWorldMessage(
        `Socketed ${hDef?.name ?? horoscopeId} into Horoscope Slot ${slotIndex + 1}.`
      );
    } else {
      setWorldMessage(`Unsocketed Horoscope Slot ${slotIndex + 1}.`);
    }
  };

  const handleResetAstralLoom = () => {
    const snap = heroRef.current;
    const state = migrateAndSanitizeAstralLoomState(snap);
    const homeOriginId = getClassOriginNodeId(snap.archetype);
    if (state.unlockedNodeIds.length <= 1 && state.unlockedNodeIds[0] === homeOriginId) return;
    soundFx.playObelisk();
    const nextState = sanitizeAstralLoomState(
      {
        ...state,
        unlockedNodeIds: [homeOriginId],
        socketedHoroscopeIds: [],
        focusedNodeId: homeOriginId,
      },
      snap.archetype
    );
    const draft: HeroBuildState = {
      ...snap,
      zodiacAstralLoom: nextState,
    };
    const totals = computeHeroTotalStats(draft, forgeEndgameRef.current);
    const nextHero: HeroBuildState = {
      ...draft,
      maxHp: totals.maxHp,
      hp: Math.max(1, Math.min(totals.maxHp, snap.hp)),
      resource: Math.min(totals.maxResource, snap.resource ?? totals.maxResource),
    };
    heroRef.current = nextHero;
    setHero(nextHero);
    persistGameState('inventory_change', nextHero);
    setWorldMessage('Reset Zodiac Astral Loom (100% Astral Points refunded to your pool).');
  };

  const handleInteractTown = (townId: string) => {
    const area = getTownAreaById(townId);
    if (!area) return;
    const town = area.town;
    if (
      activeMapIdRef.current === 'world' &&
      heroPosRef.current.x === town.centerX &&
      heroPosRef.current.y === town.centerY
    ) {
      const outsideGatePos = {
        x: town.centerX,
        y: Math.min(MAP_HEIGHT - 1, town.centerY + 1),
      };
      prevPosRef.current = outsideGatePos;
      setHeroPos(outsideGatePos);
    }
    setHero((prev) => {
      const existing = new Set(['town_londinium', ...(prev.discoveredTownIds ?? [])]);
      if (existing.has(town.id)) return prev;
      existing.add(town.id);
      return { ...prev, discoveredTownIds: Array.from(existing) };
    });
    soundFx.playMerchantBell();
    activeLiveEventRef.current = null;
    setActiveLiveEvent(null);
    setEntities((prev) => prev.filter((e) => !e.id.startsWith('live-ev-')));
    setActiveCombatEntity(null);
    setActivePortModal(null);
    setActiveShopBiome(null);
    setActiveTownInnModal(null);
    setActiveTownProvisionerModal(null);
    setShowTownWaystoneModal(false);
    setTownHeroPos({ ...TOWN_SPAWN_POS });
    townHeroPosRef.current = { ...TOWN_SPAWN_POS };
    overworldHeroFloatRef.current = {
      x: TOWN_SPAWN_POS.x + 0.5,
      y: TOWN_SPAWN_POS.y + 0.5,
    };
    setHeroDir('up');
    setCameraPan({ x: 0, y: 0 });
    setActiveTownId(town.id);
    triggerFocusTransition({
      title: `Entering ${town.name}`,
      subtitle: `${town.subtitle} · Safe Sanctuary (No Combat)`,
      tone: 'town',
      accentHex: '#34D399',
    });
    setWorldMessage(
      `Entered Safe Town: ${town.name} (${town.subtitle}) — Combat disabled. Visit the Inn, Provisioner, Forgemaster, Spell Shop, Town Quest Envoys & 4th Horseman inside.`
    );
  };

  const handleTeleportToTown = (townId: string) => {
    const area = getTownAreaById(townId);
    if (!area) return;
    const town = area.town;
    const devModeActive = Boolean(
      devSessionRef.current && devSessionRef.current.expiresAt > Date.now()
    );
    if (town.id !== 'town_londinium') {
      const gate = checkTierTravelGate(heroRef.current, {
        targetTownId: town.id,
        devModeActive,
      });
      if (!gate.allowed) {
        soundFx.playHit();
        setWorldMessage(gate.blockedReason ?? `Waystone locked until ${town.name}'s area quest & Tier are unlocked.`);
        return;
      }
    }
    const gatePos = {
      x: town.centerX,
      y: Math.min(MAP_HEIGHT - 1, town.centerY + 1),
    };

    if (activeMapIdRef.current !== 'world') {
      inactiveGreeceMapRef.current = {
        heroPos: { ...heroPosRef.current },
        fogGrid: fogGridRef.current,
        permanentRevealCenters: permanentRevealCentersRef.current,
        worldRaids: entitiesRef.current.filter(
          (e) => (e.isRaid || e.isBossRuneSpawn) && !e.defeated
        ),
      };
      inactiveGreeceEntitiesRef.current = entitiesRef.current;
      const nowPhase = getTimeOfDay();
      const campDone = isCampaignCompleted(heroRef.current);
      const isAsc = Boolean(getEffectiveAscensionId(heroRef.current));
      const rawWorldEntitiesNow =
        inactiveWorldEntitiesRef.current ??
        createInitialEntities(
          mapGrid,
          heroRef.current.tier,
          Math.random,
          heroRef.current.level,
          nowPhase,
          isAsc,
          campDone
        );
      const worldEntitiesNow = syncEntitiesForTimeOfDay(
        rawWorldEntitiesNow,
        'world',
        mapGrid,
        worldWalkablePools,
        heroRef.current.tier,
        heroRef.current.level,
        gatePos,
        nowPhase,
        heroRef.current.defeatedBossIds,
        isAsc,
        campDone
      );
      setActiveMapId('world');
      setFogGrid(inactiveWorldMapRef.current.fogGrid);
      setPermanentRevealCenters(inactiveWorldMapRef.current.permanentRevealCenters);
      setEntities(worldEntitiesNow);
    }

    setHero((prev) => {
      const existing = new Set(['town_londinium', ...(prev.discoveredTownIds ?? [])]);
      existing.add(town.id);
      return { ...prev, discoveredTownIds: Array.from(existing) };
    });

    soundFx.playObelisk();
    prevPosRef.current = gatePos;
    setHeroPos(gatePos);
    setActiveCombatEntity(null);
    setActivePortModal(null);
    setActiveShopBiome(null);
    setActiveTownInnModal(null);
    setActiveTownProvisionerModal(null);
    setShowTownWaystoneModal(false);
    setPlayerScreenOpen(false);
    setTownHeroPos({ ...TOWN_SPAWN_POS });
    townHeroPosRef.current = { ...TOWN_SPAWN_POS };
    overworldHeroFloatRef.current = {
      x: TOWN_SPAWN_POS.x + 0.5,
      y: TOWN_SPAWN_POS.y + 0.5,
    };
    setHeroDir('up');
    setCameraPan({ x: 0, y: 0 });
    setActiveTownId(town.id);
    triggerFocusTransition({
      title: `Entering ${town.name}`,
      subtitle: `${town.subtitle} · Safe Sanctuary (No Combat)`,
      tone: 'town',
      accentHex: '#34D399',
    });
    setWorldMessage(
      `Waystone Teleport: Entered Safe Town ${town.name} (${BIOMES[town.biomeId]?.countryLabel ?? town.subtitle}) — Combat disabled.`
    );
  };

  const handleInteractTownNpc = (node: WorldNode) => {
    if (node.townNpcRole === 'astral_orin') {
      soundFx.playObelisk();
      const firstAttunement = !heroRef.current.orinZodiacUnlocked;
      setHero((prev) => ({
        ...prev,
        orinZodiacUnlocked: true,
        unlockedAct: Math.max(prev.unlockedAct ?? 1, 10),
        unlockedSubZoneIds: Array.from(
          new Set([...(prev.unlockedSubZoneIds ?? [DEFAULT_STARTING_ZONE_ID]), 'zone_act10_ussuri_taiga'])
        ),
        discoveredZoneIds: Array.from(
          new Set([...(prev.discoveredZoneIds ?? [DEFAULT_STARTING_ZONE_ID]), 'zone_act10_ussuri_taiga'])
        ),
        discoveredTownIds: Array.from(
          new Set([...(prev.discoveredTownIds ?? ['town_londinium']), 'town_vladivostok'])
        ),
        astralSpireQuest: {
          accepted: true,
          spokeToAquarius: true,
          visitedGauntlet: Boolean(prev.astralSpireQuest?.visitedGauntlet),
          visitedConstellation: true,
          completed: true,
        },
      }));
      if (firstAttunement) {
        appendLiveFeed({
          category: 'loot',
          title: 'Orin, Keeper of the Star-Bell',
          detail: 'Unlocked the Zodiac Constellation Tree and sea passage to Act 10 (Eurasia · Vladivostok).',
        });
        setWorldMessage(
          'Orin struck the Star-Bell! Zodiac Constellation Tree & Act 10 (Vladivostok) unlocked!'
        );
        triggerStoryScene('act_9_orin_star_bell');
        return;
      }
      setShowOrinModal(true);
      return;
    }
    if (node.townNpcRole === 'thingvellir_rift') {
      soundFx.playObelisk();
      setHero((prev) => ({
        ...prev,
        icelandThingvellirUnlocked:
          Boolean(prev.icelandThingvellirUnlocked) || prev.level >= ASCENSION_UNLOCK_LEVEL,
      }));
      setShowThingvellirRiftModal(true);
      return;
    }
    const area = getTownAreaById(node.townId ?? activeTownIdRef.current);
    if (!area) return;
    if (node.townNpcRole === 'waystone') {
      soundFx.playObelisk();
      setShowTownWaystoneModal(true);
      return;
    }
    if (node.townNpcRole === 'innkeeper') {
      soundFx.playMerchantBell();
      setActiveTownInnModal(area.town);
      return;
    }
    if (node.townNpcRole === 'provisioner') {
      soundFx.playMerchantBell();
      setActiveTownProvisionerModal(area.town);
      return;
    }
    if (node.townNpcRole === 'rune_forge') {
      soundFx.playObelisk();
      if (node.townId === 'town_londinium' && !heroRef.current.buildGuide?.spokeToLondiniumForgeMaster) {
        setHero((prev) => {
          const cleanGuide = sanitizeBuildGuideState(prev.buildGuide, prev.archetype);
          if (cleanGuide.spokeToLondiniumForgeMaster) return prev;
          return {
            ...prev,
            gold: prev.gold + LONDINIUM_FORGE_QUEST_REWARD_GOLD,
            buildGuide: {
              ...cleanGuide,
              spokeToLondiniumForgeMaster: true,
              acceptedForgeBuildHelper: true,
            },
          };
        });
        appendLiveFeed({
          category: 'loot',
          title: 'Starting Quest Complete: Londinium Forge Master',
          detail: `Unlocked Lineage & Forge Build Helper Quests (+${LONDINIUM_FORGE_QUEST_REWARD_GOLD} Gold).`,
        });
        setWorldMessage(
          `Londinium Forge Master: Welcome to the anvil! Lineage & Forge Build Helper Quests unlocked (+${LONDINIUM_FORGE_QUEST_REWARD_GOLD} Gold).`
        );
      }
      setBuildGuideModal({ open: true, tab: 'forge_helper' });
      return;
    }
    if (node.townNpcRole === 'bounties') {
      soundFx.playObelisk();
      setBuildGuideModal({ open: true, tab: 'guild_master' });
      return;
    }
    if (node.townNpcRole === 'guide_taweret') {
      soundFx.playObelisk();
      handleOpenTaweretQuest();
      return;
    }
    if (node.townNpcRole === 'horseman_envoy') {
      soundFx.playObelisk();
      handleOpenHorsemanQuest();
      return;
    }
    if (node.townNpcRole === 'bastion_death_throne') {
      soundFx.playObelisk();
      setHero((prev) => ({
        ...prev,
        paleBastionQuest: {
          accepted: true,
          spokeToDeath: true,
          visitedWings: Boolean(prev.paleBastionQuest?.visitedWings),
          visitedCrafting: Boolean(prev.paleBastionQuest?.visitedCrafting),
          ascensionTrialCompleted: Boolean(prev.paleBastionQuest?.ascensionTrialCompleted),
          completed: Boolean(prev.paleBastionQuest?.completed),
        },
      }));
      setShowDeathsBastionModal(true);
      return;
    }
    if (node.townNpcRole === 'bastion_altar') {
      soundFx.playObelisk();
      setPaleBastionInitialTab('pale_altar');
      setShowPaleBastionModal(true);
      return;
    }
    if (node.townNpcRole === 'bastion_wings') {
      soundFx.playObelisk();
      setHero((prev) => ({
        ...prev,
        paleBastionQuest: {
          accepted: true,
          spokeToDeath: Boolean(prev.paleBastionQuest?.spokeToDeath),
          visitedWings: true,
          visitedCrafting: Boolean(prev.paleBastionQuest?.visitedCrafting),
          ascensionTrialCompleted: Boolean(prev.paleBastionQuest?.ascensionTrialCompleted),
          completed: Boolean(prev.paleBastionQuest?.completed),
        },
      }));
      setPaleBastionInitialTab('stronghold');
      setShowPaleBastionModal(true);
      return;
    }
    if (node.townNpcRole === 'bastion_crafting') {
      soundFx.playObelisk();
      setHero((prev) => ({
        ...prev,
        paleBastionQuest: {
          accepted: true,
          spokeToDeath: Boolean(prev.paleBastionQuest?.spokeToDeath),
          visitedWings: Boolean(prev.paleBastionQuest?.visitedWings),
          visitedCrafting: true,
          ascensionTrialCompleted: Boolean(prev.paleBastionQuest?.ascensionTrialCompleted),
          completed: Boolean(prev.paleBastionQuest?.completed),
        },
      }));
      setPaleBastionInitialTab('crafting');
      setShowPaleBastionModal(true);
      return;
    }
    if (node.townNpcRole === 'bastion_training_dummy') {
      soundFx.playObelisk();
      setShowTrainingDummyModal(true);
      return;
    }
    if (node.townNpcRole === 'bastion_conquest_wing') {
      soundFx.playBossFloorHorn();
      const curHero = heroRef.current;
      const tier = Math.max(10, curHero.tier);
      const scale = 1 + Math.max(0, tier - 10) * 0.25;
      const conquestTemplate: EnemyTemplate = {
        id: 'bastion_horseman_conquest',
        name: 'Conquest, Horseman of the Gilded Crown',
        category: 'Myth',
        faction: 'Four Horsemen · Wing of Conquest',
        lore: 'Mounted upon a pale armored warhorse bearing a white crown-banner lance and radiant bow, Conquest rides forth to claim absolute dominion.',
        biome: 'iceland',
        tier,
        level: Math.max(curHero.level, 50),
        isBoss: true,
        hp: Math.round(42000 * scale),
        atk: Math.round(620 * scale),
        mag: Math.round(680 * scale),
        def: Math.round(310 * scale),
        spd: Math.round(78 * scale),
        xpReward: 4200,
        goldReward: 2400,
        weakness: 'curse',
        signatureSkill: {
          name: 'Crowned Banner Volley',
          element: 'astral',
          multiplier: 1.55,
          appliesStatus: 'armor_break',
        },
        bossPhases: [
          {
            phase: 2,
            hpThresholdPct: 50,
            title: 'Phase II · Sovereign Dominion',
            mechanic: 'Raises the white crown banner and looses radiant astral arrows across the Wing of Conquest.',
            atkBoostPct: 22,
            spdBoost: 8,
          },
        ],
      };
      initiateCombat(
        {
          id: `bastion-conquest-${Date.now()}`,
          enemyId: conquestTemplate.id,
          name: conquestTemplate.name,
          sprite: 'conquest_horse_rider',
          tier: conquestTemplate.tier,
          level: conquestTemplate.level,
          isBoss: true,
          biome: 'iceland',
          x: node.x,
          y: node.y,
          defeated: false,
          terrainTile: 'forum',
        },
        { closeModals: true, customTemplate: conquestTemplate }
      );
      return;
    }
    if (node.townNpcRole === 'bastion_famine_wing') {
      soundFx.playBossFloorHorn();
      const curHero = heroRef.current;
      const tier = Math.max(10, curHero.tier);
      const scale = 1 + Math.max(0, tier - 10) * 0.25;
      const famineTemplate: EnemyTemplate = {
        id: 'bastion_horseman_famine',
        name: 'Famine, Horseman of the Withered Scales',
        category: 'Myth',
        faction: 'Four Horsemen · Wing of Famine',
        lore: 'Mounted atop a bone-armored steed of blight, Famine weighs every living soul on gilded scales and reaps vigor with a cursed harvest scythe.',
        biome: 'iceland',
        tier,
        level: Math.max(curHero.level, 50),
        isBoss: true,
        hp: Math.round(40500 * scale),
        atk: Math.round(540 * scale),
        mag: Math.round(720 * scale),
        def: Math.round(285 * scale),
        spd: Math.round(82 * scale),
        xpReward: 4200,
        goldReward: 2400,
        weakness: 'fire',
        signatureSkill: {
          name: 'Blighted Harvest Scales',
          element: 'curse',
          multiplier: 1.5,
          appliesStatus: 'venom',
        },
        bossPhases: [
          {
            phase: 2,
            hpThresholdPct: 50,
            title: 'Phase II · Pale Charger Stampede',
            mechanic: 'Spurs the blighted steed across the Wing of Famine, spreading choking bone-root toxins.',
            atkBoostPct: 20,
            spdBoost: 10,
          },
        ],
      };
      initiateCombat(
        {
          id: `bastion-famine-${Date.now()}`,
          enemyId: famineTemplate.id,
          name: famineTemplate.name,
          sprite: 'famine_horse_rider',
          tier: famineTemplate.tier,
          level: famineTemplate.level,
          isBoss: true,
          biome: 'iceland',
          x: node.x,
          y: node.y,
          defeated: false,
          terrainTile: 'forum',
        },
        { closeModals: true, customTemplate: famineTemplate }
      );
      return;
    }
    if (node.townNpcRole === 'bastion_aether_reliquary') {
      soundFx.playObelisk();
      setShowAetherReliquaryModal(true);
      return;
    }
    if (node.townNpcRole === 'bastion_war_pinnacle') {
      soundFx.playBossFloorHorn();
      setActiveOuterRealmSanctuaryId('pale_bastion');
      return;
    }
    if (node.townNpcRole === 'astral_aquarius') {
      soundFx.playObelisk();
      setHero((prev) => ({
        ...prev,
        astralSpireQuest: {
          accepted: true,
          spokeToAquarius: true,
          visitedGauntlet: Boolean(prev.astralSpireQuest?.visitedGauntlet),
          visitedConstellation: Boolean(prev.astralSpireQuest?.visitedConstellation),
          completed: Boolean(prev.astralSpireQuest?.completed),
        },
      }));
      setShowAquariusSpireModal(true);
      return;
    }
    if (node.townNpcRole === 'astral_gauntlet') {
      soundFx.playObelisk();
      setHero((prev) => ({
        ...prev,
        astralSpireQuest: {
          accepted: true,
          spokeToAquarius: Boolean(prev.astralSpireQuest?.spokeToAquarius),
          visitedGauntlet: true,
          visitedConstellation: Boolean(prev.astralSpireQuest?.visitedConstellation),
          completed: Boolean(prev.astralSpireQuest?.completed),
        },
      }));
      setShowGauntletModal(true);
      return;
    }
    if (node.townNpcRole === 'astral_constellation') {
      soundFx.playObelisk();
      setHero((prev) => ({
        ...prev,
        astralSpireQuest: {
          accepted: true,
          spokeToAquarius: Boolean(prev.astralSpireQuest?.spokeToAquarius),
          visitedGauntlet: Boolean(prev.astralSpireQuest?.visitedGauntlet),
          visitedConstellation: true,
          completed: Boolean(prev.astralSpireQuest?.completed),
        },
      }));
      openPlayerScreenAt('astral_web');
      return;
    }
    if (node.townNpcRole === 'astral_rift_orrery') {
      soundFx.playObelisk();
      if (activeStygianRift && !activeStygianRift.completed) {
        setShowStygianRiftModal(true);
      } else {
        setShowDeathsLedgerModal(true);
      }
    }
  };

  const handleClaimForgeTierQuest = (tier: number) => {
    const def = TIER_BUILD_HELPER_GUIDES.find((g) => g.tier === tier);
    if (!def) return;
    const status = def.evaluateProgress(heroRef.current, forgeEndgameRef.current);
    if (!status.completed) return;
    const alreadyClaimed = heroRef.current.buildGuide?.claimedForgeTiers?.includes(tier);
    if (alreadyClaimed) return;
    soundFx.playVictory();
    setHero((prev) => {
      const cleanGuide = sanitizeBuildGuideState(prev.buildGuide, prev.archetype);
      if (cleanGuide.claimedForgeTiers.includes(tier)) return prev;
      return {
        ...prev,
        gold: prev.gold + def.rewardGold,
        souls: prev.souls + def.rewardSouls,
        bossRunes: (prev.bossRunes ?? 0) + (def.rewardBossRunes ?? 0),
        buildGuide: {
          ...cleanGuide,
          claimedForgeTiers: [...cleanGuide.claimedForgeTiers, tier].sort((a, b) => a - b),
        },
      };
    });
    appendLiveFeed({
      category: 'loot',
      title: `Forge Master Quest: Tier ${tier} Complete`,
      detail: `${def.questTitle} · ${def.rewardLabel}`,
    });
    setWorldMessage(`Forge Master Tier ${tier} Build Helper completed (${def.rewardLabel})!`);
  };

  const handleCompleteGuildBuildStep = (stepId: string) => {
    const curArch = heroRef.current.archetype;
    const steps = GUILD_MASTER_CLASS_CURRICULA[curArch];
    const stepDef = steps.find((s) => s.id === stepId);
    if (!stepDef) return;
    const status = stepDef.checkReady(heroRef.current, forgeEndgameRef.current);
    if (!status.ready) return;
    const curClassState = getClassGuildQuestState(heroRef.current.buildGuide, curArch);
    if (curClassState.completedStepIds.includes(stepId)) return;
    soundFx.playVictory();
    setHero((prev) => {
      const cleanGuide = sanitizeBuildGuideState(prev.buildGuide, prev.archetype);
      const clsState = getClassGuildQuestState(cleanGuide, prev.archetype);
      if (clsState.completedStepIds.includes(stepId)) return prev;
      const nextCompleted = [...clsState.completedStepIds, stepId];
      const maxIdx = Math.max(0, GUILD_MASTER_CLASS_CURRICULA[prev.archetype].length - 1);
      const nextIndex = Math.min(maxIdx, clsState.stepIndex + 1);
      return {
        ...prev,
        gold: prev.gold + stepDef.rewardGold,
        souls: prev.souls + stepDef.rewardSouls,
        buildGuide: {
          ...cleanGuide,
          byClass: {
            ...cleanGuide.byClass,
            [prev.archetype]: {
              stepIndex: nextIndex,
              completedStepIds: nextCompleted,
            },
          },
        },
      };
    });
    appendLiveFeed({
      category: 'loot',
      title: `Guild Master (${ARCHETYPE_TREES[curArch].title})`,
      detail: `Mastered "${stepDef.title}" (+${stepDef.rewardGold} Gold · +${stepDef.rewardSouls} Souls).`,
    });
  };

  const handleSelectGuildStepIndex = (stepIndex: number) => {
    setHero((prev) => {
      const cleanGuide = sanitizeBuildGuideState(prev.buildGuide, prev.archetype);
      const clsState = getClassGuildQuestState(cleanGuide, prev.archetype);
      const maxIdx = Math.max(0, GUILD_MASTER_CLASS_CURRICULA[prev.archetype].length - 1);
      const bounded = Math.max(0, Math.min(maxIdx, stepIndex));
      return {
        ...prev,
        buildGuide: {
          ...cleanGuide,
          byClass: {
            ...cleanGuide.byClass,
            [prev.archetype]: {
              ...clsState,
              stepIndex: bounded,
            },
          },
        },
      };
    });
  };

  const handleRestAtTownInn = (townName: string) => {
    soundFx.playShrineActivate();
    setHero((prev) => {
      const nextHero: HeroBuildState = {
        ...prev,
        hp: prev.maxHp,
        resource: getHeroMaxResource(prev, forgeEndgameRef.current),
        overworldAfflictions: [],
        bloodMageSelfBleed: null,
      };
      persistGameState('safe_zone', nextHero);
      return nextHero;
    });
    setWorldMessage(`Rested at ${townName}: 100% HP & Resource restored, afflictions purged & saved.`);
  };

  const handleBuyTownItem = (
    itemKind: 'potion' | 'mana' | 'cleansing' | 'view_potion' | 'torch' | 'boss_rune',
    cost: number
  ) => {
    const purchase = executeInGamePurchase({
      sku: buildShopSku('town_item', itemKind),
      label: itemKind,
      currency: 'gold',
      cost,
      currentBalance: heroRef.current.gold,
    });
    if (!purchase.ok) {
      soundFx.playHit();
      return;
    }
    soundFx.playMerchantBell();
    setHero((prev) => {
      if (prev.gold < cost) return prev;
      const g = prev.gold - cost;
      if (itemKind === 'potion') return { ...prev, gold: g, potions: prev.potions + 1 };
      if (itemKind === 'mana') return { ...prev, gold: g, manaPotions: (prev.manaPotions ?? 0) + 1 };
      if (itemKind === 'cleansing') {
        return { ...prev, gold: g, cleansingPotions: (prev.cleansingPotions ?? 0) + 1 };
      }
      if (itemKind === 'view_potion') {
        return { ...prev, gold: g, viewDistancePotions: (prev.viewDistancePotions ?? 0) + 1 };
      }
      if (itemKind === 'torch') return { ...prev, gold: g, torches: (prev.torches ?? 0) + 1 };
      return { ...prev, gold: g, bossRunes: (prev.bossRunes ?? 0) + 1 };
    });
  };

  const handleBuyPeddlerOffer = (offerId: string) => {
    const merchant = wanderingMerchantRef.current;
    const item = WANDERING_PEDDLER_STOCK.find((x) => x.id === offerId);
    if (!merchant || !item) return;
    const alreadyOwned =
      merchant.purchasedIds.includes(offerId) ||
      Boolean(item.skinId && (heroRef.current.unlockedMerchantSkins ?? []).includes(item.skinId));
    const purchase = executeInGamePurchase({
      sku: buildShopSku('peddler', item.id),
      label: item.name,
      currency: 'gold',
      cost: item.goldCost,
      currentBalance: heroRef.current.gold,
      alreadyOwned,
    });
    if (!purchase.ok) {
      if (purchase.errorCode === 'insufficient_funds') {
        soundFx.playHit();
      }
      return;
    }
    soundFx.playVictory();
    const prev = heroRef.current;
    if (prev.gold < item.goldCost) return;
    setWanderingMerchant((m) =>
      m ? { ...m, purchasedIds: [...m.purchasedIds, offerId] } : null
    );
    const g = prev.gold - item.goldCost;
    let nextHero: HeroBuildState = { ...prev, gold: g };
    if (item.kind === 'view_potion') {
      nextHero = { ...prev, gold: g, viewDistancePotions: (prev.viewDistancePotions ?? 0) + 1 };
    } else if (item.kind === 'cleansing_potion') {
      nextHero = { ...prev, gold: g, cleansingPotions: (prev.cleansingPotions ?? 0) + 1 };
    } else if (item.kind === 'boss_rune') {
      nextHero = { ...prev, gold: g, bossRunes: (prev.bossRunes ?? 0) + 1 };
    } else if (item.kind === 'raid_rune_t5') {
      nextHero = {
        ...prev,
        gold: g,
        raidRunes: (prev.raidRunes ?? 0) + 1,
        raidConsumables: {
          ...(prev.raidConsumables ?? {}),
          5: (prev.raidConsumables?.[5] ?? 0) + 1,
        },
      };
    } else if (item.kind === 'skin' && item.skinId) {
      const curSkins = prev.unlockedMerchantSkins ?? [];
      nextHero = {
        ...prev,
        gold: g,
        unlockedMerchantSkins: curSkins.includes(item.skinId)
          ? curSkins
          : [...curSkins, item.skinId],
      };
    }
    heroRef.current = nextHero;
    setHero(nextHero);
    persistGameState('inventory_change', nextHero);
    setWorldMessage(`Purchased ${item.name} from ${merchant.name}!`);
  };

  const handleStartCaravanWave = () => {
    const ambush = caravanAmbushRef.current;
    if (!ambush) return;
    const enemyId = pickCaravanWaveEnemyId(ambush.biomeId, ambush.wave);
    const baseTpl = ENEMY_BESTIARY[enemyId] ?? Object.values(ENEMY_BESTIARY)[0];
    if (!baseTpl) return;
    const waveMult = ambush.wave === 2 ? 1.25 : 1.0;
    const boostedTpl: EnemyTemplate = {
      ...baseTpl,
      name: `${baseTpl.name} (Caravan Wave ${ambush.wave}/2)`,
      hp: Math.round(baseTpl.hp * waveMult),
      atk: Math.round(baseTpl.atk * waveMult),
      mag: Math.round(baseTpl.mag * waveMult),
      goldReward: Math.round(baseTpl.goldReward * 2),
      isBoss: false,
    };
    setShowCaravanModal(false);
    const caravanEntity: RoamingEntity = {
      id: `caravan-${ambush.id}-w${ambush.wave}-${Date.now()}`,
      enemyId: baseTpl.id,
      sprite: baseTpl.id as SpriteKey,
      name: boostedTpl.name,
      x: ambush.x,
      y: ambush.y,
      biome: ambush.biomeId,
      tier: Math.max(baseTpl.tier, heroRef.current.tier),
      level: Math.max(baseTpl.level, heroRef.current.level + (ambush.wave === 2 ? 2 : 0)),
      isBoss: false,
      defeated: false,
    };
    soundFx.playEncounter();
    initiateCombat(caravanEntity, { closeModals: true, customTemplate: boostedTpl });
  };

  const exitPhysicalGauntletFloorToArchive = (returnToArchiveHub = true) => {
    dispatchInputFlush();
    overworldMonsterAiMapRef.current.clear();
    activeGauntletFloorRef.current = null;
    setActiveGauntletFloor(null);
    setCameraPan({ x: 0, y: 0 });
    if (returnToArchiveHub) {
      setActiveTownId(ASTRAL_SPIRE_REALM_ID);
      const hubPos = { x: 12, y: 11 };
      townHeroPosRef.current = hubPos;
      setTownHeroPos(hubPos);
      overworldHeroFloatRef.current = {
        x: hubPos.x + 0.5,
        y: hubPos.y + 0.5,
      };
    }
  };

  const enterPhysicalGauntletFloor = (
    overrideRun?: GauntletRunState,
    opts?: { forceReroll?: boolean }
  ) => {
    const run = overrideRun ?? gauntletActiveRunRef.current;
    if (!run || !run.active) return;
    dispatchInputFlush();
    overworldMonsterAiMapRef.current.clear();
    const isAscended = Boolean(getEffectiveAscensionId(heroRef.current));
    const generated = generateGauntletFloor({
      floor: run.floor,
      seed: opts?.forceReroll ? undefined : run.floorSeed,
      preferredBlueprintId: opts?.forceReroll ? undefined : run.blueprintId,
      preferredOrientation: opts?.forceReroll ? undefined : run.orientation,
      preferredModifierId: opts?.forceReroll
        ? undefined
        : (run.modifierId as CelestialModifierId | undefined),
      recentBlueprintIds: run.recentBlueprintIds,
      isAscended,
    });

    // Apply previously defeated entities if resuming an in-progress floor from save
    const defeatedSet = new Set(opts?.forceReroll ? [] : run.defeatedFloorEntityIds ?? []);
    const hydratedEntities = generated.entities.map((e) =>
      defeatedSet.has(e.id) ? { ...e, defeated: true } : e
    );
    const guardianDefeated =
      defeatedSet.has(generated.guardianEntityId) ||
      hydratedEntities.every((e) => e.defeated);
    const hydratedFloor: GeneratedGauntletFloor = {
      ...generated,
      entities: hydratedEntities,
    };

    const nextRecent = Array.from(
      new Set([generated.blueprintId, ...(run.recentBlueprintIds ?? [])])
    ).slice(0, 6);
    const syncedRun: GauntletRunState = {
      ...run,
      awaitingSanctuaryChoice: false,
      floorSeed: generated.seed,
      blueprintId: generated.blueprintId,
      blueprintName: generated.blueprintName,
      orientation: generated.orientation,
      modifierId: generated.modifier.id,
      modifierLabel: generated.modifier.label,
      stairsUnlocked: Boolean(run.stairsUnlocked || guardianDefeated),
      defeatedFloorEntityIds: Array.from(defeatedSet),
      usedAlcoveIds: opts?.forceReroll ? [] : run.usedAlcoveIds ?? [],
      recentBlueprintIds: nextRecent,
    };

    gauntletActiveRunRef.current = syncedRun;
    setGauntletActiveRun(syncedRun);
    setHero((prev) => ({
      ...prev,
      gauntletActiveRun: syncedRun,
    }));
    activeGauntletFloorRef.current = hydratedFloor;
    setActiveGauntletFloor(hydratedFloor);
    gauntletFloorHeroPosRef.current = { ...generated.spawnPos };
    setGauntletFloorHeroPos({ ...generated.spawnPos });
    overworldHeroFloatRef.current = {
      x: generated.spawnPos.x + 0.5,
      y: generated.spawnPos.y + 0.5,
    };
    setCameraPan({ x: 0, y: 0 });
    setShowGauntletModal(false);
    setPostCombatGraceUntilMs(Date.now() + 2400);
    if (generated.isApexBossFloor) {
      soundFx.playBossFloorHorn();
    } else {
      soundFx.playGauntletAscent();
    }
    setWorldMessage(
      `Spire Floor ${generated.floor} · ${generated.blueprintName} (${generated.modifier.label}) — Defeat ${generated.guardianName} to unseal the Ascendant Stairs!`
    );
  };

  const handleStartGauntletRun = (startFloor = 1) => {
    const h = heroRef.current;
    const devModeActive = Boolean(
      devSessionRef.current && devSessionRef.current.expiresAt > Date.now()
    );
    if (!devModeActive && (h.tier < 10 || h.level < 250)) {
      soundFx.playHit();
      setWorldMessage(
        `Shattered Gauntlet (Endless Spire) unlocks at Hero Tier 10 & Level 250 (currently Tier ${h.tier} · Lv.${h.level}).`
      );
      return;
    }
    const initialRun: GauntletRunState = {
      active: true,
      floor: Math.max(1, startFloor),
      awaitingSanctuaryChoice: false,
      blessings: { damagePct: 0, dodgePct: 0, maxWardPct: 0 },
      carryover: {
        hp: h.hp,
        resource: h.resource ?? getHeroMaxResource(h, forgeEndgameRef.current),
        ward: 0,
        statuses: [],
        statMods: [],
      },
      earnedGold: 0,
      earnedXp: 0,
      runesEarned: 0,
      startedAt: Date.now(),
      stairsUnlocked: false,
      defeatedFloorEntityIds: [],
      usedAlcoveIds: [],
      recentBlueprintIds: [],
    };
    gauntletActiveRunRef.current = initialRun;
    setGauntletActiveRun(initialRun);
    setHero((prev) => ({
      ...prev,
      gauntletActiveRun: initialRun,
      astralSpireQuest: {
        accepted: true,
        spokeToAquarius: Boolean(prev.astralSpireQuest?.spokeToAquarius),
        visitedGauntlet: true,
        visitedConstellation: Boolean(prev.astralSpireQuest?.visitedConstellation),
        completed: Boolean(prev.astralSpireQuest?.completed),
      },
    }));
    enterPhysicalGauntletFloor(initialRun, { forceReroll: true });
  };

  const handleFightGauntletFloor = (overrideRun?: GauntletRunState, isEliteGamble = false) => {
    const run = overrideRun ?? gauntletActiveRunRef.current;
    if (!run || !run.active) return;
    if (!isEliteGamble) {
      enterPhysicalGauntletFloor(run, { forceReroll: false });
      return;
    }
    const isAscended = Boolean(getEffectiveAscensionId(heroRef.current));
    const spec = buildGauntletEncounterSpec(run.floor, { isEliteGamble: true, isAscended });
    const celestialTpl = buildScaledCelestialTemplate(spec.enemyId, run.floor, {
      isAscended,
      isElite: true,
      overrideName: spec.floorTitle,
    });
    const rawTpl =
      celestialTpl ??
      ENEMY_BESTIARY[spec.enemyId] ??
      CUSTOM_ENDGAME_BESTIARY[spec.enemyId] ??
      getGauntletBossTemplateFallback(spec.enemyId) ??
      Object.values(ENEMY_BESTIARY)[0];
    if (!rawTpl) return;

    const scaledTpl: EnemyTemplate = celestialTpl
      ? {
          ...celestialTpl,
          isBoss: true,
          hp: Math.round(celestialTpl.hp * 1.18),
        }
      : {
          ...rawTpl,
          name: spec.floorTitle,
          tier: spec.scaledTier,
          level: spec.enemyLevel,
          isBoss: true,
        };
    setShowGauntletModal(false);

    const gauntletEntity: RoamingEntity = {
      id: `gauntlet-f${run.floor}-gamble-${Date.now()}`,
      enemyId: rawTpl.id,
      sprite: getGauntletEnemySprite(rawTpl.id),
      name: spec.floorTitle,
      x: ASTRAL_SPIRE_COORDS.x,
      y: ASTRAL_SPIRE_COORDS.y,
      biome: 'japan',
      tier: scaledTpl.tier,
      level: scaledTpl.level,
      isBoss: true,
      isDungeonEncounter: false,
      defeated: false,
    };
    soundFx.playBossFloorHorn();
    initiateCombat(gauntletEntity, { closeModals: true, customTemplate: scaledTpl });
  };

  const handleChooseSanctuaryBoon = (choice: SanctuaryBoonChoice) => {
    const run = gauntletActiveRunRef.current;
    if (!run || !run.active) return;
    if (choice.kind === 'spring') {
      const h = heroRef.current;
      const maxRes = getHeroMaxResource(h, forgeEndgameRef.current);
      const curCarry = run.carryover ?? {
        hp: h.hp,
        resource: h.resource ?? maxRes,
        ward: 0,
        statuses: [],
        statMods: [],
      };
      const nextHp = Math.min(h.maxHp, Math.max(1, curCarry.hp + Math.round(h.maxHp * 0.6)));
      const nextRes = Math.min(maxRes, curCarry.resource + Math.round(maxRes * 0.6));
      const estWard = Math.max(50, Math.round(h.maxHp * 0.2));
      const nextRun: GauntletRunState = {
        ...run,
        awaitingSanctuaryChoice: false,
        carryover: {
          ...curCarry,
          hp: nextHp,
          resource: nextRes,
          ward: Math.round(curCarry.ward + estWard * 0.6),
          statuses: [],
          statMods: curCarry.statMods.filter((m) => m.direction === 'up'),
        },
      };
      soundFx.playShrineActivate();
      gauntletActiveRunRef.current = nextRun;
      setGauntletActiveRun(nextRun);
      setHero((prev) => ({
        ...prev,
        hp: nextHp,
        resource: nextRes,
        overworldAfflictions: [],
        bloodMageSelfBleed: null,
        gauntletActiveRun: nextRun,
      }));
      setWorldMessage('Restorative Spring: Restored 60% HP, Resource & Ward and cleansed debuffs!');
      enterPhysicalGauntletFloor(nextRun, { forceReroll: true });
      return;
    }
    if (choice.kind === 'blessing') {
      const amt = choice.stat === 'damagePct' ? 15 : choice.stat === 'dodgePct' ? 10 : 20;
      const nextRun: GauntletRunState = {
        ...run,
        awaitingSanctuaryChoice: false,
        blessings: {
          ...run.blessings,
          [choice.stat]: run.blessings[choice.stat] + amt,
        },
      };
      soundFx.playGauntletAscent();
      gauntletActiveRunRef.current = nextRun;
      setGauntletActiveRun(nextRun);
      setHero((prev) => ({ ...prev, gauntletActiveRun: nextRun }));
      setWorldMessage(`Astral Blessing Claimed! Gained +${amt}% ${choice.stat.replace('Pct', '')} for this Gauntlet run.`);
      enterPhysicalGauntletFloor(nextRun, { forceReroll: true });
      return;
    }
    // Gamble of Fate -> immediate Celestial Elite ambusher before entering the next physical floor
    const nextRun: GauntletRunState = {
      ...run,
      awaitingSanctuaryChoice: false,
    };
    gauntletActiveRunRef.current = nextRun;
    setGauntletActiveRun(nextRun);
    setHero((prev) => ({ ...prev, gauntletActiveRun: nextRun }));
    handleFightGauntletFloor(nextRun, true);
  };

  const handleAbandonGauntletRun = () => {
    const run = gauntletActiveRunRef.current;
    gauntletActiveRunRef.current = null;
    setGauntletActiveRun(null);
    setHero((prev) => ({ ...prev, gauntletActiveRun: null }));
    setShowGauntletModal(false);
    exitPhysicalGauntletFloorToArchive(Boolean(activeGauntletFloorRef.current));
    if (run) {
      setWorldMessage(
        `Exited Shattered Gauntlet at Floor ${run.floor}. Spoils banked (${run.earnedGold.toLocaleString()} G · ${run.earnedXp.toLocaleString()} XP).`
      );
    }
  };

  const handleChallengeHades = () => {
    if (forgeEndgameRef.current.reapedSouls < TARTARUS_SOUL_REQUIREMENT) {
      soundFx.playHit();
      setWorldMessage(
        `Gates of Tartarus Sealed: Reap ${TARTARUS_SOUL_REQUIREMENT - forgeEndgameRef.current.reapedSouls} more rogue souls for Death.`
      );
      return;
    }
    const isAscended = Boolean(getEffectiveAscensionId(heroRef.current));
    const tpl = scaleCustomEndgameTemplateForAscension(
      CUSTOM_ENDGAME_BESTIARY.hades_underworld_boss,
      isAscended
    );
    setShowDeathsLedgerModal(false);
    const hadesEntity: RoamingEntity = {
      id: `hades-boss-${Date.now()}`,
      enemyId: tpl.id,
      sprite: 'hades_underworld_boss',
      name: tpl.name,
      x: 269,
      y: 80,
      biome: 'southern_europe',
      tier: tpl.tier,
      level: tpl.level,
      isBoss: true,
      defeated: false,
    };
    soundFx.playBossFloorHorn();
    initiateCombat(hadesEntity, { closeModals: true, customTemplate: tpl });
  };

  const handleCollectCrucible = () => {
    const pending = computeStrongholdCruciblePending(forgeEndgameRef.current.stronghold);
    const total = pending.viewDistancePotions + pending.cleansingPotions + pending.soulTonics;
    if (total <= 0) return;
    soundFx.playStrongholdUpgrade();
    setForgeEndgame((prev) => ({
      ...prev,
      reapedSouls: prev.reapedSouls + pending.soulTonics * 12,
      stronghold: {
        ...prev.stronghold,
        lastCrucibleCollectAt: Date.now(),
      },
      updatedAt: Date.now(),
    }));
    setHero((prev) => ({
      ...prev,
      viewDistancePotions: (prev.viewDistancePotions ?? 0) + pending.viewDistancePotions,
      cleansingPotions: (prev.cleansingPotions ?? 0) + pending.cleansingPotions,
    }));
    setWorldMessage(
      `Collected Pale Bastion Crucible: +${pending.viewDistancePotions} View Potion(s), +${pending.cleansingPotions} Cleansing Potion(s)${
        pending.soulTonics > 0 ? `, +${pending.soulTonics * 12} Reaped Souls` : ''
      }!`
    );
  };

  const handleUpgradeStrongholdWing = (wing: 'crucible' | 'trophies' | 'stables') => {
    const cur = forgeEndgameRef.current;
    const currentLv =
      wing === 'crucible'
        ? cur.stronghold.soulCrucibleLevel
        : wing === 'trophies'
        ? cur.stronghold.trophyHallLevel
        : cur.stronghold.stablesLevel;
    const cost = getStrongholdUpgradeCost(wing, currentLv);
    if (!cost) return;
    const hasMats = Object.entries(cost.materials).every(
      ([mId, amt]) => (cur.salvageMaterials[mId as SalvageMaterialId] ?? 0) >= (amt ?? 0)
    );
    if (heroRef.current.gold < cost.gold || cur.reapedSouls < cost.reapedSouls || !hasMats) {
      soundFx.playHit();
      return;
    }
    const nextMats = { ...cur.salvageMaterials };
    for (const [mId, amt] of Object.entries(cost.materials)) {
      if (typeof amt === 'number' && amt > 0) {
        nextMats[mId as SalvageMaterialId] = Math.max(
          0,
          (nextMats[mId as SalvageMaterialId] ?? 0) - amt
        );
      }
    }
    const nextForge: LocalForgeEndgameSave = {
      ...cur,
      reapedSouls: Math.max(0, cur.reapedSouls - cost.reapedSouls),
      salvageMaterials: nextMats,
      stronghold: {
        ...cur.stronghold,
        soulCrucibleLevel: wing === 'crucible' ? cost.nextLevel : cur.stronghold.soulCrucibleLevel,
        trophyHallLevel: wing === 'trophies' ? cost.nextLevel : cur.stronghold.trophyHallLevel,
        stablesLevel: wing === 'stables' ? cost.nextLevel : cur.stronghold.stablesLevel,
      },
      updatedAt: Date.now(),
    };
    soundFx.playStrongholdUpgrade();
    setForgeEndgame(nextForge);
    setHero((prev) => {
      const nextDraft = { ...prev, gold: Math.max(0, prev.gold - cost.gold) };
      const totals = computeHeroTotalStats(nextDraft, nextForge);
      return {
        ...nextDraft,
        maxHp: totals.maxHp,
        hp: Math.min(totals.maxHp, nextDraft.hp),
      };
    });
    setWorldMessage(`Pale Bastion ${wing.toUpperCase()} upgraded to Level ${cost.nextLevel}!`);
  };

  const handleStartColosseumTournament = (
    arenaId: ColosseumArenaDef['id'],
    wagerKind: 'gold' | 'souls',
    wagerAmount: number
  ) => {
    if (wagerKind === 'gold' && heroRef.current.gold < wagerAmount) {
      soundFx.playHit();
      return;
    }
    if (wagerKind === 'souls' && forgeEndgameRef.current.reapedSouls < wagerAmount) {
      soundFx.playHit();
      return;
    }
    if (wagerKind === 'gold') {
      setHero((prev) => ({ ...prev, gold: Math.max(0, prev.gold - wagerAmount) }));
    } else {
      setForgeEndgame((prev) => ({
        ...prev,
        reapedSouls: Math.max(0, prev.reapedSouls - wagerAmount),
        updatedAt: Date.now(),
      }));
    }
    const nextSession: ColosseumSessionState = {
      active: true,
      arenaId,
      round: 1,
      wagerKind,
      wagerAmount,
    };
    setColosseumSession(nextSession);
    colosseumSessionRef.current = nextSession;
    handleFightColosseumRound(nextSession);
  };

  const handleFightColosseumRound = (overrideSession?: ColosseumSessionState) => {
    const sess = overrideSession ?? colosseumSessionRef.current;
    if (!sess || !sess.active) return;
    const arena = EUROPEAN_COLOSSEUMS.find((a) => a.id === sess.arenaId) ?? EUROPEAN_COLOSSEUMS[0];
    const isAscended = Boolean(getEffectiveAscensionId(heroRef.current));
    const built = buildColosseumRoundEnemyTemplate(
      arena,
      sess.round,
      heroRef.current.tier,
      heroRef.current.level,
      isAscended
    );
    setActiveColosseumArenaId(null);
    const colEntity: RoamingEntity = {
      id: `colosseum-${arena.id}-r${sess.round}-${Date.now()}`,
      enemyId: built.template.id,
      sprite: built.opponent.sprite,
      name: built.template.name,
      x: arena.x,
      y: arena.y,
      biome: arena.biome,
      tier: built.template.tier,
      level: built.template.level,
      isBoss: sess.round === 4,
      defeated: false,
    };
    soundFx.playColosseumGong();
    initiateCombat(colEntity, { closeModals: true, customTemplate: built.template });
  };

  const handleEnterStygianRiftStage = () => {
    const rift = activeStygianRiftRef.current;
    if (!rift) return;
    const stageEnemyId = rift.stage === 'adds' ? 'stygian_rift_add' : rift.bossId;
    const rawTpl = CUSTOM_ENDGAME_BESTIARY[stageEnemyId];
    if (!rawTpl) return;
    const tpl = scaleCustomEndgameTemplateForAscension(
      rawTpl,
      Boolean(getEffectiveAscensionId(heroRef.current))
    );
    setShowStygianRiftModal(false);
    const riftEntity: RoamingEntity = {
      id: `stygian-rift-${rift.id}-${rift.stage}`,
      enemyId: tpl.id,
      sprite: stageEnemyId as SpriteKey,
      name: tpl.name,
      x: rift.x,
      y: rift.y,
      biome: rift.biomeId,
      tier: tpl.tier,
      level: tpl.level,
      isBoss: rift.stage === 'boss',
      defeated: false,
    };
    soundFx.playStygianRiftHum();
    initiateCombat(riftEntity, { closeModals: true, customTemplate: tpl });
  };

  const handleEquipSpriteSkin = (skinId: HeroSpriteSkinId) => {
    const prevHero = heroRef.current;
    if (
      skinId !== 'class_default' &&
      !isTransformationSkinUnlocked(skinId, prevHero.level, prevHero.unlockedSubClasses)
    ) {
      soundFx.playHit();
      setWorldMessage(
        'This transformation sprite is locked until you reach its required level.'
      );
      return;
    }
    soundFx.playObelisk();
    const prevVisualKey = SpriteManager.resolveVisualKey(prevHero);
    const nextHero: HeroBuildState = {
      ...prevHero,
      equippedSpriteSkin: skinId,
      classSpriteSkins: {
        ...(prevHero.classSpriteSkins ?? {}),
        [prevHero.archetype]: skinId,
      },
    };
    const nextVisualKey = SpriteManager.resolveVisualKey(nextHero);
    SpriteManager.invalidateHeroSpriteCache([prevVisualKey, nextVisualKey]);
    heroRef.current = nextHero;
    setHero(nextHero);
    persistGameState('inventory_change', nextHero);
  };

  const handleEquipCrownAccessory = (crownId: CrownAccessoryId) => {
    soundFx.playObelisk();
    const prevHero = heroRef.current;
    const activeVisualKey = SpriteManager.resolveVisualKey(prevHero);
    const nextHero: HeroBuildState = {
      ...prevHero,
      equippedCrownAccessory: crownId,
    };
    SpriteManager.invalidateHeroSpriteCache([activeVisualKey]);
    heroRef.current = nextHero;
    setHero(nextHero);
    persistGameState('inventory_change', nextHero);
  };

  const handleGrantStorePurchase = (
    product: PremiumStoreProduct,
    receipt: PurchaseProductResult
  ) => {
    const now = Date.now();
    const prev = heroRef.current;
    const grantRes = applyStoreProductGrant(prev.premiumStore, product, receipt, now);
    if (grantRes.duplicateBlocked) {
      setWorldMessage(
        `${product.title} was already granted on this receipt — duplicate grant prevented.`
      );
      return;
    }
    const nextEnt = grantRes.entitlements;
    const baseDecks =
      prev.duelistDecks && prev.duelistDecks.length > 0
        ? [...prev.duelistDecks]
        : createInitialDuelistDecks(prev);
    const targetDeckCount = 3 + nextEnt.bonusDeckSlots;
    while (baseDecks.length < targetDeckCount) {
      const slotNum = baseDecks.length + 1;
      baseDecks.push({
        id: `preset_${slotNum}`,
        name: `Royal Folio #${slotNum}`,
        biomeAffinity: 'all',
        cardIds: [...(baseDecks[0]?.cardIds ?? [])],
        updatedAt: now,
      });
    }

    const nextHero: HeroBuildState = {
      ...prev,
      duelistDecks: baseDecks,
      premiumStore: nextEnt,
    };
    heroRef.current = nextHero;
    setHero(nextHero);
    persistGameState('inventory_change', nextHero);

    setWorldMessage(
      grantRes.cappedWarning
        ? `Store Purchase Granted: ${product.title} synced to your chronicle. (${grantRes.cappedWarning})`
        : `Store Purchase Granted: ${product.title} synced to your chronicle.`
    );
  };

  const handleRestoreStorePurchases = (restoredSkus: string[], message: string) => {
    const now = Date.now();
    const prev = heroRef.current;
    const restoredEnt = applyRestoredStoreEntitlements(prev.premiumStore, restoredSkus, now);
    const baseDecks =
      prev.duelistDecks && prev.duelistDecks.length > 0
        ? [...prev.duelistDecks]
        : createInitialDuelistDecks(prev);
    while (baseDecks.length < 3 + restoredEnt.bonusDeckSlots) {
      const slotNum = baseDecks.length + 1;
      baseDecks.push({
        id: `preset_${slotNum}`,
        name: `Royal Folio #${slotNum}`,
        biomeAffinity: 'all',
        cardIds: [...(baseDecks[0]?.cardIds ?? [])],
        updatedAt: now,
      });
    }

    const nextHero: HeroBuildState = {
      ...prev,
      duelistDecks: baseDecks,
      premiumStore: restoredEnt,
    };
    heroRef.current = nextHero;
    setHero(nextHero);
    persistGameState('inventory_change', nextHero);
    setWorldMessage(message);
  };

  const handleSaveDuelistDeckPreset = (preset: DuelistDeckPreset) => {
    setHero((prev) => {
      const maxDecks = 3 + (prev.premiumStore?.bonusDeckSlots ?? 0);
      const existing =
        prev.duelistDecks && prev.duelistDecks.length > 0
          ? prev.duelistDecks
          : createInitialDuelistDecks(prev);
      const next = existing.some((p) => p.id === preset.id)
        ? existing.map((p) => (p.id === preset.id ? preset : p))
        : [...existing, preset].slice(0, maxDecks);
      return {
        ...prev,
        duelistDecks: next,
        activeDuelistDeckId: preset.id,
      };
    });
  };

  const handleSelectDuelistDeck = (presetId: string) => {
    setHero((prev) => ({
      ...prev,
      activeDuelistDeckId: presetId,
    }));
  };

  const handleEquipDuelistRewardCosmetic = (kind: 'skin' | 'crown', id: string) => {
    if (kind === 'skin') {
      handleEquipSpriteSkin(id as HeroSpriteSkinId);
    } else {
      handleEquipCrownAccessory(id as CrownAccessoryId);
    }
  };

  const handleRecordDuelistOutcome = ({
    duelistId,
    won,
  }: {
    duelistId: string;
    won: boolean;
  }): { newlyUnlockedCosmetic: boolean } => {
    const duelist = NPC_DUELISTS_BY_ID[duelistId];
    if (!duelist) return { newlyUnlockedCosmetic: false };
    if (!won) {
      appendLiveFeed({
        category: 'system',
        title: `Soulbound Chronicles Defeat vs ${duelist.name}`,
        detail: `Adjust your deck in Deck Builder and challenge ${duelist.name} again.`,
      });
      return { newlyUnlockedCosmetic: false };
    }

    const alreadyUnlocked = (heroRef.current.unlockedDuelistCosmetics ?? []).includes(
      duelist.cosmeticReward.id
    );
    const zqDuelPreview = advanceZoneQuestsOnEvent(heroRef.current, {
      kind: 'duel',
      biome: duelist.biome,
      duelistId: duelist.id,
    });

    setHero((prev) => {
      const prevCosmetics = prev.unlockedDuelistCosmetics ?? [];
      const nextCosmetics = prevCosmetics.includes(duelist.cosmeticReward.id)
        ? prevCosmetics
        : [...prevCosmetics, duelist.cosmeticReward.id];

      const nextBuff: DuelistTempBuff = {
        id: duelist.buffReward.id,
        sourceDuelistId: duelist.id,
        sourceDuelistName: duelist.name,
        biomeId: duelist.biome,
        title: duelist.buffReward.title,
        stat: duelist.buffReward.stat,
        pct: duelist.buffReward.pct,
        remainingSec: duelist.buffReward.durationSec,
        durationSec: duelist.buffReward.durationSec,
      };
      const prevBuffs = (prev.temporaryDuelistBuffs ?? []).filter((b) => b.id !== nextBuff.id);
      const nextBuffs = [...prevBuffs, nextBuff];

      const baseDraft: HeroBuildState = {
        ...prev,
        gold: prev.gold + duelist.goldReward,
        souls: (prev.souls ?? 150) + duelist.soulsReward,
        duelistWins: {
          ...(prev.duelistWins ?? {}),
          [duelist.id]: (prev.duelistWins?.[duelist.id] ?? 0) + 1,
        },
        unlockedDuelistCosmetics: nextCosmetics,
        temporaryDuelistBuffs: nextBuffs,
        grind: {
          ...(prev.grind ?? ({} as HeroBuildState['grind'])),
          goldEarnedTotal: (prev.grind?.goldEarnedTotal ?? 0) + duelist.goldReward,
        },
      };
      const draft = advanceZoneQuestsOnEvent(baseDraft, {
        kind: 'duel',
        biome: duelist.biome,
        duelistId: duelist.id,
      }).hero;
      const totals = computeHeroTotalStats(draft, forgeEndgameRef.current);
      const hpDiff = Math.max(0, totals.maxHp - prev.maxHp);
      return {
        ...draft,
        maxHp: totals.maxHp,
        hp: Math.min(totals.maxHp, prev.hp + hpDiff),
      };
    });

    appendLiveFeed({
      category: 'loot',
      title: `Soulbound Chronicles Victory vs ${duelist.name}`,
      detail: `${!alreadyUnlocked ? `Unlocked ${duelist.cosmeticReward.name} · ` : ''}Gained ${duelist.buffReward.title} (+${duelist.buffReward.pct}% ${formatBuffStatLabel(duelist.buffReward.stat)}) + ${duelist.soulsReward} Souls + ${duelist.goldReward}g.`,
    });
    for (const notice of zqDuelPreview.notices) {
      appendLiveFeed({
        category: notice.category,
        title: notice.title,
        detail: notice.detail,
        biomeLabel: BIOMES[duelist.biome]?.name,
      });
      setWorldMessage(`${notice.title} — ${notice.detail}`);
    }
    return { newlyUnlockedCosmetic: !alreadyUnlocked };
  };

  const handleCombatVictory = (
    xpGained: number,
    goldGained: number,
    remainingHp: number,
    wasBoss: boolean,
    enemyId: string,
    damageDealt: number,
    synergiesTriggered: number,
    droppedItems: LootItemInstance[],
    remainingResource: number,
    droppedConsumables: ConsumableDrops,
    raidState?: PersistentRaidState,
    tamedPetId?: string,
    carryoverSnapshot?: CombatCarryoverSnapshot,
    exitAfterVictory = false,
    defeatedAddEntityIds: string[] = []
  ) => {
    const currentCombat = activeCombatEntity;
    const pulledAddsSnapshot = activeCombatReinforcementsRef.current;
    const defeatedAddIdSet = new Set(defeatedAddEntityIds);
    const clearedAddIdSet = new Set<string>([
      ...defeatedAddEntityIds,
      ...pulledAddsSnapshot.map((a) => a.entity.id),
    ]);
    const defeatedAddSpecs = pulledAddsSnapshot.filter((a) => defeatedAddIdSet.has(a.entity.id));
    if (pulledAddsSnapshot.length > 0) {
      const pulledIds = new Set(pulledAddsSnapshot.map((a) => a.entity.id));
      setInBattleEntityIds((prev) => prev.filter((id) => !pulledIds.has(id)));
      setActiveCombatReinforcements([]);
    }
    const combatId = currentCombat?.id ?? '';
    if (combatId.startsWith('bastion-training-')) {
      handleTrainingEnd('return');
      return;
    }
    const isDungeonEncounter = Boolean(currentCombat?.isDungeonEncounter);
    const isCaravanEncounter = combatId.startsWith('caravan-');
    const isGauntletEncounter = combatId.startsWith('gauntlet-');
    const isColosseumEncounter = combatId.startsWith('colosseum-');
    const isStygianRiftEncounter = combatId.startsWith('stygian-rift-');
    const isSeasonalEncounter = Boolean(currentCombat?.seasonalEventId) || combatId.startsWith('seasonal-');
    const isHadesBoss = enemyId === 'hades_underworld_boss';
    const isStandardRealmGodVictory = isImmortalEnemyId(enemyId);
    const bestedStandardRealmId: ThroneRealmId | null = isStandardRealmGodVictory
      ? resolveRealmIdFromImmortal(enemyId)
      : null;

    if (bestedStandardRealmId) {
      const prevOuterDefeated = outerRealmProgressRef.current.defeatedStandardRealms ?? [];
      const prevHeroDefeated = heroRef.current.defeatedStandardRealms ?? [];
      const combinedDefeated = Array.from(
        new Set([...prevOuterDefeated, ...prevHeroDefeated, bestedStandardRealmId])
      );
      const wasIcelandUnlocked = Boolean(
        heroRef.current.icelandRealmRoomUnlocked ||
          outerRealmProgressRef.current.icelandRealmRoomUnlocked
      );
      const nowIcelandUnlocked =
        wasIcelandUnlocked || hasDefeatedAllStandardRealms(combinedDefeated);

      setOuterRealmProgress((prev) => ({
        ...prev,
        defeatedStandardRealms: Array.from(
          new Set([...(prev.defeatedStandardRealms ?? []), ...combinedDefeated])
        ),
        icelandRealmRoomUnlocked: Boolean(prev.icelandRealmRoomUnlocked || nowIcelandUnlocked),
      }));

      if (!wasIcelandUnlocked && nowIcelandUnlocked) {
        soundFx.playImmortalSealBreak();
        setShowIcelandUnlockBanner(true);
      }
    }

    const dungeonRunSnap = activeDungeonRunRef.current;
    const dungeonWave = currentCombat?.dungeonWave ?? dungeonRunSnap?.currentWave ?? 1;
    const completedDungeonDef =
      isDungeonEncounter && dungeonRunSnap && dungeonWave >= DUNGEON_TOTAL_WAVES
        ? STONEHENGE_DUNGEONS[dungeonRunSnap.dungeonId]
        : undefined;
    const soulHarvestEntry = bestedStandardRealmId
      ? ACT_SOUL_MANIFEST.find((m) => m.realmId === bestedStandardRealmId || m.bossId === enemyId)
      : ACT_SOUL_MANIFEST.find((m) => m.bossId === enemyId);
    const isUluruSerpentKill = Boolean(
      bestedStandardRealmId === 'uluru' || enemyId === 'immortal_rainbow_snake'
    );
    const isBeelzebubVictory = enemyId === 'raid_beelzebub';
    const wasIcelandSanctuaryUnlocked = Boolean(heroRef.current.icelandThingvellirUnlocked);
    const wasHarvestQuestUnsealed = Boolean(heroRef.current.paleRidersHarvestQuest?.hellUnsealed);
    const wasBeelzebubSlainBefore = Boolean(
      heroRef.current.paleRidersHarvestQuest?.beelzebubSlain ||
        heroRef.current.soulReliquary?.beelzebubSoulReaped
    );

    const wasBossRuneSpawn = Boolean(currentCombat?.isBossRuneSpawn);
    const wasWorldEvent = Boolean(currentCombat?.isWorldEvent);
    const combatBiomeId = currentCombat?.biome ?? currentBiome.id;

    setCustomCombatTemplate(undefined);

    const raidIntensityForReward: RaidIntensity =
      currentCombat?.raidIntensity ??
      raidState?.raidIntensity ??
      heroRef.current.raidIntensity ??
      'standard';
    const worldEventMarksGained = computeEncounterAetherMarks({
      enemyId,
      entityId: currentCombat?.id,
      packId: currentCombat?.packId,
      worldEventId: currentCombat?.worldEventId,
      enemyTier: currentCombat?.raidTier ?? currentCombat?.tier ?? heroRef.current.tier ?? 10,
      isBoss: wasBoss,
      isRaid: Boolean(currentCombat?.isRaid),
      isWorldEvent: wasWorldEvent,
      isSeasonalEncounter:
        isSeasonalEncounter ||
        Boolean(currentCombat?.seasonalEventId) ||
        Boolean(currentCombat?.id.startsWith('seasonal-')) ||
        Boolean(currentCombat?.id.startsWith('midwinter-')),
      seasonalEventId: currentCombat?.seasonalEventId,
      isRimeTouched: Boolean(currentCombat?.isRimeTouched),
      worldEventCurrencyReward: currentCombat?.worldEventCurrencyReward,
      raidIntensity: raidIntensityForReward,
    });
    const isDynamicOverworldEventMob = isDynamicOverworldEventEntity({
      entityId: currentCombat?.id,
      packId: currentCombat?.packId,
      worldEventId: currentCombat?.worldEventId,
      seasonalEventId: currentCombat?.seasonalEventId,
      isRimeTouched: currentCombat?.isRimeTouched,
    });
    const isLiveEventMob =
      !isDynamicOverworldEventMob &&
      Boolean(
        wasWorldEvent ||
          isSeasonalEncounter ||
          currentCombat?.seasonalEventId ||
          currentCombat?.isRimeTouched
      );
    const newlyClearedIds = new Set<string>([
      ...(currentCombat ? [currentCombat.id] : []),
      ...Array.from(clearedAddIdSet),
    ]);

    if (
      currentCombat &&
      !isDungeonEncounter &&
      !isCaravanEncounter &&
      !isGauntletEncounter &&
      !isColosseumEncounter &&
      !isStygianRiftEncounter &&
      !isHadesBoss
    ) {
      if (isLiveEventMob) {
        // Live event mobs remain active in the event rotation/respawn cycle rather than permanently despawning on kill
        setEntities((prev) =>
          prev.map((e) =>
            e.id === currentCombat.id
              ? { ...e, defeated: false }
              : clearedAddIdSet.has(e.id)
                ? { ...e, defeated: true }
                : e
          )
        );
      } else if (currentCombat.isRaid || currentCombat.isBossRuneSpawn) {
        setEntities((prev) =>
          prev
            .filter((e) => e.id !== currentCombat.id)
            .map((e) => (clearedAddIdSet.has(e.id) ? { ...e, defeated: true } : e))
        );
      } else {
        setEntities((prev) =>
          prev.map((e) =>
            newlyClearedIds.has(e.id) ? { ...e, defeated: true } : e
          )
        );
      }
    } else if (clearedAddIdSet.size > 0) {
      setEntities((prev) =>
        prev.map((e) => (clearedAddIdSet.has(e.id) ? { ...e, defeated: true } : e))
      );
    }

    // Mark defeated enemies inside the active PoE2 themed zone instance and clear Summoning Pad ONLY on defeat
    const clearedEngagementIds = Array.from(newlyClearedIds);
    const activeZoneSnap = activeZoneInstanceRef.current;
    const slainPadZoneId: string | null =
      currentCombat?.isPadSummon
        ? currentCombat.summoningPadZoneId ?? activeZoneSnap?.zoneId ?? null
        : null;
    if (slainPadZoneId && (!activeZoneSnap || activeZoneSnap.zoneId !== slainPadZoneId)) {
      const cachedPadZone = zoneSessionCacheRef.current.get(slainPadZoneId);
      if (cachedPadZone) {
        zoneSessionCacheRef.current.set(slainPadZoneId, {
          ...cachedPadZone,
          entities: cachedPadZone.entities.filter((e) => !e.isPadSummon),
        });
      }
    }
    let nextZoneEntitiesSnapshot = activeZoneSnap?.entities ?? null;
    if (
      activeZoneSnap &&
      !activeGauntletFloorRef.current &&
      (clearedEngagementIds.length > 0 || (slainPadZoneId && activeZoneSnap.zoneId === slainPadZoneId))
    ) {
      const nextZoneEntities = activeZoneSnap.entities
        .filter((e) => !(slainPadZoneId === activeZoneSnap.zoneId && e.isPadSummon && newlyClearedIds.has(e.id)))
        .map((e) => (newlyClearedIds.has(e.id) ? { ...e, defeated: true } : e));
      nextZoneEntitiesSnapshot = nextZoneEntities;
      const updatedZoneInst: GeneratedThemedZone = {
        ...activeZoneSnap,
        entities: nextZoneEntities,
      };
      activeZoneInstanceRef.current = updatedZoneInst;
      zoneSessionCacheRef.current.set(activeZoneSnap.zoneId, updatedZoneInst);
      setActiveZoneInstance(updatedZoneInst);
    }
    applyPostCombatDeaggroCooldown(
      overworldMonsterAiMapRef.current,
      overworldHeroFloatRef.current.x,
      overworldHeroFloatRef.current.y,
      Date.now(),
      {
        engagedIds: clearedEngagementIds,
        wasEscape: false,
      }
    );

    // Extra guaranteed drops & event state transitions
    const extraDroppedItems: LootItemInstance[] = [];
    let extraGold = 0;
    let extraBossRunes = 0;
    let extraReapedSouls = 0;
    let extraEventSouls = 0;
    let extraEventXp = 0;
    let completedLiveEventBuff: { buffId: ShrineBuffId; durationSec: number } | null = null;
    let completedLiveEventSummary: string | null = null;

    // 0. Live Dynamic Overworld Events (Ambush, 3-Wave Cursed Shrine, Warband Patrol, Vanguard Rescue)
    const curLiveEvent = activeLiveEventRef.current;
    if (
      curLiveEvent &&
      clearedEngagementIds.some((id) => curLiveEvent.entityIds.includes(id))
    ) {
      const activePool = nextZoneEntitiesSnapshot ?? entitiesRef.current;
      const stillAliveIds = curLiveEvent.entityIds.filter(
        (id) =>
          !newlyClearedIds.has(id) &&
          activePool.some((e) => e.id === id && !e.defeated)
      );

      if (stillAliveIds.length === 0) {
        if (curLiveEvent.wave < curLiveEvent.totalWaves) {
          const nextWave = curLiveEvent.wave + 1;
          const nextCount = Math.min(7, 3 + nextWave);
          const waveMapGrid =
            activeZoneSnap && !activeGauntletFloorRef.current
              ? activeZoneSnap.mapGrid
              : activeMapGrid;
          const spawnCenter =
            activeZoneSnap && !activeGauntletFloorRef.current
              ? zoneHeroPosRef.current
              : heroPosRef.current;
          const nextWaveEntities = buildLiveEventWaveEntities({
            eventId: curLiveEvent.id,
            kind: curLiveEvent.kind,
            wave: nextWave,
            count: nextCount,
            mapGrid: waveMapGrid,
            anchorPos: curLiveEvent.anchorPos ?? spawnCenter,
            heroTier: heroRef.current.tier,
            heroLevel: heroRef.current.level,
            timeOfDay: timeOfDayRef.current,
            nowMs: Date.now(),
            minRadius: 2.5,
            maxRadius: 6.2,
          });
          if (nextWaveEntities.length > 0) {
            const nextEv: OverworldLiveEvent = {
              ...curLiveEvent,
              wave: nextWave,
              totalFoesInWave: nextWaveEntities.length,
              entityIds: nextWaveEntities.map((e) => e.id),
            };
            activeLiveEventRef.current = nextEv;
            setActiveLiveEvent(nextEv);
            if (activeZoneSnap && !activeGauntletFloorRef.current) {
              const appendedEntities = [
                ...(nextZoneEntitiesSnapshot ?? activeZoneSnap.entities).filter(
                  (e) => !e.id.startsWith(`live-ev-${curLiveEvent.id}-`) || !e.defeated
                ),
                ...nextWaveEntities,
              ];
              const nextInst: GeneratedThemedZone = {
                ...activeZoneSnap,
                entities: appendedEntities,
              };
              activeZoneInstanceRef.current = nextInst;
              zoneSessionCacheRef.current.set(activeZoneSnap.zoneId, nextInst);
              setActiveZoneInstance(nextInst);
            } else {
              setEntities((prev) => [
                ...prev.filter(
                  (e) => !e.id.startsWith(`live-ev-${curLiveEvent.id}-`) || !e.defeated
                ),
                ...nextWaveEntities,
              ]);
            }
            soundFx.playObelisk();
            showEventBanner({
              id: `banner-wave-${Date.now()}`,
              archetype: curLiveEvent.kind,
              badge: `${curLiveEvent.title} · WAVE ${nextWave}/${curLiveEvent.totalWaves}`,
              title: `Wave ${nextWave} Emerges!`,
              subtitle: `Purge ${nextWaveEntities.length} escalating Shrine guardians to break the curse!`,
              accentHex: curLiveEvent.accentHex,
              createdAtMs: Date.now(),
              durationMs: 2500,
            });
          } else {
            activeLiveEventRef.current = null;
            setActiveLiveEvent(null);
          }
        } else {
          // Final wave/pack cleared — award live event completion bounty!
          extraGold += curLiveEvent.rewardGold;
          extraEventSouls += curLiveEvent.rewardSouls;
          extraEventXp += curLiveEvent.rewardXp;
          if (curLiveEvent.shrineBuffId && curLiveEvent.shrineBuffDurationSec) {
            completedLiveEventBuff = {
              buffId: curLiveEvent.shrineBuffId,
              durationSec: curLiveEvent.shrineBuffDurationSec,
            };
          }
          if (activeZoneSnap && !activeGauntletFloorRef.current) {
            const prunedEntities = (nextZoneEntitiesSnapshot ?? activeZoneSnap.entities).filter(
              (e) => !e.id.startsWith(`live-ev-${curLiveEvent.id}-`)
            );
            const nextInst: GeneratedThemedZone = {
              ...activeZoneSnap,
              entities: prunedEntities,
            };
            activeZoneInstanceRef.current = nextInst;
            zoneSessionCacheRef.current.set(activeZoneSnap.zoneId, nextInst);
            setActiveZoneInstance(nextInst);
          } else {
            setEntities((prev) =>
              prev.filter((e) => !e.id.startsWith(`live-ev-${curLiveEvent.id}-`))
            );
          }
          activeLiveEventRef.current = null;
          setActiveLiveEvent(null);
          const completionTitle =
            curLiveEvent.kind === 'cursed_shrine'
              ? 'Cursed Shrine Purified!'
              : curLiveEvent.kind === 'vanguard_rescue'
                ? 'Wayfarer Rescued!'
                : curLiveEvent.kind === 'warband'
                  ? 'Warband Routed!'
                  : 'Ambush Swarm Crushed!';
          completedLiveEventSummary = `${completionTitle} (+${curLiveEvent.rewardGold.toLocaleString()}g · +${curLiveEvent.rewardSouls} Souls · +${curLiveEvent.rewardXp.toLocaleString()} XP)`;
          showMicroToast({
            tileKey: `live-ev-done-${curLiveEvent.id}`,
            title: completionTitle,
            detail: `+${curLiveEvent.rewardGold.toLocaleString()} Gold · +${curLiveEvent.rewardSouls} Souls · +${curLiveEvent.rewardXp.toLocaleString()} XP${
              completedLiveEventBuff ? ' · Shrine Boon Active' : ''
            }`,
            accentHex: curLiveEvent.accentHex,
            category: 'shrine_buff',
            cooldownSec: 0,
          });
          appendLiveFeed({
            category: 'combat',
            title: completionTitle,
            detail: completedLiveEventSummary,
            biomeLabel: BIOMES[combatBiomeId]?.name,
          });
        }
      }
    }
    let extraVoidFragments = 0;
    let extraStygianShards = 0;
    let caravanClearedNow = false;
    let caravanWaveAdvancedNow = false;
    let colosseumWonNow = false;
    let colosseumTitleUnlocked: string | null = null;
    let colosseumNextRound: 1 | 2 | 3 | 4 | null = null;
    let hadesFirstVictory = false;
    let riftClosedNow = false;
    let riftAdvancedToBoss = false;
    const newlyUnlockedSkins: HeroSpriteSkinId[] = [];
    if (raidState || isStandardRealmGodVictory) extraStygianShards += 4;
    if (isGauntletEncounter && (gauntletActiveRunRef.current?.floor ?? 1) >= 1) {
      extraStygianShards += 2;
    }
    if (isHadesBoss) extraStygianShards += 10;
    if (isStygianRiftEncounter) {
      extraStygianShards += activeStygianRiftRef.current?.stage === 'boss' ? 8 : 3;
    }
    const supportDropSource = isStygianRiftEncounter
      ? 'stygian_rift'
      : raidState
        ? 'raid'
        : isGauntletEncounter
          ? 'gauntlet'
          : wasBoss && (currentCombat?.tier ?? heroRef.current.tier) >= 8
            ? 'boss'
            : null;
    const droppedSupportRuneId = supportDropSource ? rollSupportRuneDrop(supportDropSource) : null;
    const loomBonuses = computeAstralLoomBonuses(heroRef.current);
    const currentLoomState = migrateAndSanitizeAstralLoomState(heroRef.current);
    const horoscopeDropChance =
      (isStygianRiftEncounter && activeStygianRiftRef.current?.stage === 'boss') || isHadesBoss
        ? 0.9
        : raidState || isSeasonalEncounter || enemyId === 'ymir_vane_glacial_regent'
          ? 0.48
          : (isDungeonEncounter && dungeonWave >= DUNGEON_TOTAL_WAVES) ||
              (isGauntletEncounter && (gauntletActiveRunRef.current?.floor ?? 0) % 5 === 0)
            ? 0.42
            : wasBoss
              ? 0.28
              : 0.03;
    const droppedHoroscope = rollHoroscopeDrop(
      currentLoomState.ownedHoroscopeIds,
      Math.min(0.95, horoscopeDropChance * (1 + loomBonuses.utility.lootLuckPct / 150))
    );

    // 1. Caravan Ambush 2-wave handler
    const activeCaravan = caravanAmbushRef.current;
    if (isCaravanEncounter && activeCaravan) {
      if (activeCaravan.wave === 1) {
        caravanWaveAdvancedNow = true;
        setCaravanAmbush((prev) => (prev ? { ...prev, wave: 2 } : null));
        setShowCaravanModal(true);
      } else {
        caravanClearedNow = true;
        extraGold += activeCaravan.goldBounty;
        const pool = EQUIPMENT_LOOT_POOL.filter(
          (t) =>
            t.rarity !== 'Mythic' &&
            !t.isRaidGear &&
            !t.isDungeonGear &&
            !t.isWorldEventGear &&
            (t.minTier ?? 1) <= Math.max(1, heroRef.current.tier)
        );
        const pickedTpl =
          pool[Math.floor(Math.random() * pool.length)] ?? EQUIPMENT_LOOT_POOL[0];
        if (pickedTpl) {
          const rareRarities: LootRarity[] = ['Advanced', 'Legendary', 'Ornate'];
          const rolledR =
            rareRarities[Math.floor(Math.random() * rareRarities.length)];
          extraDroppedItems.push({
            instanceId: `caravan-rare-${pickedTpl.templateId}-${Date.now()}`,
            templateId: pickedTpl.templateId,
            rarity: rolledR,
            rarityRollPct: rollRarityRollPct(rolledR),
            dropBiome: activeCaravan.biomeId,
            acquiredAtTurnOrTime: Date.now(),
          });
        }
        setCaravanAmbush(null);
      }
    }

    // 2. Shattered Gauntlet Physical Floor & Sanctuary Progression
    const gRun = gauntletActiveRunRef.current;
    const gFloorSnap = activeGauntletFloorRef.current;
    let nextGauntletRunState: GauntletRunState | null = null;
    let gauntletFloorCompletedNow: number | null = null;
    let shouldEnterNextPhysicalFloorAfterGamble = false;
    if (isGauntletEncounter && gRun && gRun.active) {
      const wasGamble = combatId.includes('-gamble-');
      const isPhysicalFloorBattle = combatId.startsWith('gauntlet-floor-') && Boolean(gFloorSnap);

      if (exitAfterVictory) {
        nextGauntletRunState = null;
        gauntletActiveRunRef.current = null;
        setGauntletActiveRun(null);
        setShowGauntletModal(false);
        if (gFloorSnap) {
          exitPhysicalGauntletFloorToArchive(true);
        }
      } else if (isPhysicalFloorBattle && gFloorSnap) {
        const newlyDefeatedIds = new Set<string>([combatId, ...Array.from(defeatedAddIdSet)]);
        const updatedFloorEntities = gFloorSnap.entities.map((e) =>
          newlyDefeatedIds.has(e.id) ? { ...e, defeated: true } : e
        );
        const updatedFloor: GeneratedGauntletFloor = {
          ...gFloorSnap,
          entities: updatedFloorEntities,
        };
        activeGauntletFloorRef.current = updatedFloor;
        setActiveGauntletFloor(updatedFloor);

        const guardianSlainNow =
          !gRun.stairsUnlocked &&
          (newlyDefeatedIds.has(gFloorSnap.guardianEntityId) ||
            updatedFloorEntities.every((e) => e.defeated));
        const stairsNowOpen = Boolean(gRun.stairsUnlocked || guardianSlainNow);
        if (guardianSlainNow) {
          gauntletFloorCompletedNow = gRun.floor;
          extraVoidFragments += gRun.floor % 5 === 0 ? 2 : 1;
          soundFx.playGauntletAscent();
        }
        const mergedDefeatedIds = Array.from(
          new Set([...(gRun.defeatedFloorEntityIds ?? []), ...Array.from(newlyDefeatedIds)])
        );
        nextGauntletRunState = {
          ...gRun,
          awaitingSanctuaryChoice: false,
          carryover: carryoverSnapshot ?? gRun.carryover,
          earnedGold: gRun.earnedGold + goldGained,
          earnedXp: gRun.earnedXp + xpGained,
          stairsUnlocked: stairsNowOpen,
          defeatedFloorEntityIds: mergedDefeatedIds,
        };
        gauntletActiveRunRef.current = nextGauntletRunState;
        setGauntletActiveRun(nextGauntletRunState);
        setPostCombatGraceUntilMs(Date.now() + 2600);
      } else if (wasGamble) {
        extraBossRunes += 1;
        extraGold += Math.round(140 + gRun.floor * 28);
        extraVoidFragments += 1;
        shouldEnterNextPhysicalFloorAfterGamble = true;
        nextGauntletRunState = {
          ...gRun,
          awaitingSanctuaryChoice: false,
          carryover: carryoverSnapshot ?? gRun.carryover,
          earnedGold: gRun.earnedGold + goldGained + Math.round(140 + gRun.floor * 28),
          earnedXp: gRun.earnedXp + xpGained,
          runesEarned: gRun.runesEarned + 1,
        };
        gauntletActiveRunRef.current = nextGauntletRunState;
        setGauntletActiveRun(nextGauntletRunState);
      } else {
        gauntletFloorCompletedNow = gRun.floor;
        extraVoidFragments += gRun.floor % 10 === 0 ? 2 : 1;
        const nextFloor = gRun.floor + 1;
        const hitsSanctuary = gRun.floor % 5 === 0;
        nextGauntletRunState = {
          ...gRun,
          floor: nextFloor,
          awaitingSanctuaryChoice: hitsSanctuary,
          carryover: carryoverSnapshot ?? gRun.carryover,
          earnedGold: gRun.earnedGold + goldGained,
          earnedXp: gRun.earnedXp + xpGained,
        };
        gauntletActiveRunRef.current = nextGauntletRunState;
        setGauntletActiveRun(nextGauntletRunState);
        setShowGauntletModal(Boolean(nextGauntletRunState.awaitingSanctuaryChoice));
      }
    }

    // 3. European Colosseum 4-Round Tournament
    const cSess = colosseumSessionRef.current;
    if (isColosseumEncounter && cSess && cSess.active) {
      const arena =
        EUROPEAN_COLOSSEUMS.find((a) => a.id === cSess.arenaId) ?? EUROPEAN_COLOSSEUMS[0];
      if (cSess.round < 4) {
        const nextRound = (cSess.round + 1) as 1 | 2 | 3 | 4;
        colosseumNextRound = nextRound;
        const nextSess: ColosseumSessionState = { ...cSess, round: nextRound };
        setColosseumSession(nextSess);
        colosseumSessionRef.current = nextSess;
        setActiveColosseumArenaId(arena.id);
      } else {
        colosseumWonNow = true;
        colosseumTitleUnlocked = arena.championTitle;
        const payout = Math.round(cSess.wagerAmount * arena.payoutMultiplier);
        if (cSess.wagerKind === 'gold') {
          extraGold += payout;
        } else {
          extraReapedSouls += payout;
        }
        const relicTpl = getLootTemplate(arena.rewardItemId);
        if (relicTpl) {
          extraDroppedItems.push({
            instanceId: `colosseum-relic-${relicTpl.templateId}-${Date.now()}`,
            templateId: relicTpl.templateId,
            rarity: 'Ornate',
            rarityRollPct: rollRarityRollPct('Ornate'),
            dropBiome: arena.biome,
            acquiredAtTurnOrTime: Date.now(),
          });
        }
        setColosseumSession(null);
        colosseumSessionRef.current = null;
      }
    }

    // 4. Hades Final Boss Victory (equipment & themed Mythic/Ultra-Mythic resolved in unified handler)
    if (isHadesBoss) {
      hadesFirstVictory = !forgeEndgameRef.current.hadesDefeated;
      extraVoidFragments += 8;
      extraReapedSouls += 50;
      newlyUnlockedSkins.push('hades_pale_reaper');
      if (!activeStygianRiftRef.current) {
        const pt = pickEuropeanMerchantCandidateTiles(worldWalkablePools, heroRef.current.tier);
        const rift = createStygianRiftEvent(pt?.biomeId ?? 'europe', pt?.x ?? 248, pt?.y ?? 68);
        setActiveStygianRift(rift);
      }
    }

    // 5. Post-Hades Stygian Soul-Rifts
    const curRift = activeStygianRiftRef.current;
    if (isStygianRiftEncounter && curRift) {
      if (curRift.stage === 'adds') {
        riftAdvancedToBoss = true;
        setActiveStygianRift((prev) => (prev ? { ...prev, stage: 'boss' } : null));
        setShowStygianRiftModal(true);
      } else {
        riftClosedNow = true;
        extraReapedSouls += 35;
        extraVoidFragments += 5;
        newlyUnlockedSkins.push('rift_stygian_harbinger');
        const aegisTpl = getLootTemplate('rift_forged_stygian_aegis');
        if (aegisTpl) {
          extraDroppedItems.push({
            instanceId: `rift-aegis-${Date.now()}`,
            templateId: aegisTpl.templateId,
            rarity: 'Ornate',
            rarityRollPct: rollRarityRollPct('Ornate'),
            dropBiome: curRift.biomeId,
            acquiredAtTurnOrTime: Date.now(),
          });
        }
        if (Math.random() < 0.2) {
          const scytheTpl = getLootTemplate('rift_forged_twin_scythe');
          if (scytheTpl) {
            extraDroppedItems.push({
              instanceId: `rift-scythe-${Date.now()}`,
              templateId: scytheTpl.templateId,
              rarity: 'Ornate',
              rarityRollPct: rollRarityRollPct('Ornate'),
              dropBiome: curRift.biomeId,
              acquiredAtTurnOrTime: Date.now(),
            });
          }
        }
        setActiveStygianRift(null);
      }
    }

    // Active Store Timed Boosts + Zodiac Astral Loom Socketed Horoscopes (EXP Gain & Loot Luck)
    const activeStoreBoosts = getActiveStoreBoostSnapshot(heroRef.current.premiumStore);
    const loomXpMult = 1 + loomBonuses.utility.xpGainPct / 100;
    const effectiveXpGained = Math.max(
      0,
      Math.round((xpGained + extraEventXp) * activeStoreBoosts.xpMultiplier * loomXpMult)
    );

    const totalDropLuckPct =
      activeStoreBoosts.dropChanceBonusPct + loomBonuses.utility.lootLuckPct;
    let bonusStoreBoostDropAdded = false;
    if (totalDropLuckPct > 0 && Math.random() < Math.min(0.85, totalDropLuckPct / 100)) {
      const ownedTemplateIds = new Set<string>(
        (heroRef.current.lootInventory ?? []).map((it) => it.templateId)
      );
      const bonusLootRes = resolveEncounterLoot({
        enemyId,
        enemyTier: currentCombat?.tier ?? heroRef.current.tier,
        isBoss: wasBoss,
        isRaid: Boolean(currentCombat?.isRaid || raidState),
        isRealmBoss: isStandardRealmGodVictory,
        isWorldEvent: wasWorldEvent,
        isSeasonalEncounter,
        seasonalEventId: currentCombat?.seasonalEventId,
        isRimeTouched: Boolean(currentCombat?.isRimeTouched),
        seasonalRelicDropPool: currentCombat?.seasonalRelicDropPool,
        isBossRuneSpawn: wasBossRuneSpawn,
        isDungeonEncounter,
        dungeonWave,
        dungeonTheme: currentCombat?.dungeonTheme,
        raidIntensity: raidIntensityForReward,
        dropBiome: combatBiomeId,
        heroArchetype: heroRef.current.archetype,
        ascensionId: getEffectiveAscensionId(heroRef.current),
        ownedTemplateIds,
        excludeMythic: wasBossRuneSpawn,
      });
      if (bonusLootRes.items.length > 0) {
        extraDroppedItems.push(bonusLootRes.items[0]);
        bonusStoreBoostDropAdded = true;
      }
    }

    const activeDropZoneId =
      activeZoneInstanceRef.current?.zoneId ??
      getDefaultZoneIdForBiome(combatBiomeId, currentCombat?.tier ?? heroRef.current.tier);
    const combinedRawDrops = [...droppedItems, ...extraDroppedItems].map((it) => {
      const tpl = resolveLootInstanceTemplate(it);
      const effR = it.rarity ?? tpl?.rarity ?? 'Basic';
      return {
        ...it,
        rarityRollPct: it.rarityRollPct ?? rollRarityRollPct(effR),
        dropBiome: it.dropBiome ?? combatBiomeId,
        dropZoneId: it.dropZoneId ?? activeDropZoneId,
        affixes:
          tpl && !tpl.isUltraMythic && (!Array.isArray(it.affixes) || it.affixes.length === 0)
            ? resolveItemAffixes(it, tpl, heroRef.current.tier)
            : it.affixes,
      };
    });

    const droppedHealth = droppedConsumables.healthPotions;
    const droppedMana = droppedConsumables.manaPotions;
    const droppedEnergy = droppedConsumables.energyPotions;
    const droppedCleansing = droppedConsumables.cleansingPotions ?? 0;
    const droppedTorches = droppedConsumables.torches ?? 0;
    const droppedViewPotions = droppedConsumables.viewDistancePotions ?? 0;
    const droppedBossRunes = (droppedConsumables.bossRunes ?? 0) + extraBossRunes;
    const droppedRaidRunes = droppedConsumables.raidRunes ?? 0;
    const droppedSpellCraftParts = droppedConsumables.spellCraftParts;

    const rawBaseSouls = wasBoss
      ? Math.min(2400, 120 + (currentCombat?.tier ?? heroRef.current.tier) * 180) * 2
      : Math.min(450, Math.max(20, Math.round(xpGained * 0.4)));
    const baseSouls = wasBossRuneSpawn ? Math.max(10, Math.round(rawBaseSouls * 0.5)) : rawBaseSouls;
    const loomSoulMult = 1 + loomBonuses.utility.soulYieldPct / 100;
    const soulsGained = Math.round(
      baseSouls * computeSoulMultiplier(heroRef.current) * activeStoreBoosts.soulMultiplier * loomSoulMult
    ) + extraEventSouls;

    const trophySoulMult = 1 + strongholdBonuses.trophySoulYieldPct / 100;
    const baseReaped = wasBoss
      ? 18 + (currentCombat?.tier ?? heroRef.current.tier) * 5
      : 4 + (currentCombat?.tier ?? heroRef.current.tier) * 2;
    const reapedSoulsGained =
      heroRef.current.tier >= 10
        ? Math.round(baseReaped * trophySoulMult * activeStoreBoosts.soulMultiplier * loomSoulMult) +
          extraReapedSouls
        : 0;

    const zqKillPreview = !isDungeonEncounter
      ? advanceZoneQuestsOnEvent(heroRef.current, {
          kind: 'kill',
          biome: combatBiomeId,
          enemyId,
        })
      : { hero: heroRef.current, notices: [] };
    const zqBossPreview =
      !isDungeonEncounter && wasBoss
        ? advanceZoneQuestsOnEvent(zqKillPreview.hero, {
            kind: 'boss',
            biome: combatBiomeId,
            enemyId,
          })
        : { hero: zqKillPreview.hero, notices: [] };
    const zqVictoryNotices = [...zqKillPreview.notices, ...zqBossPreview.notices];

    // Dungeon carryover persistence is finalized below once updatedForgeSnap is ready.

    const loomGoldMult = 1 + loomBonuses.utility.goldFindPct / 100;
    const totalGoldGain = Math.round((goldGained + extraGold) * loomGoldMult);
    const salvagePreviewBeforeSet = partitionSalvageThresholdLoot(
      combinedRawDrops,
      heroRef.current.salvageBelowRarity
    );
    const vellumFromBattle = computeVictoryVellumReward({
      enemyTier: currentCombat?.tier ?? heroRef.current.tier,
      wasBoss,
      isRaid: Boolean(currentCombat?.isRaid || raidState),
      isDungeonEncounter,
      isGauntletEncounter,
      isStygianRiftEncounter,
      isBossRuneSpawn: wasBossRuneSpawn,
    });
    const vellumFromAutoSalvage = salvagePreviewBeforeSet.salvagedItems.reduce((sum, it) => {
      const t = resolveLootInstanceTemplate(it);
      return sum + (t ? computeSalvageVellumBonus(it.rarity ?? t.rarity) : 0);
    }, 0);
    const totalVellumGained = vellumFromBattle + vellumFromAutoSalvage;

    const updatedForgeSnap: LocalForgeEndgameSave = (() => {
      const prevForge = forgeEndgameRef.current;
      const nextMats = { ...prevForge.salvageMaterials };
      const nextRolls = { ...prevForge.itemRarityRollPcts };
      const nextBiomes = { ...prevForge.itemDropBiomes };
      for (const item of salvagePreviewBeforeSet.keptItems) {
        const tpl = resolveLootInstanceTemplate(item);
        const effR = item.rarity ?? tpl?.rarity ?? 'Basic';
        nextRolls[item.instanceId] = item.rarityRollPct ?? rollRarityRollPct(effR);
        nextBiomes[item.instanceId] = item.dropBiome ?? combatBiomeId;
      }
      for (const salvaged of salvagePreviewBeforeSet.salvagedItems) {
        const tpl = resolveLootInstanceTemplate(salvaged);
        if (!tpl) continue;
        const effR = salvaged.rarity ?? tpl.rarity;
        const y = computeSalvageYield(tpl, effR, salvaged.dropBiome ?? combatBiomeId);
        for (const [mId, qty] of Object.entries(y)) {
          if (mId === 'goldValue') continue;
          if (typeof qty === 'number' && qty > 0) {
            nextMats[mId as SalvageMaterialId] =
              (nextMats[mId as SalvageMaterialId] ?? 0) + qty;
          }
        }
      }
      if (droppedConsumables.craftingMaterials) {
        for (const [mId, qty] of Object.entries(droppedConsumables.craftingMaterials)) {
          if (typeof qty === 'number' && qty > 0) {
            nextMats[mId as SalvageMaterialId] =
              (nextMats[mId as SalvageMaterialId] ?? 0) + qty;
          }
        }
      }
      if (extraVoidFragments > 0) {
        nextMats.void_star_fragments = (nextMats.void_star_fragments ?? 0) + extraVoidFragments;
      }
      const nextTitles =
        colosseumTitleUnlocked && !prevForge.colosseumTitles.includes(colosseumTitleUnlocked)
          ? [...prevForge.colosseumTitles, colosseumTitleUnlocked]
          : prevForge.colosseumTitles;
      const nextSkins = Array.from(
        new Set([...prevForge.unlockedEndgameSkins, ...newlyUnlockedSkins])
      ) as HeroSpriteSkinId[];
      return {
        ...prevForge,
        salvageMaterials: nextMats,
        itemRarityRollPcts: nextRolls,
        itemDropBiomes: nextBiomes,
        reapedSouls: prevForge.reapedSouls + reapedSoulsGained,
        stygianShards: (prevForge.stygianShards ?? 0) + extraStygianShards,
        hadesDefeated: prevForge.hadesDefeated || isHadesBoss,
        hadesClearCount: (prevForge.hadesClearCount ?? 0) + (isHadesBoss ? 1 : 0),
        colosseumTitles: nextTitles,
        colosseumWins: prevForge.colosseumWins + (colosseumWonNow ? 1 : 0),
        stygianRiftsClosed: prevForge.stygianRiftsClosed + (riftClosedNow ? 1 : 0),
        unlockedEndgameSkins: nextSkins,
        updatedAt: Date.now(),
      };
    })();
    forgeEndgameRef.current = updatedForgeSnap;
    setForgeEndgame(updatedForgeSnap);
    if (reapedSoulsGained > 0) {
      soundFx.playSoulHarvest();
    }

    // Dungeon carryover persistence between waves: auto-recovery applies up to Tier 2; Tier 3+ carries exact remaining stats
    let resolvedDungeonCarryover: CombatCarryoverSnapshot | null | undefined = undefined;
    if (isDungeonEncounter && dungeonRunSnap) {
      if (dungeonWave >= DUNGEON_TOTAL_WAVES || exitAfterVictory) {
        resolvedDungeonCarryover = null;
        dungeonCarryoverRef.current = null;
        setDungeonCarryover(null);
      } else if (carryoverSnapshot) {
        const curH = heroRef.current;
        const projXp = applyXpGain(curH.level, curH.xp, effectiveXpGained);
        const projTier = Math.max(
          curH.tier,
          computeActiveHeroTier(
            projXp.newLevel,
            curH.archetype,
            curH.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES
          )
        );
        const projTotals = computeHeroTotalStats(
          { ...curH, level: projXp.newLevel, tier: projTier },
          updatedForgeSnap
        );
        const canAutoRegenDungeon = projTier <= 2;
        const projLeveledUp = projXp.levelsGained > 0;
        const leylineHp = canAutoRegenDungeon ? Math.round(projTotals.maxHp * 0.15) : 0;
        const leylineRes = canAutoRegenDungeon ? Math.round(projTotals.maxResource * 0.25) : 0;
        const recoveredHp =
          canAutoRegenDungeon && projLeveledUp
            ? projTotals.maxHp
            : canAutoRegenDungeon
              ? Math.min(
                  projTotals.maxHp,
                  Math.max(carryoverSnapshot.hp, Math.round(projTotals.maxHp * 0.25)) + leylineHp
                )
              : Math.max(1, Math.min(projTotals.maxHp, carryoverSnapshot.hp));
        const recoveredRes =
          canAutoRegenDungeon && projLeveledUp
            ? projTotals.maxResource
            : Math.max(0, Math.min(projTotals.maxResource, carryoverSnapshot.resource + leylineRes));
        resolvedDungeonCarryover = {
          ...carryoverSnapshot,
          hp: recoveredHp,
          resource: recoveredRes,
        };
        dungeonCarryoverRef.current = resolvedDungeonCarryover;
        setDungeonCarryover(resolvedDungeonCarryover);
      }
    }

    setHero((prev) => {
      const xpResult = applyXpGain(prev.level, prev.xp, effectiveXpGained);
      const nextLevel = xpResult.newLevel;
      const computedTier = computeActiveHeroTier(
        nextLevel,
        prev.archetype,
        prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES
      );
      const nextTier = Math.max(prev.tier, computedTier);

      const nextRaidConsumables: Partial<Record<RaidConsumableTier, number>> = {
        ...(prev.raidConsumables ?? {}),
      };

      const nextActiveRaids = { ...(prev.activeRaids ?? {}) };
      if (raidState) {
        const prevRecord = nextActiveRaids[raidState.bossId];
        nextActiveRaids[raidState.bossId] = {
          ...raidState,
          currentHp: 0,
          currentShieldGateHp: 0,
          activeMinionHp: 0,
          activeMinionName: null,
          activeMinionSprite: null,
          defeatedCount: (prevRecord?.defeatedCount ?? 0) + 1,
          lastUpdatedAt: Date.now(),
        };
      }

      const salvageRes = partitionSalvageThresholdLoot(
        combinedRawDrops,
        prev.salvageBelowRarity
      );
      const invCap = Math.min(500, strongholdBonuses.inventoryCapacity);
      const nextInventory = [...salvageRes.keptItems, ...(prev.lootInventory ?? [])].slice(0, invCap);
      const nextDungeonClears =
        isDungeonEncounter && dungeonRunSnap && dungeonWave >= DUNGEON_TOTAL_WAVES
          ? {
              ...(prev.dungeonClears ?? {}),
              [dungeonRunSnap.dungeonId]: (prev.dungeonClears?.[dungeonRunSnap.dungeonId] ?? 0) + 1,
            }
          : prev.dungeonClears;

      const tamedPetDef = tamedPetId ? getPetById(tamedPetId) : undefined;
      const existingOwnedPets = prev.ownedPetIds ?? [];
      const nextOwnedPets =
        tamedPetDef && !existingOwnedPets.includes(tamedPetDef.id)
          ? [...existingOwnedPets, tamedPetDef.id]
          : existingOwnedPets;
      const nextEquippedPetId = !canHeroUsePets(prev.archetype)
        ? null
        : tamedPetDef && !prev.equippedPetId
          ? tamedPetDef.id
          : prev.equippedPetId ?? null;
      const enemyDisplayName =
        currentCombat?.name ?? ENEMY_BESTIARY[enemyId]?.name ?? CUSTOM_ENDGAME_BESTIARY[enemyId]?.name ?? enemyId;
      const combatBiomeName =
        BIOMES[currentCombat?.biome ?? currentBiome.id]?.name ?? 'Pangaea';
      const nextPetTameLogs: PetTameLogEntry[] = tamedPetDef
        ? [
            {
              id: `tame-${Date.now()}-${tamedPetDef.id}`,
              timestamp: Date.now(),
              petId: tamedPetDef.id,
              petName: tamedPetDef.name,
              petRarity: tamedPetDef.rarity,
              petType: tamedPetDef.petType,
              petTier: tamedPetDef.tier,
              enemyId,
              enemyName: enemyDisplayName,
              enemyTier: currentCombat?.tier ?? nextTier,
              biomeName: combatBiomeName,
            },
            ...(prev.petTameLogs ?? []),
          ].slice(0, 120)
        : prev.petTameLogs ?? [];

      const mergedMerchantSkins =
        newlyUnlockedSkins.length > 0
          ? (Array.from(
              new Set([...(prev.unlockedMerchantSkins ?? []), ...newlyUnlockedSkins])
            ) as HeroSpriteSkinId[])
          : prev.unlockedMerchantSkins;

      const baseDraftRaw: HeroBuildState = {
        ...prev,
        ownedPetIds: nextOwnedPets,
        equippedPetId: nextEquippedPetId,
        petTameLogs: nextPetTameLogs,
        level: nextLevel,
        ...(() => {
          const autoSkin = getAutoTransformationSkinForLevel(
            prev.archetype,
            prev.level ?? 1,
            nextLevel
          );
          if (!autoSkin) return {};
          SpriteManager.invalidateHeroSpriteCache();
          return {
            equippedSpriteSkin: autoSkin,
            classSpriteSkins: {
              ...(prev.classSpriteSkins ?? {}),
              [prev.archetype]: autoSkin,
            },
          };
        })(),
        tier: nextTier,
        xp: xpResult.newXp,
        gold: prev.gold + totalGoldGain + salvageRes.salvagedGold,
        souls: (prev.souls ?? 150) + soulsGained,
        arcaneVellum: (prev.arcaneVellum ?? 0) + totalVellumGained,
        activeShrineBuffs: completedLiveEventBuff
          ? {
              ...(prev.activeShrineBuffs ?? {}),
              [completedLiveEventBuff.buffId]: Math.max(
                prev.activeShrineBuffs?.[completedLiveEventBuff.buffId] ?? 0,
                Date.now() + completedLiveEventBuff.durationSec * 1000
              ),
            }
          : prev.activeShrineBuffs,
        eventCurrency: (prev.eventCurrency ?? 0) + worldEventMarksGained,
        seasonalEventProgress:
          activeSeasonalEventIdsRef.current.length > 0
            ? advanceSeasonalProgressForActiveEvents(prev, activeSeasonalEventIdsRef.current, {
                kind: 'combat_victory',
                wasBossOrRaid: Boolean(wasBoss || currentCombat?.isRaid || raidState || isSeasonalEncounter),
                enemyId,
                isRimeTouched: Boolean(
                  currentCombat?.isRimeTouched || MIDWINTER_RIME_ENEMY_IDS.has(enemyId)
                ),
                seasonalEventBonusId: currentCombat?.seasonalEventId as SeasonalEventId | undefined,
                seasonalBonusCurrency:
                  typeof currentCombat?.seasonalCurrencyReward === 'number'
                    ? Math.round(
                        currentCombat.seasonalCurrencyReward *
                          (1 + loomBonuses.utility.eventCurrencyPct / 100)
                      )
                    : undefined,
              }).nextSeasonalEventProgress
            : prev.seasonalEventProgress,
        potions: prev.potions + droppedHealth,
        manaPotions: (prev.manaPotions ?? 2) + droppedMana + droppedEnergy,
        energyPotions: 0,
        cleansingPotions: (prev.cleansingPotions ?? 0) + droppedCleansing,
        torches: (prev.torches ?? 0) + droppedTorches,
        viewDistancePotions: (prev.viewDistancePotions ?? 0) + droppedViewPotions,
        bossRunes: (prev.bossRunes ?? 0) + droppedBossRunes,
        raidRunes: (prev.raidRunes ?? 0) + droppedRaidRunes,
        spellCraftParts: (() => {
          if (!droppedSpellCraftParts) return prev.spellCraftParts;
          const nextParts: Partial<Record<SpellCraftPartId, number>> = {
            ...(prev.spellCraftParts ?? {}),
          };
          for (const [partId, qty] of Object.entries(droppedSpellCraftParts)) {
            if (typeof qty === 'number' && qty > 0) {
              nextParts[partId as SpellCraftPartId] =
                (nextParts[partId as SpellCraftPartId] ?? 0) + qty;
            }
          }
          return nextParts;
        })(),
        raidConsumables: nextRaidConsumables,
        activeRaids: nextActiveRaids,
        summoningPads:
          slainPadZoneId && prev.summoningPads?.[slainPadZoneId]
            ? (() => {
                const nextPads = { ...prev.summoningPads };
                delete nextPads[slainPadZoneId];
                return nextPads;
              })()
            : prev.summoningPads,
        dungeonClears: nextDungeonClears,
        unlockedSubClasses: syncUnlockedMilestonesForLevel(
          prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES,
          nextLevel
        ),
        unlockedMerchantSkins: mergedMerchantSkins,
        ownedSupportRunes:
          droppedSupportRuneId && !(prev.ownedSupportRunes ?? []).includes(droppedSupportRuneId)
            ? [...(prev.ownedSupportRunes ?? []), droppedSupportRuneId]
            : prev.ownedSupportRunes ?? [],
        zodiacAstralLoom: (() => {
          const curLoom = migrateAndSanitizeAstralLoomState(prev);
          if (!droppedHoroscope) return curLoom;
          if (curLoom.ownedHoroscopeIds.includes(droppedHoroscope.id)) return curLoom;
          return sanitizeAstralLoomState(
            {
              ...curLoom,
              ownedHoroscopeIds: [...curLoom.ownedHoroscopeIds, droppedHoroscope.id],
            },
            prev.archetype
          );
        })(),
        gauntletHighestFloor:
          gauntletFloorCompletedNow !== null
            ? Math.max(prev.gauntletHighestFloor ?? 0, gauntletFloorCompletedNow)
            : prev.gauntletHighestFloor,
        gauntletActiveRun:
          isGauntletEncounter && exitAfterVictory
            ? null
            : nextGauntletRunState ?? prev.gauntletActiveRun ?? null,
        dungeonCarryover:
          isDungeonEncounter && dungeonRunSnap
            ? dungeonWave >= DUNGEON_TOTAL_WAVES || exitAfterVictory
              ? null
              : resolvedDungeonCarryover ?? carryoverSnapshot ?? prev.dungeonCarryover ?? null
            : prev.dungeonCarryover ?? null,
        bounties: (prev.bounties ?? createInitialBounties()).map((b) => {
          if (!b.completed && b.biome === currentCombat?.biome) {
            return { ...b, currentCount: b.currentCount + 1 };
          }
          return b;
        }),
        lootInventory: nextInventory,
        defeatedBossIds:
          wasBoss && !isDungeonEncounter && !isGauntletEncounter && !isColosseumEncounter && !prev.defeatedBossIds.includes(enemyId)
            ? [...prev.defeatedBossIds, enemyId]
            : prev.defeatedBossIds,
        defeatedStandardRealms: bestedStandardRealmId
          ? Array.from(new Set([...(prev.defeatedStandardRealms ?? []), bestedStandardRealmId]))
          : prev.defeatedStandardRealms,
        icelandRealmRoomUnlocked: bestedStandardRealmId
          ? Boolean(
              prev.icelandRealmRoomUnlocked ||
                hasDefeatedAllStandardRealms(
                  Array.from(new Set([...(prev.defeatedStandardRealms ?? []), bestedStandardRealmId]))
                )
            )
          : prev.icelandRealmRoomUnlocked,
        ...(() => {
          const nextUnlockedSubZones = new Set<string>(
            prev.unlockedSubZoneIds ?? [DEFAULT_STARTING_ZONE_ID]
          );
          const nextDiscoveredZones = new Set<string>(
            prev.discoveredZoneIds ?? [DEFAULT_STARTING_ZONE_ID]
          );
          const nextDiscoveredTowns = new Set<string>(
            prev.discoveredTownIds ?? ['town_londinium']
          );
          const nextCompletedDungeons = new Set<string>(prev.completedDungeonIds ?? []);
          const nextKeys = new Set<string>(prev.acquiredProgressionKeys ?? []);
          let nextHibernia = Boolean(prev.hiberniaTravelUnlocked);
          let nextUnlockedAct = prev.unlockedAct ?? 1;
          let nextIcelandSanctuary = Boolean(
            prev.icelandThingvellirUnlocked || nextLevel >= ASCENSION_UNLOCK_LEVEL
          );

          if (completedDungeonDef) {
            nextCompletedDungeons.add(completedDungeonDef.id);
            if (completedDungeonDef.progressionKeyName) {
              nextKeys.add(completedDungeonDef.progressionKeyName);
            }
            if (completedDungeonDef.unlocksZoneId) {
              nextUnlockedSubZones.add(completedDungeonDef.unlocksZoneId);
              nextDiscoveredZones.add(completedDungeonDef.unlocksZoneId);
            }
            if (completedDungeonDef.unlocksHibernia) {
              nextHibernia = true;
            }
          }

          if (nextIcelandSanctuary) {
            nextUnlockedSubZones.add('zone_iceland_thingvellir');
            nextDiscoveredZones.add('zone_iceland_thingvellir');
            nextDiscoveredTowns.add('town_thingvellir');
          }

          const existingSouls = prev.soulReliquary?.harvestedSouls ?? [];
          let nextSouls = existingSouls;
          if (soulHarvestEntry) {
            if (!existingSouls.some((s) => s.act === soulHarvestEntry.act)) {
              nextSouls = [
                ...existingSouls,
                {
                  act: soulHarvestEntry.act,
                  realmId: soulHarvestEntry.realmId,
                  bossId: soulHarvestEntry.bossId,
                  bossName: soulHarvestEntry.bossName,
                  soulName: soulHarvestEntry.soulName,
                  harvestedAt: Date.now(),
                },
              ].sort((a, b) => a.act - b.act);
            }
            const advAct = Math.min(16, soulHarvestEntry.act + 1);
            nextUnlockedAct = Math.max(nextUnlockedAct, advAct);
            const advActDef = CAMPAIGN_ACTS_BY_ID[advAct];
            if (advActDef) {
              nextUnlockedSubZones.add(advActDef.defaultEntryZoneId);
              nextDiscoveredZones.add(advActDef.defaultEntryZoneId);
              nextDiscoveredTowns.add(advActDef.mainHubId);
            }
          }

          const prevHarvest = prev.paleRidersHarvestQuest ?? { active: false };
          const nowHellUnsealed = Boolean(prevHarvest.hellUnsealed || isUluruSerpentKill || isBeelzebubVictory);
          const nowBeelzebubSlain = Boolean(prevHarvest.beelzebubSlain || prev.soulReliquary?.beelzebubSoulReaped || isBeelzebubVictory);

          return {
            unlockedAct: nextUnlockedAct,
            unlockedSubZoneIds: Array.from(nextUnlockedSubZones),
            discoveredZoneIds: Array.from(nextDiscoveredZones),
            discoveredTownIds: Array.from(nextDiscoveredTowns),
            completedDungeonIds: Array.from(nextCompletedDungeons),
            acquiredProgressionKeys: Array.from(nextKeys),
            hiberniaTravelUnlocked: nextHibernia,
            icelandThingvellirUnlocked: nextIcelandSanctuary,
            soulReliquary: {
              harvestedSouls: nextSouls,
              beelzebubSoulReaped: nowBeelzebubSlain,
            },
            paleRidersHarvestQuest: {
              active: Boolean(prevHarvest.active || nowHellUnsealed || nowBeelzebubSlain),
              deathManifestedAtUluru: Boolean(prevHarvest.deathManifestedAtUluru || nowHellUnsealed || nowBeelzebubSlain),
              hellUnsealed: nowHellUnsealed,
              empoweredForBeelzebub: nowBeelzebubSlain
                ? false
                : Boolean(prevHarvest.empoweredForBeelzebub || isUluruSerpentKill),
              beelzebubSlain: nowBeelzebubSlain,
              completedAt: isBeelzebubVictory ? Date.now() : prevHarvest.completedAt,
            },
          };
        })(),
        enemyKillCounts: (() => {
          const nextCounts: Record<string, number> = {
            ...(prev.enemyKillCounts ?? {}),
            [enemyId]: (prev.enemyKillCounts?.[enemyId] ?? 0) + 1,
          };
          for (const addSpec of defeatedAddSpecs) {
            const addEnemyId = addSpec.template.id;
            nextCounts[addEnemyId] = (nextCounts[addEnemyId] ?? 0) + 1;
          }
          return nextCounts;
        })(),
        vanHelsingQuest: (() => {
          if (!prev.vanHelsingQuest?.accepted || prev.vanHelsingQuest.completed || nextTier < 7) {
            return prev.vanHelsingQuest;
          }
          const vampKills =
            (isVampireEnemyId(enemyId) ? 1 : 0) +
            defeatedAddSpecs.filter((a) => isVampireEnemyId(a.template.id)).length;
          if (vampKills <= 0) return prev.vanHelsingQuest;
          return {
            ...prev.vanHelsingQuest,
            vampiresSlain: Math.min(
              VAN_HELSING_QUEST_REQUIREMENT,
              (prev.vanHelsingQuest.vampiresSlain ?? 0) + vampKills
            ),
          };
        })(),
        grind: {
          ...(prev.grind ?? ({} as HeroBuildState['grind'])),
          enemiesSlain: (prev.grind?.enemiesSlain ?? 0) + 1 + defeatedAddSpecs.length,
          damageDealtTotal: (prev.grind?.damageDealtTotal ?? 0) + damageDealt,
          synergiesDetonated: (prev.grind?.synergiesDetonated ?? 0) + synergiesTriggered,
          goldEarnedTotal: (prev.grind?.goldEarnedTotal ?? 0) + totalGoldGain + salvageRes.salvagedGold,
          apepSlainCount: (prev.grind?.apepSlainCount ?? 0) + (enemyId === 'apep_boss' ? 1 : 0),
          talosSlainCount: (prev.grind?.talosSlainCount ?? 0) + (enemyId === 'talos_boss' ? 1 : 0),
        },
      };
      const withZoneKills = !isDungeonEncounter
        ? advanceZoneQuestsOnEvent(baseDraftRaw, {
            kind: 'kill',
            biome: combatBiomeId,
            enemyId,
          }).hero
        : baseDraftRaw;
      const baseDraft =
        !isDungeonEncounter && wasBoss
          ? advanceZoneQuestsOnEvent(withZoneKills, {
              kind: 'boss',
              biome: combatBiomeId,
              enemyId,
            }).hero
          : withZoneKills;
      const autoEquipRes =
        prev.autoEquip && salvageRes.keptItems.length > 0
          ? applyAutoEquipForHero(
              baseDraft,
              salvageRes.keptItems,
              nextInventory
            )
          : null;
      const draft: HeroBuildState = autoEquipRes
        ? {
            ...baseDraft,
            equippedSlots: autoEquipRes.nextEquippedSlots,
            classEquipmentLoadouts: autoEquipRes.nextClassEquipmentLoadouts,
          }
        : baseDraft;
      const totals = computeHeroTotalStats(draft, updatedForgeSnap);
      const maxResource = totals.maxResource;
      const leveledUp = xpResult.levelsGained > 0;
      const canAutoRegenPostCombat = nextTier <= 2;
      const hasLedgerEquipped =
        draft.archetype === 'blood_mage' &&
        hasMythicUniqueEquipped(draft, 'the_phlebotomists_ledger');
      const preserveGauntletHp = isGauntletEncounter && (!leveledUp || !canAutoRegenPostCombat);
      const baseVictoryHp = hasLedgerEquipped
        ? Math.max(1, Math.min(totals.maxHp, remainingHp))
        : !canAutoRegenPostCombat || preserveGauntletHp
          ? Math.max(1, Math.min(totals.maxHp, remainingHp))
          : !isDungeonEncounter && !isGauntletEncounter
            ? totals.maxHp
            : Math.max(remainingHp, Math.round(totals.maxHp * 0.25));
      const leylineHpBonus =
        canAutoRegenPostCombat && isDungeonEncounter && dungeonWave < DUNGEON_TOTAL_WAVES
          ? Math.round(totals.maxHp * 0.15)
          : 0;
      const leylineResBonus =
        canAutoRegenPostCombat && isDungeonEncounter && dungeonWave < DUNGEON_TOTAL_WAVES
          ? Math.round(maxResource * 0.25)
          : 0;
      return {
        ...draft,
        maxHp: totals.maxHp,
        hp: hasLedgerEquipped
          ? Math.min(totals.maxHp, Math.max(1, baseVictoryHp + leylineHpBonus))
          : canAutoRegenPostCombat && leveledUp
            ? totals.maxHp
            : Math.min(totals.maxHp, baseVictoryHp + leylineHpBonus),
        resource:
          canAutoRegenPostCombat && (leveledUp || (!isDungeonEncounter && !isGauntletEncounter && !hasLedgerEquipped))
            ? maxResource
            : Math.max(0, Math.min(maxResource, remainingResource + leylineResBonus)),
        overworldAfflictions: canAutoRegenPostCombat && leveledUp ? [] : draft.overworldAfflictions,
        bloodMageSelfBleed: hasLedgerEquipped
          ? carryoverSnapshot?.bloodMageSelfBleed ?? draft.bloodMageSelfBleed ?? null
          : null,
      };
    });
    if (
      (isUluruSerpentKill || isBeelzebubVictory) &&
      !wasBeelzebubSlainBefore &&
      !wasHarvestQuestUnsealed
    ) {
      zoneSessionCacheRef.current.clear();
    }

    const dropNames = salvagePreviewBeforeSet.keptItems
      .map((d) => {
        const t = resolveLootInstanceTemplate(d);
        return t ? `[${d.rarity ?? t.rarity}] ${t.name}` : null;
      })
      .filter(Boolean)
      .join(', ');

    const projectedXpResult = applyXpGain(hero.level, hero.xp, effectiveXpGained);
    const projectedTier = getTierForLevel(projectedXpResult.newLevel);
    const projectedAutoRegenTier = Math.max(hero.tier, projectedTier) <= 2;
    const levelNote =
      projectedXpResult.levelsGained > 0
        ? projectedAutoRegenTier
          ? ` · Level ${projectedXpResult.newLevel}! Stats Recovered to Full`
          : ` · Level ${projectedXpResult.newLevel}!`
        : '';
    const tierNote = `${levelNote}${projectedTier > hero.tier ? ` · Reached Tier ${projectedTier}!` : ''}`;
    const autoEquipPreview =
      heroRef.current.autoEquip && salvagePreviewBeforeSet.keptItems.length > 0
        ? applyAutoEquipForHero(
            { ...heroRef.current, level: projectedXpResult.newLevel, tier: Math.max(heroRef.current.tier, projectedTier) },
            salvagePreviewBeforeSet.keptItems,
            [...salvagePreviewBeforeSet.keptItems, ...(heroRef.current.lootInventory ?? [])]
          )
        : null;
    const salvageNote =
      salvagePreviewBeforeSet.salvagedItems.length > 0
        ? ` · Auto-Salvaged ${salvagePreviewBeforeSet.salvagedItems.length} item(s) (+${salvagePreviewBeforeSet.salvagedGold}g)`
        : '';
    const eventMarksNote =
      worldEventMarksGained > 0
        ? ` · +${worldEventMarksGained} ${WORLD_EVENT_CURRENCY_NAME}`
        : '';
    const autoEquipNote =
      autoEquipPreview && autoEquipPreview.equippedChanges.length > 0
        ? ` · Auto-Equipped: ${autoEquipPreview.equippedChanges
            .map((c) => `${c.itemName} (${c.slot})`)
            .join(', ')}`
        : '';

    const consumableDropSummary = [
      droppedHealth > 0 ? `+${droppedHealth} Health Potion` : '',
      droppedMana > 0 ? `+${droppedMana} Mana Potion` : '',
      droppedEnergy > 0 ? `+${droppedEnergy} Energy Potion` : '',
      droppedCleansing > 0 ? `+${droppedCleansing} Cleansing Potion` : '',
      droppedTorches > 0 ? `+${droppedTorches} Torch` : '',
      droppedViewPotions > 0 ? `+${droppedViewPotions} View Potion` : '',
      droppedBossRunes > 0 ? `+${droppedBossRunes} Boss Rune` : '',
      droppedRaidRunes > 0 ? `+${droppedRaidRunes} Raid Rune` : '',
      ...(droppedSpellCraftParts
        ? Object.entries(droppedSpellCraftParts)
            .filter(([, qty]) => typeof qty === 'number' && qty > 0)
            .map(([partId, qty]) => `+${qty} ${SPELL_CRAFT_PART_BY_ID[partId as SpellCraftPartId]?.name ?? partId}`)
        : []),
    ].filter(Boolean).join(', ');

    const questBefore = heroRef.current.vanHelsingQuest;
    const isTrackedVampireKill = Boolean(
      questBefore?.accepted &&
        !questBefore.completed &&
        isVampireEnemyId(enemyId) &&
        (projectedTier >= 7 || heroRef.current.tier >= 7)
    );
    const updatedVampireCount = isTrackedVampireKill
      ? Math.min(VAN_HELSING_QUEST_REQUIREMENT, (questBefore?.vampiresSlain ?? 0) + 1)
      : questBefore?.vampiresSlain ?? 0;
    const vampireNote = isTrackedVampireKill
      ? updatedVampireCount >= VAN_HELSING_QUEST_REQUIREMENT
        ? ' · Crimson Covenant Complete (10/10)! Return to Van Helsing in Vladivostok!'
        : ` · Crimson Covenant (${updatedVampireCount}/${VAN_HELSING_QUEST_REQUIREMENT} Vampires)`
      : '';

    const tamedPetDef = tamedPetId ? getPetById(tamedPetId) : undefined;
    const tamedEnemyName =
      currentCombat?.name ?? ENEMY_BESTIARY[enemyId]?.name ?? enemyId;
    const tamedPetNote = tamedPetDef
      ? ` · Tamed Wild Pet: [${tamedPetDef.rarity}] ${tamedPetDef.name} from ${tamedEnemyName}!`
      : '';

    if (projectedXpResult.newLevel >= ASCENSION_UNLOCK_LEVEL && !wasIcelandSanctuaryUnlocked) {
      soundFx.playImmortalSealBreak();
      appendLiveFeed({
        category: 'loot',
        title: `Level ${ASCENSION_UNLOCK_LEVEL} Milestone · Iceland Sanctuary Unlocked!`,
        detail: 'Thingvellir & The Geyser Forge is now open on the world map — visit the Tectonic Rift to unlock Ascension Classes.',
      });
      showMicroToast({
        tileKey: 'milestone-iceland-250',
        title: 'Iceland Sanctuary Unlocked (Lv. 250)!',
        detail: 'Visit Thingvellir & The Geyser Forge to unlock Ascension Classes.',
        accentHex: '#2DD4BF',
        category: 'shrine_buff',
        cooldownSec: 0,
      });
      if (!isUluruSerpentKill && !isBeelzebubVictory) {
        triggerStoryScene('iceland_lv250_rift');
      }
    }

    if (soulHarvestEntry && !heroRef.current.soulReliquary?.harvestedSouls.some((s) => s.act === soulHarvestEntry.act)) {
      soundFx.playSoulHarvest();
      appendLiveFeed({
        category: 'loot',
        title: `Pale Lantern Sealed: ${soulHarvestEntry.soulName}`,
        detail: `${soulHarvestEntry.bossName} fell in ${soulHarvestEntry.realmName}. ${
          soulHarvestEntry.act < 16 ? `Act ${soulHarvestEntry.act + 1} unlocked!` : 'Critical mass reached at Uluru!'
        }`,
      });
      if (soulHarvestEntry.act !== 16) {
        const harvestSceneId = getSoulHarvestSceneIdForAct(soulHarvestEntry.act);
        if (harvestSceneId) {
          triggerStoryScene(harvestSceneId);
        }
      }
    }
    if (isUluruSerpentKill && !wasHarvestQuestUnsealed && !wasBeelzebubSlainBefore) {
      soundFx.playImmortalSealBreak();
      triggerStoryScene('act_16_uluru_betrayal');
    } else if (isBeelzebubVictory && !wasBeelzebubSlainBefore) {
      soundFx.playSoulHarvest();
      triggerStoryScene('finale_beelzebub_reaped');
    }

    if (isDungeonEncounter && dungeonRunSnap) {
      const nextWave = Math.min(DUNGEON_TOTAL_WAVES, dungeonWave + 1);
      const updatedRun: ActiveDungeonRunState = {
        ...dungeonRunSnap,
        wavesCleared: dungeonWave,
        currentWave: dungeonWave < DUNGEON_TOTAL_WAVES ? nextWave : dungeonWave,
        totalXpEarned: dungeonRunSnap.totalXpEarned + effectiveXpGained,
        totalGoldEarned:
          dungeonRunSnap.totalGoldEarned + totalGoldGain + salvagePreviewBeforeSet.salvagedGold,
        totalSoulsEarned: dungeonRunSnap.totalSoulsEarned + soulsGained,
        totalDamageDealt: dungeonRunSnap.totalDamageDealt + damageDealt,
        totalSynergies: dungeonRunSnap.totalSynergies + synergiesTriggered,
        earnedLoot: [...dungeonRunSnap.earnedLoot, ...salvagePreviewBeforeSet.keptItems],
      };
      setActiveBattleSnapshot(null);
      if (currentCombat) {
        setInBattleEntityIds((prev) => prev.filter((id) => id !== currentCombat.id));
      }
      setCoopSession(null);

      if (dungeonWave >= DUNGEON_TOTAL_WAVES) {
        if (completedDungeonDef?.progressionKeyName) {
          appendLiveFeed({
            category: 'loot',
            title: `Key Obtained: ${completedDungeonDef.progressionKeyName}`,
            detail: `${completedDungeonDef.name} cleared!${
              completedDungeonDef.unlocksZoneId
                ? ` Unlocked passage onward.`
                : ''
            }`,
          });
        }
        activeDungeonRunRef.current = updatedRun;
        setActiveDungeonRun(updatedRun);
        setActiveCombatEntity(null);
        setDungeonIntermissionMode('complete');
        const dungeonVellumNote =
          totalVellumGained > 0 ? `, +${totalVellumGained} ${ARCANE_VELLUM_NAME}` : '';
        setWorldMessage(
          `${dungeonRunSnap.dungeonName} Wave ${dungeonWave}/${DUNGEON_TOTAL_WAVES} Cleared! +${effectiveXpGained.toLocaleString()} XP, +${totalGoldGain.toLocaleString()}g${dungeonVellumNote}${
            completedDungeonDef?.progressionKeyName ? ` · Key: ${completedDungeonDef.progressionKeyName}` : ''
          }${tierNote}${tamedPetNote}${dropNames ? ` · Gear: ${dropNames}` : ''}${salvageNote}${autoEquipNote}`
        );
        return;
      }

      if (exitAfterVictory) {
        activeDungeonRunRef.current = null;
        setActiveDungeonRun(null);
        setDungeonIntermissionMode(null);
        setActiveCombatEntity(null);
        setWorldMessage(
          `Exited ${dungeonRunSnap.dungeonName} after Wave ${dungeonWave}/${DUNGEON_TOTAL_WAVES} with all earned spoils banked.`
        );
        return;
      }

      activeDungeonRunRef.current = updatedRun;
      setActiveDungeonRun(updatedRun);
      setDungeonIntermissionMode(null);
      setWorldMessage(
        projectedAutoRegenTier
          ? `${dungeonRunSnap.dungeonName} Wave ${dungeonWave}/${DUNGEON_TOTAL_WAVES} Cleared! Leyline Restored +15% HP & +25% Resource · Advancing to Wave ${nextWave}/${DUNGEON_TOTAL_WAVES}.`
          : `${dungeonRunSnap.dungeonName} Wave ${dungeonWave}/${DUNGEON_TOTAL_WAVES} Cleared! HP & Resource carried over (No auto-regen after Tier 2) · Advancing to Wave ${nextWave}/${DUNGEON_TOTAL_WAVES}.`
      );
      const dungeonDef = STONEHENGE_DUNGEONS[dungeonRunSnap.dungeonId];
      if (dungeonDef) {
        const isAscended = Boolean(getEffectiveAscensionId(heroRef.current));
        const nextEntity = buildDungeonWaveEntity(
          dungeonDef,
          nextWave,
          dungeonRunSnap.startHeroTier,
          dungeonRunSnap.startHeroLevel,
          dungeonRunSnap.tileX,
          dungeonRunSnap.tileY,
          dungeonRunSnap.terrainTile,
          isAscended
        );
        soundFx.playEncounter();
        initiateCombat(nextEntity, { closeModals: true });
      } else {
        setActiveCombatEntity(null);
      }
      return;
    }

    const customBannerPrefix = isHadesBoss
      ? hadesFirstVictory
        ? 'Hades Vanquished — Tartarus Broken & Stygian Rifts Awakened!'
        : 'Hades Vanquished!'
      : riftClosedNow
      ? 'Stygian Soul-Rift Collapsed!'
      : riftAdvancedToBoss
      ? 'Rift Vanguard Purged — Rift Guardian Awaits!'
      : colosseumWonNow
      ? `Colosseum Champion: "${colosseumTitleUnlocked}"!`
      : colosseumNextRound
      ? `Colosseum Round ${colosseumNextRound - 1}/4 Cleared!`
      : caravanClearedNow
      ? 'Caravan Saved (2/2 Waves) — 2× Gold & Rare+ Spoils!'
      : caravanWaveAdvancedNow
      ? 'Caravan Wave 1 Cleared — Defend Wave 2!'
      : gauntletFloorCompletedNow !== null
      ? `Gauntlet Floor ${gauntletFloorCompletedNow} Cleared!`
      : raidState
      ? 'Raid Vanquished!'
      : completedLiveEventSummary
      ? completedLiveEventSummary
      : wasWorldEvent
      ? 'World Event Vanquished!'
      : wasBossRuneSpawn
      ? 'Rune Boss Vanquished (50% Yield)!'
      : 'Victory!';

    const reapedNote = reapedSoulsGained > 0 ? `, +${reapedSoulsGained} Reaped Souls` : '';
    const shardNote = extraStygianShards > 0 ? `, +${extraStygianShards} Stygian Shards` : '';
    const supportRuneNote = droppedSupportRuneId
      ? ` · Support Rune: [${SUPPORT_RUNE_BY_ID[droppedSupportRuneId].name}]`
      : '';
    const glyphNote = droppedHoroscope
      ? ` · Horoscope Discovered: [${droppedHoroscope.name}]`
      : '';
    const storeBoostNoteParts: string[] = [];
    if (activeStoreBoosts.xpMultiplier > 1 || loomBonuses.utility.xpGainPct > 0) {
      const totalXpBonusPct = Math.round(
        (activeStoreBoosts.xpMultiplier * loomXpMult - 1) * 100
      );
      if (totalXpBonusPct > 0) storeBoostNoteParts.push(`+${totalXpBonusPct}% XP`);
    }
    if (bonusStoreBoostDropAdded) storeBoostNoteParts.push('+1 Luck Drop');
    if (activeStoreBoosts.soulMultiplier > 1 || loomBonuses.utility.soulYieldPct > 0) {
      const totalSoulBonusPct = Math.round(
        (activeStoreBoosts.soulMultiplier * loomSoulMult - 1) * 100
      );
      if (totalSoulBonusPct > 0) storeBoostNoteParts.push(`+${totalSoulBonusPct}% Souls`);
    }
    const storeBoostNote =
      storeBoostNoteParts.length > 0 ? ` · Boosts: ${storeBoostNoteParts.join(', ')}` : '';
    const vellumNote =
      totalVellumGained > 0 ? `, +${totalVellumGained} ${ARCANE_VELLUM_NAME}` : '';
    setWorldMessage(
      `${customBannerPrefix} +${effectiveXpGained.toLocaleString()} XP, +${totalGoldGain.toLocaleString()}g${reapedNote}${shardNote}${vellumNote}${eventMarksNote}${storeBoostNote}${tierNote}${vampireNote}${tamedPetNote}${supportRuneNote}${glyphNote}${consumableDropSummary ? ` · Consumables: ${consumableDropSummary}` : ''}${dropNames ? ` · Gear: ${dropNames}` : ''}${salvageNote}${autoEquipNote}`
    );
    const greekSkinUnlockNotes: Record<string, string> = {
      greek_boss_t3_palladium: 'Unlocked Wardrobe Skin: Athenian Strategos (Visit Appearance tab)!',
      greek_boss_t4_python: 'Unlocked Wardrobe Skin: Delphic Pythia (Visit Appearance tab)!',
      greek_boss_t5_leonidas: 'Unlocked Wardrobe Skin: Spartan Agema (Visit Appearance tab)!',
      greek_boss_t6_nemean_lion: 'Unlocked Wardrobe Skin: Nemean Champion (Visit Appearance tab)!',
    };
    if (!isDungeonEncounter && wasBoss && greekSkinUnlockNotes[enemyId] && !heroRef.current.defeatedBossIds.includes(enemyId)) {
      appendLiveFeed({
        category: 'loot',
        title: 'Hellenic Regalia Unlocked!',
        detail: greekSkinUnlockNotes[enemyId],
        biomeLabel: BIOMES.ancient_greece.name,
      });
      setWorldMessage(greekSkinUnlockNotes[enemyId]);
    }
    for (const notice of zqVictoryNotices) {
      appendLiveFeed({
        category: notice.category,
        title: notice.title,
        detail: notice.detail,
        biomeLabel: BIOMES[combatBiomeId]?.name,
      });
      setWorldMessage(`${notice.title} — ${notice.detail}`);
    }
    if (currentCombat) {
      setInBattleEntityIds((prev) => prev.filter((id) => id !== currentCombat.id));
      if (mpIsConnectedRef.current) {
        const myRole: CoopPlayerRole =
          mpModeRef.current === 'host'
            ? 'p1'
            : mpLocalRoleRef.current === 'p3'
              ? 'p3'
              : 'p2';
        mpSendRef.current({
          type: 'combat_lock',
          entityId: currentCombat.id,
          locked: false,
          byRole: myRole,
        });
        const activeCoop = coopSessionRef.current;
        if (activeCoop && mpModeRef.current === 'host') {
          const activeGuestCount =
            (activeCoop.partnerHero && !activeCoop.partnerDisconnected ? 1 : 0) +
            (activeCoop.partner2Hero && !activeCoop.partner2Disconnected ? 1 : 0);
          const rewardShareFactor = activeGuestCount >= 2 ? 0.4 : 0.5;
          coopClaimedBattleIdsRef.current.add(activeCoop.battleId);
          mpSendRef.current({
            type: 'combat_end',
            payload: {
              battleId: activeCoop.battleId,
              outcome: 'victory',
              entityId: currentCombat.id,
              enemyId,
              enemyName: currentCombat.name,
              wasBoss,
              xpShare: Math.round(xpGained * rewardShareFactor),
              goldShare: Math.round(totalGoldGain * rewardShareFactor),
              soulsShare: Math.round(soulsGained * rewardShareFactor),
              biomeId: combatBiomeId,
              enemyTier: currentCombat.tier,
            },
          });
        }
      }
    }
    setCoopSession(null);
    setActiveBattleSnapshot(null);
    if (
      isGauntletEncounter &&
      shouldEnterNextPhysicalFloorAfterGamble &&
      nextGauntletRunState &&
      !exitAfterVictory
    ) {
      setActiveCombatEntity(null);
      enterPhysicalGauntletFloor(nextGauntletRunState, { forceReroll: true });
    } else {
      setActiveCombatEntity(null);
    }
  };

  // Automated Save Trigger #2: Persist state at exact moment combat or boss fight begins
  const initiateCombat = useCallback(
    (
      ent: RoamingEntity,
      opts?: {
        closeModals?: boolean;
        customTemplate?: EnemyTemplate;
        forcedAdds?: RoamingEntity[];
      }
    ) => {
      if (!opts?.customTemplate && inBattleEntityIdsRef.current.includes(ent.id)) {
        soundFx.playLockedLatch();
        setWorldMessage(`${ent.name} is currently engaged in battle!`);
        return;
      }
      // Flush directional movement input cleanly on combat entry
      dispatchInputFlush();

      // Share the exact 30-minute Boss lockout timer when challenging Ymir-Vane directly on the overworld
      if (
        !opts?.customTemplate &&
        ent.enemyId === 'ymir_vane_glacial_regent' &&
        ent.seasonalEventId === 'midwinter'
      ) {
        const mwProg = getHeroSeasonalProgress(heroRef.current, 'midwinter');
        const nowMs = Date.now();
        const remainingMs = devSessionRef.current
          ? 0
          : getSafeCooldownRemainingMs(mwProg.lastBossSummonAt, SEASONAL_BOSS_COOLDOWN_MS, nowMs);
        if (remainingMs > 0) {
          soundFx.playLockedLatch();
          setWorldMessage(
            `${ent.name} is on a 30-minute lockout (${formatCooldownMmSs(remainingMs)} remaining).`
          );
          return;
        }
        setHero((prev) => {
          const cur = getHeroSeasonalProgress(prev, 'midwinter');
          return {
            ...prev,
            seasonalEventProgress: {
              ...(prev.seasonalEventProgress ?? {}),
              midwinter: {
                ...cur,
                lastBossSummonAt: nowMs,
              },
            },
          };
        });
      }
      const activeFloorForCombat = activeGauntletFloorRef.current;
      const isPhysicalGauntletCombat = Boolean(
        activeFloorForCombat && ent.id.startsWith('gauntlet-floor-')
      );
      const isAscendedNow = Boolean(getEffectiveAscensionId(heroRef.current));
      const resolvedGauntletPrimaryTpl =
        isPhysicalGauntletCombat && activeFloorForCombat
          ? opts?.customTemplate ??
            activeFloorForCombat.templateByEntityId[ent.id] ??
            buildScaledCelestialTemplate(ent.enemyId, activeFloorForCombat.floor, {
              isAscended: isAscendedNow,
              isFloorGuardian: ent.isBoss,
              isElite: ent.isRoamingChampion,
              modifierId: activeFloorForCombat.modifier.id,
            }) ??
            undefined
          : opts?.customTemplate;
      setCustomCombatTemplate(resolvedGauntletPrimaryTpl);
      persistGameState('combat_start');
      if (opts?.closeModals) {
        setPlayerScreenOpen(false);
        setActivePortModal(null);
        setActiveShopBiome(null);
      }
      const activeZoneForCombat = activeZoneInstanceRef.current;
      const isThemedZoneCombat = Boolean(
        !isPhysicalGauntletCombat && !activeTownIdRef.current && activeZoneForCombat
      );
      const campaignCompleteNow = isCampaignCompleted(heroRef.current);
      const verified =
        isPhysicalGauntletCombat || isThemedZoneCombat || ent.isAmbushSpawn || ent.isWorldEvent
          ? ent
          : auditEntityAtCoordinate(
              ent,
              activeMapGrid,
              heroRef.current.tier,
              heroPosRef.current,
              heroRef.current.level,
              timeOfDayRef.current,
              { isAscended: isAscendedNow, campaignComplete: campaignCompleteNow }
            );
      const combatGridForPull =
        isPhysicalGauntletCombat && activeFloorForCombat
          ? activeFloorForCombat.mapGrid
          : isThemedZoneCombat && activeZoneForCombat
            ? activeZoneForCombat.mapGrid
            : activeMapGrid;
      const combatHeroPosForPull = isPhysicalGauntletCombat
        ? gauntletFloorHeroPosRef.current
        : isThemedZoneCombat
          ? zoneHeroPosRef.current
          : heroPosRef.current;
      const exactTerrain =
        verified.terrainTile ??
        combatGridForPull[verified.y]?.[verified.x]?.tile ??
        combatGridForPull[combatHeroPosForPull.y]?.[combatHeroPosForPull.x]?.tile;
      const combatEntityWithTerrain: RoamingEntity = {
        ...verified,
        terrainTile: exactTerrain,
        packId: ent.packId ?? verified.packId,
        combatInitiative: ent.combatInitiative,
        combatEngagementSource: ent.combatEngagementSource ?? 'player_attack',
        isWorldEvent: ent.isWorldEvent ?? verified.isWorldEvent,
        worldEventId: ent.worldEventId ?? verified.worldEventId,
        isRoamingChampion: ent.isRoamingChampion ?? verified.isRoamingChampion,
        isAmbushSpawn: ent.isAmbushSpawn ?? verified.isAmbushSpawn,
        isPadSummon: ent.isPadSummon ?? verified.isPadSummon,
        summoningPadZoneId: ent.summoningPadZoneId ?? verified.summoningPadZoneId,
        bonusLootMult: ent.bonusLootMult ?? verified.bonusLootMult,
      };
      const resolveGauntletOrCustomAddTemplate =
        isPhysicalGauntletCombat && activeFloorForCombat
          ? (cand: RoamingEntity) =>
              activeFloorForCombat.templateByEntityId[cand.id] ??
              buildScaledCelestialTemplate(cand.enemyId, activeFloorForCombat.floor, {
                isAscended: isAscendedNow,
                isFloorGuardian: cand.isBoss,
                isElite: cand.isRoamingChampion,
                modifierId: activeFloorForCombat.modifier.id,
              }) ??
              undefined
          : undefined;
      const forcedSpecs =
        opts?.forcedAdds && opts.forcedAdds.length > 0
          ? buildForcedCombatAddSpecs({
              primaryEntity: combatEntityWithTerrain,
              forcedAdds: opts.forcedAdds,
              mapGrid: combatGridForPull,
              heroPos: combatHeroPosForPull,
              heroFloatPos: overworldHeroFloatRef.current,
              monsterAiMap: overworldMonsterAiMapRef.current,
              heroLevel: heroRef.current.level,
              heroTier: heroRef.current.tier,
              timeOfDay: timeOfDayRef.current,
              isAscended: isAscendedNow,
              campaignComplete: campaignCompleteNow,
              isThemedZone: isThemedZoneCombat,
              isGauntletFloor: isPhysicalGauntletCombat,
              engagementSource: combatEntityWithTerrain.combatEngagementSource,
              resolveAddTemplate: resolveGauntletOrCustomAddTemplate,
            })
          : [];
      const claimedIds = new Set<string>([
        combatEntityWithTerrain.id,
        ...forcedSpecs.map((s) => s.entity.id),
      ]);
      const remainingAddSlots = Math.max(0, MAX_COMBAT_ADDS - forcedSpecs.length);
      const proximitySpecs =
        remainingAddSlots > 0
          ? scanProximityReinforcements({
              primaryEntity: combatEntityWithTerrain,
              allEntities:
                isPhysicalGauntletCombat && activeFloorForCombat
                  ? activeFloorForCombat.entities
                  : isThemedZoneCombat && activeZoneForCombat
                    ? activeZoneForCombat.entities
                    : entitiesRef.current,
              mapGrid: combatGridForPull,
              heroPos: combatHeroPosForPull,
              heroFloatPos: overworldHeroFloatRef.current,
              monsterAiMap: overworldMonsterAiMapRef.current,
              engagementSource: combatEntityWithTerrain.combatEngagementSource,
              heroLevel: heroRef.current.level,
              heroTier: heroRef.current.tier,
              timeOfDay: timeOfDayRef.current,
              inBattleEntityIds: inBattleEntityIdsRef.current,
              isAscended: isAscendedNow,
              campaignComplete: campaignCompleteNow,
              isTownMap:
                isPhysicalGauntletCombat || isThemedZoneCombat
                  ? false
                  : Boolean(activeTownIdRef.current),
              isMultiplayerGuest: mpIsConnectedRef.current && mpModeRef.current === 'guest',
              isCustomEncounter: Boolean(resolvedGauntletPrimaryTpl),
              isGauntletFloor: isPhysicalGauntletCombat,
              isThemedZone: isThemedZoneCombat,
              resolveAddTemplate: resolveGauntletOrCustomAddTemplate,
              excludeIds: claimedIds,
              maxAddsOverride: remainingAddSlots,
            })
          : [];

      // Strictly deduplicate by instance ID and re-index formation slots 1..N (up to 19 adds / 20 total)
      const seenCombined = new Set<string>([combatEntityWithTerrain.id]);
      const pulledAdds: CombatAddEnemySpec[] = [];
      for (const spec of [...forcedSpecs, ...proximitySpecs]) {
        if (!spec?.entity?.id || seenCombined.has(spec.entity.id)) continue;
        seenCombined.add(spec.entity.id);
        pulledAdds.push({
          ...spec,
          slotIndex: pulledAdds.length + 1,
        });
        if (pulledAdds.length >= MAX_COMBAT_ADDS) break;
      }
      setActiveCombatReinforcements(pulledAdds);

      const ralliedAddsCount = pulledAdds.filter((a) => a.pullReason === 'rally').length;
      const rushAddsCount = pulledAdds.filter((a) => a.pullReason === 'charging').length;
      const pullActionPhrase =
        forcedSpecs.length > 0
          ? 'surrounded you in an ambush!'
          : ralliedAddsCount > 0 && rushAddsCount === 0
            ? 'rallied to defend!'
            : rushAddsCount > 0 && ralliedAddsCount === 0
              ? 'rushed in to attack!'
              : 'rallied into the fray!';

      appendLiveFeed({
        category: 'combat',
        title: verified.isRaid
          ? 'Pantheon Raid Engaged'
          : verified.isBossRuneSpawn
          ? 'Rune-Summoned Boss Engaged'
          : verified.isBoss
          ? 'World Boss Engaged'
          : forcedSpecs.length > 0
          ? `Horde Ambush (${1 + pulledAdds.length} Foes)`
          : pulledAdds.length > 0
          ? ralliedAddsCount > 0 && rushAddsCount === 0
            ? `Defensive Rally (+${pulledAdds.length} Nearby)`
            : `Pack Rush (+${pulledAdds.length} Nearby)`
          : 'Encounter Engaged',
        detail: `Engaged ${verified.name} (Tier ${verified.tier} · Lv.${verified.level}) at (${verified.x},${verified.y})${
          pulledAdds.length > 0
            ? ` — +${pulledAdds.length} ${pulledAdds.length === 1 ? 'foe' : 'foes'} ${pullActionPhrase}`
            : '.'
        }`,
        biomeLabel: BIOMES[verified.biome]?.name,
      });

      const battleId = `coop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const pulledLockIds = [verified.id, ...pulledAdds.map((a) => a.entity.id)];
      setInBattleEntityIds((prev) => Array.from(new Set([...prev, ...pulledLockIds])));
      if (mpIsConnectedRef.current && !opts?.customTemplate) {
        const isHostStarter = mpModeRef.current === 'host';
        const myRole: CoopPlayerRole = isHostStarter
          ? 'p1'
          : mpLocalRoleRef.current === 'p3'
            ? 'p3'
            : 'p2';
        setCoopSession({
          battleId,
          mode: isHostStarter ? 'host' : 'solo',
          localRole: myRole,
          partnerHero: null,
          partner2Hero: null,
          partnerDisconnected: false,
          partner2Disconnected: false,
          incomingSync: null,
          incomingGuestAction: null,
        });
        mpSendRef.current({
          type: 'combat_lock',
          entityId: verified.id,
          locked: true,
          byRole: myRole,
        });
        const inviteSent = mpSendRef.current({
          type: 'combat_invite',
          invite: {
            battleId,
            fromName: heroRef.current.name,
            fromRole: myRole,
            fromPeerId: mpLocalPeerIdRef.current,
            entity: combatEntityWithTerrain,
          },
          starterHero: buildCompactHeroSnapshot(heroRef.current),
        });
        if (inviteSent) {
          const peerCount = Object.keys(remotePeersRef.current).length;
          setWorldMessage(
            peerCount > 1
              ? 'Co-op battle invite sent to party!'
              : `Co-op battle invite sent to ${remotePresenceRef.current?.name ?? (isHostStarter ? 'Player 2' : 'Host')}!`
          );
        }
      } else {
        setCoopSession(null);
      }

      triggerFocusTransition({
        title: verified.name,
        subtitle:
          forcedSpecs.length > 0
            ? `Ambush Sprung (${1 + pulledAdds.length} Foes)`
            : verified.isBoss || verified.isRaid
              ? 'Guardian Encounter'
              : pulledAdds.length > 0
                ? `${1 + pulledAdds.length} Hostiles Closing`
                : `Tier ${verified.tier} Skirmish`,
        tone: forcedSpecs.length > 0 ? 'ambush' : 'combat',
        accentHex: forcedSpecs.length > 0 ? '#F43F5E' : '#F59E0B',
      });
      setActiveCombatEntity(combatEntityWithTerrain);
    },
    [activeMapGrid, appendLiveFeed, buildCompactHeroSnapshot, persistGameState, setWorldMessage, triggerFocusTransition]
  );
  initiateCombatRef.current = initiateCombat;

  // Grant post-combat aggro grace whenever exiting combat so nearby hunters never re-engage immediately
  useEffect(() => {
    const inCombat = Boolean(activeCombatEntity);
    if (wasInCombatForGraceRef.current && !inCombat) {
      setPostCombatGraceUntilMs((prev) => Math.max(prev, Date.now() + 3200));
    }
    wasInCombatForGraceRef.current = inCombat;
  }, [activeCombatEntity]);

  const handleSummonTrainingEncounter = useCallback((config: BastionTrainingConfig) => {
    const curHero = heroRef.current;
    const tpl = buildTrainingEnemyTemplate(config, curHero, forgeEndgameRef.current);
    const profile = TRAINING_ENCOUNTER_PROFILES[config.encounterType];
    trainingPreHeroSnapshotRef.current = {
      hp: curHero.hp,
      resource: curHero.resource ?? getHeroMaxResource(curHero),
    };
    setLastTrainingConfig(config);
    setActiveTrainingConfig(config);
    setShowTrainingDummyModal(false);
    setPlayerScreenOpen(false);
    setCoopSession(null);
    setCustomCombatTemplate(tpl);
    soundFx.playBossFloorHorn();
    setActiveCombatEntity({
      id: `bastion-training-${config.encounterType}-${Date.now()}`,
      enemyId: tpl.id,
      name: profile.targetName,
      sprite:
        config.encounterType === 'raid'
          ? 'warrior_t10_deicide'
          : config.encounterType === 'boss'
            ? 'standing_stone_warden'
            : 'warrior_t3_vanguard',
      tier: tpl.tier,
      level: tpl.level,
      isBoss: tpl.isBoss,
      biome: 'iceland',
      x: 12,
      y: 9,
      defeated: false,
      terrainTile: 'forum',
    });
  }, []);

  const handleTrainingEnd = useCallback(
    (action: 'return' | 'reconfigure' | 'summon_again') => {
      const snap = trainingPreHeroSnapshotRef.current;
      if (snap) {
        setHero((prev) => ({
          ...prev,
          hp: Math.min(prev.maxHp, Math.max(1, snap.hp)),
          resource: Math.max(0, snap.resource),
        }));
      }
      trainingPreHeroSnapshotRef.current = null;
      setActiveCombatEntity(null);
      setCustomCombatTemplate(undefined);
      setActiveTrainingConfig(null);
      setActiveBattleSnapshot(null);

      if (action === 'reconfigure') {
        setShowTrainingDummyModal(true);
      } else if (action === 'summon_again') {
        window.setTimeout(() => {
          handleSummonTrainingEncounter(lastTrainingConfig);
        }, 0);
      }
    },
    [handleSummonTrainingEncounter, lastTrainingConfig]
  );

  const handleLaunchTaweretTutorialAction = useCallback(
    (stepId: TaweretTutorialStepId) => {
      soundFx.playUiConfirm();
      setShowTaweretModal(false);
      if (stepId === 'open_status_page') {
        openPlayerScreenAt('status');
        setWorldMessage('Taweret Phase 1: Inspect your central STATUS stats & [?] formulas.');
        return;
      }
      if (stepId === 'inspect_gear_skills') {
        openPlayerScreenAt('equipment');
        setWorldMessage('Taweret Phase 1: Inspect your isolated weapons, armor, and class skill bar.');
        return;
      }
      if (
        stepId === 'combat_basic_strike' ||
        stepId === 'combat_class_skill_status' ||
        stepId === 'combat_companion_finisher'
      ) {
        setHero((prev) => ({
          ...prev,
          taweretTutorial: {
            ...(prev.taweretTutorial ?? {}),
            drillBasicAttack: true,
            drillClassSkillOrStatus:
              stepId === 'combat_class_skill_status' || stepId === 'combat_companion_finisher'
                ? true
                : prev.taweretTutorial?.drillClassSkillOrStatus,
            drillCompanionOrFinisher:
              stepId === 'combat_companion_finisher'
                ? true
                : prev.taweretTutorial?.drillCompanionOrFinisher,
            drillCompleted:
              stepId === 'combat_companion_finisher'
                ? true
                : prev.taweretTutorial?.drillCompleted,
          },
        }));
        handleSummonTrainingEncounter({
          encounterType: 'monster',
          healthMode: 'standard',
          armorPreset: 'unarmored',
          allowCrits: true,
          weaknessActive: true,
        });
        setWorldMessage(
          'Taweret Phase 2 Combat Drill: Practice strikes, class skills, statuses, and finishers with zero death penalty!'
        );
        return;
      }
      if (stepId === 'inspect_stronghold_wings') {
        setHero((prev) => ({
          ...prev,
          taweretTutorial: { ...(prev.taweretTutorial ?? {}), inspectedStrongholdWings: true },
        }));
        if (heroRef.current.tier >= 10) {
          setPaleBastionInitialTab('stronghold');
          setShowPaleBastionModal(true);
        } else {
          handleOpenEncyclopaedia({
            tab: 'guide',
            articleId: 'pale_bastion_wings',
            returnTo: { label: 'Return to World', closeToOverlay: true },
          });
        }
        return;
      }
      if (stepId === 'open_encyclopaedia_almanac') {
        handleOpenEncyclopaedia({
          tab: 'guide',
          chapterId: 'hud_controls',
          returnTo: { label: 'Return to World', closeToOverlay: true },
        });
        return;
      }
      if (stepId === 'open_realm_portal') {
        setHero((prev) => ({
          ...prev,
          taweretTutorial: { ...(prev.taweretTutorial ?? {}), openedRealmPortal: true },
        }));
        handleOpenEncyclopaedia({
          tab: 'tiers',
          returnTo: { label: 'Return to World', closeToOverlay: true },
        });
        setWorldMessage('Taweret Phase 3: Explore the Tier Focus Guide & Realm Portals.');
      }
    },
    [handleOpenEncyclopaedia, handleSummonTrainingEncounter]
  );

  const handleUpdateRecentCasts = useCallback((skillIds: string[]) => {
    setHero((prev) => ({
      ...prev,
      recentCastSkillIds: skillIds.slice(0, 3),
    }));
  }, []);

  const handleUseBattleConsumable = useCallback(
    (type: 'health' | 'mana' | 'energy' | 'cleansing') => {
      setHero((prev) => {
        if (type === 'health') {
          return {
            ...prev,
            potions: Math.max(0, prev.potions - 1),
            lastUsedBattleConsumable: 'health',
          };
        }
        if (type === 'cleansing') {
          return {
            ...prev,
            cleansingPotions: Math.max(0, (prev.cleansingPotions ?? 0) - 1),
            lastUsedBattleConsumable: 'cleansing',
          };
        }
        return {
          ...prev,
          manaPotions: Math.max(0, (prev.manaPotions ?? 2) - 1),
          manaPotionsDrunk: (prev.manaPotionsDrunk ?? 0) + 1,
          energyPotions: 0,
          lastUsedBattleConsumable: 'mana',
        };
      });
    },
    []
  );

  const handleRaidProgressUpdate = useCallback((nextRaid: PersistentRaidState) => {
    if (RAID_BOSSES[nextRaid.bossId]?.isInfiniteHp) return;
    setHero((prev) => ({
      ...prev,
      activeRaids: {
        ...(prev.activeRaids ?? {}),
        [nextRaid.bossId]: nextRaid,
      },
    }));
    setEntities((prev) =>
      prev.map((e) =>
        e.isRaid && e.enemyId === nextRaid.bossId ? { ...e, raidState: nextRaid } : e
      )
    );
  }, []);

  const launchRaidEntity = useCallback(
    (bossId: string, raidState: PersistentRaidState) => {
      const def = RAID_BOSSES[bossId];
      if (!def) return;
      const devModeActive = Boolean(
        devSessionRef.current && devSessionRef.current.expiresAt > Date.now()
      );
      if (def.isInfiniteHp && !devModeActive && (heroRef.current.tier < 10 || heroRef.current.level < 250)) {
        soundFx.playHit();
        setWorldMessage(
          `Infinite Raid Encounters unlock at Hero Tier 10 & Level 250 (currently Tier ${heroRef.current.tier} · Lv.${heroRef.current.level}).`
        );
        return;
      }
      const effectiveIntensity: RaidIntensity =
        raidState.raidIntensity ?? heroRef.current.raidIntensity ?? 'standard';
      const raidEntity: RoamingEntity = {
        id: `raid-${bossId}`,
        enemyId: def.id,
        sprite: def.sprite,
        name: def.name,
        x: heroPosRef.current.x,
        y: heroPosRef.current.y,
        biome: def.biome,
        tier: raidState.tier,
        level: raidState.level,
        isBoss: true,
        isRaid: true,
        raidTier: raidState.tier,
        raidIntensity: effectiveIntensity,
        raidState: {
          ...raidState,
          raidIntensity: effectiveIntensity,
        },
        defeated: false,
      };
      soundFx.playEncounter();
      initiateCombat(raidEntity, { closeModals: true });
    },
    [initiateCombat]
  );

  const syncPadOccupantIntoZone = useCallback(
    (
      zoneId: string,
      nextSummoningPads: Record<string, SummonedPadOccupant>,
      nextActiveRaids: Record<string, PersistentRaidState>
    ) => {
      const curZone = activeZoneInstanceRef.current;
      if (curZone && curZone.zoneId === zoneId) {
        const reconciled = reconcileZoneSummoningPad(curZone, nextSummoningPads, nextActiveRaids);
        const padPos = reconciled.summoningPadPos;
        const withFog = padPos
          ? {
              ...reconciled,
              fogGrid: revealThemedZoneFog(reconciled.fogGrid, padPos.x, padPos.y, 4),
            }
          : reconciled;
        activeZoneInstanceRef.current = withFog;
        zoneSessionCacheRef.current.set(zoneId, withFog);
        setActiveZoneInstance(withFog);
        return;
      }
      const cached = zoneSessionCacheRef.current.get(zoneId);
      if (cached) {
        zoneSessionCacheRef.current.set(
          zoneId,
          reconcileZoneSummoningPad(cached, nextSummoningPads, nextActiveRaids)
        );
      }
    },
    []
  );

  const handleSummonBossOnPad = useCallback(
    (zoneId: string, option: PadBossOption) => {
      const current = heroRef.current;
      if (current.summoningPads?.[zoneId]) {
        soundFx.playLockedLatch();
        setWorldMessage('A summoned foe is already bound to this Summoning Pad. Defeat it first.');
        return;
      }
      if ((current.bossRunes ?? 0) <= 0) {
        soundFx.playLockedLatch();
        setWorldMessage('You need a Boss Summoning Rune to summon a boss here.');
        return;
      }

      const isAscended = Boolean(getEffectiveAscensionId(current));
      const tier = isAscended ? 12 : option.tier;
      const level = isAscended ? 300 : option.level;
      const occ: SummonedPadOccupant = {
        zoneId,
        kind: 'boss',
        enemyId: option.enemyId,
        name: option.name,
        sprite: option.sprite,
        tier,
        level,
        biome: option.biome,
        summonedAt: Date.now(),
      };
      const nextPads: Record<string, SummonedPadOccupant> = {
        ...(current.summoningPads ?? {}),
        [zoneId]: occ,
      };
      setHero((prev) => ({
        ...prev,
        bossRunes: Math.max(0, (prev.bossRunes ?? 0) - 1),
        summoningPads: {
          ...(prev.summoningPads ?? {}),
          [zoneId]: occ,
        },
      }));
      syncPadOccupantIntoZone(zoneId, nextPads, current.activeRaids ?? {});
      soundFx.playObelisk();
      const zoneName = CAMPAIGN_ZONES_BY_ID[zoneId]?.name ?? 'this zone';
      setWorldMessage(
        `${option.name} (Tier ${tier} · Lv.${level}) summoned onto the ${zoneName} Summoning Pad! It will stay bound there until defeated.`
      );
    },
    [syncPadOccupantIntoZone]
  );

  const handleSummonRaidOnPad = useCallback(
    (zoneId: string, option: PadRaidOption, payment: 'raid_consumable' | 'raid_rune') => {
      const current = heroRef.current;
      if (current.summoningPads?.[zoneId]) {
        soundFx.playLockedLatch();
        setWorldMessage('A summoned foe is already bound to this Summoning Pad. Defeat it first.');
        return;
      }
      if (payment === 'raid_consumable') {
        if ((current.raidConsumables?.[option.effectiveTier] ?? 0) <= 0) {
          soundFx.playLockedLatch();
          setWorldMessage(`You have no Tier ${option.effectiveTier} Raid Tomes left.`);
          return;
        }
      } else if ((current.raidRunes ?? 0) <= 0) {
        soundFx.playLockedLatch();
        setWorldMessage('You have no Pantheon Raid Runes left.');
        return;
      }

      const isAscended = Boolean(getEffectiveAscensionId(current));
      const summonTier = isAscended ? 12 : option.effectiveTier;
      const chosenIntensity: RaidIntensity = current.raidIntensity ?? 'standard';
      const existingSiege = current.activeRaids?.[option.raid.id];
      const baseState = createInitialRaidState(option.raid.id, summonTier, chosenIntensity);
      const initialState: PersistentRaidState = {
        ...baseState,
        defeatedCount: existingSiege?.defeatedCount ?? 0,
      };
      const occ: SummonedPadOccupant = {
        zoneId,
        kind: 'raid',
        enemyId: option.raid.id,
        name: option.raid.name,
        sprite: option.raid.sprite,
        tier: summonTier,
        level: initialState.level,
        biome: option.raid.biome,
        raidIntensity: chosenIntensity,
        summonedAt: Date.now(),
      };
      const nextPads: Record<string, SummonedPadOccupant> = {
        ...(current.summoningPads ?? {}),
        [zoneId]: occ,
      };
      const nextRaids: Record<string, PersistentRaidState> = {
        ...(current.activeRaids ?? {}),
        [option.raid.id]: initialState,
      };

      setHero((prev) => ({
        ...prev,
        raidRunes:
          payment === 'raid_rune'
            ? Math.max(0, (prev.raidRunes ?? 0) - 1)
            : prev.raidRunes,
        raidConsumables:
          payment === 'raid_consumable'
            ? {
                ...(prev.raidConsumables ?? {}),
                [option.effectiveTier]: Math.max(
                  0,
                  (prev.raidConsumables?.[option.effectiveTier] ?? 0) - 1
                ),
              }
            : prev.raidConsumables,
        activeRaids: {
          ...(prev.activeRaids ?? {}),
          [option.raid.id]: initialState,
        },
        summoningPads: {
          ...(prev.summoningPads ?? {}),
          [zoneId]: occ,
        },
      }));
      syncPadOccupantIntoZone(zoneId, nextPads, nextRaids);
      soundFx.playObelisk();
      const zoneName = CAMPAIGN_ZONES_BY_ID[zoneId]?.name ?? 'this zone';
      setWorldMessage(
        `${option.raid.name} [${RAID_INTENSITY_CONFIG[chosenIntensity].shortLabel}] bound onto the ${zoneName} Summoning Pad! It will remain on the pad until defeated.`
      );
    },
    [syncPadOccupantIntoZone]
  );

  const handleFightPadOccupant = useCallback(
    (zoneId: string) => {
      const current = heroRef.current;
      const occ = current.summoningPads?.[zoneId];
      if (!occ) return;
      const curZone = activeZoneInstanceRef.current;
      const fromZone =
        curZone && curZone.zoneId === zoneId
          ? curZone.entities.find(
              (e) => !e.defeated && e.isPadSummon && e.enemyId === occ.enemyId
            )
          : undefined;
      const fallbackPos = curZone?.summoningPadPos ?? zoneHeroPosRef.current;
      const targetEntity =
        fromZone ?? materializePadOccupantEntity(occ, fallbackPos, current.activeRaids);
      setActiveSummoningPadZoneId(null);
      soundFx.playEncounter();
      initiateCombat(targetEntity, { closeModals: true });
    },
    [initiateCombat]
  );

  const handleSetRaidIntensity = (intensity: RaidIntensity) => {
    soundFx.playStep();
    setHero((prev) => ({
      ...prev,
      raidIntensity: intensity,
    }));
  };

  const handleResumeRaid = (bossId: string) => {
    const existing = hero.activeRaids?.[bossId];
    if (!existing || existing.currentHp <= 0) return;
    const isAscended = Boolean(getEffectiveAscensionId(hero));
    const effectiveIntensity: RaidIntensity =
      existing.raidIntensity ?? hero.raidIntensity ?? 'standard';
    const promotedBase =
      isAscended && existing.tier < 12
        ? createInitialRaidState(bossId, 12, effectiveIntensity)
        : null;
    const nextAttemptState: PersistentRaidState = promotedBase
      ? {
          ...promotedBase,
          currentHp: Math.max(
            1,
            Math.round(
              promotedBase.maxHp *
                (existing.maxHp > 0 ? existing.currentHp / existing.maxHp : 1)
            )
          ),
          totalDamageDealt: existing.totalDamageDealt,
          defeatedCount: existing.defeatedCount,
          attempts: existing.attempts + 1,
          lastUpdatedAt: Date.now(),
        }
      : {
          ...existing,
          raidIntensity: effectiveIntensity,
          attempts: existing.attempts + 1,
          lastUpdatedAt: Date.now(),
        };
    setHero((prev) => ({
      ...prev,
      activeRaids: {
        ...(prev.activeRaids ?? {}),
        [bossId]: nextAttemptState,
      },
    }));
    const curZone = activeZoneInstanceRef.current;
    const boundPad = Object.values(heroRef.current.summoningPads ?? {}).find(
      (occ) => occ.kind === 'raid' && occ.enemyId === bossId
    );
    if (boundPad) {
      const zName = CAMPAIGN_ZONES_BY_ID[boundPad.zoneId]?.name ?? boundPad.zoneId;
      soundFx.playLockedLatch();
      setPlayerScreenOpen(false);
      setWorldMessage(
        `${boundPad.name} is bound on the Summoning Pad in ${zName}. Travel to that pad in the world to fight it.`
      );
      return;
    }
    const onPadInCurrentZone = curZone?.entities.find(
      (e) => !e.defeated && e.isRaid && e.enemyId === bossId
    );
    if (onPadInCurrentZone) {
      soundFx.playEncounter();
      initiateCombat(
        {
          ...onPadInCurrentZone,
          tier: nextAttemptState.tier,
          level: nextAttemptState.level,
          raidTier: nextAttemptState.tier,
          raidIntensity: onPadInCurrentZone.raidIntensity ?? effectiveIntensity,
          raidState: nextAttemptState,
        },
        { closeModals: true }
      );
      return;
    }
    const onMap = entitiesRef.current.find((e) => !e.defeated && e.isRaid && e.enemyId === bossId);
    if (onMap) {
      soundFx.playEncounter();
      initiateCombat(
        {
          ...onMap,
          tier: nextAttemptState.tier,
          level: nextAttemptState.level,
          raidTier: nextAttemptState.tier,
          raidIntensity: onMap.raidIntensity ?? effectiveIntensity,
          raidState: nextAttemptState,
        },
        { closeModals: true }
      );
      return;
    }
    launchRaidEntity(bossId, nextAttemptState);
  };

  const handleEchoTriggered = useCallback(() => {
    setHero((prev) => ({
      ...prev,
      grind: {
        ...(prev.grind ?? ({} as HeroBuildState['grind'])),
        ancestralEchoesTriggered: (prev.grind?.ancestralEchoesTriggered ?? 0) + 1,
      },
    }));
  }, []);

  const handleCombatDefeat = (
    raidState?: PersistentRaidState,
    beelzebubReckoning?: BeelzebubReckoningResult
  ) => {
    if (activeCombatEntityRef.current?.id.startsWith('bastion-training-')) {
      handleTrainingEnd('return');
      return;
    }
    dispatchInputFlush();
    activeLiveEventRef.current = null;
    setActiveLiveEvent(null);
    setEntities((prev) => prev.filter((e) => !e.id.startsWith('live-ev-')));
    activeWorldHazardRef.current = null;
    setActiveWorldHazard(null);
    setEventBanner(null);

    const saveableRaidState =
      raidState && !RAID_BOSSES[raidState.bossId]?.isInfiniteHp ? raidState : undefined;
    const snapshotHero: HeroBuildState = saveableRaidState
      ? {
          ...heroRef.current,
          activeRaids: {
            ...(heroRef.current.activeRaids ?? {}),
            [saveableRaidState.bossId]: saveableRaidState,
          },
        }
      : heroRef.current;

    // Automated Save Trigger #3: Save immediately upon falling BEFORE penalty/respawn resolution
    persistGameState('defeat_snapshot', snapshotHero);
    const wasInPaleBastion = activeTownIdRef.current === PALE_BASTION_REALM_ID;
    const respawn = (() => {
      if (wasInPaleBastion) {
        return { x: heroPos.x, y: heroPos.y, label: 'Font of Lucent Light (The Pale Bastion)' };
      }
      if (activeMapIdRef.current === 'ancient_greece') {
        const greeceShrines = GREECE_NODES.filter(
          (n) =>
            n.kind === 'shrine' &&
            (hero.unlockedShrineIds ?? []).includes(n.id)
        );
        const lastShrine = greeceShrines.find((s) => s.id === hero.lastUnlockedShrineId);
        const chosen = lastShrine ?? greeceShrines[greeceShrines.length - 1];
        if (chosen) {
          return { x: chosen.x, y: chosen.y, label: chosen.label };
        }
        return { x: 40, y: 82, label: 'Athena’s Olive Spring (Ithaca)' };
      }
      return resolveDefeatRespawnLocation(
        hero.tier,
        hero.unlockedShrineIds ?? [],
        heroPos,
        hero.lastUnlockedShrineId
      );
    })();
    const respawnPos = { x: respawn.x, y: respawn.y };

    if (beelzebubReckoning) {
      const immId: ImmortalId = beelzebubReckoning.immortalId ?? 'raid_beelzebub';
      const immMeta = IMMORTAL_ENCOUNTERS[immId];
      const immBiome: BiomeId = immMeta?.biome ?? 'australia';
      const immName = beelzebubReckoning.immortalName ?? immMeta?.name ?? 'Beelzebub';
      const realmName = beelzebubReckoning.realmName ?? immMeta?.realmName ?? 'Hell';
      const realmKeyId =
        immMeta?.realmKey && immMeta.realmKey !== 'atlantis'
          ? (immMeta.realmKey as OuterRealmId)
          : undefined;
      const sealThreshold =
        beelzebubReckoning.sealThreshold ?? immMeta?.sealDamageThreshold ?? 350_000;

      const reckoningSalvagePreview = partitionSalvageThresholdLoot(
        beelzebubReckoning.droppedLoot,
        heroRef.current.salvageBelowRarity
      );
      const updatedForgeSnap: LocalForgeEndgameSave = (() => {
        const prevForge = forgeEndgameRef.current;
        const nextMats = { ...prevForge.salvageMaterials };
        const nextRolls = { ...prevForge.itemRarityRollPcts };
        const nextBiomes = { ...prevForge.itemDropBiomes };
        for (const item of reckoningSalvagePreview.keptItems) {
          const tpl = resolveLootInstanceTemplate(item);
          const effR = item.rarity ?? tpl?.rarity ?? 'Basic';
          nextRolls[item.instanceId] = item.rarityRollPct ?? rollRarityRollPct(effR);
          nextBiomes[item.instanceId] = item.dropBiome ?? immBiome;
        }
        for (const salvaged of reckoningSalvagePreview.salvagedItems) {
          const tpl = resolveLootInstanceTemplate(salvaged);
          if (!tpl) continue;
          const effR = salvaged.rarity ?? tpl.rarity;
          const y = computeSalvageYield(tpl, effR, salvaged.dropBiome ?? immBiome);
          for (const [mId, qty] of Object.entries(y)) {
            if (mId === 'goldValue') continue;
            if (typeof qty === 'number' && qty > 0) {
              nextMats[mId as SalvageMaterialId] =
                (nextMats[mId as SalvageMaterialId] ?? 0) + qty;
            }
          }
        }
        if (beelzebubReckoning.droppedConsumables?.craftingMaterials) {
          for (const [mId, qty] of Object.entries(
            beelzebubReckoning.droppedConsumables.craftingMaterials
          )) {
            if (typeof qty === 'number' && qty > 0) {
              nextMats[mId as SalvageMaterialId] =
                (nextMats[mId as SalvageMaterialId] ?? 0) + qty;
            }
          }
        }
        return {
          ...prevForge,
          salvageMaterials: nextMats,
          itemRarityRollPcts: nextRolls,
          itemDropBiomes: nextBiomes,
          reapedSouls: prevForge.reapedSouls + beelzebubReckoning.reapedSoulsGained,
          stygianShards: (prevForge.stygianShards ?? 0) + 4,
          updatedAt: Date.now(),
        };
      })();
      forgeEndgameRef.current = updatedForgeSnap;
      setForgeEndgame(updatedForgeSnap);

      // Persist Immortal trial DPS record, seal break, and realm attunement
      setOuterRealmProgress((prevProg) => {
        const prevBest = prevProg.bestDamageByImmortal[immId] ?? 0;
        const nextBest = Math.max(prevBest, beelzebubReckoning.damageDealt);
        const isSealBroken =
          Boolean(beelzebubReckoning.sealBroken) ||
          prevProg.brokenSealImmortalIds.includes(immId) ||
          nextBest >= sealThreshold;
        const nextAttuned =
          realmKeyId && !prevProg.attunedRealmIds.includes(realmKeyId)
            ? [...prevProg.attunedRealmIds, realmKeyId]
            : prevProg.attunedRealmIds;
        const nextBroken =
          isSealBroken && !prevProg.brokenSealImmortalIds.includes(immId)
            ? [...prevProg.brokenSealImmortalIds, immId]
            : prevProg.brokenSealImmortalIds;
        return {
          ...prevProg,
          attunedRealmIds: nextAttuned,
          brokenSealImmortalIds: nextBroken,
          bestDamageByImmortal: {
            ...prevProg.bestDamageByImmortal,
            [immId]: nextBest,
          },
        };
      });

      // Submit Damage-Push Trial score to Cross-Platform Leaderboard (local-first + Firestore)
      if (beelzebubReckoning.damageDealt > 0) {
        const lbRealmId = resolveRealmIdFromImmortal(immId);
        const curHero = heroRef.current;
        const nameCheck = validateCharacterName(curHero.name);
        if (nameCheck.valid) {
          void submitRealmDamageScore({
            realmId: lbRealmId,
            uid: cloudUserRef.current?.uid ?? null,
            characterName: nameCheck.normalized,
            classId: curHero.archetype,
            ascensionId: getEffectiveAscensionId(curHero),
            tier: curHero.tier,
            maxDamage: beelzebubReckoning.damageDealt,
            turnsSurvived: beelzebubReckoning.turnsSurvived,
          }).then((res) => {
            if (res.isNewPersonalBest) {
              combatAudio.playDamagePushRecord();
            }
          });
        } else {
          const rTheme = getRealmTheme(lbRealmId);
          setPendingLeaderboardNamePrompt({
            realmId: lbRealmId,
            realmName: rTheme.realmName,
            damage: beelzebubReckoning.damageDealt,
            turnsSurvived: beelzebubReckoning.turnsSurvived,
          });
        }
      }

      if (beelzebubReckoning.reapedSoulsGained > 0) {
        soundFx.playSoulHarvest();
      }

      const dCons = beelzebubReckoning.droppedConsumables;
      setHero((prev) => {
        const xpResult = applyXpGain(prev.level, prev.xp, beelzebubReckoning.xpGained);
        const nextLevel = xpResult.newLevel;
        const nextUnlockedSubs = syncUnlockedMilestonesForLevel(
          prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES,
          nextLevel
        );
        const computedTier = computeActiveHeroTier(
          nextLevel,
          prev.archetype,
          nextUnlockedSubs
        );
        const nextTier = Math.max(prev.tier, computedTier);
        const salvageRes = partitionSalvageThresholdLoot(
          beelzebubReckoning.droppedLoot,
          prev.salvageBelowRarity
        );
        const invCap = Math.min(500, strongholdBonuses.inventoryCapacity);
        const nextInventory = [...salvageRes.keptItems, ...(prev.lootInventory ?? [])].slice(0, invCap);
        const baseDraft: HeroBuildState = {
          ...prev,
          level: nextLevel,
          unlockedSubClasses: nextUnlockedSubs,
        ...(() => {
          const autoSkin = getAutoTransformationSkinForLevel(
            prev.archetype,
            prev.level ?? 1,
            nextLevel
          );
          if (!autoSkin) return {};
          SpriteManager.invalidateHeroSpriteCache();
          return {
            equippedSpriteSkin: autoSkin,
            classSpriteSkins: {
              ...(prev.classSpriteSkins ?? {}),
              [prev.archetype]: autoSkin,
            },
          };
        })(),
          tier: nextTier,
          xp: xpResult.newXp,
          gold: prev.gold + beelzebubReckoning.goldGained + salvageRes.salvagedGold,
          souls: (prev.souls ?? 150) + beelzebubReckoning.soulsGained,
          potions: 3 + (dCons.healthPotions ?? 0),
          manaPotions: (prev.manaPotions ?? 2) + (dCons.manaPotions ?? 0) + (dCons.energyPotions ?? 0),
          energyPotions: 0,
          cleansingPotions: (prev.cleansingPotions ?? 0) + (dCons.cleansingPotions ?? 0),
          torches: (prev.torches ?? 0) + (dCons.torches ?? 0),
          viewDistancePotions: (prev.viewDistancePotions ?? 0) + (dCons.viewDistancePotions ?? 0),
          bossRunes: (prev.bossRunes ?? 0) + (dCons.bossRunes ?? 0),
          raidRunes: (prev.raidRunes ?? 0) + (dCons.raidRunes ?? 0),
          spellCraftParts: (() => {
            if (!dCons.spellCraftParts) return prev.spellCraftParts;
            const nextParts: Partial<Record<SpellCraftPartId, number>> = {
              ...(prev.spellCraftParts ?? {}),
            };
            for (const [partId, qty] of Object.entries(dCons.spellCraftParts)) {
              if (typeof qty === 'number' && qty > 0) {
                nextParts[partId as SpellCraftPartId] =
                  (nextParts[partId as SpellCraftPartId] ?? 0) + qty;
              }
            }
            return nextParts;
          })(),
          lootInventory: nextInventory,
          bestBeelzebubDamage:
            immId === 'raid_beelzebub'
              ? Math.max(prev.bestBeelzebubDamage ?? 0, beelzebubReckoning.damageDealt)
              : prev.bestBeelzebubDamage,
          icelandThingvellirUnlocked:
            Boolean(prev.icelandThingvellirUnlocked) || nextLevel >= ASCENSION_UNLOCK_LEVEL,
          unlockedSubZoneIds:
            nextLevel >= ASCENSION_UNLOCK_LEVEL
              ? Array.from(new Set([...(prev.unlockedSubZoneIds ?? [DEFAULT_STARTING_ZONE_ID]), 'zone_iceland_thingvellir']))
              : prev.unlockedSubZoneIds,
          discoveredZoneIds:
            nextLevel >= ASCENSION_UNLOCK_LEVEL
              ? Array.from(new Set([...(prev.discoveredZoneIds ?? [DEFAULT_STARTING_ZONE_ID]), 'zone_iceland_thingvellir']))
              : prev.discoveredZoneIds,
          discoveredTownIds:
            nextLevel >= ASCENSION_UNLOCK_LEVEL
              ? Array.from(new Set([...(prev.discoveredTownIds ?? ['town_londinium']), 'town_thingvellir']))
              : prev.discoveredTownIds,
          gauntletActiveRun: null,
          dungeonCarryover: null,
          grind: {
            ...(prev.grind ?? ({} as HeroBuildState['grind'])),
            damageDealtTotal: (prev.grind?.damageDealtTotal ?? 0) + beelzebubReckoning.damageDealt,
            goldEarnedTotal:
              (prev.grind?.goldEarnedTotal ?? 0) + beelzebubReckoning.goldGained + salvageRes.salvagedGold,
          },
        };
        const autoEquipRes =
          prev.autoEquip && salvageRes.keptItems.length > 0
            ? applyAutoEquipForHero(baseDraft, salvageRes.keptItems, nextInventory)
            : null;
        const draft: HeroBuildState = autoEquipRes
          ? {
              ...baseDraft,
              equippedSlots: autoEquipRes.nextEquippedSlots,
              classEquipmentLoadouts: autoEquipRes.nextClassEquipmentLoadouts,
            }
          : baseDraft;
        const totals = computeHeroTotalStats(draft, updatedForgeSnap);
        return {
          ...draft,
          maxHp: totals.maxHp,
          hp: totals.maxHp,
          resource: totals.maxResource,
          overworldAfflictions: [],
          bloodMageSelfBleed: null,
        };
      });

      const dropNames = reckoningSalvagePreview.keptItems
        .map((d) => {
          const t = resolveLootInstanceTemplate(d);
          return t ? `[${d.rarity ?? t.rarity}] ${t.name}` : null;
        })
        .filter(Boolean)
        .join(', ');
      const sealNote = beelzebubReckoning.sealJustBroken ? ' · REALM SEAL SHATTERED!' : '';
      appendLiveFeed({
        category: 'combat',
        title: `${realmName} Reckoning · ${beelzebubReckoning.damageDealt.toLocaleString()} DMG`,
        detail: `Endured ${beelzebubReckoning.turnsSurvived} turns vs ${immName} (Peak Enrage ×${beelzebubReckoning.peakEnrage})${sealNote}. Claimed +${beelzebubReckoning.xpGained.toLocaleString()} XP, +${beelzebubReckoning.goldGained.toLocaleString()}g, +${beelzebubReckoning.soulsGained.toLocaleString()} Souls, +${beelzebubReckoning.reapedSoulsGained.toLocaleString()} Reaped Souls${dropNames ? `, Gear: ${dropNames}` : ''}.`,
        biomeLabel: BIOMES[immBiome]?.name,
      });
      setWorldMessage(
        `${realmName} Reckoning Claimed (${beelzebubReckoning.damageDealt.toLocaleString()} DMG vs ${immName}${sealNote})! +${beelzebubReckoning.xpGained.toLocaleString()} XP, +${beelzebubReckoning.goldGained.toLocaleString()}g, +${beelzebubReckoning.reapedSoulsGained.toLocaleString()} Reaped Souls${dropNames ? ` · Gear: ${dropNames}` : ''} — Restored at ${respawn.label}.`
      );
    }
    const curFloorSnap = activeGauntletFloorRef.current;
    const curGauntletRun = gauntletActiveRunRef.current;
    const curZoneSnap = activeZoneInstanceRef.current;
    const isPhysicalFloorDefeat = Boolean(
      !wasInPaleBastion &&
        !beelzebubReckoning &&
        curFloorSnap &&
        curGauntletRun &&
        curGauntletRun.active
    );

    const resetGauntletFloorRun: GauntletRunState | null =
      isPhysicalFloorDefeat && curGauntletRun
        ? {
            ...curGauntletRun,
            awaitingSanctuaryChoice: false,
            stairsUnlocked: false,
            defeatedFloorEntityIds: [],
            carryover: {
              hp: heroRef.current.maxHp,
              resource: getHeroMaxResource(heroRef.current, forgeEndgameRef.current),
              ward: 0,
              statuses: [],
              statMods: [],
            },
          }
        : null;

    if (!beelzebubReckoning) {
      setHero((prev) => ({
        ...prev,
        activeRaids: saveableRaidState
          ? {
              ...(prev.activeRaids ?? {}),
              [saveableRaidState.bossId]: saveableRaidState,
            }
          : prev.activeRaids,
        gauntletActiveRun: resetGauntletFloorRun,
        dungeonCarryover: null,
        hp: prev.maxHp,
        resource: getHeroMaxResource(prev, forgeEndgameRef.current),
        potions: Math.max(3, prev.potions),
        overworldAfflictions: [],
        bloodMageSelfBleed: null,
      }));
      if (saveableRaidState) {
        setEntities((prev) =>
          prev.map((e) =>
            e.isRaid && e.enemyId === saveableRaidState.bossId
              ? { ...e, raidState: saveableRaidState }
              : e
          )
        );
      }
    }

    // Clear all lingering monster aggro/chase AI before moving player & respawning mobs
    overworldMonsterAiMapRef.current.clear();

    let deathRespawnLabel = respawn.label;
    if (!wasInPaleBastion) {
      if (isPhysicalFloorDefeat && curFloorSnap && resetGauntletFloorRun) {
        const isAscendedNow = Boolean(getEffectiveAscensionId(heroRef.current));
        const regeneratedFloor = generateGauntletFloor({
          floor: curFloorSnap.floor,
          seed: curFloorSnap.seed,
          preferredBlueprintId: curFloorSnap.blueprintId,
          preferredOrientation: curFloorSnap.orientation,
          preferredModifierId: curFloorSnap.modifier.id as CelestialModifierId,
          recentBlueprintIds: resetGauntletFloorRun.recentBlueprintIds,
          isAscended: isAscendedNow,
        });
        const respawnedFloor: GeneratedGauntletFloor = {
          ...regeneratedFloor,
          entities: regeneratedFloor.entities.map((e) => ({ ...e, defeated: false })),
        };
        gauntletActiveRunRef.current = resetGauntletFloorRun;
        setGauntletActiveRun(resetGauntletFloorRun);
        activeGauntletFloorRef.current = respawnedFloor;
        setActiveGauntletFloor(respawnedFloor);
        const safeFloorSpawn = { ...respawnedFloor.spawnPos };
        gauntletFloorHeroPosRef.current = safeFloorSpawn;
        setGauntletFloorHeroPos(safeFloorSpawn);
        overworldHeroFloatRef.current = {
          x: safeFloorSpawn.x + 0.5,
          y: safeFloorSpawn.y + 0.5,
        };
        setCameraPan({ x: 0, y: 0 });
        setActiveTownId(null);
        deathRespawnLabel = `Spire Floor ${curFloorSnap.floor} Entrance`;
      } else if (curFloorSnap) {
        gauntletActiveRunRef.current = null;
        setGauntletActiveRun(null);
        exitPhysicalGauntletFloorToArchive(true);
        deathRespawnLabel = 'The Astral Archive Hub';
      } else if (curZoneSnap && activeMapIdRef.current !== 'ancient_greece') {
        const safeZoneSpawn = { ...curZoneSnap.spawnPos };
        const freshZone = generateThemedZone(curZoneSnap.def, {
          heroLevel: heroRef.current.level,
          heroTier: heroRef.current.tier,
          timeOfDay: timeOfDayRef.current,
          seedOverride: curZoneSnap.seed,
          summoningPads: snapshotHero.summoningPads,
          activeRaids: snapshotHero.activeRaids,
          campaignComplete: isCampaignCompleted(snapshotHero),
          isAscended: Boolean(getEffectiveAscensionId(snapshotHero)),
        });
        const refreshedZone: GeneratedThemedZone = reconcileZoneSummoningPad(
          {
            ...curZoneSnap,
            entities: freshZone.entities.map((e) => ({ ...e, defeated: false })),
            fogGrid: revealThemedZoneFog(curZoneSnap.fogGrid, safeZoneSpawn.x, safeZoneSpawn.y, 7),
          },
          snapshotHero.summoningPads,
          snapshotHero.activeRaids
        );
        activeZoneInstanceRef.current = refreshedZone;
        zoneSessionCacheRef.current.set(curZoneSnap.zoneId, refreshedZone);
        setActiveZoneInstance(refreshedZone);
        zoneHeroPosRef.current = safeZoneSpawn;
        setZoneHeroPos(safeZoneSpawn);
        overworldHeroFloatRef.current = {
          x: safeZoneSpawn.x + 0.5,
          y: safeZoneSpawn.y + 0.5,
        };
        setCameraPan({ x: 0, y: 0 });
        setActiveTownId(null);
        deathRespawnLabel = `${curZoneSnap.def.name} Entrance`;
      } else {
        prevPosRef.current = respawnPos;
        setHeroPos(respawnPos);
        overworldHeroFloatRef.current = {
          x: respawnPos.x + 0.5,
          y: respawnPos.y + 0.5,
        };
        setEntities((prev) =>
          prev.map((e) => (e.isRaid || e.isWorldEvent ? e : { ...e, defeated: false }))
        );
        setCameraPan({ x: 0, y: 0 });
        setActiveTownId(null);
      }
    }

    if (!beelzebubReckoning) {
      setWorldMessage(
        saveableRaidState
          ? `Defeated in Raid! Siege saved at ${saveableRaidState.currentHp.toLocaleString()} Boss HP; returned to ${deathRespawnLabel} with restored HP.`
          : `You have fallen! Returned to ${deathRespawnLabel} with restored HP and zone foes reset.`
      );
    }

    const defeatedCombat = activeCombatEntityRef.current;
    if (defeatedCombat) {
      setInBattleEntityIds((prev) => prev.filter((id) => id !== defeatedCombat.id));
      if (mpIsConnectedRef.current) {
        const myRole: CoopPlayerRole =
          mpModeRef.current === 'host'
            ? 'p1'
            : mpLocalRoleRef.current === 'p3'
              ? 'p3'
              : 'p2';
        mpSendRef.current({
          type: 'combat_lock',
          entityId: defeatedCombat.id,
          locked: false,
          byRole: myRole,
        });
        if (mpModeRef.current === 'host' && coopSessionRef.current) {
          mpSendRef.current({
            type: 'combat_end',
            payload: {
              battleId: coopSessionRef.current.battleId,
              outcome: 'defeat',
              entityId: defeatedCombat.id,
              enemyId: defeatedCombat.enemyId,
              enemyName: defeatedCombat.name,
              wasBoss: defeatedCombat.isBoss,
              xpShare: 0,
              goldShare: 0,
              soulsShare: 0,
              biomeId: defeatedCombat.biome,
              enemyTier: defeatedCombat.tier,
            },
          });
        }
      }
    }
    setCoopSession(null);
    setCustomCombatTemplate(undefined);
    if (!isPhysicalFloorDefeat) {
      gauntletActiveRunRef.current = null;
      setGauntletActiveRun(null);
    }
    setDungeonCarryover(null);
    setColosseumSession(null);
    colosseumSessionRef.current = null;
    const pulledDefeatIds = activeCombatReinforcementsRef.current.map((a) => a.entity.id);
    if (pulledDefeatIds.length > 0) {
      const pulledIds = new Set(pulledDefeatIds);
      setInBattleEntityIds((prev) => prev.filter((id) => !pulledIds.has(id)));
      setActiveCombatReinforcements([]);
    }
    applyPostCombatDeaggroCooldown(
      overworldMonsterAiMapRef.current,
      overworldHeroFloatRef.current.x,
      overworldHeroFloatRef.current.y,
      Date.now(),
      {
        engagedIds: defeatedCombat
          ? [defeatedCombat.id, ...pulledDefeatIds]
          : pulledDefeatIds,
        wasEscape: true,
      }
    );
    setPostCombatGraceUntilMs(Date.now() + 5000);
    setActiveBattleSnapshot(null);
    setActiveCombatEntity(null);
    setActiveTownInnModal(null);
    setActiveTownProvisionerModal(null);
    setActiveDungeonRun(null);
    setDungeonIntermissionMode(null);
    triggerFocusTransition({
      title: 'You Have Fallen',
      subtitle: `Returning to ${deathRespawnLabel}...`,
      tone: 'death',
      accentHex: '#E11D48',
    });
  };

  const handleCombatFlee = (
    remainingHp: number,
    remainingResource: number,
    raidState?: PersistentRaidState,
    carryoverSnapshot?: CombatCarryoverSnapshot
  ) => {
    const fledCombat = activeCombatEntityRef.current;
    if (fledCombat?.id.startsWith('bastion-training-')) {
      handleTrainingEnd('return');
      return;
    }
    const wasDungeon = Boolean(activeDungeonRunRef.current);
    const wasGauntlet = Boolean(activeCombatEntity?.id.startsWith('gauntlet-'));
    if (raidState) {
      setEntities((prev) =>
        prev.map((e) =>
          e.isRaid && e.enemyId === raidState.bossId ? { ...e, raidState } : e
        )
      );
      const curZoneForFlee = activeZoneInstanceRef.current;
      if (curZoneForFlee && curZoneForFlee.entities.some((e) => e.isRaid && e.enemyId === raidState.bossId)) {
        const updatedZoneForFlee: GeneratedThemedZone = {
          ...curZoneForFlee,
          entities: curZoneForFlee.entities.map((e) =>
            e.isRaid && e.enemyId === raidState.bossId ? { ...e, raidState } : e
          ),
        };
        activeZoneInstanceRef.current = updatedZoneForFlee;
        zoneSessionCacheRef.current.set(curZoneForFlee.zoneId, updatedZoneForFlee);
        setActiveZoneInstance(updatedZoneForFlee);
      }
    }
    if (fledCombat) {
      const pulledIds = new Set(activeCombatReinforcementsRef.current.map((a) => a.entity.id));
      setInBattleEntityIds((prev) => prev.filter((id) => id !== fledCombat.id && !pulledIds.has(id)));
      if (pulledIds.size > 0) setActiveCombatReinforcements([]);
      if (mpIsConnectedRef.current) {
        const myRole: CoopPlayerRole =
          mpModeRef.current === 'host'
            ? 'p1'
            : mpLocalRoleRef.current === 'p3'
              ? 'p3'
              : 'p2';
        mpSendRef.current({
          type: 'combat_lock',
          entityId: fledCombat.id,
          locked: false,
          byRole: myRole,
        });
        const activeCoop = coopSessionRef.current;
        if (activeCoop) {
          const hasPartner =
            Boolean(activeCoop.partnerHero && !activeCoop.partnerDisconnected) ||
            Boolean(activeCoop.partner2Hero && !activeCoop.partner2Disconnected);
          if (hasPartner) {
            mpSendRef.current({
              type: 'combat_player_left',
              battleId: activeCoop.battleId,
              leaverRole: myRole,
              leaverPeerId: mpLocalPeerIdRef.current,
              reason: 'fled',
            });
          } else if (mpModeRef.current === 'host') {
            mpSendRef.current({
              type: 'combat_end',
              payload: {
                battleId: activeCoop.battleId,
                outcome: 'flee',
                entityId: fledCombat.id,
                enemyId: fledCombat.enemyId,
                enemyName: fledCombat.name,
                wasBoss: fledCombat.isBoss,
                xpShare: 0,
                goldShare: 0,
                soulsShare: 0,
                biomeId: fledCombat.biome,
                enemyTier: fledCombat.tier,
              },
            });
          }
        }
      }
    }
    setCoopSession(null);
    setHero((prev) => {
      const fleeDmgPct = 0.05 + Math.random() * 0.10; // 5% to 15% max HP damage
      const dmg = Math.round(prev.maxHp * fleeDmgPct);
      const newHp = Math.max(1, remainingHp - dmg);
      const maxResource = getHeroMaxResource(prev, forgeEndgameRef.current);
      const hasLedgerEquipped =
        prev.archetype === 'blood_mage' &&
        hasMythicUniqueEquipped(prev, 'the_phlebotomists_ledger');
      return {
        ...prev,
        activeRaids: raidState
          ? {
              ...(prev.activeRaids ?? {}),
              [raidState.bossId]: raidState,
            }
          : prev.activeRaids,
        gauntletActiveRun: wasGauntlet ? null : prev.gauntletActiveRun,
        dungeonCarryover: wasDungeon ? null : prev.dungeonCarryover,
        hp: newHp,
        resource: Math.max(0, Math.min(maxResource, remainingResource)),
        bloodMageSelfBleed: hasLedgerEquipped
          ? carryoverSnapshot?.bloodMageSelfBleed ?? prev.bloodMageSelfBleed ?? null
          : null,
      };
    });
    setCustomCombatTemplate(undefined);
    if (wasGauntlet) {
      gauntletActiveRunRef.current = null;
      setGauntletActiveRun(null);
      if (activeGauntletFloorRef.current) {
        exitPhysicalGauntletFloorToArchive(true);
      }
    }
    if (wasDungeon) setDungeonCarryover(null);
    if (fledCombat?.id.startsWith('colosseum-')) {
      setColosseumSession(null);
      colosseumSessionRef.current = null;
    }
    applyPostCombatDeaggroCooldown(
      overworldMonsterAiMapRef.current,
      overworldHeroFloatRef.current.x,
      overworldHeroFloatRef.current.y,
      Date.now(),
      {
        engagedIds: fledCombat
          ? [fledCombat.id, ...activeCombatReinforcementsRef.current.map((a) => a.entity.id)]
          : [],
        wasEscape: true,
      }
    );
    setPostCombatGraceUntilMs(Date.now() + 5000);
    setActiveBattleSnapshot(null);
    setActiveCombatEntity(null);
    setActiveDungeonRun(null);
    setDungeonIntermissionMode(null);
    setWorldMessage(
      raidState
        ? `Withdrew from Raid! Boss remains at ${raidState.currentHp.toLocaleString()} HP on the map and in your Item Bag Raid Chamber.`
        : wasDungeon
        ? 'Retreated from the Dungeon gauntlet. All spoils from previously cleared waves remain safely banked.'
        : wasGauntlet
        ? 'Withdrew from the Shattered Gauntlet. Climb ended.'
        : 'Retreated safely from combat, but suffered escape injuries (up to 15% max HP damage)!'
    );
  };

  const handleOpenDungeonAt = useCallback(
    (x: number, y: number, biome: BiomeId, tile: TileType, explicitDungeonId?: string) => {
      const dungeon = findDungeonAt(x, y, biome, tile, explicitDungeonId);
      if (!dungeon) return;
      setDungeonPrompt({ dungeon, x, y, tile });
    },
    []
  );

  const handleBeginNewGamePlus = useCallback(() => {
    const nextCycle = (heroRef.current.newGamePlusCycle ?? 0) + 1;
    soundFx.playImmortalSealBreak();
    setHero((prev) => ({
      ...prev,
      newGamePlusCycle: (prev.newGamePlusCycle ?? 0) + 1,
      unlockedAct: 1,
      unlockedSubZoneIds: [DEFAULT_STARTING_ZONE_ID],
      discoveredZoneIds: [DEFAULT_STARTING_ZONE_ID],
      discoveredTownIds: ['town_londinium'],
      completedDungeonIds: [],
      acquiredProgressionKeys: [],
      hiberniaTravelUnlocked: false,
      soulReliquary: {
        harvestedSouls: [],
        beelzebubSoulReaped: false,
      },
      paleRidersHarvestQuest: {
        active: false,
        deathManifestedAtUluru: false,
        hellUnsealed: false,
        empoweredForBeelzebub: false,
        beelzebubSlain: false,
      },
      icelandThingvellirUnlocked:
        Boolean(prev.icelandThingvellirUnlocked) || prev.level >= ASCENSION_UNLOCK_LEVEL,
      seenStorySceneIds: ['act_1_awakening'],
    }));
    zoneSessionCacheRef.current.clear();
    setActiveTownId(null);
    setActiveOuterRealmSanctuaryId(null);
    setPaleHarvestModalMode(null);
    setShowSoulReliquaryModal(false);
    enterThemedZone(DEFAULT_STARTING_ZONE_ID, { forceFresh: true });
    setActiveStorySceneId('act_1_awakening');
    appendLiveFeed({
      category: 'loot',
      title: `New Game+ Cycle ${nextCycle} Begun!`,
      detail: 'All 16 Acts and The Pale Lantern reset while preserving your level, gear, Ascension Class, and Zodiac Constellation Tree.',
    });
    setWorldMessage(
      `New Game+ Cycle ${nextCycle}: Awakened once more in Act 1 Albion (Londinium) with all Ascension & Zodiac mastery intact!`
    );
  }, []);

  const handleStartDungeon = () => {
    if (!dungeonPrompt) return;
    const { dungeon, x, y, tile } = dungeonPrompt;
    const current = heroRef.current;
    const initialRun: ActiveDungeonRunState = {
      dungeonId: dungeon.id,
      dungeonName: dungeon.name,
      themeKind: dungeon.themeKind,
      biome: dungeon.biome,
      tileX: x,
      tileY: y,
      terrainTile: tile,
      startHeroTier: current.tier,
      startHeroLevel: current.level,
      currentWave: 1,
      totalWaves: DUNGEON_TOTAL_WAVES,
      wavesCleared: 0,
      totalXpEarned: 0,
      totalGoldEarned: 0,
      totalSoulsEarned: 0,
      totalDamageDealt: 0,
      totalSynergies: 0,
      earnedLoot: [],
    };
    setDungeonCarryover({
      hp: current.hp,
      resource: current.resource ?? getHeroMaxResource(current, forgeEndgameRef.current),
      ward: 0,
      statuses: [],
      statMods: [],
    });
    setDungeonPrompt(null);
    setDungeonIntermissionMode(null);
    setActiveDungeonRun(initialRun);
    const isAscended = Boolean(getEffectiveAscensionId(current));
    const wave1Entity = buildDungeonWaveEntity(
      dungeon,
      1,
      current.tier,
      current.level,
      x,
      y,
      tile,
      isAscended
    );
    soundFx.playEncounter();
    initiateCombat(wave1Entity, { closeModals: true });
  };

  const handleRetreatDungeon = () => {
    const run = activeDungeonRunRef.current;
    setDungeonIntermissionMode(null);
    setActiveDungeonRun(null);
    setDungeonCarryover(null);
    setHero((prev) => ({
      ...prev,
      dungeonCarryover: null,
    }));
    if (run) {
      setWorldMessage(
        run.wavesCleared >= DUNGEON_TOTAL_WAVES
          ? `${run.dungeonName} conquered! Banked +${run.totalXpEarned.toLocaleString()} XP, +${run.totalGoldEarned.toLocaleString()}g, and ${run.earnedLoot.length} gear pieces.`
          : `Exited ${run.dungeonName} after Wave ${run.wavesCleared}/${DUNGEON_TOTAL_WAVES} with all earned spoils banked.`
      );
    }
  };

  const handleChallengeBoss = (bossId: string) => {
    if (isImmortalEnemyId(bossId)) {
      launchImmortalTrial(bossId);
      return;
    }
    const bossTpl = ENEMY_BESTIARY[bossId];
    if (!bossTpl) return;
    const node = [...WORLD_NODES, ...GREECE_NODES].find((n) => n.enemyId === bossId);
    const existing = entities.find((e) => e.enemyId === bossId) ?? {
      id: `direct-${bossId}`,
      enemyId: bossId,
      sprite: bossId as SpriteKey,
      name: bossTpl.name,
      x: node?.x ?? 29,
      y: node?.y ?? 15,
      biome: bossTpl.biome,
      tier: bossTpl.tier,
      level: bossTpl.level,
      isBoss: true,
      defeated: false,
    };
    soundFx.playEncounter();
    initiateCombat({ ...existing, defeated: false }, { closeModals: true });
  };

  const handleToggleTrackQuest = (questId: string) => {
    soundFx.playUiConfirm();
    const snap = heroRef.current;
    const nextTracked = snap.trackedQuestId === questId ? null : questId;
    const nextHero: HeroBuildState = {
      ...snap,
      trackedQuestId: nextTracked,
    };
    heroRef.current = nextHero;
    setHero(nextHero);
    persistGameState('inventory_change', nextHero);
  };

  const handleOpenTrackedQuest = (snapshot: TrackedQuestHudSnapshot) => {
    soundFx.playUiConfirm();
    if (snapshot.kind === 'zone') {
      setActiveZoneQuestId(snapshot.questId);
    } else if (snapshot.kind === 'van_helsing') {
      setShowVanHelsingModal(true);
    } else if (snapshot.questId === STARTING_FORGE_MASTER_QUEST_ID) {
      setBuildGuideModal({ open: true, tab: 'forge_helper' });
    } else if (snapshot.questId === 'quest_t0_onboarding') {
      setShowTaweretModal(true);
    } else {
      setShowHorsemanModal(true);
    }
  };

  const handleAcceptVanHelsingQuest = () => {
    const snap = heroRef.current;
    soundFx.playObelisk();
    const nextHero: HeroBuildState = {
      ...snap,
      vanHelsingQuest: {
        accepted: true,
        vampiresSlain: snap.vanHelsingQuest?.vampiresSlain ?? 0,
        completed: Boolean(snap.vanHelsingQuest?.completed),
      },
    };
    heroRef.current = nextHero;
    setHero(nextHero);
    persistGameState('inventory_change', nextHero);
    appendLiveFeed({
      category: 'overworld',
      title: 'The Crimson Covenant Accepted',
      detail: 'Abraham Van Helsing tasked you with purging 10 Vampires in Eastern Europe & Russia for a Soul & Gold bounty.',
      biomeLabel: BIOMES.eastern_europe.name,
    });
    setWorldMessage(
      'Quest Accepted: The Crimson Covenant! Slay 10 Vampires in Eastern Europe & Russia and return to Van Helsing.'
    );
  };

  const handleCompleteVanHelsingQuest = (_switchToRevenant: boolean) => {
    void _switchToRevenant;
    const snap = heroRef.current;
    const quest = snap.vanHelsingQuest ?? { accepted: false, vampiresSlain: 0, completed: false };
    if (
      quest.completed ||
      !quest.accepted ||
      quest.vampiresSlain < VAN_HELSING_QUEST_REQUIREMENT
    ) {
      return;
    }
    soundFx.playVictory();
    setBloodMageAccountUnlocked(CRIMSON_MOON_DLC_ENABLED);
    setBloodMageUnlocked(CRIMSON_MOON_DLC_ENABLED);

    const xpRes = applyXpGain(snap.level, snap.xp, VAN_HELSING_REWARD_XP);
    const unlocked = syncUnlockedMilestonesForLevel(
      snap.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES,
      xpRes.newLevel
    );
    const nextTier = Math.max(
      snap.tier,
      computeActiveHeroTier(xpRes.newLevel, snap.archetype, unlocked)
    );
    const vhAutoSkin = getAutoTransformationSkinForLevel(
      snap.archetype,
      snap.level ?? 1,
      xpRes.newLevel
    );
    if (vhAutoSkin) {
      SpriteManager.invalidateHeroSpriteCache();
    }
    const draftBase: HeroBuildState = {
      ...snap,
      level: xpRes.newLevel,
      tier: nextTier,
      xp: xpRes.newXp,
      ...(vhAutoSkin
        ? {
            equippedSpriteSkin: vhAutoSkin,
            classSpriteSkins: {
              ...(snap.classSpriteSkins ?? {}),
              [snap.archetype]: vhAutoSkin,
            },
          }
        : {}),
      souls: (snap.souls ?? 0) + VAN_HELSING_REWARD_SOULS,
      gold: snap.gold + VAN_HELSING_REWARD_GOLD,
      bossRunes: (snap.bossRunes ?? 0) + VAN_HELSING_REWARD_BOSS_RUNES,
      potions: (snap.potions ?? 0) + VAN_HELSING_REWARD_POTIONS,
      cleansingPotions: (snap.cleansingPotions ?? 0) + VAN_HELSING_REWARD_POTIONS,
      unlockedSubClasses: unlocked,
      trackedQuestId:
        snap.trackedQuestId === VAN_HELSING_BLOOD_MAGE_QUEST.id ? null : snap.trackedQuestId,
      vanHelsingQuest: {
        accepted: true,
        vampiresSlain: Math.max(VAN_HELSING_QUEST_REQUIREMENT, snap.vanHelsingQuest?.vampiresSlain ?? 0),
        completed: true,
      },
    };
    const totals = computeHeroTotalStats(draftBase, forgeEndgameRef.current);
    const nextHero: HeroBuildState = {
      ...draftBase,
      maxHp: totals.maxHp,
      hp: xpRes.levelsGained > 0 ? totals.maxHp : Math.min(totals.maxHp, draftBase.hp),
    };
    heroRef.current = nextHero;
    setHero(nextHero);
    persistGameState('inventory_change', nextHero);

    setQuestCelebration({
      id: `vh-${Date.now()}`,
      headline: 'Crimson Covenant Completed!',
      questTitle: VAN_HELSING_BLOOD_MAGE_QUEST.title,
      giverName: 'Abraham Van Helsing',
      regionLabel: `Eastern Europe · ${VAN_HELSING_POS_LABEL}`,
      sprite: 'npc_van_helsing',
      isGrandFinale: true,
      xpGained: VAN_HELSING_REWARD_XP,
      goldGained: VAN_HELSING_REWARD_GOLD,
      soulsGained: VAN_HELSING_REWARD_SOULS,
      itemRewards: [
        'Eastern Europe Vampire-Bane Bounty',
        `${VAN_HELSING_REWARD_BOSS_RUNES}× Boss Rune`,
        `${VAN_HELSING_REWARD_POTIONS}× Health & Cleansing Elixirs`,
      ],
      leveledUpTo: xpRes.levelsGained > 0 ? xpRes.newLevel : undefined,
      nextStageHint: 'Dracul’s Eastern European covens are broken—spend your Souls and Boss Runes to empower your Lineage!',
    });

    appendLiveFeed({
      category: 'overworld',
      title: 'Crimson Covenant Fulfilled!',
      detail: `Van Helsing’s Eastern Europe Hunt is fulfilled. +${VAN_HELSING_REWARD_XP.toLocaleString()} XP, +${VAN_HELSING_REWARD_SOULS} Souls, +${VAN_HELSING_REWARD_GOLD.toLocaleString()}g, +${VAN_HELSING_REWARD_BOSS_RUNES} Boss Runes, and hunter elixirs awarded.`,
      biomeLabel: BIOMES.eastern_europe.name,
    });
    setShowVanHelsingModal(false);
    setWorldMessage(
      `The Crimson Covenant Complete! (+${VAN_HELSING_REWARD_XP.toLocaleString()} XP, +${VAN_HELSING_REWARD_SOULS} Souls, +${VAN_HELSING_REWARD_GOLD.toLocaleString()}g, +${VAN_HELSING_REWARD_BOSS_RUNES}× Boss Runes).`
    );
  };

  const handleAcceptZoneQuest = (questId: string) => {
    const def = ZONE_QUEST_NPCS_BY_ID[questId];
    if (!def) return;
    soundFx.playObelisk();
    const snap = heroRef.current;
    const nextHero: HeroBuildState = acceptZoneQuest(snap, questId);
    heroRef.current = nextHero;
    setHero(nextHero);
    persistGameState('inventory_change', nextHero);
    appendLiveFeed({
      category: 'overworld',
      title: `Quest Accepted: ${def.npcName}`,
      detail: `Stage 1/5 — ${def.stages[0]?.objectiveText ?? def.greeting}`,
      biomeLabel: BIOMES[def.biome]?.name,
    });
    setWorldMessage(
      `Accepted ${def.npcName}’s 5-Stage Quest! Stage 1: ${def.stages[0]?.objectiveText ?? ''}`
    );
  };

  const handleClaimZoneQuestStage = (questId: string) => {
    const def = ZONE_QUEST_NPCS_BY_ID[questId];
    if (!def) return;
    const prevSnap = heroRef.current;
    const res = claimReadyZoneQuestStage(prevSnap, questId);
    if (!res.claimedStage) return;
    soundFx.playVictory();

    const zqUnlockedSubs = syncUnlockedMilestonesForLevel(
      res.hero.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES,
      res.hero.level
    );
    const zqAutoSkin = getAutoTransformationSkinForLevel(
      prevSnap.archetype,
      prevSnap.level ?? 1,
      res.hero.level
    );
    if (zqAutoSkin) {
      SpriteManager.invalidateHeroSpriteCache();
    }
    const zqTier = Math.max(
      res.hero.tier,
      computeActiveHeroTier(res.hero.level, res.hero.archetype, zqUnlockedSubs)
    );
    const zqDraftHero: HeroBuildState = {
      ...res.hero,
      tier: zqTier,
      unlockedSubClasses: zqUnlockedSubs,
      ...(zqAutoSkin
        ? {
            equippedSpriteSkin: zqAutoSkin,
            classSpriteSkins: {
              ...(res.hero.classSpriteSkins ?? {}),
              [res.hero.archetype]: zqAutoSkin,
            },
          }
        : {}),
    };
    const totals = computeHeroTotalStats(zqDraftHero, forgeEndgameRef.current);
    const nextHero: HeroBuildState = {
      ...zqDraftHero,
      maxHp: totals.maxHp,
      hp: res.leveledUpTo ? totals.maxHp : Math.min(totals.maxHp, zqDraftHero.hp),
    };
    heroRef.current = nextHero;
    setHero(nextHero);
    persistGameState('inventory_change', nextHero);

    const stage = res.claimedStage;
    const completedAll = stage.stageNumber >= 5;
    const nextStageDef = completedAll
      ? undefined
      : def.stages.find((s) => s.stageNumber === stage.stageNumber + 1);
    const itemLabels = stage.rewardItems.map((it) =>
      it.count && it.count > 1 ? `${it.count}× ${it.label}` : it.label
    );

    setQuestCelebration({
      id: `zq-${questId}-s${stage.stageNumber}-${Date.now()}`,
      headline: completedAll
        ? 'Regional Quest Complete!'
        : `Stage ${stage.stageNumber} of 5 Claimed!`,
      questTitle: `${def.npcName}: ${stage.title}`,
      giverName: def.npcName,
      regionLabel: BIOMES[def.biome]?.countryLabel ?? def.npcTitle,
      sprite: def.sprite,
      isGrandFinale: completedAll,
      xpGained: res.xpGained,
      goldGained: stage.rewardGold,
      soulsGained: stage.rewardSouls,
      itemRewards: itemLabels,
      leveledUpTo: res.leveledUpTo,
      nextStageHint: completedAll
        ? def.completionText
        : nextStageDef
          ? `Next Stage (${nextStageDef.stageNumber}/5): ${nextStageDef.objectiveText}`
          : undefined,
    });

    appendLiveFeed({
      category: 'loot',
      title: completedAll
        ? `Zone Quest Completed: ${def.npcName}!`
        : `${def.npcName} — Stage ${stage.stageNumber}/5 Claimed`,
      detail: `${stage.title} · ${stage.rewardLabel}${
        completedAll && stage.rewardSkinId ? ' · Wardrobe Skin Unlocked!' : ''
      }`,
      biomeLabel: BIOMES[def.biome]?.name,
    });
    setWorldMessage(
      completedAll
        ? `${def.npcName} Quest Completed! ${stage.rewardLabel}`
        : `Stage ${stage.stageNumber}/5 Claimed (${stage.rewardLabel})!`
    );
  };

  const handleClaimTrackedQuest = (snapshot: TrackedQuestHudSnapshot) => {
    if (snapshot.kind === 'zone') {
      handleClaimZoneQuestStage(snapshot.questId);
    } else if (snapshot.kind === 'van_helsing') {
      setShowVanHelsingModal(true);
    }
  };

  const handleUnlockSubClass = (subClassId: string, cost: number) => {
    const prev = heroRef.current;
    const currentSouls = prev.souls ?? 150;
    const unlocked = prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES;
    const effectiveCost = cost;
    if (currentSouls < effectiveCost || unlocked.includes(subClassId)) return;

    const unlockedFrag = getFragmentByMilestoneId(subClassId);
    const newlyBridged = getTier5BridgedUnlocksOnMilestone(subClassId, prev.level).filter(
      (b) => !unlocked.includes(b.milestoneId)
    );
    const bridgedIds = newlyBridged.map((b) => b.milestoneId);

    soundFx.playVictory();
    const prevVisualKey = SpriteManager.resolveVisualKey(prev);
    const newUnlocked = syncUnlockedMilestonesForLevel(
      Array.from(new Set([...unlocked, subClassId, ...bridgedIds])),
      prev.level
    );
    const newTier = computeActiveHeroTier(prev.level, prev.archetype, newUnlocked);
    const draft: HeroBuildState = {
      ...prev,
      souls: currentSouls - effectiveCost,
      unlockedSubClasses: newUnlocked,
      tier: Math.max(prev.tier, newTier),
    };
    const prevMaxRes = getHeroMaxResource(prev, forgeEndgameRef.current);
    const totals = computeHeroTotalStats(draft, forgeEndgameRef.current);
    const resDelta = Math.max(0, totals.maxResource - prevMaxRes);
    const nextHero: HeroBuildState = {
      ...draft,
      maxHp: totals.maxHp,
      hp: Math.min(totals.maxHp, prev.hp + Math.max(0, totals.maxHp - prev.maxHp)),
      resource: Math.max(
        0,
        Math.min(totals.maxResource, (prev.resource ?? prevMaxRes) + resDelta)
      ),
    };
    const nextVisualKey = SpriteManager.resolveVisualKey(nextHero);
    SpriteManager.invalidateHeroSpriteCache([prevVisualKey, nextVisualKey]);
    heroRef.current = nextHero;
    setHero(nextHero);
    persistGameState('inventory_change', nextHero);

    const bridgeNotice =
      newlyBridged.length > 0
        ? ` Tier 5 Bridging Convergence also unlocked: ${newlyBridged.map((b) => b.label).join(', ')}!`
        : '';
    if (unlockedFrag) {
      setWorldMessage(
        `Unlocked ${unlockedFrag.sourceClassTitle}! Permanently added Ancestral Fragment "${unlockedFrag.name}" (${ECHO_FLAVOR_CATEGORY_LABELS[unlockedFrag.flavorCategory]}) to your Spell Book.${bridgeNotice}`
      );
    } else if (bridgeNotice) {
      setWorldMessage(`Tier 5 Convergence Checkpoint reached!${bridgeNotice}`);
    }
  };

  const handleClaimBounty = (bountyId: string) => {
    setHero((prev) => {
      const bounties = prev.bounties ?? createInitialBounties();
      const target = bounties.find((b) => b.id === bountyId);
      if (!target || target.completed || target.currentCount < target.targetCount) return prev;
      soundFx.playVictory();
      const soulMultiplier = computeSoulMultiplier(prev);
      const gainedSouls = Math.round(target.rewardSouls * soulMultiplier);
      return {
        ...prev,
        souls: (prev.souls ?? 150) + gainedSouls,
        bounties: bounties.map((b) => (b.id === bountyId ? { ...b, completed: true } : b)),
      };
    });
  };

  const handleRefreshBounties = () => {
    setHero((prev) => ({
      ...prev,
      bounties: createInitialBounties(),
    }));
  };

  const handleStartNewGameFromTitle = (preferredSlot?: SaveSlotId) => {
    const firstEmpty = saveSlotSummaries.find((s) => s.isEmpty)?.slot;
    setPreferredNewGameSlot(preferredSlot ?? firstEmpty ?? activeSaveSlot);
    setScreenState('character_select');
  };

  const handleConfirmNewCharacter = (
    archetype: ArchetypeId,
    heroName: string,
    targetSlot: SaveSlotId
  ) => {
    const devModeActive = Boolean(
      devSessionRef.current && devSessionRef.current.expiresAt > Date.now()
    );
    const baseFreshHero = createInitialHero(archetype, heroName);
    const baseDefaultForge = createDefaultForgeEndgameSave();
    const unlockedBundle = devModeActive
      ? applyDeveloperFullUnlock(baseFreshHero, baseDefaultForge)
      : { hero: baseFreshHero, forgeEndgame: baseDefaultForge };
    const freshHero = unlockedBundle.hero;
    const initialForge = unlockedBundle.forgeEndgame;

    const freshMap: SavedMapState = {
      heroPos: { ...DEFAULT_SPAWN },
      fogGrid: devModeActive
        ? buildFullUnlockedFogGrid(MAP_WIDTH, MAP_HEIGHT)
        : createEmptyFog(MAP_WIDTH, MAP_HEIGHT),
      permanentRevealCenters: [],
    };
    const freshGreeceMap: SavedMapState = {
      heroPos: { ...GREECE_DEFAULT_SPAWN },
      fogGrid: devModeActive
        ? buildFullUnlockedFogGrid(GREECE_MAP_WIDTH, GREECE_MAP_HEIGHT)
        : createEmptyFog(GREECE_MAP_WIDTH, GREECE_MAP_HEIGHT),
      permanentRevealCenters: [],
    };
    const freshEntities = createInitialEntities(
      mapGrid,
      freshHero.tier,
      Math.random,
      freshHero.level,
      getTimeOfDay()
    );
    inactiveWorldMapRef.current = freshMap;
    inactiveWorldEntitiesRef.current = null;
    inactiveGreeceMapRef.current = freshGreeceMap;
    inactiveGreeceEntitiesRef.current = createInitialGreeceEntities(
      greeceMapGrid,
      freshHero.tier,
      Math.random,
      freshHero.level,
      getTimeOfDay()
    );

    setActiveMapId('world');
    setActiveSaveSlot(targetSlot);
    activeSaveSlotRef.current = targetSlot;
    setStoredActiveSlot(targetSlot);
    setMaritimeWarning(null);
    forgeEndgameRef.current = initialForge;
    setForgeEndgame(initialForge);
    saveForgeEndgameExtras(slotExtrasKey(targetSlot), initialForge);
    setShrineNodeCooldowns({});
    setGauntletActiveRun(null);
    setDungeonCarryover(null);
    saveGauntletAndWorldExtras(slotExtrasKey(targetSlot), {
      activeShrineBuffs: {},
      shrineNodeCooldowns: {},
      discoveredLoreObeliskIds: freshHero.discoveredLoreObeliskIds ?? [],
      unlockedMerchantSkins: freshHero.unlockedMerchantSkins ?? [],
      gauntletHighestFloor: freshHero.gauntletHighestFloor ?? 0,
      gauntletActiveRun: null,
      dungeonCarryover: null,
      updatedAt: Date.now(),
    });
    setWanderingMerchant(null);
    setCaravanAmbush(null);
    setActiveStygianRift(null);
    setColosseumSession(null);
    setActiveOuterRealmSanctuaryId(null);
    const nextRealmProg = devModeActive
      ? {
          attunedRealmIds: Object.keys(OUTER_REALM_MAP) as OuterRealmId[],
          brokenSealImmortalIds: [],
          bestDamageByImmortal: {},
        }
      : createEmptyOuterRealmProgress();
    setOuterRealmProgress(nextRealmProg);
    writeOuterRealmProgress(targetSlot, nextRealmProg);
    setCustomCombatTemplate(undefined);
    setHero(freshHero);
    heroRef.current = freshHero;
    prevPosRef.current = { ...DEFAULT_SPAWN };
    stepCounterRef.current = 0;
    setHeroPos({ ...DEFAULT_SPAWN });
    setHeroDir('down');
    setCameraPan({ x: 0, y: 0 });
    setCameraZoom(DEFAULT_OVERWORLD_ZOOM);
    defeatedWorldEventsRef.current.clear();
    announcedWorldEventIdsRef.current.clear();
    setFogGrid(freshMap.fogGrid);
    setPermanentRevealCenters([]);
    setEntities(freshEntities);
    setActiveTownId(null);
    setTownHeroPos({ ...TOWN_SPAWN_POS });
    setActiveTownInnModal(null);
    setActiveTownProvisionerModal(null);
    setActiveCombatEntity(null);
    setPlayerScreenOpen(false);
    setActivePortModal(null);
    setActiveShopBiome(null);
    setShowOptionsModal(false);
    setShowTaweretModal(false);
    setShowVanHelsingModal(false);
    setBuildGuideModal((prev) => ({ ...prev, open: false }));
    setActiveZoneQuestId(null);
    setIsQuestLogOpen(false);
    const freshHeroWithZone: HeroBuildState = {
      ...freshHero,
      discoveredZoneIds: devModeActive
        ? Object.keys(CAMPAIGN_ZONES_BY_ID)
        : [DEFAULT_STARTING_ZONE_ID],
    };
    setHero(freshHeroWithZone);
    heroRef.current = freshHeroWithZone;
    zoneSessionCacheRef.current.clear();
    const startZoneDef = CAMPAIGN_ZONES_BY_ID[DEFAULT_STARTING_ZONE_ID];
    const startZoneInst = generateThemedZone(startZoneDef, {
      heroLevel: freshHeroWithZone.level,
      heroTier: freshHeroWithZone.tier,
      timeOfDay: getTimeOfDay(),
      summoningPads: freshHeroWithZone.summoningPads,
      activeRaids: freshHeroWithZone.activeRaids,
      campaignComplete: isCampaignCompleted(freshHeroWithZone),
      isAscended: Boolean(getEffectiveAscensionId(freshHeroWithZone)),
    });
    zoneSessionCacheRef.current.set(startZoneDef.id, startZoneInst);
    activeZoneInstanceRef.current = startZoneInst;
    setActiveZoneInstance(startZoneInst);
    zoneHeroPosRef.current = { ...startZoneInst.spawnPos };
    setZoneHeroPos({ ...startZoneInst.spawnPos });
    overworldHeroFloatRef.current = {
      x: startZoneInst.spawnPos.x + 0.5,
      y: startZoneInst.spawnPos.y + 0.5,
    };
    overworldMonsterAiMapRef.current.clear();

    setWorldMessage(
      devModeActive
        ? `Developer Playtest Started: ${freshHeroWithZone.name} (Tier 10 · Lv.${freshHeroWithZone.level}) in ${startZoneDef.name} — all Campaign Waypoints, gear, classes & pets unlocked.`
        : `${freshHeroWithZone.name} enters ${startZoneDef.name} (${startZoneDef.actTitle}). Step south into Londinium Town Hub or explore north through the megalithic corridors!`
    );

    const createdRec = writeSaveSlotRecord(targetSlot, freshHeroWithZone, freshMap, mapGrid, {
      activeMapId: 'world',
      greeceMap: freshGreeceMap,
      activeZoneId: startZoneDef.id,
      zoneHeroPos: { ...startZoneInst.spawnPos },
      biomeIdOverride: startZoneDef.biomeId,
    });
    setSaveSlotSummaries(listSaveSlotSummaries());
    pushRecordToCloud(createdRec, true, freshHeroWithZone);
    sessionStartMsRef.current = Date.now();
    setScreenState('playing');
    if (!devModeActive) {
      setHero((prev) => ({
        ...prev,
        seenStorySceneIds: Array.from(new Set([...(prev.seenStorySceneIds ?? []), 'act_1_awakening'])),
      }));
      setActiveStorySceneId('act_1_awakening');
    }
  };

  const handleLoadSaveSlot = (slot: SaveSlotId) => {
    const record = readSaveSlotRecord(slot);
    if (!record) return;
    const slotKey = slotExtrasKey(slot);
    const loadedForge = loadForgeEndgameExtras(slotKey);
    const loadedGauntlet = loadGauntletAndWorldExtras(slotKey);
    const baseLoadedHero = sanitizeLoadedHero(record.hero);
    const mergedSkins = Array.from(
      new Set([
        ...(baseLoadedHero.unlockedMerchantSkins ?? []),
        ...(loadedGauntlet?.unlockedMerchantSkins ?? []),
        ...(loadedForge.unlockedEndgameSkins ?? []),
      ])
    ) as HeroSpriteSkinId[];
    const mergedHeroDraft: HeroBuildState = {
      ...baseLoadedHero,
      activeShrineBuffs:
        loadedGauntlet?.activeShrineBuffs ?? baseLoadedHero.activeShrineBuffs ?? {},
      discoveredLoreObeliskIds: Array.from(
        new Set([
          ...(baseLoadedHero.discoveredLoreObeliskIds ?? []),
          ...(loadedGauntlet?.discoveredLoreObeliskIds ?? []),
        ])
      ),
      unlockedMerchantSkins: mergedSkins,
      gauntletHighestFloor: Math.max(
        baseLoadedHero.gauntletHighestFloor ?? 0,
        loadedGauntlet?.gauntletHighestFloor ?? 0
      ),
      gauntletActiveRun:
        loadedGauntlet?.gauntletActiveRun ?? baseLoadedHero.gauntletActiveRun ?? null,
      dungeonCarryover:
        loadedGauntlet?.dungeonCarryover ?? baseLoadedHero.dungeonCarryover ?? null,
    };
    const loadedTotals = computeHeroTotalStats(mergedHeroDraft, loadedForge);
    const loadedHero: HeroBuildState = {
      ...mergedHeroDraft,
      maxHp: loadedTotals.maxHp,
      hp: Math.min(loadedTotals.maxHp, mergedHeroDraft.hp),
      resource:
        typeof mergedHeroDraft.resource === 'number'
          ? Math.max(0, Math.min(loadedTotals.maxResource, mergedHeroDraft.resource))
          : loadedTotals.maxResource,
    };
    forgeEndgameRef.current = loadedForge;
    setForgeEndgame(loadedForge);
    setShrineNodeCooldowns(loadedGauntlet?.shrineNodeCooldowns ?? {});
    setGauntletActiveRun(loadedHero.gauntletActiveRun ?? null);
    setDungeonCarryover(loadedHero.dungeonCarryover ?? null);
    setWanderingMerchant(null);
    setCaravanAmbush(null);
    setActiveStygianRift(null);
    setColosseumSession(null);
    setActiveOuterRealmSanctuaryId(null);
    setOuterRealmProgress(readOuterRealmProgress(slot));
    setCustomCombatTemplate(undefined);
    const targetActiveMap: ActiveWorldMapId =
      record.activeMapId === 'ancient_greece' ? 'ancient_greece' : 'world';
    const loadedWorldMap = sanitizeLoadedMapState(record.map, mapGrid);
    const loadedGreeceMap = migrateMapStateToCurrentDimensions(
      record.greeceMap,
      greeceMapGrid,
      GREECE_DEFAULT_SPAWN
    );

    const nowPhase = getTimeOfDay();
    const isLoadedAscended = Boolean(getEffectiveAscensionId(loadedHero));
    const isLoadedCampaignComplete = isCampaignCompleted(loadedHero);
    const restoredWorldBase = createInitialEntities(
      mapGrid,
      loadedHero.tier,
      Math.random,
      loadedHero.level,
      nowPhase,
      isLoadedAscended,
      isLoadedCampaignComplete
    ).map((ent) =>
      ent.isBoss && loadedHero.defeatedBossIds.includes(ent.enemyId)
        ? { ...ent, defeated: true }
        : ent
    );
    const savedWorldRaids = (loadedWorldMap.worldRaids ?? [])
      .filter(
        (r) =>
          (r.isRaid || r.isBossRuneSpawn) &&
          !r.defeated &&
          (!r.raidState || r.raidState.currentHp > 0)
      )
      .map((r) =>
        auditEntityAtCoordinate(
          r,
          mapGrid,
          loadedHero.tier,
          loadedWorldMap.heroPos,
          loadedHero.level,
          nowPhase,
          { isAscended: isLoadedAscended, campaignComplete: isLoadedCampaignComplete }
        )
      );
    const restoredWorldEntities = [...restoredWorldBase, ...savedWorldRaids];

    const restoredGreeceBase = createInitialGreeceEntities(
      greeceMapGrid,
      loadedHero.tier,
      Math.random,
      loadedHero.level,
      nowPhase,
      isLoadedAscended,
      isLoadedCampaignComplete
    ).map((ent) =>
      ent.isBoss && loadedHero.defeatedBossIds.includes(ent.enemyId)
        ? { ...ent, defeated: true }
        : ent
    );
    const savedGreeceRaids = (loadedGreeceMap.worldRaids ?? [])
      .filter(
        (r) =>
          (r.isRaid || r.isBossRuneSpawn) &&
          !r.defeated &&
          (!r.raidState || r.raidState.currentHp > 0)
      )
      .map((r) =>
        auditEntityAtCoordinate(
          r,
          greeceMapGrid,
          loadedHero.tier,
          loadedGreeceMap.heroPos,
          loadedHero.level,
          nowPhase,
          { isAscended: isLoadedAscended, campaignComplete: isLoadedCampaignComplete }
        )
      );
    const restoredGreeceEntities = [...restoredGreeceBase, ...savedGreeceRaids];

    inactiveWorldMapRef.current = loadedWorldMap;
    inactiveWorldEntitiesRef.current = restoredWorldEntities;
    inactiveGreeceMapRef.current = loadedGreeceMap;
    inactiveGreeceEntitiesRef.current = restoredGreeceEntities;

    const activeLoadedMap = targetActiveMap === 'ancient_greece' ? loadedGreeceMap : loadedWorldMap;
    const activeLoadedEntities =
      targetActiveMap === 'ancient_greece' ? restoredGreeceEntities : restoredWorldEntities;

    setActiveMapId(targetActiveMap);
    activeGauntletFloorRef.current = null;
    setActiveGauntletFloor(null);
    const restoredTownArea = getTownAreaById(record.activeTownId);
    let initialLoadedTownPos = { ...TOWN_SPAWN_POS };
    if (restoredTownArea) {
      const savedTownPos = record.townHeroPos;
      const validTownPos =
        savedTownPos &&
        restoredTownArea.mapGrid[savedTownPos.y]?.[savedTownPos.x]?.walkable
          ? { ...savedTownPos }
          : { ...TOWN_SPAWN_POS };
      initialLoadedTownPos = validTownPos;
      setActiveTownId(restoredTownArea.town.id);
      townHeroPosRef.current = validTownPos;
      setTownHeroPos(validTownPos);
    } else {
      setActiveTownId(null);
      townHeroPosRef.current = { ...TOWN_SPAWN_POS };
      setTownHeroPos({ ...TOWN_SPAWN_POS });
    }
    setActiveTownInnModal(null);
    setActiveTownProvisionerModal(null);
    setActiveSaveSlot(slot);
    activeSaveSlotRef.current = slot;
    setStoredActiveSlot(slot);
    scheduleCloudSettingsSync(loadedHero);
    setMaritimeWarning(null);
    setHero(loadedHero);
    heroRef.current = loadedHero;
    prevPosRef.current = { ...activeLoadedMap.heroPos };
    stepCounterRef.current = loadedHero.grind?.totalSteps ?? 0;
    setHeroPos({ ...activeLoadedMap.heroPos });
    setHeroDir('down');
    setCameraPan({ x: 0, y: 0 });
    setCameraZoom(DEFAULT_OVERWORLD_ZOOM);
    defeatedWorldEventsRef.current.clear();
    announcedWorldEventIdsRef.current.clear();
    setFogGrid(activeLoadedMap.fogGrid);
    setPermanentRevealCenters(activeLoadedMap.permanentRevealCenters);
    setEntities(activeLoadedEntities);
    setActiveCombatEntity(null);
    setDungeonPrompt(null);
    setActiveDungeonRun(null);
    setDungeonIntermissionMode(null);
    setPlayerScreenOpen(false);
    setActivePortModal(null);
    setActiveShopBiome(null);
    setShowOptionsModal(false);
    setShowTaweretModal(false);
    setShowVanHelsingModal(false);
    setActiveZoneQuestId(null);
    setBuildGuideModal((prev) => ({ ...prev, open: false }));
    setIsQuestLogOpen(false);
    zoneSessionCacheRef.current.clear();
    overworldMonsterAiMapRef.current.clear();
    const migratedZoneDef =
      (record.activeZoneId && CAMPAIGN_ZONES_BY_ID[record.activeZoneId]) ||
      (restoredTownArea ? getPrimaryZoneForTown(restoredTownArea.town.id) : null) ||
      getPrimaryZoneForBiome(record.biomeId);
    const restoredZoneInst = generateThemedZone(migratedZoneDef, {
      heroLevel: loadedHero.level,
      heroTier: loadedHero.tier,
      timeOfDay: nowPhase,
      summoningPads: loadedHero.summoningPads,
      activeRaids: loadedHero.activeRaids,
      campaignComplete: isLoadedCampaignComplete,
      isAscended: isLoadedAscended,
    });
    const validZonePos =
      record.zoneHeroPos &&
      restoredZoneInst.mapGrid[record.zoneHeroPos.y]?.[record.zoneHeroPos.x]?.walkable
        ? { ...record.zoneHeroPos }
        : { ...restoredZoneInst.spawnPos };
    const hydratedZoneInst: GeneratedThemedZone = {
      ...restoredZoneInst,
      fogGrid: revealThemedZoneFog(restoredZoneInst.fogGrid, validZonePos.x, validZonePos.y, 6),
    };
    zoneSessionCacheRef.current.set(migratedZoneDef.id, hydratedZoneInst);
    activeZoneInstanceRef.current = hydratedZoneInst;
    setActiveZoneInstance(hydratedZoneInst);
    zoneHeroPosRef.current = validZonePos;
    setZoneHeroPos(validZonePos);
    const activeFloatSeedPos = restoredTownArea ? initialLoadedTownPos : validZonePos;
    overworldHeroFloatRef.current = {
      x: activeFloatSeedPos.x + 0.5,
      y: activeFloatSeedPos.y + 0.5,
    };
    lastLocalFloatRef.current = {
      fx: activeFloatSeedPos.x + 0.5,
      fy: activeFloatSeedPos.y + 0.5,
      dir: 'down',
    };
    setHero((prev) => {
      const discovered = new Set([
        DEFAULT_STARTING_ZONE_ID,
        migratedZoneDef.id,
        ...(prev.discoveredZoneIds ?? []),
      ]);
      return { ...prev, discoveredZoneIds: Array.from(discovered) };
    });

    setWorldMessage(
      `Loaded Slot ${slot}: ${loadedHero.name} (Lv.${loadedHero.level} · Tier ${loadedHero.tier}) in ${
        restoredTownArea ? restoredTownArea.town.name : migratedZoneDef.name
      }.`
    );

    sessionStartMsRef.current = Date.now();
    setScreenState('playing');
    if (
      !loadedHero.seenStorySceneIds?.includes('act_1_awakening') &&
      (loadedHero.unlockedAct ?? 1) === 1 &&
      (loadedHero.soulReliquary?.harvestedSouls?.length ?? 0) === 0
    ) {
      setHero((prev) => ({
        ...prev,
        seenStorySceneIds: Array.from(new Set([...(prev.seenStorySceneIds ?? []), 'act_1_awakening'])),
      }));
      setActiveStorySceneId('act_1_awakening');
    }
  };

  const handleDeleteSaveSlot = (slot: SaveSlotId) => {
    deleteSaveSlot(slot);
    setSaveSlotSummaries(listSaveSlotSummaries());
    const user = cloudUserRef.current;
    if (user) {
      deleteCloudSlot(user, slot, buildCurrentCloudSettings())
        .then(() => {
          setCloudPrimarySummary((prev) => (prev?.slot === slot ? null : prev));
        })
        .catch(() => {
          setCloudError('Failed to remove cloud save slot.');
        });
    }
  };

  const handleExitToTitle = () => {
    persistGameState('exit_to_title');
    sessionStartMsRef.current = null;
    regionalMusic.stopAmbient();
    if (coopSessionRef.current && mpIsConnectedRef.current) {
      mpSendRef.current({
        type: 'combat_player_left',
        battleId: coopSessionRef.current.battleId,
        leaverRole: mpModeRef.current === 'host' ? 'p1' : 'p2',
        reason: 'fled',
      });
    }
    setCoopSession(null);
    setPendingCombatInvite(null);
    setShowOptionsModal(false);
    setPlayerScreenOpen(false);
    setActiveCombatEntity(null);
    setDungeonPrompt(null);
    setActiveDungeonRun(null);
    setDungeonIntermissionMode(null);
    activeLiveEventRef.current = null;
    setActiveLiveEvent(null);
    setActiveTownId(null);
    activeGauntletFloorRef.current = null;
    setActiveGauntletFloor(null);
    zoneSessionCacheRef.current.clear();
    activeZoneInstanceRef.current = null;
    setActiveZoneInstance(null);
    overworldHeroFloatRef.current = {
      x: DEFAULT_SPAWN.x + 0.5,
      y: DEFAULT_SPAWN.y + 0.5,
    };
    setShowZoneWaypointsModal(false);
    overworldMonsterAiMapRef.current.clear();
    setActiveTownInnModal(null);
    setActiveTownProvisionerModal(null);
    setActivePortModal(null);
    setActiveShopBiome(null);
    setShowTaweretModal(false);
    setShowVanHelsingModal(false);
    setBuildGuideModal((prev) => ({ ...prev, open: false }));
    setActiveZoneQuestId(null);
    setIsQuestLogOpen(false);
    setMaritimeWarning(null);
    setTitleSubView('menu');
    setScreenState('title');
  };

  const handleEnterWorldWithHost = () => {
    const existing = saveSlotSummaries.find((s) => !s.isEmpty);
    if (existing) {
      handleLoadSaveSlot(existing.slot);
      return;
    }
    setPreferredNewGameSlot(1);
    setScreenState('character_select');
  };

  const handleOpenOptionsModal = (initialTab: OptionsTab = 'graphics') => {
    const heroWithPlaytime = flushSessionPlaytime(heroRef.current);
    setOptionsPlaytimeSnapshot(heroWithPlaytime.playtimeSeconds ?? 0);
    if (heroWithPlaytime.playtimeSeconds !== heroRef.current.playtimeSeconds) {
      setHero((prev) => ({ ...prev, playtimeSeconds: heroWithPlaytime.playtimeSeconds }));
    }
    setOptionsInitialTab(initialTab);
    setShowOptionsModal(true);
  };

  const handleDevRevealAllMaps = useCallback(() => {
    const fullWorldFog = buildFullUnlockedFogGrid(MAP_WIDTH, MAP_HEIGHT);
    const fullGreeceFog = buildFullUnlockedFogGrid(GREECE_MAP_WIDTH, GREECE_MAP_HEIGHT);
    inactiveWorldMapRef.current = {
      ...inactiveWorldMapRef.current,
      fogGrid: fullWorldFog,
    };
    inactiveGreeceMapRef.current = {
      ...inactiveGreeceMapRef.current,
      fogGrid: fullGreeceFog,
    };
    setFogGrid(activeMapIdRef.current === 'ancient_greece' ? fullGreeceFog : fullWorldFog);
    setHero((prev) => ({
      ...prev,
      grind: {
        ...prev.grind,
        mapExploredPct: 100,
      },
    }));
  }, []);

  const verifyActiveDevSession = useCallback(async (overrideSession?: DevSessionState) => {
    const active = overrideSession ?? devSessionRef.current;
    if (!active || active.expiresAt <= Date.now()) {
      setDevSession(null);
      devSessionRef.current = null;
      return false;
    }
    const ok = await verifyDevSession(active.token);
    if (!ok) {
      setDevSession(null);
      devSessionRef.current = null;
      return false;
    }
    return true;
  }, []);

  const handleApplyDevUnlockEverything = useCallback(
    async (overrideSession?: DevSessionState) => {
      const ok = await verifyActiveDevSession(overrideSession);
      if (!ok) {
        setWorldMessage('Developer Mode session expired. Please sign in again.');
        return;
      }
      setBloodMageAccountUnlocked(CRIMSON_MOON_DLC_ENABLED);
      setBloodMageUnlocked(CRIMSON_MOON_DLC_ENABLED);
      const { hero: unlockedHero, forgeEndgame: unlockedForge } = applyDeveloperFullUnlock(
        heroRef.current,
        forgeEndgameRef.current
      );
      forgeEndgameRef.current = unlockedForge;
      setForgeEndgame(unlockedForge);
      saveForgeEndgameExtras(slotExtrasKey(activeSaveSlotRef.current), unlockedForge);
      heroRef.current = unlockedHero;
      setHero(unlockedHero);
      setOuterRealmProgress((prev) => ({
        ...prev,
        attunedRealmIds: Object.keys(OUTER_REALM_MAP) as OuterRealmId[],
      }));
      handleDevRevealAllMaps();
      saveGauntletAndWorldExtras(slotExtrasKey(activeSaveSlotRef.current), {
        activeShrineBuffs: unlockedHero.activeShrineBuffs ?? {},
        shrineNodeCooldowns: shrineNodeCooldownsRef.current,
        discoveredLoreObeliskIds: unlockedHero.discoveredLoreObeliskIds ?? [],
        unlockedMerchantSkins: unlockedHero.unlockedMerchantSkins ?? [],
        gauntletHighestFloor: unlockedHero.gauntletHighestFloor ?? 100,
        gauntletActiveRun: gauntletActiveRunRef.current,
        dungeonCarryover: dungeonCarryoverRef.current,
        updatedAt: Date.now(),
      });
      soundFx.playAscensionChord();
      setWorldMessage(
        'Developer Mode: All classes, Mythics & Ultra-Mythics, skills, pets, echoes, quests, Pale Bastion Lv.5 & maps unlocked!'
      );
    },
    [handleDevRevealAllMaps, slotExtrasKey, verifyActiveDevSession]
  );

  const handleDevAuthenticated = useCallback(
    (session: DevSessionState) => {
      setDevSession(session);
      devSessionRef.current = session;
      setBloodMageAccountUnlocked(CRIMSON_MOON_DLC_ENABLED);
      setBloodMageUnlocked(CRIMSON_MOON_DLC_ENABLED);
      if (screenState === 'playing') {
        void handleApplyDevUnlockEverything(session);
      }
    },
    [handleApplyDevUnlockEverything, screenState]
  );

  const handleDevSignedOut = useCallback(() => {
    setDevSession(null);
    devSessionRef.current = null;
    setBloodMageAccountUnlocked(CRIMSON_MOON_DLC_ENABLED);
    setBloodMageUnlocked(CRIMSON_MOON_DLC_ENABLED);
  }, []);

  const handleDevEquipBestGear = useCallback(async () => {
    if (!(await verifyActiveDevSession())) return;
    soundFx.playVictory();
    setHero((prev) => equipBestClassMythicGear(prev, forgeEndgameRef.current));
    setWorldMessage('Equipped best Ultra-Mythic / Mythic gear for active class.');
  }, [verifyActiveDevSession]);

  const handleDevHealHero = useCallback(async () => {
    if (!(await verifyActiveDevSession())) return;
    soundFx.playObelisk();
    setHero((prev) => {
      const totals = computeHeroTotalStats(prev, forgeEndgameRef.current);
      return {
        ...prev,
        maxHp: totals.maxHp,
        hp: totals.maxHp,
        resource: totals.maxResource,
        overworldAfflictions: [],
        bloodMageSelfBleed: null,
      };
    });
    setWorldMessage('Developer Heal: Full HP, Resource, and cleansed afflictions.');
  }, [verifyActiveDevSession]);

  const handleDevRespawnWorldEntities = useCallback(async () => {
    if (!(await verifyActiveDevSession())) return;
    const nowPhase = getTimeOfDay();
    const h = heroRef.current;
    const isAscended = Boolean(getEffectiveAscensionId(h));
    const campDone = isCampaignCompleted(h);
    const freshWorld = createInitialEntities(mapGrid, h.tier, Math.random, h.level, nowPhase, isAscended, campDone);
    const freshGreece = createInitialGreeceEntities(
      greeceMapGrid,
      h.tier,
      Math.random,
      h.level,
      nowPhase,
      isAscended,
      campDone
    );
    inactiveWorldEntitiesRef.current = freshWorld;
    inactiveGreeceEntitiesRef.current = freshGreece;
    setEntities(activeMapIdRef.current === 'ancient_greece' ? freshGreece : freshWorld);
    soundFx.playEncounter();
    setWorldMessage('Developer Mode: Respawned roaming enemies and bosses across the map.');
  }, [verifyActiveDevSession]);

  const handleDevSetAscension = useCallback(
    async (ascId: ClassAscensionId | null) => {
      if (!(await verifyActiveDevSession())) return;
      if (ascId === null) {
        soundFx.playObelisk();
        setHero((prev) => {
          const draft: HeroBuildState = {
            ...prev,
            ascensionId: null,
            classAscensions: {
              ...(prev.classAscensions ?? {}),
              [prev.archetype]: null,
            },
          };
          const totals = computeHeroTotalStats(draft, forgeEndgameRef.current);
          return {
            ...draft,
            maxHp: totals.maxHp,
            hp: Math.min(totals.maxHp, draft.hp),
            resource: totals.maxResource,
          };
        });
        return;
      }
      soundFx.playAscensionChord();
      setHero((prev) => applyAscensionToHeroState(prev, ascId));
      setEntities((prev) =>
        prev.map((ent) =>
          auditEntityAtCoordinate(
            ent,
            activeMapGrid,
            heroRef.current.tier,
            heroPosRef.current,
            heroRef.current.level,
            timeOfDayRef.current,
            { isAscended: true, campaignComplete: isCampaignCompleted(heroRef.current) }
          )
        )
      );
    },
    [activeMapGrid, verifyActiveDevSession]
  );

  const handleDevSetTierAndLevel = useCallback(
    async (tier: number, level: number) => {
      if (!(await verifyActiveDevSession())) return;
      soundFx.playObelisk();
      setHero((prev) => {
        const draft: HeroBuildState = {
          ...prev,
          tier: Math.max(1, Math.min(10, tier)),
          level: Math.max(1, Math.min(250, level)),
        };
        const totals = computeHeroTotalStats(draft, forgeEndgameRef.current);
        return {
          ...draft,
          maxHp: totals.maxHp,
          hp: totals.maxHp,
          resource: totals.maxResource,
        };
      });
    },
    [verifyActiveDevSession]
  );

  const handleDevWarpToTarget = useCallback(
    async (target: DevWarpTarget) => {
      if (!(await verifyActiveDevSession())) return;
      if (target.kind === 'town') {
        handleTeleportToTown(target.townId);
        return;
      }
      const nowPhase = getTimeOfDay();
      if (target.kind === 'pale_bastion') {
        handleEnterPaleBastionRealm({ bypassTierGate: true });
        return;
      }
      if (target.kind === 'astral_spire') {
        handleEnterAstralSpireRealm({ bypassTierGate: true });
        return;
      }
      if (target.kind === 'greece') {
        const dest = { ...GREECE_DEFAULT_SPAWN };
        if (activeMapIdRef.current !== 'ancient_greece') {
          inactiveWorldMapRef.current = {
            heroPos: { ...heroPosRef.current },
            fogGrid: fogGridRef.current,
            permanentRevealCenters: permanentRevealCentersRef.current,
            worldRaids: entitiesRef.current.filter(
              (e) => (e.isRaid || e.isBossRuneSpawn) && !e.defeated
            ),
          };
          inactiveWorldEntitiesRef.current = entitiesRef.current;
          const greeceEnts =
            inactiveGreeceEntitiesRef.current ??
            createInitialGreeceEntities(
              greeceMapGrid,
              heroRef.current.tier,
              Math.random,
              heroRef.current.level,
              nowPhase,
              Boolean(getEffectiveAscensionId(heroRef.current)),
              isCampaignCompleted(heroRef.current)
            );
          const rawGFog = inactiveGreeceMapRef.current.fogGrid;
          const gFog =
            rawGFog.length === GREECE_MAP_HEIGHT && rawGFog[0]?.length === GREECE_MAP_WIDTH
              ? rawGFog
              : createEmptyFog(GREECE_MAP_WIDTH, GREECE_MAP_HEIGHT);
          setActiveMapId('ancient_greece');
          setFogGrid(revealFogAtPos(gFog, dest.x, dest.y, 9));
          setPermanentRevealCenters(inactiveGreeceMapRef.current.permanentRevealCenters);
          setEntities(greeceEnts);
        }
        prevPosRef.current = dest;
        setHeroPos(dest);
        overworldHeroFloatRef.current = { x: dest.x + 0.5, y: dest.y + 0.5 };
      } else {
        const dest =
          target.kind === 'tartarus'
            ? { x: GATES_OF_TARTARUS_COORDS.x, y: GATES_OF_TARTARUS_COORDS.y }
            : (() => {
                const port = getBiomePort(target.biomeId);
                return { x: port.x, y: port.y };
              })();
        if (activeMapIdRef.current !== 'world') {
          inactiveGreeceMapRef.current = {
            heroPos: { ...heroPosRef.current },
            fogGrid: fogGridRef.current,
            permanentRevealCenters: permanentRevealCentersRef.current,
            worldRaids: entitiesRef.current.filter(
              (e) => (e.isRaid || e.isBossRuneSpawn) && !e.defeated
            ),
          };
          inactiveGreeceEntitiesRef.current = entitiesRef.current;
          const worldEnts =
            inactiveWorldEntitiesRef.current ??
            createInitialEntities(
              mapGrid,
              heroRef.current.tier,
              Math.random,
              heroRef.current.level,
              nowPhase,
              Boolean(getEffectiveAscensionId(heroRef.current)),
              isCampaignCompleted(heroRef.current)
            );
          const rawWFog = inactiveWorldMapRef.current.fogGrid;
          const wFog =
            rawWFog.length === MAP_HEIGHT && rawWFog[0]?.length === MAP_WIDTH
              ? rawWFog
              : createEmptyFog(MAP_WIDTH, MAP_HEIGHT);
          setActiveMapId('world');
          setFogGrid(revealFogAtPos(wFog, dest.x, dest.y, 9));
          setPermanentRevealCenters(inactiveWorldMapRef.current.permanentRevealCenters);
          setEntities(worldEnts);
        }
        prevPosRef.current = dest;
        setHeroPos(dest);
        overworldHeroFloatRef.current = { x: dest.x + 0.5, y: dest.y + 0.5 };
        if (target.kind === 'biome') {
          activeGauntletFloorRef.current = null;
          setActiveGauntletFloor(null);
          const targetZone = getPrimaryZoneForBiome(target.biomeId);
          enterThemedZone(targetZone.id, { silent: true });
          soundFx.playObelisk();
          return;
        }
      }
      activeGauntletFloorRef.current = null;
      setActiveGauntletFloor(null);
      setActiveTownId(null);
      setActiveTownInnModal(null);
      setActiveTownProvisionerModal(null);
      setActiveCombatEntity(null);
      setActivePortModal(null);
      setActiveShopBiome(null);
      setCameraPan({ x: 0, y: 0 });
      soundFx.playObelisk();
    },
    [handleEnterAstralSpireRealm, handleEnterPaleBastionRealm, verifyActiveDevSession]
  );

  const handleResetExpedition = () => {
    try {
      localStorage.removeItem(PRE_DEFEAT_SAVE_KEY);
    } catch {
      // Ignore storage access errors in restricted contexts
    }
    setMaritimeWarning(null);
    const freshHero = createInitialHero(heroRef.current.archetype, heroRef.current.name);
    const freshMap: SavedMapState = {
      heroPos: { ...DEFAULT_SPAWN },
      fogGrid: createEmptyFog(MAP_WIDTH, MAP_HEIGHT),
      permanentRevealCenters: [],
    };
    const freshGreeceMap: SavedMapState = {
      heroPos: { ...GREECE_DEFAULT_SPAWN },
      fogGrid: createEmptyFog(GREECE_MAP_WIDTH, GREECE_MAP_HEIGHT),
      permanentRevealCenters: [],
    };
    inactiveWorldMapRef.current = freshMap;
    inactiveWorldEntitiesRef.current = null;
    inactiveGreeceMapRef.current = freshGreeceMap;
    inactiveGreeceEntitiesRef.current = createInitialGreeceEntities(greeceMapGrid, 1);

    setActiveMapId('world');
    const resetForge = createDefaultForgeEndgameSave();
    forgeEndgameRef.current = resetForge;
    setForgeEndgame(resetForge);
    saveForgeEndgameExtras(slotExtrasKey(activeSaveSlot), resetForge);
    setShrineNodeCooldowns({});
    setGauntletActiveRun(null);
    setDungeonCarryover(null);
    saveGauntletAndWorldExtras(slotExtrasKey(activeSaveSlot), {
      activeShrineBuffs: {},
      shrineNodeCooldowns: {},
      discoveredLoreObeliskIds: [],
      unlockedMerchantSkins: [],
      gauntletHighestFloor: 0,
      gauntletActiveRun: null,
      dungeonCarryover: null,
      updatedAt: Date.now(),
    });
    setWanderingMerchant(null);
    setCaravanAmbush(null);
    setActiveStygianRift(null);
    setColosseumSession(null);
    setActiveOuterRealmSanctuaryId(null);
    const resetRealmProg = createEmptyOuterRealmProgress();
    setOuterRealmProgress(resetRealmProg);
    writeOuterRealmProgress(activeSaveSlot, resetRealmProg);
    setCustomCombatTemplate(undefined);
    setHero(freshHero);
    prevPosRef.current = { ...DEFAULT_SPAWN };
    stepCounterRef.current = 0;
    sessionStartMsRef.current = Date.now();
    setHeroPos({ ...DEFAULT_SPAWN });
    setCameraPan({ x: 0, y: 0 });
    setCameraZoom(DEFAULT_OVERWORLD_ZOOM);
    defeatedWorldEventsRef.current.clear();
    announcedWorldEventIdsRef.current.clear();
    setFogGrid(freshMap.fogGrid);
    setPermanentRevealCenters([]);
    setEntities(createInitialEntities(mapGrid, 1));
    setActiveTownId(null);
    townHeroPosRef.current = { ...TOWN_SPAWN_POS };
    setTownHeroPos({ ...TOWN_SPAWN_POS });
    activeGauntletFloorRef.current = null;
    setActiveGauntletFloor(null);
    setActiveTownInnModal(null);
    setActiveTownProvisionerModal(null);
    setActiveCombatEntity(null);
    setDungeonPrompt(null);
    setActiveDungeonRun(null);
    setDungeonIntermissionMode(null);
    setPlayerScreenOpen(false);
    setActivePortModal(null);
    setActiveShopBiome(null);
    setActiveZoneQuestId(null);
    setBuildGuideModal((prev) => ({ ...prev, open: false }));
    zoneSessionCacheRef.current.clear();
    overworldMonsterAiMapRef.current.clear();
    const startZoneDef = CAMPAIGN_ZONES_BY_ID[DEFAULT_STARTING_ZONE_ID];
    const startZoneInst = generateThemedZone(startZoneDef, {
      heroLevel: freshHero.level,
      heroTier: freshHero.tier,
      timeOfDay: getTimeOfDay(),
      summoningPads: freshHero.summoningPads,
      activeRaids: freshHero.activeRaids,
    });
    zoneSessionCacheRef.current.set(startZoneDef.id, startZoneInst);
    activeZoneInstanceRef.current = startZoneInst;
    setActiveZoneInstance(startZoneInst);
    zoneHeroPosRef.current = { ...startZoneInst.spawnPos };
    setZoneHeroPos({ ...startZoneInst.spawnPos });
    overworldHeroFloatRef.current = {
      x: startZoneInst.spawnPos.x + 0.5,
      y: startZoneInst.spawnPos.y + 0.5,
    };
    const resetRec = writeSaveSlotRecord(activeSaveSlot, freshHero, freshMap, mapGrid, {
      activeMapId: 'world',
      greeceMap: freshGreeceMap,
      activeZoneId: startZoneDef.id,
      zoneHeroPos: { ...startZoneInst.spawnPos },
      biomeIdOverride: startZoneDef.biomeId,
    });
    setSaveSlotSummaries(listSaveSlotSummaries());
    pushRecordToCloud(resetRec, true, freshHero);
    setWorldMessage(
      `Slot ${activeSaveSlot} reset. Begin anew in ${startZoneDef.name} (${startZoneDef.actTitle}).`
    );
  };

  const handleReturnToPlayer = useCallback(() => {
    setCameraPan({ x: 0, y: 0 });
    setCameraZoom(DEFAULT_OVERWORLD_ZOOM);
  }, []);

  const isPannedAway = Math.abs(cameraPan.x) > 4 || Math.abs(cameraPan.y) > 4;

  useEffect(() => {
    if (!activeShopBiome && !activePortModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === 'Escape') {
        setActiveShopBiome(null);
        setActivePortModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeShopBiome, activePortModal]);

  useEffect(() => {
    const onEncyclopediaShortcut = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (screenState !== 'playing') return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName ?? '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      const isF1 = e.key === 'F1';
      const isH = (e.key === 'h' || e.key === 'H') && !e.ctrlKey && !e.metaKey && !e.altKey;
      if (!isF1 && !isH) return;
      if (isF1) e.preventDefault();

      if (playerScreenOpen && playerMenuTab === 'encyclopaedia') {
        setPlayerScreenOpen(false);
        return;
      }

      if (activeCombatEntity) {
        handleOpenEncyclopaedia({
          tab: 'guide',
          articleId: 'damage_hierarchy_formulas',
          returnTo: { label: 'Return to Combat', closeToOverlay: true },
        });
      } else if (showPaleBastionModal) {
        handleOpenEncyclopaedia({
          tab: 'guide',
          articleId:
            paleBastionInitialTab === 'crafting'
              ? 'runic_affix_forge'
              : paleBastionInitialTab === 'pale_altar'
                ? 'endgame_ascensions'
                : 'pale_bastion_wings',
          returnTo: { label: 'Return to Bastion', closeToOverlay: true },
        });
      } else if (playerScreenOpen && playerMenuTab === 'astral_web') {
        handleOpenEncyclopaedia({
          tab: 'constellation',
          articleId: 'zodiac_astral_loom',
          returnTo: { label: 'Return to Zodiac Loom', playerTab: 'astral_web' },
        });
      } else {
        const returnableTabs = new Set([
          'status',
          'loadout',
          'equipment',
          'skills',
          'pets',
          'event_shop',
          'deck_builder',
          'combat',
          'encyclopaedia',
          'astral_web',
        ]);
        const canReturnToTab = playerScreenOpen && returnableTabs.has(playerMenuTab);
        handleOpenEncyclopaedia({
          tab: 'guide',
          returnTo: canReturnToTab
            ? {
                label: 'Return',
                playerTab: playerMenuTab as NonNullable<EncyclopaediaReturnContext['playerTab']>,
              }
            : { label: 'Return to World', closeToOverlay: true },
        });
      }
    };
    window.addEventListener('keydown', onEncyclopediaShortcut);
    return () => window.removeEventListener('keydown', onEncyclopediaShortcut);
  }, [
    activeCombatEntity,
    handleOpenEncyclopaedia,
    paleBastionInitialTab,
    playerMenuTab,
    playerScreenOpen,
    screenState,
    showPaleBastionModal,
  ]);

  const isOverworldModalOpen =
    playerScreenOpen ||
    Boolean(activeCombatEntity) ||
    Boolean(activePortModal) ||
    Boolean(activeShopBiome) ||
    Boolean(activeChestReward) ||
    showSeasonalHubModal ||
    Boolean(dungeonPrompt) ||
    Boolean(dungeonIntermissionMode) ||
    Boolean(activeShrineModal) ||
    Boolean(activeTownInnModal) ||
    Boolean(activeTownProvisionerModal) ||
    showTownWaystoneModal ||
    Boolean(activeSummoningPadZoneId) ||
    showZoneWaypointsModal ||
    showPeddlerModal ||
    showCaravanModal ||
    showGauntletModal ||
    showDeathsLedgerModal ||
    showPaleBastionModal ||
    showDeathsBastionModal ||
    showAquariusSpireModal ||
    showAetherReliquaryModal ||
    showTrainingDummyModal ||
    Boolean(activeColosseumArenaId) ||
    showStygianRiftModal ||
    Boolean(activeOuterRealmSanctuaryId) ||
    showLeaderboardsModal ||
    showSoulReliquaryModal ||
    showOrinModal ||
    showThingvellirRiftModal ||
    Boolean(paleHarvestModalMode) ||
    Boolean(activeStorySceneId) ||
    Boolean(pendingLeaderboardNamePrompt) ||
    showOptionsModal ||
    showTaweretModal ||
    showHorsemanModal ||
    showVanHelsingModal ||
    buildGuideModal.open ||
    Boolean(activeZoneQuestId) ||
    Boolean(activeDuelistId) ||
    Boolean(maritimeWarning) ||
    showDevModeModal ||
    logOverlayOpen;
  isOverworldModalOpenRef.current = isOverworldModalOpen;

  const activeMenuContextKey = `${screenState}:${playerScreenOpen ? playerMenuTab : 'closed'}:${isOverworldModalOpen}:${Boolean(activeCombatEntity)}:${showOptionsModal}:${showDevModeModal}`;

  useEffect(() => {
    dispatchInputFlush();
  }, [activeMenuContextKey]);

  useEffect(() => {
    const onMenuNavDefaultGuard = (e: KeyboardEvent) => {
      const isMenuOrModalActive =
        screenState !== 'playing' || isOverworldModalOpen || hasOpenDialogInDom();
      if (!isMenuOrModalActive) return;
      if (shouldPreventMenuDefaultKey(e)) {
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', onMenuNavDefaultGuard, { capture: true });
    return () => window.removeEventListener('keydown', onMenuNavDefaultGuard, { capture: true });
  }, [screenState, isOverworldModalOpen]);

  const devModeModalElement = (
    <DeveloperModeModal
      isOpen={showDevModeModal}
      isInGame={screenState === 'playing'}
      hero={screenState === 'playing' ? hero : undefined}
      devSession={devSession}
      onClose={() => setShowDevModeModal(false)}
      onAuthenticated={handleDevAuthenticated}
      onSignedOut={handleDevSignedOut}
      onUnlockEverything={() => {
        void handleApplyDevUnlockEverything();
      }}
      onEquipBestGear={() => {
        void handleDevEquipBestGear();
      }}
      onHealFull={() => {
        void handleDevHealHero();
      }}
      onRevealAllMaps={() => {
        handleDevRevealAllMaps();
      }}
      onRespawnEntities={() => {
        void handleDevRespawnWorldEntities();
      }}
      onSetClass={(archetype) => {
        handleChangeArchetype(archetype);
      }}
      onSetAscension={(ascId) => {
        void handleDevSetAscension(ascId);
      }}
      onSetTierAndLevel={(tier, level) => {
        void handleDevSetTierAndLevel(tier, level);
      }}
      onWarp={(target) => {
        void handleDevWarpToTarget(target);
      }}
      onOpenGauntlet={() => setShowGauntletModal(true)}
    />
  );

  const handleExportSoulKey = useCallback(() => {
    if (screenStateRef.current === 'playing') {
      persistGameState('manual');
    }
    return exportSoulKey();
  }, [persistGameState]);

  const handleImportSoulKey = useCallback(
    (rawKey: string): { ok: boolean; message: string } => {
      const res = importSoulKey(rawKey, mapGrid, greeceMapGrid, sanitizeLoadedHero);
      if (!res.ok) {
        return { ok: false, message: res.error ?? 'Invalid PANGAEA1 Soul-Key.' };
      }
      setSaveSlotSummaries(listSaveSlotSummaries());
      setActiveSaveSlot(res.activeSlot);
      setStoredActiveSlot(res.activeSlot);
      const restoredRec = readSaveSlotRecord(res.activeSlot);
      if (restoredRec && cloudUserRef.current) {
        pushRecordToCloud(restoredRec, true, restoredRec.hero);
      }
      if (screenStateRef.current === 'playing' && restoredRec) {
        setHero(sanitizeLoadedHero(restoredRec.hero));
      }
      return {
        ok: true,
        message: `Restored ${res.restoredSlots.length} save slot(s) from Soul-Key (Active Slot ${res.activeSlot}).`,
      };
    },
    [greeceMapGrid, mapGrid, pushRecordToCloud]
  );

  const optionsModalElement = (
    <OptionsModal
      isOpen={showOptionsModal}
      initialTab={optionsInitialTab}
      isInGame={screenState === 'playing'}
      hero={hero}
      muted={muted}
      showCollisionOverlay={showCollisionOverlay}
      activeSaveSlot={activeSaveSlot}
      playtimeSeconds={optionsPlaytimeSnapshot}
      onClose={() => setShowOptionsModal(false)}
      onToggleMute={toggleMute}
      onToggleCollision={toggleCollisionOverlay}
      onToggleAutoEquip={handleToggleAutoEquip}
      onSetSalvageThreshold={handleSetSalvageThreshold}
      onRenameHero={handleRenameHero}
      onUpdateHudScale={handleUpdateHudScale}
      onResetWorld={handleResetExpedition}
      onManualSave={() => persistGameState('manual')}
      onExitToTitle={handleExitToTitle}
      onSettingsChanged={() => scheduleCloudSettingsSync()}
      devModeActive={Boolean(devSession)}
      onOpenDevMode={() => setShowDevModeModal(true)}
      cloudUser={cloudUser}
      cloudAuthLoading={cloudAuthLoading}
      cloudSyncStatus={cloudSyncStatus}
      cloudError={cloudError}
      onSignInWithGoogle={handleSignInWithGoogle}
      onSignOutGoogle={handleSignOutGoogle}
      onExportSoulKey={handleExportSoulKey}
      onImportSoulKey={handleImportSoulKey}
      onOpenSeasonalHub={() => setShowSeasonalHubModal(true)}
      isNetworkConnected={mp.isConnected}
      isNetworkWaiting={mp.status === 'waiting' || mp.status === 'connecting'}
      networkPanel={
        <MultiplayerConnectionBar
          embedded
          mode={mp.mode}
          status={mp.status}
          statusDetail={mp.statusDetail}
          roomId={mp.roomId}
          errorMsg={mp.errorMsg}
          copied={mp.copied}
          partnerName={remotePresence?.name ?? null}
          partnerCoords={
            screenState === 'playing' && remotePresence
              ? { x: remotePresence.x, y: remotePresence.y, mapId: remotePresence.mapId }
              : null
          }
          partners={remotePresenceList}
          isOnTitleScreen={screenState !== 'playing'}
          onHostGame={mp.hostGame}
          onJoinGame={mp.joinGame}
          onRetryJoin={mp.retryJoin}
          onCopyRoomId={mp.copyRoomId}
          onPlaySolo={mp.playSolo}
          onEnterWorldWithHost={
            screenState !== 'playing'
              ? () => {
                  setShowOptionsModal(false);
                  handleEnterWorldWithHost();
                }
              : undefined
          }
          onWarpToPartner={
            screenState === 'playing' && remotePresenceList.length > 0
              ? (peerId) => {
                  setShowOptionsModal(false);
                  handleWarpToPartner(peerId);
                }
              : undefined
          }
        />
      }
    />
  );

  const handleClaimSeasonalQuest = (eventId: SeasonalEventId, questId: string) => {
    const def = SEASONAL_EVENT_BY_ID[eventId];
    const quest = def?.quests.find((q) => q.id === questId);
    if (!def || !quest) return;
    const curProg = getHeroSeasonalProgress(heroRef.current, eventId);
    if (!evaluateSeasonalQuestStatus(quest, curProg).ready) return;

    const prevLevelSnapshot = heroRef.current.level ?? 1;
    const prevArchetypeSnapshot = heroRef.current.archetype;
    const predictedXpRes = applyXpGain(prevLevelSnapshot, heroRef.current.xp, quest.rewardXp);
    const seasonalAutoSkin = getAutoTransformationSkinForLevel(
      prevArchetypeSnapshot,
      prevLevelSnapshot,
      predictedXpRes.newLevel
    );
    if (seasonalAutoSkin) {
      SpriteManager.invalidateHeroSpriteCache();
    }

    setHero((prev) => {
      const prog = getHeroSeasonalProgress(prev, eventId);
      if (!evaluateSeasonalQuestStatus(quest, prog).ready) return prev;
      const xpRes = applyXpGain(prev.level, prev.xp, quest.rewardXp);
      const nextUnlockedSubs = syncUnlockedMilestonesForLevel(
        prev.unlockedSubClasses ?? BASE_UNLOCKED_SUBCLASSES,
        xpRes.newLevel
      );
      const autoSkin = getAutoTransformationSkinForLevel(
        prev.archetype,
        prev.level ?? 1,
        xpRes.newLevel
      );
      const nextTier = Math.max(
        prev.tier,
        computeActiveHeroTier(xpRes.newLevel, prev.archetype, nextUnlockedSubs)
      );
      const nextDraft: HeroBuildState = {
        ...prev,
        level: xpRes.newLevel,
        tier: nextTier,
        xp: xpRes.newXp,
        unlockedSubClasses: nextUnlockedSubs,
        ...(autoSkin
          ? {
              equippedSpriteSkin: autoSkin,
              classSpriteSkins: {
                ...(prev.classSpriteSkins ?? {}),
                [prev.archetype]: autoSkin,
              },
            }
          : {}),
        gold: prev.gold + quest.rewardGold,
        eventCurrency: (prev.eventCurrency ?? 0) + quest.rewardAetherMarks,
        seasonalEventProgress: {
          ...(prev.seasonalEventProgress ?? {}),
          [eventId]: {
            ...prog,
            currency: prog.currency + quest.rewardCurrency,
            totalEarnedCurrency: (prog.totalEarnedCurrency ?? prog.currency) + quest.rewardCurrency,
            claimedQuestIds: quest.isDaily
              ? prog.claimedQuestIds
              : Array.from(new Set([...prog.claimedQuestIds, questId])),
            dailyClaimedQuestIds: quest.isDaily
              ? Array.from(new Set([...(prog.dailyClaimedQuestIds ?? []), questId]))
              : prog.dailyClaimedQuestIds,
          },
        },
      };
      const totals = computeHeroTotalStats(nextDraft, forgeEndgameRef.current);
      return {
        ...nextDraft,
        maxHp: totals.maxHp,
        hp: xpRes.levelsGained > 0 ? totals.maxHp : Math.min(totals.maxHp, prev.hp),
        resource: xpRes.levelsGained > 0 ? totals.maxResource : prev.resource,
      };
    });
    setWorldMessage(
      `${def.name}: Claimed "${quest.title}" (+${quest.rewardCurrency} ${def.currencyName}, +${quest.rewardGold}g, +${quest.rewardXp} XP, +${quest.rewardAetherMarks} ${WORLD_EVENT_CURRENCY_NAME})!`
    );
  };

  const handleToggleEquipTitle = (titleId: string | null) => {
    if (!titleId) {
      setHero((prev) => ({ ...prev, equippedTitle: null }));
      setWorldMessage('Unequipped active player title.');
      return;
    }
    const titleDef = PLAYER_TITLE_CATALOG[titleId];
    if (!titleDef) return;
    setHero((prev) => {
      const unlocked = prev.unlockedTitles ?? [];
      if (!unlocked.includes(titleId)) return prev;
      const nextTitle = prev.equippedTitle === titleId ? null : titleId;
      return {
        ...prev,
        equippedTitle: nextTitle,
      };
    });
    const willUnequip = heroRef.current.equippedTitle === titleId;
    setWorldMessage(
      willUnequip
        ? `Unequipped player title "${titleDef.label}".`
        : `Equipped player title: "${titleDef.label}"!`
    );
  };

  const handlePurchaseSeasonalReward = (eventId: SeasonalEventId, rewardId: string) => {
    const def = SEASONAL_EVENT_BY_ID[eventId];
    const reward = def?.rewards.find((r) => r.id === rewardId);
    if (!def || !reward) return;
    const curProg = getHeroSeasonalProgress(heroRef.current, eventId);
    if (curProg.currency < reward.costCurrency) {
      soundFx.playLockedLatch();
      setWorldMessage(
        `Need ${reward.costCurrency} ${def.currencyName} for ${reward.name} (have ${curProg.currency}).`
      );
      return;
    }

    if (reward.kind === 'weapon' && reward.templateId) {
      const tpl = EQUIPMENT_LOOT_POOL.find((t) => t.templateId === reward.templateId);
      if (!tpl) return;
      const newInstance: LootItemInstance = {
        instanceId: `seasonal-${eventId}-${tpl.templateId}-${Date.now()}`,
        templateId: tpl.templateId,
        rarity: tpl.rarity,
        rarityRollPct: rollRarityRollPct(tpl.rarity),
        dropBiome: currentBiome.id,
        dropZoneId:
          activeZoneInstanceRef.current?.zoneId ??
          getDefaultZoneIdForBiome(currentBiome.id, heroRef.current.tier),
        acquiredAtTurnOrTime: Date.now(),
      };
      setForgeEndgame((prevForge) => ({
        ...prevForge,
        itemRarityRollPcts: {
          ...prevForge.itemRarityRollPcts,
          [newInstance.instanceId]: newInstance.rarityRollPct ?? 100,
        },
        itemDropBiomes: {
          ...prevForge.itemDropBiomes,
          [newInstance.instanceId]: currentBiome.id,
        },
        updatedAt: Date.now(),
      }));
      setHero((prev) => {
        const prog = getHeroSeasonalProgress(prev, eventId);
        if (prog.currency < reward.costCurrency) return prev;
        return {
          ...prev,
          lootInventory: [newInstance, ...(prev.lootInventory ?? [])],
          seasonalEventProgress: {
            ...(prev.seasonalEventProgress ?? {}),
            [eventId]: {
              ...prog,
              currency: prog.currency - reward.costCurrency,
              claimedRewardIds: Array.from(new Set([...prog.claimedRewardIds, reward.id])),
            },
          },
        };
      });
      setWorldMessage(`Claimed Seasonal Weapon: ${tpl.name}! Equip it in your Equipment Vault.`);
      return;
    }

    if (reward.kind === 'pet' && reward.petId) {
      const petDef = getPetById(reward.petId);
      if (!petDef) return;
      setHero((prev) => {
        const prog = getHeroSeasonalProgress(prev, eventId);
        if (prog.currency < reward.costCurrency) return prev;
        const owned = prev.ownedPetIds ?? [];
        const nextOwned = owned.includes(petDef.id) ? owned : [...owned, petDef.id];
        return {
          ...prev,
          ownedPetIds: nextOwned,
          equippedPetId:
            canHeroUsePets(prev.archetype) && !prev.equippedPetId
              ? petDef.id
              : prev.equippedPetId,
          seasonalEventProgress: {
            ...(prev.seasonalEventProgress ?? {}),
            [eventId]: {
              ...prog,
              currency: prog.currency - reward.costCurrency,
              claimedRewardIds: Array.from(new Set([...prog.claimedRewardIds, reward.id])),
            },
          },
        };
      });
      setWorldMessage(`Claimed Seasonal Companion Pet: ${petDef.name}!`);
      return;
    }

    if (reward.kind === 'title' && reward.titleId) {
      const titleDef = PLAYER_TITLE_CATALOG[reward.titleId];
      if (!titleDef) return;
      setHero((prev) => {
        const prog = getHeroSeasonalProgress(prev, eventId);
        if (prog.currency < reward.costCurrency) return prev;
        const nextUnlocked = Array.from(new Set([...(prev.unlockedTitles ?? []), titleDef.id]));
        return {
          ...prev,
          unlockedTitles: nextUnlocked,
          equippedTitle: titleDef.id,
          seasonalEventProgress: {
            ...(prev.seasonalEventProgress ?? {}),
            [eventId]: {
              ...prog,
              currency: prog.currency - reward.costCurrency,
              claimedRewardIds: Array.from(new Set([...prog.claimedRewardIds, reward.id])),
            },
          },
        };
      });
      setWorldMessage(`Unlocked & Equipped Player Title: "${titleDef.label}"!`);
      return;
    }

    if (reward.kind === 'booster_pack') {
      const pool =
        reward.boosterCardPool && reward.boosterCardPool.length > 0
          ? reward.boosterCardPool
          : MIDWINTER_BOOSTER_CARD_POOL;
      const featuredIds = [
        'ymir_vane_glacial_regent',
        'pet_midwinter_frost_fox_pup',
        'trainer_solstice_lantern',
      ].filter((id) => pool.includes(id));
      const drawn: string[] = [];
      if (featuredIds.length > 0) {
        drawn.push(featuredIds[Math.floor(Math.random() * featuredIds.length)]);
      }
      while (drawn.length < 3 && pool.length > 0) {
        drawn.push(pool[Math.floor(Math.random() * pool.length)]);
      }
      setHero((prev) => {
        const prog = getHeroSeasonalProgress(prev, eventId);
        if (prog.currency < reward.costCurrency) return prev;
        const nextBonusCards: Record<string, number> = { ...(prev.unlockedBonusCards ?? {}) };
        for (const cardId of drawn) {
          nextBonusCards[cardId] = Math.min(99, (nextBonusCards[cardId] ?? 0) + 1);
        }
        return {
          ...prev,
          unlockedBonusCards: nextBonusCards,
          seasonalEventProgress: {
            ...(prev.seasonalEventProgress ?? {}),
            [eventId]: {
              ...prog,
              currency: prog.currency - reward.costCurrency,
            },
          },
        };
      });
      const drawnNames = drawn.map((id) => DUELIST_CARDS_BY_ID[id]?.name ?? id).join(', ');
      setWorldMessage(
        `Opened ${reward.name}! Added 3 permanent cards to your Chronicle Deck: ${drawnNames}.`
      );
      return;
    }

    // Repeatable Seasonal Provisions Coffer
    setHero((prev) => {
      const prog = getHeroSeasonalProgress(prev, eventId);
      if (prog.currency < reward.costCurrency) return prev;
      return {
        ...prev,
        potions: prev.potions + 3,
        manaPotions: (prev.manaPotions ?? 2) + 3,
        bossRunes: (prev.bossRunes ?? 0) + 1,
        eventCurrency: (prev.eventCurrency ?? 0) + 12,
        seasonalEventProgress: {
          ...(prev.seasonalEventProgress ?? {}),
          [eventId]: {
            ...prog,
            currency: prog.currency - reward.costCurrency,
          },
        },
      };
    });
    setWorldMessage(
      `Opened ${reward.name}: +3 Health Potions, +3 Mana Potions, +1 Boss Rune & +12 ${WORLD_EVENT_CURRENCY_NAME}!`
    );
  };

  const handleChallengeSeasonalEncounter = (
    eventId: SeasonalEventId,
    kind: 'boss' | 'raid' | 'mini_boss'
  ) => {
    const resolved = seasonalEventsState.resolvedEvents.find((e) => e.def.id === eventId);
    if (!resolved || !resolved.isActive) return;
    const spec =
      kind === 'mini_boss'
        ? resolved.def.miniBossEncounter
        : kind === 'boss'
          ? resolved.def.bossEncounter
          : resolved.def.raidEncounter;
    if (!spec) return;
    const prog = getHeroSeasonalProgress(heroRef.current, eventId);
    const nowMs = Date.now();
    if (kind !== 'mini_boss') {
      const cooldownMs = kind === 'boss' ? SEASONAL_BOSS_COOLDOWN_MS : SEASONAL_RAID_COOLDOWN_MS;
      const lastAt = kind === 'boss' ? prog.lastBossSummonAt : prog.lastRaidSummonAt;
      const remainingMs = devSession ? 0 : getSafeCooldownRemainingMs(lastAt, cooldownMs, nowMs);
      if (remainingMs > 0) {
        soundFx.playLockedLatch();
        setWorldMessage(
          `${spec.title} is on cooldown (${formatCooldownMmSs(remainingMs)} remaining).`
        );
        return;
      }
    }

    const rawTpl =
      ENEMY_BESTIARY[spec.enemyId] ??
      CUSTOM_ENDGAME_BESTIARY[spec.enemyId] ??
      Object.values(ENEMY_BESTIARY)[0];
    if (!rawTpl) return;

    const isAscended = Boolean(getEffectiveAscensionId(heroRef.current));
    const targetTier = isAscended
      ? 12
      : Math.max(1, Math.min(10, heroRef.current.tier + spec.tierBonus));
    const { minLevel, maxLevel } = getTierLevelBounds(targetTier);
    const targetLevel = isAscended ? 300 : Math.round((minLevel + maxLevel) / 2);
    const scaledBase = scaleEnemyForHeroTier(rawTpl, targetTier, {
      level: targetLevel,
      tier: targetTier,
      biome: spec.biome,
      forceAscendedTier12: isAscended,
    });
    const scaledTpl: EnemyTemplate = {
      ...rawTpl,
      id: rawTpl.id,
      name: spec.title,
      tier: targetTier,
      level: targetLevel,
      isBoss: true,
      hp: Math.round(scaledBase.hp * (kind === 'raid' ? 1.35 : kind === 'mini_boss' ? 1.12 : 1.05)),
      atk: Math.round(scaledBase.atk * (kind === 'raid' ? 1.12 : 1.0)),
      mag: Math.round(scaledBase.mag * (kind === 'raid' ? 1.12 : 1.0)),
      def: scaledBase.def,
      spd: scaledBase.spd,
      xpReward: Math.round(scaledBase.xpReward * (kind === 'raid' ? 1.6 : 1.25)),
      goldReward: Math.round(scaledBase.goldReward * (kind === 'raid' ? 1.6 : 1.25)),
    };

    if (kind !== 'mini_boss') {
      setHero((prev) => {
        const cur = getHeroSeasonalProgress(prev, eventId);
        return {
          ...prev,
          seasonalEventProgress: {
            ...(prev.seasonalEventProgress ?? {}),
            [eventId]: {
              ...cur,
              ...(kind === 'boss' ? { lastBossSummonAt: nowMs } : { lastRaidSummonAt: nowMs }),
            },
          },
        };
      });
    }

    const seasonalEntity: RoamingEntity = {
      id: `seasonal-${eventId}-${kind}-${nowMs}`,
      enemyId: rawTpl.id,
      sprite: spec.sprite,
      name: spec.title,
      x: heroPosRef.current.x,
      y: heroPosRef.current.y,
      biome: spec.biome,
      tier: targetTier,
      level: targetLevel,
      isBoss: true,
      isRaid: kind === 'raid',
      seasonalEventId: eventId,
      isRimeTouched: eventId === 'midwinter',
      seasonalCurrencyReward: spec.rewardCurrency,
      seasonalRelicDropPool: spec.relicDropPool,
      worldEventCurrencyReward: spec.rewardAetherMarks,
      worldEventWeather: resolved.def.weatherLabel,
      defeated: false,
    };

    setShowSeasonalHubModal(false);
    soundFx.playBossFloorHorn();
    initiateCombat(seasonalEntity, { closeModals: true, customTemplate: scaledTpl });
  };

  if (showStartupIntro) {
    return (
      <StartupVideoIntro
        initialMuted={muted}
        onComplete={() => setShowStartupIntro(false)}
      />
    );
  }

  if (screenState === 'title') {
    return (
      <>
        <GamepadGlobalBridge
          isInCombat={false}
          isOverworldFree={false}
          contextKey={activeMenuContextKey}
        />
        <TitleScreen
          slots={saveSlotSummaries}
          initialSubView={titleSubView}
          onStartNewGame={handleStartNewGameFromTitle}
          onLoadSlot={handleLoadSaveSlot}
          onDeleteSlot={handleDeleteSaveSlot}
          cloudUser={cloudUser}
          cloudAuthLoading={cloudAuthLoading}
          cloudSyncStatus={cloudSyncStatus}
          cloudError={cloudError}
          cloudPrimarySummary={cloudPrimarySummary}
          onSignInWithGoogle={handleSignInWithGoogle}
          onSignOutGoogle={handleSignOutGoogle}
          devModeActive={Boolean(devSession)}
          onOpenDevMode={() => setShowDevModeModal(true)}
          onOpenOptions={() => {
            setOptionsInitialTab('graphics');
            setShowOptionsModal(true);
          }}
          onOpenMultiplayer={() => {
            setOptionsInitialTab('network');
            setShowOptionsModal(true);
          }}
          muted={muted}
          onToggleMute={toggleMute}
        />
        {optionsModalElement}
        {devModeModalElement}
      </>
    );
  }

  if (screenState === 'character_select') {
    return (
      <>
        <GamepadGlobalBridge
          isInCombat={false}
          isOverworldFree={false}
          contextKey={activeMenuContextKey}
        />
        <CharacterSelectScreen
          slots={saveSlotSummaries}
          initialSlot={preferredNewGameSlot}
          bloodMageUnlocked={bloodMageUnlocked}
          onConfirmCharacter={handleConfirmNewCharacter}
          onBack={() => {
            setTitleSubView('menu');
            setScreenState('title');
          }}
        />
      </>
    );
  }

  return (
    <div
      style={{
        overflow: 'hidden',
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
      }}
      className="fixed inset-0 w-full h-dvh overflow-hidden overscroll-none touch-none bg-[#090C12] text-[#E6E8EE] select-none"
    >
      <GamepadGlobalBridge
        isInCombat={Boolean(activeCombatEntity)}
        isOverworldFree={!isOverworldModalOpen}
        contextKey={activeMenuContextKey}
        onOverworldInteract={() => gamepadInteractRef.current?.()}
        onOpenMenu={() => openPlayerScreenAt('menu')}
        onOpenSkills={() => openPlayerScreenAt('skills')}
        onOpenAtlas={() => openPlayerScreenAt('atlas')}
        onOpenOptions={handleOpenOptionsModal}
        onZoomDelta={(delta) =>
          setCameraZoom((z) =>
            Math.max(MIN_OVERWORLD_ZOOM, Math.min(MAX_OVERWORLD_ZOOM, Number((z + delta).toFixed(2))))
          )
        }
      />

      {/* LAYER 0: Full-Viewport Playable 2.5D PoE2 Themed Dungeon Crawler Canvas */}
      <OverworldCanvas
        timeOfDay={timeOfDay}
        mapGrid={
          activeGauntletFloor
            ? activeGauntletFloor.mapGrid
            : activeTownArea
              ? activeTownArea.mapGrid
              : activeZoneInstance
                ? activeZoneInstance.mapGrid
                : activeMapGrid
        }
        activeNodes={
          activeGauntletFloor
            ? activeGauntletFloor.nodes
            : activeTownArea
              ? activeTownArea.nodes
              : activeZoneInstance
                ? activeZoneInstance.nodes
                : activeNodes
        }
        activePorts={
          activeGauntletFloor || activeTownArea || activeZoneInstance
            ? EMPTY_TOWN_PORTS
            : activePorts
        }
        isGreeceMap={
          !activeGauntletFloor && !activeTownArea && !activeZoneInstance && activeMapId === 'ancient_greece'
        }
        isTownMap={Boolean(activeTownArea) && !activeGauntletFloor}
        isPaleBastionRealm={!activeGauntletFloor && activeTownArea?.town.id === PALE_BASTION_REALM_ID}
        isAstralSpireRealm={!activeGauntletFloor && activeTownArea?.town.id === ASTRAL_SPIRE_REALM_ID}
        isGauntletFloor={Boolean(activeGauntletFloor)}
        gauntletStairsUnlocked={Boolean(gauntletActiveRun?.stairsUnlocked)}
        gauntletModifierAccent={activeGauntletFloor?.modifier.accentHex}
        gauntletAmbientTint={activeGauntletFloor?.modifier.ambientTintRgba}
        isThemedZone={!activeGauntletFloor && !activeTownArea && Boolean(activeZoneInstance)}
        themedZoneAmbientTint={activeZoneInstance?.def.ambientTintRgba}
        themedZoneAccentHex={activeZoneInstance?.def.accentHex}
        onEnterPortal={handleEnterPortal}
        onOpenZoneQuestModal={(qId) => setActiveZoneQuestId(qId)}
        hero={hero}
        heroPos={
          activeGauntletFloor
            ? gauntletFloorHeroPos
            : activeTownArea
              ? townHeroPos
              : activeZoneInstance
                ? zoneHeroPos
                : heroPos
        }
        setHeroPos={
          activeGauntletFloor
            ? setGauntletFloorHeroPos
            : activeTownArea
              ? setTownHeroPos
              : activeZoneInstance
                ? handleZoneHeroPosChange
                : handlePositionChange
        }
        fogGrid={
          activeGauntletFloor
            ? activeGauntletFloor.fullFogGrid
            : activeTownArea
              ? activeTownArea.fullFogGrid
              : activeZoneInstance
                ? activeZoneInstance.fogGrid
                : fogGrid
        }
        entities={
          activeGauntletFloor
            ? activeGauntletFloor.entities
            : activeTownArea
              ? EMPTY_TOWN_ENTITIES
              : activeZoneInstance
                ? activeZoneInstance.entities
                : entities
        }
        showCollisionOverlay={showCollisionOverlay}
        isModalOpen={isOverworldModalOpen}
        onTriggerCombat={(ent, nearbyAdds) =>
          initiateCombat(
            ent,
            nearbyAdds && nearbyAdds.length > 0 ? { forcedAdds: nearbyAdds } : undefined
          )
        }
        onActivateObelisk={handleActivateObelisk}
        onUseShrine={handleUseShrine}
        onEnterPort={handleEnterPort}
        onEnterShop={(biome) => {
          setActivePortModal(null);
          setActiveShopBiome(biome);
        }}
        heroDir={heroDir}
        setHeroDir={setHeroDir}
        onStepMoveRef={stepMoveRef}
        onHoldMoveRef={holdMoveRef}
        onGamepadInteractRef={gamepadInteractRef}
        cameraZoom={cameraZoom}
        onChangeCameraZoom={setCameraZoom}
        cameraPan={cameraPan}
        onChangeCameraPan={setCameraPan}
        onOpenTaweretGuide={handleOpenTaweretQuest}
        onOpenHorsemanModal={handleOpenHorsemanQuest}
        onOpenVanHelsingModal={() => setShowVanHelsingModal(true)}
        onOpenDuelistModal={(id) => setActiveDuelistId(id)}
        activeWeather={activeWeather}
        onOpenChest={handleOpenChest}
        onEnterDungeon={handleOpenDungeonAt}
        shrineCooldowns={shrineNodeCooldowns}
        wanderingMerchant={
          activeGauntletFloor || activeTownArea || activeZoneInstance ? null : wanderingMerchant
        }
        caravanAmbush={
          activeGauntletFloor || activeTownArea || activeZoneInstance ? null : caravanAmbush
        }
        onInteractTown={handleInteractTown}
        onInteractTownNpc={handleInteractTownNpc}
        onInteractAstralSpire={() => handleEnterAstralSpireRealm()}
        onInteractMerchant={() => setShowPeddlerModal(true)}
        onInteractCaravanAmbush={() => setShowCaravanModal(true)}
        stygianRift={
          !activeGauntletFloor && !activeTownArea && !activeZoneInstance && hero.tier >= 10
            ? activeStygianRift
            : null
        }
        strongholdMountSpeedBonusPct={strongholdBonuses.mountSpeedBonusPct}
        onInteractPaleBastion={() => handleEnterPaleBastionRealm()}
        onInteractGatesTartarus={() => {
          if (hero.tier >= 10) setShowDeathsLedgerModal(true);
        }}
        onInteractColosseum={(arenaId) => setActiveColosseumArenaId(arenaId)}
        onInteractStygianRift={() => {
          if (hero.tier >= 10) setShowStygianRiftModal(true);
        }}
        onInteractSummoningPad={(padZoneId) => {
          setActiveSummoningPadZoneId(padZoneId);
        }}
        remotePlayer={mp.isConnected && !activeGauntletFloor ? remotePresence : null}
        remotePlayers={mp.isConnected && !activeGauntletFloor ? remotePresenceList : []}
        remotePeerSummons={mp.isConnected && !activeGauntletFloor ? remoteOverworldSummons : []}
        currentMapScopeId={
          activeZoneInstance && !activeTownArea && !activeGauntletFloor
            ? activeZoneInstance.zoneId
            : activeMapId
        }
        currentTownScopeId={
          activeGauntletFloor
            ? `gauntlet-floor-${activeGauntletFloor.floor}-${activeGauntletFloor.seed}`
            : activeTownArea?.town.id ?? null
        }
        inBattleEntityIds={inBattleEntityIds}
        isMultiplayerGuest={mp.mode === 'guest' && mp.isConnected}
        onLocalFloatChange={handleLocalFloatChange}
        activeTrainingTargetType={lastTrainingConfig.encounterType}
        isMidwinterActive={isMidwinterActive && !activeTownArea && !activeGauntletFloor}
        activeWorldHazard={!activeTownArea && !activeGauntletFloor ? activeWorldHazard : null}
        activeLiveEvent={!activeTownArea && !activeGauntletFloor ? activeLiveEvent : null}
        landmarkCooldowns={landmarkCooldowns}
        postCombatGraceUntilMs={postCombatGraceUntilMs}
        onTriggerMicroLandmark={handleMicroLandmarkInteract}
        onTerritorialGuardAlert={handleTerritorialGuardAlert}
        externalMonsterAiMapRef={overworldMonsterAiMapRef}
        externalHeroFloatRef={overworldHeroFloatRef}
      />

      {/* LAYER 0.5: Subtle Screen-Edge Weather VFX & Blood Moon Rim Overlay (hidden in Combat, where CombatArena renders its own) */}
      {!activeCombatEntity && !activeGauntletFloor && (
        <ScreenEdgeWeatherVfx weather={activeWeather} timeOfDay={timeOfDay} />
      )}

      {/* LAYER 1: Modular Fluid-Grid Overworld HUD */}
      {!playerScreenOpen && !activeCombatEntity && (
        <GameHud
          isMovementDisabled={isOverworldModalOpen}
          currentBiome={currentBiome}
          subLocationLabel={
            activeGauntletFloor
              ? `Shattered Spire · Floor ${activeGauntletFloor.floor} (${activeGauntletFloor.blueprintName})`
              : activeTownArea
                ? `${activeTownArea.town.name} · Safe Sanctuary`
                : activeZoneInstance
                  ? `${activeZoneInstance.def.actTitle} · ${activeZoneInstance.def.name} (${
                      isCampaignCompleted(hero) || activeZoneInstance.scaledCampaignComplete
                        ? `Scaled T${Math.min(12, Math.max(2, Math.round(hero.tier || 1) + 1))}`
                        : `T${activeZoneInstance.def.minTier}${
                            activeZoneInstance.def.maxTier > activeZoneInstance.def.minTier
                              ? `–${activeZoneInstance.def.maxTier}`
                              : ''
                          }`
                    })`
                  : currentGreeceIsland
                    ? `${currentGreeceIsland.name} · T${currentGreeceIsland.tier}`
                    : undefined
          }
          timeOfDay={timeOfDay}
          dayNightRemainingSec={dayNightInfo.remainingSec}
          heroPos={
            activeGauntletFloor
              ? gauntletFloorHeroPos
              : activeTownArea
                ? townHeroPos
                : activeZoneInstance
                  ? zoneHeroPos
                  : heroPos
          }
          activeTownName={activeGauntletFloor ? null : activeTownArea?.town.name ?? null}
          onExitTown={!activeGauntletFloor && activeTownArea ? handleExitTown : undefined}
          onOpenTownWaystone={
            !activeGauntletFloor &&
            activeTownArea &&
            activeTownArea.town.id !== PALE_BASTION_REALM_ID &&
            activeTownArea.town.id !== ASTRAL_SPIRE_REALM_ID
              ? () => setShowTownWaystoneModal(true)
              : undefined
          }
          gauntletFloorHud={
            activeGauntletFloor
              ? {
                  floor: activeGauntletFloor.floor,
                  blueprintName: activeGauntletFloor.blueprintName,
                  modifierLabel: activeGauntletFloor.modifier.shortTag,
                  modifierAccentHex: activeGauntletFloor.modifier.accentHex,
                  stairsUnlocked: Boolean(gauntletActiveRun?.stairsUnlocked),
                  remainingFoes: activeGauntletFloor.entities.filter((e) => !e.defeated).length,
                  guardianName: activeGauntletFloor.guardianName,
                  isApexBossFloor: activeGauntletFloor.isApexBossFloor,
                  onExitSpire: handleAbandonGauntletRun,
                }
              : null
          }
          themedZoneHud={
            !activeGauntletFloor && !activeTownArea && activeZoneInstance
              ? {
                  zoneId: activeZoneInstance.zoneId,
                  actTitle: activeZoneInstance.def.actTitle,
                  zoneName: activeZoneInstance.def.name,
                  subtitle: activeZoneInstance.def.subtitle,
                  tierBadge:
                    isCampaignCompleted(hero) || activeZoneInstance.scaledCampaignComplete
                      ? `Scaled T${Math.min(12, Math.max(2, Math.round(hero.tier || 1) + 1))}`
                      : `T${activeZoneInstance.def.minTier}${
                          activeZoneInstance.def.maxTier > activeZoneInstance.def.minTier
                            ? `–${activeZoneInstance.def.maxTier}`
                            : ''
                        }`,
                  accentHex: activeZoneInstance.def.accentHex,
                  remainingFoes: activeZoneInstance.entities.filter((e) => !e.defeated).length,
                  bossAlive: activeZoneInstance.entities.some((e) => !e.defeated && e.isBoss),
                  championAlive: activeZoneInstance.entities.some(
                    (e) => !e.defeated && e.isRoamingChampion
                  ),
                  isPeaceful: Boolean(activeZoneInstance.def.isPeaceful),
                  onOpenWaypoints: () => setShowZoneWaypointsModal(true),
                  onReturnToTownHub: () => handleInteractTown(activeZoneInstance.def.townHubId),
                  onResetZoneInstance: () =>
                    enterThemedZone(activeZoneInstance.zoneId, { forceFresh: true }),
                }
              : null
          }
          exploredPct={exploredPct}
          activeWeather={activeWeather}
          weatherCycleSecLeft={weatherCycleSecLeft}
          entities={
            activeGauntletFloor
              ? activeGauntletFloor.entities
              : activeTownArea
                ? EMPTY_TOWN_ENTITIES
                : activeZoneInstance
                  ? activeZoneInstance.entities
                  : entities
          }
          hero={hero}
          heroDir={heroDir}
          onOpenLogOverlay={handleOpenLogOverlay}
          liveFeedCount={liveFeed.length}
          showCollisionOverlay={showCollisionOverlay}
          muted={muted}
          cameraZoom={cameraZoom}
          isPannedAway={isPannedAway}
          isQuestLogOpen={isQuestLogOpen}
          focusedQuestId={focusedQuestId}
          onToggleQuestLog={() => {
            setFocusedQuestId(null);
            setIsQuestLogOpen((v) => !v);
          }}
          onCloseQuestLog={() => setIsQuestLogOpen(false)}
          onCompleteOnboarding={handleCompleteOnboarding}
          onOpenTaweretMechanics={() => setShowTaweretModal(true)}
          onOpenBuildGuide={(tab) => setBuildGuideModal({ open: true, tab })}
          onOpenHorsemanConversation={() => {
            setIsQuestLogOpen(false);
            setShowHorsemanModal(true);
          }}
          onOpenVanHelsingConversation={() => {
            setIsQuestLogOpen(false);
            setShowVanHelsingModal(true);
          }}
          onOpenZoneQuest={(qId) => {
            setIsQuestLogOpen(false);
            setActiveZoneQuestId(qId);
          }}
          onToggleTrackQuest={handleToggleTrackQuest}
          onOpenTrackedQuest={handleOpenTrackedQuest}
          onClaimTrackedQuest={handleClaimTrackedQuest}
          onChangeZoom={setCameraZoom}
          onReturnToPlayer={handleReturnToPlayer}
          onStep={(dx, dy) => stepMoveRef.current?.(dx, dy)}
          onHoldDirection={(dx, dy) => holdMoveRef.current?.(dx, dy)}
          onOpenPlayerTab={openPlayerScreenAt}
          onOpenWorldEvents={openWorldEventsPanel}
          primarySeasonalEvent={seasonalEventsState.primaryActiveEvent}
          claimableSeasonalQuestCount={countClaimableSeasonalQuests(
            hero,
            seasonalEventsState.activeEvents
          )}
          onOpenSeasonalHub={() => {
            soundFx.playUiConfirm();
            setShowSeasonalHubModal(true);
          }}
          forgeEndgame={forgeEndgame}
          activeStygianRift={activeStygianRift}
          onOpenDeathsLedger={() => setShowDeathsLedgerModal(true)}
          onOpenStygianRift={() => setShowStygianRiftModal(true)}
          onToggleCollision={toggleCollisionOverlay}
          onToggleMute={toggleMute}
          onResetWorld={handleResetExpedition}
          onHoldItemsRefill={handleHoldItemsRefill}
          onOpenOptions={handleOpenOptionsModal}
          onManualSave={() => persistGameState('manual')}
          onExitToTitle={handleExitToTitle}
          devModeActive={Boolean(devSession)}
          onOpenDevMode={() => setShowDevModeModal(true)}
          onOpenLeaderboards={() => {
            soundFx.playUiConfirm();
            setShowLeaderboardsModal(true);
          }}
          onOpenSoulReliquary={() => {
            soundFx.playUiConfirm();
            setShowSoulReliquaryModal(true);
          }}
          onOpenEncyclopaedia={() => {
            soundFx.playUiConfirm();
            handleOpenEncyclopaedia({
              tab: 'guide',
              returnTo: { label: 'Return to World', closeToOverlay: true },
            });
          }}
          multiplayerHudSlot={
            <div className="relative pointer-events-auto">
              <button
                type="button"
                onClick={() => {
                  soundFx.playUiConfirm();
                  setShowHudMpPanel((v) => !v);
                }}
                title="3-Player P2P Co-Op Settings"
                className={`h-8 px-2.5 rounded-[5px] border text-[11px] font-mono font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  mp.isConnected
                    ? 'bg-emerald-950/85 border-emerald-400/70 text-emerald-200 hover:bg-emerald-900/90'
                    : mp.status === 'waiting' || mp.status === 'connecting'
                      ? 'bg-sky-950/85 border-sky-400/70 text-sky-200 hover:bg-sky-900/90'
                      : 'rpg-btn-stone border-[#D4A24C]/50 text-[#F6E2B3] hover:border-[#FDE68A]'
                }`}
              >
                {mp.isConnected ? (
                  <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Users className="w-3.5 h-3.5 text-[#D4A24C]" />
                )}
                <span>
                  {mp.isConnected
                    ? remotePresenceList.length > 1
                      ? `${1 + remotePresenceList.length}P · Party`
                      : remotePresence?.name
                        ? `${1 + remotePresenceList.length}P · ${remotePresence.name}`
                        : '2P Connected'
                    : mp.mode === 'host' && mp.roomId
                      ? mp.roomId
                      : '3P Co-Op'}
                </span>
              </button>
              {showHudMpPanel && (
                <div className="fixed top-[max(5.75rem,calc(env(safe-area-inset-top)+5.1rem))] sm:top-24 left-1/2 -translate-x-1/2 z-[62] w-[min(95vw,820px)]">
                  <MultiplayerConnectionBar
                    mode={mp.mode}
                    status={mp.status}
                    statusDetail={mp.statusDetail}
                    roomId={mp.roomId}
                    errorMsg={mp.errorMsg}
                    copied={mp.copied}
                    partnerName={remotePresence?.name ?? null}
                    partnerCoords={
                      remotePresence
                        ? { x: remotePresence.x, y: remotePresence.y, mapId: remotePresence.mapId }
                        : null
                    }
                    partners={remotePresenceList}
                    onHostGame={mp.hostGame}
                    onJoinGame={mp.joinGame}
                    onRetryJoin={mp.retryJoin}
                    onCopyRoomId={mp.copyRoomId}
                    onPlaySolo={mp.playSolo}
                    onWarpToPartner={remotePresenceList.length > 0 ? handleWarpToPartner : undefined}
                    onClose={() => setShowHudMpPanel(false)}
                  />
                </div>
              )}
            </div>
          }
        />
      )}

      {/* LAYER 1.5: Non-Blocking Live Threat HUD Banner, Active Hazard Chip & Completion Toast */}
      {!activeTownArea && !activeCombatEntity && !playerScreenOpen && (
        <OverworldEventOverlay
          banner={eventBanner}
          microToast={microToast}
          activeHazard={activeWorldHazard}
          hazardSecLeft={hazardSecLeft}
          activeLiveEvent={!activeGauntletFloor ? activeLiveEvent : null}
          liveEventDefeatedCount={liveEventDefeatedCount}
          terrainHint={{
            label: currentTerrainProfile.label,
            kind: currentTerrainProfile.kind,
          }}
        />
      )}

      {/* Non-blocking Seamless Combat / Zone Focus Transition Veil */}
      {focusTransitionOverlay && (
        <div
          key={`focus-transition-${focusTransitionOverlay.key}`}
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-[85] flex items-center justify-center overflow-hidden"
        >
          <div
            style={{
              background:
                focusTransitionOverlay.tone === 'death'
                  ? 'radial-gradient(circle at center, rgba(136,19,55,0.28) 12%, rgba(4,5,9,0.94) 80%)'
                  : focusTransitionOverlay.tone === 'ambush'
                    ? 'radial-gradient(circle at center, rgba(127,29,29,0.22) 15%, rgba(5,6,11,0.9) 85%)'
                    : focusTransitionOverlay.tone === 'town'
                      ? 'radial-gradient(circle at center, rgba(16,185,129,0.2) 18%, rgba(4,12,10,0.86) 84%)'
                      : 'radial-gradient(circle at center, transparent 20%, rgba(5,6,11,0.88) 84%)',
            }}
            className="animate-focus-transition-veil absolute inset-0"
          />
          <div
            style={{ borderColor: `${focusTransitionOverlay.accentHex}80` }}
            className="animate-focus-transition-plate relative px-5 py-2.5 rounded-lg border bg-[#07090F]/88 shadow-[0_12px_40px_rgba(0,0,0,0.85)] text-center backdrop-blur-sm max-w-[88vw]"
          >
            <div
              style={{ color: focusTransitionOverlay.accentHex }}
              className="text-[10px] font-mono font-bold uppercase tracking-[0.22em]"
            >
              {focusTransitionOverlay.tone === 'town'
                ? 'Safe Town · Sanctuary'
                : focusTransitionOverlay.tone === 'zone'
                  ? 'Region Entered'
                  : focusTransitionOverlay.tone === 'ambush'
                    ? 'Ambush!'
                    : focusTransitionOverlay.tone === 'death'
                      ? 'Defeat & Respawn'
                      : 'Combat Joined'}
            </div>
            <div className="mt-0.5 text-base sm:text-lg font-serif font-bold tracking-wide text-[#F3E9D2] drop-shadow">
              {focusTransitionOverlay.title}
            </div>
            {focusTransitionOverlay.subtitle && (
              <div className="text-[11px] font-mono text-slate-300/85">
                {focusTransitionOverlay.subtitle}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Non-blocking Co-op Battle Invite Notification */}
      {pendingCombatInvite && !activeCombatEntity && (
        <CombatInviteBanner
          invite={pendingCombatInvite}
          onAccept={handleAcceptCombatInvite}
          onDecline={handleDeclineCombatInvite}
        />
      )}

      {/* Non-blocking Disconnection Notification Banner */}
      {disconnectNotice && (
        <div
          role="status"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[70] max-w-md rpg-frame-bronze border border-rose-400/70 rounded-lg px-3.5 py-2 shadow-2xl flex items-center gap-2 text-xs font-semibold text-rose-100"
        >
          <WifiOff className="w-4 h-4 text-rose-400 shrink-0" />
          <span>{disconnectNotice}</span>
          <button
            type="button"
            onClick={() => setDisconnectNotice(null)}
            aria-label="Dismiss notice"
            className="text-rose-200/80 hover:text-white ml-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* TAWERET CORE MECHANICS & LORE GUIDE MODAL */}
      <TaweretGuideModal
        isOpen={showTaweretModal}
        onClose={() => setShowTaweretModal(false)}
        hero={hero}
        onManualSave={() => persistGameState('manual')}
        onLaunchTutorialAction={handleLaunchTaweretTutorialAction}
        onMarkTutorialComplete={handleMarkTaweretTutorialComplete}
        onOpenEncyclopaedia={(focus) => {
          setShowTaweretModal(false);
          handleOpenEncyclopaedia(focus);
        }}
      />

      {/* 4TH HORSEMAN (DEATH) TOWN ENVOY INTERACTIVE CONVERSATION MODAL */}
      <HorsemanTownModal
        isOpen={showHorsemanModal && !activeCombatEntity}
        hero={hero}
        townName={activeTownArea?.town.name ?? null}
        onClose={() => setShowHorsemanModal(false)}
        onToggleTrackQuest={handleToggleTrackQuest}
        onOpenFullQuestLog={() => {
          const activeMq = getActiveHorsemanQuest(heroRef.current);
          setFocusedQuestId(activeMq.id);
          setIsQuestLogOpen(true);
        }}
        onEnterPaleBastion={() => handleEnterPaleBastionRealm()}
      />

      {/* ABRAHAM VAN HELSING · CARPATHIAN VAMPIRE HUNT QUEST MODAL */}
      <VanHelsingQuestModal
        isOpen={showVanHelsingModal}
        hero={hero}
        isTracked={hero.trackedQuestId === VAN_HELSING_BLOOD_MAGE_QUEST.id}
        onToggleTrackQuest={handleToggleTrackQuest}
        onClose={() => setShowVanHelsingModal(false)}
        onAcceptQuest={handleAcceptVanHelsingQuest}
        onCompleteQuest={handleCompleteVanHelsingQuest}
      />

      {/* REGIONAL 5-STAGE ZONE QUEST NPC MODAL */}
      {activeZoneQuestId && (
        <ZoneQuestModal
          questId={activeZoneQuestId}
          hero={hero}
          isTracked={hero.trackedQuestId === activeZoneQuestId}
          onToggleTrackQuest={handleToggleTrackQuest}
          onAcceptQuest={handleAcceptZoneQuest}
          onClaimReadyStage={handleClaimZoneQuestStage}
          onClose={() => setActiveZoneQuestId(null)}
        />
      )}

      {/* CLAIM REWARD CELEBRATION BANNER */}
      <QuestRewardCelebrationBanner
        celebration={questCelebration}
        onDismiss={() => setQuestCelebration(null)}
      />

      {/* FORGE MASTER TIER 1-10 BUILD HELPER & GUILD MASTER CLASS BUILD CRAFTING MODAL */}
      <BuildGuideModal
        isOpen={buildGuideModal.open && !activeCombatEntity}
        initialTab={buildGuideModal.tab}
        townName={activeTownArea?.town.name ?? null}
        hero={hero}
        forgeEndgame={forgeEndgame}
        onClose={() => setBuildGuideModal((prev) => ({ ...prev, open: false }))}
        onClaimForgeTierQuest={handleClaimForgeTierQuest}
        onCompleteGuildBuildStep={handleCompleteGuildBuildStep}
        onSelectGuildStepIndex={handleSelectGuildStepIndex}
        onOpenRuneForge={() => openPlayerScreenAt('equipment')}
        onOpenCampaignQuests={() => {
          setFocusedQuestId(null);
          setIsQuestLogOpen(true);
        }}
      />

      {/* REGIONAL NPC CARD DUELIST MINI-GAME MODAL */}
      <NpcDuelistModal
        duelistId={activeDuelistId}
        hero={hero}
        onClose={() => setActiveDuelistId(null)}
        onOpenDeckBuilder={() => {
          setActiveDuelistId(null);
          setPlayerMenuTab('deck_builder');
          setPlayerScreenOpen(true);
        }}
        onSelectPreset={handleSelectDuelistDeck}
        onRecordOutcome={handleRecordDuelistOutcome}
        onEquipUnlockedCosmetic={handleEquipDuelistRewardCosmetic}
        onSaveActivityLoadout={handleSaveActivityLoadout}
        onApplyActivityLoadout={handleApplyActivityLoadout}
      />

      {/* OVERWORLD TREASURE CHEST LOOT POP-UP */}
      {activeChestReward && (
        <ChestRewardModal
          reward={activeChestReward}
          heroArchetype={hero.archetype}
          heroAscensionId={getEffectiveAscensionId(hero)}
          onClose={() => setActiveChestReward(null)}
          onInspectEncyclopaedia={(focus) =>
            handleOpenEncyclopaedia({
              ...focus,
              returnTo: { label: 'Chest Spoils', closeToOverlay: true },
            })
          }
        />
      )}

      {/* STONEHENGE & PYRAMID 20-WAVE DUNGEON MODAL */}
      {dungeonPrompt && !activeCombatEntity && (
        <DungeonModal
          mode="briefing"
          dungeon={dungeonPrompt.dungeon}
          hero={hero}
          activeRun={null}
          onClose={() => setDungeonPrompt(null)}
          onStartDungeon={handleStartDungeon}
          onRetreatDungeon={handleRetreatDungeon}
          onInspectEncyclopaedia={(focus) =>
            handleOpenEncyclopaedia({
              ...focus,
              returnTo: { label: 'Dungeon Briefing', closeToOverlay: true },
            })
          }
          onSaveActivityLoadout={handleSaveActivityLoadout}
          onApplyActivityLoadout={handleApplyActivityLoadout}
        />
      )}

      {!dungeonPrompt && dungeonIntermissionMode && activeDungeonRun && !activeCombatEntity && (() => {
        const activeDungeonDef = STONEHENGE_DUNGEONS[activeDungeonRun.dungeonId];
        if (!activeDungeonDef) return null;
        return (
          <DungeonModal
            mode={dungeonIntermissionMode}
            dungeon={activeDungeonDef}
            hero={hero}
            activeRun={activeDungeonRun}
            onClose={handleRetreatDungeon}
            onStartDungeon={handleStartDungeon}
            onRetreatDungeon={handleRetreatDungeon}
            onInspectEncyclopaedia={(focus) =>
              handleOpenEncyclopaedia({
                ...focus,
                returnTo: { label: 'Dungeon Sanctum', closeToOverlay: true },
              })
            }
            onSaveActivityLoadout={handleSaveActivityLoadout}
            onApplyActivityLoadout={handleApplyActivityLoadout}
          />
        );
      })()}

      {/* SEASONAL LIVE EVENT HUB MODAL */}
      <SeasonalEventHubModal
        isOpen={showSeasonalHubModal && !activeCombatEntity}
        hero={hero}
        resolvedEvents={seasonalEventsState.resolvedEvents}
        activeEvents={seasonalEventsState.activeEvents}
        devModeActive={Boolean(devSession)}
        onClose={() => setShowSeasonalHubModal(false)}
        onClaimQuest={handleClaimSeasonalQuest}
        onPurchaseReward={handlePurchaseSeasonalReward}
        onToggleEquipTitle={handleToggleEquipTitle}
        onChallengeEncounter={handleChallengeSeasonalEncounter}
        onOpenWorldEvents={openWorldEventsPanel}
        onOpenSettings={seasonalEventsState.canUsePreview ? handleOpenOptionsModal : undefined}
      />

      {/* OPTIONS MODAL */}
      {optionsModalElement}

      {/* LAYER 2: Harbor Sea-Voyage Modal (Opens when stepping on any Coastal Port) */}
      {activePortModal && !playerScreenOpen && !activeCombatEntity && (
        <div
          className="fixed inset-0 z-30 bg-[#090708]/65 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActivePortModal(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Harbor Sea Voyage"
        >
          <div className="w-full max-w-[680px] max-h-[90dvh] rpg-frame-bronze rounded-2xl flex flex-col overflow-hidden">
            <div className="shrink-0 px-4 sm:px-5 py-3.5 sm:py-4 bg-[#1E191B] border-b border-white/10 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-mono text-[#22D3EE] flex flex-wrap items-center gap-1.5 leading-snug break-words">
                  <PixelPortAnchorIcon className="w-3.5 h-3.5 shrink-0" /> Docked at {activePortModal.name} ({activePortModal.x}, {activePortModal.y})
                </p>
                <h2 className="text-base sm:text-xl font-display font-bold text-[#F6E2B3] leading-tight break-words mt-0.5">
                  Maritime Voyage Routes · {activePortModal.countryLabel}
                </h2>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => persistGameState('manual')}
                  aria-label="Save Game Now"
                  title="Manual Save (Floppy Disk)"
                  className="p-2 rounded-lg rpg-btn-stone text-[#D4A24C] transition-colors shrink-0 cursor-pointer"
                >
                  <PixelFloppyIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActivePortModal(null)}
                  aria-label="Disembark and Close Harbor"
                  className="w-10 h-10 rounded-full rpg-close-circle flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-3 flex-1 min-h-0 overflow-y-auto">
              <p className="text-xs text-[#9AA4B2]">
                Select a destination harbor to sail across the world’s oceans and explore its ancient civilizations:
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {WORLD_PORTS.filter((p) => p.id !== activePortModal.id).map((dest) => {
                  const destBiome = BIOMES[dest.biome];
                  const gate = checkMaritimeTierGate(hero.tier, dest.biome);
                  return (
                    <div
                      key={dest.id}
                      className={`rpg-panel-recessed rounded-lg p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                        gate.allowed
                          ? 'hover:border-[#22D3EE]/50'
                          : 'opacity-60 grayscale-[50%] border-white/10'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-[#F3F4F6] flex items-center gap-1.5 leading-snug break-words min-w-0">
                            {!gate.allowed && <PixelLockPadlockIcon className="w-3.5 h-3.5 shrink-0" />}
                            <span className="leading-snug break-words">{dest.countryLabel}</span>
                          </h3>
                          <span className="font-mono text-[11px] text-[#D4A24C] shrink-0">
                            {destBiome.tierRange.split('(')[0].trim()}
                          </span>
                        </div>
                        <p className="text-xs text-[#7DD3FC] font-medium leading-snug break-words">{dest.name}</p>
                        <p className="text-[11px] text-[#9AA4B2] leading-snug break-words">
                          {destBiome.civilization}
                        </p>
                        <p className="text-[10px] font-mono text-[#7E8999] tabular-nums">
                          {gate.allowed
                            ? `Sea Lane: ${dest.seaLabel} · (${dest.x},${dest.y})`
                            : `Locked: Waters Tier ${gate.requiredMinTier}+ · Requires Hero Tier ${gate.requiredHeroTierToUnlock}+`}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={portVoyageLockedUntil > Date.now()}
                        onClick={() => handleSailToPort(dest)}
                        className={`w-full py-2 rounded-lg border-2 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                          portVoyageLockedUntil > Date.now()
                            ? 'bg-[#151B26] border-white/10 text-[#64748B] cursor-not-allowed'
                            : gate.allowed
                              ? 'bg-[#22D3EE] hover:bg-[#38BDF8] border-[#A5F3FC]/60 text-[#09111A] cursor-pointer'
                              : 'bg-[#181D27] hover:bg-[#222836] border-white/15 text-[#94A3B8] cursor-pointer'
                        }`}
                      >
                        {portVoyageLockedUntil > Date.now() ? (
                          <span>Setting Sail...</span>
                        ) : gate.allowed ? (
                          <>
                            <PixelGalleonShipIcon className="w-3.5 h-3.5 shrink-0" /> Set Sail
                          </>
                        ) : (
                          <>
                            <PixelLockPadlockIcon className="w-3.5 h-3.5 shrink-0" /> Helm Locked (Waters T{gate.requiredMinTier}+)
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LAYER 2: Physical Zone Spell & Skill Shop Modal */}
      {activeShopBiome && !playerScreenOpen && !activeCombatEntity && (
        <div
          className="fixed inset-0 z-30 bg-[#090708]/70 backdrop-blur-[3px] flex items-center justify-center safe-area-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveShopBiome(null);
          }}
          role="dialog"
          aria-modal="true"
          aria-label="Regional Spell and Skill Shop"
        >
          <div className="w-full max-w-[1040px] max-h-[92dvh] rpg-frame-bronze rounded-2xl flex flex-col overflow-hidden">
            <div className="px-5 py-3.5 bg-[#1E191B] border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <p className="text-[11px] font-mono text-[#D8B4FE] flex items-center gap-1.5">
                  <PixelStoreStallIcon className="w-3.5 h-3.5 shrink-0" /> {BIOMES[activeShopBiome].name} · {BIOMES[activeShopBiome].tierRange}
                </p>
                <h2 className="text-base sm:text-lg font-display font-bold text-[#F6E2B3] leading-tight break-words mt-0.5">
                  {BIOME_SPELL_SHOPS[activeShopBiome].shopName}
                </h2>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => persistGameState('manual')}
                  aria-label="Save Game Now"
                  title="Manual Save (Floppy Disk)"
                  className="p-2 rounded-lg rpg-btn-stone text-[#D4A24C] transition-colors shrink-0 cursor-pointer"
                >
                  <PixelFloppyIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveShopBiome(null)}
                  aria-label="Leave Shop"
                  className="w-10 h-10 rounded-full rpg-close-circle flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-3 sm:p-5 overflow-y-auto flex-1 min-h-0 bg-[#141112]">
              <SpellShopView
                hero={hero}
                currentBiomeId={activeShopBiome}
                onPurchaseSkill={handlePurchaseShopSkill}
                onCraftSpell={handleCraftSpell}
                onForgeCustomSpell={handleForgeCustomSpell}
                onPurchaseProvision={handlePurchaseProvision}
                onPurchasePet={handlePurchasePet}
                onEquipPet={handleEquipPet}
                onToggleActiveSkill={handleToggleActiveSkill}
                onInspectSkill={(skillId) =>
                  handleInspectSkillInEncyclopaedia(skillId, {
                    label: `${BIOME_SPELL_SHOPS[activeShopBiome].shopName.split(' ')[0]} Shop`,
                    shopBiome: activeShopBiome,
                  })
                }
                onOpenEncyclopaedia={(focus) =>
                  handleOpenEncyclopaedia({
                    ...focus,
                    returnTo: {
                      label: `${BIOME_SPELL_SHOPS[activeShopBiome].shopName.split(' ')[0]} Shop`,
                      shopBiome: activeShopBiome,
                    },
                  })
                }
              />
            </div>
          </div>
        </div>
      )}

      {/* LAYER 2: Nested Player Screen Modal */}
      <PlayerScreenModal
        isOpen={playerScreenOpen}
        activeTab={playerMenuTab}
        setActiveTab={setPlayerMenuTab}
        onClose={() => {
          setPlayerScreenOpen(false);
          setEncyclopaediaFocus(null);
        }}
        hero={hero}
        bloodMageUnlocked={bloodMageUnlocked}
        mapGrid={activeMapGrid}
        fogGrid={fogGrid}
        heroPos={heroPos}
        entities={entities}
        activeMapId={activeMapId}
        worldMapGrid={mapGrid}
        worldFogGrid={
          activeMapId === 'world' ? fogGrid : inactiveWorldMapRef.current.fogGrid
        }
        worldHeroPos={
          activeMapId === 'world' ? heroPos : inactiveWorldMapRef.current.heroPos
        }
        greeceMapGrid={greeceMapGrid}
        greeceFogGrid={
          activeMapId === 'ancient_greece' ? fogGrid : inactiveGreeceMapRef.current.fogGrid
        }
        greeceHeroPos={
          activeMapId === 'ancient_greece' ? heroPos : inactiveGreeceMapRef.current.heroPos
        }
        onChangeArchetype={handleChangeArchetype}
        onSelectAscension={handleSelectAscension}
        onToggleInheritedSkill={handleToggleInheritedSkill}
        onSetEchoSlot={handleSetEchoSlot}
        onToggleActiveSkill={handleToggleActiveSkill}
        onUpgradeSkillSoulRank={handleUpgradeSkillSoulRank}
        onApplySkillLoadout={handleApplySkillLoadout}
        onForgeCustomSpell={handleForgeCustomSpell}
        onUnlockSpecialisation={handleUnlockSpecialisation}
        onEquipSpecialisation={handleEquipSpecialisation}
        onSelectMonkMastery={handleSelectMonkMastery}
        onSelectSwordDancerMastery={handleSelectSwordDancerMastery}
        onAssignEquipmentSlot={handleAssignEquipmentSlot}
        onSaveActivityLoadout={handleSaveActivityLoadout}
        onApplyActivityLoadout={handleApplyActivityLoadout}
        onSalvageLootItem={handleSalvageLootItem}
        forgeEndgame={forgeEndgame}
        activeStygianRift={activeStygianRift}
        inventoryCapacity={strongholdBonuses.inventoryCapacity}
        onForgeAndSocketRune={handleForgeAndSocketRune}
        onUnsocketRune={handleUnsocketRune}
        onUnlockSkillSupportSocket={handleUnlockSkillSupportSocket}
        onSocketSkillSupportRune={handleSocketSkillSupportRune}
        onToggleLoomNode={handleToggleLoomNode}
        onSocketHoroscope={handleSocketHoroscope}
        onResetAstralLoom={handleResetAstralLoom}
        onOpenTaweretGuide={() => {
          setPlayerScreenOpen(false);
          setShowTaweretModal(true);
        }}
        onOpenDeathsLedger={handleOpenDeathsLedger}
        onOpenStygianRift={handleOpenStygianRift}
        onEquipSpriteSkin={handleEquipSpriteSkin}
        onEquipCrownAccessory={handleEquipCrownAccessory}
        onEquipPet={handleEquipPet}
        onRenamePet={handleRenamePet}
        currentPort={currentPort}
        onSailToBiomePort={handleSailToBiomePort}
        onTeleportToTown={handleTeleportToTown}
        onChallengeBoss={handleChallengeBoss}
        onUseOverworldPotion={handleUseOverworldPotion}
        onUseConsumable={handleUseConsumable}
        onResumeRaid={handleResumeRaid}
        onSetRaidIntensity={handleSetRaidIntensity}
        onUnlockSubClass={handleUnlockSubClass}
        onClaimBounty={handleClaimBounty}
        onRefreshBounties={handleRefreshBounties}
        onPurchaseWorldEventReward={handlePurchaseWorldEventReward}
        onGrantStorePurchase={handleGrantStorePurchase}
        onRestoreStorePurchases={handleRestoreStorePurchases}
        encyclopaediaFocus={encyclopaediaFocus}
        onOpenEncyclopaedia={handleOpenEncyclopaedia}
        onInspectSkillInEncyclopaedia={handleInspectSkillInEncyclopaedia}
        onReturnFromEncyclopaedia={handleReturnFromEncyclopaedia}
        onClearEncyclopaediaFocus={handleClearEncyclopaediaFocus}
        onSaveDuelistDeckPreset={handleSaveDuelistDeckPreset}
        onSelectDuelistDeck={handleSelectDuelistDeck}
        onChallengeDuelist={handleChallengeDuelistFromPlayer}
        bountiesSubTabFocus={bountiesSubTabFocus}
        onManualSave={handleManualSaveFromPlayer}
        outerRealmProgress={outerRealmProgress}
        isDevRealmsUnlocked={Boolean(devSession)}
        onEnterOuterRealm={handleEnterOuterRealm}
        onEnterIcelandRealm={() => {
          setPlayerScreenOpen(false);
          soundFx.playObelisk();
          setActiveOuterRealmSanctuaryId('iceland');
        }}
        onOpenSoulReliquary={() => {
          setPlayerScreenOpen(false);
          soundFx.playUiConfirm();
          setShowSoulReliquaryModal(true);
        }}
        onTravelToThingvellir={() => {
          setPlayerScreenOpen(false);
          enterThemedZone('zone_iceland_thingvellir', {
            entryFromId: activeZoneInstance?.zoneId ?? activeTownArea?.town.id ?? null,
          });
        }}
        onChallengeImmortal={(immId) => {
          setPlayerScreenOpen(false);
          const resolvedId = resolveRealmIdFromImmortal(immId);
          if (resolvedId === 'atlantis') {
            const devModeActive = Boolean(
              devSessionRef.current && devSessionRef.current.expiresAt > Date.now()
            );
            const hasVisitedPortal = outerRealmProgressRef.current.attunedRealmIds.includes('atlantis');
            const hasBestedFirstEncounter =
              (heroRef.current.defeatedStandardRealms ?? []).includes('atlantis') ||
              (outerRealmProgressRef.current.defeatedStandardRealms ?? []).includes('atlantis');
            if (!devModeActive && (!hasVisitedPortal || !hasBestedFirstEncounter)) {
              soundFx.playLockedLatch();
              setWorldMessage(
                !hasVisitedPortal
                  ? 'Atlantis Throne Portal is locked. Travel to Ancient Greece in the open world and best Poseidon in his first encounter to unlock teleportation.'
                  : 'Atlantis Throne teleportation is sealed until you best Poseidon in his first encounter.'
              );
              return;
            }
            soundFx.playObelisk();
            setActiveOuterRealmSanctuaryId('atlantis');
            return;
          }
          if (resolvedId === 'iceland') {
            const devModeActive = Boolean(
              devSessionRef.current && devSessionRef.current.expiresAt > Date.now()
            );
            const icelandUnlocked = Boolean(
              heroRef.current.icelandRealmRoomUnlocked ||
                outerRealmProgressRef.current.icelandRealmRoomUnlocked
            );
            if (!devModeActive && !icelandUnlocked) {
              soundFx.playLockedLatch();
              setWorldMessage(
                'Iceland Glacial Caldera is sealed until all 17 Standard Realm Gods are bested.'
              );
              return;
            }
            soundFx.playObelisk();
            setActiveOuterRealmSanctuaryId('iceland');
            return;
          }
          handleEnterOuterRealm(resolvedId, 'overview');
        }}
        onOpenOptions={() => {
          setPlayerScreenOpen(false);
          setEncyclopaediaFocus(null);
          handleOpenOptionsModal('graphics');
        }}
        onOpenMultiplayer={() => {
          setPlayerScreenOpen(false);
          setEncyclopaediaFocus(null);
          handleOpenOptionsModal('network');
        }}
        currentBiome={currentBiome}
        subLocationLabel={
          activeGauntletFloor
            ? `Shattered Spire · Floor ${activeGauntletFloor.floor} (${activeGauntletFloor.blueprintName})`
            : activeTownArea
              ? `${activeTownArea.town.name} · Safe Sanctuary`
              : activeZoneInstance
                ? `${activeZoneInstance.def.actTitle} · ${activeZoneInstance.def.name} (${
                    isCampaignCompleted(hero) || activeZoneInstance.scaledCampaignComplete
                      ? `Scaled T${Math.min(12, Math.max(2, Math.round(hero.tier || 1) + 1))}`
                      : `T${activeZoneInstance.def.minTier}${
                          activeZoneInstance.def.maxTier > activeZoneInstance.def.minTier
                            ? `–${activeZoneInstance.def.maxTier}`
                            : ''
                        }`
                  })`
                : currentGreeceIsland
                  ? `${currentGreeceIsland.name} · T${currentGreeceIsland.tier}`
                  : undefined
        }
        primarySeasonalEvent={seasonalEventsState.primaryActiveEvent}
        claimableSeasonalQuestCount={countClaimableSeasonalQuests(
          hero,
          seasonalEventsState.activeEvents
        )}
        devModeActive={Boolean(devSession)}
        multiplayerLabel={
          mp.isConnected
            ? remotePresenceList.length > 1
              ? `${1 + remotePresenceList.length}P · Party`
              : remotePresence?.name
                ? `${1 + remotePresenceList.length}P · ${remotePresence.name}`
                : '2P Connected'
            : mp.mode === 'host' && mp.roomId
              ? mp.roomId
              : '3P Co-Op'
        }
        multiplayerConnected={mp.isConnected}
        activeTownName={activeGauntletFloor ? null : activeTownArea?.town.name ?? null}
        gauntletFloorHud={
          activeGauntletFloor
            ? {
                floor: activeGauntletFloor.floor,
                blueprintName: activeGauntletFloor.blueprintName,
                modifierLabel: activeGauntletFloor.modifier.shortTag,
                modifierAccentHex: activeGauntletFloor.modifier.accentHex,
                stairsUnlocked: Boolean(gauntletActiveRun?.stairsUnlocked),
                remainingFoes: activeGauntletFloor.entities.filter((e) => !e.defeated).length,
                guardianName: activeGauntletFloor.guardianName,
                isApexBossFloor: activeGauntletFloor.isApexBossFloor,
                onExitSpire: handleAbandonGauntletRun,
              }
            : null
        }
        themedZoneHud={
          !activeGauntletFloor && !activeTownArea && activeZoneInstance
            ? {
                zoneId: activeZoneInstance.zoneId,
                actTitle: activeZoneInstance.def.actTitle,
                zoneName: activeZoneInstance.def.name,
                subtitle: activeZoneInstance.def.subtitle,
                tierBadge:
                  isCampaignCompleted(hero) || activeZoneInstance.scaledCampaignComplete
                    ? `Scaled T${Math.min(12, Math.max(2, Math.round(hero.tier || 1) + 1))}`
                    : `T${activeZoneInstance.def.minTier}${
                        activeZoneInstance.def.maxTier > activeZoneInstance.def.minTier
                          ? `–${activeZoneInstance.def.maxTier}`
                          : ''
                      }`,
                accentHex: activeZoneInstance.def.accentHex,
                remainingFoes: activeZoneInstance.entities.filter((e) => !e.defeated).length,
                bossAlive: activeZoneInstance.entities.some((e) => !e.defeated && e.isBoss),
                championAlive: activeZoneInstance.entities.some(
                  (e) => !e.defeated && e.isRoamingChampion
                ),
                isPeaceful: Boolean(activeZoneInstance.def.isPeaceful),
                onOpenWaypoints: () => setShowZoneWaypointsModal(true),
                onReturnToTownHub: () => handleInteractTown(activeZoneInstance.def.townHubId),
                onResetZoneInstance: () =>
                  enterThemedZone(activeZoneInstance.zoneId, { forceFresh: true }),
              }
            : null
        }
        onOpenQuestLog={() => {
          soundFx.playUiConfirm();
          setFocusedQuestId(null);
          setIsQuestLogOpen(true);
        }}
        onOpenLeaderboards={() => {
          soundFx.playUiConfirm();
          setShowLeaderboardsModal(true);
        }}
        onOpenSeasonalHub={() => {
          soundFx.playUiConfirm();
          setShowSeasonalHubModal(true);
        }}
        onOpenDevMode={() => setShowDevModeModal(true)}
        onExitTown={!activeGauntletFloor && activeTownArea ? handleExitTown : undefined}
        onOpenTownWaystone={
          !activeGauntletFloor &&
          activeTownArea &&
          activeTownArea.town.id !== PALE_BASTION_REALM_ID &&
          activeTownArea.town.id !== ASTRAL_SPIRE_REALM_ID
            ? () => setShowTownWaystoneModal(true)
            : undefined
        }
        onExitToTitle={handleExitToTitle}
      />

      {/* OVERWORLD LANDMARK, SHRINE, TOWN, PEDDLER, CARAVAN & SHATTERED GAUNTLET MODALS */}
      {activeShrineModal && !activeCombatEntity && (
        <ShrineChoiceModal
          shrineLabel={activeShrineModal.label}
          nodeId={activeShrineModal.nodeId}
          hero={hero}
          shrineCooldownUntil={shrineNodeCooldowns[activeShrineModal.nodeId]}
          activeShrineBuffs={hero.activeShrineBuffs ?? {}}
          nowMs={dayNightNowMs}
          onActivateBlessing={handleActivateShrineBlessing}
          onClose={() => setActiveShrineModal(null)}
        />
      )}

      {activeTownInnModal && !activeCombatEntity && (
        <TownInnkeeperModal
          town={activeTownInnModal}
          hero={hero}
          onRestAtInn={handleRestAtTownInn}
          onClose={() => setActiveTownInnModal(null)}
        />
      )}

      {activeTownProvisionerModal && !activeCombatEntity && (
        <TownProvisionerModal
          town={activeTownProvisionerModal}
          hero={hero}
          onBuyTownItem={handleBuyTownItem}
          onOpenSpellShop={() => setActiveShopBiome(activeTownProvisionerModal.biomeId)}
          onClose={() => setActiveTownProvisionerModal(null)}
        />
      )}

      {showTownWaystoneModal && activeTownArea && !activeCombatEntity && (
        <TownWaystoneModal
          currentTown={activeTownArea.town}
          discoveredTownIds={hero.discoveredTownIds ?? []}
          onTeleportToTown={handleTeleportToTown}
          onExitToOverworld={handleExitTown}
          onOpenCampaignWaypoints={() => {
            setShowTownWaystoneModal(false);
            setShowZoneWaypointsModal(true);
          }}
          onClose={() => setShowTownWaystoneModal(false)}
        />
      )}

      {showZoneWaypointsModal && !activeCombatEntity && (
        <CampaignWaypointsModal
          hero={hero}
          devModeActive={Boolean(devSession)}
          activeZoneId={activeZoneInstance?.zoneId ?? null}
          activeTownId={activeTownArea?.town.id ?? null}
          discoveredZoneIds={hero.discoveredZoneIds ?? [DEFAULT_STARTING_ZONE_ID]}
          discoveredTownIds={hero.discoveredTownIds ?? ['town_londinium']}
          heroTier={hero.tier}
          heroLevel={hero.level}
          unlockedAct={hero.unlockedAct ?? 1}
          completedDungeonIds={hero.completedDungeonIds ?? []}
          acquiredProgressionKeys={hero.acquiredProgressionKeys ?? []}
          orinZodiacUnlocked={Boolean(hero.orinZodiacUnlocked)}
          icelandThingvellirUnlocked={Boolean(
            hero.icelandThingvellirUnlocked || hero.level >= ASCENSION_UNLOCK_LEVEL
          )}
          defeatedBossIds={hero.defeatedBossIds}
          onTravelToZone={(zId, forceFresh) => {
            const devModeActive = Boolean(
              devSessionRef.current && devSessionRef.current.expiresAt > Date.now()
            );
            const gate = checkTierTravelGate(heroRef.current, {
              targetZoneId: zId,
              devModeActive,
            });
            if (!gate.allowed) {
              soundFx.playHit();
              setWorldMessage(gate.blockedReason ?? 'Complete the preceding area quest & Tier first.');
              return;
            }
            enterThemedZone(zId, {
              entryFromId: activeZoneInstance?.zoneId ?? activeTownArea?.town.id ?? null,
              forceFresh,
            });
          }}
          onTravelToTown={handleTeleportToTown}
          onClose={() => setShowZoneWaypointsModal(false)}
        />
      )}

      {showPeddlerModal && wanderingMerchant && !activeCombatEntity && (
        <WanderingPeddlerModal
          merchant={wanderingMerchant}
          hero={hero}
          nowMs={dayNightNowMs}
          onBuyOffer={handleBuyPeddlerOffer}
          onClose={() => setShowPeddlerModal(false)}
        />
      )}

      {showCaravanModal && caravanAmbush && !activeCombatEntity && (
        <CaravanAmbushModal
          ambush={caravanAmbush}
          nowMs={dayNightNowMs}
          onStartAmbushWave={handleStartCaravanWave}
          onClose={() => setShowCaravanModal(false)}
        />
      )}

      {activeSummoningPadZoneId &&
        CAMPAIGN_ZONES_BY_ID[activeSummoningPadZoneId] &&
        !activeCombatEntity && (
          <ActSummoningPadModal
            zoneDef={CAMPAIGN_ZONES_BY_ID[activeSummoningPadZoneId]}
            hero={hero}
            activePadOccupant={hero.summoningPads?.[activeSummoningPadZoneId] ?? null}
            onSummonBoss={handleSummonBossOnPad}
            onSummonRaid={handleSummonRaidOnPad}
            onSetRaidIntensity={handleSetRaidIntensity}
            onFightOccupant={handleFightPadOccupant}
            onClose={() => setActiveSummoningPadZoneId(null)}
          />
        )}

      {showGauntletModal && !activeCombatEntity && (
        <ShatteredGauntletModal
          hero={hero}
          devModeActive={Boolean(devSession)}
          runState={gauntletActiveRun}
          onStartNewRun={handleStartGauntletRun}
          onFightCurrentFloor={() => handleFightGauntletFloor()}
          onChooseSanctuaryBoon={handleChooseSanctuaryBoon}
          onAbandonRun={handleAbandonGauntletRun}
          onClose={() => setShowGauntletModal(false)}
          onSaveActivityLoadout={handleSaveActivityLoadout}
          onApplyActivityLoadout={handleApplyActivityLoadout}
        />
      )}

      {/* ENDGAME STORY, STRONGHOLD, COLOSSEUM & STYGIAN RIFT MODALS */}
      <DeathsLedgerHadesModal
        isOpen={showDeathsLedgerModal && !activeCombatEntity}
        hero={hero}
        forgeEndgame={forgeEndgame}
        onClose={() => setShowDeathsLedgerModal(false)}
        onChallengeHades={handleChallengeHades}
      />

      <DeathsBastionQuestModal
        isOpen={showDeathsBastionModal && !activeCombatEntity}
        hero={hero}
        forgeEndgame={forgeEndgame}
        onClose={() => setShowDeathsBastionModal(false)}
        onClaimDeathsPaleSeal={handleClaimDeathsPaleSeal}
        onOpenDeathsLedger={() => setShowDeathsLedgerModal(true)}
      />

      <AquariusSpireQuestModal
        isOpen={showAquariusSpireModal && !activeCombatEntity}
        hero={hero}
        devModeActive={Boolean(devSession)}
        onClose={() => setShowAquariusSpireModal(false)}
        onClaimAquariusReward={handleClaimAquariusSpireReward}
        onEnterShatteredGauntlet={() => setShowGauntletModal(true)}
        onOpenConstellationWeb={() => openPlayerScreenAt('astral_web')}
      />

      <PaleBastionModal
        isOpen={showPaleBastionModal && !activeCombatEntity}
        initialTab={paleBastionInitialTab}
        hero={hero}
        forgeEndgame={forgeEndgame}
        onClose={() => setShowPaleBastionModal(false)}
        onCollectCrucible={handleCollectCrucible}
        onUpgradeWing={handleUpgradeStrongholdWing}
        onSelectAscension={handleSelectAscension}
        onRespecAscension={handleRespecAscension}
        onToggleItemAffixLock={handleToggleItemAffixLock}
        onCraftItemAffixes={handleCraftItemAffixes}
        onOpenEncyclopaedia={(articleId) => {
          setShowPaleBastionModal(false);
          handleOpenEncyclopaedia({
            tab: 'guide',
            articleId,
            returnTo: { label: 'Return to Bastion', closeToOverlay: true },
          });
        }}
      />

      <PaleBastionTrainingDummyModal
        isOpen={showTrainingDummyModal && !activeCombatEntity}
        hero={hero}
        forgeEndgame={forgeEndgame}
        initialConfig={lastTrainingConfig}
        onPreviewTargetChange={(targetType) =>
          setLastTrainingConfig((prev) => ({ ...prev, encounterType: targetType }))
        }
        onSummonEncounter={handleSummonTrainingEncounter}
        onClose={() => setShowTrainingDummyModal(false)}
      />

      {showAetherReliquaryModal && !activeCombatEntity && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm safe-area-modal-backdrop"
          onClick={() => setShowAetherReliquaryModal(false)}
        >
          <div
            className="w-full max-w-5xl max-h-[92dvh] flex flex-col rounded-xl bg-[#100D16] border border-rose-500/45 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#181120] border-b border-rose-500/30">
              <div className="min-w-0">
                <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-emerald-300/90">
                  The Pale Bastion · Wing of Famine
                </div>
                <h2 className="text-base sm:text-lg font-bold text-[#F6E2B3] truncate">
                  Aether Reliquary
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAetherReliquaryModal(false)}
                className="min-h-[40px] min-w-[40px] px-3 py-1.5 rounded-lg bg-[#23192D] hover:bg-[#2F213D] border border-rose-500/35 text-xs font-mono font-bold text-rose-100 cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-3 sm:p-5">
              <EventShopView
                hero={hero}
                onPurchaseWorldEventReward={handlePurchaseWorldEventReward}
                onOpenEncyclopaedia={(focus) => {
                  setShowAetherReliquaryModal(false);
                  handleOpenEncyclopaedia(focus);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {activeColosseumArenaId && !activeCombatEntity && (
        <ColosseumTournamentModal
          isOpen={true}
          hero={hero}
          forgeEndgame={forgeEndgame}
          focusedArenaId={activeColosseumArenaId}
          session={colosseumSession}
          onClose={() => setActiveColosseumArenaId(null)}
          onStartTournament={handleStartColosseumTournament}
          onFightCurrentRound={() => handleFightColosseumRound()}
          onSaveActivityLoadout={handleSaveActivityLoadout}
          onApplyActivityLoadout={handleApplyActivityLoadout}
        />
      )}

      <StygianRiftModal
        isOpen={showStygianRiftModal && !activeCombatEntity}
        hero={hero}
        rift={activeStygianRift}
        hadesDefeated={forgeEndgame.hadesDefeated}
        stygianRiftsClosed={forgeEndgame.stygianRiftsClosed}
        isAscended={Boolean(getEffectiveAscensionId(hero))}
        onClose={() => setShowStygianRiftModal(false)}
        onEnterRiftStage={handleEnterStygianRiftStage}
        onSaveActivityLoadout={handleSaveActivityLoadout}
        onApplyActivityLoadout={handleApplyActivityLoadout}
      />

      {activeOuterRealmSanctuaryId && !activeCombatEntity && (
        <RealmThroneRoomModal
          realmId={activeOuterRealmSanctuaryId}
          hero={hero}
          heroTier={hero.tier}
          heroLevel={hero.level}
          currentUid={cloudUser?.uid ?? null}
          outerRealmProgress={outerRealmProgress}
          defeatedStandardRealms={
            hero.defeatedStandardRealms ?? outerRealmProgress.defeatedStandardRealms ?? []
          }
          claimedRealmBlessings={
            hero.claimedRealmBlessings ?? outerRealmProgress.claimedRealmBlessings ?? []
          }
          isDevRealmsUnlocked={Boolean(devSession)}
          onClose={() => setActiveOuterRealmSanctuaryId(null)}
          onLaunchBattle={(immortalId, mode, rId) =>
            launchImmortalTrial(immortalId, { realmId: rId, mode })
          }
          onClaimRealmShrineBlessing={handleClaimRealmShrineBlessing}
          onOpenFullLeaderboards={(rId) => {
            setActiveOuterRealmSanctuaryId(null);
            setLeaderboardsInitialRealmId(rId);
            setShowLeaderboardsModal(true);
          }}
          onEnterCitadelSanctuary={(outerId) => {
            if (outerId === 'pale_bastion') {
              handleEnterPaleBastionRealm();
            } else if (outerId === 'astral_archive') {
              handleEnterAstralSpireRealm();
            }
          }}
          onSaveActivityLoadout={handleSaveActivityLoadout}
          onApplyActivityLoadout={handleApplyActivityLoadout}
        />
      )}

      {showSoulReliquaryModal && !activeCombatEntity && (
        <SoulReliquaryModal
          hero={hero}
          onClose={() => setShowSoulReliquaryModal(false)}
          onTravelToHellPortal={() => {
            setShowSoulReliquaryModal(false);
            soundFx.playObelisk();
            setActiveOuterRealmSanctuaryId('hell');
          }}
          onBeginNewGamePlus={handleBeginNewGamePlus}
          onReplayStoryScene={(sceneId) => {
            setShowSoulReliquaryModal(false);
            triggerStoryScene(sceneId, { force: true });
          }}
        />
      )}

      {showOrinModal && !activeCombatEntity && (
        <OrinStarBellModal
          hero={hero}
          onClose={() => setShowOrinModal(false)}
          onOpenZodiacLoom={() => {
            setShowOrinModal(false);
            openPlayerScreenAt('astral_web');
          }}
          onSailToAct10={() => {
            setShowOrinModal(false);
            handleTeleportToTown('town_vladivostok');
          }}
        />
      )}

      {showThingvellirRiftModal && !activeCombatEntity && (
        <ThingvellirRiftModal
          hero={hero}
          onClose={() => setShowThingvellirRiftModal(false)}
          onSelectAscension={handleSelectAscension}
          onTravelToAct11={() => {
            setShowThingvellirRiftModal(false);
            handleTeleportToTown('town_brattahlid');
          }}
        />
      )}

      {paleHarvestModalMode && !activeCombatEntity && (
        <PaleRidersHarvestModal
          mode={paleHarvestModalMode}
          hero={hero}
          onClose={() => setPaleHarvestModalMode(null)}
          onEnterHellBattle={() => {
            setPaleHarvestModalMode(null);
            soundFx.playObelisk();
            setActiveOuterRealmSanctuaryId('hell');
          }}
          onBeginNewGamePlus={handleBeginNewGamePlus}
        />
      )}

      {activeStorySceneId && !activeCombatEntity && (
        <PaleHarvestSceneModal
          sceneId={activeStorySceneId}
          hero={hero}
          onClose={() => setActiveStorySceneId(null)}
          onOpenZodiacLoom={() => openPlayerScreenAt('astral_web')}
          onOpenThingvellirRift={() => {
            enterThemedZone('zone_iceland_thingvellir', {
              entryFromId: activeZoneInstance?.zoneId ?? activeTownArea?.town.id ?? null,
            });
          }}
          onEnterHellBattle={() => {
            soundFx.playObelisk();
            setActiveOuterRealmSanctuaryId('hell');
          }}
          onBeginNewGamePlus={handleBeginNewGamePlus}
          onOpenWorldAtlas={() => openPlayerScreenAt('atlas')}
        />
      )}

      {showIcelandUnlockBanner && !activeCombatEntity && (
        <div
          className="fixed inset-x-0 top-[max(5.75rem,calc(env(safe-area-inset-top)+5.1rem))] sm:top-24 z-[60] flex justify-center px-3 pointer-events-none"
          role="status"
          aria-live="polite"
        >
          <div className="pointer-events-auto w-full max-w-2xl rounded-xl border-2 border-sky-300/85 bg-gradient-to-r from-[#071526]/95 via-[#0E1E38]/95 to-[#24160A]/95 shadow-2xl p-3.5 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="space-y-0.5 text-center sm:text-left">
              <p className="text-[10px] font-mono uppercase tracking-[0.18em] text-amber-300 font-bold">
                ⚡ World Event Unlocked · 17/17 Standard Realm Gods Bested
              </p>
              <p className="text-sm sm:text-base font-display font-bold text-white">
                Iceland · Glacial Caldera Throne Room Unsealed!
              </p>
              <p className="text-xs text-sky-100/90">
                Thor awaits in the storm-lit caldera — claim his +5% All Core Stats Shrine and
                challenge him at Tier 10 for Mjölnir!
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setShowIcelandUnlockBanner(false);
                  soundFx.playObelisk();
                  setActiveOuterRealmSanctuaryId('iceland');
                }}
                className="min-h-[44px] px-4 py-2 rounded-lg bg-gradient-to-r from-sky-400 via-indigo-400 to-amber-400 hover:brightness-110 text-[#070B12] font-bold text-xs cursor-pointer shadow-lg"
              >
                Enter Iceland Throne
              </button>
              <button
                type="button"
                onClick={() => setShowIcelandUnlockBanner(false)}
                className="min-h-[44px] px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 font-semibold text-xs cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {showLeaderboardsModal && !activeCombatEntity && (
        <LeaderboardsModal
          isOpen={showLeaderboardsModal}
          initialRealmId={leaderboardsInitialRealmId}
          hero={hero}
          currentUid={cloudUser?.uid ?? null}
          onClose={() => setShowLeaderboardsModal(false)}
          onEnterThroneRoom={(rId) => {
            setShowLeaderboardsModal(false);
            soundFx.playObelisk();
            setActiveOuterRealmSanctuaryId(rId);
          }}
        />
      )}

      {pendingLeaderboardNamePrompt && !activeCombatEntity && (
        <CharacterNamePromptModal
          isOpen={true}
          initialName={hero.name}
          realmName={pendingLeaderboardNamePrompt.realmName}
          damageScore={pendingLeaderboardNamePrompt.damage}
          onCancel={() => setPendingLeaderboardNamePrompt(null)}
          onConfirmName={(validName) => {
            const prompt = pendingLeaderboardNamePrompt;
            setPendingLeaderboardNamePrompt(null);
            handleRenameHero(validName);
            const curHero = heroRef.current;
            void submitRealmDamageScore({
              realmId: prompt.realmId,
              uid: cloudUserRef.current?.uid ?? null,
              characterName: validName,
              classId: curHero.archetype,
              ascensionId: getEffectiveAscensionId(curHero),
              tier: curHero.tier,
              maxDamage: prompt.damage,
              turnsSurvived: prompt.turnsSurvived,
            }).then((res) => {
              if (res.isNewPersonalBest) {
                combatAudio.playDamagePushRecord();
              }
            });
          }}
        />
      )}

      {/* LAYER 3: Full-Screen Turn-Based Combat Arena */}
      {activeCombatEntity && (
        <div
          className="fixed inset-0 z-40 bg-[#070A10] overflow-hidden flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label="Turn-Based Combat Arena"
        >
          <div className="w-full h-full flex-1 flex flex-col">
            <CombatArena
              key={`${activeCombatEntity.id}:${coopSession?.mode ?? 'solo'}:${coopSession?.battleId ?? ''}`}
              hero={hero}
              entity={activeCombatEntity}
              forgeEndgame={forgeEndgame}
              outerRealmProgress={outerRealmProgress}
              carryover={
                activeCombatEntity.id.startsWith('gauntlet-')
                  ? gauntletActiveRun?.carryover ?? null
                  : activeCombatEntity.isDungeonEncounter
                  ? dungeonCarryover
                  : null
              }
              customEnemyTemplate={customCombatTemplate}
              activeWeather={activeWeather}
              activeWorldHazard={activeWorldHazard}
              timeOfDay={timeOfDay}
              reinforcements={activeCombatReinforcements}
              coopConfig={
                coopSession
                  ? ({
                      battleId: coopSession.battleId,
                      mode: coopSession.mode,
                      localRole: coopSession.localRole,
                      localPeerId: mp.localPeerId,
                      remotePeerId:
                        coopSession.partnerPeerId ?? mp.connectedPeerId ?? remotePresence?.peerId ?? null,
                      partnerHero: coopSession.partnerHero,
                      partner2PeerId: coopSession.partner2PeerId ?? null,
                      partner2Hero: coopSession.partner2Hero ?? null,
                      enemyMaxHpOverride: coopSession.enemyMaxHpOverride,
                      initialEnemyHp: coopSession.initialEnemyHp,
                      incomingSync: coopSession.incomingSync,
                      incomingGuestAction: coopSession.incomingGuestAction,
                      incomingSummonSync: coopSession.incomingSummonSync,
                      incomingAggroReset: coopSession.incomingAggroReset,
                      partnerDisconnected: coopSession.partnerDisconnected,
                      partner2Disconnected: coopSession.partner2Disconnected,
                      onHostSyncState: handleHostSyncCombatState,
                      onGuestSendAction: handleGuestSendCombatAction,
                      onSendSummonSync: handleSendCoopSummonSync,
                      onBroadcastDeathAggroReset: handleBroadcastDeathAggroReset,
                      onClearGuestAction: handleClearGuestCombatAction,
                    } satisfies CombatArenaCoopConfig)
                  : undefined
              }
              onRecentCastsChange={handleUpdateRecentCasts}
              onOpenLogOverlay={(snapshot) => {
                setActiveBattleSnapshot(snapshot);
                setLogOverlayTab('battle');
                setLogOverlayOpen(true);
              }}
              onSyncActiveBattle={(snapshot) => setActiveBattleSnapshot(snapshot)}
              onCombatLogStreamEntry={handleCombatLogStreamEntry}
              onBattleArchiveReady={(archive) => setLastBattleArchive(archive)}
              onVictory={handleCombatVictory}
              onDefeat={handleCombatDefeat}
              onFlee={handleCombatFlee}
              onEchoTriggered={handleEchoTriggered}
              onRaidProgressUpdate={handleRaidProgressUpdate}
              onUseBattleConsumable={handleUseBattleConsumable}
              onClaimRealmShrineBlessing={handleClaimRealmShrineBlessing}
              trainingConfig={activeTrainingConfig}
              onTrainingEnd={handleTrainingEnd}
              onInspectEncyclopaedia={(focus, returnLabel) =>
                handleOpenEncyclopaedia({
                  ...focus,
                  returnTo: {
                    label: returnLabel ?? 'Combat',
                    closeToOverlay: true,
                  },
                })
              }
            />
          </div>
        </div>
      )}

      {/* Immersive 64-Bit Maritime Helm Lockout Warning Prompt */}
      {maritimeWarning && (
        <div
          className="fixed inset-0 z-50 bg-[#05070C]/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMaritimeWarning(null);
          }}
          role="alertdialog"
          aria-modal="true"
          aria-label="Helm Navigation Locked"
        >
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto rpg-frame-bronze rounded-xl p-5 sm:p-6 space-y-4 shadow-2xl border-2 border-amber-500/60">
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-lg bg-amber-950/60 border-2 border-amber-400/70 flex items-center justify-center shrink-0">
                <PixelShieldAlertIcon className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-mono uppercase tracking-widest text-amber-300 font-bold">
                  Helm Navigation Locked
                </p>
                <h3 className="text-lg font-display font-bold text-[#F6E2B3] leading-snug mt-0.5">
                  Treacherous Waters: {maritimeWarning.destPort.countryLabel}
                </h3>
              </div>
            </div>

            <div className="rpg-panel-recessed rounded-lg p-3.5 space-y-2 text-xs text-[#CBD5E1] leading-relaxed">
              <p>
                The sea-lanes toward{' '}
                <strong className="text-[#F6E2B3]">{maritimeWarning.destPort.name}</strong> sweep into{' '}
                <strong className="text-amber-300">
                  Tier {maritimeWarning.gate.requiredMinTier}+ waters
                </strong>{' '}
                — too treacherous for your current{' '}
                <strong className="text-[#38BDF8]">Tier {maritimeWarning.gate.heroTier}</strong> standing.
              </p>
              <div className="pt-2 border-t border-white/10 grid grid-cols-2 gap-2 font-mono text-[11px] tabular-nums">
                <div>
                  <span className="text-[#8892A0] block">Current Helm Limit</span>
                  <span className="text-[#38BDF8] font-bold">
                    Up to Tier {maritimeWarning.gate.maxAllowedTier}
                  </span>
                </div>
                <div>
                  <span className="text-[#8892A0] block">Required Rank</span>
                  <span className="text-amber-300 font-bold">
                    Hero Tier {maritimeWarning.gate.requiredHeroTierToUnlock}+
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMaritimeWarning(null)}
              className="w-full min-h-[44px] py-2.5 rounded-lg rpg-btn-bronze text-sm font-bold text-[#0D1017] cursor-pointer"
            >
              Hold Helm &amp; Chart Closer Shores
            </button>
          </div>
        </div>
      )}

      {/* Full-Screen Chronicle Log & Last Battle History Archive Overlay */}
      <LogArchiveOverlay
        isOpen={logOverlayOpen}
        onClose={() => setLogOverlayOpen(false)}
        defaultTab={logOverlayTab}
        liveFeed={liveFeed}
        petTameLogs={hero.petTameLogs ?? []}
        lastBattle={lastBattleArchive}
        activeBattle={activeCombatEntity ? activeBattleSnapshot : null}
        onClearFeed={() => setLiveFeed([])}
      />

      {devModeModalElement}
    </div>
  );
}
