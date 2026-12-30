import type { ArchetypeId } from './classData';
import type { BiomeId } from './worldData';
import type {
  ClassAscensionId,
  LootItemInstance,
  LootItemTemplate,
  LootRarity,
  RaidIntensity,
  SpellCraftPartId,
} from '../types/game';
import { rollSpellCraftPartDrops } from './spellCraftingData';
import {
  getSalvageMaterialsForBiome,
  rollRarityRollPct,
  type SalvageMaterialId,
} from './forgeEndgameData';
import { rollProceduralAffixesForItem } from './affixCraftingData';
import {
  computeRaidWorldEventMarks,
  getRaidIntensityConfig,
  RAID_BOSSES,
  rollRaidConsumableDrop,
} from './raidData';
import { isImmortalEnemyId, type ImmortalId } from './realmImmortalData';
import { getImmortalLootBundle } from './immortalLootData';
import {
  MIDWINTER_RELIC_DROP_POOL,
  MIDWINTER_RIME_ENEMY_IDS,
  SEASONAL_EVENTS,
  YULE_GOLIATH_SIGNATURE_DROP_POOL,
} from './seasonalEventsData';
import { WORLD_EVENTS } from './worldEventData';
import {
  MYTHIC_ROSTER_160,
  resolveRealmFromBiome,
  ULTRA_MYTHIC_ROSTER_16,
} from './mythicRosterData';
import { ENCOUNTER_MYTHIC_TEMPLATES } from './encounterMythicTemplates';
import {
  ENEMY_LORE_LOOT_TABLE_MAP,
  ENEMY_LORE_LOOT_TEMPLATES,
} from './enemyLoreLootRegistry';

// =============================================================================
// 1. UNIFIED 6-TIER ENEMY CATEGORIES & 7-STEP RARITY CASCADE
// =============================================================================

/**
 * The 6 unified enemy loot categories in Pangaea RPG.
 * Realm Bosses (Immortal Realm Gods & Hades) and Pantheon Raid Bosses share
 * the single unified `'realm_boss_or_raid'` tier.
 */
export type EnemyLootTier =
  | 'monster'
  | 'event_mob'
  | 'boss'
  | 'event_boss'
  | 'realm_boss_or_raid'
  | 'event_raid';

/**
 * Unified 7-step drop rarity tiers mapped 1-to-1 onto Pangaea's LootRarity +
 * isUltraMythic system:
 * - white        -> Basic (White)
 * - green        -> Standard (Green)
 * - blue         -> Advanced (Blue)
 * - purple       -> Legendary (Purple)
 * - red          -> Ornate (Red)
 * - mythic       -> Mythic (Amber/Gold, isUltraMythic: false)
 * - ultra_mythic -> Ultra-Mythic (Rose Gold, rarity: 'Mythic', isUltraMythic: true)
 */
export type DropRarityTier =
  | 'white'
  | 'green'
  | 'blue'
  | 'purple'
  | 'red'
  | 'mythic'
  | 'ultra_mythic';

export const DROP_RARITY_ORDER: readonly DropRarityTier[] = [
  'white',
  'green',
  'blue',
  'purple',
  'red',
  'mythic',
  'ultra_mythic',
] as const;

/**
 * Exact top-down cascade check probabilities from rarest to most common.
 * Sequential fallback remainder for White when all checks are active:
 * (1 - 1/4000) * (1 - 1/1000) * (1 - 1/200) * (1 - 1/50) * (1 - 1/15) * (1 - 1/7)
 * ≈ 0.779088 (~77.91%).
 */
export const DROP_RARITY_CASCADE_PROBABILITIES = {
  ultra_mythic: 1 / 4000, // 0.00025 — Raids+ only (Realm Bosses / Raids & Event Raids)
  mythic: 1 / 1000,       // 0.001   — Bosses+ only (Bosses, Event Bosses, Realm Bosses / Raids, Event Raids)
  red: 1 / 200,           // 0.005   — Eligible across all tiers
  purple: 1 / 50,         // 0.02    — Eligible across all tiers
  blue: 1 / 15,           // ~0.0667 — Eligible across all tiers
  green: 1 / 7,           // ~0.1429 — Eligible across all tiers
} as const;

export const DROP_RARITY_LABELS: Record<DropRarityTier, string> = {
  white: 'Basic (White)',
  green: 'Standard (Green)',
  blue: 'Advanced (Blue)',
  purple: 'Legendary (Purple)',
  red: 'Ornate (Red)',
  mythic: 'Mythic',
  ultra_mythic: 'Ultra-Mythic',
};

export function toPangaeaLootRarity(tier: DropRarityTier): {
  rarity: LootRarity;
  isUltraMythic: boolean;
} {
  switch (tier) {
    case 'ultra_mythic':
      return { rarity: 'Mythic', isUltraMythic: true };
    case 'mythic':
      return { rarity: 'Mythic', isUltraMythic: false };
    case 'red':
      return { rarity: 'Ornate', isUltraMythic: false };
    case 'purple':
      return { rarity: 'Legendary', isUltraMythic: false };
    case 'blue':
      return { rarity: 'Advanced', isUltraMythic: false };
    case 'green':
      return { rarity: 'Standard', isUltraMythic: false };
    case 'white':
    default:
      return { rarity: 'Basic', isUltraMythic: false };
  }
}

export function fromPangaeaLootRarity(
  rarity: LootRarity,
  isUltraMythic?: boolean
): DropRarityTier {
  if (rarity === 'Mythic') {
    return isUltraMythic ? 'ultra_mythic' : 'mythic';
  }
  switch (rarity) {
    case 'Ornate':
      return 'red';
    case 'Legendary':
      return 'purple';
    case 'Advanced':
      return 'blue';
    case 'Standard':
      return 'green';
    case 'Basic':
    default:
      return 'white';
  }
}

export function getDropRarityRank(tier: DropRarityTier): number {
  return DROP_RARITY_ORDER.indexOf(tier);
}

/**
 * Single-drop top-down rarity cascade from rarest to most common, clamped to
 * the enemy tier's maximum allowed rarity and an optional minimum rarity floor
 * (for primary raid / event-raid slots).
 */
export function rollCascadeDropRarity(
  maxRarity: DropRarityTier,
  minRarityFloor: DropRarityTier = 'white',
  rng: () => number = Math.random
): DropRarityTier {
  const maxRank = getDropRarityRank(maxRarity);
  const minRank = Math.min(maxRank, Math.max(0, getDropRarityRank(minRarityFloor)));

  let rolled: DropRarityTier = 'white';

  if (maxRank >= 6 && rng() < DROP_RARITY_CASCADE_PROBABILITIES.ultra_mythic) {
    rolled = 'ultra_mythic';
  } else if (maxRank >= 5 && rng() < DROP_RARITY_CASCADE_PROBABILITIES.mythic) {
    rolled = 'mythic';
  } else if (maxRank >= 4 && rng() < DROP_RARITY_CASCADE_PROBABILITIES.red) {
    rolled = 'red';
  } else if (maxRank >= 3 && rng() < DROP_RARITY_CASCADE_PROBABILITIES.purple) {
    rolled = 'purple';
  } else if (maxRank >= 2 && rng() < DROP_RARITY_CASCADE_PROBABILITIES.blue) {
    rolled = 'blue';
  } else if (maxRank >= 1 && rng() < DROP_RARITY_CASCADE_PROBABILITIES.green) {
    rolled = 'green';
  }

  const rolledRank = getDropRarityRank(rolled);
  return rolledRank < minRank ? DROP_RARITY_ORDER[minRank] : rolled;
}

// =============================================================================
// 2. TYPED LOOT TABLE CONFIGURATIONS (6 TIERS + ENEMY / ZONE / EVENT OVERRIDES)
// =============================================================================

export interface TierMaterialDropConfig {
  guaranteedBiomeMaterials: number;
  bonusBiomeMaterialChance: number;
  guaranteedVoidFragments: number;
  bonusVoidFragmentChance: number;
}

export interface TierLootTableConfig {
  tier: EnemyLootTier;
  label: string;
  maxRarity: DropRarityTier;
  guaranteedItemRolls: number;
  /** Chance for one additional item roll beyond guaranteedItemRolls (0..1) */
  bonusItemRollChance: number;
  /** Configurable minimum rarity floor applied to primary slot(s) */
  primarySlotMinRarity: DropRarityTier;
  /** Configurable minimum rarity floor applied to secondary/bonus slots */
  secondarySlotMinRarity: DropRarityTier;
  materials: TierMaterialDropConfig;
  /** Base realm/raid/event token grant if not explicitly overridden by encounter */
  defaultWorldEventMarks: number;
  defaultStygianShards: number;
  preservesEventMobOnDefeat: boolean;
}

