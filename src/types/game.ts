import { ArchetypeId, ElementType, StatusEffectId } from '../data/classData';
import { BiomeId, TileType } from '../data/worldData';
import { SpriteKey } from '../utils/pixelSprites';
import { FactionId } from '../data/factionData';
import type { ConsumableDrops } from '../data/lootData';
import type { ImmortalId } from '../data/realmImmortalData';

export type { ArchetypeId, ConsumableDrops };

export const FOUNTAIN_COOLDOWN_MS = 45_000;

export type HeroSpriteSkinId =
  | 'class_default'
  | 'warrior_t1_conscript'
  | 'warrior_t2_hoplite'
  | 'warrior_t3_vanguard'
  | 'warrior_t4_centurion'
  | 'warrior_t5_mandate'
  | 'warrior_t6_spartan'
  | 'warrior_t7_berserker'
  | 'warrior_t8_paladin'
  | 'warrior_t9_conqueror'
  | 'warrior_t10_deicide'
  | 'mage_t1_scribe'
  | 'mage_t2_starreader'
  | 'mage_t3_hierophant'
  | 'mage_t4_invoker'
  | 'mage_t5_archon'
  | 'mage_t6_chronomancer'
  | 'mage_t7_astral_weaver'
  | 'mage_t8_calamity'
  | 'mage_t9_celestial'
  | 'mage_t10_pangaean'
  | 'rogue_t1_pathfinder'
  | 'rogue_t2_jaguar'
  | 'rogue_t3_hashashin'
  | 'rogue_t4_runner'
  | 'rogue_t5_nightblade'
  | 'rogue_t6_shinobi'
  | 'rogue_t7_corsair'
  | 'rogue_t8_phantom'
  | 'rogue_t9_reaper'
  | 'rogue_t10_eclipse'
  | 'warden_t1_grovekeeper'
  | 'warden_t2_beastcaller'
  | 'warden_t3_spiritbinder'
  | 'warden_t4_packlord'
  | 'warden_t5_worldtree'
  | 'warden_t6_hydra_tamer'
  | 'warden_t7_dragon_bonded'
  | 'warden_t8_titan_caller'
  | 'warden_t9_primordial_druid'
  | 'warden_t10_gaia_avatar'
  | 'blood_mage_t1_acolyte'
  | 'blood_mage_t2_initiate'
  | 'blood_mage_t3_crimson_adept'
  | 'blood_mage_t4_sanguine_scholar'
  | 'blood_mage_t5_hematic_binder'
  | 'blood_mage_t6_vesper_mage'
  | 'blood_mage_t7_sanguimancer'
  | 'blood_mage_t8_hemomancer'
  | 'blood_mage_t9_revenant_lord'
  | 'blood_mage_t10_nosferatu_archon'
  | 'blood_mage_t10_count'
  | 'shadowmancer_t1_acolyte'
  | 'shadowmancer_t2_spectral_adept'
  | 'shadowmancer_t3_wraithblade'
  | 'shadowmancer_t4_umbral_conjurer'
  | 'shadowmancer_t5_duskweaver'
  | 'shadowmancer_t6_phantom_reaver'
  | 'shadowmancer_t7_voidcaller'
  | 'shadowmancer_t8_nether_sovereign'
  | 'shadowmancer_t9_abyssal_archon'
  | 'shadowmancer_t10_astral_shadowlord'
  | 'monk_t1_initiate'
  | 'monk_t2_iron_palm'
  | 'monk_t3_jade_acolyte'
  | 'monk_t4_tempest_disciple'
  | 'monk_t5_storm_arhat'
  | 'monk_t6_thunder_fist'
  | 'monk_t7_vajra_mystic'
  | 'monk_t8_celestial_sifu'
  | 'monk_t9_astral_bodhisattva'
  | 'monk_t10_nirvana_sovereign'
  | 'sword_dancer_t1_initiate'
  | 'sword_dancer_t2_sand_blade'
  | 'sword_dancer_t3_cantor'
  | 'sword_dancer_t4_blade_dancer'
  | 'sword_dancer_t5_star_fencer'
  | 'sword_dancer_t6_eclipse'
  | 'sword_dancer_t7_duelist'
  | 'sword_dancer_t8_astral'
  | 'sword_dancer_t9_star_forged'
  | 'sword_dancer_t10_ansei'
  | 'exorcist_t1_hedge_initiate'
  | 'exorcist_t2_salt_circle_acolyte'
  | 'exorcist_t3_reliquary_binder'
  | 'exorcist_t4_hexbreaker'
  | 'exorcist_t5_sigil_warden'
  | 'exorcist_t6_inquisitor_of_ash'
  | 'exorcist_t7_hellfire_exorcist'
  | 'exorcist_t8_covenant_arbiter'
  | 'exorcist_t9_arch_banisher'
  | 'exorcist_t10_sovereign_of_the_veil'
  | 'exorcist_grace_t10_seraph_arbiter'
  | 'exorcist_damnation_t10_hellbrand_sovereign'
  | 'skald_t1_rhymer'
  | 'skald_t2_chanter'
  | 'skald_t3_skald'
  | 'skald_t4_drum_bearer'
  | 'skald_t5_runesinger'
  | 'skald_t6_battle_skald'
  | 'skald_t7_saga_weaver'
  | 'skald_t8_storm_chanter'
  | 'skald_t9_high_skald'
  | 'skald_t10_master_skald'
  | 'regalia_t6_starforged_diadem'
  | 'regalia_t7_wyrmscale_sovereign'
  | 'regalia_t8_forge_lord'
  | 'regalia_t9_chancton_stag'
  | 'regalia_t10_pendragon_aureole'
  | 'regalia_t10_pangaea_ascendant'
  | 'gilgamesh'
  | 'jaguar_avatar'
  | 'vajra_ascendant'
  | 'jade_general'
  | 'bronze_colossus'
  | 'duat_herald'
  | 'duelist_avalon_herald'
  | 'duelist_imperial_tactician'
  | 'duelist_obsidian_oracle'
  | 'duelist_duat_croupier'
  | 'duelist_celestial_master'
  | 'duelist_dreamtime_sovereign'
  | 'greece_spartan_hoplite'
  | 'greece_athenian_strategos'
  | 'greece_delphic_oracle'
  | 'greece_nemean_champion'
  | 'peddler_highland_ranger'
  | 'peddler_alpine_templar'
  | 'peddler_venetian_masquerade'
  | 'peddler_valkyrie_skald'
  | 'peddler_wallachian_voivode'
  | 'hades_pale_reaper'
  | 'rift_stygian_harbinger'
  | 'store_gilded_sovereign'
  | 'store_astral_starknight'
  | 'store_crimson_eclipse_warlord'
  | 'store_celestial_archsage'
  | 'store_obsidian_voidstrider'
  | 'store_sunforged_valkyrie';

