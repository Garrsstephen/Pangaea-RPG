import {
  BiomeId,
  MAX_HERO_LEVEL,
  TileType,
  getTierForLevel,
  getTierLevelBounds,
  scaleWorldCoord,
} from './worldData';
import { ArchetypeId } from './classData';
import { ENEMY_BESTIARY } from './combatData';
import {
  LootItemInstance,
  LootItemTemplate,
  RoamingEntity,
} from '../types/game';
import { SpriteKey } from '../utils/pixelSprites';
import { rollRarityRollPct } from './forgeEndgameData';
import { rollCascadeDropRarity, toPangaeaLootRarity } from './unifiedLootSystem';

export const DUNGEON_TOTAL_WAVES = 20;

export type DungeonThemeKind =
  | 'Stonehenge Sanctum'
  | 'Glacial Vault'
  | 'Runestone Barrow'
  | 'Imperial Pantheon'
  | 'Blood-Crypt Sanctum'
  | 'Pyramid Vault'
  | 'Kushite Monolith'
  | 'Xibalba Ziggurat'
  | 'Andean Sun-Citadel'
  | 'Lotus Stepwell'
  | 'Imperial Pagoda'
  | 'Torii Shrine'
  | 'Dreamtime Monolith'
  | 'Minoan Labyrinth';

export type DungeonBackdropKind =
  | 'whispering_barrows'
  | 'stone_circle'
  | 'flooded_mine'
  | 'basalt_causeway'
  | 'fjord_seacave'
  | 'ring_fortress'
  | 'royal_barrow'
  | 'brine_works'
  | 'catacombs_ossuary'
  | 'flooded_cistern'
  | 'mountain_keep'
  | 'marble_pantheon'
  | 'step_pyramid'
  | 'granite_quarry'
  | 'waterfall_cavern'
  | 'obsidian_rift'
  | 'glacial_vault'
  | 'foundry_forge'
  | 'basalt_caves'
  | 'stepwell_labyrinth'
  | 'torii_cedar'
  | 'pagoda_sanctum'
  | 'gold_mine'
  | 'coral_fortress'
  | 'volcanic_caldera'
  | 'crystal_cavern'
  | 'sunken_galleon'
  | 'dreamtime_monolith'
  | 'minoan_labyrinth';

export interface DungeonThemeMeta {
  themeKind: DungeonThemeKind;
  themeTitle?: string;
  backdropKind?: DungeonBackdropKind;
  shortBadge: string;
  mapBadge: string;
  archonTitle: string;
  wardenPrefix: string;
  accentHex: string;
  strokeRgba: string;
  mapTextHex: string;
  badgeClass: string;
  borderClass: string;
  arenaPillClass: string;
  gradient: string;
  progressGradient: string;
  fallbackTerrainTile: TileType;
  fallbackLootGroup: 'Stonehenge Sanctum' | 'Pyramid Vault';
}

export const DUNGEON_THEME_META: Record<DungeonThemeKind, DungeonThemeMeta> = {
  'Stonehenge Sanctum': {
    themeKind: 'Stonehenge Sanctum',
    themeTitle: 'Whispering Barrows',
    backdropKind: 'whispering_barrows',
    shortBadge: 'BARROW GEAR',
    mapBadge: '⚔ Whispering Barrows',
    archonTitle: 'Barrow Archon Vanquished',
    wardenPrefix: 'Barrow Warden',
    accentHex: '#4ADE80',
    strokeRgba: 'rgba(45, 212, 191, 0.90)',
    mapTextHex: '#99F6E4',
    badgeClass: 'bg-teal-500/20 border-teal-400/60 text-teal-200',
    borderClass: 'border-teal-400/75 shadow-[0_0_12px_rgba(45,212,191,0.18)]',
    arenaPillClass: 'bg-teal-950/75 border-teal-400/50 text-teal-200',
    gradient: 'linear-gradient(90deg, #14B8A6, #38BDF8, #D4A24C)',
    progressGradient: 'linear-gradient(90deg, #0D9488, #38BDF8)',
    fallbackTerrainTile: 'stone_circle',
    fallbackLootGroup: 'Stonehenge Sanctum',
  },
  'Glacial Vault': {
    themeKind: 'Glacial Vault',
    shortBadge: 'GLACIAL VAULT',
    mapBadge: '⚔ Ice Vault',
    archonTitle: 'Glacier Archon Vanquished',
    wardenPrefix: 'Glacier Warden',
    accentHex: '#7DD3FC',
    strokeRgba: 'rgba(125, 211, 252, 0.92)',
    mapTextHex: '#BAE6FD',
    badgeClass: 'bg-sky-500/20 border-sky-300/60 text-sky-200',
    borderClass: 'border-sky-400/75 shadow-[0_0_12px_rgba(56,189,248,0.2)]',
    arenaPillClass: 'bg-sky-950/75 border-sky-400/50 text-sky-200',
    gradient: 'linear-gradient(90deg, #38BDF8, #BAE6FD, #818CF8)',
    progressGradient: 'linear-gradient(90deg, #0284C7, #7DD3FC)',
    fallbackTerrainTile: 'stone_circle',
    fallbackLootGroup: 'Stonehenge Sanctum',
  },
  'Runestone Barrow': {
    themeKind: 'Runestone Barrow',
    shortBadge: 'RUNESTONE',
    mapBadge: '⚔ Runestone',
    archonTitle: 'Runestone Archon Vanquished',
    wardenPrefix: 'Runic Warden',
    accentHex: '#38BDF8',
    strokeRgba: 'rgba(56, 189, 248, 0.92)',
    mapTextHex: '#7DD3FC',
    badgeClass: 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200',
    borderClass: 'border-cyan-400/75 shadow-[0_0_12px_rgba(34,211,238,0.18)]',
    arenaPillClass: 'bg-cyan-950/75 border-cyan-400/50 text-cyan-200',
    gradient: 'linear-gradient(90deg, #0EA5E9, #22D3EE, #94A3B8)',
    progressGradient: 'linear-gradient(90deg, #0284C7, #22D3EE)',
    fallbackTerrainTile: 'stone_circle',
    fallbackLootGroup: 'Stonehenge Sanctum',
  },
  'Imperial Pantheon': {
    themeKind: 'Imperial Pantheon',
    shortBadge: 'PANTHEON',
    mapBadge: '⚔ Pantheon',
    archonTitle: 'Pantheon Archon Vanquished',
    wardenPrefix: 'Pantheon Warden',
    accentHex: '#FB923C',
    strokeRgba: 'rgba(251, 146, 60, 0.92)',
    mapTextHex: '#FED7AA',
    badgeClass: 'bg-orange-500/20 border-orange-400/60 text-orange-200',
    borderClass: 'border-orange-400/75 shadow-[0_0_12px_rgba(251,146,60,0.2)]',
    arenaPillClass: 'bg-orange-950/75 border-orange-400/50 text-orange-200',
    gradient: 'linear-gradient(90deg, #EA580C, #FBBF24, #E2E8F0)',
    progressGradient: 'linear-gradient(90deg, #EA580C, #FB923C)',
    fallbackTerrainTile: 'labyrinth',
    fallbackLootGroup: 'Stonehenge Sanctum',
  },
  'Blood-Crypt Sanctum': {
    themeKind: 'Blood-Crypt Sanctum',
    shortBadge: 'BLOOD-CRYPT',
    mapBadge: '⚔ Blood-Crypt',
    archonTitle: 'Crypt Archon Vanquished',
    wardenPrefix: 'Crypt Warden',
    accentHex: '#FB7185',
    strokeRgba: 'rgba(251, 113, 133, 0.92)',
    mapTextHex: '#FECDD3',
    badgeClass: 'bg-rose-500/20 border-rose-400/60 text-rose-200',
    borderClass: 'border-rose-400/75 shadow-[0_0_12px_rgba(244,63,94,0.22)]',
    arenaPillClass: 'bg-rose-950/75 border-rose-400/50 text-rose-200',
    gradient: 'linear-gradient(90deg, #BE123C, #FB7185, #A855F7)',
    progressGradient: 'linear-gradient(90deg, #9F1239, #FB7185)',
    fallbackTerrainTile: 'stone_circle',
    fallbackLootGroup: 'Stonehenge Sanctum',
  },
  'Pyramid Vault': {
    themeKind: 'Pyramid Vault',
    shortBadge: 'PYRAMID VAULT',
    mapBadge: '⚔ Pyramid',
    archonTitle: 'Pharaonic Archon Vanquished',
    wardenPrefix: 'Pyramid Warden',
    accentHex: '#FBBF24',
    strokeRgba: 'rgba(251, 191, 36, 0.92)',
    mapTextHex: '#FDE68A',
    badgeClass: 'bg-amber-500/20 border-amber-400/60 text-amber-200',
    borderClass: 'border-amber-400/75 shadow-[0_0_12px_rgba(245,158,11,0.18)]',
    arenaPillClass: 'bg-amber-950/75 border-amber-400/50 text-amber-200',
    gradient: 'linear-gradient(90deg, #F59E0B, #FDE68A, #D4A24C)',
    progressGradient: 'linear-gradient(90deg, #D97706, #FBBF24)',
    fallbackTerrainTile: 'sun_temple',
    fallbackLootGroup: 'Pyramid Vault',
  },
  'Kushite Monolith': {
    themeKind: 'Kushite Monolith',
    shortBadge: 'KUSHITE VAULT',
    mapBadge: '⚔ Monolith',
    archonTitle: 'Monolith Archon Vanquished',
    wardenPrefix: 'Monolith Warden',
    accentHex: '#F59E0B',
    strokeRgba: 'rgba(245, 158, 11, 0.92)',
    mapTextHex: '#FCD34D',
    badgeClass: 'bg-amber-600/25 border-amber-400/60 text-amber-100',
    borderClass: 'border-amber-500/75 shadow-[0_0_12px_rgba(217,119,6,0.22)]',
    arenaPillClass: 'bg-amber-950/80 border-amber-500/55 text-amber-200',
    gradient: 'linear-gradient(90deg, #B45309, #F59E0B, #4ADE80)',
    progressGradient: 'linear-gradient(90deg, #B45309, #F59E0B)',
    fallbackTerrainTile: 'clay_ruin',
    fallbackLootGroup: 'Pyramid Vault',
  },
  'Xibalba Ziggurat': {
    themeKind: 'Xibalba Ziggurat',
    shortBadge: 'CENOTE',
    mapBadge: '⚔ Chichen Itza',
    archonTitle: 'Cenote Archon Vanquished',
    wardenPrefix: 'Cenote Warden',
    accentHex: '#34D399',
    strokeRgba: 'rgba(52, 211, 153, 0.92)',
    mapTextHex: '#A7F3D0',
    badgeClass: 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200',
    borderClass: 'border-emerald-400/75 shadow-[0_0_12px_rgba(16,185,129,0.2)]',
    arenaPillClass: 'bg-emerald-950/75 border-emerald-400/50 text-emerald-200',
    gradient: 'linear-gradient(90deg, #059669, #34D399, #FBBF24)',
    progressGradient: 'linear-gradient(90deg, #059669, #34D399)',
    fallbackTerrainTile: 'ziggurat',
    fallbackLootGroup: 'Pyramid Vault',
  },
  'Andean Sun-Citadel': {
    themeKind: 'Andean Sun-Citadel',
    shortBadge: 'SUN-CITADEL',
    mapBadge: '⚔ Sun-Citadel',
    archonTitle: 'Solar Archon Vanquished',
    wardenPrefix: 'Solar Warden',
    accentHex: '#FACC15',
    strokeRgba: 'rgba(250, 204, 21, 0.92)',
    mapTextHex: '#FEF08A',
    badgeClass: 'bg-yellow-500/20 border-yellow-400/60 text-yellow-200',
    borderClass: 'border-yellow-400/75 shadow-[0_0_12px_rgba(250,204,21,0.2)]',
    arenaPillClass: 'bg-yellow-950/75 border-yellow-400/50 text-yellow-200',
    gradient: 'linear-gradient(90deg, #CA8A04, #FACC15, #FB923C)',
    progressGradient: 'linear-gradient(90deg, #CA8A04, #FACC15)',
    fallbackTerrainTile: 'sun_temple',
    fallbackLootGroup: 'Pyramid Vault',
  },
  'Lotus Stepwell': {
    themeKind: 'Lotus Stepwell',
    shortBadge: 'STEPWELL',
    mapBadge: '⚔ Stepwell',
    archonTitle: 'Stepwell Archon Vanquished',
    wardenPrefix: 'Stepwell Warden',
    accentHex: '#38BDF8',
    strokeRgba: 'rgba(56, 189, 248, 0.92)',
    mapTextHex: '#BAE6FD',
    badgeClass: 'bg-sky-500/20 border-sky-400/60 text-sky-200',
    borderClass: 'border-sky-400/75 shadow-[0_0_12px_rgba(14,165,233,0.22)]',
    arenaPillClass: 'bg-sky-950/75 border-sky-400/50 text-sky-200',
    gradient: 'linear-gradient(90deg, #0284C7, #2DD4BF, #FBBF24)',
    progressGradient: 'linear-gradient(90deg, #0284C7, #2DD4BF)',
    fallbackTerrainTile: 'stepwell',
    fallbackLootGroup: 'Pyramid Vault',
  },
  'Imperial Pagoda': {
    themeKind: 'Imperial Pagoda',
    shortBadge: 'PAGODA',
    mapBadge: '⚔ Pagoda',
    archonTitle: 'Pagoda Archon Vanquished',
    wardenPrefix: 'Pagoda Warden',
    accentHex: '#C084FC',
    strokeRgba: 'rgba(192, 132, 252, 0.92)',
    mapTextHex: '#E9D5FF',
    badgeClass: 'bg-purple-500/20 border-purple-400/60 text-purple-200',
    borderClass: 'border-purple-400/75 shadow-[0_0_12px_rgba(168,85,247,0.22)]',
    arenaPillClass: 'bg-purple-950/75 border-purple-400/50 text-purple-200',
    gradient: 'linear-gradient(90deg, #7E22CE, #C084FC, #FBBF24)',
    progressGradient: 'linear-gradient(90deg, #7E22CE, #C084FC)',
    fallbackTerrainTile: 'pagoda',
    fallbackLootGroup: 'Stonehenge Sanctum',
  },
  'Torii Shrine': {
    themeKind: 'Torii Shrine',
    shortBadge: 'TORII SHRINE',
    mapBadge: '⚔ Torii Shrine',
    archonTitle: 'Shrine Archon Vanquished',
    wardenPrefix: 'Torii Warden',
    accentHex: '#F472B6',
    strokeRgba: 'rgba(244, 114, 182, 0.92)',
    mapTextHex: '#FBCFE8',
    badgeClass: 'bg-pink-500/20 border-pink-400/60 text-pink-200',
    borderClass: 'border-pink-400/75 shadow-[0_0_12px_rgba(244,114,182,0.22)]',
    arenaPillClass: 'bg-pink-950/75 border-pink-400/50 text-pink-200',
    gradient: 'linear-gradient(90deg, #DB2777, #F472B6, #FDE68A)',
    progressGradient: 'linear-gradient(90deg, #BE185D, #F472B6)',
    fallbackTerrainTile: 'pagoda',
    fallbackLootGroup: 'Stonehenge Sanctum',
  },
  'Dreamtime Monolith': {
    themeKind: 'Dreamtime Monolith',
    shortBadge: 'DREAMTIME',
    mapBadge: '⚔ Dreamtime',
    archonTitle: 'Dreamtime Archon Vanquished',
    wardenPrefix: 'Dreamtime Warden',
    accentHex: '#FB923C',
    strokeRgba: 'rgba(251, 146, 60, 0.92)',
    mapTextHex: '#FDBA74',
    badgeClass: 'bg-orange-500/20 border-orange-400/60 text-orange-200',
    borderClass: 'border-orange-400/75 shadow-[0_0_12px_rgba(249,115,22,0.22)]',
    arenaPillClass: 'bg-orange-950/75 border-orange-400/50 text-orange-200',
    gradient: 'linear-gradient(90deg, #C2410C, #FB923C, #FACC15)',
    progressGradient: 'linear-gradient(90deg, #C2410C, #FB923C)',
    fallbackTerrainTile: 'sun_temple',
    fallbackLootGroup: 'Pyramid Vault',
  },
  'Minoan Labyrinth': {
    themeKind: 'Minoan Labyrinth',
    themeTitle: 'Minoan Labyrinth',
    backdropKind: 'minoan_labyrinth',
    shortBadge: 'LABYRINTH',
    mapBadge: '⚔ Knossos',
    archonTitle: 'Labyrinth Archon Vanquished',
    wardenPrefix: 'Labyrinth Warden',
    accentHex: '#F59E0B',
    strokeRgba: 'rgba(245, 158, 11, 0.92)',
    mapTextHex: '#FDE68A',
    badgeClass: 'bg-amber-500/20 border-amber-400/60 text-amber-200',
    borderClass: 'border-amber-400/75 shadow-[0_0_12px_rgba(245,158,11,0.22)]',
    arenaPillClass: 'bg-amber-950/75 border-amber-400/50 text-amber-200',
    gradient: 'linear-gradient(90deg, #B45309, #F59E0B, #FDE68A)',
    progressGradient: 'linear-gradient(90deg, #B45309, #F59E0B)',
    fallbackTerrainTile: 'labyrinth',
    fallbackLootGroup: 'Stonehenge Sanctum',
  },
};

export interface StonehengeDungeonDef {
  id: string;
  name: string;
  subtitle: string;
  themeKind: DungeonThemeKind;
  biome: BiomeId;
  lore: string;
  accentHex: string;
  bossEnemyId: string;
  bossSprite: SpriteKey;
  vanguardEnemyIds: string[];
  guardianEnemyIds: string[];
  championEnemyIds: string[];
  featuredLootIds: string[];
  act?: number;
  subZoneId?: string;
  questTitle?: string;
  progressionKeyName?: string;
  unlocksZoneId?: string;
  unlocksHibernia?: boolean;
  backdropKind?: DungeonBackdropKind;
  customTheme?: Partial<DungeonThemeMeta>;
}

export interface DungeonWaveSpec {
  wave: number;
  totalWaves: number;
  enemyId: string;
  sprite: SpriteKey;
  displayName: string;
  tier: number;
  level: number;
  isBoss: boolean;
  isEliteWave: boolean;
  powerMult: number;
}

export interface ActiveDungeonRunState {
  dungeonId: string;
  dungeonName: string;
  themeKind: DungeonThemeKind;
  biome: BiomeId;
  tileX: number;
  tileY: number;
  terrainTile: TileType;
  startHeroTier: number;
  startHeroLevel: number;
  currentWave: number;
  totalWaves: number;
  wavesCleared: number;
  totalXpEarned: number;
  totalGoldEarned: number;
  totalSoulsEarned: number;
  totalDamageDealt: number;
  totalSynergies: number;
  earnedLoot: LootItemInstance[];
}