export const UNIFIED_TIER_LOOT_TABLES: Record<EnemyLootTier, TierLootTableConfig> = {
  monster: {
    tier: 'monster',
    label: 'Monster',
    maxRarity: 'red',
    guaranteedItemRolls: 0,
    bonusItemRollChance: 0.52,
    primarySlotMinRarity: 'white',
    secondarySlotMinRarity: 'white',
    materials: {
      guaranteedBiomeMaterials: 0,
      bonusBiomeMaterialChance: 0.42,
      guaranteedVoidFragments: 0,
      bonusVoidFragmentChance: 0,
    },
    defaultWorldEventMarks: 0,
    defaultStygianShards: 0,
    preservesEventMobOnDefeat: false,
  },
  event_mob: {
    tier: 'event_mob',
    label: 'Event Mob',
    maxRarity: 'red',
    guaranteedItemRolls: 0,
    bonusItemRollChance: 0.58,
    primarySlotMinRarity: 'white',
    secondarySlotMinRarity: 'white',
    materials: {
      guaranteedBiomeMaterials: 0,
      bonusBiomeMaterialChance: 0.5,
      guaranteedVoidFragments: 0,
      bonusVoidFragmentChance: 0,
    },
    defaultWorldEventMarks: 6,
    defaultStygianShards: 0,
    preservesEventMobOnDefeat: true,
  },
  boss: {
    tier: 'boss',
    label: 'Boss',
    maxRarity: 'mythic',
    guaranteedItemRolls: 1,
    bonusItemRollChance: 0.65,
    primarySlotMinRarity: 'white',
    secondarySlotMinRarity: 'white',
    materials: {
      guaranteedBiomeMaterials: 2,
      bonusBiomeMaterialChance: 0.5,
      guaranteedVoidFragments: 1,
      bonusVoidFragmentChance: 0.35,
    },
    defaultWorldEventMarks: 0,
    defaultStygianShards: 0,
    preservesEventMobOnDefeat: false,
  },
  event_boss: {
    tier: 'event_boss',
    label: 'Event Boss',
    maxRarity: 'mythic',
    guaranteedItemRolls: 1,
    bonusItemRollChance: 0.75,
    primarySlotMinRarity: 'white',
    secondarySlotMinRarity: 'white',
    materials: {
      guaranteedBiomeMaterials: 2,
      bonusBiomeMaterialChance: 0.6,
      guaranteedVoidFragments: 1,
      bonusVoidFragmentChance: 0.45,
    },
    defaultWorldEventMarks: 25,
    defaultStygianShards: 2,
    preservesEventMobOnDefeat: true,
  },
  realm_boss_or_raid: {
    tier: 'realm_boss_or_raid',
    label: 'Realm Boss / Raid',
    maxRarity: 'ultra_mythic',
    guaranteedItemRolls: 2,
    bonusItemRollChance: 0.65,
    primarySlotMinRarity: 'blue',
    secondarySlotMinRarity: 'green',
    materials: {
      guaranteedBiomeMaterials: 3,
      bonusBiomeMaterialChance: 0.75,
      guaranteedVoidFragments: 2,
      bonusVoidFragmentChance: 0.6,
    },
    defaultWorldEventMarks: 22,
    defaultStygianShards: 4,
    preservesEventMobOnDefeat: false,
  },
  event_raid: {
    tier: 'event_raid',
    label: 'Event Raid',
    maxRarity: 'ultra_mythic',
    guaranteedItemRolls: 2,
    bonusItemRollChance: 0.75,
    primarySlotMinRarity: 'blue',
    secondarySlotMinRarity: 'green',
    materials: {
      guaranteedBiomeMaterials: 3,
      bonusBiomeMaterialChance: 0.8,
      guaranteedVoidFragments: 2,
      bonusVoidFragmentChance: 0.65,
    },
    defaultWorldEventMarks: 38,
    defaultStygianShards: 5,
    preservesEventMobOnDefeat: true,
  },
};

export interface EnemyLootTableOverride {
  enemyId: string;
  tierOverride?: EnemyLootTier;
  /** Strictly enemy-owned standard items (eligible for white..red) */
  normalPoolIds?: string[];
  /** Strictly enemy-owned themed Mythic items (eligible for Bosses+ at 1/1000) */
  mythicPoolIds?: string[];
  /** Strictly enemy-owned themed Ultra-Mythic items (eligible for Raids+ at 1/4000) */
  ultraMythicPoolIds?: string[];
  /** Optional guaranteed thematic trophy/component drop pool (rolled as one of the boss's slots) */
  trophyPoolIds?: string[];
  /** Optional guaranteed item roll count override */
  guaranteedItemRolls?: number;
  /** Optional bonus item roll chance override */
  bonusItemRollChance?: number;
  /** Optional configurable minimum rarity floor for primary slot(s) */
  primarySlotMinRarity?: DropRarityTier;
  /** Optional extra guaranteed crafting materials */
  bonusMaterials?: Partial<Record<SalvageMaterialId, number>>;
  /** Optional bonus token grants */
  bonusTokens?: {
    worldEventMarks?: number;
    seasonalCurrency?: number;
    stygianShards?: number;
  };
  /** When true, normalPoolIds augment existing MOB_LOOT_TABLES entries instead of replacing them */
  augmentMobCatalog?: boolean;
}

export interface ZoneLootTableOverride {
  biome: BiomeId;
  bonusMaterials?: Partial<Record<SalvageMaterialId, number>>;
  extraNormalPoolIds?: string[];
}

export interface EventLootTableOverride {
  eventId: string;
  normalPoolIds: string[];
  bonusWorldEventMarks?: number;
  bonusSeasonalCurrency?: number;
}

// Build deterministic per-Raid-Boss themed Mythic & Ultra-Mythic slices so
// every Pantheon Raid boss drops ONLY its own themed realm/tier Mythics & Ultra-Mythics.
const PANTHEON_RAID_THEMED_POOLS: Record<
  string,
  { mythicPoolIds: string[]; ultraMythicPoolIds: string[] }
> = (() => {
  const map: Record<string, { mythicPoolIds: string[]; ultraMythicPoolIds: string[] }> = {};

  // Index bespoke & lore encounter mythics/ultras by raidBossId / sourceEnemyIds
  const bespokeMythicsByEnemy = new Map<string, string[]>();
  const bespokeUltrasByEnemy = new Map<string, string[]>();
  for (const tpl of [...ENCOUNTER_MYTHIC_TEMPLATES, ...ENEMY_LORE_LOOT_TEMPLATES]) {
    const targets = new Set<string>([
      ...(tpl.sourceEnemyIds ?? []),
      ...(tpl.raidBossId ? [tpl.raidBossId] : []),
      ...(tpl.bossDropOnly?.bossId ? [tpl.bossDropOnly.bossId] : []),
    ]);
    for (const enemyId of targets) {
      if (tpl.isUltraMythic) {
        const arr = bespokeUltrasByEnemy.get(enemyId) ?? [];
        if (!arr.includes(tpl.templateId)) arr.push(tpl.templateId);
        bespokeUltrasByEnemy.set(enemyId, arr);
      } else if (tpl.rarity === 'Mythic') {
        const arr = bespokeMythicsByEnemy.get(enemyId) ?? [];
        if (!arr.includes(tpl.templateId)) arr.push(tpl.templateId);
        bespokeMythicsByEnemy.set(enemyId, arr);
      }
    }
  }

  // Deterministic hash helper so each raid boss gets its own stable themed slice
  const hashId = (s: string): number => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };

  for (const raidBoss of Object.values(RAID_BOSSES)) {
    if (isImmortalEnemyId(raidBoss.id)) {
      const bundle = getImmortalLootBundle(raidBoss.id as ImmortalId);
      map[raidBoss.id] = {
        mythicPoolIds: bundle.mythics.map((m) => m.templateId),
        ultraMythicPoolIds: bundle.ultra ? [bundle.ultra.templateId] : [],
      };
      continue;
    }

    const bespokeMythics = bespokeMythicsByEnemy.get(raidBoss.id) ?? [];
    const bespokeUltras = bespokeUltrasByEnemy.get(raidBoss.id) ?? [];
    const realm = resolveRealmFromBiome(raidBoss.biome, raidBoss.id);
    const clampedTier = Math.max(7, Math.min(10, raidBoss.baseTier)) as 7 | 8 | 9 | 10;

    // If bespoke templates exist for this raid boss, bind strictly to them;
    // otherwise assign a deterministic 4-item realm+tier themed Mythic slice and
    // 2-item themed Ultra-Mythic slice strictly owned by this raid boss.
    let mythicPoolIds = [...bespokeMythics];
    if (mythicPoolIds.length === 0) {
      const realmCandidates = MYTHIC_ROSTER_160.filter(
        (m) => m.realmAffinity === realm && (m.minTier ?? 7) === clampedTier
      );
      const source = realmCandidates.length > 0 ? realmCandidates : MYTHIC_ROSTER_160.filter((m) => m.realmAffinity === realm);
      const start = source.length > 0 ? hashId(raidBoss.id) % source.length : 0;
      const picked: string[] = [];
      for (let i = 0; i < Math.min(4, source.length); i++) {
        picked.push(source[(start + i) % source.length].templateId);
      }
      mythicPoolIds = picked;
    }

    let ultraMythicPoolIds = [...bespokeUltras];
    if (ultraMythicPoolIds.length === 0 && ULTRA_MYTHIC_ROSTER_16.length > 0) {
      const start = hashId(`${raidBoss.id}:ultra`) % ULTRA_MYTHIC_ROSTER_16.length;
      const picked: string[] = [];
      for (let i = 0; i < Math.min(2, ULTRA_MYTHIC_ROSTER_16.length); i++) {
        picked.push(ULTRA_MYTHIC_ROSTER_16[(start + i) % ULTRA_MYTHIC_ROSTER_16.length].templateId);
      }
      ultraMythicPoolIds = picked;
    }

    map[raidBoss.id] = { mythicPoolIds, ultraMythicPoolIds };
  }

  return map;
})();