export type CrownAccessoryId =
  | 'none'
  | 'vfx_cape_crimson'
  | 'vfx_cape_shadow'
  | 'vfx_cape_sovereign'
  | 'vfx_particles_stardust'
  | 'vfx_particles_ember'
  | 'vfx_particles_awakening'
  | 't6_starforged_circlet'
  | 't7_wyrmcrest_horns'
  | 't8_forge_laurel'
  | 't9_chancton_antlers'
  | 't10_pendragon_crown'
  | 't10_gaia_halo'
  | 'duelist_card_crest'
  | 'duelist_crimson_beret'
  | 'duelist_jade_plume'
  | 'duelist_scarab_circlet'
  | 'duelist_tengu_crest'
  | 'duelist_astral_tiara';

export type EquipmentSlot =
  | 'Weapon'
  | 'Off-Hand'
  | 'Helmet'
  | 'Armor'
  | 'Legs'
  | 'Feet'
  | 'Amulet';

export type WeaponHandedness = 'one_handed' | 'two_handed';
export type MonkStanceId = 'tiger' | 'crane' | 'turtle';
export type MonkMasteryBranchId = 'tempest_striker' | 'iron_lotus' | 'astral_ascetic';
export type SwordDancerMasteryBranchId = 'first_rank_ansei' | 'aegis_sword_saint' | 'shatter_edge_ascendant';
export type RealmAffinity = 'arid' | 'coastal' | 'alpine' | 'forest' | 'underworld';
export type DruidFormId = 'bear' | 'dire_wolf' | 'storm_eagle';

export type ClassAscensionId =
  | 'warden_spirit'
  | 'warden_druid'
  | 'warrior_dreadnought'
  | 'warrior_berserker'
  | 'mage_astral_omnimancer'
  | 'mage_shadow_weaver'
  | 'rogue_nightblade'
  | 'rogue_crimson_duelist'
  | 'shadowmancer_necro_sovereign'
  | 'shadowmancer_void_channeler'
  | 'monk_eight_limb'
  | 'monk_astral'
  | 'sword_dancer_master_ansei'
  | 'sword_dancer_astral'
  | 'blood_mage_elder'
  | 'blood_mage_ward_mage'
  | 'blood_mage_crimson_lord'
  | 'blood_mage_reaver'
  | 'exorcist_grace'
  | 'exorcist_damnation'
  | 'skald_harmonic'
  | 'skald_iron_horn';

export type RiftMutatorId =
  | 'crimson_tithe'
  | 'iron_bastion'
  | 'accelerated_tempo'
  | 'sanguine_frenzy'
  | 'void_decay';

export type LootRarity =
  | 'Basic'
  | 'Standard'
  | 'Advanced'
  | 'Legendary'
  | 'Ornate'
  | 'Mythic';

export interface LootStatTemplate {
  atk: number;
  mag: number;
  def: number;
  spd: number;
  crit: number;
  hpBonus?: number;
  wardBonus?: number;
  resBonus?: number;
  resourceBonus?: number;
  viewDistanceBonusPct?: number;
}

export type MythicUniqueId =
  | 'the_phlebotomists_ledger'
  | 'heart_of_the_weeping_martyr'
  | 'gjallars_broken_reed'
  | 'banner_of_the_mute_jarl'
  | 'skofnungs_tuning_peg';

