import { useEffect, useMemo, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { CombatVictoryModal } from './CombatVictoryModal';
import { RealmGodBestedModal } from './RealmGodBestedModal';
import {
  CombatArenaDynamicBackdrop,
  OUTER_REALM_LANDSCAPES,
  RealmLandscapeKey,
} from './CombatArenaDynamicBackdrop';
import { MonkStanceIndicator } from './MonkStanceIndicator';
import {
  UnifiedModifierSymbol,
  UnifiedStatusSymbol,
  type UnifiedStatusSymbolId,
} from './EffectSymbolIcon';
import {
  PixelBuffAuraIcon,
  PixelElementIcon,
  PixelEncyclopaediaIcon,
  PixelInfoBadgeIcon,
  PixelLockPadlockIcon,
  PixelMeditateLotusIcon,
  PixelRetreatWingIcon,
  PixelSkillRoleIcon,
  PixelWeatherIcon,
} from './PixelUiIcons';
import type { EncyclopaediaFocusTarget } from './EncyclopaediaView';
import {
  PixelArenaProjectile,
  PixelCombatCastFx,
  PixelCombatImpactFx,
  PixelPetBarrierFx,
  PixelPetEntryVfx,
  PixelSpellStageFlash,
  PixelUnitStatusVfx,
  RiftPurpleAuraVfx,
} from './PixelSpellVfx';
import { CombatVfxCanvas, type CombatVfxCanvasHandle } from './CombatVfxCanvas';
import {
  VfxSkillVariant,
  classifyBasicAttackVfx,
  classifyEnemySkillVfx,
  classifySkillVfx,
} from '../utils/combatVfxTypes';
import { BiomeId, TileType } from '../data/worldData';
import {
  getHdEnvCanvas,
  getHdTerrainPattern,
  HD_TERRAIN_PATTERN_SCALE,
  HdEnvPropKey,
  subscribeHdEnvLoad,
} from '../utils/sprites/hdEnvironmentSprites';
import {
  drawBakedSpecialLandmark,
  drawBakedTownStructure,
  drawBakedWorldBuilding,
} from '../utils/sprites/pixelBuildingEngine';
import {
  ARCHETYPE_TREES,
  CLASS_RESOURCE_BAR_THEMES,
  CombatStatKey,
  ElementType,
  LINEAGE_PROFICIENCIES,
  MONK_STANCES,
  SKILL_CATALOG,
  SkillDefinition,
  StatusEffectId,
  SummonAiSkillSpec,
  SummonCompanionSpec,
  getActiveResourceUnitLabel,
  getAdaptedSkillCost,
  getClassManaPotionConfig,
  getLineageElementDamageMultiplier,
  getMaxActiveSummons,
  getSkillHpCost,
  rollWardenStartSummonCount,
} from '../data/classData';
import {
  AncestralEchoDefinition,
  ECHO_SURGE_MAX_RESONANCE,
  getAncestralEchoById,
  getResonanceChargeGain,
  sanitizeInheritedEchoIds,
  synthesizeEchoSurge,
} from '../data/lineageData';
import { SHOP_SKILLS } from '../data/shopSkillsData';
import {
  getActiveSpecialisationSkills,
  getEquippedSpecialisation,
  getSpecCostReductionFraction,
  hasSpecCombatEffect,
} from '../data/specialisationData';
import {
  ELEMENT_VISUALS,
  ElementIcon,
  SkillTypeGlyph,
  getSkillClassification,
} from '../utils/elementVisuals';
import {
  ActiveStatModifier,
  ActiveStatusEffect,
  ENEMY_BESTIARY,
  EnemySummonSpec,
  EnemyTemplate,
  HIPPOCAMPUS_ROTATION_SKILLS,
  STATUS_EFFECT_CATALOG,
  SynergyReaction,
  WeatherDefinition,
  applyWeatherElementMultiplier,
  checkSynergyReaction,
  computeLevelGapModifiers,
  computeModifiedCombatStats,
  computeSlowEffectMetrics,
  computeStatusDotDamage,
  computeStatusDotModifier,
  computeStatusElementDamageModifier,
  decrementActiveStatuses,
  decrementTempStatModifiers,
  evaluateCrossbowBoltSynergy,
  formatStatModifierBadgeText,
  getEnemyAffinities,
  getEnemySummonerConfig,
  getSkillStatusMasteryBonus,
  resolveEnemyElementMultiplier,
  rollBasicAttackStatuses,
  rollWeatherAccuracyHit,
  rollWeatherForBiome,
  scaleEnemyForHeroTier,
  scaleRoamingEntity,
  upsertActiveStatus,
  upsertStatModifier,
} from '../data/combatData';
import {
  CUSTOM_ENDGAME_BESTIARY,
  LocalForgeEndgameSave,
  computeEquippedRegionalSets,
  computeSocketedRuneBonuses,
} from '../data/forgeEndgameData';
import {
  computeObeliskPassiveBonuses,
  getActiveShrineRemainingSec,
  getGauntletBossTemplateFallback,
} from '../data/explorationGauntletData';
import { BIOMES } from '../data/worldData';
import {
  DRUID_FORM_DEFS,
  DRUID_FORM_ORDER,
  getAscensionDef,
  getEffectiveAscensionId,
  isAscensionSacrificingSummons,
  isSkillForbiddenByAscension,
} from '../data/ascensionData';
import { computeEquippedAffixBonuses } from '../data/affixCraftingData';
import {
  getLinkedSupportRunesForSkill,
  getSkillSupportResourceMultiplier,
} from '../data/supportRuneData';
import { computeAstralConstellationBonuses } from '../data/astralConstellationData';
import { computeAscensionMasteryBonuses } from '../data/endgameMasteryData';
import {
  ConsumableDrops,
  RARITY_CONFIG,
  computeHeroTotalStats,
  formatClassRestriction,
  getDualWieldStatInfo,
  getEquippedSlotItems,
  getLootRarityDisplay,
  isBowWeapon,
  isCrossbowWeapon,
  isHeroUnarmed,
  isQuarterstaffWeapon,
  isQuiverOffHand,
  isShieldEquipment,
  isStaffOrWandWeapon,
  isSwordWeapon,
  resolveLootInstanceTemplate,
  hasEquippedMythicTemplate,
  partitionSalvageThresholdLoot,
  rollBeelzebubReckoningRewards,
  rollCombatLootDrops,
  rollConsumableDrops,
  rollRaidLootDrops,
} from '../data/lootData';
import {
  PET_CATALOG,
  PET_MAX_BLOCK_PCT,
  PET_TYPE_META,
  canHeroUsePets,
  computePetCombatValues,
  getPetById,
  getPetDisplayName,
  rollPetTameFromEnemy,
  selectEnemyEncounterPet,
} from '../data/petData';
import { getDungeonThemeMeta } from '../data/dungeonData';
import {
  BOSS_ARMOR_FRACTURE_DEF_LOSS_PCT,
  BOSS_ARMOR_FRACTURE_MAX_STACKS,
  RAID_BOSSES,
  RAID_ENRAGE_INTERVAL_TURNS,
  RAID_FULL_ENRAGE_STACKS,
  RAID_INTENSITY_CONFIG,
  RAID_STUN_UNSTOPPABLE_TURNS,
  RaidPhaseSpec,
  RaidSkillSpec,
  computeBossHealWardSuppressionPct,
  computeRaidEnrageDebuffResistPct,
  computeRaidEnragePct,
  computeRaidMissingHpDamageMultiplier,
  computeRaidWorldEventMarks,
  createInitialRaidState,
  getRaidIntensityConfig,
  scaleRaidBossForTier,
} from '../data/raidData';
import {
  BossUltimateMaxHpPct,
  DamagePushUltimateState,
  IMMORTAL_ENCOUNTERS,
  ImmortalEncounterDef,
  ImmortalSkillSpec,
  OuterRealmProgressState,
  buildImmortalEnemyTemplate,
  computeDamagePushEscalation,
  createInitialDamagePushUltimateState,
  formatCompactDamagePushValue,
  getBossUltimateSeverityMeta,
  getImmortalRotationSkill,
  isImmortalEnemyId,
  resolveImmortalSealPhase,
  rollBossUltimateMaxHpPct,
  rollDamagePushUltimateMaxHpPct,
  rollNextDamagePushUltimateThresholds,
} from '../data/realmImmortalData';
import {
  rollImmortalReckoningRewards,
  rollImmortalStandardLootDrop,
} from '../data/immortalLootData';
import { computeActiveRealmShrineBonuses } from '../data/realmShrinesData';
import type { ThroneRealmId } from '../data/realmThemes';
import { ImmortalSpriteSvg } from './ImmortalSpriteSvg';
import {
  getTrainingTargetSpriteCanvas,
  preloadTrainingTargetSprites,
  subscribeTrainingTargetSpriteLoad,
  type TrainingEncounterType,
} from '../utils/sprites/trainingTargetSprites';
import {
  TRAINING_ARMOR_PRESETS,
  TRAINING_ENCOUNTER_PROFILES,
  type BastionTrainingConfig,
} from './BastionTrainingEncounterView';
import {
  BeelzebubReckoningResult,
  CombatCarryoverSnapshot,
  DruidFormId,
  HeroBuildState,
  LastBattleArchive,
  LootItemInstance,
  MonkStanceId,
  MythicCombatMod,
  PersistentRaidState,
  PetDefinition,
  RaidIntensity,
  RoamingEntity,
} from '../types/game';
import { SpriteManager } from '../utils/SpriteManager';
import { SpriteKey } from '../utils/pixelSprites';
import { drawCharacterFrame32, resolveHeroVisualKey } from '../utils/tileArtRenderer';
import { PixelSprite } from './PixelSprite';
import { CombatLogEntry, FloatingCombatLog } from './FloatingCombatLog';
import type { ActiveBattleSnapshot } from './LogArchiveOverlay';
import { VfxQuality, usePerformanceSettings } from '../utils/performanceSettings';
import {
  GP_BUTTON,
  createGamepadInputEdgeState,
  getActiveGamepads,
  pollGamepadEdges,
  triggerSynergyRumble,
  useConnectedGamepad,
} from '../utils/gamepad';
import { soundFx } from '../utils/soundFx';
import { combatAudio } from '../audio/combatAudio';
import type {
  CoopCombatFxEvent,
  CoopCombatPlayerAction,
  CoopCombatPopup,
  CoopCombatStateSyncPayload,
  CoopCombatUnitSnapshot,
} from '../types/multiplayer';
import {
  buildCoopUnitSnapshot,
  computeCoopScaledEnemyHp,
  executePartnerActionOnHost,
  resolveEnemyHitAgainstPartner,
} from '../utils/coopCombatHelper';

export interface CombatArenaCoopConfig {
  battleId: string;
  mode: 'solo' | 'host' | 'guest';
  localRole: 'p1' | 'p2';
  partnerHero: HeroBuildState | null;
  enemyMaxHpOverride?: number;
  initialEnemyHp?: number;
  incomingSync?: CoopCombatStateSyncPayload | null;
  incomingGuestAction?: CoopCombatPlayerAction | null;
  partnerDisconnected?: boolean;
  onHostSyncState?: (payload: CoopCombatStateSyncPayload) => void;
  onGuestSendAction?: (battleId: string, action: CoopCombatPlayerAction) => void;
  onClearGuestAction?: () => void;
}

interface CombatArenaProps {
  hero: HeroBuildState;
  entity: RoamingEntity;
  forgeEndgame?: LocalForgeEndgameSave;
  outerRealmProgress?: OuterRealmProgressState;
  carryover?: CombatCarryoverSnapshot | null;
  customEnemyTemplate?: EnemyTemplate;
  activeWeather?: WeatherDefinition;
  timeOfDay?: 'day' | 'night';
  coopConfig?: CombatArenaCoopConfig;
  onRecentCastsChange?: (skillIds: string[]) => void;
  onOpenLogOverlay?: (snapshot: ActiveBattleSnapshot) => void;
  onSyncActiveBattle?: (snapshot: ActiveBattleSnapshot) => void;
  onCombatLogStreamEntry?: (
    entry: CombatLogEntry,
    meta: { enemyName: string; biomeName: string }
  ) => void;
  onBattleArchiveReady?: (archive: LastBattleArchive) => void;
  onInspectEncyclopaedia?: (
    focus: Omit<EncyclopaediaFocusTarget, 'requestKey'>,
    returnLabel?: string
  ) => void;
  onVictory: (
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
    carryoverSnapshot?: CombatCarryoverSnapshot
  ) => void;
  onDefeat: (
    raidState?: PersistentRaidState,
    beelzebubReckoning?: BeelzebubReckoningResult
  ) => void;
  onFlee: (
    remainingHp: number,
    remainingResource: number,
    raidState?: PersistentRaidState,
    carryoverSnapshot?: CombatCarryoverSnapshot
  ) => void;
  onEchoTriggered?: () => void;
  onRaidProgressUpdate?: (raidState: PersistentRaidState) => void;
  onUseBattleConsumable?: (type: 'health' | 'mana' | 'energy' | 'cleansing') => void;
  onClaimRealmShrineBlessing?: (realmId: ThroneRealmId) => void;
  trainingConfig?: BastionTrainingConfig | null;
  onTrainingEnd?: (action: 'return' | 'reconfigure' | 'summon_again') => void;
}

interface FloatingPopup {
  id: number;
  target: 'hero' | 'partner' | 'enemy';
  text: string;
  color: string;
  kind?: 'damage' | 'crit' | 'synergy' | 'status' | 'heal' | 'ward' | 'info';
  statusIds?: StatusEffectId[];
  lane: number;
  xOffsetPx: number;
  yOffsetPx: number;
  staggerDelayMs: number;
}

interface FloatingPopupFeedback {
  text: string;
  color?: string;
  popupKind?: FloatingPopup['kind'];
  statusIds?: StatusEffectId[];
}

type CombatUnitAnimKind =
  | 'idle'
  | 'physical-attack'
  | 'martial-skill'
  | 'magic-cast'
  | 'sanctuary-cast'
  | 'hex-cast'
  | 'ritual-cast'
  | 'physical-hit'
  | 'magic-hit'
  | 'status-tick'
  | 'guard'
  | 'dodge'
  | 'windup';

interface CombatUnitAnimState {
  kind: CombatUnitAnimKind;
  color?: string;
}

interface CombatFxOverlay {
  id: number;
  target: 'hero' | 'partner' | 'enemy';
  kind: 'physical' | 'magic' | 'status' | 'synergy' | 'wave' | 'kelp';
  color: string;
  element?: ElementType;
  variant?: VfxSkillVariant;
  secondaryElement?: ElementType;
  hitCount?: number;
}

type CastAuraArchetype =
  | 'spell'
  | 'martial'
  | 'heal'
  | 'ward'
  | 'buff'
  | 'debuff'
  | 'summon'
  | 'synergy';

interface CastAuraFx {
  id: number;
  actor: 'hero' | 'enemy';
  archetype: CastAuraArchetype;
  element: ElementType;
  color: string;
  variant?: VfxSkillVariant;
  secondaryElement?: ElementType;
  hitCount?: number;
}

interface ArenaProjectileFx {
  id: number;
  direction: 'to-enemy' | 'to-hero';
  element: ElementType;
  color: string;
  variant?: VfxSkillVariant;
  secondaryElement?: ElementType;
  hitCount?: number;
}

interface SummonInterceptAnimState {
  kind: 'block' | 'absorb';
  color: string;
  tag: string;
}

interface ActiveCompanion {
  uid: string;
  specId: string;
  name: string;
  sprite: SpriteKey;
  element: ElementType;
  role: 'striker' | 'guardian' | 'mystic';
  hp: number;
  maxHp: number;
  powerMultiplier: number;
  guardSharePct: number;
  statusOnHit?: { id: StatusEffectId; chance: number };
  auraStat?: { stat: CombatStatKey; pct: number };
  summonCritBonusPct?: number;
  aiToolkit?: SummonAiSkillSpec[];
}

interface ActiveEnemySummon {
  uid: string;
  specId: string;
  name: string;
  sprite: SpriteKey;
  element: ElementType;
  role: 'assault' | 'guardian' | 'mystic';
  hp: number;
  maxHp: number;
  powerMultiplier: number;
  guardSharePct: number;
  appliesStatus?: StatusEffectId;
  statusChance?: number;
  healOwnerPct?: number;
  wardOwnerPct?: number;
}

function getUnitAnimClass(anim: CombatUnitAnimState, side: 'hero' | 'enemy'): string {
  switch (anim.kind) {
    case 'physical-attack':
      return side === 'hero' ? 'animate-physical-lunge-right' : 'animate-physical-lunge-left';
    case 'martial-skill':
      return side === 'hero' ? 'animate-martial-skill-right' : 'animate-martial-skill-left';
    case 'magic-cast':
      return side === 'hero' ? 'animate-magic-cast-right' : 'animate-magic-cast-left';
    case 'sanctuary-cast':
      return 'animate-sanctuary-cast';
    case 'hex-cast':
      return side === 'hero' ? 'animate-hex-cast-right' : 'animate-hex-cast-left';
    case 'ritual-cast':
      return side === 'hero' ? 'animate-ritual-cast-right' : 'animate-ritual-cast-left';
    case 'physical-hit':
      return side === 'hero' ? 'animate-physical-impact-hero' : 'animate-physical-impact-enemy';
    case 'magic-hit':
      return side === 'hero' ? 'animate-magic-impact-hero' : 'animate-magic-impact-enemy';
    case 'dodge':
      return side === 'hero' ? 'animate-dodge-left' : 'animate-dodge-right';
    case 'windup':
      return side === 'hero' ? 'animate-unit-windup-hero' : 'animate-unit-windup-enemy';
    case 'status-tick':
      return 'animate-status-tick';
    case 'guard':
      return 'animate-guard-brace';
    case 'idle':
    default:
      return 'animate-float-slow';
  }
}

function renderUnitStatusVfx(
  statuses: ActiveStatusEffect[],
  windEvadeActive: boolean,
  useCanvasVfx = false
) {
  return (
    <PixelUnitStatusVfx
      statuses={statuses}
      windEvadeActive={windEvadeActive}
      useCanvasVfx={useCanvasVfx}
    />
  );
}

function renderCombatCastFx(fx: CastAuraFx, vfxQuality: VfxQuality) {
  return (
    <PixelCombatCastFx
      archetype={fx.archetype}
      element={fx.element}
      color={fx.color}
      vfxQuality={vfxQuality}
      actor={fx.actor}
      variant={fx.variant}
      secondaryElement={fx.secondaryElement}
      hitCount={fx.hitCount}
    />
  );
}

function renderCombatImpactFx(fx: CombatFxOverlay, vfxQuality: VfxQuality) {
  return (
    <PixelCombatImpactFx
      kind={fx.kind}
      color={fx.color}
      element={fx.element}
      vfxQuality={vfxQuality}
      variant={fx.variant}
      secondaryElement={fx.secondaryElement}
      hitCount={fx.hitCount}
    />
  );
}

function renderArenaProjectile(proj: ArenaProjectileFx, vfxQuality: VfxQuality) {
  return (
    <PixelArenaProjectile
      key={proj.id}
      direction={proj.direction}
      element={proj.element}
      color={proj.color}
      vfxQuality={vfxQuality}
      variant={proj.variant}
      secondaryElement={proj.secondaryElement}
      hitCount={proj.hitCount}
    />
  );
}


function useBiomeCanvasBackground(
  biome: BiomeId,
  terrainTile?: TileType,
  isBoss = false,
  isRaid = false,
  timeOfDay: 'day' | 'night' = 'day',
  perfOpts?: {
    reduceAnimations?: boolean;
    vfxQuality?: VfxQuality;
    disableWeatherOverlays?: boolean;
  },
  isBloodMoon = false,
  isHellThemed = false,
  realmKey?: RealmLandscapeKey
) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const optReduceAnim = Boolean(perfOpts?.reduceAnimations);
  const optVfxQuality: VfxQuality = perfOpts?.vfxQuality ?? 'high';
  const optDisableWeather = Boolean(perfOpts?.disableWeatherOverlays);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      optReduceAnim ||
      (typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

    let animationFrameId = 0;
    let width = 640;
    let height = 360;
    let dpr = 1;

    const syncDimensions = () => {
      const cw = Math.max(320, canvas.parentElement?.clientWidth || 640);
      const ch = Math.max(240, canvas.parentElement?.clientHeight || 360);
      dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2) : 1;
      width = cw;
      height = ch;
      canvas.width = Math.round(cw * dpr);
      canvas.height = Math.round(ch * dpr);
    };

    syncDimensions();
    const handleResize = () => {
      if (!canvas || !canvas.parentElement) return;
      syncDimensions();
      if (prefersReducedMotion) drawBackdrop(0);
    };
    window.addEventListener('resize', handleResize);

    const realmSpec = realmKey ? OUTER_REALM_LANDSCAPES[realmKey] : undefined;
    const isEasternEurope = !realmSpec && biome === 'eastern_europe';
    const isCold = realmKey
      ? realmKey === 'niflheim' || realmKey === 'winter_dark' || realmKey === 'valhalla'
      : biome === 'scandinavia' || biome === 'greenland' || terrainTile === 'tundra';
    const isSouthernEurope = !realmSpec && biome === 'southern_europe';
    const isAncientGreece = !realmSpec && biome === 'ancient_greece';
    const isMediterranean =
      !realmSpec && (biome === 'mediterranean' || terrainTile === 'labyrinth' || terrainTile === 'forum');
    const isAfrica = !realmSpec && (biome === 'africa' || terrainTile === 'sun_temple');
    const isAustralia = realmKey
      ? realmKey === 'uluru'
      : biome === 'australia' || terrainTile === 'red_outback';
    const isArid =
      isMediterranean ||
      isAfrica ||
      isAustralia ||
      (!realmSpec && (terrainTile === 'sand' || terrainTile === 'clay_ruin'));
    const isJungle = realmKey
      ? realmKey === 'xibalba' || realmKey === 'iron_wood'
      : biome === 'south_america' || terrainTile === 'jungle' || terrainTile === 'ziggurat';
    const isCherry = realmKey
      ? realmKey === 'the_jade'
      : biome === 'japan' || terrainTile === 'cherry_grove' || terrainTile === 'pagoda';
    const isAsia = !realmSpec && (biome === 'asia' || terrainTile === 'stepwell');
    const isNorthAmerica = !realmSpec && biome === 'north_america';
    const isUk = !realmSpec && biome === 'uk';
    const isPort = !realmSpec && terrainTile === 'port';
    const isFountain = !realmSpec && terrainTile === 'shrine';

    const baseParticleCount = realmSpec
      ? 42
      : isHellThemed
        ? 44
        : isPort
          ? 28
          : isFountain
            ? 36
            : isEasternEurope
              ? 38
              : 34;
    const particleCount =
      optDisableWeather || optVfxQuality === 'minimal'
        ? 0
        : optVfxQuality === 'balanced'
          ? Math.round(baseParticleCount / 2)
          : baseParticleCount;

    const particles = Array.from({ length: particleCount }, (_, idx) => ({
      rx: ((idx * 137 + 19) % 1000) / 1000,
      ry: ((idx * 251 + 43) % 1000) / 1000,
      vx: realmSpec
        ? realmKey === 'atlantis' || realmKey === 'astral_archive' || realmKey === 'overvoid'
          ? ((idx % 5) - 2) * 0.16
          : isCold
            ? ((idx % 5) - 2) * 0.28
            : ((idx % 3) - 1) * 0.22
        : isHellThemed
          ? ((idx % 5) - 2) * 0.25
          : isCold
            ? ((idx % 5) - 2) * 0.28
            : isCherry
              ? -0.45 - (idx % 3) * 0.16
              : isUk
                ? -0.32
                : ((idx % 3) - 1) * 0.2,
      vy: realmSpec
        ? realmKey === 'atlantis' || realmKey === 'astral_archive' || realmKey === 'sanctum'
          ? -0.34 - (idx % 4) * 0.14
          : realmSpec.hasMagmaGlow
            ? -0.52 - (idx % 4) * 0.2
            : isCold
              ? 0.58 + (idx % 3) * 0.26
              : -0.24 - (idx % 3) * 0.14
        : isHellThemed
          ? -0.55 - (idx % 4) * 0.22
          : isPort
            ? 0.22 + (idx % 3) * 0.12
            : isFountain
              ? -0.35 - (idx % 4) * 0.15
              : isUk
                ? 1.9 + (idx % 3) * 0.45
                : isCold
                  ? 0.65 + (idx % 3) * 0.3
                  : isCherry
                    ? 0.48 + (idx % 3) * 0.18
                    : -0.25 - (idx % 3) * 0.14,
      size: 1.5 + (idx % 3) * 0.75,
      alpha: realmSpec ? 0.44 + ((idx * 17) % 36) / 100 : isHellThemed ? 0.52 + ((idx * 17) % 35) / 100 : 0.32 + ((idx * 17) % 40) / 100,
      color: realmSpec
        ? idx % 3 === 0
          ? realmSpec.particleColor
          : idx % 2 === 0
            ? realmSpec.accentHex
            : realmSpec.orbCoreHex
        : isHellThemed
          ? idx % 3 === 0
            ? '#FEF08A'
            : idx % 2 === 0
              ? '#FB923C'
              : '#EF4444'
          : isRaid
            ? '#FB7185'
            : isEasternEurope
              ? idx % 3 === 0
                ? '#F87171'
                : idx % 2 === 0
                  ? '#CBD5E1'
                  : '#E9D5FF'
              : isFountain
                ? idx % 2 === 0
                  ? '#7DD3FC'
                  : '#BAE6FD'
                : isCherry
                  ? '#F9A8D4'
                  : isPort
                    ? '#7DD3FC'
                    : isCold
                      ? '#E0F2FE'
                      : isAustralia
                        ? '#FB923C'
                        : isArid
                          ? '#FBBF24'
                          : isJungle
                            ? '#4ADE80'
                            : isUk
                              ? '#93C5FD'
                              : '#FDE68A',
    }));

    const stars = Array.from({ length: 42 }, (_, i) => ({
      rx: ((i * 193 + 37) % 997) / 997,
      ry: ((i * 107 + 19) % 401) / 1200,
      size: i % 5 === 0 ? 2 : 1.25,
      twinkleOffset: i * 0.7,
    }));

    const drawEnvProp = (
      key: HdEnvPropKey,
      dx: number,
      dy: number,
      dw: number,
      dh = dw,
      alpha = 1
    ): boolean => {
      const sc = getHdEnvCanvas(key);
      if (!sc) return false;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sc, Math.round(dx), Math.round(dy), Math.round(dw), Math.round(dh));
      ctx.restore();
      return true;
    };

    const drawBackdrop = (tickNow: number) => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, width, height);

      // 34% Atmospheric Sky & Horizon Architecture / 66% Perspective Battleground Stage Floor
      const horizonY = Math.round(height * 0.34);
      const floorH = height - horizonY;
      const isDaytime = timeOfDay === 'day' && !isRaid;

      // 1. Smooth Atmospheric Sky Gradient
      const skyStops = realmSpec
        ? realmSpec.skyStops
        : isHellThemed
          ? ['#070102', '#260409', '#5E0D15', '#991B1B']
          : isRaid
            ? ['#0A0309', '#1E0816', '#3A1123', '#5E1B2B']
            : isBloodMoon
              ? ['#0B0206', '#26060E', '#4A0E19', '#7B1A1A']
              : isDaytime
                ? isEasternEurope
                  ? ['#262336', '#3E3954', '#5D536E', '#837388']
                  : isCold
                    ? ['#1A3B9E', '#2563EB', '#60A5FA', '#BAE6FD']
                    : isAncientGreece
                      ? ['#035F96', '#0284C7', '#38BDF8', '#C7EAFC']
                      : isSouthernEurope || isMediterranean
                        ? ['#07527D', '#0E97D9', '#74C7EE', '#FDE3A0']
                        : isAustralia
                          ? ['#035E91', '#0D89C8', '#DF8B1C', '#F8AF6B']
                          : isArid
                            ? ['#0374AD', '#32A8DF', '#F3C85A', '#FDE896']
                            : isCherry
                              ? ['#312A94', '#5C5EE0', '#B4A4F5', '#F7C6E0']
                              : isAsia
                                ? ['#0E6962', '#149E93', '#56D5C2', '#BAE6FD']
                                : isNorthAmerica
                                  ? ['#1A48C4', '#3574E2', '#82B6F5', '#D6E7FC']
                                  : isUk
                                    ? ['#1B3455', '#2F5672', '#55798E', '#89ADB9']
                                    : isJungle
                                      ? ['#065640', '#0D8578', '#2EC48E', '#9DEBC8']
                                      : ['#1A48C4', '#3375E2', '#73C2F2', '#BAE6FD']
                : isEasternEurope
                  ? ['#090512', '#1B0E27', '#361630', '#582135']
                  : isCold
                    ? ['#040C18', '#0C1D33', '#163354', '#264F73']
                    : isAncientGreece
                      ? ['#061022', '#112848', '#20456E', '#3A6990']
                      : isSouthernEurope
                        ? ['#100C20', '#271D3B', '#502F42', '#824C37']
                        : isAustralia
                          ? ['#120710', '#361216', '#622117', '#8F381A']
                          : isMediterranean
                            ? ['#0A0E20', '#1F1F3E', '#442E3D', '#754533']
                            : isArid
                              ? ['#120B18', '#341914', '#5E2911', '#884114']
                              : isCherry
                                ? ['#100C1E', '#271631', '#48223D', '#713851']
                                : isAsia
                                  ? ['#08101A', '#142433', '#223B4B', '#345666']
                                  : isNorthAmerica
                                    ? ['#0A0E1E', '#1A1F39', '#352E46', '#563F4D']
                                    : isUk
                                      ? ['#060D12', '#101F26', '#1B3334', '#274642']
                                      : isJungle
                                        ? ['#05110D', '#0D261C', '#16402D', '#23593E']
                                        : ['#080E1A', '#121F33', '#1F334D', '#2D4765'];

      const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
      skyGrad.addColorStop(0, skyStops[0]);
      skyGrad.addColorStop(0.35, skyStops[1]);
      skyGrad.addColorStop(0.72, skyStops[2]);
      skyGrad.addColorStop(1, skyStops[3]);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, horizonY + 2);

      // Subtle Stars at Night / Raid / Starry Realms
      if (!isDaytime || realmSpec?.isStarry) {
        for (const s of stars) {
          const tw = prefersReducedMotion
            ? 0.55
            : 0.25 + 0.55 * Math.abs(Math.sin(tickNow * 0.002 + s.twinkleOffset));
          ctx.fillStyle = realmSpec?.isStarry
            ? `rgba(224, 242, 254, ${Math.min(0.95, tw + 0.15).toFixed(2)})`
            : `rgba(241, 245, 249, ${tw.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(s.rx * width, s.ry * height, s.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
        }
        if (isAustralia) {
          const sx = width * 0.24;
          const sy = height * 0.14;
          ctx.fillStyle = '#FEF3C7';
          for (const [ox, oy] of [
            [0, -10],
            [0, 11],
            [-9, 0],
            [9, -2],
            [4, 4],
          ]) {
            ctx.beginPath();
            ctx.arc(sx + ox, sy + oy, 1.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Smooth Aurora Curtains in Cold / Polar / Astral Realms
      if ((isCold && !isRaid && !isDaytime) || realmSpec?.hasAurora) {
        const auroraGrad = ctx.createLinearGradient(width * 0.1, 0, width * 0.9, horizonY * 0.8);
        if (realmKey === 'astral_archive' || realmKey === 'overvoid') {
          auroraGrad.addColorStop(0, 'rgba(168, 85, 247, 0)');
          auroraGrad.addColorStop(0.35, 'rgba(192, 132, 252, 0.20)');
          auroraGrad.addColorStop(0.65, 'rgba(56, 189, 248, 0.16)');
          auroraGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
        } else {
          auroraGrad.addColorStop(0, 'rgba(45, 212, 191, 0)');
          auroraGrad.addColorStop(0.35, 'rgba(45, 212, 191, 0.18)');
          auroraGrad.addColorStop(0.65, 'rgba(167, 243, 208, 0.15)');
          auroraGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        }
        ctx.fillStyle = auroraGrad;
        ctx.beginPath();
        const phase = prefersReducedMotion ? 0 : tickNow * 0.0011;
        ctx.moveTo(0, horizonY * 0.55);
        for (let x = 0; x <= width; x += 20) {
          const wy = horizonY * 0.45 + Math.sin(x * 0.015 + phase) * 9;
          ctx.lineTo(x, wy);
        }
        for (let x = width; x >= 0; x -= 20) {
          const wy = horizonY * 0.72 + Math.sin(x * 0.015 + phase + 0.6) * 8;
          ctx.lineTo(x, wy);
        }
        ctx.closePath();
        ctx.fill();
      }

      // Smooth Anti-Aliased Celestial Orb + Atmospheric Halo
      const orbX = Math.round(width * 0.78);
      const orbY = Math.round(height * 0.11);
      const orbR = Math.max(13, Math.round(Math.min(width, height) * 0.038));

      const haloColor = realmSpec
        ? realmSpec.haloRgba
        : isHellThemed
          ? 'rgba(249, 115, 22, 0.34)'
          : isRaid || isBloodMoon
            ? 'rgba(239, 68, 68, 0.32)'
            : isDaytime
              ? 'rgba(253, 224, 71, 0.28)'
              : isEasternEurope
                ? 'rgba(225, 29, 72, 0.22)'
                : isBoss
                  ? 'rgba(212, 162, 76, 0.24)'
                  : isArid
                    ? 'rgba(251, 191, 36, 0.22)'
                    : 'rgba(224, 242, 254, 0.18)';

      const haloGrad = ctx.createRadialGradient(orbX, orbY, orbR * 0.4, orbX, orbY, orbR * 3.1);
      haloGrad.addColorStop(0, haloColor);
      haloGrad.addColorStop(0.5, haloColor.replace(/[\d.]+\)$/, '0.09)'));
      haloGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(orbX, orbY, orbR * 3.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(orbX, orbY, orbR, 0, Math.PI * 2);
      if (realmSpec) {
        const gOrb = ctx.createRadialGradient(orbX - orbR * 0.2, orbY - orbR * 0.2, 1, orbX, orbY, orbR);
        gOrb.addColorStop(0, realmSpec.orbCoreHex);
        gOrb.addColorStop(0.55, realmSpec.orbMidHex);
        gOrb.addColorStop(1, realmSpec.orbEdgeHex);
        ctx.fillStyle = gOrb;
        ctx.fill();
        if (realmSpec.isEclipseOrb) {
          ctx.fillStyle = realmSpec.skyStops[0];
          ctx.beginPath();
          ctx.arc(orbX - orbR * 0.16, orbY - orbR * 0.08, orbR * 0.72, 0, Math.PI * 2);
          ctx.fill();
        }
        if (realmKey === 'astral_archive' || realmKey === 'overvoid') {
          ctx.strokeStyle = realmSpec.accentHex;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(orbX, orbY, orbR * 1.75, orbR * 0.48, -0.35, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (isHellThemed) {
        const gOrb = ctx.createRadialGradient(orbX - orbR * 0.2, orbY - orbR * 0.2, 1, orbX, orbY, orbR);
        gOrb.addColorStop(0, '#FEF08A');
        gOrb.addColorStop(0.45, '#FB923C');
        gOrb.addColorStop(1, '#DC2626');
        ctx.fillStyle = gOrb;
        ctx.fill();
      } else if (isRaid) {
        ctx.fillStyle = '#F87171';
        ctx.fill();
        ctx.fillStyle = '#14060E';
        ctx.beginPath();
        ctx.arc(orbX - orbR * 0.12, orbY - orbR * 0.08, orbR * 0.72, 0, Math.PI * 2);
        ctx.fill();
      } else if (isBloodMoon) {
        const gOrb = ctx.createRadialGradient(orbX - orbR * 0.25, orbY - orbR * 0.25, 2, orbX, orbY, orbR);
        gOrb.addColorStop(0, '#FCA5A5');
        gOrb.addColorStop(0.55, '#EF4444');
        gOrb.addColorStop(1, '#991B1B');
        ctx.fillStyle = gOrb;
        ctx.fill();
        ctx.fillStyle = 'rgba(127, 29, 29, 0.32)';
        ctx.beginPath();
        ctx.arc(orbX + orbR * 0.25, orbY + orbR * 0.15, orbR * 0.24, 0, Math.PI * 2);
        ctx.arc(orbX - orbR * 0.3, orbY + orbR * 0.32, orbR * 0.16, 0, Math.PI * 2);
        ctx.fill();
      } else if (isDaytime) {
        const gOrb = ctx.createRadialGradient(orbX - orbR * 0.2, orbY - orbR * 0.2, 1, orbX, orbY, orbR);
        gOrb.addColorStop(0, '#FEFCE8');
        gOrb.addColorStop(0.6, '#FDE047');
        gOrb.addColorStop(1, '#F59E0B');
        ctx.fillStyle = gOrb;
        ctx.fill();
      } else if (isEasternEurope) {
        ctx.fillStyle = '#FECDD3';
        ctx.fill();
        ctx.fillStyle = 'rgba(136, 19, 55, 0.24)';
        ctx.beginPath();
        ctx.arc(orbX + orbR * 0.22, orbY + orbR * 0.18, orbR * 0.24, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const gOrb = ctx.createRadialGradient(orbX - orbR * 0.25, orbY - orbR * 0.25, 1, orbX, orbY, orbR);
        gOrb.addColorStop(0, '#FFFFFF');
        gOrb.addColorStop(0.7, isBoss || isArid ? '#FDE68A' : '#E2E8F0');
        gOrb.addColorStop(1, isBoss || isArid ? '#D97706' : '#94A3B8');
        ctx.fillStyle = gOrb;
        ctx.fill();
      }
      ctx.restore();

      // Soft Cloud Wisps
      const cloudDrift = prefersReducedMotion ? 0 : tickNow * 0.008;
      const cloudCol = isDaytime
        ? 'rgba(255, 255, 255, 0.18)'
        : isBloodMoon
          ? 'rgba(185, 28, 28, 0.16)'
          : isEasternEurope
            ? 'rgba(120, 42, 68, 0.16)'
            : isRaid
              ? 'rgba(185, 28, 28, 0.14)'
              : 'rgba(203, 213, 225, 0.09)';
      ctx.fillStyle = cloudCol;
      for (let c = 0; c < 4; c++) {
        const cw = 68 + ((c * 29) % 44);
        const cx = ((c * (width * 0.28) + cloudDrift) % (width + 140)) - 70;
        const cy = horizonY * (0.34 + (c % 3) * 0.18);
        ctx.beginPath();
        ctx.ellipse(cx, cy, cw * 0.5, 7, 0, 0, Math.PI * 2);
        ctx.ellipse(cx - cw * 0.18, cy - 3, cw * 0.26, 6, 0, 0, Math.PI * 2);
        ctx.ellipse(cx + cw * 0.16, cy - 2, cw * 0.22, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Smooth 3-Layer Parallax Mountain Ridges & Regional Skyline Landmarks
      if (!isPort && realmKey !== 'atlantis') {
        const farCol = realmSpec
          ? realmSpec.skyStops[1]
          : isHellThemed
            ? '#1A0408'
            : isEasternEurope
              ? '#1A1123'
              : isCold
                ? '#12283E'
                : isAustralia
                  ? '#4B1B14'
                  : isArid
                    ? '#472115'
                    : isCherry
                      ? '#231A31'
                      : isAsia
                        ? '#172936'
                        : '#142329';
        const midCol = realmSpec
          ? realmSpec.skyStops[2]
          : isHellThemed
            ? '#27060A'
            : isEasternEurope
              ? '#23152B'
              : isCold
                ? '#17314A'
                : isAustralia
                  ? '#5C2217'
                  : isArid
                    ? '#542818'
                    : isCherry
                      ? '#2A203A'
                      : isAsia
                        ? '#1C3140'
                        : '#17292C';
        const nearCol = realmSpec
          ? realmSpec.floorStops[0]
          : isHellThemed
            ? '#35090E'
            : isEasternEurope
              ? '#2B1B36'
              : isCold
                ? '#1E3C5A'
                : isAustralia
                  ? '#6F2A1C'
                  : isArid
                    ? '#62311D'
                    : isCherry
                      ? '#332746'
                      : isAsia
                        ? '#233C4D'
                        : '#1B3033';

        const drawMountainLayer = (
          fillCol: string,
          freqA: number,
          freqB: number,
          amp: number,
          baseElev: number,
          phase: number,
          snowCap = false
        ) => {
          ctx.fillStyle = fillCol;
          ctx.beginPath();
          ctx.moveTo(0, horizonY + 2);
          const step = Math.max(4, Math.round(width / 120));
          for (let x = 0; x <= width + step; x += step) {
            const nx = Math.min(width, x);
            const ridge =
              Math.abs(Math.sin(nx * freqA + phase)) * amp * 0.65 +
              Math.abs(Math.sin(nx * freqB + phase * 1.7)) * amp * 0.35;
            let extra = 0;
            if (isCherry && snowCap && Math.abs(nx - width * 0.5) < width * 0.14) {
              extra = (1 - Math.abs(nx - width * 0.5) / (width * 0.14)) * 34;
            } else if (isAustralia && !snowCap && Math.abs(nx - width * 0.52) < width * 0.11) {
              extra = Math.min(20, (1 - Math.abs(nx - width * 0.52) / (width * 0.11)) * 36);
            }
            ctx.lineTo(nx, horizonY - baseElev - ridge - extra);
          }
          ctx.lineTo(width, horizonY + 2);
          ctx.closePath();
          ctx.fill();

          if (snowCap && !isHellThemed && !realmSpec?.hasMagmaGlow && (terrainTile === 'mountain' || isCold || isCherry)) {
            ctx.fillStyle = 'rgba(226, 232, 240, 0.52)';
            for (let x = 0; x <= width; x += step * 2) {
              const ridge =
                Math.abs(Math.sin(x * freqA + phase)) * amp * 0.65 +
                Math.abs(Math.sin(x * freqB + phase * 1.7)) * amp * 0.35;
              const fujiExtra =
                isCherry && Math.abs(x - width * 0.5) < width * 0.08
                  ? (1 - Math.abs(x - width * 0.5) / (width * 0.08)) * 34
                  : 0;
              const peakH = baseElev + ridge + fujiExtra;
              if (peakH > baseElev + amp * 0.72 || fujiExtra > 16) {
                const topY = horizonY - peakH;
                ctx.beginPath();
                ctx.moveTo(x - step * 1.4, topY + 7);
                ctx.lineTo(x, topY);
                ctx.lineTo(x + step * 1.4, topY + 7);
                ctx.closePath();
                ctx.fill();
              }
            }
          }
        };

        drawMountainLayer(farCol, 0.0085, 0.021, Math.min(44, horizonY * 0.42), 18, 0.3, true);
        drawMountainLayer(midCol, 0.011, 0.027, Math.min(34, horizonY * 0.32), 12, 1.9, false);
        drawMountainLayer(
          nearCol,
          0.014,
          0.032,
          terrainTile === 'mountain' ? Math.min(42, horizonY * 0.38) : Math.min(24, horizonY * 0.24),
          6,
          3.4,
          terrainTile === 'mountain'
        );
      }

      // 3. Full-Spec Horizon Architecture & Context Landmarks
      const isNightFlag = !isDaytime;
      const flamePhase = prefersReducedMotion ? 0 : Math.floor(tickNow / 420) % 2;
      const landmarkCenterX = Math.round(width * 0.5);
      const bakedSize = Math.round(Math.max(88, Math.min(128, height * 0.25)));
      const bakedAnchorY = horizonY - Math.round(bakedSize * 0.18);

      const drawHorizontalMist = (alpha = 0.22) => {
        const mistColor = realmSpec
          ? `${realmSpec.accentHex}38`
          : isHellThemed
            ? `rgba(251, 146, 60, ${alpha})`
            : isEasternEurope
              ? `rgba(216, 180, 254, ${alpha * 0.75})`
              : isArid
                ? `rgba(253, 224, 178, ${alpha * 0.85})`
                : `rgba(203, 213, 225, ${alpha * 0.8})`;
        const mistGrad = ctx.createLinearGradient(0, horizonY - 24, 0, horizonY + 12);
        mistGrad.addColorStop(0, 'rgba(0,0,0,0)');
        mistGrad.addColorStop(0.68, mistColor);
        mistGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = mistGrad;
        ctx.fillRect(0, horizonY - 24, width, 36);
      };

      // Atmospheric haze behind midground landmarks
      drawHorizontalMist(0.2);

      if (realmSpec) {
        // Bespoke Outer Realm Skyline Landmark & Flanking Props
        const rSz = Math.round(Math.max(92, Math.min(134, height * 0.27)));
        const flankSz = Math.round(Math.max(62, height * 0.17));
        if (realmKey === 'hell' || realmKey === 'xibalba') {
          drawEnvProp('prop_volcanic_crag', width * 0.14 - flankSz * 0.5, horizonY - flankSz * 0.88, flankSz, flankSz, 0.92);
          drawEnvProp('prop_volcanic_crag', width * 0.86 - flankSz * 0.5, horizonY - flankSz * 0.84, flankSz, flankSz, 0.92);
        } else if (realmKey === 'niflheim' || realmKey === 'valhalla' || realmKey === 'winter_dark') {
          drawEnvProp('prop_mountain_peak', width * 0.16 - flankSz * 0.5, horizonY - flankSz * 0.86, flankSz, flankSz, 0.86);
          drawEnvProp('prop_boulder_snow', width * 0.84 - flankSz * 0.4, horizonY - flankSz * 0.75, Math.round(flankSz * 0.8), Math.round(flankSz * 0.8), 0.88);
        } else if (realmKey === 'astral_archive' || realmKey === 'overvoid') {
          drawEnvProp('struct_obelisk', width * 0.18 - flankSz * 0.45, horizonY - flankSz * 0.86, flankSz * 0.9, flankSz * 0.9, 0.82);
          drawEnvProp('struct_obelisk', width * 0.82 - flankSz * 0.45, horizonY - flankSz * 0.86, flankSz * 0.9, flankSz * 0.9, 0.82);
        } else if (realmKey === 'iron_wood' || realmKey === 'hunting_grounds' || realmKey === 'uluru') {
          drawEnvProp(realmKey === 'uluru' ? 'prop_mesa_cliff' : 'tree_pine', width * 0.16 - flankSz * 0.5, horizonY - flankSz * 0.86, flankSz, flankSz, 0.88);
          drawEnvProp(realmKey === 'uluru' ? 'prop_mesa_cliff' : 'tree_pine', width * 0.84 - flankSz * 0.5, horizonY - flankSz * 0.86, flankSz, flankSz, 0.88);
        } else {
          drawEnvProp('struct_forum', width * 0.17 - flankSz * 0.45, horizonY - flankSz * 0.86, flankSz * 0.9, flankSz * 0.9, 0.72);
          drawEnvProp('struct_forum', width * 0.83 - flankSz * 0.45, horizonY - flankSz * 0.86, flankSz * 0.9, flankSz * 0.9, 0.72);
        }
        const realmGlow = ctx.createRadialGradient(
          landmarkCenterX,
          horizonY - rSz * 0.42,
          6,
          landmarkCenterX,
          horizonY - rSz * 0.42,
          rSz * 0.95
        );
        realmGlow.addColorStop(0, `${realmSpec.accentHex}3A`);
        realmGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = realmGlow;
        ctx.beginPath();
        ctx.arc(landmarkCenterX, horizonY - rSz * 0.42, rSz * 0.95, 0, Math.PI * 2);
        ctx.fill();
        if (realmSpec.landmarkKey) {
          drawEnvProp(realmSpec.landmarkKey, landmarkCenterX - rSz * 0.5, horizonY - rSz * 0.9, rSz, rSz, 0.96);
        }
      } else if (isHellCombatForTerrain(isHellThemed, terrainTile)) {
        const cragSz = Math.round(Math.max(70, height * 0.2));
        drawEnvProp('prop_volcanic_crag', width * 0.14 - cragSz * 0.5, horizonY - cragSz * 0.88, cragSz, cragSz, 0.92);
        drawEnvProp('prop_volcanic_crag', width * 0.86 - cragSz * 0.5, horizonY - cragSz * 0.84, cragSz, cragSz, 0.92);
        if (terrainTile === 'gates_tartarus') {
          const gSz = Math.round(Math.max(88, Math.min(126, height * 0.25)));
          if (!drawEnvProp('struct_gates_tartarus', landmarkCenterX - gSz * 0.5, horizonY - gSz * 0.9, gSz, gSz, 0.96)) {
            drawBakedSpecialLandmark(ctx, 'gates_tartarus', landmarkCenterX, bakedAnchorY, bakedSize, flamePhase);
          }
        } else if (terrainTile === 'portal') {
          const pSz = Math.round(Math.max(86, Math.min(124, height * 0.24)));
          if (!drawEnvProp('struct_portal_hell', landmarkCenterX - pSz * 0.5, horizonY - pSz * 0.9, pSz, pSz, 0.96)) {
            drawBakedSpecialLandmark(ctx, 'portal_hell', landmarkCenterX, bakedAnchorY, bakedSize, flamePhase);
          }
        }
      } else if (isPort) {
        const seaTop = Math.round(horizonY * 0.56);
        const seaGrad = ctx.createLinearGradient(0, seaTop, 0, horizonY);
        seaGrad.addColorStop(0, '#0C253E');
        seaGrad.addColorStop(0.55, '#133A5C');
        seaGrad.addColorStop(1, '#1D5580');
        ctx.fillStyle = seaGrad;
        ctx.fillRect(0, seaTop, width, horizonY - seaTop);

        // Harbor stone quay wall on left side
        const wallW = Math.round(width * 0.42);
        const quayH = 22;
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, horizonY - quayH - 1, wallW + 2, quayH + 2);
        ctx.fillStyle = '#334155';
        ctx.fillRect(0, horizonY - quayH, wallW, quayH);
        ctx.fillStyle = '#64748B';
        ctx.fillRect(0, horizonY - quayH, wallW, 4);
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(0, horizonY - quayH, wallW - 2, 1.5);
        for (let bx = 14; bx < wallW - 8; bx += 22) {
          ctx.fillStyle = '#1E293B';
          ctx.fillRect(bx, horizonY - quayH + 5, 1.5, quayH - 5);
          // Mooring bollards
          ctx.fillStyle = '#090D14';
          ctx.fillRect(bx - 3, horizonY - quayH - 6, 7, 7);
          ctx.fillStyle = '#92400E';
          ctx.fillRect(bx - 2, horizonY - quayH - 5, 5, 5);
        }
        // Soft water foam along seawall & coast
        const foamGrad = ctx.createLinearGradient(0, horizonY - 3, 0, horizonY + 4);
        foamGrad.addColorStop(0, 'rgba(186, 230, 253, 0.55)');
        foamGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = foamGrad;
        ctx.fillRect(0, horizonY - 3, width, 7);

        const harborSz = Math.round(Math.max(76, height * 0.22));
        drawEnvProp('struct_port_house', width * 0.14 - harborSz * 0.5, horizonY - quayH - harborSz * 0.72, harborSz, harborSz, 0.96);
      } else if (terrainTile === 'town') {
        const flankSz = Math.round(bakedSize * 0.78);
        const flankY = horizonY - Math.round(flankSz * 0.18);
        if (!drawEnvProp('bldg_watchtower', width * 0.2 - flankSz * 0.5, horizonY - flankSz * 0.9, flankSz, flankSz, 0.94)) {
          drawBakedWorldBuilding(ctx, 'watchtower', width * 0.2, flankY, flankSz, biome, isNightFlag, flamePhase);
        }
        if (!drawEnvProp('bldg_cottage', width * 0.8 - flankSz * 0.5, horizonY - flankSz * 0.88, flankSz, flankSz, 0.94)) {
          drawBakedWorldBuilding(ctx, 'cottage', width * 0.8, flankY, flankSz, biome, isNightFlag, flamePhase);
        }
        const townHdSz = Math.round(Math.max(92, Math.min(132, height * 0.26)));
        if (!drawEnvProp('struct_town_citadel', landmarkCenterX - townHdSz * 0.5, horizonY - townHdSz * 0.9, townHdSz, townHdSz, 0.98)) {
          drawBakedTownStructure(ctx, landmarkCenterX, bakedAnchorY, bakedSize, biome, isNightFlag, flamePhase);
        }
      } else if (terrainTile === 'building') {
        const keepHdSz = Math.round(Math.max(88, Math.min(126, height * 0.25)));
        if (!drawEnvProp('bldg_civic_keep', landmarkCenterX - keepHdSz * 0.5, horizonY - keepHdSz * 0.9, keepHdSz, keepHdSz, 0.96)) {
          drawBakedWorldBuilding(ctx, 'citadel_keep', landmarkCenterX, bakedAnchorY, bakedSize, biome, isNightFlag, flamePhase);
        }
      } else if (
        terrainTile === 'portal' ||
        terrainTile === 'astral_spire' ||
        terrainTile === 'pale_bastion' ||
        terrainTile === 'gates_tartarus' ||
        terrainTile === 'colosseum'
      ) {
        const specialHdMap: Record<string, HdEnvPropKey> = {
          portal: 'struct_portal_aegean',
          astral_spire: 'struct_astral_spire',
          pale_bastion: 'struct_pale_bastion',
          gates_tartarus: 'struct_gates_tartarus',
          colosseum: 'struct_colosseum',
        };
        const spSz = Math.round(Math.max(88, Math.min(126, height * 0.25)));
        if (!drawEnvProp(specialHdMap[terrainTile], landmarkCenterX - spSz * 0.5, horizonY - spSz * 0.9, spSz, spSz, 0.96)) {
          drawBakedSpecialLandmark(ctx, terrainTile, landmarkCenterX, bakedAnchorY, bakedSize, flamePhase);
        }
      } else if (
        terrainTile === 'stone_circle' ||
        terrainTile === 'labyrinth' ||
        terrainTile === 'forum' ||
        terrainTile === 'ziggurat' ||
        terrainTile === 'sun_temple' ||
        terrainTile === 'pagoda' ||
        terrainTile === 'stepwell' ||
        terrainTile === 'clay_ruin' ||
        terrainTile === 'obelisk' ||
        terrainTile === 'shrine' ||
        terrainTile === 'spell_shop'
      ) {
        const tileToEnvKey: Record<string, HdEnvPropKey> = {
          stone_circle: 'struct_stone_circle',
          labyrinth: 'struct_labyrinth',
          forum: 'struct_forum',
          ziggurat: 'struct_ziggurat',
          sun_temple: 'struct_sun_temple',
          pagoda: 'struct_pagoda',
          stepwell: 'struct_stepwell',
          clay_ruin: 'struct_clay_ruin',
          obelisk: 'struct_obelisk',
          shrine: 'struct_shrine_fountain',
          spell_shop: 'struct_spell_shop',
        };
        const propKey = tileToEnvKey[terrainTile];
        const monSz = Math.round(Math.max(80, Math.min(118, height * 0.24)));
        if (terrainTile === 'shrine') {
          const glow = ctx.createRadialGradient(
            landmarkCenterX,
            horizonY - monSz * 0.35,
            4,
            landmarkCenterX,
            horizonY - monSz * 0.35,
            monSz * 0.85
          );
          glow.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
          glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(landmarkCenterX, horizonY - monSz * 0.35, monSz * 0.85, 0, Math.PI * 2);
          ctx.fill();
        }
        drawEnvProp(propKey, landmarkCenterX - monSz * 0.5, horizonY - monSz * 0.9, monSz, monSz, 0.96);
      } else if (terrainTile === 'red_outback' || terrainTile === 'sand') {
        const mesaSz = Math.round(Math.max(78, height * 0.22));
        const cacSz = Math.round(Math.max(46, height * 0.13));
        drawEnvProp('prop_mesa_cliff', width * 0.28 - mesaSz * 0.5, horizonY - mesaSz * 0.84, mesaSz, mesaSz, 0.9);
        drawEnvProp('prop_cactus', width * 0.74 - cacSz * 0.5, horizonY - cacSz * 0.92, cacSz, cacSz, 0.92);
      } else if (terrainTile === 'tundra') {
        const pkSz = Math.round(Math.max(82, height * 0.23));
        const bldSz = Math.round(Math.max(48, height * 0.13));
        drawEnvProp('prop_mountain_peak', width * 0.24 - pkSz * 0.5, horizonY - pkSz * 0.86, pkSz, pkSz, 0.9);
        drawEnvProp('prop_boulder_snow', width * 0.76 - bldSz * 0.5, horizonY - bldSz * 0.86, bldSz, bldSz, 0.92);
      } else if (isEasternEurope) {
        const keepSz = Math.round(Math.max(78, Math.min(114, height * 0.22)));
        if (!drawEnvProp('bldg_civic_keep', landmarkCenterX - keepSz * 0.5, horizonY - keepSz * 0.88, keepSz, keepSz, 0.86)) {
          drawBakedWorldBuilding(ctx, 'citadel_keep', landmarkCenterX, bakedAnchorY, Math.round(bakedSize * 0.86), 'eastern_europe', isNightFlag, flamePhase);
        }
      } else if (isAfrica) {
        // Great Pyramids horizon silhouettes with sunlit & shadowed faces
        const px = landmarkCenterX;
        const pH = Math.round(Math.max(36, horizonY * 0.34));
        ctx.beginPath();
        ctx.moveTo(px - pH, horizonY);
        ctx.lineTo(px, horizonY - pH);
        ctx.lineTo(px, horizonY);
        ctx.closePath();
        ctx.fillStyle = isDaytime ? '#9A632C' : '#6F401D';
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(px, horizonY - pH);
        ctx.lineTo(px + pH, horizonY);
        ctx.lineTo(px, horizonY);
        ctx.closePath();
        ctx.fillStyle = isDaytime ? '#5B3415' : '#3E200E';
        ctx.fill();
      } else if (isUk || biome === 'europe') {
        const wtSz = Math.round(Math.max(74, Math.min(108, height * 0.21)));
        if (!drawEnvProp('bldg_watchtower', landmarkCenterX - wtSz * 0.5, horizonY - wtSz * 0.88, wtSz, wtSz, 0.86)) {
          drawBakedWorldBuilding(ctx, 'watchtower', landmarkCenterX, bakedAnchorY, Math.round(bakedSize * 0.8), biome, isNightFlag, flamePhase);
        }
      } else if (isAncientGreece) {
        drawEnvProp('struct_forum', landmarkCenterX - 46, horizonY - 82, 92, 92, 0.82);
      } else if (isSouthernEurope) {
        // Soft Distant Roman Aqueduct Arches across horizon valley
        const ax = Math.round(width * 0.28);
        const aqW = Math.round(width * 0.44);
        const aqH = Math.round(Math.max(24, horizonY * 0.24));
        ctx.fillStyle = isDaytime ? 'rgba(91, 63, 96, 0.65)' : 'rgba(48, 32, 54, 0.78)';
        ctx.fillRect(ax, horizonY - aqH, aqW, 5);
        const arches = 6;
        const pillarStep = aqW / arches;
        for (let p = 0; p <= arches; p++) {
          ctx.fillRect(ax + p * pillarStep - 3, horizonY - aqH, 6, aqH);
        }
      }

      // 4. High-Detail Smoothed Arena Ground Plane & Biome/Stone Transitions
      const floorStops = realmSpec
        ? realmSpec.floorStops
        : isHellThemed
          ? ['#3A1115', '#21070A', '#0E0305']
          : isPort
            ? ['#614128', '#462D1A', '#29190E']
            : isEasternEurope
              ? ['#322B3B', '#221D29', '#141019']
              : terrainTile === 'labyrinth' ||
                  terrainTile === 'forum' ||
                  terrainTile === 'stone_circle' ||
                  terrainTile === 'colosseum' ||
                  terrainTile === 'town' ||
                  terrainTile === 'building' ||
                  isFountain
                ? ['#3F4856', '#2B323D', '#181D25']
                : isAustralia
                  ? ['#7C3E26', '#562919', '#32160E']
                  : isArid
                    ? ['#6B4B2E', '#4B331E', '#2B1D11']
                    : isCold
                      ? ['#354D61', '#243647', '#14202B']
                      : ['#2D4A35', '#1E3324', '#111C15'];

      const floorGrad = ctx.createLinearGradient(0, horizonY, 0, height);
      floorGrad.addColorStop(0, floorStops[0]);
      floorGrad.addColorStop(0.5, floorStops[1]);
      floorGrad.addColorStop(1, floorStops[2]);
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, horizonY, width, floorH);

      if (realmSpec?.hasMagmaGlow || (!realmSpec && isHellThemed)) {
        // Smoothed volcanic basalt + organic glowing ember veins
        const magmaGlow = ctx.createRadialGradient(
          width * 0.5,
          horizonY + floorH * 0.42,
          20,
          width * 0.5,
          horizonY + floorH * 0.42,
          width * 0.46
        );
        magmaGlow.addColorStop(0, 'rgba(234, 88, 12, 0.14)');
        magmaGlow.addColorStop(0.6, 'rgba(185, 28, 28, 0.08)');
        magmaGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = magmaGlow;
        ctx.fillRect(0, horizonY, width, floorH);

        ctx.save();
        ctx.lineCap = 'round';
        for (let f = 0; f < 6; f++) {
          const fx = width * (0.12 + f * 0.15);
          const fy = horizonY + floorH * (0.28 + ((f * 17) % 5) * 0.12);
          ctx.strokeStyle = f % 2 === 0 ? 'rgba(251, 146, 60, 0.34)' : 'rgba(220, 38, 38, 0.28)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(fx, fy);
          ctx.quadraticCurveTo(fx + 22, fy + 7, fx + 44, fy - 3);
          ctx.stroke();
        }
        ctx.restore();
      } else {
        // Crisp HD world-spec terrain pattern without mirror seams or giant stretched blocks
        const effectiveFloorTile: TileType | undefined =
          realmKey === 'niflheim'
            ? 'tundra'
            : realmKey === 'uluru'
              ? 'red_outback'
              : realmKey === 'xibalba'
                ? 'ziggurat'
                : realmKey === 'the_jade'
                  ? 'pagoda'
                  : realmKey === 'stonehenge'
                    ? 'stone_circle'
                    : realmKey === 'marble_pantheon'
                      ? 'forum'
                      : terrainTile;
        const arenaFloorPat = getHdTerrainPattern(
          effectiveFloorTile === 'water' || effectiveFloorTile === 'port' ? 'road' : (effectiveFloorTile ?? 'meadow'),
          ctx
        );
        if (arenaFloorPat) {
          ctx.save();
          ctx.imageSmoothingEnabled = false;
          if (typeof DOMMatrix !== 'undefined' && typeof arenaFloorPat.setTransform === 'function') {
            arenaFloorPat.setTransform(
              new DOMMatrix().translate(0, horizonY).scale(HD_TERRAIN_PATTERN_SCALE * 0.92, HD_TERRAIN_PATTERN_SCALE * 0.68)
            );
          }
          ctx.globalAlpha = realmSpec ? 0.36 : 0.62;
          ctx.fillStyle = arenaFloorPat;
          ctx.fillRect(0, horizonY, width, floorH);
          ctx.restore();
        }
        if (realmSpec?.hasAstralRings || realmSpec?.hasCavernVault) {
          const realmFloorGlow = ctx.createRadialGradient(
            width * 0.5,
            horizonY + floorH * 0.45,
            16,
            width * 0.5,
            horizonY + floorH * 0.45,
            width * 0.46
          );
          realmFloorGlow.addColorStop(0, `${realmSpec.accentHex}2A`);
          realmFloorGlow.addColorStop(0.65, `${realmSpec.accentHex}0D`);
          realmFloorGlow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = realmFloorGlow;
          ctx.fillRect(0, horizonY, width, floorH);
        }
      }

      // Soft Horizon Ambient Occlusion & Atmospheric Transition
      const depthHaze = ctx.createLinearGradient(0, horizonY, 0, horizonY + Math.max(28, floorH * 0.45));
      depthHaze.addColorStop(0, 'rgba(6, 10, 16, 0.52)');
      depthHaze.addColorStop(0.28, 'rgba(6, 10, 16, 0.18)');
      depthHaze.addColorStop(1, 'rgba(6, 10, 16, 0)');
      ctx.fillStyle = depthHaze;
      ctx.fillRect(0, horizonY, width, Math.max(28, floorH * 0.45));

      // Soft Blended Arena Courtyard Dais / Combat Clearing
      const isArchitecturalArena =
        isEasternEurope ||
        isPort ||
        isFountain ||
        terrainTile === 'labyrinth' ||
        terrainTile === 'forum' ||
        terrainTile === 'stone_circle' ||
        terrainTile === 'road' ||
        terrainTile === 'town' ||
        terrainTile === 'building' ||
        terrainTile === 'colosseum' ||
        terrainTile === 'astral_spire' ||
        terrainTile === 'pale_bastion' ||
        terrainTile === 'gates_tartarus';

      const stageCx = width * 0.5;
      const stageCy = horizonY + floorH * 0.46;
      const stageRx = Math.min(width * 0.43, 460);
      const stageRy = Math.min(floorH * 0.36, 150);

      if (isArchitecturalArena) {
        // Smooth stone battle dais blended into outer ground via feathered radial gradient
        ctx.save();
        ctx.translate(stageCx, stageCy);
        ctx.scale(1, stageRy / Math.max(1, stageRx));
        const stoneGrad = ctx.createRadialGradient(0, 0, stageRx * 0.25, 0, 0, stageRx);
        stoneGrad.addColorStop(0, isPort ? 'rgba(92, 62, 38, 0.34)' : 'rgba(71, 85, 105, 0.30)');
        stoneGrad.addColorStop(0.75, isPort ? 'rgba(70, 45, 26, 0.22)' : 'rgba(51, 65, 85, 0.20)');
        stoneGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = stoneGrad;
        ctx.beginPath();
        ctx.arc(0, 0, stageRx, 0, Math.PI * 2);
        ctx.fill();

        // Concentric soft beveled stone ring
        ctx.strokeStyle = isPort ? 'rgba(217, 162, 92, 0.16)' : 'rgba(148, 163, 184, 0.18)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, stageRx * 0.82, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(15, 23, 42, 0.26)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, stageRx * 0.56, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else {
        // Natural Biome Organic Battle Clearing (soft feathered clearing patch)
        ctx.save();
        ctx.translate(stageCx, stageCy);
        ctx.scale(1, stageRy / Math.max(1, stageRx));
        const clearGrad = ctx.createRadialGradient(0, 0, stageRx * 0.18, 0, 0, stageRx);
        clearGrad.addColorStop(
          0,
          isCold
            ? 'rgba(148, 184, 212, 0.14)'
            : isArid
              ? 'rgba(180, 130, 82, 0.16)'
              : 'rgba(104, 138, 96, 0.14)'
        );
        clearGrad.addColorStop(0.7, 'rgba(16, 24, 18, 0.08)');
        clearGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = clearGrad;
        ctx.beginPath();
        ctx.arc(0, 0, stageRx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Hero & Enemy Ground Stage Foot Pools
      const drawFootSpotlight = (cx: number, cy: number, rx: number, ry: number, rimCol: string, glowCol: string) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, ry / Math.max(1, rx));
        const spotGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, rx);
        spotGrad.addColorStop(0, glowCol);
        spotGrad.addColorStop(0.75, 'rgba(255, 255, 255, 0.03)');
        spotGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = spotGrad;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = rimCol;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(0, 0, rx * 0.9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      };

      const heroStageX = width * 0.25;
      const enemyStageX = width * 0.75;
      const footY = horizonY + floorH * 0.45;
      drawFootSpotlight(
        heroStageX,
        footY,
        Math.min(92, width * 0.13),
        Math.min(22, floorH * 0.07),
        'rgba(148, 163, 184, 0.16)',
        realmSpec
          ? `${realmSpec.accentHex}1A`
          : isHellThemed
            ? 'rgba(249, 115, 22, 0.09)'
            : 'rgba(255, 255, 255, 0.06)'
      );
      drawFootSpotlight(
        enemyStageX,
        footY,
        Math.min(104, width * 0.15),
        Math.min(25, floorH * 0.08),
        realmSpec
          ? `${realmSpec.accentHex}44`
          : isBoss || isRaid
            ? 'rgba(248, 113, 113, 0.22)'
            : 'rgba(148, 163, 184, 0.16)',
        realmSpec
          ? `${realmSpec.accentHex}24`
          : isBoss || isRaid
            ? 'rgba(220, 38, 38, 0.11)'
            : 'rgba(255, 255, 255, 0.05)'
      );

      // Boss / Raid Anti-Aliased Ritual Sigil on Enemy Side
      if (isBoss || isRaid || realmSpec) {
        const pulse = prefersReducedMotion ? 0.42 : 0.28 + 0.18 * Math.sin(tickNow * 0.004);
        const sigilCol = realmSpec
          ? `${realmSpec.accentHex}70`
          : isRaid || isEasternEurope
            ? `rgba(248, 113, 113, ${pulse.toFixed(2)})`
            : `rgba(251, 191, 36, ${pulse.toFixed(2)})`;
        ctx.save();
        ctx.translate(enemyStageX, footY);
        ctx.scale(1, 0.26);
        ctx.strokeStyle = sigilCol;
        ctx.lineWidth = 1.8;
        const rOuter = Math.min(94, width * 0.13);
        ctx.beginPath();
        ctx.arc(0, 0, rOuter, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, rOuter * 0.68, 0, Math.PI * 2);
        ctx.stroke();
        for (let a = 0; a < 4; a++) {
          const ang = (a * Math.PI) / 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * rOuter * 0.55, Math.sin(ang) * rOuter * 0.55);
          ctx.lineTo(Math.cos(ang) * rOuter * 1.04, Math.sin(ang) * rOuter * 1.04);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Soft Foreground Corner Framing Props (Low-Contrast HD Flora/Boulders so combat foreground pops cleanly)
      if (!isHellThemed && !isPort) {
        const edgeFlora: HdEnvPropKey = isCold
          ? 'prop_boulder_snow'
          : isArid
            ? 'prop_cactus'
            : isCherry || biome === 'uk' || biome === 'europe'
              ? 'prop_wildflowers'
              : 'prop_reeds_marsh';
        const propSz = Math.round(Math.max(44, Math.min(72, height * 0.11)));
        drawEnvProp(edgeFlora, 8, height - propSz * 0.85, propSz, propSz, 0.42);
        drawEnvProp(edgeFlora, width - propSz - 8, height - propSz * 0.85, propSz, propSz, 0.42);
      }

      // 5. Smooth Ambient Weather & Biome Particles
      particles.forEach((p) => {
        if (!prefersReducedMotion) {
          p.rx += p.vx / Math.max(320, width);
          p.ry += p.vy / Math.max(240, height);
          if (p.ry > 1) {
            p.ry = 0;
            p.rx = (p.rx + 0.13) % 1;
          } else if (p.ry < 0) {
            p.ry = 1;
          }
          if (p.rx < 0) p.rx += 1;
          if (p.rx > 1) p.rx -= 1;
        }
        const px = p.rx * width;
        const py = p.ry * height;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        if (isUk && !isFountain) {
          ctx.fillRect(px, py, 1.4, 5);
        } else {
          ctx.beginPath();
          ctx.arc(px, py, p.size * 0.65, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.globalAlpha = 1.0;
    };

    const startMs = performance.now();
    const unsubEnv = subscribeHdEnvLoad(() => {
      if (prefersReducedMotion) {
        drawBackdrop(0);
      }
    });
    if (prefersReducedMotion) {
      drawBackdrop(0);
    } else {
      const render = (now: number) => {
        drawBackdrop(now - startMs);
        animationFrameId = requestAnimationFrame(render);
      };
      animationFrameId = requestAnimationFrame(render);
    }

    return () => {
      unsubEnv();
      window.removeEventListener('resize', handleResize);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
    };
  }, [biome, terrainTile, isBoss, isRaid, timeOfDay, optReduceAnim, optVfxQuality, optDisableWeather, isBloodMoon, isHellThemed, realmKey]);

  return canvasRef;
}

function isHellCombatForTerrain(isHellThemed: boolean, terrainTile?: TileType): boolean {
  return isHellThemed || terrainTile === 'gates_tartarus';
}

function TrainingCombatTargetSprite({
  encounterType,
  size,
  accentHex,
}: {
  encounterType: TrainingEncounterType;
  size: number;
  accentHex: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [spriteVersion, setSpriteVersion] = useState(0);

  useEffect(() => {
    preloadTrainingTargetSprites();
    return subscribeTrainingTargetSpriteLoad(() => setSpriteVersion((v) => v + 1));
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const sprite = getTrainingTargetSpriteCanvas(encounterType);
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    if (!sprite) return;
    const drawSize = encounterType === 'raid' ? Math.round(w * 0.94) : encounterType === 'boss' ? Math.round(w * 0.88) : Math.round(w * 0.82);
    const dx = Math.round((w - drawSize) / 2);
    const dy = Math.round(h - drawSize - 6);
    ctx.drawImage(sprite, dx, dy, drawSize, drawSize);
  }, [encounterType, spriteVersion]);

  return (
    <div className="relative flex items-center justify-center">
      <div
        aria-hidden="true"
        style={{
          background: `radial-gradient(circle, ${accentHex}44 0%, ${accentHex}12 56%, transparent 74%)`,
        }}
        className="pointer-events-none absolute -inset-4 rounded-full blur-md"
      />
      <canvas
        ref={canvasRef}
        width={224}
        height={224}
        style={{ width: size, height: size, imageRendering: 'pixelated' }}
        className="relative z-10 pixelated select-none -scale-x-100"
        aria-label={`${TRAINING_ENCOUNTER_PROFILES[encounterType].targetName} 64-bit combat sprite`}
      />
    </div>
  );
}

export function CombatArena({
  hero,
  entity,
  forgeEndgame,
  outerRealmProgress,
  carryover,
  customEnemyTemplate,
  activeWeather: propWeather,
  timeOfDay: propTimeOfDay = 'day',
  coopConfig,
  onRecentCastsChange,
  onOpenLogOverlay,
  onSyncActiveBattle,
  onCombatLogStreamEntry,
  onBattleArchiveReady,
  onInspectEncyclopaedia,
  onVictory,
  onDefeat,
  onFlee,
  onEchoTriggered,
  onRaidProgressUpdate,
  onUseBattleConsumable,
  onClaimRealmShrineBlessing,
  trainingConfig = null,
  onTrainingEnd,
}: CombatArenaProps) {
  const isTrainingEncounter = Boolean(trainingConfig);
  const isTrainingInfiniteHp = Boolean(trainingConfig?.healthMode === 'infinite');
  const trainingProfile = trainingConfig
    ? TRAINING_ENCOUNTER_PROFILES[trainingConfig.encounterType]
    : null;
  const trainingArmor = trainingConfig
    ? TRAINING_ARMOR_PRESETS[trainingConfig.armorPreset]
    : null;
  const [trainingPeakHit, setTrainingPeakHit] = useState(0);
  const trainingPeakHitRef = useRef(0);
  const perfSettings = usePerformanceSettings();
  const ascensionId = useMemo(() => getEffectiveAscensionId(hero), [hero]);
  const isAscendedHero = Boolean(ascensionId);
  const isRaidEncounter = Boolean(entity.isRaid);
  const effectiveEntityRaidTier = isRaidEncounter
    ? isAscendedHero
      ? Math.max(12, entity.raidTier ?? entity.tier ?? 1)
      : (entity.raidTier ?? entity.tier)
    : entity.tier;
  const raidDef = useMemo(
    () => (entity.isRaid ? RAID_BOSSES[entity.enemyId] ?? null : null),
    [entity.isRaid, entity.enemyId]
  );
  const activeRaidIntensity: RaidIntensity =
    entity.raidIntensity ?? entity.raidState?.raidIntensity ?? hero.raidIntensity ?? 'standard';
  const [initialRaidState] = useState<PersistentRaidState | null>(() => {
    if (!entity.isRaid) return null;
    if (entity.raidState && entity.raidState.currentHp > 0) {
      if (isAscendedHero && entity.raidState.tier < 12) {
        const promoted = createInitialRaidState(entity.enemyId, 12, entity.raidState.raidIntensity ?? activeRaidIntensity);
        const hpRatio = entity.raidState.maxHp > 0 ? entity.raidState.currentHp / entity.raidState.maxHp : 1;
        return {
          ...promoted,
          currentHp: Math.max(1, Math.round(promoted.maxHp * hpRatio)),
          totalDamageDealt: entity.raidState.totalDamageDealt,
          attempts: entity.raidState.currentHp < entity.raidState.maxHp ? entity.raidState.attempts + 1 : entity.raidState.attempts,
          lastUpdatedAt: Date.now(),
        };
      }
      return {
        ...entity.raidState,
        raidIntensity: entity.raidState.raidIntensity ?? activeRaidIntensity,
        attempts:
          entity.raidState.currentHp < entity.raidState.maxHp
            ? entity.raidState.attempts + 1
            : entity.raidState.attempts,
        lastUpdatedAt: Date.now(),
      };
    }
    return createInitialRaidState(entity.enemyId, effectiveEntityRaidTier, activeRaidIntensity);
  });
  const bestiaryEntry =
    ENEMY_BESTIARY[entity.enemyId] ??
    CUSTOM_ENDGAME_BESTIARY[entity.enemyId] ??
    getGauntletBossTemplateFallback(entity.enemyId) ??
    (isImmortalEnemyId(entity.enemyId)
      ? buildImmortalEnemyTemplate(entity.enemyId, isAscendedHero)
      : undefined);
  const fallbackEnemyTemplate: EnemyTemplate = useMemo(
    () => ({
      id: entity.enemyId || 'unknown_foe',
      name: entity.name || 'Roaming Marauder',
      biome: entity.biome || 'uk',
      tier: Math.max(1, entity.tier || 1),
      level: Math.max(1, entity.level || 1),
      isBoss: Boolean(entity.isBoss),
      hp: 65 + Math.max(1, entity.level || 1) * 14,
      atk: 12 + Math.max(1, entity.level || 1) * 2,
      mag: 10 + Math.max(1, entity.level || 1) * 2,
      def: 8 + Math.max(1, entity.level || 1),
      spd: 12,
      xpReward: 24 + Math.max(1, entity.level || 1) * 4,
      goldReward: 16 + Math.max(1, entity.level || 1) * 3,
      weakness: 'fire',
      signatureSkill: {
        name: 'Feral Strike',
        element: 'physical',
        multiplier: 1.25,
      },
    }),
    [entity.biome, entity.enemyId, entity.isBoss, entity.level, entity.name, entity.tier]
  );
  const baseEnemyTemplate = customEnemyTemplate ?? bestiaryEntry ?? fallbackEnemyTemplate;
  const enemyTemplate = useMemo(() => {
    if (customEnemyTemplate) {
      return customEnemyTemplate;
    }
    if (entity.isRaid) {
      const scaled = scaleRaidBossForTier(
        entity.enemyId,
        effectiveEntityRaidTier,
        activeRaidIntensity
      );
      return initialRaidState ? { ...scaled, hp: initialRaidState.maxHp } : scaled;
    }
    return (
      scaleRoamingEntity(entity, hero.tier, { isAscended: isAscendedHero }) ??
      scaleEnemyForHeroTier(baseEnemyTemplate, hero.tier, {
        biome: entity.biome,
        forceAscendedTier12: isAscendedHero && (Boolean(entity.isBoss) || Boolean(entity.isDungeonEncounter)),
      })
    );
  }, [customEnemyTemplate, entity, baseEnemyTemplate, hero.tier, initialRaidState, activeRaidIntensity, isAscendedHero, effectiveEntityRaidTier]);
  const archetypeInfo = ARCHETYPE_TREES[hero.archetype];
  const regionInfo = BIOMES[entity.biome];
  const [rolledWeather] = useState<WeatherDefinition>(() => rollWeatherForBiome(entity.biome));
  const activeWeather = propWeather ?? rolledWeather;
  const immortalDef: ImmortalEncounterDef | null = useMemo(
    () => (isImmortalEnemyId(enemyTemplate.id) ? IMMORTAL_ENCOUNTERS[enemyTemplate.id] : null),
    [enemyTemplate.id]
  );
  const isInfiniteHpBoss = Boolean(
    enemyTemplate.isInfiniteHp === false
      ? false
      : raidDef?.isInfiniteHp || enemyTemplate.isInfiniteHp || enemyTemplate.isImmortalTrial || immortalDef
  );
  const [coopMode, setCoopMode] = useState<'solo' | 'host' | 'guest'>(() => coopConfig?.mode ?? 'solo');
  const coopModeRef = useRef(coopMode);
  coopModeRef.current = coopMode;
  const [coopPartnerUnit, setCoopPartnerUnit] = useState<CoopCombatUnitSnapshot | null>(() => {
    if (!coopConfig?.partnerHero || coopConfig.partnerDisconnected) return null;
    return buildCoopUnitSnapshot(coopConfig.partnerHero, undefined, forgeEndgame);
  });
  const coopPartnerUnitRef = useRef(coopPartnerUnit);
  coopPartnerUnitRef.current = coopPartnerUnit;
  const effectiveEnemyMaxHp = useMemo(() => {
    if (isInfiniteHpBoss) return enemyTemplate.hp;
    if (coopConfig?.enemyMaxHpOverride && coopConfig.enemyMaxHpOverride > 0) {
      return coopConfig.enemyMaxHpOverride;
    }
    if (coopMode !== 'solo' && coopPartnerUnit) {
      return computeCoopScaledEnemyHp(enemyTemplate.hp, isInfiniteHpBoss);
    }
    return enemyTemplate.hp;
  }, [isInfiniteHpBoss, enemyTemplate.hp, coopConfig?.enemyMaxHpOverride, coopMode, coopPartnerUnit]);
  const isStandardRealmGodBattle = Boolean(immortalDef && !isInfiniteHpBoss);
  const standardRealmYieldFloorHp = isStandardRealmGodBattle
    ? Math.max(1, Math.ceil(effectiveEnemyMaxHp * 0.01))
    : 0;
  const [guestActionPending, setGuestActionPending] = useState(false);
  const isHellCombat = Boolean(raidDef?.isHellThemed || enemyTemplate.isHellThemed);
  const isMythicRaid = Boolean(isRaidEncounter && activeRaidIntensity === 'mythic');
  const isBossWithRaidMechanics = Boolean(isRaidEncounter || immortalDef);
  const computeEnrageMultiplier = (stacks: number): number => {
    if (stacks <= 0) return 1;
    if (isInfiniteHpBoss && isRaidEncounter) {
      return isMythicRaid
        ? 1 + stacks * 0.55 + Math.pow(Math.max(0, stacks - 2), 1.55) * 0.24
        : 1 + stacks * 0.45 + Math.pow(Math.max(0, stacks - 2), 1.45) * 0.18;
    }
    if (isMythicRaid) {
      return 1 + stacks * 0.22 + Math.pow(Math.max(0, stacks - 2), 1.25) * 0.08;
    }
    return 1 + stacks * 0.15;
  };
  const computeEnrageSpdBonus = (stacks: number): number =>
    stacks > 0 ? stacks * (isMythicRaid ? 6 : 4) : 0;
  const computeBeelzebubDamageEnrageCount = (totalDmg: number): number => {
    if (totalDmg <= 0) return 0;
    return Math.floor((-1 + Math.sqrt(1 + (8 * totalDmg) / 250_000)) / 2);
  };
  const applyAdditiveDmgPool = (base: number, bonusPct: number, capPct = 350): number =>
    Math.max(1, Math.round(base * (1 + Math.max(-60, Math.min(capPct, bonusPct)) / 100)));

  const isBloodMoonCombat = Boolean(activeWeather.nightOnly) && propTimeOfDay === 'night';
  const isRaidWeatherResonant = Boolean(
    isRaidEncounter && raidDef && activeWeather.id === raidDef.weatherSynergy.weatherId
  );
  const dungeonThemeMeta = entity.isDungeonEncounter
    ? getDungeonThemeMeta(entity.dungeonTheme)
    : null;
  const biomeCanvasRef = useBiomeCanvasBackground(
    enemyTemplate.biome,
    entity.terrainTile,
    enemyTemplate.isBoss,
    isRaidEncounter,
    propTimeOfDay,
    {
      reduceAnimations: perfSettings.reduceAnimations,
      vfxQuality: perfSettings.vfxQuality,
      disableWeatherOverlays: perfSettings.disableWeatherOverlays,
    },
    isBloodMoonCombat,
    isHellCombat,
    immortalDef?.realmKey
  );
  const levelGapMods = useMemo(() => {
    const base = computeLevelGapModifiers(hero.level, enemyTemplate.level, { isAscendedHero });
    if (ascensionId === 'monk_astral') {
      return {
        ...base,
        statusResistPenalty: 0,
        heroOutgoingMult: Math.max(1, base.heroOutgoingMult),
      };
    }
    return base;
  }, [hero.level, enemyTemplate.level, isAscendedHero, ascensionId]);
  const enemyAffinities = useMemo(() => getEnemyAffinities(enemyTemplate), [enemyTemplate]);

  const heroStats = useMemo(() => computeHeroTotalStats(hero, forgeEndgame), [hero, forgeEndgame]);
  const ascensionDef = useMemo(() => getAscensionDef(ascensionId), [ascensionId]);
  const ascensionMasteryBonuses = useMemo(
    () => computeAscensionMasteryBonuses(hero, ascensionId),
    [hero, ascensionId]
  );
  const baseDruidForm: DruidFormId | null =
    hero.druidForm === 'bear' || hero.druidForm === 'dire_wolf' || hero.druidForm === 'storm_eagle'
      ? hero.druidForm
      : null;
  const [combatDruidForm, setCombatDruidForm] = useState<DruidFormId | null>(null);
  const combatDruidFormRef = useRef<DruidFormId | null>(null);
  const druidFormShiftWardTurnRef = useRef<number>(-1);
  const combatHeroStats = useMemo(() => {
    if (ascensionId !== 'warden_druid' || combatDruidForm === baseDruidForm) {
      return heroStats;
    }
    const hasDruidUltra = hasEquippedMythicTemplate(hero, 'ultra_warden_druid');
    const bearDefBase = baseDruidForm === 'bear' ? 1.35 : hasDruidUltra ? 1.1225 : 1;
    const bearAtkBase = baseDruidForm === 'bear' ? 1.15 : hasDruidUltra ? 1.0525 : 1;
    const bearWardBase = baseDruidForm === 'bear' ? 1.25 : hasDruidUltra ? 1.0875 : 1;
    const wolfSpdBase = baseDruidForm === 'dire_wolf' ? 1.25 : hasDruidUltra ? 1.0875 : 1;
    const wolfAtkBase = baseDruidForm === 'dire_wolf' ? 1.18 : hasDruidUltra ? 1.063 : 1;
    const eagleSpdBase = baseDruidForm === 'storm_eagle' ? 1.2 : hasDruidUltra ? 1.07 : 1;
    const eagleMagBase = baseDruidForm === 'storm_eagle' ? 1.2 : hasDruidUltra ? 1.07 : 1;
    const wolfCritBase = baseDruidForm === 'dire_wolf' ? 18 : hasDruidUltra ? 7 : 0;

    const baseAtk = heroStats.atk / (bearAtkBase * wolfAtkBase);
    const baseMag = heroStats.mag / eagleMagBase;
    const baseDef = heroStats.def / bearDefBase;
    const baseWard = heroStats.ward / bearWardBase;
    const baseSpd = heroStats.spd / (wolfSpdBase * eagleSpdBase);
    const baseCrit = heroStats.crit - wolfCritBase;

    const bearDefNext = combatDruidForm === 'bear' ? 1.35 : hasDruidUltra ? 1.1225 : 1;
    const bearAtkNext = combatDruidForm === 'bear' ? 1.15 : hasDruidUltra ? 1.0525 : 1;
    const bearWardNext = combatDruidForm === 'bear' ? 1.25 : hasDruidUltra ? 1.0875 : 1;
    const wolfSpdNext = combatDruidForm === 'dire_wolf' ? 1.25 : hasDruidUltra ? 1.0875 : 1;
    const wolfAtkNext = combatDruidForm === 'dire_wolf' ? 1.18 : hasDruidUltra ? 1.063 : 1;
    const eagleSpdNext = combatDruidForm === 'storm_eagle' ? 1.2 : hasDruidUltra ? 1.07 : 1;
    const eagleMagNext = combatDruidForm === 'storm_eagle' ? 1.2 : hasDruidUltra ? 1.07 : 1;
    const wolfCritNext = combatDruidForm === 'dire_wolf' ? 18 : hasDruidUltra ? 7 : 0;

    const atk = Math.round(baseAtk * bearAtkNext * wolfAtkNext);
    const mag = Math.round(baseMag * eagleMagNext);
    const def = Math.round(baseDef * bearDefNext);
    const ward = Math.round(baseWard * bearWardNext);
    const spd = Math.round(baseSpd * wolfSpdNext * eagleSpdNext);
    const crit = Math.min(98, Math.max(5, baseCrit + wolfCritNext));
    return { ...heroStats, atk, mag, def, spd, crit, ward };
  }, [ascensionId, baseDruidForm, combatDruidForm, hero, heroStats]);
  const maxHeroResource = combatHeroStats.maxResource;
  const runeBonuses = useMemo(
    () => computeSocketedRuneBonuses(forgeEndgame?.socketedSlotRunes),
    [forgeEndgame?.socketedSlotRunes]
  );
  const setBonuses = useMemo(
    () => computeEquippedRegionalSets(hero, resolveLootInstanceTemplate, forgeEndgame?.itemDropBiomes),
    [hero, forgeEndgame?.itemDropBiomes]
  );
  const obeliskBonuses = useMemo(() => computeObeliskPassiveBonuses(hero), [hero]);
  const realmShrineBonuses = useMemo(
    () => computeActiveRealmShrineBonuses(hero.claimedRealmBlessings),
    [hero.claimedRealmBlessings]
  );
  const affixBonuses = useMemo(() => {
    const baseAffix = computeEquippedAffixBonuses(hero, resolveLootInstanceTemplate);
    return {
      ...baseAffix,
      critMultPct: baseAffix.critMultPct + realmShrineBonuses.critDmgPct,
      bleedDotPct: baseAffix.bleedDotPct + realmShrineBonuses.dotPct + realmShrineBonuses.statusPct,
      elementalPct: baseAffix.elementalPct + realmShrineBonuses.elemDmgPct,
      dodgeParryPct: baseAffix.dodgeParryPct + realmShrineBonuses.dodgePct,
      statusResistPct: baseAffix.statusResistPct + realmShrineBonuses.statusPct,
      onHitRecovery:
        baseAffix.onHitRecovery +
        (realmShrineBonuses.healingPct > 0
          ? Math.max(2, Math.round(hero.maxHp * 0.015 * (realmShrineBonuses.healingPct / 5)))
          : 0),
    };
  }, [hero, realmShrineBonuses]);
  const astralBonuses = useMemo(
    () => computeAstralConstellationBonuses(hero, forgeEndgame),
    [hero, forgeEndgame]
  );
  const effectiveHeroMaxHp = astralBonuses.hasGlassAstralCannon ? 1 : hero.maxHp;
  const gauntletBlessings = hero.gauntletActiveRun?.active ? hero.gauntletActiveRun.blessings : null;
  const ancientsShrineActive = getActiveShrineRemainingSec(hero.activeShrineBuffs, 'ancients') > 0;
  const aegisShrineActive = getActiveShrineRemainingSec(hero.activeShrineBuffs, 'astral_aegis') > 0;
  const isStygianRiftEncounter =
    entity.enemyId === 'stygian_rift_add' ||
    entity.enemyId === 'charon_ferryman_boss' ||
    entity.enemyId === 'cerberus_hound_boss' ||
    entity.enemyId === 'fury_megaera_boss' ||
    entity.enemyId === 'echo_of_hades_boss' ||
    Boolean(entity.isRiftAdd);
  const dualWieldInfo = useMemo(
    () => getDualWieldStatInfo(hero),
    [hero]
  );
  const monkIsUnarmed = useMemo(
    () => hero.archetype === 'monk' && isHeroUnarmed(hero) && ascensionId !== 'monk_astral',
    [hero, ascensionId]
  );
  const monkHasQuarterstaff = useMemo(() => {
    if (hero.archetype !== 'monk') return false;
    const eq = getEquippedSlotItems(hero);
    return isQuarterstaffWeapon(eq.Weapon?.template);
  }, [hero]);
  const monkMastery = hero.monkMasteryBranch ?? 'tempest_striker';
  const sdIsUnarmed = useMemo(
    () => hero.archetype === 'sword_dancer' && isHeroUnarmed(hero),
    [hero]
  );
  const sdHasSword = useMemo(() => {
    if (hero.archetype !== 'sword_dancer') return false;
    const eq = getEquippedSlotItems(hero);
    return isSwordWeapon(eq.Weapon?.template);
  }, [hero]);
  const sdMastery = hero.swordDancerMasteryBranch ?? 'first_rank_ansei';
  const equippedGearMap = useMemo(
    () => getEquippedSlotItems(hero),
    [hero]
  );
  const hasBowEquipped = isBowWeapon(equippedGearMap.Weapon?.template);
  const hasCrossbowEquipped = isCrossbowWeapon(equippedGearMap.Weapon?.template);
  const hasQuiverEquipped = isQuiverOffHand(equippedGearMap['Off-Hand']?.template);
  const hasEquippedShield = isShieldEquipment(equippedGearMap['Off-Hand']?.template);
  const quiverVolleyStatusId: StatusEffectId = useMemo(() => {
    const qName = (equippedGearMap['Off-Hand']?.template.name ?? '').toLowerCase();
    if (/(venom|serpent|viper|toxic|ashen)/.test(qName)) return 'venom';
    if (/(astral|starlight|celestial|lunar|eclipse)/.test(qName)) return 'cursed';
    return 'bleeding';
  }, [equippedGearMap]);
  const isRogueRangedProf = hero.archetype === 'rogue' && (hasBowEquipped || hasCrossbowEquipped);
  const resourceTheme = CLASS_RESOURCE_BAR_THEMES[hero.archetype];
  const manaPotionCfg = getClassManaPotionConfig(hero.archetype);

  const hasFangsOfDuat = hasEquippedMythicTemplate(hero, 'apep_fangs_unlit_duat');
  const hasMirrorOfRa = hasEquippedMythicTemplate(hero, 'apep_mirror_ra_barge');
  const hasDuatShroud = hasEquippedMythicTemplate(hero, 'apep_duat_star_shroud');
  const hasCrownHorizon = hasEquippedMythicTemplate(hero, 'apep_crown_horizon_eater');
  const hasIchorKris = hasEquippedMythicTemplate(hero, 'talos_ichor_kris');
  const hasAnkleSeal = hasEquippedMythicTemplate(hero, 'talos_ankle_seal');
  const hasBrassCarapace = hasEquippedMythicTemplate(hero, 'talos_brass_carapace');

  const hasUltraWardenSpirit =
    ascensionId === 'warden_spirit' && hasEquippedMythicTemplate(hero, 'ultra_warden_spirit');
  const hasUltraWardenDruid =
    ascensionId === 'warden_druid' && hasEquippedMythicTemplate(hero, 'ultra_warden_druid');
  const hasUltraWarriorDreadnought =
    ascensionId === 'warrior_dreadnought' && hasEquippedMythicTemplate(hero, 'ultra_warrior_dreadnought');
  const hasUltraWarriorBerserker =
    ascensionId === 'warrior_berserker' && hasEquippedMythicTemplate(hero, 'ultra_warrior_berserker');
  const hasUltraMageAstralOmni =
    ascensionId === 'mage_astral_omnimancer' && hasEquippedMythicTemplate(hero, 'ultra_mage_astral_omnimancer');
  const hasUltraMageShadowWeaver =
    ascensionId === 'mage_shadow_weaver' && hasEquippedMythicTemplate(hero, 'ultra_mage_shadow_weaver');
  const hasUltraRogueNightblade =
    ascensionId === 'rogue_nightblade' && hasEquippedMythicTemplate(hero, 'ultra_rogue_nightblade');
  const hasUltraAstralCrossbow =
    hasCrossbowEquipped && hasEquippedMythicTemplate(hero, 'ultra_crossbow_astral_leviathan');
  const hasUltraRogueCrimsonDuelist =
    ascensionId === 'rogue_crimson_duelist' && hasEquippedMythicTemplate(hero, 'ultra_rogue_crimson_duelist');
  const hasUltraShadowmancerNecro =
    ascensionId === 'shadowmancer_necro_sovereign' && hasEquippedMythicTemplate(hero, 'ultra_shadowmancer_necro_sovereign');
  const hasUltraShadowmancerVoid =
    ascensionId === 'shadowmancer_void_channeler' && hasEquippedMythicTemplate(hero, 'ultra_shadowmancer_void_channeler');
  const hasUltraMonkEightLimb =
    ascensionId === 'monk_eight_limb' && hasEquippedMythicTemplate(hero, 'ultra_monk_eight_limb');
  const hasUltraMonkAstral =
    ascensionId === 'monk_astral' && hasEquippedMythicTemplate(hero, 'ultra_monk_astral');
  const hasUltraSdMasterAnsei =
    ascensionId === 'sword_dancer_master_ansei' && hasEquippedMythicTemplate(hero, 'ultra_sword_dancer_master_ansei');
  const hasUltraSdAstral =
    ascensionId === 'sword_dancer_astral' && hasEquippedMythicTemplate(hero, 'ultra_sword_dancer_astral');
  const hasUltraBloodCrimsonLord =
    ascensionId === 'blood_mage_crimson_lord' && hasEquippedMythicTemplate(hero, 'ultra_blood_mage_crimson_lord');
  const hasUltraBloodReaver =
    ascensionId === 'blood_mage_reaver' && hasEquippedMythicTemplate(hero, 'ultra_blood_mage_reaver');

  const regionalMythicBonuses = useMemo(() => {
    const legacyNamedIds = new Set([
      'apep_fangs_unlit_duat',
      'apep_mirror_ra_barge',
      'apep_duat_star_shroud',
      'apep_crown_horizon_eater',
      'talos_ichor_kris',
      'talos_ankle_seal',
      'talos_brass_carapace',
    ]);
    const equipped = getEquippedSlotItems(hero);
    const allEntries = Object.values(equipped).filter(
      (entry): entry is NonNullable<typeof entry> =>
        Boolean(entry?.template?.mythicMod)
    );
    const allMods = allEntries
      .map((entry) => entry.template.mythicMod!)
      .filter(Boolean);
    const nonLegacyMods = allEntries
      .filter((entry) => !legacyNamedIds.has(entry.template.templateId))
      .map((entry) => entry.template.mythicMod!)
      .filter(Boolean);

    const getRealmFactor = (_m: MythicCombatMod): number => 1;

    let incomingReducePct = realmShrineBonuses.mitigationPct;
    let bossDmgBonusPct = realmShrineBonuses.bossDmgPct;
    let critBonus = 0;
    let synergyBonus = 0;
    let resourceOnAttack = 0;
    let wardShieldPct = 0;
    let summonPowerPct = 0;
    const elementBonusPct: Record<string, number> = {};
    const statusOnHit: { id: StatusEffectId; chance: number }[] = [];
    const elementalProcs: NonNullable<MythicCombatMod['elementalProc']>[] = [];

    for (const m of nonLegacyMods) {
      const rf = getRealmFactor(m);
      if (m.incomingDmgReducePct) incomingReducePct += Math.round(m.incomingDmgReducePct * rf);
      if (m.bossDmgBonusPct) bossDmgBonusPct += Math.round(m.bossDmgBonusPct * rf);
      if (m.critBonus) critBonus += Math.round(m.critBonus * rf);
      if (m.synergyBonus) {
        synergyBonus += (m.synergyBonus > 2 ? m.synergyBonus / 100 : m.synergyBonus) * rf;
      }
      if (m.resourceOnAttack) resourceOnAttack += Math.round(m.resourceOnAttack * rf);
      if (m.wardShieldPct) wardShieldPct += Math.round(m.wardShieldPct * rf);
      if (m.summonPowerPct) summonPowerPct += Math.round(m.summonPowerPct * rf);
      if (m.elementBonus && m.bonusPct) {
        elementBonusPct[m.elementBonus] =
          (elementBonusPct[m.elementBonus] ?? 0) + Math.round(m.bonusPct * rf);
      }
      if (m.elementalProc) {
        elementalProcs.push({
          ...m.elementalProc,
          powerPct: Math.round(m.elementalProc.powerPct * rf),
        });
      }
      if (m.statusOnHit) statusOnHit.push(m.statusOnHit);
    }

    let lifestealPct = realmShrineBonuses.lifestealPct;
    let echoMissProd = 1;
    let echoStrikeMultPct = 0;
    let cheatDeathWardPct = 0;
    let wardRegenPct = 0;
    let thornsReflectPct = 0;
    let wardPiercePct = 0;
    let freeSkillMissProd = 1;

    // Class-altering Mythic niche aggregators (all 8 lineages)
    let warriorArmorToAtkPct = 0;
    let warriorGuardCounterPct = 0;
    let warriorPoiseOverflowCritBonus = 0;
    let warriorDualWieldBonusStrikePct = 0;
    let mageKeepSynergyPrimer = false;
    let mageManaSurgeScalingPct = 0;
    let mageMultiElementEchoPct = 0;
    let rogueCritDotExtendTurns = 0;
    let rogueStealthDoubleVolley = false;
    let rogueDodgeBackstabPct = 0;
    let wardenBonusSummonSlot = 0;
    let wardenPackCommandOnSkillChance = 0;
    let wardenWardDetonationPct = 0;
    let revenantOverhealToWardPct = 0;
    let revenantBloodFrenzyMaxPct = 0;
    let shadowmancerBonusComboPerSkill = 0;
    let shadowmancerFinisherRetainStacks = 0;
    let shadowmancerMirrorWraithPct = 0;
    let monkDoubleFlowOnShift = false;
    let monkShiftFreeStrikeMultPct = 0;
    let monkStanceFlowLoopPct = 0;
    let swordDancerBonusSpiritBladeCap = 0;
    let swordDancerDefendUnleashesBlades = false;
    let swordDancerSpiritTriggerPct = 0;
    let bloodMageHpCastAmplifyPct = 0;
    let omnimancerTriStatStrikePct = 0;

    for (const m of allMods) {
      const rf = getRealmFactor(m);
      if (m.lifestealPct) lifestealPct += Math.round(m.lifestealPct * rf);
      if (m.echoStrikeChance && m.echoStrikeChance > 0) {
        echoMissProd *= 1 - Math.min(0.9, m.echoStrikeChance);
        echoStrikeMultPct = Math.max(
          echoStrikeMultPct,
          Math.round((m.echoStrikeMultPct ?? 55) * rf)
        );
      }
      if (m.cheatDeathWardPct) {
        cheatDeathWardPct = Math.max(cheatDeathWardPct, Math.round(m.cheatDeathWardPct * rf));
      }
      if (m.wardRegenPct) wardRegenPct += Math.round(m.wardRegenPct * rf);
      if (m.thornsReflectPct) thornsReflectPct += Math.round(m.thornsReflectPct * rf);
      if (m.wardPiercePct) wardPiercePct += Math.round(m.wardPiercePct * rf);
      if (m.freeSkillChance && m.freeSkillChance > 0) {
        freeSkillMissProd *= 1 - Math.min(0.9, m.freeSkillChance);
      }
      if (m.warriorArmorToAtkPct) warriorArmorToAtkPct += Math.round(m.warriorArmorToAtkPct * rf);
      if (m.warriorGuardCounterPct) {
        warriorGuardCounterPct = Math.max(warriorGuardCounterPct, Math.round(m.warriorGuardCounterPct * rf));
      }
      if (m.warriorPoiseOverflowCritBonus) {
        warriorPoiseOverflowCritBonus += Math.round(m.warriorPoiseOverflowCritBonus * rf);
      }
      if (m.warriorDualWieldBonusStrikePct) {
        warriorDualWieldBonusStrikePct += Math.round(m.warriorDualWieldBonusStrikePct * rf);
      }
      if (m.mageKeepSynergyPrimer) mageKeepSynergyPrimer = true;
      if (m.mageManaSurgeScalingPct) mageManaSurgeScalingPct += Math.round(m.mageManaSurgeScalingPct * rf);
      if (m.mageMultiElementEchoPct) mageMultiElementEchoPct += Math.round(m.mageMultiElementEchoPct * rf);
      if (m.rogueCritDotExtendTurns) rogueCritDotExtendTurns += m.rogueCritDotExtendTurns;
      if (m.rogueStealthDoubleVolley) rogueStealthDoubleVolley = true;
      if (m.rogueDodgeBackstabPct) rogueDodgeBackstabPct += Math.round(m.rogueDodgeBackstabPct * rf);
      if (m.wardenBonusSummonSlot) wardenBonusSummonSlot += m.wardenBonusSummonSlot;
      if (m.wardenPackCommandOnSkillChance) {
        wardenPackCommandOnSkillChance = Math.max(
          wardenPackCommandOnSkillChance,
          m.wardenPackCommandOnSkillChance
        );
      }
      if (m.wardenWardDetonationPct) wardenWardDetonationPct += Math.round(m.wardenWardDetonationPct * rf);
      if (m.revenantOverhealToWardPct) revenantOverhealToWardPct += Math.round(m.revenantOverhealToWardPct * rf);
      if (m.revenantBloodFrenzyMaxPct) revenantBloodFrenzyMaxPct += Math.round(m.revenantBloodFrenzyMaxPct * rf);
      if (m.shadowmancerBonusComboPerSkill) shadowmancerBonusComboPerSkill += m.shadowmancerBonusComboPerSkill;
      if (m.shadowmancerFinisherRetainStacks) {
        shadowmancerFinisherRetainStacks = Math.max(
          shadowmancerFinisherRetainStacks,
          m.shadowmancerFinisherRetainStacks
        );
      }
      if (m.shadowmancerMirrorWraithPct) shadowmancerMirrorWraithPct += Math.round(m.shadowmancerMirrorWraithPct * rf);
      if (m.monkDoubleFlowOnShift) monkDoubleFlowOnShift = true;
      if (m.monkShiftFreeStrikeMultPct) {
        monkShiftFreeStrikeMultPct = Math.max(
          monkShiftFreeStrikeMultPct,
          Math.round(m.monkShiftFreeStrikeMultPct * rf)
        );
      }
      if (m.monkStanceFlowLoopPct) monkStanceFlowLoopPct += Math.round(m.monkStanceFlowLoopPct * rf);
      if (m.swordDancerBonusSpiritBladeCap) swordDancerBonusSpiritBladeCap += m.swordDancerBonusSpiritBladeCap;
      if (m.swordDancerDefendUnleashesBlades) swordDancerDefendUnleashesBlades = true;
      if (m.swordDancerSpiritTriggerPct) swordDancerSpiritTriggerPct += Math.round(m.swordDancerSpiritTriggerPct * rf);
      if (m.bloodMageHpCastAmplifyPct) bloodMageHpCastAmplifyPct += Math.round(m.bloodMageHpCastAmplifyPct * rf);
      if (m.omnimancerTriStatStrikePct) omnimancerTriStatStrikePct += Math.round(m.omnimancerTriStatStrikePct * rf);
    }

    return {
      incomingReducePct: Math.min(48, incomingReducePct),
      bossDmgBonusPct,
      critBonus,
      synergyBonus,
      resourceOnAttack,
      wardShieldPct: Math.min(100, wardShieldPct),
      summonPowerPct,
      elementBonusPct,
      elementalProcs,
      statusOnHit,
      lifestealPct: Math.min(28, lifestealPct),
      echoStrikeChance: Math.min(0.75, Math.max(0, 1 - echoMissProd)),
      echoStrikeMultPct: echoStrikeMultPct || 55,
      cheatDeathWardPct: Math.min(100, cheatDeathWardPct),
      wardRegenPct: Math.min(40, wardRegenPct),
      thornsReflectPct: Math.min(80, thornsReflectPct),
      wardPiercePct: Math.min(75, wardPiercePct),
      freeSkillChance: Math.min(0.65, Math.max(0, 1 - freeSkillMissProd)),
      warriorArmorToAtkPct: Math.min(90, warriorArmorToAtkPct),
      warriorGuardCounterPct: Math.min(180, warriorGuardCounterPct),
      warriorPoiseOverflowCritBonus: Math.min(60, warriorPoiseOverflowCritBonus),
      warriorDualWieldBonusStrikePct: Math.min(160, warriorDualWieldBonusStrikePct),
      mageKeepSynergyPrimer,
      mageManaSurgeScalingPct: Math.min(90, mageManaSurgeScalingPct),
      mageMultiElementEchoPct: Math.min(140, mageMultiElementEchoPct),
      rogueCritDotExtendTurns: Math.min(4, rogueCritDotExtendTurns),
      rogueStealthDoubleVolley,
      rogueDodgeBackstabPct: Math.min(200, rogueDodgeBackstabPct),
      wardenBonusSummonSlot: Math.min(2, wardenBonusSummonSlot),
      wardenPackCommandOnSkillChance: Math.min(1, wardenPackCommandOnSkillChance),
      wardenWardDetonationPct: Math.min(160, wardenWardDetonationPct),
      revenantOverhealToWardPct: Math.min(40, revenantOverhealToWardPct),
      revenantBloodFrenzyMaxPct: Math.min(95, revenantBloodFrenzyMaxPct),
      shadowmancerBonusComboPerSkill: Math.min(2, shadowmancerBonusComboPerSkill),
      shadowmancerFinisherRetainStacks: Math.min(4, shadowmancerFinisherRetainStacks),
      shadowmancerMirrorWraithPct: Math.min(140, shadowmancerMirrorWraithPct),
      monkDoubleFlowOnShift,
      monkShiftFreeStrikeMultPct: Math.min(180, monkShiftFreeStrikeMultPct),
      monkStanceFlowLoopPct: Math.min(150, monkStanceFlowLoopPct),
      swordDancerBonusSpiritBladeCap: Math.min(2, swordDancerBonusSpiritBladeCap),
      swordDancerDefendUnleashesBlades,
      swordDancerSpiritTriggerPct: Math.min(160, swordDancerSpiritTriggerPct),
      bloodMageHpCastAmplifyPct: Math.min(140, bloodMageHpCastAmplifyPct),
      omnimancerTriStatStrikePct: Math.min(140, omnimancerTriStatStrikePct),
    };
  }, [hero, realmShrineBonuses]);

  const maxSummons = isAscensionSacrificingSummons(ascensionId)
    ? 0
    : getMaxActiveSummons(hero.archetype, hero.tier, ascensionId) +
      regionalMythicBonuses.wardenBonusSummonSlot +
      ascensionMasteryBonuses.bonusSummonSlot;
  const maxSpiritBlades =
    (ascensionId === 'sword_dancer_master_ansei' ? 6 : 3) +
    (hero.archetype === 'sword_dancer' ? regionalMythicBonuses.swordDancerBonusSpiritBladeCap : 0);

  const shadowWeaverWieldsStaff =
    ascensionId === 'mage_shadow_weaver' &&
    !hasUltraMageShadowWeaver &&
    (isStaffOrWandWeapon(equippedGearMap.Weapon?.template) ||
      isStaffOrWandWeapon(equippedGearMap['Off-Hand']?.template));
  const shadowWeaverNonStaffDodge =
    ascensionId === 'mage_shadow_weaver' &&
    (hasUltraMageShadowWeaver || !isStaffOrWandWeapon(equippedGearMap.Weapon?.template));

  const lineageProf = LINEAGE_PROFICIENCIES[hero.archetype];
  const equippedSpec = getEquippedSpecialisation(hero);
  const activeSpecSkills = useMemo(
    () => getActiveSpecialisationSkills(hero),
    [hero]
  );
  const specCostReductionFrac = getSpecCostReductionFraction(hero);
  const hasCostReduction = specCostReductionFrac > 0;
  const hasTacticianPoise = hasSpecCombatEffect(hero, 'cost_reduction');
  const hasGuardThorns = hasSpecCombatEffect(hero, 'guard_thorns');
  const hasSynergyAmp = hasSpecCombatEffect(hero, 'synergy_amp');
  const hasCritEcho = hasSpecCombatEffect(hero, 'crit_echo');
  const hasSummonEmpower = hasSpecCombatEffect(hero, 'summon_empower');
  const hasDualWieldMastery = hasSpecCombatEffect(hero, 'dual_wield_mastery');
  const hasGuardOpeningWard = hasSpecCombatEffect(hero, 'guard_opening_ward');
  const hasOpeningResource = hasSpecCombatEffect(hero, 'opening_resource');
  const hasFirstStrikeHaste = hasSpecCombatEffect(hero, 'first_strike_haste');
  const hasPotionMastery = hasSpecCombatEffect(hero, 'potion_mastery');
  const hasDebuffExploit = hasSpecCombatEffect(hero, 'debuff_exploit');
  const hasHybridWeave = hasSpecCombatEffect(hero, 'hybrid_weave');
  const hasSummonLeech = hasSpecCombatEffect(hero, 'summon_leech');
  const hasCombatLifesteal = hasSpecCombatEffect(hero, 'combat_lifesteal');
  const hasWardRegen = hasSpecCombatEffect(hero, 'ward_regen');
  const hasFreeCastChance = hasSpecCombatEffect(hero, 'free_cast_chance');
  const hasArmorPierce = hasSpecCombatEffect(hero, 'armor_pierce');
  const hasDotDetonation = hasSpecCombatEffect(hero, 'dot_detonation');
  const hasBasicEcho = hasSpecCombatEffect(hero, 'basic_echo');
  const hasEvasionCounter = hasSpecCombatEffect(hero, 'evasion_counter');
  const hasExecuteThreshold = hasSpecCombatEffect(hero, 'execute_threshold');
  const hasPackResonance = hasSpecCombatEffect(hero, 'pack_resonance');
  const hasUnyieldingBastion = hasSpecCombatEffect(hero, 'unyielding_bastion');
  const hasBossBane = hasSpecCombatEffect(hero, 'boss_bane');
  const hasGuardianPact = hasSpecCombatEffect(hero, 'guardian_pact');
  const hasRadiantRetaliation = hasSpecCombatEffect(hero, 'radiant_retaliation');
  const hasCritPackFrenzy = hasSpecCombatEffect(hero, 'crit_pack_frenzy');
  const hasShadowMomentum = hasSpecCombatEffect(hero, 'shadow_momentum');
  const hasParagonMastery = hasSpecCombatEffect(hero, 'paragon_mastery');
  const lastCombatActionRef = useRef<'basic' | 'skill' | null>(null);

  const isBattleAllowedSkill = (s: SkillDefinition) => {
    if (ascensionId === 'warden_druid') {
      // Druid Warden retains all equipped Warden skills; Summon & Pack rites channel into Primal Aspect Surges
      return true;
    }
    if (s.pactSacrifice || (s.packCommand && !s.summon)) return false;
    if (isSkillForbiddenByAscension(s, ascensionId).forbidden) return false;
    return true;
  };

  // Build hero's active skill list: ANY equipped class skill, active Sub-Class Specialisation skill, or purchased Shop spell/skill
  // Summons are only castable via summoning spells (`skill.summon`), never via summon-command/sacrifice spells.
  const availableSkills = useMemo(() => {
    const activeIds = hero.equippedActiveSkillIds ?? [];
    const purchasedSet = new Set(hero.purchasedSkillIds ?? []);
    const lookup = new Map<string, SkillDefinition>();
    for (const s of SKILL_CATALOG) lookup.set(s.id, s);
    for (const s of SHOP_SKILLS) {
      if (purchasedSet.has(s.id)) lookup.set(s.id, s);
    }
    for (const s of activeSpecSkills) lookup.set(s.id, s);
    const barSkills: SkillDefinition[] = [];
    const seen = new Set<string>();
    for (const id of activeIds) {
      if (seen.has(id)) continue;
      const found = lookup.get(id);
      if (found && isBattleAllowedSkill(found)) {
        barSkills.push(found);
        seen.add(id);
      }
    }
    return barSkills;
  }, [hero.equippedActiveSkillIds, hero.purchasedSkillIds, activeSpecSkills, ascensionId]);

  const skillMemoryLookup = useMemo(() => {
    const purchasedSet = new Set(hero.purchasedSkillIds ?? []);
    const map = new Map<string, SkillDefinition>();
    for (const s of SKILL_CATALOG) {
      if (isBattleAllowedSkill(s)) map.set(s.id, s);
    }
    for (const s of SHOP_SKILLS) {
      if (purchasedSet.has(s.id) && isBattleAllowedSkill(s)) map.set(s.id, s);
    }
    for (const s of activeSpecSkills) {
      if (isBattleAllowedSkill(s)) map.set(s.id, s);
    }
    return map;
  }, [hero.purchasedSkillIds, activeSpecSkills, ascensionId]);

  const [recentCastIds, setRecentCastIds] = useState<string[]>(() => {
    const activeSpecSkillSet = new Set(
      getActiveSpecialisationSkills(hero).filter(isBattleAllowedSkill).map((s) => s.id)
    );
    return (hero.recentCastSkillIds ?? [])
      .filter((id) => {
        const cls = SKILL_CATALOG.find((s) => s.id === id);
        if (cls) return isBattleAllowedSkill(cls);
        const shop = SHOP_SKILLS.find((s) => s.id === id);
        if (shop) return isBattleAllowedSkill(shop);
        return activeSpecSkillSet.has(id);
      })
      .slice(0, 3);
  });

  const quickCastSkills = useMemo(
    () =>
      recentCastIds
        .map((id) => availableSkills.find((s) => s.id === id) ?? skillMemoryLookup.get(id))
        .filter((s): s is SkillDefinition => Boolean(s))
        .slice(0, 3),
    [recentCastIds, availableSkills, skillMemoryLookup]
  );

  const summonSkills = useMemo(
    () => (ascensionId === 'warden_druid' ? [] : availableSkills.filter((s) => Boolean(s.summon))),
    [availableSkills, ascensionId]
  );

  const nonSummonSkills = useMemo(
    () => (summonSkills.length > 0 ? availableSkills.filter((s) => !s.summon) : availableSkills),
    [availableSkills, summonSkills.length]
  );

  // Strictly max 3 skills on the single-line quick cast bar (recent casts prioritized, backfilled from non-summon skills)
  const quickBarSkills = useMemo(() => {
    const picked: SkillDefinition[] = [];
    const seen = new Set<string>();
    const backfillPool = nonSummonSkills.length > 0 ? nonSummonSkills : availableSkills;
    for (const s of quickCastSkills) {
      if (summonSkills.length > 0 && s.summon) continue;
      if (!seen.has(s.id)) {
        picked.push(s);
        seen.add(s.id);
      }
      if (picked.length >= 3) break;
    }
    if (picked.length < 3) {
      for (const s of backfillPool) {
        if (!seen.has(s.id)) {
          picked.push(s);
          seen.add(s.id);
        }
        if (picked.length >= 3) break;
      }
    }
    return picked.slice(0, 3);
  }, [quickCastSkills, availableSkills, nonSummonSkills, summonSkills.length]);

  const heroCanUsePets = canHeroUsePets(hero.archetype);
  const equippedPet = useMemo(
    () => (heroCanUsePets ? getPetById(hero.equippedPetId) : undefined),
    [heroCanUsePets, hero.equippedPetId]
  );
  const equippedPetName = useMemo(
    () => (equippedPet ? getPetDisplayName(equippedPet, hero.petCustomNames) : ''),
    [equippedPet, hero.petCustomNames]
  );

  const equippedEchoes = useMemo(() => {
    const validIds = sanitizeInheritedEchoIds(
      hero.inheritedSkillIds,
      hero.unlockedSubClasses
    );
    return validIds
      .map((id) => getAncestralEchoById(id))
      .filter((e): e is AncestralEchoDefinition => Boolean(e));
  }, [hero.inheritedSkillIds, hero.unlockedSubClasses]);

  const echoSurgeSpec = useMemo(
    () => synthesizeEchoSurge(equippedEchoes, hero.archetype),
    [equippedEchoes, hero.archetype]
  );
  const tierWardScale =
    hero.archetype !== 'blood_mage' && hero.tier >= 7
      ? 1 + 0.35 + (hero.tier - 7) * 0.16
      : 1;
  const ascHpWardMult =
    1 +
    (ascensionId === 'monk_astral'
      ? (hasUltraMonkAstral ? 0.85 : 0.45) + (ascensionMasteryBonuses.mechanicPctByOrder[1] ?? 0) / 100
      : 0) +
    (ascensionId === 'warrior_dreadnought' ? 0.25 : 0) +
    (ascensionId === 'warden_spirit' ? 0.2 : 0) +
    (ascensionId === 'warden_druid' && (combatDruidForm === 'bear' || hasUltraWardenDruid)
      ? combatDruidForm === 'bear'
        ? 0.22
        : 0.08
      : 0);
  const isWardForbidden = ascensionId === 'warrior_berserker';
  const isCrimsonLord = ascensionId === 'blood_mage_crimson_lord';
  const maxHeroWard = isWardForbidden
    ? 0
    : Math.max(
        25,
        Math.round(
          ((isCrimsonLord ? Math.round(effectiveHeroMaxHp * 0.55) : 0) +
            Math.round(effectiveHeroMaxHp * 0.45 * lineageProf.wardPotencyMultiplier * tierWardScale * ascHpWardMult) +
            combatHeroStats.ward) *
            (1 + ((gauntletBlessings?.maxWardPct ?? 0) + ascensionMasteryBonuses.wardPct) / 100)
        )
      );
  const crimsonLordWardMitigationPct = isCrimsonLord
    ? Math.min(
        45,
        Math.round(
          35 +
            Math.max(0, (lineageProf.wardPotencyMultiplier - 1) * 15) +
            Math.min(10, (ascensionMasteryBonuses.wardPct ?? 0) * 0.2)
        )
      )
    : 0;
  const hemorrhagicWardCap = Math.max(maxHeroWard, Math.round(effectiveHeroMaxHp * 0.85));
  const clampHeroWardForCap = (val: number, prevWard?: number) => {
    if (isWardForbidden || maxHeroWard <= 0) return 0;
    const rounded = Math.max(0, Math.round(val));
    if (isCrimsonLord) {
      const ceiling = Math.max(maxHeroWard, prevWard ?? heroWardRef.current);
      return Math.min(ceiling, rounded);
    }
    if (astralBonuses.hasHemorrhagicPact) {
      return Math.min(hemorrhagicWardCap, rounded);
    }
    return Math.min(maxHeroWard, rounded);
  };
  const applyHeroHealWithCrimson = (
    baseHp: number,
    healAmt: number,
    currentWard: number
  ): { nextHp: number; nextWard: number; overheal: number } => {
    if (astralBonuses.hasHemorrhagicPact) {
      return {
        nextHp: Math.min(effectiveHeroMaxHp, baseHp),
        nextWard: isWardForbidden ? 0 : Math.min(hemorrhagicWardCap, currentWard),
        overheal: 0,
      };
    }
    const bossSuppPct = isBossWithRaidMechanics
      ? computeBossHealWardSuppressionPct(turnNumberRef.current)
      : 0;
    const suppMult = Math.max(0.25, 1 - bossSuppPct / 100);
    const effectiveHealAmt = Math.max(0, Math.round(Math.max(0, healAmt) * suppMult));
    const rawNext = baseHp + effectiveHealAmt;
    const nextHp = Math.min(effectiveHeroMaxHp, rawNext);
    const rawOverheal = Math.max(0, rawNext - effectiveHeroMaxHp);
    if (isWardForbidden || maxHeroWard <= 0) {
      return { nextHp, nextWard: 0, overheal: 0 };
    }
    if (ascensionId === 'blood_mage_crimson_lord' && rawOverheal > 0) {
      const overhealRate = Math.min(
        0.3,
        0.2 + (ascensionMasteryBonuses.mechanicPctByOrder[4] ?? 0) / 100
      );
      const converted = Math.round(rawOverheal * overhealRate * suppMult);
      const nextWard = clampHeroWardForCap(currentWard + converted, currentWard);
      return {
        nextHp,
        nextWard,
        overheal: Math.max(0, nextWard - currentWard),
      };
    }
    return { nextHp, nextWard: currentWard, overheal: 0 };
  };
  const [soulResonance, setSoulResonance] = useState<number>(0);
  const [heroWard, setHeroWard] = useState<number>(() => {
    if (isWardForbidden || maxHeroWard <= 0) return 0;
    if (carryover && typeof carryover.ward === 'number') {
      return isCrimsonLord
        ? Math.max(0, Math.round(carryover.ward))
        : clampHeroWardForCap(carryover.ward, carryover.ward);
    }
    if (isCrimsonLord) {
      return maxHeroWard;
    }
    const gearMythicWard =
      regionalMythicBonuses.wardShieldPct > 0
        ? Math.round(maxHeroWard * (regionalMythicBonuses.wardShieldPct / 100))
        : 0;
    const petStartWard = equippedPet
      ? computePetCombatValues(
          equippedPet,
          { ...combatHeroStats, maxHp: hero.maxHp },
          maxHeroWard,
          hero.archetype
        ).startWardAmount
      : 0;
    const specStartWard = hasGuardOpeningWard
      ? Math.round(maxHeroWard * 0.18)
      : hasOpeningResource && hero.archetype === 'blood_mage'
        ? Math.round(maxHeroWard * 0.12)
        : 0;
    return Math.min(
      maxHeroWard,
      combatHeroStats.ward + gearMythicWard + petStartWard + specStartWard
    );
  });
  const [heroTurnImmunity, setHeroTurnImmunity] = useState<boolean>(false);
  const [heroEchoSilencedTurns, setHeroEchoSilencedTurns] = useState<number>(0);
  const [enemyTimelineSkipTurns, setEnemyTimelineSkipTurns] = useState<number>(0);
  const [heldPeakResonanceTurns, setHeldPeakResonanceTurns] = useState<number>(0);

  const [raidState, setRaidState] = useState<PersistentRaidState | null>(initialRaidState);
  const raidStateRef = useRef<PersistentRaidState | null>(initialRaidState);
  const updateRaidState = (next: PersistentRaidState | null) => {
    raidStateRef.current = next;
    setRaidState(next);
    if (next && !isInfiniteHpBoss) {
      onRaidProgressUpdate?.(next);
    }
  };

  // Mechanic-Driven Dungeon Boss, Raid & Realm Immortal Boss State:
  // 1) 1-turn Stepped Max HP Ultimate Telegraph warning (50%..1000% rolled on charge), 2) Stun DR -> Unstoppable (3T), 3) Immortal Enrage & 70%/35% Seal Phases
  type BossTelegraphPayload = {
    skillName: string;
    element: ElementType;
    warningText: string;
    turnIssued: number;
    ultimateMaxHpPct: BossUltimateMaxHpPct;
    isDamagePushUltimate?: boolean;
    triggerDesc?: string;
  };
  const [bossTelegraphState, setBossTelegraphState] = useState<BossTelegraphPayload | null>(null);
  const bossTelegraphRef = useRef<BossTelegraphPayload | null>(null);
  const syncBossTelegraph = (next: BossTelegraphPayload | null) => {
    bossTelegraphRef.current = next;
    setBossTelegraphState(next);
  };
  const [bossStunDRStacks, setBossStunDRStacks] = useState<number>(0);
  const bossStunDRStacksRef = useRef<number>(0);
  const syncBossStunDRStacks = (n: number) => {
    const clamped = Math.max(0, Math.min(2, n));
    bossStunDRStacksRef.current = clamped;
    setBossStunDRStacks(clamped);
  };
  const [bossUnstoppableTurns, setBossUnstoppableTurns] = useState<number>(0);
  const bossUnstoppableTurnsRef = useRef<number>(0);
  const syncBossUnstoppableTurns = (n: number) => {
    const clamped = Math.max(0, n);
    bossUnstoppableTurnsRef.current = clamped;
    setBossUnstoppableTurns(clamped);
  };
  const [immortalEnrageStacks, setImmortalEnrageStacks] = useState<number>(0);
  const immortalEnrageStacksRef = useRef<number>(0);
  const syncImmortalEnrageStacks = (n: number) => {
    const clamped = Math.max(0, n);
    immortalEnrageStacksRef.current = clamped;
    setImmortalEnrageStacks(clamped);
  };
  const immortalTriggeredPhasesRef = useRef<Set<70 | 35>>(new Set());
  const immortalAccumDmgRef = useRef<number>(0);
  const [damagePushUltState, setDamagePushUltState] = useState<DamagePushUltimateState>(() =>
    createInitialDamagePushUltimateState()
  );
  const damagePushUltRef = useRef<DamagePushUltimateState>(damagePushUltState);
  const syncDamagePushUlt = (next: DamagePushUltimateState) => {
    damagePushUltRef.current = next;
    setDamagePushUltState(next);
  };

  // Tactical Risk-Reward & Boss Counter-Mechanic States:
  // Armor Fracture (-12% DEF & -5% Passive DR cap per stack), Exposed (+20% DMG taken),
  // 2T Doom Hex (cleanse or active Guard/Ward before detonation), Boss Reactive Stances (Aegis / Surge),
  // and Eight-Limb Hyper-Burst 3T cooldown.
  const [heroArmorFractureStacks, setHeroArmorFractureStacks] = useState<number>(0);
  const heroArmorFractureStacksRef = useRef<number>(0);
  const syncHeroArmorFracture = (n: number) => {
    const clamped = Math.max(0, Math.min(BOSS_ARMOR_FRACTURE_MAX_STACKS, n));
    heroArmorFractureStacksRef.current = clamped;
    setHeroArmorFractureStacks(clamped);
  };
  const [heroExposedTurns, setHeroExposedTurns] = useState<number>(0);
  const heroExposedTurnsRef = useRef<number>(0);
  const syncHeroExposedTurns = (n: number) => {
    const clamped = Math.max(0, n);
    heroExposedTurnsRef.current = clamped;
    setHeroExposedTurns(clamped);
  };
  const [heroDoomHexTurns, setHeroDoomHexTurns] = useState<number>(0);
  const heroDoomHexTurnsRef = useRef<number>(0);
  const syncHeroDoomHexTurns = (n: number) => {
    const clamped = Math.max(0, n);
    heroDoomHexTurnsRef.current = clamped;
    setHeroDoomHexTurns(clamped);
  };
  const [eightLimbMeditateCooldown, setEightLimbMeditateCooldown] = useState<number>(0);
  const eightLimbMeditateCooldownRef = useRef<number>(0);
  const syncEightLimbMeditateCooldown = (n: number) => {
    const clamped = Math.max(0, n);
    eightLimbMeditateCooldownRef.current = clamped;
    setEightLimbMeditateCooldown(clamped);
  };
  const [bossReactiveStance, setBossReactiveStance] = useState<{
    kind: 'aegis_bulwark' | 'power_surge';
    turnsLeft: number;
    label: string;
  } | null>(null);
  const bossReactiveStanceRef = useRef<{
    kind: 'aegis_bulwark' | 'power_surge';
    turnsLeft: number;
    label: string;
  } | null>(null);
  const syncBossReactiveStance = (
    next: { kind: 'aegis_bulwark' | 'power_surge'; turnsLeft: number; label: string } | null
  ) => {
    bossReactiveStanceRef.current = next;
    setBossReactiveStance(next);
  };

  const addTurnResonanceCharge = (
    opts: { isCrit?: boolean; hitsWeakness?: boolean } = {}
  ) => {
    if (equippedEchoes.length === 0) return;
    const gain = getResonanceChargeGain(opts, equippedEchoes.length);
    if (gain <= 0) return;
    setSoulResonance((prev) => Math.min(ECHO_SURGE_MAX_RESONANCE, prev + gain));
  };

  const [initialWardenSpawn] = useState<{
    companions: ActiveCompanion[];
    spawnedNames: string[];
    noSummonsOnBar: boolean;
  }>(() => {
    if (isAscensionSacrificingSummons(ascensionId)) {
      return { companions: [], spawnedNames: [], noSummonsOnBar: false };
    }
    const companions: ActiveCompanion[] = [];
    const spawnedNames: string[] = [];

    if (ascensionId === 'warden_spirit') {
      const stagMaxHp = Math.max(120, Math.round(hero.maxHp * 0.9));
      companions.push({
        uid: `start-ancestral-spirit-stag-${Math.random().toString(36).slice(2, 6)}`,
        specId: 'ancestral_spirit_stag',
        name: 'Ancestral Spirit Stag',
        sprite: 'summon_world_tree_stag',
        element: 'earth',
        role: 'guardian',
        hp: stagMaxHp,
        maxHp: stagMaxHp,
        powerMultiplier: 2.1,
        guardSharePct: 0.2,
        auraStat: { stat: 'mag', pct: 20 },
        summonCritBonusPct: 18,
        aiToolkit: [
          {
            id: 'stag_antler_lance',
            name: 'Astral Antler Lance',
            roleTag: 'assault',
            powerMult: 1.55,
            elementOverride: 'astral',
          },
          {
            id: 'stag_grove_mend',
            name: 'Ancestral Grove Mend',
            roleTag: 'bolster',
            powerMult: 0.95,
            healHeroPct: 0.1,
            wardGainPct: 0.16,
          },
        ],
      });
      spawnedNames.push('Ancestral Spirit Stag');
    }

    if (ascensionId === 'shadowmancer_necro_sovereign') {
      const abomMaxHp = Math.max(
        120,
        Math.round(
          hero.maxHp * (hasUltraShadowmancerNecro ? 1.5 : 1) +
            (hasUltraShadowmancerNecro ? (runeBonuses.hpBonus ?? 0) * 2 : 0)
        )
      );
      const abomPower = hasUltraShadowmancerNecro
        ? Number((1.65 + (runeBonuses.atk + runeBonuses.mag) / 100).toFixed(2))
        : 1.65;
      companions.push({
        uid: `start-abyssal-abomination-${Math.random().toString(36).slice(2, 6)}`,
        specId: 'abyssal_abomination',
        name: hasUltraShadowmancerNecro ? 'Ossuary Abomination' : 'Abyssal Abomination',
        sprite: 'nosferatu_crypt_fiend',
        element: 'curse',
        role: 'guardian',
        hp: abomMaxHp,
        maxHp: abomMaxHp,
        powerMultiplier: abomPower,
        guardSharePct: 0.2,
        statusOnHit: { id: 'cursed', chance: 0.75 },
        auraStat: { stat: 'mag', pct: 15 },
        summonCritBonusPct: 10,
        aiToolkit: [
          {
            id: 'abom_stygian_cleave',
            name: 'Stygian Cleave',
            roleTag: 'assault',
            powerMult: 1.25,
            elementOverride: 'curse',
            bonusStatus: 'cursed',
          },
          {
            id: 'abom_soul_harvest',
            name: 'Bone-Crown Harvest',
            roleTag: 'execute',
            powerMult: 1.45,
            syphonTargetHpPct: 0.05,
          },
        ],
      });
      spawnedNames.push('Abyssal Abomination');
    }

    if (!lineageProf.combatStartAutoSummon) {
      return { companions, spawnedNames, noSummonsOnBar: false };
    }
    const activeIds = hero.equippedActiveSkillIds ?? [];
    const purchasedSet = new Set(hero.purchasedSkillIds ?? []);
    const lookup = new Map<string, SkillDefinition>();
    for (const s of SKILL_CATALOG) lookup.set(s.id, s);
    for (const s of SHOP_SKILLS) {
      if (purchasedSet.has(s.id)) lookup.set(s.id, s);
    }
    for (const s of getActiveSpecialisationSkills(hero)) lookup.set(s.id, s);
    const barSummonSkills = activeIds
      .map((id) => lookup.get(id))
      .filter((s): s is SkillDefinition => Boolean(s?.summon));

    if (barSummonSkills.length === 0) {
      return { companions, spawnedNames, noSummonsOnBar: companions.length === 0 };
    }

    const targetCount = rollWardenStartSummonCount(hero.tier) + (ascensionId === 'warden_spirit' ? 1 : 0);
    const shuffled = [...barSummonSkills];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }

    const wardenStrengthMult = 1 + lineageProf.summonStrengthBonusPct / 100;
    const gearSummonMult = 1 + regionalMythicBonuses.summonPowerPct / 100;
    const specSummonMult = hasSpecCombatEffect(hero, 'summon_empower') ? 1.2 : 1.0;
    const tierHpBoost = hero.archetype === 'warden' && hero.tier >= 2 ? 1.18 : 1.0;
    const tierPowerBoost = hero.archetype === 'warden' && hero.tier >= 3 ? 1.12 : 1.0;

    const seenSpecIds = new Set<string>();

    const pushSpec = (spec: SummonCompanionSpec, forceDistinctCopy = false) => {
      const spawnTotal = spec.spawnCount ?? 1;
      const compMaxHp = Math.max(
        30,
        Math.round(hero.maxHp * spec.maxHpPct * wardenStrengthMult * tierHpBoost * specSummonMult)
      );
      const compPower = Number(
        (
          spec.powerMultiplier *
          wardenStrengthMult *
          tierPowerBoost *
          gearSummonMult *
          specSummonMult
        ).toFixed(2)
      );
      for (let k = 0; k < spawnTotal; k++) {
        if (companions.length >= maxSummons) return;
        const suffix = spawnTotal > 1 ? ` ${k === 0 ? 'α' : 'β'}` : forceDistinctCopy ? ` II` : '';
        const name = `${spec.name}${suffix}`;
        companions.push({
          uid: `start-${spec.id}-${companions.length}-${Math.random().toString(36).slice(2, 6)}`,
          specId: spec.id,
          name,
          sprite: spec.sprite as SpriteKey,
          element: spec.element,
          role: spec.role,
          hp: compMaxHp,
          maxHp: compMaxHp,
          powerMultiplier: compPower,
          guardSharePct: spec.guardSharePct,
          statusOnHit: spec.statusOnHit,
          auraStat: spec.auraStat,
          summonCritBonusPct: spec.summonCritBonusPct,
          aiToolkit: spec.aiToolkit,
        });
        spawnedNames.push(name);
      }
      seenSpecIds.add(spec.id);
    };

    for (let i = 0; i < shuffled.length && companions.length < Math.min(targetCount, maxSummons); i++) {
      const spec = shuffled[i].summon!;
      pushSpec(spec, false);
    }

    // If hero tier earned more auto-summons than distinct summon skills on bar, fill remaining slots randomly off bar
    let safety = 0;
    while (companions.length < Math.min(targetCount, maxSummons) && safety < 8) {
      safety++;
      const randomSkill = barSummonSkills[Math.floor(Math.random() * barSummonSkills.length)];
      if (randomSkill?.summon) {
        pushSpec(randomSkill.summon, seenSpecIds.has(randomSkill.summon.id));
      }
    }

    return { companions, spawnedNames, noSummonsOnBar: false };
  });

  const baseInitialResource =
    carryover && typeof carryover.resource === 'number'
      ? Math.max(0, Math.min(maxHeroResource, Math.round(carryover.resource)))
      : hero.resource !== undefined
        ? Math.max(0, Math.min(maxHeroResource, hero.resource))
        : maxHeroResource;
  const specOpeningResourceBonus =
    !carryover && hasOpeningResource && hero.archetype !== 'blood_mage'
      ? Math.max(1, Math.round(maxHeroResource * 0.2))
      : 0;
  const initialResource = Math.min(
    maxHeroResource,
    baseInitialResource + specOpeningResourceBonus
  );

  const [heroHp, setHeroHp] = useState(() =>
    carryover && typeof carryover.hp === 'number'
      ? Math.max(1, Math.min(effectiveHeroMaxHp, Math.round(carryover.hp)))
      : Math.max(1, Math.min(effectiveHeroMaxHp, hero.hp))
  );
  const [heroResource, setHeroResource] = useState(initialResource);
  const [heroStatusList, setHeroStatusList] = useState<ActiveStatusEffect[]>(() =>
    carryover
      ? carryover.statuses
          .filter((s) => !(ascensionId === 'warrior_dreadnought' && s.id === 'stunned'))
          .map((s) => ({
            id: s.id as StatusEffectId,
            turnsLeft: s.turnsLeft,
            potencyLevel: s.potencyLevel,
          }))
      : []
  );
  const [heroStatMods, setHeroStatMods] = useState<ActiveStatModifier[]>(() =>
    carryover
      ? carryover.statMods.map((m) => ({
          id: m.id,
          label: m.sourceLabel ?? m.stat.toUpperCase(),
          shortLabel: m.stat.toUpperCase(),
          stat: m.stat,
          direction: m.direction,
          durationType: 'temp',
          pct: m.pct,
          turnsLeft: m.turnsLeft,
        }))
      : []
  );
  const [activeSummons, setActiveSummons] = useState<ActiveCompanion[]>(
    () => initialWardenSpawn.companions
  );
  const [summonVolleyActive, setSummonVolleyActive] = useState(false);
  const [petVolleyActive, setPetVolleyActive] = useState(false);
  const [petEntryActive, setPetEntryActive] = useState<boolean>(() =>
    Boolean(equippedPet && !perfSettings.reduceAnimations)
  );
  const [petBlockFlash, setPetBlockFlash] = useState<{
    key: number;
    label: string;
    element: ElementType;
    color: string;
    petName: string;
    blockPct: number;
  } | null>(null);
  const enemySummonerConfig = useMemo(
    () => getEnemySummonerConfig(enemyTemplate),
    [enemyTemplate]
  );
  const [enemyPet] = useState<PetDefinition | null>(() => {
    if (getEnemySummonerConfig(enemyTemplate)) {
      return null;
    }
    return selectEnemyEncounterPet({
      id: enemyTemplate.id,
      biome: enemyTemplate.biome,
      tier: enemyTemplate.tier,
      summonerConfig: enemyTemplate.summonerConfig,
      isBoss: Boolean(entity.isBoss || enemyTemplate.isBoss),
      isRaid: Boolean(entity.isRaid),
    });
  });
  const enemyPetOwnedAlready = Boolean(
    enemyPet && (hero.ownedPetIds ?? []).includes(enemyPet.id)
  );
  const [enemyPetVolleyActive, setEnemyPetVolleyActive] = useState(false);
  const createEnemySummonInstance = (spec: EnemySummonSpec): ActiveEnemySummon => {
    const summonMaxHp = Math.max(24, Math.round(enemyTemplate.hp * spec.maxHpPct));
    return {
      uid: `esum-${spec.id}-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      specId: spec.id,
      name: spec.name,
      sprite: spec.sprite,
      element: spec.element,
      role: spec.role,
      hp: summonMaxHp,
      maxHp: summonMaxHp,
      powerMultiplier: spec.powerMultiplier,
      guardSharePct: spec.guardSharePct,
      appliesStatus: spec.appliesStatus,
      statusChance: spec.statusChance,
      healOwnerPct: spec.healOwnerPct,
      wardOwnerPct: spec.wardOwnerPct,
    };
  };
  const [activeEnemySummons, setActiveEnemySummons] = useState<ActiveEnemySummon[]>(() => {
    if (!enemySummonerConfig?.summonsOnStart || enemySummonerConfig.pool.length === 0) {
      return [];
    }
    return [createEnemySummonInstance(enemySummonerConfig.pool[0])];
  });
  const activeEnemySummonsRef = useRef<ActiveEnemySummon[]>(activeEnemySummons);
  const syncEnemySummons = (
    updater:
      | ActiveEnemySummon[]
      | ((prev: ActiveEnemySummon[]) => ActiveEnemySummon[])
  ) => {
    const next =
      typeof updater === 'function' ? updater(activeEnemySummonsRef.current) : updater;
    activeEnemySummonsRef.current = next;
    setActiveEnemySummons(next);
    return next;
  };
  const enemySummonCooldownRef = useRef<number>(
    enemySummonerConfig?.summonsOnStart ? Math.max(1, enemySummonerConfig.cooldownTurns) : 0
  );
  const [enemySummonVolleyActive, setEnemySummonVolleyActive] = useState(false);
  const [enemySummonIntercepts, setEnemySummonIntercepts] = useState<
    Record<string, SummonInterceptAnimState>
  >({});
  const enemySummonVolleyTimerRef = useRef<number | null>(null);
  const enemySummonInterceptTimersRef = useRef<Record<string, number>>({});
  const [tamedPet, setTamedPet] = useState<PetDefinition | null>(null);
  const [petTameAttemptFx, setPetTameAttemptFx] = useState<{
    key: number;
    succeeded: boolean;
    tamedPet: PetDefinition | null;
  } | null>(null);
  const victoryResolvedRef = useRef(false);
  const [heroGuardTurns, setHeroGuardTurns] = useState(0);
  const [wardSpellAbsorbPct, setWardSpellAbsorbPct] = useState(0);
  const [wardSpellTurns, setWardSpellTurns] = useState(0);
  const [heroEvadeTurns, setHeroEvadeTurns] = useState(0);
  const [windDodgeTurns, setWindDodgeTurns] = useState(0);
  const [shadowComboStacks, setShadowComboStacks] = useState(0);
  const [monkStance, setMonkStance] = useState<MonkStanceId>(() => carryover?.monkStance ?? 'tiger');
  const [activeMonkStances, setActiveMonkStances] = useState<MonkStanceId[]>(() => [
    carryover?.monkStance ?? 'tiger',
  ]);
  const activeMonkStancesRef = useRef<MonkStanceId[]>([carryover?.monkStance ?? 'tiger']);
  const [monkFlow, setMonkFlow] = useState(() =>
    carryover && typeof carryover.monkFlow === 'number'
      ? Math.max(0, Math.min(3, carryover.monkFlow))
      : hero.archetype === 'monk'
        ? Math.min(3, runeBonuses.startingMonkFlow)
        : 0
  );
  const [unbrokenFlowPrimed, setUnbrokenFlowPrimed] = useState(false);
  const [eightLimbHyperPrimed, setEightLimbHyperPrimed] = useState(false);
  const eightLimbHyperPrimedRef = useRef(false);

  // Ascension Combat State (Astral Omnimancer 3-Slot Triad, Nightblade Decoys, Reaver Gauge, Status Immunity)
  const [astralTriadElements, setAstralTriadElements] = useState<ElementType[]>([]);
  const astralTriadElementsRef = useRef<ElementType[]>([]);
  const [astralTriadChargedDisplay, setAstralTriadChargedDisplay] = useState<ElementType[] | null>(null);
  const astralTriadFlashTimerRef = useRef<number | null>(null);
  const [shadowDecoys, setShadowDecoys] = useState<number>(0);
  const shadowDecoysRef = useRef<number>(0);
  const [reaveCharge, setReaveCharge] = useState<number>(0);
  const reaveChargeRef = useRef<number>(0);
  const [crimsonWardCharge, setCrimsonWardCharge] = useState<number>(0);
  const crimsonWardChargeRef = useRef<number>(0);
  const [crimsonBleedTickTurns, setCrimsonBleedTickTurns] = useState<number>(0);
  const crimsonBleedTickTurnsRef = useRef<number>(0);
  const lastCrimsonBleedTurnRef = useRef<number>(-1);
  const lastCrimsonDetonationTurnRef = useRef<number>(-1);
  const [crimsonSelfStunActive, setCrimsonSelfStunActive] = useState<boolean>(false);
  const crimsonSelfStunRef = useRef<boolean>(false);
  const [statusImmuneTurns, setStatusImmuneTurns] = useState<number>(0);
  const statusImmuneTurnsRef = useRef<number>(0);
  const skipImmuneDecrementRef = useRef<boolean>(false);
  const vanguardRetaliationTurnsRef = useRef<number>(0);
  const soulTetherTurnsRef = useRef<number>(0);
  const reactiveTriggerCdRef = useRef<number>(0);
  const syncShadowDecoys = (val: number) => {
    const clamped = Math.max(0, Math.min(3, Math.round(val)));
    shadowDecoysRef.current = clamped;
    setShadowDecoys(clamped);
    return clamped;
  };
  const syncReaveCharge = (val: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(val)));
    reaveChargeRef.current = clamped;
    setReaveCharge(clamped);
    return clamped;
  };
  const syncCrimsonWardCharge = (val: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(val)));
    crimsonWardChargeRef.current = clamped;
    setCrimsonWardCharge(clamped);
    return clamped;
  };
  const syncCrimsonBleedTickTurns = (val: number) => {
    const next = Math.max(0, Math.round(val));
    crimsonBleedTickTurnsRef.current = next;
    setCrimsonBleedTickTurns(next);
    return next;
  };
  const syncCrimsonSelfStun = (active: boolean) => {
    crimsonSelfStunRef.current = active;
    setCrimsonSelfStunActive(active);
  };

  // Sword-Dancer ("Soul-Forged Edge") & Combat Meditate State + Live Refs
  const initialSpiritBlades =
    carryover && typeof carryover.spiritBlades === 'number'
      ? Math.max(0, Math.min(maxSpiritBlades, carryover.spiritBlades))
      : hero.archetype === 'sword_dancer'
        ? Math.min(maxSpiritBlades, runeBonuses.startingSpiritBlade + setBonuses.bonusSpiritBlade)
        : 0;
  const [spiritBlades, setSpiritBlades] = useState(initialSpiritBlades);
  const spiritBladesRef = useRef(initialSpiritBlades);
  const syncSpiritBlades = (val: number) => {
    const clamped = Math.max(0, Math.min(maxSpiritBlades, Math.round(val)));
    spiritBladesRef.current = clamped;
    setSpiritBlades(clamped);
    return clamped;
  };
  const [bladeOrbitTurns, setBladeOrbitTurns] = useState(0);
  const bladeOrbitTurnsRef = useRef(0);
  const [bladeHymnTurns, setBladeHymnTurns] = useState(0);
  const bladeHymnTurnsRef = useRef(0);
  const [starEdgeTurns, setStarEdgeTurns] = useState(0);
  const starEdgeTurnsRef = useRef(0);
  const [soulAwakeningTurns, setSoulAwakeningTurns] = useState(0);
  const soulAwakeningTurnsRef = useRef(0);
  const [astralReignTurns, setAstralReignTurns] = useState(0);
  const astralReignTurnsRef = useRef(0);
  const [skyMirrorReflectTurns, setSkyMirrorReflectTurns] = useState(0);
  const skyMirrorReflectTurnsRef = useRef(0);
  const [sdDamageMitigationPct, setSdDamageMitigationPct] = useState(0);
  const sdDamageMitigationPctRef = useRef(0);
  const [sdDamageReflectPct, setSdDamageReflectPct] = useState(0);
  const sdDamageReflectPctRef = useRef(0);
  const [sdDamageReflectTurns, setSdDamageReflectTurns] = useState(0);
  const sdDamageReflectTurnsRef = useRef(0);
  const [sdEvasionPct, setSdEvasionPct] = useState(0);
  const sdEvasionPctRef = useRef(0);
  const [sdEvasionTurns, setSdEvasionTurns] = useState(0);
  const sdEvasionTurnsRef = useRef(0);
  const [eclipseWardExplosionAmt, setEclipseWardExplosionAmt] = useState(0);
  const eclipseWardExplosionAmtRef = useRef(0);
  const [bladeShieldActive, setBladeShieldActive] = useState(false);
  const bladeShieldActiveRef = useRef(false);
  const [guaranteedCritNext, setGuaranteedCritNext] = useState(false);
  const [nextAttackCritBonusPct, setNextAttackCritBonusPct] = useState(0);
  const [enemyAccPenaltyPct, setEnemyAccPenaltyPct] = useState(0);
  const enemyAccPenaltyPctRef = useRef(0);
  const [enemyAccPenaltyTurns, setEnemyAccPenaltyTurns] = useState(0);
  const enemyAccPenaltyTurnsRef = useRef(0);
  const [meditateTurnsRemaining, setMeditateTurnsRemaining] = useState(0);
  const meditateTurnsRef = useRef(0);
  const [channeledWardRemaining, setChanneledWardRemaining] = useState(0);
  const [channeledWardTotal, setChanneledWardTotal] = useState(0);
  const channeledWardTurnsRef = useRef(0);
  const channeledWardTotalRef = useRef(0);
  const channeledWardAbsorbPctRef = useRef(0);
  const channeledWardGainPctRef = useRef(0);
  const channeledWardSkillNameRef = useRef('');
  const defendedThisTurnRef = useRef(false);

  const [potionsLeft, setPotionsLeft] = useState(hero.potions);
  const [manaPotionsLeft, setManaPotionsLeft] = useState(
    (hero.manaPotions ?? 2) + (hero.energyPotions ?? 0)
  );
  const [cleansingPotionsLeft, setCleansingPotionsLeft] = useState(hero.cleansingPotions ?? 0);
  const [lastUsedItem, setLastUsedItem] = useState<'health' | 'mana' | 'cleansing' | null>(null);
  const [activeOverlay, setActiveOverlay] = useState<'skills' | 'summons' | 'items' | null>(null);
  const [unitDetailModal, setUnitDetailModal] = useState<'hero' | 'enemy' | null>(null);
  const [isCombatLogExpanded, setIsCombatLogExpanded] = useState(false);
  const combatMountedAtRef = useRef<number>(Date.now());
  const [combatInteractiveReady, setCombatInteractiveReady] = useState(false);
  const openUnitDetailModal = (target: 'hero' | 'enemy') => {
    if (!combatInteractiveReady || Date.now() - combatMountedAtRef.current < 400) return;
    setUnitDetailModal(target);
  };

  const [enemyHp, setEnemyHp] = useState(() => {
    if (typeof coopConfig?.initialEnemyHp === 'number' && coopConfig.initialEnemyHp > 0) {
      return Math.min(effectiveEnemyMaxHp, coopConfig.initialEnemyHp);
    }
    return initialRaidState ? initialRaidState.currentHp : effectiveEnemyMaxHp;
  });
  const initialTrainingWard =
    trainingConfig &&
    trainingConfig.healthMode === 'standard' &&
    trainingProfile &&
    trainingProfile.wardRatio > 0
      ? Math.round(effectiveEnemyMaxHp * trainingProfile.wardRatio)
      : 0;
  const [enemyWard, setEnemyWard] = useState(initialTrainingWard);
  const [enemyMaxWard, setEnemyMaxWard] = useState(() =>
    Math.max(40, initialTrainingWard, Math.round(enemyTemplate.hp * 0.28))
  );
  const enemyWardRef = useRef(initialTrainingWard);
  const syncEnemyWard = (val: number) => {
    const clamped = Math.max(0, Math.round(val));
    enemyWardRef.current = clamped;
    setEnemyWard(clamped);
  };
  const enemyElemResistRef = useRef(0);
  const syncEnemyElemResistTurns = (val: number) => {
    enemyElemResistRef.current = Math.max(0, Math.round(val));
  };
  const [enemyStatusList, setEnemyStatusList] = useState<ActiveStatusEffect[]>([]);
  const [enemyStatMods, setEnemyStatMods] = useState<ActiveStatModifier[]>([]);
  const [enemyDefShred, setEnemyDefShred] = useState(false);

  const heroStatuses = useMemo(() => heroStatusList.map((s) => s.id), [heroStatusList]);
  const enemyStatuses = useMemo(() => enemyStatusList.map((s) => s.id), [enemyStatusList]);
  const crossbowBoltSynergy = useMemo(
    () =>
      hasCrossbowEquipped
        ? evaluateCrossbowBoltSynergy(enemyStatusList, hero.archetype === 'rogue')
        : null,
    [hasCrossbowEquipped, enemyStatusList, hero.archetype]
  );
  const heroIsStunned =
    crimsonSelfStunActive ||
    (ascensionId !== 'warrior_dreadnought' && heroStatuses.includes('stunned'));

  const heroHpRef = useRef(heroHp);
  const heroWardRef = useRef(heroWard);
  const heroResourceRef = useRef(heroResource);
  const enemyHpRef = useRef(enemyHp);
  const enemyStatusListRef = useRef(enemyStatusList);
  const heroStatusListRef = useRef(heroStatusList);
  const heroGuardTurnsRef = useRef(heroGuardTurns);
  const wardSpellAbsorbPctRef = useRef(wardSpellAbsorbPct);
  const wardSpellTurnsRef = useRef(wardSpellTurns);
  const heroEvadeTurnsRef = useRef(heroEvadeTurns);
  const windDodgeTurnsRef = useRef(windDodgeTurns);
  const heroStatModsRef = useRef(heroStatMods);
  const enemyStatModsRef = useRef(enemyStatMods);
  const activeSummonsRef = useRef(activeSummons);

  useEffect(() => {
    heroHpRef.current = heroHp;
    heroWardRef.current = heroWard;
    heroResourceRef.current = heroResource;
    enemyHpRef.current = enemyHp;
    enemyStatusListRef.current = enemyStatusList;
    heroStatusListRef.current = heroStatusList;
    heroGuardTurnsRef.current = heroGuardTurns;
    wardSpellAbsorbPctRef.current = wardSpellAbsorbPct;
    wardSpellTurnsRef.current = wardSpellTurns;
    heroEvadeTurnsRef.current = heroEvadeTurns;
    windDodgeTurnsRef.current = windDodgeTurns;
    heroStatModsRef.current = heroStatMods;
    enemyStatModsRef.current = enemyStatMods;
    activeSummonsRef.current = activeSummons;
  }, [
    heroHp,
    heroWard,
    heroResource,
    enemyHp,
    enemyStatusList,
    heroStatusList,
    heroGuardTurns,
    wardSpellAbsorbPct,
    wardSpellTurns,
    heroEvadeTurns,
    windDodgeTurns,
    heroStatMods,
    enemyStatMods,
    activeSummons,
  ]);

  const buildCarryoverSnapshot = (): CombatCarryoverSnapshot => ({
    hp: Math.max(0, heroHpRef.current),
    resource: Math.max(0, heroResourceRef.current),
    ward: Math.max(0, heroWardRef.current),
    statuses: heroStatusListRef.current.map((s) => ({
      id: s.id,
      turnsLeft: s.turnsLeft,
      potencyLevel: s.potencyLevel,
    })),
    statMods: heroStatModsRef.current
      .filter((m) => m.durationType === 'temp' && m.turnsLeft > 0)
      .map((m) => ({
        id: m.id,
        stat: m.stat,
        direction: m.direction,
        pct: m.pct,
        turnsLeft: m.turnsLeft,
        sourceLabel: m.label,
      })),
    monkStance: hero.archetype === 'monk' ? monkStance : undefined,
    monkFlow: hero.archetype === 'monk' ? monkFlow : undefined,
    spiritBlades: hero.archetype === 'sword_dancer' ? spiritBladesRef.current : undefined,
  });

  const [turnNumber, setTurnNumber] = useState(1);
  const turnNumberRef = useRef(1);
  turnNumberRef.current = turnNumber;
  const activeBossSuppressionPct = isBossWithRaidMechanics
    ? computeBossHealWardSuppressionPct(turnNumber)
    : 0;
  const scaleHeroWardGainBySuppression = (rawAmt: number): number => {
    if (rawAmt <= 0) return 0;
    const suppPct = isBossWithRaidMechanics
      ? computeBossHealWardSuppressionPct(turnNumberRef.current)
      : 0;
    return Math.max(1, Math.round(rawAmt * Math.max(0.25, 1 - suppPct / 100)));
  };
  const [turnActor, setTurnActor] = useState<'hero' | 'partner' | 'pet' | 'summons' | 'enemy'>('hero');
  const turnActorRef = useRef(turnActor);
  turnActorRef.current = turnActor;
  const [isBusy, setIsBusy] = useState(false);
  const [combatEnded, setCombatEnded] = useState<'victory' | 'defeat' | null>(null);
  const [outcomeTransition, setOutcomeTransition] = useState<'victory' | 'defeat' | null>(null);
  const [beelzebubReckoning, setBeelzebubReckoning] = useState<BeelzebubReckoningResult | null>(null);
  const beelzebubReckoningRef = useRef<BeelzebubReckoningResult | null>(null);
  const defeatResolvedRef = useRef(false);
  const cheatDeathUsedRef = useRef(false);
  const unyieldingPillarUsedRef = useRef(false);
  const [droppedLoot, setDroppedLoot] = useState<LootItemInstance[]>([]);
  const [droppedConsumables, setDroppedConsumables] = useState<ConsumableDrops>({
    healthPotions: 0,
    manaPotions: 0,
    energyPotions: 0,
  });
  const [heroAnim, setHeroAnim] = useState<CombatUnitAnimState>({ kind: 'idle' });
  const [enemyAnim, setEnemyAnim] = useState<CombatUnitAnimState>({ kind: 'idle' });
  const [combatFx, setCombatFx] = useState<CombatFxOverlay[]>([]);
  const [castFx, setCastFx] = useState<CastAuraFx[]>([]);
  const [projectileFx, setProjectileFx] = useState<ArenaProjectileFx[]>([]);
  const [summonIntercepts, setSummonIntercepts] = useState<
    Record<string, SummonInterceptAnimState>
  >({});
  const [arenaRecoil, setArenaRecoil] = useState(false);
  const [critScreenShake, setCritScreenShake] = useState<'heavy' | 'massive' | null>(null);
  const [critImpactFlash, setCritImpactFlash] = useState<{
    key: number;
    color: string;
    massive: boolean;
  } | null>(null);
  const [synergyImpactFlash, setSynergyImpactFlash] = useState<{
    key: number;
    color: string;
    heavy: boolean;
  } | null>(null);
  const [spellStageFlash, setSpellStageFlash] = useState<{
    key: number;
    color: string;
    side: 'hero' | 'enemy';
  } | null>(null);
  const [tidalPullActive, setTidalPullActive] = useState(false);
  const [bloodlustQuake, setBloodlustQuake] = useState(false);
  const [bloodlustSurgeFlash, setBloodlustSurgeFlash] = useState(false);
  const heroAnimTimerRef = useRef<number | null>(null);
  const enemyAnimTimerRef = useRef<number | null>(null);
  const arenaRecoilTimerRef = useRef<number | null>(null);
  const critShakeTimerRef = useRef<number | null>(null);
  const critFlashTimerRef = useRef<number | null>(null);
  const synergyFlashTimerRef = useRef<number | null>(null);
  const spellStageFlashTimerRef = useRef<number | null>(null);
  const tidalPullTimerRef = useRef<number | null>(null);
  const bloodlustQuakeTimerRef = useRef<number | null>(null);
  const bloodlustFlashTimerRef = useRef<number | null>(null);
  const prevBloodlustRef = useRef(false);
  const victoryTimerRef = useRef<number | null>(null);
  const victoryTransitionTimerRef = useRef<number | null>(null);
  const defeatTimerRef = useRef<number | null>(null);
  const defeatTransitionTimerRef = useRef<number | null>(null);
  const summonVolleyTimerRef = useRef<number | null>(null);
  const petVolleyTimerRef = useRef<number | null>(null);
  const petEntryTimerRef = useRef<number | null>(null);
  const enemyPetVolleyTimerRef = useRef<number | null>(null);
  const petBlockTimerRef = useRef<number | null>(null);
  const summonInterceptTimersRef = useRef<Record<string, number>>({});
  const turnSequenceTimersRef = useRef<number[]>([]);
  const isUnmountedRef = useRef(false);
  const vfxCanvasRef = useRef<CombatVfxCanvasHandle | null>(null);
  const stageMainRef = useRef<HTMLElement | null>(null);
  const heroSpriteBoxRef = useRef<HTMLDivElement | null>(null);
  const enemySpriteBoxRef = useRef<HTMLDivElement | null>(null);
  const heroPetSpriteBoxRef = useRef<HTMLDivElement | null>(null);
  const enemyPetSpriteBoxRef = useRef<HTMLDivElement | null>(null);
  const heroSummonsGroupRef = useRef<HTMLDivElement | null>(null);
  const enemySummonsGroupRef = useRef<HTMLDivElement | null>(null);
  const [popups, setPopups] = useState<FloatingPopup[]>([]);
  const popupLaneTrackerRef = useRef<{
    hero: { lanes: number[]; lastSpawnAt: number; burstCount: number };
    partner: { lanes: number[]; lastSpawnAt: number; burstCount: number };
    enemy: { lanes: number[]; lastSpawnAt: number; burstCount: number };
  }>({
    hero: { lanes: [], lastSpawnAt: 0, burstCount: 0 },
    partner: { lanes: [], lastSpawnAt: 0, burstCount: 0 },
    enemy: { lanes: [], lastSpawnAt: 0, burstCount: 0 },
  });
  const [damageDealt, setDamageDealt] = useState(0);
  const damageDealtRef = useRef(0);
  damageDealtRef.current = damageDealt;
  const [synergiesTriggered, setSynergiesTriggered] = useState(0);

  const scheduleTurnStep = (fn: () => void, delayMs: number) => {
    const id = window.setTimeout(() => {
      turnSequenceTimersRef.current = turnSequenceTimersRef.current.filter((t) => t !== id);
      if (!isUnmountedRef.current) {
        fn();
      }
    }, delayMs);
    turnSequenceTimersRef.current.push(id);
    return id;
  };

  useEffect(() => {
    isUnmountedRef.current = false;
    combatMountedAtRef.current = Date.now();
    setCombatInteractiveReady(false);
    setUnitDetailModal(null);
    const interactiveTimer = window.setTimeout(() => {
      if (!isUnmountedRef.current) {
        setCombatInteractiveReady(true);
      }
    }, 320);
    return () => {
      isUnmountedRef.current = true;
      window.clearTimeout(interactiveTimer);
      if (heroAnimTimerRef.current) window.clearTimeout(heroAnimTimerRef.current);
      if (enemyAnimTimerRef.current) window.clearTimeout(enemyAnimTimerRef.current);
      if (arenaRecoilTimerRef.current) window.clearTimeout(arenaRecoilTimerRef.current);
      if (critShakeTimerRef.current) window.clearTimeout(critShakeTimerRef.current);
      if (critFlashTimerRef.current) window.clearTimeout(critFlashTimerRef.current);
      if (synergyFlashTimerRef.current) window.clearTimeout(synergyFlashTimerRef.current);
      if (spellStageFlashTimerRef.current) window.clearTimeout(spellStageFlashTimerRef.current);
      if (tidalPullTimerRef.current) window.clearTimeout(tidalPullTimerRef.current);
      if (bloodlustQuakeTimerRef.current) window.clearTimeout(bloodlustQuakeTimerRef.current);
      if (bloodlustFlashTimerRef.current) window.clearTimeout(bloodlustFlashTimerRef.current);
      if (victoryTimerRef.current) window.clearTimeout(victoryTimerRef.current);
      if (victoryTransitionTimerRef.current) window.clearTimeout(victoryTransitionTimerRef.current);
      if (defeatTimerRef.current) window.clearTimeout(defeatTimerRef.current);
      if (defeatTransitionTimerRef.current) window.clearTimeout(defeatTransitionTimerRef.current);
      if (summonVolleyTimerRef.current) window.clearTimeout(summonVolleyTimerRef.current);
      if (petVolleyTimerRef.current) window.clearTimeout(petVolleyTimerRef.current);
      if (petEntryTimerRef.current) window.clearTimeout(petEntryTimerRef.current);
      if (enemyPetVolleyTimerRef.current) window.clearTimeout(enemyPetVolleyTimerRef.current);
      if (enemySummonVolleyTimerRef.current) window.clearTimeout(enemySummonVolleyTimerRef.current);
      if (petBlockTimerRef.current) window.clearTimeout(petBlockTimerRef.current);
      for (const timerId of Object.values(summonInterceptTimersRef.current)) {
        window.clearTimeout(timerId);
      }
      for (const timerId of Object.values(enemySummonInterceptTimersRef.current)) {
        window.clearTimeout(timerId);
      }
      for (const timerId of turnSequenceTimersRef.current) {
        window.clearTimeout(timerId);
      }
      turnSequenceTimersRef.current = [];
    };
  }, []);

  useEffect(() => {
    if (petEntryTimerRef.current) {
      window.clearTimeout(petEntryTimerRef.current);
      petEntryTimerRef.current = null;
    }
    if (!equippedPet?.id || perfSettings.reduceAnimations) {
      setPetEntryActive(false);
      return;
    }
    setPetEntryActive(true);
    petEntryTimerRef.current = window.setTimeout(() => {
      petEntryTimerRef.current = null;
      if (!isUnmountedRef.current) {
        setPetEntryActive(false);
      }
    }, 1020);
    return () => {
      if (petEntryTimerRef.current) {
        window.clearTimeout(petEntryTimerRef.current);
        petEntryTimerRef.current = null;
      }
    };
  }, [equippedPet?.id, perfSettings.reduceAnimations]);

  const triggerHeroAnim = (kind: CombatUnitAnimKind, color?: string, durationMs = 460) => {
    if (heroAnimTimerRef.current) window.clearTimeout(heroAnimTimerRef.current);
    setHeroAnim({ kind: 'idle' });
    window.requestAnimationFrame(() => {
      setHeroAnim({ kind, color });
    });
    if (kind === 'dodge') {
      vfxCanvasRef.current?.emitDodge('hero', color);
    } else if (kind !== 'idle') {
      vfxCanvasRef.current?.emitUnitAction({ actor: 'hero', kind, color });
    }
    heroAnimTimerRef.current = window.setTimeout(() => {
      setHeroAnim({ kind: 'idle' });
    }, durationMs);
  };

  const triggerEnemyAnim = (kind: CombatUnitAnimKind, color?: string, durationMs = 460) => {
    if (enemyAnimTimerRef.current) window.clearTimeout(enemyAnimTimerRef.current);
    setEnemyAnim({ kind: 'idle' });
    window.requestAnimationFrame(() => {
      setEnemyAnim({ kind, color });
    });
    if (kind === 'dodge') {
      vfxCanvasRef.current?.emitDodge('enemy', color);
    } else if (kind !== 'idle') {
      vfxCanvasRef.current?.emitUnitAction({ actor: 'enemy', kind, color });
    }
    enemyAnimTimerRef.current = window.setTimeout(() => {
      setEnemyAnim({ kind: 'idle' });
    }, durationMs);
  };

  useEffect(() => {
    if (perfSettings.reduceCameraShake) {
      setArenaRecoil(false);
      setCritScreenShake(null);
      setCritImpactFlash(null);
      setSynergyImpactFlash(null);
      setBloodlustQuake(false);
      setBloodlustSurgeFlash(false);
    }
  }, [perfSettings.reduceCameraShake]);

  const triggerSynergyRecoil = () => {
    if (perfSettings.reduceCameraShake) return;
    if (arenaRecoilTimerRef.current) window.clearTimeout(arenaRecoilTimerRef.current);
    setArenaRecoil(false);
    window.requestAnimationFrame(() => {
      setArenaRecoil(true);
    });
    arenaRecoilTimerRef.current = window.setTimeout(() => {
      setArenaRecoil(false);
    }, 360);
  };

  const triggerCritScreenShake = (
    dmg: number,
    isCrit: boolean,
    accentHex = '#F59E0B',
    isSkillOrSurge = false
  ) => {
    if (perfSettings.reduceCameraShake || !isCrit || dmg <= 0) return;
    const heroOffense = Math.max(effectiveHeroStats.atk, effectiveHeroStats.mag);
    const highThreshold = Math.max(24, Math.round(heroOffense * (isSkillOrSurge ? 1.25 : 1.35)));
    const hpThreshold = Math.max(24, Math.round(enemyTemplate.hp * 0.06));
    if (dmg < highThreshold && dmg < hpThreshold) return;

    const isMassive =
      dmg >= Math.max(55, Math.round(heroOffense * 2.2)) ||
      dmg >= Math.max(60, Math.round(enemyTemplate.hp * 0.16));

    if (critShakeTimerRef.current) window.clearTimeout(critShakeTimerRef.current);
    setCritScreenShake(null);
    window.requestAnimationFrame(() => {
      setCritScreenShake(isMassive ? 'massive' : 'heavy');
    });
    critShakeTimerRef.current = window.setTimeout(
      () => {
        setCritScreenShake(null);
      },
      isMassive ? 600 : 460
    );

    if (critFlashTimerRef.current) window.clearTimeout(critFlashTimerRef.current);
    setCritImpactFlash(null);
    window.requestAnimationFrame(() => {
      setCritImpactFlash({
        key: Date.now() + Math.random(),
        color: accentHex,
        massive: isMassive,
      });
    });
    critFlashTimerRef.current = window.setTimeout(() => {
      setCritImpactFlash(null);
    }, 380);

    triggerSynergyRumble(isMassive ? 'critical' : 'high');
  };

  const triggerSynergyImpactFeedback = (
    accentHex: string,
    dmg: number,
    isCritical = false,
    isDualOrPeak = false
  ) => {
    if (perfSettings.reduceCameraShake) return;
    const isVeryHigh =
      isDualOrPeak ||
      isCritical ||
      dmg >= Math.max(40, Math.round(enemyTemplate.hp * 0.22));
    if (synergyFlashTimerRef.current) window.clearTimeout(synergyFlashTimerRef.current);
    setSynergyImpactFlash(null);
    window.requestAnimationFrame(() => {
      setSynergyImpactFlash({
        key: Date.now() + Math.random(),
        color: accentHex,
        heavy: isVeryHigh,
      });
    });
    synergyFlashTimerRef.current = window.setTimeout(() => {
      setSynergyImpactFlash(null);
    }, 310);

    triggerSynergyRumble(isVeryHigh ? 'critical' : 'high');
  };

  const triggerBloodlustQuake = (withFlash = false) => {
    if (perfSettings.reduceCameraShake) return;
    if (bloodlustQuakeTimerRef.current) window.clearTimeout(bloodlustQuakeTimerRef.current);
    setBloodlustQuake(false);
    window.requestAnimationFrame(() => {
      setBloodlustQuake(true);
    });
    bloodlustQuakeTimerRef.current = window.setTimeout(() => {
      setBloodlustQuake(false);
    }, 900);

    if (withFlash) {
      if (bloodlustFlashTimerRef.current) window.clearTimeout(bloodlustFlashTimerRef.current);
      setBloodlustSurgeFlash(false);
      window.requestAnimationFrame(() => {
        setBloodlustSurgeFlash(true);
      });
      bloodlustFlashTimerRef.current = window.setTimeout(() => {
        setBloodlustSurgeFlash(false);
      }, 800);
    }
  };

  const triggerTidalPull = () => {
    if (perfSettings.reduceAnimations || perfSettings.reduceCameraShake) return;
    if (tidalPullTimerRef.current) window.clearTimeout(tidalPullTimerRef.current);
    setTidalPullActive(false);
    window.requestAnimationFrame(() => {
      setTidalPullActive(true);
    });
    tidalPullTimerRef.current = window.setTimeout(() => {
      setTidalPullActive(false);
    }, 580);
  };

  const triggerSpellStageBloom = (color: string, side: 'hero' | 'enemy') => {
    if (perfSettings.vfxQuality === 'minimal' || perfSettings.reduceAnimations) return;
    if (spellStageFlashTimerRef.current) window.clearTimeout(spellStageFlashTimerRef.current);
    setSpellStageFlash(null);
    window.requestAnimationFrame(() => {
      if (isUnmountedRef.current) return;
      setSpellStageFlash({
        key: Date.now() + Math.random(),
        color,
        side,
      });
    });
    spellStageFlashTimerRef.current = window.setTimeout(() => {
      if (!isUnmountedRef.current) setSpellStageFlash(null);
    }, 480);
  };

  const spawnCombatFx = (
    target: 'hero' | 'enemy',
    kind: 'physical' | 'magic' | 'status' | 'synergy' | 'wave' | 'kelp',
    color: string,
    element?: ElementType,
    popupFeedback?: FloatingPopupFeedback | FloatingPopupFeedback[],
    visualDelayMs = 0,
    vfxMeta?: {
      variant?: VfxSkillVariant;
      secondaryElement?: ElementType;
      hitCount?: number;
    }
  ) => {
    const pushFx = () => {
      if (isUnmountedRef.current) return;
      const id = Date.now() + Math.random();
      vfxCanvasRef.current?.emitImpact({
        target,
        kind,
        element,
        color,
        variant: vfxMeta?.variant,
        secondaryElement: vfxMeta?.secondaryElement,
        hitCount: vfxMeta?.hitCount,
      });
      setCombatFx((prev) => [
        ...prev,
        {
          id,
          target,
          kind,
          color,
          element,
          variant: vfxMeta?.variant,
          secondaryElement: vfxMeta?.secondaryElement,
          hitCount: vfxMeta?.hitCount,
        },
      ]);
      if (kind === 'magic' || kind === 'synergy' || kind === 'wave') {
        triggerSpellStageBloom(color, target);
      }
      window.setTimeout(() => {
        if (!isUnmountedRef.current) {
          setCombatFx((prev) => prev.filter((fx) => fx.id !== id));
        }
      }, kind === 'synergy' ? 800 : 700);
    };

    if (visualDelayMs > 0 && perfSettings.vfxQuality !== 'minimal') {
      window.setTimeout(pushFx, visualDelayMs);
    } else {
      pushFx();
    }

    if (popupFeedback) {
      const items = Array.isArray(popupFeedback) ? popupFeedback : [popupFeedback];
      for (const item of items) {
        spawnPopup(target, item.text, item.color ?? color, {
          kind: item.popupKind ?? (kind === 'synergy' ? 'synergy' : kind === 'status' ? 'status' : 'damage'),
          statusIds: item.statusIds,
        });
      }
    }
  };

  const spawnCastFx = (
    actor: 'hero' | 'enemy',
    archetype: CastAuraArchetype,
    element: ElementType,
    color?: string,
    vfxMeta?: {
      variant?: VfxSkillVariant;
      secondaryElement?: ElementType;
      hitCount?: number;
    }
  ) => {
    const id = Date.now() + Math.random();
    const resolvedColor = color ?? ELEMENT_VISUALS[element].accentHex;
    vfxCanvasRef.current?.emitCast({
      actor,
      archetype,
      element,
      color: resolvedColor,
      variant: vfxMeta?.variant,
      secondaryElement: vfxMeta?.secondaryElement,
      hitCount: vfxMeta?.hitCount,
    });
    setCastFx((prev) => [
      ...prev,
      {
        id,
        actor,
        archetype,
        element,
        color: resolvedColor,
        variant: vfxMeta?.variant,
        secondaryElement: vfxMeta?.secondaryElement,
        hitCount: vfxMeta?.hitCount,
      },
    ]);
    if (archetype !== 'martial') {
      triggerSpellStageBloom(resolvedColor, actor);
    }
    window.setTimeout(() => {
      if (!isUnmountedRef.current) {
        setCastFx((prev) => prev.filter((fx) => fx.id !== id));
      }
    }, archetype === 'synergy' || archetype === 'summon' ? 760 : 700);
  };

  const spawnProjectileFx = (
    direction: 'to-enemy' | 'to-hero',
    element: ElementType,
    color?: string,
    vfxMeta?: {
      variant?: VfxSkillVariant;
      secondaryElement?: ElementType;
      hitCount?: number;
    }
  ) => {
    if (perfSettings.vfxQuality === 'minimal') return;
    const id = Date.now() + Math.random();
    const resolvedColor = color ?? ELEMENT_VISUALS[element].accentHex;
    vfxCanvasRef.current?.emitProjectile({
      direction,
      element,
      color: resolvedColor,
      variant: vfxMeta?.variant,
      secondaryElement: vfxMeta?.secondaryElement,
      hitCount: vfxMeta?.hitCount,
    });
    setProjectileFx((prev) => [
      ...prev,
      {
        id,
        direction,
        element,
        color: resolvedColor,
        variant: vfxMeta?.variant,
        secondaryElement: vfxMeta?.secondaryElement,
        hitCount: vfxMeta?.hitCount,
      },
    ]);
    window.setTimeout(() => {
      if (!isUnmountedRef.current) {
        setProjectileFx((prev) => prev.filter((p) => p.id !== id));
      }
    }, 500);
  };

  const triggerSummonIntercept = (
    uid: string,
    kind: 'block' | 'absorb',
    color: string,
    tag: string
  ) => {
    const prevTimer = summonInterceptTimersRef.current[uid];
    if (prevTimer) window.clearTimeout(prevTimer);
    setSummonIntercepts((prev) => {
      const next = { ...prev };
      delete next[uid];
      return next;
    });
    window.requestAnimationFrame(() => {
      setSummonIntercepts((prev) => ({ ...prev, [uid]: { kind, color, tag } }));
    });
    summonInterceptTimersRef.current[uid] = window.setTimeout(() => {
      setSummonIntercepts((prev) => {
        const next = { ...prev };
        delete next[uid];
        return next;
      });
    }, 520);
  };

  const hasStartAutoSummonNote =
    initialWardenSpawn.companions.length > 0 || initialWardenSpawn.noSummonsOnBar;
  const logIdRef = useRef(hasStartAutoSummonNote ? 2 : 1);
  const [combatLog, setCombatLog] = useState<CombatLogEntry[]>(() => {
    const entries: CombatLogEntry[] = [];
    if (initialWardenSpawn.companions.length > 0) {
      entries.push({
        id: 1,
        turn: 1,
        kind: 'hero',
        action:
          ascensionId === 'shadowmancer_necro_sovereign'
            ? 'Necro-Sovereign · Legion Awakens'
            : ascensionId === 'warden_spirit'
              ? 'Spirit Warden · Eternal Grove Bond'
              : 'Warden Lineage · Start-of-Combat Summon',
        detail:
          ascensionId === 'shadowmancer_necro_sovereign'
            ? `Necro-Sovereign raises ${initialWardenSpawn.spawnedNames.join(', ')} (${initialWardenSpawn.companions.length}/${maxSummons} active · inherits 100% Max HP, ATK+MAG, & DEF)!`
            : `Primal Pact calls ${initialWardenSpawn.spawnedNames.join(', ')} off your skill bar (${initialWardenSpawn.companions.length}/${maxSummons} active · +${lineageProf.summonStrengthBonusPct}% Strength · 69% Block · -33% Ward)!`,
      });
    } else if (initialWardenSpawn.noSummonsOnBar) {
      entries.push({
        id: 1,
        turn: 1,
        kind: 'system',
        action: 'Warden Lineage',
        detail: 'No summon skills equipped on your combat bar — equip a summon skill in Skills to auto-summon at battle start.',
      });
    }
    entries.push({
      id: 0,
      turn: 1,
      kind: 'system',
      action: isRaidEncounter ? 'Global Pantheon Raid Initiated' : 'Encounter Initiated',
      detail: isRaidEncounter && initialRaidState
        ? `${enemyTemplate.name}${raidDef ? ` · ${raidDef.pantheon}` : ''} engaged (Attempt #${initialRaidState.attempts} · Persistent HP ${initialRaidState.currentHp.toLocaleString()}/${initialRaidState.maxHp.toLocaleString()})! Weather in ${regionInfo.countryLabel}: ${activeWeather.name}.${
            isRaidWeatherResonant && raidDef
              ? ` ${raidDef.weatherSynergy.blessingTitle}: ${raidDef.weatherSynergy.blessingEffect}`
              : ''
          }`
        : `${enemyTemplate.name} (Lv. ${enemyTemplate.level} · Tier ${enemyTemplate.tier}${'isScaled' in enemyTemplate && enemyTemplate.isScaled ? ` · Scaled to Hero T${hero.tier}` : ''}) blocks the path! Weather in ${regionInfo.countryLabel}: ${activeWeather.name} (${activeWeather.effectSummary}).`,
    });
    return entries;
  });

  const combatLogRef = useRef<CombatLogEntry[]>(combatLog);
  combatLogRef.current = combatLog;

  const getStatusDamageType = (statusId?: StatusEffectId): ElementType => {
    switch (statusId) {
      case 'burning':
        return 'fire';
      case 'bleeding':
      case 'maimed':
        return 'blood';
      case 'venom':
        return 'earth';
      case 'cursed':
        return 'curse';
      case 'drenched':
        return 'water';
      case 'stunned':
        return 'storm';
      default:
        return 'physical';
    }
  };

  const appendLog = (entry: Omit<CombatLogEntry, 'id' | 'turn'>) => {
    const nextEntry: CombatLogEntry = {
      ...entry,
      id: logIdRef.current++,
      turn: turnNumber,
    };
    const nextList = [nextEntry, ...combatLogRef.current];
    combatLogRef.current = nextList;
    setCombatLog(nextList);
    onCombatLogStreamEntry?.(nextEntry, {
      enemyName: enemyTemplate.name,
      biomeName: regionInfo.name,
    });
  };

  const battleMetrics = useMemo(() => {
    let totalDamageTaken = 0;
    let totalHealingDone = 0;
    let criticalHits = 0;
    let interceptsAndBlocks = 0;
    for (const entry of combatLog) {
      if (
        typeof entry.damage === 'number' &&
        entry.damage > 0 &&
        (entry.kind === 'enemy' || (entry.kind === 'status' && entry.action === 'Hero Affliction'))
      ) {
        totalDamageTaken += entry.damage;
      }
      if (typeof entry.heal === 'number' && entry.heal > 0) {
        totalHealingDone += entry.heal;
      }
      if (entry.isCrit) {
        criticalHits += 1;
      }
      if (
        entry.isIntercept ||
        entry.action.toLowerCase().includes('block') ||
        entry.detail.toLowerCase().includes('intercept')
      ) {
        interceptsAndBlocks += 1;
      }
    }
    return {
      totalDamageTaken,
      totalHealingDone,
      criticalHits,
      interceptsAndBlocks,
    };
  }, [combatLog]);

  const activeBattleSnapshot = useMemo<ActiveBattleSnapshot>(
    () => ({
      enemyName: enemyTemplate.name,
      enemyTier: enemyTemplate.tier,
      enemyLevel: enemyTemplate.level,
      biomeName: regionInfo.name,
      isBoss: enemyTemplate.isBoss,
      isRaid: isRaidEncounter,
      turnNumber,
      totalDamageDealt: damageDealt,
      totalDamageTaken: battleMetrics.totalDamageTaken,
      totalHealingDone: battleMetrics.totalHealingDone,
      criticalHits: battleMetrics.criticalHits,
      interceptsAndBlocks: battleMetrics.interceptsAndBlocks,
      synergiesTriggered,
      entries: combatLog,
    }),
    [
      enemyTemplate.name,
      enemyTemplate.tier,
      enemyTemplate.level,
      enemyTemplate.isBoss,
      regionInfo.name,
      isRaidEncounter,
      turnNumber,
      damageDealt,
      battleMetrics,
      synergiesTriggered,
      combatLog,
    ]
  );

  const onSyncActiveBattleRef = useRef(onSyncActiveBattle);
  onSyncActiveBattleRef.current = onSyncActiveBattle;
  useEffect(() => {
    onSyncActiveBattleRef.current?.(activeBattleSnapshot);
  }, [activeBattleSnapshot]);

  const emitBattleArchive = (
    outcome: 'victory' | 'defeat' | 'fled',
    xpGained = 0,
    goldGained = 0,
    lootNames: string[] = []
  ) => {
    onBattleArchiveReady?.({
      battleId: `battle-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      endedAt: Date.now(),
      outcome,
      enemyName: enemyTemplate.name,
      enemyId: enemyTemplate.id,
      enemyTier: enemyTemplate.tier,
      enemyLevel: enemyTemplate.level,
      biomeName: regionInfo.name,
      isBoss: enemyTemplate.isBoss,
      isRaid: isRaidEncounter,
      turns: turnNumber,
      totalDamageDealt: damageDealt,
      totalDamageTaken: battleMetrics.totalDamageTaken,
      totalHealingDone: battleMetrics.totalHealingDone,
      criticalHits: battleMetrics.criticalHits,
      interceptsAndBlocks: battleMetrics.interceptsAndBlocks,
      synergiesTriggered,
      xpGained,
      goldGained,
      lootNames,
      tamedPet: tamedPet
        ? {
            id: tamedPet.id,
            name: tamedPet.name,
            rarity: tamedPet.rarity,
            petType: tamedPet.petType,
            tier: tamedPet.tier,
          }
        : undefined,
      entries: combatLog,
    });
  };

  const spawnPopup = (
    target: 'hero' | 'partner' | 'enemy',
    text: string,
    color: string,
    options?: {
      kind?: FloatingPopup['kind'];
      statusIds?: StatusEffectId[];
    }
  ) => {
    const id = Date.now() + Math.random();
    const now = Date.now();
    const tracker = popupLaneTrackerRef.current[target];
    const baseDurationMs = 1850;

    // Pick lowest free lane so simultaneous or rapid multi-source hits never overlap
    let lane = 0;
    while (lane < 10 && (tracker.lanes[lane] ?? 0) > now) {
      lane += 1;
    }
    if (lane >= 10) {
      let oldestIdx = 0;
      for (let i = 1; i < 10; i++) {
        if ((tracker.lanes[i] ?? 0) < (tracker.lanes[oldestIdx] ?? 0)) {
          oldestIdx = i;
        }
      }
      lane = oldestIdx;
    }

    if (now - tracker.lastSpawnAt < 450) {
      tracker.burstCount = Math.min(6, tracker.burstCount + 1);
    } else {
      tracker.burstCount = 0;
    }
    tracker.lastSpawnAt = now;

    const staggerDelayMs = perfSettings.reduceAnimations
      ? 0
      : Math.min(720, tracker.burstCount * 180);
    const totalLifetimeMs = baseDurationMs + staggerDelayMs;
    tracker.lanes[lane] = now + totalLifetimeMs - 250;

    // Keep horizontal stagger compact above the unit ceiling so numbers never overlay sprites, pets, or summons
    const xPattern =
      target === 'enemy'
        ? [0, -16, 16, -26, 22, -10, 18, -30, 8, -20]
        : [0, 16, -16, 26, -22, 10, -18, 30, -8, 20];
    const xOffsetPx = xPattern[lane % xPattern.length];
    const yOffsetPx = -((lane % 4) * 22);

    setPopups((prev) => [
      ...prev,
      {
        id,
        target,
        text,
        color,
        kind: options?.kind,
        statusIds: options?.statusIds,
        lane,
        xOffsetPx,
        yOffsetPx,
        staggerDelayMs,
      },
    ]);
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, totalLifetimeMs + 100);
  };

  // --- 2-Player Co-op Sync & Host Authoritative Resolution ---
  const resolveEnemyTurnRef = useRef<((...args: any[]) => void) | null>(null);
  const pendingPartnerTurnCtxRef = useRef<{
    currentHeroHp: number;
    currentEnemyHp: number;
    currentEnemyStatusList: ActiveStatusEffect[];
    currentHeroStatusList: ActiveStatusEffect[];
    currentGuard: number;
    currentEvade: number;
    killDelayMs: number;
    currentHeroStatMods: ActiveStatModifier[];
    currentEnemyStatMods: ActiveStatModifier[];
    currentSummons: ActiveCompanion[];
    extraCompanionVolley: boolean;
    turnOverrides: any;
  } | null>(null);
  const lastHandledGuestActionIdRef = useRef<string | null>(null);
  const lastAppliedSyncKeyRef = useRef<string | null>(null);

  const issueBossUltimateTelegraph = (args: {
    skillName: string;
    element: ElementType;
    turnIssued: number;
    isDamagePushUltimate?: boolean;
    triggerDesc?: string;
    customPrefix?: string;
  }): BossUltimateMaxHpPct => {
    const rolledPct = args.isDamagePushUltimate
      ? rollDamagePushUltimateMaxHpPct()
      : rollBossUltimateMaxHpPct();
    const sev = getBossUltimateSeverityMeta(rolledPct);
    const prefix = args.customPrefix ? `${args.customPrefix} · ` : '';
    const warningText = `⚠️ ${prefix}CHARGING ULTIMATE — ${rolledPct}% MAX HP (${args.skillName}): ${sev.severityLabel} strike next turn — Interrupt/Stagger, raise Guard + Ward Spell, or Debuff Boss!`;
    syncBossTelegraph({
      skillName: args.skillName,
      element: args.element,
      warningText,
      turnIssued: args.turnIssued,
      ultimateMaxHpPct: rolledPct,
      isDamagePushUltimate: args.isDamagePushUltimate,
      triggerDesc: args.triggerDesc,
    });
    combatAudio.playUltimateCharge(rolledPct);
    spawnPopup('enemy', `⚠ CHARGING ULTIMATE — ${rolledPct}% MAX HP!`, sev.accentHex);
    appendLog({
      kind: 'enemy',
      action: `Ultimate Charging · ${rolledPct}% Max HP (${sev.severityLabel})`,
      detail: warningText,
    });
    return rolledPct;
  };

  const buildHostHeroSnapshot = (overrides?: Partial<CoopCombatUnitSnapshot>): CoopCombatUnitSnapshot => {
    const hp = Math.max(0, overrides?.hp ?? heroHpRef.current);
    const ward = Math.max(0, overrides?.ward ?? heroWardRef.current);
    const res = Math.max(0, overrides?.resource ?? heroResourceRef.current);
    const statuses = overrides?.statuses ?? heroStatusListRef.current;
    const statMods = overrides?.statMods ?? heroStatModsRef.current;
    return {
      name: hero.name,
      archetype: hero.archetype,
      ascensionId,
      level: hero.level,
      tier: hero.tier,
      spriteKey: SpriteManager.resolveActiveSprite(hero),
      crownAccessory: hero.equippedCrownAccessory,
      hp,
      maxHp: effectiveHeroMaxHp,
      resource: res,
      maxResource: maxHeroResource,
      ward,
      maxWard: maxHeroWard,
      statuses,
      statMods,
      guardTurns: overrides?.guardTurns ?? heroGuardTurnsRef.current,
      evadeTurns: overrides?.evadeTurns ?? heroEvadeTurnsRef.current,
      isStunned:
        overrides?.isStunned ??
        (crimsonSelfStunActive || (ascensionId !== 'warrior_dreadnought' && statuses.some((s) => s.id === 'stunned'))),
    };
  };

  const emitHostCoopSync = (
    overrides?: Partial<CoopCombatStateSyncPayload> & {
      popups?: CoopCombatPopup[];
      fx?: CoopCombatFxEvent[];
    }
  ) => {
    if (coopModeRef.current !== 'host' || !coopConfig?.onHostSyncState || !coopPartnerUnitRef.current) {
      return;
    }
    coopConfig.onHostSyncState({
      battleId: coopConfig.battleId,
      entity,
      enemyHp: overrides?.enemyHp ?? enemyHpRef.current,
      enemyMaxHp: effectiveEnemyMaxHp,
      enemyWard: overrides?.enemyWard ?? enemyWardRef.current,
      enemyMaxWard,
      enemyStatuses: overrides?.enemyStatuses ?? enemyStatusListRef.current,
      enemyStatMods: overrides?.enemyStatMods ?? enemyStatModsRef.current,
      turnNumber: overrides?.turnNumber ?? turnNumberRef.current,
      turnActor: overrides?.turnActor ?? turnActorRef.current,
      isBusy: overrides?.isBusy ?? false,
      p1: overrides?.p1 ?? buildHostHeroSnapshot(),
      p2: overrides?.p2 ?? coopPartnerUnitRef.current,
      combatLog: (overrides?.combatLog ?? combatLogRef.current).slice(0, 20),
      popups: overrides?.popups ?? [],
      fx: overrides?.fx ?? [],
      damageDealt: overrides?.damageDealt ?? damageDealtRef.current,
      combatEnded: overrides?.combatEnded ?? combatEnded,
    });
  };

  const sendGuestCombatAction = (action: CoopCombatPlayerAction) => {
    if (coopModeRef.current !== 'guest' || !coopConfig?.onGuestSendAction) return;
    setGuestActionPending(true);
    coopConfig.onGuestSendAction(coopConfig.battleId, action);
  };

  const isLocalCoopTurn =
    coopMode === 'solo'
      ? true
      : coopMode === 'host'
        ? turnActor === 'hero' && heroHp > 0
        : turnActor === 'partner' && heroHp > 0 && !guestActionPending;
  const uiCommandLocked =
    coopMode === 'guest'
      ? Boolean(combatEnded) || !isLocalCoopTurn
      : isBusy || Boolean(combatEnded) || !isLocalCoopTurn;

  const syncedPartnerJoinRef = useRef(false);
  // Host: initialize/sync Partner when partnerHero arrives or joins mid-battle
  useEffect(() => {
    if (coopMode !== 'host') return;
    if (!coopConfig?.partnerHero || coopConfig.partnerDisconnected) return;
    if (!coopPartnerUnitRef.current) {
      const snap = buildCoopUnitSnapshot(coopConfig.partnerHero, undefined, forgeEndgame);
      coopPartnerUnitRef.current = snap;
      setCoopPartnerUnit(snap);
      syncedPartnerJoinRef.current = true;
      appendLog({
        kind: 'system',
        action: `${snap.name} Joined Co-op!`,
        detail: `${snap.name} enters the battle alongside ${hero.name}! Enemy Max HP is now ${effectiveEnemyMaxHp.toLocaleString()}.`,
      });
      emitHostCoopSync({
        enemyMaxHp: effectiveEnemyMaxHp,
        turnActor: turnActorRef.current,
      });
    } else if (!syncedPartnerJoinRef.current) {
      syncedPartnerJoinRef.current = true;
      appendLog({
        kind: 'system',
        action: `2P Co-op Engaged!`,
        detail: `${coopPartnerUnitRef.current.name} and ${hero.name} face ${enemyTemplate.name} together!`,
      });
      emitHostCoopSync({
        enemyMaxHp: effectiveEnemyMaxHp,
        turnActor: turnActorRef.current,
      });
    }
  }, [coopMode, coopConfig?.partnerHero, coopConfig?.partnerDisconnected, effectiveEnemyMaxHp]);

  // Partner disconnect fallback (safe continuation solo without crashing)
  useEffect(() => {
    if (!coopConfig?.partnerDisconnected) return;
    if (coopModeRef.current === 'host') {
      const leaverName = coopPartnerUnitRef.current?.name ?? 'Player 2';
      coopPartnerUnitRef.current = null;
      setCoopPartnerUnit(null);
      pendingPartnerTurnCtxRef.current = null;
      appendLog({
        kind: 'system',
        action: `${leaverName} Left Battle`,
        detail: `${leaverName} disconnected — continuing encounter solo!`,
      });
      if (turnActorRef.current === 'partner') {
        setTurnActor('hero');
        setIsBusy(false);
      }
    } else if (coopModeRef.current === 'guest') {
      coopModeRef.current = 'solo';
      setCoopMode('solo');
      coopPartnerUnitRef.current = null;
      setCoopPartnerUnit(null);
      setGuestActionPending(false);
      setIsBusy(false);
      setTurnActor('hero');
      appendLog({
        kind: 'system',
        action: 'Host Disconnected · Solo Mode',
        detail: `Connection lost with Host — continuing the encounter solo!`,
      });
    }
  }, [coopConfig?.partnerDisconnected]);

  // Guest: apply authoritative state sync from Host
  useEffect(() => {
    if (coopMode !== 'guest' || !coopConfig?.incomingSync) return;
    const sync = coopConfig.incomingSync;
    if (sync.battleId !== coopConfig.battleId) return;
    const syncKey = `${sync.turnNumber}:${sync.turnActor}:${sync.enemyHp}:${sync.p1.hp}:${sync.p2.hp}:${sync.combatLog[0]?.id ?? 0}:${sync.combatEnded ?? 'open'}`;
    if (lastAppliedSyncKeyRef.current === syncKey) return;
    lastAppliedSyncKeyRef.current = syncKey;

    enemyHpRef.current = sync.enemyHp;
    setEnemyHp(sync.enemyHp);
    syncEnemyWard(sync.enemyWard);
    setEnemyMaxWard(sync.enemyMaxWard);
    enemyStatusListRef.current = sync.enemyStatuses;
    setEnemyStatusList(sync.enemyStatuses);
    enemyStatModsRef.current = sync.enemyStatMods;
    setEnemyStatMods(sync.enemyStatMods);
    setTurnNumber(sync.turnNumber);
    turnNumberRef.current = sync.turnNumber;
    turnActorRef.current = sync.turnActor;
    setTurnActor(sync.turnActor);
    setIsBusy(sync.turnActor !== 'partner');
    if (sync.turnActor === 'partner' || sync.combatEnded) {
      setGuestActionPending(false);
    }
    heroHpRef.current = sync.p2.hp;
    setHeroHp(sync.p2.hp);
    heroResourceRef.current = sync.p2.resource;
    setHeroResource(sync.p2.resource);
    heroWardRef.current = sync.p2.ward;
    setHeroWard(sync.p2.ward);
    heroStatusListRef.current = sync.p2.statuses;
    setHeroStatusList(sync.p2.statuses);
    heroStatModsRef.current = sync.p2.statMods;
    setHeroStatMods(sync.p2.statMods);
    heroGuardTurnsRef.current = sync.p2.guardTurns;
    setHeroGuardTurns(sync.p2.guardTurns);
    heroEvadeTurnsRef.current = sync.p2.evadeTurns;
    setHeroEvadeTurns(sync.p2.evadeTurns);

    coopPartnerUnitRef.current = sync.p1;
    setCoopPartnerUnit(sync.p1);
    setDamageDealt(sync.damageDealt);

    if (sync.combatLog.length > 0) {
      combatLogRef.current = sync.combatLog;
      setCombatLog(sync.combatLog);
    }
    for (const pp of sync.popups) {
      // On Guest: Host ('hero' in host terms) is rendered in coopPartnerUnit ('partner'),
      // and Guest ('partner' in host terms) is rendered as local 'hero'.
      const localTarget =
        pp.target === 'enemy' ? 'enemy' : pp.target === 'partner' ? 'hero' : 'partner';
      spawnPopup(localTarget, pp.text, pp.color, { kind: pp.kind });
    }
    if (sync.combatEnded === 'victory' && !victoryResolvedRef.current) {
      scheduleVictoryAfterAnimation(`${enemyTemplate.name} defeated in co-op battle!`, 420);
    } else if (sync.combatEnded === 'defeat' && !defeatResolvedRef.current) {
      triggerDefeatWithTransition('Party Defeated', 'Your party fell in co-op combat.');
    }
  }, [coopMode, coopConfig?.incomingSync]);

  // Host: execute Guest action when Guest takes their turn
  useEffect(() => {
    if (coopMode !== 'host' || !coopConfig?.incomingGuestAction || !coopPartnerUnitRef.current) return;
    if (turnActorRef.current !== 'partner') return;
    const action = coopConfig.incomingGuestAction;
    if (lastHandledGuestActionIdRef.current === action.actionId) return;
    lastHandledGuestActionIdRef.current = action.actionId;
    coopConfig.onClearGuestAction?.();

    const partnerHeroObj = coopConfig.partnerHero ?? hero;
    const res = executePartnerActionOnHost({
      partnerHero: partnerHeroObj,
      partnerSnap: coopPartnerUnitRef.current,
      action,
      enemyTemplate,
      enemyHp: enemyHpRef.current,
      enemyWard: enemyWardRef.current,
      enemyStatuses: enemyStatusListRef.current,
      activeWeather,
      turnNumber: turnNumberRef.current,
      forgeEndgame,
    });

    if (res.fled) {
      coopPartnerUnitRef.current = null;
      setCoopPartnerUnit(null);
      res.logs.forEach((l) => appendLog({ kind: l.kind, action: l.action, detail: l.detail }));
      const ctx = pendingPartnerTurnCtxRef.current;
      pendingPartnerTurnCtxRef.current = null;
      if (ctx && resolveEnemyTurnRef.current) {
        resolveEnemyTurnRef.current(
          ctx.currentHeroHp,
          enemyHpRef.current,
          enemyStatusListRef.current,
          ctx.currentHeroStatusList,
          ctx.currentGuard,
          ctx.currentEvade,
          ctx.killDelayMs,
          ctx.currentHeroStatMods,
          ctx.currentEnemyStatMods,
          ctx.currentSummons,
          ctx.extraCompanionVolley,
          { ...(ctx.turnOverrides ?? {}), fromPartnerPhase: true }
        );
      } else {
        setTurnActor('hero');
        setIsBusy(false);
      }
      return;
    }

    coopPartnerUnitRef.current = res.nextPartner;
    setCoopPartnerUnit(res.nextPartner);
    enemyHpRef.current = res.nextEnemyHp;
    setEnemyHp(res.nextEnemyHp);
    syncEnemyWard(res.nextEnemyWard);
    enemyStatusListRef.current = res.nextEnemyStatuses;
    setEnemyStatusList(res.nextEnemyStatuses);
    if (res.damageToEnemy > 0) {
      setDamageDealt((d) => d + res.damageToEnemy);
    }
    res.popups.forEach((pp) => {
      spawnPopup(pp.target, pp.text, pp.color, { kind: pp.kind });
    });
    res.logs.forEach((l) => {
      appendLog({
        kind: l.kind,
        action: l.action,
        damage: l.damage,
        damageType: l.damageType,
        heal: l.heal,
        isCrit: l.isCrit,
        detail: l.detail,
      });
    });

    const ctx = pendingPartnerTurnCtxRef.current;
    pendingPartnerTurnCtxRef.current = null;
    emitHostCoopSync({
      enemyHp: res.nextEnemyHp,
      enemyWard: res.nextEnemyWard,
      enemyStatuses: res.nextEnemyStatuses,
      p2: res.nextPartner,
      popups: res.popups,
      fx: res.fx,
      turnActor: 'enemy',
      isBusy: true,
    });

    if (res.nextEnemyHp <= 0) {
      scheduleVictoryAfterAnimation(
        `${enemyTemplate.name} felled by ${res.nextPartner.name}!`,
        720
      );
      return;
    }

    scheduleTurnStep(() => {
      if (ctx && resolveEnemyTurnRef.current) {
        resolveEnemyTurnRef.current(
          ctx.currentHeroHp,
          res.nextEnemyHp,
          res.nextEnemyStatuses,
          ctx.currentHeroStatusList,
          ctx.currentGuard,
          ctx.currentEvade,
          ctx.killDelayMs,
          ctx.currentHeroStatMods,
          ctx.currentEnemyStatMods,
          ctx.currentSummons,
          ctx.extraCompanionVolley,
          { ...(ctx.turnOverrides ?? {}), fromPartnerPhase: true }
        );
      } else {
        setTurnActor('hero');
        setIsBusy(false);
        emitHostCoopSync({ turnActor: 'hero', isBusy: false });
      }
    }, 850);
  }, [coopMode, coopConfig?.incomingGuestAction]);

  const activeBossPhase = useMemo(() => {
    if (!enemyTemplate.bossPhases) return null;
    const hpPct = (enemyHp / Math.max(1, enemyTemplate.hp)) * 100;
    const sorted = [...enemyTemplate.bossPhases].sort((a, b) => a.hpThresholdPct - b.hpThresholdPct);
    return sorted.find((p) => hpPct <= p.hpThresholdPct) ?? enemyTemplate.bossPhases[0];
  }, [enemyTemplate, enemyHp]);

  const activeRaidPhase = useMemo(() => {
    if (!raidDef) return null;
    const hpPct = (enemyHp / Math.max(1, enemyTemplate.hp)) * 100;
    const sorted = [...raidDef.phases].sort((a, b) => a.thresholdPct - b.thresholdPct);
    return sorted.find((p) => hpPct <= p.thresholdPct) ?? raidDef.phases[0];
  }, [raidDef, enemyHp, enemyTemplate.hp]);

  const isCaerBannogEncounter =
    enemyTemplate.id === 'caer_bannog_rabbit' || raidDef?.id === 'caer_bannog_rabbit';
  const enemyHpPct = (enemyHp / Math.max(1, enemyTemplate.hp)) * 100;
  const isCaerBannogBloodlust =
    isCaerBannogEncounter && enemyHp > 0 && enemyHpPct <= 25 && combatEnded !== 'victory';

  useEffect(() => {
    if (isCaerBannogBloodlust && !prevBloodlustRef.current) {
      prevBloodlustRef.current = true;
      soundFx.playBloodlustEnrage();
      triggerBloodlustQuake(true);
      triggerEnemyAnim('ritual-cast', '#EF4444', 740);
      spawnCastFx('enemy', 'synergy', 'blood', '#EF4444');
      spawnCombatFx('enemy', 'synergy', '#DC2626');
      spawnPopup('enemy', 'MYTHIC BLOODLUST!', '#FCA5A5');
      appendLog({
        kind: 'enemy',
        action: 'Mythic Bloodlust — "That\'s No Ordinary Rabbit!"',
        detail: `${enemyTemplate.name} drops to ≤25% HP! Its fur bristles crimson, its speed doubles, and Mythic Bloodlust drenches the cavern in blood-red fury!`,
      });
    } else if (!isCaerBannogBloodlust) {
      prevBloodlustRef.current = false;
    }
  }, [isCaerBannogBloodlust, enemyTemplate.name]);

  const hasNightShadowBoost =
    (hero.archetype === 'shadowmancer' || hero.archetype === 'rogue') && propTimeOfDay === 'night';
  const hasWarriorStrideBoost = hero.archetype === 'warrior' && (hero.grind?.totalSteps ?? 0) >= 1;
  const hasMageBrewBoost = hero.archetype === 'mage' && (hero.manaPotionsDrunk ?? 0) >= 13;

  const buildHeroModsWithSummonAuras = (
    mods: ActiveStatModifier[],
    summons: ActiveCompanion[],
    monkStanceOverride: MonkStanceId = monkStance,
    monkStancesOverride?: MonkStanceId[]
  ): ActiveStatModifier[] => {
    const auraMods: ActiveStatModifier[] = summons
      .filter((c): c is ActiveCompanion & { auraStat: { stat: CombatStatKey; pct: number } } => Boolean(c.auraStat))
      .map((c) => ({
        id: `summon_aura_${c.uid}`,
        label: `${c.name} Aura`,
        shortLabel: c.auraStat.stat.toUpperCase(),
        stat: c.auraStat.stat,
        direction: 'up',
        durationType: 'permanent',
        pct: c.auraStat.pct,
        turnsLeft: 999,
      }));
    if (equippedPet) {
      const petValues = computePetCombatValues(
        equippedPet,
        { ...combatHeroStats, maxHp: hero.maxHp },
        maxHeroWard,
        hero.archetype
      );
      if (petValues.auraBuff) {
        auraMods.push({
          id: `pet_aura_${equippedPet.id}`,
          label: `${equippedPetName} Aura${petValues.synergyActive ? ' (+50%)' : ''}`,
          shortLabel: petValues.auraBuff.stat.toUpperCase(),
          stat: petValues.auraBuff.stat,
          direction: 'up',
          durationType: 'temp',
          pct: petValues.auraBuff.pct,
          turnsLeft: 99,
        });
      }
    }
    if (hero.archetype === 'monk') {
      const stanceList =
        ascensionId === 'monk_eight_limb'
          ? (monkStancesOverride ?? activeMonkStancesRef.current)
          : [monkStanceOverride];
      const stancePotencyScale =
        ascensionId === 'monk_eight_limb' && stanceList.length > 1 ? 0.6 : 1.0;
      for (const sId of stanceList) {
        const stanceDef = MONK_STANCES[sId];
        if (stanceDef.atkBonusPct > 0) {
          auraMods.push({
            id: `monk_stance_atk_${sId}`,
            label: stanceDef.name,
            shortLabel: 'ATK',
            stat: 'atk',
            direction: 'up',
            durationType: 'temp',
            pct: Math.round(stanceDef.atkBonusPct * stancePotencyScale),
            turnsLeft: 99,
          });
        }
        if (stanceDef.critBonusPct > 0) {
          auraMods.push({
            id: `monk_stance_crit_${sId}`,
            label: stanceDef.name,
            shortLabel: 'CRIT',
            stat: 'crit',
            direction: 'up',
            durationType: 'temp',
            pct: Math.round(stanceDef.critBonusPct * stancePotencyScale),
            turnsLeft: 99,
          });
        }
        if (stanceDef.defBonusPct > 0) {
          auraMods.push({
            id: `monk_stance_def_${sId}`,
            label: stanceDef.name,
            shortLabel: 'DEF',
            stat: 'def',
            direction: 'up',
            durationType: 'temp',
            pct: Math.round(stanceDef.defBonusPct * stancePotencyScale),
            turnsLeft: 99,
          });
        }
      }
    }
    if (hasNightShadowBoost) {
      auraMods.push({
        id: 'secret_phantom_grace',
        label: 'Phantom Grace',
        shortLabel: 'ALL',
        stat: 'all',
        direction: 'up',
        durationType: 'permanent',
        pct: 5,
        turnsLeft: 99,
      });
    }
    if (hasWarriorStrideBoost) {
      auraMods.push({
        id: 'secret_ironbound_vigor',
        label: 'Ironbound Vigor',
        shortLabel: 'ALL',
        stat: 'all',
        direction: 'up',
        durationType: 'permanent',
        pct: 5,
        turnsLeft: 99,
      });
    }
    if (hasMageBrewBoost) {
      auraMods.push({
        id: 'secret_arcane_surplus',
        label: 'Arcane Surplus',
        shortLabel: 'ALL',
        stat: 'all',
        direction: 'up',
        durationType: 'permanent',
        pct: 5,
        turnsLeft: 99,
      });
    }
    if (auraMods.length === 0) return mods;
    return [...mods, ...auraMods];
  };

  const hasShadowComboSetup = useMemo(
    () =>
      hero.archetype === 'shadowmancer' ||
      availableSkills.some((s) => Boolean(s.comboBuilder || s.comboFinisher)),
    [hero.archetype, availableSkills]
  );

  const effectiveHeroStats = useMemo(() => {
    const baseMod = computeModifiedCombatStats(
      combatHeroStats,
      buildHeroModsWithSummonAuras(heroStatMods, activeSummons, monkStance, activeMonkStances)
    );
    let nextStats = baseMod;
    if (hero.archetype === 'warrior' && regionalMythicBonuses.warriorArmorToAtkPct > 0) {
      const defAtkBonus = Math.round(nextStats.def * (regionalMythicBonuses.warriorArmorToAtkPct / 100));
      nextStats = { ...nextStats, atk: nextStats.atk + defAtkBonus };
    }
    if (ascensionId === 'warrior_berserker') {
      const missingRatio = Math.max(0, Math.min(1, (hero.maxHp - heroHp) / Math.max(1, hero.maxHp)));
      if (missingRatio > 0) {
        nextStats = { ...nextStats, spd: Math.round(nextStats.spd * (1 + 0.45 * missingRatio)) };
      }
    }
    return nextStats;
  }, [
    combatHeroStats,
    ascensionId,
    heroHp,
    heroStatMods,
    activeSummons,
    equippedPet,
    equippedPetName,
    hero.archetype,
    hero.maxHp,
    maxHeroWard,
    monkStance,
    activeMonkStances,
    hasNightShadowBoost,
    hasWarriorStrideBoost,
    hasMageBrewBoost,
    regionalMythicBonuses.warriorArmorToAtkPct,
  ]);

  const activeImmortalPhase = useMemo(
    () =>
      immortalDef
        ? resolveImmortalSealPhase(damageDealt, immortalDef.sealDamageThreshold)
        : null,
    [immortalDef, damageDealt]
  );

  const activeBossEnrageStacks = raidState
    ? raidState.enrageStacks
    : immortalDef
      ? immortalEnrageStacks
      : 0;
  const activeBossDebuffResistPct = isBossWithRaidMechanics
    ? computeRaidEnrageDebuffResistPct(activeBossEnrageStacks, isMythicRaid)
    : 0;

  const activeDamagePushEscalation = useMemo(
    () =>
      isInfiniteHpBoss
        ? computeDamagePushEscalation(
            turnNumber,
            Math.max(damageDealt, raidState?.totalDamageDealt ?? 0)
          )
        : null,
    [isInfiniteHpBoss, turnNumber, damageDealt, raidState?.totalDamageDealt]
  );

  const effectiveEnemyStats = useMemo(() => {
    const raidEnrageMult = activeBossEnrageStacks > 0 ? computeEnrageMultiplier(activeBossEnrageStacks) : 1;
    const raidMissingHpMult = isRaidEncounter
      ? computeRaidMissingHpDamageMultiplier(enemyHp, enemyTemplate.hp, enemyTemplate.tier, isInfiniteHpBoss)
      : 1;
    const raidPhaseMult = activeRaidPhase?.atkMult ?? activeImmortalPhase?.atkMult ?? 1;
    const damagePushEscMult = activeDamagePushEscalation?.totalMultiplier ?? 1;
    const raidSpdBonus =
      (activeRaidPhase?.spdBonus ?? activeImmortalPhase?.spdBonus ?? 0) +
      (activeBossEnrageStacks > 0 ? computeEnrageSpdBonus(activeBossEnrageStacks) : 0);
    return computeModifiedCombatStats(
      {
        atk: Math.round(
          enemyTemplate.atk * raidPhaseMult * raidEnrageMult * raidMissingHpMult * damagePushEscMult
        ),
        mag: Math.round(
          enemyTemplate.mag * raidPhaseMult * raidEnrageMult * raidMissingHpMult * damagePushEscMult
        ),
        def: enemyTemplate.def,
        spd: enemyTemplate.spd + (activeBossPhase?.spdBoost ?? 0) + raidSpdBonus,
        crit: isMythicRaid ? 20 : isRaidEncounter || Boolean(immortalDef) ? 12 : 8,
      },
      enemyStatMods
    );
  }, [
    enemyTemplate,
    enemyHp,
    activeBossPhase,
    activeRaidPhase,
    activeImmortalPhase,
    activeBossEnrageStacks,
    activeDamagePushEscalation,
    enemyStatMods,
    isInfiniteHpBoss,
    isRaidEncounter,
    isMythicRaid,
    immortalDef,
  ]);

  type CombatModifierDisplayBadge = {
    id: string;
    polarity: 'buff' | 'debuff';
    isPermanent: boolean;
    symbolText: string;
    badgeText: string;
    tooltip: string;
    statusIcon?: UnifiedStatusSymbolId;
  };

  const heroBuffDebuffView = useMemo(() => {
    const buffs: CombatModifierDisplayBadge[] = [];
    const debuffs: CombatModifierDisplayBadge[] = [];
    const statShort: Record<CombatStatKey | 'all', string> = {
      atk: 'ATK',
      mag: 'MAG',
      def: 'DEF',
      spd: 'SPD',
      crit: 'CRIT',
      all: 'ALL',
    };
    const statSym: Record<CombatStatKey | 'all', string> = {
      atk: 'ATK',
      mag: 'MAG',
      def: 'DEF',
      spd: 'SPD',
      crit: 'CRT',
      all: 'ALL',
    };

    for (const mod of heroStatMods) {
      const isPerm = mod.durationType === 'permanent';
      const dur = isPerm ? '∞' : `${mod.turnsLeft}T`;
      const sign = mod.direction === 'up' ? '+' : '-';
      const entry: CombatModifierDisplayBadge = {
        id: `mod_${mod.id}`,
        polarity: mod.direction === 'up' ? 'buff' : 'debuff',
        isPermanent: isPerm,
        symbolText: statSym[mod.stat],
        badgeText: `${statShort[mod.stat]} ${sign}${mod.pct}% · ${dur}`,
        tooltip: `${mod.label}: ${statShort[mod.stat]} ${sign}${mod.pct}% (${isPerm ? 'Permanent this battle' : `${mod.turnsLeft} turn(s) left`})`,
      };
      if (entry.polarity === 'buff') buffs.push(entry);
      else debuffs.push(entry);
    }

    if (equippedPet) {
      const petValues = computePetCombatValues(
        equippedPet,
        { ...combatHeroStats, maxHp: hero.maxHp },
        maxHeroWard,
        hero.archetype
      );
      if (petValues.auraBuff) {
        const sLabel = statShort[petValues.auraBuff.stat];
        buffs.push({
          id: `pet_aura_${equippedPet.id}`,
          polarity: 'buff',
          isPermanent: true,
          symbolText: 'PET',
          badgeText: `PET ${sLabel} +${petValues.auraBuff.pct}% · ∞`,
          tooltip: `${equippedPetName} Aura: +${petValues.auraBuff.pct}% ${sLabel}${petValues.synergyActive ? ' (+50% Shadowmancer Ghost synergy)' : ''}`,
        });
      }
    }

    for (const summon of activeSummons) {
      if (!summon.auraStat) continue;
      const sLabel = statShort[summon.auraStat.stat];
      buffs.push({
        id: `summon_aura_${summon.uid}`,
        polarity: 'buff',
        isPermanent: true,
        symbolText: 'SUM',
        badgeText: `${summon.name.split(' ')[0].toUpperCase()} ${sLabel} +${summon.auraStat.pct}% · ∞`,
        tooltip: `${summon.name} Aura: +${summon.auraStat.pct}% ${sLabel} while alive`,
        statusIcon: 'summon_companion',
      });
    }

    if (hero.archetype === 'monk') {
      const shownStances = ascensionId === 'monk_eight_limb' ? activeMonkStances : [monkStance];
      for (const sId of shownStances) {
        const stanceDef = MONK_STANCES[sId];
        if (stanceDef.atkBonusPct > 0) {
          buffs.push({
            id: `monk_stance_atk_${sId}`,
            polarity: 'buff',
            isPermanent: true,
            symbolText: 'TGR',
            badgeText: `TIGER ATK +${stanceDef.atkBonusPct}% · ∞`,
            tooltip: `${stanceDef.name}: +${stanceDef.atkBonusPct}% Attack Power`,
          });
        }
        if (stanceDef.critBonusPct > 0) {
          buffs.push({
            id: `monk_stance_crit_${sId}`,
            polarity: 'buff',
            isPermanent: true,
            symbolText: 'CRN',
            badgeText: `CRANE CRIT +${stanceDef.critBonusPct}% · ∞`,
            tooltip: `${stanceDef.name}: +${stanceDef.critBonusPct}% Critical Chance`,
          });
        }
        if (stanceDef.defBonusPct > 0) {
          buffs.push({
            id: `monk_stance_def_${sId}`,
            polarity: 'buff',
            isPermanent: true,
            symbolText: 'TRT',
            badgeText: `TURTLE DEF +${stanceDef.defBonusPct}% · ∞`,
            tooltip: `${stanceDef.name}: +${stanceDef.defBonusPct}% Defense`,
          });
        }
      }
      if (unbrokenFlowPrimed) {
        buffs.push({
          id: 'monk_unbroken_flow',
          polarity: 'buff',
          isPermanent: false,
          symbolText: 'FLW',
          badgeText: 'FLOW +50% DMG · READY',
          tooltip: 'Unbroken Flow (3/3): Next attack gains +50% damage and refunds 20 Mana.',
        });
      }
      if (eightLimbHyperPrimed) {
        const hyperPct = 35 + (ascensionMasteryBonuses.mechanicPctByOrder[2] ?? 0);
        buffs.push({
          id: 'monk_eight_limb_hyper',
          polarity: 'buff',
          isPermanent: false,
          symbolText: 'HYP',
          badgeText: `HYPER-BURST +${hyperPct}% · READY`,
          tooltip: `Eight-Limb Hyper-Burst: Next attack deals +${hyperPct}% bonus damage and leaves you Exposed (+20% DMG taken) for 1T.`,
        });
      }
    }

    if (ascensionDef) {
      const isCrimsonAsc = ascensionDef.id === 'blood_mage_crimson_lord';
      buffs.push({
        id: `ascension_passive_${ascensionDef.id}`,
        polarity: 'buff',
        isPermanent: true,
        symbolText: 'ASC',
        badgeText: isCrimsonAsc
          ? `CRIMSON LORD · ${crimsonLordWardMitigationPct}% MIT`
          : `${ascensionDef.name.toUpperCase()} · ∞`,
        tooltip: isCrimsonAsc
          ? `Blood-Ward (${maxHeroWard.toLocaleString()} baseline: 55% Max HP + Ward scaling) mitigates ${crimsonLordWardMitigationPct}% of attacks into Bleed (within 65% passive DR cap), absorbs Bleed DoTs, and detonates at 100% Charge (1T Self-Stun + Exposed).`
          : `${ascensionDef.tagline}`,
      });
    }
    if (isCrimsonLord) {
      const overExt = Math.max(0, heroWard - maxHeroWard);
      const rampEst = Math.min(2.5, 1 + Math.max(0, crimsonBleedTickTurns - 1) * 0.35);
      buffs.push({
        id: 'crimson_blood_ward_charge',
        polarity: 'buff',
        isPermanent: true,
        symbolText: `${crimsonWardCharge}%`,
        badgeText: `BLOOD-WARD ${crimsonWardCharge}% · ${crimsonBleedTickTurns}T BLEED${overExt > 0 ? ` · +${overExt.toLocaleString()} OVER-EXT` : ''}`,
        tooltip: `Blood-Ward Charge ${crimsonWardCharge}% (0–100%). Bleed ticks recorded: ${crimsonBleedTickTurns} turn(s) (${rampEst.toFixed(2)}× ramp). At 100%, auto-detonates, resets Blood-Ward & Charge to 0, and inflicts 1T Self-Stun + Exposed (+20% DMG taken).`,
        statusIcon: 'shielded',
      });
    }
    if (statusImmuneTurns > 0) {
      buffs.push({
        id: 'reaver_status_immune',
        polarity: 'buff',
        isPermanent: false,
        symbolText: 'IMM',
        badgeText: `STATUS IMMUNE · ${statusImmuneTurns}T`,
        tooltip: `Reaver Execution: Completely immune to incoming status afflictions for ${statusImmuneTurns} turn(s).`,
        statusIcon: 'shielded',
      });
    }
    if (ascensionId === 'rogue_nightblade' && shadowDecoys > 0) {
      buffs.push({
        id: 'nightblade_decoys',
        polarity: 'buff',
        isPermanent: true,
        symbolText: `DCY×${shadowDecoys}`,
        badgeText: `SHADOW DECOYS ${shadowDecoys}/3`,
        tooltip: `${shadowDecoys} Shadow Decoy(s) mirror attacks (+28% each) and shatter on hit (-22% DMG, or -10% vs Tank-Busters + Bleed & Venom).`,
        statusIcon: 'shadow_evade',
      });
    }

    if (heroGuardTurns > 0) {
      const wardPctDisplay = Math.round(Math.min(0.85, 0.45 * lineageProf.wardPotencyMultiplier) * 100);
      buffs.push({
        id: 'hero_guard_turns',
        polarity: 'buff',
        isPermanent: false,
        symbolText: 'GRD',
        badgeText: `GUARD -${wardPctDisplay}% DMG · ${heroGuardTurns}T`,
        tooltip: `Guard Stance: Incoming damage reduced by ${wardPctDisplay}% for ${heroGuardTurns} turn(s).`,
        statusIcon: 'guard_stance',
      });
    }
    if (wardSpellTurns > 0 && wardSpellAbsorbPct > 0) {
      const isChanneling = channeledWardRemaining > 0 && channeledWardTotal > 0;
      const chStep = isChanneling ? channeledWardTotal - channeledWardRemaining + 1 : 0;
      buffs.push({
        id: 'ward_spell_barrier',
        polarity: 'buff',
        isPermanent: false,
        symbolText: 'WRD',
        badgeText: isChanneling
          ? `CHANNEL WARD -${wardSpellAbsorbPct}% (${chStep}/${channeledWardTotal})`
          : `WARD -${wardSpellAbsorbPct}% DMG · ${wardSpellTurns}T`,
        tooltip: isChanneling
          ? `Channeled Ward Spell: Absorbs ${wardSpellAbsorbPct}% of all incoming damage (Turn ${chStep} of ${channeledWardTotal}).`
          : `Ward Spell Barrier: Absorbs ${wardSpellAbsorbPct}% of incoming damage for ${wardSpellTurns} turn(s).`,
        statusIcon: 'shielded',
      });
    }
    if (heroEvadeTurns > 0) {
      buffs.push({
        id: 'hero_shadow_evade',
        polarity: 'buff',
        isPermanent: false,
        symbolText: 'EVD',
        badgeText: `EVADE DODGE · ${heroEvadeTurns}T`,
        tooltip: `Shadow Veil: Dodges incoming attacks for ${heroEvadeTurns} turn(s).`,
        statusIcon: 'shadow_evade',
      });
    }
    if (windDodgeTurns > 0) {
      buffs.push({
        id: 'hero_wind_dodge',
        polarity: 'buff',
        isPermanent: false,
        symbolText: 'WND',
        badgeText: `WIND VEIL · ${windDodgeTurns}T`,
        tooltip: `Zephyr Dodge: Evades incoming attacks for ${windDodgeTurns} turn(s).`,
        statusIcon: 'shadow_evade',
      });
    }
    if (heroTurnImmunity) {
      buffs.push({
        id: 'hero_turn_immunity',
        polarity: 'buff',
        isPermanent: false,
        symbolText: 'IMM',
        badgeText: 'IMMUNE · 1 HIT',
        tooltip: 'Turn Immunity: Completely negates the next incoming enemy hit.',
        statusIcon: 'shielded',
      });
    }

    if (hasNightShadowBoost) {
      buffs.push({
        id: 'secret_phantom_grace',
        polarity: 'buff',
        isPermanent: true,
        symbolText: 'ALL',
        badgeText: 'PHANTOM GRACE ALL +5% · ∞',
        tooltip: 'Phantom Grace: +5% ATK, MAG, DEF, SPD and +3% CRIT.',
      });
    }
    if (hasWarriorStrideBoost) {
      buffs.push({
        id: 'secret_ironbound_vigor',
        polarity: 'buff',
        isPermanent: true,
        symbolText: 'ALL',
        badgeText: 'IRONBOUND VIGOR ALL +5% · ∞',
        tooltip: 'Ironbound Vigor: +5% ATK, MAG, DEF, SPD and +3% CRIT.',
      });
    }
    if (hasMageBrewBoost) {
      buffs.push({
        id: 'secret_arcane_surplus',
        polarity: 'buff',
        isPermanent: true,
        symbolText: 'ALL',
        badgeText: 'ARCANE SURPLUS ALL +5% · ∞',
        tooltip: 'Arcane Surplus: +5% ATK, MAG, DEF, SPD and +3% CRIT.',
      });
    }

    for (const dbuff of hero.temporaryDuelistBuffs ?? []) {
      if (dbuff.remainingSec <= 0) continue;
      if (!['atk', 'mag', 'def', 'spd', 'crit'].includes(dbuff.stat)) continue;
      const sLabel = dbuff.stat.toUpperCase();
      buffs.push({
        id: `duelist_${dbuff.id}`,
        polarity: 'buff',
        isPermanent: true,
        symbolText: 'DUEL',
        badgeText: `DUEL ${sLabel} +${dbuff.pct}%`,
        tooltip: `${dbuff.title}: +${dbuff.pct}% ${sLabel} (${Math.ceil(dbuff.remainingSec)}s remaining)`,
      });
    }

    if (crimsonSelfStunActive) {
      debuffs.push({
        id: 'crimson_blood_ward_self_stun',
        polarity: 'debuff',
        isPermanent: false,
        symbolText: 'STN',
        badgeText: 'CRIMSON SELF-STUN · 1T',
        tooltip: 'Blood-Ward Detonation Recoil: Stunned for 1 turn (ignores stun immunity).',
        statusIcon: 'stunned',
      });
    }

    if (heroEchoSilencedTurns > 0) {
      debuffs.push({
        id: 'hero_echo_silenced',
        polarity: 'debuff',
        isPermanent: false,
        symbolText: 'SIL',
        badgeText: `ECHO SILENCE · ${heroEchoSilencedTurns}T`,
        tooltip: `Echo Silenced: Ancestral Echo Surge sealed for ${heroEchoSilencedTurns} turn(s).`,
      });
    }
    if (heroArmorFractureStacks > 0) {
      const defLoss = heroArmorFractureStacks * BOSS_ARMOR_FRACTURE_DEF_LOSS_PCT;
      const capLoss = heroArmorFractureStacks * 5;
      debuffs.push({
        id: 'hero_armor_fracture',
        polarity: 'debuff',
        isPermanent: true,
        symbolText: `FRC×${heroArmorFractureStacks}`,
        badgeText: `ARMOR FRACTURE ×${heroArmorFractureStacks} (-${defLoss}% DEF)`,
        tooltip: `Armor Fracture (${heroArmorFractureStacks}/${BOSS_ARMOR_FRACTURE_MAX_STACKS}): Reduces DEF by ${defLoss}% and lowers Passive DR cap by ${capLoss}%. Cleanse skills remove stacks.`,
      });
    }
    if (heroDoomHexTurns > 0) {
      debuffs.push({
        id: 'hero_doom_hex',
        polarity: 'debuff',
        isPermanent: false,
        symbolText: `DOOM ${heroDoomHexTurns}T`,
        badgeText: `DOOM HEX · ${heroDoomHexTurns}T (CLEANSE / GUARD!)`,
        tooltip: `Doom Hex (${heroDoomHexTurns}T left): Detonates at 0 for 32% Max HP True Curse DMG + Exposed! Cleanse it or hold Active Guard / Ward Spell to reduce detonation to 12% Max HP.`,
      });
    }
    if (heroExposedTurns > 0) {
      debuffs.push({
        id: 'hero_exposed_vuln',
        polarity: 'debuff',
        isPermanent: false,
        symbolText: `EXP ${heroExposedTurns}T`,
        badgeText: `EXPOSED +20% DMG TAKEN · ${heroExposedTurns}T`,
        tooltip: `Exposed (${heroExposedTurns}T): Post-burst recovery or Arcane Overheat leaves you vulnerable (+20% incoming damage). Cleanse or raise Active Guard / Ward.`,
      });
    }
    if (ascensionId === 'monk_eight_limb' && eightLimbMeditateCooldown > 0) {
      debuffs.push({
        id: 'eight_limb_med_cd',
        polarity: 'debuff',
        isPermanent: false,
        symbolText: `HYP CD ${eightLimbMeditateCooldown}T`,
        badgeText: `HYPER-BURST CD · ${eightLimbMeditateCooldown}T`,
        tooltip: `Eight-Limb Hyper-Burst is on cooldown for ${eightLimbMeditateCooldown} more turn(s).`,
      });
    }

    if (hero.archetype === 'sword_dancer') {
      if (spiritBlades > 0) {
        const mitPerBlade = 4 + (bladeOrbitTurns > 0 ? 4 : 0);
        const cappedBladeMit = Math.min(36, spiritBlades * mitPerBlade);
        buffs.push({
          id: 'sd_spirit_blades',
          polarity: 'buff',
          isPermanent: true,
          symbolText: `BLD×${spiritBlades}`,
          badgeText: `BLADES ${spiritBlades}/${maxSpiritBlades} (-${cappedBladeMit}% DMG)`,
          tooltip: `Soul-Forged Edge: ${spiritBlades} orbiting Spirit Blade(s) granting +${cappedBladeMit}% passive mitigation (counts toward 65% passive DR cap) and +15% INT follow-up slashes.`,
        });
      }
      if (astralReignTurns > 0) {
        buffs.push({
          id: 'sd_astral_reign',
          polarity: 'buff',
          isPermanent: false,
          symbolText: `REIGN ${astralReignTurns}T`,
          badgeText: `ASTRAL REIGN · ${astralReignTurns}T`,
          tooltip: `Astral Reign: Spirit Blade follow-ups deal double damage and inflict Armor Break (${astralReignTurns}T).`,
        });
      }
      if (starEdgeTurns > 0 || soulAwakeningTurns > 0) {
        const edgeBonus = (starEdgeTurns > 0 ? 25 : 0) + (soulAwakeningTurns > 0 ? 35 : 0);
        buffs.push({
          id: 'sd_shehai_edge',
          polarity: 'buff',
          isPermanent: false,
          symbolText: `EDGE +${edgeBonus}%`,
          badgeText: `SHEHAI +${edgeBonus}% DMG`,
          tooltip: `Sword/Shehai Weapon Empowerment: +${edgeBonus}% Sword & Pure Shehai damage.`,
        });
      }
      if (bladeShieldActive) {
        buffs.push({
          id: 'sd_blade_shield',
          polarity: 'buff',
          isPermanent: false,
          symbolText: 'SHLD -50%',
          badgeText: 'BLADE SHIELD -50%',
          tooltip: 'Blade Shield: Spirit Blades intercept the next incoming attack for -50% damage.',
        });
      }
      if (sdEvasionTurns > 0 && sdEvasionPct > 0) {
        buffs.push({
          id: 'sd_evasion_stance',
          polarity: 'buff',
          isPermanent: false,
          symbolText: `EVA +${sdEvasionPct}%`,
          badgeText: `EVASION +${sdEvasionPct}% · ${sdEvasionTurns}T`,
          tooltip: `Sword-Dancer Footwork: +${sdEvasionPct}% Dodge chance (${sdEvasionTurns}T).`,
          statusIcon: 'shadow_evade',
        });
      }
      if (guaranteedCritNext) {
        buffs.push({
          id: 'sd_true_focus_crit',
          polarity: 'buff',
          isPermanent: false,
          symbolText: 'CRIT 100%',
          badgeText: 'TRUE FOCUS · CRIT READY',
          tooltip: 'True Focus: Your next Sword-Dancer strike is guaranteed to critically hit.',
        });
      }
    }

    const netStats = (['atk', 'mag', 'def', 'spd', 'crit'] as CombatStatKey[])
      .map((k) => ({ key: k, label: statShort[k], val: effectiveHeroStats.deltasPct[k] }))
      .filter((item) => item.val !== 0);

    return { buffs, debuffs, netStats };
  }, [
    heroStatMods,
    equippedPet,
    equippedPetName,
    combatHeroStats,
    ascensionId,
    ascensionDef,
    ascensionMasteryBonuses.mechanicPctByOrder,
    statusImmuneTurns,
    shadowDecoys,
    eightLimbHyperPrimed,
    hero.maxHp,
    hero.archetype,
    hero.temporaryDuelistBuffs,
    maxHeroWard,
    maxSpiritBlades,
    activeSummons,
    monkStance,
    activeMonkStances,
    unbrokenFlowPrimed,
    spiritBlades,
    bladeOrbitTurns,
    astralReignTurns,
    starEdgeTurns,
    soulAwakeningTurns,
    bladeShieldActive,
    sdEvasionTurns,
    sdEvasionPct,
    guaranteedCritNext,
    heroGuardTurns,
    lineageProf.wardPotencyMultiplier,
    heroEvadeTurns,
    windDodgeTurns,
    heroTurnImmunity,
    heroEchoSilencedTurns,
    effectiveHeroStats.deltasPct,
    hasNightShadowBoost,
    hasWarriorStrideBoost,
    hasMageBrewBoost,
    isCrimsonLord,
    crimsonLordWardMitigationPct,
    crimsonWardCharge,
    crimsonBleedTickTurns,
    crimsonSelfStunActive,
    heroWard,
    heroArmorFractureStacks,
    heroDoomHexTurns,
    heroExposedTurns,
    eightLimbMeditateCooldown,
  ]);

  const enemyBuffDebuffView = useMemo(() => {
    const buffs: CombatModifierDisplayBadge[] = [];
    const debuffs: CombatModifierDisplayBadge[] = [];
    const statShort: Record<CombatStatKey | 'all', string> = {
      atk: 'ATK',
      mag: 'MAG',
      def: 'DEF',
      spd: 'SPD',
      crit: 'CRIT',
      all: 'ALL',
    };
    const statSym: Record<CombatStatKey | 'all', string> = {
      atk: 'ATK',
      mag: 'MAG',
      def: 'DEF',
      spd: 'SPD',
      crit: 'CRT',
      all: 'ALL',
    };

    for (const mod of enemyStatMods) {
      const isPerm = mod.durationType === 'permanent';
      const dur = isPerm ? '∞' : `${mod.turnsLeft}T`;
      const sign = mod.direction === 'up' ? '+' : '-';
      const entry: CombatModifierDisplayBadge = {
        id: `enemy_mod_${mod.id}`,
        polarity: mod.direction === 'up' ? 'buff' : 'debuff',
        isPermanent: isPerm,
        symbolText: statSym[mod.stat],
        badgeText: `${statShort[mod.stat]} ${sign}${mod.pct}% · ${dur}`,
        tooltip: `${mod.label}: ${statShort[mod.stat]} ${sign}${mod.pct}% (${isPerm ? 'Permanent this battle' : `${mod.turnsLeft} turn(s) left`})`,
      };
      if (entry.polarity === 'buff') buffs.push(entry);
      else debuffs.push(entry);
    }

    if (isCaerBannogBloodlust) {
      buffs.push({
        id: 'enemy_bloodlust',
        polarity: 'buff',
        isPermanent: true,
        symbolText: 'BLD',
        badgeText: 'BLOODLUST SPD ×2 · ∞',
        tooltip: 'Mythic Bloodlust: Speed doubled and feral fury unlocked below 25% HP.',
      });
    }
    if (isRaidEncounter && !isInfiniteHpBoss) {
      const missingMult = computeRaidMissingHpDamageMultiplier(
        enemyHp,
        enemyTemplate.hp,
        enemyTemplate.tier,
        isInfiniteHpBoss
      );
      if (missingMult > 1.02) {
        const bonusPct = Math.round((missingMult - 1) * 100);
        buffs.push({
          id: 'enemy_raid_desperation',
          polarity: 'buff',
          isPermanent: true,
          symbolText: 'DSP',
          badgeText: `BLOODIED +${bonusPct}% DMG`,
          tooltip: `Raid Boss Fury: As Health drops, offensive power escalates dynamically (+${bonusPct}% ATK/MAG).`,
        });
      }
    }
    if (bossTelegraphState) {
      const ultSev = getBossUltimateSeverityMeta(bossTelegraphState.ultimateMaxHpPct);
      buffs.push({
        id: 'enemy_telegraph_charge',
        polarity: 'buff',
        isPermanent: false,
        symbolText: `ULT ${bossTelegraphState.ultimateMaxHpPct}%`,
        badgeText: `⚠ CHARGING ULTIMATE — ${bossTelegraphState.ultimateMaxHpPct}% MAX HP`,
        tooltip: `${bossTelegraphState.warningText} [${ultSev.severityLabel} Tier · Active Guard, Ward Spells, active Ward Barrier, Boss Debuffs, or Stagger/Stun counter this Ultimate.]`,
      });
    }
    if (activeBossEnrageStacks > 0) {
      const enrageBonusPct = Math.round((computeEnrageMultiplier(activeBossEnrageStacks) - 1) * 100);
      const enrageSpd = computeEnrageSpdBonus(activeBossEnrageStacks);
      const enrageDebuffRes = computeRaidEnrageDebuffResistPct(activeBossEnrageStacks, isMythicRaid);
      const enragePct = raidState && !isInfiniteHpBoss ? computeRaidEnragePct(activeBossEnrageStacks) : null;
      buffs.push({
        id: 'enemy_raid_enrage',
        polarity: 'buff',
        isPermanent: true,
        symbolText: 'ENR',
        badgeText:
          enragePct !== null
            ? `ENRAGE ${enragePct}%${enragePct >= 100 ? ' · ONE-SHOT' : ` (+${enrageBonusPct}% DMG · +${enrageDebuffRes}% RES)`}`
            : `ENRAGE ×${activeBossEnrageStacks} (+${enrageBonusPct}% DMG · +${enrageDebuffRes}% RES)`,
        tooltip: `${
          isInfiniteHpBoss && isRaidEncounter
            ? `Infernal Enrage (every 5 turns & damage): +${enrageBonusPct}% ATK/MAG, +${enrageSpd} SPD, +${enrageDebuffRes}% Debuff Resistance, and Hellfire Pierce.`
            : enragePct !== null && enragePct >= 100
              ? `100% ENRAGED: Any landed hit is a guaranteed lethal ONE-SHOT unless negated by a Last Stand perk. Debuff Resistance: +${enrageDebuffRes}%.`
              : `Escalating Boss Enrage (every ${RAID_ENRAGE_INTERVAL_TURNS} turns): +${enrageBonusPct}% Attack/Magic, +${enrageSpd} Speed, and +${enrageDebuffRes}% Debuff Resistance.`
        }`,
      });
    }
    if (bossUnstoppableTurns > 0) {
      buffs.push({
        id: 'enemy_boss_unstoppable',
        polarity: 'buff',
        isPermanent: false,
        symbolText: `UNST ${bossUnstoppableTurns}T`,
        badgeText: `UNSTOPPABLE (${bossUnstoppableTurns}T)`,
        tooltip: `Stun Diminishing Returns: Boss cannot be Stunned or Queue-Skipped for ${bossUnstoppableTurns} turn(s). Resets to full stagger vulnerability once expired.`,
      });
    } else if (isBossWithRaidMechanics && bossStunDRStacks > 0) {
      buffs.push({
        id: 'enemy_boss_stun_dr',
        polarity: 'buff',
        isPermanent: true,
        symbolText: 'DR50',
        badgeText: 'STUN DR · 50%',
        tooltip:
          'Stun Diminishing Returns: Next Stun has 50% resistance; landing it grants Unstoppable (3T) to prevent permanent stun-locking.',
      });
    }
    if (activeRaidPhase && activeRaidPhase.atkMult > 1) {
      const pct = Math.round((activeRaidPhase.atkMult - 1) * 100);
      buffs.push({
        id: 'enemy_raid_phase',
        polarity: 'buff',
        isPermanent: true,
        symbolText: 'PHS',
        badgeText: `PHASE ATK +${pct}%`,
        tooltip: `${activeRaidPhase.title}: Enemy Attack & Magic boosted by +${pct}%.`,
      });
    } else if (activeImmortalPhase && activeImmortalPhase.atkMult > 1) {
      const pct = Math.round((activeImmortalPhase.atkMult - 1) * 100);
      buffs.push({
        id: 'enemy_immortal_phase',
        polarity: 'buff',
        isPermanent: true,
        symbolText: `P${activeImmortalPhase.phase}`,
        badgeText: `${activeImmortalPhase.title} (+${pct}% ATK)`,
        tooltip: `${activeImmortalPhase.title}: Seal Stability ${activeImmortalPhase.remainingStabilityPct}%. Immortal Attack & Magic +${pct}%, Speed +${activeImmortalPhase.spdBonus}.`,
      });
    }
    if (activeBossPhase && activeBossPhase.spdBoost > 0) {
      buffs.push({
        id: 'enemy_boss_phase_spd',
        polarity: 'buff',
        isPermanent: true,
        symbolText: 'SPD',
        badgeText: `PHASE SPD +${activeBossPhase.spdBoost}`,
        tooltip: `${activeBossPhase.title}: Enemy Speed boosted by +${activeBossPhase.spdBoost}.`,
      });
    }

    if (bossReactiveStance) {
      buffs.push({
        id: 'enemy_reactive_stance',
        polarity: 'buff',
        isPermanent: false,
        symbolText: bossReactiveStance.kind === 'aegis_bulwark' ? 'AEGIS' : 'SURGE',
        badgeText:
          bossReactiveStance.kind === 'aegis_bulwark'
            ? `AEGIS -45% DMG (${bossReactiveStance.turnsLeft}T)`
            : `POWER SURGE +35% ATK (${bossReactiveStance.turnsLeft}T)`,
        tooltip: `${bossReactiveStance.label} (${bossReactiveStance.turnsLeft}T). Counter immediately with Dispel, Armor Break, Curse, or Stagger to shatter this stance!`,
      });
    }
    if (activeBossSuppressionPct > 0) {
      buffs.push({
        id: 'enemy_suppression_aura',
        polarity: 'buff',
        isPermanent: true,
        symbolText: `SUP -${activeBossSuppressionPct}%`,
        badgeText: `SUPPRESSION -${activeBossSuppressionPct}% HEAL/WARD`,
        tooltip: `Escalating Boss Suppression Aura (-8% every 3 turns, max -72%): Reduces all player healing, lifesteal, and Ward regeneration by ${activeBossSuppressionPct}%.`,
      });
    }

    if (enemyDefShred) {
      debuffs.push({
        id: 'enemy_def_shred',
        polarity: 'debuff',
        isPermanent: true,
        symbolText: 'SHD',
        badgeText: 'ARMOR SHRED · ∞',
        tooltip: 'Armor Broken / Shredded: Enemy physical armor defense is weakened for the rest of combat.',
      });
    }
    if (enemyTimelineSkipTurns > 0) {
      debuffs.push({
        id: 'enemy_timeline_skip',
        polarity: 'debuff',
        isPermanent: false,
        symbolText: 'DLY',
        badgeText: `DELAYED SKIP ${enemyTimelineSkipTurns}T`,
        tooltip: `Timeline Delay: Enemy skips its next ${enemyTimelineSkipTurns} turn(s).`,
      });
    }

    const netStats = (['atk', 'mag', 'def', 'spd', 'crit'] as CombatStatKey[])
      .map((k) => ({ key: k, label: statShort[k], val: effectiveEnemyStats.deltasPct[k] }))
      .filter((item) => item.val !== 0);

    return { buffs, debuffs, netStats };
  }, [
    enemyStatMods,
    isCaerBannogBloodlust,
    raidState,
    activeRaidPhase,
    activeImmortalPhase,
    activeBossPhase,
    activeBossEnrageStacks,
    bossTelegraphState,
    bossReactiveStance,
    activeBossSuppressionPct,
    bossUnstoppableTurns,
    bossStunDRStacks,
    isBossWithRaidMechanics,
    isInfiniteHpBoss,
    isRaidEncounter,
    isMythicRaid,
    enemyDefShred,
    enemyTimelineSkipTurns,
    effectiveEnemyStats.deltasPct,
  ]);

  const triggerEnemySummonIntercept = (
    uid: string,
    kind: 'block' | 'absorb',
    color: string,
    tag: string
  ) => {
    setEnemySummonIntercepts((prev) => ({ ...prev, [uid]: { kind, color, tag } }));
    if (enemySummonInterceptTimersRef.current[uid]) {
      window.clearTimeout(enemySummonInterceptTimersRef.current[uid]);
    }
    enemySummonInterceptTimersRef.current[uid] = window.setTimeout(() => {
      setEnemySummonIntercepts((prev) => {
        if (!prev[uid]) return prev;
        const copy = { ...prev };
        delete copy[uid];
        return copy;
      });
    }, 620);
  };

  const applyIncomingDamageToEnemy = (
    rawDamage: number,
    fallbackCurrentHp: number,
    bypassWard = false,
    opts?: { allowEnemySummonIntercept?: boolean; extraWardPiercePct?: number }
  ): {
    nextEnemyHp: number;
    actualBossDmg: number;
    minionDmg: number;
    gateDmg: number;
    wardAbsorbed: number;
    phaseTriggered: RaidPhaseSpec | null;
  } => {
    let dmg = Math.max(0, Math.round(rawDamage));
    if (trainingConfig && dmg > 0) {
      const resMult = trainingArmor ? 1 - trainingArmor.resPct / 100 : 1;
      const weakMult = trainingConfig.weaknessActive ? 1.35 : 1;
      dmg = Math.max(1, Math.round(dmg * resMult * weakMult));
    }
    if (!bypassWard && bossReactiveStanceRef.current?.kind === 'aegis_bulwark' && dmg > 0) {
      dmg = Math.max(1, Math.round(dmg * 0.55));
    }
    if (isTrainingEncounter && dmg > trainingPeakHitRef.current) {
      trainingPeakHitRef.current = dmg;
      setTrainingPeakHit(dmg);
    }
    let postWardDmg = dmg;
    let wardAbsorbed = 0;

    if (
      opts?.allowEnemySummonIntercept !== false &&
      postWardDmg > 4 &&
      activeEnemySummonsRef.current.length > 0
    ) {
      const currentESums = activeEnemySummonsRef.current;
      const totalShare = Math.min(
        0.35,
        currentESums.reduce((acc, c) => acc + c.guardSharePct, 0)
      );
      if (totalShare > 0) {
        let bestIdx = 0;
        for (let i = 1; i < currentESums.length; i++) {
          if (currentESums[i].guardSharePct > currentESums[bestIdx].guardSharePct) {
            bestIdx = i;
          }
        }
        const guardSummon = currentESums[bestIdx];
        const absorbed = Math.min(guardSummon.hp, Math.max(2, Math.round(postWardDmg * totalShare)));
        postWardDmg = Math.max(1, postWardDmg - absorbed);
        const nextGuardHp = guardSummon.hp - absorbed;
        if (nextGuardHp <= 0) {
          syncEnemySummons(currentESums.filter((_, idx) => idx !== bestIdx));
          spawnPopup('enemy', `${guardSummon.name.toUpperCase()} SLAIN!`, '#FCA5A5');
          appendLog({
            kind: 'hero',
            action: 'Enemy Summon Slain',
            damage: absorbed,
            detail: `${guardSummon.name} intercepts ${absorbed} dmg for ${enemyTemplate.name} and collapses!`,
          });
        } else {
          syncEnemySummons(
            currentESums.map((c, idx) => (idx === bestIdx ? { ...c, hp: nextGuardHp } : c))
          );
          triggerEnemySummonIntercept(guardSummon.uid, 'absorb', '#FCA5A5', `-${absorbed}`);
        }
      }
    }

    if (!bypassWard && enemyWardRef.current > 0 && postWardDmg > 0) {
      const wardPierceMult =
        1 + (regionalMythicBonuses.wardPiercePct + (opts?.extraWardPiercePct ?? 0)) / 100;
      const amplifiedWardHit = Math.round(postWardDmg * wardPierceMult);
      wardAbsorbed = Math.min(enemyWardRef.current, amplifiedWardHit);
      const nextWard = Math.max(0, enemyWardRef.current - wardAbsorbed);
      syncEnemyWard(nextWard);
      const baseUsedOnWard = Math.min(postWardDmg, Math.ceil(wardAbsorbed / wardPierceMult));
      postWardDmg = Math.max(0, postWardDmg - baseUsedOnWard);
      if (nextWard === 0) {
        spawnPopup('enemy', 'KELP WARD SHATTERED!', '#34D399');
        appendLog({
          kind: 'hero',
          action: 'Kelp Ward Shattered',
          detail: `${enemyTemplate.name}'s Abyssal Kelp Aegis barrier shatters under the assault!`,
        });
      } else if (postWardDmg === 0) {
        spawnPopup('enemy', `WARD -${wardAbsorbed}`, '#34D399');
      }
    }

    if (isInfiniteHpBoss && postWardDmg > 0) {
      const prevUlt = damagePushUltRef.current;
      syncDamagePushUlt({
        ...prevUlt,
        damageSinceLastUlt: prevUlt.damageSinceLastUlt + postWardDmg,
      });
    }

    if (isInfiniteHpBoss && (!entity.isRaid || !raidDef || !raidStateRef.current)) {
      if (immortalDef && postWardDmg > 0) {
        immortalAccumDmgRef.current += postWardDmg;
        const phaseAfter = resolveImmortalSealPhase(
          immortalAccumDmgRef.current,
          immortalDef.sealDamageThreshold
        );
        for (const gatePct of [70, 35] as const) {
          if (
            phaseAfter.remainingStabilityPct <= gatePct &&
            !immortalTriggeredPhasesRef.current.has(gatePct)
          ) {
            immortalTriggeredPhasesRef.current.add(gatePct);
            const phaseShieldAmt = Math.max(
              2500,
              Math.round(immortalDef.sealDamageThreshold * (gatePct === 35 ? 0.12 : 0.09))
            );
            setEnemyMaxWard((prevMax) => Math.max(prevMax, enemyWardRef.current + phaseShieldAmt));
            syncEnemyWard(enemyWardRef.current + phaseShieldAmt);
            const addHp = Math.max(1500, Math.round(immortalDef.sealDamageThreshold * 0.07));
            const phaseAdd: ActiveEnemySummon = {
              uid: `immortal-add-${gatePct}-${Date.now()}`,
              specId: `${immortalDef.id}_sentinel_${gatePct}`,
              name: `${immortalDef.name}'s ${gatePct === 35 ? 'Overdrive' : 'Seal'} Sentinel`,
              sprite: 'shadowmancer_t3_wraithblade',
              element: immortalDef.element,
              role: gatePct === 35 ? 'assault' : 'guardian',
              hp: addHp,
              maxHp: addHp,
              powerMultiplier: gatePct === 35 ? 0.65 : 0.5,
              guardSharePct: 0.25,
              appliesStatus: immortalDef.skills[0]?.appliesStatus,
              statusChance: 0.45,
            };
            syncEnemySummons((prev) => (prev.length < 2 ? [...prev, phaseAdd] : prev));
            soundFx.playObelisk();
            combatAudio.playBossPhaseTelegraph(false);
            triggerEnemyAnim('sanctuary-cast', immortalDef.accentHex, 700);
            spawnPopup(
              'enemy',
              `PHASE ${gatePct === 35 ? 'III (35%)' : 'II (70%)'} · AEGIS + SENTINEL!`,
              '#F59E0B'
            );
            if (gatePct === 35 && !bossTelegraphRef.current) {
              const heavyPreview = getImmortalRotationSkill(immortalDef, 3, {
                isDamagePush: isInfiniteHpBoss,
              });
              issueBossUltimateTelegraph({
                skillName: heavyPreview.skill.name,
                element: heavyPreview.skill.element,
                turnIssued: turnNumberRef.current,
                customPrefix: 'PHASE III OVERDRIVE',
              });
            }
            appendLog({
              kind: 'enemy',
              action: `Immortal Phase Shift (${gatePct}% Seal Stability)`,
              detail: `${immortalDef.name} enters ${phaseAfter.title}! Gains +${phaseShieldAmt.toLocaleString()} Phase Aegis Ward and summons ${phaseAdd.name}${gatePct === 35 ? ' while charging an Overdrive Heavy Strike' : ''}!`,
            });
          }
        }
      }
      return {
        nextEnemyHp: enemyTemplate.hp,
        actualBossDmg: postWardDmg,
        minionDmg: 0,
        gateDmg: 0,
        wardAbsorbed,
        phaseTriggered: null,
      };
    }

    if (!entity.isRaid || !raidDef || !raidStateRef.current) {
      if (isStandardRealmGodBattle && immortalDef) {
        const yieldFloor = Math.max(1, Math.ceil(effectiveEnemyMaxHp * 0.01));
        const nextHp = Math.max(yieldFloor, fallbackCurrentHp - postWardDmg);
        if (nextHp <= yieldFloor) {
          if (activeEnemySummonsRef.current.length > 0) {
            syncEnemySummons([]);
          }
          setEnemyHp(yieldFloor);
          combatAudio.playStandardRealmYield();
          spawnPopup('enemy', 'BESTED! (1% HP)', '#FDE047', { kind: 'info' });
          scheduleVictoryAfterAnimation(
            `${immortalDef.name} yields at 1% HP — acknowledging your mastery of ${immortalDef.realmName}!`,
            520
          );
        }
        return {
          nextEnemyHp: nextHp,
          actualBossDmg: Math.max(0, fallbackCurrentHp - nextHp),
          minionDmg: 0,
          gateDmg: 0,
          wardAbsorbed,
          phaseTriggered: null,
        };
      }
      const nextHp = Math.max(0, fallbackCurrentHp - postWardDmg);
      if (nextHp <= 0 && activeEnemySummonsRef.current.length > 0) {
        syncEnemySummons([]);
      }
      return {
        nextEnemyHp: nextHp,
        actualBossDmg: Math.max(0, fallbackCurrentHp - nextHp),
        minionDmg: 0,
        gateDmg: 0,
        wardAbsorbed,
        phaseTriggered: null,
      };
    }

    const prevRaid = raidStateRef.current;
    let remaining = postWardDmg;
    let nextMinionHp = prevRaid.activeMinionHp;
    let nextMinionName = prevRaid.activeMinionName;
    let nextMinionSprite = prevRaid.activeMinionSprite;
    let minionDmg = 0;

    if (nextMinionHp > 0 && remaining > 0) {
      minionDmg = Math.min(nextMinionHp, remaining);
      nextMinionHp -= minionDmg;
      remaining -= minionDmg;
      if (nextMinionHp === 0) {
        appendLog({
          kind: 'hero',
          action: 'Raid Minion Slain',
          damage: minionDmg,
          detail: `${prevRaid.activeMinionName ?? raidDef.minion.name} is vanquished — attacks now strike the Raid Boss!`,
        });
        nextMinionName = null;
        nextMinionSprite = null;
      }
    }

    let nextGateHp = prevRaid.currentShieldGateHp;
    let gateDmg = 0;
    if (nextGateHp > 0 && remaining > 0) {
      const gatePierceMult = 1 + regionalMythicBonuses.wardPiercePct / 100;
      const amplifiedGateHit = Math.round(remaining * gatePierceMult);
      gateDmg = Math.min(nextGateHp, amplifiedGateHit);
      nextGateHp -= gateDmg;
      const baseUsedOnGate = Math.min(remaining, Math.ceil(gateDmg / gatePierceMult));
      remaining = Math.max(0, remaining - baseUsedOnGate);
      if (nextGateHp === 0) {
        appendLog({
          kind: 'synergy',
          action: 'Shield Gate Shattered',
          damage: gateDmg,
          detail: `${enemyTemplate.name}'s Shield Gate collapses under sustained assault!`,
        });
      }
    }

    if (isInfiniteHpBoss) {
      const immortalHp = prevRaid.maxHp;
      const nextTotalDmg = prevRaid.totalDamageDealt + postWardDmg;
      const prevDmgStacks = prevRaid.damageEnrageStacks ?? 0;
      const nextDmgStacks = Math.max(prevDmgStacks, computeBeelzebubDamageEnrageCount(nextTotalDmg));
      const gainedDmgEnrage = nextDmgStacks - prevDmgStacks;
      const nextEnrageStacks = prevRaid.enrageStacks + gainedDmgEnrage;
      const nextRaid: PersistentRaidState = {
        ...prevRaid,
        currentHp: immortalHp,
        currentShieldGateHp: 0,
        activeMinionHp: 0,
        activeMinionName: null,
        activeMinionSprite: null,
        enrageStacks: nextEnrageStacks,
        damageEnrageStacks: nextDmgStacks,
        totalDamageDealt: nextTotalDmg,
        lastUpdatedAt: Date.now(),
      };
      updateRaidState(nextRaid);
      setEnemyHp(immortalHp);
      if (gainedDmgEnrage > 0) {
        const pctBonus = Math.round((computeEnrageMultiplier(nextEnrageStacks) - 1) * 100);
        const spdBonus = computeEnrageSpdBonus(nextEnrageStacks);
        soundFx.playBloodlustEnrage();
        combatAudio.playBossPhaseTelegraph(true);
        triggerEnemyAnim('ritual-cast', '#FB923C', 600);
        spawnPopup('enemy', `INFERNAL ENRAGE ×${nextEnrageStacks}!`, '#EF4444');
        appendLog({
          kind: 'enemy',
          action: `Infernal Damage Enrage ×${nextEnrageStacks}`,
          detail: `Damage dealt crossed an Infernal Fury threshold (+${gainedDmgEnrage} Enrage stack${gainedDmgEnrage > 1 ? 's' : ''})! ${enemyTemplate.name} surges at +${pctBonus}% Attack & Magic and +${spdBonus} Speed.`,
        });
      }
      return {
        nextEnemyHp: immortalHp,
        actualBossDmg: postWardDmg,
        minionDmg: 0,
        gateDmg: 0,
        wardAbsorbed,
        phaseTriggered: null,
      };
    }

    const prevHp = prevRaid.currentHp;
    let nextHp = Math.max(0, prevHp - remaining);
    const nextBroken = [...prevRaid.brokenGateThresholds];
    let phaseTriggered: RaidPhaseSpec | null = null;

    for (const threshold of [...raidDef.shieldGates].sort((a, b) => b - a)) {
      if (nextBroken.includes(threshold)) continue;
      const thresholdHp = Math.max(1, Math.floor(prevRaid.maxHp * (threshold / 100)));
      if (prevHp > thresholdHp && nextHp <= thresholdHp) {
        nextHp = thresholdHp;
        nextBroken.push(threshold);
        nextGateHp = prevRaid.maxShieldGateHp;
        nextMinionHp = prevRaid.activeMinionMaxHp;
        nextMinionName = raidDef.minion.name;
        nextMinionSprite = raidDef.minion.sprite;
        phaseTriggered = raidDef.phases.find((p) => p.thresholdPct === threshold) ?? null;
        break;
      }
    }

    const actualBossDmg = Math.max(0, prevHp - nextHp);
    const nextRaid: PersistentRaidState = {
      ...prevRaid,
      currentHp: nextHp,
      currentShieldGateHp: nextGateHp,
      brokenGateThresholds: nextBroken,
      activeMinionHp: nextMinionHp,
      activeMinionName: nextMinionName,
      activeMinionSprite: nextMinionSprite,
      totalDamageDealt: prevRaid.totalDamageDealt + dmg,
      lastUpdatedAt: Date.now(),
    };
    updateRaidState(nextRaid);
    setEnemyHp(nextHp);
    if (nextHp <= 0 && activeEnemySummonsRef.current.length > 0) {
      syncEnemySummons([]);
    }

    if (phaseTriggered) {
      soundFx.playObelisk();
      combatAudio.playBossPhaseTelegraph(false);
      const isPhase3Shift = phaseTriggered.thresholdPct <= 35;
      if (isPhase3Shift && !bossTelegraphRef.current && raidDef.skills[2]) {
        issueBossUltimateTelegraph({
          skillName: raidDef.skills[2].name,
          element: raidDef.skills[2].element,
          turnIssued: turnNumberRef.current,
          customPrefix: 'PHASE III OVERDRIVE',
        });
      }
      spawnPopup(
        'enemy',
        `PHASE SHIFT (${phaseTriggered.thresholdPct}%) · SHIELD + ADD!`,
        '#F59E0B'
      );
      appendLog({
        kind: 'enemy',
        action: `${phaseTriggered.title} (${phaseTriggered.thresholdPct}% HP)`,
        detail: `${phaseTriggered.battleCry} (Shield Gate +${nextGateHp.toLocaleString()} · ${raidDef.minion.name} spawns${isPhase3Shift && raidDef.skills[2] ? ` · CHARGING ${raidDef.skills[2].name}` : ''}!)`,
      });
    }

    return {
      nextEnemyHp: nextHp,
      actualBossDmg,
      minionDmg,
      gateDmg,
      wardAbsorbed,
      phaseTriggered,
    };
  };

  const finishTurnToHero = (applyTurnWardRegen = false) => {
    let curWard = heroWardRef.current;
    const turnWardRegenPct =
      regionalMythicBonuses.wardRegenPct +
      astralBonuses.wardRegenPct +
      ascensionMasteryBonuses.wardRegenPct +
      (hasWardRegen ? 10 : 0) +
      (ascensionId === 'monk_astral' ? 6 : 0);
    if (applyTurnWardRegen && !isWardForbidden && maxHeroWard > 0 && turnWardRegenPct > 0) {
      const regenAmt = scaleHeroWardGainBySuppression(
        Math.max(2, Math.round(maxHeroWard * (turnWardRegenPct / 100)))
      );
      const nextW = clampHeroWardForCap(curWard + regenAmt, curWard);
      if (nextW > curWard) {
        spawnPopup('hero', `+${nextW - curWard} WARD`, '#60A5FA');
      }
      curWard = nextW;
      heroWardRef.current = nextW;
      setHeroWard(nextW);
    }
    if (applyTurnWardRegen && affixBonuses.cooldownRecoveryPct > 0 && hero.archetype !== 'blood_mage') {
      const cdrResGain =
        hero.archetype === 'rogue'
          ? affixBonuses.cooldownRecoveryPct >= 20
            ? 1
            : 0
          : Math.max(1, Math.round(maxHeroResource * ((affixBonuses.cooldownRecoveryPct * 0.25) / 100)));
      if (cdrResGain > 0) {
        const nextResCdr = Math.min(maxHeroResource, heroResourceRef.current + cdrResGain);
        if (nextResCdr > heroResourceRef.current) {
          heroResourceRef.current = nextResCdr;
          setHeroResource(nextResCdr);
          spawnPopup('hero', `+${nextResCdr - heroResourceRef.current || cdrResGain} ${getActiveResourceUnitLabel(hero.archetype)}`, '#38BDF8');
        }
      }
    }
    if (applyTurnWardRegen && !astralBonuses.hasHemorrhagicPact && setBonuses.turnHealPct > 0 && heroHpRef.current > 0) {
      const setHeal = Math.max(2, Math.round(effectiveHeroMaxHp * (setBonuses.turnHealPct / 100)));
      const rawNextSetHp = heroHpRef.current + setHeal;
      const nextSetHp = Math.min(effectiveHeroMaxHp, rawNextSetHp);
      const overhealOak = Math.max(0, rawNextSetHp - effectiveHeroMaxHp);
      if (nextSetHp > heroHpRef.current) {
        heroHpRef.current = nextSetHp;
        setHeroHp(nextSetHp);
        spawnPopup('hero', `+${nextSetHp - heroHpRef.current || setHeal} OAK MEND`, '#34D399');
      }
      if (!isWardForbidden && maxHeroWard > 0 && ascensionId === 'blood_mage_crimson_lord' && overhealOak > 0) {
        const nextBloodWard = clampHeroWardForCap(curWard + overhealOak, curWard);
        const gainedOakWard = Math.max(0, nextBloodWard - curWard);
        if (gainedOakWard > 0) {
          curWard = nextBloodWard;
          heroWardRef.current = nextBloodWard;
          setHeroWard(nextBloodWard);
          spawnPopup('hero', `+${gainedOakWard} BLOOD-WARD`, '#FB7185');
        }
      }
    }

    // Combat Meditate (Monk & Sword-Dancer): 3 skipped player turns, each regenerating 80% Ward/HP/Mana while enemies act normally
    if (meditateTurnsRef.current > 1 && !defeatResolvedRef.current && !victoryResolvedRef.current) {
      const nextRem = meditateTurnsRef.current - 1;
      meditateTurnsRef.current = nextRem;
      setMeditateTurnsRemaining(nextRem);
      const medStep = 4 - nextRem; // 2/3 then 3/3

      const curHp = heroHpRef.current;
      const curRes = heroResourceRef.current;
      const wardGain = !isWardForbidden && maxHeroWard > 0 ? Math.max(1, Math.round(maxHeroWard * 0.8)) : 0;
      const hpGain = Math.max(1, Math.round(hero.maxHp * 0.8));
      const resGain = Math.max(1, Math.round(maxHeroResource * 0.8));

      const medHealRes = applyHeroHealWithCrimson(curHp, hpGain, curWard);
      const nextMedWard = clampHeroWardForCap(medHealRes.nextWard + wardGain);
      const nextMedHp = medHealRes.nextHp;
      const nextMedRes = Math.min(maxHeroResource, curRes + resGain);

      heroWardRef.current = nextMedWard;
      heroHpRef.current = nextMedHp;
      heroResourceRef.current = nextMedRes;
      setHeroWard(nextMedWard);
      setHeroHp(nextMedHp);
      setHeroResource(nextMedRes);

      soundFx.playMeditateChime();
      triggerHeroAnim('guard', '#2DD4BF', 460);
      spawnCastFx('hero', 'heal', 'astral', '#2DD4BF');
      if (nextMedHp > curHp) spawnPopup('hero', `+${nextMedHp - curHp} HP`, '#22C55E');
      if (nextMedWard > curWard) spawnPopup('hero', `+${nextMedWard - curWard} WARD`, '#22D3EE');
      if (nextMedRes > curRes) {
        spawnPopup('hero', `+${nextMedRes - curRes} ${getActiveResourceUnitLabel(hero.archetype)}`, '#38BDF8');
      }
      appendLog({
        kind: 'hero',
        action: `Meditating (${medStep}/3)`,
        heal: nextMedHp > curHp ? nextMedHp - curHp : undefined,
        detail: `${hero.name} breathes in stillness (${medStep}/3): ${!isWardForbidden ? '+80% Ward, ' : ''}+80% HP, and +80% ${archetypeInfo.resourceName} restored while the enemy acts!`,
      });

      defendedThisTurnRef.current = false;
      scheduleTurnStep(() => {
        if (!defeatResolvedRef.current && !victoryResolvedRef.current) {
          resolveEnemyTurn(
            nextMedHp,
            enemyHpRef.current,
            enemyStatusListRef.current,
            heroStatusListRef.current,
            heroGuardTurnsRef.current,
            heroEvadeTurnsRef.current,
            660,
            heroStatModsRef.current,
            enemyStatModsRef.current,
            activeSummonsRef.current,
            false,
            {
              ward: nextMedWard,
              windDodgeTurns: windDodgeTurnsRef.current,
              defendedThisTurn: false,
            }
          );
        }
      }, 620);
      return;
    }

    if (meditateTurnsRef.current === 1) {
      meditateTurnsRef.current = 0;
      setMeditateTurnsRemaining(0);
    }

    // Channeled Ward Spells (Tier 7: 2 turns @ 87%, Tier 9: 3 turns @ 100%): sustain barrier across channeled turns
    if (!isWardForbidden && channeledWardTurnsRef.current > 1 && !defeatResolvedRef.current && !victoryResolvedRef.current) {
      const nextChRem = channeledWardTurnsRef.current - 1;
      channeledWardTurnsRef.current = nextChRem;
      setChanneledWardRemaining(nextChRem);
      const chTotal = Math.max(2, channeledWardTotalRef.current);
      const chStep = chTotal - nextChRem + 1;
      const chAbsorb = channeledWardAbsorbPctRef.current;
      const chGainFrac = channeledWardGainPctRef.current;
      const chWardGain =
        !isWardForbidden && maxHeroWard > 0 && chGainFrac > 0 ? Math.max(1, Math.round(maxHeroWard * chGainFrac)) : 0;
      const nextChWard = chWardGain > 0 ? clampHeroWardForCap(curWard + chWardGain, curWard) : curWard;
      if (chWardGain > 0) {
        heroWardRef.current = nextChWard;
        setHeroWard(nextChWard);
      }
      wardSpellAbsorbPctRef.current = chAbsorb;
      wardSpellTurnsRef.current = 1;
      setWardSpellAbsorbPct(chAbsorb);
      setWardSpellTurns(1);

      soundFx.playObelisk();
      triggerHeroAnim('guard', '#7DD3FC', 460);
      spawnCastFx('hero', 'ward', 'astral', '#7DD3FC');
      spawnPopup(
        'hero',
        `CHANNEL WARD ${chStep}/${chTotal} · ${chAbsorb}%`,
        '#FDE047'
      );
      appendLog({
        kind: 'hero',
        action: `${channeledWardSkillNameRef.current || 'Channeled Ward'} (${chStep}/${chTotal})`,
        detail: `${hero.name} sustains the Channeled Ward (${chStep}/${chTotal}): ${chAbsorb}% of incoming damage absorbed${chWardGain > 0 ? ` · +${chWardGain} Ward` : ''}!`,
      });

      defendedThisTurnRef.current = false;
      scheduleTurnStep(() => {
        if (!defeatResolvedRef.current && !victoryResolvedRef.current) {
          resolveEnemyTurn(
            heroHpRef.current,
            enemyHpRef.current,
            enemyStatusListRef.current,
            heroStatusListRef.current,
            heroGuardTurnsRef.current,
            heroEvadeTurnsRef.current,
            660,
            heroStatModsRef.current,
            enemyStatModsRef.current,
            activeSummonsRef.current,
            false,
            {
              ward: nextChWard,
              windDodgeTurns: windDodgeTurnsRef.current,
              defendedThisTurn: false,
              wardAbsorbPct: chAbsorb,
              wardAbsorbTurns: 1,
            }
          );
        }
      }, 620);
      return;
    }

    if (channeledWardTurnsRef.current === 1) {
      channeledWardTurnsRef.current = 0;
      channeledWardTotalRef.current = 0;
      setChanneledWardRemaining(0);
      setChanneledWardTotal(0);
    }

    if (statusImmuneTurnsRef.current > 0) {
      if (skipImmuneDecrementRef.current) {
        skipImmuneDecrementRef.current = false;
      } else {
        const nextImm = Math.max(0, statusImmuneTurnsRef.current - 1);
        statusImmuneTurnsRef.current = nextImm;
        setStatusImmuneTurns(nextImm);
      }
    }
    if (vanguardRetaliationTurnsRef.current > 0) {
      vanguardRetaliationTurnsRef.current = Math.max(0, vanguardRetaliationTurnsRef.current - 1);
    }
    if (soulTetherTurnsRef.current > 0) {
      soulTetherTurnsRef.current = Math.max(0, soulTetherTurnsRef.current - 1);
    }
    if (reactiveTriggerCdRef.current > 0) {
      reactiveTriggerCdRef.current = Math.max(0, reactiveTriggerCdRef.current - 1);
    }

    defendedThisTurnRef.current = false;
    if (
      coopModeRef.current === 'host' &&
      coopPartnerUnitRef.current &&
      coopPartnerUnitRef.current.hp > 0 &&
      heroHpRef.current <= 0 &&
      !defeatResolvedRef.current &&
      !victoryResolvedRef.current
    ) {
      pendingPartnerTurnCtxRef.current = {
        currentHeroHp: 0,
        currentEnemyHp: enemyHpRef.current,
        currentEnemyStatusList: enemyStatusListRef.current,
        currentHeroStatusList: heroStatusListRef.current,
        currentGuard: heroGuardTurnsRef.current,
        currentEvade: heroEvadeTurnsRef.current,
        killDelayMs: 660,
        currentHeroStatMods: heroStatModsRef.current,
        currentEnemyStatMods: enemyStatModsRef.current,
        currentSummons: activeSummonsRef.current,
        extraCompanionVolley: false,
        turnOverrides: { ward: heroWardRef.current },
      };
      turnActorRef.current = 'partner';
      setTurnActor('partner');
      setIsBusy(true);
      emitHostCoopSync({ turnActor: 'partner', isBusy: true });
      return;
    }
    turnActorRef.current = 'hero';
    setTurnActor('hero');
    setIsBusy(false);
    if (coopModeRef.current === 'host') {
      emitHostCoopSync({ turnActor: 'hero', isBusy: false });
    }
  };

  const tryTriggerMythicCheatDeath = (
    currentWardHint: number,
    options?: { ignoreLastStand?: boolean }
  ): { survived: boolean; hp: number; ward: number } => {
    if (options?.ignoreLastStand) {
      return { survived: false, hp: 0, ward: currentWardHint };
    }
    if (regionalMythicBonuses.cheatDeathWardPct > 0 && !cheatDeathUsedRef.current) {
      cheatDeathUsedRef.current = true;
      const revivedHp = Math.max(1, Math.round(hero.maxHp * 0.15));
      const wardBoost = Math.round(maxHeroWard * (regionalMythicBonuses.cheatDeathWardPct / 100));
      const nextWardVal = clampHeroWardForCap(Math.max(0, currentWardHint) + wardBoost, currentWardHint);
      setHeroHp(revivedHp);
      setHeroWard(nextWardVal);
      setHeroGuardTurns((g) => Math.max(g, 1));
      soundFx.playObelisk();
      triggerHeroAnim('guard', '#FBBF24', 560);
      spawnCombatFx('hero', 'synergy', '#FBBF24');
      spawnPopup('hero', `IMMORTAL AEGIS! +${revivedHp} HP`, '#FDE68A');
      appendLog({
        kind: 'synergy',
        action: 'Mythic Immortal Aegis (Last Stand)',
        heal: revivedHp,
        detail: `Last Stand intervenes! ${hero.name} defies death at ${revivedHp} HP, surges +${wardBoost} Ward, and gains 1T Guard!`,
      });
      return { survived: true, hp: revivedHp, ward: nextWardVal };
    }
    if (hero.archetype === 'warrior' && hero.tier >= 5 && !unyieldingPillarUsedRef.current) {
      unyieldingPillarUsedRef.current = true;
      setHeroHp(1);
      setHeroGuardTurns((g) => Math.max(g, 1));
      soundFx.playObelisk();
      triggerHeroAnim('guard', '#D97706', 560);
      spawnCombatFx('hero', 'synergy', '#F59E0B');
      spawnPopup('hero', 'UNYIELDING PILLAR! (1 HP)', '#FDE68A');
      appendLog({
        kind: 'synergy',
        action: 'Unyielding Pillar (Last Stand)',
        heal: 1,
        detail: `Warrior Tier 5 Last Stand triggers! ${hero.name} refuses to fall and endures with 1 HP and 1T Guard!`,
      });
      return { survived: true, hp: 1, ward: currentWardHint };
    }
    return { survived: false, hp: 0, ward: currentWardHint };
  };

  const getSkillCostInHeroResource = (skill: SkillDefinition) => {
    const runeMult = getSkillSupportResourceMultiplier(hero, skill.id);
    return Math.round(getAdaptedSkillCost(skill, hero.archetype, specCostReductionFrac) * runeMult);
  };

  const getSkillHpCostAmount = (skill: SkillDefinition) => {
    return getSkillHpCost(skill, hero.archetype, hero.maxHp, specCostReductionFrac);
  };

  const canAffordHeroSkill = (
    skill: SkillDefinition,
    currentResource = heroResource,
    currentHp = heroHp
  ) => {
    const resCost = getSkillCostInHeroResource(skill);
    const hpCost = getSkillHpCostAmount(skill);
    if (skill.minFlowRequired && hero.archetype === 'monk' && monkFlow < skill.minFlowRequired) {
      return false;
    }
    if (
      skill.minSpiritBladesRequired &&
      hero.archetype === 'sword_dancer' &&
      spiritBlades < skill.minSpiritBladesRequired
    ) {
      return false;
    }
    return currentResource >= resCost && (hpCost === 0 || currentHp > hpCost);
  };

  const canEnemyReceiveStatus = (
    id: StatusEffectId,
    options?: { ignoresStunResistance?: boolean }
  ): { allowed: boolean; popupLabel?: string; triggeredStunDR?: boolean } => {
    const isAstralMonkPierce = ascensionId === 'monk_astral';
    // Raid & Immortal Boss Stun Diminishing Returns (prevents permanent stun-locking even with bypass skills)
    if (id === 'stunned' && isBossWithRaidMechanics) {
      if (bossUnstoppableTurnsRef.current > 0) {
        return {
          allowed: false,
          popupLabel: `UNSTOPPABLE (${bossUnstoppableTurnsRef.current}T)`,
        };
      }
      if (bossStunDRStacksRef.current >= 1 && !options?.ignoresStunResistance) {
        if (Math.random() < 0.5) {
          return {
            allowed: false,
            popupLabel: 'STUN DR RESIST (50%)',
          };
        }
      }
      return { allowed: true, triggeredStunDR: true };
    }
    if (
      !(id === 'stunned' && options?.ignoresStunResistance) &&
      enemyAffinities.statusImmunities.includes(id)
    ) {
      return {
        allowed: false,
        popupLabel: `${STATUS_EFFECT_CATALOG[id].label.toUpperCase()} IMMUNE`,
      };
    }
    // Escalating Enrage Debuff Resistance on Raid & Realm Immortal bosses
    if (isBossWithRaidMechanics && id !== 'stunned') {
      const baseEnrageRes = computeRaidEnrageDebuffResistPct(
        raidStateRef.current ? raidStateRef.current.enrageStacks : immortalEnrageStacksRef.current,
        isMythicRaid
      );
      const mythicBaselineRes = isMythicRaid ? 15 : 0;
      const effectiveResPct = Math.min(
        75,
        Math.round((baseEnrageRes + mythicBaselineRes) * (isAstralMonkPierce ? 0.5 : 1))
      );
      if (effectiveResPct > 0 && Math.random() * 100 < effectiveResPct) {
        return {
          allowed: false,
          popupLabel: `ENRAGE RESIST (${effectiveResPct}%)`,
        };
      }
    }
    return { allowed: true };
  };

  const applyEnemyStatus = (
    list: ActiveStatusEffect[],
    id: StatusEffectId,
    baseDuration?: number,
    options?: { ignoresStunResistance?: boolean; silentIfBlocked?: boolean }
  ): ActiveStatusEffect[] => {
    const check = canEnemyReceiveStatus(id, options);
    if (!check.allowed) {
      if (!options?.silentIfBlocked && check.popupLabel) {
        spawnPopup('enemy', check.popupLabel, '#F59E0B', { kind: 'status' });
      }
      return list;
    }
    // Counter-Play: Armor Break, Curse, or Stun shatters Boss Reactive Stances (Aegis Bulwark / Power Surge)!
    if (
      isBossWithRaidMechanics &&
      bossReactiveStanceRef.current &&
      (id === 'armor_break' || id === 'cursed' || id === 'stunned')
    ) {
      const brokenLabel = bossReactiveStanceRef.current.label;
      syncBossReactiveStance(null);
      spawnPopup('enemy', 'STANCE SHATTERED!', '#38BDF8', { kind: 'synergy' });
      appendLog({
        kind: 'synergy',
        action: 'Boss Stance Countered',
        detail: `${hero.name}'s ${STATUS_EFFECT_CATALOG[id].label} shatters ${enemyTemplate.name}'s ${brokenLabel}!`,
      });
    }
    // Interrupt any active Ultimate Charge on Dungeon Bosses, Raid Bosses, or Realm Gods!
    if (id === 'stunned' && (isBossWithRaidMechanics || enemyTemplate.isBoss)) {
      if (bossTelegraphRef.current) {
        const interruptedName = bossTelegraphRef.current.skillName;
        const interruptedPct = bossTelegraphRef.current.ultimateMaxHpPct;
        syncBossTelegraph(null);
        spawnPopup('enemy', `ULTIMATE INTERRUPTED (${interruptedPct}%)!`, '#38BDF8', { kind: 'synergy' });
        appendLog({
          kind: 'synergy',
          action: `Ultimate Interrupted (${interruptedPct}% Max HP Cancelled)`,
          detail: `${hero.name} staggers ${enemyTemplate.name}, interrupting its charged ${interruptedName} (${interruptedPct}% Max HP Ultimate cancelled)!`,
        });
      }
      if (isBossWithRaidMechanics) {
        const nextDR = bossStunDRStacksRef.current + 1;
        if (nextDR >= 2) {
          syncBossStunDRStacks(2);
          syncBossUnstoppableTurns(RAID_STUN_UNSTOPPABLE_TURNS);
          spawnPopup('enemy', `STUNNED 1T -> UNSTOPPABLE (${RAID_STUN_UNSTOPPABLE_TURNS}T)`, '#F59E0B', {
            kind: 'status',
          });
          appendLog({
            kind: 'status',
            action: 'Boss Stun Diminishing Returns',
            detail: `${enemyTemplate.name} is staggered for 1T and then becomes UNSTOPPABLE for ${RAID_STUN_UNSTOPPABLE_TURNS} turns (immune to Stuns & Turn-Skips).`,
          });
        } else {
          syncBossStunDRStacks(nextDR);
        }
        return upsertActiveStatus(list, id, hero.level, 1);
      }
    }
    const durBonus =
      id !== 'stunned'
        ? lineageProf.statusDurationBonusTurns + (hasDebuffExploit ? 1 : 0)
        : 0;
    const rawDuration =
      baseDuration !== undefined
        ? baseDuration + durBonus
        : durBonus > 0
          ? STATUS_EFFECT_CATALOG[id].defaultDuration + durBonus
          : undefined;
    const resolvedDuration =
      isMythicRaid && !(id === 'stunned' && options?.ignoresStunResistance)
        ? Math.max(1, Math.min(2, rawDuration ?? STATUS_EFFECT_CATALOG[id].defaultDuration))
        : rawDuration;
    return upsertActiveStatus(list, id, hero.level, resolvedDuration);
  };

  const grantHemorrhagicBloodWard = (
    bleedOrTrueDmg: number,
    label = 'HEMORRHAGIC WARD'
  ): number => {
    if (!astralBonuses.hasHemorrhagicPact || isWardForbidden || maxHeroWard <= 0 || bleedOrTrueDmg <= 0) {
      return 0;
    }
    const gain = Math.max(1, Math.round(bleedOrTrueDmg * 0.25));
    const prevW = heroWardRef.current;
    const nextW = clampHeroWardForCap(prevW + gain);
    heroWardRef.current = nextW;
    setHeroWard(nextW);
    const added = nextW - prevW;
    if (added > 0) {
      spawnPopup('hero', `+${added} ${label}`, '#FB7185');
    }
    return added;
  };

  const absorbBleedIntoCrimsonBloodWard = (args: {
    bleedDamage: number;
    source: 'self_bleed' | 'enemy_bleed' | 'converted_attack';
    sourceLabel: string;
    currentWard: number;
    currentEnemyHp: number;
    currentEnemyStatuses: ActiveStatusEffect[];
    currentHeroStatuses: ActiveStatusEffect[];
  }): {
    nextWard: number;
    nextEnemyHp: number;
    nextEnemyStatuses: ActiveStatusEffect[];
    nextHeroStatuses: ActiveStatusEffect[];
    detonated: boolean;
    detonationDmg: number;
    wardAdded: number;
    overExtendedAmt: number;
  } => {
    if (!isCrimsonLord || isWardForbidden || args.bleedDamage <= 0) {
      return {
        nextWard: args.currentWard,
        nextEnemyHp: args.currentEnemyHp,
        nextEnemyStatuses: args.currentEnemyStatuses,
        nextHeroStatuses: args.currentHeroStatuses,
        detonated: false,
        detonationDmg: 0,
        wardAdded: 0,
        overExtendedAmt: 0,
      };
    }

    const bleedWardMult = 1 + (ascensionMasteryBonuses.mechanicPctByOrder[4] ?? 0) / 100;
    const absorbAmt = Math.max(1, Math.round(args.bleedDamage * bleedWardMult));
    const prevWard = Math.max(0, args.currentWard);
    const nextWardBeforeDet = prevWard + absorbAmt;
    const overExtendedAmt = Math.max(0, nextWardBeforeDet - Math.max(maxHeroWard, prevWard));

    heroWardRef.current = nextWardBeforeDet;
    setHeroWard(nextWardBeforeDet);

    const activeTurn = turnNumberRef.current;
    if (lastCrimsonBleedTurnRef.current !== activeTurn) {
      lastCrimsonBleedTurnRef.current = activeTurn;
      syncCrimsonBleedTickTurns(crimsonBleedTickTurnsRef.current + 1);
    }

    const chargeEfficiencyMult = 1 + (ascensionMasteryBonuses.mechanicPctByOrder[2] ?? 0) / 100;
    const rawBaseCharge =
      args.source === 'converted_attack'
        ? Math.max(20, Math.min(45, Math.round(18 + (absorbAmt / Math.max(1, maxHeroWard)) * 100)))
        : Math.max(25, Math.min(50, Math.round(22 + (absorbAmt / Math.max(1, maxHeroWard)) * 100)));
    const chargeGain = Math.max(1, Math.round(rawBaseCharge * chargeEfficiencyMult));
    const nextCharge = syncCrimsonWardCharge(crimsonWardChargeRef.current + chargeGain);

    if (nextCharge < 100) {
      const isOverExtended = nextWardBeforeDet > maxHeroWard;
      const totalOverBaseline = Math.max(0, nextWardBeforeDet - maxHeroWard);
      spawnPopup(
        'hero',
        isOverExtended
          ? `+${absorbAmt.toLocaleString()} BLOOD-WARD (OVER-EXT) · ${nextCharge}%`
          : `+${absorbAmt.toLocaleString()} BLOOD-WARD · ${nextCharge}%`,
        '#E11D48'
      );
      appendLog({
        kind: 'synergy',
        action: `Blood-Ward · ${args.sourceLabel}`,
        detail: `Blood-Ward absorbs ${absorbAmt.toLocaleString()} ${args.sourceLabel} damage (Blood-Ward ${nextWardBeforeDet.toLocaleString()}${isOverExtended ? `, +${totalOverBaseline.toLocaleString()} Over-Extended` : ''}), charging Blood-Ward to ${nextCharge}% (${crimsonBleedTickTurnsRef.current} Bleed-tick turn${crimsonBleedTickTurnsRef.current === 1 ? '' : 's'}).`,
      });
      return {
        nextWard: nextWardBeforeDet,
        nextEnemyHp: args.currentEnemyHp,
        nextEnemyStatuses: args.currentEnemyStatuses,
        nextHeroStatuses: args.currentHeroStatuses,
        detonated: false,
        detonationDmg: 0,
        wardAdded: absorbAmt,
        overExtendedAmt,
      };
    }

    const tickTurnsForDetonation = Math.max(1, crimsonBleedTickTurnsRef.current);
    const rampMult = Math.min(2.5, 1 + (tickTurnsForDetonation - 1) * 0.35);
    const detDmg = Math.max(
      50,
      Math.round((effectiveHeroStats.mag * 2.2 + nextWardBeforeDet * 0.85) * rampMult)
    );
    const detRes = applyIncomingDamageToEnemy(detDmg, args.currentEnemyHp, true, {
      allowEnemySummonIntercept: false,
    });
    const postDetEnemyHp = detRes.nextEnemyHp;
    enemyHpRef.current = postDetEnemyHp;
    setEnemyHp(postDetEnemyHp);
    setDamageDealt((d) => d + detDmg);

    soundFx.playTrueDamageFinisher();
    combatAudio.playProfile('blood_ward_detonation', { isCrit: true });
    triggerEnemyAnim('magic-hit', '#DC2626', 620);
    triggerCritScreenShake(detDmg, true, '#DC2626', true);
    spawnCombatFx(
      'enemy',
      'synergy',
      '#DC2626',
      'blood',
      {
        text: `BLOOD-WARD DETONATION -${detDmg.toLocaleString()} (${rampMult.toFixed(2)}×)`,
        color: '#FCA5A5',
        popupKind: 'synergy',
      },
      0,
      { variant: 'nova_eruption' }
    );

    heroWardRef.current = 0;
    setHeroWard(0);
    syncCrimsonWardCharge(0);
    syncCrimsonBleedTickTurns(0);
    lastCrimsonBleedTurnRef.current = -1;
    lastCrimsonDetonationTurnRef.current = activeTurn;

    syncCrimsonSelfStun(true);
    syncHeroExposedTurns(Math.max(heroExposedTurnsRef.current, 1));
    const nextHeroStatuses = upsertActiveStatus(args.currentHeroStatuses, 'stunned', hero.level, 1);
    heroStatusListRef.current = nextHeroStatuses;
    setHeroStatusList(nextHeroStatuses);
    spawnPopup('hero', 'BLOOD-WARD 0 · SELF-STUN + EXPOSED 1T!', '#FB7185');

    const nextEnemyStatuses = applyEnemyStatus(args.currentEnemyStatuses, 'stunned', 1, {
      ignoresStunResistance: true,
    });
    enemyStatusListRef.current = nextEnemyStatuses;
    setEnemyStatusList(nextEnemyStatuses);
    if (nextEnemyStatuses !== args.currentEnemyStatuses) {
      spawnPopup('enemy', 'STAGGERED 1T!', '#FBBF24', { kind: 'status' });
    }

    appendLog({
      kind: 'synergy',
      action: 'Blood-Ward Crimson Detonation (100%)',
      damage: detDmg,
      damageType: 'blood',
      isCrit: true,
      detail: `Blood-Ward absorbs ${absorbAmt.toLocaleString()} ${args.sourceLabel} damage, hits 100% Charge, and detonates for ${detDmg.toLocaleString()} ((220% MAG + 85% Blood-Ward) × ${rampMult.toFixed(2)}) True Blood damage! Blood-Ward & Charge reset to 0; ${hero.name} suffers 1T Self-Stun and attempts a 1T Stagger on ${enemyTemplate.name}.`,
    });

    return {
      nextWard: 0,
      nextEnemyHp: postDetEnemyHp,
      nextEnemyStatuses,
      nextHeroStatuses,
      detonated: true,
      detonationDmg: detDmg,
      wardAdded: absorbAmt,
      overExtendedAmt,
    };
  };

  const fireReactiveLinkedSkill = (
    triggerSource: 'CRIT' | 'DODGE',
    currentEnemyHpVal: number,
    currentEnemyStatusesVal: ActiveStatusEffect[]
  ): { nextEnemyHp: number; nextEnemyStatuses: ActiveStatusEffect[]; dmgDealtNow: number } => {
    if (reactiveTriggerCdRef.current > 0 || currentEnemyHpVal <= 0) {
      return {
        nextEnemyHp: currentEnemyHpVal,
        nextEnemyStatuses: currentEnemyStatusesVal,
        dmgDealtNow: 0,
      };
    }
    const reactiveSkill = availableSkills.find(
      (s) =>
        isBattleAllowedSkill(s) &&
        s.powerMultiplier > 0 &&
        getLinkedSupportRunesForSkill(hero, s.id).some((r) => r.id === 'reactive_trigger')
    );
    if (!reactiveSkill) {
      return {
        nextEnemyHp: currentEnemyHpVal,
        nextEnemyStatuses: currentEnemyStatusesVal,
        dmgDealtNow: 0,
      };
    }
    reactiveTriggerCdRef.current = 1;
    const runes = getLinkedSupportRunesForSkill(hero, reactiveSkill.id);
    const hasRift = runes.some((r) => r.id === 'rift_piercing');
    const hasSanguine = runes.some((r) => r.id === 'sanguine_overload');
    const statBase =
      reactiveSkill.skillKind === 'spell' || reactiveSkill.element !== 'physical'
        ? Math.max(effectiveHeroStats.mag, effectiveHeroStats.atk * 0.9)
        : effectiveHeroStats.atk;
    const rawDef = (enemyDefShred ? effectiveEnemyStats.def * 0.2 : effectiveEnemyStats.def * 0.35) *
      Math.max(0.1, 1 - astralBonuses.armorPiercePct / 100) *
      (hasRift ? 0.65 : 1);
    let rDmg = Math.max(
      levelGapMods.minChipFloor,
      Math.round((statBase * reactiveSkill.powerMultiplier * 0.85 - (reactiveSkill.isTrueDamage ? 0 : rawDef)) * levelGapMods.heroOutgoingMult)
    );
    if (reactiveSkill.element !== 'physical' && affixBonuses.elementalPct + astralBonuses.elementalPct > 0) {
      rDmg = Math.round(rDmg * (1 + (affixBonuses.elementalPct + astralBonuses.elementalPct) / 100));
    }
    if (astralBonuses.hasGlassAstralCannon) {
      rDmg = Math.round(rDmg * 1.45);
    }
    if (astralBonuses.hasAvatarOfTheSwarm) {
      rDmg = Math.max(1, Math.round(rDmg * 0.5));
    }
    if ((reactiveSkill.isTrueDamage || hasRift) && astralBonuses.bleedTruePct > 0) {
      rDmg = Math.round(rDmg * (1 + (astralBonuses.bleedTruePct * (reactiveSkill.isTrueDamage ? 1 : 0.2)) / 100));
    }
    let nextHp = currentEnemyHpVal;
    let nextStatuses = [...currentEnemyStatusesVal];
    if (hasRift && !reactiveSkill.isTrueDamage) {
      const truePart = Math.max(1, Math.round(rDmg * 0.2));
      const normalPart = Math.max(0, rDmg - truePart);
      if (normalPart > 0) {
        nextHp = applyIncomingDamageToEnemy(normalPart, nextHp, false).nextEnemyHp;
      }
      if (nextHp > 0) {
        nextHp = applyIncomingDamageToEnemy(truePart, nextHp, true).nextEnemyHp;
      }
      grantHemorrhagicBloodWard(truePart);
    } else {
      nextHp = applyIncomingDamageToEnemy(rDmg, nextHp, Boolean(reactiveSkill.isTrueDamage)).nextEnemyHp;
      if (reactiveSkill.isTrueDamage) {
        grantHemorrhagicBloodWard(rDmg);
      }
    }
    if (reactiveSkill.appliesStatus) {
      nextStatuses = applyEnemyStatus(nextStatuses, reactiveSkill.appliesStatus);
    }
    if (hasSanguine) {
      nextStatuses = applyEnemyStatus(nextStatuses, 'bleeding', 4);
    }
    setEnemyHp(nextHp);
    setEnemyStatusList(nextStatuses);
    setDamageDealt((d) => d + rDmg);
    const fxColor = ELEMENT_VISUALS[reactiveSkill.element].accentHex;
    triggerEnemyAnim('magic-hit', fxColor, 380);
    spawnCombatFx('enemy', reactiveSkill.skillKind === 'spell' ? 'magic' : 'physical', fxColor, reactiveSkill.element, {
      text: `REACTIVE ${reactiveSkill.name.toUpperCase()} -${rDmg}`,
      color: '#F472B6',
      popupKind: 'synergy',
    });
    appendLog({
      kind: 'synergy',
      action: `Reactive Trigger · ${reactiveSkill.name}`,
      damage: rDmg,
      damageType: reactiveSkill.element,
      detail: `${triggerSource} triggers free ${reactiveSkill.name} auto-cast for ${rDmg} damage (1T CD)!`,
    });
    return { nextEnemyHp: nextHp, nextEnemyStatuses: nextStatuses, dmgDealtNow: rDmg };
  };

  const applySummonFromSpec = (
    spec: SummonCompanionSpec,
    currentSummons: ActiveCompanion[]
  ): {
    nextSummons: ActiveCompanion[];
    summaryText: string;
    worldTreeHeal: number;
  } => {
    if (maxSummons <= 0) {
      return {
        nextSummons: [],
        summaryText: 'summons disabled by Path Pact',
        worldTreeHeal: 0,
      };
    }
    const next = [...currentSummons];
    const count = spec.spawnCount ?? 1;
    const lineageSummonMult = 1 + lineageProf.summonStrengthBonusPct / 100;
    const gearSummonMult = 1 + regionalMythicBonuses.summonPowerPct / 100;
    const specSummonMult = hasSummonEmpower ? 1.2 : 1.0;
    const ascPowerMult = ascensionId === 'shadowmancer_necro_sovereign' ? 1.4 : 1.0;
    const bloodSummonBoost =
      hero.archetype === 'blood_mage' && spec.element === 'blood'
        ? 1 + (lineageProf.bloodMagicBonusPct ?? 25) / 100
        : 1.0;
    const wardenHpBoost =
      (hero.archetype === 'warden' && hero.tier >= 2 ? 1.18 : 1.0) *
      lineageSummonMult *
      specSummonMult *
      bloodSummonBoost;
    const wardenPowerBoost =
      (hero.archetype === 'warden' && hero.tier >= 3 ? 1.12 : 1.0) *
      lineageSummonMult *
      gearSummonMult *
      specSummonMult *
      ascPowerMult *
      bloodSummonBoost;
    const compMaxHp = Math.max(30, Math.round(hero.maxHp * spec.maxHpPct * wardenHpBoost));
    const compPower = Number((spec.powerMultiplier * wardenPowerBoost).toFixed(2));
    let replacedCount = 0;

    const evictOldestNonEternal = () => {
      const idx = next.findIndex(
        (c) => c.specId !== 'ancestral_spirit_stag' && c.specId !== 'abyssal_abomination'
      );
      if (idx >= 0) {
        next.splice(idx, 1);
      } else {
        next.shift();
      }
      replacedCount++;
    };

    if (count === 1) {
      const romanNumerals = ['', ' II', ' III', ' IV', ' V', ' VI'];
      if (next.length >= maxSummons) {
        evictOldestNonEternal();
      }
      const existingCopiesAfterShift = next.filter((c) => c.specId === spec.id).length;
      const copySuffix = romanNumerals[existingCopiesAfterShift] ?? ` #${existingCopiesAfterShift + 1}`;
      next.push({
        uid: `${spec.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        specId: spec.id,
        name: `${spec.name}${copySuffix}`,
        sprite: spec.sprite as SpriteKey,
        element: spec.element,
        role: spec.role,
        hp: compMaxHp,
        maxHp: compMaxHp,
        powerMultiplier: compPower,
        guardSharePct: spec.guardSharePct,
        statusOnHit: spec.statusOnHit,
        auraStat: spec.auraStat,
        summonCritBonusPct: spec.summonCritBonusPct,
        aiToolkit: spec.aiToolkit,
      });
    } else {
      const suffixes = ['α', 'β'];
      for (let i = 0; i < count; i++) {
        if (next.length >= maxSummons) {
          evictOldestNonEternal();
        }
        next.push({
          uid: `${spec.id}-${i}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          specId: spec.id,
          name: `${spec.name} ${suffixes[i] ?? i + 1}`,
          sprite: spec.sprite as SpriteKey,
          element: spec.element,
          role: spec.role,
          hp: compMaxHp,
          maxHp: compMaxHp,
          powerMultiplier: compPower,
          guardSharePct: spec.guardSharePct,
          statusOnHit: spec.statusOnHit,
          auraStat: spec.auraStat,
          summonCritBonusPct: spec.summonCritBonusPct,
          aiToolkit: spec.aiToolkit,
        });
      }
    }

    const worldTreeHeal =
      replacedCount > 0 && hero.archetype === 'warden' && hero.tier >= 5
        ? Math.max(12, Math.round(hero.maxHp * 0.1 * replacedCount))
        : 0;

    return {
      nextSummons: next.slice(0, maxSummons),
      summaryText: `summons ${count > 1 ? `2× ${spec.name}` : spec.name} (${next.length}/${maxSummons} battlefield companions${replacedCount > 0 ? ', oldest pact rotated' : ''})`,
      worldTreeHeal,
    };
  };

  const finalizeVictory = (reasonDetail: string, preRolledWildPet?: PetDefinition | null) => {
    soundFx.playVictory();
    if (raidStateRef.current) {
      updateRaidState({
        ...raidStateRef.current,
        currentHp: 0,
        currentShieldGateHp: 0,
        activeMinionHp: 0,
        activeMinionName: null,
        activeMinionSprite: null,
        defeatedCount: raidStateRef.current.defeatedCount + 1,
        lastUpdatedAt: Date.now(),
      });
    }
    const isBossRuneEncounter = Boolean(entity.isBossRuneSpawn);
    const shrineGoldMult = ancientsShrineActive ? 1.25 : 1;
    const setXpGoldMult = 1 + setBonuses.xpGoldPct / 100;
    const effectiveGoldReward = Math.max(
      1,
      Math.round(enemyTemplate.goldReward * (isBossRuneEncounter ? 0.5 : 1) * shrineGoldMult * setXpGoldMult)
    );
    const drops =
      isStandardRealmGodBattle && immortalDef
        ? [rollImmortalStandardLootDrop(immortalDef.id)].filter(
            (item): item is LootItemInstance => item !== null
          )
        : isRaidEncounter
          ? rollRaidLootDrops(
              enemyTemplate.id,
              enemyTemplate.tier,
              hero.archetype,
              activeRaidIntensity,
              ascensionId
            )
          : rollCombatLootDrops(
              enemyTemplate.tier,
              enemyTemplate.isBoss,
              enemyTemplate.id,
              hero.archetype,
              {
                excludeMythic: isBossRuneEncounter,
                isBossRuneSpawn: isBossRuneEncounter,
                isDungeonEncounter: Boolean(entity.isDungeonEncounter),
                dungeonWave: entity.dungeonWave,
                dungeonTheme: entity.dungeonTheme,
                dropBiome: entity.biome ?? enemyTemplate.biome,
                ascensionId,
              }
            );
    const consumableDrops = rollConsumableDrops(
      enemyTemplate.tier,
      enemyTemplate.isBoss,
      isRaidEncounter,
      isBossRuneEncounter
    );
    const canTameEncounterPet = Boolean(enemyPet && !enemyPetOwnedAlready);
    const rolledWildPet =
      preRolledWildPet !== undefined
        ? preRolledWildPet
        : canTameEncounterPet
          ? rollPetTameFromEnemy(
              {
                id: enemyTemplate.id,
                biome: enemyTemplate.biome,
                tier: enemyTemplate.tier,
              },
              hero.ownedPetIds ?? [],
              enemyPet
            )
          : null;
    setDroppedLoot(drops);
    setDroppedConsumables(consumableDrops);
    setTamedPet(rolledWildPet);
    if (hasExecuteThreshold && heroHpRef.current > 0) {
      const victoryHeal = Math.max(8, Math.round(hero.maxHp * 0.15));
      const healedVictoryHp = Math.min(hero.maxHp, heroHpRef.current + victoryHeal);
      heroHpRef.current = healedVictoryHp;
      setHeroHp(healedVictoryHp);
    }
    setCombatEnded('victory');
    finishTurnToHero();
    if (coopModeRef.current === 'host') {
      emitHostCoopSync({ combatEnded: 'victory', isBusy: false, enemyHp: 0 });
    }
    appendLog({
      kind: 'system',
      action: isRaidEncounter ? 'Raid Vanquished' : 'Victory Achieved',
      detail: reasonDetail,
    });
    if (rolledWildPet) {
      appendLog({
        kind: 'synergy',
        action: 'Wild Pet Tamed (0.5%)!',
        synergyAccent: PET_TYPE_META[rolledWildPet.petType].accentHex,
        detail: `Tamed [${rolledWildPet.rarity}] ${rolledWildPet.name} (Tier ${rolledWildPet.tier} ${PET_TYPE_META[rolledWildPet.petType].label}) after defeating ${enemyTemplate.name}! Added to Player → Pets.`,
      });
    }
    const totalManaDrops = consumableDrops.manaPotions + (consumableDrops.energyPotions ?? 0);
    const consumableParts = [
      consumableDrops.healthPotions > 0 ? `${consumableDrops.healthPotions}× Health Draught` : '',
      totalManaDrops > 0 ? `${totalManaDrops}× ${manaPotionCfg.shortName}` : '',
      (consumableDrops.cleansingPotions ?? 0) > 0
        ? `${consumableDrops.cleansingPotions}× Cleansing Potion`
        : '',
      (consumableDrops.torches ?? 0) > 0 ? `${consumableDrops.torches}× Torch` : '',
      (consumableDrops.viewDistancePotions ?? 0) > 0
        ? `${consumableDrops.viewDistancePotions}× View Distance Potion`
        : '',
      (consumableDrops.bossRunes ?? 0) > 0 ? `${consumableDrops.bossRunes}× Boss Rune` : '',
      (consumableDrops.raidRunes ?? 0) > 0 ? `${consumableDrops.raidRunes}× Raid Rune` : '',
    ].filter(Boolean);
    if (consumableParts.length > 0) {
      appendLog({
        kind: 'system',
        action: 'Spoils Secured',
        detail: `Recovered ${consumableParts.join(', ')} alongside +${effectiveGoldReward}g & Souls!`,
      });
    }
    if (drops.length === 0) {
      appendLog({
        kind: 'system',
        action: 'Currency & Provisions',
        detail: `${enemyTemplate.name} dropped no gear this bout; consumables, Gold, and Souls claimed.`,
      });
    } else {
      for (const drop of drops) {
        const tpl = resolveLootInstanceTemplate(drop);
        if (tpl) {
          const rarityLabel = getLootRarityDisplay(tpl).label;
          appendLog({
            kind: tpl.rarity === 'Mythic' ? 'synergy' : 'system',
            action: `${tpl.isRaidGear ? 'Raid ' : ''}${rarityLabel} Loot Drop`,
            detail: `Looted [${rarityLabel}] ${tpl.name} (${tpl.slot})!`,
          });
        }
      }
    }
  };

  const scheduleVictoryAfterAnimation = (reasonDetail: string, delayMs = 660) => {
    if (isInfiniteHpBoss) return;
    if (victoryResolvedRef.current || defeatResolvedRef.current) return;
    victoryResolvedRef.current = true;
    setIsBusy(true);
    setActiveOverlay(null);
    setUnitDetailModal(null);
    if (activeEnemySummonsRef.current.length > 0) {
      syncEnemySummons([]);
    }

    const canTameEncounterPet = Boolean(enemyPet && !enemyPetOwnedAlready);
    const preRolledWildPet = canTameEncounterPet
      ? rollPetTameFromEnemy(
          {
            id: enemyTemplate.id,
            biome: enemyTemplate.biome,
            tier: enemyTemplate.tier,
          },
          hero.ownedPetIds ?? [],
          enemyPet
        )
      : null;

    let effectiveDelayMs = delayMs;
    if (canTameEncounterPet) {
      setPetTameAttemptFx({
        key: Date.now(),
        succeeded: Boolean(preRolledWildPet),
        tamedPet: preRolledWildPet,
      });
      if (preRolledWildPet) {
        soundFx.playObelisk();
        effectiveDelayMs = Math.max(delayMs, 1180);
      } else {
        effectiveDelayMs = Math.max(delayMs, 780);
      }
    }

    const preTransitionDelayMs = Math.max(460, effectiveDelayMs - 180);
    const pulseDurationMs = perfSettings.reduceAnimations ? 420 : 850;

    if (victoryTransitionTimerRef.current) window.clearTimeout(victoryTransitionTimerRef.current);
    if (victoryTimerRef.current) window.clearTimeout(victoryTimerRef.current);

    victoryTransitionTimerRef.current = window.setTimeout(() => {
      if (isUnmountedRef.current) return;
      setOutcomeTransition('victory');
      victoryTimerRef.current = window.setTimeout(() => {
        if (isUnmountedRef.current) return;
        finalizeVictory(reasonDetail, preRolledWildPet);
      }, pulseDurationMs);
    }, preTransitionDelayMs);
  };

  const triggerDefeatWithTransition = (
    logAction = 'Expedition Fallen',
    logDetail = `${hero.name} succumbed to afflictions.`
  ) => {
    if (
      coopModeRef.current === 'host' &&
      coopPartnerUnitRef.current &&
      coopPartnerUnitRef.current.hp > 0
    ) {
      heroHpRef.current = 0;
      setHeroHp(0);
      spawnPopup('hero', 'FALLEN!', '#F87171', { kind: 'info' });
      appendLog({
        kind: 'system',
        action: `${hero.name} Fallen`,
        detail: `${hero.name} fell in battle — ${coopPartnerUnitRef.current.name} fights on!`,
      });
      return;
    }
    if (defeatResolvedRef.current || victoryResolvedRef.current) return;
    defeatResolvedRef.current = true;
    setIsBusy(true);
    setActiveOverlay(null);
    setUnitDetailModal(null);

    if (immortalDef && isInfiniteHpBoss) {
      const finalTotalDmg = Math.max(
        damageDealtRef.current,
        raidStateRef.current?.totalDamageDealt ?? 0
      );
      const prevBest = outerRealmProgress?.bestDamageByImmortal[immortalDef.id] ?? 0;
      const alreadyBroken =
        outerRealmProgress?.brokenSealImmortalIds.includes(immortalDef.id) ?? false;
      const sealBroken = alreadyBroken || finalTotalDmg >= immortalDef.sealDamageThreshold;
      const sealJustBroken = !alreadyBroken && finalTotalDmg >= immortalDef.sealDamageThreshold;
      const rolledImmortal = rollImmortalReckoningRewards(
        immortalDef.id,
        finalTotalDmg,
        sealJustBroken,
        hero.archetype,
        ascensionId
      );
      const fullReckoning: BeelzebubReckoningResult = {
        ...rolledImmortal,
        damageDealt: finalTotalDmg,
        turnsSurvived: Math.max(1, turnNumberRef.current),
        peakEnrage: raidStateRef.current?.enrageStacks ?? turnNumberRef.current,
        isNewRecord: finalTotalDmg > prevBest,
        immortalId: immortalDef.id,
        immortalName: immortalDef.name,
        realmName: immortalDef.realmName,
        sealBroken,
        sealJustBroken,
        sealThreshold: immortalDef.sealDamageThreshold,
        bestDamage: Math.max(prevBest, finalTotalDmg),
      };
      beelzebubReckoningRef.current = fullReckoning;
      setBeelzebubReckoning(fullReckoning);
      if (sealJustBroken) {
        soundFx.playImmortalSealBreak();
      } else {
        soundFx.playBossFloorHorn();
      }
      appendLog({
        kind: 'system',
        action: `${immortalDef.name} Reckoning`,
        detail: `${hero.name} dealt ${finalTotalDmg.toLocaleString()} damage over ${fullReckoning.turnsSurvived} turns against ${immortalDef.name}${sealJustBroken ? ` — SHATTERING the ${immortalDef.realmName} Realm Seal!` : '!'}`,
      });
    } else if (isInfiniteHpBoss && !isTrainingEncounter) {
      const finalTotalDmg = Math.max(
        damageDealtRef.current,
        raidStateRef.current?.totalDamageDealt ?? 0
      );
      const rolledReckoning = rollBeelzebubReckoningRewards(
        finalTotalDmg,
        hero.archetype,
        ascensionId
      );
      const fullReckoning: BeelzebubReckoningResult = {
        ...rolledReckoning,
        damageDealt: finalTotalDmg,
        turnsSurvived: Math.max(1, turnNumberRef.current),
        peakEnrage: raidStateRef.current?.enrageStacks ?? 0,
        isNewRecord: finalTotalDmg > (hero.bestBeelzebubDamage ?? 0),
      };
      beelzebubReckoningRef.current = fullReckoning;
      setBeelzebubReckoning(fullReckoning);
      soundFx.playBossFloorHorn();
      appendLog({
        kind: 'system',
        action: 'Infernal Reckoning',
        detail: `${hero.name} dealt ${finalTotalDmg.toLocaleString()} damage over ${fullReckoning.turnsSurvived} turn${fullReckoning.turnsSurvived === 1 ? '' : 's'} against ${enemyTemplate.name} (Peak Enrage ×${fullReckoning.peakEnrage}) before falling!`,
      });
    } else {
      appendLog({
        kind: 'system',
        action: logAction,
        detail: logDetail,
      });
    }

    const preFadeDelayMs = 340;
    const fadeDurationMs = perfSettings.reduceAnimations ? 420 : 940;

    if (defeatTransitionTimerRef.current) window.clearTimeout(defeatTransitionTimerRef.current);
    if (defeatTimerRef.current) window.clearTimeout(defeatTimerRef.current);

    defeatTransitionTimerRef.current = window.setTimeout(() => {
      if (isUnmountedRef.current) return;
      setOutcomeTransition('defeat');
      defeatTimerRef.current = window.setTimeout(() => {
        if (isUnmountedRef.current) return;
        setCombatEnded('defeat');
        finishTurnToHero(false);
        if (coopModeRef.current === 'host') {
          emitHostCoopSync({ combatEnded: 'defeat', isBusy: false });
        }
      }, fadeDurationMs);
    }, preFadeDelayMs);
  };

  const applyHeroStatusTick = (
    startingHeroHp: number,
    currentHeroStatusList: ActiveStatusEffect[],
    currentGuard: number,
    wardAbsorbPctOverride?: number,
    crimsonCtx?: {
      enemyHp: number;
      enemyStatuses: ActiveStatusEffect[];
      currentWard?: number;
    }
  ): {
    nextHp: number;
    nextStatuses: ActiveStatusEffect[];
    nextEnemyHp: number;
    nextEnemyStatuses: ActiveStatusEffect[];
    nextWard: number;
  } => {
    let nextHp = startingHeroHp;
    const dotBreakdown: string[] = [];
    let totalDot = 0;
    let heroBleedAbsorbTotal = 0;
    const activeWardAbsorb =
      wardAbsorbPctOverride ??
      (wardSpellTurnsRef.current > 0 ? wardSpellAbsorbPctRef.current : 0);

    const heroStatusIds = currentHeroStatusList.map((s) => s.id);
    if (statusImmuneTurnsRef.current <= 0) {
      for (const st of currentHeroStatusList) {
        if (STATUS_EFFECT_CATALOG[st.id].isDot) {
          let dmg = computeStatusDotDamage(
            st.id,
            st.potencyLevel,
            hero.maxHp,
            currentHeroStatusList.length,
            true
          );
          const dotMod = computeStatusDotModifier(st.id, heroStatusIds, activeWeather);
          dmg = Math.max(2, Math.round(dmg * dotMod.multiplier));
          const guardDotMitigation = Math.min(0.85, Math.max(0.15, 0.5 * lineageProf.wardPotencyMultiplier));
          if (currentGuard > 0) dmg = Math.max(2, Math.round(dmg * (1 - guardDotMitigation)));
          if (hasWardRegen) dmg = Math.max(1, Math.round(dmg * 0.8));
          if (hero.archetype === 'blood_mage' && combatHeroStats.res > 0) {
            const bmDotRes = Math.min(0.45, (combatHeroStats.res * 0.6) / 100);
            dmg = Math.max(1, Math.round(dmg * (1 - bmDotRes)));
          }
          const infernalDotStacks = isInfiniteHpBoss ? (raidStateRef.current?.enrageStacks ?? 0) : 0;
          if (infernalDotStacks > 0) {
            dmg = Math.round(dmg * (1 + Math.min(2.6, infernalDotStacks * 0.065)));
          }
          const infernalDotWardScale =
            infernalDotStacks > 0 ? Math.max(0.15, 1 - infernalDotStacks * 0.032) : 1;
          const effectiveDotWardAbsorb = Math.round(activeWardAbsorb * infernalDotWardScale);
          if (effectiveDotWardAbsorb >= 100) {
            dmg = 0;
          } else if (effectiveDotWardAbsorb > 0) {
            dmg = Math.max(1, Math.round(dmg * (1 - effectiveDotWardAbsorb / 100)));
          }
          if (isCrimsonLord && st.id === 'bleeding' && dmg > 0) {
            heroBleedAbsorbTotal += dmg;
            continue;
          }
          if (dmg > 0) {
            totalDot += dmg;
            dotBreakdown.push(
              `${STATUS_EFFECT_CATALOG[st.id].label} -${dmg}${dotMod.note ? ` [${dotMod.note}]` : ''}`
            );
          }
        }
      }
    }

    if (totalDot > 0) {
      const firstDot = currentHeroStatusList.find((st) => STATUS_EFFECT_CATALOG[st.id].isDot);
      const dotColor = firstDot ? STATUS_EFFECT_CATALOG[firstDot.id].colorHex : '#F59E0B';
      nextHp = Math.max(0, nextHp - totalDot);
      setHeroHp(nextHp);
      spawnPopup('hero', `-${totalDot} DoT`, dotColor);
      if (firstDot) {
        const dotAudioProfile =
          firstDot.id === 'bleeding'
            ? 'bleed'
            : firstDot.id === 'burning'
              ? 'fire'
              : firstDot.id === 'venom'
                ? 'poison'
                : firstDot.id === 'cursed'
                  ? 'shadow'
                  : 'physical';
        combatAudio.playProfile(dotAudioProfile, { volumeScale: 0.72 });
      }
      window.setTimeout(() => {
        triggerHeroAnim('status-tick', dotColor, 500);
        spawnCombatFx('hero', 'status', dotColor);
      }, 220);
      appendLog({
        kind: 'status',
        action: 'Hero Affliction',
        damage: totalDot,
        damageType: getStatusDamageType(firstDot?.id),
        detail: `${hero.name} suffers ${totalDot} DoT damage (${dotBreakdown.join(', ')}).`,
      });
    }

    let { next: decremented } = decrementActiveStatuses(currentHeroStatusList, ['stunned']);
    if (
      ascensionId === 'blood_mage_reaver' &&
      currentHeroStatusList.some((s) => s.id === 'bleeding')
    ) {
      decremented = decremented.filter((s) => s.id !== 'bleeding');
      const heroBleedReaveMult = 1 + (ascensionMasteryBonuses.mechanicPctByOrder[1] ?? 0) / 100;
      const heroBleedReaveGain = Math.round((hasUltraBloodReaver ? 50 : 25) * heroBleedReaveMult);
      const nextReave = syncReaveCharge(reaveChargeRef.current + heroBleedReaveGain);
      spawnPopup('hero', `HERO BLEED SIPHON · REAVE ${nextReave}%`, '#DC2626');
    }

    let outEnemyHp = crimsonCtx?.enemyHp ?? enemyHpRef.current;
    let outEnemyStatuses = crimsonCtx?.enemyStatuses ?? enemyStatusListRef.current;
    let outWard = crimsonCtx?.currentWard ?? heroWardRef.current;

    if (
      isCrimsonLord &&
      heroBleedAbsorbTotal > 0 &&
      lastCrimsonDetonationTurnRef.current !== turnNumberRef.current
    ) {
      const bleedAbsRes = absorbBleedIntoCrimsonBloodWard({
        bleedDamage: heroBleedAbsorbTotal,
        source: 'self_bleed',
        sourceLabel: 'Self Bleed DoT',
        currentWard: outWard,
        currentEnemyHp: outEnemyHp,
        currentEnemyStatuses: outEnemyStatuses,
        currentHeroStatuses: decremented,
      });
      outWard = bleedAbsRes.nextWard;
      outEnemyHp = bleedAbsRes.nextEnemyHp;
      outEnemyStatuses = bleedAbsRes.nextEnemyStatuses;
      decremented = bleedAbsRes.nextHeroStatuses;
    }

    if (crimsonSelfStunRef.current && !decremented.some((s) => s.id === 'stunned')) {
      decremented = upsertActiveStatus(decremented, 'stunned', hero.level, 1);
    }

    heroStatusListRef.current = decremented;
    setHeroStatusList(decremented);
    return {
      nextHp,
      nextStatuses: decremented,
      nextEnemyHp: outEnemyHp,
      nextEnemyStatuses: outEnemyStatuses,
      nextWard: outWard,
    };
  };

  const resolveEnemyTurn = (
    currentHeroHp: number,
    currentEnemyHp: number,
    currentEnemyStatusList: ActiveStatusEffect[],
    currentHeroStatusList: ActiveStatusEffect[],
    currentGuard: number,
    currentEvade: number,
    killDelayMs = 660,
    currentHeroStatMods: ActiveStatModifier[] = heroStatMods,
    currentEnemyStatMods: ActiveStatModifier[] = enemyStatMods,
    currentSummons: ActiveCompanion[] = activeSummons,
    extraCompanionVolley = false,
    turnOverrides?: {
      ward?: number;
      turnImmunity?: boolean;
      timelineSkipTurns?: number;
      echoSpentThisTurn?: boolean;
      windDodgeTurns?: number;
      preActionEnemyStatuses?: ActiveStatusEffect[];
      monkStance?: MonkStanceId;
      monkStances?: MonkStanceId[];
      defendedThisTurn?: boolean;
      wardAbsorbPct?: number;
      wardAbsorbTurns?: number;
      fromPartnerPhase?: boolean;
    }
  ) => {
    if (victoryResolvedRef.current || defeatResolvedRef.current) return;
    if (
      isStandardRealmGodBattle &&
      immortalDef &&
      currentEnemyHp <= standardRealmYieldFloorHp
    ) {
      scheduleVictoryAfterAnimation(
        `${immortalDef.name} yields at 1% HP — acknowledging your mastery of ${immortalDef.realmName}!`,
        Math.max(killDelayMs, 520)
      );
      return;
    }
    if (currentEnemyHp <= 0) {
      scheduleVictoryAfterAnimation(
        `${enemyTemplate.name} defeated in ${turnNumber} turn${turnNumber === 1 ? '' : 's'}.`,
        Math.max(killDelayMs, 1100)
      );
      return;
    }

    if (
      coopModeRef.current === 'host' &&
      coopPartnerUnitRef.current &&
      coopPartnerUnitRef.current.hp > 0 &&
      !turnOverrides?.fromPartnerPhase
    ) {
      pendingPartnerTurnCtxRef.current = {
        currentHeroHp,
        currentEnemyHp,
        currentEnemyStatusList,
        currentHeroStatusList,
        currentGuard,
        currentEvade,
        killDelayMs,
        currentHeroStatMods,
        currentEnemyStatMods,
        currentSummons,
        extraCompanionVolley,
        turnOverrides,
      };
      turnActorRef.current = 'partner';
      setTurnActor('partner');
      setIsBusy(true);
      emitHostCoopSync({
        enemyHp: currentEnemyHp,
        enemyStatuses: currentEnemyStatusList,
        enemyStatMods: currentEnemyStatMods,
        turnActor: 'partner',
        isBusy: true,
        p1: buildHostHeroSnapshot({
          hp: currentHeroHp,
          ward: turnOverrides?.ward ?? heroWardRef.current,
          statuses: currentHeroStatusList,
          statMods: currentHeroStatMods,
          guardTurns: currentGuard,
          evadeTurns: currentEvade,
        }),
      });
      return;
    }

    const effectiveWard = turnOverrides?.ward ?? heroWard;
    const effectiveTurnImmunity = turnOverrides?.turnImmunity ?? heroTurnImmunity;
    const effectiveTimelineSkipTurns =
      turnOverrides?.timelineSkipTurns ?? enemyTimelineSkipTurns;
    const echoSpentThisTurn = Boolean(turnOverrides?.echoSpentThisTurn);
    const effectiveWindDodge = turnOverrides?.windDodgeTurns ?? windDodgeTurns;
    const effectiveMonkStance = turnOverrides?.monkStance ?? monkStance;
    const effectiveMonkStances =
      turnOverrides?.monkStances ??
      (ascensionId === 'monk_eight_limb' ? activeMonkStancesRef.current : [effectiveMonkStance]);
    const priorEnemyStatuses = turnOverrides?.preActionEnemyStatuses ?? enemyStatusList;
    const priorEnemyStatusIds = new Set(priorEnemyStatuses.map((s) => s.id));

    let runningEnemyHp = currentEnemyHp;
    let runningEnemyStatuses = [...currentEnemyStatusList];
    let runningHeroStatusList = [...currentHeroStatusList];
    let runningSummons = [...currentSummons];

    const baseTurnHeroStats = computeModifiedCombatStats(
      combatHeroStats,
      buildHeroModsWithSummonAuras(
        currentHeroStatMods,
        runningSummons,
        effectiveMonkStance,
        effectiveMonkStances
      )
    );
    let turnHeroStats =
      hero.archetype === 'warrior' && regionalMythicBonuses.warriorArmorToAtkPct > 0
        ? {
            ...baseTurnHeroStats,
            atk:
              baseTurnHeroStats.atk +
              Math.round(baseTurnHeroStats.def * (regionalMythicBonuses.warriorArmorToAtkPct / 100)),
          }
        : baseTurnHeroStats;
    if (ascensionId === 'warrior_berserker') {
      const turnMissingRatio = Math.max(
        0,
        Math.min(1, (hero.maxHp - currentHeroHp) / Math.max(1, hero.maxHp))
      );
      if (turnMissingRatio > 0) {
        turnHeroStats = {
          ...turnHeroStats,
          spd: Math.round(turnHeroStats.spd * (1 + 0.8 * turnMissingRatio)),
        };
      }
    }
    const liveImmortalEnrageStacks = raidStateRef.current
      ? raidStateRef.current.enrageStacks
      : immortalDef
        ? immortalEnrageStacksRef.current
        : 0;
    const raidTurnEnrageMult =
      liveImmortalEnrageStacks > 0 ? computeEnrageMultiplier(liveImmortalEnrageStacks) : 1;
    const raidTurnMissingHpMult = isRaidEncounter
      ? computeRaidMissingHpDamageMultiplier(
          runningEnemyHp,
          enemyTemplate.hp,
          enemyTemplate.tier,
          isInfiniteHpBoss
        )
      : 1;
    const liveImmortalPhase = immortalDef
      ? resolveImmortalSealPhase(
          Math.max(damageDealtRef.current, immortalAccumDmgRef.current),
          immortalDef.sealDamageThreshold
        )
      : null;
    const raidTurnPhaseMult = activeRaidPhase?.atkMult ?? liveImmortalPhase?.atkMult ?? 1;
    const liveDamagePushEsc = isInfiniteHpBoss
      ? computeDamagePushEscalation(
          turnNumber,
          Math.max(
            damageDealtRef.current,
            immortalAccumDmgRef.current,
            raidStateRef.current?.totalDamageDealt ?? 0
          )
        )
      : null;
    const damagePushTurnMult = liveDamagePushEsc?.totalMultiplier ?? 1;
    const raidTurnSpdBonus =
      (activeRaidPhase?.spdBonus ?? liveImmortalPhase?.spdBonus ?? 0) +
      (liveImmortalEnrageStacks > 0 ? computeEnrageSpdBonus(liveImmortalEnrageStacks) : 0);
    const turnEnemyStats = computeModifiedCombatStats(
      {
        atk: Math.round(
          enemyTemplate.atk *
            raidTurnPhaseMult *
            raidTurnEnrageMult *
            raidTurnMissingHpMult *
            damagePushTurnMult
        ),
        mag: Math.round(
          enemyTemplate.mag *
            raidTurnPhaseMult *
            raidTurnEnrageMult *
            raidTurnMissingHpMult *
            damagePushTurnMult
        ),
        def: enemyTemplate.def,
        spd: enemyTemplate.spd + (activeBossPhase?.spdBoost ?? 0) + raidTurnSpdBonus,
        crit: isMythicRaid ? 20 : isRaidEncounter || Boolean(immortalDef) ? 12 : 8,
      },
      currentEnemyStatMods
    );

    let runningHeroHpForTurn = currentHeroHp;
    let runningWardForTurn = effectiveWard;
    const activeWardSpellAbsorbPct =
      turnOverrides?.wardAbsorbPct ??
      (wardSpellTurnsRef.current > 0 ? wardSpellAbsorbPctRef.current : 0);
    const activeWardSpellTurns =
      turnOverrides?.wardAbsorbTurns ?? wardSpellTurnsRef.current;
    const tickWardSpellDuration = () => {
      const nextTurns = Math.max(0, activeWardSpellTurns - 1);
      wardSpellTurnsRef.current = nextTurns;
      setWardSpellTurns(nextTurns);
      if (nextTurns === 0) {
        wardSpellAbsorbPctRef.current = 0;
        setWardSpellAbsorbPct(0);
      }
    };
    const hasExistingEnemyDots = runningEnemyStatuses.some(
      (st) => STATUS_EFFECT_CATALOG[st.id].isDot && priorEnemyStatusIds.has(st.id)
    );

    // Readable sequential turn pacing:
    // Direct Damage (t=0) -> Existing DoT -> Pet -> Summons -> Enemy -> Next Hero Turn
    // Newly inflicted DoTs from this interaction are held until after the next interaction.
    const TURN_PACE_AFTER_DIRECT_MS = 1650;
    const TURN_PACE_AFTER_DOT_MS = 1350;
    const TURN_PACE_AFTER_PET_MS = 1350;
    const TURN_PACE_AFTER_SUMMON_MS = 1450;
    const TURN_PACE_AFTER_ENEMY_MS = 1650;
    const TURN_PACE_SKIP_TO_HERO_MS = 1400;

    const scheduleFinishTurnToHero = (
      applyTurnWardRegen: boolean,
      delayMs = TURN_PACE_AFTER_ENEMY_MS
    ) => {
      if (!applyTurnWardRegen) {
        if (!defeatResolvedRef.current) {
          finishTurnToHero(false);
        }
        return;
      }
      scheduleTurnStep(() => {
        if (!defeatResolvedRef.current && !victoryResolvedRef.current) {
          finishTurnToHero(true);
        }
      }, delayMs);
    };

    const scheduleNextAfterDot = () => {
      if (equippedPet && runningEnemyHp > 0) {
        scheduleTurnStep(runPetPhase, TURN_PACE_AFTER_DOT_MS);
      } else if (runningSummons.length > 0 && runningEnemyHp > 0) {
        scheduleTurnStep(runSummonPhase, TURN_PACE_AFTER_DOT_MS);
      } else {
        scheduleTurnStep(runEnemyPhase, TURN_PACE_AFTER_DOT_MS);
      }
    };

    const scheduleNextAfterPet = () => {
      if (runningSummons.length > 0 && runningEnemyHp > 0) {
        scheduleTurnStep(runSummonPhase, TURN_PACE_AFTER_PET_MS);
      } else {
        scheduleTurnStep(runEnemyPhase, TURN_PACE_AFTER_PET_MS);
      }
    };

    // 2. Existing DoT Phase (ticks ONLY DoTs that existed BEFORE this player interaction)
    function runExistingDotPhase() {
      let dotDamage = 0;
      const dotParts: string[] = [];
      const dotTickItems: { id: StatusEffectId; dmg: number; label: string; color: string }[] = [];
      const enemyStatusIds = runningEnemyStatuses.map((s) => s.id);
      for (const st of runningEnemyStatuses) {
        if (STATUS_EFFECT_CATALOG[st.id].isDot && priorEnemyStatusIds.has(st.id)) {
          let tick = computeStatusDotDamage(
            st.id,
            st.potencyLevel,
            enemyTemplate.hp,
            runningEnemyStatuses.length
          );
          const dotMod = computeStatusDotModifier(st.id, enemyStatusIds, activeWeather);
          let dotLineageMult = 1.0;
          if (lineageProf.statusDotPotencyBonusPct > 0) {
            dotLineageMult *= 1 + lineageProf.statusDotPotencyBonusPct / 100;
          }
          if (st.id === 'bleeding' && lineageProf.physicalBleedDmgBonusPct > 0) {
            dotLineageMult *= 1 + lineageProf.physicalBleedDmgBonusPct / 100;
          }
          if (st.id === 'bleeding' && (lineageProf.bloodMagicBonusPct ?? 0) > 0) {
            dotLineageMult *= 1 + (lineageProf.bloodMagicBonusPct ?? 0) / 100;
          }
          if (ascensionId === 'rogue_nightblade' && (st.id === 'bleeding' || st.id === 'venom')) {
            dotLineageMult *= 1.25;
          }
          const specDotMult = hasDotDetonation ? 1.35 : 1.0;
          const affixConstDotBonusPct =
            affixBonuses.bleedDotPct + (st.id === 'bleeding' ? astralBonuses.bleedTruePct : 0);
          const affixConstDotMult = affixConstDotBonusPct > 0 ? 1 + affixConstDotBonusPct / 100 : 1;
          tick = Math.max(
            1,
            Math.round(
              tick *
                dotMod.multiplier *
                dotLineageMult *
                specDotMult *
                affixConstDotMult *
                levelGapMods.heroOutgoingMult
            )
          );
          if (tick > 0) {
            dotDamage += tick;
            dotParts.push(
              `${STATUS_EFFECT_CATALOG[st.id].label} -${tick}${dotMod.note ? ` [${dotMod.note}]` : ''}`
            );
            dotTickItems.push({
              id: st.id,
              dmg: tick,
              label: STATUS_EFFECT_CATALOG[st.id].label,
              color: STATUS_EFFECT_CATALOG[st.id].colorHex,
            });
          }
        }
      }

      // Reaver Mage consumes enemy Bleed tick to charge the Reave Gauge
      if (
        ascensionId === 'blood_mage_reaver' &&
        runningEnemyStatuses.some((st) => st.id === 'bleeding' && priorEnemyStatusIds.has(st.id))
      ) {
        runningEnemyStatuses = runningEnemyStatuses.filter((st) => st.id !== 'bleeding');
        setEnemyStatusList(runningEnemyStatuses);
        const dotBleedReaveMult = 1 + (ascensionMasteryBonuses.mechanicPctByOrder[1] ?? 0) / 100;
        const dotBleedReaveGain = Math.round((hasUltraBloodReaver ? 70 : 35) * dotBleedReaveMult);
        const nextReave = syncReaveCharge(reaveChargeRef.current + dotBleedReaveGain);
        spawnPopup('hero', `BLEED SIPHON · REAVE ${nextReave}%`, '#DC2626');
      }

      if (dotDamage > 0) {
        const bleedTickDmg = dotTickItems
          .filter((dItem) => dItem.id === 'bleeding')
          .reduce((acc, dItem) => acc + dItem.dmg, 0);
        if (bleedTickDmg > 0) {
          const gainedW = grantHemorrhagicBloodWard(bleedTickDmg, 'BLEED BLOOD-WARD');
          if (gainedW > 0) {
            runningWardForTurn = heroWardRef.current;
          }
        }
        const dotResult = applyIncomingDamageToEnemy(dotDamage, runningEnemyHp, false, {
          allowEnemySummonIntercept: false,
        });
        runningEnemyHp = dotResult.nextEnemyHp;
        const firstDot = runningEnemyStatuses.find(
          (st) => STATUS_EFFECT_CATALOG[st.id].isDot && priorEnemyStatusIds.has(st.id)
        );
        const dotColor = firstDot ? STATUS_EFFECT_CATALOG[firstDot.id].colorHex : '#F59E0B';
        setEnemyHp(runningEnemyHp);
        setDamageDealt((d) => d + dotDamage);
        if (firstDot) {
          const enemyDotAudioProfile =
            firstDot.id === 'bleeding'
              ? 'bleed'
              : firstDot.id === 'burning'
                ? 'fire'
                : firstDot.id === 'venom'
                  ? 'poison'
                  : firstDot.id === 'cursed'
                    ? 'shadow'
                    : 'physical';
          combatAudio.playProfile(enemyDotAudioProfile, { volumeScale: 0.72 });
        }
        triggerEnemyAnim('status-tick', dotColor, 500);
        spawnCombatFx(
          'enemy',
          'status',
          dotColor,
          undefined,
          dotTickItems.map((item) => ({
            text: `${item.label} -${item.dmg}`,
            color: item.color,
            popupKind: 'status' as const,
            statusIds: [item.id],
          }))
        );
        appendLog({
          kind: 'status',
          action: 'Status Attrition',
          damage: dotDamage,
          damageType: getStatusDamageType(firstDot?.id),
          detail: `${enemyTemplate.name} takes ${dotDamage} DoT damage (${dotParts.join(' · ')}).`,
        });
        if (
          isCrimsonLord &&
          bleedTickDmg > 0 &&
          lastCrimsonDetonationTurnRef.current !== turnNumberRef.current
        ) {
          const dotBleedAbs = absorbBleedIntoCrimsonBloodWard({
            bleedDamage: bleedTickDmg,
            source: 'enemy_bleed',
            sourceLabel: 'Enemy Bleed DoT',
            currentWard: runningWardForTurn,
            currentEnemyHp: runningEnemyHp,
            currentEnemyStatuses: runningEnemyStatuses,
            currentHeroStatuses: runningHeroStatusList,
          });
          runningWardForTurn = dotBleedAbs.nextWard;
          runningEnemyHp = dotBleedAbs.nextEnemyHp;
          runningEnemyStatuses = dotBleedAbs.nextEnemyStatuses;
          runningHeroStatusList = dotBleedAbs.nextHeroStatuses;
        }
        if (hasDotDetonation && dotTickItems.length > 0) {
          if (hero.archetype === 'blood_mage') {
            const catWard = Math.max(3, Math.round(maxHeroWard * 0.04 * dotTickItems.length));
            runningWardForTurn = clampHeroWardForCap(runningWardForTurn + catWard, runningWardForTurn);
            heroWardRef.current = runningWardForTurn;
            setHeroWard(runningWardForTurn);
            spawnPopup('hero', `+${catWard} CATALYST WARD`, '#FB923C');
          } else {
            const catRes =
              hero.archetype === 'rogue'
                ? 1
                : Math.max(2, Math.round(maxHeroResource * 0.06 * dotTickItems.length));
            setHeroResource((r) => Math.min(maxHeroResource, r + catRes));
            spawnPopup('hero', `+${catRes} ${getActiveResourceUnitLabel(hero.archetype)}`, '#FB923C');
          }
        }
      }

      if (runningEnemyHp <= 0) {
        scheduleVictoryAfterAnimation(
          `${enemyTemplate.name} succumbed to status attrition.`,
          Math.max(killDelayMs, 1100)
        );
        return;
      }

      scheduleNextAfterDot();
    }

    // 3. Autonomous Invulnerable Pet Phase (runs after Direct Damage & Existing DoTs, before Summons)
    function runPetPhase() {
      setTurnActor('pet');

      // 0A. Invulnerable Pet Action (adopts hero base stats + live T. buffs, +50% Ghost synergy for Shadowmancer)
      if (equippedPet && runningEnemyHp > 0) {
        if (petVolleyTimerRef.current) window.clearTimeout(petVolleyTimerRef.current);
        setPetVolleyActive(true);
        const petElVis = ELEMENT_VISUALS[equippedPet.element];
        vfxCanvasRef.current?.emitUnitAction({
          actor: 'heroPet',
          kind: 'physical-attack',
          color: petElVis.accentHex,
        });
        if (equippedPet.element !== 'physical' && perfSettings.vfxQuality !== 'minimal') {
          vfxCanvasRef.current?.emitProjectile({
            direction: 'to-enemy',
            element: equippedPet.element,
            color: petElVis.accentHex,
            fromSlot: 'heroPet',
          });
        }
        petVolleyTimerRef.current = window.setTimeout(() => {
          setPetVolleyActive(false);
        }, 440);

        const petValues = computePetCombatValues(
          equippedPet,
          { ...turnHeroStats, maxHp: hero.maxHp },
          maxHeroWard,
          hero.archetype
        );
        const runningIds = runningEnemyStatuses.map((s) => s.id);
        const defMit = enemyDefShred ? turnEnemyStats.def * 0.18 : turnEnemyStats.def * 0.28;
        let petDmg =
          petValues.attackPowerPct > 0
            ? Math.max(
                Math.max(3, Math.round(levelGapMods.minChipFloor * 0.65)),
                Math.round(petValues.estimatedHitDamage - defMit * 0.85)
              )
            : 0;
        const petNotes: string[] = [];
        if (petDmg > 0) {
          const statusElMod = computeStatusElementDamageModifier(runningIds, equippedPet.element);
          petDmg = Math.max(1, Math.round(petDmg * statusElMod.multiplier));
          const petElAff = resolveEnemyElementMultiplier(
            enemyTemplate,
            [equippedPet.element],
            1.2,
            ascensionId === 'monk_astral'
          );
          if (petElAff.outcome === 'immune') {
            petDmg = 0;
            petNotes.push(`${petElVis.shortLabel} Immune`);
          } else {
            if (petElAff.multiplier !== 1) {
              petDmg = Math.max(1, Math.round(petDmg * petElAff.multiplier));
              if (petElAff.outcome === 'resisted') {
                petNotes.push(`${petElVis.shortLabel} Resisted`);
              }
            }
            petDmg = applyWeatherElementMultiplier(petDmg, equippedPet.element, activeWeather);
            if (
              equippedPet.element !== 'physical' &&
              enemyElemResistRef.current > 0 &&
              ascensionId !== 'monk_astral'
            ) {
              petDmg = Math.max(1, Math.round(petDmg * 0.65));
            }
            const petPowerBoostMult =
              (1 + (affixBonuses.minionPowerPct + astralBonuses.summonPowerPct) / 100) *
              (astralBonuses.hasAvatarOfTheSwarm ? 2.2 : 1);
            petDmg = Math.max(1, Math.round(petDmg * petPowerBoostMult * levelGapMods.heroOutgoingMult));
          }
        }

        const petReaction =
          petDmg > 0 ? checkSynergyReaction(runningIds, equippedPet.element) : null;
        if (petReaction) {
          const synMult = Math.max(1.22, petReaction.bonusMultiplier * 0.78);
          petDmg = Math.max(2, Math.round(petDmg * synMult));
          if (petReaction.consumesStatus !== false) {
            runningEnemyStatuses = runningEnemyStatuses.filter(
              (s) => s.id !== petReaction.requiredStatus
            );
          }
        }

        const petCritChance = Math.min(
          90,
          Math.max(
            5,
            Math.round(
              turnHeroStats.crit * 0.55 +
                astralBonuses.summonCritAdd +
                (soulTetherTurnsRef.current > 0 ? 25 : 0)
            )
          )
        );
        const petIsCrit = petDmg > 0 && Math.random() * 100 < petCritChance;
        if (petIsCrit) {
          petDmg = Math.round(petDmg * 1.5);
          triggerCritScreenShake(petDmg, true, petElVis.accentHex, false);
        }
        const petExtraSpeedChance = Math.min(
          1,
          (astralBonuses.hasAvatarOfTheSwarm ? 0.5 : 0) + astralBonuses.summonSpdPct / 100
        );
        if (petDmg > 0 && petExtraSpeedChance > 0 && Math.random() < petExtraSpeedChance) {
          const frenzyBonus = Math.max(2, Math.round(petDmg * 0.6));
          petDmg += frenzyBonus;
          petNotes.push(astralBonuses.hasAvatarOfTheSwarm ? 'Swarm +50% Spd' : 'Swift Strike');
        }

        if (petValues.synergyActive) {
          petNotes.push('Ghost +50%');
        }

        if (petValues.tempBuff) {
          const nextWithPetMod = upsertStatModifier(currentHeroStatMods, {
            id: `pet_tbuff_${equippedPet.id}`,
            target: 'self',
            stat: petValues.tempBuff.stat,
            direction: 'up',
            durationType: 'temp',
            pct: petValues.tempBuff.pct,
            turns: petValues.tempBuff.turns,
          });
          setHeroStatMods(nextWithPetMod);
          currentHeroStatMods = nextWithPetMod;
          petNotes.push(
            `T.+${petValues.tempBuff.pct}% ${petValues.tempBuff.stat.toUpperCase()} (${petValues.tempBuff.turns}T)`
          );
        }

        if (petValues.enemyDebuff) {
          const nextEnemyDebuffed = upsertStatModifier(currentEnemyStatMods, {
            id: `pet_debuff_${equippedPet.id}`,
            target: 'enemy',
            stat: petValues.enemyDebuff.stat,
            direction: 'down',
            durationType: 'temp',
            pct: petValues.enemyDebuff.pct,
            turns: petValues.enemyDebuff.turns,
          });
          setEnemyStatMods(nextEnemyDebuffed);
          currentEnemyStatMods = nextEnemyDebuffed;
          petNotes.push(
            `-${petValues.enemyDebuff.pct}% Enemy ${petValues.enemyDebuff.stat.toUpperCase()}`
          );
        }

        if (petValues.wardPerTurnAmount > 0) {
          runningWardForTurn = clampHeroWardForCap(runningWardForTurn + petValues.wardPerTurnAmount, runningWardForTurn);
          setHeroWard(runningWardForTurn);
          petNotes.push(`+${petValues.wardPerTurnAmount} Ward`);
        }

        if (petValues.healPerTurnAmount > 0 && !astralBonuses.hasHemorrhagicPact) {
          const petHealRes = applyHeroHealWithCrimson(
            runningHeroHpForTurn,
            petValues.healPerTurnAmount,
            runningWardForTurn
          );
          runningHeroHpForTurn = petHealRes.nextHp;
          runningWardForTurn = petHealRes.nextWard;
          setHeroHp(runningHeroHpForTurn);
          if (petHealRes.overheal > 0) {
            heroWardRef.current = runningWardForTurn;
            setHeroWard(runningWardForTurn);
            spawnPopup('hero', `+${petHealRes.overheal} BLOOD-WARD`, '#FB7185');
          }
          spawnPopup('hero', `+${petValues.healPerTurnAmount} PET MEND`, '#10B981');
          petNotes.push(`+${petValues.healPerTurnAmount} HP`);
        }

        let petAppliedStatus: StatusEffectId | null = null;
        if (
          equippedPet.statusOnHit &&
          Math.random() <
            Math.min(1, equippedPet.statusOnHit.chance + lineageProf.statusChanceBonusPct / 100) *
              (1 - levelGapMods.statusResistPenalty)
        ) {
          const nextPetStatuses = applyEnemyStatus(runningEnemyStatuses, equippedPet.statusOnHit.id);
          if (nextPetStatuses !== runningEnemyStatuses) {
            runningEnemyStatuses = nextPetStatuses;
            petAppliedStatus = equippedPet.statusOnHit.id;
            petNotes.push(`+${STATUS_EFFECT_CATALOG[equippedPet.statusOnHit.id].label}`);
          }
        }

        if (hero.archetype === 'shadowmancer' && equippedPet.petType === 'ghost' && hero.tier >= 2) {
          setHeroResource((r) => Math.min(maxHeroResource, r + 12));
          petNotes.push('+12 Focus');
        }

        if (petDmg > 0) {
          const petHitRes = applyIncomingDamageToEnemy(petDmg, runningEnemyHp);
          runningEnemyHp = petHitRes.nextEnemyHp;
          setEnemyHp(runningEnemyHp);
          setDamageDealt((d) => d + petDmg);
          if (hasSummonLeech) {
            const petLeechHeal = Math.max(2, Math.round(petDmg * 0.12));
            const petLeechRes = applyHeroHealWithCrimson(
              runningHeroHpForTurn,
              petLeechHeal,
              runningWardForTurn
            );
            runningHeroHpForTurn = petLeechRes.nextHp;
            runningWardForTurn = petLeechRes.nextWard;
            setHeroHp(runningHeroHpForTurn);
            if (petLeechRes.overheal > 0) {
              heroWardRef.current = runningWardForTurn;
              setHeroWard(runningWardForTurn);
            }
            spawnPopup('hero', `+${petLeechHeal} BOND LEECH`, '#2DD4BF');
          }
        }
        setEnemyStatusList(runningEnemyStatuses);

        if (petReaction) {
          setSynergiesTriggered((c) => c + 1);
          soundFx.playSynergy();
          spawnCombatFx('enemy', 'synergy', petReaction.accentHex, equippedPet.element, {
            text: `${equippedPetName.toUpperCase()} ${petReaction.name.toUpperCase()} -${petDmg}`,
            color: petReaction.accentHex,
            popupKind: 'synergy',
          });
        } else if (petDmg > 0) {
          spawnCombatFx('enemy', 'magic', petElVis.accentHex, equippedPet.element, {
            text: `${equippedPetName.toUpperCase()} -${petDmg}${petIsCrit ? ' CRIT!' : ''}`,
            color: petElVis.accentHex,
            popupKind: petIsCrit ? 'crit' : 'damage',
          });
        }
        if (petAppliedStatus) {
          const petStColor = STATUS_EFFECT_CATALOG[petAppliedStatus].colorHex;
          spawnCombatFx('enemy', 'status', petStColor, undefined, {
            text: STATUS_EFFECT_CATALOG[petAppliedStatus].label.toUpperCase(),
            color: petStColor,
            popupKind: 'status',
            statusIds: [petAppliedStatus],
          });
        }

        appendLog({
          kind: petReaction ? 'synergy' : 'hero',
          action: `${equippedPetName} (Pet)`,
          synergyName: petReaction?.name,
          synergyAccent: petReaction?.accentHex,
          damage: petDmg > 0 ? petDmg : undefined,
          damageType: equippedPet.element,
          isCrit: petIsCrit,
          detail: `${equippedPetName} [${PET_TYPE_META[equippedPet.petType].label}${petValues.synergyActive ? ' · +50% Shadowmancer' : ''}] ${petDmg > 0 ? `strikes for ${petDmg}${petIsCrit ? ' CRIT!' : ''}` : 'assists'}${petNotes.length ? ` (${petNotes.join(' · ')})` : ''}.`,
        });

        if (runningEnemyHp <= 0) {
          scheduleVictoryAfterAnimation(
            `${enemyTemplate.name} felled by ${equippedPetName} in ${turnNumber} turn${turnNumber === 1 ? '' : 's'}!`,
            Math.max(killDelayMs, 1100)
          );
          return;
        }
      }

      scheduleNextAfterPet();
    }

    // 4. Autonomous Summon Companion Battlefield Volley (runs after Pet damage, before Enemy turn)
    function runSummonPhase() {
      if (runningSummons.length <= 0 || runningEnemyHp <= 0) {
        runEnemyPhase();
        return;
      }
      setTurnActor('summons');
      if (summonVolleyTimerRef.current) window.clearTimeout(summonVolleyTimerRef.current);
      setSummonVolleyActive(true);
      const leadSummonEl = runningSummons[0].element;
      const leadSummonCol = ELEMENT_VISUALS[leadSummonEl].accentHex;
      vfxCanvasRef.current?.emitUnitAction({
        actor: 'heroSummon',
        kind: 'physical-attack',
        color: leadSummonCol,
      });
      if (leadSummonEl !== 'physical' && perfSettings.vfxQuality !== 'minimal') {
        vfxCanvasRef.current?.emitProjectile({
          direction: 'to-enemy',
          element: leadSummonEl,
          color: leadSummonCol,
          fromSlot: 'heroSummon',
        });
      }
      summonVolleyTimerRef.current = window.setTimeout(() => {
        setSummonVolleyActive(false);
      }, 420);

      let totalVolleyDmg = 0;
      let totalVolleyHeal = 0;
      let totalVolleyWardGain = 0;
      let totalVolleyComboGain = 0;
      let volleyHadCrit = false;
      let highestCritVolleyDmg = 0;
      let triggeredVolleyReaction: SynergyReaction | null = null;
      const appliedVolleyStatuses: StatusEffectId[] = [];
      const hitSummaries: string[] = [];
      let nextHeroModsAfterVolley = [...currentHeroStatMods];
      let hasEcholocationCritUp = nextHeroModsAfterVolley.some(
        (m) => m.id === 'temp_crit_up' && m.turnsLeft > 0
      );
      let echolocationPopupShown = false;
      const passivePackCritBonus = runningSummons.reduce(
        (acc, s) => acc + (s.summonCritBonusPct ?? 0),
        0
      );
      const baseSummonStat = Math.max(turnHeroStats.atk, turnHeroStats.mag);
      const ghostBuffScale = 1;

      for (const comp of runningSummons) {
        const runningIds = runningEnemyStatuses.map((s) => s.id);
        let chosenAi: SummonAiSkillSpec | undefined;
        if (comp.aiToolkit && comp.aiToolkit.length > 0) {
          const bossLow = runningEnemyHp <= enemyTemplate.hp * 0.35;
          const heroInDanger =
            runningHeroHpForTurn < hero.maxHp * 0.55 || runningWardForTurn < maxHeroWard * 0.25;
          const critOneUpSkill = comp.aiToolkit.find((sk) => sk.critOneUpAllSummonsAndHero);
          const execSkill = comp.aiToolkit.find((sk) => sk.roleTag === 'execute');
          const bolsterSkill = comp.aiToolkit.find((sk) => sk.roleTag === 'bolster');
          const needsGhostBolster = Boolean(
            bolsterSkill &&
              ((bolsterSkill.selfBuffStatMod &&
                !nextHeroModsAfterVolley.some(
                  (m) => m.id === bolsterSkill.selfBuffStatMod?.id && m.turnsLeft > 0
                )) ||
                (bolsterSkill.grantComboStacks && shadowComboStacks < 4))
          );
          const detonateSkill = comp.aiToolkit.find(
            (sk) =>
              sk.roleTag === 'detonate' &&
              Boolean(checkSynergyReaction(runningIds, sk.elementOverride ?? comp.element))
          );
          const afflictSkill = comp.aiToolkit.find(
            (sk) => sk.roleTag === 'afflict' && sk.bonusStatus && !runningIds.includes(sk.bonusStatus)
          );
          const assaultSkill = comp.aiToolkit.find((sk) => sk.roleTag === 'assault');

          if (critOneUpSkill && !hasEcholocationCritUp) chosenAi = critOneUpSkill;
          else if (needsGhostBolster && bolsterSkill) chosenAi = bolsterSkill;
          else if (bossLow && execSkill) chosenAi = execSkill;
          else if (heroInDanger && bolsterSkill && !critOneUpSkill) chosenAi = bolsterSkill;
          else if (detonateSkill) chosenAi = detonateSkill;
          else if (afflictSkill) chosenAi = afflictSkill;
          else chosenAi = assaultSkill ?? comp.aiToolkit[0];
        }

        const aiMult = chosenAi?.powerMult ?? 1.0;
        const strikeElement = chosenAi?.elementOverride ?? comp.element;
        const defMit = enemyDefShred ? turnEnemyStats.def * 0.1 : turnEnemyStats.def * 0.16;
        const summonGearMult =
          (1 +
            (regionalMythicBonuses.summonPowerPct +
              affixBonuses.minionPowerPct +
              astralBonuses.summonPowerPct +
              ascensionMasteryBonuses.summonPowerPct) /
              100) *
          (astralBonuses.hasAvatarOfTheSwarm ? 2.2 : 1);
        const isNecroAbomination =
          ascensionId === 'shadowmancer_necro_sovereign' && comp.specId === 'abyssal_abomination';
        const effectiveCompBaseStat = isNecroAbomination
          ? Math.max(baseSummonStat, turnHeroStats.atk + turnHeroStats.mag)
          : baseSummonStat;
        const wardenCompanionScalar = hero.archetype === 'warden' ? 1.25 : 1.0;
        let cDmg =
          aiMult > 0
            ? Math.max(
                Math.max(5, levelGapMods.minChipFloor),
                Math.round(
                  effectiveCompBaseStat *
                    comp.powerMultiplier *
                    aiMult *
                    summonGearMult *
                    wardenCompanionScalar *
                    2.45 -
                    defMit
                )
              )
            : 0;
        const extraNotes: string[] = [];
        if (cDmg > 0) {
          const statusElMod = computeStatusElementDamageModifier(runningIds, strikeElement);
          cDmg = Math.max(1, Math.round(cDmg * statusElMod.multiplier));
          const compElAff = resolveEnemyElementMultiplier(
            enemyTemplate,
            [strikeElement],
            1.2,
            ascensionId === 'monk_astral'
          );
          if (compElAff.outcome === 'immune') {
            cDmg = 0;
            extraNotes.push('IMMUNE');
          } else {
            if (compElAff.multiplier !== 1) {
              cDmg = Math.max(1, Math.round(cDmg * compElAff.multiplier));
              if (compElAff.outcome === 'resisted') {
                extraNotes.push('Resisted');
              }
            }
            cDmg = applyWeatherElementMultiplier(cDmg, strikeElement, activeWeather);
            if (
              strikeElement !== 'physical' &&
              enemyElemResistRef.current > 0 &&
              ascensionId !== 'monk_astral'
            ) {
              cDmg = Math.max(1, Math.round(cDmg * 0.65));
            }
            cDmg = Math.max(1, Math.round(cDmg * levelGapMods.heroOutgoingMult));
          }
        }

        const compReaction = cDmg > 0 ? checkSynergyReaction(runningIds, strikeElement) : null;
        if (compReaction) {
          const synMult = Math.max(1.22, compReaction.bonusMultiplier * 0.78);
          cDmg = Math.max(2, Math.round(cDmg * synMult));
          if (compReaction.consumesStatus !== false) {
            runningEnemyStatuses = runningEnemyStatuses.filter(
              (s) => s.id !== compReaction.requiredStatus
            );
          }
          triggeredVolleyReaction = compReaction;
        }

        const compBloodMult =
          hero.archetype === 'blood_mage' && comp.element === 'blood'
            ? 1 + (lineageProf.bloodMagicBonusPct ?? 25) / 100
            : 1.0;

        if (chosenAi?.critOneUpAllSummonsAndHero) {
          nextHeroModsAfterVolley = upsertStatModifier(nextHeroModsAfterVolley, {
            id: 'temp_crit_up',
            target: 'self',
            stat: 'crit',
            direction: 'up',
            durationType: 'temp',
            pct: 15,
            turns: 3,
          });
          setHeroStatMods(nextHeroModsAfterVolley);
          currentHeroStatMods = nextHeroModsAfterVolley;
          hasEcholocationCritUp = true;
          extraNotes.push('+15% CRIT (All Summons & Hero)');
          if (!echolocationPopupShown) {
            echolocationPopupShown = true;
            spawnPopup('hero', 'ECHOLOCATION +15% CRIT ↑', '#10B981');
          }
        }

        if (chosenAi?.selfBuffStatMod) {
          const scaledGhostMod =
            ghostBuffScale > 1
              ? {
                  ...chosenAi.selfBuffStatMod,
                  pct: Math.round(chosenAi.selfBuffStatMod.pct * ghostBuffScale),
                }
              : chosenAi.selfBuffStatMod;
          nextHeroModsAfterVolley = upsertStatModifier(nextHeroModsAfterVolley, scaledGhostMod);
          setHeroStatMods(nextHeroModsAfterVolley);
          currentHeroStatMods = nextHeroModsAfterVolley;
          extraNotes.push(formatStatModifierBadgeText(scaledGhostMod));
          if (hero.archetype === 'shadowmancer' && hero.tier >= 2) {
            setHeroResource((r) => Math.min(maxHeroResource, r + 12));
            extraNotes.push('+12 Focus');
          }
        }

        if (chosenAi?.grantComboStacks && chosenAi.grantComboStacks > 0) {
          totalVolleyComboGain += chosenAi.grantComboStacks;
          extraNotes.push(`+${chosenAi.grantComboStacks} Combo`);
        }

        const effectiveSummonCritChance = Math.min(
          92,
          Math.max(
            5,
            Math.round(
              turnHeroStats.crit * 0.5 +
                passivePackCritBonus +
                astralBonuses.summonCritAdd +
                (soulTetherTurnsRef.current > 0 ? 25 : 0) +
                (hasEcholocationCritUp ? 15 : 0)
            )
          )
        );
        const compIsCrit = cDmg > 0 && Math.random() * 100 < effectiveSummonCritChance;
        if (compIsCrit) {
          cDmg = Math.round(cDmg * 1.65);
          volleyHadCrit = true;
          highestCritVolleyDmg = Math.max(highestCritVolleyDmg, cDmg);
        }
        const compExtraSpeedChance = Math.min(
          1,
          (astralBonuses.hasAvatarOfTheSwarm ? 0.5 : 0) + astralBonuses.summonSpdPct / 100
        );
        if (cDmg > 0 && compExtraSpeedChance > 0 && Math.random() < compExtraSpeedChance) {
          const extraSwarmHit = Math.max(2, Math.round(cDmg * 0.6));
          cDmg += extraSwarmHit;
          extraNotes.push(astralBonuses.hasAvatarOfTheSwarm ? 'Swarm +50% Spd' : 'Swift Hit');
        }

        if (chosenAi?.syphonTargetHpPct && chosenAi.syphonTargetHpPct > 0) {
          const remainingForSyphon = Math.max(0, runningEnemyHp - totalVolleyDmg);
          const rawSyphon = Math.max(10, Math.round(remainingForSyphon * chosenAi.syphonTargetHpPct));
          const cappedSyphon = isRaidEncounter
            ? Math.min(rawSyphon, Math.max(20, Math.round(hero.maxHp * 1.25)))
            : rawSyphon;
          const syphonDrainDmg = Math.max(8, Math.round(cappedSyphon * compBloodMult));
          cDmg += syphonDrainDmg;
          if (!astralBonuses.hasHemorrhagicPact) {
            totalVolleyHeal += syphonDrainDmg;
            runningHeroHpForTurn = Math.min(effectiveHeroMaxHp, runningHeroHpForTurn + syphonDrainDmg);
            extraNotes.push(`Syphon +${syphonDrainDmg}HP`);
          }
        }

        if (ascensionId === 'shadowmancer_necro_sovereign' && (aiMult > 0 || cDmg > 0) && !astralBonuses.hasHemorrhagicPact) {
          const bossSuppMult = isBossWithRaidMechanics
            ? Math.max(0.25, 1 - computeBossHealWardSuppressionPct(turnNumberRef.current) / 100)
            : 1;
          const maxVolleySiphonCap = Math.max(8, Math.round(effectiveHeroMaxHp * 0.1 * bossSuppMult));
          const remainingCap = Math.max(0, maxVolleySiphonCap - totalVolleyHeal);
          const necroSiphonHp = Math.min(
            remainingCap,
            Math.max(2, Math.round(effectiveHeroMaxHp * 0.02 * bossSuppMult))
          );
          if (necroSiphonHp > 0) {
            totalVolleyHeal += necroSiphonHp;
            runningHeroHpForTurn = Math.min(effectiveHeroMaxHp, runningHeroHpForTurn + necroSiphonHp);
            extraNotes.push(`Sovereign Siphon +${necroSiphonHp}HP`);
          }
        }

        if (chosenAi?.healHeroPct && chosenAi.healHeroPct > 0 && !astralBonuses.hasHemorrhagicPact) {
          const hAmt = Math.max(
            6,
            Math.round(effectiveHeroMaxHp * chosenAi.healHeroPct * compBloodMult * (comp.specId.startsWith('ghost_') ? ghostBuffScale : 1))
          );
          totalVolleyHeal += hAmt;
          runningHeroHpForTurn = Math.min(effectiveHeroMaxHp, runningHeroHpForTurn + hAmt);
          extraNotes.push(`+${hAmt}HP`);
        }
        if (!isWardForbidden && maxHeroWard > 0 && chosenAi?.wardGainPct && chosenAi.wardGainPct > 0) {
          const wAmt = Math.max(
            4,
            Math.round(maxHeroWard * chosenAi.wardGainPct * compBloodMult * (comp.specId.startsWith('ghost_') ? ghostBuffScale : 1))
          );
          totalVolleyWardGain += wAmt;
          runningWardForTurn = clampHeroWardForCap(runningWardForTurn + wAmt, runningWardForTurn);
          extraNotes.push(`+${wAmt}W`);
        }
        if (chosenAi?.bonusStatus) {
          const nextCompStatuses = applyEnemyStatus(runningEnemyStatuses, chosenAi.bonusStatus);
          if (nextCompStatuses !== runningEnemyStatuses) {
            runningEnemyStatuses = nextCompStatuses;
            if (!appliedVolleyStatuses.includes(chosenAi.bonusStatus)) {
              appliedVolleyStatuses.push(chosenAi.bonusStatus);
            }
            extraNotes.push(`+${STATUS_EFFECT_CATALOG[chosenAi.bonusStatus].label}`);
          }
        } else if (
          cDmg > 0 &&
          comp.statusOnHit &&
          Math.random() <
            Math.min(1, comp.statusOnHit.chance + lineageProf.statusChanceBonusPct / 100) *
              (1 - levelGapMods.statusResistPenalty)
        ) {
          const nextCompStatuses = applyEnemyStatus(runningEnemyStatuses, comp.statusOnHit.id);
          if (nextCompStatuses !== runningEnemyStatuses) {
            runningEnemyStatuses = nextCompStatuses;
            if (!appliedVolleyStatuses.includes(comp.statusOnHit.id)) {
              appliedVolleyStatuses.push(comp.statusOnHit.id);
            }
            extraNotes.push(`+${STATUS_EFFECT_CATALOG[comp.statusOnHit.id].label}`);
          }
        }

        totalVolleyDmg += cDmg;
        const skillTag = chosenAi ? ` [${chosenAi.name}]` : '';
        hitSummaries.push(
          `${comp.name}${skillTag}${cDmg > 0 ? ` -${cDmg}${compIsCrit ? ' CRIT!' : ''}` : ''}${extraNotes.length ? ` ${extraNotes.join(' ')}` : ''}`
        );
      }

      if (totalVolleyHeal > 0) {
        setHeroHp(runningHeroHpForTurn);
        spawnPopup('hero', `+${totalVolleyHeal} SYPHON HEAL`, '#10B981');
      }
      if (totalVolleyWardGain > 0) {
        heroWardRef.current = runningWardForTurn;
        setHeroWard(runningWardForTurn);
      }
      if (totalVolleyComboGain > 0) {
        setShadowComboStacks((prev) => Math.min(5, prev + totalVolleyComboGain));
        spawnPopup('hero', `+${totalVolleyComboGain} SHADOW COMBO`, '#A78BFA');
      }

      const volleyResult = applyIncomingDamageToEnemy(totalVolleyDmg, runningEnemyHp);
      runningEnemyHp = volleyResult.nextEnemyHp;
      setEnemyHp(runningEnemyHp);
      setEnemyStatusList(runningEnemyStatuses);
      setDamageDealt((d) => d + totalVolleyDmg);
      if (hasSummonLeech && totalVolleyDmg > 0) {
        const packLeech = Math.max(3, Math.round(totalVolleyDmg * 0.12));
        const packLeechRes = applyHeroHealWithCrimson(
          runningHeroHpForTurn,
          packLeech,
          runningWardForTurn
        );
        runningHeroHpForTurn = packLeechRes.nextHp;
        runningWardForTurn = packLeechRes.nextWard;
        setHeroHp(runningHeroHpForTurn);
        if (packLeechRes.overheal > 0) {
          heroWardRef.current = runningWardForTurn;
          setHeroWard(runningWardForTurn);
        }
        spawnPopup('hero', `+${packLeech} PACK LEECH`, '#2DD4BF');
      }

      if (hero.archetype === 'warden') {
        const bondGain = runningSummons.length * 6;
        setHeroResource((r) => Math.min(maxHeroResource, r + bondGain));
      }

      const leadColor = triggeredVolleyReaction
        ? triggeredVolleyReaction.accentHex
        : ELEMENT_VISUALS[runningSummons[0].element].accentHex;
      if (volleyHadCrit) {
        triggerCritScreenShake(Math.max(highestCritVolleyDmg, totalVolleyDmg), true, leadColor, false);
      }

      if (triggeredVolleyReaction) {
        setSynergiesTriggered((c) => c + 1);
        soundFx.playSynergy();
        spawnCombatFx('enemy', 'synergy', leadColor, triggeredVolleyReaction.triggerElement, {
          text: `PACK ${triggeredVolleyReaction.name.toUpperCase()} -${totalVolleyDmg}`,
          color: leadColor,
          popupKind: 'synergy',
        });
        appendLog({
          kind: 'synergy',
          action: 'Companion Volley',
          synergyName: triggeredVolleyReaction.name,
          synergyAccent: triggeredVolleyReaction.accentHex,
          damage: totalVolleyDmg,
          damageType: triggeredVolleyReaction.triggerElement,
          isCrit: volleyHadCrit,
          detail: `Companions detonate ${triggeredVolleyReaction.name} for ${totalVolleyDmg} dmg (${hitSummaries.join(' · ')})!`,
        });
      } else {
        spawnCombatFx('enemy', 'physical', leadColor, runningSummons[0]?.element ?? 'physical', {
          text: `PACK -${totalVolleyDmg}${volleyHadCrit ? ' CRIT!' : ''}`,
          color: leadColor,
          popupKind: volleyHadCrit ? 'crit' : 'damage',
        });
        appendLog({
          kind: 'hero',
          action: 'Companion Volley',
          damage: totalVolleyDmg,
          damageType: runningSummons[0]?.element ?? 'physical',
          isCrit: volleyHadCrit,
          detail: `Active companions execute AI matrix for ${totalVolleyDmg} dmg (${hitSummaries.join(' · ')})!`,
        });
      }
      if (appliedVolleyStatuses.length > 0) {
        const firstPackStColor = STATUS_EFFECT_CATALOG[appliedVolleyStatuses[0]].colorHex;
        spawnCombatFx(
          'enemy',
          'status',
          firstPackStColor,
          undefined,
          appliedVolleyStatuses.map((stId) => ({
            text: STATUS_EFFECT_CATALOG[stId].label.toUpperCase(),
            color: STATUS_EFFECT_CATALOG[stId].colorHex,
            popupKind: 'status' as const,
            statusIds: [stId],
          }))
        );
      }

      // Summons remain on the battlefield once summoned and only despawn when slain.
      setActiveSummons(runningSummons);

      if (runningEnemyHp <= 0) {
        scheduleVictoryAfterAnimation(
          `${enemyTemplate.name} felled by ${hero.name}'s companion pack in ${turnNumber} turn${turnNumber === 1 ? '' : 's'}!`,
          Math.max(killDelayMs, 1100)
        );
        return;
      }

      scheduleTurnStep(runEnemyPhase, TURN_PACE_AFTER_SUMMON_MS);
    }

    // 5. Enemy Turn Phase (newly inflicted DoTs from Hero/Pet/Summons stay at full turns until next interaction)
    function runEnemyPhase() {
      currentEnemyHp = runningEnemyHp;
      currentEnemyStatusList = runningEnemyStatuses;
      let nextEnemyHp = currentEnemyHp;
      setTurnActor('enemy');

      const finalizeTurnEndMods = (
        appliedSilenceThisTurn = false,
        appliedKelpAegisThisTurn = false
      ) => {
        const { next: nextEnemyMods } = decrementTempStatModifiers(currentEnemyStatMods);
        const { next: nextHeroMods } = decrementTempStatModifiers(currentHeroStatMods);
        setEnemyStatMods(nextEnemyMods);
        setHeroStatMods(nextHeroMods);
        if (!appliedSilenceThisTurn) {
          setHeroEchoSilencedTurns((s) => Math.max(0, s - 1));
        }
        if (!appliedKelpAegisThisTurn && enemyElemResistRef.current > 0) {
          syncEnemyElemResistTurns(enemyElemResistRef.current - 1);
        }
        // Tick down Sword-Dancer turn-based buffs & debuffs cleanly
        if (hero.archetype === 'sword_dancer' || enemyAccPenaltyTurnsRef.current > 0) {
          if (bladeOrbitTurnsRef.current > 0) {
            const next = Math.max(0, bladeOrbitTurnsRef.current - 1);
            bladeOrbitTurnsRef.current = next;
            setBladeOrbitTurns(next);
          }
          if (bladeHymnTurnsRef.current > 0) {
            const next = Math.max(0, bladeHymnTurnsRef.current - 1);
            bladeHymnTurnsRef.current = next;
            setBladeHymnTurns(next);
          }
          if (starEdgeTurnsRef.current > 0) {
            const next = Math.max(0, starEdgeTurnsRef.current - 1);
            starEdgeTurnsRef.current = next;
            setStarEdgeTurns(next);
          }
          if (soulAwakeningTurnsRef.current > 0) {
            const next = Math.max(0, soulAwakeningTurnsRef.current - 1);
            soulAwakeningTurnsRef.current = next;
            setSoulAwakeningTurns(next);
          }
          if (astralReignTurnsRef.current > 0) {
            const next = Math.max(0, astralReignTurnsRef.current - 1);
            astralReignTurnsRef.current = next;
            setAstralReignTurns(next);
          }
          if (skyMirrorReflectTurnsRef.current > 0) {
            const next = Math.max(0, skyMirrorReflectTurnsRef.current - 1);
            skyMirrorReflectTurnsRef.current = next;
            setSkyMirrorReflectTurns(next);
          }
          if (sdDamageMitigationPctRef.current > 0) {
            sdDamageMitigationPctRef.current = 0;
            setSdDamageMitigationPct(0);
          }
          if (sdDamageReflectTurnsRef.current > 0) {
            const next = Math.max(0, sdDamageReflectTurnsRef.current - 1);
            sdDamageReflectTurnsRef.current = next;
            setSdDamageReflectTurns(next);
            if (next === 0) {
              sdDamageReflectPctRef.current = 0;
              setSdDamageReflectPct(0);
            }
          }
          if (sdEvasionTurnsRef.current > 0) {
            const next = Math.max(0, sdEvasionTurnsRef.current - 1);
            sdEvasionTurnsRef.current = next;
            setSdEvasionTurns(next);
            if (next === 0) {
              sdEvasionPctRef.current = 0;
              setSdEvasionPct(0);
            }
          }
          if (enemyAccPenaltyTurnsRef.current > 0) {
            const next = Math.max(0, enemyAccPenaltyTurnsRef.current - 1);
            enemyAccPenaltyTurnsRef.current = next;
            setEnemyAccPenaltyTurns(next);
            if (next === 0) {
              enemyAccPenaltyPctRef.current = 0;
              setEnemyAccPenaltyPct(0);
            }
          }
        }
        defendedThisTurnRef.current = false;
        // Decrement Eight-Limb Hyper-Burst cooldown, Hero Exposed vulnerability, & Boss Reactive Stance
        if (eightLimbMeditateCooldownRef.current > 0) {
          syncEightLimbMeditateCooldown(eightLimbMeditateCooldownRef.current - 1);
        }
        if (heroExposedTurnsRef.current > 0) {
          syncHeroExposedTurns(heroExposedTurnsRef.current - 1);
        }
        if (bossReactiveStanceRef.current && !defeatResolvedRef.current && !victoryResolvedRef.current) {
          const remStance = bossReactiveStanceRef.current.turnsLeft - 1;
          if (remStance <= 0) {
            syncBossReactiveStance(null);
          } else {
            syncBossReactiveStance({ ...bossReactiveStanceRef.current, turnsLeft: remStance });
          }
        }
        // Doom Hex Countdown Tick & Detonation (Cleanse or use Active Guard / Ward Spell before timer hits 0!)
        if (heroDoomHexTurnsRef.current > 0 && !defeatResolvedRef.current && !victoryResolvedRef.current && heroHpRef.current > 0) {
          const nextDoom = heroDoomHexTurnsRef.current - 1;
          syncHeroDoomHexTurns(nextDoom);
          if (nextDoom === 0) {
            const doomMitigated = heroGuardTurnsRef.current > 0 || wardSpellTurnsRef.current > 0;
            const doomDmg = Math.max(
              10,
              Math.round(effectiveHeroMaxHp * (doomMitigated ? 0.12 : 0.32))
            );
            const postDoomHp = Math.max(0, heroHpRef.current - doomDmg);
            heroHpRef.current = postDoomHp;
            setHeroHp(postDoomHp);
            if (!doomMitigated) {
              syncHeroExposedTurns(Math.max(heroExposedTurnsRef.current, 1));
            }
            soundFx.playBloodlustEnrage();
            triggerHeroAnim('magic-hit', '#A855F7', 460);
            spawnPopup(
              'hero',
              doomMitigated ? `DOOM HEX GUARDED -${doomDmg}` : `DOOM HEX DETONATION -${doomDmg}!`,
              doomMitigated ? '#38BDF8' : '#E879F9'
            );
            appendLog({
              kind: 'enemy',
              action: doomMitigated ? 'Doom Hex Mitigated' : 'Doom Hex Detonation',
              damage: doomDmg,
              damageType: 'curse',
              detail: doomMitigated
                ? `Active Guard / Ward absorbs the worst of Doom Hex (-${doomDmg} HP, 12% Max HP)!`
                : `Uncleansed Doom Hex detonates on ${hero.name} for -${doomDmg} True Curse damage (32% Max HP) and inflicts Exposed (+20% DMG taken, 1T)!`,
            });
            if (postDoomHp <= 0) {
              const savedDoom = tryTriggerMythicCheatDeath(heroWardRef.current);
              if (!savedDoom.survived) {
                triggerDefeatWithTransition('Doom Hex Claimed', `${hero.name} was shattered by an uncleansed Doom Hex.`);
              }
            }
          }
        }
        // Decrement Raid/Immortal Stun DR Unstoppable counter at end of boss turn
        if (isBossWithRaidMechanics && bossUnstoppableTurnsRef.current > 0 && !defeatResolvedRef.current && !victoryResolvedRef.current) {
          const nextUnst = Math.max(0, bossUnstoppableTurnsRef.current - 1);
          syncBossUnstoppableTurns(nextUnst);
          if (nextUnst === 0) {
            syncBossStunDRStacks(0);
            appendLog({
              kind: 'status',
              action: 'Boss Unstoppable Expired',
              detail: `${enemyTemplate.name}'s Unstoppable immunity fades — it can be staggered/interrupted again!`,
            });
          }
        }
        if (entity.isRaid && raidDef && raidStateRef.current && !defeatResolvedRef.current && !victoryResolvedRef.current) {
          const curRaid = raidStateRef.current;
          const nextTurnProg = curRaid.turnProgress + 1;
          const intensityCfg = getRaidIntensityConfig(activeRaidIntensity);
          const enrageStep = isInfiniteHpBoss
            ? Math.max(1, raidDef.enrageEveryTurns || RAID_ENRAGE_INTERVAL_TURNS)
            : Math.max(
                2,
                (raidDef.enrageEveryTurns || RAID_ENRAGE_INTERVAL_TURNS) - intensityCfg.enrageIntervalReduction
              );
          const gainedEnrage = nextTurnProg % enrageStep === 0;
          const nextStacks = curRaid.enrageStacks + (gainedEnrage ? 1 : 0);
          updateRaidState({
            ...curRaid,
            turnProgress: nextTurnProg,
            enrageStacks: nextStacks,
            lastUpdatedAt: Date.now(),
          });
          if (gainedEnrage) {
            const pctBonus = Math.round((computeEnrageMultiplier(nextStacks) - 1) * 100);
            const spdBonus = computeEnrageSpdBonus(nextStacks);
            const debuffResPct = computeRaidEnrageDebuffResistPct(nextStacks, isMythicRaid);
            const finiteEnragePct = !isInfiniteHpBoss ? computeRaidEnragePct(nextStacks) : null;
            const hitFullEnrage =
              finiteEnragePct !== null &&
              finiteEnragePct >= 100 &&
              computeRaidEnragePct(curRaid.enrageStacks) < 100;
            soundFx.playBloodlustEnrage();
            triggerEnemyAnim('ritual-cast', isHellCombat ? '#FB923C' : '#EF4444', 740);
            spawnCastFx('enemy', 'synergy', isHellCombat ? 'fire' : 'blood', isHellCombat ? '#FB923C' : '#EF4444');
            spawnPopup(
              'enemy',
              hitFullEnrage
                ? '100% ENRAGED · ONE-SHOT READY!'
                : isInfiniteHpBoss
                  ? `INFERNAL ENRAGE ×${nextStacks}!`
                  : finiteEnragePct !== null
                    ? `ENRAGE ${finiteEnragePct}% (+${debuffResPct}% RES)!`
                    : `ENRAGE ×${nextStacks}!`,
              '#EF4444'
            );
            appendLog({
              kind: 'enemy',
              action: hitFullEnrage
                ? 'Raid Enrage 100% (LETHAL)'
                : isInfiniteHpBoss
                  ? `Infernal Enrage ×${nextStacks}`
                  : `Raid Enrage ${finiteEnragePct ?? nextStacks * 20}%`,
              detail: hitFullEnrage
                ? `${enemyTemplate.name} reaches 100% ENRAGE (+${debuffResPct}% Debuff RES)! Any landed hit now triggers an instant ONE-SHOT unless negated by a Last Stand perk!`
                : `${enemyTemplate.name}'s fury swells (+${pctBonus}% Attack & Magic, +${spdBonus} Speed, +${debuffResPct}% Debuff Resistance)!`,
            });
          }
        } else if (immortalDef && !defeatResolvedRef.current && !victoryResolvedRef.current) {
          // 17 Realm Immortals escalate Enrage every 5 turns (+15% DMG, +4 SPD, +12% Debuff RES)
          if (turnNumber % RAID_ENRAGE_INTERVAL_TURNS === 0) {
            const nextStacks = immortalEnrageStacksRef.current + 1;
            syncImmortalEnrageStacks(nextStacks);
            const pctBonus = Math.round((computeEnrageMultiplier(nextStacks) - 1) * 100);
            const spdBonus = computeEnrageSpdBonus(nextStacks);
            const debuffResPct = computeRaidEnrageDebuffResistPct(nextStacks, false);
            soundFx.playBloodlustEnrage();
            triggerEnemyAnim('ritual-cast', immortalDef.accentHex, 700);
            spawnPopup('enemy', `IMMORTAL ENRAGE ×${nextStacks} (+${pctBonus}% DMG)!`, '#EF4444');
            appendLog({
              kind: 'enemy',
              action: `Immortal Enrage ×${nextStacks} (Turn ${turnNumber})`,
              detail: `${immortalDef.name}'s aura intensifies (+${pctBonus}% Attack & Magic, +${spdBonus} Speed, +${debuffResPct}% Debuff Resistance)!`,
            });
          }
        }

        // Stepped Random % Max HP Ultimate Charge Cycle (50%..1000% Max HP):
        // Rolls and locks a stepped threshold 1 turn before unleashing across Dungeon Bosses, Raid Bosses, Realm Gods, and Damage-Push Trials.
        if ((isBossWithRaidMechanics || enemyTemplate.isBoss) && !defeatResolvedRef.current && !victoryResolvedRef.current) {
          const nextTurnNum = turnNumber + 1;
          const curUlt = damagePushUltRef.current;
          const damagePushUltImminent =
            isInfiniteHpBoss &&
            !isTrainingEncounter &&
            (curUlt.turnsSinceLastUlt + 1 >= curUlt.nextTurnThreshold ||
              curUlt.damageSinceLastUlt >= curUlt.nextDamageThreshold * 0.85);
          if (isTrainingEncounter && trainingProfile?.ultCadenceTurns) {
            if (nextTurnNum % trainingProfile.ultCadenceTurns === 0) {
              if (!bossTelegraphRef.current || bossTelegraphRef.current.turnIssued < turnNumber) {
                issueBossUltimateTelegraph({
                  skillName: enemyTemplate.signatureSkill.name,
                  element: trainingProfile.ultElement,
                  turnIssued: turnNumber,
                });
              }
            } else if (bossTelegraphRef.current && bossTelegraphRef.current.turnIssued < turnNumber) {
              syncBossTelegraph(null);
            }
          } else if (damagePushUltImminent) {
            if (!bossTelegraphRef.current?.isDamagePushUltimate) {
              const ultSkill = immortalDef?.skills[2] ?? raidDef?.skills[2];
              const ultName = ultSkill?.name ?? `${enemyTemplate.name}'s Realm Ultimate`;
              const ultEl = ultSkill?.element ?? enemyTemplate.signatureSkill.element;
              issueBossUltimateTelegraph({
                skillName: ultName,
                element: ultEl,
                turnIssued: turnNumber,
                isDamagePushUltimate: true,
              });
            }
          } else if (immortalDef) {
            const nextRot = getImmortalRotationSkill(immortalDef, nextTurnNum, {
              isDamagePush: isInfiniteHpBoss,
            });
            if (nextRot.isTelegraphedHeavy && !nextRot.skill.isEnrageWipe) {
              if (!bossTelegraphRef.current || bossTelegraphRef.current.turnIssued < turnNumber) {
                issueBossUltimateTelegraph({
                  skillName: nextRot.skill.name,
                  element: nextRot.skill.element,
                  turnIssued: turnNumber,
                });
              }
            } else if (bossTelegraphRef.current && bossTelegraphRef.current.turnIssued < turnNumber) {
              syncBossTelegraph(null);
            }
          } else if (raidDef && raidDef.skills.length >= 3) {
            const nextSlotIdx = (nextTurnNum - 1) % raidDef.skills.length;
            const nextSkill = raidDef.skills[nextSlotIdx];
            if (nextSkill?.isTelegraphedHeavy || nextSlotIdx === 2) {
              if (!bossTelegraphRef.current || bossTelegraphRef.current.turnIssued < turnNumber) {
                issueBossUltimateTelegraph({
                  skillName: nextSkill.name,
                  element: nextSkill.element,
                  turnIssued: turnNumber,
                });
              }
            } else if (bossTelegraphRef.current && bossTelegraphRef.current.turnIssued < turnNumber) {
              syncBossTelegraph(null);
            }
          } else if (enemyTemplate.isBoss) {
            // Standard Dungeon Bosses charge a Stepped % Max HP Ultimate every 3rd turn (Turn 2 -> unleashes Turn 3, Turn 5 -> Turn 6, etc.)
            if (nextTurnNum % 3 === 0) {
              const bossSig = bestiaryEntry?.signatureSkill ?? enemyTemplate.signatureSkill;
              if (!bossTelegraphRef.current || bossTelegraphRef.current.turnIssued < turnNumber) {
                issueBossUltimateTelegraph({
                  skillName: bossSig.name,
                  element: bossSig.element,
                  turnIssued: turnNumber,
                });
              }
            } else if (bossTelegraphRef.current && bossTelegraphRef.current.turnIssued < turnNumber) {
              syncBossTelegraph(null);
            }
          }
        }
      };

      const applyCrimsonLordTurnPulse = (curHp: number, curWard: number): number => {
        if (!hasUltraBloodCrimsonLord || curWard <= 0 || curHp <= 0) {
          return curHp;
        }
        const pulseScale = 0.6 * (1 + (ascensionMasteryBonuses.mechanicPctByOrder[2] ?? 0) / 100);
        const pulseDmg = Math.max(4, Math.round(curWard * pulseScale * levelGapMods.heroOutgoingMult));
        const drainedWard = Math.max(0, Math.round(curWard * 0.7));
        runningWardForTurn = drainedWard;
        heroWardRef.current = drainedWard;
        setHeroWard(drainedWard);
        const pulseRes = applyIncomingDamageToEnemy(pulseDmg, curHp, true);
        const updatedHp = pulseRes.nextEnemyHp;
        setEnemyHp(updatedHp);
        setDamageDealt((d) => d + pulseDmg);
        if (activeEnemySummonsRef.current.length > 0) {
          const updatedESums = activeEnemySummonsRef.current
            .map((es) => ({ ...es, hp: Math.max(0, es.hp - pulseDmg) }))
            .filter((es) => es.hp > 0);
          syncEnemySummons(updatedESums);
        }
        soundFx.playSynergy();
        triggerEnemyAnim('magic-hit', '#E11D48', 420);
        spawnCombatFx('enemy', 'magic', '#E11D48', 'blood', {
          text: `SANGUINE PULSE -${pulseDmg} TRUE`,
          color: '#FB7185',
          popupKind: 'synergy',
        });
        appendLog({
          kind: 'synergy',
          action: 'Crimson Lord · Monarch Sanguine Pulse',
          damage: pulseDmg,
          damageType: 'blood',
          detail: `Blood-Ward pulses outward (consuming 30% Ward) for ${pulseDmg} AoE Crimson True Damage!`,
        });
        return updatedHp;
      };

      const executeEnemyActionStep = () => {
        // Tick down only pre-existing enemy statuses; newly applied DoTs wait for next interaction
        const newlyAppliedDoTIds = currentEnemyStatusList
          .filter((st) => STATUS_EFFECT_CATALOG[st.id].isDot && !priorEnemyStatusIds.has(st.id))
          .map((st) => st.id);
        let { next: tickedEnemyStatuses } = decrementActiveStatuses(currentEnemyStatusList, [
          'stunned',
          ...newlyAppliedDoTIds,
        ]);

        // Ambient weather soaking (e.g. Rain / Tempest can apply Drenched)
        if (
          activeWeather.drenchedAmbientChance > 0 &&
          !tickedEnemyStatuses.some((s) => s.id === 'drenched') &&
          Math.random() < activeWeather.drenchedAmbientChance
        ) {
          tickedEnemyStatuses = upsertActiveStatus(tickedEnemyStatuses, 'drenched', hero.level, 2);
          appendLog({
            kind: 'status',
            action: activeWeather.name,
            detail: `Heavy ${activeWeather.name.toLowerCase()} leaves ${enemyTemplate.name} DRENCHED (2T)!`,
          });
        }

        // 2a. Check Shattered Timeline Queue Skip
        if (effectiveTimelineSkipTurns > 0) {
          setEnemyStatusList(tickedEnemyStatuses);
          setEnemyTimelineSkipTurns(Math.max(0, effectiveTimelineSkipTurns - 1));
          triggerEnemyAnim('status-tick', '#F59E0B', 500);
          spawnCombatFx('enemy', 'status', '#F59E0B');
          spawnPopup('enemy', 'TIMELINE SKIPPED!', '#F59E0B');
          appendLog({
            kind: 'synergy',
            action: 'Shattered Timeline',
            detail: `${enemyTemplate.name}'s next action queue slot is skipped by Shattered Timeline!`,
          });
          const heroTickRes = applyHeroStatusTick(
            runningHeroHpForTurn,
            runningHeroStatusList,
            currentGuard,
            undefined,
            {
              enemyHp: runningEnemyHp,
              enemyStatuses: tickedEnemyStatuses,
              currentWard: runningWardForTurn,
            }
          );
          const afterHeroDot = heroTickRes.nextHp;
          runningHeroStatusList = heroTickRes.nextStatuses;
          runningWardForTurn = heroTickRes.nextWard;
          runningEnemyHp = heroTickRes.nextEnemyHp;
          tickedEnemyStatuses = heroTickRes.nextEnemyStatuses;
          setEnemyStatusList(tickedEnemyStatuses);
          let survivedDot = true;
          if (afterHeroDot <= 0) {
            const saved = tryTriggerMythicCheatDeath(runningWardForTurn);
            if (!saved.survived) {
              survivedDot = false;
              triggerDefeatWithTransition('Expedition Fallen', `${hero.name} succumbed to afflictions.`);
            }
          }
          const skipPulseHp = applyCrimsonLordTurnPulse(runningEnemyHp, runningWardForTurn);
          finalizeTurnEndMods();
          setHeroGuardTurns((g) => Math.max(0, g - 1));
          tickWardSpellDuration();
          setHeroEvadeTurns((e) => Math.max(0, e - 1));
          setWindDodgeTurns(Math.max(0, effectiveWindDodge - 1));
          setTurnNumber((t) => t + 1);
          if (survivedDot && (runningEnemyHp <= 0 || skipPulseHp <= 0)) {
            scheduleVictoryAfterAnimation(
              runningEnemyHp <= 0
                ? `${enemyTemplate.name} felled by Blood-Ward crimson explosion!`
                : `${enemyTemplate.name} felled by Sanguine Pulse!`,
              Math.max(killDelayMs, 1100)
            );
          } else {
            scheduleFinishTurnToHero(survivedDot, TURN_PACE_SKIP_TO_HERO_MS);
          }
          return;
        }

        // 2. Check Stunned (guaranteed turn skip; multi-turn stuns decrement 1 turn per skipped action)
        if (tickedEnemyStatuses.some((s) => s.id === 'stunned')) {
          const withoutStun = tickedEnemyStatuses
            .map((s) => (s.id === 'stunned' ? { ...s, turnsLeft: s.turnsLeft - 1 } : s))
            .filter((s) => s.turnsLeft > 0);
          enemyStatusListRef.current = withoutStun;
          setEnemyStatusList(withoutStun);
          triggerEnemyAnim('status-tick', '#FBBF24', 500);
          spawnCombatFx('enemy', 'status', '#FBBF24');
          spawnPopup('enemy', 'STUNNED!', '#FBBF24');
          appendLog({
            kind: 'status',
            action: 'Stunned',
            detail: `${enemyTemplate.name} is Stunned and loses its turn completely!`,
          });
          const heroTickRes = applyHeroStatusTick(
            runningHeroHpForTurn,
            runningHeroStatusList,
            currentGuard,
            undefined,
            {
              enemyHp: runningEnemyHp,
              enemyStatuses: withoutStun,
              currentWard: runningWardForTurn,
            }
          );
          const afterHeroDot = heroTickRes.nextHp;
          runningHeroStatusList = heroTickRes.nextStatuses;
          runningWardForTurn = heroTickRes.nextWard;
          runningEnemyHp = heroTickRes.nextEnemyHp;
          enemyStatusListRef.current = heroTickRes.nextEnemyStatuses;
          setEnemyStatusList(heroTickRes.nextEnemyStatuses);
          let survivedDot = true;
          if (afterHeroDot <= 0) {
            const saved = tryTriggerMythicCheatDeath(runningWardForTurn);
            if (!saved.survived) {
              survivedDot = false;
              triggerDefeatWithTransition('Expedition Fallen', `${hero.name} succumbed to afflictions.`);
            }
          }
          const stunPulseHp = applyCrimsonLordTurnPulse(runningEnemyHp, runningWardForTurn);
          finalizeTurnEndMods();
          setHeroGuardTurns((g) => Math.max(0, g - 1));
          tickWardSpellDuration();
          setHeroEvadeTurns((e) => Math.max(0, e - 1));
          setWindDodgeTurns(Math.max(0, effectiveWindDodge - 1));
          setTurnNumber((t) => t + 1);
          if (survivedDot && (runningEnemyHp <= 0 || stunPulseHp <= 0)) {
            scheduleVictoryAfterAnimation(
              runningEnemyHp <= 0
                ? `${enemyTemplate.name} felled by Blood-Ward crimson explosion!`
                : `${enemyTemplate.name} felled by Sanguine Pulse!`,
              Math.max(killDelayMs, 1100)
            );
          } else {
            scheduleFinishTurnToHero(survivedDot, TURN_PACE_SKIP_TO_HERO_MS);
          }
          return;
        }

        // 3. Check Slowed (level-scaled SPD penalty + turn-delay stagger chance, resisted strongly on Mythic Raids)
        const enemySlow = tickedEnemyStatuses.find((s) => s.id === 'slowed');
        if (enemySlow) {
          const slowPotencyMult = 1 + lineageProf.statusDotPotencyBonusPct / 100;
          const { turnSkipChance } = computeSlowEffectMetrics(enemySlow.potencyLevel, slowPotencyMult);
          const effectiveSlowSkipChance = isMythicRaid ? turnSkipChance * 0.2 : turnSkipChance;
          if (Math.random() < effectiveSlowSkipChance) {
            setEnemyStatusList(tickedEnemyStatuses);
            triggerEnemyAnim('status-tick', '#38BDF8', 500);
            spawnCombatFx('enemy', 'status', '#38BDF8');
            spawnPopup('enemy', 'SLOWED · DELAYED!', '#38BDF8');
            appendLog({
              kind: 'status',
              action: 'Slow Stagger',
              detail: `${enemyTemplate.name} is weighed down by Slow (${Math.round(turnSkipChance * 100)}% stagger) and forfeits its strike!`,
            });
            const heroTickRes = applyHeroStatusTick(
              runningHeroHpForTurn,
              runningHeroStatusList,
              currentGuard,
              undefined,
              {
                enemyHp: runningEnemyHp,
                enemyStatuses: tickedEnemyStatuses,
                currentWard: runningWardForTurn,
              }
            );
            const afterHeroDot = heroTickRes.nextHp;
            runningHeroStatusList = heroTickRes.nextStatuses;
            runningWardForTurn = heroTickRes.nextWard;
            runningEnemyHp = heroTickRes.nextEnemyHp;
            tickedEnemyStatuses = heroTickRes.nextEnemyStatuses;
            setEnemyStatusList(tickedEnemyStatuses);
            let survivedDot = true;
            if (afterHeroDot <= 0) {
              const saved = tryTriggerMythicCheatDeath(runningWardForTurn);
              if (!saved.survived) {
                survivedDot = false;
                triggerDefeatWithTransition('Expedition Fallen', `${hero.name} succumbed to afflictions.`);
              }
            }
            const slowPulseHp = applyCrimsonLordTurnPulse(runningEnemyHp, runningWardForTurn);
            finalizeTurnEndMods();
            setHeroGuardTurns((g) => Math.max(0, g - 1));
            tickWardSpellDuration();
            setHeroEvadeTurns((e) => Math.max(0, e - 1));
            setWindDodgeTurns(Math.max(0, effectiveWindDodge - 1));
            setTurnNumber((t) => t + 1);
            if (survivedDot && (runningEnemyHp <= 0 || slowPulseHp <= 0)) {
              scheduleVictoryAfterAnimation(
                runningEnemyHp <= 0
                  ? `${enemyTemplate.name} felled by Blood-Ward crimson explosion!`
                  : `${enemyTemplate.name} felled by Sanguine Pulse!`,
                Math.max(killDelayMs, 1100)
              );
            } else {
              scheduleFinishTurnToHero(survivedDot, TURN_PACE_SKIP_TO_HERO_MS);
            }
            return;
          }
        }

        setEnemyStatusList(tickedEnemyStatuses);
        setTurnActor('enemy');
      // Holding 100% Resonance across turns risks Enemy Disruption (Silence or Dispel)
      let appliedSilenceThisTurn = false;
      if (!echoSpentThisTurn && soulResonance >= ECHO_SURGE_MAX_RESONANCE && equippedEchoes.length >= 2) {
        const disruptChance = Math.min(
          0.75,
          (enemyTemplate.isBoss ? 0.45 : 0.3) + heldPeakResonanceTurns * 0.15
        );
        if (Math.random() < disruptChance) {
          if (Math.random() < 0.5) {
            appliedSilenceThisTurn = true;
            setHeroEchoSilencedTurns(1);
            spawnPopup('hero', 'ECHO SILENCED!', '#C084FC');
            appendLog({
              kind: 'enemy',
              action: 'Resonance Silence',
              detail: `${enemyTemplate.name} disrupts your unspent 100% Echo Resonance — Echo casting SILENCED for 1 turn!`,
            });
          } else {
            const dispelLoss = 40;
            setSoulResonance((r) => Math.max(0, r - dispelLoss));
            setHeldPeakResonanceTurns(0);
            spawnPopup('hero', `DISPELLED -${dispelLoss}% ECHO`, '#F87171');
            appendLog({
              kind: 'enemy',
              action: 'Resonance Dispel',
              detail: `${enemyTemplate.name} shatters your held 100% Echo Resonance (-${dispelLoss}% Charge)!`,
            });
          }
        } else {
          setHeldPeakResonanceTurns((h) => h + 1);
        }
      } else if (soulResonance < ECHO_SURGE_MAX_RESONANCE) {
        setHeldPeakResonanceTurns(0);
      }

      // Check Ancestral Bulwark Turn Immunity barrier before enemy attack executes
      if (effectiveTurnImmunity) {
        setHeroTurnImmunity(false);
        soundFx.playObelisk();
        triggerHeroAnim('guard', '#4BA3C7', 480);
        spawnCombatFx('hero', 'status', '#4BA3C7');
        spawnPopup('hero', 'TURN IMMUNITY · ABSORBED!', '#BAE6FD');
        appendLog({
          kind: 'synergy',
          action: 'Ancestral Bulwark',
          isIntercept: true,
          detail: `Turn Immunity barrier absorbs ${enemyTemplate.name}'s incoming attack completely (0 DMG)!`,
        });
        const heroTickRes = applyHeroStatusTick(
          runningHeroHpForTurn,
          runningHeroStatusList,
          currentGuard,
          undefined,
          {
            enemyHp: runningEnemyHp,
            enemyStatuses: tickedEnemyStatuses,
            currentWard: runningWardForTurn,
          }
        );
        const afterHeroDot = heroTickRes.nextHp;
        runningHeroStatusList = heroTickRes.nextStatuses;
        runningWardForTurn = heroTickRes.nextWard;
        runningEnemyHp = heroTickRes.nextEnemyHp;
        tickedEnemyStatuses = heroTickRes.nextEnemyStatuses;
        setEnemyStatusList(tickedEnemyStatuses);
        let survivedDot = true;
        if (afterHeroDot <= 0) {
          const saved = tryTriggerMythicCheatDeath(runningWardForTurn);
          if (!saved.survived) {
            survivedDot = false;
            triggerDefeatWithTransition('Expedition Fallen', `${hero.name} succumbed to afflictions.`);
          }
        }
        finalizeTurnEndMods(appliedSilenceThisTurn);
        setHeroGuardTurns((g) => Math.max(0, g - 1));
        tickWardSpellDuration();
        setHeroEvadeTurns((e) => Math.max(0, e - 1));
        setWindDodgeTurns(Math.max(0, effectiveWindDodge - 1));
        setTurnNumber((t) => t + 1);
        if (survivedDot && runningEnemyHp <= 0) {
          scheduleVictoryAfterAnimation(
            `${enemyTemplate.name} felled by Blood-Ward crimson explosion!`,
            Math.max(killDelayMs, 1100)
          );
        } else {
          scheduleFinishTurnToHero(survivedDot);
        }
        return;
      }

      const runEnemySummonsAndPetPhase = (
        heroHpBefore: number,
        heroWardBefore: number,
        enemyHpAfterAction: number,
        ownerHitReferenceDmg: number,
        guardForSummonHit: number
      ) => {
        const currentESummons = activeEnemySummonsRef.current;

        const runEnemyPetStep = (
          hpForPet: number,
          wardForPet: number,
          enemyHpForPet: number
        ) => {
          if (enemyHpForPet <= 0 || hpForPet <= 0) return;
          if (!enemyPet) {
            scheduleFinishTurnToHero(true);
            return;
          }
          scheduleTurnStep(() => {
            setEnemyPetVolleyActive(true);
            const ePetElVis = ELEMENT_VISUALS[enemyPet.element];
            vfxCanvasRef.current?.emitUnitAction({
              actor: 'enemyPet',
              kind: 'physical-attack',
              color: ePetElVis.accentHex,
            });
            if (enemyPet.element !== 'physical' && perfSettings.vfxQuality !== 'minimal') {
              vfxCanvasRef.current?.emitProjectile({
                direction: 'to-hero',
                element: enemyPet.element,
                color: ePetElVis.accentHex,
                fromSlot: 'enemyPet',
              });
            }
            if (enemyPetVolleyTimerRef.current) window.clearTimeout(enemyPetVolleyTimerRef.current);
            enemyPetVolleyTimerRef.current = window.setTimeout(() => {
              setEnemyPetVolleyActive(false);
            }, 440);
            const enemyOffense = Math.max(turnEnemyStats.atk, turnEnemyStats.mag);
            const petDefEff = hero.archetype === 'blood_mage' ? 0.65 : 0.35;
            const rawPetStrike =
              enemyPet.attackPowerPct > 0
                ? Math.max(
                    2,
                    Math.round(enemyOffense * (enemyPet.attackPowerPct / 100) * 0.24 - turnHeroStats.def * petDefEff)
                  )
                : 0;
            const cappedPetStrike =
              rawPetStrike > 0
                ? Math.min(Math.max(4, Math.round(Math.max(4, ownerHitReferenceDmg) * 0.32)), rawPetStrike)
                : 0;
            let petHitDmg =
              cappedPetStrike > 0
                ? Math.max(1, applyWeatherElementMultiplier(cappedPetStrike, enemyPet.element, activeWeather))
                : 0;
            if (petHitDmg > 0 && hero.archetype === 'blood_mage' && turnHeroStats.res > 0) {
              const bmRes = Math.min(0.6, (turnHeroStats.res * 0.75) / 100);
              petHitDmg = Math.max(1, Math.round(petHitDmg * (1 - bmRes)));
            }
            if (petHitDmg > 0 && activeWardSpellAbsorbPct >= 100) {
              petHitDmg = 0;
            } else if (petHitDmg > 0 && activeWardSpellAbsorbPct > 0) {
              petHitDmg = Math.max(1, Math.round(petHitDmg * (1 - activeWardSpellAbsorbPct / 100)));
            }

            let heroHpAfterPet = hpForPet;
            let wardAfterPet = wardForPet;
            let enemyHpAfterPet = enemyHpForPet;
            let petWardBlocked = 0;
            let petConvertedBleed = 0;
            if (isCrimsonLord && wardAfterPet > 0 && petHitDmg > 0) {
              petConvertedBleed = Math.max(1, Math.round(petHitDmg * (crimsonLordWardMitigationPct / 100)));
              petHitDmg = Math.max(1, petHitDmg - petConvertedBleed);
            }
            let petHpDmg = petHitDmg;
            const ePetNotes: string[] = [];

            if (petHpDmg > 0) {
              if (wardAfterPet > 0) {
                petWardBlocked = Math.min(wardAfterPet, petHpDmg);
                petHpDmg = Math.max(0, petHpDmg - petWardBlocked);
                wardAfterPet = Math.max(0, wardAfterPet - petWardBlocked);
                heroWardRef.current = wardAfterPet;
                setHeroWard(wardAfterPet);
              }
              heroHpAfterPet = Math.max(0, heroHpAfterPet - petHpDmg);
              setHeroHp(heroHpAfterPet);
              soundFx.playHit();
              spawnCombatFx(
                'hero',
                enemyPet.element === 'physical' ? 'physical' : 'magic',
                ePetElVis.accentHex,
                enemyPet.element,
                {
                  text:
                    petWardBlocked > 0 && petHpDmg === 0
                      ? `${enemyPet.name.toUpperCase()} · WARD ${petWardBlocked}`
                      : `${enemyPet.name.toUpperCase()} -${petHpDmg}`,
                  color: petWardBlocked > 0 && petHpDmg === 0 ? '#4BA3C7' : ePetElVis.accentHex,
                  popupKind: 'damage',
                }
              );
            }
            if (
              isCrimsonLord &&
              petConvertedBleed > 0 &&
              lastCrimsonDetonationTurnRef.current !== turnNumberRef.current
            ) {
              const petBleedRes = absorbBleedIntoCrimsonBloodWard({
                bleedDamage: petConvertedBleed,
                source: 'converted_attack',
                sourceLabel: `${enemyPet.name} Attack-to-Bleed`,
                currentWard: wardAfterPet,
                currentEnemyHp: enemyHpAfterPet,
                currentEnemyStatuses: enemyStatusListRef.current,
                currentHeroStatuses: heroStatusListRef.current,
              });
              wardAfterPet = petBleedRes.nextWard;
              enemyHpAfterPet = petBleedRes.nextEnemyHp;
              ePetNotes.push(`Blood-Ward +${petConvertedBleed} Bleed`);
              if (petBleedRes.detonated && enemyHpAfterPet <= 0) {
                scheduleVictoryAfterAnimation(
                  `${enemyTemplate.name} felled by Blood-Ward crimson explosion!`,
                  Math.max(killDelayMs, 1100)
                );
                return;
              }
            }

            if (
              !isInfiniteHpBoss &&
              enemyPet.healPerTurnPct &&
              enemyPet.healPerTurnPct > 0 &&
              enemyHpForPet > 0 &&
              enemyHpForPet < enemyTemplate.hp
            ) {
              const ePetHeal = Math.max(
                5,
                Math.round(enemyTemplate.hp * (enemyPet.healPerTurnPct / 100) * 0.14)
              );
              const healedEnemyHp = Math.min(enemyTemplate.hp, enemyHpForPet + ePetHeal);
              const actualHeal = healedEnemyHp - enemyHpForPet;
              if (actualHeal > 0) {
                setEnemyHp(healedEnemyHp);
                if (isRaidEncounter && raidStateRef.current) {
                  updateRaidState({
                    ...raidStateRef.current,
                    currentHp: Math.min(raidStateRef.current.maxHp, healedEnemyHp),
                    lastUpdatedAt: Date.now(),
                  });
                }
                spawnPopup('enemy', `+${actualHeal} PET MEND`, '#10B981');
                ePetNotes.push(`+${actualHeal} Enemy HP`);
              }
            }

            if (
              enemyPet.wardPerTurnPct &&
              enemyPet.wardPerTurnPct > 0 &&
              !isRaidEncounter &&
              enemyMaxWard > 0
            ) {
              const curEWard = enemyWardRef.current;
              if (curEWard < enemyMaxWard) {
                const ePetWard = Math.max(
                  4,
                  Math.round(enemyMaxWard * (enemyPet.wardPerTurnPct / 100) * 0.25)
                );
                const nextEWard = Math.min(enemyMaxWard, curEWard + ePetWard);
                syncEnemyWard(nextEWard);
                spawnPopup('enemy', `+${nextEWard - curEWard} WARD`, '#38BDF8');
                ePetNotes.push(`+${nextEWard - curEWard} Ward`);
              }
            }

            if (enemyPet.tempBuff) {
              const scaledPct = Math.max(4, Math.round(enemyPet.tempBuff.pct * 0.45));
              setEnemyStatMods((prevMods) =>
                upsertStatModifier(prevMods, {
                  id: `enemy_pet_buff_${enemyPet.id}`,
                  target: 'enemy',
                  stat: enemyPet.tempBuff!.stat,
                  direction: 'up',
                  durationType: 'temp',
                  pct: scaledPct,
                  turns: 2,
                })
              );
              ePetNotes.push(`+${scaledPct}% ${enemyPet.tempBuff.stat.toUpperCase()}`);
            }

            if (enemyPet.enemyDebuff && heroHpAfterPet > 0) {
              const scaledDebuffPct = Math.max(4, Math.round(enemyPet.enemyDebuff.pct * 0.45));
              setHeroStatMods((prevMods) =>
                upsertStatModifier(prevMods, {
                  id: `enemy_pet_debuff_${enemyPet.id}`,
                  target: 'self',
                  stat: enemyPet.enemyDebuff!.stat,
                  direction: 'down',
                  durationType: 'temp',
                  pct: scaledDebuffPct,
                  turns: 2,
                })
              );
              ePetNotes.push(`-${scaledDebuffPct}% Hero ${enemyPet.enemyDebuff.stat.toUpperCase()}`);
            }

            if (
              heroHpAfterPet > 0 &&
              statusImmuneTurnsRef.current <= 0 &&
              enemyPet.statusOnHit &&
              enemyPet.statusOnHit.id !== 'stunned' &&
              Math.random() < enemyPet.statusOnHit.chance * 0.28
            ) {
              const stId = enemyPet.statusOnHit.id;
              setHeroStatusList((prevSt) => upsertActiveStatus(prevSt, stId, enemyTemplate.level, 2));
              ePetNotes.push(`+${STATUS_EFFECT_CATALOG[stId].label}`);
            }

            appendLog({
              kind: 'enemy',
              action: `${enemyPet.name} (${enemyTemplate.name}'s Pet)`,
              damage: petHpDmg > 0 ? petHpDmg : undefined,
              damageType: enemyPet.element,
              detail: `${enemyPet.name} [${PET_TYPE_META[enemyPet.petType].label}] ${
                petHitDmg > 0
                  ? `assists for ${petHpDmg} dmg${petWardBlocked > 0 ? ` (${petWardBlocked} Ward)` : ''}`
                  : 'assists its owner'
              }${ePetNotes.length ? ` (${ePetNotes.join(' · ')})` : ''}.`,
            });

            if (heroHpAfterPet <= 0) {
              const saved = tryTriggerMythicCheatDeath(wardAfterPet);
              if (saved.survived) {
                scheduleFinishTurnToHero(true);
              } else {
                triggerDefeatWithTransition(
                  'Expedition Fallen',
                  `${hero.name} was felled by ${enemyPet.name}.`
                );
              }
            } else {
              scheduleFinishTurnToHero(true);
            }
          }, 380);
        };

        if (currentESummons.length === 0 || enemyHpAfterAction <= 0 || heroHpBefore <= 0) {
          runEnemyPetStep(heroHpBefore, heroWardBefore, enemyHpAfterAction);
          return;
        }

        scheduleTurnStep(() => {
          setEnemySummonVolleyActive(true);
          const leadEnemySumEl = currentESummons[0].element;
          const leadEnemySumCol = ELEMENT_VISUALS[leadEnemySumEl].accentHex;
          vfxCanvasRef.current?.emitUnitAction({
            actor: 'enemySummon',
            kind: 'physical-attack',
            color: leadEnemySumCol,
          });
          if (leadEnemySumEl !== 'physical' && perfSettings.vfxQuality !== 'minimal') {
            vfxCanvasRef.current?.emitProjectile({
              direction: 'to-hero',
              element: leadEnemySumEl,
              color: leadEnemySumCol,
              fromSlot: 'enemySummon',
            });
          }
          if (enemySummonVolleyTimerRef.current) {
            window.clearTimeout(enemySummonVolleyTimerRef.current);
          }
          enemySummonVolleyTimerRef.current = window.setTimeout(() => {
            setEnemySummonVolleyActive(false);
          }, 460);

          let hpAfterSums = heroHpBefore;
          let wardAfterSums = heroWardBefore;
          let ownerHpAfterSums = enemyHpAfterAction;
          let totalSumDmg = 0;
          let totalSumWardBlocked = 0;
          const sumNotes: string[] = [];
          const enemyOffense = Math.max(turnEnemyStats.atk, turnEnemyStats.mag);
          const wardReduction = Math.min(0.85, 0.45 * lineageProf.wardPotencyMultiplier);

          for (const eSum of currentESummons) {
            const sumDefEff = hero.archetype === 'blood_mage' ? 0.68 : 0.36;
            let rawSumDmg = Math.max(
              3,
              Math.round(
                enemyOffense * eSum.powerMultiplier * levelGapMods.enemyIncomingMult -
                  turnHeroStats.def * sumDefEff
              )
            );
            rawSumDmg = applyWeatherElementMultiplier(rawSumDmg, eSum.element, activeWeather);
            if (hero.archetype === 'blood_mage' && turnHeroStats.res > 0) {
              const bmRes = Math.min(0.6, (turnHeroStats.res * 0.75) / 100);
              rawSumDmg = Math.max(1, Math.round(rawSumDmg * (1 - bmRes)));
            }
            if (guardForSummonHit > 0) {
              rawSumDmg = Math.max(2, Math.round(rawSumDmg * (1 - wardReduction)));
            }
            if (activeWardSpellAbsorbPct >= 100) {
              rawSumDmg = 0;
            } else if (activeWardSpellAbsorbPct > 0) {
              rawSumDmg = Math.max(1, Math.round(rawSumDmg * (1 - activeWardSpellAbsorbPct / 100)));
            }
            let sumConvertedBleed = 0;
            if (isCrimsonLord && wardAfterSums > 0 && rawSumDmg > 0) {
              sumConvertedBleed = Math.max(1, Math.round(rawSumDmg * (crimsonLordWardMitigationPct / 100)));
              rawSumDmg = Math.max(1, rawSumDmg - sumConvertedBleed);
            }
            let dmgLeft = activeWardSpellAbsorbPct >= 100 ? 0 : Math.max(2, rawSumDmg);

            if (wardAfterSums > 0 && dmgLeft > 0) {
              const blocked = Math.min(wardAfterSums, dmgLeft);
              dmgLeft -= blocked;
              wardAfterSums = Math.max(0, wardAfterSums - blocked);
              heroWardRef.current = wardAfterSums;
              totalSumWardBlocked += blocked;
            }
            hpAfterSums = Math.max(0, hpAfterSums - dmgLeft);
            totalSumDmg += dmgLeft;
            sumNotes.push(`${eSum.name} (-${dmgLeft})`);
            if (
              isCrimsonLord &&
              sumConvertedBleed > 0 &&
              lastCrimsonDetonationTurnRef.current !== turnNumberRef.current
            ) {
              const sumBleedRes = absorbBleedIntoCrimsonBloodWard({
                bleedDamage: sumConvertedBleed,
                source: 'converted_attack',
                sourceLabel: `${eSum.name} Attack-to-Bleed`,
                currentWard: wardAfterSums,
                currentEnemyHp: ownerHpAfterSums,
                currentEnemyStatuses: enemyStatusListRef.current,
                currentHeroStatuses: heroStatusListRef.current,
              });
              wardAfterSums = sumBleedRes.nextWard;
              ownerHpAfterSums = sumBleedRes.nextEnemyHp;
              if (sumBleedRes.detonated && ownerHpAfterSums <= 0) {
                syncEnemySummons([]);
                scheduleVictoryAfterAnimation(
                  `${enemyTemplate.name} felled by Blood-Ward crimson explosion!`,
                  Math.max(killDelayMs, 1100)
                );
                return;
              }
            }

            if (
              !isInfiniteHpBoss &&
              eSum.healOwnerPct &&
              eSum.healOwnerPct > 0 &&
              ownerHpAfterSums > 0 &&
              ownerHpAfterSums < enemyTemplate.hp
            ) {
              const eHeal = Math.max(6, Math.round(enemyTemplate.hp * eSum.healOwnerPct * 0.35));
              const nextOHp = Math.min(enemyTemplate.hp, ownerHpAfterSums + eHeal);
              const gained = nextOHp - ownerHpAfterSums;
              if (gained > 0) {
                ownerHpAfterSums = nextOHp;
                setEnemyHp(ownerHpAfterSums);
                if (isRaidEncounter && raidStateRef.current) {
                  updateRaidState({
                    ...raidStateRef.current,
                    currentHp: Math.min(raidStateRef.current.maxHp, ownerHpAfterSums),
                    lastUpdatedAt: Date.now(),
                  });
                }
                spawnPopup('enemy', `+${gained} SUMMON MEND`, '#10B981');
                sumNotes.push(`+${gained} Owner HP`);
              }
            }

            if (
              eSum.wardOwnerPct &&
              eSum.wardOwnerPct > 0 &&
              !isRaidEncounter &&
              enemyMaxWard > 0
            ) {
              const curEW = enemyWardRef.current;
              const gainW = Math.max(5, Math.round(enemyMaxWard * eSum.wardOwnerPct * 0.35));
              const nextEW = Math.min(enemyMaxWard, curEW + gainW);
              if (nextEW > curEW) {
                syncEnemyWard(nextEW);
                spawnPopup('enemy', `+${nextEW - curEW} WARD`, '#38BDF8');
                sumNotes.push(`+${nextEW - curEW} Enemy Ward`);
              }
            }

            if (
              hpAfterSums > 0 &&
              statusImmuneTurnsRef.current <= 0 &&
              eSum.appliesStatus &&
              eSum.appliesStatus !== 'stunned' &&
              Math.random() < (eSum.statusChance ?? 0.5) * 0.6
            ) {
              const stId = eSum.appliesStatus;
              setHeroStatusList((prevSt) => upsertActiveStatus(prevSt, stId, enemyTemplate.level, 2));
              sumNotes.push(`+${STATUS_EFFECT_CATALOG[stId].label}`);
            }
          }

          setHeroWard(wardAfterSums);
          setHeroHp(hpAfterSums);
          if (totalSumDmg > 0 || totalSumWardBlocked > 0) {
            soundFx.playHit();
            const leadEl = currentESummons[0].element;
            const leadCol = ELEMENT_VISUALS[leadEl].accentHex;
            spawnCombatFx(
              'hero',
              leadEl === 'physical' ? 'physical' : 'magic',
              leadCol,
              leadEl,
              {
                text:
                  totalSumWardBlocked > 0 && totalSumDmg === 0
                    ? `SUMMONS · WARD ${totalSumWardBlocked}`
                    : `SUMMONS -${totalSumDmg}`,
                color: totalSumWardBlocked > 0 && totalSumDmg === 0 ? '#4BA3C7' : leadCol,
                popupKind: 'damage',
              }
            );
          }

          appendLog({
            kind: 'enemy',
            action: `${enemyTemplate.name}'s Summons`,
            damage: totalSumDmg > 0 ? totalSumDmg : undefined,
            damageType: currentESummons[0].element,
            detail: `Enemy summons strike: ${sumNotes.join(' · ')}.`,
          });

          // Enemy summons persist until slain or until their summoner is defeated.
          syncEnemySummons(currentESummons);

          if (hpAfterSums <= 0) {
            const saved = tryTriggerMythicCheatDeath(wardAfterSums);
            if (saved.survived) {
              runEnemyPetStep(saved.hp, saved.ward, ownerHpAfterSums);
            } else {
              triggerDefeatWithTransition(
                'Expedition Fallen',
                `${hero.name} was overwhelmed by ${enemyTemplate.name}'s summoned host.`
              );
            }
          } else {
            runEnemyPetStep(hpAfterSums, wardAfterSums, ownerHpAfterSums);
          }
        }, 360);
      };

      // Enemy Summoner AI: Summon minions when cooldown ready and below max active cap
      enemySummonCooldownRef.current = Math.max(0, enemySummonCooldownRef.current - 1);
      if (
        enemySummonerConfig &&
        enemySummonCooldownRef.current <= 0 &&
        activeEnemySummonsRef.current.length < enemySummonerConfig.maxActiveSummons &&
        nextEnemyHp > 0 &&
        enemySummonerConfig.pool.length > 0
      ) {
        const activeIds = new Set(activeEnemySummonsRef.current.map((s) => s.specId));
        const unspawned = enemySummonerConfig.pool.filter((p) => !activeIds.has(p.id));
        const chosenSpec =
          unspawned.length > 0
            ? unspawned[Math.floor(Math.random() * unspawned.length)]
            : enemySummonerConfig.pool[Math.floor(Math.random() * enemySummonerConfig.pool.length)];
        const newEnemySummon = createEnemySummonInstance(chosenSpec);
        syncEnemySummons((prev) => [...prev, newEnemySummon]);
        enemySummonCooldownRef.current = enemySummonerConfig.cooldownTurns;
        const summColor = ELEMENT_VISUALS[enemySummonerConfig.summonElement].accentHex;
        soundFx.playObelisk();
        triggerEnemyAnim('ritual-cast', summColor, 740);
        spawnCastFx('enemy', 'summon', enemySummonerConfig.summonElement, summColor);
        spawnPopup('enemy', `SUMMONED ${newEnemySummon.name.toUpperCase()}!`, summColor);
        appendLog({
          kind: 'enemy',
          action: enemySummonerConfig.summonSpellName,
          detail: `${enemyTemplate.name} channels ${enemySummonerConfig.summonSpellName} and conjures ${newEnemySummon.name} (${newEnemySummon.maxHp} HP)!`,
        });

        // Regular summoners spend their main action summoning; Boss summoners summon AND act
        if (!enemyTemplate.isBoss && !isRaidEncounter) {
          const heroTickRes = applyHeroStatusTick(
            runningHeroHpForTurn,
            runningHeroStatusList,
            currentGuard,
            undefined,
            {
              enemyHp: nextEnemyHp,
              enemyStatuses: tickedEnemyStatuses,
              currentWard: runningWardForTurn,
            }
          );
          const afterHeroDot = heroTickRes.nextHp;
          runningHeroStatusList = heroTickRes.nextStatuses;
          runningWardForTurn = heroTickRes.nextWard;
          nextEnemyHp = heroTickRes.nextEnemyHp;
          setHeroStatusList(runningHeroStatusList);
          finalizeTurnEndMods(appliedSilenceThisTurn);
          setHeroGuardTurns((g) => Math.max(0, g - 1));
          tickWardSpellDuration();
          setHeroEvadeTurns((e) => Math.max(0, e - 1));
          setWindDodgeTurns(Math.max(0, effectiveWindDodge - 1));
          setTurnNumber((t) => t + 1);
          let resolvedHeroHp = afterHeroDot;
          let resolvedHeroWard = runningWardForTurn;
          if (afterHeroDot <= 0) {
            const saved = tryTriggerMythicCheatDeath(runningWardForTurn);
            if (!saved.survived) {
              triggerDefeatWithTransition('Expedition Fallen', `${hero.name} succumbed to afflictions.`);
              return;
            }
            resolvedHeroHp = saved.hp;
            resolvedHeroWard = saved.ward;
          }
          if (nextEnemyHp <= 0) {
            scheduleVictoryAfterAnimation(
              `${enemyTemplate.name} felled by Blood-Ward explosion!`,
              Math.max(killDelayMs, 1100)
            );
            return;
          }
          runEnemySummonsAndPetPhase(
            resolvedHeroHp,
            resolvedHeroWard,
            nextEnemyHp,
            Math.max(12, Math.round(turnEnemyStats.mag * 0.9)),
            currentGuard
          );
          return;
        }
      }
      // Enemy attacks using debuff/buff-modified ATK/MAG
      const isJuggler = enemyTemplate.id === 'unsinkable_juggler_boss';
      const isHippocampus = enemyTemplate.id === 'hippocampus_boss';
      const isCaerBannog = enemyTemplate.id === 'caer_bannog_rabbit' || raidDef?.id === 'caer_bannog_rabbit';
      const isCaerBannogEnragedTurn =
        isCaerBannog && nextEnemyHp > 0 && (nextEnemyHp / Math.max(1, enemyTemplate.hp)) * 100 <= 25;
      const immortalRotInfo = immortalDef
        ? getImmortalRotationSkill(immortalDef, turnNumber, { isDamagePush: isInfiniteHpBoss })
        : null;
      const immortalSkillSpec: ImmortalSkillSpec | null = immortalRotInfo?.skill ?? null;
      const isImmortalEnrageWipeTurn = Boolean(!isInfiniteHpBoss && immortalSkillSpec?.isEnrageWipe);

      // Capture any locked 1-turn Stepped Ultimate Telegraph issued on an earlier turn
      const lockedTelegraph =
        bossTelegraphRef.current && bossTelegraphRef.current.turnIssued < turnNumber
          ? bossTelegraphRef.current
          : null;

      // Uncapped Damage-Push Trial Dynamic Ultimate Trigger:
      // Fires once every 3–14 boss turns OR once 100k–30M damage is inflicted since the last ultimate,
      // rolling a stepped Max HP threshold (50%..1000%) with a guaranteed 1-turn charge warning!
      let isDamagePushUltimateTurn = false;
      let damagePushUltHpPct: BossUltimateMaxHpPct | 0 = 0;
      let damagePushUltTriggerDesc = '';
      if (isInfiniteHpBoss && !isTrainingEncounter) {
        const curUlt = damagePushUltRef.current;
        const nextTurnsSince = curUlt.turnsSinceLastUlt + 1;
        const triggeredByDamage = curUlt.damageSinceLastUlt >= curUlt.nextDamageThreshold;
        const triggeredByTurns = nextTurnsSince >= curUlt.nextTurnThreshold;
        if (lockedTelegraph?.isDamagePushUltimate) {
          isDamagePushUltimateTurn = true;
          damagePushUltHpPct = lockedTelegraph.ultimateMaxHpPct;
          const reason: 'damage' | 'turns' = triggeredByDamage ? 'damage' : 'turns';
          damagePushUltTriggerDesc =
            lockedTelegraph.triggerDesc ??
            (reason === 'damage'
              ? `${formatCompactDamagePushValue(curUlt.damageSinceLastUlt)} / ${formatCompactDamagePushValue(curUlt.nextDamageThreshold)} DMG threshold`
              : `${nextTurnsSince}/${curUlt.nextTurnThreshold} boss turns`);
          const nextThresholds = rollNextDamagePushUltimateThresholds();
          syncDamagePushUlt({
            turnsSinceLastUlt: 0,
            damageSinceLastUlt: 0,
            nextTurnThreshold: nextThresholds.nextTurnThreshold,
            nextDamageThreshold: nextThresholds.nextDamageThreshold,
            ultimatesTriggered: curUlt.ultimatesTriggered + 1,
            lastTriggerReason: reason,
            lastHpPctRolled: damagePushUltHpPct,
          });
        } else if (triggeredByDamage || triggeredByTurns) {
          // Sudden burst crossed the threshold before an end-of-turn charge — lock in a 1-turn charge warning now so the player can react!
          const reason: 'damage' | 'turns' = triggeredByDamage ? 'damage' : 'turns';
          const burstDesc =
            reason === 'damage'
              ? `${formatCompactDamagePushValue(curUlt.damageSinceLastUlt)} / ${formatCompactDamagePushValue(curUlt.nextDamageThreshold)} DMG threshold`
              : `${nextTurnsSince}/${curUlt.nextTurnThreshold} boss turns`;
          const ultSkill = immortalDef?.skills[2] ?? raidDef?.skills[2];
          issueBossUltimateTelegraph({
            skillName: ultSkill?.name ?? `${enemyTemplate.name}'s Realm Ultimate`,
            element: ultSkill?.element ?? enemyTemplate.signatureSkill.element,
            turnIssued: turnNumber,
            isDamagePushUltimate: true,
            triggerDesc: burstDesc,
          });
          syncDamagePushUlt({
            ...curUlt,
            turnsSinceLastUlt: nextTurnsSince,
          });
        } else {
          syncDamagePushUlt({
            ...curUlt,
            turnsSinceLastUlt: nextTurnsSince,
          });
        }
      }

      // Standard Dungeon Boss, Raid Boss, and Realm God Stepped % Max HP Ultimate (unleashed when lockedTelegraph wasn't interrupted!)
      const isSteppedBossUltimateTurn = Boolean(
        !isDamagePushUltimateTurn && !isImmortalEnrageWipeTurn && lockedTelegraph
      );
      const isBossUltimateStrikeTurn = isDamagePushUltimateTurn || isSteppedBossUltimateTurn;
      const activeUltMaxHpPct: BossUltimateMaxHpPct | 0 = isDamagePushUltimateTurn
        ? damagePushUltHpPct
        : isSteppedBossUltimateTurn && lockedTelegraph
          ? lockedTelegraph.ultimateMaxHpPct
          : 0;

      const isSpecial =
        isBossUltimateStrikeTurn ||
        Boolean(immortalSkillSpec) ||
        isRaidEncounter ||
        isHippocampus ||
        isCaerBannogEnragedTurn ||
        turnNumber % 2 === 0;
      const phaseMult = 1 + (activeBossPhase?.atkBoostPct ?? 0) / 100;
      const jugglerSkills = [
        { name: 'Pin Toss', element: 'physical' as ElementType, multiplier: 1.45, appliesStatus: 'bleeding' as StatusEffectId },
        { name: 'Aquatic Squirt', element: 'water' as ElementType, multiplier: 1.48, appliesStatus: 'drenched' as StatusEffectId },
        { name: 'Unicycle Overdrive', element: 'storm' as ElementType, multiplier: 1.50, appliesStatus: 'stunned' as StatusEffectId },
      ];
      const caerBannogSkills = [
        { name: 'Look at the Bones! (Execution Leap)', element: 'physical' as ElementType, multiplier: 1.65, appliesStatus: 'bleeding' as StatusEffectId },
        { name: 'Holy Hand Grenade Counter', element: 'storm' as ElementType, multiplier: 1.55, appliesStatus: 'stunned' as StatusEffectId },
        { name: 'Gore-Splattered Burrow', element: 'earth' as ElementType, multiplier: 1.60, appliesStatus: 'stunned' as StatusEffectId },
        { name: 'That\'s No Ordinary Rabbit! (Mythic Bloodlust)', element: 'curse' as ElementType, multiplier: 1.85, appliesStatus: 'cursed' as StatusEffectId },
      ];
      const hippocampusRotationSkill = isHippocampus
        ? HIPPOCAMPUS_ROTATION_SKILLS[(turnNumber - 1) % HIPPOCAMPUS_ROTATION_SKILLS.length]
        : null;
      let raidRotationSkill: RaidSkillSpec | null = null;
      if (isRaidEncounter && !immortalDef && raidDef && raidDef.skills.length > 0 && !isCaerBannog) {
        // Deterministic 3-skill boss rotation (Slot 0 -> Slot 1 + Charge -> Slot 2 Stepped Ultimate)
        raidRotationSkill = raidDef.skills[(turnNumber - 1) % raidDef.skills.length];
      }
      const isTelegraphedHeavyTurn = Boolean(
        !isBossUltimateStrikeTurn &&
          ((immortalRotInfo?.isTelegraphedHeavy && !isImmortalEnrageWipeTurn) ||
            raidRotationSkill?.isTelegraphedHeavy)
      );
      if ((isTelegraphedHeavyTurn || isBossUltimateStrikeTurn) && lockedTelegraph) {
        syncBossTelegraph(null);
      }
      const damagePushUltSkillBase = isDamagePushUltimateTurn
        ? (immortalDef?.skills[2] ?? raidDef?.skills[2] ?? bestiaryEntry?.signatureSkill ?? enemyTemplate.signatureSkill)
        : null;
      const baseResolvedSigSkill = isDamagePushUltimateTurn && damagePushUltSkillBase
        ? {
            name: `${damagePushUltSkillBase.name} [ULTIMATE · ${activeUltMaxHpPct}% MAX HP]`,
            element: damagePushUltSkillBase.element,
            multiplier: 1.0,
            appliesStatus: damagePushUltSkillBase.appliesStatus,
          }
        : immortalSkillSpec
          ? {
              name: immortalSkillSpec.name,
              element: immortalSkillSpec.element,
              multiplier:
                immortalSkillSpec.multiplier * Math.max(1, immortalSkillSpec.hitCount ?? 1),
              appliesStatus: immortalSkillSpec.appliesStatus,
            }
          : hippocampusRotationSkill
            ? hippocampusRotationSkill
            : isCaerBannog
              ? isCaerBannogEnragedTurn
                ? caerBannogSkills[3]
                : caerBannogSkills[(turnNumber - 1) % 3]
              : isJuggler
                ? jugglerSkills[(turnNumber - 1) % 3]
                : raidRotationSkill
                  ? raidRotationSkill
                  : (bestiaryEntry?.signatureSkill ?? enemyTemplate.signatureSkill);
      const activeSigSkill =
        isSteppedBossUltimateTurn && activeUltMaxHpPct > 0
          ? {
              ...baseResolvedSigSkill,
              name: `${lockedTelegraph?.skillName ?? baseResolvedSigSkill.name} [ULTIMATE · ${activeUltMaxHpPct}% MAX HP]`,
              element: lockedTelegraph?.element ?? baseResolvedSigSkill.element,
            }
          : baseResolvedSigSkill;

      // Immortal 3-skill escalating mechanics (self ATK ramp, Ward shred, dispel)
      if (immortalSkillSpec && !isBossUltimateStrikeTurn) {
        if (immortalSkillSpec.selfAtkScalePct && immortalSkillSpec.selfAtkScalePct > 0) {
          const prevRamp = currentEnemyStatMods.find((m) => m.id === 'immortal_ramp_atk')?.pct ?? 0;
          currentEnemyStatMods = upsertStatModifier(currentEnemyStatMods, {
            id: 'immortal_ramp_atk',
            target: 'self',
            stat: 'atk',
            direction: 'up',
            durationType: 'permanent',
            pct: Math.min(400, prevRamp + immortalSkillSpec.selfAtkScalePct),
          });
          spawnPopup('enemy', `${immortalSkillSpec.name.toUpperCase()} +${immortalSkillSpec.selfAtkScalePct}% ATK`, immortalDef?.accentHex ?? '#FBBF24');
        }
        if (immortalSkillSpec.shredWardPct && runningWardForTurn > 0 && !isImmortalEnrageWipeTurn) {
          const shredded = Math.max(1, Math.round(runningWardForTurn * (immortalSkillSpec.shredWardPct / 100)));
          runningWardForTurn = Math.max(0, runningWardForTurn - shredded);
          heroWardRef.current = runningWardForTurn;
          setHeroWard(runningWardForTurn);
          spawnPopup('hero', `WARD SHRED -${shredded}`, '#F59E0B');
        }
        if (isImmortalEnrageWipeTurn) {
          spawnPopup('enemy', `TURN ${immortalDef?.enrageTurn} ENRAGE · ${immortalSkillSpec.name.toUpperCase()}!`, '#EF4444');
        }
      }
      if (isBossUltimateStrikeTurn && activeUltMaxHpPct > 0) {
        const ultSev = getBossUltimateSeverityMeta(activeUltMaxHpPct);
        soundFx.playBloodlustEnrage();
        spawnPopup('enemy', `ULTIMATE · ${activeUltMaxHpPct}% MAX HP!`, ultSev.accentHex);
      }

      // Raid Boss Tactical Self-Shield & Mend when casting Bastion skill
      if (raidRotationSkill && (raidRotationSkill.selfWardPct || raidRotationSkill.healBossPct)) {
        const raidEffects: string[] = [];
        if (raidRotationSkill.selfWardPct && raidStateRef.current) {
          const curRaid = raidStateRef.current;
          const gateAdd = Math.max(
            50,
            Math.round(Math.max(1, curRaid.maxShieldGateHp) * raidRotationSkill.selfWardPct)
          );
          const nextGate = Math.min(curRaid.maxShieldGateHp, curRaid.currentShieldGateHp + gateAdd);
          updateRaidState({ ...curRaid, currentShieldGateHp: nextGate, lastUpdatedAt: Date.now() });
          raidEffects.push(`+${gateAdd.toLocaleString()} Shield Gate`);
        }
        if (raidRotationSkill.healBossPct && !isInfiniteHpBoss) {
          const bossHealAmt = Math.max(150, Math.round(enemyTemplate.hp * raidRotationSkill.healBossPct));
          nextEnemyHp = Math.min(enemyTemplate.hp, nextEnemyHp + bossHealAmt);
          setEnemyHp(nextEnemyHp);
          if (raidStateRef.current) {
            updateRaidState({ ...raidStateRef.current, currentHp: nextEnemyHp, lastUpdatedAt: Date.now() });
          }
          spawnPopup('enemy', `+${bossHealAmt.toLocaleString()} MEND`, '#10B981');
          raidEffects.push(`+${bossHealAmt.toLocaleString()} Boss HP`);
        }
        if (raidEffects.length > 0) {
          appendLog({
            kind: 'enemy',
            action: raidRotationSkill.name,
            detail: `${enemyTemplate.name} channels ${raidRotationSkill.name} (${raidEffects.join(' · ')})!`,
          });
        }
      }

      // Raid & Realm Immortal Tactical Counter-Mechanics: Reactive Stance (Aegis Bulwark / Power Surge) & 2T Doom Hex
      const activeBossCounterSpec = !isDamagePushUltimateTurn && !isImmortalEnrageWipeTurn
        ? (immortalSkillSpec ?? raidRotationSkill)
        : null;
      if (activeBossCounterSpec?.triggersReactiveStance) {
        const stanceKind = activeBossCounterSpec.triggersReactiveStance;
        const stanceLabel =
          stanceKind === 'aegis_bulwark'
            ? 'Aegis Bulwark (-45% DMG Taken)'
            : 'Power Surge (+35% Boss ATK)';
        syncBossReactiveStance({
          kind: stanceKind,
          turnsLeft: 2,
          label: stanceLabel,
        });
        spawnPopup(
          'enemy',
          stanceKind === 'aegis_bulwark' ? 'AEGIS BULWARK (-45% DMG)!' : 'POWER SURGE (+35% ATK)!',
          stanceKind === 'aegis_bulwark' ? '#38BDF8' : '#FB923C'
        );
        appendLog({
          kind: 'enemy',
          action: stanceKind === 'aegis_bulwark' ? 'Boss Stance · Aegis Bulwark' : 'Boss Stance · Power Surge',
          detail: `${enemyTemplate.name} enters ${stanceLabel} for 2 turns! Counter with Dispel, Armor Break, Curse, or Stagger to shatter it.`,
        });
      }
      if (activeBossCounterSpec?.appliesDoomHex && heroDoomHexTurnsRef.current <= 0 && statusImmuneTurnsRef.current <= 0) {
        syncHeroDoomHexTurns(2);
        spawnPopup('hero', 'DOOM HEX (2T) · CLEANSE OR GUARD!', '#E879F9');
        appendLog({
          kind: 'enemy',
          action: 'Doom Hex Inflicted (2T)',
          detail: `${enemyTemplate.name} marks ${hero.name} with Doom Hex (2T): Cleanse it or hold Active Guard / Ward Spell before countdown expires to avoid a 32% Max HP detonation!`,
        });
      }

      // The Hippocampus Skill 2: Abyssal Kelp Aegis (Self-Ward + Elemental Resistance Stance)
      if (isHippocampus && hippocampusRotationSkill?.id === 'abyssal_kelp_aegis') {
        const kelpWardGain = Math.max(40, Math.round(enemyTemplate.hp * 0.28));
        const nextMaxW = Math.max(kelpWardGain, enemyMaxWard);
        setEnemyMaxWard(nextMaxW);
        const nextEnemyWardVal = Math.min(nextMaxW, enemyWardRef.current + kelpWardGain);
        syncEnemyWard(nextEnemyWardVal);
        syncEnemyElemResistTurns(2);
        soundFx.playObelisk();
        triggerEnemyAnim('sanctuary-cast', '#10B981', 660);
        spawnCastFx('enemy', 'ward', 'water', '#10B981');
        spawnCombatFx('enemy', 'kelp', '#10B981');
        spawnPopup('enemy', `KELP AEGIS +${kelpWardGain} WARD`, '#34D399');
        appendLog({
          kind: 'enemy',
          action: hippocampusRotationSkill.name,
          detail: `${enemyTemplate.name} hardens its dark-moss kelp carapace (+${kelpWardGain} Kelp Ward · -35% Elemental DMG taken for 2 turns)!`,
        });
        const heroTickRes = applyHeroStatusTick(runningHeroHpForTurn, runningHeroStatusList, currentGuard, undefined, {
          enemyHp: nextEnemyHp,
          enemyStatuses: tickedEnemyStatuses,
          currentWard: runningWardForTurn,
        });
        const afterHeroDot = heroTickRes.nextHp;
        runningHeroStatusList = heroTickRes.nextStatuses;
        runningWardForTurn = heroTickRes.nextWard;
        nextEnemyHp = heroTickRes.nextEnemyHp;
        let survivedDot = true;
        if (afterHeroDot <= 0) {
          const saved = tryTriggerMythicCheatDeath(runningWardForTurn);
          if (!saved.survived) {
            survivedDot = false;
            triggerDefeatWithTransition('Expedition Fallen', `${hero.name} succumbed to afflictions.`);
          }
        }
        finalizeTurnEndMods(appliedSilenceThisTurn, true);
        setHeroGuardTurns((g) => Math.max(0, g - 1));
        tickWardSpellDuration();
        setHeroEvadeTurns((e) => Math.max(0, e - 1));
        setWindDodgeTurns(Math.max(0, effectiveWindDodge - 1));
        setTurnNumber((t) => t + 1);
        if (survivedDot && nextEnemyHp <= 0) {
          scheduleVictoryAfterAnimation(
            `${enemyTemplate.name} felled by Blood-Ward explosion!`,
            Math.max(killDelayMs, 1100)
          );
        } else {
          scheduleFinishTurnToHero(survivedDot);
        }
        return;
      }

      if (isCaerBannogEnragedTurn) {
        triggerSynergyRecoil();
      }
      const skillEl = activeSigSkill.element;
      const baseOffense =
        skillEl === 'curse' || skillEl === 'blood' || skillEl === 'water'
          ? Math.max(turnEnemyStats.mag, Math.round(turnEnemyStats.atk * 0.85))
          : skillEl === 'storm' || skillEl === 'fire' || skillEl === 'astral' || skillEl === 'wind'
            ? Math.max(turnEnemyStats.atk, turnEnemyStats.mag)
            : turnEnemyStats.atk;

      const incomingEl = isSpecial ? activeSigSkill.element : 'physical';
      const isMagicEnemyAttack =
        incomingEl === 'fire' ||
        incomingEl === 'water' ||
        incomingEl === 'storm' ||
        incomingEl === 'wind' ||
        incomingEl === 'blood' ||
        incomingEl === 'curse' ||
        incomingEl === 'astral';
      const enemyFxColor = isMagicEnemyAttack ? ELEMENT_VISUALS[incomingEl].accentHex : '#EF4444';

      const enemySkillVfx = classifyEnemySkillVfx(activeSigSkill, Boolean(enemyTemplate.isBoss), isSpecial);
      const enemyVfxMeta = {
        variant: enemySkillVfx.variant,
        hitCount: enemySkillVfx.hitCount,
      };
      const isHexEnemySkill =
        enemySkillVfx.variant === 'hex_malediction' ||
        (isMagicEnemyAttack &&
          (incomingEl === 'curse' ||
            activeSigSkill.appliesStatus === 'cursed' ||
            activeSigSkill.appliesStatus === 'bleeding' ||
            activeSigSkill.appliesStatus === 'armor_break'));
      const isRitualEnemySkill =
        enemySkillVfx.variant === 'convergence_ult' ||
        enemySkillVfx.variant === 'sky_bombard' ||
        (isMagicEnemyAttack &&
          (isCaerBannogEnragedTurn || isRaidEncounter || Boolean(enemyTemplate.isBoss && isSpecial)));
      const enemyCastAnimKind: CombatUnitAnimKind = isMagicEnemyAttack
        ? isHexEnemySkill
          ? 'hex-cast'
          : isRitualEnemySkill
            ? 'ritual-cast'
            : 'magic-cast'
        : isSpecial
          ? 'martial-skill'
          : 'physical-attack';
      const enemyCastAnimDuration = isRitualEnemySkill ? 740 : isMagicEnemyAttack ? 640 : isSpecial ? 540 : 420;
      const enemyCastArchetype: CastAuraArchetype = isHexEnemySkill
        ? 'debuff'
        : isMagicEnemyAttack
          ? 'spell'
          : 'martial';

      triggerEnemyAnim(enemyCastAnimKind, enemyFxColor, enemyCastAnimDuration);
      spawnCastFx('enemy', enemyCastArchetype, incomingEl, enemyFxColor, enemyVfxMeta);
      if (
        isMagicEnemyAttack ||
        enemySkillVfx.variant === 'arrow_volley' ||
        enemySkillVfx.variant === 'sky_bombard'
      ) {
        scheduleTurnStep(() => {
          spawnProjectileFx('to-hero', incomingEl, enemyFxColor, enemyVfxMeta);
        }, 90);
      }

      // The Hippocampus Skill 1 (Poseidon's Surge) & Skill 3 (Riptide Stampede) Corridor Sweep & Tidal Pull
      let guardDisruptedByPull = false;
      let effectiveGuardForHit = currentGuard;
      let effectiveEvadeForHit = currentEvade;
      if (isHippocampus && hippocampusRotationSkill?.id === 'poseidons_surge') {
        spawnCombatFx('hero', 'wave', '#38BDF8');
        if (runningSummons.length > 0) {
          const corridorDmg = Math.max(6, Math.round(turnEnemyStats.mag * 0.52));
          const sweptFallen: string[] = [];
          runningSummons = runningSummons
            .map((comp) => {
              const nextCompHp = comp.hp - corridorDmg;
              if (nextCompHp <= 0) {
                if (comp.specId === 'ancestral_spirit_stag') {
                  const anchoredHp = Math.max(12, Math.round(comp.maxHp * 0.35));
                  triggerSummonIntercept(comp.uid, 'block', '#10B981', 'ETERNAL STAG!');
                  return { ...comp, hp: anchoredHp };
                }
                sweptFallen.push(comp.name);
                return null;
              }
              triggerSummonIntercept(comp.uid, 'absorb', '#38BDF8', `-${corridorDmg}`);
              return { ...comp, hp: nextCompHp };
            })
            .filter((c): c is ActiveCompanion => Boolean(c));
          setActiveSummons(runningSummons);
          appendLog({
            kind: 'enemy',
            action: "Poseidon's Surge · Corridor Lash",
            damage: corridorDmg,
            damageType: 'water',
            detail: `Cobalt tail lash sweeps the midpoint corridor, hitting frontline summons for ${corridorDmg} tidal damage${sweptFallen.length > 0 ? ` (${sweptFallen.join(', ')} washed away!)` : ''}!`,
          });
        }
      } else if (isHippocampus && hippocampusRotationSkill?.id === 'riptide_stampede') {
        triggerTidalPull();
        triggerSynergyRecoil();
        spawnCombatFx('hero', 'wave', '#2563EB');
        spawnCombatFx('enemy', 'wave', '#38BDF8');
        if (currentGuard > 0 || currentEvade > 0) {
          guardDisruptedByPull = true;
          effectiveGuardForHit = Math.max(0, currentGuard - 1);
          effectiveEvadeForHit = Math.max(0, currentEvade - 1);
          spawnPopup('hero', 'TIDAL PULL · GUARD BROKEN!', '#38BDF8');
        }
        if (runningSummons.length > 0) {
          const trampleSummonDmg = Math.max(5, Math.round(turnEnemyStats.atk * 0.4));
          const fallenInPull: string[] = [];
          runningSummons = runningSummons
            .map((comp) => {
              const nextCompHp = comp.hp - trampleSummonDmg;
              if (nextCompHp <= 0) {
                if (comp.specId === 'ancestral_spirit_stag') {
                  const anchoredHp = Math.max(12, Math.round(comp.maxHp * 0.35));
                  triggerSummonIntercept(comp.uid, 'block', '#10B981', 'ETERNAL STAG!');
                  return { ...comp, hp: anchoredHp };
                }
                fallenInPull.push(comp.name);
                return null;
              }
              triggerSummonIntercept(comp.uid, 'absorb', '#2563EB', `-${trampleSummonDmg}`);
              return { ...comp, hp: nextCompHp };
            })
            .filter((c): c is ActiveCompanion => Boolean(c));
          setActiveSummons(runningSummons);
          if (fallenInPull.length > 0) {
            appendLog({
              kind: 'enemy',
              action: 'Riptide Stampede · Tidal Pull',
              detail: `Crashing surf drags the vanguard forward, sweeping away ${fallenInPull.join(', ')}!`,
            });
          }
        }
      }

      // Weather & Blind accuracy check for enemy attack (Ultimates / Enrage Wipe always strike true)
      const enemyIsBlinded = tickedEnemyStatuses.some((s) => s.id === 'blind');
      if (!isImmortalEnrageWipeTurn && !isBossUltimateStrikeTurn && (!rollWeatherAccuracyHit(activeWeather, false) || (enemyIsBlinded && Math.random() < 0.28))) {
        spawnPopup(
          'hero',
          enemyIsBlinded ? 'BLIND · MISS!' : `MISS (${activeWeather.shortTag})`,
          enemyIsBlinded ? '#CBD5E1' : activeWeather.accentHex
        );
        appendLog({
          kind: 'status',
          action: enemyIsBlinded ? 'Blindness Obscures' : `${activeWeather.name} Obscures`,
          detail: `${enemyTemplate.name}'s ${isSpecial ? activeSigSkill.name : 'strike'} misses${enemyIsBlinded ? ' due to Blind' : ` in the ${activeWeather.name}`}!`,
        });
        const heroTickRes = applyHeroStatusTick(runningHeroHpForTurn, runningHeroStatusList, currentGuard, undefined, {
          enemyHp: nextEnemyHp,
          enemyStatuses: tickedEnemyStatuses,
          currentWard: runningWardForTurn,
        });
        const afterHeroDot = heroTickRes.nextHp;
        runningHeroStatusList = heroTickRes.nextStatuses;
        runningWardForTurn = heroTickRes.nextWard;
        nextEnemyHp = heroTickRes.nextEnemyHp;
        let survivedDot = true;
        if (afterHeroDot <= 0) {
          const saved = tryTriggerMythicCheatDeath(runningWardForTurn);
          if (!saved.survived) {
            survivedDot = false;
            triggerDefeatWithTransition('Expedition Fallen', `${hero.name} succumbed to afflictions.`);
          }
        }
        const missPulseHp = applyCrimsonLordTurnPulse(nextEnemyHp, runningWardForTurn);
        finalizeTurnEndMods(appliedSilenceThisTurn);
        setHeroGuardTurns((g) => Math.max(0, g - 1));
        tickWardSpellDuration();
        setHeroEvadeTurns((e) => Math.max(0, e - 1));
        setWindDodgeTurns(Math.max(0, effectiveWindDodge - 1));
        setTurnNumber((t) => t + 1);
        if (survivedDot && missPulseHp <= 0) {
          scheduleVictoryAfterAnimation(
            `${enemyTemplate.name} felled by Sanguine Pulse!`,
            Math.max(killDelayMs, 1100)
          );
        } else {
          scheduleFinishTurnToHero(survivedDot);
        }
        return;
      }

      // Evasion check (+8% bonus dodge if attacker is Slowed +20% Wind dodge aura + Sword-Dancer Evasion + Blind Accuracy Penalty + weather + Lineage Dodge Bonus + Runes/Sets/Obelisks/Shrine/Gauntlet)
      const slowDodgeBonus = enemySlow ? 0.08 : 0;
      const windDodgeBonus = effectiveWindDodge > 0 ? 0.20 : 0;
      const sdEvasionBonus =
        hero.archetype === 'sword_dancer' && sdEvasionTurnsRef.current > 0
          ? sdEvasionPctRef.current / 100
          : 0;
      const enemyAccPenaltyBonus =
        enemyAccPenaltyTurnsRef.current > 0 ? enemyAccPenaltyPctRef.current / 100 : 0;
      const baseDodge = effectiveEvadeForHit > 0 ? 0.55 : 0.05;
      const specDodgeBonus =
        (hasFirstStrikeHaste && turnNumber === 1 ? 0.15 : 0) +
        (hasEvasionCounter ? 0.1 : 0) +
        (hasShadowMomentum ? 0.12 : 0) +
        (ascensionId === 'warden_druid' &&
        (combatDruidFormRef.current === 'storm_eagle' || hasUltraWardenDruid)
          ? combatDruidFormRef.current === 'storm_eagle'
            ? 0.35
            : 0.14
          : 0) +
        (shadowWeaverNonStaffDodge ? 0.18 : 0) +
        (ascensionId === 'rogue_nightblade' ? 0.16 : 0);
      const explorationForgeDodgeBonus =
        (aegisShrineActive ? 0.15 : 0) +
        runeBonuses.dodgePct / 100 +
        setBonuses.dodgePct / 100 +
        obeliskBonuses.dodgePct / 100 +
        (gauntletBlessings?.dodgePct ?? 0) / 100 +
        affixBonuses.dodgeParryPct / 100;
      const dodgeChance = astralBonuses.hasIroncladBastion
        ? 0
        : Math.min(
            0.9,
            baseDodge +
              windDodgeBonus +
              sdEvasionBonus +
              enemyAccPenaltyBonus +
              lineageProf.dodgeChanceBonusPct / 100 +
              slowDodgeBonus +
              activeWeather.dodgeBonusPct +
              specDodgeBonus +
              explorationForgeDodgeBonus
          );
      if (!isImmortalEnrageWipeTurn && !isBossUltimateStrikeTurn && !isTelegraphedHeavyTurn && Math.random() < dodgeChance) {
        triggerHeroAnim('dodge', '#2DD4BF', 440);
        spawnPopup('hero', 'DODGE', '#2FB573');
        appendLog({
          kind: 'hero',
          action: 'Evasion',
          detail: `${hero.name} evades ${enemyTemplate.name}'s ${isSpecial ? activeSigSkill.name : 'strike'}!`,
        });
        const reactiveDodgeRes = fireReactiveLinkedSkill('DODGE', nextEnemyHp, tickedEnemyStatuses);
        if (reactiveDodgeRes.dmgDealtNow > 0) {
          nextEnemyHp = reactiveDodgeRes.nextEnemyHp;
          if (nextEnemyHp <= 0) {
            finalizeTurnEndMods(appliedSilenceThisTurn);
            setHeroGuardTurns(Math.max(0, effectiveGuardForHit - 1));
            tickWardSpellDuration();
            setHeroEvadeTurns(Math.max(0, effectiveEvadeForHit - 1));
            setWindDodgeTurns(Math.max(0, effectiveWindDodge - 1));
            setTurnNumber((t) => t + 1);
            scheduleVictoryAfterAnimation(
              `${enemyTemplate.name} felled by Reactive Trigger!`,
              660
            );
            return;
          }
        }
        if (ascensionId === 'mage_shadow_weaver') {
          const blinkWardFrac = hasUltraMageShadowWeaver ? 0.16 : 0.1;
          const blinkManaFrac = hasUltraMageShadowWeaver ? 0.2 : 0.12;
          const blinkWard =
            !isWardForbidden && maxHeroWard > 0
              ? scaleHeroWardGainBySuppression(Math.max(4, Math.round(maxHeroWard * blinkWardFrac)))
              : 0;
          const blinkMana = Math.max(4, Math.round(maxHeroResource * blinkManaFrac));
          if (blinkWard > 0) {
            runningWardForTurn = clampHeroWardForCap(runningWardForTurn + blinkWard, runningWardForTurn);
            heroWardRef.current = runningWardForTurn;
            setHeroWard(runningWardForTurn);
          }
          setHeroResource((r) => Math.min(maxHeroResource, r + blinkMana));
          spawnPopup('hero', blinkWard > 0 ? `BLINK +${blinkWard}W · +${blinkMana} MP` : `BLINK +${blinkMana} MP`, '#818CF8');
          appendLog({
            kind: 'synergy',
            action: 'Shadow-Weaver Blink',
            detail: `Evading restores ${blinkWard > 0 ? `+${blinkWard} Ward (${Math.round(blinkWardFrac * 100)}%) and ` : ''}+${blinkMana} Mana (${Math.round(blinkManaFrac * 100)}%)!`,
          });
        }
        if (ascensionId === 'rogue_nightblade') {
          const nextDecoys = syncShadowDecoys(shadowDecoysRef.current + 1);
          spawnPopup('hero', `SHADOW DECOY (${nextDecoys}/3)`, '#8B5CF6');
          appendLog({
            kind: 'synergy',
            action: 'Nightblade Shadow Decoy',
            detail: `${hero.name} leaves behind a Shadow Decoy (${nextDecoys}/3)!`,
          });
        }
        if (hero.archetype === 'rogue') {
          setHeroResource((r) => Math.min(maxHeroResource, r + 1));
          if (regionalMythicBonuses.rogueDodgeBackstabPct > 0 && nextEnemyHp > 0) {
            const backstabCrit = Math.random() * 100 < turnHeroStats.crit + regionalMythicBonuses.critBonus + 15;
            const bsDef = enemyDefShred ? turnEnemyStats.def * 0.15 : turnEnemyStats.def * 0.3;
            const backstabDmg = Math.max(
              levelGapMods.minChipFloor,
              Math.round(
                (Math.max(turnHeroStats.atk, turnHeroStats.spd) *
                  (regionalMythicBonuses.rogueDodgeBackstabPct / 100) -
                  bsDef) *
                  (backstabCrit ? 1.55 : 1) *
                  levelGapMods.heroOutgoingMult
              )
            );
            const bsRes = applyIncomingDamageToEnemy(backstabDmg, nextEnemyHp);
            nextEnemyHp = bsRes.nextEnemyHp;
            setEnemyHp(nextEnemyHp);
            setDamageDealt((d) => d + backstabDmg);
            soundFx.playRiposte();
            triggerHeroAnim('physical-attack', '#A3E635', 380);
            triggerEnemyAnim('physical-hit', '#A3E635', 380);
            spawnCombatFx('enemy', 'physical', '#A3E635', 'physical', {
              text: `DODGE BACKSTAB -${backstabDmg}${backstabCrit ? ' CRIT!' : ''}`,
              color: '#A3E635',
              popupKind: backstabCrit ? 'crit' : 'synergy',
            });
            appendLog({
              kind: 'synergy',
              action: 'Mythic Dodge Backstab',
              damage: backstabDmg,
              damageType: 'physical',
              isCrit: backstabCrit,
              detail: `${hero.name} vanishes and counter-backstabs ${enemyTemplate.name} for ${backstabDmg} Mythic damage!`,
            });
            if (nextEnemyHp <= 0) {
              finalizeTurnEndMods(appliedSilenceThisTurn);
              setHeroGuardTurns(Math.max(0, effectiveGuardForHit - 1));
              tickWardSpellDuration();
              setHeroEvadeTurns(Math.max(0, effectiveEvadeForHit - 1));
              setWindDodgeTurns(Math.max(0, effectiveWindDodge - 1));
              setTurnNumber((t) => t + 1);
              scheduleVictoryAfterAnimation(
                `${enemyTemplate.name} felled by ${hero.name}'s Dodge Backstab!`,
                660
              );
              return;
            }
          }
        }
        if (hasEvasionCounter) {
          const counterWard = !isWardForbidden && maxHeroWard > 0 ? Math.max(4, Math.round(maxHeroWard * 0.12)) : 0;
          if (counterWard > 0) {
            runningWardForTurn = clampHeroWardForCap(runningWardForTurn + counterWard, runningWardForTurn);
            heroWardRef.current = runningWardForTurn;
            setHeroWard(runningWardForTurn);
          }
          const counterRes =
            hero.archetype === 'rogue'
              ? 1
              : Math.max(4, Math.round(maxHeroResource * 0.1));
          setHeroResource((r) => Math.min(maxHeroResource, r + counterRes));
          spawnPopup(
            'hero',
            counterWard > 0 ? `GALE REFLEX +${counterWard}W · +${counterRes} RES` : `GALE REFLEX +${counterRes} RES`,
            '#34D399'
          );
        }
        // Sword-Dancer Exclusive Passives: Riposte (Defend + Dodge -> refund 33% Max Ward) & Counter (Dodge -> Extra Turn)
        if (hero.archetype === 'sword_dancer') {
          const isDefendedThisTurn = Boolean(
            turnOverrides?.defendedThisTurn ?? defendedThisTurnRef.current
          );
          if (isDefendedThisTurn && !isWardForbidden && maxHeroWard > 0) {
            const riposteWard = Math.max(4, Math.round(maxHeroWard * 0.33));
            const nextRiposteWard = clampHeroWardForCap(runningWardForTurn + riposteWard, runningWardForTurn);
            runningWardForTurn = nextRiposteWard;
            heroWardRef.current = nextRiposteWard;
            setHeroWard(nextRiposteWard);
            soundFx.playRiposteWard();
            spawnCombatFx('hero', 'status', '#38BDF8');
            spawnPopup('hero', `RIPOSTE +${riposteWard} WARD`, '#38BDF8');
            appendLog({
              kind: 'hero',
              action: 'Riposte · Ward Refund',
              detail: `${hero.name} parries after Defending and refunds +${riposteWard} Ward (33% Max Ward)!`,
            });
          }
          soundFx.playCounterFlash();
          triggerHeroAnim('guard', '#FDE047', 400);
          spawnPopup('hero', 'COUNTER · EXTRA TURN!', '#FDE047');
          appendLog({
            kind: 'hero',
            action: 'Counter · Extra Turn',
            detail: `${hero.name} weaves past the strike and gains an immediate extra turn!`,
          });
          const heroTickRes = applyHeroStatusTick(
            runningHeroHpForTurn,
            runningHeroStatusList,
            effectiveGuardForHit,
            undefined,
            {
              enemyHp: nextEnemyHp,
              enemyStatuses: tickedEnemyStatuses,
              currentWard: runningWardForTurn,
            }
          );
          const afterHeroDot = heroTickRes.nextHp;
          runningHeroStatusList = heroTickRes.nextStatuses;
          runningWardForTurn = heroTickRes.nextWard;
          nextEnemyHp = heroTickRes.nextEnemyHp;
          let survivedDot = true;
          if (afterHeroDot <= 0) {
            const saved = tryTriggerMythicCheatDeath(runningWardForTurn);
            if (!saved.survived) {
              survivedDot = false;
              triggerDefeatWithTransition('Expedition Fallen', `${hero.name} succumbed to afflictions.`);
            }
          }
          finalizeTurnEndMods(appliedSilenceThisTurn);
          setHeroGuardTurns(Math.max(0, effectiveGuardForHit - 1));
          tickWardSpellDuration();
          setHeroEvadeTurns(Math.max(0, effectiveEvadeForHit - 1));
          setWindDodgeTurns(Math.max(0, effectiveWindDodge - 1));
          setTurnNumber((t) => t + 1);
          if (survivedDot && nextEnemyHp <= 0) {
            scheduleVictoryAfterAnimation(
              `${enemyTemplate.name} felled by Blood-Ward explosion!`,
              Math.max(killDelayMs, 1100)
            );
          } else if (survivedDot) {
            scheduleTurnStep(() => {
              if (!defeatResolvedRef.current && !victoryResolvedRef.current) {
                finishTurnToHero(true);
              }
            }, 420);
          }
          return;
        }
        if (hero.archetype === 'monk' && effectiveMonkStances.includes('crane') && nextEnemyHp > 0) {
          const riposteCrit = Math.random() * 100 < turnHeroStats.crit + regionalMythicBonuses.critBonus;
          const riposteWeaponMult = monkIsUnarmed ? 1.85 : monkHasQuarterstaff ? 1.55 : 1.0;
          const riposteDefMit = enemyDefShred ? turnEnemyStats.def * 0.2 : turnEnemyStats.def * 0.35;
          const riposteBaseStat =
            ascensionId === 'monk_astral'
              ? turnHeroStats.mag
              : Math.max(turnHeroStats.atk, turnHeroStats.spd * 0.85);
          let riposteDmg = Math.max(
            levelGapMods.minChipFloor,
            Math.round((riposteBaseStat * 1.45 - riposteDefMit) * (riposteCrit ? 1.55 : 1))
          );
          riposteDmg = Math.max(1, Math.round(riposteDmg * riposteWeaponMult * levelGapMods.heroOutgoingMult));
          const riposteRes = applyIncomingDamageToEnemy(riposteDmg, nextEnemyHp);
          nextEnemyHp = riposteRes.nextEnemyHp;
          setEnemyHp(nextEnemyHp);
          setDamageDealt((d) => d + riposteDmg);
          soundFx.playRiposte();
          triggerHeroAnim('physical-attack', '#38BDF8', 380);
          triggerEnemyAnim('physical-hit', '#38BDF8', 380);
          spawnCombatFx('enemy', 'physical', '#38BDF8', 'physical', {
            text: `CRANE RIPOSTE -${riposteDmg}${riposteCrit ? ' CRIT!' : ''}`,
            color: '#38BDF8',
            popupKind: riposteCrit ? 'crit' : 'damage',
          });
          appendLog({
            kind: 'hero',
            action: 'Crane Stance · Riposte',
            damage: riposteDmg,
            damageType: 'physical',
            isCrit: riposteCrit,
            detail: `${hero.name} weaves past the strike in Crane Stance and counters for ${riposteDmg} damage!`,
          });
          if (nextEnemyHp <= 0) {
            finalizeTurnEndMods(appliedSilenceThisTurn);
            setHeroGuardTurns(Math.max(0, effectiveGuardForHit - 1));
            tickWardSpellDuration();
            setHeroEvadeTurns(Math.max(0, effectiveEvadeForHit - 1));
            setWindDodgeTurns(Math.max(0, effectiveWindDodge - 1));
            setTurnNumber((t) => t + 1);
            scheduleVictoryAfterAnimation(
              `${enemyTemplate.name} felled by ${hero.name}'s Crane Stance Riposte!`,
              660
            );
            return;
          }
        }
        const heroTickRes = applyHeroStatusTick(runningHeroHpForTurn, runningHeroStatusList, effectiveGuardForHit, undefined, {
          enemyHp: nextEnemyHp,
          enemyStatuses: tickedEnemyStatuses,
          currentWard: runningWardForTurn,
        });
        const afterHeroDot = heroTickRes.nextHp;
        runningHeroStatusList = heroTickRes.nextStatuses;
        runningWardForTurn = heroTickRes.nextWard;
        nextEnemyHp = heroTickRes.nextEnemyHp;
        let survivedDot = true;
        if (afterHeroDot <= 0) {
          const saved = tryTriggerMythicCheatDeath(runningWardForTurn);
          if (!saved.survived) {
            survivedDot = false;
            triggerDefeatWithTransition('Expedition Fallen', `${hero.name} succumbed to afflictions.`);
          }
        }
        const dodgePulseHp = applyCrimsonLordTurnPulse(nextEnemyHp, runningWardForTurn);
        finalizeTurnEndMods(appliedSilenceThisTurn);
        setHeroGuardTurns(Math.max(0, effectiveGuardForHit - 1));
        tickWardSpellDuration();
        setHeroEvadeTurns(Math.max(0, effectiveEvadeForHit - 1));
        setWindDodgeTurns(Math.max(0, effectiveWindDodge - 1));
        setTurnNumber((t) => t + 1);
        if (survivedDot && dodgePulseHp <= 0) {
          scheduleVictoryAfterAnimation(
            `${enemyTemplate.name} felled by Sanguine Pulse!`,
            Math.max(killDelayMs, 1100)
          );
        } else {
          scheduleFinishTurnToHero(survivedDot);
        }
        return;
      }

      const hexCursePenalty = 0.12 * (1 + lineageProf.hexPotencyBonusPct / 100);
      const curseMult = tickedEnemyStatuses.some((s) => s.id === 'cursed') ? 1 - hexCursePenalty : 1.0;
      const isEnemyBossCrit =
        (isRaidEncounter || Boolean(immortalSkillSpec?.critDmgMarkPct)) &&
        Math.random() * 100 < Math.max(0, Math.min(60, turnEnemyStats.crit + (immortalSkillSpec?.critDmgMarkPct ? 25 : 0)));
      const enemyCritMult = isEnemyBossCrit
        ? immortalSkillSpec?.critDmgMarkPct
          ? 1.5
          : isMythicRaid
            ? 1.45
            : 1.3
        : 1.0;
      const bossPowerSurgeMult =
        bossReactiveStanceRef.current?.kind === 'power_surge' ? 1.35 : 1.0;
      let rawDmg =
        baseOffense *
        phaseMult *
        curseMult *
        bossPowerSurgeMult *
        levelGapMods.enemyIncomingMult *
        (isSpecial ? activeSigSkill.multiplier : 1.0) *
        enemyCritMult;
      const preMitigationEnemyDmg = rawDmg;
      // Tier 7+ Mitigation Rebalance + Armor Fracture + Hard 65% Passive DR Cap
      const isBloodMageHero = hero.archetype === 'blood_mage';
      const isTier7PlusWardHero = !isBloodMageHero && hero.tier >= 7;
      const defEfficiency = isBloodMageHero
        ? levelGapMods.isOverwhelming
          ? 0.55
          : 0.9
        : isTier7PlusWardHero
          ? levelGapMods.isOverwhelming
            ? 0.18
            : 0.3
          : levelGapMods.isOverwhelming
            ? 0.22
            : 0.4;
      const defIgnoreFrac = immortalSkillSpec?.ignoreDefPct ? Math.min(1, immortalSkillSpec.ignoreDefPct / 100) : 0;
      const fractureDefLossFrac = Math.min(
        0.6,
        (heroArmorFractureStacksRef.current * BOSS_ARMOR_FRACTURE_DEF_LOSS_PCT) / 100
      );
      const effectiveHeroDef = turnHeroStats.def * Math.max(0, 1 - defIgnoreFrac - fractureDefLossFrac);
      const defFloorMult = isBloodMageHero ? 0.16 : isTier7PlusWardHero ? 0.52 : 0.34;
      rawDmg = Math.max(rawDmg * defFloorMult, rawDmg - effectiveHeroDef * defEfficiency);
      rawDmg = Math.max(8, rawDmg);

      // Additive Passive / Buffed DR Pool capped strictly at 65% (reduced -5% per Armor Fracture stack, floor 25%)
      // Dedicated active 1-turn defenses (Guard, Ward Spell, Blade Shield, Parry Stance) apply AFTER this cap.
      const passiveDrCap = Math.max(0.25, 0.65 - heroArmorFractureStacksRef.current * 0.05);
      const heroResPct = Math.max(0, Math.min(75, turnHeroStats.res));
      let passiveDrSum = 0;
      if (isBloodMageHero) {
        passiveDrSum += Math.min(0.45, (heroResPct * (isMagicEnemyAttack ? 0.72 : 0.52)) / 100);
        passiveDrSum += Math.min(0.2, 0.08 + Math.min(0.12, hero.maxHp / Math.max(400, hero.tier * 2400)));
      } else if (heroResPct > 0) {
        passiveDrSum += Math.min(0.3, (heroResPct * (isMagicEnemyAttack ? 0.4 : 0.15)) / 100);
      }

      let crimsonConvertedAttackBleed = 0;
      if (isTier7PlusWardHero && runningWardForTurn > 0) {
        passiveDrSum += Math.min(0.34, 0.22 + (hero.tier - 7) * 0.04);
      } else if (isCrimsonLord && runningWardForTurn > 0 && !isImmortalEnrageWipeTurn && rawDmg > 0) {
        const effectiveCrimsonMitFrac = Math.min(passiveDrCap, crimsonLordWardMitigationPct / 100);
        crimsonConvertedAttackBleed = Math.max(1, Math.round(rawDmg * effectiveCrimsonMitFrac));
        passiveDrSum += effectiveCrimsonMitFrac;
      }

      if (hero.archetype === 'sword_dancer') {
        const bladeMitPct = Math.min(
          36,
          spiritBladesRef.current * (4 + (bladeOrbitTurnsRef.current > 0 ? 4 : 0))
        );
        passiveDrSum += bladeMitPct / 100;
      }
      if (hasBrassCarapace && (incomingEl === 'fire' || incomingEl === 'physical')) {
        passiveDrSum += 0.18;
      }
      if (hasDuatShroud && incomingEl === 'curse') {
        passiveDrSum += 0.22;
      }
      if (regionalMythicBonuses.incomingReducePct > 0) {
        passiveDrSum += regionalMythicBonuses.incomingReducePct / 100;
      }
      if (hasSummonEmpower && (runningSummons.length > 0 || Boolean(equippedPet))) {
        passiveDrSum += 0.08;
      }
      if (hasUnyieldingBastion) {
        passiveDrSum += 0.12;
      }
      if (setBonuses.damageReductionPct > 0) {
        passiveDrSum += Math.min(0.35, setBonuses.damageReductionPct / 100);
      }

      const appliedPassiveDr = Math.min(passiveDrCap, passiveDrSum);
      rawDmg = Math.max(4, rawDmg * (1 - appliedPassiveDr));

      // Dedicated Active Defenses (Applied AFTER the 65% passive DR cap — rewards active timing!)
      const wardReductionFraction = Math.min(0.65, 0.45 * lineageProf.wardPotencyMultiplier);
      if (effectiveGuardForHit > 0) {
        rawDmg *= 1 - wardReductionFraction;
      }
      let bladeShieldConsumedThisTurn = false;
      if (hero.archetype === 'sword_dancer') {
        if (sdDamageMitigationPctRef.current > 0) {
          rawDmg *= 1 - Math.min(65, sdDamageMitigationPctRef.current) / 100;
        }
        if (bladeShieldActiveRef.current) {
          bladeShieldConsumedThisTurn = true;
          rawDmg *= 0.5;
          bladeShieldActiveRef.current = false;
          setBladeShieldActive(false);
          spawnPopup('hero', 'BLADE SHIELD -50%', '#38BDF8');
        }
      }

      // Telegraphed Tank-Buster Counter-Play: Requires ACTIVE Guard, Active Ward Spell, or Blade Shield!
      // Passive Ward alone cannot negate a Tank-Buster — unguarded hits punish (+55% DMG) + shred Ward 2.25x + Fracture Armor.
      const heroHasActiveTelegraphCounter =
        effectiveGuardForHit > 0 ||
        activeWardSpellAbsorbPct > 0 ||
        bladeShieldConsumedThisTurn;
      if (isTelegraphedHeavyTurn && !isImmortalEnrageWipeTurn) {
        if (heroHasActiveTelegraphCounter) {
          rawDmg *= 0.5;
          spawnPopup('hero', 'TANK-BUSTER GUARDED (-50%)', '#38BDF8');
          appendLog({
            kind: 'hero',
            action: 'Tank-Buster Countered',
            detail: `${hero.name}'s active Guard / Ward Spell halves ${enemyTemplate.name}'s telegraphed ${activeSigSkill.name} (-50% damage)!`,
          });
        } else {
          rawDmg *= 1.55;
          spawnPopup('hero', 'UNGUARDED TANK-BUSTER (+55%)!', '#EF4444');
          appendLog({
            kind: 'enemy',
            action: 'Unguarded Tank-Buster',
            detail: `${hero.name} failed to raise Active Guard or a Ward Spell against ${activeSigSkill.name} — impact surges +55% and shreds Ward 2.25×!`,
          });
        }
      }

      if (currentHeroStatusList.some((s) => s.id === 'armor_break')) {
        rawDmg *= 1.18;
      }
      if (heroExposedTurnsRef.current > 0) {
        rawDmg *= 1.2;
      }
      if (ascensionId === 'warrior_berserker' && runningHeroHpForTurn < effectiveHeroMaxHp * 0.4) {
        rawDmg *= 1.15;
      }

      // Status × Element interactions on hero (e.g. Drenched hero takes -28% Fire, +30% Storm)
      const heroStatusIds = currentHeroStatusList.map((s) => s.id);
      const heroStatusElMod = computeStatusElementDamageModifier(heroStatusIds, incomingEl);
      rawDmg *= heroStatusElMod.multiplier;

      if (isRaidWeatherResonant && raidDef && incomingEl === raidDef.element) {
        rawDmg *= 1.15;
      }

      const weatherScaledDmg = applyWeatherElementMultiplier(rawDmg, incomingEl, activeWeather);
      const infernalEnrageStacks = isInfiniteHpBoss ? (raidStateRef.current?.enrageStacks ?? 0) : 0;
      const infernalWardSpellScale =
        infernalEnrageStacks > 0 ? Math.max(0.15, 1 - infernalEnrageStacks * 0.032) : 1;
      const mythicWardSpellScale = isMythicRaid ? 0.7 : 1;
      const rawScaledWardSpellAbsorb = Math.round(
        activeWardSpellAbsorbPct * infernalWardSpellScale * mythicWardSpellScale
      );
      const effectiveEnemyWardSpellAbsorbPct = isMythicRaid
        ? Math.min(70, rawScaledWardSpellAbsorb)
        : rawScaledWardSpellAbsorb;
      let postWardSpellDmg = weatherScaledDmg;
      if (effectiveEnemyWardSpellAbsorbPct >= 100) {
        postWardSpellDmg = 0;
      } else if (effectiveEnemyWardSpellAbsorbPct > 0) {
        postWardSpellDmg = weatherScaledDmg * (1 - effectiveEnemyWardSpellAbsorbPct / 100);
      }
      if (isInfiniteHpBoss && infernalEnrageStacks >= 3) {
        const infernalPierceFloorPct = Math.min(0.68, 0.06 + infernalEnrageStacks * 0.022);
        postWardSpellDmg = Math.max(postWardSpellDmg, preMitigationEnemyDmg * infernalPierceFloorPct);
      } else if (isMythicRaid) {
        postWardSpellDmg = Math.max(postWardSpellDmg, preMitigationEnemyDmg * 0.22);
      }
      const rawFinalDmg =
        effectiveEnemyWardSpellAbsorbPct >= 100 && !(isInfiniteHpBoss && infernalEnrageStacks >= 3) && !isMythicRaid
          ? 0
          : Math.max(4, Math.round(postWardSpellDmg));

      // Co-op Aggro Split: route enemy attacks to Partner ~48% of the time (or 100% if P1 is down)
      if (
        coopModeRef.current === 'host' &&
        coopPartnerUnitRef.current &&
        coopPartnerUnitRef.current.hp > 0 &&
        (runningHeroHpForTurn <= 0 || Math.random() < 0.48)
      ) {
        const hitPartnerRes = resolveEnemyHitAgainstPartner({
          partnerSnap: coopPartnerUnitRef.current,
          enemyTemplate,
          rawIncomingDmg: rawFinalDmg,
          attackName: isSpecial ? activeSigSkill.name : 'Attack',
          attackElement: incomingEl,
          appliesStatus: isSpecial ? activeSigSkill.appliesStatus : undefined,
          turnNumber,
        });
        coopPartnerUnitRef.current = hitPartnerRes.nextPartner;
        setCoopPartnerUnit(hitPartnerRes.nextPartner);
        hitPartnerRes.popups.forEach((pp) => {
          spawnPopup(pp.target, pp.text, pp.color, { kind: pp.kind });
        });
        appendLog({
          kind: hitPartnerRes.logEntry.kind,
          action: hitPartnerRes.logEntry.action,
          damage: hitPartnerRes.logEntry.damage,
          detail: hitPartnerRes.logEntry.detail,
        });
        if (runningHeroHpForTurn <= 0 && hitPartnerRes.nextPartner.hp <= 0) {
          finalizeTurnEndMods(appliedSilenceThisTurn);
          triggerDefeatWithTransition('Party Defeated', `Both ${hero.name} and ${hitPartnerRes.nextPartner.name} have fallen.`);
          return;
        }
        const heroTickRes =
          runningHeroHpForTurn > 0
            ? applyHeroStatusTick(runningHeroHpForTurn, runningHeroStatusList, effectiveGuardForHit, undefined, {
                enemyHp: nextEnemyHp,
                enemyStatuses: runningEnemyStatuses,
                currentWard: runningWardForTurn,
              })
            : { nextHp: 0, nextStatuses: runningHeroStatusList, nextWard: runningWardForTurn, nextEnemyHp };
        const afterHeroDot = heroTickRes.nextHp;
        runningHeroStatusList = heroTickRes.nextStatuses;
        runningWardForTurn = heroTickRes.nextWard;
        nextEnemyHp = heroTickRes.nextEnemyHp;
        let survivedDot = runningHeroHpForTurn > 0;
        if (runningHeroHpForTurn > 0 && afterHeroDot <= 0) {
          const saved = tryTriggerMythicCheatDeath(runningWardForTurn);
          if (!saved.survived) {
            survivedDot = false;
            triggerDefeatWithTransition('Expedition Fallen', `${hero.name} succumbed to afflictions.`);
          }
        }
        finalizeTurnEndMods(appliedSilenceThisTurn);
        setHeroGuardTurns(Math.max(0, effectiveGuardForHit - 1));
        tickWardSpellDuration();
        setHeroEvadeTurns(Math.max(0, effectiveEvadeForHit - 1));
        setWindDodgeTurns(Math.max(0, effectiveWindDodge - 1));
        setTurnNumber((t) => t + 1);
        if (nextEnemyHp <= 0) {
          scheduleVictoryAfterAnimation(
            `${enemyTemplate.name} felled by Blood-Ward explosion!`,
            Math.max(killDelayMs, 1100)
          );
        } else {
          scheduleFinishTurnToHero(survivedDot);
        }
        return;
      }

      // Ascension Parry checks (Crimson Duelist 18% parry counter; Master Ansei autonomous Spirit Blade parry up to 28% + 30%/55% reflect)
      // Telegraphed Tank-Busters & Realm Ultimates cannot be passively parried away.
      if (
        ascensionId === 'rogue_crimson_duelist' &&
        !isTelegraphedHeavyTurn &&
        !isBossUltimateStrikeTurn &&
        !isImmortalEnrageWipeTurn &&
        rawFinalDmg > 0 &&
        Math.random() < 0.18
      ) {
        let bleedDetonationDmg = 0;
        const activeEnemyBleed = runningEnemyStatuses.find((s) => s.id === 'bleeding');
        if (hasUltraRogueCrimsonDuelist && activeEnemyBleed) {
          const perTickBleed = computeStatusDotDamage(
            'bleeding',
            activeEnemyBleed.potencyLevel,
            enemyTemplate.hp,
            runningEnemyStatuses.length
          );
          bleedDetonationDmg = Math.max(
            6,
            Math.round(perTickBleed * Math.max(1, activeEnemyBleed.turnsLeft) * levelGapMods.heroOutgoingMult)
          );
          runningEnemyStatuses = runningEnemyStatuses.filter((s) => s.id !== 'bleeding');
          setEnemyStatusList(runningEnemyStatuses);
        }
        const parryCounter =
          Math.max(8, Math.round(turnHeroStats.atk * 0.85 * levelGapMods.heroOutgoingMult)) +
          bleedDetonationDmg;
        const parryRes = applyIncomingDamageToEnemy(parryCounter, nextEnemyHp);
        nextEnemyHp = parryRes.nextEnemyHp;
        setEnemyHp(nextEnemyHp);
        setDamageDealt((d) => d + parryCounter);
        soundFx.playRiposte();
        combatAudio.playParryBlock('parry', 1.0);
        triggerHeroAnim('physical-attack', '#F43F5E', 400);
        triggerEnemyAnim('physical-hit', '#F43F5E', 400);
        spawnCombatFx('enemy', 'physical', '#F43F5E', 'physical', {
          text:
            bleedDetonationDmg > 0
              ? `ROSE PARRY BLEED BURST -${parryCounter}`
              : `ROSE PARRY -${parryCounter}`,
          color: '#FB7185',
          popupKind: 'synergy',
        });
        appendLog({
          kind: 'synergy',
          action:
            bleedDetonationDmg > 0
              ? 'Crimson Duelist Parry · Velvet Bleed Detonation'
              : 'Crimson Duelist Parry',
          damage: parryCounter,
          damageType: 'physical',
          detail: `${hero.name} parries ${enemyTemplate.name}'s blow${bleedDetonationDmg > 0 ? `, detonating all active Bleeds for +${bleedDetonationDmg},` : ''} and ripostes for ${parryCounter} damage!`,
        });
        if (nextEnemyHp <= 0) {
          finalizeTurnEndMods(appliedSilenceThisTurn);
          setHeroGuardTurns(Math.max(0, effectiveGuardForHit - 1));
          tickWardSpellDuration();
          setHeroEvadeTurns(Math.max(0, effectiveEvadeForHit - 1));
          setWindDodgeTurns(Math.max(0, effectiveWindDodge - 1));
          setTurnNumber((t) => t + 1);
          scheduleVictoryAfterAnimation(
            `${enemyTemplate.name} felled by ${hero.name}'s Crimson Duelist Parry!`,
            660
          );
          return;
        }
        const heroTickRes = applyHeroStatusTick(runningHeroHpForTurn, runningHeroStatusList, effectiveGuardForHit, undefined, {
          enemyHp: nextEnemyHp,
          enemyStatuses: runningEnemyStatuses,
          currentWard: runningWardForTurn,
        });
        const afterHeroDot = heroTickRes.nextHp;
        runningHeroStatusList = heroTickRes.nextStatuses;
        runningWardForTurn = heroTickRes.nextWard;
        nextEnemyHp = heroTickRes.nextEnemyHp;
        let survivedDot = true;
        if (afterHeroDot <= 0) {
          const saved = tryTriggerMythicCheatDeath(runningWardForTurn);
          if (!saved.survived) {
            survivedDot = false;
            triggerDefeatWithTransition('Expedition Fallen', `${hero.name} succumbed to afflictions.`);
          }
        }
        finalizeTurnEndMods(appliedSilenceThisTurn);
        setHeroGuardTurns(Math.max(0, effectiveGuardForHit - 1));
        tickWardSpellDuration();
        setHeroEvadeTurns(Math.max(0, effectiveEvadeForHit - 1));
        setWindDodgeTurns(Math.max(0, effectiveWindDodge - 1));
        setTurnNumber((t) => t + 1);
        scheduleFinishTurnToHero(survivedDot);
        return;
      }

      if (
        ascensionId === 'sword_dancer_master_ansei' &&
        !isTelegraphedHeavyTurn &&
        !isBossUltimateStrikeTurn &&
        !isImmortalEnrageWipeTurn &&
        spiritBladesRef.current > 0 &&
        rawFinalDmg > 0 &&
        Math.random() < Math.min(0.28, spiritBladesRef.current * 0.05)
      ) {
        const reflectMult = hasUltraSdMasterAnsei ? 0.55 : 0.3;
        const anseiParryReflect = Math.max(6, Math.round(rawFinalDmg * reflectMult));
        const apRes = applyIncomingDamageToEnemy(anseiParryReflect, nextEnemyHp);
        nextEnemyHp = apRes.nextEnemyHp;
        setEnemyHp(nextEnemyHp);
        setDamageDealt((d) => d + anseiParryReflect);
        if (hasUltraSdMasterAnsei) {
          const manifestedBlades = syncSpiritBlades(spiritBladesRef.current + 1);
          spawnPopup('hero', `SHEHAI BLADE (${manifestedBlades}/${maxSpiritBlades})`, '#38BDF8');
        }
        soundFx.playSpiritBladeSlash();
        triggerHeroAnim('guard', '#06B6D4', 420);
        triggerEnemyAnim('magic-hit', '#06B6D4', 420);
        spawnCombatFx('enemy', 'magic', '#06B6D4', 'astral', {
          text: `SHEHAI PARRY · REFLECT -${anseiParryReflect}`,
          color: '#38BDF8',
          popupKind: 'synergy',
        });
        appendLog({
          kind: 'synergy',
          action: 'Master Ansei Blade Parry',
          damage: anseiParryReflect,
          damageType: 'astral',
          detail: `Orbiting Spirit Blades intercept and parry ${enemyTemplate.name}'s attack, reflecting ${anseiParryReflect} damage (${Math.round(reflectMult * 100)}%)${hasUltraSdMasterAnsei ? ' and manifesting +1 Spirit Blade' : ''}!`,
        });
        if (nextEnemyHp <= 0) {
          finalizeTurnEndMods(appliedSilenceThisTurn);
          setHeroGuardTurns(Math.max(0, effectiveGuardForHit - 1));
          tickWardSpellDuration();
          setHeroEvadeTurns(Math.max(0, effectiveEvadeForHit - 1));
          setWindDodgeTurns(Math.max(0, effectiveWindDodge - 1));
          setTurnNumber((t) => t + 1);
          scheduleVictoryAfterAnimation(
            `${enemyTemplate.name} felled by Master Ansei Spirit Blade Parry!`,
            660
          );
          return;
        }
        const heroTickRes = applyHeroStatusTick(runningHeroHpForTurn, runningHeroStatusList, effectiveGuardForHit, undefined, {
          enemyHp: nextEnemyHp,
          enemyStatuses: runningEnemyStatuses,
          currentWard: runningWardForTurn,
        });
        const afterHeroDot = heroTickRes.nextHp;
        runningHeroStatusList = heroTickRes.nextStatuses;
        runningWardForTurn = heroTickRes.nextWard;
        nextEnemyHp = heroTickRes.nextEnemyHp;
        let survivedDot = true;
        if (afterHeroDot <= 0) {
          const saved = tryTriggerMythicCheatDeath(runningWardForTurn);
          if (!saved.survived) {
            survivedDot = false;
            triggerDefeatWithTransition('Expedition Fallen', `${hero.name} succumbed to afflictions.`);
          }
        }
        finalizeTurnEndMods(appliedSilenceThisTurn);
        setHeroGuardTurns(Math.max(0, effectiveGuardForHit - 1));
        tickWardSpellDuration();
        setHeroEvadeTurns(Math.max(0, effectiveEvadeForHit - 1));
        setWindDodgeTurns(Math.max(0, effectiveWindDodge - 1));
        setTurnNumber((t) => t + 1);
        scheduleFinishTurnToHero(survivedDot);
        return;
      }

      // Warden Lineage: 25% chance for an active summon to intercept normal incoming damage (Tank-Busters pierce passive blocks)
      if (
        !isImmortalEnrageWipeTurn &&
        !isBossUltimateStrikeTurn &&
        !isTelegraphedHeavyTurn &&
        runningSummons.length > 0 &&
        lineageProf.summonBlockChance > 0 &&
        Math.random() < lineageProf.summonBlockChance
      ) {
        const blocker = runningSummons[Math.floor(Math.random() * runningSummons.length)];
        soundFx.playObelisk();
        triggerSummonIntercept(blocker.uid, 'block', '#14B8A6', 'BLOCKED!');
        triggerHeroAnim('guard', '#14B8A6', 440);
        spawnCombatFx('hero', 'status', '#14B8A6');
        spawnPopup('hero', `BLOCKED (${blocker.name})`, '#14B8A6');
        appendLog({
          kind: 'hero',
          action: 'Summon Block',
          isIntercept: true,
          detail: `${blocker.name} intercepts and blocks ${enemyTemplate.name}'s ${isSpecial ? activeSigSkill.name : 'strike'} (${Math.round(lineageProf.summonBlockChance * 100)}% Warden Pact)!`,
        });
        const heroTickRes = applyHeroStatusTick(runningHeroHpForTurn, runningHeroStatusList, currentGuard, undefined, {
          enemyHp: nextEnemyHp,
          enemyStatuses: runningEnemyStatuses,
          currentWard: runningWardForTurn,
        });
        const afterHeroDot = heroTickRes.nextHp;
        runningHeroStatusList = heroTickRes.nextStatuses;
        runningWardForTurn = heroTickRes.nextWard;
        nextEnemyHp = heroTickRes.nextEnemyHp;
        let survivedDot = true;
        if (afterHeroDot <= 0) {
          const saved = tryTriggerMythicCheatDeath(runningWardForTurn);
          if (!saved.survived) {
            survivedDot = false;
            triggerDefeatWithTransition('Expedition Fallen', `${hero.name} succumbed to afflictions.`);
          }
        }
        finalizeTurnEndMods(appliedSilenceThisTurn);
        setHeroGuardTurns((g) => Math.max(0, g - 1));
        tickWardSpellDuration();
        setHeroEvadeTurns((e) => Math.max(0, e - 1));
        setWindDodgeTurns(Math.max(0, effectiveWindDodge - 1));
        setTurnNumber((t) => t + 1);
        if (survivedDot && nextEnemyHp <= 0) {
          scheduleVictoryAfterAnimation(
            `${enemyTemplate.name} felled by Blood-Ward explosion!`,
            Math.max(killDelayMs, 1100)
          );
        } else {
          scheduleFinishTurnToHero(survivedDot);
        }
        return;
      }

      // Invulnerable Equipped Pet Block Check (up to 8% chance; pets cannot be hit or damaged)
      if (equippedPet) {
        const petBlockPct = Math.min(
          PET_MAX_BLOCK_PCT,
          computePetCombatValues(
            equippedPet,
            { ...turnHeroStats, maxHp: hero.maxHp },
            maxHeroWard,
            hero.archetype
          ).blockChancePct
        );
        if (!isImmortalEnrageWipeTurn && !isBossUltimateStrikeTurn && petBlockPct > 0 && Math.random() * 100 < petBlockPct) {
          const petElColor = ELEMENT_VISUALS[equippedPet.element].accentHex;
          soundFx.playObelisk();
          if (petBlockTimerRef.current) window.clearTimeout(petBlockTimerRef.current);
          setPetBlockFlash({
            key: Date.now(),
            label: 'BLOCKED!',
            element: equippedPet.element,
            color: petElColor,
            petName: equippedPetName,
            blockPct: petBlockPct,
          });
          petBlockTimerRef.current = window.setTimeout(() => setPetBlockFlash(null), 720);
          vfxCanvasRef.current?.emitPetBarrier('hero', petElColor);
          triggerHeroAnim('guard', petElColor, 460);
          spawnPopup('hero', `PET BLOCK (${equippedPetName})`, petElColor);
          appendLog({
            kind: 'hero',
            action: 'Pet Block',
            isIntercept: true,
            detail: `${equippedPetName} shields ${hero.name} and blocks ${enemyTemplate.name}'s ${isSpecial ? activeSigSkill.name : 'strike'} (${petBlockPct}% Pet Block)!`,
          });
          const heroTickRes = applyHeroStatusTick(runningHeroHpForTurn, runningHeroStatusList, currentGuard, undefined, {
            enemyHp: nextEnemyHp,
            enemyStatuses: runningEnemyStatuses,
            currentWard: runningWardForTurn,
          });
          const afterHeroDot = heroTickRes.nextHp;
          runningHeroStatusList = heroTickRes.nextStatuses;
          runningWardForTurn = heroTickRes.nextWard;
          nextEnemyHp = heroTickRes.nextEnemyHp;
          let survivedDot = true;
          if (afterHeroDot <= 0) {
            const saved = tryTriggerMythicCheatDeath(runningWardForTurn);
            if (!saved.survived) {
              survivedDot = false;
              triggerDefeatWithTransition('Expedition Fallen', `${hero.name} succumbed to afflictions.`);
            }
          }
          finalizeTurnEndMods(appliedSilenceThisTurn);
          setHeroGuardTurns((g) => Math.max(0, g - 1));
          tickWardSpellDuration();
          setHeroEvadeTurns((e) => Math.max(0, e - 1));
          setWindDodgeTurns(Math.max(0, effectiveWindDodge - 1));
          setTurnNumber((t) => t + 1);
          if (survivedDot && nextEnemyHp <= 0) {
            scheduleVictoryAfterAnimation(
              `${enemyTemplate.name} felled by Blood-Ward explosion!`,
              Math.max(killDelayMs, 1100)
            );
          } else {
            scheduleFinishTurnToHero(survivedDot);
          }
          return;
        }
      }

      // Astral Constellation Parry/Block, Ironclad Bastion, Vanguard Retaliation & Soul-Tether Link
      let finalDmg = rawFinalDmg;
      let interceptNote = '';
      const ironcladConvertedParryPct = astralBonuses.hasIroncladBastion
        ? Math.round(
            (Math.round(turnHeroStats.spd * 0.25) +
              affixBonuses.dodgeParryPct +
              (aegisShrineActive ? 15 : 0) +
              runeBonuses.dodgePct +
              setBonuses.dodgePct +
              obeliskBonuses.dodgePct +
              (gauntletBlessings?.dodgePct ?? 0)) *
              0.75
          )
        : 0;
      const totalParryBlockPct =
        astralBonuses.parryBlockAdd +
        Math.round(affixBonuses.dodgeParryPct * 0.5) +
        ironcladConvertedParryPct +
        (vanguardRetaliationTurnsRef.current > 0 ? 20 : 0);
      if (finalDmg > 0 && totalParryBlockPct > 0 && Math.random() * 100 < Math.min(75, totalParryBlockPct)) {
        const parryMit = vanguardRetaliationTurnsRef.current > 0 ? 0.35 : 0.45;
        finalDmg = Math.max(1, Math.round(finalDmg * parryMit));
        interceptNote += ' · PARRY BLOCK';
        soundFx.playRiposte();
        spawnPopup('hero', 'PARRY BLOCK!', '#38BDF8');
        appendLog({
          kind: 'hero',
          action: astralBonuses.hasIroncladBastion ? 'Ironclad Bastion Parry' : 'Vanguard Parry',
          detail: `${hero.name} parries incoming force (${Math.min(75, totalParryBlockPct)}% chance), cutting hit damage to ${finalDmg}!`,
        });
      }
      if (vanguardRetaliationTurnsRef.current > 0 && nextEnemyHp > 0) {
        const vanCounterStat = Math.max(effectiveHeroStats.atk, effectiveHeroStats.mag);
        const vanCounterDef = enemyDefShred ? turnEnemyStats.def * 0.2 : turnEnemyStats.def * 0.35;
        const vanguardCounterDmg = Math.max(
          levelGapMods.minChipFloor,
          Math.round((vanCounterStat * 0.85 - vanCounterDef) * levelGapMods.heroOutgoingMult)
        );
        const vanRes = applyIncomingDamageToEnemy(vanguardCounterDmg, nextEnemyHp);
        nextEnemyHp = vanRes.nextEnemyHp;
        setEnemyHp(nextEnemyHp);
        setDamageDealt((d) => d + vanguardCounterDmg);
        triggerEnemyAnim('physical-hit', '#F59E0B', 360);
        spawnPopup('enemy', `VANGUARD COUNTER -${vanguardCounterDmg}`, '#F59E0B');
        appendLog({
          kind: 'synergy',
          action: 'Vanguard Retaliation',
          damage: vanguardCounterDmg,
          damageType: 'physical',
          detail: `Vanguard Retaliation counter-strikes ${enemyTemplate.name} for ${vanguardCounterDmg} damage!`,
        });
      }
      if (soulTetherTurnsRef.current > 0 && finalDmg >= 4 && (runningSummons.length > 0 || equippedPet)) {
        const tetheredAmt = Math.max(1, Math.round(finalDmg * 0.35));
        finalDmg = Math.max(1, finalDmg - tetheredAmt);
        if (runningSummons.length > 0) {
          const tIdx = 0;
          const targetSummon = runningSummons[tIdx];
          const remainHp = targetSummon.hp - tetheredAmt;
          if (remainHp <= 0) {
            if (targetSummon.specId === 'ancestral_spirit_stag') {
              const enduredHp = Math.max(12, Math.round(targetSummon.maxHp * 0.35));
              runningSummons = runningSummons.map((c, idx) =>
                idx === tIdx ? { ...c, hp: enduredHp } : c
              );
            } else {
              runningSummons = runningSummons.filter((_, idx) => idx !== tIdx);
            }
          } else {
            runningSummons = runningSummons.map((c, idx) =>
              idx === tIdx ? { ...c, hp: remainHp } : c
            );
          }
          setActiveSummons(runningSummons);
          interceptNote += ` · Soul-Tether -${tetheredAmt} to ${targetSummon.name}`;
          spawnPopup('hero', `SOUL-TETHER REDIRECT -${tetheredAmt}`, '#2DD4BF');
        } else if (equippedPet) {
          interceptNote += ` · Soul-Tether -${tetheredAmt} to ${equippedPetName}`;
          spawnPopup('hero', `PET TETHER ABSORB -${tetheredAmt}`, '#2DD4BF');
        }
      }

      // Active Companion Guard Interception (Guardians & companions absorb a portion of incoming hits!)
      if (runningSummons.length > 0) {
        const totalShare = Math.min(
          0.45,
          runningSummons.reduce((acc, c) => acc + c.guardSharePct, 0)
        );
        if (totalShare > 0 && finalDmg >= 6) {
          // Pick highest-guardShare companion first
          let bestIdx = 0;
          for (let i = 1; i < runningSummons.length; i++) {
            if (runningSummons[i].guardSharePct > runningSummons[bestIdx].guardSharePct) {
              bestIdx = i;
            }
          }
          const protector = runningSummons[bestIdx];
          const rawAbsorbed = Math.min(protector.hp, Math.max(2, Math.round(finalDmg * totalShare)));
          finalDmg = Math.max(2, finalDmg - rawAbsorbed);
          const protectorSelfMit =
            ascensionId === 'shadowmancer_necro_sovereign' && protector.specId === 'abyssal_abomination'
              ? Math.max(1, Math.round(rawAbsorbed * (1 - Math.min(0.65, turnHeroStats.def / Math.max(100, turnHeroStats.def + 180)))))
              : rawAbsorbed;
          const nextCompHp = protector.hp - protectorSelfMit;
          soundFx.playObelisk();
          if (nextCompHp <= 0) {
            if (protector.specId === 'ancestral_spirit_stag') {
              const enduredHp = Math.max(12, Math.round(protector.maxHp * 0.35));
              runningSummons = runningSummons.map((c, idx) =>
                idx === bestIdx ? { ...c, hp: enduredHp } : c
              );
              interceptNote = ` · ${protector.name} intercepted ${rawAbsorbed} & endures`;
              triggerSummonIntercept(protector.uid, 'block', '#10B981', 'ENDURES!');
            } else {
              runningSummons = runningSummons.filter((_, idx) => idx !== bestIdx);
              interceptNote = ` · ${protector.name} absorbed ${rawAbsorbed} & fell!`;
              spawnPopup('hero', `${protector.name} -${protectorSelfMit}`, enemyFxColor);
              if (
                hasUltraShadowmancerNecro &&
                protector.specId === 'abyssal_abomination' &&
                nextEnemyHp > 0
              ) {
                const abomBlast = Math.max(
                  14,
                  Math.round(protector.maxHp * 0.6 * levelGapMods.heroOutgoingMult)
                );
                const abomBlastRes = applyIncomingDamageToEnemy(abomBlast, nextEnemyHp, true);
                nextEnemyHp = abomBlastRes.nextEnemyHp;
                setEnemyHp(nextEnemyHp);
                setDamageDealt((d) => d + abomBlast);
                runningEnemyStatuses = applyEnemyStatus(runningEnemyStatuses, 'cursed');
                setEnemyStatusList(runningEnemyStatuses);
                const wraithHp = Math.max(45, Math.round(hero.maxHp * 0.38));
                while (runningSummons.length < Math.max(1, maxSummons)) {
                  const idxNum = runningSummons.length + 1;
                  runningSummons.push({
                    uid: `ossuary-wraith-${Date.now()}-${idxNum}-${Math.random().toString(36).slice(2, 5)}`,
                    specId: 'ossuary_wraith',
                    name: `Ossuary Wraith ${idxNum}`,
                    sprite: 'shadowmancer_t3_wraithblade',
                    element: 'curse',
                    role: 'striker',
                    hp: wraithHp,
                    maxHp: wraithHp,
                    powerMultiplier: 1.25,
                    guardSharePct: 0.12,
                    statusOnHit: { id: 'cursed', chance: 0.85 },
                    auraStat: { stat: 'mag', pct: 8 },
                    summonCritBonusPct: 10,
                  });
                }
                spawnCombatFx('enemy', 'magic', '#A855F7', 'curse', {
                  text: `OSSUARY CURSE BURST -${abomBlast}`,
                  color: '#E9D5FF',
                  popupKind: 'synergy',
                });
                spawnPopup('hero', 'WRAITH SWARM RISES!', '#C084FC');
                appendLog({
                  kind: 'synergy',
                  action: 'Ossuary Abomination Detonation',
                  damage: abomBlast,
                  damageType: 'curse',
                  detail: `${protector.name} shatters in a Curse explosion (-${abomBlast} True DMG + Cursed) and raises Wraiths!`,
                });
              }
            }
          } else {
            runningSummons = runningSummons.map((c, idx) =>
              idx === bestIdx ? { ...c, hp: nextCompHp } : c
            );
            interceptNote = ` · ${protector.name} intercepted ${rawAbsorbed}`;
            triggerSummonIntercept(protector.uid, 'absorb', enemyFxColor, `-${protectorSelfMit}`);
          }
          setActiveSummons(runningSummons);
        }
      }

      // Nightblade Shadow Decoy hit sacrifice (-22% normal / -10% Tank-Buster + Bleed & Venom detonation)
      if (ascensionId === 'rogue_nightblade' && shadowDecoysRef.current > 0 && finalDmg > 0) {
        syncShadowDecoys(shadowDecoysRef.current - 1);
        const decoyMult = isTelegraphedHeavyTurn ? 0.9 : 0.78;
        finalDmg = Math.max(1, Math.round(finalDmg * decoyMult));
        runningEnemyStatuses = applyEnemyStatus(runningEnemyStatuses, 'bleeding');
        runningEnemyStatuses = applyEnemyStatus(runningEnemyStatuses, 'venom');
        setEnemyStatusList(runningEnemyStatuses);
        if (hasUltraRogueNightblade && nextEnemyHp > 0) {
          const mirageVenom = computeStatusDotDamage(
            'venom',
            hero.level,
            enemyTemplate.hp,
            runningEnemyStatuses.length
          );
          const mirageBleed = computeStatusDotDamage(
            'bleeding',
            hero.level,
            enemyTemplate.hp,
            runningEnemyStatuses.length
          );
          const mirageTrueDetonation = Math.max(
            8,
            Math.round((mirageVenom + mirageBleed) * 1.5 * levelGapMods.heroOutgoingMult)
          );
          const mirRes = applyIncomingDamageToEnemy(mirageTrueDetonation, nextEnemyHp, true);
          nextEnemyHp = mirRes.nextEnemyHp;
          setEnemyHp(nextEnemyHp);
          setDamageDealt((d) => d + mirageTrueDetonation);
          spawnPopup('enemy', `1.5× MIRAGE DETONATE -${mirageTrueDetonation} TRUE`, '#A78BFA');
          appendLog({
            kind: 'synergy',
            action: 'Thousand-Mirage Decoy Detonation',
            damage: mirageTrueDetonation,
            damageType: 'wind',
            detail: `Sacrificed Shadow Decoy triggers 1.5× Venom + Bleed True Damage (-${mirageTrueDetonation})!`,
          });
        }
        const decoyPctLabel = isTelegraphedHeavyTurn ? '-10%' : '-22%';
        spawnPopup('hero', `DECOY SHATTERED ${decoyPctLabel}`, '#8B5CF6');
        spawnPopup('enemy', 'BLEED + VENOM!', '#84CC16', { kind: 'status' });
        appendLog({
          kind: 'synergy',
          action: 'Nightblade Decoy Detonation',
          detail: `A Shadow Decoy absorbs ${isTelegraphedHeavyTurn ? '10%' : '22%'} impact and explodes with Bleed & Venom against ${enemyTemplate.name}!`,
        });
      }

      // 100% Enrage Finite Raid One-Shot OR Immortal Turn-Limit Lethal Enrage Wipe
      const isFiniteRaidFullEnrage =
        isRaidEncounter &&
        !isInfiniteHpBoss &&
        computeRaidEnragePct(raidStateRef.current?.enrageStacks ?? 0) >= 100;

      // Party Ward Shield absorption before Hero HP takes damage (with Rune/Set Ward Retention, Hellfire Pierce & Mythic Ward Pierce)
      const wardBeforeHit = runningWardForTurn;
      let wardAbsorbed = 0;
      let bypassWardHpDmg = 0;
      let updatedHeroHp = runningHeroHpForTurn;

      if (isFiniteRaidFullEnrage || isImmortalEnrageWipeTurn) {
        bypassWardHpDmg = runningWardForTurn;
        runningWardForTurn = 0;
        heroWardRef.current = 0;
        setHeroWard(0);
        finalDmg = Math.max(finalDmg, runningHeroHpForTurn + bypassWardHpDmg);
        updatedHeroHp = 0;
        interceptNote += isImmortalEnrageWipeTurn
          ? ' · IMMORTAL ENRAGE WIPE'
          : ' · 100% ENRAGE ONE-SHOT';
        spawnPopup(
          'hero',
          isImmortalEnrageWipeTurn ? 'LETHAL ENRAGE WIPE!' : '100% ENRAGE · ONE-SHOT!',
          '#EF4444'
        );
      } else if (isBossUltimateStrikeTurn && activeUltMaxHpPct > 0) {
        // Unified Stepped % Max HP Boss / Raid / Realm God Ultimate (50%..1000% Max HP)
        // Rewards active Guard, Ward Spells, defensive stances, Boss Debuffs (Curse / ATK-MAG down / Slow), and full active Ward Barrier.
        // Leaving a high roll (500%–1000% Max HP) unmitigated punches straight through with lethal force!
        const ultSev = getBossUltimateSeverityMeta(activeUltMaxHpPct);
        const rawUltMaxHpDmg = Math.max(
          1,
          Math.round(effectiveHeroMaxHp * (activeUltMaxHpPct / 100))
        );
        let ultMult = 1.0;
        const ultCounters: string[] = [];

        // 1) Boss Debuffs blunt Ultimate force
        let bossDebuffBluntFrac = 0;
        if (runningEnemyStatuses.some((s) => s.id === 'cursed')) {
          bossDebuffBluntFrac += 0.22;
          ultCounters.push('Boss Cursed -22%');
        }
        const enemyAtkMagDownPct = currentEnemyStatMods
          .filter((m) => (m.stat === 'atk' || m.stat === 'mag') && m.direction === 'down')
          .reduce((acc, m) => Math.max(acc, m.pct), 0);
        if (enemyAtkMagDownPct > 0) {
          const statBlunt = Math.min(0.24, (enemyAtkMagDownPct / 100) * 0.6);
          bossDebuffBluntFrac += statBlunt;
          ultCounters.push(`Boss Weakened -${Math.round(statBlunt * 100)}%`);
        }
        if (runningEnemyStatuses.some((s) => s.id === 'slowed')) {
          bossDebuffBluntFrac += 0.08;
          ultCounters.push('Boss Slowed -8%');
        }
        if (bossDebuffBluntFrac > 0) {
          ultMult *= 1 - Math.min(0.45, bossDebuffBluntFrac);
        }

        // 2) Active Guard, Ward Spells, Blade Shield & Defensive Stances
        if (effectiveGuardForHit > 0) {
          const guardUltMit = Math.min(0.62, 0.48 * lineageProf.wardPotencyMultiplier);
          ultMult *= 1 - guardUltMit;
          ultCounters.push(`Guard -${Math.round(guardUltMit * 100)}%`);
        }
        if (effectiveEnemyWardSpellAbsorbPct > 0) {
          const wardSpellUltMit = Math.min(82, effectiveEnemyWardSpellAbsorbPct) / 100;
          ultMult *= 1 - wardSpellUltMit;
          ultCounters.push(`Ward Spell -${Math.round(wardSpellUltMit * 100)}%`);
        }
        if (bladeShieldConsumedThisTurn) {
          ultMult *= 0.55;
          ultCounters.push('Blade Shield -45%');
        }
        const sdActiveMitPct =
          hero.archetype === 'sword_dancer' && sdDamageMitigationPctRef.current > 0
            ? Math.min(45, sdDamageMitigationPctRef.current)
            : 0;
        if (sdActiveMitPct > 0) {
          ultMult *= 1 - sdActiveMitPct / 100;
          ultCounters.push(`Parry Stance -${Math.round(sdActiveMitPct)}%`);
        }

        // 3) Passive DR applies at 50% efficiency against Boss Ultimates (cannot passively face-tank high rolls)
        const ultPassiveDr = Math.min(0.325, appliedPassiveDr * 0.5);
        if (ultPassiveDr > 0) {
          ultMult *= 1 - ultPassiveDr;
        }

        const hasActiveUltMitigation = ultCounters.length > 0;
        const mitigatedUltDmg = Math.max(1, Math.round(rawUltMaxHpDmg * ultMult));

        if (runningWardForTurn > 0) {
          if (hasActiveUltMitigation) {
            // Active counterplay stabilizes Ward Barrier to absorb up to 100% of remaining Ultimate impact!
            wardAbsorbed = Math.min(runningWardForTurn, mitigatedUltDmg);
            runningWardForTurn = Math.max(0, runningWardForTurn - wardAbsorbed);
            heroWardRef.current = runningWardForTurn;
            setHeroWard(runningWardForTurn);
            finalDmg = Math.max(0, mitigatedUltDmg - wardAbsorbed);
            bypassWardHpDmg = 0;
          } else {
            // Unmitigated Ultimate shreds Ward at 2.25× while slamming >=70% directly into HP!
            const maxWardBlock = Math.min(
              Math.floor(runningWardForTurn / 2.25),
              Math.round(mitigatedUltDmg * 0.3)
            );
            wardAbsorbed = Math.max(0, maxWardBlock);
            const shreddedWard = Math.min(runningWardForTurn, Math.ceil(wardAbsorbed * 2.25));
            runningWardForTurn = Math.max(0, runningWardForTurn - shreddedWard);
            heroWardRef.current = runningWardForTurn;
            setHeroWard(runningWardForTurn);
            finalDmg = Math.max(1, mitigatedUltDmg - wardAbsorbed);
            bypassWardHpDmg = finalDmg;
          }
        } else {
          finalDmg = mitigatedUltDmg;
          bypassWardHpDmg = hasActiveUltMitigation ? 0 : finalDmg;
        }

        updatedHeroHp = Math.max(0, runningHeroHpForTurn - finalDmg);
        const totalReducedPct = Math.max(
          0,
          Math.min(99, Math.round((1 - mitigatedUltDmg / Math.max(1, rawUltMaxHpDmg)) * 100))
        );
        const triggerSuffix =
          isDamagePushUltimateTurn && damagePushUltTriggerDesc
            ? ` via ${damagePushUltTriggerDesc}`
            : '';
        interceptNote += hasActiveUltMitigation
          ? ` · ULTIMATE ${activeUltMaxHpPct}% MAX HP (${ultSev.severityLabel}${triggerSuffix}) · Mitigated -${totalReducedPct}% [${ultCounters.join(', ')}]`
          : ` · UNMITIGATED ULTIMATE ${activeUltMaxHpPct}% MAX HP (${ultSev.severityLabel}${triggerSuffix})!`;
        triggerCritScreenShake(
          Math.max(finalDmg, Math.round(effectiveHeroMaxHp * (activeUltMaxHpPct / 100) * 0.35)),
          true,
          ultSev.accentHex,
          activeUltMaxHpPct >= 300 || !hasActiveUltMitigation
        );
        spawnPopup(
          'hero',
          hasActiveUltMitigation
            ? `ULT ${activeUltMaxHpPct}% BLUNTED · -${finalDmg}`
            : `ULTIMATE ${activeUltMaxHpPct}% MAX HP · -${finalDmg}!`,
          hasActiveUltMitigation ? '#38BDF8' : ultSev.accentHex
        );
      } else {
        const infernalPierceHpDmg =
          isInfiniteHpBoss && infernalEnrageStacks >= 4 && finalDmg > 0
            ? Math.max(1, Math.round(finalDmg * Math.min(0.45, (infernalEnrageStacks - 3) * 0.016)))
            : 0;
        const mythicDirectHpPierceDmg =
          isMythicRaid && runningWardForTurn > 0 && finalDmg > 0
            ? Math.max(1, Math.round(finalDmg * 0.25))
            : 0;
        bypassWardHpDmg = Math.max(infernalPierceHpDmg, mythicDirectHpPierceDmg);
        const wardTargetDmg = Math.max(0, finalDmg - bypassWardHpDmg);
        if (runningWardForTurn > 0 && wardTargetDmg > 0) {
          const activeWardShredMult = isTelegraphedHeavyTurn
            ? Math.max(2.25, raidRotationSkill?.wardShredMult ?? immortalSkillSpec?.wardShredMult ?? 2.25)
            : Math.max(1, raidRotationSkill?.wardShredMult ?? immortalSkillSpec?.wardShredMult ?? 1);
          const wardRetainFrac =
            activeWardShredMult > 1
              ? 0
              : Math.min(0.45, (runeBonuses.wardRetentionPct + setBonuses.wardRetentionPct) / 100);
          const effectiveWardCapacity =
            activeWardShredMult > 1
              ? Math.max(1, Math.floor(runningWardForTurn / activeWardShredMult))
              : runningWardForTurn;
          const maxBlockByWard = Math.min(wardTargetDmg, effectiveWardCapacity);
          wardAbsorbed = maxBlockByWard;
          const wardOverflow = Math.max(0, wardTargetDmg - wardAbsorbed);
          finalDmg = wardOverflow + bypassWardHpDmg;
          const rawWardLoss =
            activeWardShredMult > 1
              ? Math.min(runningWardForTurn, Math.ceil(wardAbsorbed * activeWardShredMult))
              : wardRetainFrac > 0
                ? Math.max(1, Math.round(wardAbsorbed * (1 - wardRetainFrac)))
                : wardAbsorbed;
          runningWardForTurn = Math.max(0, runningWardForTurn - rawWardLoss);
          heroWardRef.current = runningWardForTurn;
          setHeroWard(runningWardForTurn);
          if (wardAbsorbed > 0) {
            combatAudio.playParryBlock('ward', 0.88);
          }
          if (activeWardShredMult > 1 && rawWardLoss > 0) {
            interceptNote += ` · ${activeWardShredMult.toFixed(2)}× WARD SHRED (-${rawWardLoss.toLocaleString()}W)`;
          }
        }

        // Eclipse Ward Shatter Explosion (1.2x INT astral burst when Ward breaks)
        if (
          eclipseWardExplosionAmtRef.current > 0 &&
          wardBeforeHit > 0 &&
          runningWardForTurn === 0 &&
          nextEnemyHp > 0
        ) {
          const expDmg = Math.max(6, Math.round(eclipseWardExplosionAmtRef.current * levelGapMods.heroOutgoingMult));
          eclipseWardExplosionAmtRef.current = 0;
          setEclipseWardExplosionAmt(0);
          const expRes = applyIncomingDamageToEnemy(expDmg, nextEnemyHp);
          nextEnemyHp = expRes.nextEnemyHp;
          setEnemyHp(nextEnemyHp);
          setDamageDealt((d) => d + expDmg);
          soundFx.playSpiritBladeSlash();
          combatAudio.playProfile('astral', { isCrit: true });
          triggerEnemyAnim('magic-hit', '#7DD3FC', 420);
          spawnCombatFx('enemy', 'magic', '#7DD3FC', 'astral', {
            text: `ECLIPSE SHATTER -${expDmg}`,
            color: '#FDE047',
            popupKind: 'crit',
          });
          appendLog({
            kind: 'hero',
            action: 'Eclipse Ward Shatter',
            damage: expDmg,
            damageType: 'astral',
            detail: `Shattered Eclipse Ward detonates for ${expDmg} astral damage!`,
          });
        }

        updatedHeroHp = Math.max(0, runningHeroHpForTurn - finalDmg);
      }

      const enemyImpactDelay =
        isMagicEnemyAttack ||
        enemySkillVfx.variant === 'arrow_volley' ||
        enemySkillVfx.variant === 'sky_bombard'
          ? 210
          : 110;
      const ultImpactWasMitigated =
        isBossUltimateStrikeTurn &&
        (effectiveGuardForHit > 0 ||
          effectiveEnemyWardSpellAbsorbPct > 0 ||
          bladeShieldConsumedThisTurn ||
          (hero.archetype === 'sword_dancer' && sdDamageMitigationPctRef.current > 0) ||
          runningEnemyStatuses.some((s) => s.id === 'cursed' || s.id === 'slowed'));
      scheduleTurnStep(() => {
        soundFx.playHit();
        if (isBossUltimateStrikeTurn && activeUltMaxHpPct > 0) {
          combatAudio.playUltimateImpact(activeUltMaxHpPct, incomingEl, ultImpactWasMitigated);
        } else {
          combatAudio.playSkillCue({
            element: incomingEl,
            skillName: activeSigSkill.name,
            isCrit: isEnemyBossCrit,
            isBoss: Boolean(enemyTemplate.isBoss || isRaidEncounter || immortalDef),
            statusApplied: isSpecial ? activeSigSkill.appliesStatus : undefined,
          });
        }
        triggerHeroAnim(
          isMagicEnemyAttack ? 'magic-hit' : 'physical-hit',
          isMagicEnemyAttack ? enemyFxColor : undefined,
          460
        );
      }, enemyImpactDelay);
      spawnCombatFx(
        'hero',
        isMagicEnemyAttack ? 'magic' : 'physical',
        enemyFxColor,
        incomingEl,
        undefined,
        enemyImpactDelay,
        enemyVfxMeta
      );

      setHeroHp(updatedHeroHp);
      const totalIncomingImpact = finalDmg + wardAbsorbed;
      if (hero.archetype === 'warrior' && totalIncomingImpact > 0) {
        setHeroResource((r) =>
          Math.min(maxHeroResource, r + Math.max(8, Math.round(totalIncomingImpact * 0.75)))
        );
      } else if (hero.archetype === 'warden') {
        setHeroResource((r) => Math.min(maxHeroResource, r + Math.max(6, Math.round(finalDmg * 0.45))));
      }
      spawnPopup(
        'hero',
        effectiveEnemyWardSpellAbsorbPct >= 100 && finalDmg === 0
          ? 'WARD ABSORBED 100%!'
          : wardAbsorbed > 0 && finalDmg === 0
            ? `WARD ABSORBED ${wardAbsorbed}`
            : `${isEnemyBossCrit ? 'BOSS CRIT ' : ''}-${finalDmg}`,
        (effectiveEnemyWardSpellAbsorbPct >= 100 || wardAbsorbed > 0) && finalDmg === 0
          ? '#4BA3C7'
          : isEnemyBossCrit
            ? '#FDE047'
            : isMagicEnemyAttack
              ? enemyFxColor
              : '#EF4444'
      );
      appendLog({
        kind: 'enemy',
        action: isSpecial ? activeSigSkill.name : `${enemyTemplate.name} Strike`,
        damage: finalDmg,
        damageType: incomingEl,
        isCrit: isEnemyBossCrit || isBossUltimateStrikeTurn,
        isIntercept: Boolean(interceptNote),
        detail: `${enemyTemplate.name} uses ${isSpecial ? activeSigSkill.name : 'Basic Strike'}${isEnemyBossCrit ? ' (BOSS CRIT!)' : ''} for ${finalDmg} dmg${crimsonConvertedAttackBleed > 0 ? ` (${crimsonLordWardMitigationPct}% Blood-Ward MIT → ${crimsonConvertedAttackBleed.toLocaleString()} Bleed)` : ''}${effectiveEnemyWardSpellAbsorbPct > 0 ? ` (${effectiveEnemyWardSpellAbsorbPct}% Ward Spell absorb)` : ''}${wardAbsorbed > 0 ? ` (${wardAbsorbed} blocked by Ward)` : ''}${bypassWardHpDmg > 0 && wardAbsorbed > 0 ? ` (${bypassWardHpDmg} ${isBossUltimateStrikeTurn ? 'Ultimate' : isInfiniteHpBoss ? 'Hellfire' : 'Mythic'} pierced Ward!)` : ''}${effectiveGuardForHit > 0 ? ' (Guarded)' : ''}${guardDisruptedByPull ? ' (Tidal Pull disrupted positioning!)' : ''}${interceptNote}${heroStatusElMod.notes.length ? ` (${heroStatusElMod.notes.join(', ')})` : ''}.`,
      });

      // Boss Armor Fracture Stacking on Landed Boss Strikes (-12% DEF & -5% Passive DR cap per stack, max 5)
      const incomingFractureStacks =
        activeBossCounterSpec?.appliesArmorFracture ?? 0;
      if (
        incomingFractureStacks > 0 &&
        updatedHeroHp > 0 &&
        statusImmuneTurnsRef.current <= 0 &&
        (finalDmg > 0 || wardAbsorbed > 0)
      ) {
        const appliedStacks =
          isTelegraphedHeavyTurn && heroHasActiveTelegraphCounter
            ? Math.max(1, incomingFractureStacks - 1)
            : incomingFractureStacks;
        const nextFracture = Math.min(
          BOSS_ARMOR_FRACTURE_MAX_STACKS,
          heroArmorFractureStacksRef.current + appliedStacks
        );
        if (nextFracture > heroArmorFractureStacksRef.current) {
          syncHeroArmorFracture(nextFracture);
          spawnPopup(
            'hero',
            `ARMOR FRACTURE ×${nextFracture} (-${nextFracture * BOSS_ARMOR_FRACTURE_DEF_LOSS_PCT}% DEF)`,
            '#F97316'
          );
        }
      }

      if (
        isCrimsonLord &&
        crimsonConvertedAttackBleed > 0 &&
        !isFiniteRaidFullEnrage &&
        !isImmortalEnrageWipeTurn &&
        lastCrimsonDetonationTurnRef.current !== turnNumberRef.current
      ) {
        const atkBleedRes = absorbBleedIntoCrimsonBloodWard({
          bleedDamage: crimsonConvertedAttackBleed,
          source: 'converted_attack',
          sourceLabel: 'Attack-to-Bleed Conversion',
          currentWard: runningWardForTurn,
          currentEnemyHp: nextEnemyHp,
          currentEnemyStatuses: runningEnemyStatuses,
          currentHeroStatuses: runningHeroStatusList,
        });
        runningWardForTurn = atkBleedRes.nextWard;
        nextEnemyHp = atkBleedRes.nextEnemyHp;
        runningEnemyStatuses = atkBleedRes.nextEnemyStatuses;
        runningHeroStatusList = atkBleedRes.nextHeroStatuses;
      }

      // Active Raid Minion Strike when spawned alongside the Raid Boss
      if (
        isRaidEncounter &&
        raidDef &&
        raidStateRef.current &&
        raidStateRef.current.activeMinionHp > 0 &&
        updatedHeroHp > 0 &&
        nextEnemyHp > 0
      ) {
        const minionOffense = Math.max(turnEnemyStats.atk, turnEnemyStats.mag);
        const minionDefEff = hero.archetype === 'blood_mage' ? 0.68 : 0.36;
        let minionHit = Math.max(
          4,
          Math.round(
            minionOffense * (isMythicRaid ? 0.36 : 0.2) * levelGapMods.enemyIncomingMult -
              turnHeroStats.def * minionDefEff
          )
        );
        if (effectiveGuardForHit > 0) {
          minionHit = Math.max(2, Math.round(minionHit * (1 - wardReductionFraction)));
        }
        let minionConvertedBleed = 0;
        if (isCrimsonLord && runningWardForTurn > 0 && minionHit > 0) {
          minionConvertedBleed = Math.max(1, Math.round(minionHit * (crimsonLordWardMitigationPct / 100)));
          minionHit = Math.max(1, minionHit - minionConvertedBleed);
        }
        let minionHpDmg = minionHit;
        let minionWardAbs = 0;
        if (runningWardForTurn > 0 && minionHpDmg > 0) {
          minionWardAbs = Math.min(runningWardForTurn, minionHpDmg);
          minionHpDmg = Math.max(0, minionHpDmg - minionWardAbs);
          runningWardForTurn = Math.max(0, runningWardForTurn - minionWardAbs);
          heroWardRef.current = runningWardForTurn;
          setHeroWard(runningWardForTurn);
        }
        updatedHeroHp = Math.max(0, updatedHeroHp - minionHpDmg);
        setHeroHp(updatedHeroHp);
        spawnPopup(
          'hero',
          minionHpDmg === 0 && minionWardAbs > 0
            ? `${raidDef.minion.name.toUpperCase()} · WARD`
            : `${raidDef.minion.name.toUpperCase()} -${minionHpDmg}`,
          '#FB923C'
        );
        appendLog({
          kind: 'enemy',
          action: `${raidDef.minion.name} Strike`,
          damage: minionHpDmg,
          damageType: raidDef.minion.element,
          detail: `Raid Minion ${raidDef.minion.name} lunges for ${minionHpDmg} dmg${minionConvertedBleed > 0 ? ` (${crimsonLordWardMitigationPct}% MIT → ${minionConvertedBleed} Bleed)` : ''}${minionWardAbs > 0 ? ` (${minionWardAbs} blocked by Ward)` : ''}!`,
        });
        if (
          isCrimsonLord &&
          minionConvertedBleed > 0 &&
          lastCrimsonDetonationTurnRef.current !== turnNumberRef.current
        ) {
          const minBleedRes = absorbBleedIntoCrimsonBloodWard({
            bleedDamage: minionConvertedBleed,
            source: 'converted_attack',
            sourceLabel: `${raidDef.minion.name} Attack-to-Bleed`,
            currentWard: runningWardForTurn,
            currentEnemyHp: nextEnemyHp,
            currentEnemyStatuses: runningEnemyStatuses,
            currentHeroStatuses: runningHeroStatusList,
          });
          runningWardForTurn = minBleedRes.nextWard;
          nextEnemyHp = minBleedRes.nextEnemyHp;
          runningEnemyStatuses = minBleedRes.nextEnemyStatuses;
          runningHeroStatusList = minBleedRes.nextHeroStatuses;
        }
      }

      let tickedHeroHp = updatedHeroHp;
      let nextHeroStatusList = [...runningHeroStatusList];
      if (tickedHeroHp > 0 && nextEnemyHp > 0) {
        const heroTickResult = applyHeroStatusTick(
          tickedHeroHp,
          runningHeroStatusList,
          effectiveGuardForHit,
          undefined,
          {
            enemyHp: nextEnemyHp,
            enemyStatuses: runningEnemyStatuses,
            currentWard: runningWardForTurn,
          }
        );
        tickedHeroHp = heroTickResult.nextHp;
        nextHeroStatusList = heroTickResult.nextStatuses;
        runningHeroStatusList = heroTickResult.nextStatuses;
        nextEnemyHp = heroTickResult.nextEnemyHp;
        runningEnemyStatuses = heroTickResult.nextEnemyStatuses;
        runningWardForTurn = heroTickResult.nextWard;
      }

      // Apply enemy signature status if special (Guard Thorns sub-class blocks Stun while Guarding)
      const rawStatusApplyChance =
        isInfiniteHpBoss && infernalEnrageStacks >= 8
          ? Math.min(0.95, 0.72 + infernalEnrageStacks * 0.01)
          : hippocampusRotationSkill?.id === 'poseidons_surge'
            ? 0.9
            : hippocampusRotationSkill?.id === 'riptide_stampede'
              ? 0.75
              : 0.65;
      const statusApplyRollChance =
        rawStatusApplyChance *
        Math.max(0.25, 1 - (affixBonuses.statusResistPct + astralBonuses.statusResistAdd) / 100);
      if (tickedHeroHp > 0 && isSpecial && activeSigSkill.appliesStatus && Math.random() < statusApplyRollChance) {
        const st = activeSigSkill.appliesStatus;
        if (statusImmuneTurnsRef.current > 0) {
          spawnPopup('hero', 'STATUS IMMUNE!', '#F43F5E');
        } else if (st === 'stunned' && (ascensionId === 'warrior_dreadnought' || (effectiveGuardForHit > 0 && hasGuardThorns))) {
          spawnPopup('hero', 'STUN IMMUNE!', '#F59E0B');
        } else {
          nextHeroStatusList = upsertActiveStatus(nextHeroStatusList, st, enemyTemplate.level);
          const stColor = STATUS_EFFECT_CATALOG[st].colorHex;
          window.setTimeout(() => {
            spawnCombatFx('hero', 'status', stColor);
          }, 200);
          appendLog({
            kind: 'status',
            action: 'Affliction',
            detail: `${hero.name} is afflicted with ${STATUS_EFFECT_CATALOG[st].label.toUpperCase()}!`,
          });
        }
      }
      // Immortal Extra Status & Resource Drain Effects
      if (tickedHeroHp > 0 && immortalSkillSpec) {
        if (immortalSkillSpec.extraStatus && statusImmuneTurnsRef.current <= 0 && Math.random() < 0.72) {
          nextHeroStatusList = upsertActiveStatus(nextHeroStatusList, immortalSkillSpec.extraStatus, enemyTemplate.level);
        }
        if (immortalSkillSpec.drainsResourcePct) {
          const drain = Math.max(4, Math.round(maxHeroResource * immortalSkillSpec.drainsResourcePct));
          setHeroResource((r) => Math.max(0, r - drain));
          spawnPopup('hero', `-${drain} ${getActiveResourceUnitLabel(hero.archetype)}`, '#C084FC');
        }
      }
      if (crimsonSelfStunRef.current && !nextHeroStatusList.some((s) => s.id === 'stunned')) {
        nextHeroStatusList = upsertActiveStatus(nextHeroStatusList, 'stunned', hero.level, 1);
      }
      heroStatusListRef.current = nextHeroStatusList;
      setHeroStatusList(nextHeroStatusList);
      updatedHeroHp = tickedHeroHp;

      // Hades Boss Mechanics: Soul-Drain lifesteal & Phase 3 Armor Break
      if (enemyTemplate.id === 'hades_underworld_boss' && totalIncomingImpact > 0 && nextEnemyHp > 0) {
        const hadesDrain = Math.max(18, Math.round(totalIncomingImpact * 0.25));
        nextEnemyHp = Math.min(enemyTemplate.hp, nextEnemyHp + hadesDrain);
        setEnemyHp(nextEnemyHp);
        spawnPopup('enemy', `+${hadesDrain} SOUL DRAIN`, '#C084FC');
        if (tickedHeroHp > 0 && statusImmuneTurnsRef.current <= 0 && activeBossPhase?.phase === 3 && Math.random() < 0.45) {
          nextHeroStatusList = upsertActiveStatus(nextHeroStatusList, 'armor_break', enemyTemplate.level);
          setHeroStatusList(nextHeroStatusList);
          spawnPopup('hero', 'BIDENT ARMOR BREAK!', '#F59E0B');
        }
      }

      if (tickedHeroHp > 0 && raidRotationSkill) {
        if (raidRotationSkill.drainsResourcePct) {
          if (hero.archetype === 'blood_mage') {
            const hpSiphon = Math.max(4, Math.round(tickedHeroHp * (raidRotationSkill.drainsResourcePct * 0.45)));
            updatedHeroHp = Math.max(1, tickedHeroHp - hpSiphon);
            setHeroHp(updatedHeroHp);
            spawnPopup('hero', `-${hpSiphon} SIPHON`, '#C084FC');
          } else {
            const resDrain = Math.max(4, Math.round(maxHeroResource * raidRotationSkill.drainsResourcePct));
            setHeroResource((r) => Math.max(0, r - resDrain));
            spawnPopup('hero', `-${resDrain} ${getActiveResourceUnitLabel(hero.archetype)}`, '#C084FC');
          }
        }
        if (raidRotationSkill.debuffStat && raidRotationSkill.debuffPct) {
          currentHeroStatMods = upsertStatModifier(currentHeroStatMods, {
            id: `${raidRotationSkill.id}_debuff`,
            target: 'self',
            stat: raidRotationSkill.debuffStat,
            direction: 'down',
            durationType: 'temp',
            pct: raidRotationSkill.debuffPct,
            turns: 2,
          });
          appendLog({
            kind: 'status',
            action: `${raidRotationSkill.name} Hex`,
            detail: `${enemyTemplate.name} inflicts -${raidRotationSkill.debuffPct}% ${raidRotationSkill.debuffStat.toUpperCase()} (2T)!`,
          });
        }
      }

      // Equipped Sub-Class Guard Thorns / Bastion / Judicator / Warrior Mythic Shield Counter Retaliation
      if (effectiveGuardForHit > 0 && (hasGuardThorns || hasUnyieldingBastion) && totalIncomingImpact > 0) {
        const reflectPct = hasGuardThorns ? 0.35 : 0.25;
        const reflect = Math.max(6, Math.round(totalIncomingImpact * reflectPct));
        const thornTitle = equippedSpec?.passiveName ?? 'Guard Thorns';
        const thornsRes = applyIncomingDamageToEnemy(reflect, nextEnemyHp);
        nextEnemyHp = thornsRes.nextEnemyHp;
        setEnemyHp(nextEnemyHp);
        setDamageDealt((d) => d + reflect);
        triggerEnemyAnim('magic-hit', '#F97316', 380);
        spawnCombatFx('enemy', 'magic', '#F97316', 'fire', {
          text: `-${reflect} Thorns`,
          color: '#F97316',
          popupKind: 'damage',
        });
        appendLog({
          kind: 'hero',
          action: thornTitle,
          damage: reflect,
          damageType: 'fire',
          detail: `${thornTitle} reflects ${reflect} damage while Guarding!`,
        });
      }

      if (
        hero.archetype === 'warrior' &&
        effectiveGuardForHit > 0 &&
        (regionalMythicBonuses.warriorGuardCounterPct > 0 || (ascensionId === 'warrior_dreadnought' && hasEquippedShield)) &&
        nextEnemyHp > 0
      ) {
        const dreadMult = ascensionId === 'warrior_dreadnought' && hasEquippedShield ? 1.35 : 1;
        const baseCounterPct = Math.max(regionalMythicBonuses.warriorGuardCounterPct, ascensionId === 'warrior_dreadnought' ? 75 : 0);
        const counterDmg = Math.max(
          6,
          Math.round(
            turnHeroStats.def *
              (baseCounterPct / 100) *
              dreadMult *
              levelGapMods.heroOutgoingMult
          )
        );
        const counterRes = applyIncomingDamageToEnemy(counterDmg, nextEnemyHp);
        nextEnemyHp = counterRes.nextEnemyHp;
        setEnemyHp(nextEnemyHp);
        setDamageDealt((d) => d + counterDmg);
        soundFx.playRiposte();
        triggerEnemyAnim('physical-hit', '#F59E0B', 400);
        spawnCombatFx('enemy', 'physical', '#F59E0B', 'physical', {
          text: `SHIELD RIPOSTE -${counterDmg}`,
          color: '#FDE68A',
          popupKind: 'crit',
        });
        appendLog({
          kind: 'synergy',
          action: ascensionId === 'warrior_dreadnought' ? 'Dreadnought Shield Riposte' : 'Mythic Shield Counter',
          damage: counterDmg,
          damageType: 'physical',
          detail: `${hero.name}'s tower bastion counters from Guard for ${counterDmg} DEF-scaled physical damage!`,
        });
      }

      // Druid Warden Bear Form: Stone Thorns retaliation on hit (Chimera grants 35% off-form thorns)
      if (
        ascensionId === 'warden_druid' &&
        (combatDruidFormRef.current === 'bear' || hasUltraWardenDruid) &&
        totalIncomingImpact > 0 &&
        nextEnemyHp > 0
      ) {
        const thornScale = combatDruidFormRef.current === 'bear' ? 0.85 : 0.3;
        const thornDmg = Math.max(6, Math.round(turnHeroStats.def * thornScale * levelGapMods.heroOutgoingMult));
        const thornRes = applyIncomingDamageToEnemy(thornDmg, nextEnemyHp);
        nextEnemyHp = thornRes.nextEnemyHp;
        setEnemyHp(nextEnemyHp);
        setDamageDealt((d) => d + thornDmg);
        triggerEnemyAnim('physical-hit', '#D97706', 380);
        spawnCombatFx('enemy', 'physical', '#D97706', 'earth', {
          text: `STONE THORNS -${thornDmg}`,
          color: '#F59E0B',
          popupKind: 'damage',
        });
        appendLog({
          kind: 'hero',
          action: 'Ursa Stone Thorns',
          damage: thornDmg,
          damageType: 'earth',
          detail: `${combatDruidFormRef.current === 'bear' ? 'Bear Form' : 'Chimera Bear Aspect'} earthen plates retaliate for ${thornDmg} Earth damage!`,
        });
      }

      if (hasRadiantRetaliation && totalIncomingImpact > 0 && nextEnemyHp > 0) {
        const judiReflect = Math.max(6, Math.round(totalIncomingImpact * 0.2));
        const judiRes = applyIncomingDamageToEnemy(judiReflect, nextEnemyHp);
        nextEnemyHp = judiRes.nextEnemyHp;
        setEnemyHp(nextEnemyHp);
        setDamageDealt((d) => d + judiReflect);
        if (hero.archetype === 'blood_mage') {
          const jWard = Math.max(3, Math.round(maxHeroWard * 0.04));
          runningWardForTurn = clampHeroWardForCap(runningWardForTurn + jWard, runningWardForTurn);
          heroWardRef.current = runningWardForTurn;
          setHeroWard(runningWardForTurn);
        } else {
          const jResGain =
            hero.archetype === 'rogue'
              ? 1
              : Math.max(3, Math.round(maxHeroResource * 0.08));
          setHeroResource((r) => Math.min(maxHeroResource, r + jResGain));
        }
        spawnCombatFx('enemy', 'magic', '#F59E0B', 'astral', {
          text: `RETRIBUTION -${judiReflect}`,
          color: '#F59E0B',
          popupKind: 'damage',
        });
        appendLog({
          kind: 'hero',
          action: 'Solar Retribution',
          damage: judiReflect,
          damageType: 'astral',
          detail: `Judicator reflects ${judiReflect} Astral fire and recovers Class Resource!`,
        });
      }

      // Mythic Thorns reflection on incoming hits
      if (regionalMythicBonuses.thornsReflectPct > 0 && finalDmg + wardAbsorbed > 0 && nextEnemyHp > 0) {
        const mythicReflect = Math.max(
          4,
          Math.round((finalDmg + wardAbsorbed) * (regionalMythicBonuses.thornsReflectPct / 100))
        );
        const mythicThornRes = applyIncomingDamageToEnemy(mythicReflect, nextEnemyHp);
        nextEnemyHp = mythicThornRes.nextEnemyHp;
        setEnemyHp(nextEnemyHp);
        setDamageDealt((d) => d + mythicReflect);
        triggerEnemyAnim('magic-hit', '#FBBF24', 380);
        spawnCombatFx('enemy', 'magic', '#FBBF24', 'fire', {
          text: `-${mythicReflect} Mythic Thorns`,
          color: '#FBBF24',
          popupKind: 'damage',
        });
        appendLog({
          kind: 'synergy',
          action: 'Mythic Thorns',
          damage: mythicReflect,
          damageType: 'fire',
          detail: `Mythic relic reflects ${mythicReflect} damage (${regionalMythicBonuses.thornsReflectPct}%) back to ${enemyTemplate.name}!`,
        });
      }

      // Ultra-Mythic Dreadnought Imperium Seismic Bastion (40% mitigated hit damage reflected as True Damage)
      if (hasUltraWarriorDreadnought && nextEnemyHp > 0) {
        const mitigatedHitDmg = Math.max(
          wardAbsorbed,
          Math.round(preMitigationEnemyDmg - finalDmg)
        );
        if (mitigatedHitDmg > 0) {
          const dreadSeismicDmg = Math.max(
            6,
            Math.round(mitigatedHitDmg * 0.4 * levelGapMods.heroOutgoingMult)
          );
          const dreadSeismicRes = applyIncomingDamageToEnemy(dreadSeismicDmg, nextEnemyHp, true);
          nextEnemyHp = dreadSeismicRes.nextEnemyHp;
          grantHemorrhagicBloodWard(dreadSeismicDmg, 'BLOOD WARD');
          setEnemyHp(nextEnemyHp);
          setDamageDealt((d) => d + dreadSeismicDmg);
          triggerEnemyAnim('physical-hit', '#F59E0B', 420);
          spawnCombatFx('enemy', 'physical', '#F59E0B', 'physical', {
            text: `IMPERIUM SEISMIC -${dreadSeismicDmg} TRUE`,
            color: '#FDE68A',
            popupKind: 'synergy',
          });
          appendLog({
            kind: 'synergy',
            action: 'Dreadnought · Imperium Seismic Bastion',
            damage: dreadSeismicDmg,
            damageType: 'physical',
            detail: `Aegis of the Fallen Imperium reflects 40% of mitigated incoming impact (${dreadSeismicDmg} seismic True Damage)!`,
          });
        }
      }

      // Sword-Dancer Reflections: Aegis Sword-Saint (25% if Spirit Blade active), Master Ansei (up to 50%), First Mirror / Astral Aegis, Sky Mirror (20% spell)
      if (hero.archetype === 'sword_dancer' && totalIncomingImpact > 0 && nextEnemyHp > 0) {
        const aegisPct = sdMastery === 'aegis_sword_saint' && spiritBladesRef.current > 0 ? 25 : 0;
        const anseiReflectPct =
          ascensionId === 'sword_dancer_master_ansei' && spiritBladesRef.current > 0
            ? Math.min(50, spiritBladesRef.current * 10)
            : 0;
        const mirrorSkillPct = sdDamageReflectTurnsRef.current > 0 ? sdDamageReflectPctRef.current : 0;
        const spellReflect =
          skyMirrorReflectTurnsRef.current > 0 && isMagicEnemyAttack ? 20 : 0;
        const totalSdReflectPct = aegisPct + anseiReflectPct + mirrorSkillPct + spellReflect;
        if (totalSdReflectPct > 0) {
          const sdReflectDmg = Math.max(4, Math.round(totalIncomingImpact * (totalSdReflectPct / 100)));
          const sdRefRes = applyIncomingDamageToEnemy(sdReflectDmg, nextEnemyHp);
          nextEnemyHp = sdRefRes.nextEnemyHp;
          setEnemyHp(nextEnemyHp);
          setDamageDealt((d) => d + sdReflectDmg);
          soundFx.playSpiritBladeSlash();
          triggerEnemyAnim('magic-hit', '#38BDF8', 380);
          spawnCombatFx('enemy', 'magic', '#38BDF8', 'astral', {
            text: `-${sdReflectDmg} ASTRAL MIRROR`,
            color: '#38BDF8',
            popupKind: 'damage',
          });
          appendLog({
            kind: 'hero',
            action: 'Astral Mirror Reflection',
            damage: sdReflectDmg,
            damageType: 'astral',
            detail: `Spirit Blades & Astral Mirror reflect ${sdReflectDmg} astral damage (${totalSdReflectPct}%) back to ${enemyTemplate.name}!`,
          });
        }
      }

      // Mythic Ankle-Seal of Molten Ichor: Guarding scorches attacker with Burning
      if (effectiveGuardForHit > 0 && hasAnkleSeal && !tickedEnemyStatuses.some((s) => s.id === 'burning')) {
        setEnemyStatusList((prev) => upsertActiveStatus(prev, 'burning', hero.level));
        spawnCombatFx('enemy', 'status', STATUS_EFFECT_CATALOG.burning.colorHex, 'fire', {
          text: 'BURN',
          color: STATUS_EFFECT_CATALOG.burning.colorHex,
          popupKind: 'status',
          statusIds: ['burning'],
        });
        appendLog({
          kind: 'synergy',
          action: 'Hephaestan Boiling Vein',
          detail: `Ankle-Seal of Molten Ichor scorches ${enemyTemplate.name} with BURN!`,
        });
      }

      // Warrior Poise gain when guarded
      if (hero.archetype === 'warrior' && effectiveGuardForHit > 0) {
        setHeroResource((r) => Math.min(maxHeroResource, r + Math.max(25, Math.round(maxHeroResource * 0.25))));
      }

      // Monk Crane Stance Riposte reflex on incoming hit
      if (hero.archetype === 'monk' && effectiveMonkStances.includes('crane') && updatedHeroHp > 0 && nextEnemyHp > 0) {
        const riposteCrit = Math.random() * 100 < turnHeroStats.crit + regionalMythicBonuses.critBonus;
        const riposteWeaponMult = monkIsUnarmed ? 1.85 : monkHasQuarterstaff ? 1.55 : 1.0;
        const riposteDefMit = enemyDefShred ? turnEnemyStats.def * 0.2 : turnEnemyStats.def * 0.35;
        const riposteBaseStat =
          ascensionId === 'monk_astral'
            ? turnHeroStats.mag
            : Math.max(turnHeroStats.atk, turnHeroStats.spd * 0.85);
        let riposteDmg = Math.max(
          levelGapMods.minChipFloor,
          Math.round((riposteBaseStat * 1.4 - riposteDefMit) * (riposteCrit ? 1.55 : 1))
        );
        riposteDmg = Math.max(1, Math.round(riposteDmg * riposteWeaponMult * levelGapMods.heroOutgoingMult));
        const riposteRes = applyIncomingDamageToEnemy(riposteDmg, nextEnemyHp);
        nextEnemyHp = riposteRes.nextEnemyHp;
        setEnemyHp(nextEnemyHp);
        setDamageDealt((d) => d + riposteDmg);
        soundFx.playRiposte();
        triggerEnemyAnim('physical-hit', '#38BDF8', 380);
        spawnCombatFx('enemy', 'physical', '#38BDF8', 'physical', {
          text: `RIPOSTE -${riposteDmg}${riposteCrit ? ' CRIT!' : ''}`,
          color: '#38BDF8',
          popupKind: riposteCrit ? 'crit' : 'damage',
        });
        appendLog({
          kind: 'hero',
          action: 'Crane Stance · Riposte',
          damage: riposteDmg,
          damageType: 'physical',
          isCrit: riposteCrit,
          detail: `${hero.name} counters immediately in Crane Stance for ${riposteDmg} damage!`,
        });
      }

      // Reaver Mage consumes remaining active Bleed on both hero & target to charge Reave
      if (ascensionId === 'blood_mage_reaver') {
        const enemyHadBleed = runningEnemyStatuses.some((s) => s.id === 'bleeding');
        const heroHadBleed = nextHeroStatusList.some((s) => s.id === 'bleeding');
        const bleedConsumeCount = (enemyHadBleed ? 1 : 0) + (heroHadBleed ? 1 : 0);
        if (bleedConsumeCount > 0) {
          if (enemyHadBleed) {
            runningEnemyStatuses = runningEnemyStatuses.filter((s) => s.id !== 'bleeding');
            setEnemyStatusList(runningEnemyStatuses);
          }
          if (heroHadBleed) {
            nextHeroStatusList = nextHeroStatusList.filter((s) => s.id !== 'bleeding');
            setHeroStatusList(nextHeroStatusList);
          }
          const reaveConsumMult = 1 + (ascensionMasteryBonuses.mechanicPctByOrder[1] ?? 0) / 100;
          const gainedPct = Math.round(bleedConsumeCount * (hasUltraBloodReaver ? 50 : 25) * reaveConsumMult);
          const nextReave = syncReaveCharge(reaveChargeRef.current + gainedPct);
          spawnPopup('hero', `BLEED CONSUMED · REAVE ${nextReave}%`, '#DC2626');
        }
      }

      if (updatedHeroHp > 0) {
        nextEnemyHp = applyCrimsonLordTurnPulse(nextEnemyHp, runningWardForTurn);
      }

      finalizeTurnEndMods(appliedSilenceThisTurn);
      setHeroGuardTurns(Math.max(0, effectiveGuardForHit - 1));
      tickWardSpellDuration();
      setHeroEvadeTurns(Math.max(0, effectiveEvadeForHit - 1));
      setWindDodgeTurns(Math.max(0, effectiveWindDodge - 1));
      setTurnNumber((t) => t + 1);

      if (updatedHeroHp <= 0) {
        const saved = tryTriggerMythicCheatDeath(runningWardForTurn, {
          ignoreLastStand: isImmortalEnrageWipeTurn,
        });
        if (saved.survived) {
          if (nextEnemyHp <= 0) {
            scheduleVictoryAfterAnimation(
              `${enemyTemplate.name} collapsed from reflected Mythic retaliation!`,
              Math.max(killDelayMs, 1100)
            );
          } else {
            scheduleFinishTurnToHero(true);
          }
        } else {
          triggerDefeatWithTransition('Expedition Fallen', `${hero.name} has fallen in battle.`);
          if (!defeatResolvedRef.current) {
            scheduleFinishTurnToHero(false);
          }
        }
      } else if (nextEnemyHp <= 0) {
        scheduleVictoryAfterAnimation(
          `${enemyTemplate.name} collapsed from battle retaliation!`,
          Math.max(killDelayMs, 1100)
        );
      } else if (activeEnemySummonsRef.current.length > 0 || enemyPet) {
        runEnemySummonsAndPetPhase(
          updatedHeroHp,
          runningWardForTurn,
          nextEnemyHp,
          Math.max(4, finalDmg + wardAbsorbed),
          effectiveGuardForHit
        );
      } else {
        scheduleFinishTurnToHero(true);
      }
      };

      executeEnemyActionStep();
    }

    if (hasExistingEnemyDots) {
      scheduleTurnStep(runExistingDotPhase, TURN_PACE_AFTER_DIRECT_MS);
    } else if (equippedPet && runningEnemyHp > 0) {
      scheduleTurnStep(runPetPhase, TURN_PACE_AFTER_DIRECT_MS);
    } else if (runningSummons.length > 0 && runningEnemyHp > 0) {
      scheduleTurnStep(runSummonPhase, TURN_PACE_AFTER_DIRECT_MS);
    } else {
      scheduleTurnStep(runEnemyPhase, TURN_PACE_AFTER_DIRECT_MS);
    }
  };
  resolveEnemyTurnRef.current = resolveEnemyTurn;

  const handleShiftDruidForm = (nextForm: DruidFormId | null) => {
    if (ascensionId !== 'warden_druid' || isBusy || combatEnded || heroIsStunned) return;
    if (combatDruidFormRef.current === nextForm) return;
    combatDruidFormRef.current = nextForm;
    setCombatDruidForm(nextForm);
    if (nextForm === null) {
      soundFx.playStanceShift('crane');
      triggerHeroAnim('guard', '#10B981', 300);
      spawnCastFx('hero', 'buff', 'earth', '#10B981', { variant: 'aura_buff' });
      spawnPopup('hero', 'HUMANOID FORM', '#10B981');
      appendLog({
        kind: 'hero',
        action: 'Druid Shapeshift · Humanoid Ascendant',
        detail: `${hero.name} reverts to Humanoid Ascendant form at zero turn cost.`,
      });
      return;
    }
    const formDef = DRUID_FORM_DEFS[nextForm];
    soundFx.playStanceShift(nextForm === 'bear' ? 'turtle' : nextForm === 'dire_wolf' ? 'tiger' : 'crane');
    triggerHeroAnim('guard', formDef.accentHex, 340);
    spawnCastFx(
      'hero',
      'buff',
      nextForm === 'bear' ? 'earth' : nextForm === 'dire_wolf' ? 'blood' : 'storm',
      formDef.accentHex,
      { variant: 'aura_buff' }
    );

    let wardNote = '';
    if (!isWardForbidden && maxHeroWard > 0 && druidFormShiftWardTurnRef.current !== turnNumber) {
      druidFormShiftWardTurnRef.current = turnNumber;
      const wardGain = Math.max(4, Math.round(maxHeroWard * 0.3));
      const nextWard = clampHeroWardForCap(heroWardRef.current + wardGain);
      heroWardRef.current = nextWard;
      setHeroWard(nextWard);
      wardNote = ` · +${wardGain} Ward`;
      spawnPopup('hero', `${formDef.shortName.toUpperCase()} +${wardGain} WARD`, formDef.accentHex);
    } else {
      spawnPopup('hero', `${formDef.shortName.toUpperCase()} FORM`, formDef.accentHex);
    }
    let shiftRoarNote = '';
    if (enemyHpRef.current > 0) {
      const roarMult = hasUltraWardenDruid ? 2.2 : 1.25;
      const roarDmg = Math.max(
        10,
        Math.round(
          Math.max(effectiveHeroStats.atk, effectiveHeroStats.mag) *
            roarMult *
            levelGapMods.heroOutgoingMult
        )
      );
      const roarRes = applyIncomingDamageToEnemy(roarDmg, enemyHpRef.current);
      const nextRoarEnemyHp = roarRes.nextEnemyHp;
      enemyHpRef.current = nextRoarEnemyHp;
      setEnemyHp(nextRoarEnemyHp);
      setDamageDealt((d) => d + roarDmg);
      if (activeEnemySummonsRef.current.length > 0) {
        const updatedESums = activeEnemySummonsRef.current
          .map((es) => ({ ...es, hp: Math.max(0, es.hp - roarDmg) }))
          .filter((es) => es.hp > 0);
        syncEnemySummons(updatedESums);
      }
      soundFx.playSynergy();
      triggerEnemyAnim('magic-hit', hasUltraWardenDruid ? '#38BDF8' : formDef.accentHex, 420);
      spawnCombatFx(
        'enemy',
        'synergy',
        hasUltraWardenDruid ? '#38BDF8' : formDef.accentHex,
        hasUltraWardenDruid ? 'storm' : nextForm === 'bear' ? 'earth' : nextForm === 'dire_wolf' ? 'physical' : 'storm',
        {
          text: `${hasUltraWardenDruid ? 'CHIMERA ROAR' : 'PRIMAL ROAR'} -${roarDmg}`,
          color: '#FDE68A',
          popupKind: 'synergy',
        },
        0,
        { variant: 'pack_command', secondaryElement: 'fire' }
      );
      shiftRoarNote = hasUltraWardenDruid
        ? ` & Chimera Physical+Storm Roar (-${roarDmg})`
        : ` & Primal Shapeshift Roar (-${roarDmg})`;
      if (nextRoarEnemyHp <= 0) {
        appendLog({
          kind: 'synergy',
          action: `${hasUltraWardenDruid ? 'Druid Chimera Roar' : 'Druid Primal Roar'} · ${formDef.name}`,
          damage: roarDmg,
          damageType: 'storm',
          detail: `${hero.name} shifts into ${formDef.name}${wardNote}${shiftRoarNote}!`,
        });
        setIsBusy(true);
        scheduleVictoryAfterAnimation(
          `${enemyTemplate.name} shattered by ${hasUltraWardenDruid ? 'Chimera' : 'Primal'} Shapeshift Roar!`,
          660
        );
        return;
      }
    }
    appendLog({
      kind: 'hero',
      action: `Druid Shapeshift · ${formDef.name}`,
      detail: `${hero.name} shifts freely into ${formDef.name} at zero turn cost (${formDef.statBadges.join(' · ')})${wardNote}${shiftRoarNote}.`,
    });
  };

  const handleShiftMonkStance = (nextStance: MonkStanceId) => {
    if (hero.archetype !== 'monk' || isBusy || combatEnded || heroIsStunned) return;
    if (nextStance === monkStance) return;
    setIsBusy(true);
    const stanceDef = MONK_STANCES[nextStance];
    const hasDoubleFlowMythic =
      regionalMythicBonuses.monkDoubleFlowOnShift || regionalMythicBonuses.monkStanceFlowLoopPct > 0;
    const flowGain = hasDoubleFlowMythic ? 2 : 1;
    const nextFlow = Math.min(3, monkFlow + flowGain);
    const nextStances: MonkStanceId[] =
      ascensionId === 'monk_eight_limb'
        ? [nextStance, ...activeMonkStancesRef.current.filter((s) => s !== nextStance)].slice(0, 3)
        : [nextStance];
    activeMonkStancesRef.current = nextStances;
    setActiveMonkStances(nextStances);
    setMonkStance(nextStance);
    setMonkFlow(nextFlow);

    if (nextFlow === 3) {
      setUnbrokenFlowPrimed(true);
      soundFx.playFlowReady();
    } else {
      soundFx.playStanceShift(nextStance);
    }

    const shiftNotes: string[] = [
      `${stanceDef.name}`,
      `+${flowGain} Flow (${nextFlow}/3)${hasDoubleFlowMythic ? ' [Flow Loop]' : ''}`,
    ];
    if (ascensionId === 'monk_eight_limb') {
      shiftNotes.push(`Active Stances (${nextStances.length}/3): ${nextStances.map((s) => MONK_STANCES[s].shortName).join('+')}`);
    }
    if (nextFlow === 3) {
      shiftNotes.push('Unbroken Flow Primed (+50% DMG & +20 Mana)');
    }
    if (stanceDef.manaOnShift > 0) {
      setHeroResource((r) => Math.min(maxHeroResource, r + stanceDef.manaOnShift));
      shiftNotes.push(`+${stanceDef.manaOnShift} Chi Mana`);
    }
    const shiftStats = computeModifiedCombatStats(
      combatHeroStats,
      buildHeroModsWithSummonAuras(heroStatMods, activeSummons, nextStance, nextStances)
    );
    let nextWard = heroWard;
    if (monkMastery === 'iron_lotus') {
      const lotusPct = monkIsUnarmed ? 0.30 : 0.15;
      const wardGain = Math.max(2, Math.round(shiftStats.def * lotusPct));
      nextWard = clampHeroWardForCap(heroWard + wardGain);
      heroWardRef.current = nextWard;
      setHeroWard(nextWard);
      shiftNotes.push(`Iron Lotus +${wardGain} Ward`);
    }

    let nextShiftEnemyHp = enemyHp;
    const effectiveShiftStrikeMultPct = Math.max(
      regionalMythicBonuses.monkShiftFreeStrikeMultPct,
      regionalMythicBonuses.monkStanceFlowLoopPct
    );
    if (effectiveShiftStrikeMultPct > 0 && nextShiftEnemyHp > 0) {
      const shiftMult = effectiveShiftStrikeMultPct / 100;
      const profMult = monkIsUnarmed ? 3.6 : monkHasQuarterstaff ? 2.15 : 1.0;
      const defFactor =
        ascensionId === 'monk_astral'
          ? 0
          : enemyDefShred
            ? effectiveEnemyStats.def * 0.25
            : effectiveEnemyStats.def * 0.4;
      const rawShiftDmg = Math.max(
        levelGapMods.minChipFloor,
        Math.round(
          ((ascensionId === 'monk_astral' ? shiftStats.mag : Math.max(shiftStats.atk, shiftStats.spd)) *
            shiftMult -
            defFactor) *
            profMult *
            levelGapMods.heroOutgoingMult
        )
      );
      const shiftRes = applyIncomingDamageToEnemy(rawShiftDmg, nextShiftEnemyHp);
      nextShiftEnemyHp = shiftRes.nextEnemyHp;
      setEnemyHp(nextShiftEnemyHp);
      setDamageDealt((d) => d + rawShiftDmg);
      triggerEnemyAnim('physical-hit', stanceDef.accentHex, 420);
      spawnProjectileFx('to-enemy', nextStance === 'crane' ? 'wind' : 'storm', stanceDef.accentHex, {
        variant: 'chi_palm',
      });
      spawnPopup('enemy', `FLOW STRIKE -${rawShiftDmg}`, stanceDef.accentHex);
      shiftNotes.push(`Mythic Flow-Loop Strike -${rawShiftDmg}`);
    }

    triggerHeroAnim('guard', stanceDef.accentHex, 360);
    spawnCastFx(
      'hero',
      'buff',
      nextStance === 'crane' ? 'wind' : nextStance === 'turtle' ? 'earth' : 'storm',
      stanceDef.accentHex,
      { variant: 'aura_buff' }
    );
    spawnPopup('hero', `${stanceDef.shortName.toUpperCase()} · FLOW ${nextFlow}/3`, stanceDef.accentHex);
    appendLog({
      kind: 'hero',
      action: `Stance Shift · ${stanceDef.name}`,
      detail: `${hero.name} shifts into ${stanceDef.name}: ${shiftNotes.join(' · ')}.`,
    });
    addTurnResonanceCharge({});
    resolveEnemyTurn(
      heroHp,
      nextShiftEnemyHp,
      enemyStatusList,
      heroStatusList,
      heroGuardTurns,
      heroEvadeTurns,
      660,
      heroStatMods,
      enemyStatMods,
      activeSummons,
      false,
      { ward: nextWard, monkStance: nextStance, monkStances: nextStances }
    );
  };

  const resolveSwordDancerSpiritBladeFollowUps = (
    bladesCount: number,
    startingEnemyHp: number,
    triggerSource: string,
    perBladeIntScaleOverride?: number,
    slashesPerBlade = 1
  ): {
    nextEnemyHp: number;
    totalFollowUpDmg: number;
    manaRestored: number;
    appliedArmorBreak: boolean;
  } => {
    if (
      hero.archetype !== 'sword_dancer' ||
      bladesCount <= 0 ||
      startingEnemyHp <= 0
    ) {
      return {
        nextEnemyHp: startingEnemyHp,
        totalFollowUpDmg: 0,
        manaRestored: 0,
        appliedArmorBreak: false,
      };
    }

    const spiritTriggerScale =
      1 + (regionalMythicBonuses.swordDancerSpiritTriggerPct > 0 ? regionalMythicBonuses.swordDancerSpiritTriggerPct / 100 : 0);
    const bonusTriggeredSlash =
      regionalMythicBonuses.swordDancerSpiritTriggerPct > 0 &&
      Math.random() * 100 < Math.min(85, regionalMythicBonuses.swordDancerSpiritTriggerPct)
        ? 1
        : 0;
    const totalSlashes = bladesCount * Math.max(1, slashesPerBlade + bonusTriggeredSlash);
    const intScale =
      perBladeIntScaleOverride ??
      0.15 + (bladeHymnTurnsRef.current > 0 ? 0.15 : 0);
    const reignMult = astralReignTurnsRef.current > 0 ? 2 : 1;
    const isMasterAnsei = ascensionId === 'sword_dancer_master_ansei';
    const isAstralSd = ascensionId === 'sword_dancer_astral';
    const anseiMult = isMasterAnsei ? 1.25 : 1;
    const bladeScalingStat = isAstralSd
      ? effectiveHeroStats.mag + Math.round(heroResourceRef.current * 0.45)
      : effectiveHeroStats.mag;
    let totalFollowUpDmg = 0;
    let manaRestored = isAstralSd ? Math.max(6, Math.round(maxHeroResource * 0.2)) : 0;
    let critCount = 0;

    for (let i = 0; i < totalSlashes; i++) {
      const canCrit = sdMastery === 'first_rank_ansei' || isAstralSd;
      const bladeCrit =
        canCrit &&
        Math.random() * 100 < effectiveHeroStats.crit + regionalMythicBonuses.critBonus;
      if (bladeCrit) {
        critCount++;
        manaRestored += 4;
      }
      const critMult = bladeCrit ? (isAstralSd ? 1.8 : 1.5) : 1;
      const rawBladeDmg = Math.max(
        2,
        Math.round(
          bladeScalingStat *
            intScale *
            reignMult *
            anseiMult *
            spiritTriggerScale *
            critMult *
            levelGapMods.heroOutgoingMult
        )
      );
      totalFollowUpDmg += rawBladeDmg;
    }

    const followRes = applyIncomingDamageToEnemy(totalFollowUpDmg, startingEnemyHp, false, {
      extraWardPiercePct: isAstralSd ? 50 : 0,
    });
    const nextEnemyHp = followRes.nextEnemyHp;
    setDamageDealt((d) => d + totalFollowUpDmg);
    if (manaRestored > 0) {
      setHeroResource((r) => Math.min(maxHeroResource, r + manaRestored));
    }
    let appliedArmorBreak = false;
    if (astralReignTurnsRef.current > 0) {
      setEnemyDefShred(true);
      appliedArmorBreak = true;
    }

    soundFx.playSpiritBladeSlash();
    triggerEnemyAnim('magic-hit', isAstralSd ? '#818CF8' : '#38BDF8', 420);
    spawnProjectileFx('to-enemy', 'astral', isAstralSd ? '#818CF8' : '#38BDF8', {
      variant: 'spirit_blade',
      hitCount: totalSlashes,
    });
    spawnCombatFx(
      'enemy',
      'magic',
      isAstralSd ? '#818CF8' : '#38BDF8',
      'astral',
      [
        {
          text: `SPIRIT BLADE×${totalSlashes} -${totalFollowUpDmg}${critCount > 0 ? ' CRIT!' : ''}`,
          color: isAstralSd ? '#818CF8' : '#38BDF8',
          popupKind: critCount > 0 ? 'crit' : 'damage',
        },
        ...(manaRestored > 0
          ? [{ text: `+${manaRestored} MANA`, color: '#C084FC', popupKind: 'status' as const }]
          : []),
      ],
      180,
      { variant: 'spirit_blade', hitCount: totalSlashes }
    );
    appendLog({
      kind: 'hero',
      action: `Soul-Forged Edge · ${triggerSource}`,
      damage: totalFollowUpDmg,
      damageType: 'astral',
      isCrit: critCount > 0,
      detail: `${totalSlashes} Spirit Blade follow-up slash${totalSlashes === 1 ? '' : 'es'} strike for ${totalFollowUpDmg} astral damage${isAstralSd ? ' (Astral Shehai MAG+Mana · 50% Resist Pierce)' : isMasterAnsei ? ' (+25% Master Ansei)' : ''}${reignMult > 1 ? ' (Astral Reign ×2 + Armor Break)' : ''}${manaRestored > 0 ? ` (+${manaRestored} Mana)` : ''}!`,
    });

    return {
      nextEnemyHp,
      totalFollowUpDmg,
      manaRestored,
      appliedArmorBreak,
    };
  };

  const advanceAstralTriad = (
    elements: ElementType[],
    currentEnemyHp: number,
    fxDelayMs = 0
  ): { nextEnemyHp: number; triadTriggered: boolean; triadDmg: number } => {
    if (ascensionId !== 'mage_astral_omnimancer' || currentEnemyHp <= 0) {
      return { nextEnemyHp: currentEnemyHp, triadTriggered: false, triadDmg: 0 };
    }
    const TRIAD_MAX_SLOTS = 3;
    const normalizedIncoming: ElementType[] = [];
    for (const rawEl of elements) {
      if (!rawEl) continue;
      const key = String(rawEl).trim().toLowerCase() as ElementType;
      if (key === 'physical' || !(key in ELEMENT_VISUALS)) continue;
      if (!normalizedIncoming.includes(key)) {
        normalizedIncoming.push(key);
      }
    }
    if (normalizedIncoming.length === 0) {
      return { nextEnemyHp: currentEnemyHp, triadTriggered: false, triadDmg: 0 };
    }

    if (astralTriadFlashTimerRef.current !== null) {
      window.clearTimeout(astralTriadFlashTimerRef.current);
      astralTriadFlashTimerRef.current = null;
    }
    setAstralTriadChargedDisplay(null);

    let runningTriad = [...astralTriadElementsRef.current].slice(0, TRIAD_MAX_SLOTS);
    let runningHp = currentEnemyHp;
    let triadTriggered = false;
    let totalTriadDmg = 0;

    // Prioritize filling distinct elements first on multi-element skills, while still allowing
    // repeated elemental casts to fill open slots so the 3-slot Triad never stalls.
    const orderedIncoming = [
      ...normalizedIncoming.filter((el) => !runningTriad.includes(el)),
      ...normalizedIncoming.filter((el) => runningTriad.includes(el)),
    ];

    for (const el of orderedIncoming) {
      if (runningTriad.length >= TRIAD_MAX_SLOTS) break;
      runningTriad = [...runningTriad, el];

      if (runningTriad.length >= TRIAD_MAX_SLOTS && runningHp > 0) {
        const completedTriad = [...runningTriad];
        const uniqueElementsCount = new Set(completedTriad).size;
        const isHarmonicDistinctTriad = uniqueElementsCount >= TRIAD_MAX_SLOTS;
        triadTriggered = true;
        runningTriad = [];

        // Show all 3 charged slots lit up in the HUD during the Echo Surge detonation before resetting to 0/3
        setAstralTriadChargedDisplay(completedTriad);
        const flashHoldMs = Math.max(650, fxDelayMs + 420);
        astralTriadFlashTimerRef.current = window.setTimeout(() => {
          setAstralTriadChargedDisplay(null);
          astralTriadFlashTimerRef.current = null;
        }, flashHoldMs);

        const triadEchoRatio = hasUltraMageAstralOmni ? 2.25 : 1.5;
        const triadMasteryMult =
          1 +
          ((ascensionMasteryBonuses.mechanicPctByOrder[1] ?? 0) +
            (ascensionMasteryBonuses.mechanicPctByOrder[3] ?? 0)) /
            100;
        const harmonicMult = isHarmonicDistinctTriad ? 1.15 : 1.0;
        const triadFloor = effectiveHeroStats.mag * (hasUltraMageAstralOmni ? 5.4 : 3.6);
        const baseTriadPower =
          (echoSurgeSpec
            ? Math.max(
                triadFloor,
                Math.max(effectiveHeroStats.atk, effectiveHeroStats.mag) *
                  Math.max(2.2, echoSurgeSpec.powerMultiplier) *
                  triadEchoRatio
              )
            : triadFloor) *
          triadMasteryMult *
          harmonicMult;
        const isTriadCrit =
          Math.random() * 100 <
          effectiveHeroStats.crit +
            regionalMythicBonuses.critBonus +
            ascensionMasteryBonuses.critBonus;
        const triadBossMult =
          (enemyTemplate.isBoss || isRaidEncounter) && ascensionMasteryBonuses.bossDmgBonusPct > 0
            ? 1 + ascensionMasteryBonuses.bossDmgBonusPct / 100
            : 1;
        const enemyHasDebuffForTriad = enemyStatusListRef.current.length > 0;
        const triadDebuffMult = enemyHasDebuffForTriad ? 1.2 : 1.08;
        let triadDmg = Math.max(
          levelGapMods.minChipFloor,
          Math.round(
            baseTriadPower * (isTriadCrit ? 1.5 : 1) * triadDebuffMult * triadBossMult * levelGapMods.heroOutgoingMult
          )
        );
        if (hasUltraMageAstralOmni) {
          const manaRefund = Math.max(6, Math.round(maxHeroResource * 0.15));
          const nextRes = Math.min(maxHeroResource, heroResourceRef.current + manaRefund);
          heroResourceRef.current = nextRes;
          setHeroResource(nextRes);
          spawnPopup('hero', `ASTROLABE +${manaRefund} MP`, '#C084FC');
        } else if (wardSpellTurnsRef.current <= 0) {
          syncHeroExposedTurns(Math.max(heroExposedTurnsRef.current, 1));
          spawnPopup('hero', 'ARCANE OVERHEAT · EXPOSED 1T!', '#FB923C');
        }
        triadDmg = applyWeatherElementMultiplier(triadDmg, 'astral', activeWeather);
        const triadRes = applyIncomingDamageToEnemy(triadDmg, runningHp, false, {
          extraWardPiercePct: ascensionMasteryBonuses.wardPiercePct,
        });
        runningHp = triadRes.nextEnemyHp;
        totalTriadDmg += triadDmg;
        setDamageDealt((d) => d + triadDmg);
        const triadPctText = `${Math.round(triadEchoRatio * 100)}%`;
        const triggerTriadFx = () => {
          soundFx.playSynergy();
          triggerSynergyRecoil();
          triggerEnemyAnim('magic-hit', '#7DD3FC', 520);
          spawnCombatFx(
            'enemy',
            'synergy',
            '#7DD3FC',
            'astral',
            {
              text: `ELEMENTAL TRIAD 3/3 ${triadPctText} -${triadDmg}${isTriadCrit ? ' CRIT!' : ''}`,
              color: '#FDE047',
              popupKind: 'synergy',
            },
            180,
            { variant: 'convergence_ult', secondaryElement: 'fire' }
          );
        };
        const launchProjDelay = Math.max(0, fxDelayMs - 110);
        if (launchProjDelay > 0) {
          scheduleTurnStep(() => {
            spawnProjectileFx('to-enemy', 'astral', '#7DD3FC', {
              variant: 'convergence_ult',
              secondaryElement: 'fire',
            });
          }, launchProjDelay);
        } else {
          spawnProjectileFx('to-enemy', 'astral', '#7DD3FC', {
            variant: 'convergence_ult',
            secondaryElement: 'fire',
          });
        }
        if (fxDelayMs > 0) {
          scheduleTurnStep(triggerTriadFx, fxDelayMs);
        } else {
          triggerTriadFx();
        }
        const triadLabelList = completedTriad
          .map((tEl) => ELEMENT_VISUALS[tEl].shortLabel.toUpperCase())
          .join(' + ');
        appendLog({
          kind: 'synergy',
          action: 'Astral Omnimancer · Elemental Triad (3/3)',
          damage: triadDmg,
          damageType: 'astral',
          isCrit: isTriadCrit,
          detail: `3/3 Elemental Triad (${triadLabelList}${isHarmonicDistinctTriad ? ' · +15% Harmonic Convergence' : ''}) detonates a ${triadPctText} Astral Echo Surge for ${triadDmg} astral damage!`,
        });
        // Consume the full 3/3 Triad once per cast without spilling leftover elements into a phantom 1/3 slot
        break;
      }
    }

    astralTriadElementsRef.current = runningTriad;
    setAstralTriadElements(runningTriad);
    if (triadTriggered) {
      combatAudio.playTriadCharge(3);
    } else if (runningTriad.length === 1 || runningTriad.length === 2) {
      combatAudio.playTriadCharge(runningTriad.length as 1 | 2);
    }
    return { nextEnemyHp: runningHp, triadTriggered, triadDmg: totalTriadDmg };
  };

  const triggerSpiritWardenStagFollow = (
    currentEnemyHp: number,
    currentHeroHp: number,
    currentHeroWard: number,
    summonList: ActiveCompanion[],
    skillName: string
  ): { nextEnemyHp: number; nextHeroHp: number; nextHeroWard: number } => {
    if (hero.archetype !== 'warden' || ascensionId !== 'warden_spirit') {
      return { nextEnemyHp: currentEnemyHp, nextHeroHp: currentHeroHp, nextHeroWard: currentHeroWard };
    }
    const wardRestore = scaleHeroWardGainBySuppression(Math.max(4, Math.round(maxHeroWard * 0.1)));
    const hpRestore = Math.max(4, Math.round(hero.maxHp * 0.05));
    const healRes = applyHeroHealWithCrimson(currentHeroHp, hpRestore, currentHeroWard);
    const nextHeroHp = healRes.nextHp;
    const nextHeroWard = clampHeroWardForCap(healRes.nextWard + wardRestore);
    heroHpRef.current = nextHeroHp;
    heroWardRef.current = nextHeroWard;
    setHeroHp(nextHeroHp);
    setHeroWard(nextHeroWard);
    if (hasUltraWardenSpirit && summonList.length > 0) {
      const packBarrierHeal = Math.max(4, Math.round(wardRestore * 0.45));
      const bolsteredSummons = summonList.map((c) => ({
        ...c,
        hp: Math.min(c.maxHp, c.hp + packBarrierHeal),
      }));
      setActiveSummons(bolsteredSummons);
      spawnPopup('hero', `PACK BARRIER +${packBarrierHeal} HP`, '#34D399');
    }
    const shownStagHeal = Math.max(0, nextHeroHp - currentHeroHp);
    spawnPopup('hero', `STAG RITE +${shownStagHeal} HP · +${wardRestore} WARD`, '#10B981');

    let nextEnemyHp = currentEnemyHp;
    if (nextEnemyHp > 0) {
      const stagUnit = summonList.find((c) => c.specId === 'ancestral_spirit_stag');
      const stagStrikes = hasUltraWardenSpirit ? 2 : 1;
      const stagSwarmBoost =
        (1 + (affixBonuses.minionPowerPct + astralBonuses.summonPowerPct) / 100) *
        (astralBonuses.hasAvatarOfTheSwarm ? 2.2 : 1);
      const stagSynergyActive = enemyStatusListRef.current.some(
        (s) => s.id === 'burning' || s.id === 'bleeding' || s.id === 'cursed'
      );
      const stagRatio = stagSynergyActive ? 2.15 : 1.65;
      const singleStagDmg = Math.max(
        6,
        Math.round(effectiveHeroStats.mag * stagRatio * stagSwarmBoost * levelGapMods.heroOutgoingMult)
      );
      const stagTotalDmg = singleStagDmg * stagStrikes;
      const stagRes = applyIncomingDamageToEnemy(stagTotalDmg, nextEnemyHp);
      nextEnemyHp = stagRes.nextEnemyHp;
      setDamageDealt((d) => d + stagTotalDmg);
      if (stagUnit) {
        triggerSummonIntercept(
          stagUnit.uid,
          'block',
          '#22D3EE',
          stagStrikes > 1 ? `STAG ×2 -${stagTotalDmg}` : `STAG -${stagTotalDmg}`
        );
      }
      spawnProjectileFx('to-enemy', 'astral', '#22D3EE', { variant: 'spirit_blade' });
      triggerEnemyAnim('magic-hit', '#22D3EE', 400);
      spawnPopup(
        'enemy',
        stagStrikes > 1 ? `SPIRIT STAG ×2 -${stagTotalDmg}` : `SPIRIT STAG -${stagTotalDmg}`,
        '#22D3EE'
      );
      appendLog({
        kind: 'hero',
        action: `Spirit Warden · ${skillName}`,
        damage: stagTotalDmg,
        damageType: 'astral',
        heal: hpRestore,
        detail: `Ancestral Spirit Stag channels ${skillName}, restoring +${hpRestore} HP & +${wardRestore} Ward and striking ${stagStrikes > 1 ? 'twice ' : ''}for ${stagTotalDmg} astral damage!`,
      });
      if (hasUltraWardenSpirit && nextEnemyHp > 0) {
        const nonStagStrongest = [...summonList]
          .filter((c) => c.specId !== 'ancestral_spirit_stag')
          .sort((a, b) => b.powerMultiplier - a.powerMultiplier)[0];
        if (nonStagStrongest) {
          const mirrorDmg = Math.max(
            6,
            Math.round(
              effectiveHeroStats.mag *
                nonStagStrongest.powerMultiplier *
                stagSwarmBoost *
                levelGapMods.heroOutgoingMult
            )
          );
          const mirrorRes = applyIncomingDamageToEnemy(mirrorDmg, nextEnemyHp);
          nextEnemyHp = mirrorRes.nextEnemyHp;
          setDamageDealt((d) => d + mirrorDmg);
          spawnPopup(
            'enemy',
            `STAG MIRRORS ${nonStagStrongest.name.toUpperCase()} -${mirrorDmg}`,
            ELEMENT_VISUALS[nonStagStrongest.element].accentHex
          );
          appendLog({
            kind: 'synergy',
            action: 'Primeval Stag Convergence',
            damage: mirrorDmg,
            damageType: nonStagStrongest.element,
            detail: `Ancestral Spirit Stag mirrors ${nonStagStrongest.name}'s ${nonStagStrongest.element} attack for ${mirrorDmg} damage!`,
          });
        }
      }
    }
    return { nextEnemyHp, nextHeroHp, nextHeroWard };
  };

  const executeHeroStrike = () => {
    if (uiCommandLocked || heroIsStunned) return;
    if (coopModeRef.current === 'guest') {
      sendGuestCombatAction({ actionId: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, kind: 'strike' });
      return;
    }
    defendedThisTurnRef.current = false;
    setIsBusy(true);

    const isBloodMage = hero.archetype === 'blood_mage';
    const isSwordDancer = hero.archetype === 'sword_dancer';
    const isAstralMonk = ascensionId === 'monk_astral';
    const isAstralSd = ascensionId === 'sword_dancer_astral';
    const isReaverFull = ascensionId === 'blood_mage_reaver' && reaveChargeRef.current >= 100;
    const useMag = hero.archetype === 'mage' || isBloodMage || isAstralMonk || isAstralSd;
    const isWarden = hero.archetype === 'warden';
    const boltSynergy = hasCrossbowEquipped
      ? evaluateCrossbowBoltSynergy(enemyStatusList, hero.archetype === 'rogue')
      : null;
    const strikeColor = isReaverFull
      ? '#DC2626'
      : boltSynergy
        ? boltSynergy.isActive
          ? boltSynergy.colorHex
          : '#CBD5E1'
        : hasBowEquipped
          ? '#84CC16'
          : isBloodMage
            ? ELEMENT_VISUALS.blood.accentHex
            : isSwordDancer || useMag
              ? ELEMENT_VISUALS.astral.accentHex
              : isWarden
                ? ELEMENT_VISUALS.earth.accentHex
                : '#F8FAFC';
    const strikeFxElement: ElementType = boltSynergy
      ? boltSynergy.element
      : isBloodMage
        ? 'blood'
        : isSwordDancer || useMag
          ? 'astral'
          : isWarden
            ? 'earth'
            : 'physical';
    const basicAttackVfx = classifyBasicAttackVfx({
      archetype: hero.archetype,
      ascensionId,
      element: strikeFxElement,
      hasBowEquipped,
      hasCrossbowEquipped,
      quiverFollowUp: dualWieldInfo.isBowPairedWithQuiver,
      monkIsUnarmed,
      monkHasQuarterstaff,
      isSwordDancer,
      isReaverFull,
    });
    const basicHeroCastKind: CombatUnitAnimKind =
      useMag && !isReaverFull
        ? 'magic-cast'
        : isSwordDancer || hasBowEquipped || hasCrossbowEquipped || isWarden
          ? 'martial-skill'
          : 'physical-attack';
    triggerHeroAnim(
      basicHeroCastKind,
      useMag || isWarden || isSwordDancer || hasBowEquipped || hasCrossbowEquipped
        ? strikeColor
        : undefined,
      basicHeroCastKind === 'magic-cast' ? 620 : basicHeroCastKind === 'martial-skill' ? 520 : 420
    );
    spawnCastFx(
      'hero',
      useMag && !isReaverFull ? 'spell' : 'martial',
      strikeFxElement,
      strikeColor,
      { variant: basicAttackVfx.variant, hitCount: basicAttackVfx.hitCount }
    );

    const enemyCantDodge = enemyStatuses.includes('stunned');
    const heroIsBlinded = heroStatuses.includes('blind');
    const hadesPhase2Evade =
      enemyTemplate.id === 'hades_underworld_boss' && activeBossPhase?.phase === 2 && !enemyCantDodge && Math.random() < 0.25;
    if (
      !isReaverFull &&
      (!rollWeatherAccuracyHit(activeWeather, enemyCantDodge) ||
        (heroIsBlinded && !enemyCantDodge && Math.random() < 0.22) ||
        hadesPhase2Evade)
    ) {
      if (
        hero.archetype === 'warrior' ||
        hero.archetype === 'mage' ||
        hero.archetype === 'warden' ||
        isSwordDancer
      ) {
        setHeroResource((r) => Math.min(maxHeroResource, r + Math.max(10, Math.round(maxHeroResource * 0.1))));
      }
      spawnPopup(
        'enemy',
        hadesPhase2Evade
          ? 'HELM OF DARKNESS · EVADED!'
          : heroIsBlinded
            ? 'BLIND · MISS!'
            : `MISS (${activeWeather.shortTag})`,
        hadesPhase2Evade ? '#C084FC' : heroIsBlinded ? '#CBD5E1' : activeWeather.accentHex
      );
      appendLog({
        kind: 'status',
        action: hadesPhase2Evade ? 'Helm of Darkness' : heroIsBlinded ? 'Blinded Strike Missed' : `${hero.name} Strike Missed`,
        detail: hadesPhase2Evade
          ? `${enemyTemplate.name} shifts through the Helm of Darkness and evades ${hero.name}'s strike!`
          : `${hero.name}'s strike misses ${enemyTemplate.name}${heroIsBlinded ? ' while Blinded' : ` in the ${activeWeather.name}`}!`,
      });
      addTurnResonanceCharge({});
      resolveEnemyTurn(heroHp, enemyHp, enemyStatusList, heroStatusList, heroGuardTurns, heroEvadeTurns);
      return;
    }

    const stat =
      ascensionId === 'mage_shadow_weaver'
        ? effectiveHeroStats.mag + Math.round(effectiveHeroStats.spd * 0.65)
        : isAstralMonk
          ? effectiveHeroStats.mag
          : isAstralSd
            ? effectiveHeroStats.mag + Math.round(heroResource * 0.55)
            : isSwordDancer
              ? sdIsUnarmed
                ? effectiveHeroStats.mag + effectiveHeroStats.spd
                : effectiveHeroStats.atk
              : useMag
                ? effectiveHeroStats.mag
                : isWarden
                  ? Math.max(effectiveHeroStats.atk, Math.round(effectiveHeroStats.mag * 0.95))
                  : hero.archetype === 'shadowmancer'
                    ? Math.max(effectiveHeroStats.atk, Math.round(effectiveHeroStats.mag * 0.9))
                    : effectiveHeroStats.atk;
    const bleedCritBonus = enemyStatuses.includes('bleeding') ? 10 : 0;
    const shadowComboCritBonus =
      hero.archetype === 'shadowmancer' ? shadowComboStacks * 6 : 0;
    const isMonkTigerMultiHit =
      hero.archetype === 'monk' &&
      (ascensionId === 'monk_eight_limb'
        ? activeMonkStancesRef.current.includes('tiger')
        : monkStance === 'tiger');
    const isTempestStrike =
      hero.archetype === 'monk' &&
      monkMastery === 'tempest_striker' &&
      isMonkTigerMultiHit &&
      (monkIsUnarmed || monkHasQuarterstaff);
    const tempestCritChance = isTempestStrike ? 15 : 0;
    const tempestCritDmgBonus = isTempestStrike ? 0.25 : 0;
    const sdNextCritBonus = isSwordDancer ? nextAttackCritBonusPct : 0;
    const sdGuaranteedCrit = isSwordDancer && guaranteedCritNext;
    if (isSwordDancer) {
      if (guaranteedCritNext) setGuaranteedCritNext(false);
      if (nextAttackCritBonusPct > 0) setNextAttackCritBonusPct(0);
    }
    const bowQuiverCritBonus = hasBowEquipped && hasQuiverEquipped ? (hero.archetype === 'rogue' ? 10 : 8) : 0;
    const boltCritBonus = boltSynergy?.critBonus ?? 0;
    const specCritChance = hasCritPackFrenzy ? 6 : 0;
    const specGuaranteedCrit = hasShadowMomentum && turnNumber % 3 === 0;
    const warriorPoiseCrit =
      hero.archetype === 'warrior' &&
      regionalMythicBonuses.warriorPoiseOverflowCritBonus > 0 &&
      heroResource >= maxHeroResource * 0.8
        ? regionalMythicBonuses.warriorPoiseOverflowCritBonus
        : 0;
    const crimsonDuelistBleedCrit =
      ascensionId === 'rogue_crimson_duelist'
        ? Math.min(45, (enemyStatusList.find((s) => s.id === 'bleeding')?.turnsLeft ?? 0) * 15)
        : 0;
    const totalStrikeCritChance =
      effectiveHeroStats.crit +
      bleedCritBonus +
      shadowComboCritBonus +
      tempestCritChance +
      sdNextCritBonus +
      bowQuiverCritBonus +
      boltCritBonus +
      specCritChance +
      warriorPoiseCrit +
      crimsonDuelistBleedCrit +
      (enemyCantDodge ? 15 : 0) +
      regionalMythicBonuses.critBonus;
    const crimsonDuelistDoubleStrike =
      ascensionId === 'rogue_crimson_duelist' && totalStrikeCritChance > 100;
    const berserkerUltraGuaranteedCrit =
      hasUltraWarriorBerserker && heroHp < hero.maxHp * 0.35;
    const isCrit =
      trainingConfig?.allowCrits === false
        ? false
        : sdGuaranteedCrit ||
          specGuaranteedCrit ||
          crimsonDuelistDoubleStrike ||
          berserkerUltraGuaranteedCrit ||
          Math.random() * 100 < totalStrikeCritChance;
    const rawDefFactor = enemyDefShred ? effectiveEnemyStats.def * 0.25 : effectiveEnemyStats.def * 0.4;
    const specDefBypassMult = hasArmorPierce ? 0.78 : 1;
    const defFactor =
      isReaverFull
        ? 0
        : rawDefFactor *
          specDefBypassMult *
          (isAstralMonk || isAstralSd ? 0.5 : 1) *
          Math.max(
            0.15,
            1 -
              (regionalMythicBonuses.wardPiercePct +
                (boltSynergy?.defPiercePct ?? 0) +
                astralBonuses.armorPiercePct) /
                100
          );
    const crimsonLowHpFrac =
      ascensionId === 'blood_mage_crimson_lord'
        ? Math.max(0, Math.min(0.55, ((1 - heroHp / Math.max(1, hero.maxHp)) / 0.85) * 0.55))
        : 0;
    const specCritDmgBonus =
      (hasBossBane ? 0.12 : 0) +
      (hasCritPackFrenzy ? 0.15 : 0) +
      (ascensionId === 'rogue_crimson_duelist' ? 0.2 : 0) +
      (isAstralSd ? 0.25 : 0) +
      crimsonLowHpFrac * 0.5 +
      Math.min(1.2, (affixBonuses.critMultPct + astralBonuses.critMultPct) / 100);
    const basicCritMult = isCrit
      ? (hasCritEcho ? 1.55 * 1.15 : 1.55) + tempestCritDmgBonus + specCritDmgBonus
      : 1;
    const initialStrikeDmg = Math.max(
      levelGapMods.minChipFloor,
      Math.round((stat * 1.15 - defFactor) * basicCritMult)
    );

    // Unified Additive Damage Bonus Pool (prevents runaway exponential compounding)
    let strikeBonusPct = 0;
    if (isMonkTigerMultiHit) {
      strikeBonusPct += 25;
    }
    if (monkIsUnarmed) {
      strikeBonusPct += 85;
    } else if (monkHasQuarterstaff) {
      strikeBonusPct += 55;
    }
    if (isSwordDancer) {
      if (sdHasSword) strikeBonusPct += 20;
      if (starEdgeTurnsRef.current > 0) strikeBonusPct += 20;
      if (soulAwakeningTurnsRef.current > 0) strikeBonusPct += 25;
    }
    if (isRogueRangedProf) {
      strikeBonusPct += 22;
    }
    if (hasBowEquipped && hasQuiverEquipped) {
      strikeBonusPct += hero.archetype === 'rogue' ? 18 : 12;
    }
    if (boltSynergy && boltSynergy.damageMultiplier > 1) {
      strikeBonusPct += Math.round((boltSynergy.damageMultiplier - 1) * 100);
    }
    if (hasUltraAstralCrossbow) {
      strikeBonusPct += 35;
    }

    // Status-Element interactions & Lineage Element Mastery (additive)
    const basicElement = boltSynergy
      ? boltSynergy.element
      : isAstralMonk || isAstralSd || (isSwordDancer && sdIsUnarmed)
        ? 'astral'
        : useMag
          ? 'astral'
          : isWarden
            ? 'earth'
            : 'physical';
    const basicStatusElMod = computeStatusElementDamageModifier(enemyStatuses, basicElement);
    strikeBonusPct += Math.round((basicStatusElMod.multiplier - 1) * 100);

    const basicLineageElMod = getLineageElementDamageMultiplier(hero.archetype, basicElement);
    if (basicLineageElMod.multiplier !== 1) {
      strikeBonusPct += Math.round((basicLineageElMod.multiplier - 1) * 100);
    }

    const basicMythicElPct =
      (regionalMythicBonuses.elementBonusPct[basicElement] ?? 0) +
      (basicElement !== 'physical' ? affixBonuses.elementalPct + astralBonuses.elementalPct : 0);
    strikeBonusPct += basicMythicElPct;

    // Sub-Class Universal Passives on Basic Attacks (additive)
    if (hasTacticianPoise && heroHp >= hero.maxHp * 0.6) strikeBonusPct += 10;
    if (hasFirstStrikeHaste && turnNumber === 1) strikeBonusPct += 15;
    if (hasDualWieldMastery) strikeBonusPct += 12;
    if (
      hasDebuffExploit &&
      (enemyStatuses.length > 0 || enemyStatMods.some((m) => m.direction === 'down') || enemyDefShred)
    ) {
      strikeBonusPct += 14;
    }
    if (hasHybridWeave && lastCombatActionRef.current === 'skill') {
      strikeBonusPct += 18;
      spawnPopup('hero', 'SPELLBLADE WEAVE +18%', '#E5A93C');
    }
    lastCombatActionRef.current = 'basic';
    if (
      hasArmorPierce &&
      (enemyWardRef.current > 0 ||
        enemyElemResistRef.current > 0 ||
        enemyStatMods.some((m) => m.stat === 'def' && m.direction === 'up'))
    ) {
      strikeBonusPct += 15;
    }
    if (hasExecuteThreshold && enemyHp <= enemyTemplate.hp * 0.4) strikeBonusPct += 20;
    if (hasPackResonance && activeSummons.length === 0 && !equippedPet) strikeBonusPct += 14;

    const totalBossBonusPct =
      (hasCrownHorizon ? 25 : 0) +
      regionalMythicBonuses.bossDmgBonusPct +
      ascensionMasteryBonuses.bossDmgBonusPct +
      (hasBossBane ? 18 : 0) +
      runeBonuses.bossDmgPct;
    if (totalBossBonusPct > 0 && (enemyTemplate.isBoss || isRaidEncounter)) {
      strikeBonusPct += totalBossBonusPct;
    }

    const forgeWorldDmgPct =
      setBonuses.allDmgPct +
      obeliskBonuses.damagePct +
      (gauntletBlessings?.damagePct ?? 0) +
      (basicElement === 'storm' ? runeBonuses.stormDmgPct : 0) +
      (basicElement === 'fire' || basicElement === 'astral' ? setBonuses.fireAstralDmgPct : 0) +
      (basicElement === 'water' || basicElement === 'storm' ? setBonuses.waterStormDmgPct : 0) +
      (enemyStatuses.includes('drenched') ? runeBonuses.dmgVsDrenchedPct : 0) +
      (enemyStatuses.includes('drenched') || enemyStatuses.includes('blind')
        ? setBonuses.dmgVsDrenchedOrBlindPct
        : 0) +
      (isStygianRiftEncounter && (forgeEndgame?.reapedSouls ?? 0) >= 1200 ? 15 : 0);
    strikeBonusPct += forgeWorldDmgPct;

    if (isRaidWeatherResonant && raidDef && basicElement === raidDef.weatherSynergy.counterElement) {
      strikeBonusPct += 20;
    }
    if (astralBonuses.hasGlassAstralCannon) strikeBonusPct += 45;
    if (isReaverFull && astralBonuses.bleedTruePct > 0) strikeBonusPct += astralBonuses.bleedTruePct;

    // Class Ascension Additive Bonuses on Basic Strikes
    if (shadowWeaverWieldsStaff) strikeBonusPct -= 15;
    if (ascensionId === 'warden_druid') {
      strikeBonusPct += 25;
      if (combatDruidFormRef.current === 'dire_wolf') {
        strikeBonusPct += enemyStatuses.includes('bleeding') ? 25 : 12;
      } else if (hasUltraWardenDruid) {
        strikeBonusPct += enemyStatuses.includes('bleeding') ? 10 : 5;
      }
      if (combatDruidFormRef.current === 'storm_eagle') {
        strikeBonusPct += 22;
      } else if (hasUltraWardenDruid) {
        strikeBonusPct += 8;
      }
    }
    if (ascensionId === 'warrior_berserker') {
      const missingSteps = Math.min(3, Math.floor(((hero.maxHp - heroHp) / Math.max(1, hero.maxHp)) * 4));
      if (missingSteps > 0) strikeBonusPct += missingSteps * 15;
    }
    if (crimsonLowHpFrac > 0) {
      strikeBonusPct += Math.round(crimsonLowHpFrac * 100);
    }
    if (crimsonDuelistDoubleStrike) {
      strikeBonusPct += hasUltraRogueCrimsonDuelist ? 95 : 55;
    }
    let hasBurstCapOverride = false;
    if (ascensionId === 'monk_eight_limb') {
      strikeBonusPct += 18;
      if (eightLimbHyperPrimedRef.current) {
        eightLimbHyperPrimedRef.current = false;
        setEightLimbHyperPrimed(false);
        const hyperBurstBonusPct = 35 + (ascensionMasteryBonuses.mechanicPctByOrder[2] ?? 0);
        strikeBonusPct += hyperBurstBonusPct;
        hasBurstCapOverride = true;
        syncHeroExposedTurns(Math.max(heroExposedTurnsRef.current, 1));
        spawnPopup('hero', `EIGHT-LIMB HYPER +${hyperBurstBonusPct}% · EXPOSED 1T!`, '#FDE047');
      }
    }
    if (isAstralMonk) {
      const astralEnemyDebuffed = enemyStatuses.length > 0;
      strikeBonusPct += (astralEnemyDebuffed ? 22 : 10) + (ascensionMasteryBonuses.mechanicPctByOrder[2] ?? 0);
    }
    if (ascensionId === 'sword_dancer_master_ansei') {
      strikeBonusPct += 18;
    }
    const isReaverOnePct =
      ascensionId === 'blood_mage_reaver' &&
      heroHp <= Math.max(1, Math.floor(effectiveHeroMaxHp * 0.01));
    if (isReaverFull) {
      strikeBonusPct += 180 + (ascensionMasteryBonuses.mechanicPctByOrder[4] ?? 0);
      hasBurstCapOverride = true;
    }
    if (isReaverOnePct) {
      strikeBonusPct += (hasUltraBloodReaver ? 115 : 65) + (ascensionMasteryBonuses.mechanicPctByOrder[2] ?? 0);
      hasBurstCapOverride = true;
    }
    let unbrokenTriggeredOnStrike = false;
    if (hero.archetype === 'monk' && unbrokenFlowPrimed) {
      unbrokenTriggeredOnStrike = true;
      strikeBonusPct += 35;
      setUnbrokenFlowPrimed(false);
    }

    // Mage Mana Surge & Blood Mage Blood Frenzy Mythic Niches (additive)
    if (
      (hero.archetype === 'mage' || ascensionId === 'sword_dancer_astral') &&
      regionalMythicBonuses.mageManaSurgeScalingPct > 0 &&
      maxHeroResource > 0
    ) {
      const manaFrac = Math.max(0, Math.min(1, heroResource / maxHeroResource));
      strikeBonusPct += Math.round(regionalMythicBonuses.mageManaSurgeScalingPct * manaFrac);
    }
    if (
      hero.archetype === 'blood_mage' &&
      regionalMythicBonuses.revenantBloodFrenzyMaxPct > 0
    ) {
      const missingHpFrac = Math.max(0, Math.min(1, (hero.maxHp - heroHp) / Math.max(1, hero.maxHp)));
      strikeBonusPct += Math.round(regionalMythicBonuses.revenantBloodFrenzyMaxPct * missingHpFrac);
    }

    let dmg = applyAdditiveDmgPool(initialStrikeDmg, strikeBonusPct, hasBurstCapOverride ? 450 : 350);

    const basicElAff = resolveEnemyElementMultiplier(
      enemyTemplate,
      [basicElement],
      1.25,
      isAstralMonk
    );
    if (basicElAff.outcome === 'immune') {
      dmg = 0;
    } else if (basicElAff.multiplier !== 1) {
      dmg = Math.max(1, Math.round(dmg * basicElAff.multiplier));
    }

    dmg = applyWeatherElementMultiplier(dmg, basicElement, activeWeather);
    if (basicElement !== 'physical' && enemyElemResistRef.current > 0) {
      dmg = Math.max(1, Math.round(dmg * (isAstralMonk || isAstralSd ? 0.825 : 0.65)));
    }
    if (astralBonuses.hasAvatarOfTheSwarm && dmg > 0) {
      dmg = Math.max(1, Math.round(dmg * 0.5));
    }

    dmg =
      basicElAff.outcome === 'immune'
        ? 0
        : Math.max(1, Math.round(dmg * levelGapMods.heroOutgoingMult));

    // Roll level-scaled Basic Attack Status Effects (high-level foes resist low-level stuns/afflictions)
    const rawInflicted = rollBasicAttackStatuses(
      hero.archetype,
      hero.level,
      isCrit,
      hasCrossbowEquipped ? 'crossbow' : hasBowEquipped ? 'bow' : undefined
    );
    const inflictedIds = rawInflicted.filter(
      (id) =>
        !(id === 'stunned' && levelGapMods.isOverwhelming) &&
        Math.random() >= levelGapMods.statusResistPenalty
    );
    if (
      isCrit &&
      hasCritEcho &&
      !inflictedIds.includes('bleeding') &&
      Math.random() < 0.45 * (1 - levelGapMods.statusResistPenalty)
    ) {
      inflictedIds.push('bleeding');
    }
    if (
      ascensionId === 'warden_druid' &&
      (combatDruidFormRef.current === 'dire_wolf' ||
        (hasUltraWardenDruid && Math.random() < 0.35 * (1 - levelGapMods.statusResistPenalty))) &&
      !inflictedIds.includes('bleeding')
    ) {
      inflictedIds.push('bleeding');
    }
    if (
      ascensionId === 'warden_druid' &&
      (combatDruidFormRef.current === 'storm_eagle' || hasUltraWardenDruid) &&
      !inflictedIds.includes('stunned') &&
      Math.random() <
        (combatDruidFormRef.current === 'storm_eagle' ? 0.35 : 0.12) *
          (1 - levelGapMods.statusResistPenalty)
    ) {
      inflictedIds.push('stunned');
    }
    if (
      hasUltraMageShadowWeaver &&
      isCrit &&
      !isStaffOrWandWeapon(equippedGearMap.Weapon?.template)
    ) {
      for (const twId of ['burning', 'slowed', 'cursed'] as StatusEffectId[]) {
        if (!inflictedIds.includes(twId)) inflictedIds.push(twId);
      }
    }
    if (ascensionId === 'blood_mage_reaver' && !isReaverFull && !inflictedIds.includes('bleeding')) {
      inflictedIds.push('bleeding');
    }
    for (const mSt of regionalMythicBonuses.statusOnHit) {
      if (
        Math.random() <
          Math.min(1, mSt.chance + lineageProf.statusChanceBonusPct / 100) *
            (1 - levelGapMods.statusResistPenalty) &&
        !inflictedIds.includes(mSt.id)
      ) {
        inflictedIds.push(mSt.id);
      }
    }
    const baseStrikeDmg = dmg;
    let strikeProcTotal = 0;
    const procNotes: string[] = [];
    if (crimsonDuelistDoubleStrike) {
      procNotes.push(hasUltraRogueCrimsonDuelist ? 'Triple-Strike +175%' : 'Double-Strike +75%');
      spawnPopup(
        'enemy',
        hasUltraRogueCrimsonDuelist ? 'TRIPLE-STRIKE LUNGE!' : 'DOUBLE-STRIKE LUNGE!',
        '#F43F5E'
      );
    }

    // Bow + Quiver Follow-Up Arrow Volley (rolls based on Quiver rarity)
    let quiverVolleyDmg = 0;
    if (
      dualWieldInfo.isBowPairedWithQuiver &&
      baseStrikeDmg > 0 &&
      Math.random() * 100 < dualWieldInfo.bowQuiverFollowUpChancePct
    ) {
      quiverVolleyDmg = Math.max(2, Math.round(baseStrikeDmg * (isCrit ? 0.34 : 0.28)));
      dmg += quiverVolleyDmg;
      procNotes.push(`Quiver Volley +${quiverVolleyDmg}`);
      if (
        !inflictedIds.includes(quiverVolleyStatusId) &&
        Math.random() < 0.45 * (1 - levelGapMods.statusResistPenalty)
      ) {
        inflictedIds.push(quiverVolleyStatusId);
      }
    }

    const preExistingDotEntries =
      hasCrossbowEquipped && basicElAff.outcome !== 'immune'
        ? enemyStatusList.filter((s) => s.turnsLeft > 0 && STATUS_EFFECT_CATALOG[s.id].isDot)
        : [];
    let boltExplodeTotal = 0;
    const explodedDotSummaries: string[] = [];
    if (preExistingDotEntries.length > 0) {
      const preDotStatusIds = enemyStatusList.map((s) => s.id);
      for (const st of preExistingDotEntries) {
        let tick = computeStatusDotDamage(
          st.id,
          st.potencyLevel,
          enemyTemplate.hp,
          enemyStatusList.length
        );
        const dotMod = computeStatusDotModifier(st.id, preDotStatusIds, activeWeather);
        let dotLineageMult = 1.0;
        if (lineageProf.statusDotPotencyBonusPct > 0) {
          dotLineageMult *= 1 + lineageProf.statusDotPotencyBonusPct / 100;
        }
        if (st.id === 'bleeding' && lineageProf.physicalBleedDmgBonusPct > 0) {
          dotLineageMult *= 1 + lineageProf.physicalBleedDmgBonusPct / 100;
        }
        if (st.id === 'bleeding' && (lineageProf.bloodMagicBonusPct ?? 0) > 0) {
          dotLineageMult *= 1 + (lineageProf.bloodMagicBonusPct ?? 0) / 100;
        }
        if (ascensionId === 'rogue_nightblade' && (st.id === 'bleeding' || st.id === 'venom')) {
          dotLineageMult *= 1.25;
        }
        const specDotMult = hasDotDetonation ? 1.35 : 1.0;
        const affixConstDotBonusPct =
          affixBonuses.bleedDotPct + (st.id === 'bleeding' ? astralBonuses.bleedTruePct : 0);
        const affixConstDotMult = affixConstDotBonusPct > 0 ? 1 + affixConstDotBonusPct / 100 : 1;
        tick = Math.max(
          1,
          Math.round(
            tick *
              dotMod.multiplier *
              dotLineageMult *
              specDotMult *
              affixConstDotMult *
              levelGapMods.heroOutgoingMult
          )
        );
        const effTurns =
          st.id === 'maimed' ? Math.min(4, Math.max(1, st.turnsLeft)) : Math.max(1, st.turnsLeft);
        const singleExplode = Math.max(1, tick * effTurns);
        boltExplodeTotal += singleExplode;
        explodedDotSummaries.push(`${STATUS_EFFECT_CATALOG[st.id].label} -${singleExplode}`);
      }
    }

    let nextEnemyStatusList =
      preExistingDotEntries.length > 0
        ? enemyStatusList.filter((s) => !(s.turnsLeft > 0 && STATUS_EFFECT_CATALOG[s.id].isDot))
        : [...enemyStatusList];
    const appliedBasicIds: StatusEffectId[] = [];
    for (const stId of inflictedIds) {
      const nextAfterBasic = applyEnemyStatus(nextEnemyStatusList, stId);
      if (nextAfterBasic !== nextEnemyStatusList) {
        nextEnemyStatusList = nextAfterBasic;
        appliedBasicIds.push(stId);
      }
    }
    if (isReaverFull) {
      const nextAfterReave = applyEnemyStatus(nextEnemyStatusList, 'stunned', 1, {
        ignoresStunResistance: true,
      });
      if (nextAfterReave !== nextEnemyStatusList) {
        nextEnemyStatusList = nextAfterReave;
        procNotes.push('REAVE 10000% + STUN');
      } else {
        procNotes.push('REAVE 10000%');
      }
    }
    if (
      hero.archetype === 'rogue' &&
      isCrit &&
      regionalMythicBonuses.rogueCritDotExtendTurns > 0
    ) {
      const extTurns = regionalMythicBonuses.rogueCritDotExtendTurns;
      let extendedAny = false;
      nextEnemyStatusList = nextEnemyStatusList.map((st) => {
        if (STATUS_EFFECT_CATALOG[st.id].isDot) {
          extendedAny = true;
          return { ...st, turnsLeft: Math.min(8, st.turnsLeft + extTurns) };
        }
        return st;
      });
      if (extendedAny) {
        spawnPopup('enemy', `CRIT EXTEND DoT +${extTurns}T`, '#A3E635', { kind: 'status' });
      }
    }

    // Build archetype resource (+ Mythic siphon + Bow/Quiver arrow sustain) & Shadow Combos
    const totalSiphonPct = (hasFangsOfDuat ? 12 : 0) + regionalMythicBonuses.resourceOnAttack;
    const fangBonus = totalSiphonPct > 0 ? Math.max(1, Math.round(maxHeroResource * (totalSiphonPct / 100))) : 0;
    const astralAsceticStrikeRefund =
      hero.archetype === 'monk' &&
      monkMastery === 'astral_ascetic' &&
      (monkIsUnarmed || monkHasQuarterstaff) &&
      (enemyStatuses.includes('stunned') || enemyDefShred)
        ? 15
        : 0;
    const monkStrikeChiRefund =
      (unbrokenTriggeredOnStrike ? 20 : 0) + astralAsceticStrikeRefund;

    const boltResourceBonus =
      boltSynergy && boltSynergy.resourceRestorePct > 0
        ? hero.archetype === 'rogue'
          ? 1
          : Math.max(2, Math.round(maxHeroResource * (boltSynergy.resourceRestorePct / 100)))
        : 0;
    const quiverSustainRes = dualWieldInfo.isBowPairedWithQuiver
      ? hero.archetype === 'rogue'
        ? isCrit || Math.random() < 0.45
          ? 1
          : 0
        : Math.max(6, Math.round(maxHeroResource * 0.08))
      : 0;

    if (hero.archetype === 'warrior') {
      const baseGain = Math.max(22, Math.round(maxHeroResource * 0.25));
      setHeroResource((r) => Math.min(maxHeroResource, r + baseGain + fangBonus + boltResourceBonus + quiverSustainRes));
    } else if (hero.archetype === 'mage') {
      const baseGain = Math.max(18, Math.round(maxHeroResource * 0.17));
      setHeroResource((r) => Math.min(maxHeroResource, r + baseGain + fangBonus + boltResourceBonus + quiverSustainRes));
    } else if (hero.archetype === 'warden') {
      const baseGain = Math.max(20, Math.round(maxHeroResource * 0.22));
      setHeroResource((r) => Math.min(maxHeroResource, r + baseGain + fangBonus + boltResourceBonus + quiverSustainRes));
    } else if (isSwordDancer) {
      const baseGain = Math.max(12, Math.round(maxHeroResource * 0.14));
      setHeroResource((r) => Math.min(maxHeroResource, r + baseGain + fangBonus + boltResourceBonus + quiverSustainRes));
    } else if (hero.archetype === 'monk') {
      const baseGain = Math.max(12, Math.round(maxHeroResource * 0.18));
      setHeroResource((r) =>
        Math.min(maxHeroResource, r + baseGain + fangBonus + monkStrikeChiRefund + boltResourceBonus + quiverSustainRes)
      );
      if (monkStrikeChiRefund > 0) {
        spawnPopup('hero', `+${monkStrikeChiRefund} CHI FLOW`, '#FBBF24');
      }
    } else if (hero.archetype === 'shadowmancer') {
      const baseGain = Math.max(18, Math.round(maxHeroResource * 0.2));
      setHeroResource((r) => Math.min(maxHeroResource, r + baseGain + fangBonus + boltResourceBonus + quiverSustainRes));
      const strikeComboGain = isCrit ? 2 : 1;
      setShadowComboStacks((c) => Math.min(5, c + strikeComboGain));
    } else {
      const rogueBoltCharge = hasCrossbowEquipped && boltSynergy?.isActive ? 1 : 0;
      setHeroResource((r) =>
        Math.min(
          maxHeroResource,
          r + (isCrit ? 2 : 1) + (totalSiphonPct > 0 ? 1 : 0) + boltResourceBonus + rogueBoltCharge + quiverSustainRes
        )
      );
    }

    for (const proc of regionalMythicBonuses.elementalProcs) {
      if (Math.random() < proc.chance) {
        const procDmg = Math.max(1, Math.round(baseStrikeDmg * (proc.powerPct / 100)));
        strikeProcTotal += procDmg;
        dmg += procDmg;
        procNotes.push(`+${procDmg} ${proc.element.toUpperCase()}`);
      }
    }
    let strikeEchoDmg = 0;
    if (
      baseStrikeDmg > 0 &&
      regionalMythicBonuses.echoStrikeChance > 0 &&
      Math.random() < regionalMythicBonuses.echoStrikeChance
    ) {
      strikeEchoDmg = Math.max(
        1,
        Math.round(baseStrikeDmg * (regionalMythicBonuses.echoStrikeMultPct / 100))
      );
      dmg += strikeEchoDmg;
      procNotes.push(`Mythic Echo +${strikeEchoDmg}`);
    }
    if (hasBasicEcho && baseStrikeDmg > 0 && Math.random() < 0.35) {
      const specEchoDmg = Math.max(2, Math.round(baseStrikeDmg * 0.45));
      strikeEchoDmg += specEchoDmg;
      dmg += specEchoDmg;
      procNotes.push(`Echoist +${specEchoDmg}`);
      const echoResGain = hero.archetype === 'rogue' ? 1 : Math.max(6, Math.round(maxHeroResource * 0.06));
      setHeroResource((r) => Math.min(maxHeroResource, r + echoResGain));
    }
    if (hasPackResonance && baseStrikeDmg > 0 && (activeSummons.length > 0 || equippedPet)) {
      const packHit = Math.max(4, Math.round(baseStrikeDmg * 0.35));
      dmg += packHit;
      procNotes.push(`Hunt Signal +${packHit}`);
    }
    if (
      hero.archetype === 'rogue' &&
      regionalMythicBonuses.rogueStealthDoubleVolley &&
      (heroEvadeTurns > 0 || windDodgeTurns > 0) &&
      baseStrikeDmg > 0
    ) {
      const stealthVolley = Math.max(3, Math.round(baseStrikeDmg * 0.42));
      dmg += stealthVolley;
      procNotes.push(`Phantom Volley +${stealthVolley}`);
      spawnPopup('enemy', `PHANTOM VOLLEY -${stealthVolley}`, '#C084FC');
    }

    // Class-Specific Realm Mythic Strike Hooks (Warrior DW, Mage Multi-Element Echo & Tri-Stat Convergence, Shadowmancer Mirror Wraith)
    if (
      hero.archetype === 'warrior' &&
      regionalMythicBonuses.warriorDualWieldBonusStrikePct > 0 &&
      baseStrikeDmg > 0
    ) {
      const dwScale = dualWieldInfo.isDualWielding ? 1 : 0.75;
      const dwBonus = Math.max(
        3,
        Math.round(baseStrikeDmg * (regionalMythicBonuses.warriorDualWieldBonusStrikePct / 100) * dwScale)
      );
      dmg += dwBonus;
      procNotes.push(`DW Cleave +${dwBonus}`);
      spawnPopup('enemy', `DW CLEAVE -${dwBonus}`, '#F59E0B');
    }
    if (
      (hero.archetype === 'mage' || ascensionId === 'sword_dancer_astral') &&
      regionalMythicBonuses.mageMultiElementEchoPct > 0 &&
      baseStrikeDmg > 0
    ) {
      const multiElDmg = Math.max(
        3,
        Math.round(baseStrikeDmg * (regionalMythicBonuses.mageMultiElementEchoPct / 100))
      );
      dmg += multiElDmg;
      procNotes.push(`Tri-Element Echo +${multiElDmg}`);
      spawnPopup('enemy', `ELEMENT ECHO -${multiElDmg}`, '#60A5FA');
    }
    if (
      hero.archetype === 'shadowmancer' &&
      regionalMythicBonuses.shadowmancerMirrorWraithPct > 0 &&
      baseStrikeDmg > 0
    ) {
      const wraithCountMult = 1 + Math.min(3, activeSummons.length) * 0.35;
      const wraithMirror = Math.max(
        3,
        Math.round(baseStrikeDmg * (regionalMythicBonuses.shadowmancerMirrorWraithPct / 100) * wraithCountMult)
      );
      dmg += wraithMirror;
      procNotes.push(`Mirror Wraith +${wraithMirror}`);
      spawnPopup('enemy', `MIRROR WRAITH -${wraithMirror}`, '#A855F7');
    }
    if (
      (hero.archetype === 'mage' || ascensionId === 'sword_dancer_astral') &&
      regionalMythicBonuses.omnimancerTriStatStrikePct > 0 &&
      baseStrikeDmg > 0
    ) {
      const triStatSum = effectiveHeroStats.atk + effectiveHeroStats.mag + effectiveHeroStats.spd;
      const omniBonus = Math.max(
        4,
        Math.round(triStatSum * (regionalMythicBonuses.omnimancerTriStatStrikePct / 100) * levelGapMods.heroOutgoingMult)
      );
      dmg += omniBonus;
      procNotes.push(`Tri-Stat Omni +${omniBonus}`);
      spawnPopup('enemy', `TRI-STAT OMNI -${omniBonus}`, '#38BDF8');
    }

    if (
      ascensionId === 'rogue_nightblade' &&
      shadowDecoysRef.current > 0 &&
      baseStrikeDmg > 0
    ) {
      const decoyMirrorDmg = Math.max(2, Math.round(baseStrikeDmg * 0.28 * shadowDecoysRef.current));
      dmg += decoyMirrorDmg;
      procNotes.push(`Decoys×${shadowDecoysRef.current} +${decoyMirrorDmg}`);
      spawnPopup('enemy', `SHADOW DECOY×${shadowDecoysRef.current} -${decoyMirrorDmg}`, '#A78BFA');
      if (hasUltraRogueNightblade && activeEnemySummonsRef.current.length > 0) {
        const updatedESums = activeEnemySummonsRef.current
          .map((es) => ({ ...es, hp: Math.max(0, es.hp - decoyMirrorDmg) }))
          .filter((es) => es.hp > 0);
        syncEnemySummons(updatedESums);
        spawnPopup('enemy', `MIRAGE SUMMON CLEAVE -${decoyMirrorDmg}`, '#C084FC');
      }
    }

    const strikeRes = applyIncomingDamageToEnemy(dmg, enemyHp, isReaverFull, {
      extraWardPiercePct:
        (boltSynergy?.wardPiercePct ?? 0) + (isAstralSd ? 50 : 0),
    });
    let nextEnemyHp = strikeRes.nextEnemyHp;
    if (isReaverFull && dmg > 0) {
      grantHemorrhagicBloodWard(dmg, 'REAVE WARD');
    }
    setDamageDealt((d) => d + dmg);
    if (boltExplodeTotal > 0 && nextEnemyHp > 0) {
      const boltExplodeRes = applyIncomingDamageToEnemy(boltExplodeTotal, nextEnemyHp, false, {
        extraWardPiercePct: boltSynergy?.wardPiercePct ?? 0,
      });
      nextEnemyHp = boltExplodeRes.nextEnemyHp;
      setDamageDealt((d) => d + boltExplodeTotal);
      procNotes.push(
        `DoT Explode +${boltExplodeTotal}${explodedDotSummaries.length ? ` [${explodedDotSummaries.join(', ')}]` : ''}`
      );
    }
    if (ascensionId === 'shadowmancer_void_channeler' && baseStrikeDmg > 0) {
      const voidTargetDebuffed =
        enemyStatuses.includes('cursed') || enemyStatuses.includes('armor_break');
      const voidRatio = hasUltraShadowmancerVoid
        ? voidTargetDebuffed
          ? 0.7
          : 0.45
        : voidTargetDebuffed
          ? 0.35
          : 0.18;
      const voidTrueDmg = Math.max(3, Math.round(dmg * voidRatio));
      if (nextEnemyHp > 0) {
        const voidRes = applyIncomingDamageToEnemy(voidTrueDmg, nextEnemyHp, true);
        nextEnemyHp = voidRes.nextEnemyHp;
        grantHemorrhagicBloodWard(voidTrueDmg, 'BLOOD WARD');
        setDamageDealt((d) => d + voidTrueDmg);
        procNotes.push(`Void True +${voidTrueDmg}`);
        spawnPopup('enemy', `VOID TRUE -${voidTrueDmg}`, '#E879F9');
      }
      if (hasUltraShadowmancerVoid && activeEnemySummonsRef.current.length > 0) {
        const updatedESums = activeEnemySummonsRef.current
          .map((es) => ({ ...es, hp: Math.max(0, es.hp - voidTrueDmg) }))
          .filter((es) => es.hp > 0);
        syncEnemySummons(updatedESums);
        spawnPopup('enemy', `RIFT CASCADE -${voidTrueDmg}`, '#E879F9');
      }
    }
    if (ascensionId === 'monk_eight_limb' && baseStrikeDmg > 0 && nextEnemyHp > 0) {
      const shockwaveScale = 0.35 * (1 + (ascensionMasteryBonuses.mechanicPctByOrder[3] ?? 0) / 100);
      const shockwaveDmg = Math.max(3, Math.round(dmg * shockwaveScale));
      const shockRes = applyIncomingDamageToEnemy(shockwaveDmg, nextEnemyHp);
      nextEnemyHp = shockRes.nextEnemyHp;
      setDamageDealt((d) => d + shockwaveDmg);
      procNotes.push(`Spectral Shockwave +${shockwaveDmg}`);
      spawnPopup('enemy', `SPECTRAL SHOCKWAVE -${shockwaveDmg}`, '#FACC15');
    }
    const astralEchoMasteryPct = isAstralMonk ? (ascensionMasteryBonuses.mechanicPctByOrder[4] ?? 0) : 0;
    if ((hasUltraMonkAstral || (isAstralMonk && astralEchoMasteryPct > 0)) && baseStrikeDmg > 0 && nextEnemyHp > 0) {
      const echoRatio = (hasUltraMonkAstral ? 0.5 : 0.25) * (1 + astralEchoMasteryPct / 100);
      const celestialEchoDmg = Math.max(3, Math.round(dmg * echoRatio));
      const celestialRes = applyIncomingDamageToEnemy(celestialEchoDmg, nextEnemyHp, true);
      nextEnemyHp = celestialRes.nextEnemyHp;
      grantHemorrhagicBloodWard(celestialEchoDmg, 'BLOOD WARD');
      setDamageDealt((d) => d + celestialEchoDmg);
      procNotes.push(`Celestial Echo +${celestialEchoDmg}`);
      spawnPopup('enemy', `CELESTIAL ECHO -${celestialEchoDmg} TRUE`, '#38BDF8');
    }
    if (hasCrossbowEquipped) {
      soundFx.playCrossbowBolt(Boolean(boltSynergy?.isActive));
    } else if (hasBowEquipped) {
      soundFx.playBowLoose();
    } else {
      soundFx.playHit();
    }
    combatAudio.playSkillCue({
      element: basicElement,
      skillName: 'Basic Strike',
      weaponStyle:
        hasCrossbowEquipped || hasBowEquipped
          ? 'ranged'
          : basicAttackVfx.variant === 'heavy_cleave'
            ? 'heavy'
            : 'slash',
      isCrit,
    });
    const basicHitCount = quiverVolleyDmg > 0 ? Math.max(2, basicAttackVfx.hitCount) : basicAttackVfx.hitCount;
    const basicVfxMeta = {
      variant: basicAttackVfx.variant,
      hitCount: basicHitCount,
    };
    const basicImpactDelay = useMag || hasBowEquipped || hasCrossbowEquipped ? 185 : 90;
    scheduleTurnStep(() => {
      spawnProjectileFx('to-enemy', basicElement, strikeColor, basicVfxMeta);
    }, 65);
    scheduleTurnStep(() => {
      triggerEnemyAnim(
        useMag ? 'magic-hit' : 'physical-hit',
        useMag || isSwordDancer || hasBowEquipped || hasCrossbowEquipped ? strikeColor : undefined,
        440
      );
    }, basicImpactDelay);
    const strikePopups: FloatingPopupFeedback[] = [
      {
        text:
          basicElAff.outcome === 'immune'
            ? `IMMUNE (${ELEMENT_VISUALS[basicElement].shortLabel.toUpperCase()})`
            : `-${baseStrikeDmg}${isCrit ? ' CRIT!' : ''}${basicElAff.outcome === 'resisted' ? ' RESIST' : ''}`,
        color:
          basicElAff.outcome === 'immune' || basicElAff.outcome === 'resisted'
            ? '#94A3B8'
            : isCrit
              ? '#F59E0B'
              : boltSynergy?.isActive
                ? boltSynergy.colorHex
                : '#F3F4F6',
        popupKind: isCrit && basicElAff.outcome !== 'immune' ? 'crit' : 'damage',
      },
    ];
    if (quiverVolleyDmg > 0) {
      strikePopups.push({
        text: `QUIVER VOLLEY -${quiverVolleyDmg}`,
        color: '#84CC16',
        popupKind: 'synergy',
      });
    }
    if (boltSynergy?.isActive) {
      strikePopups.push({
        text: `${boltSynergy.calloutLabel}${boltSynergy.activeDotCount > 1 ? ` ×${boltSynergy.activeDotCount}` : ''}!`,
        color: boltSynergy.colorHex,
        popupKind: 'synergy',
      });
    }
    if (boltExplodeTotal > 0) {
      strikePopups.push({
        text: `DoT EXPLODE -${boltExplodeTotal}`,
        color: '#F97316',
        popupKind: 'synergy',
      });
    }
    if (strikeProcTotal > 0) {
      strikePopups.push({
        text: `PROC -${strikeProcTotal}`,
        color: '#FBBF24',
        popupKind: 'damage',
      });
    }
    if (strikeEchoDmg > 0) {
      strikePopups.push({
        text: `MYTHIC ECHO -${strikeEchoDmg}`,
        color: '#FCD34D',
        popupKind: 'synergy',
      });
    }
    spawnCombatFx(
      'enemy',
      useMag ? 'magic' : 'physical',
      strikeColor,
      basicElement,
      strikePopups,
      basicImpactDelay,
      basicVfxMeta
    );
    triggerCritScreenShake(dmg, isCrit, strikeColor, false);
    if (appliedBasicIds.length > 0) {
      const stColor = STATUS_EFFECT_CATALOG[appliedBasicIds[0]].colorHex;
      scheduleTurnStep(() => {
        spawnCombatFx(
          'enemy',
          'status',
          stColor,
          undefined,
          appliedBasicIds.map((stId) => ({
            text: STATUS_EFFECT_CATALOG[stId].label.toUpperCase(),
            color: STATUS_EFFECT_CATALOG[stId].colorHex,
            popupKind: 'status' as const,
            statusIds: [stId],
          }))
        );
      }, 360);
    }

    let nextHeroHpAfterStrike = heroHp;
    let nextHeroWardAfterStrike = heroWard;

    if (isReaverFull) {
      const reaveImmuneTurns = hasUltraBloodReaver ? 2 : 1;
      nextHeroHpAfterStrike = 1;
      heroHpRef.current = 1;
      setHeroHp(1);
      syncReaveCharge(0);
      skipImmuneDecrementRef.current = true;
      statusImmuneTurnsRef.current = reaveImmuneTurns;
      setStatusImmuneTurns(reaveImmuneTurns);
      soundFx.playTrueDamageFinisher();
      spawnPopup('enemy', `REAVE EXECUTION! -${dmg}`, '#DC2626');
      spawnPopup('hero', `1 HP · ${reaveImmuneTurns}T STATUS IMMUNE!`, '#FDA4AF');
    } else {
      if (ascensionId === 'blood_mage_reaver') {
        const reaveGainMult = 1 + (ascensionMasteryBonuses.mechanicPctByOrder[1] ?? 0) / 100;
        const reaveGain = Math.round(
          (enemyStatuses.includes('bleeding') ? 35 : 25) *
            (hasUltraBloodReaver ? 2 : 1) *
            reaveGainMult
        );
        const nextReave = syncReaveCharge(reaveChargeRef.current + reaveGain);
        spawnPopup('hero', `REAVE ${nextReave}%`, '#DC2626');
      }
      const crimsonLifestealBoost = ascensionId === 'blood_mage_crimson_lord' ? 1.05 : 1;
      const bloodMageStrikeSiphon =
        isBloodMage && dmg > 0 ? Math.max(4, Math.round(dmg * 0.06 * crimsonLifestealBoost)) : 0;
      const berserkerMissingRatio =
        ascensionId === 'warrior_berserker'
          ? Math.max(0, Math.min(1, (hero.maxHp - heroHp) / Math.max(1, hero.maxHp)))
          : 0;
      const berserkerUltraLowHpSiphon =
        hasUltraWarriorBerserker && heroHp < hero.maxHp * 0.35 && dmg > 0
          ? Math.max(4, Math.round(dmg * 0.15))
          : 0;
      const berserkerStrikeSiphon =
        (berserkerMissingRatio > 0 && dmg > 0
          ? Math.max(2, Math.round(dmg * (0.14 * berserkerMissingRatio)))
          : 0) + berserkerUltraLowHpSiphon;
      const mythicStrikeSiphon =
        regionalMythicBonuses.lifestealPct > 0 && dmg > 0
          ? Math.max(2, Math.round(dmg * (regionalMythicBonuses.lifestealPct / 100) * crimsonLifestealBoost))
          : 0;
      const specStrikeSiphon =
        dmg > 0
          ? hasCombatLifesteal
            ? Math.max(2, Math.round(dmg * 0.08))
            : hasSummonLeech && activeSummons.length === 0 && !equippedPet
              ? Math.max(2, Math.round(dmg * 0.06))
              : 0
          : 0;
      const voidHexSiphonHeal =
        ascensionId === 'shadowmancer_void_channeler' && enemyStatuses.includes('cursed')
          ? Math.max(4, Math.round(hero.maxHp * 0.05))
          : 0;
      const voidHexSiphonWard =
        ascensionId === 'shadowmancer_void_channeler' && enemyStatuses.includes('cursed')
          ? scaleHeroWardGainBySuppression(Math.max(4, Math.round(maxHeroWard * 0.07)))
          : 0;
      const totalStrikeHpSiphon =
        bloodMageStrikeSiphon +
        berserkerStrikeSiphon +
        mythicStrikeSiphon +
        specStrikeSiphon +
        voidHexSiphonHeal +
        (dmg > 0 ? affixBonuses.onHitRecovery : 0);
      const healRes = applyHeroHealWithCrimson(heroHp, totalStrikeHpSiphon, heroWard);
      const strikeOverhealWard =
        isBloodMage &&
        ascensionId !== 'blood_mage_crimson_lord' &&
        regionalMythicBonuses.revenantOverhealToWardPct > 0 &&
        heroHp + totalStrikeHpSiphon > hero.maxHp
          ? Math.round(
              (heroHp + totalStrikeHpSiphon - hero.maxHp) *
                (regionalMythicBonuses.revenantOverhealToWardPct / 100)
            )
          : 0;
      const strikeWardGain =
        !isWardForbidden && maxHeroWard > 0
          ? strikeOverhealWard + voidHexSiphonWard
          : 0;
      if (totalStrikeHpSiphon > 0 || strikeWardGain > 0 || healRes.overheal > 0) {
        nextHeroHpAfterStrike = healRes.nextHp;
        nextHeroWardAfterStrike = clampHeroWardForCap(healRes.nextWard + strikeWardGain);
        heroHpRef.current = nextHeroHpAfterStrike;
        heroWardRef.current = nextHeroWardAfterStrike;
        if (totalStrikeHpSiphon > 0) setHeroHp(nextHeroHpAfterStrike);
        if (strikeWardGain > 0 || healRes.overheal > 0) setHeroWard(nextHeroWardAfterStrike);
        if (voidHexSiphonHeal > 0) {
          spawnPopup('hero', `HEX SIPHON +${voidHexSiphonHeal} HP · +${voidHexSiphonWard} WARD`, '#C084FC');
        } else if (healRes.overheal > 0) {
          spawnPopup('hero', `+${healRes.overheal + strikeWardGain} BLOOD-WARD`, '#FB7185');
        } else if (strikeWardGain > 0) {
          spawnPopup(
            'hero',
            totalStrikeHpSiphon > 0
              ? `+${totalStrikeHpSiphon} HP · +${strikeWardGain} WARD`
              : `+${strikeWardGain} WARD`,
            totalStrikeHpSiphon > 0 ? '#FB7185' : '#38BDF8'
          );
        } else {
          spawnPopup('hero', `+${totalStrikeHpSiphon} LIFESTEAL`, '#FB7185');
        }
      }
    }
    if (isCrit && hasCritPackFrenzy) {
      const frenzyRes =
        hero.archetype === 'rogue' ? 1 : Math.max(2, Math.round(maxHeroResource * 0.06));
      setHeroResource((r) => Math.min(maxHeroResource, r + frenzyRes));
      if (activeSummons.length > 0) {
        setActiveSummons((prev) =>
          prev.map((c) => ({ ...c, hp: Math.min(c.maxHp, c.hp + Math.max(4, Math.round(c.maxHp * 0.12))) }))
        );
      }
      spawnPopup('hero', `FRENZY +${frenzyRes} RES`, '#A855F7');
    }

    // Sword-Dancer Soul-Forged Edge: basic martial strike manifests +1 Spirit Blade (up to maxSpiritBlades) & triggers Spirit Blade follow-up slashes
    if (isSwordDancer) {
      if (spiritBladesRef.current < maxSpiritBlades) {
        const nextBlades = syncSpiritBlades(spiritBladesRef.current + 1);
        soundFx.playShehaiManifest();
        spawnPopup('hero', `SPIRIT BLADE (${nextBlades}/${maxSpiritBlades})`, '#38BDF8');
      }
      if (nextEnemyHp > 0 && spiritBladesRef.current > 0) {
        const sdFollow = resolveSwordDancerSpiritBladeFollowUps(
          spiritBladesRef.current,
          nextEnemyHp,
          sdIsUnarmed ? 'Pure Shehai Strike' : 'Sword Strike'
        );
        nextEnemyHp = sdFollow.nextEnemyHp;
      }
    }

    if (nextEnemyHp > 0) {
      const triadRes = advanceAstralTriad([basicElement], nextEnemyHp, 360);
      nextEnemyHp = triadRes.nextEnemyHp;
    }

    if (isCrit && nextEnemyHp > 0) {
      const reactiveCritStrikeRes = fireReactiveLinkedSkill('CRIT', nextEnemyHp, nextEnemyStatusList);
      if (reactiveCritStrikeRes.dmgDealtNow > 0) {
        nextEnemyHp = reactiveCritStrikeRes.nextEnemyHp;
        nextEnemyStatusList = reactiveCritStrikeRes.nextEnemyStatuses;
      }
    }

    setEnemyHp(nextEnemyHp);
    setEnemyStatusList(nextEnemyStatusList);

    const statusLabels = appliedBasicIds.map((id) => STATUS_EFFECT_CATALOG[id].label.toUpperCase());
    const strikeVerb = isReaverFull
      ? 'REAVE 10000% Execution'
      : ascensionId === 'blood_mage_reaver'
        ? 'Reave'
        : hasCrossbowEquipped
          ? boltSynergy?.isActive
            ? boltSynergy.calloutLabel
            : 'Bolt'
          : hasBowEquipped
            ? 'Bow Shot'
            : isSwordDancer && sdIsUnarmed
              ? 'Shehai Strike'
              : 'Strike';
    const rangedNotes: string[] = [];
    if (isRogueRangedProf) rangedNotes.push('+25% Rogue Ranged');
    if (dualWieldInfo.isBowPairedWithQuiver) {
      rangedNotes.push(
        quiverVolleyDmg > 0
          ? `Quiver Volley +${quiverVolleyDmg}`
          : `Quiver ${dualWieldInfo.bowQuiverFollowUpChancePct}%`
      );
    }
    if (quiverSustainRes > 0) rangedNotes.push(`+${quiverSustainRes} Quiver Arrow`);
    if (boltSynergy?.isActive) rangedNotes.push(boltSynergy.synergyTags.join(' · '));
    appendLog({
      kind: 'hero',
      action: `${hero.name} ${strikeVerb}`,
      damage: dmg,
      damageType: basicElement,
      isCrit,
      detail: `${hero.name} ${isReaverFull ? 'unleashes a 10000% REAVE SCYTHE execution (drops to 1 HP, forces Stun, +Status Immunity)' : hasCrossbowEquipped ? 'fires a Bolt' : hasBowEquipped ? 'looses an arrow' : 'strikes'} for ${dmg} damage${isSwordDancer && sdIsUnarmed ? ' (Pure Shehai · INT+DEX)' : isSwordDancer && sdHasSword ? ' (+25% Sword)' : ''}${rangedNotes.length ? ` (${rangedNotes.join(' · ')})` : ''}${isCrit ? ' (Critical!)' : ''}${statusLabels.length ? ` · Inflicted ${statusLabels.join(' & ')}` : ''}${procNotes.length ? ` · Proc ${procNotes.join(' & ')}` : ''}${hasFangsOfDuat ? ' (+Resource Siphon)' : ''}.`,
    });

    addTurnResonanceCharge({
      isCrit,
      hitsWeakness: enemyTemplate.weakness === basicElement,
    });
    resolveEnemyTurn(
      nextHeroHpAfterStrike,
      nextEnemyHp,
      nextEnemyStatusList,
      heroStatusList,
      heroGuardTurns,
      heroEvadeTurns,
      undefined,
      heroStatMods,
      enemyStatMods,
      activeSummons,
      false,
      { ward: nextHeroWardAfterStrike }
    );
  };

  const executeHeroSkill = (skill: SkillDefinition) => {
    if (uiCommandLocked || heroIsStunned) return;
    if (!isBattleAllowedSkill(skill)) return;
    if (skill.minFlowRequired && hero.archetype === 'monk' && monkFlow < skill.minFlowRequired) return;
    if (skill.minSpiritBladesRequired && hero.archetype === 'sword_dancer' && spiritBladesRef.current < skill.minSpiritBladesRequired) return;
    const cost = getSkillCostInHeroResource(skill);
    const hpCost = getSkillHpCostAmount(skill);
    if (heroResource < cost || (hpCost > 0 && heroHp <= hpCost)) return;
    if (coopModeRef.current === 'guest') {
      sendGuestCombatAction({
        actionId: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind: 'skill',
        skillId: skill.id,
      });
      return;
    }

    defendedThisTurnRef.current = false;
    setIsBusy(true);
    const skillTriadElements: ElementType[] = skill.secondaryElement
      ? [skill.element, skill.secondaryElement]
      : [skill.element];
    const astralFreeCastChance =
      ascensionId === 'mage_astral_omnimancer'
        ? (ascensionMasteryBonuses.mechanicPctByOrder[4] ?? 0) / 100
        : 0;
    const mythicFreeCast =
      (cost > 0 || hpCost > 0) &&
      (regionalMythicBonuses.freeSkillChance > 0 || astralFreeCastChance > 0) &&
      Math.random() < Math.min(0.8, regionalMythicBonuses.freeSkillChance + astralFreeCastChance);
    const specFreeCast =
      !mythicFreeCast && (cost > 0 || hpCost > 0) && hasFreeCastChance && Math.random() < 0.2;
    const isFreeCast = mythicFreeCast || specFreeCast;
    let workingResource = heroResource;
    if (cost > 0 && !isFreeCast) {
      workingResource = Math.max(0, heroResource - cost);
      heroResourceRef.current = workingResource;
      setHeroResource(workingResource);
      if (ascensionId === 'mage_astral_omnimancer' && !isWardForbidden && maxHeroWard > 0) {
        const manaLatticeMult = 1 + (ascensionMasteryBonuses.mechanicPctByOrder[2] ?? 0) / 100;
        const manaWardGain = scaleHeroWardGainBySuppression(
          Math.max(2, Math.round(cost * 0.45 * manaLatticeMult))
        );
        const nextManaWard = clampHeroWardForCap(heroWardRef.current + manaWardGain);
        heroWardRef.current = nextManaWard;
        setHeroWard(nextManaWard);
        spawnPopup('hero', `+${manaWardGain} ASTRAL WARD`, '#7DD3FC');
      }
    }
    const linkedRunes = getLinkedSupportRunesForSkill(hero, skill.id);
    const hasEchoingCascadeRune = linkedRunes.some((r) => r.id === 'echoing_cascade');
    const hasSanguineOverloadRune = linkedRunes.some((r) => r.id === 'sanguine_overload');
    const hasVanguardRetaliationRune = linkedRunes.some((r) => r.id === 'vanguard_retaliation');
    const hasSoulTetherRune = linkedRunes.some((r) => r.id === 'soul_tether_link');
    const hasRiftPiercingRune = linkedRunes.some((r) => r.id === 'rift_piercing');

    const sanguineHpSacrifice =
      hasSanguineOverloadRune && !isFreeCast && heroHp - hpCost > 1
        ? Math.min(Math.max(0, heroHp - hpCost - 1), Math.max(1, Math.round((heroHp - hpCost) * 0.08)))
        : 0;
    const voidChannelerRecoilHp =
      ascensionId === 'shadowmancer_void_channeler' && skill.powerMultiplier > 0 && heroHp - hpCost - sanguineHpSacrifice > 1
        ? Math.min(
            Math.max(0, heroHp - hpCost - sanguineHpSacrifice - 1),
            Math.max(1, Math.round(effectiveHeroMaxHp * 0.04))
          )
        : 0;
    const hpAfterCost =
      (hpCost > 0 || sanguineHpSacrifice > 0) && !isFreeCast
        ? Math.max(1, heroHp - hpCost - sanguineHpSacrifice - voidChannelerRecoilHp)
        : Math.max(1, heroHp - voidChannelerRecoilHp);
    heroHpRef.current = hpAfterCost;
    if (hpCost > 0 && !isFreeCast) {
      setHeroHp(hpAfterCost);
      spawnPopup('hero', `-${hpCost} HP PACT`, '#FB7185');
    }
    if (voidChannelerRecoilHp > 0) {
      setHeroHp(hpAfterCost);
      spawnPopup('hero', `-${voidChannelerRecoilHp} VOID RECOIL`, '#C084FC');
    }
    if (sanguineHpSacrifice > 0) {
      setHeroHp(hpAfterCost);
      spawnPopup('hero', `-${sanguineHpSacrifice} SANGUINE OVERLOAD`, '#FB7185');
      if (ascensionId === 'blood_mage_reaver') {
        const sacGain = Math.round(18 * (1 + (ascensionMasteryBonuses.mechanicPctByOrder[1] ?? 0) / 100));
        const nextReave = syncReaveCharge(reaveChargeRef.current + sacGain);
        spawnPopup('hero', `REAVE ${nextReave}%`, '#DC2626');
      }
    }
    if (hasVanguardRetaliationRune) {
      vanguardRetaliationTurnsRef.current = 2;
      spawnPopup('hero', 'VANGUARD PARRY +20% (1T)', '#38BDF8');
    }
    if (hasSoulTetherRune) {
      soulTetherTurnsRef.current = 2;
      spawnPopup('hero', 'SOUL-TETHER LINKED (2T)', '#2DD4BF');
    }
    if (mythicFreeCast) {
      spawnPopup('hero', 'MYTHIC FREE CAST!', '#FDE68A');
      appendLog({
        kind: 'synergy',
        action: 'Mythic Cost Refund',
        detail: `Equipped Mythic relic channels ${skill.name} with zero resource or HP cost!`,
      });
    } else if (specFreeCast) {
      spawnPopup('hero', 'CHRONO REWIND (FREE)!', '#38BDF8');
      appendLog({
        kind: 'hero',
        action: 'Temporal Rewind',
        detail: `Chronomancer rewinds ${skill.name}'s full casting cost!`,
      });
    }
    const nextRecentCasts = [skill.id, ...recentCastIds.filter((id) => id !== skill.id)].slice(0, 3);
    setRecentCastIds(nextRecentCasts);
    onRecentCastsChange?.(nextRecentCasts);

    const isSwordDancerHero = hero.archetype === 'sword_dancer';
    const heroSkillVfx = classifySkillVfx(skill, {
      archetype: hero.archetype,
      ascensionId,
      hasBowEquipped,
      hasCrossbowEquipped,
      monkIsUnarmed,
      monkHasQuarterstaff,
      isSwordDancer: isSwordDancerHero,
    });
    const skillCastVfxMeta = {
      variant: heroSkillVfx.variant,
      secondaryElement: skill.secondaryElement,
      hitCount: heroSkillVfx.hitCount,
    };

    const isDruidPrimalAspectCast =
      ascensionId === 'warden_druid' &&
      (Boolean(skill.summon) || Boolean(skill.packCommand) || Boolean(skill.pactSacrifice));

    // Handle Summon Companion state updates strictly for summoning spells (`skill.summon`)
    let nextSummons = [...activeSummons];
    let summonSummaryNote = '';
    let worldTreeSummonHeal = 0;
    if (isDruidPrimalAspectCast) {
      const surgeWard = Math.max(6, Math.round(maxHeroWard * (combatDruidFormRef.current === 'bear' ? 0.28 : 0.18)));
      const nextW = clampHeroWardForCap(heroWardRef.current + surgeWard);
      heroWardRef.current = nextW;
      setHeroWard(nextW);
      if ((skill.healPct ?? 0) > 0 || (skill.packCommand?.healSummonsPct ?? 0) > 0) {
        const aspectHeal = Math.max(6, Math.round(effectiveHeroMaxHp * 0.1));
        const aspectHealRes = applyHeroHealWithCrimson(heroHpRef.current, aspectHeal, nextW);
        heroHpRef.current = aspectHealRes.nextHp;
        heroWardRef.current = aspectHealRes.nextWard;
        setHeroHp(aspectHealRes.nextHp);
        setHeroWard(aspectHealRes.nextWard);
        spawnPopup('hero', `PRIMAL ASPECT +${aspectHeal} HP · +${surgeWard} WARD`, '#F59E0B');
      } else {
        spawnPopup('hero', `PRIMAL ASPECT +${surgeWard} WARD`, '#F59E0B');
      }
    } else if (skill.summon) {
      const res = applySummonFromSpec(skill.summon, nextSummons);
      nextSummons = res.nextSummons;
      summonSummaryNote = res.summaryText;
      worldTreeSummonHeal = res.worldTreeHeal;
      setActiveSummons(nextSummons);
    } else if (skill.packCommand?.healSummonsPct && nextSummons.length > 0) {
      const healFrac = skill.packCommand.healSummonsPct;
      nextSummons = nextSummons.map((c) => ({
        ...c,
        hp: Math.min(c.maxHp, c.hp + Math.max(5, Math.round(c.maxHp * healFrac))),
      }));
      setActiveSummons(nextSummons);
      summonSummaryNote = `heals Companions +${Math.round(healFrac * 100)}% HP`;
    }

    // Pure self-buff, summon, enemy-debuff, or restorative skills & spells (summon or powerMultiplier <= 0)
    if (!isDruidPrimalAspectCast && (skill.summon || skill.powerMultiplier <= 0)) {
      const bloodEffectMult =
        hero.archetype === 'blood_mage' && skill.element === 'blood'
          ? 1 + (lineageProf.bloodMagicBonusPct ?? 25) / 100
          : 1.0;
      const pct =
        skill.healPct ??
        (skill.selfBuff === 'ironwall' ? 0.14 : skill.selfBuff === 'eclipse_ward' ? 0.12 : 0);
      const isWardSkill = skill.selfBuff === 'ironwall' || skill.selfBuff === 'eclipse_ward';
      const baseSkillHeal = pct > 0 ? Math.max(10, Math.round(hero.maxHp * pct * bloodEffectMult)) : 0;
      const wardScaledHeal = isWardSkill
        ? Math.round(baseSkillHeal * lineageProf.wardPotencyMultiplier)
        : baseSkillHeal;
      const paragonUtilityHp = hasParagonMastery ? Math.max(4, Math.round(hero.maxHp * 0.06)) : 0;
      const utilCrimsonBoost = ascensionId === 'blood_mage_crimson_lord' ? 1.25 : 1;
      const rawHealAmt = wardScaledHeal + worldTreeSummonHeal + paragonUtilityHp;
      const healAmt = rawHealAmt > 0 ? Math.round(rawHealAmt * utilCrimsonBoost) : 0;
      const utilHealRes = applyHeroHealWithCrimson(hpAfterCost, healAmt, heroWardRef.current);
      let nextHp = healAmt > 0 ? utilHealRes.nextHp : hpAfterCost;
      if (healAmt > 0 || utilHealRes.overheal > 0) {
        heroHpRef.current = nextHp;
        setHeroHp(nextHp);
      }

      let nextGuard = heroGuardTurns;
      let nextWard = utilHealRes.nextWard;
      if (utilHealRes.overheal > 0) {
        heroWardRef.current = nextWard;
        setHeroWard(nextWard);
        spawnPopup('hero', `+${utilHealRes.overheal} BLOOD-WARD`, '#FB7185');
      }
      let nextEvade = heroEvadeTurns;
      let nextWindDodge = windDodgeTurns;
      let nextWardAbsorbPct = wardSpellTurns > 0 ? wardSpellAbsorbPct : 0;
      let nextWardAbsorbTurns = wardSpellTurns;
      let wardSpellNote = '';
      let resolvedHeroStatusList = [...heroStatusList];
      const skillWardGain =
        !isWardForbidden && maxHeroWard > 0 && skill.wardGainPct
          ? Math.round(
              maxHeroWard *
                skill.wardGainPct *
                (hero.archetype === 'blood_mage' ? 1.25 : 1)
            )
          : 0;
      const sdIntWardGain =
        !isWardForbidden && maxHeroWard > 0 && skill.wardOnIntScale
          ? Math.round(
              effectiveHeroStats.mag *
                skill.wardOnIntScale *
                (skill.wardBonusIfSpiritBladePct && spiritBladesRef.current > 0
                  ? 1 + skill.wardBonusIfSpiritBladePct / 100
                  : 1) *
                lineageProf.wardPotencyMultiplier
            )
          : 0;
      const guardWardGain = !isWardForbidden && maxHeroWard > 0 && isWardSkill ? Math.round(maxHeroWard * 0.35) : 0;
      const specCastWardGain =
        !isWardForbidden && maxHeroWard > 0
          ? hasGuardianPact
            ? Math.round(maxHeroWard * 0.1)
            : hasParagonMastery
              ? Math.round(maxHeroWard * 0.06)
              : 0
          : 0;
      const totalWardGain = skillWardGain + guardWardGain + sdIntWardGain + specCastWardGain;
      lastCombatActionRef.current = 'skill';
      if (isWardSkill && !isWardForbidden) {
        nextGuard = 2;
        setHeroGuardTurns(2);
      }
      if (!isWardForbidden && skill.wardDamageAbsorbPct && skill.wardDamageAbsorbPct > 0) {
        nextWardAbsorbPct = skill.wardDamageAbsorbPct;
        if (skill.channeledWardTurns && skill.channeledWardTurns > 1) {
          nextWardAbsorbTurns = 1;
          channeledWardTurnsRef.current = skill.channeledWardTurns;
          channeledWardTotalRef.current = skill.channeledWardTurns;
          channeledWardAbsorbPctRef.current = skill.wardDamageAbsorbPct;
          channeledWardGainPctRef.current = skill.wardGainPct ?? 0;
          channeledWardSkillNameRef.current = skill.name;
          setChanneledWardRemaining(skill.channeledWardTurns);
          setChanneledWardTotal(skill.channeledWardTurns);
          wardSpellNote = `channels ${skill.wardDamageAbsorbPct}% Ward (${skill.channeledWardTurns}T)`;
          spawnPopup('hero', `CHANNEL ${skill.wardDamageAbsorbPct}% WARD (1/${skill.channeledWardTurns})`, '#7DD3FC');
        } else {
          nextWardAbsorbTurns = skill.wardDurationTurns ?? 2;
          wardSpellNote = `raises ${skill.wardDamageAbsorbPct}% Ward (${nextWardAbsorbTurns}T)`;
          spawnPopup('hero', `WARD -${skill.wardDamageAbsorbPct}% DMG (${nextWardAbsorbTurns}T)`, '#7DD3FC');
        }
        wardSpellAbsorbPctRef.current = nextWardAbsorbPct;
        wardSpellTurnsRef.current = nextWardAbsorbTurns;
        setWardSpellAbsorbPct(nextWardAbsorbPct);
        setWardSpellTurns(nextWardAbsorbTurns);
      }
      if (!isWardForbidden && totalWardGain > 0) {
        const suppressedUtilWardGain = scaleHeroWardGainBySuppression(totalWardGain);
        nextWard = clampHeroWardForCap(nextWard + suppressedUtilWardGain);
        heroWardRef.current = nextWard;
        setHeroWard(nextWard);
      }
      if (skill.eclipseWardExplosionScale) {
        const expAmt = Math.round(effectiveHeroStats.mag * skill.eclipseWardExplosionScale);
        eclipseWardExplosionAmtRef.current = expAmt;
        setEclipseWardExplosionAmt(expAmt);
      }
      if (
        skill.selfBuff === 'shadow_evade' ||
        skill.selfBuff === 'wind_veil' ||
        skill.element === 'wind' ||
        skill.secondaryElement === 'wind'
      ) {
        nextEvade = Math.max(nextEvade, 2);
        setHeroEvadeTurns(nextEvade);
      }
      if (
        skill.selfBuff === 'wind_veil' ||
        skill.element === 'wind' ||
        skill.secondaryElement === 'wind'
      ) {
        nextWindDodge = Math.max(nextWindDodge, 2);
        setWindDodgeTurns(nextWindDodge);
      }
      const utilityManaGain =
        (skill.selfBuff === 'eclipse_ward' && hero.archetype !== 'rogue' && hero.archetype !== 'blood_mage' ? 20 : 0) +
        (skill.manaRestoreFlat ?? 0) +
        (skill.manaDrainAmt ?? 0);
      if (utilityManaGain > 0) {
        const nextRes = Math.min(maxHeroResource, workingResource + utilityManaGain);
        workingResource = nextRes;
        heroResourceRef.current = nextRes;
        setHeroResource(nextRes);
      }

      // Apply stat modifiers (Hero buffs & Enemy debuffs; Rogue Hex Potency boosts enemy debuffs)
      let nextHeroMods = [...heroStatMods];
      let nextEnemyMods = [...enemyStatMods];
      const selfModNotes: string[] = [];
      const enemyModNotes: string[] = [];

      if (skill.cleanseDebuffs === 'all') {
        resolvedHeroStatusList = [];
        setHeroStatusList([]);
        nextHeroMods = nextHeroMods.filter((m) => m.direction === 'up');
        setHeroEchoSilencedTurns(0);
        if (heroDoomHexTurnsRef.current > 0) {
          syncHeroDoomHexTurns(0);
          spawnPopup('hero', 'DOOM HEX PURGED!', '#2DD4BF');
        }
        if (heroArmorFractureStacksRef.current > 0) {
          syncHeroArmorFracture(0);
          spawnPopup('hero', 'ARMOR FRACTURE CLEARED!', '#38BDF8');
        }
        if (heroExposedTurnsRef.current > 0) {
          syncHeroExposedTurns(0);
        }
        selfModNotes.push('All Debuffs, Doom Hex & Fracture Cleansed');
      } else if (typeof skill.cleanseDebuffs === 'number' && skill.cleanseDebuffs > 0) {
        let remainingCleanse = skill.cleanseDebuffs;
        if (heroDoomHexTurnsRef.current > 0 && remainingCleanse > 0) {
          syncHeroDoomHexTurns(0);
          remainingCleanse--;
          spawnPopup('hero', 'DOOM HEX CLEANSED!', '#2DD4BF');
        }
        if (heroArmorFractureStacksRef.current > 0 && remainingCleanse > 0) {
          syncHeroArmorFracture(Math.max(0, heroArmorFractureStacksRef.current - 2));
          remainingCleanse--;
          spawnPopup('hero', 'FRACTURE CLEANSED!', '#38BDF8');
        }
        if (heroExposedTurnsRef.current > 0 && remainingCleanse > 0) {
          syncHeroExposedTurns(0);
          remainingCleanse--;
        }
        if (resolvedHeroStatusList.length > 0 && remainingCleanse > 0) {
          const take = Math.min(remainingCleanse, resolvedHeroStatusList.length);
          resolvedHeroStatusList = resolvedHeroStatusList.slice(take);
          setHeroStatusList(resolvedHeroStatusList);
          remainingCleanse -= take;
        }
        if (remainingCleanse > 0) {
          nextHeroMods = nextHeroMods.filter((m) => {
            if (m.direction === 'down' && remainingCleanse > 0) {
              remainingCleanse--;
              return false;
            }
            return true;
          });
        }
        selfModNotes.push(`Cleansed ${skill.cleanseDebuffs} Debuff`);
      }

      if (skill.spiritBladeGain && hero.archetype === 'sword_dancer') {
        const nextBlades = syncSpiritBlades(spiritBladesRef.current + skill.spiritBladeGain);
        soundFx.playShehaiManifest();
        selfModNotes.push(`Spirit Blades ${nextBlades}/${maxSpiritBlades}`);
      }
      if (skill.tempEvasionBonusPct && hero.archetype === 'sword_dancer') {
        const eTurns = skill.tempEvasionTurns ?? 1;
        sdEvasionPctRef.current = skill.tempEvasionBonusPct;
        sdEvasionTurnsRef.current = eTurns;
        setSdEvasionPct(skill.tempEvasionBonusPct);
        setSdEvasionTurns(eTurns);
        selfModNotes.push(`+${skill.tempEvasionBonusPct}% Dodge (${eTurns}T)`);
      }
      if (skill.tempDamageMitigationPct && hero.archetype === 'sword_dancer') {
        sdDamageMitigationPctRef.current = skill.tempDamageMitigationPct;
        setSdDamageMitigationPct(skill.tempDamageMitigationPct);
        selfModNotes.push(`-${skill.tempDamageMitigationPct}% DMG Taken`);
      }
      if (skill.id === 'sd_blade_shield' && hero.archetype === 'sword_dancer') {
        bladeShieldActiveRef.current = true;
        setBladeShieldActive(true);
        selfModNotes.push('Blade Shield (-50% Next Hit)');
      }
      if (skill.spellReflectPct && hero.archetype === 'sword_dancer') {
        skyMirrorReflectTurnsRef.current = 2;
        setSkyMirrorReflectTurns(2);
        selfModNotes.push(`Reflect ${skill.spellReflectPct}% Spell DMG (2T)`);
      }
      if (skill.damageReflectPct && hero.archetype === 'sword_dancer') {
        const rTurns = skill.damageReflectTurns ?? 1;
        sdDamageReflectPctRef.current = skill.damageReflectPct;
        sdDamageReflectTurnsRef.current = rTurns;
        setSdDamageReflectPct(skill.damageReflectPct);
        setSdDamageReflectTurns(rTurns);
        selfModNotes.push(`Reflect ${skill.damageReflectPct}% DMG (${rTurns}T)`);
      }
      if (skill.guaranteedCritNextAttack) {
        setGuaranteedCritNext(true);
        selfModNotes.push('Next Attack Guaranteed Crit');
      }
      if (skill.grantSpiritBladeBuff && hero.archetype === 'sword_dancer') {
        if (skill.grantSpiritBladeBuff === 'blade_orbit') {
          bladeOrbitTurnsRef.current = 2;
          setBladeOrbitTurns(2);
          selfModNotes.push('Blade Orbit (+10%/Blade Mitigation, 2T)');
        } else if (skill.grantSpiritBladeBuff === 'blade_hymn') {
          bladeHymnTurnsRef.current = 3;
          setBladeHymnTurns(3);
          selfModNotes.push('Blade Hymn (+15% Spirit Blade DMG, 3T)');
        } else if (skill.grantSpiritBladeBuff === 'star_edge') {
          starEdgeTurnsRef.current = 3;
          setStarEdgeTurns(3);
          selfModNotes.push('Star Edge (+25% Sword/Shehai DMG, 3T)');
        } else if (skill.grantSpiritBladeBuff === 'soul_awakening') {
          soulAwakeningTurnsRef.current = 3;
          setSoulAwakeningTurns(3);
          selfModNotes.push('Soul Awakening (+35% Sword/Shehai DMG, 3T)');
        } else if (skill.grantSpiritBladeBuff === 'astral_reign') {
          astralReignTurnsRef.current = 3;
          setAstralReignTurns(3);
          selfModNotes.push('Astral Reign (2× Spirit Blade & Armor Break, 3T)');
        }
      }
      if (skill.enemyAccuracyPenaltyPct) {
        const accTurns = skill.enemyAccuracyPenaltyTurns ?? 1;
        enemyAccPenaltyPctRef.current = skill.enemyAccuracyPenaltyPct;
        enemyAccPenaltyTurnsRef.current = accTurns;
        setEnemyAccPenaltyPct(skill.enemyAccuracyPenaltyPct);
        setEnemyAccPenaltyTurns(accTurns);
        enemyModNotes.push(`-${skill.enemyAccuracyPenaltyPct}% Accuracy (${accTurns}T)`);
      }

      const effectiveHexPct =
        lineageProf.hexPotencyBonusPct +
        (hero.archetype === 'shadowmancer' && hero.tier >= 4 ? 15 : 0);

      if (skill.statModifiers) {
        for (const mod of skill.statModifiers) {
          const chance = mod.chance ?? 1;
          if (mod.target === 'self') {
            if (Math.random() <= chance) {
              nextHeroMods = upsertStatModifier(nextHeroMods, mod);
              selfModNotes.push(formatStatModifierBadgeText(mod));
            }
          } else {
            const enemyChance = Math.max(0.35, chance * (1 - levelGapMods.statusResistPenalty * 0.5));
            if (Math.random() <= enemyChance) {
              const boostedMod =
                effectiveHexPct > 0
                  ? { ...mod, pct: Math.round(mod.pct * (1 + effectiveHexPct / 100)) }
                  : mod;
              nextEnemyMods = upsertStatModifier(nextEnemyMods, boostedMod);
              enemyModNotes.push(formatStatModifierBadgeText(boostedMod));
            }
          }
        }
      }
      setHeroStatMods(nextHeroMods);
      setEnemyStatMods(nextEnemyMods);

      // Apply status afflictions if present on non-damaging spells/skills
      let nextEnemyStatuses = [...enemyStatusList];
      const appliedStatuses: string[] = [];
      const appliedUtilityStatusIds: StatusEffectId[] = [];
      const resistFactor = 1 - levelGapMods.statusResistPenalty;
      const statusBonus = lineageProf.statusChanceBonusPct / 100;
      const skillStatusOpts = { ignoresStunResistance: Boolean(skill.ignoresStunResistance) };
      if (
        skill.appliesStatus &&
        Math.random() < Math.min(1, (skill.statusChance ?? 1) + statusBonus) * resistFactor
      ) {
        const nextAfterPrimary = applyEnemyStatus(
          nextEnemyStatuses,
          skill.appliesStatus,
          undefined,
          skillStatusOpts
        );
        if (nextAfterPrimary !== nextEnemyStatuses) {
          nextEnemyStatuses = nextAfterPrimary;
          appliedStatuses.push(STATUS_EFFECT_CATALOG[skill.appliesStatus].label.toUpperCase());
          appliedUtilityStatusIds.push(skill.appliesStatus);
        }
      }
      if (
        skill.secondaryStatus &&
        Math.random() < Math.min(1, skill.secondaryStatus.chance + statusBonus) * resistFactor
      ) {
        const nextAfterSecondary = applyEnemyStatus(
          nextEnemyStatuses,
          skill.secondaryStatus.id,
          undefined,
          skillStatusOpts
        );
        if (nextAfterSecondary !== nextEnemyStatuses) {
          nextEnemyStatuses = nextAfterSecondary;
          appliedStatuses.push(STATUS_EFFECT_CATALOG[skill.secondaryStatus.id].label.toUpperCase());
          if (!appliedUtilityStatusIds.includes(skill.secondaryStatus.id)) {
            appliedUtilityStatusIds.push(skill.secondaryStatus.id);
          }
        }
      }
      setEnemyStatusList(nextEnemyStatuses);

      soundFx.playObelisk();
      const hasSelfFocus =
        Boolean(skill.summon) ||
        selfModNotes.length > 0 ||
        healAmt > 0 ||
        totalWardGain > 0 ||
        utilityManaGain > 0 ||
        Boolean(skill.selfBuff);
      const hasEnemyFocus = enemyModNotes.length > 0 || appliedStatuses.length > 0;
      const fxKind =
        skill.summon || skill.skillKind === 'spell'
          ? 'magic-cast'
          : hasSelfFocus
            ? 'guard'
            : 'physical-attack';
      const selfFxColor = skill.summon
        ? '#14B8A6'
        : totalWardGain > 0 || skill.selfBuff
          ? '#38BDF8'
          : selfModNotes.length > 0 || utilityManaGain > 0
            ? '#F59E0B'
            : '#10B981';
      const enemyFxColor = skill.element ? ELEMENT_VISUALS[skill.element].accentHex : '#C084FC';

      if (hasSelfFocus) {
        const selfCastArchetype: CastAuraArchetype = skill.summon
          ? 'summon'
          : Boolean(skill.selfBuff) || totalWardGain > 0
            ? 'ward'
            : healAmt > 0
              ? 'heal'
              : 'buff';
        const selfCastAnimKind: CombatUnitAnimKind =
          selfCastArchetype === 'summon'
            ? 'ritual-cast'
            : fxKind === 'guard' || selfCastArchetype === 'heal' || selfCastArchetype === 'ward' || selfCastArchetype === 'buff'
              ? 'sanctuary-cast'
              : 'magic-cast';
        triggerHeroAnim(selfCastAnimKind, selfFxColor, selfCastAnimKind === 'ritual-cast' ? 740 : 660);
        spawnCastFx('hero', selfCastArchetype, skill.element ?? 'astral', selfFxColor, skillCastVfxMeta);
        spawnCombatFx('hero', 'status', selfFxColor, skill.element ?? 'astral', undefined, 0, skillCastVfxMeta);
        const heroPopupText = skill.summon
          ? `SUMMON ${skill.summon.name.toUpperCase()}`
          : utilityManaGain > 0 && selfModNotes.length === 0 && healAmt === 0 && totalWardGain === 0
            ? `+${utilityManaGain} MANA`
            : totalWardGain > 0 && healAmt === 0 && selfModNotes.length === 0
              ? `+${totalWardGain} WARD`
              : selfModNotes.length > 0
                ? `${healAmt > 0 ? `+${healAmt} HP · ` : ''}${utilityManaGain > 0 ? `+${utilityManaGain} MP · ` : ''}${selfModNotes[0]}`
                : skill.selfBuff === 'shadow_evade' || skill.selfBuff === 'wind_veil'
                  ? `+${healAmt} EVADE`
                  : skill.selfBuff
                    ? `+${healAmt} GUARD`
                    : `+${healAmt} HP`;
        spawnPopup('hero', heroPopupText, selfFxColor);
      } else {
        triggerHeroAnim(skill.skillKind === 'spell' ? 'hex-cast' : 'martial-skill', enemyFxColor, 600);
        spawnCastFx(
          'hero',
          skill.skillKind === 'spell' ? 'debuff' : 'martial',
          skill.element ?? 'curse',
          enemyFxColor,
          skillCastVfxMeta
        );
      }

      if (hasEnemyFocus) {
        scheduleTurnStep(() => {
          spawnProjectileFx('to-enemy', skill.element, enemyFxColor, skillCastVfxMeta);
        }, 95);
        scheduleTurnStep(() => {
          triggerEnemyAnim('status-tick', enemyFxColor, 500);
          const utilityPopups: FloatingPopupFeedback[] = [];
          for (const note of enemyModNotes) {
            utilityPopups.push({ text: note, color: enemyFxColor, popupKind: 'status' });
          }
          for (const stId of appliedUtilityStatusIds) {
            utilityPopups.push({
              text: STATUS_EFFECT_CATALOG[stId].label.toUpperCase(),
              color: STATUS_EFFECT_CATALOG[stId].colorHex,
              popupKind: 'status',
              statusIds: [stId],
            });
          }
          if (utilityPopups.length === 0) {
            utilityPopups.push({ text: 'WEAKENED', color: enemyFxColor, popupKind: 'status' });
          }
          spawnCombatFx('enemy', 'status', enemyFxColor, skill.element, utilityPopups, 0, skillCastVfxMeta);
        }, hasSelfFocus ? 280 : 220);
      }

      if (hero.archetype === 'shadowmancer' && regionalMythicBonuses.shadowmancerBonusComboPerSkill > 0) {
        setShadowComboStacks((c) => Math.min(5, c + regionalMythicBonuses.shadowmancerBonusComboPerSkill));
        selfModNotes.push(`+${regionalMythicBonuses.shadowmancerBonusComboPerSkill} Combo`);
      }
      const wardPctDisplay = Math.round(Math.min(0.85, 0.45 * lineageProf.wardPotencyMultiplier) * 100);
      const detailParts: string[] = [];
      if (hpCost > 0) detailParts.push(`sacrifices ${hpCost} HP`);
      if (summonSummaryNote) detailParts.push(summonSummaryNote);
      if (healAmt > 0) detailParts.push(`restores +${healAmt} HP`);
      if (wardSpellNote) detailParts.push(wardSpellNote);
      if (totalWardGain > 0) detailParts.push(`fortifies +${totalWardGain} Ward`);
      if (utilityManaGain > 0) detailParts.push(`restores +${utilityManaGain} Mana`);
      if (nextGuard > heroGuardTurns) detailParts.push(`activates Guard (-${wardPctDisplay}% DMG, 2T)`);
      if (nextEvade > heroEvadeTurns) detailParts.push(skill.selfBuff === 'wind_veil' ? 'gains Wind Veil (+Dodge 2T)' : 'gains Shadow Evade (2T)');
      if (selfModNotes.length > 0) detailParts.push(`Hero gains ${selfModNotes.join(', ')}`);
      if (enemyModNotes.length > 0) detailParts.push(`inflicts ${enemyModNotes.join(', ')} on ${enemyTemplate.name}`);
      if (appliedStatuses.length > 0) detailParts.push(`applies ${appliedStatuses.join(' & ')}`);

      appendLog({
        kind: hasEnemyFocus && !hasSelfFocus ? 'status' : 'hero',
        action: skill.name,
        heal: healAmt > 0 ? healAmt : undefined,
        detail: `${hero.name} uses ${skill.name}: ${detailParts.join(' · ')}.`,
      });
      addTurnResonanceCharge({});
      let utilEnemyHp = enemyHp;
      const stagUtil = triggerSpiritWardenStagFollow(
        utilEnemyHp,
        nextHp,
        nextWard,
        nextSummons,
        skill.name
      );
      utilEnemyHp = stagUtil.nextEnemyHp;
      nextHp = stagUtil.nextHeroHp;
      nextWard = stagUtil.nextHeroWard;
      if (utilEnemyHp > 0 && (skill.skillKind === 'spell' || skillTriadElements.some((el) => el !== 'physical'))) {
        const utilTriad = advanceAstralTriad(skillTriadElements, utilEnemyHp, 220);
        utilEnemyHp = utilTriad.nextEnemyHp;
      }
      if (utilEnemyHp !== enemyHp) {
        setEnemyHp(utilEnemyHp);
      }
      resolveEnemyTurn(
        nextHp,
        utilEnemyHp,
        nextEnemyStatuses,
        resolvedHeroStatusList,
        nextGuard,
        nextEvade,
        660,
        nextHeroMods,
        nextEnemyMods,
        nextSummons,
        false,
        {
          ward: nextWard,
          windDodgeTurns: nextWindDodge,
          ...(skill.wardDamageAbsorbPct
            ? { wardAbsorbPct: nextWardAbsorbPct, wardAbsorbTurns: nextWardAbsorbTurns }
            : {}),
        }
      );
      return;
    }

    const isMagicSkill =
      skill.skillKind === 'spell' ||
      skill.element === 'fire' ||
      skill.element === 'water' ||
      skill.element === 'storm' ||
      skill.element === 'wind' ||
      skill.element === 'blood' ||
      skill.element === 'curse' ||
      skill.element === 'astral';
    const skillElColor = ELEMENT_VISUALS[skill.element].accentHex;
    const isHexSkill =
      heroSkillVfx.variant === 'hex_malediction' ||
      (isMagicSkill && (skill.element === 'curse' || skill.appliesStatus === 'cursed'));
    const isGrandRitualSkill =
      heroSkillVfx.variant === 'convergence_ult' ||
      heroSkillVfx.variant === 'sky_bombard' ||
      (isMagicSkill && (skill.resourceCost >= 28 || skill.tierUnlock >= 6 || skill.powerMultiplier >= 2.2));
    const skillCastAnimKind: CombatUnitAnimKind =
      isGrandRitualSkill
        ? 'ritual-cast'
        : isHexSkill
          ? 'hex-cast'
          : isMagicSkill
            ? 'magic-cast'
            : 'martial-skill';
    triggerHeroAnim(
      skillCastAnimKind,
      skillElColor,
      isGrandRitualSkill ? 740 : isMagicSkill ? 640 : 540
    );
    spawnCastFx(
      'hero',
      isGrandRitualSkill ? 'synergy' : isHexSkill ? 'debuff' : isMagicSkill ? 'spell' : 'martial',
      skill.element,
      skillElColor,
      skillCastVfxMeta
    );

    // Weather, Blind & Hades Phase 2 accuracy check for offensive skills
    const skillStunnedTarget = enemyStatuses.includes('stunned');
    const heroSkillBlinded = heroStatuses.includes('blind');
    const hadesPhase2SkillEvade =
      enemyTemplate.id === 'hades_underworld_boss' &&
      activeBossPhase?.phase === 2 &&
      !skillStunnedTarget &&
      skill.id !== 'mirror_execution' &&
      Math.random() < 0.25;
    if (
      !rollWeatherAccuracyHit(activeWeather, skillStunnedTarget, skill.id === 'mirror_execution') ||
      (heroSkillBlinded && !skillStunnedTarget && skill.id !== 'mirror_execution' && Math.random() < 0.22) ||
      hadesPhase2SkillEvade
    ) {
      let nextEvade = heroEvadeTurns;
      let nextWindDodge = windDodgeTurns;
      if (
        skill.selfBuff === 'shadow_evade' ||
        skill.selfBuff === 'wind_veil' ||
        skill.element === 'wind' ||
        skill.secondaryElement === 'wind'
      ) {
        nextEvade = Math.max(nextEvade, 2);
        setHeroEvadeTurns(nextEvade);
      }
      if (
        skill.selfBuff === 'wind_veil' ||
        skill.element === 'wind' ||
        skill.secondaryElement === 'wind'
      ) {
        nextWindDodge = Math.max(nextWindDodge, 2);
        setWindDodgeTurns(nextWindDodge);
      }
      spawnPopup(
        'enemy',
        hadesPhase2SkillEvade
          ? 'HELM OF DARKNESS · EVADED!'
          : heroSkillBlinded
            ? 'BLIND · MISS!'
            : `MISS (${activeWeather.shortTag})`,
        hadesPhase2SkillEvade ? '#C084FC' : heroSkillBlinded ? '#CBD5E1' : activeWeather.accentHex
      );
      appendLog({
        kind: 'status',
        action: hadesPhase2SkillEvade ? 'Helm of Darkness' : `${skill.name} Missed`,
        detail: hadesPhase2SkillEvade
          ? `${enemyTemplate.name} shifts inside the Helm of Darkness and evades ${skill.name}!`
          : `${hero.name}'s ${skill.name} misses${heroSkillBlinded ? ' due to Blind' : ` in the ${activeWeather.name}`}!`,
      });
      addTurnResonanceCharge({});
      resolveEnemyTurn(
        hpAfterCost,
        enemyHp,
        enemyStatusList,
        heroStatusList,
        heroGuardTurns,
        nextEvade,
        660,
        heroStatMods,
        enemyStatMods,
        activeSummons,
        false,
        { windDodgeTurns: nextWindDodge }
      );
      return;
    }

    const usesMagicStat =
      skill.skillKind === 'spell' ||
      (skill.skillKind !== 'skill' &&
        (skill.element === 'fire' ||
          skill.element === 'water' ||
          skill.element === 'storm' ||
          skill.element === 'wind' ||
          skill.element === 'blood' ||
          skill.element === 'curse' ||
          skill.element === 'astral')) ||
      skill.element === 'astral' ||
      skill.element === 'blood' ||
      skill.element === 'curse';
    const isAstralMonk = ascensionId === 'monk_astral';
    const isAstralSd = ascensionId === 'sword_dancer_astral';
    const offensiveStat =
      ascensionId === 'mage_shadow_weaver'
        ? effectiveHeroStats.mag + Math.round(effectiveHeroStats.spd * 0.65)
        : isAstralMonk
          ? effectiveHeroStats.mag
          : isAstralSd
            ? effectiveHeroStats.mag + Math.round(workingResource * 0.55)
            : skill.scalesOffDexPlusInt
              ? effectiveHeroStats.spd + effectiveHeroStats.mag
              : skill.scalesOffDexPlusHalfInt
                ? sdIsUnarmed
                  ? effectiveHeroStats.spd + effectiveHeroStats.mag
                  : effectiveHeroStats.spd + Math.round(effectiveHeroStats.mag * 0.5)
                : skill.scalesOffIntRanged || skill.triggersSpiritBladeSlashCount
                  ? effectiveHeroStats.mag
                  : hero.archetype === 'sword_dancer' && sdIsUnarmed
                    ? effectiveHeroStats.mag + effectiveHeroStats.spd
                    : usesMagicStat
                      ? Math.max(effectiveHeroStats.mag, effectiveHeroStats.atk * 0.9)
                      : effectiveHeroStats.atk;

    const baseSkillElements: ElementType[] = skill.secondaryElement
      ? [skill.element, skill.secondaryElement]
      : [skill.element];
    const skillElements: ElementType[] =
      isAstralSd && !baseSkillElements.includes('astral')
        ? [...baseSkillElements, 'astral']
        : baseSkillElements;

    const previewReactionPrimary = checkSynergyReaction(enemyStatuses, skill.element);
    const previewReactionSecondary = skill.secondaryElement
      ? checkSynergyReaction(
          previewReactionPrimary && previewReactionPrimary.consumesStatus !== false
            ? enemyStatuses.filter((s) => s !== previewReactionPrimary.requiredStatus)
            : enemyStatuses,
          skill.secondaryElement
        )
      : null;
    const previewReaction = previewReactionPrimary ?? previewReactionSecondary;

    const effectivePower = isDruidPrimalAspectCast
      ? skill.powerMultiplier > 0
        ? Math.max(1.85, skill.powerMultiplier * 1.45)
        : 1.95 + Math.min(10, skill.tierUnlock ?? 1) * 0.22
      : skill.powerMultiplier;
    const combosUsed = shadowComboStacks;
    const enemyIsDebuffed =
      enemyStatuses.includes('cursed') || enemyStatMods.some((m) => m.direction === 'down');

    const bladesBeforeSkill = spiritBladesRef.current;
    let activeBladesForSlashSkill = bladesBeforeSkill;
    if (skill.triggersSpiritBladeSlashCount && skill.spiritBladeGain && hero.archetype === 'sword_dancer') {
      activeBladesForSlashSkill = syncSpiritBlades(activeBladesForSlashSkill + skill.spiritBladeGain);
      soundFx.playShehaiManifest();
      spawnPopup('hero', `SPIRIT BLADE (${activeBladesForSlashSkill}/${maxSpiritBlades})`, '#38BDF8');
    }
    if (skill.consumesSpiritBlades && hero.archetype === 'sword_dancer') {
      if (skill.consumesSpiritBlades === 'all') {
        syncSpiritBlades(0);
      } else {
        syncSpiritBlades(Math.max(0, bladesBeforeSkill - skill.consumesSpiritBlades));
      }
    }

    const isMonkMartialSkill =
      hero.archetype === 'monk' && (skill.skillKind === 'skill' || skill.archetype === 'monk');
    const tigerBonusClawHit =
      isMonkMartialSkill &&
      (ascensionId === 'monk_eight_limb'
        ? activeMonkStancesRef.current.includes('tiger')
        : monkStance === 'tiger') &&
      !skill.consumesFlow;
    const baseHits = skill.triggersSpiritBladeSlashCount
      ? Math.max(1, activeBladesForSlashSkill * skill.triggersSpiritBladeSlashCount)
      : Math.max(1, skill.hitCount ?? 1);
    const totalHits = tigerBonusClawHit ? baseHits + 1 : baseHits;
    const isTempestMultiHit =
      hero.archetype === 'monk' &&
      monkMastery === 'tempest_striker' &&
      totalHits > 1 &&
      (monkIsUnarmed || monkHasQuarterstaff);
    const tempestCritChance = isTempestMultiHit ? 15 : 0;
    const tempestCritDmgBonus = isTempestMultiHit ? 0.25 : 0;

    const usedGuaranteedCrit = guaranteedCritNext;
    const usedNextCritBonus = nextAttackCritBonusPct;
    if (guaranteedCritNext) setGuaranteedCritNext(false);
    if (nextAttackCritBonusPct > 0) setNextAttackCritBonusPct(0);

    const ichorCritBonus =
      hasIchorKris && (skill.id === 'obsidian_lacerate' || skill.id === 'venomous_fang') ? 20 : 0;
    const bleedCritBonus = enemyStatuses.includes('bleeding') ? 10 : 0;
    const stormWeatherCritBonus = skillElements.some((el) => el === 'storm' || el === 'astral')
      ? activeWeather.critStormBonusPct
      : 0;
    const comboCritBonus = skill.comboFinisher
      ? combosUsed * skill.comboFinisher.critChancePerStack +
        (hero.archetype === 'shadowmancer' ? combosUsed * 4 : 0)
      : skill.comboBuilder || hero.archetype === 'shadowmancer'
        ? combosUsed * 6
        : 0;
    const warriorSkillPoiseCrit =
      hero.archetype === 'warrior' &&
      regionalMythicBonuses.warriorPoiseOverflowCritBonus > 0 &&
      workingResource >= maxHeroResource * 0.8
        ? regionalMythicBonuses.warriorPoiseOverflowCritBonus
        : 0;

    const crimsonDuelistBleedCrit =
      ascensionId === 'rogue_crimson_duelist'
        ? Math.min(45, (enemyStatusList.find((s) => s.id === 'bleeding')?.turnsLeft ?? 0) * 15)
        : 0;
    const crimsonLowHpFrac =
      ascensionId === 'blood_mage_crimson_lord'
        ? Math.max(0, Math.min(1, (1 - hpAfterCost / Math.max(1, hero.maxHp)) / 0.85))
        : 0;
    let crimsonDuelistDoubleStrike = false;

    // Multi-hit / Single-hit strike execution loop
    let dmg = 0;
    let isCrit = false;
    let prevHitCrit = false;
    const perHitLogs: string[] = [];
    let shredAppliedFromSkill = false;

    for (let hitIdx = 0; hitIdx < totalHits; hitIdx++) {
      const isTigerExtraHit = tigerBonusClawHit && hitIdx === totalHits - 1;
      const cascadeCrit: number = hitIdx > 0 && prevHitCrit ? skill.critCascadeBonusPct ?? 0 : 0;
      const totalHitCritChance =
        effectiveHeroStats.crit +
        ichorCritBonus +
        bleedCritBonus +
        stormWeatherCritBonus +
        comboCritBonus +
        tempestCritChance +
        warriorSkillPoiseCrit +
        crimsonDuelistBleedCrit +
        (hasCritPackFrenzy ? 6 : 0) +
        (skill.critChanceBonus ?? 0) +
        usedNextCritBonus +
        cascadeCrit +
        regionalMythicBonuses.critBonus;
      const isCrimsonDoubleHit =
        ascensionId === 'rogue_crimson_duelist' && totalHitCritChance > 100;
      if (isCrimsonDoubleHit) crimsonDuelistDoubleStrike = true;
      const hitCrit: boolean =
        trainingConfig?.allowCrits === false
          ? false
          : usedGuaranteedCrit ||
            (hasShadowMomentum && turnNumber % 3 === 0) ||
            skill.id === 'mirror_execution' ||
            previewReaction?.id === 'shatter_execution' ||
            isCrimsonDoubleHit ||
            (hasUltraWarriorBerserker && hpAfterCost < hero.maxHp * 0.35) ||
            Math.random() * 100 < totalHitCritChance;
      if (hitCrit) isCrit = true;
      prevHitCrit = hitCrit;

      const cumulativeShredFraction = skill.shredDefPct
        ? Math.min(0.85, ((hitIdx + 1) * skill.shredDefPct) / 100)
        : 0;
      if (cumulativeShredFraction > 0) {
        shredAppliedFromSkill = true;
      }
      const baseDefFactor = enemyDefShred
        ? effectiveEnemyStats.def * 0.2
        : effectiveEnemyStats.def * 0.35;
      const abyssalDefBypass =
        skill.comboFinisher && combosUsed >= 5 && hero.archetype === 'shadowmancer' && hero.tier >= 9
          ? 0.5
          : 1;
      const skillIgnoreDefMult = skill.ignoreDefPct ? Math.max(0, 1 - skill.ignoreDefPct / 100) : 1;
      const specDefMult = hasArmorPierce ? 0.78 : 1;
      const defFactor =
        skill.isTrueDamage
          ? 0
          : baseDefFactor *
            (1 - cumulativeShredFraction) *
            abyssalDefBypass *
            skillIgnoreDefMult *
            specDefMult *
            (isAstralMonk || isAstralSd ? 0.5 : 1) *
            (hasRiftPiercingRune ? 0.65 : 1) *
            Math.max(0.15, 1 - (regionalMythicBonuses.wardPiercePct + astralBonuses.armorPiercePct) / 100);

      const finisherCritBonusPct = skill.comboFinisher
        ? (combosUsed * skill.comboFinisher.critDamagePctPerStack) / 100 +
          (hero.archetype === 'shadowmancer' && hero.tier >= 3 && enemyIsDebuffed ? 0.25 : 0)
        : 0;
      const sdCritBonus = (skill.critDamageBonusPct ?? 0) / 100;
      const specSkillCritDmgBonus =
        (hasBossBane ? 0.12 : 0) +
        (hasCritPackFrenzy ? 0.15 : 0) +
        (ascensionId === 'rogue_crimson_duelist' ? 0.2 : 0) +
        (isAstralSd ? 0.25 : 0) +
        Math.min(0.35, crimsonLowHpFrac * 0.5) +
        Math.min(1.2, (affixBonuses.critMultPct + astralBonuses.critMultPct) / 100);
      const hitCritMult = hitCrit
        ? (hasCritEcho ? 1.5 * 1.15 : 1.5) +
          finisherCritBonusPct +
          tempestCritDmgBonus +
          sdCritBonus +
          specSkillCritDmgBonus
        : 1;
      const hitPower = isTigerExtraHit ? effectivePower * 0.65 : effectivePower;
      const singleHit = Math.max(
        levelGapMods.minChipFloor,
        Math.round((offensiveStat * hitPower - defFactor) * hitCritMult)
      );
      dmg += singleHit;
      if (totalHits > 1) {
        perHitLogs.push(
          `${isTigerExtraHit ? 'Tiger Claw' : `Hit ${hitIdx + 1}`}: ${singleHit}${hitCrit ? ' CRIT' : ''}`
        );
      }
    }
    if (shredAppliedFromSkill) {
      setEnemyDefShred(true);
    }

    // Flat HP/Ward/Detonation scaling added to base damage before unified additive percentage pool
    let detonatedWardForTurn = false;
    if (skill.detonatesWardsAndBlades && hero.archetype === 'sword_dancer') {
      const wardDetDmg = Math.round(heroWard * 1.1);
      const bladeDetDmg = Math.round(bladesBeforeSkill * effectiveHeroStats.mag * 1.4);
      if (wardDetDmg + bladeDetDmg > 0) {
        dmg += wardDetDmg + bladeDetDmg;
      }
      detonatedWardForTurn = true;
      heroWardRef.current = 0;
      setHeroWard(0);
      syncSpiritBlades(0);
    }
    const hpScaleDmg = skill.hpDamageScalePct ? Math.round(hero.maxHp * skill.hpDamageScalePct) : 0;
    const wardScaleDmg = skill.wardDamageScalePct ? Math.round(heroWard * skill.wardDamageScalePct) : 0;
    if (hpScaleDmg > 0 || wardScaleDmg > 0) {
      dmg += hpScaleDmg + wardScaleDmg;
    }

    // Unified Additive Skill Damage Pool (prevents multiplicative runaway)
    let skillBonusPct = 0;
    let skillBurstCapOverride = false;

    if (hero.archetype === 'sword_dancer') {
      if (sdHasSword && !skill.triggersSpiritBladeSlashCount && !skill.scalesOffIntRanged) {
        skillBonusPct += 20;
      }
      if (starEdgeTurnsRef.current > 0 && !skill.triggersSpiritBladeSlashCount) {
        skillBonusPct += 20;
      }
      if (soulAwakeningTurnsRef.current > 0 && !skill.triggersSpiritBladeSlashCount) {
        skillBonusPct += 25;
      }
      if (ascensionId === 'sword_dancer_master_ansei') {
        skillBonusPct += 18;
      }
      if (sdMastery === 'shatter_edge_ascendant' && skill.id === 'sd_atom_split' && enemyTemplate.isBoss) {
        skillBonusPct += 30;
        skillBurstCapOverride = true;
      }
    }
    if (skill.firstStrikeBonusPct && turnNumber === 1) {
      skillBonusPct += skill.firstStrikeBonusPct;
    }
    if (
      skill.bonusDmgVsCursedOrDarkPct &&
      (enemyStatuses.includes('cursed') ||
        enemyTemplate.signatureSkill.element === 'curse' ||
        enemyTemplate.signatureSkill.element === 'blood')
    ) {
      skillBonusPct += skill.bonusDmgVsCursedOrDarkPct;
    }
    if (skill.bonusDmgIfWardedPct && heroWard > 0) {
      skillBonusPct += skill.bonusDmgIfWardedPct;
    }
    if (
      skill.executeBelowHpPct &&
      enemyHp <= enemyTemplate.hp * (skill.executeBelowHpPct.thresholdPct / 100)
    ) {
      skillBonusPct += skill.executeBelowHpPct.bonusPct;
    }

    if (
      skill.conditionalDebuffBonus &&
      skill.conditionalDebuffBonus.statuses.some((st) => enemyStatuses.includes(st))
    ) {
      skillBonusPct += skill.conditionalDebuffBonus.bonusPct;
      spawnPopup(
        'enemy',
        `${skill.conditionalDebuffBonus.label.toUpperCase()} +${skill.conditionalDebuffBonus.bonusPct}%!`,
        '#FDE047',
        { kind: 'synergy' }
      );
    }

    // Monk Weapon Proficiency (Unarmed +85%, Quarterstaff +55%), Eight-Limb Ascension & Unbroken Flow
    if (isMonkMartialSkill) {
      if (monkIsUnarmed) {
        skillBonusPct += 85;
      } else if (monkHasQuarterstaff) {
        skillBonusPct += 55;
      }
      if (ascensionId === 'monk_eight_limb') {
        skillBonusPct += 18;
        if (skill.consumesFlow && (ascensionMasteryBonuses.mechanicPctByOrder[4] ?? 0) > 0) {
          skillBonusPct += ascensionMasteryBonuses.mechanicPctByOrder[4] ?? 0;
        }
      }
    }
    if (ascensionId === 'monk_eight_limb' && eightLimbHyperPrimedRef.current) {
      eightLimbHyperPrimedRef.current = false;
      setEightLimbHyperPrimed(false);
      const hyperBurstBonusPct = 35 + (ascensionMasteryBonuses.mechanicPctByOrder[2] ?? 0);
      skillBonusPct += hyperBurstBonusPct;
      skillBurstCapOverride = true;
      syncHeroExposedTurns(Math.max(heroExposedTurnsRef.current, 1));
      spawnPopup('hero', `EIGHT-LIMB HYPER +${hyperBurstBonusPct}% · EXPOSED 1T!`, '#FDE047');
    }
    if (skill.skillKind === 'skill') {
      if (isRogueRangedProf) skillBonusPct += 22;
      if (hasBowEquipped && hasQuiverEquipped) {
        skillBonusPct += hero.archetype === 'rogue' ? 15 : 10;
      }
    }
    let unbrokenTriggeredOnSkill = false;
    if (hero.archetype === 'monk' && unbrokenFlowPrimed) {
      unbrokenTriggeredOnSkill = true;
      skillBonusPct += 35;
      setUnbrokenFlowPrimed(false);
    }

    // Shadowmancer Combo Finisher Scaling, Consumption & Mythic Finisher Retain / Bonus Combo
    if (skill.comboFinisher && combosUsed > 0) {
      skillBonusPct += combosUsed * skill.comboFinisher.damageBonusPctPerStack;
      if (hero.archetype === 'shadowmancer' && hero.tier >= 7 && equippedPet) {
        skillBonusPct += equippedPet.petType === 'ghost' ? 24 : 16;
      }
      const tierRefund =
        combosUsed >= 5 && hero.archetype === 'shadowmancer' && hero.tier >= 9 ? 2 : 0;
      const mythicRetain =
        hero.archetype === 'shadowmancer'
          ? Math.min(combosUsed, regionalMythicBonuses.shadowmancerFinisherRetainStacks)
          : 0;
      const refundStacks = Math.max(tierRefund, mythicRetain);
      setShadowComboStacks(refundStacks);
      spawnPopup(
        'hero',
        refundStacks > 0 ? `FINISHER ×${combosUsed} (${refundStacks} RETAINED)` : `FINISHER ×${combosUsed}!`,
        '#A78BFA'
      );
    } else if (skill.comboBuilder) {
      const mythicComboBonus =
        hero.archetype === 'shadowmancer' ? regionalMythicBonuses.shadowmancerBonusComboPerSkill : 0;
      const gainedStacks =
        skill.comboBuilder.stacks +
        (isCrit ? (skill.comboBuilder.bonusOnCrit ?? 0) : 0) +
        (isCrit && hero.archetype === 'shadowmancer' && hero.tier >= 6 ? 1 : 0) +
        mythicComboBonus;
      if (gainedStacks > 0) {
        setShadowComboStacks((c) => Math.min(5, c + gainedStacks));
        spawnPopup('hero', `+${gainedStacks} COMBO`, '#8B5CF6');
      }
    } else if (hero.archetype === 'shadowmancer' && regionalMythicBonuses.shadowmancerBonusComboPerSkill > 0) {
      setShadowComboStacks((c) => Math.min(5, c + regionalMythicBonuses.shadowmancerBonusComboPerSkill));
      spawnPopup('hero', `+${regionalMythicBonuses.shadowmancerBonusComboPerSkill} COMBO`, '#8B5CF6');
    }

    if (
      hero.archetype === 'shadowmancer' &&
      hero.tier >= 5 &&
      combosUsed >= 3 &&
      skillElements.includes('astral')
    ) {
      setHeroResource((r) => Math.min(maxHeroResource, r + 15));
      spawnPopup('hero', '+15 FOCUS', '#C084FC');
    }

    if (
      hero.archetype === 'shadowmancer' &&
      hero.tier >= 4 &&
      enemyIsDebuffed &&
      skillElements.includes('astral')
    ) {
      skillBonusPct += 20;
    }
    if (hero.archetype === 'shadowmancer' && hero.tier >= 8 && isCrit && enemyIsDebuffed) {
      skillBonusPct += 22;
    }

    if (hasTacticianPoise && hpAfterCost >= hero.maxHp * 0.6) skillBonusPct += 10;
    if (hasFirstStrikeHaste && turnNumber === 1) skillBonusPct += 15;
    if (
      hasDebuffExploit &&
      (enemyStatuses.length > 0 || enemyStatMods.some((m) => m.direction === 'down') || enemyDefShred)
    ) {
      skillBonusPct += 14;
    }
    if (hasHybridWeave && lastCombatActionRef.current === 'basic') {
      skillBonusPct += 18;
      spawnPopup('hero', 'SPELLBLADE WEAVE +18%', '#E5A93C');
    }
    lastCombatActionRef.current = 'skill';
    if (
      hasArmorPierce &&
      (enemyWardRef.current > 0 ||
        enemyElemResistRef.current > 0 ||
        enemyStatMods.some((m) => m.stat === 'def' && m.direction === 'up'))
    ) {
      skillBonusPct += 15;
    }
    if (hasExecuteThreshold && enemyHp <= enemyTemplate.hp * 0.4) skillBonusPct += 20;

    // Status × Element interactions & Lineage Proficiency (additive)
    const statusElMods = skillElements.map((el) =>
      computeStatusElementDamageModifier(enemyStatuses, el)
    );
    const statusElMod = statusElMods.reduce((best, cur) =>
      cur.multiplier > best.multiplier ? cur : best
    );
    skillBonusPct += Math.round((statusElMod.multiplier - 1) * 100);

    const lineageMods = skillElements.map((el) =>
      getLineageElementDamageMultiplier(hero.archetype, el)
    );
    const skillLineageElMod = lineageMods.reduce((best, cur) =>
      cur.multiplier > best.multiplier ? cur : best
    );
    if (skillLineageElMod.multiplier !== 1) {
      skillBonusPct += Math.round((skillLineageElMod.multiplier - 1) * 100);
    }

    const skillMythicElPct =
      Math.max(...skillElements.map((el) => regionalMythicBonuses.elementBonusPct[el] ?? 0)) +
      (skillElements.some((el) => el !== 'physical')
        ? affixBonuses.elementalPct + astralBonuses.elementalPct
        : 0);
    skillBonusPct += skillMythicElPct;
    if (skill.secondaryElement) skillBonusPct += 8;

    const mirrorEchoTriggered =
      hasMirrorOfRa && (skill.id === 'solar_spark' || skill.id === 'solar_sundering');
    if (mirrorEchoTriggered) skillBonusPct += 45;

    const skillBossBonusPct =
      (hasCrownHorizon ? 25 : 0) +
      regionalMythicBonuses.bossDmgBonusPct +
      ascensionMasteryBonuses.bossDmgBonusPct +
      (hasBossBane ? 18 : 0) +
      runeBonuses.bossDmgPct;
    if (skillBossBonusPct > 0 && (enemyTemplate.isBoss || isRaidEncounter)) {
      skillBonusPct += skillBossBonusPct;
    }

    const forgeSkillDmgPct =
      setBonuses.allDmgPct +
      obeliskBonuses.damagePct +
      (gauntletBlessings?.damagePct ?? 0) +
      (skillElements.includes('storm') ? runeBonuses.stormDmgPct : 0) +
      (skillElements.some((el) => el === 'fire' || el === 'astral') ? setBonuses.fireAstralDmgPct : 0) +
      (skillElements.some((el) => el === 'water' || el === 'storm') ? setBonuses.waterStormDmgPct : 0) +
      (enemyStatuses.includes('drenched') ? runeBonuses.dmgVsDrenchedPct : 0) +
      (enemyStatuses.includes('drenched') || enemyStatuses.includes('blind')
        ? setBonuses.dmgVsDrenchedOrBlindPct
        : 0) +
      (isStygianRiftEncounter && (forgeEndgame?.reapedSouls ?? 0) >= 1200 ? 15 : 0);
    skillBonusPct += forgeSkillDmgPct;

    if (
      isRaidWeatherResonant &&
      raidDef &&
      skillElements.includes(raidDef.weatherSynergy.counterElement)
    ) {
      skillBonusPct += 20;
    }
    if (astralBonuses.hasGlassAstralCannon) skillBonusPct += 45;
    if ((skill.isTrueDamage || hasRiftPiercingRune) && astralBonuses.bleedTruePct > 0) {
      const trueScale = skill.isTrueDamage ? 1 : 0.2;
      skillBonusPct += Math.round(astralBonuses.bleedTruePct * trueScale);
    }

    // Class Ascension Skill Bonuses (additive)
    if (shadowWeaverWieldsStaff) skillBonusPct -= 15;
    if (isAstralMonk) {
      skillBonusPct += 22 + (ascensionMasteryBonuses.mechanicPctByOrder[2] ?? 0);
    }
    if (ascensionId === 'warden_druid') {
      skillBonusPct += 25;
      if (combatDruidFormRef.current === 'dire_wolf') {
        skillBonusPct += enemyStatuses.includes('bleeding') ? 25 : 12;
      } else if (hasUltraWardenDruid) {
        skillBonusPct += enemyStatuses.includes('bleeding') ? 10 : 5;
      }
      if (combatDruidFormRef.current === 'storm_eagle') {
        skillBonusPct += 22;
      } else if (hasUltraWardenDruid) {
        skillBonusPct += 8;
      }
    }
    if (
      ascensionId === 'warrior_berserker' &&
      (skill.skillKind === 'skill' || skill.archetype === 'warrior')
    ) {
      const missingSteps = Math.min(3, Math.floor(((hero.maxHp - hpAfterCost) / Math.max(1, hero.maxHp)) * 4));
      if (missingSteps > 0) skillBonusPct += missingSteps * 15;
    }
    if (crimsonLowHpFrac > 0) {
      skillBonusPct += Math.round(Math.min(0.55, crimsonLowHpFrac) * 100);
    }
    if (
      ascensionId === 'blood_mage_reaver' &&
      (skill.element === 'blood' || skill.secondaryElement === 'blood')
    ) {
      skillBonusPct += 24;
      const skillIsReaverOnePct = hpAfterCost <= Math.max(1, Math.floor(effectiveHeroMaxHp * 0.01));
      if (skillIsReaverOnePct) {
        skillBonusPct += (hasUltraBloodReaver ? 115 : 65) + (ascensionMasteryBonuses.mechanicPctByOrder[2] ?? 0);
        skillBurstCapOverride = true;
      }
    }
    if (crimsonDuelistDoubleStrike) {
      skillBonusPct += hasUltraRogueCrimsonDuelist ? 95 : 55;
    }
    if (
      (hero.archetype === 'mage' || ascensionId === 'sword_dancer_astral') &&
      regionalMythicBonuses.mageManaSurgeScalingPct > 0 &&
      maxHeroResource > 0
    ) {
      const manaFrac = Math.max(0, Math.min(1, workingResource / maxHeroResource));
      skillBonusPct += Math.round(regionalMythicBonuses.mageManaSurgeScalingPct * manaFrac);
    }
    if (
      hero.archetype === 'blood_mage' &&
      regionalMythicBonuses.revenantBloodFrenzyMaxPct > 0
    ) {
      const missingHpFrac = Math.max(0, Math.min(1, (hero.maxHp - hpAfterCost) / Math.max(1, hero.maxHp)));
      skillBonusPct += Math.round(regionalMythicBonuses.revenantBloodFrenzyMaxPct * missingHpFrac);
    }
    if (
      hero.archetype === 'blood_mage' &&
      regionalMythicBonuses.bloodMageHpCastAmplifyPct > 0 &&
      (hpCost > 0 || skill.element === 'blood')
    ) {
      skillBonusPct += regionalMythicBonuses.bloodMageHpCastAmplifyPct;
    }

    dmg = applyAdditiveDmgPool(dmg, skillBonusPct, skillBurstCapOverride ? 450 : 350);

    // Enemy elemental weakness (+25%), resistance (-50%, halved by Astral Monk), and immunity (0% or 50% Astral Monk)
    const skillElAff = resolveEnemyElementMultiplier(
      enemyTemplate,
      skillElements,
      1.25,
      isAstralMonk
    );
    if (skillElAff.outcome === 'immune') {
      dmg = 0;
    } else if (skillElAff.multiplier !== 1) {
      dmg = Math.max(1, Math.round(dmg * skillElAff.multiplier));
    }

    // Regional weather elemental multiplier (Omni-skills benefit from best active element)
    dmg = Math.max(
      ...skillElements.map((el) => applyWeatherElementMultiplier(dmg, el, activeWeather))
    );
    if (
      !skill.isTrueDamage &&
      enemyElemResistRef.current > 0 &&
      skillElements.some((el) => el !== 'physical')
    ) {
      dmg = Math.max(1, Math.round(dmg * (isAstralMonk || isAstralSd || hasRiftPiercingRune ? 0.825 : 0.65)));
    }
    if (astralBonuses.hasAvatarOfTheSwarm && dmg > 0) {
      dmg = Math.max(1, Math.round(dmg * 0.5));
    }

    dmg =
      skillElAff.outcome === 'immune'
        ? 0
        : Math.max(1, Math.round(dmg * levelGapMods.heroOutgoingMult));

    // Check Elemental & Mythos Synergy (Omni-skills can trigger dual reactions!)
    const reaction = previewReaction;
    let nextEnemyStatusList = [...enemyStatusList];
    let reactionHealAmt = 0;
    let reactionWardGainPct = 0;
    let reactionGrantsGuard = false;
    const triggeredReactions = [previewReactionPrimary, previewReactionSecondary].filter(
      (r): r is SynergyReaction => Boolean(r)
    );

    if (reaction) {
      let reactionMult = reaction.bonusMultiplier;
      if (triggeredReactions.length > 1) {
        reactionMult += (triggeredReactions[1].bonusMultiplier - 1) * 0.65;
      }
      if (hasSynergyAmp) {
        reactionMult += hasParagonMastery ? 0.2 : 0.25;
        if (!hasParagonMastery) {
          if (hero.archetype === 'blood_mage') {
            reactionWardGainPct += 0.08;
          } else {
            const synRefund =
              hero.archetype === 'rogue'
                ? 1
                : Math.max(2, Math.round(maxHeroResource * 0.1));
            workingResource = Math.min(maxHeroResource, workingResource + synRefund);
            heroResourceRef.current = workingResource;
            setHeroResource(workingResource);
          }
        }
      }
      if (hasMirrorOfRa) {
        reactionMult += 0.35;
      }
      if (hasDuatShroud) {
        reactionMult += 0.25;
      }
      if (hasIchorKris && reaction.id === 'miasmic_rupture') {
        reactionMult += 0.4;
      }
      if (hasAnkleSeal && reaction.id === 'greek_fire_detonation') {
        reactionMult += 0.45;
      }
      if (regionalMythicBonuses.synergyBonus > 0) {
        reactionMult += regionalMythicBonuses.synergyBonus;
      }
      if (ascensionId === 'mage_astral_omnimancer') {
        reactionMult += 0.25;
      }
      dmg = Math.max(1, Math.round(dmg * reactionMult));
      const keepPrimer =
        (hero.archetype === 'mage' || ascensionId === 'sword_dancer_astral') &&
        regionalMythicBonuses.mageKeepSynergyPrimer;
      if (keepPrimer) {
        spawnPopup('hero', 'ARCANE PRIMER KEPT!', '#60A5FA');
      } else {
        for (const rItem of triggeredReactions) {
          if (rItem.consumesStatus !== false) {
            nextEnemyStatusList = nextEnemyStatusList.filter((s) => s.id !== rItem.requiredStatus);
          }
        }
      }

      if (reaction.id === 'judgment_of_ash') {
        setEnemyDefShred(true);
        nextEnemyStatusList = applyEnemyStatus(nextEnemyStatusList, 'burning', 2);
      }
      if (reaction.id === 'deluge_surge') {
        const arcShockwave = Math.min(Math.round(enemyHp * 0.1), Math.round(offensiveStat * 2.4));
        dmg += Math.max(1, Math.round(arcShockwave * skillLineageElMod.multiplier * levelGapMods.heroOutgoingMult));
        if (
          Math.random() <
          (0.75 + getSkillStatusMasteryBonus(hero.level) + lineageProf.statusChanceBonusPct / 100) *
            (1 - levelGapMods.statusResistPenalty)
        ) {
          nextEnemyStatusList = applyEnemyStatus(nextEnemyStatusList, 'stunned');
        }
      }
      if (reaction.id === 'greek_fire_detonation') {
        const naphthaBlast = Math.min(Math.round(enemyHp * 0.1), Math.round(offensiveStat * 2.2));
        dmg += Math.max(1, Math.round(naphthaBlast * skillLineageElMod.multiplier * levelGapMods.heroOutgoingMult));
        nextEnemyStatusList = applyEnemyStatus(nextEnemyStatusList, 'burning', 3);
      }
      if (reaction.id === 'blightfire_explosion') {
        const toxicBlast = Math.min(Math.round(enemyHp * 0.12), Math.round(offensiveStat * 2.4));
        dmg += Math.max(1, Math.round(toxicBlast * skillLineageElMod.multiplier * levelGapMods.heroOutgoingMult));
        nextEnemyStatusList = applyEnemyStatus(nextEnemyStatusList, 'burning', 2);
      }
      if (reaction.id === 'stygian_eclipse') {
        setHeroResource((r) => Math.min(maxHeroResource, r + Math.round(maxHeroResource * 0.3)));
        reactionHealAmt += Math.max(8, Math.round(hero.maxHp * 0.1));
        nextEnemyStatusList = applyEnemyStatus(nextEnemyStatusList, 'slowed', 2);
      }
      if (reaction.id === 'hex_hemorrhage') {
        nextEnemyStatusList = applyEnemyStatus(nextEnemyStatusList, 'cursed', 3);
        nextEnemyStatusList = applyEnemyStatus(nextEnemyStatusList, 'bleeding', 3);
        reactionHealAmt += Math.max(6, Math.round(hero.maxHp * 0.08));
      }
      if (reaction.id === 'thermal_steamburst') {
        setEnemyDefShred(true);
        nextEnemyStatusList = applyEnemyStatus(nextEnemyStatusList, 'drenched', 2);
        nextEnemyStatusList = applyEnemyStatus(nextEnemyStatusList, 'slowed', 2);
      }
      if (reaction.id === 'miasmic_rupture') {
        const cappedRupture = Math.min(Math.round(enemyHp * 0.14), Math.round(offensiveStat * 2.6));
        dmg += Math.max(1, Math.round(cappedRupture * skillLineageElMod.multiplier * levelGapMods.heroOutgoingMult));
        nextEnemyStatusList = applyEnemyStatus(nextEnemyStatusList, 'venom', 3);
      }
      if (reaction.id === 'shatter_execution') {
        nextEnemyStatusList = applyEnemyStatus(nextEnemyStatusList, 'bleeding', 3);
      }
      if (reaction.id === 'seismic_crush') {
        reactionGrantsGuard = true;
        if (
          Math.random() <
          (0.45 + getSkillStatusMasteryBonus(hero.level) + lineageProf.statusChanceBonusPct / 100) *
            (1 - levelGapMods.statusResistPenalty)
        ) {
          nextEnemyStatusList = applyEnemyStatus(nextEnemyStatusList, 'stunned');
        }
      }
      if (reaction.id === 'arc_blood_overload') {
        nextEnemyStatusList = applyEnemyStatus(nextEnemyStatusList, 'slowed', 2);
        setHeroResource((r) => Math.min(maxHeroResource, r + Math.round(maxHeroResource * 0.2)));
      }
      if (reaction.id === 'mudslide_entombment') {
        setEnemyDefShred(true);
        nextEnemyStatusList = applyEnemyStatus(nextEnemyStatusList, 'slowed', 3);
      }
      if (reaction.id === 'firestorm_fanning') {
        const blazeBlast = Math.min(Math.round(enemyHp * 0.1), Math.round(offensiveStat * 2.2));
        dmg += Math.max(1, Math.round(blazeBlast * skillLineageElMod.multiplier * levelGapMods.heroOutgoingMult));
        setEnemyDefShred(true);
        nextEnemyStatusList = applyEnemyStatus(nextEnemyStatusList, 'burning', 3);
      }
      if (reaction.id === 'typhoon_squall') {
        nextEnemyStatusList = applyEnemyStatus(nextEnemyStatusList, 'slowed', 2);
        nextEnemyStatusList = applyEnemyStatus(nextEnemyStatusList, 'stunned');
      }
      if (reaction.id === 'sanguine_anathema') {
        nextEnemyStatusList = applyEnemyStatus(nextEnemyStatusList, 'bleeding', 3);
        reactionHealAmt += Math.max(8, Math.round(hero.maxHp * 0.1));
        reactionWardGainPct += 0.25;
      }
      if (reaction.id === 'boiling_ichor') {
        const ichorSurge = Math.min(Math.round(enemyHp * 0.1), Math.round(offensiveStat * 2.2));
        dmg += Math.max(1, Math.round(ichorSurge * skillLineageElMod.multiplier * levelGapMods.heroOutgoingMult));
        nextEnemyStatusList = applyEnemyStatus(nextEnemyStatusList, 'bleeding', 3);
      }
      if (reaction.id === 'crimson_hemorrhage_detonation') {
        setEnemyDefShred(true);
        reactionHealAmt += Math.max(8, Math.round(hero.maxHp * 0.08));
      }

      setSynergiesTriggered((c) => c + triggeredReactions.length);
      soundFx.playSynergy();
      triggerSynergyRecoil();
      if (
        dmg >= Math.max(18, Math.round(enemyTemplate.hp * 0.09)) ||
        dmg >= Math.round(offensiveStat * 2.1) ||
        triggeredReactions.length > 1 ||
        reaction.bonusMultiplier >= 1.85 ||
        isCrit
      ) {
        triggerSynergyImpactFeedback(
          reaction.accentHex,
          dmg,
          isCrit,
          triggeredReactions.length > 1
        );
      }
      appendLog({
        kind: 'synergy',
        action: skill.secondaryElement ? `${skill.name} (Omni)` : skill.name,
        synergyName: triggeredReactions.map((r) => r.name).join(' + '),
        synergyAccent: reaction.accentHex,
        damage: dmg,
        damageType: skill.element,
        isCrit,
        detail: `${skill.name} (${skillElements.map((e) => e.toUpperCase()).join('+')}) triggers ${triggeredReactions.map((r) => r.name).join(' & ')} → ${reaction.secondaryEffect}${perHitLogs.length ? ` · [${perHitLogs.join(', ')}]` : ''}`,
      });
    } else {
      if (skill.isTrueDamage) {
        soundFx.playTrueDamageFinisher();
      } else if (skill.flowGain && skill.hitCount && skill.hitCount > 1) {
        soundFx.playChiFlurry();
      } else {
        soundFx.playHit();
      }
      combatAudio.playSkillCue({
        element: skill.element,
        skillName: skill.name,
        skillId: skill.id,
        isCrit,
        isHeal: Boolean(skill.healPct && skill.healPct > 0),
        isWard: Boolean(skill.wardGainPct && skill.wardGainPct > 0),
        isBuff: skill.powerMultiplier <= 0,
        statusApplied: skill.appliesStatus,
      });
      appendLog({
        kind: 'hero',
        action: mirrorEchoTriggered
          ? `${skill.name} (Twin-Dawn)`
          : skill.combatStyle
            ? `${skill.name} [${skill.combatStyle.styleName}]`
            : skill.name,
        damage: dmg,
        damageType: skill.element,
        isCrit,
        detail: `${hero.name} casts ${skill.name} for ${dmg} ${skillElements.join('+')} damage${perHitLogs.length ? ` (${perHitLogs.join(' · ')})` : ''}${skill.combatStyle ? ` · Style: ${skill.combatStyle.upsideLabel} / ${skill.combatStyle.downsideLabel}` : ''}${skillLineageElMod.label ? ` (${skillLineageElMod.label})` : ''}.`,
      });
    }

    setDamageDealt((d) => d + dmg);

    // Apply skill's primary & secondary statuses (high-level foes resist low-level afflictions)
    const masteryBonus =
      getSkillStatusMasteryBonus(hero.level) +
      lineageProf.statusChanceBonusPct / 100 +
      (hasOpeningResource ? 0.1 : 0);
    const resistFactor = 1 - levelGapMods.statusResistPenalty;
    const effectiveStatusChance =
      (hasIchorKris && (skill.id === 'obsidian_lacerate' || skill.id === 'venomous_fang')
        ? 1
        : Math.min(1, (skill.statusChance ?? 1) + masteryBonus)) * resistFactor;
    const appliedFromSkill: string[] = [];
    const appliedSkillStatusIds: StatusEffectId[] = [];
    const recordSkillStatus = (stId: StatusEffectId) => {
      if (!appliedSkillStatusIds.includes(stId)) {
        appliedSkillStatusIds.push(stId);
      }
    };

    const skillStatusOpts = { ignoresStunResistance: Boolean(skill.ignoresStunResistance) };
    if (skill.appliesStatus && Math.random() < effectiveStatusChance) {
      const nextAfterPrimary = applyEnemyStatus(
        nextEnemyStatusList,
        skill.appliesStatus,
        undefined,
        skillStatusOpts
      );
      if (nextAfterPrimary !== nextEnemyStatusList) {
        nextEnemyStatusList = nextAfterPrimary;
        appliedFromSkill.push(STATUS_EFFECT_CATALOG[skill.appliesStatus].label.toUpperCase());
        recordSkillStatus(skill.appliesStatus);
      }
    }
    if (
      skill.secondaryStatus &&
      Math.random() < Math.min(1, skill.secondaryStatus.chance + masteryBonus) * resistFactor
    ) {
      const nextAfterSecondary = applyEnemyStatus(
        nextEnemyStatusList,
        skill.secondaryStatus.id,
        undefined,
        skillStatusOpts
      );
      if (nextAfterSecondary !== nextEnemyStatusList) {
        nextEnemyStatusList = nextAfterSecondary;
        appliedFromSkill.push(STATUS_EFFECT_CATALOG[skill.secondaryStatus.id].label.toUpperCase());
        recordSkillStatus(skill.secondaryStatus.id);
      }
    }
    // Wind-based skills always carry gale-concussion Stun potential
    const isWindSkill =
      skill.element === 'wind' ||
      skill.secondaryElement === 'wind' ||
      skill.selfBuff === 'wind_veil';
    if (
      isWindSkill &&
      skill.appliesStatus !== 'stunned' &&
      skill.secondaryStatus?.id !== 'stunned' &&
      Math.random() < Math.min(0.75, 0.38 + masteryBonus) * resistFactor
    ) {
      const nextAfterWindStun = applyEnemyStatus(nextEnemyStatusList, 'stunned', undefined, {
        ignoresStunResistance: Boolean(skill.ignoresStunResistance),
        silentIfBlocked: true,
      });
      if (nextAfterWindStun !== nextEnemyStatusList) {
        nextEnemyStatusList = nextAfterWindStun;
        appliedFromSkill.push(STATUS_EFFECT_CATALOG.stunned.label.toUpperCase());
        recordSkillStatus('stunned');
      }
    }
    if (
      hasIchorKris &&
      (skill.id === 'obsidian_lacerate' || skill.id === 'venomous_fang') &&
      Math.random() < resistFactor
    ) {
      const nextAfterBleed = applyEnemyStatus(nextEnemyStatusList, 'bleeding');
      if (nextAfterBleed !== nextEnemyStatusList) {
        nextEnemyStatusList = nextAfterBleed;
        recordSkillStatus('bleeding');
      }
    }

    // Mythic Fangs of the Unlit Duat: Fire & Astral skills apply Cursed (75% chance)
    if (
      hasFangsOfDuat &&
      (skill.element === 'fire' || skill.element === 'astral') &&
      Math.random() < 0.75
    ) {
      const nextAfterCurse = applyEnemyStatus(nextEnemyStatusList, 'cursed');
      if (nextAfterCurse !== nextEnemyStatusList) {
        nextEnemyStatusList = nextAfterCurse;
        recordSkillStatus('cursed');
        appendLog({
          kind: 'synergy',
          action: 'Eclipse Severance',
          detail: `Fangs of the Unlit Duat inflicts CURSED on ${enemyTemplate.name}!`,
        });
      }
    }

    if (isCrit && hasCritEcho && dmg > 0 && Math.random() < 0.45 * resistFactor) {
      const nextAfterCritBleed = applyEnemyStatus(nextEnemyStatusList, 'bleeding');
      if (nextAfterCritBleed !== nextEnemyStatusList) {
        nextEnemyStatusList = nextAfterCritBleed;
        const bleedLbl = STATUS_EFFECT_CATALOG.bleeding.label.toUpperCase();
        if (!appliedFromSkill.includes(bleedLbl)) appliedFromSkill.push(bleedLbl);
        recordSkillStatus('bleeding');
      }
    }
    if (hasSanguineOverloadRune && dmg > 0) {
      const doubleBleedFirst = applyEnemyStatus(nextEnemyStatusList, 'bleeding', 4);
      const doubleBleedSecond = applyEnemyStatus(doubleBleedFirst, 'bleeding', 5);
      nextEnemyStatusList = doubleBleedSecond;
      const bleedLbl = STATUS_EFFECT_CATALOG.bleeding.label.toUpperCase();
      if (!appliedFromSkill.includes(bleedLbl)) appliedFromSkill.push(`${bleedLbl}×2`);
      recordSkillStatus('bleeding');
    }

    if (
      isCrit &&
      skill.comboBuilder &&
      hero.archetype === 'shadowmancer' &&
      hero.tier >= 6
    ) {
      const nextAfterMaim = applyEnemyStatus(nextEnemyStatusList, 'maimed');
      if (nextAfterMaim !== nextEnemyStatusList) {
        nextEnemyStatusList = nextAfterMaim;
        const maimLbl = STATUS_EFFECT_CATALOG.maimed.label.toUpperCase();
        if (!appliedFromSkill.includes(maimLbl)) appliedFromSkill.push(maimLbl);
        recordSkillStatus('maimed');
      }
    }

    // Regional Boss Mythic status-on-hit triggers for offensive skills
    for (const mSt of regionalMythicBonuses.statusOnHit) {
      if (Math.random() < Math.min(1, mSt.chance + lineageProf.statusChanceBonusPct / 100) * resistFactor) {
        const nextAfterMythic = applyEnemyStatus(nextEnemyStatusList, mSt.id);
        if (nextAfterMythic !== nextEnemyStatusList) {
          nextEnemyStatusList = nextAfterMythic;
          const stLabel = STATUS_EFFECT_CATALOG[mSt.id].label.toUpperCase();
          if (!appliedFromSkill.includes(stLabel)) appliedFromSkill.push(stLabel);
          recordSkillStatus(mSt.id);
        }
      }
    }
    if (
      hero.archetype === 'rogue' &&
      isCrit &&
      regionalMythicBonuses.rogueCritDotExtendTurns > 0
    ) {
      const extTurns = regionalMythicBonuses.rogueCritDotExtendTurns;
      let extendedSkillDot = false;
      nextEnemyStatusList = nextEnemyStatusList.map((st) => {
        if (STATUS_EFFECT_CATALOG[st.id].isDot) {
          extendedSkillDot = true;
          return { ...st, turnsLeft: Math.min(8, st.turnsLeft + extTurns) };
        }
        return st;
      });
      if (extendedSkillDot) {
        spawnPopup('enemy', `CRIT EXTEND DoT +${extTurns}T`, '#A3E635', { kind: 'status' });
      }
    }
    if (
      ascensionId === 'warden_druid' &&
      (combatDruidFormRef.current === 'dire_wolf' ||
        (hasUltraWardenDruid && Math.random() < 0.35 * resistFactor))
    ) {
      const nextAfterWolfBleed = applyEnemyStatus(nextEnemyStatusList, 'bleeding');
      if (nextAfterWolfBleed !== nextEnemyStatusList) {
        nextEnemyStatusList = nextAfterWolfBleed;
        const bleedLbl = STATUS_EFFECT_CATALOG.bleeding.label.toUpperCase();
        if (!appliedFromSkill.includes(bleedLbl)) appliedFromSkill.push(bleedLbl);
        recordSkillStatus('bleeding');
      }
    }
    if (
      ascensionId === 'warden_druid' &&
      (combatDruidFormRef.current === 'storm_eagle' || hasUltraWardenDruid) &&
      Math.random() < (combatDruidFormRef.current === 'storm_eagle' ? 0.35 : 0.12) * resistFactor
    ) {
      const nextAfterEagleStun = applyEnemyStatus(nextEnemyStatusList, 'stunned', undefined, {
        silentIfBlocked: true,
      });
      if (nextAfterEagleStun !== nextEnemyStatusList) {
        nextEnemyStatusList = nextAfterEagleStun;
        const stunLbl = STATUS_EFFECT_CATALOG.stunned.label.toUpperCase();
        if (!appliedFromSkill.includes(stunLbl)) appliedFromSkill.push(stunLbl);
        recordSkillStatus('stunned');
      }
    }
    if (
      hasUltraMageShadowWeaver &&
      isCrit &&
      !isStaffOrWandWeapon(equippedGearMap.Weapon?.template) &&
      skill.skillKind === 'skill'
    ) {
      for (const twId of ['burning', 'slowed', 'cursed'] as StatusEffectId[]) {
        const nextAfterTw = applyEnemyStatus(nextEnemyStatusList, twId);
        if (nextAfterTw !== nextEnemyStatusList) {
          nextEnemyStatusList = nextAfterTw;
          const twLbl = STATUS_EFFECT_CATALOG[twId].label.toUpperCase();
          if (!appliedFromSkill.includes(twLbl)) appliedFromSkill.push(twLbl);
          recordSkillStatus(twId);
        }
      }
    }
    if (crimsonDuelistDoubleStrike) {
      spawnPopup(
        'enemy',
        hasUltraRogueCrimsonDuelist ? 'TRIPLE-STRIKE LUNGE!' : 'DOUBLE-STRIKE LUNGE!',
        '#F43F5E'
      );
    }
    if (ascensionId === 'blood_mage_reaver') {
      const reaveHarvestMult = 1 + (ascensionMasteryBonuses.mechanicPctByOrder[1] ?? 0) / 100;
      const reaveSkillGain = Math.round(
        (enemyStatuses.includes('bleeding') ? 30 : 20) * (hasUltraBloodReaver ? 2 : 1) * reaveHarvestMult
      );
      const nextReavePct = syncReaveCharge(reaveChargeRef.current + reaveSkillGain);
      spawnPopup('hero', `REAVE ${nextReavePct}%`, '#DC2626');
    }

    if (skill.armorBreakOnCrit && isCrit) {
      setEnemyDefShred(true);
      appliedFromSkill.push('ARMOR BREAK');
      spawnPopup('enemy', 'ARMOR BREAK!', '#F59E0B', { kind: 'status' });
    }
    if (
      skill.armorBreakPct &&
      (!skill.armorBreakIfShieldedOrDay || enemyWardRef.current > 0 || propTimeOfDay === 'day')
    ) {
      setEnemyDefShred(true);
      if (!appliedFromSkill.includes('ARMOR BREAK')) appliedFromSkill.push('ARMOR BREAK');
      spawnPopup('enemy', 'ARMOR BREAK!', '#F59E0B', { kind: 'status' });
    }
    if (
      hero.archetype === 'sword_dancer' &&
      sdMastery === 'shatter_edge_ascendant' &&
      skill.id === 'sd_atom_split'
    ) {
      const nextAfterAtomStun = applyEnemyStatus(
        nextEnemyStatusList,
        'stunned',
        undefined,
        skillStatusOpts
      );
      if (nextAfterAtomStun !== nextEnemyStatusList) {
        nextEnemyStatusList = nextAfterAtomStun;
        const stunLbl = STATUS_EFFECT_CATALOG.stunned.label.toUpperCase();
        if (!appliedFromSkill.includes(stunLbl)) appliedFromSkill.push(stunLbl);
        recordSkillStatus('stunned');
      }
    }
    if (skill.stunAtFlow && monkFlow >= skill.stunAtFlow) {
      const nextAfterFlowStun = applyEnemyStatus(
        nextEnemyStatusList,
        'stunned',
        undefined,
        skillStatusOpts
      );
      if (nextAfterFlowStun !== nextEnemyStatusList) {
        nextEnemyStatusList = nextAfterFlowStun;
        const stunLbl = STATUS_EFFECT_CATALOG.stunned.label.toUpperCase();
        if (!appliedFromSkill.includes(stunLbl)) appliedFromSkill.push(stunLbl);
        recordSkillStatus('stunned');
      }
    }

    if (appliedFromSkill.length > 0 && !reaction) {
      appendLog({
        kind: 'status',
        action: 'Affliction Applied',
        detail: `${skill.name} inflicts ${appliedFromSkill.join(' & ')} (Lv.${hero.level} potency${lineageProf.statusDurationBonusTurns > 0 ? ` · +${lineageProf.statusDurationBonusTurns}T Rogue` : ''})!`,
      });
    }

    // Monk Flow generation/consumption, Flow-Loop retention, Unbroken Flow refund, and Astral Ascetic Chi Siphon
    if (hero.archetype === 'monk') {
      const flowLoopRetain =
        skill.consumesFlow && regionalMythicBonuses.monkStanceFlowLoopPct > 0 ? 1 : 0;
      const flowBase = skill.consumesFlow ? flowLoopRetain : monkFlow;
      const nextFlow = Math.min(3, flowBase + (skill.flowGain ?? 0));
      if (skill.consumesFlow || skill.flowGain) {
        setMonkFlow(nextFlow);
        if (!skill.consumesFlow && monkFlow < 3 && nextFlow === 3) {
          setUnbrokenFlowPrimed(true);
          soundFx.playFlowReady();
          spawnPopup('hero', 'UNBROKEN FLOW READY!', '#FDE68A');
        } else if (flowLoopRetain > 0) {
          spawnPopup('hero', 'FLOW LOOP +1', '#38BDF8');
        } else if (skill.flowGain) {
          spawnPopup('hero', `+${skill.flowGain} FLOW (${nextFlow}/3)`, '#F59E0B');
        }
      }
      const astralAsceticEligible =
        monkMastery === 'astral_ascetic' &&
        (monkIsUnarmed || monkHasQuarterstaff || skill.id === 'monk_spirit_palm') &&
        (enemyStatuses.includes('stunned') ||
          enemyDefShred ||
          nextEnemyStatusList.some((s) => s.id === 'stunned') ||
          (Boolean(skill.armorBreakOnCrit) && isCrit));
      const totalMonkManaGain =
        (unbrokenTriggeredOnSkill ? 20 : 0) + (astralAsceticEligible ? 15 : 0);
      if (totalMonkManaGain > 0) {
        setHeroResource((r) => Math.min(maxHeroResource, r + totalMonkManaGain));
        spawnPopup('hero', `+${totalMonkManaGain} CHI MANA`, '#FBBF24');
      }
    }

    let nextEvade = heroEvadeTurns;
    let nextWindDodge = windDodgeTurns;
    if (skill.selfBuff === 'shadow_evade' || isWindSkill) {
      nextEvade = Math.max(nextEvade, 2);
      setHeroEvadeTurns(nextEvade);
    }
    if (isWindSkill) {
      nextWindDodge = Math.max(nextWindDodge, 2);
      setWindDodgeTurns(nextWindDodge);
      spawnPopup('hero', 'WIND DODGE UP!', '#2DD4BF');
    }
    if (skill.tempEvasionBonusPct && hero.archetype === 'sword_dancer') {
      const eTurns = skill.tempEvasionTurns ?? 1;
      sdEvasionPctRef.current = skill.tempEvasionBonusPct;
      sdEvasionTurnsRef.current = eTurns;
      setSdEvasionPct(skill.tempEvasionBonusPct);
      setSdEvasionTurns(eTurns);
      spawnPopup('hero', `+${skill.tempEvasionBonusPct}% EVA`, '#38BDF8');
    }
    if (skill.enemyAccuracyPenaltyPct) {
      const accTurns = skill.enemyAccuracyPenaltyTurns ?? 1;
      enemyAccPenaltyPctRef.current = skill.enemyAccuracyPenaltyPct;
      enemyAccPenaltyTurnsRef.current = accTurns;
      setEnemyAccPenaltyPct(skill.enemyAccuracyPenaltyPct);
      setEnemyAccPenaltyTurns(accTurns);
      spawnPopup('enemy', `-${skill.enemyAccuracyPenaltyPct}% ACC`, '#F59E0B', { kind: 'status' });
    }
    if (skill.spellReflectPct && hero.archetype === 'sword_dancer') {
      skyMirrorReflectTurnsRef.current = 2;
      setSkyMirrorReflectTurns(2);
      spawnPopup('hero', `REFLECT ${skill.spellReflectPct}% SPELL`, '#38BDF8');
    }
    if (skill.damageReflectPct && hero.archetype === 'sword_dancer') {
      const rTurns = skill.damageReflectTurns ?? 1;
      sdDamageReflectPctRef.current = skill.damageReflectPct;
      sdDamageReflectTurnsRef.current = rTurns;
      setSdDamageReflectPct(skill.damageReflectPct);
      setSdDamageReflectTurns(rTurns);
      spawnPopup('hero', `MIRROR ${skill.damageReflectPct}%`, '#38BDF8');
    }
    if (skill.nextAttackCritBonus) {
      setNextAttackCritBonusPct(skill.nextAttackCritBonus);
      spawnPopup('hero', `NEXT +${skill.nextAttackCritBonus}% CRIT`, '#FBBF24');
    }

    const offensiveBloodMult =
      hero.archetype === 'blood_mage' &&
      (skill.element === 'blood' || skill.secondaryElement === 'blood')
        ? 1 + (lineageProf.bloodMagicBonusPct ?? 25) / 100
        : 1.0;
    const isWardSkill = !isWardForbidden && (skill.selfBuff === 'ironwall' || skill.selfBuff === 'eclipse_ward');
    let nextGuard = heroGuardTurns;
    let nextWard = isWardForbidden || detonatedWardForTurn ? 0 : heroWardRef.current;
    const skillWardGain =
      !isWardForbidden && maxHeroWard > 0 && skill.wardGainPct
        ? Math.round(maxHeroWard * skill.wardGainPct * offensiveBloodMult)
        : 0;
    const sdOffWardGain =
      !isWardForbidden && maxHeroWard > 0 && skill.wardOnIntScale
        ? Math.round(
            effectiveHeroStats.mag *
              skill.wardOnIntScale *
              (skill.wardBonusIfSpiritBladePct && bladesBeforeSkill > 0
                ? 1 + skill.wardBonusIfSpiritBladePct / 100
                : 1) *
              lineageProf.wardPotencyMultiplier
          )
        : 0;
    const reactionWardGain =
      !isWardForbidden && maxHeroWard > 0 && reactionWardGainPct > 0
        ? Math.round(maxHeroWard * reactionWardGainPct)
        : 0;
    const guardWardGain =
      !isWardForbidden && maxHeroWard > 0 && isWardSkill ? Math.round(maxHeroWard * 0.35) : 0;
    const specOffWardGain =
      !isWardForbidden && maxHeroWard > 0
        ? hasGuardianPact
          ? Math.round(maxHeroWard * 0.1)
          : hasParagonMastery
            ? Math.round(maxHeroWard * 0.06)
            : 0
        : 0;
    const totalOffensiveWardGain =
      skillWardGain + guardWardGain + reactionWardGain + sdOffWardGain + specOffWardGain;
    if (isWardSkill) {
      nextGuard = 2;
      setHeroGuardTurns(2);
    } else if (reactionGrantsGuard && !isWardForbidden) {
      nextGuard = Math.max(nextGuard, 1);
      setHeroGuardTurns(nextGuard);
    }
    if (!isWardForbidden && totalOffensiveWardGain > 0) {
      nextWard = clampHeroWardForCap(nextWard + totalOffensiveWardGain);
      heroWardRef.current = nextWard;
      setHeroWard(nextWard);
      spawnPopup('hero', `+${totalOffensiveWardGain} WARD`, '#38BDF8');
    }

    let nextHeroHp = hpAfterCost;
    const effectiveHealPct = skill.healPct ?? 0;
    const baseSkillHeal =
      effectiveHealPct > 0 ? Math.max(8, Math.round(hero.maxHp * effectiveHealPct * offensiveBloodMult)) : 0;
    const wardAdjustedSkillHeal = isWardSkill
      ? Math.round(baseSkillHeal * lineageProf.wardPotencyMultiplier)
      : baseSkillHeal;
    const critHealGain =
      isCrit && skill.healOnCritPct
        ? Math.max(6, Math.round(hero.maxHp * (skill.healOnCritPct / 100)))
        : 0;
    const paragonSkillHeal = hasParagonMastery ? Math.max(4, Math.round(hero.maxHp * 0.06)) : 0;
    const rawTotalSkillHeal =
      wardAdjustedSkillHeal +
      reactionHealAmt +
      worldTreeSummonHeal +
      critHealGain +
      paragonSkillHeal;
    const crimsonHealBoost = ascensionId === 'blood_mage_crimson_lord' ? 1.25 : 1;
    const totalSkillHeal =
      rawTotalSkillHeal > 0
        ? Math.max(1, Math.round(rawTotalSkillHeal * (1 + runeBonuses.healReceivedPct / 100) * crimsonHealBoost))
        : 0;
    if (totalSkillHeal > 0) {
      const skillHealRes = applyHeroHealWithCrimson(hpAfterCost, totalSkillHeal, nextWard);
      nextHeroHp = skillHealRes.nextHp;
      nextWard = clampHeroWardForCap(skillHealRes.nextWard);
      heroHpRef.current = nextHeroHp;
      heroWardRef.current = nextWard;
      setHeroHp(nextHeroHp);
      if (skillHealRes.overheal > 0) {
        setHeroWard(nextWard);
        spawnPopup('hero', `+${skillHealRes.overheal} BLOOD-WARD`, '#FB7185');
      }
      spawnPopup('hero', `+${totalSkillHeal} HP`, '#10B981');
      appendLog({
        kind: 'hero',
        action: `${skill.name} Mending`,
        heal: totalSkillHeal,
        detail: `${hero.name} recovers +${totalSkillHeal} HP from ${skill.name}.`,
      });
    }
    const sdOffensiveManaGain =
      (skill.manaRestoreFlat ?? 0) +
      (dmg > 0 ? skill.manaRestoreOnHit ?? 0 : 0) +
      (isCrit ? skill.manaRestoreOnCrit ?? 0 : 0) +
      (skill.manaRestorePerSpiritBlade ? bladesBeforeSkill * skill.manaRestorePerSpiritBlade : 0);
    if (sdOffensiveManaGain > 0) {
      const nextRes = Math.min(maxHeroResource, workingResource + sdOffensiveManaGain);
      workingResource = nextRes;
      heroResourceRef.current = nextRes;
      setHeroResource(nextRes);
      spawnPopup('hero', `+${sdOffensiveManaGain} MANA`, '#38BDF8');
    }
    if (skill.combatStyle?.recoilHpPct) {
      const recoilDmg = Math.min(
        Math.max(0, nextHeroHp - 1),
        Math.max(1, Math.round(hero.maxHp * skill.combatStyle.recoilHpPct))
      );
      if (recoilDmg > 0) {
        nextHeroHp = Math.max(1, nextHeroHp - recoilDmg);
        heroHpRef.current = nextHeroHp;
        setHeroHp(nextHeroHp);
        spawnPopup('hero', `-${recoilDmg} RECOIL`, '#FB7185');
      }
    }
    if (summonSummaryNote) {
      appendLog({
        kind: 'hero',
        action: `${skill.name} Pact`,
        detail: `${hero.name} ${summonSummaryNote}!`,
      });
    }

    // Apply hybrid skill stat modifiers (e.g. Shield-Breaker Feint, Gale-Footed Flourish, Enfeebling Eclipse)
    let resolvedOffHeroStatuses = [...heroStatusList];
    let nextHeroMods = [...heroStatMods];
    let nextEnemyMods = [...enemyStatMods];
    if (skill.cleanseDebuffs === 'all') {
      resolvedOffHeroStatuses = [];
      setHeroStatusList([]);
      nextHeroMods = nextHeroMods.filter((m) => m.direction === 'up');
      setHeroEchoSilencedTurns(0);
      if (heroDoomHexTurnsRef.current > 0) syncHeroDoomHexTurns(0);
      if (heroArmorFractureStacksRef.current > 0) syncHeroArmorFracture(0);
      if (heroExposedTurnsRef.current > 0) syncHeroExposedTurns(0);
      spawnPopup('hero', 'ALL DEBUFFS CLEANSED!', '#2DD4BF');
    } else if (typeof skill.cleanseDebuffs === 'number' && skill.cleanseDebuffs > 0) {
      let rem = skill.cleanseDebuffs;
      if (heroDoomHexTurnsRef.current > 0 && rem > 0) {
        syncHeroDoomHexTurns(0);
        rem--;
        spawnPopup('hero', 'DOOM HEX CLEANSED!', '#2DD4BF');
      }
      if (heroArmorFractureStacksRef.current > 0 && rem > 0) {
        syncHeroArmorFracture(Math.max(0, heroArmorFractureStacksRef.current - 2));
        rem--;
        spawnPopup('hero', 'FRACTURE CLEANSED!', '#38BDF8');
      }
      if (heroExposedTurnsRef.current > 0 && rem > 0) {
        syncHeroExposedTurns(0);
        rem--;
      }
      if (resolvedOffHeroStatuses.length > 0 && rem > 0) {
        const take = Math.min(rem, resolvedOffHeroStatuses.length);
        resolvedOffHeroStatuses = resolvedOffHeroStatuses.slice(take);
        setHeroStatusList(resolvedOffHeroStatuses);
        rem -= take;
      }
      if (rem > 0) {
        nextHeroMods = nextHeroMods.filter((m) => {
          if (m.direction === 'down' && rem > 0) {
            rem--;
            return false;
          }
          return true;
        });
      }
    }
    if (skill.removeEnemyBuffs) {
      nextEnemyMods = nextEnemyMods.filter((m) => m.direction !== 'up');
      syncEnemyWard(0);
      syncEnemyElemResistTurns(0);
      if (bossReactiveStanceRef.current) {
        const brokenStance = bossReactiveStanceRef.current.label;
        syncBossReactiveStance(null);
        spawnPopup('enemy', 'STANCE DISPELLED!', '#38BDF8', { kind: 'synergy' });
        appendLog({
          kind: 'synergy',
          action: 'Boss Stance Dispelled',
          detail: `${skill.name} dispels ${enemyTemplate.name}'s ${brokenStance}!`,
        });
      }
      spawnPopup('enemy', 'BUFF REMOVED!', '#F59E0B', { kind: 'status' });
    }
    if (skill.postBurstExposedTurns && skill.postBurstExposedTurns > 0) {
      syncHeroExposedTurns(Math.max(heroExposedTurnsRef.current, skill.postBurstExposedTurns));
      spawnPopup('hero', `EXPOSED +20% DMG TAKEN (${skill.postBurstExposedTurns}T)!`, '#FB923C');
    }
    const hybridModNotes: string[] = [];
    const effectiveOffensiveHexPct =
      lineageProf.hexPotencyBonusPct +
      (hero.archetype === 'shadowmancer' && hero.tier >= 4 ? 15 : 0);
    if (skill.statModifiers) {
      for (const mod of skill.statModifiers) {
        const chance = mod.chance ?? 1;
        if (mod.target === 'self') {
          if (Math.random() <= chance) {
            nextHeroMods = upsertStatModifier(nextHeroMods, mod);
            hybridModNotes.push(`Hero ${formatStatModifierBadgeText(mod)}`);
            spawnPopup('hero', formatStatModifierBadgeText(mod), '#38BDF8');
          }
        } else {
          const enemyChance = Math.max(0.35, chance * (1 - levelGapMods.statusResistPenalty * 0.5));
          if (Math.random() <= enemyChance) {
            const boostedMod =
              effectiveOffensiveHexPct > 0
                ? { ...mod, pct: Math.round(mod.pct * (1 + effectiveOffensiveHexPct / 100)) }
                : mod;
            nextEnemyMods = upsertStatModifier(nextEnemyMods, boostedMod);
            hybridModNotes.push(`${enemyTemplate.name} ${formatStatModifierBadgeText(boostedMod)}`);
          }
        }
      }
      setHeroStatMods(nextHeroMods);
      setEnemyStatMods(nextEnemyMods);
      if (hybridModNotes.length > 0) {
        appendLog({
          kind: 'status',
          action: `${skill.name} Modifiers`,
          detail: hybridModNotes.join(' · '),
        });
      }
    }

    setEnemyStatusList(nextEnemyStatusList);
    const skillVfxMeta = {
      variant: heroSkillVfx.variant,
      secondaryElement: skill.secondaryElement ?? reaction?.triggerElement,
      hitCount: Math.max(heroSkillVfx.hitCount, totalHits),
    };
    const impactColor = reaction ? reaction.accentHex : skillElColor;
    const skillImpactDelay = isMagicSkill || reaction ? 220 : 120;
    scheduleTurnStep(() => {
      spawnProjectileFx('to-enemy', skill.element, impactColor, skillVfxMeta);
    }, 90);
    scheduleTurnStep(() => {
      triggerEnemyAnim(
        isMagicSkill || reaction ? 'magic-hit' : 'physical-hit',
        isMagicSkill || reaction ? impactColor : undefined,
        reaction ? 520 : 460
      );
    }, skillImpactDelay);
    spawnCombatFx(
      'enemy',
      reaction ? 'synergy' : isMagicSkill ? 'magic' : 'physical',
      impactColor,
      skill.element,
      reaction && skillElAff.outcome !== 'immune'
        ? {
            text: `${reaction.name.toUpperCase()} -${dmg}${isCrit ? ' CRIT!' : ''}${skillElAff.outcome === 'resisted' ? ' RESIST' : ''}`,
            color: reaction.accentHex,
            popupKind: 'synergy',
          }
        : {
            text:
              skillElAff.outcome === 'immune'
                ? `IMMUNE (${ELEMENT_VISUALS[skillElAff.matchedElement].shortLabel.toUpperCase()})`
                : `${skill.isTrueDamage ? 'TRUE ' : ''}-${dmg}${isCrit ? ' CRIT!' : ''}${totalHits > 1 ? ` (${totalHits}×)` : ''}${skillElAff.outcome === 'resisted' ? ' RESIST' : ''}`,
            color:
              skillElAff.outcome === 'immune' || skillElAff.outcome === 'resisted'
                ? '#94A3B8'
                : skill.isTrueDamage
                  ? '#FDE68A'
                  : statusElMod.multiplier < 0.9
                    ? '#94A3B8'
                    : isCrit
                      ? '#F59E0B'
                      : skillElColor,
            popupKind: isCrit && skillElAff.outcome !== 'immune' ? 'crit' : 'damage',
          },
      skillImpactDelay,
      skillVfxMeta
    );
    if (appliedSkillStatusIds.length > 0) {
      const stColor = STATUS_EFFECT_CATALOG[appliedSkillStatusIds[0]].colorHex;
      scheduleTurnStep(() => {
        spawnCombatFx(
          'enemy',
          'status',
          stColor,
          undefined,
          appliedSkillStatusIds.map((stId) => ({
            text: STATUS_EFFECT_CATALOG[stId].label.toUpperCase(),
            color: STATUS_EFFECT_CATALOG[stId].colorHex,
            popupKind: 'status' as const,
            statusIds: [stId],
          }))
        );
      }, 360);
    }

    let totalSkillDmg = dmg;
    if (
      dmg > 0 &&
      regionalMythicBonuses.echoStrikeChance > 0 &&
      Math.random() < regionalMythicBonuses.echoStrikeChance
    ) {
      const echoDmg = Math.max(
        1,
        Math.round(dmg * (regionalMythicBonuses.echoStrikeMultPct / 100))
      );
      totalSkillDmg += echoDmg;
      setDamageDealt((d) => d + echoDmg);
      spawnPopup('enemy', `MYTHIC ECHO -${echoDmg}`, '#FCD34D');
      appendLog({
        kind: 'synergy',
        action: 'Mythic Echo Strike',
        damage: echoDmg,
        damageType: skill.element,
        detail: `Equipped Mythic relic echoes ${skill.name} for an extra ${echoDmg} damage!`,
      });
    }
    if (dmg > 0 && regionalMythicBonuses.elementalProcs.length > 0) {
      let procTotal = 0;
      const procTags: string[] = [];
      for (const proc of regionalMythicBonuses.elementalProcs) {
        if (Math.random() < proc.chance) {
          const pDmg = Math.max(1, Math.round(dmg * (proc.powerPct / 100)));
          procTotal += pDmg;
          procTags.push(`${proc.element.toUpperCase()} -${pDmg}`);
        }
      }
      if (procTotal > 0) {
        totalSkillDmg += procTotal;
        setDamageDealt((d) => d + procTotal);
        spawnPopup('enemy', `PROC -${procTotal}`, '#FBBF24');
        appendLog({
          kind: 'synergy',
          action: 'Gear Elemental Proc',
          damage: procTotal,
          damageType: regionalMythicBonuses.elementalProcs[0]?.element ?? skill.element,
          detail: `Mythic & Tier gear triggers ${procTags.join(' + ')} bonus surge!`,
        });
      }
    }
    if (
      dmg > 0 &&
      (hero.archetype === 'mage' || ascensionId === 'sword_dancer_astral') &&
      regionalMythicBonuses.mageMultiElementEchoPct > 0
    ) {
      const mEcho = Math.max(3, Math.round(dmg * (regionalMythicBonuses.mageMultiElementEchoPct / 100)));
      totalSkillDmg += mEcho;
      setDamageDealt((d) => d + mEcho);
      spawnPopup('enemy', `ELEMENT ECHO -${mEcho}`, '#60A5FA');
      appendLog({
        kind: 'synergy',
        action: 'Multi-Element Echo',
        damage: mEcho,
        damageType: 'astral',
        detail: `${hero.name}'s Mythic relic echoes ${skill.name} across elements for ${mEcho} damage!`,
      });
    }
    if (dmg > 0 && hero.archetype === 'warden' && regionalMythicBonuses.wardenWardDetonationPct > 0 && nextWard > 0) {
      const wardDet = Math.max(4, Math.round(nextWard * (regionalMythicBonuses.wardenWardDetonationPct / 100)));
      totalSkillDmg += wardDet;
      setDamageDealt((d) => d + wardDet);
      spawnPopup('enemy', `WARD DETONATION -${wardDet}`, '#14B8A6');
      appendLog({
        kind: 'synergy',
        action: 'Ward Detonation',
        damage: wardDet,
        damageType: 'earth',
        detail: `${hero.name}'s active Ward detonates through ${skill.name} for ${wardDet} Astral-Earth damage!`,
      });
    }
    if (dmg > 0 && hero.archetype === 'warrior' && regionalMythicBonuses.warriorDualWieldBonusStrikePct > 0) {
      const dwScale = dualWieldInfo.isDualWielding ? 1 : 0.75;
      const dwSkillHit = Math.max(
        3,
        Math.round(dmg * (regionalMythicBonuses.warriorDualWieldBonusStrikePct / 100) * dwScale)
      );
      totalSkillDmg += dwSkillHit;
      setDamageDealt((d) => d + dwSkillHit);
      spawnPopup('enemy', `DW CLEAVE -${dwSkillHit}`, '#F59E0B');
    }
    if (dmg > 0 && hero.archetype === 'shadowmancer' && regionalMythicBonuses.shadowmancerMirrorWraithPct > 0) {
      const wraithCountMult = 1 + Math.min(3, nextSummons.length) * 0.35;
      const mirrorDmg = Math.max(
        3,
        Math.round(dmg * (regionalMythicBonuses.shadowmancerMirrorWraithPct / 100) * wraithCountMult)
      );
      totalSkillDmg += mirrorDmg;
      setDamageDealt((d) => d + mirrorDmg);
      spawnPopup('enemy', `MIRROR WRAITH -${mirrorDmg}`, '#A855F7');
    }
    if (
      dmg > 0 &&
      (hero.archetype === 'mage' || ascensionId === 'sword_dancer_astral') &&
      regionalMythicBonuses.omnimancerTriStatStrikePct > 0
    ) {
      const triStatSum = effectiveHeroStats.atk + effectiveHeroStats.mag + effectiveHeroStats.spd;
      const omniHit = Math.max(
        4,
        Math.round(triStatSum * (regionalMythicBonuses.omnimancerTriStatStrikePct / 100) * levelGapMods.heroOutgoingMult)
      );
      totalSkillDmg += omniHit;
      setDamageDealt((d) => d + omniHit);
      spawnPopup('enemy', `TRI-STAT OMNI -${omniHit}`, '#38BDF8');
    }
    if (
      ascensionId === 'rogue_nightblade' &&
      shadowDecoysRef.current > 0 &&
      dmg > 0
    ) {
      const decoyMirrorDmg = Math.max(2, Math.round(dmg * 0.28 * shadowDecoysRef.current));
      totalSkillDmg += decoyMirrorDmg;
      setDamageDealt((d) => d + decoyMirrorDmg);
      spawnPopup('enemy', `SHADOW DECOY×${shadowDecoysRef.current} -${decoyMirrorDmg}`, '#A78BFA');
      if (hasUltraRogueNightblade && activeEnemySummonsRef.current.length > 0) {
        const updatedESums = activeEnemySummonsRef.current
          .map((es) => ({ ...es, hp: Math.max(0, es.hp - decoyMirrorDmg) }))
          .filter((es) => es.hp > 0);
        syncEnemySummons(updatedESums);
        spawnPopup('enemy', `MIRAGE SUMMON CLEAVE -${decoyMirrorDmg}`, '#C084FC');
      }
    }

    triggerCritScreenShake(totalSkillDmg, isCrit, impactColor, true);

    const crimsonLifestealBoost = ascensionId === 'blood_mage_crimson_lord' ? 1.05 : 1;
    const explicitLifesteal =
      skill.lifestealPct && totalSkillDmg > 0
        ? Math.max(6, Math.round(totalSkillDmg * skill.lifestealPct * offensiveBloodMult * crimsonLifestealBoost))
        : 0;
    const bloodMagePassiveSiphon =
      hero.archetype === 'blood_mage' && totalSkillDmg > 0
        ? Math.max(4, Math.round(totalSkillDmg * 0.05 * crimsonLifestealBoost))
        : 0;
    const berserkerMissingRatio =
      ascensionId === 'warrior_berserker'
        ? Math.max(0, Math.min(1, (hero.maxHp - nextHeroHp) / Math.max(1, hero.maxHp)))
        : 0;
    const berserkerUltraSkillSiphon =
      hasUltraWarriorBerserker && hpAfterCost < hero.maxHp * 0.35 && totalSkillDmg > 0
        ? Math.max(4, Math.round(totalSkillDmg * 0.15))
        : 0;
    const berserkerSkillSiphon =
      (berserkerMissingRatio > 0 && totalSkillDmg > 0
        ? Math.max(2, Math.round(totalSkillDmg * (0.14 * berserkerMissingRatio)))
        : 0) + berserkerUltraSkillSiphon;
    const mythicSkillSiphon =
      regionalMythicBonuses.lifestealPct > 0 && totalSkillDmg > 0
        ? Math.max(2, Math.round(totalSkillDmg * (regionalMythicBonuses.lifestealPct / 100) * crimsonLifestealBoost))
        : 0;
    const specSkillSiphon =
      totalSkillDmg > 0
        ? hasCombatLifesteal
          ? Math.max(2, Math.round(totalSkillDmg * 0.08))
          : hasSummonLeech && nextSummons.length === 0 && !equippedPet
            ? Math.max(2, Math.round(totalSkillDmg * 0.06))
            : 0
        : 0;
    const voidHexSkillHeal =
      ascensionId === 'shadowmancer_void_channeler' && enemyStatuses.includes('cursed')
        ? Math.max(4, Math.round(hero.maxHp * 0.05))
        : 0;
    const voidHexSkillWard =
      !isWardForbidden && maxHeroWard > 0 && ascensionId === 'shadowmancer_void_channeler' && enemyStatuses.includes('cursed')
        ? scaleHeroWardGainBySuppression(Math.max(4, Math.round(maxHeroWard * 0.07)))
        : 0;
    const totalLifestealHeal =
      explicitLifesteal +
      bloodMagePassiveSiphon +
      berserkerSkillSiphon +
      mythicSkillSiphon +
      specSkillSiphon +
      voidHexSkillHeal +
      (totalSkillDmg > 0 ? affixBonuses.onHitRecovery : 0);
    if (totalLifestealHeal > 0 || voidHexSkillWard > 0) {
      const preLifestealHp = nextHeroHp;
      const healRes = applyHeroHealWithCrimson(preLifestealHp, totalLifestealHeal, nextWard);
      const legacyOverhealWard =
        !isWardForbidden &&
        maxHeroWard > 0 &&
        hero.archetype === 'blood_mage' &&
        ascensionId !== 'blood_mage_crimson_lord' &&
        regionalMythicBonuses.revenantOverhealToWardPct > 0 &&
        preLifestealHp + totalLifestealHeal > hero.maxHp
          ? Math.round(
              (preLifestealHp + totalLifestealHeal - hero.maxHp) *
                (regionalMythicBonuses.revenantOverhealToWardPct / 100)
            )
          : 0;
      nextHeroHp = healRes.nextHp;
      nextWard = clampHeroWardForCap(healRes.nextWard + voidHexSkillWard + legacyOverhealWard);
      heroHpRef.current = nextHeroHp;
      heroWardRef.current = nextWard;
      if (totalLifestealHeal > 0) setHeroHp(nextHeroHp);
      if (voidHexSkillWard > 0 || healRes.overheal > 0 || legacyOverhealWard > 0) setHeroWard(nextWard);
      if (voidHexSkillHeal > 0) {
        spawnPopup('hero', `HEX SIPHON +${voidHexSkillHeal} HP · +${voidHexSkillWard} WARD`, '#C084FC');
      } else {
        if (totalLifestealHeal > 0) spawnPopup('hero', `+${totalLifestealHeal} DRAIN`, '#FB7185');
        if (healRes.overheal + legacyOverhealWard > 0) {
          spawnPopup('hero', `+${healRes.overheal + legacyOverhealWard} OVERHEAL WARD`, '#38BDF8');
        }
      }
      if (totalLifestealHeal > 0) {
        appendLog({
          kind: 'hero',
          action:
            mythicSkillSiphon > 0 && explicitLifesteal === 0 && bloodMagePassiveSiphon === 0
              ? 'Mythic Lifesteal'
              : 'Crimson Lifesteal',
          heal: totalLifestealHeal,
          detail: `${hero.name} siphons +${totalLifestealHeal} HP from ${skill.name}.`,
        });
      }
    }
    if (isCrit && hasCritPackFrenzy) {
      const frenzyRes =
        hero.archetype === 'rogue' ? 1 : Math.max(2, Math.round(maxHeroResource * 0.06));
      workingResource = Math.min(maxHeroResource, workingResource + frenzyRes);
      heroResourceRef.current = workingResource;
      setHeroResource(workingResource);
      if (nextSummons.length > 0) {
        nextSummons = nextSummons.map((c) => ({
          ...c,
          hp: Math.min(c.maxHp, c.hp + Math.max(4, Math.round(c.maxHp * 0.12))),
        }));
        setActiveSummons(nextSummons);
      }
      spawnPopup('hero', `FRENZY +${frenzyRes} RES`, '#A855F7');
    }

    let nextEnemyHp = enemyHp;
    const isDirectTrueSkill = Boolean(skill.isTrueDamage || skill.bypassesParryAndShields);
    if (hasRiftPiercingRune && !isDirectTrueSkill && totalSkillDmg > 0) {
      const trueSplit = Math.max(1, Math.round(totalSkillDmg * 0.2));
      const normalSplit = Math.max(0, totalSkillDmg - trueSplit);
      if (normalSplit > 0) {
        nextEnemyHp = applyIncomingDamageToEnemy(normalSplit, nextEnemyHp, false, {
          extraWardPiercePct: isAstralSd ? 50 : 0,
        }).nextEnemyHp;
      }
      if (nextEnemyHp > 0) {
        nextEnemyHp = applyIncomingDamageToEnemy(trueSplit, nextEnemyHp, true, {
          extraWardPiercePct: isAstralSd ? 50 : 0,
        }).nextEnemyHp;
        grantHemorrhagicBloodWard(trueSplit, 'RIFT WARD');
      }
      spawnPopup('enemy', `RIFT-PIERCE ${trueSplit} TRUE`, '#E879F9');
    } else {
      const skillDmgRes = applyIncomingDamageToEnemy(
        totalSkillDmg,
        enemyHp,
        isDirectTrueSkill,
        { extraWardPiercePct: isAstralSd ? 50 : 0 }
      );
      nextEnemyHp = skillDmgRes.nextEnemyHp;
      if (isDirectTrueSkill && totalSkillDmg > 0) {
        grantHemorrhagicBloodWard(totalSkillDmg, 'BLOOD WARD');
      }
    }
    if (hasEchoingCascadeRune && totalSkillDmg > 0 && nextEnemyHp > 0) {
      const cascadeDmg = Math.max(1, Math.round(totalSkillDmg * 0.6));
      if (hasRiftPiercingRune && !isDirectTrueSkill) {
        const cTrue = Math.max(1, Math.round(cascadeDmg * 0.2));
        const cNorm = Math.max(0, cascadeDmg - cTrue);
        if (cNorm > 0) nextEnemyHp = applyIncomingDamageToEnemy(cNorm, nextEnemyHp, false).nextEnemyHp;
        if (nextEnemyHp > 0) {
          nextEnemyHp = applyIncomingDamageToEnemy(cTrue, nextEnemyHp, true).nextEnemyHp;
          grantHemorrhagicBloodWard(cTrue, 'RIFT WARD');
        }
      } else {
        nextEnemyHp = applyIncomingDamageToEnemy(cascadeDmg, nextEnemyHp, isDirectTrueSkill).nextEnemyHp;
        if (isDirectTrueSkill) grantHemorrhagicBloodWard(cascadeDmg, 'BLOOD WARD');
      }
      setDamageDealt((d) => d + cascadeDmg);
      spawnPopup('enemy', `ECHOING CASCADE -${cascadeDmg}`, '#38BDF8');
      appendLog({
        kind: 'synergy',
        action: `${skill.name} (Echoing Cascade)`,
        damage: cascadeDmg,
        damageType: skill.element,
        detail: `Echoing Cascade repeats ${skill.name} at 60% power for ${cascadeDmg} damage!`,
      });
    }
    if (ascensionId === 'shadowmancer_void_channeler' && totalSkillDmg > 0) {
      const voidTargetDebuffed =
        enemyStatuses.includes('cursed') || enemyStatuses.includes('armor_break');
      const voidRatio = hasUltraShadowmancerVoid
        ? voidTargetDebuffed
          ? 0.7
          : 0.45
        : voidTargetDebuffed
          ? 0.35
          : 0.18;
      const voidTrueDmg = Math.max(3, Math.round(totalSkillDmg * voidRatio));
      if (nextEnemyHp > 0) {
        const voidRes = applyIncomingDamageToEnemy(voidTrueDmg, nextEnemyHp, true);
        nextEnemyHp = voidRes.nextEnemyHp;
        grantHemorrhagicBloodWard(voidTrueDmg, 'BLOOD WARD');
        setDamageDealt((d) => d + voidTrueDmg);
        spawnPopup('enemy', `VOID TRUE -${voidTrueDmg}`, '#E879F9');
      }
      if (hasUltraShadowmancerVoid && activeEnemySummonsRef.current.length > 0) {
        const updatedESums = activeEnemySummonsRef.current
          .map((es) => ({ ...es, hp: Math.max(0, es.hp - voidTrueDmg) }))
          .filter((es) => es.hp > 0);
        syncEnemySummons(updatedESums);
        spawnPopup('enemy', `RIFT CASCADE -${voidTrueDmg}`, '#E879F9');
      }
    }
    if (ascensionId === 'monk_eight_limb' && totalSkillDmg > 0 && nextEnemyHp > 0) {
      const shockScale = 0.35 * (1 + (ascensionMasteryBonuses.mechanicPctByOrder[3] ?? 0) / 100);
      const shockSkillDmg = Math.max(3, Math.round(totalSkillDmg * shockScale));
      const shockRes = applyIncomingDamageToEnemy(shockSkillDmg, nextEnemyHp);
      nextEnemyHp = shockRes.nextEnemyHp;
      setDamageDealt((d) => d + shockSkillDmg);
      spawnPopup('enemy', `SPECTRAL SHOCKWAVE -${shockSkillDmg}`, '#FACC15');
      appendLog({
        kind: 'synergy',
        action: 'Spectral Palm Shockwave',
        damage: shockSkillDmg,
        damageType: skill.element,
        detail: `Eight-Limb Grandmaster releases a Spectral Palm Shockwave for +${shockSkillDmg} Chi damage!`,
      });
    }
    const astralSkillEchoMasteryPct = isAstralMonk ? (ascensionMasteryBonuses.mechanicPctByOrder[4] ?? 0) : 0;
    if ((hasUltraMonkAstral || (isAstralMonk && astralSkillEchoMasteryPct > 0)) && totalSkillDmg > 0 && nextEnemyHp > 0) {
      const echoRatio = (hasUltraMonkAstral ? 0.5 : 0.25) * (1 + astralSkillEchoMasteryPct / 100);
      const celestialSkillEcho = Math.max(3, Math.round(totalSkillDmg * echoRatio));
      const celestialRes = applyIncomingDamageToEnemy(celestialSkillEcho, nextEnemyHp, true);
      nextEnemyHp = celestialRes.nextEnemyHp;
      grantHemorrhagicBloodWard(celestialSkillEcho, 'BLOOD WARD');
      setDamageDealt((d) => d + celestialSkillEcho);
      spawnPopup('enemy', `CELESTIAL ECHO -${celestialSkillEcho} TRUE`, '#38BDF8');
      appendLog({
        kind: 'synergy',
        action: 'Firmament Celestial Echo',
        damage: celestialSkillEcho,
        damageType: 'astral',
        detail: `Astral Monk echoes ${skill.name} for +${celestialSkillEcho} Celestial True Damage (${Math.round(echoRatio * 100)}%)!`,
      });
    }
    if (skill.splashSecondaryPct && totalSkillDmg > 0 && activeEnemySummonsRef.current.length > 0) {
      const splashDmg = Math.max(1, Math.round(totalSkillDmg * (skill.splashSecondaryPct / 100)));
      const updatedESums = activeEnemySummonsRef.current
        .map((es) => ({ ...es, hp: Math.max(0, es.hp - splashDmg) }))
        .filter((es) => es.hp > 0);
      activeEnemySummonsRef.current = updatedESums;
      setActiveEnemySummons(updatedESums);
      spawnPopup('enemy', `CLEAVE SUMMONS -${splashDmg}`, '#38BDF8');
    }
    if (dualWieldInfo.isOffHandLockedByTwoHander && totalSkillDmg > 0 && nextEnemyHp > 0) {
      const secondHitDmg = Math.max(1, Math.round(totalSkillDmg * 0.33));
      const secondHitRes = applyIncomingDamageToEnemy(secondHitDmg, nextEnemyHp);
      nextEnemyHp = secondHitRes.nextEnemyHp;
      setDamageDealt((d) => d + secondHitDmg);
      spawnPopup('enemy', `2H ×2 -${secondHitDmg}`, '#F59E0B');
      appendLog({
        kind: 'hero',
        action: `${skill.name} (2H Follow-Up · 33%)`,
        damage: secondHitDmg,
        damageType: skill.element,
        detail: `Two-handed weapon mastery strikes a second time for ${secondHitDmg} damage (33% of first hit)!`,
      });
    }
    if (
      dualWieldInfo.isBowPairedWithQuiver &&
      skill.skillKind === 'skill' &&
      totalSkillDmg > 0 &&
      nextEnemyHp > 0 &&
      Math.random() * 100 < dualWieldInfo.bowQuiverFollowUpChancePct
    ) {
      const quiverArrowDmg = Math.max(2, Math.round(totalSkillDmg * 0.28));
      const quiverHitRes = applyIncomingDamageToEnemy(quiverArrowDmg, nextEnemyHp);
      nextEnemyHp = quiverHitRes.nextEnemyHp;
      setDamageDealt((d) => d + quiverArrowDmg);
      if (
        nextEnemyHp > 0 &&
        Math.random() < 0.35 * (1 - levelGapMods.statusResistPenalty)
      ) {
        nextEnemyStatusList = applyEnemyStatus(nextEnemyStatusList, quiverVolleyStatusId);
      }
      spawnPopup('enemy', `QUIVER VOLLEY -${quiverArrowDmg}`, '#84CC16');
      appendLog({
        kind: 'hero',
        action: `${skill.name} (Quiver Follow-Up Arrow)`,
        damage: quiverArrowDmg,
        damageType: 'physical',
        detail: `Paired Off-Hand Quiver looses a follow-up arrow for ${quiverArrowDmg} damage (${dualWieldInfo.bowQuiverFollowUpChancePct}% Volley)!`,
      });
    }

    if (
      hero.archetype === 'rogue' &&
      regionalMythicBonuses.rogueStealthDoubleVolley &&
      (heroEvadeTurns > 0 || windDodgeTurns > 0) &&
      totalSkillDmg > 0 &&
      nextEnemyHp > 0
    ) {
      const stealthSkillVolley = Math.max(3, Math.round(totalSkillDmg * 0.42));
      const svRes = applyIncomingDamageToEnemy(stealthSkillVolley, nextEnemyHp);
      nextEnemyHp = svRes.nextEnemyHp;
      setDamageDealt((d) => d + stealthSkillVolley);
      spawnPopup('enemy', `PHANTOM VOLLEY -${stealthSkillVolley}`, '#C084FC');
      appendLog({
        kind: 'synergy',
        action: 'Shadow Ambush Volley',
        damage: stealthSkillVolley,
        damageType: skill.element,
        detail: `Evade-cloaked Mythic gear unleashes an extra Phantom Volley for ${stealthSkillVolley} damage!`,
      });
    }

    if (
      regionalMythicBonuses.wardenPackCommandOnSkillChance > 0 &&
      nextSummons.length > 0 &&
      nextEnemyHp > 0 &&
      Math.random() < regionalMythicBonuses.wardenPackCommandOnSkillChance
    ) {
      const cmdComp = [...nextSummons].sort((a, b) => b.powerMultiplier - a.powerMultiplier)[0];
      if (cmdComp) {
        const cmdDmg = Math.max(
          8,
          Math.round(effectiveHeroStats.mag * cmdComp.powerMultiplier * 1.55 * levelGapMods.heroOutgoingMult)
        );
        const cmdRes = applyIncomingDamageToEnemy(cmdDmg, nextEnemyHp);
        nextEnemyHp = cmdRes.nextEnemyHp;
        setDamageDealt((d) => d + cmdDmg);
        triggerSummonIntercept(cmdComp.uid, 'block', '#14B8A6', `COMMAND -${cmdDmg}`);
        spawnPopup('enemy', `${cmdComp.name.toUpperCase()} -${cmdDmg}`, '#14B8A6');
        appendLog({
          kind: 'synergy',
          action: 'Mythic Pack Command',
          damage: cmdDmg,
          damageType: cmdComp.element,
          detail: `${cmdComp.name} answers ${skill.name} with an immediate Pack Command strike for ${cmdDmg} damage!`,
        });
      }
    }

    // Sword-Dancer Soul-Forged Edge: manifest Spirit Blades & trigger follow-up astral slashes
    if (hero.archetype === 'sword_dancer') {
      if (skill.spiritBladeGain && !skill.triggersSpiritBladeSlashCount) {
        const nextBlades = syncSpiritBlades(spiritBladesRef.current + skill.spiritBladeGain);
        soundFx.playShehaiManifest();
        spawnPopup('hero', `SPIRIT BLADE (${nextBlades}/${maxSpiritBlades})`, '#38BDF8');
      } else if (skill.spiritBladeGainOnCritOrKill && (isCrit || nextEnemyHp <= 0)) {
        const nextBlades = syncSpiritBlades(spiritBladesRef.current + skill.spiritBladeGainOnCritOrKill);
        soundFx.playShehaiManifest();
        spawnPopup('hero', `SPIRIT BLADE (${nextBlades}/${maxSpiritBlades})`, '#38BDF8');
      } else if (
        !skill.consumesSpiritBlades &&
        !skill.detonatesWardsAndBlades &&
        !skill.triggersSpiritBladeSlashCount &&
        (skill.skillTag === 'sword_form' || skill.skillKind === 'skill') &&
        spiritBladesRef.current < maxSpiritBlades
      ) {
        const nextBlades = syncSpiritBlades(spiritBladesRef.current + 1);
        soundFx.playShehaiManifest();
        spawnPopup('hero', `SPIRIT BLADE (${nextBlades}/${maxSpiritBlades})`, '#38BDF8');
      }

      const shouldFollowUp =
        nextEnemyHp > 0 &&
        spiritBladesRef.current > 0 &&
        !skill.consumesSpiritBlades &&
        !skill.detonatesWardsAndBlades &&
        !skill.triggersSpiritBladeSlashCount &&
        (skill.skillTag === 'sword_form' ||
          skill.skillKind === 'skill' ||
          Boolean(skill.triggersSpiritBladeFollowUpOnFinalHit) ||
          Boolean(skill.extraFollowUpIfTwoBlades && spiritBladesRef.current >= 2));
      if (shouldFollowUp) {
        const slashesPerBlade =
          skill.extraFollowUpIfTwoBlades && spiritBladesRef.current >= 2 ? 2 : 1;
        const sdFollow = resolveSwordDancerSpiritBladeFollowUps(
          spiritBladesRef.current,
          nextEnemyHp,
          skill.name,
          undefined,
          slashesPerBlade
        );
        nextEnemyHp = sdFollow.nextEnemyHp;
      }
      if (
        hasUltraSdAstral &&
        (skill.skillTag === 'sword_form' ||
          skill.scalesOffIntRanged ||
          Boolean(skill.triggersSpiritBladeSlashCount))
      ) {
        if (cost > 0 && !isFreeCast) {
          const nomadRefund = Math.max(2, Math.round(cost * 0.5));
          const refundedRes = Math.min(maxHeroResource, workingResource + nomadRefund);
          workingResource = refundedRes;
          heroResourceRef.current = refundedRes;
          setHeroResource(refundedRes);
          spawnPopup('hero', `NOMAD REFUND +${nomadRefund} MP`, '#818CF8');
        }
        if (nextEnemyHp > 0 && spiritBladesRef.current > 0) {
          const nomadVolley = resolveSwordDancerSpiritBladeFollowUps(
            spiritBladesRef.current,
            nextEnemyHp,
            `${skill.name} (Nomad Echo)`
          );
          nextEnemyHp = nomadVolley.nextEnemyHp;
        }
      }
    }

    const stagOff = triggerSpiritWardenStagFollow(
      nextEnemyHp,
      nextHeroHp,
      nextWard,
      nextSummons,
      skill.name
    );
    nextEnemyHp = stagOff.nextEnemyHp;
    nextHeroHp = stagOff.nextHeroHp;
    nextWard = stagOff.nextHeroWard;

    if (nextEnemyHp > 0 && (skill.skillKind === 'spell' || skillTriadElements.some((el) => el !== 'physical'))) {
      const triadOff = advanceAstralTriad(skillTriadElements, nextEnemyHp, skillImpactDelay + 220);
      nextEnemyHp = triadOff.nextEnemyHp;
    }

    if (isCrit && nextEnemyHp > 0) {
      const reactiveCritSkillRes = fireReactiveLinkedSkill('CRIT', nextEnemyHp, nextEnemyStatusList);
      if (reactiveCritSkillRes.dmgDealtNow > 0) {
        nextEnemyHp = reactiveCritSkillRes.nextEnemyHp;
        nextEnemyStatusList = reactiveCritSkillRes.nextEnemyStatuses;
      }
    }

    setEnemyHp(nextEnemyHp);

    addTurnResonanceCharge({
      isCrit,
      hitsWeakness: skillElements.some((el) => enemyTemplate.weakness === el),
    });

    resolveEnemyTurn(
      nextHeroHp,
      nextEnemyHp,
      nextEnemyStatusList,
      resolvedOffHeroStatuses,
      nextGuard,
      nextEvade,
      reaction ? 760 : 660,
      nextHeroMods,
      nextEnemyMods,
      nextSummons,
      false,
      { ward: nextWard, windDodgeTurns: nextWindDodge }
    );
  };

  const executeEchoSurge = () => {
    if (
      uiCommandLocked ||
      heroIsStunned ||
      heroEchoSilencedTurns > 0 ||
      !echoSurgeSpec ||
      soulResonance <= 0
    ) {
      return;
    }
    if (coopModeRef.current === 'guest') {
      sendGuestCombatAction({ actionId: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, kind: 'strike' });
      return;
    }

    const currentCharge = Math.min(ECHO_SURGE_MAX_RESONANCE, soulResonance);
    const potency = currentCharge / 100;
    const isPeakUltimate = currentCharge >= ECHO_SURGE_MAX_RESONANCE;

    defendedThisTurnRef.current = false;
    setIsBusy(true);
    onEchoTriggered?.();
    setSoulResonance(0);
    setHeldPeakResonanceTurns(0);

    const surgeElColor = ELEMENT_VISUALS[echoSurgeSpec.element].accentHex;
    soundFx.playSynergy();
    triggerHeroAnim('ritual-cast', surgeElColor, 740);
    const surgeCastVariant: VfxSkillVariant = echoSurgeSpec.fullPartyWardAndTurnImmunity
      ? 'bastion_ward'
      : echoSurgeSpec.detonateAllDotsAndPermDefDown
        ? 'nova_eruption'
        : echoSurgeSpec.lineId === 'impact'
          ? 'sky_bombard'
          : 'convergence_ult';
    spawnCastFx('hero', 'synergy', echoSurgeSpec.element, surgeElColor, {
      variant: surgeCastVariant,
      secondaryElement: 'astral',
    });
    spawnCombatFx('hero', 'synergy', surgeElColor, echoSurgeSpec.element, undefined, 0, {
      variant: surgeCastVariant,
      secondaryElement: 'astral',
    });
    triggerSynergyRecoil();

    let nextHeroStatusList = [...heroStatusList];
    let nextHeroMods = [...heroStatMods];
    let nextEnemyMods = [...enemyStatMods];
    let nextGuard = heroGuardTurns;
    let nextEvade = heroEvadeTurns;
    let nextWindDodge = windDodgeTurns;
    let nextWard = heroWard;
    let nextTurnImmunity = heroTurnImmunity;
    let nextTimelineSkipTurns = enemyTimelineSkipTurns;
    let nextSummons = [...activeSummons];

    const surgeHeroStats = computeModifiedCombatStats(
      heroStats,
      buildHeroModsWithSummonAuras(nextHeroMods, nextSummons)
    );
    const surgeEnemyStats = computeModifiedCombatStats(
      {
        atk: enemyTemplate.atk,
        mag: enemyTemplate.mag,
        def: enemyTemplate.def,
        spd: enemyTemplate.spd + (activeBossPhase?.spdBoost ?? 0),
        crit: 8,
      },
      nextEnemyMods
    );

    const summaryNotes: string[] = [`${currentCharge}% Resonance`];
    let dmg = 0;
    let isCrit = false;
    let nextEnemyStatusList = [...enemyStatusList];
    let reaction: SynergyReaction | null = null;
    let nextHeroHp = heroHp;

    let surgeHealAmt = 0;

    // 1. Cleanse & Ward Recovery (Aegis Line: Ancestral Bulwark)
    if (echoSurgeSpec.fullPartyWardAndTurnImmunity) {
      const wardGain = !isWardForbidden && maxHeroWard > 0 ? Math.max(5, Math.round(maxHeroWard * potency)) : 0;
      nextWard =
        wardGain > 0
          ? isPeakUltimate
            ? Math.max(heroWardRef.current, maxHeroWard)
            : clampHeroWardForCap(heroWardRef.current + wardGain)
          : 0;
      heroWardRef.current = nextWard;
      setHeroWard(nextWard);
      if (wardGain > 0) {
        summaryNotes.push(`+${nextWard} Party Ward${isPeakUltimate ? ' (100%)' : ''}`);
      }

      if (nextSummons.length > 0) {
        nextSummons = nextSummons.map((c) => ({
          ...c,
          hp: isPeakUltimate
            ? c.maxHp
            : Math.min(c.maxHp, c.hp + Math.max(4, Math.round(c.maxHp * potency))),
        }));
        setActiveSummons(nextSummons);
        summaryNotes.push(isPeakUltimate ? 'Companions 100% HP' : 'Companions Mended');
      }

      const healAmt = Math.max(
        8,
        Math.round(
          hero.maxHp *
            0.42 *
            potency *
            lineageProf.wardPotencyMultiplier *
            (ascensionId === 'blood_mage_crimson_lord' ? 1.05 : 1)
        )
      );
      surgeHealAmt += healAmt;
      const aegisHealRes = applyHeroHealWithCrimson(heroHp, healAmt, nextWard);
      nextHeroHp = aegisHealRes.nextHp;
      nextWard = clampHeroWardForCap(aegisHealRes.nextWard);
      heroHpRef.current = nextHeroHp;
      heroWardRef.current = nextWard;
      setHeroHp(nextHeroHp);
      setHeroWard(nextWard);
      if (aegisHealRes.overheal > 0) {
        spawnPopup('hero', `+${aegisHealRes.overheal} BLOOD-WARD`, '#FB7185');
      }
      spawnPopup('hero', wardGain > 0 ? `+${healAmt} HP · +${wardGain} WARD` : `+${healAmt} HP`, '#4BA3C7');

      if (isPeakUltimate) {
        nextHeroStatusList = [];
        setHeroStatusList([]);
        nextHeroMods = nextHeroMods.filter((m) => m.direction === 'up');
        setHeroStatMods(nextHeroMods);
        nextGuard = 3;
        setHeroGuardTurns(3);
        nextTurnImmunity = true;
        setHeroTurnImmunity(true);
        summaryNotes.push('All Debuffs Purged', 'TURN IMMUNITY (Absorbs Next Attack)');
      } else {
        nextGuard = Math.max(nextGuard, currentCharge >= 60 ? 2 : 1);
        setHeroGuardTurns(nextGuard);
        if (currentCharge >= 50 && nextHeroStatusList.length > 0) {
          nextHeroStatusList = nextHeroStatusList.slice(1);
          setHeroStatusList(nextHeroStatusList);
          summaryNotes.push('Cleansed 1 Affliction');
        }
      }
    } else {
      // Non-Aegis secondary Cleanse / Heal / Summon linear scaling
      if (echoSurgeSpec.cleanseHeroNegativeStatuses && currentCharge >= 65 && nextHeroStatusList.length > 0) {
        nextHeroStatusList = isPeakUltimate ? [] : nextHeroStatusList.slice(1);
        setHeroStatusList(nextHeroStatusList);
        summaryNotes.push('Cleansed');
      }
      if (echoSurgeSpec.guardTurns > 0 && !isWardForbidden) {
        const gTurns = Math.max(1, Math.round(echoSurgeSpec.guardTurns * potency));
        nextGuard = Math.max(nextGuard, gTurns);
        setHeroGuardTurns(nextGuard);
        const partialWard = maxHeroWard > 0 ? Math.round(maxHeroWard * 0.35 * potency) : 0;
        if (partialWard > 0) {
          nextWard = clampHeroWardForCap(heroWardRef.current + partialWard);
          heroWardRef.current = nextWard;
          setHeroWard(nextWard);
        }
      }
      if (echoSurgeSpec.evadeTurns > 0) {
        const eTurns = Math.max(1, Math.round(echoSurgeSpec.evadeTurns * potency));
        nextEvade = Math.max(nextEvade, eTurns);
        setHeroEvadeTurns(nextEvade);
      }
      if (echoSurgeSpec.healPct > 0) {
        const healAmt = Math.max(
          6,
          Math.round(
            hero.maxHp *
              echoSurgeSpec.healPct *
              potency *
              (ascensionId === 'blood_mage_crimson_lord' ? 1.25 : 1)
          )
        );
        surgeHealAmt += healAmt;
        const surgeHealRes = applyHeroHealWithCrimson(heroHp, healAmt, nextWard);
        nextHeroHp = surgeHealRes.nextHp;
        nextWard = clampHeroWardForCap(surgeHealRes.nextWard);
        heroHpRef.current = nextHeroHp;
        heroWardRef.current = nextWard;
        setHeroHp(nextHeroHp);
        if (surgeHealRes.overheal > 0) {
          setHeroWard(nextWard);
          spawnPopup('hero', `+${surgeHealRes.overheal} BLOOD-WARD`, '#FB7185');
        }
        spawnPopup('hero', `+${healAmt} HP`, '#10B981');
        summaryNotes.push(`+${healAmt} HP`);
      }
      if (echoSurgeSpec.summon && isPeakUltimate) {
        const sRes = applySummonFromSpec(echoSurgeSpec.summon, nextSummons);
        nextSummons = sRes.nextSummons;
        setActiveSummons(nextSummons);
        summaryNotes.push(sRes.summaryText);
      }
    }

    // 2. Calamity Line: Detonate All Active DoT Ticks + Permanent 50% DEF Down
    if (echoSurgeSpec.detonateAllDotsAndPermDefDown) {
      let remainingDotTotal = 0;
      const dotBreakdowns: string[] = [];
      const enemyStatusIds = nextEnemyStatusList.map((s) => s.id);
      for (const st of nextEnemyStatusList) {
        if (STATUS_EFFECT_CATALOG[st.id].isDot) {
          let tick = computeStatusDotDamage(
            st.id,
            st.potencyLevel,
            enemyTemplate.hp,
            nextEnemyStatusList.length
          );
          const dotMod = computeStatusDotModifier(st.id, enemyStatusIds, activeWeather);
          let dotLineageMult = 1.0;
          if (lineageProf.statusDotPotencyBonusPct > 0) {
            dotLineageMult *= 1 + lineageProf.statusDotPotencyBonusPct / 100;
          }
          if (st.id === 'bleeding' && lineageProf.physicalBleedDmgBonusPct > 0) {
            dotLineageMult *= 1 + lineageProf.physicalBleedDmgBonusPct / 100;
          }
          if (st.id === 'bleeding' && (lineageProf.bloodMagicBonusPct ?? 0) > 0) {
            dotLineageMult *= 1 + (lineageProf.bloodMagicBonusPct ?? 0) / 100;
          }
          tick = Math.max(
            1,
            Math.round(tick * dotMod.multiplier * dotLineageMult * levelGapMods.heroOutgoingMult)
          );
          const remainingForStatus = tick * Math.max(1, st.turnsLeft);
          remainingDotTotal += remainingForStatus;
          dotBreakdowns.push(`${STATUS_EFFECT_CATALOG[st.id].label} (${st.turnsLeft}T=${remainingForStatus})`);
        }
      }

      const detonatedDotDmg = Math.round(remainingDotTotal * potency);
      const baseCalamityOffensive = Math.max(surgeHeroStats.atk, surgeHeroStats.mag);
      const baseEruption = Math.max(
        levelGapMods.minChipFloor,
        Math.round(
          (baseCalamityOffensive * echoSurgeSpec.powerMultiplier * potency -
            surgeEnemyStats.def * 0.25)
        )
      );
      dmg = baseEruption + detonatedDotDmg;
      if (shadowWeaverWieldsStaff) {
        dmg = Math.round(dmg * 0.85);
      }
      if (ascensionId === 'mage_astral_omnimancer') {
        dmg = Math.round(dmg * 1.25);
      }
      if (ascensionId === 'blood_mage_crimson_lord') {
        const cFrac = Math.max(0, Math.min(1, (1 - heroHp / Math.max(1, hero.maxHp)) / 0.85));
        if (cFrac > 0) dmg = Math.round(dmg * (1 + cFrac));
      }
      if (
        enemyElemResistRef.current > 0 &&
        echoSurgeSpec.element !== 'physical' &&
        ascensionId !== 'monk_astral'
      ) {
        dmg = Math.max(1, Math.round(dmg * 0.65));
      }

      if (isPeakUltimate) {
        if (remainingDotTotal > 0) {
          nextEnemyStatusList = nextEnemyStatusList.filter((s) => !STATUS_EFFECT_CATALOG[s.id].isDot);
          summaryNotes.push(`Detonated ${detonatedDotDmg} Remaining DoT (${dotBreakdowns.join(', ')})`);
        }
        nextEnemyMods = upsertStatModifier(nextEnemyMods, {
          id: 'perm_def_down',
          target: 'enemy',
          stat: 'def',
          direction: 'down',
          durationType: 'permanent',
          pct: 50,
        });
        setEnemyStatMods(nextEnemyMods);
        summaryNotes.push('Permanent -50% DEF (∞)');
      } else {
        if (detonatedDotDmg > 0) {
          summaryNotes.push(`Detonated ${detonatedDotDmg} DoT (${currentCharge}%)`);
        }
        const scaledDefDown = Math.max(10, Math.round(50 * potency));
        nextEnemyMods = upsertStatModifier(nextEnemyMods, {
          id: 'temp_def_down',
          target: 'enemy',
          stat: 'def',
          direction: 'down',
          durationType: 'temp',
          pct: scaledDefDown,
          turns: 2,
        });
        setEnemyStatMods(nextEnemyMods);
        summaryNotes.push(`-${scaledDefDown}% DEF (2T)`);
      }

      setDamageDealt((d) => d + dmg);
      triggerEnemyAnim('magic-hit', '#EF4444', 540);
      spawnCombatFx('enemy', 'synergy', '#EF4444', 'fire', undefined, 0, {
        variant: 'nova_eruption',
        secondaryElement: echoSurgeSpec.element,
      });
      if (
        detonatedDotDmg > 0 ||
        isPeakUltimate ||
        dmg >= Math.max(20, Math.round(enemyTemplate.hp * 0.1))
      ) {
        triggerSynergyImpactFeedback('#EF4444', dmg, true, isPeakUltimate);
      }
      spawnPopup(
        'enemy',
        isPeakUltimate ? `PYRE OF AGES -${dmg}` : `PYRE (${currentCharge}%) -${dmg}`,
        '#EF4444'
      );
    } else if (echoSurgeSpec.powerMultiplier > 0) {
      // 3. Impact Line (Shattered Timeline) or Harmonic Burst — Linearly scaled by potency
      const offensiveStat = Math.max(surgeHeroStats.atk, surgeHeroStats.mag);
      isCrit =
        (isPeakUltimate && echoSurgeSpec.guaranteedCrit) ||
        Math.random() * 100 < surgeHeroStats.crit + regionalMythicBonuses.critBonus;

      const bypassAll = isPeakUltimate && echoSurgeSpec.bypassAllWardAndArmor;
      const defFactor = bypassAll
        ? 0
        : surgeEnemyStats.def * Math.max(0.08, 0.35 * (1 - echoSurgeSpec.ignoreDefPct * potency));

      const surgeCrimsonFrac =
        ascensionId === 'blood_mage_crimson_lord'
          ? Math.max(0, Math.min(1, (1 - heroHp / Math.max(1, hero.maxHp)) / 0.85))
          : 0;
      const scaledPower = echoSurgeSpec.powerMultiplier * potency;
      dmg = Math.max(
        Math.max(4, Math.round(levelGapMods.minChipFloor * potency)),
        Math.round((offensiveStat * scaledPower - defFactor) * (isCrit ? 1.55 + surgeCrimsonFrac : 1))
      );

      if (echoSurgeSpec.executeBonusBelow50Pct > 0 && enemyHp <= enemyTemplate.hp * 0.5) {
        dmg = Math.round(dmg * (1 + echoSurgeSpec.executeBonusBelow50Pct * potency));
      }

      const statusElMod = computeStatusElementDamageModifier(enemyStatuses, echoSurgeSpec.element);
      dmg = Math.max(1, Math.round(dmg * statusElMod.multiplier));

      const surgeLineageElMod = getLineageElementDamageMultiplier(
        hero.archetype,
        echoSurgeSpec.element
      );
      if (surgeLineageElMod.multiplier !== 1) {
        dmg = Math.max(1, Math.round(dmg * surgeLineageElMod.multiplier));
      }

      const bossBonusPct = (hasCrownHorizon ? 25 : 0) + regionalMythicBonuses.bossDmgBonusPct;
      if (bossBonusPct > 0 && enemyTemplate.isBoss) {
        dmg = Math.round(dmg * (1 + bossBonusPct / 100));
      }
      const surgeElAff = resolveEnemyElementMultiplier(
        enemyTemplate,
        [echoSurgeSpec.element],
        1.25,
        ascensionId === 'monk_astral'
      );
      if (surgeElAff.outcome === 'immune') {
        dmg = 0;
        summaryNotes.push(`${ELEMENT_VISUALS[echoSurgeSpec.element].label} Immune (0 DMG)`);
      } else {
        if (surgeElAff.multiplier !== 1) {
          dmg = Math.max(1, Math.round(dmg * surgeElAff.multiplier));
          if (surgeElAff.outcome === 'resisted') {
            summaryNotes.push(`${ELEMENT_VISUALS[echoSurgeSpec.element].label} Resisted (-50%)`);
          }
        }
        dmg = applyWeatherElementMultiplier(dmg, echoSurgeSpec.element, activeWeather);
        if (
          enemyElemResistRef.current > 0 &&
          echoSurgeSpec.element !== 'physical' &&
          ascensionId !== 'monk_astral' &&
          !(isPeakUltimate && echoSurgeSpec.bypassAllWardAndArmor)
        ) {
          dmg = Math.max(1, Math.round(dmg * 0.65));
        }
        if (shadowWeaverWieldsStaff) {
          dmg = Math.round(dmg * 0.85);
        }
        if (ascensionId === 'mage_astral_omnimancer') {
          dmg = Math.round(dmg * 1.25);
        }
        if (surgeCrimsonFrac > 0) {
          dmg = Math.round(dmg * (1 + surgeCrimsonFrac));
        }
        dmg = Math.max(1, Math.round(dmg * levelGapMods.heroOutgoingMult));
      }

      reaction = checkSynergyReaction(enemyStatuses, echoSurgeSpec.element);
      if (reaction) {
        if (surgeElAff.outcome !== 'immune') {
          const reactionMult = 1 + (reaction.bonusMultiplier - 1) * potency;
          dmg = Math.max(1, Math.round(dmg * reactionMult));
        }
        if (reaction.consumesStatus !== false) {
          nextEnemyStatusList = nextEnemyStatusList.filter(
            (s) => s.id !== reaction!.requiredStatus
          );
        }
        setSynergiesTriggered((c) => c + 1);
      }

      if (echoSurgeSpec.bypassAllWardAndArmor && isPeakUltimate) {
        summaryNotes.push('100% Armor/Ward Bypass');
      }
      if (echoSurgeSpec.skipEnemyNextQueueSlot && isPeakUltimate) {
        if (isBossWithRaidMechanics && bossUnstoppableTurnsRef.current > 0) {
          spawnPopup('enemy', `UNSTOPPABLE (${bossUnstoppableTurnsRef.current}T) · SKIP RESISTED`, '#F59E0B');
          summaryNotes.push('Bonus Turn (Boss Unstoppable resisted Queue Skip)');
        } else {
          nextTimelineSkipTurns = 1;
          setEnemyTimelineSkipTurns(1);
          const nextAfterPeakStun = applyEnemyStatus(nextEnemyStatusList, 'stunned');
          nextEnemyStatusList = nextAfterPeakStun;
          summaryNotes.push('Immediate Bonus Turn + Enemy Queue Slot Skipped');
        }
      } else if (echoSurgeSpec.lineId === 'impact' && Math.random() < potency * 0.85) {
        const nextAfterEchoStun = applyEnemyStatus(nextEnemyStatusList, 'stunned');
        if (nextAfterEchoStun !== nextEnemyStatusList) {
          nextEnemyStatusList = nextAfterEchoStun;
          summaryNotes.push('Staggered (Stun)');
        }
      }

      setDamageDealt((d) => d + dmg);
      const echoImpactVfx = {
        variant: (echoSurgeSpec.lineId === 'impact' ? 'sky_bombard' : 'convergence_ult') as VfxSkillVariant,
        secondaryElement: reaction?.triggerElement ?? 'astral',
      };
      scheduleTurnStep(() => {
        spawnProjectileFx('to-enemy', echoSurgeSpec.element, reaction ? reaction.accentHex : surgeElColor, echoImpactVfx);
      }, 105);
      scheduleTurnStep(() => {
        triggerEnemyAnim('magic-hit', reaction ? reaction.accentHex : surgeElColor, 560);
      }, 250);
      spawnCombatFx(
        'enemy',
        'synergy',
        reaction ? reaction.accentHex : surgeElColor,
        echoSurgeSpec.element,
        undefined,
        250,
        echoImpactVfx
      );
      if (
        (reaction || isPeakUltimate) &&
        dmg >= Math.max(16, Math.round(enemyTemplate.hp * 0.09))
      ) {
        triggerSynergyImpactFeedback(
          reaction ? reaction.accentHex : surgeElColor,
          dmg,
          isCrit || isPeakUltimate,
          Boolean(reaction && isPeakUltimate)
        );
      }
      triggerCritScreenShake(dmg, isCrit, reaction ? reaction.accentHex : surgeElColor, true);
      spawnPopup(
        'enemy',
        `${echoSurgeSpec.name.toUpperCase()} (${currentCharge}%) -${dmg}${isCrit ? ' CRIT!' : ''}`,
        reaction ? reaction.accentHex : surgeElColor
      );
    }

    // Apply partial/full Echo status inflictions & Wind Surge Evasion/Stun
    const appliedSurgeStatusIds: StatusEffectId[] = [];
    if (echoSurgeSpec.element === 'wind') {
      nextWindDodge = Math.max(nextWindDodge, 2);
      nextEvade = Math.max(nextEvade, 2);
      setWindDodgeTurns(nextWindDodge);
      setHeroEvadeTurns(nextEvade);
      spawnPopup('hero', 'WIND DODGE UP!', '#2DD4BF');
      if (Math.random() < 0.65 * potency * (1 - levelGapMods.statusResistPenalty)) {
        const nextAfterWindEcho = applyEnemyStatus(nextEnemyStatusList, 'stunned');
        if (nextAfterWindEcho !== nextEnemyStatusList) {
          nextEnemyStatusList = nextAfterWindEcho;
          appliedSurgeStatusIds.push('stunned');
        }
      }
      summaryNotes.push('Wind Evasion +20% (2T)');
    }
    if (echoSurgeSpec.inflictStatuses.length > 0 && !echoSurgeSpec.fullPartyWardAndTurnImmunity) {
      const resistFactor = 1 - levelGapMods.statusResistPenalty;
      for (const st of echoSurgeSpec.inflictStatuses) {
        if (Math.random() < st.chance * potency * resistFactor) {
          const nextAfterSurgeSt = applyEnemyStatus(nextEnemyStatusList, st.id, st.duration);
          if (nextAfterSurgeSt !== nextEnemyStatusList) {
            nextEnemyStatusList = nextAfterSurgeSt;
            if (!appliedSurgeStatusIds.includes(st.id)) {
              appliedSurgeStatusIds.push(st.id);
            }
          }
        }
      }
    }
    if (appliedSurgeStatusIds.length > 0) {
      const firstSurgeStColor = STATUS_EFFECT_CATALOG[appliedSurgeStatusIds[0]].colorHex;
      scheduleTurnStep(() => {
        spawnCombatFx(
          'enemy',
          'status',
          firstSurgeStColor,
          undefined,
          appliedSurgeStatusIds.map((stId) => ({
            text: STATUS_EFFECT_CATALOG[stId].label.toUpperCase(),
            color: STATUS_EFFECT_CATALOG[stId].colorHex,
            popupKind: 'status' as const,
            statusIds: [stId],
          }))
        );
      }, 360);
    }
    setEnemyStatusList(nextEnemyStatusList);

    const surgeBypassWard = Boolean(isPeakUltimate && echoSurgeSpec.bypassAllWardAndArmor);
    const surgeRes = dmg > 0 ? applyIncomingDamageToEnemy(dmg, enemyHp, surgeBypassWard) : null;
    let nextEnemyHp = surgeRes ? surgeRes.nextEnemyHp : enemyHp;
    if (nextEnemyHp > 0) {
      const echoTriad = advanceAstralTriad([echoSurgeSpec.element], nextEnemyHp, 400);
      nextEnemyHp = echoTriad.nextEnemyHp;
    }
    if (dmg > 0 || nextEnemyHp !== enemyHp) {
      setEnemyHp(nextEnemyHp);
    }

    appendLog({
      kind: 'synergy',
      action: `${echoSurgeSpec.lineTitle}: ${echoSurgeSpec.name}`,
      synergyName: reaction?.name,
      synergyAccent: echoSurgeSpec.accentHex,
      damage: dmg > 0 ? dmg : undefined,
      damageType: dmg > 0 ? echoSurgeSpec.element : undefined,
      heal: surgeHealAmt > 0 ? surgeHealAmt : undefined,
      isCrit,
      detail: `${hero.name} triggers ${echoSurgeSpec.name} at ${currentCharge}% Charge${dmg > 0 ? ` for ${dmg} dmg` : ''} — ${summaryNotes.join(' · ')}.`,
    });

    if (nextEnemyHp <= 0) {
      scheduleVictoryAfterAnimation(
        `${enemyTemplate.name} overwhelmed by ${echoSurgeSpec.name} (${currentCharge}% Resonance)!`,
        760
      );
      return;
    }

    // Impact Line 100%: inserts an immediate bonus extra turn for the caster (without running enemy turn now!)
    if (echoSurgeSpec.skipEnemyNextQueueSlot && isPeakUltimate) {
      scheduleTurnStep(() => {
        finishTurnToHero();
      }, 1200);
      return;
    }

    resolveEnemyTurn(
      nextHeroHp,
      nextEnemyHp,
      nextEnemyStatusList,
      nextHeroStatusList,
      nextGuard,
      nextEvade,
      720,
      nextHeroMods,
      nextEnemyMods,
      nextSummons,
      false,
      {
        ward: nextWard,
        turnImmunity: nextTurnImmunity,
        timelineSkipTurns: nextTimelineSkipTurns,
        echoSpentThisTurn: true,
        windDodgeTurns: nextWindDodge,
      }
    );
  };

  const executeDefend = () => {
    if (
      uiCommandLocked ||
      heroIsStunned ||
      !hasEquippedShield ||
      ascensionId === 'warrior_berserker'
    ) {
      return;
    }
    if (coopModeRef.current === 'guest') {
      sendGuestCombatAction({ actionId: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, kind: 'defend' });
      return;
    }
    setIsBusy(true);
    const isSwordDancerDefend = hero.archetype === 'sword_dancer';
    defendedThisTurnRef.current = isSwordDancerDefend;
    setHeroGuardTurns(1);
    const wardGain = Math.round(
      maxHeroWard * (0.25 + regionalMythicBonuses.wardShieldPct / 200)
    );
    let nextWard = clampHeroWardForCap(heroWard + wardGain);
    let defendNextHp = heroHp;
    const bulwarkDefendHeal = hasGuardOpeningWard ? Math.max(4, Math.round(hero.maxHp * 0.08)) : 0;
    if (bulwarkDefendHeal > 0) {
      const defendHealRes = applyHeroHealWithCrimson(heroHp, bulwarkDefendHeal, nextWard);
      defendNextHp = defendHealRes.nextHp;
      nextWard = clampHeroWardForCap(defendHealRes.nextWard);
      heroHpRef.current = defendNextHp;
      setHeroHp(defendNextHp);
      if (defendHealRes.overheal > 0) {
        spawnPopup('hero', `+${defendHealRes.overheal} BLOOD-WARD`, '#FB7185');
      }
    }
    heroWardRef.current = nextWard;
    setHeroWard(nextWard);
    const isWarriorDefend = hero.archetype === 'warrior';
    const warriorDefendPoiseGain = isWarriorDefend
      ? Math.max(30, Math.round(maxHeroResource * 0.35))
      : 0;
    if (isWarriorDefend) {
      const nextRes = Math.min(maxHeroResource, heroResource + warriorDefendPoiseGain);
      heroResourceRef.current = nextRes;
      setHeroResource(nextRes);
    }
    let defendNextEnemyHp = enemyHp;
    if (isSwordDancerDefend && regionalMythicBonuses.swordDancerDefendUnleashesBlades) {
      const bladesAfterDef = syncSpiritBlades(spiritBladesRef.current + 1);
      soundFx.playShehaiManifest();
      if (bladesAfterDef > 0 && defendNextEnemyHp > 0) {
        const sdDefFollow = resolveSwordDancerSpiritBladeFollowUps(
          bladesAfterDef,
          defendNextEnemyHp,
          'Counter-Dance Defend'
        );
        defendNextEnemyHp = sdDefFollow.nextEnemyHp;
        setEnemyHp(defendNextEnemyHp);
      }
    }
    triggerHeroAnim('guard', '#4BA3C7', 450);
    spawnCastFx('hero', 'ward', 'physical', '#4BA3C7', { variant: 'bastion_ward' });
    spawnCombatFx('hero', 'status', '#4BA3C7', 'physical', undefined, 0, { variant: 'bastion_ward' });
    spawnPopup(
      'hero',
      isWarriorDefend
        ? `DEFEND +${wardGain} WARD · +${warriorDefendPoiseGain} POISE`
        : isSwordDancerDefend
          ? `DEFEND +${wardGain} WARD (RIPOSTE READY)`
          : bulwarkDefendHeal > 0
            ? `DEFEND +${wardGain}W · +${bulwarkDefendHeal}HP`
            : `DEFEND +${wardGain} WARD`,
      '#4BA3C7'
    );
    const wardPctDisplay = Math.round(Math.min(0.85, 0.45 * lineageProf.wardPotencyMultiplier) * 100);
    appendLog({
      kind: 'hero',
      action: 'Defend Stance',
      heal: bulwarkDefendHeal > 0 ? bulwarkDefendHeal : undefined,
      detail: `${hero.name} braces for impact (-${wardPctDisplay}% damage taken · +${wardGain} Party Ward${bulwarkDefendHeal > 0 ? ` · +${bulwarkDefendHeal} HP (Bulwark)` : ''}${isWarriorDefend ? ` · +${warriorDefendPoiseGain} Poise` : isSwordDancerDefend ? ' · Riposte primed on dodge' : ''}).`,
    });
    addTurnResonanceCharge({});
    resolveEnemyTurn(
      defendNextHp,
      defendNextEnemyHp,
      enemyStatusList,
      heroStatusList,
      1,
      heroEvadeTurns,
      660,
      heroStatMods,
      enemyStatMods,
      activeSummons,
      false,
      { ward: nextWard, defendedThisTurn: isSwordDancerDefend }
    );
  };

  const bloodWardHpCost = Math.max(1, Math.round(effectiveHeroMaxHp * 0.08));

  const executeCastBloodWardBarrier = () => {
    if (
      hero.archetype !== 'blood_mage' ||
      isWardForbidden ||
      maxHeroWard <= 0 ||
      uiCommandLocked ||
      heroIsStunned ||
      heroHp <= bloodWardHpCost
    ) {
      return;
    }
    if (coopModeRef.current === 'guest') {
      sendGuestCombatAction({ actionId: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, kind: 'blood_ward' });
      return;
    }
    defendedThisTurnRef.current = false;
    setIsBusy(true);
    const nextHp = Math.max(1, heroHp - bloodWardHpCost);
    heroHpRef.current = nextHp;
    setHeroHp(nextHp);

    const wardGain = Math.max(12, Math.round(maxHeroWard * 0.35));
    const nextWard = isCrimsonLord
      ? Math.max(0, Math.round(heroWardRef.current + wardGain))
      : clampHeroWardForCap(heroWardRef.current + wardGain);
    heroWardRef.current = nextWard;
    setHeroWard(nextWard);

    wardSpellAbsorbPctRef.current = 35;
    setWardSpellAbsorbPct(35);
    wardSpellTurnsRef.current = 2;
    setWardSpellTurns(2);

    triggerHeroAnim('guard', '#DC2626', 450);
    spawnCastFx('hero', 'ward', 'blood', '#DC2626', { variant: 'bastion_ward' });
    spawnCombatFx('hero', 'status', '#DC2626', 'blood', undefined, 0, { variant: 'bastion_ward' });
    spawnPopup('hero', `BLOOD WARD +${wardGain} (-35% DMG · 2T)`, '#FCA5A5');
    appendLog({
      kind: 'hero',
      action: 'Blood Ward Barrier',
      detail: `${hero.name} sacrifices ${bloodWardHpCost.toLocaleString()} HP to weave a deep Crimson Blood Ward (+${wardGain.toLocaleString()} Ward, -35% incoming DMG for 2 Turns).`,
    });
    addTurnResonanceCharge({});
    resolveEnemyTurn(
      nextHp,
      enemyHp,
      enemyStatusList,
      heroStatusList,
      heroGuardTurns,
      heroEvadeTurns,
      660,
      heroStatMods,
      enemyStatMods,
      activeSummons,
      false,
      { ward: nextWard, wardAbsorbPct: 35, wardAbsorbTurns: 2 }
    );
  };

  const executeMeditate = () => {
    if (
      (hero.archetype !== 'monk' && hero.archetype !== 'sword_dancer') ||
      ascensionId === 'monk_astral' ||
      uiCommandLocked ||
      heroIsStunned ||
      meditateTurnsRef.current > 0 ||
      (ascensionId === 'monk_eight_limb' && eightLimbMeditateCooldownRef.current > 0)
    ) {
      return;
    }
    if (coopModeRef.current === 'guest') {
      sendGuestCombatAction({ actionId: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, kind: 'meditate' });
      return;
    }
    defendedThisTurnRef.current = false;
    setIsBusy(true);

    if (ascensionId === 'monk_eight_limb') {
      syncEightLimbMeditateCooldown(3);
      const rawEightLimbHpGain = astralBonuses.hasHemorrhagicPact
        ? 0
        : Math.max(10, Math.round(effectiveHeroMaxHp * 0.4));
      const rawEightLimbWardGain = scaleHeroWardGainBySuppression(
        Math.max(8, Math.round(maxHeroWard * 0.4))
      );
      const eightLimbHealRes = applyHeroHealWithCrimson(heroHp, rawEightLimbHpGain, heroWard);
      const nextMedHp = eightLimbHealRes.nextHp;
      const nextMedWard = clampHeroWardForCap(eightLimbHealRes.nextWard + rawEightLimbWardGain);
      const nextMedRes = Math.min(maxHeroResource, heroResource + Math.max(12, Math.round(maxHeroResource * 0.6)));

      heroWardRef.current = nextMedWard;
      heroHpRef.current = nextMedHp;
      heroResourceRef.current = nextMedRes;
      setHeroWard(nextMedWard);
      setHeroHp(nextMedHp);
      setHeroResource(nextMedRes);
      setMonkFlow(3);
      setUnbrokenFlowPrimed(true);
      eightLimbHyperPrimedRef.current = true;
      setEightLimbHyperPrimed(true);

      let medEnemyHp = enemyHp;
      if (hasUltraMonkEightLimb) {
        wardSpellTurnsRef.current = 0;
        setWardSpellTurns(0);
        wardSpellAbsorbPctRef.current = 0;
        setWardSpellAbsorbPct(0);
        channeledWardTurnsRef.current = 0;
        if (medEnemyHp > 0) {
          const chiStormDmg = Math.max(
            12,
            Math.round(effectiveHeroStats.atk * 1.9 * levelGapMods.heroOutgoingMult)
          );
          const chiStormRes = applyIncomingDamageToEnemy(chiStormDmg, medEnemyHp);
          medEnemyHp = chiStormRes.nextEnemyHp;
          setEnemyHp(medEnemyHp);
          setDamageDealt((d) => d + chiStormDmg);
          triggerEnemyAnim('magic-hit', '#FACC15', 420);
          spawnProjectileFx('to-enemy', 'storm', '#FACC15', { variant: 'chi_palm' });
          spawnCombatFx('enemy', 'magic', '#FACC15', 'storm', {
            text: `ASURA CHI SHOCKWAVE -${chiStormDmg}`,
            color: '#FDE047',
            popupKind: 'synergy',
          }, 0, { variant: 'chi_palm' });
        }
      }

      soundFx.playMeditateChime();
      soundFx.playFlowReady();
      combatAudio.playProfile('heal', { volumeScale: 0.9 });
      triggerHeroAnim('guard', '#FACC15', 480);
      spawnCastFx('hero', 'heal', 'astral', '#FACC15', { variant: 'sanctuary_heal' });
      spawnCombatFx('hero', 'status', '#FACC15', 'astral', undefined, 0, { variant: 'sanctuary_heal' });
      if (nextMedHp > heroHp) spawnPopup('hero', `+${nextMedHp - heroHp} HP`, '#22C55E');
      if (nextMedWard > heroWard) spawnPopup('hero', `+${nextMedWard - heroWard} WARD`, '#22D3EE');
      const hyperPctMed = 35 + (ascensionMasteryBonuses.mechanicPctByOrder[2] ?? 0);
      spawnPopup(
        'hero',
        hasUltraMonkEightLimb ? `ASURA HYPER-BURST · +${hyperPctMed}% (3T CD)` : `HYPER-BURST! +${hyperPctMed}% NEXT HIT (3T CD)`,
        '#FDE047'
      );

      appendLog({
        kind: 'hero',
        action: hasUltraMonkEightLimb ? 'Asura Eight-Limb Hyper-Burst (3T CD)' : 'Eight-Limb Hyper-Burst (3T CD)',
        heal: nextMedHp > heroHp ? nextMedHp - heroHp : undefined,
        detail: `${hero.name} channels Eight-Limb Hyper-Burst (3T CD): restores 40% HP/Ward & 60% Chi, sets Flow 3/3, and empowers next strike +${hyperPctMed}% (leaves Hero Exposed +20% DMG taken for 1T after burst).`,
      });
      addTurnResonanceCharge({});
      resolveEnemyTurn(
        nextMedHp,
        medEnemyHp,
        enemyStatusList,
        heroStatusList,
        heroGuardTurns,
        heroEvadeTurns,
        660,
        heroStatMods,
        enemyStatMods,
        activeSummons,
        false,
        { ward: nextMedWard, defendedThisTurn: false }
      );
      return;
    }

    meditateTurnsRef.current = 3;
    setMeditateTurnsRemaining(3);

    const wardGain = Math.max(1, Math.round(maxHeroWard * 0.8));
    const hpGain = Math.max(1, Math.round(hero.maxHp * 0.8));
    const resGain = Math.max(1, Math.round(maxHeroResource * 0.8));

    const medHealRes = applyHeroHealWithCrimson(heroHp, hpGain, heroWard);
    const nextMedWard = clampHeroWardForCap(medHealRes.nextWard + wardGain);
    const nextMedHp = medHealRes.nextHp;
    const nextMedRes = Math.min(maxHeroResource, heroResource + resGain);

    heroWardRef.current = nextMedWard;
    heroHpRef.current = nextMedHp;
    heroResourceRef.current = nextMedRes;
    setHeroWard(nextMedWard);
    setHeroHp(nextMedHp);
    setHeroResource(nextMedRes);

    soundFx.playMeditateChime();
    combatAudio.playProfile('heal', { volumeScale: 0.85 });
    triggerHeroAnim('guard', '#2DD4BF', 480);
    spawnCastFx('hero', 'heal', 'astral', '#2DD4BF', { variant: 'sanctuary_heal' });
    spawnCombatFx('hero', 'status', '#2DD4BF', 'astral', undefined, 0, { variant: 'sanctuary_heal' });
    if (nextMedHp > heroHp) spawnPopup('hero', `+${nextMedHp - heroHp} HP`, '#22C55E');
    if (nextMedWard > heroWard) spawnPopup('hero', `+${nextMedWard - heroWard} WARD`, '#22D3EE');
    if (nextMedRes > heroResource) {
      spawnPopup('hero', `+${nextMedRes - heroResource} ${getActiveResourceUnitLabel(hero.archetype)}`, '#38BDF8');
    }
    spawnPopup('hero', 'MEDITATING 1/3', '#5EEAD4');

    appendLog({
      kind: 'hero',
      action: 'Meditate (1/3)',
      heal: nextMedHp > heroHp ? nextMedHp - heroHp : undefined,
      detail: `${hero.name} enters deep stillness (1/3 · skips 3 turns): restores +80% Ward, +80% HP, and +80% ${archetypeInfo.resourceName}!`,
    });
    addTurnResonanceCharge({});
    resolveEnemyTurn(
      nextMedHp,
      enemyHp,
      enemyStatusList,
      heroStatusList,
      heroGuardTurns,
      heroEvadeTurns,
      660,
      heroStatMods,
      enemyStatMods,
      activeSummons,
      false,
      { ward: nextMedWard, defendedThisTurn: false }
    );
  };

  const executeStunnedSkipTurn = () => {
    if (uiCommandLocked || !heroIsStunned) return;
    if (coopModeRef.current === 'guest') {
      sendGuestCombatAction({ actionId: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, kind: 'recover' });
      return;
    }
    defendedThisTurnRef.current = false;
    setIsBusy(true);
    syncCrimsonSelfStun(false);
    const clearedHeroStatuses = heroStatusList.filter((s) => s.id !== 'stunned');
    heroStatusListRef.current = clearedHeroStatuses;
    setHeroStatusList(clearedHeroStatuses);
    triggerHeroAnim('status-tick', '#FBBF24', 460);
    spawnCombatFx('hero', 'status', '#FBBF24');
    spawnPopup('hero', 'STUN RECOVER', '#FBBF24');
    appendLog({
      kind: 'status',
      action: 'Turn Skipped (Stunned)',
      detail: `${hero.name} recovers from Stun and forfeits this turn's action.`,
    });
    resolveEnemyTurn(heroHp, enemyHp, enemyStatusList, clearedHeroStatuses, heroGuardTurns, heroEvadeTurns);
  };

  const executePotion = () => {
    if (
      uiCommandLocked ||
      potionsLeft <= 0 ||
      ascensionId === 'blood_mage_crimson_lord' ||
      astralBonuses.hasHemorrhagicPact
    ) {
      if (astralBonuses.hasHemorrhagicPact) {
        spawnPopup('hero', 'HEMORRHAGIC PACT BLOCKS HEALING!', '#FB7185');
      }
      return;
    }
    if (coopModeRef.current === 'guest') {
      setPotionsLeft((p) => Math.max(0, p - 1));
      onUseBattleConsumable?.('health');
      sendGuestCombatAction({ actionId: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, kind: 'potion' });
      return;
    }
    defendedThisTurnRef.current = false;
    setIsBusy(true);
    setLastUsedItem('health');
    const heal = Math.round(
      hero.maxHp * 0.42 * (hasPotionMastery ? 1.35 : 1) * (1 + runeBonuses.healReceivedPct / 100)
    );
    const nextHp = Math.min(effectiveHeroMaxHp, heroHp + heal);
    heroHpRef.current = nextHp;
    setHeroHp(nextHp);
    let nextWardAfterPotion = heroWard;
    if (hasPotionMastery && !isWardForbidden && maxHeroWard > 0) {
      const pWard = Math.round(maxHeroWard * 0.15);
      nextWardAfterPotion = clampHeroWardForCap(heroWard + pWard);
      heroWardRef.current = nextWardAfterPotion;
      setHeroWard(nextWardAfterPotion);
      spawnPopup('hero', `+${pWard} ALCHEMY WARD`, '#38BDF8');
    }
    setPotionsLeft((p) => Math.max(0, p - 1));
    onUseBattleConsumable?.('health');
    soundFx.playObelisk();
    combatAudio.playProfile('heal', { volumeScale: 0.9 });
    triggerHeroAnim('sanctuary-cast', '#10B981', 640);
    spawnCastFx('hero', 'heal', 'earth', '#10B981', { variant: 'sanctuary_heal' });
    spawnCombatFx('hero', 'status', '#10B981', 'earth', undefined, 0, { variant: 'sanctuary_heal' });
    spawnPopup('hero', `+${heal} HP`, '#10B981');
    appendLog({
      kind: 'hero',
      action: 'Reed-Honey Health Potion',
      heal,
      detail: `${hero.name} drinks a Health Potion, restoring +${heal} HP${hasPotionMastery ? ` (+35% Alchemist${!isWardForbidden ? ' & +15% Ward' : ''})` : ''}.`,
    });
    resolveEnemyTurn(
      nextHp,
      enemyHp,
      enemyStatusList,
      heroStatusList,
      heroGuardTurns,
      heroEvadeTurns,
      660,
      heroStatMods,
      enemyStatMods,
      activeSummons,
      false,
      { ward: nextWardAfterPotion }
    );
  };

  const executeCleansingPotion = () => {
    if (uiCommandLocked || cleansingPotionsLeft <= 0) return;
    if (coopModeRef.current === 'guest') {
      setCleansingPotionsLeft((p) => Math.max(0, p - 1));
      onUseBattleConsumable?.('cleansing');
      sendGuestCombatAction({ actionId: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, kind: 'cleansing_potion' });
      return;
    }
    defendedThisTurnRef.current = false;
    setIsBusy(true);
    setLastUsedItem('cleansing');
    const preservedHeroBuffs = heroStatMods.filter((m) => m.direction === 'up');
    const purgedStatusNames = heroStatusList.map((s) => STATUS_EFFECT_CATALOG[s.id].label);
    const purgedStatCount = heroStatMods.filter((m) => m.direction === 'down').length;
    setCleansingPotionsLeft((p) => Math.max(0, p - 1));
    onUseBattleConsumable?.('cleansing');
    setHeroStatusList([]);
    setHeroStatMods(preservedHeroBuffs);
    setHeroEchoSilencedTurns(0);
    let nextHpCleanse = heroHp;
    let nextWardCleanse = heroWard;
    if (hasPotionMastery) {
      const cHeal = Math.max(6, Math.round(hero.maxHp * 0.15));
      const cWard = !isWardForbidden && maxHeroWard > 0 ? Math.max(4, Math.round(maxHeroWard * 0.15)) : 0;
      const cHealRes = applyHeroHealWithCrimson(heroHp, cHeal, heroWard);
      nextHpCleanse = cHealRes.nextHp;
      nextWardCleanse = clampHeroWardForCap(cHealRes.nextWard + cWard);
      heroHpRef.current = nextHpCleanse;
      heroWardRef.current = nextWardCleanse;
      setHeroHp(nextHpCleanse);
      setHeroWard(nextWardCleanse);
      spawnPopup('hero', cWard > 0 ? `+${cHeal} HP · +${cWard} WARD` : `+${cHeal} HP`, '#10B981');
    }
    soundFx.playObelisk();
    combatAudio.playProfile('ward', { volumeScale: 0.85 });
    triggerHeroAnim('sanctuary-cast', '#2DD4BF', 640);
    spawnCastFx('hero', 'heal', 'water', '#2DD4BF', { variant: 'sanctuary_heal' });
    spawnCombatFx('hero', 'status', '#2DD4BF', 'water', undefined, 0, { variant: 'sanctuary_heal' });
    spawnPopup('hero', 'CLEANSED!', '#2DD4BF');
    const purgedSummary =
      purgedStatusNames.length > 0 || purgedStatCount > 0 || heroEchoSilencedTurns > 0
        ? `purging ${[
            ...purgedStatusNames,
            purgedStatCount > 0
              ? `${purgedStatCount} stat curse${purgedStatCount === 1 ? '' : 's'}`
              : '',
            heroEchoSilencedTurns > 0 ? 'Echo Silence' : '',
          ]
            .filter(Boolean)
            .join(', ')}`
        : 'purifying the bloodstream against negative status afflictions';
    appendLog({
      kind: 'hero',
      action: 'Purifying Cleansing Potion',
      detail: `${hero.name} drinks a Cleansing Potion, immediately ${purgedSummary}${hasPotionMastery ? ' (+15% Alchemist HP & Ward)' : ''}!`,
    });
    resolveEnemyTurn(
      nextHpCleanse,
      enemyHp,
      enemyStatusList,
      [],
      heroGuardTurns,
      heroEvadeTurns,
      660,
      preservedHeroBuffs,
      enemyStatMods,
      activeSummons,
      false,
      { ward: nextWardCleanse }
    );
  };

  const executeManaPotion = () => {
    if (!manaPotionCfg.usesManaPotion || uiCommandLocked || manaPotionsLeft <= 0) return;
    if (coopModeRef.current === 'guest') {
      setManaPotionsLeft((p) => Math.max(0, p - 1));
      onUseBattleConsumable?.('mana');
      sendGuestCombatAction({ actionId: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, kind: 'mana_potion' });
      return;
    }
    defendedThisTurnRef.current = false;
    setIsBusy(true);
    setLastUsedItem('mana');
    const maxRes = maxHeroResource;
    const restored = Math.max(1, Math.round(maxRes * 0.65 * (hasPotionMastery ? 1.35 : 1)));
    const nextRes = Math.min(maxRes, heroResource + restored);
    let nextWardMana = heroWard;
    if (hasPotionMastery && !isWardForbidden && maxHeroWard > 0) {
      const mWard = Math.round(maxHeroWard * 0.15);
      nextWardMana = clampHeroWardForCap(heroWard + mWard);
      heroWardRef.current = nextWardMana;
      setHeroWard(nextWardMana);
      spawnPopup('hero', `+${mWard} ALCHEMY WARD`, '#38BDF8');
    }
    let nextHeroMods = upsertStatModifier(heroStatMods, {
      id: 'temp_mag_up',
      target: 'self',
      stat: 'mag',
      direction: 'up',
      durationType: 'temp',
      pct: 15,
      turns: 2,
    });
    heroResourceRef.current = nextRes;
    setHeroResource(nextRes);
    setManaPotionsLeft((p) => Math.max(0, p - 1));
    onUseBattleConsumable?.('mana');
    setHeroStatMods(nextHeroMods);
    soundFx.playObelisk();
    combatAudio.playProfile('astral', { volumeScale: 0.75 });
    triggerHeroAnim('sanctuary-cast', resourceTheme.accentHex, 640);
    spawnCastFx('hero', 'buff', 'astral', resourceTheme.accentHex, { variant: 'aura_buff' });
    spawnCombatFx('hero', 'magic', resourceTheme.accentHex, 'astral', undefined, 0, { variant: 'aura_buff' });
    spawnPopup(
      'hero',
      `+${restored} ${getActiveResourceUnitLabel(hero.archetype)}`,
      resourceTheme.accentHex
    );
    appendLog({
      kind: 'hero',
      action: manaPotionCfg.potionName,
      detail: `${hero.name} drinks ${manaPotionCfg.potionName}, restores +${restored} ${archetypeInfo.resourceName}, and gains Arcane Clarity (+15% MAG for 2T)${hasPotionMastery ? ' (+35% Alchemist & +15% Ward)' : ''}.`,
    });
    resolveEnemyTurn(
      heroHp,
      enemyHp,
      enemyStatusList,
      heroStatusList,
      heroGuardTurns,
      heroEvadeTurns,
      660,
      nextHeroMods,
      enemyStatMods,
      activeSummons,
      false,
      { ward: nextWardMana }
    );
  };

  const weatherIcon = () => (
    <PixelWeatherIcon weatherId={activeWeather.id} className="w-4 h-4 shrink-0" />
  );

  const basicAttackElement =
    hasCrossbowEquipped && crossbowBoltSynergy
      ? crossbowBoltSynergy.element
      : hero.archetype === 'blood_mage'
        ? 'blood'
        : hero.archetype === 'mage' ||
            ascensionId === 'monk_astral' ||
            ascensionId === 'sword_dancer_astral' ||
            (hero.archetype === 'sword_dancer' && sdIsUnarmed)
          ? 'astral'
          : hero.archetype === 'warden'
            ? 'earth'
            : 'physical';
  const basicAttackVisual = ELEMENT_VISUALS[basicAttackElement];
  const basicAttackStatLabel =
    ascensionId === 'mage_shadow_weaver'
      ? 'MAG+SPD'
      : ascensionId === 'monk_astral'
        ? 'MAG'
        : ascensionId === 'sword_dancer_astral'
          ? 'MAG+Mana'
          : hero.archetype === 'sword_dancer' && sdIsUnarmed
            ? 'INT+DEX'
            : hero.archetype === 'mage' || hero.archetype === 'blood_mage'
              ? 'MAG'
              : hero.archetype === 'warden' || hero.archetype === 'shadowmancer'
                ? 'ATK/MAG'
                : 'ATK';
  const kills = hero.enemyKillCounts?.[enemyTemplate.id] ?? 0;
  const isPreviouslySlain = kills > 0;
  const isBossRuneEncounter = Boolean(entity.isBossRuneSpawn);
  const bossRuneRewardMult = isBossRuneEncounter ? 0.5 : 1;
  const shrineXpGoldMult = ancientsShrineActive ? 1.25 : 1;
  const setXpGoldMult = 1 + setBonuses.xpGoldPct / 100;
  const finalXpReward = Math.max(
    1,
    Math.round(enemyTemplate.xpReward * (isPreviouslySlain ? 1.1 : 1.0) * bossRuneRewardMult * shrineXpGoldMult * setXpGoldMult)
  );
  const finalGoldReward = Math.max(
    1,
    Math.round(enemyTemplate.goldReward * bossRuneRewardMult * shrineXpGoldMult * setXpGoldMult)
  );

  const quickCastHandlerRef = useRef(executeHeroSkill);
  quickCastHandlerRef.current = executeHeroSkill;

  const runQuickConsumable = (id: 'health' | 'mana' | 'cleansing') => {
    if (id === 'health') executePotion();
    else if (id === 'mana') executeManaPotion();
    else executeCleansingPotion();
  };

  const quickConsumableId = useMemo<'health' | 'mana' | 'cleansing' | null>(() => {
    const allowHealthPotion = ascensionId !== 'blood_mage_crimson_lord';
    if (allowHealthPotion && lastUsedItem === 'health' && potionsLeft > 0) return 'health';
    if (lastUsedItem === 'mana' && manaPotionCfg.usesManaPotion && manaPotionsLeft > 0) return 'mana';
    if (lastUsedItem === 'cleansing' && cleansingPotionsLeft > 0) return 'cleansing';
    if (allowHealthPotion && potionsLeft > 0) return 'health';
    if (manaPotionCfg.usesManaPotion && manaPotionsLeft > 0) return 'mana';
    if (cleansingPotionsLeft > 0) return 'cleansing';
    return allowHealthPotion ? lastUsedItem : null;
  }, [ascensionId, lastUsedItem, potionsLeft, manaPotionsLeft, cleansingPotionsLeft, manaPotionCfg.usesManaPotion]);

  const lastUsedItemSpec = useMemo(() => {
    if (!quickConsumableId) return null;
    switch (quickConsumableId) {
      case 'health':
        return {
          id: 'health' as const,
          name: 'Health Potion',
          count: potionsLeft,
          accentBorder: 'border-emerald-500/45 hover:border-emerald-400',
          countClass: 'text-emerald-300',
          icon: <PixelSprite sprite="item_health_potion" size={16} />,
          run: () => runQuickConsumable('health'),
        };
      case 'mana':
        return {
          id: 'mana' as const,
          name: manaPotionCfg.shortName,
          count: manaPotionCfg.usesManaPotion ? manaPotionsLeft : 0,
          accentBorder: 'border-sky-500/45 hover:border-sky-400',
          countClass: resourceTheme.textColorClass,
          icon: <PixelSprite sprite="item_mana_potion" size={16} />,
          run: () => runQuickConsumable('mana'),
        };
      case 'cleansing':
        return {
          id: 'cleansing' as const,
          name: 'Cleansing Potion',
          count: cleansingPotionsLeft,
          accentBorder: 'border-teal-500/45 hover:border-teal-400',
          countClass: 'text-teal-300',
          icon: <PixelSprite sprite="item_cleansing_potion" size={16} />,
          run: () => runQuickConsumable('cleansing'),
        };
    }
  }, [quickConsumableId, potionsLeft, manaPotionsLeft, cleansingPotionsLeft, manaPotionCfg.shortName, manaPotionCfg.usesManaPotion, resourceTheme.textColorClass]);

  const quickItemHandlerRef = useRef<(() => void) | undefined>(undefined);
  quickItemHandlerRef.current = quickConsumableId
    ? () => runQuickConsumable(quickConsumableId)
    : undefined;

  const bloodWardHandlerRef = useRef<() => void>(executeCastBloodWardBarrier);
  bloodWardHandlerRef.current = executeCastBloodWardBarrier;

  const hasAnyPrimedSynergy = useMemo(
    () =>
      availableSkills.some((skill) => {
        if (!canAffordHeroSkill(skill)) return false;
        return Boolean(
          checkSynergyReaction(enemyStatuses, skill.element) ??
            (skill.secondaryElement ? checkSynergyReaction(enemyStatuses, skill.secondaryElement) : null)
        );
      }),
    [availableSkills, enemyStatuses, heroResource, heroHp, hero.maxHp, hero.archetype, hasCostReduction, monkFlow, spiritBlades]
  );

  useEffect(() => {
    if (combatEnded) {
      setActiveOverlay(null);
      setUnitDetailModal(null);
      setIsCombatLogExpanded(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.key === 'Escape') {
        if (unitDetailModal !== null) {
          setUnitDetailModal(null);
          return;
        }
        if (isCombatLogExpanded) {
          setIsCombatLogExpanded(false);
          return;
        }
        setActiveOverlay(null);
        return;
      }
      if (e.key === 's' || e.key === 'S') {
        if (!uiCommandLocked && !heroIsStunned) {
          e.preventDefault();
          setUnitDetailModal(null);
          setIsCombatLogExpanded(false);
          setActiveOverlay((prev) => (prev === 'skills' ? null : 'skills'));
        }
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        if (summonSkills.length > 0 && !uiCommandLocked && !heroIsStunned) {
          e.preventDefault();
          setUnitDetailModal(null);
          setIsCombatLogExpanded(false);
          setActiveOverlay((prev) => (prev === 'summons' ? null : 'summons'));
        }
        return;
      }
      if (e.key === 'b' || e.key === 'B') {
        if (
          hero.archetype === 'blood_mage' &&
          !isWardForbidden &&
          maxHeroWard > 0 &&
          !uiCommandLocked &&
          !heroIsStunned
        ) {
          e.preventDefault();
          setIsCombatLogExpanded(false);
          setActiveOverlay(null);
          bloodWardHandlerRef.current();
        }
        return;
      }
      if (e.key === 'i' || e.key === 'I') {
        if (!uiCommandLocked) {
          e.preventDefault();
          setUnitDetailModal(null);
          setIsCombatLogExpanded(false);
          setActiveOverlay((prev) => (prev === 'items' ? null : 'items'));
        }
        return;
      }
      if (e.key === 'r' || e.key === 'R') {
        if (!uiCommandLocked && lastUsedItemSpec && lastUsedItemSpec.count > 0) {
          e.preventDefault();
          setIsCombatLogExpanded(false);
          setActiveOverlay(null);
          quickItemHandlerRef.current?.();
        }
        return;
      }
      if (!/^[1-3]$/.test(e.key) || uiCommandLocked) return;
      const slotIdx = Number(e.key) - 1;
      const targetSkill = quickBarSkills[slotIdx];
      if (!targetSkill) return;
      e.preventDefault();
      setIsCombatLogExpanded(false);
      setActiveOverlay(null);
      quickCastHandlerRef.current(targetSkill);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [combatEnded, quickBarSkills, lastUsedItemSpec, uiCommandLocked, heroIsStunned, unitDetailModal, isCombatLogExpanded, summonSkills.length, hero.archetype, isWardForbidden, maxHeroWard]);

  const totalConsumables =
    potionsLeft + manaPotionsLeft + cleansingPotionsLeft;
  const hasPurgeableDebuffs =
    heroStatusList.length > 0 ||
    heroStatMods.some((m) => m.direction === 'down') ||
    heroEchoSilencedTurns > 0;
  const enemySpriteSize = isRaidEncounter ? 144 : enemyTemplate.isBoss ? 120 : 96;

  // Gamepad controller cursor & shortcuts for CombatArena
  const { connected: isGamepadConnected } = useConnectedGamepad();
  type CombatActionId =
    | 'recover'
    | 'attack'
    | 'skills'
    | 'summons'
    | 'items'
    | 'echoes'
    | 'blood_ward'
    | 'defend'
    | 'meditate'
    | 'flee';
  const canUseMeditate =
    (hero.archetype === 'monk' || hero.archetype === 'sword_dancer') &&
    ascensionId !== 'monk_astral';
  const actionIds = useMemo<CombatActionId[]>(() => {
    const list: CombatActionId[] = [];
    if (heroIsStunned) list.push('recover');
    list.push('attack', 'skills');
    if (summonSkills.length > 0) list.push('summons');
    list.push('items');
    if (equippedEchoes.length > 0) list.push('echoes');
    if (hero.archetype === 'blood_mage' && !isWardForbidden && maxHeroWard > 0) {
      list.push('blood_ward');
    }
    if (ascensionId !== 'warrior_berserker') list.push('defend');
    if (canUseMeditate) list.push('meditate');
    list.push('flee');
    return list;
  }, [heroIsStunned, summonSkills.length, equippedEchoes.length, hero.archetype, isWardForbidden, maxHeroWard, canUseMeditate, ascensionId]);

  const [gpZone, setGpZone] = useState<'actions' | 'quick' | 'drawer'>('actions');
  const [gpActionIdx, setGpActionIdx] = useState<number>(0);
  const [gpQuickIdx, setGpQuickIdx] = useState<number>(0);
  const [gpDrawerIdx, setGpDrawerIdx] = useState<number>(0);

  useEffect(() => {
    if (activeOverlay !== null) {
      setGpZone('drawer');
      setGpDrawerIdx(0);
    } else if (gpZone === 'drawer') {
      setGpZone('actions');
    }
  }, [activeOverlay]);

  useEffect(() => {
    setGpActionIdx((idx) => Math.max(0, Math.min(actionIds.length - 1, idx)));
  }, [actionIds.length]);

  const combatGamepadStateRef = useRef({
    combatEnded,
    activeOverlay,
    isBusy,
    heroIsStunned,
    hasEquippedShield,
    heroResource,
    heroEchoSilencedTurns,
    soulResonance,
    potionsLeft,
    manaPotionsLeft,
    cleansingPotionsLeft,
    gpZone,
    gpActionIdx,
    gpQuickIdx,
    gpDrawerIdx,
    actionIds,
    availableSkills: nonSummonSkills,
    summonSkills,
    quickCastSkills: quickBarSkills,
    lastUsedItemSpec,
    equippedEchoes,
    echoSurgeSpec,
    heroHp,
    activeBattleSnapshot,
    executeHeroStrike,
    executeStunnedSkipTurn,
    executeDefend,
    executeCastBloodWardBarrier,
    executeMeditate,
    executeHeroSkill,
    executePotion,
    executeManaPotion,
    executeCleansingPotion,
    executeEchoSurge,
    onFlee,
    emitBattleArchive,
    onOpenLogOverlay,
    onVictory,
    onDefeat,
    finalXpReward,
    finalGoldReward,
    enemyTemplate,
    damageDealt,
    synergiesTriggered,
    droppedLoot,
    droppedConsumables,
    tamedPet,
  });

  combatGamepadStateRef.current = {
    combatEnded,
    activeOverlay,
    isBusy: uiCommandLocked,
    heroIsStunned,
    hasEquippedShield,
    heroResource,
    heroEchoSilencedTurns,
    soulResonance,
    potionsLeft,
    manaPotionsLeft,
    cleansingPotionsLeft,
    gpZone,
    gpActionIdx,
    gpQuickIdx,
    gpDrawerIdx,
    actionIds,
    availableSkills: nonSummonSkills,
    summonSkills,
    quickCastSkills: quickBarSkills,
    lastUsedItemSpec,
    equippedEchoes,
    echoSurgeSpec,
    heroHp,
    activeBattleSnapshot,
    executeHeroStrike,
    executeStunnedSkipTurn,
    executeDefend,
    executeCastBloodWardBarrier,
    executeMeditate,
    executeHeroSkill,
    executePotion,
    executeManaPotion,
    executeCleansingPotion,
    executeEchoSurge,
    onFlee,
    emitBattleArchive,
    onOpenLogOverlay,
    onVictory,
    onDefeat,
    finalXpReward,
    finalGoldReward,
    enemyTemplate,
    damageDealt,
    synergiesTriggered,
    droppedLoot,
    droppedConsumables,
    tamedPet,
  };

  useEffect(() => {
    const edgeState = createGamepadInputEdgeState();
    let rafId = 0;

    const tick = (nowMs: number) => {
      // Yield gamepad control if a top-level overlay like Chronicle Log covers the arena
      const logModalOpen = Boolean(
        document.querySelector('[aria-label="Chronicle & Battle Log Overlay"]')
      );
      if (!logModalOpen) {
        const pads = getActiveGamepads();
        const gp = pads[0];
        if (gp) {
          const { justPressed, directionTriggered } = pollGamepadEdges(gp, edgeState, nowMs);
          const s = combatGamepadStateRef.current;

          if (s.combatEnded === 'victory') {
            if (justPressed.has(GP_BUTTON.A) || justPressed.has(GP_BUTTON.START)) {
              const dropLabels = s.droppedLoot
                .map((d) => {
                  const tpl = resolveLootInstanceTemplate(d);
                  return tpl ? `[${getLootRarityDisplay(tpl).label}] ${tpl.name}` : null;
                })
                .filter((x): x is string => Boolean(x));
              s.emitBattleArchive('victory', s.finalXpReward, s.finalGoldReward, dropLabels);
              s.onVictory(
                s.finalXpReward,
                s.finalGoldReward,
                s.heroHp,
                s.enemyTemplate.isBoss,
                s.enemyTemplate.id,
                s.damageDealt,
                s.synergiesTriggered,
                s.droppedLoot,
                s.heroResource,
                s.droppedConsumables,
                raidStateRef.current ?? undefined,
                s.tamedPet?.id,
                buildCarryoverSnapshot()
              );
            }
          } else if (s.combatEnded === 'defeat') {
            if (justPressed.has(GP_BUTTON.A) || justPressed.has(GP_BUTTON.START)) {
              const br = beelzebubReckoningRef.current;
              s.emitBattleArchive('defeat', br?.xpGained, br?.goldGained);
              s.onDefeat(
                isInfiniteHpBoss ? undefined : raidStateRef.current ?? undefined,
                br ?? undefined
              );
            }
          } else if (s.activeOverlay !== null) {
            // Drawer navigation: Skills / Summons / Items
            if (justPressed.has(GP_BUTTON.B)) {
              setActiveOverlay(null);
            } else if (justPressed.has(GP_BUTTON.LB) || justPressed.has(GP_BUTTON.RB)) {
              const tabs: ('skills' | 'summons' | 'items')[] =
                s.summonSkills.length > 0 ? ['skills', 'summons', 'items'] : ['skills', 'items'];
              const curTabIdx = tabs.indexOf(s.activeOverlay);
              const delta = justPressed.has(GP_BUTTON.RB) ? 1 : -1;
              const nextTab = tabs[(curTabIdx + delta + tabs.length) % tabs.length];
              if (nextTab === 'items' || (!s.isBusy && !s.heroIsStunned)) {
                setActiveOverlay(nextTab);
              }
            } else {
              const itemCount =
                s.activeOverlay === 'skills'
                  ? s.availableSkills.length
                  : s.activeOverlay === 'summons'
                    ? s.summonSkills.length
                    : 3;
              const cols = s.activeOverlay === 'items' ? 3 : 5;

              if (directionTriggered && itemCount > 0) {
                setGpDrawerIdx((prev) => {
                  const clamped = Math.max(0, Math.min(itemCount - 1, prev));
                  if (directionTriggered === 'right') return (clamped + 1) % itemCount;
                  if (directionTriggered === 'left') return (clamped - 1 + itemCount) % itemCount;
                  if (directionTriggered === 'down') {
                    return clamped + cols < itemCount ? clamped + cols : clamped;
                  }
                  if (directionTriggered === 'up') {
                    return clamped - cols >= 0 ? clamped - cols : clamped;
                  }
                  return clamped;
                });
              }

              if (justPressed.has(GP_BUTTON.A) && !s.isBusy) {
                const idx = Math.max(0, Math.min(itemCount - 1, s.gpDrawerIdx));
                if (s.activeOverlay === 'skills') {
                  const targetSkill = s.availableSkills[idx];
                  if (
                    targetSkill &&
                    !s.heroIsStunned &&
                    canAffordHeroSkill(targetSkill, s.heroResource, s.heroHp)
                  ) {
                    setActiveOverlay(null);
                    s.executeHeroSkill(targetSkill);
                  }
                } else if (s.activeOverlay === 'summons') {
                  const targetSummonSkill = s.summonSkills[idx];
                  if (
                    targetSummonSkill &&
                    !s.heroIsStunned &&
                    canAffordHeroSkill(targetSummonSkill, s.heroResource, s.heroHp)
                  ) {
                    setActiveOverlay(null);
                    s.executeHeroSkill(targetSummonSkill);
                  }
                } else if (s.activeOverlay === 'items') {
                  if (idx === 0 && s.potionsLeft > 0 && ascensionId !== 'blood_mage_crimson_lord') {
                    setActiveOverlay(null);
                    s.executePotion();
                  } else if (idx === 1 && manaPotionCfg.usesManaPotion && s.manaPotionsLeft > 0) {
                    setActiveOverlay(null);
                    s.executeManaPotion();
                  } else if (idx === 2 && s.cleansingPotionsLeft > 0) {
                    setActiveOverlay(null);
                    s.executeCleansingPotion();
                  }
                }
              }
            }
          } else {
            // Main Battle Action Bar & Quick-Cast Bar
            if (justPressed.has(GP_BUTTON.Y) && !s.isBusy && !s.heroIsStunned) {
              setActiveOverlay('skills');
            } else if (justPressed.has(GP_BUTTON.X) && !s.isBusy) {
              setActiveOverlay('items');
            } else if (justPressed.has(GP_BUTTON.START) || justPressed.has(GP_BUTTON.SELECT)) {
              s.onOpenLogOverlay?.(s.activeBattleSnapshot);
            } else if (justPressed.has(GP_BUTTON.LB) && !s.isBusy && !s.heroIsStunned) {
              const sk = s.quickCastSkills[0];
              if (sk && canAffordHeroSkill(sk, s.heroResource, s.heroHp)) {
                s.executeHeroSkill(sk);
              }
            } else if (justPressed.has(GP_BUTTON.RB) && !s.isBusy && !s.heroIsStunned) {
              const sk = s.quickCastSkills[1];
              if (sk && canAffordHeroSkill(sk, s.heroResource, s.heroHp)) {
                s.executeHeroSkill(sk);
              }
            } else if (justPressed.has(GP_BUTTON.LT) && !s.isBusy && !s.heroIsStunned) {
              const sk = s.quickCastSkills[2];
              if (sk && canAffordHeroSkill(sk, s.heroResource, s.heroHp)) {
                s.executeHeroSkill(sk);
              }
            } else if (justPressed.has(GP_BUTTON.RT) && !s.isBusy) {
              if (s.lastUsedItemSpec && s.lastUsedItemSpec.count > 0) {
                s.lastUsedItemSpec.run();
              }
            } else if (justPressed.has(GP_BUTTON.B)) {
              setGpZone('actions');
              const defendIdx = s.actionIds.indexOf('defend');
              setGpActionIdx(defendIdx >= 0 ? defendIdx : 0);
            } else if (directionTriggered) {
              if (s.gpZone === 'actions') {
                if (directionTriggered === 'left') {
                  setGpActionIdx((prev) => (prev - 1 + s.actionIds.length) % s.actionIds.length);
                } else if (directionTriggered === 'right') {
                  setGpActionIdx((prev) => (prev + 1) % s.actionIds.length);
                } else if (directionTriggered === 'up') {
                  setGpZone('quick');
                  setGpQuickIdx((prev) => Math.max(0, Math.min(3, prev)));
                }
              } else if (s.gpZone === 'quick') {
                if (directionTriggered === 'left') {
                  setGpQuickIdx((prev) => (prev + 3) % 4);
                } else if (directionTriggered === 'right') {
                  setGpQuickIdx((prev) => (prev + 1) % 4);
                } else if (directionTriggered === 'down') {
                  setGpZone('actions');
                }
              }
            } else if (justPressed.has(GP_BUTTON.A) && !s.isBusy) {
              if (s.gpZone === 'quick') {
                if (s.gpQuickIdx < 3) {
                  const sk = s.quickCastSkills[s.gpQuickIdx];
                  if (sk && !s.heroIsStunned && canAffordHeroSkill(sk, s.heroResource, s.heroHp)) {
                    s.executeHeroSkill(sk);
                  }
                } else if (s.lastUsedItemSpec && s.lastUsedItemSpec.count > 0) {
                  s.lastUsedItemSpec.run();
                }
              } else {
                const selectedAction = s.actionIds[s.gpActionIdx] ?? 'attack';
                if (selectedAction === 'recover' && s.heroIsStunned) {
                  s.executeStunnedSkipTurn();
                } else if (selectedAction === 'attack' && !s.heroIsStunned) {
                  s.executeHeroStrike();
                } else if (selectedAction === 'skills' && !s.heroIsStunned) {
                  setActiveOverlay('skills');
                } else if (selectedAction === 'summons' && !s.heroIsStunned && s.summonSkills.length > 0) {
                  setActiveOverlay('summons');
                } else if (selectedAction === 'items') {
                  setActiveOverlay('items');
                } else if (
                  selectedAction === 'echoes' &&
                  !s.heroIsStunned &&
                  s.echoSurgeSpec &&
                  s.soulResonance > 0 &&
                  s.heroEchoSilencedTurns === 0
                ) {
                  s.executeEchoSurge();
                } else if (selectedAction === 'blood_ward' && !s.heroIsStunned) {
                  s.executeCastBloodWardBarrier();
                } else if (selectedAction === 'defend' && !s.heroIsStunned && s.hasEquippedShield) {
                  s.executeDefend();
                } else if (selectedAction === 'meditate' && !s.heroIsStunned) {
                  s.executeMeditate();
                } else if (selectedAction === 'flee') {
                  s.emitBattleArchive('fled');
                  s.onFlee(s.heroHp, s.heroResource, raidStateRef.current ?? undefined, buildCarryoverSnapshot());
                }
              }
            }
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const isGpActionFocused = (id: CombatActionId) =>
    isGamepadConnected &&
    !combatEnded &&
    activeOverlay === null &&
    gpZone === 'actions' &&
    actionIds[gpActionIdx] === id;

  const isGpQuickFocused = (slotIndex: number) =>
    isGamepadConnected &&
    !combatEnded &&
    activeOverlay === null &&
    gpZone === 'quick' &&
    gpQuickIdx === slotIndex;

  return (
    <div
      className={`relative w-full h-full min-h-[100dvh] overflow-y-auto overflow-x-hidden bg-[#070A10] flex flex-col justify-between ${
        combatInteractiveReady ? '' : 'pointer-events-none'
      } ${
        perfSettings.reduceCameraShake
          ? ''
          : bloodlustQuake
            ? 'animate-bloodlust-quake'
            : critScreenShake === 'massive'
              ? 'animate-crit-shake-massive'
              : critScreenShake === 'heavy'
                ? 'animate-crit-shake-heavy'
                : arenaRecoil
                  ? 'animate-arena-synergy-recoil'
                  : ''
      }`}
    >
      {/* Full-Bleed Contextual 64-Bit Dynamic Biome Scenery */}
      <canvas
        ref={biomeCanvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none z-0 opacity-95"
      />
      {/* Dynamic CSS-Keyframed Biome Foliage, Sky & Weather Atmosphere Layer */}
      <CombatArenaDynamicBackdrop
        biome={enemyTemplate.biome}
        weather={activeWeather}
        terrainTile={entity.terrainTile}
        isRaid={isRaidEncounter}
        isHellThemed={isHellCombat}
        realmKey={immortalDef?.realmKey}
        reduceAnimations={perfSettings.reduceAnimations}
        vfxQuality={perfSettings.vfxQuality}
        disableWeatherOverlays={perfSettings.disableWeatherOverlays}
      />
      {/* Volumetric Celestial Light Shaft */}
      {perfSettings.vfxQuality !== 'minimal' && (
        <div
          aria-hidden="true"
          style={{
            background:
              immortalDef
                ? `linear-gradient(125deg, ${OUTER_REALM_LANDSCAPES[immortalDef.realmKey].accentHex}2A 0%, ${OUTER_REALM_LANDSCAPES[immortalDef.realmKey].accentHex}0C 48%, transparent 78%)`
                : isHellCombat
                  ? 'linear-gradient(125deg, rgba(249,115,22,0.16) 0%, rgba(220,38,38,0.06) 48%, transparent 78%)'
                  : isRaidEncounter || isBloodMoonCombat || enemyTemplate.biome === 'eastern_europe'
                    ? 'linear-gradient(125deg, rgba(251,113,133,0.12) 0%, rgba(251,113,133,0.03) 48%, transparent 78%)'
                    : dungeonThemeMeta
                      ? `linear-gradient(125deg, ${dungeonThemeMeta.accentHex}24 0%, ${dungeonThemeMeta.accentHex}08 48%, transparent 78%)`
                      : 'linear-gradient(125deg, rgba(253,230,138,0.11) 0%, rgba(186,230,253,0.04) 48%, transparent 78%)',
          }}
          className="pointer-events-none absolute -top-12 right-[12%] w-[44%] h-[82%] blur-xl animate-arena-light-beam z-[1]"
        />
      )}
      {/* Depth Horizon Gradient & Cinematic Edge Vignette */}
      <div
        aria-hidden="true"
        style={{
          background:
            'radial-gradient(ellipse 84% 72% at 50% 48%, transparent 48%, rgba(6, 9, 15, 0.72) 100%)',
        }}
        className="pointer-events-none absolute inset-0 z-[2]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#070A10]/45 via-transparent to-[#070A10]/55 z-[2]"
      />
      {!perfSettings.disableWeatherOverlays && perfSettings.vfxQuality !== 'minimal' && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 weather-overlay-${activeWeather.id} z-[2]`}
        />
      )}
      {!perfSettings.disableWeatherOverlays &&
        perfSettings.vfxQuality !== 'minimal' &&
        isBloodMoonCombat && (
          <div
            aria-hidden="true"
            data-blood-moon="true"
            className="pointer-events-none fixed inset-0 z-[5] blood-moon-edge-overlay"
            style={{
              boxShadow:
                'inset 0 0 92px rgba(127, 29, 29, 0.72), inset 0 0 28px rgba(220, 38, 38, 0.42)',
            }}
          />
        )}

      {/* Screen-Wide Crimson Color Tint Transition for Caer Bannog Terror 25% HP 'Mythic Bloodlust' Enrage */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-10 bloodlust-screen-tint transition-opacity duration-700 ease-out ${
          isCaerBannogBloodlust ? 'opacity-100 animate-bloodlust-tint-pulse' : 'opacity-0'
        }`}
      />
      {!perfSettings.reduceCameraShake && bloodlustSurgeFlash && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 animate-bloodlust-surge-flash"
        />
      )}
      {!perfSettings.reduceCameraShake && critImpactFlash && (
        <div
          key={critImpactFlash.key}
          aria-hidden="true"
          style={{
            background: critImpactFlash.massive
              ? `radial-gradient(circle at 74% 48%, rgba(255,255,255,0.52) 0%, ${critImpactFlash.color}55 34%, transparent 76%)`
              : `radial-gradient(circle at 74% 48%, rgba(255,255,255,0.34) 0%, ${critImpactFlash.color}38 38%, transparent 74%)`,
          }}
          className="pointer-events-none fixed inset-0 z-30 animate-crit-impact-flash"
        />
      )}
      {!perfSettings.reduceCameraShake && synergyImpactFlash && (
        <div
          key={synergyImpactFlash.key}
          aria-hidden="true"
          style={{
            background: synergyImpactFlash.heavy
              ? `radial-gradient(circle at 73% 47%, rgba(255,255,255,0.68) 0%, ${synergyImpactFlash.color}66 36%, ${synergyImpactFlash.color}28 72%, rgba(255,255,255,0.22) 100%)`
              : `radial-gradient(circle at 73% 47%, rgba(255,255,255,0.48) 0%, ${synergyImpactFlash.color}4A 42%, transparent 82%)`,
          }}
          className="pointer-events-none fixed inset-0 z-30 animate-synergy-impact-flash"
        />
      )}
      {perfSettings.vfxQuality !== 'minimal' && !perfSettings.reduceAnimations && spellStageFlash && (
        <PixelSpellStageFlash
          key={spellStageFlash.key}
          color={spellStageFlash.color}
          side={spellStageFlash.side}
        />
      )}

      {/* High-Impact Encounter Outcome Screen Transition (Golden Pulse on Victory / Crimson Fade-to-Black on Defeat) */}
      {outcomeTransition === 'victory' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[45] animate-encounter-victory-pulse"
          />
          {!perfSettings.reduceAnimations && !combatEnded && (
            <div
              aria-hidden="true"
              className="pointer-events-none fixed left-1/2 top-[48%] w-64 h-64 rounded-full border-2 border-amber-300/80 shadow-[0_0_48px_rgba(251,191,36,0.75)] z-[46] animate-encounter-victory-ring"
            />
          )}
        </>
      )}
      {outcomeTransition === 'defeat' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-[45] bg-[#040509] animate-encounter-defeat-blackout"
          />
          {!perfSettings.reduceAnimations && (
            <div
              aria-hidden="true"
              style={{
                background:
                  'radial-gradient(ellipse at center, rgba(127,29,29,0.18) 25%, rgba(185,28,28,0.62) 72%, rgba(69,10,10,0.88) 100%)',
              }}
              className="pointer-events-none fixed inset-0 z-[46] animate-encounter-defeat-crimson"
            />
          )}
        </>
      )}

      {/* Top HUD: Compact Status Row, Enemy Health Bar, Enemy Header & Click-to-Expand Last Action Log */}
      {(() => {
        const enemyInlineMods = [
          ...enemyBuffDebuffView.debuffs.map((d) => ({ kind: 'debuff' as const, item: d })),
          ...enemyBuffDebuffView.buffs.map((b) => ({ kind: 'buff' as const, item: b })),
        ];
        const visibleEnemyMods = enemyInlineMods.slice(0, 4);
        const hiddenEnemyModCount = Math.max(0, enemyInlineMods.length - visibleEnemyMods.length);
        return (
          <header className="relative z-40 px-2.5 sm:px-6 pt-1.5 sm:pt-2 space-y-1 w-full max-w-4xl mx-auto">
            <div className="flex items-center justify-between gap-2">
              <div className="rpg-frame-stone rounded-[6px] px-2.5 py-1 flex items-center gap-x-2 min-w-0 flex-1">
                <span
                  title={`${activeWeather.name}: ${activeWeather.description}`}
                  className="text-[10px] sm:text-xs font-mono font-semibold flex items-center gap-1.5 text-[#BAE6FD] shrink-0"
                >
                  {weatherIcon()}
                  <span className="hidden min-[380px]:inline leading-tight">{activeWeather.name}</span>
                </span>
                <span className="hidden min-[380px]:inline text-[#4B5563] shrink-0">·</span>
                <span
                  className={`text-[10px] sm:text-xs font-mono font-semibold leading-tight truncate min-w-0 ${
                    combatEnded === 'victory'
                      ? 'text-emerald-300'
                      : combatEnded === 'defeat'
                        ? 'text-rose-300'
                        : turnActor === 'hero'
                          ? 'text-[#F6E2B3]'
                          : turnActor === 'partner'
                            ? 'text-cyan-300'
                            : turnActor === 'pet'
                              ? 'text-sky-300'
                              : turnActor === 'summons'
                                ? 'text-teal-300'
                                : 'text-[#FCA5A5]'
                  }`}
                >
                  {combatEnded === 'victory'
                    ? 'Victory'
                    : combatEnded === 'defeat'
                      ? 'Defeated'
                      : turnActor === 'partner'
                        ? coopMode === 'guest'
                          ? `${hero.name}'s Turn (Your Action!)`
                          : `${coopPartnerUnit?.name ?? 'Partner'}'s Turn`
                        : turnActor === 'hero'
                          ? coopMode === 'guest'
                            ? `${coopPartnerUnit?.name ?? 'Host'}'s Turn`
                            : `${hero.name}'s Turn`
                          : turnActor === 'pet'
                            ? `${equippedPetName || equippedPet?.name || 'Pet'}'s Turn`
                            : turnActor === 'summons'
                              ? activeSummons.length === 1
                                ? `${activeSummons[0].name}'s Turn`
                                : "Summons' Turn"
                              : `${enemyTemplate.name}'s Turn`}
                </span>
              </div>

              {coopPartnerUnit && (
                <div className="hidden sm:flex items-center gap-1 rpg-frame-stone rounded-[6px] px-2 py-1 text-[9px] font-mono shrink-0">
                  <span className="text-[#94A3B8] uppercase">Order:</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-[3px] font-bold ${
                      (coopMode === 'guest' ? turnActor === 'partner' : turnActor === 'hero')
                        ? 'bg-amber-500/25 text-amber-200 border border-amber-400/60'
                        : heroHp <= 0
                          ? 'text-slate-500 line-through'
                          : 'text-slate-300'
                    }`}
                  >
                    {hero.name}
                  </span>
                  <span className="text-slate-500">→</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-[3px] font-bold ${
                      (coopMode === 'guest' ? turnActor === 'hero' : turnActor === 'partner')
                        ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/60'
                        : coopPartnerUnit.hp <= 0
                          ? 'text-slate-500 line-through'
                          : 'text-cyan-300/80'
                    }`}
                  >
                    {coopPartnerUnit.name}
                  </span>
                  <span className="text-slate-500">→</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-[3px] font-bold ${
                      turnActor === 'enemy'
                        ? 'bg-rose-500/25 text-rose-200 border border-rose-400/60'
                        : 'text-rose-300/80'
                    }`}
                  >
                    Foe
                  </span>
                </div>
              )}

              {entity.isDungeonEncounter && dungeonThemeMeta && (
                <span
                  className={`rpg-chip-stone px-2 py-1 text-[9px] sm:text-[10px] font-mono font-bold shrink-0 tabular-nums ${dungeonThemeMeta.arenaPillClass}`}
                >
                  {dungeonThemeMeta.themeKind} · W{entity.dungeonWave ?? 1}/{entity.dungeonTotalWaves ?? 20}
                </span>
              )}
              {isRaidEncounter && (
                <span
                  style={{
                    borderColor: `${RAID_INTENSITY_CONFIG[activeRaidIntensity].accentHex}88`,
                    color: RAID_INTENSITY_CONFIG[activeRaidIntensity].accentHex,
                  }}
                  className="rpg-chip-stone px-2 py-1 text-[9px] sm:text-[10px] font-mono font-bold shrink-0 tabular-nums"
                >
                  {RAID_INTENSITY_CONFIG[activeRaidIntensity].shortLabel}
                </span>
              )}
              {isTrainingEncounter && onTrainingEnd && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onTrainingEnd('reconfigure')}
                    className="min-h-[28px] px-2.5 py-1 rounded-[5px] bg-[#141D2E] hover:bg-[#1E2B42] border border-amber-400/55 text-[10px] sm:text-xs font-mono font-bold text-amber-200 cursor-pointer whitespace-nowrap"
                  >
                    Reconfigure
                  </button>
                  <button
                    type="button"
                    onClick={() => onTrainingEnd('return')}
                    className="min-h-[28px] px-2.5 py-1 rounded-[5px] bg-rose-950/80 hover:bg-rose-900/85 border border-rose-400/60 text-[10px] sm:text-xs font-mono font-bold text-rose-100 cursor-pointer whitespace-nowrap"
                  >
                    End Training
                  </button>
                </div>
              )}
            </div>

            {/* Compact Bastion Training Parse HUD Strip */}
            {isTrainingEncounter && trainingConfig && trainingProfile && trainingArmor && (
              <div className="rounded-[6px] bg-[#0B121B]/95 border border-emerald-400/45 px-2.5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-[11px] font-mono tabular-nums">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-slate-200">
                  <span className="text-emerald-300 font-bold uppercase tracking-wider">
                    Training · {trainingProfile.label}
                  </span>
                  <span>
                    Turns: <strong className="text-white">{turnNumber}</strong>
                  </span>
                  <span>
                    Total: <strong className="text-amber-300">{damageDealt.toLocaleString()}</strong>
                  </span>
                  <span>
                    Avg/T:{' '}
                    <strong className="text-sky-300">
                      {Math.round(damageDealt / Math.max(1, turnNumber)).toLocaleString()}
                    </strong>
                  </span>
                  <span>
                    Peak: <strong className="text-rose-300">{trainingPeakHit.toLocaleString()}</strong>
                  </span>
                </div>
                <span className="text-[10px] text-slate-400">
                  {trainingArmor.shortLabel} ({trainingArmor.def} DEF · {trainingArmor.resPct}% RES)
                  {trainingConfig.weaknessActive ? ' · Weak +35%' : ''}
                  {!trainingConfig.allowCrits ? ' · No Crits' : ''}
                </span>
              </div>
            )}

            {/* Wide Top Enemy Health & Ward/Shield Bar (Click to View Enemy Details) */}
            <button
              type="button"
              onClick={() => openUnitDetailModal('enemy')}
              title="Click to view enemy stats and full buff/debuff details"
              className={`w-full block rounded-[6px] p-1.5 rpg-frame-stone transition-colors cursor-pointer space-y-1 ${
                isCaerBannogBloodlust
                  ? 'outline-red-500/90 shadow-[0_0_22px_rgba(220,38,38,0.5)]'
                  : 'outline-[#9A3412]/80 hover:outline-[#D4A24C]'
              }`}
            >
              <div className="h-4 sm:h-5 rpg-gauge-track rounded-[3px] overflow-hidden relative">
                <div
                  className={`relative h-full transition-all duration-500 ease-out ${
                    isInfiniteHpBoss
                      ? 'bg-gradient-to-r from-[#7F1D1D] via-[#DC2626] to-[#EA580C]'
                      : 'bg-gradient-to-b from-rose-400 via-[#DC2626] to-[#7F1D1D]'
                  }`}
                  style={{
                    width: isInfiniteHpBoss
                      ? '100%'
                      : `${Math.max(0, Math.min(100, (enemyHp / Math.max(1, effectiveEnemyMaxHp)) * 100))}%`,
                  }}
                >
                  <div className="absolute inset-x-0 top-0 h-[2px] bg-white/30" />
                </div>
                <div className="absolute inset-0 flex items-center justify-center text-[10px] sm:text-xs font-mono font-extrabold tabular-nums text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.98)]">
                  {isTrainingInfiniteHp
                    ? `TRAINING · ∞ HP · TOTAL DMG ${damageDealt.toLocaleString()} · TURN ${turnNumber}`
                    : isInfiniteHpBoss
                      ? `DAMAGE-PUSH · ${Math.max(damageDealt, raidState?.totalDamageDealt ?? 0).toLocaleString()} DMG · TURN ${turnNumber} (UNCAPPED) · BOSS FURY ×${(activeDamagePushEscalation?.totalMultiplier ?? 1).toFixed(2)}`
                      : `${enemyHp.toLocaleString()} / ${effectiveEnemyMaxHp.toLocaleString()}`}
                </div>
              </div>
              {isInfiniteHpBoss && !isTrainingEncounter && (() => {
                const totalPushed = Math.max(damageDealt, raidState?.totalDamageDealt ?? 0);
                const esc = activeDamagePushEscalation ?? computeDamagePushEscalation(turnNumber, totalPushed);
                const ult = damagePushUltState;
                const ultImminent =
                  ult.turnsSinceLastUlt + 1 >= ult.nextTurnThreshold ||
                  ult.damageSinceLastUlt >= ult.nextDamageThreshold * 0.8;
                return (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-2 py-1 rounded bg-[#140B0C]/90 border border-amber-500/45 text-[10px] font-mono">
                    <span className="text-amber-200 font-bold uppercase tracking-wider">
                      Total Pushed:{' '}
                      <strong className="text-[#FDE68A] text-xs tabular-nums">
                        {totalPushed.toLocaleString()}
                      </strong>
                    </span>
                    <span className="flex flex-wrap items-center gap-1.5 tabular-nums">
                      <span
                        title={`Uncapped Damage-Push Fury: Every turn (×${esc.turnMultiplier.toFixed(2)}) and damage dealt (×${esc.damageMultiplier.toFixed(2)}) ramps boss outgoing damage (+${esc.escalationPct}%).`}
                        className="px-1.5 py-0.5 rounded bg-rose-950/75 border border-rose-400/50 text-rose-200 font-bold"
                      >
                        Fury ×{esc.totalMultiplier.toFixed(2)} (+{esc.escalationPct}%)
                      </span>
                      <span
                        title={`Realm Ultimate (50–100% Max HP) triggers every 3–14 boss turns OR 100k–30M damage inflicted. Current window: ${ult.turnsSinceLastUlt}/${ult.nextTurnThreshold}T or ${formatCompactDamagePushValue(ult.damageSinceLastUlt)}/${formatCompactDamagePushValue(ult.nextDamageThreshold)} DMG.`}
                        className={`px-1.5 py-0.5 rounded border font-bold ${
                          ultImminent
                            ? 'bg-red-950/90 border-red-400 text-red-100 animate-pulse'
                            : 'bg-amber-950/70 border-amber-400/50 text-amber-200'
                        }`}
                      >
                        Ult: {ult.turnsSinceLastUlt}/{ult.nextTurnThreshold}T ·{' '}
                        {formatCompactDamagePushValue(ult.damageSinceLastUlt)}/
                        {formatCompactDamagePushValue(ult.nextDamageThreshold)}
                      </span>
                      {immortalDef && (
                        <span className="text-slate-300">
                          Seal: {Math.min(100, Math.round((totalPushed / Math.max(1, immortalDef.sealDamageThreshold)) * 100))}%
                        </span>
                      )}
                    </span>
                  </div>
                );
              })()}

              {isRaidEncounter && raidState && raidState.activeMinionHp > 0 && (
                <div className="h-2.5 rpg-gauge-track rounded-[3px] overflow-hidden relative">
                  <div
                    className="relative h-full bg-gradient-to-b from-orange-400 via-orange-600 to-red-900 transition-all duration-300 ease-out"
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(100, (raidState.activeMinionHp / Math.max(1, raidState.activeMinionMaxHp)) * 100)
                      )}%`,
                    }}
                  >
                    <div className="absolute inset-x-0 top-0 h-[1.5px] bg-white/35" />
                  </div>
                  <div className="absolute inset-0 px-2 flex items-center justify-between text-[8px] font-mono font-bold tabular-nums text-[#FFF7ED] drop-shadow-[0_1px_2px_rgba(0,0,0,0.98)]">
                    <span className="uppercase tracking-wider text-orange-200 truncate">
                      ADD · {raidState.activeMinionName || raidDef?.minion.name || 'Minion'}
                    </span>
                    <span className="shrink-0">
                      {raidState.activeMinionHp.toLocaleString()} / {raidState.activeMinionMaxHp.toLocaleString()}
                    </span>
                  </div>
                </div>
              )}
              {isRaidEncounter && raidState && raidState.maxShieldGateHp > 0 ? (
                <div className="h-2.5 rpg-gauge-track rounded-[3px] overflow-hidden relative">
                  <div
                    className="relative h-full bg-gradient-to-b from-[#FEF08A] via-[#D97706] to-[#92400E] transition-all duration-300 ease-out"
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(100, (raidState.currentShieldGateHp / Math.max(1, raidState.maxShieldGateHp)) * 100)
                      )}%`,
                    }}
                  >
                    <div className="absolute inset-x-0 top-0 h-[1.5px] bg-white/40" />
                  </div>
                  <div className="absolute inset-0 px-2 flex items-center justify-between text-[8px] font-mono font-bold tabular-nums text-[#FFFBEB] drop-shadow-[0_1px_2px_rgba(0,0,0,0.98)]">
                    <span className="uppercase tracking-wider text-amber-200">SHIELD</span>
                    <span>
                      {raidState.currentShieldGateHp.toLocaleString()} / {raidState.maxShieldGateHp.toLocaleString()}
                    </span>
                  </div>
                </div>
              ) : enemyMaxWard > 0 ? (
                <div className="h-2.5 rpg-gauge-track rounded-[3px] overflow-hidden relative">
                  <div
                    className="relative h-full bg-gradient-to-b from-[#5EEAD4] via-[#0D9488] to-[#115E59] transition-all duration-300 ease-out"
                    style={{
                      width: `${Math.max(0, Math.min(100, (enemyWard / Math.max(1, enemyMaxWard)) * 100))}%`,
                    }}
                  >
                    <div className="absolute inset-x-0 top-0 h-[1.5px] bg-white/35" />
                  </div>
                  <div className="absolute inset-0 px-2 flex items-center justify-between text-[8px] font-mono font-bold tabular-nums text-[#ECFDF5] drop-shadow-[0_1px_2px_rgba(0,0,0,0.98)]">
                    <span className="uppercase tracking-wider text-teal-200">WARD</span>
                    <span>
                      {enemyWard.toLocaleString()} / {enemyMaxWard.toLocaleString()}
                    </span>
                  </div>
                </div>
              ) : null}
            </button>

            {/* Universal Stepped % Max HP Ultimate Charge Telegraph Banner (Dungeon Bosses, Raid Bosses & Realm Gods) */}
            {bossTelegraphState && (() => {
              const ultSev = getBossUltimateSeverityMeta(bossTelegraphState.ultimateMaxHpPct);
              const isExtremeUlt = bossTelegraphState.ultimateMaxHpPct >= 500;
              return (
                <div className="pt-0.5">
                  <div
                    title={`${bossTelegraphState.warningText} Active Guard, Ward Spells, active Ward Barrier, Boss Debuffs (Curse / Weakened), or Stagger/Stun Interrupt counter this roll!`}
                    className={`flex flex-wrap items-center justify-between gap-1.5 px-2 py-1.5 rounded-[4px] border text-[10px] font-mono font-bold animate-pulse ${
                      isExtremeUlt
                        ? 'border-rose-400/95 bg-gradient-to-r from-[#3B0718]/95 via-[#580A21]/95 to-[#2D0514]/95 text-rose-100 shadow-[0_0_16px_rgba(244,63,94,0.48)]'
                        : bossTelegraphState.ultimateMaxHpPct >= 300
                          ? 'border-red-400/90 bg-gradient-to-r from-red-950/95 via-orange-950/90 to-red-950/95 text-red-100 shadow-[0_0_14px_rgba(239,68,68,0.4)]'
                          : 'border-amber-400/85 bg-gradient-to-r from-red-950/90 via-amber-950/90 to-red-950/90 text-amber-100 shadow-[0_0_12px_rgba(245,158,11,0.35)]'
                    }`}
                  >
                    <span className="truncate flex items-center gap-1.5">
                      <span>⚠️ CHARGING ULTIMATE —</span>
                      <span
                        className="px-1.5 py-0.5 rounded-[3px] text-[10px] font-black tracking-wide bg-black/55 border border-white/20"
                        style={{ color: ultSev.accentHex }}
                      >
                        {bossTelegraphState.ultimateMaxHpPct}% MAX HP
                      </span>
                      <span className="text-[9px] uppercase tracking-wider opacity-90 hidden sm:inline">
                        ({bossTelegraphState.skillName} · {ultSev.severityLabel})
                      </span>
                    </span>
                    <span className="shrink-0 text-[9px] text-sky-200 uppercase tracking-wider">
                      Guard + Ward + Debuff · Stun Interrupts!
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Boss Tactical Strip: 3-Step Rotation, 70%/35% Phase, 5T Enrage + Debuff RES, & Stun DR */}
            {isBossWithRaidMechanics && (() => {
              const rotSlot = ((Math.max(1, turnNumber) - 1) % 3) as 0 | 1 | 2;
              const nextRotSkillName = immortalDef
                ? getImmortalRotationSkill(immortalDef, turnNumber, {
                    isDamagePush: isInfiniteHpBoss,
                  }).skill.name
                : raidDef && raidDef.skills.length > 0
                  ? raidDef.skills[rotSlot]?.name ?? enemyTemplate.signatureSkill.name
                  : enemyTemplate.signatureSkill.name;
              const phaseLabel = activeRaidPhase
                ? `P${raidDef ? Math.max(1, raidDef.phases.findIndex((p) => p.thresholdPct === activeRaidPhase.thresholdPct) + 1) : 1} · ${activeRaidPhase.thresholdPct === 100 ? '100%' : `${activeRaidPhase.thresholdPct}%`}`
                : activeImmortalPhase
                  ? `P${activeImmortalPhase.phase} · ${activeImmortalPhase.remainingStabilityPct}% SEAL`
                  : 'PHASE I';
              const phaseTooltip = activeImmortalPhase
                ? `${activeImmortalPhase.title} (Seal Stability ${activeImmortalPhase.remainingStabilityPct}%). Triggers Phase Aegis + Sentinel adds at 70% and 35% Seal Stability.`
                : activeRaidPhase
                  ? `${activeRaidPhase.title}. Shield Gates & Raid Adds trigger at 70% and 35% HP.`
                  : 'Phase shifts trigger Shield Gates & Adds at 70% and 35% HP.';
              const enrageBonusPct = Math.round((computeEnrageMultiplier(activeBossEnrageStacks) - 1) * 100);
              const turnsUntilEnrage =
                RAID_ENRAGE_INTERVAL_TURNS -
                ((raidState ? raidState.turnProgress : turnNumber - 1) % RAID_ENRAGE_INTERVAL_TURNS);
              const stunStatusLabel =
                bossUnstoppableTurns > 0
                  ? `UNSTOPPABLE ${bossUnstoppableTurns}T`
                  : bossStunDRStacks > 0
                    ? 'STUN DR 50%'
                    : 'STAGGER READY';
              return (
                <div className="space-y-1 pt-0.5">
                  <div className="flex flex-wrap items-center gap-1 text-[9px] font-mono font-bold">
                    <span
                      title={`Deterministic 3-Skill Rotation · Current Step ${rotSlot + 1}/3: ${nextRotSkillName}. Step 2 warns before Step 3 Telegraphed Tank-Buster.`}
                      className={`px-1.5 py-0.5 rounded-[3px] border ${
                        rotSlot === 2
                          ? 'bg-red-950/85 border-red-400/75 text-red-200'
                          : rotSlot === 1
                            ? 'bg-amber-950/85 border-amber-400/70 text-amber-200'
                            : 'bg-[#0D131F]/85 border-slate-500/50 text-slate-200'
                      }`}
                    >
                      ROT {rotSlot + 1}/3{rotSlot === 2 ? ' · TANK-BUSTER' : rotSlot === 1 ? ' · STANCE/CHARGE' : ''}
                    </span>
                    <span
                      title={phaseTooltip}
                      className="px-1.5 py-0.5 rounded-[3px] border border-indigo-400/60 bg-indigo-950/80 text-indigo-200"
                    >
                      {phaseLabel}
                    </span>
                    <span
                      title={`Enrage escalates every ${RAID_ENRAGE_INTERVAL_TURNS} turns (next in ${turnsUntilEnrage}T). Current: +${enrageBonusPct}% Boss DMG, +${activeBossDebuffResistPct}% Debuff Resistance.`}
                      className={`px-1.5 py-0.5 rounded-[3px] border ${
                        activeBossEnrageStacks > 0
                          ? 'bg-rose-950/85 border-rose-400/75 text-rose-200'
                          : 'bg-[#0D131F]/85 border-rose-500/40 text-rose-200/90'
                      }`}
                    >
                      ENR ×{activeBossEnrageStacks}
                      {activeBossEnrageStacks > 0
                        ? ` (+${enrageBonusPct}% DMG · +${activeBossDebuffResistPct}% RES)`
                        : ` (Next ${turnsUntilEnrage}T)`}
                    </span>
                    {activeBossSuppressionPct > 0 && (
                      <span
                        title={`Escalating Boss Suppression Aura (-8% every 3 turns, max -72%): Reduces player healing, lifesteal, and Ward gain by ${activeBossSuppressionPct}%.`}
                        className="px-1.5 py-0.5 rounded-[3px] border border-fuchsia-400/70 bg-fuchsia-950/85 text-fuchsia-200"
                      >
                        SUPPRESS -{activeBossSuppressionPct}% HEAL/WARD
                      </span>
                    )}
                    {bossReactiveStance && (
                      <span
                        title={`${bossReactiveStance.label} (${bossReactiveStance.turnsLeft}T). Break with Dispel, Armor Break, Curse, or Stagger!`}
                        className={`px-1.5 py-0.5 rounded-[3px] border ${
                          bossReactiveStance.kind === 'aegis_bulwark'
                            ? 'bg-sky-950/90 border-sky-400/80 text-sky-200'
                            : 'bg-orange-950/90 border-orange-400/80 text-orange-200'
                        }`}
                      >
                        {bossReactiveStance.kind === 'aegis_bulwark'
                          ? `AEGIS -45% DMG (${bossReactiveStance.turnsLeft}T · DISPEL/BREAK)`
                          : `SURGE +35% ATK (${bossReactiveStance.turnsLeft}T · DEBUFF/STUN)`}
                      </span>
                    )}
                    <span
                      title={
                        bossUnstoppableTurns > 0
                          ? `Unstoppable for ${bossUnstoppableTurns} turn(s): Immune to Stuns & Queue-Skips until immunity fades.`
                          : bossStunDRStacks > 0
                            ? 'Stun Diminishing Returns (50% resist): Next landed Stun triggers 3T Unstoppable.'
                            : 'Boss can be Staggered (1T) to interrupt a charged Telegraphed Tank-Buster.'
                      }
                      className={`px-1.5 py-0.5 rounded-[3px] border ${
                        bossUnstoppableTurns > 0
                          ? 'bg-amber-950/85 border-amber-400/80 text-amber-200'
                          : bossStunDRStacks > 0
                            ? 'bg-yellow-950/80 border-yellow-400/60 text-yellow-200'
                            : 'bg-sky-950/80 border-sky-400/60 text-sky-200'
                      }`}
                    >
                      {stunStatusLabel}
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Enemy Identity + Compact Buff/Debuff Summary */}
            <div className="flex items-center justify-between gap-2 pt-0.5 min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => openUnitDetailModal('enemy')}
                  className="text-left min-w-0 cursor-pointer group flex items-center gap-2"
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className={`text-xs sm:text-sm font-display font-bold uppercase tracking-wide leading-tight truncate drop-shadow-[0_2px_3px_rgba(0,0,0,0.98)] ${
                        isCaerBannogBloodlust ? 'text-red-200' : 'text-[#F8FAFC] group-hover:text-[#F6E2B3]'
                      }`}
                    >
                      {enemyTemplate.name}
                    </span>
                    <PixelInfoBadgeIcon className="w-3.5 h-3.5 shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.98)]" />
                  </div>
                  <span className="text-[10px] sm:text-[11px] font-mono font-semibold text-[#CBD5E1] shrink-0 tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.98)]">
                    Lv.{enemyTemplate.level} · T{enemyTemplate.tier}
                  </span>
                  <span
                    className={`hidden md:inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#0D131F]/80 border border-white/10 text-[9px] font-mono shrink-0 ${ELEMENT_VISUALS[enemyAffinities.weakness].textClass}`}
                  >
                    Weak: {ELEMENT_VISUALS[enemyAffinities.weakness].shortLabel}
                    {ascensionId === 'monk_astral' ? (
                      <span className="text-sky-300">· 50% DEF &amp; Res Pierce</span>
                    ) : (
                      <>
                        {enemyAffinities.resistantElements.length > 0 && (
                          <span className="text-amber-300">
                            · Res {enemyAffinities.resistantElements.map((e) => ELEMENT_VISUALS[e].shortLabel).join('/')}
                          </span>
                        )}
                        {enemyAffinities.statusImmunities.length > 0 && (
                          <span className="text-rose-300">
                            · No {enemyAffinities.statusImmunities.map((s) => STATUS_EFFECT_CATALOG[s].label).join('/')}
                          </span>
                        )}
                      </>
                    )}
                  </span>
                </button>
                {onInspectEncyclopaedia && ENEMY_BESTIARY[enemyTemplate.id] && (
                  <button
                    type="button"
                    onClick={() =>
                      onInspectEncyclopaedia(
                        { tab: 'bestiary', enemyId: enemyTemplate.id },
                        'Combat'
                      )
                    }
                    title={`Inspect ${enemyTemplate.name} in Encyclopaedia`}
                    aria-label={`Inspect ${enemyTemplate.name} in Encyclopaedia`}
                    className="w-6 h-6 rounded-[4px] bg-[#141A26]/85 hover:bg-[#1E2738] border border-[#D4A24C]/45 text-[#F6E2B3] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  >
                    <PixelEncyclopaediaIcon className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {visibleEnemyMods.length > 0 && (
                <button
                  type="button"
                  onClick={() => openUnitDetailModal('enemy')}
                  title="Click to view all enemy buffs & debuffs"
                  className="flex items-center justify-end gap-1 shrink-0 cursor-pointer"
                >
                  {visibleEnemyMods.map(({ kind, item }) =>
                    kind === 'buff' ? (
                      <span
                        key={item.id}
                        title={item.tooltip}
                        className={`inline-flex items-center gap-0.5 px-1 py-0.5 rounded-[3px] border text-[8px] font-mono font-extrabold leading-none ${
                          item.isPermanent
                            ? 'bg-amber-950/90 border-amber-400/80 text-amber-100'
                            : 'bg-emerald-950/90 border-emerald-400/75 text-emerald-100'
                        }`}
                      >
                        {item.statusIcon ? (
                          <UnifiedStatusSymbol statusId={item.statusIcon} className="w-2.5 h-2.5 shrink-0" />
                        ) : (
                          <UnifiedModifierSymbol
                            direction="up"
                            className={`w-2.5 h-2.5 shrink-0 ${item.isPermanent ? 'text-amber-300' : 'text-emerald-300'}`}
                          />
                        )}
                        <span>{item.symbolText}</span>
                      </span>
                    ) : (
                      <span
                        key={item.id}
                        title={item.tooltip}
                        className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded-[3px] border border-rose-400/80 bg-rose-950/90 text-rose-100 text-[8px] font-mono font-extrabold leading-none"
                      >
                        <UnifiedModifierSymbol direction="down" className="w-2.5 h-2.5 shrink-0 text-rose-300" />
                        <span>{item.symbolText}</span>
                      </span>
                    )
                  )}
                  {hiddenEnemyModCount > 0 && (
                    <span className="px-1 py-0.5 rounded-[3px] border border-white/20 bg-[#0D131F]/90 text-[8px] font-mono font-bold tabular-nums text-[#E2E8F0]">
                      +{hiddenEnemyModCount}
                    </span>
                  )}
                </button>
              )}
            </div>

            {/* Single-Line Last Action Bar (Click to Expand Floating Log Without Layout Shift) */}
            <FloatingCombatLog
              entries={combatLog}
              isExpanded={isCombatLogExpanded}
              onToggleExpand={() => setIsCombatLogExpanded((prev) => !prev)}
              onCloseExpand={() => setIsCombatLogExpanded(false)}
              onOpenFullArchive={
                onOpenLogOverlay ? () => onOpenLogOverlay(activeBattleSnapshot) : undefined
              }
            />
          </header>
        );
      })()}

      {/* Center Open Battleground Stage: Equipped Pet Above Hero · Hero · Summons  <--->  Enemy Summons · Enemy Pet Above Enemy · Enemy */}
      <main
        ref={stageMainRef}
        className="relative z-10 flex-1 flex flex-col justify-center min-h-[240px] sm:min-h-[300px] px-2 sm:px-8 pt-4 sm:pt-6 pb-2 sm:pb-3 overflow-x-clip"
      >
        <CombatVfxCanvas
          ref={vfxCanvasRef}
          stageRef={stageMainRef}
          heroBoxRef={heroSpriteBoxRef}
          enemyBoxRef={enemySpriteBoxRef}
          heroPetBoxRef={heroPetSpriteBoxRef}
          enemyPetBoxRef={enemyPetSpriteBoxRef}
          heroSummonsBoxRef={heroSummonsGroupRef}
          enemySummonsBoxRef={enemySummonsGroupRef}
          vfxQuality={perfSettings.vfxQuality}
          reduceAnimations={perfSettings.reduceAnimations}
          reduceCameraShake={perfSettings.reduceCameraShake}
          heroStatuses={heroStatusList}
          enemyStatuses={enemyStatusList}
          windEvadeActive={heroEvadeTurns > 0 || windDodgeTurns > 0}
          heroAlive={heroHp > 0}
          enemyAlive={enemyHp > 0}
        />
        {(perfSettings.vfxQuality === 'minimal' || perfSettings.reduceAnimations) &&
          projectileFx.map((proj) => renderArenaProjectile(proj, perfSettings.vfxQuality))}
        <div className="w-full max-w-4xl mx-auto flex items-end justify-between gap-2 sm:gap-8 mb-[64px] sm:mb-[74px]">
          {/* Player Side: Hero (with Equipped Pet Above) · Allied Summons Grounded Bottom-Right & Right of Hero */}
          <div
            className={`min-w-0 flex items-end justify-start gap-0.5 sm:gap-2.5 pl-1 sm:pl-4 ${
              tidalPullActive ? 'animate-tidal-pull' : ''
            }`}
          >
            {/* 1. Primary Hero (Equipped Pet Perched Above) + Compact Stacked Bars Directly Underneath Feet */}
            <div className="relative z-10 flex flex-col items-center shrink-0">
              {/* Hero Popups Anchor Strictly Above Pet + Hero Ceiling (Never Overlaying Player, Pet, or Summons) */}
              {popups
                .filter((p) => p.target === 'hero')
                .map((p) => (
                  <div
                    key={p.id}
                    style={{
                      transform: `translate(calc(-50% + ${p.xOffsetPx}px), ${p.yOffsetPx}px)`,
                    }}
                    className="pointer-events-none absolute bottom-full left-1/2 mb-1.5 z-30"
                  >
                    <span
                      style={{
                        color: p.color,
                        ...(p.kind === 'status' || p.kind === 'crit' || p.kind === 'synergy'
                          ? { borderColor: `${p.color}88` }
                          : {}),
                        ...(p.staggerDelayMs > 0 ? { animationDelay: `${p.staggerDelayMs}ms` } : {}),
                      }}
                      className={`inline-flex items-center gap-1 whitespace-nowrap font-mono font-extrabold animate-float-damage drop-shadow-[0_2px_3px_rgba(0,0,0,0.96)] ${
                        p.kind === 'status'
                          ? 'text-[10px] sm:text-xs px-1.5 py-0.5 rounded-[4px] bg-[#0B090A]/92 border shadow-md'
                          : p.kind === 'crit' || p.kind === 'synergy'
                            ? 'text-xs sm:text-sm px-1.5 py-0.5 rounded-[4px] bg-[#0B090A]/90 border shadow-lg'
                            : 'text-xs sm:text-sm'
                      }`}
                    >
                      {p.statusIds?.map((stId) => (
                        <UnifiedStatusSymbol key={stId} statusId={stId} className="w-3.5 h-3.5 shrink-0" />
                      ))}
                      <span>{p.text}</span>
                    </span>
                  </div>
                ))}
              {petBlockFlash && (
                <div
                  key={`pet-barrier-tag-${petBlockFlash.key}`}
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-30 flex flex-col items-center gap-0.5"
                >
                  <span
                    style={{ color: petBlockFlash.color }}
                    className="whitespace-nowrap text-center leading-tight font-mono text-[9px] sm:text-[10px] font-extrabold animate-pet-barrier-tag drop-shadow-[0_2px_3px_rgba(0,0,0,0.98)]"
                  >
                    {petBlockFlash.label}
                  </span>
                  <span
                    style={{
                      borderColor: `${petBlockFlash.color}AA`,
                      color: '#FFFFFF',
                      backgroundColor: '#070B13E6',
                      boxShadow: `0 0 16px ${petBlockFlash.color}88`,
                    }}
                    className="animate-pet-barrier-tag inline-block whitespace-nowrap px-2 py-0.5 rounded-[4px] border text-[9px] sm:text-[10px] font-mono font-extrabold tracking-wider"
                  >
                    {ELEMENT_VISUALS[petBlockFlash.element].shortLabel} BARRIER · {petBlockFlash.blockPct}%
                  </span>
                </div>
              )}
              {/* Equipped Pet Sitting Just Above the Player */}
              {equippedPet && (() => {
                const petStyle = RARITY_CONFIG[equippedPet.rarity];
                const petTypeMeta = PET_TYPE_META[equippedPet.petType];
                const petElColor = ELEMENT_VISUALS[equippedPet.element].accentHex;
                const isShadowGhost = hero.archetype === 'shadowmancer' && equippedPet.petType === 'ghost';
                const petAnimState: CombatUnitAnimState = petBlockFlash
                  ? { kind: 'guard', color: petBlockFlash.color }
                  : petVolleyActive
                    ? { kind: 'physical-attack', color: petTypeMeta.accentHex }
                    : { kind: 'idle' };
                const showPetEntry = petEntryActive && !perfSettings.reduceAnimations;
                const unitAnimClass =
                  showPetEntry && petAnimState.kind === 'idle'
                    ? ''
                    : getUnitAnimClass(petAnimState, 'hero');
                return (
                  <div
                    key={equippedPet.id}
                    className="pointer-events-none select-none relative z-[14] flex flex-col items-center -mb-2 sm:-mb-2.5 shrink-0"
                  >
                    <div
                      className={`pointer-events-none mb-0.5 px-1 py-0.5 rounded bg-[#080B13]/82 border ${petStyle.borderClass} text-[7px] sm:text-[8px] font-mono leading-none whitespace-nowrap shadow ${
                        showPetEntry ? 'vfx-pet-entry-nameplate' : ''
                      }`}
                    >
                      <span className={`font-bold ${petStyle.textClass}`}>{equippedPetName}</span>
                      <span className="text-sky-300 ml-1">
                        {
                          computePetCombatValues(
                            equippedPet,
                            { ...effectiveHeroStats, maxHp: hero.maxHp },
                            maxHeroWard,
                            hero.archetype
                          ).blockChancePct
                        }%
                      </span>
                    </div>
                    <div
                      ref={heroPetSpriteBoxRef}
                      style={
                        {
                          ...(petAnimState.color ? { '--fx-color': petAnimState.color } : {}),
                          ...(petBlockFlash ? { '--pet-block-color': petBlockFlash.color } : { '--pet-block-color': petElColor }),
                          '--pet-entry-color': petElColor,
                          ...(petAnimState.kind === 'idle' && !showPetEntry ? { animationDuration: '2.4s' } : {}),
                        } as React.CSSProperties
                      }
                      className={`relative flex flex-col items-center max-sm:scale-[0.84] origin-bottom ${unitAnimClass} ${
                        petBlockFlash ? 'animate-pet-block-intercept' : ''
                      } ${petVolleyActive ? 'translate-x-5 translate-y-1 scale-105' : ''}`}
                    >
                      {showPetEntry && (
                        <PixelPetEntryVfx color={petElColor} vfxQuality={perfSettings.vfxQuality} />
                      )}
                      {petBlockFlash && (perfSettings.vfxQuality === 'minimal' || perfSettings.reduceAnimations) && (
                        <div
                          aria-hidden="true"
                          className="vfx-pet-barrier-dome absolute -inset-2 border-2"
                          style={{
                            borderColor: petBlockFlash.color,
                            backgroundColor: `${petBlockFlash.color}22`,
                            boxShadow: '0 0 0 1px #14151B',
                          }}
                        />
                      )}
                      <div className={`relative z-10 ${showPetEntry ? 'vfx-pet-entry-descend' : ''}`}>
                        <PixelSprite
                          sprite={equippedPet.sprite}
                          size={56}
                          showAura={isShadowGhost || equippedPet.rarity === 'Legendary' || equippedPet.rarity === 'Mythic'}
                        />
                      </div>
                      <div className="relative z-0 flex items-center justify-center -mt-1.5">
                        {turnActor === 'pet' && !combatEnded && (
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute w-14 h-3.5 rounded-full border border-sky-300/85 shadow-[0_0_12px_rgba(56,189,248,0.5)] animate-arena-turn-ring"
                          />
                        )}
                        <div
                          aria-hidden="true"
                          style={{
                            background: 'radial-gradient(ellipse at center, rgba(4,6,11,0.78) 0%, rgba(4,6,11,0.3) 65%, transparent 100%)',
                          }}
                          className={`w-10 h-2 rounded-full ${showPetEntry ? 'vfx-pet-entry-shadow' : ''}`}
                        />
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Hero Battlefield Sprite + Status VFX + Ground Shadow & Active-Turn Ring */}
              <div
                ref={heroSpriteBoxRef}
                onClick={() => openUnitDetailModal('hero')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openUnitDetailModal('hero');
                  }
                }}
                title="Click to view combat stats, stance, loadout, and full buff/debuff details"
                style={
                  {
                    ...(heroAnim.color ? { '--fx-color': heroAnim.color } : {}),
                    ...(heroAnim.kind === 'idle'
                      ? { animationDelay: '0s', animationDuration: '2.7s' }
                      : {}),
                  } as React.CSSProperties
                }
                className={`relative flex flex-col items-center max-sm:scale-[0.86] origin-bottom cursor-pointer ${getUnitAnimClass(heroAnim, 'hero')}`}
              >
                {renderUnitStatusVfx(
                  heroStatusList,
                  heroEvadeTurns > 0 || windDodgeTurns > 0,
                  perfSettings.vfxQuality !== 'minimal' && !perfSettings.reduceAnimations
                )}
                {castFx
                  .filter((fx) => fx.actor === 'hero')
                  .slice(-1)
                  .map((fx) => (
                    <div
                      key={`hero-cast-halo-${fx.id}`}
                      aria-hidden="true"
                      style={{
                        background: `radial-gradient(circle, ${fx.color}55 0%, ${fx.color}1C 50%, transparent 74%)`,
                      }}
                      className="vfx-cast-aura-bloom pointer-events-none absolute -inset-7 rounded-full z-[8]"
                    />
                  ))}
                {(heroStatusList.length > 0 || hero.archetype === 'blood_mage') && (
                  <div
                    aria-hidden="true"
                    style={{
                      background:
                        heroStatusList.length > 0
                          ? `radial-gradient(circle, ${STATUS_EFFECT_CATALOG[heroStatusList[0].id].colorHex}30 0%, transparent 72%)`
                          : 'radial-gradient(circle, rgba(220,38,38,0.24) 0%, transparent 72%)',
                    }}
                    className="pointer-events-none absolute -inset-2 rounded-full animate-unit-status-aura"
                  />
                )}
                {meditateTurnsRemaining > 0 && heroHp > 0 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-3 rounded-full border border-teal-300/60 bg-teal-400/10 animate-meditate-aura z-[9]"
                  />
                )}
                {hero.archetype === 'sword_dancer' && spiritBlades > 0 && heroHp > 0 && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex items-center justify-center z-[14]"
                  >
                    <div
                      className={`relative w-[136px] h-[136px] ${
                        perfSettings.reduceAnimations ? '' : 'animate-sd-blade-orbit'
                      }`}
                    >
                      {[0, 1, 2, 3, 4, 5].slice(0, spiritBlades).map((idx) => {
                        const angleDeg = (360 / Math.max(1, spiritBlades)) * idx - 90;
                        const rad = (angleDeg * Math.PI) / 180;
                        const radiusPx = 58;
                        const xPct = 50 + (Math.cos(rad) * radiusPx * 100) / 136;
                        const yPct = 50 + (Math.sin(rad) * radiusPx * 100) / 136;
                        return (
                          <div
                            key={`orbit-blade-${idx}`}
                            style={{
                              left: `${xPct.toFixed(1)}%`,
                              top: `${yPct.toFixed(1)}%`,
                              transform: `translate(-50%, -50%) rotate(${Math.round(angleDeg + 90)}deg)`,
                            }}
                            className="absolute"
                          >
                            <div className={perfSettings.reduceAnimations ? '' : 'animate-sd-blade-bob'}>
                              <svg
                                viewBox="0 0 18 34"
                                className="w-4 h-7 drop-shadow-[0_0_8px_rgba(56,189,248,0.92)]"
                              >
                                <polygon
                                  points="9,1 13,10 11,24 9,26 7,24 5,10"
                                  fill="#38BDF8"
                                  stroke="#E0F2FE"
                                  strokeWidth="1"
                                />
                                <rect x="4" y="24" width="10" height="2.4" rx="1" fill="#FBBF24" />
                                <rect x="7.8" y="26" width="2.4" height="6" rx="1" fill="#FDE68A" />
                              </svg>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
                <div
                  className={`relative z-10 transition-all duration-500 ${
                    heroHp <= 0 || outcomeTransition === 'defeat' || combatEnded === 'defeat'
                      ? 'opacity-40 scale-90 translate-y-2 -rotate-6 grayscale'
                      : ''
                  }`}
                >
                  <PixelSprite
                    sprite={SpriteManager.resolveActiveSprite(hero) as SpriteKey}
                    size={112}
                    crownAccessory={hero.equippedCrownAccessory}
                    showAura={true}
                    showSparkles={hero.tier >= 6 || hero.equippedSpriteSkin !== 'class_default'}
                    ascensionId={ascensionId}
                    druidForm={combatDruidForm}
                    hpRatio={heroHp / Math.max(1, hero.maxHp)}
                    spiritBladesCount={spiritBlades}
                    reaveChargePct={reaveCharge}
                    animateAscension={!perfSettings.reduceAnimations}
                  />
                </div>
                {/* Grounded Dual-Layer Elliptical Contact Shadow & Active-Turn Floor Focus Ring */}
                <div className="relative z-0 flex items-center justify-center -mt-3.5">
                  {turnActor === 'hero' && !combatEnded && (
                    <div
                      aria-hidden="true"
                      className={`pointer-events-none absolute w-32 h-7 rounded-full border-2 animate-arena-turn-ring ${
                        hero.archetype === 'blood_mage'
                          ? 'border-rose-400/80 shadow-[0_0_20px_rgba(251,113,133,0.5)]'
                          : 'border-[#D4A24C]/85 shadow-[0_0_20px_rgba(212,162,76,0.5)]'
                      }`}
                    />
                  )}
                  <div
                    aria-hidden="true"
                    style={{
                      background:
                        'radial-gradient(ellipse at center, rgba(255,255,255,0.08) 0%, transparent 72%)',
                    }}
                    className="pointer-events-none absolute w-30 h-6 rounded-full"
                  />
                  <div
                    aria-hidden="true"
                    style={{
                      background:
                        'radial-gradient(ellipse at center, rgba(4,6,11,0.92) 0%, rgba(4,6,11,0.52) 58%, transparent 100%)',
                    }}
                    className="w-24 h-4.5 rounded-full"
                  />
                </div>
              {(perfSettings.vfxQuality === 'minimal' || perfSettings.reduceAnimations) &&
                castFx
                  .filter((fx) => fx.actor === 'hero')
                  .map((fx) => (
                    <div
                      key={fx.id}
                      className="pointer-events-none absolute inset-0 flex items-center justify-center z-15"
                    >
                      {renderCombatCastFx(fx, perfSettings.vfxQuality)}
                    </div>
                  ))}
              {(perfSettings.vfxQuality === 'minimal' || perfSettings.reduceAnimations) &&
                combatFx
                  .filter((fx) => fx.target === 'hero')
                  .map((fx) => (
                    <div
                      key={fx.id}
                      className="pointer-events-none absolute inset-0 flex items-center justify-center z-20"
                    >
                      {renderCombatImpactFx(fx, perfSettings.vfxQuality)}
                    </div>
                  ))}
              {petBlockFlash && (
                <div
                  key={`pet-barrier-${petBlockFlash.key}`}
                  aria-hidden="true"
                  style={
                    {
                      '--pet-block-color': petBlockFlash.color,
                    } as React.CSSProperties
                  }
                  className="pointer-events-none absolute -inset-6 flex items-center justify-center z-25"
                >
                  {(perfSettings.vfxQuality === 'minimal' || perfSettings.reduceAnimations) && (
                    <PixelPetBarrierFx color={petBlockFlash.color} vfxQuality={perfSettings.vfxQuality} />
                  )}
                  {/* Elemental crest emblem at the dome apex */}
                  <div
                    className="vfx-pet-barrier-dome absolute -top-1 w-6 h-6 border-2 bg-[#070B12]/95 flex items-center justify-center shadow-[0_0_0_1px_#14151B]"
                    style={{
                      borderColor: petBlockFlash.color,
                      color: petBlockFlash.color,
                    }}
                  >
                    <ElementIcon element={petBlockFlash.element} className="w-3.5 h-3.5" />
                  </div>
                </div>
              )}
              </div>

              {/* Hero Compact Stacked Bars + Buffs/Statuses Anchored Directly Underneath Feet (Does Not Shift Floor Alignment) */}
              <div className="absolute top-full left-1/2 -translate-x-1/2 mt-0.5 flex flex-col items-center z-20">
                <button
                  type="button"
                  onClick={() => openUnitDetailModal('hero')}
                  title="Click to view combat stats, stance, loadout, and full buff/debuff details"
                  className="w-[108px] sm:w-[134px] rpg-frame-stone hover:outline-[#D4A24C]/90 rounded-[5px] p-[4px] space-y-[2px] transition-colors cursor-pointer"
                >
                  {/* Hero HP */}
                  <div className="h-3 bg-[#0B0F18] rounded-[2px] overflow-hidden border border-emerald-400/35 relative">
                    <div
                      className="h-full bg-gradient-to-r from-[#15803D] via-[#16A34A] to-[#4ADE80] transition-all duration-300 ease-out"
                      style={{ width: `${Math.max(0, Math.min(100, (heroHp / Math.max(1, effectiveHeroMaxHp)) * 100))}%` }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center text-[8px] sm:text-[8.5px] font-mono font-bold tabular-nums text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.98)]">
                      {heroHp.toLocaleString()}
                    </div>
                  </div>
                  {/* Hero Resource */}
                  {hero.archetype === 'blood_mage' ? (
                    <div
                      className="h-2.5 bg-[#0B0F18] rounded-[2px] overflow-hidden border relative"
                      style={{ borderColor: resourceTheme.borderColor }}
                    >
                      <div
                        className="h-full transition-all duration-300 ease-out"
                        style={{
                          width: `${Math.max(0, Math.min(100, (heroHp / Math.max(1, effectiveHeroMaxHp)) * 100))}%`,
                          background: resourceTheme.fillGradient,
                        }}
                      />
                      <div className="absolute inset-0 flex items-center justify-center text-[7.5px] font-mono font-bold tabular-nums text-[#FFF1F2] drop-shadow-[0_1px_2px_rgba(0,0,0,0.98)]">
                        HP-CAST
                      </div>
                    </div>
                  ) : (
                    <div
                      className="h-2.5 bg-[#0B0F18] rounded-[2px] overflow-hidden border relative"
                      style={{ borderColor: resourceTheme.borderColor }}
                    >
                      <div
                        className="h-full transition-all duration-300 ease-out"
                        style={{
                          width: `${Math.max(0, Math.min(100, (heroResource / Math.max(1, maxHeroResource)) * 100))}%`,
                          background: resourceTheme.fillGradient,
                        }}
                      />
                      <div className="absolute inset-0 flex items-center justify-center text-[7.5px] font-mono font-bold tabular-nums text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.98)]">
                        {heroResource}/{maxHeroResource}
                      </div>
                    </div>
                  )}
                  {/* Hero Ward */}
                  {(() => {
                    const isBloodMageWard = hero.archetype === 'blood_mage' && !isWardForbidden;
                    const isOverExtendedWard = isCrimsonLord && heroWard > maxHeroWard;
                    const wardDenom = isCrimsonLord ? maxHeroWard : maxHeroWard;
                    return (
                      <div
                        className={`h-2.5 bg-[#0B0F18] rounded-[2px] overflow-hidden border relative ${
                          isWardForbidden
                            ? 'border-rose-500/35'
                            : isOverExtendedWard
                              ? 'border-amber-400/90 ring-1 ring-amber-400/60 shadow-[0_0_10px_rgba(245,158,11,0.55)]'
                              : isBloodMageWard
                                ? 'border-[#991B1B] ring-1 ring-[#DC2626]/45 shadow-[0_0_8px_rgba(185,28,28,0.45)]'
                                : 'border-purple-400/45'
                        }`}
                        title={
                          isWardForbidden
                            ? 'Berserker Pact: Ward Forbidden (0 Max Ward)'
                            : isCrimsonLord
                              ? `Blood-Ward ${heroWard.toLocaleString()} / ${maxHeroWard.toLocaleString()} baseline (45k base + Max HP & Ward scaling · ${crimsonLordWardMitigationPct}% Attack→Bleed Mit · Over-extends on Bleed · Charge ${crimsonWardCharge}% · ${crimsonBleedTickTurns}T Bleed)`
                              : isBloodMageWard
                                ? `Blood-Ward ${heroWard.toLocaleString()} / ${maxHeroWard.toLocaleString()}`
                                : `Ward ${heroWard.toLocaleString()} / ${maxHeroWard.toLocaleString()}`
                        }
                      >
                        <div
                          className={`h-full transition-all duration-300 ease-out ${
                            isOverExtendedWard
                              ? 'bg-gradient-to-r from-[#7F1D1D] via-[#E11D48] to-[#F59E0B]'
                              : isBloodMageWard
                                ? 'bg-gradient-to-r from-[#450A0A] via-[#7F1D1D] to-[#DC2626]'
                                : 'bg-gradient-to-r from-[#6D28D9] via-[#7C3AED] to-[#A855F7]'
                          }`}
                          style={{
                            width: isWardForbidden
                              ? '0%'
                              : `${Math.max(
                                  0,
                                  Math.min(
                                    100,
                                    (heroWard / Math.max(1, wardDenom)) * 100
                                  )
                                )}%`,
                          }}
                        />
                        <div
                          className={`absolute inset-0 flex items-center justify-center text-[7.5px] font-mono font-bold tabular-nums drop-shadow-[0_1px_2px_rgba(0,0,0,0.98)] ${
                            isWardForbidden
                              ? 'text-rose-300/85'
                              : isOverExtendedWard
                                ? 'text-[#FEF3C7]'
                                : isBloodMageWard
                                  ? 'text-[#FEE2E2]'
                                  : 'text-[#FAF5FF]'
                          }`}
                        >
                          {isWardForbidden
                            ? '0 · NO WARD'
                            : isOverExtendedWard
                              ? `${heroWard.toLocaleString()} · OVER-EXT`
                              : heroWard.toLocaleString()}
                        </div>
                      </div>
                    );
                  })()}
                  {/* Hero Echo */}
                  <div className="h-2 bg-[#0B0F18] rounded-[2px] overflow-hidden border border-amber-400/40 relative">
                    <div
                      className={`h-full transition-all duration-300 ${
                        heroEchoSilencedTurns > 0
                          ? 'bg-rose-500'
                          : soulResonance >= ECHO_SURGE_MAX_RESONANCE
                            ? 'bg-[#D4A24C]'
                            : 'bg-[#F59E0B]'
                      }`}
                      style={{
                        width: `${Math.max(0, Math.min(100, (soulResonance / ECHO_SURGE_MAX_RESONANCE) * 100))}%`,
                      }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center text-[7px] font-mono font-bold tabular-nums text-[#FFFBEB] drop-shadow-[0_1px_2px_rgba(0,0,0,0.98)]">
                      {heroEchoSilencedTurns > 0 ? `SIL ${heroEchoSilencedTurns}T` : `ECHO ${soulResonance}%`}
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* 2. Co-op Ally Sprite & Bars Beside Primary Hero */}
            {coopPartnerUnit && (
              <div className="relative z-[11] flex flex-col items-center shrink-0 translate-y-[6px] sm:translate-y-[8px] ml-0.5 sm:ml-2">
                {popups
                  .filter((p) => p.target === 'partner')
                  .map((p) => (
                    <div
                      key={p.id}
                      style={{
                        transform: `translate(calc(-50% + ${p.xOffsetPx}px), ${p.yOffsetPx}px)`,
                      }}
                      className="pointer-events-none absolute bottom-full left-1/2 mb-1.5 z-30"
                    >
                      <span
                        style={{
                          color: p.color,
                          ...(p.kind === 'status' || p.kind === 'crit' || p.kind === 'synergy'
                            ? { borderColor: `${p.color}88` }
                            : {}),
                          ...(p.staggerDelayMs > 0 ? { animationDelay: `${p.staggerDelayMs}ms` } : {}),
                        }}
                        className="inline-flex items-center gap-1 whitespace-nowrap font-mono font-extrabold animate-float-damage text-[11px] sm:text-xs px-1.5 py-0.5 rounded-[4px] bg-[#0B090A]/85 border border-cyan-500/40 drop-shadow-[0_2px_3px_rgba(0,0,0,0.96)]"
                      >
                        <span>{p.text}</span>
                      </span>
                    </div>
                  ))}
                <div className="mb-0.5 px-1.5 py-0.5 rounded bg-[#07111A]/88 border border-cyan-400/60 text-[8px] sm:text-[9px] font-mono font-bold text-cyan-200 whitespace-nowrap shadow">
                  {coopMode === 'guest' ? 'P1 · ' : 'P2 · '}
                  {coopPartnerUnit.name} · Lv.{coopPartnerUnit.level}
                </div>
                <div
                  className={`relative flex flex-col items-center max-sm:scale-[0.8] origin-bottom animate-float-slow transition-all duration-500 ${
                    coopPartnerUnit.hp <= 0 ? 'opacity-35 scale-90 -rotate-6 grayscale' : ''
                  }`}
                >
                  <PixelSprite
                    sprite={coopPartnerUnit.spriteKey as SpriteKey}
                    size={96}
                    crownAccessory={coopPartnerUnit.crownAccessory}
                    showAura={true}
                    ascensionId={coopPartnerUnit.ascensionId ?? undefined}
                    hpRatio={coopPartnerUnit.hp / Math.max(1, coopPartnerUnit.maxHp)}
                    animateAscension={!perfSettings.reduceAnimations}
                  />
                  <div className="relative z-0 flex items-center justify-center -mt-3">
                    {((coopMode === 'guest' && turnActor === 'hero') ||
                      (coopMode === 'host' && turnActor === 'partner')) &&
                      !combatEnded && (
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute w-28 h-6 rounded-full border-2 border-cyan-400/85 shadow-[0_0_16px_rgba(34,211,238,0.55)] animate-arena-turn-ring"
                        />
                      )}
                    <div
                      aria-hidden="true"
                      style={{
                        background:
                          'radial-gradient(ellipse at center, rgba(4,6,11,0.88) 0%, rgba(4,6,11,0.45) 60%, transparent 100%)',
                      }}
                      className="w-20 h-3.5 rounded-full"
                    />
                  </div>
                </div>
                <div className="mt-0.5 w-[96px] sm:w-[118px] rpg-frame-stone rounded-[5px] p-[3px] space-y-[2px]">
                  <div className="h-2.5 bg-[#0B0F18] rounded-[2px] overflow-hidden border border-cyan-400/45 relative">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-700 via-cyan-500 to-emerald-400 transition-all duration-300"
                      style={{
                        width: `${Math.max(0, Math.min(100, (coopPartnerUnit.hp / Math.max(1, coopPartnerUnit.maxHp)) * 100))}%`,
                      }}
                    />
                    <div className="absolute inset-0 flex items-center justify-center text-[7.5px] font-mono font-bold tabular-nums text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.98)]">
                      {coopPartnerUnit.hp.toLocaleString()}
                    </div>
                  </div>
                  <div className="h-2 bg-[#0B0F18] rounded-[2px] overflow-hidden border border-sky-400/35 relative">
                    <div
                      className="h-full bg-gradient-to-r from-sky-700 to-sky-400 transition-all duration-300"
                      style={{
                        width: `${Math.max(0, Math.min(100, (coopPartnerUnit.resource / Math.max(1, coopPartnerUnit.maxResource)) * 100))}%`,
                      }}
                    />
                  </div>
                  {coopPartnerUnit.maxWard > 0 && (
                    <div className="h-2 bg-[#0B0F18] rounded-[2px] overflow-hidden border border-purple-400/35 relative">
                      <div
                        className="h-full bg-gradient-to-r from-purple-800 to-purple-400 transition-all duration-300"
                        style={{
                          width: `${Math.max(0, Math.min(100, (coopPartnerUnit.ward / Math.max(1, coopPartnerUnit.maxWard)) * 100))}%`,
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 3. Active Summoned Entities Staged Around Bottom & Right of Hero on the Arena Floor */}
            {activeSummons.length > 0 && (
              <div
                ref={heroSummonsGroupRef}
                className="pointer-events-none select-none relative z-[12] self-end flex flex-nowrap items-end justify-start -space-x-2.5 sm:space-x-0 sm:gap-2.5 ml-0.5 sm:ml-4 translate-y-[4px] sm:translate-y-[6px] min-w-0"
              >
                {activeSummons.map((comp, slotIdx) => {
                  const elVis = ELEMENT_VISUALS[comp.element];
                  const hpPct = Math.max(0, Math.min(100, (comp.hp / comp.maxHp) * 100));
                  const shieldPct = Math.max(8, Math.min(100, Math.round(comp.guardSharePct * 100)));
                  const interceptState = summonIntercepts[comp.uid];
                  const staggerClass =
                    slotIdx === 0
                      ? 'translate-y-[2px]'
                      : slotIdx === 1
                        ? 'translate-y-[14px] sm:translate-y-[18px]'
                        : 'translate-y-[6px] sm:translate-y-[8px]';
                  const summonAnimState: CombatUnitAnimState = interceptState
                    ? { kind: interceptState.kind === 'block' ? 'guard' : 'physical-hit', color: interceptState.color }
                    : summonVolleyActive
                      ? { kind: 'physical-attack', color: elVis.accentHex }
                      : { kind: 'idle' };

                  return (
                    <div
                      key={comp.uid}
                      className={`pointer-events-none select-none relative flex flex-col items-center transition-transform duration-200 ${staggerClass}`}
                    >
                      {/* Synchronized Battlefield Sprite (Player-Mirroring Stance & Shadow) */}
                      <div
                        style={
                          {
                            ...(summonAnimState.color ? { '--fx-color': summonAnimState.color } : {}),
                            ...(summonAnimState.kind === 'idle'
                              ? {
                                  animationDelay: `-${((slotIdx + 1) * 0.65).toFixed(2)}s`,
                                  animationDuration: `${(2.6 + slotIdx * 0.25).toFixed(2)}s`,
                                }
                              : {}),
                          } as React.CSSProperties
                        }
                        className={`relative flex flex-col items-center max-sm:scale-[0.78] origin-bottom ${getUnitAnimClass(summonAnimState, 'hero')} ${
                          interceptState
                            ? interceptState.kind === 'block'
                              ? 'animate-summon-block'
                              : 'animate-summon-intercept'
                            : ''
                        } ${summonVolleyActive ? 'translate-x-4 -translate-y-1 scale-105' : ''}`}
                      >
                        <div className="relative z-10">
                          <PixelSprite sprite={comp.sprite} size={68} />
                        </div>
                        <div className="relative z-0 flex items-center justify-center -mt-2.5">
                          {turnActor === 'summons' && !combatEnded && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute w-18 h-4 rounded-full border border-teal-300/80 shadow-[0_0_14px_rgba(45,212,191,0.45)] animate-arena-turn-ring"
                            />
                          )}
                          <div
                            aria-hidden="true"
                            style={{
                              background:
                                'radial-gradient(ellipse at center, rgba(4,6,11,0.84) 0%, rgba(4,6,11,0.38) 65%, transparent 100%)',
                            }}
                            className="w-14 h-3 rounded-full"
                          />
                        </div>

                        {interceptState && (
                          <>
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 flex items-center justify-center z-20"
                            >
                              <div
                                className="combat-fx-intercept-flash w-16 h-16 rounded-full border-2 flex items-center justify-center"
                                style={{
                                  borderColor: interceptState.color,
                                  backgroundColor: `${interceptState.color}2A`,
                                  boxShadow: `0 0 20px ${interceptState.color}, inset 0 0 10px #FFFFFFAA`,
                                }}
                              >
                                <div
                                  className="w-8 h-8 rotate-45 border border-white/85"
                                  style={{ backgroundColor: `${interceptState.color}44` }}
                                />
                              </div>
                            </div>
                            <span
                              style={{ color: interceptState.color }}
                              className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1 z-30 font-mono text-[10px] sm:text-xs font-extrabold whitespace-nowrap animate-float-damage drop-shadow-[0_2px_3px_rgba(0,0,0,0.98)]"
                            >
                              {interceptState.tag}
                            </span>
                          </>
                        )}
                      </div>

                      {/* Slim Summon Micro-Bars Anchored Directly Under Feet */}
                      <div className="absolute top-full left-1/2 -translate-x-1/2 mt-0.5 w-[60px] sm:w-[76px] rpg-frame-stone outline-teal-400/55 rounded-[4px] px-1 py-0.5 space-y-[2px]">
                        <div className="h-1.5 bg-[#0E131D] rounded-sm overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-[#16A34A] to-[#4ADE80] transition-all duration-300 ease-out"
                            style={{ width: `${hpPct}%` }}
                          />
                        </div>
                        <div className="h-1 bg-[#0E131D] rounded-sm overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-[#D97706] to-[#FACC15] transition-all duration-300 ease-out"
                            style={{ width: `${shieldPct}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-center text-[7px] font-mono text-[#E2E8F0] leading-none">
                          <span className="truncate">{comp.name}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right-Side Enemy / Raid Boss: Active Enemy Summons In Front · Enemy Pet Sitting Above Enemy Owner */}
          <div className="relative z-10 flex items-end justify-end shrink-0 pr-1 sm:pr-4">
            {/* Active Enemy Summoned Minions Staged In Front of Enemy Mirroring Player Summons */}
            {activeEnemySummons.length > 0 && (
              <div
                ref={enemySummonsGroupRef}
                className="pointer-events-none select-none relative z-[12] self-end flex flex-nowrap items-end justify-end -space-x-2.5 sm:space-x-0 sm:gap-2.5 mr-0.5 sm:mr-4 translate-y-[4px] sm:translate-y-[6px] min-w-0"
              >
                {activeEnemySummons.map((eSum, slotIdx) => {
                  const elVis = ELEMENT_VISUALS[eSum.element];
                  const hpPct = Math.max(0, Math.min(100, (eSum.hp / eSum.maxHp) * 100));
                  const shieldPct = Math.max(8, Math.min(100, Math.round(eSum.guardSharePct * 100)));
                  const interceptState = enemySummonIntercepts[eSum.uid];
                  const staggerClass =
                    slotIdx === 0
                      ? 'translate-y-[2px]'
                      : slotIdx === 1
                        ? 'translate-y-[14px] sm:translate-y-[18px]'
                        : 'translate-y-[6px] sm:translate-y-[8px]';
                  const eSumAnimState: CombatUnitAnimState = interceptState
                    ? { kind: 'physical-hit', color: interceptState.color }
                    : enemySummonVolleyActive
                      ? { kind: 'physical-attack', color: elVis.accentHex }
                      : { kind: 'idle' };

                  return (
                    <div
                      key={eSum.uid}
                      className={`pointer-events-none select-none relative flex flex-col items-center transition-transform duration-200 ${staggerClass}`}
                    >
                      <div
                        style={
                          {
                            ...(eSumAnimState.color ? { '--fx-color': eSumAnimState.color } : {}),
                            ...(eSumAnimState.kind === 'idle'
                              ? {
                                  animationDelay: `-${((slotIdx + 1) * 0.7).toFixed(2)}s`,
                                  animationDuration: `${(2.65 + slotIdx * 0.25).toFixed(2)}s`,
                                }
                              : {}),
                          } as React.CSSProperties
                        }
                        className={`relative flex flex-col items-center max-sm:scale-[0.78] origin-bottom ${getUnitAnimClass(
                          eSumAnimState,
                          'enemy'
                        )} ${interceptState ? 'animate-summon-intercept' : ''} ${
                          enemySummonVolleyActive ? '-translate-x-4 -translate-y-1 scale-105' : ''
                        }`}
                      >
                        <div className="relative z-10">
                          <PixelSprite sprite={eSum.sprite} size={68} className="-scale-x-100" />
                        </div>
                        <div className="relative z-0 flex items-center justify-center -mt-2.5">
                          {turnActor === 'enemy' && !combatEnded && (
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute w-18 h-4 rounded-full border border-rose-400/80 shadow-[0_0_14px_rgba(244,63,94,0.45)] animate-arena-turn-ring"
                            />
                          )}
                          <div
                            aria-hidden="true"
                            style={{
                              background:
                                'radial-gradient(ellipse at center, rgba(4,6,11,0.84) 0%, rgba(4,6,11,0.38) 65%, transparent 100%)',
                            }}
                            className="w-14 h-3 rounded-full"
                          />
                        </div>

                        {interceptState && (
                          <>
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute inset-0 flex items-center justify-center z-20"
                            >
                              <div
                                className="combat-fx-intercept-flash w-16 h-16 rounded-full border-2 flex items-center justify-center"
                                style={{
                                  borderColor: interceptState.color,
                                  backgroundColor: `${interceptState.color}2A`,
                                  boxShadow: `0 0 20px ${interceptState.color}, inset 0 0 10px #FFFFFFAA`,
                                }}
                              />
                            </div>
                            <span
                              style={{ color: interceptState.color }}
                              className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1 z-30 font-mono text-[10px] sm:text-xs font-extrabold whitespace-nowrap animate-float-damage drop-shadow-[0_2px_3px_rgba(0,0,0,0.98)]"
                            >
                              {interceptState.tag}
                            </span>
                          </>
                        )}
                      </div>

                      {/* Slim Enemy Summon Micro-Bars Anchored Directly Under Feet */}
                      <div className="absolute top-full left-1/2 -translate-x-1/2 mt-0.5 w-[60px] sm:w-[76px] rpg-frame-stone outline-rose-400/55 rounded-[4px] px-1 py-0.5 space-y-[2px]">
                        <div className="h-1.5 bg-[#0E131D] rounded-sm overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-[#B91C1C] to-[#F87171] transition-all duration-300 ease-out"
                            style={{ width: `${hpPct}%` }}
                          />
                        </div>
                        <div className="h-1 bg-[#0E131D] rounded-sm overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-[#D97706] to-[#FACC15] transition-all duration-300 ease-out"
                            style={{ width: `${shieldPct}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-center text-[7px] font-mono text-[#E2E8F0] leading-none">
                          <span className="truncate">{eSum.name}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Primary Enemy Column: Enemy Pet Perched Just Above Enemy Owner (Mirroring Hero + Pet) */}
            <div className="relative z-10 flex flex-col items-center shrink-0">
              {/* Enemy Popups Anchor Strictly Above Enemy Pet + Enemy Ceiling */}
              {popups
                .filter((p) => p.target === 'enemy')
                .map((p) => (
                  <div
                    key={p.id}
                    style={{
                      transform: `translate(calc(-50% + ${p.xOffsetPx}px), ${p.yOffsetPx}px)`,
                    }}
                    className="pointer-events-none absolute bottom-full left-1/2 mb-1.5 z-30"
                  >
                    <span
                      style={{
                        color: p.color,
                        ...(p.kind === 'status' || p.kind === 'crit' || p.kind === 'synergy'
                          ? { borderColor: `${p.color}88` }
                          : {}),
                        ...(p.staggerDelayMs > 0 ? { animationDelay: `${p.staggerDelayMs}ms` } : {}),
                      }}
                      className={`inline-flex items-center gap-1 whitespace-nowrap font-mono font-extrabold animate-float-damage drop-shadow-[0_2px_3px_rgba(0,0,0,0.96)] ${
                        p.kind === 'status'
                          ? 'text-[10px] sm:text-xs px-1.5 py-0.5 rounded-[4px] bg-[#0B090A]/92 border shadow-md'
                          : p.kind === 'crit' || p.kind === 'synergy'
                            ? 'text-xs sm:text-sm px-1.5 py-0.5 rounded-[4px] bg-[#0B090A]/90 border shadow-lg'
                            : 'text-xs sm:text-sm'
                      }`}
                    >
                      {p.statusIds?.map((stId) => (
                        <UnifiedStatusSymbol key={stId} statusId={stId} className="w-3.5 h-3.5 shrink-0" />
                      ))}
                      <span>{p.text}</span>
                    </span>
                  </div>
                ))}
              {enemyPet && (() => {
                const ePetStyle = RARITY_CONFIG[enemyPet.rarity];
                const ePetTypeMeta = PET_TYPE_META[enemyPet.petType];
                const ePetElColor = ELEMENT_VISUALS[enemyPet.element].accentHex;
                const ePetAnimState: CombatUnitAnimState = enemyPetVolleyActive
                  ? { kind: 'physical-attack', color: ePetElColor }
                  : { kind: 'idle' };
                const ownerSlain = enemyHp <= 0;
                return (
                  <div
                    title={`${enemyPet.name} (${enemyPet.rarity} ${ePetTypeMeta.label}) — ${
                      enemyPetOwnedAlready
                        ? 'Already owned in your Pets collection'
                        : 'Tameable (0.5% chance) once its owner is defeated!'
                    }`}
                    className="pointer-events-none select-none relative z-[14] flex flex-col items-center -mb-2 sm:-mb-2.5 shrink-0"
                  >
                    <div
                      className={`pointer-events-none mb-0.5 px-1 py-0.5 rounded bg-[#080B13]/82 border ${ePetStyle.borderClass} text-[7px] sm:text-[8px] font-mono leading-none whitespace-nowrap shadow flex items-center gap-1`}
                    >
                      <span className={`font-bold ${ePetStyle.textClass}`}>{enemyPet.name}</span>
                      {!enemyPetOwnedAlready && (
                        <span className="text-amber-300 font-bold">0.5%</span>
                      )}
                    </div>
                    <div
                      ref={enemyPetSpriteBoxRef}
                      style={
                        {
                          ...(ePetAnimState.color ? { '--fx-color': ePetAnimState.color } : {}),
                          ...(ePetAnimState.kind === 'idle' ? { animationDuration: '2.55s' } : {}),
                        } as React.CSSProperties
                      }
                      className={`relative flex flex-col items-center max-sm:scale-[0.84] origin-bottom transition-all duration-300 ${getUnitAnimClass(
                        ePetAnimState,
                        'enemy'
                      )} ${enemyPetVolleyActive ? '-translate-x-5 translate-y-1 scale-105' : ''} ${
                        ownerSlain && petTameAttemptFx && !petTameAttemptFx.succeeded
                          ? 'opacity-45 translate-x-2'
                          : ''
                      }`}
                    >
                      <div className="relative z-10">
                        <PixelSprite
                          sprite={enemyPet.sprite}
                          size={56}
                          showAura={
                            (ownerSlain && petTameAttemptFx?.succeeded) ||
                            enemyPet.rarity === 'Legendary' ||
                            enemyPet.rarity === 'Mythic'
                          }
                          className="-scale-x-100"
                        />
                      </div>
                      <div
                        aria-hidden="true"
                        style={{
                          background:
                            'radial-gradient(ellipse at center, rgba(4,6,11,0.72) 0%, rgba(4,6,11,0.28) 65%, transparent 100%)',
                        }}
                        className="relative z-0 w-10 h-2 rounded-full -mt-2"
                      />
                    </div>
                    {petTameAttemptFx && !combatEnded && (
                      <div
                        key={petTameAttemptFx.key}
                        className={`pointer-events-none absolute -top-7 right-0 max-w-[200px] sm:max-w-[240px] z-40 flex items-center gap-1.5 rounded-lg border px-2.5 py-1 shadow-xl backdrop-blur-sm ${
                          petTameAttemptFx.succeeded && petTameAttemptFx.tamedPet
                            ? `${RARITY_CONFIG[petTameAttemptFx.tamedPet.rarity].borderClass} bg-[#09111B]/95 animate-pet-tame-success`
                            : 'border-teal-400/55 bg-[#090E17]/90 animate-pet-tame-float'
                        }`}
                      >
                        {petTameAttemptFx.succeeded && petTameAttemptFx.tamedPet ? (
                          <>
                            <PixelSprite sprite={petTameAttemptFx.tamedPet.sprite} size={26} showAura />
                            <div className="leading-tight min-w-0">
                              <p className="text-[9px] font-mono font-extrabold uppercase tracking-wider text-emerald-300 flex items-center gap-1">
                                <PixelBuffAuraIcon className="w-3.5 h-3.5 shrink-0" />
                                <span>0.5% Pet Tamed!</span>
                              </p>
                              <p
                                className={`text-[11px] font-bold break-words ${RARITY_CONFIG[petTameAttemptFx.tamedPet.rarity].textClass}`}
                              >
                                {petTameAttemptFx.tamedPet.name}
                              </p>
                            </div>
                          </>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1 leading-tight">
                            <PixelBuffAuraIcon className="w-3.5 h-3.5 shrink-0" />
                            <span className="text-[10px] font-mono font-bold text-teal-200">
                              0.5% Tame Roll
                            </span>
                            <span className="text-[9px] font-mono text-[#94A3B8]">· Fled</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              <div
                onClick={() => openUnitDetailModal('enemy')}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    openUnitDetailModal('enemy');
                  }
                }}
                title="Click to view enemy stats and full buff/debuff details"
                className="relative flex flex-col items-center cursor-pointer"
              >
                {ascensionId === 'rogue_nightblade' &&
                  shadowDecoys > 0 &&
                  enemyHp > 0 &&
                  (() => {
                    const heroEchoSprite = SpriteManager.resolveActiveSprite(hero) as SpriteKey;
                    const echoMirrorLunging =
                      heroAnim.kind === 'physical-attack' || heroAnim.kind === 'magic-cast';
                    const hasEnemyAdds = activeEnemySummons.length > 0;
                    const echoSlots = [
                      {
                        posClass: hasEnemyAdds
                          ? 'bottom-[4px] -left-[24px] sm:-left-[36px]'
                          : 'bottom-[2px] -left-[44px] sm:-left-[64px]',
                        zClass: 'z-[16]',
                        facingLeft: false,
                        lungeClass: 'translate-x-2.5 scale-105',
                        delaySec: '0s',
                      },
                      {
                        posClass: 'bottom-[8px] sm:bottom-[12px] -right-[14px] sm:-right-[40px]',
                        zClass: 'z-[6]',
                        facingLeft: true,
                        lungeClass: '-translate-x-2.5 scale-105',
                        delaySec: '-0.75s',
                      },
                      {
                        posClass: hasEnemyAdds
                          ? 'bottom-[48px] sm:bottom-[64px] -left-[16px] sm:-left-[30px]'
                          : 'bottom-[44px] sm:bottom-[58px] -left-[32px] sm:-left-[52px]',
                        zClass: 'z-[12]',
                        facingLeft: false,
                        lungeClass: 'translate-x-2 translate-y-1 scale-105',
                        delaySec: '-1.4s',
                      },
                    ];
                    return echoSlots.slice(0, shadowDecoys).map((slot, echoIdx) => (
                      <div
                        key={`nightblade-echo-${echoIdx}`}
                        aria-hidden="true"
                        className={`pointer-events-none select-none absolute ${slot.posClass} ${slot.zClass} flex flex-col items-center max-sm:scale-[0.72] origin-bottom transition-transform duration-200 ${
                          echoMirrorLunging ? slot.lungeClass : ''
                        }`}
                      >
                        <div
                          style={
                            perfSettings.reduceAnimations
                              ? { opacity: 0.72 }
                              : ({ animationDelay: slot.delaySec } as React.CSSProperties)
                          }
                          className={`relative flex flex-col items-center ${
                            perfSettings.reduceAnimations ? '' : 'animate-nightblade-echo-ghost'
                          }`}
                        >
                          <div
                            aria-hidden="true"
                            style={{
                              background:
                                'radial-gradient(circle, rgba(139,92,246,0.34) 0%, rgba(132,204,22,0.12) 48%, transparent 74%)',
                            }}
                            className="pointer-events-none absolute -inset-2 rounded-full"
                          />
                          <div
                            style={{
                              filter:
                                'drop-shadow(0 0 8px rgba(139,92,246,0.88)) drop-shadow(0 0 4px rgba(163,230,53,0.45)) saturate(0.8) brightness(1.12)',
                            }}
                            className={`relative z-10 opacity-[0.74] ${slot.facingLeft ? '-scale-x-100' : ''}`}
                          >
                            <PixelSprite
                              sprite={heroEchoSprite}
                              size={64}
                              crownAccessory={hero.equippedCrownAccessory}
                              showAura={false}
                              showSparkles={false}
                              ascensionId={ascensionId}
                              druidForm={combatDruidForm}
                              hpRatio={heroHp / Math.max(1, hero.maxHp)}
                              spiritBladesCount={spiritBlades}
                              reaveChargePct={reaveCharge}
                              animateAscension={false}
                            />
                          </div>
                          <div className="relative z-0 flex items-center justify-center -mt-2">
                            <div
                              aria-hidden="true"
                              className="pointer-events-none absolute w-13 h-2.5 rounded-full border border-violet-400/55 bg-violet-500/12"
                            />
                            <div
                              aria-hidden="true"
                              style={{
                                background:
                                  'radial-gradient(ellipse at center, rgba(15,10,32,0.84) 0%, rgba(76,29,149,0.34) 65%, transparent 100%)',
                              }}
                              className="w-12 h-2.5 rounded-full"
                            />
                          </div>
                        </div>
                      </div>
                    ));
                  })()}
                <div
                  ref={enemySpriteBoxRef}
                  style={
                    {
                      ...(enemyAnim.color ? { '--fx-color': enemyAnim.color } : {}),
                      ...(enemyAnim.kind === 'idle'
                        ? { animationDelay: '-1.35s', animationDuration: '3.25s' }
                        : {}),
                    } as React.CSSProperties
                  }
                  className={`relative z-10 flex flex-col items-center max-sm:scale-[0.82] origin-bottom ${getUnitAnimClass(enemyAnim, 'enemy')}`}
                >
                  {enemyHp > 0 &&
                    renderUnitStatusVfx(
                      enemyStatusList,
                      false,
                      perfSettings.vfxQuality !== 'minimal' && !perfSettings.reduceAnimations
                    )}
                  {castFx
                    .filter((fx) => fx.actor === 'enemy')
                    .slice(-1)
                    .map((fx) => (
                      <div
                        key={`enemy-cast-halo-${fx.id}`}
                        aria-hidden="true"
                        style={{
                          background: `radial-gradient(circle, ${fx.color}55 0%, ${fx.color}1C 50%, transparent 74%)`,
                        }}
                        className="vfx-cast-aura-bloom pointer-events-none absolute -inset-8 rounded-full z-[8]"
                      />
                    ))}
                  {enemyStatusList.length > 0 && enemyHp > 0 && (
                    <div
                      aria-hidden="true"
                      style={{
                        background: `radial-gradient(circle, ${STATUS_EFFECT_CATALOG[enemyStatusList[0].id].colorHex}2C 0%, transparent 72%)`,
                      }}
                      className="pointer-events-none absolute -inset-3 rounded-full animate-unit-status-aura"
                    />
                  )}
                  <div
                    className={`relative z-10 ${
                      enemyHp <= 0 && !combatEnded
                        ? 'opacity-35 scale-90 translate-y-2 rotate-6 grayscale transition-all duration-500'
                        : isCaerBannogBloodlust
                          ? 'animate-bloodlust-sprite-aura transition-all duration-300'
                          : 'transition-all duration-200'
                    }`}
                  >
                    {(entity.enemyId === 'stygian_rift_add' || entity.isRiftAdd) && enemyHp > 0 && (
                      <RiftPurpleAuraVfx size={enemySpriteSize + 44} />
                    )}
                    {trainingConfig && trainingProfile ? (
                      <TrainingCombatTargetSprite
                        encounterType={trainingConfig.encounterType}
                        size={Math.max(138, enemySpriteSize)}
                        accentHex={trainingProfile.accentHex}
                      />
                    ) : immortalDef && immortalDef.id !== 'raid_beelzebub' ? (
                      <div className="relative flex items-center justify-center">
                        {enemyHp > 0 && (
                          <div
                            aria-hidden="true"
                            style={{
                              background: `radial-gradient(circle, ${immortalDef.accentHex}44 0%, ${immortalDef.accentHex}14 54%, transparent 74%)`,
                            }}
                            className="pointer-events-none absolute -inset-5 rounded-full blur-md animate-pulse"
                          />
                        )}
                        <ImmortalSpriteSvg
                          immortalId={immortalDef.id}
                          size={Math.max(128, enemySpriteSize)}
                          className="relative z-10 -scale-x-100"
                        />
                      </div>
                    ) : (
                      <PixelSprite
                        sprite={entity.sprite}
                        size={enemySpriteSize}
                        showAura={Boolean(entity.isBoss || entity.isRaid || immortalDef)}
                        className="-scale-x-100"
                      />
                    )}
                  </div>
                  <div
                    className={`relative z-0 flex items-center justify-center ${
                      enemySpriteSize >= 120 ? '-mt-3.5' : '-mt-3'
                    }`}
                  >
                    {turnActor === 'enemy' && !combatEnded && (
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute h-7 rounded-full border-2 animate-arena-turn-ring ${
                          isCaerBannogBloodlust || isRaidEncounter
                            ? 'w-42 border-rose-500/85 shadow-[0_0_24px_rgba(244,63,94,0.6)]'
                            : 'w-34 border-red-400/80 shadow-[0_0_18px_rgba(248,113,113,0.5)]'
                        }`}
                      />
                    )}
                    <div
                      aria-hidden="true"
                      style={{
                        background: isCaerBannogBloodlust
                          ? 'radial-gradient(ellipse at center, rgba(244,63,94,0.16) 0%, transparent 72%)'
                          : isRaidEncounter
                            ? 'radial-gradient(ellipse at center, rgba(251,191,36,0.14) 0%, transparent 72%)'
                            : 'radial-gradient(ellipse at center, rgba(255,255,255,0.06) 0%, transparent 72%)',
                      }}
                      className={`pointer-events-none absolute h-6.5 rounded-full ${
                        isCaerBannogBloodlust || isRaidEncounter ? 'w-40' : 'w-32'
                      }`}
                    />
                    <div
                      aria-hidden="true"
                      style={{
                        background: isCaerBannogBloodlust
                          ? 'radial-gradient(ellipse at center, rgba(127,29,29,0.9) 0%, rgba(69,10,10,0.48) 65%, transparent 100%)'
                          : isRaidEncounter
                            ? 'radial-gradient(ellipse at center, rgba(120,53,15,0.86) 0%, rgba(4,6,11,0.48) 68%, transparent 100%)'
                            : 'radial-gradient(ellipse at center, rgba(4,6,11,0.92) 0%, rgba(4,6,11,0.5) 60%, transparent 100%)',
                      }}
                      className={`h-5 rounded-full transition-colors duration-700 ${
                        isCaerBannogBloodlust || isRaidEncounter ? 'w-36' : 'w-28'
                      }`}
                    />
                  </div>
                  {(perfSettings.vfxQuality === 'minimal' || perfSettings.reduceAnimations) &&
                    castFx
                      .filter((fx) => fx.actor === 'enemy')
                      .map((fx) => (
                        <div
                          key={fx.id}
                          className="pointer-events-none absolute inset-0 flex items-center justify-center z-15"
                        >
                          {renderCombatCastFx(fx, perfSettings.vfxQuality)}
                        </div>
                      ))}
                  {(perfSettings.vfxQuality === 'minimal' || perfSettings.reduceAnimations) &&
                    combatFx
                      .filter((fx) => fx.target === 'enemy')
                      .map((fx) => (
                        <div
                          key={fx.id}
                          className="pointer-events-none absolute inset-0 flex items-center justify-center z-20"
                        >
                          {renderCombatImpactFx(fx, perfSettings.vfxQuality)}
                        </div>
                      ))}
                  {!enemyPet && petTameAttemptFx && !combatEnded && (
                    <div
                      key={petTameAttemptFx.key}
                      className={`pointer-events-none absolute -top-6 right-0 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 max-w-[200px] sm:max-w-[240px] z-40 flex items-center gap-1.5 rounded-lg border px-2.5 py-1 shadow-xl backdrop-blur-sm ${
                        petTameAttemptFx.succeeded && petTameAttemptFx.tamedPet
                          ? `${RARITY_CONFIG[petTameAttemptFx.tamedPet.rarity].borderClass} bg-[#09111B]/95 animate-pet-tame-success`
                          : 'border-teal-400/55 bg-[#090E17]/90 animate-pet-tame-float'
                      }`}
                    >
                      {petTameAttemptFx.succeeded && petTameAttemptFx.tamedPet ? (
                        <>
                          <PixelSprite sprite={petTameAttemptFx.tamedPet.sprite} size={26} showAura />
                          <div className="leading-tight min-w-0">
                            <p className="text-[9px] font-mono font-extrabold uppercase tracking-wider text-emerald-300 flex items-center gap-1">
                              <PixelBuffAuraIcon className="w-3.5 h-3.5 shrink-0" />
                              <span>0.5% Pet Tamed!</span>
                            </p>
                            <p
                              className={`text-[11px] font-bold break-words ${RARITY_CONFIG[petTameAttemptFx.tamedPet.rarity].textClass}`}
                            >
                              {petTameAttemptFx.tamedPet.name}
                            </p>
                          </div>
                        </>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1 leading-tight">
                          <PixelBuffAuraIcon className="w-3.5 h-3.5 shrink-0" />
                          <span className="text-[10px] font-mono font-bold text-teal-200">
                            0.5% Tame Roll
                          </span>
                          <span className="text-[9px] font-mono text-[#94A3B8]">· Fled</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
              {enemyHp > 0 && enemyStatusList.length > 0 && (() => {
                const visibleEnemyStatuses = enemyStatusList.slice(0, 4);
                const hiddenEnemyStatusCount = Math.max(0, enemyStatusList.length - visibleEnemyStatuses.length);
                return (
                  <button
                    type="button"
                    onClick={() => openUnitDetailModal('enemy')}
                    aria-label="Enemy active status effects"
                    title="Click to view all enemy status effects"
                    className="absolute top-full left-1/2 -translate-x-1/2 mt-1 flex flex-wrap items-center justify-center gap-1 w-max max-w-[160px] sm:max-w-[220px] z-20 cursor-pointer"
                  >
                    {visibleEnemyStatuses.map((st) => {
                      const meta = STATUS_EFFECT_CATALOG[st.id];
                      return (
                        <span
                          key={st.id}
                          title={`${meta.label} (${st.turnsLeft >= 90 ? 'Permanent' : `${st.turnsLeft}T`}): ${meta.shortRule}`}
                          style={{
                            borderColor: `${meta.colorHex}99`,
                            color: meta.colorHex,
                          }}
                          className="rpg-chip-stone inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-mono font-extrabold leading-none shadow-md"
                        >
                          <UnifiedStatusSymbol
                            statusId={st.id}
                            colorHex={meta.colorHex}
                            className="w-3 h-3 shrink-0"
                          />
                          <span className="text-[#E2E8F0]">
                            {st.turnsLeft >= 90 ? '∞' : `${st.turnsLeft}T`}
                          </span>
                        </span>
                      );
                    })}
                    {hiddenEnemyStatusCount > 0 && (
                      <span className="rpg-chip-stone px-1.5 py-0.5 text-[9px] font-mono font-bold tabular-nums text-[#E2E8F0]">
                        +{hiddenEnemyStatusCount}
                      </span>
                    )}
                  </button>
                );
              })()}
            </div>
          </div>
        </div>

        {/* Hero Active Buffs/Debuffs & Status Effects (Capped Single Compact Strip; Click Opens Full Details) */}
        {(heroBuffDebuffView.buffs.length > 0 ||
          heroBuffDebuffView.debuffs.length > 0 ||
          (heroHp > 0 && heroStatusList.length > 0)) && (() => {
          type InlineHeroEffect =
            | { kind: 'debuff'; item: (typeof heroBuffDebuffView.debuffs)[number] }
            | { kind: 'status'; item: (typeof heroStatusList)[number] }
            | { kind: 'buff'; item: (typeof heroBuffDebuffView.buffs)[number] };
          const prioritizedHeroEffects: InlineHeroEffect[] = [
            ...heroBuffDebuffView.debuffs.map((item) => ({ kind: 'debuff' as const, item })),
            ...(heroHp > 0 ? heroStatusList.map((item) => ({ kind: 'status' as const, item })) : []),
            ...heroBuffDebuffView.buffs.map((item) => ({ kind: 'buff' as const, item })),
          ];
          const maxInlineHeroEffects = 5;
          const visibleHeroEffects = prioritizedHeroEffects.slice(0, maxInlineHeroEffects);
          const hiddenHeroEffectCount = Math.max(0, prioritizedHeroEffects.length - visibleHeroEffects.length);

          return (
            <div className="w-full max-w-4xl mx-auto pl-1 sm:pl-4">
              <button
                type="button"
                onClick={() => openUnitDetailModal('hero')}
                aria-label="Hero active buffs, debuffs, and status effects"
                title="Click to inspect all active buffs, debuffs, and combat modifiers"
                className="flex flex-wrap items-center justify-start gap-1 max-w-[300px] sm:max-w-[440px] cursor-pointer text-left"
              >
                {visibleHeroEffects.map((eff) => {
                  if (eff.kind === 'debuff') {
                    const d = eff.item;
                    return (
                      <span
                        key={d.id}
                        title={d.tooltip}
                        className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded-[3px] border border-rose-400/80 bg-rose-950/90 text-rose-100 text-[7.5px] font-mono font-extrabold leading-none"
                      >
                        <UnifiedModifierSymbol direction="down" className="w-2.5 h-2.5 shrink-0 text-rose-300" />
                        <span>{d.symbolText}</span>
                      </span>
                    );
                  }
                  if (eff.kind === 'status') {
                    const st = eff.item;
                    const meta = STATUS_EFFECT_CATALOG[st.id];
                    return (
                      <span
                        key={st.id}
                        title={`${meta.label} (${st.turnsLeft >= 90 ? 'Permanent' : `${st.turnsLeft}T`}): ${meta.shortRule}`}
                        style={{
                          borderColor: `${meta.colorHex}99`,
                          color: meta.colorHex,
                        }}
                        className="rpg-chip-stone inline-flex items-center gap-0.5 px-1 py-0.5 text-[8px] font-mono font-extrabold leading-none shadow-md"
                      >
                        <UnifiedStatusSymbol
                          statusId={st.id}
                          colorHex={meta.colorHex}
                          className="w-2.5 h-2.5 shrink-0"
                        />
                        <span className="text-[#E2E8F0]">
                          {st.turnsLeft >= 90 ? '∞' : `${st.turnsLeft}T`}
                        </span>
                      </span>
                    );
                  }
                  const b = eff.item;
                  return (
                    <span
                      key={b.id}
                      title={b.tooltip}
                      className={`inline-flex items-center gap-0.5 px-1 py-0.5 rounded-[3px] border text-[7.5px] font-mono font-extrabold leading-none ${
                        b.isPermanent
                          ? 'bg-amber-950/90 border-amber-400/75 text-amber-100'
                          : 'bg-emerald-950/90 border-emerald-400/75 text-emerald-100'
                      }`}
                    >
                      {b.statusIcon ? (
                        <UnifiedStatusSymbol statusId={b.statusIcon} className="w-2.5 h-2.5 shrink-0" />
                      ) : (
                        <UnifiedModifierSymbol
                          direction="up"
                          className={`w-2.5 h-2.5 shrink-0 ${b.isPermanent ? 'text-amber-300' : 'text-emerald-300'}`}
                        />
                      )}
                      <span>{b.symbolText}</span>
                    </span>
                  );
                })}
                {hiddenHeroEffectCount > 0 && (
                  <span className="rpg-chip-stone px-1.5 py-0.5 text-[8px] font-mono font-bold tabular-nums text-[#F6E2B3] hover:border-[#D4A24C]">
                    +{hiddenHeroEffectCount} more
                  </span>
                )}
              </button>
            </div>
          );
        })()}
      </main>

      {/* Bastion Training Encounter Clean Practice Summary (Zero Rewards / Zero Leaderboard Writes) */}
      {isTrainingEncounter && (combatEnded === 'victory' || combatEnded === 'defeat') && (
        <div className="fixed inset-0 z-50 bg-[#070A10]/82 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl bg-[#0D131E] border-2 border-emerald-400/60 p-5 sm:p-6 space-y-4 shadow-2xl text-slate-100">
            <div className="space-y-1">
              <p className="text-[10px] font-mono uppercase tracking-wider text-emerald-300">
                The Pale Bastion · Training Parse Summary
              </p>
              <h3 className="text-xl font-display font-bold text-[#F6E2B3]">
                {combatEnded === 'victory'
                  ? `${enemyTemplate.name} Defeated`
                  : 'Training Session Ended'}
              </h3>
              <p className="text-xs text-slate-300">
                Practice encounter concluded cleanly — no XP, gold, loot, or Firestore leaderboard
                records were altered.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono tabular-nums">
              <div className="rounded-lg bg-[#121A28] border border-white/10 p-2.5 text-center">
                <p className="text-[10px] text-slate-400">TURNS</p>
                <p className="text-sm font-bold text-white">{turnNumber}</p>
              </div>
              <div className="rounded-lg bg-[#121A28] border border-white/10 p-2.5 text-center">
                <p className="text-[10px] text-slate-400">TOTAL DMG</p>
                <p className="text-sm font-bold text-amber-300">{damageDealt.toLocaleString()}</p>
              </div>
              <div className="rounded-lg bg-[#121A28] border border-white/10 p-2.5 text-center">
                <p className="text-[10px] text-slate-400">AVG / TURN</p>
                <p className="text-sm font-bold text-sky-300">
                  {Math.round(damageDealt / Math.max(1, turnNumber)).toLocaleString()}
                </p>
              </div>
              <div className="rounded-lg bg-[#121A28] border border-white/10 p-2.5 text-center">
                <p className="text-[10px] text-slate-400">PEAK HIT</p>
                <p className="text-sm font-bold text-rose-300">
                  {trainingPeakHit.toLocaleString()}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
              <button
                type="button"
                onClick={() => onTrainingEnd?.('summon_again')}
                className="min-h-[42px] px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer"
              >
                Summon Again
              </button>
              <button
                type="button"
                onClick={() => onTrainingEnd?.('reconfigure')}
                className="min-h-[42px] px-3 py-2 rounded-lg bg-[#1A2538] hover:bg-[#23314A] border border-amber-400/55 text-amber-200 font-bold text-xs cursor-pointer"
              >
                Reconfigure
              </button>
              <button
                type="button"
                onClick={() => onTrainingEnd?.('return')}
                className="min-h-[42px] px-3 py-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-slate-100 font-semibold text-xs cursor-pointer"
              >
                Return to Bastion
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Centered Victory / Defeat Resolution Overlay */}
      {!isTrainingEncounter && combatEnded === 'victory' && (
        <div className="fixed inset-0 z-50 bg-[#070A10]/75 backdrop-blur-sm flex items-start sm:items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-2xl my-auto">
            {isStandardRealmGodBattle && immortalDef ? (
              <RealmGodBestedModal
                hero={hero}
                immortalDef={immortalDef}
                realmId={immortalDef.realmKey as ThroneRealmId}
                droppedLoot={droppedLoot}
                finalXpReward={finalXpReward}
                finalGoldReward={finalGoldReward}
                damageDealt={damageDealt}
                defeatedStandardRealms={
                  hero.defeatedStandardRealms ?? outerRealmProgress?.defeatedStandardRealms ?? []
                }
                claimedRealmBlessings={
                  hero.claimedRealmBlessings ?? outerRealmProgress?.claimedRealmBlessings ?? []
                }
                onClaimShrineBlessing={(rId) => onClaimRealmShrineBlessing?.(rId)}
                onContinue={() => {
                  const dropLabels = droppedLoot
                    .map((d) => {
                      const tpl = resolveLootInstanceTemplate(d);
                      return tpl ? `[${getLootRarityDisplay(tpl).label}] ${tpl.name}` : null;
                    })
                    .filter((x): x is string => Boolean(x));
                  emitBattleArchive('victory', finalXpReward, finalGoldReward, dropLabels);
                  onVictory(
                    finalXpReward,
                    finalGoldReward,
                    heroHp,
                    enemyTemplate.isBoss,
                    enemyTemplate.id,
                    damageDealt,
                    synergiesTriggered,
                    droppedLoot,
                    heroResource,
                    droppedConsumables,
                    raidStateRef.current ?? undefined,
                    tamedPet?.id,
                    buildCarryoverSnapshot()
                  );
                }}
              />
            ) : (
              <CombatVictoryModal
                hero={hero}
                enemyTemplate={enemyTemplate}
                isRaid={isRaidEncounter}
                raidIntensity={isRaidEncounter ? activeRaidIntensity : undefined}
                isBossRuneSpawn={isBossRuneEncounter}
                dungeonInfo={
                  entity.isDungeonEncounter
                    ? {
                        dungeonName: entity.dungeonName ?? 'Ancient Sanctum',
                        themeKind: entity.dungeonTheme,
                        wave: entity.dungeonWave ?? 1,
                        totalWaves: entity.dungeonTotalWaves ?? 20,
                      }
                    : undefined
                }
                finalXpReward={finalXpReward}
                finalGoldReward={finalGoldReward}
                autoSalvagedGold={
                  partitionSalvageThresholdLoot(droppedLoot, hero.salvageBelowRarity).salvagedGold
                }
                autoSalvagedCount={
                  partitionSalvageThresholdLoot(droppedLoot, hero.salvageBelowRarity).salvagedItems.length
                }
                worldEventMarks={
                  entity.isWorldEvent
                    ? entity.worldEventCurrencyReward ?? 25
                    : isRaidEncounter
                    ? computeRaidWorldEventMarks(enemyTemplate.tier, activeRaidIntensity)
                    : undefined
                }
                isPreviouslySlain={isPreviouslySlain}
                droppedLoot={droppedLoot}
                droppedConsumables={droppedConsumables}
                damageDealt={damageDealt}
                synergiesTriggered={synergiesTriggered}
                tamedPet={tamedPet}
                onInspectEncyclopaedia={
                  onInspectEncyclopaedia
                    ? (focus) => onInspectEncyclopaedia(focus, 'Victory')
                    : undefined
                }
                onClaim={() => {
                  const dropLabels = droppedLoot
                    .map((d) => {
                      const tpl = resolveLootInstanceTemplate(d);
                      return tpl ? `[${getLootRarityDisplay(tpl).label}] ${tpl.name}` : null;
                    })
                    .filter((x): x is string => Boolean(x));
                  emitBattleArchive('victory', finalXpReward, finalGoldReward, dropLabels);
                  onVictory(
                    finalXpReward,
                    finalGoldReward,
                    heroHp,
                    enemyTemplate.isBoss,
                    enemyTemplate.id,
                    damageDealt,
                    synergiesTriggered,
                    droppedLoot,
                    heroResource,
                    droppedConsumables,
                    raidStateRef.current ?? undefined,
                    tamedPet?.id,
                    buildCarryoverSnapshot()
                  );
                }}
              />
            )}
          </div>
        </div>
      )}

      {unitDetailModal && !combatEnded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={unitDetailModal === 'hero' ? `${hero.name} Combat Details` : `${enemyTemplate.name} Combat Details`}
          onClick={() => setUnitDetailModal(null)}
          className="fixed inset-0 z-50 bg-[#070A10]/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rpg-frame-bronze rounded-[8px] p-4 sm:p-5 space-y-3.5 shadow-2xl max-h-[82dvh] overflow-y-auto animate-overlay-pop"
          >
            {unitDetailModal === 'hero' ? (
              <>
                <div className="flex items-start justify-between gap-2 pb-2 border-b border-white/10">
                  <div className="min-w-0">
                    <h3 className="text-base font-display font-bold text-[#F6E2B3] leading-tight break-words">
                      {hero.name}
                    </h3>
                    <p className="text-[11px] font-mono text-[#9AA4B2] mt-0.5">
                      {archetypeInfo.title} · Tier {hero.tier} · Lv {hero.level}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                    {onInspectEncyclopaedia && (
                      <button
                        type="button"
                        onClick={() =>
                          onInspectEncyclopaedia(
                            { tab: 'classes', classArchetype: hero.archetype },
                            'Combat'
                          )
                        }
                        title={`View ${archetypeInfo.title} in Encyclopaedia`}
                        aria-label={`View ${archetypeInfo.title} in Encyclopaedia`}
                        className="min-h-[34px] px-2 py-1 rounded-[5px] rpg-btn-stone text-[#F6E2B3] hover:text-white text-[11px] font-mono flex items-center gap-1 cursor-pointer"
                      >
                        <PixelEncyclopaediaIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>Class</span>
                      </button>
                    )}
                    {onInspectEncyclopaedia && equippedSpec && (
                      <button
                        type="button"
                        onClick={() =>
                          onInspectEncyclopaedia(
                            { tab: 'classes', specId: equippedSpec.id },
                            'Combat'
                          )
                        }
                        title={`View ${equippedSpec.name} in Encyclopaedia`}
                        aria-label={`View ${equippedSpec.name} in Encyclopaedia`}
                        className="min-h-[34px] px-2 py-1 rounded-[5px] rpg-btn-stone text-[#FDE68A] hover:text-white text-[11px] font-mono flex items-center gap-1 cursor-pointer"
                      >
                        <PixelEncyclopaediaIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>Spec</span>
                      </button>
                    )}
                    {onInspectEncyclopaedia && equippedPet && (
                      <button
                        type="button"
                        onClick={() =>
                          onInspectEncyclopaedia(
                            { tab: 'pets', petId: equippedPet.id },
                            'Combat'
                          )
                        }
                        title={`View ${equippedPetName} in Encyclopaedia`}
                        aria-label={`View ${equippedPetName} in Encyclopaedia`}
                        className="min-h-[34px] px-2 py-1 rounded-[5px] rpg-btn-stone text-emerald-200 hover:text-white text-[11px] font-mono flex items-center gap-1 cursor-pointer"
                      >
                        <PixelEncyclopaediaIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>Pet</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setUnitDetailModal(null)}
                      aria-label="Close Hero Details"
                      className="min-h-[34px] min-w-[34px] px-2.5 py-1 rounded-[5px] rpg-btn-stone text-[#CBD5E1] hover:text-white text-xs font-mono flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Close</span>
                    </button>
                  </div>
                </div>

                {/* Weapon Mastery, Dual-Wield & Style Tags */}
                {(monkIsUnarmed ||
                  monkHasQuarterstaff ||
                  dualWieldInfo.isOffHandLockedByTwoHander ||
                  dualWieldInfo.isDualWielding ||
                  dualWieldInfo.isBowPairedWithQuiver ||
                  dualWieldInfo.isBowWithoutQuiver ||
                  dualWieldInfo.isQuiverWithoutBow) && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {monkIsUnarmed && (
                      <span className="px-2 py-1 rounded bg-emerald-500/20 border border-emerald-400/50 text-[10px] font-mono font-extrabold text-emerald-200">
                        UNARMED 3.6× STRIKE
                      </span>
                    )}
                    {!monkIsUnarmed && monkHasQuarterstaff && (
                      <span className="px-2 py-1 rounded bg-amber-500/20 border border-amber-400/50 text-[10px] font-mono font-extrabold text-amber-200">
                        QUARTERSTAFF +115%
                      </span>
                    )}
                    {dualWieldInfo.isOffHandLockedByTwoHander && (
                      <span className="px-2 py-1 rounded bg-amber-500/20 border border-amber-400/50 text-[10px] font-mono font-extrabold text-amber-200">
                        2H WEAPON · SKILLS HIT ×2 (33% FOLLOW-UP)
                      </span>
                    )}
                    {!dualWieldInfo.isOffHandLockedByTwoHander && dualWieldInfo.isDualWielding && (
                      <span className="px-2 py-1 rounded bg-sky-500/20 border border-sky-400/50 text-[10px] font-mono font-extrabold text-sky-200">
                        DUAL WIELDING ({dualWieldInfo.hasSequencerMastery ? '77% SEQUENCER' : '55%'})
                      </span>
                    )}
                    {dualWieldInfo.isBowPairedWithQuiver && (
                      <span className="px-2 py-1 rounded bg-lime-500/20 border border-lime-400/50 text-[10px] font-mono font-extrabold text-lime-200">
                        BOW + QUIVER ({dualWieldInfo.bowQuiverFollowUpChancePct}% VOLLEY{hero.archetype === 'rogue' ? ` · +${dualWieldInfo.bowQuiverChargeBonus} MAX CHARGES` : ''})
                      </span>
                    )}
                    {dualWieldInfo.isBowWithoutQuiver && (
                      <span className="px-2 py-1 rounded bg-amber-500/15 border border-amber-400/45 text-[10px] font-mono font-extrabold text-amber-200">
                        1H BOW · PAIR QUIVER FOR VOLLEY
                      </span>
                    )}
                    {dualWieldInfo.isQuiverWithoutBow && (
                      <span className="px-2 py-1 rounded bg-slate-500/20 border border-slate-400/45 text-[10px] font-mono font-extrabold text-slate-200">
                        UNPAIRED QUIVER (35% BELT POUCH)
                      </span>
                    )}
                  </div>
                )}

                {/* Sword-Dancer Soul-Forged Edge & Shehai Status */}
                {hero.archetype === 'sword_dancer' && (
                  <div className="rounded-lg border border-sky-400/40 bg-[#101624] p-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-mono font-bold uppercase text-[#38BDF8]">
                        SOUL-FORGED EDGE · SPIRIT BLADES {spiritBlades}/{maxSpiritBlades}
                      </p>
                      <p className="text-[11px] text-[#CBD5E1] mt-0.5">
                        {sdIsUnarmed
                          ? 'Unarmed: Pure Shehai Astral Blade active (scales directly off INT + DEX).'
                          : sdHasSword
                            ? 'Sword Equipped: +25% Sword damage & +8% mitigation per Spirit Blade.'
                            : 'Equip a Sword (+25% DMG) or fight Unarmed to manifest Pure Shehai.'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {Array.from({ length: maxSpiritBlades }, (_, i) => i + 1).map((pip) => (
                        <span
                          key={pip}
                          className={`h-2.5 w-4 rounded-[2px] border ${
                            pip <= spiritBlades
                              ? 'bg-[#38BDF8] border-[#E0F2FE] shadow-[0_0_8px_rgba(56,189,248,0.75)]'
                              : 'bg-[#0E131D] border-sky-400/25'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Monk Stance & Flow / Shadow Combo */}
                {hero.archetype === 'monk' && (
                  <div className="rounded-lg border border-amber-400/35 bg-[#101624] p-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p
                        className="text-xs font-mono font-bold uppercase"
                        style={{ color: MONK_STANCES[monkStance].accentHex }}
                      >
                        {MONK_STANCES[monkStance].name} · FLOW {monkFlow}/3
                      </p>
                      <p className="text-[11px] text-[#CBD5E1] mt-0.5">
                        {unbrokenFlowPrimed
                          ? 'Unbroken Flow Primed: Next attack deals +50% damage and refunds 20 Mana.'
                          : MONK_STANCES[monkStance].summary}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {[1, 2, 3].map((pip) => (
                        <span
                          key={pip}
                          className={`h-2.5 w-4 rounded-[2px] border ${
                            pip <= monkFlow
                              ? unbrokenFlowPrimed
                                ? 'bg-[#FDE047] border-[#FEF9C3]'
                                : 'bg-[#F59E0B] border-[#FDE68A]'
                              : 'bg-[#0E131D] border-amber-400/25'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {isCrimsonLord && (
                  <div className="rounded-lg border border-red-500/45 bg-[#1B090D] p-2.5 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-mono font-bold uppercase text-rose-300">
                        CRIMSON BLOOD-WARD · {heroWard.toLocaleString()} / {maxHeroWard.toLocaleString()}
                        {heroWard > maxHeroWard ? ` (+${(heroWard - maxHeroWard).toLocaleString()} OVER-EXTENDED)` : ''}
                      </span>
                      <span className="text-[11px] font-mono font-extrabold text-amber-300">
                        CHARGE {crimsonWardCharge}% · {crimsonBleedTickTurns}T BLEED
                      </span>
                    </div>
                    <p className="text-[11px] text-[#CBD5E1] leading-snug">
                      45,000 base Ward scaled with Max HP & Ward stats. Mitigates {crimsonLordWardMitigationPct}% of incoming attacks into Bleed damage and absorbs player/ally, enemy, and converted Bleeds to restore or over-extend Ward.
                    </p>
                    <p className="text-[11px] text-rose-200/90 leading-snug">
                      At 100% Charge: detonates for {(100000 * Math.max(1, crimsonBleedTickTurns)).toLocaleString()} (100k × {Math.max(1, crimsonBleedTickTurns)}T Bleed turns before cast/round start), resets Ward & Charge to 0, and applies 1T Self-Stun + 2T Enemy Stun (both ignore stun immunity). Low HP scales Spell Power & Crit DMG up to +100%; Health Potions sealed.
                    </p>
                  </div>
                )}

                {hasShadowComboSetup && (
                  <div className="rounded-lg border border-purple-400/35 bg-[#101624] p-2.5 flex items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold uppercase text-[#C4B5FD]">
                      SHADOW COMBO {shadowComboStacks}/5
                    </span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((pip) => (
                        <span
                          key={pip}
                          className={`h-2 w-4 rounded-sm border ${
                            pip <= shadowComboStacks
                              ? 'bg-[#A78BFA] border-[#DDD6FE]'
                              : 'bg-[#0E131D] border-purple-400/25'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Effective Combat Stats Grid */}
                <div className="space-y-1.5">
                  <h4 className="text-[10px] font-mono font-extrabold uppercase tracking-wider text-[#9AA4B2]">
                    Effective Combat Stats
                  </h4>
                  <div className="grid grid-cols-5 gap-1.5">
                    {(['atk', 'mag', 'def', 'spd', 'crit'] as CombatStatKey[]).map((key) => {
                      const delta = effectiveHeroStats.deltasPct[key];
                      const val = effectiveHeroStats[key];
                      return (
                        <div
                          key={key}
                          className="rounded-[5px] rpg-panel-recessed px-2 py-1.5 text-center"
                        >
                          <div className="text-[9px] font-mono text-[#94A3B8] uppercase">{key}</div>
                          <div className="text-xs font-mono font-bold text-[#F3F4F6] tabular-nums">
                            {key === 'crit' ? `${val}%` : val}
                          </div>
                          {delta !== 0 && (
                            <div
                              className={`text-[9px] font-mono font-bold tabular-nums ${
                                delta > 0 ? 'text-emerald-300' : 'text-rose-300'
                              }`}
                            >
                              {delta > 0 ? `+${delta}%` : `${delta}%`}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Full Active Buffs & Debuffs Breakdown */}
                <div className="space-y-2">
                  <h4 className="text-[10px] font-mono font-extrabold uppercase tracking-wider text-[#9AA4B2]">
                    Active Buffs & Debuffs
                  </h4>
                  {heroBuffDebuffView.buffs.length === 0 && heroBuffDebuffView.debuffs.length === 0 ? (
                    <p className="text-xs text-[#64748B] font-mono">No active stat buffs or debuffs.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {heroBuffDebuffView.buffs.map((b) => (
                        <div
                          key={b.id}
                          className={`rounded-md border px-2.5 py-1.5 text-xs ${
                            b.isPermanent
                              ? 'bg-amber-950/60 border-amber-400/55 text-amber-100'
                              : 'bg-emerald-950/60 border-emerald-400/55 text-emerald-100'
                          }`}
                        >
                          <div className="font-mono font-bold flex items-center gap-1.5">
                            {b.statusIcon ? (
                              <UnifiedStatusSymbol statusId={b.statusIcon} className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <UnifiedModifierSymbol
                                direction="up"
                                className={`w-3.5 h-3.5 shrink-0 ${b.isPermanent ? 'text-amber-300' : 'text-emerald-300'}`}
                              />
                            )}
                            <span>{b.badgeText}</span>
                          </div>
                          <p className="text-[11px] text-[#CBD5E1] mt-0.5 leading-snug">{b.tooltip}</p>
                        </div>
                      ))}
                      {heroBuffDebuffView.debuffs.map((d) => (
                        <div
                          key={d.id}
                          className="rounded-md border border-rose-400/60 bg-rose-950/65 text-rose-100 px-2.5 py-1.5 text-xs"
                        >
                          <div className="font-mono font-bold flex items-center gap-1.5">
                            <UnifiedModifierSymbol direction="down" className="w-3.5 h-3.5 shrink-0 text-rose-300" />
                            <span>{d.badgeText}</span>
                          </div>
                          <p className="text-[11px] text-rose-200/90 mt-0.5 leading-snug">{d.tooltip}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Equipped Gear Encyclopaedia Shortcuts */}
                {onInspectEncyclopaedia &&
                  (() => {
                    const equippedEntries = Object.values(getEquippedSlotItems(hero)).filter(
                      (entry): entry is NonNullable<typeof entry> => Boolean(entry)
                    );
                    if (equippedEntries.length === 0) return null;
                    return (
                      <div className="space-y-1.5 pt-1 border-t border-white/10">
                        <h4 className="text-[10px] font-mono font-extrabold uppercase tracking-wider text-[#9AA4B2]">
                          Equipped Gear
                        </h4>
                        <div className="flex flex-wrap gap-1.5">
                          {equippedEntries.map(({ instance, template }) => (
                            <button
                              key={instance.instanceId}
                              type="button"
                              onClick={() =>
                                onInspectEncyclopaedia(
                                  { tab: 'weapons', templateId: template.templateId },
                                  'Combat'
                                )
                              }
                              title={`Inspect ${template.name} in Encyclopaedia`}
                              className="inline-flex items-center gap-1.5 px-2 py-1 rounded-[5px] rpg-btn-stone text-[11px] font-mono text-[#F6E2B3] hover:text-white cursor-pointer"
                            >
                              <PixelEncyclopaediaIcon className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate max-w-[160px]">{template.name}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
              </>
            ) : (
              <>
                <div className="flex items-start justify-between gap-2 pb-2 border-b border-white/10">
                  <div className="min-w-0">
                    <h3 className="text-base font-display font-bold text-[#FCA5A5] leading-tight break-words">
                      {enemyTemplate.name}
                    </h3>
                    <p className="text-[11px] font-mono text-[#9AA4B2] mt-0.5">
                      Tier {enemyTemplate.tier} · Lv {enemyTemplate.level}
                      {activeRaidPhase ? ` · ${activeRaidPhase.title}` : activeBossPhase ? ` · ${activeBossPhase.title}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {onInspectEncyclopaedia && ENEMY_BESTIARY[enemyTemplate.id] && (
                      <button
                        type="button"
                        onClick={() =>
                          onInspectEncyclopaedia(
                            { tab: 'bestiary', enemyId: enemyTemplate.id },
                            'Combat'
                          )
                        }
                        title={`View ${enemyTemplate.name} in Encyclopaedia`}
                        aria-label={`View ${enemyTemplate.name} in Encyclopaedia`}
                        className="min-h-[34px] px-2.5 py-1 rounded-md bg-[#151B28] hover:bg-[#1E2738] border border-[#D4A24C]/45 text-[#F6E2B3] hover:text-white text-xs font-mono flex items-center gap-1 cursor-pointer"
                      >
                        <PixelEncyclopaediaIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>Bestiary</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setUnitDetailModal(null)}
                      aria-label="Close Enemy Details"
                      className="min-h-[34px] min-w-[34px] px-2.5 py-1 rounded-md bg-[#151B28] hover:bg-[#1E2738] border border-white/15 text-[#CBD5E1] hover:text-white text-xs font-mono flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Close</span>
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h4 className="text-[10px] font-mono font-extrabold uppercase tracking-wider text-[#9AA4B2]">
                    Effective Combat Stats
                  </h4>
                  <div className="grid grid-cols-5 gap-1.5">
                    {(['atk', 'mag', 'def', 'spd', 'crit'] as CombatStatKey[]).map((key) => {
                      const delta = effectiveEnemyStats.deltasPct[key];
                      const val = effectiveEnemyStats[key];
                      return (
                        <div
                          key={key}
                          className="rounded-md bg-[#111726] border border-white/10 px-2 py-1.5 text-center"
                        >
                          <div className="text-[9px] font-mono text-[#94A3B8] uppercase">{key}</div>
                          <div className="text-xs font-mono font-bold text-[#F3F4F6] tabular-nums">
                            {key === 'crit' ? `${val}%` : val}
                          </div>
                          {delta !== 0 && (
                            <div
                              className={`text-[9px] font-mono font-bold tabular-nums ${
                                delta > 0 ? 'text-amber-300' : 'text-rose-300'
                              }`}
                            >
                              {delta > 0 ? `+${delta}%` : `${delta}%`}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <h4 className="text-[10px] font-mono font-extrabold uppercase tracking-wider text-[#9AA4B2]">
                    Elemental & Status Affinities
                  </h4>
                  <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
                    <span
                      className={`px-2 py-1 rounded-md border border-emerald-400/40 bg-emerald-950/50 ${ELEMENT_VISUALS[enemyAffinities.weakness].textClass}`}
                    >
                      Weakness: {ELEMENT_VISUALS[enemyAffinities.weakness].label} (+25%)
                    </span>
                    {enemyAffinities.resistantElements.map((el) => (
                      <span
                        key={`res-${el}`}
                        className="px-2 py-1 rounded-md border border-amber-400/40 bg-amber-950/50 text-amber-200"
                      >
                        Resists: {ELEMENT_VISUALS[el].label} (-50%)
                      </span>
                    ))}
                    {enemyAffinities.immuneElements.map((el) => (
                      <span
                        key={`imm-el-${el}`}
                        className="px-2 py-1 rounded-md border border-red-500/45 bg-red-950/60 text-red-200"
                      >
                        Element Immune: {ELEMENT_VISUALS[el].label} (0%)
                      </span>
                    ))}
                    {enemyAffinities.statusImmunities.map((st) => (
                      <span
                        key={`imm-st-${st}`}
                        className="px-2 py-1 rounded-md border border-rose-400/45 bg-rose-950/60 text-rose-200"
                      >
                        Immune: {STATUS_EFFECT_CATALOG[st].label}
                      </span>
                    ))}
                    {isBossWithRaidMechanics && (
                      <span className="px-2 py-1 rounded-md border border-amber-400/50 bg-amber-950/65 text-amber-200">
                        {bossUnstoppableTurns > 0
                          ? `Stun DR: Unstoppable (${bossUnstoppableTurns}T left)`
                          : bossStunDRStacks > 0
                            ? 'Stun DR: 50% Resist -> Next Stun triggers Unstoppable (3T)'
                            : 'Stun DR: Ready (1st Stun interrupts Telegraphs; 2nd grants 3T Unstoppable)'}
                      </span>
                    )}
                  </div>
                </div>

                {isBossWithRaidMechanics && (
                  <div className="space-y-1.5">
                    <h4 className="text-[10px] font-mono font-extrabold uppercase tracking-wider text-amber-300">
                      Boss Rotation, Phase Gates &amp; Enrage Mechanics
                    </h4>
                    <div className="rounded-md bg-[#111726] border border-amber-400/30 p-2.5 space-y-1.5 text-[11px] font-mono text-[#CBD5E1]">
                      <div>
                        <span className="text-amber-200 font-bold">3-Skill Cycle:</span>{' '}
                        {immortalDef
                          ? `1) ${immortalDef.skills[0]?.name} -> 2) ${immortalDef.skills[1]?.name} (Telegraphs Heavy) -> 3) ${immortalDef.skills[0]?.name} (Overcharged Heavy · 2.35×)`
                          : raidDef && raidDef.skills.length >= 3
                            ? `1) ${raidDef.skills[0].name} -> 2) ${raidDef.skills[1].name} (Telegraphs Heavy) -> 3) ${raidDef.skills[2].name} (Heavy)`
                            : 'Deterministic 3-step rotation with 1-turn Heavy charge warning.'}
                      </div>
                      <div>
                        <span className="text-indigo-200 font-bold">Phase Shifts (70% / 35%):</span>{' '}
                        {immortalDef
                          ? `Triggers Phase Aegis Ward + Sentinel Add at 70% and 35% Seal Stability (Current: ${activeImmortalPhase?.remainingStabilityPct ?? 100}%).`
                          : 'Triggers Shield Gate + Raid Add Summon at 70% and 35% HP, with an Overdrive Heavy Charge at 35%.'}
                      </div>
                      <div>
                        <span className="text-rose-200 font-bold">Enrage (Every {RAID_ENRAGE_INTERVAL_TURNS} Turns):</span>{' '}
                        Stack ×{activeBossEnrageStacks} (+{Math.round((computeEnrageMultiplier(activeBossEnrageStacks) - 1) * 100)}% DMG, +{activeBossDebuffResistPct}% Debuff Resistance).
                      </div>
                      <div className="text-sky-200/95">
                        Counter-play: Guard, Ward Spell, or ≥15% Max HP Ward cuts Telegraphed Heavy hits by -50%; Stagger/Stun interrupts the charge outright.
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <h4 className="text-[10px] font-mono font-extrabold uppercase tracking-wider text-[#9AA4B2]">
                    Active Buffs & Debuffs
                  </h4>
                  {enemyBuffDebuffView.buffs.length === 0 && enemyBuffDebuffView.debuffs.length === 0 ? (
                    <p className="text-xs text-[#64748B] font-mono">No active stat buffs or debuffs.</p>
                  ) : (
                    <div className="space-y-1.5">
                      {enemyBuffDebuffView.buffs.map((b) => (
                        <div
                          key={b.id}
                          className={`rounded-md border px-2.5 py-1.5 text-xs ${
                            b.isPermanent
                              ? 'bg-amber-950/60 border-amber-400/55 text-amber-100'
                              : 'bg-emerald-950/60 border-emerald-400/55 text-emerald-100'
                          }`}
                        >
                          <div className="font-mono font-bold flex items-center gap-1.5">
                            {b.statusIcon ? (
                              <UnifiedStatusSymbol statusId={b.statusIcon} className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <UnifiedModifierSymbol
                                direction="up"
                                className={`w-3.5 h-3.5 shrink-0 ${b.isPermanent ? 'text-amber-300' : 'text-emerald-300'}`}
                              />
                            )}
                            <span>{b.badgeText}</span>
                          </div>
                          <p className="text-[11px] text-[#CBD5E1] mt-0.5 leading-snug">{b.tooltip}</p>
                        </div>
                      ))}
                      {enemyBuffDebuffView.debuffs.map((d) => (
                        <div
                          key={d.id}
                          className="rounded-md border border-rose-400/60 bg-rose-950/65 text-rose-100 px-2.5 py-1.5 text-xs"
                        >
                          <div className="font-mono font-bold flex items-center gap-1.5">
                            <UnifiedModifierSymbol direction="down" className="w-3.5 h-3.5 shrink-0 text-rose-300" />
                            <span>{d.badgeText}</span>
                          </div>
                          <p className="text-[11px] text-rose-200/90 mt-0.5 leading-snug">{d.tooltip}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {enemyPet && (
                  <div className="space-y-1.5 pt-2 border-t border-white/10">
                    <h4 className="text-[10px] font-mono font-extrabold uppercase tracking-wider text-[#9AA4B2]">
                      Companion Pet
                    </h4>
                    <div
                      className={`rounded-lg border ${RARITY_CONFIG[enemyPet.rarity].borderClass} bg-[#0D1322] p-2.5 flex items-center gap-3`}
                    >
                      <div className="w-11 h-11 rounded-md bg-[#080B13] border border-white/10 flex items-center justify-center shrink-0">
                        <PixelSprite sprite={enemyPet.sprite} size={36} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`text-xs font-bold ${RARITY_CONFIG[enemyPet.rarity].textClass}`}>
                            {enemyPet.name}
                          </span>
                          <span className="text-[10px] font-mono text-[#9AA4B2]">
                            · {enemyPet.rarity} {PET_TYPE_META[enemyPet.petType].label}
                          </span>
                        </div>
                        <p className="text-[11px] font-mono text-[#CBD5E1] mt-0.5">
                          {enemyPetOwnedAlready
                            ? 'Already owned in Player → Pets'
                            : 'Tameable (0.5% chance) once this owner is defeated'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {!isTrainingEncounter && combatEnded === 'defeat' && isInfiniteHpBoss && beelzebubReckoning ? (
        <CombatVictoryModal
          hero={hero}
          enemyTemplate={enemyTemplate}
          isRaid={true}
          raidIntensity={activeRaidIntensity}
          finalXpReward={beelzebubReckoning.xpGained}
          finalGoldReward={beelzebubReckoning.goldGained}
          autoSalvagedGold={
            partitionSalvageThresholdLoot(beelzebubReckoning.droppedLoot, hero.salvageBelowRarity)
              .salvagedGold
          }
          autoSalvagedCount={
            partitionSalvageThresholdLoot(beelzebubReckoning.droppedLoot, hero.salvageBelowRarity)
              .salvagedItems.length
          }
          isPreviouslySlain={false}
          droppedLoot={beelzebubReckoning.droppedLoot}
          droppedConsumables={beelzebubReckoning.droppedConsumables}
          damageDealt={beelzebubReckoning.damageDealt}
          synergiesTriggered={synergiesTriggered}
          beelzebubReckoning={{
            turnsSurvived: beelzebubReckoning.turnsSurvived,
            peakEnrage: beelzebubReckoning.peakEnrage,
            isNewRecord: beelzebubReckoning.isNewRecord,
            soulsGained: beelzebubReckoning.soulsGained,
            reapedSoulsGained: beelzebubReckoning.reapedSoulsGained,
            immortalId: beelzebubReckoning.immortalId,
            immortalName: beelzebubReckoning.immortalName,
            realmName: beelzebubReckoning.realmName,
            sealBroken: beelzebubReckoning.sealBroken,
            sealJustBroken: beelzebubReckoning.sealJustBroken,
            sealThreshold: beelzebubReckoning.sealThreshold,
            bestDamage: beelzebubReckoning.bestDamage,
          }}
          onInspectEncyclopaedia={
            onInspectEncyclopaedia
              ? (focus) => onInspectEncyclopaedia(focus, 'Infernal Reckoning')
              : undefined
          }
          onClaim={() => {
            const dropLabels = beelzebubReckoning.droppedLoot
              .map((d) => {
                const tpl = resolveLootInstanceTemplate(d);
                return tpl ? `[${getLootRarityDisplay(tpl).label}] ${tpl.name}` : null;
              })
              .filter((x): x is string => Boolean(x));
            emitBattleArchive(
              'defeat',
              beelzebubReckoning.xpGained,
              beelzebubReckoning.goldGained,
              dropLabels
            );
            onDefeat(undefined, beelzebubReckoning);
          }}
        />
      ) : !isTrainingEncounter && combatEnded === 'defeat' ? (
        <div className="fixed inset-0 z-50 bg-[#070A10]/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg rpg-frame-stone rounded-xl p-5 sm:p-6 space-y-4 shadow-2xl">
            <div className="space-y-2">
              <h3 className="text-xl font-display font-bold text-[#FCA5A5]">
                Expedition Defeated
              </h3>
              <p className="text-sm text-[#C8D0DC] tabular-nums">
                {isRaidEncounter && raidState && !isInfiniteHpBoss
                  ? `Raid Boss HP (${raidState.currentHp.toLocaleString()}/${raidState.maxHp.toLocaleString()}) has been saved — resume anytime from your Inventory Raid Chamber.`
                  : 'You return to the nearest Sanctuary Shrine with restored vitality.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                emitBattleArchive('defeat');
                onDefeat(isInfiniteHpBoss ? undefined : raidStateRef.current ?? undefined);
              }}
              className="w-full min-h-[44px] px-5 py-2.5 rounded-lg bg-[#DC2626] hover:bg-[#EF4444] text-white font-semibold text-sm transition-colors cursor-pointer"
            >
              Respawn at Shrine
            </button>
          </div>
        </div>
      ) : null}

      {/* Bottom Command Area: Translucent Cards Floating Over the Open Battleground Floor */}
      <footer className="relative z-30 w-full max-w-3xl mx-auto px-2.5 sm:px-5 pb-2.5 sm:pb-3 space-y-1.5">
        {!combatEnded && activeOverlay === null && (
          <>
            {/* Meditate Turn Progress Pips (Monk & Sword-Dancer) */}
            {meditateTurnsRemaining > 0 && (
              <div className="flex items-center justify-between gap-2 px-3 py-1 rounded-lg border border-teal-400/55 bg-[#08151C]/88 backdrop-blur-md shadow-lg">
                <div className="flex items-center gap-2 min-w-0">
                  <PixelMeditateLotusIcon className="w-4 h-4 shrink-0" />
                  <span className="text-[11px] font-mono font-extrabold uppercase tracking-wider text-teal-200">
                    Meditating: {4 - meditateTurnsRemaining}/3
                  </span>
                  <span className="hidden sm:inline text-[10px] font-mono text-emerald-300">
                    (+80% Ward / HP / Mana per turn)
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {[1, 2, 3].map((step) => {
                    const completedSteps = 4 - meditateTurnsRemaining;
                    const active = step <= completedSteps;
                    return (
                      <span
                        key={step}
                        className={`h-2 w-5 rounded-[2px] border transition-all ${
                          active
                            ? 'bg-gradient-to-r from-emerald-400 to-cyan-400 border-teal-200 shadow-[0_0_8px_rgba(45,212,191,0.7)]'
                            : 'bg-[#0A1019] border-teal-400/30'
                        }`}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* Sword-Dancer Compact Soul-Forged Edge Bar (Spirit Blades 0-max & Weapon Synergy) */}
            {hero.archetype === 'sword_dancer' && (
              <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg border border-sky-400/45 bg-[#0A111D]/82 backdrop-blur-md shadow-lg">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-[10px] sm:text-[11px] font-mono font-extrabold uppercase tracking-wider text-sky-300 tabular-nums">
                    Spirit Blades {spiritBlades}/{maxSpiritBlades}
                  </span>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: maxSpiritBlades }, (_, i) => i + 1).map((pip) => (
                      <span
                        key={pip}
                        className={`h-2.5 w-4 rounded-[2px] border transition-all ${
                          pip <= spiritBlades
                            ? 'bg-gradient-to-r from-[#0EA5E9] to-[#7DD3FC] border-[#E0F2FE] shadow-[0_0_8px_rgba(56,189,248,0.85)]'
                            : 'bg-[#0B1019] border-sky-400/25'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <div className="text-[10px] font-mono shrink-0">
                  {sdIsUnarmed ? (
                    <span className="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-400/50 text-sky-200 font-bold">
                      Pure Shehai (INT+DEX)
                    </span>
                  ) : sdHasSword ? (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 text-amber-200 font-bold">
                      Sword +25%
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 rounded bg-slate-800/80 border border-slate-500/40 text-slate-300">
                      Counter & Riposte
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Ascension Tactical Combat Bar (Druid Shapeshift, Astral Triad, Shadow Decoys, Reave Gauge, Hyper-Burst) */}
            {ascensionId === 'warden_druid' && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1 rounded-lg border border-emerald-400/45 bg-[#0A1312]/85 backdrop-blur-md shadow-lg">
                <span className="text-[10px] sm:text-[11px] font-mono font-extrabold uppercase tracking-wider text-emerald-300">
                  Druid Morph (Combat Shift)
                </span>
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    disabled={isBusy || heroIsStunned}
                    onClick={() => handleShiftDruidForm(null)}
                    title="Humanoid Ascendant Form: Balanced Warden stance with Primal Aspect Surges"
                    className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border transition-all cursor-pointer disabled:opacity-45 ${
                      combatDruidForm === null
                        ? 'bg-emerald-950/85 border-emerald-400 text-emerald-200 shadow-[0_0_8px_rgba(16,185,129,0.45)]'
                        : 'bg-[#0B1019] border-white/15 text-slate-300 hover:border-white/35'
                    }`}
                  >
                    Humanoid
                  </button>
                  {DRUID_FORM_ORDER.map((formId) => {
                    const def = DRUID_FORM_DEFS[formId];
                    const active = combatDruidForm === formId;
                    return (
                      <button
                        key={formId}
                        type="button"
                        disabled={isBusy || heroIsStunned}
                        onClick={() => handleShiftDruidForm(formId)}
                        title={`${def.name}: ${def.statBadges.join(' · ')}`}
                        style={active ? { borderColor: def.accentHex, color: def.accentHex } : undefined}
                        className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold border transition-all cursor-pointer disabled:opacity-45 ${
                          active
                            ? 'bg-emerald-950/80 shadow-[0_0_8px_rgba(52,211,153,0.45)]'
                            : 'bg-[#0B1019] border-white/15 text-slate-300 hover:border-white/35'
                        }`}
                      >
                        {def.shortName}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {ascensionId === 'mage_astral_omnimancer' && (() => {
              const displayedTriad = astralTriadChargedDisplay ?? astralTriadElements;
              const triadCount = Math.min(3, displayedTriad.length);
              const isTriadCharged = triadCount >= 3;
              return (
                <div
                  className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border backdrop-blur-md transition-all duration-200 ${
                    isTriadCharged
                      ? 'border-amber-300/95 bg-gradient-to-r from-[#26113D]/95 via-[#3B175E]/95 to-[#26113D]/95 shadow-[0_0_18px_rgba(250,204,21,0.45)]'
                      : 'border-purple-400/50 bg-[#120B1C]/90 shadow-lg'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span
                      className={`text-[10px] sm:text-[11px] font-mono font-extrabold uppercase tracking-wider shrink-0 ${
                        isTriadCharged ? 'text-amber-200' : 'text-purple-300'
                      }`}
                    >
                      Elemental Triad {triadCount}/3
                    </span>
                    <div className="grid grid-cols-3 gap-1.5 flex-1 max-w-[230px]">
                      {[0, 1, 2].map((idx) => {
                        const el = displayedTriad[idx];
                        const elVis = el ? ELEMENT_VISUALS[el] : undefined;
                        return (
                          <span
                            key={idx}
                            title={
                              elVis
                                ? `Slot ${idx + 1}: ${elVis.label}`
                                : `Slot ${idx + 1}: Empty — cast any elemental skill to charge`
                            }
                            style={
                              elVis
                                ? {
                                    backgroundColor: elVis.accentHex,
                                    borderColor: isTriadCharged ? '#FEF08A' : '#F3E8FF',
                                    boxShadow: isTriadCharged
                                      ? `0 0 10px ${elVis.accentHex}`
                                      : `0 0 6px ${elVis.accentHex}66`,
                                  }
                                : undefined
                            }
                            className={`h-5 px-1.5 rounded-[3px] border text-[9px] font-mono font-black uppercase tracking-wide flex items-center justify-center truncate transition-all duration-200 ${
                              elVis
                                ? 'text-slate-950'
                                : 'bg-[#090D16]/95 border-purple-400/35 text-purple-300/35'
                            }`}
                          >
                            {elVis ? elVis.shortLabel : '—'}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-mono font-extrabold shrink-0 uppercase tracking-wide ${
                      isTriadCharged ? 'text-amber-300 animate-pulse' : 'text-fuchsia-200'
                    }`}
                  >
                    {isTriadCharged
                      ? `TRIAD SURGE ${hasUltraMageAstralOmni ? '225%' : '150%'}!`
                      : `TRIAD ${hasUltraMageAstralOmni ? '225%' : '150%'}`}
                  </span>
                </div>
              );
            })()}

            {ascensionId === 'rogue_nightblade' && (
              <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg border border-violet-400/45 bg-[#110D1D]/85 backdrop-blur-md shadow-lg">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] sm:text-[11px] font-mono font-extrabold uppercase tracking-wider text-violet-300">
                    Shadow Decoys {shadowDecoys}/3
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3].map((pip) => (
                      <span
                        key={pip}
                        className={`h-2.5 w-4 rounded-[2px] border transition-all ${
                          pip <= shadowDecoys
                            ? 'bg-gradient-to-r from-violet-500 to-fuchsia-400 border-violet-200 shadow-[0_0_8px_rgba(167,139,250,0.8)]'
                            : 'bg-[#0B1019] border-violet-400/25'
                        }`}
                      />
                    ))}
                  </div>
                </div>
                <span className="text-[10px] font-mono text-violet-200 font-bold">
                  {shadowDecoys > 0 ? `+${shadowDecoys * 28}% Mirror` : 'Dodge spawns Decoy'}
                </span>
              </div>
            )}

            {ascensionId === 'blood_mage_crimson_lord' && (
              <div
                title={`Blood-Ward (${heroWard.toLocaleString()} / ${maxHeroWard.toLocaleString()} base: 45k + Max HP & Ward bonuses) mitigates ${crimsonLordWardMitigationPct}% of attacks into Bleed, absorbs Bleed DoTs to restore/over-extend Ward, and detonates at 100% Charge for ${(100000 * Math.max(1, crimsonBleedTickTurns)).toLocaleString()} (100k × ${Math.max(1, crimsonBleedTickTurns)}T), resetting Ward/Charge to 0 with 1T Self-Stun & 2T Enemy Stun (ignoring stun immunity).`}
                className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg border border-red-500/55 bg-[#1B090D]/90 backdrop-blur-md shadow-lg"
              >
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="text-[10px] sm:text-[11px] font-mono font-extrabold uppercase tracking-wider text-rose-300 shrink-0 tabular-nums">
                    Blood-Ward Charge {crimsonWardCharge}%
                  </span>
                  <div className="flex-1 max-w-[145px] h-2.5 rounded-[3px] bg-[#0B0608] border border-rose-500/35 overflow-hidden">
                    <div
                      style={{ width: `${Math.min(100, Math.max(0, crimsonWardCharge))}%` }}
                      className={`h-full transition-all duration-300 ${
                        crimsonWardCharge >= 80
                          ? 'bg-gradient-to-r from-red-600 via-amber-400 to-rose-200 animate-pulse'
                          : 'bg-gradient-to-r from-red-800 via-red-600 to-rose-400'
                      }`}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                  <span className="px-1.5 py-0.5 rounded bg-rose-500/20 border border-rose-400/50 text-rose-200 text-[10px] font-mono font-bold tabular-nums">
                    {crimsonLordWardMitigationPct}% MIT→BLEED
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/45 text-amber-200 text-[10px] font-mono font-bold tabular-nums">
                    {crimsonBleedTickTurns}T BLEED · {(100000 * Math.max(1, crimsonBleedTickTurns)).toLocaleString()}
                  </span>
                  {crimsonSelfStunActive && (
                    <span className="px-1.5 py-0.5 rounded bg-red-600/35 border border-red-300/70 text-red-100 text-[10px] font-mono font-extrabold">
                      SELF-STUN 1T
                    </span>
                  )}
                </div>
              </div>
            )}

            {ascensionId === 'blood_mage_reaver' && (
              <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg border border-red-500/50 bg-[#1B090D]/88 backdrop-blur-md shadow-lg">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="text-[10px] sm:text-[11px] font-mono font-extrabold uppercase tracking-wider text-rose-300 shrink-0 tabular-nums">
                    Reave {reaveCharge}%
                  </span>
                  <div className="flex-1 max-w-[160px] h-2.5 rounded-[3px] bg-[#0B0608] border border-rose-500/35 overflow-hidden">
                    <div
                      style={{ width: `${Math.min(100, Math.max(0, reaveCharge))}%` }}
                      className={`h-full transition-all duration-300 ${
                        reaveCharge >= 100
                          ? 'bg-gradient-to-r from-red-500 via-amber-400 to-rose-300 animate-pulse'
                          : 'bg-gradient-to-r from-red-700 to-rose-500'
                      }`}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {statusImmuneTurns > 0 && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-300/60 text-amber-200 text-[10px] font-mono font-extrabold">
                      IMMUNE {statusImmuneTurns}T
                    </span>
                  )}
                  <span className="text-[10px] font-mono font-bold text-rose-200">
                    {reaveCharge >= 100 ? 'REAVE 10000% READY' : 'Basic / Bleed charges'}
                  </span>
                </div>
              </div>
            )}

            {ascensionId === 'monk_eight_limb' && eightLimbHyperPrimed && (
              <div className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg border border-amber-400/55 bg-[#1D1508]/88 backdrop-blur-md shadow-lg">
                <span className="text-[10px] sm:text-[11px] font-mono font-extrabold uppercase tracking-wider text-amber-300">
                  Eight-Limb Hyper-Burst Primed
                </span>
                <span className="text-[10px] font-mono font-bold text-amber-200">
                  +{60 + (ascensionMasteryBonuses.mechanicPctByOrder[2] ?? 0)}% Next Attack
                </span>
              </div>
            )}

            {/* 64-Bit Pixel-Art Monk Stance Switcher & Flow Stack Indicator */}
            {hero.archetype === 'monk' && (
              <MonkStanceIndicator
                activeStance={monkStance}
                activeStances={ascensionId === 'monk_eight_limb' ? activeMonkStances : undefined}
                multiStanceEnabled={ascensionId === 'monk_eight_limb'}
                flow={monkFlow}
                unbrokenFlowPrimed={unbrokenFlowPrimed}
                masteryBranch={monkMastery}
                isBusy={isBusy}
                isStunned={heroIsStunned}
                reduceAnimations={perfSettings.reduceAnimations}
                onShiftStance={handleShiftMonkStance}
              />
            )}

            {coopPartnerUnit && !isLocalCoopTurn && !combatEnded && (
              <div className="w-full px-3 py-1.5 rounded-[6px] border border-cyan-400/55 bg-[#071522]/92 text-center text-[11px] font-mono font-bold text-cyan-200 shadow-lg">
                {heroHp <= 0
                  ? `${hero.name} has fallen — Waiting for ${coopPartnerUnit.name}...`
                  : turnActor === 'enemy'
                    ? `${enemyTemplate.name} is acting...`
                    : `Waiting for ${coopPartnerUnit.name}'s turn...`}
              </div>
            )}

            {/* Quick Cast Hotbar: 3 Quick Skills + 1 Quick Consumable */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 w-full">
              {quickBarSkills.map((memSkill, slotIndex) => {
                const qResCost = getSkillCostInHeroResource(memSkill);
                const qHpCost = getSkillHpCostAmount(memSkill);
                const qAfford = canAffordHeroSkill(memSkill);
                const needsFlow = Boolean(memSkill.minFlowRequired && hero.archetype === 'monk' && monkFlow < memSkill.minFlowRequired);
                const needsBlades = Boolean(
                  memSkill.minSpiritBladesRequired &&
                    hero.archetype === 'sword_dancer' &&
                    spiritBlades < memSkill.minSpiritBladesRequired
                );
                const qCostLabel =
                  qHpCost > 0
                    ? `${qHpCost} HP`
                    : `${qResCost} ${getActiveResourceUnitLabel(hero.archetype)}`;
                const qVis = ELEMENT_VISUALS[memSkill.element];
                const qInfo = getSkillClassification(memSkill);
                const qSynergy =
                  checkSynergyReaction(enemyStatuses, memSkill.element) ??
                  (memSkill.secondaryElement
                    ? checkSynergyReaction(enemyStatuses, memSkill.secondaryElement)
                    : null);
                return (
                  <button
                    key={`qbar-skill-${memSkill.id}-${slotIndex}`}
                    type="button"
                    disabled={uiCommandLocked || heroIsStunned || !qAfford}
                    onClick={() => executeHeroSkill(memSkill)}
                    title={`Cast [${slotIndex + 1}]: ${memSkill.name} (${qInfo.kindLabel} · ${qVis.label} · ${qInfo.basis} · ${qCostLabel}${memSkill.minFlowRequired ? ` · Req ${memSkill.minFlowRequired} Flow` : memSkill.minSpiritBladesRequired ? ` · Req ${memSkill.minSpiritBladesRequired} Blades` : ''})`}
                    className={`min-w-0 min-h-[40px] px-2 sm:px-2.5 py-1 rounded-[5px] text-left flex items-center gap-1.5 disabled:opacity-40 cursor-pointer transition-all ${
                      qSynergy
                        ? 'animate-synergy-glow rpg-btn-bronze text-[#140E06]'
                        : 'rpg-btn-stone'
                    } ${isGpQuickFocused(slotIndex) ? 'gamepad-focus-ring' : ''}`}
                  >
                    <span className="min-w-[18px] h-5 px-1 rounded-[3px] rpg-panel-recessed border border-[#D4A24C]/65 flex items-center justify-center text-[10px] font-mono font-bold text-[#F6E2B3] shrink-0">
                      {isGamepadConnected
                        ? slotIndex === 0
                          ? 'LB'
                          : slotIndex === 1
                            ? 'RB'
                            : 'LT'
                        : slotIndex + 1}
                    </span>
                    <div className="flex shrink-0">
                      <SkillTypeGlyph skill={memSkill} size="xs" isSynergyPrimed={Boolean(qSynergy)} />
                    </div>
                    <span
                      className={`text-[11px] font-semibold leading-tight break-words flex-1 min-w-0 ${
                        qSynergy ? 'text-[#140E06] font-extrabold' : 'text-[#F3F4F6]'
                      }`}
                    >
                      {memSkill.name}
                    </span>
                    <span className={`hidden md:inline text-[9px] font-mono tabular-nums shrink-0 ${qSynergy ? 'text-[#2D1E0C] font-bold' : needsFlow || needsBlades ? 'text-amber-300' : 'text-[#CBD5E1]'}`}>
                      {needsFlow
                        ? `Req ${memSkill.minFlowRequired}`
                        : needsBlades
                          ? `Req ${memSkill.minSpiritBladesRequired}B`
                          : `${qHpCost > 0 ? `${qHpCost}HP` : qResCost}`}
                    </span>
                  </button>
                );
              })}

              {lastUsedItemSpec && lastUsedItemSpec.count > 0 ? (
                <button
                  type="button"
                  disabled={uiCommandLocked}
                  onClick={() => runQuickConsumable(lastUsedItemSpec.id)}
                  title={`Quick-Use [R]: ${lastUsedItemSpec.name} (×${lastUsedItemSpec.count})`}
                  className={`min-w-0 min-h-[40px] px-2 sm:px-2.5 py-1 rounded-[5px] rpg-btn-stone text-left flex items-center gap-1.5 disabled:opacity-40 cursor-pointer transition-all ${lastUsedItemSpec.accentBorder} ${
                    isGpQuickFocused(3) ? 'gamepad-focus-ring' : ''
                  }`}
                >
                  <span className="min-w-[18px] h-5 px-1 rounded-[3px] rpg-panel-recessed border border-emerald-400/55 flex items-center justify-center text-[10px] font-mono font-bold text-emerald-300 shrink-0">
                    {isGamepadConnected ? 'RT' : 'R'}
                  </span>
                  <div className="flex w-5 h-5 rounded-[3px] border border-[#090708] bg-[#120F11] items-center justify-center shrink-0">
                    {lastUsedItemSpec.icon}
                  </div>
                  <span className="text-[11px] font-semibold text-[#F3F4F6] leading-tight break-words flex-1 min-w-0">
                    {lastUsedItemSpec.name}
                  </span>
                  <span className={`text-[10px] font-mono font-bold tabular-nums shrink-0 ${lastUsedItemSpec.countClass}`}>
                    ×{lastUsedItemSpec.count}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={uiCommandLocked}
                  onClick={() => setActiveOverlay('items')}
                  title="Open Consumable Items (I)"
                  className={`min-w-0 min-h-[40px] px-2 sm:px-2.5 py-1 rounded-[5px] rpg-panel-recessed border border-dashed border-[#6B5D61] hover:border-[#D4A24C]/75 flex items-center gap-1.5 text-left text-[11px] font-mono text-[#CBD5E1] hover:text-[#F3F4F6] disabled:opacity-40 cursor-pointer transition-colors ${
                    isGpQuickFocused(3) ? 'gamepad-focus-ring' : ''
                  }`}
                >
                  <span className="min-w-[18px] h-5 px-1 rounded-[3px] border border-white/15 bg-[#120F11] flex items-center justify-center text-[10px] font-bold shrink-0">
                    {isGamepadConnected ? 'RT' : 'R'}
                  </span>
                  <span className="leading-tight break-words flex-1 min-w-0">Consumable</span>
                  <span className="text-[10px] font-bold tabular-nums shrink-0">×0</span>
                </button>
              )}
            </div>

            {/* Chiseled 2-Column / 3-Column Command Button Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 sm:gap-2">
              {heroIsStunned && (
                <button
                  type="button"
                  disabled={uiCommandLocked}
                  onClick={executeStunnedSkipTurn}
                  className={`min-h-[44px] sm:min-h-[46px] px-3 py-2 rounded-[6px] rpg-btn-bronze text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    isGpActionFocused('recover') ? 'gamepad-focus-ring' : ''
                  }`}
                >
                  <span>Recover</span>
                </button>
              )}

              <button
                type="button"
                disabled={uiCommandLocked || heroIsStunned}
                onClick={executeHeroStrike}
                title={
                  ascensionId === 'blood_mage_reaver'
                    ? reaveCharge >= 100
                      ? 'REAVE 10000% Execution: Bypasses Ward/DEF & Stun Immunity, drops HP to 1 (10,000+ base DMG at ≤1% HP), grants 1T Status Immunity'
                      : `Reave Scythe Strike (${reaveCharge}% Reave Gauge — charges +25%/+35% on hit)`
                      : hasCrossbowEquipped
                      ? crossbowBoltSynergy?.isActive
                        ? `${crossbowBoltSynergy.calloutLabel} (${crossbowBoltSynergy.synergyTags.join(' · ')})`
                        : `Crossbow Bolt (${basicAttackVisual.label} · Scales with ${basicAttackStatLabel} · +100%/DoT up to 4 (+25% after) & Explodes all DoTs)`
                      : hasBowEquipped
                        ? `Bow Shot (${basicAttackVisual.label} · ${basicAttackStatLabel}${dualWieldInfo.isBowPairedWithQuiver ? ` · Quiver Volley ${dualWieldInfo.bowQuiverFollowUpChancePct}%` : ' · Pair Quiver in Off-Hand'}${isRogueRangedProf ? ' · +25% Rogue' : ''})`
                        : `Basic Strike (${basicAttackVisual.label} · Scales with ${basicAttackStatLabel})`
                }
                style={
                  ascensionId === 'blood_mage_reaver' && reaveCharge >= 100
                    ? { outlineColor: '#DC2626' }
                    : hasCrossbowEquipped && crossbowBoltSynergy?.isActive
                      ? { outlineColor: crossbowBoltSynergy.colorHex }
                      : undefined
                }
                className={`min-h-[44px] sm:min-h-[46px] px-3 py-2 rounded-[6px] disabled:opacity-40 font-bold text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  (ascensionId === 'blood_mage_reaver' && reaveCharge >= 100) ||
                  (hasCrossbowEquipped && crossbowBoltSynergy?.isActive)
                    ? 'rpg-btn-bronze animate-synergy-glow'
                    : 'rpg-btn-stone outline-[#D4A24C]/75 text-[#FDE68A]'
                } ${isGpActionFocused('attack') ? 'gamepad-focus-ring' : ''}`}
              >
                {hasCrossbowEquipped && !crossbowBoltSynergy?.isActive ? (
                  <PixelElementIcon element={basicAttackElement} className="w-4 h-4 shrink-0" />
                ) : (
                  <ElementIcon element={basicAttackElement} className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {ascensionId === 'blood_mage_reaver'
                    ? reaveCharge >= 100
                      ? 'REAVE 10000%'
                      : 'Reave'
                    : hasCrossbowEquipped
                      ? 'Bolt'
                      : 'Attack'}
                </span>
                {hasCrossbowEquipped && crossbowBoltSynergy?.isActive && (
                  <span
                    style={{ color: crossbowBoltSynergy.colorHex }}
                    className="text-[10px] font-mono font-extrabold px-1 py-0.5 rounded-[3px] bg-black/50 tabular-nums"
                  >
                    +{Math.round((crossbowBoltSynergy.damageMultiplier - 1) * 100)}%
                  </span>
                )}
                {isGamepadConnected && (
                  <span className="text-[10px] font-mono font-extrabold px-1 rounded bg-white/10">
                    A
                  </span>
                )}
              </button>

              <button
                type="button"
                disabled={uiCommandLocked || heroIsStunned}
                onClick={() => setActiveOverlay('skills')}
                title="Open Skills (S)"
                className={`min-h-[44px] sm:min-h-[46px] px-3 py-2 rounded-[6px] text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 ${
                  hasAnyPrimedSynergy
                    ? 'rpg-btn-bronze animate-synergy-glow'
                    : 'rpg-btn-stone text-[#F3F4F6]'
                } ${isGpActionFocused('skills') ? 'gamepad-focus-ring' : ''}`}
              >
                <PixelBuffAuraIcon className="w-4 h-4 shrink-0" />
                <span>Skills</span>
                {isGamepadConnected && (
                  <span className="text-[10px] font-mono font-bold px-1 rounded bg-white/10 text-[#FDE68A]">
                    Y
                  </span>
                )}
              </button>

              {summonSkills.length > 0 && (
                <button
                  type="button"
                  disabled={uiCommandLocked || heroIsStunned}
                  onClick={() => setActiveOverlay('summons')}
                  title={`Open Summons (M) · ${activeSummons.length}/${maxSummons} active`}
                  className={`min-h-[44px] sm:min-h-[46px] px-3 py-2 rounded-[6px] rpg-btn-stone outline-teal-400/70 text-teal-200 text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 ${
                    isGpActionFocused('summons') ? 'gamepad-focus-ring' : ''
                  }`}
                >
                  {summonSkills[0]?.summon?.sprite ? (
                    <PixelSprite
                      sprite={summonSkills[0].summon.sprite as SpriteKey}
                      size={18}
                      className="shrink-0"
                    />
                  ) : (
                    <PixelBuffAuraIcon className="w-4 h-4 shrink-0" />
                  )}
                  <span>Summons</span>
                  <span className="text-[10px] font-mono font-bold px-1 py-0.5 rounded bg-teal-950/80 border border-teal-400/45 text-teal-200 tabular-nums">
                    {activeSummons.length}/{maxSummons}
                  </span>
                </button>
              )}

              <button
                type="button"
                disabled={uiCommandLocked}
                onClick={() => setActiveOverlay('items')}
                title="Open Consumable Items (I)"
                className={`min-h-[44px] sm:min-h-[46px] px-3 py-2 rounded-[6px] rpg-btn-stone text-xs sm:text-sm font-bold uppercase tracking-wider text-[#F3F4F6] flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 ${
                  isGpActionFocused('items') ? 'gamepad-focus-ring' : ''
                }`}
              >
                <PixelSprite sprite="item_health_potion" size={16} className="shrink-0" />
                <span>Items ({totalConsumables})</span>
                {isGamepadConnected && (
                  <span className="text-[10px] font-mono font-bold px-1 rounded bg-white/10 text-[#93C5FD]">
                    X
                  </span>
                )}
              </button>

              {equippedEchoes.length > 0 && (() => {
                const canCastEcho = Boolean(
                  echoSurgeSpec && soulResonance > 0 && heroEchoSilencedTurns === 0
                );
                const isEchoPeak =
                  Boolean(echoSurgeSpec) &&
                  soulResonance >= ECHO_SURGE_MAX_RESONANCE &&
                  heroEchoSilencedTurns === 0;
                return (
                  <button
                    type="button"
                    disabled={uiCommandLocked || heroIsStunned || !canCastEcho}
                    onClick={executeEchoSurge}
                    title={
                      heroEchoSilencedTurns > 0
                        ? `Echo Silenced (${heroEchoSilencedTurns}T)`
                        : !echoSurgeSpec
                          ? 'Equip 2 Ancestral Echoes to cast'
                          : `Cast ${echoSurgeSpec.name} (${soulResonance}%)`
                    }
                    className={`min-h-[44px] sm:min-h-[46px] px-3 py-2 rounded-[6px] text-xs sm:text-sm font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                      heroEchoSilencedTurns > 0
                        ? 'rpg-btn-stone outline-rose-500/60 text-rose-200'
                        : isEchoPeak
                          ? 'rpg-btn-bronze animate-synergy-glow'
                          : canCastEcho
                            ? 'rpg-btn-stone outline-[#C084FC]/70 text-[#E9D5FF]'
                            : 'rpg-btn-stone text-[#94A3B8]'
                    } ${isGpActionFocused('echoes') ? 'gamepad-focus-ring' : ''}`}
                  >
                    <PixelBuffAuraIcon className="w-4 h-4 shrink-0" />
                    <span>
                      {heroEchoSilencedTurns > 0
                        ? `Echo (${heroEchoSilencedTurns}T)`
                        : echoSurgeSpec
                          ? `Echo (${soulResonance}%)`
                          : 'Echo'}
                    </span>
                  </button>
                );
              })()}

              {hero.archetype === 'blood_mage' && !isWardForbidden && maxHeroWard > 0 && (
                <button
                  type="button"
                  disabled={uiCommandLocked || heroIsStunned || heroHp <= bloodWardHpCost}
                  onClick={executeCastBloodWardBarrier}
                  title={
                    isCrimsonLord
                      ? `Cast Blood Ward Barrier [B]: Spend ${bloodWardHpCost.toLocaleString()} HP to add +${Math.max(12, Math.round(maxHeroWard * 0.35)).toLocaleString()} Crimson Blood-Ward (mitigates ${crimsonLordWardMitigationPct}% attacks into Bleed) & -35% incoming damage for 2T`
                      : `Cast Blood Ward Barrier [B]: Spend ${bloodWardHpCost.toLocaleString()} HP to gain +${Math.max(12, Math.round(maxHeroWard * 0.35)).toLocaleString()} Crimson Ward & -35% incoming damage for 2T`
                  }
                  className={`min-h-[44px] sm:min-h-[46px] px-3 py-2 rounded-[6px] rpg-btn-stone outline-[#991B1B] bg-[#2D0808]/90 hover:bg-[#3F0B0B] disabled:opacity-40 disabled:cursor-not-allowed text-xs sm:text-sm font-bold uppercase tracking-wider text-[#FECACA] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    isGpActionFocused('blood_ward') ? 'gamepad-focus-ring' : ''
                  }`}
                >
                  <PixelElementIcon element="blood" className="w-4 h-4 shrink-0" />
                  <span>Blood Ward</span>
                  <span className="text-[9px] font-mono font-bold px-1 py-0.5 rounded bg-black/50 text-[#FCA5A5] tabular-nums">
                    -{bloodWardHpCost.toLocaleString()}HP
                  </span>
                </button>
              )}

              {ascensionId !== 'warrior_berserker' && (
                <button
                  type="button"
                  disabled={uiCommandLocked || heroIsStunned || !hasEquippedShield}
                  onClick={executeDefend}
                  title={
                    !hasEquippedShield
                      ? 'Requires a Shield equipped in Off-Hand to Defend. Use Ward spells to mitigate damage without a shield.'
                      : hero.archetype === 'warrior'
                        ? 'Raise Guard (-45% incoming damage for 1T), fortify Ward barrier, and generate +30 Poise'
                        : hero.archetype === 'sword_dancer'
                          ? 'Raise Guard (-45% incoming damage for 1T), fortify Ward, and prime Riposte (dodging refunds 33% Max Ward)'
                          : 'Raise Guard (-45% incoming damage for 1T) and fortify Ward barrier'
                  }
                  className={`min-h-[44px] sm:min-h-[46px] px-3 py-2 rounded-[6px] rpg-btn-stone disabled:opacity-40 disabled:cursor-not-allowed text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#F3F4F6] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    isGpActionFocused('defend') ? 'gamepad-focus-ring' : ''
                  }`}
                >
                  {hasEquippedShield ? (
                    <PixelSkillRoleIcon role="guard" className="w-4 h-4 shrink-0" />
                  ) : (
                    <PixelLockPadlockIcon className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                  )}
                  <span>Defend</span>
                </button>
              )}

              {canUseMeditate && (
                <button
                  type="button"
                  disabled={
                    uiCommandLocked ||
                    heroIsStunned ||
                    meditateTurnsRemaining > 0 ||
                    (ascensionId === 'monk_eight_limb' && eightLimbMeditateCooldown > 0)
                  }
                  onClick={executeMeditate}
                  title={
                    ascensionId === 'monk_eight_limb'
                      ? eightLimbMeditateCooldown > 0
                        ? `Eight-Limb Hyper-Burst on cooldown (${eightLimbMeditateCooldown}T remaining)`
                        : `Eight-Limb Hyper-Burst (3T CD): Restore 40% HP/Ward & 60% Chi, set Flow 3/3, and +${35 + (ascensionMasteryBonuses.mechanicPctByOrder[2] ?? 0)}% DMG next attack (leaves Hero Exposed +20% DMG taken 1T after burst)`
                      : 'Meditate: Skip 3 turns while restoring +80% Max Ward, +80% Max HP, and +80% Resource each turn'
                  }
                  className={`min-h-[44px] sm:min-h-[46px] px-3 py-2 rounded-[6px] rpg-btn-stone outline-teal-400/65 disabled:opacity-40 text-xs sm:text-sm font-bold uppercase tracking-wider text-teal-200 flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    isGpActionFocused('meditate') ? 'gamepad-focus-ring' : ''
                  }`}
                >
                  <PixelMeditateLotusIcon className="w-4 h-4 shrink-0" />
                  <span>
                    {ascensionId === 'monk_eight_limb'
                      ? eightLimbMeditateCooldown > 0
                        ? `Hyper (${eightLimbMeditateCooldown}T)`
                        : 'Hyper-Burst'
                      : meditateTurnsRemaining > 0
                        ? `Meditating (${4 - meditateTurnsRemaining}/3)`
                        : 'Meditate'}
                  </span>
                </button>
              )}

              <button
                type="button"
                disabled={coopMode === 'guest' ? Boolean(combatEnded) || guestActionPending : isBusy}
                onClick={() => {
                  if (isTrainingEncounter && onTrainingEnd) {
                    onTrainingEnd('return');
                    return;
                  }
                  emitBattleArchive('fled');
                  onFlee(
                    heroHp,
                    heroResource,
                    isInfiniteHpBoss ? undefined : raidStateRef.current ?? undefined,
                    buildCarryoverSnapshot()
                  );
                }}
                className={`min-h-[44px] sm:min-h-[46px] px-3 py-2 rounded-[6px] rpg-btn-stone disabled:opacity-50 text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#C8D0DC] flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  isGpActionFocused('flee') ? 'gamepad-focus-ring' : ''
                }`}
              >
                <PixelRetreatWingIcon className="w-4 h-4 shrink-0" />
                <span>{isTrainingEncounter ? 'End Training' : isRaidEncounter ? 'Retreat' : 'Flee'}</span>
              </button>
            </div>
          </>
        )}

        {/* Submenu Replacing Actions Bar Until Cast or Closed */}
        {!combatEnded && activeOverlay !== null && (
          <div
            role="dialog"
            aria-label="Combat Action Menu"
            className="w-full rpg-frame-bronze rounded-[8px] p-2.5 sm:p-4 shadow-2xl animate-overlay-pop max-h-[min(52dvh,460px)] overflow-y-auto space-y-3"
          >
            {/* Menu Header + Close Button */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={uiCommandLocked || heroIsStunned}
                  onClick={() => setActiveOverlay('skills')}
                  className={`min-h-[40px] px-3 py-1.5 rounded-[5px] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 ${
                    activeOverlay === 'skills'
                      ? 'rpg-btn-bronze text-[#F6E2B3]'
                      : 'rpg-btn-stone text-[#C8D0DC] hover:text-white'
                  }`}
                >
                  <PixelBuffAuraIcon className="w-4 h-4 shrink-0" />
                  <span>Skills ({nonSummonSkills.length})</span>
                </button>
                {summonSkills.length > 0 && (
                  <button
                    type="button"
                    disabled={uiCommandLocked || heroIsStunned}
                    onClick={() => setActiveOverlay('summons')}
                    className={`min-h-[40px] px-3 py-1.5 rounded-[5px] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 ${
                      activeOverlay === 'summons'
                        ? 'rpg-btn-bronze text-[#F6E2B3]'
                        : 'rpg-btn-stone text-[#C8D0DC] hover:text-white'
                    }`}
                  >
                    {summonSkills[0]?.summon?.sprite ? (
                      <PixelSprite
                        sprite={summonSkills[0].summon.sprite as SpriteKey}
                        size={15}
                        className="shrink-0"
                      />
                    ) : (
                      <PixelBuffAuraIcon className="w-4 h-4 shrink-0" />
                    )}
                    <span>Summons ({summonSkills.length})</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={uiCommandLocked}
                  onClick={() => setActiveOverlay('items')}
                  className={`min-h-[40px] px-3 py-1.5 rounded-[5px] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 ${
                    activeOverlay === 'items'
                      ? 'rpg-btn-bronze text-[#F6E2B3]'
                      : 'rpg-btn-stone text-[#C8D0DC] hover:text-white'
                  }`}
                >
                  <PixelSprite sprite="item_health_potion" size={14} className="shrink-0" />
                  <span>Items ({totalConsumables})</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setActiveOverlay(null)}
                title="Close Menu (Esc)"
                aria-label="Close Menu"
                className="min-h-[40px] min-w-[40px] px-3 py-1.5 rounded-[5px] rpg-btn-stone text-[#CBD5E1] hover:text-white text-xs font-mono flex items-center gap-1.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>{isGamepadConnected ? 'Close [B]' : 'Close'}</span>
              </button>
            </div>

            {/* Skills Panel (Supports 3–9 Equippable Skills across Tiers 1–10 with [1–9] Badges) */}
            {activeOverlay === 'skills' && (
              <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2">
                {nonSummonSkills.map((skill, skillIdx) => {
                  const cost = getSkillCostInHeroResource(skill);
                  const hpCost = getSkillHpCostAmount(skill);
                  const canAfford = canAffordHeroSkill(skill);
                  const skillCostText =
                    hpCost > 0
                      ? `${hpCost.toLocaleString()} HP`
                      : `${cost} ${getActiveResourceUnitLabel(hero.archetype)}`;
                  const primedSynergy =
                    checkSynergyReaction(enemyStatuses, skill.element) ??
                    (skill.secondaryElement
                      ? checkSynergyReaction(enemyStatuses, skill.secondaryElement)
                      : null);
                  const elVis = ELEMENT_VISUALS[skill.element];
                  const skillInfo = getSkillClassification(skill);

                  return (
                    <div
                      key={skill.id}
                      className={`min-h-[52px] rounded-lg border overflow-hidden flex items-stretch transition-all ${
                        primedSynergy
                          ? 'animate-synergy-glow bg-[#2C2010]/95 border-[#FBBF24] ring-1 ring-[#FDE68A]/80'
                          : `bg-[#141A26]/90 ${elVis.buttonAccentClass}`
                      } ${isGamepadConnected && gpDrawerIdx === skillIdx ? 'gamepad-focus-ring' : ''}`}
                    >
                      <button
                        type="button"
                        disabled={uiCommandLocked || heroIsStunned || !canAfford}
                        onClick={() => {
                          setActiveOverlay(null);
                          executeHeroSkill(skill);
                        }}
                        title={`${skill.name} · ${skillInfo.kindLabel} (${skillInfo.roleLabel}) · ${elVis.label} (${skillInfo.basis}) · ${skillCostText}\n${skill.description}${skill.conditionalDebuffBonus ? `\n★ Synergy: +${skill.conditionalDebuffBonus.bonusPct}% DMG vs ${skill.conditionalDebuffBonus.label}` : ''}${skill.postBurstExposedTurns ? `\n⚠ Risk: Leaves Hero Exposed (+20% DMG taken) for ${skill.postBurstExposedTurns}T` : ''}`}
                        className={`flex-1 min-w-0 px-2.5 py-2 text-left transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          primedSynergy ? 'hover:bg-[#382914]' : 'hover:bg-[#1E2636]'
                        }`}
                      >
                        <div className="relative shrink-0">
                          <SkillTypeGlyph
                            skill={skill}
                            size="md"
                            isSynergyPrimed={Boolean(primedSynergy)}
                          />
                          {skillIdx < 9 && (
                            <span className="absolute -top-1.5 -left-1.5 w-4 h-4 rounded bg-[#0D1017] border border-[#D4A24C]/70 text-[9px] font-mono font-bold text-[#F6E2B3] flex items-center justify-center">
                              {skillIdx + 1}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <span
                            className={`text-xs font-semibold leading-snug break-words block ${
                              primedSynergy ? 'text-[#FEF08A]' : 'text-[#F3F4F6]'
                            }`}
                          >
                            {skill.name}
                          </span>
                          <span
                            className={`text-[10px] font-mono tabular-nums leading-snug break-words block ${
                              (skill.minFlowRequired && hero.archetype === 'monk' && monkFlow < skill.minFlowRequired) ||
                              (skill.minSpiritBladesRequired &&
                                hero.archetype === 'sword_dancer' &&
                                spiritBlades < skill.minSpiritBladesRequired)
                                ? 'text-amber-300'
                                : hpCost > 0
                                  ? 'text-red-300'
                                  : 'text-[#9AA4B2]'
                            }`}
                          >
                            {skillCostText}
                            {skill.minFlowRequired
                              ? ` · Req ${skill.minFlowRequired} Flow`
                              : skill.minSpiritBladesRequired
                                ? ` · Req ${skill.minSpiritBladesRequired} Blades`
                                : skill.wardDamageAbsorbPct
                                  ? skill.channeledWardTurns
                                    ? ` · ${skill.wardDamageAbsorbPct}% Ward (${skill.channeledWardTurns}T Ch)`
                                    : ` · ${skill.wardDamageAbsorbPct}% Ward (${skill.wardDurationTurns ?? 2}T)`
                                  : ` · ${elVis.shortLabel} (${skillInfo.basis})`}
                            {skill.ignoresStunResistance ? ' · Ignores Stun Res' : ''}
                          </span>
                        </div>
                      </button>
                      {onInspectEncyclopaedia && (
                        <button
                          type="button"
                          onClick={() =>
                            onInspectEncyclopaedia(
                              { tab: 'skills', skillId: skill.id },
                              'Combat'
                            )
                          }
                          title={`Inspect ${skill.name} in Encyclopaedia`}
                          aria-label={`Inspect ${skill.name} in Encyclopaedia`}
                          className="shrink-0 w-9 border-l border-white/10 bg-[#0D121B]/80 hover:bg-[#1E2636] text-[#F6E2B3] hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                        >
                          <PixelEncyclopaediaIcon className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Summons Panel (Dedicated Companion & Minion Conjuration Menu) */}
            {activeOverlay === 'summons' && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] font-mono text-teal-200/90">
                  <span>
                    Active Companions: <strong className="text-white">{activeSummons.length}</strong> / {maxSummons}
                  </span>
                  <span className="text-[#9AA4B2]">
                    Casting at cap refreshes or replaces the oldest companion.
                  </span>
                </div>
                <div className="grid grid-cols-1 min-[420px]:grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2">
                  {summonSkills.map((skill, summonIdx) => {
                    const cost = getSkillCostInHeroResource(skill);
                    const hpCost = getSkillHpCostAmount(skill);
                    const canAfford = canAffordHeroSkill(skill);
                    const skillCostText =
                      hpCost > 0
                        ? `${hpCost.toLocaleString()} HP`
                        : `${cost} ${getActiveResourceUnitLabel(hero.archetype)}`;
                    const elVis = ELEMENT_VISUALS[skill.element];
                    const roleLabel = skill.summon?.role
                      ? `${skill.summon.role.charAt(0).toUpperCase()}${skill.summon.role.slice(1)}`
                      : 'Companion';
                    const pwrPct = Math.round((skill.summon?.powerMultiplier ?? 0.5) * 100);

                    return (
                      <div
                        key={skill.id}
                        className={`min-h-[54px] rounded-lg border overflow-hidden flex items-stretch transition-all bg-[#0F1E22]/90 border-teal-500/45 hover:border-teal-400/80 ${
                          isGamepadConnected && gpDrawerIdx === summonIdx ? 'gamepad-focus-ring' : ''
                        }`}
                      >
                        <button
                          type="button"
                          disabled={uiCommandLocked || heroIsStunned || !canAfford}
                          onClick={() => {
                            setActiveOverlay(null);
                            executeHeroSkill(skill);
                          }}
                          title={`${skill.name} · SUMMON (${roleLabel} · ${pwrPct}% PWR · ${elVis.label}) · ${skillCostText}\n${skill.description}`}
                          className="flex-1 min-w-0 px-2.5 py-2 text-left transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#162C31]"
                        >
                          <div className="relative shrink-0">
                            <SkillTypeGlyph skill={skill} size="md" />
                            {summonIdx < 9 && (
                              <span className="absolute -top-1.5 -left-1.5 w-4 h-4 rounded bg-[#0D1017] border border-teal-400/70 text-[9px] font-mono font-bold text-teal-200 flex items-center justify-center">
                                {summonIdx + 1}
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <span className="text-xs font-semibold leading-snug break-words block text-teal-100">
                              {skill.name}
                            </span>
                            <span
                              className={`text-[10px] font-mono tabular-nums leading-snug break-words block ${
                                hpCost > 0 ? 'text-red-300' : 'text-teal-200/80'
                              }`}
                            >
                              {skillCostText} · SUMMON · {roleLabel} · {pwrPct}% PWR
                            </span>
                          </div>
                        </button>
                        {onInspectEncyclopaedia && (
                          <button
                            type="button"
                            onClick={() =>
                              onInspectEncyclopaedia(
                                { tab: 'skills', skillId: skill.id },
                                'Combat'
                              )
                            }
                            title={`Inspect ${skill.name} in Encyclopaedia`}
                            aria-label={`Inspect ${skill.name} in Encyclopaedia`}
                            className="shrink-0 w-9 border-l border-white/10 bg-[#0D121B]/80 hover:bg-[#1E2636] text-[#F6E2B3] hover:text-white flex items-center justify-center cursor-pointer transition-colors"
                          >
                            <PixelEncyclopaediaIcon className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Consumable Items Panel */}
            {activeOverlay === 'items' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  disabled={uiCommandLocked || potionsLeft <= 0 || ascensionId === 'blood_mage_crimson_lord'}
                  onClick={() => {
                    setActiveOverlay(null);
                    executePotion();
                  }}
                  title={
                    ascensionId === 'blood_mage_crimson_lord'
                      ? 'Crimson Lord Pact forbids Health Potions — sustain via Crimson Lifesteal & Blood-Ward.'
                      : 'Restores 42% of Maximum HP.'
                  }
                  className={`rpg-btn-stone min-h-[60px] p-3 rounded-lg border border-emerald-500/40 hover:border-emerald-400 text-left flex items-center gap-3 disabled:opacity-40 cursor-pointer ${
                    isGamepadConnected && gpDrawerIdx === 0 ? 'gamepad-focus-ring' : ''
                  }`}
                >
                  <div className="w-10 h-10 rounded-lg bg-[#0D1017] border border-emerald-400/50 flex items-center justify-center shrink-0">
                    <PixelSprite sprite="item_health_potion" size={26} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-[#F3F4F6] leading-snug break-words">
                        Health Potion
                      </span>
                      <span className="text-xs font-mono font-bold tabular-nums text-emerald-300 shrink-0">
                        ×{potionsLeft}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#9AA4B2] leading-snug break-words mt-0.5">
                      {ascensionId === 'blood_mage_crimson_lord'
                        ? 'Sealed (Crimson Lord Pact)'
                        : 'Restores +42% Max HP'}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={uiCommandLocked || !manaPotionCfg.usesManaPotion || manaPotionsLeft <= 0}
                  onClick={() => {
                    setActiveOverlay(null);
                    executeManaPotion();
                  }}
                  title={
                    manaPotionCfg.usesManaPotion
                      ? `Restores +65% ${archetypeInfo.resourceName} and grants +15% MAG for 2 Turns.`
                      : manaPotionCfg.disabledReason
                  }
                  style={{ borderColor: `${resourceTheme.accentHex}66` }}
                  className={`rpg-btn-stone min-h-[60px] p-3 rounded-lg border text-left flex items-center gap-3 disabled:opacity-40 cursor-pointer ${
                    isGamepadConnected && gpDrawerIdx === 1 ? 'gamepad-focus-ring' : ''
                  }`}
                >
                  <div
                    className="w-10 h-10 rounded-lg bg-[#0D1017] border flex items-center justify-center shrink-0"
                    style={{ borderColor: `${resourceTheme.accentHex}88` }}
                  >
                    <PixelSprite sprite="item_mana_potion" size={26} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-[#F3F4F6] leading-snug break-words">
                        {manaPotionCfg.shortName}
                      </span>
                      <span
                        className="text-xs font-mono font-bold tabular-nums shrink-0"
                        style={{ color: resourceTheme.accentHex }}
                      >
                        ×{manaPotionsLeft}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#9AA4B2] leading-snug break-words mt-0.5">
                      {manaPotionCfg.usesManaPotion
                        ? `+65% ${archetypeInfo.resourceName} · +15% MAG (2T)`
                        : manaPotionCfg.disabledReason}
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  disabled={uiCommandLocked || cleansingPotionsLeft <= 0}
                  onClick={() => {
                    setActiveOverlay(null);
                    executeCleansingPotion();
                  }}
                  title="Immediately purges all negative status debuffs and stat curses. Usable even while Stunned."
                  className={`rpg-btn-stone min-h-[60px] p-3 rounded-lg border text-left flex items-center gap-3 disabled:opacity-40 cursor-pointer ${
                    hasPurgeableDebuffs && cleansingPotionsLeft > 0
                      ? 'border-teal-400 ring-1 ring-teal-300/70 bg-teal-950/40'
                      : 'border-teal-500/40 hover:border-teal-400'
                  } ${isGamepadConnected && gpDrawerIdx === 2 ? 'gamepad-focus-ring' : ''}`}
                >
                  <div className="w-10 h-10 rounded-lg bg-teal-950/70 border border-teal-400/50 flex items-center justify-center shrink-0">
                    <PixelSprite sprite="item_cleansing_potion" size={26} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-sm font-semibold text-[#F3F4F6] leading-snug break-words">
                        Cleansing Potion
                      </span>
                      <span className="text-xs font-mono font-bold tabular-nums text-teal-300 shrink-0">
                        ×{cleansingPotionsLeft}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#9AA4B2] leading-snug break-words mt-0.5">
                      {hasPurgeableDebuffs ? 'Purge Active Debuffs!' : 'Purges All Debuffs'}
                    </p>
                  </div>
                </button>
              </div>
            )}
          </div>
        )}
      </footer>
    </div>
  );
}