const YULE_GOLIATH_WEAPONS_AND_TROPHIES = [
  'yule_runed_greatsword',
  'glacial_craghammer',
  'yule_rimefang_twin_daggers',
  'hearth_shard_runic_staff',
  'yule_ember_battleaxe',
];

const YULE_GOLIATH_THEMATIC_COMPONENTS = [
  'yule_goliath_trophy',
  'packed_rime_core',
  'charred_coal_ember',
  'frost_bound_birch_twig',
];

const RIME_BRUISER_COMPONENTS = [
  'packed_rime_core',
  'charred_coal_ember',
  'frost_bound_birch_twig',
];

const MANUAL_ENEMY_LOOT_TABLE_OVERRIDES: Record<string, EnemyLootTableOverride> = {
  // Midwinter standard heavy brawler (Monster tier — capped below Mythic/Ultra-Mythic)
  rime_bruiser: {
    enemyId: 'rime_bruiser',
    tierOverride: 'monster',
    normalPoolIds: RIME_BRUISER_COMPONENTS,
    bonusItemRollChance: 0.56,
    bonusMaterials: { frost_iron_ore: 1 },
  },

  // Midwinter elite / mini-boss (Boss tier — guaranteed signature weapons + trophy + themed Mythic, capped below Ultra)
  yule_goliath: {
    enemyId: 'yule_goliath',
    tierOverride: 'boss',
    normalPoolIds: YULE_GOLIATH_WEAPONS_AND_TROPHIES,
    trophyPoolIds: YULE_GOLIATH_THEMATIC_COMPONENTS,
    mythicPoolIds: ['mythic_yule_goliath_hearthcrown', 'mythic_yule_goliath_permafrost_heart'],
    guaranteedItemRolls: 2,
    bonusItemRollChance: 0.25,
    bonusMaterials: { frost_iron_ore: 2, peak_crystal_dust: 1 },
  },

  // Midwinter Event Boss (Event Boss tier — Mythic max)
  ymir_vane_glacial_regent: {
    enemyId: 'ymir_vane_glacial_regent',
    tierOverride: 'event_boss',
    normalPoolIds: MIDWINTER_RELIC_DROP_POOL,
    mythicPoolIds: ['mythic_ymir_vane_glacial_scepter', 'mythic_ymir_vane_rime_mantle'],
    guaranteedItemRolls: 1,
    bonusItemRollChance: 0.8,
  },

  // Midwinter Event Raid (Event Raid when seasonal, or Raid Boss)
  fenrir_boss: {
    enemyId: 'fenrir_boss',
    normalPoolIds: MIDWINTER_RELIC_DROP_POOL,
    mythicPoolIds: ['mythic_fenrir_gleipnir_shackle'],
    ultraMythicPoolIds: ['ultra_fenrir_fimbulwinter_jaw'],
  },

  // Seasonal & World Event Bosses / Event Raids
  event_abyssal_morrigan: {
    enemyId: 'event_abyssal_morrigan',
    normalPoolIds: [
      'seasonal_spring_thornblade',
      'event_eclipse_sovereign_shroud',
      'event_lunar_veil_cowl',
      'event_comet_scale_brigandine',
    ],
    mythicPoolIds: ['mythic_morrigan_briar_crown'],
  },
  yurlunggur_boss: {
    enemyId: 'yurlunggur_boss',
    normalPoolIds: [
      'seasonal_spring_thornblade',
      'event_aether_pendulum_amulet',
      'event_constellation_legplates',
      'event_sunstone_aegis_buckler',
    ],
    mythicPoolIds: ['mythic_yurlunggur_monsoon_coil'],
    ultraMythicPoolIds: ['ultra_yurlunggur_emerald_tide'],
  },
  event_sun_serpent_yurlung: {
    enemyId: 'event_sun_serpent_yurlung',
    normalPoolIds: [
      'event_solar_zenith_crown',
      'event_sunstone_aegis_buckler',
      'event_zenith_mirage_cuisses',
      'event_aether_pendulum_amulet',
    ],
    mythicPoolIds: ['mythic_yurlunggur_monsoon_coil'],
  },
  event_solar_ra_phoenix: {
    enemyId: 'event_solar_ra_phoenix',
    normalPoolIds: [
      'seasonal_midsummer_sunspear',
      'event_solar_zenith_crown',
      'event_zenith_mirage_cuisses',
      'event_sunstone_aegis_buckler',
    ],
    mythicPoolIds: ['mythic_bennu_zenith_plume'],
  },
  event_thunderbird_sovereign: {
    enemyId: 'event_thunderbird_sovereign',
    normalPoolIds: [
      'seasonal_midsummer_sunspear',
      'event_astral_tempest_grimoire',
      'event_gale_thread_treads',
      'event_starfall_crescent_glaive',
    ],
    mythicPoolIds: ['mythic_wakinyan_storm_crest'],
    ultraMythicPoolIds: ['ultra_wakinyan_sunspire_pinion'],
  },
  event_crimson_archvampire: {
    enemyId: 'event_crimson_archvampire',
    normalPoolIds: [
      'seasonal_harvest_scythe',
      'event_crimson_eclipse_greatsword',
      'event_eclipse_horizon_staff',
      'event_eclipse_sovereign_shroud',
    ],
    mythicPoolIds: ['mythic_carmilla_blood_chalice'],
  },
  event_astral_valkyrie: {
    enemyId: 'event_astral_valkyrie',
    normalPoolIds: [
      'seasonal_harvest_scythe',
      'event_twin_comet_blades',
      'event_constellation_legplates',
      'event_starfall_crescent_glaive',
    ],
    mythicPoolIds: ['mythic_skuld_crimson_spear'],
    ultraMythicPoolIds: ['ultra_skuld_eclipse_aegis'],
  },

  // Hades, Lord of the Underworld (Realm Boss / Raid unified tier)
  hades_underworld_boss: {
    enemyId: 'hades_underworld_boss',
    tierOverride: 'realm_boss_or_raid',
    normalPoolIds: [
      'hades_bident_mythic',
      'hades_helm_of_darkness_mythic',
      'rift_forged_twin_scythe',
      'rift_forged_stygian_aegis',
    ],
    mythicPoolIds: ['mythic_hades_asphodel_scepter'],
    ultraMythicPoolIds: ['ultra_hades_tartarus_diadem'],
    guaranteedItemRolls: 2,
    bonusItemRollChance: 0.75,
    primarySlotMinRarity: 'purple',
    bonusMaterials: { void_star_fragments: 4 },
    bonusTokens: { stygianShards: 10 },
  },

  // Iconic World Bosses (Boss tier — Mythic max)
  apep_boss: {
    enemyId: 'apep_boss',
    normalPoolIds: [
      'apep_fangs_unlit_duat',
      'apep_mirror_ra_barge',
      'apep_duat_star_shroud',
      'apep_crown_horizon_eater',
    ],
    mythicPoolIds: ['mythic_apep_twelfth_hour_coil'],
  },
  talos_boss: {
    enemyId: 'talos_boss',
    normalPoolIds: ['talos_ichor_kris', 'talos_ankle_seal', 'talos_brass_carapace'],
    mythicPoolIds: ['mythic_talos_theran_heart'],
  },
};

