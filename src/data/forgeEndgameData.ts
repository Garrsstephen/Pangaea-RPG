import {
  ArchetypeId,
  ElementType,
  StatusEffectId,
} from './classData';
import { ENEMY_BESTIARY, EnemyTemplate } from './combatData';
import {
  EquipmentSlot,
  HeroBuildState,
  HeroSpriteSkinId,
  LootItemInstance,
  LootItemTemplate,
  LootRarity,
} from '../types/game';
import { BiomeId, getTierLevelBounds } from './worldData';
import type { SpriteKey } from '../utils/pixelSprites';

// =============================================================================
// 1. FIXED-DROP RARITY STAT SCALING MULTIPLIERS (NO UPGRADES)
// =============================================================================

export interface RarityScalingRange {
  minPct: number;
  maxPct: number;
  tierLabel: string;
  colorName: string;
  salvageYieldCount: number;
}

/**
 * Fixed-drop rarity scaling relative to item base stats:
 * - Basic (White / Common): 0% - 50%
 * - Standard (Green / Uncommon): 65% - 90%
 * - Advanced (Blue / Rare): 100% - 125%
 * - Legendary (Purple / Epic): 140% - 170%
 * - Ornate (Red / Legendary-Ancient): 171% - 200% (starts 1% above highest Purple)
 * - Mythic (+300% over Red): 800% (4x Red; Ultra-Mythic scales 2x Mythic = 8x Red)
 */
export const RARITY_STAT_SCALING_RANGES: Record<LootRarity, RarityScalingRange> = {
  Basic: { minPct: 0, maxPct: 50, tierLabel: 'Common (White)', colorName: 'White', salvageYieldCount: 1 },
  Standard: { minPct: 65, maxPct: 90, tierLabel: 'Uncommon (Green)', colorName: 'Green', salvageYieldCount: 2 },
  Advanced: { minPct: 100, maxPct: 125, tierLabel: 'Rare (Blue)', colorName: 'Blue', salvageYieldCount: 3 },
  Legendary: { minPct: 140, maxPct: 170, tierLabel: 'Epic (Purple)', colorName: 'Purple', salvageYieldCount: 5 },
  Ornate: { minPct: 171, maxPct: 200, tierLabel: 'Legendary (Red)', colorName: 'Red', salvageYieldCount: 8 },
  Mythic: { minPct: 800, maxPct: 800, tierLabel: 'Mythic', colorName: 'Mythic', salvageYieldCount: 15 },
};

function hashInstanceId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) % 10000;
}

export function rollRarityRollPct(rarity: LootRarity): number {
  const r = RARITY_STAT_SCALING_RANGES[rarity];
  if (r.minPct === r.maxPct) return r.minPct;
  return r.minPct + Math.floor(Math.random() * (r.maxPct - r.minPct + 1));
}

export function getDeterministicRarityRollPct(
  instanceId: string,
  rarity: LootRarity,
  explicitRolls?: Record<string, number>
): number {
  const cached = explicitRolls?.[instanceId];
  const range = RARITY_STAT_SCALING_RANGES[rarity];
  if (typeof cached === 'number' && cached >= range.minPct && cached <= range.maxPct) {
    return Math.round(cached);
  }
  if (range.minPct === range.maxPct) return range.minPct;
  const h = hashInstanceId(`${instanceId}:${rarity}`);
  const span = range.maxPct - range.minPct;
  return range.minPct + (h % (span + 1));
}

// =============================================================================
// 2. ZONE-SPECIFIC SALVAGE & CRAFTING MATERIALS
// =============================================================================

export type SalvageMaterialId =
  | 'sun_scorched_orichalcum'
  | 'desert_glass_dust'
  | 'tide_worn_pearl_shards'
  | 'sea_salt_mist_dust'
  | 'frost_iron_ore'
  | 'peak_crystal_dust'
  | 'ancient_oak_resin'
  | 'astral_dust'
  | 'void_star_fragments';

export interface SalvageMaterialDef {
  id: SalvageMaterialId;
  name: string;
  shortName: string;
  zoneGroup: 'Arid / Saharan' | 'Coastal / Caledonian' | 'Alpine / Mountain' | 'Heartland Forest' | 'Gauntlet & Bosses';
  europeanDropZones: string;
  accentHex: string;
  description: string;
}

export const SALVAGE_MATERIALS: Record<SalvageMaterialId, SalvageMaterialDef> = {
  sun_scorched_orichalcum: {
    id: 'sun_scorched_orichalcum',
    name: 'Sun-Scorched Orichalcum',
    shortName: 'Orichalcum',
    zoneGroup: 'Arid / Saharan',
    europeanDropZones: 'Mediterranean & Saharan Caravan Routes',
    accentHex: '#F59E0B',
    description: 'Solar-tempered bronze alloy recovered from arid dunes and ancient Aegean temples.',
  },
  desert_glass_dust: {
    id: 'desert_glass_dust',
    name: 'Desert Glass Dust',
    shortName: 'Glass Dust',
    zoneGroup: 'Arid / Saharan',
    europeanDropZones: 'Mediterranean Coast & Saharan Dunes',
    accentHex: '#FDE047',
    description: 'Finely ground silica-tektite shimmering with mirage refraction.',
  },
  tide_worn_pearl_shards: {
    id: 'tide_worn_pearl_shards',
    name: 'Tide-Worn Pearl Shards',
    shortName: 'Pearl Shards',
    zoneGroup: 'Coastal / Caledonian',
    europeanDropZones: 'Albion (UK) & Scandinavian Fjords',
    accentHex: '#38BDF8',
    description: 'Irridescent nacre harvested from tidal sea-serpents and Caledonian cliffs.',
  },
  sea_salt_mist_dust: {
    id: 'sea_salt_mist_dust',
    name: 'Sea-Salt Mist Dust',
    shortName: 'Mist Dust',
    zoneGroup: 'Coastal / Caledonian',
    europeanDropZones: 'Albion (UK) & Northern Fjords',
    accentHex: '#2DD4BF',
    description: 'Crystallized briny vapor distilled from North Sea squalls.',
  },
  frost_iron_ore: {
    id: 'frost_iron_ore',
    name: 'Frost-Iron Ore',
    shortName: 'Frost-Iron',
    zoneGroup: 'Alpine / Mountain',
    europeanDropZones: 'Roman Apennines, Alps & Atlantis',
    accentHex: '#60A5FA',
    description: 'High-altitude meteoric iron cooled inside glacial mountain fissures.',
  },
  peak_crystal_dust: {
    id: 'peak_crystal_dust',
    name: 'Peak Crystal Dust',
    shortName: 'Peak Dust',
    zoneGroup: 'Alpine / Mountain',
    europeanDropZones: 'Alpine Passes & Vesuvian Ridges',
    accentHex: '#A5F3FC',
    description: 'Resonant quartz powder gathered from Europe’s highest mountain peaks.',
  },
  ancient_oak_resin: {
    id: 'ancient_oak_resin',
    name: 'Ancient Oak Resin',
    shortName: 'Oak Resin',
    zoneGroup: 'Heartland Forest',
    europeanDropZones: 'Continental Europe & Carpathia',
    accentHex: '#34D399',
    description: 'Amber-hardened sap from Europe’s primeval druid groves.',
  },
  astral_dust: {
    id: 'astral_dust',
    name: 'Astral Dust',
    shortName: 'Astral Dust',
    zoneGroup: 'Heartland Forest',
    europeanDropZones: 'Continental & Eastern Europe Ruins',
    accentHex: '#818CF8',
    description: 'Starlit residue clinging to Ley-line obelisks and ancient battlegrounds.',
  },
  void_star_fragments: {
    id: 'void_star_fragments',
    name: 'Void-Star Fragments',
    shortName: 'Void-Star',
    zoneGroup: 'Gauntlet & Bosses',
    europeanDropZones: 'Shattered Gauntlet, Raid Bosses & Stygian Rifts',
    accentHex: '#E879F9',
    description: 'Dense astral obsidian shards dropped exclusively inside the Gauntlet, Bosses, and Rifts.',
  },
};