// =============================================================================
// STONEHENGE SANCTUM & PYRAMID VAULT DUNGEON LOOT POOL
// Calibrated ~14-20% stronger than equivalent-tier Overland Boss drops
// (while remaining cleanly below Tier 10 End-Game Pantheon Raid gear)
// =============================================================================
export const STONEHENGE_DUNGEON_LOOT_POOL: LootItemTemplate[] = [
  // --- BRACKET I: TIER 1–3 STONEHENGE SANCTUM (Outperforms Overland Ornate Drops) ---
  {
    templateId: 'sh_t1_sarsen_greatsword',
    name: 'Sarsen Greatsword',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 1,
    allowedClasses: ['warrior'],
    icon: 'item_greece_kopis',
    lore: 'Forged from Salisbury meteorite-iron quenched in Stonehenge solstice dew; strikes heavier than overland warlord blades.',
    baseStats: { atk: 36, mag: 6, def: 10, spd: 7, crit: 10, hpBonus: 58, wardBonus: 20 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Trilithon Cleave',
      description: '+15% Boss Damage and 28% chance to trigger Earth seismic shockwaves.',
    },
    mythicMod: {
      bossDmgBonusPct: 15,
      elementalProc: { element: 'earth', chance: 0.28, powerPct: 24 },
    },
  },
  {
    templateId: 'sh_t1_bluestone_crook',
    name: 'Bluestone Crook',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 1,
    allowedClasses: ['mage', 'warden'],
    icon: 'item_orn_brahmanda_scepter',
    lore: 'Crowned with resonant Welsh bluestone tuned to Stonehenge’s midsummer horizon axis.',
    baseStats: { atk: 8, mag: 39, def: 8, spd: 10, crit: 10, hpBonus: 46, wardBonus: 24 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Solstice Astral Resonance',
      description: '+16% Synergy Damage and restores +6 Mana/Energy per cast.',
    },
    mythicMod: {
      synergyBonus: 16,
      resourceOnAttack: 6,
      summonPowerPct: 14,
    },
  },
  {
    templateId: 'sh_t1_heelstone_fangs',
    name: 'Heelstone Blades',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 1,
    allowedClasses: ['rogue', 'shadowmancer'],
    icon: 'item_orn_tezcat_mirror_blade',
    lore: 'Twin flint-and-meteorite ritual knives used by Solstice Henge night-watchmen.',
    baseStats: { atk: 33, mag: 8, def: 6, spd: 16, crit: 16, hpBonus: 42, wardBonus: 14 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Equinox Ambush',
      description: '+10% Crit Chance and 32% chance to inflict Bleeding on hit.',
    },
    mythicMod: {
      critBonus: 10,
      statusOnHit: { id: 'bleeding', chance: 0.32 },
    },
  },
  {
    templateId: 'sh_t1_ogham_ward_buckler',
    name: 'Ogham Bulwark',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 1,
    allowedClasses: ['warrior', 'warden', 'rogue'],
    icon: 'item_orn_caldera_tower',
    lore: 'Carved oak-and-bronze ring shield inscribed with twenty protective Ogham wards.',
    baseStats: { atk: 10, mag: 6, def: 32, spd: 6, crit: 6, hpBonus: 62, wardBonus: 36, resBonus: 6 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicMod: { wardShieldPct: 18, incomingDmgReducePct: 9 },
  },
  {
    templateId: 'sh_t1_solstice_cuirass',
    name: 'Sarsen Hauberk',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 1,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'shadowmancer'],
    icon: 'item_orn_warlord_mantle',
    lore: 'Layered bronze-and-bluestone mail blessed beneath the Great Trilithon.',
    baseStats: { atk: 12, mag: 12, def: 34, spd: 7, crit: 7, hpBonus: 112, wardBonus: 30, resBonus: 6 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicMod: { incomingDmgReducePct: 10, wardShieldPct: 14 },
  },
  {
    templateId: 'sh_t1_equinox_circlet',
    name: 'Solstice Crown',
    slot: 'Helmet',
    rarity: 'Ornate',
    minTier: 1,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'shadowmancer'],
    icon: 'item_orn_helmet',
    lore: 'Gilded bronze brow-band framing the solstice sunrise above Salisbury Plain.',
    baseStats: { atk: 11, mag: 15, def: 22, spd: 9, crit: 10, hpBonus: 72, wardBonus: 26, resBonus: 5 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicMod: { synergyBonus: 14, critBonus: 6 },
  },
  {
    templateId: 'sh_t1_leyline_torc',
    name: 'Salisbury Torc',
    slot: 'Amulet',
    rarity: 'Ornate',
    minTier: 1,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'shadowmancer'],
    icon: 'item_talos_ankle_seal',
    lore: 'Twisted sovereign gold neck-torc amplifying elemental and blood-pact conduits.',
    baseStats: { atk: 14, mag: 25, def: 12, spd: 11, crit: 11, hpBonus: 56, wardBonus: 24, resBonus: 6 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicMod: { bonusPct: 12, resourceOnAttack: 5 },
  },

  // --- BRACKET II: TIER 4–6 STONEHENGE & PYRAMID VAULTS ---
  {
    templateId: 'sh_t4_megalith_axe',
    name: 'Equinox Cleaver',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 4,
    allowedClasses: ['warrior', 'warden'],
    icon: 'item_orn_crimson_labrys',
    lore: 'Heavy double-headed stone-iron greataxe carved with tidal and lunar cycles.',
    baseStats: { atk: 49, mag: 14, def: 15, spd: 9, crit: 13, hpBonus: 96, wardBonus: 36, resBonus: 6 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Monolith Breaker',
      description: '+18% Boss Damage, +16% Summon Power, and 30% Stun chance.',
    },
    mythicMod: {
      bossDmgBonusPct: 18,
      summonPowerPct: 16,
      statusOnHit: { id: 'stunned', chance: 0.3 },
    },
  },
  {
    templateId: 'sh_t4_astral_censer',
    name: 'Avebury Orbsphere',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 4,
    allowedClasses: ['mage', 'warden'],
    icon: 'item_apep_mirror_ra_barge',
    lore: 'Suspended bluestone armillary charting eclipses across the British Isles.',
    baseStats: { atk: 8, mag: 42, def: 18, spd: 13, crit: 12, hpBonus: 82, wardBonus: 54, resBonus: 9 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Eclipse Leyline Conduit',
      description: '+22% Synergy Power and restores +8 Resource per cast.',
    },
    mythicMod: { synergyBonus: 22, resourceOnAttack: 8, wardShieldPct: 18 },
  },
  {
    templateId: 'sh_t4_barrow_greaves',
    name: 'Pillar Greaves',
    slot: 'Legs',
    rarity: 'Ornate',
    minTier: 4,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'shadowmancer'],
    icon: 'item_orn_legs',
    lore: 'Articulated stone-plate chausses anchored by ancient chalk-barrow runes.',
    baseStats: { atk: 12, mag: 12, def: 32, spd: 14, crit: 9, hpBonus: 108, wardBonus: 38, resBonus: 7 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicMod: { incomingDmgReducePct: 12, wardShieldPct: 14 },
  },
  {
    templateId: 'sh_t4_windstone_boots',
    name: 'Gale Striders',
    slot: 'Feet',
    rarity: 'Ornate',
    minTier: 4,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'shadowmancer'],
    icon: 'item_orn_feet',
    lore: 'Feather-light bronze-shod boots humming with Avebury stone-circle updrafts.',
    baseStats: { atk: 12, mag: 12, def: 22, spd: 22, crit: 13, hpBonus: 78, wardBonus: 28, resBonus: 6 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicMod: { critBonus: 8, elementalProc: { element: 'wind', chance: 0.28, powerPct: 24 } },
  },
  {
    templateId: 'sh_t4_mist_shroud',
    name: 'Midsummer Mantle',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 4,
    allowedClasses: ['mage', 'rogue', 'warden'],
    icon: 'item_orn_demiurge_raiment',
    lore: 'Silver-threaded druidic vestments woven inside the misted Stonehenge ditch.',
    baseStats: { atk: 14, mag: 34, def: 30, spd: 16, crit: 13, hpBonus: 118, wardBonus: 48, resBonus: 9 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicMod: { bonusPct: 14, incomingDmgReducePct: 11, wardShieldPct: 18 },
  },
  // Pyramid Vault Tier 4–6 Exclusives
  {
    templateId: 'pyr_t4_xibalba_macuahuitl',
    name: 'Kukulkan Khopesh',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 4,
    allowedClasses: ['warrior', 'rogue'],
    icon: 'item_std_obsidian_macana',
    lore: 'Serrated obsidian pyramid blade gilded along ninety-one temple steps; outclasses overland boss steel.',
    baseStats: { atk: 51, mag: 16, def: 14, spd: 16, crit: 17, hpBonus: 98, wardBonus: 34, resBonus: 6 },
    isDungeonGear: true,
    dungeonTheme: 'Xibalba Ziggurat',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Step-Altar Sever',
      description: '+18% Boss Damage and 34% chance to inflict Bleeding on strike.',
    },
    mythicMod: {
      bossDmgBonusPct: 18,
      statusOnHit: { id: 'bleeding', chance: 0.34 },
    },
  },
  {
    templateId: 'pyr_t4_inti_solar_staff',
    name: 'Qorikancha Staff',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 4,
    allowedClasses: ['mage', 'warden'],
    icon: 'item_adv_agni_censer_staff',
    lore: 'Electrum sun-pyramid scepter focusing zenith fire across ancient Andean stone shrines.',
    baseStats: { atk: 12, mag: 53, def: 14, spd: 16, crit: 15, hpBonus: 115, wardBonus: 50, resBonus: 8 },
    isDungeonGear: true,
    dungeonTheme: 'Andean Sun-Citadel',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Zenith Capstone Flare',
      description: '+22% Fire/Solar potency and +20% Ward Shield.',
    },
    mythicMod: {
      elementBonus: 'fire',
      bonusPct: 22,
      wardShieldPct: 20,
    },
  },
  {
    templateId: 'pyr_t5_scarab_mirror_ward',
    name: 'Scarab Shield',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 5,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'shadowmancer'],
    icon: 'item_leg_phalanx_mirror',
    lore: 'Polished electrum pyramid-mirror inscribed with funerary scarab seals.',
    baseStats: { atk: 14, mag: 28, def: 38, spd: 14, crit: 12, hpBonus: 138, wardBonus: 68, resBonus: 10 },
    isDungeonGear: true,
    dungeonTheme: 'Pyramid Vault',
    mythicMod: { wardShieldPct: 26, incomingDmgReducePct: 13 },
  },
  {
    templateId: 'pyr_t5_cenote_feather_helm',
    name: 'Pyramid Diadem',
    slot: 'Helmet',
    rarity: 'Ornate',
    minTier: 5,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'shadowmancer'],
    icon: 'item_leg_helmet',
    lore: 'Emerald-plumed ceremonial gold helm recovered from Xibalba’s pyramid summit.',
    baseStats: { atk: 16, mag: 24, def: 32, spd: 16, crit: 15, hpBonus: 126, wardBonus: 54, resBonus: 9 },
    isDungeonGear: true,
    dungeonTheme: 'Xibalba Ziggurat',
    mythicMod: { synergyBonus: 20, critBonus: 8 },
  },

  // --- BRACKET III: TIER 7–8 (Supports Blood Mage + Outperforms Overland T7–T8 Boss Drops) ---
  {
    templateId: 'sh_t7_bloodhenge_catalyst',
    name: 'Bloodhenge Catalyst',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 7,
    allowedClasses: ['blood_mage', 'mage', 'shadowmancer'],
    icon: 'item_leg_babylon_grimoire_staff',
    lore: 'Blood-veined Carpathian stone scepter bound in Stonehenge bronze; bolsters HP-casting, Lifesteal, and Curse mastery.',
    baseStats: { atk: 16, mag: 68, def: 22, spd: 18, crit: 17, hpBonus: 195, resBonus: 12 },
    isDungeonGear: true,
    dungeonTheme: 'Blood-Crypt Sanctum',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Crimson Megalith Pact',
      description: '+24% Blood/Curse potency, 12% Lifesteal, and 38% Bleed on hit.',
    },
    mythicMod: {
      elementBonus: 'blood',
      bonusPct: 24,
      lifestealPct: 12,
      statusOnHit: { id: 'bleeding', chance: 0.38 },
    },
  },
  {
    templateId: 'sh_t7_trilithon_halberd',
    name: 'Trilithon Halberd',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 7,
    allowedClasses: ['warrior', 'warden'],
    icon: 'item_raid_leek_lance',
    lore: 'Massive sarsen-steel poleaxe capable of splitting elder runestones.',
    baseStats: { atk: 64, mag: 14, def: 22, spd: 12, crit: 17, hpBonus: 168, wardBonus: 54, resBonus: 10 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Sarsen Sundering',
      description: '+22% Boss Damage, +22% Summon Power, and 32% Earth seismic procs.',
    },
    mythicMod: {
      bossDmgBonusPct: 22,
      summonPowerPct: 22,
      elementalProc: { element: 'earth', chance: 0.32, powerPct: 32 },
    },
  },
  {
    templateId: 'sh_t7_eclipse_stiletto',
    name: 'Altar Stiletto',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 7,
    allowedClasses: ['rogue', 'shadowmancer'],
    icon: 'item_orn_tezcat_mirror_blade',
    lore: 'Twin obsidian-bladed daggers honed upon Stonehenge’s Altar Stone.',
    baseStats: { atk: 54, mag: 20, def: 12, spd: 30, crit: 25, hpBonus: 105, wardBonus: 36, resBonus: 8 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Altar-Stone Flurry',
      description: '+16% Crit Chance and 36% Curse shockwave procs.',
    },
    mythicMod: {
      critBonus: 16,
      elementalProc: { element: 'curse', chance: 0.36, powerPct: 30 },
    },
  },
  {
    templateId: 'sh_t7_hemomancer_plate',
    name: 'Bloodstone Raiment',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 7,
    allowedClasses: ['blood_mage', 'mage', 'warden', 'warrior', 'rogue', 'shadowmancer'],
    icon: 'item_orn_crimson_shinobi_garb',
    lore: 'Reinforced crimson-lacquered megalith mail granting immense HP and Ward reserves.',
    baseStats: { atk: 20, mag: 28, def: 48, spd: 16, crit: 14, hpBonus: 220, wardBonus: 95, resBonus: 14 },
    isDungeonGear: true,
    dungeonTheme: 'Blood-Crypt Sanctum',
    mythicAbility: {
      type: 'stat_surge',
      title: 'Leyline Blood-Aegis',
      description: '+32% Ward Shield, 16% Incoming Damage Reduction, and +8% Resistance.',
    },
    mythicMod: { wardShieldPct: 32, incomingDmgReducePct: 16, resistancePct: 8 },
  },
  {
    templateId: 'sh_t7_runestone_helm',
    name: 'Jelling Greathelm',
    slot: 'Helmet',
    rarity: 'Ornate',
    minTier: 7,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'blood_mage', 'shadowmancer'],
    icon: 'item_orn_helmet',
    lore: 'Nordic bronze helm engraved with Elder Futhark solstice staves.',
    baseStats: { atk: 16, mag: 20, def: 38, spd: 12, crit: 12, hpBonus: 155, wardBonus: 62, resBonus: 12 },
    isDungeonGear: true,
    dungeonTheme: 'Runestone Barrow',
    mythicMod: { wardShieldPct: 24, synergyBonus: 18 },
  },
  {
    templateId: 'sh_t7_sarsen_aegis',
    name: 'Stone Ward',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 7,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'blood_mage', 'shadowmancer'],
    icon: 'item_orn_caldera_tower',
    lore: 'Concentric stone-circle buckler mirroring Stonehenge’s fifty-six Aubrey holes.',
    baseStats: { atk: 16, mag: 24, def: 44, spd: 12, crit: 11, hpBonus: 165, wardBonus: 90, resBonus: 14 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicMod: { wardShieldPct: 30, incomingDmgReducePct: 14, resistancePct: 6 },
  },
  // Pyramid Vault Tier 7–8 Exclusives
  {
    templateId: 'pyr_t7_khufu_ankh_scepter',
    name: 'Khufu Scepter',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 7,
    allowedClasses: ['blood_mage', 'mage', 'warden'],
    icon: 'item_orn_brahmanda_scepter',
    lore: 'Crowned with an obsidian Ankh from the King’s Chamber beneath Giza; surges with Duat Synergy and Blood/Fire power.',
    baseStats: { atk: 18, mag: 70, def: 24, spd: 18, crit: 18, hpBonus: 205, resBonus: 13 },
    isDungeonGear: true,
    dungeonTheme: 'Pyramid Vault',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Pharaonic Duat Conduit',
      description: '+26% Elemental & Blood potency, +20% Synergy damage, and +9 Resource on attack.',
    },
    mythicMod: {
      bonusPct: 26,
      synergyBonus: 20,
      resourceOnAttack: 9,
    },
  },
  {
    templateId: 'pyr_t7_giza_royal_khopesh',
    name: 'Giza Khopesh',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 7,
    allowedClasses: ['warrior', 'rogue'],
    icon: 'item_basic_copper_khopesh',
    lore: 'Ceremonial electrum khopesh sealed beside Giza’s royal funerary barges; outstrips overland world-boss weapons.',
    baseStats: { atk: 66, mag: 18, def: 22, spd: 20, crit: 21, hpBonus: 165, wardBonus: 58, resBonus: 10 },
    isDungeonGear: true,
    dungeonTheme: 'Pyramid Vault',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Sarcophagus Reckoning',
      description: '+24% Boss Damage, +12% Crit Chance, and 35% Fire procs.',
    },
    mythicMod: {
      bossDmgBonusPct: 24,
      critBonus: 12,
      elementalProc: { element: 'fire', chance: 0.35, powerPct: 34 },
    },
  },
  {
    templateId: 'pyr_t7_pharaoh_blood_chalice',
    name: 'Canopic Relic',
    slot: 'Amulet',
    rarity: 'Ornate',
    minTier: 7,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'blood_mage', 'shadowmancer'],
    icon: 'item_orn_obsidian_heart_vessel',
    lore: 'Sealed alabaster and crimson-gold vessel brimming with Ward and lifeforce from the Pyramid Crypts.',
    baseStats: { atk: 24, mag: 34, def: 28, spd: 18, crit: 17, hpBonus: 215, wardBonus: 92, resBonus: 13 },
    isDungeonGear: true,
    dungeonTheme: 'Pyramid Vault',
    mythicMod: { wardShieldPct: 30, bonusPct: 18, statusOnHit: { id: 'bleeding', chance: 0.32 } },
  },
  {
    templateId: 'pyr_t7_ziggurat_scale_plate',
    name: 'Ziggurat Mail',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 7,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'blood_mage', 'shadowmancer'],
    icon: 'item_leg_terracotta_lamellar',
    lore: 'Lapis-and-gold lamellar forged atop the Bronze Ziggurat to withstand apocalyptic storm waves.',
    baseStats: { atk: 22, mag: 26, def: 52, spd: 16, crit: 14, hpBonus: 225, wardBonus: 92, resBonus: 14 },
    isDungeonGear: true,
    dungeonTheme: 'Pyramid Vault',
    mythicMod: { wardShieldPct: 32, incomingDmgReducePct: 16, resistancePct: 8 },
  },

  // --- BRACKET IV: TIER 9–10 (Apex Sanctum & Pyramid Ornate Relics — Outperform Overland T9–T10 Boss Drops) ---
  {
    templateId: 'sh_t9_pendragon_sarsen_axe',
    name: 'Trilithon Axe',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['warrior'],
    icon: 'item_orn_crimson_labrys',
    lore: 'Apex Stonehenge relic hewn from the fallen Great Trilithon; shatters overland colossi with tectonic force.',
    baseStats: { atk: 94, mag: 18, def: 32, spd: 18, crit: 22, hpBonus: 295, wardBonus: 78, resBonus: 12 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Great Trilithon Collapse',
      description: '+32% Boss Damage, +36% Ward Shield, and 42% Fire/Earth seismic procs.',
    },
    mythicMod: {
      bossDmgBonusPct: 32,
      wardShieldPct: 36,
      elementalProc: { element: 'fire', chance: 0.42, powerPct: 46 },
    },
  },
  {
    templateId: 'sh_t9_solstice_omniscepter',
    name: 'Leyline Scepter',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['mage', 'blood_mage', 'shadowmancer'],
    icon: 'item_orn_brahmanda_scepter',
    lore: 'Ornate Stonehenge catalyst channeling every solstice horizon line simultaneously.',
    baseStats: { atk: 16, mag: 102, def: 24, spd: 25, crit: 22, hpBonus: 230, wardBonus: 96, resBonus: 14 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Horizon Alignment',
      description: '+42% Synergy Power, +34% Storm/Astral potency, and +12 Resource on cast.',
    },
    mythicMod: {
      elementBonus: 'storm',
      bonusPct: 34,
      synergyBonus: 42,
      resourceOnAttack: 12,
      elementalProc: { element: 'storm', chance: 0.45, powerPct: 48 },
    },
  },
  {
    templateId: 'sh_t9_equinox_nightblades',
    name: 'Equinox Blades',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['rogue', 'shadowmancer'],
    icon: 'item_apep_fangs_unlit_duat',
    lore: 'Twin celestial stone-glass blades forged only during total eclipses over Salisbury Plain.',
    baseStats: { atk: 80, mag: 32, def: 18, spd: 40, crit: 34, hpBonus: 185, wardBonus: 58, resBonus: 10 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Eclipse Sever',
      description: '+24% Crit Chance, +28% Boss Damage, and 45% Curse bleed procs.',
    },
    mythicMod: {
      critBonus: 24,
      bossDmgBonusPct: 28,
      elementalProc: { element: 'curse', chance: 0.45, powerPct: 44 },
    },
  },
  {
    templateId: 'sh_t9_worldtree_henge_crook',
    name: 'Avalon Crook',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['warden'],
    icon: 'item_leg_babylon_grimoire_staff',
    lore: 'Ornate living-oak and bluestone staff uniting wild beasts with the megalithic leyline.',
    baseStats: { atk: 50, mag: 70, def: 36, spd: 22, crit: 18, hpBonus: 350, wardBonus: 88, resBonus: 12 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Sovereign Pack of the Henge',
      description: '+58% Summon & Companion Power and +40% starting Ward.',
    },
    mythicMod: {
      summonPowerPct: 58,
      wardShieldPct: 40,
      elementalProc: { element: 'water', chance: 0.36, powerPct: 38 },
    },
  },
  {
    templateId: 'sh_t9_sovereign_trilithon_plate',
    name: 'Sarsen Mail',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'blood_mage', 'shadowmancer'],
    icon: 'item_talos_brass_carapace',
    lore: 'Monumental star-iron armor etched with the complete Stonehenge lunar calendar.',
    baseStats: { atk: 28, mag: 28, def: 78, spd: 18, crit: 16, hpBonus: 410, wardBonus: 135, resBonus: 18 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicAbility: {
      type: 'stat_surge',
      title: 'Immovable Monolith',
      description: 'Reduces all incoming hits by 23% and raises +48% Ward Shield.',
    },
    mythicMod: { wardShieldPct: 48, incomingDmgReducePct: 23, resistancePct: 8 },
  },
  {
    templateId: 'sh_t9_astral_henge_crown',
    name: 'Horizon Crown',
    slot: 'Helmet',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'blood_mage', 'shadowmancer'],
    icon: 'item_apep_crown_horizon_eater',
    lore: 'Hammered solar-gold diadem crowned with twelve miniature bluestone shards.',
    baseStats: { atk: 30, mag: 34, def: 60, spd: 20, crit: 20, hpBonus: 320, wardBonus: 115, resBonus: 16 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicMod: { wardShieldPct: 45, incomingDmgReducePct: 18, synergyBonus: 24 },
  },
  {
    templateId: 'sh_t9_bluestone_astrolabe',
    name: 'Megalith Astrolabe',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'blood_mage', 'shadowmancer'],
    icon: 'item_apep_mirror_ra_barge',
    lore: 'Precision bronze-and-bluestone instrument aligning all twelve world sanctums.',
    baseStats: { atk: 30, mag: 48, def: 50, spd: 24, crit: 20, hpBonus: 260, wardBonus: 130, resBonus: 16 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicMod: { summonPowerPct: 42, resourceOnAttack: 12, synergyBonus: 32 },
  },
  {
    templateId: 'sh_t9_leyline_tassets',
    name: 'Aubrey Greaves',
    slot: 'Legs',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'blood_mage', 'shadowmancer'],
    icon: 'item_orn_legs',
    lore: 'Star-metal pillar greaves anchoring the wearer against titanic dungeon shockwaves.',
    baseStats: { atk: 24, mag: 24, def: 64, spd: 24, crit: 16, hpBonus: 305, wardBonus: 88, resBonus: 14 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicMod: { incomingDmgReducePct: 17, bossDmgBonusPct: 20 },
  },
  {
    templateId: 'sh_t9_equinox_striders',
    name: 'Salisbury Striders',
    slot: 'Feet',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'blood_mage', 'shadowmancer'],
    icon: 'item_orn_feet',
    lore: 'Winged bronze solstice greaves moving between stone rings in a blink.',
    baseStats: { atk: 24, mag: 24, def: 42, spd: 42, crit: 22, hpBonus: 210, wardBonus: 68, resBonus: 12 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicMod: { critBonus: 14, elementalProc: { element: 'wind', chance: 0.34, powerPct: 34 } },
  },
  {
    templateId: 'sh_t9_heart_of_stonehenge',
    name: 'Salisbury Heartstone',
    slot: 'Amulet',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'blood_mage', 'shadowmancer'],
    icon: 'item_orn_obsidian_heart_vessel',
    lore: 'Apex living Preseli crystal pulsing with the accumulated resonance of twenty Stonehenge waves.',
    baseStats: { atk: 34, mag: 36, def: 44, spd: 26, crit: 22, hpBonus: 365, wardBonus: 110, resBonus: 16 },
    isDungeonGear: true,
    dungeonTheme: 'Stonehenge Sanctum',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Apex Megalithic Heart',
      description: '+28% Elemental Damage, +38% Summon Power, and 40% Astral shockwaves.',
    },
    mythicMod: {
      bonusPct: 28,
      summonPowerPct: 38,
      elementalProc: { element: 'astral', chance: 0.4, powerPct: 42 },
    },
  },
  // Apex Tier 9–10 Pyramid Vault Ornate Relics
  {
    templateId: 'pyr_t9_giza_capstone_cuirass',
    name: 'Capstone Raiment',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'blood_mage', 'shadowmancer'],
    icon: 'item_apep_duat_star_shroud',
    lore: 'Ornate solar-gold Pyramid shroud salvaged from the Great Pyramid’s secret chamber.',
    baseStats: { atk: 30, mag: 34, def: 74, spd: 20, crit: 18, hpBonus: 420, wardBonus: 145, resBonus: 18 },
    isDungeonGear: true,
    dungeonTheme: 'Pyramid Vault',
    mythicAbility: {
      type: 'stat_surge',
      title: 'Pharaoh’s Eternal Horizon',
      description: 'Reduces incoming hits by 24%, grants +50% Ward Shield, and +10% Resistance.',
    },
    mythicMod: { wardShieldPct: 50, incomingDmgReducePct: 24, resistancePct: 10 },
  },
  {
    templateId: 'pyr_t9_pharaoh_crown_uluru',
    name: 'Pschent Crown',
    slot: 'Helmet',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'blood_mage', 'shadowmancer'],
    icon: 'item_apep_crown_horizon_eater',
    lore: 'Ornate Pschent sun-crown forged across Giza and the Qorikancha pyramids.',
    baseStats: { atk: 32, mag: 38, def: 58, spd: 24, crit: 22, hpBonus: 335, wardBonus: 122, resBonus: 16 },
    isDungeonGear: true,
    dungeonTheme: 'Dreamtime Monolith',
    mythicMod: { wardShieldPct: 46, synergyBonus: 28, critBonus: 10 },
  },
  {
    templateId: 'pyr_t9_crimson_duat_blade',
    name: 'Eternity Khopesh',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['blood_mage', 'warrior', 'rogue'],
    icon: 'item_basic_copper_khopesh',
    lore: 'Ornate curved obsidian-and-ruby blade forged inside the deepest Pyramid Vaults.',
    baseStats: { atk: 88, mag: 62, def: 26, spd: 28, crit: 28, hpBonus: 340, wardBonus: 105, resBonus: 14 },
    isDungeonGear: true,
    dungeonTheme: 'Pyramid Vault',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Eternal Duat Siphon',
      description: '+32% Boss Damage, +36% Blood/Fire potency, and 45% Bleed procs.',
    },
    mythicMod: {
      bossDmgBonusPct: 32,
      bonusPct: 36,
      statusOnHit: { id: 'bleeding', chance: 0.45 },
    },
  },
  {
    templateId: 'pyr_t9_scarab_sovereign_seal',
    name: 'Scarab Heart',
    slot: 'Amulet',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'blood_mage', 'shadowmancer'],
    icon: 'item_orn_obsidian_heart_vessel',
    lore: 'Apex lapis-and-gold scarab relic sealing twenty pyramid waves of ancient guardians.',
    baseStats: { atk: 34, mag: 40, def: 44, spd: 26, crit: 24, hpBonus: 380, wardBonus: 120, resBonus: 17 },
    isDungeonGear: true,
    dungeonTheme: 'Pyramid Vault',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Capstone Resonance',
      description: '+30% Elemental Damage, +38% Ward Shield, and 40% Fire shockwaves.',
    },
    mythicMod: {
      bonusPct: 30,
      wardShieldPct: 38,
      elementalProc: { element: 'fire', chance: 0.4, powerPct: 44 },
    },
  },

  // --- REGIONAL BIOME VAULT EXCLUSIVES ---
  {
    templateId: 'glac_t3_narwhal_glaive',
    name: 'Thule Harpoon',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 3,
    allowedClasses: ['warrior', 'warden', 'rogue'],
    icon: 'item_adv_vajra_spear',
    lore: 'Spiral narwhal-tusk spear forged inside Greenland’s aurora ice-barrows.',
    baseStats: { atk: 44, mag: 18, def: 14, spd: 15, crit: 15, hpBonus: 88, wardBonus: 32, resBonus: 6 },
    isDungeonGear: true,
    dungeonTheme: 'Glacial Vault',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Rime-Tusk Surge',
      description: '+18% Water/Frost potency and 34% chance to Drench targets.',
    },
    mythicMod: {
      elementBonus: 'water',
      bonusPct: 18,
      statusOnHit: { id: 'drenched', chance: 0.34 },
    },
  },
  {
    templateId: 'glac_t3_sedna_permafrost_ward',
    name: 'Glacial Aegis',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 3,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'shadowmancer'],
    icon: 'item_orn_caldera_tower',
    lore: 'Clear glacial quartz buckler chilling incoming strikes across the pack-ice.',
    baseStats: { atk: 10, mag: 22, def: 32, spd: 11, crit: 10, hpBonus: 105, wardBonus: 48, resBonus: 8 },
    isDungeonGear: true,
    dungeonTheme: 'Glacial Vault',
    mythicMod: { wardShieldPct: 22, incomingDmgReducePct: 11 },
  },
  {
    templateId: 'rune_t4_futhark_storm_axe',
    name: 'Futhark Axe',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 4,
    allowedClasses: ['warrior', 'warden'],
    icon: 'item_orn_crimson_labrys',
    lore: 'Runecarved bearded battleaxe tempered in Scandinavian fjord lightning.',
    baseStats: { atk: 52, mag: 16, def: 16, spd: 14, crit: 15, hpBonus: 112, wardBonus: 40, resBonus: 7 },
    isDungeonGear: true,
    dungeonTheme: 'Runestone Barrow',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Skald Thunder-Rune',
      description: '+20% Storm potency and 32% Storm shockwave procs.',
    },
    mythicMod: {
      elementBonus: 'storm',
      bonusPct: 20,
      elementalProc: { element: 'storm', chance: 0.32, powerPct: 28 },
    },
  },
  {
    templateId: 'panth_t5_aquila_gladius',
    name: 'Aquila Blade',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 5,
    allowedClasses: ['warrior', 'rogue'],
    icon: 'item_greece_kopis',
    lore: 'Gilded consular broadblade retrieved from Europe’s subterranean Pantheon Labyrinth.',
    baseStats: { atk: 56, mag: 18, def: 18, spd: 17, crit: 18, hpBonus: 132, wardBonus: 48, resBonus: 9 },
    isDungeonGear: true,
    dungeonTheme: 'Imperial Pantheon',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Testudo Breaker',
      description: '+20% Boss Damage and +14% Crit Chance.',
    },
    mythicMod: { bossDmgBonusPct: 20, critBonus: 14 },
  },
  {
    templateId: 'panth_t5_marble_aegis',
    name: 'Forum Aegis',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 5,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'shadowmancer'],
    icon: 'aegis_of_knossos',
    lore: 'Bronze-embossed Roman scutum blessed beneath Alpine chimera-flame.',
    baseStats: { atk: 16, mag: 22, def: 42, spd: 12, crit: 10, hpBonus: 148, wardBonus: 66, resBonus: 11 },
    isDungeonGear: true,
    dungeonTheme: 'Imperial Pantheon',
    mythicMod: { wardShieldPct: 25, incomingDmgReducePct: 14 },
  },
  {
    templateId: 'kush_t7_chapungu_spear',
    name: 'Chapungu Spear',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 7,
    allowedClasses: ['warrior', 'warden', 'rogue'],
    icon: 'item_adv_vajra_spear',
    lore: 'Ceremonial savanna lightning-lance carved inside Great Zimbabwe’s Monolith Vault.',
    baseStats: { atk: 68, mag: 34, def: 22, spd: 20, crit: 20, hpBonus: 210, wardBonus: 72, resBonus: 12 },
    isDungeonGear: true,
    dungeonTheme: 'Kushite Monolith',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Savanna Monolith Bolt',
      description: '+26% Storm potency and 36% Storm lightning procs.',
    },
    mythicMod: {
      elementBonus: 'storm',
      bonusPct: 26,
      elementalProc: { element: 'storm', chance: 0.36, powerPct: 36 },
    },
  },
  {
    templateId: 'kush_t8_meroe_carapace',
    name: 'Meroe Carapace',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 8,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'blood_mage', 'shadowmancer'],
    icon: 'item_talos_brass_carapace',
    lore: 'Hammered Nubian electrum breastplate forged for the Kandake’s monolith wardens.',
    baseStats: { atk: 24, mag: 28, def: 62, spd: 16, crit: 14, hpBonus: 310, wardBonus: 112, resBonus: 15 },
    isDungeonGear: true,
    dungeonTheme: 'Kushite Monolith',
    mythicMod: { wardShieldPct: 36, incomingDmgReducePct: 18, resistancePct: 8 },
  },
  {
    templateId: 'step_t7_vasuki_wheel',
    name: 'Stepwell Chakra',
    slot: 'Off-Hand',
    rarity: 'Ornate',
    minTier: 7,
    allowedClasses: ['mage', 'warden', 'shadowmancer', 'blood_mage'],
    icon: 'item_leg_veda_yantra_wheel',
    lore: 'Spinning bronze astronomical chakra salvaged from the submerged thirteenth tier of Chand Baori.',
    baseStats: { atk: 18, mag: 62, def: 28, spd: 22, crit: 18, hpBonus: 215, wardBonus: 98, resBonus: 14 },
    isDungeonGear: true,
    dungeonTheme: 'Lotus Stepwell',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Stepwell Monsoon Mandala',
      description: '+26% Synergy Damage and restores +10 Resource per cast.',
    },
    mythicMod: { synergyBonus: 26, resourceOnAttack: 10, wardShieldPct: 28 },
  },
  {
    templateId: 'step_t8_saraswati_scepter',
    name: 'Vasuki Crook',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 8,
    allowedClasses: ['mage', 'warden', 'shadowmancer'],
    icon: 'item_orn_brahmanda_scepter',
    lore: 'Serpent-coiled Vedic staff resonating with sunken lotus stepwell acoustics.',
    baseStats: { atk: 20, mag: 78, def: 24, spd: 22, crit: 20, hpBonus: 250, wardBonus: 102, resBonus: 14 },
    isDungeonGear: true,
    dungeonTheme: 'Lotus Stepwell',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Churning Patala Tide',
      description: '+28% Water/Astral potency and 38% Poison procs.',
    },
    mythicMod: {
      bonusPct: 28,
      statusOnHit: { id: 'venom', chance: 0.38 },
    },
  },
  {
    templateId: 'pag_t8_haojing_cauldron_halberd',
    name: 'Cauldron Halberd',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 8,
    allowedClasses: ['warrior', 'warden', 'blood_mage'],
    icon: 'item_weapon_firepike',
    lore: 'Jade-inlaid Zhou bronze polearm guarded atop Haojing’s ninth pagoda roof.',
    baseStats: { atk: 76, mag: 32, def: 28, spd: 20, crit: 20, hpBonus: 265, wardBonus: 88, resBonus: 13 },
    isDungeonGear: true,
    dungeonTheme: 'Imperial Pagoda',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Dynastic Cauldron Decree',
      description: '+26% Boss Damage and 36% Earth seismic shockwaves.',
    },
    mythicMod: {
      bossDmgBonusPct: 26,
      elementalProc: { element: 'earth', chance: 0.36, powerPct: 38 },
    },
  },
  {
    templateId: 'pag_t8_jade_lamellar',
    name: 'Haojing Lamellar',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 8,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'blood_mage', 'shadowmancer'],
    icon: 'item_leg_terracotta_lamellar',
    lore: 'Interlocking nephrite-and-bronze armor plates from the Imperial Pagoda armory.',
    baseStats: { atk: 22, mag: 26, def: 64, spd: 18, crit: 15, hpBonus: 320, wardBonus: 118, resBonus: 15 },
    isDungeonGear: true,
    dungeonTheme: 'Imperial Pagoda',
    mythicMod: { wardShieldPct: 38, incomingDmgReducePct: 19 },
  },
  {
    templateId: 'torii_t9_kurama_gale_fan',
    name: 'Kurama Blades',
    slot: 'Weapon',
    weaponHandedness: 'one_handed',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['rogue', 'shadowmancer', 'warrior'],
    icon: 'item_orn_scorpion_stiletto',
    lore: 'Twin tengu wind-daggers blessed beneath Mount Kurama’s vermilion torii gates.',
    baseStats: { atk: 82, mag: 44, def: 20, spd: 36, crit: 30, hpBonus: 270, wardBonus: 86, resBonus: 14 },
    isDungeonGear: true,
    dungeonTheme: 'Torii Shrine',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Tengu Mountain Gale',
      description: '+22% Crit Chance and 42% Curse foxfire procs.',
    },
    mythicMod: {
      critBonus: 22,
      elementalProc: { element: 'curse', chance: 0.42, powerPct: 42 },
    },
  },
  {
    templateId: 'torii_t9_kitsune_garb',
    name: 'Inari Shroud',
    slot: 'Armor',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['warrior', 'mage', 'rogue', 'warden', 'blood_mage', 'shadowmancer'],
    icon: 'item_orn_crimson_shinobi_garb',
    lore: 'Silk mountain-ascetic vestments woven with nine-tail foxfire wards.',
    baseStats: { atk: 30, mag: 36, def: 66, spd: 28, crit: 22, hpBonus: 375, wardBonus: 138, resBonus: 17 },
    isDungeonGear: true,
    dungeonTheme: 'Torii Shrine',
    mythicMod: { wardShieldPct: 44, incomingDmgReducePct: 22, synergyBonus: 24 },
  },
  {
    templateId: 'dream_t9_uluru_songline_spear',
    name: 'Songline Spear',
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    rarity: 'Ornate',
    minTier: 9,
    allowedClasses: ['warrior', 'warden', 'mage', 'shadowmancer'],
    icon: 'item_raid_leek_lance',
    lore: 'Quartz-tipped Outback monolith lance humming with Tier 10 Dreamtime storms.',
    baseStats: { atk: 84, mag: 84, def: 28, spd: 26, crit: 24, hpBonus: 390, wardBonus: 130, resBonus: 16 },
    isDungeonGear: true,
    dungeonTheme: 'Dreamtime Monolith',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Songline Zenith Storm',
      description: '+32% Boss Damage, +34% Synergy Power, and 42% Astral bursts.',
    },
    mythicMod: {
      bossDmgBonusPct: 32,
      synergyBonus: 34,
      elementalProc: { element: 'astral', chance: 0.42, powerPct: 46 },
    },
  },
];