export interface MythicCombatMod {
  realmAffinity?: RealmAffinity;
  realmBonusMultPct?: number;
  elementBonus?: ElementType;
  bonusPct?: number;
  synergyBonus?: number;
  critBonus?: number;
  resourceOnAttack?: number;
  bossDmgBonusPct?: number;
  incomingDmgReducePct?: number;
  wardShieldPct?: number;
  wardBonus?: number;
  resistancePct?: number;
  summonPowerPct?: number;
  lifestealPct?: number;
  echoStrikeChance?: number;
  echoStrikeMultPct?: number;
  cheatDeathWardPct?: number;
  wardRegenPct?: number;
  thornsReflectPct?: number;
  wardPiercePct?: number;
  freeSkillChance?: number;
  elementalProc?: { element: ElementType; chance: number; powerPct: number };
  statusOnHit?: { id: StatusEffectId; chance: number };
  // Class-altering Mythic Playstyle Niches (All 8 Classes)
  warriorArmorToAtkPct?: number;
  warriorGuardCounterPct?: number;
  warriorPoiseOverflowCritBonus?: number;
  warriorDualWieldBonusStrikePct?: number;
  mageKeepSynergyPrimer?: boolean;
  mageManaSurgeScalingPct?: number;
  mageMultiElementEchoPct?: number;
  rogueCritDotExtendTurns?: number;
  rogueStealthDoubleVolley?: boolean;
  rogueDodgeBackstabPct?: number;
  wardenBonusSummonSlot?: number;
  wardenPackCommandOnSkillChance?: number;
  wardenWardDetonationPct?: number;
  revenantOverhealToWardPct?: number;
  revenantBloodFrenzyMaxPct?: number;
  revenantSoulShieldPct?: number;
  shadowmancerBonusComboPerSkill?: number;
  shadowmancerFinisherRetainStacks?: number;
  shadowmancerMirrorWraithPct?: number;
  monkDoubleFlowOnShift?: boolean;
  monkShiftFreeStrikeMultPct?: number;
  monkStanceFlowLoopPct?: number;
  swordDancerBonusSpiritBladeCap?: number;
  swordDancerDefendUnleashesBlades?: boolean;
  swordDancerSpiritTriggerPct?: number;
  bloodMageHpCastAmplifyPct?: number;
  omnimancerTriStatStrikePct?: number;
  skaldSongPowerPct?: number;
  ultraAscensionEffectId?: ClassAscensionId;
  mythicUniqueId?: MythicUniqueId;
}

export interface LootItemTemplate {
  templateId: string;
  name: string;
  slot: EquipmentSlot;
  weaponHandedness?: WeaponHandedness;
  weaponType?: 'wand' | 'quarterstaff' | 'bow' | 'crossbow' | 'quiver';
  rarity: LootRarity;
  minTier?: number;
  allowedClasses?: ArchetypeId[];
  realmAffinity?: RealmAffinity;
  icon: SpriteKey;
  lore: string;
  baseStats: LootStatTemplate;
  sourceEnemyIds?: string[];
  biome?: BiomeId;
  isRaidGear?: boolean;
  isRaidMythic?: boolean;
  isUltraMythic?: boolean;
  isMythicUnique?: boolean;
  mythicUniqueId?: MythicUniqueId;
  raidBossId?: string;
  isDungeonGear?: boolean;
  dungeonTheme?: string;
  isWorldEventGear?: boolean;
  bossDropOnly?: {
    bossId: string;
    bossName: string;
    dropRatePct: number;
  };
  mythicAbility?: {
    type: 'skill_altering' | 'stat_surge';
    title: string;
    description: string;
  };
  ascensionSynergy?: {
    ascensionId: ClassAscensionId;
    ascensionName: string;
    description: string;
  };
  mythicMod?: MythicCombatMod;
}

export type AffixSlotKind = 'prefix' | 'suffix';

export type ItemAffixStatKey =
  | 'flatSpellDmg'
  | 'flatWeaponDmg'
  | 'maxHp'
  | 'maxWard'
  | 'elementalPct'
  | 'bleedDotPct'
  | 'minionPowerPct'
  | 'attackCastSpdPct'
  | 'critChancePct'
  | 'critMultPct'
  | 'cooldownRecoveryPct'
  | 'dodgeParryPct'
  | 'onHitRecovery'
  | 'statusResistPct'
  // Expanded Prefix depth (trade-offs, conditional damage, penetration)
  | 'overchargedMagTradeoff'
  | 'berserkAtkTradeoff'
  | 'bastionWardTradeoff'
  | 'dmgVsBleedingPct'
  | 'dmgVsBurningPct'
  | 'dmgVsCursedPct'
  | 'armorResPiercePct'
  // Expanded Suffix depth (execution, ward synergy, combat triggers)
  | 'executeLowHpPct'
  | 'dmgAtHighWardPct'
  | 'resourceOnHit'
  | 'wardOnParryBlock'
  | 'siphonOnKillPct';

export type ItemAffixTradeoffKey = 'maxHpPct' | 'defPct' | 'spdPct';

export interface ItemAffixRoll {
  id: string;
  kind: AffixSlotKind;
  statKey: ItemAffixStatKey;
  name: string;
  tier: number;
  value: number;
  minRoll: number;
  maxRoll: number;
  unit: '' | '%';
  locked?: boolean;
  tradeoffStatKey?: ItemAffixTradeoffKey;
  tradeoffValue?: number;
  tradeoffLabel?: string;
  mechanicHint?: string;
}

export type SupportRuneId =
  | 'echoing_cascade'
  | 'sanguine_overload'
  | 'vanguard_retaliation'
  | 'soul_tether_link'
  | 'rift_piercing'
  | 'reactive_trigger';

export interface SkillSupportSocketState {
  unlockedSockets: number; // 1..3
  runes: (SupportRuneId | null)[];
}

export type AstralKeystoneId =
  | 'glass_astral_cannon'
  | 'ironclad_bastion'
  | 'avatar_of_the_swarm'
  | 'hemorrhagic_pact'
  | 'vanguard_ignition'
  | 'twin_resonance'
  | 'tidal_sanctuary'
  | 'sovereign_heart'
  | 'aegis_equilibrium'
  | 'prism_conduit'
  | 'starbow_precision'
  | 'astral_dreamtide';