export const SALVAGE_MATERIAL_IDS = Object.keys(SALVAGE_MATERIALS) as SalvageMaterialId[];

export type SalvageMaterialBag = Record<SalvageMaterialId, number>;

export function createEmptySalvageBag(): SalvageMaterialBag {
  return {
    sun_scorched_orichalcum: 0,
    desert_glass_dust: 0,
    tide_worn_pearl_shards: 0,
    sea_salt_mist_dust: 0,
    frost_iron_ore: 0,
    peak_crystal_dust: 0,
    ancient_oak_resin: 0,
    astral_dust: 0,
    void_star_fragments: 0,
  };
}

export function inferItemDropBiome(
  template: LootItemTemplate,
  dropBiome?: BiomeId
): BiomeId {
  if (dropBiome) return dropBiome;
  if (template.biome) return template.biome;
  for (const eid of template.sourceEnemyIds ?? []) {
    const mob = ENEMY_BESTIARY[eid];
    if (mob?.biome) return mob.biome;
  }
  const idLower = `${template.templateId} ${template.name}`.toLowerCase();
  if (/desert|sun|sahara|khopesh|scarab|nile|pharaoh|osiris|anubis|duat|apep/.test(idLower)) {
    return 'africa';
  }
  if (/fjord|norse|celtic|albion|sea|mist|pearl|kraken|fenrir|avalon|woad/.test(idLower)) {
    return 'uk';
  }
  if (/alpine|frost|titan|roman|vesuv|olymp|spartan|athen|gladius|hades/.test(idLower)) {
    return 'southern_europe';
  }
  if (/carpath|dracul|vampire|chernobog|rus|boyar/.test(idLower)) {
    return 'eastern_europe';
  }
  return 'europe';
}

export function getSalvageMaterialsForBiome(biome: BiomeId): [SalvageMaterialId, SalvageMaterialId] {
  switch (biome) {
    case 'africa':
    case 'mediterranean':
      return ['sun_scorched_orichalcum', 'desert_glass_dust'];
    case 'uk':
    case 'scandinavia':
    case 'greenland':
    case 'australia':
      return ['tide_worn_pearl_shards', 'sea_salt_mist_dust'];
    case 'southern_europe':
    case 'ancient_greece':
    case 'south_america':
    case 'japan':
      return ['frost_iron_ore', 'peak_crystal_dust'];
    case 'europe':
    case 'eastern_europe':
    case 'north_america':
    case 'asia':
    default:
      return ['ancient_oak_resin', 'astral_dust'];
  }
}

export function computeSalvageYield(
  template: LootItemTemplate,
  rarity: LootRarity,
  dropBiome?: BiomeId,
  fromGauntletOrBoss?: boolean
): Partial<Record<SalvageMaterialId, number>> & { goldValue: number } {
  const biome = inferItemDropBiome(template, dropBiome);
  const [primaryMat, secondaryMat] = getSalvageMaterialsForBiome(biome);
  const baseQty = RARITY_STAT_SCALING_RANGES[rarity].salvageYieldCount;
  const tierFactor = Math.max(1, Math.floor(((template.minTier ?? 1) + 1) / 2));

  const out: Partial<Record<SalvageMaterialId, number>> & { goldValue: number } = {
    [primaryMat]: baseQty + Math.floor(tierFactor / 2),
    [secondaryMat]: Math.max(1, Math.ceil(baseQty * 0.8)),
    goldValue: Math.max(8, baseQty * 14 + (template.minTier ?? 1) * 8),
  };

  if (
    fromGauntletOrBoss ||
    template.isRaidGear ||
    template.isDungeonGear ||
    Boolean(template.bossDropOnly) ||
    rarity === 'Ornate' ||
    rarity === 'Mythic'
  ) {
    out.void_star_fragments =
      rarity === 'Mythic' ? 6 : rarity === 'Ornate' ? 3 : rarity === 'Legendary' ? 2 : 1;
  }

  return out;
}

// =============================================================================
// 3. RUNE FORGE & GEAR SLOT SOCKETING (NO RARITY UPGRADES)
// =============================================================================

export interface RuneSpec {
  id: string;
  name: string;
  subtitle: string;
  accentHex: string;
  recommendedSlots: EquipmentSlot[];
  cost: Partial<Record<SalvageMaterialId, number>>;
  effectSummary: string;
  statBonuses: {
    atk?: number;
    mag?: number;
    def?: number;
    spd?: number;
    crit?: number;
    hpBonus?: number;
    wardBonus?: number;
  };
  dmgVsDrenchedPct?: number;
  dodgePct?: number;
  startingSpiritBlade?: number;
  startingMonkFlow?: number;
  wardRetentionPct?: number;
  bossDmgPct?: number;
  healReceivedPct?: number;
  elementBonus?: { element: ElementType; pct: number };
}