// =============================================================================
// STONEHENGE & PYRAMID 20-WAVE MEGALITHIC DUNGEONS
// =============================================================================
export const STONEHENGE_DUNGEONS: Record<string, StonehengeDungeonDef> = {
  dungeon_stonehenge_sarsen: {
    id: 'dungeon_stonehenge_sarsen',
    name: 'The Whispering Barrows',
    subtitle: 'Salisbury Downs · 20-Wave Ancient Barrow Gauntlet',
    themeKind: 'Stonehenge Sanctum',
    biome: 'uk',
    lore: 'Descend beneath moss-covered earthen barrow-mounds framed by carved Celtic knotwork and flickering pale-blue will-o’-the-wisps. Twenty escalating waves of barrow wights and Celtic guardians defend the burial vault.',
    accentHex: '#4ADE80',
    bossEnemyId: 'stonehenge_trilithon_boss',
    bossSprite: 'standing_stone_warden',
    vanguardEnemyIds: ['celtic_woad_raider', 'pictish_boar_skirmisher'],
    guardianEnemyIds: ['iceni_chariot_spearmaiden', 'druidic_wicker_stalker', 'kelpie_loch_kelpfiend'],
    championEnemyIds: ['standing_stone_warden', 'pictish_silver_charioteer'],
    featuredLootIds: [
      'sh_t1_sarsen_greatsword',
      'sh_t1_bluestone_crook',
      'sh_t4_megalith_axe',
      'sh_t7_trilithon_halberd',
      'sh_t9_heart_of_stonehenge',
    ],
  },
  dungeon_avebury_solstice: {
    id: 'dungeon_avebury_solstice',
    name: 'Avebury Solstice Henge',
    subtitle: 'Northern Albion · 20-Wave Mist-Ring Gauntlet',
    themeKind: 'Stonehenge Sanctum',
    biome: 'uk',
    lore: 'An ancient northern stone ring veiled in silver solstice mist. Fae knights, barrow beasts, and Queen Mab’s solstice court test adventurers up to +1 Tier beyond their rank.',
    accentHex: '#5EEAD4',
    bossEnemyId: 'avebury_solstice_boss',
    bossSprite: 'cernunnos_boss',
    vanguardEnemyIds: ['pictish_boar_skirmisher', 'celtic_woad_raider'],
    guardianEnemyIds: ['kelpie_loch_kelpfiend', 'druidic_wicker_stalker', 'iceni_chariot_spearmaiden'],
    championEnemyIds: ['pictish_silver_charioteer', 'standing_stone_warden'],
    featuredLootIds: [
      'sh_t1_heelstone_fangs',
      'sh_t1_equinox_circlet',
      'sh_t4_mist_shroud',
      'sh_t7_eclipse_stiletto',
      'sh_t9_worldtree_henge_crook',
    ],
  },
  dungeon_thule_glacier: {
    id: 'dungeon_thule_glacier',
    name: 'Thule Ice-Barrow Vault',
    subtitle: 'Greenland Pack-Ice · 20-Wave Glacial Vault',
    themeKind: 'Glacial Vault',
    biome: 'greenland',
    lore: 'Descend beneath aurora-lit basalt glaciers carved by ancient Dorset and Thule mariners. Survive bone-chimeras and glacier wights to face Sedna-Tupilaq.',
    accentHex: '#7DD3FC',
    bossEnemyId: 'thule_glacier_boss',
    bossSprite: 'tupilaq_bone_chimera',
    vanguardEnemyIds: ['skraeling_narwhal_hunter', 'thule_frost_stalker'],
    guardianEnemyIds: ['inuit_qivittoq_wanderer', 'glacier_wight', 'norse_draugr_mariner'],
    championEnemyIds: ['glacier_wight', 'tupilaq_bone_chimera'],
    featuredLootIds: [
      'glac_t3_narwhal_glaive',
      'glac_t3_sedna_permafrost_ward',
      'sh_t1_ogham_ward_buckler',
      'sh_t4_mist_shroud',
    ],
  },
  dungeon_jelling_runestone: {
    id: 'dungeon_jelling_runestone',
    name: 'Jelling Runic Stone-Ring',
    subtitle: 'Scandinavian Fjord · 20-Wave Runestone Barrow',
    themeKind: 'Runestone Barrow',
    biome: 'scandinavia',
    lore: 'Frost-rimmed Elder Futhark monoliths echo with Skald war-horns. Endure draugr shieldwalls and whetstone giants to claim enchanted Norse Runestone relics.',
    accentHex: '#38BDF8',
    bossEnemyId: 'jelling_runestone_boss',
    bossSprite: 'nordic_runestone_troll',
    vanguardEnemyIds: ['norse_draugr_mariner', 'viking_ulfhednar'],
    guardianEnemyIds: ['jomsviking_shieldbreaker', 'nidhogg_root_wyrmling'],
    championEnemyIds: ['nordic_runestone_troll', 'valkyrie_shieldmaiden'],
    featuredLootIds: [
      'rune_t4_futhark_storm_axe',
      'sh_t7_runestone_helm',
      'sh_t4_windstone_boots',
      'sh_t9_pendragon_sarsen_axe',
    ],
  },
  dungeon_pantheon_forum: {
    id: 'dungeon_pantheon_forum',
    name: 'Alpine Pantheon Labyrinth',
    subtitle: 'Continental Europe · 20-Wave Imperial Crypt',
    themeKind: 'Imperial Pantheon',
    biome: 'europe',
    lore: 'Enter the subterranean marble labyrinth beneath Europe’s classical forums. Break Gallic vanguard phalanxes, Roman automata, and Pontifex Mars himself.',
    accentHex: '#FB923C',
    bossEnemyId: 'pantheon_forum_boss',
    bossSprite: 'chimera_boss',
    vanguardEnemyIds: ['gaul_iron_chieftain', 'iberic_falcata_rebel'],
    guardianEnemyIds: ['roman_legion_automaton', 'thracian_falx_duelist', 'leshy_hercynian_stalker'],
    championEnemyIds: ['alpine_glacial_griffin', 'roman_legion_automaton'],
    featuredLootIds: [
      'panth_t5_aquila_gladius',
      'panth_t5_marble_aegis',
      'sh_t4_megalith_axe',
      'sh_t7_sarsen_aegis',
    ],
  },
  dungeon_carpathian_megalith: {
    id: 'dungeon_carpathian_megalith',
    name: 'Carpathian Blood-Crypt',
    subtitle: 'Eastern Steppe · 20-Wave Crimson Vault',
    themeKind: 'Blood-Crypt Sanctum',
    biome: 'eastern_europe',
    lore: 'Black basalt standing stones drenched in ancient blood-rites. Vampire stalkers, strigoi knights, and Koschei the Deathless await at the twentieth wave.',
    accentHex: '#FB7185',
    bossEnemyId: 'carpathian_megalith_boss',
    bossSprite: 'koschei_deathless_lich',
    vanguardEnemyIds: ['carpathian_blood_hound', 'boyar_iron_halberdier'],
    guardianEnemyIds: ['carpathian_vampire_stalker', 'nosferatu_crypt_fiend', 'vodyanoi_swamp_demon'],
    championEnemyIds: ['wallachian_strigoi_knight', 'baba_yaga_crone'],
    featuredLootIds: [
      'sh_t7_bloodhenge_catalyst',
      'sh_t7_hemomancer_plate',
      'sh_t9_solstice_omniscepter',
      'sh_t9_sovereign_trilithon_plate',
    ],
  },

  // --- PYRAMID, MONOLITH & EASTERN VAULT DUNGEONS ---
  dungeon_giza_pyramid: {
    id: 'dungeon_giza_pyramid',
    name: 'Great Pyramid of Giza',
    subtitle: 'Nile Delta · 20-Wave Pharaonic Duat Pyramid',
    themeKind: 'Pyramid Vault',
    biome: 'mediterranean',
    lore: 'Breach the descending limestone passages beneath the Great Pyramids of Giza. Battle Duat jackal sentinels and gorgon tomb-wardens to face Khufu-Ra in the King’s Chamber.',
    accentHex: '#FBBF24',
    bossEnemyId: 'giza_pyramid_boss',
    bossSprite: 'anubis_duat_jackal',
    vanguardEnemyIds: ['spartan_bronze_hoplite', 'assyrian_siege_immortal'],
    guardianEnemyIds: ['minotaur_raider', 'clay_golem', 'gorgon_aegean_petrifier'],
    championEnemyIds: ['anubis_duat_jackal', 'gorgon_aegean_petrifier'],
    featuredLootIds: [
      'pyr_t5_scarab_mirror_ward',
      'pyr_t7_khufu_ankh_scepter',
      'pyr_t7_giza_royal_khopesh',
      'pyr_t9_giza_capstone_cuirass',
      'pyr_t9_scarab_sovereign_seal',
    ],
  },
  dungeon_ur_ziggurat: {
    id: 'dungeon_ur_ziggurat',
    name: 'Great Ziggurat of Eridu',
    subtitle: 'Mesopotamia · 20-Wave Stepped Ziggurat',
    themeKind: 'Pyramid Vault',
    biome: 'mediterranean',
    lore: 'Ascend the seven mud-brick terraces of Sumer’s oldest stepped pyramid. Silt golems, Nineveh lancers, and Pazuzu guard the high Abzu vault.',
    accentHex: '#F59E0B',
    bossEnemyId: 'ur_ziggurat_boss',
    bossSprite: 'clay_golem',
    vanguardEnemyIds: ['assyrian_siege_immortal', 'spartan_bronze_hoplite'],
    guardianEnemyIds: ['clay_golem', 'minotaur_raider', 'anubis_duat_jackal'],
    championEnemyIds: ['gorgon_aegean_petrifier', 'clay_golem'],
    featuredLootIds: [
      'pyr_t7_ziggurat_scale_plate',
      'pyr_t7_pharaoh_blood_chalice',
      'pyr_t9_crimson_duat_blade',
      'pyr_t5_scarab_mirror_ward',
    ],
  },
  dungeon_zimbabwe_monolith: {
    id: 'dungeon_zimbabwe_monolith',
    name: 'Great Zimbabwe Monolith Vault',
    subtitle: 'Sub-Saharan Savanna · 20-Wave Kushite Sanctuary',
    themeKind: 'Kushite Monolith',
    biome: 'africa',
    lore: 'Pass through mortarless granite towers and Nubian archer bastions to challenge Mansa Chapungu atop the ancestral eagle monolith.',
    accentHex: '#F59E0B',
    bossEnemyId: 'zimbabwe_monolith_boss',
    bossSprite: 'zimbabwe_stone_guardian',
    vanguardEnemyIds: ['mali_savanna_lancer', 'kandake_royal_spear'],
    guardianEnemyIds: ['nubian_kushite_archer', 'songhai_sofa_shieldman', 'zimbabwe_stone_guardian'],
    championEnemyIds: ['zimbabwe_stone_guardian', 'impundulu_storm_bird'],
    featuredLootIds: [
      'kush_t7_chapungu_spear',
      'kush_t8_meroe_carapace',
      'pyr_t7_giza_royal_khopesh',
      'pyr_t9_scarab_sovereign_seal',
    ],
  },
  dungeon_xibalba_pyramid: {
    id: 'dungeon_xibalba_pyramid',
    name: 'Stepped Temple of Chichen Itza',
    subtitle: 'Mesoamerica · 20-Wave Cenote Ziggurat',
    themeKind: 'Xibalba Ziggurat',
    biome: 'north_america',
    lore: 'Climb ninety-one misted limestone stairs rising above the Maya cenote canopy. Outlast jaguar stalkers and eagle knights to defeat Hun-Came atop the summit altar.',
    accentHex: '#34D399',
    bossEnemyId: 'xibalba_pyramid_boss',
    bossSprite: 'aztec_eagle_champion',
    vanguardEnemyIds: ['iroquois_warclub_scout', 'cahokia_falcon_warrior'],
    guardianEnemyIds: ['jaguar_stalker', 'purepecha_copper_axeman'],
    championEnemyIds: ['aztec_eagle_champion', 'wendigo_frost_hunger'],
    featuredLootIds: [
      'pyr_t4_xibalba_macuahuitl',
      'pyr_t5_cenote_feather_helm',
      'pyr_t7_giza_royal_khopesh',
      'pyr_t9_crimson_duat_blade',
    ],
  },
  dungeon_inti_pyramid: {
    id: 'dungeon_inti_pyramid',
    name: 'Solar Citadel of Qorikancha',
    subtitle: 'High Andes · 20-Wave Inti Sun-Citadel',
    themeKind: 'Andean Sun-Citadel',
    biome: 'south_america',
    lore: 'Ascend golden Inca stone terraces built to mirror the solstice sky. Shatter Inti stone golems and celestial serpents before Manco Capac’s throne.',
    accentHex: '#FACC15',
    bossEnemyId: 'inti_pyramid_boss',
    bossSprite: 'andean_inti_golem',
    vanguardEnemyIds: ['inca_sinchi_maceman', 'moche_condor_lancer'],
    guardianEnemyIds: ['andean_inti_golem', 'mapuche_toqui_lancer'],
    championEnemyIds: ['nazca_geoglyph_wisp', 'amaru_cloud_serpent'],
    featuredLootIds: [
      'pyr_t4_inti_solar_staff',
      'pyr_t5_scarab_mirror_ward',
      'pyr_t7_khufu_ankh_scepter',
      'pyr_t9_giza_capstone_cuirass',
    ],
  },
  dungeon_saraswati_stepwell: {
    id: 'dungeon_saraswati_stepwell',
    name: 'Chand Baori Lotus Stepwell',
    subtitle: 'Vedic Heartland · 20-Wave Sunken Stepwell',
    themeKind: 'Lotus Stepwell',
    biome: 'asia',
    lore: 'Descend thirteen hundred geometric sandstone stairs into monsoon-flooded subterranean chambers guarded by Astral Nagas and Nagaraja Vasuki.',
    accentHex: '#38BDF8',
    bossEnemyId: 'saraswati_stepwell_boss',
    bossSprite: 'astral_naga',
    vanguardEnemyIds: ['kshatriya_urumi_duelist', 'astral_naga'],
    guardianEnemyIds: ['vedic_yaksha_monk', 'astral_naga'],
    championEnemyIds: ['garuda_solar_raptor', 'vedic_yaksha_monk'],
    featuredLootIds: [
      'step_t7_vasuki_wheel',
      'step_t8_saraswati_scepter',
      'pyr_t7_khufu_ankh_scepter',
      'sh_t9_solstice_omniscepter',
    ],
  },
  dungeon_haojing_pagoda: {
    id: 'dungeon_haojing_pagoda',
    name: 'Bronze Pagoda of Haojing',
    subtitle: 'Silk Steppe · 20-Wave Imperial Pagoda',
    themeKind: 'Imperial Pagoda',
    biome: 'asia',
    lore: 'Ascend nine jade-eaved pagoda tiers defended by terracotta sentinels and gilded cataphracts to face Jade Marshal Li.',
    accentHex: '#C084FC',
    bossEnemyId: 'haojing_pagoda_boss',
    bossSprite: 'jade_general',
    vanguardEnemyIds: ['scythian_gilded_cataphract', 'terracotta_sentinel'],
    guardianEnemyIds: ['terracotta_sentinel', 'vedic_yaksha_monk'],
    championEnemyIds: ['garuda_solar_raptor', 'terracotta_sentinel'],
    featuredLootIds: [
      'pag_t8_haojing_cauldron_halberd',
      'pag_t8_jade_lamellar',
      'sh_t7_trilithon_halberd',
      'sh_t9_sovereign_trilithon_plate',
    ],
  },
  dungeon_kurama_pagoda: {
    id: 'dungeon_kurama_pagoda',
    name: 'Kurama Torii Spirit-Pagoda',
    subtitle: 'Mount Kurama · 20-Wave Vermilion Shrine',
    themeKind: 'Torii Shrine',
    biome: 'japan',
    lore: 'Climb misted cedar stairs through crimson torii arches haunted by Inari foxfire, Sohei warrior-monks, and Sōjōbō Tengu-King.',
    accentHex: '#F472B6',
    bossEnemyId: 'kurama_pagoda_boss',
    bossSprite: 'yamato_tengu_duelist',
    vanguardEnemyIds: ['jomon_clay_dogu', 'emishi_warabite_rider'],
    guardianEnemyIds: ['sohei_naginata_monk', 'yamato_tengu_duelist'],
    championEnemyIds: ['kitsune_shrine_spirit', 'oni_iron_kanabo'],
    featuredLootIds: [
      'torii_t9_kurama_gale_fan',
      'torii_t9_kitsune_garb',
      'sh_t9_equinox_nightblades',
      'sh_t9_solstice_omniscepter',
    ],
  },
  dungeon_uluru_sun_sanctum: {
    id: 'dungeon_uluru_sun_sanctum',
    name: 'Ochre Dreamtime Monolith',
    subtitle: 'Australian Outback · 20-Wave Songline Trial',
    themeKind: 'Dreamtime Monolith',
    biome: 'australia',
    lore: 'The apex Tier 10+ desert monolith echoing with Dreamtime storms. Survive bunyips, dingo spirits, and Altjira’s blinding capstone trial.',
    accentHex: '#FB923C',
    bossEnemyId: 'uluru_pyramid_boss',
    bossSprite: 'baiame_avatar_boss',
    vanguardEnemyIds: ['wandjina_spirit', 'mimi_rock_art_shadow'],
    guardianEnemyIds: ['billabong_bunyip', 'uluru_dreamtime_dingo'],
    championEnemyIds: ['yowie_red_ridge_titan', 'uluru_dreamtime_dingo'],
    featuredLootIds: [
      'dream_t9_uluru_songline_spear',
      'pyr_t9_pharaoh_crown_uluru',
      'pyr_t9_crimson_duat_blade',
      'pyr_t9_scarab_sovereign_seal',
    ],
  },
  dungeon_knossos_labyrinth: {
    id: 'dungeon_knossos_labyrinth',
    name: 'Labyrinth of Knossos',
    subtitle: 'Crete · 20-Wave Minoan Bronze Maze',
    themeKind: 'Minoan Labyrinth',
    biome: 'ancient_greece',
    lore: 'Navigate Daedalus’s brass-walled Cretan labyrinth guarded by bull-leapers, clockwork automatons, and Asterion the Minotaur.',
    accentHex: '#F59E0B',
    bossEnemyId: 'greek_boss_t7_asterion',
    bossSprite: 'minotaur_raider',
    vanguardEnemyIds: ['knossos_bull_dancer', 'attic_hoplite_phalanxer'],
    guardianEnemyIds: ['daedalus_bronze_sentinel', 'labyrinth_minotaur_brute'],
    championEnemyIds: ['labyrinth_minotaur_brute', 'scylla_reef_hydra'],
    featuredLootIds: [
      'sh_t7_trilithon_halberd',
      'pyr_t9_pharaoh_crown_uluru',
    ],
  },
};