export type AstralMajorBlessingId =
  | 'aries_crimson_crest'
  | 'taurus_earthen_aegis'
  | 'gemini_chrono_spark'
  | 'cancer_lunar_tide'
  | 'leo_solar_flare'
  | 'libra_scales_of_repose'
  | 'virgo_astral_prism'
  | 'scorpio_venomed_stinger'
  | 'sagittarius_starfall_quiver'
  | 'capricorn_pack_frenzy'
  | 'aquarius_tidal_conduit'
  | 'pisces_veil_resonance';

export type AstralGlyphId =
  | 'glyph_of_nova'
  | 'glyph_of_bastion'
  | 'glyph_of_pack'
  | 'glyph_of_hemorrhage'
  | 'glyph_of_chronos';

export interface AstralConstellationState {
  unlockedNodeIds: string[];
  socketedGlyphs: Record<string, AstralGlyphId | null>;
  glyphLevels: Partial<Record<AstralGlyphId, number>>;
  unlockedGlyphIds: AstralGlyphId[];
}

export interface LootItemInstance {
  instanceId: string;
  templateId: string;
  rarity?: LootRarity;
  rarityRollPct?: number;
  dropBiome?: BiomeId;
  dropZoneId?: string;
  affixes?: ItemAffixRoll[];
  acquiredAtTurnOrTime: number;
}

export type RaidConsumableTier = 5 | 6 | 7 | 8 | 9 | 10;

export type RaidIntensity = 'standard' | 'hardened' | 'mythic';

export interface PersistentRaidState {
  bossId: string;
  tier: number;
  level: number;
  raidIntensity?: RaidIntensity;
  currentHp: number;
  maxHp: number;
  currentShieldGateHp: number;
  maxShieldGateHp: number;
  brokenGateThresholds: number[];
  enrageStacks: number;
  damageEnrageStacks?: number;
  turnProgress: number;
  activeMinionHp: number;
  activeMinionMaxHp: number;
  activeMinionName: string | null;
  activeMinionSprite: string | null;
  attempts: number;
  totalDamageDealt: number;
  defeatedCount: number;
  lastUpdatedAt: number;
}

export interface BeelzebubReckoningResult {
  damageDealt: number;
  turnsSurvived: number;
  peakEnrage: number;
  xpGained: number;
  goldGained: number;
  soulsGained: number;
  reapedSoulsGained: number;
  droppedLoot: LootItemInstance[];
  droppedConsumables: ConsumableDrops;
  isNewRecord?: boolean;
  immortalId?: ImmortalId;
  immortalName?: string;
  realmName?: string;
  sealBroken?: boolean;
  sealJustBroken?: boolean;
  sealThreshold?: number;
  bestDamage?: number;
}

export type CombatInitiativeMode = 'first_strike' | 'ambushed' | 'neutral';

export type MobAiStance = 'static' | 'breathe' | 'patrol' | 'prowl';

export type SkillTargetingMode = 'single' | 'cleave' | 'aoe' | 'multi_hit' | 'chain';

export interface RoamingEntity {
  id: string;
  enemyId: string;
  sprite: SpriteKey;
  name: string;
  x: number;
  y: number;
  biome: BiomeId;
  tier: number;
  level: number;
  isBoss: boolean;
  isBossRuneSpawn?: boolean;
  isPadSummon?: boolean;
  summoningPadZoneId?: string;
  defeated: boolean;
  terrainTile?: TileType;
  isRaid?: boolean;
  raidTier?: number;
  raidIntensity?: RaidIntensity;
  raidState?: PersistentRaidState;
  isDungeonEncounter?: boolean;
  dungeonId?: string;
  dungeonName?: string;
  dungeonTheme?: string;
  dungeonWave?: number;
  dungeonTotalWaves?: number;
  dungeonWavePowerMult?: number;
  isWorldEvent?: boolean;
  worldEventId?: string;
  worldEventWeather?: string;
  worldEventCurrencyReward?: number;
  seasonalEventId?: string;
  seasonalCurrencyReward?: number;
  isRimeTouched?: boolean;
  seasonalRelicDropPool?: string[];
  jitterX?: number;
  jitterY?: number;
  aiStance?: MobAiStance;
  bobSpeed?: number;
  bobPhase?: number;
  idleDelayMs?: number;
  emergedAtMs?: number;
  spawnTime?: 'any' | 'day' | 'night';
  isBloodMoonBossSpawn?: boolean;
  isRiftAdd?: boolean;
  isRoamingChampion?: boolean;
  isAmbushSpawn?: boolean;
  isTerritorialGuard?: boolean;
  packId?: string;
  bonusLootMult?: number;
  combatInitiative?: CombatInitiativeMode;
  combatEngagementSource?: 'player_attack' | 'enemy_rush';
}

export interface SummonedPadOccupant {
  zoneId: string;
  kind: 'boss' | 'raid';
  enemyId: string;
  name: string;
  sprite: SpriteKey;
  tier: number;
  level: number;
  biome: BiomeId;
  raidIntensity?: RaidIntensity;
  summonedAt: number;
}

export interface GrindStats {
  totalSteps: number;
  enemiesSlain: number;
  synergiesDetonated: number;
  ancestralEchoesTriggered: number;
  damageDealtTotal: number;
  shrinesVisited: number;
  apepSlainCount: number;
  talosSlainCount: number;
  goldEarnedTotal: number;
  mapExploredPct: number;
}

export interface BountyQuest {
  id: string;
  title: string;
  biome: BiomeId;
  targetCount: number;
  currentCount: number;
  rewardSouls: number;
  completed: boolean;
}

