import { ArchetypeId, ElementType } from './classData';
import { ENEMY_BESTIARY, EnemyTemplate } from './combatData';
import { BIOMES, BiomeId } from './worldData';
import {
  EquipmentSlot,
  LootItemTemplate,
  LootRarity,
  LootStatTemplate,
  MythicCombatMod,
  WeaponHandedness,
} from '../types/game';
import { SpriteKey } from '../utils/pixelSprites';

const CLASSES: ArchetypeId[] = [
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
const SLOTS: EquipmentSlot[] = [
  'Weapon',
  'Off-Hand',
  'Helmet',
  'Armor',
  'Legs',
  'Feet',
  'Amulet',
];

export const TARGET_TOTAL_LOOT_ITEMS = 3600;

// Every key here is strictly a valid item_* SpriteKey defined in pixelSprites.ts
const ICON_BY_SLOT_CLASS_RARITY: Record<
  EquipmentSlot,
  Record<ArchetypeId, Record<Exclude<LootRarity, 'Mythic'>, SpriteKey>>
> = {
  Weapon: {
    warrior: {
      Basic: 'item_basic_copper_khopesh',
      Standard: 'item_std_bronze_cleaver',
      Advanced: 'item_adv_vajra_spear',
      Legendary: 'item_leg_marduk_cleaver',
      Ornate: 'item_orn_crimson_labrys',
    },
    mage: {
      Basic: 'item_basic_cedar_wand',
      Standard: 'item_std_lapis_rod',
      Advanced: 'item_adv_agni_censer_staff',
      Legendary: 'item_leg_babylon_grimoire_staff',
      Ornate: 'item_orn_brahmanda_scepter',
    },
    rogue: {
      Basic: 'item_basic_hunter_bow',
      Standard: 'item_std_recurve_bow',
      Advanced: 'item_adv_composite_bow',
      Legendary: 'item_leg_shadow_warbow',
      Ornate: 'item_orn_astral_runebow',
    },
    warden: {
      Basic: 'item_basic_cedar_wand',
      Standard: 'item_std_obsidian_macana',
      Advanced: 'item_adv_vajra_spear',
      Legendary: 'item_leg_babylon_grimoire_staff',
      Ornate: 'item_orn_crimson_labrys',
    },
    shadowmancer: {
      Basic: 'item_basic_flint_dirk',
      Standard: 'item_std_lapis_rod',
      Advanced: 'item_adv_serpent_kukri',
      Legendary: 'item_leg_xibalba_twin_fangs',
      Ornate: 'item_orn_tezcat_mirror_blade',
    },
    monk: {
      Basic: 'item_basic_cedar_wand',
      Standard: 'item_std_lapis_rod',
      Advanced: 'item_adv_vajra_spear',
      Legendary: 'item_leg_babylon_grimoire_staff',
      Ornate: 'item_orn_brahmanda_scepter',
    },
    sword_dancer: {
      Basic: 'item_basic_copper_khopesh',
      Standard: 'item_std_bronze_cleaver',
      Advanced: 'item_adv_serpent_kukri',
      Legendary: 'item_leg_marduk_cleaver',
      Ornate: 'item_orn_tezcat_mirror_blade',
    },
    blood_mage: {
      Basic: 'item_basic_cedar_wand',
      Standard: 'item_std_lapis_rod',
      Advanced: 'item_adv_agni_censer_staff',
      Legendary: 'item_leg_xibalba_twin_fangs',
      Ornate: 'item_orn_crimson_labrys',
    },
    exorcist: {
      Basic: 'item_basic_cedar_wand',
      Standard: 'item_std_lapis_rod',
      Advanced: 'item_adv_agni_censer_staff',
      Legendary: 'item_leg_xibalba_twin_fangs',
      Ornate: 'item_orn_crimson_labrys',
    },
    skald: {
      Basic: 'item_basic_copper_khopesh',
      Standard: 'item_std_bronze_cleaver',
      Advanced: 'item_adv_vajra_spear',
      Legendary: 'item_leg_marduk_cleaver',
      Ornate: 'item_orn_crimson_labrys',
    },
  },
  'Off-Hand': {
    warrior: {
      Basic: 'item_basic_reed_buckler',
      Standard: 'item_std_hoplon_rim',
      Advanced: 'item_adv_bullhorn_shield',
      Legendary: 'item_leg_phalanx_mirror',
      Ornate: 'item_orn_caldera_tower',
    },
    mage: {
      Basic: 'item_basic_clay_tablet_focus',
      Standard: 'item_std_monsoon_tome',
      Advanced: 'item_adv_astrologer_orb',
      Legendary: 'item_leg_veda_yantra_wheel',
      Ornate: 'item_orn_oracle_pythia_censer',
    },
    rogue: {
      Basic: 'item_basic_leather_quiver',
      Standard: 'item_std_barbed_quiver',
      Advanced: 'item_adv_venom_quiver',
      Legendary: 'item_leg_gilded_quiver',
      Ornate: 'item_orn_astral_quiver',
    },
    warden: {
      Basic: 'item_basic_reed_buckler',
      Standard: 'item_std_monsoon_tome',
      Advanced: 'item_adv_bullhorn_shield',
      Legendary: 'item_leg_veda_yantra_wheel',
      Ornate: 'item_orn_oracle_pythia_censer',
    },
    shadowmancer: {
      Basic: 'item_basic_clay_tablet_focus',
      Standard: 'item_std_parrying_katar',
      Advanced: 'item_adv_astrologer_orb',
      Legendary: 'item_leg_smoke_gauntlet',
      Ornate: 'item_orn_oracle_pythia_censer',
    },
    monk: {
      Basic: 'item_basic_clay_tablet_focus',
      Standard: 'item_std_parrying_katar',
      Advanced: 'item_adv_astrologer_orb',
      Legendary: 'item_leg_smoke_gauntlet',
      Ornate: 'item_orn_oracle_pythia_censer',
    },
    sword_dancer: {
      Basic: 'item_basic_reed_buckler',
      Standard: 'item_std_parrying_katar',
      Advanced: 'item_adv_astrologer_orb',
      Legendary: 'item_leg_phalanx_mirror',
      Ornate: 'item_orn_oracle_pythia_censer',
    },
    blood_mage: {
      Basic: 'item_basic_clay_tablet_focus',
      Standard: 'item_std_monsoon_tome',
      Advanced: 'item_adv_soma_chalice',
      Legendary: 'item_leg_veda_yantra_wheel',
      Ornate: 'item_orn_obsidian_heart_vessel',
    },
    exorcist: {
      Basic: 'item_basic_clay_tablet_focus',
      Standard: 'item_std_monsoon_tome',
      Advanced: 'item_adv_soma_chalice',
      Legendary: 'item_leg_veda_yantra_wheel',
      Ornate: 'item_orn_obsidian_heart_vessel',
    },
    skald: {
      Basic: 'item_basic_reed_buckler',
      Standard: 'item_std_hoplon_rim',
      Advanced: 'item_adv_bullhorn_shield',
      Legendary: 'item_leg_phalanx_mirror',
      Ornate: 'item_orn_caldera_tower',
    },
  },
  Helmet: {
    warrior: {
      Basic: 'item_basic_helmet',
      Standard: 'item_std_helmet',
      Advanced: 'item_adv_helmet',
      Legendary: 'item_leg_helmet',
      Ornate: 'item_orn_helmet',
    },
    mage: {
      Basic: 'item_basic_helmet',
      Standard: 'item_std_helmet',
      Advanced: 'item_adv_helmet',
      Legendary: 'item_leg_helmet',
      Ornate: 'item_orn_helmet',
    },
    rogue: {
      Basic: 'item_basic_helmet',
      Standard: 'item_std_helmet',
      Advanced: 'item_adv_helmet',
      Legendary: 'item_leg_helmet',
      Ornate: 'item_orn_helmet',
    },
    warden: {
      Basic: 'item_basic_helmet',
      Standard: 'item_std_helmet',
      Advanced: 'item_adv_helmet',
      Legendary: 'item_leg_helmet',
      Ornate: 'item_orn_helmet',
    },
    shadowmancer: {
      Basic: 'item_basic_helmet',
      Standard: 'item_std_helmet',
      Advanced: 'item_adv_helmet',
      Legendary: 'item_leg_helmet',
      Ornate: 'item_orn_helmet',
    },
    monk: {
      Basic: 'item_basic_helmet',
      Standard: 'item_std_helmet',
      Advanced: 'item_adv_helmet',
      Legendary: 'item_leg_helmet',
      Ornate: 'item_orn_helmet',
    },
    sword_dancer: {
      Basic: 'item_basic_helmet',
      Standard: 'item_std_helmet',
      Advanced: 'item_adv_helmet',
      Legendary: 'item_leg_helmet',
      Ornate: 'item_orn_helmet',
    },
    blood_mage: {
      Basic: 'item_basic_helmet',
      Standard: 'item_std_helmet',
      Advanced: 'item_adv_helmet',
      Legendary: 'item_leg_helmet',
      Ornate: 'item_orn_helmet',
    },
    exorcist: {
      Basic: 'item_basic_helmet',
      Standard: 'item_std_helmet',
      Advanced: 'item_adv_helmet',
      Legendary: 'item_leg_helmet',
      Ornate: 'item_orn_helmet',
    },
    skald: {
      Basic: 'item_basic_helmet',
      Standard: 'item_std_helmet',
      Advanced: 'item_adv_helmet',
      Legendary: 'item_leg_helmet',
      Ornate: 'item_orn_helmet',
    },
  },
  Armor: {
    warrior: {
      Basic: 'item_basic_linen_cuirass',
      Standard: 'item_std_phalanx_breastplate',
      Advanced: 'item_adv_zhou_scale_mail',
      Legendary: 'item_leg_terracotta_lamellar',
      Ornate: 'item_orn_warlord_mantle',
    },
    mage: {
      Basic: 'item_basic_linen_cuirass',
      Standard: 'item_std_scribe_vestments',
      Advanced: 'item_adv_astral_silk_robe',
      Legendary: 'item_leg_duat_star_mantle',
      Ornate: 'item_orn_demiurge_raiment',
    },
    rogue: {
      Basic: 'item_basic_linen_cuirass',
      Standard: 'item_std_jaguar_brigandine',
      Advanced: 'item_adv_corsair_leather',
      Legendary: 'item_leg_night_jaguar_cloak',
      Ornate: 'item_orn_crimson_shinobi_garb',
    },
    warden: {
      Basic: 'item_basic_linen_cuirass',
      Standard: 'item_std_jaguar_brigandine',
      Advanced: 'item_adv_zhou_scale_mail',
      Legendary: 'item_leg_night_jaguar_cloak',
      Ornate: 'item_orn_demiurge_raiment',
    },
    shadowmancer: {
      Basic: 'item_basic_linen_cuirass',
      Standard: 'item_std_scribe_vestments',
      Advanced: 'item_adv_astral_silk_robe',
      Legendary: 'item_leg_night_jaguar_cloak',
      Ornate: 'item_orn_crimson_shinobi_garb',
    },
    monk: {
      Basic: 'item_basic_linen_cuirass',
      Standard: 'item_std_scribe_vestments',
      Advanced: 'item_adv_astral_silk_robe',
      Legendary: 'item_leg_night_jaguar_cloak',
      Ornate: 'item_orn_demiurge_raiment',
    },
    sword_dancer: {
      Basic: 'item_basic_linen_cuirass',
      Standard: 'item_std_scribe_vestments',
      Advanced: 'item_adv_astral_silk_robe',
      Legendary: 'item_leg_duat_star_mantle',
      Ornate: 'item_orn_demiurge_raiment',
    },
    blood_mage: {
      Basic: 'item_basic_linen_cuirass',
      Standard: 'item_std_scribe_vestments',
      Advanced: 'item_adv_astral_silk_robe',
      Legendary: 'item_leg_duat_star_mantle',
      Ornate: 'item_orn_crimson_shinobi_garb',
    },
    exorcist: {
      Basic: 'item_basic_linen_cuirass',
      Standard: 'item_std_scribe_vestments',
      Advanced: 'item_adv_astral_silk_robe',
      Legendary: 'item_leg_duat_star_mantle',
      Ornate: 'item_orn_crimson_shinobi_garb',
    },
    skald: {
      Basic: 'item_basic_linen_cuirass',
      Standard: 'item_std_phalanx_breastplate',
      Advanced: 'item_adv_zhou_scale_mail',
      Legendary: 'item_leg_terracotta_lamellar',
      Ornate: 'item_orn_warlord_mantle',
    },
  },
  Legs: {
    warrior: {
      Basic: 'item_basic_legs',
      Standard: 'item_std_legs',
      Advanced: 'item_adv_legs',
      Legendary: 'item_leg_legs',
      Ornate: 'item_orn_legs',
    },
    mage: {
      Basic: 'item_basic_legs',
      Standard: 'item_std_legs',
      Advanced: 'item_adv_legs',
      Legendary: 'item_leg_legs',
      Ornate: 'item_orn_legs',
    },
    rogue: {
      Basic: 'item_basic_legs',
      Standard: 'item_std_legs',
      Advanced: 'item_adv_legs',
      Legendary: 'item_leg_legs',
      Ornate: 'item_orn_legs',
    },
    warden: {
      Basic: 'item_basic_legs',
      Standard: 'item_std_legs',
      Advanced: 'item_adv_legs',
      Legendary: 'item_leg_legs',
      Ornate: 'item_orn_legs',
    },
    shadowmancer: {
      Basic: 'item_basic_legs',
      Standard: 'item_std_legs',
      Advanced: 'item_adv_legs',
      Legendary: 'item_leg_legs',
      Ornate: 'item_orn_legs',
    },
    monk: {
      Basic: 'item_basic_legs',
      Standard: 'item_std_legs',
      Advanced: 'item_adv_legs',
      Legendary: 'item_leg_legs',
      Ornate: 'item_orn_legs',
    },
    sword_dancer: {
      Basic: 'item_basic_legs',
      Standard: 'item_std_legs',
      Advanced: 'item_adv_legs',
      Legendary: 'item_leg_legs',
      Ornate: 'item_orn_legs',
    },
    blood_mage: {
      Basic: 'item_basic_legs',
      Standard: 'item_std_legs',
      Advanced: 'item_adv_legs',
      Legendary: 'item_leg_legs',
      Ornate: 'item_orn_legs',
    },
    exorcist: {
      Basic: 'item_basic_legs',
      Standard: 'item_std_legs',
      Advanced: 'item_adv_legs',
      Legendary: 'item_leg_legs',
      Ornate: 'item_orn_legs',
    },
    skald: {
      Basic: 'item_basic_legs',
      Standard: 'item_std_legs',
      Advanced: 'item_adv_legs',
      Legendary: 'item_leg_legs',
      Ornate: 'item_orn_legs',
    },
  },
  Feet: {
    warrior: {
      Basic: 'item_basic_feet',
      Standard: 'item_std_feet',
      Advanced: 'item_adv_feet',
      Legendary: 'item_leg_feet',
      Ornate: 'item_orn_feet',
    },
    mage: {
      Basic: 'item_basic_feet',
      Standard: 'item_std_feet',
      Advanced: 'item_adv_feet',
      Legendary: 'item_leg_feet',
      Ornate: 'item_orn_feet',
    },
    rogue: {
      Basic: 'item_basic_feet',
      Standard: 'item_std_feet',
      Advanced: 'item_adv_feet',
      Legendary: 'item_leg_feet',
      Ornate: 'item_orn_feet',
    },
    warden: {
      Basic: 'item_basic_feet',
      Standard: 'item_std_feet',
      Advanced: 'item_adv_feet',
      Legendary: 'item_leg_feet',
      Ornate: 'item_orn_feet',
    },
    shadowmancer: {
      Basic: 'item_basic_feet',
      Standard: 'item_std_feet',
      Advanced: 'item_adv_feet',
      Legendary: 'item_leg_feet',
      Ornate: 'item_orn_feet',
    },
    monk: {
      Basic: 'item_basic_feet',
      Standard: 'item_std_feet',
      Advanced: 'item_adv_feet',
      Legendary: 'item_leg_feet',
      Ornate: 'item_orn_feet',
    },
    sword_dancer: {
      Basic: 'item_basic_feet',
      Standard: 'item_std_feet',
      Advanced: 'item_adv_feet',
      Legendary: 'item_leg_feet',
      Ornate: 'item_orn_feet',
    },
    blood_mage: {
      Basic: 'item_basic_feet',
      Standard: 'item_std_feet',
      Advanced: 'item_adv_feet',
      Legendary: 'item_leg_feet',
      Ornate: 'item_orn_feet',
    },
    exorcist: {
      Basic: 'item_basic_feet',
      Standard: 'item_std_feet',
      Advanced: 'item_adv_feet',
      Legendary: 'item_leg_feet',
      Ornate: 'item_orn_feet',
    },
    skald: {
      Basic: 'item_basic_feet',
      Standard: 'item_std_feet',
      Advanced: 'item_adv_feet',
      Legendary: 'item_leg_feet',
      Ornate: 'item_orn_feet',
    },
  },
  Amulet: {
    warrior: {
      Basic: 'item_basic_clay_seal',
      Standard: 'item_std_carnelian_beads',
      Advanced: 'item_adv_stepwell_astrolabe',
      Legendary: 'item_leg_jade_seal_haojing',
      Ornate: 'item_orn_obsidian_heart_vessel',
    },
    mage: {
      Basic: 'item_basic_clay_seal',
      Standard: 'item_std_carnelian_beads',
      Advanced: 'item_adv_stepwell_astrolabe',
      Legendary: 'item_leg_jade_seal_haojing',
      Ornate: 'item_orn_obsidian_heart_vessel',
    },
    rogue: {
      Basic: 'item_basic_clay_seal',
      Standard: 'item_std_carnelian_beads',
      Advanced: 'item_adv_stepwell_astrolabe',
      Legendary: 'item_leg_jade_seal_haojing',
      Ornate: 'item_orn_obsidian_heart_vessel',
    },
    warden: {
      Basic: 'item_basic_clay_seal',
      Standard: 'item_std_carnelian_beads',
      Advanced: 'item_adv_stepwell_astrolabe',
      Legendary: 'item_leg_jade_seal_haojing',
      Ornate: 'item_orn_obsidian_heart_vessel',
    },
    shadowmancer: {
      Basic: 'item_basic_clay_seal',
      Standard: 'item_std_carnelian_beads',
      Advanced: 'item_adv_stepwell_astrolabe',
      Legendary: 'item_leg_jade_seal_haojing',
      Ornate: 'item_orn_obsidian_heart_vessel',
    },
    monk: {
      Basic: 'item_basic_clay_seal',
      Standard: 'item_std_carnelian_beads',
      Advanced: 'item_adv_stepwell_astrolabe',
      Legendary: 'item_leg_jade_seal_haojing',
      Ornate: 'item_orn_obsidian_heart_vessel',
    },
    sword_dancer: {
      Basic: 'item_basic_clay_seal',
      Standard: 'item_std_carnelian_beads',
      Advanced: 'item_adv_stepwell_astrolabe',
      Legendary: 'item_leg_jade_seal_haojing',
      Ornate: 'item_orn_obsidian_heart_vessel',
    },
    blood_mage: {
      Basic: 'item_basic_clay_seal',
      Standard: 'item_std_carnelian_beads',
      Advanced: 'item_adv_stepwell_astrolabe',
      Legendary: 'item_leg_jade_seal_haojing',
      Ornate: 'item_orn_obsidian_heart_vessel',
    },
    exorcist: {
      Basic: 'item_basic_clay_seal',
      Standard: 'item_std_carnelian_beads',
      Advanced: 'item_adv_stepwell_astrolabe',
      Legendary: 'item_leg_jade_seal_haojing',
      Ornate: 'item_orn_obsidian_heart_vessel',
    },
    skald: {
      Basic: 'item_basic_clay_seal',
      Standard: 'item_std_carnelian_beads',
      Advanced: 'item_adv_stepwell_astrolabe',
      Legendary: 'item_leg_jade_seal_haojing',
      Ornate: 'item_orn_obsidian_heart_vessel',
    },
  },
};

const BIOME_CRAFT_ORIGIN: Record<
  BiomeId,
  { craftAdj: string[]; placeNoun: string; smithingLore: string }
> = {
  uk: {
    craftAdj: ['Woad', 'Bog', 'Ogham', 'Cromlech', 'Cornish', 'Peat'],
    placeNoun: 'Albion',
    smithingLore: 'forged along misty Albion cairns and Cornish tin-mines',
  },
  iceland: {
    craftAdj: ['Basalt', 'Sulfur', 'Geyser', 'Rime-Forged', 'Tephra', 'Valkyr'],
    placeNoun: 'Icelandic',
    smithingLore: 'tempered in North Atlantic volcanic vents beneath the Pale Bastion gate',
  },
  greenland: {
    craftAdj: ['Narwhal', 'Glacier', 'Fjord', 'Aurora', 'Soapstone', 'Permafrost'],
    placeNoun: 'Kalaallit',
    smithingLore: 'shaped from meteoric iron, whalebone, and sea-ice jade',
  },
  scandinavia: {
    craftAdj: ['Runic', 'Ulfberht', 'Birka', 'Fjord', 'Valknut', 'Amber'],
    placeNoun: 'Norse',
    smithingLore: 'pattern-welded in Scandinavian fjord bloomeries under runic oaths',
  },
  europe: {
    craftAdj: ['Hallstatt', 'Etruscan', 'Mycenaean', 'Boar', 'Danubian', 'Votive'],
    placeNoun: 'Continental',
    smithingLore: 'cast in Hallstatt bronze-foundries and Etruscan hill-citadels',
  },
  southern_europe: {
    craftAdj: ['Appian', 'Praetorian', 'Cumaean', 'Campanian', 'Vesuvian', 'Senatorial'],
    placeNoun: 'Roman Italy',
    smithingLore: 'forged in Roman Mars-foundries and quenched in Vesuvian basalt springs',
  },
  eastern_europe: {
    craftAdj: ['Carpathian', 'Wallachian', 'Varangian', 'Novgorod', 'Crimson', 'Ural'],
    placeNoun: 'Carpathian & Rus',
    smithingLore: 'tempered in Carpathian blood-crypts and birch-charcoal Rus bloomeries',
  },
  north_america: {
    craftAdj: ['Cahokia', 'Obsidian', 'Canyon', 'Pachuca', 'Wampum', 'Mesquite'],
    placeNoun: 'Turtle Island',
    smithingLore: 'knapped from volcanic Pachuca glass and hammered Great Lakes copper',
  },
  south_america: {
    craftAdj: ['Tumbaga', 'Chavin', 'Condor', 'Nazca', 'Andean', 'Moche'],
    placeNoun: 'Andean',
    smithingLore: 'burnished with tumbaga gold-copper alloy from high Andean forges',
  },
  mediterranean: {
    craftAdj: ['Thera', 'Lapis', 'Knossos', 'Cuneiform', 'Electrum', 'Porphyry'],
    placeNoun: 'Aegean & Nile',
    smithingLore: 'quenched in Nile natron and Cretan caldera-bronze crucibles',
  },
  africa: {
    craftAdj: ['Nok', 'Meroe', 'Ashanti', 'Zambezi', 'Kushite', 'Sankore'],
    placeNoun: 'Kushite & Mali',
    smithingLore: 'smelted in tall Meroë iron-furnaces and cast with Akan gold-dust',
  },
  asia: {
    craftAdj: ['Wootz', 'Vedic', 'Haojing', 'Saraswati', 'Shang', 'Kunlun'],
    placeNoun: 'Vedic & Zhou',
    smithingLore: 'folded in crucible wootz steel and Shang ritual bronze molds',
  },
  japan: {
    craftAdj: ['Tamahagane', 'Jomon', 'Onmyo', 'Sakura', 'Magatama', 'Caldera'],
    placeNoun: 'Yamato',
    smithingLore: 'folded from black river-sand tamahagane and gilded Yamato lacquer',
  },
  australia: {
    craftAdj: ['Ochre', 'Songline', 'Uluru', 'Billabong', 'Wandjina', 'Mulga'],
    placeNoun: 'Dreamtime',
    smithingLore: 'anointed with sacred red ochre and fire-hardened mulga timber',
  },
  ancient_greece: {
    craftAdj: ['Corinthian', 'Athenian', 'Spartan', 'Delphic', 'Mycenaean', 'Olympian'],
    placeNoun: 'Hellas',
    smithingLore: 'cast in Spartan iron-hearths and gilded by Hephaestus-blessed Aegean smiths',
  },
};

const SLOT_NOUNS: Record<EquipmentSlot, Record<ArchetypeId, string[]>> = {
  Weapon: {
    warrior: ['Cleaver', 'Axe', 'Khopesh', 'Broadspear', 'Greatsword', 'Halberd'],
    mage: ['Wand', 'Staff', 'Scepter', 'Wand', 'Rod', 'Spellwand'],
    rogue: ['Bow', 'Recurve', 'Longbow', 'Warbow', 'Crossbow', 'Arbalest'],
    warden: ['Crook', 'Glaive', 'Spear', 'Staff', 'Wand', 'Rod'],
    shadowmancer: ['Wraithblade', 'Kris', 'Wand', 'Athame', 'Fang', 'Dirk'],
    monk: ['Quarterstaff', 'Bostaff', 'Quarterstaff', 'Staff', 'Baton', 'Cestus'],
    sword_dancer: ['Scimitar', 'Khopesh', 'Shamshir', 'Sabre', 'Tulwar', 'Runeblade'],
    blood_mage: ['Wand', 'Scythe', 'Athame', 'Scepter', 'Spellwand', 'Staff'],
    exorcist: ['Wand', 'Scythe', 'Athame', 'Scepter', 'Spellwand', 'Staff'],
    skald: ['Hand-Axe', 'Seax', 'War-Axe', 'Bearded Axe', 'Great-Axe', 'Halberd'],
  },
  'Off-Hand': {
    warrior: ['Buckler', 'Hoplon', 'Targe', 'Tower', 'Aegis', 'Shield'],
    mage: ['Orb', 'Folio', 'Tablet', 'Disc', 'Censer', 'Focus'],
    rogue: ['Quiver', 'Quiver', 'Quiver', 'Quiver', 'Quiver', 'Quiver'],
    warden: ['Horn', 'Targe', 'Effigy', 'Fetish', 'Lantern', 'Buckler'],
    shadowmancer: ['Lantern', 'Grimoire', 'Censer', 'Phylactery', 'Bell', 'Katar'],
    monk: ['Beads', 'Chime', 'Bracer', 'Seal', 'Fan', 'Bell'],
    sword_dancer: ['Katar', 'Focus', 'Orb', 'Buckler', 'Seal', 'Disc'],
    blood_mage: ['Chalice', 'Grimoire', 'Blood-Vessel', 'Phial', 'Censer', 'Reliquary'],
    exorcist: ['Chalice', 'Grimoire', 'Blood-Vessel', 'Phial', 'Censer', 'Reliquary'],
    skald: ['War-Horn', 'Targe', 'War-Drum', 'Shield', 'Iron Horn', 'Banner-Shield'],
  },
  Helmet: {
    warrior: ['Helm', 'Casque', 'Barbute', 'Browplate', 'Greathelm', 'Cap'],
    mage: ['Circlet', 'Diadem', 'Crown', 'Mitre', 'Cowl', 'Halo'],
    rogue: ['Hood', 'Mask', 'Cap', 'Coif', 'Bandanna', 'Visor'],
    warden: ['Crown', 'Headdress', 'Helm', 'Mask', 'Circlet', 'Hood'],
    shadowmancer: ['Cowl', 'Crown', 'Hood', 'Visor', 'Mask', 'Halo'],
    monk: ['Hat', 'Headband', 'Circlet', 'Hood', 'Band', 'Crown'],
    sword_dancer: ['Turban', 'Circlet', 'Veil', 'Diadem', 'Headscarf', 'Crown'],
    blood_mage: ['Coronet', 'Crown', 'Diadem', 'Cowl', 'Visor', 'Mitre'],
    exorcist: ['Coronet', 'Crown', 'Diadem', 'Cowl', 'Visor', 'Mitre'],
    skald: ['Spangenhelm', 'Winged Helm', 'Wolf-Hood', 'Crested Helm', 'War-Brow', 'Crown'],
  },
  Armor: {
    warrior: ['Scalemail', 'Cuirass', 'Lamellar', 'Brigandine', 'Breastplate', 'Harness'],
    mage: ['Mantle', 'Vestments', 'Robe', 'Shroud', 'Vest', 'Chasuble'],
    rogue: ['Coat', 'Jerkin', 'Hide', 'Cloak', 'Brigandine', 'Garb'],
    warden: ['Hauberk', 'Mail', 'Coat', 'Cuirass', 'Brigandine', 'Mantle'],
    shadowmancer: ['Shroud', 'Coat', 'Mantle', 'Brigandine', 'Raiment', 'Harness'],
    monk: ['Gi', 'Robes', 'Vestments', 'Tunic', 'Harness', 'Mantle'],
    sword_dancer: ['Silkmail', 'Vestments', 'Coat', 'Cuirass', 'Mantle', 'Brigandine'],
    blood_mage: ['Vestments', 'Shroud', 'Raiment', 'Greatcoat', 'Mantle', 'Robe'],
    exorcist: ['Vestments', 'Shroud', 'Raiment', 'Greatcoat', 'Mantle', 'Robe'],
    skald: ['Fur-Mantle', 'Chainmail', 'Lamellar', 'Byrnie', 'Scale-Mail', 'Runic Plate'],
  },
  Legs: {
    warrior: ['Greaves', 'Tassets', 'Cuisses', 'Chausses', 'Guards', 'Plates'],
    mage: ['Leggings', 'Skirt', 'Kilt', 'Trousers', 'Wraps', 'Greaves'],
    rogue: ['Breeches', 'Leggings', 'Chausses', 'Greaves', 'Wraps', 'Striders'],
    warden: ['Greaves', 'Legwraps', 'Tassets', 'Breeches', 'Chausses', 'Kilt'],
    shadowmancer: ['Chausses', 'Legwraps', 'Greaves', 'Breeches', 'Tassets', 'Kilt'],
    monk: ['Hakama', 'Legwraps', 'Trousers', 'Breeches', 'Wraps', 'Tassets'],
    sword_dancer: ['Sarouel', 'Greaves', 'Chausses', 'Tassets', 'Legwraps', 'Trousers'],
    blood_mage: ['Chausses', 'Wraps', 'Breeches', 'Greaves', 'Tassets', 'Legwraps'],
    exorcist: ['Chausses', 'Wraps', 'Breeches', 'Greaves', 'Tassets', 'Legwraps'],
    skald: ['Greaves', 'Wolf-Wraps', 'Chausses', 'Legplates', 'Mail-Hose', 'Tassets'],
  },
  Feet: {
    warrior: ['Sabatons', 'Treads', 'Boots', 'Caligae', 'Greaves', 'Stompers'],
    mage: ['Slippers', 'Sandals', 'Treads', 'Buskins', 'Shoes', 'Boots'],
    rogue: ['Tabis', 'Striders', 'Moccasins', 'Boots', 'Runners', 'Wraps'],
    warden: ['Striders', 'Moccasins', 'Treads', 'Boots', 'Waders', 'Sandals'],
    shadowmancer: ['Striders', 'Slippers', 'Treads', 'Boots', 'Tabis', 'Greaves'],
    monk: ['Sandals', 'Tabis', 'Wraps', 'Treads', 'Slippers', 'Striders'],
    sword_dancer: ['Striders', 'Treads', 'Sandals', 'Boots', 'Greaves', 'Buskins'],
    blood_mage: ['Boots', 'Buskins', 'Treads', 'Sabatons', 'Striders', 'Heels'],
    exorcist: ['Boots', 'Buskins', 'Treads', 'Sabatons', 'Striders', 'Heels'],
    skald: ['Fur-Boots', 'Treads', 'Sabatons', 'Iron Boots', 'Striders', 'War-Boots'],
  },
  Amulet: {
    warrior: ['Torc', 'Medallion', 'Seal', 'Collar', 'Pendant', 'Gorget'],
    mage: ['Astrolabe', 'Beads', 'Pendant', 'Disc', 'Charm', 'Talisman'],
    rogue: ['Necklace', 'Charm', 'Beads', 'Torc', 'Pendant', 'Seal'],
    warden: ['Torc', 'Talisman', 'Chime', 'Pendant', 'Collar', 'Beads'],
    shadowmancer: ['Seal', 'Pendulum', 'Chime', 'Talisman', 'Scarab', 'Rosary'],
    monk: ['Mala', 'Beads', 'Medallion', 'Seal', 'Charm', 'Talisman'],
    sword_dancer: ['Prism', 'Seal', 'Pendant', 'Scarab', 'Signet', 'Medallion'],
    blood_mage: ['Bloodstone', 'Phial', 'Chalice-Seal', 'Rosary', 'Heartstone', 'Signet'],
    exorcist: ['Bloodstone', 'Phial', 'Chalice-Seal', 'Rosary', 'Heartstone', 'Signet'],
    skald: ['Rune-Torc', 'Amber Charm', 'Valknut Seal', 'Song-Stone', 'Oath-Ring', 'Skald-Torc'],
  },
};

const TWO_HANDED_WEAPON_NOUNS = new Set<string>([
  'Broadspear',
  'Greatsword',
  'Halberd',
  'Staff',
  'Crook',
  'Glaive',
  'Spear',
  'Scythe',
  'Quarterstaff',
  'Bostaff',
  'Crossbow',
  'Arbalest',
  'Ballista',
  'Great-Axe',
]);

function boostTwoHandedStats(stats: LootStatTemplate): LootStatTemplate {
  return {
    atk: Math.round(stats.atk * 1.35),
    mag: Math.round(stats.mag * 1.35),
    def: Math.round(stats.def * 1.35),
    spd: stats.spd,
    crit: Math.round(stats.crit * 1.25),
    ...(stats.hpBonus ? { hpBonus: Math.round(stats.hpBonus * 1.35) } : {}),
    ...(stats.wardBonus ? { wardBonus: Math.round(stats.wardBonus * 1.35) } : {}),
    ...(stats.resBonus ? { resBonus: Math.round(stats.resBonus * 1.25) } : {}),
    ...(stats.viewDistanceBonusPct ? { viewDistanceBonusPct: stats.viewDistanceBonusPct } : {}),
  };
}

function makeSlotStats(
  slot: EquipmentSlot,
  cls: ArchetypeId,
  rarity: Exclude<LootRarity, 'Mythic'>,
  seedIdx: number,
  handedness?: WeaponHandedness
): LootStatTemplate {
  const rarityTier: Record<Exclude<LootRarity, 'Mythic'>, number> = {
    Basic: 1,
    Standard: 2,
    Advanced: 3,
    Legendary: 4,
    Ornate: 5,
  };
  const r = rarityTier[rarity];
  const jitter = (seedIdx % 3) - 1; // -1, 0, +1 subtle variance

  if (slot === 'Weapon') {
    const rawWeaponStats: LootStatTemplate =
      cls === 'warrior'
        ? {
            atk: 7 + r * 4 + jitter,
            mag: r >= 3 ? 2 + (seedIdx % 3) : 0,
            def: 1 + r,
            spd: Math.max(1, r - 1 + (seedIdx % 2)),
            crit: 1 + r + (seedIdx % 2),
            hpBonus: r >= 2 ? r * 7 : undefined,
          }
        : cls === 'mage'
        ? {
            atk: 1 + Math.floor(r * 0.8),
            mag: 8 + r * 5 + jitter,
            def: Math.max(1, r),
            spd: 2 + r + (seedIdx % 2),
            crit: 1 + r + (seedIdx % 3),
          }
        : cls === 'blood_mage'
        ? {
            atk: 2 + r,
            mag: 7 + r * 5 + jitter,
            def: 2 + r * 2,
            spd: 1 + r + (seedIdx % 2),
            crit: 1 + r + (seedIdx % 2),
            hpBonus: 12 + r * 11,
            wardBonus: 8 + r * 8,
          }
        : cls === 'warden'
        ? {
            atk: 4 + r * 3 + jitter,
            mag: 5 + r * 3 + (seedIdx % 2),
            def: 1 + r,
            spd: 1 + r + (seedIdx % 2),
            crit: 1 + r + (seedIdx % 2),
            hpBonus: 6 + r * 6,
          }
        : cls === 'shadowmancer'
        ? {
            atk: 5 + r * 3 + jitter,
            mag: 5 + r * 4 + (seedIdx % 2),
            def: 1 + r,
            spd: 3 + r + (seedIdx % 2),
            crit: 3 + r * 2 + (seedIdx % 2),
            hpBonus: 5 + r * 5,
          }
        : cls === 'sword_dancer'
        ? {
            atk: 5 + r * 3 + jitter,
            mag: 5 + r * 4 + (seedIdx % 2),
            def: 1 + r,
            spd: 4 + r * 2,
            crit: 3 + r * 2 + (seedIdx % 2),
            hpBonus: 5 + r * 4,
          }
        : cls === 'skald'
        ? {
            atk: 6 + r * 4 + jitter,
            mag: 3 + r * 2 + (seedIdx % 2),
            def: 2 + r,
            spd: 2 + r + (seedIdx % 2),
            crit: 2 + r + (seedIdx % 2),
            hpBonus: 7 + r * 7,
            wardBonus: 5 + r * 5,
          }
        : {
            atk: 5 + r * 4 + jitter,
            mag: 1 + (seedIdx % 3),
            def: Math.floor(r * 0.6),
            spd: 4 + r * 2,
            crit: 3 + r * 2 + (seedIdx % 2),
          };
    return handedness === 'two_handed' ? boostTwoHandedStats(rawWeaponStats) : rawWeaponStats;
  }

  if (slot === 'Off-Hand') {
    if (cls === 'warrior') {
      return {
        atk: r + (seedIdx % 3),
        mag: 0,
        def: 5 + r * 4 + jitter,
        spd: Math.max(1, r - 1),
        crit: Math.max(1, Math.floor(r * 0.8)),
        hpBonus: r >= 2 ? 6 + r * 6 : undefined,
      };
    }
    if (cls === 'mage') {
      return {
        atk: 0,
        mag: 5 + r * 4 + jitter,
        def: 2 + r * 2,
        spd: 2 + r,
        crit: 1 + r,
      };
    }
    if (cls === 'blood_mage') {
      return {
        atk: 0,
        mag: 5 + r * 3 + jitter,
        def: 4 + r * 3,
        spd: 1 + r,
        crit: 1 + r,
        hpBonus: 14 + r * 12,
        wardBonus: 14 + r * 14,
      };
    }
    if (cls === 'warden') {
      return {
        atk: 1 + r,
        mag: 3 + r * 2 + (seedIdx % 2),
        def: 3 + r * 3 + jitter,
        spd: 1 + r,
        crit: 1 + Math.floor(r * 0.8),
        hpBonus: 5 + r * 5,
      };
    }
    if (cls === 'shadowmancer') {
      return {
        atk: 2 + r * 2,
        mag: 4 + r * 3 + jitter,
        def: 2 + r * 2,
        spd: 2 + r,
        crit: 2 + r + (seedIdx % 2),
        hpBonus: 4 + r * 4,
      };
    }
    if (cls === 'skald') {
      return {
        atk: 2 + r * 2,
        mag: 2 + r * 2 + (seedIdx % 2),
        def: 4 + r * 3 + jitter,
        spd: 1 + r,
        crit: 1 + r,
        hpBonus: 7 + r * 6,
        wardBonus: 8 + r * 7,
      };
    }
    return {
      atk: 3 + r * 2 + (seedIdx % 2),
      mag: 1 + (seedIdx % 2),
      def: 2 + Math.floor(r * 1.6),
      spd: 3 + r * 2,
      crit: 2 + Math.floor(r * 1.6),
    };
  }

  // Small Piece: Helmet (compact DEF/HP/Ward, light crit/utility, small ATK/MAG)
  if (slot === 'Helmet') {
    if (cls === 'warrior') {
      return {
        atk: 1 + Math.floor(r * 0.6),
        mag: 0,
        def: 3 + r * 2 + jitter,
        spd: Math.max(0, Math.floor(r * 0.5)),
        crit: 1 + Math.floor(r * 0.9),
        hpBonus: 7 + r * 7 + (seedIdx % 3),
        wardBonus: 3 + r * 3,
      };
    }
    if (cls === 'mage') {
      return {
        atk: 0,
        mag: 2 + Math.floor(r * 1.4) + (seedIdx % 2),
        def: 3 + r * 2,
        spd: 1 + r,
        crit: 1 + r,
        hpBonus: 6 + r * 6,
        wardBonus: 6 + r * 6,
      };
    }
    if (cls === 'blood_mage') {
      return {
        atk: 0,
        mag: 2 + Math.floor(r * 1.4) + (seedIdx % 2),
        def: 3 + r * 2,
        spd: 1 + r,
        crit: 1 + Math.floor(r * 0.9),
        hpBonus: 11 + r * 10,
        wardBonus: 8 + r * 8,
      };
    }
    if (cls === 'warden') {
      return {
        atk: 1 + Math.floor(r * 0.6),
        mag: 1 + Math.floor(r * 1.1) + (seedIdx % 2),
        def: 3 + r * 2 + jitter,
        spd: 1 + Math.floor(r * 0.8),
        crit: 1 + Math.floor(r * 0.9),
        hpBonus: 8 + r * 7,
        wardBonus: 5 + r * 5,
      };
    }
    if (cls === 'shadowmancer') {
      return {
        atk: 1 + Math.floor(r * 0.8),
        mag: 1 + Math.floor(r * 1.1) + (seedIdx % 2),
        def: 3 + r * 2,
        spd: 2 + r,
        crit: 2 + r,
        hpBonus: 6 + r * 6,
        wardBonus: 5 + r * 5,
      };
    }
    if (cls === 'skald') {
      return {
        atk: 1 + Math.floor(r * 0.8),
        mag: 1 + Math.floor(r * 0.8),
        def: 3 + r * 2 + jitter,
        spd: 1 + r,
        crit: 1 + r,
        hpBonus: 8 + r * 7,
        wardBonus: 6 + r * 6,
      };
    }
    return {
      atk: 1 + Math.floor(r * 0.8),
      mag: 0,
      def: 3 + r * 2 + jitter,
      spd: 2 + r,
      crit: 2 + r,
      hpBonus: 6 + r * 6,
      wardBonus: 4 + r * 3,
    };
  }

  // Big Piece: Chest (Armor) — primary DEF/HP/Ward anchor with modest ATK/MAG
  if (slot === 'Armor') {
    if (cls === 'warrior') {
      return {
        atk: 1 + Math.floor(r * 1.1),
        mag: 0,
        def: 7 + r * 4 + jitter,
        spd: Math.max(1, r - 1),
        crit: Math.max(0, r - 1),
        hpBonus: 16 + r * 15 + (seedIdx % 5),
        wardBonus: 7 + r * 7,
      };
    }
    if (cls === 'mage') {
      return {
        atk: 0,
        mag: 2 + Math.floor(r * 1.8) + (seedIdx % 2),
        def: 5 + r * 3 + jitter,
        spd: 1 + r,
        crit: 1 + r,
        hpBonus: 12 + r * 11 + (seedIdx % 4),
        wardBonus: 12 + r * 12,
      };
    }
    if (cls === 'blood_mage') {
      return {
        atk: 0,
        mag: 2 + Math.floor(r * 1.8) + (seedIdx % 2),
        def: 6 + r * 3 + jitter,
        spd: 1 + r,
        crit: 1 + Math.floor(r * 0.8),
        hpBonus: 20 + r * 18 + (seedIdx % 5),
        wardBonus: 15 + r * 15,
      };
    }
    if (cls === 'warden') {
      return {
        atk: 1 + Math.floor(r * 0.9),
        mag: 2 + Math.floor(r * 1.3),
        def: 6 + r * 4 + jitter,
        spd: 1 + r,
        crit: 1 + Math.floor(r * 0.8),
        hpBonus: 15 + r * 14 + (seedIdx % 4),
        wardBonus: 11 + r * 10,
      };
    }
    if (cls === 'shadowmancer') {
      return {
        atk: 1 + Math.floor(r * 1.1),
        mag: 2 + Math.floor(r * 1.5) + (seedIdx % 2),
        def: 5 + r * 3 + jitter,
        spd: 2 + r,
        crit: 2 + r,
        hpBonus: 13 + r * 12 + (seedIdx % 4),
        wardBonus: 10 + r * 10,
      };
    }
    if (cls === 'skald') {
      return {
        atk: 2 + Math.floor(r * 1.1),
        mag: 1 + Math.floor(r * 0.9),
        def: 6 + r * 4 + jitter,
        spd: 1 + r,
        crit: 1 + Math.floor(r * 0.8),
        hpBonus: 16 + r * 14 + (seedIdx % 4),
        wardBonus: 11 + r * 10,
      };
    }
    return {
      atk: 2 + Math.floor(r * 1.2),
      mag: 1 + (seedIdx % 2),
      def: 6 + r * 3 + jitter,
      spd: 2 + Math.floor(r * 1.6),
      crit: 2 + Math.floor(r * 1.3),
      hpBonus: 13 + r * 12 + (seedIdx % 4),
      wardBonus: 8 + r * 7,
    };
  }

  // Big Piece: Legs — secondary heavy defensive anchor clearly above Helmet & Feet
  if (slot === 'Legs') {
    if (cls === 'warrior') {
      return {
        atk: 1 + Math.floor(r * 0.9),
        mag: 0,
        def: 6 + r * 4 + jitter,
        spd: 1 + Math.floor(r * 0.9),
        crit: Math.max(0, r - 1),
        hpBonus: 14 + r * 13 + (seedIdx % 4),
        wardBonus: 6 + r * 6,
      };
    }
    if (cls === 'mage') {
      return {
        atk: 0,
        mag: 2 + Math.floor(r * 1.5) + (seedIdx % 2),
        def: 4 + r * 3 + jitter,
        spd: 1 + r,
        crit: 1 + Math.floor(r * 0.9),
        hpBonus: 10 + r * 10,
        wardBonus: 10 + r * 10,
      };
    }
    if (cls === 'blood_mage') {
      return {
        atk: 0,
        mag: 2 + Math.floor(r * 1.5) + (seedIdx % 2),
        def: 5 + r * 3 + jitter,
        spd: 1 + r,
        crit: 1 + Math.floor(r * 0.8),
        hpBonus: 17 + r * 15,
        wardBonus: 12 + r * 12,
      };
    }
    if (cls === 'warden') {
      return {
        atk: 1 + Math.floor(r * 0.8),
        mag: 1 + Math.floor(r * 1.2),
        def: 5 + r * 3 + jitter,
        spd: 1 + r,
        crit: 1 + Math.floor(r * 0.8),
        hpBonus: 13 + r * 12,
        wardBonus: 9 + r * 9,
      };
    }
    if (cls === 'shadowmancer') {
      return {
        atk: 1 + Math.floor(r * 0.9),
        mag: 2 + Math.floor(r * 1.3) + (seedIdx % 2),
        def: 4 + r * 3 + jitter,
        spd: 2 + r,
        crit: 2 + r,
        hpBonus: 11 + r * 10,
        wardBonus: 9 + r * 8,
      };
    }
    if (cls === 'skald') {
      return {
        atk: 1 + Math.floor(r * 0.9),
        mag: 1 + Math.floor(r * 0.8),
        def: 5 + r * 3 + jitter,
        spd: 1 + r,
        crit: 1 + Math.floor(r * 0.8),
        hpBonus: 13 + r * 12,
        wardBonus: 9 + r * 9,
      };
    }
    return {
      atk: 1 + Math.floor(r * 1.0),
      mag: 0,
      def: 5 + r * 3 + jitter,
      spd: 2 + r,
      crit: 1 + r,
      hpBonus: 11 + r * 10,
      wardBonus: 7 + r * 6,
    };
  }

  // Small Piece: Feet (compact DEF/HP/Ward, mobility/speed utility focus, small ATK/MAG)
  if (slot === 'Feet') {
    if (cls === 'warrior') {
      return {
        atk: 1 + Math.floor(r * 0.5),
        mag: 0,
        def: 2 + r * 2 + jitter,
        spd: 2 + r,
        crit: 1 + Math.floor(r * 0.8),
        hpBonus: 5 + r * 6,
        wardBonus: 3 + r * 2,
      };
    }
    if (cls === 'mage') {
      return {
        atk: 0,
        mag: 1 + Math.floor(r * 1.2),
        def: 2 + r + jitter,
        spd: 2 + r + (seedIdx % 2),
        crit: 1 + r,
        hpBonus: 4 + r * 5,
        wardBonus: 5 + r * 5,
      };
    }
    if (cls === 'blood_mage') {
      return {
        atk: 0,
        mag: 1 + Math.floor(r * 1.2),
        def: 2 + r * 2 + jitter,
        spd: 2 + r,
        crit: 1 + r,
        hpBonus: 8 + r * 8,
        wardBonus: 6 + r * 6,
      };
    }
    if (cls === 'warden') {
      return {
        atk: 1 + Math.floor(r * 0.5),
        mag: 1 + Math.floor(r * 0.8),
        def: 2 + r * 2 + jitter,
        spd: 2 + r + (seedIdx % 2),
        crit: 1 + r,
        hpBonus: 5 + r * 6,
        wardBonus: 4 + r * 4,
      };
    }
    if (cls === 'shadowmancer') {
      return {
        atk: 1 + Math.floor(r * 0.6),
        mag: 1 + Math.floor(r * 0.8),
        def: 2 + r + jitter,
        spd: 3 + r + (seedIdx % 2),
        crit: 2 + r + (seedIdx % 2),
        hpBonus: 5 + r * 5,
        wardBonus: 4 + r * 4,
      };
    }
    if (cls === 'skald') {
      return {
        atk: 1 + Math.floor(r * 0.6),
        mag: 1 + Math.floor(r * 0.6),
        def: 2 + r * 2 + jitter,
        spd: 2 + r + (seedIdx % 2),
        crit: 1 + r,
        hpBonus: 6 + r * 6,
        wardBonus: 5 + r * 5,
      };
    }
    return {
      atk: 1 + Math.floor(r * 0.6),
      mag: 0,
      def: 2 + r + jitter,
      spd: 3 + r * 2 + (seedIdx % 2),
      crit: 2 + r + (seedIdx % 2),
      hpBonus: 5 + r * 5,
      wardBonus: 3 + r * 3,
    };
  }

  // Amulet
  if (cls === 'warrior') {
    return {
      atk: 2 + r * 2 + (seedIdx % 2),
      mag: 1 + r,
      def: 2 + r * 2,
      spd: 1 + r,
      crit: 1 + r,
    };
  }
  if (cls === 'mage') {
    return {
      atk: 1 + Math.floor(r * 0.6),
      mag: 3 + r * 4 + jitter,
      def: 1 + r,
      spd: 2 + r,
      crit: 1 + r,
    };
  }
  if (cls === 'blood_mage') {
    return {
      atk: 1,
      mag: 3 + r * 4 + jitter,
      def: 2 + r * 2,
      spd: 1 + r,
      crit: 1 + r,
      hpBonus: 10 + r * 10,
      wardBonus: 12 + r * 12,
    };
  }
  if (cls === 'warden') {
    return {
      atk: 2 + r * 2,
      mag: 2 + r * 2 + jitter,
      def: 2 + r,
      spd: 1 + r,
      crit: 1 + r,
      hpBonus: r * 4,
    };
  }
  if (cls === 'shadowmancer') {
    return {
      atk: 2 + r * 2,
      mag: 2 + r * 3 + jitter,
      def: 1 + r,
      spd: 2 + r,
      crit: 2 + Math.floor(r * 1.5),
      hpBonus: r * 4,
    };
  }
  if (cls === 'skald') {
    return {
      atk: 2 + r * 2,
      mag: 2 + r * 2 + jitter,
      def: 2 + r,
      spd: 2 + r,
      crit: 1 + Math.floor(r * 1.2),
      hpBonus: 5 + r * 5,
      wardBonus: 6 + r * 6,
    };
  }
  return {
    atk: 2 + r * 2,
    mag: 1 + r,
    def: 1 + Math.floor(r * 1.2),
    spd: 2 + r * 2,
    crit: 2 + Math.floor(r * 1.5),
  };
}

function makeBossMythic(
  templateId: string,
  name: string,
  slot: EquipmentSlot,
  allowedClasses: ArchetypeId[],
  icon: SpriteKey,
  boss: EnemyTemplate,
  _dropRatePct: number,
  lore: string,
  baseStats: LootStatTemplate,
  abilityType: 'skill_altering' | 'stat_surge',
  abilityTitle: string,
  abilityDescription: string,
  mythicMod: MythicCombatMod
): LootItemTemplate {
  // Empower every Raid-exclusive Mythic with a signature gameplay-altering combat mechanic
  const enrichedMod: MythicCombatMod = { ...mythicMod };
  let enrichedNote = '';
  if (
    !enrichedMod.echoStrikeChance &&
    !enrichedMod.lifestealPct &&
    !enrichedMod.cheatDeathWardPct &&
    !enrichedMod.wardRegenPct &&
    !enrichedMod.thornsReflectPct &&
    !enrichedMod.freeSkillChance &&
    !enrichedMod.wardPiercePct
  ) {
    if (slot === 'Weapon') {
      if (
        allowedClasses.includes('blood_mage') ||
        mythicMod.elementBonus === 'curse' ||
        mythicMod.elementBonus === 'blood'
      ) {
        enrichedMod.lifestealPct = 18;
        enrichedMod.wardPiercePct = 35;
        enrichedNote = ' Siphons 18% damage as HP & pierces 35% Ward/DEF.';
      } else if (allowedClasses.includes('rogue') || mythicMod.critBonus) {
        enrichedMod.echoStrikeChance = 0.32;
        enrichedMod.echoStrikeMultPct = 60;
        enrichedNote = ' 32% chance for strikes & skills to Echo a 60% bonus hit.';
      } else {
        enrichedMod.wardPiercePct = 45;
        enrichedMod.echoStrikeChance = 0.22;
        enrichedMod.echoStrikeMultPct = 55;
        enrichedNote = ' Pierces 45% DEF/Shield Gates & 22% Echo Strike chance.';
      }
    } else if (slot === 'Off-Hand') {
      enrichedMod.freeSkillChance = 0.28;
      enrichedMod.wardRegenPct = 10;
      enrichedNote = ' 28% chance to refund full skill cost & +10% Ward Regen/turn.';
    } else if (slot === 'Armor') {
      enrichedMod.cheatDeathWardPct = 45;
      enrichedMod.thornsReflectPct = 30;
      enrichedNote = ' Once per battle, cheat death with +45% Ward & reflect 30% damage.';
    } else if (slot === 'Helmet' || slot === 'Amulet') {
      enrichedMod.wardRegenPct = 14;
      enrichedMod.freeSkillChance = 0.2;
      enrichedNote = ' Regenerates 14% Ward/turn & 20% chance for free skill cast.';
    } else {
      // Legs / Feet
      enrichedMod.echoStrikeChance = 0.26;
      enrichedMod.echoStrikeMultPct = 50;
      enrichedMod.lifestealPct = 10;
      enrichedNote = ' 26% Echo Strike (50% dmg) & 10% Lifesteal on hit.';
    }
  }

  const TWO_HANDED_BOSS_MYTHIC_IDS = new Set<string>([
    'cernunnos_antler_spear',
    'balor_fomorian_halberd',
    'piasa_storm_pinion',
    'camazotz_obsidian_fang',
    'apedemak_meroe_greatsword',
    'nyaminyami_zambezi_staff',
    'jiuding_jade_halberd',
    'shuten_doji_kanabo',
    'orochi_kusanagi_prototype',
    'yurlunggur_songline_staff',
  ]);

  return {
    templateId,
    name,
    slot,
    ...(slot === 'Weapon'
      ? { weaponHandedness: TWO_HANDED_BOSS_MYTHIC_IDS.has(templateId) ? 'two_handed' : 'one_handed' }
      : {}),
    rarity: 'Ornate',
    minTier: Math.max(1, boss?.tier ?? 1),
    allowedClasses,
    icon,
    lore: `${lore} [${boss?.name ?? 'World Boss'} Trophy Relic]`,
    baseStats,
    biome: boss?.biome,
    sourceEnemyIds: boss ? [boss.id] : undefined,
    bossDropOnly: boss
      ? {
          bossId: boss.id,
          bossName: boss.name,
          dropRatePct: _dropRatePct,
        }
      : undefined,
    mythicAbility: {
      type: abilityType,
      title: abilityTitle,
      description: `${abilityDescription}${enrichedNote}`,
    },
    mythicMod: enrichedMod,
  };
}

function buildAllNewBossMythics(): LootItemTemplate[] {
  const b = (id: string) => ENEMY_BESTIARY[id];
  return [
    // --- UK T1: Cernunnos ---
    makeBossMythic(
      'cernunnos_antler_spear',
      'Antler Spear',
      'Weapon',
      ['warrior', 'warden', 'monk'],
      'item_adv_vajra_spear',
      b('cernunnos_boss'),
      3.5,
      'Living oak-hafted war-spear crowned with Cernunnos’s shed winter antlers.',
      { atk: 24, mag: 12, def: 8, spd: 8, crit: 9, hpBonus: 45 },
      'skill_altering',
      'Wildwood Impale',
      'Physical & Earth attacks gain +20% potency and have a 45% chance to inflict Bleeding.',
      { elementBonus: 'physical', bonusPct: 20, statusOnHit: { id: 'bleeding', chance: 0.45 } }
    ),
    makeBossMythic(
      'cernunnos_antler_helm',
      'Avalon Headdress',
      'Helmet',
      ['warden', 'mage'],
      'item_leg_helmet',
      b('cernunnos_boss'),
      3.0,
      'Sacred stag-antler crown woven with mistletoe and ogham gold wire.',
      { atk: 12, mag: 22, def: 14, spd: 9, crit: 8, hpBonus: 50 },
      'stat_surge',
      'Lord of Beasts Aura',
      'Amplifies Earth & Water skills by +22% and Elemental Synergies by +0.25x.',
      { elementBonus: 'earth', bonusPct: 22, synergyBonus: 0.25 }
    ),
    makeBossMythic(
      'cernunnos_moss_cloak',
      'Oak Shroud',
      'Armor',
      ['rogue', 'warden'],
      'item_leg_night_jaguar_cloak',
      b('cernunnos_boss'),
      3.0,
      'Woven forest-moss cloak allowing silent strides across briar thickets.',
      { atk: 12, mag: 10, def: 18, spd: 14, crit: 12, hpBonus: 60 },
      'stat_surge',
      'Stag-Stride Reflex',
      'Grants +12% Crit Chance and reduces incoming physical strikes by 15%.',
      { critBonus: 12, incomingDmgReducePct: 15 }
    ),

    // --- UK T2: Balor ---
    makeBossMythic(
      'balor_baleful_lens',
      'Baleful Visor',
      'Helmet',
      ['mage', 'warrior'],
      'item_orn_helmet',
      b('balor_boss'),
      3.0,
      'Scorched basalt war-brow crystalized from Balor’s lethal lid-shattering glare.',
      { atk: 10, mag: 28, def: 14, spd: 10, crit: 12, hpBonus: 45 },
      'skill_altering',
      'Basilisk Gaze',
      'Fire & Curse magic gains +24% damage and 50% chance to inflict Burning.',
      { elementBonus: 'fire', bonusPct: 24, statusOnHit: { id: 'burning', chance: 0.5 } }
    ),
    makeBossMythic(
      'balor_fomorian_halberd',
      'Fomorian Cleaver',
      'Weapon',
      ['warrior'],
      'item_orn_crimson_labrys',
      b('balor_boss'),
      3.0,
      'Brutal basalt-and-iron great-axe carried by Fomorian sea-raiders.',
      { atk: 28, mag: 4, def: 10, spd: 6, crit: 10, hpBonus: 55 },
      'stat_surge',
      'Fomorian Siege-Breaker',
      'Deals +20% bonus damage against World Bosses and +12% Stance Poise per attack.',
      { bossDmgBonusPct: 20, resourceOnAttack: 12 }
    ),
    makeBossMythic(
      'balor_storm_dirk',
      'Cinder Dirk',
      'Weapon',
      ['rogue'],
      'item_orn_tezcat_mirror_blade',
      b('balor_boss'),
      2.5,
      'Twin-edged sea-iron dagger quenched in Fomorian forge-ash.',
      { atk: 24, mag: 6, def: 4, spd: 15, crit: 14 },
      'skill_altering',
      'Eye-Piercing Thrust',
      '+14% Crit Chance and 55% chance to Slow enemies on skill hits.',
      { critBonus: 14, statusOnHit: { id: 'slowed', chance: 0.55 } }
    ),

    // --- Greenland T3: Torngarsuk ---
    makeBossMythic(
      'torngarsuk_glacier_pelt',
      'Aurora Mantle',
      'Armor',
      ['warrior', 'warden'],
      'item_leg_terracotta_lamellar',
      b('torngarsuk_boss'),
      3.0,
      'Colossal frost-white hide shimmering with northern aurora threads.',
      { atk: 12, mag: 14, def: 32, spd: 8, crit: 7, hpBonus: 110 },
      'stat_surge',
      'Glacier Bastion',
      'Reduces all incoming enemy damage by 18% and boosts Earth skills by +18%.',
      { incomingDmgReducePct: 18, elementBonus: 'earth', bonusPct: 18 }
    ),
    makeBossMythic(
      'torngarsuk_aurora_focus',
      'Narwhal Wand',
      'Weapon',
      ['mage', 'warden'],
      'item_leg_babylon_grimoire_staff',
      b('torngarsuk_boss'),
      2.5,
      'Spiral-carved tusk channeling arctic stormlight and sea-spirit calls.',
      { atk: 12, mag: 30, def: 8, spd: 11, crit: 10 },
      'skill_altering',
      'Polar Tempest',
      'Storm spells deal +25% damage and have a 50% chance to Drench foes.',
      { elementBonus: 'storm', bonusPct: 25, statusOnHit: { id: 'drenched', chance: 0.5 } }
    ),
    makeBossMythic(
      'torngarsuk_tundra_treads',
      'Tundra Striders',
      'Feet',
      ['rogue', 'warden'],
      'item_leg_feet',
      b('torngarsuk_boss'),
      3.0,
      'Sealskin-and-ivory boots allowing effortless sprints over cracking pack-ice.',
      { atk: 14, mag: 10, def: 12, spd: 16, crit: 12, hpBonus: 40 },
      'skill_altering',
      'Permafrost Rending',
      '+12% Crit Chance and 55% chance to inflict Bleeding on attack.',
      { critBonus: 12, statusOnHit: { id: 'bleeding', chance: 0.55 } }
    ),

    // --- Scandinavia T3: Fenrir ---
    makeBossMythic(
      'fenrir_gleipnir_greaves',
      'Gleipnir Greaves',
      'Legs',
      ['warrior', 'warden'],
      'item_orn_legs',
      b('fenrir_boss'),
      2.5,
      'Forged leg-guards wrapped in impossible dwarf-spun Gleipnirfetters.',
      { atk: 18, mag: 12, def: 22, spd: 12, crit: 10, hpBonus: 65 },
      'stat_surge',
      'Unbroken Fetter',
      '+22% Boss Damage and reduces incoming enemy hits by 15%.',
      { bossDmgBonusPct: 22, incomingDmgReducePct: 15 }
    ),
    makeBossMythic(
      'fenrir_wolf_fangs',
      'Lyngvi Fangs',
      'Weapon',
      ['rogue'],
      'item_leg_xibalba_twin_fangs',
      b('fenrir_boss'),
      3.0,
      'Jagged moon-iron blades notched from Fenrir’s world-spanning jaws.',
      { atk: 28, mag: 4, def: 4, spd: 16, crit: 15 },
      'skill_altering',
      'Jaw of Ragnarök',
      '+15% Crit Chance and 60% chance to inflict Bleeding on skills.',
      { critBonus: 15, statusOnHit: { id: 'bleeding', chance: 0.6 } }
    ),
    makeBossMythic(
      'fenrir_eclipse_tome',
      'Skoll Horn',
      'Off-Hand',
      ['mage', 'warden'],
      'item_skald_warhorn',
      b('fenrir_boss'),
      2.5,
      'Runic sun-and-moon warhorn calling celestial wolf-spirits at dusk.',
      { atk: 10, mag: 26, def: 12, spd: 12, crit: 10 },
      'skill_altering',
      'Sun-Devouring Arcana',
      'Astral skills deal +24% damage and amplify Synergies by +0.25x.',
      { elementBonus: 'astral', bonusPct: 24, synergyBonus: 0.25 }
    ),

    // --- Scandinavia T4: Jormungandr ---
    makeBossMythic(
      'jormungandr_brine_scale',
      'Midgard Mail',
      'Armor',
      ['warrior'],
      'item_orn_warlord_mantle',
      b('jormungandr_boss'),
      2.5,
      'Iridescent sea-serpent scales impervious to North Sea gales.',
      { atk: 14, mag: 12, def: 36, spd: 9, crit: 7, hpBonus: 120 },
      'stat_surge',
      'Abyssal Leviathan Mail',
      'Reduces all incoming damage by 20% and boosts Water attacks by +20%.',
      { incomingDmgReducePct: 20, elementBonus: 'water', bonusPct: 20 }
    ),
    makeBossMythic(
      'jormungandr_venom_orb',
      'Eitr Sphere',
      'Off-Hand',
      ['mage', 'warden'],
      'item_orn_oracle_pythia_censer',
      b('jormungandr_boss'),
      2.5,
      'Crystalline storm-orb swirling with the World Serpent’s venomous tide.',
      { atk: 8, mag: 32, def: 10, spd: 12, crit: 11 },
      'skill_altering',
      'Maelstrom Eitr',
      'Water skills gain +24% potency and 65% chance to inflict Venom.',
      { elementBonus: 'water', bonusPct: 24, statusOnHit: { id: 'venom', chance: 0.65 } }
    ),
    makeBossMythic(
      'jormungandr_harpoon_blade',
      'Serpent Kris',
      'Weapon',
      ['rogue'],
      'item_orn_scorpion_stiletto',
      b('jormungandr_boss'),
      3.0,
      'Barbed whaling-steel kris dipped in Jörmungandr’s black bile.',
      { atk: 27, mag: 8, def: 4, spd: 16, crit: 15 },
      'skill_altering',
      'Tide-Bile Rupture',
      'Boosts Synergies by +0.30x and inflicts Venom (65% chance) on hit.',
      { synergyBonus: 0.3, statusOnHit: { id: 'venom', chance: 0.65 } }
    ),

    // --- Europe T4: Hercynian Boar ---
    makeBossMythic(
      'hercynian_tusk_axe',
      'Tusk Axe',
      'Weapon',
      ['warrior', 'warden'],
      'item_leg_marduk_cleaver',
      b('hercynian_boar_boss'),
      3.0,
      'Twin-tusked bronze war-axe that shatters Macedonian sarissa pikes.',
      { atk: 30, mag: 12, def: 12, spd: 7, crit: 11, hpBonus: 75 },
      'skill_altering',
      'Tusk-Charge Impact',
      'Physical skills deal +24% bonus damage and have a 40% chance to Stun.',
      { elementBonus: 'physical', bonusPct: 24, statusOnHit: { id: 'stunned', chance: 0.4 } }
    ),
    makeBossMythic(
      'hercynian_bristle_greaves',
      'Boar Tassets',
      'Legs',
      ['rogue', 'warrior'],
      'item_leg_legs',
      b('hercynian_boar_boss'),
      2.5,
      'Supple forest-hide leg-guards studded with razor-sharp iron boar bristles.',
      { atk: 16, mag: 4, def: 20, spd: 14, crit: 12, hpBonus: 65 },
      'stat_surge',
      'Hercynian Ambush',
      '+14% Crit Chance and +12% Resource siphon on every Basic Strike.',
      { critBonus: 14, resourceOnAttack: 12 }
    ),
    makeBossMythic(
      'hercynian_amber_seal',
      'Danubian Seal',
      'Amulet',
      ['mage', 'warden'],
      'item_orn_obsidian_heart_vessel',
      b('hercynian_boar_boss'),
      2.5,
      'Fossilized Baltic amber pulsing with ancient Earth tremors.',
      { atk: 10, mag: 28, def: 12, spd: 11, crit: 10 },
      'stat_surge',
      'Tremor Conduit',
      'Earth spells deal +26% damage and +0.25x Synergy multiplier.',
      { elementBonus: 'earth', bonusPct: 26, synergyBonus: 0.25 }
    ),

    // --- Europe T5: Chimera ---
    makeBossMythic(
      'chimera_lion_helm',
      'Arezzo Greathelm',
      'Helmet',
      ['warrior', 'warden'],
      'item_orn_helmet',
      b('chimera_boss'),
      3.0,
      'Bronze-cast Etruscan war-helm crowned with a roaring fiery lion-crest.',
      { atk: 22, mag: 14, def: 22, spd: 8, crit: 12, hpBonus: 70 },
      'skill_altering',
      'Chimeric Roar',
      'Fire & Physical strikes gain +22% damage and 50% chance to inflict Burning.',
      { elementBonus: 'fire', bonusPct: 22, statusOnHit: { id: 'burning', chance: 0.5 } }
    ),
    makeBossMythic(
      'chimera_viper_whipblade',
      'Viper Whipblade',
      'Weapon',
      ['rogue'],
      'item_adv_serpent_kukri',
      b('chimera_boss'),
      3.0,
      'Articulated serpent-steel kris forged from the Chimera’s venomous tail.',
      { atk: 29, mag: 8, def: 4, spd: 16, crit: 16 },
      'skill_altering',
      'Serpent-Tail Sting',
      '+14% Crit Chance and 65% chance to inflict Venom on hit.',
      { critBonus: 14, statusOnHit: { id: 'venom', chance: 0.65 } }
    ),
    makeBossMythic(
      'chimera_tribreath_censer',
      'Caldera Grimoire',
      'Off-Hand',
      ['mage'],
      'item_leg_feathered_encyclopaedia',
      b('chimera_boss'),
      2.5,
      'Three-chambered Etruscan bronze censer venting lion-flame and adder-mist.',
      { atk: 8, mag: 34, def: 12, spd: 12, crit: 11 },
      'skill_altering',
      'Tri-Aspect Detonation',
      'Amplifies all Elemental Synergies by +0.35x and Fire spells by +20%.',
      { synergyBonus: 0.35, elementBonus: 'fire', bonusPct: 20 }
    ),

    // --- North America T4: Piasa Thunderbird ---
    makeBossMythic(
      'piasa_storm_pinion',
      'Pinion Staff',
      'Weapon',
      ['mage', 'warden'],
      'item_orn_brahmanda_scepter',
      b('piasa_thunderbird_boss'),
      2.5,
      'Canyon-cedar totem staff bound with lightning-charged copper and thunderbird quills.',
      { atk: 16, mag: 34, def: 10, spd: 14, crit: 12 },
      'skill_altering',
      'Canyon Lightning Arc',
      'Storm spells deal +28% damage and +0.30x Synergy detonations.',
      { elementBonus: 'storm', bonusPct: 28, synergyBonus: 0.3 }
    ),
    makeBossMythic(
      'piasa_sky_talon_boots',
      'Talon Striders',
      'Feet',
      ['rogue', 'warden'],
      'item_orn_feet',
      b('piasa_thunderbird_boss'),
      3.0,
      'Copper-taloned canyon mocassins flashing with thunderhead updrafts.',
      { atk: 18, mag: 12, def: 12, spd: 19, crit: 15 },
      'skill_altering',
      'Gale-Talon Ambush',
      '+15% Crit Chance and 45% chance to Stun with storm momentum.',
      { critBonus: 15, statusOnHit: { id: 'stunned', chance: 0.45 } }
    ),
    makeBossMythic(
      'piasa_turquoise_aegis',
      'Turquoise Shield',
      'Off-Hand',
      ['warrior'],
      'item_orn_caldera_tower',
      b('piasa_thunderbird_boss'),
      3.0,
      'Rawhide-and-turquoise war-shield painted with the Great Canyon bird-serpent.',
      { atk: 12, mag: 8, def: 28, spd: 10, crit: 8, hpBonus: 80 },
      'stat_surge',
      'Tempest Bulwark',
      'Reduces incoming damage by 18% and boosts Storm attacks by +20%.',
      { incomingDmgReducePct: 18, elementBonus: 'storm', bonusPct: 20 }
    ),

    // --- North America T5: Camazotz ---
    makeBossMythic(
      'camazotz_nightwing_shroud',
      'Nightwing Mantle',
      'Armor',
      ['rogue', 'warden'],
      'item_leg_night_jaguar_cloak',
      b('camazotz_boss'),
      2.5,
      'Pitch-black bat-leather cloak sewn in Xibalba’s Bat House caverns.',
      { atk: 18, mag: 14, def: 22, spd: 18, crit: 14, hpBonus: 75 },
      'stat_surge',
      'Cenote Echo-Evasion',
      '+15% Crit Chance and +14% Resource siphon on every Basic Strike.',
      { critBonus: 15, resourceOnAttack: 14 }
    ),
    makeBossMythic(
      'camazotz_obsidian_fang',
      'Obsidian Macana',
      'Weapon',
      ['warrior'],
      'item_std_obsidian_macana',
      b('camazotz_boss'),
      3.0,
      'Pachuca-edged obsidian greatsword used in nocturnal underworld trials.',
      { atk: 35, mag: 8, def: 8, spd: 11, crit: 13, hpBonus: 60 },
      'skill_altering',
      'Twilight Guillotine',
      '+22% Boss Damage and 60% chance to inflict Bleeding on attack.',
      { bossDmgBonusPct: 22, statusOnHit: { id: 'bleeding', chance: 0.6 } }
    ),
    makeBossMythic(
      'camazotz_eclipse_chalice',
      'Cenote Chalice',
      'Off-Hand',
      ['mage'],
      'item_leg_feathered_encyclopaedia',
      b('camazotz_boss'),
      2.5,
      'Carved limestone vessel brimming with nocturnal curse-essences.',
      { atk: 6, mag: 34, def: 10, spd: 12, crit: 12 },
      'skill_altering',
      'Xibalba Curse-Seal',
      'Curse spells deal +26% damage and have a 70% chance to inflict Cursed.',
      { elementBonus: 'curse', bonusPct: 26, statusOnHit: { id: 'cursed', chance: 0.7 } }
    ),

    // --- South America T5: Inti Sentinel ---
    makeBossMythic(
      'inti_sun_plate',
      'Qorikancha Cuirass',
      'Armor',
      ['warrior'],
      'item_talos_brass_carapace',
      b('inti_sentinel_boss'),
      2.5,
      'Hammered Andean sun-gold breastplate gleaming like high-altitude noon.',
      { atk: 18, mag: 12, def: 38, spd: 8, crit: 8, hpBonus: 135 },
      'stat_surge',
      'Viracocha Solar Plate',
      'Reduces all incoming damage by 20% and grants +22% Boss Damage.',
      { incomingDmgReducePct: 20, bossDmgBonusPct: 22 }
    ),
    makeBossMythic(
      'inti_solar_diadem',
      'Inti Diadem',
      'Helmet',
      ['mage', 'warden'],
      'item_leg_helmet',
      b('inti_sentinel_boss'),
      2.5,
      'Burnished Cuzco gold solar crown concentrating zenith rays into searing fire.',
      { atk: 12, mag: 32, def: 16, spd: 13, crit: 12, hpBonus: 55 },
      'skill_altering',
      'Zenith Incineration',
      'Fire skills deal +28% damage and 60% chance to inflict Burning.',
      { elementBonus: 'fire', bonusPct: 28, statusOnHit: { id: 'burning', chance: 0.6 } }
    ),
    makeBossMythic(
      'inti_tumbaga_kris',
      'Condor Kris',
      'Weapon',
      ['rogue'],
      'item_orn_tezcat_mirror_blade',
      b('inti_sentinel_boss'),
      3.0,
      'Feather-light tumbaga alloy dagger balanced for high-Andes ambushes.',
      { atk: 31, mag: 10, def: 6, spd: 17, crit: 15 },
      'stat_surge',
      'Solar Glint Precision',
      '+16% Crit Chance and boosts Synergy detonations by +0.25x.',
      { critBonus: 16, synergyBonus: 0.25 }
    ),

    // --- South America T6: Amaru ---
    makeBossMythic(
      'amaru_twin_crown_amulet',
      'Amaru Talisman',
      'Amulet',
      ['warrior', 'mage', 'warden'],
      'item_leg_jade_seal_haojing',
      b('amaru_sovereign_boss'),
      2.5,
      'Dual-headed gold serpent pendant linking mountain stormclouds and subterranean springs.',
      { atk: 20, mag: 28, def: 14, spd: 13, crit: 11 },
      'skill_altering',
      'Cloud-Spring Convergence',
      'Amplifies Elemental Synergies by +0.35x and Water skills by +22%.',
      { synergyBonus: 0.35, elementBonus: 'water', bonusPct: 22 }
    ),
    makeBossMythic(
      'amaru_condor_greatsword',
      'Wyrm Greaves',
      'Legs',
      ['warrior', 'warden'],
      'item_orn_legs',
      b('amaru_sovereign_boss'),
      3.0,
      'Heavy tumbaga-plated leg-guards carved with Amaru’s feathered wings.',
      { atk: 24, mag: 16, def: 26, spd: 12, crit: 12, hpBonus: 85 },
      'skill_altering',
      'Sky-Serpent Cleave',
      'Storm & Physical attacks gain +22% damage and 45% chance to Drench.',
      { elementBonus: 'storm', bonusPct: 22, statusOnHit: { id: 'drenched', chance: 0.45 } }
    ),
    makeBossMythic(
      'amaru_venom_stiletto',
      'Titicaca Stiletto',
      'Off-Hand',
      ['rogue'],
      'item_orn_scorpion_stiletto',
      b('amaru_sovereign_boss'),
      2.5,
      'Needle-sharp obsidian parrying spike tempered in Lake Titicaca brine.',
      { atk: 24, mag: 8, def: 10, spd: 17, crit: 15 },
      'skill_altering',
      'Highland Miasma',
      '+12% Crit Chance and 60% chance to inflict Venom.',
      { critBonus: 12, statusOnHit: { id: 'venom', chance: 0.6 } }
    ),

    // --- Mediterranean T6: Tiamat ---
    makeBossMythic(
      'tiamat_abzu_crown',
      'Abzu Crown',
      'Helmet',
      ['mage', 'warden'],
      'item_leg_helmet',
      b('tiamat_abzu_boss'),
      2.5,
      'Abyssal lapis crown recovered from Eridu’s submerged primordial salt-sea.',
      { atk: 14, mag: 36, def: 18, spd: 14, crit: 12, hpBonus: 80 },
      'skill_altering',
      'Tide of Chaos',
      'Water spells deal +28% damage and +0.35x Synergy multiplier.',
      { elementBonus: 'water', bonusPct: 28, synergyBonus: 0.35 }
    ),
    makeBossMythic(
      'tiamat_reed_sea_shield',
      'Abzu Bulwark',
      'Off-Hand',
      ['warrior'],
      'item_orn_caldera_tower',
      b('tiamat_abzu_boss'),
      3.0,
      'Colossal sea-bronze tower shield laminated in primordial serpent horn.',
      { atk: 14, mag: 10, def: 34, spd: 8, crit: 8, hpBonus: 95 },
      'stat_surge',
      'Salt-Sea Aegis',
      'Reduces all incoming damage by 20% and inflicts Drenched (50%) on hit.',
      { incomingDmgReducePct: 20, statusOnHit: { id: 'drenched', chance: 0.5 } }
    ),
    makeBossMythic(
      'tiamat_chaos_fangs',
      'Mushussu Fangs',
      'Weapon',
      ['rogue'],
      'item_apep_fangs_unlit_duat',
      b('tiamat_abzu_boss'),
      2.5,
      'Curved reed-sea twin blades forged from Tiamat’s eleven spawn.',
      { atk: 34, mag: 12, def: 6, spd: 17, crit: 16 },
      'skill_altering',
      'Abzu Undertow',
      '+15% Crit Chance and 55% chance to Slow enemies.',
      { critBonus: 15, statusOnHit: { id: 'slowed', chance: 0.55 } }
    ),

    // --- Africa T7: Apedemak ---
    makeBossMythic(
      'apedemak_meroe_greatsword',
      'Meroe Greatsword',
      'Weapon',
      ['warrior', 'warden'],
      'item_greece_kopis',
      b('apedemak_boss'),
      2.5,
      'Bloom-iron warblade inlaid with Kushite sun-gold lion sigils.',
      { atk: 38, mag: 18, def: 12, spd: 11, crit: 14, hpBonus: 80 },
      'skill_altering',
      'Lion-God Solar Fury',
      'Fire attacks deal +26% damage and 60% chance to inflict Burning.',
      { elementBonus: 'fire', bonusPct: 26, statusOnHit: { id: 'burning', chance: 0.6 } }
    ),
    makeBossMythic(
      'apedemak_solar_mantle',
      'Kushite Mantle',
      'Armor',
      ['mage'],
      'item_orn_demiurge_raiment',
      b('apedemak_boss'),
      2.5,
      'Ceremonial crimson-gold robe worn by the Lion-God’s Meroë temple guardians.',
      { atk: 8, mag: 36, def: 24, spd: 13, crit: 11, hpBonus: 90 },
      'stat_surge',
      'Nubian Furnace Aura',
      'Boosts Fire & Astral Synergies by +0.35x and +20% Boss Damage.',
      { synergyBonus: 0.35, bossDmgBonusPct: 20 }
    ),
    makeBossMythic(
      'apedemak_lion_sabatons',
      'Lion Sabatons',
      'Feet',
      ['rogue', 'warrior'],
      'item_orn_feet',
      b('apedemak_boss'),
      3.0,
      'Bladed desert-iron war-treads curved like Apedemak’s tearing paws.',
      { atk: 24, mag: 8, def: 16, spd: 19, crit: 16 },
      'skill_altering',
      'Rending Roar',
      '+16% Crit Chance and 60% chance to inflict Bleeding.',
      { critBonus: 16, statusOnHit: { id: 'bleeding', chance: 0.6 } }
    ),

    // --- Africa T8: Nyami-Nyami ---
    makeBossMythic(
      'nyaminyami_zambezi_staff',
      'Kariba Crozier',
      'Weapon',
      ['mage', 'warden'],
      'item_orn_brahmanda_scepter',
      b('nyaminyami_boss'),
      2.5,
      'Carved mopane-wood totem staff cradling a living Zambezi whirlpool orb.',
      { atk: 18, mag: 40, def: 14, spd: 15, crit: 13 },
      'skill_altering',
      'Kariba Gorge Deluge',
      'Water spells deal +30% damage and 70% chance to Drench.',
      { elementBonus: 'water', bonusPct: 30, statusOnHit: { id: 'drenched', chance: 0.7 } }
    ),
    makeBossMythic(
      'nyaminyami_river_pendant',
      'Zambezi Pendant',
      'Amulet',
      ['warrior', 'rogue', 'warden'],
      'item_orn_obsidian_heart_vessel',
      b('nyaminyami_boss'),
      2.5,
      'Sacred copper-and-malachite river talisman protecting travelers from gorge rapids.',
      { atk: 26, mag: 20, def: 18, spd: 15, crit: 13 },
      'stat_surge',
      'Gorge Sovereign Ward',
      '+25% Boss Damage and reduces incoming damage by 16%.',
      { bossDmgBonusPct: 25, incomingDmgReducePct: 16 }
    ),
    makeBossMythic(
      'nyaminyami_basalt_kris',
      'Whirlpool Kris',
      'Weapon',
      ['rogue'],
      'item_orn_tezcat_mirror_blade',
      b('nyaminyami_boss'),
      2.5,
      'Wavy river-iron blade that carves churning eddies through enemy armor.',
      { atk: 36, mag: 12, def: 6, spd: 19, crit: 16 },
      'skill_altering',
      'Whirlpool Backstab',
      '+16% Crit Chance and +15% Resource siphon per attack.',
      { critBonus: 16, resourceOnAttack: 15 }
    ),

    // --- Asia T7: Vrtra ---
    makeBossMythic(
      'vrtra_cloud_coils',
      'Vedic Lamellar',
      'Armor',
      ['warrior'],
      'item_orn_warlord_mantle',
      b('vrtra_boss'),
      2.5,
      'Wootz-steel lamellar forged where Indra’s thunderbolts struck Vṛtra’s fortress.',
      { atk: 22, mag: 14, def: 42, spd: 11, crit: 9, hpBonus: 140 },
      'stat_surge',
      'Dam-Breaker Carapace',
      'Reduces incoming damage by 22% and boosts Storm attacks by +24%.',
      { incomingDmgReducePct: 22, elementBonus: 'storm', bonusPct: 24 }
    ),
    makeBossMythic(
      'vrtra_vajra_focus',
      'Saraswati Pearl',
      'Off-Hand',
      ['mage', 'warden'],
      'item_orn_oracle_pythia_censer',
      b('vrtra_boss'),
      2.5,
      'Prismatic monsoon-pearl torn free from Vṛtra’s ninety-nine sky-dams.',
      { atk: 12, mag: 40, def: 14, spd: 15, crit: 13 },
      'skill_altering',
      'Monsoon Floodgate',
      'Storm & Water Synergies gain +0.40x multiplier; 65% chance to Drench.',
      { synergyBonus: 0.4, statusOnHit: { id: 'drenched', chance: 0.65 } }
    ),
    makeBossMythic(
      'vrtra_hydra_kukri',
      'Wootz Kukri',
      'Weapon',
      ['rogue'],
      'item_adv_serpent_kukri',
      b('vrtra_boss'),
      3.0,
      'Watered crucible-steel kukri humming with thunderous static.',
      { atk: 37, mag: 14, def: 6, spd: 18, crit: 17 },
      'skill_altering',
      'Static Laceration',
      '+16% Crit Chance and Storm hits gain +25% bonus damage.',
      { critBonus: 16, elementBonus: 'storm', bonusPct: 25 }
    ),

    // --- Asia T8: Jiuding Spirit-General ---
    makeBossMythic(
      'jiuding_jade_halberd',
      'Haojing Halberd',
      'Weapon',
      ['warrior', 'warden'],
      'item_adv_vajra_spear',
      b('jiuding_general_boss'),
      2.5,
      'Imperial bronze ge-halberd inlaid with Zhou jade dragon reliefs.',
      { atk: 42, mag: 20, def: 16, spd: 12, crit: 14, hpBonus: 95 },
      'stat_surge',
      'Nine Cauldrons Authority',
      '+28% Boss Damage and +15% Resource gain per Basic Strike.',
      { bossDmgBonusPct: 28, resourceOnAttack: 15 }
    ),
    makeBossMythic(
      'jiuding_bronze_bell',
      'Cauldron Bell',
      'Amulet',
      ['mage', 'warden'],
      'item_orn_crimson_bell_cauldrons',
      b('jiuding_general_boss'),
      2.5,
      'Resonant Zhou chime-bell summoning ancestral Mandate spirits.',
      { atk: 18, mag: 42, def: 16, spd: 14, crit: 13 },
      'skill_altering',
      'Imperial Resonance',
      'Astral spells deal +28% damage and +0.35x Synergy bonus.',
      { elementBonus: 'astral', bonusPct: 28, synergyBonus: 0.35 }
    ),
    makeBossMythic(
      'jiuding_jade_greaves',
      'Jade Chausses',
      'Legs',
      ['rogue', 'mage'],
      'item_leg_legs',
      b('jiuding_general_boss'),
      2.5,
      'Silk-bound nephrite burial leg-tiles stitched with silver wire for weightless speed.',
      { atk: 20, mag: 20, def: 24, spd: 20, crit: 15, hpBonus: 85 },
      'stat_surge',
      'Phantom Footwork',
      '+16% Crit Chance and reduces incoming enemy hits by 18%.',
      { critBonus: 16, incomingDmgReducePct: 18 }
    ),

    // --- Japan T8: Shuten-Doji ---
    makeBossMythic(
      'shuten_doji_kanabo',
      'Oni Kanabo',
      'Weapon',
      ['warrior', 'monk'],
      'item_glacial_craghammer',
      b('shuten_doji_boss'),
      2.5,
      'Studded black-iron oni war-club that craters volcanic granite.',
      { atk: 46, mag: 10, def: 16, spd: 10, crit: 14, hpBonus: 100 },
      'skill_altering',
      'Oni Earthshaker',
      'Physical strikes deal +28% damage and 45% chance to Stun.',
      { elementBonus: 'physical', bonusPct: 28, statusOnHit: { id: 'stunned', chance: 0.45 } }
    ),
    makeBossMythic(
      'shuten_doji_oni_kabuto',
      'Oni Kabuto',
      'Helmet',
      ['warrior', 'rogue', 'warden'],
      'item_orn_helmet',
      b('shuten_doji_boss'),
      2.5,
      'Crimson-lacquered demon war-helm radiating terrifying mountain-fortress aura.',
      { atk: 24, mag: 20, def: 24, spd: 15, crit: 15, hpBonus: 80 },
      'skill_altering',
      'Oiled Oni-Brew',
      '55% chance to inflict Oiled on hit and +28% Fire skill damage.',
      { elementBonus: 'fire', bonusPct: 28, statusOnHit: { id: 'oiled', chance: 0.55 } }
    ),
    makeBossMythic(
      'shuten_doji_oni_mask_blade',
      'Demon Tanto',
      'Weapon',
      ['rogue'],
      'item_orn_tezcat_mirror_blade',
      b('shuten_doji_boss'),
      2.5,
      'Tamahagane assassin blade quenched in mountain hot-springs.',
      { atk: 39, mag: 12, def: 8, spd: 19, crit: 18 },
      'stat_surge',
      'Demon-Slayer Ambush',
      '+18% Crit Chance and +25% Boss Damage.',
      { critBonus: 18, bossDmgBonusPct: 25 }
    ),

    // --- Japan T9: Yamata-no-Orochi ---
    makeBossMythic(
      'orochi_kusanagi_prototype',
      'Kusanagi Shardblade',
      'Weapon',
      ['warrior', 'rogue', 'sword_dancer'],
      'item_apep_fangs_unlit_duat',
      b('yamata_orochi_boss'),
      2.0,
      'Cloud-gathering tamahagane greatsword drawn from the eighth tail of Orochi.',
      { atk: 48, mag: 20, def: 14, spd: 16, crit: 18, hpBonus: 80 },
      'skill_altering',
      'Grass-Cutter Tempest',
      'Storm & Physical attacks gain +30% damage; +16% Crit Chance.',
      { elementBonus: 'storm', bonusPct: 30, critBonus: 16 }
    ),
    makeBossMythic(
      'orochi_eight_crest_orb',
      'Orochi Jewel',
      'Off-Hand',
      ['mage', 'warden', 'shadowmancer'],
      'item_apep_mirror_ra_barge',
      b('yamata_orochi_boss'),
      2.5,
      'Eight-faceted magatama cluster radiating vermilion storm-sorcery.',
      { atk: 16, mag: 46, def: 16, spd: 16, crit: 14 },
      'skill_altering',
      'Eightfold Synergy Tide',
      'Amplifies all Elemental Synergies by +0.45x and inflicts Venom (60%).',
      { synergyBonus: 0.45, statusOnHit: { id: 'venom', chance: 0.6 } }
    ),
    makeBossMythic(
      'orochi_crimson_lacquer_armor',
      'Yamato Yoroi',
      'Armor',
      ['warrior', 'monk', 'sword_dancer'],
      'item_orn_warlord_mantle',
      b('yamata_orochi_boss'),
      2.0,
      'Crimson-lacquered dragon-scale armor impervious to caldera fire.',
      { atk: 18, mag: 18, def: 44, spd: 14, crit: 10, hpBonus: 150 },
      'stat_surge',
      'Immortal Wyrm Guard',
      'Reduces all incoming damage by 24% and +20% Boss Damage.',
      { incomingDmgReducePct: 24, bossDmgBonusPct: 20 }
    ),

    // --- Australia T9: Baiame Avatar ---
    makeBossMythic(
      'baiame_sky_father_rod',
      'Quartz Rod',
      'Weapon',
      ['mage', 'warden'],
      'item_orn_brahmanda_scepter',
      b('baiame_avatar_boss'),
      2.5,
      'Ochre-banded sky-quartz totem scepter resounding with ancient Dreamtime law.',
      { atk: 22, mag: 48, def: 16, spd: 16, crit: 15 },
      'skill_altering',
      'Songline Zenith',
      'Astral skills deal +32% damage and +0.40x Synergy detonations.',
      { elementBonus: 'astral', bonusPct: 32, synergyBonus: 0.4 }
    ),
    makeBossMythic(
      'baiame_songline_striders',
      'Songline Striders',
      'Feet',
      ['monk', 'rogue', 'sword_dancer'],
      'item_leg_feet',
      b('baiame_avatar_boss'),
      2.5,
      'Ochre-anointed ceremonial striders humming with ancestral star-tracks.',
      { atk: 22, mag: 22, def: 18, spd: 22, crit: 16, hpBonus: 65 },
      'skill_altering',
      'Songline Return Strike',
      '+18% Crit Chance and 50% chance to Stun on hit.',
      { critBonus: 18, statusOnHit: { id: 'stunned', chance: 0.5 } }
    ),
    makeBossMythic(
      'baiame_songline_shield',
      'Ochre Shield',
      'Off-Hand',
      ['warrior'],
      'item_orn_caldera_tower',
      b('baiame_avatar_boss'),
      2.5,
      'Sacred carved shield painted with concentric sky-constellation rings.',
      { atk: 20, mag: 14, def: 40, spd: 12, crit: 10, hpBonus: 130 },
      'stat_surge',
      'Sky-Father Sanctuary',
      'Reduces incoming damage by 22% and grants +28% Boss Damage.',
      { incomingDmgReducePct: 22, bossDmgBonusPct: 28 }
    ),

    // --- Australia T10: Yurlunggur ---
    makeBossMythic(
      'yurlunggur_rainbow_scales',
      'Rainbow Mantle',
      'Armor',
      ['warrior', 'mage', 'rogue', 'warden'],
      'item_apep_duat_star_shroud',
      b('yurlunggur_boss'),
      2.0,
      'Iridescent monsoon scales shed by Yurlunggur beneath the sandstone vaults of Uluru.',
      { atk: 24, mag: 32, def: 46, spd: 16, crit: 14, hpBonus: 165 },
      'stat_surge',
      'Apex Songline Ward',
      'Reduces all incoming damage by 25% and boosts Elemental Synergies by +0.40x.',
      { incomingDmgReducePct: 25, synergyBonus: 0.4 }
    ),
    makeBossMythic(
      'yurlunggur_songline_staff',
      'Songline Staff',
      'Weapon',
      ['mage', 'warden'],
      'item_orn_brahmanda_scepter',
      b('yurlunggur_boss'),
      2.5,
      'Prismatic sandstone-and-opal totem staff summoning torrential outback monsoons.',
      { atk: 24, mag: 52, def: 16, spd: 18, crit: 16 },
      'skill_altering',
      'Monsoon Awakening',
      'Water & Storm skills deal +35% damage and have a 75% chance to Drench.',
      { elementBonus: 'water', bonusPct: 35, statusOnHit: { id: 'drenched', chance: 0.75 } }
    ),
    makeBossMythic(
      'yurlunggur_uluru_fangs',
      'Uluru Twinblades',
      'Weapon',
      ['rogue', 'sword_dancer'],
      'item_talos_ichor_kris',
      b('yurlunggur_boss'),
      2.5,
      'Twin prismatic quartz-edged war-fangs echoing the Tier 10 Rainbow Serpent.',
      { atk: 50, mag: 18, def: 12, spd: 20, crit: 20, hpBonus: 90 },
      'stat_surge',
      'Serpent Apex Execution',
      '+20% Crit Chance, +30% Boss Damage, and +16% Resource siphon per attack.',
      { critBonus: 20, bossDmgBonusPct: 30, resourceOnAttack: 16 }
    ),
    makeBossMythic(
      'dracul_crimson_chalice',
      'Sanguine Chalice',
      'Off-Hand',
      ['blood_mage', 'mage'],
      'item_orn_oracle_pythia_censer',
      b('dracul_sovereign_boss'),
      2.8,
      'Gold-filigreed Wallachian chalice brimming with undying crimson essence—built for towering Max HP & Ward reserves.',
      { atk: 8, mag: 46, def: 32, spd: 14, crit: 12, hpBonus: 190, wardBonus: 185 },
      'skill_altering',
      'Carpathian Blood-Ward',
      '+30% Curse & Astral Damage, -18% Incoming DMG, and 65% chance to inflict Bleeding on hit.',
      { elementBonus: 'curse', bonusPct: 30, incomingDmgReducePct: 18, statusOnHit: { id: 'bleeding', chance: 0.65 } }
    ),
    makeBossMythic(
      'dracul_impaler_greatcoat',
      'Voivode Battleshroud',
      'Armor',
      ['blood_mage', 'warrior', 'mage'],
      'item_orn_crimson_shinobi_garb',
      b('dracul_sovereign_boss'),
      2.4,
      'Obsidian-plated scarlet mantle worn atop Carpathia’s spiked battlements; fortifies vitality & blood-wards.',
      { atk: 22, mag: 38, def: 44, spd: 16, crit: 14, hpBonus: 220, wardBonus: 170 },
      'stat_surge',
      'Immortal Blood-Covenant',
      '-22% Incoming Damage and +0.35x Synergy Detonation Multiplier.',
      { incomingDmgReducePct: 22, synergyBonus: 0.35 }
    ),
    makeBossMythic(
      'chernobog_black_sun_scepter',
      'Eclipse Scepter',
      'Weapon',
      ['blood_mage', 'mage'],
      'item_orn_brahmanda_scepter',
      b('chernobog_boss'),
      2.2,
      'Horned Ural scepter forged from pale star-iron and cursed amber, resonating with colossal HP & Ward barriers.',
      { atk: 16, mag: 58, def: 28, spd: 18, crit: 18, hpBonus: 195, wardBonus: 165 },
      'skill_altering',
      'Black-Sun Hemomancy',
      '+35% Curse Damage, +25% Boss Damage, and 75% chance to inflict Cursed.',
      { elementBonus: 'curse', bonusPct: 35, bossDmgBonusPct: 25, statusOnHit: { id: 'cursed', chance: 0.75 } }
    ),
    makeBossMythic(
      'chernobog_ural_phylactery',
      'Ural Seal',
      'Amulet',
      ['warrior', 'mage', 'rogue', 'warden', 'blood_mage'],
      'item_orn_obsidian_heart_vessel',
      b('chernobog_boss'),
      2.0,
      'Heart-shaped Ural garnet containing Chernobog’s dark winter vow; grants unmatched vitality and impenetrable Ward.',
      { atk: 22, mag: 42, def: 34, spd: 16, crit: 16, hpBonus: 210, wardBonus: 195 },
      'stat_surge',
      'Siberian Undying Aegis',
      '-20% Incoming Damage, +16% Crit Chance, and +16% Resource/Vitality flow.',
      { incomingDmgReducePct: 20, critBonus: 16, resourceOnAttack: 16 }
    ),
  ];
}

function getRarityBandForEnemy(enemy: EnemyTemplate, variantIdx: number): Exclude<LootRarity, 'Mythic'> {
  if (enemy.isBoss) {
    const bossRarities: Exclude<LootRarity, 'Mythic'>[] = ['Advanced', 'Legendary', 'Ornate', 'Legendary'];
    return bossRarities[variantIdx % bossRarities.length];
  }
  if (enemy.tier <= 2) {
    const t1: Exclude<LootRarity, 'Mythic'>[] = ['Basic', 'Standard', 'Basic', 'Advanced'];
    return t1[variantIdx % t1.length];
  }
  if (enemy.tier <= 4) {
    const t3: Exclude<LootRarity, 'Mythic'>[] = ['Standard', 'Advanced', 'Standard', 'Legendary'];
    return t3[variantIdx % t3.length];
  }
  if (enemy.tier <= 6) {
    const t5: Exclude<LootRarity, 'Mythic'>[] = ['Advanced', 'Legendary', 'Standard', 'Ornate'];
    return t5[variantIdx % t5.length];
  }
  const t7: Exclude<LootRarity, 'Mythic'>[] = ['Legendary', 'Ornate', 'Advanced', 'Ornate'];
  return t7[variantIdx % t7.length];
}

function shortenEnemyMotif(name: string): string {
  const cleaned = name.replace(/,.*$/, '').replace(/-/g, ' ').trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return 'Ancient';
  return words[words.length - 1];
}

function attachLegacyEnemySources(legacyPool: LootItemTemplate[], allEnemies: EnemyTemplate[]): LootItemTemplate[] {
  const rarityTierTarget: Record<LootRarity, number> = {
    Basic: 1,
    Standard: 3,
    Advanced: 5,
    Legendary: 7,
    Ornate: 9,
    Mythic: 9,
  };

  return legacyPool.map((item, idx) => {
    let widenedClasses: ArchetypeId[] | undefined = item.allowedClasses;
    // Mythics NEVER auto-widen to all 8 classes
    if (
      item.rarity !== 'Mythic' &&
      widenedClasses &&
      widenedClasses.includes('warrior') &&
      widenedClasses.includes('mage') &&
      widenedClasses.includes('rogue')
    ) {
      if (!widenedClasses.includes('warden')) widenedClasses = [...widenedClasses, 'warden'];
      if (!widenedClasses.includes('shadowmancer')) widenedClasses = [...widenedClasses, 'shadowmancer'];
      if (!widenedClasses.includes('monk')) widenedClasses = [...widenedClasses, 'monk'];
      if (!widenedClasses.includes('sword_dancer')) widenedClasses = [...widenedClasses, 'sword_dancer'];
      if (!widenedClasses.includes('blood_mage')) widenedClasses = [...widenedClasses, 'blood_mage'];
    } else if (
      item.rarity !== 'Mythic' &&
      widenedClasses &&
      item.slot === 'Weapon' &&
      /\b(sword|shortsword|longsword|greatsword|scimitar|khopesh|sabre|saber|tulwar|shotel|shamshir|falchion|katana|rapier|blade)\b/i.test(item.name) &&
      !widenedClasses.includes('sword_dancer')
    ) {
      widenedClasses = [...widenedClasses, 'sword_dancer'];
    }

    if (item.rarity === 'Mythic' && (item.templateId.startsWith('apep_') || item.templateId.startsWith('talos_'))) {
      let mythicMod: MythicCombatMod | undefined = item.mythicMod;
      if (item.templateId === 'apep_fangs_unlit_duat') {
        mythicMod = {
          resourceOnAttack: 12,
          statusOnHit: { id: 'cursed', chance: 0.75 },
          echoStrikeChance: 0.35,
          echoStrikeMultPct: 60,
          lifestealPct: 16,
          rogueCritDotExtendTurns: 1,
        };
      } else if (item.templateId === 'apep_mirror_ra_barge') {
        mythicMod = {
          synergyBonus: 0.35,
          elementBonus: 'astral',
          bonusPct: 22,
          freeSkillChance: 0.3,
          echoStrikeChance: 0.25,
          echoStrikeMultPct: 55,
          mageKeepSynergyPrimer: true,
        };
      } else if (item.templateId === 'apep_duat_star_shroud') {
        mythicMod = {
          synergyBonus: 0.25,
          incomingDmgReducePct: 14,
          wardRegenPct: 15,
          freeSkillChance: 0.25,
          mageManaSurgeScalingPct: 35,
        };
      } else if (item.templateId === 'apep_crown_horizon_eater') {
        mythicMod = {
          bossDmgBonusPct: 25,
          wardPiercePct: 50,
          wardRegenPct: 12,
          warriorPoiseOverflowCritBonus: 20,
        };
      } else if (item.templateId === 'talos_ichor_kris') {
        mythicMod = {
          critBonus: 14,
          synergyBonus: 0.25,
          statusOnHit: { id: 'bleeding', chance: 0.65 },
          echoStrikeChance: 0.35,
          echoStrikeMultPct: 60,
          rogueCritDotExtendTurns: 2,
        };
      } else if (item.templateId === 'talos_ankle_seal') {
        mythicMod = {
          synergyBonus: 0.3,
          statusOnHit: { id: 'burning', chance: 0.45 },
          thornsReflectPct: 35,
          lifestealPct: 14,
          revenantBloodFrenzyMaxPct: 35,
        };
      } else if (item.templateId === 'talos_brass_carapace') {
        mythicMod = {
          incomingDmgReducePct: 20,
          cheatDeathWardPct: 55,
          thornsReflectPct: 30,
          warriorArmorToAtkPct: 35,
          warriorGuardCounterPct: 75,
        };
      }
      const { bossDropOnly: _removedBossDrop, ...cleanItem } = item;
      return {
        ...cleanItem,
        allowedClasses: widenedClasses,
        biome: 'mediterranean',
        mythicMod,
      };
    }

    const targetTier = rarityTierTarget[item.rarity];
    const matching = allEnemies.filter((e) => !e.isBoss && Math.abs(e.tier - targetTier) <= 1);
    const pool = matching.length > 0 ? matching : allEnemies;
    const primary = pool[(idx * 7) % pool.length];
    const secondary = pool[(idx * 7 + 11) % pool.length];
    const srcIds = primary.id === secondary.id ? [primary.id] : [primary.id, secondary.id];

    return {
      ...item,
      allowedClasses: widenedClasses,
      biome: primary.biome,
      sourceEnemyIds: srcIds,
    };
  });
}

export interface BuiltLootCatalog {
  equipmentPool: LootItemTemplate[];
  mobLootTables: Record<string, string[]>;
  classCounts: Record<ArchetypeId, number>;
}

export function buildRevisedLootCatalog(legacyPool: LootItemTemplate[]): BuiltLootCatalog {
  const allEnemies = Object.values(ENEMY_BESTIARY);
  const annotatedLegacy = attachLegacyEnemySources(legacyPool, allEnemies);
  const newBossMythics = buildAllNewBossMythics();

  const pool: LootItemTemplate[] = [...annotatedLegacy, ...newBossMythics];

  // Order enemies so bosses and higher-rank foes come first for variant distribution
  const orderedEnemies = [...allEnemies].sort((a, b) => {
    if (a.isBoss !== b.isBoss) return a.isBoss ? -1 : 1;
    if (b.tier !== a.tier) return b.tier - a.tier;
    return a.id.localeCompare(b.id);
  });

  const remainingToGenerate = Math.max(0, TARGET_TOTAL_LOOT_ITEMS - pool.length);

  const suffixMap: Record<ElementType, string> = {
    fire: 'Ember',
    water: 'Monsoon',
    storm: 'Tempest',
    earth: 'Basalt',
    wind: 'Zephyr',
    blood: 'Sanguine',
    physical: 'Iron',
    curse: 'Cursed',
    astral: 'Astral',
  };

  for (let idx = 0; idx < remainingToGenerate; idx++) {
    const cls = CLASSES[idx % CLASSES.length];
    const classSeq = Math.floor(idx / CLASSES.length);
    const enemy = orderedEnemies[classSeq % orderedEnemies.length];
    const variantIdx = Math.floor(classSeq / orderedEnemies.length);
    const slotOffset =
      cls === 'mage'
        ? 2
        : cls === 'rogue'
          ? 4
          : cls === 'warden'
            ? 6
            : cls === 'shadowmancer'
              ? 5
              : cls === 'sword_dancer'
                ? 1
                : 0;
    const slot = SLOTS[(classSeq + variantIdx * 3 + slotOffset) % SLOTS.length];
    const rarity = getRarityBandForEnemy(enemy, variantIdx + (idx % 2));
    const craft = BIOME_CRAFT_ORIGIN[enemy.biome];
    const adj = craft.craftAdj[(classSeq + variantIdx) % craft.craftAdj.length];
    const motif = shortenEnemyMotif(enemy.name);

    const crossClassRangedRoll =
      slot === 'Weapon' &&
      (cls === 'warrior' || cls === 'warden' || cls === 'sword_dancer' || cls === 'shadowmancer') &&
      (classSeq + variantIdx) % 5 === 4;
    const crossClassQuiverRoll =
      slot === 'Off-Hand' &&
      (cls === 'warrior' || cls === 'warden' || cls === 'sword_dancer') &&
      (classSeq + variantIdx) % 6 === 5;

    const nounList = crossClassRangedRoll
      ? ['Bow', 'Recurve', 'Longbow', 'Crossbow', 'Arbalest']
      : crossClassQuiverRoll
        ? ['Quiver']
        : SLOT_NOUNS[slot][cls];
    const noun = nounList[(classSeq + variantIdx * 2) % nounList.length];
    const lowerNoun = noun.toLowerCase();
    const isCrossbow =
      slot === 'Weapon' &&
      (lowerNoun.includes('crossbow') || lowerNoun.includes('arbalest') || lowerNoun.includes('ballista'));
    const isBow = slot === 'Weapon' && !isCrossbow && (lowerNoun.includes('bow') || lowerNoun === 'recurve');
    const isWand = slot === 'Weapon' && lowerNoun.includes('wand');
    const isScythe = slot === 'Weapon' && lowerNoun.includes('scythe');
    const isQuiver = slot === 'Off-Hand' && lowerNoun.includes('quiver');

    const WAND_ICON_MAP: Record<Exclude<LootRarity, 'Mythic'>, SpriteKey> = {
      Basic: 'item_basic_cedar_wand',
      Standard: 'item_std_lapis_wand',
      Advanced: 'item_adv_astral_wand',
      Legendary: 'item_leg_amethyst_wand',
      Ornate: 'item_orn_solar_wand',
    };
    const BOW_ICON_MAP: Record<Exclude<LootRarity, 'Mythic'>, SpriteKey> = {
      Basic: 'item_basic_hunter_bow',
      Standard: 'item_std_recurve_bow',
      Advanced: 'item_adv_composite_bow',
      Legendary: 'item_leg_shadow_warbow',
      Ornate: 'item_orn_astral_runebow',
    };
    const CROSSBOW_ICON_MAP: Record<Exclude<LootRarity, 'Mythic'>, SpriteKey> = {
      Basic: 'item_basic_light_crossbow',
      Standard: 'item_std_iron_crossbow',
      Advanced: 'item_adv_siege_arbalest',
      Legendary: 'item_leg_repeating_crossbow',
      Ornate: 'item_orn_astral_crossbow',
    };
    const SCYTHE_ICON_MAP: Record<Exclude<LootRarity, 'Mythic'>, SpriteKey> = {
      Basic: 'item_basic_iron_scythe',
      Standard: 'item_std_crimson_scythe',
      Advanced: 'item_adv_sanguine_scythe',
      Legendary: 'item_leg_stygian_scythe',
      Ornate: 'item_orn_harbinger_scythe',
    };
    const QUIVER_ICON_MAP: Record<Exclude<LootRarity, 'Mythic'>, SpriteKey> = {
      Basic: 'item_basic_leather_quiver',
      Standard: 'item_std_barbed_quiver',
      Advanced: 'item_adv_venom_quiver',
      Legendary: 'item_leg_gilded_quiver',
      Ornate: 'item_orn_astral_quiver',
    };
    const STAFF_ICON_MAP: Record<Exclude<LootRarity, 'Mythic'>, SpriteKey> = {
      Basic: 'item_greece_keraunos_staff',
      Standard: 'item_greece_keraunos_staff',
      Advanced: 'item_adv_agni_censer_staff',
      Legendary: 'item_leg_babylon_grimoire_staff',
      Ornate: 'item_orn_brahmanda_scepter',
    };
    const SPEAR_ICON_MAP: Record<Exclude<LootRarity, 'Mythic'>, SpriteKey> = {
      Basic: 'item_adv_vajra_spear',
      Standard: 'item_adv_vajra_spear',
      Advanced: 'item_raid_leek_lance',
      Legendary: 'item_weapon_firepike',
      Ornate: 'item_weapon_firepike',
    };
    const AXE_ICON_MAP: Record<Exclude<LootRarity, 'Mythic'>, SpriteKey> = {
      Basic: 'item_std_bronze_cleaver',
      Standard: 'item_std_bronze_cleaver',
      Advanced: 'item_leg_marduk_cleaver',
      Legendary: 'item_leg_marduk_cleaver',
      Ornate: 'item_orn_crimson_labrys',
    };
    const DAGGER_ICON_MAP: Record<Exclude<LootRarity, 'Mythic'>, SpriteKey> = {
      Basic: 'item_basic_flint_dirk',
      Standard: 'item_adv_serpent_kukri',
      Advanced: 'item_adv_serpent_kukri',
      Legendary: 'item_leg_xibalba_twin_fangs',
      Ornate: 'item_orn_tezcat_mirror_blade',
    };
    const SWORD_ICON_MAP: Record<Exclude<LootRarity, 'Mythic'>, SpriteKey> = {
      Basic: 'item_basic_copper_khopesh',
      Standard: 'item_std_obsidian_macana',
      Advanced: 'item_greece_kopis',
      Legendary: 'item_greece_kopis',
      Ornate: 'item_greece_kopis',
    };
    const BUCKLER_ICON_MAP: Record<Exclude<LootRarity, 'Mythic'>, SpriteKey> = {
      Basic: 'item_basic_reed_buckler',
      Standard: 'item_std_hoplon_rim',
      Advanced: 'item_adv_obsidian_buckler',
      Legendary: 'item_leg_phalanx_mirror',
      Ornate: 'item_adv_obsidian_buckler',
    };
    const TOWER_SHIELD_ICON_MAP: Record<Exclude<LootRarity, 'Mythic'>, SpriteKey> = {
      Basic: 'item_adv_bullhorn_shield',
      Standard: 'item_rome_eagle_scutum',
      Advanced: 'item_leg_phalanx_mirror',
      Legendary: 'item_raid_iron_grate_bulwark',
      Ornate: 'item_orn_caldera_tower',
    };
    const TOME_ICON_MAP: Record<Exclude<LootRarity, 'Mythic'>, SpriteKey> = {
      Basic: 'item_basic_clay_tablet_focus',
      Standard: 'item_std_monsoon_tome',
      Advanced: 'item_std_monsoon_tome',
      Legendary: 'item_leg_feathered_encyclopaedia',
      Ornate: 'item_leg_feathered_encyclopaedia',
    };
    const ORB_ICON_MAP: Record<Exclude<LootRarity, 'Mythic'>, SpriteKey> = {
      Basic: 'item_adv_astrologer_orb',
      Standard: 'item_adv_astrologer_orb',
      Advanced: 'item_leg_veda_yantra_wheel',
      Legendary: 'item_raid_pendragon_focus',
      Ornate: 'item_apep_mirror_ra_barge',
    };
    const CHALICE_ICON_MAP: Record<Exclude<LootRarity, 'Mythic'>, SpriteKey> = {
      Basic: 'item_adv_soma_chalice',
      Standard: 'item_adv_soma_chalice',
      Advanced: 'item_orn_oracle_pythia_censer',
      Legendary: 'item_orn_oracle_pythia_censer',
      Ornate: 'item_orn_oracle_pythia_censer',
    };
    const KATAR_ICON_MAP: Record<Exclude<LootRarity, 'Mythic'>, SpriteKey> = {
      Basic: 'item_std_parrying_katar',
      Standard: 'item_std_parrying_katar',
      Advanced: 'item_leg_smoke_gauntlet',
      Legendary: 'item_leg_smoke_gauntlet',
      Ornate: 'item_orn_scorpion_stiletto',
    };

    const resolveNounMatchedIcon = (): SpriteKey => {
      if (slot === 'Weapon') {
        if (isWand || /\b(wand|rod|spellwand)\b/.test(lowerNoun)) return WAND_ICON_MAP[rarity];
        if (isCrossbow) return CROSSBOW_ICON_MAP[rarity];
        if (isBow) return BOW_ICON_MAP[rarity];
        if (isScythe) return SCYTHE_ICON_MAP[rarity];
        if (/\b(quarterstaff|bostaff|staff|crook|scepter)\b/.test(lowerNoun)) return STAFF_ICON_MAP[rarity];
        if (/\b(spear|broadspear|halberd|glaive)\b/.test(lowerNoun)) return SPEAR_ICON_MAP[rarity];
        if (/\b(cleaver)\b/.test(lowerNoun) || lowerNoun.includes('axe')) return AXE_ICON_MAP[rarity];
        if (/\b(kris|athame|fang|dirk|seax)\b/.test(lowerNoun)) return DAGGER_ICON_MAP[rarity];
        if (/\b(cestus)\b/.test(lowerNoun)) return KATAR_ICON_MAP[rarity];
        if (/\b(baton)\b/.test(lowerNoun)) return 'item_raid_royal_oak_club';
        if (/\b(khopesh|greatsword|scimitar|shamshir|sabre|tulwar|runeblade|wraithblade)\b/.test(lowerNoun)) {
          return SWORD_ICON_MAP[rarity];
        }
      } else if (slot === 'Off-Hand') {
        if (isQuiver) return QUIVER_ICON_MAP[rarity];
        if (lowerNoun.includes('horn')) return 'item_skald_warhorn';
        if (/\b(war-drum|disc)\b/.test(lowerNoun)) return 'item_leg_veda_yantra_wheel';
        if (/\b(buckler|targe|hoplon)\b/.test(lowerNoun)) return BUCKLER_ICON_MAP[rarity];
        if (/\b(tower|aegis|shield|banner-shield)\b/.test(lowerNoun)) return TOWER_SHIELD_ICON_MAP[rarity];
        if (/\b(folio|tablet|grimoire)\b/.test(lowerNoun)) return TOME_ICON_MAP[rarity];
        if (/\b(orb|focus|phylactery)\b/.test(lowerNoun)) return ORB_ICON_MAP[rarity];
        if (/\b(katar|bracer)\b/.test(lowerNoun)) return KATAR_ICON_MAP[rarity];
        if (/\b(beads|seal)\b/.test(lowerNoun)) return rarity === 'Basic' ? 'item_basic_clay_seal' : 'item_std_carnelian_beads';
        if (/\b(chalice|censer|blood-vessel|phial|reliquary|lantern|effigy|fetish|bell|chime)\b/.test(lowerNoun)) {
          return CHALICE_ICON_MAP[rarity];
        }
        if (/\b(fan)\b/.test(lowerNoun)) return 'chakra_kurukshetra';
      } else if (slot === 'Amulet') {
        if (/\b(astrolabe|disc|pendulum|song-stone)\b/.test(lowerNoun)) {
          return rarity === 'Ornate' ? 'item_talos_ankle_seal' : 'item_adv_stepwell_astrolabe';
        }
        if (/\b(seal|signet|oath-ring|chalice-seal|medallion)\b/.test(lowerNoun) || lowerNoun.includes('seal')) {
          return rarity === 'Basic' ? 'item_basic_clay_seal' : rarity === 'Standard' ? 'item_basic_clay_seal' : 'item_leg_jade_seal_haojing';
        }
        if (/\b(scarab|bloodstone|heartstone|phial)\b/.test(lowerNoun)) {
          return rarity === 'Ornate' ? 'item_orn_obsidian_heart_vessel' : 'item_std_lapis_scarab';
        }
      }
      return ICON_BY_SLOT_CLASS_RARITY[slot][cls][rarity];
    };

    const icon = resolveNounMatchedIcon();
    const templateId = `mob_${enemy.id}_${cls}_${variantIdx}_${slot.toLowerCase().replace('-', '')}_${idx}`;

    const elemTag = suffixMap[enemy.signatureSkill.element];
    const prefix =
      variantIdx % 3 === 0
        ? adj
        : variantIdx % 3 === 1
          ? motif
          : elemTag;
    const safePrefix = prefix.toLowerCase() === lowerNoun ? adj : prefix;
    const itemName = `${safePrefix} ${noun}`;

    const lore = isWand
      ? `${enemy.isBoss ? 'Trophy' : 'Salvaged'} 1H wand taken from ${enemy.name} in ${BIOMES[enemy.biome].countryLabel}; channels pure Magic while leaving your Off-Hand free for a Focus, Orb, or Tome.`
      : isCrossbow
        ? `${enemy.isBoss ? 'Trophy' : 'Salvaged'} 2H crossbow taken from ${enemy.name} in ${BIOMES[enemy.biome].countryLabel}; fires DoT-reactive Bolts without needing a quiver.`
        : isBow
          ? `${enemy.isBoss ? 'Trophy' : 'Salvaged'} 1H bow taken from ${enemy.name} in ${BIOMES[enemy.biome].countryLabel}; designed to pair with an Off-Hand quiver.`
          : isQuiver
            ? `${enemy.isBoss ? 'Trophy' : 'Salvaged'} Off-Hand quiver taken from ${enemy.name} in ${BIOMES[enemy.biome].countryLabel}; empowers 1H Bow volleys.`
            : `${enemy.isBoss ? 'Trophy' : 'Salvaged'} ${slot.toLowerCase()} taken from ${enemy.name} in ${BIOMES[enemy.biome].countryLabel}; ${craft.smithingLore}.`;
    const weaponHandedness: WeaponHandedness | undefined =
      slot === 'Weapon'
        ? isWand
          ? 'one_handed'
          : isCrossbow || TWO_HANDED_WEAPON_NOUNS.has(noun)
            ? 'two_handed'
            : 'one_handed'
        : undefined;
    const isQuarterstaff =
      slot === 'Weapon' &&
      (lowerNoun.includes('quarterstaff') || lowerNoun.includes('bostaff'));
    const weaponType = isWand
      ? ('wand' as const)
      : isQuarterstaff
        ? ('quarterstaff' as const)
        : isCrossbow
          ? ('crossbow' as const)
          : isBow
            ? ('bow' as const)
            : isQuiver
              ? ('quiver' as const)
              : undefined;
    const allowedClasses: ArchetypeId[] =
      isWand
        ? Array.from(new Set<ArchetypeId>([cls, 'mage', 'blood_mage', 'shadowmancer', 'warden']))
        : isBow || isQuiver
          ? Array.from(new Set<ArchetypeId>([cls, 'rogue', 'warrior', 'warden', 'sword_dancer']))
          : isCrossbow
            ? Array.from(new Set<ArchetypeId>([cls, 'rogue', 'warrior', 'warden', 'sword_dancer', 'shadowmancer']))
            : [cls];

    const rawBaseStats = makeSlotStats(slot, cls, rarity, classSeq + variantIdx, weaponHandedness);
    const isCasterStaffOrWandNoun =
      slot === 'Weapon' &&
      !isQuarterstaff &&
      (isWand || /\b(staff|greatstaff|stave|rod|scepter|cane|crook)\b/.test(lowerNoun));
    const isPhysicalWeaponNoun =
      slot === 'Weapon' &&
      (isBow ||
        isCrossbow ||
        /\b(sword|shortsword|longsword|greatsword|scimitar|khopesh|kopis|sabre|saber|tulwar|shotel|shamshir|falchion|katana|rapier|claymore|estoc|blade|blades|runeblade|wraithblade|bloodblade|dagger|dirk|kris|kukri|athame|fang|stiletto|knife|lancet)\b/.test(
          lowerNoun
        ));
    const isolatedBaseStats: LootStatTemplate = isCasterStaffOrWandNoun
      ? {
          ...rawBaseStats,
          atk: 0,
          mag: Math.max(1, rawBaseStats.mag + Math.round(rawBaseStats.atk * 0.35)),
        }
      : isPhysicalWeaponNoun
        ? {
            ...rawBaseStats,
            atk: Math.max(1, rawBaseStats.atk + Math.round(rawBaseStats.mag * 0.35)),
            mag: 0,
          }
        : rawBaseStats;

    pool.push({
      templateId,
      name: itemName,
      slot,
      ...(weaponHandedness ? { weaponHandedness } : {}),
      ...(weaponType ? { weaponType } : {}),
      rarity,
      minTier: Math.max(1, Math.min(10, enemy.tier)),
      allowedClasses,
      icon,
      lore,
      baseStats: isolatedBaseStats,
      biome: enemy.biome,
      sourceEnemyIds: [enemy.id],
    });
  }

  // Build fast MOB_LOOT_TABLES index (enemyId -> templateId[])
  const mobLootTables: Record<string, string[]> = {};
  for (const enemy of allEnemies) {
    mobLootTables[enemy.id] = [];
  }
  for (const item of pool) {
    for (const enemyId of item.sourceEnemyIds ?? []) {
      if (!mobLootTables[enemyId]) mobLootTables[enemyId] = [];
      mobLootTables[enemyId].push(item.templateId);
    }
  }

  const classCounts: Record<ArchetypeId, number> = {
    warrior: pool.filter((item) => !item.allowedClasses || item.allowedClasses.includes('warrior')).length,
    mage: pool.filter((item) => !item.allowedClasses || item.allowedClasses.includes('mage')).length,
    rogue: pool.filter((item) => !item.allowedClasses || item.allowedClasses.includes('rogue')).length,
    warden: pool.filter((item) => !item.allowedClasses || item.allowedClasses.includes('warden')).length,
    shadowmancer: pool.filter((item) => !item.allowedClasses || item.allowedClasses.includes('shadowmancer')).length,
    monk: pool.filter((item) => !item.allowedClasses || item.allowedClasses.includes('monk')).length,
    sword_dancer: pool.filter((item) => !item.allowedClasses || item.allowedClasses.includes('sword_dancer')).length,
    blood_mage: pool.length,
    exorcist: pool.filter((item) => !item.allowedClasses || item.allowedClasses.includes('exorcist')).length,
    skald: pool.length,
  };

  return {
    equipmentPool: pool,
    mobLootTables,
    classCounts,
  };
}