export const RUNE_FORGE_CATALOG: RuneSpec[] = [
  {
    id: 'rune_drenched_bane',
    name: 'Rune of Tide-Reaving',
    subtitle: 'Caledonian Sea-Salt Inscription',
    accentHex: '#38BDF8',
    recommendedSlots: ['Weapon', 'Off-Hand'],
    cost: { tide_worn_pearl_shards: 4, sea_salt_mist_dust: 3 },
    effectSummary: '+15% Damage vs Drenched foes · +12 ATK/MAG',
    statBonuses: { atk: 12, mag: 12 },
    dmgVsDrenchedPct: 15,
  },
  {
    id: 'rune_mirage_step',
    name: 'Rune of Desert Mirage',
    subtitle: 'Saharan Silica Etching',
    accentHex: '#FDE047',
    recommendedSlots: ['Feet', 'Legs', 'Amulet'],
    cost: { desert_glass_dust: 4, sun_scorched_orichalcum: 2 },
    effectSummary: '+10% Dodge Chance · +8 SPD',
    statBonuses: { spd: 8 },
    dodgePct: 10,
  },
  {
    id: 'rune_shehai_spark',
    name: 'Rune of the Twin Shehai',
    subtitle: 'Solar Ansei Blade-Glyph',
    accentHex: '#F59E0B',
    recommendedSlots: ['Weapon', 'Amulet'],
    cost: { sun_scorched_orichalcum: 4, astral_dust: 3 },
    effectSummary: '+1 Starting Spirit Blade (Sword-Dancer) · +8% Crit',
    statBonuses: { atk: 10, crit: 8 },
    startingSpiritBlade: 1,
  },
  {
    id: 'rune_lotus_flow',
    name: 'Rune of Unbroken Flow',
    subtitle: 'Jade Monastery Cadence',
    accentHex: '#34D399',
    recommendedSlots: ['Weapon', 'Feet', 'Amulet'],
    cost: { ancient_oak_resin: 4, peak_crystal_dust: 3 },
    effectSummary: '+1 Starting Monk Flow · +6 SPD & +10 ATK',
    statBonuses: { atk: 10, spd: 6 },
    startingMonkFlow: 1,
  },
  {
    id: 'rune_frost_aegis',
    name: 'Rune of Alpine Bastion',
    subtitle: 'Glacial Iron-Ward Seal',
    accentHex: '#60A5FA',
    recommendedSlots: ['Armor', 'Off-Hand', 'Helmet'],
    cost: { frost_iron_ore: 4, peak_crystal_dust: 3 },
    effectSummary: '+20% Ward Retention · +18 DEF & +65 Max Ward',
    statBonuses: { def: 18, wardBonus: 65 },
    wardRetentionPct: 20,
  },
  {
    id: 'rune_oak_vitality',
    name: 'Rune of Primeval Heartwood',
    subtitle: 'Heartland Druidic Amber',
    accentHex: '#10B981',
    recommendedSlots: ['Armor', 'Helmet', 'Legs'],
    cost: { ancient_oak_resin: 5, astral_dust: 3 },
    effectSummary: '+120 Max HP · +8% Healing Received',
    statBonuses: { hpBonus: 120, def: 10 },
    healReceivedPct: 8,
  },
  {
    id: 'rune_brine_tempest',
    name: 'Rune of Squall & Brine',
    subtitle: 'North Sea Storm-Sigil',
    accentHex: '#2DD4BF',
    recommendedSlots: ['Weapon', 'Helmet', 'Amulet'],
    cost: { tide_worn_pearl_shards: 3, sea_salt_mist_dust: 5 },
    effectSummary: '+12% Storm & Water DMG · +6% Crit',
    statBonuses: { mag: 14, crit: 6 },
    elementBonus: { element: 'storm', pct: 12 },
  },
  {
    id: 'rune_void_cleave',
    name: 'Rune of Void-Star Shattering',
    subtitle: 'Gauntlet Apex Carving',
    accentHex: '#E879F9',
    recommendedSlots: ['Weapon', 'Off-Hand', 'Amulet'],
    cost: { void_star_fragments: 4, frost_iron_ore: 3, astral_dust: 3 },
    effectSummary: '+18% Boss & Stygian Rift Damage · +16 ATK/MAG · +6% Crit',
    statBonuses: { atk: 16, mag: 16, crit: 6 },
    bossDmgPct: 18,
  },
];

export const RUNE_BY_ID: Record<string, RuneSpec> = Object.fromEntries(
  RUNE_FORGE_CATALOG.map((r) => [r.id, r])
);

export interface AggregatedRuneBonuses {
  atk: number;
  mag: number;
  def: number;
  spd: number;
  crit: number;
  hpBonus: number;
  wardBonus: number;
  dmgVsDrenchedPct: number;
  dodgePct: number;
  startingSpiritBlade: number;
  startingMonkFlow: number;
  wardRetentionPct: number;
  bossDmgPct: number;
  healReceivedPct: number;
  stormDmgPct: number;
  socketCount: number;
}

export function computeSocketedRuneBonuses(
  socketedSlotRunes: Partial<Record<EquipmentSlot, string>> | undefined
): AggregatedRuneBonuses {
  const out: AggregatedRuneBonuses = {
    atk: 0,
    mag: 0,
    def: 0,
    spd: 0,
    crit: 0,
    hpBonus: 0,
    wardBonus: 0,
    dmgVsDrenchedPct: 0,
    dodgePct: 0,
    startingSpiritBlade: 0,
    startingMonkFlow: 0,
    wardRetentionPct: 0,
    bossDmgPct: 0,
    healReceivedPct: 0,
    stormDmgPct: 0,
    socketCount: 0,
  };
  if (!socketedSlotRunes) return out;
  for (const runeId of Object.values(socketedSlotRunes)) {
    if (!runeId) continue;
    const rune = RUNE_BY_ID[runeId];
    if (!rune) continue;
    out.socketCount += 1;
    out.atk += rune.statBonuses.atk ?? 0;
    out.mag += rune.statBonuses.mag ?? 0;
    out.def += rune.statBonuses.def ?? 0;
    out.spd += rune.statBonuses.spd ?? 0;
    out.crit += rune.statBonuses.crit ?? 0;
    out.hpBonus += rune.statBonuses.hpBonus ?? 0;
    out.wardBonus += rune.statBonuses.wardBonus ?? 0;
    out.dmgVsDrenchedPct += rune.dmgVsDrenchedPct ?? 0;
    out.dodgePct += rune.dodgePct ?? 0;
    out.startingSpiritBlade += rune.startingSpiritBlade ?? 0;
    out.startingMonkFlow += rune.startingMonkFlow ?? 0;
    out.wardRetentionPct += rune.wardRetentionPct ?? 0;
    out.bossDmgPct += rune.bossDmgPct ?? 0;
    out.healReceivedPct += rune.healReceivedPct ?? 0;
    if (rune.elementBonus?.element === 'storm') {
      out.stormDmgPct += rune.elementBonus.pct;
    }
  }
  return out;
}

// =============================================================================
// 4. REGIONAL 2-PIECE & 4-PIECE SET BONUSES
// =============================================================================