export interface ClassGuildBuildQuestState {
  stepIndex: number;
  completedStepIds: string[];
}

export interface BuildGuideState {
  spokeToLondiniumForgeMaster: boolean;
  acceptedForgeBuildHelper: boolean;
  claimedForgeTiers: number[];
  byClass: Partial<Record<ArchetypeId, ClassGuildBuildQuestState>>;
}

export interface SeasonalEventHeroProgress {
  currency: number;
  totalEarnedCurrency?: number;
  questCounts: Record<string, number>;
  claimedQuestIds: string[];
  dailyResetDate?: string;
  dailyQuestCounts?: Record<string, number>;
  dailyClaimedQuestIds?: string[];
  claimedRewardIds: string[];
  lastBossSummonAt?: number;
  lastRaidSummonAt?: number;
}

export interface HeroBuildState {
  name: string;
  archetype: ArchetypeId;
  equippedSpriteSkin: HeroSpriteSkinId;
  classSpriteSkins?: Partial<Record<ArchetypeId, HeroSpriteSkinId>>;
  equippedCrownAccessory?: CrownAccessoryId;
  tier: number;
  level: number;
  xp: number;
  gold: number;
  souls: number;
  eventCurrency?: number;
  hudScale?: number;
  autoEquip?: boolean;
  salvageBelowRarity?: LootRarity | null;
  unlockedSubClasses: string[];
  buildGuide?: BuildGuideState;
  vanHelsingQuest?: {
    accepted: boolean;
    vampiresSlain: number;
    completed: boolean;
  };
  paleBastionQuest?: {
    accepted: boolean;
    spokeToDeath: boolean;
    visitedWings: boolean;
    visitedCrafting: boolean;
    ascensionTrialCompleted: boolean;
    completed: boolean;
  };
  spokenHorsemanQuestIds?: string[];
  astralSpireQuest?: {
    accepted: boolean;
    spokeToAquarius: boolean;
    visitedConstellation: boolean;
    visitedGauntlet: boolean;
    completed: boolean;
  };
  zoneQuests?: Record<
    string,
    {
      accepted: boolean;
      stage: number;
      progress: number;
      completed: boolean;
    }
  >;
  bounties?: BountyQuest[];
  faction?: FactionId;
  hp: number;
  maxHp: number;
  resource?: number;
  potions: number;
  manaPotions: number;
  manaPotionsDrunk?: number;
  energyPotions?: number;
  cleansingPotions?: number;
  torches?: number;
  viewDistancePotions?: number;
  bossRunes?: number;
  raidRunes?: number;
  torchBuffRemainingSec?: number;
  viewDistanceBuffRemainingSec?: number;
  openedChestIds?: string[];
  overworldAfflictions?: StatusEffectId[];
  raidConsumables?: Partial<Record<RaidConsumableTier, number>>;
  raidIntensity?: RaidIntensity;
  activeRaids?: Record<string, PersistentRaidState>;
  summoningPads?: Record<string, SummonedPadOccupant>;
  equippedSlots: Partial<Record<EquipmentSlot, string>>;
  lootInventory: LootItemInstance[];
  unlockedSpecialisationIds?: string[];
  equippedSpecialisationId?: string | null;
  ascensionId?: ClassAscensionId | null;
  classAscensions?: Partial<Record<ArchetypeId, ClassAscensionId | null>>;
  classMasteryNodes?: Partial<Record<ArchetypeId, Partial<Record<ClassAscensionId, Record<string, number>>>>>;
  druidForm?: DruidFormId | null;
  monkMasteryBranch?: MonkMasteryBranchId | null;
  swordDancerMasteryBranch?: SwordDancerMasteryBranchId | null;
  inheritedSkillIds: string[];
  equippedActiveSkillIds: string[];
  /** Soul Skill & Spell Leveling ranks (Rank 1–10) keyed by canonical skill ID (including Warden Beast Morph skills). */
  skillRanks?: Record<string, number>;
  recentCastSkillIds?: string[];
  lastUsedBattleConsumable?: 'health' | 'mana' | 'cleansing' | null;
  purchasedSkillIds?: string[];
  /** Dedicated Spell Crafting currency earned from victories, dungeons, and salvaging */
  arcaneVellum?: number;
  /** Crafted spells unlocked via Arcane Vellum */
  craftedSpellIds?: string[];
  /** Rare world-drop forging components for the 5-part Spell & Skill Forge */
  spellCraftParts?: Partial<Record<SpellCraftPartId, number>>;
  /** Custom 5-part forged Spells & Skills created by the player */
  customCraftedSpells?: CustomCraftedSpellRecipe[];
  classSkillLoadouts?: Record<ArchetypeId, string[]>;
  classEquipmentLoadouts?: Record<ArchetypeId, Partial<Record<EquipmentSlot, string>>>;
  defeatedBossIds: string[];
  activatedObeliskIds: string[];
  unlockedShrineIds: string[];
  lastUnlockedShrineId?: string;
  fountainCooldowns?: Record<string, number>;
  unlockedAchievementIds: string[];
  enemyKillCounts?: Record<string, number>;
  dungeonClears?: Record<string, number>;
  playtimeSeconds?: number;
  duelistDecks?: DuelistDeckPreset[];
  activeDuelistDeckId?: string;
  duelistWins?: Record<string, number>;
  unlockedDuelistCosmetics?: string[];
  temporaryDuelistBuffs?: DuelistTempBuff[];
  ownedPetIds?: string[];
  equippedPetId?: string | null;
  petCustomNames?: Record<string, string>;
  petTameLogs?: PetTameLogEntry[];
  activeShrineBuffs?: Partial<Record<ShrineBuffId, number>>;
  discoveredLoreObeliskIds?: string[];
  discoveredTownIds?: string[];
  discoveredZoneIds?: string[];
  unlockedMerchantSkins?: HeroSpriteSkinId[];
  ownedSupportRunes?: SupportRuneId[];
  skillSupportSockets?: Record<string, SkillSupportSocketState>;
  classSkillSupportLoadouts?: Partial<Record<ArchetypeId, Record<string, SkillSupportSocketState>>>;
  astralConstellation?: AstralConstellationState;
  classConstellationLoadouts?: Partial<Record<ArchetypeId, AstralConstellationState>>;
  gauntletHighestFloor?: number;
  gauntletActiveRun?: GauntletRunState | null;
  selectedGauntletMutators?: RiftMutatorId[];
  selectedStygianMutators?: RiftMutatorId[];
  deepestStygianRiftFloor?: number;
  dungeonCarryover?: CombatCarryoverSnapshot | null;
  bloodMageSelfBleed?: PersistedBloodMageSelfBleed | null;
  bestBeelzebubDamage?: number;
  defeatedStandardRealms?: string[];
  claimedRealmBlessings?: string[];
  icelandRealmRoomUnlocked?: boolean;
  premiumStore?: PremiumStoreEntitlements;
  taweretTutorial?: TaweretTutorialState;
  zodiacConstellation?: ZodiacConstellationState;
  classZodiacLoadouts?: Partial<Record<ArchetypeId, ZodiacConstellationState>>;
  zodiacAstralLoom?: ZodiacAstralLoomState;
  activityLoadouts?: Partial<Record<ActivityLoadoutId, ActivityLoadoutPreset>>;
  activeActivityLoadoutId?: ActivityLoadoutId | null;
  seasonalEventProgress?: Record<string, SeasonalEventHeroProgress>;
  unlockedTitles?: string[];
  equippedTitle?: string | null;
  unlockedBonusCards?: Record<string, number>;
  trackedQuestId?: string | null;
  // --- Master Game Design & Story Bible: The Pale Rider's Harvest ---
  unlockedAct?: number;
  unlockedSubZoneIds?: string[];
  completedDungeonIds?: string[];
  acquiredProgressionKeys?: string[];
  hiberniaTravelUnlocked?: boolean;
  orinZodiacUnlocked?: boolean;
  icelandThingvellirUnlocked?: boolean;
  soulReliquary?: StoryReliquaryState;
  paleRidersHarvestQuest?: PaleRidersHarvestState;
  seenStorySceneIds?: string[];
  newGamePlusCycle?: number;
  grind: GrindStats;
}

