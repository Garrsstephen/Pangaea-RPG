// Permanent +5% Realm Shrine Blessings & Mythological Artifact registry for all 17 Standard Realm Gods
// plus the 18th Pinnacle Iceland Realm Room (Thor, Thunderer of the Glacial Caldera).

import type { ImmortalId } from './realmImmortalData';
import type { ThroneRealmId } from './realmThemes';

export type RealmShrineStatKey =
  | 'wardPct'
  | 'atkPct'
  | 'dotPct'
  | 'elemDmgPct'
  | 'critChancePct'
  | 'lifestealPct'
  | 'dodgePct'
  | 'bossDmgPct'
  | 'maxHpPct'
  | 'magPct'
  | 'defPct'
  | 'mitigationPct'
  | 'critDmgPct'
  | 'statusPct'
  | 'spdPct'
  | 'resPct'
  | 'healingPct'
  | 'allStatsPct';

export interface RealmShrineDef {
  realmId: ThroneRealmId;
  immortalId: ImmortalId;
  realmName: string;
  godName: string;
  shrineName: string;
  statKey: RealmShrineStatKey;
  bonusPct: number;
  shortLabel: string;
  description: string;
  mythicArtifactName: string;
  accentHex: string;
  isIcelandPinnacle?: boolean;
}

export const STANDARD_THRONE_REALM_IDS: ThroneRealmId[] = [
  'atlantis',
  'valhalla',
  'hell',
  'uluru',
  'astral_archive',
  'hunting_grounds',
  'caverns',
  'pale_bastion',
  'stonehenge',
  'overvoid',
  'niflheim',
  'iron_wood',
  'marble_pantheon',
  'winter_dark',
  'xibalba',
  'eye_of_the_tempest',
  'solar_observatory',
  'sanctum',
  'the_jade',
];

export const ALL_THRONE_REALM_IDS: ThroneRealmId[] = [
  ...STANDARD_THRONE_REALM_IDS,
  'iceland',
];