export type RegionalSetId =
  | 'set_saharan_sunguard'
  | 'set_caledonian_mistwalker'
  | 'set_alpine_stonewarden'
  | 'set_heartland_oakguard';

export interface RegionalSetDef {
  id: RegionalSetId;
  name: string;
  regionLabel: string;
  accentHex: string;
  biomes: BiomeId[];
  bonus2pcLabel: string;
  bonus4pcLabel: string;
}

export const REGIONAL_SETS: Record<RegionalSetId, RegionalSetDef> = {
  set_saharan_sunguard: {
    id: 'set_saharan_sunguard',
    name: 'Saharan Sun-Guard',
    regionLabel: 'Mediterranean & Saharan Dunes',
    accentHex: '#F59E0B',
    biomes: ['africa', 'mediterranean'],
    bonus2pcLabel: '+12% Fire & Astral DMG · +8% Dodge',
    bonus4pcLabel: '+22% Max Ward · +18% Crit · +1 Starting Spirit Blade / Ward Surge',
  },
  set_caledonian_mistwalker: {
    id: 'set_caledonian_mistwalker',
    name: 'Caledonian Mist-Walker',
    regionLabel: 'Albion, Caledonia & Northern Fjords',
    accentHex: '#38BDF8',
    biomes: ['uk', 'scandinavia', 'greenland', 'australia'],
    bonus2pcLabel: '+12% Water & Storm DMG · +10% Speed',
    bonus4pcLabel: '+18% DMG vs Drenched & Blind · +12% Dodge Chance',
  },
  set_alpine_stonewarden: {
    id: 'set_alpine_stonewarden',
    name: 'Alpine Stone-Warden',
    regionLabel: 'Alps, Apennines & Atlantis',
    accentHex: '#60A5FA',
    biomes: ['southern_europe', 'ancient_greece', 'south_america', 'japan'],
    bonus2pcLabel: '+18% DEF · +15% Max Ward',
    bonus4pcLabel: '+25% Ward Retention · 15% Incoming Damage Reduction',
  },
  set_heartland_oakguard: {
    id: 'set_heartland_oakguard',
    name: 'Heartland Oak-Sentinel',
    regionLabel: 'Continental Europe & Carpathian Forests',
    accentHex: '#34D399',
    biomes: ['europe', 'eastern_europe', 'north_america', 'asia'],
    bonus2pcLabel: '+15% Max HP · +10% All Damage',
    bonus4pcLabel: '+18% Gold & XP Gain · Regenerate 6% Max HP every combat turn',
  },
};

export function getRegionalSetForBiome(biome: BiomeId): RegionalSetDef {
  for (const s of Object.values(REGIONAL_SETS)) {
    if (s.biomes.includes(biome)) return s;
  }
  return REGIONAL_SETS.set_heartland_oakguard;
}

export function getTemplateRegionalSet(
  template: LootItemTemplate,
  dropBiome?: BiomeId
): RegionalSetDef {
  return getRegionalSetForBiome(inferItemDropBiome(template, dropBiome));
}

export interface ActiveSetStatus {
  set: RegionalSetDef;
  equippedCount: number;
  has2pc: boolean;
  has4pc: boolean;
}

export function computeEquippedRegionalSets(
  hero: HeroBuildState,
  templateResolver: (inst: LootItemInstance) => LootItemTemplate | undefined,
  itemDropBiomes?: Record<string, BiomeId>
): {
  sets: ActiveSetStatus[];
  maxHpPct: number;
  defPct: number;
  maxWardPct: number;
  spdPct: number;
  critAdd: number;
  dodgePct: number;
  allDmgPct: number;
  fireAstralDmgPct: number;
  waterStormDmgPct: number;
  dmgVsDrenchedOrBlindPct: number;
  wardRetentionPct: number;
  damageReductionPct: number;
  xpGoldPct: number;
  turnHealPct: number;
  bonusSpiritBlade: number;
} {
  const counts: Record<RegionalSetId, number> = {
    set_saharan_sunguard: 0,
    set_caledonian_mistwalker: 0,
    set_alpine_stonewarden: 0,
    set_heartland_oakguard: 0,
  };
  const invMap = new Map(hero.lootInventory.map((i) => [i.instanceId, i]));
  for (const instanceId of Object.values(hero.equippedSlots ?? {})) {
    if (!instanceId) continue;
    const inst = invMap.get(instanceId);
    if (!inst) continue;
    const tpl = templateResolver(inst);
    if (!tpl) continue;
    const setDef = getTemplateRegionalSet(tpl, itemDropBiomes?.[inst.instanceId]);
    counts[setDef.id] += 1;
  }

  const sets: ActiveSetStatus[] = (Object.values(REGIONAL_SETS) as RegionalSetDef[])
    .map((set) => ({
      set,
      equippedCount: counts[set.id],
      has2pc: counts[set.id] >= 2,
      has4pc: counts[set.id] >= 4,
    }))
    .filter((s) => s.equippedCount > 0)
    .sort((a, b) => b.equippedCount - a.equippedCount);

  const sSun = counts.set_saharan_sunguard;
  const sMist = counts.set_caledonian_mistwalker;
  const sAlp = counts.set_alpine_stonewarden;
  const sOak = counts.set_heartland_oakguard;

  return {
    sets,
    maxHpPct: sOak >= 2 ? 15 : 0,
    defPct: sAlp >= 2 ? 18 : 0,
    maxWardPct: (sAlp >= 2 ? 15 : 0) + (sSun >= 4 ? 22 : 0),
    spdPct: sMist >= 2 ? 10 : 0,
    critAdd: sSun >= 4 ? 18 : 0,
    dodgePct: (sSun >= 2 ? 8 : 0) + (sMist >= 4 ? 12 : 0),
    allDmgPct: sOak >= 2 ? 10 : 0,
    fireAstralDmgPct: sSun >= 2 ? 12 : 0,
    waterStormDmgPct: sMist >= 2 ? 12 : 0,
    dmgVsDrenchedOrBlindPct: sMist >= 4 ? 18 : 0,
    wardRetentionPct: sAlp >= 4 ? 25 : 0,
    damageReductionPct: sAlp >= 4 ? 15 : 0,
    xpGoldPct: sOak >= 4 ? 18 : 0,
    turnHealPct: sOak >= 4 ? 6 : 0,
    bonusSpiritBlade: sSun >= 4 ? 1 : 0,
  };
}

// =============================================================================
// 5. STORY: DEATH'S LEDGER, HADES BOSS, PALE BASTION, COLOSSEUMS & STYGIAN RIFTS
// =============================================================================