export interface HarvestedSoulRecord {
  act: number;
  realmId: string;
  bossId: string;
  bossName: string;
  soulName: string;
  harvestedAt: number;
}

export interface StoryReliquaryState {
  /** Total harvested divine/primordial souls inside The Pale Lantern (15 standard acts -> critical mass) */
  harvestedSouls: HarvestedSoulRecord[];
  /** Whether Beelzebub's ultimate fallen soul has been reaped */
  beelzebubSoulReaped?: boolean;
}

export interface PaleRidersHarvestState {
  /** Activated upon defeating The Rainbow Serpent at The Uluru Dreaming Arena in Act 16 */
  active: boolean;
  deathManifestedAtUluru?: boolean;
  hellUnsealed?: boolean;
  empoweredForBeelzebub?: boolean;
  beelzebubSlain?: boolean;
  completedAt?: number;
}

export type ActivityLoadoutId =
  | 'overworld_farming'
  | 'dungeon_gauntlet'
  | 'world_boss_raid'
  | 'pvp_duel';

export interface ActivityLoadoutPreset {
  id: ActivityLoadoutId;
  label: string;
  savedAt: number;
  archetype?: ArchetypeId;
  equippedSlots: Partial<Record<EquipmentSlot, string>>;
  equippedActiveSkillIds: string[];
  equippedPetId: string | null;
  activeDuelistDeckId: string | null;
  socketedHoroscopeIds?: (string | null)[];
}

export type ZodiacSignId =
  | 'aries'
  | 'taurus'
  | 'gemini'
  | 'cancer'
  | 'leo'
  | 'virgo'
  | 'libra'
  | 'scorpio'
  | 'sagittarius'
  | 'capricorn'
  | 'aquarius'
  | 'pisces';

export type AstralLoomDomainId = 'physical' | 'magic' | 'summon';

export interface ZodiacAstralLoomState {
  /** Unlocked node IDs: origin anchors, standard constellation stars, and Astral Keystones */
  unlockedNodeIds: string[];
  /** Collected Horoscope IDs owned by the hero */
  ownedHoroscopeIds: string[];
  /** Horoscopes slotted into unlocked Constellation Completion sockets (length up to 12) */
  socketedHoroscopeIds: (string | null)[];
  /** Bonus Astral Points migrated from legacy Zodiac Tree / Astral Keystones Web saves */
  migratedBonusPoints?: number;
  /** Flag ensuring legacy save refund/migration executes once cleanly */
  migratedFromLegacy?: boolean;
  /** Schema version so expanded tree updates cleanly refund nodes without losing Horoscopes */
  treeSchemaVersion?: number;
  /** Last inspected node ID for quick resume */
  focusedNodeId?: string;
}

export interface ZodiacConstellationState {
  unlockedStarIds: string[];
  focusedSignId?: ZodiacSignId;
}

