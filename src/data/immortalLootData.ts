import { ArchetypeId } from './classData';
import {
  IMMORTAL_ENCOUNTERS,
  ImmortalId,
} from './realmImmortalData';
import {
  ClassAscensionId,
  ConsumableDrops,
  EquipmentSlot,
  LootItemInstance,
  LootItemTemplate,
  LootRarity,
  MythicCombatMod,
  WeaponHandedness,
} from '../types/game';
import { SpriteKey } from '../utils/pixelSprites';
import {
  getSalvageMaterialsForBiome,
  rollRarityRollPct,
  type SalvageMaterialId,
} from './forgeEndgameData';
import { rollProceduralAffixesForItem } from './affixCraftingData';
import { rollSpellCraftPartDrops } from './spellCraftingData';

interface ImmortalLootSeed {
  immortalId: ImmortalId;
  prefix: string;
  ultra: {
    name: string;
    slot: EquipmentSlot;
    icon: SpriteKey;
    weaponHandedness?: WeaponHandedness;
    weaponType?: 'wand' | 'quarterstaff' | 'bow' | 'crossbow' | 'quiver';
    stats: { atk: number; mag: number; def: number; spd: number; crit: number; hpBonus: number; wardBonus: number; resBonus: number };
    perk: string;
    mythicMod: MythicCombatMod;
    lore: string;
  };
  mythics: Array<{
    name: string;
    slot: EquipmentSlot;
    icon: SpriteKey;
    weaponHandedness?: WeaponHandedness;
    weaponType?: 'wand' | 'quarterstaff' | 'bow' | 'crossbow' | 'quiver';
    stats: { atk: number; mag: number; def: number; spd: number; crit: number; hpBonus: number; wardBonus: number; resBonus: number };
    perk: string;
    mythicMod: MythicCombatMod;
    lore: string;
  }>;
  normalGear: Array<{
    name: string;
    slot: EquipmentSlot;
    rarity: LootRarity;
    icon: SpriteKey;
    weaponHandedness?: WeaponHandedness;
    weaponType?: 'wand' | 'quarterstaff' | 'bow' | 'crossbow' | 'quiver';
    stats: { atk: number; mag: number; def: number; spd: number; crit: number; hpBonus: number; wardBonus: number };
    lore: string;
  }>;
}