export const ENEMY_LOOT_TABLE_OVERRIDES: Record<string, EnemyLootTableOverride> = (() => {
  const merged: Record<string, EnemyLootTableOverride> = {};

  for (const [enemyId, loreEntry] of Object.entries(ENEMY_LORE_LOOT_TABLE_MAP)) {
    const manual = MANUAL_ENEMY_LOOT_TABLE_OVERRIDES[enemyId];
    if (manual) {
      merged[enemyId] = {
        ...manual,
        trophyPoolIds:
          manual.trophyPoolIds && manual.trophyPoolIds.length > 0
            ? manual.trophyPoolIds
            : loreEntry.trophyPoolIds.length > 0
              ? loreEntry.trophyPoolIds
              : undefined,
        ultraMythicPoolIds:
          manual.ultraMythicPoolIds && manual.ultraMythicPoolIds.length > 0
            ? manual.ultraMythicPoolIds
            : loreEntry.ultraMythicPoolIds.length > 0
              ? loreEntry.ultraMythicPoolIds
              : undefined,
        bonusMaterials: manual.bonusMaterials ?? loreEntry.bonusMaterials,
      };
    } else {
      merged[enemyId] = {
        enemyId,
        ...(loreEntry.tierHint === 'event_mob' ? { tierOverride: 'event_mob' as const } : {}),
        ...(loreEntry.normalPoolIds.length > 0 ? { normalPoolIds: loreEntry.normalPoolIds } : {}),
        ...(loreEntry.trophyPoolIds.length > 0 ? { trophyPoolIds: loreEntry.trophyPoolIds } : {}),
        ...(loreEntry.mythicPoolIds.length > 0 ? { mythicPoolIds: loreEntry.mythicPoolIds } : {}),
        ...(loreEntry.ultraMythicPoolIds.length > 0
          ? { ultraMythicPoolIds: loreEntry.ultraMythicPoolIds }
          : {}),
        bonusMaterials: loreEntry.bonusMaterials,
        ...(loreEntry.bonusTokens ? { bonusTokens: loreEntry.bonusTokens } : {}),
        augmentMobCatalog: loreEntry.augmentMobCatalog,
      };
    }
  }

  // Ensure any manual override whose enemyId was not scanned is still preserved verbatim
  for (const [enemyId, manual] of Object.entries(MANUAL_ENEMY_LOOT_TABLE_OVERRIDES)) {
    if (!merged[enemyId]) {
      merged[enemyId] = manual;
    }
  }

  return merged;
})();

export const ZONE_LOOT_TABLE_OVERRIDES: Partial<Record<BiomeId, ZoneLootTableOverride>> = {
  scandinavia: {
    biome: 'scandinavia',
    extraNormalPoolIds: RIME_BRUISER_COMPONENTS,
  },
  greenland: {
    biome: 'greenland',
    extraNormalPoolIds: RIME_BRUISER_COMPONENTS,
  },
  ancient_greece: {
    biome: 'ancient_greece',
    bonusMaterials: { peak_crystal_dust: 1 },
  },
};

export const EVENT_LOOT_TABLE_OVERRIDES: Record<string, EventLootTableOverride> = {
  midwinter: {
    eventId: 'midwinter',
    normalPoolIds: [...MIDWINTER_RELIC_DROP_POOL, ...YULE_GOLIATH_SIGNATURE_DROP_POOL],
  },
  spring_equinox: {
    eventId: 'spring_equinox',
    normalPoolIds: ['seasonal_spring_thornblade', 'event_aether_pendulum_amulet', 'event_comet_scale_brigandine'],
  },
  midsummer_solstice: {
    eventId: 'midsummer_solstice',
    normalPoolIds: ['seasonal_midsummer_sunspear', 'event_solar_zenith_crown', 'event_sunstone_aegis_buckler'],
  },
  harvest_eclipse: {
    eventId: 'harvest_eclipse',
    normalPoolIds: ['seasonal_harvest_scythe', 'event_crimson_eclipse_greatsword', 'event_eclipse_sovereign_shroud'],
  },
};

// =============================================================================
// 3. ENEMY TIER CLASSIFICATION (UNIFYING REALM BOSSES & RAIDS)
// =============================================================================

const WORLD_EVENT_ENEMY_IDS = new Set<string>(WORLD_EVENTS.map((e) => e.enemyId));
const SEASONAL_BOSS_ENEMY_IDS = new Set<string>(
  SEASONAL_EVENTS.map((ev) => ev.bossEncounter.enemyId)
);
const SEASONAL_RAID_ENEMY_IDS = new Set<string>(
  SEASONAL_EVENTS.map((ev) => ev.raidEncounter.enemyId)
);
const RAID_BOSS_ID_SET = new Set<string>(Object.keys(RAID_BOSSES));

export interface EncounterLootContext {
  enemyId: string;
  entityId?: string;
  packId?: string;
  worldEventId?: string;
  enemyTier: number;
  isBoss: boolean;
  isRaid?: boolean;
  isRealmBoss?: boolean;
  isWorldEvent?: boolean;
  isSeasonalEncounter?: boolean;
  seasonalEventId?: string;
  isRimeTouched?: boolean;
  seasonalRelicDropPool?: string[];
  worldEventCurrencyReward?: number;
  seasonalCurrencyReward?: number;
  isBossRuneSpawn?: boolean;
  isDungeonEncounter?: boolean;
  dungeonWave?: number;
  dungeonTheme?: string;
  raidIntensity?: RaidIntensity;
  dropBiome?: BiomeId;
  heroArchetype?: ArchetypeId;
  ascensionId?: ClassAscensionId | null;
  ownedTemplateIds?: ReadonlySet<string>;
  excludeMythic?: boolean;
  /** Optional explicit override for tier classification */
  tierOverride?: EnemyLootTier;
  /** Optional explicit minimum rarity floor override for primary slot(s) */
  primarySlotMinRarityOverride?: DropRarityTier;
  /** Optional extra guaranteed or bonus item rolls (e.g., Damage-Push brackets or Ascended Tier 12) */
  extraItemRolls?: number;
  /** Optional deterministic RNG for testing */
  rng?: () => number;
  now?: number;
}

export function isDynamicOverworldEventEntity(ctx: {
  entityId?: string;
  packId?: string;
  worldEventId?: string;
  seasonalEventId?: string;
  isRimeTouched?: boolean;
}): boolean {
  if (ctx.seasonalEventId || ctx.isRimeTouched) return false;
  if (ctx.entityId?.startsWith('live-ev-') || ctx.packId?.startsWith('live-event-')) {
    return true;
  }
  if (ctx.worldEventId && !ctx.worldEventId.startsWith('we_')) {
    return true;
  }
  return false;
}

export function isTrueEventEntity(ctx: {
  enemyId: string;
  entityId?: string;
  packId?: string;
  worldEventId?: string;
  isRaid?: boolean;
  isWorldEvent?: boolean;
  isSeasonalEncounter?: boolean;
  seasonalEventId?: string;
  isRimeTouched?: boolean;
}): boolean {
  if (isDynamicOverworldEventEntity(ctx)) return false;
  if (ctx.isRaid) return true;
  if (
    ctx.isSeasonalEncounter ||
    Boolean(ctx.seasonalEventId) ||
    Boolean(ctx.isRimeTouched) ||
    Boolean(ctx.entityId?.startsWith('seasonal-')) ||
    Boolean(ctx.entityId?.startsWith('midwinter-'))
  ) {
    return true;
  }
  if (ctx.isWorldEvent && (!ctx.worldEventId || ctx.worldEventId.startsWith('we_'))) {
    return true;
  }
  return WORLD_EVENT_ENEMY_IDS.has(ctx.enemyId) || SEASONAL_BOSS_ENEMY_IDS.has(ctx.enemyId);
}

export function computeEncounterAetherMarks(ctx: {
  enemyId: string;
  entityId?: string;
  packId?: string;
  worldEventId?: string;
  enemyTier: number;
  isBoss?: boolean;
  isRaid?: boolean;
  isWorldEvent?: boolean;
  isSeasonalEncounter?: boolean;
  seasonalEventId?: string;
  isRimeTouched?: boolean;
  worldEventCurrencyReward?: number;
  raidIntensity?: RaidIntensity;
}): number {
  if (isDynamicOverworldEventEntity(ctx)) return 0;

  const isSeasonal = Boolean(
    ctx.isSeasonalEncounter ||
      ctx.seasonalEventId ||
      ctx.isRimeTouched ||
      ctx.entityId?.startsWith('seasonal-') ||
      ctx.entityId?.startsWith('midwinter-')
  );
  if (isSeasonal) {
    if (typeof ctx.worldEventCurrencyReward === 'number' && ctx.worldEventCurrencyReward > 0) {
      return ctx.worldEventCurrencyReward;
    }
    return ctx.isBoss ? 16 : 4;
  }

  const isCelestialWorldEvent = Boolean(
    ctx.isWorldEvent && (!ctx.worldEventId || ctx.worldEventId.startsWith('we_'))
  );
  if (isCelestialWorldEvent) {
    return typeof ctx.worldEventCurrencyReward === 'number' && ctx.worldEventCurrencyReward > 0
      ? ctx.worldEventCurrencyReward
      : 25;
  }

  if (ctx.isRaid) {
    return computeRaidWorldEventMarks(Math.max(5, ctx.enemyTier), ctx.raidIntensity ?? 'standard');
  }

  return 0;
}

