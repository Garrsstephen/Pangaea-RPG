import { ArchetypeId, ElementType, StatusEffectId } from './classData';
import { ENEMY_BESTIARY, EnemyTemplate } from './combatData';
import { ENCOUNTER_MYTHIC_TEMPLATES } from './encounterMythicTemplates';
import { CUSTOM_ENDGAME_BESTIARY, SalvageMaterialId } from './forgeEndgameData';
import { IMMORTAL_LOOT_TEMPLATES } from './immortalLootData';
import { RAID_BOSS_LIST, RaidBossDefinition } from './raidData';
import { IMMORTAL_LIST, isImmortalEnemyId } from './realmImmortalData';
import { MIDWINTER_RIME_ENEMY_IDS, SEASONAL_EVENTS } from './seasonalEventsData';
import { WORLD_EVENTS } from './worldEventData';
import { BIOMES, BiomeId } from './worldData';
import {
  EquipmentSlot,
  LootItemTemplate,
  LootRarity,
  LootStatTemplate,
  MythicCombatMod,
  RealmAffinity,
  WeaponHandedness,
} from '../types/game';
import { SpriteKey } from '../utils/pixelSprites';

// =============================================================================
// LORE-DRIVEN LOOT GENERATION ACROSS ALL REGISTERED ENEMIES IN PANGAEA RPG
// =============================================================================
// Scans every enemy across:
//   - ENEMY_BESTIARY (standard monsters, regional bosses, night bosses,
//     dungeon bosses, Midwinter enemies, world-event bosses)
//   - CUSTOM_ENDGAME_BESTIARY (Hades + Stygian Soul-Rift bosses & shades)
//   - RAID_BOSS_LIST (all Pantheon Raid bosses)
//   - IMMORTAL_LIST (all Outer Realm Immortal bosses)
//   - SEASONAL_EVENTS & WORLD_EVENTS
//
// Deterministically synthesizes folklore-accurate items, trophies, crafting
// materials, boss-bound Mythics (1/1,000), and raid-bound Ultra-Mythics
// (1/4,000) without overwriting or breaking any existing bespoke drop tables.
// =============================================================================

export interface LoreEnemyLootEntry {
  enemyId: string;
  tierHint: 'monster' | 'event_mob' | 'boss' | 'event_boss' | 'realm_boss_or_raid';
  normalPoolIds: string[];
  trophyPoolIds: string[];
  mythicPoolIds: string[];
  ultraMythicPoolIds: string[];
  bonusMaterials: Partial<Record<SalvageMaterialId, number>>;
  bonusTokens?: {
    worldEventMarks?: number;
    seasonalCurrency?: number;
    stygianShards?: number;
  };
  /** When true, normalPoolIds augment existing MOB_LOOT_TABLES instead of replacing them */
  augmentMobCatalog: boolean;
}

type CombatArchetypeKind = 'bruiser' | 'caster' | 'assassin' | 'archer' | 'blood' | 'mystic';

interface UnifiedEnemyRecord {
  id: string;
  name: string;
  title?: string;
  lore: string;
  biome: BiomeId;
  tier: number;
  element: ElementType;
  statusOnHit?: StatusEffectId;
  category: string;
  faction?: string;
  habitat?: string;
  isBoss: boolean;
  isRaid: boolean;
  isImmortal: boolean;
  isEvent: boolean;
  isEventMob: boolean;
  isEventBoss: boolean;
  isEventRaidCandidate: boolean;
}

const ALL_CLASSES: ArchetypeId[] = [
  'warrior',
  'mage',
  'rogue',
  'warden',
  'shadowmancer',
  'monk',
  'sword_dancer',
  'blood_mage',
  'exorcist',
  'skald',
];

const MELEE_CLASSES: ArchetypeId[] = ['warrior', 'warden', 'monk', 'sword_dancer', 'skald'];
const CASTER_CLASSES: ArchetypeId[] = ['mage', 'blood_mage', 'shadowmancer', 'warden'];
const AGILE_CLASSES: ArchetypeId[] = ['rogue', 'sword_dancer', 'shadowmancer', 'monk'];
const BLOOD_CLASSES: ArchetypeId[] = ['blood_mage', 'shadowmancer', 'warrior', 'sword_dancer'];
const ARCHER_CLASSES: ArchetypeId[] = ['rogue', 'warden', 'warrior', 'sword_dancer'];

// Preserve curated bespoke enemies untouched where they already define exact signature pools
const BESPOKE_NORMAL_PRESERVED_IDS = new Set<string>([
  'rime_bruiser',
  'yule_goliath',
  'ymir_vane_glacial_regent',
  'fenrir_boss',
  'hades_underworld_boss',
  'apep_boss',
  'talos_boss',
  'yurlunggur_boss',
  'event_abyssal_morrigan',
  'event_sun_serpent_yurlung',
  'event_solar_ra_phoenix',
  'event_thunderbird_sovereign',
  'event_crimson_archvampire',
  'event_astral_valkyrie',
]);

const BESPOKE_TROPHY_PRESERVED_IDS = new Set<string>(['yule_goliath']);

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pickDet<T>(list: readonly T[], seed: number, offset = 0): T {
  return list[(seed + offset) % list.length];
}

// =============================================================================
// BIOME, REALM & ELEMENTAL LORE PALETTES
// =============================================================================

interface BiomeLoreMeta {
  realmAffinity: RealmAffinity;
  regionLabel: string;
  materialAdjs: readonly string[];
  craftPhrase: string;
  primaryMat: SalvageMaterialId;
  secondaryMat: SalvageMaterialId;
}

const BIOME_LORE_META: Record<BiomeId, BiomeLoreMeta> = {
  uk: {
    realmAffinity: 'coastal',
    regionLabel: 'Albion & the Celtic Isles',
    materialAdjs: ['Bog-Iron', 'Ogham', 'Cromlech', 'Woad-Tempered', 'Moorstone', 'Peat-Forged'],
    craftPhrase: 'tempered along misty Albion barrows and standing-stone cairns',
    primaryMat: 'tide_worn_pearl_shards',
    secondaryMat: 'ancient_oak_resin',
  },
  iceland: {
    realmAffinity: 'alpine',
    regionLabel: 'Icelandic Calderas',
    materialAdjs: ['Basalt', 'Tephra', 'Geyser-Quenched', 'Caldera', 'Rime-Ash', 'Obsidian-Vein'],
    craftPhrase: 'quenched where North Atlantic glaciers clash with volcanic fissures',
    primaryMat: 'frost_iron_ore',
    secondaryMat: 'peak_crystal_dust',
  },
  greenland: {
    realmAffinity: 'alpine',
    regionLabel: 'Kalaallit Permafrost',
    materialAdjs: ['Permafrost', 'Narwhal-Ivory', 'Aurora-Veined', 'Soapstone', 'Drift-Ice', 'Glacier'],
    craftPhrase: 'carved from meteoric sky-iron and sea-ice beneath the northern aurora',
    primaryMat: 'frost_iron_ore',
    secondaryMat: 'peak_crystal_dust',
  },
  scandinavia: {
    realmAffinity: 'coastal',
    regionLabel: 'Midgard Fjords & Midwinter Wilds',
    materialAdjs: ['Runic', 'Ulfberht', 'Fjord-Forged', 'Hoarfrost', 'Valknut', 'Amber-Inlaid'],
    craftPhrase: 'pattern-welded in fjord bloomeries and bound in elder skaldic runes',
    primaryMat: 'frost_iron_ore',
    secondaryMat: 'sea_salt_mist_dust',
  },
  europe: {
    realmAffinity: 'forest',
    regionLabel: 'Continental Megaliths & Old Woods',
    materialAdjs: ['Hallstatt', 'Alpine', 'Celtic-Bronze', 'Wealden', 'Danubian', 'Votive'],
    craftPhrase: 'forged in Hallstatt hill-fort foundries and ancient forest shrines',
    primaryMat: 'ancient_oak_resin',
    secondaryMat: 'peak_crystal_dust',
  },
  southern_europe: {
    realmAffinity: 'alpine',
    regionLabel: 'Roman Peninsula & Vesuvian Ridges',
    materialAdjs: ['Praetorian', 'Vesuvian', 'Campanian', 'Appian', 'Capitoline', 'Senate-Bronze'],
    craftPhrase: 'hammered in Mars-blessed Roman armories and cooled in volcanic springs',
    primaryMat: 'frost_iron_ore',
    secondaryMat: 'sun_scorched_orichalcum',
  },
  eastern_europe: {
    realmAffinity: 'forest',
    regionLabel: 'Carpathia & the Rus Taiga',
    materialAdjs: ['Carpathian', 'Varangian', 'Wallachian', 'Birch-Charcoal', 'Blood-Silver', 'Novgorod'],
    craftPhrase: 'tempered in Carpathian silver-smelters and moonlit birch-forest forges',
    primaryMat: 'ancient_oak_resin',
    secondaryMat: 'frost_iron_ore',
  },
  north_america: {
    realmAffinity: 'forest',
    regionLabel: 'Turtle Island & Xibalba',
    materialAdjs: ['Pachuca', 'Cahokian', 'Obsidian-Knapped', 'Turquoise', 'Canyon-Copper', 'Wampum'],
    craftPhrase: 'knapped from volcanic Pachuca glass and hammered sacred lake-copper',
    primaryMat: 'ancient_oak_resin',
    secondaryMat: 'desert_glass_dust',
  },
  south_america: {
    realmAffinity: 'alpine',
    regionLabel: 'Andean Peaks & Cloud Forests',
    materialAdjs: ['Tumbaga', 'Chavín', 'Andean', 'Nazca', 'Condor-Gold', 'Qorikancha'],
    craftPhrase: 'burnished with tumbaga gold-copper alloy in high Andean sun-forges',
    primaryMat: 'sun_scorched_orichalcum',
    secondaryMat: 'peak_crystal_dust',
  },
  mediterranean: {
    realmAffinity: 'arid',
    regionLabel: 'Aegean, Nile & Mesopotamia',
    materialAdjs: ['Orichalcum', 'Lapis', 'Electrum', 'Porphyry', 'Cuneiform', 'Natron-Tempered'],
    craftPhrase: 'cast in Nile electrum crucibles and Cretan bronze sanctuaries',
    primaryMat: 'sun_scorched_orichalcum',
    secondaryMat: 'desert_glass_dust',
  },
  africa: {
    realmAffinity: 'arid',
    regionLabel: 'Kushite Savanna & Zambezi',
    materialAdjs: ['Meroë-Iron', 'Akan-Gold', 'Nok-Terracotta', 'Kushite', 'Sankore', 'Zambezi'],
    craftPhrase: 'smelted in towering Meroë iron furnaces and gilded with Akan gold-dust',
    primaryMat: 'sun_scorched_orichalcum',
    secondaryMat: 'desert_glass_dust',
  },
  asia: {
    realmAffinity: 'alpine',
    regionLabel: 'Vedic Rivers & Kunlun',
    materialAdjs: ['Wootz', 'Shang-Bronze', 'Kunlun-Jade', 'Vedic', 'Haojing', 'Saraswati'],
    craftPhrase: 'folded from crucible wootz steel and carved Kunlun ritual jade',
    primaryMat: 'peak_crystal_dust',
    secondaryMat: 'astral_dust',
  },
  japan: {
    realmAffinity: 'coastal',
    regionLabel: 'Yamato Shrines & Caldera Peaks',
    materialAdjs: ['Tamahagane', 'Onmyō', 'Magatama', 'Jōmon', 'Sakura-Lacquer', 'Torii-Gilded'],
    craftPhrase: 'folded from black iron-sand tamahagane in sacred mountain shrine smithies',
    primaryMat: 'tide_worn_pearl_shards',
    secondaryMat: 'peak_crystal_dust',
  },
  australia: {
    realmAffinity: 'arid',
    regionLabel: 'Dreamtime Ochre Songlines',
    materialAdjs: ['Ochre-Painted', 'Songline', 'Uluru-Sandstone', 'Mulga', 'Wandjina', 'Billabong'],
    craftPhrase: 'anointed with sacred red ochre and fire-hardened along ancient songlines',
    primaryMat: 'desert_glass_dust',
    secondaryMat: 'ancient_oak_resin',
  },
  ancient_greece: {
    realmAffinity: 'coastal',
    regionLabel: 'Hellas & the Sunken Aegean',
    materialAdjs: ['Corinthian', 'Delphic', 'Mycenaean', 'Olympian', 'Spartan-Iron', 'Coral-Bronze'],
    craftPhrase: 'forged in Hephaestus-blessed Aegean hearths and salt-hardened in Greek seas',
    primaryMat: 'tide_worn_pearl_shards',
    secondaryMat: 'sun_scorched_orichalcum',
  },
};

