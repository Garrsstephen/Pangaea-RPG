import { ArchetypeId, ElementType, StatusEffectId } from './classData';
import {
  ClassAscensionId,
  EquipmentSlot,
  LootItemTemplate,
  LootStatTemplate,
  MythicCombatMod,
  RealmAffinity,
  WeaponHandedness,
} from '../types/game';
import { SpriteKey } from '../utils/pixelSprites';
import type { BiomeId, TileType } from './worldData';

// =============================================================================
// REALM AFFINITIES & COMBAT REALM RESOLUTION
// =============================================================================

export const ALL_REALMS: RealmAffinity[] = ['arid', 'coastal', 'alpine', 'forest', 'underworld'];

export const REALM_META: Record<
  RealmAffinity,
  {
    id: RealmAffinity;
    label: string;
    shortLabel: string;
    accentHex: string;
    elementBias: ElementType;
    statusBias: StatusEffectId;
    regionSummary: string;
  }
> = {
  arid: {
    id: 'arid',
    label: 'Arid Wastes',
    shortLabel: 'Arid',
    accentHex: '#F59E0B',
    elementBias: 'fire',
    statusBias: 'oiled',
    regionSummary: 'Saharan dunes, Nubian sun-temples & sunlit outback plains',
  },
  coastal: {
    id: 'coastal',
    label: 'Coastal Seas',
    shortLabel: 'Coastal',
    accentHex: '#38BDF8',
    elementBias: 'water',
    statusBias: 'drenched',
    regionSummary: 'British Channel ports, Aegean coastlines & Mediterranean tides',
  },
  alpine: {
    id: 'alpine',
    label: 'Alpine Peaks',
    shortLabel: 'Alpine',
    accentHex: '#A5F3FC',
    elementBias: 'storm',
    statusBias: 'slowed',
    regionSummary: 'Nordic fjords, Greenland glaciers & high mountain ridges',
  },
  forest: {
    id: 'forest',
    label: 'Wild Forests',
    shortLabel: 'Forest',
    accentHex: '#34D399',
    elementBias: 'earth',
    statusBias: 'venom',
    regionSummary: 'Celtic oaklands, continental glades & Asian bamboo groves',
  },
  underworld: {
    id: 'underworld',
    label: 'Underworld Rifts',
    shortLabel: 'Underworld',
    accentHex: '#E8A49A',
    elementBias: 'curse',
    statusBias: 'cursed',
    regionSummary: 'Tartarus depths, Stygian Soul-Rifts & Eastern crypts',
  },
};

export function resolveRealmFromBiome(
  biome?: BiomeId | string | null,
  enemyId?: string | null,
  tileType?: TileType | string | null,
  dungeonTheme?: string | null
): RealmAffinity {
  const eLower = (enemyId ?? '').toLowerCase();
  const dLower = (dungeonTheme ?? '').toLowerCase();
  if (
    eLower.includes('hades') ||
    eLower.includes('stygian') ||
    eLower.includes('tartarus') ||
    eLower.includes('charon') ||
    eLower.includes('cerberus') ||
    eLower.includes('megaera') ||
    eLower.includes('dracula') ||
    eLower.includes('vampire') ||
    eLower.includes('nosferatu') ||
    eLower.includes('rift') ||
    dLower.includes('tartarus') ||
    dLower.includes('stygian') ||
    dLower.includes('sanctum')
  ) {
    return 'underworld';
  }
  if (
    tileType === 'sand' ||
    tileType === 'ziggurat' ||
    tileType === 'sun_temple' ||
    tileType === 'red_outback' ||
    dLower.includes('pyramid')
  ) {
    return 'arid';
  }
  if (tileType === 'water' || tileType === 'labyrinth') {
    return 'coastal';
  }
  if (tileType === 'tundra' || tileType === 'mountain' || tileType === 'plateau') {
    return 'alpine';
  }

  switch (biome) {
    case 'africa':
    case 'australia':
    case 'south_america':
      return 'arid';
    case 'uk':
    case 'mediterranean':
    case 'southern_europe':
    case 'japan':
      return 'coastal';
    case 'scandinavia':
    case 'greenland':
    case 'north_america':
      return 'alpine';
    case 'eastern_europe':
    case 'ancient_greece':
      return 'underworld';
    case 'europe':
    case 'asia':
    default:
      return 'forest';
  }
}

// =============================================================================
// 8-LINEAGE MECHANIC HOOK DEFINITIONS & ICON/SLOT TABLES
// =============================================================================

const ROSTER_CLASSES: ArchetypeId[] = [
  'warrior',
  'mage',
  'rogue',
  'warden',
  'shadowmancer',
  'monk',
  'sword_dancer',
  'blood_mage',
  'skald',
];

const TIERS: Array<7 | 8 | 9 | 10> = [7, 8, 9, 10];

interface ClassMythicBlueprint {
  label: string;
  primaryElem: ElementType;
  hookField:
    | 'warriorDualWieldBonusStrikePct'
    | 'mageMultiElementEchoPct'
    | 'rogueDodgeBackstabPct'
    | 'wardenWardDetonationPct'
    | 'shadowmancerMirrorWraithPct'
    | 'monkStanceFlowLoopPct'
    | 'swordDancerSpiritTriggerPct'
    | 'bloodMageHpCastAmplifyPct'
    | 'omnimancerTriStatStrikePct'
    | 'skaldSongPowerPct';
  hookVerb: string;
  hookShortDesc: (pct: number) => string;
  slotsCycle: [EquipmentSlot, EquipmentSlot, EquipmentSlot, EquipmentSlot, EquipmentSlot];
  weaponType?: 'wand' | 'quarterstaff' | 'bow' | 'crossbow' | 'quiver';
  weaponHandedness: WeaponHandedness;
  iconsBySlot: Record<EquipmentSlot, SpriteKey>;
  ultraName: string;
  ultraSlot: EquipmentSlot;
  ultraIcon: SpriteKey;
  ultraTwist: string;
}

