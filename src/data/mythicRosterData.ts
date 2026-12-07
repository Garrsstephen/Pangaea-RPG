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
  if (tileType === 'sand' || tileType === 'ziggurat' || tileType === 'sun_temple' || tileType === 'red_outback' || dLower.includes('pyramid')) {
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
// 8-CLASS MECHANIC HOOK DEFINITIONS & ICON/SLOT TABLES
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
    | 'omnimancerTriStatStrikePct';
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
    label: 'Warrior',
    primaryElem: 'physical',
    hookField: 'warriorDualWieldBonusStrikePct',
    hookVerb: 'Twin-Strike Mastery',
    hookShortDesc: (pct) => `Dual-wielding fires an extra ${pct}% Warlord cleave strike.`,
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
    ultraTwist: 'Dual-wield unleashes an extra 110% Warlord strike while Armor fortifies ATK & Guard.',
  },
  mage: {
    label: 'Omnimancer',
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
    ultraTwist: 'Preserves Synergy Primers while firing 100% cross-element Astral echoes & Omnimancer Tri-Stat Convergence.',
  },
  rogue: {
    label: 'Rogue',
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
    label: 'Warden',
    primaryElem: 'earth',
    hookField: 'wardenWardDetonationPct',
    hookVerb: 'Ward Detonation',
    hookShortDesc: (pct) => `Skills detonate ${pct}% Active Ward as Astral damage with +1 Pack slot.`,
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
    ultraTwist: 'Expands Pack by +1 Companion and detonates 120% Ward on every skill cast.',
  },
  shadowmancer: {
    label: 'Shadowmancer',
    primaryElem: 'curse',
    hookField: 'shadowmancerMirrorWraithPct',
    hookVerb: 'Wraith Mirroring',
    hookShortDesc: (pct) => `Summoned wraiths mirror attacks at ${pct}% power & retain Shadow Combo stacks.`,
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
    ultraTwist: 'Summons mirror every strike at 110% Curse power while retaining Shadow Combo stacks.',
  },
  monk: {
    label: 'Monk',
    primaryElem: 'storm',
    hookField: 'monkStanceFlowLoopPct',
    hookVerb: 'Stance Flow Loop',
    hookShortDesc: (pct) => `Stance shifts double Flow & trigger a ${pct}% Hurricane Strike.`,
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
    ultraTwist: 'Grants Double Flow on every Stance shift and unleashes a 145% Storm Hurricane Strike.',
  },
  sword_dancer: {
    label: 'Sword-Dancer',
    primaryElem: 'astral',
    hookField: 'swordDancerSpiritTriggerPct',
    hookVerb: 'Spirit Blade Trigger',
    hookShortDesc: (pct) => `Expanding Spirit Blade array triggers ${pct}% Shehai volleys on skills & Defend.`,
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
    ultraTwist: '+2 Max Spirit Blades and Defending unleashes 130% Astral Shehai Starblade volleys.',
  },
  blood_mage: {
    label: 'Blood Mage',
    primaryElem: 'blood',
    hookField: 'bloodMageHpCastAmplifyPct',
    hookVerb: 'Blood-Cast Amplification',
    hookShortDesc: (pct) => `HP-cost Blood spells deal +${pct}% amplified damage with deep crimson drain.`,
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
    ultraTwist: 'HP-cast Blood spells surge by +125% power with 30% Lifesteal and 100% Overheal-to-Ward.',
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
  warrior: { Weapon: 'Cleaver', 'Off-Hand': 'Bastion', Armor: 'Cuirass', Helmet: 'Warhelm', Legs: 'Greaves', Feet: 'Sabatons', Amulet: 'Torc' },
  mage: { Weapon: 'Scepter', 'Off-Hand': 'Codex', Armor: 'Mantle', Helmet: 'Circlet', Legs: 'Chausses', Feet: 'Treads', Amulet: 'Astrolabe' },
  rogue: { Weapon: 'Warbow', 'Off-Hand': 'Quiver', Armor: 'Silks', Helmet: 'Shroud', Legs: 'Legwraps', Feet: 'Striders', Amulet: 'Signet' },
  warden: { Weapon: 'Totem-Staff', 'Off-Hand': 'Effigy', Armor: 'Hauberk', Helmet: 'Antlers', Legs: 'Greaves', Feet: 'Waders', Amulet: 'Heartstone' },
  shadowmancer: { Weapon: 'Kris', 'Off-Hand': 'Censer', Armor: 'Nightveil', Helmet: 'Visor', Legs: 'Chausses', Feet: 'Stepboots', Amulet: 'Pendulum' },
  monk: { Weapon: 'Quarterstaff', 'Off-Hand': 'Vajra Beads', Armor: 'Gi', Helmet: 'Halo-Band', Legs: 'Hakama', Feet: 'Footwraps', Amulet: 'Mala' },
  sword_dancer: { Weapon: 'Sabre', 'Off-Hand': 'Parrying Blade', Armor: 'Silks', Helmet: 'Diadem', Legs: 'Sarouel', Feet: 'Striders', Amulet: 'Prism' },
  blood_mage: { Weapon: 'Reaper Scythe', 'Off-Hand': 'Chalice', Armor: 'Vestments', Helmet: 'Blood-Crown', Legs: 'Chausses', Feet: 'Treads', Amulet: 'Bloodstone' },
};