interface StoryDungeonSeed {
  id: string;
  templateId: string;
  act: number;
  subZoneId: string;
  subZoneName: string;
  name: string;
  questTitle: string;
  progressionKeyName: string;
  unlocksZoneId: string;
  unlocksHibernia?: boolean;
  biome?: BiomeId;
  lore: string;
}

const STORY_BIBLE_DUNGEON_SEEDS: StoryDungeonSeed[] = [
  // Act 1: Albion
  { id: 'dungeon_act1_stonehenge', templateId: 'dungeon_stonehenge_sarsen', act: 1, subZoneId: 'zone_act1_breton', subZoneName: 'Breton', name: 'Stonehenge', questTitle: 'Stones of the Plain', progressionKeyName: 'Solstice Key', unlocksZoneId: 'zone_act1_east_britannia', lore: 'Confront the fractured solstice megaliths on Salisbury Plain to recover the Solstice Key and break the ward east.' },
  { id: 'dungeon_act1_avebury', templateId: 'dungeon_avebury_solstice', act: 1, subZoneId: 'zone_act1_east_britannia', subZoneName: 'East Britannia', name: 'Avebury', questTitle: 'The Great Circle', progressionKeyName: "Druid's Seal", unlocksZoneId: 'zone_act1_west_britannia', lore: "Cleanse the Great Circle's mist-drenched standing stones to claim the Druid's Seal." },
  { id: 'dungeon_act1_llanberis', templateId: 'dungeon_stonehenge_sarsen', act: 1, subZoneId: 'zone_act1_west_britannia', subZoneName: 'West Britannia', name: 'Llanberis Mine', questTitle: 'Slate and Shadow', progressionKeyName: 'Welsh Crossing Pass', unlocksZoneId: 'zone_act1_hibernia', lore: 'Descend into the flooded Welsh slate shafts to wrest the Welsh Crossing Pass from lingering barrow wights.' },
  { id: 'dungeon_act1_giants_causeway', templateId: 'dungeon_avebury_solstice', act: 1, subZoneId: 'zone_act1_hibernia', subZoneName: 'Hibernia', name: 'Giants Causeway', questTitle: 'The Causeway Crossing', progressionKeyName: 'Gaelic Sea-Chart', unlocksZoneId: 'zone_act1_caledonia', unlocksHibernia: true, lore: 'Clear the hexagonal basalt causeway vaults to unlock travel across Hibernia and chart the sea-lane north to Caledonia.' },

  // Act 2: Scandinavia
  { id: 'dungeon_act2_smuggler_vaults', templateId: 'dungeon_jelling_runestone', act: 2, subZoneId: 'zone_act2_hardangerfjord', subZoneName: 'Hardangerfjord', name: 'Smuggler Vaults', questTitle: 'Echoes in the Fjord', progressionKeyName: 'Runed Longship Pass', unlocksZoneId: 'zone_act2_ribe', lore: 'Raid hidden fjord sea-caves beneath Bergen to reclaim stolen runestones and the Runed Longship Pass.' },
  { id: 'dungeon_act2_aggersborg', templateId: 'dungeon_jelling_runestone', act: 2, subZoneId: 'zone_act2_ribe', subZoneName: 'Ribe & The Wadden Marshes', name: 'Fortress of Aggersborg', questTitle: 'The Sunken Banner', progressionKeyName: 'Jutland Ring-Key', unlocksZoneId: 'zone_act2_gudbrandsdalen', lore: 'Storm the drowned Danish circular ring-fortress and recover the Jutland Ring-Key.' },
  { id: 'dungeon_act2_kongsberg', templateId: 'dungeon_jelling_runestone', act: 2, subZoneId: 'zone_act2_gudbrandsdalen', subZoneName: 'Gudbrandsdalen', name: 'Mines of Kongsberg', questTitle: 'Vein of the Mountain', progressionKeyName: 'Silver-Vein Key', unlocksZoneId: 'zone_act2_dalecarlia', lore: 'Fight through frost-crusted Norwegian silver shafts to wrest the Silver-Vein Key from Odin’s thralls.' },
  { id: 'dungeon_act2_royal_barrow', templateId: 'dungeon_jelling_runestone', act: 2, subZoneId: 'zone_act2_dalecarlia', subZoneName: 'Dalecarlia', name: 'The Great Royal Barrow', questTitle: 'Blood of the Old Kings', progressionKeyName: 'Svea Crown Seal', unlocksZoneId: 'zone_act2_north_cape', lore: 'Enter the gold-lit Svea royal burial mound to open the northern passage to North Cape and Valhalla.' },

  // Act 3: Central Europe
  { id: 'dungeon_act3_luneburg', templateId: 'dungeon_pantheon_forum', act: 3, subZoneId: 'zone_act3_holstein', subZoneName: 'Holstein & The Elbe Marshes', name: 'Salt-Works of Lüneburg', questTitle: 'Salt and Iron', progressionKeyName: 'Elbe Brine Key', unlocksZoneId: 'zone_act3_harz', biome: 'europe', lore: 'Purge the rusted brine-boilers and salt caverns outside Lübeck to break the blight along the Elbe.' },
  { id: 'dungeon_act3_rammelsberg', templateId: 'dungeon_pantheon_forum', act: 3, subZoneId: 'zone_act3_harz', subZoneName: 'The Harz Mountains', name: 'Rammelsberg', questTitle: 'The Deep Vein', progressionKeyName: 'Harz Iron-Seal', unlocksZoneId: 'zone_act3_black_forest', biome: 'europe', lore: 'Delve into the thousand-year silver adits of Rammelsberg to seize the Harz Iron-Seal.' },
  { id: 'dungeon_act3_burg_rheinfels', templateId: 'dungeon_pantheon_forum', act: 3, subZoneId: 'zone_act3_black_forest', subZoneName: 'The Black Forest', name: 'The Catacombs of Burg Rheinfels', questTitle: 'Toll of the River', progressionKeyName: 'Rhine Toll-Key', unlocksZoneId: 'zone_act3_bohemia', biome: 'europe', lore: 'Breach the Rhine bluff casemates of Burg Rheinfels where iron-armored toll knights bar the river valley.' },
  { id: 'dungeon_act3_sedlec', templateId: 'dungeon_carpathian_megalith', act: 3, subZoneId: 'zone_act3_bohemia', subZoneName: 'The Bohemian Basin', name: 'Crypts of Sedlec', questTitle: 'Bones of the Alchemist', progressionKeyName: 'Alchemical Bone-Key', unlocksZoneId: 'zone_act3_alps', biome: 'europe', lore: 'Descend into bone-lined Bohemian alchemical crypts to unlock the Alpine pass toward The Iron-Wood.' },

  // Act 4: Italy
  { id: 'dungeon_act4_ravenna', templateId: 'dungeon_pantheon_forum', act: 4, subZoneId: 'zone_act4_po_valley', subZoneName: 'The Po Valley', name: 'Cisterns of Ravenna', questTitle: 'Drowned Mosaics', progressionKeyName: 'Mosaic Sluice-Key', unlocksZoneId: 'zone_act4_tuscany', biome: 'southern_europe', lore: 'Wade through flooded marble cisterns glittering with gilded mosaics beneath the Po Delta.' },
  { id: 'dungeon_act4_cerveteri', templateId: 'dungeon_pantheon_forum', act: 4, subZoneId: 'zone_act4_tuscany', subZoneName: 'Tuscany & Maremma', name: 'The Necropolis of Cerveteri', questTitle: 'Whispers of the Tuff', progressionKeyName: 'Etruscan Tuff-Seal', unlocksZoneId: 'zone_act4_abruzzo', biome: 'southern_europe', lore: 'Clear circular volcanic-tuff tombs of storm-woken Etruscan augurs to claim the Etruscan Tuff-Seal.' },
  { id: 'dungeon_act4_rocca_calascio', templateId: 'dungeon_pantheon_forum', act: 4, subZoneId: 'zone_act4_abruzzo', subZoneName: 'Abruzzo', name: 'The Catacombs of Rocca Calascio', questTitle: 'Fortress in the Clouds', progressionKeyName: 'Apennine Watch-Key', unlocksZoneId: 'zone_act4_appian_way', biome: 'southern_europe', lore: 'Scale the sky-piercing limestone keep of Rocca Calascio and purge its high mountain vaults.' },
  { id: 'dungeon_act4_palatine', templateId: 'dungeon_pantheon_forum', act: 4, subZoneId: 'zone_act4_appian_way', subZoneName: 'Appian Way (Lazio)', name: 'Vaults of the Palatine', questTitle: 'Beneath the Marble', progressionKeyName: 'Imperial Arch Key', unlocksZoneId: 'zone_act4_mount_etna', biome: 'southern_europe', lore: 'Uncover buried imperial substructures beneath the Palatine ruins to unbar Mount Etna and Jupiter’s Pantheon.' },

  // Act 5: Egypt
  { id: 'dungeon_act5_kom_el_shoqafa', templateId: 'dungeon_giza_pyramid', act: 5, subZoneId: 'zone_act5_nile_delta', subZoneName: 'The Nile Delta', name: 'Catacombs of Kom El Shoqafa', questTitle: 'Sunken Lighthouse', progressionKeyName: 'Pharos Key', unlocksZoneId: 'zone_act5_memphis', lore: 'Descend three spiraling subterranean tiers beneath Alexandria’s sunken harbor to restore the Pharos Key.' },
  { id: 'dungeon_act5_saqqara', templateId: 'dungeon_giza_pyramid', act: 5, subZoneId: 'zone_act5_memphis', subZoneName: 'The Memphis Necropolis', name: 'Chambers of Saqqara', questTitle: 'Shadow of the Step Pyramid', progressionKeyName: 'Step-Pyramid Seal', unlocksZoneId: 'zone_act5_valley_of_kings', lore: 'Navigate blue-faience corridors beneath Djoser’s Step Pyramid guarded by Duat tomb-wardens.' },
  { id: 'dungeon_act5_tomb_of_seti', templateId: 'dungeon_giza_pyramid', act: 5, subZoneId: 'zone_act5_valley_of_kings', subZoneName: 'The Valley of the Kings', name: 'The Sealed Tomb of Seti', questTitle: 'Tomb of the Star-Gazer', progressionKeyName: "Star-Gazer's Seal", unlocksZoneId: 'zone_act5_aswan', lore: 'Break the lunar seals inside Seti’s celestial burial chamber to recover the Star-Gazer’s Seal.' },
  { id: 'dungeon_act5_unfinished_obelisk', templateId: 'dungeon_ur_ziggurat', act: 5, subZoneId: 'zone_act5_aswan', subZoneName: 'Aswan', name: 'The Unfinished Obelisk', questTitle: 'Granite Gate', progressionKeyName: 'Granite Quarry Key', unlocksZoneId: 'zone_act5_western_desert', lore: 'Fight through rose-granite quarry trenches at Aswan to unlock the Sahara eclipse dunes and Overvoid.' },

  // Act 6: Central Africa
  { id: 'dungeon_act6_ripon_falls', templateId: 'dungeon_zimbabwe_monolith', act: 6, subZoneId: 'zone_act6_the_source', subZoneName: 'The Source (Uganda)', name: 'The Ripon Falls River Caverns', questTitle: 'Behind the Falls', progressionKeyName: 'Cataract Seal', unlocksZoneId: 'zone_act6_serengeti', lore: 'Slip behind roaring Nile cataracts outside Jinja to dispel shadow-beasts clutching the Cataract Seal.' },
  { id: 'dungeon_act6_olorgesailie', templateId: 'dungeon_zimbabwe_monolith', act: 6, subZoneId: 'zone_act6_serengeti', subZoneName: 'The Serengeti', name: 'Olorgesailie', questTitle: 'Glass of the Rift', progressionKeyName: 'Rift Obsidian Key', unlocksZoneId: 'zone_act6_rwenzori', lore: 'Traverse jagged volcanic-glass strata across the Rift basin to claim the Rift Obsidian Key.' },
  { id: 'dungeon_act6_margherita', templateId: 'dungeon_zimbabwe_monolith', act: 6, subZoneId: 'zone_act6_rwenzori', subZoneName: 'The Rwenzori Mountains', name: 'Ice & Stone Vaults of Margherita', questTitle: 'Mist of the Moon-Peaks', progressionKeyName: 'Moon-Glacier Key', unlocksZoneId: 'zone_act6_ituri', lore: 'Ascend glacier-crowned peaks of the Mountains of the Moon to claim the Moon-Glacier Key.' },
  { id: 'dungeon_act6_sunken_foundry', templateId: 'dungeon_zimbabwe_monolith', act: 6, subZoneId: 'zone_act6_ituri', subZoneName: 'Ituri Rainforest', name: 'The Sunken Foundry', questTitle: 'Forged in the Canopy', progressionKeyName: 'Canopy Slag-Key', unlocksZoneId: 'zone_act6_nyiragongo', lore: 'Reclaim ember-glowing iron smelters lost beneath the starless Ituri canopy to reach Nyiragongo and The Crypt.' },

  // Act 7: India
  { id: 'dungeon_act7_badami_elephanta', templateId: 'dungeon_saraswati_stepwell', act: 7, subZoneId: 'zone_act7_western_ghats', subZoneName: 'Western Ghats (Kerala)', name: 'Caves of Badami & Elephanta', questTitle: 'Carved in Basalt', progressionKeyName: 'Basalt Shrine Key', unlocksZoneId: 'zone_act7_thar_desert', lore: 'Battle monolithic basalt guardians inside cliffside Trimurti sanctuaries near Kochi.' },
  { id: 'dungeon_act7_chand_baori', templateId: 'dungeon_saraswati_stepwell', act: 7, subZoneId: 'zone_act7_thar_desert', subZoneName: 'The Thar Desert', name: 'Labyrinth of Chand Baori', questTitle: 'Thirteen Steps Down', progressionKeyName: 'Stepwell Key', unlocksZoneId: 'zone_act7_deccan_plateau', lore: 'Descend thirteen geometric sandstone flights beneath the Thar dunes to claim the Stepwell Key.' },
  { id: 'dungeon_act7_virupaksha', templateId: 'dungeon_saraswati_stepwell', act: 7, subZoneId: 'zone_act7_deccan_plateau', subZoneName: 'The Deccan Plateau', name: 'Virupaksha Vaults', questTitle: 'City of Boulders', progressionKeyName: 'Hampi Boulder Seal', unlocksZoneId: 'zone_act7_ganges_plain', lore: 'Clear subterranean temple halls beneath Hampi’s granite boulder-fields.' },
  { id: 'dungeon_act7_sunken_ghats', templateId: 'dungeon_saraswati_stepwell', act: 7, subZoneId: 'zone_act7_ganges_plain', subZoneName: 'The Ganges Plain', name: 'The Sunken Ghats', questTitle: 'Ashes on the River', progressionKeyName: 'Sacred Ash Key', unlocksZoneId: 'zone_act7_kedarnath', lore: 'Walk the ash-mantled steps beneath the sacred river to unlock Kedarnath Valley and Shiva’s Sanctum.' },

  // Act 8: China
  { id: 'dungeon_act8_jiuxiang', templateId: 'dungeon_haojing_pagoda', act: 8, subZoneId: 'zone_act8_stone_forest', subZoneName: 'The Stone Forest', name: 'Karst Grottoes of Jiuxiang', questTitle: 'Echoes in the Karst', progressionKeyName: 'Karst Lantern Key', unlocksZoneId: 'zone_act8_zhangjiajie', lore: 'Traverse subterranean river caverns beneath Dali’s stone pinnacles to seize the Karst Lantern Key.' },
  { id: 'dungeon_act8_hanging_coffins', templateId: 'dungeon_haojing_pagoda', act: 8, subZoneId: 'zone_act8_zhangjiajie', subZoneName: 'Zhangjiajie', name: 'The Hanging Coffins', questTitle: 'Walkways in the Mist', progressionKeyName: 'Mist-Trestle Seal', unlocksZoneId: 'zone_act8_loess_plateau', lore: 'Fight across swaying cliffside trestles suspended beside ancient Wuling burial vaults.' },
  { id: 'dungeon_act8_mount_li', templateId: 'dungeon_haojing_pagoda', act: 8, subZoneId: 'zone_act8_loess_plateau', subZoneName: 'The Loess Plateau', name: 'Mount Li', questTitle: 'Rivers of Mercury', progressionKeyName: 'Mercury River Key', unlocksZoneId: 'zone_act8_grand_canal', lore: 'Shatter silent ranks of bronze-armed terracotta sentinels guarding Mount Li’s mercury lakes.' },
  { id: 'dungeon_act8_hangzhou_locks', templateId: 'dungeon_haojing_pagoda', act: 8, subZoneId: 'zone_act8_grand_canal', subZoneName: 'The Grand Canal', name: 'Water-Locks of Hangzhou', questTitle: 'Gears of the Canal', progressionKeyName: 'Bronze Sluice-Key', unlocksZoneId: 'zone_act8_mount_huaguo', lore: 'Seize the Bronze Sluice-Key atop Hangzhou’s roaring lockworks to reach Mount Huaguo and The Jade.' },

  // Act 9: Japan
  { id: 'dungeon_act9_takashima', templateId: 'dungeon_kurama_pagoda', act: 9, subZoneId: 'zone_act9_shimabara', subZoneName: 'The Shimabara Coast', name: 'Sea-Vaults of Takashima', questTitle: 'Tide-Carved Shrines', progressionKeyName: 'Tidal Shrine Key', unlocksZoneId: 'zone_act9_kii_peninsula', lore: 'Cleanse sunken tidal sea-vaults outside Nagasaki under falling Hokkaido starlight.' },
  { id: 'dungeon_act9_mount_koya', templateId: 'dungeon_kurama_pagoda', act: 9, subZoneId: 'zone_act9_kii_peninsula', subZoneName: 'The Kii Peninsula', name: 'Reliquary of Mount Kōya', questTitle: 'Lanterns in the Cedar', progressionKeyName: 'Cedar Lantern Key', unlocksZoneId: 'zone_act9_shirakawa_go', lore: 'Follow glowing stone lanterns through towering cedar groves to earn the Cedar Lantern Key.' },
  { id: 'dungeon_act9_iwami_ginzan', templateId: 'dungeon_kurama_pagoda', act: 9, subZoneId: 'zone_act9_shirakawa_go', subZoneName: 'Shirakawa-go', name: 'The Iwami Ginzan Silver Shafts', questTitle: 'Frozen Silver', progressionKeyName: 'Star-Silver Key', unlocksZoneId: 'zone_act9_tohoku', lore: 'Mine star-frosted silver veins from Yokai-besieged Honshu galleries.' },
  { id: 'dungeon_act9_aizu_castle', templateId: 'dungeon_kurama_pagoda', act: 9, subZoneId: 'zone_act9_tohoku', subZoneName: 'The Tohoku Highlands', name: 'Aizu Castle', questTitle: 'Shadows of the Citadel', progressionKeyName: 'Citadel Pass', unlocksZoneId: 'zone_act9_shiretoko', lore: 'Best spectral samurai inside Aizu Castle to open Shiretoko Peninsula and Orin’s Astral Archive.' },

  // Act 10: Eastern European & Russian
  { id: 'dungeon_act10_russky_island', templateId: 'dungeon_carpathian_megalith', act: 10, subZoneId: 'zone_act10_ussuri_taiga', subZoneName: 'The Ussuri Taiga', name: 'Russky Island', questTitle: 'Bunkers of the Bay', progressionKeyName: 'Bastion Key', unlocksZoneId: 'zone_act10_siberian_steppe', lore: 'Clear frost-encrusted sea batteries on Russky Island outside Vladivostok.' },
  { id: 'dungeon_act10_olkhon', templateId: 'dungeon_carpathian_megalith', act: 10, subZoneId: 'zone_act10_siberian_steppe', subZoneName: 'The Siberian Steppe', name: 'Catacombs of Olkhon', questTitle: 'Beneath the Blue Ice', progressionKeyName: 'Blue-Ice Key', unlocksZoneId: 'zone_act10_ural_mountains', lore: 'Descend beneath Baikal’s blue lake-ice into Olkhon’s shamanistic burial crypts.' },
  { id: 'dungeon_act10_demidov', templateId: 'dungeon_carpathian_megalith', act: 10, subZoneId: 'zone_act10_ural_mountains', subZoneName: 'The Ural Mountains', name: 'The Demidov Iron-Works', questTitle: 'Forge of the Divide', progressionKeyName: 'Continental Forge-Seal', unlocksZoneId: 'zone_act10_novgorod', lore: 'Cross the Ural divide through roaring demon-stoked iron foundries.' },
  { id: 'dungeon_act10_volkhov', templateId: 'dungeon_carpathian_megalith', act: 10, subZoneId: 'zone_act10_novgorod', subZoneName: 'Novgorod', name: 'Volkhov Citadel', questTitle: 'Secrets of the Kremlin', progressionKeyName: 'Kremlin Seal', unlocksZoneId: 'zone_act10_kola_peninsula', lore: 'Claim the Kremlin Seal in Volkhov Citadel to unlock the Kola blizzard frontier and Winter-Dark.' },

  // Act 11: Greenland
  { id: 'dungeon_act11_hvalsey', templateId: 'dungeon_thule_glacier', act: 11, subZoneId: 'zone_act11_tunulliarfik', subZoneName: 'Tunulliarfik Fjord', name: 'Undercroft of Hvalsey', questTitle: 'Stones of Hvalsey', progressionKeyName: 'Hvalsey Rune-Key', unlocksZoneId: 'zone_act11_western_archipelago', lore: 'Purge frozen draugr beneath the ruined Norse stone church of Hvalsey.' },
  { id: 'dungeon_act11_soapstone', templateId: 'dungeon_thule_glacier', act: 11, subZoneId: 'zone_act11_western_archipelago', subZoneName: 'The Western Archipelago', name: 'Soapstone Quarries', questTitle: 'Carvers of the Dark Stone', progressionKeyName: 'Carved Lamp-Key', unlocksZoneId: 'zone_act11_disko_bay', lore: 'Reclaim heat-lamps and the Carved Lamp-Key inside dark coastal soapstone cuts.' },
  { id: 'dungeon_act11_kangia', templateId: 'dungeon_thule_glacier', act: 11, subZoneId: 'zone_act11_disko_bay', subZoneName: 'Disko Bay', name: 'Caverns of Kangia', questTitle: 'Heart of the Glacier', progressionKeyName: 'Glacier Heart-Key', unlocksZoneId: 'zone_act11_melville_bay', lore: 'Tunnel into sapphire glacier caverns beneath calving icebergs to take the Glacier Heart-Key.' },
  { id: 'dungeon_act11_ahnighito', templateId: 'dungeon_thule_glacier', act: 11, subZoneId: 'zone_act11_melville_bay', subZoneName: 'Melville Bay', name: 'The Ahnighito Vaults', questTitle: 'Stars Fallen to Earth', progressionKeyName: 'Star-Iron Key', unlocksZoneId: 'zone_act11_humboldt', lore: 'Wrest the Star-Iron Key from fallen-star vaults before marching onto the Humboldt Glacier.' },

  // Act 12: North America
  { id: 'dungeon_act12_cap_diamant', templateId: 'dungeon_xibalba_pyramid', act: 12, subZoneId: 'zone_act12_st_lawrence', subZoneName: 'The St. Lawrence Valley', name: 'The Flooded Casemates of Cap Diamant', questTitle: 'Beneath Cap Diamant', progressionKeyName: 'Citadel Sluice-Key', unlocksZoneId: 'zone_act12_appalachians', lore: 'Clear ice-choked citadel tunnels beneath Quebec City to unlock the Appalachian trail.' },
  { id: 'dungeon_act12_mammoth_cave', templateId: 'dungeon_xibalba_pyramid', act: 12, subZoneId: 'zone_act12_appalachians', subZoneName: 'The Appalachian Mountains', name: 'Mammoth Cave', questTitle: 'The Endless Dark', progressionKeyName: 'Gypsum Lantern Key', unlocksZoneId: 'zone_act12_badlands', lore: 'Brave the fathomless underground limestone riverways of Mammoth Cave.' },
  { id: 'dungeon_act12_homestake', templateId: 'dungeon_xibalba_pyramid', act: 12, subZoneId: 'zone_act12_badlands', subZoneName: 'The Badlands', name: 'Homestake Gold Shafts', questTitle: 'Gold in the Granite', progressionKeyName: 'Deep-Vein Key', unlocksZoneId: 'zone_act12_canyonlands', lore: 'Battle hunger-maddened specters inside deep Black Hills gold shafts.' },
  { id: 'dungeon_act12_sunken_cliff', templateId: 'dungeon_xibalba_pyramid', act: 12, subZoneId: 'zone_act12_canyonlands', subZoneName: 'Canyonlands', name: 'The Sunken Cliff', questTitle: 'Echoes in the Mesa', progressionKeyName: 'Sandstone Pass', unlocksZoneId: 'zone_act12_cascade_woods', lore: 'Ascend sandstone canyon dwellings to reach the Cascade Boreal Woods and The Hunting Grounds.' },

  // Act 13: Central America
  { id: 'dungeon_act13_san_juan_ulua', templateId: 'dungeon_xibalba_pyramid', act: 13, subZoneId: 'zone_act13_gulf_coast', subZoneName: 'The Gulf Coast (Veracruz)', name: 'San Juan de Ulúa', questTitle: 'Tides of Ulúa', progressionKeyName: 'Coral Prison Key', unlocksZoneId: 'zone_act13_valley_of_mexico', lore: 'Sweep cyclonic sea-wraiths out of the coral-stone prison galleries off Veracruz.' },
  { id: 'dungeon_act13_feathered_serpent', templateId: 'dungeon_xibalba_pyramid', act: 13, subZoneId: 'zone_act13_valley_of_mexico', subZoneName: 'The Valley of Mexico', name: 'Feathered-Serpent Tunnel', questTitle: 'River of Mercury', progressionKeyName: 'Quicksilver Seal', unlocksZoneId: 'zone_act13_peten', lore: 'Descend into pyrite-studded tunnels glistening beside rivers of quicksilver beneath the Sun Valley.' },
  { id: 'dungeon_act13_palenque_tikal', templateId: 'dungeon_xibalba_pyramid', act: 13, subZoneId: 'zone_act13_peten', subZoneName: 'Petén Rainforests', name: 'The Catacombs of Palenque & Tikal', questTitle: 'Canopy of Kings', progressionKeyName: 'Jade Sarcophagus Key', unlocksZoneId: 'zone_act13_nicaragua', lore: 'Claim the Jade Sarcophagus Key inside Mayan canopy pyramid crypts.' },
  { id: 'dungeon_act13_ometepe', templateId: 'dungeon_xibalba_pyramid', act: 13, subZoneId: 'zone_act13_nicaragua', subZoneName: 'The Nicaraguan Volcanic Chain', name: 'Ometepe Lava-Tube Vaults', questTitle: 'Twin Fire Peaks', progressionKeyName: 'Twin-Caldera Key', unlocksZoneId: 'zone_act13_yucatan', lore: 'Fight through glowing magma conduits beneath Ometepe’s twin volcanoes to unlock Yucatán and Xibalba.' },

  // Act 14: Caribbean
  { id: 'dungeon_act14_cockpit_country', templateId: 'dungeon_xibalba_pyramid', act: 14, subZoneId: 'zone_act14_jamaica', subZoneName: 'Jamaica', name: 'The Sunken Grottoes of Cockpit Country', questTitle: 'Sinkholes of the Cockpit', progressionKeyName: 'Karst Grotto Key', unlocksZoneId: 'zone_act14_cuba', lore: 'Navigate karst sinkhole caverns above Port Royal to recover the Karst Grotto Key.' },
  { id: 'dungeon_act14_el_morro', templateId: 'dungeon_xibalba_pyramid', act: 14, subZoneId: 'zone_act14_cuba', subZoneName: 'Cuba', name: 'Casemates of El Morro', questTitle: 'Bastion of the Cliffs', progressionKeyName: 'Sea-Bastion Key', unlocksZoneId: 'zone_act14_hispaniola', lore: 'Storm wave-battered coastal cannon galleries guarding the sea-lane to Hispaniola.' },
  { id: 'dungeon_act14_santo_domingo', templateId: 'dungeon_xibalba_pyramid', act: 14, subZoneId: 'zone_act14_hispaniola', subZoneName: 'Hispaniola', name: 'The Flooded Crypts of Santo Domingo', questTitle: 'Sunken Nave', progressionKeyName: 'Bell-Vault Key', unlocksZoneId: 'zone_act14_st_lucia', lore: 'Dive into hurricane-flooded coral stone crypts beneath the ancient cathedral.' },
  { id: 'dungeon_act14_soufriere', templateId: 'dungeon_xibalba_pyramid', act: 14, subZoneId: 'zone_act14_st_lucia', subZoneName: 'St. Lucia', name: 'The Soufrière Sulfur Caldera Tunnels', questTitle: 'Sulfur Spires', progressionKeyName: 'Piton Sulfur Seal', unlocksZoneId: 'zone_act14_barbados', lore: 'Brave brimstone vents beneath the Piton peaks to unseal Barbados Reefs and Huracán’s Eye of the Tempest.' },

  // Act 15: South America
  { id: 'dungeon_act15_castillo_san_felipe', templateId: 'dungeon_inti_pyramid', act: 15, subZoneId: 'zone_act15_sierra_nevada', subZoneName: 'Sierra Nevada', name: 'Castillo San Felipe', questTitle: 'Whispering Tunnels', progressionKeyName: 'Acoustic Bastion Key', unlocksZoneId: 'zone_act15_amazon_tepui', lore: 'Sweep scorched sentinel legions out of Cartagena’s labyrinthine acoustic bastion tunnels.' },
  { id: 'dungeon_act15_roraima', templateId: 'dungeon_inti_pyramid', act: 15, subZoneId: 'zone_act15_amazon_tepui', subZoneName: 'The Amazon Basin & Tepui Table-Mountains', name: 'Flooded Crystal Caves of Roraima', questTitle: 'Canopy of the Lost Tablelands', progressionKeyName: 'Tepui Quartz Key', unlocksZoneId: 'zone_act15_sacred_valley', lore: 'Descend into iridescent quartz grottos inside Mount Roraima’s sheer flat-topped massif.' },
  { id: 'dungeon_act15_chavin', templateId: 'dungeon_inti_pyramid', act: 15, subZoneId: 'zone_act15_sacred_valley', subZoneName: 'The Sacred Valley (Peru)', name: 'Labyrinth of Chavín de Huántar', questTitle: 'Roar of the Stone Jaguar', progressionKeyName: 'Stone Jaguar Seal', unlocksZoneId: 'zone_act15_atacama', lore: 'Silence the booming subterranean water conduits around the monolithic Lanzón idol.' },
  { id: 'dungeon_act15_potosi', templateId: 'dungeon_inti_pyramid', act: 15, subZoneId: 'zone_act15_atacama', subZoneName: 'The Atacama Desert', name: 'Potosí', questTitle: 'The Mountain That Eats Men', progressionKeyName: 'Cerro Rico Silver Key', unlocksZoneId: 'zone_act15_patagonia', lore: 'Fight through haunted high-altitude silver mines inside Cerro Rico to reach Patagonia and Inti.' },

  // Act 16: Australia
  { id: 'dungeon_act16_glow_worm_tunnels', templateId: 'dungeon_uluru_sun_sanctum', act: 16, subZoneId: 'zone_act16_blue_mountains', subZoneName: 'The Blue Mountains', name: 'The Glow-Worm Tunnels', questTitle: 'Lights in the Shale', progressionKeyName: 'Bioluminescent Key', unlocksZoneId: 'zone_act16_barrier_reef', lore: 'Follow bioluminescent constellations deep inside shale vaults behind Port Jackson.' },
  { id: 'dungeon_act16_sunken_galleon', templateId: 'dungeon_uluru_sun_sanctum', act: 16, subZoneId: 'zone_act16_barrier_reef', subZoneName: 'The Great Barrier Reef', name: 'The Sunken Galleon', questTitle: 'Graveyard of the Reef', progressionKeyName: "Navigator's Chart", unlocksZoneId: 'zone_act16_bungle_bungle', lore: 'Board coral-sheathed wrecks across the outer reef to claim the Navigator’s Chart.' },
  { id: 'dungeon_act16_tunnel_creek', templateId: 'dungeon_uluru_sun_sanctum', act: 16, subZoneId: 'zone_act16_bungle_bungle', subZoneName: 'Bungle Bungle Range', name: 'Chasms of Tunnel Creek', questTitle: 'River Under the Mountain', progressionKeyName: 'Devonian Gorge Key', unlocksZoneId: 'zone_act16_nullarbor', lore: 'Wade beneath a mountain river through Devonian limestone caverns beneath beehive domes.' },
  { id: 'dungeon_act16_opal_labyrinth', templateId: 'dungeon_uluru_sun_sanctum', act: 16, subZoneId: 'zone_act16_nullarbor', subZoneName: 'The Nullarbor Karst Plain', name: 'Opal Labyrinth', questTitle: 'Veins of Black Opal', progressionKeyName: 'Black-Opal Key', unlocksZoneId: 'zone_act16_uluru', lore: 'Crack the Black-Opal Key inside shimmering outback seams to open Uluru / Kata Tjuta.' },
];