interface ElementLoreMeta {
  adjs: readonly string[];
  nounPrefix: readonly string[];
  defaultStatus: StatusEffectId;
  materialBias?: SalvageMaterialId;
  powerPhrase: string;
}

const ELEMENT_LORE_META: Record<ElementType, ElementLoreMeta> = {
  fire: {
    adjs: ['Cinder', 'Ember-Forged', 'Solar', 'Pyre', 'Caldera'],
    nounPrefix: ['Flame', 'Ash', 'Brimstone', 'Hearth'],
    defaultStatus: 'burning',
    materialBias: 'sun_scorched_orichalcum',
    powerPhrase: 'radiates searing volcanic ember-heat',
  },
  water: {
    adjs: ['Tidal', 'Glacial', 'Brine-Carved', 'Rime', 'Abyssal'],
    nounPrefix: ['Tide', 'Frost', 'Deluge', 'Maelstrom'],
    defaultStatus: 'drenched',
    materialBias: 'tide_worn_pearl_shards',
    powerPhrase: 'channels freezing brine and relentless tidal surges',
  },
  storm: {
    adjs: ['Thunder', 'Tempest', 'Fulminant', 'Storm-Wrought', 'Gale-Spark'],
    nounPrefix: ['Lightning', 'Squall', 'Thunderhead', 'Arc'],
    defaultStatus: 'stunned',
    materialBias: 'sea_salt_mist_dust',
    powerPhrase: 'crackles with high-altitude lightning resonance',
  },
  earth: {
    adjs: ['Monolith', 'Basalt', 'Crag-Bound', 'Ochre', 'Root-Woven'],
    nounPrefix: ['Stone', 'Quake', 'Granite', 'Thorn'],
    defaultStatus: 'slowed',
    materialBias: 'ancient_oak_resin',
    powerPhrase: 'anchors strikes with tectonic stone-weight',
  },
  wind: {
    adjs: ['Zephyr', 'Gale-Cut', 'Sky-Borne', 'Pinion', 'Cyclone'],
    nounPrefix: ['Gale', 'Breeze', 'Squall', 'Feather'],
    defaultStatus: 'slowed',
    materialBias: 'peak_crystal_dust',
    powerPhrase: 'whistles with razor-sharp highland air currents',
  },
  blood: {
    adjs: ['Sanguine', 'Crimson', 'Vein-Etched', 'Scarlet', 'Ichor'],
    nounPrefix: ['Blood', 'Ichor', 'Crimson', 'Fang'],
    defaultStatus: 'bleeding',
    materialBias: 'void_star_fragments',
    powerPhrase: 'drinks vital essence and deepens rending wounds',
  },
  physical: {
    adjs: ['Ironbound', 'War-Scarred', 'Bone-Hafted', 'Cleaving', 'Vanguard'],
    nounPrefix: ['Iron', 'Fang', 'Horn', 'Claw'],
    defaultStatus: 'bleeding',
    powerPhrase: 'delivers crushing martial impact through heavy armor',
  },
  curse: {
    adjs: ['Hex-Bound', 'Stygian', 'Wraith-Woven', 'Dread', 'Blighted'],
    nounPrefix: ['Hex', 'Blight', 'Shade', 'Omen'],
    defaultStatus: 'cursed',
    materialBias: 'astral_dust',
    powerPhrase: 'weaves ancient maledictions that unravel enemy defenses',
  },
  astral: {
    adjs: ['Starforged', 'Celestial', 'Eclipse', 'Constellation', 'Solstice'],
    nounPrefix: ['Star', 'Eclipse', 'Zenith', 'Nebula'],
    defaultStatus: 'blind',
    materialBias: 'astral_dust',
    powerPhrase: 'focuses refracted starlight from Pangaea’s firmament',
  },
};

// =============================================================================
// VERIFIED ITEM SPRITE KEYS (100% VERIFIED AGAINST pixelSprites.ts)
// =============================================================================

const WEAPON_ICONS: Record<CombatArchetypeKind, Record<'low' | 'mid' | 'high' | 'mythic', readonly SpriteKey[]>> = {
  bruiser: {
    low: ['item_basic_copper_khopesh', 'item_std_bronze_cleaver', 'item_std_obsidian_macana'],
    mid: ['item_adv_vajra_spear', 'item_greece_kopis', 'item_raid_royal_oak_club'],
    high: ['item_leg_marduk_cleaver', 'item_orn_crimson_labrys', 'item_raid_leek_lance'],
    mythic: ['item_orn_crimson_labrys', 'item_leg_marduk_cleaver', 'item_weapon_firepike', 'item_raid_leek_lance'],
  },
  caster: {
    low: ['item_basic_cedar_wand', 'item_std_lapis_rod', 'item_std_lapis_wand'],
    mid: ['item_adv_agni_censer_staff', 'item_adv_astral_wand', 'item_greece_keraunos_staff'],
    high: ['item_leg_babylon_grimoire_staff', 'item_leg_amethyst_wand', 'item_orn_brahmanda_scepter'],
    mythic: ['item_orn_brahmanda_scepter', 'item_orn_solar_wand', 'item_mythic_omnimancer_wand', 'item_greece_keraunos_staff'],
  },
  assassin: {
    low: ['item_basic_flint_dirk', 'item_basic_copper_khopesh'],
    mid: ['item_adv_serpent_kukri', 'item_talos_ichor_kris'],
    high: ['item_leg_xibalba_twin_fangs', 'item_orn_tezcat_mirror_blade', 'item_orn_scorpion_stiletto'],
    mythic: ['item_orn_tezcat_mirror_blade', 'item_apep_fangs_unlit_duat', 'item_orn_scorpion_stiletto', 'item_leg_xibalba_twin_fangs'],
  },
  archer: {
    low: ['item_basic_hunter_bow', 'item_std_recurve_bow', 'item_basic_light_crossbow'],
    mid: ['item_adv_composite_bow', 'item_std_iron_crossbow', 'item_adv_siege_arbalest'],
    high: ['item_leg_shadow_warbow', 'item_leg_repeating_crossbow', 'item_orn_astral_runebow'],
    mythic: ['item_orn_astral_runebow', 'item_orn_astral_crossbow', 'item_leg_shadow_warbow'],
  },
  blood: {
    low: ['item_basic_iron_scythe', 'item_std_crimson_scythe'],
    mid: ['item_adv_sanguine_scythe', 'item_adv_serpent_kukri'],
    high: ['item_leg_stygian_scythe', 'item_orn_harbinger_scythe'],
    mythic: ['item_orn_harbinger_scythe', 'item_leg_stygian_scythe', 'item_talos_ichor_kris'],
  },
  mystic: {
    low: ['item_std_lapis_rod', 'item_std_bronze_cleaver', 'item_std_obsidian_macana'],
    mid: ['item_adv_vajra_spear', 'item_adv_agni_censer_staff', 'item_greece_keraunos_staff'],
    high: ['item_leg_marduk_cleaver', 'item_orn_brahmanda_scepter', 'item_orn_crimson_labrys'],
    mythic: ['item_orn_brahmanda_scepter', 'item_orn_crimson_labrys', 'item_mythic_omnimancer_wand', 'item_apep_fangs_unlit_duat'],
  },
};