const IMMORTAL_LOOT_SEEDS: ImmortalLootSeed[] = [
  {
    immortalId: 'immortal_poseidon',
    prefix: 'poseidon',
    ultra: {
      name: 'Trident of Poseidon (Triaina)',
      slot: 'Weapon',
      icon: 'item_raid_leek_lance',
      weaponHandedness: 'two_handed',
      stats: { atk: 60, mag: 62, def: 26, spd: 28, crit: 22, hpBonus: 265, wardBonus: 185, resBonus: 17 },
      perk: 'Earth-Shaker’s Triaina: Water & Storm attacks ignore 45% DEF, gain +45% Power, +40% Echo Strike, and +20% Ward regen.',
      mythicMod: { elementBonus: 'water', bonusPct: 45, wardPiercePct: 45, wardRegenPct: 20, echoStrikeChance: 0.4, echoStrikeMultPct: 75, bossDmgBonusPct: 35, critBonus: 18 },
      lore: 'The legendary three-pronged orichalcum trident forged by the Cyclopes for Poseidon, Lord of the Seas and Atlantis.',
    },
    mythics: [
      {
        name: 'Crown of Sunken Atlantis',
        slot: 'Helmet',
        icon: 'item_crown_t10_pendragon_crown',
        stats: { atk: 24, mag: 32, def: 28, spd: 14, crit: 9, hpBonus: 145, wardBonus: 110, resBonus: 10 },
        perk: 'Tidal Aegis: +25% Water & Storm power, +25% Resistance, and +18% Ward Shield capacity.',
        mythicMod: { elementBonus: 'water', bonusPct: 25, resistancePct: 25, wardShieldPct: 18, wardRegenPct: 12 },
        lore: 'Bioluminescent sea-gold diadem once worn above the white marble aqueducts of Atlantis.',
      },
      {
        name: 'Orichalcum Leviathan Cuirass',
        slot: 'Armor',
        icon: 'item_orn_demiurge_raiment',
        stats: { atk: 20, mag: 26, def: 38, spd: 10, crit: 7, hpBonus: 210, wardBonus: 120, resBonus: 12 },
        perk: 'Coral Bastion: Reflects 18% damage taken and reduces incoming damage by 14%.',
        mythicMod: { elementBonus: 'water', bonusPct: 18, thornsReflectPct: 18, incomingDmgReducePct: 14, wardShieldPct: 22 },
        lore: 'Sea-king breastplate plated in living glowing coral and gilded Atlantean bronze.',
      },
      {
        name: 'Heart of the Bioluminescent Trench',
        slot: 'Amulet',
        icon: 'item_orn_obsidian_heart_vessel',
        stats: { atk: 26, mag: 30, def: 16, spd: 18, crit: 11, hpBonus: 130, wardBonus: 90, resBonus: 11 },
        perk: 'Riptide Surge: +26% Multi-hit Echo (55% dmg) and +14 Resource on hit.',
        mythicMod: { elementBonus: 'water', bonusPct: 24, echoStrikeChance: 0.28, echoStrikeMultPct: 55, resourceOnAttack: 14, synergyBonus: 0.24 },
        lore: 'Pulsing abyssal-teal orb suspended in an orichalcum filigree cage.',
      },
    ],
    normalGear: [
      { name: 'Abyssal Hoplite Spear', slot: 'Weapon', rarity: 'Ornate', icon: 'item_raid_leek_lance', weaponHandedness: 'one_handed', stats: { atk: 26, mag: 14, def: 8, spd: 12, crit: 6, hpBonus: 65, wardBonus: 30 }, lore: 'Coral-barbed spear carried by Atlantis’s sunken vanguard.' },
      { name: 'Orichalcum Aqueduct Shield', slot: 'Off-Hand', rarity: 'Legendary', icon: 'item_orn_caldera_tower', stats: { atk: 6, mag: 12, def: 24, spd: 5, crit: 3, hpBonus: 85, wardBonus: 68 }, lore: 'Engraved sea-gold buckler recovered from fractured marble colonnades.' },
      { name: 'Tide-Caller Greaves', slot: 'Legs', rarity: 'Advanced', icon: 'item_orn_legs', stats: { atk: 10, mag: 14, def: 16, spd: 11, crit: 4, hpBonus: 55, wardBonus: 28 }, lore: 'Salt-cured greaves stitched with luminous kelp threads.' },
      { name: 'Coral-Bound Waders', slot: 'Feet', rarity: 'Standard', icon: 'item_orn_feet', stats: { atk: 6, mag: 8, def: 10, spd: 14, crit: 4, hpBonus: 35, wardBonus: 20 }, lore: 'Swift abyssal boots allowing sure footing across sunken tiles.' },
    ],
  },
  {
    immortalId: 'immortal_odin',
    prefix: 'odin',
    ultra: {
      name: 'Gungnir, Spear of the All-Father',
      slot: 'Weapon',
      icon: 'item_adv_vajra_spear',
      weaponHandedness: 'two_handed',
      stats: { atk: 64, mag: 58, def: 24, spd: 30, crit: 26, hpBonus: 255, wardBonus: 175, resBonus: 17 },
      perk: 'All-Father’s Omen: Strikes pierce 55% Ward & DEF, gain +24% Crit, +45% Astral/Storm DMG, and 45% Echo Strike.',
      mythicMod: { elementBonus: 'astral', bonusPct: 45, wardPiercePct: 55, critBonus: 24, echoStrikeChance: 0.45, echoStrikeMultPct: 80, bossDmgBonusPct: 38, freeSkillChance: 0.25 },
      lore: 'Odin’s runed ash-spear forged by the Sons of Ivaldi; sworn oaths bind to its point and it never misses its mark.',
    },
    mythics: [
      {
        name: 'Eyepatch of Mímir’s Well',
        slot: 'Helmet',
        icon: 'item_crown_duelist_astral_tiara',
        stats: { atk: 24, mag: 34, def: 22, spd: 16, crit: 11, hpBonus: 135, wardBonus: 105, resBonus: 11 },
        perk: 'Runic Foresight: +28% Astral & Storm damage and +14% Crit Chance.',
        mythicMod: { elementBonus: 'astral', bonusPct: 28, critBonus: 14, wardPiercePct: 20 },
        lore: 'Midnight silver-stitched brow-band humming with elder futhark prophecy.',
      },
      {
        name: 'Huginn & Muninn Mantle',
        slot: 'Armor',
        icon: 'item_leg_duat_star_mantle',
        stats: { atk: 26, mag: 26, def: 32, spd: 16, crit: 8, hpBonus: 195, wardBonus: 115, resBonus: 12 },
        perk: 'Twin-Raven Counsel: 24% Free Skill Cast, +22% Power, and -14% Incoming Damage.',
        mythicMod: { elementBonus: 'storm', bonusPct: 22, freeSkillChance: 0.24, incomingDmgReducePct: 14, wardRegenPct: 14 },
        lore: 'Feather-trimmed cloak woven from Valhalla twilight and storm-gold thread.',
      },
      {
        name: 'Draupnir Infinite Torc',
        slot: 'Amulet',
        icon: 'item_leg_jade_seal_haojing',
        stats: { atk: 28, mag: 28, def: 18, spd: 18, crit: 10, hpBonus: 140, wardBonus: 95, resBonus: 10 },
        perk: 'Nine-Fold Echo: 32% Echo Strike (65% dmg) and +24% Synergy Bonus.',
        mythicMod: { elementBonus: 'astral', bonusPct: 20, echoStrikeChance: 0.32, echoStrikeMultPct: 65, synergyBonus: 0.24, resourceOnAttack: 12 },
        lore: 'Self-multiplying golden arm-ring forged for the King of Asgard.',
      },
    ],
    normalGear: [
      { name: 'Einherjar Valkyrie Plate', slot: 'Armor', rarity: 'Ornate', icon: 'item_orn_warlord_mantle', stats: { atk: 16, mag: 12, def: 28, spd: 8, crit: 5, hpBonus: 95, wardBonus: 55 }, lore: 'Gilded hall-armor forged for warriors chosen for Valhalla.' },
      { name: 'Raven-Feather Round Shield', slot: 'Off-Hand', rarity: 'Legendary', icon: 'item_rome_eagle_scutum', stats: { atk: 12, mag: 10, def: 22, spd: 10, crit: 4, hpBonus: 72, wardBonus: 58 }, lore: 'Ashwood buckler painted with twin black ravens.' },
      { name: 'Sleipnir Stride Greaves', slot: 'Feet', rarity: 'Advanced', icon: 'item_raid_chalk_treads', stats: { atk: 8, mag: 8, def: 12, spd: 18, crit: 6, hpBonus: 42, wardBonus: 24 }, lore: 'Rune-winged boots granting brisk fjord footing.' },
      { name: 'Skald’s Runic Kilt', slot: 'Legs', rarity: 'Standard', icon: 'item_orn_legs', stats: { atk: 10, mag: 10, def: 14, spd: 8, crit: 4, hpBonus: 50, wardBonus: 20 }, lore: 'Iron-ringed war-chausses engraved with victory runes.' },
    ],
  },
  {
    immortalId: 'raid_beelzebub',
    prefix: 'beelzebub',
    ultra: {
      name: 'Crown of the Lord of Flies',
      slot: 'Helmet',
      icon: 'item_apep_crown_horizon_eater',
      stats: { atk: 54, mag: 56, def: 42, spd: 28, crit: 22, hpBonus: 315, wardBonus: 235, resBonus: 18 },
      perk: 'Baal-Zebub Sovereign: +45% Curse & Fire DMG, 75% Burning/Curse proc, 20% Lifesteal, and 42% Echo Strike.',
      mythicMod: { elementBonus: 'curse', bonusPct: 45, lifestealPct: 20, statusOnHit: { id: 'burning', chance: 0.75 }, echoStrikeChance: 0.42, echoStrikeMultPct: 75, wardPiercePct: 45, bossDmgBonusPct: 35 },
      lore: 'Ancient brimstone diadem of Ekron’s Prince of Demons, wreathed in ember-gold obsidian wings and swarming locusts.',
    },
    mythics: [
      {
        name: 'Mandible Crown of Plague',
        slot: 'Helmet',
        icon: 'item_apep_crown_horizon_eater',
        stats: { atk: 28, mag: 30, def: 24, spd: 14, crit: 10, hpBonus: 145, wardBonus: 100, resBonus: 11 },
        perk: 'Corruption Swarm: +30% Curse & DoT power and 55% Venom on hit.',
        mythicMod: { elementBonus: 'curse', bonusPct: 30, statusOnHit: { id: 'venom', chance: 0.55 }, synergyBonus: 0.25 },
        lore: 'Obsidian insectoid helm dripping green-gold ichor.',
      },
      {
        name: 'Seventh-Pit Scepter',
        slot: 'Weapon',
        icon: 'item_orn_brahmanda_scepter',
        weaponHandedness: 'one_handed',
        stats: { atk: 34, mag: 38, def: 12, spd: 16, crit: 10, hpBonus: 110, wardBonus: 75, resBonus: 9 },
        perk: 'Hellfire Pierce: +32% Fire/Curse DMG and pierces 35% Ward & Shield Gates.',
        mythicMod: { elementBonus: 'fire', bonusPct: 32, wardPiercePct: 35, bossDmgBonusPct: 22 },
        lore: 'Molten iron rod crowned with a buzzing amber swarm-orb.',
      },
      {
        name: 'Chitinous Thorn-Buckler',
        slot: 'Off-Hand',
        icon: 'item_orn_caldera_tower',
        stats: { atk: 14, mag: 20, def: 36, spd: 10, crit: 6, hpBonus: 175, wardBonus: 135, resBonus: 12 },
        perk: 'Swarm Reflect: Reflects 24% incoming damage and boosts Ward Shield by 28%.',
        mythicMod: { elementBonus: 'curse', bonusPct: 18, thornsReflectPct: 24, wardShieldPct: 28, incomingDmgReducePct: 14 },
        lore: 'Living locust-shell shield that buzzes angrily upon impact.',
      },
    ],
    normalGear: [
      { name: 'Hellfire Locust Blade', slot: 'Weapon', rarity: 'Ornate', icon: 'item_orn_scorpion_stiletto', weaponHandedness: 'one_handed', stats: { atk: 28, mag: 20, def: 6, spd: 14, crit: 7, hpBonus: 55, wardBonus: 22 }, lore: 'Serrated crimson fang forged in Australia’s infernal fissure.' },
      { name: 'Sulfur-Dross Greaves', slot: 'Legs', rarity: 'Legendary', icon: 'item_orn_legs', stats: { atk: 12, mag: 14, def: 20, spd: 10, crit: 5, hpBonus: 78, wardBonus: 36 }, lore: 'Ashen iron leg-plates tempered in brimstone vents.' },
      { name: 'Pit-Walker Boots', slot: 'Feet', rarity: 'Advanced', icon: 'item_orn_feet', stats: { atk: 9, mag: 9, def: 13, spd: 15, crit: 5, hpBonus: 44, wardBonus: 24 }, lore: 'Cinder-proof boots worn along obsidian bridges.' },
      { name: 'Ashen Amber Phylactery', slot: 'Amulet', rarity: 'Standard', icon: 'item_std_carnelian_beads', stats: { atk: 8, mag: 12, def: 8, spd: 8, crit: 4, hpBonus: 48, wardBonus: 30 }, lore: 'Warm red-black gem trapping a single Seventh-Pit ember.' },
    ],
  },
  {
    immortalId: 'immortal_rainbow_snake',
    prefix: 'rainbow_snake',
    ultra: {
      name: 'Opal Songline Coil of Ungud',
      slot: 'Amulet',
      icon: 'item_adv_stepwell_astrolabe',
      stats: { atk: 54, mag: 60, def: 32, spd: 28, crit: 24, hpBonus: 280, wardBonus: 225, resBonus: 18 },
      perk: 'Prismatic Dreamtime: +44% Earth/Elemental DMG, +35% Synergy Detonation, 42% Echo Strike, and +25% Resistance.',
      mythicMod: { elementBonus: 'earth', bonusPct: 44, synergyBonus: 0.45, resistancePct: 25, echoStrikeChance: 0.42, echoStrikeMultPct: 75, bossDmgBonusPct: 34, freeSkillChance: 0.28 },
      lore: 'Sacred iridescent opal serpent relic of the Rainbow Serpent Ungud, refracting monsoon rainbows across Uluru.',
    },
    mythics: [
      {
        name: 'Ochre Monolith Greatclub',
        slot: 'Weapon',
        icon: 'item_raid_royal_oak_club',
        weaponHandedness: 'two_handed',
        stats: { atk: 38, mag: 32, def: 20, spd: 12, crit: 9, hpBonus: 165, wardBonus: 80, resBonus: 10 },
        perk: 'Earth-Shaker: +28% Earth & Physical power and pierces 32% Ward & Shield Gates.',
        mythicMod: { elementBonus: 'earth', bonusPct: 28, wardPiercePct: 32, bossDmgBonusPct: 22 },
        lore: 'Carved red-sandstone monolith shard humming with Dreamtime rain.',
      },
      {
        name: 'Waramurungundi Prism Robes',
        slot: 'Armor',
        icon: 'item_adv_astral_silk_robe',
        stats: { atk: 18, mag: 34, def: 30, spd: 16, crit: 8, hpBonus: 185, wardBonus: 125, resBonus: 12 },
        perk: 'Songline Ward: +30% Ward Shield capacity, +16% Ward regen, and -14% Incoming Damage.',
        mythicMod: { elementBonus: 'water', bonusPct: 20, wardShieldPct: 30, wardRegenPct: 16, incomingDmgReducePct: 14 },
        lore: 'Shimmering ceremonial cloak painted in sacred ochre spirals.',
      },
      {
        name: 'Opal Rain-Crest Tiara',
        slot: 'Helmet',
        icon: 'item_crown_t7_wyrmcrest_horns',
        stats: { atk: 22, mag: 30, def: 24, spd: 16, crit: 10, hpBonus: 140, wardBonus: 105, resBonus: 11 },
        perk: 'Monsoon Clarity: +22% Elemental power and +14 Resource on hit.',
        mythicMod: { elementBonus: 'water', bonusPct: 22, resourceOnAttack: 14, freeSkillChance: 0.2 },
        lore: 'Twin opal-horned crest gleaming with cool desert mist.',
      },
    ],
    normalGear: [
      { name: 'Songline Sandstone Mace', slot: 'Weapon', rarity: 'Ornate', icon: 'item_raid_royal_oak_club', weaponHandedness: 'one_handed', stats: { atk: 27, mag: 18, def: 10, spd: 10, crit: 5, hpBonus: 62, wardBonus: 32 }, lore: 'Hand-chiselled desert basalt mallet of the Uluru wardens.' },
      { name: 'Red-Ochre Ritual Treads', slot: 'Feet', rarity: 'Legendary', icon: 'item_raid_chalk_treads', stats: { atk: 10, mag: 12, def: 14, spd: 18, crit: 6, hpBonus: 58, wardBonus: 38 }, lore: 'Pigmented hide sandals etched with dreamtime waterways.' },
      { name: 'Monolith Prism Focus', slot: 'Off-Hand', rarity: 'Advanced', icon: 'item_adv_astrologer_orb', stats: { atk: 8, mag: 18, def: 14, spd: 10, crit: 5, hpBonus: 54, wardBonus: 48 }, lore: 'Fluted crystal shard catching twilight rainbows.' },
      { name: 'Ochre-Dusted Chausses', slot: 'Legs', rarity: 'Standard', icon: 'item_orn_legs', stats: { atk: 8, mag: 10, def: 14, spd: 9, crit: 3, hpBonus: 46, wardBonus: 22 }, lore: 'Sturdy canyon wraps worn beneath blazing desert suns.' },
    ],
  },
  {
    immortalId: 'immortal_orion',
    prefix: 'orion',
    ultra: {
      name: 'Star-Bow of Orion & Belt of Alnitak',
      slot: 'Weapon',
      icon: 'item_orn_astral_runebow',
      weaponHandedness: 'one_handed',
      weaponType: 'bow',
      stats: { atk: 66, mag: 54, def: 20, spd: 36, crit: 30, hpBonus: 235, wardBonus: 0, resBonus: 16 },
      perk: 'Starfall Barrage: +46% Astral DMG, +28% Crit Chance, 50% Echo Strike (85% dmg), and 50% Ward Pierce.',
      mythicMod: { elementBonus: 'astral', bonusPct: 46, critBonus: 28, echoStrikeChance: 0.5, echoStrikeMultPct: 85, wardPiercePct: 50, bossDmgBonusPct: 38, rogueStealthDoubleVolley: true },
      lore: 'The celestial hunting bow of Greek myth’s giant huntsman Orion, braced with the three blazing stars of Alnitak, Alnilam, and Mintaka.',
    },
    mythics: [
      {
        name: 'Quiver of Falling Stars',
        slot: 'Off-Hand',
        icon: 'item_orn_astral_quiver',
        weaponType: 'quiver',
        stats: { atk: 32, mag: 24, def: 14, spd: 20, crit: 12, hpBonus: 120, wardBonus: 95, resBonus: 10 },
        perk: 'Constellation Lock: +18% Crit Chance, 30% Echo Strike, and +25% Astral DMG.',
        mythicMod: { elementBonus: 'astral', bonusPct: 25, critBonus: 18, echoStrikeChance: 0.3, echoStrikeMultPct: 60 },
        lore: 'Velvet-indigo quiver brimming with endlessly regenerating starlight shafts.',
      },
      {
        name: 'Archive Nedic Star-Helm',
        slot: 'Helmet',
        icon: 'item_crown_duelist_astral_tiara',
        stats: { atk: 22, mag: 32, def: 22, spd: 18, crit: 11, hpBonus: 135, wardBonus: 110, resBonus: 11 },
        perk: 'Celestial Observatory: +26% Astral scaling and +22% Synergy Bonus.',
        mythicMod: { elementBonus: 'astral', bonusPct: 26, synergyBonus: 0.22, freeSkillChance: 0.2 },
        lore: 'Gold-filigreed astral helm recovered from the Astral Archive.',
      },
      {
        name: 'Orion’s Belt Mantle',
        slot: 'Armor',
        icon: 'item_leg_duat_star_mantle',
        stats: { atk: 24, mag: 28, def: 30, spd: 16, crit: 9, hpBonus: 190, wardBonus: 115, resBonus: 12 },
        perk: 'Three-Star Alignment: +20% Crit Chance, 25% Echo Strike, and -14% Incoming Damage.',
        mythicMod: { elementBonus: 'astral', bonusPct: 18, critBonus: 20, echoStrikeChance: 0.25, echoStrikeMultPct: 55, incomingDmgReducePct: 14 },
        lore: 'Midnight robe studded with three blazing nebula diamonds.',
      },
    ],
    normalGear: [
      { name: 'Starlight Nedic Recurve', slot: 'Weapon', rarity: 'Ornate', icon: 'item_orn_astral_runebow', weaponHandedness: 'one_handed', weaponType: 'bow', stats: { atk: 28, mag: 16, def: 6, spd: 16, crit: 8, hpBonus: 48, wardBonus: 26 }, lore: 'Compact astral-wood recurve used by Archive sky-scouts.' },
      { name: 'Indigo Astral Quiver', slot: 'Off-Hand', rarity: 'Legendary', icon: 'item_orn_astral_quiver', weaponType: 'quiver', stats: { atk: 18, mag: 12, def: 8, spd: 14, crit: 7, hpBonus: 42, wardBonus: 36 }, lore: 'Runic arrow case etched with Japanese star charts.' },
      { name: 'Celestial Spire Boots', slot: 'Feet', rarity: 'Advanced', icon: 'item_raid_chalk_treads', stats: { atk: 8, mag: 10, def: 12, spd: 18, crit: 5, hpBonus: 40, wardBonus: 28 }, lore: 'Silent star-silk boots crafted for spire ascenders.' },
      { name: 'Nedic Star-Pendant', slot: 'Amulet', rarity: 'Standard', icon: 'item_adv_stepwell_astrolabe', stats: { atk: 7, mag: 12, def: 7, spd: 10, crit: 5, hpBonus: 42, wardBonus: 26 }, lore: 'Brass compass pointing straight toward the Celestial Spire.' },
    ],
  },
  {
    immortalId: 'immortal_wendigo',
    prefix: 'wendigo',
    ultra: {
      name: 'Antler-Mask of the Boreal Wendigo',
      slot: 'Helmet',
      icon: 'item_crown_t9_chancton_antlers',
      stats: { atk: 60, mag: 32, def: 38, spd: 32, crit: 26, hpBonus: 295, wardBonus: 190, resBonus: 16 },
      perk: 'Apex Predator: +44% Blood/Physical DMG, 75% Bleed on hit, 24% Lifesteal, and 45% Echo Strike.',
      mythicMod: { elementBonus: 'blood', bonusPct: 44, statusOnHit: { id: 'bleeding', chance: 0.75 }, lifestealPct: 24, echoStrikeChance: 0.45, echoStrikeMultPct: 80, critBonus: 22, bossDmgBonusPct: 36 },
      lore: 'Frost-rimed Algonquian stag-skull mask of the legendary northern spirit of insatiable winter hunger.',
    },
    mythics: [
      {
        name: 'Feral Boreal Rippers',
        slot: 'Weapon',
        icon: 'item_orn_crimson_labrys',
        weaponHandedness: 'one_handed',
        stats: { atk: 38, mag: 18, def: 14, spd: 20, crit: 12, hpBonus: 135, wardBonus: 65, resBonus: 9 },
        perk: 'Rending Frenzy: +28% Blood & Physical power, 60% Bleed on hit, and 15% Lifesteal.',
        mythicMod: { elementBonus: 'blood', bonusPct: 28, statusOnHit: { id: 'bleeding', chance: 0.6 }, lifestealPct: 15, critBonus: 14 },
        lore: 'Twin bone-and-obsidian claw gauntlets dripping boreal frost.',
      },
      {
        name: 'Blood-Moon Pelt Cloak',
        slot: 'Armor',
        icon: 'item_orn_warlord_mantle',
        stats: { atk: 30, mag: 18, def: 30, spd: 18, crit: 9, hpBonus: 195, wardBonus: 95, resBonus: 11 },
        perk: 'Hunting Stalker: +22% Power, +15% Crit Chance, and 28% Echo Strike.',
        mythicMod: { elementBonus: 'physical', bonusPct: 22, critBonus: 15, echoStrikeChance: 0.28, echoStrikeMultPct: 55, incomingDmgReducePct: 12 },
        lore: 'Heavy white wolf pelt soaked in lunar moonlight and spruce resin.',
      },
      {
        name: 'Stag-Sinew Treads',
        slot: 'Feet',
        icon: 'item_orn_feet',
        stats: { atk: 24, mag: 14, def: 18, spd: 26, crit: 11, hpBonus: 120, wardBonus: 70, resBonus: 9 },
        perk: 'Boreal Sprint: +24% Speed-scaled power and +14% Crit & Boss Damage.',
        mythicMod: { elementBonus: 'physical', bonusPct: 24, critBonus: 14, bossDmgBonusPct: 18, freeSkillChance: 0.18 },
        lore: 'Silent snow-stalking boots bound with frosted caribou bone.',
      },
    ],
    normalGear: [
      { name: 'Frost-Bitten Bone Axe', slot: 'Weapon', rarity: 'Ornate', icon: 'item_orn_crimson_labrys', weaponHandedness: 'one_handed', stats: { atk: 28, mag: 8, def: 8, spd: 13, crit: 7, hpBonus: 58, wardBonus: 20 }, lore: 'Jagged stag-bone hatchet carried in deep pine thickets.' },
      { name: 'Boreal Mist Leggings', slot: 'Legs', rarity: 'Legendary', icon: 'item_orn_legs', stats: { atk: 14, mag: 8, def: 20, spd: 14, crit: 6, hpBonus: 74, wardBonus: 28 }, lore: 'Fur-lined hide greaves impervious to midnight sleet.' },
      { name: 'Crimson-Moon Fang Charm', slot: 'Amulet', rarity: 'Advanced', icon: 'item_std_carnelian_beads', stats: { atk: 14, mag: 8, def: 8, spd: 10, crit: 6, hpBonus: 48, wardBonus: 22 }, lore: 'Carved predator canine strung on braided leather.' },
      { name: 'Spruce-Wood Buckler', slot: 'Off-Hand', rarity: 'Standard', icon: 'item_orn_caldera_tower', stats: { atk: 6, mag: 6, def: 18, spd: 6, crit: 3, hpBonus: 55, wardBonus: 42 }, lore: 'Rimed wooden targe scarred by monstrous claws.' },
    ],
  },
  {
    immortalId: 'immortal_nyx',
    prefix: 'nyx',
    ultra: {
      name: 'Veil of Primordial Night (Chiton of Nyx)',
      slot: 'Armor',
      icon: 'item_leg_duat_star_mantle',
      stats: { atk: 44, mag: 62, def: 44, spd: 28, crit: 24, hpBonus: 315, wardBonus: 255, resBonus: 18 },
      perk: 'Total Darkness: +45% Curse/Shadow DMG, 48% Ward Pierce, +25% Ward Shield, 22% Ward Regen & -20% Incoming DMG.',
      mythicMod: { elementBonus: 'curse', bonusPct: 45, wardPiercePct: 48, wardShieldPct: 28, wardRegenPct: 22, incomingDmgReducePct: 20, echoStrikeChance: 0.4, echoStrikeMultPct: 75, bossDmgBonusPct: 35 },
      lore: 'The starless primordial chiton of Nyx, Greek Goddess of Night — a shadow-shroud so ancient even Zeus dared not cross it.',
    },
    mythics: [
      {
        name: 'Umbral Crescent Blade',
        slot: 'Weapon',
        icon: 'item_orn_scorpion_stiletto',
        weaponHandedness: 'one_handed',
        stats: { atk: 32, mag: 38, def: 12, spd: 20, crit: 12, hpBonus: 125, wardBonus: 85, resBonus: 10 },
        perk: 'Void Siphon: +28% Curse DMG, 16% Lifesteal, and 50% Cursed on hit.',
        mythicMod: { elementBonus: 'curse', bonusPct: 28, lifestealPct: 16, statusOnHit: { id: 'cursed', chance: 0.5 }, wardPiercePct: 25 },
        lore: 'Midnight curved dagger forged in starless African void caverns.',
      },
      {
        name: 'Nocturne Void-Orb',
        slot: 'Off-Hand',
        icon: 'item_adv_astrologer_orb',
        stats: { atk: 20, mag: 36, def: 18, spd: 16, crit: 10, hpBonus: 130, wardBonus: 125, resBonus: 12 },
        perk: 'Night Veil: -22% Incoming Damage, +26% Ward Shield, and +18% Curse DMG.',
        mythicMod: { elementBonus: 'curse', bonusPct: 18, incomingDmgReducePct: 22, wardShieldPct: 26, wardRegenPct: 14 },
        lore: 'Spinning obsidian sphere swallowing every stray spark of torchlight.',
      },
      {
        name: 'Diadem of Starless Caverns',
        slot: 'Helmet',
        icon: 'item_crown_duelist_astral_tiara',
        stats: { atk: 20, mag: 34, def: 24, spd: 16, crit: 10, hpBonus: 135, wardBonus: 110, resBonus: 11 },
        perk: 'Endless Shadow: +28% Curse & Echo power with 32% Echo Strike.',
        mythicMod: { elementBonus: 'curse', bonusPct: 28, echoStrikeChance: 0.32, echoStrikeMultPct: 60, shadowmancerBonusComboPerSkill: 1 },
        lore: 'Violet-horned circlet worn by Nyx’s deepest cavern watchers.',
      },
    ],
    normalGear: [
      { name: 'Cavern Shadow Stiletto', slot: 'Weapon', rarity: 'Ornate', icon: 'item_orn_scorpion_stiletto', weaponHandedness: 'one_handed', stats: { atk: 22, mag: 24, def: 6, spd: 16, crit: 8, hpBonus: 46, wardBonus: 28 }, lore: 'Whisper-thin obsidian blade dipped in darkness.' },
      { name: 'Void-Silk Slippers', slot: 'Feet', rarity: 'Legendary', icon: 'item_orn_feet', stats: { atk: 10, mag: 16, def: 12, spd: 19, crit: 6, hpBonus: 48, wardBonus: 38 }, lore: 'Soft soundless boots stitched with cavern spider-silk.' },
      { name: 'Eclipse Amethyst Seal', slot: 'Amulet', rarity: 'Advanced', icon: 'item_leg_jade_seal_haojing', stats: { atk: 9, mag: 16, def: 8, spd: 10, crit: 6, hpBonus: 44, wardBonus: 34 }, lore: 'Violet stone pulsing gently in dark subterranean shafts.' },
      { name: 'Night-Glass Greaves', slot: 'Legs', rarity: 'Standard', icon: 'item_orn_legs', stats: { atk: 7, mag: 11, def: 14, spd: 9, crit: 4, hpBonus: 46, wardBonus: 26 }, lore: 'Smoky quartz greaves shielding legs from jagged stalagmites.' },
    ],
  },
  {
    immortalId: 'immortal_war',
    prefix: 'war',
    ultra: {
      name: 'Great Sword of the Red Rider',
      slot: 'Weapon',
      icon: 'item_greece_kopis',
      weaponHandedness: 'two_handed',
      stats: { atk: 70, mag: 54, def: 32, spd: 28, crit: 26, hpBonus: 320, wardBonus: 200, resBonus: 18 },
      perk: 'Second Seal’s Mandate: +48% Fire & Physical DMG, 55% Ward/DEF Pierce, 48% Echo Strike (85% dmg), and +42% Boss DMG.',
      mythicMod: { elementBonus: 'fire', bonusPct: 48, wardPiercePct: 55, echoStrikeChance: 0.48, echoStrikeMultPct: 85, bossDmgBonusPct: 42, critBonus: 24, lifestealPct: 18 },
      lore: 'The apocalyptic greatsword bestowed upon War, Rider of the Red Horse, forged to strip peace from the mortal realm.',
    },
    mythics: [
      {
        name: 'Pale Bastion Warplate',
        slot: 'Armor',
        icon: 'item_raid_wealden_plate',
        stats: { atk: 30, mag: 24, def: 42, spd: 12, crit: 8, hpBonus: 250, wardBonus: 130, resBonus: 14 },
        perk: 'Unbreakable Vanguard: -20% Incoming Damage, +26% Ward Shield, and reflects 20% strike damage.',
        mythicMod: { elementBonus: 'physical', bonusPct: 22, incomingDmgReducePct: 20, wardShieldPct: 26, thornsReflectPct: 20 },
        lore: 'Alabaster-and-crimson bastion armor forged for War’s eternal siege.',
      },
      {
        name: 'Visor of the First Seal',
        slot: 'Helmet',
        icon: 'item_crown_t10_pendragon_crown',
        stats: { atk: 30, mag: 24, def: 28, spd: 14, crit: 12, hpBonus: 160, wardBonus: 105, resBonus: 12 },
        perk: 'Warmonger Focus: +28% Physical & Fire DMG and +28% Boss Damage.',
        mythicMod: { elementBonus: 'fire', bonusPct: 28, bossDmgBonusPct: 28, critBonus: 14 },
        lore: 'Horned iron-gold warhelm burning with eternal embers.',
      },
      {
        name: 'Apocalypse War-Crest',
        slot: 'Amulet',
        icon: 'item_orn_obsidian_heart_vessel',
        stats: { atk: 32, mag: 28, def: 20, spd: 18, crit: 12, hpBonus: 160, wardBonus: 100, resBonus: 12 },
        perk: 'Red Rider’s Spur: +20% Crit Chance, 32% Echo Strike, and +26% Synergy Bonus.',
        mythicMod: { elementBonus: 'fire', bonusPct: 24, critBonus: 20, echoStrikeChance: 0.32, echoStrikeMultPct: 65, synergyBonus: 0.26 },
        lore: 'Medallion cast from the First Broken Seal of the Pale Bastion.',
      },
    ],
    normalGear: [
      { name: 'Bastion Siege Halberd', slot: 'Weapon', rarity: 'Ornate', icon: 'item_weapon_firepike', weaponHandedness: 'two_handed', stats: { atk: 32, mag: 14, def: 12, spd: 11, crit: 7, hpBonus: 82, wardBonus: 34 }, lore: 'Heavy sulfur-gold polearm issued to Bastion citadel guards.' },
      { name: 'Crimson Tower Aegis', slot: 'Off-Hand', rarity: 'Legendary', icon: 'item_orn_caldera_tower', stats: { atk: 12, mag: 10, def: 28, spd: 6, crit: 4, hpBonus: 92, wardBonus: 72 }, lore: 'Spiked siege shield emblazoned with War’s red sigil.' },
      { name: 'War-Torn Iron Greaves', slot: 'Legs', rarity: 'Advanced', icon: 'item_orn_legs', stats: { atk: 14, mag: 8, def: 20, spd: 10, crit: 5, hpBonus: 65, wardBonus: 30 }, lore: 'Scarred leg plates battered across a hundred battles.' },
      { name: 'Ruin-Rider Sabatons', slot: 'Feet', rarity: 'Standard', icon: 'item_orn_feet', stats: { atk: 10, mag: 6, def: 13, spd: 15, crit: 5, hpBonus: 48, wardBonus: 24 }, lore: 'Spurred steel war-boots built for heavy cavalry charges.' },
    ],
  },
  {
    immortalId: 'immortal_dagda',
    prefix: 'dagda',
    ultra: {
      name: 'Lorg Mór, Club of Life & Death',
      slot: 'Weapon',
      icon: 'item_raid_royal_oak_club',
      weaponHandedness: 'two_handed',
      stats: { atk: 62, mag: 48, def: 36, spd: 24, crit: 22, hpBonus: 325, wardBonus: 215, resBonus: 18 },
      perk: 'Earth-Father’s Balance: +44% Earth/Physical DMG, 45% Ward/DEF Pierce, 22% Lifesteal, +20% Ward Regen & 40% Echo Strike.',
      mythicMod: { elementBonus: 'earth', bonusPct: 44, wardPiercePct: 45, lifestealPct: 22, wardRegenPct: 20, echoStrikeChance: 0.4, echoStrikeMultPct: 80, cheatDeathWardPct: 60, bossDmgBonusPct: 35 },
      lore: 'Colossal iron-ringed oak staff of Dagda; one end slays nine men in a blow, the other restores life.',
    },
    mythics: [
      {
        name: 'Cauldron of Undry Charm',
        slot: 'Amulet',
        icon: 'item_orn_obsidian_heart_vessel',
        stats: { atk: 22, mag: 30, def: 24, spd: 14, crit: 9, hpBonus: 185, wardBonus: 120, resBonus: 12 },
        perk: 'Unending Bounty: 18% Lifesteal, +14 Resource on hit, and +18% Ward Regen.',
        mythicMod: { elementBonus: 'earth', bonusPct: 20, lifestealPct: 18, resourceOnAttack: 14, wardRegenPct: 18 },
        lore: 'Miniature bronze cauldron talisman from which no hero rises unsatisfied.',
      },
      {
        name: 'Sarsen Ring Oak-Mail',
        slot: 'Armor',
        icon: 'item_orn_demiurge_raiment',
        stats: { atk: 24, mag: 26, def: 38, spd: 10, crit: 7, hpBonus: 215, wardBonus: 115, resBonus: 12 },
        perk: 'Living Ley-Bark: +26% Earth & Physical power, -18% Incoming DMG, and 45% Cheat-Death Ward.',
        mythicMod: { elementBonus: 'earth', bonusPct: 26, incomingDmgReducePct: 18, cheatDeathWardPct: 45 },
        lore: 'Living green-gold bark weave grown inside Stonehenge’s ley vortex.',
      },
      {
        name: 'Druid-King Sarsen Shield',
        slot: 'Off-Hand',
        icon: 'item_leg_phalanx_mirror',
        stats: { atk: 16, mag: 22, def: 34, spd: 12, crit: 7, hpBonus: 155, wardBonus: 130, resBonus: 11 },
        perk: 'Megalithic Guard: +28% Ward Shield, 20% Thorns Reflect, and +25% Ward Detonation.',
        mythicMod: { elementBonus: 'earth', bonusPct: 18, wardShieldPct: 28, thornsReflectPct: 20, wardenWardDetonationPct: 25 },
        lore: 'Carved bluestone buckler etched with solstice spirals.',
      },
    ],
    normalGear: [
      { name: 'Solstice Oak Quarterstaff', slot: 'Weapon', rarity: 'Ornate', icon: 'item_hearth_shard_staff', weaponHandedness: 'two_handed', weaponType: 'quarterstaff', stats: { atk: 26, mag: 20, def: 12, spd: 12, crit: 6, hpBonus: 72, wardBonus: 36 }, lore: 'Bronze-bound druid staff cut during the summer solstice.' },
      { name: 'Sarsen Warden Helm', slot: 'Helmet', rarity: 'Legendary', icon: 'item_crown_t9_chancton_antlers', stats: { atk: 12, mag: 14, def: 22, spd: 8, crit: 5, hpBonus: 78, wardBonus: 46 }, lore: 'Emerald-inlaid iron helm of Albion’s circle keepers.' },
      { name: 'Ley-Moss Greaves', slot: 'Legs', rarity: 'Advanced', icon: 'item_orn_legs', stats: { atk: 10, mag: 10, def: 16, spd: 9, crit: 4, hpBonus: 58, wardBonus: 32 }, lore: 'Soft moss-lined greaves buzzing with earth mana.' },
      { name: 'Bluestone Traveler Boots', slot: 'Feet', rarity: 'Standard', icon: 'item_raid_chalk_treads', stats: { atk: 6, mag: 8, def: 12, spd: 14, crit: 4, hpBonus: 42, wardBonus: 24 }, lore: 'Rugged leather boots dusted with Salisbury chalk.' },
    ],
  },
  {
    immortalId: 'immortal_khonsu',
    prefix: 'khonsu',
    ultra: {
      name: 'Lunar Crook & Was-Scepter of Khonsu',
      slot: 'Weapon',
      icon: 'item_orn_brahmanda_scepter',
      weaponHandedness: 'two_handed',
      stats: { atk: 56, mag: 66, def: 26, spd: 32, crit: 24, hpBonus: 255, wardBonus: 220, resBonus: 18 },
      perk: 'Chrono-Eclipse: +46% Astral/Storm DMG, 35% Free Skill Cast, +24 Resource on hit, 45% Echo Strike & 45% Ward Pierce.',
      mythicMod: { elementBonus: 'astral', bonusPct: 46, freeSkillChance: 0.35, resourceOnAttack: 24, echoStrikeChance: 0.45, echoStrikeMultPct: 80, wardPiercePct: 45, bossDmgBonusPct: 35 },
      lore: 'The silver crescent crook and Theban was-scepter of Khonsu, Egyptian Moon-God and measurer of cosmic time.',
    },
    mythics: [
      {
        name: 'Lunar Eclipse Mask',
        slot: 'Helmet',
        icon: 'item_crown_duelist_astral_tiara',
        stats: { atk: 20, mag: 36, def: 24, spd: 18, crit: 12, hpBonus: 140, wardBonus: 115, resBonus: 12 },
        perk: 'Falcon Sight: +16% Crit Chance, +26% Astral DMG, and +25% Synergy Bonus.',
        mythicMod: { elementBonus: 'astral', bonusPct: 26, critBonus: 16, synergyBonus: 0.25 },
        lore: 'Polished silver hawk-crown mirroring the dark face of the moon.',
      },
      {
        name: 'Bandages of Eternal Time',
        slot: 'Armor',
        icon: 'item_adv_astral_silk_robe',
        stats: { atk: 20, mag: 34, def: 30, spd: 18, crit: 9, hpBonus: 180, wardBonus: 130, resBonus: 12 },
        perk: 'Time-Slip: 28% Free Skill Cast, +24% Ward Shield, and -14% Incoming Damage.',
        mythicMod: { elementBonus: 'astral', bonusPct: 18, freeSkillChance: 0.28, wardShieldPct: 24, incomingDmgReducePct: 14 },
        lore: 'Luminous silver linen floating weightlessly around the shoulders.',
      },
      {
        name: 'Overvoid Sundial Orb',
        slot: 'Off-Hand',
        icon: 'item_adv_stepwell_astrolabe',
        stats: { atk: 18, mag: 34, def: 18, spd: 18, crit: 10, hpBonus: 135, wardBonus: 125, resBonus: 11 },
        perk: 'Eclipse Phase: +20% Ward Regen, 28% Echo Strike, and +22% Astral DMG.',
        mythicMod: { elementBonus: 'astral', bonusPct: 22, wardRegenPct: 20, echoStrikeChance: 0.28, echoStrikeMultPct: 55 },
        lore: 'Spinning silver-slate time-astrolabe lifted from Sumerian vaults.',
      },
    ],
    normalGear: [
      { name: 'Silver-Crescent Sickle', slot: 'Weapon', rarity: 'Ornate', icon: 'item_orn_scorpion_stiletto', weaponHandedness: 'one_handed', stats: { atk: 22, mag: 26, def: 6, spd: 15, crit: 8, hpBonus: 48, wardBonus: 32 }, lore: 'Moon-curved khopesh shimmering with silver dust.' },
      { name: 'Nile Eclipse Pendant', slot: 'Amulet', rarity: 'Legendary', icon: 'item_adv_stepwell_astrolabe', stats: { atk: 12, mag: 20, def: 10, spd: 14, crit: 7, hpBonus: 54, wardBonus: 48 }, lore: 'Lapis-and-silver lunar disk hung on temple silk.' },
      { name: 'Overvoid Linen Greaves', slot: 'Legs', rarity: 'Advanced', icon: 'item_orn_legs', stats: { atk: 8, mag: 14, def: 14, spd: 12, crit: 5, hpBonus: 48, wardBonus: 34 }, lore: 'Silver-threaded temple wraps humming softly.' },
      { name: 'Moon-Step Sandals', slot: 'Feet', rarity: 'Standard', icon: 'item_raid_chalk_treads', stats: { atk: 6, mag: 10, def: 10, spd: 16, crit: 5, hpBonus: 38, wardBonus: 26 }, lore: 'Gilded papyrus sandals worn under eclipsing stars.' },
    ],
  },
  {
    immortalId: 'immortal_ymir',
    prefix: 'ymir',
    ultra: {
      name: 'Rime-Cleaver of Ginnungagap',
      slot: 'Weapon',
      icon: 'item_raid_royal_oak_club',
      weaponHandedness: 'two_handed',
      stats: { atk: 64, mag: 46, def: 38, spd: 22, crit: 22, hpBonus: 345, wardBonus: 210, resBonus: 18 },
      perk: 'Absolute Rime: +44% Water/Frost DMG, 75% Slow on hit, 45% Ward Pierce, 40% Echo Strike, and -16% Incoming DMG.',
      mythicMod: { elementBonus: 'water', bonusPct: 44, statusOnHit: { id: 'slowed', chance: 0.75 }, wardPiercePct: 45, echoStrikeChance: 0.4, echoStrikeMultPct: 80, incomingDmgReducePct: 16, bossDmgBonusPct: 36 },
      lore: 'Primordial frost-giant greataxe crystallized from the eleven venomous Élivágar rivers that birthed Ymir.',
    },
    mythics: [
      {
        name: 'Rime-Frost Titan Cuirass',
        slot: 'Armor',
        icon: 'item_raid_wealden_plate',
        stats: { atk: 22, mag: 22, def: 44, spd: 8, crit: 6, hpBonus: 245, wardBonus: 125, resBonus: 14 },
        perk: 'Permafrost Wall: -22% Incoming Damage, +24% Resistance, and reflects 18% damage.',
        mythicMod: { elementBonus: 'water', bonusPct: 18, incomingDmgReducePct: 22, resistancePct: 24, thornsReflectPct: 18 },
        lore: 'Thick translucent glacier armor radiating numbing cold.',
      },
      {
        name: 'Crown of the Nine Mist-Rivers',
        slot: 'Helmet',
        icon: 'item_crown_t7_wyrmcrest_horns',
        stats: { atk: 24, mag: 26, def: 28, spd: 12, crit: 9, hpBonus: 165, wardBonus: 105, resBonus: 11 },
        perk: 'Glacial Focus: +26% Water DMG, +20% Ward Regen, and 45% Slow on hit.',
        mythicMod: { elementBonus: 'water', bonusPct: 26, wardRegenPct: 20, statusOnHit: { id: 'slowed', chance: 0.45 } },
        lore: 'Jagged frost-crystal helm frozen onto ancient iron.',
      },
      {
        name: 'Frozen Hearth Core',
        slot: 'Amulet',
        icon: 'item_orn_obsidian_heart_vessel',
        stats: { atk: 26, mag: 26, def: 22, spd: 14, crit: 10, hpBonus: 175, wardBonus: 110, resBonus: 11 },
        perk: 'Winter’s Bastion: +32% Ward Shield capacity, 50% Cheat-Death Ward, and +20% Water DMG.',
        mythicMod: { elementBonus: 'water', bonusPct: 20, wardShieldPct: 32, cheatDeathWardPct: 50 },
        lore: 'Still-beating shard of primordial Niflheim rime.',
      },
    ],
    normalGear: [
      { name: 'Frost-Giant Ice Axe', slot: 'Weapon', rarity: 'Ornate', icon: 'item_orn_crimson_labrys', weaponHandedness: 'one_handed', stats: { atk: 29, mag: 12, def: 10, spd: 10, crit: 6, hpBonus: 68, wardBonus: 28 }, lore: 'Chipped blue-glacier cleaver balanced for brute strength.' },
      { name: 'Jötunn Glacial Tower', slot: 'Off-Hand', rarity: 'Legendary', icon: 'item_orn_caldera_tower', stats: { atk: 8, mag: 10, def: 28, spd: 5, crit: 3, hpBonus: 92, wardBonus: 68 }, lore: 'Heavy slab of compressed permafrost and iron.' },
      { name: 'Rime-Walker Boots', slot: 'Feet', rarity: 'Advanced', icon: 'item_raid_chalk_treads', stats: { atk: 8, mag: 8, def: 14, spd: 15, crit: 4, hpBonus: 52, wardBonus: 26 }, lore: 'Cleated sealskin boots gripping sheer ice walls.' },
      { name: 'Thule Ice-Plate Greaves', slot: 'Legs', rarity: 'Standard', icon: 'item_orn_legs', stats: { atk: 8, mag: 6, def: 17, spd: 7, crit: 3, hpBonus: 58, wardBonus: 24 }, lore: 'Heavy frosted leg-plates forged in icy fjords.' },
    ],
  },
  {
    immortalId: 'immortal_mars',
    prefix: 'mars',
    ultra: {
      name: 'Ancile & Hasta Martis',
      slot: 'Weapon',
      icon: 'item_greece_keraunos_staff',
      weaponHandedness: 'two_handed',
      stats: { atk: 68, mag: 46, def: 34, spd: 28, crit: 25, hpBonus: 295, wardBonus: 185, resBonus: 17 },
      perk: 'Legion’s Vanguard: +46% Physical DMG, 55% Echo Strike (80% dmg), 50% Ward Pierce, +20% Crit & +38% Boss DMG.',
      mythicMod: { elementBonus: 'physical', bonusPct: 46, echoStrikeChance: 0.55, echoStrikeMultPct: 80, wardPiercePct: 50, critBonus: 20, bossDmgBonusPct: 38, warriorGuardCounterPct: 45 },
      lore: 'The sacred bronze war-spear of Mars (Hasta Martis) paired with the sky-fallen figure-eight Ancile shield kept in Rome’s Regia.',
    },
    mythics: [
      {
        name: 'Scutum of the Crimson Cohort',
        slot: 'Off-Hand',
        icon: 'item_rome_eagle_scutum',
        stats: { atk: 20, mag: 14, def: 40, spd: 12, crit: 8, hpBonus: 190, wardBonus: 140, resBonus: 12 },
        perk: 'Testudo Wall: -18% Incoming Damage, +24% Thorns Reflect, and +45% Guard Counter.',
        mythicMod: { elementBonus: 'physical', bonusPct: 18, incomingDmgReducePct: 18, thornsReflectPct: 24, warriorGuardCounterPct: 45, wardShieldPct: 25 },
        lore: 'Curved bronze tower-shield stamped with a roaring iron wolf.',
      },
      {
        name: 'Plumed Centurion Galea',
        slot: 'Helmet',
        icon: 'item_crown_t10_pendragon_crown',
        stats: { atk: 30, mag: 18, def: 28, spd: 16, crit: 11, hpBonus: 155, wardBonus: 95, resBonus: 11 },
        perk: 'Martial Command: +26% Physical DMG, +16% Crit Chance, and +22% Boss DMG.',
        mythicMod: { elementBonus: 'physical', bonusPct: 26, critBonus: 16, bossDmgBonusPct: 22 },
        lore: 'Crested bronze-crimson helm worn by Mars’s chosen generals.',
      },
      {
        name: 'Wolf-Pelt Lorica Segmentata',
        slot: 'Armor',
        icon: 'item_orn_warlord_mantle',
        stats: { atk: 28, mag: 18, def: 38, spd: 14, crit: 8, hpBonus: 215, wardBonus: 110, resBonus: 12 },
        perk: 'Blood & Iron: +24% Blood/Physical DMG, 16% Lifesteal, and 50% Bleed on hit.',
        mythicMod: { elementBonus: 'blood', bonusPct: 24, lifestealPct: 16, statusOnHit: { id: 'bleeding', chance: 0.5 } },
        lore: 'Banded iron plate draped in battle-stained wolf hide.',
      },
    ],
    normalGear: [
      { name: 'Iron-Wood Legion Gladius', slot: 'Weapon', rarity: 'Ornate', icon: 'item_greece_kopis', weaponHandedness: 'one_handed', stats: { atk: 29, mag: 8, def: 10, spd: 14, crit: 7, hpBonus: 60, wardBonus: 24 }, lore: 'Broad bronze-iron short sword forged for close formation thrusting.' },
      { name: 'Martial Aquila Medallion', slot: 'Amulet', rarity: 'Legendary', icon: 'item_rome_eagle_scutum', stats: { atk: 18, mag: 10, def: 14, spd: 11, crit: 6, hpBonus: 62, wardBonus: 36 }, lore: 'Cast iron eagle emblem awarded for broken battle-lines.' },
      { name: 'Iron-Shod Caligae', slot: 'Feet', rarity: 'Advanced', icon: 'item_orn_feet', stats: { atk: 10, mag: 6, def: 14, spd: 16, crit: 5, hpBonus: 46, wardBonus: 24 }, lore: 'Hobnailed marching sandals echoing across stone highways.' },
      { name: 'Cohort Bronze Greaves', slot: 'Legs', rarity: 'Standard', icon: 'item_orn_legs', stats: { atk: 9, mag: 6, def: 16, spd: 9, crit: 4, hpBonus: 52, wardBonus: 22 }, lore: 'Polished bronze shin-guards polished to mirror brightness.' },
    ],
  },
  {
    immortalId: 'immortal_jupiter',
    prefix: 'jupiter',
    ultra: {
      name: 'Fulmen — Thunderbolt of Jupiter',
      slot: 'Weapon',
      icon: 'item_greece_keraunos_staff',
      weaponHandedness: 'two_handed',
      stats: { atk: 60, mag: 68, def: 26, spd: 32, crit: 26, hpBonus: 265, wardBonus: 215, resBonus: 18 },
      perk: 'Sky-Father’s Decree: +48% Storm/Astral DMG, 55% Echo Strike (85% dmg), 50% Ward Pierce, +24% Crit & +36% Boss DMG.',
      mythicMod: { elementBonus: 'storm', bonusPct: 48, echoStrikeChance: 0.55, echoStrikeMultPct: 85, wardPiercePct: 50, critBonus: 24, bossDmgBonusPct: 36, freeSkillChance: 0.3 },
      lore: 'The winged bronze lightning bolt forged in Mount Etna’s furnaces for Jupiter Optimus Maximus, King of the Roman Pantheon.',
    },
    mythics: [
      {
        name: 'Golden Laurel Crown of Olympus',
        slot: 'Helmet',
        icon: 'item_crown_t10_pendragon_crown',
        stats: { atk: 24, mag: 34, def: 24, spd: 18, crit: 12, hpBonus: 145, wardBonus: 110, resBonus: 12 },
        perk: 'Imperial Mandate: +28% Storm & Astral DMG and +16% Crit Chance.',
        mythicMod: { elementBonus: 'storm', bonusPct: 28, critBonus: 16, synergyBonus: 0.24 },
        lore: 'Solid gold laurel wreath sparking with white-blue lightning.',
      },
      {
        name: 'Marble Pantheon Sky-Toga',
        slot: 'Armor',
        icon: 'item_orn_demiurge_raiment',
        stats: { atk: 22, mag: 34, def: 32, spd: 16, crit: 9, hpBonus: 195, wardBonus: 130, resBonus: 13 },
        perk: 'Thunder-Aegis: Reflects 22% incoming damage, +22% Storm DMG, and 22% Free Skill Cast.',
        mythicMod: { elementBonus: 'storm', bonusPct: 22, thornsReflectPct: 22, freeSkillChance: 0.22, incomingDmgReducePct: 14 },
        lore: 'Imperial azure-trimmed marble silk floating with static grace.',
      },
      {
        name: 'Aegis of the Capitoline Eagle',
        slot: 'Off-Hand',
        icon: 'item_rome_eagle_scutum',
        stats: { atk: 18, mag: 30, def: 32, spd: 14, crit: 9, hpBonus: 155, wardBonus: 135, resBonus: 12 },
        perk: 'Sovereign Ward: +30% Ward Shield capacity, +20% Ward Regen, and +22% Resistance.',
        mythicMod: { elementBonus: 'storm', bonusPct: 18, wardShieldPct: 30, wardRegenPct: 20, resistancePct: 22 },
        lore: 'Gold-plated buckler etched with the sky-eagle clutching lightning.',
      },
    ],
    normalGear: [
      { name: 'Pantheon Storm Rod', slot: 'Weapon', rarity: 'Ornate', icon: 'item_orn_brahmanda_scepter', weaponHandedness: 'one_handed', stats: { atk: 20, mag: 28, def: 8, spd: 15, crit: 7, hpBonus: 52, wardBonus: 32 }, lore: 'Marble-hafted scepter discharging crackling sparks.' },
      { name: 'Azure Lightning Greaves', slot: 'Legs', rarity: 'Legendary', icon: 'item_orn_legs', stats: { atk: 12, mag: 16, def: 18, spd: 13, crit: 6, hpBonus: 62, wardBonus: 36 }, lore: 'Gilded silver greaves inscribed with Capitoline thunder.' },
      { name: 'Sky-Temple Sandals', slot: 'Feet', rarity: 'Advanced', icon: 'item_raid_chalk_treads', stats: { atk: 8, mag: 12, def: 12, spd: 18, crit: 5, hpBonus: 42, wardBonus: 26 }, lore: 'Winged marble-gold sandals leaving faint ozone arcs.' },
      { name: 'Thunderstone Seal', slot: 'Amulet', rarity: 'Standard', icon: 'item_adv_stepwell_astrolabe', stats: { atk: 8, mag: 13, def: 8, spd: 10, crit: 5, hpBonus: 44, wardBonus: 28 }, lore: 'Fulgurite pendant fused by lightning atop Rome’s hills.' },
    ],
  },
  {
    immortalId: 'immortal_krampus',
    prefix: 'krampus',
    ultra: {
      name: 'Birch-Chains & Bell of Krampusnacht',
      slot: 'Weapon',
      icon: 'item_orn_scorpion_stiletto',
      weaponHandedness: 'two_handed',
      stats: { atk: 62, mag: 60, def: 28, spd: 30, crit: 25, hpBonus: 280, wardBonus: 185, resBonus: 17 },
      perk: 'Solstice Scourge: +45% Curse/Bleed DMG, 75% Cursed on hit, 50% Echo Strike (80% dmg), and 20% Lifesteal.',
      mythicMod: { elementBonus: 'curse', bonusPct: 45, statusOnHit: { id: 'cursed', chance: 0.75 }, echoStrikeChance: 0.5, echoStrikeMultPct: 80, lifestealPct: 20, wardPiercePct: 45, bossDmgBonusPct: 35 },
      lore: 'The legendary Alpine iron chains, Ruten birch switches, and rusted brass tolling bell wielded by Krampus on winter solstice eve.',
    },
    mythics: [
      {
        name: 'Goat-Horn Crown of Birch-Shadow',
        slot: 'Helmet',
        icon: 'item_apep_crown_horizon_eater',
        stats: { atk: 28, mag: 30, def: 24, spd: 16, crit: 11, hpBonus: 150, wardBonus: 95, resBonus: 11 },
        perk: 'Frost-Night Dread: +22% Crit Chance, +24% Curse DMG, and 45% Bleed on hit.',
        mythicMod: { elementBonus: 'curse', bonusPct: 24, critBonus: 22, statusOnHit: { id: 'bleeding', chance: 0.45 } },
        lore: 'Curved obsidian goat horns wrapped in glowing blood-embers.',
      },
      {
        name: 'Black-Ice Fur Mantle',
        slot: 'Armor',
        icon: 'item_orn_crimson_shinobi_garb',
        stats: { atk: 26, mag: 28, def: 34, spd: 16, crit: 9, hpBonus: 200, wardBonus: 110, resBonus: 12 },
        perk: 'Ember Pelt: Reflects 20% incoming damage, -16% Incoming DMG, and +20% Frost/Curse power.',
        mythicMod: { elementBonus: 'water', bonusPct: 20, thornsReflectPct: 20, incomingDmgReducePct: 16, wardShieldPct: 20 },
        lore: 'Shaggy black-birch wolf hide stitched with red winter bells.',
      },
      {
        name: 'Soul-Sack Reliquary',
        slot: 'Off-Hand',
        icon: 'item_orn_caldera_tower',
        stats: { atk: 20, mag: 28, def: 26, spd: 14, crit: 8, hpBonus: 160, wardBonus: 120, resBonus: 11 },
        perk: 'Soul Harvest: +18% Ward Regen, 15% Lifesteal, and +16 Resource on hit.',
        mythicMod: { elementBonus: 'curse', bonusPct: 20, wardRegenPct: 18, lifestealPct: 15, resourceOnAttack: 16 },
        lore: 'Iron-bound wicker reliquary echoing with captured winter spirits.',
      },
    ],
    normalGear: [
      { name: 'Thorn-Birch Whip', slot: 'Weapon', rarity: 'Ornate', icon: 'item_orn_scorpion_stiletto', weaponHandedness: 'one_handed', stats: { atk: 27, mag: 18, def: 6, spd: 15, crit: 7, hpBonus: 52, wardBonus: 24 }, lore: 'Braided winter birch switches bound with iron thorns.' },
      { name: 'Black-Ice Iron Boots', slot: 'Feet', rarity: 'Legendary', icon: 'item_orn_feet', stats: { atk: 12, mag: 12, def: 16, spd: 18, crit: 6, hpBonus: 54, wardBonus: 32 }, lore: 'Cloven steel-shod boots clattering across frozen cobbles.' },
      { name: 'Frost-Ember Greaves', slot: 'Legs', rarity: 'Advanced', icon: 'item_orn_legs', stats: { atk: 10, mag: 12, def: 16, spd: 11, crit: 4, hpBonus: 54, wardBonus: 28 }, lore: 'Ash-black greaves veined with glowing red frost.' },
      { name: 'Cracked Bell Talisman', slot: 'Amulet', rarity: 'Standard', icon: 'item_std_carnelian_beads', stats: { atk: 9, mag: 11, def: 8, spd: 9, crit: 5, hpBonus: 44, wardBonus: 24 }, lore: 'Dull iron sleigh-bell tolling before midnight blizzards.' },
    ],
  },
  {
    immortalId: 'immortal_quetzalcoatl',
    prefix: 'quetzalcoatl',
    ultra: {
      name: 'Ehecacozcatl — Wind-Jewel of Quetzalcoatl',
      slot: 'Amulet',
      icon: 'item_leg_jade_seal_haojing',
      stats: { atk: 58, mag: 62, def: 30, spd: 34, crit: 26, hpBonus: 275, wardBonus: 225, resBonus: 18 },
      perk: 'Feathered Serpent’s Breath: +46% Wind/Fire DMG, 48% Echo Strike (85% dmg), 32% Free Skill Cast & +20% Crit.',
      mythicMod: { elementBonus: 'wind', bonusPct: 46, echoStrikeChance: 0.48, echoStrikeMultPct: 85, freeSkillChance: 0.32, critBonus: 20, bossDmgBonusPct: 35, synergyBonus: 0.38 },
      lore: 'The sacred cross-sectioned spiral conch pectoral worn by Quetzalcoatl as Ehecatl, Lord of the Four Winds and the Fifth Sun.',
    },
    mythics: [
      {
        name: 'Obsidian Sun-Fang Macuahuitl',
        slot: 'Weapon',
        icon: 'macuahuitl_fifth_sun',
        weaponHandedness: 'one_handed',
        stats: { atk: 40, mag: 32, def: 14, spd: 20, crit: 12, hpBonus: 135, wardBonus: 80, resBonus: 10 },
        perk: 'Razor Obsidian: 55% Bleed/Burn on hit, pierces 32% DEF & Ward, and +28% Fire/Physical DMG.',
        mythicMod: { elementBonus: 'fire', bonusPct: 28, wardPiercePct: 32, statusOnHit: { id: 'burning', chance: 0.55 }, critBonus: 14 },
        lore: 'Jade-inlaid hardwood war-club edged with volcanic glass blades.',
      },
      {
        name: 'Emerald Quetzal Plume-Crown',
        slot: 'Helmet',
        icon: 'item_crown_t7_wyrmcrest_horns',
        stats: { atk: 24, mag: 32, def: 24, spd: 20, crit: 11, hpBonus: 145, wardBonus: 105, resBonus: 11 },
        perk: 'Tempest Wings: +26% Wind & Fire DMG and 25% Free Skill Cast.',
        mythicMod: { elementBonus: 'wind', bonusPct: 26, freeSkillChance: 0.25, echoStrikeChance: 0.22, echoStrikeMultPct: 55 },
        lore: 'Radiant headdress woven from emerald tail feathers and beaten sun-gold.',
      },
      {
        name: 'Jade Sky-Serpent Mantle',
        slot: 'Armor',
        icon: 'item_adv_astral_silk_robe',
        stats: { atk: 24, mag: 30, def: 32, spd: 18, crit: 9, hpBonus: 190, wardBonus: 120, resBonus: 12 },
        perk: 'Fifth Sun Radiance: +18% Crit Chance, +22% Ward Shield, and -14% Incoming DMG.',
        mythicMod: { elementBonus: 'fire', bonusPct: 20, critBonus: 18, wardShieldPct: 22, incomingDmgReducePct: 14 },
        lore: 'Iridescent feathered scale cloak shimmering like Andean dawn.',
      },
    ],
    normalGear: [
      { name: 'Turquoise Wind-Spear', slot: 'Weapon', rarity: 'Ornate', icon: 'item_raid_leek_lance', weaponHandedness: 'two_handed', stats: { atk: 28, mag: 22, def: 8, spd: 16, crit: 7, hpBonus: 54, wardBonus: 28 }, lore: 'Feathered throwing lance tipped in glowing jade.' },
      { name: 'Sun-Calendar Buckler', slot: 'Off-Hand', rarity: 'Legendary', icon: 'item_std_hoplon_rim', stats: { atk: 12, mag: 18, def: 24, spd: 12, crit: 6, hpBonus: 68, wardBonus: 62 }, lore: 'Round golden calendar shield humming with wind.' },
      { name: 'Quetzal Wing Sandals', slot: 'Feet', rarity: 'Advanced', icon: 'item_raid_chalk_treads', stats: { atk: 9, mag: 11, def: 12, spd: 19, crit: 6, hpBonus: 42, wardBonus: 26 }, lore: 'Feather-buckled mountain sandals for high cloud terraces.' },
      { name: 'Jade Temple Greaves', slot: 'Legs', rarity: 'Standard', icon: 'item_orn_legs', stats: { atk: 9, mag: 10, def: 15, spd: 10, crit: 4, hpBonus: 48, wardBonus: 24 }, lore: 'Carved green-stone shin guards wrapped in gold cord.' },
    ],
  },
  {
    immortalId: 'immortal_shiva',
    prefix: 'shiva',
    ultra: {
      name: 'Trishula & Pinaka of Shiva',
      slot: 'Weapon',
      icon: 'item_orn_brahmanda_scepter',
      weaponHandedness: 'two_handed',
      stats: { atk: 62, mag: 68, def: 28, spd: 32, crit: 26, hpBonus: 270, wardBonus: 215, resBonus: 18 },
      perk: 'Third-Eye Dissolution: +48% Fire/Astral DMG, 55% Ward Pierce, 48% Echo Strike (85% dmg), and +24% Crit.',
      mythicMod: { elementBonus: 'fire', bonusPct: 48, wardPiercePct: 55, echoStrikeChance: 0.48, echoStrikeMultPct: 85, critBonus: 24, bossDmgBonusPct: 38, synergyBonus: 0.35 },
      lore: 'Shiva’s sacred three-pronged Trishula and celestial Pinaka bow, balancing creation, preservation, and cosmic dissolution.',
    },
    mythics: [
      {
        name: 'Crescent Ash-Bhasma Crown',
        slot: 'Helmet',
        icon: 'item_crown_duelist_astral_tiara',
        stats: { atk: 24, mag: 36, def: 24, spd: 18, crit: 12, hpBonus: 145, wardBonus: 110, resBonus: 12 },
        perk: 'Third Eye Opened: +26% Fire & Astral DMG, 30% Ward Pierce, and +14% Crit Chance.',
        mythicMod: { elementBonus: 'astral', bonusPct: 26, wardPiercePct: 30, critBonus: 14 },
        lore: 'Saffron-and-violet crescent diadem dusted with sacred white ash.',
      },
      {
        name: 'Tandava Cosmic Ring-Shroud',
        slot: 'Armor',
        icon: 'item_orn_demiurge_raiment',
        stats: { atk: 24, mag: 34, def: 32, spd: 18, crit: 10, hpBonus: 195, wardBonus: 125, resBonus: 13 },
        perk: 'Dance of Creation: +22% Ward Shield, +18% Ward Regen, and +14 Resource on hit.',
        mythicMod: { elementBonus: 'fire', bonusPct: 20, wardShieldPct: 22, wardRegenPct: 18, resourceOnAttack: 14 },
        lore: 'Ceremonial cosmic silk encircled by floating rings of saffron flame.',
      },
      {
        name: 'Damaru Rhythm Relic',
        slot: 'Off-Hand',
        icon: 'item_leg_veda_yantra_wheel',
        stats: { atk: 20, mag: 32, def: 22, spd: 20, crit: 10, hpBonus: 140, wardBonus: 120, resBonus: 11 },
        perk: 'Cosmic Pulse: +30% Synergy Bonus, 30% Echo Strike, and +22% Astral DMG.',
        mythicMod: { elementBonus: 'astral', bonusPct: 22, synergyBonus: 0.3, echoStrikeChance: 0.3, echoStrikeMultPct: 60 },
        lore: 'Two-headed cosmic hand-drum beating the cadence of universes.',
      },
    ],
    normalGear: [
      { name: 'Saffron-Ash Quarterstaff', slot: 'Weapon', rarity: 'Ornate', icon: 'item_adv_agni_censer_staff', weaponHandedness: 'two_handed', weaponType: 'quarterstaff', stats: { atk: 24, mag: 26, def: 10, spd: 15, crit: 7, hpBonus: 58, wardBonus: 32 }, lore: 'Copper-capped sacred staff glowing with violet embers.' },
      { name: 'Rudraksha Cosmic Beads', slot: 'Amulet', rarity: 'Legendary', icon: 'item_std_carnelian_beads', stats: { atk: 14, mag: 20, def: 12, spd: 14, crit: 7, hpBonus: 58, wardBonus: 46 }, lore: 'Sacred lotus-seed rosary vibrating with meditative power.' },
      { name: 'Sanctum Dancer Anklets', slot: 'Feet', rarity: 'Advanced', icon: 'item_raid_chalk_treads', stats: { atk: 10, mag: 12, def: 12, spd: 19, crit: 6, hpBonus: 42, wardBonus: 26 }, lore: 'Bronze bell anklets worn amidst cosmic ash storms.' },
      { name: 'Violet Lotus Dhoti-Greaves', slot: 'Legs', rarity: 'Standard', icon: 'item_orn_legs', stats: { atk: 8, mag: 12, def: 14, spd: 11, crit: 4, hpBonus: 48, wardBonus: 28 }, lore: 'Embroidered temple wraps woven with fireproof silk.' },
    ],
  },
  {
    immortalId: 'immortal_sun_wukong',
    prefix: 'wukong',
    ultra: {
      name: 'Ruyi Jingu Bang, Compliant Golden Rod',
      slot: 'Weapon',
      icon: 'item_greece_keraunos_staff',
      weaponHandedness: 'two_handed',
      weaponType: 'quarterstaff',
      stats: { atk: 70, mag: 50, def: 30, spd: 34, crit: 28, hpBonus: 280, wardBonus: 195, resBonus: 17 },
      perk: 'Heaven’s Equal: +48% Physical DMG, 55% DEF/Ward Pierce, 55% Echo Strike (85% dmg), +28% Crit & Double Monk Flow.',
      mythicMod: { elementBonus: 'physical', bonusPct: 48, wardPiercePct: 55, echoStrikeChance: 0.55, echoStrikeMultPct: 85, critBonus: 28, bossDmgBonusPct: 40, monkDoubleFlowOnShift: true, freeSkillChance: 0.28 },
      lore: 'The 13,500-jin golden-hooped iron pillar claimed from the Dragon King’s palace by Sun Wukong, the Great Sage.',
    },
    mythics: [
      {
        name: 'Phoenix-Feather Golden Crown',
        slot: 'Helmet',
        icon: 'item_crown_t10_pendragon_crown',
        stats: { atk: 30, mag: 24, def: 24, spd: 22, crit: 13, hpBonus: 150, wardBonus: 100, resBonus: 11 },
        perk: '72 Transformations: 32% Echo Strike, +24% Physical DMG, and +16% Crit Chance.',
        mythicMod: { elementBonus: 'physical', bonusPct: 24, echoStrikeChance: 0.32, echoStrikeMultPct: 60, critBonus: 16 },
        lore: 'Twin crimson-gold phoenix plumes crowning the Great Sage’s circlet.',
      },
      {
        name: 'Jade Cloud-Sovereign Brigandine',
        slot: 'Armor',
        icon: 'item_orn_crimson_shinobi_garb',
        stats: { atk: 28, mag: 24, def: 34, spd: 20, crit: 10, hpBonus: 205, wardBonus: 115, resBonus: 12 },
        perk: 'Dragon-Palace Mail: +26% Physical/Wind DMG, -18% Incoming DMG, and +22% Ward Shield.',
        mythicMod: { elementBonus: 'wind', bonusPct: 26, incomingDmgReducePct: 18, wardShieldPct: 22 },
        lore: 'Golden dragon-scale chainmail gifted by the Ao Kuang sea palace.',
      },
      {
        name: 'Somersault Cloud-Step Boots',
        slot: 'Feet',
        icon: 'item_raid_chalk_treads',
        stats: { atk: 24, mag: 18, def: 18, spd: 32, crit: 12, hpBonus: 130, wardBonus: 90, resBonus: 10 },
        perk: 'Ten-Thousand-Li Leap: 25% Free Skill Cast, +22% Wind/Physical DMG, and +15% Crit.',
        mythicMod: { elementBonus: 'wind', bonusPct: 22, freeSkillChance: 0.25, critBonus: 15, bossDmgBonusPct: 18 },
        lore: 'Jade-and-gold cloud-walking boots soaring 108,000 miles in one bound.',
      },
    ],
    normalGear: [
      { name: 'Imperial Jade War-Staff', slot: 'Weapon', rarity: 'Ornate', icon: 'item_greece_keraunos_staff', weaponHandedness: 'two_handed', weaponType: 'quarterstaff', stats: { atk: 30, mag: 16, def: 10, spd: 16, crit: 8, hpBonus: 62, wardBonus: 28 }, lore: 'Carved luminous jade pole capped in beaten cloud-gold.' },
      { name: 'Cloud-Palace Jade Seal', slot: 'Amulet', rarity: 'Legendary', icon: 'item_leg_jade_seal_haojing', stats: { atk: 16, mag: 16, def: 12, spd: 15, crit: 7, hpBonus: 58, wardBonus: 42 }, lore: 'Imperial court seal radiating auspicious green light.' },
      { name: 'Jade Sage Arm-Targe', slot: 'Off-Hand', rarity: 'Advanced', icon: 'item_basic_reed_buckler', stats: { atk: 10, mag: 10, def: 18, spd: 11, crit: 5, hpBonus: 54, wardBonus: 44 }, lore: 'Light jade disc strapped to the forearm for parrying staves.' },
      { name: 'Cloud-Gold Brigand Greaves', slot: 'Legs', rarity: 'Standard', icon: 'item_orn_legs', stats: { atk: 10, mag: 8, def: 15, spd: 12, crit: 4, hpBonus: 50, wardBonus: 24 }, lore: 'Flexible lacquered battle-greaves worn in celestial skirmishes.' },
    ],
  },
  {
    immortalId: 'immortal_thor',
    prefix: 'thor',
    ultra: {
      name: 'Mjölnir, Hammer of Midgard',
      slot: 'Weapon',
      icon: 'item_raid_royal_oak_club',
      weaponHandedness: 'one_handed',
      stats: { atk: 72, mag: 62, def: 34, spd: 32, crit: 28, hpBonus: 310, wardBonus: 0, resBonus: 18 },
      perk: 'Thunderer of Fire & Frost: +48% Storm DMG, 55% DEF/Ward Pierce, 50% Echo Strike (85% dmg), +26% Crit & +42% Boss DMG.',
      mythicMod: { elementBonus: 'storm', bonusPct: 48, wardPiercePct: 55, echoStrikeChance: 0.5, echoStrikeMultPct: 85, critBonus: 26, bossDmgBonusPct: 42, elementalProc: { element: 'storm', chance: 0.65, powerPct: 90 } },
      lore: 'The short-handled dwarven storm-hammer forged by Brokkr and Sindri; awakened in Iceland’s Glacial Caldera where magma meets eternal ice.',
    },
    mythics: [
      {
        name: 'Megingjörð, Belt of Might',
        slot: 'Armor',
        icon: 'item_orn_warlord_mantle',
        stats: { atk: 34, mag: 28, def: 40, spd: 18, crit: 11, hpBonus: 245, wardBonus: 130, resBonus: 13 },
        perk: 'Doubled Strength: +28% Physical & Storm DMG, +26% Boss Damage, and -16% Incoming Damage.',
        mythicMod: { elementBonus: 'physical', bonusPct: 28, bossDmgBonusPct: 26, incomingDmgReducePct: 16 },
        lore: 'Runed iron-and-dragonhide war-girdle that doubles the mighty strength of the Thunder God.',
      },
      {
        name: 'Járngreipr, Iron Storm-Gauntlets',
        slot: 'Off-Hand',
        icon: 'item_orn_caldera_tower',
        stats: { atk: 30, mag: 26, def: 36, spd: 18, crit: 12, hpBonus: 180, wardBonus: 145, resBonus: 13 },
        perk: 'Mjölnir Grip: +28% Ward Shield, +18% Ward Regen, and reflects 24% incoming damage.',
        mythicMod: { elementBonus: 'storm', bonusPct: 20, wardShieldPct: 28, wardRegenPct: 18, thornsReflectPct: 24 },
        lore: 'Heavy dwarven iron gauntlets required to catch Mjölnir as it returns through volcanic gale.',
      },
      {
        name: 'Helm of the Aurora Caldera',
        slot: 'Helmet',
        icon: 'item_crown_t10_pendragon_crown',
        stats: { atk: 28, mag: 34, def: 28, spd: 20, crit: 13, hpBonus: 175, wardBonus: 120, resBonus: 13 },
        perk: 'Fire & Ice Sovereign: +26% Storm/Fire/Water DMG, +20% Resistance, and 28% Echo Strike.',
        mythicMod: { elementBonus: 'storm', bonusPct: 26, resistancePct: 20, echoStrikeChance: 0.28, echoStrikeMultPct: 60 },
        lore: 'Winged basalt-and-glacier crown shimmering with emerald northern lights.',
      },
    ],
    normalGear: [
      { name: 'Basalt Caldera War-Hammer', slot: 'Weapon', rarity: 'Ornate', icon: 'item_raid_royal_oak_club', weaponHandedness: 'one_handed', stats: { atk: 33, mag: 20, def: 12, spd: 15, crit: 8, hpBonus: 78, wardBonus: 36 }, lore: 'Columnar basalt hammer pulsing with geothermal lightning.' },
      { name: 'Aurora Runestone Buckler', slot: 'Off-Hand', rarity: 'Legendary', icon: 'item_rome_eagle_scutum', stats: { atk: 14, mag: 16, def: 28, spd: 10, crit: 6, hpBonus: 88, wardBonus: 72 }, lore: 'Glacial-iron round shield inlaid with glowing volcanic glass.' },
      { name: 'Glacier-Crest Viking Greaves', slot: 'Legs', rarity: 'Advanced', icon: 'item_orn_legs', stats: { atk: 14, mag: 12, def: 20, spd: 12, crit: 5, hpBonus: 66, wardBonus: 34 }, lore: 'Fur-trimmed basalt mail forged for Iceland’s storm ridges.' },
      { name: 'Volcanic Frost-Treads', slot: 'Feet', rarity: 'Standard', icon: 'item_raid_chalk_treads', stats: { atk: 10, mag: 10, def: 15, spd: 18, crit: 6, hpBonus: 52, wardBonus: 28 }, lore: 'Obsidian-cleated Nordic boots immune to lava crust and black ice.' },
    ],
  },
  {
    immortalId: 'immortal_huracan',
    prefix: 'huracan',
    ultra: {
      name: 'Tempest Crown of Huracán',
      slot: 'Helmet',
      icon: 'item_crown_t7_wyrmcrest_horns',
      stats: { atk: 58, mag: 64, def: 32, spd: 34, crit: 26, hpBonus: 270, wardBonus: 215, resBonus: 18 },
      perk: 'Eye of the Hurricane: +46% Wind/Storm DMG, 50% Ward Pierce, 50% Echo Strike (85% dmg), and +22% Crit.',
      mythicMod: { elementBonus: 'wind', bonusPct: 46, wardPiercePct: 50, echoStrikeChance: 0.5, echoStrikeMultPct: 85, critBonus: 22, bossDmgBonusPct: 36, freeSkillChance: 0.28 },
      lore: 'Feathered violet-lightning crown forged atop sunken Caribbean galleons inside Huracán’s eternal cyclone.',
    },
    mythics: [
      {
        name: 'Scepter of the Caribbean Gale',
        slot: 'Weapon',
        icon: 'item_greece_keraunos_staff',
        weaponHandedness: 'two_handed',
        stats: { atk: 36, mag: 38, def: 14, spd: 22, crit: 12, hpBonus: 135, wardBonus: 95, resBonus: 11 },
        perk: 'Spiral Squall: +28% Wind & Storm DMG and 32% Echo Strike (60% dmg).',
        mythicMod: { elementBonus: 'storm', bonusPct: 28, echoStrikeChance: 0.32, echoStrikeMultPct: 60 },
        lore: 'Obsidian storm-rod crowned with crackling purple hurricane fire.',
      },
      {
        name: 'Eyewall Feather-Storm Shroud',
        slot: 'Armor',
        icon: 'item_adv_astral_silk_robe',
        stats: { atk: 24, mag: 32, def: 30, spd: 20, crit: 10, hpBonus: 190, wardBonus: 120, resBonus: 12 },
        perk: 'Hurricane Drift: +24% Wind DMG, -18% Incoming Damage, and +22% Ward Shield.',
        mythicMod: { elementBonus: 'wind', bonusPct: 24, incomingDmgReducePct: 18, wardShieldPct: 22 },
        lore: 'Slate-and-indigo plume cloak swirling perpetually as though caught in an invisible gale.',
      },
      {
        name: 'Storm-Hearth Heartstone',
        slot: 'Amulet',
        icon: 'item_adv_stepwell_astrolabe',
        stats: { atk: 24, mag: 30, def: 18, spd: 20, crit: 11, hpBonus: 145, wardBonus: 105, resBonus: 11 },
        perk: 'Tempest Hearth: +16 Resource on hit, +24% Synergy Bonus, and 50% Burning on hit.',
        mythicMod: { elementBonus: 'storm', bonusPct: 20, resourceOnAttack: 16, synergyBonus: 0.24, statusOnHit: { id: 'burning', chance: 0.5 } },
        lore: 'Lightning-fused glass medallion pulsing with twin gale and flame embers.',
      },
    ],
    normalGear: [
      { name: 'Galleon Storm-Pike', slot: 'Weapon', rarity: 'Ornate', icon: 'item_raid_leek_lance', weaponHandedness: 'one_handed', stats: { atk: 27, mag: 20, def: 8, spd: 16, crit: 7, hpBonus: 54, wardBonus: 28 }, lore: 'Barnacle-encrusted boarding spear struck by purple Caribbean lightning.' },
      { name: 'Barbados Reef Buckler', slot: 'Off-Hand', rarity: 'Legendary', icon: 'item_orn_caldera_tower', stats: { atk: 10, mag: 16, def: 24, spd: 12, crit: 6, hpBonus: 66, wardBonus: 60 }, lore: 'Copper-bound coral shield carved with swirling cyclone sigils.' },
      { name: 'Squall-Runner Greaves', slot: 'Legs', rarity: 'Advanced', icon: 'item_orn_legs', stats: { atk: 10, mag: 12, def: 15, spd: 14, crit: 5, hpBonus: 48, wardBonus: 28 }, lore: 'Salt-cured greaves built to hold fast across pitched decks.' },
      { name: 'Tradewind Boots', slot: 'Feet', rarity: 'Standard', icon: 'item_raid_chalk_treads', stats: { atk: 8, mag: 9, def: 11, spd: 17, crit: 5, hpBonus: 40, wardBonus: 24 }, lore: 'Lightweight feathered boots favored by island mariners.' },
    ],
  },
  {
    immortalId: 'immortal_inti',
    prefix: 'inti',
    ultra: {
      name: 'Solar Zenith Mirror & Halberd of Inti',
      slot: 'Weapon',
      icon: 'item_weapon_firepike',
      weaponHandedness: 'two_handed',
      stats: { atk: 64, mag: 70, def: 28, spd: 30, crit: 26, hpBonus: 280, wardBonus: 220, resBonus: 18 },
      perk: 'Coronal Convergence: +48% Fire/Astral DMG, 55% DEF/RES Pierce, 48% Echo Strike (85% dmg), +24% Crit & 75% Burning.',
      mythicMod: { elementBonus: 'fire', bonusPct: 48, wardPiercePct: 55, echoStrikeChance: 0.48, echoStrikeMultPct: 85, critBonus: 24, statusOnHit: { id: 'burning', chance: 0.75 }, bossDmgBonusPct: 38 },
      lore: 'The blazing golden sun-halberd of Inti, paired with a miniature Andean armillary focus reflecting unquenchable noon light.',
    },
    mythics: [
      {
        name: 'Andean Golden Sun-Mask',
        slot: 'Helmet',
        icon: 'item_crown_t10_pendragon_crown',
        stats: { atk: 26, mag: 36, def: 26, spd: 16, crit: 12, hpBonus: 155, wardBonus: 115, resBonus: 12 },
        perk: 'Noon Radiance: +28% Fire & Astral DMG and +20% Resistance.',
        mythicMod: { elementBonus: 'fire', bonusPct: 28, resistancePct: 20, critBonus: 14 },
        lore: 'Beaten gold sun-ray mask forged in the Cuzco Coricancha.',
      },
      {
        name: 'Coricancha Sun-Plate',
        slot: 'Armor',
        icon: 'item_orn_demiurge_raiment',
        stats: { atk: 26, mag: 34, def: 36, spd: 14, crit: 10, hpBonus: 210, wardBonus: 130, resBonus: 13 },
        perk: 'Zenith Aegis: +26% Ward Shield, reflects 22% incoming damage, and -16% Incoming DMG.',
        mythicMod: { elementBonus: 'fire', bonusPct: 18, wardShieldPct: 26, thornsReflectPct: 22, incomingDmgReducePct: 16 },
        lore: 'Burnished gold cuirass set with emerald mountain plaques.',
      },
      {
        name: 'Observatory Armillary Focus',
        slot: 'Off-Hand',
        icon: 'item_leg_veda_yantra_wheel',
        stats: { atk: 20, mag: 34, def: 22, spd: 18, crit: 11, hpBonus: 145, wardBonus: 125, resBonus: 12 },
        perk: 'Refracted Beam: +26% Astral/Fire DMG, +16% Crit Chance, and 28% Echo Strike.',
        mythicMod: { elementBonus: 'astral', bonusPct: 26, critBonus: 16, echoStrikeChance: 0.28, echoStrikeMultPct: 60 },
        lore: 'Gyroscopic bronze sun-ring that aligns automatically with solstice rays.',
      },
    ],
    normalGear: [
      { name: 'Chavín Solar Spear', slot: 'Weapon', rarity: 'Ornate', icon: 'item_weapon_firepike', weaponHandedness: 'one_handed', stats: { atk: 28, mag: 24, def: 9, spd: 14, crit: 7, hpBonus: 58, wardBonus: 32 }, lore: 'Gold-inlaid ceremonial spear gleaming fiercely in mountain air.' },
      { name: 'Patagonian Sun-Crest', slot: 'Amulet', rarity: 'Legendary', icon: 'item_adv_stepwell_astrolabe', stats: { atk: 14, mag: 20, def: 12, spd: 14, crit: 7, hpBonus: 56, wardBonus: 48 }, lore: 'Engraved golden disc radiating dry Andean heat.' },
      { name: 'Inca Terraced Greaves', slot: 'Legs', rarity: 'Advanced', icon: 'item_orn_legs', stats: { atk: 11, mag: 13, def: 17, spd: 11, crit: 5, hpBonus: 54, wardBonus: 30 }, lore: 'Bronze shin-guards etched with stepped condor motifs.' },
      { name: 'Glacier-Peak Sun-Treads', slot: 'Feet', rarity: 'Standard', icon: 'item_raid_chalk_treads', stats: { atk: 8, mag: 10, def: 13, spd: 16, crit: 5, hpBonus: 44, wardBonus: 26 }, lore: 'Fleece-lined solar-buckled mountain boots.' },
    ],
  },
];