const STORY_BIBLE_DUNGEON_THEME_OVERRIDES: Record<string, Partial<DungeonThemeMeta>> = {
  // Act 1: Albion
  dungeon_act1_stonehenge: {
    themeTitle: 'Solstice Megaliths',
    backdropKind: 'whispering_barrows',
    shortBadge: 'SOLSTICE HENGE',
    mapBadge: '⚔ Stonehenge',
    wardenPrefix: 'Solstice Warden',
    archonTitle: 'Solstice Archon Vanquished',
    fallbackTerrainTile: 'stone_circle',
  },
  dungeon_act1_avebury: {
    themeTitle: 'Mist-Ring Standing Stones',
    backdropKind: 'stone_circle',
    shortBadge: 'GREAT CIRCLE',
    mapBadge: '⚔ Avebury Circle',
    wardenPrefix: 'Mist-Ring Warden',
    archonTitle: 'Great Circle Archon Vanquished',
    accentHex: '#5EEAD4',
    mapTextHex: '#99F6E4',
    fallbackTerrainTile: 'stone_circle',
  },
  dungeon_act1_llanberis: {
    themeTitle: 'Flooded Welsh Slate Mine',
    backdropKind: 'flooded_mine',
    shortBadge: 'SLATE MINE',
    mapBadge: '⚔ Llanberis Shafts',
    wardenPrefix: 'Slate-Mine Warden',
    archonTitle: 'Slate-Shaft Archon Vanquished',
    accentHex: '#38BDF8',
    strokeRgba: 'rgba(56, 189, 248, 0.90)',
    mapTextHex: '#BAE6FD',
    badgeClass: 'bg-sky-500/20 border-sky-400/60 text-sky-200',
    borderClass: 'border-sky-400/75 shadow-[0_0_12px_rgba(56,189,248,0.2)]',
    arenaPillClass: 'bg-sky-950/75 border-sky-400/50 text-sky-200',
    gradient: 'linear-gradient(90deg, #0369A1, #38BDF8, #94A3B8)',
    progressGradient: 'linear-gradient(90deg, #0284C7, #38BDF8)',
    fallbackTerrainTile: 'clay_ruin',
  },
  dungeon_act1_giants_causeway: {
    themeTitle: 'Hexagonal Basalt Sea-Causeway',
    backdropKind: 'basalt_causeway',
    shortBadge: 'BASALT SEA-PILLAR',
    mapBadge: '⚔ Causeway',
    wardenPrefix: 'Basalt-Tide Warden',
    archonTitle: 'Causeway Archon Vanquished',
    accentHex: '#2DD4BF',
    strokeRgba: 'rgba(45, 212, 191, 0.92)',
    mapTextHex: '#99F6E4',
    badgeClass: 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200',
    borderClass: 'border-cyan-400/75 shadow-[0_0_12px_rgba(34,211,238,0.2)]',
    arenaPillClass: 'bg-cyan-950/75 border-cyan-400/50 text-cyan-200',
    gradient: 'linear-gradient(90deg, #0F766E, #2DD4BF, #64748B)',
    progressGradient: 'linear-gradient(90deg, #0D9488, #2DD4BF)',
    fallbackTerrainTile: 'stepwell',
  },

  // Act 2: Scandinavia
  dungeon_act2_smuggler_vaults: {
    themeTitle: 'Fjord Sea-Caves',
    backdropKind: 'fjord_seacave',
    shortBadge: 'FJORD CAVERN',
    mapBadge: '⚔ Smuggler Caves',
    wardenPrefix: 'Fjord-Tide Warden',
    archonTitle: 'Fjord Vault Archon Vanquished',
    accentHex: '#38BDF8',
    mapTextHex: '#BAE6FD',
    fallbackTerrainTile: 'stepwell',
  },
  dungeon_act2_aggersborg: {
    themeTitle: 'Drowned Circular Ring-Fortress',
    backdropKind: 'ring_fortress',
    shortBadge: 'RING-FORTRESS',
    mapBadge: '⚔ Aggersborg',
    wardenPrefix: 'Ring-Fort Warden',
    archonTitle: 'Ring-Fortress Archon Vanquished',
    accentHex: '#60A5FA',
    strokeRgba: 'rgba(96, 165, 250, 0.92)',
    mapTextHex: '#BFDBFE',
    gradient: 'linear-gradient(90deg, #1D4ED8, #60A5FA, #CBD5E1)',
    fallbackTerrainTile: 'forum',
  },
  dungeon_act2_kongsberg: {
    themeTitle: 'Frost Silver Adits',
    backdropKind: 'flooded_mine',
    shortBadge: 'SILVER ADITS',
    mapBadge: '⚔ Kongsberg Mines',
    wardenPrefix: 'Silver-Vein Warden',
    archonTitle: 'Silver-Adit Archon Vanquished',
    accentHex: '#CBD5E1',
    strokeRgba: 'rgba(203, 213, 225, 0.92)',
    mapTextHex: '#E2E8F0',
    badgeClass: 'bg-slate-400/20 border-slate-300/60 text-slate-100',
    borderClass: 'border-slate-300/75 shadow-[0_0_12px_rgba(203,213,225,0.2)]',
    arenaPillClass: 'bg-slate-900/80 border-slate-300/50 text-slate-100',
    gradient: 'linear-gradient(90deg, #475569, #CBD5E1, #38BDF8)',
    fallbackTerrainTile: 'clay_ruin',
  },
  dungeon_act2_royal_barrow: {
    themeTitle: 'Svea Royal Burial Mound',
    backdropKind: 'royal_barrow',
    shortBadge: 'ROYAL BARROW',
    mapBadge: '⚔ Svea Barrow',
    wardenPrefix: 'Royal-Barrow Warden',
    archonTitle: 'Svea King-Archon Vanquished',
    accentHex: '#FBBF24',
    strokeRgba: 'rgba(251, 191, 36, 0.92)',
    mapTextHex: '#FDE68A',
    badgeClass: 'bg-amber-500/20 border-amber-400/60 text-amber-200',
    borderClass: 'border-amber-400/75 shadow-[0_0_12px_rgba(251,191,36,0.22)]',
    arenaPillClass: 'bg-amber-950/75 border-amber-400/50 text-amber-200',
    gradient: 'linear-gradient(90deg, #B45309, #FBBF24, #38BDF8)',
    fallbackTerrainTile: 'stone_circle',
  },

  // Act 3: Central Europe
  dungeon_act3_luneburg: {
    themeTitle: 'Elbe Brine & Salt-Works',
    backdropKind: 'brine_works',
    shortBadge: 'SALT-WORKS',
    mapBadge: '⚔ Salt-Works',
    wardenPrefix: 'Brine-Boiler Warden',
    archonTitle: 'Salt-Works Archon Vanquished',
    accentHex: '#E2E8F0',
    strokeRgba: 'rgba(226, 232, 240, 0.92)',
    mapTextHex: '#F8FAFC',
    badgeClass: 'bg-slate-400/20 border-slate-300/60 text-slate-100',
    borderClass: 'border-slate-300/75 shadow-[0_0_12px_rgba(226,232,240,0.2)]',
    arenaPillClass: 'bg-slate-900/80 border-slate-300/50 text-slate-100',
    gradient: 'linear-gradient(90deg, #64748B, #E2E8F0, #38BDF8)',
    fallbackTerrainTile: 'clay_ruin',
  },
  dungeon_act3_rammelsberg: {
    themeTitle: 'Harz Deep Ore-Veins',
    backdropKind: 'flooded_mine',
    shortBadge: 'ORE-VEIN MINE',
    mapBadge: '⚔ Rammelsberg',
    wardenPrefix: 'Ore-Adit Warden',
    archonTitle: 'Deep-Vein Archon Vanquished',
    accentHex: '#F59E0B',
    mapTextHex: '#FDE68A',
    gradient: 'linear-gradient(90deg, #78350F, #F59E0B, #94A3B8)',
    fallbackTerrainTile: 'clay_ruin',
  },
  dungeon_act3_burg_rheinfels: {
    themeTitle: 'Rhine Bluff Fortress Catacombs',
    backdropKind: 'catacombs_ossuary',
    shortBadge: 'BLUFF CATACOMB',
    mapBadge: '⚔ Rheinfels',
    wardenPrefix: 'Rhine-Toll Warden',
    archonTitle: 'Rheinfels Archon Vanquished',
    accentHex: '#FB923C',
    mapTextHex: '#FED7AA',
    fallbackTerrainTile: 'forum',
  },
  dungeon_act3_sedlec: {
    themeTitle: 'Bohemian Alchemical Ossuary',
    backdropKind: 'catacombs_ossuary',
    shortBadge: 'OSSUARY CRYPT',
    mapBadge: '⚔ Sedlec Crypts',
    wardenPrefix: 'Ossuary Warden',
    archonTitle: 'Ossuary Archon Vanquished',
    accentHex: '#E5E7EB',
    strokeRgba: 'rgba(244, 63, 94, 0.88)',
    mapTextHex: '#FECDD3',
    badgeClass: 'bg-rose-500/20 border-rose-400/60 text-rose-200',
    borderClass: 'border-rose-400/75 shadow-[0_0_12px_rgba(244,63,94,0.22)]',
    arenaPillClass: 'bg-rose-950/75 border-rose-400/50 text-rose-200',
    gradient: 'linear-gradient(90deg, #9F1239, #E5E7EB, #FB7185)',
    fallbackTerrainTile: 'labyrinth',
  },

  // Act 4: Italy
  dungeon_act4_ravenna: {
    themeTitle: 'Flooded Mosaic Cisterns',
    backdropKind: 'flooded_cistern',
    shortBadge: 'CISTERN VAULT',
    mapBadge: '⚔ Ravenna Cisterns',
    wardenPrefix: 'Cistern Warden',
    archonTitle: 'Cistern Archon Vanquished',
    accentHex: '#38BDF8',
    strokeRgba: 'rgba(56, 189, 248, 0.92)',
    mapTextHex: '#BAE6FD',
    badgeClass: 'bg-sky-500/20 border-sky-400/60 text-sky-200',
    borderClass: 'border-sky-400/75 shadow-[0_0_12px_rgba(56,189,248,0.2)]',
    arenaPillClass: 'bg-sky-950/75 border-sky-400/50 text-sky-200',
    gradient: 'linear-gradient(90deg, #0284C7, #FBBF24, #38BDF8)',
    fallbackTerrainTile: 'stepwell',
  },
  dungeon_act4_cerveteri: {
    themeTitle: 'Etruscan Volcanic-Tuff Necropolis',
    backdropKind: 'catacombs_ossuary',
    shortBadge: 'TUFF NECROPOLIS',
    mapBadge: '⚔ Cerveteri',
    wardenPrefix: 'Augur-Tomb Warden',
    archonTitle: 'Necropolis Archon Vanquished',
    accentHex: '#FB923C',
    mapTextHex: '#FED7AA',
    gradient: 'linear-gradient(90deg, #9A3412, #FB923C, #D4A24C)',
    fallbackTerrainTile: 'clay_ruin',
  },
  dungeon_act4_rocca_calascio: {
    themeTitle: 'Apennine Cloud-Keep Vaults',
    backdropKind: 'mountain_keep',
    shortBadge: 'CLOUD-KEEP',
    mapBadge: '⚔ Rocca Calascio',
    wardenPrefix: 'Sky-Keep Warden',
    archonTitle: 'Cloud-Keep Archon Vanquished',
    accentHex: '#CBD5E1',
    mapTextHex: '#E2E8F0',
    gradient: 'linear-gradient(90deg, #475569, #CBD5E1, #FB923C)',
    fallbackTerrainTile: 'forum',
  },
  dungeon_act4_palatine: {
    themeTitle: 'Palatine Imperial Marble Vaults',
    backdropKind: 'marble_pantheon',
    shortBadge: 'MARBLE VAULTS',
    mapBadge: '⚔ Palatine Vaults',
    wardenPrefix: 'Palatine Warden',
    archonTitle: 'Palatine Archon Vanquished',
    accentHex: '#FBBF24',
    mapTextHex: '#FDE68A',
    gradient: 'linear-gradient(90deg, #B45309, #FBBF24, #F8FAFC)',
    fallbackTerrainTile: 'forum',
  },

  // Act 5: Egypt
  dungeon_act5_kom_el_shoqafa: {
    themeTitle: 'Sunken Pharos Catacombs',
    backdropKind: 'flooded_cistern',
    shortBadge: 'SUNKEN CATACOMB',
    mapBadge: '⚔ Kom El Shoqafa',
    wardenPrefix: 'Catacomb Warden',
    archonTitle: 'Sunken-Vault Archon Vanquished',
    accentHex: '#2DD4BF',
    strokeRgba: 'rgba(45, 212, 191, 0.92)',
    mapTextHex: '#99F6E4',
    gradient: 'linear-gradient(90deg, #0D9488, #FBBF24, #2DD4BF)',
    fallbackTerrainTile: 'stepwell',
  },
  dungeon_act5_saqqara: {
    themeTitle: 'Faience Step-Pyramid Chambers',
    backdropKind: 'step_pyramid',
    shortBadge: 'STEP PYRAMID',
    mapBadge: '⚔ Saqqara Pyramid',
    wardenPrefix: 'Faience Warden',
    archonTitle: 'Step-Pyramid Archon Vanquished',
    accentHex: '#FBBF24',
    mapTextHex: '#FDE68A',
    gradient: 'linear-gradient(90deg, #D97706, #38BDF8, #FDE68A)',
    fallbackTerrainTile: 'ziggurat',
  },
  dungeon_act5_tomb_of_seti: {
    themeTitle: 'Celestial Star-Tomb',
    backdropKind: 'step_pyramid',
    shortBadge: 'STAR-TOMB',
    mapBadge: '⚔ Tomb of Seti',
    wardenPrefix: 'Star-Tomb Warden',
    archonTitle: 'Astral-Tomb Archon Vanquished',
    accentHex: '#FACC15',
    mapTextHex: '#FEF08A',
    gradient: 'linear-gradient(90deg, #1E3A8A, #FACC15, #F59E0B)',
    fallbackTerrainTile: 'sun_temple',
  },
  dungeon_act5_unfinished_obelisk: {
    themeTitle: 'Aswan Rose-Granite Quarry',
    backdropKind: 'granite_quarry',
    shortBadge: 'GRANITE QUARRY',
    mapBadge: '⚔ Granite Quarry',
    wardenPrefix: 'Quarry Warden',
    archonTitle: 'Quarry Archon Vanquished',
    accentHex: '#FB7185',
    strokeRgba: 'rgba(251, 113, 133, 0.90)',
    mapTextHex: '#FECDD3',
    gradient: 'linear-gradient(90deg, #BE123C, #F59E0B, #FDA4AF)',
    fallbackTerrainTile: 'clay_ruin',
  },

  // Act 6: Central Africa
  dungeon_act6_ripon_falls: {
    themeTitle: 'Nile Cataract River Caverns',
    backdropKind: 'waterfall_cavern',
    shortBadge: 'CATARACT CAVE',
    mapBadge: '⚔ Ripon Caverns',
    wardenPrefix: 'Cataract Warden',
    archonTitle: 'Cataract Archon Vanquished',
    accentHex: '#38BDF8',
    strokeRgba: 'rgba(56, 189, 248, 0.92)',
    mapTextHex: '#BAE6FD',
    badgeClass: 'bg-sky-500/20 border-sky-400/60 text-sky-200',
    borderClass: 'border-sky-400/75 shadow-[0_0_12px_rgba(56,189,248,0.22)]',
    arenaPillClass: 'bg-sky-950/75 border-sky-400/50 text-sky-200',
    gradient: 'linear-gradient(90deg, #0284C7, #38BDF8, #4ADE80)',
    fallbackTerrainTile: 'stepwell',
  },
  dungeon_act6_olorgesailie: {
    themeTitle: 'Rift Volcanic-Glass Strata',
    backdropKind: 'obsidian_rift',
    shortBadge: 'OBSIDIAN RIFT',
    mapBadge: '⚔ Olorgesailie',
    wardenPrefix: 'Obsidian Warden',
    archonTitle: 'Obsidian-Rift Archon Vanquished',
    accentHex: '#C084FC',
    strokeRgba: 'rgba(192, 132, 252, 0.92)',
    mapTextHex: '#E9D5FF',
    gradient: 'linear-gradient(90deg, #581C87, #C084FC, #F59E0B)',
    fallbackTerrainTile: 'clay_ruin',
  },
  dungeon_act6_margherita: {
    themeTitle: 'Moon-Peak Glacier Vaults',
    backdropKind: 'glacial_vault',
    shortBadge: 'MOON GLACIER',
    mapBadge: '⚔ Margherita Ice',
    wardenPrefix: 'Moon-Glacier Warden',
    archonTitle: 'Moon-Peak Archon Vanquished',
    accentHex: '#7DD3FC',
    strokeRgba: 'rgba(125, 211, 252, 0.92)',
    mapTextHex: '#BAE6FD',
    badgeClass: 'bg-sky-500/20 border-sky-300/60 text-sky-200',
    borderClass: 'border-sky-400/75 shadow-[0_0_12px_rgba(125,211,252,0.22)]',
    arenaPillClass: 'bg-sky-950/75 border-sky-400/50 text-sky-200',
    gradient: 'linear-gradient(90deg, #0284C7, #BAE6FD, #A855F7)',
    fallbackTerrainTile: 'stone_circle',
  },
  dungeon_act6_sunken_foundry: {
    themeTitle: 'Ituri Canopy Iron-Foundry',
    backdropKind: 'foundry_forge',
    shortBadge: 'CANOPY FOUNDRY',
    mapBadge: '⚔ Sunken Foundry',
    wardenPrefix: 'Slag-Forge Warden',
    archonTitle: 'Foundry Archon Vanquished',
    accentHex: '#FB923C',
    strokeRgba: 'rgba(251, 146, 60, 0.92)',
    mapTextHex: '#FED7AA',
    gradient: 'linear-gradient(90deg, #9A3412, #FB923C, #10B981)',
    fallbackTerrainTile: 'labyrinth',
  },

  // Act 7: India
  dungeon_act7_badami_elephanta: {
    themeTitle: 'Basalt Cliff Trimurti Caves',
    backdropKind: 'basalt_caves',
    shortBadge: 'BASALT CAVES',
    mapBadge: '⚔ Badami Caves',
    wardenPrefix: 'Basalt-Cave Warden',
    archonTitle: 'Trimurti-Cave Archon Vanquished',
    accentHex: '#FB923C',
    strokeRgba: 'rgba(251, 146, 60, 0.92)',
    mapTextHex: '#FED7AA',
    gradient: 'linear-gradient(90deg, #9A3412, #FB923C, #38BDF8)',
    fallbackTerrainTile: 'clay_ruin',
  },
  dungeon_act7_chand_baori: {
    themeTitle: 'Thirteen-Flight Sandstone Stepwell',
    backdropKind: 'stepwell_labyrinth',
    shortBadge: 'STEPWELL MAZE',
    mapBadge: '⚔ Chand Baori',
    wardenPrefix: 'Stepwell Warden',
    archonTitle: 'Stepwell Archon Vanquished',
    accentHex: '#38BDF8',
    mapTextHex: '#BAE6FD',
    fallbackTerrainTile: 'stepwell',
  },
  dungeon_act7_virupaksha: {
    themeTitle: 'Hampi Granite Boulder Vaults',
    backdropKind: 'granite_quarry',
    shortBadge: 'BOULDER VAULTS',
    mapBadge: '⚔ Virupaksha',
    wardenPrefix: 'Boulder-Hall Warden',
    archonTitle: 'Virupaksha Archon Vanquished',
    accentHex: '#FBBF24',
    strokeRgba: 'rgba(251, 191, 36, 0.92)',
    mapTextHex: '#FDE68A',
    gradient: 'linear-gradient(90deg, #B45309, #FBBF24, #38BDF8)',
    fallbackTerrainTile: 'sun_temple',
  },
  dungeon_act7_sunken_ghats: {
    themeTitle: 'Sacred River Ash-Steps',
    backdropKind: 'flooded_cistern',
    shortBadge: 'SUNKEN GHATS',
    mapBadge: '⚔ Sunken Ghats',
    wardenPrefix: 'Ghat-Step Warden',
    archonTitle: 'Sunken-Ghat Archon Vanquished',
    accentHex: '#2DD4BF',
    strokeRgba: 'rgba(45, 212, 191, 0.92)',
    mapTextHex: '#99F6E4',
    gradient: 'linear-gradient(90deg, #0D9488, #2DD4BF, #F97316)',
    fallbackTerrainTile: 'stepwell',
  },

  // Act 8: China
  dungeon_act8_jiuxiang: {
    themeTitle: 'Subterranean Karst Grottoes',
    backdropKind: 'waterfall_cavern',
    shortBadge: 'KARST GROTTO',
    mapBadge: '⚔ Jiuxiang Karst',
    wardenPrefix: 'Karst-River Warden',
    archonTitle: 'Karst-Grotto Archon Vanquished',
    accentHex: '#2DD4BF',
    strokeRgba: 'rgba(45, 212, 191, 0.92)',
    mapTextHex: '#99F6E4',
    gradient: 'linear-gradient(90deg, #0F766E, #2DD4BF, #C084FC)',
    fallbackTerrainTile: 'stepwell',
  },
  dungeon_act8_hanging_coffins: {
    themeTitle: 'Wuling Cliffside Hanging-Vaults',
    backdropKind: 'mountain_keep',
    shortBadge: 'CLIFF VAULTS',
    mapBadge: '⚔ Hanging Coffins',
    wardenPrefix: 'Cliff-Trestle Warden',
    archonTitle: 'Mist-Trestle Archon Vanquished',
    accentHex: '#E9D5FF',
    mapTextHex: '#F3E8FF',
    gradient: 'linear-gradient(90deg, #581C87, #C084FC, #94A3B8)',
    fallbackTerrainTile: 'pagoda',
  },
  dungeon_act8_mount_li: {
    themeTitle: 'Mercury Terracotta Necropolis',
    backdropKind: 'foundry_forge',
    shortBadge: 'MERCURY CRYPT',
    mapBadge: '⚔ Mount Li Crypt',
    wardenPrefix: 'Terracotta Warden',
    archonTitle: 'Mercury-Crypt Archon Vanquished',
    accentHex: '#34D399',
    strokeRgba: 'rgba(52, 211, 153, 0.92)',
    mapTextHex: '#A7F3D0',
    gradient: 'linear-gradient(90deg, #7C2D12, #C084FC, #34D399)',
    fallbackTerrainTile: 'ziggurat',
  },
  dungeon_act8_hangzhou_locks: {
    themeTitle: 'Grand Canal Bronze Locks',
    backdropKind: 'brine_works',
    shortBadge: 'CANAL LOCKS',
    mapBadge: '⚔ Canal Locks',
    wardenPrefix: 'Canal-Lock Warden',
    archonTitle: 'Water-Lock Archon Vanquished',
    accentHex: '#38BDF8',
    mapTextHex: '#BAE6FD',
    gradient: 'linear-gradient(90deg, #0369A1, #FBBF24, #C084FC)',
    fallbackTerrainTile: 'stepwell',
  },

  // Act 9: Japan
  dungeon_act9_takashima: {
    themeTitle: 'Tide-Carved Coastal Shrines',
    backdropKind: 'basalt_causeway',
    shortBadge: 'SEA-VAULTS',
    mapBadge: '⚔ Takashima',
    wardenPrefix: 'Tidal-Shrine Warden',
    archonTitle: 'Sea-Vault Archon Vanquished',
    accentHex: '#38BDF8',
    strokeRgba: 'rgba(56, 189, 248, 0.92)',
    mapTextHex: '#BAE6FD',
    gradient: 'linear-gradient(90deg, #0369A1, #F472B6, #BAE6FD)',
    fallbackTerrainTile: 'stepwell',
  },
  dungeon_act9_mount_koya: {
    themeTitle: 'Lantern-Lit Cedar Reliquary',
    backdropKind: 'torii_cedar',
    shortBadge: 'CEDAR SHRINE',
    mapBadge: '⚔ Mount Kōya',
    wardenPrefix: 'Cedar-Lantern Warden',
    archonTitle: 'Cedar-Reliquary Archon Vanquished',
    accentHex: '#F472B6',
    mapTextHex: '#FBCFE8',
    fallbackTerrainTile: 'pagoda',
  },
  dungeon_act9_iwami_ginzan: {
    themeTitle: 'Star-Silver Mountain Adits',
    backdropKind: 'flooded_mine',
    shortBadge: 'SILVER SHAFTS',
    mapBadge: '⚔ Iwami Ginzan',
    wardenPrefix: 'Star-Silver Warden',
    archonTitle: 'Silver-Mine Archon Vanquished',
    accentHex: '#E2E8F0',
    strokeRgba: 'rgba(226, 232, 240, 0.92)',
    mapTextHex: '#F8FAFC',
    gradient: 'linear-gradient(90deg, #475569, #E2E8F0, #F472B6)',
    fallbackTerrainTile: 'clay_ruin',
  },
  dungeon_act9_aizu_castle: {
    themeTitle: 'Spectral Samurai Citadel',
    backdropKind: 'ring_fortress',
    shortBadge: 'CASTLE KEEP',
    mapBadge: '⚔ Aizu Castle',
    wardenPrefix: 'Citadel Warden',
    archonTitle: 'Aizu-Keep Archon Vanquished',
    accentHex: '#FB7185',
    strokeRgba: 'rgba(251, 113, 133, 0.92)',
    mapTextHex: '#FECDD3',
    gradient: 'linear-gradient(90deg, #9F1239, #F472B6, #FDE68A)',
    fallbackTerrainTile: 'forum',
  },

  // Act 10: Eastern Europe & Russia
  dungeon_act10_russky_island: {
    themeTitle: 'Frost-Bound Sea Batteries',
    backdropKind: 'ring_fortress',
    shortBadge: 'SEA-BATTERY',
    mapBadge: '⚔ Russky Bastion',
    wardenPrefix: 'Battery Warden',
    archonTitle: 'Sea-Battery Archon Vanquished',
    accentHex: '#94A3B8',
    strokeRgba: 'rgba(148, 163, 184, 0.92)',
    mapTextHex: '#E2E8F0',
    gradient: 'linear-gradient(90deg, #334155, #94A3B8, #FB7185)',
    fallbackTerrainTile: 'forum',
  },
  dungeon_act10_olkhon: {
    themeTitle: 'Baikal Blue-Ice Catacombs',
    backdropKind: 'glacial_vault',
    shortBadge: 'BLUE-ICE CRYPT',
    mapBadge: '⚔ Olkhon Ice-Crypt',
    wardenPrefix: 'Blue-Ice Warden',
    archonTitle: 'Blue-Ice Archon Vanquished',
    accentHex: '#38BDF8',
    strokeRgba: 'rgba(56, 189, 248, 0.92)',
    mapTextHex: '#BAE6FD',
    badgeClass: 'bg-sky-500/20 border-sky-400/60 text-sky-200',
    borderClass: 'border-sky-400/75 shadow-[0_0_12px_rgba(56,189,248,0.24)]',
    arenaPillClass: 'bg-sky-950/75 border-sky-400/50 text-sky-200',
    gradient: 'linear-gradient(90deg, #0284C7, #7DD3FC, #A855F7)',
    fallbackTerrainTile: 'stone_circle',
  },
  dungeon_act10_demidov: {
    themeTitle: 'Ural Demon-Stoked Ironworks',
    backdropKind: 'foundry_forge',
    shortBadge: 'IRON-WORKS',
    mapBadge: '⚔ Demidov Forge',
    wardenPrefix: 'Iron-Works Warden',
    archonTitle: 'Forge Archon Vanquished',
    accentHex: '#FB923C',
    strokeRgba: 'rgba(251, 146, 60, 0.92)',
    mapTextHex: '#FED7AA',
    gradient: 'linear-gradient(90deg, #991B1B, #FB923C, #FBBF24)',
    fallbackTerrainTile: 'labyrinth',
  },
  dungeon_act10_volkhov: {
    themeTitle: 'Arctic Kremlin Citadel Vaults',
    backdropKind: 'ring_fortress',
    shortBadge: 'KREMLIN VAULTS',
    mapBadge: '⚔ Volkhov Citadel',
    wardenPrefix: 'Kremlin Warden',
    archonTitle: 'Kremlin Archon Vanquished',
    accentHex: '#FB7185',
    mapTextHex: '#FECDD3',
    gradient: 'linear-gradient(90deg, #881337, #FB7185, #FBBF24)',
    fallbackTerrainTile: 'forum',
  },

  // Act 11: Greenland
  dungeon_act11_hvalsey: {
    themeTitle: 'Fjord Norse Stone Undercroft',
    backdropKind: 'fjord_seacave',
    shortBadge: 'NORSE UNDERCROFT',
    mapBadge: '⚔ Hvalsey Crypt',
    wardenPrefix: 'Undercroft Warden',
    archonTitle: 'Hvalsey Archon Vanquished',
    accentHex: '#7DD3FC',
    mapTextHex: '#BAE6FD',
    fallbackTerrainTile: 'forum',
  },
  dungeon_act11_soapstone: {
    themeTitle: 'Dark Coastal Soapstone Quarries',
    backdropKind: 'granite_quarry',
    shortBadge: 'SOAPSTONE CUTS',
    mapBadge: '⚔ Soapstone Cuts',
    wardenPrefix: 'Quarry-Lamp Warden',
    archonTitle: 'Soapstone Archon Vanquished',
    accentHex: '#94A3B8',
    mapTextHex: '#E2E8F0',
    gradient: 'linear-gradient(90deg, #334155, #94A3B8, #FBBF24)',
    fallbackTerrainTile: 'clay_ruin',
  },
  dungeon_act11_kangia: {
    themeTitle: 'Sapphire Iceberg Melt-Caverns',
    backdropKind: 'glacial_vault',
    shortBadge: 'SAPPHIRE GLACIER',
    mapBadge: '⚔ Kangia Glacier',
    wardenPrefix: 'Glacier-Heart Warden',
    archonTitle: 'Glacier-Heart Archon Vanquished',
    accentHex: '#38BDF8',
    mapTextHex: '#BAE6FD',
    fallbackTerrainTile: 'stone_circle',
  },
  dungeon_act11_ahnighito: {
    themeTitle: 'Fallen-Star Meteoric Vaults',
    backdropKind: 'glacial_vault',
    shortBadge: 'STAR-IRON VAULT',
    mapBadge: '⚔ Ahnighito Vaults',
    wardenPrefix: 'Star-Iron Warden',
    archonTitle: 'Star-Iron Archon Vanquished',
    accentHex: '#C084FC',
    strokeRgba: 'rgba(192, 132, 252, 0.92)',
    mapTextHex: '#E9D5FF',
    gradient: 'linear-gradient(90deg, #1E3A8A, #38BDF8, #C084FC)',
    fallbackTerrainTile: 'stone_circle',
  },

  // Act 12: North America
  dungeon_act12_cap_diamant: {
    themeTitle: 'Ice-Choked Citadel Casemates',
    backdropKind: 'ring_fortress',
    shortBadge: 'ICE CASEMATES',
    mapBadge: '⚔ Cap Diamant',
    wardenPrefix: 'Casemate Warden',
    archonTitle: 'Casemate Archon Vanquished',
    accentHex: '#7DD3FC',
    strokeRgba: 'rgba(125, 211, 252, 0.92)',
    mapTextHex: '#BAE6FD',
    badgeClass: 'bg-sky-500/20 border-sky-400/60 text-sky-200',
    borderClass: 'border-sky-400/75 shadow-[0_0_12px_rgba(56,189,248,0.2)]',
    arenaPillClass: 'bg-sky-950/75 border-sky-400/50 text-sky-200',
    gradient: 'linear-gradient(90deg, #0369A1, #7DD3FC, #94A3B8)',
    fallbackTerrainTile: 'forum',
  },
  dungeon_act12_mammoth_cave: {
    themeTitle: 'Subterranean Limestone River-Caverns',
    backdropKind: 'waterfall_cavern',
    shortBadge: 'LIMESTONE CAVE',
    mapBadge: '⚔ Mammoth Cave',
    wardenPrefix: 'Cavern-River Warden',
    archonTitle: 'Limestone-Cavern Archon Vanquished',
    accentHex: '#2DD4BF',
    strokeRgba: 'rgba(45, 212, 191, 0.92)',
    mapTextHex: '#99F6E4',
    gradient: 'linear-gradient(90deg, #115E59, #2DD4BF, #D4A24C)',
    fallbackTerrainTile: 'clay_ruin',
  },
  dungeon_act12_homestake: {
    themeTitle: 'Black Hills Deep Gold-Vein Shafts',
    backdropKind: 'gold_mine',
    shortBadge: 'GOLD SHAFTS',
    mapBadge: '⚔ Homestake Shafts',
    wardenPrefix: 'Gold-Vein Warden',
    archonTitle: 'Gold-Shaft Archon Vanquished',
    accentHex: '#FACC15',
    strokeRgba: 'rgba(250, 204, 21, 0.92)',
    mapTextHex: '#FEF08A',
    badgeClass: 'bg-amber-500/20 border-amber-400/60 text-amber-200',
    borderClass: 'border-amber-400/75 shadow-[0_0_12px_rgba(250,204,21,0.2)]',
    arenaPillClass: 'bg-amber-950/75 border-amber-400/50 text-amber-200',
    gradient: 'linear-gradient(90deg, #92400E, #FACC15, #F59E0B)',
    fallbackTerrainTile: 'clay_ruin',
  },
  dungeon_act12_sunken_cliff: {
    themeTitle: 'Sandstone Mesa Cliff Dwellings',
    backdropKind: 'mountain_keep',
    shortBadge: 'CLIFF DWELLING',
    mapBadge: '⚔ Sunken Cliff',
    wardenPrefix: 'Mesa-Cliff Warden',
    archonTitle: 'Mesa-Cliff Archon Vanquished',
    accentHex: '#FB923C',
    strokeRgba: 'rgba(251, 146, 60, 0.92)',
    mapTextHex: '#FED7AA',
    badgeClass: 'bg-orange-500/20 border-orange-400/60 text-orange-200',
    borderClass: 'border-orange-400/75 shadow-[0_0_12px_rgba(251,146,60,0.2)]',
    arenaPillClass: 'bg-orange-950/75 border-orange-400/50 text-orange-200',
    gradient: 'linear-gradient(90deg, #C2410C, #FB923C, #FDE68A)',
    fallbackTerrainTile: 'sun_temple',
  },

  // Act 13: Central America
  dungeon_act13_san_juan_ulua: {
    themeTitle: 'Coral-Stone Sea Bastion',
    backdropKind: 'coral_fortress',
    shortBadge: 'CORAL FORTRESS',
    mapBadge: '⚔ San Juan Bastion',
    wardenPrefix: 'Coral-Bastion Warden',
    archonTitle: 'Coral-Fortress Archon Vanquished',
    accentHex: '#2DD4BF',
    strokeRgba: 'rgba(45, 212, 191, 0.92)',
    mapTextHex: '#99F6E4',
    gradient: 'linear-gradient(90deg, #0E7490, #2DD4BF, #F472B6)',
    fallbackTerrainTile: 'forum',
  },
  dungeon_act13_feathered_serpent: {
    themeTitle: 'Quicksilver & Pyrite Serpent Tunnel',
    backdropKind: 'obsidian_rift',
    shortBadge: 'MERCURY TUNNEL',
    mapBadge: '⚔ Serpent Tunnel',
    wardenPrefix: 'Quicksilver Warden',
    archonTitle: 'Quicksilver Archon Vanquished',
    accentHex: '#E2E8F0',
    strokeRgba: 'rgba(52, 211, 153, 0.92)',
    mapTextHex: '#A7F3D0',
    gradient: 'linear-gradient(90deg, #065F46, #E2E8F0, #34D399)',
    fallbackTerrainTile: 'labyrinth',
  },
  dungeon_act13_palenque_tikal: {
    themeTitle: 'Mayan Canopy Pyramid Crypts',
    backdropKind: 'step_pyramid',
    shortBadge: 'CANOPY PYRAMID',
    mapBadge: '⚔ Palenque & Tikal',
    wardenPrefix: 'Jade-Tomb Warden',
    archonTitle: 'Canopy-Pyramid Archon Vanquished',
    accentHex: '#34D399',
    mapTextHex: '#A7F3D0',
    fallbackTerrainTile: 'ziggurat',
  },
  dungeon_act13_ometepe: {
    themeTitle: 'Twin-Caldera Magma Lava-Tubes',
    backdropKind: 'volcanic_caldera',
    shortBadge: 'LAVA-TUBE VAULT',
    mapBadge: '⚔ Ometepe Caldera',
    wardenPrefix: 'Caldera Warden',
    archonTitle: 'Caldera Archon Vanquished',
    accentHex: '#FB923C',
    strokeRgba: 'rgba(249, 115, 22, 0.92)',
    mapTextHex: '#FED7AA',
    badgeClass: 'bg-orange-500/20 border-orange-400/60 text-orange-200',
    borderClass: 'border-orange-400/75 shadow-[0_0_12px_rgba(249,115,22,0.24)]',
    arenaPillClass: 'bg-orange-950/75 border-orange-400/50 text-orange-200',
    gradient: 'linear-gradient(90deg, #991B1B, #F97316, #FACC15)',
    fallbackTerrainTile: 'clay_ruin',
  },

  // Act 14: Caribbean
  dungeon_act14_cockpit_country: {
    themeTitle: 'Karst Sinkhole Grottoes',
    backdropKind: 'waterfall_cavern',
    shortBadge: 'KARST SINKHOLE',
    mapBadge: '⚔ Cockpit Grotto',
    wardenPrefix: 'Sinkhole Warden',
    archonTitle: 'Karst-Sinkhole Archon Vanquished',
    accentHex: '#34D399',
    mapTextHex: '#A7F3D0',
    gradient: 'linear-gradient(90deg, #047857, #34D399, #38BDF8)',
    fallbackTerrainTile: 'stepwell',
  },
  dungeon_act14_el_morro: {
    themeTitle: 'Cliffside Sea-Cannon Casemates',
    backdropKind: 'coral_fortress',
    shortBadge: 'SEA BASTION',
    mapBadge: '⚔ El Morro',
    wardenPrefix: 'Sea-Bastion Warden',
    archonTitle: 'El Morro Archon Vanquished',
    accentHex: '#38BDF8',
    strokeRgba: 'rgba(56, 189, 248, 0.92)',
    mapTextHex: '#BAE6FD',
    gradient: 'linear-gradient(90deg, #0369A1, #38BDF8, #F59E0B)',
    fallbackTerrainTile: 'forum',
  },
  dungeon_act14_santo_domingo: {
    themeTitle: 'Flooded Cathedral Coral Crypts',
    backdropKind: 'flooded_cistern',
    shortBadge: 'FLOODED CRYPT',
    mapBadge: '⚔ Santo Domingo',
    wardenPrefix: 'Cathedral Warden',
    archonTitle: 'Sunken-Nave Archon Vanquished',
    accentHex: '#38BDF8',
    mapTextHex: '#BAE6FD',
    gradient: 'linear-gradient(90deg, #0E7490, #38BDF8, #FDE68A)',
    fallbackTerrainTile: 'stepwell',
  },
  dungeon_act14_soufriere: {
    themeTitle: 'Piton Brimstone Sulfur Caldera',
    backdropKind: 'volcanic_caldera',
    shortBadge: 'SULFUR CALDERA',
    mapBadge: '⚔ Soufrière Vents',
    wardenPrefix: 'Brimstone Warden',
    archonTitle: 'Sulfur-Caldera Archon Vanquished',
    accentHex: '#FACC15',
    strokeRgba: 'rgba(250, 204, 21, 0.92)',
    mapTextHex: '#FEF08A',
    badgeClass: 'bg-yellow-500/20 border-yellow-400/60 text-yellow-200',
    borderClass: 'border-yellow-400/75 shadow-[0_0_12px_rgba(250,204,21,0.22)]',
    arenaPillClass: 'bg-yellow-950/75 border-yellow-400/50 text-yellow-200',
    gradient: 'linear-gradient(90deg, #B45309, #FACC15, #EF4444)',
    fallbackTerrainTile: 'clay_ruin',
  },

  // Act 15: South America
  dungeon_act15_castillo_san_felipe: {
    themeTitle: 'Whispering Acoustic Fortress Tunnels',
    backdropKind: 'ring_fortress',
    shortBadge: 'ACOUSTIC BASTION',
    mapBadge: '⚔ San Felipe Keep',
    wardenPrefix: 'Acoustic-Bastion Warden',
    archonTitle: 'San Felipe Archon Vanquished',
    accentHex: '#F59E0B',
    mapTextHex: '#FDE68A',
    gradient: 'linear-gradient(90deg, #92400E, #F59E0B, #94A3B8)',
    fallbackTerrainTile: 'forum',
  },
  dungeon_act15_roraima: {
    themeTitle: 'Tepui Iridescent Quartz Caves',
    backdropKind: 'crystal_cavern',
    shortBadge: 'QUARTZ CAVERNS',
    mapBadge: '⚔ Roraima Crystal',
    wardenPrefix: 'Quartz-Cavern Warden',
    archonTitle: 'Tepui-Crystal Archon Vanquished',
    accentHex: '#F472B6',
    strokeRgba: 'rgba(244, 114, 182, 0.92)',
    mapTextHex: '#FBCFE8',
    badgeClass: 'bg-fuchsia-500/20 border-fuchsia-400/60 text-fuchsia-200',
    borderClass: 'border-fuchsia-400/75 shadow-[0_0_12px_rgba(232,121,249,0.24)]',
    arenaPillClass: 'bg-fuchsia-950/75 border-fuchsia-400/50 text-fuchsia-200',
    gradient: 'linear-gradient(90deg, #A21CAF, #F472B6, #38BDF8)',
    fallbackTerrainTile: 'stone_circle',
  },
  dungeon_act15_chavin: {
    themeTitle: 'Stone-Jaguar Hydraulic Labyrinth',
    backdropKind: 'minoan_labyrinth',
    shortBadge: 'JAGUAR LABYRINTH',
    mapBadge: '⚔ Chavín Labyrinth',
    wardenPrefix: 'Lanzón Warden',
    archonTitle: 'Chavín Archon Vanquished',
    accentHex: '#FACC15',
    mapTextHex: '#FEF08A',
    gradient: 'linear-gradient(90deg, #A16207, #FACC15, #34D399)',
    fallbackTerrainTile: 'labyrinth',
  },
  dungeon_act15_potosi: {
    themeTitle: 'Cerro Rico Silver-Mountain Mines',
    backdropKind: 'flooded_mine',
    shortBadge: 'SILVER MOUNTAIN',
    mapBadge: '⚔ Potosí Mines',
    wardenPrefix: 'Cerro-Rico Warden',
    archonTitle: 'Silver-Mountain Archon Vanquished',
    accentHex: '#CBD5E1',
    strokeRgba: 'rgba(203, 213, 225, 0.92)',
    mapTextHex: '#F8FAFC',
    gradient: 'linear-gradient(90deg, #475569, #CBD5E1, #FACC15)',
    fallbackTerrainTile: 'clay_ruin',
  },

  // Act 16: Australia
  dungeon_act16_glow_worm_tunnels: {
    themeTitle: 'Bioluminescent Shale Tunnels',
    backdropKind: 'crystal_cavern',
    shortBadge: 'GLOW-WORM SHALE',
    mapBadge: '⚔ Glow-Worm Cave',
    wardenPrefix: 'Bioluminescent Warden',
    archonTitle: 'Glow-Worm Archon Vanquished',
    accentHex: '#38BDF8',
    strokeRgba: 'rgba(56, 189, 248, 0.92)',
    mapTextHex: '#BAE6FD',
    badgeClass: 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200',
    borderClass: 'border-cyan-400/75 shadow-[0_0_12px_rgba(34,211,238,0.24)]',
    arenaPillClass: 'bg-cyan-950/75 border-cyan-400/50 text-cyan-200',
    gradient: 'linear-gradient(90deg, #0E7490, #38BDF8, #4ADE80)',
    fallbackTerrainTile: 'clay_ruin',
  },
  dungeon_act16_sunken_galleon: {
    themeTitle: 'Outer-Reef Sunken Galleon',
    backdropKind: 'sunken_galleon',
    shortBadge: 'SUNKEN GALLEON',
    mapBadge: '⚔ Sunken Galleon',
    wardenPrefix: 'Reef-Wreck Warden',
    archonTitle: 'Reef-Galleon Archon Vanquished',
    accentHex: '#2DD4BF',
    strokeRgba: 'rgba(45, 212, 191, 0.92)',
    mapTextHex: '#99F6E4',
    badgeClass: 'bg-teal-500/20 border-teal-400/60 text-teal-200',
    borderClass: 'border-teal-400/75 shadow-[0_0_12px_rgba(45,212,191,0.22)]',
    arenaPillClass: 'bg-teal-950/75 border-teal-400/50 text-teal-200',
    gradient: 'linear-gradient(90deg, #0F766E, #2DD4BF, #F59E0B)',
    fallbackTerrainTile: 'stepwell',
  },
  dungeon_act16_tunnel_creek: {
    themeTitle: 'Devonian River-Chasm Caverns',
    backdropKind: 'waterfall_cavern',
    shortBadge: 'RIVER CHASM',
    mapBadge: '⚔ Tunnel Creek',
    wardenPrefix: 'Chasm-River Warden',
    archonTitle: 'Tunnel-Creek Archon Vanquished',
    accentHex: '#FB923C',
    mapTextHex: '#FDBA74',
    gradient: 'linear-gradient(90deg, #C2410C, #FB923C, #38BDF8)',
    fallbackTerrainTile: 'stepwell',
  },
  dungeon_act16_opal_labyrinth: {
    themeTitle: 'Iridescent Black-Opal Seams',
    backdropKind: 'crystal_cavern',
    shortBadge: 'OPAL LABYRINTH',
    mapBadge: '⚔ Opal Labyrinth',
    wardenPrefix: 'Black-Opal Warden',
    archonTitle: 'Black-Opal Archon Vanquished',
    accentHex: '#E879F9',
    strokeRgba: 'rgba(232, 121, 249, 0.92)',
    mapTextHex: '#F5D0FE',
    badgeClass: 'bg-fuchsia-500/20 border-fuchsia-400/60 text-fuchsia-200',
    borderClass: 'border-fuchsia-400/75 shadow-[0_0_12px_rgba(232,121,249,0.25)]',
    arenaPillClass: 'bg-fuchsia-950/75 border-fuchsia-400/50 text-fuchsia-200',
    gradient: 'linear-gradient(90deg, #EC4899, #22D3EE, #FACC15)',
    fallbackTerrainTile: 'labyrinth',
  },
};