export const REALM_SHRINE_CATALOG: RealmShrineDef[] = [
  {
    realmId: 'atlantis',
    immortalId: 'immortal_poseidon',
    realmName: 'Atlantis',
    godName: 'Poseidon',
    shrineName: 'Shrine of the Abyssal Reef',
    statKey: 'wardPct',
    bonusPct: 5,
    shortLabel: '+5% Ward / Shield Power',
    description: 'Permanently increases Maximum Ward and Shield Power by +5%.',
    mythicArtifactName: 'Trident of Poseidon (Triaina)',
    accentHex: '#14B8A6',
  },
  {
    realmId: 'valhalla',
    immortalId: 'immortal_odin',
    realmName: 'Valhalla',
    godName: 'Odin',
    shrineName: 'Shrine of the Runic Ash',
    statKey: 'atkPct',
    bonusPct: 5,
    shortLabel: '+5% Physical Attack',
    description: 'Permanently increases Physical Attack (ATK) by +5%.',
    mythicArtifactName: 'Gungnir, Spear of the All-Father',
    accentHex: '#F59E0B',
  },
  {
    realmId: 'hell',
    immortalId: 'raid_beelzebub',
    realmName: 'Hell (The Pit of Ash & Flies)',
    godName: 'Beelzebub',
    shrineName: 'Shrine of the Brimstone Swarm',
    statKey: 'dotPct',
    bonusPct: 5,
    shortLabel: '+5% Bleed & DoT Damage',
    description: 'Permanently increases Bleed, Burn, Venom, and Curse DoT damage by +5%.',
    mythicArtifactName: 'Crown of the Lord of Flies',
    accentHex: '#DC2626',
  },
  {
    realmId: 'uluru',
    immortalId: 'immortal_rainbow_snake',
    realmName: 'The Uluru Dreaming Arena',
    godName: 'The Rainbow Serpent',
    shrineName: 'Shrine of the Prism Songline',
    statKey: 'elemDmgPct',
    bonusPct: 5,
    shortLabel: '+5% Elemental Damage',
    description: 'Permanently increases all Elemental Skill Damage by +5%.',
    mythicArtifactName: 'Opal Songline Coil of Ungud',
    accentHex: '#EA580C',
  },
  {
    realmId: 'astral_archive',
    immortalId: 'immortal_orion',
    realmName: 'The Astral Archive',
    godName: 'Orion',
    shrineName: 'Shrine of the Three-Star Belt',
    statKey: 'critChancePct',
    bonusPct: 5,
    shortLabel: '+5% Critical Hit Chance',
    description: 'Permanently increases Critical Hit Chance by +5%.',
    mythicArtifactName: 'Star-Bow of Orion & Belt of Alnitak',
    accentHex: '#6366F1',
  },
  {
    realmId: 'hunting_grounds',
    immortalId: 'immortal_wendigo',
    realmName: 'The Hunting Grounds',
    godName: 'The Wendigo',
    shrineName: 'Shrine of the Boreal Hunt',
    statKey: 'lifestealPct',
    bonusPct: 5,
    shortLabel: '+5% Life Steal & Drain',
    description: 'Permanently grants +5% Life Steal on direct combat attacks.',
    mythicArtifactName: 'Antler-Mask of the Boreal Wendigo',
    accentHex: '#991B1B',
  },
  {
    realmId: 'caverns',
    immortalId: 'immortal_nyx',
    realmName: 'The Crypt',
    godName: 'Nyx',
    shrineName: 'Shrine of Starless Night',
    statKey: 'dodgePct',
    bonusPct: 5,
    shortLabel: '+5% Evasion & Dodge',
    description: 'Permanently increases Dodge / Evasion chance by +5%.',
    mythicArtifactName: 'Veil of Primordial Night (Chiton of Nyx)',
    accentHex: '#7C3AED',
  },
  {
    realmId: 'pale_bastion',
    immortalId: 'immortal_war',
    realmName: 'The Pale Bastion',
    godName: 'War (1st Horseman)',
    shrineName: 'Shrine of the First Seal',
    statKey: 'bossDmgPct',
    bonusPct: 5,
    shortLabel: '+5% Boss & Raid Damage',
    description: 'Permanently increases all damage dealt to Bosses, Raids, and Realm Gods by +5%.',
    mythicArtifactName: 'Great Sword of the Red Rider',
    accentHex: '#D4A24C',
  },
  {
    realmId: 'stonehenge',
    immortalId: 'immortal_dagda',
    realmName: 'Ring of Brodgar',
    godName: 'The Dagda',
    shrineName: 'Shrine of the Sarsen Cauldron',
    statKey: 'maxHpPct',
    bonusPct: 5,
    shortLabel: '+5% Max HP',
    description: 'Permanently increases Maximum Health (Max HP) by +5%.',
    mythicArtifactName: 'Lorg Mór, Club of Life & Death',
    accentHex: '#10B981',
  },
  {
    realmId: 'overvoid',
    immortalId: 'immortal_khonsu',
    realmName: 'Overvoid',
    godName: 'Khonsu',
    shrineName: 'Shrine of the Silver Crescent',
    statKey: 'magPct',
    bonusPct: 5,
    shortLabel: '+5% Spell Power (MAG)',
    description: 'Permanently increases Magic / Spell Power (MAG) by +5%.',
    mythicArtifactName: 'Lunar Crook & Was-Scepter of Khonsu',
    accentHex: '#CBD5E1',
  },
  {
    realmId: 'niflheim',
    immortalId: 'immortal_ymir',
    realmName: "Niflheim's Abyss",
    godName: 'Ymir',
    shrineName: 'Shrine of Primordial Rime',
    statKey: 'defPct',
    bonusPct: 5,
    shortLabel: '+5% Armor & Defense',
    description: 'Permanently increases Armor / Defense (DEF) by +5%.',
    mythicArtifactName: 'Rime-Cleaver of Ginnungagap',
    accentHex: '#38BDF8',
  },
  {
    realmId: 'iron_wood',
    immortalId: 'immortal_mars',
    realmName: 'The Iron-Wood',
    godName: 'Mars',
    shrineName: 'Shrine of the Crimson Cohort',
    statKey: 'mitigationPct',
    bonusPct: 5,
    shortLabel: '+5% Damage Mitigation',
    description: 'Permanently reduces incoming combat damage by 5%.',
    mythicArtifactName: 'Ancile & Hasta Martis',
    accentHex: '#B91C1C',
  },
  {
    realmId: 'marble_pantheon',
    immortalId: 'immortal_jupiter',
    realmName: 'The Marble Pantheon',
    godName: 'Jupiter',
    shrineName: 'Shrine of the Capitoline Bolt',
    statKey: 'critDmgPct',
    bonusPct: 5,
    shortLabel: '+5% Critical Damage',
    description: 'Permanently increases Critical Strike Damage by +5%.',
    mythicArtifactName: 'Fulmen — Thunderbolt of Jupiter',
    accentHex: '#FACC15',
  },
  {
    realmId: 'winter_dark',
    immortalId: 'immortal_krampus',
    realmName: 'Winter-Dark',
    godName: 'Krampus',
    shrineName: 'Shrine of the Solstice Birch',
    statKey: 'statusPct',
    bonusPct: 5,
    shortLabel: '+5% Status Effect Potency',
    description: 'Permanently increases Status infliction chance & potency by +5%.',
    mythicArtifactName: 'Birch-Chains & Bell of Krampusnacht',
    accentHex: '#E11D48',
  },
  {
    realmId: 'xibalba',
    immortalId: 'immortal_quetzalcoatl',
    realmName: 'Xibalba',
    godName: 'Quetzalcoatl',
    shrineName: 'Shrine of the Fifth Sun',
    statKey: 'spdPct',
    bonusPct: 5,
    shortLabel: '+5% Speed & Initiative',
    description: 'Permanently increases Speed & Initiative (SPD) by +5%.',
    mythicArtifactName: 'Ehecacozcatl — Wind-Jewel of Quetzalcoatl',
    accentHex: '#059669',
  },
  {
    realmId: 'sanctum',
    immortalId: 'immortal_shiva',
    realmName: 'Sanctum',
    godName: 'Shiva',
    shrineName: 'Shrine of the Cosmic Ash',
    statKey: 'resPct',
    bonusPct: 5,
    shortLabel: '+5% Resistance (RES)',
    description: 'Permanently increases Magic, Elemental, Astral & Curse/Hex Resistance (RES) by +5%.',
    mythicArtifactName: 'Trishula & Pinaka of Shiva',
    accentHex: '#A855F7',
  },
  {
    realmId: 'the_jade',
    immortalId: 'immortal_sun_wukong',
    realmName: 'The Jade',
    godName: 'Sun Wukong',
    shrineName: 'Shrine of Immortal Peaches',
    statKey: 'healingPct',
    bonusPct: 5,
    shortLabel: '+5% Healing & Recovery',
    description: 'Permanently increases all Healing Received and Resource Recovery by +5%.',
    mythicArtifactName: 'Ruyi Jingu Bang, Compliant Golden Rod',
    accentHex: '#34D399',
  },
  {
    realmId: 'eye_of_the_tempest',
    immortalId: 'immortal_huracan',
    realmName: 'The Eye of the Tempest',
    godName: 'Huracán',
    shrineName: 'Shrine of the Hurricane Eyewall',
    statKey: 'spdPct',
    bonusPct: 5,
    shortLabel: '+5% Gale Speed',
    description: 'Permanently increases Speed & Initiative (SPD) by +5% through tempest currents.',
    mythicArtifactName: 'Tempest Crown of Huracán',
    accentHex: '#818CF8',
  },
  {
    realmId: 'solar_observatory',
    immortalId: 'immortal_inti',
    realmName: 'The Solar Observatory',
    godName: 'Inti',
    shrineName: 'Shrine of the Andean Zenith',
    statKey: 'elemDmgPct',
    bonusPct: 5,
    shortLabel: '+5% Solar & Elemental DMG',
    description: 'Permanently increases all Elemental Skill Damage by +5% through Inti’s noon mirrors.',
    mythicArtifactName: 'Solar Zenith Mirror & Halberd of Inti',
    accentHex: '#FACC15',
  },
  {
    realmId: 'iceland',
    immortalId: 'immortal_thor',
    realmName: 'Iceland · Glacial Caldera',
    godName: 'Thor',
    shrineName: 'Shrine of Fire & Frost (Mjölnir Altar)',
    statKey: 'allStatsPct',
    bonusPct: 5,
    shortLabel: '+5% All Core Stats',
    description: 'Pinnacle Blessing: Permanently increases Max HP, ATK, MAG, DEF, and SPD by +5%.',
    mythicArtifactName: 'Mjölnir, Hammer of Midgard',
    accentHex: '#38BDF8',
    isIcelandPinnacle: true,
  },
];