const IMMORTAL_ULTRA_MAP: Record<ImmortalId, LootItemTemplate> = {} as Record<ImmortalId, LootItemTemplate>;
const IMMORTAL_MYTHICS_MAP: Record<ImmortalId, LootItemTemplate[]> = {} as Record<ImmortalId, LootItemTemplate[]>;
const IMMORTAL_NORMAL_MAP: Record<ImmortalId, LootItemTemplate[]> = {} as Record<ImmortalId, LootItemTemplate[]>;

export const IMMORTAL_LOOT_TEMPLATES: LootItemTemplate[] = [];

for (const seed of IMMORTAL_LOOT_SEEDS) {
  const imm = IMMORTAL_ENCOUNTERS[seed.immortalId];
  const ultraTpl: LootItemTemplate = {
    templateId: `imm_ultra_${seed.prefix}`,
    name: seed.ultra.name,
    slot: seed.ultra.slot,
    rarity: 'Mythic',
    isUltraMythic: true,
    isRaidGear: true,
    isRaidMythic: true,
    raidBossId: seed.immortalId,
    sourceEnemyIds: [seed.immortalId],
    biome: imm.biome,
    minTier: 10,
    icon: seed.ultra.icon,
    ...(seed.ultra.weaponHandedness ? { weaponHandedness: seed.ultra.weaponHandedness } : {}),
    ...(seed.ultra.weaponType ? { weaponType: seed.ultra.weaponType } : {}),
    baseStats: seed.ultra.stats,
    mythicAbility: {
      type: 'skill_altering',
      title: `${imm.name} Sovereign Relic`,
      description: seed.ultra.perk,
    },
    mythicMod: {
      synergyBonus: 0.35,
      critBonus: 18,
      bossDmgBonusPct: 35,
      elementBonus: imm.element,
      bonusPct: 44,
      incomingDmgReducePct: 12,
      ...seed.ultra.mythicMod,
    },
    lore: seed.ultra.lore,
  };
  IMMORTAL_ULTRA_MAP[seed.immortalId] = ultraTpl;
  IMMORTAL_LOOT_TEMPLATES.push(ultraTpl);

  const mythics: LootItemTemplate[] = seed.mythics.map((m, idx) => ({
    templateId: `imm_mythic_${seed.prefix}_${idx + 1}`,
    name: m.name,
    slot: m.slot,
    rarity: 'Mythic',
    isRaidGear: true,
    isRaidMythic: true,
    raidBossId: seed.immortalId,
    sourceEnemyIds: [seed.immortalId],
    biome: imm.biome,
    minTier: 9,
    icon: m.icon,
    ...(m.weaponHandedness ? { weaponHandedness: m.weaponHandedness } : {}),
    ...(m.weaponType ? { weaponType: m.weaponType } : {}),
    baseStats: m.stats,
    mythicAbility: {
      type: 'skill_altering',
      title: m.name,
      description: m.perk,
    },
    mythicMod: {
      synergyBonus: 0.18,
      critBonus: 8,
      elementBonus: imm.element,
      bonusPct: 20,
      incomingDmgReducePct: 6,
      ...m.mythicMod,
    },
    lore: m.lore,
  }));
  IMMORTAL_MYTHICS_MAP[seed.immortalId] = mythics;
  IMMORTAL_LOOT_TEMPLATES.push(...mythics);

  const normals: LootItemTemplate[] = seed.normalGear.map((g, idx) => ({
    templateId: `imm_gear_${seed.prefix}_${idx + 1}`,
    name: g.name,
    slot: g.slot,
    rarity: g.rarity,
    isRaidGear: true,
    raidBossId: seed.immortalId,
    sourceEnemyIds: [seed.immortalId],
    biome: imm.biome,
    minTier: 9,
    icon: g.icon,
    ...(g.weaponHandedness ? { weaponHandedness: g.weaponHandedness } : {}),
    ...(g.weaponType ? { weaponType: g.weaponType } : {}),
    baseStats: g.stats,
    lore: g.lore,
  }));
  IMMORTAL_NORMAL_MAP[seed.immortalId] = normals;
  IMMORTAL_LOOT_TEMPLATES.push(...normals);
}