export function classifyEnemyLootTier(ctx: EncounterLootContext): EnemyLootTier {
  if (ctx.tierOverride) return ctx.tierOverride;

  const override = ENEMY_LOOT_TABLE_OVERRIDES[ctx.enemyId];
  const isDynamicOverworld = isDynamicOverworldEventEntity(ctx);
  const isEventContext =
    !isDynamicOverworld &&
    Boolean(
      ctx.isWorldEvent ||
        ctx.isSeasonalEncounter ||
        ctx.seasonalEventId ||
        ctx.isRimeTouched
    );
  const isEventRaid =
    Boolean(ctx.isRaid) &&
    (isEventContext ||
      (Boolean(ctx.seasonalEventId) && SEASONAL_RAID_ENEMY_IDS.has(ctx.enemyId)));

  if (isEventRaid) {
    return 'event_raid';
  }

  // Respect explicit enemy tier overrides (e.g. yule_goliath -> 'boss', rime_bruiser -> 'monster', hades -> 'realm_boss_or_raid')
  if (override?.tierOverride) {
    return override.tierOverride;
  }

  // Unified Realm Bosses / Raids tier:
  // Both Realm Bosses (Immortal Realm Gods & Hades) and Raid Bosses resolve here.
  if (
    ctx.isRaid ||
    ctx.isRealmBoss ||
    isImmortalEnemyId(ctx.enemyId) ||
    RAID_BOSS_ID_SET.has(ctx.enemyId) ||
    ctx.enemyId === 'hades_underworld_boss'
  ) {
    return 'realm_boss_or_raid';
  }

  // Event Bosses (World Event bosses & Seasonal Event bosses)
  if (
    ctx.isBoss &&
    (isEventContext ||
      WORLD_EVENT_ENEMY_IDS.has(ctx.enemyId) ||
      SEASONAL_BOSS_ENEMY_IDS.has(ctx.enemyId))
  ) {
    return 'event_boss';
  }

  // Standard Bosses (Zone/Encounter bosses, Dungeon bosses, Mini-Bosses)
  if (ctx.isBoss) {
    return 'boss';
  }

  // Event Mobs (Non-boss event roamers — e.g. Rime-Touched roamers)
  if (
    isEventContext ||
    (MIDWINTER_RIME_ENEMY_IDS.has(ctx.enemyId) && ctx.enemyId !== 'rime_bruiser')
  ) {
    return 'event_mob';
  }

  return 'monster';
}

// =============================================================================
// 4. PER-ENCOUNTER DROP POOL RESOLUTION & GRACEFUL STEP-DOWN FALLBACK
// =============================================================================

export interface ResolvedEncounterDropPools {
  normalPool: LootItemTemplate[];
  trophyPool: LootItemTemplate[];
  /** STRICTLY this encounter's own themed Mythics (never global fallback!) */
  mythicPool: LootItemTemplate[];
  /** STRICTLY this encounter's own themed Ultra-Mythics (never global fallback!) */
  ultraMythicPool: LootItemTemplate[];
}

export interface UnifiedLootResolverDeps {
  allTemplates: LootItemTemplate[];
  templateMap: Record<string, LootItemTemplate>;
  mobLootTables: Record<string, string[]>;
  raidGearPool: LootItemTemplate[];
  tier6To10Pool: LootItemTemplate[];
  dungeonGearPool?: LootItemTemplate[];
  isItemUsableByClass: (
    tpl: LootItemTemplate,
    archetype: ArchetypeId,
    ascensionId?: ClassAscensionId | null
  ) => boolean;
  hasNativeClassAffinity: (
    tpl: LootItemTemplate,
    archetype: ArchetypeId,
    ascensionId?: ClassAscensionId | null
  ) => boolean;
}

function dedupeTemplates(list: LootItemTemplate[]): LootItemTemplate[] {
  const seen = new Set<string>();
  const out: LootItemTemplate[] = [];
  for (const t of list) {
    if (!seen.has(t.templateId)) {
      seen.add(t.templateId);
      out.push(t);
    }
  }
  return out;
}

export function resolveEncounterDropPools(
  ctx: EncounterLootContext,
  tier: EnemyLootTier,
  deps: UnifiedLootResolverDeps
): ResolvedEncounterDropPools {
  const { enemyId, enemyTier } = ctx;
  const override = ENEMY_LOOT_TABLE_OVERRIDES[enemyId];
  const zoneOverride = ctx.dropBiome ? ZONE_LOOT_TABLE_OVERRIDES[ctx.dropBiome] : undefined;
  const eventOverride = ctx.seasonalEventId
    ? EVENT_LOOT_TABLE_OVERRIDES[ctx.seasonalEventId]
    : undefined;
  const clampedTier = Math.max(1, Math.min(10, Math.round(enemyTier || 1)));

  const resolveIds = (ids?: string[]): LootItemTemplate[] =>
    (ids ?? [])
      .map((id) => deps.templateMap[id])
      .filter((t): t is LootItemTemplate => Boolean(t));

  // --- 1. Strictly Encounter-Owned Themed Mythic & Ultra-Mythic Pools ---
  const mythicCandidates: LootItemTemplate[] = [];
  const ultraCandidates: LootItemTemplate[] = [];

  // 1a. Realm Bosses (Immortals) bespoke bundle
  if (isImmortalEnemyId(enemyId)) {
    const bundle = getImmortalLootBundle(enemyId as ImmortalId);
    mythicCandidates.push(...bundle.mythics);
    if (bundle.ultra) ultraCandidates.push(bundle.ultra);
  }

  // 1b. Explicit enemy table override
  if (override?.mythicPoolIds) {
    mythicCandidates.push(
      ...resolveIds(override.mythicPoolIds).filter((t) => t.rarity === 'Mythic' && !t.isUltraMythic)
    );
  }
  if (override?.ultraMythicPoolIds) {
    ultraCandidates.push(
      ...resolveIds(override.ultraMythicPoolIds).filter(
        (t) => t.rarity === 'Mythic' && Boolean(t.isUltraMythic)
      )
    );
  }

  // 1c. Pantheon Raid boss themed slice
  const raidSlice = PANTHEON_RAID_THEMED_POOLS[enemyId];
  if (raidSlice) {
    mythicCandidates.push(
      ...resolveIds(raidSlice.mythicPoolIds).filter((t) => t.rarity === 'Mythic' && !t.isUltraMythic)
    );
    ultraCandidates.push(
      ...resolveIds(raidSlice.ultraMythicPoolIds).filter(
        (t) => t.rarity === 'Mythic' && Boolean(t.isUltraMythic)
      )
    );
  }

  // 1d. Any template explicitly tagged to this exact enemyId via sourceEnemyIds / bossDropOnly / raidBossId
  for (const tpl of deps.allTemplates) {
    if (tpl.rarity !== 'Mythic') continue;
    const belongsToEnemy =
      tpl.bossDropOnly?.bossId === enemyId ||
      tpl.raidBossId === enemyId ||
      Boolean(tpl.sourceEnemyIds?.includes(enemyId));
    if (!belongsToEnemy) continue;
    if (tpl.isUltraMythic) {
      ultraCandidates.push(tpl);
    } else {
      mythicCandidates.push(tpl);
    }
  }

  // Strictly enforce tier gates even on resolved pools:
  // - Monsters & Event Mobs NEVER have Mythic or Ultra-Mythic pools
  // - Bosses & Event Bosses NEVER have Ultra-Mythic pools
  const maxRarity = UNIFIED_TIER_LOOT_TABLES[tier].maxRarity;
  const maxRank = getDropRarityRank(maxRarity);
  const mythicPool = maxRank >= 5 && !ctx.excludeMythic ? dedupeTemplates(mythicCandidates) : [];
  const ultraMythicPool =
    maxRank >= 6 && !ctx.excludeMythic ? dedupeTemplates(ultraCandidates) : [];

  // --- 2. Normal (White..Red) & Trophy Pools ---
  const normalCandidates: LootItemTemplate[] = [];
  const trophyPool = dedupeTemplates(
    resolveIds(override?.trophyPoolIds).filter((t) => t.rarity !== 'Mythic')
  );

  // Realm Bosses (Immortals) bespoke normal gear
  if (isImmortalEnemyId(enemyId)) {
    const bundle = getImmortalLootBundle(enemyId as ImmortalId);
    normalCandidates.push(...bundle.normalGear.filter((t) => t.rarity !== 'Mythic'));
  }

  // Explicit enemy normal pool override
  if (override?.normalPoolIds && override.normalPoolIds.length > 0) {
    normalCandidates.push(
      ...resolveIds(override.normalPoolIds).filter((t) => t.rarity !== 'Mythic')
    );
  }

  // Explicit seasonal relic drop pool attached to encounter
  if (ctx.seasonalRelicDropPool && ctx.seasonalRelicDropPool.length > 0) {
    normalCandidates.push(
      ...resolveIds(ctx.seasonalRelicDropPool).filter((t) => t.rarity !== 'Mythic')
    );
  }

  // Raid gear pool for Pantheon Raid bosses (boss-specific first, then tier-matched)
  if (tier === 'realm_boss_or_raid' && !isImmortalEnemyId(enemyId)) {
    const bossSpecificRaid = deps.raidGearPool.filter(
      (t) => t.raidBossId === enemyId && t.rarity !== 'Mythic'
    );
    const exactTierRaid = deps.raidGearPool.filter(
      (t) => (t.minTier ?? 5) === Math.max(5, clampedTier) && t.rarity !== 'Mythic'
    );
    const tierEligibleRaid = deps.raidGearPool.filter(
      (t) => (t.minTier ?? 5) <= Math.max(5, clampedTier) && t.rarity !== 'Mythic'
    );
    if (bossSpecificRaid.length > 0) {
      normalCandidates.push(...bossSpecificRaid);
    } else if (exactTierRaid.length > 0) {
      normalCandidates.push(...exactTierRaid);
    } else if (tierEligibleRaid.length > 0) {
      normalCandidates.push(...tierEligibleRaid);
    }
  }

  // Dungeon gear pool when inside a dungeon encounter
  if (ctx.isDungeonEncounter && deps.dungeonGearPool && deps.dungeonGearPool.length > 0) {
    const themeMatched = ctx.dungeonTheme
      ? deps.dungeonGearPool.filter(
          (t) => t.dungeonTheme === ctx.dungeonTheme && (t.minTier ?? 1) <= clampedTier
        )
      : [];
    const tierMatched = deps.dungeonGearPool.filter((t) => (t.minTier ?? 1) <= clampedTier);
    normalCandidates.push(
      ...(themeMatched.length > 0 ? themeMatched : tierMatched).filter((t) => t.rarity !== 'Mythic')
    );
  }

  // Mob-specific catalog loot table (MOB_LOOT_TABLES[enemyId])
  const mobCatalogIds = deps.mobLootTables[enemyId] ?? [];
  if (mobCatalogIds.length > 0 && (normalCandidates.length === 0 || override?.augmentMobCatalog)) {
    const mobTemplates = resolveIds(mobCatalogIds).filter(
      (t) => t.rarity !== 'Mythic' && (t.minTier ?? 1) <= clampedTier
    );
    normalCandidates.push(...mobTemplates);
  }

  // Event & Zone supplemental normal items if this is an event encounter or pool is still sparse
  if ((tier === 'event_mob' || tier === 'event_boss' || tier === 'event_raid') && eventOverride) {
    normalCandidates.push(
      ...resolveIds(eventOverride.normalPoolIds).filter((t) => t.rarity !== 'Mythic')
    );
  }
  if (normalCandidates.length === 0 && zoneOverride?.extraNormalPoolIds) {
    normalCandidates.push(
      ...resolveIds(zoneOverride.extraNormalPoolIds).filter((t) => t.rarity !== 'Mythic')
    );
  }

  // High-tier general pool supplement for standard non-bespoke monsters/bosses (T6+)
  const hasBespokeNormalPool =
    isImmortalEnemyId(enemyId) ||
    Boolean(override?.normalPoolIds && override.normalPoolIds.length > 0) ||
    Boolean(ctx.isDungeonEncounter);
  if (!hasBespokeNormalPool && clampedTier >= 6 && tier !== 'realm_boss_or_raid') {
    const t6Eligible = deps.tier6To10Pool.filter(
      (t) => t.rarity !== 'Mythic' && (t.minTier ?? 1) <= clampedTier
    );
    normalCandidates.push(...t6Eligible);
  }

  // Safe baseline fallback so no encounter ever produces an empty normal pool
  if (normalCandidates.length === 0) {
    const fallback = deps.allTemplates.filter(
      (t) =>
        t.rarity !== 'Mythic' &&
        !t.isRaidGear &&
        !t.isDungeonGear &&
        !t.isWorldEventGear &&
        (t.minTier ?? 1) <= clampedTier
    );
    normalCandidates.push(...(fallback.length > 0 ? fallback : deps.allTemplates.filter((t) => t.rarity !== 'Mythic')));
  }

  return {
    normalPool: dedupeTemplates(normalCandidates),
    trophyPool,
    mythicPool,
    ultraMythicPool,
  };
}