export const REALM_SHRINE_BY_REALM: Record<ThroneRealmId, RealmShrineDef> =
  REALM_SHRINE_CATALOG.reduce(
    (acc, item) => {
      acc[item.realmId] = item;
      return acc;
    },
    {} as Record<ThroneRealmId, RealmShrineDef>
  );

export function getRealmShrineByRealmId(realmId: ThroneRealmId): RealmShrineDef {
  return REALM_SHRINE_BY_REALM[realmId] ?? REALM_SHRINE_CATALOG[0];
}

export function getRealmShrineByImmortalId(immortalId: ImmortalId): RealmShrineDef {
  return (
    REALM_SHRINE_CATALOG.find((s) => s.immortalId === immortalId) ?? REALM_SHRINE_CATALOG[0]
  );
}

export interface ActiveRealmShrineBonuses {
  maxHpPct: number;
  atkPct: number;
  magPct: number;
  defPct: number;
  spdPct: number;
  wardPct: number;
  critChancePct: number;
  critDmgPct: number;
  dotPct: number;
  elemDmgPct: number;
  lifestealPct: number;
  dodgePct: number;
  bossDmgPct: number;
  mitigationPct: number;
  statusPct: number;
  resPct: number;
  healingPct: number;
  totalClaimedCount: number;
}