export function getImmortalLootBundle(immortalId: ImmortalId): {
  ultra: LootItemTemplate;
  mythics: LootItemTemplate[];
  normalGear: LootItemTemplate[];
} {
  return {
    ultra: IMMORTAL_ULTRA_MAP[immortalId],
    mythics: IMMORTAL_MYTHICS_MAP[immortalId] ?? [],
    normalGear: IMMORTAL_NORMAL_MAP[immortalId] ?? [],
  };
}

type ImmortalCascadeStep = 'white' | 'green' | 'blue' | 'purple' | 'red' | 'mythic' | 'ultra_mythic';

const IMMORTAL_CASCADE_ORDER: readonly ImmortalCascadeStep[] = [
  'white',
  'green',
  'blue',
  'purple',
  'red',
  'mythic',
  'ultra_mythic',
] as const;

function rollImmortalCascadeRarity(minFloor: ImmortalCascadeStep = 'white'): ImmortalCascadeStep {
  let rolled: ImmortalCascadeStep = 'white';
  if (Math.random() < 1 / 4000) rolled = 'ultra_mythic';
  else if (Math.random() < 1 / 1000) rolled = 'mythic';
  else if (Math.random() < 1 / 200) rolled = 'red';
  else if (Math.random() < 1 / 50) rolled = 'purple';
  else if (Math.random() < 1 / 15) rolled = 'blue';
  else if (Math.random() < 1 / 7) rolled = 'green';

  const rolledIdx = IMMORTAL_CASCADE_ORDER.indexOf(rolled);
  const minIdx = IMMORTAL_CASCADE_ORDER.indexOf(minFloor);
  return rolledIdx < minIdx ? IMMORTAL_CASCADE_ORDER[minIdx] : rolled;
}