export interface SelectedEncounterDrop {
  template: LootItemTemplate;
  rolledRarity: DropRarityTier;
  resolvedRarity: DropRarityTier;
  steppedDown: boolean;
}

/**
 * Selects a single item strictly from the encounter's own drop pools for the
 * rolled cascade rarity. If the encounter has no themed Ultra-Mythic or Mythic
 * items for a rolled tier, gracefully steps down to the highest eligible rarity
 * that has items in this enemy's drop table so no invalid or unthemed item drops.
 */
export function selectItemWithStepDownFallback(
  rolledRarity: DropRarityTier,
  pools: ResolvedEncounterDropPools,
  options: {
    usedTemplateIds: ReadonlySet<string>;
    ownedTemplateIds?: ReadonlySet<string>;
    heroArchetype?: ArchetypeId;
    ascensionId?: ClassAscensionId | null;
    preferHeroClass: boolean;
    preferUnowned?: boolean;
    forceTrophyPool?: boolean;
    isItemUsableByClass: UnifiedLootResolverDeps['isItemUsableByClass'];
    hasNativeClassAffinity: UnifiedLootResolverDeps['hasNativeClassAffinity'];
    rng: () => number;
  }
): SelectedEncounterDrop | null {
  const {
    usedTemplateIds,
    ownedTemplateIds,
    heroArchetype,
    ascensionId,
    preferHeroClass,
    preferUnowned,
    forceTrophyPool,
    isItemUsableByClass,
    hasNativeClassAffinity,
    rng,
  } = options;

  const pickCandidate = (
    candidates: LootItemTemplate[],
    strictClassOnly: boolean
  ): LootItemTemplate | null => {
    if (candidates.length === 0) return null;
    const unpicked = candidates.filter((t) => !usedTemplateIds.has(t.templateId));
    let working = unpicked.length > 0 ? unpicked : candidates;

    if (preferUnowned && ownedTemplateIds && ownedTemplateIds.size > 0) {
      const unowned = working.filter((t) => !ownedTemplateIds.has(t.templateId));
      if (unowned.length > 0) working = unowned;
    }

    if (heroArchetype) {
      if (strictClassOnly) {
        const usable = working.filter((t) => isItemUsableByClass(t, heroArchetype, ascensionId));
        if (usable.length > 0) working = usable;
      } else if (preferHeroClass && rng() < 0.72) {
        const native = working.filter((t) => hasNativeClassAffinity(t, heroArchetype, ascensionId));
        if (native.length > 0) {
          working = native;
        } else {
          const usable = working.filter((t) => isItemUsableByClass(t, heroArchetype, ascensionId));
          if (usable.length > 0) working = usable;
        }
      }
    }

    return working[Math.floor(rng() * working.length)] ?? null;
  };

  // Start at rolledRarity and step down cleanly until a valid encounter-owned pool exists
  const startRank = getDropRarityRank(rolledRarity);
  for (let rank = startRank; rank >= 0; rank--) {
    const candidateTier = DROP_RARITY_ORDER[rank];

    if (candidateTier === 'ultra_mythic') {
      const availableUltras = pools.ultraMythicPool.filter(
        (t) => !usedTemplateIds.has(t.templateId)
      );
      if (!forceTrophyPool && availableUltras.length > 0) {
        const picked = pickCandidate(availableUltras, true);
        if (picked) {
          return {
            template: picked,
            rolledRarity,
            resolvedRarity: 'ultra_mythic',
            steppedDown: rank < startRank,
          };
        }
      }
      // Graceful step-down from Ultra-Mythic -> Mythic
      continue;
    }

    if (candidateTier === 'mythic') {
      const availableMythics = pools.mythicPool.filter(
        (t) => !usedTemplateIds.has(t.templateId)
      );
      if (!forceTrophyPool && availableMythics.length > 0) {
        const picked = pickCandidate(availableMythics, true);
        if (picked) {
          return {
            template: picked,
            rolledRarity,
            resolvedRarity: 'mythic',
            steppedDown: rank < startRank,
          };
        }
      }
      // Graceful step-down from Mythic -> Red
      continue;
    }

    // Standard rarities: red -> purple -> blue -> green -> white
    const basePool =
      forceTrophyPool && pools.trophyPool.length > 0 ? pools.trophyPool : pools.normalPool;
    if (basePool.length === 0) continue;

    const picked = pickCandidate(basePool, false);
    if (picked) {
      return {
        template: picked,
        rolledRarity,
        resolvedRarity: candidateTier,
        steppedDown: rank < startRank,
      };
    }
  }

  return null;
}

// =============================================================================
// 5. SINGLE UNIFIED LOOT RESOLUTION HANDLER
// =============================================================================

export interface UnifiedConsumableDrops {
  healthPotions: number;
  manaPotions: number;
  energyPotions: number;
  cleansingPotions?: number;
  torches?: number;
  viewDistancePotions?: number;
  bossRunes?: number;
  raidRunes?: number;
  /** Direct crafting / upgrade / essence materials rolled by the unified loot pipeline */
  craftingMaterials?: Partial<Record<SalvageMaterialId, number>>;
  /** Scarce 5-part Spell & Skill Forging components dropped in the world */
  spellCraftParts?: Partial<Record<SpellCraftPartId, number>>;
  /** Resolved unified loot tier label for display & logging */
  lootTier?: EnemyLootTier;
}