for (const seed of STORY_BIBLE_DUNGEON_SEEDS) {
  const tpl = STONEHENGE_DUNGEONS[seed.templateId];
  if (!tpl) continue;
  const customTheme = STORY_BIBLE_DUNGEON_THEME_OVERRIDES[seed.id];
  STONEHENGE_DUNGEONS[seed.id] = {
    ...tpl,
    id: seed.id,
    name: seed.name,
    subtitle: `Act ${seed.act} · ${seed.subZoneName} · ${customTheme?.themeTitle ?? `Quest: ${seed.questTitle}`}`,
    biome: seed.biome ?? tpl.biome,
    lore: seed.lore,
    accentHex: customTheme?.accentHex ?? tpl.accentHex,
    backdropKind: customTheme?.backdropKind ?? DUNGEON_THEME_META[tpl.themeKind].backdropKind,
    customTheme,
    act: seed.act,
    subZoneId: seed.subZoneId,
    questTitle: seed.questTitle,
    progressionKeyName: seed.progressionKeyName,
    unlocksZoneId: seed.unlocksZoneId,
    unlocksHibernia: seed.unlocksHibernia,
  };
}

export function getDungeonThemeMeta(
  theme?: string | null,
  dungeonOrId?: StonehengeDungeonDef | string | null
): DungeonThemeMeta {
  const resolvedDungeon =
    typeof dungeonOrId === 'string'
      ? STONEHENGE_DUNGEONS[dungeonOrId]
      : dungeonOrId ?? undefined;
  const baseKey =
    (resolvedDungeon?.themeKind && resolvedDungeon.themeKind in DUNGEON_THEME_META
      ? resolvedDungeon.themeKind
      : undefined) ??
    (theme && theme in DUNGEON_THEME_META ? (theme as DungeonThemeKind) : 'Stonehenge Sanctum');
  const baseMeta = DUNGEON_THEME_META[baseKey];
  if (!resolvedDungeon?.customTheme) {
    return baseMeta;
  }
  return {
    ...baseMeta,
    ...resolvedDungeon.customTheme,
    themeKind: baseMeta.themeKind,
    fallbackLootGroup: baseMeta.fallbackLootGroup,
  };
}