export const PALE_BASTION_COORDS = {
  id: 'landmark_pale_bastion',
  x: 196,
  y: 28,
  biome: 'iceland' as BiomeId,
  label: 'Pale Bastion — Gothic Sanctum Realm (Teleport Gate in Iceland)',
};

export const GATES_OF_TARTARUS_COORDS = {
  id: 'landmark_gates_of_tartarus',
  x: 269,
  y: 80,
  biome: 'southern_europe' as BiomeId,
  label: 'Gates of Tartarus — Hades’ Underworld Sanctum',
};

export interface ColosseumArenaDef {
  id: 'roman_colosseum' | 'athenian_arena' | 'constantinople_hippodrome';
  name: string;
  cityLabel: string;
  biome: BiomeId;
  x: number;
  y: number;
  championTitle: string;
  rewardItemId: string;
  minGoldWager: number;
  minSoulWager: number;
  payoutMultiplier: number;
  accentHex: string;
  lore: string;
}

export const EUROPEAN_COLOSSEUMS: ColosseumArenaDef[] = [
  {
    id: 'roman_colosseum',
    name: 'Roman Colosseum',
    cityLabel: 'Roma · Southern Europe',
    biome: 'southern_europe',
    x: 255,
    y: 82,
    championTitle: 'Champion of the Flavian Sands',
    rewardItemId: 'colosseum_flavian_aegis',
    minGoldWager: 250,
    minSoulWager: 40,
    payoutMultiplier: 2.4,
    accentHex: '#F59E0B',
    lore: 'Travertine amphitheatre where European duelists and fallen legends clash in four-round elimination trials.',
  },
  {
    id: 'athenian_arena',
    name: 'Athenian Panathenaic Arena',
    cityLabel: 'Aegean Pass · Southern Europe',
    biome: 'southern_europe',
    x: 264,
    y: 72,
    championTitle: 'Laureate of Athena’s Spear',
    rewardItemId: 'colosseum_athenian_spear',
    minGoldWager: 450,
    minSoulWager: 75,
    payoutMultiplier: 2.8,
    accentHex: '#38BDF8',
    lore: 'Marble stadium consecrated to tactical mastery, counter-stance dueling, and swift martial brilliance.',
  },
  {
    id: 'constantinople_hippodrome',
    name: 'Constantinople Hippodrome',
    cityLabel: 'Thrace & Black Sea · Eastern Europe',
    biome: 'eastern_europe',
    x: 295,
    y: 65,
    championTitle: 'Sovereign of the Hippodrome',
    rewardItemId: 'colosseum_imperial_spatha',
    minGoldWager: 800,
    minSoulWager: 120,
    payoutMultiplier: 3.4,
    accentHex: '#E11D48',
    lore: 'Grand imperial arena beside the Bosporus where apex champions wager gold and reaped souls.',
  },
];

export interface SoulLedgerMilestone {
  id: string;
  soulsRequired: number;
  title: string;
  rewardSummary: string;
}

export const TARTARUS_SOUL_REQUIREMENT = 500;

export const SOUL_LEDGER_MILESTONES: SoulLedgerMilestone[] = [
  {
    id: 'ledger_100',
    soulsRequired: 100,
    title: 'First Tithe to the Pale Rider',
    rewardSummary: 'Unlocks Pale Bastion Soul-Crucible alchemy & +3% Soul Harvest.',
  },
  {
    id: 'ledger_250',
    soulsRequired: 250,
    title: 'Oath of the Grey Scythe',
    rewardSummary: '+5% Crit Chance vs Bosses & Colosseum Soul Wagers enabled.',
  },
  {
    id: 'ledger_500',
    soulsRequired: TARTARUS_SOUL_REQUIREMENT,
    title: 'Key of the Gates of Tartarus',
    rewardSummary: 'Unseals the Gates of Tartarus (269, 80) to confront Hades, Lord of the Underworld!',
  },
  {
    id: 'ledger_1200',
    soulsRequired: 1200,
    title: 'Reaper Ascendant',
    rewardSummary: '+12% Max Ward & +15% Damage inside Stygian Soul-Rifts.',
  },
];

// =============================================================================
// PALE BASTION STRONGHOLD (3 WINGS, LV 1..5)
// =============================================================================

export interface StrongholdState {
  soulCrucibleLevel: number; // 1..5: brews View, Cleansing & Soul-Tonic potions over time
  trophyHallLevel: number;   // 1..5: obsidian pedestals (+Crit, +Max Ward, +Soul Yield)
  stablesLevel: number;      // 1..5: spectral mount speed, coastal fatigue ease, +30 inv slots/lv
  lastCrucibleCollectAt: number;
}

export function createInitialStrongholdState(now = Date.now()): StrongholdState {
  return {
    soulCrucibleLevel: 1,
    trophyHallLevel: 1,
    stablesLevel: 1,
    lastCrucibleCollectAt: now,
  };
}

export interface WingUpgradeCost {
  nextLevel: number;
  gold: number;
  reapedSouls: number;
  materials: Partial<Record<SalvageMaterialId, number>>;
}

export function getStrongholdUpgradeCost(
  wing: 'crucible' | 'trophies' | 'stables',
  currentLevel: number
): WingUpgradeCost | null {
  if (currentLevel >= 5) return null;
  const next = currentLevel + 1;
  const gold = 250 * next * next;
  const reapedSouls = 60 * next;
  if (wing === 'crucible') {
    return {
      nextLevel: next,
      gold,
      reapedSouls,
      materials: { ancient_oak_resin: 3 * next, astral_dust: 2 * next },
    };
  }
  if (wing === 'trophies') {
    return {
      nextLevel: next,
      gold,
      reapedSouls,
      materials: { frost_iron_ore: 3 * next, sun_scorched_orichalcum: 2 * next },
    };
  }
  return {
    nextLevel: next,
    gold,
    reapedSouls,
    materials: { tide_worn_pearl_shards: 3 * next, sea_salt_mist_dust: 2 * next },
  };
}

export function computeStrongholdCruciblePending(
  stronghold: StrongholdState,
  now = Date.now()
): {
  viewDistancePotions: number;
  cleansingPotions: number;
  soulTonics: number;
  cycleMinutes: number;
  nextReadyInSec: number;
} {
  const cycleMinutes = Math.max(2, 7 - stronghold.soulCrucibleLevel); // Lv1:6m, Lv5:2m
  const cycleMs = cycleMinutes * 60 * 1000;
  const elapsed = Math.max(0, now - stronghold.lastCrucibleCollectAt);
  const completedCycles = Math.min(8, Math.floor(elapsed / cycleMs));
  const remMs = elapsed % cycleMs;
  const nextReadyInSec = Math.ceil((cycleMs - remMs) / 1000);
  return {
    viewDistancePotions: completedCycles > 0 ? Math.max(1, Math.floor(completedCycles * 0.6)) : 0,
    cleansingPotions: completedCycles > 0 ? completedCycles : 0,
    soulTonics: stronghold.soulCrucibleLevel >= 2 ? Math.floor(completedCycles * 0.7) : 0,
    cycleMinutes,
    nextReadyInSec,
  };
}