export interface UnifiedLootRollAuditEntry {
  slotKind: 'primary' | 'secondary' | 'bonus' | 'trophy';
  rolledRarity: DropRarityTier;
  resolvedRarity: DropRarityTier;
  steppedDown: boolean;
  templateId: string;
}

export interface UnifiedLootResolution {
  tier: EnemyLootTier;
  tierLabel: string;
  enemyId: string;
  items: LootItemInstance[];
  consumables: UnifiedConsumableDrops;
  craftingMaterials: Partial<Record<SalvageMaterialId, number>>;
  tokens: {
    worldEventMarks: number;
    seasonalCurrency: number;
    stygianShards: number;
  };
  rollsSummary: UnifiedLootRollAuditEntry[];
  preservesEventMobOnDefeat: boolean;
}

function buildLootInstance(
  selection: SelectedEncounterDrop,
  slotIdx: number,
  ctx: EncounterLootContext,
  rng: () => number,
  now: number
): LootItemInstance {
  const { rarity, isUltraMythic } = toPangaeaLootRarity(selection.resolvedRarity);
  const effectiveRarity: LootRarity = selection.template.rarity === 'Mythic' ? 'Mythic' : rarity;
  const effectiveUltra = Boolean(isUltraMythic || selection.template.isUltraMythic);
  const prefix = effectiveUltra
    ? 'ultra-mythic'
    : effectiveRarity === 'Mythic'
      ? 'mythic'
      : 'drop';
  const instanceId = `${prefix}-${now}-${slotIdx}-${Math.floor(rng() * 1e6).toString(36)}`;
  const clampedTier = Math.max(1, Math.min(10, Math.round(ctx.enemyTier || 1)));

  return {
    instanceId,
    templateId: selection.template.templateId,
    rarity: effectiveRarity,
    rarityRollPct: effectiveRarity === 'Mythic' ? 800 : rollRarityRollPct(effectiveRarity),
    dropBiome: ctx.dropBiome ?? selection.template.biome,
    affixes: effectiveUltra
      ? undefined
      : rollProceduralAffixesForItem(selection.template, effectiveRarity, clampedTier, instanceId),
    acquiredAtTurnOrTime: now + slotIdx,
  };
}

function rollUnifiedMaterials(
  tierCfg: TierLootTableConfig,
  ctx: EncounterLootContext,
  override: EnemyLootTableOverride | undefined,
  rng: () => number
): Partial<Record<SalvageMaterialId, number>> {
  const biome: BiomeId = ctx.dropBiome ?? 'europe';
  const [primaryMat, secondaryMat] = getSalvageMaterialsForBiome(biome);
  const out: Partial<Record<SalvageMaterialId, number>> = {};

  const addMat = (id: SalvageMaterialId, qty: number) => {
    if (qty <= 0) return;
    out[id] = (out[id] ?? 0) + qty;
  };

  const scaleFactor = ctx.isBossRuneSpawn ? 0.5 : 1;
  const guaranteedBiome = Math.floor(tierCfg.materials.guaranteedBiomeMaterials * scaleFactor);
  for (let i = 0; i < guaranteedBiome; i++) {
    addMat(i % 2 === 0 ? primaryMat : secondaryMat, 1);
  }
  if (rng() < tierCfg.materials.bonusBiomeMaterialChance * scaleFactor) {
    addMat(rng() < 0.6 ? primaryMat : secondaryMat, 1);
  }

  const guaranteedVoid = Math.floor(tierCfg.materials.guaranteedVoidFragments * scaleFactor);
  if (guaranteedVoid > 0) {
    addMat('void_star_fragments', guaranteedVoid);
  }
  if (rng() < tierCfg.materials.bonusVoidFragmentChance * scaleFactor) {
    addMat('void_star_fragments', 1);
  }

  if (override?.bonusMaterials) {
    for (const [mId, qty] of Object.entries(override.bonusMaterials)) {
      if (typeof qty === 'number' && qty > 0) {
        addMat(mId as SalvageMaterialId, qty);
      }
    }
  }

  const zoneOverride = ctx.dropBiome ? ZONE_LOOT_TABLE_OVERRIDES[ctx.dropBiome] : undefined;
  if (zoneOverride?.bonusMaterials && (tierCfg.tier === 'boss' || tierCfg.tier === 'realm_boss_or_raid')) {
    for (const [mId, qty] of Object.entries(zoneOverride.bonusMaterials)) {
      if (typeof qty === 'number' && qty > 0) {
        addMat(mId as SalvageMaterialId, qty);
      }
    }
  }

  return out;
}

function rollUnifiedConsumablesForTier(
  tier: EnemyLootTier,
  enemyTier: number,
  isBossRuneSpawn: boolean,
  craftingMaterials: Partial<Record<SalvageMaterialId, number>>,
  rng: () => number
): UnifiedConsumableDrops {
  const isRaidLike = tier === 'realm_boss_or_raid' || tier === 'event_raid';
  const isBossLike = tier === 'boss' || tier === 'event_boss' || isRaidLike;
  const raidDrop = isBossRuneSpawn ? null : rollRaidConsumableDrop(enemyTier, isBossLike, isRaidLike);

  if (isRaidLike) {
    return {
      healthPotions: 3,
      manaPotions: 4,
      energyPotions: 0,
      cleansingPotions: 2,
      torches: 1,
      viewDistancePotions: 1,
      bossRunes: 1,
      raidRunes: raidDrop?.count ?? 1,
      craftingMaterials,
      lootTier: tier,
    };
  }

  if (isBossLike) {
    if (isBossRuneSpawn) {
      return {
        healthPotions: 1,
        manaPotions: rng() < 0.75 ? 1 : 0,
        energyPotions: 0,
        cleansingPotions: rng() < 0.5 ? 1 : 0,
        torches: rng() < 0.4 ? 1 : 0,
        viewDistancePotions: rng() < 0.25 ? 1 : 0,
        craftingMaterials,
        lootTier: tier,
      };
    }
    return {
      healthPotions: 2,
      manaPotions: 2,
      energyPotions: 0,
      cleansingPotions: 1 + (rng() < 0.45 ? 1 : 0),
      torches: rng() < 0.65 ? 1 : 0,
      viewDistancePotions: rng() < 0.45 ? 1 : 0,
      bossRunes: rng() < 0.4 ? 1 : 0,
      raidRunes: raidDrop?.count ?? (enemyTier >= 4 && rng() < 0.35 ? 1 : 0),
      craftingMaterials,
      lootTier: tier,
    };
  }

  let healthPotions = 0;
  let manaPotions = 0;
  let cleansingPotions = 0;
  let torches = 0;
  let viewDistancePotions = 0;
  let bossRunes = 0;
  const raidRunes = raidDrop?.count ?? 0;

  const primaryRoll = rng();
  if (primaryRoll < 0.42) healthPotions += 1;
  else if (primaryRoll < 0.84) manaPotions += 1;
  else cleansingPotions += 1;

  const bonusChance = Math.min(0.75, 0.4 + enemyTier * 0.04);
  if (rng() < bonusChance) {
    const secondaryRoll = rng();
    if (secondaryRoll < 0.28) healthPotions += 1;
    else if (secondaryRoll < 0.66) manaPotions += 1;
    else if (secondaryRoll < 0.84) cleansingPotions += 1;
    else if (secondaryRoll < 0.94) torches += 1;
    else viewDistancePotions += 1;
  }

  if (rng() < Math.min(0.18, 0.08 + enemyTier * 0.01)) {
    bossRunes += 1;
  }

  return {
    healthPotions,
    manaPotions,
    energyPotions: 0,
    ...(cleansingPotions > 0 ? { cleansingPotions } : {}),
    ...(torches > 0 ? { torches } : {}),
    ...(viewDistancePotions > 0 ? { viewDistancePotions } : {}),
    ...(bossRunes > 0 ? { bossRunes } : {}),
    ...(raidRunes > 0 ? { raidRunes } : {}),
    craftingMaterials,
    lootTier: tier,
  };
}

/**
 * Single unified loot resolution handler for all 6 enemy categories in Pangaea RPG.
 *
 * Enforces:
 * - Unified Realm Bosses / Raids tier (2–3 guaranteed items + tokens + materials + Mythic/Ultra-Mythic eligibility)
 * - Exact top-down rarity cascade (1/4000 Ultra Mythic, 1/1000 Mythic, 1/200 Red, 1/50 Purple, 1/15 Blue, 1/7 Green, White remainder)
 * - Strict tier-gating on Mythic (Bosses+) and Ultra Mythic (Raids+)
 * - Strict per-encounter themed Mythic & Ultra-Mythic drop tables with graceful step-down fallback
 * - Event mob persistence signaling
 */
