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

export interface DungeonThemeMeta {
  themeKind: DungeonThemeKind;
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

export function getDungeonThemeMeta(theme?: string | null): DungeonThemeMeta {
  if (theme && theme in DUNGEON_THEME_META) {
    return DUNGEON_THEME_META[theme as DungeonThemeKind];
  }
  return DUNGEON_THEME_META['Stonehenge Sanctum'];
}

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
    icon: 'item_orn_crimson_labrys',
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
    icon: 'item_orn_crimson_bell_cauldrons',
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
    icon: 'item_orn_oracle_pythia_censer',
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
    lore: 'Blood-veined Carpathian stone scepter bound in Stonehenge bronze; bolsters HP-casting, Ward, and Curse mastery.',
    baseStats: { atk: 16, mag: 68, def: 22, spd: 18, crit: 17, hpBonus: 195, wardBonus: 82, resBonus: 12 },
    isDungeonGear: true,
    dungeonTheme: 'Blood-Crypt Sanctum',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Crimson Megalith Pact',
      description: '+24% Blood/Curse potency, +26% Ward Shield, and 38% Bleed on hit.',
    },
    mythicMod: {
      elementBonus: 'blood',
      bonusPct: 24,
      wardShieldPct: 26,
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
    icon: 'item_orn_crimson_labrys',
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
    lore: 'Crowned with an obsidian Ankh from the King’s Chamber beneath Giza; surges with Duat Ward and Blood/Fire power.',
    baseStats: { atk: 18, mag: 70, def: 24, spd: 18, crit: 18, hpBonus: 205, wardBonus: 88, resBonus: 13 },
    isDungeonGear: true,
    dungeonTheme: 'Pyramid Vault',
    mythicAbility: {
      type: 'skill_altering',
      title: 'Pharaonic Duat Conduit',
      description: '+26% Elemental & Blood potency, +28% Ward Shield, and +9 Resource on attack.',
    },
    mythicMod: {
      bonusPct: 26,
      wardShieldPct: 28,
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
    icon: 'item_orn_crimson_bell_cauldrons',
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
    icon: 'item_apep_fangs_unlit_duat',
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
    icon: 'item_leg_marduk_cleaver',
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
    icon: 'bronze_ding_nine_cauldrons',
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
    icon: 'item_orn_brahmanda_scepter',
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
 * Resolves the regional 20-Wave Dungeon anchored on each continent's monument tiles.
 */
export function findDungeonAt(
  x: number,
  y: number,
  biome: BiomeId,
  tile?: string
): StonehengeDungeonDef | null {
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
  const themeMeta = getDungeonThemeMeta(dungeon.themeKind);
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
  const themeMeta = getDungeonThemeMeta(dungeon.themeKind);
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
    drops.push({
      instanceId: `dungeon-boss-${now}-1-${rng().toString(36).slice(2, 7)}`,
      templateId: primary.templateId,
      acquiredAtTurnOrTime: now,
    });

    if (rng() < 0.6) {
      const secondary = pickStonehengeDungeonLootTemplate(
        effectiveTier,
        heroArchetype,
        pickedIds,
        rng,
        preferredTheme
      );
      drops.push({
        instanceId: `dungeon-boss-${now}-2-${rng().toString(36).slice(2, 7)}`,
        templateId: secondary.templateId,
        acquiredAtTurnOrTime: now + 1,
      });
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
    drops.push({
      instanceId: `dungeon-w${wave}-${now}-${rng().toString(36).slice(2, 7)}`,
      templateId: piece.templateId,
      acquiredAtTurnOrTime: now,
    });
  }

  return drops;
}