export const STONEHENGE_DUNGEON_LIST: StonehengeDungeonDef[] = Object.values(STONEHENGE_DUNGEONS);

export function isDungeonEntranceTile(tile: TileType | string, biome: BiomeId): boolean {
  if (
    tile === 'stone_circle' ||
    tile === 'sun_temple' ||
    tile === 'ziggurat' ||
    tile === 'stepwell' ||
    tile === 'pagoda' ||
    tile === 'labyrinth'
  ) {
    return true;
  }
  if (tile === 'clay_ruin' && (biome === 'mediterranean' || biome === 'africa')) {
    return true;
  }
  return false;
}

/**
 * Resolves the regional 20-Wave Dungeon anchored on each continent's monument tiles or explicit sub-zone dungeon ID.
 */
export function findDungeonAt(
  x: number,
  y: number,
  biome: BiomeId,
  tile?: string,
  explicitDungeonId?: string
): StonehengeDungeonDef | null {
  if (explicitDungeonId && STONEHENGE_DUNGEONS[explicitDungeonId]) {
    return STONEHENGE_DUNGEONS[explicitDungeonId];
  }
  if (tile && !isDungeonEntranceTile(tile, biome)) return null;

  if (biome === 'uk') {
    if (y <= scaleWorldCoord(23)) {
      return STONEHENGE_DUNGEONS.dungeon_avebury_solstice;
    }
    return STONEHENGE_DUNGEONS.dungeon_stonehenge_sarsen;
  }
  if (biome === 'greenland') {
    return STONEHENGE_DUNGEONS.dungeon_thule_glacier;
  }
  if (biome === 'scandinavia') {
    return STONEHENGE_DUNGEONS.dungeon_jelling_runestone;
  }
  if (biome === 'europe' || biome === 'southern_europe') {
    return STONEHENGE_DUNGEONS.dungeon_pantheon_forum;
  }
  if (biome === 'ancient_greece') {
    return STONEHENGE_DUNGEONS.dungeon_knossos_labyrinth;
  }
  if (biome === 'eastern_europe') {
    return STONEHENGE_DUNGEONS.dungeon_carpathian_megalith;
  }
  if (biome === 'mediterranean') {
    if (tile === 'ziggurat' || (tile === 'clay_ruin' && x >= scaleWorldCoord(120))) {
      return STONEHENGE_DUNGEONS.dungeon_ur_ziggurat;
    }
    return STONEHENGE_DUNGEONS.dungeon_giza_pyramid;
  }
  if (biome === 'africa') {
    return STONEHENGE_DUNGEONS.dungeon_zimbabwe_monolith;
  }
  if (biome === 'north_america') {
    return STONEHENGE_DUNGEONS.dungeon_xibalba_pyramid;
  }
  if (biome === 'south_america') {
    return STONEHENGE_DUNGEONS.dungeon_inti_pyramid;
  }
  if (biome === 'asia') {
    if (tile === 'pagoda') {
      return STONEHENGE_DUNGEONS.dungeon_haojing_pagoda;
    }
    return STONEHENGE_DUNGEONS.dungeon_saraswati_stepwell;
  }
  if (biome === 'japan') {
    return STONEHENGE_DUNGEONS.dungeon_kurama_pagoda;
  }
  if (biome === 'australia') {
    return STONEHENGE_DUNGEONS.dungeon_uluru_sun_sanctum;
  }

  if (tile === 'stone_circle') {
    return STONEHENGE_DUNGEONS.dungeon_stonehenge_sarsen;
  }
  if (tile === 'sun_temple' || tile === 'ziggurat') {
    return STONEHENGE_DUNGEONS.dungeon_giza_pyramid;
  }
  return null;
}