const OFFHAND_ICONS: Record<CombatArchetypeKind, Record<'low' | 'mid' | 'high' | 'mythic', readonly SpriteKey[]>> = {
  bruiser: {
    low: ['item_basic_reed_buckler', 'item_std_hoplon_rim'],
    mid: ['item_adv_bullhorn_shield', 'item_rome_eagle_scutum', 'item_adv_obsidian_buckler'],
    high: ['item_leg_phalanx_mirror', 'item_orn_caldera_tower', 'item_raid_iron_grate_bulwark'],
    mythic: ['item_orn_caldera_tower', 'item_raid_iron_grate_bulwark', 'item_leg_phalanx_mirror'],
  },
  caster: {
    low: ['item_basic_clay_tablet_focus', 'item_std_monsoon_tome'],
    mid: ['item_adv_astrologer_orb', 'item_adv_soma_chalice'],
    high: ['item_leg_veda_yantra_wheel', 'item_leg_feathered_encyclopaedia', 'item_orn_oracle_pythia_censer'],
    mythic: ['item_orn_oracle_pythia_censer', 'item_apep_mirror_ra_barge', 'item_raid_pendragon_focus'],
  },
  assassin: {
    low: ['item_std_parrying_katar', 'item_basic_clay_tablet_focus'],
    mid: ['item_adv_obsidian_buckler', 'item_adv_astrologer_orb'],
    high: ['item_leg_smoke_gauntlet', 'item_orn_oracle_pythia_censer'],
    mythic: ['item_leg_smoke_gauntlet', 'item_apep_mirror_ra_barge', 'item_orn_oracle_pythia_censer'],
  },
  archer: {
    low: ['item_basic_leather_quiver', 'item_std_barbed_quiver'],
    mid: ['item_adv_venom_quiver'],
    high: ['item_leg_gilded_quiver', 'item_orn_astral_quiver'],
    mythic: ['item_orn_astral_quiver', 'item_leg_gilded_quiver'],
  },
  blood: {
    low: ['item_basic_clay_tablet_focus', 'item_std_monsoon_tome'],
    mid: ['item_adv_soma_chalice', 'item_adv_astrologer_orb'],
    high: ['item_adv_soma_chalice', 'item_orn_oracle_pythia_censer'],
    mythic: ['item_orn_oracle_pythia_censer', 'item_apep_mirror_ra_barge', 'item_raid_pendragon_focus'],
  },
  mystic: {
    low: ['item_std_monsoon_tome', 'item_std_hoplon_rim'],
    mid: ['item_adv_astrologer_orb', 'item_adv_bullhorn_shield'],
    high: ['item_leg_veda_yantra_wheel', 'item_orn_oracle_pythia_censer', 'item_raid_pendragon_focus'],
    mythic: ['item_raid_pendragon_focus', 'item_apep_mirror_ra_barge', 'item_orn_caldera_tower'],
  },
};

const ARMOR_ICONS: Record<CombatArchetypeKind, Record<'low' | 'mid' | 'high' | 'mythic', readonly SpriteKey[]>> = {
  bruiser: {
    low: ['item_basic_linen_cuirass', 'item_std_phalanx_breastplate'],
    mid: ['item_adv_zhou_scale_mail', 'item_talos_brass_carapace'],
    high: ['item_leg_terracotta_lamellar', 'item_orn_warlord_mantle', 'item_raid_wealden_plate'],
    mythic: ['item_orn_warlord_mantle', 'item_raid_wealden_plate', 'item_talos_brass_carapace'],
  },
  caster: {
    low: ['item_basic_linen_cuirass', 'item_std_scribe_vestments'],
    mid: ['item_adv_astral_silk_robe'],
    high: ['item_leg_duat_star_mantle', 'item_orn_demiurge_raiment'],
    mythic: ['item_orn_demiurge_raiment', 'item_apep_duat_star_shroud', 'item_leg_duat_star_mantle'],
  },
  assassin: {
    low: ['item_basic_linen_cuirass', 'item_std_jaguar_brigandine'],
    mid: ['item_adv_corsair_leather'],
    high: ['item_leg_night_jaguar_cloak', 'item_orn_crimson_shinobi_garb'],
    mythic: ['item_orn_crimson_shinobi_garb', 'item_leg_night_jaguar_cloak', 'item_apep_duat_star_shroud'],
  },
  archer: {
    low: ['item_basic_linen_cuirass', 'item_std_jaguar_brigandine'],
    mid: ['item_adv_corsair_leather', 'item_adv_zhou_scale_mail'],
    high: ['item_leg_night_jaguar_cloak', 'item_orn_crimson_shinobi_garb'],
    mythic: ['item_leg_night_jaguar_cloak', 'item_orn_warlord_mantle'],
  },
  blood: {
    low: ['item_std_scribe_vestments', 'item_std_jaguar_brigandine'],
    mid: ['item_adv_astral_silk_robe', 'item_adv_corsair_leather'],
    high: ['item_leg_duat_star_mantle', 'item_orn_crimson_shinobi_garb'],
    mythic: ['item_orn_crimson_shinobi_garb', 'item_apep_duat_star_shroud', 'item_orn_demiurge_raiment'],
  },
  mystic: {
    low: ['item_std_scribe_vestments', 'item_std_phalanx_breastplate'],
    mid: ['item_adv_astral_silk_robe', 'item_adv_zhou_scale_mail'],
    high: ['item_leg_duat_star_mantle', 'item_orn_demiurge_raiment', 'item_orn_warlord_mantle'],
    mythic: ['item_apep_duat_star_shroud', 'item_orn_demiurge_raiment', 'item_raid_wealden_plate'],
  },
};

const HELMET_ICONS: Record<'low' | 'mid' | 'high' | 'mythic', readonly SpriteKey[]> = {
  low: ['item_basic_helmet', 'item_std_helmet'],
  mid: ['item_adv_helmet', 'item_greece_laurel_circlet'],
  high: ['item_leg_helmet', 'item_orn_helmet', 'item_crown_t6_starforged_circlet', 'item_raid_chancton_crown'],
  mythic: [
    'item_crown_t7_wyrmcrest_horns',
    'item_crown_t8_forge_laurel',
    'item_crown_t9_chancton_antlers',
    'item_crown_t10_pendragon_crown',
    'item_crown_t10_gaia_halo',
    'item_apep_crown_horizon_eater',
    'item_orn_helmet',
  ],
};

const LEGS_ICONS: Record<'low' | 'mid' | 'high' | 'mythic', readonly SpriteKey[]> = {
  low: ['item_basic_legs', 'item_std_legs'],
  mid: ['item_adv_legs'],
  high: ['item_leg_legs', 'item_orn_legs'],
  mythic: ['item_orn_legs', 'item_raid_wyrmscale_greaves', 'item_leg_legs'],
};

const FEET_ICONS: Record<'low' | 'mid' | 'high' | 'mythic', readonly SpriteKey[]> = {
  low: ['item_basic_feet', 'item_std_feet'],
  mid: ['item_adv_feet'],
  high: ['item_leg_feet', 'item_orn_feet'],
  mythic: ['item_orn_feet', 'item_raid_chalk_treads', 'item_leg_feet'],
};

const AMULET_TROPHY_ICONS: Record<'low' | 'mid' | 'high' | 'mythic', readonly SpriteKey[]> = {
  low: ['item_basic_clay_seal', 'item_basic_river_pebble', 'item_std_carnelian_beads', 'item_std_lapis_scarab'],
  mid: ['item_adv_stepwell_astrolabe', 'item_std_lapis_scarab', 'item_talos_ankle_seal'],
  high: [
    'item_leg_jade_seal_haojing',
    'item_orn_obsidian_heart_vessel',
    'item_talos_ankle_seal',
  ],
  mythic: [
    'item_orn_obsidian_heart_vessel',
    'item_leg_jade_seal_haojing',
    'item_talos_ankle_seal',
  ],
};

// =============================================================================
// ARCHETYPE & EPITHET EXTRACTION FROM ENEMY LORE
// =============================================================================

function inferCombatArchetype(enemy: UnifiedEnemyRecord): CombatArchetypeKind {
  const text = `${enemy.name} ${enemy.category} ${enemy.faction ?? ''} ${enemy.lore}`.toLowerCase();
  if (
    /\b(blood|vampir|crimson|sanguin|carmilla|dracul|striga|fury|megaera|reaper|ghoul|leech|ichor|sacrifice|chupacabra|soucouyant|vetala)\b/.test(
      text
    ) ||
    enemy.element === 'blood'
  ) {
    return 'blood';
  }
  if (
    /\b(archer|bow|hunter|huntress|ranger|sniper|centaur|orion|stalker|marksman|skirmisher|sling|javelin|harpoon)\b/.test(
      text
    )
  ) {
    return 'archer';
  }
  if (
    /\b(mage|witch|shaman|oracle|seer|druid|lich|wisp|phantom|wraith|spirit|banshee|siren|circe|priest|sorcer|onmyo|kitsune|nymph|dryad|mystic|koschei|pontifex|scholar|scribe)\b/.test(
      text
    ) ||
    enemy.element === 'astral' ||
    enemy.element === 'curse'
  ) {
    return 'caster';
  }
  if (
    /\b(shadow|assassin|thief|serpent|viper|spider|scorpion|night|shinobi|rogue|bat|camazotz|crow|raven|fox|jackal|anubis|shuck|hound|wolf|fenrir|nattmara|popobawa|tengu|kappa)\b/.test(
      text
    )
  ) {
    return 'assassin';
  }
  if (
    /\b(dragon|wyrm|leviathan|phoenix|thunderbird|allfather|emperor|sovereign|god|deity|avatar|quetzalcoatl|amaterasu|shiva|odin|thor|poseidon|jupiter|baiame|indra|yurlunggur|tiamat|orochi|amaru|bennu|wakinyan)\b/.test(
      text
    )
  ) {
    return 'mystic';
  }
  return 'bruiser';
}

function getClassesForArchetype(arch: CombatArchetypeKind, isHighTierOrMythic: boolean): ArchetypeId[] {
  if (isHighTierOrMythic) return ALL_CLASSES;
  switch (arch) {
    case 'bruiser':
      return MELEE_CLASSES;
    case 'caster':
      return CASTER_CLASSES;
    case 'assassin':
      return AGILE_CLASSES;
    case 'archer':
      return ARCHER_CLASSES;
    case 'blood':
      return BLOOD_CLASSES;
    case 'mystic':
      return ALL_CLASSES;
  }
}