export function computeStrongholdBonuses(
  stronghold: StrongholdState,
  defeatedBossCount: number,
  hadesDefeated: boolean
): {
  trophyCritPct: number;
  trophyMaxWardPct: number;
  trophySoulYieldPct: number;
  mountSpeedBonusPct: number;
  extraInventorySlots: number;
  inventoryCapacity: number;
} {
  const trophyBonusStacks = Math.min(10, Math.floor(defeatedBossCount / 2)) + (hadesDefeated ? 3 : 0);
  const lvT = stronghold.trophyHallLevel;
  const lvS = stronghold.stablesLevel;
  const extraInventorySlots = (lvS - 1) * 30;
  return {
    trophyCritPct: lvT * 2 + Math.floor(trophyBonusStacks * 0.5),
    trophyMaxWardPct: lvT * 4 + trophyBonusStacks,
    trophySoulYieldPct: lvT * 8 + trophyBonusStacks * 2,
    mountSpeedBonusPct: lvS * 6,
    extraInventorySlots,
    inventoryCapacity: Math.min(500, 350 + extraInventorySlots),
  };
}

// =============================================================================
// HADES FINAL BOSS, COLOSSEUM CHAMPIONS & POST-HADES STYGIAN SOUL-RIFTS
// =============================================================================

export const CUSTOM_ENDGAME_BESTIARY: Record<string, EnemyTemplate> = {
  hades_underworld_boss: {
    id: 'hades_underworld_boss',
    name: 'Hades, Lord of the Underworld',
    category: 'Myth',
    faction: 'House of Tartarus',
    lore: 'Sovereign of the subterranean dead. Hunts rogue souls stolen from Death’s Ledger with his Helm of Darkness and two-pronged Astral Bident.',
    biome: 'southern_europe',
    tier: 10,
    level: 245,
    isBoss: true,
    hp: 9500,
    atk: 195,
    mag: 220,
    def: 115,
    spd: 56,
    xpReward: 18500,
    goldReward: 2400,
    weakness: 'wind',
    signatureSkill: {
      name: 'Bident Astral-Inferno',
      element: 'curse',
      multiplier: 1.72,
      appliesStatus: 'cursed',
    },
    bossPhases: [
      {
        phase: 1,
        hpThresholdPct: 100,
        title: 'Sovereign of Asphodel',
        mechanic: 'Stygian Soul-Drain steals HP & Ward while cursing foes.',
        atkBoostPct: 0,
        spdBoost: 0,
      },
      {
        phase: 2,
        hpThresholdPct: 68,
        title: 'Helm of Darkness',
        mechanic: 'Hades cloaks in Stygian shadow, gaining +25% Evasion & Blinding strikes!',
        atkBoostPct: 22,
        spdBoost: 12,
      },
      {
        phase: 3,
        hpThresholdPct: 34,
        title: 'Bident Astral-Inferno',
        mechanic: 'The Underworld Throne fractures — Unleashes multi-elemental Soul-Fire & Armor Break!',
        atkBoostPct: 45,
        spdBoost: 22,
      },
    ],
  },
  stygian_rift_add: {
    id: 'stygian_rift_add',
    name: 'Stygian Rift Shade',
    category: 'Myth',
    faction: 'Stygian Soul-Rift',
    lore: 'Volatile violet apparition torn from Tartarus when Hades’ seal broke. Surrounded by a pulsing purple rift vortex.',
    biome: 'europe',
    tier: 10,
    level: 235,
    isBoss: false,
    hp: 3400,
    atk: 155,
    mag: 175,
    def: 85,
    spd: 52,
    xpReward: 4800,
    goldReward: 520,
    weakness: 'astral',
    signatureSkill: {
      name: 'Rift-Torn Bolt',
      element: 'curse',
      multiplier: 1.48,
      appliesStatus: 'blind',
    },
  },
  charon_ferryman_boss: {
    id: 'charon_ferryman_boss',
    name: 'Charon, Ferryman of Styx',
    category: 'Myth',
    faction: 'Stygian Soul-Rift',
    lore: 'Cloaked boatman of the River Styx emerging from European Soul-Rifts to collect unpaid obols in blood.',
    biome: 'europe',
    tier: 10,
    level: 245,
    isBoss: true,
    hp: 7600,
    atk: 182,
    mag: 196,
    def: 104,
    spd: 54,
    xpReward: 12500,
    goldReward: 1450,
    weakness: 'fire',
    signatureSkill: {
      name: 'Stygian Oar Cleave',
      element: 'water',
      multiplier: 1.64,
      appliesStatus: 'drenched',
    },
  },
  cerberus_hound_boss: {
    id: 'cerberus_hound_boss',
    name: 'Cerberus, Three-Headed Hound',
    category: 'Myth',
    faction: 'Stygian Soul-Rift',
    lore: 'Colossal guardian beast of Tartarus tearing through European crossroads in triple-jawed fury.',
    biome: 'southern_europe',
    tier: 10,
    level: 248,
    isBoss: true,
    hp: 8400,
    atk: 205,
    mag: 150,
    def: 112,
    spd: 58,
    xpReward: 13800,
    goldReward: 1620,
    weakness: 'water',
    signatureSkill: {
      name: 'Triple Hellfire Maw',
      element: 'fire',
      multiplier: 1.68,
      appliesStatus: 'burning',
    },
  },
  fury_megaera_boss: {
    id: 'fury_megaera_boss',
    name: 'Megaera of the Furies',
    category: 'Myth',
    faction: 'Stygian Soul-Rift',
    lore: 'Winged Erinyes scourge armed with braided bronze lashes, hunting oath-breakers out of Stygian portals.',
    biome: 'uk',
    tier: 10,
    level: 246,
    isBoss: true,
    hp: 7300,
    atk: 194,
    mag: 185,
    def: 96,
    spd: 64,
    xpReward: 12900,
    goldReward: 1540,
    weakness: 'earth',
    signatureSkill: {
      name: 'Scourge of Alecto',
      element: 'blood',
      multiplier: 1.65,
      appliesStatus: 'armor_break',
    },
  },
  echo_of_hades_boss: {
    id: 'echo_of_hades_boss',
    name: 'Echo of Hades',
    category: 'Myth',
    faction: 'Stygian Soul-Rift',
    lore: 'Lingering astral projection of the fallen Underworld King rallying shattered souls atop Tier 10+ Rifts.',
    biome: 'eastern_europe',
    tier: 10,
    level: 250,
    isBoss: true,
    hp: 9100,
    atk: 208,
    mag: 224,
    def: 118,
    spd: 60,
    xpReward: 16200,
    goldReward: 2100,
    weakness: 'wind',
    signatureSkill: {
      name: 'Rift Sovereign Collapse',
      element: 'astral',
      multiplier: 1.75,
      appliesStatus: 'cursed',
    },
  },
};