const CLASS_MYTHIC_BLUEPRINTS: Record<ArchetypeId, ClassMythicBlueprint> = {
  warrior: {
    label: 'Warrior (Bruiser)',
    primaryElem: 'physical',
    hookField: 'warriorDualWieldBonusStrikePct',
    hookVerb: 'Bruiser Twin-Strike',
    hookShortDesc: (pct) => `Dual-wielding fires an extra ${pct}% Bruiser cleave strike.`,
    slotsCycle: ['Weapon', 'Off-Hand', 'Armor', 'Legs', 'Helmet'],
    weaponHandedness: 'one_handed',
    iconsBySlot: {
      Weapon: 'item_orn_crimson_labrys',
      'Off-Hand': 'item_orn_caldera_tower',
      Armor: 'item_orn_warlord_mantle',
      Helmet: 'item_crown_t10_pendragon_crown',
      Legs: 'item_orn_legs',
      Feet: 'item_orn_feet',
      Amulet: 'item_rome_eagle_scutum',
    },
    ultraName: 'Aegisbreaker Pantheon Warcrown',
    ultraSlot: 'Helmet',
    ultraIcon: 'item_crown_t10_pendragon_crown',
    ultraTwist: 'Dual-wield unleashes an extra 110% Bruiser strike while Armor fortifies ATK & Guard.',
  },
  mage: {
    label: 'Omnimancer (Elementalist)',
    primaryElem: 'astral',
    hookField: 'mageMultiElementEchoPct',
    hookVerb: 'Elemental Echo',
    hookShortDesc: (pct) => `Spells trigger a ${pct}% cross-element echo strike.`,
    slotsCycle: ['Weapon', 'Off-Hand', 'Helmet', 'Armor', 'Amulet'],
    weaponHandedness: 'one_handed',
    iconsBySlot: {
      Weapon: 'item_orn_brahmanda_scepter',
      'Off-Hand': 'item_orn_oracle_pythia_censer',
      Helmet: 'item_crown_duelist_astral_tiara',
      Armor: 'item_orn_demiurge_raiment',
      Legs: 'item_orn_legs',
      Feet: 'item_orn_feet',
      Amulet: 'item_adv_stepwell_astrolabe',
    },
    ultraName: 'Primordial Aether Astrolabe',
    ultraSlot: 'Amulet',
    ultraIcon: 'item_adv_stepwell_astrolabe',
    ultraTwist:
      'Preserves Synergy Primers while firing 100% cross-element Astral echoes & Omnimancer Tri-Stat Convergence.',
  },
  rogue: {
    label: 'Rogue (Saboteur)',
    primaryElem: 'wind',
    hookField: 'rogueDodgeBackstabPct',
    hookVerb: 'Dodge Backstab',
    hookShortDesc: (pct) => `Evading an attack triggers a ${pct}% counter-backstab.`,
    slotsCycle: ['Weapon', 'Off-Hand', 'Feet', 'Armor', 'Helmet'],
    weaponType: 'bow',
    weaponHandedness: 'one_handed',
    iconsBySlot: {
      Weapon: 'item_orn_astral_runebow',
      'Off-Hand': 'item_orn_astral_quiver',
      Armor: 'item_orn_crimson_shinobi_garb',
      Helmet: 'item_orn_helmet',
      Legs: 'item_orn_legs',
      Feet: 'item_orn_feet',
      Amulet: 'item_std_carnelian_beads',
    },
    ultraName: 'Artemis Eclipse Moonbow',
    ultraSlot: 'Weapon',
    ultraIcon: 'item_orn_astral_runebow',
    ultraTwist: 'Dodging counter-stabs for 125% ATK while Criticals extend all DoTs and double volleys.',
  },
  warden: {
    label: 'Warden (Shapeshifter)',
    primaryElem: 'earth',
    hookField: 'wardenWardDetonationPct',
    hookVerb: 'Ward Detonation',
    hookShortDesc: (pct) => `Primal spells detonate ${pct}% Active Ward as Astral damage.`,
    slotsCycle: ['Weapon', 'Off-Hand', 'Armor', 'Helmet', 'Amulet'],
    weaponHandedness: 'two_handed',
    iconsBySlot: {
      Weapon: 'item_raid_royal_oak_club',
      'Off-Hand': 'item_leg_veda_yantra_wheel',
      Armor: 'item_orn_demiurge_raiment',
      Helmet: 'item_crown_t9_chancton_antlers',
      Legs: 'item_orn_legs',
      Feet: 'item_orn_feet',
      Amulet: 'item_orn_obsidian_heart_vessel',
    },
    ultraName: 'Pangaean Worldheart Core',
    ultraSlot: 'Amulet',
    ultraIcon: 'item_orn_obsidian_heart_vessel',
    ultraTwist:
      'Amplifies Spirit Resonance & Shapeshifter surges while detonating 120% Ward on spell casts.',
  },
  shadowmancer: {
    label: 'Shadowmancer (Realmshifter)',
    primaryElem: 'curse',
    hookField: 'shadowmancerMirrorWraithPct',
    hookVerb: 'Wraith Mirroring',
    hookShortDesc: (pct) =>
      `Spectral wraiths/summons strike at ${pct}% power & retain Shadow Combo stacks.`,
    slotsCycle: ['Weapon', 'Off-Hand', 'Armor', 'Legs', 'Helmet'],
    weaponHandedness: 'one_handed',
    iconsBySlot: {
      Weapon: 'item_orn_scorpion_stiletto',
      'Off-Hand': 'item_adv_astrologer_orb',
      Armor: 'item_leg_duat_star_mantle',
      Helmet: 'item_apep_crown_horizon_eater',
      Legs: 'item_orn_legs',
      Feet: 'item_orn_feet',
      Amulet: 'item_leg_jade_seal_haojing',
    },
    ultraName: 'Tezcatlipoca Obsidian Mirror-Crown',
    ultraSlot: 'Helmet',
    ultraIcon: 'item_apep_crown_horizon_eater',
    ultraTwist: 'Wraiths & summons strike at 110% Curse power while retaining Shadow Combo stacks.',
  },
  monk: {
    label: 'Monk (Physical Elementalist)',
    primaryElem: 'storm',
    hookField: 'monkStanceFlowLoopPct',
    hookVerb: 'Stance Flow Loop',
    hookShortDesc: (pct) => `Top-bar stance shifts double Flow & trigger a ${pct}% Hurricane Strike.`,
    slotsCycle: ['Weapon', 'Armor', 'Feet', 'Amulet', 'Legs'],
    weaponType: 'quarterstaff',
    weaponHandedness: 'two_handed',
    iconsBySlot: {
      Weapon: 'item_greece_keraunos_staff',
      'Off-Hand': 'item_std_carnelian_beads',
      Armor: 'item_adv_astral_silk_robe',
      Helmet: 'item_crown_t7_wyrmcrest_horns',
      Legs: 'item_orn_legs',
      Feet: 'item_raid_chalk_treads',
      Amulet: 'item_std_carnelian_beads',
    },
    ultraName: 'Vajra Nirvana Quarterstaff',
    ultraSlot: 'Weapon',
    ultraIcon: 'item_greece_keraunos_staff',
    ultraTwist: 'Grants Double Flow on top-bar Stance shifts and unleashes a 145% Storm Hurricane Strike.',
  },
  sword_dancer: {
    label: 'Sword-Dancer (Conjuration)',
    primaryElem: 'astral',
    hookField: 'swordDancerSpiritTriggerPct',
    hookVerb: 'Spirit Blade Trigger',
    hookShortDesc: (pct) =>
      `Conjured Spirit Blades trigger ${pct}% Shehai volleys on skills & Defend.`,
    slotsCycle: ['Weapon', 'Off-Hand', 'Armor', 'Amulet', 'Feet'],
    weaponHandedness: 'one_handed',
    iconsBySlot: {
      Weapon: 'item_orn_tezcat_mirror_blade',
      'Off-Hand': 'item_orn_scorpion_stiletto',
      Armor: 'item_orn_demiurge_raiment',
      Helmet: 'item_crown_duelist_astral_tiara',
      Legs: 'item_orn_legs',
      Feet: 'item_orn_feet',
      Amulet: 'item_leg_jade_seal_haojing',
    },
    ultraName: 'First Ansei Shehai Starblade',
    ultraSlot: 'Weapon',
    ultraIcon: 'item_apep_fangs_unlit_duat',
    ultraTwist:
      '+2 Max Spirit Blades (up to 8 on Master Ansei) and Defending unleashes 130% Astral Shehai Starblade volleys.',
  },
  blood_mage: {
    label: 'Blood Mage (Vampire)',
    primaryElem: 'blood',
    hookField: 'bloodMageHpCastAmplifyPct',
    hookVerb: 'Blood-Cast Amplification',
    hookShortDesc: (pct) => `Blood skills deal +${pct}% amplified damage with deep crimson drain.`,
    slotsCycle: ['Weapon', 'Off-Hand', 'Armor', 'Amulet', 'Helmet'],
    weaponHandedness: 'two_handed',
    iconsBySlot: {
      Weapon: 'item_orn_harbinger_scythe',
      'Off-Hand': 'item_adv_soma_chalice',
      Armor: 'item_orn_crimson_shinobi_garb',
      Helmet: 'item_crown_duelist_crimson_beret',
      Legs: 'item_orn_legs',
      Feet: 'item_orn_feet',
      Amulet: 'item_orn_obsidian_heart_vessel',
    },
    ultraName: 'Lilith Crimson Harvester Scythe',
    ultraSlot: 'Weapon',
    ultraIcon: 'item_orn_harbinger_scythe',
    ultraTwist:
      'Blood skills surge by +125% power with 30% Lifesteal and 100% Overheal/Bleed-to-Ward.',
  },
  exorcist: {
    label: 'Exorcist (Vampire)',
    primaryElem: 'blood',
    hookField: 'bloodMageHpCastAmplifyPct',
    hookVerb: 'Blood-Cast Amplification',
    hookShortDesc: (pct) => `Blood skills deal +${pct}% amplified damage with deep crimson drain.`,
    slotsCycle: ['Weapon', 'Off-Hand', 'Armor', 'Amulet', 'Helmet'],
    weaponHandedness: 'two_handed',
    iconsBySlot: {
      Weapon: 'item_orn_harbinger_scythe',
      'Off-Hand': 'item_adv_soma_chalice',
      Armor: 'item_orn_crimson_shinobi_garb',
      Helmet: 'item_crown_duelist_crimson_beret',
      Legs: 'item_orn_legs',
      Feet: 'item_orn_feet',
      Amulet: 'item_orn_obsidian_heart_vessel',
    },
    ultraName: 'Lilith Crimson Harvester Scythe',
    ultraSlot: 'Weapon',
    ultraIcon: 'item_orn_harbinger_scythe',
    ultraTwist:
      'Blood skills surge by +125% power with 30% Lifesteal and 100% Overheal/Bleed-to-Ward.',
  },
  skald: {
    label: 'Skald (Rhythm Bruiser)',
    primaryElem: 'storm',
    hookField: 'skaldSongPowerPct',
    hookVerb: 'Runic Song Resonance',
    hookShortDesc: (pct) => `Auto-triggered Songs & Crescendo deal +${pct}% amplified sonic/physical power.`,
    slotsCycle: ['Weapon', 'Off-Hand', 'Armor', 'Helmet', 'Amulet'],
    weaponHandedness: 'one_handed',
    iconsBySlot: {
      Weapon: 'item_orn_crimson_labrys',
      'Off-Hand': 'item_adv_bullhorn_shield',
      Armor: 'item_orn_warlord_mantle',
      Helmet: 'item_crown_t7_wyrmcrest_horns',
      Legs: 'item_orn_legs',
      Feet: 'item_orn_feet',
      Amulet: 'item_leg_jade_seal_haojing',
    },
    ultraName: 'Gjallarhorn of Endless Polyphony',
    ultraSlot: 'Off-Hand',
    ultraIcon: 'item_adv_bullhorn_shield',
    ultraTwist: 'Notes & Songs surge by +130% harmonic power with echoing sonic strikes.',
  },
};