function cascadeStepToLootRarity(step: ImmortalCascadeStep): LootRarity {
  switch (step) {
    case 'ultra_mythic':
    case 'mythic':
      return 'Mythic';
    case 'red':
      return 'Ornate';
    case 'purple':
      return 'Legendary';
    case 'blue':
      return 'Advanced';
    case 'green':
      return 'Standard';
    case 'white':
    default:
      return 'Basic';
  }
}

function rollSingleImmortalThemedItem(
  immortalId: ImmortalId,
  minFloor: ImmortalCascadeStep,
  usedIds: Set<string>,
  now: number,
  slotIdx: number
): LootItemInstance | null {
  const imm = IMMORTAL_ENCOUNTERS[immortalId];
  const bundle = getImmortalLootBundle(immortalId);
  if (!imm) return null;

  const rolled = rollImmortalCascadeRarity(minFloor);
  const startIdx = IMMORTAL_CASCADE_ORDER.indexOf(rolled);

  for (let idx = startIdx; idx >= 0; idx--) {
    const step = IMMORTAL_CASCADE_ORDER[idx];
    if (step === 'ultra_mythic') {
      if (bundle.ultra && !usedIds.has(bundle.ultra.templateId)) {
        usedIds.add(bundle.ultra.templateId);
        return {
          instanceId: `ultra-mythic-${now}-${slotIdx}-${Math.random().toString(36).slice(2, 7)}`,
          templateId: bundle.ultra.templateId,
          rarity: 'Mythic',
          rarityRollPct: 800,
          dropBiome: imm.biome,
          acquiredAtTurnOrTime: now + slotIdx,
        };
      }
      continue;
    }
    if (step === 'mythic') {
      if (bundle.mythics.length > 0) {
        const unpicked = bundle.mythics.filter((m) => !usedIds.has(m.templateId));
        const pool = unpicked.length > 0 ? unpicked : bundle.mythics;
        const picked = pool[Math.floor(Math.random() * pool.length)];
        if (picked) {
          usedIds.add(picked.templateId);
          const instId = `mythic-${now}-${slotIdx}-${Math.random().toString(36).slice(2, 7)}`;
          return {
            instanceId: instId,
            templateId: picked.templateId,
            rarity: 'Mythic',
            rarityRollPct: 800,
            dropBiome: imm.biome,
            affixes: rollProceduralAffixesForItem(picked, 'Mythic', 10, instId),
            acquiredAtTurnOrTime: now + slotIdx,
          };
        }
      }
      continue;
    }
    if (bundle.normalGear.length > 0) {
      const unpicked = bundle.normalGear.filter((g) => !usedIds.has(g.templateId));
      const pool = unpicked.length > 0 ? unpicked : bundle.normalGear;
      const picked = pool[Math.floor(Math.random() * pool.length)];
      if (picked) {
        usedIds.add(picked.templateId);
        const effRarity = cascadeStepToLootRarity(step);
        const instId = `imm-gear-${now}-${slotIdx}-${Math.random().toString(36).slice(2, 7)}`;
        return {
          instanceId: instId,
          templateId: picked.templateId,
          rarity: effRarity,
          rarityRollPct: rollRarityRollPct(effRarity),
          dropBiome: imm.biome,
          affixes: rollProceduralAffixesForItem(picked, effRarity, 10, instId),
          acquiredAtTurnOrTime: now + slotIdx,
        };
      }
    }
  }
  return null;
}