export interface TaweretTutorialState {
  // Phase 1: Welcome & Loadout Basics
  openedStatusPage?: boolean;
  inspectedGearOrSkills?: boolean;
  // Phase 2: Controlled Combat & Mechanics Drill
  drillBasicAttack?: boolean;
  drillClassSkillOrStatus?: boolean;
  drillCompanionOrFinisher?: boolean;
  drillCompleted?: boolean;
  // Phase 3: Stronghold & Realm Progression
  inspectedStrongholdWings?: boolean;
  openedEncyclopaedia?: boolean;
  almanacRewardClaimed?: boolean;
  openedRealmPortal?: boolean;
  // Completion / Replay
  completed?: boolean;
  completedAt?: number;
}

export interface StoreTimedBoostTimers {
  /** Epoch ms when +15% XP Boost expires (capped at now + 240m) */
  xpExpiresAtMs: number;
  /** Epoch ms when +10% Item Drop Chance Boost expires (capped at now + 240m) */
  dropExpiresAtMs: number;
  /** Epoch ms when +15% Soul Drop Rate Boost expires (capped at now + 240m) */
  soulExpiresAtMs: number;
}

export interface PremiumStorePurchaseRecord {
  sku: string;
  orderId: string;
  purchaseToken?: string;
  purchasedAt: number;
  priceDisplay: string;
  mode: 'google_play' | 'digital_goods' | 'sandbox';
}

export interface PremiumStoreEntitlements {
  ownedNonConsumableSkus: string[];
  unlockedStoreSkinIds: HeroSpriteSkinId[];
  bonusInventorySlots: number;
  bonusDeckSlots: number;
  supporterPerksActive: boolean;
  founderCrestActive?: boolean;
  activeBoosts?: StoreTimedBoostTimers;
  /** One-time bundle SKUs whose included timed boosts have already been granted (prevents restore re-grant) */
  grantedBundleBoosts?: string[];
  /** Deduplication ledger of consumed/acknowledged purchase tokens */
  processedPurchaseTokens?: string[];
  purchaseHistory: PremiumStorePurchaseRecord[];
  lastRestoreAt?: number;
}

export type ShrineBuffId = 'wayfarer' | 'ancients' | 'astral_aegis';

export type ActiveShrineBuffs = Partial<Record<ShrineBuffId, number>>;

export interface PersistedBloodMageSelfBleed {
  turnsLeft: number;
  potencyLevel: number;
  stacks: number;
  isBloodMageBleed?: boolean;
  bloodlettingStacks?: number;
  ledgerConvertedTicks?: number[];
}

export interface CarriedStatusEffect {
  id: StatusEffectId;
  turnsLeft: number;
  potencyLevel: number;
  stacks?: number;
  isBloodMageBleed?: boolean;
  bloodlettingStacks?: number;
  ledgerConvertedTicks?: number[];
}

export interface CarriedStatModifier {
  id: string;
  stat: 'atk' | 'mag' | 'def' | 'spd' | 'crit' | 'all';
  direction: 'up' | 'down';
  pct: number;
  turnsLeft: number;
  sourceLabel?: string;
}

export interface CombatCarryoverSnapshot {
  hp: number;
  resource: number;
  ward: number;
  statuses: CarriedStatusEffect[];
  statMods: CarriedStatModifier[];
  monkStance?: 'tiger' | 'crane' | 'turtle';
  monkFlow?: number;
  spiritBlades?: number;
  vitalMarks?: number;
  temperedEdge?: number;
  packHarmony?: number;
  shadowComboStacks?: number;
  bindingSigils?: number;
  bloodTitheStacks?: number;
  bloodMageSelfBleed?: PersistedBloodMageSelfBleed | null;
  skaldState?: import('../utils/skaldCombat').SkaldCombatState;
  soulResonance?: number;
}

export interface GauntletBlessingStacks {
  damagePct: number;
  dodgePct: number;
  maxWardPct: number;
}

export interface GauntletRunState {
  active: boolean;
  floor: number;
  awaitingSanctuaryChoice: boolean;
  blessings: GauntletBlessingStacks;
  carryover: CombatCarryoverSnapshot | null;
  earnedGold: number;
  earnedXp: number;
  runesEarned: number;
  mutatorIds?: RiftMutatorId[];
  startedAt: number;
  /** Physical 2.5D Celestial Dungeon Floor state (optional for backwards save compatibility) */
  floorSeed?: number;
  blueprintId?: string;
  blueprintName?: string;
  orientation?: 0 | 1 | 2 | 3;
  modifierId?: string;
  modifierLabel?: string;
  stairsUnlocked?: boolean;
  defeatedFloorEntityIds?: string[];
  usedAlcoveIds?: string[];
  recentBlueprintIds?: string[];
}

export interface WanderingMerchantState {
  id: string;
  name: string;
  biomeId: BiomeId;
  x: number;
  y: number;
  expiresAt: number;
  purchasedIds: string[];
}

export interface CaravanAmbushState {
  id: string;
  title: string;
  biomeId: BiomeId;
  x: number;
  y: number;
  expiresAt: number;
  wave: 1 | 2;
  goldBounty: number;
  completed?: boolean;
}

export type DuelistBuffStat = 'atk' | 'mag' | 'def' | 'spd' | 'crit' | 'maxHp';

export interface DuelistTempBuff {
  id: string;
  sourceDuelistId: string;
  sourceDuelistName: string;
  biomeId: BiomeId;
  title: string;
  stat: DuelistBuffStat;
  pct: number;
  remainingSec: number;
  durationSec: number;
}