export function resolveUnifiedEncounterLoot(
  ctx: EncounterLootContext,
  deps: UnifiedLootResolverDeps
): UnifiedLootResolution {
  const rng = ctx.rng ?? Math.random;
  const now = ctx.now ?? Date.now();
  const tier = classifyEnemyLootTier(ctx);
  const tierCfg = UNIFIED_TIER_LOOT_TABLES[tier];
  const override = ENEMY_LOOT_TABLE_OVERRIDES[ctx.enemyId];
  const pools = resolveEncounterDropPools(ctx, tier, deps);

  // Determine effective max rarity (respecting excludeMythic e.g. Boss Rune spawns / treasure chests)
  const effectiveMaxRarity: DropRarityTier = ctx.excludeMythic
    ? getDropRarityRank(tierCfg.maxRarity) > getDropRarityRank('red')
      ? 'red'
      : tierCfg.maxRarity
    : tierCfg.maxRarity;

  // Configurable primary slot minimum rarity floor (e.g. Hardened/Mythic raids raise primary floor to Purple)
  let primaryMinRarity: DropRarityTier =
    ctx.primarySlotMinRarityOverride ??
    override?.primarySlotMinRarity ??
    tierCfg.primarySlotMinRarity;
  if (
    (tier === 'realm_boss_or_raid' || tier === 'event_raid') &&
    (ctx.raidIntensity === 'hardened' || ctx.raidIntensity === 'mythic') &&
    getDropRarityRank(primaryMinRarity) < getDropRarityRank('purple')
  ) {
    primaryMinRarity = 'purple';
  }
  const secondaryMinRarity: DropRarityTier = tierCfg.secondarySlotMinRarity;

  // Determine total item roll slots per unified tier spec
  let guaranteedRolls = override?.guaranteedItemRolls ?? tierCfg.guaranteedItemRolls;
  let bonusChance = override?.bonusItemRollChance ?? tierCfg.bonusItemRollChance;

  if (tier === 'realm_boss_or_raid' || tier === 'event_raid') {
    const raidCfg = ctx.raidIntensity ? getRaidIntensityConfig(ctx.raidIntensity) : null;
    if (raidCfg) {
      guaranteedRolls = Math.max(guaranteedRolls, Math.min(3, raidCfg.guaranteedDrops));
      bonusChance = Math.max(bonusChance, raidCfg.extraDropChance);
    }
    if (ctx.enemyTier >= 12) {
      guaranteedRolls = Math.min(3, guaranteedRolls + 1);
    }
  } else if (tier === 'boss' && ctx.isBossRuneSpawn) {
    bonusChance = Math.min(bonusChance, 0.35);
  } else if (tier === 'monster') {
    bonusChance = Math.min(0.64, bonusChance + Math.max(0, ctx.enemyTier - 1) * 0.012);
  }

  const slotPlan: Array<{
    slotKind: 'primary' | 'secondary' | 'bonus' | 'trophy';
    minFloor: DropRarityTier;
    preferHeroClass: boolean;
    preferUnowned: boolean;
    forceTrophyPool: boolean;
  }> = [];

  for (let i = 0; i < guaranteedRolls; i++) {
    const isTrophySlot =
      pools.trophyPool.length > 0 && guaranteedRolls >= 2 && i === guaranteedRolls - 1;
    slotPlan.push({
      slotKind: isTrophySlot ? 'trophy' : i === 0 ? 'primary' : 'secondary',
      minFloor: i === 0 ? primaryMinRarity : secondaryMinRarity,
      preferHeroClass: i === 0,
      preferUnowned:
        ctx.enemyId === 'yule_goliath' ||
        tier === 'event_boss' ||
        tier === 'event_raid' ||
        isImmortalEnemyId(ctx.enemyId),
      forceTrophyPool: isTrophySlot,
    });
  }

  if (rng() < bonusChance) {
    const isFirstItem = slotPlan.length === 0;
    slotPlan.push({
      slotKind: isFirstItem ? 'primary' : 'bonus',
      minFloor: isFirstItem ? primaryMinRarity : secondaryMinRarity,
      preferHeroClass: isFirstItem,
      preferUnowned: tier === 'event_boss' || tier === 'event_raid',
      forceTrophyPool: false,
    });
  }

  const extraRolls = Math.max(0, Math.floor(ctx.extraItemRolls ?? 0));
  for (let i = 0; i < extraRolls; i++) {
    slotPlan.push({
      slotKind: 'bonus',
      minFloor: secondaryMinRarity,
      preferHeroClass: false,
      preferUnowned: false,
      forceTrophyPool: false,
    });
  }

  const items: LootItemInstance[] = [];
  const rollsSummary: UnifiedLootRollAuditEntry[] = [];
  const usedTemplateIds = new Set<string>();

  slotPlan.forEach((slot, idx) => {
    const rolledRarity = rollCascadeDropRarity(effectiveMaxRarity, slot.minFloor, rng);
    const selection = selectItemWithStepDownFallback(rolledRarity, pools, {
      usedTemplateIds,
      ownedTemplateIds: ctx.ownedTemplateIds,
      heroArchetype: ctx.heroArchetype,
      ascensionId: ctx.ascensionId,
      preferHeroClass: slot.preferHeroClass,
      preferUnowned: slot.preferUnowned,
      forceTrophyPool: slot.forceTrophyPool,
      isItemUsableByClass: deps.isItemUsableByClass,
      hasNativeClassAffinity: deps.hasNativeClassAffinity,
      rng,
    });

    if (!selection) return;
    usedTemplateIds.add(selection.template.templateId);

    items.push(buildLootInstance(selection, idx, ctx, rng, now));
    rollsSummary.push({
      slotKind: slot.slotKind,
      rolledRarity: selection.rolledRarity,
      resolvedRarity: selection.resolvedRarity,
      steppedDown: selection.steppedDown,
      templateId: selection.template.templateId,
    });
  });

  // Roll crafting / upgrade / essence materials & consumables
  const craftingMaterials = rollUnifiedMaterials(tierCfg, ctx, override, rng);
  const consumables = rollUnifiedConsumablesForTier(
    tier,
    ctx.enemyTier,
    Boolean(ctx.isBossRuneSpawn),
    craftingMaterials,
    rng
  );
  const spellCraftParts = rollSpellCraftPartDrops({
    enemyTier: ctx.enemyTier,
    isBoss: Boolean(ctx.isBoss),
    isRaid: Boolean(ctx.isRaid || ctx.isRealmBoss || tier === 'realm_boss_or_raid' || tier === 'event_raid'),
    isWorldEvent: Boolean(ctx.isWorldEvent || tier === 'event_mob' || tier === 'event_boss'),
    isDungeonEncounter: Boolean(ctx.isDungeonEncounter),
    dungeonWave: ctx.dungeonWave,
    isBossRuneSpawn: Boolean(ctx.isBossRuneSpawn),
    rng,
  });
  if (Object.keys(spellCraftParts).length > 0) {
    consumables.spellCraftParts = spellCraftParts;
  }

  const isDynamicOverworld = isDynamicOverworldEventEntity(ctx);
  // Resolve realm / raid / event tokens (Aether Marks strictly for seasonal event mobs/bosses, celestial world events, and raids)
  const worldEventMarks = computeEncounterAetherMarks({
    enemyId: ctx.enemyId,
    entityId: ctx.entityId,
    packId: ctx.packId,
    worldEventId: ctx.worldEventId,
    enemyTier: ctx.enemyTier,
    isBoss: ctx.isBoss,
    isRaid: ctx.isRaid,
    isWorldEvent: !isDynamicOverworld && Boolean(ctx.isWorldEvent),
    isSeasonalEncounter: ctx.isSeasonalEncounter,
    seasonalEventId: ctx.seasonalEventId,
    isRimeTouched: ctx.isRimeTouched,
    worldEventCurrencyReward: ctx.worldEventCurrencyReward,
    raidIntensity: ctx.raidIntensity,
  });
  const seasonalCurrency =
    (typeof ctx.seasonalCurrencyReward === 'number' ? ctx.seasonalCurrencyReward : 0) +
    (override?.bonusTokens?.seasonalCurrency ?? 0);
  const stygianShards =
    tierCfg.defaultStygianShards + (override?.bonusTokens?.stygianShards ?? 0);

  const preservesEventMobOnDefeat = Boolean(
    tierCfg.preservesEventMobOnDefeat ||
      (!isDynamicOverworld && ctx.isWorldEvent) ||
      ctx.isSeasonalEncounter ||
      ctx.seasonalEventId ||
      ctx.isRimeTouched
  );

  return {
    tier,
    tierLabel: tierCfg.label,
    enemyId: ctx.enemyId,
    items,
    consumables,
    craftingMaterials,
    tokens: {
      worldEventMarks,
      seasonalCurrency,
      stygianShards,
    },
    rollsSummary,
    preservesEventMobOnDefeat,
  };
}