const REALM_EPITHETS: Record<RealmAffinity, [string, string, string, string]> = {
  arid: ['Dune-Sun', 'Qadim', 'Siwa Mirage', 'Ra-Forged'],
  coastal: ['Tide-Crest', 'Pelagic', 'Aegean', 'Maelstrom'],
  alpine: ['Rime-Peak', 'Glacier', 'Valkyr', 'Skadi'],
  forest: ['Briar-Heart', 'Verdant', 'Wyrdwood', 'Avalon'],
  underworld: ['Stygian', 'Tartarus', 'Asphodel', 'Chthonic'],
};

const SLOT_LABELS_CLASS: Record<ArchetypeId, Record<EquipmentSlot, string>> = {
  warrior: {
    Weapon: 'Cleaver',
    'Off-Hand': 'Bastion',
    Armor: 'Cuirass',
    Helmet: 'Warhelm',
    Legs: 'Greaves',
    Feet: 'Sabatons',
    Amulet: 'Torc',
  },
  mage: {
    Weapon: 'Scepter',
    'Off-Hand': 'Codex',
    Armor: 'Mantle',
    Helmet: 'Circlet',
    Legs: 'Chausses',
    Feet: 'Treads',
    Amulet: 'Astrolabe',
  },
  rogue: {
    Weapon: 'Warbow',
    'Off-Hand': 'Quiver',
    Armor: 'Silks',
    Helmet: 'Shroud',
    Legs: 'Legwraps',
    Feet: 'Striders',
    Amulet: 'Signet',
  },
  warden: {
    Weapon: 'Totem-Staff',
    'Off-Hand': 'Effigy',
    Armor: 'Hauberk',
    Helmet: 'Antlers',
    Legs: 'Greaves',
    Feet: 'Waders',
    Amulet: 'Heartstone',
  },
  shadowmancer: {
    Weapon: 'Kris',
    'Off-Hand': 'Censer',
    Armor: 'Nightveil',
    Helmet: 'Visor',
    Legs: 'Chausses',
    Feet: 'Stepboots',
    Amulet: 'Pendulum',
  },
  monk: {
    Weapon: 'Quarterstaff',
    'Off-Hand': 'Vajra Beads',
    Armor: 'Gi',
    Helmet: 'Halo-Band',
    Legs: 'Hakama',
    Feet: 'Footwraps',
    Amulet: 'Mala',
  },
  sword_dancer: {
    Weapon: 'Sabre',
    'Off-Hand': 'Parrying Blade',
    Armor: 'Silks',
    Helmet: 'Diadem',
    Legs: 'Sarouel',
    Feet: 'Striders',
    Amulet: 'Prism',
  },
  blood_mage: {
    Weapon: 'Reaper Scythe',
    'Off-Hand': 'Chalice',
    Armor: 'Vestments',
    Helmet: 'Blood-Crown',
    Legs: 'Chausses',
    Feet: 'Treads',
    Amulet: 'Bloodstone',
  },
  exorcist: {
    Weapon: 'Reaper Scythe',
    'Off-Hand': 'Chalice',
    Armor: 'Vestments',
    Helmet: 'Blood-Crown',
    Legs: 'Chausses',
    Feet: 'Treads',
    Amulet: 'Bloodstone',
  },
  skald: {
    Weapon: 'War-Axe',
    'Off-Hand': 'War-Horn',
    Armor: 'Scale-Mantle',
    Helmet: 'Winged Helm',
    Legs: 'Greaves',
    Feet: 'War-Boots',
    Amulet: 'Rune-Torc',
  },
};

function buildTierRedBaselineStats(
  cls: ArchetypeId,
  slot: EquipmentSlot,
  tier: 7 | 8 | 9 | 10,
  handedness: WeaponHandedness
): LootStatTemplate {
  const tierFactor = 0.72 + (tier - 7) * 0.14;
  const isShieldOffHand = slot === 'Off-Hand' && (cls === 'warrior' || cls === 'warden');
  const isArmourSlot =
    slot === 'Armor' || slot === 'Legs' || slot === 'Helmet' || slot === 'Feet' || isShieldOffHand;
  const isBigArmour = slot === 'Armor' || slot === 'Legs' || isShieldOffHand;

  const slotScale =
    slot === 'Weapon'
      ? handedness === 'two_handed'
        ? 1.28
        : 1.0
      : slot === 'Armor'
        ? 1.0
        : slot === 'Off-Hand'
          ? 0.94
          : slot === 'Legs'
            ? 0.9
            : slot === 'Amulet'
              ? 0.82
              : slot === 'Helmet'
                ? 0.64
                : 0.58;

  const sc = (val: number) => Math.max(4, Math.round(val * tierFactor * slotScale));
  const resForSlot = (base: number) => {
    const raw = Math.min(18, base + (tier - 7) * 2);
    if (!isArmourSlot) return raw;
    return isBigArmour ? raw : Math.max(6, Math.round(raw * 0.78));
  };

  const isMain1HWeapon = slot === 'Weapon' && handedness === 'one_handed';
  const wardSc = (val: number) => (isMain1HWeapon ? 0 : sc(val));

  switch (cls) {
    case 'warrior':
      return {
        atk: sc(slot === 'Weapon' ? 54 : isArmourSlot ? 24 : 30),
        mag: sc(isArmourSlot ? 6 : 10),
        def: sc(isBigArmour ? 68 : isArmourSlot ? 56 : 36),
        spd: sc(slot === 'Feet' ? 24 : 16),
        crit: sc(slot === 'Helmet' ? 18 : 14),
        hpBonus: sc(isBigArmour ? 340 : isArmourSlot ? 240 : 210),
        wardBonus: wardSc(isShieldOffHand ? 190 : isBigArmour ? 140 : 110),
        resBonus: resForSlot(10),
      };
    case 'mage':
      return {
        atk: sc(isArmourSlot ? 4 : 10),
        mag: sc(slot === 'Weapon' ? 62 : isArmourSlot ? 26 : 44),
        def: sc(isBigArmour ? 46 : isArmourSlot ? 38 : 24),
        spd: sc(slot === 'Feet' ? 28 : 20),
        crit: sc(slot === 'Helmet' ? 24 : 18),
        hpBonus: sc(isBigArmour ? 235 : 175),
        wardBonus: wardSc(slot === 'Off-Hand' || isBigArmour ? 225 : 150),
        resBonus: resForSlot(11),
      };
    case 'rogue':
      return {
        atk: sc(slot === 'Weapon' ? 56 : isArmourSlot ? 24 : 36),
        mag: sc(isArmourSlot ? 6 : 14),
        def: sc(isBigArmour ? 46 : isArmourSlot ? 38 : 24),
        spd: sc(slot === 'Feet' ? 46 : 36),
        crit: sc(slot === 'Helmet' ? 34 : 28),
        hpBonus: sc(isBigArmour ? 225 : 165),
        wardBonus: wardSc(isBigArmour ? 135 : 105),
        resBonus: resForSlot(9),
      };
    case 'warden':
      return {
        atk: sc(slot === 'Weapon' ? 40 : isArmourSlot ? 18 : 28),
        mag: sc(slot === 'Weapon' ? 48 : isArmourSlot ? 24 : 38),
        def: sc(isBigArmour ? 60 : isArmourSlot ? 48 : 38),
        spd: sc(slot === 'Feet' ? 25 : 18),
        crit: sc(slot === 'Helmet' ? 18 : 14),
        hpBonus: sc(isBigArmour ? 315 : 230),
        wardBonus: wardSc(isShieldOffHand ? 230 : isBigArmour ? 195 : 150),
        resBonus: resForSlot(11),
      };
    case 'shadowmancer':
      return {
        atk: sc(slot === 'Weapon' ? 44 : isArmourSlot ? 18 : 32),
        mag: sc(slot === 'Weapon' ? 54 : isArmourSlot ? 24 : 42),
        def: sc(isBigArmour ? 48 : isArmourSlot ? 40 : 28),
        spd: sc(slot === 'Feet' ? 38 : 28),
        crit: sc(slot === 'Helmet' ? 30 : 24),
        hpBonus: sc(isBigArmour ? 245 : 185),
        wardBonus: wardSc(isBigArmour ? 175 : 135),
        resBonus: resForSlot(10),
      };
    case 'monk':
      return {
        atk: sc(slot === 'Weapon' ? 54 : isArmourSlot ? 22 : 40),
        mag: sc(slot === 'Weapon' ? 34 : isArmourSlot ? 14 : 24),
        def: sc(isBigArmour ? 54 : isArmourSlot ? 44 : 32),
        spd: sc(slot === 'Feet' ? 44 : 34),
        crit: sc(slot === 'Helmet' ? 28 : 22),
        hpBonus: sc(isBigArmour ? 275 : 210),
        wardBonus: wardSc(isBigArmour ? 155 : 120),
        resBonus: resForSlot(10),
      };
    case 'sword_dancer':
      return {
        atk: sc(slot === 'Weapon' ? 50 : isArmourSlot ? 20 : 38),
        mag: sc(slot === 'Weapon' ? 46 : isArmourSlot ? 18 : 36),
        def: sc(isBigArmour ? 48 : isArmourSlot ? 40 : 28),
        spd: sc(slot === 'Feet' ? 44 : 34),
        crit: sc(slot === 'Helmet' ? 31 : 25),
        hpBonus: sc(isBigArmour ? 250 : 190),
        wardBonus: wardSc(isBigArmour ? 165 : 130),
        resBonus: resForSlot(10),
      };
    case 'blood_mage':
      return {
        atk: sc(isArmourSlot ? 8 : 20),
        mag: sc(slot === 'Weapon' ? 60 : isArmourSlot ? 26 : 48),
        def: sc(isBigArmour ? 54 : isArmourSlot ? 44 : 34),
        spd: sc(slot === 'Feet' ? 30 : 22),
        crit: sc(slot === 'Helmet' ? 25 : 20),
        hpBonus: sc(isBigArmour ? 385 : 290),
        wardBonus: wardSc(isBigArmour ? 215 : 165),
        resBonus: resForSlot(11),
      };
    case 'skald':
      return {
        atk: sc(slot === 'Weapon' ? 56 : isArmourSlot ? 22 : 42),
        mag: sc(slot === 'Weapon' ? 36 : isArmourSlot ? 16 : 28),
        def: sc(isBigArmour ? 58 : isArmourSlot ? 46 : 32),
        spd: sc(slot === 'Feet' ? 36 : 28),
        crit: sc(slot === 'Helmet' ? 26 : 20),
        hpBonus: sc(isBigArmour ? 310 : 230),
        wardBonus: wardSc(isBigArmour ? 175 : 135),
        resBonus: resForSlot(10),
      };
  }
  return { atk: 0, mag: 0, def: 0, spd: 0, crit: 0 };
}