export interface DuelistDeckPreset {
  id: string;
  name: string;
  biomeAffinity: BiomeId | 'all';
  cardIds: string[];
  updatedAt: number;
}

export type EnemyHabitat = 'coastal' | 'woodland' | 'highland' | 'ruin' | 'general';

export type CombatLogKind = 'hero' | 'enemy' | 'synergy' | 'status' | 'system';
export type CombatLogSourceTag = 'direct' | 'echo' | 'dot' | 'parry' | 'ward' | 'reave' | 'system';

export interface CombatLogEntry {
  id: number;
  turn: number;
  kind: CombatLogKind;
  sourceTag?: CombatLogSourceTag;
  action: string;
  detail: string;
  damage?: number;
  damageType?: ElementType;
  heal?: number;
  isCrit?: boolean;
  isIntercept?: boolean;
  synergyName?: string;
  synergyAccent?: string;
}

export type LiveFeedCategory = 'overworld' | 'gathering' | 'combat' | 'status' | 'loot' | 'system';

export interface LiveActionFeedEntry {
  id: string;
  timestamp: number;
  category: LiveFeedCategory;
  title: string;
  detail: string;
  turn?: number;
  damage?: number;
  damageType?: ElementType;
  heal?: number;
  isCrit?: boolean;
  isIntercept?: boolean;
  biomeLabel?: string;
}

export interface LastBattleArchive {
  battleId: string;
  endedAt: number;
  outcome: 'victory' | 'defeat' | 'fled';
  enemyName: string;
  enemyId: string;
  enemyTier: number;
  enemyLevel: number;
  biomeName: string;
  isBoss: boolean;
  isRaid: boolean;
  turns: number;
  totalDamageDealt: number;
  totalDamageTaken: number;
  totalHealingDone: number;
  criticalHits: number;
  interceptsAndBlocks: number;
  synergiesTriggered: number;
  xpGained: number;
  goldGained: number;
  lootNames: string[];
  tamedPet?: {
    id: string;
    name: string;
    rarity: LootRarity;
    petType: PetType;
    tier: number;
  };
  entries: CombatLogEntry[];
}

export interface PetTameLogEntry {
  id: string;
  timestamp: number;
  petId: string;
  petName: string;
  petRarity: LootRarity;
  petType: PetType;
  petTier: number;
  enemyId: string;
  enemyName: string;
  enemyTier: number;
  biomeName: string;
}

export type PetType = 'ghost' | 'beast' | 'construct' | 'elemental' | 'celestial' | 'wyrm';

export type PetRole = 'attacker' | 'buffer' | 'ward' | 'debuffer' | 'support';

export interface PetDefinition {
  id: string;
  name: string;
  tier: number;
  rarity: LootRarity;
  petType: PetType;
  role: PetRole;
  sprite: SpriteKey;
  element: ElementType;
  shopPriceGold?: number;
  biome?: BiomeId;
  tamableEnemyIds?: string[];
  /** Block chance percentage (strictly capped at 8%) */
  blockChancePct: number;
  /** Pet attack scaling as % of hero's live ATK/MAG (base + T. buffs) */
  attackPowerPct: number;
  /** Combat & status aura stat boost (% applied to hero stats) */
  auraBuff?: { stat: 'atk' | 'mag' | 'def' | 'spd' | 'crit'; pct: number };
  /** Temporary buff refreshed during pet combat turn */
  tempBuff?: { stat: 'atk' | 'mag' | 'def' | 'spd' | 'crit'; pct: number; turns: number };
  /** Ward granted at battle start (% of hero Max Ward) */
  startWardPct?: number;
  /** Ward restored per pet turn (% of hero Max Ward) */
  wardPerTurnPct?: number;
  /** Hero HP healed per pet turn (% of hero Max HP) */
  healPerTurnPct?: number;
  /** Enemy stat debuff applied during pet turn */
  enemyDebuff?: { stat: 'atk' | 'mag' | 'def' | 'spd' | 'crit'; pct: number; turns: number };
  /** Status effect chance on pet attack */
  statusOnHit?: { id: StatusEffectId; chance: number };
  lore: string;
}

export type SpellCorePartId =
  | 'core_physical'
  | 'core_fire'
  | 'core_water'
  | 'core_storm'
  | 'core_wind'
  | 'core_earth'
  | 'core_blood'
  | 'core_curse'
  | 'core_astral';

export type SpellStonePartId =
  | 'stone_single'
  | 'stone_cleave'
  | 'stone_twin'
  | 'stone_tri'
  | 'stone_aoe'
  | 'stone_chain';

export type SpellInscriptionPartId =
  | 'inscr_offensive'
  | 'inscr_defensive'
  | 'inscr_support'
  | 'inscr_summon';

export type SpellCatalystPartId =
  | 'cat_quicksilver'
  | 'cat_prism'
  | 'cat_aether_thread'
  | 'cat_titan_filigree'
  | 'cat_elder_vellum';

export type SpellCraftPartId =
  | SpellCorePartId
  | SpellStonePartId
  | SpellInscriptionPartId
  | SpellCatalystPartId;

export interface CustomCraftedSpellRecipe {
  id: string;
  name: string;
  core1Id: SpellCorePartId;
  core2Id: SpellCorePartId;
  stoneId: SpellStonePartId;
  inscriptionId: SpellInscriptionPartId;
  catalystId: SpellCatalystPartId;
  forgedAtTier: number;
  createdAt: number;
}