function extractEnemyShortMotif(name: string): string {
  const cleaned = name
    .replace(/,.*$/, '')
    .replace(/\b(the|of|lord|king|queen|elder|apex|great|ancient|abyssal|coral-bound|tidal|horn|horned|unbound)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  const tokens = cleaned.split(' ').filter((w) => w.length >= 3);
  if (tokens.length === 0) return name.split(' ')[0] || 'Ancient';
  if (tokens.length === 1) return tokens[0];
  return tokens[tokens.length - 1];
}

function makePossessive(name: string): string {
  const base = name.replace(/,.*$/, '').trim();
  if (!base) return 'Ancient';
  return base.endsWith('s') || base.endsWith('x') || base.endsWith('z') ? `${base}’` : `${base}’s`;
}

function summarizeLoreSnippet(lore: string, maxLen = 110): string {
  const clean = lore.replace(/\s+/g, ' ').trim();
  if (!clean) return 'Relic torn from a storied adversary of Pangaea Aeterna.';
  const firstSentence = clean.split(/(?<=[.!?])\s+/)[0] ?? clean;
  if (firstSentence.length <= maxLen) return firstSentence;
  return `${firstSentence.slice(0, maxLen - 1).trimEnd()}…`;
}

function tierToIconBand(tier: number, isMythic: boolean): 'low' | 'mid' | 'high' | 'mythic' {
  if (isMythic) return 'mythic';
  if (tier >= 8) return 'high';
  if (tier >= 4) return 'mid';
  return 'low';
}

function tierToNormalRarity(tier: number, isBossOrRaid: boolean): Exclude<LootRarity, 'Mythic'> {
  if (isBossOrRaid) {
    if (tier >= 8) return 'Ornate';
    if (tier >= 5) return 'Legendary';
    return 'Advanced';
  }
  if (tier >= 9) return 'Ornate';
  if (tier >= 7) return 'Legendary';
  if (tier >= 4) return 'Advanced';
  if (tier >= 2) return 'Standard';
  return 'Basic';
}

function computeScaledStats(
  slot: EquipmentSlot,
  arch: CombatArchetypeKind,
  tier: number,
  rarity: LootRarity,
  isUltra: boolean,
  handedness?: WeaponHandedness
): LootStatTemplate {
  const t = Math.max(1, Math.min(10, Math.round(tier || 1)));
  const rMult =
    rarity === 'Mythic'
      ? isUltra
        ? 4.4
        : 3.1
      : rarity === 'Ornate'
        ? 2.25
        : rarity === 'Legendary'
          ? 1.85
          : rarity === 'Advanced'
            ? 1.45
            : rarity === 'Standard'
              ? 1.15
              : 0.9;

  const isCaster = arch === 'caster' || arch === 'blood';
  const isAgile = arch === 'assassin' || arch === 'archer';
  const isHybrid = arch === 'mystic';
  const twoHandBoost = handedness === 'two_handed' ? 1.28 : 1.0;

  const scale = (base: number) => Math.max(0, Math.round(base * (0.65 + t * 0.22) * rMult * twoHandBoost));

  if (slot === 'Weapon') {
    const atk = isCaster ? (arch === 'blood' ? scale(4) : 0) : scale(isAgile ? 14 : 16);
    const mag = isCaster ? scale(17) : isHybrid ? scale(12) : isAgile ? scale(3) : 0;
    return {
      atk,
      mag,
      def: scale(isCaster ? 3 : 5),
      spd: Math.max(2, Math.round((isAgile ? 7 : 4) * (0.6 + t * 0.14) * (rarity === 'Mythic' ? 1.9 : 1.1))),
      crit: Math.max(2, Math.round((isAgile ? 8 : 5) * (0.55 + t * 0.12) * (rarity === 'Mythic' ? 1.8 : 1.1))),
      hpBonus: rarity === 'Mythic' ? scale(28) : t >= 4 ? scale(14) : undefined,
      wardBonus: isCaster || isHybrid || rarity === 'Mythic' ? scale(22) : undefined,
      resBonus: rarity === 'Mythic' ? Math.round(6 + t * (isUltra ? 1.8 : 1.1)) : undefined,
    };
  }

  if (slot === 'Off-Hand') {
    return {
      atk: isCaster ? 0 : scale(9),
      mag: isCaster || isHybrid ? scale(12) : scale(2),
      def: scale(arch === 'bruiser' ? 13 : 8),
      spd: Math.max(2, Math.round(4 * (0.6 + t * 0.12) * (rarity === 'Mythic' ? 1.7 : 1))),
      crit: Math.max(2, Math.round(4 * (0.6 + t * 0.12) * (rarity === 'Mythic' ? 1.7 : 1))),
      hpBonus: scale(20),
      wardBonus: scale(isCaster ? 26 : 16),
      resBonus: rarity === 'Mythic' ? Math.round(5 + t * (isUltra ? 1.6 : 1.0)) : undefined,
    };
  }

  if (slot === 'Armor' || slot === 'Legs') {
    const mult = slot === 'Armor' ? 1.0 : 0.84;
    return {
      atk: Math.round(scale(isCaster ? 2 : 6) * mult),
      mag: Math.round(scale(isCaster || isHybrid ? 8 : 2) * mult),
      def: Math.round(scale(arch === 'bruiser' ? 16 : 12) * mult),
      spd: Math.max(2, Math.round(4 * (0.6 + t * 0.12) * (rarity === 'Mythic' ? 1.6 : 1))),
      crit: Math.max(1, Math.round(3 * (0.6 + t * 0.11) * (rarity === 'Mythic' ? 1.6 : 1))),
      hpBonus: Math.round(scale(36) * mult),
      wardBonus: Math.round(scale(isCaster ? 30 : 20) * mult),
      resBonus: rarity === 'Mythic' ? Math.round((6 + t) * (isUltra ? 1.5 : 1.0)) : undefined,
    };
  }

  if (slot === 'Helmet' || slot === 'Feet') {
    return {
      atk: scale(isCaster ? 2 : 6),
      mag: scale(isCaster || isHybrid ? 8 : 2),
      def: scale(9),
      spd: Math.max(2, Math.round((slot === 'Feet' ? 7 : 4) * (0.6 + t * 0.13) * (rarity === 'Mythic' ? 1.7 : 1))),
      crit: Math.max(2, Math.round((slot === 'Helmet' ? 6 : 5) * (0.6 + t * 0.12) * (rarity === 'Mythic' ? 1.7 : 1))),
      hpBonus: scale(22),
      wardBonus: scale(18),
      resBonus: rarity === 'Mythic' ? Math.round(5 + t * (isUltra ? 1.4 : 0.9)) : undefined,
    };
  }

  // Amulet / Trophy Relic
  return {
    atk: scale(isCaster ? 3 : 8),
    mag: scale(isCaster || isHybrid ? 10 : 4),
    def: scale(7),
    spd: Math.max(2, Math.round(5 * (0.6 + t * 0.12) * (rarity === 'Mythic' ? 1.7 : 1))),
    crit: Math.max(2, Math.round(5 * (0.6 + t * 0.12) * (rarity === 'Mythic' ? 1.7 : 1))),
    hpBonus: scale(24),
    wardBonus: scale(22),
    resBonus: rarity === 'Mythic' ? Math.round(7 + t * (isUltra ? 1.7 : 1.1)) : t >= 5 ? Math.round(3 + t * 0.6) : undefined,
  };
}

function selectMaterialsForEnemy(enemy: UnifiedEnemyRecord): Partial<Record<SalvageMaterialId, number>> {
  const bMeta = BIOME_LORE_META[enemy.biome] ?? BIOME_LORE_META.europe;
  const eMeta = ELEMENT_LORE_META[enemy.element] ?? ELEMENT_LORE_META.physical;
  const mats: Partial<Record<SalvageMaterialId, number>> = {};

  const add = (id: SalvageMaterialId, qty: number) => {
    if (qty <= 0) return;
    mats[id] = (mats[id] ?? 0) + qty;
  };

  if (enemy.isRaid || enemy.isImmortal) {
    add(bMeta.primaryMat, 2);
    add(eMeta.materialBias ?? bMeta.secondaryMat, 2);
    add('void_star_fragments', enemy.tier >= 8 ? 2 : 1);
  } else if (enemy.isEventBoss) {
    add(bMeta.primaryMat, 2);
    add(eMeta.materialBias ?? bMeta.secondaryMat, 1);
    add('astral_dust', 1);
  } else if (enemy.isBoss) {
    add(bMeta.primaryMat, 1);
    add(eMeta.materialBias ?? bMeta.secondaryMat, 1);
    if (enemy.tier >= 7) add('astral_dust', 1);
  } else if (enemy.isEventMob) {
    add(bMeta.primaryMat, 1);
    if (enemy.element === 'water' || enemy.biome === 'scandinavia' || enemy.biome === 'greenland') {
      add('peak_crystal_dust', 1);
    }
  } else {
    // Standard Monster: 1 lore-aligned regional/elemental material
    add(enemy.tier >= 8 && eMeta.materialBias ? eMeta.materialBias : bMeta.primaryMat, 1);
  }

  return mats;
}

// =============================================================================
// WEAPON & ITEM NAMING TABLES BY ARCHETYPE & SLOT
// =============================================================================

const WEAPON_SPEC_BY_ARCH: Record<
  CombatArchetypeKind,
  readonly { noun: string; handedness: WeaponHandedness; weaponType?: LootItemTemplate['weaponType'] }[]
> = {
  bruiser: [
    { noun: 'Greataxe', handedness: 'two_handed' },
    { noun: 'War-Cleaver', handedness: 'one_handed' },
    { noun: 'Broadspear', handedness: 'two_handed' },
    { noun: 'Khopesh', handedness: 'one_handed' },
    { noun: 'Maul', handedness: 'two_handed' },
  ],
  caster: [
    { noun: 'Spellwand', handedness: 'one_handed', weaponType: 'wand' },
    { noun: 'Runestaff', handedness: 'two_handed' },
    { noun: 'Scepter', handedness: 'one_handed', weaponType: 'wand' },
    { noun: 'Greatstaff', handedness: 'two_handed' },
    { noun: 'Conduit Wand', handedness: 'one_handed', weaponType: 'wand' },
  ],
  assassin: [
    { noun: 'Kris', handedness: 'one_handed' },
    { noun: 'Twin Fangs', handedness: 'one_handed' },
    { noun: 'Dirk', handedness: 'one_handed' },
    { noun: 'Stiletto', handedness: 'one_handed' },
    { noun: 'Kukri', handedness: 'one_handed' },
  ],
  archer: [
    { noun: 'Longbow', handedness: 'one_handed', weaponType: 'bow' },
    { noun: 'Warbow', handedness: 'one_handed', weaponType: 'bow' },
    { noun: 'Arbalest', handedness: 'two_handed', weaponType: 'crossbow' },
    { noun: 'Recurve Bow', handedness: 'one_handed', weaponType: 'bow' },
  ],
  blood: [
    { noun: 'Blood-Scythe', handedness: 'two_handed' },
    { noun: 'Ichor Athame', handedness: 'one_handed' },
    { noun: 'Reaper Scythe', handedness: 'two_handed' },
    { noun: 'Crimson Wand', handedness: 'one_handed', weaponType: 'wand' },
  ],
  mystic: [
    { noun: 'Halberd', handedness: 'two_handed' },
    { noun: 'Runeblade', handedness: 'one_handed' },
    { noun: 'Sovereign Scepter', handedness: 'one_handed', weaponType: 'wand' },
    { noun: 'Glaive', handedness: 'two_handed' },
  ],
};

const ARMOR_NOUN_BY_SLOT: Record<Exclude<EquipmentSlot, 'Weapon' | 'Amulet'>, Record<CombatArchetypeKind, readonly string[]>> = {
  'Off-Hand': {
    bruiser: ['Bulwark', 'Hoplon', 'Targe', 'Aegis'],
    caster: ['Grimoire', 'Focus Orb', 'Censer', 'Yantra Disc'],
    assassin: ['Parrying Katar', 'Shadow Lantern', 'Wraith Censer'],
    archer: ['Quiver', 'Barbed Quiver', 'Runed Quiver'],
    blood: ['Blood Chalice', 'Ichor Reliquary', 'Heart-Vessel'],
    mystic: ['Astral Mirror', 'Sovereign Focus', 'Astral Codex'],
  },
  Helmet: {
    bruiser: ['Greathelm', 'War-Casque', 'Horned Helm'],
    caster: ['Diadem', 'Circlet', 'Oracle Crown'],
    assassin: ['Stalker Cowl', 'Night Mask', 'Shadow Visor'],
    archer: ['Ranger Hood', 'Fletched Coif', 'Scout Visor'],
    blood: ['Crimson Coronet', 'Sanguine Cowl', 'Ichor Mitre'],
    mystic: ['Sovereign Crown', 'Star-Halo', 'Crest-Helm'],
  },
  Armor: {
    bruiser: ['Cuirass', 'Scale Mail', 'War-Plate', 'Lamellar'],
    caster: ['Vestments', 'Star-Mantle', 'Raiment', 'Silk Robe'],
    assassin: ['Shadow Cloak', 'Brigandine', 'Night Garb'],
    archer: ['Tracker Coat', 'Hide Jerkin', 'Ranger Cloak'],
    blood: ['Sanguine Shroud', 'Crimson Mantle', 'Ritual Coat'],
    mystic: ['Sovereign Mantle', 'Regalia Plate', 'Astral Shroud'],
  },
  Legs: {
    bruiser: ['Greaves', 'War-Cuisses', 'Plate Tassets'],
    caster: ['Ritual Leggings', 'Astral Wraps', 'Loom Chausses'],
    assassin: ['Prowler Breeches', 'Shadow Chausses', 'Striders'],
    archer: ['Tracker Greaves', 'Pathfinder Breeches', 'Legwraps'],
    blood: ['Crimson Chausses', 'Sanguine Greaves', 'Blood Wraps'],
    mystic: ['Sovereign Greaves', 'Myth-Weave Cuisses', 'Scale Tassets'],
  },
  Feet: {
    bruiser: ['Sabatons', 'War-Treads', 'Iron Caligae'],
    caster: ['Astral Sandals', 'Ritual Buskins', 'Ley-Slippers'],
    assassin: ['Silent Tabis', 'Night Striders', 'Shadow Boots'],
    archer: ['Stalker Moccasins', 'Wind-Runners', 'Trail Boots'],
    blood: ['Crimson Buskins', 'Sanguine Treads', 'Blood Boots'],
    mystic: ['Sky-Striders', 'Sovereign Treads', 'Star-Boots'],
  },
};

const TROPHY_NOUNS: Record<ElementType, readonly string[]> = {
  fire: ['Ember Seal', 'Cinder Talisman', 'Hearth Medallion', 'Pyre Charm'],
  water: ['Tide-Pearl Seal', 'Frostbound Torc', 'Brine Amulet', 'Glacier Charm'],
  storm: ['Thunder-Eye Torc', 'Tempest Seal', 'Lightning Pendant', 'Storm Charm'],
  earth: ['Monolith Seal', 'Stone-Heart Torc', 'Root Talisman', 'Cairn Medallion'],
  wind: ['Pinion Charm', 'Zephyr Seal', 'Sky-Plume Torc', 'Gale Talisman'],
  blood: ['Bloodstone Seal', 'Crimson Phial', 'Ichor Medallion', 'Heart-Charm'],
  physical: ['Fang Torc', 'Horn Medallion', 'War-Trophy Seal', 'Claw Talisman'],
  curse: ['Hex-Bound Seal', 'Stygian Obol', 'Wraith Phylactery', 'Omen Pendant'],
  astral: ['Star-Glass Astrolabe', 'Eclipse Seal', 'Solstice Medallion', 'Celestial Torc'],
};

function pickIconForSlot(
  slot: EquipmentSlot,
  arch: CombatArchetypeKind,
  band: 'low' | 'mid' | 'high' | 'mythic',
  seed: number,
  weaponType?: LootItemTemplate['weaponType'],
  nounHint?: string
): SpriteKey {
  const lower = (nounHint ?? '').toLowerCase();
  if (slot === 'Weapon') {
    if (weaponType === 'wand') {
      const wandKeys: readonly SpriteKey[] =
        band === 'mythic'
          ? ['item_mythic_omnimancer_wand', 'item_orn_solar_wand', 'item_leg_amethyst_wand']
          : band === 'high'
            ? ['item_orn_solar_wand', 'item_leg_amethyst_wand']
            : band === 'mid'
              ? ['item_adv_astral_wand', 'item_std_lapis_wand']
              : ['item_basic_cedar_wand', 'item_std_lapis_wand'];
      return pickDet(wandKeys, seed);
    }
    if (weaponType === 'crossbow') {
      const xbKeys: readonly SpriteKey[] =
        band === 'mythic' || band === 'high'
          ? ['item_orn_astral_crossbow', 'item_leg_repeating_crossbow']
          : band === 'mid'
            ? ['item_adv_siege_arbalest', 'item_std_iron_crossbow']
            : ['item_basic_light_crossbow', 'item_std_iron_crossbow'];
      return pickDet(xbKeys, seed);
    }
    if (weaponType === 'bow') {
      const bowKeys: readonly SpriteKey[] =
        band === 'mythic' || band === 'high'
          ? ['item_orn_astral_runebow', 'item_leg_shadow_warbow']
          : band === 'mid'
            ? ['item_adv_composite_bow', 'item_std_recurve_bow']
            : ['item_basic_hunter_bow', 'item_std_recurve_bow'];
      return pickDet(bowKeys, seed);
    }
    if (lower.includes('scythe')) {
      return band === 'low'
        ? pickDet(['item_basic_iron_scythe', 'item_std_crimson_scythe'], seed)
        : band === 'mid'
          ? 'item_adv_sanguine_scythe'
          : pickDet(['item_leg_stygian_scythe', 'item_orn_harbinger_scythe'], seed);
    }
    if (/\b(runestaff|greatstaff|staff|crook)\b/.test(lower)) {
      return band === 'low'
        ? 'item_greece_keraunos_staff'
        : band === 'mid'
          ? pickDet(['item_adv_agni_censer_staff', 'item_greece_keraunos_staff'], seed)
          : pickDet(['item_leg_babylon_grimoire_staff', 'item_orn_brahmanda_scepter'], seed);
    }
    if (/\b(broadspear|halberd|glaive|spear)\b/.test(lower)) {
      return band === 'low' || band === 'mid'
        ? 'item_adv_vajra_spear'
        : pickDet(['item_raid_leek_lance', 'item_weapon_firepike'], seed);
    }
    if (lower.includes('greataxe') || lower.includes('cleaver') || lower.includes('axe')) {
      return band === 'low'
        ? 'item_std_bronze_cleaver'
        : band === 'mid'
          ? 'item_leg_marduk_cleaver'
          : pickDet(['item_orn_crimson_labrys', 'item_leg_marduk_cleaver'], seed);
    }
    if (lower.includes('maul')) return 'item_raid_royal_oak_club';
    if (/\b(khopesh|runeblade|blade|sword)\b/.test(lower)) {
      return band === 'low' ? 'item_basic_copper_khopesh' : 'item_greece_kopis';
    }
    if (/\b(twin fangs|fangs)\b/.test(lower)) {
      return band === 'high' || band === 'mythic' ? 'item_apep_fangs_unlit_duat' : 'item_leg_xibalba_twin_fangs';
    }
    if (/\b(kris|athame|dirk|stiletto|kukri)\b/.test(lower)) {
      return band === 'low'
        ? 'item_basic_flint_dirk'
        : band === 'mid'
          ? 'item_adv_serpent_kukri'
          : pickDet(['item_talos_ichor_kris', 'item_orn_tezcat_mirror_blade'], seed);
    }
    return pickDet(WEAPON_ICONS[arch][band], seed);
  }
  if (slot === 'Off-Hand') {
    if (lower.includes('quiver')) {
      return pickDet(OFFHAND_ICONS.archer[band], seed);
    }
    if (/\b(grimoire|codex|tome-shield|tome)\b/.test(lower)) {
      return band === 'low'
        ? 'item_basic_clay_tablet_focus'
        : band === 'mid'
          ? 'item_std_monsoon_tome'
          : 'item_leg_feathered_encyclopaedia';
    }
    if (/\b(focus orb|yantra disc|astral mirror|sovereign focus|orb)\b/.test(lower)) {
      return band === 'low' || band === 'mid'
        ? 'item_adv_astrologer_orb'
        : pickDet(['item_leg_veda_yantra_wheel', 'item_raid_pendragon_focus', 'item_apep_mirror_ra_barge'], seed);
    }
    if (/\b(katar)\b/.test(lower)) {
      return band === 'low' ? 'item_std_parrying_katar' : 'item_leg_smoke_gauntlet';
    }
    if (/\b(bulwark|hoplon|targe|aegis|shield)\b/.test(lower)) {
      return band === 'low'
        ? pickDet(['item_basic_reed_buckler', 'item_std_hoplon_rim'], seed)
        : band === 'mid'
          ? pickDet(['item_adv_bullhorn_shield', 'item_rome_eagle_scutum', 'item_adv_obsidian_buckler'], seed)
          : pickDet(['item_leg_phalanx_mirror', 'item_orn_caldera_tower', 'item_raid_iron_grate_bulwark'], seed);
    }
    if (/\b(chalice|censer|reliquary|vessel|lantern)\b/.test(lower)) {
      return band === 'low' || band === 'mid' ? 'item_adv_soma_chalice' : 'item_orn_oracle_pythia_censer';
    }
    return pickDet(OFFHAND_ICONS[arch][band], seed);
  }
  if (slot === 'Armor') return pickDet(ARMOR_ICONS[arch][band], seed);
  if (slot === 'Helmet') return pickDet(HELMET_ICONS[band], seed);
  if (slot === 'Legs') return pickDet(LEGS_ICONS[band], seed);
  if (slot === 'Feet') return pickDet(FEET_ICONS[band], seed);
  if (lower.includes('astrolabe') || lower.includes('pendulum')) {
    return band === 'high' || band === 'mythic' ? 'item_talos_ankle_seal' : 'item_adv_stepwell_astrolabe';
  }
  if (lower.includes('scarab') || lower.includes('heart')) return 'item_orn_obsidian_heart_vessel';
  return pickDet(AMULET_TROPHY_ICONS[band], seed);
}

// =============================================================================
// MYTHIC & ULTRA-MYTHIC ABILITY BUILDERS (LORE-GROUNDED & ELEMENTALLY FAITHFUL)
// =============================================================================

function buildLoreMythicAbility(
  enemy: UnifiedEnemyRecord,
  slot: EquipmentSlot,
  isUltra: boolean,
  seed: number
): {
  ability: NonNullable<LootItemTemplate['mythicAbility']>;
  mod: MythicCombatMod;
} {
  const el = enemy.element;
  const eMeta = ELEMENT_LORE_META[el] ?? ELEMENT_LORE_META.physical;
  const status = enemy.statusOnHit ?? eMeta.defaultStatus;
  const motif = extractEnemyShortMotif(enemy.name);
  const elBonusPct = isUltra ? 34 : 22 + (seed % 6);
  const statusChance = isUltra ? 0.65 : 0.42;

  if (isUltra) {
    const title = `${motif} Cataclysm`;
    if (slot === 'Weapon') {
      return {
        ability: {
          type: 'skill_altering',
          title,
          description: `${el.toUpperCase()} attacks deal +${elBonusPct}% damage, pierce 45% DEF/Ward, trigger a 36% Echo Strike (65% dmg), and inflict ${status} (${Math.round(statusChance * 100)}%).`,
        },
        mod: {
          elementBonus: el,
          bonusPct: elBonusPct,
          wardPiercePct: 45,
          echoStrikeChance: 0.36,
          echoStrikeMultPct: 65,
          bossDmgBonusPct: 22,
          statusOnHit: { id: status, chance: statusChance },
        },
      };
    }
    return {
      ability: {
        type: 'stat_surge',
        title,
        description: `Channels ${enemy.name}’s pinnacle dominion: +${elBonusPct}% ${el.toUpperCase()} potency, +0.35x Elemental Synergy, +16% Ward Regen/turn, and cheats death once per fight with 50% Ward.`,
      },
      mod: {
        elementBonus: el,
        bonusPct: elBonusPct,
        synergyBonus: 0.35,
        wardRegenPct: 16,
        cheatDeathWardPct: 50,
        incomingDmgReducePct: 16,
      },
    };
  }

  // Standard Boss / Raid Mythic
  const title =
    slot === 'Weapon'
      ? `${motif} Strike`
      : slot === 'Armor' || slot === 'Helmet'
        ? `${motif} Aegis`
        : `${motif} Resonance`;

  if (slot === 'Weapon') {
    if (el === 'blood' || el === 'curse') {
      return {
        ability: {
          type: 'skill_altering',
          title,
          description: `${el.toUpperCase()} skills gain +${elBonusPct}% potency, siphon 16% damage as HP, pierce 30% Ward, and inflict ${status} (${Math.round(statusChance * 100)}%).`,
        },
        mod: {
          elementBonus: el,
          bonusPct: elBonusPct,
          lifestealPct: 16,
          wardPiercePct: 30,
          statusOnHit: { id: status, chance: statusChance },
        },
      };
    }
    return {
      ability: {
        type: 'skill_altering',
        title,
        description: `${el.toUpperCase()} attacks deal +${elBonusPct}% damage with 26% Echo Strike (55% dmg) and ${Math.round(statusChance * 100)}% chance to inflict ${status}.`,
      },
      mod: {
        elementBonus: el,
        bonusPct: elBonusPct,
        echoStrikeChance: 0.26,
        echoStrikeMultPct: 55,
        statusOnHit: { id: status, chance: statusChance },
      },
    };
  }

  if (slot === 'Armor' || slot === 'Helmet') {
    return {
      ability: {
        type: 'stat_surge',
        title,
        description: `Reduces incoming damage by 15%, regenerates 12% Ward/turn, and empowers ${el.toUpperCase()} skills by +${elBonusPct}%.`,
      },
      mod: {
        elementBonus: el,
        bonusPct: elBonusPct,
        incomingDmgReducePct: 15,
        wardRegenPct: 12,
        thornsReflectPct: 22,
      },
    };
  }

  // Off-Hand / Amulet / Legs / Feet
  return {
    ability: {
      type: 'stat_surge',
      title,
      description: `Boosts ${el.toUpperCase()} potency by +${elBonusPct}%, Elemental Synergies by +0.25x, and grants a 22% chance for free skill casts.`,
    },
    mod: {
      elementBonus: el,
      bonusPct: elBonusPct,
      synergyBonus: 0.25,
      freeSkillChance: 0.22,
      critBonus: 10,
    },
  };
}

// =============================================================================
// COLLECT ALL REGISTERED ENEMIES ACROSS THE ENTIRE GAME
// =============================================================================

function collectAllRegisteredEnemies(): UnifiedEnemyRecord[] {
  const seasonalBossIds = new Set<string>();
  const seasonalRaidIds = new Set<string>();
  for (const ev of SEASONAL_EVENTS) {
    if (ev.bossEncounter?.enemyId) seasonalBossIds.add(ev.bossEncounter.enemyId);
    if (ev.raidEncounter?.enemyId) seasonalRaidIds.add(ev.raidEncounter.enemyId);
  }
  const worldEventEnemyIds = new Set<string>(WORLD_EVENTS.map((w) => w.enemyId));

  const records = new Map<string, UnifiedEnemyRecord>();

  const ingestEnemyTemplate = (e: EnemyTemplate) => {
    const isWorldEv = worldEventEnemyIds.has(e.id);
    const isSeasBoss = seasonalBossIds.has(e.id);
    const isSeasRaid = seasonalRaidIds.has(e.id);
    const isRimeEventMob = MIDWINTER_RIME_ENEMY_IDS.has(e.id) && e.id !== 'rime_bruiser';
    const isEventBoss = Boolean(e.isBoss && (isWorldEv || isSeasBoss));
    const isEvent = isWorldEv || isSeasBoss || isSeasRaid || isRimeEventMob;

    records.set(e.id, {
      id: e.id,
      name: e.name,
      lore: e.lore || `Storied foe native to ${BIOMES[e.biome]?.countryLabel ?? 'Pangaea Aeterna'}.`,
      biome: e.biome,
      tier: Math.max(1, Math.min(10, e.tier || 1)),
      element: e.signatureSkill?.element ?? 'physical',
      statusOnHit: e.signatureSkill?.appliesStatus,
      category: e.category ?? 'Myth',
      faction: e.faction,
      habitat: e.habitat,
      isBoss: Boolean(e.isBoss),
      isRaid: e.id === 'hades_underworld_boss',
      isImmortal: isImmortalEnemyId(e.id),
      isEvent,
      isEventMob: isRimeEventMob,
      isEventBoss,
      isEventRaidCandidate: isSeasRaid || isEventBoss,
    });
  };

  for (const e of Object.values(ENEMY_BESTIARY)) {
    ingestEnemyTemplate(e);
  }
  for (const e of Object.values(CUSTOM_ENDGAME_BESTIARY)) {
    if (!records.has(e.id)) {
      ingestEnemyTemplate(e);
    }
  }

  for (const r of RAID_BOSS_LIST as RaidBossDefinition[]) {
    const existing = records.get(r.id);
    records.set(r.id, {
      id: r.id,
      name: r.name,
      title: r.subtitle,
      lore: r.lore || existing?.lore || `Pantheon Raid Sovereign of ${r.pantheon}.`,
      biome: r.biome,
      tier: Math.max(5, Math.min(10, r.baseTier || 5)),
      element: r.element ?? existing?.element ?? 'physical',
      category: r.pantheon ?? 'Pantheon Raid',
      faction: r.pantheon,
      isBoss: true,
      isRaid: true,
      isImmortal: isImmortalEnemyId(r.id),
      isEvent: existing?.isEvent ?? false,
      isEventMob: false,
      isEventBoss: false,
      isEventRaidCandidate: false,
    });
  }

  for (const im of IMMORTAL_LIST) {
    const existing = records.get(im.id);
    records.set(im.id, {
      id: im.id,
      name: im.name,
      title: im.title,
      lore: im.lore || existing?.lore || `Immortal Sovereign of ${im.realmName}.`,
      biome: im.biome,
      tier: Math.max(10, im.tier || 10),
      element: im.element ?? 'astral',
      category: 'Outer Realm Immortal',
      faction: im.realmName,
      isBoss: true,
      isRaid: true,
      isImmortal: true,
      isEvent: false,
      isEventMob: false,
      isEventBoss: false,
      isEventRaidCandidate: false,
    });
  }

  return Array.from(records.values());
}

// =============================================================================
// BUILD COMPLETE LORE-THEMED TEMPLATES & PER-ENEMY LOOT REGISTRY
// =============================================================================

export interface BuiltEnemyLoreLootRegistry {
  templates: LootItemTemplate[];
  entriesByEnemyId: Record<string, LoreEnemyLootEntry>;
}

function buildEnemyLoreLootRegistry(): BuiltEnemyLoreLootRegistry {
  const enemies = collectAllRegisteredEnemies();
  const templates: LootItemTemplate[] = [];
  const entriesByEnemyId: Record<string, LoreEnemyLootEntry> = {};

  // Index existing bespoke Mythics & Ultra-Mythics so we NEVER duplicate or overwrite them
  const existingMythicIdsByEnemy = new Map<string, string[]>();
  const existingUltraIdsByEnemy = new Map<string, string[]>();

  for (const tpl of [...ENCOUNTER_MYTHIC_TEMPLATES, ...IMMORTAL_LOOT_TEMPLATES]) {
    if (tpl.rarity !== 'Mythic') continue;
    const ownerIds = new Set<string>([
      ...(tpl.sourceEnemyIds ?? []),
      ...(tpl.raidBossId ? [tpl.raidBossId] : []),
      ...(tpl.bossDropOnly?.bossId ? [tpl.bossDropOnly.bossId] : []),
    ]);
    for (const ownerId of ownerIds) {
      const targetMap = tpl.isUltraMythic ? existingUltraIdsByEnemy : existingMythicIdsByEnemy;
      const list = targetMap.get(ownerId) ?? [];
      if (!list.includes(tpl.templateId)) list.push(tpl.templateId);
      targetMap.set(ownerId, list);
    }
  }

  const pushUniqueTemplate = (tpl: LootItemTemplate) => {
    templates.push(tpl);
  };

  for (const enemy of enemies) {
    const seed = hashString(enemy.id);
    const bMeta = BIOME_LORE_META[enemy.biome] ?? BIOME_LORE_META.europe;
    const eMeta = ELEMENT_LORE_META[enemy.element] ?? ELEMENT_LORE_META.physical;
    const arch = inferCombatArchetype(enemy);
    const motif = extractEnemyShortMotif(enemy.name);
    const poss = makePossessive(enemy.name);
    const loreExcerpt = summarizeLoreSnippet(enemy.lore);
    const matAdj = pickDet(bMeta.materialAdjs, seed, 1);
    const elAdj = pickDet(eMeta.adjs, seed, 2);

    const tierHint: LoreEnemyLootEntry['tierHint'] =
      enemy.isRaid || enemy.isImmortal
        ? 'realm_boss_or_raid'
        : enemy.isEventBoss
          ? 'event_boss'
          : enemy.isBoss
            ? 'boss'
            : enemy.isEventMob
              ? 'event_mob'
              : 'monster';

    const isBespokeNormal = BESPOKE_NORMAL_PRESERVED_IDS.has(enemy.id) || enemy.isImmortal;
    const isBespokeTrophy = BESPOKE_TROPHY_PRESERVED_IDS.has(enemy.id);

    const normalPoolIds: string[] = [];
    const trophyPoolIds: string[] = [];
    const mythicPoolIds: string[] = [...(existingMythicIdsByEnemy.get(enemy.id) ?? [])];
    const ultraMythicPoolIds: string[] = [...(existingUltraIdsByEnemy.get(enemy.id) ?? [])];

    const normalRarity = tierToNormalRarity(enemy.tier, enemy.isBoss || enemy.isRaid);
    const normalBand = tierToIconBand(enemy.tier, false);

    // -------------------------------------------------------------------------
    // 1. Lore-Themed Normal Gear (Weapon + Complementary Armor/Off-Hand)
    //    Skipped for bespoke curated pools & Immortals (whose bespoke pools stay untouched)
    // -------------------------------------------------------------------------
    if (!isBespokeNormal) {
      const wepSpec = pickDet(WEAPON_SPEC_BY_ARCH[arch], seed, 3);
      const wepId = enemy.isRaid ? `lore_raid_wep_${enemy.id}` : `lore_wep_${enemy.id}`;
      const wepPrefix = enemy.isBoss || enemy.isRaid ? `${poss} ${elAdj}` : `${motif} ${matAdj}`;
      const wepTemplate: LootItemTemplate = {
        templateId: wepId,
        name: `${wepPrefix} ${wepSpec.noun}`,
        slot: 'Weapon',
        weaponHandedness: wepSpec.handedness,
        ...(wepSpec.weaponType ? { weaponType: wepSpec.weaponType } : {}),
        rarity: normalRarity,
        minTier: enemy.tier,
        allowedClasses: getClassesForArchetype(arch, enemy.isBoss || enemy.isRaid),
        realmAffinity: bMeta.realmAffinity,
        icon: pickIconForSlot('Weapon', arch, normalBand, seed + 5, wepSpec.weaponType, wepSpec.noun),
        lore: `Claimed from ${enemy.name} in ${bMeta.regionLabel}; ${bMeta.craftPhrase} and ${eMeta.powerPhrase}. ${loreExcerpt}`,
        baseStats: computeScaledStats('Weapon', arch, enemy.tier, normalRarity, false, wepSpec.handedness),
        sourceEnemyIds: [enemy.id],
        biome: enemy.biome,
        ...(enemy.isRaid ? { isRaidGear: true, raidBossId: enemy.id } : {}),
        ...(enemy.isEvent ? { isWorldEventGear: true } : {}),
      };
      pushUniqueTemplate(wepTemplate);
      normalPoolIds.push(wepId);

      // Secondary complementary gear slot (Armor / Off-Hand / Helmet / Legs / Feet)
      const secSlots: readonly Exclude<EquipmentSlot, 'Weapon' | 'Amulet'>[] =
        arch === 'archer'
          ? ['Off-Hand', 'Armor', 'Feet', 'Helmet']
          : ['Armor', 'Off-Hand', 'Helmet', 'Legs', 'Feet'];
      const secSlot = pickDet(secSlots, seed, 7);
      const secNoun = pickDet(ARMOR_NOUN_BY_SLOT[secSlot][arch], seed, 11);
      const secId = enemy.isRaid ? `lore_raid_arm_${enemy.id}` : `lore_arm_${enemy.id}`;
      const isQuiver = secSlot === 'Off-Hand' && secNoun.toLowerCase().includes('quiver');
      const secPrefix = enemy.isBoss || enemy.isRaid ? `${poss} ${matAdj}` : `${elAdj} ${motif}`;
      const secTemplate: LootItemTemplate = {
        templateId: secId,
        name: `${secPrefix} ${secNoun}`,
        slot: secSlot,
        ...(isQuiver ? { weaponType: 'quiver' as const } : {}),
        rarity: normalRarity,
        minTier: enemy.tier,
        allowedClasses: getClassesForArchetype(arch, enemy.isBoss || enemy.isRaid),
        realmAffinity: bMeta.realmAffinity,
        icon: pickIconForSlot(secSlot, arch, normalBand, seed + 13, undefined, secNoun),
        lore: `Salvaged ${secSlot.toLowerCase()} bearing the mark of ${enemy.name} (${bMeta.regionLabel}); ${bMeta.craftPhrase}. ${loreExcerpt}`,
        baseStats: computeScaledStats(secSlot, arch, enemy.tier, normalRarity, false),
        sourceEnemyIds: [enemy.id],
        biome: enemy.biome,
        ...(enemy.isRaid ? { isRaidGear: true, raidBossId: enemy.id } : {}),
        ...(enemy.isEvent ? { isWorldEventGear: true } : {}),
      };
      pushUniqueTemplate(secTemplate);
      normalPoolIds.push(secId);
    }

    // -------------------------------------------------------------------------
    // 2. Lore-Themed Trophy / Relic Charm (EVERY enemy except bespoke Yule Goliath)
    //    - For Monsters & Event Mobs: added to normalPoolIds (gives every foe a lore keepsake!)
    //    - For Bosses, Event Bosses, Raids & Immortals: dedicated trophyPoolIds!
    // -------------------------------------------------------------------------
    if (!isBespokeTrophy) {
      const trophyNoun = pickDet(TROPHY_NOUNS[enemy.element] ?? TROPHY_NOUNS.physical, seed, 17);
      const trophyId = `lore_trophy_${enemy.id}`;
      const trophyRarity: Exclude<LootRarity, 'Mythic'> =
        enemy.isBoss || enemy.isRaid ? (enemy.tier >= 7 ? 'Ornate' : 'Legendary') : normalRarity;
      const trophyName =
        enemy.isBoss || enemy.isRaid || enemy.isImmortal
          ? `${poss} ${trophyNoun}`
          : `${motif} ${trophyNoun}`;
      const trophyTemplate: LootItemTemplate = {
        templateId: trophyId,
        name: trophyName,
        slot: 'Amulet',
        rarity: trophyRarity,
        minTier: enemy.tier,
        allowedClasses: ALL_CLASSES,
        realmAffinity: bMeta.realmAffinity,
        icon: pickIconForSlot('Amulet', arch, tierToIconBand(enemy.tier, false), seed + 19, undefined, trophyNoun),
        lore: `${enemy.isBoss || enemy.isRaid ? 'Boss Trophy Relic' : 'Folklore Keepsake'} recovered from ${enemy.name} in ${bMeta.regionLabel}; ${eMeta.powerPhrase}. ${loreExcerpt}`,
        baseStats: computeScaledStats('Amulet', arch, enemy.tier, trophyRarity, false),
        sourceEnemyIds: [enemy.id],
        biome: enemy.biome,
        ...(enemy.isRaid ? { isRaidGear: true, raidBossId: enemy.id } : {}),
        ...(enemy.isEvent ? { isWorldEventGear: true } : {}),
      };
      pushUniqueTemplate(trophyTemplate);

      if (enemy.isBoss || enemy.isRaid || enemy.isImmortal) {
        trophyPoolIds.push(trophyId);
      } else if (!isBespokeNormal) {
        normalPoolIds.push(trophyId);
      }
    }

    // -------------------------------------------------------------------------
    // 3. Strictly Encounter-Bound Lore Mythics (Bosses, Event Bosses, Raids/Realm Bosses)
    //    NEVER generated for Monsters or Event Mobs!
    // -------------------------------------------------------------------------
    const canHaveMythic = enemy.isBoss || enemy.isRaid || enemy.isImmortal || enemy.isEventBoss;
    if (canHaveMythic && mythicPoolIds.length === 0) {
      const MYTHIC_TITLES = [
        'Primordial',
        'Sovereign',
        'Ascendant',
        'Hallowed',
        'Eternal',
        'Mythbound',
        'Elder',
        'Fabled',
      ] as const;
      const mythicEpithet = pickDet(MYTHIC_TITLES, seed, 2);
      const archWeps = WEAPON_SPEC_BY_ARCH[arch];
      const normalWepIdx = (seed + 3) % archWeps.length;
      const mythicWepSpec = archWeps[(normalWepIdx + 1) % archWeps.length];
      const mythicWepId = `lore_mythic_${enemy.id}_wep`;
      const mythicWepAbility = buildLoreMythicAbility(enemy, 'Weapon', false, seed + 29);
      const mythicWep: LootItemTemplate = {
        templateId: mythicWepId,
        name: `${poss} ${mythicEpithet} ${mythicWepSpec.noun}`,
        slot: 'Weapon',
        weaponHandedness: mythicWepSpec.handedness,
        ...(mythicWepSpec.weaponType ? { weaponType: mythicWepSpec.weaponType } : {}),
        rarity: 'Mythic',
        isUltraMythic: false,
        minTier: Math.max(enemy.tier, enemy.isRaid ? 5 : 1),
        allowedClasses: ALL_CLASSES,
        realmAffinity: bMeta.realmAffinity,
        icon: pickIconForSlot('Weapon', arch, 'mythic', seed + 31, mythicWepSpec.weaponType, mythicWepSpec.noun),
        lore: `Mythic relic bound exclusively to ${enemy.name} of ${bMeta.regionLabel}; ${bMeta.craftPhrase} and ${eMeta.powerPhrase}. ${loreExcerpt}`,
        baseStats: computeScaledStats('Weapon', arch, Math.max(enemy.tier, 5), 'Mythic', false, mythicWepSpec.handedness),
        sourceEnemyIds: [enemy.id],
        biome: enemy.biome,
        ...(enemy.isRaid ? { isRaidMythic: true, raidBossId: enemy.id } : {}),
        bossDropOnly: {
          bossId: enemy.id,
          bossName: enemy.name,
          dropRatePct: 0.1,
        },
        mythicAbility: mythicWepAbility.ability,
        mythicMod: mythicWepAbility.mod,
      };
      pushUniqueTemplate(mythicWep);
      mythicPoolIds.push(mythicWepId);

      // Mythic B: Signature Regalia (Armor, Helmet, Off-Hand, or Amulet)
      const relSlots: readonly EquipmentSlot[] = ['Armor', 'Helmet', 'Off-Hand', 'Amulet'];
      const relSlot = pickDet(relSlots, seed, 37);
      const relNoun =
        relSlot === 'Amulet'
          ? pickDet(TROPHY_NOUNS[enemy.element] ?? TROPHY_NOUNS.physical, seed, 42)
          : pickDet(ARMOR_NOUN_BY_SLOT[relSlot as Exclude<EquipmentSlot, 'Weapon' | 'Amulet'>][arch], seed, 42);
      const mythicRelId = `lore_mythic_${enemy.id}_rel`;
      const mythicRelAbility = buildLoreMythicAbility(enemy, relSlot, false, seed + 43);
      const isRelQuiver = relSlot === 'Off-Hand' && relNoun.toLowerCase().includes('quiver');
      const mythicRelAdj = pickDet(MYTHIC_TITLES, seed, 5);
      const mythicRel: LootItemTemplate = {
        templateId: mythicRelId,
        name: `${poss} ${mythicRelAdj} ${elAdj} ${relNoun}`,
        slot: relSlot,
        ...(isRelQuiver ? { weaponType: 'quiver' as const } : {}),
        rarity: 'Mythic',
        isUltraMythic: false,
        minTier: Math.max(enemy.tier, enemy.isRaid ? 5 : 1),
        allowedClasses: ALL_CLASSES,
        realmAffinity: bMeta.realmAffinity,
        icon: pickIconForSlot(relSlot, arch, 'mythic', seed + 47, undefined, relNoun),
        lore: `Mythic heirloom wrested from ${enemy.name} in ${bMeta.regionLabel}; ${bMeta.craftPhrase}. ${loreExcerpt}`,
        baseStats: computeScaledStats(relSlot, arch, Math.max(enemy.tier, 5), 'Mythic', false),
        sourceEnemyIds: [enemy.id],
        biome: enemy.biome,
        ...(enemy.isRaid ? { isRaidMythic: true, raidBossId: enemy.id } : {}),
        bossDropOnly: {
          bossId: enemy.id,
          bossName: enemy.name,
          dropRatePct: 0.1,
        },
        mythicAbility: mythicRelAbility.ability,
        mythicMod: mythicRelAbility.mod,
      };
      pushUniqueTemplate(mythicRel);
      mythicPoolIds.push(mythicRelId);
    }

    // -------------------------------------------------------------------------
    // 4. Strictly Encounter-Bound Lore Ultra-Mythics (Raids, Realm Bosses & Event Raids ONLY)
    //    NEVER generated for Monsters, Event Mobs, or standard non-raid Bosses!
    // -------------------------------------------------------------------------
    const canHaveUltraMythic = enemy.isRaid || enemy.isImmortal || enemy.isEventRaidCandidate;
    if (canHaveUltraMythic && ultraMythicPoolIds.length === 0) {
      const ultraSlot: EquipmentSlot = seed % 2 === 0 ? 'Weapon' : pickDet(['Helmet', 'Armor', 'Amulet'] as const, seed, 53);
      const wepSpec = pickDet(WEAPON_SPEC_BY_ARCH[arch], seed, 59);
      const ultraNoun =
        ultraSlot === 'Weapon'
          ? wepSpec.noun
          : ultraSlot === 'Amulet'
            ? pickDet(TROPHY_NOUNS[enemy.element] ?? TROPHY_NOUNS.physical, seed, 61)
            : pickDet(ARMOR_NOUN_BY_SLOT[ultraSlot as Exclude<EquipmentSlot, 'Weapon' | 'Amulet'>][arch], seed, 61);
      const ultraId = `lore_ultra_${enemy.id}`;
      const ultraAbility = buildLoreMythicAbility(enemy, ultraSlot, true, seed + 67);
      const ultraTitlePrefix = pickDet(eMeta.nounPrefix, seed, 71);
      const ultraTemplate: LootItemTemplate = {
        templateId: ultraId,
        name: `${poss} ${ultraTitlePrefix}-Sovereign ${ultraNoun}`,
        slot: ultraSlot,
        ...(ultraSlot === 'Weapon'
          ? {
              weaponHandedness: wepSpec.handedness,
              ...(wepSpec.weaponType ? { weaponType: wepSpec.weaponType } : {}),
            }
          : {}),
        rarity: 'Mythic',
        isUltraMythic: true,
        minTier: Math.max(8, enemy.tier),
        allowedClasses: ALL_CLASSES,
        realmAffinity: bMeta.realmAffinity,
        icon: pickIconForSlot(
          ultraSlot,
          arch,
          'mythic',
          seed + 73,
          ultraSlot === 'Weapon' ? wepSpec.weaponType : undefined,
          ultraNoun
        ),
        lore: `Ultra-Mythic apex relic forged from the defeat of ${enemy.name} (${enemy.title ?? bMeta.regionLabel}); ${bMeta.craftPhrase} and ${eMeta.powerPhrase}. ${loreExcerpt}`,
        baseStats: computeScaledStats(
          ultraSlot,
          arch,
          Math.max(9, enemy.tier),
          'Mythic',
          true,
          ultraSlot === 'Weapon' ? wepSpec.handedness : undefined
        ),
        sourceEnemyIds: [enemy.id],
        biome: enemy.biome,
        isRaidMythic: true,
        raidBossId: enemy.id,
        bossDropOnly: {
          bossId: enemy.id,
          bossName: enemy.name,
          dropRatePct: 0.025,
        },
        mythicAbility: ultraAbility.ability,
        mythicMod: ultraAbility.mod,
      };
      pushUniqueTemplate(ultraTemplate);
      ultraMythicPoolIds.push(ultraId);
    }

    const bonusMaterials = selectMaterialsForEnemy(enemy);
    const bonusTokens =
      enemy.isEventMob
        ? { seasonalCurrency: 4 }
        : enemy.isEventBoss
          ? { worldEventMarks: 12, seasonalCurrency: 15 }
          : enemy.isRaid || enemy.isImmortal
            ? { worldEventMarks: 14, stygianShards: enemy.tier >= 9 ? 4 : 2 }
            : undefined;

    entriesByEnemyId[enemy.id] = {
      enemyId: enemy.id,
      tierHint,
      normalPoolIds,
      trophyPoolIds,
      mythicPoolIds,
      ultraMythicPoolIds,
      bonusMaterials,
      ...(bonusTokens ? { bonusTokens } : {}),
      augmentMobCatalog: !isBespokeNormal && !enemy.isRaid,
    };
  }

  return {
    templates,
    entriesByEnemyId,
  };
}

const BUILT_ENEMY_LORE_LOOT_REGISTRY = buildEnemyLoreLootRegistry();

/** All deterministically generated lore-themed equipment, trophy, Mythic, and Ultra-Mythic templates */
export const ENEMY_LORE_LOOT_TEMPLATES: LootItemTemplate[] = BUILT_ENEMY_LORE_LOOT_REGISTRY.templates;

/** Complete per-enemy lore-themed loot table map covering 100% of registered enemies */
export const ENEMY_LORE_LOOT_TABLE_MAP: Record<string, LoreEnemyLootEntry> =
  BUILT_ENEMY_LORE_LOOT_REGISTRY.entriesByEnemyId;