function buildStandardMythicItem(
  cls: ArchetypeId,
  tier: 7 | 8 | 9 | 10,
  realm: RealmAffinity,
  realmIdx: number
): LootItemTemplate {
  const bp = CLASS_MYTHIC_BLUEPRINTS[cls];
  const realmMeta = REALM_META[realm];
  const slot = bp.slotsCycle[realmIdx];
  const epithet = REALM_EPITHETS[realm][tier - 7];
  const noun = SLOT_LABELS_CLASS[cls][slot];
  const itemName = `${epithet.charAt(0).toUpperCase() + epithet.slice(1)} ${noun}`;
  const tierOffset = tier - 7;
  const hookPct = Math.round((28 + tierOffset * 10 + (realm === 'underworld' ? 6 : 0)) * 1.2);

  const mod: MythicCombatMod = {
    elementBonus:
      realm === 'arid' || realm === 'coastal' || realm === 'alpine'
        ? realmMeta.elementBias
        : bp.primaryElem,
    bonusPct: 22 + tierOffset * 5,
    statusOnHit: { id: realmMeta.statusBias, chance: 0.25 + tierOffset * 0.05 },
    echoStrikeChance: slot === 'Weapon' ? 0.22 + tierOffset * 0.04 : 0.14 + tierOffset * 0.03,
    echoStrikeMultPct: 45 + tierOffset * 5,
    wardRegenPct: slot === 'Armor' || slot === 'Off-Hand' ? 8 + tierOffset * 2 : undefined,
    lifestealPct: cls === 'blood_mage' ? 12 + tierOffset * 3 : undefined,
    freeSkillChance: slot === 'Off-Hand' || slot === 'Amulet' ? 0.16 + tierOffset * 0.03 : undefined,
    critBonus: 8 + tierOffset * 3,
    bossDmgBonusPct: 12 + tierOffset * 4,
    [bp.hookField]: hookPct,
  };

  if (cls === 'warrior') mod.warriorArmorToAtkPct = 18 + tierOffset * 4;
  if (cls === 'mage') {
    mod.mageKeepSynergyPrimer = true;
    if (tier >= 8) {
      mod.omnimancerTriStatStrikePct = 22 + (tier - 8) * 14;
      mod.synergyBonus = 0.22 + (tier - 8) * 0.05;
    }
  }
  if (cls === 'rogue') {
    mod.rogueStealthDoubleVolley = true;
    mod.rogueCritDotExtendTurns = tier >= 9 ? 2 : 1;
  }
  if (cls === 'warden') {
    mod.wardenBonusSummonSlot = 1;
    mod.summonPowerPct = 24 + tierOffset * 6;
  }
  if (cls === 'shadowmancer') {
    mod.shadowmancerBonusComboPerSkill = 1;
    mod.shadowmancerFinisherRetainStacks = tier >= 9 ? 2 : 1;
  }
  if (cls === 'monk') mod.monkDoubleFlowOnShift = true;
  if (cls === 'sword_dancer') {
    mod.swordDancerBonusSpiritBladeCap = 1;
    mod.swordDancerDefendUnleashesBlades = tier >= 8;
  }
  if (cls === 'blood_mage') {
    mod.revenantOverhealToWardPct = 20 + tierOffset * 4;
    mod.revenantBloodFrenzyMaxPct = 25 + tierOffset * 5;
  }
  if (cls === 'skald') {
    mod.skaldSongPowerPct = 28 + tierOffset * 8;
  }

  const isWeapon = slot === 'Weapon';
  const handedness = isWeapon ? bp.weaponHandedness : undefined;
  const weaponType =
    isWeapon && bp.weaponType
      ? bp.weaponType
      : slot === 'Off-Hand' && cls === 'rogue'
        ? ('quiver' as const)
        : undefined;

  return {
    templateId: `mythic_t${tier}_${cls}_${realm}`,
    name: itemName,
    slot,
    ...(handedness ? { weaponHandedness: handedness } : {}),
    ...(weaponType ? { weaponType } : {}),
    rarity: 'Mythic',
    minTier: tier,
    isRaidMythic: true,
    isUltraMythic: false,
    allowedClasses: [cls],
    icon: bp.iconsBySlot[slot],
    lore: `Tier ${tier} ${bp.label} Mythic relic — ${bp.hookShortDesc(hookPct)}`,
    baseStats: buildTierRedBaselineStats(cls, slot, tier, bp.weaponHandedness),
    mythicAbility: {
      type: 'skill_altering',
      title: bp.hookVerb,
      description: bp.hookShortDesc(hookPct),
    },
    mythicMod: mod,
  };
}