/**
 * Computes consistent baseline Red-equivalent baseStats for a Tier (7..10), Class, and Slot.
 * Mythics scale to exact 4x Red (+300% over Red), Ultra-Mythics scale to exact 2x Mythic (8x Red).
 */
function buildTierRedBaselineStats(
  cls: ArchetypeId,
  slot: EquipmentSlot,
  tier: 7 | 8 | 9 | 10,
  handedness: WeaponHandedness
): LootStatTemplate {
  const tierFactor = 0.72 + (tier - 7) * 0.14; // T7=0.72, T8=0.86, T9=1.00, T10=1.14
  const isShieldOffHand =
    slot === 'Off-Hand' && (cls === 'warrior' || cls === 'warden');
  const isArmourSlot =
    slot === 'Armor' ||
    slot === 'Legs' ||
    slot === 'Helmet' ||
    slot === 'Feet' ||
    isShieldOffHand;
  const isBigArmour =
    slot === 'Armor' || slot === 'Legs' || isShieldOffHand;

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
  }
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
  const tierOffset = tier - 7; // 0..3
  const hookPct = Math.round((28 + tierOffset * 10 + (realm === 'underworld' ? 6 : 0)) * 1.2); // Universal across all biomes

  const mod: MythicCombatMod = {
    elementBonus: realm === 'arid' || realm === 'coastal' || realm === 'alpine' ? realmMeta.elementBias : bp.primaryElem,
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

  // Preserve iconic class niche flags on top of primary hook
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
    synergyTitle: 'Primeval Stag Convergence',
    synergyDescription:
      'Spirit Stag attacks twice after every Warden skill, receives 50% of Ward restored as pack barrier/healing, and mirrors your strongest summon’s attack.',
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
      'Doubles Dreadnought DEF-to-ATK conversion (90% to 180%) and reflects 40% of mitigated incoming hit damage as seismic True Damage.',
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
      'Eliminates Berserker two-handed dual-wield stat penalties (100%/100%) and grants 100% Crit Chance plus +50% Life-on-Hit below 35% HP.',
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
    ascensionName: 'Astral Omnimancer',
    icon: 'item_adv_stepwell_astrolabe',
    elementBonus: 'astral',
    lore: 'Tier 10+ Ultra-Mythic brass celestial sphere aligning elemental constellations at twice normal speed.',
    synergyTitle: 'Triad Supernova Convergence',
    synergyDescription:
      '3-slot Elemental Triad boosts auto-triggered Echo Surge to 225% Astral power, refunds 15% Mana on detonation, and negates Arcane Overheat.',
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
      'Removes staff/wand penalty, doubles Dodge Blink Ward & Mana recoup (20% to 40%), and inflicts Burning, Slowed, and Cursed simultaneously on melee Crits.',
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
    ascensionName: 'Nightblade Assassin',
    icon: 'item_orn_crimson_shinobi_garb',
    elementBonus: 'wind',
    lore: 'Tier 10+ Ultra-Mythic phantasmic silk armor that splits every shadow decoy into lethal toxic illusions.',
    synergyTitle: 'Thousand-Mirage Detonation',
    synergyDescription:
      'Shadow Decoys splash mirrored Rogue skill damage onto enemy summons and detonate for 2x Venom + Bleed True Damage when sacrificed.',
    modOverrides: {
      rogueStealthDoubleVolley: true,
      rogueDodgeBackstabPct: 145,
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
    lore: 'Tier 10+ Ultra-Mythic duelist sabre whose crimson fuller turns excess precision into blinding three-beat lunges.',
    synergyTitle: 'Velvet Court Triple-Lunge',
    synergyDescription:
      'Crit exceeding 100% escalates Double-Strike into a 275% Triple-Strike; Rose Parry immediately detonates all active Bleed stacks on the attacker.',
    modOverrides: {
      rogueDodgeBackstabPct: 135,
      rogueCritDotExtendTurns: 3,
      critBonus: 32,
    },
  },
  {
    templateId: 'ultra_shadowmancer_necro_sovereign',
    name: 'Phylactery Scepter of the Pale Ossuary',
    slot: 'Weapon',
    archetype: 'shadowmancer',
    ascensionId: 'shadowmancer_necro_sovereign',
    ascensionName: 'Necro Sovereign',
    weaponHandedness: 'one_handed',
    icon: 'item_orn_brahmanda_scepter',
    elementBonus: 'curse',
    lore: 'Tier 10+ Ultra-Mythic ossuary rod bound to an undying marrow-core that empowers towering flesh-constructs.',
    synergyTitle: 'Undying Ossuary Construct',
    synergyDescription:
      'Abyssal Abomination spawns with +50% Max HP (1.5x) and socketed Rune power; if slain, it detonates Curse blast and resummons Wraiths.',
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
    ascensionName: 'Void Channeler',
    icon: 'item_orn_obsidian_heart_vessel',
    elementBonus: 'curse',
    lore: 'Tier 10+ Ultra-Mythic singularity talisman folding reality inward to fracture armor and spread entropy.',
    synergyTitle: 'Singularity Hex Cascade',
    synergyDescription:
      'Increases Void Channeler True Damage bonus from +35% to +75% and spreads Hexes + True Damage bursts onto active enemy summons on hit or kill.',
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
    ascensionName: 'Eight-Limb Grandmaster',
    icon: 'item_std_carnelian_beads',
    elementBonus: 'storm',
    lore: 'Tier 10+ Ultra-Mythic sacred golden war-tapes spun for an unarmed grandmaster wielding three stances at once.',
    synergyTitle: 'Asura Unbroken Triad',
    synergyDescription:
      'Triple Stances operate with zero Flow upkeep penalty while unarmed, and Meditate Hyper-Burst unleashes an extra Chi shockwave & refreshes cooldown timers.',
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
      'Raises Astral Monk Ward multiplier from 2x to 3.5x, and armor-ignoring Astral casts echo for +50% True Damage.',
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
    lore: 'Tier 10+ Ultra-Mythic signet worn by the founding Yokudan blade-saint, sharpening autonomous parry reflections to 100%.',
    synergyTitle: 'First HoonDing Counter-Orbit',
    synergyDescription:
      'Spirit Blade parry reflection increases from 50% to 100% incoming damage and manifests +1 Spirit Blade on every parry.',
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
    lore: 'Tier 10+ Ultra-Mythic meteoric spirit-sabre humming with infinite nebula resonance for ranged Sword-Forms.',
    synergyTitle: 'Celestial Nomad Resonance',
    synergyDescription:
      'Ranged Astral Sword-Form casts refund 50% of Mana spent and trigger an extra zero-cost Astral Spirit Blade volley.',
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
    ascensionId: 'blood_mage_crimson_lord',
    ascensionName: 'Crimson Lord Blood Mage',
    icon: 'item_adv_soma_chalice',
    elementBonus: 'blood',
    lore: 'Tier 10+ Ultra-Mythic overflowing ruby chalice whose Blood-Ward pulses outward each turn.',
    synergyTitle: 'Monarch Sanguine Pulse',
    synergyDescription:
      'Blood-Ward (65% Max HP cap) pulses at turn-end (consuming 30% Ward), dealing 60% of current Ward as AoE Crimson True Damage.',
    modOverrides: {
      bloodMageHpCastAmplifyPct: 150,
      revenantOverhealToWardPct: 35,
      revenantBloodFrenzyMaxPct: 80,
      lifestealPct: 16,
    },
  },
  {
    templateId: 'ultra_blood_mage_reaver',
    name: 'Blood-Drinker’s Harbinger Scythe',
    slot: 'Weapon',
    archetype: 'blood_mage',
    ascensionId: 'blood_mage_reaver',
    ascensionName: 'Reaver Mage',
    weaponHandedness: 'two_handed',
    icon: 'item_orn_harbinger_scythe',
    elementBonus: 'blood',
    lore: 'Tier 10+ Ultra-Mythic colossal executioner scythe forged to harvest hemorrhage straight into Reave annihilation.',
    synergyTitle: 'Harbinger 1-HP Execution',
    synergyDescription:
      'Doubles Reave Charge gained from consumed Bleeds, deals +150% (2.5x) Blood/Reave Damage while at ≤1% HP, and extends post-Reave Status Immunity to 2 turns.',
    modOverrides: {
      bloodMageHpCastAmplifyPct: 160,
      revenantOverhealToWardPct: 35,
      revenantBloodFrenzyMaxPct: 90,
      lifestealPct: 18,
    },
  },
  {
    templateId: 'ultra_crossbow_astral_leviathan',
    name: 'Astral Leviathan Siege-Crossbow',
    slot: 'Weapon',
    archetype: 'rogue',
    allowedClasses: ['rogue', 'warrior', 'warden', 'sword_dancer', 'shadowmancer'],
    ascensionId: 'rogue_nightblade',
    ascensionName: 'Nightblade Assassin',
    weaponHandedness: 'two_handed',
    weaponType: 'crossbow',
    icon: 'item_orn_astral_crossbow',
    elementBonus: 'astral',
    lore: 'Tier 10+ Ultra-Mythic 2-Handed star-forged siege arbalest (no quiver needed) firing Cataclysmic Catalyst Bolts that tear through armor and Shield Gates.',
    synergyTitle: 'Cataclysmic Catalyst Bolt',
    synergyDescription:
      'Bolts deal +45% Apex Bolt damage, pierce 75% Ward/Shield Gates, extend all active DoTs on Crit (+3T), and trigger 55% Astral Echo Bolts with Nightblade Mirage Detonations.',
    modOverrides: {
      rogueStealthDoubleVolley: true,
      rogueDodgeBackstabPct: 140,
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
    bonusPct: 45,
    echoStrikeChance: 0.45,
    echoStrikeMultPct: 80,
    wardPiercePct: 55,
    cheatDeathWardPct: isMain1HWeapon ? undefined : 65,
    lifestealPct: spec.archetype === 'blood_mage' ? 30 : 20,
    freeSkillChance: 0.35,
    wardRegenPct: isMain1HWeapon ? undefined : 20,
    critBonus: 24,
    bossDmgBonusPct: 40,
    synergyBonus: 0.45,
    ultraAscensionEffectId: spec.ascensionId,
    ...spec.modOverrides,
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
    // Tier-10 Red baseline so scaleLootStats yields exact 2x Tier-10 Mythic (8x Red = +200% over Mythic)
    baseStats: buildTierRedBaselineStats(spec.archetype, spec.slot, 10, handedness),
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

// 8 classes × 4 tiers × 5 realms + 4 Tier 7–10 Mythic Crossbows
export const MYTHIC_ROSTER_160: LootItemTemplate[] = (() => {
  const list: LootItemTemplate[] = [];
  for (const tier of TIERS) {
    for (const cls of ROSTER_CLASSES) {
      ALL_REALMS.forEach((realm, realmIdx) => {
        list.push(buildStandardMythicItem(cls, tier, realm, realmIdx));
      });
    }
  }
  return [...list, ...MYTHIC_CROSSBOW_RELICS];
})();

// Ascension-Reactive Ultra-Mythic relics (16 class relics + Astral Leviathan Siege-Crossbow)
export const ULTRA_MYTHIC_ROSTER_16: LootItemTemplate[] = ULTRA_MYTHIC_ASCENSION_SPECS.map((spec) =>
  buildAscensionUltraMythicItem(spec)
);

export const COMPLETE_MYTHIC_ROSTER_176: LootItemTemplate[] = [
  ...MYTHIC_ROSTER_160,
  ...ULTRA_MYTHIC_ROSTER_16,
];

// Deprecated aliases kept for safe migration of external imports if any
export const ULTRA_MYTHIC_ROSTER_8: LootItemTemplate[] = ULTRA_MYTHIC_ROSTER_16;
export const COMPLETE_MYTHIC_ROSTER_168: LootItemTemplate[] = COMPLETE_MYTHIC_ROSTER_176;

/**
 * Backward-compatibility mapping so any saved inventory/equipped item using a
 * pre-overhaul, removed-class, or pre-16 Ultra-Mythic templateId seamlessly
 * resolves into the current Mythic/Ultra-Mythic roster.
 */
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
  ...Object.fromEntries(
    ([7, 8, 9, 10] as const).flatMap((tier) =>
      ALL_REALMS.flatMap((realm) => [
        [`mythic_t${tier}_revenant_${realm}`, `mythic_t${tier}_blood_mage_${realm}`],
        [`mythic_t${tier}_omnimancer_${realm}`, `mythic_t${tier}_mage_${realm}`],
      ])
    )
  ),
};