export function scaleCustomEndgameTemplateForAscension(
  tpl: EnemyTemplate,
  isAscended: boolean
): EnemyTemplate {
  if (!isAscended) return tpl;
  return {
    ...tpl,
    tier: 12,
    level: Math.max(300, tpl.level),
    hp: Math.round(tpl.hp * 2.6),
    atk: Math.round(tpl.atk * 1.65),
    mag: Math.round(tpl.mag * 1.65),
    def: Math.round(tpl.def * 1.45),
    spd: tpl.spd + 16,
    xpReward: Math.round(tpl.xpReward * 2.2),
    goldReward: Math.round(tpl.goldReward * 2.0),
  };
}

export interface StygianRiftState {
  id: string;
  title: string;
  biomeId: BiomeId;
  x: number;
  y: number;
  radius: number;
  bossId: 'charon_ferryman_boss' | 'cerberus_hound_boss' | 'fury_megaera_boss' | 'echo_of_hades_boss';
  bossName: string;
  stage: 'adds' | 'boss';
  expiresAt: number;
  completed: boolean;
}

export function createStygianRiftEvent(
  biomeId: BiomeId,
  x: number,
  y: number
): StygianRiftState {
  const pool: Array<{
    bossId: StygianRiftState['bossId'];
    title: string;
    bossName: string;
  }> = [
    { bossId: 'charon_ferryman_boss', title: 'Stygian Ferry-Rift', bossName: 'Charon, Ferryman of Styx' },
    { bossId: 'cerberus_hound_boss', title: 'Rift of the Three-Headed Hound', bossName: 'Cerberus, Three-Headed Hound' },
    { bossId: 'fury_megaera_boss', title: 'Erinyes Blood-Rift', bossName: 'Megaera of the Furies' },
    { bossId: 'echo_of_hades_boss', title: 'Crown-Rift of Tartarus', bossName: 'Echo of Hades' },
  ];
  const pick = pool[Math.floor(Math.random() * pool.length)];
  return {
    id: `stygian_rift_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    title: pick.title,
    biomeId,
    x,
    y,
    radius: 3,
    bossId: pick.bossId,
    bossName: pick.bossName,
    stage: 'adds',
    expiresAt: Date.now() + 12 * 60 * 1000,
    completed: false,
  };
}

// =============================================================================
// EUROPEAN COLOSSEUM AI RIVAL CHAMPIONS (PLAYER CLASSES)
// =============================================================================

export interface ColosseumOpponentSpec {
  id: string;
  name: string;
  classLabel: string;
  archetype: ArchetypeId;
  sprite: SpriteKey;
  element: ElementType;
  weakness: ElementType;
  signatureSkillName: string;
  signatureStatus?: StatusEffectId;
}

const COLOSSEUM_CLASS_OPPONENTS: ColosseumOpponentSpec[] = [
  {
    id: 'colosseum_ansei_khalid',
    name: 'Ansei Khalid the Mirage',
    classLabel: 'Sword-Dancer',
    archetype: 'sword_dancer',
    sprite: 'sword_dancer_t7_duelist',
    element: 'wind',
    weakness: 'earth',
    signatureSkillName: 'Shehai Counter-Crescent',
    signatureStatus: 'blind',
  },
  {
    id: 'colosseum_monk_shen',
    name: 'Vajra Brother Shen',
    classLabel: 'Monk',
    archetype: 'monk',
    sprite: 'monk_t7_vajra_mystic',
    element: 'storm',
    weakness: 'curse',
    signatureSkillName: 'Seven-Star Tiger Palm',
    signatureStatus: 'armor_break',
  },
  {
    id: 'colosseum_revenant_valerius',
    name: 'Sanguimancer Valerius',
    classLabel: 'Blood Mage',
    archetype: 'blood_mage',
    sprite: 'blood_mage_t8_hemomancer',
    element: 'blood',
    weakness: 'fire',
    signatureSkillName: 'Crimson Arena Exsanguinate',
    signatureStatus: 'bleeding',
  },
  {
    id: 'colosseum_warden_lyra',
    name: 'Beast-Caller Lyra',
    classLabel: 'Warden',
    archetype: 'warden',
    sprite: 'warden_t6_hydra_tamer',
    element: 'earth',
    weakness: 'fire',
    signatureSkillName: 'Nemean Hydra Fang',
    signatureStatus: 'drenched',
  },
  {
    id: 'colosseum_shadowmancer_corvus',
    name: 'Ash-Weaver Corvus',
    classLabel: 'Shadowmancer',
    archetype: 'shadowmancer',
    sprite: 'shadowmancer_t7_voidcaller',
    element: 'curse',
    weakness: 'astral',
    signatureSkillName: 'Grey Shroud Severance',
    signatureStatus: 'blind',
  },
];

export function buildColosseumRoundEnemyTemplate(
  arena: ColosseumArenaDef,
  round: 1 | 2 | 3 | 4,
  heroTier: number,
  heroLevel: number,
  isAscended = false
): { template: EnemyTemplate; opponent: ColosseumOpponentSpec } {
  const opp = COLOSSEUM_CLASS_OPPONENTS[(round + arena.name.length) % COLOSSEUM_CLASS_OPPONENTS.length];
  const arenaTierBoost = arena.id === 'constantinople_hippodrome' ? 1 : 0;
  const effTier = isAscended
    ? 12
    : Math.max(1, Math.min(10, heroTier + (round === 4 ? 1 : 0) + arenaTierBoost));
  const bounds = getTierLevelBounds(effTier);
  const targetLvl = isAscended
    ? 300
    : Math.max(bounds.minLevel, Math.min(250, heroLevel + round * 2));
  const roundScale = 0.72 + round * 0.16;
  const ascHpMult = isAscended ? 2.25 : 1;
  const ascOffMult = isAscended ? 1.55 : 1;
  const ascDefMult = isAscended ? 1.4 : 1;
  const ascSpdBonus = isAscended ? 14 : 0;
  const ascRewardMult = isAscended ? 2.0 : 1;

  return {
    opponent: opp,
    template: {
      id: `${arena.id}_r${round}_${opp.id}`,
      name: `${opp.name} (${opp.classLabel})`,
      category: 'Historical Warrior',
      faction: arena.name,
      lore: `${arena.name} Round ${round}/4 Challenger — ${opp.classLabel} arena champion.`,
      biome: arena.biome,
      tier: effTier,
      level: targetLvl,
      isBoss: round === 4,
      hp: Math.round((340 + effTier * 190) * roundScale * ascHpMult),
      atk: Math.round((32 + effTier * 14) * roundScale * ascOffMult),
      mag: Math.round((30 + effTier * 13) * roundScale * ascOffMult),
      def: Math.round((20 + effTier * 9) * roundScale * ascDefMult),
      spd: Math.round(22 + effTier * 4 + round * 2 + ascSpdBonus),
      xpReward: Math.round(180 * effTier * roundScale * ascRewardMult),
      goldReward: Math.round(85 * effTier * roundScale * ascRewardMult),
      weakness: opp.weakness,
      signatureSkill: {
        name: opp.signatureSkillName,
        element: opp.element,
        multiplier: 1.38 + round * 0.08 + (isAscended ? 0.12 : 0),
        appliesStatus: opp.signatureStatus,
      },
    },
  };
}

// =============================================================================
// LOCALSTORAGE PERSISTENCE FOR FORGE, SETS, STORY/HADES, STRONGHOLD & RIFTS
// =============================================================================

const FORGE_ENDGAME_STORAGE_PREFIX = 'pantheon_forge_endgame_v1_';

export interface LocalForgeEndgameSave {
  salvageMaterials: SalvageMaterialBag;
  socketedSlotRunes: Partial<Record<EquipmentSlot, string>>;
  itemRarityRollPcts: Record<string, number>;
  itemDropBiomes: Record<string, BiomeId>;
  reapedSouls: number;
  stygianShards: number;
  hadesDefeated: boolean;
  hadesClearCount: number;
  deepestStygianRiftFloor: number;
  ultraMythicAwakeningRanks: Record<string, number>;
  discoveredUltraMythicIds: string[];
  stronghold: StrongholdState;
  colosseumTitles: string[];
  colosseumWins: number;
  stygianRiftsClosed: number;
  unlockedEndgameSkins: HeroSpriteSkinId[];
  updatedAt: number;
}

export function createDefaultForgeEndgameSave(now = Date.now()): LocalForgeEndgameSave {
  return {
    salvageMaterials: createEmptySalvageBag(),
    socketedSlotRunes: {},
    itemRarityRollPcts: {},
    itemDropBiomes: {},
    reapedSouls: 0,
    stygianShards: 0,
    hadesDefeated: false,
    hadesClearCount: 0,
    deepestStygianRiftFloor: 0,
    ultraMythicAwakeningRanks: {},
    discoveredUltraMythicIds: [],
    stronghold: createInitialStrongholdState(now),
    colosseumTitles: [],
    colosseumWins: 0,
    stygianRiftsClosed: 0,
    unlockedEndgameSkins: [],
    updatedAt: now,
  };
}

export function saveForgeEndgameExtras(
  heroSlotKey: string,
  payload: LocalForgeEndgameSave
): void {
  if (typeof window === 'undefined') return;
  try {
    if (!window.localStorage) return;
    window.localStorage.setItem(
      `${FORGE_ENDGAME_STORAGE_PREFIX}${heroSlotKey}`,
      JSON.stringify(payload)
    );
  } catch {
    // Ignore quota or SecurityError in restricted contexts
  }
}

export function loadForgeEndgameExtras(heroSlotKey: string): LocalForgeEndgameSave {
  const def = createDefaultForgeEndgameSave();
  if (typeof window === 'undefined') return def;
  try {
    if (!window.localStorage) return def;
    const raw = window.localStorage.getItem(`${FORGE_ENDGAME_STORAGE_PREFIX}${heroSlotKey}`);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<LocalForgeEndgameSave>;
    const hadesDefeated = Boolean(parsed.hadesDefeated);
    const hadesClearCount =
      typeof parsed.hadesClearCount === 'number' && Number.isFinite(parsed.hadesClearCount)
        ? Math.max(hadesDefeated ? 1 : 0, Math.floor(parsed.hadesClearCount))
        : hadesDefeated
        ? 1
        : 0;
    const stygianRiftsClosed =
      typeof parsed.stygianRiftsClosed === 'number' ? Math.max(0, Math.floor(parsed.stygianRiftsClosed)) : 0;
    const deepestStygianRiftFloor =
      typeof parsed.deepestStygianRiftFloor === 'number' && Number.isFinite(parsed.deepestStygianRiftFloor)
        ? Math.max(0, Math.floor(parsed.deepestStygianRiftFloor))
        : stygianRiftsClosed > 0
        ? Math.min(15, stygianRiftsClosed)
        : 0;
    return {
      salvageMaterials: {
        ...createEmptySalvageBag(),
        ...(parsed.salvageMaterials ?? {}),
      },
      socketedSlotRunes: parsed.socketedSlotRunes ?? {},
      itemRarityRollPcts: parsed.itemRarityRollPcts ?? {},
      itemDropBiomes: parsed.itemDropBiomes ?? {},
      reapedSouls: typeof parsed.reapedSouls === 'number' ? Math.max(0, Math.floor(parsed.reapedSouls)) : 0,
      stygianShards:
        typeof parsed.stygianShards === 'number' && Number.isFinite(parsed.stygianShards)
          ? Math.max(0, Math.floor(parsed.stygianShards))
          : 0,
      hadesDefeated,
      hadesClearCount,
      deepestStygianRiftFloor,
      ultraMythicAwakeningRanks:
        parsed.ultraMythicAwakeningRanks && typeof parsed.ultraMythicAwakeningRanks === 'object'
          ? parsed.ultraMythicAwakeningRanks
          : {},
      discoveredUltraMythicIds: Array.isArray(parsed.discoveredUltraMythicIds)
        ? parsed.discoveredUltraMythicIds.filter((id): id is string => typeof id === 'string')
        : [],
      stronghold: {
        ...createInitialStrongholdState(),
        ...(parsed.stronghold ?? {}),
      },
      colosseumTitles: Array.isArray(parsed.colosseumTitles) ? parsed.colosseumTitles : [],
      colosseumWins: typeof parsed.colosseumWins === 'number' ? parsed.colosseumWins : 0,
      stygianRiftsClosed,
      unlockedEndgameSkins: Array.isArray(parsed.unlockedEndgameSkins)
        ? (parsed.unlockedEndgameSkins as HeroSpriteSkinId[])
        : [],
      updatedAt: parsed.updatedAt ?? Date.now(),
    };
  } catch {
    return def;
  }
}