export const SANGUINE_STEP_CRIMSON_DUELIST_BOOTS: LootItemTemplate = {
  templateId: 'mythic_crimson_duelist_sanguine_step',
  name: 'Sanguine Step, Boots of the Crimson Duelist',
  slot: 'Feet',
  rarity: 'Mythic',
  minTier: 7,
  isRaidMythic: true,
  isUltraMythic: false,
  allowedClasses: ['rogue'],
  icon: 'item_orn_feet',
  lore: 'Scarlet-lacquered duelist boots forged for Crimson Duelists—turning every parry, crit, and overflow double-strike into a crimson waltz.',
  baseStats: {
    ...buildTierRedBaselineStats('rogue', 'Feet', 9, 'one_handed'),
    spd: 420,
    crit: 28,
    hpBonus: 320,
    wardBonus: 140,
    resBonus: 14,
  },
  mythicAbility: {
    type: 'skill_altering',
    title: 'Blood-Waltz Footwork',
    description:
      '+420 SPD · +28% Crit · +22% Parry · +35% Bleed Potency. Crimson Riposte triggers twice on Parry/Crit (+8% Max HP & +15 Energy each); Crit-Overflow Double-Strikes grant +25% SPD & +15% DR (up to 3x) and apply 2 Arterial Bleed stacks.',
  },
  mythicMod: {
    elementBonus: 'blood',
    bonusPct: 35,
    critBonus: 28,
    lifestealPct: 30,
    rogueDodgeBackstabPct: 165,
    rogueStealthDoubleVolley: true,
    rogueCritDotExtendTurns: 2,
    statusOnHit: { id: 'bleeding', chance: 0.45 },
  },
};

interface UltraMythicAscensionSpec {
  templateId: string;
  name: string;
  slot: EquipmentSlot;
  archetype: ArchetypeId;
  allowedClasses?: ArchetypeId[];
  ascensionId: ClassAscensionId;
  ascensionName: string;
  weaponHandedness?: WeaponHandedness;
  weaponType?: 'wand' | 'quarterstaff' | 'bow' | 'crossbow' | 'quiver';
  icon: SpriteKey;
  elementBonus: ElementType;
  lore: string;
  synergyTitle: string;
  synergyDescription: string;
  modOverrides: Partial<MythicCombatMod>;
}