export const findStonehengeDungeonAt = findDungeonAt;

/**
 * Builds the exact Enemy Wave spec for waves 1..20:
 * Progressively scales from Hero's Tier/Level up to +1 Tier above Hero's level (clamped to Tier 10),
 * culminating in the themed Dungeon Boss at Wave 20.
 */
export function buildDungeonWaveSpec(
  dungeon: StonehengeDungeonDef,
  wave: number,
  heroTier: number,
  heroLevel: number,
  isAscended = false
): DungeonWaveSpec {
  const clampedWave = Math.max(1, Math.min(DUNGEON_TOTAL_WAVES, Math.round(wave)));
  const clampedHeroTier = Math.max(1, Math.min(10, Math.round(heroTier)));
  const clampedHeroLevel = Math.max(1, Math.min(MAX_HERO_LEVEL, Math.round(heroLevel)));
  const peakTier = isAscended ? 12 : Math.min(10, clampedHeroTier + 1);
  const peakBounds = getTierLevelBounds(peakTier);

  const isBoss = clampedWave === DUNGEON_TOTAL_WAVES;
  const isEliteWave = !isBoss && (clampedWave === 5 || clampedWave === 10 || clampedWave === 15);

  const startLevel = Math.max(1, clampedHeroLevel - 2);
  const peakTargetLevel = isAscended
    ? 300
    : clampedHeroTier >= 10
      ? MAX_HERO_LEVEL
      : Math.min(
          MAX_HERO_LEVEL,
          Math.max(clampedHeroLevel + 12, Math.round((peakBounds.minLevel + peakBounds.maxLevel) * 0.45))
        );
  const progress = (clampedWave - 1) / (DUNGEON_TOTAL_WAVES - 1);
  const curvedProgress = Math.pow(progress, 1.08);
  const computedLevel = isAscended
    ? isBoss
      ? 300
      : Math.min(300, Math.round(290 + curvedProgress * 10))
    : Math.min(
        MAX_HERO_LEVEL,
        Math.max(1, Math.round(startLevel + (peakTargetLevel - startLevel) * curvedProgress))
      );

  // Tier rises to +1 Tier starting at Wave 15 and holds +1 Tier through Wave 20 Boss (or Tier 12 throughout when Ascended)
  const rawWaveTier = getTierForLevel(computedLevel);
  const targetTier = isAscended
    ? 12
    : clampedWave >= 15
      ? peakTier
      : Math.max(clampedHeroTier, Math.min(peakTier, rawWaveTier));

  const waveLevel = isAscended
    ? computedLevel
    : clampedWave >= 15 && clampedHeroTier < 10
      ? Math.min(MAX_HERO_LEVEL, Math.max(computedLevel, peakBounds.minLevel + (clampedWave - 15) * 2))
      : computedLevel;

  let powerMult = 0.85 + progress * 0.31 + (isAscended ? 0.28 : 0);
  if (isEliteWave) powerMult += 0.08;
  if (isBoss) powerMult = isAscended ? 1.42 : 1.14;

  let enemyId: string;
  if (isBoss) {
    enemyId = dungeon.bossEnemyId;
  } else if (clampedWave <= 5) {
    enemyId = dungeon.vanguardEnemyIds[(clampedWave - 1) % dungeon.vanguardEnemyIds.length];
  } else if (clampedWave <= 13) {
    enemyId = dungeon.guardianEnemyIds[(clampedWave - 6) % dungeon.guardianEnemyIds.length];
  } else {
    enemyId = dungeon.championEnemyIds[(clampedWave - 14) % dungeon.championEnemyIds.length];
  }

  const tpl = ENEMY_BESTIARY[enemyId];
  const baseName = tpl?.name ?? 'Sanctum Guardian';
  const themeMeta = getDungeonThemeMeta(dungeon.themeKind, dungeon);
  const wardenPrefix = themeMeta.wardenPrefix;
  const displayName = isBoss
    ? baseName
    : isEliteWave
      ? `${wardenPrefix}: ${baseName}`
      : clampedWave >= 16
        ? `Ascendant ${baseName}`
        : baseName;

  const sprite: SpriteKey = isBoss
    ? dungeon.bossSprite
    : ((enemyId as SpriteKey) || 'standing_stone_warden');

  return {
    wave: clampedWave,
    totalWaves: DUNGEON_TOTAL_WAVES,
    enemyId,
    sprite,
    displayName,
    tier: targetTier,
    level: waveLevel,
    isBoss,
    isEliteWave,
    powerMult: Number(powerMult.toFixed(2)),
  };
}

export function buildDungeonWaveEntity(
  dungeon: StonehengeDungeonDef,
  wave: number,
  heroTier: number,
  heroLevel: number,
  tileX: number,
  tileY: number,
  terrainTile?: TileType,
  isAscended = false
): RoamingEntity {
  const spec = buildDungeonWaveSpec(dungeon, wave, heroTier, heroLevel, isAscended);
  const themeMeta = getDungeonThemeMeta(dungeon.themeKind, dungeon);
  const resolvedTerrain: TileType = terrainTile ?? themeMeta.fallbackTerrainTile;
  return {
    id: `dungeon-${dungeon.id}-w${spec.wave}-${Date.now()}`,
    enemyId: spec.enemyId,
    sprite: spec.sprite,
    name: spec.displayName,
    x: tileX,
    y: tileY,
    biome: dungeon.biome,
    terrainTile: resolvedTerrain,
    tier: spec.tier,
    level: spec.level,
    isBoss: spec.isBoss,
    defeated: false,
    isDungeonEncounter: true,
    dungeonId: dungeon.id,
    dungeonName: dungeon.name,
    dungeonTheme: dungeon.themeKind,
    dungeonWave: spec.wave,
    dungeonTotalWaves: spec.totalWaves,
    dungeonWavePowerMult: spec.powerMult,
  };
}

/**
 * Picks themed regional dungeon gear calibrated to Hero Tier (+1 peak wave eligibility)
 * and Hero Class so every dungeon reward feels crisp and strictly stronger than overland boss drops.
 */
export function pickStonehengeDungeonLootTemplate(
  effectiveTier: number,
  heroArchetype?: ArchetypeId,
  excludeTemplateIds: Set<string> = new Set(),
  rng: () => number = Math.random,
  preferredTheme?: DungeonThemeKind | string
): LootItemTemplate {
  const tierCeiling = Math.max(1, Math.min(10, Math.round(effectiveTier)));
  const eligibleAll = STONEHENGE_DUNGEON_LOOT_POOL.filter(
    (t) => (t.minTier ?? 1) <= tierCeiling && !excludeTemplateIds.has(t.templateId)
  );
  const baseEligible =
    eligibleAll.length > 0
      ? eligibleAll
      : STONEHENGE_DUNGEON_LOOT_POOL.filter((t) => (t.minTier ?? 1) <= tierCeiling);

  const themeMeta = getDungeonThemeMeta(preferredTheme);
  const exactThemed = preferredTheme
    ? baseEligible.filter((t) => t.dungeonTheme === preferredTheme)
    : [];
  const groupThemed = baseEligible.filter(
    (t) => t.dungeonTheme === themeMeta.fallbackLootGroup
  );
  const pool =
    exactThemed.length > 0 && rng() < 0.72
      ? exactThemed
      : groupThemed.length > 0 && rng() < 0.72
        ? groupThemed
        : baseEligible;

  // Prefer the highest unlocked tier bracket within eligible items so T7/T9 heroes don't roll T1 items
  const maxUnlockedMinTier = pool.reduce((acc, t) => Math.max(acc, t.minTier ?? 1), 1);
  const topBracket = pool.filter((t) => (t.minTier ?? 1) >= Math.max(1, maxUnlockedMinTier - 2));
  const bracketPool = topBracket.length > 0 ? topBracket : pool;

  const classMatching = heroArchetype
    ? bracketPool.filter(
        (t) => !t.allowedClasses || t.allowedClasses.length === 0 || t.allowedClasses.includes(heroArchetype)
      )
    : [];
  const finalPool =
    classMatching.length > 0 && rng() < 0.8 ? classMatching : bracketPool;

  return finalPool[Math.floor(rng() * finalPool.length)] ?? STONEHENGE_DUNGEON_LOOT_POOL[0];
}

export function rollDungeonLootDrops(
  wave: number,
  effectiveTier: number,
  heroArchetype?: ArchetypeId,
  now = Date.now(),
  rng: () => number = Math.random,
  preferredTheme?: DungeonThemeKind | string
): LootItemInstance[] {
  const drops: LootItemInstance[] = [];
  const isFinalBoss = wave >= DUNGEON_TOTAL_WAVES;
  const isMilestone = wave === 5 || wave === 10 || wave === 15;
  const pickedIds = new Set<string>();

  const buildDungeonDropInstance = (
    tpl: LootItemTemplate,
    instId: string,
    acquiredAt: number
  ): LootItemInstance => {
    if (tpl.rarity === 'Mythic') {
      return {
        instanceId: instId,
        templateId: tpl.templateId,
        rarity: 'Mythic',
        rarityRollPct: 800,
        acquiredAtTurnOrTime: acquiredAt,
      };
    }
    const { rarity } = toPangaeaLootRarity(rollCascadeDropRarity('red', 'white', rng));
    return {
      instanceId: instId,
      templateId: tpl.templateId,
      rarity,
      rarityRollPct: rollRarityRollPct(rarity),
      acquiredAtTurnOrTime: acquiredAt,
    };
  };

  if (isFinalBoss) {
    // Wave 20 Themed Boss: 1 Guaranteed Class-Preferred Sanctum/Pyramid Gear + 60% Bonus 2nd Dungeon Piece
    const primary = pickStonehengeDungeonLootTemplate(
      effectiveTier,
      heroArchetype,
      pickedIds,
      rng,
      preferredTheme
    );
    pickedIds.add(primary.templateId);
    drops.push(
      buildDungeonDropInstance(
        primary,
        `dungeon-boss-${now}-1-${rng().toString(36).slice(2, 7)}`,
        now
      )
    );

    if (rng() < 0.6) {
      const secondary = pickStonehengeDungeonLootTemplate(
        effectiveTier,
        heroArchetype,
        pickedIds,
        rng,
        preferredTheme
      );
      drops.push(
        buildDungeonDropInstance(
          secondary,
          `dungeon-boss-${now}-2-${rng().toString(36).slice(2, 7)}`,
          now + 1
        )
      );
    }
    return drops;
  }

  // Milestone waves (5, 10, 15) have escalating chance (40%, 60%, 80%) to drop an early Dungeon Relic
  const milestoneChance = wave === 5 ? 0.4 : wave === 10 ? 0.6 : wave === 15 ? 0.8 : 0;
  if (isMilestone && rng() < milestoneChance) {
    const piece = pickStonehengeDungeonLootTemplate(
      effectiveTier,
      heroArchetype,
      pickedIds,
      rng,
      preferredTheme
    );
    drops.push(
      buildDungeonDropInstance(
        piece,
        `dungeon-w${wave}-${now}-${rng().toString(36).slice(2, 7)}`,
        now
      )
    );
  }

  return drops;
}