/**
 * Rolls a guaranteed item from a Realm God's themed drop table using the unified
 * Realm Bosses / Raids rarity cascade (1/4000 Ultra-Mythic, 1/1000 Mythic, 1/200 Red,
 * 1/50 Purple, 1/15 Blue, 1/7 Green, White remainder; primary slot min floor Blue).
 */
export function rollImmortalStandardLootDrop(immortalId: ImmortalId): LootItemInstance | null {
  return rollSingleImmortalThemedItem(immortalId, 'blue', new Set<string>(), Date.now(), 0);
}

/**
 * Rolls unified Realm Boss / Raid Tier 10 Damage-Push rewards strictly from the Immortal's
 * own themed drop table (1 Ultra-Mythic at 1/4000, 3 Mythics at 1/1000, and Normal Gear)
 * using the unified top-down rarity cascade, guaranteed multi-item slots (2-3 items on seal break),
 * and biome/essence crafting materials.
 */
export function rollImmortalReckoningRewards(
  immortalId: ImmortalId,
  damageDealt: number,
  sealJustBroken: boolean,
  _heroArchetype?: ArchetypeId,
  _ascensionId?: ClassAscensionId | null
): {
  xpGained: number;
  goldGained: number;
  soulsGained: number;
  reapedSoulsGained: number;
  droppedLoot: LootItemInstance[];
  droppedConsumables: ConsumableDrops;
} {
  const now = Date.now();
  const dmg = Math.max(0, Math.floor(damageDealt));
  const imm = IMMORTAL_ENCOUNTERS[immortalId];

  if (dmg <= 0 || !imm) {
    return {
      xpGained: 0,
      goldGained: 0,
      soulsGained: 0,
      reapedSoulsGained: 0,
      droppedLoot: [],
      droppedConsumables: { healthPotions: 0, manaPotions: 0, energyPotions: 0 },
    };
  }

  const sealBroken = dmg >= imm.sealDamageThreshold;
  const xpGained = Math.max(
    1_200,
    Math.round(Math.min(1_500_000, Math.pow(dmg, 0.72) * 2.4 + (sealBroken ? 95_000 : 0)))
  );
  const goldGained = Math.max(
    250,
    Math.round(Math.min(125_000, Math.pow(dmg, 0.56) * 1.8 + (sealBroken ? 6_500 : 0)))
  );
  const soulsGained = Math.max(
    35,
    Math.round(Math.min(15_000, 35 + Math.pow(dmg, 0.52) * 0.55 + (sealBroken ? 450 : 0)))
  );
  const reapedSoulsGained =
    dmg >= 25_000
      ? Math.min(35, Math.max(1, Math.floor(Math.sqrt(dmg / 22_000)) + (sealJustBroken ? 8 : sealBroken ? 3 : 0)))
      : 0;

  const droppedLoot: LootItemInstance[] = [];
  const usedIds = new Set<string>();

  // Unified Realm Bosses / Raids multi-item slots (2-3 items when seal is broken, 1-2 on lower damage)
  const rollCount = sealBroken
    ? dmg >= imm.sealDamageThreshold * 2.5
      ? 3
      : 2 + (Math.random() < 0.65 ? 1 : 0)
    : dmg >= 40_000
      ? 1 + (Math.random() < 0.5 ? 1 : 0)
      : 1;

  for (let i = 0; i < rollCount; i++) {
    const minFloor: ImmortalCascadeStep =
      i === 0 ? (sealBroken ? 'purple' : 'blue') : 'green';
    const item = rollSingleImmortalThemedItem(immortalId, minFloor, usedIds, now, i);
    if (item) droppedLoot.push(item);
  }

  const [primaryMat, secondaryMat] = getSalvageMaterialsForBiome(imm.biome);
  const craftingMaterials: Partial<Record<SalvageMaterialId, number>> = {
    [primaryMat]: sealBroken ? 2 : 1,
    [secondaryMat]: 1,
    void_star_fragments: sealBroken ? 3 : 1,
  };

  const spellCraftParts =
    sealBroken || dmg >= 40_000
      ? rollSpellCraftPartDrops({ enemyTier: 10, isBoss: true, isRaid: sealBroken })
      : {};

  return {
    xpGained,
    goldGained,
    soulsGained,
    reapedSoulsGained,
    droppedLoot,
    droppedConsumables: {
      healthPotions: sealBroken ? 3 : 2,
      manaPotions: sealBroken ? 3 : 2,
      energyPotions: 0,
      ...(sealBroken ? { cleansingPotions: 2, raidRunes: 1 } : { cleansingPotions: 1 }),
      craftingMaterials,
      ...(Object.keys(spellCraftParts).length > 0 ? { spellCraftParts } : {}),
      lootTier: 'realm_boss_or_raid',
    },
  };
}