const ULTRA_MYTHIC_ASCENSION_SPECS: UltraMythicAscensionSpec[] = [
  {
    templateId: 'ultra_warden_spirit',
    name: 'Aether-Stag’s Crown of the First Grove',
    slot: 'Helmet',
    archetype: 'warden',
    ascensionId: 'warden_spirit',
    ascensionName: 'Spirit Warden',
    icon: 'item_crown_t9_chancton_antlers',
    elementBonus: 'earth',
    lore: 'Tier 10+ Ultra-Mythic Spirit Warden circlet woven from glowing antlers of the Primeval Grove.',
    synergyTitle: 'Primeval Spirit Resonance',
    synergyDescription:
      'Amplifies non-summoner offensive spirit spells with +50% Spirit Resonance power, 65% armor pierce, and Grove Aura Ward/HP regeneration.',
    modOverrides: {
      wardenBonusSummonSlot: 1,
      wardenPackCommandOnSkillChance: 1.0,
      summonPowerPct: 85,
      wardenWardDetonationPct: 135,
    },
  },
  {
    templateId: 'ultra_warden_druid',
    name: 'Pelt of the Tri-Horned Chimera',
    slot: 'Armor',
    archetype: 'warden',
    ascensionId: 'warden_druid',
    ascensionName: 'Druid Warden',
    icon: 'item_orn_demiurge_raiment',
    elementBonus: 'storm',
    lore: 'Tier 10+ Ultra-Mythic Druid mantle pulsing simultaneously with bear iron-hide, wolf fangs, and storm-eagle feathers.',
    synergyTitle: 'Tri-Totem Chimera Mantle',
    synergyDescription:
      'Grants 35% of both inactive shapeshift forms’ passive bonuses simultaneously; shapeshifting unleashes a free AoE Physical + Storm roar.',
    modOverrides: {
      wardenWardDetonationPct: 120,
      bossDmgBonusPct: 45,
    },
  },
  {
    templateId: 'ultra_warrior_dreadnought',
    name: 'Aegis of the Fallen Imperium',
    slot: 'Off-Hand',
    archetype: 'warrior',
    ascensionId: 'warrior_dreadnought',
    ascensionName: 'Dreadnought Warrior',
    icon: 'item_orn_caldera_tower',
    elementBonus: 'physical',
    lore: 'Tier 10+ Ultra-Mythic tower bulwark forged from fallen imperial bronze that turns impenetrable armor into crushing force.',
    synergyTitle: 'Imperium Seismic Bastion',
    synergyDescription:
      'Doubles Dreadnought DEF-to-ATK conversion and reflects 40% of mitigated incoming hit damage as seismic True Damage.',
    modOverrides: {
      warriorArmorToAtkPct: 60,
      warriorGuardCounterPct: 145,
      warriorPoiseOverflowCritBonus: 45,
      warriorDualWieldBonusStrikePct: 125,
    },
  },
  {
    templateId: 'ultra_warrior_berserker',
    name: 'Twin Fangs of the Blood-Wyrm',
    slot: 'Weapon',
    archetype: 'warrior',
    ascensionId: 'warrior_berserker',
    ascensionName: 'Berserker Warrior',
    weaponHandedness: 'two_handed',
    icon: 'item_leg_xibalba_twin_fangs',
    elementBonus: 'blood',
    lore: 'Tier 10+ Ultra-Mythic twin-forged colossal greatsword paired effortlessly in either hand by a roaring Berserker.',
    synergyTitle: 'Blood-Wyrm Whirlwind',
    synergyDescription:
      'Eliminates Berserker two-handed dual-wield stat penalties (100%/100%) and grants 100% Crit Chance vs afflicted targets plus +50% Life-on-Hit below 35% HP.',
    modOverrides: {
      warriorDualWieldBonusStrikePct: 140,
      lifestealPct: 25,
      critBonus: 28,
    },
  },
  {
    templateId: 'ultra_mage_astral_omnimancer',
    name: 'Astrolabe of the Unbound Convergence',
    slot: 'Off-Hand',
    archetype: 'mage',
    ascensionId: 'mage_astral_omnimancer',
    ascensionName: 'Astral Elementalist',
    icon: 'item_adv_stepwell_astrolabe',
    elementBonus: 'astral',
    lore: 'Tier 10+ Ultra-Mythic brass celestial sphere aligning elemental constellations for 250% auto-cast Echo Surges.',
    synergyTitle: 'Triad Supernova Convergence',
    synergyDescription:
      '3-element Triad auto-casts a 250% Elemental Echo Surge, refunds 15% Mana on detonation, and reduces Mana Burn cost impact by 25%.',
    modOverrides: {
      mageKeepSynergyPrimer: true,
      mageManaSurgeScalingPct: 75,
      mageMultiElementEchoPct: 145,
      omnimancerTriStatStrikePct: 125,
    },
  },
  {
    templateId: 'ultra_mage_shadow_weaver',
    name: 'Veil-Fang of the Sunken Observatory',
    slot: 'Weapon',
    archetype: 'mage',
    ascensionId: 'mage_shadow_weaver',
    ascensionName: 'Shadow-Weaver Mage',
    weaponHandedness: 'one_handed',
    icon: 'item_talos_ichor_kris',
    elementBonus: 'curse',
    lore: 'Tier 10+ Ultra-Mythic twilight kris inscribed with nocturnal spells that reward close-quarters arcane dueling.',
    synergyTitle: 'Twilight Blinkblade',
    synergyDescription:
      'Reduces staff/wand penalty, doubles Dodge Blink Ward & Mana recoup (20% to 40%), and inflicts Burning, Slowed, and Cursed simultaneously on melee Crits.',
    modOverrides: {
      mageKeepSynergyPrimer: true,
      mageMultiElementEchoPct: 130,
      critBonus: 26,
    },
  },
  {
    templateId: 'ultra_rogue_nightblade',
    name: 'Shroud of the Thousand-Faced Mirage',
    slot: 'Armor',
    archetype: 'rogue',
    ascensionId: 'rogue_nightblade',
    ascensionName: 'Nightblade Rogue',
    icon: 'item_orn_crimson_shinobi_garb',
    elementBonus: 'wind',
    lore: 'Tier 10+ Ultra-Mythic phantasmic silk armor that splits every Rigged Shadow Decoy into lethal toxic illusions.',
    synergyTitle: 'Thousand-Mirage Detonation',
    synergyDescription:
      'Rigged Decoys mirror Rogue skills at 65% and detonate for -50% hit DMG, 4x Venom+Bleed, Blinded & +50% DoT Pen with +35% bonus DMG per Decoy/DoT.',
    modOverrides: {
      rogueStealthDoubleVolley: true,
      rogueDodgeBackstabPct: 165,
      rogueCritDotExtendTurns: 3,
    },
  },
  {
    templateId: 'ultra_rogue_crimson_duelist',
    name: 'Rose-Thorn Rapier of the Velvet Court',
    slot: 'Weapon',
    archetype: 'rogue',
    ascensionId: 'rogue_crimson_duelist',
    ascensionName: 'Crimson Duelist Rogue',
    weaponHandedness: 'one_handed',
    icon: 'item_greece_kopis',
    elementBonus: 'blood',
    lore: 'Tier 10+ Ultra-Mythic duelist sabre whose crimson fuller turns excess precision into blinding Crimson Ripostes and Crit-Overflow Double-Strikes.',
    synergyTitle: 'Velvet Court Triple-Lunge',
    synergyDescription:
      '50% Parry, 165% ATK Crimson Riposte with 2 Bleed stacks, +35% Crit & +20% Crit DMG per Bleed stack, and 185% Crit-Overflow Double-Strike with 30% Lifesteal.',
    modOverrides: {
      rogueDodgeBackstabPct: 165,
      rogueCritDotExtendTurns: 3,
      critBonus: 35,
      lifestealPct: 30,
    },
  },
  {
    templateId: 'ultra_shadowmancer_necro_sovereign',
    name: 'Phylactery Scepter of the Pale Ossuary',
    slot: 'Weapon',
    archetype: 'shadowmancer',
    ascensionId: 'shadowmancer_necro_sovereign',
    ascensionName: 'Necro-Sovereign Shadowmancer',
    weaponHandedness: 'one_handed',
    icon: 'item_orn_brahmanda_scepter',
    elementBonus: 'curse',
    lore: 'Tier 10+ Ultra-Mythic ossuary rod bound to an undying marrow-core that empowers 6-summon swarms and the Abomination.',
    synergyTitle: 'Undying Ossuary Construct',
    synergyDescription:
      'Abyssal Abomination spawns with +50% Max HP (1.5x) and socketed Rune power; supports 6-summon Soul-Link & Sacrifice play.',
    modOverrides: {
      shadowmancerBonusComboPerSkill: 1,
      shadowmancerFinisherRetainStacks: 3,
      shadowmancerMirrorWraithPct: 140,
      wardenBonusSummonSlot: 1,
      summonPowerPct: 75,
    },
  },
  {
    templateId: 'ultra_shadowmancer_void_channeler',
    name: 'Heart of the Collapsing Rift',
    slot: 'Amulet',
    archetype: 'shadowmancer',
    ascensionId: 'shadowmancer_void_channeler',
    ascensionName: 'Void-Channeler Shadowmancer',
    icon: 'item_orn_obsidian_heart_vessel',
    elementBonus: 'curse',
    lore: 'Tier 10+ Ultra-Mythic singularity talisman folding reality inward to fracture armor and spread entropy.',
    synergyTitle: 'Singularity Hex Cascade',
    synergyDescription:
      'Increases Void-Channeler True Damage bonus (+18% base / +35% vs Cursed or Armor-Broken) and Hex Siphon sustain with 0 summons.',
    modOverrides: {
      shadowmancerBonusComboPerSkill: 1,
      shadowmancerFinisherRetainStacks: 3,
      shadowmancerMirrorWraithPct: 125,
      wardPiercePct: 70,
    },
  },
  {
    templateId: 'ultra_monk_eight_limb',
    name: 'Handwraps of the Golden Asura',
    slot: 'Off-Hand',
    archetype: 'monk',
    ascensionId: 'monk_eight_limb',
    ascensionName: 'Eight-Limb Grandmaster Monk',
    icon: 'item_std_carnelian_beads',
    elementBonus: 'storm',
    lore: 'Tier 10+ Ultra-Mythic sacred golden war-tapes spun for a top-bar stance grandmaster holding 3 stances at 100% potency.',
    synergyTitle: 'Asura Unbroken Triad',
    synergyDescription:
      'Top-bar Stance Rotation triggers Elemental Enlightenment smoothly while 2T Meditate Hyper-Burst restores +50% HP/Ward & +100% Chi with 0 Exposed penalty.',
    modOverrides: {
      monkDoubleFlowOnShift: true,
      monkShiftFreeStrikeMultPct: 165,
      monkStanceFlowLoopPct: 175,
    },
  },
  {
    templateId: 'ultra_monk_astral',
    name: 'Mantle of the Unbroken Firmament',
    slot: 'Armor',
    archetype: 'monk',
    ascensionId: 'monk_astral',
    ascensionName: 'Astral Monk',
    icon: 'item_adv_astral_silk_robe',
    elementBonus: 'astral',
    lore: 'Tier 10+ Ultra-Mythic celestial silk vestments weaving starlight barriers far thicker than mortal iron.',
    synergyTitle: 'Firmament Celestial Echo',
    synergyDescription:
      'Amplifies pure MAG celestial strikes (75% DEF & RES pierce, +40% MAG, +65% Max Ward) and Celestial Aegis Ward.',
    modOverrides: {
      monkDoubleFlowOnShift: true,
      monkShiftFreeStrikeMultPct: 145,
      monkStanceFlowLoopPct: 155,
      wardRegenPct: 28,
    },
  },
  {
    templateId: 'ultra_sword_dancer_master_ansei',
    name: 'Shehai-Band of the First HoonDing',
    slot: 'Amulet',
    archetype: 'sword_dancer',
    ascensionId: 'sword_dancer_master_ansei',
    ascensionName: 'Master Ansei Sword-Dancer',
    icon: 'item_leg_jade_seal_haojing',
    elementBonus: 'astral',
    lore: 'Tier 10+ Ultra-Mythic signet worn by the founding Yokudan blade-saint, sharpening 8-blade swarms and 11.5x Atom Split.',
    synergyTitle: 'First HoonDing Counter-Orbit',
    synergyDescription:
      'Supports up to 8 Spirit Blades (56% DR, 55% Parry, 85% Reflect) and empowers 6.0x–11.5x Atom Split (70% DEF/RES ignore, 100% cleave, 3-blade refund).',
    modOverrides: {
      swordDancerBonusSpiritBladeCap: 2,
      swordDancerDefendUnleashesBlades: true,
      swordDancerSpiritTriggerPct: 150,
    },
  },
  {
    templateId: 'ultra_sword_dancer_astral',
    name: 'Star-Forged Edge of the Celestial Nomad',
    slot: 'Weapon',
    archetype: 'sword_dancer',
    ascensionId: 'sword_dancer_astral',
    ascensionName: 'Astral Sword-Dancer',
    weaponHandedness: 'one_handed',
    icon: 'item_apep_fangs_unlit_duat',
    elementBonus: 'astral',
    lore: 'Tier 10+ Ultra-Mythic meteoric spirit-sabre humming with infinite nebula resonance for Astral Sword-Dancers.',
    synergyTitle: 'Celestial Nomad Resonance',
    synergyDescription:
      'Scales off 135% MAG + 50% Max Mana with 75% RES pierce, +50% Crit Damage, and 25% of Mana spent converted to Starlight Ward.',
    modOverrides: {
      swordDancerBonusSpiritBladeCap: 2,
      swordDancerDefendUnleashesBlades: true,
      swordDancerSpiritTriggerPct: 145,
      freeSkillChance: 0.4,
    },
  },
  {
    templateId: 'ultra_blood_mage_crimson_lord',
    name: 'Chalice-Heart of the Sanguine Monarch',
    slot: 'Off-Hand',
    archetype: 'blood_mage',
    ascensionId: 'blood_mage_elder',
    ascensionName: 'Elder Blood Mage',
    icon: 'item_adv_soma_chalice',
    elementBonus: 'blood',
    lore: 'Tier 10+ Ultra-Mythic overflowing ruby chalice amplifying Elder Blood Mage Sanguine Overflow, Crimson Charge bursts, and Deep Mist.',
    synergyTitle: 'Elder Sanguine Overflow',
    synergyDescription:
      'Empowers Sanguine Overflow Crimson Charge conversion, Crimson Rupture HP-to-Ward refunds, and Thin Veil low-HP Spell Power.',
    modOverrides: {
      bloodMageHpCastAmplifyPct: 150,
      revenantOverhealToWardPct: 35,
      revenantBloodFrenzyMaxPct: 80,
      lifestealPct: 30,
    },
  },
  {
    templateId: 'ultra_blood_mage_reaver',
    name: 'Blood-Drinker’s Harbinger Scythe',
    slot: 'Weapon',
    archetype: 'blood_mage',
    ascensionId: 'blood_mage_ward_mage',
    ascensionName: 'Blood Ward Mage',
    weaponHandedness: 'two_handed',
    icon: 'item_orn_harbinger_scythe',
    elementBonus: 'blood',
    lore: 'Tier 10+ Ultra-Mythic colossal executioner scythe forged to blanket foes in Universal Bleed and nourish dark-crimson Bloodward.',
    synergyTitle: 'Harvest of the Bloodward',
    synergyDescription:
      'Amplifies Universal Bleed ticks, active Bloodward regeneration off enemy Hemorrhage stacks, and MP-fueled Exsanguinate bursts.',
    modOverrides: {
      bloodMageHpCastAmplifyPct: 160,
      revenantOverhealToWardPct: 35,
      revenantBloodFrenzyMaxPct: 90,
      lifestealPct: 30,
    },
  },
  {
    templateId: 'ultra_skald_harmonic',
    name: 'Gjallarhorn of Endless Polyphony',
    slot: 'Off-Hand',
    archetype: 'skald',
    ascensionId: 'skald_harmonic',
    ascensionName: 'Harmonic Skald',
    icon: 'item_adv_bullhorn_shield',
    elementBonus: 'storm',
    lore: 'Tier 10+ Ultra-Mythic runic horn sounding dual fifth-interval harmonies across four echoing voices.',
    synergyTitle: 'Endless Chord Polyphony',
    synergyDescription:
      'Amplifies Dual-Voice Harmonic Echo damage, overlapping Chord-Trigger Songs, and Symphony of Blood & Iron finales by +135%.',
    modOverrides: {
      skaldSongPowerPct: 135,
      freeSkillChance: 0.42,
      wardRegenPct: 24,
    },
  },
  {
    templateId: 'ultra_skald_iron_horn',
    name: 'Skjaldmö Iron-Banner Great-Axe',
    slot: 'Weapon',
    archetype: 'skald',
    ascensionId: 'skald_iron_horn',
    ascensionName: 'Iron-Horn Skald',
    weaponHandedness: 'two_handed',
    icon: 'item_orn_crimson_labrys',
    elementBonus: 'physical',
    lore: 'Tier 10+ Ultra-Mythic Nordic runic great-axe strung with a dread iron horn to shatter enemy shields and tempo.',
    synergyTitle: 'Sub-Bass Death-Horn Dominion',
    synergyDescription:
      'Amplifies Counter-Chants, Horn of Shattering shockwaves, War-Hymn Dirge stacks, and Death-Horn Crescendo by +140%.',
    modOverrides: {
      skaldSongPowerPct: 140,
      wardPiercePct: 70,
      bossDmgBonusPct: 50,
    },
  },
  {
    templateId: 'ultra_crossbow_astral_leviathan',
    name: 'Astral Leviathan Siege-Crossbow',
    slot: 'Weapon',
    archetype: 'rogue',
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer', 'shadowmancer'],
    ascensionId: 'rogue_nightblade',
    ascensionName: 'Nightblade Rogue',
    weaponHandedness: 'two_handed',
    weaponType: 'crossbow',
    icon: 'item_orn_astral_crossbow',
    elementBonus: 'astral',
    lore: 'Tier 10+ Ultra-Mythic 2-Handed star-forged siege arbalest (no quiver needed) firing Cataclysmic Catalyst Bolts.',
    synergyTitle: 'Cataclysmic Catalyst Bolt',
    synergyDescription:
      'Bolts deal +45% Apex Bolt damage, pierce 75% Ward/Shield Gates, extend all active DoTs on Crit (+3T), and trigger 55% Astral Echo Bolts with Nightblade Decoy detonations.',
    modOverrides: {
      rogueStealthDoubleVolley: true,
      rogueDodgeBackstabPct: 165,
      rogueCritDotExtendTurns: 3,
      wardPiercePct: 75,
      echoStrikeChance: 0.55,
      echoStrikeMultPct: 90,
      critBonus: 32,
      bossDmgBonusPct: 50,
      statusOnHit: { id: 'burning', chance: 0.5 },
    },
  },
];