export function computeActiveRealmShrineBonuses(
  claimedRealmBlessings?: ReadonlyArray<string> | null
): ActiveRealmShrineBonuses {
  const result: ActiveRealmShrineBonuses = {
    maxHpPct: 0,
    atkPct: 0,
    magPct: 0,
    defPct: 0,
    spdPct: 0,
    wardPct: 0,
    critChancePct: 0,
    critDmgPct: 0,
    dotPct: 0,
    elemDmgPct: 0,
    lifestealPct: 0,
    dodgePct: 0,
    bossDmgPct: 0,
    mitigationPct: 0,
    statusPct: 0,
    resPct: 0,
    healingPct: 0,
    totalClaimedCount: 0,
  };
  if (!claimedRealmBlessings || claimedRealmBlessings.length === 0) return result;
  const seen = new Set<ThroneRealmId>();
  for (const rawId of claimedRealmBlessings) {
    const id = rawId as ThroneRealmId;
    if (seen.has(id)) continue;
    const def = REALM_SHRINE_BY_REALM[id];
    if (!def) continue;
    seen.add(id);
    result.totalClaimedCount += 1;
    if (def.statKey === 'allStatsPct') {
      result.maxHpPct += def.bonusPct;
      result.atkPct += def.bonusPct;
      result.magPct += def.bonusPct;
      result.defPct += def.bonusPct;
      result.spdPct += def.bonusPct;
    } else {
      result[def.statKey] += def.bonusPct;
    }
  }
  return result;
}

export function countDefeatedStandardRealms(
  defeatedStandardRealms?: ReadonlyArray<string> | null
): number {
  if (!defeatedStandardRealms || defeatedStandardRealms.length === 0) return 0;
  const set = new Set(defeatedStandardRealms);
  let count = 0;
  for (const rId of STANDARD_THRONE_REALM_IDS) {
    if (set.has(rId)) count += 1;
  }
  return count;
}

export function hasDefeatedAllStandardRealms(
  defeatedStandardRealms?: ReadonlyArray<string> | null
): boolean {
  return countDefeatedStandardRealms(defeatedStandardRealms) >= STANDARD_THRONE_REALM_IDS.length;
}