const CROSSBOW_ALLOWED_CLASSES: ArchetypeId[] = [
  'rogue',
  'warrior',
  'warden',
  'sword_dancer',
  'shadowmancer',
];

function buildMythicCrossbowItem(spec: {
  templateId: string;
  name: string;
  tier: 7 | 8 | 9 | 10;
  icon: SpriteKey;
  elementBonus: ElementType;
  statusId: StatusEffectId;
  title: string;
}): LootItemTemplate {
  const tierOffset = spec.tier - 7;
  const wardPiercePct = 35 + tierOffset * 10;
  const bossDmgBonusPct = 22 + tierOffset * 6;
  const echoChance = 0.28 + tierOffset * 0.05;
  const echoMultPct = 55 + tierOffset * 8;
  const critBonus = 16 + tierOffset * 4;
  const hookPct = 42 + tierOffset * 10;

  return {
    templateId: spec.templateId,
    name: spec.name,
    slot: 'Weapon',
    weaponHandedness: 'two_handed',
    weaponType: 'crossbow',
    rarity: 'Mythic',
    minTier: spec.tier,
    isRaidMythic: true,
    isUltraMythic: false,
    allowedClasses: CROSSBOW_ALLOWED_CLASSES,
    icon: spec.icon,
    lore: `Tier ${spec.tier} Mythic 2-Handed siege crossbow (no quiver needed). Transforms Attack into DoT-detonating Catalyst Bolts.`,
    baseStats: buildTierRedBaselineStats('rogue', 'Weapon', spec.tier, 'two_handed'),
    mythicAbility: {
      type: 'skill_altering',
      title: spec.title,
      description: `${Math.round(echoChance * 100)}% Echo Bolt (${echoMultPct}% dmg), pierces ${wardPiercePct}% Ward/Gates, +${bossDmgBonusPct}% Boss DMG & +${critBonus}% Crit.`,
    },
    mythicMod: {
      elementBonus: spec.elementBonus,
      bonusPct: 26 + tierOffset * 6,
      statusOnHit: { id: spec.statusId, chance: 0.32 + tierOffset * 0.06 },
      echoStrikeChance: echoChance,
      echoStrikeMultPct: echoMultPct,
      wardPiercePct,
      critBonus,
      bossDmgBonusPct,
      rogueDodgeBackstabPct: hookPct,
      rogueStealthDoubleVolley: true,
      rogueCritDotExtendTurns: spec.tier >= 9 ? 2 : 1,
    },
  };
}

const MYTHIC_CROSSBOW_RELICS: LootItemTemplate[] = [
  buildMythicCrossbowItem({
    templateId: 'mythic_t7_crossbow_windrunner',
    name: 'Windrunner Siege Arbalest',
    tier: 7,
    icon: 'item_adv_siege_arbalest',
    elementBonus: 'wind',
    statusId: 'venom',
    title: 'Gale-Bolted Piercer',
  }),
  buildMythicCrossbowItem({
    templateId: 'mythic_t8_crossbow_valkyr',
    name: 'Valkyr Storm-Latch Crossbow',
    tier: 8,
    icon: 'item_leg_repeating_crossbow',
    elementBonus: 'storm',
    statusId: 'slowed',
    title: 'Tempest Repeater Volley',
  }),
  buildMythicCrossbowItem({
    templateId: 'mythic_t9_crossbow_tartarus',
    name: 'Tartarus Chthonic Ballista',
    tier: 9,
    icon: 'item_leg_repeating_crossbow',
    elementBonus: 'curse',
    statusId: 'cursed',
    title: 'Chthonic Seal-Breaker',
  }),
  buildMythicCrossbowItem({
    templateId: 'mythic_t10_crossbow_apocalypse',
    name: 'Apocalypse Sovereign Crossbow',
    tier: 10,
    icon: 'item_orn_astral_crossbow',
    elementBonus: 'astral',
    statusId: 'burning',
    title: 'Apocalypse Catalyst Bolt',
  }),
];

function buildAscensionUltraMythicItem(spec: UltraMythicAscensionSpec): LootItemTemplate {
  const bp = CLASS_MYTHIC_BLUEPRINTS[spec.archetype];
  const handedness: WeaponHandedness =
    spec.slot === 'Weapon' ? (spec.weaponHandedness ?? bp.weaponHandedness) : 'one_handed';

  const isMain1HWeapon = spec.slot === 'Weapon' && handedness === 'one_handed';

  const mod: MythicCombatMod = {
    elementBonus: spec.elementBonus,
    bonusPct: 55,
    echoStrikeChance: 0.5,
    echoStrikeMultPct: 85,
    wardPiercePct: 60,
    cheatDeathWardPct: isMain1HWeapon ? undefined : 75,
    lifestealPct: spec.archetype === 'blood_mage' ? 32 : 22,
    freeSkillChance: 0.38,
    wardRegenPct: isMain1HWeapon ? undefined : 22,
    critBonus: 28,
    bossDmgBonusPct: 45,
    synergyBonus: 0.5,
    ultraAscensionEffectId: spec.ascensionId,
    ...spec.modOverrides,
  };

  const t10Stats = buildTierRedBaselineStats(spec.archetype, spec.slot, 10, handedness);
  const ultraBaseStats = {
    atk: t10Stats.atk > 0 ? Math.round(t10Stats.atk * 1.24) : 0,
    mag: t10Stats.mag > 0 ? Math.round(t10Stats.mag * 1.24) : 0,
    def: t10Stats.def > 0 ? Math.round(t10Stats.def * 1.24) : 0,
    spd: t10Stats.spd > 0 ? t10Stats.spd + 8 : 0,
    crit: t10Stats.crit > 0 ? t10Stats.crit + 6 : 0,
    hpBonus: Math.round((t10Stats.hpBonus ?? 0) * 1.25),
    wardBonus: isMain1HWeapon ? 0 : Math.round((t10Stats.wardBonus ?? 0) * 1.25),
    resBonus: (t10Stats.resBonus ?? 0) + 4,
  };

  return {
    templateId: spec.templateId,
    name: spec.name,
    slot: spec.slot,
    ...(spec.slot === 'Weapon' ? { weaponHandedness: handedness } : {}),
    ...(spec.weaponType ? { weaponType: spec.weaponType } : {}),
    rarity: 'Mythic',
    minTier: 10,
    isRaidMythic: true,
    isUltraMythic: true,
    allowedClasses: spec.allowedClasses ?? [spec.archetype],
    icon: spec.icon,
    lore: spec.lore,
    baseStats: ultraBaseStats,
    mythicAbility: {
      type: 'skill_altering',
      title: `Ultra-Mythic · ${spec.synergyTitle}`,
      description: spec.synergyDescription,
    },
    ascensionSynergy: {
      ascensionId: spec.ascensionId,
      ascensionName: spec.ascensionName,
      description: spec.synergyDescription,
    },
    mythicMod: mod,
  };
}

export const MYTHIC_ROSTER_160: LootItemTemplate[] = (() => {
  const list: LootItemTemplate[] = [];
  for (const tier of TIERS) {
    for (const cls of ROSTER_CLASSES) {
      ALL_REALMS.forEach((realm, realmIdx) => {
        list.push(buildStandardMythicItem(cls, tier, realm, realmIdx));
      });
    }
  }
  return [...list, ...MYTHIC_CROSSBOW_RELICS, SANGUINE_STEP_CRIMSON_DUELIST_BOOTS];
})();

export const ULTRA_MYTHIC_ROSTER_16: LootItemTemplate[] = ULTRA_MYTHIC_ASCENSION_SPECS.map((spec) =>
  buildAscensionUltraMythicItem(spec)
);

export const COMPLETE_MYTHIC_ROSTER_176: LootItemTemplate[] = [
  ...MYTHIC_ROSTER_160,
  ...ULTRA_MYTHIC_ROSTER_16,
];

export const ULTRA_MYTHIC_ROSTER_8: LootItemTemplate[] = ULTRA_MYTHIC_ROSTER_16;
export const COMPLETE_MYTHIC_ROSTER_168: LootItemTemplate[] = COMPLETE_MYTHIC_ROSTER_176;

export const LEGACY_MYTHIC_TEMPLATE_ALIASES: Record<string, string> = {
  raid_mythic_war_aegis_bastion: 'mythic_t10_warrior_coastal',
  raid_mythic_war_colossus_greaves: 'mythic_t10_warrior_alpine',
  raid_ultra_war_pantheon_regalia: 'ultra_warrior_dreadnought',
  raid_mythic_mag_enki_codex: 'mythic_t10_mage_coastal',
  raid_mythic_mag_delphic_tiara: 'mythic_t10_mage_alpine',
  raid_ultra_mag_primordial_orrery: 'ultra_mage_astral_omnimancer',
  raid_mythic_rog_nightblade_garb: 'mythic_t10_rogue_forest',
  raid_mythic_rog_zephyr_striders: 'mythic_t10_rogue_alpine',
  raid_ultra_rog_artemis_eclipse_bow: 'ultra_rogue_nightblade',
  raid_mythic_wrd_yggdrasil_aegis: 'mythic_t10_warden_coastal',
  raid_mythic_wrd_gaia_lamellar: 'mythic_t10_warden_alpine',
  raid_mythic_wrd_stag_antler_crown: 'mythic_t10_warden_forest',
  raid_ultra_wrd_pan_worldheart: 'ultra_warden_spirit',
  raid_mythic_rev_blood_scepter: 'mythic_t10_blood_mage_arid',
  raid_mythic_rev_sanguine_grimoire: 'mythic_t10_blood_mage_coastal',
  raid_mythic_rev_crimson_shroud: 'mythic_t10_blood_mage_alpine',
  raid_mythic_rev_osiris_talisman: 'mythic_t10_blood_mage_forest',
  raid_ultra_rev_lilith_scythe: 'ultra_blood_mage_crimson_lord',
  raid_mythic_shd_xibalba_kris: 'mythic_t10_shadowmancer_arid',
  raid_mythic_shd_obsidian_censer: 'mythic_t10_shadowmancer_coastal',
  raid_mythic_shd_nightveil_mantle: 'mythic_t10_shadowmancer_alpine',
  raid_mythic_shd_umbral_greaves: 'mythic_t10_shadowmancer_forest',
  raid_ultra_shd_tezc_crown: 'ultra_shadowmancer_necro_sovereign',
  raid_mythic_mnk_vajra_staff: 'mythic_t10_monk_arid',
  raid_mythic_mnk_lotus_vestments: 'mythic_t10_monk_coastal',
  raid_mythic_mnk_gale_wraps: 'mythic_t10_monk_alpine',
  raid_mythic_mnk_dharma_beads: 'mythic_t10_monk_forest',
  raid_ultra_mnk_celestial_quarterstaff: 'ultra_monk_eight_limb',
  raid_mythic_sd_ansei_sabre: 'mythic_t10_sword_dancer_arid',
  raid_mythic_sd_mirror_wakizashi: 'mythic_t10_sword_dancer_coastal',
  raid_mythic_sd_mirage_silks: 'mythic_t10_sword_dancer_alpine',
  raid_mythic_sd_zenith_band: 'mythic_t10_sword_dancer_forest',
  raid_ultra_sd_shehai_sovereign: 'ultra_sword_dancer_master_ansei',
  ultra_mythic_warrior: 'ultra_warrior_dreadnought',
  ultra_mythic_mage: 'ultra_mage_astral_omnimancer',
  ultra_mythic_rogue: 'ultra_rogue_nightblade',
  ultra_mythic_warden: 'ultra_warden_spirit',
  ultra_mythic_shadowmancer: 'ultra_shadowmancer_necro_sovereign',
  ultra_mythic_monk: 'ultra_monk_eight_limb',
  ultra_mythic_sword_dancer: 'ultra_sword_dancer_master_ansei',
  ultra_mythic_blood_mage: 'ultra_blood_mage_crimson_lord',
  ultra_mythic_revenant: 'ultra_blood_mage_crimson_lord',
  ultra_mythic_omnimancer: 'ultra_mage_astral_omnimancer',
  ultra_mythic_skald: 'ultra_skald_harmonic',
  ...Object.fromEntries(
    ([7, 8, 9, 10] as const).flatMap((tier) =>
      ALL_REALMS.flatMap((realm) => [
        [`mythic_t${tier}_revenant_${realm}`, `mythic_t${tier}_blood_mage_${realm}`],
        [`mythic_t${tier}_omnimancer_${realm}`, `mythic_t${tier}_mage_${realm}`],
      ])
    )
  ),
};